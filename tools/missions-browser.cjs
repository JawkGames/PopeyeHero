const browser=require('./browser.cjs'),assert=require('node:assert/strict');
browser(async(p,u)=>{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 await p.addInitScript(()=>{
  if(!localStorage.getItem('popeye-hero-v1'))localStorage.setItem('popeye-hero-v1',JSON.stringify({coins:20000,gems:7,elims:500,claimed:['skull10'],tutorial:false}));
  if(!localStorage.getItem('popeye-hero-billing-preview-v1'))localStorage.setItem('popeye-hero-billing-preview-v1',JSON.stringify({coins:50000,energy:{value:0,last:Date.now()},tutorial:false}));
 });
 await p.route('**/js/main.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:(await r.text())+'\nwindow.test={save,actions,store,world,goals,get page(){return page},get panel(){return panel},isAdFree,billingTest};let lastPaint=0;const render=world.r.render.bind(world.r);world.r.render=(...a)=>{if(performance.now()-lastPaint>500){lastPaint=performance.now();render(...a)}};'});});
 const goto=async q=>{await p.goto(u+'/'+q,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.test?.page==='home',null,{timeout:90000});};
 const tap=async cmd=>{const el=p.locator('[data-cmd="'+cmd+'"]').first();await el.waitFor({timeout:30000});await el.click({timeout:30000});};
 const state=()=>p.evaluate(()=>({coins:test.save.coins,gems:test.save.gems,total:test.save.missions.total,counts:test.save.missions.counts,free:test.isAdFree(),panel:test.panel}));
 await goto('?testads=1');
 await tap('tasks');assert.equal(await p.locator('.missionCard').count(),16);
 assert((await p.locator('.missionScroll').innerText()).includes('Aktif yetenek geliştir'));
 assert(!(await p.locator('.missionScroll').innerText()).includes('Ispanak kullan'));
 let before=await state(); await tap('claim:0');assert.equal((await state()).total,before.total+1);assert((await state()).coins>before.coins);
 await p.evaluate(()=>{test.save.missions.total=9;test.save.elims=9999;test.store();test.actions.tasks()});
 before=await state();await tap('claim:0');assert([5,10].includes((await state()).gems-before.gems));
 await tap('billing');assert(await p.locator('[data-cmd=subUnavailable]').isDisabled());assert.equal(await p.locator('[data-cmd^=gemBuy]').count(),6);
 for(const [w,h] of [[360,640],[390,844],[844,390],[1280,720]]){
  await p.setViewportSize({width:w,height:h});await p.waitForTimeout(150);
  const layout=await p.evaluate(()=>{const r=document.querySelector('.billingScroll').getBoundingClientRect();return [r.left,r.right,innerWidth,r.height,document.querySelector('.billingScroll').scrollHeight]});
  assert(layout[0]>=-2&&layout[1]<=layout[2]+2&&layout[3]>80,JSON.stringify(layout));
 }
 const normal=await p.evaluate(()=>localStorage.getItem('popeye-hero-v1'));
 await goto('?testads=1&testbilling=1');
 await p.setViewportSize({width:390,height:844});await tap('billing');
 assert(await p.locator('.billingTestNotice').isVisible());await tap('gemBuy:hero_gems_1000');assert.equal((await state()).gems,1000);
 await tap('subPreview');assert((await state()).free);
 await tap('billingBack');await tap('shop');
 // Subscriber: three-ad chest completes all steps directly without test-ad overlay.
 await tap('dailyAd');assert.equal((await state()).panel,'');assert.equal(await p.evaluate(()=>test.save.equipment.rewardTokens),1);
 await tap('chestOpen:dailyReward');await p.waitForFunction(()=>['lootReveal','loot'].includes(test.panel));
 if(await p.locator('[data-cmd=skipLootReveal]').count())await tap('skipLootReveal');
 await p.waitForFunction(()=>test.panel==='loot');
 await tap('chestAll');await p.waitForFunction(()=>test.panel==='lootResult');assert.equal(await p.evaluate(()=>test.save.equipment.inventory.length),3);assert.equal((await state()).counts.chests,1);
 await tap('closeLoot');await tap('tab:1');await p.evaluate(()=>test.actions.skillSelect('roll'));
 await tap('skillAd:roll');assert.equal(await p.evaluate(()=>test.save.activeLevels.roll),1);assert.equal((await state()).panel,'');
 await tap('skillAd:roll');assert.equal(await p.evaluate(()=>test.save.activeLevels.roll),2);assert.equal((await state()).panel,'');
 await p.evaluate(()=>test.actions.home());await tap('energy');
 await tap('energyAd:1');assert.equal(await p.evaluate(()=>test.save.energy.value),1);
 await tap('energyAd:5');assert.equal(await p.evaluate(()=>test.save.energy.value),5);
 await p.evaluate(()=>test.actions.home());await tap('billing');await tap('subPreview');assert(!(await state()).free);
 assert.equal(await p.evaluate(()=>localStorage.getItem('popeye-hero-v1')),normal);
 await goto('?testads=1');assert.equal((await state()).gems,JSON.parse(normal).gems);assert(!(await state()).free);
 assert.deepEqual(errors,[]);
 console.log('Normal save migrated; mission tenth gem claim; responsive billing 4 sizes; explicit isolated test purchase; subscription chest bundle, three-item loot, two active ranks and energy bypass ads; expiry toggle and normal save unchanged.');
},390,844).catch(e=>{console.error(e);process.exitCode=1;});
