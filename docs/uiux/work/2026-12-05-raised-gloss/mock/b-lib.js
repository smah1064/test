// Shared helpers for the B pictures (7-12). Local copy only; never touches src/ or public/.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const BASE = 'http://localhost:4492';
const HERE = __dirname;
const IMG = path.join(HERE, '..', 'img');
const CSS = fs.readFileSync(path.join(HERE, 'gloss-B.css'), 'utf8');

async function newPage(browser, { lang, w, h, dsf }) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dsf, hasTouch: w < 500, isMobile: w < 500, locale: lang === 'ar' ? 'ar-EG' : 'en-US' });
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
module.exports = { newPage, openEditor, BASE, HERE, IMG, CSS, chromium, fs, path, W };

// ---- the sample business card, added through the editor's own canvas (fabric objects, as the editor makes them)
async function addCard(page, lang) {
  await page.evaluate(async (lang) => {
    const E = window.__editor, c = E.canvas, a = E.rects(E.st.side).trim;
    const ar = lang === 'ar';
    await document.fonts.load('700 30px Cairo'); await document.fonts.load('400 20px Cairo');
    await document.fonts.load('700 30px Montserrat'); await document.fonts.load('400 20px Montserrat');
    const fam = ar ? 'Cairo' : 'Montserrat';
    const mk = (o) => { c.add(o); return o; };
    const bg = mk(new fabric.Rect({ name: ar ? 'خلفية' : 'Background', left: a.x - 10, top: a.y - 10, width: a.w + 20, height: a.h + 20, fill: '#f7f4ec', selectable: false }));
    const cx = ar ? a.x + a.w - 56 - 30 : a.x + 56 + 30; // logo side
    const logoR = 34;
    const tx = (txt, o) => mk(new fabric.IText(txt, Object.assign({ fontFamily: fam, fill: '#1b1f27', originX: ar ? 'right' : 'left', originY: 'top', textAlign: ar ? 'right' : 'left', direction: ar ? 'rtl' : 'ltr' }, o)));
    const tl = ar ? a.x + a.w - 30 - 2 * logoR - 22 : a.x + 30 + 2 * logoR + 22;
    const name = tx(ar ? 'منة حسن' : 'Menna Hassan', { name: ar ? 'الاسم' : 'Name', left: tl, top: a.y + 62, fontSize: ar ? 34 : 28, fontWeight: '700' });
    const job = tx(ar ? 'مصممة جرافيك' : 'Graphic designer', { name: ar ? 'المسمى' : 'Title', left: tl, top: a.y + 62 + (ar ? 52 : 44), fontSize: 17, fontWeight: '400', fill: '#3a4150' });
    const phone = tx('0100 000 0000', { name: ar ? 'الموبايل' : 'Phone', left: tl, top: a.y + a.h - 62, fontSize: 16, fontWeight: '400', fill: '#3a4150', direction: 'ltr', textAlign: ar ? 'right' : 'left' });
    const lx = ar ? a.x + a.w - 30 - 2 * logoR : a.x + 30;
    const circle = new fabric.Circle({ radius: logoR, fill: '#1b1f27', originX: 'center', originY: 'center' });
    const mh = new fabric.IText('MH', { fontFamily: 'Montserrat', fontWeight: '700', fontSize: 26, fill: '#f7f4ec', originX: 'center', originY: 'center' });
    const logo = mk(new fabric.Group([circle, mh], { name: ar ? 'اللوجو' : 'Logo', left: lx, top: a.y + 62, objectCaching: false }));
    c.requestRenderAll();
    window.__card = { bg, name, job, phone, logo, a };
  }, lang);
}
async function sceneBox(page, key) { // screen px of an element's box, relative to the canvas container
  return page.evaluate((key) => {
    const o = window.__card[key]; const c = window.__editor.canvas; const z = c.getZoom();
    const r = o.getBoundingRect(true, true); return { x: r.left * z, y: r.top * z, w: r.width * z, h: r.height * z };
  }, key);
}
module.exports.addCard = addCard; module.exports.sceneBox = sceneBox;
