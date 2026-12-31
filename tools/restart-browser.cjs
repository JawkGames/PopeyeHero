const browser=require('./browser.cjs'),assert=require('node:assert/strict');
const width=+(process.env.WIDTH||390),height=+(process.env.HEIGHT||844);
browser(async(p,u)=>{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 await p.addInitScript(()=>{if(!localStorage.getItem('popeye-hero-v1'))localStorage.setItem('popeye-hero-v1',JSON.stringify({energy:{value:3,since:Date.now()},cleared:4,coins:9000,gems:5,tutorial:false,sound:2}));});
 await p.route('**/js/main.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:(await r.text())+'\nwindow.test={world,save,store,actions,get run(){return run},get page(){return page},get panel(){return panel}};let paint=0;const render=world.r.render.bind(world.r);world.r.render=(...a)=>{if(performance.now()-paint>160){paint=performance.now();render(...a)}};'});});
 const page=async n=>p.waitForFunction(n=>window.test?.page===n,n,{timeout:90000});
 const panel=async n=>p.waitForFunction(n=>window.test?.panel===n,n,{timeout:90000});
 const click=async n=>{const el=p.locator('[data-cmd="'+n+'"]').first();await el.waitFor({state:'visible',timeout:45000});await el.click({timeout:45000});};
 const account=()=>p.evaluate(()=>({energy:test.save.energy.value,coins:test.save.coins,gems:test.save.gems,cleared:test.save.cleared}));
 const current=()=>p.evaluate(()=>({time:test.run.time,hp:test.run.player.hp,level:test.run.level,gold:test.run.gold,stage:test.run.stage}));
 const persist=()=>p.evaluate(()=>JSON.stringify(JSON.parse(localStorage.getItem('popeye-hero-v1')).runCheckpoint));
 async function leave(){await click('quit');await panel('quit');await click('saveAndHome');await page('home');}
 async function mutate(){await p.evaluate(()=>{const r=test.run;r.time=33.25;r.player.hp=63;r.level=4;r.gold=91;r.ranks.punch=2;test.store();});}
 await p.goto(u+'/?testads=1',{waitUntil:'domcontentloaded',timeout:90000});await page('home');
 await click('start');await page('map');await click('start');await page('play');await click('pause');await panel('pause');await mutate();
 assert.equal((await account()).energy,2);await leave();const checkpoint=await persist();
 await p.reload({waitUntil:'domcontentloaded',timeout:90000});await page('home');await click('savedRunChoice');await panel('savedRunChoice');
 assert(await p.locator('[data-cmd=resumeRun]').isVisible());assert(await p.locator('[data-cmd=restartSaved]').isVisible());
 await click('close');assert.equal(await persist(),checkpoint);
 await click('savedRunChoice');await click('resumeRun');await page('play');await panel('pause');assert.deepEqual(await current(),{time:33.25,hp:63,level:4,gold:91,stage:5});assert.equal((await account()).energy,2);
 await leave();await click('map');await page('map');await click('start');await panel('savedRunChoice');
 await click('restartSaved');await page('play');await click('pause');await panel('pause');const reset=await current();assert(reset.time<5&&reset.level===1&&reset.gold===0&&reset.stage===5);
 assert.deepEqual(await account(),{energy:1,coins:9000,gems:5,cleared:4});
 await mutate();await click('restartRun');await panel('restartRun');await click('cancelRestart');await panel('pause');assert.equal((await current()).time,33.25);
 await click('restartRun');await click('restartRunConfirm');await page('play');await click('pause');await panel('pause');assert((await current()).time<5);assert.equal((await account()).energy,0);
 await mutate();await leave();const zero=await persist();await click('savedRunChoice');await click('restartSaved');await panel('energy');assert.equal(await persist(),zero);assert.equal((await account()).energy,0);await click('close');
 await click('savedRunChoice');await click('resumeRun');await panel('pause');assert.equal((await current()).time,33.25);assert.deepEqual(await account(),{energy:0,coins:9000,gems:5,cleared:4});
 assert.deepEqual(errors,[]);console.log(width+'×'+height+': real click, reload, choice cancel, exact free resume, map restart, pause restart/cancel, paid energy, zero-energy refusal preserves checkpoint and permanent account.');
},width,height).catch(e=>{console.error(e);process.exitCode=1});
