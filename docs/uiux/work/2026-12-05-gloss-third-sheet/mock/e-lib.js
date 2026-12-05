// Shared helpers for the E pictures (h1-h6, third sheet). Local copy only; never touches src/ or public/.
const path = require('path'); const fs = require('fs');
const { chromium } = require('playwright');
const sharp = require('/home/user/test/node_modules/sharp');
const BASE = 'http://localhost:4492';
const HERE = __dirname, IMG = path.join(HERE, '..', 'img');
const SCR = '/tmp/claude-0/s/648517087483/scratchpad/e';
async function newPage(browser, { lang, w, h, dsf }) {
  const ctx = await browser.newContext({ bypassCSP: true, viewport: { width: w, height: h || 780 }, deviceScaleFactor: dsf || 2, hasTouch: w < 500, isMobile: w < 500, locale: lang === 'ar' ? 'ar-EG' : 'en-US', timezoneId: 'Africa/Cairo' });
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
async function uploadCard(page, lang) {
  await page.evaluate(() => { document.querySelectorAll('.flyout .fly-close').forEach((e) => e.click()); });
  await page.evaluate(() => document.querySelector('.tool[data-flyout="upload"]').click()); await page.waitForTimeout(500);
  await page.setInputFiles('#file-input', path.join(HERE, `d-card-${lang}.png`)); await page.waitForTimeout(2500);
  await page.evaluate(() => { document.querySelectorAll('.flyout .fly-close').forEach((e) => e.click()); });
  return page.evaluate(() => {
    const E = window.__editor, c = E.canvas, R = E.rects(E.st.side), bl = R.bleed;
    const im = c.getObjects().filter((o) => o.type === 'image').pop();
    im.set({ originX: 'left', originY: 'top' }); im.scaleToWidth(bl.w); im.set({ left: bl.x, top: bl.y }); im.setCoords();
    c.discardActiveObject(); c.requestRenderAll();
  });
}
async function save(page, name, opts = {}) {
  const buf = await page.screenshot(Object.assign({ type: 'png', fullPage: !!opts.fullPage }, opts.clip ? { clip: opts.clip } : {}));
  if (!/^h[1-6]/.test(name)) throw new Error('refusing to write ' + name);
  fs.writeFileSync(path.join(IMG, name + '.png'), buf);
  console.log('saved', name, 'errors:', JSON.stringify(page.errors));
}
module.exports = { newPage, openEditor, uploadCard, save, BASE, HERE, IMG, SCR, chromium, fs, path, sharp };
// dashboard sign-in (Management, shared local password)
async function adminPage(browser, lang, w = 1366, h = 768, dsf = 2) {
  const ctx = await browser.newContext({ bypassCSP: true, viewport: { width: w, height: h }, deviceScaleFactor: dsf, hasTouch: w < 500, isMobile: w < 500, locale: lang === 'ar' ? 'ar-EG' : 'en-US', timezoneId: 'Africa/Cairo' });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); localStorage.setItem('lang', l); } catch (e) {} }, lang);
  const page = await ctx.newPage(); page.errors = [];
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text().slice(0, 200)); }); page.on('pageerror', (e) => page.errors.push(String(e).slice(0, 200)));
  await page.goto(BASE + '/admin', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#login:not([hidden]) #password'); await page.fill('#password', 'pw'); await page.click('#login button[type=submit]');
  await page.waitForSelector('#login', { state: 'hidden' }); await page.waitForTimeout(2000);
  return page;
}
module.exports.adminPage = adminPage;
