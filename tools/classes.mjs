import { BOSS_BALANCE } from '../www/js/bosses.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {classes,classById,hydrateClasses,unlockClass,finishReward} from '../www/js/classes.js';
import {Run,rollTier,upgrades,weapons,GEM_XP_MULTIPLIER,bossForStage} from '../www/js/combat.js';
assert.equal(classes.length,15);assert.equal(new Set(classes.slice(1).map(c=>c.weapon)).size,10);
const save=hydrateClasses({coins:5000,outfit:4,classId:'inferno'});
assert.equal(save.classId,'sailor');assert.equal(save.outfit,4);
assert(!unlockClass(save,'inferno'));assert.equal(save.coins,5000);
assert(unlockClass(save,'guard'));assert.equal(save.coins,800);assert(!unlockClass(save,'guard'));
assert(!finishReward(save,'diver',false));assert.equal(save.classAdProgress,0);
for(let i=0;i<4;i++){assert(finishReward(save,'diver',true));assert(!save.classOwned.includes('diver'));}
assert(finishReward(save,'diver',true));assert(save.classOwned.includes('diver'));
assert(!finishReward(save,'diver',true));assert.equal(hydrateClasses(JSON.parse(JSON.stringify(save))).classAdProgress,5);
for(const c of classes){
  const run=new Run(1,{},0,()=>{},c.id);
  assert.equal(run.weapon,c.weapon??0);
  for(const [k,v] of Object.entries(c.starter||{}))assert.equal(run.ranks[k],v);
  const e=run.spawnEnemy(run.roster[0],0,5);run.fireVolley(e);
  if(c.id==='guard')assert.equal(run.shots.length,5);
  if(c.id==='storm')assert(run.shots.every(s=>s.element==='stormshot'));
  if(c.id==='frost')assert(run.shots.every(s=>s.element==='frostbite'));
  if(c.id==='inferno')assert(run.shots.every(s=>s.element==='firebrand'));
  if(c.id==='storm'){run.ranks.frostbite=1;run.shots=[];run.fireVolley(e);assert(run.shots.every(s=>s.elements.includes('stormshot')&&s.elements.includes('frostbite')&&s.elementMask===6));}
  assert(fs.existsSync('www/art/class-'+c.id+'.webp'));
}
assert.equal(GEM_XP_MULTIPLIER,1);
const run=new Run(1);
run.drops.push({kind:'gem',x:0,z:0,value:1,age:0,pull:true});run.collect(1/60);assert.equal(run.xp,1);
run.drops.push({kind:'gem',x:0,z:0,value:3,age:0,pull:true});run.collect(1/60);assert.equal(run.xp,4);
for(let stage=1;stage<=450;stage++){
 const x=new Run(stage);
 if(stage%5!==0){assert.equal(bossForStage(stage),null);continue;}
 const boss=x.spawnEnemy(bossForStage(stage),0,5,true);
 assert.equal(boss.maxHp,Math.round(11.2*BOSS_BALANCE.health*Math.round((660+x.local*50)*x.difficulty)));
}
const bins=[0,0,0,0];for(let i=0;i<10000;i++)bins[rollTier((i+.5)/10000)]++;
assert.deepEqual(bins,[6000,2800,1000,200]);
let firstDual=0,dual=0,seed=12345;const random=Math.random;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
for(let i=0;i<10000;i++){
 const r=new Run(1);r.xp=r.nextXp;r.draft();if(r.offers?.some(c=>c.id==='dual'))firstDual++;
 r.level=3;r.xp=r.nextXp;r.offers=null;r.draft();if(r.offers?.some(c=>c.id==='dual'))dual++;
}
Math.random=random;assert.equal(firstDual,0);assert(dual>0&&dual<400);
console.log('15 models/classes, costs, five rewards, no duplicate charge, class-specific weapons, intrinsic effects, XP 1, 90 captain HP values, tier roll 60/28/10/2; dual offers',dual/100+'%');
{
 const r=new Run(1);
 for(let i=0;i<6;i++)r.spawnGroup();
 const shooters=r.enemies.filter(e=>e.role==='shoot');
 assert(shooters.length>0&&shooters.length<r.enemies.length);
 const spitter=r.spawnEnemy(2,0,7);spitter.cd=0;
 r.advanceEnemies(.016);
 assert.equal(spitter.move,'shot');assert.equal(spitter.wind,0);
 assert(r.shots.some(s=>s.enemy&&s.kind==='enemySpit'));
 const burst=r.spawnEnemy(9,6,0);burst.aim=-Math.PI/2;burst.move='shot';
 r.shots=[];r.release(burst);
 assert.equal(r.shots.length,2);assert(r.shots.every(s=>s.enemy&&s.kind==='enemyBolt'&&s.x<burst.x));
}
console.log('Opening wave ranged enemies, mouth spitter, and ranged burst passed.');
{
 const {ELEMENTS,fusionElements}=await import('../www/js/elements.js');
 for(let mask=1;mask<16;mask++){
  const r=new Run(1),target=r.spawnEnemy(r.roster[0],0,4),next=r.spawnEnemy(r.roster[0],1,4);
  target.hp=target.maxHp=next.hp=next.maxHp=1e5;
  for(const k of fusionElements(mask))r.ranks[k]=1;
  r.fireVolley(target);
  const s=r.shots[0];assert.equal(s.elementMask,mask);assert.equal(s.elements.length,fusionElements(mask).length);
  r.applyShotEffects(target,s);
  assert.equal(!!target.fire,Boolean(mask&1));assert.equal(!!target.frozen,Boolean(mask&2));
  assert.equal(next.hp<1e5,Boolean(mask&4));assert.equal(!!target.poison,Boolean(mask&8));
 }
 console.log('All 15 element masks apply their complete effect combinations.');
}
