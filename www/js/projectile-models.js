// Hand-sculpted fantasy arcade projectiles. All bodies, caps, fins, facets,
// bands and decorative elemental shapes are real closed 3D geometry.
// One shared material, one instanced batch per kind; no raster atlas/sprites.
import * as T from '../lib/three.module.js';
import { mergeGeometries,mergeVertices } from '../lib/BufferGeometryUtils.js';
import { MAX_SHOTS } from './arena.js';
import { fusionElements } from './elements.js';
import { ENEMY_PROJECTILES,enemyProjectileTheme } from './enemy-projectiles.js';
import {cycleHues} from './bosses.js';
const TAU=Math.PI*2;
const GOLD=0xe3a82a,BRASS=0x985323,INK=0x18334f,WHITE=0xffefd1;
const THEMES={
 cannon:{body:0x234b75,tip:0xffcf70,back:0x102641,trim:GOLD,form:'capsule',slim:1},
 rapid:{body:0xffb735,tip:0xffeea0,back:0x25486e,trim:0xd17b1d,form:'needle',slim:.76},
 scatter:{body:0xc17745,tip:0xffce8d,back:0x753f26,trim:GOLD,form:'heavy',slim:.96},
 harpoon:{body:0x2c9ac2,tip:0xc7f8ff,back:0x23496a,trim:GOLD,form:'crystal',slim:.78},
 bubble:{body:0x169aca,tip:0xaaf8ff,back:0x17548e,trim:0x73ddf2,form:'water',slim:1},
 ice:{body:0x229fdd,tip:0xc8faff,back:0x215c91,trim:0x8ecadf,form:'crystal',slim:1},
 thunder:{body:0x376ac7,tip:0xffeb67,back:0x253c7c,trim:GOLD,form:'electric',slim:.90},
 inferno:{body:0xbb3b22,tip:0xffdb45,back:0x6d242c,trim:GOLD,form:'flame',slim:1.03},
 fire:{body:0xf05119,tip:0xffe168,back:0x8b3524,trim:GOLD,form:'flame',slim:1},
 stormshot:{body:0x6153cc,tip:0xffe561,back:0x33316c,trim:GOLD,form:'electric',slim:.90},
 fish:{body:0x066bba,tip:0xbaf7ff,back:0x173e77,trim:0x68dff9,form:'waterdart',slim:.82}, // water dart, not a fish sculpture
 'element-firebrand':{body:0xe8491e,tip:0xffde57,back:0x8d2e20,trim:GOLD,form:'flame',slim:1},
 'element-frostbite':{body:0x2a9ce5,tip:0xc5fbff,back:0x215787,trim:0x6ad4ff,form:'crystal',slim:.98},
 'element-stormshot':{body:0x3769c3,tip:0xffe769,back:0x263b85,trim:GOLD,form:'electric',slim:.94},
 'element-venom':{body:0x66b726,tip:0xc7fc70,back:0x542878,trim:0xa2d74e,form:'toxic',slim:1.02},
 'hostile-ember':{body:0xd93232,tip:0xffbd70,back:0x6d2432,trim:0xf07a47,form:'flame',slim:.83},
 'hostile-spit':{body:0xb93d1d,tip:0xffdd65,back:0x832334,trim:0xda5f2d,form:'toxic',slim:.90},
 'hostile-venom':{body:0xbd7423,tip:0xffdf83,back:0x6e2833,trim:0xff8c45,form:'water',slim:.88},
 'hostile-bolt':{body:0x8e243e,tip:0xff7286,back:0x421b38,trim:0xc94258,form:'capsule',slim:.77},
 'hostile-prism':{body:0xb32767,tip:0xffb3d4,back:0x641a51,trim:0xe74b88,form:'crystal',slim:.86},
 'hostile-shadow':{body:0x6f337f,tip:0xff7799,back:0x432348,trim:0xc54d75,form:'shadow',slim:.9},
 'hostile-spark':{body:0xc84232,tip:0xffbf62,back:0x752134,trim:0xff8852,form:'electric',slim:.8},
 'hostile-ruby':{body:0xb11f3b,tip:0xff8d91,back:0x4d1734,trim:0xe64459,form:'crystal',slim:.98},
 'hostile-frost':{body:0x4984be,tip:0xd2f8ff,back:0x9d2a4b,trim:0xff5979,form:'crystal',slim:1},
 'hostile-storm':{body:0x772983,tip:0xffb077,back:0x631b47,trim:0xff516c,form:'electric',slim:.92},
 'hostile-magma':{body:0x4a253e,tip:0xff8946,back:0x651d2e,trim:0xff4d50,form:'magma',slim:1},
 'hostile-orbit':{body:0x8b2152,tip:0xffa6d6,back:0x511a3b,trim:0xee486d,form:'shadow',slim:.91}
};
export const physicalProjectiles=new Set(['anchor','boomerang','bomb','boulder']);
const physicalBase=key=>key.split('-fusion-')[0];
const isPhysical=key=>physicalProjectiles.has(physicalBase(key));
export const PROJECTILE_KEYS=Object.freeze([...Object.keys(THEMES),...Object.keys(ENEMY_PROJECTILES).map(i=>'species-'+i+'-0'),...physicalProjectiles,...Array.from({length:15},(_,i)=>'fusion-'+(i+1)),...['bomb','boomerang','boulder'].flatMap(k=>Array.from({length:15},(_,i)=>k+'-fusion-'+(i+1)))]);
const hostileBolts=['hostile-bolt','hostile-prism','hostile-shadow','hostile-spark','hostile-ruby'];
const hostileFire=['hostile-ember','hostile-magma','hostile-orbit'];
export function projectileModelKey(a){
 if(a.enemy){if(Number.isInteger(a.sourceSpecies)&&Object.hasOwn(ENEMY_PROJECTILES,a.sourceSpecies))return 'species-'+a.sourceSpecies+'-'+((Math.abs(a.sourceCycle||0))%cycleHues.length);const v=Math.abs(Math.floor(a.visual||0));if(a.kind==='enemyBolt')return hostileBolts[v%hostileBolts.length];
  if(a.kind==='enemySpit'||a.kind==='fish')return v%2?'hostile-venom':'hostile-spit';
  if(a.kind==='ice')return 'hostile-frost';if(a.kind==='stormshot'||a.kind==='thunder')return 'hostile-storm';
  return hostileFire[v%hostileFire.length];}
 if(a.orbit)return 'anchor';
 if(physicalProjectiles.has(a.kind))return a.kind!=='anchor'&&a.elementMask>=1&&a.elementMask<=15?a.kind+'-fusion-'+a.elementMask:a.kind;
 if(a.elementMask>=1&&a.elementMask<=15)return 'fusion-'+a.elementMask;
 return Object.hasOwn(THEMES,a.kind)?a.kind:'cannon';
}
const V=(x,y,z)=>new T.Vector3(x,y,z);
const col=new T.Color(),tmp=new T.Object3D();
function sculpt(){
 const parts=[];
 function add(geo,color,{x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,faceted=false}={}){
  tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.scale.set(sx,sy,sz);tmp.updateMatrix();
  const g=geo.index?geo.toNonIndexed():geo.clone();geo.dispose();g.applyMatrix4(tmp.matrix);g.deleteAttribute('uv');if(faceted)g.computeVertexNormals();
  const a=g.attributes.position,c=new Float32Array(a.count*3);
  for(let i=0;i<a.count;i++){const cx=a.getX(i),cy=a.getY(i),cz=a.getZ(i);col.set(typeof color==='function'?color(cx,cy,cz):color).toArray(c,i*3);}
  g.setAttribute('color',new T.BufferAttribute(c,3));parts.push(g);return g;
 }
 function lathe(rows,color,segments=12,opts={}){return add(new T.LatheGeometry(rows.map(p=>new T.Vector2(...p)),segments).rotateX(Math.PI/2),color,opts);}
 function band(z,r,width,color,n=10){return lathe([[r*.91,z-width/2],[r,z-width*.23],[r,z+width*.23],[r*.91,z+width/2]],color,Math.min(10,n));}
 function tube(points,r,color,n=10){return add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),Math.min(9,n),r,4,false),color);}
 function crystal(x,y,z,w,len,c,n=6,rot=0){return lathe([[0,-len*.47],[w*.63,-len*.47],[w,-len*.16],[w*.88,len*.1],[0,len*.53]],c,n,{x,y,z,rz:rot});}
 function orb(x,y,z,w,h,d,c,n=9){return add(new T.SphereGeometry(1,n,6),c,{x,y,z,sx:w,sy:h,sz:d});}
 function torus(z,r,t,c){return add(new T.TorusGeometry(r,t,6,16),c,{z});}
 function finish(){const m=mergeGeometries(parts,false);parts.forEach(p=>p.dispose());const g=mergeVertices(m,1e-4);m.dispose();g.computeBoundingBox();g.computeBoundingSphere();return g;}
 return{add,lathe,band,tube,crystal,orb,torus,finish};
}
function regular(s,t,colors=null){
 const {body,tip,back,trim,form,slim}=t,w=.49*slim,cryst=form==='crystal'||form==='magma',n=cryst?6:10;
 const profiles={
  capsule:[[0,-1.43],[.78,-1.43],[.94,-1.34],[.90,-1.22],[.90,-.96],[1,-.73],[1,.25],[.94,.51],[.70,.91],[.29,1.33],[0,1.59]],
  needle:[[0,-1.5],[.90,-1.5],[1,-1.30],[.90,-1.16],[.70,-.80],[.70,.45],[.60,.84],[0,1.76]],
  heavy:[[0,-1.32],[.86,-1.32],[.99,-1.15],[1.06,-.74],[1.08,.17],[.86,.65],[.46,1.03],[0,1.47]],
  crystal:[[0,-1.43],[.85,-1.43],[.96,-1.27],[.86,-.93],[1.04,-.48],[1.11,.35],[.84,.84],[.42,1.30],[0,1.78]],
  flame:[[0,-1.40],[.78,-1.40],[.92,-1.30],[.86,-.94],[.91,-.56],[1.03,.15],[1.02,.52],[.64,.98],[.24,1.49],[0,1.72]],
  electric:[[0,-1.47],[.91,-1.47],[1,-1.25],[.74,-1.05],[.74,.44],[.90,.64],[.64,.91],[0,1.66]],
  toxic:[[0,-1.43],[.86,-1.43],[.96,-1.26],[.84,-.98],[.97,-.69],[1.08,-.25],[1.04,.29],[.84,.65],[.46,1.05],[0,1.55]],
  water:[[0,-1.42],[.85,-1.42],[.91,-1.22],[.68,-.88],[.82,-.44],[1.04,.28],[.93,.60],[.61,.97],[0,1.72]],
  waterdart:[[0,-1.50],[.79,-1.50],[.88,-1.32],[.68,-1.02],[.68,-.45],[.86,.29],[.73,.70],[.42,1.18],[0,1.78]],
  shadow:[[0,-1.43],[.82,-1.43],[.95,-1.25],[.78,-.94],[.81,-.36],[1.12,.40],[.83,.89],[0,1.71]],
  magma:[[0,-1.43],[.88,-1.43],[.98,-1.21],[.87,-.90],[1.1,-.44],[.87,.08],[1.05,.48],[.62,.97],[0,1.62]]
 };
 const rows=(profiles[form]||profiles.capsule).map(([r,z])=>[r*w,z]);
 // A dark, clearly flat rear seat, elongated middle, and a visibly tapered
 // bright prow. Color breaks are actual raised hardware/faceted surfaces.
 s.lathe(rows,(x,y,z)=>{
   const angle=(Math.atan2(y,x)+TAU)%TAU;
   if(z<-.95)return back;
   if(colors&&z>-.90)return colors[Math.min(colors.length-1,Math.max(0,Math.floor((z+.90)/2.62*colors.length)))];
   if(z>.41)return form==='magma'?(Math.sin(angle*3)>.25?tip:0x5e3440):tip;
   return form==='magma'&&Math.sin(angle*3+z*5)>.65?0xff6e2a:body;
 },n,{faceted:cryst});
 s.band(-1.27,w*1.10,.17,trim,n);s.band(-.91,w*.99,.11,back,n);
 if(!['crystal','magma','water','waterdart','flame','electric','shadow'].includes(form))s.band(.24,w*1.10,.10,trim,n);
 if(cryst){
  // Faceted crown, contrasting side facets and a second smaller shard.
  for(let i=0;i<3;i++){const a=i*TAU/3+.3;s.crystal(Math.cos(a)*w*.86,Math.sin(a)*w*.86,.25,w*.29,1.20,i===1?tip:body,5,a);}
 }else if(form==='flame'){
  for(let i=0;i<3;i++){const a=i*TAU/3+.3;
   s.tube([[Math.cos(a)*w*.67,Math.sin(a)*w*.67,-.48],[Math.cos(a+.34)*w*.95,Math.sin(a+.34)*w*.95,.12],[Math.cos(a+.24)*w*.58,Math.sin(a+.24)*w*.58,.83],[0,0,1.45]],w*.10,i===1?0xfff0ae:0xff8125,8);
   s.crystal(Math.cos(a)*w*.86,Math.sin(a)*w*.86,.53,w*.30,1.04,i===1?0xffdd5a:0xff7625,5,a);
  }
 }else if(form==='electric'){
  s.torus(-.66,w*.91,w*.13,trim);s.torus(-.25,w*.92,w*.13,trim);s.torus(.16,w*.91,w*.12,trim);
  for(let i=0;i<2;i++){const a=i*Math.PI+.42,R=w*1.02;
   s.tube([[-.18+Math.cos(a)*R,Math.sin(a)*R,-.78],[Math.cos(a+.6)*R,Math.sin(a+.6)*R,-.29],[Math.cos(a-.30)*R,Math.sin(a-.30)*R,.04],[Math.cos(a+.24)*R*.72,Math.sin(a+.24)*R*.72,.83]],w*.098,tip,10);
  }
 }else if(form==='water'||form==='waterdart'){
  for(let i=0;i<3;i++){const a=i*TAU/3+.35;
   s.tube([[Math.cos(a)*w*.72,Math.sin(a)*w*.72,-.78],[Math.cos(a+.45)*w*1.16,Math.sin(a+.45)*w*1.16,-.19],[Math.cos(a+.35)*w*.69,Math.sin(a+.35)*w*.69,.45],[Math.cos(a+.10)*w*.32,Math.sin(a+.10)*w*.32,1.01]],w*.12,i===1?WHITE:trim,10);
  }
  if(form==='waterdart')for(let i=0;i<2;i++){const a=i*Math.PI;s.crystal(Math.cos(a)*w*.86,Math.sin(a)*w*.86,-.58,w*.26,.91,0x58c8e9,5,a);}
 }else if(form==='toxic'){
  for(let i=0;i<3;i++){const a=i*TAU/3+.4;s.crystal(Math.cos(a)*w*.97,Math.sin(a)*w*.97,-.10+i*.16,w*.24,.58,tip,5,a);}
  s.band(-.60,w*1.06,.13,trim,10);
 }else if(form==='shadow'){
  for(let i=0;i<2;i++){const a=i*Math.PI;
   s.tube(Array.from({length:6},(_,j)=>{const z=-.90+j*.38,r=w*(j===5?.35:1.06);return [Math.cos(a+j*.68)*r,Math.sin(a+j*.68)*r,z];}),w*.13,trim,14);}
 }else{
  for(let i=0;i<3;i++){const a=i*TAU/3;s.crystal(Math.cos(a)*w*.96,Math.sin(a)*w*.96,-.32,w*.10,.60,trim,4,a);}
 }
 if(colors){
  // Every constituent has its own solid longitudinal facet, not a recolored
  // animated billboard. All four, six pairs and four triples are persistent.
  const len=colors.length;
  for(let i=0;i<len;i++){const a=i*TAU/len+Math.PI/4;
   s.crystal(Math.cos(a)*w*.78,Math.sin(a)*w*.78,.44,w*.37,1.40,colors[i],5,a);
   s.band(-.80+i*.21,w*1.015,.115,colors[i],8);
  }
 }
}
function buildPhysical(s,key,colors=null){
 if(key==='anchor'){
  s.torus(.80,.21,.08,GOLD);
  s.tube([[0,0,.65],[0,0,-.80]],.12,INK);
  s.tube([[-.48,0,.38],[.48,0,.38]],.09,GOLD);
  s.tube([[-.82,0,-.30],[-.60,0,-.77],[0,0,-.89],[.60,0,-.77],[.82,0,-.30]],.13,INK,14);
  for(const x of [-.73,.73])s.crystal(x,0,-.32,.23,.45,GOLD,5);
 }else if(key==='boomerang'){
  const shape=new T.Shape();shape.moveTo(0,.94);shape.quadraticCurveTo(.33,.84,1.35,-.43);shape.quadraticCurveTo(1.55,-.77,1.04,-.70);shape.quadraticCurveTo(.45,-.47,0,.08);shape.quadraticCurveTo(-.45,-.47,-1.04,-.70);shape.quadraticCurveTo(-1.55,-.77,-1.35,-.43);shape.quadraticCurveTo(-.33,.84,0,.94);
  s.add(new T.ExtrudeGeometry(shape,{depth:.22,bevelEnabled:true,bevelSize:.07,bevelThickness:.07,bevelSegments:2,curveSegments:7}).rotateX(Math.PI/2),colors?(x,y,z)=>colors[Math.floor(((Math.atan2(z,x)+TAU)%TAU)/TAU*colors.length)%colors.length]:0xd99743,{y:.11});
  s.lathe([[0,-.14],[.35,-.14],[.37,.05],[.28,.34],[0,.34]],GOLD,10);s.crystal(0,.24,.08,.17,.43,0x2c75b2,6);
 }else if(key==='bomb'){
  // Cartoon nautical explosive canister; its ornamental fused energy tip is
  // pointed. No real-world mechanism; retains the existing game effect.
  s.lathe([[0,-1.09],[.51,-1.09],[.57,-.91],[.65,-.45],[.62,.43],[.51,.80],[.27,1.13],[0,1.36]],(x,y,z)=>z>.65?0xff8a35:z<-.75?0x49263b:colors?colors[Math.floor(((Math.atan2(y,x)+TAU)%TAU)/TAU*colors.length)%colors.length]:0xb63436,12);
  s.band(-.84,.61,.19,GOLD);s.band(.48,.62,.16,GOLD);s.crystal(0,0,1.03,.29,.62,0xffd57e,6);
  for(let i=0;i<3;i++){const a=i*TAU/3;s.crystal(Math.cos(a)*.61,Math.sin(a)*.61,-.08,.10,.48,BRASS,4,a);}
 }else{
  const g=new T.DodecahedronGeometry(1,0);s.add(g,(x,y,z)=>colors?colors[Math.floor(((Math.atan2(y,x)+TAU)%TAU)/TAU*colors.length)%colors.length]:y>.15?0xae8d60:0x735440,{sx:.94,sy:.88,sz:1.08,faceted:true});
  for(let i=0;i<3;i++){const a=i*TAU/3;s.add(new T.IcosahedronGeometry(.32,0),0xc39c70,{x:Math.cos(a)*.68,y:.30,z:Math.sin(a)*.68,sx:.8,sy:.6,sz:1});}
 }
 if(colors)for(let i=0;i<colors.length;i++){const a=i*TAU/colors.length;
  if(key==='bomb')s.band(-.54+i*.26,.67,.12,colors[i],8);
  else if(key==='boomerang')s.crystal(Math.cos(a)*.50,.20,Math.sin(a)*.30,.17,.46,colors[i],5,a);
  else if(key==='boulder')s.crystal(Math.cos(a)*.75,Math.sin(a)*.72,.22,.20,.65,colors[i],5,a);
 }
}
const fusionColors={firebrand:0xf45e20,frostbite:0x3ccef7,stormshot:0xffd42b,venom:0x7acb2c};
// Hostile attacks are organic, not reskinned rockets. Each has its own shape
// with bounded volume, real geometry, and a silhouette appropriate to the source.
function natural(s,t){
 const {form,body,accent,light}=t;
 const orb=(x,y,z,a,b,c,color,n=12)=>s.orb(x,y,z,a,b,c,color,n);
 const spike=(x,y,z,w,len,color,rx=0,ry=0)=>s.add(new T.ConeGeometry(w,len,7).rotateX(Math.PI/2),color,{x,y,z,rx,ry,faceted:true});
 switch(form){
 case 'cactus':
   orb(0,0,0,.42,.39,.65,body);for(let j=0;j<6;j++){let a=j*TAU/6;orb(Math.cos(a)*.36,Math.sin(a)*.36,0,.13,.13,.52,accent,8);
     for(let k=-1;k<=1;k++)spike(Math.cos(a)*.44,Math.sin(a)*.44,k*.34,.075,.24,light,-Math.sin(a)*1.18,Math.cos(a)*1.18);}
   spike(0,0,.77,.13,.48,light);break;
 case 'spines':
   orb(0,0,0,.52,.50,.53,body);for(let j=0;j<7;j++){let a=j*TAU/7;spike(Math.cos(a)*.47,Math.sin(a)*.47,.12,.12,.59,j%2?accent:light,-Math.sin(a)*1.4,Math.cos(a)*1.4);}
   spike(0,0,.62,.17,.64,light);break;
 case 'bubble':case 'pearl':
   orb(0,0,0,.64,.64,.64,body,20);s.torus(.12,.55,.06,accent);
   orb(-.27,.29,.42,.16,.10,.055,light);orb(-.42,.11,.35,.055,.05,.035,light,8);
   if(form==='pearl')s.tube([[-.45,-.24,-.24],[-.25,-.38,-.43],[0,-.44,-.49],[.26,-.33,-.43],[.44,-.18,-.24]],.095,accent);break;
 case 'venom':case 'honey':
   orb(0,0,.14,.52,.49,.59,body);s.lathe([[0,-1.0],[.12,-.74],[.31,-.33],[.48,.03],[.44,.47],[.19,.69],[0,.74]],accent,12);
   orb(-.22,.27,.43,.13,.10,.10,light);orb(.32,-.18,-.31,.13,.12,.18,body);break;
 case 'snow':
   orb(0,0,0,.63,.60,.65,light,14);for(let j=0;j<7;j++){let a=j*TAU/7;orb(Math.cos(a)*.46,Math.sin(a)*.44,.10*Math.sin(j*3),.19,.18,.22,j%2?accent:body,8);}break;
 case 'shard':
   s.crystal(0,0,0,.47,2.2,body,6);s.crystal(.27,.12,.08,.24,1.25,accent,5,.2);s.crystal(-.22,-.12,.38,.22,1.28,light,5,-.3);break;
 case 'magma':case 'coal':case 'pebble':
   s.add(new T.IcosahedronGeometry(.66,1),(x,y,z)=>Math.sin(x*16+y*8+z*12)>.68?light:Math.cos(x*8-z*9)>.35?accent:body,{sx:.98,sy:.88,sz:1.16,faceted:true});
   if(form!=='pebble')for(let j=0;j<4;j++){let a=j*TAU/4;s.tube([[Math.cos(a)*.40,Math.sin(a)*.40,-.43],[Math.cos(a+.3)*.60,Math.sin(a+.3)*.60,0],[Math.cos(a-.2)*.39,Math.sin(a-.2)*.39,.48]],.052,light,5);}break;
 case 'feather':case 'ember':case 'twig':
   s.tube([[0,0,-1.0],[.12,.02,-.55],[.09,0,.10],[0,0,.93]],.105,accent,7);
   for(let j=0;j<4;j++){for(let side of [-1,1])s.add(new T.SphereGeometry(1,10,6),j%2?body:light,{x:side*(.19-j*.028),y:0,z:-.43+j*.32,sx:.22-j*.020,sy:.105,sz:.52-j*.055,ry:side*.38});}
   spike(0,0,.86,.115,.48,form==='twig'?body:light);break;
 case 'bamboo':
   s.lathe([[0,-.85],[.31,-.85],[.34,-.71],[.34,.72],[.29,.82],[0,.82]],body,9);s.band(-.44,.36,.12,light);s.band(.35,.36,.12,light);orb(.26,.12,.16,.33,.11,.49,accent);break;
 case 'seed':case 'spore':
   orb(0,0,0,.48,.42,.69,body,12);for(let j=0;j<5;j++){let a=j*TAU/5;orb(Math.cos(a)*.36,Math.sin(a)*.33,.22,.16,.13,.31,j%2?light:accent,8);}
   if(form==='seed')s.tube([[0,0,-.26],[.10,0,-.61],[.25,0,-.95]],.075,accent);else orb(0,0,.34,.54,.50,.31,accent);break;
 case 'shell':case 'cog':case 'scarab':
   orb(0,0,0,.55,.40,.56,body,14);
   for(let j=0;j<9;j++){let a=j*TAU/9;if(form==='cog')s.add(new T.BoxGeometry(.22,.23,.23),accent,{x:Math.cos(a)*.57,y:Math.sin(a)*.57,ry:a});else orb(Math.cos(a)*.39,Math.sin(a)*.30,.23,.15,.13,.29,j%2?light:accent,8);}
   s.torus(.28,.31,.065,light);break;
 case 'coral':
   orb(0,0,0,.39,.38,.46,body);
   for(let j=0;j<5;j++){let a=j*TAU/5;s.tube([[Math.cos(a)*.18,Math.sin(a)*.18,-.20],[Math.cos(a)*.49,Math.sin(a)*.49,.14],[Math.cos(a)*.40,Math.sin(a)*.40,.68]],.12,j%2?accent:body,5);orb(Math.cos(a)*.4,Math.sin(a)*.4,.68,.15,.15,.15,light,8);}break;
 default: // wind vortices, ghost wisps, stars, electrical rings
   orb(0,0,0,.42,.42,.44,body,12);
   if(form==='star'||form==='spark'){for(let j=0;j<5;j++){let a=j*TAU/5;spike(Math.cos(a)*.45,Math.sin(a)*.45,.08,.22,.61,light,-Math.sin(a)*1.57,Math.cos(a)*1.57);}}
   else for(let j=0;j<2;j++){let a=j*Math.PI;s.tube(Array.from({length:8},(_,k)=>{let f=k/7,d=a+f*TAU*.87,r=.51*(1-.43*f);return [Math.cos(d)*r,Math.sin(d)*r,-.62+f*1.29];}),.10,j?light:accent,8);}
   if(form==='ring')s.torus(0,.64,.095,accent);break;
 }
 return s.finish();
}
export function buildProjectileGeometry(key){
 const s=sculpt();
 if(key.startsWith('species-')){const [,species,cycle]=key.split('-');return natural(s,enemyProjectileTheme(+species,+cycle));}
 if(key.startsWith('hostile-')){const t=THEMES[key]||THEMES.cannon;return natural(s,{form:t.form==='crystal'?'shard':t.form==='flame'||t.form==='magma'?'magma':t.form==='water'?'bubble':t.form==='toxic'?'venom':'pebble',body:t.body,accent:t.trim,light:t.tip});}
 if(isPhysical(key)){const suffix=key.split('-fusion-')[1],colors=suffix?fusionElements(+suffix).map(n=>fusionColors[n]):null;buildPhysical(s,physicalBase(key),colors);return s.finish();}
 if(key.startsWith('fusion-')){
  const mask=Number(key.split('-')[1]),names=fusionElements(mask);
  if(names.length===1){regular(s,THEMES['element-'+names[0]]);return s.finish();}
  const colors=names.map(n=>fusionColors[n]),primary=names.map(n=>THEMES['element-'+n].body);
  const mix=new T.Color(0,0,0);for(const c of primary)mix.add(new T.Color(c));mix.multiplyScalar(1/primary.length);
  regular(s,{body:mix.getHex(),tip:colors[0],back:INK,trim:GOLD,form:'crystal',slim:1.03},colors);
  // Tip's colored three-dimensional wedges match the active elemental mask.
  for(let i=0;i<colors.length;i++){const a=i*TAU/colors.length;s.crystal(Math.cos(a)*.27,Math.sin(a)*.27,.75,.17,1.13,colors[i],5,a);}
  return s.finish();
 }
 regular(s,THEMES[key]||THEMES.cannon);return s.finish();
}
export function makeProjectileModels(parent){
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.08,emissive:0x241a16,emissiveIntensity:.24});
 const models=new Map();
 // Instanced allocation is lazy and elastic: a rare effect with one shot
 // no longer allocates and initializes the entire 720-shot buffer.
 function allocate(key,geo,capacity){
   const mesh=new T.InstancedMesh(geo,material,capacity);
   mesh.name='projectile-3d-'+key;mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   parent.add(mesh);models.set(key,mesh);return mesh;
 }
 function get(key){
  if(!models.has(key)){
   // Infinite voyages rotate boss palettes; evict only an inactive batch.
   if(models.size>=64){const old=[...models].find(([k,m])=>!m.count);if(old){parent.remove(old[1]);old[1].geometry.dispose();old[1].dispose();models.delete(old[0]);}}
   return allocate(key,buildProjectileGeometry(key),Math.min(24,MAX_SHOTS));
  }
  let mesh=models.get(key);
  if(mesh.count===mesh.instanceMatrix.count&&mesh.count<MAX_SHOTS){
   const old=mesh;mesh=allocate(key,old.geometry,Math.min(MAX_SHOTS,old.instanceMatrix.count*2));
   mesh.instanceMatrix.array.set(old.instanceMatrix.array);mesh.count=old.count;mesh.visible=old.visible;
   parent.remove(old);old.dispose();
  }
  return mesh;
 }
 const obj=new T.Object3D();
 return{models,reset(){for(const m of models.values()){m.count=0;m.visible=false;}},draw(a,t){
  const key=projectileModelKey(a),m=get(key);if(m.count>=MAX_SHOTS)return false;
  obj.position.set(a.x,a.y,a.z);
  obj.rotation.set(0,physicalBase(key)==='boomerang'?t*15:a.yaw,0,'YXZ');
  if(physicalBase(key)==='boulder')obj.rotateX(a.age*a.speed/Math.max(.2,a.size));
  else if(!isPhysical(key))obj.rotateZ(.2*Math.sin(a.age*4)); // roll about the flight axis only
  const scale=a.size*(isPhysical(key)?1.12:a.enemy?1.45:1.24);
  obj.scale.setScalar(scale);obj.updateMatrix();m.setMatrixAt(m.count++,obj.matrix);m.visible=true;return true;
 },flush(){for(const m of models.values())if(m.count){m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,m.count*16);m.instanceMatrix.needsUpdate=true;}},get count(){let n=0;for(const m of models.values())n+=m.count;return n;}};
}
