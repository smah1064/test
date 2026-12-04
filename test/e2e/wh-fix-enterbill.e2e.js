'use strict';

// «المخزن» #219 (QA, low): «سجّل الفاتورة» on a receipt note waiting for its bill («استلام» → «وصلت ومستنية فاتورة»)
// only opened the suppliers' list: no bill form, the supplier not chosen, the lines to type again. Now it opens
// Finance's «فاتورة شراء جديدة» with the note's supplier chosen and its stock items on the lines (the pieces with no
// bill yet, at the receipt price, one line per item and price), and the bill saved is matched to the note (receiptId),
// so the note leaves «وصلت ومستنية فاتورة». (public/js/admin-warehouse-in.js and public/js/admin-finance.js
// billForNote, wiring.) Arabic on a phone and English on a computer; no page errors. Screenshots: WH_SHOTS=<dir>.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.WH_SHOTS || '';
let srv;
let browser;
let token;
const B = {};
const call = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) }));
const asOwner = async (url, method = 'GET', body) => { const r = await call(url, method, body); assert.ok(r.status < 300, `${method} ${url}: ${r.status} ${JSON.stringify(r.json)}`); return r.json; };
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

test.before(async () => {
  srv = await startServer({ requireApproval: false });
  token = (await (await fetch(`${srv.base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'secret' }) })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  await asOwner('/api/admin/books/opening', 'PUT', { startDate: `${today().slice(0, 8)}01`, places: { cash: 10000 }, capital: { ezzat: 5000, sherif: 5000 } });
  B.sup = (await asOwner('/api/admin/parties', 'POST', { name: 'أمل للملابس', phone: '01012345678', termsDays: 30 })).id;
  B.other = (await asOwner('/api/admin/parties', 'POST', { name: 'مصنع النور', termsDays: 30 })).id;
  const tee = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'تيشيرت قطن سادة', unit: 'piece', kind: 'blank', productId: 'tshirt', suppliers: [{ partyId: B.sup, price: 95 }] })).item;
  const mug = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'مج سيراميك', unit: 'piece', kind: 'blank', productId: 'mug', suppliers: [{ partyId: B.sup, price: 36 }] })).item;
  const lines = [];
  for (const it of [tee, mug]) for (const l of it.lines) lines.push({ materialId: it.id, variantId: l.id, counted: 0, unitCost: it.id === tee.id ? 95 : 36 });
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines });
  Object.assign(B, { tee: tee.id, mug: mug.id });
  // Goods before their bill: 12 T-shirts in three sizes × colours and 6 mugs, one note each time.
  const note = async () => (await asOwner('/api/admin/warehouse/receipts', 'POST', { partyId: B.sup, lines: [
    { materialId: tee.id, variantId: tee.lines[0].id, qty: 5 }, { materialId: tee.id, variantId: tee.lines[1].id, qty: 4 }, { materialId: tee.id, variantId: tee.lines[2].id, qty: 3 },
    { materialId: mug.id, variantId: mug.lines[0].id, qty: 6 },
  ] })).note;
  B.n1 = await note();
  B.n2 = await note();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open({ width = 1366, lang = 'ar' } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, deviceScaleFactor: 1, ...(phone ? { hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'warehouse');
  await page.click('#wh-root [data-wh-view="in"]');
  await page.waitForSelector('#wh-root .in-waiting');
  return { ctx, page };
}
/** The bill form as it stands: the supplier chosen and each line's item, quantity and price. */
const form = (page) => page.evaluate(() => {
  const f = document.querySelector('[data-fin-bill]');
  if (!f || !f.offsetParent) return null;
  return {
    party: f.querySelector('[data-b="partyId"]').value,
    lines: [...f.querySelectorAll('tr[data-line]')].map((tr) => ({ mat: (tr.querySelector('[data-l="materialId"]') || {}).value || '', qty: tr.querySelector('[data-l="qty"]').value, price: tr.querySelector('[data-l="price"]').value })),
  };
});

test('#219: «سجّل الفاتورة» opens the purchase bill with the note\'s supplier and items; saved, it is matched to the note (Arabic, phone)', async () => {
  const { ctx, page } = await open({ width: 360 });
  const btn = page.locator(`#wh-root [data-in-enterbill="${B.n1.id}"]`);
  await btn.scrollIntoViewIfNeeded();
  assert.strictEqual((await btn.textContent()).trim(), 'سجّل الفاتورة');
  await btn.click();
  await page.waitForSelector('#tab-parties:not([hidden]) [data-fin-bill]');
  const f = await form(page);
  assert.deepStrictEqual(f, { party: B.sup, lines: [{ mat: B.tee, qty: '12', price: '95' }, { mat: B.mug, qty: '6', price: '36' }] }, 'the supplier chosen; one line per item, at the receipt price');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'wh-fix-enterbill-ar-360.png'), fullPage: false });
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 1, `${wide}px sideways`);
  await page.fill('[data-fin-bill] [data-b="no"]', 'F-0777');
  await page.click('[data-fin-bill] [data-fin-save]');
  await page.waitForFunction(() => !document.querySelector('[data-fin-bill]') || !document.querySelector('[data-fin-bill]').offsetParent, null, { timeout: 15000 });
  // The note left «وصلت ومستنية فاتورة»; the bill holds it.
  const r = await asOwner('/api/admin/warehouse/receipts');
  assert.deepStrictEqual(r.waitingBill.map((n) => n.id), [B.n2.id]);
  const acct = await asOwner(`/api/admin/parties/${B.sup}`);
  const bill = (acct.bills || []).find((b) => b.no === 'F-0777');
  assert.ok(bill, 'the bill saved');
  assert.deepStrictEqual(bill.matched, [{ materialId: B.tee, qty: 12 }, { materialId: B.mug, qty: 6 }], 'matched to the note\'s pieces');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('#219: English on a computer; another supplier chosen on the form: the bill is saved without the note', async () => {
  const { ctx, page } = await open({ lang: 'en' });
  await page.click(`#wh-root [data-in-enterbill="${B.n2.id}"]`);
  await page.waitForSelector('#tab-parties:not([hidden]) [data-fin-bill]');
  assert.deepStrictEqual((await form(page)).party, B.sup);
  // Finance picks another supplier: the note is not theirs, so it stays waiting (the server would refuse it anyway).
  await page.selectOption('[data-fin-bill] [data-b="partyId"]', B.other);
  // (Finance's form: the prices that followed the first supplier's list are cleared for the other one: typed here.)
  await page.fill('[data-fin-bill] [data-l="price"][data-i="0"]', '90');
  await page.fill('[data-fin-bill] [data-l="price"][data-i="1"]', '30');
  await page.fill('[data-fin-bill] [data-b="no"]', 'N-0001');
  await page.click('[data-fin-bill] [data-fin-save]');
  await page.waitForFunction(() => !document.querySelector('[data-fin-bill]') || !document.querySelector('[data-fin-bill]').offsetParent, null, { timeout: 15000 });
  assert.deepStrictEqual((await asOwner('/api/admin/warehouse/receipts')).waitingBill.map((n) => n.id), [B.n2.id]);
  const bill = ((await asOwner(`/api/admin/parties/${B.other}`)).bills || []).find((b) => b.no === 'N-0001');
  assert.ok(bill && !bill.receiptId);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
