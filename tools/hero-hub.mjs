import assert from 'node:assert/strict';
import {Run,upgrades,legendaryOfferChance} from '../www/js/combat.js';
import {creatures,creaturePalette} from '../www/js/creatures.js';
import {ENEMY_PROJECTILES,enemyProjectileTheme} from '../www/js/enemy-projectiles.js';
import {buildProjectileGeometry,projectileModelKey,makeProjectileModels} from '../www/js/projectile-models.js';
import {CATALOG_ODDS} from '../www/js/passive-catalog.js';
import {ACTIVE_SKILLS,skillGold} from '../www/js/active-skills.js';
import {captureRun,restoreRun} from '../www/js/checkpoint.js';
import {dailyAdReward,hydrateEquipment,refreshDaily} from '../www/js/equipment.js';
import * as T from '../www/lib/three.module.js';
const expected={ricochet:3,seek:3,burstfire:3,double:3,cross:2,surge:2,firebrand:1,frostbite:1,siphon:1,stormshot:1,venom:1,blast:1,ember:1,rear:0};
for(const [id,tier] of Object.entries(expected))assert.equal(upgrades.find(u=>u.id===id).rarity,tier,id);
const passive=upgrades.filter(u=>!u.activeId);assert.equal(passive.length,Object.keys(CATALOG_ODDS).length);
for(const card of passive){assert(CATALOG_ODDS[card.id]>0,card.id);if(card.rarity===3)assert.equal(CATALOG_ODDS[card.id],legendaryOfferChance(0)*100);}
const prices=[480,600,960,560,1040,760,1300,840,660,920,680,1000,1040,820,780,900,720,640,540,1200,820,1060,960,1240,1000,1320];
ACTIVE_SKILLS.forEach((s,i)=>{for(let rank=0;rank<5;rank++)assert.equal(skillGold(s.id,rank),prices[i]*2**rank);});
for(const max of [75,100,155,278,600]){
 const r=new Run(1);r.player.maxHp=max;r.player.hp=max*.5;const p=r.player;
 r.drop(p,'heart',13);delete r.drops[0].heartCount;for(let j=0;j<3;j++)r.collect(.1);assert(Math.abs(p.hp-max*.6)<1e-7); // legacy heart also heals current max HP
 r.player.hp=max*.96;r.drop(p,'heart',.1);for(let j=0;j<3;j++)r.collect(.1);assert.equal(p.hp,max);
}
let n=0;const keys=new Set();
for(let i=0;i<creatures.length;i++){
 const c=creatures[i];if(c.role!=='shoot'&&!c.boss)continue;
 assert(Object.hasOwn(ENEMY_PROJECTILES,i),'source profile '+c.name);
 const r=new Run(c.boss?155:1),e=r.spawnEnemy(i,0,5,c.boss);
 e.aim=Math.PI;e.move=c.boss?'wheel':'shot';r.release(e);
 assert(r.shots.length>0,c.name);
 for(const shot of r.shots){assert.equal(shot.sourceSpecies,i);assert.equal(shot.sourceCycle,e.cycle||0);const key=projectileModelKey(shot);assert(key.startsWith('species-'+i+'-'));keys.add(key);n++;}
}
const batch=makeProjectileModels(new T.Group());
for(const i of Object.keys(ENEMY_PROJECTILES))for(let cycle=0;cycle<6;cycle++){
 const t=enemyProjectileTheme(+i,cycle);if(cycle===0)assert([t.body,t.accent,t.light].every(c=>creaturePalette(+i).includes(c)));assert(Number.isFinite(t.body)&&Number.isFinite(t.accent)&&Number.isFinite(t.light));
 const s={enemy:true,sourceSpecies:+i,sourceCycle:cycle,kind:'enemyBolt',x:0,y:1,z:0,yaw:0,age:.1,speed:3,size:.2};
 batch.reset();assert(batch.draw(s,0));assert(batch.models.size<=64);
}
const previous=new Run(1);previous.offers=[{...upgrades.find(u=>u.id==='seek'),rarity:1,rank:2}];const restored=restoreRun(captureRun(previous));assert.equal(restored.offers[0].rarity,3);assert.equal(restored.offers[0].rank,2);
const save=hydrateEquipment({},'2026-12-31');for(let i=0;i<14;i++)assert(dailyAdReward(save,true,'2026-12-31',i));assert.equal(save.equipment.rewardTokens,4);refreshDaily(save,'2027-01-01');assert.equal(save.equipment.daily.ads,14);assert(dailyAdReward(save,true,'2027-01-01',14));assert.equal(save.equipment.rewardTokens,5);assert(!dailyAdReward(save,true,'2027-01-01',14));
console.log('50 catalog cards, 14 explicit rarity revisions, 26 × 5 prices, 10% hearts incl old checkpoints, '+keys.size+' actual species, '+n+' matching hostile shots, all 6 cycle palettes and bounded cache, repeatable rewarded chest and restored offers passed.');
