const browser = require('./browser.cjs');
browser(
  async (p, u) => {
    await p.goto(u);
    await p.waitForSelector('.home', { timeout: 15000 });
    async function snap(n, t = 550) {
      await p.waitForTimeout(t);
      await p.screenshot({ path: '/tmp/' + n + '.png', timeout: 15000 });
    }
    const tap = async (n) =>
      p
        .locator('[data-cmd="' + n + '"]')
        .first()
        .click({ timeout: 10000 });
    await snap('home', 1400);
    await tap('regions');
    await snap('regions');
    await tap('region:0');
    await snap('map', 1400);
    await tap('loadout');
    await snap('shop');
    await tap('mapBack');
    await tap('start');await p.waitForSelector('.battle',{timeout:90000});
    await snap('play', 1200);
    await p.keyboard.down('KeyD');
    await p.waitForTimeout(700);
    await p.keyboard.up('KeyD');
    await snap('fight', 1800);
    await p.keyboard.press('KeyP');
    await snap('pause');
  },
  Number(process.argv[2] || 412),
  Number(process.argv[3] || 885),
);
