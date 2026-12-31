// Actual 3D chart: lightweight island miniatures, real enemy sculpts and a
// continuous safe-water sailing path. The islands are separate meshes, not icons.
import * as T from '../lib/three.module.js';
import { BIOMES,groupStage,stageRoster,voyageBoss,mapStops } from './voyage.js';
import { islands } from './islands.js';
import { makeEnemy } from './creatures.js';
import { bake } from './hero.js';
const TAU=Math.PI*2,{sin,cos,hypot}=Math;
const colors={wood:0x9e613b,plank:0xdfad70,cream:0xffedc4,green:0x4ba862,stone:0x6d7a91,gold:0xf4c45b,blue:0x266c9b,ice:0xa3eaff,snow:0xf3faff,lava:0xff702c};
function add(g,geo,c,x,y,z,sx=1,sy=sx,sz=sx,ry=0,rz=0){
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,roughness:.62}));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(0,ry,rz);g.add(m);return m;
}
const ball=(g,c,x,y,z,w,h=w,d=w)=>add(g,new T.SphereGeometry(1,11,8),c,x,y,z,w,h,d);
const box=(g,c,x,y,z,w,h,d,ry=0)=>add(g,new T.BoxGeometry(),c,x,y,z,w,h,d,ry);
const cone=(g,c,x,y,z,w,h,d=w,ry=0,rz=0)=>add(g,new T.ConeGeometry(1,2,7),c,x,y,z,w,h,d,ry,rz);
const cylinder=(g,c,x,y,z,w,h,d=w)=>add(g,new T.CylinderGeometry(1,1,1,12),c,x,y,z,w,h,d);
const crystal=(g,c,x,y,z,w,h,d=w,ry=0)=>add(g,new T.OctahedronGeometry(1),c,x,y,z,w,h,d,ry);
const seed=n=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/2**32);
function terrain(g,r,index,stop,theme){
 const N=48,p=[0,.18,0],c=[],idx=[],color=new T.Color(theme.floor);
 c.push(color.r,color.g,color.b);
 for(let row=1;row<=5;row++){
  const scale=[.38,.72,.88,1,.96][row-1],y=[.18,.13,.01,-.19,-.52][row-1];
  for(let j=0;j<N;j++){
   const a=j*TAU/N,shape=1+.075*sin((3+stop)*a+index*.91)+.045*cos(7*a+index);
   const x=sin(a)*r*scale*shape,z=cos(a)*r*scale*shape*(stop===4?.93:1.02);
   p.push(x,y-(row===5?.12*cos(a*5):0),z);
   const col=new T.Color(row<4?theme.floor:row===4?theme.rock:theme.rock).multiplyScalar((row<4?1.02:.83)+.065*sin(a*5+stop));
   c.push(col.r,col.g,col.b);
   const k=1+(row-1)*N+j,l=1+(row-1)*N+(j+1)%N;
   if(row===1)idx.push(0,k,l);else idx.push(k-N,k,l,k-N,l,l-N);
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(c,3));geo.setIndex(idx);geo.computeVertexNormals();const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,side:T.DoubleSide});g.add(new T.Mesh(geo,mat));
}
function foliage(g,k,x,z,s,theme,rand){
 const {wood,green,cream,snow,ice,gold,stone,lava}=colors;
 if(k==='shore'||k==='tropic'||k==='reef'){
   if(k==='reef'){for(let j=0;j<4;j++){ball(g,j%2?0xff8c83:theme.trim,x+(j-1.5)*s*.19,.37+s*.17*j,z,s*.16,s*.47,s*.13);ball(g,0xf8b3a6,x+(j-1.5)*s*.19,.55+s*.17*j,z,s*.15);}return;}
   cylinder(g,wood,x,.6*s,z,.10*s,1.2*s);for(let j=0;j<6;j++){
     const a=j*TAU/6;const m=ball(g,j%2?0x5dbd65:green,x+sin(a)*.32*s,1.28*s,z+cos(a)*.32*s,.20*s,.095*s,.54*s);m.rotation.y=a;m.rotation.x=.2;
   }
 }else if(k==='woods'||k==='wetland'||k==='bamboo'){
   if(k==='bamboo'){for(let j=0;j<3;j++){cylinder(g,0x5ca651,x+(j-1)*.24*s,.64*s,z,.065*s,1.28*s);for(let q=1;q<4;q++)cylinder(g,0x9ed27b,x+(j-1)*.24*s,q*.29*s,z,.082*s,.04*s);ball(g,0x51ad62,x+(j-1)*.25*s,.96*s,z,.24*s,.10*s,.09*s);}return;}
   if(k==='wetland'){cylinder(g,0x4fa16f,x,.13,z,.38*s,.07);for(let j=0;j<5;j++)ball(g,0xf189b1,x+sin(j*TAU/5)*.18*s,.23,z+cos(j*TAU/5)*.18*s,.12*s,.16*s,.12*s);return;}
   cylinder(g,wood,x,.46*s,z,.10*s,.91*s);ball(g,theme.trim,x,1.02*s,z,.43*s,.56*s,.40*s);ball(g,green,x+.18*s,1.21*s,z,.26*s,.32*s,.27*s);
 }else if(k==='desert'||k==='oasis'){
   if(k==='oasis'){foliage(g,'tropic',x,z,s,theme,rand);return;}
   cylinder(g,0x519a59,x,.59*s,z,.135*s,1.07*s);ball(g,0x519a59,x,1.14*s,z,.135*s);cylinder(g,0x69b45d,x+.22*s,.71*s,z,.09*s,.55*s);ball(g,0x69b45d,x+.22*s,.96*s,z,.09*s);box(g,0x519a59,x+.11*s,.52*s,z,.27*s,.15*s,.17*s);
 }else if(k==='snow'||k==='ice'){
   if(k==='ice'){crystal(g,ice,x,.45*s,z,.30*s,.88*s,.34*s,.5);crystal(g,snow,x+.27*s,.36*s,z+.14*s,.19*s,.57*s,.20*s,.3);return;}
   cylinder(g,wood,x,.34*s,z,.08*s,.67*s);for(let j=0;j<3;j++){cone(g,0x477f85,x,(.55+j*.32)*s,z,(.40-j*.09)*s,.32*s);cone(g,snow,x,(.64+j*.32)*s,z,(.31-j*.072)*s,.23*s);}
 }else if(k==='lava'){
   crystal(g,0x655061,x,.28*s,z,.29*s,.48*s,.30*s,rand()*TAU);
   crystal(g,rand()>.5?lava:gold,x+.22*s,.47*s,z,.15*s,.64*s,.14*s,.45);
 }else {const c=theme.trim;crystal(g,c,x,.51*s,z,.30*s,.88*s,.28*s,.2);crystal(g,0xa7e1ff,x+.27*s,.29*s,z+.14*s,.18*s,.50*s,.18*s,.5);}
}
function landmark(g,biome,theme,x,z,s,stop){
 const C=colors,kind=biome.kind,L=biome.landmark;
 if(stop===4){
   // Unique silhouette, purpose-built captain's fortress for its native zone.
   if(kind==='lava'){cone(g,theme.rock,x,1.05*s,z,.95*s,.92*s);cylinder(g,C.lava,x,1.79*s,z,.28*s,.20*s);for(let j=0;j<5;j++)crystal(g,C.lava,x+sin(j*TAU/5)*.70*s,.78*s,z+cos(j*TAU/5)*.70*s,.13*s,.48*s);}
   else if(kind==='ice'||kind==='snow'||kind==='crystal'||kind==='sky'){for(let i=0;i<5;i++)crystal(g,i%2?theme.trim:0xc8eaff,x+sin(i*TAU/5)*.58*s,.73*s,z+cos(i*TAU/5)*.58*s,.27*s,1.25*s,.28*s,i);crystal(g,0xe8f9ff,x,1.10*s,z,.35*s,1.49*s,.34*s);}
   else if(kind==='desert'||kind==='oasis'){for(let j=0;j<4;j++)box(g,j%2?0xd8995a:0xefc067,x,.22*s+j*.28*s,z,(1.7-j*.39)*s,.31*s,(1.7-j*.39)*s);crystal(g,C.gold,x,1.46*s,z,.18*s,.24*s);}
   else if(kind==='woods'||kind==='wetland'||kind==='bamboo'){cylinder(g,0x865b36,x,.70*s,z,.52*s,1.35*s);for(let j=0;j<5;j++)ball(g,j%2?theme.trim:0x6cba70,x+sin(j*TAU/5)*.54*s,1.32*s,z+cos(j*TAU/5)*.54*s,.42*s,.40*s,.41*s);ball(g,C.gold,x,1.63*s,z,.15*s);}
   else{cylinder(g,0xf5eaca,x,.65*s,z,.55*s,1.1*s);cylinder(g,0xca5d47,x,1.23*s,z,.64*s,.15*s);cone(g,C.blue,x,1.55*s,z,.65*s,.42*s);for(let i=0;i<3;i++)box(g,0x375877,x+(i-1)*.40*s,.6*s,z+.45*s,.23*s,.33*s,.09*s);}
   return;
 }
 if(['fener','yelken','gemi'].includes(L)){
   if(L==='fener'){for(let j=0;j<4;j++)cylinder(g,j%2?0xf6f2df:0xd65544,x,(j+.5)*.25*s,z,.25*s,.26*s);cone(g,C.blue,x,1.17*s,z,.34*s,.24*s);ball(g,C.gold,x,1.09*s,z,.085*s);}
   else{box(g,C.wood,x,.28*s,z,.67*s,.32*s,.49*s);cylinder(g,C.wood,x,.67*s,z,.045*s,.78*s);box(g,0xffe6b0,x+.14*s,.74*s,z,.37*s,.50*s,.06*s);}
 }else if(['piramit','harabe','pazar'].includes(L)){
   for(let j=0;j<3;j++)box(g,j%2?0xd69c5d:0xefc57c,x,(.18+j*.22)*s,z,(1.1-j*.25)*s,.23*s,(1.1-j*.25)*s);if(L==='pazar')box(g,0xbc624d,x,.92*s,z,.65*s,.12*s,.63*s);
 }else if(L==='mantar'||L==='kovan'){
   cylinder(g,C.cream,x,.40*s,z,.19*s,.70*s);ball(g,L==='mantar'?0xf17550:0xdd9f3a,x,.70*s,z,.48*s,.25*s,.47*s);for(let j=0;j<4;j++)ball(g,C.cream,x+sin(j*TAU/4)*.27*s,.84*s,z+cos(j*TAU/4)*.27*s,.09*s);
 }else if(kind==='lava'||kind==='ice'||kind==='crystal'||kind==='sky'){foliage(g,kind,x,z,s*1.35,theme,()=>.6);}
 else foliage(g,kind,x,z,1.2*s,theme,()=>.7);
}
function sea(theme){
 const geo=new T.PlaneGeometry(120,120).rotateX(-Math.PI/2);
 const mat=new T.ShaderMaterial({uniforms:{t:{value:0},base:{value:new T.Color(theme.sea)},foam:{value:new T.Color(theme.light)},detail:{value:0}},
  vertexShader:'varying vec2 pos;void main(){pos=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 base,foam;uniform float t,detail;varying vec2 pos;void main(){float a=sin(pos.y*2.0+t*.70+sin(pos.x*.8));float b=cos(pos.x*3.7-pos.y*1.2-t*.35);float s=.5+.5*a,s2=s*s,s4=s2*s2;float wave=s4*s4*s*smoothstep(.2,.9,b);vec3 col=base*(.90+.07*a+.034*b);col=mix(col,foam,wave*(.24+.20*detail));gl_FragColor=vec4(col,1.); #include <colorspace_fragment> }'.replace(' #include','\n#include').replace(' }','\n}'),
 });
 const m=new T.Mesh(geo,mat);m.position.y=-.55;return m;
}
function islet(index,stop,group,theme,biome){
 const o=new T.Group(),p=mapStops[stop],r=p.r,rand=seed(6385+index*39+stop*619);o.position.set(p.x,0,p.z);
 const ground=new T.Group();terrain(ground,r,index,stop,theme);o.add(ground);
 const decor=new T.Group();o.add(decor);
 for(let j=0;j<8+stop;j++){
   let a=TAU*j/(8+stop)+rand()*.24;
   // Keep the center for the actual enemy preview and the inner edge dock clear.
   const inner=stop===4?0: p.x<0?Math.PI/2:-Math.PI/2;
   if(stop<4&&Math.abs(Math.atan2(sin(a-inner),cos(a-inner)))<.38)continue;
   const radius=r*(.66+rand()*.10);foliage(decor,biome.kind,sin(a)*radius,cos(a)*radius,.65+rand()*.35,theme,rand);
 }
 landmark(decor,biome,theme,0,-r*.58,stop===4?1.22:.69,stop);
 // Actual wooden dock on the channel side, attached to shoreline.
 const dx=p.dx-p.x,dz=p.dz-p.z,a=Math.atan2(dx,dz),len=hypot(dx,dz);
 for(let j=0;j<6;j++){const d=len-.65+j*.12;box(decor,colors.plank,sin(a)*d,-.06,cos(a)*d,.73,.11,.19,a);}
 for(let s of [-1,1])cylinder(decor,colors.wood,sin(a)*len+cos(a)*.34,.08,cos(a)*len-sin(a)*.34,.065,.39);
 bake(decor);
 const roster=stop===4?[voyageBoss(groupStage(group,4))]:stageRoster(groupStage(group,stop));
 const models=[];
 for(let j=0;j<roster.length;j++){
   const m=makeEnemy(roster[j],stop===4?Math.floor(group/30):0);
   const angle=roster.length===1?0:(j/(roster.length-1)-.5)*2.15;
   m.position.set(roster.length===1?0:sin(angle)*r*.46,.20,roster.length===1?.29:cos(angle)*r*.48-r*.38);
   m.scale.setScalar(stop===4?1.28:.61+stop*.035);m.rotation.y=roster.length===1?-.15:-angle*.18;
   o.add(m);models.push(m);
 }
 return {o,models,owned:[...ground.children,...decor.children]};
}
export function sailPath(from,to){
 const pts=[{...from},{x:0,z:from.z},{x:0,z:to.z},{...to}];
 return pts.filter((p,i)=>!i||hypot(p.x-pts[i-1].x,p.z-pts[i-1].z)>.025);
}
export function pathPoint(pts,progress){
 const distances=pts.slice(1).map((p,i)=>hypot(p.x-pts[i].x,p.z-pts[i].z));
 const total=distances.reduce((a,b)=>a+b,0);if(!total)return {...pts[0],yaw:0};
 let d=Math.max(0,Math.min(1,progress))*total;
 for(let i=0;i<distances.length;i++){
   const len=distances[i];if(d<=len||i===distances.length-1){const a=pts[i],b=pts[i+1],q=Math.min(1,d/len);return{x:a.x+(b.x-a.x)*q,z:a.z+(b.z-a.z)*q,yaw:Math.atan2(b.x-a.x,b.z-a.z)};}d-=len;
 }
}
export function makeArchipelago(index,group){
 const biome=BIOMES[index],theme=islands[index],root=new T.Group(),water=sea(theme);root.add(water);
 const nodes=mapStops.map((_,j)=>islet(index,j,group,theme,biome));for(const p of nodes)root.add(p.o);
 // Build only one draw batch per actual shared sculpt part. Original
 // model rigs remain intact in detached scene graphs so animation and
 // authored geometry are exactly the same, not substitutes or reduced LODs.
 const previewGroups=[],previewBatches=new Map();
 for(const n of nodes){
   const helper=new T.Group();helper.position.copy(n.o.position);
   helper.updateMatrixWorld(true);previewGroups.push(helper);
   for(const model of n.models){
     helper.add(model);model.updateMatrixWorld(true);
     for(const part of model.previewParts){
       let record=previewBatches.get(part.geometry);
       if(!record){record={parts:[],material:part.material};previewBatches.set(part.geometry,record);}
       record.parts.push(part);
     }
   }
 }
 for(const [geometry,record] of previewBatches){
   const batch=new T.InstancedMesh(geometry,record.material,record.parts.length);
   batch.instanceMatrix.setUsage(T.DynamicDrawUsage);batch.count=record.parts.length;batch.frustumCulled=false;
   record.mesh=batch;root.add(batch);
 }
 const deco=new T.Group();root.add(deco);
 // Buoy trail follows the open center channel.
 for(let j=0;j<17;j++){const z=13-j*1.16;ball(deco,j%3?0xfff6df:0xffcc5e,0,-.43,z,.14,.11,.14);}
 bake(deco);const owned=[water,...nodes.flatMap(n=>n.owned),...deco.children];
 for(const n of owned){n.matrixAutoUpdate=false;n.updateMatrix();}
 root.userData.qualityDetail=q=>water.material.uniforms.detail.value=q;
 root.userData.animate=t=>{
   water.material.uniforms.t.value=t;
   for(const n of nodes)for(const m of n.models){m.userData.animate(t,false);m.updateMatrixWorld(true);}
   for(const {parts,mesh} of previewBatches.values()){
     for(let i=0;i<parts.length;i++)mesh.setMatrixAt(i,parts[i].matrixWorld);
     mesh.instanceMatrix.clearUpdateRanges();mesh.instanceMatrix.addUpdateRange(0,parts.length*16);mesh.instanceMatrix.needsUpdate=true;
   }
 };
 root.userData.animate(0);
 root.userData.dispose=()=>{for(const n of owned){n.geometry.dispose();n.material.dispose();}for(const {mesh} of previewBatches.values())mesh.dispose();previewBatches.clear();};
 root.userData.archipelago=true;
 const state={root,nodes,group,selected:null,position:{x:0,z:15.1,yaw:Math.PI},route:null,progress:1,duration:1,arrived:true};
 state.reset=()=>{state.selected=null;state.position={x:0,z:15.1,yaw:Math.PI};state.route=null;state.progress=1;state.duration=1;state.arrived=true;};
 state.dock=stop=>{const p=mapStops[stop];if(!p)return;state.position={x:p.dx,z:p.dz,yaw:Math.PI};state.selected=stop;state.route=null;state.progress=1;state.arrived=true;};
 state.select=stop=>{
   if(stop===state.selected&&state.arrived)return;
   if(stop===state.selected&&state.route)return;
   const p=mapStops[stop];state.selected=stop;state.route=sailPath(state.position,{x:p.dx,z:p.dz});
   const length=state.route.slice(1).reduce((n,q,i)=>n+hypot(q.x-state.route[i].x,q.z-state.route[i].z),0);
   state.duration=Math.max(.55,Math.min(2.5,length/8.4));state.progress=length<.10?1:0;state.arrived=state.progress>=1;
 };
 state.tick=dt=>{
  if(!state.arrived){const u=Math.min(1,state.progress+dt/state.duration);state.progress=u;state.position=pathPoint(state.route,u*u*(3-2*u));state.arrived=u>=1;}
  return state.position;
 };
 return state;
}
