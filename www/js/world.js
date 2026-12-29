import * as T from '../lib/three.module.js';
import { cutter, launcher, ordnance } from './gear.js';
import { makeHero, group, ball, bake } from './hero.js';
import { islands, makeIsland } from './islands.js';
import { makeEnemy } from './creatures.js';
import { weapons } from './combat.js';
import { CAMERA_WIDTH, MAX_ENEMIES, MAX_SHOTS, MAX_DROPS } from './arena.js';

const tau = Math.PI * 2,
  sin = Math.sin,
  cos = Math.cos,
  lerp = T.MathUtils.lerp;
const point = new T.Vector3(),
  dummy = new T.Object3D();
const plane = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
function batch(root, geom, mat, count) {
  const obj = new T.InstancedMesh(geom, mat, count);
  obj.frustumCulled = false;
  obj.count = 0;
  obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(obj);
  return (x, y, z, w, d, h, color, yaw = 0, tilt = 0) => {
    if (x === undefined) {
      obj.count = 0;
      obj.instanceMatrix.needsUpdate = true;
      if (obj.instanceColor) obj.instanceColor.needsUpdate = true;
      return;
    }
    if (obj.count >= count) return;
    dummy.position.set(x, y, z);
    dummy.rotation.set(tilt, yaw, 0);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    obj.setMatrixAt(obj.count, dummy.matrix);
    if (color) obj.setColorAt(obj.count, new T.Color(color));
    obj.count++;
  };
}
function softShadow() {
  const data = new Uint8Array(64 * 64 * 4);
  for (let i = 0; i < 4096; i++)
    data.set(
      [
        255,
        255,
        255,
        Math.round(255 * Math.max(0, 1 - (((i % 64) - 31.5) ** 2 + (Math.floor(i / 64) - 31.5) ** 2) / 1024) ** 1.38),
      ],
      i * 4,
    );
  const tex = new T.DataTexture(data, 64, 64);
  tex.needsUpdate = true;
  tex.magFilter = T.LinearFilter;
  return tex;
}
const basic = (color, opacity = 1) =>
  new T.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
const flatRing = new T.RingGeometry(0.878, 1, 48).rotateX(-Math.PI / 2),
  circle = new T.CircleGeometry(1, 48).rotateX(-Math.PI / 2);
const colors = {
  fire: 0xff570a,
  ice: 0x24dfff,
  cannon: 0x22355a,
  harpoon: 0xffd72d,
  bubble: 0x20eaff,
  bomb: 0x342856,
  fish: 0xff9121,
  boomerang: 0xffb61b,
  anchor: 0x4866ed, scatter:0xf6ce76, rapid:0xf1ed89, thunder:0xffdf38, inferno:0xff7025,
  firebrand: 0xff5722, frostbite: 0x8eeaff, stormshot: 0xffe653, venom: 0x78da33,
};
export class World {
  async init() {
    const scene = (this.scene = new T.Scene());
    this.r = new T.WebGLRenderer({
      canvas: document.querySelector('canvas'),
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.cam = new T.OrthographicCamera(-10, 10, 10, -10, 0.1, 140);
    this.homeCam = new T.PerspectiveCamera(39, 1, 0.1, 110);
    const key = new T.DirectionalLight(0xffedd6, 1.85),
      rim = new T.DirectionalLight(0xfff6d2, 0.82);
    key.position.set(-5, 8, 4);
    rim.position.set(3, 4, -5);
    scene.add(key, rim, new T.HemisphereLight(0xfffaff, 0xffcfbc, 1.25));
    this.hero = await makeHero();
    scene.add(this.hero);
    this.ship = cutter();
    scene.add(this.ship);
    this.play = group(scene);
    this.skillAura=new T.Mesh(new T.SphereGeometry(1,28,20),new T.MeshPhysicalMaterial({
      color:0x54cbff,roughness:.13,metalness:0,transparent:true,opacity:.20,depthWrite:false,side:T.DoubleSide
    }));
    this.skillAura.visible=false;this.skillAura.renderOrder=5;this.play.add(this.skillAura);
    this.ghosted=false;
    this.ordnance = ordnance(this.play);
    this.guns = this.hero.userData.grips.map(grip =>
      Array.from({ length: weapons.length }, (_, i) => {
        const gun=launcher(i);
        gun.visible=false;
        grip.add(gun);
        return gun;
      })
    );
    this.clouds = group(scene);
    for (let i = 0; i < 16; i++) {
      let g = group(this.clouds, ((i % 8) - 3.5) * 7, 2.9 + (i % 5) * 1.48, -22 - (i % 4) * 4);
      for (let k = 0; k < 5; k++) ball(g, 0xfffcf2, k * 1.2, Math.sin(k * 1.1), 0, 1.98, 1.39, 0.87);
    }
    bake(this.clouds);
    this.actors = new Map();
    this.pool = new Map();
    this.actorBatches = new Map();
    this.mode = 'home';
    this.clock = 0;
    this.shadow = batch(
      scene,
      plane,
      new T.MeshBasicMaterial({
        map: softShadow(),
        color: 0x532139,
        transparent: true,
        opacity: 0.39,
        depthWrite: false,
      }),
      MAX_ENEMIES + MAX_DROPS + 64,
    );
    this.disc = batch(this.play, circle, basic(0xffffff, 0.32), 240);
    this.stripe = batch(this.play, plane, basic(0xffffff, 0.47), 140);
    this.ring = batch(this.play, flatRing, basic(0xffffff, 0.88), 600);
    this.sphere = batch(
      this.play,
      new T.SphereGeometry(1, 10, 8),
      new T.MeshStandardMaterial({ roughness: 0.31 }),
      MAX_SHOTS + 280,
    );
    this.bits = batch(this.play, new T.OctahedronGeometry(1), new T.MeshStandardMaterial({ roughness: 0.41 }), 380);
    this.spark = batch(this.play, new T.SphereGeometry(1, 7, 5), new T.MeshBasicMaterial(), 1500);
    this.puffs = [];
    this.wakes = [];
    this.arcs = [];
    this.texts = [];
    this.fxNode = document.querySelector('#numbers');
    this.time = 0;
    this.islandIndex = -1;
    this.resize(1.65);
  }
  resize(density) {
    this.aspect = innerWidth / innerHeight;
    this.r.setPixelRatio(
      Math.min(devicePixelRatio, density || this.density, Math.sqrt(2900000 / (innerWidth * innerHeight))),
    );
    this.density = density || this.density;
    this.r.setSize(innerWidth, innerHeight, false);
  }
  site(i, variation = 0, battle = false) {
    if (this.islandIndex === i && this.variation === variation && this.largeArena === battle) return;
    this.largeArena = battle;
    this.variation = variation;
    if (this.land) {
      this.scene.remove(this.land);
      const mats = new Set();
      this.land.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) mats.add(o.material);
      });
      mats.forEach((m) => m.dispose());
    }
    this.land = makeIsland(i, variation, battle);
    this.islandIndex = i;
    this.scene.add(this.land);
    let hue = new T.Color(islands[i].sky);
    this.fog = new T.Fog(hue, 14, 44);
    document.body.style.background =
      'linear-gradient(#' +
      hue.clone().multiplyScalar(0.77).getHexString() +
      ',#' +
      hue.getHexString() +
      ' 31%,#' +
      new T.Color(islands[i].sea).getHexString() +
      ')';
    this.arrive = 0.7;
  }
  show(mode, i, id, variation) {
    this.site(i, variation, mode === 'play');
    this.mode = mode;
    if(this.ghosted){this.ghosted=false;this.hero.traverse(o=>{if(o.isMesh)for(const m of(Array.isArray(o.material)?o.material:[o.material]))if(m.userData.heroOpacity){[m.transparent,m.opacity,m.depthWrite]=m.userData.heroOpacity;delete m.userData.heroOpacity;m.needsUpdate=true;}});}
    if(this.skillAura)this.skillAura.visible=false;
    this.previewWeapon=null;
    this.arrive = 0.55;
    this.ship.visible = mode === 'map';
    this.guns.forEach((hand, side) => hand.forEach((g, i) => g.visible = mode === 'play' && side === 1 && id === i));
    this.play.visible = mode === 'play';
    this.hero.visible = mode !== 'mob';
    this.clouds.visible = mode === 'home';
    this.scene.fog = mode === 'home' ? this.fog : null;
    if (this.specimen) {
      this.scene.remove(this.specimen);
      this.specimen = null;
    }
    if (mode === 'mob') {
      this.specimen = makeEnemy(id);
      this.scene.add(this.specimen);
      this.turn = 0;
    }
    this.clearBattle();
    this.tick(0.001);
  }
  clearBattle() {
    for (let m of this.actors.values()) this.play.remove(m);
    this.actors.clear();
    this.pool.clear();
    for (const b of this.actorBatches.values()) { this.play.remove(b); b.dispose(); }
    this.actorBatches.clear();
    this.puffs = [];
    this.wakes = [];
    this.arcs = [];
    this.fxNode.replaceChildren();
    this.texts = [];
    this.kick = 0;
    for (let f of [this.sphere, this.bits, this.ring, this.disc, this.stripe, this.spark]) f();
  }
  project(x, y, z) {
    point.set(x, y, z).project(this.camera);
    return [(point.x + 1) * innerWidth * 0.5, (1 - point.y) * innerHeight * 0.5];
  }
  effect(type, x, z, v) {
    if(type==='activeSkill'){
      const tint={dash:0xffe06b,roll:0xcddaea,spinach:0x75ff49,sprint:0xffd347,stealth:0xb6d7ed,shield:0x53c9ff,invincible:0xffdd60,rage:0xff633c,wave:0x44c5ff,whirl:0x93bcdf,heal:0x72fa9e,freeze:0x90e9ff,lightning:0xffe45b,firetrail:0xff7025,poison:0x88e63c,decoy:0xaab8f8,mine:0xffb145,boulder:0xd1b08c,magnet:0x60e6d4,time:0xb489ff};
      const col=tint[v.id]||0xffdd75;
      if(this.wakes.length<110)this.wakes.push({x,z,c:col,t:0,r:2.2});
      for(let i=0;i<8&&this.puffs.length<230;i++){const a=i*Math.PI/4;this.puffs.push({x,z,dx:Math.cos(a)*1.5,dz:Math.sin(a)*1.5,t:0,life:.35,c:col});}
      return;
    }
    if(type==='enemyShoot'){
      for(let i=0;i<6&&this.puffs.length<230;i++){
        const a=i*Math.PI/3;
        this.puffs.push({x,z,y:v.y,dx:Math.cos(a)*.7,dz:Math.sin(a)*.7,t:0,life:.23,c:v.spit?0xf0ff55:0xff7941});
      }
      return;
    }
    if (type === 'chain') { if (this.arcs.length < 80) this.arcs.push({x,z,toX:v.x,toZ:v.z,t:0}); return; }
    const c =
      type === 'electric' ? 0xffe14c : type === 'vortex' ? 0x996bff : type === 'splash' ? 0xff6b31 : type === 'slow'
        ? 0x45dfff
        : type === 'skill' || type === 'heal'
          ? 0x68f748
          : type === 'hurt'
            ? 0xff3037
            : 0xffbc16;
    if (['kill', 'boom', 'crit', 'hurt', 'skill', 'slow', 'hit','electric','vortex','splash'].includes(type)) {
      const n = type === 'hit' ? 3 : type === 'skill' ? 30 : type === 'kill' ? 12 : 7;
      for (let i = 0; i < n && this.puffs.length < 230; i++) {
        let a = Math.random() * tau,
          v = 0.4 + Math.random() * 2;
        this.puffs.push({
          x,
          z,
          dx: sin(a) * v,
          dz: cos(a) * v,
          t: 0,
          life: 0.22 + Math.random() * 0.28,
          c: i % 3 ? c : 0xfffbe3,
        });
      }
      if (['boom','slow','skill','electric','vortex','splash'].includes(type) && this.wakes.length < 110)
        this.wakes.push({ x, z, c, t: 0, r: type === 'skill' ? 4.3 : v });
      if (type === 'hurt') this.kick = 0.135;
    }
    if (['hit', 'crit', 'hurt', 'heal'].includes(type) && this.texts.length < 16) {
      const e = document.createElement('b');
      e.className = type;
      e.textContent = (type === 'heal' ? '+' : '') + Math.round(v);
      this.fxNode.append(e);
      this.texts.push({ x: x + Math.random() * 0.46 - 0.23, z, t: 0, e });
    }
  }
  battle(run, dt) {
    const { player: p, enemies, shots, drops, warnings } = run,
      t = this.time;
    for (let f of [this.sphere, this.bits, this.ring, this.disc, this.stripe, this.spark]) f();
    const h = this.hero;
    this.ordnance.reset();
    const a=run.active,shield=a.buff('shield'),invincible=a.buff('invincible');
    this.skillAura.visible=!!(shield||invincible);
    if(this.skillAura.visible){this.skillAura.position.set(p.x,.92,p.z);this.skillAura.scale.setScalar(1.12+.04*sin(t*5));this.skillAura.material.color.setHex(invincible?0xffd15c:0x55dfff);}
    if(this.ghosted!==a.invisible()){
      this.ghosted=a.invisible();
      h.traverse(o=>{if(!o.isMesh)return;for(const m of (Array.isArray(o.material)?o.material:[o.material])){
        if(this.ghosted){if(!m.userData.heroOpacity)m.userData.heroOpacity=[m.transparent,m.opacity,m.depthWrite];m.transparent=true;m.opacity=.24;m.depthWrite=false;}
        else if(m.userData.heroOpacity){[m.transparent,m.opacity,m.depthWrite]=m.userData.heroOpacity;delete m.userData.heroOpacity;}m.needsUpdate=true;
      }});
    }
    if(a.buff('rage'))this.ring(p.x,.064,p.z,1.00,1.00,1,0xff702d);
    if(a.buff('sprint'))this.ring(p.x,.075,p.z,.85,.85,1,0xffce48);
    if(a.buff('time'))this.ring(p.x,.07,p.z,2.6,2.6,1,0xa995ff);
    if(a.buff('whirl')){
      for(let i=0;i<3;i++){const v=t*7+i*Math.PI*2/3;this.bits(p.x+Math.sin(v)*1.7,.36,p.z+Math.cos(v)*1.7,.20,.18,.28,0xafc3de,v);}
    }
    if(a.decoy){
      this.disc(a.decoy.x,.04,a.decoy.z,.7,.7,1,0x83d9e8);
      this.sphere(a.decoy.x,.6,a.decoy.z,.29,.57,.29,0x74c4d5);this.sphere(a.decoy.x,1.20,a.decoy.z,.29,.29,.29,0xbbecf2);
      this.sphere(a.decoy.x,1.45,a.decoy.z,.35,.095,.29,0xf5f4df);this.ring(a.decoy.x,.06,a.decoy.z,.74,.74,1,0x89e8ff);
    }
    for(const q of a.zones){
      const col=q.kind==='poison'?0x7cde36:q.kind==='mine'?0xf0be52:0xff7038;
      this.disc(q.x,.035,q.z,q.r,q.r,1,col);this.ring(q.x,.06,q.z,q.r,q.r,1,col);
      if(q.kind==='mine'){this.sphere(q.x,.19,q.z,.25,.17,.25,0x394552);this.bits(q.x,.32,q.z,.07,.10,.07,0xffcd4a);}
      else for(let i=0;i<3;i++){const v=t*2+i*2.094;this.spark(q.x+Math.sin(v)*q.r*.57,.18+.20*Math.abs(Math.sin(t*4+i)),q.z+Math.cos(v)*q.r*.57,.11,.15,.11,col);}
    }
    this.guns.forEach((hand, i) => hand.forEach((g,j) => {
      g.visible = j===run.weapon && (i===1 || !!run.ranks.dual);
      g.scale.setScalar(1 + 0.10*run.ranks.evolve);
      g.userData.evolution.forEach((a,k) => a.visible=run.ranks.evolve>k);
      const chosen=['firebrand','frostbite','stormshot','venom'].filter(k=>run.ranks[k]);
      const energy=g.userData.energy;
      energy.visible=chosen.length>0;
      if(chosen.length)energy.material.color.setHex(colors[chosen[Math.floor(t*4)%chosen.length]]);

    }));
    h.position.set(p.x, 0.012, p.z);
    h.scale.setScalar((p.power ? 0.66 : 0.56) * (p.flash ? 0.93 : 1));
    const aim=a.motion?.yaw??p.yaw;h.rotation.y += Math.atan2(sin(aim - h.rotation.y), cos(aim - h.rotation.y)) * Math.min(1, 21 * dt);
    h.userData.pose(t, dt, p.moving, p.firing, !!p.power, false, true, !!run.ranks.dual, p.firingLeft, p.firingRight,a.motion?.roll?Math.PI*2*Math.max(0,Math.min(1,1-a.motion.remaining/a.motion.distance)):0);
    // Each flashed weapon uses its real rig muzzle, not the character origin.
    h.updateMatrixWorld(true);
    this.guns.forEach((hand, i) => {
      const fire=i===0?p.firingLeft:p.firingRight;
      if (fire <= 0.075 || !hand[run.weapon].visible) return;
      const q = hand[run.weapon].userData.muzzle.getWorldPosition(new T.Vector3());
      const r=0.13+0.08*fire/0.16, color=run.ranks.firebrand?0xff6e24:run.ranks.frostbite?0x80eaff:run.ranks.venom?0xa3ed36:0xffdf69;
      this.spark(q.x,q.y,q.z,r,r,r,color);
      this.bits(q.x,q.y,q.z,r*0.75,r*2.2,r*0.6,0xfff6be,p.yaw);
    });
    this.shadow(p.x, 0.032, p.z, 1.86, 1.34, 1);
    this.ring(p.x, 0.046, p.z, 0.713, 0.713, 1, p.power ? 0x91ff39 : p.invul ? 0xffffff : 0x09bd96);
    if (p.guard || p.power) this.ring(p.x, 0.18, p.z, 0.93, 0.93, 1, p.guard ? 0x7eedff : 0xbdff39);
    // All enemy parts sharing a sculpt/geometry are GPU-instanced. Each figure
    // still has its own animated pose; only the draw calls are consolidated.
    for (const b of this.actorBatches.values()) b.count=0;
    const live=new Set(enemies);
    const visible=e => Math.abs(e.x-p.x)<this.viewWidth/2+4 && Math.abs(e.z-p.z)<this.viewDepth/2+6;
    for (let [a, m] of this.actors)
      if (a.hp <= 0 || !live.has(a) || !visible(a)) {
        this.play.remove(m);
        this.actors.delete(a);
        let b = this.pool.get(a.index) || [];
        b.push(m);
        this.pool.set(a.index, b);
      }
    for (const e of enemies) {
      if (!visible(e)) continue;
      let m = this.actors.get(e);
      if (!m) {
        m = this.pool.get(e.index)?.pop() || makeEnemy(e.index,e.cycle||0);
        this.actors.set(e, m);
      }
      const k = e.scale * Math.min(1, 0.35 + e.age * 5),
        f = e.flash > 0 ? 0.12 : 0;
      m.scale.set(k * (1 + f), k * (1 - f), k * (1 + f));
      m.position.set(e.x, 0.01, e.z);
      m.rotation.y = e.yaw;
      m.userData.animate(t + e.index * 0.17 + e.age * 0.4, !a.invisible() && !e.wind && !(e.frozen>0), e.slow > 0, e.charge > 0);
      m.updateMatrixWorld(true);
      m.traverse(part => {
        if(!part.isMesh) return;
        let b=this.actorBatches.get(part.geometry);
        if(!b) {
          b=new T.InstancedMesh(part.geometry,part.material,MAX_ENEMIES+8);
          b.count=0;b.frustumCulled=false;
          b.instanceMatrix.setUsage(T.DynamicDrawUsage);
          this.actorBatches.set(part.geometry,b);this.play.add(b);
        }
        if(b.count>=MAX_ENEMIES+8)return;
        b.setMatrixAt(b.count,part.matrixWorld);
        // Tint is part of the instance only, leaving the shared source colors intact.
        const tint=e.frozen>0?0x77dfff:e.slow>0?0xc1eaff:e.poison>0?0xd9ffb8:e.flash>0?0xffedcf:0xffffff;
        b.setColorAt(b.count,new T.Color(tint));b.count++;
      });
      this.shadow(e.x, 0.028, e.z, k * 1.61, k * 1.25, 1);
      if(e.armorTime>0)this.ring(e.x,.56,e.r*1.3,e.r*1.3,1,0xffdf59);
      if (e.slow || e.fire || e.poison || e.elite || e.boss)
        this.ring(e.x, 0.048, e.z, 0.58 * k, 0.58 * k, 1, e.slow ? 0x2ceeff : e.fire ? 0xff6923 : e.poison ? 0x94db42 : 0xff335a);
      if (e.tell) this.spark(e.x, k * 1.49, e.z, 0.1, 0.1, 0.18, 0xff2632);
    }
    for(const b of this.actorBatches.values()) {b.instanceMatrix.needsUpdate=true;if(b.instanceColor)b.instanceColor.needsUpdate=true;}
    for (let a of warnings) {
      let { x, z, r, length: l, progress: b, yaw: y } = a;
      if (l) {
        this.stripe(x + (sin(y) * l) / 2, 0.057, z + (cos(y) * l) / 2, r * 2, l, 1, 0xeb2145, y);
        this.stripe(x + (sin(y) * l * b) / 2, 0.064, z + (cos(y) * l * b) / 2, r * 0.35, l * b, 1, 0xffed9a, y);
      } else {
        this.disc(x, 0.046, z, r, r, 1, 0xfa124c);
        this.ring(x, 0.06, z, r, r, 1, 0xff2742);
        this.ring(x, 0.063, z, r * b, r * b, 1, 0xffdf81);
      }
    }
    for (let a of shots) {
      if (!visible(a)) continue;
      if (this.ordnance.draw(a, t)) {
        // Alternating trail sparks emphasize all colors without extra draw calls.
        if(a.elementMask && a.elements?.length){
          const k=a.elements[Math.floor(a.age*26)%a.elements.length];
          this.spark(a.x-sin(a.yaw)*a.size*1.5,a.y,a.z-cos(a.yaw)*a.size*1.5,a.size*.42,a.size*.42,a.size*.68,colors[k],a.yaw);
        }
        continue;
      }
      let { x, z, y, yaw: d, size: r, kind: k } = a,
        col = a.enemy ? (k==='enemySpit'?0xff9d36:k==='enemyBolt'?0xff3957:0xff1b49) : colors[a.element] || colors[k] || 0xffd325;
      const stretch = k === 'harpoon' ? 2.25 : k === 'fish' ? 1.6 : 1;
      if (a.element === 'frostbite' || a.element === 'stormshot') this.bits(x,y,z,r,r*stretch*1.3,r*0.85,col,d);
      else this.sphere(x, y, z, r, r * stretch, r, col, d);
      this.spark(x - 0.28 * r, y + 0.78 * r, z + 0.39 * r, r * 0.32, r * 0.32, r * 0.32, 0xffffdb);
      if (a.enemy) {
        this.disc(x, 0.05, z, r * 1.6, r * 1.6, 1, col);
        this.ring(x, 0.08, z, r * 1.64, r * 1.64, 1, 0xff2737);
      }
      if (k === 'anchor') {
        for (let i of [-1, 1])
          this.bits(x + i * cos(t * 9) * r, y, z + i * sin(t * 9) * r, r * 0.55, r * 0.58, r * 0.79, 0xffcf24);
      } else
        this.spark(
          x - sin(d) * r * 1.22,
          y,
          z - cos(d) * r * 1.22,
          r * 0.48,
          r * 1.12,
          r * 0.48,
          a.enemy ? 0xff672b : colors[a.element] || 0xffe562,
          d,
        );
    }
    for (let a of drops) {
      if (!visible(a)) continue;
      let { x, z, kind: k } = a,
        y = 0.235 + 0.05 * sin(t * 4 + x);
      this.shadow(x, 0.026, z, 0.62, 0.39, 1);
      if (k === 'heart') {
        for (let i of [-1, 1]) this.sphere(x + i * 0.089, y, z, 0.131, 0.13, 0.15, 0xf72a44);
        this.bits(x, y - 0.083, z + 0.082, 0.18, 0.142, 0.18, 0xff314d);
      } else if (k === 'gem') {
        this.bits(x, y, z, 0.144, 0.144, 0.216, 0x00deb7, t * 2);
        this.spark(x, y + 0.137, z, 0.056, 0.056, 0.06, 0xbafff2);
      } else if (k === 'coin') this.sphere(x, y, z, 0.164, 0.066, 0.164, 0xffb014, t * 2, -0.57);
      else {
        this.sphere(x, y, z, 0.245, 0.245, 0.245, 0x4dc520);
        this.bits(x, y + 0.242, z, 0.136, 0.14, 0.146, 0xfbff66);
      }
    }
    this.arcs = this.arcs.filter(q => {
      q.t += dt; if(q.t>0.17) return false;
      const dx=q.toX-q.x, dz=q.toZ-q.z, d=Math.hypot(dx,dz)||1;
      let lx=q.x,lz=q.z;
      for(let i=1;i<=5;i++) {
        const off=i===5?0:(i%2?1:-1)*0.15;
        const nx=q.x+dx*i/5+dz/d*off, nz=q.z+dz*i/5-dx/d*off;
        const length=Math.hypot(nx-lx,nz-lz), yaw=Math.atan2(nx-lx,nz-lz);
        this.spark((nx+lx)/2,.44,(nz+lz)/2,.045,length/2+.03,.045,0xffee64,yaw);
        lx=nx;lz=nz;
      }
      return true;
    });
    this.puffs = this.puffs.filter((q) => {
      q.t += dt;
      let b = q.t / q.life,
        r = 0.085 * (1 - b);
      if (b >= 1) return false;
      this.spark(q.x + q.dx * q.t, (q.y??0.46) + sin(b * Math.PI) * 0.52, q.z + q.dz * q.t, r, r, r, q.c);
      return true;
    });
    this.wakes = this.wakes.filter((q) => {
      q.t += dt;
      let b = Math.min(1, q.t * 3.6),
        r = q.r * (1 - (1 - b) ** 2);
      this.ring(q.x, 0.12, q.z, r, r, 1, q.c);
      return b < 1;
    });
    this.texts = this.texts.filter((q) => {
      q.t += dt;
      if (q.t > 0.54) {
        q.e.remove();
        return false;
      }
      let [x, y] = this.project(q.x, 1.34 + q.t * 1.95, q.z);
      q.e.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%)';
      q.e.style.opacity = Math.min(1, 3 - q.t * 5.5);
      return true;
    });
  }
  tick(dt, run) {
    const home = this.mode === 'home',
      mob = this.mode === 'mob',
      map = this.mode === 'map';
    const c = (this.camera = home ? this.homeCam : this.cam),
      h = this.hero,
      a = this.aspect;
    this.time += dt;
    let t = this.time;
    this.arrive = Math.max(0, this.arrive - dt);
    let zoom = this.arrive ** 3;
    this.land.userData.animate(t);
    this.shadow();
    if (home) {
      this.clouds.position.x = sin(t * 0.16) * 2;
      h.position.set(0, 0.024, 0);
      h.scale.setScalar(1);
      h.rotation.y = 0.08 + 0.11 * sin(t * 0.8);
      const preview=Number.isInteger(this.previewWeapon);
      this.guns.forEach((hand,side)=>hand.forEach((g,i)=>g.visible=preview&&side===1&&i===this.previewWeapon));
      h.userData.pose(t, dt, false, 0, false, true,preview);
      this.shadow(0.09, 0.034, 0, 3.75, 1.82, 1);
      this.shadow(0.28, 0.027, -0.35, 3.4, 2.7, 1);
      c.aspect = a;
      let z = Math.max(12.09, 5.47 / a) + zoom * 2.5;
      let angle = 0.307 + 0.023 * sin(t * 0.28);
      c.position.set(sin(angle) * z, 1.77 + 0.182 * z, z * cos(angle));
      c.lookAt(0, 1.77, 0);
    } else {
      let w = map ? Math.max(27, 25 * a) : mob ? Math.max(4.55, 5 * a) : Math.max(CAMERA_WIDTH, 23 * a);
      if (map || mob) w *= 1 + zoom * 0.85;
      this.viewWidth=w; this.viewDepth=w/a/0.83;
      c.left = -w / 2;
      c.right = w / 2;
      c.top = w / 2 / a;
      c.bottom = -c.top;
      let x = 0,
        y = 0,
        z = 0,
        tilt = map ? 0.655 : 1.015;
      if (map) {
        const f = 0.58 * sin(t * 0.22) + zoom * 2.5 - 0.17;
        this.ship.position.set(14.54 * sin(f), -0.924 + 0.065 * sin(t * 3.2), 14.54 * cos(f));
        this.ship.rotation.set(0.018 * sin(t * 2.8), f + 1.15, 0.082 * sin(t * 2.5));
        this.ship.scale.setScalar(1.25);
        h.scale.setScalar(0.65);
        h.position.set(this.ship.position.x + 0.48, 0.021 + 0.065 * sin(t * 3.2), this.ship.position.z + 0.32);
        h.rotation.y = 0.36 + f;
        h.userData.pose(t, dt);
      } else if (mob) {
        let m = this.specimen;
        m.rotation.y = this.turn + 0.32 * sin(t * 1.77);
        m.userData.animate(t, false);
        m.scale.setScalar(1.76);
        this.shadow(0, 0.032, 0, 3.72, 2.2, 1);
        tilt = 0.335;
        y = 1.14 - (w / a) * 0.083;
      } else if (run) {
        this.kick = Math.max(0, this.kick - dt);
        x = run.player.x + sin(t * 142) * this.kick * 0.55;
        z = run.player.z + 0.35;
      }
      c.position.set(x, y + 42 * sin(tilt), z + 42 * cos(tilt));
      c.lookAt(x, y, z);
    }
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    if (run) this.battle(run, dt);
    this.r.render(this.scene, c);
  }
}
