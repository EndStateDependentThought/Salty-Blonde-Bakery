import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import worker from '../worker/index.js';
import vm from 'node:vm';
const read = p => readFile(new URL('../'+p,import.meta.url),'utf8');
const config = await read('src/data/christmas.ts');
const { christmas2026: offer, christmasIsOpen } = await import('data:text/javascript,'+encodeURIComponent(config.replace(/ as const;/g,';')));
test('Confirmed Christmas menu contains exactly five rolls and five cookies, with December 23 pickup',()=>{
  assert.deepEqual(offer.rolls.map(x=>x.name),['Orange Cranberry Cinnamon Roll','Original Cinnamon Roll','Caramel Pecan Roll','Caramel Apple Cinnamon Roll','Christmas Sugar Cookie Roll']);
  assert.deepEqual(offer.cookies.map(x=>x.name),['Salted Brown Butter Chocolate Chip Cookie','Hyde Park Cookie','Gingerbread Sugar Cookie','Nostalgia Sugar Cookie','Blueberry Muffin Cookie']);
  assert.equal(christmasIsOpen(Date.parse('2026-12-06T12:00:00-06:00')),true);
  assert.equal(christmasIsOpen(Date.parse(offer.expiresAt)),false);
  assert.equal(offer.pickupDate,'2026-12-23'); assert.equal(offer.pickupTimeMax,'14:00'); assert.equal(offer.pickupBy,'2:00 PM'); assert.equal(offer.expiresAt,'2026-12-23T14:00:00-06:00'); assert.equal(christmasIsOpen(Date.parse(offer.expiresAt)-1),true); for (const item of [...offer.rolls,...offer.cookies]) assert.equal('price' in item,false);
});
test('Christmas navigation, canonical landing and SEO links use current campaign',async()=>{
  const [header,feature,home,menu,rolls,cookies,sitemap,page,form]=await Promise.all(['src/components/site/SiteHeader.astro','src/components/shared/SeasonalFeature.astro','src/pages/index.astro','src/pages/menu.astro','src/pages/cinnamon-rolls-austin.astro','src/pages/cookies-austin.astro','src/pages/sitemap.xml.ts','src/pages/christmas-preorders.astro','src/pages/preorder.astro'].map(read));
  assert.match(header,/christmasIsOpen\(\)/); assert.match(header,/data-christmas-live/);
  assert.match(feature,/holiday\.requestPath/); assert.match(feature,/data-christmas-live/);
  assert.match(home,/<SeasonalFeature\s*\/>/); assert.match(menu,/<SeasonalFeature compact=\{true\}/);
  assert.match(rolls,/holiday\.path/);assert.match(cookies,/holiday\.path/);
  assert.match(sitemap,/christmas2026\.path/); assert.match(page,/Christmas Cinnamon Rolls & Cookie Pre-Orders in Austin/);
  assert.match(page,/offer\.rolls\.map/);assert.match(page,/offer\.cookies\.map/);
  assert.match(form,/holidayParam === 'christmas'/);assert.match(form,/Christmas 2026 pre-order/);
  assert.match(form,/data-holiday-date=\{holidayOffer\.pickupDate\}/); assert.match(form,/pickupDate\.readOnly = isHoliday/); assert.match(form,/pickupTime\.max = isHoliday/); assert.match(header,/Pickup Dec 23 by 2 PM/); assert.match(page,/offer\.pickupDateLabel/); assert.ok(page.indexOf('id="christmas-menu"') < page.indexOf('<SeasonalFeature compact')); 
  assert.match(form,/payload\.accepted !== true/); assert.match(form,/payload\.simulated === true/);
  assert.equal(offer.requestPath,'/preorder/?holiday=christmas');
});
test('four original Christmas JPEGs and real photo social preview exist',async()=>{
  for (const file of ['src/assets/images/christmas/christmas-sugar-cookie-roll.jpg','src/assets/images/christmas/salty-blonde-favorite.jpg','src/assets/images/christmas/nostalgia-sugar-cookie.jpg','src/assets/images/christmas/gingerbread-sugar-cookie.jpg','public/christmas-photo-og.jpg']) {
    const url = new URL('../'+file,import.meta.url); const b=await readFile(url); assert.equal(b.readUInt16BE(0),0xffd8); assert.ok((await stat(url)).size<800000);
  }
});
test('Christmas requests reach existing email contract with requested date and flavor',async()=>{
 const body=new FormData();for(const [k,v] of Object.entries({name:'Christmas Test',email:'customer@example.com',pickupDate:'2026-12-23',pickupTime:'10 AM',orderType:offer.orderType,orderDetails:'1 Christmas Sugar Cookie Roll 4-pack; 6 Nostalgia Sugar Cookies',occasion:'Christmas 2026',confirmation:'yes',fulfillment:'Pickup'}))body.set(k,v);
 const old=globalThis.fetch;let mail;globalThis.fetch=async(url,init)=>{mail=JSON.parse(init.body);return new Response(JSON.stringify({success:true}),{status:200});};
 try{const response=await worker.fetch(new Request('https://saltyblondebakery.com/api/preorder',{method:'POST',body}),{CF_ACCOUNT_ID:'test',CF_EMAIL_API_TOKEN:'test',PREORDER_FROM:'preorders@forms.saltyblondebakery.com',PREORDER_TO:'saltyblondebakery@icloud.com'});assert.equal(response.status,200);assert.equal((await response.json()).accepted,true);assert.equal(mail.reply_to,'customer@example.com');assert.match(mail.text,/Christmas 2026 pre-order/);assert.match(mail.text,/2026-12-23/);assert.match(mail.text,/Nostalgia Sugar Cookies/);}finally{globalThis.fetch=old;}
});

// Execute the actual browser prefill script in a minimal DOM fixture; no email or network.
test('Christmas prefill fixes pickup date and limits time; changing order type restores regular form',async()=>{
 const source=await read('src/pages/preorder.astro');
 const script=source.match(/<script>([\s\S]*?)<\/script>/)[1].replace('date: Date','date');
 class HTMLElement { constructor(){this.hidden=true;this.dataset={};this.textContent='';} remove(){this.removed=true;} addEventListener(event,fn){this[event]=fn;} }
 class HTMLInputElement extends HTMLElement { constructor(){super();this.value='';this.min='';this.max='';} }
 class HTMLSelectElement extends HTMLElement {constructor(){super();this.value='Cookies by the dozen';}}
 class HTMLTextAreaElement extends HTMLElement {}
 class HTMLFormElement extends HTMLElement {querySelector(){return null;}}
 class HTMLButtonElement extends HTMLElement {}
 function run(param,now){
   const elements={'[data-preorder-form]':new HTMLFormElement(),'[data-form-status]':new HTMLElement(),'[data-submit-button]':new HTMLButtonElement(),'[data-pickup-date]':new HTMLInputElement(),'[data-holiday-form-context]':new HTMLElement(),'[data-closed-holiday-notice]':new HTMLElement(),'[data-order-type]':new HTMLSelectElement(),'[data-order-details]':new HTMLTextAreaElement(),'[data-occasion]':new HTMLInputElement(),'[data-pickup-time]':new HTMLInputElement(),'[data-christmas-option]':new HTMLElement()};
   elements['[data-holiday-form-context]'].dataset={holidayEnabled:'true',holidayExpiry:offer.expiresAt,holidayDate:offer.pickupDate,holidayTimeMax:offer.pickupTimeMax,holidayOrderType:offer.orderType};
   class FixedDate extends Date {constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
   vm.runInNewContext(script,{document:{querySelector:key=>elements[key]??null},window:{location:{search:param}},URLSearchParams,Date:FixedDate,HTMLElement,HTMLInputElement,HTMLSelectElement,HTMLTextAreaElement,HTMLFormElement,HTMLButtonElement});
   return elements;
 }
 const current=run('?holiday=christmas',Date.parse('2026-12-06T12:00:00-06:00'));
 assert.equal(current['[data-order-type]'].value,offer.orderType);
 assert.equal(current['[data-occasion]'].value,'Christmas 2026');
 assert.equal(current['[data-pickup-date]'].value,offer.pickupDate); assert.equal(current['[data-pickup-date]'].max,offer.pickupDate); assert.equal(current['[data-pickup-date]'].min,offer.pickupDate); assert.equal(current['[data-pickup-date]'].readOnly,true); assert.equal(current['[data-pickup-time]'].type,'time'); assert.equal(current['[data-pickup-time]'].max,'14:00');
 assert.equal(current['[data-holiday-form-context]'].hidden,false);
 current['[data-order-type]'].value='Cookies by the dozen'; current['[data-order-type]'].change(); assert.equal(current['[data-pickup-date]'].readOnly,false); assert.equal(current['[data-pickup-date]'].max,''); assert.equal(current['[data-pickup-date]'].value,''); assert.equal(current['[data-pickup-time]'].type,'text'); assert.equal(current['[data-pickup-time]'].max,''); current['[data-order-type]'].value=offer.orderType; current['[data-order-type]'].change(); assert.equal(current['[data-pickup-date]'].value,offer.pickupDate);
 const regular=run('',Date.parse('2026-12-08T12:00:00-06:00')); assert.equal(regular['[data-pickup-date]'].readOnly,false); regular['[data-order-type]'].value=offer.orderType; regular['[data-order-type]'].change(); assert.equal(regular['[data-pickup-date]'].value,offer.pickupDate);
 const old=run('?holiday=thanksgiving',Date.parse('2026-12-06T12:00:00-06:00'));
 assert.equal(old['[data-order-type]'].value,'Cookies by the dozen'); assert.equal(old['[data-closed-holiday-notice]'].hidden,false); assert.equal(old['[data-holiday-form-context]'].hidden,true); old['[data-order-type]'].value=offer.orderType; old['[data-order-type]'].change(); assert.equal(old['[data-holiday-form-context]'].hidden,false); assert.equal(old['[data-closed-holiday-notice]'].hidden,true);
 const expired=run('?holiday=christmas',Date.parse(offer.expiresAt));
 assert.equal(expired['[data-order-type]'].value,'Cookies by the dozen'); assert.equal(expired['[data-christmas-option]'].removed,true); assert.equal(expired['[data-closed-holiday-notice]'].hidden,false);
});
