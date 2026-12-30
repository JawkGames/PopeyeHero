import assert from 'node:assert/strict';
import {Run,upgrades,pityWeight,offensiveCard,legendaryOfferChance,sampleLegendaryOffers} from '../www/js/combat.js';
const prior=Math.random;let seed=715;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
assert.deepEqual([0,1,2,3,4,5].map(n=>Math.round(pityWeight(n)*10)),[10,11,12,14,18,26]);
assert(pityWeight(100)<9);
const r=new Run(1);
for(let i=0;i<30;i++){r.rollOffers();assert(r.offers.some(c=>offensiveCard(c.id)));assert.equal(new Set(r.offers.map(c=>c.id)).size,r.offers.length);assert(!r.offers.some(c=>c.id==='dual'));assert.equal(r.pity.dual,undefined);}
r.level=3;let dual=false;
for(let i=0;i<200;i++){
 const previous={...r.pity};r.rollOffers();assert(r.offers.some(c=>offensiveCard(c.id)));
 const shown=new Set(r.offers.map(c=>c.id));for(const c of r.offers)assert.equal(r.pity[c.id],0);
 if(shown.has('dual')){dual=true;break;}assert.equal(r.pity.dual,Math.min(6,(previous.dual||0)+1));
}
assert(dual);assert.equal(r.pity.dual,0);
const q=new Run(1);q.level=8;for(const c of upgrades)if(offensiveCard(c.id))q.ranks[c.id]=c.cap;
q.rollOffers();assert(q.offenseFallback);assert(q.offers.length&&q.offers.every(c=>!offensiveCard(c.id)));assert.equal(q.pity.dual,undefined);
const max=new Run(1);for(const c of upgrades)max.ranks[c.id]=c.cap;max.player.hp=20;max.rollOffers();assert.equal(max.offers,null);assert(max.player.hp>20);
// Exact probability points, not normalized weights. In a full ordinary pool
// each legendary marginal is preserved despite the hard 5-card capacity.
assert.deepEqual([0,1,2,3,4,5,6,7,100].map(n=>Math.round(legendaryOfferChance(n)*1000)),[12,22,32,52,92,172,332,332,332]);
const legends=upgrades.filter(c=>c.rarity===3),ids=legends.map(c=>c.id);
assert.equal(legends.length,3);assert(legends.every(c=>offensiveCard(c.id)));
for(const misses of [0,6]){
 const sample=new Run(1);sample.level=6;const counts=Object.fromEntries(ids.map(id=>[id,0])),N=100000;
 for(let i=0;i<N;i++){
  sample.pity=Object.fromEntries(ids.map(id=>[id,misses]));
  sample.rollOffers();assert.equal(sample.offers.length,5);assert(!sample.legendaryForced);assert(sample.offers.some(c=>offensiveCard(c.id)));
  const offered=new Set(sample.offers.map(c=>c.id));assert.equal(offered.size,5);
  assert(sample.offers.filter(c=>c.rarity===3).length<=2);
  for(const id of ids){
   if(offered.has(id)){counts[id]++;assert.equal(sample.pity[id],0);}
   else assert.equal(sample.pity[id],Math.min(6,misses+1));
  }
 }
 for(const id of ids)assert(Math.abs(counts[id]/N-legendaryOfferChance(misses))<(misses===0?.0017:.0065),id+' '+counts[id]/N);
 console.log('100,000 actual drafts, target '+(legendaryOfferChance(misses)*100)+'% individual legendary marginals:',Object.fromEntries(ids.map(id=>[id,Number((100*counts[id]/N).toFixed(3))])));
}
// Unequal counters must not reset/penalize other legends; even if another
// appears, both nonshown eligible counters increase independently.
const mixed=new Run(1);mixed.level=6;mixed.pity=Object.fromEntries(ids.map((id,i)=>[id,Math.min(6,i+2)]));
for(let i=0;i<70;i++){
 const prev={...mixed.pity};mixed.rollOffers();const shown=new Set(mixed.offers.map(c=>c.id));
 for(const id of ids)assert.equal(mixed.pity[id],shown.has(id)?0:Math.min(6,(prev[id]||0)+1));
}
const locked=new Run(1);locked.level=2;locked.pity.dual=4;locked.pity.evolve=3;locked.rollOffers();assert.equal(locked.pity.dual,4);assert.equal(locked.pity.evolve,3);assert(!locked.offers.some(c=>c.id==='dual'||c.id==='evolve'));
const sparse=new Run(1);sparse.level=6;for(const c of upgrades)if(c.rarity<3)sparse.ranks[c.id]=c.cap;sparse.rollOffers();assert(sparse.legendaryForced);assert.equal(sparse.offers.length,3);assert.equal(new Set(sparse.offers.map(c=>c.id)).size,3);
Math.random=prior;
console.log('Guaranteed offensive choice, explicit fallback, exact legendary marginal and bounded ordinary pity, reset on display, no locked/maxed accumulation or duplicate cards passed.');
