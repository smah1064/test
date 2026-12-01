'use strict';

// #115: each new name-list field («{الاسم}», then «{الوظيفة}»…) landed exactly on the one before, and the cards printed
// them over each other. Now each goes a line under the last one, inside the print area.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer } = require('./helpers');

test('name-list fields: the second and third go under the first, not on top of it', { timeout: 180000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  try {
    await page.goto(`${srv.base}/editor?product=bizcards&names=1`);
    await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product);
    await page.setInputFiles('#merge-file', { name: 'names.csv', mimeType: 'text/csv', buffer: Buffer.from('الاسم,الوظيفة,الموبايل\nأحمد علي,مدير,01012345678\nمنى حسن,مهندسة,01112345678\n') });
    await page.waitForFunction(() => window.__editor.st.mergeList && window.__editor.st.mergeList.rows.length === 2, null, { timeout: 15000 });
    for (const i of [0, 1, 2]) {
      await page.evaluate((k) => document.querySelector(`[data-merge-field="${k}"]`).click(), i);
      await page.waitForFunction((n) => window.__editor.canvas.getObjects().filter((o) => /\{/.test(o.text || '')).length === n, i + 1);
    }
    const boxes = await page.evaluate(() => window.__editor.canvas.getObjects().filter((o) => /\{/.test(o.text || '')).map((o) => { o.setCoords(); const b = o.getBoundingRect(true, true); return { text: o.text, top: b.top, bottom: b.top + b.height, left: b.left, right: b.left + b.width }; }));
    assert.deepStrictEqual(boxes.map((b) => b.text), ['{الاسم}', '{الوظيفة}', '{الموبايل}']);
    for (let i = 1; i < boxes.length; i++) assert.ok(boxes[i].top >= boxes[i - 1].bottom - 1, `${boxes[i].text} under ${boxes[i - 1].text}: ${JSON.stringify(boxes)}`);
    assert.deepStrictEqual(errors, []);
  } finally {
    await ctx.close();
    await browser.close();
    await srv.close();
  }
});
