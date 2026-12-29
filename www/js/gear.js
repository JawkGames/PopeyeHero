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

export function launcher(kind) {
  let g = new T.Group(),
    h = group(g);
  h.rotation.x = turn;
  let base = [dark, wood, gold, 0x935038, 0x18aab2, 0x266ac2][kind],
    tip = [gold, teal, red, dark, cream, 0x98faff][kind];
  ball(h, base, 0, 0.26, 0, 0.289);
  drum(h, base, 0, 0.54, 0, 0.233, 0.28, 0.61);
  for (let z of [0.34, 0.81]) ring(h, tip, 0, z, 0, 0.25, 0.046).rotation.x = turn;
  if (kind === 1) {
    drum(h, cream, 0, 0.68, 0, 0.06, 0.06, 0.72);
    drum(h, teal, 0, 1.11, 0, 0.01, 0.14, 0.29, 5);
  } else if (kind === 4) {
    ball(h, 0x66efff, 0, 0.87, 0, 0.216);
    ball(h, cream, 0.083, 1.01, 0.104, 0.059);
  } else if (kind === 5) {
    for (let i = -1; i < 2; i++) drum(h, tip, 0.12 * i, 0.926, 0, 0.01, 0.124, 0.38, 5).rotation.z = -i * 0.37;
  } else drum(h, 0x0c1427, 0, 0.835, 0, 0.194, 0.19, 0.03);
  bake(g);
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
    const o = new T.InstancedMesh(m.geometry, m.material, 28);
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
      if (!m || a.enemy || m.count === 28) return false;
      dummy.position.set(a.x, a.y, a.z);
      dummy.rotation.y = a.kind === 'boomerang' ? t * 19 : a.yaw;
      dummy.scale.setScalar(a.size);
      dummy.updateMatrix();
      m.setMatrixAt(m.count++, dummy.matrix);
      return true;
    },
  };
}
