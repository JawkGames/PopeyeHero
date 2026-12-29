const browser=require('./browser.cjs'),assert=require('node:assert/strict');
browser(async(p,u)=>{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
 await p.route('**/js/main.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:(await r.text())+'\nwindow.test={world,save,get page(){return page},get run(){return run}};'});});
 await p.goto(u);await p.waitForFunction(()=>window.test?.page==='home',null,{timeout:60000});
 await p.keyboard.press('KeyO');await p.waitForFunction(()=>!!document.fullscreenElement,null,{timeout:10000});
 await p.keyboard.press('KeyO');await p.waitForFunction(()=>!document.fullscreenElement,null,{timeout:10000});
 const tap=n=>p.evaluate(n=>{const e=document.querySelector('[data-cmd="'+n+'"]');if(!e||e.disabled)throw Error(n);e.click();},n);
 await tap('book');assert.equal(await p.locator('[data-cmd^="mob:"]').count(),88);
 await tap('mob:74');assert.equal(await p.evaluate(()=>test.world.specimen.name),'Yıldız Leviathan');
 await tap('returnBook');await tap('home');await p.evaluate(()=>test.save.cleared=154);await tap('home');await tap('start');await p.waitForSelector('.voyageScreen');await tap('start');await p.waitForSelector('.battle',{timeout:90000});
 const result=await p.evaluate(async()=>{
   const r=test.run,w=test.world;
   r.enemies=[];const e=r.spawnEnemy(r.bossIndex,0,5,true);e.age=1;r.boss=e;e.aim=0;e.move='fan';r.release(e);w.tick(.016,r);
   const model=w.actors.get(e);const {makeEnemy}=await import('/js/creatures.js');
   const base=makeEnemy(e.index,0);const rendered=model.children[0].children[0].geometry.attributes.color.array;
   const initial=base.children[0].children[0].geometry.attributes.color.array;
   return {stage:r.stage,index:e.index,cycle:e.cycle,colorChanged:rendered.some((x,i)=>x!==initial[i]),shots:r.shots.length,scene:w.land.name};
 });
 assert.equal(result.stage,155);assert.equal(result.index,60);assert.equal(result.cycle,1);assert(result.colorChanged);assert(result.shots>0);
 assert.deepEqual(errors,[]);console.log('88 book entries, last legacy boss model, stage 155 rematch palette, boss projectiles, fullscreen O toggle passed.',result);
},430,890);
