import * as T from '../lib/three.module.js';
import { group, part, ball, drum, ring, cord, anchor, bake } from './hero.js';

const gold = 0xffbe16,
  red = 0xf6382a,
  dark = 0x192947,
  cream = 0xfff3c5,
  wood = 0xac5321,
  teal = 0x05b6ae;
const turn = Math.PI / 2;
export function cutter() {
  let g = new T.Group();
  ball(g, wood, 0, 0.24, 0, 1, 0.48, 1.64);
  ball(g, red, 0, 0.41, 0, 1.02, 0.38, 1.7);
  ball(g, cream, 0, 0.529, 0, 1.034, 0.29, 1.69);
  ball(g, wood, 0, 0.66, 0, 0.934, 0.23, 1.56);
  for (let s of [-1, 1])
    for (let i = -1; i <= 1; i++) {
      ball(g, dark, s * (i === 0 ? 0.99 : 0.84), 0.358, i * 0.85, 0.091, 0.112, 0.124);
    }
  drum(g, wood, 0, 1.83, -0.62, 0.055, 0.073, 2.16);
  ball(g, gold, 0, 2.95, -0.62, 0.102);
  for (let i = 0; i < 5; i++)
    ball(g, red, 0.086 + i * 0.149, 2.723 + 0.043 * Math.sin(i * 1.62), -0.62, 0.142, 0.168 - i * 0.024, 0.039);
  drum(g, teal, 0, 2.003, -0.592, 0.055, 0.98, 1.24, 3).scale.z = 0.25;
  let a = group(g, 0, 1.79, -0.42);
  a.scale.setScalar(0.31);
  anchor(a, cream);
  for (let i of [-1, 1]) ball(g, cream, i * 0.88, 0.12, -0.81, 0.31, 0.1, 0.893);
  bake(g);
  return g;
}

// Fantasy sailor launchers: the origin is the handle (inside the hand), +Z
// is the firing direction. The modeled trigger loop is visible, not floating.
export function launcher(kind) {
  const g = new T.Group();
  const base = [dark,wood,gold,0x935038,0x18aab2,0x266ac2,0x68412a,0x293c51,0x3743a2,0x922c32][kind];
  const tip = [gold,teal,red,dark,cream,0x98faff,0xc49a58,0xe6b952,0xffdf38,0xff8225][kind];
  const material = kind===3 ? 0x7c4130 : base;
  // Rounded wooden/polished grip and guard.
  ball(g,wood,0,-0.03,-0.055,0.12,0.255,0.132,24).rotation.x=0.27;
  cord(g,tip,0.034, [0,-0.13,0.10],[0,-0.17,0.28],[0,0.02,0.37],[0,0.17,0.28]);
  if(kind>=6){
    const h=group(g,0,.26,.12);h.rotation.x=turn;
    const tube=(x,length,r,c)=>{
      drum(h,c,x,length*.5,0,r,r,length,28);
      ring(h,tip,x,length,0,r,.035).rotation.x=turn;
      drum(h,dark,x,length+.04,0,r*.66,r*.66,.02,24);
    };
    if(kind===6){
      ball(g,wood,0,.28,-.15,.18,.22,.44);
      for(const x of [-.14,.14])tube(x,.95,.13,0x4e5b67);
      ball(g,wood,0,.20,.58,.25,.15,.27);
      for(let j=0;j<4;j++)cord(g,0xc09b60,.021,[-.19,.28,.39+j*.09],[.19,.28,.39+j*.09]);
    }else if(kind===7){
      ball(g,base,0,.28,.24,.23,.20,.39);
      tube(0,.62,.09,0x778b9e);ring(h,tip,0,.22,0,.15,.025).rotation.x=turn;
      drum(g,0x60452d,0,-.02,.24,.10,.11,.32,12).rotation.x=-.12;
      for(let j=0;j<4;j++)ball(g,tip,.205,.30,.07+j*.09,.034,.043,.038);
    }else if(kind===8){
      ball(g,base,0,.28,.24,.27,.25,.42);
      tube(0,.87,.14,0x4670bc);
      for(let i=0;i<3;i++)ring(h,tip,0,.28+i*.23,0,.205,.042).rotation.x=turn;
      for(const sign of [-1,1])cord(g,tip,.048,[sign*.20,.30,.08],[sign*.30,.32,.36],[sign*.13,.30,.78]);
    }else{
      ball(g,base,0,.28,.18,.28,.26,.39);
      tube(0,.87,.22,0x7c3540);
      for(const sign of [-1,1]) {
        ball(g,0xd75424,sign*.24,.28,.26,.10,.15,.25);
        cord(g,tip,.042,[sign*.21,.25,.04],[sign*.31,.29,.38],[sign*.20,.30,.77]);
      }
      ring(h,tip,0,.62,0,.25,.05).rotation.x=turn;
    }
  }else{
  const h=group(g,0,0.27,0.04); h.rotation.x=turn;
  ball(h,material,0,0.04,0,0.22,0.24,0.215,24);
  drum(h,material,0,0.35,0,0.188,0.225,0.65,26);
  ring(h,tip,0,0.02,0,0.215,0.034).rotation.x=turn;
  ring(h,tip,0,0.66,0,0.202,0.045).rotation.x=turn;
  drum(h,tip,0,0.74,0,0.205,0.203,0.11,28);
  drum(h,0x11172a,0,0.805,0,0.147,0.147,0.021,28);
  for(let side of [-1,1]) {
    ball(g,tip,side*0.184,0.27,0.20,0.036,0.085,0.105,16);
    ball(g,0xffe7ae,side*0.182,0.27,0.39,0.036,0.045,0.045,12);
  }
  if (kind===1) {
    drum(h,cream,0,0.76,0,0.045,0.045,0.48,16);
    drum(h,teal,0,1.025,0,0.007,0.112,0.25,5);
  } else if (kind===2) {
    for(let side of [-1,1]) cord(g,red,0.068,[0,0.30,0.45],[side*0.32,0.33,0.32],[side*0.41,0.32,0.08]);
  } else if(kind===3) {
    ball(g,0x29314c,0,0.37,0.40,0.243,0.23,0.245,24);
    ring(h,gold,0,0.54,0,0.245,0.036).rotation.x=turn;
  } else if(kind===4) {
    ball(h,0x66efff,0,0.89,0,0.154,0.20,0.154,24);
    ball(h,cream,0.06,0.965,0.086,0.044);
  } else if(kind===5) {
    for(let i=-1;i<=1;i++) drum(h,tip,0.10*i,0.9,0,0.009,0.075,0.30,5).rotation.z=-i*0.28;
  }
  }
  bake(g);
  const upgrades=[group(g),group(g)];
  // Gold protective rings and a glowing fantasy energy chamber show evolution.
  for(let i=0;i<2;i++){
    const a=upgrades[i];
    for(const side of [-1,1]) {
      ball(a,i?0x5bf7be:gold,side*(i?0.205:0.207),0.29,0.22+i*0.27,0.067,0.11,0.16,16);
      if(i) ring(a,cream,side*0.207,0.29,0.46,0.08,0.024);
    }
    if(!i) {
      const coil=group(a,0,0.27,0.48);coil.rotation.x=turn;
      ring(coil,gold,0,0,0,0.24,0.032).rotation.x=turn;
    }
    bake(a);a.visible=false;
  }
  const energy=ball(g,0xffcc42,0,0.27,0.69,0.082,0.082,0.082,16);
  energy.material=new T.MeshBasicMaterial({color:0xffcc42});
  energy.visible=false;
  const mouth=group(g,0,0.27,kind===6?1.1:kind===7?.8:kind>=8?1.03:kind===1?1.18:kind===5?1.06:0.87);
  g.userData.muzzle=mouth;g.userData.evolution=upgrades;g.userData.energy=energy;
  return g;
}
