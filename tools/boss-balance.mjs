import assert from 'node:assert/strict';
import { Run } from '../www/js/combat.js';
import { BOSS_ORDER,BOSS_BALANCE,bossProfile } from '../www/js/bosses.js';
import { captureRun,restoreRun } from '../www/js/checkpoint.js';
const near=(a,b,label)=>assert.ok(Math.abs(a-b)<1e-7,label+': '+a+' != '+b);
const dist=(x,z)=>Math.hypot(x,z);
let checked=0;
for(const id of BOSS_ORDER){
 for(const stage of [5,150,305]){
  const r=new Run(stage),e=r.spawnEnemy(id,0,10,true);r.boss=e;e.age=1;e.cd=100;
  const oldHp=11.2*Math.round((660+r.local*50)*r.difficulty);
  assert.equal(e.maxHp,Math.round(oldHp*BOSS_BALANCE.health));
  const prev=e.z;r.advanceEnemies(.01);near(prev-e.z,e.speed*.01*BOSS_BALANCE.move,'walk');
  // Both full and low-health cooldown modifiers retain their original ratio.
  e.x=0;e.z=10;e.hp=e.maxHp;e.cd=0;r.windUp(e,'slam',.76);near(e.wind,.38,'warning');
  for(const pattern of bossProfile(id).patterns){
   e.x=0;e.z=7;e.aim=0;e.length=7;e.landX=0;e.landZ=0;e.charge=0;e.motion=null;e.wind=0;e.pattern=0;r.shots=[];r.zones=[];r.release(Object.assign(e,{move:pattern}));
   near(e.cd,Math.max(.64,(1.38-r.region*.08)/bossProfile(id).tempo)/2,'cooldown');
   for(const s of r.shots){assert.equal(s.sourceSpecies,id);near(s.damage,17*BOSS_BALANCE.damage,'bullet damage');near(s.life,2,'range-preserving flight time');assert(s.speed>0);}
   for(const z of r.zones){near(z.damage,16*BOSS_BALANCE.damage,'zone damage');assert(z.period>0&&z.remaining===z.period);}
   if(e.motion){assert(e.motion.duration<=.66&&e.motion.duration>=.175);}
   if(e.charge){const from=e.z;e.cd=100;r.advanceEnemies(.01);near(Math.abs(e.z-from),.24,'charge');}
   checked++;
  }
 }
}
// Meteor and rain each retain every marked impact, at half delay.
for(const [pattern,first] of [['meteor',.95],['rain',1.25]]){
 const r=new Run(5),e=r.spawnEnemy(BOSS_ORDER[0],0,7,true);e.move=pattern;e.aim=0;e.pattern=0;r.release(e);
 near(r.zones[0].remaining,first/2,pattern+' impact delay');
 assert(r.zones.length>1);assert(r.zones.every(z=>z.damage===16*BOSS_BALANCE.damage));
}
// Initial boss projectile cannot tunnel across player even with a slow frame.
const r=new Run(5);r.player.x=r.player.z=0;r.player.hp=r.player.maxHp=1e3;
r.shot({x:-2,z:0},'fire',Math.PI/2,20,17*BOSS_BALANCE.damage,.28,{enemy:true,sourceSpecies:BOSS_ORDER[0],life:2});
r.moveShots(.2);assert(r.player.hp<1e3);assert.equal(r.shots.length,0);
const a=new Run(5),e=a.spawnEnemy(BOSS_ORDER[0],0,5,true);a.boss=e;e.age=1;a.windUp(e,'pounce',.76);const checkpoint=captureRun(a),rest=restoreRun(checkpoint);
assert.equal(rest.boss.wind,e.wind);assert.equal(rest.boss.hp,e.hp);rest.advanceEnemies(.4);
assert(rest.boss.motion);assert(rest.boss.motion.duration<=.66);
const n=new Run(5);const ordinary=n.spawnEnemy(n.roster[0],0,10);ordinary.age=1;ordinary.cd=100;ordinary.specialCd=100;
const old=ordinary.z;n.advanceEnemies(.01);near(old-ordinary.z,ordinary.speed*.01,'ordinary walk unaffected');
console.log(checked+' captain patterns across 33 models / 3 progression ranges; exact move/cast/cooldown, damage, zones, rush, checkpoint, swept boss projectiles and unchanged normal walk.');
