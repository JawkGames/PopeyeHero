const browser=require('./browser.cjs'),assert=require('node:assert/strict');
browser(async(p,u)=>{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
 await p.addInitScript(()=>localStorage.setItem('popeye-hero-v1',JSON.stringify({coins:5000,cleared:4,activeLevels:{dash:1},activeSlots:[{id:'dash',x:.88,y:.82,size:2}],skillLayoutVersion:2,classId:'vampire',classOwned:['sailor','vampire'],tutorial:false})));
 await p.route('**/js/main.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:(await r.text())+'\nwindow.test={world,save,actions,get run(){return run},get page(){return page},get panel(){return panel},waveProgress,enemyProgress,updateHud,get stick(){return stick}};let paint=0;const render=world.r.render.bind(world.r);world.r.render=(...a)=>{if(performance.now()-paint>600){paint=performance.now();render(...a)}};'});});
 await p.goto(u+'/?testads=1',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.test?.page==='home',null,{timeout:90000});
 const tap=async cmd=>{const l=p.locator('[data-cmd="'+cmd+'"]').first();await l.waitFor({timeout:30000});await l.click({timeout:30000});};
 const start=async()=>{await tap('start');await p.waitForSelector('.voyageScreen');await tap('start');await p.evaluate(()=>{const v=test.world.voyage;if(v&&!v.arrived)for(let i=0;i<600&&!v.arrived;i++)v.tick(.05)});await p.waitForSelector('.battle',{timeout:90000});};
 const state=()=>p.evaluate(()=>{const w=test.waveProgress(test.run);return {phase:w.phase,time:test.run.time,left:test.run.timeLeft,wave:test.run.wave,total:w.total,progress:parseFloat(document.querySelector('#waveProgressFill').style.width),remaining:w.remaining,timeFraction:w.fraction,enemy:test.enemyProgress(test.run),label:document.querySelector('#waveProgressLabel').textContent,boss:test.run.boss?.index,portrait:document.querySelector('.waveEndpoint')?.dataset.bossIndex};});
 await start();let s=await state();assert.equal(s.total,192);assert.equal(s.portrait,String(await p.evaluate(()=>test.run.bossIndex)));assert(s.label.includes('Kaptana'));assert.equal(await p.locator('#count').count(),0);console.log('Boss stage 5, 58/64/70 sec, exact upcoming boss portrait');
 for(const [w,h] of [[320,568],[390,844],[768,1024],[857,718],[1024,768],[1920,1080]]){
  await p.setViewportSize({width:w,height:h});await p.waitForTimeout(100);
  const b=await p.locator('#waveProgress').boundingBox(),hud=await p.locator('#activeSkills').boundingBox(),portrait=await p.locator('.waveEndpoint').boundingBox();
  assert(b.x>=0&&b.x+b.width<=w&&b.y+b.height<=h+1);assert(hud.y+hud.height<=b.y-1);assert(portrait.x+portrait.width<=w+1);
  assert.equal(await p.locator('#waveProgress').evaluate(e=>getComputedStyle(e).pointerEvents),'none');
  assert.equal(await p.locator('.waveTrack').evaluate(e=>getComputedStyle(e).pointerEvents),'none');
  console.log(w+'×'+h,'bar',b,'skill clearance',b.y-hud.y-hud.height);
 }
 await p.setViewportSize({width:390,height:844});
 const strip=await p.locator('#waveProgress').boundingBox();await p.mouse.move(strip.x+strip.width*.4,strip.y+strip.height*.5);await p.mouse.down();assert(await p.evaluate(()=>!!test.stick));await p.mouse.up();assert(!(await p.evaluate(()=>test.stick)));
 if(process.env.LAYOUT_ONLY){await p.screenshot({path:'/tmp/hero-wave-preview-390.png',timeout:60000});console.log('Final larger endpoint, readable timeline, six viewport bounds and joystick pass-through passed.');return;}
 await tap('pause');await p.waitForFunction(()=>test.panel==='pause');const paused=await state();await p.waitForTimeout(600);assert.deepEqual(await state(),paused);await tap('close');
 await p.evaluate(()=>test.run.extraCard());await p.waitForFunction(()=>test.panel==='draft');const draft=await state();await p.waitForTimeout(500);assert.deepEqual(await state(),draft);await tap('draftAd:0');await p.waitForFunction(()=>test.panel==='adOffer');await tap('adWatch');await p.waitForFunction(()=>test.panel==='testAd');const ad=await state();await p.waitForTimeout(500);assert.deepEqual(await state(),ad);await tap('testAdCancel');await p.waitForFunction(()=>test.panel==='adOffer');await tap('adSkip');await p.waitForFunction(()=>test.panel==='draft');assert.equal((await state()).left,draft.left);await tap('choose:0');console.log('Pause, level-up draft, actual optional test-ad modal and cancellation freeze timeline exactly.');
 // Advance real encounter director to near a wave boundary and verify the same timing UI.
 await p.evaluate(()=>{test.run.spawn=1e9;test.run.director(test.run.timeLeft-.1);test.updateHud()});s=await state();assert(s.timeFraction>0.29&&s.timeFraction<.31);assert(s.progress<100);
 await p.evaluate(()=>{test.run.director(.15);test.updateHud()});s=await state();assert.equal(s.wave,2);assert(s.timeFraction>.30&&s.timeFraction<.31);assert(s.progress<100);
 // Effective fractional gear/class healing generates one green combined positive label.
 await p.evaluate(()=>{const r=test.run;r.player.hp=r.player.maxHp-2;for(let i=0;i<10;i++)r.gearHeal(.03)});
 const heals=await p.locator('#numbers .heal').allTextContents();assert(heals.length<=2);assert(heals.every(x=>x!=='+0'));assert(heals.some(x=>x.includes(',')));console.log('Actual green fractional popup:',heals);
 await p.evaluate(()=>{const r=test.run;r.spawn=1e9;r.director(r.timeLeft+.04);r.spawn=1e9;r.director(r.timeLeft+.04);test.updateHud()});s=await state();assert.equal(s.progress,100);assert.equal(s.boss,Number(s.portrait));assert(s.phase==='arrival'||s.phase==='boss');await p.waitForSelector('.captainIntro');assert.equal(await p.locator('#boss').isVisible(),true);console.log('Third doubled wave ends at portrait and actual boss intro event; existing health bar active');
 await p.screenshot({path:'/tmp/hero-wave-boss-390.png',timeout:60000});
 await tap('pause');await tap('quit');await tap('home');await p.evaluate(()=>test.actions.stage(1));await p.waitForSelector('.voyageScreen');await tap('start');await p.evaluate(()=>{const v=test.world.voyage;if(v&&!v.arrived)for(let i=0;i<600&&!v.arrived;i++)v.tick(.05)});await p.waitForSelector('.battle',{timeout:90000});
 s=await state();assert.equal(s.total,168);assert(s.label.includes('Düşmanları temizle'));assert.equal(await p.locator('.waveEndpoint').count(),0);
 await p.evaluate(()=>{const r=test.run;r.spawn=1e9;r.director(r.timeLeft+.02);r.spawn=1e9;r.director(r.timeLeft+.02);r.spawn=1e9;r.director(r.timeLeft+.02);test.updateHud()});s=await state();assert(s.progress<100);assert.equal(s.phase,'clearing');assert(s.label.includes('Son düşmanları'));assert(!s.boss);
 assert.deepEqual(errors,[]);console.log('Normal stage 1 50/56/62 sec, cleanup phase and no captain portrait. Browser tests passed.');
},857,718).catch(e=>{console.error(e);process.exitCode=1});
