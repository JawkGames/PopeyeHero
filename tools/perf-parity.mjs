import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {Run} from '../www/js/combat.js';
import {captureRun} from '../www/js/checkpoint.js';
import * as T from '../www/lib/three.module.js';
import {bake,ball,drum,ring} from '../www/js/hero.js';
import {mergeGeometries} from '../www/lib/BufferGeometryUtils.js';
import {makeArchipelago} from '../www/js/archipelago.js';
const rng=n=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/2**32);
const savedRandom=Math.random;
const temp=new URL('../www/js/.perf-original.mjs',import.meta.url);
try{
 const ref=process.env.BASELINE||'780c902c30c8a89d8a61f384ecd47462116f89d8';
 fs.writeFileSync(temp,execFileSync('git',['show',ref+':www/js/combat.js']));
 const {Run:Old}=await import(temp.href);
 function simulation(C,i){
  Math.random=rng(i+125);
  const events=[],r=new C(24+i%30,{},i%4,(...e)=>events.push(e),'sailor',{},null);
  r.player.invul=100000;r.player.hp=r.player.maxHp=10000;
  Object.assign(r.ranks,{ricochet:i%4,seek:i%3,pierce:i%3,wave:i%4,firebrand:i%3,frostbite:i%4,stormshot:i%2,venom:i%2,splash:i%3,anchor:i%4,leech:i%2});
  r.gear.tide=i%3*.5;r.gear.tempest=i%2*.5;
  for(let j=0;j<60+i%53;j++){const e=r.spawnEnemy(r.roster[j%r.roster.length],(j%14-6.5)*1.3,Math.floor(j/14)*1.2-5);e.age=1;e.hp=e.maxHp=20+j%15*12;}
  for(let j=0;j<250+i%2*100;j++){
   const type=['cannon','harpoon','boomerang','bomb','fish'][j%5];
   const e=r.enemies[j%r.enemies.length];
   r.shot({x:(j%24-12)*1.1,z:(Math.floor(j/24)-7)*.9},type,j*.17,8+j%9,10+j%9,.13,{life:10,enemy:j%5===0,homing:j%3===0,homingTarget:e});
  }
  if(r.ranks.anchor)r.addAnchor();
  for(let j=0;j<15;j++)r.drop({x:(j%5)*.2,z:j%4*.3},'gem',1);
  for(const d of r.drops)d.age=15;
  for(let j=0;j<50;j++){r.time+=1/60;r.moveShots(1/60);r.reap();if(j%15===0)r.mergeGems();}
  return {state:captureRun(r),events:JSON.parse(JSON.stringify(events))};
 }
 for(let i=0;i<100;i++)assert.deepEqual(simulation(Run,i),simulation(Old,i),'simulation '+i);
 console.log('100 deterministic combat parity scenarios vs '+ref+' including exact damage, drops, homing, ricochet, tide push, effects and checkpoints');
 // Indexed bake: compare expanded vertex sequence, normals and colors.
 const make=()=>{const root=new T.Group();ball(root,0xabcdef,1,2,3,.5,.9,.7);drum(root,0x123456,1,0,3,.4,.2,2).rotation.z=.7;ring(root,0xffd800,0,1,0,.8,.11);return root;};
 const orig=make();orig.updateWorldMatrix(true,true);const pieces=[];
 orig.traverse(m=>{if(!m.isMesh)return;const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();g.applyMatrix4(m.matrixWorld);g.deleteAttribute('uv');const vs=new Float32Array(g.attributes.position.count*3);for(let i=0;i<vs.length;i+=3)m.material.color.toArray(vs,i);g.setAttribute('color',new T.BufferAttribute(vs,3));pieces.push(g);});
 const old=mergeGeometries(pieces),root=make();bake(root);const next=root.children[0].geometry.toNonIndexed();
 for(const k of ['position','normal','color'])assert.deepEqual(next.attributes[k].array,old.attributes[k].array,k);
 console.log('Indexed static bake preserves every triangle, vertex position, normal and color exactly');
 for(let i=0;i<30;i++){
  const m=makeArchipelago(i,i);m.root.userData.animate(2.3);
  const expected=new Map();
  for(const n of m.nodes)for(const o of n.models)for(const part of o.previewParts){let a=expected.get(part.geometry);if(!a)expected.set(part.geometry,a=[]);a.push(part.matrixWorld);}
  const matrix=new T.Matrix4();
  for(const b of m.root.children.filter(x=>x.isInstancedMesh)){const a=expected.get(b.geometry);assert.equal(b.count,a.length);for(let i=0;i<a.length;i++){b.getMatrixAt(i,matrix);for(let j=0;j<16;j++)assert.ok(Math.abs(matrix.elements[j]-a[i].elements[j])<1e-5);}}
  m.root.userData.dispose();
 }
 console.log('30 archipelago render matrix checks retain each independently animated original sculpt.');
}finally{Math.random=savedRandom;fs.rmSync(temp,{force:true});}
