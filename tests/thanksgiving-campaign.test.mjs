import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import worker from '../worker/index.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relative) => readFile(path.join(root,relative),'utf8');
const configSource = await read('src/data/thanksgiving.ts');
// The published config contains only JavaScript syntax plus TypeScript's `as const`.
const { thanksgiving2026: offer } = await import(`data:text/javascript,${encodeURIComponent(configSource.replace(/ as const;/g, ';'))}`);

test('holiday prices and pickup information match the published 2026 flyer', () => {
  assert.equal(offer.pickupDate, '2026-11-25');
  assert.equal(offer.pickupBy, '2:00 PM');
  assert.equal(offer.expiresAt, '2026-11-25T14:00:00-06:00');
  assert.deepEqual(offer.rolls.map(({name,price})=>[name,price]), [
    ['Original',25],['Caramel Pecan',32],['Pumpkin',32],['Apple Pie',32],['Sweet Potato Casserole',32]
  ]);
  assert.deepEqual(offer.cookieFlavors, ['Chocolate Chip','Pumpkin Pie','Blueberry Muffin','Pecan Pie']);
  assert.deepEqual(offer.cookiePacks.map(({count,price})=>[count,price]), [[6,23.50],[12,47]]);
});

test('the Thanksgiving landing page is discoverable, canonical and linked from the public site', async () => {
  const [page, home, header, menu, seasonal, rolls, cookies, sitemap] = await Promise.all([
    read('src/pages/thanksgiving-preorders.astro'),
    read('src/pages/index.astro'),
    read('src/components/site/SiteHeader.astro'),
    read('src/pages/menu.astro'),
    read('src/components/shared/SeasonalFeature.astro'),
    read('src/pages/cinnamon-rolls-austin.astro'),
    read('src/pages/cookies-austin.astro'),
    read('src/pages/sitemap.xml.ts'),
  ]);
  assert.match(page, /Thanksgiving Pre-Orders in Austin/);
  assert.match(page, /holiday-menu-title/);
  assert.match(page, /businessConfig\.address\.street/);
  assert.match(page, /offer\.rolls\.map/);
  assert.match(page, /offer\.cookieFlavors\.map/);
  assert.match(page, /offer\.cookiePacks\.map/);
  assert.match(page, /offer\.requestPath/);
  assert.match(home, /<ThanksgivingCampaign\s*\/>/);
  assert.match(header, /thanksgiving-ribbon/);
  assert.match(menu, /holiday\.path/);
  assert.match(seasonal, /holiday\.path/);
  assert.match(rolls, /holiday\.path/);
  assert.match(cookies, /holiday\.path/);
  assert.match(sitemap, /'\/thanksgiving-preorders\/'/);
});

test('holiday links use the existing pre-order form instead of creating a second untested payment or API system', async () => {
  const [form, workerSource, header] = await Promise.all([
    read('src/pages/preorder.astro'),
    read('worker/index.js'),
    read('src/components/site/SiteHeader.astro'),
  ]);
  assert.equal(offer.requestPath, '/preorder/?holiday=thanksgiving');
  assert.match(form,/action="\/api\/preorder"/);
  assert.match(form, /data-holiday-form-context/);
  assert.match(form, /Thanksgiving 2026 pre-order/);
  assert.match(form, /pickupDate\.value = '2026-11-25'/);
  assert.match(form, /holidayContext\.dataset\.holidayExpiry/);
  assert.match(workerSource, /'\/api\/preorder'/);
  assert.match(header, /data-holiday-expiry/);
  assert.match(header, /data-thanksgiving-live/);
  assert.match(header, /data-thanksgiving-closed/);
});

test('all holiday pictures come from real user-submitted JPEGs and not generated graphics', async () => {
  const assets = [
    'src/assets/images/holiday/sweet-potato-casserole-roll.jpg',
    'src/assets/images/holiday/sweet-potato-casserole-tear.jpg',
    'src/assets/images/holiday/pecan-pie-cookie.jpg',
    'src/assets/images/holiday/pecan-pie-cookie-tear.jpg',
    'public/thanksgiving-photo-og.jpg',
  ];
  for (const asset of assets) {
    const info=await stat(path.join(root,asset));
    assert.ok(info.size > 75_000 && info.size < 800_000, `${asset} unexpected image size`);
  }
  for(const text of [await read('src/pages/thanksgiving-preorders.astro'), await read('src/components/shared/ThanksgivingCampaign.astro')]) {
    assert.doesNotMatch(text,/imagegen|dall.e|midjourney|stockphoto|unsplash|pexels/i);
  }
});

test('holiday email notifications retain the existing Cloudflare API contract', async () => {
  const form = new FormData();
  for (const [name,value] of Object.entries({
    name:'Test Customer',email:'customer@example.com',phone:'512-555-0100',pickupDate:'2026-11-25',pickupTime:'1 PM',
    orderType:'Thanksgiving 2026 pre-order',orderDetails:'2 Original roll 4-packs; 6 Pecan Pie cookies',
    occasion:'Thanksgiving 2026',fulfillment:'Pickup',confirmation:'yes',
  })) form.set(name,value);
  const originalFetch=globalThis.fetch;
  let mailBody;
  globalThis.fetch=async (_url,init)=>{
    mailBody=JSON.parse(init.body);
    return new Response(JSON.stringify({success:true}),{status:200,headers:{'Content-Type':'application/json'}});
  };
  try {
    const request = new Request('https://saltyblondebakery.com/api/preorder',{method:'POST',body:form});
    const response = await worker.fetch(request,{
      CF_ACCOUNT_ID:'test-account',CF_EMAIL_API_TOKEN:'test-token',PREORDER_FROM:'preorders@forms.saltyblondebakery.com',PREORDER_TO:'saltyblondebakery@icloud.com'
    });
    assert.equal(response.status,200);
    assert.equal((await response.json()).ok,true);
    assert.equal(mailBody.reply_to,'customer@example.com');
    assert.match(mailBody.subject,/2026-11-25/);
    assert.match(mailBody.text,/Thanksgiving 2026 pre-order/);
    assert.match(mailBody.text,/2 Original roll 4-packs/);
    assert.match(mailBody.text,/Pickup/);
  } finally { globalThis.fetch=originalFetch; }
});
