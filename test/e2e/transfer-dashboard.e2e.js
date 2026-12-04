'use strict';

// The owner's dashboard side of transfers (28 Nov, QA #30): the screenshot in the order's payment box, the amount
// received with what it will do said under it, a second confirmation, part and full payments; the queue opens the
// box (beside the list, QA #67) instead of a one-click "received"; the payments line above All orders.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { madeOutside } = require('../made-outside');

let srv;
let browser;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const png = (w, h, bg = '#c03') => sharp({ create: { width: w, height: h, channels: 4, background: bg } }).png().toBuffer();

async function placeOrder() {
  const c = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const f of c.files) {
    await fetch(`${srv.base}/api/designs/${c.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': c.uploadToken }, body: f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await png(2590, 1049) : await png(60, 72) });
  }
  await fetch(`${srv.base}/api/designs/${c.id}/complete`, { method: 'POST', headers: { 'x-upload-token': c.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [c.id] })).json();
  const proof = await (await fetch(`${srv.base}/api/designs/${c.id}/proof`)).json();
  const r = await post('/api/orders', { customer: { name: 'Mona', phone: '01098765432', governorate: 'cairo', city: 'Nasr', address: '1 St' }, designIds: [c.id], expectedTotal: q.total, approvals: { [c.id]: { proofHash: proof.proofHash } }, payWith: 'wallet' });
  assert.strictEqual(r.status, 201, await r.clone().text());
  return r.json();
}

test.before(async () => {
  srv = await startServer({ prepayOnly: true });
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('the payment box: screenshot, amount, what it will do, confirm; part then full', { timeout: 150000 }, async () => {
  const o = await placeOrder();
  // The customer sends a screenshot.
  const up = await fetch(`${srv.base}/api/orders/${o.id}/proof?k=${o.key}`, { method: 'POST', headers: { 'Content-Type': 'image/png' }, body: await png(300, 500, '#8a8') });
  assert.strictEqual(up.status, 200);
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'en'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  try {
    await page.goto(`${srv.base}/admin`);
    await page.fill('#password', 'secret');
    await page.click('#login button[type=submit]');
    await page.waitForSelector('#dash:not([hidden])');
    // The payments line above All orders.
    await goTab(page, 'orders');
    await page.waitForSelector('#pay-line:not([hidden])');
    assert.match(await page.textContent('#pay-line'), /1 transfer to check/);
    await goTab(page, 'queue'); // (everyone lands on Today: the work queue is one click away, QA #67)
    // The queue: "Check the payment" opens the order's box (no one-click "received"), beside the list (QA #67).
    await page.waitForSelector(`[data-pay-open="${o.id}"]`);
    assert.strictEqual(await page.locator('[data-pay-received]').count(), 0);
    await page.click(`[data-pay-open="${o.id}"]`);
    await page.waitForSelector(`#na-panel.na-panel-order [data-dpay="${o.id}"]`);
    assert.strictEqual(await page.textContent('#na-panel-h'), o.number);
    assert.strictEqual(await page.isVisible('#tab-queue'), true, 'still on Production');
    // The screenshot is shown (fetched with the sign-in).
    await page.waitForFunction((id) => { const i = document.querySelector(`[data-dpay="${id}"] img[data-proof-src]`); return i && i.src && i.naturalWidth > 0; }, o.id, { timeout: 10000 });
    assert.match(await page.textContent(`[data-dpay="${o.id}"]`), /a transfer is waiting for your check/);
    // Less than due: said before pressing; confirmed; recorded.
    const half = Math.round(o.total / 2);
    await page.fill(`#dpay-amt-${o.id}`, String(half));
    assert.match(await page.textContent(`[data-dpay-hint="${o.id}"]`), /Less than due/);
    assert.match(await page.textContent(`[data-dpay-record="${o.id}"]`), /Received EGP/);
    await page.click(`[data-dpay-record="${o.id}"]`);
    await page.waitForSelector('dialog.ask-form[open]');
    assert.match(await page.textContent('dialog.ask-form'), /cannot be changed after you confirm/);
    await page.click('dialog.ask-form button[type=submit]');
    await page.waitForFunction((id) => /received, .* left/.test(document.querySelector(`[data-dpay="${id}"]`).textContent), o.id, { timeout: 10000 });
    // The rest: paid, who confirmed it.
    await page.fill(`#dpay-amt-${o.id}`, String(o.total - half));
    assert.match(await page.textContent(`[data-dpay-hint="${o.id}"]`), /Full amount/);
    await page.click(`[data-dpay-record="${o.id}"]`);
    await page.click('dialog.ask-form button[type=submit]');
    await page.waitForSelector(`[data-dpay="${o.id}"].dpay-paid`);
    assert.match(await page.textContent(`[data-dpay="${o.id}"]`), /Paid EGP.{1,3}325 by transfer|Paid .* by transfer/);
    assert.match(await page.textContent(`[data-dpay="${o.id}"]`), /confirmed by/);
    assert.deepStrictEqual(errors, []);
  } finally {
    await ctx.close();
  }
});

// QA #76: «سجّله رصيد للعميل» on an order that was not paid in time read "1,5" as EGP 15 (it kept the digits and
// dropped the comma). It reads the amount as every other money box does, and asks before a comma is saved as a
// decimal mark (the owner's decision).
test('"Save it as credit" on an unpaid order: "1,5" is asked about, then saved as 1.50, never 15', { timeout: 150000 }, async () => {
  const fs = require('fs');
  const path = require('path');
  const o = await placeOrder();
  // The hold ends (moved into the past in the data, as time passing would).
  const dbFile = path.join(srv.dataDir, 'db.json');
  const db = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
  db.orders.find((x) => x.id === o.id).payment.dueAt = new Date(Date.now() - 60e3).toISOString();
  fs.writeFileSync(dbFile, JSON.stringify(db));
  const token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const balance = async () => (await (await fetch(`${srv.base}/api/admin/wallets/01098765432`, { headers: { Authorization: `Bearer ${token}` } })).json()).balance || 0;
  const before = await balance();
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'en'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  try {
    await page.goto(`${srv.base}/admin`);
    await page.fill('#password', 'secret');
    await page.click('#login button[type=submit]');
    await page.waitForSelector('#dash:not([hidden])');
    await goTab(page, 'orders');
    const row = page.locator(`[data-ship-toggle="${o.id}"]:visible`).first();
    await row.waitFor({ timeout: 15000 });
    await row.click();
    await page.waitForSelector(`#na-panel.na-panel-order [data-dpay-credit="${o.id}"]`);
    // The hint under the amount reads it the same way (it said "more than due" for 15).
    await page.click(`[data-dpay-credit="${o.id}"]`);
    await page.waitForSelector('dialog.ask-form[open]');
    await page.fill('dialog.ask-form [name="amount"]', '1,5');
    await page.click('dialog.ask-form button[type=submit]');
    assert.match(await page.textContent('dialog.ask-form .ask-form-msg'), /^Did you mean EGP\s?1\.50?\? The comma was read as a decimal point\. Press "Save it as credit" again/);
    assert.strictEqual(await balance(), before, 'nothing saved before the answer');
    // Not an amount: refused as before.
    await page.fill('dialog.ask-form [name="amount"]', '1,5000');
    await page.click('dialog.ask-form button[type=submit]');
    assert.match(await page.textContent('dialog.ask-form .ask-form-msg'), /Write the amount/);
    // The amount typed again: asked again; pressed again: saved as 1.50.
    await page.fill('dialog.ask-form [name="amount"]', '1,5');
    await page.click('dialog.ask-form button[type=submit]');
    assert.match(await page.textContent('dialog.ask-form .ask-form-msg'), /^Did you mean EGP\s?1\.50?\?/);
    await page.click('dialog.ask-form button[type=submit]');
    await page.waitForSelector('dialog.ask-form', { state: 'detached' });
    await page.waitForFunction(() => [...document.querySelectorAll('.na-toast, .toast')].some((x) => /credit|wallet/i.test(x.textContent)), null, { timeout: 10000 });
    assert.strictEqual(Math.round((await balance() - before) * 100), 150, '1.50, never 15');
    assert.deepStrictEqual(errors, []);
  } finally {
    await ctx.close();
  }
});

// QA #92: a refund over what is left was first asked about ("Record a refund of EGP 5,000 on order …?") and then
// refused beside the shipping buttons. The form says the most that can be given back before any question.
test('a refund over what is left is refused in the form, before the "sure?" question; what is left is said after a first refund', { timeout: 150000 }, async () => {
  const o = await placeOrder();
  const token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const auth = { Authorization: `Bearer ${token}` };
  assert.strictEqual((await post(`/api/admin/orders/${o.id}/payments`, { amount: o.total }, auth)).status, 200);
  const refunds = async () => (await (await fetch(`${srv.base}/api/admin/orders?ids=${o.id}`, { headers: auth })).json()).orders[0].refunds || [];
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'en'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const said = (s) => String(s || '').replace(/[  ]/g, ' ');
  try {
    await page.goto(`${srv.base}/admin`);
    await page.fill('#password', 'secret');
    await page.click('#login button[type=submit]');
    await page.waitForSelector('#dash:not([hidden])');
    await goTab(page, 'orders');
    const row = page.locator(`[data-ship-toggle="${o.id}"]:visible`).first();
    await row.waitFor({ timeout: 15000 });
    await row.click();
    await page.waitForSelector(`#na-panel.na-panel-order [data-ord-refund="${o.id}"]`);
    await page.click(`#na-panel [data-ord-refund="${o.id}"]`);
    await page.waitForSelector('dialog.ask-form[open] [name="amount"]');
    await page.fill('dialog.ask-form [name="amount"]', '5000');
    await page.click('dialog.ask-form button[type=submit]');
    assert.match(said(await page.textContent('dialog.ask-form .ask-form-msg')), new RegExp(`^The most you can give back is EGP ?${o.total}`));
    assert.strictEqual(await page.locator('dialog.ask-form [name="amount"]').count(), 1, 'still the form: no "sure?" question');
    assert.deepStrictEqual(await refunds(), []);
    // An amount within it: asked once more, then recorded.
    await page.fill('dialog.ask-form [name="amount"]', '100');
    await page.click('dialog.ask-form button[type=submit]');
    await page.waitForFunction(() => /Record a refund of EGP.?100 on order/.test((document.querySelector('dialog.ask-form h3') || {}).textContent || ''));
    await page.click('dialog.ask-form button[type=submit]');
    await page.waitForFunction((id) => (document.querySelector('#na-panel .ord-refunds') || {}).textContent, o.id, { timeout: 10000 });
    assert.deepStrictEqual((await refunds()).map((r) => r.amount), [100]);
    // Again: what is left is said, and the whole total is now too much.
    await page.click(`#na-panel [data-ord-refund="${o.id}"]`);
    await page.waitForSelector('dialog.ask-form[open] [name="amount"]');
    assert.match(said(await page.textContent('dialog.ask-form')), new RegExp(`Still to give back at most: EGP ?${o.total - 100}`));
    await page.fill('dialog.ask-form [name="amount"]', String(o.total));
    await page.click('dialog.ask-form button[type=submit]');
    assert.match(said(await page.textContent('dialog.ask-form .ask-form-msg')), new RegExp(`^The most you can give back is EGP ?${o.total - 100}`));
    await page.click('dialog.ask-form [data-ask-close]');
    assert.deepStrictEqual((await refunds()).map((r) => r.amount), [100]);
    assert.deepStrictEqual(errors, []);
  } finally {
    await ctx.close();
  }
});

// #285 (approved design, card 3): after a transfer makes an order paid, the box offers the next transfer to check,
// oldest first, worked out when pressed; none left: «مفيش تحويلات تانية مستنية. ✓» and no button.
test('after a transfer is confirmed, «Next transfer (n left) →» opens the next one; none left says so', { timeout: 150000 }, async () => {
  const shot = async (o) => {
    const up = await fetch(`${srv.base}/api/orders/${o.id}/proof?k=${o.key}`, { method: 'POST', headers: { 'Content-Type': 'image/png' }, body: await png(300, 500, '#8a8') });
    assert.strictEqual(up.status, 200);
  };
  const a = await placeOrder();
  const b = await placeOrder();
  const c = await placeOrder();
  for (const o of [a, b, c]) await shot(o);
  const login = await post('/api/admin/login', { password: 'secret' });
  const { token } = await login.json();
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'en'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const payFull = async (o) => {
    await page.waitForSelector(`#na-panel.na-panel-order [data-dpay="${o.id}"] #dpay-amt-${o.id}`);
    await page.fill(`#dpay-amt-${o.id}`, String(o.total));
    await page.click(`[data-dpay-record="${o.id}"]`);
    await page.click('dialog.ask-form button[type=submit]');
    await page.waitForSelector(`[data-dpay="${o.id}"].dpay-paid`);
  };
  try {
    await page.goto(`${srv.base}/admin`);
    await page.fill('#password', 'secret');
    await page.click('#login button[type=submit]');
    await page.waitForSelector('#dash:not([hidden])');
    await goTab(page, 'queue');
    await page.waitForSelector(`[data-pay-open="${b.id}"]`);
    await page.click(`[data-pay-open="${b.id}"]`);
    await payFull(b);
    // Two still wait (a and c); the oldest (a) comes next. The only filled button in the panel.
    const next = page.locator(`[data-dpay-next="${b.id}"]`);
    await next.waitFor();
    assert.match(await next.textContent(), /Next transfer \(2 left\)\s*→/);
    assert.strictEqual(await page.locator('#na-panel .btn-primary:visible').count(), 1, 'one filled button in the panel');
    const h = await next.evaluate((x) => x.getBoundingClientRect().height);
    assert.ok(h >= 44, `44 px high (${h})`);
    await next.click();
    await page.waitForFunction((n) => document.querySelector('#na-panel-h') && document.querySelector('#na-panel-h').textContent === n, a.number, { timeout: 10000 });
    await payFull(a);
    await page.waitForSelector(`[data-dpay-next="${a.id}"]`);
    assert.match(await page.textContent(`[data-dpay-next="${a.id}"]`), /\(1 left\)/);
    // Someone else confirms the last one meanwhile: pressing says none is left, and no button.
    const r = await fetch(`${srv.base}/api/admin/orders/${c.id}/payments`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ amount: c.total }) });
    assert.strictEqual(r.status, 200, await r.clone().text());
    await page.click(`[data-dpay-next="${a.id}"]`);
    await page.waitForSelector(`[data-dpay="${a.id}"] .dpay-next-none`);
    assert.match(await page.textContent(`[data-dpay="${a.id}"] .dpay-next-none`), /No other transfers waiting\. ✓/);
    assert.strictEqual(await page.locator(`[data-dpay-next="${a.id}"]`).count(), 0);
    assert.deepStrictEqual(errors, []);
  } finally {
    await ctx.close();
  }
});

// #290 (approved design, card 8): a paid order with a piece not yet checked: the shipping fields, their note and their
// buttons fold to one grey line «Shipping opens once every piece is checked (0 of 1 done)»; checked, they come back.
test('a paid order with a piece not checked: one grey line instead of the shipping fields and buttons; checked, they are back', { timeout: 150000 }, async () => {
  const o = await placeOrder();
  const { token } = await (await post('/api/admin/login', { password: 'secret' })).json();
  const asOwner = (url, method, body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
  const paid = await asOwner(`/api/admin/orders/${o.id}/payments`, 'POST', { amount: o.total });
  assert.strictEqual(paid.status, 200, await paid.clone().text());
  const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  try {
    await page.goto(`${srv.base}/admin`);
    await page.fill('#password', 'secret');
    await page.click('#login button[type=submit]');
    await page.waitForSelector('#dash:not([hidden])');
    await goTab(page, 'orders');
    const open = async () => {
      await page.locator(`[data-ship-toggle="${o.id}"]`).click();
      await page.waitForSelector(`#na-panel.na-panel-order [data-ship-box="${o.id}"]`);
    };
    await open();
    assert.strictEqual((await page.textContent(`[data-ship-wait="${o.id}"]`)).trim(), 'الشحن بيفتح لما كل القطع تتفحص (٠ من ١ خلصوا)');
    assert.strictEqual(await page.locator(`#na-panel [data-ship-shipped], #na-panel [data-ship-delivered], #na-panel [data-ship-save], #na-panel .ship-fields, #na-panel .ship-actions`).count(), 0, 'no fields, no buttons, no empty foot');
    // The rest of the panel stays: the payment box and the order's steps.
    assert.strictEqual(await page.locator(`#na-panel [data-dpay="${o.id}"].dpay-paid`).count(), 1);
    assert.strictEqual(await page.locator('#na-panel .ship-steps').count(), 1);
    // Checked elsewhere («سليمة ✓» in «الإنتاج»): opened again, the fields and buttons are back as before.
    await madeOutside(asOwner, o.items[0].id);
    await page.click('#na-panel [data-panel-close]');
    await page.waitForSelector(`#na-panel [data-ship-box="${o.id}"]`, { state: 'detached' });
    await open();
    await page.waitForSelector(`#na-panel [data-ship-shipped="${o.id}"]`);
    assert.strictEqual(await page.locator(`[data-ship-wait="${o.id}"]`).count(), 0);
    assert.strictEqual(await page.locator(`#na-panel #ship-courier-${o.id}`).count(), 1);
    assert.deepStrictEqual(errors, []);
  } finally {
    await ctx.close();
  }
});
