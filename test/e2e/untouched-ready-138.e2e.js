'use strict';

// #138: just opening a ready design (no change) saved it as the customer's own design, so the next ready design said
// «تصميمك المحفوظ…» and the product page offered «كمّل تصميمي» for a design they had only looked at. Now an opened ready
// design is saved once it is changed (or added to the cart / «حفظ»), as one opened after a saved design already was.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer } = require('./helpers');

test('a ready design only looked at is not saved; the first change saves it', { timeout: 180000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const drafts = () => page.evaluate(async () => [...(await POD.drafts.list())].map((d) => (typeof d === 'string' ? d : d.key || d.productId)));
  try {
    const lib = await (await fetch(`${srv.base}/api/library?for=editor`)).json();
    const ids = lib.designs.filter((d) => d && d.id && !d.licensed && (!d.productId || d.productId === 'tshirt')).map((d) => d.id).slice(0, 2);
    assert.strictEqual(ids.length, 2, JSON.stringify(lib).slice(0, 300));
    for (const id of ids) {
      await page.goto(`${srv.base}/editor?product=tshirt&library=${encodeURIComponent(id)}`);
      await page.waitForFunction(() => window.__editor && window.__editor.canvas.getObjects().length > 0, null, { timeout: 60000 });
      await page.waitForTimeout(2500); // (the automatic save runs 0.6 s after a change)
      assert.deepStrictEqual(await drafts(), [], `${id}: nothing saved by just opening it`);
      assert.strictEqual(await page.isVisible('#ed-saved'), false, 'no «اتحفظ»');
      assert.strictEqual(await page.locator('.draft-bar [data-held]').count(), 0, 'no «تصميمك المحفوظ» notice');
    }
    // A change: now it is the customer's design.
    await page.evaluate(() => { const c = window.__editor.canvas; const o = c.getObjects()[0]; o.set({ left: o.left + 20 }); o.setCoords(); c.fire('object:modified', { target: o }); });
    await page.waitForFunction(async () => (await POD.drafts.list()).length === 1, null, { timeout: 15000 });
    await page.waitForSelector('#ed-saved:not([hidden])', { timeout: 15000 }); // (the save finished: «اتحفظ»)
    // The product page: no «كمّل تصميمي» before; after the change it is there.
    await page.goto(`${srv.base}/product?id=tshirt`);
    await page.waitForSelector('#pp-new:not([hidden])', { timeout: 15000 });
    assert.deepStrictEqual(errors, []);
  } finally {
    await ctx.close();
    await browser.close();
    await srv.close();
  }
});
