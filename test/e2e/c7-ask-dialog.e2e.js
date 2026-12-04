'use strict';

// Code check (#210), batch 5: the site's question box (POD.ask, a <dialog>) closes as "No" on a tap OUTSIDE it only.
// MDN: light dismiss is a tap "outside it"; a tap on the dialog's own padding also has the dialog as its target.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, newContext } = require('./helpers');

let srv;
let browser;
test.before(async () => {
  srv = await startServer();
  const { chromium } = loadPlaywright();
  browser = await chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('the question box: a tap on its own padding leaves it open; a tap on the dimmed area answers "No"; "Yes" still works', { timeout: 60000 }, async () => {
  const ctx = await newContext(browser);
  try {
    const page = await ctx.newPage();
    await page.goto(`${srv.base}/`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.POD && typeof window.POD.ask === 'function');
    const askNow = () => page.evaluate(() => { window.__answer = 'waiting'; window.POD.ask({ title: 'Remove this item?', text: 'It leaves your cart.' }).then((a) => { window.__answer = a; }); });
    const answer = () => page.evaluate(() => window.__answer);

    await askNow();
    const box = await page.locator('dialog.pod-ask').boundingBox();
    // Inside the box, in its padding (top-left corner, and just under the buttons).
    await page.mouse.click(box.x + 6, box.y + 6);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height - 4);
    await page.waitForTimeout(100);
    assert.strictEqual(await answer(), 'waiting', 'still asking after taps on its own padding');
    assert.ok(await page.locator('dialog.pod-ask').isVisible());
    // The dimmed area around it.
    await page.mouse.click(10, 10);
    await page.waitForFunction(() => window.__answer !== 'waiting');
    assert.strictEqual(await answer(), false);
    assert.strictEqual(await page.locator('dialog.pod-ask').count(), 0);

    await askNow();
    await page.click('dialog.pod-ask [data-ask-yes]');
    await page.waitForFunction(() => window.__answer !== 'waiting');
    assert.strictEqual(await answer(), true);
  } finally {
    await ctx.close();
  }
});
