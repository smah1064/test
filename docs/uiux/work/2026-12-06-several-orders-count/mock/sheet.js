// Builds ../sheet-count.png from sheet.html (served through the local copy only so the site's fonts load). usage: node sheet.js
const fs = require('fs'), path = require('path');
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const W = path.join(__dirname, '..'), R = path.join(W, '../2026-12-05-review-night/img');
const imgs = { 'before-panel.png': path.join(R, 's1-panel-express-ar-360.png'), 'before-sent.png': path.join(R, 's1-sent-express-ar-360.png'), 'after-panel.png': path.join(W, 'img/count-panel-ar-360.png'), 'after-sent.png': path.join(W, 'img/count-sent-ar-360.png') };
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 780, height: 900 }, deviceScaleFactor: 2 }); const p = await c.newPage();
  const base = 'http://localhost:' + (process.env.PORT || 4711);
  await p.route(base + '/sheet/**', (r) => { const f = new URL(r.request().url()).pathname.replace('/sheet/', ''); if (f === 'index.html') return r.fulfill({ contentType: 'text/html', body: fs.readFileSync(path.join(__dirname, 'sheet.html'), 'utf8').replace(/IMG\//g, '/sheet/') }); return r.fulfill({ contentType: 'image/png', body: fs.readFileSync(imgs[f]) }); });
  await p.goto(base + '/sheet/index.html'); await p.waitForLoadState('networkidle'); await p.waitForTimeout(500);
  const h = await p.evaluate(() => document.documentElement.scrollHeight); console.log('height css', h, 'device', h * 2);
  await p.screenshot({ path: path.join(W, 'sheet-count.png'), fullPage: true }); await b.close();
})();
