import assert from 'node:assert/strict';
import {GRAPHICS,GraphicsTransition,graphicsLevel} from '../www/js/graphics.js';
import {SKILL_FX,CombatFX} from '../www/js/combat-fx.js';
import {ACTIVE_SKILLS} from '../www/js/active-skills.js';
import * as T from '../www/lib/three.module.js';
assert.equal(graphicsLevel(-1),0);assert.equal(graphicsLevel(9),3);
assert.deepEqual(Object.keys(SKILL_FX).sort(),ACTIVE_SKILLS.map(x=>x.id).sort());
let out=[];const tr=new GraphicsTransition((label,v,progress)=>out.push({label,v:{...v},progress}));
for(let i=1;i<4;i++)for(const k of ['density','pixels','light','fx','soft','contact'])assert(GRAPHICS[i][k]>GRAPHICS[i-1][k]);
assert(tr.change(3,100));assert.equal(out.length,0);tr.tick(189);assert.equal(out.length,0);
tr.tick(190);assert.equal(out.length,1);assert.equal(out[0].label,'Gölge');assert.equal(tr.current.density,GRAPHICS[0].density);
tr.tick(1000);assert.equal(out.length,2); // no catch-up spike
for(let t=1090;tr.queue.length;t+=90)tr.tick(t);
assert.equal(out.length,15);assert.equal(tr.level,3);assert.equal(out.at(-1).label,'Efektler');assert.equal(tr.current.fx,3);
assert(tr.change(0,10000));tr.tick(10090);assert.equal(out.at(-1).label,'Gölge');assert.equal(tr.current.fx,3);
for(let t=10180;tr.queue.length;t+=90)tr.tick(t);assert.equal(tr.level,0);assert.equal(tr.current.fx,0);
assert(tr.change(3,20000));tr.tick(20090);assert(tr.change(1,20100));for(let t=20190;tr.queue.length;t+=90)tr.tick(t);assert.equal(tr.level,1);
const group=new T.Group(),fx=new CombatFX(group);
for(let level=0;level<4;level++){fx.clear();fx.quality=level;fx.begin();for(const s of ACTIVE_SKILLS)fx.event('activeSkill',0,0,{id:s.id,rank:5});for(const kind of ['enemySpit','enemyBolt','enemy'])fx.projectile({x:0,y:.5,z:0,yaw:1,size:.24,kind,enemy:true,age:.5},false,0);fx.projectile({x:0,y:.5,z:0,yaw:1,size:.24,kind:'bomb',enemy:false,age:.5,elements:['firebrand','frostbite','venom','stormshot']},true,0);fx.step(.016);
 let avail=0;for(const b of fx.batches){const o=b.object;assert(o.count<=o.instanceMatrix.count);assert(o.instanceMatrix.array.slice(0,o.count*16).every(Number.isFinite));avail+=o.count;}
 assert(avail>100);console.log('VFX tier',level,'instances',avail);}
console.log('Graphics phased apply, cancellation/reversal, rendering budgets and 20 unique skill style coverage passed.');
