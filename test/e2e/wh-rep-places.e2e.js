'use strict';

// «المخزن» → «التقارير» with several places of ours (phase 2, stage 5; pictures pl-6a and pl-6b, approved 3 Dec 2026;
// W-89, W-90 point 12) in the browser against a real server: with one place every report is as before (a shelf column
// on the count sheet once a line has a shelf); with two places Management's «كل الأماكن» shows each place's value, what
// is on the way between them and the whole, which is what account 1300 holds; picking Nasr City in the switcher shows
// only its shelf; the count sheet is a sheet per place with its name, address and shelves, printed one per page; Karim,
// a storekeeper of Nasr City only, gets only his place's sheet and no money; a transfer is «+» at the place it came into;
// both languages; 1366 and 360 with nothing going sideways; no page errors. WH_SHOTS=<dir> saves the pictures.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const ledger = require('../../src/ledger');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { wholePage } = require('./wh-shot');

const SHOTS = process.env.WH_SHOTS || '';
let srv;
let browser;
let token;
let nasr;
let carton;
let film;
let form;
const ids = {};
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
async function addMember(username, roles) {
  const r = await asOwner('/api/admin/staff', 'POST', { name: username, username, roles });
  await post('/api/admin/setup', { token: new URL(r.setupLink).searchParams.get('setup'), password: `${username}-long-password` });
  return r.id;
}
/** What account 1300 holds in the books now (src/ledger.js), to the piastre. */
const book1300 = () => {
  ledger._clearCache();
  const t = ledger.totals(ledger.build(srv.store.db));
  return Math.round((((t.get('1300') || {}).after) || 0) * 100) / 100;
};

test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  ids.karim = await addMember('karim', ['warehouse']);
  const sup = (await asOwner('/api/admin/parties', 'POST', { name: 'Nile Supplies Co.' })).id;
  form = { name: 'Small carton 20x20', unit: 'piece', kind: 'packaging', lowAt: 5, location: 'رف ١-أ', suppliers: [{ partyId: sup, price: 4 }] };
  carton = (await asOwner('/api/admin/warehouse/items', 'POST', form)).item;
  film = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'DTF film roll 60 cm', unit: 'roll', kind: 'supply', suppliers: [{ partyId: sup, price: 900 }] })).item;
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines: [
    { materialId: carton.id, variantId: carton.lines[0].id, counted: 100, unitCost: 4 },
    { materialId: film.id, variantId: film.lines[0].id, counted: 3, unitCost: 900 },
  ] });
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
  await goTab(page, 'warehouse');
  await page.waitForSelector('#wh-root .parts');
  await page.click('#wh-root [data-wh-view="rep"]');
  await page.waitForSelector('#wh-root .wh-rep .wh-rep-body :is(table, .wh-empty, .rule)');
  return { ctx, page };
}
const shot = async (page, name) => {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await wholePage(page, path.join(SHOTS, `${name}.png`));
};
/** Opens a report's chip and waits for its card. */
async function report(page, id) {
  await page.click(`#wh-root [data-wh-rep="${id}"]`);
  await page.waitForSelector(`#wh-root [data-wh-rep-card="${id}"] .wh-rep-body :is(table, .wh-empty, .rule)`);
}
/** Prints the report open: the print page's own document. */
async function printed(page) {
  await page.evaluate(() => document.querySelectorAll('iframe.wh-print-frame').forEach((f) => f.remove()));
  await page.click('#wh-root [data-wh-rep-print]');
  const doc = await (await page.waitForSelector('iframe.wh-print-frame', { state: 'attached' })).contentFrame();
  await doc.waitForSelector('.wh-rep-print');
  return doc;
}
const boxes = (page) => page.$$eval('#wh-root [data-wh-rep-card="value"] .wnums .wnum', (els) => els.map((e) => [e.querySelector('span').textContent.trim(), e.querySelector('b').textContent.trim()]));
const heads = (page, sel) => page.$$eval(`${sel} thead th`, (ths) => ths.map((th) => th.textContent.trim()));
const money = (page, v) => page.evaluate((x) => window.POD.money(x), v);
/** Nothing scrolls sideways (W-90: 1366 and 360). */
async function noSideways(page, where) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 0, `${where}: ${wide}px sideways`);
}
const pickPlace = async (page, id) => {
  await page.click(`#wh-root [data-wh-place="${id}"]`);
  await page.waitForFunction((x) => document.querySelector(`#wh-root [data-wh-place="${x}"].on`), id);
};

test('one place (today): every report as before; the count sheet gains a shelf column once a line has a shelf', async () => {
  const { ctx, page } = await open();
  await page.waitForSelector('#wh-root [data-wh-rep-card="value"] table.wt');
  assert.strictEqual(await page.locator('#wh-root .wh-rep .wnums.four .wnum').count(), 4, 'the four boxes as before');
  for (const sel of ['.wh-rep-scope', '.wh-rep-h3', '.wh-rep-books', '.pl-chip']) assert.strictEqual(await page.locator(`#wh-root ${sel}`).count(), 0, sel);
  await report(page, 'sheet');
  assert.strictEqual(await page.locator('#wh-root [data-wh-rep-sheet]').count(), 0, 'one sheet, as before');
  assert.deepStrictEqual(await heads(page, '#wh-root [data-wh-rep-card="sheet"]'), ['م', 'الصنف', 'المقاس واللون', 'الكود', 'الرف', 'الوحدة', 'العدد', 'ملاحظات']);
  assert.match(await page.textContent('#wh-root [data-wh-rep-card="sheet"] tbody'), /رف ١-أ/);
  const doc = await printed(page);
  assert.strictEqual(await doc.locator('.wh-rep-page').count(), 0);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('two places: Nasr City gets its shelf, 40 cartons arrive by transfer and 10 more are on the way', async () => {
  await asOwner('/api/admin/warehouse/places/main', 'PUT', { name: { ar: 'المخزن الرئيسي', en: 'Main warehouse' }, address: 'المعادي، شارع ٩' });
  nasr = (await asOwner('/api/admin/warehouse/places', 'POST', { name: { ar: 'مخزن مدينة نصر', en: 'Nasr City store' }, address: 'مدينة نصر، مكرم عبيد' })).added;
  await asOwner(`/api/admin/warehouse/places-of/${ids.karim}`, 'PUT', { places: [nasr] });
  await asOwner(`/api/admin/warehouse/items/${carton.id}`, 'PUT', { ...form, locationAt: { [nasr]: 'رف ٢-ب' } });
  const line = { materialId: carton.id, variantId: carton.lines[0].id };
  const tr = (await asOwner('/api/admin/warehouse/transfers', 'POST', { from: 'main', to: nasr, lines: [{ ...line, qty: 40 }] })).note;
  await asOwner(`/api/admin/warehouse/transfers/${tr.id}/receive`, 'POST', { lines: [{ ...line, good: 40 }] });
  await asOwner('/api/admin/warehouse/transfers', 'POST', { from: 'main', to: nasr, lines: [{ ...line, qty: 10 }] });
  const v = await asOwner('/api/admin/warehouse/reports/value');
  assert.deepStrictEqual([v.total.ours.main.value, v.total.ours[nasr].value, v.total.between.value, v.total.all.value], [2900, 160, 40, 3100]);
});

test('Management, «كل الأماكن» (pl-6a): each place\'s value, on the way between them, the whole = what 1300 holds', async () => {
  const { ctx, page } = await open();
  await page.waitForSelector('#wh-root [data-wh-rep-card="value"] [data-wh-rep-sec="item"]');
  const api = await asOwner('/api/admin/warehouse/reports/value');
  assert.strictEqual(api.total.all.value, book1300(), 'the server\'s whole is the books\' 1300');
  assert.deepStrictEqual(await boxes(page), [
    ['المخزون كله', await money(page, 3100)], ['المخزن الرئيسي ⭐', await money(page, 2900)], ['مخزن مدينة نصر', await money(page, 160)],
    ['في الطريق بين أماكننا', await money(page, 40)], ['عند المطابع والورش', await money(page, 0)],
  ]);
  const card = await page.textContent('#wh-root [data-wh-rep-card="value"]');
  assert.ok(card.includes(`مطابق للدفاتر: رصيد حساب ١٣٠٠ «المخزون» (خامات سادة ومستلزمات إنتاج وتغليف) النهارده ${await money(page, book1300())}`), card);
  assert.match(card, /في الطريق بين أماكننا: ١٠ قطع/);
  assert.match(await page.textContent('#wh-root .wh-rep-scope'), /كل الأماكن/);
  assert.deepStrictEqual(await heads(page, '#wh-root [data-wh-rep-sec="item"]'), ['الصنف', 'المخزن الرئيسي', 'مخزن مدينة نصر', 'في الطريق', 'عند المطابع والورش', 'الكمية', 'القيمة']);
  assert.deepStrictEqual(await heads(page, '#wh-root [data-wh-rep-sec="kind"]'), ['النوع', 'المخزن الرئيسي', 'مخزن مدينة نصر', 'في الطريق', 'عند المطابع والورش', 'الإجمالي']);
  const row = await page.$$eval(`#wh-root [data-wh-rep-item="${carton.id}"] td`, (tds) => tds.map((td) => td.textContent.trim()));
  assert.match(row[1], /^٥٠/);
  assert.match(row[2], /^٤٠/);
  assert.match(row[3], /^١٠/);
  await noSideways(page, 'value ar 1366');
  await shot(page, 'pl-6a-rep-value-ar-1366');
  const doc = await printed(page);
  assert.match(await doc.textContent('.ph'), /📍 كل الأماكن/);
  assert.match(await doc.textContent('.wh-rep-print'), /مطابق للدفاتر/);
  // Nasr City picked: only its shelf; the server is asked for it.
  const asked = [];
  page.on('request', (r) => { if (r.url().includes('/reports/value')) asked.push(r.url()); });
  await pickPlace(page, nasr);
  await page.waitForFunction(() => document.querySelectorAll('#wh-root [data-wh-rep-card="value"] .wnums .wnum').length === 1);
  assert.ok(asked.some((u) => u.includes(`place=${nasr}`)), asked.join('\n'));
  assert.deepStrictEqual(await boxes(page), [['مخزن مدينة نصر', await money(page, 160)]]);
  const one = await page.textContent('#wh-root [data-wh-rep-card="value"]');
  assert.doesNotMatch(one, /مطابق للدفاتر|المخزن الرئيسي|DTF/);
  assert.match(one, /ده اللي على رف مخزن مدينة نصر بس/);
  assert.deepStrictEqual(await heads(page, '#wh-root [data-wh-rep-sec="item"]'), ['الصنف', 'مخزن مدينة نصر', 'الكمية', 'القيمة']);
  assert.match(await page.textContent('#wh-root .wh-rep-scope'), /مخزن مدينة نصر/);
  // Its moves: the transfer came in, +40.
  await report(page, 'moves');
  await page.selectOption('#wh-root [data-wh-rep-mid]', carton.id);
  await page.waitForFunction(() => document.querySelector('#wh-root [data-wh-rep-card="moves"] table.wt'));
  const moves = await page.$$eval('#wh-root [data-wh-rep-card="moves"] tbody tr', (trs) => trs.map((tr) => [...tr.children].map((td) => td.textContent.trim())));
  assert.strictEqual(moves.length, 1, JSON.stringify(moves));
  assert.match(moves[0][2], /اتنقل، في الطريق بين أماكننا ← مخزن مدينة نصر/);
  assert.strictEqual(moves[0][4], '+٤٠');
  await pickPlace(page, 'all');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the count sheet, every place (pl-6b): a blind sheet per place with its shelves; printed one per page', async () => {
  const { ctx, page } = await open();
  await report(page, 'sheet');
  assert.deepStrictEqual(await page.$$eval('#wh-root [data-wh-rep-sheet]', (els) => els.map((e) => e.dataset.whRepSheet)), ['main', nasr]);
  const titles = await page.$$eval('#wh-root [data-wh-rep-sheet] .wh-rep-h3', (hs) => hs.map((h) => h.textContent.replace(/\s+/g, ' ').trim()));
  assert.deepStrictEqual(titles, ['📍 المخزن الرئيسي المعادي، شارع ٩', '📍 مخزن مدينة نصر مدينة نصر، مكرم عبيد']);
  assert.match(await page.textContent(`#wh-root [data-wh-rep-sheet="main"] tbody`), /رف ١-أ/);
  assert.match(await page.textContent(`#wh-root [data-wh-rep-sheet="${nasr}"] tbody`), /رف ٢-ب/);
  const counted = await page.$$eval('#wh-root [data-wh-rep-sheet] tbody tr', (trs) => trs.map((tr) => [...tr.children].slice(-2).map((td) => td.textContent.trim()).join('')));
  assert.ok(counted.length >= 4 && counted.every((x) => x === ''), 'blind: nothing written to count against');
  await noSideways(page, 'sheet ar 1366');
  await shot(page, 'pl-6b-rep-sheets-ar-1366');
  const doc = await printed(page);
  const pages = await doc.$$eval('.wh-rep-page', (ps) => ps.map((p) => ({ head: p.querySelector('.ph').textContent.replace(/\s+/g, ' '), shelf: p.querySelector('tbody').textContent, rows: p.querySelectorAll('tbody tr').length, sig: Boolean(p.querySelector('.wh-rep-sig')), brk: getComputedStyle(p).breakBefore })));
  assert.strictEqual(pages.length, 2, 'a page per place');
  assert.match(pages[0].head, /المخزن الرئيسي، المعادي، شارع ٩/);
  assert.match(pages[1].head, /مخزن مدينة نصر، مدينة نصر، مكرم عبيد/);
  assert.ok(pages[0].shelf.includes('رف ١-أ') && pages[1].shelf.includes('رف ٢-ب') && !pages[1].shelf.includes('رف ١-أ'));
  assert.ok(pages.every((p) => p.sig && p.rows >= 2), 'every line and both signatures on each');
  assert.strictEqual(pages[1].brk, 'page', 'the second sheet starts a new printed page');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Karim (Nasr City only): his sheet only, with his shelves, no stock value and no money; English at 360', async () => {
  let { ctx, page } = await open({ who: 'karim' });
  assert.deepStrictEqual(await page.$$eval('#wh-root .wh-rep-chips [data-wh-rep]', (b) => b.map((x) => x.dataset.whRep)), ['moves', 'ws', 'slow', 'sheet'], 'no stock value (W-56)');
  await report(page, 'sheet');
  assert.deepStrictEqual(await page.$$eval('#wh-root [data-wh-rep-sheet]', (els) => els.map((e) => e.dataset.whRepSheet)), [nasr]);
  assert.match(await page.textContent('#wh-root [data-wh-rep-card="sheet"] h2'), /📍 مخزن مدينة نصر، مدينة نصر، مكرم عبيد/);
  assert.doesNotMatch(await page.textContent('#wh-root .wh-rep-body'), /رف ١-أ|ج\.م/);
  assert.doesNotMatch(await page.textContent('#wh-root .wh-rep-body'), /مع «كل الأماكن»/);
  const doc = await printed(page);
  assert.strictEqual(await doc.locator('.wh-rep-page').count(), 1);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
  ({ ctx, page } = await open({ who: 'karim', width: 360, lang: 'en' }));
  await report(page, 'sheet');
  assert.match(await page.textContent('#wh-root [data-wh-rep-card="sheet"]'), /A sheet per place: this one is for Nasr City store only/);
  await noSideways(page, 'karim sheet en 360');
  await shot(page, 'pl-6b-rep-place-en-360');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('both languages at 1366 and 360: nothing goes sideways on any report, every place or one', async () => {
  for (const lang of ['ar', 'en']) {
    for (const width of [1366, 360]) {
      const { ctx, page } = await open({ lang, width });
      await page.waitForSelector('#wh-root [data-wh-rep-card="value"] [data-wh-rep-sec="item"]');
      await noSideways(page, `value ${lang} ${width}`);
      if (lang === 'en') assert.match(await page.textContent('#wh-root [data-wh-rep-card="value"]'), /Matches the books: account 1300 “Stock” \(blanks, production supplies and packaging\) holds/);
      if (width === 360) await shot(page, `pl-6a-rep-value-${lang}-360`);
      for (const r of ['moves', 'ws', 'slow', 'sheet']) { await report(page, r); await noSideways(page, `${r} ${lang} ${width}`); }
      await pickPlace(page, nasr);
      await report(page, 'value');
      await page.waitForFunction(() => document.querySelectorAll('#wh-root [data-wh-rep-card="value"] .wnums .wnum').length === 1);
      await noSideways(page, `value at Nasr City ${lang} ${width}`);
      await report(page, 'sheet');
      await noSideways(page, `sheet at Nasr City ${lang} ${width}`);
      await pickPlace(page, 'all');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
  }
});
