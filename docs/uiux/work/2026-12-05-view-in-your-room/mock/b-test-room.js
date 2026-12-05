// Designer B: smoke test of b-room.js, every room in both languages at two sizes -> scratch montage.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const R = require('./b-room');
const BASE = process.env.BASE || 'http://localhost:4488';
const flat = (f) => 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, 'b-flat', f)).toString('base64');
const OUT = process.argv[2];
const cases = [
  ['poster', '30x40', 'living', 'black'], ['canvas', '60x90', 'living', 'wrap'], ['canvaswide', '60x90', 'living', 'wrap'],
  ['calligraphypanel', '60x120', 'bedroom', 'walnut'], ['prayermat', '65x115', 'prayer', 'white'], ['mug', '15oz', 'desk', 'white'], ['mug', '11oz', 'desk', 'white'],
];
const file = { poster: 'poster.png', canvas: 'canvas.png', canvaswide: 'canvaswide.png', calligraphypanel: 'calligraphypanel.png', prayermat: 'prayermat.png', mug: 'mug-design.png' };
(async () => {
  const b = await chromium.launch();
  for (const lang of ['ar', 'en']) {
    const p = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
    let html = '';
    for (const [product, sizeId, room, colour] of cases) {
      for (const [w, h] of [[360, 400], [560, 520]]) {
        html += `<figure style="display:inline-block;margin:6px;vertical-align:top;width:${w}px"><div style="width:${w}px;height:${h}px;overflow:hidden;outline:1px solid #ccc">${R.bRoom({ product, sizeId, room, lang, width: w, height: h, colour, flat: flat(file[product]) })}</div><figcaption class="muted small" style="line-height:1.5">${R.caption({ product, sizeId, room, lang })}</figcaption></figure>`;
      }
    }
    await p.setContent(`<!doctype html><html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><head><base href="${BASE}/"><link rel="stylesheet" href="/fonts/fonts.css"><link rel="stylesheet" href="/css/styles.css"><style>${fs.readFileSync(path.join(__dirname, 'win-shared.css'), 'utf8')}${fs.readFileSync(path.join(__dirname, 'b-room.css'), 'utf8')}</style></head><body style="background:#fff">${html}</body></html>`, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: `${OUT}-${lang}.png`, fullPage: true });
    await p.close();
  }
  await b.close();
})();
