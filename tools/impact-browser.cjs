const browser=require('./browser.cjs'),assert=require('node:assert/strict');
async function check(w,h,motion){
 await browser(async(p,u)=>{
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  await p.emulateMedia({reducedMotion:motion});
  await p.addInitScript(()=>localStorage.setItem('popeye-hero-v1',JSON.stringify({energy:{value:5,since:Date.now()},tutorial:false,sound:2})));
  await p.route('**/js/main.js',async route=>{
   const r=await route.fetch();await route.fulfill({response:r,body:(await r.text())+`\nwindow.test={world,impactGate,save,get run(){return run},get page(){return page},get panel(){return panel},get dx(){return dx},get dz(){return dz}};let painted=0;const render=world.r.render.bind(world.r);world.r.render=(...a)=>{if(performance.now()-painted>90){painted=performance.now();render(...a)}};`});
  });
  const until=n=>p.waitForFunction(n=>test.page===n,n,{timeout:90000});
  const tap=n=>p.evaluate(n=>{const el=document.querySelector('[data-cmd="'+n+'"]');if(!el||el.disabled)throw Error(n);el.click()},n);
  await p.goto(u+'/?testads=1',{timeout:90000});await until('home');await tap('start');await until('map');await tap('start');await until('play');
  // Actual mouse joystick, independent of feedback and a subsequent pause.
  const x=w*.25,y=h*.65;await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+20,y-20);await p.waitForFunction(()=>test.dx>.5&&test.dz<-.5);await p.mouse.up();await p.waitForFunction(()=>test.dx===0&&test.dz===0);
  await tap('pause');await p.waitForFunction(()=>test.panel==='pause');
  const res=await p.evaluate(()=>{
   const {world,run:r,impactGate:g}=test;
   world.clearBattle();g.reset();r.enemies=[];r.shots=[];r.drops=[];r.player.x=0;r.player.z=0;r.player.invul=0;
   const e=r.spawnEnemy(r.roster[0],0,4);e.age=2;e.maxHp=e.hp=10000;e.speed=0;
   r.ranks.firebrand=1;r.ranks.frostbite=1;r.ranks.crit=10;
   r.shot({x:0,z:2,y:.6},'cannon',0,14,20,.2,{life:2});
   r.moveShots(.16);
   const detail=world.fx.contacts[0],wasKilled=e.hp<=0,recoil=e.recoilRemaining;
   // Manual real scene tick while the menu has suspended simulation.
   r.player.firingRight=.16;world.tick(.016,r);
   const actor=world.actors.get(e),energy=world.guns[1][r.weapon].userData.energy;
   const kick=world.kick,deadline=g.until,localReaction=actor&&Math.abs(actor.rotation.x)+Math.abs(actor.rotation.z);
   const sparks=world.fx.streak.object.count,contactCount=world.fx.contacts.length;
   // Direct world effect cannot bypass central reduced motion/cooldown.
   world.kick=0;world.effect('hurt',0,0,2);world.effect('crit',0,4,50);world.effect('killChain',0,4,5);world.effect('bossDefeat',0,0,0);
   const bypass=world.kick;
   r.hurt(9);world.tick(.016,r);const hurtKick=world.kick;
   return {wasKilled,recoil,detail:detail&&{z:detail.z,y:detail.y,colors:detail.colors},localReaction,energy:energy.scale.x,kick,deadline,sparks,contactCount,bypass,hurtKick,number:document.querySelector('#numbers .crit')?.textContent||document.querySelector('#numbers .hit')?.textContent};
  });
  assert(!res.wasKilled&&res.recoil>0&&res.detail&&res.detail.z<4&&res.detail.colors.length===2,JSON.stringify(res));
  assert(res.localReaction>0&&res.sparks>0&&res.contactCount>0&&res.energy>.08&&res.energy<.13&&res.number,JSON.stringify(res));
  assert.equal(res.bypass,0);if(motion==='reduce'){assert.equal(res.kick,0);assert.equal(res.deadline,0);assert.equal(res.hurtKick,0);}else{assert(res.kick>0&&res.deadline>0&&res.hurtKick>0,JSON.stringify(res));}
  assert.deepEqual(errors,[]);
  console.log(w+'x'+h+' '+motion+': true projectile contact, two-element sparks, weight response, emissive weapon, pointer release, shared camera gate, no WebGL/page errors.');
 },w,h);
}
(async()=>{await check(390,844,'no-preference');await check(1280,720,'reduce')})().catch(e=>{console.error(e);process.exitCode=1});
