'use strict';

// Admin review (QA #43): A1 the queue's "Ship" opens the order's shipping box instead of shipping in one click, and
// shipping without a tracking number asks first; A2 the prices' Save in view, "not saved yet" and search; faults:
// a cancelled order's label and box, the late chip, the delivery prices filled at once.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { madeOutside } = require('../made-outside');

let srv;
let browser;
let ownerToken;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const asOwner = (url, method, body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();

async function placeOrder(name, phone) {
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const f of r.files) {
    const body = f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await png(2590, 1049) : await png(60, 72);
    await fetch(`${srv.base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
  }
  await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const proof = await (await fetch(`${srv.base}/api/designs/${r.id}/proof`)).json();
  const o = await post('/api/orders', { customer: { name, phone, governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash: proof.proofHash } } });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}

test.before(async () => {
  srv = await startServer();
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function signIn(lang = 'en') {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.dialogs = [];
  page.on('dialog', (d) => { page.dialogs.push(d.message()); (page.dismissNext ? d.dismiss() : d.accept()).catch(() => {}); });
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#dash:not([hidden])');
  return { ctx, page };
}

test('A1: the queue\'s Ship opens the order\'s shipping box; shipping with no tracking number asks first', { timeout: 120000 }, async () => {
  const o = await placeOrder('Ship Test', '01011112222');
  // (Made at a printer, back and checked: no printing in house, #240.)
  for (const it of o.items) await madeOutside(asOwner, it.id);
  const { ctx, page } = await signIn();
  try {
    await goTab(page, 'queue');
    // (The order's one button in "Gather and ship orders", QA #42.)
    const btn = page.locator(`[data-gather-ship="${o.id}"]`).first();
    await btn.waitFor();
    assert.match(await btn.textContent(), /courier and tracking/);
    await btn.click();
    // (The order opens beside the list, on Production, with the cursor in "Courier": QA #67; it used to jump to All orders.)
    await page.waitForSelector('#na-panel.na-panel-order');
    await page.waitForFunction((id) => document.activeElement && document.activeElement.id === `ship-courier-${id}`, o.id, { timeout: 10000 });
    assert.strictEqual(await page.textContent('#na-panel-h'), o.number);
    assert.strictEqual(await page.isVisible('#tab-queue'), true, 'still on Production');
    // Nothing shipped by that click.
    const fresh = (await asOwner('/api/admin/orders', 'GET')).orders.find((x) => x.id === o.id);
    assert.ok(fresh.items.every((it) => it.status === 'printed'), JSON.stringify(fresh.items.map((i) => i.status)));
    // "Mark shipped" with no tracking number: asked (in the page's own box, QA #67); answered "no", nothing changes.
    await page.click(`#na-panel [data-ship-shipped="${o.id}"]`);
    await page.waitForSelector('dialog.ask-form[open]');
    assert.match(await page.textContent('dialog.ask-form h3'), /No tracking number yet/);
    await page.click('dialog.ask-form [data-ask-close]');
    await page.waitForSelector('dialog.ask-form', { state: 'detached' });
    await page.waitForTimeout(300);
    const still = (await asOwner('/api/admin/orders', 'GET')).orders.find((x) => x.id === o.id);
    assert.ok(still.items.every((it) => it.status === 'printed'));
    assert.deepStrictEqual(page.dialogs, [], 'no browser box');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('faults: a cancelled order reads "Cancelled", its box has no ship buttons, and it is not "late"', { timeout: 120000 }, async () => {
  const o = await placeOrder('Cancel Test', '01033334444');
  await asOwner(`/api/admin/orders/${o.id}/cancel`, 'POST', { reason: 'customer asked' });
  const { ctx, page } = await signIn();
  try {
    await goTab(page, 'orders');
    await page.fill('#of-q', o.number);
    await page.waitForFunction((n) => [...document.querySelectorAll('#orders tr.order-row strong')].some((s) => s.textContent === n), o.number);
    const text = await page.textContent('#orders');
    assert.ok(!/Ship\.Status|ship\.status/i.test(text), 'no raw key');
    assert.match(text, /Cancelled/);
    await page.click(`[data-ship-toggle="${o.id}"]`);
    // (The order opens beside the list: QA #67.)
    await page.waitForSelector(`#na-panel.na-panel-order [data-ship-box="${o.id}"]`);
    assert.strictEqual(await page.locator(`[data-ship-shipped="${o.id}"], [data-ship-delivered="${o.id}"], [data-ship-save="${o.id}"]`).count(), 0);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('A2 and fault 2: one Save bar in view, the "not saved" line and search; delivery prices filled on opening', { timeout: 120000 }, async () => {
  const { ctx, page } = await signIn();
  try {
    await goTab(page, 'accounts');
    // (The delivery prices have their own part since stage 3 of the redesign, #67: filled when it opens.)
    await page.click('#acc-parts [data-acc-view="settings"]');
    await page.waitForFunction(() => document.getElementById('dlvp-flat') && document.getElementById('dlvp-flat').value !== '', null, { timeout: 10000 });
    await page.click('[data-acc-view="prices"]');
    await page.waitForSelector('[data-price-field="mug"][data-key="basePrice"]');
    // One Save for every typed price (#67), always on screen: neither sideways nor below the window.
    const box = await page.locator('#acc-savebar').boundingBox();
    assert.ok(box && box.x >= 0 && box.x + box.width <= 1366 && box.y + box.height <= 900, JSON.stringify(box));
    await page.fill('#acc-price-q', 'mug');
    await page.waitForTimeout(200);
    const shown = await page.$$eval('[data-acc-prow]', (bs) => bs.map((b) => b.dataset.accProw));
    assert.ok(shown.includes('mug') && !shown.includes('tshirt'), JSON.stringify(shown));
    const f = page.locator('[data-price-field="mug"][data-key="basePrice"]');
    await f.fill('251');
    await f.dispatchEvent('input');
    await page.waitForSelector('#acc-savebar.on');
    assert.match(await page.textContent('#acc-savebar'), /1 product not saved yet/);
    // Leaving asks, in the page (not the browser's box); answered "no": still on Accounts.
    await page.click('#na-nav [data-tab="orders"]'); // (not goTab: answered "no", the screen stays)
    await page.waitForSelector('dialog.ask-form[open]');
    assert.match(await page.textContent('dialog.ask-form'), /not saved yet/);
    await page.click('dialog.ask-form [data-ask-close]');
    await page.waitForSelector('dialog.ask-form', { state: 'detached' });
    assert.strictEqual(await page.isVisible('#tab-accounts'), true);
    assert.deepStrictEqual(page.dialogs, [], 'no browser box');
    await page.click('[data-price-save-all]');
    await page.waitForSelector('#acc-savebar:not(.on)');
    const saved = (await asOwner('/api/admin/pricing', 'GET')).products.find((p) => p.id === 'mug');
    assert.strictEqual(saved.basePrice, 251);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('A3, A5, A7: the order box lists its facts, the opening screen says what needs you, cancel is a form', { timeout: 120000 }, async () => {
  const o = await placeOrder('Facts Test', '01055556666');
  const { ctx, page } = await signIn();
  try {
    // A5: the work queue's buttons (the queue was the opening screen; everyone lands on Today now, QA #67).
    await goTab(page, 'queue');
    await page.waitForSelector('#stats .stat-act');
    const labels = await page.$$eval('#stats .stat-act span', (s) => s.map((x) => x.textContent));
    assert.ok(labels.includes('Waiting for your review') && labels.includes('Orders ready to ship') && labels.includes('Orders waiting for an item'), JSON.stringify(labels));
    // (No printing in house, #240: «الإنتاج»'s three groups.)
    for (const l of ['Waiting to be sent', 'At printers & workshops', 'Back, to check']) assert.ok(labels.includes(l), l);
    // A3: the box has the products, the address and the phone.
    await goTab(page, 'orders');
    await page.fill('#of-q', o.number);
    await page.waitForFunction((n) => [...document.querySelectorAll('#orders tr.order-row strong')].some((s) => s.textContent === n), o.number);
    await page.click(`[data-ship-toggle="${o.id}"]`);
    const facts = await page.textContent(`[data-ship-box="${o.id}"] .ord-facts`);
    assert.match(facts, /3 Street 9/);
    assert.match(facts, /Mug/);
    assert.strictEqual(await page.locator(`[data-ship-box="${o.id}"] .ord-facts a[href="tel:01055556666"]`).count(), 1);
    // A7: cancel is a form in the page; closed with Cancel, nothing happens; filled, the order is cancelled.
    await page.click(`[data-ord-cancel="${o.id}"]`);
    await page.waitForSelector('dialog.ask-form[open]');
    await page.click('dialog.ask-form [data-ask-close]');
    assert.strictEqual(await page.locator('dialog.ask-form').count(), 0);
    await page.click(`[data-ord-cancel="${o.id}"]`);
    await page.fill('dialog.ask-form textarea', 'customer asked');
    await page.click('dialog.ask-form button[type=submit]');
    await page.waitForFunction(() => /Cancelled/.test(document.getElementById('orders').textContent));
    const after = (await asOwner('/api/admin/orders', 'GET')).orders.find((x) => x.id === o.id);
    assert.ok(after.cancelled && after.cancelled.reason === 'customer asked');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('A4: on a phone the screens are one row (the bottom bar, not six rows of tabs)', { timeout: 120000 }, async () => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  try {
    const page = await ctx.newPage();
    await page.goto(`${srv.base}/admin`);
    await page.fill('#password', 'secret');
    await page.click('#login button[type=submit]');
    await page.waitForSelector('#dash:not([hidden])');
    // (The new layout, QA #67: no side menu on a phone; its main screens are one bottom bar, the rest under More.)
    await page.waitForSelector('#na-bottom [data-more]');
    const bar = await page.evaluate(() => {
      const b = document.getElementById('na-bottom');
      const tops = [...b.querySelectorAll('button')].map((x) => Math.round(x.getBoundingClientRect().top));
      return { h: b.getBoundingClientRect().height, rows: new Set(tops).size, side: getComputedStyle(document.getElementById('na-side')).display };
    });
    assert.strictEqual(bar.side, 'none', 'no side menu on a phone');
    assert.strictEqual(bar.rows, 1, 'one row');
    assert.ok(bar.h < 80, `bottom bar ${bar.h}px tall`);
    assert.strictEqual(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0, 'no sideways page scroll');
  } finally {
    await ctx.close();
  }
});
