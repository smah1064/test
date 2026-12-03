'use strict';

// The send panel's «الخامة اللي رايحة معاها» in the browser against a real server (public/js/admin-warehouse-send.js and
// the `// wh:` wiring in public/js/admin.js and the send route; picture ni-w1a, proposal 1): Management opens a paid
// mug's send panel in «الإنتاج», picks Al Nour: the block lists what the job takes, what the shelf has and what goes
// on the slip; typed up to 2, the button says it hands them over; sent: the slip WS-… made with the send, printed from
// the panel, the pieces at the printer. More than the shelf: the send stops with the warehouse's words. Operations
// (no tick) sees no block. On a phone nothing goes sideways. Both languages. Screenshots: WH_SHOTS=<dir>.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.WH_SHOTS || '';
const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
let srv;
let browser;
let token;
let houseId;
let mat;
let vid;
const items = [];
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
async function mugOrder() {
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } })).json();
  for (const name of r.files) {
    const data = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.endsWith('-print.png') ? await art(2590, 1049) : await art(60, 52);
    assert.strictEqual((await fetch(`${srv.base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: data })).status, 204);
  }
  assert.strictEqual((await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } })).status, 200);
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const o = await post('/api/orders', { customer: CUSTOMER, designIds: [r.id], expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}

test.before(async () => {
  srv = await startServer({ requireApproval: false });
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  houseId = (await asOwner('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01012345678' })).id;
  const sup = (await asOwner('/api/admin/parties', 'POST', { name: 'شركة النيل للخامات' })).id;
  const item = await asOwner('/api/admin/warehouse/items', 'POST', { name: 'مج سيراميك أبيض', unit: 'piece', kind: 'blank', productId: 'mug', lowAt: 2, suppliers: [{ partyId: sup, price: 36 }] });
  mat = item.item.id;
  vid = item.item.lines.find((l) => l.colorId === 'white').id;
  await asOwner('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: mat, qty: 1 }] });
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines: item.item.lines.map((l) => ({ materialId: mat, variantId: l.id, counted: l.id === vid ? 5 : 0 })) });
  for (let i = 0; i < 3; i += 1) items.push((await mugOrder()).items[0].id);
  const r = await asOwner('/api/admin/staff', 'POST', { name: 'كريم عادل', username: 'karim', roles: ['operations'] });
  assert.strictEqual((await post('/api/admin/setup', { token: new URL(r.setupLink).searchParams.get('setup'), password: 'karim-long-password' })).status, 200);
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open({ who = 'owner', width = 1366, lang = 'ar' } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, deviceScaleFactor: 1, ...(phone ? { hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
  await page.goto(`${srv.base}/admin`);
  if (who !== 'owner') await page.fill('#username', who);
  await page.fill('#password', who === 'owner' ? 'secret' : `${who}-long-password`);
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  return { ctx, page };
}
/** A job's send panel in «الإنتاج», with Al Nour picked and the day agreed typed. */
async function sendPanel(page, itemId) {
  await goTab(page, 'queue');
  await page.waitForSelector(`[data-job-row="${itemId}"] [data-send-toggle]`);
  await page.click(`[data-job-row="${itemId}"] [data-send-toggle]`);
  await page.waitForSelector(`#na-panel [data-send-card="${houseId}"]`);
  await page.click(`#na-panel [data-send-card="${houseId}"]`);
  await page.waitForFunction((id) => document.querySelector(`#na-panel [data-send-house="${id}"]:checked`), itemId);
  await page.fill(`#na-panel [data-send-due="${itemId}"]`, today);
  await page.dispatchEvent(`#na-panel [data-send-due="${itemId}"]`, 'change');
}
const text = (page, sel) => page.textContent(sel).then((s) => s.replace(/[⁦-⁩]/g, '').replace(/\s+/g, ' '));
const shot = async (page, name, sel = '#na-panel [data-whs]') => { if (SHOTS) await page.locator(sel).first().screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const atHouse = async () => (await asOwner('/api/admin/warehouse/workshops')).places.reduce((n, p) => n + p.pieces, 0);

test('Management: the blanks go with the send, on one slip; typed, sent, printed; more than the shelf stops the send', async () => {
  const { ctx, page } = await open();
  await sendPanel(page, items[0]);
  const B = `#na-panel [data-whs="${items[0]}"]`;
  await page.waitForSelector(`${B} [data-whs-q]`);
  const block = await text(page, B);
  for (const re of [/الخامة اللي رايحة معاها/, /سلّم الخامة مع الإرسال، على إيصال واحد/, /بيسلّم/, /الإدارة/, /على الإيصال/, /مج سيراميك أبيض/, /على الرف ٥/, /إيصال تسليم واحد لـمطبعة النور: قطعة واحدة، من غير أسعار\./]) assert.match(block, re);
  assert.strictEqual(await page.locator(`${B} [data-whs-on]:checked`).count(), 1, 'ticked by itself');
  assert.strictEqual(await page.inputValue(`${B} [data-whs-q]`), '1');
  assert.strictEqual(await page.locator('#na-panel [data-wh-slip]').count(), 0, 'no second way beside «إرسال»');
  // Typed 2 (one spare): the total and the button say so.
  await page.fill(`${B} [data-whs-q]`, '٢');
  assert.strictEqual(await text(page, `${B} [data-whs-total]`), '٢');
  assert.match(await text(page, `#na-panel [data-send-go="${items[0]}"]`), /إرسال وتسليم الخامة \(قطعتين\)/);
  assert.match(await text(page, `${B} [data-whs-slip]`), /إيصال تسليم واحد لـمطبعة النور: قطعتين، من غير أسعار\./);
  await shot(page, 'send-block-ar-1366');
  // Sent: the slip made with it, printed from the panel.
  const popup = ctx.waitForEvent('page');
  await page.click(`#na-panel [data-send-go="${items[0]}"]`);
  (await popup).close().catch(() => {});
  await page.waitForSelector(`${B} [data-whs-print]`);
  assert.match(await text(page, B), /اتعمل إيصال التسليم WS-0001 مع الإرسال: قطعتين لـمطبعة النور\./);
  await shot(page, 'send-made-ar-1366');
  assert.strictEqual(await atHouse(), 2);
  await page.click(`${B} [data-whs-print]`);
  await page.waitForSelector('iframe.wh-print-frame', { state: 'attached' });
  const paper = await page.evaluate(() => document.querySelector('iframe.wh-print-frame').contentDocument.body.textContent.replace(/[⁦-⁩]/g, '').replace(/\s+/g, ' '));
  for (const re of [/إيصال تسليم خامات/, /WS-0001/, /مطبعة النور/, /المجموع\s*٢/, /توقيع المستلم من المطبعة\/الورشة/]) assert.match(paper, re);
  // The next job: more than the shelf (3 left) stops the send, in the warehouse's words, and nothing goes out.
  await page.click('#na-panel [data-panel-close]');
  await sendPanel(page, items[1]);
  const B2 = `#na-panel [data-whs="${items[1]}"]`;
  await page.waitForSelector(`${B2} [data-whs-q]`);
  await page.fill(`${B2} [data-whs-q]`, '4');
  await page.waitForFunction((sel) => /أكتر من الرف/.test(document.querySelector(sel).textContent), B2);
  const popup2 = ctx.waitForEvent('page').catch(() => null);
  await page.click(`#na-panel [data-send-go="${items[1]}"]`);
  await page.waitForFunction(() => /الرف عندنا عليه/.test((document.querySelector('#na-panel .send-msg') || {}).textContent || ''));
  const p2 = await Promise.race([popup2, new Promise((r) => setTimeout(() => r(null), 500))]);
  if (p2) await p2.close().catch(() => {});
  assert.strictEqual(await atHouse(), 2, 'nothing handed over');
  const sends = (await asOwner('/api/admin/queue')).waiting.find((i) => i.id === items[1]);
  assert.ok(sends && !(sends.sends || []).length, 'and nothing sent');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Operations (no tick) sees no block; English; a phone: nothing sideways', async () => {
  let { ctx, page } = await open({ who: 'karim' });
  await sendPanel(page, items[2]);
  await page.waitForTimeout(400);
  assert.strictEqual(await page.locator('#na-panel [data-whs]').count(), 0);
  assert.match(await text(page, `#na-panel [data-send-go="${items[2]}"]`), /^\s*إرسال\s*$/);
  await ctx.close();
  ({ ctx, page } = await open({ lang: 'en', width: 360 }));
  await sendPanel(page, items[2]);
  const B = `#na-panel [data-whs="${items[2]}"]`;
  await page.waitForSelector(`${B} [data-whs-q]`);
  const block = await text(page, B);
  for (const re of [/The blanks going with it/, /Hand the blanks over with the send, on one slip/, /On the slip/, /One hand-over slip to مطبعة النور: 1 piece, with no prices\./]) assert.match(block, re);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 1, `${wide}px sideways`);
  const tight = await page.$$eval(`${B} input, ${B} select`, (els) => els.filter((e) => e.offsetParent && e.type !== 'checkbox' && e.getBoundingClientRect().height < 39.5).length);
  assert.strictEqual(tight, 0, 'big enough to tap');
  await shot(page, 'send-block-en-360');
  // Unticked: nothing on a slip, the button its own words.
  await page.click(`${B} [data-whs-on]`);
  await page.waitForFunction((sel) => /storekeeper hands them over/.test(document.querySelector(sel).textContent), B);
  assert.match(await text(page, `#na-panel [data-send-go="${items[2]}"]`), /^\s*Send\s*$/);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
