import { Run, weapons, upgrades } from '../www/js/combat.js';
import assert from 'node:assert/strict';
let seed = 1024;
Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
let total = 0,
  won = 0;
const asked = new Set();
const runTest = (stage, weapon, s, method = 1, best = false) => {
  const stats = Object.fromEntries(
    ['hp', 'damage', 'speed', 'rate', 'armor', 'magnet', 'luck', 'crit'].map((k) => [k, s]),
  );
  let seen = new Set(),
    maxE = 0,
    maxS = 0,
    maxD = 0,
    maxW = 0;
  let run = new Run(stage, stats, weapon, (t, x, z, v) => {
    assert(Number.isFinite(x + z));
    seen.add(t);
  });
  const unit = 1 / 30;
  let dx = 0,
    dz = 0;
  for (let i = 0; i < 180 / unit && !run.result; i++) {
    if (run.offers) {
      let priority =
        'dual evolve burstfire stormshot splash heavy fan firebrand frostbite precision seek venom shatter breaker cross rear nova siphon ember leech range reserve blast double surge punch anchor flame haste ricochet mine fish crit pierce focus regain life speed watch luck pull shell gold wave guard fury gem freeze'.split(
          ' ',
        );
      const offers = run.offers;
      assert(offers.length > 0 && offers.length <= 3);
      assert.equal(new Set(offers.map((o) => o.id)).size, offers.length);
      for (let o of offers) asked.add(o.id);
      let chosen = best
        ? offers.reduce((a, c, n) => (priority.indexOf(offers[a].id) > priority.indexOf(c.id) ? n : a), 0)
        : Math.floor(Math.random() * offers.length);
      run.choose(chosen);
    }
    if (method && run.skillReady === 1 && (!run.boss || run.enemies.length > 0)) run.skill();
    const a = run.time * 0.54;
    if (method === 1) {
      dx = Math.cos(a);
      dz = Math.sin(a);
    }
    if (method === 2) {
      dx = Math.sin(a) * 5 - run.player.x;
      dz = Math.cos(a) * 5 - run.player.z;
    }
    run.step(unit, dx, dz);
    for (let v of [run.player.x, run.player.z, run.player.hp, run.xp, run.nextXp, run.timeLeft, run.skillReady])
      assert(Number.isFinite(v));
    maxE = Math.max(run.enemies.length, maxE);
    maxS = Math.max(run.shots.length, maxS);
    maxD = Math.max(run.drops.length, maxD);
    maxW = Math.max(run.warnings.length, maxW);
  }
  assert(run.result, [stage, weapon, s, run.player.hp, run.enemies.length].join('/'));
  total++;
  won += run.result === 'win';
  return {
    stage,
    s,
    weapon,
    method,
    result: run.result,
    h: run.player.hp,
    t: Math.round(run.time),
    gold: run.gold,
    kills: run.kills,
    lvl: run.level,
    maxE,
    maxS,
    maxD,
    maxW,
  };
};
let coins = 0,
  s = 0,
  attempts = 0,
  results = [],
  lost = [];
const stages=process.env.STAGES?process.env.STAGES.split(",").map(Number):Array.from({length:150},(_,i)=>i+1);
for (const i of stages) {
  while (s < 20 && coins >= 8 * (50 + 25 * s)) {
    coins -= 8 * (50 + 25 * s);
    s++;
  }
  if(process.env.STAGES) s=Math.min(20, Math.floor((i-1)/7));
  let result;
  let successes = 0;
  do {
    result = runTest(i, attempts % 6, s, 2, true);
    attempts++;
    results.push(result);
    if(process.env.STAGES || (result.result==="win" && i%10===0)) console.log("progress",result);
    coins += result.gold;
    if (result.result !== 'win') lost.push(result);
    if (++successes > 8) break;
  } while (result.result !== 'win');
}
assert.equal(won, stages.length);
if(!process.env.STAGES) assert.equal(asked.size, upgrades.length);
console.table(lost.slice(-12));
console.table(results.filter((r) => r.stage % 10 === 0 && r.result === 'win'));
console.log({ attempts, s, coins, won, lost: lost.length });
