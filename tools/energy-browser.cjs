const browser=require('./browser.cjs'),assert=require('node:assert/strict');
browser(async(p,u)=>{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
 await p.addInitScript(()=>{if(!localStorage.getItem('popeye-hero-v1'))localStorage.setItem('popeye-hero-v1',JSON.stringify({energy:{value:1,since:Date.now()},cleared:4,tutorial:false,coins:1000,activeLevels:{dash:1},activeSlots:[{id:'dash',x:.65,y:.62}]}));const now=Date.now.bind(Date);window.adClock=0;Date.now=()=>now()+window.adClock;});
 await p.route('**/js/main.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:(await r.text())+'\nwindow.test={world,save,get run(){return run},get page(){return page},get panel(){return panel},store,actions,finish,commitResult};let testLast=0;const testRender=world.r.render.bind(world.r);world.r.render=(...a)=>{if(performance.now()-testLast>200){testLast=performance.now();testRender(...a)}};'});});
 const panel=async n=>p.waitForFunction(n=>window.test?.panel===n,n,{timeout:60000});
 const page=async n=>p.waitForFunction(n=>window.test?.page===n,n,{timeout:90000});
 const tap=async n=>p.evaluate(n=>{const el=document.querySelector('[data-cmd="'+n+'"]');if(!el||el.disabled)throw Error('Missing/disabled: '+n);el.click();},n);
 const energy=()=>p.evaluate(()=>test.save.energy.value);
 const advance=async()=>{await p.evaluate(()=>window.adClock+=91000);await p.waitForFunction(()=>!document.querySelector('[data-cmd="adWatch"]')?.disabled);};
 const watch=async(type,complete)=>{await tap('adWatch');await panel('testAd');assert((await p.locator('.modal').textContent()).includes(type));if(complete){await p.waitForFunction(()=>!document.querySelector('[data-cmd=testAdComplete]').disabled);await tap('testAdComplete');}else await tap('testAdCancel');};
 await p.goto(u+'/?testads=1');await page('home');assert.equal(await energy(),1);
 await tap('hero');await tap('gearCollection');assert.equal(await p.locator('.collectionSet').count(),16);assert.equal(await p.locator('.collectionPieces img').count(),96);await p.waitForFunction(()=>Array.from(document.querySelectorAll('.collectionPieces img')).every(i=>i.complete&&i.naturalWidth>0),null,{timeout:60000});await tap('home');
 await tap('start');await page('map');await tap('start');await page('play');assert.equal(await energy(),0);
 await p.keyboard.down('KeyD');await p.waitForTimeout(600);await p.keyboard.up('KeyD');await p.waitForFunction(()=>JSON.parse(localStorage.getItem('popeye-hero-v1')).runCheckpoint.state.time>0,null,{timeout:15000});await tap('pause');await panel('pause');
 // Controlled scenario, then actual page reload from persisted sync write.
 const old=await p.evaluate(()=>{const r=test.run;r.time=33.25;r.player.hp=63;r.player.x=2.4;r.player.z=-3;r.gold=91;r.level=4;r.ranks.punch=2;r.xp=2.6;test.store();return JSON.parse(localStorage.getItem('popeye-hero-v1')).runCheckpoint;});
 await p.reload({waitUntil:'domcontentloaded',timeout:90000});await page('home');assert.equal(await energy(),0);await tap('savedRunChoice');await panel('savedRunChoice');await tap('resumeRun');await page('play');await panel('pause');
 const resumed=await p.evaluate(()=>{const r=test.run;return {stage:r.stage,time:r.time,hp:r.player.hp,x:r.player.x,z:r.player.z,gold:r.gold,level:r.level,punch:r.ranks.punch,xp:r.xp}});
 assert.deepEqual(resumed,{stage:old.stage,time:33.25,hp:63,x:2.4,z:-3,gold:91,level:4,punch:2,xp:2.6});assert.equal(await energy(),0);console.log('Paid attempt restored from a full page reload, no extra energy.');
 await tap('quit');await tap('saveAndHome');await page('home');await tap('savedRunChoice');await panel('savedRunChoice');await tap('resumeRun');await panel('pause');assert.equal(await energy(),0);
 await tap('quit');await tap('discardRun');await page('home');assert.equal(await p.evaluate(()=>!!test.save.runCheckpoint),false);
 await tap('energy');await panel('energy');await tap('energyAd:1');await panel('adOffer');await watch('Ödüllü geçiş',false);await panel('adOffer');assert.equal(await energy(),0);await tap('adSkip');await panel('energy');
 await tap('energyAd:1');await panel('adOffer');await advance();await watch('Ödüllü geçiş',true);await panel('energy');assert.equal(await energy(),1);
 await tap('energyAd:5');await panel('adOffer');await advance();await watch('Ödüllü reklam',true);await panel('energy');assert.equal(await energy(),5);await tap('close');
 await tap('start');await page('map');await tap('start');await page('play');assert.equal(await energy(),4);
 // Real simulation result, boss kill/refill and profile commit are checked.
 await tap('pause');await p.evaluate(()=>{const r=test.run;r.bossStarted=true;r.bossDefeated=true;r.clearing=1;r.wavePlan.forEach(w=>w.spawned=w.quota);r.enemies=[];r.pendingChildren=[];r.player.hp=65;r.completeStage();});await tap('close');await panel('result');assert.equal(await energy(),5);assert.equal(await p.evaluate(()=>!!test.save.runCheckpoint),false);
 assert.deepEqual(errors,[]);console.log('16 sets/96 real icons, paid entry, resume, discard, cancelled ad 0, RI +1, regular full, boss 5/5 and result checkpoint clear passed.');
},390,844).catch(e=>{console.error(e);process.exitCode=1});
