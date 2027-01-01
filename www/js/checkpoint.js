import { createMomentum } from './momentum.js';
import { Run,upgrades } from './combat.js';
import { classById } from './classes.js';
import { MAX_ENEMIES,MAX_SHOTS,MAX_DROPS } from './arena.js';

// JSON-only snapshot of the simulation, not scene meshes or audio. Relink
// projectile history/targets and the boss to the SAME enemy instances.
const VERSION=1;
const skip=new Set(['emit','character','active','boss','shots']);
const safeKey=k=>!['__proto__','prototype','constructor'].includes(k);
export function captureRun(run,outfit=0,field=null,detach=true){
 const ids=new Map(run.enemies.map((e,i)=>[e,i]));
 const ref=e=>ids.has(e)?ids.get(e):null;
 const state={};
 for(const [k,v] of Object.entries(run))if(!skip.has(k)&&safeKey(k))state[k]=v;
 state.boss=ref(run.boss);
 state.shots=run.shots.map(s=>{
   const {hits,homingTarget,bounceTarget,...rest}=s;
   return {...rest,life:s.life===Infinity?'infinity':s.life,
     hits:[...hits].map(ref).filter(i=>i!==null),homingTarget:ref(homingTarget),
     homingLost:ref(homingTarget)===null&&homingTarget?.hp<=0&&s.seekRemaining?{x:homingTarget.x,z:homingTarget.z,hp:0}:null,bounceTarget:bounceTarget?(ref(bounceTarget)??-1):null};
 });
 const active={};for(const [k,v] of Object.entries(run.active))if(k!=='run'&&safeKey(k))active[k]=v;
 // The profile writer serializes synchronously, so it avoids a duplicate
 // stringify/parse on every combat frame checkpoint. Standalone callers get
 // a detached snapshot by default; restore always clones before mutation.
 const snapshot={version:VERSION,stage:run.stage,classId:run.character.id,outfit,state,active,field};
 return detach?JSON.parse(JSON.stringify(snapshot)):snapshot;
}
export function validCheckpoint(c){
 const s=c?.state,a=c?.active;
 return c?.version===VERSION&&Number.isSafeInteger(c.stage)&&c.stage>=1&&s?.stage===c.stage&&
  classById(c.classId)?.id===c.classId&&Number.isInteger(c.outfit)&&s.player&&
  ['x','z','hp','maxHp','yaw'].every(k=>Number.isFinite(s.player[k]))&&s.player.maxHp>0&&
  Number.isFinite(s.time)&&s.time>=0&&Number.isFinite(s.level)&&s.level>=1&&
  Array.isArray(s.enemies)&&s.enemies.length<=MAX_ENEMIES&&s.enemies.every(e=>e&&Number.isFinite(e.hp)&&Number.isFinite(e.x)&&Number.isFinite(e.z))&&
  Array.isArray(s.shots)&&s.shots.length<=MAX_SHOTS&&s.shots.every(q=>q&&Array.isArray(q.hits)&&(Number.isFinite(q.life)||q.life==='infinity'))&&
  Array.isArray(s.drops)&&s.drops.length<=MAX_DROPS&&Array.isArray(s.wavePlan)&&s.wavePlan.length===3&&
  Array.isArray(s.pendingChildren)&&Array.isArray(a?.slots)&&a.levels&&s.ranks&&s.gear&&
  [null,'win','lose'].includes(s.result);
}
export function restoreRun(c,emit=()=>{}){
 if(!validCheckpoint(c))return null;
 const {state:s,active:a}=JSON.parse(JSON.stringify(c));
 const r=new Run(c.stage,s.stats,s.weapon,emit,c.classId,{activeSlots:a.slots,activeLevels:a.levels},s.gear);
 for(const [k,v] of Object.entries(s))if(!skip.has(k)&&safeKey(k)&&typeof r[k]!=='function')r[k]=v;
 // Preserve attack/tempo of a run started before the hero catalog rebalance.
 if(!Number.isFinite(s.baseAttack))r.baseAttack=1;if(!Number.isFinite(s.baseRate))r.baseRate=1;
 // New card ranks are merged into existing checkpoints without losing previous picks.
 if(!s.momentum||!Array.isArray(s.momentum.targets))r.momentum=createMomentum(r.wavePlan.reduce((sum,w)=>sum+w.quota,0),r.kills);
 r.ranks={...Object.fromEntries(upgrades.map(u=>[u.id,0])),...r.ranks};
 if(r.offers)r.offers=r.offers.map(o=>({...o,...upgrades.find(u=>u.id===o.id),rank:o.rank}));
 r.draftPicks=Math.max(1,Math.min(r.offers?.length||1,r.draftPicks||1));
 const ref=i=>Number.isInteger(i)?r.enemies[i]||null:null;
 r.boss=ref(s.boss);
 r.shots=s.shots.map(q=>({...q,life:q.life==='infinity'?Infinity:q.life,hits:new Set(q.hits.map(ref).filter(Boolean)),homingTarget:ref(q.homingTarget)??(q.homingLost&&Number.isFinite(q.homingLost.x)&&Number.isFinite(q.homingLost.z)?q.homingLost:null),seekRemaining:q.seekRemaining===1?1:0,bounceTarget:q.bounceTarget===-1?{hp:0}:ref(q.bounceTarget)}));
 if(r.ranks.anchor)r.addAnchor();
 for(const [k,v] of Object.entries(a))if(k!=='run'&&safeKey(k)&&typeof r.active[k]!=='function')r.active[k]=v;
 // Older snapshots had no independent arm angles.
 for(const k of ['aimLeft','aimRight'])if(!Number.isFinite(r.player[k]))r.player[k]=r.player.yaw;
 r.player.moving=false; // wait for fresh input after process restart
 return r;
}
