const browser=require('./browser.cjs'),assert=require('node:assert/strict'),fs=require('fs');
browser(async(p,u)=>{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
 await p.route('**/js/main.js',async route=>{let res=await route.fetch();await route.fulfill({response:res,body:(await res.text())+'\nwindow.test={get run(){return run},save,world,get page(){return page},get panel(){return panel}};'});});
 await p.goto(u+'/?testads=1');await p.waitForFunction(()=>window.test?.page==='home',null,{timeout:60000});
 const tap=n=>p.evaluate(n=>{const e=document.querySelector('[data-cmd="'+n+'"]');if(!e||e.disabled)throw Error(n);e.click();},n);
 await tap('shop');await tap('marketWardrobe');
 await tap('try:4');assert.equal(await p.evaluate(()=>test.world.hero.userData.costumeStyle),4);
 if(process.env.PREVIEW){await p.waitForTimeout(150);await p.screenshot({path:'/tmp/hero-wardrobe.png',timeout:20000});}
 await tap('try:1');await tap('buySuit');assert.equal(await p.evaluate(()=>test.save.classOwned.length),1);
 await p.evaluate(()=>test.save.coins=100000);await tap('buySuit');
 assert.equal(await p.evaluate(()=>test.save.classId),'sailor');assert.equal(await p.evaluate(()=>test.save.coins),95800);
 await p.evaluate(()=>{const now=Date.now.bind(Date);window.adClock=0;Date.now=()=>now()+window.adClock;});
 await tap('try:3');await tap('rewardSuit');await tap('adWatch');await tap('testAdCancel');await p.waitForFunction(()=>test.panel==='adOffer');await tap('adSkip');assert.equal(await p.evaluate(()=>test.save.classAdProgress),0);
 for(let i=0;i<5;i++){await p.evaluate(()=>window.adClock+=91000);await tap('rewardSuit');await p.waitForFunction(()=>!document.querySelector('[data-cmd="adWatch"]').disabled);await tap('adWatch');await p.waitForFunction(()=>document.querySelector('[data-cmd="testAdComplete"]')&&!document.querySelector('[data-cmd="testAdComplete"]').disabled);await tap('testAdComplete');await p.waitForFunction(()=>test.page==='wardrobe'&&!test.panel);}

 assert.equal(await p.evaluate(()=>test.save.classAdProgress),5);
 assert(await p.evaluate(()=>test.save.classOwned.includes('diver')));
 await tap('heroWardrobe');await tap('try:3');await tap('wear');await tap('home');await tap('start');await p.waitForSelector('.voyageScreen');await tap('start');await p.waitForSelector('.battle',{timeout:90000});
 assert.equal(await p.evaluate(()=>test.run.character.id),'diver');assert.equal(await p.evaluate(()=>test.run.weapon),1);
 assert.equal(await p.evaluate(()=>test.world.hero.userData.costumeStyle),3);
 const ranged=await p.evaluate(()=>{
  const r=test.run,e=r.spawnEnemy(2,0,7);e.aim=Math.PI;e.move='shot';
  r.release(e);test.world.tick(.016,r);
  const projectile=r.shots.find(s=>s.kind==='enemySpit');
  return !!projectile&&test.world.puffs.every(q=>Number.isFinite(q.dx+q.dz));
 });assert(ranged);
 await tap('pause');await tap('quit');
 // Confirm menu persistence and no accidental purchase with reload.
 await p.reload();await p.waitForFunction(()=>window.test?.page==='home');
 assert.equal(await p.evaluate(()=>test.save.classId),'diver');
 assert.equal(await p.evaluate(()=>test.save.classAdProgress),5);
 await tap('shop');await tap('marketWardrobe');await tap('try:6');await tap('buySuit');await tap('heroWardrobe');await tap('try:6');await tap('wear');await tap('home');await tap('start');await p.waitForSelector('.voyageScreen');await tap('start');await p.waitForSelector('.battle',{timeout:90000});
 assert.equal(await p.evaluate(()=>test.run.ranks.stormshot),1);assert.equal(await p.evaluate(()=>test.run.weapon),8);
 assert.deepEqual(errors,[]);console.log('Class showroom, insufficient gold, unlock, cancel, five test rewards, equip, persistence, starter weapon and WebGL passed.');
},430,890)
