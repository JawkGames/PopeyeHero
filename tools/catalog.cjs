const sharp = require('sharp'),
  fs = require('fs');
(async () => {
  for (let i = 0; i < 6; i++) {
    const layers = Array.from({ length: 10 }, (_, j) => ({
      input: 'www/art/mob' + (i * 10 + j) + '.webp',
      left: (j % 5) * 384,
      top: j < 5 ? 0 : 384,
    }));
    await sharp({ create: { width: 1920, height: 768, channels: 4, background: '#00000000' } })
      .composite(layers)
      .webp({ quality: 91 })
      .toFile('www/art/page' + i + '.webp');
    layers.forEach((l) => fs.unlinkSync(l.input));
  }
})();
