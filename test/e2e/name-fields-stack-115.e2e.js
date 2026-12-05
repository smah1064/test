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
  let page = await ctx.newPage();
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
    // QA, 1 Dec: six fields (name, title, phone, email, company, city): none on top of another, all inside the card.
    // (A new visitor: the design above isn't brought back.)
    const ctx2 = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    page = await ctx2.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(`${srv.base}/editor?product=bizcards&names=1`);
    await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product);
    await page.setInputFiles('#merge-file', { name: 'six.csv', mimeType: 'text/csv', buffer: Buffer.from('Name,Title,Phone,Email,Company,City\nAhmed Ali,Manager,01012345678,a@example.com,Nile Co,Cairo\n') });
    await page.waitForFunction(() => window.__editor.st.mergeList && window.__editor.st.mergeList.columns.length === 6, null, { timeout: 15000 });
    // (A list with a «Name» column puts {Name} on the card by itself; the others are added one by one.)
    await page.waitForSelector('[data-merge-field="5"]', { state: 'attached' });
    for (let i = 0; i < 6; i++) {
      const n = await page.evaluate((k) => {
        const on = () => window.__editor.canvas.getObjects().filter((o) => /\{/.test(o.text || '')).length;
        const f = `{${window.__editor.st.mergeList.columns[k]}}`;
        if (!window.__editor.canvas.getObjects().some((o) => o.text === f)) { document.querySelector(`[data-merge-field="${k}"]`).click(); return on() + 1; }
        return on();
      }, i);
      await page.waitForFunction((m) => window.__editor.canvas.getObjects().filter((o) => /\{/.test(o.text || '')).length === m, n);
    }
    const six = await page.evaluate(() => {
      const c = window.__editor.canvas;
      return c.getObjects().filter((o) => /\{/.test(o.text || '')).map((o) => { o.setCoords(); const b = o.getBoundingRect(true, true); return { text: o.text, top: b.top, bottom: b.top + b.height }; }).sort((p, q) => p.top - q.top);
    });
    assert.strictEqual(six.length, 6);
    for (let i = 1; i < six.length; i++) assert.ok(six[i].top >= six[i - 1].bottom - 1, `${six[i].text} over ${six[i - 1].text}: ${JSON.stringify(six)}`);
    assert.deepStrictEqual(six.map((b) => b.text), ['{Name}', '{Title}', '{Phone}', '{Email}', '{Company}', '{City}'], 'in the order added');
    // All six the same size (the sixth came out bigger than the five made smaller before it: QA on #115).
    const sizes = await page.evaluate(() => window.__editor.canvas.getObjects().filter((o) => /\{/.test(o.text || '')).map((o) => o.fontSize * Math.abs(o.scaleY || 1)));
    assert.ok(Math.max(...sizes) - Math.min(...sizes) < 0.6, JSON.stringify(sizes));
    // Two fields moved on top of each other: the print check says so.
    const warned = await page.evaluate(() => {
      const c = window.__editor.canvas;
      const [a, b] = c.getObjects().filter((o) => /\{/.test(o.text || ''));
      b.set({ top: a.top, left: a.left });
      b.setCoords();
      c.fire('object:modified', { target: b });
      return new Promise((r) => setTimeout(() => r(document.body.innerText), 1200));
    });
    assert.match(warned, /on top of each other and would print as one|فوق بعض وهيتطبعوا متداخلين/);
    // The names in Arabic quotes on the Arabic page (#135: they were “…”).
    if (/فوق بعض وهيتطبعوا متداخلين/.test(warned)) assert.match(warned, /«\u2068?\{Name\}\u2069?» و«\u2068?\{/, warned.slice(0, 300));
    assert.deepStrictEqual(errors, []);
  } finally {
    await ctx.close();
    await browser.close();
    await srv.close();
  }
});
