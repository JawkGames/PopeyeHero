import * as T from '../lib/three.module.js';
import { GLTFLoader } from '../lib/GLTFLoader.js';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';

const pi = Math.PI,
  dark = 0x172748,
  red = 0xf33a34,
  gold = 0xffb727,
  skin = 0xf8a77d,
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
  const face = (await new GLTFLoader().loadAsync(new URL('../art/popeye-kafa.glb', import.meta.url).href)).scene;
  face.traverse((m) => {
    if (m.isMesh) {
      m.material.side = T.FrontSide;
      m.material.normalScale.setScalar(0.65);
    }
  });
  const root = new T.Group(),
    body = group(root, 0, 1.12),
    torso = group(body),
    neck = group(body, 0, 0.98, 0.04);
  // Splayed shoes and flared trousers
  const legs = [],
    arms = [];
  for (let s of [-1, 1]) {
    let leg = group(body, s * 0.235, -0.07);
    legs.push(leg);
    drum(leg, blue, 0, -0.39, 0, 0.195, 0.242, 0.76);
    ball(leg, blue, 0, -0.12, 0, 0.213, 0.23, 0.221);
    ring(leg, 0x15489a, 0, -0.72, 0, 0.211, 0.036).rotation.x = pi / 2;
    let boot = group(leg, 0, -0.88, 0.085);
    boot.rotation.y = s * 0.18;
    ball(boot, 0x11182c, 0, -0.092, 0.045, 0.267, 0.09, 0.398);
    ball(boot, 0x282f45, 0, -0.012, 0.04, 0.263, 0.173, 0.397);
    ball(boot, 0x28324a, 0, 0.074, -0.084, 0.238, 0.181, 0.208);
    bake(leg);
    let arm = group(body, 0.54 * s, 0.66, 0);
    arms.push(arm);
    ball(arm, dark, 0, -0.09, 0, 0.247, 0.29, 0.26);
    drum(arm, dark, 0, -0.228, 0, 0.234, 0.258, 0.19);
    ring(arm, 0xffab20, 0, -0.32, 0, 0.231, 0.041).rotation.x = pi / 2;
    ball(arm, skin, 0, -0.47, 0.02, 0.166, 0.22, 0.175);
    let fore = group(arm, 0, -0.52, 0.02);
    fore.rotation.x = -0.97;
    ball(fore, skin, 0, -0.32, 0, 0.306, 0.432, 0.308, 22);
    ball(fore, skin, 0, -0.74, 0, 0.221, 0.245, 0.21);
    for (let k = 0; k < 4; k++) ball(fore, skin, (k - 1.5) * 0.088, -0.869, 0.075, 0.085, 0.124, 0.123);
    ball(fore, skin, -s * 0.159, -0.734, 0.12, 0.116, 0.17, 0.126).rotation.z = -s * 0.34;
    let ink = group(fore, s * 0.233, -0.319, 0.194);
    ink.rotation.y = s * 0.88;
    ink.scale.setScalar(0.193);
    anchor(ink, 0x38394a);
    bake(arm);
  }
  ball(torso, blue, 0, -0.05, 0, 0.458, 0.29, 0.34);
  ball(torso, dark, 0, 0.53, 0, 0.606, 0.604, 0.396, 24);
  drum(torso, dark, 0, 0.32, 0, 0.529, 0.438, 0.475).scale.z = 0.77;
  drum(torso, 0x402637, 0, 0.082, 0, 0.471, 0.468, 0.153).scale.z = 0.79;
  ball(torso, gold, 0, 0.08, 0.357, 0.16, 0.099, 0.044);
  ball(torso, 0x9e4524, 0, 0.08, 0.389, 0.091, 0.054, 0.025);
  for (let i = 0; i < 2; i++) ball(torso, gold, 0, 0.291 + i * 0.16, 0.389, 0.048, 0.048, 0.027);
  ball(torso, white, 0, 0.89, 0.131, 0.362, 0.215, 0.229);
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
  face.scale.setScalar(0.89);
  face.position.set(0.012, -0.16, 0.04);
  neck.add(face);
  let hat = group(neck, 0, 1.307, 0.004);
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
  let phase = 0;
  root.userData.pose = (time, dt, moving = false, firing = 0, power = false, home = false) => {
    phase += dt * (moving ? 12 : 4);
    let pace = moving ? Math.sin(phase) : 0;
    body.position.y = 1.12 + (moving ? 0.105 * Math.abs(pace) : 0.022 * Math.sin(time * 3));
    body.rotation.z = 0.043 * (moving ? pace : Math.sin(time * 2));
    body.rotation.x = (moving ? 0.115 : 0) - firing * 0.68;
    neck.rotation.y = (home ? 0.18 : 0.05) * Math.sin(time * 1.9);
    neck.rotation.x = home ? 0.03 * Math.cos(time * 2) : -0.12;
    legs.forEach((l, i) => {
      let s = i ? 1 : -1;
      l.rotation.x = s * pace * 0.72;
      l.rotation.z = s * 0.066;
      let a = arms[i];
      a.rotation.z =
        s * (power ? 1.5 : home && i === 0 ? 0.71 + 0.08 * Math.sin(time * 3) : 0.35 + 0.055 * Math.cos(time * 3));
      a.rotation.x =
        home && i === 0 ? -1.69 + 0.12 * Math.sin(time * 2) : -0.21 - s * pace * 0.62 - (i ? firing * 6 : 0);
    });
  };
  root.userData.pose(0, 0);
  return root;
}
