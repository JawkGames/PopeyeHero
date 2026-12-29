import assert from 'node:assert/strict';
import {Run,plannedWaveQuota,enemyProgress,timedWaveSeconds} from '../www/js/combat.js';
import {enemyLimit} from '../www/js/arena.js';
import {creatures} from '../www/js/creatures.js';
const killAll=r=>{for(const e of r.enemies)e.hp=0;r.reap();};
const expire=r=>{for(let i=r.wave;i<=3;i++){r.spawn=1e9;r.director(r.timeLeft+.001)}};
const quota=r=>r.wavePlan.reduce((n,w)=>n+w.quota,0);
for(const stage of [1,26,149,151,100001]){
 const r=new Run(stage);assert.equal(r.wavePlan.length,3);assert.equal(quota(r),[1,2,3].reduce((s,w)=>s+plannedWaveQuota(stage,w),0));assert.equal(r.duration,timedWaveSeconds(1,r.local,r.region));
 const p=enemyProgress(r);assert.equal(p.pending,p.total);assert.equal(p.fraction,0);
 // Expiry cannot win even if present roster is temporarily empty.
 expire(r);assert.equal(r.clearing,1);assert.equal(r.result,null);assert(r.wavePlan.every(w=>w.due===w.quota));assert(enemyProgress(r).fraction<1);
 // Real director drains planned groups, never exceeding cap, with no time expiry.
 let guard=0;
 while(enemyProgress(r).pending||r.pendingChildren.length){
  assert(++guard<10000,'queued quota stuck');r.spawn=0;r.director(.016);
  assert(r.enemies.length<=enemyLimit(3,r.region,false));assert.equal(r.result,null);
  killAll(r);assert(enemyProgress(r).fraction<1);assert.equal(r.result,null);
 }
 // Any remaining split children must also be genuinely resolved.
 while(r.enemies.length||r.pendingChildren.length){killAll(r);assert(++guard<10000);}
 assert(r.wavePlan.every(w=>w.spawned===w.quota));assert.equal(enemyProgress(r).remaining,0);
 r.director(.016);assert.equal(r.result,'win');assert.equal(enemyProgress(r).fraction,1);
 console.log('Stage',stage,'planned quota',quota(r),'actual kills',r.kills,'all pending drained');
}
{
 const r=new Run(1);r.wave=3;r.timeLeft=0;
 const cap=enemyLimit(3,r.region,false);
 for(let i=0;i<cap;i++)r.spawnEnemy(r.roster[0],(i%12)-6,5+Math.floor(i/12));
 r.director(.016);const backlog=enemyProgress(r).pending;
 for(let i=0;i<10;i++){r.spawn=0;r.director(1);assert.equal(enemyProgress(r).pending,backlog);assert.equal(r.enemies.length,cap);}
 r.enemies[0].hp=0;r.reap();r.spawn=0;r.director(.016);assert.equal(r.enemies.length,cap);assert.equal(enemyProgress(r).pending,backlog-1);
 assert.equal(r.result,null);assert(enemyProgress(r).fraction<1);
}
{
 const r=new Run(1);const cap=enemyLimit(1,r.region,false);
 const split=creatures.findIndex(e=>e.role==='split');
 const parent=r.spawnEnemy(split,0,2);
 for(let i=1;i<cap;i++)r.spawnEnemy(r.roster[0],(i%10)-5,4+Math.floor(i/10));
 assert.equal(r.enemies.length,cap);
 const before=enemyProgress(r);parent.hp=0;r.reap();
 assert.equal(r.pendingChildren.length,1);assert.equal(r.enemies.length,cap);assert.equal(enemyProgress(r).total,before.total+2);
 const child=r.enemies.find(e=>e.baby);child.hp=0;r.reap();assert.equal(r.pendingChildren.length,0);
 assert.equal(r.enemies.filter(e=>e.baby).length,1);
 // An exploded self-destructing foe counts as resolved exactly once.
 const bomb=r.enemies.find(e=>!e.baby);bomb.exploded=true;bomb.hp=0;const k=r.kills;r.reap();assert.equal(r.kills,k+1);r.reap();assert.equal(r.kills,k+1);
 expire(r);r.director(100);assert.equal(r.result,null);assert(enemyProgress(r).remaining>0);assert(enemyProgress(r).fraction<1);
 // Even a direct finish call cannot accidentally declare victory.
 r.finish('win');assert.equal(r.result,null);
}
{
 const events=[];const r=new Run(5,{},0,(type,x,z,v)=>events.push(type));
 const a=r.spawnEnemy(r.roster[0],0,4),b=r.spawnEnemy(r.roster[1],2,4);
 r.wave=3;r.timeLeft=0;r.director(.016);
 assert(r.boss&&r.bossStarted);assert.equal(r.enemies.length,1);assert.equal(events.filter(x=>x==='purge').length,2);assert.equal(r.kills,0);assert.equal(enemyProgress(r).fraction,1);
 r.bossIntro=0;r.boss.move='roar';r.boss.aim=0;r.release(r.boss);
 const adds=r.enemies.filter(e=>!e.boss);assert(adds.length===2);for(const e of adds)e.hp=e.maxHp=100000;
 r.boss.hp=0;r.reap();assert(r.bossDefeated&&r.clearing);assert.equal(r.enemies.length,2);assert.equal(r.result,null);assert(r.defeatDelay>1);
 for(let i=0;i<120;i++){r.player.invul=2;r.step(1/60);}
 assert.equal(r.defeatDelay,0);assert.equal(r.defeatedBoss,null);assert.equal(r.result,null);assert.equal(r.enemies.length,2);assert.equal(r.boss,null);
 // One survivor continues to block a win after the boss animation.
 adds[0].hp=0;r.reap();r.director(100);assert.equal(r.result,null);assert.equal(r.enemies.length,1);
 adds[1].hp=0;r.reap();r.director(.016);assert.equal(r.result,'win');
}
{
 const r=new Run(5);r.wave=3;r.timeLeft=0;r.director(.016);assert(r.boss);r.bossIntro=0;
 const add=r.spawnEnemy(r.roster[0],0,6);r.player.hp=0;r.boss.hp=0;r.reap();
 assert(r.bossDefeated&&r.clearing);r.finish('lose');r.revive();assert.equal(r.result,null);
 r.director(2);assert(!r.boss);assert.equal(r.result,null);add.hp=0;r.reap();r.director(.016);assert.equal(r.result,'win');
}
console.log('Finite quotas, cap-safe pending split queue, no early victory, visible captain purge, real summoned adds cleanup and simultaneous defeat/revive passed.');
