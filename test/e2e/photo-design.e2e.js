'use strict';

// Owner, 28 Nov: the design in a product's photo is a ready design; the product page offers it under the photo.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer } = require('./helpers');

test('product page: "Use the design in this photo" opens that ready design on the product', { timeout: 120000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  try {
    for (const [lang, pid, label] of [['en', 'tshirt', /Use the design in this photo/], ['ar', 'acrylicnameplate', /استخدم التصميم اللي في الصورة/]]) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
      await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(`${srv.base}/product?id=${pid}`);
      await page.waitForSelector('#pp-photo-design:not([hidden]) a');
      assert.match(await page.textContent('#pp-photo-design'), label);
      const href = await page.getAttribute('#pp-photo-design a', 'href');
      assert.match(href, new RegExp(`^/design\\?id=ph-${pid}&product=${pid}&color=`));
      // The plain product picture has no design to use.
      await page.click('#pp-gallery [data-view="plain"]');
      assert.ok(await page.isHidden('#pp-photo-design'));
      await page.click('#pp-gallery [data-view="life"]');
      await Promise.all([page.waitForURL(/\/design\?id=ph-/), page.click('#pp-photo-design a')]);
      await page.waitForSelector('h1');
      assert.strictEqual(await page.evaluate(() => new URLSearchParams(location.search).get('id')), `ph-${pid}`);
      const scroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(scroll <= 0, `no sideways scrolling (${scroll})`);
      assert.deepStrictEqual(errors, []);
      await ctx.close();
    }
    // A product whose photo design is not a template yet (the mug): no button.
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(`${srv.base}/product?id=mug`);
    await page.waitForSelector('#pp-gallery');
    assert.ok(await page.isHidden('#pp-photo-design'));
    await ctx.close();
  } finally {
    await browser.close();
    await srv.close();
  }
});
