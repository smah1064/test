'use strict';

// «المخزن» → «ملصقات QR» in the browser against a real server (public/js/admin-warehouse-qr.js; picture wh-9; W-54,
// W-55): Management chooses stock items and their sizes × colours and how many labels of each, sees the sheet (name,
// size × colour, code, the QR), every QR on the page draws the server's text and reads back as it, prints the A4 sheet
// (21 to a page) and on a label printer (one sticker each) with every QR inside the print; too many copies is said;
// printing with nothing chosen is said; a note's labels (a receipt: one per piece); «جرّب المسح» and the chooser's
// scan; the storekeeper sees «ملصقات QR», Operations (no «يطبع ملصقات QR») doesn't; on a phone nothing goes sideways
// and every button is at least 44 px; both languages; no page or console errors.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const labelsLib = require('../../src/wh-labels');

const SHOTS = process.env.WH_SHOTS || '';
// (The page's own helpers, to read a QR drawn on the page back into its modules.)
const Q = (() => {
  const read = (f) => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const window = {};
  const ctx = { window, Intl, Date, Math, JSON, Number, String, Object, Array, Set, Map, encodeURIComponent, decodeURIComponent };
  vm.runInNewContext(read('public/vendor/qrcode-generator-1.4.4.js'), ctx);
  window.qrcode = ctx.qrcode;
  vm.runInNewContext(read('public/js/admin-warehouse-qr.js'), ctx);
  return window.AdminWarehouseQr.helpers;
})();
const plain = (x) => JSON.parse(JSON.stringify(x));

let srv;
let browser;
let token;
let sup;
const ids = {};
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
async function addMember(username, roles) {
  const r = await asOwner('/api/admin/staff', 'POST', { name: username === 'mahmoud' ? 'محمود حسن' : 'كريم عادل', username, roles });
  const res = await post('/api/admin/setup', { token: new URL(r.setupLink).searchParams.get('setup'), password: `${username}-long-password` });
  assert.strictEqual(res.status, 200);
}

test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  sup = (await asOwner('/api/admin/parties', 'POST', { name: 'مصنع الأمل للتيشرتات' })).id;
  const tee = await asOwner('/api/admin/warehouse/items', 'POST', { name: 'تيشيرت قطن سادة', unit: 'piece', kind: 'blank', productId: 'tshirt', lowAt: 3, suppliers: [{ partyId: sup, price: 95 }] });
  const mug = await asOwner('/api/admin/warehouse/items', 'POST', { name: 'مج سيراميك', unit: 'piece', kind: 'blank', productId: 'mug', suppliers: [{ partyId: sup, price: 36 }] });
  const film = await asOwner('/api/admin/warehouse/items', 'POST', { name: 'فيلم DTF رول ٦٠ سم', unit: 'roll', kind: 'supply', suppliers: [{ partyId: sup, price: 900 }] });
  Object.assign(ids, { tee: tee.item, mug: mug.item, film: film.item });
  const lines = [];
  for (const it of [tee.item, mug.item, film.item]) for (const l of it.lines) lines.push({ materialId: it.id, variantId: l.id, counted: 5 });
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines });
  await addMember('mahmoud', ['warehouse']);
  await addMember('karim', ['operations']);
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
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
  await page.goto(`${srv.base}/admin`);
  if (who !== 'owner') await page.fill('#username', who);
  await page.fill('#password', who === 'owner' ? 'secret' : `${who}-long-password`);
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'warehouse');
  await page.waitForSelector('#wh-root .parts');
  return { ctx, page };
}
const shot = async (page, name) => {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true, style: '#toast-root{display:none!important}' }); // (without the toasts)
};
async function goQr(page) {
  await page.click('#wh-root [data-wh-view="qr"]');
  await page.waitForSelector('#wh-root .wh-qr');
}
const labelsOnPage = (page, scope = '#wh-root .wh-qr-sheet') => page.$$eval(`${scope} [data-wh-qr-label]`, (els) => els.map((e) => ({ qr: e.dataset.qr, svg: e.querySelector('svg').outerHTML, name: e.querySelector('b').textContent, code: (e.querySelector('code') || {}).textContent || '' })));
async function phoneChecks(page, where) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 1, `${where}: ${wide}px sideways`);
  const small = await page.$$eval('#wh-root .wh-body button, #wh-root .wh-body input:not([type=hidden]), #wh-root .wh-body select', (els) => els.filter((e) => e.offsetParent && !e.classList.contains('wchip') && !e.classList.contains('btn-link') && !(e.closest('.wfind') && e.closest('.wfind').getBoundingClientRect().height >= 43.5) && e.getBoundingClientRect().height < 43.5).map((e) => `${e.tagName}.${e.className} ${Math.round(e.getBoundingClientRect().height)}`));
  assert.deepStrictEqual(small, [], `${where}: under 44 px`);
}

test('Management: choose items, the sheet as in the picture, every QR reads back as the server\'s text, print A4 and on a label printer', async () => {
  const { ctx, page } = await open();
  await goQr(page);
  // Nothing chosen yet: the list to choose from is open.
  await page.waitForSelector('#wh-root .wh-qr-pick');
  assert.match(await page.textContent('#wh-root .wh-qr-sheetcard h2'), /ورقة ملصقات/);
  assert.match(await page.textContent('#wh-root .wh-qr-sheetcard h2 small'), /٢١ ملصق \(٣ × ٧\)/);
  // Printing with nothing chosen says so.
  await page.click('#wh-root [data-wh-qr-print]');
  await page.waitForFunction(() => /اختار الأصناف الأول/.test(document.querySelector('#toast-root') ? document.querySelector('#toast-root').textContent : ''));
  // The search finds the T-shirt by name; its sizes × colours open; three are picked, 2 labels each.
  await page.fill('#wh-root [data-wh-qr-find]', 'تيشي');
  await page.waitForFunction(() => document.querySelectorAll('#wh-root [data-wh-qr-row]').length === 1);
  assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.matches('[data-wh-qr-find]')), true, 'the search box keeps its focus');
  await page.click(`#wh-root [data-wh-qr-exp="${ids.tee.id}"]`);
  for (const v of ['white|M', 'white|L', 'black|M']) await page.click(`#wh-root [data-wh-qr-line="${ids.tee.id}"][data-v="${v}"]`);
  await page.waitForSelector(`#wh-root [data-wh-qr-copies="${ids.tee.id}"]`);
  assert.match(await page.textContent(`#wh-root [data-wh-qr-row="${ids.tee.id}"]`), /٣ من ٤٢ مقاس ولون/);
  // Too many: said, and 50 kept.
  await page.fill(`#wh-root [data-wh-qr-copies="${ids.tee.id}"]`, '80');
  await page.waitForFunction(() => /٥٠ ملصق بالكتير/.test(document.querySelector('#wh-root [data-wh-qr-msg]').textContent));
  assert.match(await page.textContent('#wh-root [data-wh-qr-total]'), /١٥٠ ملصق/);
  await page.fill(`#wh-root [data-wh-qr-copies="${ids.tee.id}"]`, '٢');
  await page.waitForFunction(() => /^٦ ملصق/.test(document.querySelector('#wh-root [data-wh-qr-total]').textContent));
  assert.strictEqual(await page.textContent('#wh-root [data-wh-qr-msg]'), '');
  // The film (one line) and the mug (both sizes), 1 each.
  await page.fill('#wh-root [data-wh-qr-find]', '');
  await page.waitForFunction(() => document.querySelectorAll('#wh-root [data-wh-qr-row]').length === 3);
  await page.click(`#wh-root [data-wh-qr-item="${ids.film.id}"]`);
  await page.click(`#wh-root [data-wh-qr-item="${ids.mug.id}"]`);
  await page.waitForFunction(() => /^٩ ملصق/.test(document.querySelector('#wh-root [data-wh-qr-total]').textContent));
  await page.click('#wh-root [data-wh-qr-done]');
  await page.waitForSelector('#wh-root .wh-qr-sheet');
  const shown = await labelsOnPage(page);
  assert.strictEqual(shown.length, 9);
  // The same labels as the server gives, in the order chosen.
  const want = [];
  want.push(...(await asOwner(`/api/admin/warehouse/labels?materialId=${ids.tee.id}&variantId=${encodeURIComponent('white|M')}&variantId=${encodeURIComponent('white|L')}&variantId=${encodeURIComponent('black|M')}&copies=2`)).labels);
  want.push(...(await asOwner(`/api/admin/warehouse/labels?materialId=${ids.film.id}`)).labels);
  want.push(...(await asOwner(`/api/admin/warehouse/labels?materialId=${ids.mug.id}`)).labels);
  assert.deepStrictEqual(shown.map((l) => l.qr), want.map((l) => l.qr));
  assert.strictEqual(shown[0].qr, labelsLib.qrText(ids.tee.id, 'white|M'));
  assert.deepStrictEqual(shown.map((l) => l.code), want.map((l) => l.code));
  assert.ok(shown[0].code && /^\d{4}-\d{2}-\d{2}$/.test(shown[0].code), 'the product code');
  assert.strictEqual(shown[0].name, `${want[0].name} ${want[0].line}`);
  // Every QR on the page is the server's text: its modules are the ones the QR library makes for it (read back by
  // test/wh-ui-qr.test.js's own reader).
  for (const l of shown) assert.deepStrictEqual(plain(Q.svgModules(l.svg)), plain(Q.qrModules(l.qr)), l.qr);
  assert.match(await page.textContent('#wh-root [data-wh-qr-cap]'), /٩ من ٢١، والباقي فاضي للطبعة الجاية/);
  // The phone reads the first label.
  assert.match(await page.textContent('#wh-root [data-wh-qr-res]'), /اتقرى/);
  assert.match(await page.textContent('#wh-root [data-wh-qr-res]'), /تيشيرت قطن سادة، أبيض M/);
  await shot(page, 'qr-ar-1366');
  // Print the A4 sheet: one page, every label and its QR inside.
  await page.click('#wh-root [data-wh-qr-print]');
  const frame = await page.waitForSelector('iframe.wh-print-frame', { state: 'attached' });
  const doc = await frame.contentFrame();
  await doc.waitForSelector('.qp-lab');
  const printed = await doc.$$eval('.qp-lab', (els) => els.map((e) => ({ qr: e.dataset.qr, svg: e.querySelector('svg.qr') ? e.querySelector('svg.qr').outerHTML : '' })));
  assert.deepStrictEqual(printed.map((l) => l.qr), want.map((l) => l.qr));
  for (const l of printed) assert.deepStrictEqual(plain(Q.svgModules(l.svg)), plain(Q.qrModules(l.qr)), `printed ${l.qr}`);
  assert.strictEqual(await doc.$$eval('.qp-page', (x) => x.length), 1);
  assert.match(await doc.$eval('style', (s) => s.textContent), /@page\{size:A4/);
  if (SHOTS) {
    // (The printed sheet as the printer gets it: the print page's own HTML made into an A4 PDF.)
    const html = await doc.evaluate(() => document.documentElement.outerHTML);
    const p2 = await ctx.newPage();
    await p2.goto(`${srv.base}/admin`);
    await p2.setContent(html, { waitUntil: 'load' });
    await p2.pdf({ path: path.join(SHOTS, 'qr-print-a4.pdf'), preferCSSPageSize: true, printBackground: true });
    await p2.close();
  }
  // (The label is 63.5 mm wide on the page: three to a row.)
  const box = await doc.$eval('.qp-lab', (e) => e.getBoundingClientRect().width);
  assert.ok(Math.abs(box - 240) < 3, `${box}px`);
  await page.evaluate(() => document.querySelectorAll('iframe.wh-print-frame').forEach((f) => f.remove()));
  // A label printer: one sticker each, 50×30 mm.
  await page.click('#wh-root [data-wh-qr-paper="roll"]');
  assert.match(await page.textContent('#wh-root [data-wh-qr-cap]'), /٩ ملصق، كل واحد على ملصق لوحده/);
  await page.click('#wh-root [data-wh-qr-print]');
  const f2 = await (await page.waitForSelector('iframe.wh-print-frame', { state: 'attached' })).contentFrame();
  await f2.waitForSelector('.qp-lab');
  assert.strictEqual(await f2.$$eval('.qp-roll .qp-page', (x) => x.length), 9);
  assert.strictEqual(await f2.$$eval('.qp-lab svg.qr', (x) => x.length), 9);
  assert.match(await f2.$eval('style', (s) => s.textContent), /@page\{size:50mm 30mm/);
  await page.evaluate(() => document.querySelectorAll('iframe.wh-print-frame').forEach((f) => f.remove()));
  await page.click('#wh-root [data-wh-qr-paper="a4"]');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('a receipt note\'s labels (one per piece that arrived); «جرّب المسح» and the chooser\'s scan', async () => {
  const note = (await asOwner('/api/admin/warehouse/receipts', 'POST', { partyId: sup, lines: [{ materialId: ids.tee.id, variantId: 'navy|L', qty: 4 }, { materialId: ids.film.id, variantId: '', qty: 2 }] })).note;
  const { ctx, page } = await open({ lang: 'en' });
  await goQr(page);
  await page.evaluate(([id, no]) => window.AdminWarehouse.open('qr', { noteId: id, noteNo: no }), [note.id, note.no]);
  await page.waitForFunction(() => document.querySelectorAll('#wh-root .wh-qr-sheet [data-wh-qr-label]').length === 6);
  assert.match(await page.textContent('#wh-root .wh-qr-sheetcard .rule'), new RegExp(`Labels for note ${note.no}`));
  const shown = await labelsOnPage(page);
  assert.deepStrictEqual(shown.map((l) => l.qr), [...Array(4).fill(labelsLib.qrText(ids.tee.id, 'navy|L')), ...Array(2).fill(labelsLib.qrText(ids.film.id, ''))]);
  assert.match(shown[0].name, /navy L/i, 'the labels in the screen\'s language');
  // Try a scan: the code typed picks the line, and the phone shows it.
  const code = ids.tee.lines.find((l) => l.id === 'black|L').code;
  await page.click('#wh-root [data-wh-qr-try]');
  await page.waitForSelector('dialog.wh-scan[open]');
  await page.fill('dialog.wh-scan #wh-scan-q', code);
  await page.waitForSelector('dialog.wh-scan [data-wh-pick]');
  await page.click('dialog.wh-scan [data-wh-pick]');
  await page.waitForFunction((c) => (document.querySelector('#wh-root [data-wh-qr-res]') || {}).textContent.includes(c), code);
  const res = await page.textContent('#wh-root [data-wh-qr-res]');
  assert.match(res, /Picked/);
  assert.match(res, /black L/i);
  const phoneSvg = await page.$eval('#wh-root .phone .lbl svg', (s) => s.outerHTML);
  assert.deepStrictEqual(plain(Q.svgModules(phoneSvg)), plain(Q.qrModules(labelsLib.qrText(ids.tee.id, 'black|L'))));
  // Other items: the chooser, and its scan adds a line (a label's QR, as the camera reads it).
  await page.click('#wh-root [data-wh-qr-other]');
  await page.waitForSelector('#wh-root .wh-qr-pick');
  await page.click('#wh-root [data-wh-qr-scan]');
  await page.waitForSelector('dialog.wh-scan[open]');
  await page.fill('dialog.wh-scan #wh-scan-q', labelsLib.qrText(ids.mug.id, ids.mug.lines[0].id));
  await page.waitForSelector('dialog.wh-scan', { state: 'detached' });
  await page.waitForFunction(() => /Added/.test(document.querySelector('#toast-root').textContent));
  assert.match(await page.textContent('#wh-root [data-wh-qr-total]'), /^1 labels chosen/);
  await page.click('#wh-root [data-wh-qr-done]');
  await page.waitForFunction(() => document.querySelectorAll('#wh-root .wh-qr-sheet [data-wh-qr-label]').length === 1);
  assert.match(await page.textContent('#wh-root [data-wh-qr-cap]'), /1 of 21 · the rest stay blank/);
  // English, as in the picture.
  assert.match(await page.textContent('#wh-root .wh-qr-scancard'), /Scanning with a phone/);
  assert.match(await page.textContent('#wh-root .wh-qr-scancard'), /The camera opens from the “Scan” button/);
  await shot(page, 'qr-en-1366');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the storekeeper prints labels; Operations (no «يطبع ملصقات QR») has no «ملصقات QR»; on a phone nothing goes sideways', async () => {
  {
    const { ctx, page } = await open({ who: 'mahmoud', width: 360 });
    await goQr(page);
    await page.waitForSelector('#wh-root .wh-qr-pick');
    await phoneChecks(page, 'the chooser 360');
    await page.click(`#wh-root [data-wh-qr-exp="${ids.tee.id}"]`);
    await page.click(`#wh-root [data-wh-qr-line="${ids.tee.id}"][data-v="white|S"]`);
    await page.click(`#wh-root [data-wh-qr-item="${ids.film.id}"]`);
    await phoneChecks(page, 'the chooser, open, 360');
    await page.click('#wh-root [data-wh-qr-done]');
    await page.waitForFunction(() => document.querySelectorAll('#wh-root .wh-qr-sheet [data-wh-qr-label]').length === 2);
    await phoneChecks(page, 'the sheet 360');
    // (One label to a row on a phone, as the picture.)
    const cols = await page.$$eval('#wh-root .wh-qr-sheet [data-wh-qr-label]', (els) => new Set(els.map((e) => Math.round(e.getBoundingClientRect().left))).size);
    assert.strictEqual(cols, 1);
    await shot(page, 'qr-ar-360');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
  {
    const { ctx, page } = await open({ who: 'karim' });
    assert.strictEqual(await page.locator('#wh-root [data-wh-view="qr"]').count(), 0);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});
