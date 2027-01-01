const browser=require('./browser.cjs'),assert=require('node:assert/strict');
browser(async(p,u)=>{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
 await p.addInitScript(()=>{
   if(!localStorage.getItem('popeye-hero-v1'))localStorage.setItem('popeye-hero-v1',JSON.stringify({coins:90000,gems:1000,energy:{value:5,since:Date.now()},classOwned:['sailor','inferno'],tutorial:false,sound:2,activeLevels:{roll:1},activeSlots:[{id:'roll',x:.7,y:.5}]}));
   if(!localStorage.getItem('popeye-hero-billing-preview-v1'))localStorage.setItem('popeye-hero-billing-preview-v1',JSON.stringify({coins:5000,energy:{value:5,since:Date.now()},tutorial:false,sound:2}));
 });
 await p.route('**/js/main.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:(await r.text())+'\nwindow.test={save,world,actions,store,finish,get run(){return run},get page(){return page},get panel(){return panel},get res(){return res},get fitting(){return fitting}};let lastPaint=0;const render=world.r.render.bind(world.r);world.r.render=(...a)=>{if(performance.now()-lastPaint>135){lastPaint=performance.now();render(...a)}};'});});
 const goto=async q=>{await p.goto(u+'/'+q,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.test?.page==='home',null,{timeout:90000});};
 const wait=async (k,v)=>p.waitForFunction(([k,v])=>test[k]===v,[k,v],{timeout:90000});
 const tap=async cmd=>{const el=p.locator('[data-cmd="'+cmd+'"]').first();await el.waitFor({timeout:45000});await el.click({timeout:45000});};
 const act=cmd=>p.evaluate(cmd=>{const el=document.querySelector('[data-cmd="'+cmd+'"]');if(!el||el.disabled)throw Error('missing '+cmd);el.click()},cmd);
 const wallet=()=>p.evaluate(()=>({gems:test.save.gems,coins:test.save.coins,owned:test.save.classOwned.slice()}));
 await goto('?testads=1');await tap('shop');await tap('marketWardrobe');await wait('page','wardrobe');
 assert.equal(await p.locator('.classTile').count(),30);assert.equal(await p.locator('.classTile').first().getAttribute('aria-label'),'Klasik Popeye');
 await act('try:1');assert((await p.locator('.classInfo').innerText()).includes('115'));assert((await p.locator('.classInfo').innerText()).includes('Liman Saçması'));assert.equal(await p.evaluate(()=>test.world.hero.userData.costumeStyle),1);
 await act('try:3');assert((await p.locator('.classInfo').innerText()).includes('108'));assert.equal(await p.evaluate(()=>test.world.hero.userData.costumeStyle),3);
 // The portrait, details and purchase button fit on four common phone/PC layouts.
 for(const [w,h] of [[360,640],[390,844],[844,390],[1280,720]]){
  await p.setViewportSize({width:w,height:h});await p.waitForTimeout(200);
  const layout=await p.evaluate(()=>{const box=k=>{const r=document.querySelector(k).getBoundingClientRect();return [r.x,r.y,r.right,r.bottom]};return {closet:box('.classCloset'),stats:box('.classBaseStats'),top:box('.top'),title:box('.className'),hero:test.world.showroomLayout}});
  for(const b of [layout.closet,layout.top])assert(b[0]>=-2&&b[2]<=w+2&&b[1]>=-3&&b[3]<=h+3,JSON.stringify([w,h,layout]));
  assert(layout.hero&&layout.hero.scale>=.43&&layout.hero.scale<=1,JSON.stringify(layout));
 }
 await p.setViewportSize({width:390,height:844});
 await act('try:18');assert((await p.locator('[data-cmd=buySuit]').innerText()).includes('300 elmas'));let before=await wallet();await tap('buySuit');let after=await wallet();assert.equal(before.gems-after.gems,300);assert.equal(before.coins,after.coins);assert(after.owned.includes('knight'));
 await act('try:10');assert(await p.locator('[data-cmd=buyPaidSuit]').isDisabled());assert((await p.locator('.classTrait').innerText()).includes('%8'));await p.evaluate(()=>test.actions.buyPaidSuit());assert(!(await wallet()).owned.includes('vampire'));
 await act('try:7');assert((await p.locator('.classCloset').innerText()).includes('Sahip olundu')); // grandfathered
 await tap('billing');await wait('page','billing');assert.equal(await p.locator('.gemBonus:not(.base)').count(),5);assert((await p.locator('.billingScroll').innerText()).includes('80.000 elmas'));assert(!(await p.locator('.premiumBanner').innerText()).includes('ücretli ürünler'));
 await tap('billingBack');await wait('page','wardrobe');assert.equal(await p.evaluate(()=>test.fitting),7);
 await p.evaluate(()=>test.actions.home());await tap('start');await wait('page','map');await act('start');await wait('page','play');
 assert.equal(await p.locator('#combo').count(),0);assert(await p.locator('#activeSkills').isVisible());
 await p.evaluate(()=>{test.run.ranks.cross=1;});await tap('pause');await wait('panel','pause');assert((await p.getByLabel('Etkin güçler').innerText()).includes('Dört Yöne Ateş'));await tap('pauseSkill:cross');assert((await p.locator('#pauseSkillDetail').innerText()).includes('arkaya'));
 console.log('Showroom, price routes, responsive layout and pause details passed.');
 const result=async()=>{await p.evaluate(()=>{const r=test.run;r.gold=101;r.player.hp=0;r.finish('lose');test.finish(true)});await wait('panel','result');assert.equal(await p.locator('[data-cmd^=resultAd]').count(),2);assert(!(await p.locator('.resultPanel').innerText()).toLowerCase().includes('altını 5 kat'));};
 await result();before=await wallet();await tap('resultAd:0');await wait('panel','adOffer');await tap('adWatch');await wait('panel','testAd');assert((await p.locator('.modal').innerText()).includes('Ödüllü geçiş'));await tap('testAdCancel');await wait('panel','adOffer');await tap('adSkip');await wait('panel','result');assert.equal((await wallet()).coins,before.coins);
 await tap('resultAd:0');await tap('adWatch');await wait('panel','testAd');await p.waitForFunction(()=>!document.querySelector('[data-cmd=testAdComplete]').disabled);await tap('testAdComplete');await wait('panel','result');assert.equal((await wallet()).coins,before.coins+51);assert.equal(await p.locator('[data-cmd^=resultAd]').count(),0);
 await tap('leave:start');await wait('page','play');await result();before=await wallet();await tap('resultAd:1');await tap('adWatch');await wait('panel','testAd');assert((await p.locator('.modal').innerText()).includes('Ödüllü reklam'));await p.waitForFunction(()=>!document.querySelector('[data-cmd=testAdComplete]').disabled);await tap('testAdComplete');await wait('panel','result');assert.equal((await wallet()).coins,before.coins+202);assert.equal(await p.locator('[data-cmd^=resultAd]').count(),0);
 console.log('Short/long reward and cancellation passed.');
 const original=await p.evaluate(()=>localStorage.getItem('popeye-hero-v1'));
 await goto('?testads=1&testbilling=1');await tap('billing');await tap('gemBuy:hero_gems_2000');assert.equal((await wallet()).gems,2200);
 await tap('billingBack');await tap('shop');await tap('marketWardrobe');await act('try:10');await tap('buyPaidSuit');assert((await wallet()).owned.includes('vampire'));assert((await p.locator('.classCloset').innerText()).includes('Sahip olundu'));
 assert.equal(await p.evaluate(()=>localStorage.getItem('popeye-hero-v1')),original);
 await p.evaluate(()=>test.actions.home());await tap('billing');await tap('subPreview');await tap('billingBack');
 await tap('start');await wait('page','map');await act('start');await wait('page','play');await result();before=await wallet();
 await tap('resultAd:1');assert.equal(await p.evaluate(()=>test.panel),'result');assert.equal((await wallet()).coins,before.coins+202);assert.equal(await p.locator('[data-cmd^=resultAd]').count(),0);
 assert.equal(await p.evaluate(()=>localStorage.getItem('popeye-hero-v1')),original);
 assert.deepEqual(errors,[]);console.log('Four showroom sizes, guard/diver actual models, gem debit once, legacy owned paid hero, disabled real checkout, bonus and test-only paid hero, hidden battle strip/pause detail, one short/one long result reward, cancellation, integer payouts and normal save isolation passed.');
},390,844).catch(e=>{console.error(e);process.exitCode=1});
