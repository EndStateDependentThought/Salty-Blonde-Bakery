import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import worker from '../worker/index.js';
import { austinDate, minimumPickup, preorderIssue } from '../src/data/preorder-policy.js';
const read = p => readFile(new URL('../'+p,import.meta.url),'utf8');
const config = await read('src/data/christmas.ts');
const { christmas2026: offer, christmasIsOpen } = await import('data:text/javascript,'+encodeURIComponent(config.replace(/ as const;/g,';')));
test('Confirmed Christmas menu contains exactly five rolls and five cookies, with December 23 pickup',()=>{
  assert.deepEqual(offer.rolls.map(x=>x.name),['Orange Cranberry Cinnamon Roll','Original Cinnamon Roll','Caramel Pecan Roll','Caramel Apple Cinnamon Roll','Christmas Sugar Cookie Roll']);
  assert.deepEqual(offer.cookies.map(x=>x.name),['Salted Brown Butter Chocolate Chip Cookie','Hyde Park Cookie','Gingerbread Sugar Cookie','Nostalgia Sugar Cookie','Blueberry Muffin Cookie']);
  assert.equal(offer.enabled, false);
  assert.equal(christmasIsOpen(Date.parse('2026-12-17T12:00:00-06:00')), false);
  assert.equal(christmasIsOpen(Date.parse(offer.expiresAt)), false);
  assert.equal(offer.pickupDate, '2026-12-23');
  assert.equal(offer.pickupBy, '2:00 PM');
  for (const item of [...offer.rolls,...offer.cookies]) assert.equal('price' in item,false);
});

test('Christmas archive thanks customers, preserves confirmed pickup and points only to regular requests', async () => {
  const [header, feature, page, form, sitemap] = await Promise.all([
    'src/components/site/SiteHeader.astro','src/components/shared/SeasonalFeature.astro',
    'src/pages/christmas-preorders.astro','src/pages/preorder.astro','src/pages/sitemap.xml.ts',
  ].map(read));
  assert.match(header,/Christmas pre-orders are closed/);
  assert.match(page,/noindex=\{true\}/);
  assert.match(page,/Thank you for the incredible support/);
  assert.match(page,/christmas2026.pickupDateLabel/);
  assert.match(page,/christmas2026.pickupBy/);
  assert.match(page,/href="\/preorder\/"/);
  assert.match(sitemap,/christmasIsOpen\(\) \? /);
  assert.doesNotMatch([header,feature,page,form].join(' '), /requestPath|data-christmas-option|Christmas 2026 pre-order|holiday=christmas|requests are open/);
  assert.match(form,/name="pickupDate" required/);
  assert.match(form,/data-pickup-update/);
  assert.match(form,/setCustomValidity/);
  assert.match(form,/preorderIssue/);
});

test('four original Christmas JPEGs and real photo social preview exist',async()=>{
  for (const file of ['src/assets/images/christmas/christmas-sugar-cookie-roll.jpg','src/assets/images/christmas/salty-blonde-favorite.jpg','src/assets/images/christmas/nostalgia-sugar-cookie.jpg','src/assets/images/christmas/gingerbread-sugar-cookie.jpg','public/christmas-photo-og.jpg']) {
    const url = new URL('../'+file,import.meta.url); const b=await readFile(url); assert.equal(b.readUInt16BE(0),0xffd8); assert.ok((await stat(url)).size<800000);
  }
});
function request(fields = {}, suffix = '') {
  const body = new FormData();
  const regular = {
    name: 'Test', email: 'test@example.com', orderType: 'Cookies by the dozen',
    pickupDate: '2026-12-20', orderDetails: '12 chocolate chip cookies', confirmation: 'yes',
  };
  for (const [key, val] of Object.entries({ ...regular, ...fields })) body.set(key, val);
  return new Request('https://saltyblondebakery.com/api/preorder' + suffix, { method: 'POST', body });
}

async function rejected(fields, code, suffix) {
  const response = await worker.fetch(request(fields, suffix), {
    CF_ACCOUNT_ID: 'test', CF_EMAIL_API_TOKEN: 'test', PREORDER_FROM: 'test@example.com', PREORDER_TO: 'test@example.com',
  });
  const body = await response.json();
  assert.equal(response.status, 400, JSON.stringify(fields));
  assert.equal(body.accepted, false);
  assert.equal(body.code, code);
  assert.ok(body.message);
}

test('stale Christmas forms and explicit holiday requests cannot send email', async t => {
  const mail = t.mock.method(globalThis, 'fetch', async () => Response.json({success:true}));
  for (const fields of [
    {orderType: offer.orderType, pickupDate: offer.pickupDate},
    {orderType: offer.orderType, pickupDate:'2027-01-06'},
    {orderType:'HOLIDAY PREORDER'}, {occasion:'Christmas 2026'}, {occasion:'Office Christmas party'},
    {occasion:'X-mas'}, {occasion:'Holiday party'}, {occasion:'New Year’s Eve'},
    {holiday:'Christmas'}, {orderDetails:'Christmas preorder for six'}, {notes:'Holiday pre-order'},
  ]) await rejected(fields, 'HOLIDAY_CLOSED');
  await rejected({}, 'HOLIDAY_CLOSED', '?holiday=christmas');
  assert.equal(mail.mock.callCount(), 0);
});

test('every date Dec 23–Jan 5 inclusive is unavailable even via delivery or manual POST', async t => {
  const mail = t.mock.method(globalThis, 'fetch', async () => Response.json({success:true}));
  for (let i=0; i<14; i++) {
    const pickupDate = new Date(Date.UTC(2026,11,23+i)).toISOString().slice(0,10);
    for (const fulfillment of ['Pickup','Ask about delivery']) {
      await rejected({pickupDate, fulfillment}, i === 0 ? 'PICKUP_RESERVED' : 'BAKERY_CLOSED');
    }
  }
  for (const pickupDate of ['2027-1-1','2026-12-32','12/25/2026','2027-01-01T12:00:00Z','2027-02-29']) {
    await rejected({pickupDate}, 'INVALID_DATE');
  }
  assert.equal(mail.mock.callCount(), 0);
});

test('regular dates before and after the break still reach the bakery with the correct reply address', async t => {
  const mail = t.mock.method(globalThis, 'fetch', async () => Response.json({success:true}));
  for (const pickupDate of ['2026-12-20','2026-12-22','2027-01-06','2027-01-07']) {
    const fields = { pickupDate, occasion:'Birthday', orderDetails:'Christmas Sugar Cookie Roll and 12 cookies' };
    assert.equal(preorderIssue(fields), null);
    const response = await worker.fetch(request(fields), {
      CF_ACCOUNT_ID:'test', CF_EMAIL_API_TOKEN:'test', PREORDER_FROM:'from@example.com', PREORDER_TO:'bakery@example.com',
    });
    assert.equal((await response.json()).accepted, true);
    const body = JSON.parse(mail.mock.calls.at(-1).arguments[1].body);
    assert.equal(body.reply_to, 'test@example.com');
    assert.ok(body.text.includes(pickupDate));
  }
  assert.equal(mail.mock.callCount(), 4);
});

test('Austin calendar keeps the existing two-day lead and skips the entire pickup break', () => {
  assert.equal(austinDate(Date.parse('2026-12-24T05:59:59Z')),'2026-12-23');
  assert.equal(austinDate(Date.parse('2026-12-24T06:00:00Z')),'2026-12-24');
  for (const [when,minimum] of [
    ['2026-12-17','2026-12-19'], ['2026-12-20','2026-12-22'], ['2026-12-21','2027-01-06'],
    ['2026-12-25','2027-01-06'], ['2027-01-04','2027-01-06'], ['2027-01-05','2027-01-07'],
  ]) assert.equal(minimumPickup(Date.parse(when+'T12:00:00-06:00')),minimum);
});
