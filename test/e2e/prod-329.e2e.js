'use strict';

// #329 (Management's yes, 5 Dec 2026) and QA #326 on «الإنتاج», in the browser:
// R1 the orders nobody paid and the transfers to check: two tiles, two groups, each number matching its group, each
//    tile filtering to its own group, no pill «تحويل للمراجعة» on the second group's rows;
// #286 S1 (replaces R3a): pieces of two orders ticked go together, the panel grouped by order;
// R3b several pieces to a place that prefers e-mail: e-mail greyed with «(واحدة واحدة بس)», WhatsApp chosen;
// #326 the gather card lists each size line with its count.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
let srv;
let browser;
let token;
let houseId;
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
async function design(body, printWH) {
  const r = await (await post('/api/designs', body)).json();
  for (const name of r.files) {
    const data = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.endsWith('-print.png') ? await art(...printWH) : await art(60, 52);
    assert.strictEqual((await fetch(`${srv.base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: data })).status, 204);
  }
  assert.strictEqual((await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } })).status, 200);
  return r.id;
}
const mug = (text) => design({ productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text }] } } } }, [2590, 1049]);
async function order(ids, extra = {}) {
  const q = await (await post('/api/cart/quote', { designIds: ids })).json();
  const o = await post('/api/orders', { customer: CUSTOMER, designIds: ids, expectedTotal: q.total, ...extra });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}

test.before(async () => {
  srv = await startServer({ requireApproval: false });
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  houseId = (await asOwner('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01012345678', email: 'nour@example.com', prefer: 'email' })).id;
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open({ width = 1366, lang = 'ar' } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, deviceScaleFactor: 1, ...(phone ? { hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } window.open = () => null; }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'queue');
  return { ctx, page };
}
const text = (page, sel) => page.textContent(sel).then((s) => s.replace(/[⁦-⁩]/g, '').replace(/\s+/g, ' ').trim());
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('#286 S1 (replaces R3a) and R3b: two orders ticked go together in one panel grouped by order; several pieces go by WhatsApp', async () => {
  for (const [lang, width] of [['ar', 1366], ['en', 360]]) {
    const a = await order([await mug(`A1${lang}`), await mug(`A2${lang}`)]);
    const b = await order([await mug(`B1${lang}`)]);
    const { ctx, page } = await open({ lang, width });
    try {
      await page.waitForSelector(`[data-pick="${a.items[0].id}"]`);
      // Ticked from the later order first: the panel still lists the lower number first.
      await page.check(`[data-pick="${b.items[0].id}"]`);
      await page.check(`[data-pick="${a.items[0].id}"]`);
      await page.check(`[data-pick="${a.items[1].id}"]`);
      assert.strictEqual(await page.locator('#pick-why').count(), 0, 'no held button any more');
      assert.strictEqual(await page.getAttribute('[data-pick-send]', 'aria-disabled'), null);
      await page.click('[data-pick-send]');
      await page.waitForSelector(`#na-panel [data-send-card="${houseId}"]`);
      const sub = await text(page, '#na-panel .na-job-sub');
      assert.match(sub, lang === 'ar' ? new RegExp(`طلبين: ${a.number}، ${b.number}`) : new RegExp(`2 orders: ${a.number} · ${b.number}`));
      const heads = await page.$$eval('#na-panel [data-pick-order] h4', (hs) => hs.map((h) => h.textContent.replace(/[⁦-⁩]/g, '').replace(/\s+/g, ' ').trim()));
      assert.strictEqual(heads.length, 2, 'one group per order');
      assert.match(heads[0], lang === 'ar' ? new RegExp(`^${a.number}، شغلانتين`) : new RegExp(`^${a.number} · 2 jobs`));
      assert.match(heads[1], lang === 'ar' ? new RegExp(`^${b.number}، شغلانة واحدة`) : new RegExp(`^${b.number} · 1 job`));
      assert.doesNotMatch(heads.join(' '), /[٠-٩]\s*·|·\s*[٠-٩]/);
      assert.strictEqual(await page.locator('#na-panel .q-pick-row .na-sku').count(), 0, 'no order number on the rows');
      const fh = await page.$$eval('#na-panel .q-pick-files .q-pick-fh', (ps) => ps.map((p) => p.textContent.trim()));
      assert.ok(fh[0].startsWith(a.number) && fh[2].startsWith(b.number), 'file groups start with the order number, ascending');
      // R3b: several pieces to a place that prefers e-mail go by WhatsApp.
      await page.click(`#na-panel [data-send-card="${houseId}"]`);
      await page.waitForSelector('#na-panel [data-pick-email-one]');
      assert.strictEqual(await page.isDisabled('#na-panel input[data-pick-channel][value="email"]'), true);
      assert.strictEqual(await page.isChecked('#na-panel input[data-pick-channel][value="whatsapp"]'), true);
      assert.match(await text(page, '#na-panel [data-pick-wa-only]'), lang === 'ar' ? /الشغلانات مع بعض بتتبعت على الواتساب دلوقتي/ : /Several jobs go by WhatsApp for now/);
      const day = new Date(Date.now() + 2 * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
      await page.fill('#na-panel [data-pick-due]', day);
      await page.dispatchEvent('#na-panel [data-pick-due]', 'change');
      await page.waitForSelector('#na-panel [data-pick-go]:not([disabled])');
      assert.ok((await sideways(page)) <= 1, 'nothing sideways');
      await page.click('#na-panel [data-pick-go]');
      await page.waitForSelector('#na-panel [data-pick-done-orders]');
      assert.match(await text(page, '#na-panel [data-pick-done-orders]'), lang === 'ar' ? new RegExp(`من طلبين: ${a.number}، ${b.number}`) : new RegExp(`From 2 orders: ${a.number} · ${b.number}`));
      const sent = srv.store.db.orders.filter((o) => [a.id, b.id].includes(o.id)).flatMap((o) => o.items);
      assert.ok(sent.every((i) => i.house && i.house.houseId === houseId), 'all three at the printer');
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  }
});

test('R1: the orders nobody paid and the transfers to check, two tiles and two groups', async () => {
  const unpaid = await order([await mug('U1')], { payWith: 'transfer' });
  const sent = await order([await mug('C1')], { payWith: 'transfer' });
  // The customer sent a transfer: «بنراجع التحويل».
  const o = srv.store.getOrder(sent.id);
  o.payment.status = 'checking';
  srv.store.save();
  for (const [lang, width] of [['ar', 1366], ['en', 360]]) {
    const { ctx, page } = await open({ lang, width });
    try {
      await page.waitForSelector('#awaiting-check:not([hidden])');
      assert.match(await text(page, '#awaiting-pay-list'), new RegExp(unpaid.number));
      assert.doesNotMatch(await text(page, '#awaiting-pay-list'), new RegExp(sent.number));
      assert.match(await text(page, '#awaiting-check-list'), new RegExp(sent.number));
      assert.strictEqual(await page.locator('#awaiting-check-list .pill.pay-check').count(), 0, 'no pill on its rows');
      assert.match(await text(page, '#awaiting-check'), lang === 'ar' ? /تحويلات للمراجعة/ : /Transfers to check/);
      assert.strictEqual(await text(page, '.stat-pay b'), lang === 'ar' ? '١' : '1');
      assert.strictEqual(await text(page, '.stat-check b'), lang === 'ar' ? '١' : '1');
      await page.click('.stat-check');
      await page.waitForSelector('#awaiting-pay', { state: 'hidden' });
      assert.strictEqual(await page.isVisible('#awaiting-check'), true);
      assert.match(await text(page, '#q-showing'), lang === 'ar' ? /التحويلات اللي للمراجعة بس/ : /transfers to check only/);
      await page.click('.stat-pay');
      await page.waitForSelector('#awaiting-check', { state: 'hidden' });
      assert.strictEqual(await page.isVisible('#awaiting-pay'), true);
      assert.strictEqual(await page.locator('[id="awaiting-pay"]').count(), 1, 'one id per element');
      assert.ok((await sideways(page)) <= 1);
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  }
});

test('#326: the gather card and the packing list show each size line with its count', async () => {
  const id = await design({ productId: 'tshirt', color: 'black', size: 'M', quantities: [{ color: 'black', size: 'M', qty: 2 }, { color: 'black', size: 'L', qty: 3 }], sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } }, [3600, 4800]);
  const o = await order([id]);
  const it = o.items[0].id;
  const day = new Date(Date.now() + 3 * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
  await asOwner(`/api/admin/items/${it}/send`, 'POST', { houseId, channel: 'whatsapp', formats: ['pdf'], due: day });
  await asOwner(`/api/admin/items/${it}/house-back`, 'POST', {});
  await asOwner(`/api/admin/items/${it}`, 'PATCH', { status: 'printed' });
  const { ctx, page } = await open({ lang: 'ar', width: 1366 });
  try {
    const card = `[data-gather="${o.id}"]`;
    await page.waitForSelector(`${card} [data-pack-count]`);
    const t = await text(page, `${card} [data-pack-count]`);
    assert.match(t, /M×٢/);
    assert.match(t, /L×٣/);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('#326 (UI/UX review 5 Dec): two copies from the cart (one quantities line) show the count in a chip of its own, never «M×٢» glued to a long label', async () => {
  const id = await design({ productId: 'tshirt', color: 'black', size: 'M', quantities: [{ color: 'black', size: 'M', qty: 2 }], sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } }, [3600, 4800]);
  const o = await order([id]);
  const it = o.items[0].id;
  const day = new Date(Date.now() + 3 * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
  await asOwner(`/api/admin/items/${it}/send`, 'POST', { houseId, channel: 'whatsapp', formats: ['pdf'], due: day });
  await asOwner(`/api/admin/items/${it}/house-back`, 'POST', {});
  await asOwner(`/api/admin/items/${it}`, 'PATCH', { status: 'printed' });
  for (const [lang, width] of [['ar', 360], ['en', 1366]]) {
    const { ctx, page } = await open({ lang, width });
    try {
      const card = `[data-gather="${o.id}"]`;
      await page.waitForSelector(`${card} [data-pack-copies]`);
      assert.strictEqual(await text(page, `${card} [data-pack-copies]`), lang === 'ar' ? '×٢' : '×2');
      const label = await text(page, `${card} [data-pack-count] .qty-grp`);
      assert.match(label, /M/);
      assert.doesNotMatch(label, /×/, 'the count is not glued to the size');
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  }
});
