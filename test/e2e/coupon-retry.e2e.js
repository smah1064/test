'use strict';

// QA 28 Nov: a coupon refused for "minimum order" stayed refused after the cart reached the minimum. The cart now
// keeps such a code and it applies by itself once the cart can use it.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer } = require('./helpers');

test('cart: a coupon under its minimum applies by itself when the cart reaches it', { timeout: 120000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  try {
    const api = async (method, url, body, headers = {}) => (await fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body ? JSON.stringify(body) : undefined })).json();
    const login = await api('POST', '/api/admin/login', { password: 'secret' });
    await api('POST', '/api/admin/coupons', { code: 'QA-MIN300', type: 'fixed', value: 50, minOrder: 300 }, { Authorization: 'Bearer ' + login.token });
    const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 1 });
    await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'en'); } catch (e) { /* ignore */ } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(`${srv.base}/product?id=glasstaper`);
    await page.waitForSelector('#pp-blank-add');
    await Promise.all([page.waitForURL(/\/cart/), page.click('#pp-blank-add')]);
    await page.waitForSelector('.cart-item');
    await page.click('#coupon-open');
    await page.fill('#coupon', 'qa-min300');
    await page.click('#coupon-apply');
    await page.waitForFunction(() => /at least/.test(document.getElementById('coupon-msg').textContent), null, { timeout: 15000 });
    assert.ok(await page.isHidden('#discount-line'), 'no discount under the minimum');
    // Two more glasses: 360, over the minimum of 300. The coupon is taken with no second Apply.
    await page.click('[data-qstep="1"]');
    await page.click('[data-qstep="1"]');
    await page.waitForSelector('#discount-line:not([hidden])', { timeout: 20000 });
    assert.match(await page.textContent('#coupon-code'), /QA-?MIN300/i);
    assert.doesNotMatch(await page.textContent('#coupon-msg'), /at least/);
    assert.deepStrictEqual(errors, []);
    await ctx.close();
  } finally {
    await browser.close();
    await srv.close();
  }
});
