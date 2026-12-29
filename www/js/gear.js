import * as T from '../lib/three.module.js';
import { group, ball, drum, ring, cord, anchor, bake } from './hero.js';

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
  const base = [dark,wood,gold,0x935038,0x18aab2,0x266ac2][kind];
  const tip = [gold,teal,red,dark,cream,0x98faff][kind];
  const material = kind===3 ? 0x7c4130 : base;
  // Rounded wooden/polished grip and guard.
  ball(g,wood,0,-0.03,-0.055,0.12,0.255,0.132,24).rotation.x=0.27;
  cord(g,tip,0.034, [0,-0.13,0.10],[0,-0.17,0.28],[0,0.02,0.37],[0,0.17,0.28]);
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
  const mouth=group(g,0,0.27,kind===1?1.18:kind===5?1.06:0.87);
  g.userData.muzzle=mouth;g.userData.evolution=upgrades;g.userData.energy=energy;
  return g;
}

// Batch projectiles by shape, including multi-shot builds.
export function ordnance(parent) {
  const models = {};
  for (let key of ['anchor', 'boomerang', 'harpoon', 'fish', 'ice', 'bomb']) {
    let g = new T.Group();
    if (key === 'anchor') {
      let a = group(g);
      a.rotation.x = -turn;
      a.scale.setScalar(1.92);
      anchor(a, 0x2949ae);
      ball(g, gold, 0, 0.12, 0, 0.28);
    }
    if (key === 'boomerang') {
      for (let i of [-1, 1]) {
        cord(g, gold, 0.358, [0, 0, 0.57], [i * 0.894, 0, 0.083], [i * 1.66, 0, -0.72]);
        ball(g, red, i * 1.21, 0, -0.252, 0.397);
      }
    }
    if (key === 'harpoon') {
      let a = group(g);
      a.rotation.x = turn;
      drum(a, wood, 0, -0.41, 0, 0.31, 0.31, 3.67);
      drum(a, teal, 0, 1.19, 0, 0, 1.06, 2.18, 5);
      drum(a, gold, 0, -1.77, 0, 0.42, 0.42, 0.45);
    }
    if (key === 'fish') {
      ball(g, 0xff8927, 0, 0, 0, 1, 0.878, 1.34);
      for (let i of [-1, 1]) {
        ball(g, red, 0.34 * i, 0, -1.43, 0.48, 0.33, 0.8).rotation.y = -i * 0.64;
        ball(g, dark, 0.506 * i, 0.55, 0.478, 0.22);
      }
    }
    if (key === 'ice') {
      let a = group(g);
      a.rotation.x = turn;
      drum(a, 0x91faff, 0, 0.46, 0, 0, 1, 1.52, 5);
      drum(a, 0x009fed, 0, -0.805, 0, 1, 0, 1, 5);
    }
    if (key === 'bomb') {
      ball(g, dark, 0, 0, 0, 1);
      drum(g, gold, 0, 0.91, 0, 0.28, 0.36, 0.3);
      cord(g, wood, 0.116, [0, 0.91, 0], [0, 1.26, 0], [0, 1.43, -0.54]);
      ball(g, red, 0, 1.43, -0.54, 0.2);
    }
    bake(g);
    let m = g.children[0];
    const o = new T.InstancedMesh(m.geometry, m.material, 180);
    o.frustumCulled = false;
    o.count = 0;
    parent.add(o);
    models[key] = o;
  }
  const dummy = new T.Object3D();
  return {
    reset() {
      for (let mesh of Object.values(models)) {
        mesh.count = 0;
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
    draw(a, t) {
      let m = models[a.kind];
      if (!m || a.enemy || a.element || m.count >= 180) return false;
      dummy.position.set(a.x, a.y, a.z);
      dummy.rotation.y = a.kind === 'boomerang' ? t * 19 : a.yaw;
      dummy.scale.setScalar(a.size);
      dummy.updateMatrix();
      m.setMatrixAt(m.count++, dummy.matrix);
      return true;
    },
  };
}
