const browser=require('./browser.cjs'),assert=require('node:assert/strict');
const width=+process.argv[2]||390,height=+process.argv[3]||844;
browser(async(p,u)=>{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 await p.addInitScript(()=>{if(!localStorage.getItem('popeye-hero-v1'))localStorage.setItem('popeye-hero-v1',JSON.stringify({coins:50000,cleared:10,tutorial:false,activeLevels:{dash:1},activeSlots:[{id:'dash',x:.8,y:.8,size:1}]}));});
 await p.route('**/js/main.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:(await r.text())+'\nwindow.test={world,save,actions,get page(){return page},get panel(){return panel},get hub(){return hubMode},get run(){return run}};let paint=0;const render=world.r.render.bind(world.r);world.r.render=(...a)=>{if(performance.now()-paint>240){paint=performance.now();render(...a)}};'});});
 await p.goto(u+'/?testads=1',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.test?.page==='home',null,{timeout:90000});
 const tap=async n=>{const l=p.locator('[data-cmd="'+n+'"]').first();await l.waitFor({timeout:30000});await l.click({timeout:30000});};
 const count=cmd=>p.locator('[data-cmd="'+cmd+'"]').count();
 const panel=async n=>p.waitForFunction(n=>test.panel===n,n,{timeout:30000});
 await p.waitForTimeout(1000);await p.screenshot({path:'/tmp/hero-home-'+width+'.png'});
 assert.equal(await p.locator('.homeGear .gearSlot').count(),6);
 await tap('hero');await p.waitForSelector('.heroModelStage');assert.equal(await p.locator('.heroModelStage .gearSlot').count(),6);
 assert(await p.evaluate(()=>test.world.heroHub&&test.world.hero.visible));
 await p.waitForTimeout(1200);await p.screenshot({path:'/tmp/hero-equip-'+width+'.png'});
 await tap('tab:1');assert.equal(await count('layout'),1);assert.equal(await count('skillGold:dash'),0);assert.equal(await count('skillRemove:dash'),1);
 await tap('marketSkill:dash');assert.equal(await count('layout'),0);assert.equal(await count('skillRemove:dash'),0);
 assert((await p.locator('[data-cmd="skillGold:dash"]').textContent()).includes('960'));
 const before=await p.evaluate(()=>test.save.coins);await tap('skillGold:dash');assert.equal(await p.evaluate(()=>test.save.coins),before-960);assert.equal(await p.evaluate(()=>test.save.activeLevels.dash),2);
 await tap('skillSelect:roll');await tap('skillGold:roll');assert(!await p.evaluate(()=>test.save.activeSlots.some(s=>s.id==='roll')));await tap('heroSkills');await tap('skillEquip:roll');assert(await p.evaluate(()=>test.save.activeSlots.some(s=>s.id==='roll')));
 await tap('layout');await p.waitForSelector('#skillEditor');await tap('layoutDone');assert.equal(await p.evaluate(()=>test.hub),'hero');
 await tap('catalog');assert.equal(await p.locator('.catalogCard').count(),50);assert(await p.locator('.catalogCard.tier3').filter({hasText:'Sekme'}).count());assert(await p.locator('.catalogCard.tier0').filter({hasText:'Arka Atış'}).count());
 assert(await p.locator('.catalogCard.tier1').filter({hasText:'Zincir Tepkisi'}).count());assert(await p.locator('.catalogCard.tier2').filter({hasText:'Fırtına'}).count());
 await p.screenshot({path:'/tmp/hero-catalog-'+width+'.png'});
 await tap('hero');await tap('shop');await tap('chestOpen:dailyFree');await panel('loot');await tap('chestChoose:0');await panel('lootResult');await tap('lootInventory');const uid=await p.evaluate(()=>test.save.equipment.inventory[0].uid);await tap('gearSelect:'+uid);await tap('gearEquip:'+uid);assert.equal(await p.evaluate(()=>Object.values(test.save.equipment.equipped)[0]),uid);
 await tap('shop');await tap('marketWardrobe');await tap('try:1');await tap('buySuit');assert(await p.evaluate(()=>test.save.classOwned.includes('guard')&&test.save.classId==='sailor'));await tap('heroWardrobe');await tap('try:1');await tap('wear');assert.equal(await p.evaluate(()=>test.save.classId),'guard');
 await tap('shop');await tap('dailyAd');await panel('adOffer');
 for(let i=0;i<6;i++){
  if(i===3){await p.waitForFunction(()=>test.panel===''&&test.save.equipment.rewardTokens===1);await tap('dailyAd');await panel('adOffer');}
  assert(!(await p.locator('[data-cmd=adWatch]').isDisabled()));await tap('adWatch');await panel('testAd');await p.waitForFunction(()=>!document.querySelector('[data-cmd=testAdComplete]')?.disabled);await tap('testAdComplete');
  if(i!==2&&i!==5)await panel('adOffer');
 }
 await p.waitForFunction(()=>test.save.equipment.rewardTokens===2);assert.equal(await p.evaluate(()=>test.save.equipment.daily.ads),6);
 assert.deepEqual(errors,[]);console.log(width+'×'+height+' home slots, real model, independent sales/equip, double price, 50 live catalog cards, chest gear, costume purchase without equip, six consecutive rewarded test ads OK.');
},width,height).catch(e=>{console.error(e);process.exitCode=1});
