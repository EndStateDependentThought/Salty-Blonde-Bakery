import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import worker from '../worker/index.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sentEmailConfig = {
  CF_ACCOUNT_ID: 'testing-account',
  CF_EMAIL_API_TOKEN: 'testing-token',
  PREORDER_FROM: 'preorders@forms.saltyblondebakery.com',
  PREORDER_TO: 'saltyblondebakery@icloud.com',
};

function request(host = 'saltyblondebakery.com', extra = {}) {
  const body = new FormData();
  for (const [field, val] of Object.entries({
    name: 'Test preorder',
    email: 'test-customer@example.com',
    pickupDate: '2026-11-25',
    pickupTime: '10 AM',
    orderType: 'Thanksgiving 2026 pre-order',
    orderDetails: 'TEST ONLY — 1 Pumpkin 4-pack',
    confirmation: 'yes',
    ...extra,
  })) body.set(field, val);
  return new Request(`https://${host}/api/preorder`, { method: 'POST', body });
}

async function checked(response) {
  assert.match(response.headers.get('content-type') || '', /application\/json/);
  return response.json();
}

function withMockFetch(handler, fn) {
  const old = globalThis.fetch;
  globalThis.fetch = handler;
  return Promise.resolve().then(fn).finally(() => { globalThis.fetch = old; });
}

test('local preview without settings says LOCAL config missing and sends no email', async () => {
  const response = await withMockFetch(() => { throw new Error('should not call Email Sending'); }, () => worker.fetch(request('localhost:8787'), {}));
  assert.equal(response.status, 503);
  const result = await checked(response);
  assert.equal(result.code, 'LOCAL_EMAIL_CONFIG_MISSING');
  assert.equal(result.ok, false);
  assert.match(result.message, /Local preview/);
});

test('production without settings reports an outage, not a local setup message', async () => {
  const response = await withMockFetch(() => { throw new Error('should not call Email Sending'); }, () => worker.fetch(request(), {}));
  assert.equal(response.status, 503);
  const body = await checked(response);
  assert.equal(body.code, 'EMAIL_CONFIG_MISSING');
  assert.ok(!JSON.stringify(body).includes('CF_EMAIL_API_TOKEN'));
});

test('explicit localhost simulation sends nothing and does not falsely confirm delivery', async () => {
  const response = await withMockFetch(() => { throw new Error('simulation MUST NOT send email'); }, () => worker.fetch(request('localhost:8787'), {PREORDER_DEV_MODE:'simulate'}));
  assert.equal(response.status, 200);
  const result = await checked(response);
  assert.equal(result.simulated, true);
  assert.equal(result.accepted, false);
  assert.equal(result.code, 'LOCAL_SIMULATION');
});

test('simulation flag cannot simulate production requests', async () => {
  const response = await withMockFetch(() => { throw new Error('should not call Email Sending'); }, () => worker.fetch(request(), {PREORDER_DEV_MODE:'simulate'}));
  assert.equal(response.status, 503);
  assert.equal((await checked(response)).code, 'EMAIL_CONFIG_MISSING');
});

test('a completed request sends the correct email to bakery with customer reply address', async () => {
  let payload;
  const response = await withMockFetch(async (url, init) => {
    assert.match(url, /api\.cloudflare\.com\/client\/v4\/accounts\/testing-account\/email\/sending\/send/);
    assert.equal(init.headers.Authorization, 'Bearer testing-token');
    payload = JSON.parse(init.body);
    return new Response(JSON.stringify({success:true}), {status:200});
  }, () => worker.fetch(request(), sentEmailConfig));
  assert.equal(response.status, 200);
  assert.deepEqual(await checked(response), {ok:true,accepted:true,code:'EMAIL_ACCEPTED'});
  assert.equal(payload.to, 'saltyblondebakery@icloud.com');
  assert.equal(payload.from, 'preorders@forms.saltyblondebakery.com');
  assert.equal(payload.reply_to, 'test-customer@example.com');
  assert.match(payload.text, /TEST ONLY/);
  assert.match(payload.text, /Thanksgiving 2026 pre-order/);
});

test('an email API rejection never confirms delivery', async () => {
  const response = await withMockFetch(async () => new Response(JSON.stringify({success:false,errors:[{code:100}]}), {status:403}), () => worker.fetch(request(), sentEmailConfig));
  assert.equal(response.status, 502);
  assert.equal((await checked(response)).code,'EMAIL_SEND_REJECTED');
});

test('network failures return JSON rather than uncaught HTML 500', async () => {
  const response = await withMockFetch(async () => { throw new TypeError('network unavailable'); }, () => worker.fetch(request(), sentEmailConfig));
  assert.equal(response.status, 502);
  const body = await checked(response);
  assert.equal(body.code,'EMAIL_SEND_FAILED');
  assert.equal(body.ok,false);
});

test('the honeypot does not result in an accepted/delivered confirmation', async () => {
  const response = await withMockFetch(() => { throw new Error('should not call Email Sending'); }, () => worker.fetch(request('localhost:8787',{companyWebsite:'https://spam.invalid'}), {PREORDER_DEV_MODE:'simulate'}));
  assert.equal(response.status, 200);
  const body = await checked(response);
  assert.equal(body.accepted,false);
  assert.equal(body.simulated,undefined);
});

test('invalid submissions and GET requests are rejected without email', async () => {
  const invalid = await withMockFetch(() => { throw new Error('should not send email'); }, () => worker.fetch(request('localhost:8787',{confirmation:'no'}), {PREORDER_DEV_MODE:'simulate'}));
  assert.equal(invalid.status, 400);
  assert.equal((await checked(invalid)).code,'REQUIRED_FIELDS');
  const get = await worker.fetch(new Request('https://saltyblondebakery.com/api/preorder'),{});
  assert.equal(get.status,405);
});

test('the browser distinguishes delivered, simulated and unaccepted messages', async () => {
  const source = await readFile(path.join(root,'src/pages/preorder.astro'),'utf8');
  assert.match(source, /payload\.simulated === true/);
  assert.match(source, /payload\.accepted !== true/);
  assert.match(source, /No email was sent/);
  const gitignore = await readFile(path.join(root,'.gitignore'),'utf8');
  assert.match(gitignore, /\.dev\.vars\*/);
});
