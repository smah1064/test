// Shared helpers for the D pictures (t01-t05). Local copy only; never touches src/ or public/.
const path = require('path'); const fs = require('fs');
const { chromium } = require('playwright');
const sharp = require('/home/user/test/node_modules/sharp');
const BASE = 'http://localhost:4494';
const HERE = __dirname, IMG = path.join(HERE, '..', 'img');
const CSS = fs.readFileSync(path.join(HERE, 'gloss-D.css'), 'utf8');
const SCR = '/tmp/claude-0/s/648517087483/scratchpad/gloss/uiD';
async function newPage(browser, { lang, w, h, dsf, jar }) {
  const ctx = await browser.newContext({ bypassCSP: true, viewport: { width: w, height: h }, deviceScaleFactor: dsf, hasTouch: w < 500, isMobile: w < 500, locale: lang === 'ar' ? 'ar-EG' : 'en-US', timezoneId: 'Africa/Cairo', storageState: jar });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); localStorage.setItem('lang', l); } catch (e) {} }, lang);
  const page = await ctx.newPage(); page.errors = [];
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => page.errors.push(String(e).slice(0, 200)));
  page.on('dialog', (d) => d.dismiss().catch(() => {}));
  return page;
}
async function openEditor(page, lang, product = 'bizcards') {
  await page.goto(`${BASE}/editor.html?product=${product}&lang=${lang}`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__editor && window.__editor.canvas, null, { timeout: 20000 });
  await page.waitForTimeout(1200);
}
// upload the one-picture card through the editor (file input), then make it cover the bleed
async function uploadCard(page, lang, side) {
  await page.evaluate(() => { document.querySelectorAll('.flyout .fly-close').forEach((e) => e.click()); });
  await page.evaluate(() => document.querySelector('.tool[data-flyout="upload"]').click()); await page.waitForTimeout(500);
  await page.setInputFiles('#file-input', path.join(HERE, `d-card-${lang}.png`)); await page.waitForTimeout(2500);
  await page.evaluate(() => { document.querySelectorAll('.flyout .fly-close').forEach((e) => e.click()); });
  return page.evaluate(() => {
    const E = window.__editor, c = E.canvas, R = E.rects(E.st.side), bl = R.bleed;
    const im = c.getObjects().filter((o) => o.type === 'image').pop();
    im.set({ originX: 'left', originY: 'top' }); im.scaleToWidth(bl.w); im.set({ left: bl.x, top: bl.y }); im.setCoords();
    c.discardActiveObject(); c.requestRenderAll();
    return { bleed: bl, trim: R.trim, img: im.getBoundingRect(true, true) };
  });
}
async function save(page, name, opts = {}) {
  const buf = await page.screenshot(Object.assign({ type: 'png', fullPage: !!opts.fullPage }, opts.clip ? { clip: opts.clip } : {}));
  fs.writeFileSync(path.join(SCR, name + '.png'), buf);
  let q = opts.q || 85, out;
  for (;;) { out = await sharp(buf).webp({ quality: q }).toBuffer(); if (out.length < 340000 || q <= 40) break; q -= 6; }
  const f = path.join(IMG, name + '.webp');
  if (fs.existsSync(f) && !opts.overwriteOwn) { /* own files may be redrawn: only t* names */ }
  if (!/^t0[1-5]/.test(name)) throw new Error('refusing to write ' + name);
  fs.writeFileSync(f, out);
  console.log('saved', name, Math.round(out.length / 1024) + ' KB q' + q, 'errors:', JSON.stringify(page.errors));
}
module.exports = { newPage, openEditor, uploadCard, save, BASE, HERE, IMG, CSS, SCR, chromium, fs, path };
