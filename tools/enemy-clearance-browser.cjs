const browser=require('./browser.cjs'),assert=require('node:assert/strict');
browser(async(p,u)=>{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
 await p.addInitScript(()=>localStorage.setItem('popeye-hero-v1',JSON.stringify({coins:10000,cleared:4,tutorial:false,activeLevels:{dash:1},activeSlots:[{id:'dash',x:.8,y:.8,size:1}],skillLayoutVersion:2})));
 await p.route('**/js/main.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:(await r.text())+'\nwindow.test={world,save,actions,get run(){return run},get page(){return page},get panel(){return panel},enemyProgress,waveProgress,updateHud};let paint=0;const render=world.r.render.bind(world.r);world.r.render=(...a)=>{if(performance.now()-paint>1000){paint=performance.now();render(...a)}};'});});
 await p.goto(u+'/?testads=1',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.test?.page==='home',null,{timeout:90000});
 const tap=async cmd=>{const l=p.locator('[data-cmd="'+cmd+'"]').first();await l.waitFor({timeout:30000});await l.click({timeout:30000});};
 const enter=async stage=>{await p.evaluate(stage=>test.actions.stage(stage),stage);await p.waitForSelector('.voyageScreen');await tap('start');await p.evaluate(()=>{const v=test.world.voyage;if(v&&!v.arrived)for(let i=0;i<600&&!v.arrived;i++)v.tick(.05)});await p.waitForSelector('.battle',{timeout:90000});await p.evaluate(()=>test.run.player.invul=100000);};
 const state=()=>p.evaluate(()=>{const r=test.run,g=test.enemyProgress(r);return {phase:test.waveProgress(r).phase,result:r.result,pending:g.pending,live:r.enemies.length,children:g.children,fraction:g.fraction,bar:parseFloat(document.querySelector('#waveProgressFill').style.width),label:document.querySelector('#waveProgressLabel').textContent,kills:r.kills,total:g.total,clock:document.querySelector('#clock').textContent,boss:r.boss?.index}});
 await enter(1);assert.equal(await p.locator('#count').count(),0);
 let s=await state();assert.equal(s.total,744);assert(s.fraction<.01);assert(s.bar<1);
 await p.evaluate(()=>{const r=test.run;for(let i=r.wave;i<=3;i++){r.spawn=1e9;r.director(r.timeLeft+.001)}test.updateHud()});s=await state();assert.equal(s.phase,'clearing');assert.equal(s.result,null);assert(s.pending>0);assert(s.bar<100);assert(s.label.includes('Son düşmanları'));
 // Let the actual director drain scheduled enemies using real combat strike/reap;
 // leave one living final opponent visible and unkillable by incidental auto-fire.
 await p.evaluate(()=>{const r=test.run;let loops=0;while(test.enemyProgress(r).pending||r.pendingChildren.length){
  if(++loops>10000)throw Error('stuck scheduled quota');r.spawn=0;r.director(.016);
  for(const e of r.enemies)if(e.hp>0)r.strike(e,e.hp*2+10,'blast');
  // Preserve the final primary opponent instead of resolving it this cycle.
  if(!test.enemyProgress(r).pending&&!r.pendingChildren.length&&r.enemies.length){const e=r.enemies.at(-1);e.hp=e.maxHp=1000000;r.testLast=e;}
  r.reap();
 }
 while(r.enemies.length>1){for(const e of r.enemies)if(e!==r.testLast&&e.hp>0)r.strike(e,e.hp*2+10,'blast');r.reap();}
 if(!r.testLast||r.enemies.length!==1)throw Error('no final live body');r.director(120);
  // The synthetic rapid replay spawns hundreds of drops in a single frame.
  // Remove them here to avoid an unrelated draft modal pausing the last-hit UI test.
  r.drops.length=0;r.xp=0;test.world.fx.clear();test.updateHud();});
 s=await state();assert.equal(s.pending,0);assert.equal(s.live,1);assert.equal(s.result,null);assert(s.bar<100);assert(s.fraction<1);assert.equal(await p.locator('#count').count(),0);await p.waitForTimeout(500);assert.equal((await state()).result,null);console.log('Normal stage timer expired, all scheduled primary spawned, final live mob remains, no win and incomplete bar.',s);
 if(process.env.PREVIEW)await p.screenshot({path:'/tmp/hero-clearance-last-390.png',timeout:60000});
 await p.evaluate(()=>{const r=test.run;r.strike(r.testLast,2000000,'blast');r.reap();r.director(.016);test.updateHud()});assert.equal((await state()).result,'win');await p.waitForFunction(()=>test.panel==='result',null,{timeout:90000});assert.equal((await state()).result,'win');assert.equal((await state()).bar,100);console.log('Actual final enemy defeated: bar reaches 100 and victory modal displayed.');
 await tap('leave:home');await p.waitForFunction(()=>test.page==='home',null,{timeout:90000});
 await enter(5);const portrait=await p.locator('.waveEndpoint').getAttribute('data-boss-index');await p.evaluate(()=>{const r=test.run;r.spawnEnemy(r.roster[0],0,4);r.wave=3;r.timeLeft=0;r.director(.016);test.updateHud()});s=await state();assert.equal(s.boss,Number(portrait));assert.equal(s.bar,100);assert.equal(s.live,1);await p.waitForSelector('.captainIntro');
 await p.evaluate(()=>{const r=test.run;r.bossIntro=0;r.boss.move='roar';r.boss.aim=0;r.release(r.boss);for(const e of r.enemies)if(!e.boss)e.hp=e.maxHp=100000;r.strike(r.boss,r.boss.hp*2,'blast');r.reap();test.updateHud();});
 await p.waitForFunction(()=>test.run.defeatDelay>0&&test.world.defeatedModel,null,{timeout:45000});assert.equal((await state()).result,null);assert.equal((await state()).live,2);
 await p.evaluate(()=>{const r=test.run;for(let i=0;i<120;i++)r.step(1/60);test.updateHud()});await p.waitForFunction(()=>!test.run.defeatDelay,null,{timeout:45000});s=await state();assert.equal(s.result,null);assert.equal(s.live,2);assert(s.label.includes('Son düşmanları'));assert.equal(s.bar,100);console.log('Boss died after real defeat animation; summoned living add bodies remain, victory blocked.');
 await p.evaluate(()=>{const r=test.run;const [a,b]=r.enemies;r.strike(a,a.hp*2,'blast');r.reap();r.director(30);test.updateHud()});assert.equal((await state()).live,1);assert.equal((await state()).result,null);
 await p.evaluate(()=>{const r=test.run;for(const e of r.enemies)r.strike(e,e.hp*2,'blast');r.reap();r.director(.016);test.updateHud()});await p.waitForFunction(()=>test.panel==='result',null,{timeout:90000});assert.equal((await state()).result,'win');assert.deepEqual(errors,[]);console.log('Boss last summoned enemy physically defeated: victory modal only after clearance. Actual WebGL browser passed.');
},390,844).catch(e=>{console.error(e);process.exitCode=1});
