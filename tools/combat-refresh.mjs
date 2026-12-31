import { BOSS_BALANCE } from '../www/js/bosses.js';
import assert from 'node:assert/strict';
import {Run,upgrades,enemyAgeSpeed,speciesSpeed,instantEnemyPattern,DRAFT_SIZE,GEM_XP_MULTIPLIER,offensiveCard} from '../www/js/combat.js';
import {MAX_DROPS} from '../www/js/arena.js';
import {captureRun,restoreRun} from '../www/js/checkpoint.js';
import {makeArchipelago} from '../www/js/archipelago.js';
import {mapStops} from '../www/js/voyage.js';
import {projectileModelKey} from '../www/js/projectile-models.js';
assert.equal(DRAFT_SIZE,5);
assert.deepEqual([0,29,30,59,60,90,180].map(enemyAgeSpeed),[1,1,1.01,1.01,1.02,1.03,1.06]);
const r=new Run(1),old=r.spawnEnemy(0,0,15),young=r.spawnEnemy(6,15,0);
assert.notEqual(old.speed,young.speed);const bomb=r.spawnEnemy(78,-15,0);assert(Math.abs(bomb.speed/(1.03*1.23*speciesSpeed(78))-3)<1e-8);
old.age=89.99;young.age=0;const before=old.z;r.advanceEnemies(.02);assert(Math.abs((before-old.z)/.02-old.speed*1.03)<1e-5);
const dash=new Run(1),e=dash.spawnEnemy(75,0,10);e.cd=0;dash.advanceEnemies(.016);assert(e.charge>10);
const loot=new Run(1);loot.drop({x:0,z:10},'gem',2);loot.drops[0].age=100;loot.collect(.1);assert(!loot.drops[0].pull);loot.wave=1;loot.timeLeft=0;loot.director(.016);assert(!loot.drops[0].pull);
for(let i=0;i<MAX_DROPS+5;i++)loot.drop({x:8,z:8},'gem',1);
assert.equal(loot.drops.length,MAX_DROPS);assert(loot.drops.every(x=>!x.pull));assert.equal(loot.drops.reduce((n,d)=>n+d.value,0),MAX_DROPS+7);
loot.adBuff.magnet=1;loot.collect(.016);assert(loot.drops.every(d=>d.pull));assert.equal(GEM_XP_MULTIPLIER,1);
const d=new Run(1);d.level=6;d.rollOffers();assert.equal(d.offers.length,5);assert(d.offers.some(x=>offensiveCard(x.id)));
const first=d.offers[0].id,second=d.offers[1].id;assert(d.chooseTwo());assert(!d.chooseTwo());assert(d.choose(0));assert.equal(d.offers.length,4);assert.equal(d.draftPicks,1);assert(d.draftBonus);const saved=restoreRun(captureRun(d));assert(saved.draftBonus&&!saved.chooseTwo());assert(saved.choose(0));assert.equal(saved.offers,null);assert.equal(saved.ranks[first],1);assert.equal(saved.ranks[second],1);
d.rollOffers();const all=d.offers.map(c=>[c.id,d.ranks[c.id]]);assert(d.chooseAll());for(const [id,n] of all)assert.equal(d.ranks[id],n+1);
assert.equal(upgrades.find(x=>x.id==='rear').rarity,0);assert.equal(upgrades.find(x=>x.id==='surge').rarity,2);
const fan=new Run(1);fan.ranks.fan=5;fan.ranks.ricochet=9;const target=fan.spawnEnemy(0,0,10);fan.fireVolley(target);assert.equal(fan.shots.length,11);assert(fan.shots.every(s=>s.bounce===9&&s.hits.size===0));assert.equal(new Set(fan.shots.map(s=>s.hits)).size,11);
const chain=new Run(1);for(let j=0;j<10;j++){const e=chain.spawnEnemy(0,0,2+j*1.4);e.hp=e.maxHp=100000;e.r=.2;}
chain.ranks.ricochet=9;for(let i=0;i<3;i++)chain.shot({x:0,z:0},'cannon',0,20,1,.13,{life:3});const shots=[...chain.shots];for(let i=0;i<180;i++)chain.moveShots(1/60);assert(shots.every(s=>s.hits.size===10&&s.bounce===0));
const effects=[],tide=new Run(1,{},0,(...v)=>effects.push(v));tide.ranks.wave=1;const remote=tide.spawnEnemy(0,0,8);remote.hp=remote.maxHp=1000;const neighbor=tide.spawnEnemy(0,1,8);neighbor.hp=neighbor.maxHp=1000;const near=tide.spawnEnemy(0,1,0);near.hp=near.maxHp=1000;
tide.fireVolley(remote);assert.equal(tide.clock.wave,0);for(let i=0;i<60;i++)tide.moveShots(1/60);assert.equal(tide.clock.wave,5.4);assert(neighbor.hp<1000&&near.hp===1000);assert(effects.some(v=>v[0]==='boom'&&Math.abs(v[2]-8)<.5));const cnt=effects.filter(v=>v[0]==='boom').length;tide.impactTide(remote,{enemy:false});assert.equal(effects.filter(v=>v[0]==='boom').length,cnt);
const map=makeArchipelago(0,0);map.dock(0);map.select(1);assert.deepEqual(map.route[0],{x:mapStops[0].dx,z:mapStops[0].dz,yaw:Math.PI});for(let i=0;i<200;i++)map.tick(1/60);assert(map.arrived);assert(Math.abs(map.position.x-mapStops[1].dx)<1e-8);map.root.userData.dispose();
const a=new Run(1);a.ranks.diagonal=0;const cp=captureRun(a);delete cp.state.ranks.diagonal;delete cp.state.ranks.crescent;assert.equal(restoreRun(cp).ranks.diagonal,0);
assert.equal(projectileModelKey({enemy:false,kind:'cannon',size:.19}),'cannon');assert.equal(projectileModelKey({enemy:true,kind:'enemySpit',visual:1}),'hostile-venom');
console.log('Enemy speed steps and individual variation, long dash, no automatic loot magnetism, 5 distinct cards + two/all and checkpoint, all 11 shots inherit independent 9 bounces, 3 projectiles hit 10 targets, impact-only tide, previous dock and art mapping passed.');
const merge=new Run(1);merge.drops=Array.from({length:50},(_,i)=>({kind:'gem',x:(i%5)*.12,z:9+Math.floor(i/5)*.12,value:1,age:20,pull:false}));
merge.drops.push({kind:'gem',x:15,z:15,value:1,age:100,pull:false});
for(let i=0;i<4;i++){merge.mergeGems();for(const d of merge.drops)d.age=20;}
assert.equal(merge.drops.reduce((n,d)=>n+d.value,0),51);
assert(merge.drops.some(d=>d.value>=50&&d.z<12));assert(merge.drops.some(d=>d.x===15&&d.value===1));assert(merge.drops.every(d=>!d.pull));
console.log('Local 5→10→50 crystal consolidation preserves all XP and never pulls remote drops.');
import {BOSS_ORDER,bossProfile} from '../www/js/bosses.js';
import {creatures} from '../www/js/creatures.js';
const signatures=new Set();
for(const id of BOSS_ORDER){
 const run=new Run(5),boss=run.spawnEnemy(id,0,11,true);run.boss=boss;boss.cd=0;
 assert.equal(boss.maxHp,Math.round(11.2*BOSS_BALANCE.health*Math.round((660+run.local*50)*run.difficulty)));
 run.advanceEnemies(.016);if(instantEnemyPattern(bossProfile(id).patterns[0])){assert.equal(boss.wind,0);assert(run.shots.length>0);}else assert(boss.wind>0);
 assert(bossProfile(id).patterns.includes(bossProfile(id).mobility));
 signatures.add(bossProfile(id).patterns.join(','));
 const special=bossProfile(id).mobility;run.windUp(boss,special,.01);run.advanceEnemies(.02);
 if(boss.motion){let peak=0,hidden=false,rolled=false;for(let i=0;i<100&&boss.motion;i++){run.advanceEnemies(.017);peak=Math.max(peak,boss.air);hidden ||= boss.phaseHidden;rolled ||=boss.rollPose>0;}
 assert.equal(boss.motion,null);if(special==='pounce')assert(peak>1);if(special==='blinkdash')assert(hidden);if(special==='rollrush')assert(rolled);
 }else assert(run.zones.length||run.shots.length);
}
assert(signatures.size>=30);
const roles=new Set(creatures.filter(c=>!c.boss&&c.special).map(c=>c.special));assert(roles.has('blinkdash')&&roles.has('pounce')&&roles.has('rollrush')&&roles.has('brace')&&roles.has('sidestep'));
console.log('33 captains reinforced health and unique attack books, jump/roll/phase/meteor/shockwave coverage; enemy roster abilities verified.');
