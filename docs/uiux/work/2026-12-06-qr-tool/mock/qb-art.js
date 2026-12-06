// qb-: draws the menu stand's artwork (كافيه النيل: a Link code and a Wi-Fi code, REAL, from qb-qr.js) as a picture for the dashboard card and the proof page.
//   NODE_PATH=/opt/node-tools/node_modules node qb-art.js     (needs node qb-serve.js 4346 for the site's fonts)   -> qb-art.html, qb-art-stand.png
const fs = require('fs'), path = require('path'); const Q = require('./qb-qr.js'), D = require('./qb-data.js');
const U = 40; // px per cm (10.5 x 14.8 cm sheet = 420 x 592)
const tile = (txt, cm, cx, cy) => { const n = Q.matrix(txt).n, mu = cm * U / n, t = (n + 8) * mu; return `<svg style="position:absolute;left:${cx - t / 2}px;top:${cy - t / 2}px" width="${t}" height="${t}" viewBox="0 0 ${t} ${t}" shape-rendering="crispEdges"><rect width="${t}" height="${t}" fill="#fff"/><path d="${Q.path(txt, mu, 4 * mu, 4 * mu).d}" fill="#000"/></svg>`; };
const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><link rel="stylesheet" href="/fonts/fonts.css"><style>body{margin:0;background:#e8ebf0}#art{position:relative;width:420px;height:592px;background:#fff;font-family:Cairo,sans-serif;color:#16181d;overflow:hidden}.t{position:absolute;left:0;right:0;text-align:center}</style></head><body><div id="art"><div class="t" style="top:36px;font-size:36px;font-weight:700">كافيه النيل</div>${tile(D.menu.text, 3, 210, 210)}<div class="t" style="top:292px;font-size:17px;color:#4a5160">منيو</div>${tile(D.wifi.text, 3, 210, 420)}<div class="t" style="top:502px;font-size:17px;color:#4a5160">واي فاي</div></div></body></html>`;
fs.writeFileSync(path.join(__dirname, 'qb-art.html'), html);
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const c = await b.newContext({ deviceScaleFactor: 2, viewport: { width: 420, height: 592 } }); const p = await c.newPage();
  await p.goto('http://127.0.0.1:4346/qb-art.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  await (await p.$('#art')).screenshot({ path: path.join(__dirname, 'qb-art-stand.png') }); await b.close(); console.log('art ok');
})();
