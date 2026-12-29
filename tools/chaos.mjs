import assert from 'node:assert/strict';
import { Run, upgrades, weapons } from '../www/js/combat.js';
import { ARENA_SCALE, ARENA_RADIUS, PLAYER_RADIUS, MAX_ENEMIES, muzzle, enemyLimit } from '../www/js/arena.js';
import { makeIsland } from '../www/js/islands.js';

assert(Math.abs(ARENA_SCALE ** 2 - 6) < 1e-9);
let island=makeIsland(0,0,true);
assert.equal(island.userData.arenaScale,ARENA_SCALE);
island.children[1].geometry.computeBoundingBox();
assert(island.children[1].geometry.boundingBox.max.x > ARENA_RADIUS);
let r=new Run(1);
r.player.x=PLAYER_RADIUS-0.001;
for(let i=0;i<60;i++)r.spawnGroup();
assert(r.enemies.length<=enemyLimit(1,0));
assert(r.enemies.length>35);
assert(r.enemies.every(e=>Math.hypot(e.x,e.z)<=ARENA_RADIUS && Math.hypot(e.x-r.player.x,e.z-r.player.z)>=7.7));
r=new Run(1);r.spawnEnemy(r.roster[0],0,10);
r.ranks.dual=1;r.ranks.double=2;r.ranks.burstfire=2;r.ranks.fan=1;
r.attackPlayer();
assert.equal(r.shots.length,10);
assert.equal(r.pendingVolleys.length,2);
const main=r.shots.filter(s=>Math.abs(s.yaw)<1e-5);
assert.equal(main.length,6);
assert.equal(new Set(main.map(s=>s.x.toFixed(3))).size,6);
assert(r.player.firingLeft>0 && r.player.firingRight>0);
r.attack=10;r.time+=.11;r.attackPlayer();
assert.equal(r.shots.length,20);
r.time+=.11;r.attackPlayer();assert.equal(r.shots.length,30);
assert.equal(r.pendingVolleys.length,0);
for(const [type,field] of [['firebrand','fire'],['frostbite','frozen'],['venom','poison']]) {
  r=new Run(1,{},3);
  const e=r.spawnEnemy(r.roster[0],0,8);
  e.hp=e.maxHp=500;
  r.ranks[type]=2;
  r.explode(0,8,1.5,10,false,'bomb',{kind:'bomb',damage:10,element:type});
  assert(e[field]>0, type);
}
r=new Run(1);
let e=r.spawnEnemy(r.roster[0],0,5), f=r.spawnEnemy(r.roster[0],1,5);
e.hp=e.maxHp=f.hp=f.maxHp=1000;
r.ranks.stormshot=2;
r.applyShotEffects(e,{kind:'cannon',damage:30,element:'stormshot'});
assert(f.hp<1000);
assert.equal(upgrades.length,48);assert.equal(weapons.length,6);
console.log('Chaos: sixfold arena, dense safe spawns, distinct dual-hand trajectories, delayed volleys, bomb element effects, electric chain and 48 cards passed.');

// Every successive XP threshold is exactly three times the original curve.
r=new Run(1);
let originalCost=5;
for(let level=1;level<=30;level++){
  assert.equal(r.level,level);
  assert.equal(r.nextXp,originalCost*3);
  r.xp=r.nextXp-1;
  r.draft();
  assert.equal(r.level,level);
  assert.equal(r.offers,null);
  r.xp++;
  r.draft();
  assert.equal(r.level,level+1);
  assert.equal(r.xp,0);
  if(level===1)assert.equal(r.offers[0].id,'dual');
  if(r.offers)r.choose(0);
  originalCost+=3+Math.floor(level/6);
}
assert.equal(new Run(150).nextXp,15);
console.log('XP: 30 consecutive thresholds verified at exactly 3x; first dual-wield offer and new-stage reset preserved.');
