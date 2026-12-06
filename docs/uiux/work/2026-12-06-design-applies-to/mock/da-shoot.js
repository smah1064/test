// da- lot (#350): shoots the mock pages into ../img as <picture>.png at deviceScaleFactor 2, and checks each page in the browser.
//   cd /home/user/test/docs/uiux/work/2026-12-06-design-applies-to/mock && node da-words-build.js && node da-build.js && NODE_PATH=/opt/node-tools/node_modules node da-shoot.js [page ...]
// (starts its own read-only static server on port 4850: da-serve.js). A picture taller than 2,400 px at 2x is cut at a row or card edge into -1, -2 ...
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const IMG = path.join(__dirname, '..', 'img');
const BASE = 'http://127.0.0.1:4850';
const SHOTS = [
  { page: 'da-s1', out: 'da-s1-ar-360', w: 360, mode: 'full' },
  { page: 'da-s2', out: 'da-s2-ar-360', w: 360, mode: 'full' },
  { page: 'da-s2-warn', out: 'da-s2-ar-360-warn', w: 360, mode: 'view' },
  { page: 'da-s2-after', out: 'da-s2-ar-360-after', w: 360, mode: 'view' },
  { page: 'da-s3', out: 'da-s3-ar-360', w: 360, mode: 'full' },
  { page: 'da-s4', out: 'da-s4-ar-360', w: 360, mode: 'full' },
  { page: 'da-s5', out: 'da-s5-ar-360', w: 360, mode: 'view' },
  { page: 'da-s6a', out: 'da-s6-ar-360-a', w: 360, mode: 'view' },
  { page: 'da-s6b', out: 'da-s6-ar-360-b', w: 360, mode: 'view' },
  { page: 'da-s6c', out: 'da-s6-ar-360-c', w: 360, mode: 'view' },
  { page: 'da-s7-mgmt', out: 'da-s7-ar-360-mgmt', w: 360, mode: 'view' },
  { page: 'da-s7-cat', out: 'da-s7-ar-360-cat', w: 360, mode: 'view' },
  { page: 'da-s14', out: 'da-s14-ar-1366', w: 1366, mode: 'tall' }
];
const RESULTS = [];

async function check(page, w) {
  return page.evaluate((w) => {
    const R = { fails: [], pairs: {}, info: {} };
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (e.checkVisibility ? e.checkVisibility({ checkVisibilityCSS: true }) : true); };
    const de = document.documentElement;
    R.info.scrollWidth = de.scrollWidth; R.info.innerWidth = window.innerWidth; R.info.scrollHeight = de.scrollHeight;
    if (de.scrollWidth > window.innerWidth + 0) R.fails.push('sideways: scrollWidth ' + de.scrollWidth + ' > ' + window.innerWidth);
    document.querySelectorAll('.na-panel-body, .da-sheet-body').forEach((b) => { if (b.scrollWidth > b.clientWidth + 1) R.fails.push('inner sideways scroll in ' + b.className + ' ' + b.scrollWidth + '>' + b.clientWidth); });
    if (document.documentElement.dir !== 'rtl') R.fails.push('not rtl');
    // nothing outside the screen (sideways) and every tap target
    const targets = [...document.querySelectorAll('button, a[href], [role=checkbox], label.rd-switch, .na-find input, summary')].filter(vis);
    let minH = 999; let minW = 999;
    for (const e of targets) {
      const r = e.getBoundingClientRect();
      if (r.left < -0.5 || r.right > window.innerWidth + 0.5) R.fails.push('cut at the side: ' + (e.textContent || e.className).trim().slice(0, 30) + ' ' + Math.round(r.left) + '..' + Math.round(r.right));
      if (e.closest('[inert], .na-side')) continue;
      minH = Math.min(minH, r.height); minW = Math.min(minW, r.width);
      if (r.height < 43.5) R.fails.push('target ' + Math.round(r.height) + ' px high: ' + (e.getAttribute('aria-label') || e.textContent || e.className).trim().slice(0, 40));
    }
    R.info.targets = targets.length; R.info.minTargetH = Math.round(minH * 10) / 10; R.info.minTargetW = Math.round(minW * 10) / 10;
    // every text: size, word broken, contrast
    const lum = (c) => { const v = c.map((x) => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
    const parse = (s) => { const m = /rgba?\(([^)]+)\)/.exec(s); if (!m) return null; const p = m[1].split(',').map((x) => parseFloat(x)); return { c: p.slice(0, 3), a: p.length > 3 ? p[3] : 1 }; };
    const bgOf = (e) => { for (let n = e; n; n = n.parentElement) { const p = parse(getComputedStyle(n).backgroundColor); if (p && p.a > 0.01) return p.c; } return [255, 255, 255]; };
    const hex = (c) => '#' + c.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('');
    let minFont = 99; const small = []; const broken = []; const latinDigits = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const seen = new Set();
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const txt = n.nodeValue; if (!txt.trim()) continue;
      const e = n.parentElement; if (!e || ['SCRIPT', 'STYLE', 'TITLE'].includes(e.tagName) || !vis(e)) continue;
      if (e.closest('.visually-hidden')) continue;
      const cs = getComputedStyle(e); const fs = parseFloat(cs.fontSize);
      minFont = Math.min(minFont, fs); if (fs < 12) small.push(txt.trim().slice(0, 20) + ' ' + fs);
      // contrast
      const fg = parse(cs.color); const bg = bgOf(e);
      const dis = e.closest('button:disabled');
      if (fg && !dis) {
        const l1 = lum(fg.c), l2 = lum(bg); const ratio = (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05);
        const key = hex(fg.c) + ' on ' + hex(bg); R.pairs[key] = Math.round(ratio * 100) / 100;
        if (ratio < 4.5 && !e.closest('.da-page-behind')) R.fails.push('contrast ' + ratio.toFixed(2) + ' ' + key + ' "' + txt.trim().slice(0, 24) + '"');
        if (parseFloat(cs.opacity) < 1 || (e.closest('[style*=opacity]'))) R.fails.push('opacity on text: ' + txt.trim().slice(0, 20));
      }
      // words broken across lines
      const words = [...txt.matchAll(/\S+/g)];
      for (const m of words) {
        const rg = document.createRange(); rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length);
        const rects = [...rg.getClientRects()].filter((r) => r.width > 0.5);
        if (rects.length > 1) { const tops = new Set(rects.map((r) => Math.round(r.top / 4))); if (tops.size > 1) broken.push(m[0].slice(0, 24)); }
      }
      if (/[0-9]/.test(txt) && !e.closest('bdi[dir=ltr], .rd-id, input, .da-neon')) latinDigits.push(txt.trim().slice(0, 30));
    }
    R.info.minFont = minFont;
    if (small.length) R.fails.push('text under 12 px: ' + small.slice(0, 4).join(' | '));
    if (broken.length) R.fails.push('word broken across lines: ' + [...new Set(broken)].slice(0, 6).join(' | '));
    if (latinDigits.length) R.fails.push('Latin digits: ' + [...new Set(latinDigits)].slice(0, 4).join(' | '));
    // the numbers add up
    const ticked = [...document.querySelectorAll('.da-row .da-pick[aria-checked=true]')].length;
    const sum = document.querySelector('.da-sumline');
    const AR = '٠١٢٣٤٥٦٧٨٩'; const toN = (s) => parseInt(s.replace(/[٠-٩]/g, (d) => AR.indexOf(d)), 10);
    R.info.ticked = ticked; R.info.total = document.querySelectorAll('.da-row').length;
    if (sum) {
      const m = sum.textContent.match(/على\s+([٠-٩]+)?\s*(منتج|منتجين|منتجات|منتج واحد)/);
      const shown = /منتج واحد/.test(sum.textContent) ? 1 : (m && m[1] ? toN(m[1]) : null);
      R.info.summary = sum.textContent.trim();
      if (shown !== ticked) R.fails.push('summary says ' + shown + ' but ' + ticked + ' rows are ticked');
    }
    let groupSum = 0;
    document.querySelectorAll('.da-group[data-g]').forEach((g) => {
      const tg = g.querySelector('.da-gtoggle .na-tag'); if (!tg) return;
      const mm = tg.textContent.match(/([٠-٩]+)\s*من\s*([٠-٩]+)/); if (!mm) return;
      const rows = g.querySelectorAll('.da-row'); const on = g.querySelectorAll('.da-row .da-pick[aria-checked=true]').length;
      groupSum += toN(mm[1]);
      if (toN(mm[1]) !== on || toN(mm[2]) !== rows.length) R.fails.push('group ' + g.dataset.g + ' says ' + tg.textContent + ' but ' + on + '/' + rows.length);
    });
    R.info.groupSum = groupSum;
    // greyed warnings: a glyph and words, never colour alone
    document.querySelectorAll('.da-why').forEach((p) => { if (!p.textContent.includes('⚠') || p.textContent.trim().length < 6) R.fails.push('warning without glyph or words'); });
    return R;
  }, w);
}

async function cuts(page, total, maxH) {
  const ys = await page.evaluate(() => {
    const out = new Set();
    document.querySelectorAll('.da-group, .da-row, .na-card, .na-note, .da-groups, .da-back, .na-actions').forEach((e) => { out.add(Math.round(e.getBoundingClientRect().top + window.scrollY)); });
    return [...out].sort((a, b) => a - b);
  });
  const parts = []; let start = 0; const n = Math.ceil(total / maxH); const target = total / n;
  while (total - start > maxH) {
    const cand = ys.filter((y) => y > start + target * 0.6 && y <= Math.min(start + target * 1.08, start + maxH));
    const at = cand.length ? cand[cand.length - 1] : Math.round(start + target);
    parts.push([start, at]); start = at;
  }
  parts.push([start, total]);
  return parts;
}

async function shoot(browser, s) {
  const ctx = await browser.newContext({ viewport: { width: s.w, height: s.w < 500 ? 780 : 860 }, deviceScaleFactor: 2, hasTouch: s.w < 500, isMobile: s.w < 500, locale: 'ar-EG', timezoneId: 'Africa/Cairo' });
  const page = await ctx.newPage();
  const errors = []; const bad = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 160)); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
  page.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url().replace(BASE, '')); });
  await page.goto(`${BASE}/mock/${s.page}.html`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  await page.evaluate(() => { if (!document.querySelector('dialog.ask-form[open]') && document.activeElement) document.activeElement.blur(); });
  if (s.mode === 'full') {
    const h = await page.evaluate(() => Math.ceil(document.documentElement.scrollHeight));
    await page.setViewportSize({ width: s.w, height: Math.max(h, 780) }); await page.waitForTimeout(200);
  } else if (s.mode === 'tall') {
    const need = await page.evaluate(() => { const p = document.querySelector('.na-panel'), b = p.querySelector('.na-panel-body'); b.scrollTop = 0; return Math.ceil(p.getBoundingClientRect().height - b.clientHeight + b.scrollHeight) + 2; });
    await page.setViewportSize({ width: s.w, height: Math.max(need, 860) }); await page.waitForTimeout(300);
  }
  const R = await check(page, s.w);
  if (errors.length) R.fails.push('console: ' + errors.join(' | '));
  if (bad.length) R.fails.push('bad responses: ' + bad.join(' | '));
  const total = await page.evaluate(() => Math.ceil(document.documentElement.scrollHeight));
  const files = [];
  const maxH = 1200; // 2,400 px at 2x
  const parts = total > maxH ? await cuts(page, total, maxH) : [[0, total]];
  for (let i = 0; i < parts.length; i++) {
    const [y0, y1] = parts[i];
    const name = parts.length > 1 ? `${s.out}-${i + 1}.png` : `${s.out}.png`;
    await page.screenshot({ path: path.join(IMG, name), fullPage: true, clip: { x: 0, y: y0, width: s.w, height: y1 - y0 } });
    files.push(name + ' (' + (y1 - y0) * 2 + ' px high)');
  }
  R.out = s.out; R.files = files; R.cssHeight = total;
  RESULTS.push(R);
  await ctx.close();
}

(async () => {
  const srv = spawn('node', [path.join(__dirname, 'da-serve.js'), '4850'], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 700));
  const want = process.argv.slice(2);
  const b = await chromium.launch();
  try {
    for (const s of SHOTS) { if (want.length && !want.includes(s.page)) continue; try { await shoot(b, s); } catch (e) { console.log('FAIL ' + s.page + ': ' + String(e.message || e).slice(0, 300)); process.exitCode = 1; } }
  } finally { await b.close(); srv.kill(); }
  for (const R of RESULTS) {
    console.log((R.fails.length ? 'FAIL ' : 'ok   ') + R.out + ' | ' + R.files.join(', '));
    console.log('     scrollWidth ' + R.info.scrollWidth + '/' + R.info.innerWidth + ' minFont ' + R.info.minFont + ' minTarget ' + R.info.minTargetH + 'x' + R.info.minTargetW + ' (' + R.info.targets + ') ticked ' + R.info.ticked + '/' + R.info.total + (R.info.summary ? ' | ' + R.info.summary : ''));
    for (const f of R.fails) console.log('     ! ' + f);
  }
  fs.writeFileSync(path.join(__dirname, 'da-checks.json'), JSON.stringify(RESULTS, null, 1));
  if (RESULTS.some((R) => R.fails.length)) process.exitCode = 1;
})();
