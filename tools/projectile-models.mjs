import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as T from '../www/lib/three.module.js';
import {buildProjectileGeometry,PROJECTILE_KEYS,makeProjectileModels,projectileModelKey,physicalProjectiles} from '../www/js/projectile-models.js';
import {MAX_SHOTS} from '../www/js/arena.js';
import {weapons,Run} from '../www/js/combat.js';

const keys=new Set(PROJECTILE_KEYS),signatures=new Set();let maxTris=0;
assert.equal(keys.size,PROJECTILE_KEYS.length);
for(const key of keys){
 const g=buildProjectileGeometry(key),p=g.attributes.position,box=g.boundingBox,size=box.getSize(new T.Vector3()),tri=(g.index?.count||p.count)/3;
 assert(p.count>30&&size.x>.15&&size.y>.15&&size.z>.15,key+' must have volume');
 for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite),key);
 assert(g.attributes.normal.count===p.count&&g.attributes.color.count===p.count);
 assert(tri<1800,key+' too many faces '+tri);maxTris=Math.max(maxTris,tri);
 const signature=createHash('sha256').update(Buffer.from(p.array.buffer)).update(Buffer.from(g.attributes.color.array.buffer)).digest('hex');signatures.add(signature);
 if(!physicalProjectiles.has(key.split('-fusion-')[0])&&!key.startsWith('species-')&&!key.startsWith('hostile-')){
   assert(size.z>size.x*2.3,key+' should be elongated');
   let rear=0,prow=0;for(let i=0;i<p.count;i++){const z=p.getZ(i),radius=Math.hypot(p.getX(i),p.getY(i));if(z<box.min.z+.23)rear=Math.max(rear,radius);if(z>box.max.z-.23)prow=Math.max(prow,radius);}
   assert(rear>prow*1.25,key+' must have a broad rear and tapered nose: '+rear+'/'+prow);
 }
 g.dispose();
}
assert(signatures.size>=keys.size-8); // single-element fusion and its theme are intentionally identical
const parent=new T.Group(),batch=makeProjectileModels(parent);
for(const w of weapons)assert(keys.has(projectileModelKey({kind:w.icon})));
for(let m=1;m<=15;m++){assert.equal(projectileModelKey({kind:'cannon',elementMask:m}),'fusion-'+m);for(const k of ['bomb','boomerang','boulder'])assert.equal(projectileModelKey({kind:k,elementMask:m}),k+'-fusion-'+m);}
assert.equal(projectileModelKey({kind:'fish',enemy:false}),'fish');
assert(projectileModelKey({kind:'fish',enemy:true}).startsWith('hostile-'));
for(const key of ['enemyBolt','enemySpit','fire','ice','stormshot'])for(let v=0;v<30;v++)assert(keys.has(projectileModelKey({kind:key,enemy:true,visual:v})));
const mock={kind:'cannon',x:2,y:.7,z:-3,yaw:0,size:.19,age:0,speed:10};
for(let i=0;i<MAX_SHOTS;i++)assert(batch.draw({...mock,yaw:i*Math.PI/4},0));
assert(!batch.draw(mock,0));batch.flush();assert.equal(batch.count,MAX_SHOTS);
const mesh=batch.models.get('cannon'),mat=new T.Matrix4(),axis=new T.Vector3();
for(let i=0;i<8;i++){mesh.getMatrixAt(i,mat);axis.set(0,0,1).transformDirection(mat);assert(Math.abs(axis.x-Math.sin(i*Math.PI/4))<1e-5);assert(Math.abs(axis.z-Math.cos(i*Math.PI/4))<1e-5);}
assert.equal(mesh.material.map,null);assert.equal(mesh.material.transparent,false);assert(mesh.isInstancedMesh);
batch.reset();assert.equal(batch.count,0);assert(!mesh.visible);
const run=new Run(1);run.ranks.fan=5;run.ranks.ricochet=9;const e=run.spawnEnemy(0,0,8);run.fireVolley(e);assert.equal(run.shots.length,11);assert(run.shots.every(s=>s.bounce===9&&batch.draw(s,0)));
batch.flush();console.log(keys.size+' solid 3D geometries, '+signatures.size+' unique sculpt/color signatures, '+maxTris+' maximum triangles, all 15 elemental mixes, 8 directional matrices and 720 instances tested.');
