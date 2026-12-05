const path = require('path'); const fs = require('fs');
const { chromium } = require('playwright');
const sharp = require('/home/user/test/node_modules/sharp');
const BASE = 'http://localhost:4494', HERE = __dirname, IMG = path.join(HERE, '..', 'img');
const SCR = '/tmp/claude-0/s/648517087483/scratchpad/fee';
async function ctxPage(b, { lang, w, h, dsf }) {
  const ctx = await b.newContext({ bypassCSP: true, viewport: { width: w, height: h }, deviceScaleFactor: dsf, hasTouch: w < 500, isMobile: w < 500, locale: lang === 'ar' ? 'ar-EG' : 'en-US', timezoneId: 'Africa/Cairo' });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); localStorage.setItem('lang', l); } catch (e) {} }, lang);
  const page = await ctx.newPage(); page.errors = [];
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text().slice(0, 160)); });
  page.on('pageerror', (e) => page.errors.push(String(e).slice(0, 160)));
  return page;
}
async function adminAccounts(page, view) {
  await page.goto(BASE + '/admin', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#login:not([hidden]) #password'); await page.fill('#password', 'pw'); await page.click('#login button[type=submit]');
  await page.waitForSelector('#login', { state: 'hidden' }); await page.waitForTimeout(1500);
  await page.evaluate(() => document.querySelector('[data-tab="accounts"]').click()); await page.waitForTimeout(1500);
  await page.evaluate((v) => document.querySelector('[data-acc-view="' + v + '"]').click(), view); await page.waitForTimeout(1200);
}
async function save(page, name, opts = {}) {
  const buf = await page.screenshot(Object.assign({ type: 'png', fullPage: !!opts.fullPage }, opts.clip ? { clip: opts.clip } : {}));
  fs.writeFileSync(path.join(SCR, name + '.png'), buf);
  let q = 85, out; for (;;) { out = await sharp(buf).webp({ quality: q }).toBuffer(); if (out.length < 340000 || q <= 40) break; q -= 6; }
  if (!/^p[12][a-e]/.test(name)) throw new Error('bad name ' + name);
  fs.writeFileSync(path.join(IMG, name + '.webp'), out);
  console.log('saved', name, Math.round(out.length / 1024) + ' KB q' + q, 'errors:', JSON.stringify(page.errors));
}
module.exports = { chromium, ctxPage, adminAccounts, save, BASE, HERE, IMG, SCR, fs, path };
