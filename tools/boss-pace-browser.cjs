const browser=require('./browser.cjs'),assert=require('node:assert/strict');
browser(async(p,u)=>{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 await p.addInitScript(()=>localStorage.setItem('popeye-hero-v1',JSON.stringify({cleared:24,tutorial:false,sound:2})));
 await p.route('**/js/main.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:(await r.text())+'\nwindow.test={world,save,actions,get run(){return run},get page(){return page},get panel(){return panel}};let lastPaint=0;const render=world.r.render.bind(world.r);window.test.render=()=>render(world.scene,world.camera);world.r.render=(...a)=>{if(performance.now()-lastPaint>160){lastPaint=performance.now();render(...a)}};'});});
 const page=async n=>p.waitForFunction(n=>window.test?.page===n,n,{timeout:90000});
 const tap=async n=>p.evaluate(n=>{const e=document.querySelector('[data-cmd="'+n+'"]');if(!e||e.disabled)throw Error(n);e.click();},n);
 await p.goto(u+'/?testads=1',{waitUntil:'domcontentloaded',timeout:90000});await page('home');await tap('start');await page('map');await tap('start');await page('play');await tap('pause');
 const result=await p.evaluate(async()=>{
  const {BOSS_BALANCE}=await import('/js/bosses.js'),w=test.world,r=test.run,p=r.player;r.enemies=[];r.shots=[];r.zones=[];p.invul=1e6;
  const e=r.spawnEnemy(r.bossIndex,p.x,p.z+5,true);e.age=1;r.boss=e;e.aim=Math.PI;e.wind=0;e.move='meteor';r.release(e);
  const meteors=r.zones.length,delay=r.zones[0].period;r.hazards(.02);w.tick(.016,r);test.render();
  const warnings=r.warnings.length,draws=w.r.info.render.calls;
  e.move='fan';r.release(e);w.tick(.016,r);test.render();
  return {stage:r.stage,meteors,firstDelay:delay,warnings,draws,bulletCount:r.shots.length,rendered:w.ordnance.count,ratio:BOSS_BALANCE,actor:w.actors.has(e)};
 });
 assert.equal(result.stage,25);assert.equal(result.meteors,8);assert.equal(result.firstDelay,.475);assert.equal(result.warnings,8);assert(result.draws>0&&result.bulletCount>0&&result.rendered===result.bulletCount&&result.actor);assert.deepEqual(errors,[]);
 console.log('Real WebGL captain, 8 falling meteors, halved delay, warnings and volumetric projectile render:',result);
},1280,720).catch(e=>{console.error(e);process.exitCode=1});
