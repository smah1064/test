'use strict';

// Shipping only once every piece is done (#245; no printing in house, #240). On the order's panel, «Mark shipped» and
// «Mark delivered» on an order with a piece still at its printer say which piece isn't done and ship nothing (once
// «ship anyway?»); once the piece is back and checked («Good ✓»), the same button ships the order, without a reload
// (#279: the page's copy of the order is read again before saying "not done yet").
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { sendOut, madeOutside } = require('../made-outside');

let srv;
let browser;
let ownerToken;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const asOwner = (url, method, body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();

async function design(productId, color, size, print) {
  const r = await (await post('/api/designs', { productId, color, size, sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const f of r.files) {
    const body = f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await png(...print) : await png(60, 72);
    await fetch(`${srv.base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
  }
  await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  return r.id;
}
const orderOf = async (id) => (await asOwner(`/api/admin/orders?ids=${id}`, 'GET')).orders[0];

test.before(async () => {
  srv = await startServer();
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function signIn(lang, viewport) {
  const ctx = await browser.newContext({ viewport, ...(viewport.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.boxes = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('dialog', (d) => { page.boxes.push(d.message()); d.accept().catch(() => {}); });
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today .na-hello');
  return { ctx, page };
}
async function openOrder(page, id) {
  await goTab(page, 'orders');
  const tog = page.locator(`[data-ship-toggle="${id}"]`);
  await tog.waitFor();
  await tog.click();
  await page.waitForSelector('#na-panel.na-panel-order');
}
const msg = (page) => page.evaluate(() => ((document.querySelector('#na-panel .ship-msg') || {}).textContent || '').replace(/\s+/g, ' ').trim());

for (const [lang, viewport] of [['en', { width: 1366, height: 900 }], ['ar', { width: 360, height: 780 }]]) {
  test(`«Mark shipped» with a piece still at its printer: the panel names it and nothing ships; back and checked, it ships (${lang}, ${viewport.width} px)`, { timeout: 120000 }, async () => {
    // A mug and a T-shirt: the mug back and checked, the T-shirt still at the printer.
    const ids = [await design('mug', 'white', '11oz', [2590, 1049]), await design('tshirt', 'black', 'M', [3600, 4800])];
    const q = await (await post('/api/cart/quote', { designIds: ids })).json();
    const approvals = {};
    for (const id of ids) approvals[id] = { proofHash: (await (await fetch(`${srv.base}/api/designs/${id}/proof`)).json()).proofHash };
    const placed = await post('/api/orders', { customer: { name: 'Mona Adel', phone: '01011112222', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: ids, expectedTotal: q.total, approvals });
    assert.strictEqual(placed.status, 201, await placed.clone().text());
    const o = await placed.json();
    const [mug, shirt] = o.items.map((i) => i.id);
    await madeOutside(asOwner, mug);
    await sendOut(asOwner, shirt);

    let { ctx, page } = await signIn(lang, viewport);
    try {
      await openOrder(page, o.id);
      // (A paid order with a piece not checked: the shipping fields and buttons fold to one grey line that counts the
      // pieces done, #290; the server still refuses to ship it, as #245 says.)
      const wait = await page.evaluate(() => POD.t('ship.waitPieces', { done: POD.num(1), n: POD.num(2) }));
      await page.waitForSelector(`#na-panel [data-ship-wait="${o.id}"]`);
      assert.strictEqual((await page.textContent(`#na-panel [data-ship-wait="${o.id}"]`)).trim(), wait);
      assert.strictEqual(await page.locator(`#na-panel [data-ship-shipped], #na-panel [data-ship-delivered], #ship-courier-${o.id}`).count(), 0, 'nothing to press that can only fail');
      const refused = await fetch(`${srv.base}/api/admin/orders/${o.id}/shipment`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` }, body: JSON.stringify({ shipped: true }) });
      assert.strictEqual(refused.status, 409, 'the server refuses it anyway');
      let now = await orderOf(o.id);
      assert.ok(!(now.shipment && (now.shipment.shippedAt || now.shipment.deliveredAt)), JSON.stringify(now.shipment));
      assert.deepStrictEqual(now.items.map((i) => i.status), ['printed', 'printing']);
      assert.deepStrictEqual([page.errors, page.boxes], [[], []]);

      // The T-shirt back and checked (as with «سليمة ✓» in «الإنتاج», which doesn't change this page's copy of the
      // order): the same button, on the same page with no reload, ships the order. QA #279 point 1.
      await madeOutside(asOwner, shirt);
      // (Opened again, the panel reads its order: the fields and buttons are back. #290)
      await page.click('#na-panel [data-panel-close]');
      await page.waitForSelector(`#na-panel [data-ship-box="${o.id}"]`, { state: 'detached' });
      await page.click(`[data-ship-toggle="${o.id}"]`);
      await page.waitForSelector(`#ship-courier-${o.id}`);
      await page.fill(`#ship-courier-${o.id}`, 'Bosta');
      await page.fill(`#ship-trackingNumber-${o.id}`, 'BX245');
      const done = await page.evaluate(() => POD.t('ship.shippedDone'));
      await page.click(`#na-panel [data-ship-shipped="${o.id}"]`);
      await page.waitForFunction((d) => ((document.querySelector('#na-panel .ship-msg') || {}).textContent || '').includes(d), done);
      now = await orderOf(o.id);
      assert.strictEqual(now.status, 'shipped');
      assert.ok(now.shipment.shippedAt);
      assert.strictEqual(now.shipment.trackingNumber, 'BX245');
      assert.deepStrictEqual(now.items.map((i) => i.status), ['shipped', 'shipped']);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, 'no sideways scroll');
      assert.deepStrictEqual([page.errors, page.boxes], [[], []]);
    } finally {
      await ctx.close();
    }
  });
}
