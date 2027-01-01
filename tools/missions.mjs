import assert from 'node:assert/strict';
import {MISSIONS,hydrateMissions,missionGoals,claimMission,missionTarget,recordMission} from '../www/js/missions.js';
import {CHESTS,hydrateEquipment,openChest,resolveChest} from '../www/js/equipment.js';
import {PRODUCTS,SUBSCRIPTION,previewPurchase,isAdFree,billingTest} from '../www/js/billing.js';
const save={coins:100,gems:0,elims:12000,claimed:['skull10','skull50','spinach1','star3'],stars:{1:3,5:3},activeLevels:{dash:1,roll:3},wins:15,used:[0],kills:{0:1}};
hydrateMissions(save);
assert.equal(save.missions.total,4);assert.equal(save.missions.ranks.kills,2);assert.equal(save.missions.counts.captains,1);
const by=id=>missionGoals(save).find(g=>g.id===id);
assert.equal(by('kills').n,150);assert.equal(by('activeUnlock').val,2);assert.equal(by('activeUpgrade').val,2);
assert(!missionGoals(save).some(g=>g.title==='Ispanak kullan'));
let gold=save.coins;
for(let i=0;i<5;i++){const g=claimMission(save,0);assert(g);gold+=g.cost;assert.equal(g.currency,'coins');}
assert.equal(save.coins,gold);assert.equal(save.missions.total,9);
const tenth=claimMission(save,0);assert.equal(tenth.currency,'gems');assert.equal(tenth.cost,10);assert.equal(save.gems,10);
assert.equal(by('kills').n,17000);assert.equal(claimMission(save,0),null);
save.elims=1e8;for(let i=0;i<1000;i++){const prev=by('kills').n;assert(claimMission(save,0));assert(by('kills').n>prev);}
const snapshot=JSON.stringify(save);hydrateMissions(save);assert.equal(JSON.stringify(save),snapshot);
const easy={coins:0,gems:0,elims:10};hydrateMissions(easy);easy.missions.total=9;assert.equal(claimMission(easy,0).cost,5);assert.equal(easy.gems,5);
const next=JSON.parse(snapshot);hydrateMissions(next);assert.deepEqual(next.missions,save.missions);
recordMission(save,'casts',2);recordMission(save,'waves');recordMission(save,'combo',30);recordMission(save,'combo',5);
assert.equal(save.missions.counts.casts,2);assert.equal(save.missions.counts.combo,30);
assert.equal(missionTarget(MISSIONS.find(m=>m.id==='activeUnlock'),99),null);
assert.deepEqual(CHESTS.filter(c=>c.kind==='gems').map(c=>c.price),[144,396,900]);
const wallet=hydrateEquipment({coins:0,gems:900});const chest=openChest(wallet,'gemMythic');assert(chest);assert.equal(wallet.gems,0);assert(!openChest(wallet,'gemMythic'));assert(resolveChest(wallet,chest.id,0));
assert.equal(PRODUCTS.length,6);for(const p of PRODUCTS)assert(Math.abs(p.base/1000-p.usd)<.02&&p.gems>=p.base);
assert.equal(SUBSCRIPTION.usd,4.99);assert(!billingTest&&!isAdFree());assert(!previewPurchase(wallet,PRODUCTS[0].id));
console.log('Legacy migration, tenth reward, 1000 repeat tiers, counter persistence, finite collections, all gem chest prices and production purchase lock passed.');
