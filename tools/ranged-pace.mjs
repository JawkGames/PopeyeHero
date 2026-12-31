import assert from 'node:assert/strict';
import {Run,rangedInterval,instantEnemyPattern} from '../www/js/combat.js';
import {creatures} from '../www/js/creatures.js';
import {BOSS_ORDER,bossProfile} from '../www/js/bosses.js';
import {captureRun,restoreRun} from '../www/js/checkpoint.js';
const ids=creatures.flatMap((c,i)=>!c.boss&&c.role==='shoot'?[i]:[]);
assert(ids.length>8);
for(const i of ids){
 const r=new Run(1),e=r.spawnEnemy(i,0,8);e.specialCd=100;
 assert.equal(e.cd,0);r.advanceEnemies(.016);
 assert.equal(e.move,'shot');assert.equal(e.wind,0);assert.equal(e.tell,0);assert.equal(r.warnings.length,0);
 assert(r.shots.length>0&&r.shots.every(s=>s.enemy&&s.z<e.z&&s.y>0));
 const initial=e.cd;assert(initial>=2.7&&initial<=3.55);
 const count=r.shots.length;r.advanceEnemies(.01);assert.equal(r.shots.length,count);
 // Repeat interval is independent of range and retains prior tuning.
 assert.equal(rangedInterval(.5),3.125);
 const distant=new Run(1),outside=distant.spawnEnemy(i,0,11);outside.specialCd=100;
 distant.advanceEnemies(.016);assert(!distant.shots.length&&outside.wind===0);
 outside.z=8;distant.advanceEnemies(.016);assert(distant.shots.length>0&&outside.wind===0);
 // Fresh aiming follows a moved player and does not retain an old red line target.
 outside.cd=0;distant.player.x=3;distant.shots=[];distant.advanceEnemies(.016);
 assert(distant.shots.some(s=>Math.sin(s.yaw)>0));
}
for(const pattern of ['fan','wheel','spiral']){
 const r=new Run(5),e=r.spawnEnemy(BOSS_ORDER[0],0,7,true);r.boss=e;r.windUp(e,pattern,.63);
 assert(instantEnemyPattern(pattern));assert(e.wind===0&&e.tell===0&&r.shots.length>0&&r.warnings.length===0);
}
for(const pattern of ['beam','slam','meteor','magma','rush','pounce','shockwave','rain']){
 const r=new Run(5),e=r.spawnEnemy(BOSS_ORDER[0],0,7,true);r.boss=e;r.windUp(e,pattern,.63);
 r.advanceEnemies(.1);assert(e.wind>0&&r.warnings.length>0,pattern);assert(!r.shots.length);
 const before=r.warnings[0];if(pattern==='beam')assert(before.length>0);
}
const r=new Run(1),e=r.spawnEnemy(ids[0],0,6);e.wind=.5;e.windTotal=.63;e.move='shot';e.aim=1;
const restored=restoreRun(captureRun(r)),old=restored.enemies[0];restored.advanceEnemies(.016);
assert(old.wind===0&&old.tell===0&&restored.warnings.length===0&&restored.shots.length>0);
const dodge=new Run(1),d=dodge.spawnEnemy(ids[0],0,6);d.cd=.8;dodge.windUp(d,'sidestep',.55);
assert(d.motion&&d.wind===0&&dodge.warnings.length===0&&d.cd===.8);
const bomb=new Run(1),b=bomb.spawnEnemy(78,0,1.5);b.age=.5;bomb.advanceEnemies(.016);
assert.equal(b.move,'explode');assert(b.wind>.45);bomb.advanceEnemies(.1);assert(bomb.warnings.length>0&&b.hp>0);
console.log(ids.length+' ranged species: instant shoot, original cooldown, current aim, special warning, old save, sidestep, and bomber warning passed.');
