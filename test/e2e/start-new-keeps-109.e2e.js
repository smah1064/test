'use strict';

// #109, Management's decision of 1 Dec (option A): «ابدأ تصميم جديد» never deletes. It keeps the saved design and opens
// a fresh copy of the ready design (or product) it came from, saved as a design of its own once changed. The product
// page offers «كمّل تصميمي» and «صمّم واحد جديد» when something is saved. The QA case: two mugs from the same ready
// design, one for Layla, one for Nadia.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer } = require('./helpers');

test('two mugs from the same ready design: «ابدأ تصميم جديد» keeps the first; the product page offers a new one', { timeout: 180000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  let asked = 0;
  page.on('dialog', (d) => { asked += 1; d.dismiss().catch(() => {}); });
  try {
    const lib = await (await fetch(`${srv.base}/api/library`)).json();
    const ready = lib.designs.find((d) => (d.products || []).includes('mug')).id;
    const ready1 = () => page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product && window.__editor.canvas.getObjects().length > 0, null, { timeout: 60000 });
    const drafts = () => page.evaluate(async () => (await POD.drafts.list()).map((d) => d.key || d.productId).sort());
    const waitDrafts = async (n) => { for (let i = 0; i < 40; i++) { if ((await drafts()).length === n) return; await page.waitForTimeout(400); } assert.fail(`not ${n} saved designs: ${(await drafts()).join(', ')}`); };
    // Writes a name on the design (its first text, else moves the first object) and marks it changed.
    const write = (name) => page.evaluate((nm) => {
      const c = window.__editor.canvas;
      const o = c.getObjects().find((x) => x.type === 'i-text' || x.type === 'textbox') || c.getObjects()[0];
      if (o.text !== undefined) o.set({ text: nm }); else o.set({ left: (o.left || 0) + 7, name: nm });
      c.fire('object:modified', { target: o });
    }, name);
    const marker = () => page.evaluate(() => { const o = window.__editor.canvas.getObjects().find((x) => x.type === 'i-text' || x.type === 'textbox') || window.__editor.canvas.getObjects()[0]; return o.text !== undefined ? o.text : o.name || ''; });

    // 1. Layla's mug, saved.
    await page.goto(`${srv.base}/editor?product=mug&library=${ready}`);
    await ready1();
    await write('Layla');
    await waitDrafts(1);

    // 2. The same ready design again: Layla's comes back, with «ابدأ تصميم جديد».
    await page.goto(`${srv.base}/editor?product=mug&library=${ready}`);
    await ready1();
    assert.strictEqual(await marker(), 'Layla');
    await page.waitForSelector('.draft-bar [data-draft="new"]');
    await page.click('.draft-bar [data-draft="new"]');
    await page.waitForURL(/fresh=1/);
    await ready1();
    assert.strictEqual(asked, 0, 'no browser box: nothing is deleted any more');
    assert.notStrictEqual(await marker(), 'Layla', 'a fresh copy of the ready design');
    assert.strictEqual(await page.evaluate(() => window.__editor.st.libraryId), ready);
    await page.waitForTimeout(1200);
    assert.deepStrictEqual(await drafts(), ['mug'], 'just opening it changes nothing');
    assert.match(await page.innerText('.draft-bar'), /هيتحفظ كتصميم جديد جنبه/);

    // 3. Nadia's mug: a design of its own; Layla's is as it was.
    await write('Nadia');
    await waitDrafts(2);
    const keys = await drafts();
    assert.ok(keys.includes('mug') && keys.some((k) => /^mug~/.test(k)), keys.join(', '));
    assert.match(page.url(), /draft=mug(~|%7E)/);
    assert.doesNotMatch(page.url(), /fresh=1/, 'a reload goes on with Nadia\'s');
    const first = await page.evaluate(async () => POD.drafts.get('mug'));
    assert.ok(JSON.stringify(first.designs).includes('Layla') || JSON.stringify(first.designs).includes('"name":"Layla"'), 'Layla\'s kept');
    await page.reload();
    await ready1();
    assert.strictEqual(await marker(), 'Nadia');

    // 4. The product page: «كمّل تصميمي» and «صمّم واحد جديد».
    await page.goto(`${srv.base}/product?id=mug`);
    await page.waitForSelector('#pp-new:not([hidden])');
    assert.match(await page.innerText('#pp-scratch-title'), /كمّل تصميمي/);
    // (Each choice says what it opens: issue #134; test/e2e/p134-product-stats.e2e.js has both languages.)
    assert.strictEqual(await page.innerText('#pp-scratch-text'), 'افتح تصميمك المحفوظ وكمّل من مكان ما وقفت.');
    assert.match(await page.innerText('#pp-new'), /صمّم واحد جديد/);
    assert.match(await page.innerText('#pp-new'), /منتج فاضي: ضيف كلامك وصورك وأشكالك\. تصميمك المحفوظ هيفضل زي ما هو\./);
    await page.click('#pp-new');
    await page.waitForURL(/fresh=1/);
    await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product);
    await page.waitForTimeout(1200);
    assert.strictEqual((await drafts()).length, 2, 'a new one only once changed');
    assert.deepStrictEqual(errors, []);
  } finally {
    await ctx.close();
    await browser.close();
    await srv.close();
  }
});
