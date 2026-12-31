const browser=require('./browser.cjs'),assert=require('node:assert/strict');
browser(async(p,u)=>{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 await p.addInitScript(()=>{localStorage.setItem('popeye-hero-v1',JSON.stringify({coins:50000,cleared:25,tutorial:false,activeLevels:{dash:1,roll:1},activeSlots:[{id:'dash',x:.8,y:.8},{id:'roll',x:.7,y:.5}]}));});
 await p.route('**/js/main.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:(await r.text())+'\nwindow.test={world,save,actions,get page(){return page},get panel(){return panel},get hub(){return hubMode},Run,creatures,store};let paint=0;const render=world.r.render.bind(world.r);world.r.render=(...a)=>{if(performance.now()-paint>100){paint=performance.now();render(...a)}};'});});
 await p.goto(u+'/?testads=1',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.test?.page==='home',null,{timeout:90000});
 await p.evaluate(async()=>{const {SETS,SLOTS}=await import('/js/equipment.js');let i=0;for(const set of SETS)for(const sl of SLOTS){test.save.equipment.inventory.push({uid:'e'+(++i),set:set.id,slot:sl.id,tier:i%5,rank:i%5+1});}for(const sl of SLOTS){const item=test.save.equipment.inventory.find(i=>i.slot===sl.id);test.save.equipment.equipped[sl.id]=item.uid;}test.save.equipment.serial=i+1;test.store();});
 const tap=async n=>{const l=p.locator('[data-cmd="'+n+'"]').first();await l.waitFor({timeout:30000});await l.click({timeout:30000});};
 for(const [w,h] of [[844,390],[1280,720],[360,640]]){
  await p.setViewportSize({width:w,height:h});await p.evaluate(()=>test.actions.hero());await p.waitForTimeout(300);
  const sizes=await p.evaluate(()=>{const b=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom,r.width,r.height]};return {stage:b(document.querySelector('.heroModelStage')),inventory:b(document.querySelector('.gearLower')),dock:b(document.querySelector('.hubDock')),slots:[...document.querySelectorAll('.heroModelStage .gearSlot')].map(b),num:document.querySelectorAll('.gearInventory .gearItem').length};});
  console.log('bounds',w,h,JSON.stringify(sizes));await p.screenshot({path:'/tmp/hero-inventory-'+w+'.png'});assert.equal(sizes.slots.length,6);assert.equal(sizes.num,36);assert(sizes.inventory[4]>80&&sizes.inventory[5]>45);assert(sizes.inventory[3]<=sizes.dock[1]+3);assert(sizes.slots.every(r=>r[0]>=0&&r[2]<=w+1&&r[1]>=0&&r[3]<=h));
  await p.screenshot({path:'/tmp/hero-inventory-'+w+'.png'});
  await tap('tab:1');assert.equal(await p.locator('[data-cmd=layout]').count(),1);const region=await p.locator('.skillSide').boundingBox();assert(region.width>100&&region.x+region.width<=w+2&&region.y+region.height<=h+2);
  await tap('marketSkill:dash');assert.equal(await p.locator('[data-cmd=layout]').count(),0);await tap('catalog');assert.equal(await p.locator('.catalogCard').count(),50);
  await p.evaluate(()=>{const el=document.querySelector('.passiveCatalog');el.scrollTop=el.scrollHeight});assert(await p.locator('.catalogDrops').isVisible());console.log(w+'×'+h+' inventory, skill view, catalog bounds passed',sizes.inventory);
 }
 // Render actual enemy-release projectiles in the game scene, from live source models.
 await p.setViewportSize({width:1280,height:720});
 const render=await p.evaluate(()=>{const r=new test.Run(1);test.world.heroHub=false;test.world.show('play',0,0,0);
 const indices=test.creatures.map((c,i)=>c.role==='shoot'?i:-1).filter(i=>i>=0);
 for(let j=0;j<indices.length;j++){const a=j*Math.PI*2/indices.length;const e=r.spawnEnemy(indices[j],Math.sin(a)*5,Math.cos(a)*5);e.aim=a+Math.PI;e.move='shot';r.release(e);}
 r.moveShots(.25);test.world.tick(.02,r);
 return {types:[...test.world.ordnance.models.keys()],shots:r.shots.length};});
 assert(render.types.filter(k=>k.startsWith('species-')).length>=14);assert(render.shots>=14);
 await p.evaluate(()=>{document.querySelector('#ui').style.visibility='hidden';test.world.r.render(test.world.scene,test.world.camera);});
 await p.screenshot({path:'/tmp/hero-hostile-3d.png'});
 assert.deepEqual(errors,[]);console.log('Actual WebGL source-specific attack geometry',render);
},844,390).catch(e=>{console.error(e);process.exitCode=1});
