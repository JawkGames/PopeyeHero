const browser=require('./browser.cjs'),assert=require('node:assert/strict');
browser(async(p,u)=>{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 await p.addInitScript(()=>localStorage.setItem('popeye-hero-v1',JSON.stringify({coins:20000,gems:0,cleared:1,tutorial:false})));
 await p.route('**/js/main.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:(await r.text())+'\nwindow.test={save,world,get page(){return page},get panel(){return panel},freezeReveal(){clearTimeout(lootRevealTimer)}};let paint=0;const render=world.r.render.bind(world.r);world.r.render=(...a)=>{if(performance.now()-paint>1000){paint=performance.now();render(...a)}};'});});
 await p.goto(u+'/?testads=1',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.test?.page==='home',null,{timeout:90000});
 const tap=async c=>{const x=p.locator('[data-cmd="'+c+'"]').first();await x.click({timeout:30000});};
 const list=p.locator('.richChestShop'),cdp=await p.context().newCDPSession(p);
 const state=()=>p.evaluate(()=>JSON.stringify({coins:test.save.coins,gems:test.save.gems,e:test.save.equipment}));
 const gesture=async(start,end)=>{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...start,id:1}]});for(let i=1;i<=6;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:start.x+(end.x-start.x)*i/6,y:start.y+(end.y-start.y)*i/6,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(350);};
 await tap('shop');await list.waitFor();
 for(const [w,h] of (process.env.REEL_ONLY?[]:[[360,640],[390,844],[844,390],[1280,720]])){
  await p.setViewportSize({width:w,height:h});await list.evaluate(a=>a.scrollTop=0);
  const l=await list.boundingBox();const old=await state();
  // Start over a chest control, not an empty margin. Real CDP finger drag.
  const target=await p.evaluate(()=>{const r=document.querySelector('.richChestShop').getBoundingClientRect();let best;
    for(const e of document.querySelectorAll('.marketChest button')){const b=e.getBoundingClientRect(),y=Math.min(b.bottom-4,r.bottom-6);if(y>Math.max(r.top+15,b.top+3,r.top+r.height*.42)&&(!best||y>best.y))best={x:b.left+b.width/2,y};}
    return best||{x:r.left+r.width*.25,y:r.top+r.height*.8};});
  await gesture(target,{x:target.x,y:l.y+l.height*.10});assert(await list.evaluate(e=>e.scrollTop>12),'finger scroll '+w);assert.equal(await state(),old);assert.equal(await p.evaluate(()=>test.panel),'');
  const up=await list.evaluate(e=>e.scrollTop);await gesture({x:l.x+l.width*.34,y:l.y+l.height*.12},{x:l.x+l.width*.34,y:l.y+l.height*.87});assert(await list.evaluate(e=>e.scrollTop)<up,'reverse swipe '+w);assert.equal(await state(),old);
  await list.evaluate(e=>e.scrollTop=0);await p.mouse.move(l.x+l.width*.38,l.y+l.height*.75);await p.mouse.down();await p.mouse.move(l.x+l.width*.38,l.y+l.height*.15,{steps:6});await p.mouse.up();assert(await list.evaluate(e=>e.scrollTop>10),'mouse drag '+w);assert.equal(await state(),old);
  // Reach the last section using actual touch pans (not assignment of scrollTop).
  for(let n=0;n<30 && await list.evaluate(e=>e.scrollHeight-e.clientHeight-e.scrollTop>5);n++)await gesture({x:l.x+l.width*.45,y:l.y+l.height*.85},{x:l.x+l.width*.45,y:l.y+l.height*.14});
  assert(await list.evaluate(e=>e.scrollHeight-e.clientHeight-e.scrollTop<12),'bottom '+w);assert.equal(await state(),old);assert.equal(await p.evaluate(()=>test.panel),'');
  console.log(w+'×'+h+' touch both ways, mouse, bottom and no purchase/ad passed');
 }
 await p.setViewportSize({width:390,height:844});
 // A normal tap after a drag still works and modal retains scroll.
 await p.locator('[data-cmd="chestInfo:goldRoyal"]').scrollIntoViewIfNeeded(); const s0=await list.evaluate(e=>e.scrollTop);
 await tap('chestInfo:goldRoyal');await p.waitForSelector('.chestDetailPanel');await tap('chestInfoClose');assert(Math.abs(await list.evaluate(e=>e.scrollTop)-s0)<3);
 // Inspect the actual recorded winners, all five full color backgrounds, exact center and both ends.
 await p.locator('[data-cmd="chestOpen:dailyFree"]').scrollIntoViewIfNeeded();const opened=await p.evaluate(()=>{document.querySelector('[data-cmd="chestOpen:dailyFree"]').click();test.freezeReveal();return test.panel});assert.equal(opened,'lootReveal');await p.emulateMedia({reducedMotion:'reduce'});await p.waitForSelector('.lootRevealPanel');const result=await p.evaluate(()=>{
 const grades=[...new Set([...document.querySelectorAll('.reelCell')].map(e=>e.dataset.tier))].sort().map(t=>{const e=document.querySelector('.reelCell[data-tier="'+t+'"]');return {t,color:getComputedStyle(e).backgroundImage,label:e.querySelector('.reelTier').textContent};});
 const lanes=[...document.querySelectorAll('.lootReel')].map(e=>{const b=e.getBoundingClientRect(),track=e.querySelector('.reelTrack').getBoundingClientRect(),w=e.querySelector('.reelWinner').getBoundingClientRect();return {center:Math.abs((w.x+w.width/2)-(b.x+b.width/2)),covers:track.x<=b.x+1&&track.right>=b.right-1,actual:e.querySelector('.reelWinner img').src.split('/').pop()};});
 return {grades,lanes,pending:test.save.equipment.pending};});
 assert.equal(result.grades.length,5);assert.equal(new Set(result.grades.map(x=>x.color)).size,5);assert.deepEqual(result.grades.map(x=>x.label),['Yaygın','Ender','Nadir','Efsane','Mitik']);
 assert(result.lanes.every(x=>x.center<2&&x.covers),JSON.stringify(result.lanes));assert.deepEqual(result.lanes.map(x=>x.actual),result.pending.candidates.map(x=>'equip-'+x.set+'-'+x.slot+'.webp'));
 await p.screenshot({path:'/tmp/hero-v11818-rarity.png'});await p.evaluate(()=>document.querySelector('[data-cmd=skipLootReveal]')?.click());await p.waitForSelector('.lootChoices');assert.deepEqual(await p.evaluate(()=>test.save.equipment.pending),result.pending);
 await tap('chestChoose:0');await p.waitForSelector('.lootResultItems');assert.equal(await p.evaluate(()=>test.save.equipment.inventory.length),1);
 assert.deepEqual(errors,[]);console.log('Five complete colors and text tiers, three centered saved winners, no empty lane, skip and claim verified.');
},390,844).catch(e=>{console.error(e);process.exitCode=1});
