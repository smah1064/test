// Draws the sample card as ONE finished picture (png), the file she uploads. Run: node d-card.js
const { chromium } = require('playwright');
const path = require('path'); const fs = require('fs');
const HERE = __dirname;
(async () => {
  const b = await chromium.launch();
  const logo = 'data:image/png;base64,' + fs.readFileSync(path.join(HERE, 'logo.png')).toString('base64');
  const photo = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(HERE, 'photo.jpg')).toString('base64');
  for (const lang of ['ar', 'en']) {
    const ar = lang === 'ar';
    const p = await b.newPage({ viewport: { width: 1140, height: 720 }, deviceScaleFactor: 1 });
    await p.goto('http://localhost:4494/editor.html?product=bizcards', { waitUntil: 'networkidle' });
    await p.evaluate(({ logo, photo, ar }) => {
      document.body.innerHTML = '';
      document.body.style.cssText = 'margin:0;background:#f7f4ec;width:1140px;height:720px;position:relative;overflow:hidden';
      // canvas units (bleed 380x240 starting at 60,210) scaled x3: card sits at the same place as the sample card
      const K = 3, ox = 60, oy = 210;
      const put = (html, x, y) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;left:${(x - ox) * K}px;top:${(y - oy) * K}px;white-space:nowrap;`; d.innerHTML = html; document.body.appendChild(d); return d; };
      put(`<img src="${logo}" style="width:${84 * K}px;display:block">`, 100, 250);
      put(`<img src="${photo}" style="width:${66 * K}px;display:block">`, 100, 344);
      const f = ar ? 'Cairo' : 'Montserrat';
      const txt = (t, size, w, col, right, y) => { const d = put(`<span style="font:${w} ${size * K}px ${f};color:${col}">${t}</span>`, 0, y); if (right) { d.style.left = 'auto'; d.style.right = ((ox + 380) - 398) * K + 'px'; } else d.style.left = (206 - ox) * K + 'px'; };
      txt(ar ? 'منة حسن' : 'Menna Hassan', ar ? 36 : 22, 700, '#1b1f27', ar, 254);
      txt(ar ? 'مصممة جرافيك' : 'Graphic designer', 18, 400, '#3a4150', ar, 304);
      txt('<bdi dir="ltr">0100 000 0000</bdi>', 17, 400, '#3a4150', ar, 388);
    }, { logo, photo, ar });
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600);
    await p.screenshot({ path: path.join(HERE, `d-card-${lang}.png`) });
    await p.close();
  }
  await b.close();
})();
