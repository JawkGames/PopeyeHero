import * as T from '../lib/three.module.js';
import { GLTFLoader } from '../lib/GLTFLoader.js';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';

const pi = Math.PI,
  dark = 0x172748,
  red = 0xf33a34,
  gold = 0xffb727,
  skin = 0xeeb99a,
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
function roundedLathe(profile, segments=28) {
  // Three.js expects profiles bottom-to-top, otherwise triangles face inwards.
  const ordered=profile[0][1]>profile.at(-1)[1]?[...profile].reverse():profile;
  const curve=new T.SplineCurve(ordered.map(([x,y])=>new T.Vector2(x,y)));
  const points=curve.getPoints(profile.length*5).map(p=>new T.Vector2(Math.max(0,p.x),p.y));
  return new T.LatheGeometry(points,segments);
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
  const pieces = [];
  g.updateWorldMatrix(true, true);
  let inv = g.matrixWorld.clone().invert();
  g.traverse((m) => {
    if (!m.isMesh) return;
    let a = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    a.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    a.deleteAttribute('uv');
    let vs = new Float32Array(a.attributes.position.count * 3);
    for (let i = 0; i < vs.length; i += 3) m.material.color.toArray(vs, i);
    a.setAttribute('color', new T.BufferAttribute(vs, 3));
    pieces.push(a);
  });
  g.clear();
  g.add(new T.Mesh(mergeGeometries(pieces), new T.MeshStandardMaterial({ roughness: 0.62, vertexColors: true })));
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
export async function makeHero() {
  const loader=new GLTFLoader();
  const [headAsset,armAsset]=await Promise.all([
    loader.loadAsync(new URL('../art/popeye-kafa.glb',import.meta.url).href),
    loader.loadAsync(new URL('../art/popeye-forearm.glb',import.meta.url).href)
  ]);
  const face=headAsset.scene;
  let sourceArm,armMap;
  armAsset.scene.traverse(m=>{if(m.isMesh){sourceArm=m.geometry;armMap=m.material.map;}});
  if(!sourceArm)throw new Error('Popeye forearm geometry missing');
  // Reflect one indexed sculpt. Change winding as well as positions/normals,
  // so FrontSide rendering is correct for both hands.
  const armGeometry=[sourceArm.clone(),sourceArm];
  armGeometry[0].scale(-1,1,1);
  // The flexed free hand faces a different direction. Rotate its ink around
  // the surface, without mirroring the shape or changing the rig.
  const mirrorUV=armGeometry[0].attributes.uv;
  for(let i=0;i<mirrorUV.count;i++)mirrorUV.setX(i,mirrorUV.getX(i)+.26);
  mirrorUV.needsUpdate=true;
  const ix=armGeometry[0].index;
  for(let i=0;i<ix.count;i+=3){
    const b=ix.getX(i+1),c=ix.getX(i+2);ix.setX(i+1,c);ix.setX(i+2,b);
  }
  ix.needsUpdate=true;
  const armMaterial=new T.MeshStandardMaterial({color:skin,map:armMap,roughness:.62,vertexColors:true,side:T.FrontSide});
  face.traverse((m) => {
    if (m.isMesh) {
      m.material.side = T.FrontSide;
      m.material.normalScale.setScalar(0.8);
      m.material.color.setHex(0xf3e5d8);
      m.material.roughness=.72;
    }
  });
  const root = new T.Group(),
    body = group(root, 0, 1.12),
    torso = group(body),
    neck = group(body, 0, 0.95, 0.035);
  // Splayed shoes and flared trousers
  const legs = [],
    arms = [], forearms = [], grips = [];
  for (let s of [-1, 1]) {
    let leg = group(body, s * 0.235, -0.07);
    legs.push(leg);
    // A continuous tapered trouser mesh with a soft flared hem, no ball joints.
    const trouser = roundedLathe([
      [0,-0.82],[0.202,-0.82],[0.232,-0.77],[0.219,-0.63],[0.192,-0.38],
      [0.211,-0.12],[0.195,0.10],[0,0.15]
    ],28);
    part(leg,trouser,blue);
    ring(leg, 0x15489a, 0, -0.74, 0, 0.218, 0.017).rotation.x = pi/2;
    let boot = group(leg, 0, -0.88, 0.085);
    boot.rotation.y = s * 0.18;
    ball(boot, 0x11182c, 0, -0.092, 0.045, 0.267, 0.09, 0.398);
    ball(boot, 0x282f45, 0, -0.012, 0.04, 0.263, 0.173, 0.397);
    ball(boot, 0x28324a, 0, 0.074, -0.084, 0.238, 0.181, 0.208);
    bake(leg);
    let arm = group(body, 0.54 * s, 0.66, 0);
    arms.push(arm);
    // Shoulder/sleeve joins the torso; organic skin contours hide the elbow seam.
    ball(arm,dark,0,-0.095,0,0.258,0.315,0.267,24);
    part(arm,roundedLathe([
      [0,-0.41],[0.222,-0.41],[0.245,-0.36],[0.244,-0.13],[0.205,0.10],[0,0.15]
    ],28),dark);
    ring(arm, 0xffab20, 0, -0.36, 0, 0.228, 0.026).rotation.x = pi/2;
    ball(arm,skin,0,-0.49,0.02,0.171,0.20,0.178,24);
    bake(arm);
    const fore = group(arm, 0, -0.48, 0.02);
    forearms.push(fore);
    // A single smooth, watertight forearm–palm–finger sculpt. The fingers are
    // fused into the hand (not individual spheres) and the skin is opaque.
    const armMesh=new T.Mesh(armGeometry[s===-1?0:1],armMaterial);
    armMesh.name='ContinuousForearmFist';
    fore.add(armMesh);fore.userData.skinMesh=armMesh;
    const grip=group(fore,0,-0.768,0.015);
    grip.rotation.x=pi/2;
    grips.push(grip);
  }
  ball(torso, blue, 0, -0.05, 0, 0.458, 0.29, 0.34);
  ball(torso, dark, 0, 0.53, 0, 0.606, 0.604, 0.396, 24);
  drum(torso, dark, 0, 0.32, 0, 0.529, 0.438, 0.475).scale.z = 0.77;
  drum(torso, 0x402637, 0, 0.082, 0, 0.471, 0.468, 0.153).scale.z = 0.79;
  ball(torso, gold, 0, 0.08, 0.357, 0.16, 0.099, 0.044);
  ball(torso, 0x9e4524, 0, 0.08, 0.389, 0.091, 0.054, 0.025);
  for (let i = 0; i < 2; i++) ball(torso, gold, 0, 0.291 + i * 0.16, 0.389, 0.048, 0.048, 0.027);
  // One tapered neck emerging from the collar; the old separate round ball
  // intersected the scanned jaw. The scan's lower neck is recessed inside it.
  part(torso,roundedLathe([[0,.76],[.23,.76],[.24,.86],[.22,.96],[.205,1.06],[0,1.07]],32),skin).position.z=.035;
  // Sculpted split collar rather than a pale sphere below the chin.
  for(const side of [-1,1]){
    cord(torso,white,.052,[side*.17,.95,-.15],[side*.26,.91,.10],[side*.20,.86,.29],[side*.06,.81,.36]);
  }
  for (let s of [-1, 1]) {
    cord(
      torso,
      red,
      0.102,
      [s * 0.17, 0.917, -0.26],
      [s * 0.458, 0.867, -0.07],
      [s * 0.33, 0.801, 0.27],
      [0, 0.629, 0.39],
    );
    ball(torso, red, s * 0.107, 0.565, 0.429, 0.072, 0.143, 0.056).rotation.z = s * 0.78;
  }
  ball(torso, red, 0, 0.644, 0.429, 0.112, 0.093, 0.088);
  bake(torso);
  face.scale.setScalar(0.85);
  face.position.set(0.026, -0.25, 0.015);
  // Seat the lowest part of the scanned neck into the new shaped collar.
  face.traverse(m=>{
    if(!m.isMesh||m.name!=='kafa')return;
    const p=m.geometry.attributes.position;
    for(let i=0;i<p.count;i++)if(p.getY(i)<.18){
      const t=Math.max(0,p.getY(i)/.18);
      p.setX(i,p.getX(i)*(.78+.22*t));p.setZ(i,p.getZ(i)*(.8+.2*t));
    }
    p.needsUpdate=true;m.geometry.computeVertexNormals();
  });
  neck.add(face);
  let hat = group(neck, 0.01, 1.16, 0.004);
  hat.rotation.z = -0.11;
  hat.rotation.x = -0.065;
  ball(hat, white, 0, 0.178, -0.058, 0.744, 0.32, 0.717, 32);
  drum(hat, white, 0, 0.07, -0.01, 0.756, 0.651, 0.285, 40);
  ring(hat, white, 0, 0.195, -0.01, 0.734, 0.041).rotation.x = pi / 2;
  drum(hat, dark, 0, -0.024, -0.01, 0.681, 0.645, 0.119, 40);
  ball(hat, white, 0, 0.488, -0.065, 0.084, 0.043, 0.083);
  let badge = group(hat, 0, 0.128, 0.745);
  badge.scale.setScalar(0.14);
  ball(badge, dark, 0, 0, 0, 1.18, 1.18, 0.29, 24);
  ring(badge, gold, 0, 0, 0.158, 1.08, 0.073);
  anchor(group(badge, 0, 0, 0.31));
  bake(hat);
  // Store vertex ranges once. Changing uniform does not load or allocate new meshes.
  const dye = [];
  for (const part of [hat, torso, ...legs, ...arms]) {
    const attr = part.children[0].geometry.attributes.color;
    const keys = [dark, blue, red, white, 0x15489a];
    const channels = keys.map(() => []);
    const c = new T.Color();
    for (let i = 0; i < attr.count; i++) {
      const k = keys.indexOf(c.fromBufferAttribute(attr, i).getHex());
      if (k >= 0) channels[k].push(i);
    }
    dye.push({ attr, channels, part });
  }
  root.userData.uniform = (id) => {
    const [, , shirt, trousers, tie, cap] = outfits[id] || outfits[0];
    for (let { attr, channels, part } of dye) {
      const colors = [shirt, trousers, tie, part === hat ? cap : white, id ? trousers : 0x15489a];
      channels.forEach((indices, j) => {
        let c = new T.Color(colors[j]);
        for (let index of indices) attr.setXYZ(index, c.r, c.g, c.b);
      });
      attr.needsUpdate = true;
    }
  };
  // Tailored overlays stay on the same articulated rig. Each outfit has its
  // own silhouette, hat, chest construction, accessories and footwear.
  const wardrobes = [];
  const metal = 0x334557, ivory = 0xf8ebd7, leather=0x6d4025;
  const solid=(g,col,x,y,z,w,h,d)=>ball(g,col,x,y,z,w,h,d,24);
  const belt=(g,col,y,r=.51)=>{
    drum(g,col,0,y,0,r,r,.135,32).scale.z=.80;
    solid(g,gold,0,y,.43,.16,.105,.055);
    solid(g,metal,0,y,.475,.085,.052,.025);
  };
  const coat=(g,col,low=-.13,top=.95,width=.62)=>{
    const mesh=part(g,roundedLathe([[0,low],[width*.77,low],[width*.86,low+.12],[width*.79,.20],[width*.92,.48],[width,.66],[width*.82,.82],[.30,top],[0,top]],32),col);
    mesh.scale.z=.71;return mesh;
  };
  const seam=(g,col,ys=.66)=>cord(g,col,.028,[0,ys,.45],[0,.28,.46],[0,-.12,.40]);
  const cap=(g,col,band,peak=true)=>{
    solid(g,col,0,1.52,-.055,.73,.235,.71);
    drum(g,col,0,1.38,0,.70,.66,.20,40);
    drum(g,band,0,1.28,0,.675,.66,.12,40);
    if(peak)solid(g,band,0,1.265,.49,.55,.055,.40);
    solid(g,gold,0,1.38,.685,.10,.095,.035);
  };
  const paddedArm=(g,col,trim)=>{
    solid(g,col,0,-.07,0,.31,.29,.32);
    ring(g,trim,0,-.28,0,.255,.027).rotation.x=pi/2;
  };
  const bootCuff=(g,col,trim)=>{
    drum(g,col,0,-.58,0,.25,.24,.36,24);
    ring(g,trim,0,-.41,0,.247,.032).rotation.x=pi/2;
  };
  const lapels=(g,col)=>{
    for(let side of [-1,1])cord(g,col,.066,[side*.23,.89,.19],[side*.40,.72,.37],[side*.12,.44,.47]);
  };
  const crystal=(g,col,x,y,z,r)=>{
    const m=part(g,new T.OctahedronGeometry(r),col,x,y,z);
    m.scale.y=1.55;
  };
  for(let id=1;id<=14;id++){
    const top=group(body),head=group(neck,0,-.14,0),aa=arms.map(a=>group(a)),ff=forearms.map(a=>group(a)),ll=legs.map(a=>group(a));
    const col=[0,0x536a44,0xc27532,0x167d8c,0x8d2534,0x294c76,0x3047a4,0x76243a,0x432a79,0x98532c,0x442438,0x374f67,0x23705d,0x654fa3,0x177d95][id];
    const trim=[0,0xe6b45b,0xffca36,0x52e2dc,0xf3bc50,0xbfe8ff,0xffd433,0xff9d2b,0x38d6ee,0xe7b061,0xc44953,0xe6ba77,0xffcc65,0x85dcea,0xbfe9df][id];
    if(id===1){ // Reinforced harbor guard: vest, peaked field cap, cartridge belt, high boots.
      coat(top,col,-.18,.92);belt(top,leather,.03);
      for(let side of [-1,1]){
        solid(top,0x405435,side*.30,.51,.43,.20,.14,.09);
        cord(top,0xbd9253,.048,[side*.42,.83,.26],[side*.29,.39,.47],[side*.20,.07,.43]);
        for(let i=0;i<3;i++)drum(top,gold,side*(.18+i*.105),.13,.48,.037,.037,.17,12);
      }
      lapels(top,0xa6b47c);cap(head,col,metal);
      for(let side of [-1,1]){solid(top,0x324530,side*.37,.10,.37,.155,.15,.11);cord(top,0xc3a467,.021,[side*.49,.17,.43],[side*.32,.17,.49],[side*.26,.17,.43]);}
    }else if(id===2){ // Engineer: bib overalls, steel helmet, oversized goggles, tool pouch.
      coat(top,0x4e535b,-.12,.89);belt(top,leather,.02);
      solid(top,col,0,.47,.415,.42,.38,.105);
      for(let side of [-1,1]){
        cord(top,col,.084,[side*.36,.88,.17],[side*.28,.64,.38],[side*.27,.40,.49]);
        solid(top,gold,side*.27,.59,.51,.065,.065,.035);
      }
      solid(top,leather,.40,.09,.34,.19,.21,.11);
      solid(top,0x544b40,0,.46,-.36,.36,.35,.18);for(let n=0;n<3;n++)drum(top,gold,(n-1)*.13,.38,-.55,.05,.05,.29,12);
      solid(head,0xee9b29,0,1.53,-.055,.76,.31,.71);
      drum(head,0x856138,0,1.39,0,.72,.67,.13,36);
      for(let side of [-1,1]){
        ring(head,metal,side*.25,1.53,.61,.205,.055);
        solid(head,0x7fe2f4,side*.25,1.53,.625,.168,.168,.05);
      }
      cord(head,metal,.055,[-.15,1.53,.65],[.15,1.53,.65]);
    }else if(id===3){ // Copper diving hood open around the face and twin breathing tanks.
      coat(top,0x176a78,-.18,.96);belt(top,metal,.02);
      for(let side of [-1,1]){
        drum(top,0xb7874c,side*.29,.49,-.42,.18,.18,.83,24);
        ring(top,trim,side*.29,.70,-.42,.19,.032).rotation.x=pi/2;
        cord(top,metal,.07,[side*.30,.81,-.46],[side*.56,.77,-.14],[side*.47,.43,.33]);
      }
      solid(head,col,0,1.48,-.09,.78,.26,.74);
      for(let side of [-1,1])solid(head,0xc28b4b,side*.69,.93,-.05,.13,.34,.34);
      ring(head,0xc28b4b,0,1.33,.28,.67,.06).rotation.x=pi/2;
      ring(top,trim,0,.72,.44,.20,.04);solid(top,0x2fb1b7,0,.72,.46,.15,.15,.05);
    }else if(id===4){ // Long pirate coat, broad tricorn, diagonal leather sash.
      coat(top,col,-.28,.98,.64);lapels(top,trim);belt(top,leather,-.06);
      cord(top,0x953921,.115,[-.44,.84,.26],[-.23,.60,.45],[.19,.25,.47],[.42,.02,.31]);
      for(let side of [-1,1]) for(let i=0;i<3;i++)solid(top,gold,side*.24,.2+i*.18,.47,.045,.045,.026);
      solid(head,0x372837,0,1.47,-.09,.72,.25,.65);
      for(let side of [-1,1])solid(head,0x372837,side*.51,1.38,.01,.69,.12,.46).rotation.z=side*.31;
      cord(head,trim,.045,[-1.02,1.50,0],[-.48,1.45,.53],[0,1.39,.61],[.48,1.45,.53],[1.02,1.50,0]);
      crystal(head,gold,0,1.52,.62,.10);
      for(let side of [-1,1]) {
        solid(ll[side===1?1:0],col,0,-.09,-.18,.27,.39,.20);
        cord(ll[side===1?1:0],trim,.051,[-.17,-.28,-.25],[0,-.41,-.33],[.17,-.28,-.25]);
      }
    }else if(id===5){ // Polar explorer: padded winter parka, fur rim, short sculpted icy beard.
      coat(top,col,-.24,.97,.66);seam(top,0x7bbee2);belt(top,0x153c57,-.03);
      solid(top,ivory,0,.83,.20,.54,.19,.42);
      for(let y of [.14,.38,.60])cord(top,0x789fb9,.027,[-.48,y,.29],[-.18,y,.45],[.18,y,.45],[.48,y,.29]);
      solid(head,0x42739c,0,1.47,-.08,.76,.34,.71);
      for(let i=0;i<4;i++)solid(top,0x335b80,0,.14+i*.145,-.39,.43,.085,.105);
      for(let side of [-1,1])solid(top,ivory,side*.43,.04,.24,.13,.20,.13);
      for(let side of [-1,1]){
        solid(head,ivory,side*.66,1.10,-.05,.17,.38,.39);
        solid(head,0x42739c,side*.70,.85,-.11,.11,.21,.22);
      }
      for(let i=0;i<11;i++){
        const a=(i-5)*.17;solid(head,ivory,Math.sin(a)*.44,1.29+.04*Math.cos(a),Math.cos(a)*.64,.13,.12,.13);
      }
      for(let i=0;i<7;i++){const x=(i-3)*.105;solid(head,0xe4edf5,x,.19-.05*(1-Math.abs(i-3)/3),.42-Math.abs(x)*.3,.12,.19,.13);}
    }else if(id===6){ // Lightning armor: sculpted shoulder plates, chest conductor, winged cap.
      coat(top,col,-.18,.94,.65);belt(top,metal,.01);
      for(let side of [-1,1]){
        solid(top,trim,side*.50,.79,.01,.24,.20,.31);
        cord(top,trim,.053,[side*.40,.73,.30],[side*.25,.60,.45],[side*.31,.35,.44]);
      }
      cord(top,trim,.077,[.13,.81,.49],[-.14,.52,.51],[.11,.52,.51],[-.15,.25,.48]);
      solid(head,col,0,1.50,-.04,.72,.27,.68);drum(head,metal,0,1.32,0,.67,.65,.16,36);
      for(let side of [-1,1]){solid(head,trim,side*.71,1.49,-.03,.17,.37,.18).rotation.z=-side*.38;crystal(head,0xffed79,side*.71,1.70,-.03,.13);}
    }else if(id===7){ // Fire admiral: broad armored coat and flame-shaped medals, scorched helmet.
      coat(top,col,-.29,.98,.66);lapels(top,trim);belt(top,metal,-.03);
      for(let side of [-1,1]){
        solid(top,0x792b16,side*.43,.77,.05,.24,.20,.32);
        for(let i=0;i<3;i++)crystal(top,trim,side*(.29+i*.09),.93+.02*i,.1,.08);
      }
      for(let i=0;i<5;i++)crystal(top,i%2?0xe54f20:trim,(i-2)*.075,.61-Math.abs(i-2)*.07,.49,.09);
      cap(head,0x54212d,0x182739);crystal(head,trim,0,1.44,.70,.16);
      const cape=part(top,new T.SphereGeometry(1,28,20,0,pi*2,0,pi*.82),0x90222d,0,.30,-.40);
      cape.scale.set(.69,.83,.20);
      for(let side of [-1,1])cord(top,trim,.036,[side*.43,.84,-.28],[side*.59,.35,-.46],[side*.61,-.15,-.48]);
    }else if(id===8){ // Space suit: asymmetric protective panels, open-face orbital helmet and oxygen pack.
      coat(top,0x392e7a,-.18,.99,.65);belt(top,0x20234b,.01);
      solid(top,0x7c58af,0,.60,.37,.46,.26,.18);
      for(let side of [-1,1]){
        solid(top,0x58cfe5,side*.32,.60,.5,.07,.10,.045);
        drum(top,0x9b91cc,side*.18,.54,-.39,.15,.15,.73,24);
      }
      solid(head,0x4d3b96,0,1.48,-.16,.79,.32,.69);
      for(let side of [-1,1])solid(head,0x7465bd,side*.69,1.01,-.04,.16,.37,.38);
      solid(top,0x302556,0,.52,-.41,.46,.43,.24);
      cord(head,trim,.049,[-.68,1.15,.20],[-.47,1.43,.56],[0,1.50,.62],[.47,1.43,.56],[.68,1.15,.20]);
    }else if(id===9){ // Berserker sailor, bronze-and-fur mantle and riveted chest harness.
      coat(top,col,-.20,.96,.64);belt(top,0x593924,.02);
      for(let side of [-1,1]){
        for(let j=0;j<5;j++)solid(top,0xe0bb84,side*(.35+j*.035),.89-.065*j,.1,.16,.11,.28);
        solid(top,0x6d4233,side*.32,.55,.39,.19,.30,.11);
        cord(top,trim,.051,[side*.44,.80,.18],[side*.21,.50,.45],[side*.08,.14,.46]);
      }
      solid(head,0x6b4634,0,1.47,-.08,.74,.27,.69);drum(head,metal,0,1.34,0,.70,.67,.13,36);
      for(let s of [-1,1]){solid(head,ivory,s*.67,1.49,-.04,.20,.32,.16).rotation.z=-s*.55;solid(head,trim,s*.58,1.33,.36,.18,.09,.13);}
      crystal(head,trim,0,1.50,.67,.13);
      for(let j=0;j<3;j++)solid(top,gold,(j-1)*.13,.31,.51,.046,.07,.035);
    }else if(id===10){ // Gothic sea-vampire: dramatic flowing cape, raised collar and gentleman hat.
      coat(top,0x32293d,-.30,.98,.62);belt(top,0x48212f,.04);lapels(top,0xb62a45);
      for(let s of [-1,1]){solid(top,0x7e2038,s*.33,.82,.02,.19,.25,.26).rotation.z=-s*.25;cord(top,trim,.041,[s*.31,.91,.22],[s*.22,.72,.42],[s*.12,.34,.48]);}
      const cape=part(top,new T.SphereGeometry(1,32,20,0,pi*2,0,pi*.89),0x621d38,0,.26,-.44);cape.scale.set(.73,.93,.23);
      for(let s of [-1,1])cord(top,0xe45a65,.026,[s*.42,.86,-.24],[s*.68,.39,-.47],[s*.62,-.24,-.48]);
      drum(head,0x2b2637,0,1.47,-.07,.61,.58,.45,36);solid(head,0x2b2637,0,1.20,.02,.78,.08,.71);
      drum(head,0x8f2b43,0,1.30,-.06,.63,.60,.10,36);
      solid(top,gold,0,.57,.50,.13,.12,.045);crystal(top,0xba2e47,0,.57,.55,.075);
      for(let j=0;j<3;j++)solid(top,trim,0,.10+j*.12,.47,.035,.035,.03);
    }else if(id===11){ // Ironclad: broad articulated steel/brass pauldrons, open dome, rivets.
      coat(top,col,-.16,.98,.70);belt(top,metal,-.01);
      solid(top,0x718397,0,.55,.40,.48,.33,.16);ring(top,trim,0,.52,.53,.24,.035);
      for(let s of [-1,1]){
        solid(top,0x445f77,s*.53,.81,.06,.33,.23,.34);solid(top,trim,s*.54,.91,.07,.29,.10,.30);
        for(let j=0;j<3;j++)solid(top,gold,s*(.32+j*.12),.65,.55,.046,.046,.025);
      }
      solid(head,0x60758a,0,1.48,-.12,.81,.34,.72);
      for(let s of [-1,1]){solid(head,0x7f8b91,s*.70,.99,-.04,.20,.38,.36);ring(head,trim,s*.71,1.04,.19,.21,.034);}
      drum(head,metal,0,1.29,-.07,.72,.70,.10,36);crystal(head,trim,0,1.45,.67,.13);
      for(let k=0;k<2;k++){solid(ff[k],0x657b8e,0,-.30,0,.33,.35,.32);ring(ff[k],trim,0,-.49,.02,.27,.034).rotation.x=pi/2;}
    }else if(id===12){ // Treasure hunter, compass badge, genuine rolled map and bulging satchel.
      coat(top,col,-.23,.94,.62);belt(top,0x75472b,.01);
      for(let s of [-1,1])cord(top,0xc4965a,.073,[s*.45,.88,.13],[s*.30,.60,.36],[s*.14,.21,.47]);
      solid(top,0x805331,.42,.17,.36,.21,.25,.16);solid(top,trim,.42,.24,.50,.09,.055,.03);
      drum(top,ivory,-.34,.48,.47,.115,.10,.33,18).rotation.z=-.40;
      ring(top,gold,0,.65,.51,.17,.036);solid(top,0x23678c,0,.65,.54,.13,.13,.025);
      crystal(top,trim,0,.65,.57,.067);cap(head,0x245b55,0x6c4b31);
      solid(head,gold,.59,1.34,.28,.13,.13,.06);ring(head,trim,.59,1.34,.33,.093,.026);
      for(let j=0;j<3;j++)solid(top,gold,-.39,.14+j*.08,.46,.062,.06,.025);
    }else if(id===13){ // Sporty acrobat, compact striped bodysuit, bandana and light agile cuffs.
      coat(top,0x4e3b85,-.13,.89,.57);belt(top,0x24334e,.03,.48);
      for(let s of [-1,1]){cord(top,trim,.047,[s*.36,.86,.23],[s*.07,.55,.49],[s*.32,.24,.43]);solid(top,0x6b54ac,s*.36,.69,.37,.17,.16,.08);}
      solid(head,col,0,1.34,-.035,.71,.15,.68);
      cord(head,trim,.054,[-.65,1.34,0],[-.36,1.39,.49],[0,1.38,.66],[.36,1.37,.51],[.65,1.34,0]);
      for(let s of [-1,1])solid(head,col,s*.59,1.29,-.48,.12,.20,.36).rotation.z=s*.45;
      for(let k=0;k<2;k++){ring(ff[k],trim,0,-.63,0,.22,.045).rotation.x=pi/2;cord(ll[k],trim,.034,[-.20,-.43,.09],[0,-.65,.24],[.20,-.43,.09]);}
    }else if(id===14){ // Tide keeper with shell clasp, long folded sea-coat and wave-crest cap.
      coat(top,col,-.29,.99,.64);belt(top,0x22516b,-.03);
      for(let s of [-1,1]){solid(top,trim,s*.47,.81,.02,.24,.15,.30);cord(top,0x88ded8,.050,[s*.35,.86,.14],[s*.20,.56,.48],[s*.33,.28,.40]);}
      for(let j=0;j<5;j++)solid(top,ivory,(j-2)*.11,.59-.06*Math.abs(j-2),.50,.074,.097,.035);
      solid(top,gold,0,.48,.52,.13,.085,.035);
      solid(head,col,0,1.48,-.06,.75,.26,.69);drum(head,0x125a78,0,1.34,-.04,.71,.67,.13,36);
      for(let j=0;j<5;j++)solid(head,trim,(j-2)*.13,1.58+.055*Math.cos(j),.40,.10,.14+j*.012,.11).rotation.z=(j-2)*.16;
      for(let s of [-1,1])cord(top,trim,.035,[s*.39,.82,-.24],[s*.61,.32,-.41],[s*.62,-.15,-.40]);
    }
    for(let k=0;k<2;k++){
      paddedArm(aa[k],id===2?0x4e535b:col,trim);
      if(id===3||id===5||id===6||id===7||id===8){
        // protective forearm shells do not cover the fingers or grip
        solid(ff[k],col,0,-.32,-.015,.313,.35,.30);
        ring(ff[k],trim,0,-.56,0,.245,.029).rotation.x=pi/2;
      }else {
        ring(ff[k],id===2?leather:trim,0,-.61,0,.207,.035).rotation.x=pi/2;
      }
      bootCuff(ll[k],id===2?metal:id===5?ivory:col,trim);
    }
    for(const g of [top,head,...aa,...ff,...ll]) {if(g.children.length)bake(g);g.visible=false;}
    wardrobes.push([top,head,...aa,...ff,...ll]);
  }
  root.userData.costume=(style,dyeId=0)=>{
    const palette=[0,2,3,1,5,4,7,5,6,5,7,1,3,6,1][style]||0;
    root.userData.uniform(style?palette:dyeId);
    hat.visible=style===0;
    wardrobes.forEach((gs,i)=>gs.forEach(g=>g.visible=i===style-1));
    root.userData.costumeStyle=style;
  };
  root.userData.costume(0);
  root.userData.grips = grips;
  root.userData.forearms=forearms;
  let phase = 0;
  root.userData.pose = (time, dt, moving = false, firing = 0, power = false, home = false, armed = false, dual = false, left = 0, right = firing, roll = 0) => {
    phase += dt * (moving ? 12 : 4);
    let pace = moving ? Math.sin(phase) : 0;
    body.position.y = 1.12 + (moving ? 0.105 * Math.abs(pace) : 0.022 * Math.sin(time * 3));
    body.rotation.z = 0.043 * (moving ? pace : Math.sin(time * 2));
    body.rotation.x = (moving ? 0.06 : 0) - firing * 0.25 + roll;
    if(roll){body.position.y+=.15*Math.sin(Math.min(Math.PI,roll*.5));}
    neck.rotation.y = (home ? 0.18 : 0.05) * Math.sin(time * 1.9);
    neck.rotation.x = home ? 0.03 * Math.cos(time * 2) : -0.12;
    legs.forEach((l, i) => {
      let s = i ? 1 : -1;
      l.rotation.x = roll ? -0.97 : s * pace * 0.72;
      l.rotation.z = s * 0.066;
      let a = arms[i], fore = forearms[i];
      const hasGun = armed && (i === 1 || dual), recoil = i === 1 ? right : left;
      if(roll){a.rotation.set(-1.10,0,s*.10);fore.rotation.set(-.80,0,0);}
      else if (hasGun) {
        a.rotation.set(-0.72 - recoil*0.42, 0, s*0.12);
        fore.rotation.set(-0.85 - recoil*1.1, 0, s*0.035);
        grips[i].rotation.set(pi/2 + recoil*0.5,0,0);
      } else {
        a.rotation.z=s*(power?0.78:home&&i===0?0.71:0.19);
        a.rotation.x=home&&i===0?-1.22+0.12*Math.sin(time*2):-0.27 - s*pace*0.46;
        fore.rotation.set(home&&i===0?-0.52:-0.76+0.12*pace*s,0,0);
      }
    });
  };
  root.userData.pose(0, 0);
  return root;
}
