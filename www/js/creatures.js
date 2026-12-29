// Miniature clay bestiary. Figures are sculpted in local coordinates, facing +Z.
// Parts of the same animation channel are baked into a single indexed mesh.
import * as T from '../lib/three.module.js';

const templates = [],
  base = new Map();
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
    const color = new T.Color(c);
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
  const role=rangedExtras.has(index)&&index%6!==5?'shoot':roles[index];
  return {name,role,boss:index%6===5,ranged:role==='shoot'?(spitters.has(index)?'spit':'burst'):null};
});
const flyers = new Set([1, 2, 4, 7, 9, 12, 19, 25, 29, 32, 37, 43, 45, 48, 50, 52, 53, 55, 56, 58]);
const flutter = new Set([4, 12, 19, 25, 28, 37, 43, 45, 47, 48]);
export function makeEnemy(index) {
  const data = (templates[index] ??= sculpt(index));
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
