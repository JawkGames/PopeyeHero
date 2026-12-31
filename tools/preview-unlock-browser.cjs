const browser=require('./browser.cjs'),assert=require('node:assert/strict');
browser(async(p,u)=>{
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  await p.route('**/js/main.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:(await r.text())+'\nwindow.test={save,world,get run(){return run},get page(){return page},previewUnlock};'});});
  await p.goto(u);await p.waitForFunction(()=>window.test?.page==='home',null,{timeout:60000});
  const tap=n=>p.evaluate(n=>{const e=document.querySelector('[data-cmd="'+n+'"]');if(!e||e.disabled)throw Error(n);e.click();},n);
  await tap('shop');await tap('marketWardrobe');assert.equal(await p.locator('.classTile span').count(),14);
  await p.keyboard.press('KeyL');await p.keyboard.type('559254');assert.equal(await p.locator('.classTile span').count(),14);
  await p.keyboard.press('KeyL');await p.keyboard.type('559255');await p.waitForFunction(()=>test.previewUnlock.active);
  assert.equal(await p.locator('.classTile span').count(),0);
  await tap('heroWardrobe');await tap('try:8');await tap('wear');assert.equal(await p.evaluate(()=>test.save.classId),'cosmic');
  assert.deepEqual(await p.evaluate(()=>test.save.classOwned),['sailor']);
  await tap('heroWardrobe');await tap('try:0');await tap('gun:5');await tap('try:8');await tap('wear');assert.equal(await p.evaluate(()=>test.save.weapon),5);
  assert.deepEqual(await p.evaluate(()=>test.save.owned),[0]);assert.equal(await p.evaluate(()=>test.save.coins),0);
  await tap('home');await tap('start');await p.waitForSelector('.voyageScreen');await tap('start');await p.waitForSelector('.battle',{timeout:90000});
  assert.equal(await p.evaluate(()=>test.run.character.id),'cosmic');assert.equal(await p.evaluate(()=>test.run.weapon),4);
  const persisted=await p.evaluate(()=>JSON.parse(localStorage.getItem('popeye-hero-v1')));
  assert.equal(persisted.classId,'sailor');assert.equal(persisted.weapon,0);assert.deepEqual(persisted.classOwned,['sailor']);
  await tap('pause');await tap('quit');await p.reload({waitUntil:'domcontentloaded',timeout:60000});await p.waitForFunction(()=>window.test?.page==='home',null,{timeout:60000});
  assert(await p.evaluate(()=>test.previewUnlock.active));
  assert.deepEqual(errors,[]);console.log('15 classes and six base weapons unlocked in preview, no ownership/coin modifications, session-only persistence passed.');
},430,890)
