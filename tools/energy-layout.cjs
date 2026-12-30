const browser=require('./browser.cjs'),assert=require('node:assert/strict');
browser(async(p,u)=>{
 await p.addInitScript(()=>localStorage.setItem('popeye-hero-v1',JSON.stringify({energy:{value:0,since:Date.now()},coins:999999,cleared:4,tutorial:false})));
 await p.route('**/js/main.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:(await r.text())+'\nwindow.test={world,get page(){return page},get panel(){return panel}};let t=0;const rr=world.r.render.bind(world.r);world.r.render=(...a)=>{if(performance.now()-t>200){t=performance.now();rr(...a)}};'});});
 await p.goto(u+'/?testads=1');await p.waitForFunction(()=>window.test?.page==='home',null,{timeout:90000});
 const check=async selector=>p.evaluate(sel=>Array.from(document.querySelectorAll(sel)).every(el=>{const r=el.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1}),selector);
 assert(await check('.home .top > .pill,.home .top > .circle'));
 await p.evaluate(()=>document.querySelector('[data-cmd=energy]').click());await p.waitForFunction(()=>test.panel==='energy');assert(await check('.energyPanel button'));
 console.log('375x667 energy header and all buttons inside viewport');
 await p.setViewportSize({width:844,height:390});await p.waitForTimeout(100);assert(await check('.energyPanel button'));console.log('844x390 landscape energy buttons inside viewport');
},375,667).catch(e=>{console.error(e);process.exitCode=1});
