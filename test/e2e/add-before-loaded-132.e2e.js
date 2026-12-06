'use strict';

// #132: on a weak signal «أضف إلى السلة» shows before the ready design is on the product; a press then was lost
// ("add something first" flashed, nothing added). Now the editor says it is loading the design and the press goes on
// once it is there: one press, in the cart.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer } = require('./helpers');

test('«أضف إلى السلة» pressed while the ready design is still loading: said, then added (one press)', { timeout: 180000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  try {
    const lib = await (await fetch(`${srv.base}/api/library`)).json();
    const ready = lib.designs.find((d) => (d.products || []).includes('mug')).id;
    // The design's pictures arrive late (a weak mobile signal).
    await page.route(/\/library-art\//, async (route) => { await new Promise((r) => setTimeout(r, 6000)); await route.continue(); });
    await page.goto(`${srv.base}/editor?product=mug&library=${ready}`);
    await page.waitForSelector('#add-to-cart', { state: 'visible', timeout: 60000 });
    const early = await page.evaluate(() => !(window.__editor && window.__editor.canvas.getObjects().length));
    await page.click('#add-to-cart');
    if (early) {
      await page.waitForFunction(() => /بنجهّز التصميم/.test(document.body.innerText), null, { timeout: 10000 });
      assert.doesNotMatch(await page.evaluate(() => document.body.innerText), /ضيف حاجة الأول|أضف حاجة الأول/);
    }
    // One press: it ends in the cart once the design is there.
    // (Adding goes on to the cart page: read the cart once that page has loaded, not while it is changing.)
    await page.waitForURL(/\/cart/, { timeout: 90000 });
    await page.waitForLoadState('load');
    await page.waitForFunction(() => window.POD && POD.getCart && POD.getCart().length >= 1, null, { timeout: 15000 });
    const cart = await page.evaluate(() => POD.getCart());
    assert.strictEqual(cart.length, 1, JSON.stringify(cart).slice(0, 200));
    assert.ok(early, 'pressed before the design was on the product');
    assert.deepStrictEqual(errors, []);
  } finally {
    await ctx.close();
    await browser.close();
    await srv.close();
  }
});
