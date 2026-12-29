const browser=require('./browser.cjs');
browser(async(p,u)=>{
 await p.route('**/js/main.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:(await r.text())+'\nwindow.test={save,world,get page(){return page},freeze:()=>{pausedApp=true;}};'});});
 await p.goto(u);await p.waitForFunction(()=>window.test?.page==='home',null,{timeout:60000});await p.evaluate(()=>test.freeze());
 const tap=n=>p.evaluate(n=>document.querySelector('[data-cmd="'+n+'"]').click(),n);
 await tap('shop');await tap('tab:1');await p.evaluate(()=>test.save.coins=10000);
 for(const id of ['dash','roll','spinach','shield','rage']){await tap('skillSelect:'+id);await tap('skillGold:'+id);}
 await p.screenshot({path:'/tmp/hero-skill-shop-final.png',timeout:60000});
 console.log('Captured new skill market');
},430,890)
