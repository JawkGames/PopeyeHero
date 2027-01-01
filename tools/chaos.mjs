import assert from 'node:assert/strict';
import { Run, upgrades, weapons } from '../www/js/combat.js';
import { ARENA_SCALE, ARENA_RADIUS, PLAYER_RADIUS, MAX_ENEMIES, muzzle, enemyLimit } from '../www/js/arena.js';
import { makeIsland } from '../www/js/islands.js';

assert(Math.abs(ARENA_SCALE ** 2 - 6) < 1e-9);
let island=makeIsland(0,0,true);
assert.equal(island.userData.arenaScale,ARENA_SCALE);
island.children[1].geometry.computeBoundingBox();
assert(island.children[1].geometry.boundingBox.max.x > ARENA_RADIUS);
let r=new Run(1);
r.player.x=PLAYER_RADIUS-0.001;
for(let i=0;i<60;i++)r.spawnGroup();
assert(r.enemies.length<=enemyLimit(1,0));
assert(r.enemies.length>35);
assert(r.enemies.every(e=>Math.hypot(e.x,e.z)<=ARENA_RADIUS && Math.hypot(e.x-r.player.x,e.z-r.player.z)>=7.7));
r=new Run(1);r.spawnEnemy(r.roster[0],0,10);
r.ranks.dual=1;r.ranks.double=2;r.ranks.burstfire=2;r.ranks.fan=1;
r.attackPlayer();
assert.equal(r.shots.length,10);
assert.equal(r.pendingVolleys.length,2);
const main=r.shots.filter(s=>Math.abs(s.yaw)<1e-5);
assert.equal(main.length,6);
assert.equal(new Set(main.map(s=>s.x.toFixed(3))).size,6);
assert(r.player.firingLeft>0 && r.player.firingRight>0);
r.attack=10;r.time+=.11;r.attackPlayer();
assert.equal(r.shots.length,20);
r.time+=.11;r.attackPlayer();assert.equal(r.shots.length,30);
assert.equal(r.pendingVolleys.length,0);
for(const [type,field] of [['firebrand','fire'],['frostbite','frozen'],['venom','poison']]) {
  r=new Run(1,{},3);
  const e=r.spawnEnemy(r.roster[0],0,8);
  e.hp=e.maxHp=500;
  r.ranks[type]=2;
  r.explode(0,8,1.5,10,false,'bomb',{kind:'bomb',damage:10,element:type});
  assert(e[field]>0, type);
}
r=new Run(1);
let e=r.spawnEnemy(r.roster[0],0,5), f=r.spawnEnemy(r.roster[0],1,5);
e.hp=e.maxHp=f.hp=f.maxHp=1000;
r.ranks.stormshot=2;
r.applyShotEffects(e,{kind:'cannon',damage:30,element:'stormshot'});
assert(f.hp<1000);
assert.equal(upgrades.length,76);assert.equal(weapons.length,10);
console.log('Chaos: sixfold arena, dense safe spawns, distinct dual-hand trajectories, delayed volleys, bomb element effects, electric chain and 76 cards passed.');

// The first draft arrives earlier; every later threshold matches the prior curve.
r=new Run(1);
let originalCost=5;
for(let level=1;level<=30;level++){
  assert.equal(r.level,level);
  assert.equal(r.nextXp,(level===1?3:originalCost)*3);
  r.xp=r.nextXp-1;
  r.draft();
  assert.equal(r.level,level);
  assert.equal(r.offers,null);
  r.xp++;
  r.draft();
  assert.equal(r.level,level+1);
  assert.equal(r.xp,0);
  if(level===1)assert(!(r.offers||[]).some(o=>o.id==='dual'));
  if(r.offers)r.choose(0);
  originalCost+=3+Math.floor(level/6);
}
assert.equal(new Run(150).nextXp,6);assert.equal(new Run(151).nextXp,9);
console.log('XP: early first draft and 29 unchanged later thresholds verified; no first-level dual-wield offer and new-stage reset preserved.');

// Regression: ricochet entirely precedes penetration, with a target far beyond
// the previous five-metre limit and the first collision at high projectile speed.
const chainRun=(weapon=0)=>{
  const run=new Run(1,{},weapon);
  const spawn=(x,z)=>{
    const e=run.spawnEnemy(run.roster[0],x,z);
    e.hp=e.maxHp=100000;
    e.r=.24;
    return e;
  };
  return {run,spawn};
};
for(const kind of ['cannon','harpoon','bubble','ice','fire','fish']){
  const {run,spawn}=chainRun();
  // Deliberately reverse the list so collision ordering is independent of array order.
  const last=spawn(8,13), third=spawn(8,11), second=spawn(8,3), first=spawn(0,3);
  run.ranks.ricochet=2;run.ranks.pierce=1;run.ranks.seek=2;
  run.shot({x:0,z:0},kind,0,32,10,.15,{life:.25,homing:true});
  const shot=run.shots[0];
  for(let i=0;i<900 && shot.life>0;i++){
    run.time+=1/60;run.moveShots(1/60);
    if(shot.hits.size<3)assert.equal(shot.pierce,1);
  }
  assert.deepEqual([...shot.hits],[first,second,third,last],kind);
  assert.equal(shot.bounce,0);assert.equal(shot.pierce,0);
  assert.equal(shot.life,0);
}
{
  // A target killed by another projectile mid-flight is replaced without spending an extra bounce.
  const {run,spawn}=chainRun();
  const a=spawn(0,2),b=spawn(8,2),c=spawn(9,6),d=spawn(12,7.47);
  run.shot({x:0,z:0},'cannon',0,20,10,.15,{bounce:1,pierce:1,life:2});
  const s=run.shots[0];
  while(!s.hits.has(a))run.moveShots(1/60);
  assert.equal(s.bounceTarget,b);b.hp=0;
  for(let i=0;i<300&&s.life>0;i++)run.moveShots(1/60);
  assert.deepEqual([...s.hits],[a,c,d]);assert.equal(s.pierce,0);
}
for(const kind of ['bomb','boomerang']){
  const {run,spawn}=chainRun();
  const a=spawn(0,2),b=spawn(8,2),c=spawn(8,10);
  run.ranks.ricochet=2;
  run.shot({x:0,z:0},kind,0,12,10,.15,{range:2,life:2});
  const s=run.shots[0];
  for(let i=0;i<600&&!s.hits.has(c)&&s.life>0;i++){run.time+=1/60;run.moveShots(1/60);}
  assert(s.hits.has(a)&&s.hits.has(b)&&s.hits.has(c),kind);
  assert.equal(s.bounce,0);
}
{
  const {run,spawn}=chainRun();const a=spawn(0,2);
  run.shot({x:0,z:0},'cannon',0,20,10,.15,{bounce:2,pierce:1,life:1});
  const s=run.shots[0];
  for(let i=0;i<20;i++)run.moveShots(1/60);
  assert(s.hits.has(a));assert.equal(s.pierce,0);assert.equal(s.bounce,2);
  assert(s.life>0);
}
console.log('Ricochet: six projectile types, distance, homing then penetration, dead target retarget, bomb/boomerang, and lone target passed.');
{
  // Every primary projectile in a dual/fan/burst/element build inherits both upgrades.
  const {run,spawn}=chainRun(1);
  const a=spawn(0,8);
  Object.assign(run.ranks,{dual:1,double:2,burstfire:2,fan:2,ricochet:3,pierce:2,
    firebrand:1,frostbite:1,stormshot:1,venom:1,seek:2});
  run.attackPlayer();
  assert(run.shots.length>10);
  assert(run.shots.every(s=>s.bounce===3&&s.pierce===5&&s.homing));
  assert(run.shots.every(s=>s.elements.length===4&&s.elementMask===15));
}
{
  const {run,spawn}=chainRun();
  const a=spawn(0,2),b=spawn(8,2);
  run.shot({x:0,z:0},'cannon',0,20,10,.15,{bounce:1,pierce:1,life:1});
  const s=run.shots[0];
  for(let i=0;i<300&&s.life>0&&!s.hits.has(b);i++){
    if(s.bounceTarget===b)b.z+=.04;
    run.moveShots(1/60);
  }
  assert.deepEqual([...s.hits],[a,b]);assert.equal(s.bounce,0);
}
console.log('Full dual/element build inheritance and moving target tracking passed.');
{
 // Original lock follows moving target but never follows a closer replacement
 // after it dies. A normal direct-path collision can still start a true bounce.
 const {run,spawn}=chainRun();
 const target=spawn(0,6),other=spawn(6,2),onPath=spawn(0,4);
 run.shot({x:0,z:0},'cannon',0,8,10,.15,{homing:true,homingTarget:target,bounce:1,pierce:1,life:4,turnRate:8});
 const s=run.shots[0];assert.equal(s.homingTarget,target);
 target.x=1.4;for(let i=0;i<15;i++)run.moveShots(1/60);assert(s.yaw>0);const lastHeading=s.yaw;
 target.hp=0;
 // Place an alternate exactly on the last trajectory; off-path enemy isn't pursued.
 onPath.x=s.x+Math.sin(lastHeading)*2.5;onPath.z=s.z+Math.cos(lastHeading)*2.5;
 for(let i=0;i<10;i++){run.moveShots(1/60);assert.equal(s.yaw,lastHeading);assert.equal(s.homingTarget,null);}
 assert.equal(s.bounce,1);assert.equal(s.pierce,1);assert.equal(s.hits.size,0);
 for(let i=0;i<100&&!s.hits.has(onPath);i++)run.moveShots(1/60);
 assert(s.hits.has(onPath));assert.equal(s.bounce,0);assert.equal(s.bounceTarget,other);assert.equal(s.pierce,1);
 for(let i=0;i<200&&!s.hits.has(other);i++)run.moveShots(1/60);
 assert(s.hits.has(other));assert.equal(s.pierce,0);
}
{
 const {run,spawn}=chainRun();run.ranks.seek=1;const a=spawn(0,8),closer=spawn(2,3);
 run.fireVolley(a);assert(run.shots.every(s=>s.homingTarget===a));
 a.hp=0;const first=run.shots[0],yaw=first.yaw;for(let i=0;i<30;i++)run.moveShots(1/60);assert.equal(first.homingTarget,null);assert.equal(first.yaw,yaw);assert(!first.hits.has(closer));
}
{
 const {run,spawn}=chainRun();run.shot({x:0,z:0},'fish',0,5,10,.15,{homing:true,life:4});const s=run.shots[0];assert.equal(s.homingTarget,null);spawn(3,3);for(let i=0;i<20;i++)run.moveShots(1/60);assert.equal(s.yaw,0);assert.equal(s.homingTarget,null);
}
console.log('Guided original-target lock, dead-target straight flight, on-path collision, real ricochet before penetration, and no-target launch passed.');
