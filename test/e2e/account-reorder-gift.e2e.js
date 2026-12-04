'use strict';

// QA #91, the last place: «اطلب تاني» on My orders (a signed-in customer). A gift from us in the list is tagged
// «هدية», starts unticked, and once ticked says «الهدية هتتحسب بسعرها», as the order page's own list does.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');
const { madeOutside } = require('../made-outside');

const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
const plain = (s) => String(s || '').replace(/[‎‏⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();

test('My orders, Order again: the gift is tagged, unticked, and says it is charged once ticked (Arabic 360 px, English 1366)', { timeout: 180000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  try {
    const send = (method, url, body, headers = {}) => fetch(srv.base + url, { method, headers: { ...(Buffer.isBuffer(body) ? {} : { 'Content-Type': 'application/json' }), ...headers }, body: body === undefined ? undefined : Buffer.isBuffer(body) ? body : JSON.stringify(body) });
    const owner = (await (await send('POST', '/api/admin/login', { password: 'secret' })).json()).token;
    const auth = { Authorization: `Bearer ${owner}` };
    const r = await (await send('POST', '/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
    for (const name of r.files) {
      const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(2590, 1049) : await png(60, 52);
      assert.strictEqual((await send('PUT', `/api/designs/${r.id}/files/${name}`, body, { 'x-upload-token': r.uploadToken })).status, 204);
    }
    assert.strictEqual((await send('POST', `/api/designs/${r.id}/complete`, undefined, { 'x-upload-token': r.uploadToken })).status, 200);
    const q = await (await send('POST', '/api/cart/quote', { designIds: [r.id] })).json();
    const proofHash = (await (await send('GET', `/api/designs/${r.id}/proof`)).json()).proofHash;

    let orderId = null;
    for (const [lang, width] of [['ar', 360], ['en', 1366]]) {
      const ctx = await browser.newContext({ viewport: { width, height: width < 1000 ? 780 : 900 }, ...(width < 1000 ? { isMobile: true, hasTouch: true } : {}) });
      await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(`${srv.base}/account`);
      // The customer signs up (or in) in this browser, and the first time places the order while signed in.
      const signed = await page.evaluate(async (first) => {
        const password = '01012345678-long-password';
        const body = JSON.stringify(first ? { name: 'Layla Hassan', phone: '01012345678', password } : { login: '01012345678', password });
        const res = await fetch(first ? '/api/account/signup' : '/api/account/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
        return res.status;
      }, orderId === null);
      assert.ok(signed === 200 || signed === 201, `signed in: ${signed}`);
      if (orderId === null) {
        const placed = await page.evaluate(async ({ id, total, hash }) => {
          const res = await fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ customer: { name: 'Layla Hassan', phone: '01012345678', governorate: 'cairo', city: 'Maadi', address: '3 Street 9' }, designIds: [id], expectedTotal: total, approvals: { [id]: { proofHash: hash } } }) });
          return { status: res.status, body: await res.json() };
        }, { id: r.id, total: q.total, hash: proofHash });
        assert.strictEqual(placed.status, 201, JSON.stringify(placed.body));
        orderId = placed.body.id;
        const item = placed.body.items[0].id;
        const copy = await (await send('POST', `/api/admin/orders/${orderId}/gifts`, { kind: 'copy', itemId: item, qty: 2, message: 'Thank you!', surprise: false }, auth)).json();
        // (Made at a printer, back and checked: no printing in house, #240.)
        for (const id of [item, copy.gift.id]) assert.strictEqual((await madeOutside((u, m, b) => send(m, u, b, auth), id)).status, 200);
        assert.strictEqual((await send('PATCH', `/api/admin/orders/${orderId}/shipment`, { courier: 'Aramex', trackingNumber: '1', delivered: true }, auth)).status, 200);
      }
      await page.goto(`${srv.base}/account`);
      const again = page.locator(`#v-orders [data-reorder="${orderId}"]`);
      await again.waitFor({ timeout: 15000 });
      await again.click();
      await page.waitForSelector('#v-orders .reo-pick');
      const rows = page.locator('#v-orders .reo-pick li');
      assert.strictEqual(await rows.count(), 2);
      // The customer's own mug: ticked, no tag. The gift: tagged, unticked, nothing said yet.
      assert.strictEqual(await rows.nth(0).locator('.gift-tag').count(), 0);
      assert.strictEqual(await rows.nth(0).locator('input').isChecked(), true);
      assert.strictEqual(plain(await rows.nth(1).locator('.gift-tag').textContent()), lang === 'ar' ? 'هدية' : 'Gift');
      assert.strictEqual(await rows.nth(1).locator('input').isChecked(), false);
      assert.strictEqual(plain(await rows.nth(1).locator('[data-gift-note]').textContent()), '');
      // Ticked: it says so; unticked: the line goes.
      await rows.nth(1).locator('input').check();
      assert.strictEqual(plain(await rows.nth(1).locator('[data-gift-note]').textContent()), lang === 'ar' ? 'الهدية هتتحسب بسعرها' : 'The gift is charged at its price');
      assert.match(plain(await page.textContent(`#v-orders [data-reorder-picked="${orderId}"]`)), lang === 'ar' ? /٢/ : /2/);
      await rows.nth(1).locator('input').uncheck();
      assert.strictEqual(plain(await rows.nth(1).locator('[data-gift-note]').textContent()), '');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways scroll');
      assert.deepStrictEqual(errors, []);
      await ctx.close();
    }
  } finally {
    await browser.close();
    await srv.close();
  }
});
