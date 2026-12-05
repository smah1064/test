'use strict';

// Gifts from Management (release 1, owner's plan of 29 Nov 2026) on the dashboard's own screens, against a real server:
// the order panel lists each gift with «هدية» (and «(مفاجأة)» for a surprise), a plain extra with its quantity, and
// for Management «أضف هدية» and «شيل الهدية» (asked first; the stock comes back). Production's job card and the
// gather card say «هدية»; the packing list lists the extra and the card's message and prints the gift card alone.
// Accounts shows «الهدايا» and the list of gifts given (Customers' count: test/gifts.test.js).
// Operations sees the gifts but cannot add or remove one. Arabic 1366 and English 360, never a sideways scroll.
// (The «أضف هدية» dialog itself: test/e2e/admin-gifts.e2e.js.) GFT_SHOTS=<dir> saves screenshots there.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { madeOutside } = require('../made-outside');

const SHOTS = process.env.GFT_SHOTS || '';
let srv;
let browser;
let ownerToken;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });

const PEOPLE = {
  owner: { username: 'nour', name: 'Nour نور', roles: ['owner'] },
  operations: { username: 'omar', name: 'Omar عمر', roles: ['operations'] },
};
const password = (role) => `${PEOPLE[role].username}-long-password`;
async function addMember(role) {
  const p = PEOPLE[role];
  const r = await asOwner('/api/admin/staff', 'POST', { name: p.name, username: p.username, roles: p.roles });
  const token = new URL(r.setupLink, srv.base).searchParams.get('setup');
  const done = await post('/api/admin/setup', { token, password: password(role) });
  assert.strictEqual(done.status, 200, await done.clone().text());
}

const CUSTOMER = { name: 'Mona Ali منى', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '12 Abbas El Akkad St' };
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
const S = { order: null, copy: null, extra: null, key: null };

/** A mug ordered and paid (not shipped yet): its order. */
async function paidMug() {
  const created = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } })).json();
  for (const name of created.files) {
    const body = name.endsWith('-print.png') ? await art(2590, 1049) : name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : await art(60, 52);
    await fetch(`${srv.base}/api/designs/${created.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': created.uploadToken }, body });
  }
  const d = await (await fetch(`${srv.base}/api/designs/${created.id}/complete`, { method: 'POST', headers: { 'x-upload-token': created.uploadToken } })).json();
  const proof = await (await fetch(`${srv.base}/api/designs/${d.id}/proof`)).json();
  const q = await (await post('/api/cart/quote', { designIds: [d.id] })).json();
  const r = await post('/api/orders', { customer: CUSTOMER, designIds: [d.id], expectedTotal: q.total, approvals: { [d.id]: { proofHash: proof.proofHash } } });
  assert.strictEqual(r.status, 201, await r.clone().text());
  const o = await r.json();
  await asOwner(`/api/admin/orders/${o.id}/payment`, 'PATCH', { status: 'paid' });
  return o;
}
const addExtra = async () => (await asOwner(`/api/admin/orders/${S.order.id}/gifts`, 'POST', { kind: 'extra', materialId: S.key.id, qty: 2, message: 'A little extra هدية صغيرة', surprise: false })).gift;
const stockOf = async (id) => (await asOwner('/api/admin/materials')).materials.find((x) => x.id === id).stock;

async function signIn(role, { lang = 'ar', width = 1366 } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: width < 1000 ? 780 : 900 }, ...(width < 1000 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await ctx.addInitScript((l) => {
    try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ }
    // (The print box is the browser's: what was showing when it was asked for is kept instead.)
    window.print = () => { (window.__prints ||= []).push(document.body.className); };
  }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('dialog', (d) => { page.errors.push(`a browser box: ${d.message()}`); d.dismiss().catch(() => {}); });
  await page.goto(`${srv.base}/admin`);
  await page.fill('#username', PEOPLE[role].username);
  await page.fill('#password', password(role));
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  return { ctx, page };
}
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
async function waitToast(page, re) {
  await page.waitForFunction((src) => [...document.querySelectorAll('#toast-root .toast')].some((x) => new RegExp(src).test(x.textContent)), re.source, { timeout: 10000 });
}
async function shot(page, name) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
}
async function openOrder(page) {
  await goTab(page, 'orders');
  await page.click(`[data-ship-toggle="${S.order.id}"]`);
  await page.waitForSelector(`[data-ship-box="${S.order.id}"] .ord-facts`);
  return page.locator(`[data-ship-box="${S.order.id}"] .ord-facts`);
}

test.before(async () => {
  srv = await startServer();
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  for (const role of Object.keys(PEOPLE)) await addMember(role);
  S.order = await paidMug();
  S.key = (await asOwner('/api/admin/materials', 'POST', { name: 'Keychain ميدالية', unit: 'piece', kind: 'blank', suppliers: [], gift: true }));
  S.copy = (await asOwner(`/api/admin/orders/${S.order.id}/gifts`, 'POST', { kind: 'copy', itemId: S.order.items[0].id, qty: 1, message: 'Thank you for your 5th order! شكرًا' })).gift;
  S.extra = await addExtra();
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('Management (Arabic, computer): the gifts in the order panel; a gift taken off (asked first, the stock back); production, packing list and card; Accounts', { timeout: 150000 }, async () => {
  const { ctx, page } = await signIn('owner', { lang: 'ar', width: 1366 });
  let facts = await openOrder(page);
  assert.strictEqual(await facts.locator('[data-gift-tag]').count(), 2, 'the copy and the extra are tagged');
  const said = await facts.textContent();
  for (const s of ['هدية', '(مفاجأة)', 'Keychain ميدالية', 'قطعتين']) assert.ok(said.includes(s), `the panel says ${s}: ${said}`);
  assert.strictEqual(await facts.locator(`[data-gift-add="${S.order.id}"]`).count(), 1, '«أضف هدية» for Management');
  assert.strictEqual(await facts.locator('[data-gift-remove]').count(), 2, 'both can still be taken off (the copy is not started)');
  assert.ok(await noSideScroll(page));
  await shot(page, 'owner-ar-1366-panel');

  // Taken off: asked first («رجوع» keeps it), then gone, its stock back.
  assert.strictEqual(await stockOf(S.key.id), -2);
  await facts.locator(`[data-gift-remove="${S.extra.id}"]`).click();
  await page.waitForSelector('dialog.ask-form[open]');
  assert.match(await page.textContent('dialog.ask-form'), /تشيل الهدية دي من الطلب؟/);
  await page.click('dialog.ask-form [value="ok"]');
  await waitToast(page, /الهدية اتشالت/);
  await page.waitForFunction((id) => !document.querySelector(`[data-gift-extra="${id}"]`), S.extra.id);
  assert.strictEqual(await stockOf(S.key.id), 0, 'the stock is back');
  S.extra = await addExtra();
  await page.click('#na-panel [data-panel-close]');
  await page.waitForSelector('#na-panel-scrim', { state: 'hidden' });

  // Production: the copy's job card says «هدية».
  await goTab(page, 'queue');
  const job = page.locator(`#tab-queue [data-gift-tag]`).first();
  await job.waitFor();
  assert.strictEqual((await job.textContent()).trim(), 'هدية');
  // Both made: gather lists the order with the gift and the extra; the packing list has the message and the card.
  for (const id of [S.order.items[0].id, S.copy.id]) await madeOutside(asOwner, id);
  await page.reload(); // (the dashboard opens where it was: Production, read again)
  await goTab(page, 'queue');
  const card = page.locator(`#to-ship [data-gather="${S.order.id}"]`);
  await card.waitFor();
  assert.strictEqual(await card.locator('[data-gift-tag]').count(), 2, 'the copy and the extra on the gather card');
  assert.ok((await card.textContent()).includes('Keychain ميدالية'));
  await card.locator(`[data-pack="${S.order.id}"]`).click();
  const pack = page.locator('dialog.pack-list[open]');
  await pack.waitFor();
  const packSaid = await pack.textContent();
  for (const s of ['Keychain ميدالية', 'رسالة الكارت', 'Thank you for your 5th order! شكرًا', 'A little extra هدية صغيرة']) assert.ok(packSaid.includes(s), `the packing list says ${s}`);
  assert.strictEqual(await pack.locator('.pack-items [data-gift-tag]').count(), 2);
  // (#271: the count says what goes in the box, the gift extras too; QA #326: in pieces, not lines: an extra of 2
  // keychains is 2, a piece of 3 copies is 3.)
  const g = (await (await asOwner('/api/admin/queue')).json()).gather.find((x) => x.orderId === S.order.id);
  const pieces = g.items.reduce((n, x) => n + Math.max(1, Number(x.copies) || (x.quantities || []).reduce((m, l) => m + Number(l.qty), 0) || 1), 0)
    + (g.extras || []).reduce((n, x) => n + Math.max(1, Number(x.qty) || 1), 0);
  const counted = await page.evaluate((n) => POD.plural('gather.pieces', n), pieces);
  assert.ok((await pack.locator(':scope > p').first().textContent()).includes(counted), `the count is ${counted}`);
  assert.strictEqual(await pack.locator('.gift-card-print').isVisible(), false, 'the card is not on the screen');
  await shot(page, 'owner-ar-1366-pack');
  await pack.locator('[data-gift-card]').click();
  await pack.locator('[data-pack-print]').click();
  assert.deepStrictEqual((await page.evaluate(() => window.__prints)).map((c) => c.split(' ').filter((x) => x.startsWith('printing-'))), [['printing-gift-card'], ['printing-pack']], 'the card alone, then the list');
  await pack.locator('[data-pack-close]').click();

  // Accounts: «الهدايا» with what they cost, and the list of gifts given.
  await goTab(page, 'accounts');
  // (Stage 3 of the redesign, #67: the statement says it under the product and making costs.)
  await page.waitForSelector('#acc-over .acc-st');
  await page.waitForFunction(() => /هديتين في طلب واحد/.test(document.querySelector('#acc-over .acc-st').textContent));
  assert.match(await page.textContent('#acc-over .acc-st'), /تكلفة المنتجات والتنفيذ[\s\S]*هديتين في طلب واحد، محسوبة في التكلفة اللي فوق/);
  assert.strictEqual(await page.locator('#acc-gifts-box').isVisible(), true);
  assert.strictEqual(await page.locator('#acc-gifts tbody tr').count(), 2);
  assert.ok((await page.textContent('#acc-gifts')).includes('Mona Ali منى'));
  // The mug has no costs filled in: its copy reads «التكلفة لسه مش متسجلة», never «٠ ج.م.» (QA #99, G-6).
  const costs = await page.$$eval('#acc-gifts tbody tr', (rows) => rows.map((r) => ({ what: r.cells[2].innerText, cost: r.cells[3].innerText.trim(), flagged: Boolean(r.cells[3].querySelector('[data-gift-nocost]')) })));
  const copyRow = costs.find((c) => !c.what.includes('Keychain'));
  assert.deepStrictEqual([copyRow.cost, copyRow.flagged], ['التكلفة لسه مش متسجلة', true], JSON.stringify(costs));
  assert.strictEqual(costs.find((c) => c.what.includes('Keychain')).flagged, false, 'a gift from stock keeps its amount');
  assert.ok(await noSideScroll(page));
  await shot(page, 'owner-ar-1366-accounts');

  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Operations (English, phone): sees the gifts, cannot add or take one off; no sideways scroll', { timeout: 90000 }, async () => {
  const { ctx, page } = await signIn('operations', { lang: 'en', width: 360 });
  const facts = await openOrder(page);
  assert.ok((await facts.locator('[data-gift-tag]').count()) >= 2);
  assert.match(await facts.textContent(), /Gift/);
  assert.strictEqual(await facts.locator('[data-gift-add]').count(), 0, 'no «Add a gift»');
  assert.strictEqual(await facts.locator('[data-gift-remove]').count(), 0, 'no «Remove the gift»');
  assert.ok(await noSideScroll(page));
  await shot(page, 'operations-en-360-panel');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Management (English, phone): the order panel with the gifts, «Add a gift», no sideways scroll', { timeout: 90000 }, async () => {
  const { ctx, page } = await signIn('owner', { lang: 'en', width: 360 });
  const facts = await openOrder(page);
  const said = await facts.textContent();
  for (const s of ['Gift', '(surprise)', 'Keychain ميدالية', '2 pieces']) assert.ok(said.includes(s), `the panel says ${s}: ${said}`);
  assert.strictEqual(await facts.locator('[data-gift-add]').count(), 1);
  assert.ok(await noSideScroll(page));
  await shot(page, 'owner-en-360-panel');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
