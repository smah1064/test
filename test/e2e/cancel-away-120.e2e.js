'use strict';

// #120 in the page: cancelling an order whose work is out at a printer or workshop says so in the cancel form, and the
// job stays on «عند المطابع والورش» marked «الطلب اتلغى…» with «استلمناها»; pressed, it leaves the board.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

test('cancel with a job out: the form says where, the job stays on the board marked, collected it leaves', { timeout: 180000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  const post = (url, body, h = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...h }, body: JSON.stringify(body) });
  const token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const auth = { Authorization: `Bearer ${token}` };
  const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  try {
    const house = await (await post('/api/admin/houses', { name: 'ورشة QA', whatsapp: '01112223344', prefer: 'whatsapp' }, auth)).json();
    const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
    for (const f of r.files) await fetch(`${srv.base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await png(2590, 1049) : await png(60, 52) });
    await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
    const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
    const proof = (await (await fetch(`${srv.base}/api/designs/${r.id}/proof`)).json()).proofHash;
    const o = await (await post('/api/orders', { customer: { name: 'منى علي', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash: proof } } })).json();
    const due = new Date(Date.now() + 2 * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
    const sent = await post(`/api/admin/items/${o.items[0].id}/send`, { houseId: house.id, channel: 'whatsapp', formats: ['png'], due }, auth);
    assert.ok(sent.ok, await sent.clone().text());

    await page.goto(`${srv.base}/admin`);
    await page.fill('#password', 'secret');
    await page.click('#login button[type=submit]');
    await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
    await goTab(page, 'orders');
    await page.fill('#of-q', o.number);
    await page.waitForFunction((n) => [...document.querySelectorAll('#orders tr.order-row strong')].some((x) => x.textContent === n), o.number);
    await page.click(`[data-ship-toggle="${o.id}"]`);
    await page.waitForSelector(`[data-ord-cancel="${o.id}"]`, { state: 'attached' });
    await page.evaluate((id) => document.querySelector(`[data-ord-cancel="${id}"]`).click(), o.id);
    await page.waitForSelector('dialog.ask-form[open]');
    assert.match(await page.textContent('dialog.ask-form'), /فيه شغل عند ورشة QA دلوقتي \(شغلانة واحدة\): كلّمهم يوقفوا ورجّع حاجتنا/);
    await page.fill('dialog.ask-form textarea', 'العميل لغى');
    await page.click('dialog.ask-form button[type=submit]');
    await page.waitForSelector('dialog.ask-form', { state: 'detached', timeout: 8000 }).catch(async () => { throw new Error(`form still open: ${await page.textContent('dialog.ask-form')} | ${await page.evaluate(() => document.getElementById('toast-root') && document.getElementById('toast-root').innerText)}`); });

    // (The order's panel is open over the menu: the menu's button pressed from the page.)
    await page.evaluate(() => document.querySelector('#na-nav [data-tab="housejobs"]').click());
    await page.waitForSelector('[data-hj-cancelled]');
    assert.match(await page.textContent('[data-hj-cancelled]'), /الطلب اتلغى: كلّمهم يوقفوا ورجّع حاجتنا/);
    await page.click('[data-hj-act="back"]');
    await page.waitForFunction(() => !document.querySelector('[data-hj-cancelled]'), null, { timeout: 15000 });
    assert.deepStrictEqual(errors, []);
  } finally {
    await ctx.close();
    await browser.close();
    await srv.close();
  }
});
