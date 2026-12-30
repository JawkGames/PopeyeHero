import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Run, upgrades, weapons } from '../www/js/combat.js';
import { makeIsland, islands } from '../www/js/islands.js';
import { makeEnemy, creatures } from '../www/js/creatures.js';
import { outfits } from '../www/js/hero.js';

function inspect(root) {
  let faces = 0;
  root.userData.animate(1, true);
  root.traverse((m) => {
    if (!m.isMesh) return;
    let g = m.geometry;
    assert(g.attributes.position.array.every(Number.isFinite));
    if (g.index) assert(g.index.array.every((v) => v < g.attributes.position.count));
    faces += (g.index?.count || g.attributes.position.count) / 3;
  });
  assert(faces > 0);
  return faces;
}
const enemyCount = creatures.map((e, i) => inspect(makeEnemy(i)));
assert.equal(creatures.length, 88);
assert.equal(creatures.filter((c) => c.boss).length, 33);
assert.equal(weapons.length, 10);
assert.equal(upgrades.length, 76);
assert.equal(outfits.length, 8);
assert.equal(islands.length, 30);
for (let { icon } of [...weapons, ...upgrades]) assert(fs.existsSync('www/art/' + icon + '.webp'));
for(let i=75;i<88;i++)assert(fs.existsSync('www/art/mob'+i+'.webp'));
for(let track of ['captain-entry','captain-battle'])assert(fs.statSync('www/audio/'+track+'.ogg').size>10000);
for (let track of ['harbor', 'rush', 'wood', 'sand', 'snow', 'lava', 'sky', 'fx'])
  assert(fs.statSync('www/audio/' + track + '.ogg').size > 30000);
const patterns = new Set();
let max = 0;
for (let i = 0; i < 30; i++) {
  for (let v = 0; v < 5; v++) {
    let root = makeIsland(i, v);
    max = Math.max(max, inspect(root));
    const data = root.children[1].geometry.attributes.color.array;
    patterns.add(Buffer.from(data.buffer).toString('base64'));
    root.traverse((m) => {
      m.geometry?.dispose();
      m.material?.dispose();
    });
  }
}
assert.equal(patterns.size, 150);
let r = new Run(1,{},0,()=>{},'sailor',{levels:{spinach:1},slots:[{id:'spinach',x:.75,y:.79}]});
r.skillReady = 1;
assert(r.skill());
assert(!r.skill());
r.player.invul = 0;
r.hurt(200);
r.step(0.01);
assert.equal(r.result, 'lose');
console.log(
  'Unique terrain samples',
  patterns.size,
  'Max scene triangles',
  max,
  'Max enemy triangles',
  Math.max(...enemyCount),
);
