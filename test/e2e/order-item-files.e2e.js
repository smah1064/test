'use strict';

// A past order's details and files (Management, 2 Dec 2026: "how in the admin panel can I see past orders with all
// details and files?"). A shipped item has left «الإنتاج»; its order's panel now has «التفاصيل والملفات» on every
// item, opening the job card's pictures, spec and every file (downloads that work), with nothing that changes the
// order, and «ارجع للطلب». Arabic and English, a computer and a 360 px phone.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { madeOutside } = require('../made-outside');

test('a shipped order: «التفاصيل والملفات» on its item opens the pictures and every file, read only', { timeout: 240000 }, async () => {
  const srv = await startServer();
  const post = (u, b, h = {}) => fetch(srv.base + u, { method: 'POST', headers: { 'Content-Type': 'application/json', ...h }, body: JSON.stringify(b) });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } })).json();
    const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
    for (const name of r.files) {
      const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>') : name.endsWith('-print.png') ? await art(2590, 1049) : await art(60, 52);
      await fetch(`${srv.base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
    }
    assert.strictEqual((await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } })).status, 200);
    const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
    const proof = (await (await fetch(`${srv.base}/api/designs/${r.id}/proof`)).json()).proofHash;
    const placed = await post('/api/orders', { customer: { name: 'منى علي', phone: '01012345678', governorate: 'cairo', city: 'مدينة نصر', address: '3 شارع 9' }, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash: proof } } });
    assert.strictEqual(placed.status, 201, await placed.clone().text());
    const o = await placed.json();
    const token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
    const H = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
    // (Made at a printer, back and checked before it ships: #240, #245.)
    const asAdmin = (u, method, b) => fetch(srv.base + u, { method, headers: H, body: b === undefined ? undefined : JSON.stringify(b) });
    for (const it of o.items) assert.strictEqual((await madeOutside(asAdmin, it.id)).status, 200);
    const ship = await fetch(`${srv.base}/api/admin/orders/${o.id}/shipment`, { method: 'PATCH', headers: H, body: JSON.stringify({ courier: 'Bosta', trackingNumber: '7788', shipped: true }) });
    assert.strictEqual(ship.status, 200, await ship.text());
    const itemId = o.items[0].id;

    for (const [lang, vp] of [['ar', { width: 1366, height: 900 }], ['en', { width: 360, height: 780 }]]) {
      const ctx = await browser.newContext({ viewport: vp });
      await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
      const pg = await ctx.newPage();
      const errors = [];
      pg.on('pageerror', (e) => errors.push(String(e)));
      await pg.goto(`${srv.base}/admin`);
      await pg.fill('#password', 'secret');
      await pg.click('#login button[type=submit]');
      await pg.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
      await goTab(pg, 'orders');
      await pg.click(`[data-ship-toggle="${o.id}"]`);
      await pg.waitForSelector(`#na-panel [data-item-files="${itemId}"]`);
      assert.strictEqual((await pg.innerText(`#na-panel [data-item-files="${itemId}"]`)).trim(), lang === 'ar' ? 'التفاصيل والملفات' : 'Details & files');
      await pg.click(`#na-panel [data-item-files="${itemId}"]`);
      await pg.waitForSelector(`#na-panel [data-files-panel="${itemId}"]`);
      const seen = await pg.evaluate(() => {
        const P = document.getElementById('na-panel');
        return {
          head: P.querySelector('.na-panel-head').innerText,
          pics: P.querySelectorAll('.na-shot img, .na-pages img').length,
          downloads: [...P.querySelectorAll('[data-download]')].map((b) => b.dataset.download),
          rec: P.querySelectorAll('.rec').length,
          actions: P.querySelectorAll('.na-actions, [data-status], [data-send-toggle], [data-ord-cancel]').length,
          sideways: document.documentElement.scrollWidth > window.innerWidth + 1,
        };
      });
      const where = `${lang} ${vp.width}: ${JSON.stringify(seen)}`;
      assert.match(seen.head, lang === 'ar' ? /تم الشحن/ : /Shipped/i, where);
      assert.ok(seen.pics >= 1, where);
      assert.ok(seen.downloads.length >= 3, where);
      assert.strictEqual(seen.rec, 1, where);
      assert.strictEqual(seen.actions, 0, `nothing that changes a shipped order, ${where}`);
      assert.strictEqual(seen.sideways, false, where);
      // The files still download.
      for (const url of seen.downloads.slice(0, 3)) {
        const res = await fetch(srv.base + url, { headers: { Authorization: `Bearer ${token}` } });
        assert.strictEqual(res.status, 200, `${url}: ${res.status}`);
      }
      // Back to the order.
      await pg.click('#na-panel [data-show-order]');
      await pg.waitForSelector(`#na-panel.na-panel-order [data-item-files="${itemId}"]`);
      assert.deepStrictEqual(errors, [], where);
      await ctx.close();
    }
  } finally {
    await browser.close();
    await srv.close();
  }
});
