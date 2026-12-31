// Handmade miniature scenery. Each level bakes into indexed meshes with soft vertex shading.
import * as T from '../lib/three.module.js';
import { ARENA_SCALE } from './arena.js';

const chapters = [
  [0x20b7cc, 0xb7ecff, 0xffdc93, 0xe39c59, 0x29b980, 0xe8ffce],
  [0x28b7a3, 0xd1f8ec, 0xabdb75, 0x86654c, 0x42975d, 0xf5ffc8],
  [0x41c2bc, 0xffefd4, 0xffcb81, 0xc57953, 0xef9549, 0xfff4c8],
  [0x458ed5, 0xc3e8ff, 0xd3f1fd, 0x599ec4, 0x81cae9, 0xffffff],
  [0xf06147, 0xffb7a3, 0xb78682, 0x584263, 0x664366, 0xffd978],
  [0x7267d7, 0xe8ceff, 0xd3bced, 0x8961b9, 0xd079cb, 0xffedaa],
];
const names = [
  'Çapa Koyu',
  'Mercan İskelesi',
  'Korsan Sığınağı',
  'Muz Adası',
  'Yelken Burnu',
  'Mantar Korusu',
  'Bal Bahçesi',
  'Nilüfer Gölü',
  'Kızıl Yaprak',
  'Bambu Geçidi',
  'Güneş Piramidi',
  'Kaktüs Vadisi',
  'Baharat Pazarı',
  'Kehribar Harabeleri',
  'Lokum Vahası',
  'Çam Tepesi',
  'Penguen Koyu',
  'Kuzey Işıkları',
  'Buz Sarayı',
  'Şeker Karı',
  'Köz Tapınağı',
  'Yakut Madeni',
  'Ejder Kayası',
  'Buhar Çarkı',
  'Yanardağ Ağzı',
  'Pamuk Bulutlar',
  'Gezegen Bahçesi',
  'Ay Terası',
  'Kristal Ufuk',
  'Yıldız Kapısı',
];
const floors = [
  0xffdf9b, 0xffc6a0, 0xe9ba86, 0xd9dd82, 0xf7d887, 0xadde7f, 0xd2de72, 0x8cd9a4, 0xe3ac65, 0x93cc72, 0xffcc7e,
  0xf5ab74, 0xf3cb98, 0xeab082, 0xffc1ae, 0xd8edfa, 0xbdeaf2, 0x98cde0, 0xc1d5ff, 0xf8e3ee, 0x564046, 0x4e3749,
  0x745047, 0x4e4a50, 0x5c313c, 0xf4ccd9, 0xabb2e6, 0xffd3ae, 0xb7afe8, 0xdba8dc,
];
export const islands = names.map((name, i) => {
  const [sea, sky, , rock, trim, light] = chapters[Math.floor(i / 5)];
  return { name, sea, sky, floor: floors[i], rock, trim, light };
});

const { cos, sin, PI, sqrt } = Math,
  tau = PI * 2;
const unit = new T.Matrix4(),
  up = new T.Vector3(0, 1, 0);
const red = 0xf85547,
  mint = 0x43c6b1,
  cream = 0xffefcd,
  gold = 0xffbe37,
  blue = 0x276499,
  white = 0xfffcf6,
  navy = 0x293c5e,
  wood = 0x9e5538,
  bark = 0x683947,
  plank = 0xd3894b,
  green = 0x4ba654,
  leaf = 0x91d34f,
  violet = 0x8252bb,
  pink = 0xff829c,
  ice = 0xa4e6ff,
  teal = 0x197e83,
  coal = 0x413450,
  steel = 0x657790;
const tint = (a, b, k) => new T.Color(a).lerp(new T.Color(b), k).getHex();
const palette = new Map();
function softBox() {
  const g = new T.BoxGeometry(1, 1, 1, 4, 4, 4),
    { position: p, normal: n } = g.attributes;
  const v = new T.Vector3(),
    w = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    w.copy(v).clampScalar(-0.32, 0.32);
    v.sub(w).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
    v.multiplyScalar(0.18).add(w);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
function drum(top, bottom, n = 14) {
  const f = Math.min(0.115, top * 0.35, bottom * 0.35);
  return new T.LatheGeometry(
    [
      [0, -0.5],
      [bottom - f, -0.5],
      [bottom - f * 0.21, -0.475],
      [bottom, -0.415],
      [top, 0.415],
      [top - f * 0.21, 0.475],
      [top - f, 0.5],
      [0, 0.5],
    ].map((p) => new T.Vector2(...p)),
    n,
  );
}
function shape(key, fn) {
  if (!palette.has(key)) palette.set(key, fn());
  return palette.get(key);
}
const box = softBox(),
  orb = new T.SphereGeometry(1, 12, 7),
  dot = new T.SphereGeometry(1, 8, 5),
  lo = new T.SphereGeometry(1, 7, 4),
  disk = new T.CircleGeometry(1, 18).rotateX(-PI / 2),
  pole = drum(1, 1, 10),
  block = new T.BoxGeometry(),
  crystal = new T.OctahedronGeometry(1),
  stick = new T.CylinderGeometry(1, 1, 1, 7);
const a = new T.Vector3(),
  b = new T.Vector3(),
  norm = new T.Matrix3(),
  pos = new T.Matrix4(),
  col = new T.Color();
class Batch {
  constructor() {
    this.p = [];
    this.c = [];
    this.n = [];
    this.i = [];
  }
  put(g, color, m) {
    const first = this.p.length / 3;
    const { position: p, normal: n } = g.attributes;
    norm.getNormalMatrix(m);
    col.setHex(color);
    const e = m.elements,
      grad = 0.19 / Math.max(0.001, Math.hypot(e[1], e[5], e[9]));
    for (let i = 0; i < p.count; i++) {
      a.fromBufferAttribute(p, i).applyMatrix4(m);
      b.fromBufferAttribute(n, i).applyNormalMatrix(norm);
      this.p.push(a.x, a.y, a.z);
      this.n.push(b.x, b.y, b.z);
      const s = 1 + Math.min(0.02, (a.y - e[13]) * grad) - 0.1 * Math.max(0, -b.y);
      this.c.push(s * col.r, s * col.g, s * col.b);
    }
    if (g.index) for (const j of g.index.array) this.i.push(j + first);
    else for (let j = 0; j < p.count; j++) this.i.push(first + j);
  }
  mesh(mat) {
    const g = new T.BufferGeometry();
    for (const [key, src] of [
      ['position', this.p],
      ['normal', this.n],
      ['color', this.c],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(src, 3));
    g.setIndex(this.i);
    return new T.Mesh(g, mat);
  }
}

function terrain(floor, rock, index, route, extent = 1) {
  const p = [0, 0, 0],
    c = [],
    ix = [],
    count = extent > 1 ? 208 : 134,
    rings = extent > 1 ? 76 : 41,
    tone = new T.Color(floor);
  // Keep marks broad and quiet behind the actors. Six motifs each have five
  // local frequencies and rotations, from sand ripples to astral spirals.
  const family = Math.floor(index / 5),
    local = index % 5,
    ca = cos(0.331 * index),
    sa = sin(0.331 * index);
  function speckle(x, z, r, t) {
    const u = x * ca + z * sa,
      v = z * ca - x * sa,
      k = 1 + local * 0.21;
    const grain = 0.029 * sin(3.618 * u + 0.9 * cos(1.941 * v) + index) + 0.025 * cos(1.882 * z + 1.213 * x);
    let motif;
    switch (family) {
      case 0:
        motif = sin(2.21 * k * v + 1.179 * sin(1.146 * u) + 0.434 * cos(1.591 * v));
        break;
      case 1:
        motif = sin(1.138 * k * u + sin(1.266 * v)) * sin(1.438 * v - 0.713 * cos(3.091 * u));
        break;
      case 2:
        motif = cos(2.084 * k * v + 0.743 * Math.abs(2.197 * sin(u * 0.88)));
        break;
      case 3:
        motif = (cos(k * u * 2) + cos(k * (u + v * 1.732)) + cos(k * (u - v * 1.732))) / 2.3;
        break;
      case 4:
        motif = cos(k * v + 1.824 * sin(2.389 * u + cos(v * 0.978)));
        break;
      default:
        motif = sin(r * 2.224 + (3 + local) * t + cos(5 * t)) * Math.min(1, r * 0.618);
    }
    // Five inlays per locale: fans, braided crossings, sunbursts, scallops, orbits.
    const wave = r * 0.96 + motif * 0.32,
      phase = (3 + local) * t + 0.257 * index;
    let trace;
    switch (route) {
      case 1:
        trace = cos(1.68 * u + 0.65 * motif) * cos(1.68 * v - 0.65 * motif);
        break;
      case 2:
        trace = cos(phase * 2 + wave) * sin(1.83 * wave);
        break;
      case 3:
        trace = sin(3.1 * v + Math.abs(cos(u * 1.2)) * 2 + 0.4 * motif);
        break;
      case 4:
        trace = cos(wave * 3 + 0.9 * sin(phase) + 0.45 * cos(phase * 3));
        break;
      default:
        trace = sin(phase + 0.28 * r) * cos(1.2 * wave);
    }
    return (
      0.87 +
      grain +
      0.094 * motif +
      0.048 * cos(z * 0.593 + x * 0.281) -
      0.112 * Math.max(0, trace) * Math.min(1, r * 0.4)
    );
  }
  c.push(tone.r, tone.g, tone.b);
  const strata = [
    [10.53, -0.01, floor],
    [10.69, -0.08, floor],
    [10.85, -0.23, floor],
    [10.88, -0.4, rock],
    [10.71, -0.54, rock],
    [10.72, -1.3, rock],
  ];
  for (let ring = 1; ring <= rings + strata.length; ring++) {
    const [r, y, clr] = ring <= rings ? [(10.35 * ring) / rings, 0, floor] : strata[ring - rings - 1];
    tone.setHex(clr);
    for (let j = 0; j < count; j++) {
      const t = (j * tau) / count;
      const rad = r + (ring > rings ? 0.12 * (sin(t * 8) + 0.48 * cos(t * 17)) : 0);
      const x = cos(t) * rad,
        z = sin(t) * rad,
        lum =
          speckle(x * extent, z * extent, r * extent, t) *
          (1 - 0.14 * Math.max(0, r - 9.3)) *
          (1 - 0.14 * Math.max(0, Math.min(1, r - 8.55 + 0.26 * cos(t * 12))));
      p.push(x * extent, y, z * extent);
      if(family===4&&ring<=rings){
        // Thin stylized ember seams on dark basalt, flush with the playfield.
        // Bright enough to distinguish the volcanic family even on Low.
        const u=x*extent*.63,v=z*extent*.63;
        const seam=Math.pow(Math.max(0,cos(v*1.14+1.25*sin(u*.91+index)+.42*cos(u*2.1))),22);
        const cross=Math.pow(Math.max(0,cos(u*.84+.76*sin(v*1.23))),33);
        const glow=Math.min(.78,seam*.68+cross*.28);
        c.push(tone.r*lum*(1-glow)+.94*glow,tone.g*lum*(1-glow)+.23*glow,tone.b*lum*(1-glow)+.035*glow);
      }else c.push(tone.r * lum, tone.g * lum, tone.b * lum);
      const k = 1 + (ring - 1) * count + j,
        l = j === count - 1 ? k + 1 - count : k + 1;
      if (ring === 1) ix.push(0, l, k);
      else ix.push(k - count, l, k, k - count, l - count, l);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

// A single water surface, including the shoreline. No render targets or noise textures.
function ocean(sea, light, extent = 1) {
  const m = new T.ShaderMaterial({
    fog: true,
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.fog),
      t: { value: 0 },
      detail: { value: 0 },
      extent: { value: extent },
      base: { value: new T.Color(sea) },
      foam: { value: new T.Color(light) },
    },
    vertexShader: `varying vec2 uvw;
      #include <fog_pars_vertex>
      void main(){
        uvw=position.xz;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float t,extent,detail;uniform vec3 base,foam;varying vec2 uvw;
      #include <fog_pars_fragment>
      void main(){
        vec2 p=uvw;
        float r=length(p)/extent,a=atan(p.x,p.y);
        float v=sin(2.4*p.y+t*.65+.72*cos(p.x*1.1+t*.43))+.52*sin(p.y*5.5-p.x*1.7-t*.32);
        float w=r+.1*v+.17*sin(9.*a-.8*t)+.065*sin(19.*a+1.3*t);
        vec3 col=base*(.84+.046*v+.058*cos(p.x*.9+p.y*.2-t*.35));
        col=mix(col,foam,.24*(1.-smoothstep(11.,15.,w)));
        col*=.76+.24*smoothstep(11.2,12.15,r);
        col=mix(col,foam,.69*(1.-smoothstep(.03,.09,abs(w-11.8))));
        col=mix(col,foam,.33*(1.-smoothstep(.016,.055,abs(w-12.12)))*smoothstep(-.6,.3,v));
        float s=sin(p.y*12.+.65*sin(p.x*2.+t)+1.6*t)*.8+.2*cos(p.x*1.7-t);
        col=mix(col,foam,.77*smoothstep(.96,.999,s)*smoothstep(.45,1.25,v));
        if(detail>.001){
          // A second moving capillary-wave scale and soft specular shimmer.
          float u=sin(p.x*9.7+p.y*5.3+t*1.4+sin(p.y*3.5-t*.6));
          float q=cos(p.y*13.1-p.x*2.5-t*1.1+.4*u);
          col+=foam*detail*.038*(u+q);
          float gleam=smoothstep(.88,1.,u)*smoothstep(.88,1.,q)*smoothstep(.1,1.,v);
          col=mix(col,foam,gleam*detail*.48);
          float lace=sin(p.x*10.7+p.y*9.4+t*.9);
          col=mix(col,foam,detail*.22*smoothstep(.82,1.,lace)*(1.-smoothstep(.03,.18,abs(w-11.70))));
        }
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const seaMesh = new T.Mesh(new T.PlaneGeometry(200, 200).rotateX(-PI / 2), m);
  seaMesh.position.y = -1;
  return seaMesh;
}

// Bake a soft, low-frequency shadow and contact tint into vertex colors once.
// The coarse height grids include tall props but not the movable parts. No GPU
// depth pass, shadow texture, or per-frame lights are needed by the scenery.
function bakeShadows(root, material, extent = 1) {
  const N = extent > 1 ? 448 : 192,
    f = 5.75;
  const depth = new Float32Array(N * N),
    top = new Float32Array(N * N);
  const parts = root.children.filter((o) => o.material === material);
  for (const part of parts) {
    const p = part.geometry.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) {
      const h = p[i + 1];
      if (h < 0.063) continue;
      const x = p[i] * f + N / 2,
        z = p[i + 2] * f + N / 2;
      if (x < 6 || x > N - 7 || z < 6 || z > N - 7) continue;
      const d = ((x + h * 2.72) | 0) + ((z - h * 1.98) | 0) * N;
      if (depth[d] < h) depth[d] = h;
      const a = (x | 0) + (z | 0) * N;
      if (top[a] < h) top[a] = h;
    }
  }
  function spread(src) {
    const out = new Float32Array(N * N);
    for (let i = N + 1; i < src.length - N - 1; i++)
      out[i] = Math.max(src[i], src[i - 1], src[i + 1], src[i - N], src[i + N]);
    return out;
  }
  const shade = spread(spread(depth)),
    ao = spread(top);
  const offsets = [0, -1, 1, -N, N, -N - 1, -N + 1, N - 1, N + 1];
  for (const part of parts) {
    const { position, normal, color } = part.geometry.attributes,
      p = position.array,
      n = normal.array,
      c = color.array;
    for (let i = 0; i < p.length; i += 3) {
      const h = p[i + 1],
        x = p[i] * f + N / 2,
        z = p[i + 2] * f + N / 2;
      if (x < 6 || x > N - 7 || z < 6 || z > N - 7 || (x - N/2) ** 2 + (z - N/2) ** 2 < 1040) continue;
      const dx = n[i] * 1.95,
        dz = n[i + 2] * 1.95;
      const sx = x + dx + h * 2.72,
        sz = z + dz - h * 1.98;
      if (sx < 3 || sx > N - 4 || sz < 3 || sz > N - 4) continue;
      const u = (sx | 0) + (sz | 0) * N;
      const v = ((x + dx) | 0) + ((z + dz) | 0) * N;
      let s = 0;
      for (let j = 0; j < 9; j++) {
        const k = offsets[j];
        s +=
          Math.min(1, Math.max(0, (shade[u + k * 2] - h - 0.32) * 1.5)) +
          0.49 * Math.min(1, Math.max(0, (ao[v + k] - h - 0.158) * 3.166));
      }
      const amount = 0.036 * s;
      c[i] *= 1 - amount;
      c[i + 1] *= 1 - 0.93 * amount;
      c[i + 2] *= 1 - 0.67 * amount;
    }
  }
}

export function makeIsland(index, route = 0, battle = false) {
  const extent = battle ? ARENA_SCALE*(route===4?1.19:1) : 1;
  const { name, floor, rock, sea, light } = islands[index];
  const region = Math.floor(index / 5),
    type = index % 5;
  let seed = 1357 + index * 8974 + 111 * route;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const root = new T.Group();
  root.name = name;
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.91 });
  // Keep the previous low terrain exactly. High-quality detail is a uniform,
  // so menu changes never rebuild geometry or recompile the shader.
  const terrainDetail={value:0};
  mat.onBeforeCompile=shader=>{
    shader.uniforms.terrainDetail=terrainDetail;
    shader.vertexShader='varying vec3 detailWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n detailWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='uniform float terrainDetail;varying vec3 detailWorld;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      if(terrainDetail>.001){
        float f=1.-smoothstep(.10,.50,abs(detailWorld.y));
        vec2 p=detailWorld.xz;
        float grain=sin(p.x*21.3+sin(p.y*11.7))*cos(p.y*23.1+sin(p.x*7.7));
        float patches=sin(p.x*3.1+p.y*.9)*cos(p.y*2.8-p.x*.75);
        float ridges=sin(p.y*9.1+.8*sin(p.x*4.7)+p.x*1.8);
        diffuseColor.rgb*=1.+terrainDetail*f*(grain*.046+patches*.045+ridges*.022);
      }`);
  };
  mat.customProgramCacheKey=()=> 'hero-terrain-detail-v1';
  const water = ocean(sea, light, extent);
  root.add(water, new T.Mesh(terrain(floor, rock, index, route, extent), mat));
  let batch = new Batch(),
    base = unit;
  const rot = new T.Quaternion(),
    euler = new T.Euler(),
    v = new T.Vector3(),
    s = new T.Vector3();
  function transform(x, y, z, w, h, d, rz = 0, rx = 0, ry = 0) {
    if (base === unit) { x *= extent; z *= extent; }
    return pos
      .compose(v.set(x, y, z), rot.setFromEuler(euler.set(rx, ry, rz, 'YXZ')), s.set(w, h, d))
      .premultiply(base);
  }
  function at(x, y, z, scale, angle, fn) {
    const prev = base;
    base = transform(x, y, z, scale, scale, scale, 0, 0, angle).clone();
    fn();
    base = prev;
  }
  function add(g, c, x, y, z, w, h = w, d = w, rz, rx, ry) {
    batch.put(g, c, transform(x, y, z, w, h, d, rz, rx, ry));
  }
  function ball(c, x, y, z, w, h = w, d = w, rz, rx, ry) {
    add(w > 0.52 ? orb : dot, c, x, y, z, w, h, d, rz, rx, ry);
  }
  function cube(...a) {
    add(box, ...a);
  }
  function cyl(c, x, y, z, r, h, top = 1, n = 12, rz = 0, rx = 0) {
    add(top === 1 ? pole : shape('d' + top + '-' + n, () => drum(top, 1, n)), c, x, y, z, r, h, r, rz, rx);
  }
  function ring(c, x, y, z, r, k = 0.13, rx = PI / 2, arc = tau, ry = 0) {
    add(
      shape('t' + k + '-' + arc, () => new T.TorusGeometry(1, k, 6, arc === tau ? 24 : 14, arc)),
      c,
      x,
      y,
      z,
      r,
      r,
      r,
      0,
      rx,
      ry,
    );
  }
  function line(c, x, y, z, X, Y, Z, r, round = false) {
    a.set(X - x, Y - y, Z - z);
    const h = a.length();
    const m = pos
      .compose(
        v.set((X + x) * 0.5, (Y + y) * 0.5, (Z + z) * 0.5),
        rot.setFromUnitVectors(up, a.normalize()),
        s.set(r, h, r),
      )
      .premultiply(base);
    batch.put(round ? pole : stick, c, m);
  }
  function flush() {
    const mesh = batch.mesh(mat);
    root.add(mesh);
    batch = new Batch();
    return mesh;
  }
  function around(n, f, offset = 0) {
    for (let j = 0; j < n; j++) {
      const t = (j * tau) / n + offset;
      f(sin(t), cos(t), j, t);
    }
  }
  const dusk = tint(floor, bark, 0.154),
    bright = tint(floor, white, 0.305),
    ink = tint(floor, bark, 0.179);
  // A stamped seal, inlaid flush with the sand so the center stays clear during play.
  function stamp(x, z, y, r, fn) {
    const prev = base;
    base = transform(x, y, z, r, 0.006, r).clone();
    fn();
    base = prev;
  }
  function seal() {
    const c = tint(floor, bark, 0.227);
    ring(c, 0, 0, 0, 1, 0.026);
    ring(bright, 0, 0.25, 0, 1.042, 0.016);
    around(8, (x, z, j, q) => add(crystal, c, 1.09 * x, 0, 1.09 * z, 0.042, 0.35, j % 2 ? 0.085 : 0.16, 0, 0, q));
    switch (region) {
      case 0:
        ring(c, 0, 0, -0.54, 0.145, 0.34);
        cube(c, 0, 0, 0.07, 0.133, 1, 1);
        cube(c, 0, 0, -0.24, 0.69, 1, 0.12);
        ring(c, 0, 0, 0, 0.57, 0.21, PI / 2, PI);
        for (const j of [-1, 1]) add(crystal, c, j * 0.58, 0.1, 0.055, 0.22, 1, 0.23);
        break;
      case 1:
        around(5, (x, z, j, q) => ball(c, 0.48 * x, 0, 0.48 * z, 0.18, 0.65, 0.28, 0, 0, q));
        ball(c, 0, 0, 0, 0.145, 0.55, 0.145);
        break;
      case 2:
        ring(c, 0, 0, 0, 0.39, 0.19);
        around(10, (x, z, j, q) => add(crystal, c, 0.62 * x, 0, 0.62 * z, 0.087, 1, 0.19, 0, 0, q));
        break;
      case 3:
        around(6, (x, z, j, q) => {
          cube(c, 0.38 * x, 0, 0.38 * z, 0.081, 1, 0.76, 0, 0, q);
          for (const k of [-1, 1])
            line(c, 0.48 * x, 0, 0.48 * z, 0.62 * x + k * 0.17 * z, 0, 0.62 * z - k * 0.17 * x, 0.047);
        });
        break;
      case 4:
        around(3, (x, z, j, q) => add(crystal, c, x * 0.38, 0, z * 0.38, 0.21, 1, 0.44, 0, 0, q));
        ring(c, 0, 0, 0, 0.64, 0.058);
        break;
      default:
        around(4, (x, z, j, q) => add(crystal, c, x * 0.33, 0, z * 0.33, 0.18, 1, 0.5, 0, 0, q));
        around(4, (x, z) => ball(c, 0.67 * x, 0, 0.67 * z, 0.065, 0.52, 0.065), PI / 4);
    }
  }
  stamp(0, 0, 0.005, 1.45, seal);
  around(48, (x, z, j, q) => {
    add(disk, bright, 2.18 * x, 0.004, 2.18 * z, 0.035, 1, j % 4 ? 0.035 : 0.1, 0, 0, q);
  });
  for (let j = 0; j < (battle ? 465 : 125); j++) {
    const a = rand() * tau,
      d = 2.39 + sqrt(rand()) * 7.43,
      x = cos(a) * d,
      z = sin(a) * d;
    const r = 0.045 + rand() * 0.11;
    add(disk, j % 3 ? bright : ink, x, 0.003, z, r, 1, r * 0.62, 0, 0, rand() * PI);
    if (j % 2) add(disk, ink, x + 0.19, 0.004, z - 0.09, 0.05, 1, 0.038);
  }
  for (let j = 0; j < (battle ? 130 : 35); j++) {
    const q = j * 2.4,
      r = 2.88 + ((j * 1.912) % 6.4),
      x = sin(q) * r,
      z = cos(q) * r;
    const sy = 0.18 + rand() * 0.17,
      c = ink;
    stamp(x, z, 0.0055, sy, () => {
      switch ((type + route) % 5) {
        case 0:
          for (const i of [-1, 1, 0]) add(disk, c, i * 0.48, 0, i === 0 ? -0.3 : 0.05, 0.17, 1, 0.5, 0, 0, -i * 0.52);
          break;
        case 1:
          around(5, (X, Z, i, u) => add(disk, c, X * 0.54, 0, Z * 0.54, 0.27, 1, 0.44, 0, 0, u));
          break;
        case 2:
          add(crystal, c, 0, 0, 0, 0.66, 1, 0.88);
          add(crystal, bright, 0.72, 0, -0.55, 0.2, 1, 0.24);
          break;
        case 3:
          for (let i = 0; i < 2; i++) ring(c, 0, 0, i * 0.55, 0.72, 0.12, PI / 2, PI);
          break;
        case 4:
          add(disk, c, 0, 0, 0, 0.7, 1, 0.65);
          ring(c, 0, 0, 0, 1, 0.1);
          break;
      }
    });
  }
  add(
    shape('shoreMark', () => new T.TorusGeometry(1, 0.004, 4, 144)),
    dusk,
    0,
    0.004,
    0,
    10 * extent,
    10 * extent,
    0.15,
    0,
    PI / 2,
  );
  around(battle ? 214 : 88, (x, z, j, t) => {
    add(disk, light, x * 10, 0.008, z * 10, 0.205, 1, 0.056, 0, 0, t);
    if (j % 4 === 0) add(lo, light, x * 10.14, 0.04, z * 10.14, 0.082, 0.08, 0.082);
  });
  // A broad traversable center is essential for dodging. Put tiny themed details
  // into the surface, rather than full-height props that would hide enemies.
  if(battle){
    const tones=[0xc79557,0x5b9d42,0xd88d48,0x8ecbe1,0x806078,0xbb8cd3];
    for(let i=0;i<115;i++){
      const a=i*2.39996+index*.12,r=(1.4+Math.sqrt(rand())*8.0),x=cos(a)*r,z=sin(a)*r;
      const c=tint(floor,tones[region],0.40);
      for(let j=0;j<3;j++){
        const q=rand()*tau,dd=0.04+rand()*.14;
        const size=0.06+rand()*.12;
        add(disk,j===0?bright:c,x+cos(q)*dd,0.009,z+sin(q)*dd,size,1,size*.65,0,0,q);
      }
    }
    // Broken concentric nautical trail inlays orient the player across the large field.
    for(let i=0;i<5;i++){
      const a=route*.32+i*tau/5;
      for(let j=0;j<4;j++) add(disk,tint(floor,ink,.45),
        sin(a)*(3.1+j*1.28),0.006,cos(a)*(3.1+j*1.28),.18,1,.035,0,0,a);
    }
  }
  const stamps = flush();
  const emboss = stamps.geometry.attributes.normal;
  for (let i = 0; i < emboss.count; i++) emboss.setXYZ(i, 0, 1, 0);

  // Small shoreline props are true 3D shapes, including backs seen by the low menu camera.
  const sides = [-1, 1];
  function spark(c, h = 1) {
    around(5, (x, y, j, q) => add(lo, c, 0.33 * x, h + 0.33 * y, 0, 0.24, 0.42, 0.18, -q));
    ball(c, 0, h, 0, 0.41, 0.41, 0.255);
  }
  function tuft(c, flowers = false) {
    for (const i of [-1, 1, 0]) {
      add(lo, i === 0 ? tint(c, cream, 0.26) : c, i * 0.21, 0.3, 0.03 * i, 0.12, 0.45, 0.13, -i * 0.65);
    }
    if (flowers) ball(white, 0, 0.72, 0.05, 0.15);
  }
  function daisies(c) {
    for (const i of [-1, 1]) {
      const x = i * 0.27,
        l = i === 1 ? 0.48 : 0.76;
      line(green, x, 0, 0, x, l, 0, 0.049);
      around(5, (X, Y, j, t) => add(lo, c, x + X * 0.17, l + Y * 0.17, 0, 0.1, 0.14, 0.1, -t));
      ball(gold, x, l, 0.1, 0.126);
    }
  }
  function puff(c, h) {
    for (let i = 0; i < 4; i++) {
      const j = i - 1.5;
      ball(
        c,
        j * 0.51,
        h + (i === 2 ? 0.28 : 0),
        0.09 * cos(i * 9),
        i === 1 ? 0.59 : 0.49,
        i === 2 ? 0.66 : 0.39,
        0.59,
      );
    }
  }
  function stones(c) {
    add(dot, c, 0, 0.25, 0.08, 0.51, 0.42, 0.39, 0.16, 0, 0.29);
    for (const i of sides)
      add(lo, tint(c, cream, i === 1 ? 0.32 : 0.16), i * 0.41, 0.12, 0.21, 0.27, 0.23, 0.255, -i * 0.33);
  }
  function gem(c) {
    for (const i of [-1, 1, 0]) {
      const h = i === 0 ? 0.96 : 0.62;
      add(crystal, i === 0 ? c : tint(c, white, 0.22), i * 0.35, h * 0.72, 0.1 * i, 0.3, h, 0.34, -i * 0.48, 0, 0.32);
    }
  }
  function palm(c = green, h = 2.54, bananas = false) {
    const bend = rand() > 0.5 ? 1 : -1;
    for (let i = 0; i < 6; i++) {
      const k = i / 6;
      cyl(
        i % 2 ? plank : wood,
        bend * 0.51 * (1 - k) ** 2,
        h * (k + 1 / 12),
        0,
        0.265 - 0.088 * k,
        h * 0.206,
        0.88,
        9,
        bend * 0.34 * (1 - k),
      );
    }
    around(7, (x, z, i, t) => {
      const j = i % 2 ? 0.503 : 0.229;
      ball(i % 2 ? c : tint(c, leaf, 0.75), 0.79 * x, h + j, 0.79 * z, 0.415, 0.175, 1.075, 0, 0.05, t);
      add(dot, i % 2 ? leaf : c, x * 1.46, h + j - 0.26, z * 1.46, 0.257, 0.138, 0.51, 0, 0.66, t);
    });
    for (let j = 0; j < 3; j++)
      ball(
        bananas ? gold : bark,
        0.24 * cos(j * 2.09),
        h - 0.185 - 0.15 * (j % 2),
        0.24 * sin(j * 2.09),
        0.217,
        bananas ? 0.41 : 0.219,
        0.189,
      );
  }
  function coral(c = pink) {
    for (const i of [-1, 1, 0]) {
      const h = i === 0 ? 1.02 : 0.59;
      line(c, 0, 0, 0, i * 0.33, 0.36, 0, 0.104);
      line(c, i * 0.33, 0.36, 0, i * 0.38, h, i * 0.1, 0.113);
      ball(tint(c, cream, 0.25), i * 0.38, h, i * 0.1, 0.123);
    }
  }
  function shell(c) {
    for (let j = -2; j < 3; j++)
      ball(
        j % 2 ? tint(c, cream, 0.44) : c,
        j * 0.16,
        0.36,
        0.085 * cos(j),
        0.165,
        0.44 - 0.04 * Math.abs(j),
        0.135,
        -0.37 * j,
      );
    ball(c, 0, 0.06, 0.02, 0.34, 0.15, 0.26);
  }
  function barrel(c = wood) {
    cyl(c, 0, 0.49, 0, 0.437, 1);
    for (const i of [0.17, 0.79]) ring(navy, 0, i, 0, 0.43, 0.106);
    cyl(plank, 0, 1, 0, 0.39, 0.041);
    cyl(bark, 0.19, 1.04, 0, 0.066, 0.043);
  }
  function lifesaver() {
    ring(red, 0, 0.59, 0, 0.55, 0.305, 0);
    around(4, (x, y, j, t) => ball(white, 0.55 * x, 0.59 + 0.55 * y, 0, 0.176, 0.18, 0.18, -t));
  }
  function mooring() {
    for (const i of sides) {
      cyl(wood, 0.39 * i, 0.5, 0, 0.131, 1);
      cyl(plank, 0.39 * i, 1, 0, 0.149, 0.052);
      ring(cream, 0.39 * i, 0.78, 0, 0.133, 0.29);
      line(cream, i * 0.39, 0.78, 0, 0, 0.61, 0.1, 0.051);
    }
  }
  function chest() {
    cube(wood, 0, 0.34, 0, 1.24, 0.68, 0.81);
    ball(plank, 0, 0.74, 0, 0.66, 0.37, 0.41);
    for (const i of sides) {
      cube(gold, i * 0.41, 0.48, 0, 0.137, 0.94, 0.87);
      ball(gold, i * 0.41, 0.74, 0, 0.075, 0.334, 0.433);
    }
    cube(gold, 0, 0.58, 0.433, 0.254, 0.264, 0.082);
    ball(bark, 0, 0.58, 0.49, 0.04);
    for (const i of [-1, 0, 1]) cyl(gold, 0.21 * i, 0.065, 0.62, 0.143, 0.09 * (i + 2));
  }
  function fruitBox() {
    cube(bark, 0, 0.245, 0, 1, 0.46, 0.69);
    for (const i of [0.16, 0.38]) cube(plank, 0, i, 0.279, 1.05, 0.175, 0.18);
    for (let j = -2; j <= 2; j++) ball(j % 2 ? gold : red, 0.19 * j, 0.49, 0.07 * cos(j * 8), 0.171);
  }
  function buoy(c) {
    cyl(c, 0, 0.065, 0, 0.42, 0.5, 0.49);
    ring(white, 0, 0.053, 0, 0.343, 0.17);
    cyl(blue, 0, 0.435, 0, 0.075, 0.39);
    ball(gold, 0, 0.656, 0, 0.113);
  }
  function sign(c) {
    cyl(wood, 0, 0.55, 0, 0.074, 1.2);
    cube(c, 0, 0.98, 0, 1.26, 0.4, 0.17, 0.093);
    for (const i of sides) ball(gold, i * 0.45, 1 + i * 0.04, 0.084, 0.053);
  }
  function pine(c, snow = true) {
    cyl(wood, 0, 0.47, 0, 0.21, 1);
    for (let j = 0; j < 3; j++) {
      const h = 0.9 + j * 0.58,
        r = 0.98 - 0.17 * j;
      cyl(j === 1 ? tint(c, ice, 0.08) : c, 0, h, 0, r, 1.19, 0.09, 10);
      if (snow) cyl(white, 0, h + 0.19, 0, 0.92 * r, 1.14, 0.05, 10);
    }
  }
  function broadleaf(c, round = false) {
    cyl(wood, 0, 0.93, 0, 0.289, 1.95, 0.65);
    for (const i of sides) {
      line(wood, 0, 0.67, 0, i * 0.65, 1.46, 0, 0.135);
      ball(tint(c, i === -1 ? leaf : cream, 0.13), i * 0.61, 1.93, 0.09, 0.722, 0.79, 0.717);
    }
    ball(c, 0, 2.31, -0.086, 1, round ? 0.93 : 1.31, 0.892);
    for (let i = 0; i < 5; i++)
      ball(tint(c, cream, 0.33), 0.51 * sin(i * 4.8), 2.06 + 0.65 * cos(i * 3), 0.693, 0.133, 0.185, 0.123, 0.6);
  }
  function shroom(c, dotted = true) {
    cyl(cream, 0, 0.53, 0, 0.333, 1.13, 0.64);
    ball(white, 0, 0.953, 0, 0.681, 0.22, 0.674);
    ball(c, 0, 1.16, 0, 0.814, 0.5, 0.822);
    if (dotted) around(6, (x, z, j, t) => ball(cream, 0.572 * x, 1.485, 0.572 * z, 0.132, 0.072, 0.173, 0, 0.56, t));
  }
  function hive() {
    for (let j = 0; j < 5; j++) cyl(j % 2 ? 0xe69325 : gold, 0, 0.19 + j * 0.286, 0, 0.63 - j * j * 0.019, 0.34);
    ball(bark, 0, 0.53, 0.568, 0.205, 0.233, 0.15);
    ball(wood, 0, 1.58, 0, 0.121, 0.138, 0.12);
  }
  function honey() {
    cyl(gold, 0, 0.46, 0, 0.45, 0.95, 1, 6);
    ball(cream, 0, 0.931, 0, 0.384, 0.091, 0.36);
    cyl(plank, 0, 1.03, 0, 0.324, 0.18);
    line(wood, 0.16, 1.09, 0, 0.5, 1.52, 0.14, 0.064, true);
    ball(gold, 0.52, 1.49, 0.14, 0.146, 0.23, 0.14, -0.65);
  }
  function lotus() {
    ball(green, 0, 0.094, 0, 0.75, 0.141, 0.663);
    around(6, (x, z, j, t) => ball(j % 2 ? white : pink, 0.24 * x, 0.38, 0.24 * z, 0.16, 0.36, 0.21, 0, 0.777, t));
    ball(gold, 0, 0.48, 0, 0.19);
  }
  function reeds() {
    for (let j = -1; j < 2; j++) {
      const h = 1.27 + 0.21 * j;
      line(green, j * 0.161, 0, 0, j * 0.294, h, 0, 0.055);
      ball(wood, j * 0.294, h, 0, 0.108, 0.335, 0.108, -j * 0.1);
    }
    tuft(green);
  }
  function pumpkin() {
    around(7, (x, z) => ball(0xfc822a, 0.32 * x, 0.39, 0.32 * z, 0.25, 0.44, 0.25));
    cyl(green, 0, 0.83, 0, 0.082, 0.293, 0.86, 9, 0.37);
  }
  function logStack() {
    for (const j of [-1, 1, 0]) {
      const y = j === 0 ? 0.64 : 0.245;
      cyl(bark, j * 0.261, y, 0, 0.273, 1.16, 1, 9, 0, PI / 2);
      cyl(plank, j * 0.261, y, 0.587, 0.245, 0.03, 1, 9, 0, PI / 2);
      ring(wood, j * 0.261, y, 0.611, 0.11, 0.127, 0);
    }
  }
  function bamboo() {
    for (const j of [-1, 0, 1]) {
      const h = j === -1 ? 1.7 : j ? 2.33 : 2.87;
      cyl(j === 0 ? green : 0x629b42, j * 0.222, h * 0.5, 0, 0.107, h);
      for (let k = 0.51; k < h; k += 0.56) cyl(leaf, j * 0.222, k, 0, 0.12, 0.044);
      ball(leaf, j * 0.222 + 0.194, h - 0.26, 0, 0.111, 0.34, 0.12, -0.89);
      ball(green, j * 0.222 - 0.194, h - 0.39, 0, 0.11, 0.32, 0.119, 0.98);
    }
  }
  function lantern(c) {
    ball(c, 0, 0.67, 0, 0.5, 0.677, 0.5);
    for (const y of [0.09, 0.36, 0.97, 1.238]) {
      const end = y === 0.09 || y === 1.238;
      cyl(end ? coal : gold, 0, y, 0, end ? 0.345 : 0.465, end ? 0.144 : 0.034);
    }
    ring(gold, 0, 1.37, 0, 0.147, 0.195, 0);
  }
  function cactus(c = 0x46ac7e) {
    ball(c, 0, 0.94, 0, 0.356, 1.13, 0.346);
    for (const i of sides) {
      line(c, i * 0.086, 0.54, 0, i * 0.576, 0.872, 0, 0.193, true);
      ball(c, i * 0.549, 1.126 + 0.126 * i, 0, 0.21, 0.48, 0.21);
      for (let j = 0; j < 3; j++) ball(cream, i * 0.139, j * 0.37 + 0.63, 0.308, 0.04);
    }
    for (const i of [-1, 1, 0]) ball(pink, 0.092 * i, 2.075, 0, 0.084, 0.151, 0.07, -i * 0.7);
  }
  function mesa(c) {
    for (let j = 0; j < 4; j++) {
      const r = 0.91 - 0.137 * j;
      cyl(j % 2 ? c : tint(c, cream, 0.26), 0, 0.29 + 0.53 * j, 0, r, 0.62, 0.8, 7);
    }
    cyl(plank, 0, 2.19, 0, 0.51, 0.21, 1, 8);
  }
  function pot(c) {
    ball(c, 0, 0.496, 0, 0.485, 0.561, 0.48);
    ring(cream, 0, 0.65, 0, 0.471, 0.09);
    cyl(c, 0, 1, 0, 0.264, 0.38);
    ring(gold, 0, 1.21, 0, 0.268, 0.183);
    cyl(wood, 0, 1.198, 0, 0.206, 0.057);
  }
  function column(c, h) {
    cyl(tint(c, wood, 0.29), 0, 0.192, 0, 0.562, 0.39);
    cyl(c, 0, h * 0.5, 0, 0.426, h, 0.88);
    for (const y of [0.46, h - 0.22]) cyl(cream, 0, y, 0, 0.467, 0.159);
    cyl(c, 0, h, 0, 0.57, 0.274);
  }
  function lollipop(c) {
    cyl(cream, 0, 0.69, 0, 0.093, 1.41);
    ring(c, 0, 1.494, 0, 0.388, 0.415, 0);
    ring(white, 0, 1.494, 0.041, 0.212, 0.55, 0);
    ball(c, 0, 1.494, 0.046, 0.132);
  }
  function candy() {
    line(red, 0, 0.034, 0, 0, 1.29, 0, 0.144);
    ring(red, 0.267, 1.29, 0, 0.267, 0.5, 0, PI);
    for (let j = 0; j < 4; j++) cyl(white, 0, j * 0.352 + 0.116, 0, 0.149, 0.145, 1, 9, 0.31);
    ball(white, 0.534, 1.29, 0, 0.144);
  }
  function snowman() {
    ball(white, 0, 0.55, 0, 0.622);
    ball(white, 0, 1.329, 0, 0.473);
    cyl(coal, 0, 1.929, 0, 0.382, 0.452);
    cyl(coal, 0, 1.763, 0, 0.534, 0.113);
    ring(red, 0, 1.044, 0, 0.41, 0.267);
    for (const i of sides) {
      ball(coal, i * 0.191, 1.409, 0.414, 0.056);
      line(wood, i * 0.418, 0.66, 0, i * 0.879, 1, 0.084, 0.05);
    }
    cyl(0xff832e, 0, 1.26, 0.587, 0.112, 0.36, 0.12, 8, 0, PI / 2);
  }
  function iceberg() {
    cyl(ice, 0, 0.184, 0, 0.782, 0.384, 0.95, 9);
    cyl(white, 0, 0.391, 0, 0.761, 0.124, 0.898, 9);
    add(crystal, white, -0.16, 0.581, 0, 0.44, 0.859, 0.426, -0.231);
    add(crystal, ice, 0.164, 0.593, 0.057, 0.29, 0.519, 0.31, 0.229);
  }
  function flame() {
    ball(red, 0, 0.5, 0, 0.37, 0.598, 0.336, -0.126);
    ball(gold, 0.094, 0.64, 0.174, 0.265, 0.551, 0.24, 0.303);
    ball(cream, 0, 0.334, 0.383, 0.137, 0.253, 0.113);
  }
  function brazier() {
    cyl(coal, 0, 0.512, 0, 0.352, 1, 0.692, 7);
    cyl(steel, 0, 1.04, 0, 0.239, 0.469, 2.37, 9);
    ring(gold, 0, 1.24, 0, 0.506, 0.137);
    at(0, 1.224, 0, 0.815, 0, flame);
  }
  function fossil() {
    ball(cream, 0, 0.574, 0, 0.664, 0.692, 0.613);
    for (const j of sides) {
      ball(coal, j * 0.241, 0.641, 0.525, 0.172, 0.179, 0.096);
      cyl(white, j * 0.522, 0.91, 0, 0.208, 0.632, 0.052, 9, -j * 0.534);
    }
    for (let j = -1; j <= 1; j++) cube(cream, j * 0.192, 0.183, 0.32, 0.148, 0.26, 0.222);
  }
  function gear(c) {
    ring(c, 0, 0.74, 0, 0.465, 0.24, 0);
    around(8, (x, y, j, t) => add(block, c, x * 0.612, 0.74 + y * 0.612, 0, 0.219, 0.287, 0.197, -t));
    around(4, (x, y, j, t) => add(block, c, x * 0.24, 0.74 + y * 0.24, 0, 0.15, 0.438, 0.185, -t));
    cyl(steel, 0, 0.74, 0, 0.205, 0.263, 1, 12, 0, PI / 2);
  }
  function pipe() {
    for (const j of [-1, 0, 1]) {
      const h = j === -1 ? 0.764 : j ? 1.29 : 1.73;
      cyl(steel, j * 0.412, h * 0.5, 0, 0.181, h);
      cyl(gold, j * 0.412, h - 0.072, 0, 0.233, 0.164);
      cyl(coal, j * 0.412, h + 0.016, 0, 0.172, 0.031);
    }
  }
  function planet(c) {
    ball(c, 0, 0.69, 0, 0.58);
    ring(gold, 0, 0.696, 0, 0.88, 0.09, 1.238, tau, 0.68);
    ball(tint(c, white, 0.27), -0.31, 0.971, 0.381, 0.17, 0.101, 0.162);
    ball(cream, 0.791, 1.202, 0.257, 0.134);
  }
  function crescent(c) {
    for (let j = -5; j <= 5; j++) {
      const x = j * 0.4;
      ball(c, -0.53 * cos(x), 0.74 + 0.53 * sin(x), 0, 0.265 - 0.037 * Math.abs(j));
    }
    at(0.239, 0.39, 0.18, 0.393, 0, () => spark(white));
  }
  function crown() {
    cyl(gold, 0, 0.248, 0, 0.563, 0.487);
    around(6, (x, z, j, t) => {
      add(crystal, gold, x * 0.52, 0.469, 0.52 * z, 0.269, 0.534, 0.113, 0, 0, t);
      ball(pink, 0.52 * x, 0.935, 0.52 * z, 0.087);
    });
  }

  const moving = [];
  function mobile(x, y, z, draw, animate) {
    const prev = base,
      save = batch;
    const pivot = new T.Group();
    transform(x, y, z, 1, 1, 1).decompose(pivot.position, pivot.quaternion, pivot.scale);
    base = new T.Matrix4();
    batch = new Batch();
    draw();
    const part = batch.mesh(mat);
    pivot.add(part);
    root.add(pivot);
    moving.push((t) => animate(part, t));
    batch = save;
    base = prev;
  }
  function windowPane(x, y, z, r) {
    cyl(navy, x, y, z, r, 0.162, 1, 12, 0, PI / 2);
    ring(gold, x, y, z + 0.067, r, 0.146, 0);
    ball(ice, x - r * 0.264, y + r * 0.33, z + 0.091, 0.26 * r, 0.172 * r, 0.053, 0.352);
  }
  function door(x, z, h, c = wood) {
    cube(c, x, 0.39 * h, z, 0.641 * h, 0.823 * h, 0.25);
    ball(c, x, 0.8 * h, z, 0.323 * h, 0.254 * h, 0.129);
    ball(gold, x + 0.183 * h, 0.505 * h, z + 0.14, 0.085);
  }
  function flag(x, y, c) {
    cyl(wood, x, y + 0.79, 0, 0.074, 1.656);
    ball(gold, x, y + 1.64, 0, 0.146);
    mobile(
      x,
      y + 1.245,
      0,
      () => {
        cube(c, 0.441, 0, 0, 0.91, 0.545, 0.084, -0.077);
        cube(c, 1.104, -0.017, 0.033, 0.522, 0.476, 0.076, 0.09, 0, -0.155);
        ball(white, 0.498, -0.023, 0.058, 0.116, 0.12, 0.06);
      },
      (p, t) => {
        p.rotation.y = 0.13 * sin(t * 2.6);
        p.rotation.z = 0.055 * sin(t * 3.08);
      },
    );
  }
  function cottage(c, roof, snow = false) {
    cube(c, 0, 1.12, 0, 3.33, 2.3, 2.038);
    for (const i of sides) {
      cube(roof, 0.926 * i, 2.634, 0, 2.466, 0.402, 2.54, -i * 0.541);
      if (snow) cube(white, 0.926 * i, 2.8, 0, 2.549, 0.259, 2.6, -i * 0.541);
      cube(wood, 1.512 * i, 1, 1.021, 0.156, 2.084, 0.138);
      windowPane(1.017 * i, 1.191, 1.05, 0.292);
    }
    cube(c, 0, 2.222, 0, 1.824, 1.827, 2, 0.793);
    cube(wood, 1.048, 2.985, -0.35, 0.435, 1.4, 0.491);
    cube(cream, 1.048, 3.649, -0.35, 0.595, 0.222, 0.623);
    door(0, 1.116, 1.41, teal);
    windowPane(0, 2.323, 1.024, 0.247);
  }
  function mainProp() {
    switch (index) {
      case 0: {
        // Candy-striped lighthouse, gallery rails and rotating lamp.
        cyl(navy, 0, 0.292, 0, 1.559, 0.592, 0.92);
        for (let j = 0; j < 5; j++) {
          const r = 1.28 - j * 0.102;
          cyl(j % 2 === 1 ? white : red, 0, 0.868 + 0.702 * j, 0, r, 0.738, (r - 0.102) / r, 24);
        }
        door(0, 1.261, 1.351, navy);
        for (let j = 0; j < 2; j++) windowPane(0, 2.154 + j * 1.16, 1.057 - 0.176 * j, 0.215);
        cyl(navy, 0, 4.084, 0, 1.179, 0.301);
        cyl(gold, 0, 4.696, 0, 0.649, 0.956);
        mobile(
          0,
          4.749,
          0,
          () => ball(cream, 0, 0, 0.61, 0.287, 0.35, 0.155),
          (p, t) => (p.rotation.y = 0.831 * t),
        );
        around(10, (x, z) => {
          cyl(navy, 1.07 * x, 4.482, 1.07 * z, 0.045, 0.605);
          ball(white, 1.07 * x, 4.804, 1.07 * z, 0.073);
        });
        ring(navy, 0, 4.787, 0, 1.078, 0.053);
        cyl(red, 0, 5.423, 0, 0.983, 0.791, 0.118, 18);
        ball(gold, 0, 5.86, 0, 0.162);
        at(1.641, 0.04, 0, 0.7, 0.257, () => cottage(cream, teal));
        break;
      }
      case 1:
        cottage(cream, 0xe8664d);
        for (let j = -3; j <= 3; j++)
          cube(j % 2 ? mint : white, j * 0.409, 1.958, 1.429, 0.451, 0.165, 1.075, 0, 0.258);
        at(-1.459, 0.026, 1.292, 0.646, -0.26, lifesaver);
        at(1.754, 0.039, 1.122, 0.861, 0, fruitBox);
        flag(-1.24, 2.979, red);
        break;
      case 2: {
        // Beached pirate schooner
        ball(wood, 0, 0.44, 0, 2.845, 1.251, 1.027);
        cube(plank, 0, 1.115, 0, 5.343, 0.598, 1.967);
        cube(gold, 0, 1.465, 0, 5.33, 0.127, 2.003);
        for (let j = -2; j <= 2; j++) windowPane(j * 0.953, 0.849, 1.052, 0.191);
        cyl(wood, 0, 3.081, 0, 0.122, 4.203);
        for (const j of [0, 1]) {
          const y = 2.708 + 1.287 * j;
          cube(j === 0 ? navy : cream, 0, y, 0.03, 3.507 - j * 0.732, 1.275 - j * 0.097, 0.277, 0.031);
          line(wood, -1.99 + 0.314 * j, y + 0.582, 0.101, 1.99 - 0.314 * j, y + 0.582, 0.101, 0.083);
        }
        at(0, 2.164, 0.231, 0.842, 0, fossil);
        flag(0, 4.748, red);
        for (const i of sides) line(cream, 0, 4.949, 0, i * 2.566, 1.474, 0.153, 0.039);
        break;
      }
      case 3:
        for (const i of sides) at(1.292 * i, 0, -0.57, 1.419 + i * 0.137, 0, () => palm(green, 3.357, true));
        cyl(plank, 0, 1.073, 0, 1.1, 2.171);
        around(12, (x, z, j) => cyl(j % 2 ? wood : plank, 1.06 * x, 1.024, 1.062 * z, 0.175, 2.076));
        for (let j = 0; j < 3; j++) cyl(j % 2 ? leaf : green, 0, 2.254 + j * 0.52, 0, 1.836 - 0.48 * j, 0.694, 0.305);
        door(0, 1.199, 1.461);
        break;
      case 4:
        cyl(cream, 0, 1.817, 0, 1.327, 3.742, 0.63);
        cyl(teal, 0, 3.974, 0, 1.239, 1.352, 0.138, 16);
        door(0, 1.262, 1.192);
        mobile(
          0,
          3.256,
          1.332,
          () => {
            around(4, (x, y, j, q) => {
              cube(wood, 1.206 * x, 1.206 * y, 0, 0.138, 2.545, 0.13, -q);
              cube(white, x * 1.621 + 0.22 * y, y * 1.621 - 0.22 * x, 0.072, 0.608, 1.693, 0.134, -q);
              cube(red, x * 2.247 + 0.22 * y, y * 2.247 - 0.22 * x, 0.147, 0.623, 0.181, 0.099, -q);
            });
            ball(gold, 0, 0, 0.153, 0.339);
          },
          (p, t) => (p.rotation.z = 0.403 * t),
        );
        break;
      case 5:
        at(0, 0, 0, 2.894, 0, () => shroom(red));
        door(0, 0.944, 1.558, teal);
        for (const i of sides) windowPane(i * 0.564, 1.733, 0.671, 0.201);
        at(1.741, 0, 0.15, 1.448, 0, () => shroom(pink));
        break;
      case 6:
        for (const i of sides) at(1.819 * i, 0, -0.39, 1.28, 0, () => broadleaf(leaf, true));
        at(0, 0, 0.581, 2.508, 0, hive);
        around(4, (x, z, j) =>
          mobile(
            x * 2,
            3.14 + z * 1.059,
            0.537,
            () => {
              ball(gold, 0, 0, 0, 0.37, 0.262, 0.261);
              cyl(coal, 0, 0, 0, 0.274, 0.134, 1, 10, PI / 2);
              for (const d of sides) ball(white, d * 0.098, 0.268, 0, 0.133, 0.199, 0.114, -d * 0.489);
            },
            (p, t) => {
              p.position.y = 0.311 * sin(t * 2 + j);
              p.position.x = 0.415 * cos(t * 1.597 + j);
            },
          ),
        );
        break;
      case 7:
        at(0, 0, 0, 3.184, 0, lotus);
        mobile(
          0,
          1.767,
          0,
          () => {
            ball(green, 0, 0.755, 0, 1.249, 0.987, 0.903);
            ball(cream, 0, 0.438, 0.615, 0.855, 0.659, 0.356);
            for (const i of sides) {
              ball(leaf, i * 0.62, 1.565, 0, 0.516);
              ball(white, i * 0.62, 1.59, 0.285, 0.355);
              ball(navy, i * 0.622, 1.596, 0.564, 0.176);
              ball(white, i * 0.621 - 0.05, 1.653, 0.729, 0.063);
              ball(green, i * 1.015, 0.345, 0.367, 0.494, 0.394, 0.453);
              ball(pink, i * 0.667, 1.123, 0.701, 0.151, 0.093, 0.095);
            }
            ring(navy, 0, 1.133, 0.969, 0.239, 0.113, PI, PI);
            at(0, 1.716, 0, 0.58, 0, crown);
          },
          (p, t) => (p.position.y = 0.083 * sin(t * 2)),
        );
        break;
      case 8:
        at(0, 0, 0, 1.794, 0, () => broadleaf(red));
        for (const i of sides) at(1.457 * i, 0, 0.063, 1.191, 0, () => broadleaf(gold, true));
        at(0, 0.02, 0.933, 1.324, 0, logStack);
        break;
      case 9:
        for (const i of sides) {
          cyl(red, i * 1.691, 1.976, 0, 0.234, 3.952);
          cyl(coal, i * 1.691, 0.411, 0, 0.299, 0.82);
          at(i * 1.24, 1.812, 0.299, 0.839, 0, () => lantern(red));
        }
        for (const h of [3.038, 3.752]) cube(red, 0, h, 0, 4.781, 0.336, 0.415);
        cube(coal, 0, 4, 0, 5.341, 0.354, 0.693);
        for (const i of sides) cube(coal, i * 2.368, 4.132, 0, 1.146, 0.351, 0.697, i * 0.28);
        cube(gold, 0, 3.37, 0.291, 0.58, 1, 0.11);
        break;
      case 10:
        for (let j = 0; j < 6; j++)
          cube(j % 2 ? 0xe0a659 : 0xf7bf71, 0, 0.418 + j * 0.721, 0, 5.42 - 0.758 * j, 0.901, 3.449 - j * 0.438);
        door(0, 1.733, 1.581, navy);
        add(crystal, gold, 0, 4.625, 0, 0.884, 1.179, 0.786, 0, 0, 0.781);
        ring(teal, 0, 3.362, 0.982, 0.463, 0.149, 0);
        ball(gold, 0, 3.361, 0.981, 0.291);
        break;
      case 11:
        at(-1.391, 0, -0.233, 1.496, 0, () => mesa(0xb66445));
        at(0.928, 0, 0, 2.246, 0, () => cactus());
        at(-1.356, 0, 0.929, 0.917, 0, () => cactus(0x208570));
        break;
      case 12:
        cube(cream, 0, 1.341, 0, 3.531, 2.678, 1.968);
        ball(mint, 0, 2.522, 0, 1.609, 1.736, 1.11);
        at(0, 4.072, 0, 0.681, 0, () => crescent(gold));
        for (let j = -4; j <= 4; j++) {
          cube(j % 2 ? pink : red, j * 0.411, 2.007, 1.404, 0.463, 0.272, 1.387, 0, 0.338);
          ball(j % 2 ? pink : red, j * 0.411, 1.773, 2.056, 0.23, 0.287, 0.134);
        }
        door(0, 1.024, 1.45, teal);
        for (const i of sides) {
          at(i * 1.148, 0, 1.229, 0.784, 0.092, fruitBox);
          at(i * 1.892, 0, 0.838, 1.178, 0, () => pot(violet));
        }
        break;
      case 13:
        for (const i of sides) at(1.647 * i, 0, 0, 1.07, 0, () => column(cream, 3.061));
        ring(cream, 0, 3.182, 0, 1.666, 0.25, 0, PI);
        ring(gold, 0, 3.182, 0.025, 2.009, 0.074, 0, PI);
        add(crystal, mint, 0, 4.782, 0.337, 0.42, 0.789, 0.356);
        mobile(
          0,
          2.442,
          0,
          () => add(crystal, gold, 0, 0, 0, 0.696, 1.146, 0.689),
          (p, t) => {
            p.rotation.y = t;
            p.position.y = 0.168 * sin(t * 1.7);
          },
        );
        break;
      case 14:
        cottage(0xffba90, pink, true);
        for (const i of sides) at(i * 1.933, 0, 0, 1.415, 0, () => lollipop(i === 1 ? red : mint));
        for (let j = -2; j < 3; j++) ball(j % 2 ? gold : pink, j * 0.657, 2.092, 1.387, 0.171);
        break;
      case 15:
        cottage(wood, red, true);
        for (const i of sides) at(1.96 * i, 0, -0.663, 1.496, 0, () => pine(teal));
        at(1.79, 0, 0.87, 0.661, 0, snowman);
        break;
      case 16:
        ball(white, 0, 0.312, 0, 2.474, 2.709, 1.569);
        for (let j = 0; j < 4; j++) {
          const r = 2.45 * sqrt(1 - (j * 0.24) ** 2);
          around(
            12,
            (x, z, i, q) =>
              cube(
                (j + i) % 3 ? white : ice,
                x * r,
                0.493 + j * 0.654,
                z * r * 0.637,
                r * 0.51,
                0.737,
                0.383,
                0,
                0,
                q,
              ),
            j * 0.26,
          );
        }
        ball(navy, 0, 0.498, 1.886, 0.763, 1.046, 0.18);
        ring(ice, 0, 0.498, 1.884, 0.802, 0.28, 0, PI);
        for (const i of sides) cyl(ice, 0.812 * i, 0.282, 1.875, 0.226, 0.565);
        break;
      case 17:
        cyl(navy, 0, 1.319, 0, 1.707, 2.656);
        ball(ice, 0, 2.57, 0, 1.653, 1.597, 1.676);
        ring(gold, 0, 2.605, 0, 1.631, 0.083);
        door(0, 1.687, 1.498, blue);
        mobile(
          0,
          3,
          0,
          () => {
            line(blue, 0, 0, 0, 1.818, 1.327, 1.487, 0.52, true);
            line(gold, 1.706, 1.25, 1.419, 1.937, 1.411, 1.562, 0.601, true);
            ball(teal, 1.937, 1.411, 1.562, 0.471);
          },
          (p, t) => (p.rotation.y = 0.184 * sin(0.468 * t)),
        );
        break;
      case 18:
        for (const j of [-1, 0, 1]) {
          const h = j === 0 ? 4.207 : 2.836;
          cyl(ice, j * 1.483, h * 0.5, 0, 0.867, h, 0.89, 8);
          cyl(white, j * 1.483, h, 0, 0.977, 0.353);
          cyl(blue, j * 1.483, h + 0.974, 0, 1.054, 1.823, 0.037, 10);
          ball(gold, j * 1.483, h + 1.963, 0, 0.169);
          windowPane(j * 1.483, h - 0.698, 0.798, 0.243);
        }
        door(0, 0.851, 1.693, navy);
        break;
      case 19:
        at(0, 0, 0, 2.183, 0, snowman);
        for (const i of sides) at(i * 1.757, 0, 0, 2.073, 0, candy);
        break;
      case 20:
        for (let j = 0; j < 4; j++) {
          const w = 4.737 - 0.64 * j;
          cube(coal, 0, 0.361 + j * 0.692, 0, w, 0.776, w * 0.603);
          cube(red, 0, 0.644 + j * 0.692, 0, w + 0.061, 0.063, w * 0.603 + 0.063);
        }
        at(0, 2.776, 0, 1.355, 0, brazier);
        break;
      case 21:
        ball(coal, 0, 0.97, 0, 2.382, 2.036, 1.274);
        for (const i of sides) {
          at(1.648 * i, 0, -0.161, 2.044, 0, () => gem(red));
          cube(wood, 1.017 * i, 1.1, 1.044, 0.345, 2.266, 0.333, -i * 0.074);
          cube(gold, 1.017 * i, 1.4, 1.044, 0.38, 0.142, 0.391);
        }
        cube(plank, 0, 2.302, 1.051, 2.77, 0.341, 0.379);
        at(0, 1.217, 1.382, 0.565, 0, () => lantern(gold));
        break;
      case 22:
        at(0, 0, 0, 3.21, 0, fossil);
        for (const i of sides) ball(red, i * 0.774, 2.006, 1.934, 0.234);
        break;
      case 23:
        cube(steel, 0, 1.23, 0, 3.886, 2.46, 1.211);
        at(-1.011, 1.841, 0, 1.901, 0, pipe);
        for (const j of sides) {
          const h = j > 0 ? 2.126 : 1.046;
          mobile(
            0.934 * j,
            h,
            1.064,
            () => at(0, -0.74 * h, 0, h, 0, () => gear(j > 0 ? gold : plank)),
            (p, t) => (p.rotation.z = j * t * 0.462),
          );
        }
        break;
      case 24:
        for (let j = 0; j < 4; j++) {
          const r = 2.616 - j * 0.434;
          cyl(j % 2 ? coal : steel, 0, 0.577 + j * 1.032, 0, r, 1.284, 0.773, 9);
          ring(red, 0, 1.084 + j * 1.032, 0, r * 0.747, 0.054);
        }
        mobile(
          0,
          3.952,
          0,
          () => at(0, 0, 0, 1.673, 0, flame),
          (p, t) => {
            p.scale.y = 0.87 + 0.14 * sin(3.401 * t);
            p.rotation.y = 0.562 * sin(t * 2);
          },
        );
        break;
      case 25:
        [red, gold, leaf, ice, violet].forEach((c, j) => ring(c, 0, 1.316, 0, 2.544 - j * 0.297, 0.079, 0, PI));
        for (const i of sides) at(i * 1.931, 0, 0, 1.306, 0, () => puff(white, 0.794));
        mobile(
          0,
          3.537,
          0.691,
          () => spark(gold, 0),
          (p, t) => (p.rotation.z = 0.139 * sin(1.419 * t)),
        );
        break;
      case 26:
        mobile(
          0,
          2.076,
          0,
          () => at(0, -1.725, 0, 2.494, 0, () => planet(violet)),
          (p, t) => {
            p.position.y = 0.247 * sin(t * 1.646);
            p.rotation.y = 0.472 * t;
          },
        );
        for (const i of sides) at(1.671 * i, 0, 0, 1.139, 0, () => puff(white, 0.28));
        break;
      case 27:
        for (const i of sides) at(1.741 * i, 0, 0, 0.895, 0, () => column(cream, 2.317));
        at(0, 0.262, 0, 3.237, 0, () => crescent(gold));
        break;
      case 28:
        at(0, 0, 0, 2.888, 0, () => gem(violet));
        for (const i of sides) at(i * 1.46, 0, 0.632, 1.334, 0, () => gem(ice));
        mobile(
          0,
          3.234,
          0,
          () => ring(gold, 0, 0, 0, 2.084, 0.067, 1.036),
          (p, t) => (p.rotation.y = t * 0.67),
        );
        break;
      case 29:
        ring(violet, 0, 2.403, 0, 2.218, 0.183, 0);
        ring(gold, 0, 2.403, 0.139, 2.401, 0.083, 0);
        ring(white, 0, 2.403, 0.209, 1.932, 0.054, 0);
        around(8, (x, y, j) =>
          add(crystal, j % 2 ? mint : pink, x * 2.253, 2.403 + y * 2.253, 0.395, 0.193, 0.294, 0.188),
        );
        mobile(
          0,
          2.391,
          0.019,
          () => at(0, 0, 0, 1.899, 0, () => spark(gold, 0)),
          (p, t) => {
            p.rotation.y = 0.62 * sin(t * 0.924);
            p.position.y = 0.118 * sin(t * 1.662);
          },
        );
        at(0, 4.797, 0, 1.191, 0, crown);
        break;
    }
  }

  // One collectible-style ornament per shore, repeated at the two landing spots.
  function ornament() {
    switch (index) {
      case 0: // brass anchor
        ring(gold, 0, 1.451, 0, 0.194, 0.372, 0);
        cyl(blue, 0, 0.754, 0, 0.098, 1.138);
        line(blue, -0.468, 1.048, 0, 0.468, 1.048, 0, 0.094, true);
        ring(blue, 0, 0.876, 0, 0.658, 0.164, PI, PI);
        for (const i of sides) add(crystal, blue, i * 0.652, 0.794, 0, 0.235, 0.296, 0.162);
        break;
      case 1: // shell with a pearl
        ball(cream, 0, 0.18, 0, 0.781, 0.185, 0.632);
        at(0, 0.19, -0.34, 1.368, 0, () => shell(pink));
        ball(white, 0, 0.616, 0.092, 0.354);
        break;
      case 2: // deck cannon
        for (const i of sides) cyl(wood, i * 0.449, 0.477, 0.098, 0.468, 0.192, 1, 10, PI / 2);
        cyl(coal, 0, 0.771, 0, 0.363, 1.663, 1.16, 12, 0, 1.196);
        cyl(gold, 0, 1.024, 0.647, 0.478, 0.231, 1, 12, 0, 1.196);
        cyl(navy, 0, 1.084, 0.791, 0.317, 0.093, 1, 12, 0, 1.196);
        break;
      case 3: // pineapple
        ball(gold, 0, 0.634, 0, 0.548, 0.682, 0.546);
        for (let j = -1; j < 2; j++)
          for (let k = 0; k < 2; k++)
            add(crystal, plank, 0.25 * j, 0.503 + k * 0.296, 0.535 - 0.074 * j * j, 0.092, 0.139, 0.084);
        for (let j = -1; j < 2; j++) ball(green, j * 0.194, 1.419, 0, 0.148, 0.379, 0.129, -j * 0.685);
        break;
      case 4: // ship wheel
        ring(wood, 0, 0.854, 0, 0.539, 0.25, 0);
        around(8, (x, y) => {
          line(plank, 0, 0.854, 0, x * 0.761, 0.854 + y * 0.761, 0, 0.077);
          ball(wood, x * 0.807, 0.854 + y * 0.807, 0, 0.093);
        });
        ball(gold, 0, 0.854, 0.05, 0.184);
        break;
      case 5: // woodland snail
        ball(cream, 0, 0.214, 0, 0.731, 0.226, 0.312);
        ball(plank, -0.14, 0.691, 0, 0.572, 0.563, 0.446);
        ring(wood, -0.14, 0.691, 0.381, 0.276, 0.187, 0);
        ball(leaf, 0.516, 0.582, 0, 0.237, 0.443, 0.263, -0.33);
        for (const i of sides) {
          line(leaf, 0.566, 0.754, 0, 0.671 + i * 0.163, 1.192, 0, 0.063);
          ball(navy, 0.671 + i * 0.163, 1.192, 0.026, 0.083);
        }
        break;
      case 6: // sunflower
        cyl(green, 0, 0.684, 0, 0.068, 1.298);
        for (const i of sides) ball(leaf, i * 0.233, 0.451, 0, 0.133, 0.362, 0.141, -i * 0.951);
        around(9, (x, y, j, q) => ball(gold, x * 0.446, 1.264 + y * 0.446, 0, 0.149, 0.239, 0.146, -q));
        ball(wood, 0, 1.264, 0.076, 0.343, 0.343, 0.182);
        break;
      case 7: // dragonfly
        ball(green, 0, 0.132, 0, 0.771, 0.102, 0.694);
        ball(teal, 0, 0.431, 0, 0.114, 0.121, 0.776);
        ball(mint, 0, 0.491, 0.557, 0.24);
        for (const i of sides)
          for (const j of sides)
            ball(j > 0 ? ice : white, i * 0.395, 0.485, j * 0.165, 0.424, 0.089, 0.187, 0, 0, -i * j * 0.317);
        break;
      case 8: // acorn
        ball(plank, 0, 0.575, 0, 0.478, 0.591, 0.477);
        ball(wood, 0, 0.974, 0, 0.555, 0.293, 0.55);
        cyl(bark, 0, 1.237, 0, 0.079, 0.361, 1, 9, -0.578);
        ball(leaf, 0.259, 1.332, 0, 0.137, 0.246, 0.122, -1.075);
        break;
      case 9: // temple bell
        cyl(gold, 0, 0.788, 0, 0.557, 1.004, 0.564);
        ring(plank, 0, 0.331, 0, 0.551, 0.166);
        ring(gold, 0, 1.399, 0, 0.168, 0.372, 0);
        ball(wood, 0, 0.227, 0, 0.157);
        break;
      case 10: // stone sphinx
        ball(0xe4ac55, 0, 0.413, -0.076, 0.638, 0.41, 0.611);
        ball(gold, 0, 1.007, 0.089, 0.547, 0.462, 0.354);
        ball(cream, 0, 0.941, 0.26, 0.372, 0.381, 0.281);
        for (const i of sides) {
          cube(cream, i * 0.277, 0.219, 0.42, 0.369, 0.33, 0.812);
          ball(teal, i * 0.149, 1.025, 0.521, 0.067);
        }
        add(crystal, teal, 0, 1.308, 0.401, 0.102, 0.175, 0.107);
        break;
      case 11: // agave
        around(7, (x, z, j, q) =>
          ball(j % 2 ? green : mint, x * 0.42, 0.529, z * 0.42, 0.15, 0.703, 0.182, 0, 0.932, q),
        );
        ball(leaf, 0, 0.596, 0, 0.27, 0.613, 0.269);
        ball(red, 0, 1.128, 0, 0.192);
        break;
      case 12: // spice sack
        ball(plank, 0, 0.549, 0, 0.624, 0.592, 0.621);
        cyl(cream, 0, 0.938, 0, 0.438, 0.266, 1.379);
        ring(wood, 0, 0.828, 0, 0.553, 0.092);
        ball(red, 0, 1.081, 0, 0.513, 0.245, 0.492);
        break;
      case 13: // hourglass
        for (const i of sides) {
          cyl(wood, 0, 0.852 + i * 0.724, 0, 0.607, 0.173);
          cyl(ice, 0, 0.852 + i * 0.337, 0, 0.43, 0.619, 0.165, 13, 0, i === 1 ? PI : 0);
          cyl(gold, 0.513 * i, 0.863, 0, 0.065, 1.412);
        }
        cyl(gold, 0, 0.301, 0, 0.448, 0.236, 0.723);
        break;
      case 14: // macarons
        for (let j = 0; j < 3; j++) {
          cyl(white, 0, 0.242 + 0.455 * j, 0, 0.538, 0.124);
          for (const d of sides)
            ball([pink, mint, gold][j], 0, 0.242 + 0.455 * j + 0.129 * d, 0, 0.603, 0.125, 0.584);
        }
        break;
      case 15: // sled
        for (const i of sides) {
          cube(wood, i * 0.355, 0.229, 0, 0.134, 0.198, 1.441);
          ball(plank, i * 0.355, 0.351, 0.741, 0.089, 0.32, 0.136, 0, 0.681);
        }
        for (let j = -1; j < 2; j++) cube(red, 0, 0.471, j * 0.342, 1.126, 0.183, 0.261);
        break;
      case 16: // baby penguin
        ball(navy, 0, 0.74, 0, 0.573, 0.769, 0.53);
        ball(cream, 0, 0.556, 0.287, 0.479, 0.503, 0.309);
        for (const i of sides) {
          ball(navy, i * 0.536, 0.61, 0, 0.151, 0.412, 0.18, i * 0.366);
          ball(gold, i * 0.246, 0.108, 0.3, 0.206, 0.104, 0.249);
          ball(white, i * 0.201, 1.086, 0.441, 0.152);
          ball(navy, i * 0.201, 1.089, 0.564, 0.077);
        }
        ball(gold, 0, 0.935, 0.516, 0.191, 0.089, 0.201);
        break;
      case 17: // snow globe
        cyl(wood, 0, 0.171, 0, 0.636, 0.271);
        ball(ice, 0, 0.816, 0, 0.688);
        ball(white, -0.276, 1.156, 0.472, 0.167, 0.103, 0.085, 0.631);
        at(0, 0.646, 0.656, 0.345, 0, () => spark(white));
        break;
      case 18: // frozen shield
        cyl(blue, 0, 0.807, 0, 0.755, 0.268, 1, 10, 0, 1.57);
        ring(cream, 0, 0.807, 0.142, 0.676, 0.097, 0);
        add(crystal, ice, 0, 0.807, 0.179, 0.304, 0.491, 0.143);
        break;
      case 19: // wrapped present
        cube(red, 0, 0.528, 0, 1.076, 1.041, 1.061);
        cube(gold, 0, 0.54, 0, 0.174, 1.121, 1.112);
        cube(gold, 0, 0.54, 0, 1.121, 1.121, 0.174);
        for (const i of sides) ring(cream, 0.189 * i, 1.221, 0, 0.18, 0.366, 0);
        break;
      case 20: // ember symbols
        for (let j = -1; j < 2; j++) cyl(coal, j * 0.445, 0.53, 0, 0.292, j === 0 ? 1.813 : 1.232, 1, 6);
        ring(red, 0, 0.789, 0.291, 0.228, 0.253, 0);
        add(crystal, gold, 0, 0.789, 0.291, 0.097, 0.141, 0.082);
        break;
      case 21: // pickaxe
        stones(steel);
        line(wood, -0.32, 0.087, 0, 0.237, 1.782, 0, 0.114, true);
        for (const i of sides) line(steel, 0.202, 1.518, 0, 0.204 + i * 0.774, 1.4 - i * 0.202, 0, 0.145, true);
        break;
      case 22: // crossed bones
        for (const i of sides) {
          line(cream, -0.616, 0.744 + i * 0.389, 0, 0.616, 0.744 - i * 0.389, 0, 0.118);
          for (const d of sides)
            for (const j of sides) ball(cream, d * 0.616, 0.744 - d * i * 0.389 + j * 0.114, 0, 0.153);
        }
        break;
      case 23: // pressure gauge
        cyl(steel, 0, 0.294, 0, 0.19, 0.672);
        cyl(cream, 0, 1, 0, 0.539, 0.314, 1, 14, 0, PI / 2);
        ring(gold, 0, 1, 0.118, 0.551, 0.135, 0);
        line(red, 0, 1, 0.163, 0.284, 1.264, 0.163, 0.048);
        ball(coal, 0, 1, 0.163, 0.09);
        break;
      case 24: // molten meteorite
        add(crystal, coal, 0, 0.626, 0, 0.824, 0.865, 0.788, -0.122, 0, 0.475);
        for (let j = -1; j < 2; j++)
          add(crystal, red, 0.305 * j, 0.65, 0.483, 0.158, 0.687 - 0.222 * Math.abs(j), 0.146, 0.2);
        break;
      case 25: // cloud balloon
        cube(plank, 0, 0.187, 0, 0.441, 0.344, 0.432);
        for (const i of sides) line(wood, 0.195 * i, 0.216, 0, 0.289 * i, 0.921, 0, 0.039);
        ball(pink, 0, 1.316, 0, 0.58, 0.683, 0.576);
        ball(white, 0, 1.335, 0, 0.264, 0.681, 0.584);
        break;
      case 26: // little rocket
        ball(white, 0, 0.824, 0, 0.372, 0.871, 0.412);
        for (const i of sides) ball(red, i * 0.391, 0.467, 0, 0.154, 0.431, 0.194, i * 0.457);
        cyl(red, 0, 1.493, 0, 0.354, 0.659, 0.063);
        windowPane(0, 0.921, 0.412, 0.195);
        break;
      case 27: // solar halo
        ball(gold, 0, 0.869, 0, 0.513, 0.511, 0.288);
        around(8, (x, y, j, t) => add(crystal, plank, x * 0.658, 0.869 + y * 0.658, 0, 0.164, 0.253, 0.12, -t));
        break;
      case 28: // magic geode
        ball(violet, 0, 0.659, 0, 0.785, 0.695, 0.532);
        ball(coal, 0, 0.641, 0.269, 0.586, 0.57, 0.368);
        at(0, 0.179, 0.543, 0.593, 0, () => gem(mint));
        break;
      case 29: // wishing well
        cyl(violet, 0, 0.346, 0, 0.733, 0.682);
        cyl(ice, 0, 0.696, 0, 0.694, 0.056);
        ring(gold, 0, 0.728, 0, 0.709, 0.086);
        at(0, 0.806, 0, 0.603, 0, () => spark(cream));
        break;
    }
  }

  // The five slots are a canopy, two mid-height silhouettes, shoreline detail
  // and a companion object bobbing offshore. Each site is hand-composed.
  const recipes = [
    [palm, barrel, lifesaver, () => shell(pink), () => buoy(red)],
    [() => palm(mint), () => coral(red), fruitBox, mooring, () => buoy(blue)],
    [() => palm(0x43b07a), barrel, chest, fossil, barrel],
    [() => palm(leaf, 2.65, true), fruitBox, () => coral(gold), () => shell(cream), lifesaver],
    [() => palm(green, 3.1), mooring, () => sign(blue), barrel, () => buoy(red)],
    [() => broadleaf(green), () => shroom(red), () => shroom(gold), () => daisies(white), lotus],
    [() => broadleaf(leaf, true), hive, honey, () => daisies(gold), () => puff(cream, 0.4)],
    [() => broadleaf(mint), reeds, lotus, () => tuft(green, true), lotus],
    [() => broadleaf(0xef693c), pumpkin, logStack, () => shroom(wood), logStack],
    [bamboo, () => lantern(red), () => pine(green, false), () => tuft(leaf), () => lantern(cream)],
    [() => palm(teal), () => column(0xeeb468, 1.636), () => pot(blue), () => stones(plank), () => gem(gold)],
    [() => mesa(0xbb6239), () => cactus(), fossil, () => stones(wood), () => stones(cream)],
    [() => palm(leaf), () => pot(teal), fruitBox, () => lantern(pink), barrel],
    [() => column(cream, 2.48), () => gem(gold), () => column(0xe4b474, 1.117), () => stones(plank), () => gem(mint)],
    [() => lollipop(mint), () => lollipop(pink), () => puff(white, 0.426), () => shell(red), () => puff(pink, 0.272)],
    [() => pine(teal), snowman, logStack, () => stones(white), iceberg],
    [() => gem(ice), iceberg, () => sign(blue), () => stones(white), iceberg],
    [() => pine(blue), () => gem(mint), () => lantern(gold), iceberg, () => gem(ice)],
    [() => pine(navy), () => gem(ice), () => column(ice, 1.871), () => stones(ice), iceberg],
    [() => pine(mint), candy, () => lollipop(red), () => shell(pink), () => puff(white, 0.377)],
    [() => mesa(coal), brazier, () => column(steel, 1.413), flame, flame],
    [() => gem(red), () => lantern(gold), barrel, () => stones(coal), () => gem(red)],
    [() => mesa(steel), fossil, flame, () => stones(cream), fossil],
    [pipe, () => gear(gold), barrel, () => gear(plank), () => buoy(gold)],
    [() => mesa(coal), () => gem(red), flame, () => stones(steel), flame],
    [
      () => puff(white, 1.609),
      () => spark(gold),
      () => puff(cream, 0.517),
      () => shell(pink),
      () => puff(white, 0.4),
    ],
    [() => planet(pink), () => gem(ice), () => planet(mint), () => puff(white, 0.41), () => planet(gold)],
    [
      () => column(cream, 2.756),
      () => crescent(gold),
      () => spark(cream),
      () => stones(pink),
      () => puff(white, 0.23),
    ],
    [() => gem(violet), () => gem(mint), () => spark(gold), () => stones(ice), () => gem(pink)],
    [() => column(violet, 2.787), crown, () => spark(gold), () => puff(white, 0.343), () => crescent(cream)],
  ];
  const [canopy, mid, special, small, drift] = recipes[index];

  const shore = [0xd9a15f, 0x75ba4b, 0xd78854, 0x96cbdf, 0x534565, 0xac82cf][region],
    grass = [0x42b972, 0x69b440, 0xe59641, 0xbdeafb, 0xaa5558, 0xeeacd9][region];
  // Bake in sectors to keep far-side props outside a moving camera's draw list.
  const sectors = battle ? 20 : 8;
  for (let part = 0; part < sectors; part++) {
    for (let j = 0; j < 8; j++) {
      const n = part * 8 + j;
      const t = (tau * n) / (sectors * 8),
        x = sin(t),
        z = cos(t),
        rear = Math.abs(n - sectors * 4) / (sectors / 8);
      const d = 10.815 + rand() * 0.352,
        r = 0.803 + rand() * 0.41;
      const h = 0.817 + rand() * 0.233;
      const lip = tint(shore, floor, rand() * 0.362);
      ball(lip, d * x, -0.736, d * z, r, h, 0.81 * r, 0, 0, t);
      ball(tint(rock, lip, 0.26), 11.277 * x, -0.874, 11.277 * z, 0.84, 0.542, 0.592, 0, 0, t + 0.245);
      if (j % 2 === 0) {
        const a = t + 0.025;
        add(dot, tint(light, rock, 0.33), 11.96 * sin(a), -0.93, 11.96 * cos(a), 0.286, 0.302, 0.263, 0.233);
      }
      if (rear < 3) continue;
      const size = 0.69 + rand() * 0.383;
      const f = t + 0.029 * rand();
      const sx = sin(f),
        sz = cos(f);
      // Never obstruct the playable rim in the foreground.
      const tall = rear < 15 && n % 4 === 0;
      const medium = n % 2 === 0 && rear < 23;
      const plant =
        rear === 18
          ? ornament
          : tall
            ? canopy
            : medium
              ? n % 4 === 2
                ? mid
                : special
              : n % 3 === 0
                ? small
                : undefined;
      const scale =
        rear === 18 ? 0.94 : tall ? size * (rear < 9 ? 1.129 : 0.883) : size * (rear > 22 ? 0.453 : 0.818);
      const tx = sx * 10.763,
        tz = sz * 10.763;

      if (plant) {
        at(tx, 0.026, tz, scale, (rand() - 0.5) * 0.59, plant);
      } else {
        at(tx, 0.037, tz, size * 0.672, f, () => (region < 3 ? tuft(grass, n % 5 === 0) : stones(grass)));
      }
      if (n % 2 === 0) {
        const a = t - 0.045;
        const c = n % 4 ? tint(grass, light, 0.188) : grass;
        add(dot, c, 10.383 * sin(a), 0.136, 10.383 * cos(a), 0.361, 0.216, 0.239, 0, 0, a);
        ball(light, 10.35 * sin(a), 0.362, 10.35 * cos(a), 0.116, 0.093, 0.085);
      }
    }
    flush();
  }

  at(0, 0, -11.265, 1, 0, () => {
    ball(rock, 0, -0.859, 0, 3.256, 1.02, 1.901);
    ball(tint(floor, shore, 0.28), 0, -0.32, 0, 3.177, 0.629, 1.646);
    at(0, 0.29, -0.157, 1, 0.077, mainProp);
  });
  flush();

  // Tiny, unplayable offshore islets carry the horizon in low-angle views.
  around(
    9,
    (x, z, j, q) => {
      if (j === 0 || j === 8) return;
      const d = 16.426 + rand() * 6.18;
      at(x * d, -1.08, z * d, 0.763 + rand() * 0.897, q, () => {
        ball(rock, 0, 0.067, 0, 1.544, 0.619, 1.292);
        ball(tint(floor, shore, 0.232), 0, 0.359, 0, 1.275, 0.387, 1.03);
        at(0, 0.646, 0, 0.83, 0, j % 3 === 0 ? canopy : mid);
        at(0.865, 0.357, 0.166, 0.47, 0, () => stones(rock));
        ring(light, 0, 0.112, 0, 1.638, 0.023);
      });
    },
    0.13,
  );
  flush();
  around(
    5,
    (x, z, j, q) => {
      if (j === 0) return;
      const d = 13.411 + rand() * 1.446;
      mobile(
        x * d,
        -0.958,
        z * d,
        () => at(0, 0, 0, 0.659 + 0.317 * rand(), q * 0.13, drift),
        (p, t) => {
          p.position.y = 0.078 * sin(t * 1.673 + q * 2);
          p.position.x = 0.191 * sin(t * 0.782 + q);
          p.rotation.z = 0.127 * sin(t * 1.381 + q);
        },
      );
    },
    0.389,
  );
  // Drifting glints stay near the edge to keep gameplay readable.
  mobile(
    0,
    0,
    0,
    () => {
      around(34, (x, z, j) => {
        const r = 10.53 + rand() * 2.661;
        const y = 0.936 + rand() * 2.94;
        add(crystal, j % 3 ? light : white, x * r * extent, y, z * r * extent, 0.052, 0.102, 0.052);
      });
    },
    (p, t) => {
      p.rotation.y = t * 0.037;
      p.position.y = 0.268 * sin(t * 1.383);
    },
  );
  bakeShadows(root, mat, extent);
  root.userData.arenaScale = extent;
  root.userData.qualityDetail=q=>{terrainDetail.value=q;water.material.uniforms.detail.value=q;};
  root.userData.animate = (t) => {
    water.material.uniforms.t.value = t;
    for (const step of moving) step(t);
  };
  root.userData.animate(0);
  return root;
}
