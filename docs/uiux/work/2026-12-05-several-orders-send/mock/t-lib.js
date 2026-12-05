const path = require('path'); const fs = require('fs');
const { chromium } = require('playwright');
const sharp = require('/home/user/test/node_modules/sharp');
const BASE = 'http://localhost:4494', HERE = __dirname, IMG = path.join(HERE, '..', 'img');
const SCR = '/tmp/claude-0/s/648517087483/scratchpad/several';
const ROLE = { ops: ['ahmed', 'golden-test-2026', 'Operations', 'العمليات'], mgmt: ['', 'pw', 'Management', 'الإدارة'] };
async function open(b, { lang, w, h, role }) {
  const ctx = await b.newContext({ bypassCSP: true, viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: w < 500, isMobile: w < 500, locale: lang === 'ar' ? 'ar-EG' : 'en-US', timezoneId: 'Africa/Cairo' });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); localStorage.setItem('lang', l); } catch (e) {} }, lang);
  const page = await ctx.newPage(); page.errors = [];
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text().slice(0, 160)); });
  page.on('pageerror', (e) => page.errors.push(String(e).slice(0, 160)));
  const [u, p] = ROLE[role];
  await page.goto(BASE + '/admin', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#login:not([hidden]) #password');
  if (u) await page.fill('#username', u); await page.fill('#password', p); await page.click('#login button[type=submit]');
  await page.waitForSelector('#login', { state: 'hidden' }); await page.waitForTimeout(1800);
  return page;
}
// the local sign-in's first name is replaced by the role name; the emergency banners are hidden
async function clean(page, role, lang) {
  await page.evaluate(({ r }) => {
    document.querySelectorAll('div, p').forEach((e) => { if (e.children.length < 4 && /ADMIN_PASSWORD|دخول الطوارئ|emergency/i.test(e.textContent) && !e.closest('nav, aside') && e.textContent.length < 400) e.style.display = 'none'; });
  }, { r: role });
}
async function save(page, name, opts = {}) {
  const buf = await page.screenshot(Object.assign({ type: 'png', fullPage: !!opts.fullPage }, opts.clip ? { clip: opts.clip } : {}));
  fs.writeFileSync(path.join(IMG, name + '.png'), buf);
  console.log('saved', name, Math.round(buf.length / 1024) + ' KB', 'errors:', JSON.stringify(page.errors));
}
module.exports = { chromium, open, clean, save, BASE, HERE, IMG, SCR, fs, path, ROLE };
