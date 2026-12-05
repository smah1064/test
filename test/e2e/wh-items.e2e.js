'use strict';

// «المخزن» → «الأصناف» in the browser against a real server (public/js/admin-warehouse-items.js; picture wh-2): the
// list (search, the kinds' chips, each item's shelf / reserved / available, the low ones marked), a new item added with
// its supplier's price and an error shown (no name; a name already there), one item's page (the size × colour grid, a
// cell tapped, «طريقة التوفير» changed for a whole size, «حركاته»), the item changed, its labels and all its moves one
// click away; the storekeeper (the «المخزن» role) sees the numbers but can't add, change or set the supply mode; a phone
// never goes sideways; both languages; no page errors. Screenshots (ar 1366, en 1366, ar 360) go to $WH_SHOTS if set.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { wholePage } = require('./wh-shot'); // (the docs' pictures)

const SHOTS = process.env.WH_SHOTS || '';
let srv;
let browser;
let token;
let tee;
let sup;
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
async function addMember(username, roles) {
  const r = await asOwner('/api/admin/staff', 'POST', { name: username, username, roles });
  await post('/api/admin/setup', { token: new URL(r.setupLink).searchParams.get('setup'), password: `${username}-long-password` });
}
// The picture's T-shirt: [shelf] per size, S to 2XL, for white, black and navy; none of the rest (a first count is full).
const COUNTED = { white: [12, 30, 28, 15, 6], black: [10, 26, 4, 12, 0], navy: [8, 14, 12, 9, 3] };
const SIZES = ['S', 'M', 'L', 'XL', '2XL'];

test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  await addMember('mahmoud', ['warehouse']);
  sup = (await asOwner('/api/admin/parties', 'POST', { name: 'Nile Supplies Co.' })).id;
  tee = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'تيشيرت قطن سادة (كلاسيك)', unit: 'piece', kind: 'blank', productId: 'tshirt', lowAt: 5, suppliers: [{ partyId: sup, price: 95 }] })).item;
  const bag = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'كيس هدايا كرافت', unit: 'piece', kind: 'packaging', lowAt: 50 })).item;
  await asOwner('/api/admin/warehouse/items', 'POST', { name: 'خامة قديمة', unit: 'kg', kind: 'supply', archived: true });
  const lines = [];
  for (const l of tee.lines) lines.push({ materialId: tee.id, variantId: l.id, counted: (COUNTED[l.colorId] || [])[SIZES.indexOf(l.sizeId)] || 0, unitCost: 95 });
  lines.push({ materialId: bag.id, variantId: '', counted: 180, unitCost: 3 });
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines });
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
async function items(page) {
  await goTab(page, 'warehouse');
  await page.waitForSelector('#wh-root .wnums');
  await page.click('#wh-root [data-wh-view="items"]');
  await page.waitForSelector('#wh-root [data-wh-items-list]');
}
async function itemPage(page, id) {
  await page.click(`#wh-root [data-wh-items-list] [data-wh-item="${id}"]`);
  await page.waitForSelector('#wh-root [data-wh-item-page] table.vg, #wh-root [data-wh-item-page] [data-wh-modes]');
}
const shot = async (page, name) => { if (SHOTS) await wholePage(page, path.join(SHOTS, name)); };
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const rowText = (page, id) => page.textContent(`#wh-root [data-wh-items-list] [data-wh-item="${id}"]`);

test('Management: the list with its numbers and chips; a new printing supply with its supplier\'s price, its errors shown first', async () => {
  const { ctx, page } = await open();
  await items(page);
  // The T-shirt: 189 on the shelf, all available; marked as running low (black L, 2XL and the colours with none).
  const row = await rowText(page, tee.id);
  assert.match(row, /١٨٩/);
  assert.match(row, /قرب/);
  assert.match(await page.textContent('#wh-root [data-wh-items-list]'), /كيس هدايا كرافت/);
  assert.doesNotMatch(await page.textContent('#wh-root [data-wh-items-list]'), /خامة قديمة/, 'archived: behind its own chip');
  assert.doesNotMatch(await page.textContent('#wh-root'), /[٠-٩] ·|· [٠-٩]/);
  await shot(page, 'items-list-ar-1366.png');
  // The chips and the search.
  await page.click('#wh-root [data-wh-chip="archived"]');
  assert.match(await page.textContent('#wh-root [data-wh-items-list]'), /خامة قديمة/);
  await page.click('#wh-root [data-wh-chip="all"]');
  await page.fill('#wh-root [data-wh-items-q]', 'كيس');
  await page.waitForFunction(() => !/تيشيرت/.test(document.querySelector('#wh-root [data-wh-items-list]').textContent));
  assert.match(await page.textContent('#wh-root [data-wh-items-list]'), /كيس هدايا/);
  await page.fill('#wh-root [data-wh-items-q]', '');
  await page.waitForFunction(() => /تيشيرت/.test(document.querySelector('#wh-root [data-wh-items-list]').textContent));

  // A new item: sent with no name, the error shows and nothing is sent.
  await page.click('#wh-root [data-wh-items-new]');
  await page.waitForSelector('#wh-item-form #wh-f-name');
  await shot(page, 'items-new-ar-1366.png');
  await page.click('#wh-item-form button[type=submit]');
  await page.waitForSelector('#wh-item-form .wh-f-err');
  assert.match(await page.textContent('#wh-item-form .wh-f-err'), /اسم/);
  // A printing supply: no product to link; a roll; warn at 4; its supplier's price.
  await page.click('#wh-item-form label.wchip:has(input[name="kind"][value="supply"])');
  await page.waitForSelector('#wh-item-form input[name="kind"][value="supply"]:checked');
  assert.strictEqual(await page.locator('#wh-item-form #wh-f-product').count(), 0, 'a printing supply is never linked to a product');
  await page.fill('#wh-f-name', 'فيلم DTF');
  assert.strictEqual(await page.locator('#wh-item-form .wh-f-err').count(), 0, 'the error goes once the name is typed');
  await page.selectOption('#wh-f-unit', 'roll');
  await page.fill('#wh-f-low', '٤');
  await page.click('#wh-item-form [data-wh-sup-add]');
  await page.selectOption('#wh-item-form [name="supParty-0"]', sup);
  await page.fill('#wh-item-form [name="supPrice-0"]', '950');
  await page.fill('#wh-f-note', 'بيتصرف بالمتر');
  // (The docs' picture: the form filled in, before the wrong code below.)
  await page.fill('#wh-f-code', 's-dtf-60');
  await page.fill('#wh-f-loc', 'A1');
  await shot(page, 'items-new-filled-ar-1366.png');
  // Its own code (W-68), typed wrong first: the error shows and nothing is sent; then right, with where it sits.
  await page.fill('#wh-f-code', 's dtf');
  await page.click('#wh-item-form button[type=submit]');
  await page.waitForFunction(() => /كود الصنف/.test((document.querySelector('#wh-item-form .wh-f-err') || {}).textContent || ''));
  assert.strictEqual(await page.inputValue('#wh-f-name'), 'فيلم DTF', 'what was typed is kept');
  await page.fill('#wh-f-code', 's-dtf-60');
  await page.fill('#wh-f-loc', 'A1');
  await page.click('#wh-item-form button[type=submit]');
  await page.waitForSelector('#wh-root [data-wh-item-page]');
  const head = (await page.textContent('#wh-root [data-wh-item-page] h2')).replace(/[\u2066-\u2069]/g, ''); // (#233: the shelf isolated)
  assert.match(head, /فيلم DTF/);
  assert.match(head, /S-DTF-60/);
  assert.match(head, /رف A1/);
  const all = (await asOwner('/api/admin/warehouse')).items;
  const film = all.find((m) => m.name === 'فيلم DTF');
  assert.deepStrictEqual([film.kind, film.unit, film.lowAt, film.suppliers[0].price, film.note, film.productId || '', film.code, film.location], ['supply', 'roll', 4, 950, 'بيتصرف بالمتر', '', 'S-DTF-60', 'A1']);
  // Not counted yet: the first count is one click away.
  assert.match(await page.textContent('#wh-root [data-wh-item-page]'), /متجرد|جرد/);

  // The list shows its code and place, and finds it by its code.
  await page.click('#wh-root [data-wh-items-back]');
  await page.waitForSelector('#wh-root [data-wh-items-list]');
  assert.match(await rowText(page, film.id), /S-DTF-60.*رف \u2066A1\u2069/s); // (#233: the shelf kept left to right)
  await page.fill('#wh-root [data-wh-items-q]', 'dtf-60');
  await page.waitForFunction(() => document.querySelectorAll('#wh-root [data-wh-items-list] [data-wh-item]').length === 1);
  await page.fill('#wh-root [data-wh-items-q]', '');
  // The same name again, then a code another item has: the server's answer shows in the form each time.
  await page.click('#wh-root [data-wh-items-new]');
  await page.fill('#wh-f-name', 'فيلم DTF');
  await page.click('#wh-item-form label.wchip:has(input[name="kind"][value="supply"])');
  await page.click('#wh-item-form button[type=submit]');
  await page.waitForSelector('#wh-item-form .wh-f-err');
  assert.ok((await page.textContent('#wh-item-form .wh-f-err')).trim().length > 3);
  await page.fill('#wh-f-name', 'فيلم DTF رول ٣٠ سم');
  await page.fill('#wh-f-code', 'S-DTF-60');
  await page.click('#wh-item-form button[type=submit]');
  await page.waitForFunction(() => /فيه صنف تاني بالكود ده/.test((document.querySelector('#wh-item-form .wh-f-err') || {}).textContent || ''));
  await page.click('#wh-item-form [data-wh-form-cancel]');
  await page.waitForSelector('#wh-root [data-wh-items-list]');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Management: one item\'s page, a cell tapped, a whole size bought per order, the item changed, its labels and its moves', async () => {
  const { ctx, page } = await open();
  await items(page);
  await itemPage(page, tee.id);
  const pg = '#wh-root [data-wh-item-page]';
  const text = await page.textContent(pg);
  assert.match(text, /تيشيرت كلاسيك/, 'linked to its product');
  assert.match(text, /١٨٩/);
  assert.match(await page.textContent('#wh-root [data-wh-moves]'), /CNT-0001/, 'its moves: the first count');
  // The grid: 7 colours × 6 sizes; black L shows 4 available.
  assert.strictEqual(await page.locator(`${pg} table.vg [data-wh-cell]`).count(), 42);
  assert.match(await page.textContent(`${pg} table.vg [data-wh-cell="black|L"]`), /٤/);
  assert.match(await page.getAttribute(`${pg} table.vg [data-wh-cell="black|L"]`, 'class'), /low/);
  await page.click(`${pg} table.vg [data-wh-cell="black|L"]`);
  await page.waitForSelector(`${pg} table.vg td.sel[data-wh-cell="black|L"]`);
  await shot(page, 'items-item-ar-1366.png');

  // «طريقة التوفير»: 3XL in every colour, bought per order.
  await page.click('#wh-root [data-wh-modes] [data-wh-items-modes]');
  await page.waitForSelector('#wh-root [data-wh-modes-edit]');
  await page.click('#wh-root [data-wh-modes-edit] [data-wh-mode-brush="perOrder"]');
  await page.click('#wh-root [data-wh-modes-edit] [data-wh-mode-col="3XL"]');
  assert.match(await page.getAttribute('#wh-root [data-wh-modes-edit] [data-wh-mode-cell="red|3XL"]', 'class'), /po/);
  await shot(page, 'items-modes-ar-1366.png');
  await page.click('#wh-root [data-wh-modes-edit] [data-wh-mode-save]');
  await page.waitForSelector('#wh-root [data-wh-modes-edit]', { state: 'detached' });
  await page.waitForSelector('#wh-root [data-wh-modes]');
  const after = (await asOwner(`/api/admin/warehouse/items/${tee.id}`)).item;
  assert.deepStrictEqual(after.lines.filter((l) => l.mode === 'perOrder').map((l) => l.id).sort(), ['black|3XL', 'forest|3XL', 'heather|3XL', 'navy|3XL', 'red|3XL', 'sand|3XL', 'white|3XL']);
  assert.match(await page.textContent('#wh-root [data-wh-modes]'), /3XL كل الألوان/);
  assert.match(await page.textContent(`${pg} table.vg [data-wh-cell="white|3XL"]`), /مع الطلب/);

  // Changed: warn at 8 now.
  await page.click(`${pg} [data-wh-items-edit]`);
  await page.waitForSelector('#wh-item-form #wh-f-low');
  assert.strictEqual(await page.inputValue('#wh-f-name'), 'تيشيرت قطن سادة (كلاسيك)');
  assert.strictEqual(await page.inputValue('#wh-item-form [name="supPrice-0"]'), '95');
  await page.fill('#wh-f-low', '8');
  await page.fill('#wh-f-loc', 'C3');
  await page.click('#wh-item-form button[type=submit]');
  await page.waitForSelector(`${pg} table.vg`);
  assert.match(await page.textContent(`${pg} h2`), /٨/);
  const again = (await asOwner(`/api/admin/warehouse/items/${tee.id}`)).item;
  assert.strictEqual(again.lowAt, 8);
  assert.strictEqual(again.location, 'C3');
  assert.match(await page.textContent(`${pg} h2`), /رف \u2066C3\u2069/); // (#233: the shelf typed, kept left to right)
  assert.strictEqual(again.lines.find((l) => l.id === 'red|3XL').mode, 'perOrder', 'the supply modes kept');
  assert.strictEqual(again.suppliers[0].price, 95, 'the price kept');

  // Its labels: «ملصقات QR» with its sizes picked; all its moves: «التقارير» on this item.
  await page.click(`${pg} [data-wh-items-labels]`);
  await page.waitForSelector('#wh-root [data-wh-part="qr"]');
  const pick = await page.evaluate((id) => window.AdminWarehouse.kit().state('qr').pick[id], tee.id);
  assert.ok(pick && Object.keys(pick).length >= 30, 'its lines picked');
  await page.click('#wh-root [data-wh-view="items"]');
  await page.waitForSelector(`${pg} table.vg`);
  await page.click('#wh-root [data-wh-moves] [data-wh-items-allmoves]');
  await page.waitForSelector('#wh-root [data-wh-part="rep"]');
  assert.deepStrictEqual(await page.evaluate(() => { const s = window.AdminWarehouse.kit().state('rep'); return [s.r, s.mid]; }), ['moves', tee.id]);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('English: the list and the item\'s page', async () => {
  const { ctx, page } = await open({ lang: 'en' });
  await items(page);
  assert.match(await page.textContent('#wh-root'), /New item/);
  assert.match(await rowText(page, tee.id), /189/);
  await shot(page, 'items-list-en-1366.png');
  await itemPage(page, tee.id);
  const text = await page.textContent('#wh-root [data-wh-part="items"]');
  assert.match(text, /Classic T-Shirt/);
  assert.match(text, /3XL in every colour/);
  assert.doesNotMatch(text, /[«»]/);
  await shot(page, 'items-item-en-1366.png');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the storekeeper: the numbers, opened from the home\'s low list; no new item, no changes, no supply mode, no money', async () => {
  const { ctx, page } = await open({ who: 'mahmoud' });
  await goTab(page, 'warehouse');
  await page.waitForSelector('#wh-root .wnums');
  await page.click(`#wh-root [data-wh-item="${tee.id}"]`);
  await page.waitForSelector('#wh-root [data-wh-item-page] table.vg');
  const pg = '#wh-root [data-wh-item-page]';
  assert.match(await page.textContent(`${pg} table.vg [data-wh-cell="black|L"]`), /٤/);
  for (const sel of ['[data-wh-items-edit]', '[data-wh-items-modes]']) assert.strictEqual(await page.locator(`#wh-root ${sel}`).count(), 0, sel);
  assert.doesNotMatch(await page.textContent('#wh-root'), /ج\.م/);
  await page.click('#wh-root [data-wh-items-back]');
  await page.waitForSelector('#wh-root [data-wh-items-list]');
  assert.strictEqual(await page.locator('#wh-root [data-wh-items-new]').count(), 0);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('on a phone: the list, the item\'s page and the form never go sideways', async () => {
  const { ctx, page } = await open({ width: 360 });
  await items(page);
  assert.ok(await sideways(page) <= 1, 'the list');
  await shot(page, 'items-list-ar-360.png');
  await itemPage(page, tee.id);
  assert.ok(await sideways(page) <= 1, 'the item');
  // A cell tapped says its numbers (a phone shows only the big one).
  await page.click('#wh-root [data-wh-item-page] table.vg [data-wh-cell="white|M"]');
  await page.waitForSelector('#wh-root [data-wh-item-page] td.sel');
  assert.match(await page.textContent('#wh-root [data-wh-item-page]'), /٣٠/);
  await shot(page, 'items-item-ar-360.png');
  await page.click('#wh-root [data-wh-items-edit]');
  await page.waitForSelector('#wh-item-form');
  assert.ok(await sideways(page) <= 1, 'the form');
  await shot(page, 'items-edit-ar-360.png');
  const over = await page.$$eval('#wh-root .wcard', (els) => els.filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1 || e.getBoundingClientRect().left < -1).length);
  assert.strictEqual(over, 0);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
