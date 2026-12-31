import assert from 'node:assert/strict';
import {CHESTS,chestDef,chestReady,chestProgress,chestOdds,applyAdChest,hydrateEquipment,openChest,resolveChest,rerollChest,candidates,refreshDaily,CHEST_PITY} from '../www/js/equipment.js';
import sharp from 'sharp';
const day='2026-12-31';
assert.equal(CHESTS.length,12);assert.equal(new Set(CHESTS.map(c=>c.id)).size,12);
assert.deepEqual(Object.fromEntries(['special','gold','gems','ads'].map(k=>[k,CHESTS.filter(c=>c.kind===k).length])),{special:2,gold:4,gems:3,ads:3});
for(const c of CHESTS){
 assert.equal(c.odds.reduce((a,b)=>a+b,0),100);assert.equal(chestOdds(c.id,CHEST_PITY,true).reduce((a,b)=>a+b,0),100);
 const meta=await sharp(new URL('../www/art/'+c.icon+'.webp',import.meta.url).pathname).metadata();assert.equal(meta.width,512);assert.equal(meta.height,512);assert(meta.hasAlpha,c.id);
 const {data}=await sharp(new URL('../www/art/'+c.icon+'.webp',import.meta.url).pathname).raw().toBuffer({resolveWithObject:true});let transparent=0,opaque=0;for(let j=3;j<data.length;j+=4){transparent+=data[j]===0;opaque+=data[j]===255;}assert(transparent>15000&&opaque>100000,c.id);
 // Each tier sampled exactly once, not re-rolled when a duplicate appears.
 for(const pity of [0,CHEST_PITY]){
  const bins=[0,0,0,0,0];for(let i=0;i<1000;i++){let call=0;const offers=candidates(pity,()=>call++===0?(i+.5)/1000:.1,c.id);bins[offers[0].tier]++;assert.equal(new Set(offers.map(x=>x.set+':'+x.slot+':'+x.tier)).size,3);}
  assert.deepEqual(bins,chestOdds(c.id,pity,true).map(n=>n*10),c.id+' rarity bins');
 }
}
const old=hydrateEquipment({coins:20000},day);assert.equal(old.gems,0);for(const c of CHESTS.filter(c=>c.kind==='gems')){assert(!chestReady(old,c.id));assert(!openChest(old,c.id,day));}
for(const c of CHESTS.filter(c=>c.kind==='gold'||c.kind==='gems')){
 const s=hydrateEquipment({coins:20000,gems:1000},day),k=c.kind==='gold'?'coins':'gems',before=s[k];const p=openChest(s,c.id,day,()=>.42);assert(p);assert.equal(s[k],before-c.price);assert(!openChest(s,c.id,day));assert.equal(s[k],before-c.price);
 const restored=hydrateEquipment(JSON.parse(JSON.stringify(s)),day);assert.deepEqual(restored.equipment.pending,p);assert.equal(restored[k],before-c.price);
 assert(!resolveChest(restored,p.id,'all'));assert(rerollChest(restored,p.id,true,()=>.62));assert(!rerollChest(restored,p.id,true));assert.equal(restored[k],before-c.price);
 const items=resolveChest(restored,p.id,0);assert.equal(items.length,1);assert(!resolveChest(restored,p.id,0));assert.equal(restored.equipment.inventory.length,1);
}
const s=hydrateEquipment({coins:0,gems:0},day);
for(const c of CHESTS.filter(c=>c.kind==='ads')){
 for(let i=0;i<c.ads*2;i++){assert(!applyAdChest(s,c.id,false,i));assert(applyAdChest(s,c.id,true,i));assert(!applyAdChest(s,c.id,true,i));}
 assert.equal(chestProgress(s,c.id).tokens,2);const p=openChest(s,c.id,day);assert(p&&p.origin===c.id);assert(!applyAdChest(s,c.id,true,c.ads*2));assert.equal(chestProgress(s,c.id).tokens,1);assert(resolveChest(s,p.id,0));
}
assert.equal(s.gems,0);refreshDaily(s,'2027-01-01');for(const c of CHESTS.filter(c=>c.kind==='ads'))assert.equal(chestProgress(s,c.id).completed,c.ads*2);
const oldPending=hydrateEquipment({coins:123,gems:0,equipment:{pending:{id:'c5',origin:'gold',rerolls:0,candidates:candidates(0,()=>.4)}}},day);
assert.equal(oldPending.equipment.pending.origin,'gold');assert.equal(oldPending.coins,123);assert.equal(oldPending.gems,0);
console.log('12 unique 512px alpha assets, exact 24 distributions incl pity, 7 paid-in-game prices, zero starting gems, all ad packs, charge once, reload, reroll and reward atomicity passed.');
