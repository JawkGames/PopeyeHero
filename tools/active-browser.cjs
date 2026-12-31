const browser=require('./browser.cjs'),assert=require('node:assert/strict'),fs=require('fs');
browser(async(p,u)=>{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
 await p.route('**/js/main.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:(await r.text())+'\nwindow.test={world,save,get run(){return run},get page(){return page},get panel(){return panel},get stick(){return stick},get dx(){return dx}};'});});
 await p.goto(u+'/?testads=1');await p.waitForFunction(()=>window.test?.page==='home',null,{timeout:60000});await p.evaluate(()=>{test.save.cleared=20;const now=Date.now.bind(Date);window.adClock=0;Date.now=()=>now()+window.adClock;});
 const tap=n=>p.evaluate(n=>{const e=document.querySelector('[data-cmd="'+n+'"]');if(!e||e.disabled)throw Error(n);e.click();},n);
 await tap('start');await p.waitForSelector('.voyageScreen');await tap('start');await p.waitForSelector('.battle',{timeout:90000});assert.equal(await p.locator('.battleSkill').count(),0);assert.equal(await p.evaluate(()=>test.run.active.equipped('spinach')),false);
 await tap('pause');await tap('quit');await tap('discardRun');await tap('shop');await tap('tab:1');assert.equal(await p.locator('.skillCard').count(),26);
 if(process.env.PREVIEW)await p.screenshot({path:'/tmp/hero-skills-shop.png',timeout:20000});
 // A cancelled simulated ad does not give progress; rank 1 needs one, rank 2 two.
 await tap('skillSelect:roll');await tap('skillAd:roll');await tap('adWatch');await tap('testAdCancel');await p.waitForFunction(()=>test.panel==='adOffer');await tap('adSkip');assert.equal(await p.evaluate(()=>test.save.activeLevels.roll),0);
 const watch=async()=>{await p.evaluate(()=>window.adClock+=91000);await tap('skillAd:roll');await p.waitForFunction(()=>!document.querySelector('[data-cmd="adWatch"]').disabled);await tap('adWatch');await p.waitForFunction(()=>document.querySelector('[data-cmd="testAdComplete"]')&&!document.querySelector('[data-cmd="testAdComplete"]').disabled);await tap('testAdComplete');await p.waitForFunction(()=>test.page==='shop'&&!test.panel);};
 await watch();assert.equal(await p.evaluate(()=>test.save.activeLevels.roll),1);await watch();assert.equal(await p.evaluate(()=>test.save.activeLevels.roll),1);await watch();assert.equal(await p.evaluate(()=>test.save.activeLevels.roll),2);
 await p.evaluate(()=>test.save.coins=100000);
 for(const id of ['dash','sprint','stealth','shield']){await tap('skillSelect:'+id);await tap('skillGold:'+id);}
 await tap('skillSelect:spinach');await tap('skillGold:spinach');await tap('heroSkills');for(const id of ['roll','dash','sprint','stealth','shield']){await tap('skillSelect:'+id);await tap('skillEquip:'+id);}
 assert.equal(await p.evaluate(()=>test.save.activeSlots.length),5);
 await tap('skillSelect:spinach');await tap('skillEquip:spinach');assert.equal(await p.evaluate(()=>test.panel),'replaceSkill');await tap('skillReplace:dash');
 assert.equal(await p.evaluate(()=>test.save.activeSlots.length),5);
 assert(await p.evaluate(()=>test.save.activeSlots.some(s=>s.id==='spinach')));
 assert(!(await p.evaluate(()=>test.save.activeSlots.some(s=>s.id==='dash'))));
 await tap('layout');
 // Real mouse gesture on the preview: place roll on top of sprint, then
 // separate and rejoin. All coordinates are saved in the same HUD space.
 const drag=async(from,to)=>{
   const a=await p.locator('#skillEditor [data-slot="'+from+'"]').boundingBox();
   const b=typeof to==='string'?await p.locator('#skillEditor [data-slot="'+to+'"]').boundingBox():to;
   await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();await p.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:6});await p.mouse.up();
 };
 await drag('roll','sprint');assert.equal(await p.evaluate(()=>test.save.activeSlots.find(s=>s.id==='roll').link),'sprint');
 const box=await p.locator('#skillEditor').boundingBox();
 await drag('roll',{x:box.x+box.width*.19,y:box.y+box.height*.87,width:0,height:0});
 assert.equal(await p.evaluate(()=>test.save.activeSlots.find(s=>s.id==='roll').link),null);
 await drag('roll','sprint');assert.equal(await p.evaluate(()=>test.save.activeSlots.find(s=>s.id==='roll').link),'sprint');
 if(process.env.PREVIEW)await p.screenshot({path:'/tmp/hero-skills-layout.png',timeout:20000});
 await tap('layoutDone');await tap('home');await tap('start');await p.waitForSelector('.voyageScreen');await tap('start');await p.waitForSelector('.battle',{timeout:90000});assert.equal(await p.locator('.battleSkill').count(),5);
 const multi=await p.evaluate(()=>{
   const canvas=document.querySelector('canvas');
   canvas.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:101,clientX:30,clientY:500,pointerType:'touch'}));
   window.dispatchEvent(new PointerEvent('pointermove',{pointerId:101,clientX:100,clientY:500,pointerType:'touch'}));
   const button=document.querySelector('[data-cmd="skillUse:roll"]');
   button.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:102,clientX:300,clientY:500,pointerType:'touch'}));
   button.click();
   window.dispatchEvent(new PointerEvent('pointerup',{pointerId:102,pointerType:'touch'}));
   const ok=test.stick?.id===101&&test.dx>0;
   window.dispatchEvent(new PointerEvent('pointerup',{pointerId:101,pointerType:'touch'}));
   return ok;
 });assert(multi);
 const combo=await p.evaluate(()=>{const r=test.run;return [r.active.left('roll')>0,r.active.left('sprint')>0,!!r.active.buff('sprint')];});
 assert.deepEqual(combo,[true,true,true]);
 await tap('skillUse:shield');
 const shield=await p.evaluate(()=>{const r=test.run,w=test.world;w.tick(.016,r);return w.skillAura.visible;});assert(shield);
 await tap('skillUse:stealth');assert(await p.evaluate(()=>test.run.active.invisible()));
 await tap('skillUse:spinach');assert(await p.evaluate(()=>test.run.player.power>0));
 if(process.env.PREVIEW)await p.screenshot({path:'/tmp/hero-skills-fight.png',timeout:20000});
 assert.deepEqual(errors,[]);console.log('New game without spinach, 26-skill market, ad progression, 5-slot replacement, real drag/pair/unpair, simultaneous ability, aura and stealth passed.');
},Number(process.argv[2]||430),Number(process.argv[3]||890))
