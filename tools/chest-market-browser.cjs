const browser=require('./browser.cjs'),assert=require('node:assert/strict');
browser(async(p,u)=>{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 await p.addInitScript(()=>{if(!localStorage.getItem('popeye-hero-v1'))localStorage.setItem('popeye-hero-v1',JSON.stringify({coins:20000,cleared:1,tutorial:false}));});
 await p.route('**/js/main.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:(await r.text())+'\nwindow.test={save,world,actions,store,get page(){return page},get panel(){return panel}};let lastPaint=0;const render=world.r.render.bind(world.r);world.r.render=(...a)=>{if(performance.now()-lastPaint>500){lastPaint=performance.now();render(...a)}};'});});
 await p.goto(u+'/?testads=1',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.test?.page==='home',null,{timeout:90000});
 const tap=async cmd=>{const el=p.locator('[data-cmd="'+cmd+'"]').first();await el.waitFor({timeout:30000});await el.click({timeout:30000});};
 const panel=async n=>p.waitForFunction(n=>test.panel===n,n,{timeout:30000});
 const state=()=>p.evaluate(()=>JSON.parse(JSON.stringify({coins:test.save.coins,gems:test.save.gems,e:test.save.equipment})));
 const openShop=async()=>{await tap('shop');await p.waitForSelector('.richChestShop');};
 await openShop();assert.equal(await p.locator('.marketChest').count(),12);assert.equal((await state()).gems,0);
 for(const [cmd,price] of [['chestOpen:gold','900'],['chestOpen:goldSilver','1.800'],['chestOpen:goldRoyal','4.500'],['chestOpen:goldAdmiral','10.500'],['chestOpen:gemPearl','144'],['chestOpen:gemAmethyst','396'],['chestOpen:gemMythic','900']])assert((await p.locator('[data-cmd="'+cmd+'"]').textContent()).includes(price));
 assert(await p.locator('[data-cmd="chestOpen:gemPearl"]').isDisabled());
 for(const [w,h] of [[390,844],[844,390],[1280,720],[360,640]]){
   await p.setViewportSize({width:w,height:h});await p.evaluate(()=>document.querySelector('.richChestShop').scrollTop=0);
   const facts=await p.evaluate(()=>{const shop=document.querySelector('.richChestShop'),dock=document.querySelector('.hubDock'),cards=[...document.querySelectorAll('.marketChest')];return {width:shop.clientWidth,scrollWidth:shop.scrollWidth,bottom:shop.getBoundingClientRect().bottom,dock:dock.getBoundingClientRect().top,min:Math.min(...cards.map(x=>x.getBoundingClientRect().width)),buttons:cards.every(c=>{const b=c.querySelector('.chestPrice');return b.getBoundingClientRect().width>60&&b.getBoundingClientRect().height>=32})}});
   assert(facts.scrollWidth<=facts.width+2&&facts.bottom<=facts.dock+5&&facts.min>90&&facts.buttons,JSON.stringify(facts));
   if(w===390||w===1280)await p.screenshot({path:'/tmp/chest-market-'+w+'.png'});
   await p.locator('.group-gems').scrollIntoViewIfNeeded();
   if(w===390||w===1280)await p.screenshot({path:'/tmp/chest-gems-'+w+'.png'});
   console.log(w+'×'+h+' cards and scroll bounds',facts);
 }
 await p.setViewportSize({width:390,height:844});
 const before=await state();await tap('chestOpen:gold');await panel('chestConfirm');assert.equal((await state()).coins,before.coins);assert(await p.getByText('Satın alınca kalan',{exact:false}).count());await p.screenshot({path:'/tmp/chest-confirm.png'});await tap('chestInfoClose');assert.equal((await state()).coins,before.coins);assert.equal((await state()).e.pending,null);
 await tap('chestOpen:gold');await tap('chestConfirmBuy:gold');assert.equal((await state()).coins,before.coins-900);
 await panel('lootReveal');const p0=(await state()).e.pending;assert.equal(await p.locator('.lootReel').count(),3);
 const real=await p.locator('.reelWinner img').evaluateAll(es=>es.map(e=>e.getAttribute('src').split('/').pop()));assert.deepEqual(real,p0.candidates.map(c=>'equip-'+c.set+'-'+c.slot+'.webp'));
 await p.screenshot({path:'/tmp/chest-reels.png'});await p.evaluate(()=>document.querySelector('[data-cmd=skipLootReveal]')?.click());await panel('loot');assert.deepEqual((await state()).e.pending,p0);
 await p.reload({waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.test?.page==='home',null,{timeout:90000});await openShop();await tap('chestResume');await panel('loot');assert.deepEqual((await state()).e.pending,p0);assert.equal((await state()).coins,before.coins-900);
 await tap('chestChoose:1');await panel('lootResult');assert.equal((await state()).e.inventory.length,1);await tap('closeLoot');
 // Diamonds do not drop or come free. Inject a future balance solely to test
 // that the purchase UI and debit are genuinely functional.
 await p.evaluate(()=>{test.save.gems=450;test.store();test.actions.shop();});await tap('chestOpen:gemAmethyst');await panel('chestConfirm');assert.equal((await state()).gems,450);const skipped=await p.evaluate(()=>{document.querySelector('[data-cmd="chestConfirmBuy:gemAmethyst"]').click();const b=document.querySelector('[data-cmd=skipLootReveal]');if(!b)return false;b.click();return true;});assert(skipped);await panel('loot');assert.equal((await state()).gems,54);await tap('chestChoose:0');await panel('lootResult');await tap('closeLoot');
 // One-ad chest, plus partial multi-ad progress and a resumed bundle.
 async function watch(ok=true){await tap('adWatch');await panel('testAd');if(ok){await p.waitForFunction(()=>!document.querySelector('[data-cmd=testAdComplete]')?.disabled);await tap('testAdComplete');}else await tap('testAdCancel');}
 await tap('chestAd:adQuick');await panel('adOffer');await watch(false);await panel('adOffer');assert.equal((await state()).e.adChest.adQuick.tokens,0);await tap('adSkip');await tap('chestAd:adQuick');await watch();await p.waitForFunction(()=>test.save.equipment.adChest.adQuick.tokens===1);await tap('chestOpen:adQuick');await p.evaluate(()=>document.querySelector('[data-cmd=skipLootReveal]')?.click());await panel('loot');await tap('chestChoose:0');await panel('lootResult');await tap('closeLoot');
 await tap('chestAd:adGrand');await panel('adOffer');await watch();await panel('adOffer');await watch();await panel('adOffer');await tap('adSkip');assert.equal((await state()).e.adChest.adGrand.completed,2);assert.equal((await state()).e.adChest.adGrand.tokens,0);
 await tap('chestAd:adGrand');await panel('adOffer');assert(await p.getByText('2 / 6 reklam izlendi',{exact:false}).count());for(let i=0;i<4;i++){await watch();if(i<3)await panel('adOffer');}
 await p.waitForFunction(()=>test.save.equipment.adChest.adGrand.tokens===1);assert.equal((await state()).e.adChest.adGrand.completed,6);
 assert.deepEqual(errors,[]);console.log('12 real assets; visible pricing; cancel/confirm, same three rewards on skip and reload, functional gem debit with no grant, one- and six-ad completion/cancel/resume passed.');
},390,844).catch(e=>{console.error(e);process.exitCode=1});
