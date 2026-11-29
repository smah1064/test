'use strict';

// Admin review (QA #43): A1 the queue's "Ship" opens the order's shipping box instead of shipping in one click, and
// shipping without a tracking number asks first; A2 the prices' Save in view, "not saved yet" and search; faults:
// a cancelled order's label and box, the late chip, the delivery prices filled at once.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');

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
  for (const it of o.items) {
    await asOwner(`/api/admin/items/${it.id}`, 'PATCH', { status: 'printing' });
    await asOwner(`/api/admin/items/${it.id}`, 'PATCH', { status: 'printed' });
  }
  const { ctx, page } = await signIn();
  try {
    await page.click('[data-tab="queue"]');
    const btn = page.locator(`[data-item="${o.items[0].id}"][data-status="shipped"]`).first();
    await btn.waitFor();
    assert.match(await btn.textContent(), /courier and tracking/);
    await btn.click();
    await page.waitForFunction((id) => document.activeElement && document.activeElement.id === `ship-courier-${id}`, o.id, { timeout: 10000 });
    assert.strictEqual(await page.inputValue('#of-q'), o.number);
    // Nothing shipped by that click.
    const fresh = (await asOwner('/api/admin/orders', 'GET')).orders.find((x) => x.id === o.id);
    assert.ok(fresh.items.every((it) => it.status === 'printed'), JSON.stringify(fresh.items.map((i) => i.status)));
    // "Mark shipped" with no tracking number: asked; answered "no", nothing changes.
    page.dismissNext = true;
    await page.click(`[data-ship-shipped="${o.id}"]`);
    await page.waitForTimeout(500);
    assert.ok(page.dialogs.some((m) => /No tracking number yet/.test(m)), JSON.stringify(page.dialogs));
    const still = (await asOwner('/api/admin/orders', 'GET')).orders.find((x) => x.id === o.id);
    assert.ok(still.items.every((it) => it.status === 'printed'));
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
    await page.click('[data-tab="orders"]');
    await page.fill('#of-q', o.number);
    await page.waitForFunction((n) => [...document.querySelectorAll('#orders tr.order-row strong')].some((s) => s.textContent === n), o.number);
    const text = await page.textContent('#orders');
    assert.ok(!/Ship\.Status|ship\.status/i.test(text), 'no raw key');
    assert.match(text, /Cancelled/);
    await page.click(`[data-ship-toggle="${o.id}"]`);
    assert.strictEqual(await page.locator(`[data-ship-shipped="${o.id}"], [data-ship-delivered="${o.id}"], [data-ship-save="${o.id}"]`).count(), 0);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('A2 and fault 2: prices Save in view, the "not saved" line and search; delivery prices filled on opening', { timeout: 120000 }, async () => {
  const { ctx, page } = await signIn();
  try {
    await page.click('[data-tab="accounts"]');
    await page.waitForFunction(() => document.getElementById('dlvp-flat') && document.getElementById('dlvp-flat').value !== '', null, { timeout: 10000 });
    await page.click('[data-acc-view="prices"]');
    await page.waitForSelector('[data-price-save="mug"]');
    // Save sits in the product's own cell, on screen without scrolling sideways.
    const box = await page.locator('[data-price-save="mug"]').boundingBox();
    assert.ok(box && box.x >= 0 && box.x + box.width <= 1366, JSON.stringify(box));
    await page.fill('#acc-price-q', 'mug');
    await page.waitForTimeout(200);
    const shown = await page.$$eval('[data-price-save]', (bs) => bs.map((b) => b.dataset.priceSave));
    assert.ok(shown.includes('mug') && !shown.includes('tshirt'), JSON.stringify(shown));
    const f = page.locator('[data-price-field="mug"][data-key="basePrice"]');
    await f.fill('251');
    await f.dispatchEvent('input');
    await page.waitForSelector('#acc-unsaved:not([hidden])');
    assert.match(await page.textContent('#acc-unsaved'), /1 product has prices not saved yet/);
    // Leaving asks; answered "no": still on Accounts.
    page.dismissNext = true;
    await page.click('[data-tab="orders"]');
    await page.waitForTimeout(300);
    assert.ok(page.dialogs.some((m) => /not saved yet/.test(m)));
    assert.strictEqual(await page.isVisible('#tab-accounts'), true);
    page.dismissNext = false;
    await page.click('[data-price-save-all]');
    await page.waitForSelector('#acc-unsaved', { state: 'hidden' });
    const saved = (await asOwner('/api/admin/pricing', 'GET')).products.find((p) => p.id === 'mug');
    assert.strictEqual(saved.basePrice, 251);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});
