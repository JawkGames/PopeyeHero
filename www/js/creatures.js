// Miniature clay bestiary. Figures are sculpted in local coordinates, facing +Z.
// Parts of the same animation channel are baked into a single indexed mesh.
import * as T from '../lib/three.module.js';
import { BOSS_NAMES, cycleHues } from './bosses.js';

const templates = [],
  base = new Map(), sourcePalettes=new Map();
const clay = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.69, metalness: 0 });
const ink = 0x23203e,
  milk = 0xfff3db,
  white = 0xffffff,
  blush = 0xff786b,
  red = 0xf43832,
  gold = 0xffbc21,
  sun = 0xffe463,
  bark = 0x9c4435,
  sand = 0xe78043,
  mint = 0x5be9c4,
  leaf = 0x38b956,
  lime = 0xa0e545,
  teal = 0x087e8b,
  ice = 0xb3faff,
  sky = 0x49bafe,
  blue = 0x2351b2,
  indigo = 0x433584,
  lilac = 0xb47bfc,
  plum = 0x882f7c,
  pink = 0xff658e,
  gray = 0x807397,
  coal = 0x443456,
  lava = 0xff580e;
const both = (f) => {
    f(-1);
    f(1);
  },
  TAU = Math.PI * 2;
function circle(n, f, off = 0) {
  for (let i = 0; i < n; i++) {
    let a = (i * TAU) / n + off;
    f(Math.sin(a), Math.cos(a), a, i);
  }
}
function unit(kind, n) {
  const key = kind + n;
  if (!base.has(key)) {
    let geo;
    if (kind === 'ball') geo = new T.SphereGeometry(1, n, Math.max(4, Math.round(n * 0.64)));
    if (kind === 'point') geo = new T.ConeGeometry(1, 2, n);
    if (kind === 'stick') geo = new T.CylinderGeometry(1, 1, 2, n);
    base.set(key, geo);
  }
  return base.get(key);
}

function sculpt(id) {
  const palette=new Set();
  const parts = Array.from({ length: 4 }, () => ({ p: [], n: [], c: [], i: [] }));
  let part = 0;
  const mat = new T.Matrix4(),
    norm = new T.Matrix3(),
    q = new T.Quaternion(),
    e = new T.Euler(),
    v = new T.Vector3();
  function stamp(g, c, x = 0, y = 0, z = 0, w = 1, h = w, d = w, rz = 0, rx = 0, ry = 0) {
    const { p, n, i, c: rgb } = parts[part],
      { position, normal } = g.attributes,
      offset = p.length / 3;
    const color = new T.Color(c);palette.add(color.getHex());
    mat.makeRotationFromQuaternion(q.setFromEuler(e.set(rx, ry, rz, 'ZXY')));
    mat.scale(v.set(w, h, d));
    mat.setPosition(x, y, z);
    norm.getNormalMatrix(mat);
    for (let k = 0; k < position.count; k++) {
      v.fromBufferAttribute(position, k).applyMatrix4(mat);
      p.push(v.x, v.y, v.z);
      const yShade = 0.79 + 0.17 * Math.min(1, Math.max(0, v.y));
      v.fromBufferAttribute(normal, k).applyMatrix3(norm).normalize();
      n.push(v.x, v.y, v.z);
      // Warm tops, lavender undersides.
      const t = yShade + 0.095 * v.y;
      rgb.push(color.r * t, color.g * (t * 0.94 + 0.055), color.b * (t * 0.77 + 0.23));
    }
    for (const a of g.index.array) i.push(a + offset);
  }
  function ball(c, x, y, z, w, h = w, d = w, rz, rx, ry) {
    const s = Math.max(w, h, d);
    stamp(
      unit(
        'ball',
        s > 0.37 ? (Math.min(w, h, d) < 0.112 ? 10 : 24) : s > 0.21 ? 16 : s > 0.115 ? 12 : s > 0.072 ? 9 : 7,
      ),
      c,
      x,
      y,
      z,
      w,
      h,
      d,
      rz,
      rx,
      ry,
    );
  }
  const tip = (c, x, y, z, w, h, rz = 0, rx = 0, d = w) => stamp(unit('point', 9), c, x, y, z, w, h, d, rz, rx);
  const stick = (c, x, y, z, w, h, d = w, rz, rx) => stamp(unit('stick', 12), c, x, y, z, w, h, d, rz, rx);
  function ring(c, x, y, z, r, th, rx = Math.PI / 2, rz = 0) {
    stamp(new T.TorusGeometry(r, th, 6, 16), c, x, y, z, 1, 1, 1, rz, rx);
  }
  function path(c, r, ...coords) {
    let points = [];
    for (let i = 0; i < coords.length; i += 3) points.push(new T.Vector3(...coords.slice(i, i + 3)));
    stamp(
      new T.TubeGeometry(new T.CatmullRomCurve3(points), Math.max(5, Math.min(20, points.length * 2)), r, 5, false),
      c,
    );
  }
  function limbs(f) {
    both((s) => {
      part = s < 0 ? 1 : 2;
      f(s);
    });
    part = 0;
  }
  function extra(f) {
    part = 3;
    f();
    part = 0;
  }
  function feet(c = ink, w = 0.208, y = 0.14) {
    const mount = flutter.has(id) ? both : limbs;
    mount((s) => {
      ball(c, s * w, y, 0.083, 0.158, y, 0.204, 0, 0, 0.22 * s);
      ball(c, s * w * 0.859, y + 0.098, 0.006, 0.121, 0.208, 0.127, 0.185 * s);
    });
  }
  function eye(x, y, z, r = 0.108, patch = false) {
    ball(patch ? ink : white, x, y, z, r, r * 1.12, r * 0.69);
    if (patch) return;
    ball(ink, x * 0.947, y + 0.009, z + r * 0.511, r * 0.657, r * 0.803, r * 0.39);
    ball(white, x * 0.947 - r * 0.204, y + r * 0.334, z + r * 0.846, r * 0.22);
  }
  // mood: 0 = curious, 1 = grumpy, 2 = soft, 3 = eyepatch
  function face(y = 0.75, z = 0.42, w = 0.177, mood = 0, r = 0.108) {
    both((s) => {
      eye(s * w, y, z, r, mood === 3 && s < 0);
      if (mood !== 2) ball(ink, s * w, y + r * 0.958, z + 0.019, r * 0.855, 0.027, 0.039, s * (mood ? 0.35 : -0.07));
      if (mood !== 1) ball(blush, s * w * 1.42, y - r * 0.84, z - 0.053, 0.064, 0.035, 0.058);
    });
  }
  function mouth(y = 0.593, z = 0.458, c = ink) {
    path(c, 0.019, -0.077, y, z, 0, y - 0.034, z + 0.01, 0.077, y, z);
  }
  function tummy(c = milk, w = 0.315, y = 0.5, z = 0.325) {
    ball(c, 0, y, z, w, 0.268, 0.146);
  }
  function orb(c, y = 0.645, w = 0.485, h = 0.461, d = 0.44) {
    ball(c, 0, y, 0, w, h, d);
  }
  function beast(c, foot = c, y = 0.645) {
    feet(foot);
    orb(c, y);
  }
  function arms(c, b = 0.442, y = 0.57, angle = 0.4) {
    limbs((s) => ball(c, b * s * 0.94, y+0.018, 0.037, 0.147, 0.245, 0.157, s * angle));
  }
  function snout(c = milk, y = 0.575, z = 0.457) {
    both((s) => ball(c, 0.076 * s, y, z, 0.12, 0.095, 0.078));
    ball(ink, 0, y + 0.063, z + 0.055, 0.07, 0.047, 0.052);
  }
  function ears(c, inner = pink, h = 0.17, w = 0.13, b = 0.31, y = 1) {
    both((s) => {
      ball(c, s * b, y, -0.032, w, h, 0.097, -0.36 * s);
      ball(inner, s * b, y + 0.012, 0.037, w * 0.623, h * 0.68, 0.046, -0.36 * s);
    });
  }
  function horn(c, b = 0.293, y = 1.105, w = 0.112, h = 0.158) {
    both((s) => tip(c, s * b, y, 0.014, w, h, -0.381 * s));
  }
  function crown(y = 1.17, b = 0.212) {
    stick(gold, 0, y, 0, b, 0.055);
    ring(sun, 0, y - 0.046, 0, b, 0.025);
    circle(5, (x, z) => {
      tip(gold, x * b, y + 0.083, z * b, 0.097, 0.116, -0.22 * x, 0.22 * z);
      ball(sun, x * b * 1.21, y + 0.197, z * b * 1.21, 0.046);
    });
    ball(red, 0, y + 0.017, b, 0.059, 0.068, 0.038);
  }
  function flower(c, y = 1.096, x = 0, z = 0) {
    circle(5, (a, b, t) => ball(c, x + a * 0.128, y, z + b * 0.128, 0.099, 0.059, 0.103, 0, 0, t));
    ball(gold, x, y + 0.055, z, 0.102, 0.064, 0.102);
  }
  function tuft(c, y = 1.056) {
    both((s) => ball(c, 0.076 * s, y, -0.007, 0.08, 0.183, 0.075, -0.671 * s, -0.43));
  }
  function bill(y = 0.62, z = 0.456, c = gold) {
    ball(c, 0, y, z, 0.16, 0.085, 0.155);
    ball(sand, 0, y - 0.06, z, 0.128, 0.052, 0.128);
  }
  function flippers(c, y = 0.43, b = 0.4) {
    limbs((s) => ball(c, s * b, y, 0.016, 0.216, 0.089, 0.25, -s * 0.382, 0, s * 0.369));
  }
  function wings(c, mid) {
    limbs((s) => {
      for (let j = 0; j < 3; j++)
        ball(
          j === 1 ? mid : c,
          s * (0.51 + j * 0.059),
          0.56 + j * 0.14,
          -0.11,
          0.291,
          0.102,
          0.092,
          s * (0.28 + j * 0.244),
        );
    });
  }
  function scarf(c = red) {
    ring(c, 0, 0.493, 0, 0.419, 0.068);
    ball(c, 0.23, 0.46, 0.397, 0.096);
    ball(c, 0.32, 0.324, 0.391, 0.087, 0.181, 0.051, 0.42);
  }
  function tentacles(c, accent) {
    circle(8, (x, z, a, i) => {
      part = (i % 2) + 1;
      ball(c, x * 0.334, 0.222, z * 0.328, 0.106, 0.195, 0.147, 0, -0.33 * z, a);
      ball(c, x * 0.449, 0.116, z * 0.436, 0.105, 0.109, 0.138, 0, 0, a);
      ball(accent, x * 0.495, 0.12, z * 0.492, 0.063, 0.05, 0.068);
    });
    part = 0;
  }
  function fins(c, accent, z = -0.534, y = 0.627) {
    ball(c, 0, y, z + 0.112, 0.122, 0.118, 0.189);
    both((side) => {
      ball(c, 0.126 * side, y, z - 0.117, 0.193, 0.075, 0.092, 0, 0, side * 0.608);
      ball(accent, 0.221 * side, y + 0.018, z - 0.191, 0.083, 0.067, 0.062, 0, 0, side * 0.608);
    });
  }
  function spots(c, y = 0.815, z = -0.38, s = 0.092) {
    ball(c, 0, y, z, s, s, 0.056, -0.017, 0.38);
    both((side) => ball(c, 0.19 * side, y + 0.053, z + 0.068, s * 0.693, s * 0.733, 0.049, 0, 0.381, -side * 0.281));
  }
  function feathers(c, accent) {
    both((side) => ball(c, side * 0.078, 0.669, -0.469, 0.103, 0.084, 0.201, 0, 0.327, -side * 0.433));
    ball(accent, 0, 0.708, -0.501, 0.091, 0.081, 0.201, 0, 0.421);
  }
  function fang(y = 0.55, z = 0.466) {
    both((s) => tip(milk, s * 0.115, y, z, 0.05, 0.08, Math.PI));
  }
  function star(c, x, y, z, r) {
    ball(c, x, y, z, r * 0.51, r * 0.51, 0.044);
    circle(5, (a, b, t) => tip(c, x + a * r * 0.497, y + b * r * 0.497, z, r * 0.339, r * 0.505, -t, 0, 0.046));
  }
  switch (id) {
    // The harbor
    case 0: // Snapping crab
      orb(red, 0.523, 0.492, 0.342, 0.395);
      spots(blush, 0.76, -0.216, 0.068);
      ball(sand, 0, 0.406, 0.313, 0.304, 0.17, 0.093);
      limbs((s) => {
        for (let i = 0; i < 3; i++)
          ball(red, s * (0.36 + i * 0.041), 0.165, 0.219 - i * 0.19, 0.081, 0.195, 0.075, s * 0.764);
        ball(red, 0.5 * s, 0.552, 0.007, 0.12, 0.191, 0.103, -s * 0.932);
        ball(red, 0.646 * s, 0.712, 0.039, 0.158, 0.163, 0.134);
        ball(blush, 0.718 * s, 0.812, 0.06, 0.087, 0.145, 0.102, 0.15 * s);
        ball(red, 0.581 * s, 0.806, 0.065, 0.058, 0.101, 0.086, 0.41 * s);
      });
      both((s) => ball(red, 0.198 * s, 0.84, 0.129, 0.106, 0.213, 0.105, -s * 0.16));
      face(0.939, 0.19, 0.213, 1, 0.138);
      mouth(0.58, 0.398);
      break;
    case 1: // Jellyfish
      tentacles(lilac, pink);
      orb(pink, 0.71, 0.488, 0.419, 0.468);
      ring(0xffa4ca, 0, 0.554, 0, 0.444, 0.061);
      circle(7, (x, z) => ball(0xffb6dd, 0.307 * x, 1, 0.299 * z, 0.067, 0.042, 0.067));
      face(0.759, 0.443, 0.159, 2);
      mouth(0.669, 0.473);
      break;
    case 2: // Puffer
      beast(teal, gold);
      tummy(sun, 0.386, 0.557, 0.315);
      flippers(gold, 0.652, 0.522);
      circle(10, (x, z, a) => {
        if (z < 0.67) tip(gold, x * 0.469, 0.742, z * 0.466, 0.087, 0.16, -x * 1.28, z * 1.28);
      });
      circle(6, (x, z) => tip(sun, x * 0.287, 1.051, z * 0.277, 0.082, 0.122, -x * 0.56, z * 0.55));
      face(0.794, 0.403, 0.197, 1);
      ring(sand, 0, 0.574, 0.493, 0.069, 0.041, 0);
      ball(ink, 0, 0.574, 0.481, 0.06);
      break;
    case 3: // Turtle with hexagonal shell
      orb(teal, 0.553, 0.539, 0.418, 0.533);
      ring(lime, 0, 0.553, 0, 0.527, 0.057);
      circle(6, (x, z) => ball(leaf, 0.313 * x, 0.811, 0.311 * z, 0.184, 0.113, 0.184, -0.398 * x, 0.398 * z));
      ball(lime, 0, 0.962, 0, 0.221, 0.057, 0.221);
      limbs((s) => {
        both((z) => ball(leaf, 0.363 * s, 0.172, z * 0.229, 0.155, 0.169, 0.157));
      });
      ball(lime, 0, 0.599, 0.424, 0.335, 0.32, 0.31);
      face(0.667, 0.689, 0.133, 0, 0.087);
      mouth(0.525, 0.731);
      break;
    case 4: // Gull
      beast(milk, gold);
      wings(white, gray);
      feathers(white, gray);
      face(0.76, 0.409, 0.162, 1);
      bill(0.625);
      tuft(gray);
      scarf(blue);
      break;
    case 5: // Corsair
      tentacles(indigo, lilac);
      orb(lilac, 0.656, 0.451, 0.42, 0.43);
      face(0.707, 0.402, 0.176, 3, 0.125);
      ring(plum, 0, 0.484, 0.424, 0.086, 0.039, 0);
      path(ink, 0.032, -0.37, 0.903, 0.225, -0.165, 0.714, 0.433, 0.105, 0.543, 0.413);
      extra(() => {
        ball(ink, 0, 1.041, 0, 0.556, 0.099, 0.502);
        ball(ink, 0, 1.132, -0.036, 0.377, 0.296, 0.374);
        both((s) => ball(ink, s * 0.353, 1.158, 0.103, 0.305, 0.148, 0.182, s * 0.315));
        path(
          gold,
          0.031,
          -0.603,
          1.246,
          0.153,
          -0.302,
          1.202,
          0.31,
          0,
          1.406,
          0.198,
          0.302,
          1.202,
          0.31,
          0.603,
          1.246,
          0.153,
        );
        ball(milk, 0, 1.199, 0.326, 0.122, 0.116, 0.052);
        both((s) => ball(ink, 0.047 * s, 1.21, 0.373, 0.03));
        stick(milk, 0, 1.101, 0.347, 0.067, 0.047, 0.036);
      });
      break;
    case 6: // Circus seal
      beast(0x6483ba, blue);
      spots(ice);
      flippers(blue, 0.39, 0.447);
      tummy(ice);
      face(0.745, 0.413, 0.184, 2);
      snout();
      extra(() => {
        ball(red, 0, 1.253, 0, 0.188);
        ring(milk, 0, 1.253, 0, 0.179, 0.023, 1.57, 0.49);
      });
      break;
    case 7: // Swordfish
      beast(blue, sky);
      fins(blue, sky);
      spots(sky);
      tummy(ice);
      flippers(sky, 0.607, 0.52);
      tip(sky, 0, 1.123, -0.11, 0.244, 0.253, 0.0, -0.33, 0.207);
      face(0.753, 0.414, 0.197, 1);
      tip(ice, 0, 0.655, 0.682, 0.116, 0.332, 0, 1.416);
      break;
    case 8: // Pearl, resting in a scalloped shell
      feet(plum);
      ball(pink, 0, 0.315, 0, 0.565, 0.16, 0.492);
      ball(plum, 0, 0.409, 0, 0.485, 0.106, 0.437);
      for (let k = -3; k <= 3; k++) {
        let t = k * 0.346;
        ball(
          k % 2 ? pink : 0xff93bf,
          Math.sin(t) * 0.376,
          0.52 + Math.cos(t) * 0.356,
          -0.245,
          0.152,
          0.422,
          0.102,
          -t,
          -0.22,
        );
      }
      ball(milk, 0, 0.717, 0.161, 0.336);
      face(0.763, 0.469, 0.14, 2, 0.089);
      mouth(0.643, 0.49);
      break;
    case 9: // Angler
      beast(indigo, teal);
      fins(teal, indigo);
      spots(lilac);
      flippers(lilac, 0.629, 0.513);
      face(0.761, 0.413, 0.189, 1);
      ball(ink, 0, 0.528, 0.403, 0.244, 0.124, 0.08);
      fang(0.559, 0.465);
      extra(() => {
        path(teal, 0.044, 0, 0.986, -0.189, 0, 1.337, 0.037, 0, 1.338, 0.368, 0, 1.188, 0.499);
        ball(sun, 0, 1.175, 0.502, 0.127);
        ball(white, -0.037, 1.217, 0.599, 0.036);
      });
      break;

    // Woodland
    case 10:
      feet(leaf);
      orb(red, 0.686, 0.446, 0.461, 0.439);
      arms(leaf, 0.431);
      circle(5, (x, z, a) => ball(leaf, 0.205 * x, 1.075, 0.207 * z, 0.123, 0.054, 0.244, 0, 0.236, a));
      stick(leaf, 0, 1.182, 0, 0.048, 0.095, 0.046, -0.243);
      circle(10, (x, z) => {
        if (z < 0.4) ball(sun, 0.429 * x, 0.77, 0.413 * z, 0.024, 0.036, 0.026);
      });
      circle(11, (x, z) => ball(sun, 0.361 * x, 0.43, 0.357 * z, 0.025, 0.041, 0.025));
      face(0.775, 0.403, 0.158);
      mouth(0.625, 0.444);
      break;
    case 11: // King bolete
      beast(milk, bark, 0.539);
      arms(sand, 0.414, 0.414);
      face(0.602, 0.422, 0.175, 1);
      snout(milk, 0.439, 0.42);
      ball(red, 0, 1.019, 0, 0.652, 0.338, 0.651);
      ring(milk, 0, 0.934, 0, 0.601, 0.051);
      circle(7, (x, z) => ball(milk, 0.469 * x, 1.239, 0.469 * z, 0.102, 0.048, 0.102, -x * 0.501, 0.49 * z));
      crown(1.367);
      break;
    case 12:
      beast(gold, ink);
      tip(ink, 0, 0.639, -0.53, 0.123, 0.183, 0, -1.57);
      wings(ice, white);
      face(0.777, 0.407, 0.16, 1);
      mouth(0.633, 0.44);
      ring(ink, 0, 0.489, 0, 0.435, 0.045);
      ring(ink, 0, 0.333, 0, 0.342, 0.05);
      both((s) => {
        ball(ink, 0.191 * s, 1.108, -0.045, 0.033, 0.202, 0.033, -s * 0.472);
        ball(ink, 0.287 * s, 1.269, -0.038, 0.069);
      });
      break;
    case 13:
      feet(mint);
      ball(mint, 0, 0.29, 0, 0.368, 0.191, 0.56);
      ball(sand, 0, 0.734, -0.171, 0.513, 0.506, 0.419);
      both((s) => {
        const points = [];
        for (let j = 0; j <= 15; j++) {
          const a = j * 0.551,
            r = 0.014 + j * 0.016;
          points.push(s * (0.513 - r * r * 1.46), 0.734 + Math.cos(a) * r, -0.171 + Math.sin(a) * r);
        }
        path(gold, 0.034, ...points);
      });
      ball(mint, 0, 0.556, 0.362, 0.301, 0.313, 0.274);
      both((s) => ball(mint, 0.132 * s, 0.824, 0.453, 0.073, 0.237, 0.074, -s * 0.235));
      face(0.986, 0.506, 0.17, 2, 0.101);
      mouth(0.542, 0.637);
      break;
    case 14:
      beast(leaf, lime);
      both((s) => ball(lime, 0.143 * s, 0.766, -0.402, 0.095, 0.21, 0.059, -s * 0.572, 0.267));
      arms(lime, 0.432, 0.405);
      circle(10, (x, z, a, i) =>
        ball(i % 2 ? milk : white, x * 0.413, 0.719 + z * 0.413, 0.161, 0.122, 0.209, 0.093, -a),
      );
      ball(gold, 0, 0.746, 0.296, 0.357, 0.352, 0.247);
      face(0.791, 0.513, 0.146, 2, 0.094);
      mouth(0.652, 0.531);
      break;
    case 15:
      beast(sand, bark);
      arms(bark);
      face(0.698, 0.411, 0.18, 1);
      fang(0.484, 0.421);
      ball(bark, 0, 1.014, 0, 0.542, 0.203, 0.524);
      circle(12, (x, z) => ball(0x793646, x * 0.461, 0.958, z * 0.452, 0.08));
      stick(bark, 0, 1.247, 0, 0.063, 0.125, 0.059, -0.247);
      ball(leaf, 0.152, 1.265, 0, 0.161, 0.054, 0.116, 0.28);
      break;
    case 16:
      ball(bark, 0.324, 0.794, -0.348, 0.323, 0.587, 0.278, -0.392);
      ball(sand, 0.381, 1.054, -0.369, 0.313, 0.291, 0.271);
      beast(sand, bark);
      ears(bark, milk, 0.157);
      face(0.759, 0.414, 0.197);
      snout();
      both((s) => ball(milk, 0.055 * s, 0.508, 0.529, 0.044, 0.074, 0.023));
      arms(bark, 0.409, 0.424);
      break;
    case 17: // Ancient stump
      feet(bark, 0.247, 0.17);
      stick(bark, 0, 0.66, 0, 0.487, 0.391);
      stick(sand, 0, 1.041, 0, 0.448, 0.032);
      ring(bark, 0, 1.075, 0, 0.267, 0.022);
      ring(bark, 0, 1.075, 0, 0.127, 0.022);
      circle(11, (x, z) => ball(bark, x * 0.443, 0.629, z * 0.443, 0.08, 0.396, 0.079));
      limbs((s) => {
        ball(bark, 0.561 * s, 0.662, 0, 0.113, 0.289, 0.12, -s * 0.64);
        ball(leaf, 0.721 * s, 0.902, 0, 0.179);
      });
      both((s) => ball(leaf, s * 0.309, 1.076, -0.102, 0.207, 0.16, 0.271));
      flower(milk, 1.206, -0.251, -0.066);
      face(0.729, 0.478, 0.192, 1, 0.134);
      snout(sand, 0.543, 0.504);
      break;
    case 18:
      feet(leaf, 0.277);
      orb(leaf, 0.585, 0.518, 0.41, 0.427);
      tummy(lime, 0.364, 0.509, 0.307);
      spots(lime, 0.716, -0.368);
      both((s) => ball(leaf, 0.247 * s, 0.936, 0.109, 0.21));
      face(0.954, 0.238, 0.241, 2, 0.155);
      path(ink, 0.019, -0.223, 0.66, 0.386, 0, 0.567, 0.454, 0.223, 0.66, 0.386);
      break;
    case 19:
      limbs((s) => {
        ball(lilac, 0.436 * s, 0.819, 0, 0.241, 0.437, 0.117, -0.619 * s);
        ball(plum, 0.509 * s, 0.949, 0.073, 0.147, 0.16, 0.065);
        ball(mint, 0.516 * s, 0.965, 0.128, 0.089);
        ball(indigo, 0.447 * s, 0.388, 0.022, 0.207, 0.211, 0.118);
      });
      feet(plum, 0.135);
      ball(plum, 0, 0.572, 0, 0.251, 0.425, 0.242);
      ball(milk, 0, 0.773, 0.126, 0.312);
      tuft(ink, 1.114);
      face(0.793, 0.406, 0.149, 2, 0.102);
      break;

    // Desert
    case 20: // Prickly pear
      feet(teal, 0.172);
      ball(leaf, 0, 0.682, 0, 0.369, 0.56, 0.358);
      limbs((s) => {
        ball(leaf, 0.422 * s, 0.56, 0, 0.21, 0.121, 0.117, s * 0.29);
        ball(leaf, 0.536 * s, 0.69 + s * 0.071, 0, 0.113, 0.22 + s * 0.066, 0.116);
        tip(sun, 0.536 * s, 0.944 + s * 0.132, 0, 0.042, 0.071);
      });
      circle(8, (x, z) => tip(milk, x * 0.343, 0.926, z * 0.328, 0.043, 0.085, -x * 0.987, z * 0.987));
      circle(7, (x, z) => tip(milk, x * 0.359, 0.481, z * 0.346, 0.042, 0.085, -x * 1.631, z * 1.631));
      flower(pink, 1.221);
      face(0.776, 0.33, 0.154, 1, 0.095);
      mouth(0.641, 0.353);
      break;
    case 21: // Scorpion
      orb(plum, 0.401, 0.483, 0.311, 0.367);
      limbs((s) => {
        for (let i = 0; i < 3; i++) ball(indigo, 0.37 * s, 0.182, 0.204 - i * 0.177, 0.236, 0.073, 0.079, -s * 0.512);
        ball(plum, 0.507 * s, 0.386, 0.234, 0.142, 0.081, 0.207, -s * 0.207, 0, -s * 0.561);
        ball(lilac, 0.583 * s, 0.418, 0.402, 0.148, 0.157, 0.131);
        both((t) => tip(lilac, 0.576 * s + t * 0.075, 0.454, 0.532, 0.056, 0.112, t * 0.13, 1.337));
      });
      extra(() => {
        let j = 0;
        for (const [x, y, z] of [
          [0, 0.481, -0.341],
          [0.019, 0.694, -0.469],
          [0.091, 0.919, -0.412],
          [0.159, 1.077, -0.25],
          [0.202, 1.119, -0.036],
        ])
          ball(j++ % 2 ? indigo : plum, x, y, z, 0.171);
        tip(gold, 0.214, 1.022, 0.133, 0.097, 0.169, 0, 2.231);
      });
      face(0.487, 0.334, 0.158, 1);
      fang(0.315, 0.341);
      break;
    case 22: // Hedgehog
      beast(bark, sand);
      arms(sand, 0.408, 0.493);
      circle(11, (x, z, a, i) =>
        tip(i % 2 ? sand : bark, x * 0.498, 0.647 + z * 0.463, -0.089, 0.157, 0.24, -a, -0.331),
      );
      circle(8, (x, z, a) => tip(bark, x * 0.33, 0.754 + z * 0.286, -0.374, 0.169, 0.302, -a, -0.933));
      ball(milk, 0, 0.605, 0.236, 0.394, 0.383, 0.253);
      face(0.68, 0.458, 0.164, 2, 0.092);
      ball(sand, 0, 0.553, 0.472, 0.13, 0.076, 0.15);
      ball(ink, 0, 0.573, 0.59, 0.069);
      break;
    case 23: // Gilded sphinx
      beast(indigo, gold);
      tummy(gold);
      both((s) => {
        ball(blue, s * 0.388, 0.76, -0.089, 0.22, 0.484, 0.248, 0.258 * s);
        for (let j = 0; j < 4; j++)
          ball(gold, s * (0.465 - j * 0.048), 0.432 + j * 0.179, -0.037, 0.218, 0.041, 0.249);
      });
      ball(blue, 0, 1.038, -0.103, 0.538, 0.228, 0.384);
      horn(gold, 0.297, 1.217, 0.176, 0.231);
      horn(ink, 0.3, 1.226, 0.122, 0.157);
      ball(gold, 0, 1.043, 0.302, 0.435, 0.079, 0.105);
      ball(gold, 0, 1.238, 0.344, 0.097, 0.183, 0.069);
      ball(mint, 0, 1.224, 0.386, 0.058, 0.102, 0.059);
      face(0.815, 0.396, 0.177, 1, 0.113);
      snout(sand, 0.637, 0.422);
      both((s) => ball(gold, 0.362 * s, 0.378, 0.29, 0.103, 0.151, 0.129, s * 0.376));
      break;
    case 24: // Fennec
      beast(0xffab57, bark);
      ball(sand, 0.133, 0.612, -0.48, 0.14, 0.133, 0.272, 0, 0.427, -0.467);
      ball(milk, 0.235, 0.691, -0.682, 0.123);
      arms(sand, 0.423, 0.461);
      ears(sand, pink, 0.365, 0.192, 0.316, 1.114);
      face(0.763, 0.411, 0.177, 2);
      snout();
      tummy(milk, 0.239, 0.432, 0.298);
      break;
    case 25: // Scarab
      feet(ink, 0.195);
      orb(teal, 0.651, 0.438, 0.454, 0.421);
      limbs((s) => {
        ball(mint, s * 0.397, 0.689, -0.047, 0.181, 0.418, 0.286, s * 0.431);
        ball(teal, s * 0.416, 0.725, 0.106, 0.127, 0.302, 0.148, s * 0.431);
        ball(gold, s * 0.448, 0.715, 0.22, 0.058, 0.262, 0.055, s * 0.431);
      });
      ring(gold, 0, 0.816, 0, 0.393, 0.044);
      both((s) => tip(gold, s * 0.182, 1.116, 0, 0.089, 0.207, -s * 0.525));
      ball(gold, 0, 1.207, -0.023, 0.192);
      ball(sun, 0, 1.239, 0.117, 0.094);
      face(0.674, 0.397, 0.163, 1);
      mouth(0.533, 0.419);
      break;
    case 26: // Cobra
      ring(teal, 0, 0.144, 0, 0.342, 0.139);
      ring(leaf, 0, 0.32, 0, 0.248, 0.13);
      ball(teal, 0, 0.573, 0, 0.201, 0.407, 0.211);
      ball(gold, 0, 0.551, 0.124, 0.172, 0.383, 0.118);
      limbs((s) => {
        ball(teal, s * 0.298, 0.903, -0.09, 0.242, 0.423, 0.122, -s * 0.58);
        ball(leaf, s * 0.314, 0.954, -0.019, 0.205, 0.324, 0.097, -s * 0.58);
        ball(sun, s * 0.411, 1.071, 0.043, 0.089, 0.116, 0.048, -s * 0.58);
      });
      ball(leaf, 0, 0.947, 0.157, 0.341, 0.281, 0.296);
      face(0.994, 0.418, 0.142, 1, 0.091);
      fang(0.791, 0.395);
      path(red, 0.017, 0, 0.824, 0.391, 0, 0.745, 0.53, 0, 0.664, 0.564);
      break;
    case 27: // Pot mimic
      feet(bark);
      orb(sand, 0.576, 0.426, 0.392, 0.442);
      both((s) => ring(bark, s * 0.431, 0.693, 0, 0.138, 0.05, 0));
      stick(sand, 0, 0.957, 0, 0.246, 0.117);
      ring(bark, 0, 1.088, 0, 0.288, 0.06);
      stick(ink, 0, 1.083, 0, 0.263, 0.012);
      ring(teal, 0, 0.42, 0, 0.391, 0.032);
      ring(milk, 0, 0.469, 0, 0.411, 0.018);
      ring(gold, 0, 0.817, 0, 0.36, 0.047);
      face(0.646, 0.413, 0.164, 1, 0.093);
      extra(() => {
        ball(mint, 0.02, 1.207, -0.041, 0.133);
        ball(teal, -0.113, 1.373, 0.004, 0.068);
      });
      break;
    case 28: // Roadrunner
      beast(blue, gold);
      feathers(blue, sky);
      tummy(milk);
      wings(sky, mint);
      face(0.765, 0.411, 0.164, 1);
      bill(0.597, 0.51);
      extra(() => {
        for (let j = 0; j < 3; j++)
          ball(
            [red, lava, gold][j],
            0.036 * j,
            1.179 - j * 0.071,
            -0.073 - j * 0.128,
            0.084,
            0.234,
            0.091,
            -0.18,
            -0.285 - j * 0.369,
          );
      });
      break;
    case 29: // Genie
      ball(teal, 0, 0.527, 0, 0.376, 0.383, 0.382);
      circle(6, (x, z) => ball(ice, 0.252 * x, 0.175, 0.247 * z, 0.165));
      limbs((s) => {
        ball(teal, s * 0.412, 0.552, 0.074, 0.137, 0.195, 0.123, -s * 0.686);
        ring(gold, s * 0.468, 0.668, 0.077, 0.115, 0.034, 1.57, -s * 0.686);
      });
      ball(mint, 0, 0.805, 0, 0.424, 0.362, 0.401);
      face(0.821, 0.374, 0.17, 1);
      mouth(0.703, 0.389);
      both((s) => ball(indigo, s * 0.105, 0.665, 0.388, 0.151, 0.056, 0.069, s * 0.227));
      ball(indigo, 0, 0.518, 0.328, 0.111, 0.2, 0.116, 0, -0.352);
      extra(() => {
        ball(milk, 0, 1.145, -0.039, 0.461, 0.255, 0.449);
        both((s) => ball(white, s * 0.146, 1.106, 0.192, 0.324, 0.116, 0.214, s * 0.363));
        ball(gold, 0, 1.125, 0.37, 0.116, 0.13, 0.06);
        ball(red, 0, 1.125, 0.403, 0.088, 0.099, 0.046);
        ball(pink, 0.077, 1.369, 0.189, 0.085, 0.244, 0.083, -0.426);
      });
      break;

    // Frost
    case 30:
      feet(gold);
      orb(ink, 0.661, 0.434, 0.519, 0.4);
      ball(milk, 0, 0.524, 0.215, 0.339, 0.329, 0.235);
      both((s) => ball(milk, 0.134 * s, 0.792, 0.257, 0.194, 0.222, 0.152));
      face(0.82, 0.385, 0.127, 2, 0.084);
      bill(0.68, 0.39);
      arms(ink, 0.434, 0.546, 0.6);
      extra(() => {
        ring(red, 0, 1.075, 0, 0.271, 0.056);
        ball(red, 0, 1.161, 0, 0.296, 0.198, 0.294);
        ball(white, 0, 1.369, 0, 0.083);
      });
      break;
    case 31:
      beast(white, ice);
      ball(ice, 0, 0.5, -0.426, 0.102);
      arms(white, 0.451, 0.54);
      ears(white, 0xf5acc1, 0.132, 0.152, 0.319, 0.99);
      face(0.772, 0.407, 0.184, 0, 0.093);
      snout(ice);
      scarf(sky);
      break;
    case 32:
      beast(sky, blue);
      spots(blue, 0.754, -0.389);
      flippers(blue, 0.603, 0.52);
      tummy(ice);
      face(0.764, 0.414, 0.167, 2);
      tip(milk, 0, 1.231, 0.185, 0.118, 0.331, 0, 0.404);
      both((s) => ball(blue, s * 0.133, 0.728, -0.495, 0.199, 0.084, 0.186, s * 0.279));
      mouth(0.626, 0.437);
      break;
    case 33:
      feet(sand);
      orb(coal, 0.661, 0.476, 0.484, 0.434);
      feathers(coal, ink);
      tummy(milk);
      both((s) => ball(white, 0.201 * s, 0.794, 0.252, 0.214, 0.224, 0.131));
      arms(ink, 0.456, 0.576, 0.335);
      face(0.82, 0.352, 0.21, 1, 0.093);
      ball(gold, 0, 0.691, 0.448, 0.199, 0.199, 0.157);
      ball(lava, 0, 0.663, 0.529, 0.162, 0.138, 0.143);
      ball(ink, 0, 0.638, 0.641, 0.127, 0.022, 0.034);
      tuft(coal, 1.095);
      break;
    case 34:
      beast(0xb86449, bark);
      spots(milk, 0.755, -0.39, 0.058);
      ears(sand, milk, 0.116, 0.099, 0.413, 0.898);
      face(0.761, 0.412, 0.164, 2, 0.092);
      snout();
      ball(red, 0, 0.642, 0.53, 0.089);
      arms(bark, 0.43, 0.438);
      extra(() =>
        both((s) => {
          path(bark, 0.048, s * 0.208, 1.007, 0, s * 0.278, 1.211, 0, s * 0.512, 1.428, 0);
          path(bark, 0.039, s * 0.348, 1.283, 0, s * 0.366, 1.382, 0, s * 0.371, 1.467, 0);
          path(bark, 0.036, s * 0.264, 1.172, 0, s * 0.437, 1.181, 0, s * 0.558, 1.268, 0);
        }),
      );
      break;
    case 35: // King of snow
      beast(ice, blue);
      limbs((s) => {
        ball(ice, 0.49 * s, 0.52, 0.025, 0.201, 0.344, 0.198, s * 0.16);
        ball(blue, 0.534 * s, 0.287, 0.126, 0.184);
        ball(sky, 0.391 * s, 0.13, 0.124, 0.148, 0.099, 0.154);
      });
      circle(10, (x, z) => ball(white, x * 0.374, 0.737 + z * 0.389, 0.132, 0.144));
      ball(sky, 0, 0.758, 0.295, 0.374, 0.316, 0.217);
      face(0.806, 0.496, 0.148, 1, 0.092);
      ball(indigo, 0, 0.632, 0.478, 0.203, 0.09, 0.051);
      fang(0.63, 0.521);
      horn(indigo, 0.382, 1.209, 0.146, 0.224);
      tuft(white, 1.151);
      break;
    case 36: // Snowball
      feet(ice, 0.182, 0.092);
      ball(milk, 0, 0.438, 0, 0.437, 0.38, 0.428);
      ball(white, 0, 0.944, 0, 0.363);
      ring(red, 0, 0.681, 0, 0.307, 0.063);
      for (let i = 0; i < 2; i++) ball(ink, 0, 0.471 - i * 0.174, 0.406 - i * 0.021, 0.049);
      face(0.978, 0.337, 0.139, 2, 0.076);
      tip(sand, 0, 0.899, 0.46, 0.066, 0.137, 0, 1.602);
      limbs((s) => {
        ball(bark, s * 0.523, 0.582, 0, 0.039, 0.239, 0.038, -s * 1.07);
        ball(bark, s * 0.604, 0.668, 0, 0.019, 0.082, 0.02, -s * 0.19);
      });
      extra(() => {
        stick(indigo, 0, 1.262, 0, 0.358, 0.04);
        stick(indigo, 0, 1.37, 0, 0.231, 0.114);
        ring(gold, 0, 1.32, 0, 0.235, 0.029);
      });
      break;
    case 37:
      beast(milk, gold);
      spots(0xb8caeb);
      wings(ice, white);
      both((s) => ball(0xb8caeb, s * 0.182, 0.765, 0.319, 0.238, 0.236, 0.127));
      face(0.796, 0.423, 0.18, 1, 0.138);
      tip(gold, 0, 0.642, 0.463, 0.077, 0.107, Math.PI, 0.195);
      horn(ice, 0.31, 1.044, 0.12, 0.185);
      break;
    case 38: // Arctic fox
      ball(ice, 0.332, 0.727, -0.314, 0.207, 0.389, 0.196, -0.763);
      ball(white, 0.523, 0.915, -0.311, 0.166);
      beast(0x8798c7, indigo);
      arms(blue, 0.398, 0.432, 0.245);
      horn(blue, 0.321, 1.094, 0.195, 0.261);
      both((s) => tip(ice, 0.325 * s, 1.097, 0.071, 0.111, 0.155, -s * 0.381));
      face(0.757, 0.413, 0.168, 1);
      snout(white);
      fang(0.475, 0.488);
      both((s) => ball(white, s * 0.306, 0.614, 0.261, 0.203, 0.115, 0.12, s * 0.421));
      break;
    case 39: // Walking crystal
      feet(blue, 0.22, 0.137);
      circle(
        5,
        (x, z, a, i) => {
          let h = 0.148 + 0.106 * (i % 2);
          tip(i % 2 ? mint : sky, 0.353 * x, 0.716, 0.321 * z, 0.209, h + 0.205, -0.567 * x, 0.567 * z);
          tip(blue, 0.312 * x, 0.374, 0.306 * z, 0.203, 0.199, Math.PI);
        },
        Math.PI,
      );
      stick(teal, 0, 0.646, 0.031, 0.348, 0.304);
      tip(ice, 0, 1.131, 0.031, 0.341, 0.219);
      face(0.709, 0.367, 0.139, 1, 0.092);
      mouth(0.561, 0.38);
      both((s) => ball(ice, s * 0.386, 0.492, 0.131, 0.106, 0.166, 0.159, s * 0.36));
      break;

    // Crater
    case 40: // Salamander
      feet(red, 0.313, 0.133);
      ball(lava, 0, 0.433, 0, 0.366, 0.366, 0.332);
      tummy(gold, 0.251, 0.407, 0.231);
      ball(red, 0, 0.811, 0, 0.53, 0.344, 0.422);
      spots(gold, 0.913, -0.376, 0.066);
      limbs((s) => {
        for (let j = -1; j <= 1; j++) ball(lava, 0.535 * s, 0.825 + j * 0.141, 0, 0.172, 0.054, 0.071, s * j * 0.611);
      });
      face(0.876, 0.382, 0.21, 2, 0.125);
      mouth(0.707, 0.402);
      tuft(gold, 1.15);
      break;
    case 41: // Crowned walking volcano
      feet(coal, 0.276, 0.162);
      stamp(new T.CylinderGeometry(0.298, 0.611, 0.792, 12), coal, 0, 0.688, 0);
      ring(red, 0, 1.1, 0, 0.307, 0.083);
      stick(gold, 0, 1.143, 0, 0.281, 0.028);
      circle(6, (x, z, a, i) =>
        ball(lava, x * 0.359, 0.977, z * 0.361, 0.07, 0.124 + (i % 2) * 0.075, 0.07, 0.35 * x, -0.36 * z),
      );
      circle(9, (x, z, a, i) => ball(i % 2 ? coal : ink, 0.486 * x, 0.314, 0.482 * z, 0.151, 0.156, 0.15));
      face(0.713, 0.435, 0.166, 1, 0.112);
      mouth(0.595, 0.486, red);
      limbs((s) => {
        ball(coal, s * 0.561, 0.523, 0.072, 0.216);
        ring(lava, s * 0.592, 0.493, 0.078, 0.192, 0.026, 1.57, -s * 0.34);
      });
      extra(() => {
        ball(lava, 0.015, 1.292, 0, 0.114);
        ball(gold, -0.069, 1.516, -0.052, 0.079);
        ball(sand, 0.126, 1.423, 0.031, 0.051);
      });
      break;
    case 42: // Firecracker
      beast(ink, sand);
      face(0.711, 0.422, 0.196, 0, 0.123);
      ring(gray, 0, 0.519, 0, 0.448, 0.024);
      stick(gray, 0, 1.118, 0, 0.139, 0.078, 0.129, -0.138);
      extra(() => {
        path(sand, 0.034, 0, 1.163, 0, 0.027, 1.339, 0, 0.145, 1.387, 0, 0.266, 1.336, 0);
        star(gold, 0.275, 1.344, 0, 0.151);
        ball(lava, 0.282, 1.331, 0.052, 0.059);
      });
      break;
    case 43: // Vampire bat
      feet(plum, 0.136, 0.105);
      ball(plum, 0, 0.634, 0, 0.368, 0.468, 0.347);
      horn(indigo, 0.247, 1.074, 0.139, 0.226);
      face(0.746, 0.318, 0.144, 1, 0.11);
      fang(0.537, 0.337);
      limbs((s) => {
        ball(indigo, s * 0.464, 0.701, -0.114, 0.397, 0.223, 0.092, s * 0.441);
        for (let j = 0; j < 3; j++)
          tip(indigo, s * (0.401 + j * 0.173), 0.482 + 0.072 * j, -0.111, 0.143, 0.158, 3.14 + s * 0.167, 0, 0.068);
        path(lilac, 0.034, 0.278 * s, 0.765, -0.097, 0.558 * s, 0.952, -0.092, 0.831 * s, 0.936, -0.109);
      });
      break;
    case 44: // Little flame
      feet(red, 0.167, 0.121);
      orb(lava, 0.56, 0.447, 0.405, 0.415);
      tip(lava, 0.057, 1.052, -0.019, 0.351, 0.404, -0.287);
      both((s) => tip(lava, s * 0.318, 0.876, 0.016, 0.112, 0.302, -s * 0.27));
      ball(gold, 0, 0.534, 0.245, 0.319, 0.324, 0.211);
      tip(gold, -0.037, 0.837, 0.191, 0.199, 0.233, 0.279);
      face(0.611, 0.419, 0.148, 2, 0.097);
      mouth(0.492, 0.453);
      break;
    case 45: // Stone imp
      beast(gray, coal);
      horn(coal, 0.32, 1.173, 0.139, 0.224);
      wings(coal, gray);
      face(0.754, 0.417, 0.169, 1, 0.112);
      snout(coal);
      fang(0.477, 0.501);
      both((s) => ball(lava, 0.215 * s, 0.945, 0.281, 0.047));
      break;
    case 46:
      feet(sand);
      orb(ink, 0.575, 0.417, 0.417, 0.39);
      circle(9, (x, z, a) => ball(coal, x * 0.39, 0.548 + z * 0.364, 0, 0.145, 0.176, 0.159, -a));
      circle(6, (x, z, a) => ball(coal, x * 0.274, 0.625 + z * 0.261, -0.242, 0.159));
      face(0.651, 0.354, 0.18, 2, 0.138);
      ball(red, 0, 0.47, 0.376, 0.068);
      ball(gold, 0, 0.47, 0.42, 0.039);
      extra(() => {
        ball(lava, 0.017, 1.092, 0, 0.067);
        ball(sand, 0.079, 1.246, -0.011, 0.05);
        ball(gold, -0.03, 1.363, -0.039, 0.042);
      });
      break;
    case 47: // Crater dragon
      beast(red, coal);
      wings(lava, gold);
      horn(coal, 0.31, 1.154, 0.135, 0.281);
      for (let i = 0; i < 3; i++) tip(gold, 0, 1.165 - i * 0.036, -0.209 * i, 0.118, 0.201, 0, -0.339 * i);
      face(0.764, 0.42, 0.18, 1, 0.113);
      ball(sand, 0, 0.554, 0.421, 0.273, 0.141, 0.184);
      both((s) => ball(bark, 0.121 * s, 0.604, 0.565, 0.041, 0.029, 0.042));
      fang(0.443, 0.556);
      path(red, 0.094, 0, 0.364, -0.24, 0.387, 0.289, -0.387, 0.614, 0.301, -0.374, 0.691, 0.431, -0.384);
      tip(gold, 0.695, 0.531, -0.386, 0.119, 0.125);
      break;
    case 48:
      beast(lava, gold);
      feathers(lava, gold);
      tummy(sun);
      wings(red, gold);
      face(0.794, 0.412, 0.17, 1, 0.106);
      bill(0.657, 0.46);
      circle(5, (x, z, a, i) =>
        ball(i % 2 ? gold : red, x * 0.193, 1.152, z * 0.177, 0.069, 0.262, 0.092, -x * 0.496, z * 0.5),
      );
      ball(sun, 0, 1.161, 0, 0.105, 0.253, 0.08);
      break;
    case 49: // Geode
      beast(coal, ink);
      arms(ink);
      circle(7, (x, z, a, i) =>
        tip(i % 2 ? plum : lilac, x * 0.284, 1.146 - i * 0.017, z * 0.263, 0.136, 0.237, -x * 0.56, z * 0.573),
      );
      ball(plum, 0, 0.651, 0.217, 0.401, 0.386, 0.272);
      face(0.727, 0.466, 0.161, 2, 0.116);
      mouth(0.576, 0.483);
      both((s) => ball(lilac, s * 0.288, 0.544, 0.383, 0.067));
      break;

    // Celestial
    case 50:
      beast(lilac, indigo);
      face(0.722, 0.42, 0.149, 2, 0.103);
      ring(pink, 0, 0.48, 0, 0.621, 0.092, 1.65, -0.264);
      ring(gold, 0, 0.48, 0, 0.736, 0.031, 1.65, -0.264);
      ball(mint, -0.255, 0.969, 0.136, 0.081);
      ball(indigo, -0.127, 1.068, 0.028, 0.059);
      mouth(0.602, 0.44);
      break;
    case 51: // Tin can robot
      feet(blue, 0.196, 0.152);
      stick(ice, 0, 0.723, 0, 0.446, 0.38);
      ring(ice, 0, 1.078, 0, 0.403, 0.049);
      ring(blue, 0, 0.349, 0, 0.387, 0.066);
      ball(indigo, 0, 0.765, 0.309, 0.389, 0.236, 0.221);
      both((s) => {
        ball(mint, s * 0.151, 0.776, 0.51, 0.056, 0.113, 0.036);
        ball(gold, s * 0.442, 0.799, 0, 0.084, 0.149, 0.134);
      });
      limbs((s) => {
        ball(blue, 0.484 * s, 0.455, 0.049, 0.097, 0.194, 0.104, s * 0.471);
        ball(sky, 0.548 * s, 0.326, 0.089, 0.123);
      });
      extra(() => {
        stick(blue, 0, 1.213, 0, 0.033, 0.134);
        ball(red, 0, 1.369, 0, 0.099);
      });
      break;
    case 52:
      feet(sand, 0.205, 0.161);
      ball(gold, 0, 0.682, 0, 0.407, 0.414, 0.292);
      circle(5, (x, z, a) => {
        ball(gold, x * 0.419, 0.682 + z * 0.419, 0, 0.18, 0.28, 0.144, -a);
        ball(sun, x * 0.467, 0.682 + z * 0.467, 0.086, 0.119, 0.179, 0.082, -a);
      });
      face(0.731, 0.27, 0.14, 2, 0.104);
      mouth(0.618, 0.292);
      extra(() => {
        ring(mint, 0, 1.325, 0, 0.205, 0.028, 1.32);
      });
      break;
    case 53: // Dreamweaver
      beast(indigo, plum);
      arms(lilac, 0.48, 0.485, 0.238);
      face(0.727, 0.434, 0.17, 2, 0.111);
      circle(7, (x, z, a) => ball(ice, 0.369 * x, 0.404, 0.367 * z, 0.129, 0.125, 0.126));
      ball(milk, 0, 0.581, 0.402, 0.135, 0.157, 0.094);
      both((s) => ball(white, s * 0.117, 0.618, 0.46, 0.145, 0.055, 0.072, s * 0.204));
      extra(() => {
        tip(blue, 0, 1.267, -0.069, 0.484, 0.481, -0.287, -0.213);
        ring(gold, 0, 0.975, 0, 0.415, 0.065, 1.581, -0.086);
        star(gold, -0.047, 1.198, 0.22, 0.132);
        ball(sun, 0.137, 1.683, -0.157, 0.113);
      });
      break;
    case 54:
      feet(lime, 0.144, 0.117);
      ball(mint, 0, 0.574, 0, 0.263, 0.404, 0.242);
      ball(lime, 0, 0.891, 0, 0.492, 0.356, 0.391);
      spots(leaf, 0.977, -0.34);
      eye(0, 0.953, 0.31, 0.222);
      mouth(0.738, 0.361);
      limbs((s) => ball(mint, s * 0.296, 0.513, 0, 0.089, 0.165, 0.092, s * 0.844));
      extra(() =>
        both((s) => {
          ball(leaf, s * 0.263, 1.297, 0, 0.032, 0.182, 0.033, -s * 0.471);
          ball(mint, s * 0.345, 1.447, 0, 0.076);
        }),
      );
      break;
    case 55:
      feet(ice, 0.259, 0.105);
      circle(8, (x, z, a) => ball(white, 0.363 * x, 0.553 + z * 0.242, 0, 0.206, 0.226, 0.199));
      ball(ice, 0, 0.546, 0.093, 0.466, 0.389, 0.349);
      face(0.64, 0.406, 0.181, 2);
      mouth(0.521, 0.443);
      extra(() => {
        for (let i = 0; i < 4; i++) {
          let r = 0.488 - i * 0.076;
          path(
            [red, gold, lime, sky][i],
            0.049,
            -r,
            0.846,
            -0.077,
            -r * 0.707,
            0.846 + r * 0.707,
            -0.077,
            0,
            0.846 + r,
            -0.077,
            r * 0.707,
            0.846 + r * 0.707,
            -0.077,
            r,
            0.846,
            -0.077,
          );
        }
      });
      break;
    case 56:
      beast(lava, gold);
      circle(5, (x, z, a, i) =>
        tip(i % 2 ? gold : red, 0.185 * x, 0.885 + z * 0.191, -0.544, 0.198, 0.524, -x * 0.144, -0.93 - 0.19 * z),
      );
      face(0.692, 0.424, 0.191, 1, 0.111);
      ball(sun, 0.241, 0.933, 0.142, 0.104);
      ball(red, -0.171, 0.558, 0.378, 0.066);
      mouth(0.528, 0.427);
      break;
    case 57:
      feet(white, 0.215, 0.154);
      ball(ice, 0, 0.48, 0, 0.368, 0.301, 0.297);
      arms(white, 0.405, 0.475, 0.21);
      ring(blue, 0, 0.601, 0, 0.337, 0.051);
      ball(white, 0, 0.967, 0, 0.447);
      stick(blue, 0, 0.643, -0.36, 0.16, 0.226, 0.11);
      both((s) => stick(sky, s * 0.136, 0.64, -0.342, 0.082, 0.219, 0.085));
      ball(indigo, 0, 0.968, 0.276, 0.403, 0.305, 0.238);
      both((s) => {
        ball(mint, 0.137 * s, 0.971, 0.494, 0.054, 0.085, 0.031);
        ball(red, s * 0.412, 0.967, 0, 0.075, 0.161, 0.136);
      });
      ball(ice, -0.182, 1.153, 0.433, 0.075, 0.026, 0.029, 0.452);
      star(gold, 0, 0.424, 0.296, 0.103);
      break;
    case 58:
      feet(teal, 0.242, 0.091);
      ball(blue, 0, 0.442, 0, 0.576, 0.229, 0.538);
      ring(ice, 0, 0.468, 0, 0.56, 0.052);
      circle(8, (x, z) => ball(gold, x * 0.553, 0.472, z * 0.56, 0.063));
      ball(mint, 0, 0.809, 0, 0.372, 0.398, 0.371);
      spots(teal, 0.934, -0.33, 0.061);
      face(0.857, 0.327, 0.154, 2, 0.116);
      mouth(0.697, 0.353);
      extra(() => {
        stick(teal, 0, 1.262, 0, 0.024, 0.103);
        ball(pink, 0, 1.373, 0, 0.062);
      });
      break;
    case 59: // Daybreak
      beast(gold, lava, 0.714);
      circle(12, (x, z, a, i) =>
        ball(i % 2 ? red : lava, x * 0.516, 0.718 + z * 0.516, -0.068, 0.113, 0.211, 0.106, -a - 0.224),
      );
      face(0.739, 0.423, 0.187, 1, 0.122);
      ball(sand, 0, 0.647, 0.442, 0.08, 0.076, 0.065);
      both((s) => ball(bark, s * 0.157, 0.577, 0.429, 0.187, 0.071, 0.073, s * 0.281));
      star(sun, 0, 0.978, 0.363, 0.118);
      crown(1.269, 0.245);
      break;
    case 60: // Iron claw leviathan — massive armored crab, distinct twin crushing claws.
      orb(0x4b6178,.51,.69,.39,.52);
      ball(0xd2a854,0,.80,0,.53,.11,.44);ring(0x9e7540,0,.69,0,.58,.056);
      for(let i=0;i<6;i++)ball(gold,(i-2.5)*.17,.64,.45,.045);
      limbs(side=>{
        for(let i=0;i<4;i++){ball(0x526c80,side*(.44+.09*i),.19,.29-i*.19,.23,.11,.12,-side*.65);ball(0xcba35e,side*(.62+.065*i),.14,.29-i*.19,.12,.09,.1);}
        ball(0x758b9e,side*.68,.54,.16,.24,.22,.22);
        ball(0x496477,side*.88,.62,.36,.28,.28,.27);
        for(let j=0;j<2;j++)ball(0xd1a451,side*(.89+.15*j),.66+.10*j,.57,.14,.24,.14,-side*(.40+j*.77));
      });
      face(.83,.40,.25,1,.12);mouth(.57,.49);star(gold,0,.97,.08,.15);
      break;
    case 61: // Angler lord — oversized luminous lantern suspended from the brow.
      orb(0x194b75,.59,.50,.5,.58);tummy(0x589eb0,.39,.43,.38);
      fins(0x376d99,ice,-.68,.65);flippers(0x29557d,.47,.47);
      ball(0x132e4b,0,.51,.53,.33,.20,.13);
      for(let i=0;i<5;i++)tip(milk,(i-2)*.11,.65,.62,.042,.07,Math.PI);
      face(.83,.42,.22,1,.13);
      extra(()=>{path(0x784d37,.047,0,1.02,.05,0,1.38,.05,0,1.52,.41,0,1.29,.73);ball(gold,0,1.27,.73,.145);ball(sun,0,1.27,.75,.10);ring(gold,0,1.27,.74,.16,.024);});
      for(let s of [-1,1])for(let j=0;j<3;j++)ball(ice,s*.42,.53+j*.12,-.05,.035);
      break;
    case 62: // Coral queen — living reef throne, branching antlers and pearl crown.
      feet(teal,.29,.16);orb(0xfa7275,.63,.48,.50,.40);tummy(0xffb99e,.28,.47,.35);
      limbs(s=>{path(0xef566f,.13,s*.28,.65,0,s*.55,.75,0,s*.70,1.03,0);for(let j=0;j<3;j++){path(pink,.074,s*(.48+.10*j),.79+.08*j,0,s*(.53+.12*j),1.05+.09*j,.04);ball(0xffa5ab,s*(.53+.12*j),1.08+.09*j,.04,.088);}});
      for(let j=0;j<5;j++){const x=(j-2)*.18;path(0xfa768b,.074,x,.91,-.07,x*1.35,1.26,-.08,x*1.52,1.48,-.06);ball(milk,x*1.52,1.49,-.06,.06);}
      face(.81,.39,.18,1,.12);mouth(.57,.44);ring(gold,0,.45,0,.43,.054);ball(milk,0,.48,.44,.11);
      break;
    case 63: // Anchor golem — heavy stone body, actual giant anchor arms.
      feet(0x374654,.30,.17);orb(0x617383,.65,.48,.54,.39);
      ball(0x8297a5,0,.88,.10,.41,.28,.32);ball(0x2b3c52,0,.61,.40,.22,.29,.074);
      face(1.02,.37,.18,1,.10);ring(gold,0,.56,.48,.13,.04,0);
      limbs(s=>{
        ball(0x435666,s*.48,.60,0,.18,.26,.17,s*.36);
        path(0x44596d,.105,s*.53,.78,.13,s*.68,.51,.19,s*.82,.24,.20);
        ring(gold,s*.55,.82,.15,.12,.04,0);
        path(0x34485c,.09,s*.53,.27,.22,s*.79,.17,.22,s*1.03,.39,.22);
        tip(0x34485c,s*1.04,.43,.22,.12,.19,-s*.28);
      });
      for(let i=0;i<4;i++)ball(0x91a4ac,(i-1.5)*.21,.45,.38,.045);
      break;
    case 64: // Vortex shell — giant nautilus shell with spiral and protruding sea creature.
      orb(0xd68c4c,.69,.60,.57,.49);ring(0xffc67c,0,.72,.43,.49,.092,0);
      const coords=[];for(let j=0;j<=28;j++){let a=j/28*2.65*TAU,r=.035+j*.015;coords.push(Math.sin(a)*r,.71+Math.cos(a)*r,.53-.10*r);}
      path(0x99552c,.035,...coords);
      ball(teal,0,.37,.54,.32,.21,.30);face(.43,.79,.14,1,.10);mouth(.25,.79);
      limbs(s=>{for(let i=0;i<3;i++)path(0x297f91,.083,s*.20,.33,.58,s*(.44+.06*i),.17,.56-i*.10,s*(.62+.07*i),.10,.53-i*.12);});
      for(let j=0;j<5;j++)ball(gold,Math.sin(j*1.2)*.50,.73+Math.cos(j*1.2)*.50,.30,.064);
      break;
    case 65: // Ice mammoth — dense fur, trunk and long ivory tusks.
      feet(0x416888,.30,.19);orb(0x9bb8cb,.63,.55,.51,.45);
      ball(0xc5e6ec,0,.94,.21,.45,.41,.36);
      both(s=>{ball(0x6b96b6,s*.43,.97,.14,.26,.37,.11,s*.22);ball(0xd9f6ff,s*.40,.99,.24,.16,.25,.06,s*.22);path(milk,.080,s*.22,.63,.48,s*.35,.38,.72,s*.46,.56,.87,s*.49,.75,.88);});
      face(.99,.52,.19,1,.12);path(0x84b6cb,.115,0,.75,.48,0,.49,.62,0,.31,.78,0,.42,.89);
      ring(0x3e93b5,0,.70,.12,.36,.046);
      for(let j=0;j<5;j++)tip(ice,(j-2)*.15,1.33-.04*Math.abs(j-2),-.05,.09,.15);
      break;
    case 66: // Emerald cobra — upright coiled body, hood spread and jewel fangs.
      for(let j=0;j<3;j++)ring(j%2?0x3ba657:0x246d45,0,.16+j*.12,0,.43-j*.04,.13);
      path(0x309656,.22,0,.35,0,0,.61,-.14,0,.94,-.04,0,1.17,.08);
      both(s=>{ball(0x5ec96a,s*.31,.98,.03,.32,.37,.12,s*.20);ball(gold,s*.32,.97,.14,.19,.26,.035,s*.20);});
      ball(0x278d51,0,1.11,.24,.29,.29,.24);face(1.14,.45,.15,1,.10);
      ball(ink,0,.95,.48,.15,.075,.04);fang(.94,.51);
      star(gold,0,1.40,.12,.12);
      break;
    case 67: // Sand scorpion — articulated stinger arch, pincers and plated carapace.
      orb(0xad7442,.52,.48,.29,.53);ball(0xe1a756,0,.63,.05,.40,.17,.44);
      limbs(s=>{for(let j=0;j<4;j++)ball(0x8c5936,s*.47,.18,.32-j*.20,.23,.09,.089,s*.48);ball(0xad713d,s*.60,.45,.33,.24,.20,.21);for(let v of [-1,1])ball(gold,s*.73+v*.11,.57,.49,.11,.22,.10,-v*.50);});
      extra(()=>{path(0x9d5d34,.12,0,.42,-.45,0,.65,-.69,0,1.00,-.63,0,1.32,-.36,0,1.36,0);for(let i=0;i<4;i++)ball(0xe6a35e,0,.68+i*.18,-.65+.12*i,.145,.12,.13);tip(ink,0,1.32,.18,.09,.20,Math.PI);});
      face(.68,.47,.15,1,.10);mouth(.48,.56);break;
    case 68: // Lava crocodile — broad jaws, long armored tail.
      feet(0x655044,.26,.13);orb(0x8c3b33,.50,.49,.34,.59);
      ball(0xb95134,0,.58,.54,.37,.26,.39);ball(0x482c2c,0,.42,.72,.32,.08,.34);
      for(let j=0;j<5;j++)for(let s of [-1,1])tip(milk,s*.22,.43,.51+j*.086,.042,.085,Math.PI);
      face(.76,.62,.19,1,.105);
      extra(()=>{path(0x9a3c30,.16,0,.38,-.44,.15,.23,-.73,.35,.16,-.99);for(let j=0;j<4;j++)tip(lava,0,.75+j*.04,-.14-j*.17,.10,.18);});
      for(let j=0;j<5;j++)tip(gold,0,.89-.07*j,.25-j*.21,.10,.17);break;
    case 69: // Clockwork pirate — bronze clock dial chest, hook and cog hammer.
      feet(0x555b72,.24,.16);orb(0x47677b,.60,.45,.46,.36);
      ball(gold,0,.60,.36,.35,.35,.095);ball(0xefe0b0,0,.60,.43,.29,.29,.07);ring(0x87512e,0,.60,.48,.29,.033,0);
      circle(12,(x,y)=>ball(0xaa7544,x*.24,.60+y*.24,.49,.027));
      path(ink,.026,0,.60,.515,0,.78,.515);path(ink,.023,0,.60,.515,.15,.57,.515);
      ball(0x6f8290,0,1.02,.08,.31,.25,.28);face(1.07,.31,.14,1,.095);
      ball(ink,0,1.30,.04,.47,.09,.27);ball(ink,0,1.37,.04,.27,.16,.21);
      limbs(s=>{path(0x536273,.10,s*.34,.67,.03,s*.55,.49,.04,s*.64,.37,.17);if(s<0)ring(gold,s*.67,.30,.19,.14,.055,0);else{ball(0x785037,s*.66,.35,.21,.12,.25,.10);ring(gold,s*.67,.56,.22,.20,.08,0);circle(8,(x,y)=>ball(gold,s*.67+x*.23,.56+y*.23,.23,.048));}});
      break;
    case 70: // Moon bat — crescent wings, long ears and moon necklace.
      orb(0x4b3a7f,.69,.36,.42,.31);
      limbs(s=>{for(let j=0;j<4;j++)ball(j%2?0x7351a2:0x49356c,s*(.39+j*.13),.73+j*.07,-.10,.28,.17,.075,s*(.1+j*.17));path(0x9e83d2,.045,s*.28,.68,0,s*.73,1.01,.0,s*.94,.93,.0);});
      ears(0x69468f,pink,.30,.13,.24,1.11);face(.85,.31,.14,1,.11);fang(.61,.35);
      ring(gold,0,.48,.30,.13,.04,0);ball(gold,.04,.49,.33,.09,.11,.025);ball(0x55467e,.10,.52,.35,.07,.09,.02);
      feet(0x4d3e76,.14,.10);break;
    case 71: // Voltage octopus — conductive tentacle loops and glowing conductor core.
      orb(0x284b83,.78,.43,.40,.42);
      circle(8,(x,z,a,i)=>{part=(i%2)+1;path(0x3b81bd,.095,x*.29,.55,z*.29,x*.53,.24,z*.53,x*.73,.16,z*.73,x*.70,.30,z*.70);ball(sun,x*.71,.31,z*.71,.078);});
      part=0;ring(gold,0,.93,0,.43,.05);face(.84,.40,.18,1,.12);mouth(.62,.44);
      extra(()=>{stick(gold,0,1.23,0,.065,.22);for(let j=0;j<3;j++)ring(sun,0,1.1+j*.16,0,.13+.02*j,.035);ball(ice,0,1.53,0,.12);});
      break;
    case 72: // Ghost captain — flowing cloth tails, spectral skull lantern and tricorn.
      orb(0x5ac9ba,.73,.39,.43,.33);ball(0x93e7d4,0,1.01,.08,.29,.26,.25);
      for(let j=0;j<6;j++)ball(j%2?0x378c99:0x5fc4c4,(j-2.5)*.11,.26,-.03,.12,.31,.12,(j-2.5)*.14);
      face(1.05,.30,.14,1,.1);mouth(.85,.34);
      ball(0x28344b,0,1.25,0,.49,.10,.31);ball(0x28344b,0,1.35,0,.26,.16,.23);
      ring(gold,0,1.25,0,.30,.026);
      limbs(s=>{path(0x6bcdbf,.095,s*.28,.71,0,s*.54,.61,.05,s*.61,.39,.15);if(s>0){ball(gold,s*.62,.33,.17,.10,.14,.10);ball(0xb0fce1,s*.62,.32,.20,.075,.10,.075);}});
      break;
    case 73: // Obsidian knight — angular helmet, shield, armored segmented silhouette.
      feet(0x303c4f,.26,.17);orb(0x38465b,.57,.47,.45,.35);
      ring(0x927b60,0,.38,0,.43,.05);ball(0x616c7d,0,.94,.04,.34,.31,.27);
      ball(ink,0,.97,.30,.27,.093,.045);for(let i=0;i<2;i++)ball(red,(i-.5)*.21,.97,.35,.062,.034,.025);
      tip(gold,0,1.30,0,.10,.145);both(s=>tip(0x8e9baa,s*.33,.94,.02,.08,.14,-s*.65));
      limbs(s=>{ball(0x596478,s*.49,.66,0,.20,.19,.22);ball(0x414c61,s*.59,.42,.06,.15,.24,.14);
        if(s<0){ball(0x353e52,s*.66,.49,.29,.27,.40,.10);ring(gold,s*.66,.49,.36,.22,.045,0);star(gold,s*.66,.49,.40,.145);}
        else{stick(0xafac9f,s*.67,.50,.20,.077,.33,.035);tip(0x9fbbc9,s*.67,.94,.2,.11,.20);ball(gold,s*.67,.30,.20,.12,.055,.08);}});
      break;
    case 74: // Star leviathan — celestial whale/dragon with star fins and orbital halos.
      orb(0x372f72,.73,.56,.45,.61);tummy(0x4d9cd0,.39,.57,.45);
      ball(0x5143a0,0,1.02,.31,.36,.29,.33);
      face(1.05,.57,.21,1,.12);mouth(.84,.62);
      limbs(s=>{for(let j=0;j<3;j++)ball(j%2?0x57b4da:0x8260c8,s*(.53+.12*j),.68+.16*j,-.02,.32,.12,.17,s*.32);star(gold,s*.78,1.03,.05,.17);});
      extra(()=>{path(0x483e86,.18,0,.69,-.49,0,.89,-.78,0,1.18,-.94);for(let j=0;j<4;j++)star(gold,0,1.19+j*.10,-.41-j*.12,.09);ring(0x85e8ff,0,1.40,.01,.52,.05);circle(5,(x,z)=>ball(sun,x*.52,1.40,z*.52,.06));});
      star(sun,0,.65,.57,.17);break;
    case 75: // Sand lion: golden paws, thick mane and upright ears.
      feet(0xb97735,.26,.13);orb(0xe0a74e,.59,.42,.32,.48);tummy(0xffda83,.26,.42,.30);
      circle(11,(x,z)=>ball(0xa25227,x*.37,.94+z*.33,.03,.15,.18,.22));
      ball(0xe9b562,0,.93,.17,.28,.29,.26);ears(0xaf6a35,0xffcc91,.10,.13,.24,1.17);face(1.01,.38,.15,1,.105);
      snout(0xffd393);limbs(s=>ball(0xbb7436,s*.39,.44,.15,.14,.23,.15,s*.38));
      extra(()=>{path(0xb67436,.057,0,.49,-.41,.25,.58,-.68,.49,.74,-.66);ball(0x935026,.53,.76,-.65,.095,.14,.12);});break;
    case 76: // Forest beetle: shiny horn, green carapace, six tiny feet.
      orb(0x377f48,.48,.45,.35,.48);ball(0x79c75a,0,.73,-.08,.40,.24,.41);path(0x24543b,.03,0,.91,-.38,0,.95,-.08,0,.86,.22);
      face(.72,.43,.14,1,.095);limbs(s=>{for(let j=0;j<3;j++)ball(0x365e39,s*.40,.16,.24-j*.21,.15,.10,.11,s*.4);path(0x67502b,.049,s*.14,.81,.23,s*.25,1.04,.30,s*.29,1.11,.42);});
      tip(0xce9847,0,.99,.22,.098,.18,0,.35);break;
    case 77: // Ice hare: tall flexible ears and fluffy paws.
      feet(0xb1e2f5,.19,.14);orb(0xf3f9ff,.54,.32,.43,.34);ball(0xf7ffff,0,.92,.10,.27,.26,.23);
      both(s=>{ball(white,s*.17,1.30,.0,.105,.33,.12,-s*.16);ball(0xb8d3eb,s*.17,1.30,.09,.060,.23,.035,-s*.16);});
      face(.99,.31,.125,1,.085);ball(pink,0,.82,.33,.07,.055,.035);ball(white,0,.45,-.37,.14);limbs(s=>ball(0xe2f5ff,s*.30,.45,.16,.12,.20,.13,s*.25));break;
    case 78: // Hermit bomber, visible nautical powder shell and lit cartoon fuse.
      orb(0x905e40,.50,.39,.38,.40);ring(gold,0,.59,0,.38,.07);ball(0x5c473d,0,.68,.03,.34,.27,.32);
      for(let j=0;j<5;j++)ball(0xbd8459,(j-2)*.11,.67,.29,.037,.09,.025);face(.52,.43,.135,1,.085);
      limbs(s=>{ball(red,s*.38,.25,.22,.16,.12,.12);ball(0xdd7544,s*.48,.28,.35,.16,.12,.12);});
      extra(()=>{path(ink,.034,0,.92,.01,0,1.06,.02,.12,1.11,.03);star(sun,.12,1.11,.04,.091);ball(lava,.12,1.11,.07,.047);});break;
    case 79: // Crystal firefly: translucent-looking amethyst shell and orbiting wings.
      orb(0x624da3,.65,.28,.36,.38);ball(0xc9a5ff,0,.66,-.11,.3,.25,.29);star(0x9ceaff,0,.63,-.03,.13);
      face(.86,.30,.12,1,.095);limbs(s=>{ball(0x8bbbe8,s*.40,.81,-.12,.32,.13,.07,s*.28);ball(0xbaa3f6,s*.55,.72,-.12,.26,.10,.055,s*.10);});
      extra(()=>{tip(sky,0,1.04,0,.09,.16);circle(3,(x,z)=>ball(0xe2fcff,x*.26,.47,z*.26,.047));});break;
    case 80: // Honey queen: giant patterned abdomen, four wings and crown.
      orb(0xf5b637,.60,.46,.48,.54);
      for(let j=0;j<3;j++)ring(0x89511c,0,.53-j*.13,-.13,.43-j*.06,.048);
      ball(0xffd569,0,.98,.18,.34,.30,.30);face(1.05,.41,.16,1,.115);
      limbs(s=>{ball(0xaddfff,s*.56,.82,-.12,.39,.19,.085,s*.38);ball(0xe0f7ee,s*.73,.59,-.20,.33,.13,.075,s*.13);path(0xd69b39,.08,s*.35,.52,.12,s*.57,.28,.27,s*.68,.22,.33);});
      for(let j=0;j<3;j++)ball(0x8b541e,0,.45+j*.14,.46-j*.025,.32,.051,.045);star(gold,0,.68,.54,.15);crown(1.32,.25);extra(()=>{tip(0x9a5025,0,.32,-.49,.12,.31,0,-1.18);ring(gold,0,.88,-.10,.42,.052);});break;
    case 81: // Briar stag: tall branching crown of wood, leafy shoulders, heavy hooves.
      feet(0x70503a,.27,.16);orb(0x8b5236,.61,.46,.41,.43);ball(0xb1814d,0,1.0,.15,.34,.34,.29);face(1.06,.40,.17,1,.105);
      both(s=>{path(0x70482d,.078,s*.22,1.19,0,s*.40,1.44,-.11,s*.56,1.72,-.17);path(0xa57240,.062,s*.39,1.44,-.11,s*.60,1.50,-.03,s*.71,1.62,.05);path(0xa57240,.048,s*.49,1.57,-.12,s*.43,1.76,-.06);});
      limbs(s=>{ball(0x43aa63,s*.43,.81,-.02,.23,.22,.18);path(0x8c603a,.13,s*.34,.75,.02,s*.54,.49,.10,s*.49,.25,.24);});
      star(0x97e778,0,.62,.38,.14);ball(0xf7d7ad,0,.89,.36,.15,.11,.08);break;
    case 82: // Bamboo fighter: broad panda head, armor skirt, bamboo staff.
      feet(0x34413c,.27,.15);orb(0xfff6df,.57,.47,.48,.40);ball(0xfff8ed,0,1.02,.07,.44,.32,.32);
      both(s=>{ball(0x283f3c,s*.31,1.25,-.04,.14);ball(0x36463f,s*.16,1.01,.32,.15,.12,.043);eye(s*.145,1.02,.37,.085);});
      ball(ink,0,.88,.40,.07,.05,.035);ring(gold,0,.55,0,.49,.055);
      limbs(s=>{ball(0x3b7f46,s*.43,.71,.04,.22,.20,.17);ball(0x354b3b,s*.51,.47,.13,.16,.24,.14);if(s>0){stick(0x67a64a,s*.67,.85,.18,.079,.62,.079,-.25);for(let j=0;j<4;j++)ring(0xd1d875,s*.67,.38+j*.29,.18,.086,.025);}});
      for(let j=0;j<5;j++)ball(0x4d8d50,(j-2)*.16,.33,.29,.12,.18,.10);break;
    case 83: // Majestic sand lion: ceremonial plated mane, different silhouette than the scout.
      feet(0xbf7831,.32,.18);orb(0xd89943,.58,.57,.37,.56);ball(0xffcf72,0,.74,.21,.35,.38,.29);
      for(let i=0;i<14;i++){const a=i*TAU/14;ball(i%2?0x9d4b27:0xc97532,Math.sin(a)*.46,1.03+Math.cos(a)*.43,.03,.16,.22,.24,-a*.22);}
      ball(0xfac476,0,1.04,.23,.35,.35,.29);face(1.13,.48,.19,1,.12);snout(0xffdb94);crown(1.47,.27);
      limbs(s=>{ball(0xc58a40,s*.53,.54,.09,.21,.25,.20);ball(0xd4a544,s*.57,.76,.11,.30,.16,.26);ring(gold,s*.55,.80,.11,.22,.05);tip(gold,s*.60,.99,.13,.085,.18,-s*.22);ball(0xffcf77,s*.48,.23,.34,.24,.15,.22);});
      ring(gold,0,.65,.01,.49,.058);ball(0xa65b28,0,.63,.45,.29,.24,.09);ring(gold,0,.63,.53,.24,.04,0);star(gold,0,.63,.59,.16);extra(()=>{path(0xa65d26,.10,0,.46,-.49,.22,.69,-.73,.57,.77,-.69);ball(0xa04725,.61,.80,-.68,.15,.19,.16);});break;
    case 84: // Emperor penguin: ice crown, blue cape, long regal flippers.
      feet(gold,.29,.17);orb(0x203e6b,.60,.48,.66,.43);ball(white,0,.61,.27,.36,.49,.25);
      ball(0x1a3359,0,1.16,.08,.34,.29,.29);
      both(s=>{ball(milk,s*.16,1.18,.28,.20,.20,.13);});
      face(1.21,.42,.14,2,.10);bill(1.03,.42);crown(1.51,.29);
      limbs(s=>{ball(0x4d9ed6,s*.48,.79,-.04,.20,.40,.14,s*.29);ball(ice,s*.61,.54,.12,.15,.25,.09,s*.32);ball(gold,s*.49,.93,.03,.19,.11,.15,s*.24);if(s>0){stick(0x80b9e2,s*.76,.73,.19,.055,.55,.055,-.10);tip(ice,s*.76,1.33,.19,.12,.26);ring(gold,s*.76,1.17,.19,.12,.027);}});
      ring(gold,0,.93,.04,.40,.054);star(ice,0,.78,.40,.16);extra(()=>{for(let j=0;j<5;j++)tip(0x78bfe5,(j-2)*.16,.56-.04*Math.abs(j-2),-.37,.09,.24,Math.PI);});break;
    case 85: // Glacier walrus: low armored body, large tusks, broad flippers.
      orb(0x6789a8,.52,.65,.39,.56);ball(0x92c6dc,0,.82,.26,.43,.34,.34);
      ball(0xd2f3fa,0,.77,.56,.37,.17,.19);face(1.01,.46,.18,1,.11);
      both(s=>{path(milk,.105,s*.22,.74,.65,s*.29,.50,.72,s*.24,.28,.79);for(let j=0;j<3;j++)path(0x41668b,.024,s*.18,.78+j*.05,.72,s*.36,.74+j*.07,.71);});
      limbs(s=>{ball(0x42688e,s*.63,.29,.12,.35,.14,.24,s*.34);});
      for(let j=0;j<6;j++)tip(0xc9f3ff,(j-2.5)*.18,1.16-.04*Math.abs(j-2.5),-.09,.10,.20);
      ring(0x6fc6ed,0,.50,0,.57,.045);break;
    case 86: // Frost dragon: crystalline swept wings, long articulated neck and ice spines.
      feet(0x598bb7,.28,.15);orb(0x5da5c5,.56,.48,.33,.47);path(0x86d3ec,.21,0,.69,.03,0,1.04,.12,0,1.27,.24);
      ball(0xb3ecf5,0,1.29,.34,.31,.26,.30);face(1.34,.53,.15,1,.108);mouth(1.16,.57);
      both(s=>{tip(ice,s*.22,1.57,.19,.075,.22,-s*.28);});
      limbs(s=>{for(let j=0;j<4;j++)ball(j%2?0x9ce8fb:0x5db4df,s*(.48+j*.14),.82+j*.13,-.04,.27,.14,.08,s*.38);path(0x4b8dae,.07,s*.34,.76,0,s*.71,1.10,-.05,s*.99,1.28,-.16);});
      extra(()=>{path(0x66b9d7,.12,0,.48,-.38,.23,.32,-.64,.43,.49,-.82);for(let j=0;j<5;j++)tip(ice,0,1.0-.075*j,-.12-.16*j,.09,.16);});break;
    case 87: // Phoenix king: fire feather fans, ember crown, long streaming tail.
      orb(0xbc3824,.65,.35,.44,.36);ball(0xe45b28,0,1.10,.14,.30,.27,.26);face(1.13,.36,.13,1,.10);bill(.99,.37);
      limbs(s=>{for(let j=0;j<6;j++)ball(j%2?gold:lava,s*(.37+j*.13),.80+j*.1,-.04,.29,.13,.08,s*.39);path(0xfca241,.06,s*.31,.76,0,s*.71,1.02,-.06,s*1.05,1.23,-.16);});
      for(let j=0;j<5;j++)tip(j%2?sun:lava,(j-2)*.12,1.42+.08*Math.cos(j),-.05,.07,.22,(j-2)*.19);
      extra(()=>{for(let j=0;j<5;j++)path(j%2?0xffa332:0xd84a22,.077,(j-2)*.13,.61,-.30,(j-2)*.19,.34,-.60,(j-2)*.25,.18,-.94);});star(gold,0,.73,.36,.15);break;

  }

  // Tilt each face towards the elevated game camera. Recenter the ground
  // contact and normalize the silhouette, preserving the authored aspect.
  const blocks = parts.map(({ p, n, c, i }) => {
    if (!i.length) return null;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    g.setIndex(i);
    g.rotateX(-0.231);
    g.computeBoundingBox();
    return g;
  });
  const bb = new T.Box3();
  for (const g of blocks) if (g) bb.union(g.boundingBox);
  const size = bb.getSize(new T.Vector3());
  const scale = 2.46 / (size.x + size.y);
  sourcePalettes.set(id,Object.freeze([...palette]));
  return blocks.map((g, k) => {
    if (!g) return null;
    g.translate(0, -bb.min.y, 0.132);
    g.scale(scale, scale, scale);
    const pivot = g.boundingBox.getCenter(new T.Vector3());
    if (flutter.has(id) && (k === 1 || k === 2)) pivot.x *= 0.62;
    pivot.y = k === 0 ? 0.54 : Math.min(g.boundingBox.max.y, pivot.y + 0.118);
    if (k === 3) pivot.y = g.boundingBox.min.y;
    g.translate(-pivot.x, -pivot.y, -pivot.z);
    g.computeBoundingSphere();
    return { g, pivot };
  });
}

const names = [
  'Çıtçıt',
  'Pelçin',
  'Diken Balığı',
  'Çentik',
  'Düdük',
  'Kaptan Sekiz',
  'Boncuk',
  'Kılıçkan',
  'İncim',
  'Fenerdiş',
  'Çilekçik',
  'Kral Mantar',
  'Vızvız',
  'Sarmal',
  'Papatya',
  'Palamut',
  'Çıtır',
  'Ulu Kütük',
  'Kurki',
  'Ay Güvesi',
  'Dikencik',
  'Akrepçik',
  'Kirpik',
  'Altın Sfenks',
  'Kum Tilkisi',
  'Zümrüt',
  'Hisli Kobra',
  'Hazine Küpü',
  'Yelkuş',
  'Cin Paşa',
  'Paytak',
  'Buz Ayısı',
  'Mızrak',
  'Alagaga',
  'Çanburun',
  'Kar Devi',
  'Kardan Top',
  'Puhu',
  'Kırağı',
  'Buz Parçası',
  'Alaz',
  'Kızıl Krater',
  'Fitil',
  'Pelerin',
  'Kıvılcım',
  'Taş İblis',
  'Kömürcük',
  'Köz Ejderi',
  'Alevkuş',
  'Ametist',
  'Halkalı',
  'Tıkır',
  'Pırıltı',
  'Düş Ustası',
  'Tek Göz',
  'Kemerbulut',
  'Kuyruklu',
  'Kâşif',
  'Uçan Tabak',
  'Güneş Han',
  ...BOSS_NAMES,
  'Kum Aslanı Gözcüsü','Zümrüt Böceği','Kutup Tavşanı','Barut Keşişi','Kristal Ateşböceği',
  'Bal Kraliçesi','Boynuz İmparatoru','Bambu Efendisi','Kum Aslanı','Penguen İmparatoru','Buzul Morsu','Kutup Ejderi','Anka Kralı',
];
// Each set covers a mixture of ranged, pursuit and area denial behaviours.
const roles = [
  'chase split shoot tank dash orbit chase dash split shoot',
  'chase tank dash tank orbit split chase tank shoot orbit',
  'shoot dash tank tank chase orbit dash split chase shoot',
  'chase tank dash shoot orbit tank split orbit dash chase',
  'chase tank split orbit dash tank split shoot shoot chase',
  'orbit tank chase shoot split shoot dash chase orbit tank',
]
  .join(' ')
  .split(' ');
// Distinct ranged species occur in every biome, including the opening harbor.
const rangedExtras=new Set([8,13,26,37,46,56]);
const spitters=new Set([2,8,13,20,26,33,46,48,56]);
export const creatures = names.map((name, index) => {
  const newRoles={75:'dash',76:'tank',77:'dash',78:'bomb',79:'shoot'};
  const boss=index>=80||(index>=60&&index<75)||index<60&&index%6===5;
  const bombType=new Set([16,27,36,42,49,54,78]);
  const role=boss?'boss':newRoles[index]||(bombType.has(index)?'bomb':rangedExtras.has(index)?'shoot':roles[index]);
  const special=boss||role==='bomb'||role==='dash'?null:role==='tank'?(index%2?'brace':'rollrush'):role==='shoot'?'sidestep':role==='orbit'?(index%3===0?'blinkdash':'rollrush'):role==='split'?'pounce':index%4===2?'blinkdash':index%3===0?'pounce':'rollrush';
  return {name,role,boss,special,ranged:role==='shoot'?(spitters.has(index)||index===79?'spit':'burst'):null,surprise:role==='dash'&&[4,12,21,38,44,75,77].includes(index)};

});
const flyers = new Set([1, 2, 4, 7, 9, 12, 19, 25, 29, 32, 37, 43, 45, 48, 50, 52, 53, 55, 56, 58,61,70,72,74,79,87]);
const flutter = new Set([4, 12, 19, 25, 28, 37, 43, 45, 47, 48,70,74,79,80,86,87]);
const paletteTemplates=new Map();
export function creaturePalette(index){if(!creatures[index])return [];if(!sourcePalettes.has(index))templates[index]??=sculpt(index);return sourcePalettes.get(index)||[];}
export function makeEnemy(index,cycle=0) {
  const original=(templates[index]??=sculpt(index));
  const hue=cycleHues[cycle%cycleHues.length]||0;
  let data=original;
  if(creatures[index].boss&&hue){
    const key=index+':'+(cycle%cycleHues.length);
    if(!paletteTemplates.has(key)){
      if(paletteTemplates.size>=12){
        const old=paletteTemplates.keys().next().value;
        for(const block of paletteTemplates.get(old))block?.g.dispose();
        paletteTemplates.delete(old);
      }
      const col=new T.Color();
      paletteTemplates.set(key,original.map(block=>{
        if(!block)return null;
        const g=block.g.clone(),a=g.attributes.color;
        for(let i=0;i<a.count;i++){col.fromBufferAttribute(a,i).offsetHSL(hue,.04,.015);a.setXYZ(i,col.r,col.g,col.b);}
        return {g,pivot:block.pivot};
      }));
    }
    data=paletteTemplates.get(key);
  }
  const root = new T.Group(),
    rig = new T.Group();
  root.name = creatures[index].name;
  root.add(rig);
  const meshes = data.map((block) => {
    if (!block) return null;
    const m = new T.Mesh(block.g, clay);
    m.position.copy(block.pivot);
    m.castShadow = true;
    rig.add(m);
    return m;
  });
  root.previewParts=meshes.filter(Boolean);
  const fly = flyers.has(index),
    flap = flutter.has(index),
    phase = Math.random() * TAU;
  root.userData.animate = (time, moving = true, chilled = false, charging = false) => {
    const role = creatures[index].role;
    const tempo = role === "tank" ? 6.8 : role === "dash" ? 13.5 : fly ? 8.2 : 10.6;
    const t = time * (moving ? tempo * (chilled ? .48 : charging ? 1.3 : 1) : 3.4) + phase;
    const stride = Math.sin(t) * (moving ? 1 : 0.18),
      hop = Math.abs(stride);
    const breathe = Math.sin(time * 3.7 + phase);
    rig.position.y = fly ? 0.115 + 0.079 * Math.sin(time * 4.7 + phase) : 0.071 * hop;
    rig.rotation.z = stride * (fly ? 0.065 : 0.037);
    rig.rotation.x = charging ? 0.12 : 0.015 * stride;
    rig.scale.y = 1 + 0.021 * breathe + 0.043 * hop;
    rig.scale.x = 1 - 0.015 * breathe - 0.027 * hop;
    if (meshes[1]) {
      for (let i = 1; i <= 2; i++) {
        const m = meshes[i],
          side = i === 1 ? -1 : 1;
        if (!m) continue;
        m.rotation.x = side * stride * (fly ? 0.08 : 0.155);
        m.position.y = data[i].pivot.y + 0.021 * Math.max(0, stride * side);
        m.rotation.z = flap ? 0.51 * side * Math.sin(t * 1.57) : 0.031 * side * breathe;
      }
    }
    if (meshes[3]) {
      meshes[3].rotation.z = 0.123 * Math.sin(t * 0.74);
      meshes[3].position.y = data[3].pivot.y + 0.022 * Math.cos(t);
    }
  };
  return root;
}
