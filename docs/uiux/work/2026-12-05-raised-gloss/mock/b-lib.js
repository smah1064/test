// Shared helpers for the B pictures (7-12). Local copy only; never touches src/ or public/.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const BASE = 'http://localhost:4492';
const HERE = __dirname;
const IMG = path.join(HERE, '..', 'img');
const CSS = fs.readFileSync(path.join(HERE, 'gloss-B.css'), 'utf8');

async function newPage(browser, { lang, w, h, dsf }) {
  const ctx = await browser.newContext({ bypassCSP: true, viewport: { width: w, height: h }, deviceScaleFactor: dsf, hasTouch: w < 500, isMobile: w < 500, locale: lang === 'ar' ? 'ar-EG' : 'en-US' });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) {} }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text()); });
  page.on('pageerror', (e) => page.errors.push(String(e)));
  return page;
}
async function openEditor(page, product) {
  await page.goto(`${BASE}/editor.html?product=${product}`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__editor && window.__editor.canvas, null, { timeout: 20000 });
  await page.waitForTimeout(1200);
}
// Words from ux-spec section 5 (key -> [en, ar]); money and counts are filled by the picture scripts.
const W = {
  name: ['3D raised gloss', 'لمعة بارزة 3D'], sub: ['Raised spot UV', 'سبوت يو في بارز'],
};
const sharp = require('/home/user/test/node_modules/sharp');
async function save(page, name, opts = {}) {
  const buf = await page.screenshot({ type: 'png', fullPage: !!opts.fullPage });
  const out = path.join(IMG, name + '.webp');
  await sharp(buf).webp({ quality: opts.q || 85 }).toFile(out);
  const kb = Math.round(fs.statSync(out).size / 1024);
  console.log('saved', name, kb + ' KB', 'errors:', JSON.stringify(page.errors));
  return out;
}
module.exports = { save, newPage, openEditor, BASE, HERE, IMG, CSS, chromium, fs, path, W };

// ---- the sample business card, added through the editor's own canvas (fabric objects, as the editor makes them)
async function addCard(page, lang, side) {
  return page.evaluate(async ({ lang, side }) => {
    const E = window.__editor, c = E.canvas, R = E.rects(E.st.side), a = R.trim, bl = R.bleed;
    const ar = lang === 'ar';
    for (const f of ['700 30px Cairo', '400 20px Cairo', '700 30px Montserrat', '400 20px Montserrat']) await document.fonts.load(f);
    const fam = ar ? 'Cairo' : 'Montserrat';
    const mk = (o) => { c.add(o); o.setCoords(); return o; };
    const K = {};
    K.bg = mk(new fabric.Rect({ name: ar ? 'الخلفية' : 'Background', left: bl.x, top: bl.y, width: bl.w, height: bl.h, fill: '#f7f4ec', selectable: false })); K.bg.set({ originX: 'left', originY: 'top', left: bl.x, top: bl.y }); K.bg.setCoords();
    const tx = (txt, o) => { const t = new fabric.IText(txt, Object.assign({ fontFamily: fam, fill: '#1b1f27', originX: 'left', originY: 'top', direction: ar ? 'rtl' : 'ltr' }, o)); c.add(t); t.initDimensions(); return t; };
    const place = (o, left, top, rightAlign) => { o.set({ left: rightAlign ? left - o.getScaledWidth() : left, top }); o.setCoords(); };
    const logoMk = (r) => { const circle = new fabric.Circle({ radius: r, fill: '#1b1f27', originX: 'center', originY: 'center', left: 0, top: 0 }); const mh = new fabric.IText('MH', { fontFamily: 'Montserrat', fontWeight: '700', fontSize: r * 0.78, fill: '#f7f4ec', originX: 'center', originY: 'center', left: 0, top: 0 }); return new fabric.Group([circle, mh], { name: ar ? 'اللوجو' : 'Logo', originX: 'left', originY: 'top', objectCaching: false }); };
    if (side === 'front') {
      const r = 34; K.logo = logoMk(r); c.add(K.logo); K.logo.set({ left: ar ? a.x + a.w - 30 - 2 * r : a.x + 30, top: a.y + 36 }); K.logo.setCoords();
      const colEdge = ar ? a.x + a.w - 30 - 2 * r - 22 : a.x + 30 + 2 * r + 22;
      K.name = tx(ar ? 'منة حسن' : 'Menna Hassan', { name: ar ? 'منة حسن' : 'Menna Hassan', fontSize: ar ? 31 : 26, fontWeight: '700' });
      K.job = tx(ar ? 'مصممة جرافيك' : 'Graphic designer', { name: ar ? 'مصممة جرافيك' : 'Graphic designer', fontSize: 16, fontWeight: '400', fill: '#3a4150' });
      K.phone = tx('0100 000 0000', { name: '0100 000 0000', fontSize: 15, fontWeight: '400', fill: '#3a4150', direction: 'ltr' });
      place(K.name, colEdge, a.y + 38, ar); place(K.job, colEdge, a.y + 38 + K.name.getScaledHeight() + 2, ar);
      place(K.phone, ar ? a.x + a.w - 30 : a.x + 30, a.y + a.h - 58, ar);
    } else {
      const r = 46; K.logo = logoMk(r); c.add(K.logo); K.logo.set({ left: a.x + a.w / 2 - r, top: a.y + 34 }); K.logo.setCoords();
      K.name = tx(ar ? 'منة حسن' : 'Menna Hassan', { name: ar ? 'منة حسن' : 'Menna Hassan', fontSize: ar ? 20 : 16, fontWeight: '700' });
      place(K.name, a.x + a.w / 2 - K.name.getScaledWidth() / 2, a.y + 34 + 2 * r + 12, false);
    }
    c.requestRenderAll();
    window.__card = K;
    const bx = (o) => { const q = o.getBoundingRect(true, true); return { x: q.left, y: q.top, w: q.width, h: q.height }; };
    const out = {}; for (const k in K) if (k !== 'bg') out[k] = bx(K[k]);
    return out;
  }, { lang, side });
}
module.exports.addCard = addCard;

// ---- the sample folded card cover: title and a small heart
async function addCover(page, lang, titleDx) {
  return page.evaluate(async ({ lang, titleDx }) => {
    const E = window.__editor, c = E.canvas, R = E.rects(E.st.side), a = R.trim, bl = R.bleed;
    const ar = lang === 'ar';
    for (const f of ['700 30px Cairo', '700 30px Montserrat']) await document.fonts.load(f);
    const K = {};
    K.bg = new fabric.Rect({ name: ar ? 'الخلفية' : 'Background', left: bl.x, top: bl.y, width: bl.w, height: bl.h, fill: '#f7f4ec', selectable: false }); c.add(K.bg); K.bg.set({ originX: 'left', originY: 'top', left: bl.x, top: bl.y }); K.bg.setCoords();
    const fam = ar ? 'Cairo' : 'Montserrat';
    K.title = new fabric.IText(ar ? 'شكراً من القلب' : 'Thank you', { name: ar ? 'شكراً من القلب' : 'Thank you', fontFamily: fam, fontWeight: '700', fontSize: ar ? 26 : 30, fill: '#1b1f27', originX: 'left', originY: 'top', direction: ar ? 'rtl' : 'ltr' });
    c.add(K.title); K.title.initDimensions();
    K.title.set({ left: a.x + a.w / 2 - K.title.getScaledWidth() / 2 + (titleDx || 0), top: a.y + a.h * 0.30 }); K.title.setCoords();
    // heart: one path, 40 units wide
    const d = 'M20 36 C-8 16 4 -2 20 10 C36 -2 48 16 20 36 Z';
    K.heart = new fabric.Path(d, { name: ar ? 'قلب' : 'Heart', fill: '#0b7285', originX: 'left', originY: 'top', left: a.x + a.w / 2 - 20, top: K.title.top + K.title.getScaledHeight() + (window.__heartGap || 22) }); c.add(K.heart); K.heart.setCoords();
    c.requestRenderAll(); window.__card = K;
    const bx = (o) => { const q = o.getBoundingRect(true, true); return { x: q.left, y: q.top, w: q.width, h: q.height }; };
    return { title: bx(K.title), heart: bx(K.heart), trim: a, d };
  }, { lang, titleDx });
}
module.exports.addCover = addCover;
