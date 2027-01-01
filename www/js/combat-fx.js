import {enemyProjectileColor} from './enemy-projectiles.js';
// GPU-instanced 3D combat VFX. Fixed pools, no per-particle Mesh/Material
// allocations, same telegraph geometry and projectile hitboxes in every tier.
import * as T from '../lib/three.module.js';
import { MAX_SHOTS, MAX_ENEMIES, MAX_DROPS } from './arena.js';
const TAU=Math.PI*2,{sin,cos,abs,max,min}=Math;
const dummy=new T.Object3D(),color=new T.Color();
const flat=g=>g.rotateX(-Math.PI/2);
function tex(halo=false){
  const size=64,data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const r=Math.hypot((x+.5)/32-1,(y+.5)/32-1),a=halo?Math.exp(-(((r-.66)/.15)**2))*.72:Math.max(0,1-r)**2.3;
    data.set([255,255,255,Math.round(a*255)],(y*size+x)*4);
  }
  const t=new T.DataTexture(data,size,size);t.magFilter=T.LinearFilter;t.minFilter=T.LinearFilter;t.needsUpdate=true;return t;
}
const emissive=()=>new T.MeshBasicMaterial({toneMapped:false});
const solid=()=>new T.MeshStandardMaterial({roughness:.34,metalness:.05});
function pool(parent,geometry,material,cap){
  const m=new T.InstancedMesh(geometry,material,cap);m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);parent.add(m);
  return {reset(){m.count=0;m.visible=false;},draw(x,y,z,w,h,d,c,yaw=0,tilt=0){
    if(!(w>0&&h>0&&d>0)||m.count>=cap)return;
    dummy.position.set(x,y,z);dummy.rotation.set(tilt,yaw,0);dummy.scale.set(w,h,d);dummy.updateMatrix();
    m.setMatrixAt(m.count,dummy.matrix);m.setColorAt(m.count,color.set(c));m.count++;m.visible=true;
  },flush(){if(m.count)for(const [a,stride] of [[m.instanceMatrix,16],[m.instanceColor,3]])if(a){a.clearUpdateRanges();a.addUpdateRange(0,m.count*stride);a.needsUpdate=true;}},object:m};
}
const palette={
  cannon:0xffd262,harpoon:0xffe79b,bubble:0x47efff,bomb:0xff9c48,fish:0x69dfff,boomerang:0xffca4e,anchor:0x7096ff,scatter:0xffd77c,rapid:0xfff0a1,thunder:0xffe64b,inferno:0xff7b35,boulder:0xcfa477,
  firebrand:0xff712c,frostbite:0x92ecff,stormshot:0xffe35b,venom:0x80f13c,
};
const style=(c,edge,shape,r,count=12)=>({c,edge,shape,r,count});
// Each power has a distinct motion/shape, not just a recolored generic ring.
export const SKILL_FX=Object.freeze({
 dash:style(0xffd04d,0xfffbc7,'speed',1.2),roll:style(0x65c9f0,0xf2faff,'spiral',1.7),spinach:style(0x69ff39,0xecffa6,'leaf',3.4,24),
 sprint:style(0xffce38,0xfff6c0,'speed',1.3),stealth:style(0x94c7db,0xe7f9ff,'mist',1.65),shield:style(0x36c8ff,0xc4f9ff,'shield',1.45),
 invincible:style(0xffcf48,0xfff4ab,'shield',1.55),rage:style(0xff5528,0xffde76,'flame',1.5),wave:style(0x24b7fb,0xccfcff,'wave',3.1,22),
 whirl:style(0x7ac4f0,0xf7fcff,'spiral',2.1,16),heal:style(0x50f5a8,0xfaffb7,'rise',1.35),freeze:style(0x59cfff,0xe7fdff,'ice',3.8,24),
 lightning:style(0xffd64a,0xfffaf1,'bolt',2.0,18),firetrail:style(0xff581c,0xffd45c,'flame',1.0),poison:style(0x7ee242,0xd9ff7c,'mist',2.3),
 decoy:style(0x82b8ff,0xd3f3ff,'rise',1.2),mine:style(0xffac33,0xffe7ae,'blast',1.2),boulder:style(0xbc875b,0xffddad,'debris',1.35),
 magnet:style(0x32d6c6,0xdbffcf,'inward',2.6),time:style(0x9d77ff,0xddccff,'clock',2.6),
 grapple:style(0xd3ac65,0xffdf9a,'inward',1.4),bubbletrap:style(0x57dfff,0xcafffa,'mist',2.0),anchorquake:style(0xb6844f,0xffd58a,'debris',3.15,24),turret:style(0x41c4b9,0xffe18c,'blast',.85,7),rebound:style(0xffb64a,0xfff3c0,'spiral',2.4,15),spectral:style(0x9272e5,0xe5f3ff,'rise',1.4,9)
});
const EVENTS={
 hit:style(0xffb844,0xfff4b2,'blast',.42,4),crit:style(0xffbc23,0xfff6b0,'blast',.8,9),hurt:style(0xff3451,0xffbc98,'blast',.75,11),
 kill:style(0xffbe6b,0xfff6ce,'break',1.02,10),purge:style(0x9ee5ff,0xe3ffff,'rise',.95,8),boom:style(0xff6a2e,0xffe16a,'blast',1.5,20),slow:SKILL_FX.freeze,
 skill:SKILL_FX.spinach,heal:SKILL_FX.heal,electric:SKILL_FX.lightning,vortex:style(0x8e65ed,0xe9c5ff,'inward',2.1,15),splash:style(0xff762a,0xffe598,'blast',1.15,10),
 mergeGem:style(0x68e9ff,0xf3ffff,'rise',.48,4),pickup:style(0x65eac4,0xe7ffbc,'rise',.48,3),level:style(0xffcc40,0xfff6a5,'rise',2.25,18),wave:style(0x49c7fb,0xffffff,'wave',2,12),
 killChain:style(0xffb524,0xfff6b2,'blast',1.3,18),objective:style(0xf6cc45,0xfff4ab,'rise',1.8,18),upgrade:style(0x71eec4,0xfff6ad,'rise',1.35,12),
 boss:style(0xff3b58,0xffd29b,'blast',2.4,20),win:style(0x71eec4,0xfff3ad,'rise',3,24),lose:style(0xff5265,0xffd2ab,'mist',1.5,12)
};
const ENERGY=(c)=>new T.MeshBasicMaterial({map:tex(c),transparent:true,opacity:c?.67:.72,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,side:T.DoubleSide});
export class CombatFX {
 constructor(parent){
  const orb=new T.SphereGeometry(1,12,8),gem=new T.OctahedronGeometry(1),trail=new T.ConeGeometry(1,2,8).rotateX(Math.PI/2);
  this.core=pool(parent,orb,emissive(),MAX_SHOTS*2+MAX_ENEMIES*4+240);
  this.shell=pool(parent,orb,solid(),MAX_SHOTS+MAX_ENEMIES*2+180);
  this.shard=pool(parent,gem,solid(),520);
  this.streak=pool(parent,trail,emissive(),MAX_SHOTS*3+MAX_ENEMIES*3+920);
  this.halo=pool(parent,flat(new T.PlaneGeometry(2,2)),ENERGY(false),MAX_SHOTS+MAX_ENEMIES*3+MAX_DROPS+410);
  this.ripple=pool(parent,flat(new T.PlaneGeometry(2,2)),ENERGY(true),MAX_SHOTS+MAX_ENEMIES+350);
  this.rim=pool(parent,flat(new T.RingGeometry(.84,1,48)),new T.MeshBasicMaterial({transparent:true,opacity:.87,depthWrite:false,toneMapped:false}),320);
  this.batches=[this.core,this.shell,this.shard,this.streak,this.halo,this.ripple,this.rim];this.events=[];this.contacts=[];this.quality=0;
 }
 begin(){for(const b of this.batches)b.reset();}
 clear(){this.events.length=0;this.contacts.length=0;this.begin();for(const b of this.batches)b.flush();}
 glow(x,z,r,c,y=.075){this.halo.draw(x,y,z,r,1,r,c);}
 ring(x,z,r,c,y=.083){this.ripple.draw(x,y,z,r,1,r,c);}
 arc(x,y,z,len,yaw,t,rope=false){this.streak.draw(x,y,z,.065*(1-t*3),.055,len*.66,rope?0xc19353:0xffdc42,yaw);this.core.draw(x,y,z,.028,.031,len*.58,rope?0xffd896:0xfffde2,yaw);}
 muzzle(x,y,z,r,c,yaw){this.core.draw(x,y,z,r*.68,r*.68,r*.68,0xfff8cb);this.streak.draw(x,y,z,r*.80,r*.8,r*2.0,c,yaw);this.glow(x,z,r*3.4,c);if(this.quality>0)this.ring(x,z,r*2.8,c);}
 event(type,x,z,v,detail){
   if((type==='hit'||type==='crit')&&detail){
     if(detail.dot)return;
     // Contact sparks have a separate pool budget, so rapid fire cannot
     // evict a boss cue, ability, or pickup effect.
     if(this.contacts.length>=36){
       const i=this.contacts.findIndex(q=>!q.critical&&!q.heavy);
       if(i<0&&!detail.critical)return;
       this.contacts.splice(i<0?0:i,1);
     }
     this.contacts.push({...detail,t:0,fresh:true,life:detail.heavy?.22:.145});
     return;
   }
   if(type==='enemyShoot'){const p=style(enemyProjectileColor(v.species,0),enemyProjectileColor(v.species,0),'blast',.55,5);this.enqueue(p,x,z,v.y);return;}
   if(type==='activeSkill'){const p=SKILL_FX[v.id];if(p)this.enqueue({...p,r:p.r*(1+(v.rank-1)*.10)},x,z);return;}
   if(type==='chain'||type==='shoot')return;
   const p=EVENTS[type];if(!p)return;
   const r=['boom','slow','vortex','splash','electric'].includes(type)&&Number.isFinite(v)?max(.48,min(8,v)):p.r;
   this.enqueue({...p,r},x,z);
 }
 enqueue(p,x,z,y=.35){
   if(this.events.length>=95)this.events.shift();
   this.events.push({x,z,y,p,t:0,life:['rise','mist','clock','leaf'].includes(p.shape)?.62:.43,seed:Math.random()*TAU});
 }
 projectile(a,rendered,t){
   const {x,y,z,yaw:d,size:r,kind:k}=a,enemy=a.enemy;
   if(k==='boulder')return;
   const angle=a.orbit?d-Math.PI/2:d,sx=sin(angle),sz=cos(angle),elems=a.elements||[],n=elems.length;
   const c=enemy?enemyProjectileColor(a.sourceSpecies,a.sourceCycle):(n?palette[elems[Math.floor(a.age*18)%n]]:palette[k])||0xffd66b;
   // Understated fading spark points, NOT another bullet body or a cone.
   // Every projectile mesh remains an unmistakable 3D pointed silhouette.
   if(!enemy&&(a.orbit||k==='boomerang'||n)){
     // Tiny fading trails, not giant duplicate bullets: the solid 3D
     // silhouette remains visible even on Low. Rotating anchors follow
     // the tangent of the existing orbit, not the anchor's model yaw.
     const width=Math.min(.055,r*.15),length=Math.min(.43,r*1.8);
     this.core.draw(x-sx*r*1.95,y,z-sz*r*1.95,width,width,length,c,angle);
     if(this.quality>0){
       const c2=n>1?palette[elems[(Math.floor(a.age*18)+1)%n]]:c;
       this.core.draw(x-sx*r*3.35,y,z-sz*r*3.35,width*.55,width*.55,length*.52,c2,angle);
     }
     return;
   }
   if(this.quality>=1&&!a.orbit){
     this.core.draw(x-sx*r*(enemy?1.22:1.92),y,z-sz*r*(enemy?1.22:1.92),r*.12,r*.12,r*.23,c,d);
     if(this.quality>=2)this.core.draw(x-sx*r*(enemy?1.80:2.52),y,z-sz*r*(enemy?1.80:2.52),r*.072,r*.072,r*.14,c,d);
   }
 }
 status(e,k,t){
   if(e.frozen>0){this.ring(e.x,e.z,e.r*1.37,0x92edff);if(this.quality>0)for(let i=0;i<3;i++){const a=i*TAU/3+t*.3;this.shard.draw(e.x+sin(a)*e.r*.82,.13+(.15+i*.045)*k,e.z+cos(a)*e.r*.82,.08*k,.17*k,.07*k,0xb2f5ff,a);}}
   else if(e.fire>0||e.poison>0){
     const c=e.fire?0xff7d32:0x87ec42;this.glow(e.x,e.z,e.r*1.36,c);
     if(this.quality>0)this.core.draw(e.x+cos(t*3+e.age)*e.r*.5,k*.65+abs(sin(t*8+e.age))*.34,e.z+sin(t*3+e.age)*e.r*.5,.07,.12,.07,c);
   }
   if(e.tell)this.ring(e.x,e.z,e.r*1.35,0xff3654);
 }
 warning(w,t){
   if(!w.length){this.ring(w.x,w.z,w.r,0xff304e,.062);if(this.quality>=1)this.ring(w.x,w.z,w.r*.91,0xffb35d,.069);}
 }
 loot(a,y,t){
   if(this.quality===0)return;
   const c=a.kind==='gem'?0x40e7b9:a.kind==='coin'?0xffcb51:a.kind==='heart'?0xff526a:0x78f544;
   this.glow(a.x,a.z,a.kind==='coin'?.42:.33,c,.043);
   if(this.quality>=2&&a.kind!=='gem')this.shard.draw(a.x+.11*sin(t*4+a.x),y+.22,a.z,.035,.06,.035,0xfff8d2,t);
 }
 abilities(a,p,t){
   for(const id of ['rage','sprint','time','whirl','stealth','shield','invincible','magnet','spinach']){
     const v=a.buff(id);if(!v)continue;const def=SKILL_FX[id],r=id==='time'?2.6:id==='magnet'?2.1:id==='whirl'?1.8:1.04;
     this.glow(p.x,p.z,r*1.45,def.c);this.ring(p.x,p.z,r+.1*sin(t*5),def.c);
     const n=3+this.quality*2;
     for(let i=0;i<n;i++){
       const ang=t*(id==='whirl'?7:2.3)+i*TAU/n,rad=r*(id==='magnet'?(1-.4*((t*.7+i/n)%1)):.9);
       const px=p.x+sin(ang)*rad,pz=p.z+cos(ang)*rad,py=.16+.26*abs(sin(t*3+i));
       if(id==='whirl')this.streak.draw(px,.45,pz,.11,.07,.43,def.edge,ang+Math.PI/2);
       else if(id==='time')this.shard.draw(px,.07,pz,.045,.032,.14,def.edge,ang);
       else if(id==='stealth')this.core.draw(px,py,pz,.065,.10,.065,def.edge);
       else this.shard.draw(px,py,pz,.055,.098,.065,def.c,ang);
     }
   }
   if(a.motion){
     const dir=a.motion.yaw,dx=sin(dir),dz=cos(dir),col=a.motion.roll?0xa8e5fb:0xffdb6d;
     for(let i=1;i<=3+this.quality;i++){
       const b=i/(3+this.quality),px=p.x-dx*b*1.65,pz=p.z-dz*b*1.65;
       this.streak.draw(px,.16,pz,.075*(1-b*.5),.06,.48,col,dir);
       this.glow(px,pz,.4*(1-b*.5),col,.052);
     }
   }
   for(const q of a.zones){
     const def=q.kind==='poison'?SKILL_FX.poison:q.kind==='mine'?SKILL_FX.mine:q.kind==='bubble'?SKILL_FX.bubbletrap:SKILL_FX.firetrail;
     this.glow(q.x,q.z,q.r*1.18,def.c,.045);this.ring(q.x,q.z,q.r,def.c,.064);
     if(q.kind==='mine'){this.core.draw(q.x,.29,q.z,.07,.07,.07,abs(sin(t*6))>.55?0xff6142:0xffdd5c);continue;}
     const n=3+this.quality*2;
     for(let i=0;i<n;i++){
       const ang=t*.75+i*TAU/n,phase=(t*.9+i/n)%1,px=q.x+sin(ang)*q.r*.56,pz=q.z+cos(ang)*q.r*.56;
       if(q.kind==='fire')this.streak.draw(px,.18+phase*.33,pz,.08*(1-phase*.6),.16*(1-phase*.6),.08,phase>.5?0xff872f:0xffe66b,ang,.5);
       else if(q.kind==='bubble'){this.ring(px,pz,.24*(1-phase*.35),0x85edff,.14+phase*.40);this.core.draw(px,.18+phase*.39,pz,.040,.055,.040,0xcaffff);}
       else this.shell.draw(px,.18+phase*.40,pz,.14*(1-phase*.6),.12,.12,phase>.5?0x5eaa34:0xa2e65d);
     }
   }
 }
 step(dt){
   // Directional sparks are born at the real projectile/body contact, then
   // fan out along the hit direction. 36 events, fixed instance buffers.
   this.contacts=this.contacts.filter(q=>{
     if(q.fresh)q.fresh=false;else q.t+=dt;
     const u=q.t/q.life;if(u>=1)return false;
     const fall=1-u,heavy=q.heavy?1.45:1,base=q.armor?0xbceaff:q.colors[0]||0xffc267;
     const n=(q.heavy?5:3)+this.quality;
     if(u<.48){const r=(.075+.10*q.power)*heavy*(1-u*1.6);
       this.core.draw(q.x,q.y,q.z,r,r*.8,r,0xfff5dc);
     }
     for(let i=0;i<n;i++){
       const a=q.yaw+(i/(n-1)-.5)*1.9+(i%2?.16:-.13);
       const dist=(.12+u*.58)*heavy*(.5+q.power*.65);
       const x=q.x+sin(a)*dist,z=q.z+cos(a)*dist,y=q.y+sin(u*Math.PI)*(.09+.055*(i%3));
       const c=i%3===0?0xfff4c8:q.colors.length?q.colors[i%q.colors.length]:base;
       const w=.025*fall*heavy,l=(.10+.16*q.power)*fall*heavy;
       this.streak.draw(x,y,z,w,w,l,c,a,(i%3-1)*.22);
       if(q.armor&&i%2===0&&this.quality>0)this.shard.draw(x,y,z,w*1.3,w*1.6,w,c,a,u*4);
     }
     if(q.heavy&&u<.75)this.glow(q.x,q.z,.28*heavy*fall,base,q.y-.03);
     return true;
   });
   this.events=this.events.filter(q=>{
     q.t+=dt;const u=q.t/q.life;if(u>=1)return false;
     const {p:s,x,z,y,seed}=q,fall=1-u,spread=s.r*(1-(1-u)**2),n=min(36,Math.ceil(s.count*(.65+this.quality*.24)));
     const ground=!['speed','rise','leaf','mist','debris','break'].includes(s.shape);
     if(ground){this.ring(x,z,max(.15,spread),s.c);if(this.quality>0)this.ring(x,z,max(.15,spread*.78),s.edge,.095);}
     this.glow(x,z,max(.15,s.r*.65*fall),s.c);
     for(let i=0;i<n;i++){
       const a=seed+i*TAU/n,dist=s.shape==='inward'?s.r*fall:spread*(.64+.25*sin(i*2.5)),py=y+sin(u*Math.PI)*(.25+.3*abs(cos(i*2.1)));
       const px=x+sin(a+(s.shape==='spiral'?u*2:0))*dist,pz=z+cos(a+(s.shape==='spiral'?u*2:0))*dist;
       const c=i%3===0?s.edge:s.c,b=(.05+.055*abs(sin(i*2.3)))*fall;
       switch(s.shape){
         case 'break': {
           // Ballistic cartoon shards/dust, not body pieces. The arc lands
           // before the pooled effect ends, without physics bodies.
           const elevation=Math.max(.045,.18+u*(1.22+.18*(i%3))-1.62*u*u);
           this.shard.draw(px,elevation,pz,b*1.6,b*1.35,b,c,a+u*8,u*5);
           break;
         }
         case 'ice':case 'debris':case 'leaf': this.shard.draw(px,py,pz,b*1.25,b*2.3,b,c,a+u*4,u*3);break;
         case 'rise': this.core.draw(x+sin(a)*dist*.55,y+u*1.4,pz,b,b*1.8,b,c);break;
         case 'mist': this.shell.draw(px,y+u*.48,pz,b*2.4,b*1.9,b*2.4,c);break;
         case 'wave':case 'spiral':case 'clock': this.streak.draw(px,.12,pz,b*.9,b*.6,b*3.5,c,a+Math.PI/2);break;
         default:this.streak.draw(px,py,pz,b*.65,b*.65,b*3.5,c,a);break;
       }
     }
     return true;
   });
   for(const b of this.batches)b.flush();
 }
}
