import assert from 'node:assert/strict';
import fs from 'node:fs';
import {classes,classById,classOrder,hydrateClasses,unlockClass,finishReward} from '../www/js/classes.js';
import {Run,upgrades,upgradeDescription,baseClassStats,weapons} from '../www/js/combat.js';
import {captureRun,restoreRun} from '../www/js/checkpoint.js';
import {PRODUCTS,HERO_PRODUCTS,previewPurchase,previewHeroPurchase,billingTest} from '../www/js/billing.js';
import sharp from 'sharp';
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,[a,b].join(' != '));
assert.equal(classes.length,30);
const order=classOrder();
assert.equal(order.length,30);assert.equal(order[0].c.id,'sailor');assert.deepEqual(order.slice(-3).map(q=>q.c.id),['vampire','inferno','astral']);
const expected={gold:0,gems:0,paid:0,ads:0,free:0};
for(const c of classes){
 expected[c.mode]++;
 const r=new Run(1,{},0,()=>{},c.id),w=weapons[r.weapon],base=baseClassStats(c);
 assert.equal(base.hp,r.player.maxHp);assert.equal(base.hit,Math.round(w.damage*c.attack));
 for(const key of Object.keys(r.ranks))r.ranks[key]=0;
 near(r.damage()/16,c.attack);
 const e=r.spawnEnemy(r.roster[0],0,4);r.attack=0;r.attackPlayer();
 near(1/r.attack,base.rate);assert(r.shots.length);
 near(r.shots[0].damage,w.damage*c.attack);
 const restored=restoreRun(captureRun(r));near(restored.baseAttack,r.baseAttack);near(restored.baseRate,r.baseRate);
}
assert.deepEqual(expected,{gold:14,gems:8,paid:3,ads:4,free:1});
const old=hydrateClasses({coins:90000,gems:1000,classOwned:['sailor','inferno','vampire','cosmic'],classId:'vampire'});
assert.equal(old.classId,'vampire');assert.equal(old.classOwned.length,4);
assert(unlockClass(old,'knight'));assert.equal(old.gems,700);const before=old.gems;assert(!unlockClass(old,'knight'));assert.equal(old.gems,before);
assert(!unlockClass(old,'astral'));assert(!finishReward(old,'astral',true));assert(!previewHeroPurchase(old,'astral'));assert(!billingTest);
assert.equal(HERO_PRODUCTS.length,3);
const bridge=fs.readFileSync('mobile/ads/com/jawk/popeyehero/BillingBridge.java','utf8');for(const p of [...PRODUCTS,...HERO_PRODUCTS])assert(bridge.includes('\"'+p.id+'\"'));assert(bridge.includes('VerifiedCommerce commerce = null'));
assert.deepEqual(PRODUCTS.map(x=>x.gems),[1000,2200,6000,13200,28800,80000]);
// Unbounded knapsack proves no combination of lower pack quantities (not
// merely two identical lower bundles) matches a larger pack at its price.
for(let i=1;i<PRODUCTS.length;i++){
 const target=PRODUCTS[i],limit=Math.round(target.usd*100),dp=new Array(limit+1).fill(0);
 for(let cost=1;cost<=limit;cost++){
  dp[cost]=dp[cost-1];for(const v of PRODUCTS.slice(0,i)){const c=Math.round(v.usd*100);if(c<=cost)dp[cost]=Math.max(dp[cost],dp[cost-c]+v.gems);}
 }
 assert(dp[limit]<target.gems,[target.id,dp[limit],target.gems]);assert(target.bonus>PRODUCTS[i-1].bonus);
}
assert(!previewPurchase(old,PRODUCTS[0].id));
const card=upgrades.find(u=>u.id==='cross');assert.equal(card.icon,'cross');assert.equal(card.name,'Dört Yöne Ateş');
for(let rank=1;rank<=card.cap;rank++){
 const r=new Run(1),a=r.spawnEnemy(r.roster[0],0,5);r.ranks.cross=rank;r.fireVolley(a);
 const key=s=>((Math.round(s.yaw/(Math.PI/2))%4)+4)%4;
 assert.equal(r.shots.length,1+rank*3);
 assert.equal(r.shots.filter(s=>key(s)===0).length,1);
 for(let i=1;i<4;i++)assert.equal(r.shots.filter(s=>key(s)===i).length,rank);
 assert(upgradeDescription(card,rank).includes((rank*3)+' ek atış'));
}
globalThis.window={};globalThis.location={search:'',protocol:'https:',hostname:'example.com'};const {RESULT_OFFERS,resultGold}=await import('../www/js/ads.js');
assert.deepEqual(RESULT_OFFERS.map(x=>[x.kind,x.ads,x.mult]),[['rewarded',1,1.5],['regular',1,3]]);
assert.equal(resultGold(101,1.5),152);assert.equal(resultGold(101,3),303);
const ids=['guard','diver',...classes.slice(15).map(c=>c.id)],hashes=new Set();
for(const id of ids){const file='www/art/class-'+id+'.webp',img=sharp(file);const m=await img.metadata();assert.equal(m.width,440);assert.equal(m.height,440);assert(m.hasAlpha);
 const {data,info}=await img.ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.equal(data[3],0);assert.equal(data[(info.width*info.height-1)*4+3],0);
 const {createHash}=await import('node:crypto');hashes.add(createHash('sha256').update(fs.readFileSync(file)).digest('hex'));
}
assert.equal(hashes.size,17);
console.log('30 actual base life/damage/shot rate, owned-class migration, sorted price groups, all 5 bonus comparisons (all lower combinations), three premium SKUs locked, four directional ranks/old icon, 1.5x and 3x integer rewards, 17 alpha portraits passed.');
