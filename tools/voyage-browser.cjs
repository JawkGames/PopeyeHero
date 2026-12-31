const browser=require('./browser.cjs'),assert=require('node:assert/strict');
const desktop=process.argv[2]==='desktop',fast=process.env.FAST==='1',width=desktop?1100:390,height=desktop?710:844;
browser(async(p,u)=>{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error')errors.push(e.text())});p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 await p.addInitScript(({desktop,fast})=>{
  if(!localStorage.getItem('popeye-hero-v1'))localStorage.setItem('popeye-hero-v1',JSON.stringify({cleared:desktop?25:4,coins:15000,tutorial:false,sound:2,activeLevels:{shield:2,rage:2,dash:1,roll:1,spinach:1,stealth:1,heal:1},activeSlots:[{id:'shield',x:.75,y:.79,size:1}],slotAdProgress:desktop||fast?3:0}));
  const original=Date.now.bind(Date);window.testClockOffset=0;Date.now=()=>original()+window.testClockOffset;
 },{desktop,fast});
 await p.route('**/js/main.js',async r=>{const f=await r.fetch();await r.fulfill({response:f,body:(await f.text())+'\nwindow.test={world,save,capacity,get run(){return run},get page(){return page},get panel(){return panel},get stage(){return stage},get stick(){return stick},get dx(){return dx},get res(){return res}};'});});
 await p.goto(u+'/?testads=1');await p.waitForFunction(()=>window.test?.page==='home',null,{timeout:90000});
 await p.evaluate(()=>{const w=test.world,r=w.r,draw=r.render.bind(r);let last=0;r.render=(...args)=>{const now=performance.now();if(now-last>=320){last=now;draw(...args);}};});
 assert.equal(await p.locator('.build-label').innerText(),'v1.7.0');
 const cmd=(n)=>p.locator('[data-cmd="'+n+'"]');
 async function tap(n){await p.evaluate(n=>{const b=document.querySelector('[data-cmd="'+n+'"]');if(!b||b.disabled)throw Error('Unavailable '+n);b.click();},n);}
 async function page(x){await p.waitForFunction(x=>test.page===x,x,{timeout:100000});}
 async function panel(x){await p.waitForFunction(x=>test.panel===x,x,{timeout:100000});}
 await tap('hero');await tap('tab:1');await tap('layout');await page('layout');
 assert.equal(await p.locator('.fullEditor').count(),1);
 assert.equal(await p.locator('.slotGhost').count(),desktop?0:fast?5:6);
 const layout=await p.locator('.battleLayout').boundingBox();assert(layout.x<width*.03&&layout.y>height*.35);
 const initial=await p.locator('.editorSkill').boundingBox();
 await cmd('sizeSkill:1').click({timeout:30000});
 assert.equal(await p.evaluate(()=>test.save.activeSlots[0].size),1.1);
 for(let i=0;i<9;i++)await tap('sizeSkill:1');
 const big=await p.locator('.editorSkill').boundingBox();assert(big.width>initial.width*1.8);
 assert.equal(await p.evaluate(()=>test.save.activeSlots[0].size),2);console.log('Full-size layout and + button',width,height,layout,big);
 // A real drag from the resized slot center to the opposite side.
 await p.mouse.move(big.x+big.width/2,big.y+big.height/2);await p.mouse.down();await p.mouse.move(layout.x+layout.width*.35,layout.y+layout.height*.34,{steps:5});await p.mouse.up();
 const moved=await p.evaluate(()=>test.save.activeSlots[0]);assert(moved.x<.6&&moved.y<.6&&moved.size===2);
 if(!desktop&&!fast){
   await tap('marketSlot');await tap('slotAd');await panel('adOffer');assert((await p.locator('.adPanel').innerText()).includes('0 / 3'));
   await tap('adWatch');await panel('testAd');await tap('testAdCancel');await panel('adOffer');
   assert.equal(await p.evaluate(()=>test.save.slotAdProgress),0);assert(!(await cmd('adWatch').isDisabled()));
   const stepClock=()=>p.evaluate(()=>window.testClockOffset+=91_000);
   await stepClock();await p.waitForFunction(()=>!document.querySelector('[data-cmd="adWatch"]').disabled);
   await tap('adWatch');await panel('testAd');await p.waitForFunction(()=>!document.querySelector('[data-cmd="testAdComplete"]').disabled);await tap('testAdComplete');await panel('adOffer');
   assert.equal(await p.evaluate(()=>test.save.slotAdProgress),1);await tap('adSkip');await page('shop');
   assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('popeye-hero-v1')).slotAdProgress),1);
   await tap('slotAd');await panel('adOffer');assert((await p.locator('.adPanel').innerText()).includes('1 / 3'));
   for(let i=0;i<2;i++){await stepClock();await p.waitForFunction(()=>!document.querySelector('[data-cmd="adWatch"]').disabled);await tap('adWatch');await panel('testAd');await p.waitForFunction(()=>!document.querySelector('[data-cmd="testAdComplete"]').disabled);await tap('testAdComplete');if(i===0)await panel('adOffer');}
   await page('shop');await tap('heroSkills');await tap('layout');await page('layout');assert.equal(await p.evaluate(()=>test.save.slotAdProgress),3);assert.equal(await p.evaluate(()=>test.capacity()),2);console.log('3 voluntarily completed slot adverts, cancel and persistent progress without countdown passed.');
 }
 await tap('layoutDone');await page('shop');await tap('skillSelect:rage');await tap('skillEquip:rage');assert.equal(await p.evaluate(()=>test.save.activeSlots.length),2);
 await tap('layout');await page('layout');const a=p.locator('[data-slot="rage"]'),b=p.locator('[data-slot="shield"]'),ab=await a.boundingBox(),bb=await b.boundingBox();
 await p.mouse.move(ab.x+ab.width/2,ab.y+ab.height/2);await p.mouse.down();await p.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2,{steps:6});await p.mouse.up();
 assert.equal(await p.evaluate(()=>test.save.activeSlots.find(s=>s.id==='rage').link),'shield');
 const exactEditor=await p.locator('#skillEditor').boundingBox();await tap('layoutDone');
 if(desktop){for(const id of ['dash','roll','spinach','stealth','heal']){await tap('skillSelect:'+id);await tap('skillEquip:'+id);}assert.equal(await p.evaluate(()=>test.save.activeSlots.length),7);}
 await tap('home');await page('home');await tap('start');await page('map');
 assert.equal(await p.locator('.voyageTarget').count(),5);
 assert.deepEqual(await p.evaluate(()=>test.world.voyage.nodes.map(n=>n.models.length)),[3,4,5,6,1]);
 const before=await p.evaluate(()=>({...test.world.voyage.position}));const selected=desktop?26:5;
 assert.equal(await p.evaluate(()=>test.stage),selected);
 await p.waitForFunction(()=>test.world.voyage.arrived,null,{timeout:100000});
 const after=await p.evaluate(()=>({...test.world.voyage.position}));assert(Math.hypot(after.x-before.x,after.z-before.z)>1);
 console.log('Visible actual 3D archipelago and travelling boat',before,after);
 await tap('start');await page('play');const actual=await p.locator('#activeSkills').boundingBox();
 for(const k of ['x','y','width','height'])assert(Math.abs(actual[k]-exactEditor[k])<1.1,k+' editor differs');
 const btn=p.locator('[data-cmd="skillUse:shield"]'),bounds=await btn.boundingBox();
 // Choose shield's outer side so linked rage isn't on top of it.
 const targetPoint={x:bounds.x+bounds.width*.22,y:bounds.y+bounds.height*.50};await p.mouse.move(targetPoint.x,targetPoint.y);await p.mouse.down();await p.mouse.up();
 assert(await p.evaluate(()=>test.run.active.left('shield')>0&&test.run.active.left('rage')>0&&!test.stick));
 console.log('Actual HUD geometry matches full-size editor and linked mouse cast activates both without movement.');
 if(desktop){assert.equal(await p.locator('.battleSkill').count(),7);await p.keyboard.press('Digit7');assert(await p.evaluate(()=>test.run.active.left('heal')>0));}
 if(!desktop){
   await p.evaluate(()=>{const r=test.run;r.wave=3;r.timeLeft=0;r.addZone(0,0,5,2);r.director(.02);});
   await p.waitForFunction(()=>test.run.bossIntro>0&&!!document.querySelector('.captainIntro'),null,{timeout:45000});
   assert(await p.evaluate(()=>test.run.boss&&test.run.enemies.length===1&&!test.run.zones.length));
   await p.waitForFunction(()=>!test.run.bossIntro,null,{timeout:100000});
   await p.evaluate(()=>{test.run.boss.hp=0;test.run.reap();});
   await p.waitForFunction(()=>test.run.defeatDelay>0&&!!test.world.defeatedModel,null,{timeout:45000});
   await panel('result');assert.equal(await p.evaluate(()=>test.save.cleared),5);assert(await p.evaluate(()=>test.res.slotReward));assert.equal(await p.evaluate(()=>test.capacity()),3);
   assert.equal(await p.locator('.slotReward').count(),1);assert.equal(await p.locator('.bossLootSummary').count(),1);
   await tap('leave:next');await page('map');assert.equal(await p.evaluate(()=>test.stage),6);
   console.log('Captain intro, safe hazard clear, defeat animation, permanent boss-slot reward, explicit continue verified.');
 }
 assert.deepEqual(errors,[]);
 console.log('All actual WebGL UI assertions passed',width,height);
},width,height)
