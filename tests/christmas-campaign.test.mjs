import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import worker from '../worker/index.js';
import vm from 'node:vm';
const read = p => readFile(new URL('../'+p,import.meta.url),'utf8');
const config = await read('src/data/christmas.ts');
const { christmas2026: offer, christmasIsOpen } = await import('data:text/javascript,'+encodeURIComponent(config.replace(/ as const;/g,';')));
test('December menu and campaign sunset are explicit; no unconfirmed prices or pickup slots',()=>{
  assert.deepEqual(offer.rolls.map(x=>x.name),['Christmas Sugar Cookie Roll','The Salty Blonde Favorite','Caramel Apple Cinnamon Roll','Apple Pie Crumble Roll']);
  assert.deepEqual(offer.cookies.map(x=>x.name),['Nostalgia Sugar Cookie','Gingerbread Sugar Cookie','Brown Butter Pecan Pie Cookie','Brown Butter Brown Sugar Cookie']);
  assert.equal(christmasIsOpen(Date.parse('2026-12-06T12:00:00-06:00')),true);
  assert.equal(christmasIsOpen(Date.parse(offer.expiresAt)),false);
  assert.equal('pickupDate' in offer,false); assert.equal('price' in offer.rolls[0],false);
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
  assert.doesNotMatch(form,/pickupDate\.(value|max)\s*=/);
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
test('Christmas prefill keeps pickup date editable, and expired/old holiday URLs remain regular requests',async()=>{
 const source=await read('src/pages/preorder.astro');
 const script=source.match(/<script>([\s\S]*?)<\/script>/)[1].replace('date: Date','date');
 class HTMLElement { constructor(){this.hidden=true;this.dataset={};this.textContent='';} remove(){this.removed=true;} }
 class HTMLInputElement extends HTMLElement { constructor(){super();this.value='';this.min='';this.max='';} }
 class HTMLSelectElement extends HTMLElement {constructor(){super();this.value='Cookies by the dozen';}}
 class HTMLTextAreaElement extends HTMLElement {}
 class HTMLFormElement extends HTMLElement {addEventListener(){}}
 class HTMLButtonElement extends HTMLElement {}
 function run(param,now){
   const elements={'[data-preorder-form]':new HTMLFormElement(),'[data-form-status]':new HTMLElement(),'[data-submit-button]':new HTMLButtonElement(),'[data-pickup-date]':new HTMLInputElement(),'[data-holiday-form-context]':new HTMLElement(),'[data-order-type]':new HTMLSelectElement(),'[data-order-details]':new HTMLTextAreaElement(),'[data-occasion]':new HTMLInputElement(),'[data-pickup-time]':new HTMLInputElement(),'[data-christmas-option]':new HTMLElement()};
   elements['[data-holiday-form-context]'].dataset={holidayEnabled:'true',holidayExpiry:offer.expiresAt};
   class FixedDate extends Date {constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
   vm.runInNewContext(script,{document:{querySelector:key=>elements[key]??null},window:{location:{search:param}},URLSearchParams,Date:FixedDate,HTMLElement,HTMLInputElement,HTMLSelectElement,HTMLTextAreaElement,HTMLFormElement,HTMLButtonElement});
   return elements;
 }
 const current=run('?holiday=christmas',Date.parse('2026-12-06T12:00:00-06:00'));
 assert.equal(current['[data-order-type]'].value,offer.orderType);
 assert.equal(current['[data-occasion]'].value,'Christmas 2026');
 assert.equal(current['[data-pickup-date]'].value,''); assert.equal(current['[data-pickup-date]'].max,'');
 assert.equal(current['[data-holiday-form-context]'].hidden,false);
 const old=run('?holiday=thanksgiving',Date.parse('2026-12-06T12:00:00-06:00'));
 assert.equal(old['[data-order-type]'].value,'Cookies by the dozen'); assert.match(old['[data-holiday-form-context]'].textContent,/has ended/);
 const expired=run('?holiday=christmas',Date.parse(offer.expiresAt));
 assert.equal(expired['[data-order-type]'].value,'Cookies by the dozen'); assert.equal(expired['[data-christmas-option]'].removed,true);
});
