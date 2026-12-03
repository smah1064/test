'use strict';

// «المخزن» #218's follow-up on «الاستلام» (QA #218: quantities of different units were added into one number). The
// receive form's total under the lines and its «1» step added T-shirts and metres of vinyl together («١٥٫٥ قطعة»).
// Now the total is per unit, pieces first («١٢ قطعة، ٣٫٥ متر · سطرين» / "12 pieces, 3.5 metre · 2 lines"), and the
// step says the number only when every line is in pieces. Pieces alone stay as before. Arabic on a phone, English on
// a computer; nothing sideways; no page errors. (public/js/admin-warehouse-in.js unitTotals / totalSaid.) #216 on the same
// form: the number keypad for pieces (whole numbers only), the decimal one for metres.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, goTab } = require('./helpers');

let srv;
let browser;
let token;
const M = {};
const call = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) }));
const asOwner = async (url, method = 'GET', body) => { const r = await call(url, method, body); assert.ok(r.status < 300, `${method} ${url}: ${r.status} ${JSON.stringify(r.json)}`); return r.json; };

test.before(async () => {
  srv = await startServer({ requireApproval: false });
  token = (await (await fetch(`${srv.base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'secret' }) })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  M.sup = (await asOwner('/api/admin/parties', 'POST', { name: 'مخازن الفنون', phone: '01012345678' })).id;
  const item = async (b) => (await asOwner('/api/admin/warehouse/items', 'POST', { suppliers: [{ partyId: M.sup, price: 10 }], ...b })).item;
  M.box = await item({ name: 'كرتونة صغيرة', unit: 'piece', kind: 'packaging' });
  M.vinyl = await item({ name: 'فينيل حراري أبيض', unit: 'meter', kind: 'supply' });
  const lines = [];
  for (const it of [M.box, M.vinyl]) for (const l of it.lines) lines.push({ materialId: it.id, variantId: l.id, counted: 0, unitCost: 10 });
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines });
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
  await page.waitForSelector('#wh-root [data-in-party]');
  await page.selectOption('#wh-root [data-in-party]', M.sup);
  return { ctx, page };
}
async function add(page, name, q) {
  await page.fill('#wh-root [data-in-find]', name);
  await page.waitForSelector('#wh-root [data-in-pick]');
  await page.click('#wh-root [data-in-pick]');
  const it = name === M.box.name ? M.box : M.vinyl;
  await page.locator(`#wh-root [data-in-q="${it.id}"]`).first().fill(q);
}
const text = (page, sel) => page.$eval(sel, (e) => e.textContent.replace(/\s+/g, ' ').trim());

test('#218 on «الاستلام» (Arabic, phone): pieces and metres are never one number; the step leaves the number out', async () => {
  const { ctx, page } = await open({ width: 360 });
  await add(page, M.box.name, '١٢');
  assert.strictEqual(await text(page, '#wh-root [data-in-total]'), '١٢ قطعة، سطر واحد', 'pieces alone: as before');
  assert.match(await text(page, '#wh-root [data-in-step1]'), /^الـ ١٢ قطعة بتدخل الرف/);
  await add(page, M.vinyl.name, '٣٫٥');
  // Before: «١٥٫٥ قطعة، سطرين».
  assert.strictEqual(await text(page, '#wh-root [data-in-total]'), '١٢ قطعة، ٣٫٥ متر، سطرين');
  assert.match(await text(page, '#wh-root [data-in-step1]'), /^اللي هتعده بيدخل الرف/);
  // #216: pieces take whole numbers: the number keypad for them, the decimal one for metres.
  assert.strictEqual(await page.getAttribute(`#wh-root [data-in-q="${M.box.id}"]`, 'inputmode'), 'numeric');
  assert.strictEqual(await page.getAttribute(`#wh-root [data-in-q="${M.vinyl.id}"]`, 'inputmode'), 'decimal');
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 1, `${wide}px sideways`);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('#218 on «الاستلام» (English, computer): "12 pieces, 3.5 metre · 2 lines"; metres alone have no pieces', async () => {
  const { ctx, page } = await open({ lang: 'en' });
  await add(page, M.vinyl.name, '3.5');
  assert.strictEqual(await text(page, '#wh-root [data-in-total]'), '3.5 metre · 1 line');
  await add(page, M.box.name, '1');
  assert.strictEqual(await text(page, '#wh-root [data-in-total]'), '1 piece, 3.5 metre · 2 lines');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
