import assert from 'node:assert/strict';
import {Run,enemyProgress,timedWaveSeconds} from '../www/js/combat.js';
import {captureRun,restoreRun} from '../www/js/checkpoint.js';
import {enemyLimit} from '../www/js/arena.js';
const step=(r,dt=.1)=>{r.time+=dt;r.director(dt);};
const clear=r=>{for(const e of r.enemies)e.hp=0;r.reap()};
const fast=new Run(1),normal=new Run(1);
assert.equal(fast.spawnPace(),1);
normal.spawnPace=()=>1; // baseline with the same instantaneous clear rate
for(let t=0;t<120;t++){step(fast);clear(fast);step(normal);clear(normal);}
const a=enemyProgress(fast),b=enemyProgress(normal);
assert.equal(a.planned,b.planned);assert(a.resolved>0&&a.fraction>b.fraction);
assert(fast.timeLeft<normal.timeLeft-5);
assert(fast.wavePlan[0].spawned>normal.wavePlan[0].spawned);
assert.equal(fast.spawnPace(),2.5);
const crowd=new Run(1);crowd.kills=3;crowd.lastKillAt=crowd.time;
assert.equal(crowd.spawnPace(),2.5);
for(let i=0;i<enemyLimit(1,0);i++)crowd.spawnEnemy(crowd.roster[0],(i%7)-3,5+Math.floor(i/7));
assert.equal(crowd.spawnPace(),1);
const before=crowd.timeLeft;step(crowd);assert(Math.abs(crowd.timeLeft-(before-.1))<1e-8);
clear(crowd);assert.equal(crowd.spawnPace(),2.5);crowd.time+=6;assert.equal(crowd.spawnPace(),1);
const resumed=restoreRun(captureRun(fast));assert.equal(resumed.spawnPace(),fast.spawnPace());assert.equal(resumed.timeLeft,fast.timeLeft);
const quota=a.planned;
let count=0;
while(!fast.result&&count++<2500){step(fast);clear(fast);}
assert.equal(fast.result,'win');assert.equal(enemyProgress(fast).fraction,1);assert.equal(fast.wavePlan.reduce((n,w)=>n+w.spawned,0),quota);assert(!fast.enemies.length&&!fast.pendingChildren.length);
assert(fast.time<timedWaveSeconds(1,1,0)+timedWaveSeconds(2,1,0)+timedWaveSeconds(3,1,0));
const boss=new Run(5);boss.wave=3;boss.timeLeft=0;boss.director(.1);assert(boss.boss);boss.kills=3;boss.lastKillAt=boss.time;assert.equal(boss.spawnPace(),1);
console.log('Adaptive pace: fixed quotas, fast empty-field deployment, progress acceleration, crowd/stale recovery, checkpoint, full final clearance, captain unaffected. 12s fast',a.resolved,'baseline',b.resolved,'duration',fast.time);
