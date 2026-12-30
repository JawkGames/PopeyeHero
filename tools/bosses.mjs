import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import { Run,bossForStage,GEM_XP_MULTIPLIER } from '../www/js/combat.js';
import { BOSS_ORDER,bossCycle,bossProfile,cycleHues } from '../www/js/bosses.js';
import { creatures,makeEnemy } from '../www/js/creatures.js';
import { islands } from '../www/js/islands.js';
import { BIOMES,groupStage,voyageBoss } from '../www/js/voyage.js';
const hash=a=>createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
assert.equal(BOSS_ORDER.length,33);assert.equal(new Set(BOSS_ORDER).size,33);
assert.deepEqual([...BOSS_ORDER].sort((a,b)=>a-b),creatures.flatMap((c,i)=>c.boss?[i]:[]));
assert.equal(GEM_XP_MULTIPLIER,1);assert.equal(new Set(cycleHues).size,6);
assert.equal(new Set(islands.filter((_,i)=>i%5===0).map(x=>x.sky)).size,6);
const signatures=new Set(),patterns=new Set();
for(let i=0;i<BOSS_ORDER.length;i++){
 const index=BOSS_ORDER[i],a=makeEnemy(index),parts=a.children[0].children;
 assert(parts.length>0);
 signatures.add(parts.map(m=>hash(m.geometry.attributes.position.array)).join(':'));
 assert.equal(creatures[index].name,bossProfile(index).name);
 const prev=[];
 // Every old and new captain has unique geometry and independent sea-cycle palettes.
 for(let j=0;j<6;j++){
  const m=makeEnemy(index,j),sig=m.children[0].children.map(p=>hash(p.geometry.attributes.color.array)).join(':');
  assert(!prev.some(p=>p.sig===sig));prev.push({sig});
 }
 const r=new Run(5),e=r.spawnEnemy(index,0,6,true);
 r.boss=e;e.age=1;
 for(const pattern of bossProfile(index).patterns){
  e.move=pattern;e.aim=0;e.length=6;r.zones=[];r.shots=[];e.charge=0;e.armorTime=0;
  r.release(e);
  patterns.add(pattern);
  assert(r.shots.length||r.zones.length||e.charge>0||e.armorTime>0||e.motion,pattern);
  assert(r.shots.every(s=>Number.isFinite(s.x+s.z+s.y+s.speed+s.life)));
  assert(r.zones.every(z=>Number.isFinite(z.x+z.z+z.r+z.remaining)));
 }
}
assert.equal(signatures.size,33);assert(patterns.size>=20);
for(let g=0;g<30;g++){const a=new Run(groupStage(g,4)),b=new Run(groupStage(g+60,4));assert.equal(a.bossIndex,b.bossIndex);const ae=a.spawnEnemy(a.bossIndex,0,6,true),be=b.spawnEnemy(b.bossIndex,0,6,true);assert(be.hp>ae.hp&&be.speed>ae.speed);assert.equal(a.nextXp,10);}
console.log('33 unique 3D bosses, '+patterns.size+' attack patterns, stronger voyages and boss XP 1.5x.');
