const browser=require('./browser.cjs'),assert=require('node:assert/strict');
const width=+(process.env.WIDTH||390),height=+(process.env.HEIGHT||844);
browser(async(p,u)=>{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400){errors.push(r.url());console.log('HTTP error',r.status(),r.url())}});
 await p.addInitScript(()=>{if(!localStorage.getItem('popeye-hero-v1'))localStorage.setItem('popeye-hero-v1',JSON.stringify({energy:{value:3,since:Date.now()},coins:100000,tutorial:false,sound:2,equipment:{version:2,inventory:[{uid:'e1',set:'vampire',slot:'rightarm',tier:2,rank:4}],equipped:{rightarm:'e1'},daily:{day:'2026-12-31'}}}));});
 await p.route('**/js/main.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:(await r.text())+'\nwindow.test={world,save,store,actions,get run(){return run},get page(){return page},get panel(){return panel},get dx(){return dx},get dz(){return dz},get res(){return res},finish};let paint=0;const render=world.r.render.bind(world.r);world.r.render=(...a)=>{if(performance.now()-paint>125){paint=performance.now();render(...a)}};'});});
 const page=async n=>p.waitForFunction(n=>window.test?.page===n,n,{timeout:90000});
 const panel=async n=>p.waitForFunction(n=>window.test?.panel===n,n,{timeout:90000});
 const click=async n=>{const el=p.locator('[data-cmd="'+n+'"]').first();await el.waitFor({state:'visible',timeout:45000});await el.click({timeout:45000});};
 const tap=n=>p.evaluate(n=>{const el=document.querySelector('[data-cmd="'+n+'"]');if(!el||el.disabled)throw Error(n);el.click();},n);
 await p.goto(u+'/?testads=1',{waitUntil:'domcontentloaded',timeout:90000});await page('home');
 assert.equal(await p.evaluate(()=>test.save.equipment.equipped.ring),'e1');assert.equal(await p.evaluate(()=>test.save.equipment.inventory[0].rank),4);
 assert.deepEqual((await p.locator('.homeGear .gearSlot small').allTextContents()).sort(),['Broş','Yüzük','Bileklik','Kolye','Madalyon','Tılsım'].sort());
 await click('shop');await click('marketWardrobe');assert.equal(await p.locator('.classTile').count(),30);
 for(const id of (process.env.FAST?[29]:[15,19,20,21,24,26,28,29])){await tap('try:'+id);assert.equal(await p.evaluate(()=>test.world.hero.userData.costumeStyle),id);}
 await tap('try:29');if(process.env.VISUAL)await p.screenshot({path:'/tmp/hero-core-wardrobe-'+width+'.png'});await tap('buySuit');assert(await p.evaluate(()=>test.save.classOwned.includes('ringmaster')));
 await tap('heroWardrobe');await tap('try:29');await tap('wear');await page('shop');if(process.env.VISUAL)await p.screenshot({path:'/tmp/hero-core-gear-'+width+'.png'});
 await tap('home');await page('home');
 await click('start');await page('map');await click('start');await page('play');assert.equal(await p.evaluate(()=>test.run.character.id),'ringmaster');assert.equal(await p.evaluate(()=>test.run.ranks.double),1);
 // Actual pointer input; release must clear movement.
 const x=width*.25,y=height*.64;await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+20,y-20);await p.waitForFunction(()=>test.dx>.5&&test.dz<-.5);await p.mouse.up();await p.waitForFunction(()=>test.dx===0&&test.dz===0);
 await p.evaluate(()=>{const r=test.run;for(let i=0;i<15;i++){const e=r.spawnEnemy(r.roster[0],r.player.x+4,r.player.z);e.hp=0;r.reap();}test.store();});
 await p.waitForFunction(()=>document.querySelector('#momentumNotice')?.textContent.includes('altın'));
 await p.waitForFunction(()=>document.querySelector('#momentumChain')?.textContent.includes('KOMBO'),null,{timeout:15000});
 assert.equal(await p.evaluate(()=>test.run.momentum.rewards),1);if(process.env.VISUAL)await p.screenshot({path:'/tmp/hero-core-battle-'+width+'.png'});
 await p.evaluate(()=>{test.run.xp=test.run.nextXp;test.run.draft();});
 await panel('draft');await click('choose:0');await p.waitForFunction(()=>document.querySelector('#momentumNotice')?.textContent.includes('Rütbe'));
 await click('pause');await panel('pause');
 await p.evaluate(()=>{test.run.player.hp=0;test.run.finish('lose');test.finish(true);});await panel('result');
 assert(await p.locator('.runMilestones').isVisible());assert(await p.locator('text=Yeni kişisel bölüm rekoru!').isVisible());const n=await p.evaluate(()=>test.save.energy.value);
 await click('leave:start');await page('play');await p.waitForFunction(()=>test.run.level===1&&test.run.player.hp===test.run.player.maxHp&&test.run.momentum.rewards===0);
 assert.equal(await p.evaluate(()=>test.save.energy.value),n-1);
 assert.equal(await p.evaluate(()=>test.save.personalBest[1].kills>=15),true);
 assert.deepEqual(errors,[]);console.log(width+'x'+height+': 30 class cards, real new costume equip/battle, lossless legacy ring, joystick responsiveness/release, combo/goal, level choices, record and direct retry passed.');
},width,height).catch(e=>{console.error(e);process.exitCode=1});
