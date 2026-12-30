const browser=require('./browser.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
async function test(w,h,full){
 await browser(async(p,u)=>{
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  await p.addInitScript(()=>{if(!localStorage.getItem('popeye-hero-v1'))localStorage.setItem('popeye-hero-v1',JSON.stringify({cleared:1,energy:{value:5,since:Date.now()},tutorial:false}));const now=Date.now.bind(Date);window.adClock=0;Date.now=()=>now()+window.adClock;});
  await p.route('**/js/main.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:(await r.text())+'\nwindow.test={world,save,get run(){return run},get page(){return page},get panel(){return panel},store,actions,offers,close};let testLast=0;const testRender=world.r.render.bind(world.r);window.test.drawNow=()=>testRender(world.scene,world.camera);world.r.render=(...a)=>{if(performance.now()-testLast>120){testLast=performance.now();testRender(...a)}};'});});
  const panel=async n=>p.waitForFunction(n=>window.test?.panel===n,n,{timeout:90000});
  const page=async n=>p.waitForFunction(n=>window.test?.page===n,n,{timeout:90000});
  const tap=async n=>p.evaluate(n=>{const el=document.querySelector('[data-cmd="'+n+'"]');if(!el||el.disabled)throw Error('Missing/disabled: '+n);el.click();},n);
  const advance=async()=>{await p.evaluate(()=>window.adClock+=91000);await p.waitForFunction(()=>!document.querySelector('[data-cmd="adWatch"]')?.disabled);};
  const watch=async(type,complete)=>{await tap('adWatch');await panel('testAd');assert((await p.locator('.modal').textContent()).includes(type));if(complete){await p.waitForFunction(()=>!document.querySelector('[data-cmd=testAdComplete]').disabled);await tap('testAdComplete');}else await tap('testAdCancel');};
  await p.goto(u+'/?testads=1');await page('home');await tap('start');await page('map');
  const route=await p.evaluate(()=>test.world.voyage.route);assert.equal(route[0].x,-3.12);assert.equal(route[0].z,10.2);
  await tap('start');await page('play');console.log(w+'x'+h+' entered actual battlefield');
  await p.evaluate(()=>{const r=test.run;r.player.invul=100;r.level=6;r.rollOffers();test.offers();});await panel('draft');
  assert.equal(await p.locator('.draftGrid .card').count(),5);
  const fit=await p.evaluate(()=>{const a=document.querySelector('.panel.choices'),b=a.getBoundingClientRect();return {x:b.x,y:b.y,r:b.right,b:b.bottom,scroll:a.scrollHeight,client:a.clientHeight,overflow:a.scrollWidth-a.clientWidth};});
  assert(fit.x>=0&&fit.y>=0&&fit.r<=w+1&&fit.b<=h+1&&fit.overflow<=1,JSON.stringify(fit));
  if(full){
    // Rejecting a reward preserves five cards. Completing short ad grants exactly two choices.
    await tap('draftAd:1');await watch('Ödüllü geçiş',false);await panel('adOffer');await tap('adSkip');await panel('draft');assert.equal(await p.locator('.draftGrid .card').count(),5);
    await tap('draftAd:1');await advance();await watch('Ödüllü geçiş',true);await panel('draft');
    assert.equal(await p.evaluate(()=>test.run.draftPicks),2);await tap('choose:0');await panel('draft');assert.equal(await p.locator('.draftGrid .card').count(),4);assert.equal(await p.locator('[data-cmd^="draftAd:"]').count(),0);
    await tap('choose:0');await panel('');assert.equal(await p.evaluate(()=>test.run.offers),null);
    await p.evaluate(()=>{test.run.rollOffers();test.offers();});await panel('draft');await tap('draftAd:2');await advance();await watch('Ödüllü reklam',true);await panel('');assert.equal(await p.evaluate(()=>test.run.offers),null);
  }else {await tap('choose:0');await panel('');}
  console.log(w+'x'+h+' draft reward tests passed');await tap('pause');await panel('pause');const cmd=await p.locator('[data-cmd^="pauseSkill:"]').first().getAttribute('data-cmd');await tap(cmd);assert(await p.locator('#pauseSkillDetail').isVisible());assert((await p.locator('#pauseSkillDetail').textContent()).includes('Rütbe'));await tap(cmd);assert(!(await p.locator('#pauseSkillDetail').isVisible()));
  // Real WebGL scene with a controlled sample of hostile and friendly projectiles.
  await p.evaluate(()=>{const r=test.run;r.shots=[];r.enemies=[];for(const k of ['firebrand','frostbite','stormshot','venom'])r.ranks[k]=0;for(let i=0;i<6;i++){r.shot({x:r.player.x-2.1+i*.82,z:r.player.z+2,y:.7},['cannon','rapid','bubble','harpoon','ice','thunder'][i],Math.PI/4,.01,1,.19,{life:60});r.shot({x:r.player.x-2.1+i*.82,z:r.player.z-2,y:.7},i%2?'enemyBolt':'enemySpit',-Math.PI/4,.01,1,.19,{life:60,enemy:true,visual:i});}for(const [i,value] of [1,5,10,50].entries())r.drops.push({kind:'gem',x:r.player.x-1.5+i,z:r.player.z+4,value,age:0,pull:false});test.world.tick(.016,r);});
  await p.waitForFunction(()=>test.world.ordnance.count>=12,null,{timeout:30000});
  assert(await p.evaluate(()=>[...test.world.ordnance.models.values()].filter(m=>m.count>0).every(m=>m.isInstancedMesh&&m.material.map===null&&m.geometry.boundingBox.getSize(m.position.clone()).y>.1)));
  await p.evaluate(()=>{test.world.tick(.12,test.run);});
  const png=await p.evaluate(()=>{test.drawNow();return document.querySelector('canvas').toDataURL('image/png');});fs.writeFileSync('/tmp/hero-combat-'+w+'x'+h+'.png',Buffer.from(png.split(',')[1],'base64'));
  assert.deepEqual(errors,[]);
  console.log(w+'x'+h+': five cards fit; pause detail; real instanced 3D meshes; no WebGL/page/HTTP errors.'+(full?' Cancelled ad, 2 picks, 5 picks passed.':''));
 },w,h);
}
(async()=>{await test(375,667,true);await test(844,390,false);})().catch(e=>{console.error(e);process.exitCode=1;});
