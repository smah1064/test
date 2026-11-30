'use strict';

/**
 * Ayat al-Kursi metal wall art (owner, 30 Nov 2026, via the CNC & Laser chat), a draft sold as it is (`blank: true`):
 *  - hidden, it is not in the shop's list;
 *  - shown by the manager (admin API, as the dashboard does), its page has the size (each with its price), the
 *    finish, how many, its own note (not "sold plain, without printing") and "Add to cart", which adds the chosen
 *    size and finish at that size's price;
 *  - a plain glass (one size) still has no size choice.
 *
 * Run:  node --test test/e2e/ayatalkursi.e2e.js
 */
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer } = require('./helpers');

let srv;
let browser;
let token;
test.before(async () => {
  srv = await startServer();
  browser = await loadPlaywright().chromium.launch();
  token = (await (await fetch(`${srv.base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'secret' }) })).json()).token;
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

const shopIds = async () => (await (await fetch(`${srv.base}/api/products`)).json()).products.map((p) => p.id);
async function page(lang = 'en') {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const pg = await ctx.newPage();
  pg.errors = [];
  pg.on('pageerror', (e) => pg.errors.push(String(e)));
  await pg.route('**/cart?added=1', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>cart</title><p id="cart-stub">cart</p>' }));
  return { ctx, pg };
}

test('a hidden draft: not in the shop', async () => {
  assert.ok(!(await shopIds()).includes('ayatalkursi'));
});

test('shown: size with prices, finish, its own note; the chosen size and finish go in the cart at that price', { timeout: 120000 }, async () => {
  const res = await fetch(`${srv.base}/api/admin/catalog/ayatalkursi`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ status: 'live' }) });
  assert.ok(res.ok, `shown (${res.status})`);
  assert.ok((await shopIds()).includes('ayatalkursi'));
  const { ctx, pg } = await page();
  try {
    await pg.goto(`${srv.base}/product?id=ayatalkursi`, { waitUntil: 'networkidle' });
    assert.strictEqual((await pg.textContent('#pp-name')).trim(), 'Ayat al-Kursi Metal Wall Art');
    assert.ok(await pg.isVisible('#pp-blank'), 'the ready-made block');
    assert.ok(!(await pg.isVisible('#pp-choices')), 'no editor choices');
    assert.match(await pg.textContent('#pp-blank-note'), /Made to order/);
    const sizes = await pg.$$eval('#pp-blank-size option', (os) => os.map((o) => o.textContent));
    assert.strictEqual(sizes.length, 3);
    assert.match(sizes[0], /49 × 63 cm · .*4,500/);
    assert.match(sizes[1], /70 × 90 cm · .*7,500/);
    assert.match(sizes[2], /90 × 115 cm · .*11,000/);
    await pg.selectOption('#pp-blank-size', '90');
    await pg.click('#pp-swatches [data-color="goldsilver"]');
    await pg.selectOption('#pp-blank-qty', '2');
    assert.match(await pg.textContent('#pp-blank-total'), /15,000/);
    assert.strictEqual(await pg.inputValue('#pp-blank-size'), '90', 'the size kept after choosing the finish');
    // (Read on its way through: the page goes to the cart as soon as it is answered.)
    let body = null;
    let done = null;
    await pg.route('**/api/blanks', async (route) => {
      body = JSON.parse(route.request().postData());
      const r = await route.fetch();
      done = await r.json();
      await route.fulfill({ response: r, json: done });
    });
    await pg.click('#pp-blank-add');
    await pg.waitForURL(/\/cart\?added=1/, { timeout: 30000 });
    assert.deepStrictEqual({ productId: body.productId, color: body.color, size: body.size, qty: body.qty }, { productId: 'ayatalkursi', color: 'goldsilver', size: '90', qty: 2 });
    assert.strictEqual(done.price, 15000, 'two at the 70 × 90 price');
    assert.match(JSON.stringify(done.size), /70 × 90/);
    assert.match(JSON.stringify(done.color), /goldsilver/);
    assert.deepStrictEqual(pg.errors, []);
  } finally {
    await ctx.close();
  }
});

test('a plain glass (one size) still has no size choice', { timeout: 60000 }, async () => {
  const { ctx, pg } = await page();
  try {
    await pg.goto(`${srv.base}/product?id=glasscan16`, { waitUntil: 'networkidle' });
    assert.ok(await pg.isVisible('#pp-blank'));
    assert.ok(!(await pg.isVisible('#pp-blank-size-box')));
    assert.match(await pg.textContent('#pp-blank-note'), /Sold plain/);
    assert.deepStrictEqual(pg.errors, []);
  } finally {
    await ctx.close();
  }
});
