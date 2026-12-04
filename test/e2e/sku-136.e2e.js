'use strict';

// Product codes (#136, Management's decision of 1 Dec 2026, the approved mock-up pictures) on the dashboard's screens,
// in the browser against a real server:
//  1. Products: each product's number in a small grey monospace chip by its name (computer and 360 px phone, the row
//     keeps everything in it); the list's search finds a product by its number or a whole code.
//  2. A product's page: «أكواد المنتج (SKU)» under the code line in the first group, the rule line with the number, a
//     table of code · colour · size for every colour × size; past 16 rows «اعرض الكل (٤٢)» opens the rest. Catalogue
//     sees it too.
//  3. «عند المطابع والورش»: the item's code (each line's, once) under its name in the row and in the job's panel.
//  4. The top search: a product's number in the chip.
// The codes are the API's (mirroring src/sku.js codeOf), in Latin digits, left to right; Arabic and English; no
// sideways scroll. SKU_SHOTS=<dir> saves Arabic screenshots (deviceScaleFactor 2) of the list, the card and a row.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.SKU_SHOTS || '';
let srv;
let browser;
let ownerToken;
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
async function asOwner(url, method = 'GET', body) {
  const r = await fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` }, body: body ? JSON.stringify(body) : undefined });
  assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`);
  return r.json().catch(() => null);
}
const KARIM = { username: 'karim', name: 'Karim كريم', roles: ['catalogue'] };
const PASSWORD = 'karim-long-password';
const ar = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
/** The code of a product in a colour and a size, as src/sku.js codeOf makes it (from the catalogue's answer). */
function codeOf(p, c, z) {
  // Always three parts (#137, Management 1 Dec): 01 for a product with no colour or size list.
  return `${p.sku.n}-${p.colors.length ? p.sku.colors[c] : '01'}-${p.sizes.length ? p.sku.sizes[z] : '01'}`;
}
async function order(productId, color, size, quantities) {
  const d = await (await post('/api/designs', { productId, color, size, ...(quantities ? { quantities } : {}), sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const f of d.files) await fetch(`${srv.base}/api/designs/${d.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': d.uploadToken }, body: f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await art(3600, 4800) : await art(60, 72) });
  assert.strictEqual((await fetch(`${srv.base}/api/designs/${d.id}/complete`, { method: 'POST', headers: { 'x-upload-token': d.uploadToken } })).status, 200);
  const proof = await (await fetch(`${srv.base}/api/designs/${d.id}/proof`)).json();
  const q = await (await post('/api/cart/quote', { designIds: [d.id] })).json();
  const r = await post('/api/orders', { customer: { name: 'منى علي', phone: '01012345678', governorate: 'cairo', city: 'مدينة نصر', address: '3 شارع 9' }, designIds: [d.id], expectedTotal: q.total, approvals: { [d.id]: { proofHash: proof.proofHash } } });
  assert.strictEqual(r.status, 201, await r.clone().text());
  return r.json();
}
const day = (d) => new Date(Date.now() + d * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const C = {}; // the catalogue's answer for the products used here, and the jobs' item ids and codes

async function signIn(who, { lang = 'ar', width = 1366, scale = 1 } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, deviceScaleFactor: scale, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  await ctx.route(/^https:\/\/(api\.)?wa\.me\//, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><p>wa</p>' }));
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('dialog', (d) => { page.errors.push(`a browser box: ${d.message()}`); d.dismiss().catch(() => {}); });
  await page.goto(`${srv.base}/admin`);
  if (who !== 'owner') await page.fill('#username', KARIM.username);
  await page.fill('#password', who === 'owner' ? 'secret' : PASSWORD);
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  return { ctx, page };
}
/** How far the page scrolls sideways. */
const sideways = (page) => page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth));
/** Every code chip on screen that sticks out of its row (or of the window). */
const chipsOut = (page, rowSel) => page.evaluate((sel) => [...document.querySelectorAll(`${sel} .na-sku`)].filter((el) => {
  const r = el.getBoundingClientRect();
  if (!r.width) return false;
  const row = el.closest(sel).getBoundingClientRect();
  return r.left < Math.max(0, row.left) - 1 || r.right > Math.min(innerWidth, row.right) + 1;
}).map((el) => el.textContent), rowSel);
/** The chip's look: monospace, left to right, the mock-up's grey. */
const chipLook = (loc) => loc.evaluate((el) => { const s = getComputedStyle(el); return { dir: s.direction, bg: s.backgroundColor, color: s.color, mono: /mono|menlo|consolas/i.test(s.fontFamily) }; });
async function shot(page, name, opts = {}) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(SHOTS, `built-${name}.png`), ...opts });
}

test.before(async () => {
  srv = await startServer();
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const m = await asOwner('/api/admin/staff', 'POST', KARIM);
  assert.strictEqual((await post('/api/admin/setup', { token: new URL(m.setupLink, srv.base).searchParams.get('setup'), password: PASSWORD })).status, 200);
  const cat = await asOwner('/api/admin/catalog');
  C.all = cat.products.filter((p) => p.builtIn || p.edit);
  for (const id of ['tshirt', 'mug', 'mousepad', 'poster']) C[id] = cat.products.find((p) => p.id === id);
  assert.ok(C.all.every((p) => p.sku && Number.isInteger(p.sku.n)), 'every product numbered');
  assert.ok(C.tshirt.colors.length * C.tshirt.sizes.length > 16, 'the T-shirt has more than 16 codes');
  // Two jobs at a printer: a black T-shirt in M ×2 and L ×1 (two codes), a white mug (one code).
  const tee = await order('tshirt', 'black', 'M', [{ color: 'black', size: 'M', qty: 2 }, { color: 'black', size: 'L', qty: 1 }]);
  const mug = await order('mug', 'white', '11oz');
  C.teeItem = tee.items[0].id;
  C.teeOrder = tee;
  C.mugOrder = mug;
  C.mugItem = mug.items[0].id;
  C.teeCodes = [codeOf(C.tshirt, 'black', 'M'), codeOf(C.tshirt, 'black', 'L')];
  C.mugCode = codeOf(C.mug, 'white', '11oz');
  const house = await asOwner('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344' });
  for (const it of [...tee.items, ...mug.items]) if (it.status === 'review') await asOwner(`/api/admin/items/${it.id}/review`, 'POST', { action: 'approve' });
  for (const id of [C.teeItem, C.mugItem]) await asOwner(`/api/admin/items/${id}/send`, 'POST', { houseId: house.id, channel: 'whatsapp', formats: ['pdf'], due: day(3) });
  const jobs = (await asOwner('/api/admin/house-jobs')).jobs;
  assert.deepStrictEqual(jobs.find((j) => j.itemId === C.teeItem).skuLines.map((l) => l.sku), C.teeCodes, 'the API gives each line its code');
  assert.strictEqual(jobs.find((j) => j.itemId === C.mugItem).sku, C.mugCode);
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

for (const lang of ['ar', 'en']) {
  for (const width of [1366, 360]) {
    test(`1. the products list: the number chip by each name (${lang}, ${width} px)`, { timeout: 120000 }, async () => {
      const { ctx, page } = await signIn('owner', { lang, width, scale: lang === 'ar' && width > 1000 ? 2 : 1 });
      await goTab(page, 'products');
      await page.waitForSelector('#pm-rows .pm-row .na-sku');
      // Each row's chip is its product's number from the API.
      const rows = await page.$$eval('#pm-rows .pm-row', (els) => els.map((r) => ({ id: r.dataset.id, sku: [...r.querySelectorAll('.pm-row-title .na-sku')].map((x) => x.textContent) })));
      assert.ok(rows.length >= 20);
      for (const r of rows) assert.deepStrictEqual(r.sku, [String(C.all.find((p) => p.id === r.id).sku.n)], r.id);
      const chip = page.locator('#pm-rows .pm-row[data-id="tshirt"] .na-sku');
      assert.deepStrictEqual(await chipLook(chip), { dir: 'ltr', bg: 'rgb(238, 241, 246)', color: 'rgb(43, 49, 64)', mono: true });
      // Nothing pushed out of its row; no sideways scroll.
      assert.deepStrictEqual(await chipsOut(page, '.pm-row'), []);
      const off = await page.$$eval('#pm-rows .pm-row', (els) => els.slice(0, 20).flatMap((r) => { const b = r.getBoundingClientRect(); return [...r.querySelectorAll('.pm-row-acts .btn, .pm-price, .pm-row-title strong')].filter((x) => { const a = x.getBoundingClientRect(); return a.width && (a.left < b.left - 1 || a.right > b.right + 1); }).map((x) => `${r.dataset.id}: ${x.className}`); }));
      assert.deepStrictEqual(off, []);
      assert.strictEqual(await sideways(page), 0);
      if (lang === 'ar' && width > 1000) await shot(page, 'list', { clip: { x: 0, y: 0, width: 1366, height: 760 } });
      // The list's search: the number, or a whole code (Arabic digits too), finds the product.
      for (const q of [String(C.tshirt.sku.n), ar(codeOf(C.tshirt, 'black', 'M'))]) {
        await page.fill('#pm-q', q);
        await page.waitForFunction(() => document.querySelectorAll('#pm-rows .pm-row').length === 1);
        assert.strictEqual(await page.getAttribute('#pm-rows .pm-row', 'data-id'), 'tshirt', q);
      }
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    });
  }
}

for (const lang of ['ar', 'en']) {
  for (const width of [1366, 360]) {
    test(`2. a product's page: «أكواد المنتج (SKU)», 16 rows then «اعرض الكل» (${lang}, ${width} px)`, { timeout: 120000 }, async () => {
      const { ctx, page } = await signIn('owner', { lang, width, scale: lang === 'ar' && width > 1000 ? 2 : 1 });
      await goTab(page, 'products');
      await page.waitForSelector('#pm-rows .pm-row[data-id="tshirt"]');
      await page.click('#pm-rows .pm-row[data-id="tshirt"] [data-pm-act="edit"].btn');
      await page.waitForSelector('#pm-sku');
      // In the first group, under the code line.
      assert.ok(await page.isVisible('#pm-sec-basics #pm-sku'));
      assert.ok(await page.evaluate(() => document.querySelector('.pm-code').compareDocumentPosition(document.getElementById('pm-sku')) & Node.DOCUMENT_POSITION_FOLLOWING));
      const card = page.locator('#pm-sku');
      assert.strictEqual(await card.locator('h4').textContent(), lang === 'ar' ? 'أكواد المنتج (SKU)' : 'Product codes (SKU)');
      const line = (await card.locator('p').textContent()).replace(/\s+/g, ' ').trim();
      const n = String(C.tshirt.sku.n);
      assert.strictEqual(line, lang === 'ar'
        ? `رقم المنتج: ${n}، بعده رقم اللون (حسب ترتيبه في المنتج)، وبعده رقم المقاس. بيظهر في الطلبات وكارت الشغل وملف الحسابات والمخزون.`
        : `Product number: ${n}, then the colour's number (by its order in the product), then the size's number. It shows on orders, the job card, the accounts file and the stock.`);
      assert.strictEqual(await card.locator('p .na-sku').textContent(), n);
      assert.deepStrictEqual(await card.locator('thead th').allTextContents(), lang === 'ar' ? ['الكود', 'اللون', 'المقاس'] : ['Code', 'Colour', 'Size']);
      // Every colour × size in the product's order, its code the API's; 16 shown, the rest behind the button.
      const want = C.tshirt.colors.flatMap((c) => C.tshirt.sizes.map((z) => codeOf(C.tshirt, c.id, z.id)));
      assert.strictEqual(want.length, 42);
      const codes = () => card.locator('tbody tr:visible td:first-child').allTextContents();
      assert.deepStrictEqual(await codes(), want.slice(0, 16));
      assert.deepStrictEqual((await card.locator('tbody tr').nth(1).locator('td').allTextContents()).slice(1), [lang === 'ar' ? C.tshirt.colors[0].name.ar : C.tshirt.colors[0].name.en, C.tshirt.sizes[1].label[lang]]);
      const btn = card.locator('[data-pm-act="sku-all"]');
      assert.strictEqual((await btn.textContent()).trim(), lang === 'ar' ? 'اعرض الكل (٤٢)' : 'Show all (42)');
      assert.strictEqual(await sideways(page), 0);
      if (lang === 'ar' && width > 1000) {
        await page.evaluate(() => { document.querySelector('.pm-code').scrollIntoView({ block: 'start' }); window.scrollBy(0, -130); });
        await shot(page, 'product');
      }
      await btn.click();
      assert.deepStrictEqual(await codes(), want);
      assert.strictEqual(await btn.count(), 0, 'the button goes once all are shown');
      assert.strictEqual(await sideways(page), 0);
      // (Codes are Latin and left to right in the Arabic page too.)
      assert.strictEqual(await card.locator('tbody .na-sku').first().evaluate((el) => getComputedStyle(el).direction), 'ltr');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    });
  }
}

test('2b. fewer than 16 codes: no button; one colour (the mug): still three parts (#137); Catalogue sees the card', { timeout: 120000 }, async () => {
  const { ctx, page } = await signIn('karim', { lang: 'ar' });
  await goTab(page, 'products');
  await page.waitForSelector('#pm-rows .pm-row[data-id="mug"]');
  await page.click('#pm-rows .pm-row[data-id="mug"] [data-pm-act="edit"].btn');
  await page.waitForSelector('#pm-sku');
  const want = C.mug.colors.flatMap((c) => C.mug.sizes.map((z) => codeOf(C.mug, c.id, z.id)));
  assert.strictEqual(C.mug.colors.length, 1);
  assert.deepStrictEqual(await page.locator('#pm-sku tbody tr:visible td:first-child').allTextContents(), want);
  assert.ok(want.every((c) => /^\d{4}-\d{2}-\d{2}$/.test(c)), want.join());
  assert.strictEqual(await page.locator('#pm-sku [data-pm-act="sku-all"]').count(), 0);
  // (The approved line for every product, Management 1 Dec: not a line of its own for one colour.)
  assert.match(await page.textContent('#pm-sku p'), /بعده رقم اللون \(حسب ترتيبه في المنتج\)، وبعده رقم المقاس/);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

for (const lang of ['ar', 'en']) {
  for (const width of [1366, 360]) {
    test(`3. «عند المطابع والورش»: the item's codes under its name, and in the job's panel (${lang}, ${width} px)`, { timeout: 120000 }, async () => {
      const { ctx, page } = await signIn('owner', { lang, width, scale: lang === 'ar' && width > 1000 ? 2 : 1 });
      await goTab(page, 'housejobs');
      await page.waitForSelector(`#tab-housejobs [data-hj-row="${C.teeItem}"]`);
      const tee = page.locator(`#tab-housejobs [data-hj-row="${C.teeItem}"]`);
      assert.deepStrictEqual(await tee.locator('.hj-what [data-hj-sku] .na-sku').allTextContents(), C.teeCodes);
      assert.deepStrictEqual(await page.locator(`#tab-housejobs [data-hj-row="${C.mugItem}"] .hj-what [data-hj-sku] .na-sku`).allTextContents(), [C.mugCode]);
      // Under the name.
      const below = await tee.evaluate((r) => r.querySelector('[data-hj-sku]').getBoundingClientRect().top >= r.querySelector('.hj-name').getBoundingClientRect().bottom - 1);
      assert.ok(below, 'the codes are under the name');
      assert.deepStrictEqual(await chipLook(tee.locator('.na-sku').first()), { dir: 'ltr', bg: 'rgb(238, 241, 246)', color: 'rgb(43, 49, 64)', mono: true });
      assert.deepStrictEqual(await chipsOut(page, '.hj-row'), []);
      assert.strictEqual(await sideways(page), 0);
      if (lang === 'ar' && width > 1000) {
        const box = await tee.boundingBox();
        await shot(page, 'board', { clip: { x: 0, y: Math.max(0, box.y - 120), width: 1366, height: Math.min(900, box.height + 260) } });
      }
      // The board's search finds a job by a code.
      await page.fill('#tab-housejobs input[type="search"]', C.teeCodes[1]);
      await page.waitForFunction((id) => { const rows = [...document.querySelectorAll('#tab-housejobs [data-hj-row]')]; return rows.length === 1 && rows[0].dataset.hjRow === id; }, C.teeItem);
      await page.fill('#tab-housejobs input[type="search"]', '');
      // The job's panel.
      await page.click(`#tab-housejobs [data-hj-row="${C.teeItem}"] .hj-name`);
      await page.waitForSelector('#hj-panel [data-hj-sku]');
      assert.deepStrictEqual(await page.locator('#hj-panel [data-hj-sku] .na-sku').allTextContents(), C.teeCodes);
      assert.strictEqual(await page.locator('#hj-panel [data-hj-sku]').evaluate((el) => el.closest('dd').previousElementSibling.textContent), lang === 'ar' ? 'الكود' : 'Code');
      assert.strictEqual(await sideways(page), 0);
      if (lang === 'ar' && width > 1000) await shot(page, 'board-panel');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    });
  }
}

for (const lang of ['ar', 'en']) {
  for (const width of [1366, 360]) {
    test(`4. the top search: a product with its number chip (${lang}, ${width} px)`, { timeout: 120000 }, async () => {
      const { ctx, page } = await signIn('owner', { lang, width });
      const input = page.locator('.na-search input');
      await input.fill(codeOf(C.tshirt, 'black', 'M'));
      await page.waitForSelector('.na-results:not([hidden]) .na-res .na-sku');
      const first = page.locator('.na-results .na-res', { has: page.locator('[data-sku]') }).first();
      assert.strictEqual(await first.locator('[data-sku]').textContent(), String(C.tshirt.sku.n));
      assert.strictEqual((await first.locator('bdi').first().textContent()), lang === 'ar' ? C.tshirt.name.ar : C.tshirt.name.en);
      assert.deepStrictEqual(await chipLook(first.locator('[data-sku]')), { dir: 'ltr', bg: 'rgb(238, 241, 246)', color: 'rgb(43, 49, 64)', mono: true });
      assert.deepStrictEqual(await chipsOut(page, '.na-res'), []);
      // By name: every product result carries its number from the API.
      const s = await asOwner(`/api/admin/search?q=${encodeURIComponent(lang === 'ar' ? 'مج' : 'mug')}`);
      const want = s.products.map((p) => p.sku);
      assert.ok(want.length > 1 && want.every(Boolean), want.join());
      await input.fill(lang === 'ar' ? 'مج' : 'mug');
      await page.waitForFunction((w) => JSON.stringify([...document.querySelectorAll('.na-results:not([hidden]) .na-res [data-sku]')].map((x) => x.textContent)) === JSON.stringify(w), want);
      assert.strictEqual(await sideways(page), 0);
      // Picking one opens Products at its row, its chip the same number.
      const id = s.products[0].id;
      await page.locator('.na-results .na-res', { has: page.locator('[data-sku]') }).first().click();
      await page.waitForSelector(`#pm-rows .pm-row[data-id="${id}"] .na-sku`);
      assert.strictEqual(await page.textContent(`#pm-rows .pm-row[data-id="${id}"] .na-sku`), want[0]);
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    });
  }
}

// #140: the codes card says they show on the job card and in the stock: they do.
test('6. the job card (Production → «التفاصيل والملفات») and a product\'s stock boxes show the codes (#140)', { timeout: 120000 }, async () => {
  const { ctx, page } = await signIn('owner', { lang: 'ar' });
  await goTab(page, 'queue');
  await page.waitForSelector(`[data-toggle-item="${C.teeItem}"]`, { state: 'attached' });
  await page.evaluate((id) => document.querySelector(`[data-toggle-item="${id}"]`).click(), C.teeItem);
  // (#150: two codes: each under its own size in the colour × size table, no separate block.)
  await page.waitForSelector('#na-panel [data-line-sku]');
  assert.deepStrictEqual(await page.locator('#na-panel [data-line-sku]').allTextContents(), C.teeCodes);
  assert.strictEqual(await page.locator('#na-panel [data-job-sku]').count(), 0);
  // A product's stock grid: each box with its code (the card closed first).
  await page.keyboard.press('Escape');
  await page.waitForSelector('#na-panel-scrim', { state: 'hidden' }).catch(() => {});
  await goTab(page, 'products');
  await page.waitForSelector('#pm-rows .pm-row[data-id="tshirt"]');
  await page.click('#pm-rows .pm-row[data-id="tshirt"] [data-pm-act="edit"].btn');
  await page.waitForSelector('#pm-sku');
  const boxes = await page.$$eval('.pm-vs .pm-vs-cellw', (els) => els.map((w) => ({ c: w.querySelector('input').dataset.c, z: w.querySelector('input').dataset.z, code: (w.querySelector('[data-pm-vs-sku]') || {}).textContent })));
  assert.ok(boxes.length >= 4);
  for (const b of boxes) assert.strictEqual(b.code, codeOf(C.tshirt, b.c, b.z), JSON.stringify(b));
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

// #150 (UI/UX reviews 1–2 Dec, approved by the owner): a code under each size on the job card and in the order panel;
// «شوف كل الطلبات» for a code finds its orders; an order found by a code says which item, size and code matched.
const sizeCodes = (page, sel) => page.$$eval(`${sel} .qty-size, ${sel} .qty-chip`, (els) => els.map((el) => {
  const code = el.querySelector('[data-line-sku]');
  const r = code && code.getBoundingClientRect();
  const box = el.getBoundingClientRect();
  return { code: code ? code.textContent : null, dir: code ? getComputedStyle(code).direction : null, inside: !code || (r.left >= box.left - 1 && r.right <= box.right + 1 && r.top >= box.top - 1 && r.bottom <= box.bottom + 1) };
}));
for (const lang of ['ar', 'en']) {
  for (const width of [1366, 360]) {
    test(`#150 3. the job card: each size carries its own code; one code stays as it was (${lang}, ${width} px)`, { timeout: 120000 }, async () => {
      const { ctx, page } = await signIn('owner', { lang, width });
      await goTab(page, 'queue');
      await page.waitForSelector(`[data-toggle-item="${C.teeItem}"]`, { state: 'attached' });
      await page.evaluate((id) => document.querySelector(`[data-toggle-item="${id}"]`).click(), C.teeItem);
      await page.waitForSelector('#na-panel .qty-prod [data-line-sku]');
      const cells = await sizeCodes(page, '#na-panel .qty-prod');
      assert.deepStrictEqual(cells.map((c) => c.code), C.teeCodes, 'M then L, each with its code');
      assert.ok(cells.every((c) => c.dir === 'ltr' && c.inside), JSON.stringify(cells));
      assert.match(await page.textContent('#na-panel .qty-prod thead'), lang === 'ar' ? /المقاس × العدد · الكود/ : /Size × pieces · code/);
      assert.strictEqual(await page.locator('#na-panel [data-job-sku]').count(), 0, 'no separate block');
      if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.locator('#na-panel .qty-prod').screenshot({ path: path.join(SHOTS, `150-job-${lang}-${width}.png`) }); }
      assert.strictEqual(await sideways(page), 0);
      await page.keyboard.press('Escape');
      await page.waitForSelector('#na-panel-scrim', { state: 'hidden' }).catch(() => {});
      // The mug (one code): its code where it was.
      await page.evaluate((id) => document.querySelector(`[data-toggle-item="${id}"]`).click(), C.mugItem);
      await page.waitForSelector('#na-panel [data-job-sku]');
      assert.deepStrictEqual(await page.locator('#na-panel [data-job-sku] .na-sku').allTextContents(), [C.mugCode]);
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    });

    test(`#150 3b. the order panel: each size carries its code; one code stays a chip (${lang}, ${width} px)`, { timeout: 120000 }, async () => {
      const { ctx, page } = await signIn('owner', { lang, width });
      await goTab(page, 'orders');
      for (const [o, codes] of [[C.teeOrder, C.teeCodes], [C.mugOrder, null]]) {
        await page.waitForSelector(`[data-ship-toggle="${o.id}"]`, { state: 'attached' });
        await page.evaluate((id) => document.querySelector(`[data-ship-toggle="${id}"]`).click(), o.id);
        await page.waitForSelector('.ord-items li');
        if (codes) {
          await page.waitForSelector('.ord-items [data-line-sku]');
          const cells = await sizeCodes(page, '.ord-items');
          assert.deepStrictEqual(cells.map((c) => c.code), codes);
          assert.ok(cells.every((c) => c.dir === 'ltr' && c.inside), JSON.stringify(cells));
          assert.strictEqual(await page.locator('.ord-items [data-ord-sku]').count(), 0, 'no separate chips');
          if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.locator('.ord-items li').first().screenshot({ path: path.join(SHOTS, `150-order-${lang}-${width}.png`) }); }
        } else {
          assert.deepStrictEqual(await page.locator('.ord-items [data-ord-sku]').allTextContents(), [C.mugCode]);
        }
        assert.strictEqual(await sideways(page), 0);
        await page.keyboard.press('Escape');
        await page.waitForTimeout(200);
      }
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    });

    test(`#150 2 + 4. a code in the top search: each order says its item, size and code; «see every order» lists them (${lang}, ${width} px)`, { timeout: 120000 }, async () => {
      const { ctx, page } = await signIn('owner', { lang, width });
      const black = C.teeCodes[0].split('-').slice(0, 2).join('-'); // «1001-02»: every size of the black T-shirt
      const s = await asOwner(`/api/admin/search?q=${encodeURIComponent(black)}`);
      const tee = s.orders.find((o) => o.id === C.teeOrder.id);
      assert.ok(tee && tee.matched, JSON.stringify(s.orders));
      assert.deepStrictEqual([tee.matched.sku, tee.matched.qty, tee.matched.more], [C.teeCodes[0], 2, 1], 'black M ×2, and L too');
      await page.locator('.na-search input').fill(black);
      await page.waitForSelector(`.na-results:not([hidden]) [data-res-match]`);
      const line = await page.locator('.na-results [data-res-match]').first().textContent();
      assert.ok(line.includes(C.teeCodes[0]), line);
      assert.match(line, lang === 'ar' ? /أسود، M ×٢/ : /Black · M ×2/);
      assert.match(line, lang === 'ar' ? /\+ ١ كمان/ : /\+1 more/);
      assert.deepStrictEqual(await chipsOut(page, '.na-res'), []);
      if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.locator('.na-results').screenshot({ path: path.join(SHOTS, `150-search-${lang}-${width}.png`) }); }
      // The orders list's own search finds the same orders by the code, each with its line.
      await goTab(page, 'orders');
      await page.fill('#of-q', C.teeCodes[1]);
      await page.waitForSelector(`[data-ship-toggle="${C.teeOrder.id}"]`, { state: 'attached' });
      await page.waitForSelector('[data-ord-match]');
      const rows = await page.$$eval('#orders tr.order-row', (r) => r.length);
      assert.strictEqual(rows, 1, 'only the T-shirt order, not the mug');
      const ml = await page.textContent('[data-ord-match]');
      assert.ok(ml.includes(C.teeCodes[1]), ml);
      assert.match(ml, lang === 'ar' ? /أسود، L ×١/ : /Black · L ×1/);
      assert.strictEqual(await sideways(page), 0);
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    });
  }
}

// #229 point 3 (UI/UX review, Management "Yes 1 to 4", 3 Dec): on a phone in English the job card's size chips sat one
// per line; the colour and count columns now stay narrow, so the chips sit side by side, words whole, as in Arabic.
for (const lang of ['en', 'ar']) {
  // (#232: on a computer too, where the picture beside it leaves the table about 300 px.)
  for (const width of [360, 390, 1366]) {
    test(`#229 3. / #232 the job card's size chips sit side by side (${lang}, ${width} px)`, { timeout: 120000 }, async () => {
      const { ctx, page } = await signIn('owner', { lang, width });
      await goTab(page, 'queue');
      await page.waitForSelector(`[data-toggle-item="${C.teeItem}"]`, { state: 'attached' });
      await page.evaluate((id) => document.querySelector(`[data-toggle-item="${id}"]`).click(), C.teeItem);
      await page.waitForSelector('#na-panel .qty-prod .qty-size');
      const tops = await page.$$eval('#na-panel .qty-prod .qty-size', (els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
      assert.strictEqual(tops.length, 2);
      const dbg = await page.evaluate(() => { const t = document.querySelector('#na-panel .qty-prod'); return { table: t.getBoundingClientRect().width, cols: [...t.querySelectorAll('tbody tr:first-child td')].map((d) => Math.round(d.getBoundingClientRect().width)), ths: [...t.querySelectorAll('th')].map((d) => Math.round(d.getBoundingClientRect().width)), chips: [...t.querySelectorAll('.qty-size')].map((d) => Math.round(d.getBoundingClientRect().width)), sizes: Math.round(t.querySelector('.qty-sizes').getBoundingClientRect().width) }; });
      assert.strictEqual(tops[0], tops[1], `M and L on one line: ${tops} ${JSON.stringify(dbg)}`);
      // Words whole: the colour's name on one line.
      const colour = await page.$eval('#na-panel .qty-prod .qty-color', (td) => { const r = document.createRange(); r.selectNodeContents(td.lastChild); return r.getClientRects().length; });
      assert.strictEqual(colour, 1, 'the colour\'s name in one piece');
      assert.strictEqual(await sideways(page), 0);
      if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.locator('#na-panel .qty-prod').screenshot({ path: path.join(SHOTS, `229-job-${lang}-${width}.png`) }); }
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    });
  }
}
