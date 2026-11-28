'use strict';

/**
 * Owner (28 Nov): a product picture that shows a ready design opens that design in the editor ("Edit this
 * design" on the picture), and the calligraphy board's own photo (a geometric rosette) has its ready design.
 * public/js/product.js (pp-edit-this), public/img/lifestyle/index.json (`design`), src/library-packs/cnc-uv.js.
 *
 * Run:  node --test test/e2e/product-edit-this.e2e.js
 */
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer } = require('./helpers');

let srv;
let browser;
let devices;

test.before(async () => {
  srv = await startServer();
  const pw = loadPlaywright();
  devices = pw.devices;
  browser = await pw.chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

for (const lang of ['ar', 'en']) {
  test(`calligraphy board (${lang}, 360 px): each design picture opens its design; the plain one has no button`, async () => {
    const ctx = await browser.newContext({ ...devices['Pixel 7'], viewport: { width: 360, height: 740 } });
    await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${srv.base}/product?id=calligraphy`, { waitUntil: 'networkidle' });
    const btn = page.locator('#pp-edit-this');
    // The styled photo comes first: the rosette.
    assert.strictEqual(await btn.getAttribute('href'), '/editor?library=cnc-cal-rosette&product=calligraphy&color=natural');
    assert.match(await btn.textContent(), lang === 'ar' ? /عدّل التصميم ده/ : /Edit this design/);
    const box = await btn.boundingBox();
    const photo = await page.locator('.pp-photo').boundingBox();
    assert.ok(box.height >= 44, `thumb size (${box.height})`);
    assert.ok(box.x >= photo.x && box.x + box.width <= photo.x + photo.width, 'inside the picture');
    // At the start side: right in Arabic, left in English.
    const startGap = lang === 'ar' ? photo.x + photo.width - (box.x + box.width) : box.x - photo.x;
    assert.ok(startGap < 20, `at the start corner (${startGap})`);
    assert.strictEqual(await page.evaluate(() => document.documentElement.scrollWidth), 360);

    await page.locator('[data-view="designed"]').click();
    assert.strictEqual(await btn.getAttribute('href'), '/editor?library=cnc-cal-bismillah&product=calligraphy&color=walnut');
    await page.locator('[data-view="plain"]').click();
    assert.ok(await btn.isHidden());

    // The button opens the rosette in the editor as one editable ornament.
    await page.locator('[data-view="life"]').click();
    await btn.click();
    await page.waitForFunction(() => window.__editor && window.__editor.canvas && window.__editor.canvas.getObjects().some((o) => o.name === 'art:twolayer-rosette'));
    assert.deepStrictEqual(errors, []);
    await ctx.close();
  });
}

test('a product whose photo has no design keeps a plain picture', async () => {
  const ctx = await browser.newContext({ ...devices['Pixel 7'] });
  const page = await ctx.newPage();
  await page.goto(`${srv.base}/product?id=mug`, { waitUntil: 'networkidle' });
  assert.ok(await page.locator('#pp-edit-this').isHidden());
  await ctx.close();
});
