const browser=require('./browser.cjs'),assert=require('node:assert/strict');
browser(async(p,u)=>{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 await p.addInitScript(()=>localStorage.setItem('popeye-hero-v1',JSON.stringify({cleared:20,energy:{value:5,since:Date.now()},tutorial:false,sound:2})));
 await p.route('**/js/main.js',async route=>{const res=await route.fetch();await route.fulfill({response:res,body:(await res.text())+'\nwindow.test={world,get run(){return run},get page(){return page},get stage(){return stage},get isle(){return isle},updateHud};'})});
 const tap=n=>p.evaluate(n=>{const el=document.querySelector('[data-cmd="'+n+'"]');if(!el||el.disabled)throw Error(n);el.click();},n);
 await p.goto(u+'/?testads=1');await p.waitForFunction(()=>window.test?.page==='home',null,{timeout:90000});
 await tap('start');await p.waitForFunction(()=>test.page==='map');
 assert.equal(await p.evaluate(()=>test.stage),21);assert.equal(await p.evaluate(()=>test.world.islandIndex),20);
 assert((await p.locator('.voyageHeading').textContent()).includes('Köz Tapınağı'));
 await tap('regions');await p.waitForFunction(()=>test.page==='regions');
 const order=await p.locator('.worldTile h3').allTextContents();assert.deepEqual(order.slice(0,6),['Çapa Koyu','Mantar Korusu','Güneş Piramidi','Çam Tepesi','Köz Tapınağı','Pamuk Bulutlar']);
 await tap('region:4');await p.waitForFunction(()=>test.page==='map');await tap('start');await p.waitForFunction(()=>test.page==='play',null,{timeout:90000});
 await tap('pause');
 const value=await p.evaluate(async()=>{
   const {run:r,world:w}=test,{enemyProgress}=await import('/js/combat.js'),{BIOMES}=await import('/js/voyage.js');
   const terrain=w.land.children[1].geometry.attributes.color.array;
   const orig={stage:r.stage,biome:r.biome,land:w.land.name,roster:r.roster.every(i=>BIOMES[20].pool.includes(i)),redSeams:terrain.some((v,i)=>i%3===0&&v>.55&&terrain[i+1]<.3&&terrain[i+2]<.2)};
   for(let i=0;i<60;i++){r.time+=.1;r.director(.1);for(const e of r.enemies)e.hp=0;r.reap();}
   test.updateHud();
   return {...orig,bar:parseFloat(document.querySelector('.waveTrack').getAttribute('aria-valuenow')),actual:enemyProgress(r).fraction*100,pace:r.spawnPace()};
 });
 assert.deepEqual([value.stage,value.biome,value.land,value.roster,value.redSeams],[21,20,'Köz Tapınağı',true,true]);
 assert(value.bar>0&&Math.abs(value.bar-value.actual)<.011&&value.pace>1);assert.deepEqual(errors,[]);
 console.log('Real stage 21 map, ordered biomes, dark ember terrain, native roster and actual adaptive progress bar:',value);
},430,890).catch(e=>{console.error(e);process.exitCode=1});
