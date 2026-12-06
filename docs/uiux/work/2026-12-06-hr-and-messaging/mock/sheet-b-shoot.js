// Shoots sheet-b.html into sheet-b-part1.png, sheet-b-part2.png, ... (no part taller than 3,600 px, cut between sections).
// One command:  NODE_PATH=/opt/node-tools/node_modules node docs/uiux/work/2026-12-06-hr-and-messaging/mock/sheet-b-shoot.js
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const DIR = path.resolve(__dirname, '..');
const MAX = 3600, W = 1560;
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: 1200 }, deviceScaleFactor: 2 });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  page.on('requestfailed', r => errors.push('failed: ' + r.url()));
  await page.goto('file://' + path.join(DIR, 'sheet-b.html'));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth > 0), null, { timeout: 30000 });
  const info = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    secs: [...document.querySelectorAll('main > section')].map(s => { const r = s.getBoundingClientRect(); return { top: r.top + scrollY, bottom: r.bottom + scrollY }; }),
    total: document.documentElement.scrollHeight,
  }));
  if (info.sw > W) { console.log('SIDEWAYS SCROLL: ' + info.sw); process.exitCode = 1; }
  // greedy: group sections into parts no taller than MAX, cut in the gap between two sections
  const parts = []; let start = 0, i = 0;
  while (i < info.secs.length) {
    let j = i;
    while (j + 1 < info.secs.length && info.secs[j + 1].bottom + 4 - start <= MAX) j++;
    const end = j + 1 < info.secs.length ? Math.floor((info.secs[j].bottom + info.secs[j + 1].top) / 2) : info.total;
    parts.push({ y: Math.floor(start), h: Math.ceil(end - start) });
    start = end; i = j + 1;
  }
  for (const f of fs.readdirSync(DIR)) if (/^sheet-b-part\d+\.png$/.test(f)) fs.unlinkSync(path.join(DIR, f));
  for (let k = 0; k < parts.length; k++) {
    const p = parts[k];
    const file = path.join(DIR, `sheet-b-part${k + 1}.png`);
    await page.screenshot({ path: file, fullPage: true, clip: { x: 0, y: p.y, width: W, height: p.h } });
    console.log(`sheet-b-part${k + 1}.png  ${W} x ${p.h}${p.h > MAX ? '  TOO TALL' : ''}`);
    if (p.h > MAX) process.exitCode = 1;
  }
  if (errors.length) { console.log('console errors:\n' + errors.join('\n')); process.exitCode = 1; }
  await browser.close();
})();
