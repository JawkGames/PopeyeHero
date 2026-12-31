const browser=require('./browser.cjs'),assert=require('node:assert/strict');
const seed={skillLayoutVersion:3,coins:100000,cleared:25,slotAdProgress:3,activeLevels:{dash:1,roll:1,spinach:1,sprint:1,stealth:1,shield:1,grapple:1},activeSlots:['dash','roll','spinach','sprint','stealth','shield','grapple'].map((id,i)=>({id,x:[.84,.6,.84,.6,.84,.36,.36][i],y:[.84,.65,.48,.29,.14,.84,.46][i],size:1})),tutorial:false};
browser(async(p,u)=>{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
 await p.addInitScript(s=>{if(!localStorage.getItem('popeye-hero-v1'))localStorage.setItem('popeye-hero-v1',JSON.stringify(s))},seed);
 await p.route('**/js/main.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:(await r.text())+'\nwindow.test={world,save,get run(){return run},get page(){return page},get panel(){return panel},get stick(){return stick}};let paint=0;const render=world.r.render.bind(world.r);world.r.render=(...a)=>{if(performance.now()-paint>1800){paint=performance.now();render(...a)}};'});});
 await p.goto(u+'/?testads=1',{waitUntil:'domcontentloaded',timeout:90000});
 const tap=async cmd=>{const l=p.locator('[data-cmd="'+cmd+'"]').first();await l.waitFor({timeout:90000});await l.click({timeout:30000});};
 const box=id=>p.locator('.editorSkill[data-slot="'+id+'"]').boundingBox();
 const ctr=r=>({x:r.x+r.width/2,y:r.y+r.height/2});
 const get=id=>p.evaluate(id=>test.save.activeSlots.find(s=>s.id===id),id);
 const cdp=await p.context().newCDPSession(p);
 const gesture=async (start,end)=>{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...start,id:1}]});for(let i=1;i<=5;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:start.x+(end.x-start.x)*i/5,y:start.y+(end.y-start.y)*i/5,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});};
 await tap('shop');await tap('tab:1');await p.waitForSelector('.skillList');
 for(const [w,h] of (process.env.DESKTOP_ONLY?[[1280,720]]:process.env.WIDE_ONLY?[[844,390],[1280,720]]:[[390,844],[844,390],[1280,720]])){
  await p.setViewportSize({width:w,height:h});
  const list=p.locator('.skillList');await list.evaluate(e=>e.scrollTop=0);const l=await list.boundingBox();
  // Actual native touch pan, starting on a card; no accidental purchase or selection.
  const prev=await p.evaluate(()=>test.save.coins);
  const scrollable=await list.evaluate(e=>e.scrollHeight-e.clientHeight>15);
  if(scrollable){await gesture({x:l.x+l.width*.35,y:l.y+l.height*.8},{x:l.x+l.width*.35,y:l.y+l.height*.2});
  await p.waitForTimeout(250);assert(await list.evaluate(e=>e.scrollTop>15),'touch scroll '+w);assert.equal(await p.evaluate(()=>test.save.coins),prev);
  await list.evaluate(e=>e.scrollTop=0);
  await p.mouse.move(l.x+l.width*.4,l.y+l.height*.8);await p.mouse.down();await p.mouse.move(l.x+l.width*.4,l.y+l.height*.25,{steps:5});await p.mouse.up();assert(await list.evaluate(e=>e.scrollTop>10),'mouse scroll '+w);}else{assert(await list.evaluate(e=>e.scrollHeight<=e.clientHeight+15));console.log('All cards visible without scrolling',w);}
  await tap('layout');await p.waitForSelector('#skillEditor');
  const region=await p.locator('#skillEditor').boundingBox();console.log('region',w,region);assert(region.x<w*.03&&region.x+region.width>w*.97,'full width '+w);
  let a=await box('dash');const start={x:a.x+a.width*.23,y:a.y+a.height*.55};const target={x:region.x+region.width*.11,y:region.y+region.height*.83};
  // Offset contact remains under the finger rather than snapping to its center.
  await gesture(start,target);a=await box('dash');assert(ctr(a).x<w*.24,'left side accessible '+w);assert(ctr(a).y>region.y+region.height*.65);
  assert(!(await get('dash')).link);console.log('drag left',w);
  const pos=ctr(a);await p.mouse.move(pos.x,pos.y);await p.mouse.down();await p.mouse.move(region.x+region.width*.92,region.y+region.height*.87,{steps:5});await p.mouse.up();
  a=await box('dash');assert(ctr(a).x>w*.77,'right side accessible '+w);console.log('drag right',w);
  // Move to an intentionally clear far-left point, then expand, pair and separate.
  await gesture(ctr(a),{x:region.x+region.width*.12,y:region.y+region.height*.7});
  for(let i=0;i<10;i++){if((await get('dash')).size<1.99)await tap('sizeSkill:1');}
  assert.equal((await get('dash')).size,2);console.log('resized',w);a=await box('dash');assert(a.x>=region.x-1&&a.x+a.width<=region.x+region.width+1);
  const roll=ctr(await box('roll'));await gesture(ctr(a),roll);assert.equal((await get('dash')).link,'roll');console.log('paired',w);
  a=await box('dash');await gesture(ctr(a),{x:region.x+region.width*.12,y:region.y+region.height*.88});assert.equal((await get('dash')).link,null);
  a=await box('dash');const saved=a;console.log('unpaired',w);
  await tap('layoutDone');await tap('home');await tap('start');await p.waitForSelector('.voyageScreen');await tap('start');await p.evaluate(()=>{const v=test.world.voyage;if(v&&!v.arrived)for(let i=0;i<600&&!v.arrived;i++)v.tick(.05);});await p.waitForSelector('.battle',{timeout:90000});
  const hud=await p.locator('.battleSkill[data-slot=dash]').boundingBox();
  for(const k of ['x','y','width','height'])assert(Math.abs(hud[k]-saved[k])<2,'HUD mismatch '+w+' '+k);
  await p.touchscreen.tap(ctr(hud).x,ctr(hud).y);assert(await p.evaluate(()=>test.run.active.left('dash')>0));assert(!(await p.evaluate(()=>test.stick)));
  console.log(w+'×'+h+': touch + mouse scroll, offset drag across screen, 200%, link/unlink, matching real HUD, touch cast passed');
  await tap('pause');await tap('quit');await tap('discardRun');await tap('shop');await tap('tab:1');
 }
 assert.deepEqual(errors,[]);console.log('All three responsive input flows passed.');
},390,844).catch(e=>{console.error(e);process.exitCode=1});
