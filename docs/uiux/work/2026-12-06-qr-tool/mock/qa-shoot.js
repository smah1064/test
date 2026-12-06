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
  { page: 'qa-s6', out: 'qa-s6-ar-360-scrolled', w: 360, h: 780, scroll: true },
  { page: 'qa-s6-shown', out: 'qa-s6-ar-360-shown', w: 360, h: 780 },
  { page: 'qa-s7', out: 'qa-s7-ar-360', w: 360, h: 780 },
  { page: 'qa-s7-long', out: 'qa-s7-ar-360-long', w: 360, h: 780 },
  { page: 'qa-s10', out: 'qa-s10-ar-1366', w: 1366, h: 800 }
];

const CHECK = (desktop) => {
  const R = { fails: [], info: {}, contrast: [] };
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden]'); };
  const de = document.documentElement;
  R.info.scrollWidth = de.scrollWidth; R.info.innerWidth = innerWidth; R.info.dir = de.dir;
  if (de.scrollWidth > innerWidth) R.fails.push('sideways scroll ' + de.scrollWidth);
  document.querySelectorAll('.panel-scroll, .flyout, .more-list').forEach((b) => { if (vis(b) && b.scrollWidth > b.clientWidth + 1) R.fails.push('inner sideways ' + b.className); });
  const NEW = '.qr-form, .qr-live, .more-row, .fly-head';
  const isNew = (e) => e.closest(NEW) && !e.closest('.more-row[data-more="shapes"], .more-row[data-more="library"], .more-row[data-more="names"], .more-row[data-more="layers"]');
  // targets (new parts must pass everywhere; the site's own phone targets are listed apart)
  const T = [...document.querySelectorAll('button, a[href], input, select, textarea, .more-row')].filter(vis);
  let minNew = 999; const old = [];
  for (const e of T) {
    const r = e.getBoundingClientRect(); const h = Math.round(r.height * 10) / 10; const label = (e.getAttribute('aria-label') || e.textContent || e.id || e.className).trim().slice(0, 30);
    if (isNew(e)) { minNew = Math.min(minNew, h); if (h < 43.5) R.fails.push('new target ' + h + ' px: ' + label); }
    else if (!desktop && h < 43.5 && !e.closest('.panel-foot, .site-header, .ed-top, .stage-bar, .float-bar, .zoom-group')) old.push(label + ' ' + h);
  }
  R.info.minNewTargetH = minNew; R.info.otherSmallTargets = old.slice(0, 8);
  // boxes
  const boxes = [...document.querySelectorAll('.qr-form input, .qr-form textarea')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return { h: Math.round(r.height * 10) / 10, fs: parseFloat(getComputedStyle(e).fontSize), id: e.id }; });
  R.info.boxes = boxes; boxes.forEach((b) => { if (b.h < 48 || b.fs < 16) R.fails.push('box ' + b.id + ' ' + b.h + ' x ' + b.fs + 'px'); });
  // tile squares
  const svgs = [...document.querySelectorAll('.qr-tile svg')]; R.info.tiles = svgs.map((s) => { const n = +s.dataset.modules, k = +s.dataset.k; const r = s.getBoundingClientRect(); const ok = (k * 2) % 1 === 0 && Math.abs(r.width - (n + 8) * k) < 0.01; if (!ok) R.fails.push('tile squares not whole: ' + r.width + ' / ' + (n + 8)); return { modules: n, k, px: r.width }; });
  // focus ring
  const f = [...document.querySelectorAll('.is-focus')].filter(vis); R.info.focusRings = f.map((e) => getComputedStyle(e).outlineWidth + ' ' + getComputedStyle(e).outlineStyle + ' ' + getComputedStyle(e).outlineColor);
  // text: size, broken words, contrast, Latin
  const lum = (c) => { const v = c.map((x) => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const parse = (s) => { const m = /rgba?\(([^)]+)\)/.exec(s); if (!m) return null; const p = m[1].split(',').map(parseFloat); return { c: p.slice(0, 3), a: p.length > 3 ? p[3] : 1 }; };
  const bgOf = (e) => { for (let n = e; n; n = n.parentElement) { const p = parse(getComputedStyle(n).backgroundColor); if (p && p.a > .01) return p.c; } return [255, 255, 255]; };
  let minFont = 99; const small = []; const broken = []; const seen = new Set();
  const wk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = wk.nextNode(); n; n = wk.nextNode()) {
    const txt = n.nodeValue; if (!txt.trim()) continue; const e = n.parentElement;
    if (!e || ['SCRIPT', 'STYLE', 'OPTION'].includes(e.tagName) || !vis(e) || e.closest('.ed-menu, .site-header')) continue;
    const cs = getComputedStyle(e); const fs = parseFloat(cs.fontSize);
    if (fs < minFont) minFont = fs; if (fs < 12) { if (isNew(e)) small.push(txt.trim().slice(0, 20) + ' ' + fs); else (R.info.existingUnder12 = R.info.existingUnder12 || []).push(txt.trim().slice(0, 14) + ' ' + fs); }
    if (isNew(e)) {
      const fg = parse(cs.color).c; const bg = bgOf(e); const a = lum(fg), b = lum(bg); const ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
      const key = cs.color + '|' + bg.join(','); if (!seen.has(key)) { seen.add(key); R.contrast.push({ text: txt.trim().slice(0, 18), fg: cs.color, bg: 'rgb(' + bg.join(',') + ')', ratio: Math.round(ratio * 100) / 100 }); }
      if (ratio < 4.5) R.fails.push('contrast ' + ratio.toFixed(2) + ' ' + txt.trim().slice(0, 20));
      if (!e.closest('bdi')) { // a word cut across two lines
        const words = txt.split(/(\s+)/); let pos = 0;
        for (const wd of words) { if (wd.trim() && wd.length > 1) { const rg = document.createRange(); rg.setStart(n, pos); rg.setEnd(n, pos + wd.length); const tops = new Set([...rg.getClientRects()].map((r) => Math.round(r.top))); if (tops.size > 1) broken.push(wd); } pos += wd.length; }
      }
    }
  }
  R.info.minFont = minFont; if (R.info.existingUnder12) R.info.existingUnder12 = [...new Set(R.info.existingUnder12)]; if (small.length) R.fails.push('text under 12px: ' + small.join('; ')); if (broken.length) R.fails.push('word broken across lines: ' + broken.join(' | '));
  // Latin letters inside new parts outside left-to-right spans (the brand word QR is allowed)
  const lat = []; const w2 = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w2.nextNode(); n; n = w2.nextNode()) { const e = n.parentElement; if (!e || !vis(e) || !isNew(e) || e.closest('bdi, [dir=ltr]')) continue; const x = n.nodeValue.replace(/QR|https:\/\//g, ''); if (/[A-Za-z]/.test(x)) lat.push(n.nodeValue.trim().slice(0, 40)); }
  R.info.latinOutsideLtr = lat; if (lat.length) R.fails.push('Latin outside ltr: ' + lat.join(' | '));
  return R;
};
const RESULTS = {};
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
    RESULTS[s.out] = await page.evaluate(CHECK, s.w > 820);
    await page.screenshot({ path: path.join(IMG, s.out + '.png') });
    console.log('shot', s.out);
    await ctx.close();
  }
  fs.writeFileSync(path.join(__dirname, 'qa-checks.json'), JSON.stringify(RESULTS, null, 1));
  const bad = Object.entries(RESULTS).filter(([, r]) => r.fails.length); console.log(bad.length ? 'FAILS: ' + JSON.stringify(bad.map(([k, r]) => [k, r.fails]), null, 1) : 'all checks pass');
  await browser.close(); if (srv) srv.kill();
})();
