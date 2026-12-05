'use strict';

// Owner, 28 Nov: the design in a product's photo is a ready design; the product page opens it from the photo
// (one button with the UI/UX chat's "Edit this design").
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer } = require('./helpers');

test('product page: the photo of a product opens its own ready design ("Edit this design")', { timeout: 120000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  try {
    for (const [lang, pid, label] of [['en', 'tshirt', /Edit this design/], ['ar', 'acrylicnameplate', /عدّل التصميم ده/]]) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
      await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(`${srv.base}/product?id=${pid}`);
      await page.waitForSelector('#pp-gallery [data-view="life"]');
      await page.click('#pp-gallery [data-view="life"]').catch(() => {});
      await page.waitForSelector('#pp-edit-this:not([hidden])');
      assert.match(await page.textContent('#pp-edit-this'), label);
      const href = await page.getAttribute('#pp-edit-this', 'href');
      assert.match(href, new RegExp(`^/editor\\?library=ph-${pid}&product=${pid}&color=`));
      // The plain product picture has no design to open.
      await page.click('#pp-gallery [data-view="plain"]');
      assert.ok(await page.isHidden('#pp-edit-this'));
      const scroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(scroll <= 0, `no sideways scrolling (${scroll})`);
      assert.deepStrictEqual(errors, []);
      await ctx.close();
    }
  } finally {
    await browser.close();
    await srv.close();
  }
});
