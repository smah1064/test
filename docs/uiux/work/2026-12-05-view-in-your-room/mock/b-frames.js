// Designer B: shoots the room and QR frames (v14-v18, v21, v26 + the extra languages / sizes) into ../img.
//   BASE=http://localhost:4488 node b-frames.js [id ...]
const { chromium } = require('playwright');
const path = require('path');
const W = require('./win-shared');
const B = require('./b-win');
const IMG = path.join(__dirname, '..', 'img');
const ZOOM_TAP = ['Tap the picture to zoom, drag to move round, tap again to zoom out', 'اضغط على الصورة عشان تكبّر، واسحب عشان تتحرك، واضغط تاني عشان تصغّر']; // pv.zoomTap
const ZOOM_HOVER = ['Move the mouse over the picture to zoom · click to hold the zoom', 'حرّك الماوس على الصورة عشان تكبّر · اضغط عشان تثبّت التكبير']; // pv.zoomHover
const Q = 'http://localhost:4488';
const D = {
  poster: (s) => `/design?id=ph-poster&product=poster&color=black&size=${s}`,
  canvas: (s) => `/design?id=ph-canvas&product=canvas&color=wrap&size=${s}`,
  canvaswide: (s) => `/design?id=st-vintage-70s-sunset&product=canvaswide&color=wrap&size=${s}`,
  calligraphypanel: (s) => `/design?id=cnc2-panel-alhamdulillah&product=calligraphypanel&color=walnut&size=${s}`,
  prayermat: () => '/design?id=set-el-7abayeb&product=prayermat&color=white',
  mug: (s) => `/design?id=st-up-bokra&product=mug&color=white&size=${s}`,
};
const COL = { poster: 'black', canvas: 'wrap', canvaswide: 'wrap', calligraphypanel: 'walnut', prayermat: 'white', mug: 'white' };
const SZ = { prayermat: '65x115' };
// [id, product, size, room, langs, width, extra]
const FRAMES = [
  ['v14', 'poster', '30x40', 'living', ['ar', 'en'], 360],
  ['v14b', 'canvas', '60x90', 'living', ['ar'], 360],
  ['v14c', 'canvaswide', '60x90', 'living', ['ar'], 360],
  ['v15', 'calligraphypanel', '60x120', 'bedroom', ['en', 'ar'], 360],
  ['v16', 'prayermat', '65x115', 'prayer', ['ar', 'en'], 360],
  ['v14-warm', 'poster', '30x40', 'living', ['ar'], 360, { warm: true }],
  ['v17', 'mug', '11oz', 'desk', ['ar', 'en'], 360],
  ['v17b', 'mug', '15oz', 'desk', ['ar'], 360],
  ['v18', 'canvas', '40x60', 'living', ['ar'], 360, { noGL: true }],
  ['v21', 'poster', '45x60', 'living', ['ar', 'en'], 1366, { qr: true }],
  ['v26', 'canvas', '30x45', 'living', ['en', 'ar'], 1366, { qr: true, productPage: true }],
];
(async () => {
  const only = process.argv.slice(2);
  const report = [];
  for (const [id, product, size, room, langs, width, x = {}] of FRAMES) {
    if (only.length && !only.includes(id)) continue;
    const b = await chromium.launch(x.noGL ? { args: ['--disable-3d-apis', '--disable-webgl'] } : {});
    for (const lang of langs) {
      const phone = width < 700;
      const ctx = await b.newContext({ viewport: { width, height: phone ? 800 : 860 }, deviceScaleFactor: 2, isMobile: phone, hasTouch: phone, bypassCSP: true }); // (the mock's own injected script; the build ships it as a file)
      await W.setLang(ctx, lang);
      const page = await ctx.newPage();
      const errs = [];
      page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
      page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
      const qrUrl = x.productPage ? `${Q}/product?id=${product}&color=${COL[product]}&size=${size}` : Q + D[product](size);
      if (x.productPage) {
        await B.openProductWindow(page, `/product?id=${product}&color=${COL[product]}`);
        await W.onlyTabs(page, ['3d', 'room']);
      } else await B.openDesign(page, D[product](size));
      if (x.productPage) await W.addRoomTab(page, { lang, active: true }), await W.onlyTabs(page, ['3d', 'room']);
      await B.roomTab(page, {
        lang, product, size, colour: COL[product], room, phone, noAr: phone,
        qr: x.qr ? qrUrl : null, order: !!x.productPage, hint: (phone ? ZOOM_TAP : ZOOM_HOVER)[lang === 'ar' ? 1 : 0],
        capHtml: B.captionHtml({ product, size, room, lang }), roomH: 420, warm: !!x.warm,
      });
      const file = `${id}-${lang}-${width}.png`; // v14-warm -> v14-warm-ar-360.png
      await page.screenshot({ path: path.join(IMG, file) });
      if (phone) {
        // the whole window at once (the phone scrolls it under the drawing): a taller viewport, same layout
        const full = await page.evaluate(() => { const b = document.querySelector('#pv .pv-box'); return b.scrollHeight; });
        { // every phone frame gets its -whole twin (QA: v16-ar-360-whole was missing)
          const hh = Math.max(full, 800);
          await page.setViewportSize({ width, height: hh });
          await page.waitForTimeout(300);
          await page.screenshot({ path: path.join(IMG, file.replace('.png', '-whole.png')) });
          await page.setViewportSize({ width, height: 800 });
          await page.waitForTimeout(300);
        }
      }
      const m = await page.evaluate(() => {
        const svg = document.querySelector('#b-room-view svg.b-room');
        const k = Number(svg.dataset.k);
        const bb = (sel) => { const e = svg.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { w: +r.width.toFixed(2), h: +r.height.toFixed(2) }; };
        const small = [...document.querySelectorAll('#pv button:not(.swatch), #pv a.btn, #pv label.check')].filter((e) => e.offsetParent && !e.closest('[hidden]')).map((e) => { const r = e.getBoundingClientRect(); return { t: (e.textContent || e.getAttribute('aria-label') || e.className).trim().slice(0, 24), w: Math.round(r.width), h: Math.round(r.height) }; }).filter((r) => r.h < 44 || r.w < 44);
        const box = document.querySelector('#pv .pv-box');
        const qr = document.querySelector('.ar-qr-code');
        return {
          k, piece: bb('#b-piece'), sofa: bb('#b-sofa'), bed: bb('#b-bed'), can: bb('#b-can'), slippers: bb('#b-slippers'),
          svg: { w: svg.width.baseVal.value, h: svg.height.baseVal.value },
          scrollW: document.documentElement.scrollWidth, boxScrollW: box.scrollWidth, boxW: box.clientWidth,
          small, qr: qr ? { w: qr.offsetWidth, modules: qr.dataset.modules } : null,
        };
      });
      report.push({ file, errs, ...m });
      await ctx.close();
    }
    await b.close();
  }
  console.log(JSON.stringify(report, null, 1));
})();
