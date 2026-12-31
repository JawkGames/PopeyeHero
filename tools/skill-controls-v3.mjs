import assert from 'node:assert/strict';
import {Run,upgrades,upgradeDescription} from '../www/js/combat.js';
import {captureRun,restoreRun} from '../www/js/checkpoint.js';
import {migrateSkillLayout,moveSkillSlot,resizeSkillSlot} from '../www/js/active-skills.js';
const near=(a,b,eps=1e-5)=>assert(Math.abs(a-b)<eps,`${a} != ${b}`);
for(let rank=1;rank<=5;rank++)for(let boost=0;boost<3;boost++){
 const run=new Run(1,{},0,()=>{},'sailor',{levels:{roll:rank},slots:[{id:'roll',x:.5,y:.5}],capacity:1});
 run.ranks.active_roll=boost;run.player.moveYaw=0;
 const expected=5.6*run.active.value('roll').factor;const start=run.player.z,hp=run.player.hp;
 assert(run.active.use('roll'));near(run.active.motion.distance,expected);
 for(let i=0;run.active.motion&&i<180;i++){run.active.step(1/120);run.hurt(999);assert.equal(run.player.hp,hp);}
 near(run.player.z-start,expected);
}
let r=new Run(1),def=upgrades.find(u=>u.id==='anchor');
for(let rank=1;rank<=4;rank++){
 r.offers=[def];assert(r.choose(0));r.time+=.2;r.moveShots(.016);
 const a=r.shots.filter(q=>q.orbit);assert.equal(a.length,rank+1);
 for(let i=0;i<a.length;i++){
  const angle=Math.atan2(a[i].x-r.player.x,a[i].z-r.player.z);near(Math.cos(a[i].yaw-angle),-1);
  const next=a[(i+1)%a.length];near(Math.hypot(next.x-a[i].x,next.z-a[i].z),3.6*Math.sin(Math.PI/a.length));
 }
 assert(upgradeDescription(def,rank).includes(rank===1?'iki':String(rank+1)));
}
let old=captureRun(r);old.state.shots=old.state.shots.slice(0,4);assert.equal(restoreRun(old).shots.filter(s=>s.orbit).length,5);
// Preserve no-seek launch headings; then verify each individual side, rear,
// diagonal, fan, radial and main projectile reaches its original target.
let checked=0;
for(let weapon=0;weapon<10;weapon++)for(let rank=0;rank<=2;rank++){
 r=new Run(1,{},weapon);r.weapon=weapon;
 Object.assign(r.ranks,{seek:rank,fan:2,rear:2,cross:2,diagonal:1,surge:1,double:1,crescent:1});r.volley=11;
 const e=r.spawnEnemy(0,0,6);e.r=.36;e.hp=e.maxHp=1e8;
 r.fireVolley(e);const shots=[...r.shots];
 assert(shots.length>=20);
 if(!rank){assert(shots.every(s=>!s.homing));continue;}
 assert(shots.every(s=>s.homingTarget===e&&s.homing),'missing guidance '+weapon);
 for(const s of shots){
  r.shots=[s];e.hp=e.maxHp;e.phaseHidden=false;
  for(let i=0;i<360&&r.shots.length&&!s.hits.has(e);i++)r.moveShots(1/120);
  assert(s.hits.has(e),`weapon ${weapon} rank ${rank} kind ${s.kind} failed aim ${s.yaw} at ${s.x},${s.z}`);
  checked++;
 }
}
const g={width:960,height:420,diameter:64,padding:8};
const slots=[{id:'roll',size:1,x:.95,y:.87},{id:'dash',size:1,x:.2,y:.8}];
moveSkillSlot(slots,'roll',0,1,false,g);near(slots[0].x,40/960);near(slots[0].y,1-40/420);
resizeSkillSlot(slots,'roll',1,g);near(slots[0].x,72/960);
assert.equal(moveSkillSlot(slots,'roll',slots[1].x,slots[1].y,true,g).link,'dash');
near(Math.abs(slots[0].x-slots[1].x)*g.width,64*.47*1.5);
const legacy={skillLayoutVersion:2,activeSlots:[{id:'roll',x:.2,y:.8,size:1}],pendingActiveSlots:[],runCheckpoint:{active:{slots:[{id:'roll',x:.2,y:.8}]}}};
assert(migrateSkillLayout(legacy,1.8));near(legacy.activeSlots[0].x,1-.8/1.8);near(legacy.runCheckpoint.active.slots[0].x,legacy.activeSlots[0].x);assert(!migrateSkillLayout(legacy,1.8));
console.log('15 roll rank/boost distances and immunity, 4 anchor ranks and legacy restore, '+checked+' actual guided shots (10 weapons, all directions), size-aware snap/edges and old layout migration passed.');
