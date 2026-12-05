'use strict';

// Get help → «اعملها تاني» after delivery (QA #80), in the browser against a real server: the customer follows the new
// piece (a «القطعة الجديدة» card near the top of the order page, the item's own state, the report "being made again"
// rather than "solved"); the team marks it shipped from the order panel (courier and tracking number, the customer
// told) and then delivered; the report ends «اتعملت تاني ووصلتلك», and «مشاكل العملاء» says where the piece is.
// Arabic 1366 for the dashboard, Arabic and English phones for the customer; never a sideways scroll.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { madeOutside } = require('../made-outside');

let srv;
let browser;
let ownerToken;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const CUSTOMER = { name: 'Mona Ali منى', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '12 Abbas El Akkad St' };
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
const S = { order: null, pid: null };

async function deliveredMug() {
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
  await madeOutside(asOwner, o.items[0].id);
  await asOwner(`/api/admin/orders/${o.id}/payment`, 'PATCH', { status: 'paid' });
  await asOwner(`/api/admin/orders/${o.id}/shipment`, 'PATCH', { courier: 'Bosta', delivered: true });
  return o;
}
async function customerPage(lang, width = 390) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/order?id=${S.order.id}&k=${encodeURIComponent(S.order.key)}`);
  await page.waitForSelector('.order-items .cart-item');
  return { ctx, page };
}
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

test.before(async () => {
  srv = await startServer();
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  S.order = await deliveredMug();
  const r = await post(`/api/orders/${S.order.id}/problems`, { itemId: S.order.items[0].id, kind: 'print', note: 'Faded' }, { 'x-order-key': S.order.key });
  assert.strictEqual(r.status, 201, await r.clone().text());
  S.pid = (await r.json()).problemId;
  // Made again (as «اعملها تاني» does), then finished in Production.
  await asOwner(`/api/admin/items/${S.order.items[0].id}`, 'PATCH', { status: 'queued', redoReason: 'Faded print' });
  await asOwner(`/api/admin/orders/${S.order.id}/problems/${S.pid}`, 'PATCH', { status: 'solved', resolution: 'remade' });
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('the customer (Arabic, phone): the new piece is being made: a card near the top, its own state, the report not "solved" yet', { timeout: 90000 }, async () => {
  const { ctx, page } = await customerPage('ar');
  const card = page.locator('[data-help-again]');
  await card.waitFor();
  assert.match(await card.textContent(), /القطعة الجديدة[\s\S]*بتتعمل تاني دلوقتي/);
  assert.match(await page.textContent('[data-item-again]'), /بتتعمل تاني دلوقتي/);
  // (The tracking box's "Now:" line follows the new piece: it kept saying «وصلك الطلب. بالهنا!». QA #80.)
  assert.match(await page.textContent('.track-hint'), /القطعة الجديدة بتتعمل/);
  assert.doesNotMatch(await page.textContent('.track-hint'), /بالهنا/);
  const report = page.locator(`#help-report-${S.pid}`);
  assert.match(await report.textContent(), /بتتعمل تاني/);
  assert.doesNotMatch(await report.textContent(), /هتتعمل تاني ونبعتهالك/);
  assert.ok(await noSideScroll(page));
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the team (Arabic, computer): the order panel\'s «القطعة الجديدة»: shipped with courier and tracking, then delivered; «مشاكل العملاء» follows it', { timeout: 150000 }, async () => {
  // (Made again at a printer, back and checked: no printing in house, #240.)
  await madeOutside(asOwner, S.order.items[0].id);
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('dialog', (d) => { page.errors.push(`a browser box: ${d.message()}`); d.dismiss().catch(() => {}); });
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  // QA #332: shipped from «الإنتاج» → «طلبات جاهزة للشحن», the new piece's own card (its button did nothing there).
  await goTab(page, 'queue');
  const card = page.locator(`.gather-card[data-gather="${S.order.id}"]`);
  await card.locator('[data-again-ship]').waitFor();
  assert.match(await card.textContent(), /القطعة الجديدة/);
  assert.strictEqual(await card.locator('.gather-top .pill.gather-ok').count(), 0, 'no «قطعة واحدة: جاهز» on a made-again card');
  await card.locator('[data-again-ship]').click();
  await page.waitForSelector('dialog.ask-form[open]');
  assert.match(await page.textContent('dialog.ask-form[open]'), /مج/, 'the dialog names the piece');
  await page.fill('dialog.ask-form [name="courier"]', 'Bosta');
  await page.fill('dialog.ask-form [name="trackingNumber"]', 'B-77');
  await page.click('dialog.ask-form [value="ok"]');
  await page.waitForFunction((id) => !document.querySelector(`.gather-card[data-gather="${id}"] [data-again-ship]`), S.order.id);
  // Then the order panel: shipped, with its number; delivered from there.
  await goTab(page, 'orders');
  await page.click(`[data-ship-toggle="${S.order.id}"]`);
  const box = page.locator(`[data-ship-box="${S.order.id}"] [data-again-box]`);
  await box.waitFor();
  await page.waitForFunction(() => /اتشحنت يوم/.test((document.querySelector('[data-again-box]') || {}).textContent || ''));
  assert.match(await page.textContent('[data-again-box]'), /B-77/);
  await page.click('[data-again-box] [data-again-deliver]');
  await page.waitForSelector('dialog.ask-form[open]');
  await page.click('dialog.ask-form [value="ok"]');
  await page.waitForFunction(() => !document.querySelector('[data-again-box]'));
  await page.click('#na-panel [data-panel-close]');
  await page.waitForSelector('#na-panel-scrim', { state: 'hidden' });
  // «مشاكل العملاء»: the report says where the new piece is.
  await goTab(page, 'problems');
  await page.click('#tab-problems [data-prb-chip="solved"]');
  const row = page.locator(`#tab-problems [data-prb-open="${S.pid}"]`);
  await row.waitFor();
  assert.match(await row.textContent(), /القطعة الجديدة اتسلمت/);
  assert.ok(await noSideScroll(page));
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the customer (English, phone): the new piece arrived: no card, the report "made again and it reached you", 7 more days', { timeout: 90000 }, async () => {
  const { ctx, page } = await customerPage('en', 360);
  assert.strictEqual(await page.locator('[data-help-again]').count(), 0);
  assert.strictEqual(await page.locator('[data-item-again]').count(), 0);
  assert.match(await page.textContent(`#help-report-${S.pid}`), /Made again and delivered to you/);
  const o = await (await fetch(`${srv.base}/api/orders/${S.order.id}`, { headers: { 'x-order-key': S.order.key } })).json();
  assert.deepStrictEqual([o.items[0].again.state, o.items[0].again.courier, o.items[0].again.trackingNumber], ['delivered', 'Bosta', 'B-77']);
  assert.strictEqual(o.help.open, true);
  assert.ok(await noSideScroll(page));
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
