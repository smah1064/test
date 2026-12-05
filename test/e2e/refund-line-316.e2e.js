'use strict';

// #316 (QA, 5 Dec 2026): an order's refund lines on a phone take the whole width of the money part, under or over its
// buttons; never squeezed into the gap between «إلغاء الطلب» and «سجّل استرجاع فلوس» (39 px, words broken mid-word).
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

let srv;
let browser;
let token;
let orderId;
const post = (url, body, auth) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();

test.before(async () => {
  srv = await startServer({ requireApproval: false });
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } })).json();
  for (const name of r.files) {
    const data = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.endsWith('-print.png') ? await art(2590, 1049) : await art(60, 52);
    await fetch(`${srv.base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: data });
  }
  await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const o = await post('/api/orders', { customer: { name: 'منى', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' }, designIds: [r.id], expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
  orderId = (await o.json()).id;
  const ref = await post(`/api/admin/orders/${orderId}/refunds`, { amount: 20, note: 'the customer asked for part of the money back after the call (emergency)' }, true);
  assert.strictEqual(ref.status, 200, await ref.clone().text());
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

for (const [lang, width] of [['ar', 360], ['en', 360], ['en', 390]]) {
  test(`the refund line at ${lang} ${width}: the whole width, no word broken`, async () => {
    const ctx = await browser.newContext({ viewport: { width, height: 800 }, hasTouch: true });
    await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
    const page = await ctx.newPage();
    await page.goto(`${srv.base}/admin`);
    await page.fill('#password', 'secret');
    await page.click('#login button[type=submit]');
    await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
    await goTab(page, 'orders');
    await page.waitForSelector(`[data-ship-toggle="${orderId}"]`);
    await page.click(`[data-ship-toggle="${orderId}"]`);
    await page.waitForSelector('#na-panel .ord-refunds li');
    const m = await page.$eval('#na-panel .ord-refunds', (ul) => {
      const row = ul.parentElement.getBoundingClientRect();
      const r = ul.getBoundingClientRect();
      return { share: r.width / row.width, tall: r.height };
    });
    assert.ok(m.share > 0.9, `${lang} ${width}: ${JSON.stringify(m)}`);
    assert.ok(m.tall < 120, `${lang} ${width}: ${m.tall}px tall`);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth) <= 1);
    await ctx.close();
  });
}
