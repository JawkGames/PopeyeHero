import assert from 'node:assert/strict';
import {hydrateActive,migrateSkillLayout,SKILL_REGION_SCALE,slotCapacity,equipSkill,applySlotReward,activeSetup,ACTIVE_SKILLS,resizeSkillSlot,moveSkillSlot,skillGroup} from '../www/js/active-skills.js';
import {RewardGate,REWARD_GAP_MS} from '../www/js/reward-policy.js';
const ids=ACTIVE_SKILLS.slice(0,7).map(x=>x.id),levels=Object.fromEntries(ids.map(x=>[x,3]));
const base=hydrateActive({cleared:0,activeLevels:levels,activeSlots:ids.map((id,i)=>({id,x:.35+i*.04,y:.6,size:1.1}))});
assert.equal(base.activeSlots.length,1);assert.equal(base.pendingActiveSlots.length,6);assert.equal(base.activeLevels[ids[5]],3);
assert.equal(slotCapacity(base),1);assert.equal(equipSkill(base,ids[1]),false);assert(equipSkill(base,ids[1],ids[0]));assert.equal(base.pendingActiveSlots.length,6);assert.equal(base.activeSlots[0].size,1.1);
for(const [cleared,count] of [[0,1],[4,1],[5,2],[9,2],[10,3],[15,4],[19,4],[20,5],[24,5],[25,6],[150,6],[151,6]])assert.equal(slotCapacity({...base,cleared}),count);
assert.equal(slotCapacity(base,true),7);
assert(!applySlotReward(base,false,0));assert(applySlotReward(base,true,0));assert(!applySlotReward(base,true,0));assert.equal(base.slotAdProgress,1);assert.equal(slotCapacity(base),1);
assert(applySlotReward(base,true,1));assert(applySlotReward(base,true,2));assert(!applySlotReward(base,true,3));assert.equal(slotCapacity(base),2);
const reload=hydrateActive(JSON.parse(JSON.stringify(base)));assert.equal(reload.slotAdProgress,3);assert.equal(reload.pendingActiveSlots.length,6);assert(equipSkill(reload,ids[0]));assert.equal(activeSetup(reload).slots.length,2);
for(let j=0;j<20;j++)resizeSkillSlot(reload.activeSlots,ids[0],.1);assert.equal(reload.activeSlots.find(x=>x.id===ids[0]).size,2);const target=reload.activeSlots.find(x=>x.id===ids[1]);assert.equal(moveSkillSlot(reload.activeSlots,ids[0],target.x,target.y).link,ids[1]);assert.equal(skillGroup(reload.activeSlots,ids[0]).length,2);
let now=10_000;const data=new Map(),store={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
let g=new RewardGate(store,()=>now);let token=g.begin();assert(token);assert.equal(g.begin(),null);assert(!g.finish(token,{shown:false,rewarded:false}));assert.equal(g.seconds(),0);
token=g.begin();assert(!g.finish(token,{shown:true,rewarded:false}));assert.equal(g.seconds(),90);assert.equal(g.begin(),null);assert(!g.finish(token,{shown:true,rewarded:true}));
g=new RewardGate(store,()=>now);assert.equal(g.seconds(),90);now+=REWARD_GAP_MS-1;assert.equal(g.begin(),null);now++;token=g.begin();assert(g.finish(token,{shown:true,rewarded:true}));assert(!g.finish(token,{shown:true,rewarded:true}));now+=REWARD_GAP_MS;assert(g.begin());
console.log('1–7 permanent slots, lossless old migration, selected replacement, 3 counted opt-in ads, saved progress, 90s cooldown and duplicate/cancel prevention passed.');

// Upgrade preserves actual old screen centers when both anchored dimensions grow.
const legacy={activeSlots:[{id:'dash',x:.15,y:.85,size:1,link:'roll'},{id:'roll',x:.29,y:.85,size:1,link:'dash'}],pendingActiveSlots:[{id:'shield',x:.66,y:.20,size:2}]};
const old=JSON.parse(JSON.stringify(legacy));assert(migrateSkillLayout(legacy));assert(!migrateSkillLayout(legacy));
for(const k of ['activeSlots','pendingActiveSlots'])for(let i=0;i<legacy[k].length;i++){const a=legacy[k][i],b=old[k][i];assert(Math.abs((1-a.x)*SKILL_REGION_SCALE-(1-b.x))<1e-8);assert(Math.abs((1-a.y)*SKILL_REGION_SCALE-(1-b.y))<1e-8);assert.equal(a.size,b.size);assert.equal(a.link,b.link);}
console.log('3.0625× anchored expansion preserves previous absolute centers, sizes and linked/pending slots exactly once.');
