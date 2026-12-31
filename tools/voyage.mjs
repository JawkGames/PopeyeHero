import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {Run} from '../www/js/combat.js';
import {BIOMES,VOYAGE_ORDER,biomeFor,stageRoster,groupStage,voyageBoss,cycleFor,mapStops,stageDifficulty,nextStage} from '../www/js/voyage.js';
import {makeArchipelago,sailPath,pathPoint} from '../www/js/archipelago.js';
import {creatures,makeEnemy} from '../www/js/creatures.js';
import {islands,makeIsland} from '../www/js/islands.js';
const sig=a=>createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
assert.equal(BIOMES.length,30);assert.equal(new Set(BIOMES.map(b=>b.boss)).size,30);
assert.equal(nextStage(150),151);assert.equal(biomeFor(151),0);assert.equal(cycleFor(151),1);
assert(stageDifficulty(100000)>stageDifficulty(150));
assert.equal(new Set(VOYAGE_ORDER).size,30);
assert.deepEqual([1,6,11,16,21,26].map(biomeFor),[0,5,10,15,20,25]);
for(let g=0;g<30;g++){
 const a=biomeFor(groupStage(g)),b=biomeFor(groupStage(g+1));
 assert.notEqual(Math.floor(a/5),Math.floor(b/5));
 for(let j=0;j<5;j++)assert.equal(biomeFor(groupStage(g,j)),a);
 assert.notEqual(islands[a].floor,islands[b].floor);
}

const groundSigs=new Set(),mapSigs=new Set();
for(let g=0;g<30;g++){
 const biome=biomeFor(groupStage(g)),m=makeArchipelago(biome,g),arena=makeIsland(biome,0,true);
 assert.equal(m.nodes.length,5);assert.deepEqual(m.nodes.map(n=>n.models.length),[3,4,5,6,1]);
 assert(mapStops[4].r>Math.max(...mapStops.slice(0,4).map(q=>q.r))*1.3);
 mapSigs.add(sig(m.nodes[0].owned[0].geometry.attributes.color.array)+sig(m.nodes[0].owned[1].geometry.attributes.position.array));
 groundSigs.add(sig(arena.children[1].geometry.attributes.color.array));
 for(let j=0;j<5;j++){let n=groupStage(g,j),r=new Run(n);assert.equal(r.roster.length,[3,4,5,6,6][j]);assert(r.roster.every(i=>BIOMES[biome].pool.includes(i)&&!creatures[i].boss));assert.equal(r.bossIndex,j===4?BIOMES[biome].boss:null);}
 // Sail to every unlocked island via unobstructed center channel.
 for(let j=0;j<5;j++){m.select(j);for(let i=0;i<300&&!m.arrived;i++)m.tick(1/60);assert(m.arrived);assert(Math.hypot(m.position.x-mapStops[j].dx,m.position.z-mapStops[j].dz)<.001);}
 m.root.userData.dispose();arena.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
}
assert.equal(mapSigs.size,30);assert.equal(groundSigs.size,30);
for(let n=1;n<=600;n++){
 const r=new Run(n);assert.equal(r.bossStage,n%5===0);
 assert.equal(r.nextXp,r.bossStage?10:15);assert(r.roster.every(i=>!creatures[i].boss));
 if(r.bossStage)assert(creatures[r.bossIndex].boss);else assert.equal(r.bossIndex,null);
}
const regular=new Run(1);regular.wave=3;regular.timeLeft=0;regular.director(.016);assert.equal(regular.boss,null);assert(regular.clearing>0);regular.director(.016);assert.equal(regular.result,null);assert(regular.wavePlan.some(w=>w.spawned<w.quota));
const r=new Run(5),enemy=r.spawnEnemy(r.roster[0],0,4);r.shot({x:0,z:1,y:.5},'enemyBolt',0,3,13,.2,{enemy:true});r.addZone(0,0,3,.5);r.warnings.push({x:0,z:0});
r.wave=3;r.timeLeft=0;r.director(.016);assert(r.boss&&r.bossIntro>2);assert.equal(r.enemies.length,1);assert(!r.shots.some(s=>s.enemy));assert.equal(r.zones.length,0);assert.equal(r.warnings.length,0);
const before=r.time,px=r.player.x,pz=r.player.z;for(let i=0;i<135;i++)r.step(1/60,1,1);assert.equal(r.time,before);assert.equal(r.player.x,px);assert.equal(r.player.z,pz);r.director(20);assert.equal(r.enemies.length,1);
const summon=new Run(35);summon.boss=summon.spawnEnemy(summon.bossIndex,0,6,true);summon.boss.move='roar';summon.boss.aim=0;summon.release(summon.boss);assert(summon.enemies.length>1&&summon.enemies.filter(e=>!e.boss).every(e=>summon.roster.includes(e.index)));
const shooter=new Run(1),spit=shooter.spawnEnemy(2,0,4);spit.cd=0;shooter.advanceEnemies(.016);assert.equal(spit.wind,0);assert(shooter.shots.some(s=>s.enemy&&s.kind==='enemySpit'));
const burst=new Run(1),strong=burst.spawnEnemy(9,0,4);strong.cd=0;burst.advanceEnemies(.016);assert.equal(strong.wind,0);assert(burst.shots.length>0);assert.equal(burst.warnings.length,0);
const dash=new Run(1),fast=dash.spawnEnemy(75,0,4);fast.cd=0;dash.advanceEnemies(.016);assert(fast.charge>0&&fast.wind===0);
const bomb=new Run(1),q=bomb.spawnEnemy(78,0,1.2);q.age=.5;const hp=bomb.player.hp;bomb.advanceEnemies(.016);assert(q.wind>.48);for(let i=0;i<20;i++)bomb.advanceEnemies(1/60);assert.equal(bomb.player.hp,hp);assert(q.hp>0);for(let i=0;i<20;i++)bomb.advanceEnemies(1/60);assert(q.exploded&&q.hp===0&&bomb.player.hp<hp);
console.log('30 distinct actual 3D archipelagos and arena surfaces, 600 endless stage assignments, exact native support and safe boss arrival, boat dock endpoints, direct ranged shots, surprise charge and 0.5s bomb passed.');
