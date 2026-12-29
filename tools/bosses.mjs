import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import { Run,bossForStage,GEM_XP_MULTIPLIER } from '../www/js/combat.js';
import { BOSS_ORDER,bossCycle,bossProfile,cycleHues } from '../www/js/bosses.js';
import { creatures,makeEnemy } from '../www/js/creatures.js';
import { islands } from '../www/js/islands.js';
const hash=a=>createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
assert.equal(BOSS_ORDER.length,25);assert.equal(new Set(BOSS_ORDER).size,25);
assert.deepEqual([...BOSS_ORDER].sort((a,b)=>a-b),creatures.flatMap((c,i)=>c.boss?[i]:[]));
assert.equal(GEM_XP_MULTIPLIER,.5);assert.equal(new Set(cycleHues).size,6);
assert.equal(new Set(islands.filter((_,i)=>i%5===0).map(x=>x.sky)).size,6);
const signatures=new Set(),patterns=new Set();
for(let i=0;i<25;i++){
 const index=BOSS_ORDER[i],a=makeEnemy(index),parts=a.children[0].children;
 assert(parts.length>0);
 signatures.add(parts.map(m=>hash(m.geometry.attributes.position.array)).join(':'));
 assert.equal(creatures[index].name,bossProfile(index).name);
 const prev=[];
 // 6 complete cycles: no duplicates in a single cycle; same captain is
 // strictly stronger after 25 stages and has a distinct palette.
 for(let j=0;j<6;j++){
  const stage=i+1+j*25,r=new Run(stage),e=r.spawnEnemy(r.bossIndex,0,6,true);
  assert.equal(r.bossIndex,index);assert.equal(bossCycle(stage),j);
  assert.equal(e.cycle,j);assert.equal(e.maxHp,5*Math.round((660+r.local*50)*r.difficulty));
  if(j)assert(e.maxHp>prev.at(-1).hp&&e.speed>prev.at(-1).speed);
  const m=makeEnemy(index,j),sig=m.children[0].children.map(p=>hash(p.geometry.attributes.color.array)).join(':');
  assert(!prev.some(p=>p.sig===sig));prev.push({hp:e.maxHp,speed:e.speed,sig});
 }
 const r=new Run(i+1),e=r.spawnEnemy(index,0,6,true);
 r.boss=e;e.age=1;
 for(const pattern of bossProfile(index).patterns){
  e.move=pattern;e.aim=0;e.length=6;r.zones=[];r.shots=[];e.charge=0;e.armorTime=0;
  r.release(e);
  patterns.add(pattern);
  assert(r.shots.length||r.zones.length||e.charge>0||e.armorTime>0,pattern);
  assert(r.shots.every(s=>Number.isFinite(s.x+s.z+s.y+s.speed+s.life)));
  assert(r.zones.every(z=>Number.isFinite(z.x+z.z+z.r+z.remaining)));
 }
}
assert.equal(signatures.size,25);assert(patterns.size>=20);
console.log('25 unique 3D bosses, '+patterns.size+' attack patterns, 150 stage assignments, six distinct palettes and stronger repetitions; XP 2x.');
