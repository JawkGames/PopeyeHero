// Painted 3D-style fantasy projectile concepts, in an instanced world-space
// atlas. A single draw call in all graphics tiers; no giant cone meshes or
// transparent sheets spanning multiple enemies. Geometry fallback stays live.
import * as T from '../lib/three.module.js';
import {MAX_SHOTS} from './arena.js';
const MASK_ART={1:6,2:7,4:8,8:9,3:10,9:11,10:12,6:13,5:14,12:15,11:16,15:17};
export function projectileArtIndex(a){
 if(a.enemy){
  if(a.kind==='enemySpit')return [20,28][Math.abs(a.visual||0)%2];
  if(a.kind==='enemyBolt')return [18,19,21,22,23][Math.abs(a.visual||0)%5];
  return a.kind==='ice'?26:a.kind==='stormshot'?29:[24,25,27][Math.abs(a.visual||0)%3];
 }
 if(a.elementMask)return MASK_ART[a.elementMask]??-1; // unique 3D sculpt fallback for remaining triple fusions
 return ({cannon:a.size>.25?4:0,rapid:1,scatter:1,bubble:2,harpoon:3,boomerang:5,ice:7,thunder:8,inferno:6,fire:6,stormshot:8})[a.kind]??-1;
}
export function makeProjectileArt(root){
 const g=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
 const cells=new Float32Array(MAX_SHOTS),cell=new T.InstancedBufferAttribute(cells,1);cell.setUsage(T.DynamicDrawUsage);g.setAttribute('cell',cell);
 const tex=new T.TextureLoader().load(new URL('../art/shot-atlas.webp',import.meta.url).href,()=>ready=true,undefined,()=>ready=false);tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;
 let ready=false;
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{atlas:{value:tex}},
  vertexShader:`attribute float cell; varying vec2 vAtlas; void main(){
    float col=mod(cell,6.0),row=floor(cell/6.0);
    vAtlas=vec2((col+uv.x)/6.0,(4.0-row+uv.y)/5.0);
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);
  }`,
  fragmentShader:`uniform sampler2D atlas;varying vec2 vAtlas;void main(){
    vec4 c=texture2D(atlas,vAtlas);if(c.a<.025)discard;gl_FragColor=c;
    #include <colorspace_fragment>
  }`
 });
 const mesh=new T.InstancedMesh(g,material,MAX_SHOTS);mesh.name='painted-projectiles';mesh.count=0;mesh.frustumCulled=false;mesh.renderOrder=3;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(mesh);
 const obj=new T.Object3D();
 return {reset(){mesh.count=0;},draw(a,t){
   const index=projectileArtIndex(a);if(index<0||!ready||mesh.count>=MAX_SHOTS)return false;
   const scale=a.size*(a.enemy?3.65:4.5);
   // Image axis points along local +Z, so every direction follows simulation.
   obj.position.set(a.x,a.y+.045,a.z);
   obj.rotation.set(0,a.kind==='boomerang'&&!a.enemy?t*12:a.yaw,0);
   obj.scale.set(scale,1,scale*(a.enemy?1.16:1.3));obj.updateMatrix();
   const i=mesh.count++;mesh.setMatrixAt(i,obj.matrix);cells[i]=index;return true;
 },flush(){mesh.instanceMatrix.needsUpdate=true;cell.needsUpdate=true;},mesh};
}
