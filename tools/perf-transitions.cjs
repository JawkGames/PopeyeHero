const browser=require('./browser.cjs'),assert=require('node:assert/strict');
const width=+(process.env.WIDTH||2048),height=+(process.env.HEIGHT||1080);
browser(async(p,u)=>{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 await p.addInitScript(()=>localStorage.setItem('popeye-hero-v1',JSON.stringify({coins:18000,cleared:23,tutorial:false,sound:2,graphicsTier:0})));
 await p.route('**/js/main.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:(await r.text())+'\nwindow.perfTest={world,save,actions,Run,get page(){return page},get stage(){return stage},freeze:()=>{pausedApp=true}};'});});
 await p.goto(u+'/?testads=1',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.perfTest?.page==='home',null,{timeout:90000});
 await p.evaluate(()=>{perfTest.freeze();perfTest.actions.stage(24);for(let j=0;j<20;j++)perfTest.world.tick(.04);});
 const target=p.locator('[data-stop="2"]');await target.waitFor();
 const box=await target.boundingBox();assert(box.width>30&&box.height>30&&box.x>=0&&box.y>=0);
 // Actual pointer selects the third island, then the fourth.
 await target.click({timeout:10000});assert.equal(await p.evaluate(()=>perfTest.stage),23);await p.evaluate(()=>perfTest.world.tick(.04));
 await p.locator('[data-stop="3"]').click();assert.equal(await p.evaluate(()=>perfTest.stage),24);
 const stats=await p.evaluate(()=>{
  const w=perfTest.world;for(let j=0;j<100;j++)w.tick(.04);
  if(!w.voyage.arrived)throw Error('Boat did not dock');
  const first=w.land,index=w.islandIndex,group=w.voyage.group;let peak=0;
  // Repeated scene visitation must reuse the chart and not leak an
  // unlimited number of cached scenes, even across distinct biomes.
  for(let j=0;j<100;j++){
   w.show('home',index);w.show('map',index,group,0,3);
   if(w.land!==first)throw Error('Chart rebuilt unnecessarily');
   peak=Math.max(peak,w.r.info.memory.geometries);
  }
  for(let j=0;j<8;j++){w.show('map',j,j,0,3);if(w.landCache.size>4)throw Error('Unbounded cache');}
  w.show('map',index,group,0,3);w.tick(.04);
  return {cache:w.landCache.size,peakGeometries:peak,finalGeometries:w.r.info.memory.geometries,callCount:w.r.info.render.calls};
 });
 assert.deepEqual(errors,[]);console.log(width+'×'+height+' actual map clicks, boat dock, 100 repeated transitions, 8 cache eviction transitions',stats);
},width,height).catch(e=>{console.error(e);process.exitCode=1});
