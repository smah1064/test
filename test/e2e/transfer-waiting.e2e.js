'use strict';

// #107 (Management, 30 Nov: fix first): an order paid in advance by transfer and not paid yet. Nothing is made until
// the payment is confirmed, so the order page says «مستنيين تحويلك. الطباعة هتبدأ أول ما الدفع يتأكد.» and each item
// «مستني الدفع», not «الطباعة هتبدأ قريب» / «في قائمة الطباعة». Once the team confirms the transfer, the usual words.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');

const CUSTOMER = { name: 'Mona Ali', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '12 Abbas El Akkad St' };
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();
const post = (base, url, body, headers = {}) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });

async function transferOrder(base) {
  const r = await (await post(base, '/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const name of r.files) await fetch(`${base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(2590, 1049) : await png(60, 52) });
  await fetch(`${base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  const q = await (await post(base, '/api/cart/quote', { designIds: [r.id] })).json();
  const proofHash = (await (await fetch(`${base}/api/designs/${r.id}/proof`)).json()).proofHash;
  const o = await post(base, '/api/orders', { customer: CUSTOMER, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash } }, payWith: 'instapay' });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}

test('a transfer not paid yet: «مستنيين تحويلك» and «مستني الدفع»; paid: printing soon, in the print queue', { timeout: 120000 }, async () => {
  const srv = await startServer({ prepayOnly: true, requireApproval: false });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const order = await transferOrder(srv.base);
    for (const [lang, now, badge] of [['ar', 'مستنيين تحويلك. الطباعة هتبدأ أول ما الدفع يتأكد.', 'مستني الدفع'], ['en', 'Waiting for your transfer. Printing starts once it is confirmed.', 'Waiting for payment']]) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
      const page = await ctx.newPage();
      await page.goto(`${srv.base}/order?id=${order.id}&k=${order.key}`);
      await page.waitForSelector('.track-hint');
      const hint = (await page.innerText('.track-hint')).replace(/\s+/g, ' ');
      assert.ok(hint.includes(now), `${lang}: ${hint}`);
      assert.ok(!/الطباعة هتبدأ قريب|Printing starts soon/.test(hint));
      assert.strictEqual((await page.innerText('.cart-item .status-label')).trim().toLowerCase(), badge.toLowerCase());
      await ctx.close();
    }
    // The team confirms the transfer: the usual words again.
    const token = (await (await post(srv.base, '/api/admin/login', { password: 'secret' })).json()).token;
    const paid = await post(srv.base, `/api/admin/orders/${order.id}/payments`, { amount: order.payment.amount }, { Authorization: `Bearer ${token}` });
    assert.ok(paid.ok, await paid.clone().text());
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
    const page = await ctx.newPage();
    await page.goto(`${srv.base}/order?id=${order.id}&k=${order.key}`);
    await page.waitForSelector('.track-hint');
    assert.match(await page.innerText('.track-hint'), /الطباعة هتبدأ قريب/);
    assert.strictEqual((await page.innerText('.cart-item .status-label')).trim(), 'في قائمة الطباعة');
    await ctx.close();
  } finally {
    await browser.close();
    await srv.close();
  }
});
