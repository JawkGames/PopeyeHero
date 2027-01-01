import * as T from '../lib/three.module.js';
import { cutter, launcher } from './gear.js';
import { makeHero, group, ball, bake } from './hero.js';
import { islands, makeIsland } from './islands.js';
import { makeEnemy } from './creatures.js';
import { weapons } from './combat.js';
import { CAMERA_WIDTH, MAX_ENEMIES, MAX_SHOTS, MAX_DROPS } from './arena.js';
import { GRAPHICS, GraphicsTransition } from './graphics.js';
import { makeProjectileModels } from './projectile-models.js';
import { CombatFX } from './combat-fx.js';
import { makeArchipelago } from './archipelago.js';
import { mapStops } from './voyage.js';
import { reactionPose } from './impact.js';
import { BOSS_BALANCE } from './bosses.js';

// Positive effective healing must never round to +0; show a compact amount.
export function healPopupLabel(amount){
 if(!Number.isFinite(amount)||amount<=0)return '';
 if(amount<.0001)return '+<0,0001';
 const digits=amount<.01?4:2;
 return '+'+Number(amount.toFixed(digits)).toLocaleString('tr-TR',{maximumFractionDigits:digits,useGrouping:false});
}
const tau = Math.PI * 2,
  sin = Math.sin,
  cos = Math.cos,
  lerp = T.MathUtils.lerp;
const point = new T.Vector3(),
  dummy = new T.Object3D(), batchColor=new T.Color();
const plane = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
function uploadInstances(obj) {
  if (!obj.count) return;
  for (const [attr,stride] of [[obj.instanceMatrix,16],[obj.instanceColor,3]]) if(attr){attr.clearUpdateRanges();attr.addUpdateRange(0,obj.count*stride);attr.needsUpdate=true;}
}
function batch(root, geom, mat, count) {
  const obj = new T.InstancedMesh(geom, mat, count);
  obj.frustumCulled = false;
  obj.count = 0;
  obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(obj);
  const draw = (x, y, z, w, d, h, color, yaw = 0, tilt = 0) => {
    if (x === undefined) {
      obj.count = 0;
      obj.visible=false;
      return;
    }
    if (obj.count >= count) return;
    dummy.position.set(x, y, z);
    dummy.rotation.set(tilt, yaw, 0);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    obj.setMatrixAt(obj.count, dummy.matrix);
    if (color!==undefined) obj.setColorAt(obj.count,batchColor.set(color));
    obj.count++;obj.visible=true;
  };
  obj.visible=false;draw.flush=()=>uploadInstances(obj);return draw;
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
const hitTint=new T.Color(0xffb47c);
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
    const sky=new T.HemisphereLight(0xfffaff, 0xffcfbc, 1.25);
    const fill=new T.DirectionalLight(0x8bd6ff,0);fill.position.set(7,3,6);
    scene.add(key,rim,sky,fill);this.lightRig={key,rim,sky,fill};
    this.hero = await makeHero();
    scene.add(this.hero);
    this.ship = cutter();
    scene.add(this.ship);
    this.play = group(scene);
    this.skillAura=new T.Mesh(new T.SphereGeometry(1,36,28),new T.ShaderMaterial({
      uniforms:{tint:{value:new T.Color(0x54cbff)},time:{value:0}},transparent:true,depthWrite:false,side:T.FrontSide,
      vertexShader:'varying vec3 N; varying vec3 V; varying vec3 P;void main(){P=position;vec4 v=modelViewMatrix*vec4(position,1.);N=normalize(normalMatrix*normal);V=-v.xyz;gl_Position=projectionMatrix*v;}',
      fragmentShader:'uniform vec3 tint;uniform float time;varying vec3 N;varying vec3 V;varying vec3 P;void main(){float edge=pow(1.-abs(dot(normalize(N),normalize(V))),2.2);float ripple=pow(.5+.5*sin(P.y*20.-time*5.),13.);float a=.09+.70*edge+.12*ripple;gl_FragColor=vec4(mix(tint,vec3(1.),.67*edge+.18*ripple),a);}'
    }));
    this.skillAura.visible=false;this.skillAura.renderOrder=5;this.play.add(this.skillAura);
    this.ghosted=false;
    const ghostMaterial=new T.MeshBasicMaterial({color:0x86e2ff,transparent:true,opacity:.48,depthWrite:false});
    const ghostCopy=(o,mat=ghostMaterial)=>{const g=o.isMesh?new T.Mesh(o.geometry,mat):new T.Group();g.position.copy(o.position);g.quaternion.copy(o.quaternion);g.scale.copy(o.scale);g.visible=o.visible;for(const c of o.children)g.add(ghostCopy(c,mat));return g;};
    this.decoyHero=ghostCopy(this.hero);this.decoyHero.visible=false;this.play.add(this.decoyHero);
    this.spectralHero=ghostCopy(this.hero,new T.MeshBasicMaterial({color:0xb4a0ff,transparent:true,opacity:.70,depthWrite:false}));this.spectralHero.visible=false;this.play.add(this.spectralHero);
    this.turretModel=group(this.play);ball(this.turretModel,0x275a72,0,.10,0,.47,.13,.47);ball(this.turretModel,0xe1b550,0,.21,0,.35,.11,.35);
    const turretGun=launcher(0);turretGun.scale.setScalar(.66);turretGun.position.set(0,.23,-.12);this.turretModel.add(turretGun);this.turretModel.visible=false;
    this.ordnance=makeProjectileModels(this.play);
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
    this.landCache=new Map();this.landKey=null;this.mapOverlayKey=null;
    this.mode = 'home';
    this.clock = 0;
    const shadowBudget=MAX_ENEMIES + MAX_DROPS + 64,map=softShadow();
    const material=(color,opacity)=>new T.MeshBasicMaterial({map,color,transparent:true,opacity,depthWrite:false});
    this.shadowMaterials=[material(0x532139,.39),material(0x42405a,0),material(0x372c40,0)];
    const shadowBatches=this.shadowMaterials.map(m=>batch(scene,plane,m,shadowBudget));
    this.flushShadow=()=>shadowBatches.forEach(f=>f.flush());
    this.shadow=(x,y,z,w,d,h)=>{
      if(x===undefined){shadowBatches.forEach(f=>f());return;}
      shadowBatches[0](x,y,z,w,d,h);
      if(this.shadowMaterials[1].opacity>.005)shadowBatches[1](x+w*.14,y-.003,z-d*.15,w*1.33,d*1.16,h,undefined,-.64);
      if(this.shadowMaterials[2].opacity>.005)shadowBatches[2](x,y+.004,z,w*.70,d*.76,h);
    };
    this.disc = batch(this.play, circle, basic(0xffffff, 0.32), 240);
    this.stripe = batch(this.play, plane, basic(0xffffff, 0.47), 140);
    this.ring = batch(this.play, flatRing, basic(0xffffff, 0.88), 600);
    this.sphere = batch(
      this.play,
      new T.SphereGeometry(1, 10, 8),
      new T.MeshStandardMaterial({ roughness: 0.31 }),
      MAX_SHOTS + 280,
    );
    this.bits = batch(this.play, new T.OctahedronGeometry(1), new T.MeshStandardMaterial({ roughness: 0.31,metalness:.09 }), MAX_DROPS*3+140);
    this.spark = batch(this.play, new T.SphereGeometry(1, 7, 5), new T.MeshBasicMaterial(), 1500);
    this.puffs = [];
    this.wakes = [];
    this.arcs = [];
    this.texts = [];
    this.fxNode = document.querySelector('#numbers');
    this.time = 0;
    this.islandIndex = -1;
    this.fx=new CombatFX(this.play);this.graphics=new GraphicsTransition((label,v,progress)=>this.applyGraphics(label,v,progress));
    this.resize();
  }
  changeGraphics(level){this.graphics.change(level);}
  updateGraphics(now){this.graphics?.tick(now);}
  applyGraphics(label,v,progress){
    if(label==='Gölge'){this.shadowMaterials[0].opacity=v.shadow;this.shadowMaterials[1].opacity=v.soft;this.shadowMaterials[2].opacity=v.contact;}
    if(label==='Işık'){const q=v.light;this.lightRig.key.intensity=1.85+q*.30;this.lightRig.rim.intensity=.82+q*.36;this.lightRig.sky.intensity=1.25-q*.13;this.lightRig.fill.intensity=q*.28;this.land?.userData.qualityDetail?.(q);}
    if(label==='Çözünürlük')this.resize();
    if(label==='Efektler')this.fx.quality=v.fx;
    const el=document.querySelector('#graphicsProgress');if(el){el.hidden=progress>=1;el.querySelector('span').textContent=GRAPHICS[this.graphics.target].name+' · '+label;el.querySelector('i').style.width=(progress*100)+'%';}
  }
  resize() {
    this.aspect = innerWidth / innerHeight;
    const q=this.graphics?.current||GRAPHICS[0];
    const ratio=Math.min(q.density,devicePixelRatio*(q.density/GRAPHICS[0].density),Math.sqrt(q.pixels/Math.max(1,innerWidth*innerHeight)));
    const changed=Math.abs(this.r.getPixelRatio()-ratio)>.015;
    if(changed)this.r.setPixelRatio(ratio);
    if(this.width!==innerWidth||this.height!==innerHeight){this.r.setSize(innerWidth,innerHeight,false);this.width=innerWidth;this.height=innerHeight;}
    if(this.showroom)this.layoutShowroom();
  }
  layoutShowroom(){
    if(!this.showroom)return;
    const title=document.querySelector('.className')?.getBoundingClientRect(),closet=document.querySelector('.classCloset')?.getBoundingClientRect();
    const w=this.r.domElement.clientWidth,h=this.r.domElement.clientHeight;
    if(!title||!closet||!w||!h)return;
    const wide=w>=h,top=title.bottom+8,bottom=wide?h-14:closet.top-8;
    const height=Math.max(90,bottom-top),midX=wide?closet.left*.5:w*.5,midY=top+height*.5;
    const z=Math.max(12.09,5.47/(w/h)),heroPixels=h*3.86/(2*z*Math.tan(39*Math.PI/360));
    this.showroomLayout={w,h,ox:Math.round(w*.5-midX),oy:Math.round(h*.5-midY),scale:Math.max(.43,Math.min(1,height*.95/heroPixels))};
  }
  disposeLand(land){
    if(land.userData.archipelago)land.userData.dispose();
    else{const mats=new Set();land.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)mats.add(o.material);});mats.forEach(m=>m.dispose());}
  }
  removeLand(){
    if(!this.land)return;
    this.scene.remove(this.land);
    const key=this.landKey;
    if(key){
      this.landCache.set(key,{land:this.land,voyage:this.voyage});
      const group=key.split(':')[0],keys=[...this.landCache.keys()].filter(k=>k.startsWith(group+':'));
      while(keys.length>2){const old=keys.shift();this.disposeLand(this.landCache.get(old).land);this.landCache.delete(old);}
    }else this.disposeLand(this.land);
    this.land=null;this.landKey=null;
  }
  takeLand(key){
    const cached=this.landCache.get(key);this.landCache.delete(key);this.landKey=key;return cached;
  }
  invalidateMapOverlay(){this.mapOverlayKey=null;this.mapOverlayNodes=null;}
  setSky(i){
    const hue=new T.Color(islands[i].sky);
    this.fog=new T.Fog(hue,14,44);
    document.body.style.background='linear-gradient(#'+hue.clone().multiplyScalar(.77).getHexString()+',#'+hue.getHexString()+' 31%,#'+new T.Color(islands[i].sea).getHexString()+')';
  }
  site(i,variation=0,battle=false){
    if(!this.voyage&&this.islandIndex===i&&this.variation===variation&&this.largeArena===battle)return;
    this.removeLand();this.voyage=null;this.largeArena=battle;this.variation=variation;
    const cached=this.takeLand("land:"+i+":"+variation+":"+battle);this.land=cached?.land||makeIsland(i,variation,battle);this.land.userData.qualityDetail?.(this.graphics.current.light);
    this.islandIndex=i;this.scene.add(this.land);this.setSky(i);this.arrive=.7;
  }
  siteVoyage(i,group){
    if(this.voyage?.group===group)return;
    this.removeLand();const cached=this.takeLand("map:"+i+":"+group);this.voyage=cached?.voyage||makeArchipelago(i,group);if(cached)this.voyage.reset();this.land=this.voyage.root;this.invalidateMapOverlay();
    this.land.userData.qualityDetail?.(this.graphics.current.light);this.islandIndex=i;this.scene.add(this.land);this.setSky(i);
  }
  selectVoyage(stop){this.voyage?.select(stop);}
  show(mode, i, id, variation, dockStop) {
    if(mode==='map'){this.siteVoyage(i,id??i);if(Number.isInteger(dockStop))this.voyage.dock(dockStop);}else this.site(i,variation,mode==='play');
    this.mode = mode;
    if(this.ghosted){this.ghosted=false;this.hero.traverse(o=>{if(o.isMesh)for(const m of(Array.isArray(o.material)?o.material:[o.material]))if(m.userData.heroOpacity){[m.transparent,m.opacity,m.depthWrite]=m.userData.heroOpacity;delete m.userData.heroOpacity;m.needsUpdate=true;}});}
    if(this.skillAura)this.skillAura.visible=false;
    if(this.decoyHero)this.decoyHero.visible=false;
    if(this.spectralHero)this.spectralHero.visible=false;if(this.turretModel)this.turretModel.visible=false;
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
    this.lastMovePos=null;
    for (let m of this.actors.values()) this.play.remove(m);
    this.actors.clear();
    this.pool.clear();
    for (const b of this.actorBatches.values()) { this.play.remove(b); b.dispose(); }
    this.actorBatches.clear();
    this.puffs = [];
    this.wakes = [];
    this.arcs = [];
    this.fx.clear();
    if(this.defeatedModel){this.play.remove(this.defeatedModel);this.defeatedModel=null;}
    this.fxNode.replaceChildren();
    this.texts = [];
    this.kick = 0;
    for (let f of [this.sphere, this.bits, this.ring, this.disc, this.stripe, this.spark]) f();
  }
  project(x, y, z) {
    point.set(x, y, z).project(this.camera);
    return [(point.x + 1) * innerWidth * 0.5, (1 - point.y) * innerHeight * 0.5];
  }
  effect(type, x, z, v, impact) {
    // Merge rapid effective heals into the same short-lived popup. HP has
    // already changed in combat.js; only visual/audio event frequency changes.
    if(type==='heal'){
      if(!Number.isFinite(v)||v<=0)return;
      const recent=this.texts.find(q=>q.healAmount>0&&q.t<.40);
      if(recent){recent.healAmount+=v;recent.e.textContent=healPopupLabel(recent.healAmount);return;}
      // Keep meaningful healing visible during dense hit spam, without exceeding the pool.
      if(this.texts.length>=16){const i=this.texts.findIndex(q=>q.e.className==='hit');if(i>=0){this.texts[i].e.remove();this.texts.splice(i,1);}}
    }
    if(type==='bossDefeat'){this.fx.event('boom',x,z,3.2);this.fx.event('win',x,z,v);}else this.fx.event(type,x,z,v,impact);
    if(type==='chain'||type==='grappleLink'){if(this.arcs.length<80)this.arcs.push({x,z,toX:v.x,toZ:v.z,t:0,rope:type==='grappleLink'});}
    if(type==='lootFeedback'){
      if(this.texts.length>=16){const i=this.texts.findIndex(q=>q.e.className==='hit');if(i>=0){this.texts[i].e.remove();this.texts.splice(i,1);}}
      if(this.texts.length<16){const e=document.createElement('b');e.className=v.kind==='coin'?'coinFloat':'xpFloat';e.textContent='+'+v.value+(v.kind==='coin'?' altın':' XP');this.fxNode.append(e);this.texts.push({x,z,t:0,e,life:.85});}
    }
    if(type==='crit'&&this.texts.length>=16){const i=this.texts.findIndex(q=>q.e.className==='hit');if(i>=0){this.texts[i].e.remove();this.texts.splice(i,1);}}
    if (['hit', 'crit', 'hurt', 'heal'].includes(type) && this.texts.length < 16) {
      const e = document.createElement('b');
      e.className = type;
      e.textContent = type==='heal'?healPopupLabel(v):type==='crit'?'KRİTİK '+Math.round(v):String(Math.round(v));
      this.fxNode.append(e);
      this.texts.push({ x: x + Math.random() * 0.46 - 0.23, z, t: 0, e, healAmount:type==='heal'?v:0,life:type==='crit'||type==='hurt'?.78:.54 });
    }
  }
  battle(run, dt) {
    const { player: p, enemies, shots, drops, warnings } = run,
      t = this.time;
    for (let f of [this.sphere, this.bits, this.ring, this.disc, this.stripe, this.spark]) f();
    const h = this.hero;
    this.ordnance.reset();this.fx.begin();
    if(!run.defeatedBoss&&this.defeatedModel){this.play.remove(this.defeatedModel);this.defeatedModel=null;}
    if(run.defeatedBoss){
      const e=run.defeatedBoss;if(!this.defeatedModel){this.defeatedModel=makeEnemy(e.index,e.cycle);this.play.add(this.defeatedModel);}
      const m=this.defeatedModel,u=Math.max(0,Math.min(1,1-run.defeatDelay/1.7));
      m.position.set(e.x,.045-u*u*.38,e.z);m.rotation.set(-u*.75,e.yaw+u*.78,u*.68);
      m.scale.setScalar(e.scale*Math.max(.025,1-Math.max(0,u-.28)/.72));
      m.userData.animate(t,false);this.fx.ring(e.x,e.z,.7+u*2.8,0xffd768);this.fx.glow(e.x,e.z,2.8*(1-u)+.3,0xffe56c);
    }
    const a=run.active,shield=a.buff('shield'),invincible=a.buff('invincible');
    this.skillAura.visible=!!(shield||invincible);
    if(this.skillAura.visible){this.skillAura.position.set(p.x,.92,p.z);this.skillAura.scale.setScalar(1.12+.04*sin(t*5));this.skillAura.material.uniforms.tint.value.setHex(invincible?0xffd15c:0x55dfff);this.skillAura.material.uniforms.time.value=t;}
    if(this.ghosted!==a.invisible()){
      this.ghosted=a.invisible();
      h.traverse(o=>{if(!o.isMesh)return;for(const m of (Array.isArray(o.material)?o.material:[o.material])){
        if(this.ghosted){if(!m.userData.heroOpacity)m.userData.heroOpacity=[m.transparent,m.opacity,m.depthWrite];m.transparent=true;m.opacity=.24;m.depthWrite=false;}
        else if(m.userData.heroOpacity){[m.transparent,m.opacity,m.depthWrite]=m.userData.heroOpacity;delete m.userData.heroOpacity;}m.needsUpdate=true;
      }});
    }
    this.fx.abilities(a,p,t);
    this.decoyHero.visible=!!a.decoy;
    if(a.decoy){
      this.decoyHero.position.set(a.decoy.x,.02,a.decoy.z);this.decoyHero.scale.setScalar(.56);
      this.decoyHero.rotation.y=t*.18;this.decoyHero.rotation.z=.025*sin(t*4);
      this.fx.ring(a.decoy.x,a.decoy.z,.76,0xa7edff);
    }
    this.spectralHero.visible=!!a.spectral;
    if(a.spectral){this.spectralHero.position.set(a.spectral.x,.02,a.spectral.z);this.spectralHero.scale.setScalar(.49+.025*sin(t*6));this.spectralHero.rotation.y=a.spectral.yaw;this.fx.ring(a.spectral.x,a.spectral.z,.58,0xb5a0ff);}
    this.turretModel.visible=!!a.turret;
    if(a.turret){this.turretModel.position.set(a.turret.x,.02,a.turret.z);this.turretModel.rotation.y=a.turret.yaw;this.fx.ring(a.turret.x,a.turret.z,.6,0x7fe8e7);}
    for(const q of a.zones)if(q.kind==='mine'){
      this.sphere(q.x,.19,q.z,.25,.15,.25,0x394552);
      this.bits(q.x,.32,q.z,.09,.08,.09,0xffc74a);
    }
    const chosen=['firebrand','frostbite','stormshot','venom'].filter(k=>run.ranks[k]);
    this.guns.forEach((hand, i) => hand.forEach((g,j) => {
      g.visible = j===run.weapon && (i===1 || !!run.ranks.dual);
      if(!g.visible)return;
      g.scale.setScalar(1 + 0.10*run.ranks.evolve);
      g.userData.evolution.forEach((a,k) => a.visible=run.ranks.evolve>k);
      const energy=g.userData.energy;
      const fire=i===0?p.firingLeft:p.firingRight;
      energy.visible=chosen.length>0||fire>.075;
      energy.scale.setScalar(.082*(.82+Math.min(.55,fire*2.8)));
      if(energy.visible)energy.material.color.setHex(chosen.length?colors[chosen[Math.floor(t*4)%chosen.length]]:0xffde77);

    }));
    h.position.set(p.x, 0.012, p.z);
    h.scale.setScalar((p.power ? 0.66 : 0.56) * (p.flash ? 0.93 : 1));
    const aim=a.motion?.yaw??p.yaw;h.rotation.y += Math.atan2(sin(aim - h.rotation.y), cos(aim - h.rotation.y)) * Math.min(1, 21 * dt);
    const prev=this.lastMovePos,dx=prev?p.x-prev.x:0,dz=prev?p.z-prev.z:0,distance=Math.hypot(dx,dz);
    const travel=distance>.001?Math.atan2(dx,dz):(a.motion?.yaw??p.moveYaw??p.yaw);
    const walking=p.moving&&(!prev||distance>.001);
    const relativeAim=yaw=>Math.atan2(sin((Number.isFinite(yaw)?yaw:p.yaw)-h.rotation.y),cos((Number.isFinite(yaw)?yaw:p.yaw)-h.rotation.y));
    h.userData.pose(t, dt, walking, p.firing, !!p.power, false, true, !!run.ranks.dual, p.firingLeft, p.firingRight,a.motion?.roll?Math.PI*2*Math.max(0,Math.min(1,1-a.motion.remaining/a.motion.distance)):0, travel-h.rotation.y,prev&&dt>0?distance/(dt*4.1):1,relativeAim(p.aimLeft),relativeAim(p.aimRight));
    this.lastMovePos={x:p.x,z:p.z};

    // Each flashed weapon uses its real rig muzzle, not the character origin.
    this.guns.forEach((hand, i) => {
      const fire=i===0?p.firingLeft:p.firingRight;
      if (fire <= 0.075 || !hand[run.weapon].visible) return;
      const q = hand[run.weapon].userData.muzzle.getWorldPosition(point);
      const r=0.13+0.08*fire/0.16, color=run.ranks.firebrand?0xff6e24:run.ranks.frostbite?0x80eaff:run.ranks.venom?0xa3ed36:0xffdf69;
      this.fx.muzzle(q.x,q.y,q.z,r,color,run.ranks.dual?(i===0?p.aimLeft:p.aimRight)??p.yaw:p.yaw);
    });
    this.shadow(p.x, 0.032, p.z, 1.86, 1.34, 1);
    this.ring(p.x, 0.046, p.z, 0.713, 0.713, 1, p.power ? 0x91ff39 : p.invul ? 0xffffff : 0x09bd96);
    if (p.guard || p.power) this.ring(p.x, 0.18, p.z, 0.93, 0.93, 1, p.guard ? 0x7eedff : 0xbdff39);
    // All enemy parts sharing a sculpt/geometry are GPU-instanced. Each figure
    // still has its own animated pose; only the draw calls are consolidated.
    for (const b of this.actorBatches.values()){b.count=0;b.visible=false;}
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
      if (!visible(e)||e.phaseHidden) continue;
      let m = this.actors.get(e);
      if (!m) {
        m = this.pool.get(e.index)?.pop() || makeEnemy(e.index,e.cycle||0);
        this.actors.set(e, m);
      }
      const k = e.scale * Math.min(1, 0.35 + e.age * 5),
        reaction=reactionPose(e),f=reaction.squash;
      m.scale.set(k * (1 + f), k * (1 - f), k * (1 + f));
      const roll=e.rollPose||0,pivot=k*.56;
      m.position.set(e.x-pivot*sin(roll)*sin(e.yaw),.01+(e.air||0)+pivot*(1-cos(roll)),e.z-pivot*sin(roll)*cos(e.yaw));
      m.rotation.set(roll+reaction.pitch,e.yaw,reaction.roll,'YXZ');
      m.userData.animate((t + e.index * 0.17 + e.age * 0.4)*(e.boss?BOSS_BALANCE.move:1), !a.invisible() && !e.wind && !(e.frozen>0), e.slow > 0, e.charge > 0||!!e.motion);
      m.updateMatrixWorld(true);
      const tint=e.frozen>0?0x77dfff:e.slow>0?0xc1eaff:e.poison>0?0xd9ffb8:0xffffff;
      batchColor.setHex(tint);
      if(e.flash>0){batchColor.lerp(hitTint,Math.min(.67,e.flash/.155*(e.impactHeavy?.72:e.impactDot?.15:.48)));}
      for(const part of m.previewParts){
        let b=this.actorBatches.get(part.geometry);
        if(!b) {
          b=new T.InstancedMesh(part.geometry,part.material,MAX_ENEMIES+8);
          b.count=0;b.frustumCulled=false;
          b.instanceMatrix.setUsage(T.DynamicDrawUsage);
          this.actorBatches.set(part.geometry,b);this.play.add(b);
        }
        if(b.count>=MAX_ENEMIES+8)continue;
        b.setMatrixAt(b.count,part.matrixWorld);
        // Tint is part of the instance only, leaving the shared source colors intact.
        b.setColorAt(b.count,batchColor);b.count++;b.visible=true;
      }
      this.shadow(e.x, 0.028, e.z, k * 1.61, k * 1.25, 1);
      if(e.armorTime>0)this.ring(e.x,.56,e.z,e.r*1.3,e.r*1.3,1,0xffdf59);
      if (e.slow || e.fire || e.poison || e.elite || e.boss)
        this.ring(e.x, 0.048, e.z, 0.58 * k, 0.58 * k, 1, e.slow ? 0x2ceeff : e.fire ? 0xff6923 : e.poison ? 0x94db42 : 0xff335a);
      this.fx.status(e,k,t);
      if (e.tell) this.spark(e.x, k * 1.49, e.z, 0.1, 0.1, 0.18, 0xff2632);
    }
    for(const b of this.actorBatches.values())uploadInstances(b);
    for(const meteor of run.zones)if(meteor.kind==='meteor'&&visible(meteor)){
      const u=1-meteor.remaining/meteor.period,y=5.4*Math.max(0,1-u)+.22;
      this.bits(meteor.x,y,meteor.z,.24,.24,.36,0xff8f51,t*3);
      this.spark(meteor.x,y+.32,meteor.z,.12,.16,.16,0xffdb9c);
      this.fx.glow(meteor.x,meteor.z,meteor.r*.95,0xff7d43);
    }
    for (let a of warnings) {
      let { x, z, r, length: l, progress: b, yaw: y } = a;
      this.fx.warning(a,t);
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
      const rendered=this.ordnance.draw(a,t);this.fx.projectile(a,rendered,t);
    }
    this.ordnance.flush();
    for (let a of drops) {
      if (!visible(a)) continue;
      let { x, z, kind: k } = a,
        y = 0.235 + 0.05 * sin(t * 4 + x);
      const gemTier=k==='gem'?(a.value>=50?3:a.value>=10?2:a.value>=5?1:0):0;
      this.shadow(x, 0.026, z, 0.62+gemTier*.23, 0.39+gemTier*.15, 1);this.fx.loot(a,y,t);
      if (k === 'heart') {
        for (let i of [-1, 1]) this.sphere(x + i * 0.089, y, z, 0.131, 0.13, 0.15, 0xf72a44);
        this.bits(x, y - 0.083, z + 0.082, 0.18, 0.142, 0.18, 0xff314d);
      } else if (k === 'gem') {
        const tier=gemTier,r=[.144,.23,.31,.43][tier],color=[0x00deb7,0x48bcff,0x9d58ff,0xffc541][tier],light=[0xbafff2,0xd5f6ff,0xf5d9ff,0xfff2bd][tier];
        // Taller faceted crystal with a brighter crown and side facets.
        this.bits(x,y+r*.27,z,r,r,r*1.48,color,t*1.8);
        this.spark(x,y+r*.92,z,r*.24,r*.25,r*.37,light,t*1.8);
        if(tier>=2)for(let i=0;i<2;i++){const a=t*1.8+i*Math.PI;this.bits(x+sin(a)*r*.55,y,z+cos(a)*r*.55,r*.36,r*.36,r*.65,color,-a);}
        if(tier===3)this.fx.ring(x,z,r*1.4,0xffe5a4);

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
        const off=q.rope?Math.sin(i/5*Math.PI)*.08:i===5?0:(i%2?1:-1)*.15;
        const nx=q.x+dx*i/5+dz/d*off, nz=q.z+dz*i/5-dx/d*off;
        const length=Math.hypot(nx-lx,nz-lz), yaw=Math.atan2(nx-lx,nz-lz);
        this.fx.arc((nx+lx)/2,.44,(nz+lz)/2,length,yaw,q.t,q.rope);
        lx=nx;lz=nz;
      }
      return true;
    });
    this.fx.step(dt);
    this.texts = this.texts.filter((q) => {
      q.t += dt;
      if (q.t > (q.life||.54)) {
        q.e.remove();
        return false;
      }
      let [x, y] = this.project(q.x, 1.34 + q.t * 1.95, q.z);
      const u=q.t/(q.life||.54),pop=1+.24*Math.sin(Math.PI*Math.min(1,u*3));
      q.e.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%) scale('+pop+')';
      q.e.style.opacity = Math.max(0,Math.min(1,(1-u)*3.2));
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
      if(this.heroHub){
        const w=this.r.domElement.clientWidth,h=this.r.domElement.clientHeight;
        const wide=a>=1.18;
        if(w&&h){const ox=wide?w*.255:0,oy=wide?0:h*.24,v=c.view;if(!v?.enabled||v.fullWidth!==w||v.fullHeight!==h||v.offsetX!==ox||v.offsetY!==oy)c.setViewOffset(w,h,ox,oy,w,h);}
        // The real model stays between the two rails of physical equipment slots.
        this.hero.scale.setScalar(wide?1.04:.67);
      }else if(this.showroom&&this.showroomLayout){
        const {w,h,ox,oy,scale}=this.showroomLayout,v=c.view;
        if(!v?.enabled||v.fullWidth!==w||v.fullHeight!==h||v.offsetX!==ox||v.offsetY!==oy)c.setViewOffset(w,h,ox,oy,w,h);
        this.hero.scale.setScalar(scale);
      }else if(c.view?.enabled)c.clearViewOffset();
    } else {
      let w = map ? Math.max(24.5, 29.5 * a) : mob ? Math.max(4.55, 5 * a) : Math.max(CAMERA_WIDTH, 23 * a);
      if (map || mob) w *= 1 + zoom * 0.85;
      this.viewWidth=w; this.viewDepth=w/a/0.83;
      c.left = -w / 2;
      c.right = w / 2;
      c.top = w / 2 / a;
      c.bottom = -c.top;
      let x = 0,
        y = 0,
        z = 0,
        tilt = map ? 1.04 : 1.015;
      if(map){
        if(a>=1.15)x=3.0; // leave a dedicated right-hand chart rail on wider displays
        const f=this.voyage.tick(dt),bob=.055*sin(t*3.2);
        this.ship.position.set(f.x,-.63+bob,f.z);this.ship.rotation.set(.018*sin(t*2.8),f.yaw,.042*sin(t*2.5));
        this.ship.scale.setScalar(.50);h.scale.setScalar(.28);
        h.position.set(f.x+sin(f.yaw)*.12,-.19+bob,f.z+cos(f.yaw)*.12);h.rotation.y=f.yaw;h.userData.pose(t,dt);
      } else if (mob) {
        let m = this.specimen;
        m.rotation.y = this.turn + 0.32 * sin(t * 1.77);
        m.userData.animate(t, false);
        m.scale.setScalar(1.76);
        this.shadow(0, 0.032, 0, 3.72, 2.2, 1);
        tilt = 0.335;
        y = 1.14 - (w / a) * 0.083;
      } else if (run) {
        this.kick = this.reducedMotion?0:Math.max(0, (this.kick||0) - dt*.90);
        x = run.player.x + sin(t * 142) * this.kick * 0.55;
        z = run.player.z + 0.35;
        if(run.boss&&run.bossIntro>0){const k=Math.min(1,run.bossIntro/.60,(2.35-run.bossIntro)/.45);x=lerp(x,run.boss.x,k*.78);z=lerp(z,run.boss.z,k*.78);}
      }
      c.position.set(x, y + 42 * sin(tilt), z + 42 * cos(tilt));
      c.lookAt(x, y, z);
    }
    const key=home?a+':'+(c.view?.enabled?c.view.offsetX+':'+c.view.offsetY:'none'):c.left+':'+c.top;
    if(c.userData.projectionKey!==key){c.updateProjectionMatrix();c.userData.projectionKey=key;}
    c.updateMatrixWorld();
    if(map){
      const key=this.viewWidth+':'+innerWidth+':'+innerHeight;
      if(this.mapOverlayKey!==key){
        this.mapOverlayKey=key;
        if(!this.mapOverlayNodes)this.mapOverlayNodes=mapStops.map((_,j)=>document.querySelector('[data-stop="'+j+'"]'));
        for(let j=0;j<mapStops.length;j++){const el=this.mapOverlayNodes[j];if(el){const p=mapStops[j],q=this.project(p.x,.15,p.z);el.style.left=q[0]+'px';el.style.top=q[1]+'px';el.style.width=(p.r*2/this.viewWidth*innerWidth)+'px';el.style.height=(p.r*1.55/this.viewWidth*innerWidth)+'px';}}
      }
    }
    if (run) {this.battle(run, dt);for(const f of [this.sphere,this.bits,this.ring,this.disc,this.stripe,this.spark])f.flush();}
    this.flushShadow();
    this.r.render(this.scene, c);
  }
}
