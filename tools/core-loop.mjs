import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {Run,enemyProgress,plannedWaveQuota} from '../www/js/combat.js';
import {createMomentum,registerDefeat,chainCount,pacedFraction,joystickVector} from '../www/js/momentum.js';
import {captureRun,restoreRun} from '../www/js/checkpoint.js';
import {hydrateClasses,classes,classProgress,finishReward,unlockClass} from '../www/js/classes.js';
import {SLOTS,SLOT_MIGRATION,SETS,gearBonuses,hydrateEquipment,itemStats,openChest,resolveChest} from '../www/js/equipment.js';
// Acceleration is monotone and exactly bounded; all quotas still settle.
for(let w=1;w<=3;w++){let p=0;for(let i=0;i<=10000;i++){const v=pacedFraction(i/10000,w);assert(v>=p-1e-7&&v>=0&&v<=1);p=v;}assert.equal(p,1);}
const total=800,m=createMomentum(total);
let gold=0;for(let i=1;i<=total;i++){const v=registerDefeat(m,i*.3,i);gold+=v.gold;}
assert.equal(m.rewards,4);assert.equal(gold,43);assert.equal(m.bonus,43);assert.equal(m.best,800);assert.equal(chainCount(m,1000),0);assert.equal(registerDefeat(m,1000,total+1).streak,1);
for(let i=0;i<8;i++){const a=i*Math.PI/4,[x,y]=joystickVector(40*Math.cos(a),40*Math.sin(a));assert(Math.abs(Math.hypot(x,y)-1)<1e-9);}
assert.deepEqual(joystickVector(0,2),[0,0]);assert(joystickVector(18,0)[0]>.5);assert.equal(joystickVector(100,0)[0],1);
const events=[],r=new Run(1,{},0,(...x)=>events.push(x));
assert.equal(r.nextXp,9);r.xp=r.nextXp;r.draft();assert.equal(r.nextXp,24);r.choose(0);
for(let i=0;i<15;i++){const e=r.spawnEnemy(r.roster[0],0,5);e.hp=0;r.reap();r.time+=.3;}
assert(r.momentum.rewards>=1);assert(events.some(e=>e[0]==='killChain'));assert(events.some(e=>e[0]==='objective'));const cp=captureRun(r);const loaded=restoreRun(cp);
assert.deepEqual(loaded.momentum,r.momentum);assert.equal(loaded.gold,r.gold);
delete cp.state.momentum;const legacy=restoreRun(cp);assert.equal(legacy.momentum.rewards,r.momentum.rewards);assert.equal(legacy.momentum.bonus,0);
const oldSlots=Object.keys(SLOT_MIGRATION);
const old={coins:100,cleared:10,equipment:{version:2,inventory:oldSlots.map((slot,i)=>({uid:'e'+(i+1),slot,set:'vampire',tier:2,rank:3})),equipped:Object.fromEntries(oldSlots.map((s,i)=>[s,'e'+(i+1)])),discovered:{'tank:leftarm':true},pending:{id:'p1',origin:'gold',rerolls:1,candidates:oldSlots.slice(0,3).map(slot=>({set:'tank',slot,tier:2}))},essence:42,tokens:8,daily:{day:'2026-12-31',ads:4}}};
const newSave=hydrateEquipment(JSON.parse(JSON.stringify(old)),'2026-12-31');assert.equal(newSave.equipment.inventory.length,6);assert.equal(newSave.equipment.essence,42);assert.equal(newSave.equipment.tokens,8);assert.equal(newSave.equipment.pending.rerolls,1);assert.deepEqual(newSave.equipment.inventory.map(x=>x.uid),old.equipment.inventory.map(x=>x.uid));assert.deepEqual(newSave.equipment.inventory.map(x=>x.slot),Object.values(SLOT_MIGRATION));assert.equal(gearBonuses(newSave).setBonuses.vampire,6);assert(newSave.equipment.discovered['tank:bracelet']);assert(newSave.equipment.pending.candidates.every(c=>SLOTS.some(s=>s.id===c.slot)));
const b=gearBonuses(newSave);assert.deepEqual(gearBonuses(hydrateEquipment(JSON.parse(JSON.stringify(newSave)),'2026-12-31')),b);
const claimed=resolveChest(newSave,'p1',0);assert.equal(claimed.length,1);assert.equal(newSave.equipment.inventory.length,7);
const profile=hydrateClasses({classOwned:['sailor','diver'],classId:'diver',classAdProgress:5,coins:1e6,gems:1e6});assert.equal(classes.length,30);
for(const c of classes.slice(15)){
 if(c.mode==='paid'){assert(!unlockClass(profile,c.id));assert(!finishReward(profile,c.id,true));continue;}
 if(['gold','gems'].includes(c.mode)){assert(unlockClass(profile,c.id));}
 else{assert(!finishReward(profile,c.id,false));assert.equal(classProgress(profile,c.id),0);for(let j=0;j<c.price;j++){assert(finishReward(profile,c.id,true));assert.equal(classProgress(profile,c.id),j+1);}assert(profile.classOwned.includes(c.id));assert(!finishReward(profile,c.id,true));}
}
assert.equal(classProgress(profile,'diver'),5);const restored=hydrateClasses(JSON.parse(JSON.stringify(profile)));assert.deepEqual(restored.classAds,profile.classAds);assert.equal(restored.classOwned.length,2+classes.slice(15).filter(c=>c.mode!=='paid').length);
const imageKeys=[];
for(const set of SETS)for(const slot of SLOTS){const file=fs.readFileSync(new URL('../www/art/equip-'+set.id+'-'+slot.id+'.webp',import.meta.url));assert(file.length>3000);imageKeys.push(createHash('sha256').update(file).digest('hex'));}
assert.equal(new Set(imageKeys).size,96);
console.log('Wave-density monotonic 30,003 checks, combo/milestone accounting, early XP, eight controls, old six-slot inventory and outstanding chest migration, all 15 unlocks and independent ad progress passed.');
