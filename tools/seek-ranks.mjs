import assert from 'node:assert/strict';
import {Run,upgrades,upgradeDescription} from '../www/js/combat.js';
import {captureRun,restoreRun} from '../www/js/checkpoint.js';
const def=upgrades.find(u=>u.id==='seek');
assert(/düz ilerler/.test(upgradeDescription(def,1)));
assert(/bir kez daha/.test(upgradeDescription(def,2)));
assert(!/çevik/.test(upgradeDescription(def,2)));
const setup=(rank=2)=>{const run=new Run(1);run.ranks.seek=rank;return run};
const enemy=(r,x,z,hp=1000)=>{const e=r.spawnEnemy(0,x,z);e.hp=e.maxHp=hp;e.r=.25;return e;};
const bullet=(r,e,more={})=>{r.shot({x:0,z:0},'cannon',0,10,50,.16,{life:3,homing:true,homingTarget:e,turnRate:5.6,...more});return r.shots.at(-1);};
const step=(r,n=1)=>{for(let i=0;i<n;i++)r.moveShots(1/60)};
let r=setup(1),first=enemy(r,0,6),next=enemy(r,2,8),s=bullet(r,first);
first.hp=0;step(r,15);assert.equal(s.homingTarget,null);assert.equal(s.yaw,0);assert.equal(s.seekRemaining,0);
// Second level transfers once only, selecting a nearby forward enemy.
r=setup();first=enemy(r,0,6);next=enemy(r,2,8);const third=enemy(r,3,10),behind=enemy(r,0,-1);s=bullet(r,first);
step(r,12);first.hp=0;step(r,1);assert.equal(s.homingTarget,next);assert.equal(s.seekRemaining,0);
step(r,5);assert(s.yaw>0);next.hp=0;const yaw=s.yaw;step(r,4);assert.equal(s.homingTarget,null);assert.equal(s.yaw,yaw);assert(!s.hits.has(behind));
assert(!s.hits.has(third));
// The projectile can kill its first target itself and hit a second, but not chain to a third.
r=setup();first=enemy(r,0,3,1);next=enemy(r,1,5,1);const last=enemy(r,1,7,1);s=bullet(r,first);
step(r,90);assert(first.hp<=0);assert(next.hp<=0);assert.equal(last.hp,1);assert.equal(s.seekRemaining,0);assert(s.hits.has(first)&&s.hits.has(next));
// No eligible forward/local enemy: no delayed reacquisition.
r=setup();first=enemy(r,0,4);enemy(r,0,-3);enemy(r,14,12);s=bullet(r,first);first.hp=0;step(r,12);assert.equal(s.homingTarget,null);assert.equal(s.seekRemaining,0);enemy(r,1,6);step(r,10);assert.equal(s.homingTarget,null);
// Independent ricochet budget still works; no second transfer after ricochet.
r=setup();r.ranks.ricochet=1;first=enemy(r,0,3,1);next=enemy(r,0,5,1);s=bullet(r,first);step(r,70);assert(first.hp<=0&&next.hp<=0);assert(s.didBounce);assert.equal(s.bounce,0);
// Saving after removing a dead original target keeps the one-use state.
r=setup();first=enemy(r,0,6);next=enemy(r,2,8);s=bullet(r,first);first.hp=0;r.enemies.splice(r.enemies.indexOf(first),1);
let loaded=restoreRun(captureRun(r));assert.equal(loaded.shots[0].seekRemaining,1);step(loaded,12);assert.equal(loaded.shots[0].homingTarget,loaded.enemies[0]);
loaded=restoreRun(captureRun(loaded));assert.equal(loaded.shots[0].seekRemaining,0);assert.equal(loaded.shots[0].homingTarget,loaded.enemies[0]);
// Multiple shots are independent even when they had one common first target.
r=setup();first=enemy(r,0,6);next=enemy(r,2,8);let a=bullet(r,first),b=bullet(r,first);first.hp=0;step(r,12);
assert.equal(a.homingTarget,next);assert.equal(b.homingTarget,next);assert.equal(a.seekRemaining,0);assert.equal(b.seekRemaining,0);
// Bomb lands, kills the first target, and the remaining transfer is visible as a second flight.
r=setup();first=enemy(r,0,3,1);next=enemy(r,0,6,1000);r.shot({x:0,z:0},'bomb',0,10,30,.2,{life:2,homing:true,homingTarget:first,range:3});
s=r.shots[0];step(r,55);assert(first.hp<=0);assert(next.hp<1000);assert.equal(s.seekRemaining,0);
console.log('Seek: rank 1 straight, rank 2 one forward-local transfer, self-kill, no third, no rear/remote acquisition, independent shots, ricochet precedence, bomb and checkpoint passed.');
