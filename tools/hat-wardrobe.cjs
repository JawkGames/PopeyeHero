const browser=require('./browser.cjs'),assert=require('node:assert/strict'),fs=require('fs');
browser(async(p,u)=>{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
 await p.route('**/js/main.js',async route=>{const res=await route.fetch();await route.fulfill({response:res,body:(await res.text())+'\nwindow.hatTest={world,get page(){return page},get run(){return run}};'});});
 await p.goto(u);await p.waitForFunction(()=>window.hatTest?.page==='home',null,{timeout:90000});
 const tap=async n=>p.evaluate(n=>{const e=document.querySelector('[data-cmd="'+n+'"]');if(!e||e.disabled)throw Error(n);e.click();},n);
 await tap('shop');await tap('marketWardrobe');
 for(let id=0;id<15;id++){
   await tap('try:'+id);
   const info=await p.evaluate(()=>{const h=hatTest.world.hero,g=h.getObjectByName('Headwear').geometry;return [h.userData.costumeStyle,g.attributes.position.count,g.attributes.position.array.every(Number.isFinite)];});
   assert.equal(info[0],id);assert(info[1]>100&&info[2]);
   if(process.env.PREVIEW&&[0,4].includes(id)){await p.waitForTimeout(200);await p.screenshot({path:'/tmp/hat-wardrobe-'+id+'.png'});}
 }
 await tap('try:0');await tap('backShop');await tap('home');await tap('start');await p.waitForSelector('.voyageScreen');await tap('start');await p.waitForSelector('.battle',{timeout:90000});
 assert.equal(await p.evaluate(()=>hatTest.world.hero.userData.costumeStyle),0);
 assert.deepEqual(errors,[]);console.log('15 wardrobe models and actual first battle entry passed.');
},390,844);
