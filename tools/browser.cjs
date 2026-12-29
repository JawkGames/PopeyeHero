const { chromium } = require('playwright'),
  fs = require('node:fs'),
  http = require('node:http'),
  path = require('node:path');
module.exports = async (fn, w = 430, h = 890) => {
  const root = path.resolve(__dirname, '../www');
  const server = http
    .createServer((req, res) => {
      let file = path.join(root, req.url.split('?')[0]);
      if (file === root + '/') file += 'index.html';
      if (!file.startsWith(root + '/') || !fs.existsSync(file)) {
        res.writeHead(404);
        res.end();
        return;
      }
      res.setHeader(
        'Content-Type',
        {
          '.txt': 'text/plain',
          '.js': 'text/javascript',
          '.html': 'text/html',
          '.css': 'text/css',
          '.ogg': 'audio/ogg',
          '.webp': 'image/webp',
          '.png': 'image/png',
        }[path.extname(file)] || 'application/octet-stream',
      );
      fs.createReadStream(file).pipe(res);
    })
    .listen(0, '127.0.0.1');
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: true });
    page.on('pageerror', (e) => console.log(e.stack));
    page.on('console', (m) => {
      if (m.type() !== 'warning') console.log(m.text());
    });
    await fn(page, 'http://127.0.0.1:' + server.address().port);
  } finally {
    await browser.close();
    server.close();
  }
};
