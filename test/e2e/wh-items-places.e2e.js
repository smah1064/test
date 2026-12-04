'use strict';

// «المخزن» → «الأصناف» with several places of ours, in the browser against a real server (public/js/admin-warehouse-
// items.js; pictures pl-3a and pl-3b; W-86, W-90 points 6, 7 and 12; stage 5: the shelf per place). With one place the
// item's page and its form are as before (no place rows, no «حدود الأماكن», one shelf, its warning level). With Nasr City
// added: a row per place (each with its minimum and its shelf), on the way between them, the total; «حدود الأماكن» saved
// three ways (the same number for a whole row: the company-wide level automatic, their sum; a level typed by hand; back
// to automatic); Nasr City's shelf saved on the form and seen again after a reload; a storekeeper without «يضيف ويعدّل
// الأصناف» sees no sheet; Arabic and English, 1366 and 360, never sideways, no page errors. Screenshots go to $WH_SHOTS.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { wholePage } = require('./wh-shot');

const SHOTS = process.env.WH_SHOTS || '';
let srv;
let browser;
let token;
let nasr;
const ids = {};
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
async function addMember(username, name) {
  const r = await asOwner('/api/admin/staff', 'POST', { name, username, roles: ['warehouse'] });
  const s = await post('/api/admin/setup', { token: new URL(r.setupLink).searchParams.get('setup'), password: `${username}-long-password` });
  assert.strictEqual(s.status, 200);
  return r.id;
}
const itemNow = async () => (await asOwner(`/api/admin/warehouse/items/${ids.poster}?place=all`)).item;

test.before(async () => {
  srv = await startServer({ requireApproval: false });
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  // The framed poster: 4 frames × 2 sizes, counted at Main; one line short (6, under a minimum of 10 later).
  const sup = (await asOwner('/api/admin/parties', 'POST', { name: 'شركة النيل للخامات' })).id;
  const poster = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'بوستر بإطار', unit: 'piece', kind: 'blank', productId: 'poster', lowAt: 5, location: 'A3', suppliers: [{ partyId: sup, price: 120 }] })).item;
  ids.poster = poster.id;
  ids.lines = poster.lines.map((l) => l.id);
  ids.first = ids.lines[0];
  ids.short = ids.lines[1];
  ids.way = ids.lines[2];
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines: poster.lines.map((l) => ({ materialId: poster.id, variantId: l.id, counted: l.id === ids.first ? 20 : l.id === ids.short ? 6 : 12, unitCost: 120 })) });
  ids.mahmoud = await addMember('mahmoud', 'محمود حسن');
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
/** The poster's page, from «الأصناف». */
async function posterPage(page) {
  await goTab(page, 'warehouse');
  // (After a reload the dashboard comes back to the part it was on: «الأصناف» from its strip either way.)
  await page.waitForSelector('#wh-root [data-wh-view="items"]');
  await page.click('#wh-root [data-wh-view="items"]');
  await page.waitForSelector('#wh-root [data-wh-items-list]');
  await page.click(`#wh-root [data-wh-items-list] [data-wh-item="${ids.poster}"]`);
  await page.waitForSelector('#wh-root [data-wh-item-page]');
}
const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(200); await wholePage(page, path.join(SHOTS, name)); } };
// (Names and numbers in a sentence are kept apart with Unicode isolates and marks: read without them.)
const plain = (s) => String(s == null ? '' : s).replace(/[‎‏⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();
const text = async (page, sel) => plain(await page.innerText(sel));
const toast = (page, re) => page.waitForFunction((src) => [...document.querySelectorAll('#toast-root .toast')].some((x) => new RegExp(src).test(x.textContent.replace(/[⁦-⁩]/g, ''))), re.source);
async function noSideways(page, where, roots = ['#wh-root [data-wh-mins]', '#wh-root .itp-rbtn', '#wh-root #wh-item-form']) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 1, `${where}: ${wide}px sideways`);
  for (const root of roots) {
    const small = await page.$$eval(`${root} button, ${root} input:not([type=file]):not([type=checkbox]):not([type=radio]), ${root} select`, (els) => els.filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5).map((e) => `${e.tagName}.${e.className} ${Math.round(e.getBoundingClientRect().height)}`));
    assert.deepStrictEqual(small, [], `${where}: too small to tap in ${root}`);
  }
}
async function openSheet(page) {
  await page.click('#wh-root [data-wh-items-mins]');
  await page.waitForSelector('#wh-root [data-wh-mins]');
  await page.waitForSelector('#wh-root [data-wh-today] table, #wh-root [data-wh-today] .wh-empty');
}
async function saveSheet(page) {
  await page.click('#wh-root [data-wh-min-save]');
  await page.waitForSelector('#wh-root [data-wh-item-page]');
}

test('one place: the item\'s page and its form as before (no place rows, no «حدود الأماكن», one shelf, its warning level)', async () => {
  const { ctx, page } = await open();
  await posterPage(page);
  await page.waitForSelector('#wh-root [data-wh-item-page] table.vg');
  assert.strictEqual(await page.locator('#wh-root [data-wh-pl-row], #wh-root [data-wh-items-mins], #wh-root .itp-nums').count(), 0);
  assert.strictEqual(await page.locator('#wh-root .wnums.four').count(), 1);
  assert.match(await text(page, '#wh-root [data-wh-item-page] h2'), /رف A3/);
  await page.click('#wh-root [data-wh-items-edit]');
  await page.waitForSelector('#wh-item-form #wh-f-name');
  assert.strictEqual(await page.locator('#wh-item-form #wh-f-low').count(), 1, 'its warning level');
  assert.strictEqual(await page.locator('#wh-item-form #wh-f-loc[name="location"]').count(), 1, 'one shelf');
  assert.strictEqual(await page.locator('#wh-item-form [data-wh-locat], #wh-item-form [data-wh-f-mins]').count(), 0, 'nothing per place');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('two places (Management, Arabic, 1366): a row per place, on the way, the total; «حدود الأماكن» saved automatic, by hand and back; Nasr City\'s shelf', async () => {
  // Nasr City opens; 8 of the first frame go there (counted in), 4 of the third are on the way.
  nasr = (await asOwner('/api/admin/warehouse/places', 'POST', { name: { ar: 'مدينة نصر', en: 'Nasr City' } })).added;
  await asOwner(`/api/admin/warehouse/places-of/${ids.mahmoud}`, 'PUT', { places: ['main'] });
  const t1 = (await asOwner('/api/admin/warehouse/transfers', 'POST', { from: 'main', to: nasr, lines: [{ materialId: ids.poster, variantId: ids.first, qty: 8 }] })).note;
  await asOwner(`/api/admin/warehouse/transfers/${t1.id}/receive`, 'POST', { lines: [{ materialId: ids.poster, variantId: ids.first, good: 8, damaged: 0, missing: 0 }] });
  await asOwner('/api/admin/warehouse/transfers', 'POST', { from: 'main', to: nasr, lines: [{ materialId: ids.poster, variantId: ids.way, qty: 4 }] });

  const { ctx, page } = await open();
  await posterPage(page);
  await page.waitForSelector(`#wh-root [data-wh-pl-row="${nasr}"]`);
  for (const r of ['main', nasr, 'between', 'total']) assert.strictEqual(await page.locator(`#wh-root [data-wh-item-page] [data-wh-pl-row="${r}"]`).count(), 1, r);
  assert.strictEqual(await page.locator('#wh-root .itp-nums .wnum').count(), 5, 'the five numbers');
  assert.match(await text(page, '#wh-root .itp-nums'), /في مكانين: المخزن ٨٦، مدينة نصر ٨/);
  assert.match(await text(page, '#wh-root .itp-nums'), /٤ في الطريق بين أماكننا/);
  assert.match(await text(page, `#wh-root [data-wh-pl-row="main"] th`), /المخزن ⭐ رف A3/);
  assert.match(await text(page, '#wh-root [data-wh-pl-row="total"]'), /المجموع/);
  assert.doesNotMatch(await text(page, '#wh-root [data-wh-item-page] h2'), /رف A3/, 'the shelf on its place\'s row, not the head');

  // «حدود الأماكن»: the same number for each row (Arabic digits for Nasr City); the company-wide level their sum.
  await openSheet(page);
  await page.fill('#wh-root [data-wh-min-same="main"]', '10');
  await page.fill(`#wh-root [data-wh-min-same="${nasr}"]`, '٥');
  assert.strictEqual(await page.inputValue(`#wh-root [data-wh-min="${ids.short}"][data-wh-at="main"]`), '10');
  assert.strictEqual(await page.inputValue(`#wh-root [data-wh-min="${ids.short}"][data-wh-at="${nasr}"]`), '٥');
  assert.strictEqual(await page.getAttribute(`#wh-root [data-wh-min-lvl="${ids.short}"]`, 'placeholder'), '١٥', 'automatic: 10 + 5');
  assert.match(await text(page, '#wh-root [data-wh-pl-row="level"]'), /حد الشركة كلها لقائمة الشراء تلقائي/);
  await noSideways(page, 'the sheet, ar 1366');
  await saveSheet(page);
  await toast(page, /الحدود اتحفظت/);
  let m = await itemNow();
  for (const l of m.lines.filter((x) => !x.gone && !x.unsplit)) {
    assert.deepStrictEqual(l.minAt, { main: 10, [nasr]: 5 }, l.id);
    assert.strictEqual(l.lowAt, 15);
    assert.ok(!l.lowHand);
  }
  // The rows now with each place's minimum; the short line under Main's, with «اقتراحات التحويل».
  assert.match(await text(page, `#wh-root [data-wh-pl-row="${nasr}"]`), /الحد ٥/);
  await page.waitForSelector('#wh-root [data-wh-refill] [data-wh-view="tr"]');
  assert.match(await text(page, '#wh-root [data-wh-refill]'), /تحت حد مكان/);

  // A level typed by hand (✎) for the short line.
  await openSheet(page);
  assert.strictEqual(await page.inputValue(`#wh-root [data-wh-min="${ids.short}"][data-wh-at="${nasr}"]`), '٥', 'as saved, in Arabic digits');
  assert.match(await text(page, '#wh-root [data-wh-today]'), /بأرقام النهارده/);
  await page.waitForSelector('#wh-root [data-wh-today] table');
  await shot(page, 'items-places-sheet-ar-1366.png');
  await page.fill(`#wh-root [data-wh-min-lvl="${ids.short}"]`, '40');
  await page.waitForSelector(`#wh-root td.itp-hand [data-wh-min-lvl="${ids.short}"]`);
  await page.waitForSelector('#wh-root [data-wh-min-autoall]:not([hidden])');
  await saveSheet(page);
  m = await itemNow();
  const short = () => m.lines.find((l) => l.id === ids.short);
  assert.deepStrictEqual([short().lowAt, Boolean(short().lowHand)], [40, true]);
  assert.strictEqual(m.lines.find((l) => l.id === ids.first).lowAt, 15, 'the others unchanged');
  assert.match(await text(page, '#wh-root [data-wh-item-page] h2'), /متكتب بالإيد/);
  // Back to automatic.
  await openSheet(page);
  assert.strictEqual(await page.inputValue(`#wh-root [data-wh-min-lvl="${ids.short}"]`), '٤٠');
  await page.click('#wh-root [data-wh-min-autoall]');
  await page.waitForFunction((id) => document.querySelector(`#wh-root [data-wh-min-lvl="${id}"]`).value === '', ids.short);
  await saveSheet(page);
  m = await itemNow();
  assert.deepStrictEqual([short().lowAt, Boolean(short().lowHand)], [15, false]);

  // The item's form: a shelf per place, no warning levels (they are in «حدود الأماكن»); Nasr City's shelf saved.
  await page.click('#wh-root [data-wh-items-edit]');
  await page.waitForSelector('#wh-item-form [data-wh-f-locs]');
  assert.strictEqual(await page.locator('#wh-item-form #wh-f-low, #wh-item-form [data-wh-low]').count(), 0);
  assert.match(await text(page, '#wh-item-form [data-wh-f-mins]'), /حدود الأماكن/);
  assert.match(await text(page, '#wh-item-form [data-wh-f-locs]'), /المخزن.*مدينة نصر/);
  assert.strictEqual(await page.inputValue('#wh-item-form #wh-f-loc'), 'A3');
  await page.fill(`#wh-item-form [data-wh-locat="${nasr}"]`, '2-B');
  await noSideways(page, 'the form, ar 1366');
  await page.click('#wh-item-form button[type=submit]');
  await page.waitForSelector(`#wh-root [data-wh-item-page] [data-wh-pl-row="${nasr}"]`);
  assert.deepStrictEqual((await itemNow()).locationAt, { [nasr]: '2-B' });
  assert.strictEqual((await itemNow()).lines.find((l) => l.id === ids.short).lowAt, 15, 'the form kept the levels');
  // Reloaded: seen on its row.
  await page.reload();
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1, #tab-warehouse:not([hidden]) #wh-root [data-wh-view="items"]');
  await posterPage(page);
  await page.waitForSelector(`#wh-root [data-wh-pl-row="${nasr}"]`);
  assert.match(await text(page, `#wh-root [data-wh-pl-row="${nasr}"] th`), /مدينة نصر رف 2-B/);
  await noSideways(page, 'the item, ar 1366', ['#wh-root .itp-rbtn']);
  await shot(page, 'items-places-ar-1366.png');
  // «اقتراحات التحويل» opens «التحويلات».
  await page.click('#wh-root [data-wh-refill] [data-wh-view="tr"]');
  await page.waitForSelector('#wh-root .tr-list');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('in English (1366): the place rows, the numbers and the sheet in English', async () => {
  const { ctx, page } = await open({ lang: 'en' });
  await posterPage(page);
  await page.waitForSelector(`#wh-root [data-wh-pl-row="${nasr}"]`);
  const all = await text(page, '#wh-root');
  for (const s of ['On the way between our places', 'In each place, by size × colour', 'Warehouse ⭐ shelf A3', 'Nasr City shelf 2-B', 'min 10', 'min 5', 'Place minimums', 'Its value', 'a minimum per place; the company-wide level is their sum']) assert.ok(all.includes(s), s);
  await noSideways(page, 'the item, en 1366', ['#wh-root .itp-rbtn']);
  await shot(page, 'items-places-en-1366.png');
  await openSheet(page);
  const sheet = await text(page, '#wh-root');
  for (const s of ['Place minimums', 'Same for all', 'Company-wide level', 'Automatic', '“To buy” looks at all our places together', 'With today’s numbers']) assert.ok(sheet.includes(s), s);
  await noSideways(page, 'the sheet, en 1366');
  await shot(page, 'items-places-sheet-en-1366.png');
  await page.click('#wh-root [data-wh-min-cancel]');
  await page.waitForSelector('#wh-root [data-wh-item-page]');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('on a phone (Arabic, 360): a card per place, the sheet in cards, never sideways, big enough to tap', async () => {
  const { ctx, page } = await open({ width: 360 });
  await posterPage(page);
  await page.waitForSelector(`#wh-root .itp-pcards [data-wh-pl-row="${nasr}"]`);
  for (const r of ['main', nasr, 'between', 'total']) assert.strictEqual(await page.locator(`#wh-root .itp-pcard[data-wh-pl-row="${r}"]`).count(), 1, r);
  assert.match(await text(page, `#wh-root .itp-pcard[data-wh-pl-row="${nasr}"]`), /رف 2-B/);
  await noSideways(page, 'the item, ar 360', ['#wh-root .itp-rbtn']);
  await shot(page, 'items-places-ar-360.png');
  await openSheet(page);
  await page.waitForSelector(`#wh-root [data-wh-mins] .itp-pcard[data-wh-pl-row="${nasr}"]`);
  await noSideways(page, 'the sheet, ar 360');
  await shot(page, 'items-places-sheet-ar-360.png');
  await page.click('#wh-root [data-wh-mins-close]');
  await page.waitForSelector('#wh-root [data-wh-item-page]');
  await page.click('#wh-root [data-wh-items-edit]');
  await page.waitForSelector('#wh-item-form [data-wh-f-locs]');
  await noSideways(page, 'the form, ar 360');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('a storekeeper without «يضيف ويعدّل الأصناف»: his place\'s row, no «حدود الأماكن»', async () => {
  const { ctx, page } = await open({ who: 'mahmoud' });
  await posterPage(page);
  await page.waitForSelector('#wh-root [data-wh-pl-row="main"]');
  assert.strictEqual(await page.locator('#wh-root [data-wh-items-mins]').count(), 0);
  assert.strictEqual(await page.locator(`#wh-root [data-wh-pl-row="${nasr}"]`).count(), 0, 'Main only: his place');
  assert.strictEqual(await page.locator('#wh-root [data-wh-value]').count(), 0, 'no money');
  assert.match(await text(page, '#wh-root [data-wh-pl-row="main"]'), /الحد ١٠/);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
