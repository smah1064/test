// qa- lot (#343): shoots mock/qa-*.html into ../img as 2x PNGs and runs the checks (-> qa-checks.json).
//   cd mock && NODE_PATH=/opt/node-tools/node_modules node qa-shoot.js [page ...]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs'); const path = require('path'); const http = require('http');
const IMG = path.join(__dirname, '..', 'img'); const PORT = 4860; const BASE = 'http://127.0.0.1:' + PORT;
const SHOTS = [
  { page: 'qa-s1', out: 'qa-s1-ar-360', w: 360, h: 780 },
  { page: 'qa-s1-hint', out: 'qa-s1-ar-360-hint', w: 360, h: 780 },
  { page: 'qa-s2', out: 'qa-s2-ar-360', w: 360, h: 780 },
  { page: 'qa-s3', out: 'qa-s3-ar-360', w: 360, h: 780 },
  { page: 'qa-s3', out: 'qa-s3-ar-360-scrolled', w: 360, h: 780, scroll: true },
  { page: 'qa-s3-error', out: 'qa-s3-ar-360-error', w: 360, h: 780 },
  { page: 'qa-s4', out: 'qa-s4-ar-360', w: 360, h: 780 },
  { page: 'qa-s5', out: 'qa-s5-ar-360', w: 360, h: 780 },
  { page: 'qa-s5', out: 'qa-s5-ar-360-scrolled', w: 360, h: 780, scroll: true },
  { page: 'qa-s6', out: 'qa-s6-ar-360', w: 360, h: 780 },
  { page: 'qa-s6-shown', out: 'qa-s6-ar-360-shown', w: 360, h: 780 },
  { page: 'qa-s7', out: 'qa-s7-ar-360', w: 360, h: 780 },
  { page: 'qa-s7-long', out: 'qa-s7-ar-360-long', w: 360, h: 780 },
  { page: 'qa-s10', out: 'qa-s10-ar-1366', w: 1366, h: 800 }
];
const only = process.argv.slice(2);
(async () => {
  const up = () => new Promise((r) => http.get(BASE + '/api/products', () => r(true)).on('error', () => r(false)));
  let srv = null;
  if (!(await up())) { srv = spawn('node', [path.join(__dirname, 'qa-serve.js'), String(PORT)], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 800)); }
  const browser = await chromium.launch();
  for (const s of SHOTS) {
    if (only.length && !only.includes(s.out) && !only.includes(s.page)) continue;
    const ctx = await browser.newContext({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: 2, locale: 'ar-EG' });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log('PAGEERR', s.out, e.message));
    page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', s.out, m.text()); });
    page.on('requestfailed', (r) => console.log('REQFAIL', s.out, r.url()));
    page.on('response', (r) => { if (r.status() >= 400) console.log('HTTP', r.status(), s.out, r.url()); });
    await page.goto(`${BASE}/mock/${s.page}.html`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300);
    if (s.scroll) await page.evaluate(() => { document.querySelectorAll('.is-focus').forEach((e) => e.classList.remove('is-focus')); const e = document.querySelector('.panel-scroll'); e.scrollTop = e.scrollHeight; });
    await page.screenshot({ path: path.join(IMG, s.out + '.png') });
    console.log('shot', s.out);
    await ctx.close();
  }
  await browser.close(); if (srv) srv.kill();
})();
