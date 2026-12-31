// Drive the actual UI. A test-only development route advances the simulation
// between key frames so CPU WebGL runners can cover the whole session.
const browser = require('./browser.cjs'),
  assert = require('node:assert/strict');
browser(
  async (p, u) => {
    let errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await p.route('**/js/main.js', async (route) => {
      let response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          '\nwindow.test={get run(){return run},save,world,frame,get panel(){return panel},get page(){return page}};',
      });
    });
    await p.goto(u);
    await p.waitForFunction(() => window.test?.page === 'home', null, { timeout: 30000 });
    async function snap(n) {
      if (!process.env.PREVIEWS) return;
      await p.waitForTimeout(780);
      await p.evaluate(() =>
        document.getAnimations().forEach((a) => {
          if (Number.isFinite(a.effect.getTiming().iterations)) a.finish();
        }),
      );
      await p.screenshot({ path: '/tmp/' + n + '.png', timeout: 20000 });
    }
    const tap = (n) =>
      p.evaluate((n) => {
        const t = document.querySelector('[data-cmd="' + n + '"]');
        if (!t || t.disabled) throw Error('Missing or disabled ' + n);
        t.click();
      }, n);
    await snap('welcome');
    await tap('shop');
    await tap('marketWardrobe');
    await tap('try:4');
    await snap('closet');
    await tap('backShop');
    await tap('home');
    await tap('book');
    await snap('book');
    await tap('mob:5');
    await snap('captain');
    await tap('returnBook');
    await tap('home');
    await tap('map');
    await snap('route');
    await tap('stage:3');
    await tap('latest');
    await tap('start');await p.waitForSelector('.battle',{timeout:90000});
    await snap('opening');
    await p.evaluate(() => {
      let input = (name, x, y) =>
        window.dispatchEvent(new PointerEvent(name, { clientX: x, clientY: y, pointerId: 4 }));
      let area = document.querySelector('canvas');
      area.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, clientX: 110, clientY: 420, pointerId: 4 }),
      );
      input('pointermove', 150, 454);
    });
    await p.waitForFunction(() => test.run.time > 0.2);
    await tap('pause');
    let time = await p.evaluate(() => test.run.time);
    await p.waitForTimeout(180);
    assert.equal(time, await p.evaluate(() => test.run.time));
    await tap('close');
    for (let i = 0; i < 64; i++) {
      const result = await p.evaluate(() => {
        const r = test.run;
        for (let k = 0; k < 5000 && !r.offers && !r.result; k++) {
          if (r.skillReady >= 1) r.skill();
          let a = r.time * 0.6;
          r.step(1 / 30, 5 * Math.sin(a) - r.player.x, 5 * Math.cos(a) - r.player.z);
        }
        return r.result;
      });
      await p.waitForFunction(() => test.panel === 'draft' || test.panel === 'result');
      if (result) {
        console.log('Session', result);
        await snap('result');
        break;
      }
      if (i === 0) await snap('choices');
      await tap('choose:0');
    }
    let reward = await p.evaluate(() => test.run.gold);
    assert.equal(await p.evaluate(() => test.save.coins), reward);
    await tap('home');
    await tap('tasks');
    await tap('claim:0');
    await tap('home');
    await tap('shop');
    await tap('chestOpen:dailyFree');await tap('skipLootReveal');await tap('chestChoose:0');await tap('lootInventory');
    let coins = await p.evaluate(() => test.save.coins);
    await p.reload();
    await p.waitForFunction(() => window.test?.page === 'home');
    assert.equal(await p.evaluate(() => test.save.coins), coins);
    assert.equal(await p.evaluate(() => test.save.equipment.inventory.length), 1);
    await tap('regions');
    await tap('region:5');
    await tap('isle:1');
    await snap('stars');
    assert.deepEqual(errors, []);
    console.log('Smoke test passed');
  },
  Number(process.argv[2] || 375),
  Number(process.argv[3] || 735),
);
