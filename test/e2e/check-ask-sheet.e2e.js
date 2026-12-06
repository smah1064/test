'use strict';

// QA #25 (28 Nov): what the print check finds at "Add to cart" was asked in the browser's own confirm box, and one OK put
// a blank T-shirt in the cart. Now it is the shop's own sheet with "Go back and fix" first, and a piece with nothing
// inside its print area is not added at all.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, newContext, openEditor } = require('./helpers');

let srv;
let browser;
test.before(async () => {
  srv = await startServer();
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function textAt(page, where) {
  await page.evaluate((w) => {
    const ed = window.__editor;
    const a = ed.st.product.sides[0].printArea;
    const x = w === 'outside' ? a.x + a.w + 400 : a.x + a.w / 2;
    const tx = new fabric.IText('Mona', { fontFamily: 'Cairo', fontSize: 40, fill: '#111111', originX: 'center', originY: 'center', left: x, top: a.y + a.h / 2 });
    ed.canvas.add(tx);
    ed.canvas.fire('object:modified', { target: tx });
  }, where);
  await page.waitForTimeout(300);
}

test('everything outside the print area: not added, said why; no browser box', { timeout: 120000 }, async () => {
  const ctx = await newContext(browser);
  try {
    const page = await openEditor(ctx, srv.base, 'tshirt', '&color=white&size=M');
    const boxes = [];
    page.on('dialog', (d) => boxes.push(d.message()));
    await page.evaluate(() => { window.__keepCheckAsk = true; });
    await textAt(page, 'outside');
    await page.click('#add-to-cart');
    await page.waitForTimeout(2500);
    assert.ok(!/\/cart/.test(page.url()), 'still in the editor');
    assert.deepStrictEqual(boxes, [], 'no browser box');
    assert.ok(await page.locator('#check-ask').isHidden(), 'not asked: stopped');
    assert.match(await page.locator('body').innerText(), /nothing would be printed/);
  } finally {
    await ctx.close();
  }
});

test('a milder point: the shop\'s sheet lists it; "Go back and fix" stays, "Add to cart anyway" adds', { timeout: 120000 }, async () => {
  const ctx = await newContext(browser);
  try {
    const page = await openEditor(ctx, srv.base, 'mug');
    await page.evaluate(() => { window.__keepCheckAsk = true; });
    // The sample heading left as it is: a point to check, not a stop.
    await page.click('.tools [data-flyout="text"]');
    if (await page.isVisible('#flyout-text')) await page.locator('#text-presets button').first().click();
    await page.waitForSelector('#p-text');
    await page.click('#add-to-cart');
    await page.waitForSelector('#check-ask:not([hidden])', { timeout: 30000 });
    assert.match(await page.locator('#check-ask-title').innerText(), /Please check before ordering/);
    assert.ok((await page.locator('#check-ask-list li').count()) >= 1);
    assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.id), 'check-ask-fix', '"Go back and fix" first');
    await page.click('#check-ask-fix');
    await page.locator('#check-ask').waitFor({ state: 'hidden' }); // (c7 #210: waits for it, not 500 ms)
    assert.ok(await page.locator('#check-ask').isHidden());
    assert.ok(!/\/cart/.test(page.url()), 'back in the editor');
    await page.click('#add-to-cart');
    await page.waitForSelector('#check-ask:not([hidden])', { timeout: 30000 });
    await page.click('#check-ask-add');
    await page.waitForURL(/\/cart/, { timeout: 30000 });
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});
