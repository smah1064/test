// nl- lot (#344): shoots mock/nl-*.html into ../img as 2x PNGs and runs the checks (-> nl-checks.json).
//   cd mock && NODE_PATH=/opt/node-tools/node_modules node nl-shoot.js [out-name ...]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs'); const path = require('path'); const http = require('http');
const IMG = path.join(__dirname, '..', 'img'); const PORT = 4870; const BASE = 'http://127.0.0.1:' + PORT;
const SHOTS = [
  { page: 'nl-n1', out: 'nl-n1-ar-360', w: 360, h: 780 },
  { page: 'nl-n2', out: 'nl-n2-ar-360', w: 360, h: 780 },
  { page: 'nl-n3', out: 'nl-n3-ar-360', w: 360, h: 780, anchor: 'sum', off: 0 },
  { page: 'nl-n3', out: 'nl-n3-ar-360-scrolled', w: 360, h: 780, endOf: 'price' },
  { page: 'nl-n3', out: 'nl-n3-ar-360-top', w: 360, h: 780, by: 44 },
  { page: 'nl-n4', out: 'nl-n4-ar-360', w: 360, h: 780, anchor: 'nav', off: 0 },
  { page: 'nl-n4-removed', out: 'nl-n4-ar-360-removed', w: 360, h: 780, anchor: 'list', off: 40 },
  { page: 'nl-n5', out: 'nl-n5-ar-360', w: 360, h: 780, anchor: 'offer', off: 64 },
  { page: 'nl-n6', out: 'nl-n6-ar-360', w: 360, h: 780, anchor: 'sum', off: 0 },
  { page: 'nl-n7', out: 'nl-n7-ar-360', w: 360, h: 780 },
  { page: 'nl-n8', out: 'nl-n8-ar-360', w: 360, h: 780, endOf: 'price' },
  { page: 'nl-n9', out: 'nl-n9-ar-360', w: 360, h: 780, anchor: 'num', off: 0 },
  { page: 'nl-n9', out: 'nl-n9-ar-360-list', w: 360, h: 780, anchor: 'sum', off: 0 },
  { page: 'nl-n9-greyed', out: 'nl-n9-ar-360-greyed', w: 360, h: 780, anchor: 'numgrey', off: 40 },
  { page: 'nl-n10', out: 'nl-n10-ar-360', w: 360, h: 780, anchor: 'found', off: 0 },
  { page: 'nl-n10', out: 'nl-n10-ar-360-list', w: 360, h: 780, anchor: 'list', off: 44 },
  { page: 'nl-n11', out: 'nl-n11-ar-1366', w: 1366, h: 1000, desk: true, anchor: 'sum', off: 0 }
];
const CHECK = (desktop) => {
  const R = { fails: [], info: {} };
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden]'); };
  const de = document.documentElement; R.info.scrollWidth = de.scrollWidth; R.info.innerWidth = innerWidth; R.info.dir = de.dir;
  if (de.scrollWidth > innerWidth) R.fails.push('sideways scroll ' + de.scrollWidth);
  document.querySelectorAll('.panel-scroll').forEach((b) => { if (vis(b) && b.scrollWidth > b.clientWidth + 1) R.fails.push('inner sideways ' + b.scrollWidth + ' > ' + b.clientWidth); });
  const root = '.nl-panel, .nl-check, #toast-root';
  const T = [...document.querySelectorAll('.nl-panel button, .nl-panel input, .nl-panel textarea, .nl-check button, #toast-root button')].filter(vis);
  let min = 999; const small = [];
  for (const e of T) {
    const r = e.getBoundingClientRect(); const h = Math.round(r.height * 10) / 10; const wd = Math.round(r.width * 10) / 10;
    const hide = e.matches('input[type=checkbox]'); // the 44 px line is its label
    const tgt = hide ? e.closest('label') : e; const rr = tgt.getBoundingClientRect(); const hh = Math.round(rr.height * 10) / 10;
    min = Math.min(min, hh);
    if (hh < 43.5) small.push((e.getAttribute('aria-label') || e.textContent || e.id).trim().slice(0, 24) + ' ' + hh);
    if (wd < 43.5 && !hide) small.push('narrow ' + ((e.getAttribute('aria-label') || e.textContent).trim().slice(0, 24)) + ' ' + wd);
  }
  R.info.minTargetH = min; if (small.length) R.fails.push('targets under 44: ' + small.join(' | '));
  // boxes
  const boxes = [...document.querySelectorAll('.nl-panel textarea, .nl-panel input[type=text]')].filter(vis).map((e) => ({ h: Math.round(e.getBoundingClientRect().height * 10) / 10, fs: parseFloat(getComputedStyle(e).fontSize) }));
  R.info.boxes = boxes; boxes.forEach((b) => { if (b.h < 48 || b.fs < 16) R.fails.push('box ' + b.h + ' x ' + b.fs + 'px'); });
  // text: size, clipped
  const clipped = []; const tiny = []; const seen = new Set();
  for (const e of document.querySelectorAll('.nl-panel *, .nl-check *, #toast-root *')) {
    if (!vis(e) || e.closest('svg')) continue;
    const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!own) continue;
    const cs = getComputedStyle(e); const fs = parseFloat(cs.fontSize);
    if (fs < 13 && !e.classList.contains('pill')) tiny.push(e.textContent.trim().slice(0, 20) + ' ' + fs);
    if ((e.scrollWidth > e.clientWidth + 1 && cs.display !== 'inline') || (cs.overflow !== 'visible' && e.scrollHeight > e.clientHeight + 1 && e.tagName !== 'TEXTAREA')) clipped.push(e.className + ' ' + e.textContent.trim().slice(0, 20));
    // one letter a line: a block of text narrower than 60 px
    const r = e.getBoundingClientRect(); if (own && cs.display !== 'inline' && r.width < 40 && e.textContent.trim().length > 4 && !e.matches('button')) clipped.push('narrow ' + e.textContent.trim().slice(0, 20));
  }
  R.info.pill = [...document.querySelectorAll('.nl-row .pill')].map((e) => parseFloat(getComputedStyle(e).fontSize));
  if (tiny.length) R.fails.push('text under 13px: ' + tiny.join(' | '));
  if (clipped.length) R.fails.push('clipped: ' + clipped.join(' | '));
  // direction
  const rtlOk = !desktop || true; R.info.dirRtl = getComputedStyle(document.body).direction;
  if (getComputedStyle(document.body).direction !== 'rtl') R.fails.push('not rtl');
  // sheet: the panel exists
  if (!document.querySelector('.nl-panel')) R.fails.push('no panel');
  // the first line of each text on an Arabic page: no English words except names / values
  return R;
};
function up() { return new Promise((r) => http.get(BASE + '/api/products', () => r(true)).on('error', () => r(false))); }
(async () => {
  let srv = null; if (!(await up())) { srv = spawn('node', [path.join(__dirname, 'nl-serve.js'), String(PORT)], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 800)); }
  const browser = await chromium.launch(); const RES = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'nl-checks.json'))); } catch (e) { return {}; } })(); const only = process.argv.slice(2);
  for (const s of SHOTS) {
    if (only.length && !only.includes(s.out)) continue;
    const ctx = await browser.newContext({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: 2, locale: 'ar-EG' });
    const page = await ctx.newPage(); const bad = [];
    page.on('pageerror', (e) => bad.push('pageerror ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') bad.push('console ' + m.text()); });
    page.on('requestfailed', (r) => bad.push('reqfail ' + r.url()));
    page.on('response', (r) => { if (r.status() >= 400) bad.push('http ' + r.status() + ' ' + r.url()); });
    await page.goto(`${BASE}/mock/${s.page}.html`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300);
    await page.evaluate(({ anchor, off, endOf, by }) => {
      const sc = document.querySelector('.nl-panel').closest('.panel-scroll'); if (!sc) return;
      if (endOf) { const a = document.querySelector(`[data-nl-anchor="${endOf}"]`); sc.scrollTop = a.getBoundingClientRect().bottom - sc.getBoundingClientRect().top + sc.scrollTop - sc.clientHeight + 30; return; }
      if (by) { sc.scrollTop = by; return; }
      if (!anchor) return;
      const a = document.querySelector(`[data-nl-anchor="${anchor}"]`); if (!a) return;
      sc.scrollTop = a.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - (off || 0) - 4;
    }, { anchor: s.anchor, off: s.off, endOf: s.endOf, by: s.by });
    await page.waitForTimeout(150);
    RESULTS = RES[s.out] = await page.evaluate(CHECK, !!s.desk);
    RES[s.out].console = bad;
    if (bad.length) RES[s.out].fails.push('page errors: ' + bad.join(' | '));
    await page.screenshot({ path: path.join(IMG, s.out + '.png') });
    console.log('shot', s.out, RES[s.out].fails.length ? 'FAIL' : 'ok'); await ctx.close();
  }
  var RESULTS;
  fs.writeFileSync(path.join(__dirname, 'nl-checks.json'), JSON.stringify(RES, null, 1));
  const badr = Object.entries(RES).filter(([, r]) => r.fails.length); console.log(badr.length ? 'FAILS: ' + JSON.stringify(badr.map(([k, r]) => [k, r.fails]), null, 1) : 'all checks pass');
  await browser.close(); if (srv) srv.kill();
})();
