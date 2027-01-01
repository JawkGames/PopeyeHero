import * as T from '../lib/three.module.js';
import { GLTFLoader } from '../lib/GLTFLoader.js';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';

import { studioMaterial, sides, V } from './sculpt.js';
import { hand } from './hands.js';
import { tailor } from './tailor.js';

const pi = Math.PI,
  dark = 0x172748,
  red = 0xf33a34,
  gold = 0xffb727,
  blue = 0x2161c0,
  white = 0xfffaf1;
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
export function part(g, geo, col, x = 0, y = 0, z = 0) {
  let m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: col, roughness: 0.55 }));
  g.add(m);
  m.position.set(x, y, z);
  return m;
}
export function ball(g, c, x, y, z, w, h = w, d = w, n = 16) {
  const m = part(g, new T.SphereGeometry(1, n, Math.round(n * 0.67)), c, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
export function drum(g, c, x, y, z, a, b, h, n = 24) {
  return part(g, new T.CylinderGeometry(a, b, h, n), c, x, y, z);
}
export function ring(g, c, x, y, z, r, t, arc = pi * 2) {
  return part(g, new T.TorusGeometry(r, t, 8, 32, arc), c, x, y, z);
}
export function cord(g, c, t, ...ps) {
  const path = new T.CatmullRomCurve3(ps.map((v) => new T.Vector3(...v)));
  return part(g, new T.TubeGeometry(path, Math.max(8, ps.length * 4), t, 7), c);
}
export function anchor(g, c = gold) {
  ring(g, c, 0, 0.69, 0, 0.16, 0.075);
  cord(g, c, 0.095, [0, 0.51, 0], [0, -0.72, 0]);
  cord(g, c, 0.079, [-0.36, 0.28, 0], [0.36, 0.28, 0]);
  cord(g, c, 0.102, [-0.65, -0.28, 0], [-0.48, -0.55, 0], [0, -0.75, 0], [0.48, -0.55, 0], [0.65, -0.28, 0]);
  for (let s of [-1, 1]) {
    drum(g, c, s * 0.64, -0.23, 0, 0.025, 0.21, 0.35, 5).rotation.z = -s * 0.25;
    ball(g, c, s * 0.36, 0.28, 0, 0.08);
  }
}
export function bake(g) {
  // Keep the original indexed topology, vertex normals, winding and colors.
  // Previous baking expanded every indexed triangle into 3 vertices, then
  // abandoned all temporary geometries and source materials.
  const pieces=[],ownedGeometry=new Set(),ownedMaterial=new Set();
  g.updateWorldMatrix(true,true);
  const inv=g.matrixWorld.clone().invert(),transform=new T.Matrix4();
  g.traverse(m=>{
    if(!m.isMesh)return;
    const a=m.geometry.clone(),p=a.attributes.position;
    if(!a.index)a.setIndex(Array.from({length:p.count},(_,i)=>i));
    a.applyMatrix4(transform.multiplyMatrices(inv,m.matrixWorld));a.deleteAttribute('uv');
    const vs=new Float32Array(p.count*3),color=m.material.color;
    for(let i=0;i<vs.length;i+=3){vs[i]=color.r;vs[i+1]=color.g;vs[i+2]=color.b;}
    a.setAttribute('color',new T.BufferAttribute(vs,3));
    pieces.push(a);ownedGeometry.add(m.geometry);ownedMaterial.add(m.material);
  });
  const merged=mergeGeometries(pieces);if(!merged)throw Error('Invalid static bake geometry');
  g.clear();
  for(const a of pieces)a.dispose();for(const a of ownedGeometry)a.dispose();for(const m of ownedMaterial)m.dispose();
  merged.computeBoundingBox();merged.computeBoundingSphere();
  const baked=new T.Mesh(merged,new T.MeshStandardMaterial({roughness:.62,vertexColors:true}));
  baked.matrixAutoUpdate=false;baked.updateMatrix();g.add(baked);
}
export const outfits = [
  ['Güverte', 0, dark, blue, red, white],
  ['Mercan', 6, 0x087f95, 0x0b3860, 0xff8130, 0xfff7d8],
  ['Orman', 30, 0x246848, 0x634339, 0xffc316, 0xa2dd47],
  ['Kum fırtınası', 65, 0xfb9d22, 0x563747, 0xb52818, 0xffeb93],
  ['Kutup', 105, 0xd8f6ff, 0x20406d, 0x00baff, 0x91d8ff],
  ['Kızıl kaptan', 150, 0xa31c3d, 0x2c1d41, 0xffbd19, 0xff6935],
  ['Galaksi', 200, 0x583b9e, 0x191b53, 0x01e7ce, 0xbe9fff],
  ['Altın amiral', 300, 0x141c34, 0x1f2953, 0xf6b522, 0xffca2a],
];

// Headwear is sculpted in the neck's local frame (+Z is the face).
// Rotate around the fitted crown seat, not the neck origin: a negative
// X angle lifts the front brim and lowers the rear. Keep full-face
// protective helmet gaskets registered to the actual GLB head.
const hatFit=[
  // width, crown height, depth, backward tilt, roll correction, lift, rear offset
  [.90,.90,.93,-.19,-.075,.010,-.036], // sailor
  [.96,.94,.96,-.19,-.025,.022,-.038], // guard
  [.96,.96,.96,-.15,0,.030,-.027],    // engineer / goggles
  [.97,.95,.96,-.16,0,.030,-.032],   // open dive cap
  [.90,.86,.93,-.14,0,.018,-.036],    // pirate / bandana
  null,                              // fur cap: front trim fitted in sculpt
  [.94,.94,.95,-.19,-.070,.020,-.035],// storm
  [.93,.95,.94,-.16,0,.022,-.033],    // inferno
  null,                              // cosmic helmet
  [.93,.94,.95,-.19,-.065,.023,-.036],// berserker
  [.94,.95,.93,-.17,-.065,.023,-.031],// vampire
  null,                              // ironclad helmet
  [.92,.93,.94,-.20,-.070,.024,-.038],// treasurer
  [.95,.95,.95,-.17,-.06,.025,-.03], // acrobat
  [.90,.87,.93,-.14,0,.017,-.035],    // tidekeeper
];
export function fitHeadwear(geometry,id){
  const rise=[8,11].includes(id)?0:[4,14].includes(id) ? .181 : id===10 ? .138 : .154;
  geometry.translate(0,rise,0);
  const fit=id>=15? ({16:[.96,.96,.97,-.10,0,.022,-.025],18:[.97,.94,.96,-.13,0,.018,-.025],19:[.95,.93,.96,-.12,0,.024,-.03],20:[.94,.94,.95,-.14,0,.025,-.033],21:[.96,.94,.96,-.13,0,.024,-.027],22:[.93,.93,.94,-.16,0,.029,-.035],24:[.91,.91,.93,-.12,0,.027,-.03],25:[.96,.95,.96,-.12,0,.03,-.024],26:[.96,.95,.96,-.11,0,.025,-.025],29:[.92,.93,.94,-.15,0,.025,-.035]})[id]||[.96,.95,.96,-.11,0,.022,-.025]:hatFit[id];
  if(!fit)return geometry;
  const [w,h,d,pitch,roll,lift,back]=fit;
  const seat=.80;
  return geometry.translate(0,-seat,0).scale(w,h,d).rotateZ(roll).rotateX(pitch)
    .translate(0,seat+lift,back);
}

export async function makeHero() {
  const {scene:face}=await new GLTFLoader().loadAsync(new URL('../art/popeye-kafa.glb',import.meta.url).href);
  return rigHero(face);
}

export function rigHero(face){
  const root=new T.Group(),body=group(root,0,1.49),neck=group(body,0,1.035,.016);
  face.traverse(m=>{
    if(!m.isMesh)return;
    m.material.side=T.FrontSide;
    m.material.normalScale.setScalar(.8);
    m.material.color.setHex(0xffebdf);
    m.material.roughness=.61;
  });
  face.scale.setScalar(.615);
  face.position.set(.022,-.185,.015);
  neck.add(face);
  const neckMesh=face.getObjectByName('kafa');
  let neckFit=()=>{};
  if(neckMesh?.isMesh){
    const g=neckMesh.geometry.clone(),p=g.attributes.position,n=g.attributes.normal;
    neckMesh.geometry=g;
    const baseP=p.array.slice(),baseN=n.array.slice(),fitP=baseP.slice(),extP=baseP.slice();
    p.setUsage(T.DynamicDrawUsage);n.setUsage(T.DynamicDrawUsage);
    const low=[];
    const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
    for(let i=0;i<p.count;i++){
      const j=i*3,y=baseP[j+1];
      if(y>=.34)continue;
      const u=Math.max(0,Math.min(1,y/.30)),blend=1-ease(u);
      // Tuck the baked rear cap of the neck inside the shirt, rather than
      // leaving a thin exposed seam along the nape on closed collars.
      const tuck=ease((-baseP[j+2]-.12)/.22)*(1-ease((y-.22)/.12));
      fitP[j+1]-=.038*tuck;extP[j+1]-=.038*tuck;
      fitP[j+2]+=.22*tuck;extP[j+2]+=.22*tuck;
      // The GLB already contains the throat. Extend only the bottom of its
      // existing skin into the V, leaving the jaw/face/texture untouched.
      extP[j]*=1-.91*blend**1.6;
      extP[j+1]-=.106*blend;
      extP[j+2]+=.608*blend;
      low.push([j,1-ease((y-.08)/.26)]);
    }
    const ranges=[];
    for(const [j] of low){const last=ranges.at(-1);if(last&&j-last.start-last.count<=192)last.count=j+3-last.start;else ranges.push({start:j,count:3});}
    p.array.set(fitP);g.computeVertexNormals();const fitN=g.attributes.normal.array.slice();
    p.array.set(extP);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
    const extN=g.attributes.normal.array.slice();
    p.array.set(baseP);g.attributes.normal.array.set(baseN);
    const q=new T.Quaternion(),v=V(),w=V(),n0=V(),n1=V();
    let previousOpen,previousPitch,previousYaw;
    neckFit=open=>{
      if(open===previousOpen&&neck.rotation.x===previousPitch&&neck.rotation.y===previousYaw)return;
      previousOpen=open;previousPitch=neck.rotation.x;previousYaw=neck.rotation.y;
      q.copy(neck.quaternion).invert();
      for(const [j,b] of low){
        const src=open?extP:fitP,nor=open?extN:fitN;
        v.fromArray(src,j);
        // Position the neckline in the torso frame while the upper throat
        // follows the turning head. Blend smoothly between both frames.
        w.copy(v).multiplyScalar(.615).add(face.position).applyQuaternion(q)
          .sub(face.position).divideScalar(.615);
        v.lerp(w,b).toArray(p.array,j);
        n0.fromArray(baseN,j);
        n0.lerp(n1.fromArray(nor,j),1-ease((baseP[j+1]-.27)/.07));
        n1.copy(n0).applyQuaternion(q);
        n0.lerp(n1,b).normalize().toArray(g.attributes.normal.array,j);
      }
      // Do not upload an entire high-detail head for only neckline vertices.
      for(const attr of [p,n]){attr.clearUpdateRanges();for(const range of ranges)attr.addUpdateRange(range.start,range.count);attr.needsUpdate=true;}
    };
  }

  const legs=[],arms=[],forearms=[],grips=[],batches=[],material=studioMaterial();
  const batch=(parent,name)=>{
    const mesh=new T.Mesh(new T.BufferGeometry(),material);
    mesh.name=name;parent.add(mesh);batches.push(mesh);
    return mesh;
  };
  // Pose the trouser and boot as one continuous sculpt with GPU knee/ankle
  // deformation. Upper and lower leg stay connected across every costume.
  const legPoseMaterials=[];
  function legMaterial(){
    const m=studioMaterial(),base=m.onBeforeCompile;
    const bend={value:0},ankle={value:0};
    m.onBeforeCompile=shader=>{
      base(shader);shader.uniforms.kneeFlex=bend;shader.uniforms.ankleFlex=ankle;
      const helpers=`uniform float kneeFlex;uniform float ankleFlex;
        vec3 gaitRotate(vec3 v,float t){float c=cos(t),s=sin(t);return vec3(v.x,c*v.y-s*v.z,s*v.y+c*v.z);}
        float gaitKnee(float y){return kneeFlex*smoothstep(.52,.92,-y);}
        float gaitAnkle(float y){return ankleFlex*smoothstep(1.06,1.29,-y);}`;
      shader.vertexShader=helpers+'\n'+shader.vertexShader
        .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=gaitRotate(objectNormal,gaitKnee(position.y)+gaitAnkle(position.y));')
        .replace('#include <begin_vertex>',`#include <begin_vertex>
          vec3 knee=vec3(0.,-.70,0.);float k=gaitKnee(position.y);
          transformed=knee+gaitRotate(transformed-knee,k);
          vec3 heel=knee+gaitRotate(vec3(0.,-1.18,0.)-knee,k);
          transformed=heel+gaitRotate(transformed-heel,gaitAnkle(position.y));`);
    };
    m.customProgramCacheKey=()=> 'jawk-leg-gait-v2';
    legPoseMaterials.push({bend,ankle});return m;
  }
  batch(body,'Jacket');batch(neck,'Headwear');
  for(const s of sides){
    const leg=group(body,s*.253,-.012);
    const arm=group(body,s*.517,.798,.012);
    const fore=group(arm,0,-.64,0);
    const grip=group(fore,0,-.811,0);
    grip.rotation.x=pi/2;
    legs.push(leg);arms.push(arm);forearms.push(fore);grips.push(grip);
    batch(leg,'TrouserBoot').material=legMaterial();batch(arm,'Sleeve');
    const mesh=batch(fore,'Fist');mesh.scale.x=s;fore.userData.skinMesh=mesh;
  }
  // Decoy and spectral actors share the same geometry objects. Swap buffers
  // in place and release the previous GPU allocation when changing class.
  let current='';
  const hands=new Map(),costumes=new Map();
  root.userData.costume=(style,dye=0)=>{
    const id=Number.isInteger(style)&&style>=0&&style<=29?style:0;
    const key=id+':'+(id?0:dye);
    if(current===key)return;
    let model=costumes.get(key);
    if(model){costumes.delete(key);costumes.set(key,model);}else{
      model=tailor(id,outfits[dye]||outfits[0]);fitHeadwear(model.hat,id);costumes.set(key,model);
      if(costumes.size>4){const old=costumes.keys().next().value;costumes.delete(old);}
    }
    const parts=[model.coat,model.hat];
    for(const [i,s] of sides.entries()){
      const variant=id===13||id===6||((id===11||id===9)&&s>0)?id:0;
      const handKey=variant*2+i;
      if(!hands.has(handKey))hands.set(handKey,hand(variant,s<0));
      parts.push(model.legs[i],model.arms[i],hands.get(handKey));
    }
    batches.forEach(({geometry:g},i)=>{
      const src=parts[i];
      if(g.index===src.index)return;
      g.dispose();g.userData=src.userData;g.index=src.index;g.attributes=src.attributes;
      g.boundingBox=null;g.boundingSphere=src.userData.bend?new T.Sphere(V(),1.1):null;
    });
    root.userData.costumeStyle=id;current=key;
    neckFit(id===0||id===13||id===21||id===24);
  };
  root.userData.uniform=dye=>root.userData.costume(0,dye);
  root.userData.costume(0);
  root.userData.grips=grips;root.userData.forearms=forearms;root.userData.legPose=legPoseMaterials;
  const basis=new T.Matrix4(),down=V(0,-1,0),x=V(),y=V(),z=V(),inv=new T.Quaternion();
  let phase=0;
  root.userData.pose=(time,dt,moving=false,firing=0,power=false,home=false,armed=false,dual=false,left=0,right=firing,roll=0,travelAngle=0,travelSpeed=1,aimLeft=0,aimRight=0)=>{
    phase+=dt*(moving?12*Math.max(.6,Math.min(2,travelSpeed)):4);
    const pace=moving?Math.sin(phase):0,breath=Math.sin(time*2.3);
    // Movement relative to body aim: sagittal steps forward/back, lateral
    // abduction for strafing. Do not rotate torso or weapon away from aim.
    const forward=Math.cos(travelAngle),sideways=Math.sin(travelAngle);
    body.position.y=1.49+(moving ? .045*Math.abs(pace):.011*breath);
    body.rotation.z=moving ? .043*pace-.065*sideways:.012*breath;
    body.rotation.x=(moving ? .06*forward:0)-firing*.25+roll;
    if(roll)body.position.y+=.15*Math.sin(Math.min(pi,roll*.5));
    neck.rotation.y=home ? .525+.097*Math.sin(time*1.9):.05*Math.sin(time*1.9);
    neck.rotation.x=home?-.038+.016*Math.cos(time*2):-.12;
    neckFit([0,13,21,24].includes(root.userData.costumeStyle));
    for(let i=0;i<2;i++){
      const s=sides[i],a=arms[i],fore=forearms[i],recoil=i?right:left;
      const step=moving?s*pace:0;
      const swing=moving?Math.max(0,s*Math.cos(phase)):0;
      const hipX=-step*.56*forward;
      // A sideways stride leads with the outer foot and follows with the
      // inner one. Bound inward travel so boots never cross under the hips.
      const lateral=step*.25*sideways;
      const hipZ=s*(home?.105:.115)+Math.max(-.12,Math.min(.29,lateral*s))*s;
      const knee=swing*(.36+.12*Math.abs(forward));
      legs[i].rotation.set(roll?-.97:hipX,roll||!moving?0:sideways*.48,roll?0:hipZ);
      legs[i].position.y=-.012+(roll?0:swing*.095);
      legPoseMaterials[i].bend.value=roll?.45:knee;
      legPoseMaterials[i].ankle.value=roll?0:-hipX-knee*.82+swing*.15;

      a.rotation.order='XYZ';
      grips[i].rotation.set(pi/2,0,0);
      if(roll){
        a.rotation.set(-1.10,0,s*.17);fore.rotation.set(-.8,0,0);
      }else if(armed&&(i===1||dual)){
        // Rotate the entire shoulder/forearm/held launcher as one linked chain.
        a.rotation.set(-.72-recoil*.42,dual?(i?aimRight:aimLeft):0,s*.19,'YXZ');
        fore.rotation.set(-.85-recoil*1.1,0,-s*.06);
        grips[i].rotation.x+=recoil*.5;
      }else if(home){
        // Rest fists on the hips. Rotate the radius about its own axis to
        // present the back of each hand, rather than aiming both fists out.
        const relaxed=[9,10,11,12,13,14].includes(root.userData.costumeStyle);
        a.quaternion.setFromUnitVectors(down,y.set(s*(relaxed ? .676:.838),relaxed?-.707:-.519,.215).normalize());
        y.set(s*(relaxed ? .395:.658),relaxed ? .74:.544,-.326-.014*breath).normalize();
        x.set(.18,0,s);z.crossVectors(x,y).normalize();x.crossVectors(y,z);
        fore.quaternion.setFromRotationMatrix(basis.makeBasis(x,y,z)).premultiply(inv.copy(a.quaternion).invert());
      }else{
        a.rotation.set(-.27-s*pace*.46*forward,0,s*(power ? .78:.29)+s*pace*.15*sideways);
        fore.rotation.set(-.76+.12*pace*s,0,-s*.085);
      }
      fore.userData.skinMesh.geometry.userData.bend(fore);
    }
  };
  root.userData.pose(0,0);
  return root;
}
