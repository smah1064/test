// db- lot (#350, screens S8 to S13): what the shooting scripts need. The dashboard pages are today's real dashboard on a local
// copy of the site (read only from /home/user/test, scratch data), signed in with a made-up account named «الإدارة»; new parts
// are drawn over the page by db-parts.js with the real classes and tokens. The shop page (S13) is today's real shop page.
// Environment: DB_BASE (default http://127.0.0.1:4821), MOCK_MGMT_PW (`. <scratch>/env.sh`).
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const HERE = __dirname;
const IMG = path.join(HERE, '..', 'img');
const BASE = process.env.DB_BASE || 'http://127.0.0.1:4821';

async function ctxOf(browser, o) {
  const { w } = o; const h = o.h || 780;
  const ctx = await browser.newContext({ bypassCSP: true, viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: w < 500, isMobile: w < 500, locale: 'ar-EG', timezoneId: 'Africa/Cairo' });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); localStorage.setItem('lang', 'ar'); } catch (e) { /* private mode */ } });
  await ctx.addInitScript(() => { const si = window.setInterval.bind(window); window.__iv = []; window.setInterval = (...a) => { const id = si(...a); window.__iv.push(id); return id; }; });
  return ctx;
}
function watch(page) {
  page.errors = []; page.bad = [];
  page.on('response', (r) => { if (r.status() >= 400) page.bad.push(r.status() + ' ' + r.url().replace(BASE, '').slice(0, 90)); });
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => page.errors.push(String(e).slice(0, 200)));
}
/** Today's dashboard, signed in as «الإدارة». */
async function open(browser, o) {
  const ctx = await ctxOf(browser, o);
  const page = await ctx.newPage(); watch(page); page.w = o.w;
  await page.clock.setFixedTime(new Date('2026-12-08T08:30:00.000Z'));
  if (!process.env.MOCK_MGMT_PW) throw new Error('MOCK_MGMT_PW is not set: run `. <your scratch folder>/env.sh` first');
  await page.goto(BASE + '/admin', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#login:not([hidden]) #password');
  await page.fill('#username', 'mgmt'); await page.fill('#password', process.env.MOCK_MGMT_PW); await page.click('#login button[type=submit]');
  await page.waitForSelector('#login', { state: 'hidden' });
  await page.waitForTimeout(1000);
  return page;
}
async function tab(page, id) {
  await page.evaluate((id) => { const b = document.querySelector('[data-tab="' + id + '"]'); if (b) b.click(); }, id);
  await page.waitForTimeout(1500);
}
async function freeze(page) { await page.evaluate(() => { (window.__iv || []).forEach((id) => clearInterval(id)); }); }
/** The shop's own page (S13): no sign-in. */
async function openShop(browser, o) {
  const ctx = await ctxOf(browser, o);
  const page = await ctx.newPage(); watch(page); page.w = o.w;
  return page;
}
async function inject(page, files) {
  for (const f of files) {
    if (f.endsWith('.css')) await page.addStyleTag({ path: path.join(HERE, f) });
    else await page.addScriptTag({ path: path.join(HERE, f) });
  }
}
module.exports = { chromium, open, tab, freeze, openShop, inject, BASE, HERE, IMG, fs, path };
