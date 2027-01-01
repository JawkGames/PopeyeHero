// Exercise the imported neck geometry without requiring WebGL/texture loading.
// The actual GLB geometry is used, not a synthetic head.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../www/lib/three.module.js';
import {rigHero} from '../www/js/hero.js';
const glb=readFileSync(new URL('../www/art/popeye-kafa.glb',import.meta.url));
const size=glb.readUInt32LE(12),layout=JSON.parse(glb.subarray(20,20+size)),data=glb.subarray(28+size);
const primitive=layout.meshes[0].primitives[0];
function accessor(id){
  const a=layout.accessors[id],view=layout.bufferViews[a.bufferView],n=a.type==='VEC3'?3:a.type==='VEC2'?2:1;
  const Ctor=a.componentType===5126?Float32Array:a.componentType===5123?Uint16Array:Uint32Array;
  return new T.BufferAttribute(new Ctor(data.buffer,data.byteOffset+(view.byteOffset??0)+(a.byteOffset??0),a.count*n).slice(),n);
}
const g=new T.BufferGeometry();
g.setAttribute('position',accessor(primitive.attributes.POSITION));
g.setAttribute('normal',accessor(primitive.attributes.NORMAL));
g.setAttribute('uv',accessor(primitive.attributes.TEXCOORD_0));
g.setIndex(accessor(primitive.indices));
const original=g.attributes.position.array.slice(),face=new T.Group(),head=new T.Mesh(g,new T.MeshStandardMaterial());
head.name='kafa';face.add(head);
const hero=rigHero(face),{costume,pose}=hero.userData,neck=face.parent;
const p=head.geometry.attributes.position.array,normal=head.geometry.attributes.normal.array;
const anchor=[];
for(let i=0;i<original.length;i+=3)if(original[i+1]<.08)anchor.push(i);
assert(anchor.length>0);
const point=(i)=>new T.Vector3().fromArray(p,i).multiplyScalar(face.scale.x).add(face.position).applyQuaternion(neck.quaternion);
for(const id of [0,13,3,8,11,1,4,5,6,7,9,10,12,14,2,...Array.from({length:15},(_,i)=>i+15)]){
  costume(id);pose(0,0,false,0,false,false,false);
  const anchor0=anchor.map(point);
  for(const time of [.2,.9,2.0]){
    pose(time,0,false,0,false,true,false);
    assert(p.every(Number.isFinite)&&normal.every(Number.isFinite));
    for(const [n,i] of anchor.entries())assert(point(i).distanceTo(anchor0[n])<1e-6,'neck base must stay fixed during head yaw');
    for(let i=0;i<original.length;i+=3)if(original[i+1]>=.34){
      assert(p[i]===original[i]&&p[i+1]===original[i+1]&&p[i+2]===original[i+2],'upper skin must stay unchanged');
    }
  }
  if([0,13,21,24].includes(id))assert(anchor.some(i=>p[i+2]-original[i+2]>.3),'open collar uses extended continuous neck');
  else assert(anchor.every(i=>point(i).distanceTo(new T.Vector3().fromArray(original,i).multiplyScalar(face.scale.x).add(face.position))<1e-5),'closed collar must use original neck shape');
}
console.log('Neck rig: 30 costumes, exact unchanged facial vertices, anchored neckline, open/closed transitions passed.');
