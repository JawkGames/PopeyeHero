// Ground-plane simulation. All times are in seconds, yaw 0 points along +Z.
// No rendering or timers escape a Run, so pausing also suspends every attack.
import { creatures } from './creatures.js';

const TAU = 2 * Math.PI,
  sin = Math.sin,
  cos = Math.cos,
  hypot = Math.hypot;
const rnd = () => Math.random(),
  pick = (a) => a[Math.floor(rnd() * a.length)];
const distance = (a, b) => hypot(a.x - b.x, a.z - b.z);
const bearing = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
const decay = (o, names, dt) => {
  for (const key of names) if (o[key] > 0) o[key] = Math.max(0, o[key] - dt);
};
function inside(o, radius) {
  const d = hypot(o.x, o.z);
  if (d > radius) {
    o.x *= radius / d;
    o.z *= radius / d;
  }
}

export const weapons = [
  ['cannon', 'Güverte Topu', 'Hızlı ve isabetli tekli atış.', 16, 0.31],
  ['harpoon', 'Zıpkın', 'Bir sıradaki dört hedefi deler.', 30, 0.54],
  ['boomerang', 'Bumerang', 'Dönüş yolunda tekrar vurur.', 20, 0.5],
  ['bomb', 'Misket Bombası', 'Hedefte patlar, çevreye de hasar verir.', 36, 0.68],
  ['bubble', 'Köpük Atar', 'Üç baloncukla yakın mesafede güçlüdür.', 11, 0.46],
  ['ice', 'Kutup Nefesi', 'Temas ettiği düşmanları yavaşlatır.', 20, 0.36],
].map(([icon, name, desc, damage, period]) => ({ icon, name, desc, damage, period }));

// Rank caps also determine when an item leaves the draft pool.
export const upgrades = [
  ['punch', 'fist', 'Çelik Yumruk', 'Tüm silahların hasarı %25 artar.', 5],
  ['speed', 'boot', 'Rüzgâr Gibi', 'Hareket hızın %15 artar.', 3],
  ['haste', 'bolt', 'Seri Atış', 'Atış hızın %22 artar.', 4],
  ['life', 'heart', 'Can Simidi', 'Azami canın 25 artar, 40 can yenilersin.', 4],
  ['pull', 'magnet', 'Mıknatıs', 'Toplama alanın 1,4 metre genişler.', 3],
  ['shell', 'shield', 'Kalın Kabuk', 'Aldığın hasar %15 azalır.', 3],
  ['crit', 'star', 'Tam İsabet', 'Kritik vuruş ihtimalin 12 puan artar.', 4],
  ['luck', 'clover', 'Şans Yaprağı', 'Kalp, ıspanak ve altın bulma şansın artar.', 3],
  ['pierce', 'harpoon', 'Delici Atış', 'Atışların bir düşmanı daha deler.', 3],
  ['freeze', 'ice', 'Buz Kırığı', 'Vuruşların yavaşlatma ihtimali 28 puan artar.', 3],
  ['focus', 'compass', 'Keskin Nişan', 'Mermi hızı %20, hasar %15 artar.', 3],
  ['gold', 'coin', 'Ganimet', 'Şimdi 15 altın kazan. Düşen altınlar +1 verir.', 3],
  ['anchor', 'anchor', 'Döner Çapa', 'Çevrende dönen bir çapa daha kazanırsın.', 4, 1],
  ['flame', 'fire', 'Köz', 'Vuruşların 3 saniye boyunca yakar.', 3, 1],
  ['wave', 'wave', 'Gelgit', 'Çevrende itici bir dalga yaratır. Her rütbede güçlenir.', 3, 1],
  ['watch', 'clock', 'Hızlı Saat', 'Ispanak gücü %35 hızlı dolar.', 3, 1],
  ['regain', 'spinach', 'Taze Ispanak', 'Her 8 düşmanda 4 can yenilersin.', 3, 1],
  ['ricochet', 'boomerang', 'Sekme', 'Mermilerin bir hedefe daha seker.', 3, 1],
  ['mine', 'bomb', 'Derinlik Mayını', 'Kalabalığa otomatik bomba atarsın. Her rütbede hızlanır.', 3, 1],
  ['fish', 'fish', 'Uçan Balık', 'Ek bir güdümlü balık düzenli olarak hedef arar.', 3, 1],
  ['guard', 'bubble', 'Köpük Kalkanı', 'Her 12 saniyede bir darbeyi engeller. Rütbeyle hızlanır.', 3, 1],
  ['double', 'cannon', 'Çifte Yaylım', 'Her atışına %60 hasarlı bir mermi ekler.', 2, 2],
  ['gem', 'gem', 'Kristal Ustası', 'Deneyim kazancın %50 artar. Tüm kristalleri çekersin.', 1, 2],
  ['blast', 'skull', 'Zincir Tepkisi', 'Düşen her düşman etrafına patlama hasarı verir.', 2, 2],
  ['fury', 'spinach', 'Demir İrade', 'Ispanak gücün 2 saniye daha uzun sürer.', 2, 2],
  ['surge', 'bolt', 'Fırtına', 'Her altıncı atışta çevrene 12 mermi fırlatırsın.', 1, 2],
].map(([id, icon, name, desc, cap, rarity = 0]) => ({ id, icon, name, desc, cap, rarity }));

const roles = {
  chase: [1, 1, 1],
  dash: [0.88, 0.93, 0.92],
  shoot: [0.89, 0.95, 0.96],
  tank: [2.08, 0.64, 1.21],
  split: [1.28, 0.88, 1],
  orbit: [0.9, 1.25, 0.92],
};
const groups = () => Array.from({ length: 6 }, () => []);
const bosses = groups(),
  pools = groups();
creatures.forEach((c, i) => (c.boss ? bosses : pools)[Math.floor(i / 10)].push(i));

export function bossForStage(stage) {
  const captains = bosses[Math.floor((stage - 1) / 25)];
  // The first captain in each biome guards the opening islands.
  const island = Math.floor(((stage - 1) % 25) / 5);
  return island === 4 ? captains[captains.length - 1] : captains[island % captains.length];
}

export class Run {
  constructor(stage, stats = {}, weapon = 0, emit = () => {}) {
    this.stage = clamp(Math.floor(stage), 1, 150);
    this.region = Math.floor((this.stage - 1) / 25);
    this.local = (this.stage - 1) % 5;
    this.emit = emit;
    this.weapon = weapons[weapon] ? weapon : 0;
    this.stats = {};
    for (const key of ['damage', 'hp', 'speed', 'rate', 'magnet', 'armor', 'crit', 'luck'])
      this.stats[key] = clamp(Number(stats[key]) || 0, 0, 20);
    const hp = 100 + this.stats.hp * 8;
    this.player = {
      x: 0,
      z: 0,
      yaw: 0,
      hp,
      maxHp: hp,
      flash: 0,
      invul: 0,
      power: 0,
      moving: false,
      firing: 0,
      guard: false,
    };
    this.enemies = [];
    this.shots = [];
    this.drops = [];
    this.warnings = [];
    this.zones = [];
    this.gold = 0;
    this.kills = 0;
    this.wave = 1;
    this.level = 1;
    this.xp = 0;
    this.nextXp = 4;
    this.result = null;
    this.offers = null;
    this.skillReady = 0.5;
    this.boss = null;
    this.ranks = Object.fromEntries(upgrades.map((u) => [u.id, 0]));
    this.time = 0;
    this.attack = 0;
    this.spawn = 0.3;
    this.burst = 0;
    this.clock = { guard: 0, mine: 0, fish: 0, wave: 0, storm: 6 };
    this.volley = 0;
    this.setWave();
    // Mix native species without repeating an identical roster within a locale.
    const pool = pools[this.region],
      n = pool.length;
    this.roster = Array.from({ length: 6 }, (_, i) => pool[(this.stage - 1 + i * 5) % n]);
    if (this.stage === 1)
      this.roster.sort((a, b) => Number(creatures[b].role === 'chase') - Number(creatures[a].role === 'chase'));
    this.bossIndex = bossForStage(this.stage);
    this.difficulty = 1 + 0.055 * (this.stage - 1);
    this.scale = 1 + (this.stage - 1) / 149;
  }

  setWave() {
    this.duration = 17 + this.wave + this.local + Math.min(4, this.region);
    this.timeLeft = this.duration;
  }
  skill() {
    if (this.result || this.offers || this.skillReady < 1 || this.player.power > 0) return false;
    const p = this.player;
    this.skillReady = 0;
    p.power = 4 + 2 * this.ranks.fury;
    p.invul = p.power;
    this.emit('skill', p.x, p.z, p.power);
    this.explode(p.x, p.z, 4.3, this.damage() * 2.4, true);
    for (const s of this.shots) if (s.enemy) s.life = 0;
    return true;
  }
  damage() {
    const r = this.ranks;
    return (
      (1 + this.stats.damage * 0.08) * (1 + r.punch * 0.25 + r.focus * 0.15) * (this.player.power > 0 ? 1.45 : 1) * 16
    );
  }

  draft() {
    const p = this.player,
      st = this.stats;
    if (this.xp < this.nextXp || this.result || this.offers) return;
    this.xp -= this.nextXp;
    this.nextXp += 2;
    this.level++;
    const pool = upgrades.filter((u) => {
      if (this.ranks[u.id] >= u.cap) return false;
      if (u.id === 'shell' && this.stats.armor * 0.025 + this.ranks.shell * 0.15 >= 0.65) return false;
      if (u.id === 'freeze' && this.weapon === 5) return false;
      // Returning blades already pierce and bombs detonate on first contact.
      if ((u.id === 'pierce' || u.id === 'ricochet') && (this.weapon === 2 || this.weapon === 3)) return false;
      return true;
    });
    if (!pool.length) {
      this.heal(20);
      return;
    }
    this.offers = [];
    for (let i = 0; i < 3 && pool.length; i++) {
      const luck = st.luck * 0.02 + this.ranks.luck * 0.1;
      const roll = rnd() / (1 + luck);
      let rarity = roll < 0.09 ? 2 : roll < 0.4 ? 1 : 0;
      if (this.level % 4 === 0 && i === 0) rarity = 2;
      const group = pool.filter((u) => u.rarity === rarity);
      let card = pick(group.length ? group : pool);
      if (i === 2 && p.hp < p.maxHp * 0.32)
        card = pool.find((u) => u.id === 'life') || pool.find((u) => u.id === 'regain') || card;
      pool.splice(pool.indexOf(card), 1);
      this.offers.push({ ...card, rank: this.ranks[card.id] + 1 });
    }
    this.emit('level', p.x, p.z, this.level);
  }
  choose(i) {
    const u = this.offers?.[i];
    if (!u || this.result) return false;
    this.offers = null;
    this.ranks[u.id]++;
    if (u.id === 'life') {
      this.player.maxHp += 25;
      this.heal(40);
    }
    if (u.id === 'anchor') this.addAnchor();
    if (u.id === 'gold') this.gold += 15;
    if (u.id === 'gem') for (const d of this.drops) if (d.kind === 'gem') d.pull = true;
    this.player.invul = Math.max(this.player.invul, 0.48);
    return true;
  }

  spawnEnemy(index, x, z, boss = false, baby = false) {
    const role = baby ? 'chase' : creatures[index].role;
    const [hp, move, size] = roles[role] || roles.chase;
    const elite = !baby && !boss && this.local === 3 && rnd() < 0.19;
    const maxHp = Math.round(
      (boss ? 476 + this.local * 41 : (22 + this.wave * 3) * hp * (elite ? 1.8 : baby ? 0.38 : 1)) * this.difficulty,
    );
    const o = {
      x,
      z,
      index,
      role: boss ? 'boss' : role,
      boss,
      baby,
      elite,
      scale: boss ? 1.92 : size * (baby ? 0.6 : elite ? 1.3 : 1),
      maxHp,
      hp: maxHp,
      yaw: 0,
      aim: 0,
      tell: 0,
      speed: (boss ? 0.85 : move * (baby ? 1.28 : 1)) * (1.12 + 0.6 * (this.scale - 1) + 0.11 * this.wave),
      flash: 0,
      slow: 0,
      fire: 0,
      burnTick: 0,
      wind: 0,
      charge: 0,
      pattern: 0,
      cd: boss ? 1.9 : 1.3 + rnd() * 1.6,
      side: rnd() < 0.5 ? -1 : 1,
      age: 0,
    };
    o.r = o.scale * 0.45;
    inside(o, 10 - o.r);
    o.yaw = bearing(o, this.player);
    this.enemies.push(o);
    return o;
  }
  spawnGroup(boss = false) {
    const p = this.player,
      amount = boss ? 1 : this.local === 1 || this.burst > 0 ? 2 : 1;
    let a = rnd() * TAU;
    for (let j = 0; j < 12 && hypot(p.x + sin(a) * 6, p.z + cos(a) * 6) > 9; j++) a += 2.4;
    const n = Math.min(this.roster.length, 1 + this.wave + Math.min(2, this.local) + Number(this.stage > 5));
    for (let i = 0; i < amount; i++) {
      const index = boss
        ? this.bossIndex
        : this.time < 3 && this.stage === 1
          ? this.roster[0]
          : pick(this.roster.slice(0, n));
      let pos;
      for (let t = 0; t < 12; t++) {
        const ang = a + i * 0.28 + t * 2.4;
        const d = 5.15 + rnd() * 1.8;
        pos = { x: p.x + sin(ang) * d, z: p.z + cos(ang) * d };
        if (hypot(pos.x, pos.z) < 9 && this.enemies.every((e) => distance(pos, e) > 1.2)) break;
      }
      if (hypot(pos.x, pos.z) > 9) pos = { x: p.x * 0.25 + sin(a) * 5, z: p.z * 0.25 + cos(a) * 5 };
      if (distance(p, pos) < 4) pos = { x: -p.x * 0.56, z: -p.z * 0.56 };
      const e = this.spawnEnemy(index, pos.x, pos.z, boss);
      if (boss) {
        this.boss = e;
        this.emit('boss', e.x, e.z, index);
      }
    }
  }
  director(dt) {
    if (!this.boss) {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (!this.timeLeft) {
        for (const d of this.drops) d.pull = true;
        if (this.wave === 3) {
          this.spawnGroup(true);
          this.spawn = 4.5;
        } else {
          this.wave++;
          this.setWave();
          this.spawn = 1.3;
          this.heal(6);
          this.emit('wave', this.player.x, this.player.z, this.wave);
        }
      }
    }
    if (!this.boss && this.local === 2 && this.timeLeft % 9 < 2) this.burst = 0.3;
    this.spawn -= dt;
    this.burst -= dt;
    if (this.spawn <= 0) {
      const limit = this.boss ? 6 : Math.min(25, 10 + this.wave * 3 + this.region);
      if (this.enemies.length < limit) this.spawnGroup();
      const delay = (0.93 - this.wave * 0.106 - (this.scale - 1) * 0.135) * (this.local === 1 ? 1.68 : 1);
      this.spawn = this.boss ? 4.5 : delay * (0.92 + rnd() * 0.16);
    }
    // The fifth stop in each route has tides of falling stars.
    if (this.local === 4 && this.clock.storm === 0 && !this.boss) {
      this.clock.storm = 6;
      this.addZone(this.player.x, this.player.z, 1.4, 1.4);
    }
  }
  nearest(pos, exclude = null) {
    let best = null,
      d = Infinity;
    for (const e of this.enemies) {
      if (e.hp <= 0 || exclude?.has(e)) continue;
      const dist = distance(pos, e) - e.r;
      if (dist < d) {
        best = e;
        d = dist;
      }
    }
    return best;
  }
  shot(src, kind, yaw, speed, damage, size, extra = {}) {
    this.shots.push({
      kind,
      x: src.x,
      z: src.z,
      y: 0.66,
      yaw,
      speed,
      damage,
      size,
      life: 1.5,
      age: 0,
      enemy: false,
      pierce: 0,
      bounce: 0,
      hits: new Set(),
      ...extra,
    });
  }
  addAnchor() {
    this.shot(this.player, 'anchor', 0, 0, 0, 0.27, { life: Infinity, orbit: this.ranks.anchor });
  }
  attackPlayer() {
    const p = this.player,
      target = this.nearest(p),
      r = this.ranks;
    if (!target) return;
    const w = weapons[this.weapon],
      a = bearing(p, target),
      dmg = this.damage() / 16;
    p.yaw = a;
    if (!this.attack) {
      p.firing = 0.14;
      this.attack = w.period / (1 + this.stats.rate * 0.04) / (1 + r.haste * 0.22) / (p.power > 0 ? 1.55 : 1);
      this.emit('shoot', p.x, p.z, this.weapon);
      const count = this.weapon === 4 ? 3 : 1;
      for (let i = 0; i < count + r.double; i++) {
        const bonus = i >= count;
        const side = i % 2 === 0 ? 1 : -1;
        const yaw = a + (bonus ? side * 0.12 : count > 1 ? (i - 1) * 0.19 : 0);
        const speed = (this.weapon === 1 ? 16 : this.weapon === 3 ? 9 : 11) * (1 + 0.2 * r.focus);
        this.shot(p, w.icon, yaw, speed, w.damage * dmg * (bonus ? 0.6 : 1), this.weapon === 3 ? 0.26 : 0.19, {
          pierce: (this.weapon === 1 ? 3 : 0) + r.pierce,
          bounce: r.ricochet,
          range: distance(target, p),
        });
      }
      if (r.surge && ++this.volley % 6 === 0)
        for (let i = 0; i < 12; i++) this.shot(p, 'fire', a + (i * TAU) / 12, 9, 16 * dmg, 0.16);
    }
    if (r.mine && !this.clock.mine) {
      this.clock.mine = 4.2 / r.mine;
      let best = target,
        n = 0;
      for (const e of this.enemies) {
        let hits = 0;
        for (const b of this.enemies) if (distance(e, b) < 2.3) hits++;
        if (hits > n) {
          best = e;
          n = hits;
        }
      }
      this.shot(p, 'bomb', bearing(p, best), 8, 37 * dmg, 0.26, { range: distance(p, best) });
    }
    if (r.fish && !this.clock.fish) {
      this.clock.fish = 2;
      for (let i = 0; i < r.fish; i++) this.shot(p, 'fish', a + (i - 1) * 0.8, 8, dmg * 25, 0.24, { homing: true });
    }
    if (r.wave && !this.clock.wave) {
      this.clock.wave = 6 - r.wave * 0.6;
      this.explode(p.x, p.z, 2.5 + r.wave * 0.4, dmg * 22 * r.wave, true);
    }
  }
  heal(amount) {
    const p = this.player,
      n = Math.min(amount, p.maxHp - p.hp);
    if (n <= 0 || p.hp <= 0) return;
    p.hp += n;
    this.emit('heal', p.x, p.z, n);
  }
  hurt(base) {
    const p = this.player;
    if (p.invul > 0 || p.hp <= 0) return;
    if (p.guard) {
      p.guard = false;
      p.invul = 0.85;
      this.clock.guard = 12 / this.ranks.guard;
      this.emit('slow', p.x, p.z, 1.35);
      return;
    }
    const dmg = Math.max(
      1,
      Math.round(
        base *
          (1 + 0.017 * (this.stage - 1)) *
          (1 - Math.min(0.65, this.stats.armor * 0.025 + this.ranks.shell * 0.15)),
      ),
    );
    p.hp = Math.max(0, p.hp - dmg);
    p.flash = 0.24;
    p.invul = 0.78;
    this.emit('hurt', p.x, p.z, dmg);
  }
  strike(e, amount, kind = '') {
    if (e.hp <= 0) return;
    const r = this.ranks,
      proc = kind !== 'dot' && kind !== 'blast';
    const crit = proc && rnd() < 0.05 + 0.02 * this.stats.crit + 0.12 * r.crit;
    const dmg = Math.max(1, Math.round(amount * (crit ? 2 : 1)));
    e.hp -= dmg;
    e.flash = 0.095;
    this.emit(crit ? 'crit' : 'hit', e.x, e.z, dmg);
    if (!proc || e.hp <= 0) return;
    if (kind === 'ice' || rnd() < r.freeze * 0.28) {
      if (e.slow <= 0) this.emit('slow', e.x, e.z, e.r);
      e.slow = 1.7;
    }
    if (r.flame) e.fire = 3;
  }
  explode(x, z, r, damage, push = false, kind = 'bomb') {
    this.emit('boom', x, z, r);
    for (const e of this.enemies) {
      if (e.hp <= 0 || hypot(e.x - x, e.z - z) > r + e.r) continue;
      this.strike(e, damage, kind);
      if (push && !e.boss) {
        const a = Math.atan2(e.x - x, e.z - z);
        e.x += sin(a) * 1.7;
        e.z += cos(a) * 1.7;
        inside(e, 10 - e.r);
        e.slow = 1.2;
      }
    }
  }
  moveShots(dt) {
    const p = this.player;
    for (const s of this.shots) {
      if (s.life <= 0) continue;
      s.age += dt;
      s.life -= dt;
      if (s.orbit) {
        const a = 3.75 * this.time + (TAU * s.orbit) / this.ranks.anchor;
        s.x = p.x + sin(a) * 1.8;
        s.z = p.z + cos(a) * 1.8;
        s.yaw = a;
        s.damage = this.damage() * 0.87;
        if (s.age > 0.36) {
          s.age = 0;
          s.hits.clear();
        }
      } else {
        if (s.homing) {
          const target = this.nearest(s, s.hits);
          if (target) {
            const delta = bearing(s, target) - s.yaw;
            s.yaw += clamp(Math.atan2(sin(delta), cos(delta)), -dt * 9, dt * 9);
          }
        }
        if (s.kind === 'boomerang' && (s.returning || s.age >= 0.52 || hypot(s.x, s.z) > 10.5)) {
          if (!s.returning) {
            s.hits.clear();
            s.returning = true;
          }
          s.yaw = bearing(s, p);
          if (distance(s, p) < 0.42) {
            s.life = 0;
            continue;
          }
        }
        s.x += sin(s.yaw) * s.speed * dt;
        s.z += cos(s.yaw) * s.speed * dt;
        if (s.kind === 'bomb') {
          const f = Math.min(1, (s.age * s.speed) / Math.max(0.01, s.range));
          s.y = 0.7 + sin(f * Math.PI) * 1.3;
          if (f === 1) {
            this.explode(s.x, s.z, 1.8, s.damage);
            s.life = 0;
            continue;
          }
        }
        if (hypot(s.x, s.z) > 11) {
          s.life = 0;
          continue;
        }
      }
      if (s.enemy) {
        if (distance(s, p) < 0.39 + s.size) {
          this.hurt(s.damage);
          s.life = 0;
        }
        continue;
      }
      for (const e of this.enemies) {
        if (e.hp <= 0 || s.hits.has(e) || distance(s, e) > s.size + e.r) continue;
        if (s.kind === 'bomb') {
          this.explode(s.x, s.z, 1.8, s.damage);
          s.life = 0;
          break;
        }
        this.strike(e, s.damage, s.kind);
        s.hits.add(e);
        if (s.orbit || s.kind === 'boomerang') continue;
        if (s.pierce > 0) {
          s.pierce--;
          continue;
        }
        if (s.bounce > 0) {
          const next = this.nearest(s, s.hits);
          if (next && distance(next, s) < 5) {
            s.yaw = bearing(s, next);
            s.life = Math.max(0.6, s.life);
            s.bounce--;
            break;
          }
        }
        s.life = 0;
        break;
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
  }
  addZone(x, z, r, period) {
    const zone = { x, z, r, period, remaining: period };
    inside(zone, 10);
    this.zones.push(zone);
  }
  hazards(dt) {
    this.warnings.length = 0;
    for (const zone of this.zones) {
      zone.remaining -= dt;
      const { x, z, r, period, remaining } = zone;
      if (remaining > 0) {
        this.warnings.push({ x, z, r, yaw: 0, length: 0, progress: 1 - remaining / period });
      } else {
        this.emit('boom', x, z, r);
        if (distance(zone, this.player) < r + 0.18) this.hurt(13);
      }
    }
    this.zones = this.zones.filter((z) => z.remaining > 0);
  }
  windUp(e, pattern, duration) {
    e.wind = duration;
    e.windTotal = duration;
    e.move = pattern;
    e.aim = e.yaw = bearing(e, this.player);
    e.length = pattern === 'rush' ? Math.min(e.boss ? 7 : 5.6, distance(this.player, e) + 1.2) : 6;
  }
  release(e) {
    const p = this.player,
      boss = e.boss;
    e.cd = boss ? 1.8 - this.region * 0.11 : 3.25 + rnd() * 0.8;
    const profile = Math.floor(e.index / 6);
    const volley = (count, step, offset = 0, velocity = 3.7) => {
      for (let i = 0; i < count; i++) {
        const a = e.aim + (i - (count - 1) * 0.5) * step + offset;
        this.shot(e, boss ? (profile % 2 ? 'ice' : 'fire') : 'fish', a, velocity, boss ? 12 : 9, boss ? 0.25 : 0.19, {
          enemy: true,
          life: 4,
        });
      }
    };
    switch (e.move) {
      case 'rush':
        e.charge = e.length;
        if (boss && profile >= 4) volley(4, 0.58, Math.PI);
        break;
      case 'rain': {
        const n = 2 + (profile % 4);
        this.addZone(p.x, p.z, 1.56, 1.25);
        for (let i = 0; i < n; i++) {
          const a = e.aim + (i * TAU) / n,
            r = 2.65 + (i % 2) * 0.6;
          this.addZone(p.x + sin(a) * r, p.z + cos(a) * r, 1.24, 1.43 + i * 0.08);
        }
        break;
      }
      case 'wheel':
        volley(8 + profile, TAU / (8 + profile), e.pattern * 0.25, 3.4);
        if (profile >= 6) volley(6, TAU / 6, 0, 2.2);
        break;
      case 'roar':
        this.addZone(e.x, e.z, 3.4, 1);
        for (let i = 0; i < 2 && this.enemies.length < 10; i++) {
          const a = e.aim + Math.PI + (i - 0.5);
          this.spawnEnemy(pick(this.roster), e.x + sin(a) * 1.4, e.z + cos(a) * 1.4, false, true);
        }
        break;
      case 'fan':
        volley(3 + 2 * (profile % 3), 0.235, 0, 4.4);
        if (profile >= 3) volley(2, 0.36, 0, 3.1);
        break;
      default:
        volley(1, 0);
    }
    e.pattern++;
  }

  advanceEnemies(dt) {
    const p = this.player;
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      e.age += dt;
      decay(e, ['flash', 'slow', 'fire', 'burnTick', 'cd'], dt);
      if (e.fire && !e.burnTick) {
        this.strike(e, this.damage() * 0.21 * this.ranks.flame, 'dot');
        e.burnTick = 0.56;
        if (e.hp <= 0) continue;
      }
      const a = bearing(e, p),
        d = distance(e, p);
      let move = a,
        speed = e.speed * (e.slow > 0 ? (e.boss ? 0.68 : 0.42) : 1);
      e.tell = 0;
      if (e.wind > 0) {
        speed = 0;
        e.wind = Math.max(0, e.wind - dt);
        if (e.wind === 0) this.release(e);
        else {
          e.tell = clamp(1 - e.wind / e.windTotal, 0.01, 1);
          const line = ['rush', 'fan', 'shot'].includes(e.move);
          this.warnings.push({
            x: e.x,
            z: e.z,
            yaw: e.aim,
            length: line ? e.length : 0,
            r: e.move === 'rush' ? e.r : line ? 0.14 : e.r * 1.5,
            progress: e.tell,
          });
        }
      } else if (e.charge > 0) {
        move = e.aim;
        speed = Math.min(e.boss ? 9 : 8, e.charge / dt);
        e.charge = Math.max(0, e.charge - speed * dt);
      } else {
        e.yaw = a;
        if (e.boss) {
          if (!e.cd && d < 7.5) {
            // Each captain has a unique sequence; below half health the cycle accelerates.
            const book = [
              ['fan', 'rush', 'fan', 'wheel'],
              ['rain', 'rush', 'fan', 'rain'],
              ['wheel', 'roar', 'fan', 'rush'],
              ['rush', 'rain', 'rush', 'wheel'],
              ['roar', 'fan', 'wheel', 'rain'],
              ['rain', 'wheel', 'fan', 'wheel'],
              ['rush', 'roar', 'rain', 'rush'],
              ['fan', 'wheel', 'roar', 'fan'],
              ['rain', 'rush', 'wheel', 'roar'],
              ['wheel', 'rush', 'rain', 'fan', 'roar'],
            ][Math.floor(e.index / 6)];
            const pattern = book[e.pattern % book.length];
            this.windUp(e, pattern, pattern === 'rush' ? 0.97 : 0.72);
            speed = 0;
          } else if (e.hp < e.maxHp * 0.5) {
            e.cd = Math.max(0, e.cd - dt * 0.38);
            speed *= 1.24;
          }
        } else if (e.role === 'shoot') {
          if (!e.cd && d < 5.9) {
            this.windUp(e, 'shot', 0.8);
            speed = 0;
          } else if (d < 4.6) {
            move = a + e.side * (d < 3 ? 2.4 : 1.45);
            speed *= 0.68;
          }
        } else if (e.role === 'dash' && !e.cd && d < 5.3) {
          this.windUp(e, 'rush', 0.82);
          speed = 0;
        } else if (e.role === 'orbit' && d > 1.8) {
          move += e.side * (0.8 + 0.32 * sin(e.age * 2.4));
        }
      }
      e.x += sin(move) * speed * dt;
      e.z += cos(move) * speed * dt;
      inside(e, 10 - e.r);
    }
    // Keep silhouettes readable. Heavy captains displace smaller enemies.
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.hp <= 0) continue;
      for (let j = 0; j < i; j++) {
        const f = this.enemies[j];
        if (f.hp <= 0) continue;
        const dx = e.x - f.x,
          dz = e.z - f.z,
          min = e.r + f.r;
        if (Math.abs(dx) >= min || Math.abs(dz) >= min) continue;
        const d = hypot(dx, dz);
        if (d >= min) continue;
        const n = ((min - d) * Math.min(1, dt * 20)) / (d || 1);
        const push = e.wind ? 0 : f.wind ? 1 : f.r / (e.r + f.r);
        e.x += n * dx * push;
        e.z += n * dz * push;
        if (!f.wind) {
          f.x -= n * dx * (1 - push);
          f.z -= n * dz * (1 - push);
          inside(f, 10 - f.r);
        }
      }
      inside(e, 10 - e.r);
      if (distance(e, p) < e.r + 0.36 && e.age > 0.36) this.hurt(e.boss ? 16 : e.role === 'tank' ? 13 : 9);
    }
  }

  drop(e, kind, value) {
    const a = rnd() * TAU,
      r = kind === 'gem' ? 0 : 0.55;
    const d = { kind, x: e.x + sin(a) * r, z: e.z + cos(a) * r, value, pull: false, age: 0 };
    inside(d, 9.6);
    this.drops.push(d);
  }
  reap() {
    // Resolve chains once per body, even if one explosion fells another enemy.
    let defeated = false,
      dead;
    do {
      dead = this.enemies.filter((e) => e.hp <= 0);
      if (dead.length === 0) break;
      this.enemies = this.enemies.filter((e) => e.hp > 0);
      for (const e of dead) {
        this.kills++;
        this.emit('kill', e.x, e.z, e.index);
        if (this.ranks.regain && this.kills % 8 === 0) this.heal(4 * this.ranks.regain);
        if (e.boss) {
          defeated = true;
          continue;
        }
        if (e.role === 'split' && !e.baby && this.enemies.length < 24) {
          for (const dir of [-1, 1]) this.spawnEnemy(e.index, e.x + dir * 0.5, e.z, false, true);
        }
        const luck = 1 + this.stats.luck * 0.02 + this.ranks.luck * 0.35;
        if (!e.baby || rnd() < 0.55) this.drop(e, 'gem', e.elite ? 3 : 1);
        const chance = rnd() / luck;
        if (chance < 0.024) this.drop(e, 'spinach', 0.35);
        else if (chance < 0.052) this.drop(e, 'heart', 13);
        else if (chance < 0.235) this.drop(e, 'coin', 2 + this.ranks.gold + Math.floor(this.stage / 28));
        if (this.ranks.blast && !e.baby)
          this.explode(e.x, e.z, 1.55, this.damage() * 0.65 * this.ranks.blast, false, 'blast');
      }
    } while (this.ranks.blast);
    if (defeated && this.player.hp > 0) {
      for (const d of this.drops) if (d.kind === 'coin') this.gold += d.value;
      this.boss = null;
      this.gold += 45 + Math.round(this.stage * 1.15);
      this.finish('win');
    }
  }
  collect(dt) {
    const p = this.player;
    const radius = 1.8 + this.stats.magnet * 0.15 + this.ranks.pull * 1.4;
    this.drops = this.drops.filter((d) => {
      d.age += dt;
      const r = distance(d, p);
      if (r < radius || d.age > 17 || this.drops.length > 42) d.pull = true;
      if (!d.pull) return true;
      if (r > 0.52) {
        const f = Math.min(1, (dt * (11 + Math.min(12, r))) / r);
        d.x += (p.x - d.x) * f;
        d.z += (p.z - d.z) * f;
        return true;
      }
      if (d.kind === 'heart') this.heal(d.value);
      if (d.kind === 'spinach') this.skillReady = Math.min(1, this.skillReady + d.value);
      if (d.kind === 'coin') this.gold += d.value;
      if (d.kind === 'gem') this.xp += d.value * (1 + 0.5 * this.ranks.gem);
      this.emit('pickup', d.x, d.z, d.kind);
      return false;
    });
  }
  finish(result) {
    if (this.result) return;
    this.result = result;
    this.offers = null;
    this.emit(result, this.player.x, this.player.z, this.gold);
  }
  step(dt, dx = 0, dz = 0) {
    if (this.result || this.offers || !Number.isFinite(dt) || dt <= 0) return;
    const p = this.player,
      r = this.ranks;
    const speed = 4.1 * (1 + 0.02 * this.stats.speed) * (1 + 0.15 * r.speed);
    const len = hypot(dx, dz);
    p.moving = len > 0.03;
    // Prevent tunnelling even if the display falls below 30 frames per second.
    const steps = Math.ceil(Math.min(dt, 0.25) * 60);
    dt = Math.min(dt, 0.25) / steps;
    for (let i = 0; i < steps; i++) {
      this.time += dt;
      decay(p, ['flash', 'invul', 'power', 'firing'], dt);
      decay(this.clock, ['mine', 'wave', 'guard', 'fish', 'storm'], dt);
      this.attack = Math.max(0, this.attack - dt);
      if (r.guard && !this.clock.guard) p.guard = true;
      if (!p.power) this.skillReady = Math.min(1, this.skillReady + (dt * (1 + r.watch * 0.35)) / 20);
      if (p.moving) {
        p.x += (dx * speed * dt) / Math.max(1, len);
        p.z += (dz * speed * dt) / Math.max(1, len);
        inside(p, 9.36);
        if (!p.firing) p.yaw = Math.atan2(dx, dz);
      }
      this.director(dt);
      this.hazards(dt);
      this.advanceEnemies(dt);
      this.attackPlayer();
      this.moveShots(dt);
      this.reap();
      if (p.hp <= 0) this.finish('lose');
      if (this.result) return;
      this.collect(dt);
      this.draft();
      if (this.offers) return;
    }
  }
}
