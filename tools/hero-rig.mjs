// Run with node tools/hero-rig.mjs. No DOM or WebGL context required.
import assert from 'node:assert/strict';
import * as T from '../www/lib/three.module.js';
import {rigHero,outfits} from '../www/js/hero.js';
import {classes} from '../www/js/classes.js';
import {launcher} from '../www/js/gear.js';

const hero=rigHero(new T.Group());
const {pose,forearms,grips,costume}=hero.userData;
const meshes=[];
hero.traverse(o=>{if(o.isMesh)meshes.push(o)});
const geometry=meshes.map(o=>o.geometry);
assert.equal(meshes.length,8);
assert.equal(grips.length,2);
assert.notEqual(forearms[0].userData.skinMesh.geometry.attributes.position,
  forearms[1].userData.skinMesh.geometry.attributes.position);
let maxFaces=0,poseCount=0;
const guns=Array.from({length:10},(_,i)=>launcher(i));
for(const c of classes){
  costume(c.style);
  assert.equal(hero.userData.costumeStyle,c.style);
  let count=0;
  for(const [i,m] of meshes.entries()){
    const g=m.geometry;
    assert.equal(g,geometry[i],'Ghost geometry reference changed');
    for(const a of Object.values(g.attributes)){
      assert.equal(a.count,g.attributes.position.count);
      assert.ok(a.array.every(Number.isFinite));
    }
    assert.ok(g.index.array.every(j=>j<g.attributes.position.count));
    count+=g.index.count/3;
  }
  maxFaces=Math.max(count,maxFaces);
  const weapon=guns[c.weapon??0];
  grips[1].add(weapon);
  for(let i=0;i<12;i++){
    const moving=i>2,dual=i>6,r=i%3*.27;
    pose(i*.27,.07,moving,r,i===4,i<2,i!==0,dual,.24,r,i===11?Math.PI:0);
    hero.updateMatrixWorld(true);
    assert.ok(weapon.userData.muzzle.matrixWorld.elements.every(Number.isFinite));
    for(const arm of forearms){
      const {position,normal}=arm.userData.skinMesh.geometry.attributes;
      assert.ok(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite));
      assert.ok(arm.matrixWorld.elements.every(Number.isFinite));
    }
    poseCount++;
  }
  grips[1].remove(weapon);
}
// Identical gait phase, different movement vector in facing-space.
const legs=hero.getObjectsByProperty('name','TrouserBoot').map(m=>m.parent);
pose(1,.117,true,0,false,false,true,false,0,0,0,0);
const angles=angle=>{pose(1,0,true,0,false,false,true,false,0,0,0,angle);return legs.map(l=>[l.rotation.x,l.rotation.y,l.rotation.z]);};
const forward=angles(0),backward=angles(Math.PI),right=angles(Math.PI/2),left=angles(-Math.PI/2),diagonal=angles(Math.PI/4);
for(let i=0;i<2;i++){assert(Math.abs(forward[i][0])>.1);assert(Math.abs(forward[i][0]+backward[i][0])<1e-6);assert(Math.abs(right[i][0])<1e-6);assert(Math.abs(left[i][0])<1e-6);assert(Math.abs(right[i][2]-left[i][2])>.1);assert(Math.abs(diagonal[i][0])>.07);}
console.log('Directional gait: forward, backward, right, left and diagonal body-relative poses passed.');
for(let i=0;i<outfits.length;i++)costume(0,i);
assert.equal(hero.userData.costumeStyle,0);
assert.ok(maxFaces<100000);
console.log('Hero rig',classes.length,'costumes',poseCount,'poses',maxFaces,'peak triangles without head or weapons');
