const browser=require('./browser.cjs'),assert=require('node:assert/strict');
browser(async(p,u)=>{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 const level={shield:1,stealth:1,rage:1,heal:1,spinach:1};
 const slots=['shield','stealth','rage','heal','spinach'].map((id,i)=>({id,x:i%2?.28:.76,y:.8-i*.15,link:null}));
 await p.addInitScript(({level,slots})=>localStorage.setItem('popeye-hero-v1',JSON.stringify({activeLevels:level,activeSlots:slots,tutorial:false,graphicsTier:0,cleared:20,sound:2})),{level,slots});
 await p.route('**/js/main.js',async r=>{let f=await r.fetch();await r.fulfill({response:f,body:(await f.text())+'\nwindow.test={world,save,get run(){return run},get page(){return page},get panel(){return panel},get stick(){return stick},get dx(){return dx},get dz(){return dz}};'});});
 await p.goto(u);await p.waitForFunction(()=>window.test?.page==='home',null,{timeout:85000});
 console.log('Actual WebGL game home loaded.');
 // SwiftShader CPU rendering is deliberately limited here; each actual draw
 // is still WebGL, no game logic/input is mocked, and explicit VFX draws run.
 await p.evaluate(()=>{const r=test.world.r,draw=r.render.bind(r);let last=0;window.testDraw=draw;r.render=(...args)=>{const now=performance.now();if(now-last>=300){last=now;draw(...args);}};});
 async function click(cmd){const el=p.locator('[data-cmd="'+cmd+'"]');await el.click({timeout:45000});}
 await click('settings');await click('qualitySelect:3');
 assert.equal(await p.evaluate(()=>test.world.graphics.target),0);
 assert.equal(await p.evaluate(()=>test.save.graphicsTier),0);
 await click('cancelSettings');assert.equal(await p.evaluate(()=>test.world.graphics.target),0);
 await click('settings');await click('qualitySelect:3');await click('applySettings');
 await p.waitForFunction(()=>test.world.graphics.level===3,null,{timeout:90000});
 const q=await p.evaluate(()=>({tier:test.save.graphicsTier,light:test.world.lightRig.key.intensity,soft:test.world.shadowMaterials[1].opacity,fx:test.world.fx.quality,ratio:test.world.r.getPixelRatio()}));
 assert.equal(q.tier,3);assert.equal(q.fx,3);assert(q.light>1.85);assert(q.soft>.35);assert(q.ratio>1);console.log('Ultra applied progressively:',q);
 await click('settings');await click('qualitySelect:0');assert.equal(await p.evaluate(()=>test.world.graphics.target),3);await click('applySettings');
 await p.waitForFunction(()=>test.world.graphics.level===0,null,{timeout:90000});
 assert.equal(await p.evaluate(()=>test.world.fx.quality),0);console.log('Low applied progressively.');
 await click('start');await p.waitForSelector('.voyageScreen');await click('start');await p.waitForSelector('.battle',{timeout:90000});assert.equal(await p.locator('.battleSkill').count(),5);
 // A real mouse down and held position, not DOM .click(), catches the CSS
 // center-translation defect and the unintended movement bug.
 const el=p.locator('[data-cmd="skillUse:shield"]');const a=await el.boundingBox(),x=a.x+a.width/2,y=a.y+a.height/2;
 const start=await p.evaluate(()=>({x:test.run.player.x,z:test.run.player.z}));
 assert.equal(await p.evaluate(({x,y})=>document.elementFromPoint(x,y).closest('button').dataset.slot,{x,y}),'shield');
 await p.mouse.move(x,y);await p.mouse.down();
 const b=await el.boundingBox();assert(Math.abs(a.x+a.width/2-b.x-b.width/2)<1&&Math.abs(a.y+a.height/2-b.y-b.height/2)<1,'skill center jumps on press');
 assert(await p.evaluate(()=>test.run.active.left('shield')>0));
 assert.equal(await p.evaluate(()=>!!test.stick),false);
 await p.mouse.up();
 const end=await p.evaluate(()=>({x:test.run.player.x,z:test.run.player.z,dx:test.dx,dz:test.dz}));
 assert.deepEqual(end,{...start,dx:0,dz:0});
 console.log('Real mouse: clicked shield on down; original center stable; no player movement.');
 // Real two-finger browser touch input through CDP, not synthetic button.click.
 const cdp=await p.context().newCDPSession(p);
 let t1={x:45,y:Math.floor(p.viewportSize().height*.63),id:1};
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[t1]});t1={...t1,x:95};await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[t1]});
 await p.waitForFunction(()=>test.stick && test.dx>.1,null,{timeout:20000});
 const box=await p.locator('[data-cmd="skillUse:stealth"]').boundingBox(),t2={x:box.x+box.width/2,y:box.y+box.height/2,id:2};
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[t1,t2]});
 await p.waitForFunction(()=>test.run.active.invisible()&&test.stick&&test.dx>.1,null,{timeout:20000});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[t2]});
 assert(await p.evaluate(()=>test.stick&&test.dx>.1));
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await p.waitForFunction(()=>!test.stick&&test.dx===0,null,{timeout:20000});
 console.log('Two genuine simultaneous browser touches: moving stick remains active when stealth is pressed.');
 await p.keyboard.press('Digit3');assert(await p.evaluate(()=>test.run.active.left('rage')>0));
 await click('pause');await click('settings');await click('qualitySelect:2');await click('applySettings');
 await p.waitForFunction(()=>test.world.graphics.level===2,null,{timeout:90000});
 assert.equal(await p.evaluate(()=>test.panel),'');assert.equal(await p.evaluate(()=>test.world.fx.quality),2);
 // Explicitly render every hostile type and each skill effect through actual renderer.
 await p.evaluate(async()=>{const {ACTIVE_SKILLS}=await import('./js/active-skills.js');const w=test.world,r=test.run;
 for(const k of ACTIVE_SKILLS)w.effect('activeSkill',r.player.x,r.player.z,{id:k.id,rank:2});
 for(const k of ['enemySpit','enemyBolt','enemy'])r.shot({x:r.player.x+2,z:r.player.z,y:.65},k,1.1,0,0,.20,{enemy:true,life:3});
 w.tick(.016,r);window.testDraw(w.scene,w.camera);});
 assert.deepEqual(errors,[]);
 console.log('Low → Ultra → Low → High actual rendered transitions, paused settings apply, keyboard, mouse and two-touch, all visual skill events passed.',q);
},Number(process.argv[2]||430),Number(process.argv[3]||890));
