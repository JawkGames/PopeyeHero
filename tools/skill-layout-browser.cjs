const browser=require('./browser.cjs'),assert=require('node:assert/strict'),cp=require('child_process');
const seed={coins:100000,cleared:25,slotAdProgress:3,activeLevels:{dash:1,roll:1,spinach:1,sprint:1,stealth:1,shield:1,grapple:1},activeSlots:['dash','roll','spinach','sprint','stealth','shield','grapple'].map((id,i)=>({id,x:[.75,.28,.76,.28,.76,.28,.28][i],y:[.79,.64,.48,.33,.18,.85,.15][i],size:1})),tutorial:false};
const widths=[[320,568],[360,800],[390,844],[768,1024],[857,718],[1024,768],[1920,1080]];
browser(async(p,u)=>{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
 await p.addInitScript(seed=>{if(!localStorage.getItem('popeye-hero-v1'))localStorage.setItem('popeye-hero-v1',JSON.stringify(seed))},seed);
 if(process.env.BEFORE){for(const name of ['skin.css','js/main.js'])await p.route('**/'+name,async route=>{const r=await route.fetch();await route.fulfill({response:r,body:cp.execFileSync('git',['show','HEAD:www/'+name],{encoding:'utf8'})});});}
 else await p.route('**/js/main.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:(await r.text())+'\nwindow.test={world,save,get run(){return run},get page(){return page},get panel(){return panel},get stick(){return stick},store};let paint=0;const render=world.r.render.bind(world.r);world.r.render=(...a)=>{if(performance.now()-paint>650){paint=performance.now();render(...a)}};'});});
 await p.goto(u+'/?testads=1',{waitUntil:'domcontentloaded',timeout:90000});
 const tap=async cmd=>{const l=p.locator('[data-cmd="'+cmd+'"]').first();await l.waitFor({timeout:90000});await l.click({timeout:30000});};
 const measure=()=>p.evaluate(()=>Object.fromEntries(['.skillShop','.skillSide','.skillDetail','.layoutOpen','.skillList','.skillBuy','.skillDetail h3','.skillDetail p','.marketTabs'].map(s=>{const e=document.querySelector(s),r=e.getBoundingClientRect();return[s,{x:r.x,y:r.y,w:r.width,h:r.height,scrollWidth:e.scrollWidth,clientWidth:e.clientWidth,scrollHeight:e.scrollHeight,clientHeight:e.clientHeight,font:parseFloat(getComputedStyle(e).fontSize)}]})));
 await tap('shop');await tap('tab:1');
 if(process.env.BEFORE){console.log('before',await measure());await p.screenshot({path:'/tmp/hero-before-857.png',timeout:60000});return;}
 await p.waitForFunction(()=>window.test?.page==='shop');
 for(const [w,h] of (process.env.EDITOR_ONLY?[]:widths)){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(200);
   await tap('skillSelect:bubbletrap');
   const m=await measure();console.log(w+'×'+h,JSON.stringify(m));
   for(const [name,r] of Object.entries(m)){assert(r.x>=-2&&r.x+r.w<=w+2,name+' outside screen at '+w);assert(r.scrollWidth<=r.clientWidth+3,name+' horizontal overflow '+w);}
   assert(m['.skillDetail'].w>=Math.min(258,w-30),'detail too narrow '+w);
   assert(m['.skillDetail h3'].h<=m['.skillDetail h3'].font*2.5,'title excessive wraps '+w);
   assert(m['.layoutOpen'].w>=110,'editor button too narrow');
   const list=p.locator('.skillList');assert((await list.boundingBox()).height>=99);
   await p.locator('[data-cmd="skillGold:bubbletrap"]').scrollIntoViewIfNeeded();
   assert(await p.locator('[data-cmd="skillGold:bubbletrap"]').isVisible());
   await p.locator('[data-cmd="layout"]').scrollIntoViewIfNeeded();assert(await p.locator('[data-cmd="layout"]').isVisible());
   if(w===320||w===857||w===1920)await p.screenshot({path:'/tmp/hero-market-'+w+'.png',timeout:60000});
 }
 // Select owned skill, upgrade, and open editor through actual controls after resize.
 for(const [w,h] of [[390,844],[857,718]]){await p.setViewportSize({width:w,height:h});await tap('skillSelect:dash');const before=await p.evaluate(()=>test.save.activeLevels.dash);await tap('skillGold:dash');assert.equal(await p.evaluate(()=>test.save.activeLevels.dash),before+1);await tap('layout');await p.waitForSelector('#skillEditor');console.log('editor open',w);const box=await p.locator('#skillEditor').boundingBox(),root=await p.evaluate(()=>parseFloat(getComputedStyle(document.documentElement).fontSize));
   const oldW=Math.min(.47*w,13*root),oldH=Math.min(.43*h,15*root);assert(Math.abs(box.width*box.height/(oldW*oldH)-3.0625)<.04);
   if(w===390){const first=await p.locator('.editorSkill[data-slot=dash]').boundingBox();const oldCenter={x:box.x+box.width-(1-seed.activeSlots[0].x)*oldW,y:box.y+box.height-(1-seed.activeSlots[0].y)*oldH};assert(Math.abs(first.x+first.width/2-oldCenter.x)<3);assert(Math.abs(first.y+first.height/2-oldCenter.y)<3);}
   // Drag beyond old left/top boundary; verify side handle 200% and no element clipping.
   const drag=async (id,x,y)=>{const a=await p.locator('.editorSkill[data-slot="'+id+'"]').boundingBox();await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();await p.mouse.move(x,y,{steps:12});await p.mouse.up();};
   await drag('dash',box.x+box.width*.19,box.y+box.height*.20);
   let a=await p.locator('.editorSkill[data-slot=dash]').boundingBox();assert(a.x+a.width/2<box.x+box.width-oldW&&a.y+a.height/2<box.y+box.height-oldH);
   if(w===390){for(let i=0;i<10;i++)await tap('sizeSkill:1');assert.equal(await p.evaluate(()=>test.save.activeSlots.find(s=>s.id==='dash').size),2);}
   await drag('dash',box.x+3,box.y+3);a=await p.locator('.editorSkill[data-slot=dash]').boundingBox();assert(a.x>=box.x-1&&a.y>=box.y-1);
   const roll=await p.locator('.editorSkill[data-slot=roll]').boundingBox();await drag('dash',roll.x+roll.width/2,roll.y+roll.height/2);assert.equal(await p.evaluate(()=>test.save.activeSlots.find(s=>s.id==='dash').link),'roll');await drag('dash',box.x+box.width*.19,box.y+box.height*.20);assert.equal(await p.evaluate(()=>test.save.activeSlots.find(s=>s.id==='dash').link),null);
   console.log('editor interaction passed',w);if(!process.env.EDITOR_ONLY)await p.screenshot({path:'/tmp/hero-editor-'+w+'.png',timeout:60000});
   // Empty area remains transparent and does not intercept ordinary gameplay.
   const pos=await p.locator('.editorSkill[data-slot=dash]').boundingBox();
   await tap('layoutDone');await tap('home');await tap('start');await p.waitForSelector('.voyageScreen');await tap('start');/* Advance the real boat simulation in headless test, not its destination or gameplay. */await p.evaluate(()=>{const v=test.world.voyage;if(v&&!v.arrived)for(let i=0;i<600&&!v.arrived;i++)v.tick(.05);});await p.waitForSelector('.battle',{timeout:90000});console.log('battle entered',w);
   const battle=await p.locator('#activeSkills').boundingBox(),hud=await p.locator('.battleSkill[data-slot=dash]').boundingBox();
   for(const k of ['x','y','width','height'])assert(Math.abs(battle[k]-box[k])<2,'HUD area mismatch '+k);
   for(const k of ['x','y','width','height'])assert(Math.abs(hud[k]-pos[k])<2,'HUD button mismatch '+k);
   assert.equal(await p.locator('.battleSkill').count(),7);
   const empty=await p.evaluate(()=>{const a=document.querySelector('#activeSkills'),r=a.getBoundingClientRect();const x=r.x+r.width*.4,y=r.y+r.height*.4,e=document.elementFromPoint(x,y);return {x,y,intercepts:e===a};});assert(!empty.intercepts);
   await p.mouse.click(hud.x+hud.width/2,hud.y+hud.height/2);assert(await p.evaluate(()=>test.run.active.left('dash')>0));assert(!(await p.evaluate(()=>test.stick)));console.log('actual HUD location and input passed',w);
   await tap('pause');await tap('quit');await tap('home');await tap('shop');await tap('tab:1');
 }
 assert.deepEqual(errors,[]);console.log('Six target viewport layouts + 857 screenshot, desktop and mobile drag outside old area, migration, 200%, pair/unpair, HUD geometry and real combat button verified.');
},857,718).catch(e=>{console.error(e);process.exitCode=1});
