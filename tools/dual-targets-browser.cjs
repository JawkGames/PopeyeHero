const browser=require('./browser.cjs'),assert=require('node:assert/strict');
async function test(width,height){
 await browser(async(p,u)=>{
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  await p.route('**/js/main.js',async route=>{const res=await route.fetch();await route.fulfill({response:res,body:(await res.text())+'\nwindow.test={world,get run(){return run},get page(){return page}};'})});
  await p.goto(u+'/?testads=1');await p.waitForFunction(()=>window.test?.page==='home',null,{timeout:90000});
  const tap=n=>p.evaluate(n=>{const el=document.querySelector('[data-cmd="'+n+'"]');if(!el)throw Error(n);el.click();},n);
  await tap('start');await p.waitForFunction(()=>window.test?.page==='map');await tap('start');await p.waitForFunction(()=>test.run&&test.page==='play',null,{timeout:90000});
  await tap('pause');
  const result=await p.evaluate(async()=>{
   const {world:w,run:r}=test,T=await import('/lib/three.module.js');
   r.player.x=0;r.player.z=0;r.enemies=[];r.shots=[];r.ranks.dual=1;r.ranks.seek=1;r.attack=0;
   const a=r.spawnEnemy(r.roster[0],-5,1),b=r.spawnEnemy(r.roster[0],5,1);
   a.hp=a.maxHp=b.hp=b.maxHp=2000;
   r.attackPlayer();w.hero.rotation.y=r.player.yaw;w.tick(.016,r);
   const yaw=w.guns.map(hand=>{const q=hand[r.weapon].getWorldQuaternion(new T.Quaternion()),d=new T.Vector3(0,0,1).applyQuaternion(q);return Math.atan2(d.x,d.z);});
   const both={locks:r.shots.map(s=>s.homingTarget===a?'left':s.homingTarget===b?'right':'unknown'),yaw,aim:[r.player.aimLeft,r.player.aimRight],visible:w.guns.map(hand=>hand[r.weapon].visible),count:w.ordnance.count};
   for(let i=0;i<65;i++)r.moveShots(1/60);
   both.hit=[a.hp<2000,b.hp<2000];
   b.hp=0;r.shots=[];r.attack=0;r.attackPlayer();w.hero.rotation.y=r.player.yaw;w.tick(.016,r);
   both.fallback=r.shots.map(s=>s.homingTarget===a);
   both.sameDirection=r.player.aimLeft===r.player.aimRight;
   return both;
  });
  const diff=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
  assert.deepEqual(result.locks,['left','right']);assert.deepEqual(result.hit,[true,true]);assert.deepEqual(result.visible,[true,true]);assert(result.count>=2);
  assert(diff(result.yaw[0],result.yaw[1])>2);assert(result.yaw.every((a,i)=>diff(a,result.aim[i])<.35));assert.deepEqual(result.fallback,[true,true]);assert(result.sameDirection);assert.deepEqual(errors,[]);
  console.log(width+'x'+height+' actual web scene',result);
 },width,height);
}
(async()=>{await test(430,890);await test(844,390)})().catch(e=>{console.error(e);process.exitCode=1});
