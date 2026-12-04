'use strict';

// #159: an embroidered T-shirt's cart line said «الطباعة: …». Embroidery isn't printing: the line says «التطريز: …» /
// "Embroidered: …"; a printed mug keeps «الطباعة:» / "Printed:".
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

async function toCart(ctx, productId, extra) {
  const page = await openEditor(ctx, srv.base, productId, extra);
  await page.evaluate(() => {
    const ed = window.__editor;
    const a = ed.st.product.sides[0].printArea;
    const o = new fabric.IText('Ahmed', { left: a.x + a.w / 2, top: a.y + a.h / 2, originX: 'center', originY: 'center', fontSize: 40, fill: '#111111' });
    ed.canvas.add(o);
    ed.canvas.fire('object:modified', { target: o });
  });
  await page.click('#add-to-cart');
  await page.waitForURL(/\/cart/, { timeout: 60000 });
  await page.waitForSelector('.cart-entry .meta', { timeout: 30000 });
  return page;
}
const metaOf = (page, i) => page.$$eval('.cart-entry .meta', (els, n) => (els[n] ? els[n].textContent : ''), i);

test('an embroidered T-shirt says "Embroidered:" in the cart, a printed mug "Printed:"', { timeout: 180000 }, async () => {
  const ctx = await newContext(browser);
  try {
    let page = await toCart(ctx, 'tshirt', '&method=embroidery&color=white&size=M');
    await page.waitForFunction(() => /Embroidered:/.test(document.querySelector('.cart-entry .meta').textContent), null, { timeout: 30000 });
    assert.doesNotMatch(await metaOf(page, 0), /Printed/, 'never "Printed" on embroidery');
    page = await toCart(ctx, 'mug', '');
    const metas = await page.$$eval('.cart-entry .meta', (els) => els.map((e) => e.textContent));
    assert.strictEqual(metas.length, 2);
    assert.ok(metas.some((m) => /Printed:/.test(m)), 'the mug is printed');
    assert.ok(metas.some((m) => /Embroidered:/.test(m)), 'the T-shirt stays embroidered');
    // Arabic
    await page.evaluate(() => localStorage.setItem('pod-lang', 'ar'));
    await page.reload();
    await page.waitForFunction(() => [...document.querySelectorAll('.cart-entry .meta')].some((e) => /التطريز:/.test(e.textContent)), null, { timeout: 30000 });
    const ar = await page.$$eval('.cart-entry .meta', (els) => els.map((e) => e.textContent));
    assert.ok(ar.some((m) => /الطباعة:/.test(m) && !/التطريز/.test(m)), 'the mug in Arabic');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});
