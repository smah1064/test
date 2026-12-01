'use strict';

// #141: on a phone, Back closed nothing: it left the dashboard with a job card or an order's panel open, left the
// editor with the Text sheet open, and left the product page with the size guide open. Now Back closes what is open
// first (a dialog over a panel: the dialog, then the panel), and only then leaves the page.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

test('phone Back: the open card, dialog, sheet or size guide closes first', { timeout: 240000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  const post = (url, body, h = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...h }, body: JSON.stringify(body) });
  const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();
  const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('dialog', (d) => d.accept().catch(() => {}));
  try {
    // An order to open.
    const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
    for (const f of r.files) await fetch(`${srv.base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await png(2590, 1049) : await png(60, 52) });
    await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
    const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
    const proof = (await (await fetch(`${srv.base}/api/designs/${r.id}/proof`)).json()).proofHash;
    const o = await (await post('/api/orders', { customer: { name: 'منى علي', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash: proof } } })).json();

    // 1. The dashboard, come to from the site's home page.
    await page.goto(`${srv.base}/`);
    await page.goto(`${srv.base}/admin`);
    await page.fill('#password', 'secret');
    await page.click('#login button[type=submit]');
    await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
    await goTab(page, 'orders');
    await page.fill('#of-q', o.number);
    await page.waitForFunction((n) => [...document.querySelectorAll('#orders tr.order-row strong')].some((x) => x.textContent === n), o.number);
    await page.evaluate((id) => document.querySelector(`[data-ship-toggle="${id}"]`).click(), o.id);
    await page.waitForSelector('#na-panel');
    // A dialog over the panel (cancel the order): Back closes the dialog, the panel stays.
    await page.evaluate((id) => document.querySelector(`[data-ord-cancel="${id}"]`).click(), o.id);
    await page.waitForSelector('dialog.ask-form[open]');
    await page.goBack();
    await page.waitForSelector('dialog.ask-form[open]', { state: 'detached', timeout: 5000 }).catch(() => {});
    assert.strictEqual(await page.locator('dialog[open]').count(), 0, 'the dialog closed');
    assert.ok(await page.isVisible('#na-panel'), 'the order\'s panel is still open');
    assert.match(page.url(), /\/admin/);
    // Back again: the panel closes, still on the dashboard.
    await page.goBack();
    await page.waitForSelector('#na-panel', { state: 'detached', timeout: 5000 });
    assert.match(page.url(), /\/admin/);
    // Closed with ✕ instead: no step left behind (one Back then leaves the dashboard, as before).
    await page.evaluate((id) => document.querySelector(`[data-ship-toggle="${id}"]`).click(), o.id);
    await page.waitForSelector('#na-panel [data-panel-close]');
    await page.click('#na-panel [data-panel-close]');
    await page.waitForTimeout(300);
    await page.goBack();
    await page.waitForURL((u) => !/\/admin/.test(u.pathname), { timeout: 10000 });

    // 2. The editor: the Text sheet (a new text, chosen) closes on Back; the editor stays.
    await page.goto(`${srv.base}/product?id=mug`);
    await page.goto(`${srv.base}/editor?product=mug`);
    await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product);
    await page.click('.tools .tool[data-flyout="text"]');
    await page.waitForFunction(() => Boolean(window.__editor.canvas.getActiveObject()), null, { timeout: 10000 });
    await page.goBack();
    await page.waitForFunction(() => !window.__editor.canvas.getActiveObject(), null, { timeout: 5000 });
    assert.match(page.url(), /\/editor/);

    // 3. The size guide on a product page.
    await page.goto(`${srv.base}/`);
    await page.goto(`${srv.base}/product?id=tshirt`);
    await page.waitForSelector('[data-size-guide]');
    await page.click('[data-size-guide]');
    await page.waitForSelector('.sg-modal');
    await page.goBack();
    await page.waitForSelector('.sg-modal', { state: 'detached', timeout: 5000 });
    assert.match(page.url(), /\/product\?id=tshirt/);
    assert.deepStrictEqual(errors, []);
  } finally {
    await ctx.close();
    await browser.close();
    await srv.close();
  }
});
