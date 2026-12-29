import assert from 'node:assert/strict';
import {Run,upgrades,pityWeight,offensiveCard} from '../www/js/combat.js';
const prior=Math.random;let seed=715;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
assert.deepEqual([0,1,2,3,4,5].map(n=>Math.round(pityWeight(n)*10)),[10,11,12,14,18,26]);
assert(pityWeight(100)<9);
const r=new Run(1);
for(let i=0;i<30;i++){r.rollOffers();assert(r.offers.some(c=>offensiveCard(c.id)));assert.equal(new Set(r.offers.map(c=>c.id)).size,r.offers.length);assert(!r.offers.some(c=>c.id==='dual'));assert.equal(r.pity.dual,undefined);}
r.level=3;let dual=false;
for(let i=0;i<200;i++){
 const previous={...r.pity};r.rollOffers();assert(r.offers.some(c=>offensiveCard(c.id)));
 const shown=new Set(r.offers.map(c=>c.id));for(const c of r.offers)assert.equal(r.pity[c.id],0);
 if(shown.has('dual')){dual=true;break;}assert.equal(r.pity.dual,Math.min(7,(previous.dual||0)+1));
}
assert(dual);assert.equal(r.pity.dual,0);
const q=new Run(1);q.level=8;for(const c of upgrades)if(offensiveCard(c.id))q.ranks[c.id]=c.cap;
q.rollOffers();assert(q.offenseFallback);assert(q.offers.length&&q.offers.every(c=>!offensiveCard(c.id)));assert.equal(q.pity.dual,undefined);
const max=new Run(1);for(const c of upgrades)max.ranks[c.id]=c.cap;max.player.hp=20;max.rollOffers();assert.equal(max.offers,null);assert(max.player.hp>20);
Math.random=prior;
console.log('Guaranteed offensive choice, explicit fallback, normalized bounded per-card pity, reset on display, no locked/maxed accumulation or duplicate cards passed.');
