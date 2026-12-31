const browser=require('./browser.cjs'),assert=require('node:assert/strict');
browser(async(p,u)=>{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 await p.addInitScript(()=>localStorage.setItem('popeye-hero-v1',JSON.stringify({coins:15000,tutorial:false,cleared:1})));
 await p.route('**/js/main.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:(await r.text())+'\nwindow.test={save,world,actions,get page(){return page},get panel(){return panel}};let lastPaint=0;const render=world.r.render.bind(world.r);world.r.render=(...a)=>{if(performance.now()-lastPaint>700){lastPaint=performance.now();render(...a)}};'});});
 await p.goto(u+'/?testads=1',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.test?.page==='home',null,{timeout:90000});
 const tap=async cmd=>{const e=p.locator('[data-cmd="'+cmd+'"]').first();await e.waitFor({timeout:30000});await e.click({timeout:30000})};
 await tap('shop');
 for(const [w,h] of [[390,844],[844,390],[1280,720],[360,640]]){
  await p.setViewportSize({width:w,height:h});await p.evaluate(()=>document.querySelector('.richChestShop').scrollTop=0);await p.waitForTimeout(100);
  const m=await p.evaluate(()=>{const el=document.querySelector('.richChestShop'),dock=document.querySelector('.hubDock');return {cards:[...document.querySelectorAll('.marketChest')].map(c=>{const i=c.querySelector('.chestPreview .art').getBoundingClientRect(),preview=c.querySelector('.chestPreview').getBoundingClientRect(),heading=c.querySelector('h3').getBoundingClientRect(),price=c.querySelector('.chestPrice').getBoundingClientRect();return {name:c.querySelector('h3').textContent,imageFits:i.bottom<=preview.bottom+1&&i.top>=preview.top-1,overlap:i.left<heading.right&&i.right>heading.left&&i.top<heading.bottom&&i.bottom>heading.top,price:price.width}}),bottom:el.getBoundingClientRect().bottom,dock:dock.getBoundingClientRect().top,scrollWidth:el.scrollWidth,width:el.clientWidth}});
  assert(m.cards.every(c=>c.imageFits&&!c.overlap&&c.price>=60),JSON.stringify(m.cards));assert(m.bottom<=m.dock+2&&m.scrollWidth<=m.width+1);
  if(w===390||w===1280)await p.screenshot({path:'/tmp/chest-final-'+w+'.png'});
  console.log(w+'×'+h+' final image bounds, title visibility, prices and navigation passed');
 }
 await p.setViewportSize({width:390,height:844});await tap('chestAd:adGrand');await p.waitForFunction(()=>test.panel==='adOffer');assert.equal(await p.locator('.adChestOdds .chestOddsRow span').count(),5);assert(await p.getByText('6 tamamlanan',{exact:false}).count());await p.locator('[data-cmd=adWatch]').scrollIntoViewIfNeeded();assert(await p.locator('[data-cmd=adWatch]').isEnabled());await tap('adSkip');assert.equal(await p.evaluate(()=>test.save.equipment.adChest.adGrand.completed),0);
 assert.deepEqual(errors,[]);console.log('Upfront rewarded random odds and voluntary cancellation passed.');
},390,844).catch(e=>{console.error(e);process.exitCode=1});
