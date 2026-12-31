import assert from 'node:assert/strict';
import {SETS,SLOTS,RARITIES,rollRarity,hydrateEquipment,gearBonuses,itemStats,awardMilestone,openChest,resolveChest,rerollChest,refreshDaily,dailyAdReward,equipItem,unequipItem,compareItem,findDuplicate,forgeItem,salvageItem,forgeCost,CHEST_PRICE,CHEST_PITY} from '../www/js/equipment.js';
import {Run} from '../www/js/combat.js';
assert.equal(SETS.length,16);assert.equal(SLOTS.length,6);assert.deepEqual(RARITIES.map(r=>r.weight),[25,15,6,3,1]);
const bins=[0,0,0,0,0];for(let i=0;i<10000;i++)bins[rollRarity(()=>((i+.5)/10000))]++;assert.deepEqual(bins,[5000,3000,1200,600,200]);
const day='2026-12-30',save=hydrateEquipment({coins:10000,cleared:20,stats:{damage:7,hp:4}},day);assert.deepEqual(save.stats,{damage:7,hp:4});
const tokens=save.equipment.tokens;assert(tokens>=6);assert.equal(awardMilestone(save,20),0);assert.equal(awardMilestone(save,25),1);assert.equal(awardMilestone(save,25),0);
const fresh=hydrateEquipment(JSON.parse(JSON.stringify(save)),day);assert.equal(fresh.equipment.tokens,tokens+1);assert.deepEqual(fresh.stats,save.stats);
let p=openChest(save,'gold',day);assert(p&&p.candidates.length===3);assert.equal(save.coins,10000-CHEST_PRICE);assert.equal(openChest(save,'gold',day),null);
const pendingCopy=hydrateEquipment(JSON.parse(JSON.stringify(save)),day);assert.deepEqual(pendingCopy.equipment.pending,p);
assert.equal(resolveChest(save,p.id,'all',false),null);assert.equal(rerollChest(save,p.id,false),false);assert(rerollChest(save,p.id,true));assert(!rerollChest(save,p.id,true));
const items=resolveChest(save,p.id,'all',true);assert.equal(items.length,3);assert.equal(resolveChest(save,p.id,'all',true),null);assert.equal(save.equipment.inventory.length,3);
const first=items[0];assert(equipItem(save,first.uid));assert(!salvageItem(save,first.uid));assert(compareItem(save,first.uid));assert(unequipItem(save,first.slot));assert(salvageItem(save,first.uid));
p=openChest(save,'dailyFree',day);assert(p);assert(resolveChest(save,p.id,0));assert.equal(openChest(save,'dailyFree',day),null);
assert(!dailyAdReward(save,false,day,0));assert(dailyAdReward(save,true,day,0));assert(!dailyAdReward(save,true,day,0));assert(dailyAdReward(save,true,day,1));assert(dailyAdReward(save,true,day,2));assert.equal(save.equipment.rewardTokens,1);assert(dailyAdReward(save,true,day,3));assert(dailyAdReward(save,true,day,4));assert(dailyAdReward(save,true,day,5));assert.equal(save.equipment.rewardTokens,2);
refreshDaily(save,'2026-12-31');assert.equal(save.equipment.daily.ads,6);assert.equal(save.equipment.rewardTokens,2);assert(!refreshDaily(save,day));
p=openChest(save,'dailyReward','2026-12-31');assert(p);assert(resolveChest(save,p.id,0));assert.equal(save.equipment.rewardTokens,1);
save.equipment.pity=CHEST_PITY;p=openChest(save,'token','2026-12-31',()=>.01);assert(p.candidates[0].tier>=2);assert.equal(new Set(p.candidates.map(x=>x.set+':'+x.slot+':'+x.tier)).size,3);resolveChest(save,p.id,0);assert.equal(save.equipment.pity,0);
for(const set of SETS){
 const e=hydrateEquipment({coins:0},day);
 for(let i=0;i<6;i++){const sl=SLOTS[i];e.equipment.inventory.push({uid:'e'+(i+1),set:set.id,slot:sl.id,tier:0,rank:1});}
 for(let i=0;i<3;i++)equipItem(e,'e'+(i+1));
 const b=gearBonuses(e);assert.equal(b.setBonuses[set.id],3);
 for(let i=3;i<6;i++)equipItem(e,'e'+(i+1));const c=gearBonuses(e);assert.equal(c.setBonuses[set.id],6);
 for(const k of Object.keys(set.bonus))assert(c[k]>=b[k]);
 for(const sl of SLOTS)assert(Object.values(itemStats({set:set.id,slot:sl.id,tier:4,rank:5})).every(Number.isFinite));
 const r=new Run(1,{},0,()=>{},'sailor',{},c);assert(r.player.hp>0&&Number.isFinite(r.damage()));
}
const mixed=hydrateEquipment({coins:0},day);
SLOTS.forEach((s,i)=>mixed.equipment.inventory.push({uid:'e'+i,set:i<3?'vampire':'guardian',slot:s.id,tier:1,rank:1}));
for(let i=0;i<6;i++)equipItem(mixed,'e'+i);
assert.deepEqual(gearBonuses(mixed).setBonuses,{vampire:3,guardian:3});
mixed.equipment.inventory.push({uid:'dup',set:'vampire',slot:SLOTS[0].id,tier:1,rank:1});assert(findDuplicate(mixed,'e0'));assert(forgeItem(mixed,'e0',true));assert.equal(mixed.equipment.inventory.find(i=>i.uid==='e0').rank,2);assert(!findDuplicate(mixed,'e0'));
mixed.equipment.essence=100;assert(forgeItem(mixed,'e0',false));assert.equal(mixed.equipment.inventory.find(i=>i.uid==='e0').rank,3);
const saved=hydrateEquipment(JSON.parse(JSON.stringify(mixed)),day);assert.deepEqual(saved.equipment.equipped,mixed.equipment.equipped);assert.deepEqual(gearBonuses(saved),gearBonuses(mixed));
console.log('96 talismans, 16 real 3/6 bonuses, mixed 3+3, exact rarity rates, daily/milestone, chest atomicity/reroll/claim-all, forge and lossless saves passed.');
