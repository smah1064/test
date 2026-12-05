'use strict';

// «المخزن» → «التقارير» in the browser against a real server (public/js/admin-warehouse-rep.js; W-56 to W-60):
// Management sees the stock's value (= the server's whole, by kind, every item and its sizes × colours), one item's moves
// over a period and by kind of note, the printers & workshops' losses (spoiled, missing, and who pays for them),
// slow-moving lines by days, the month-end count sheet (blind); each prints with its table inside; an error from the
// server is said in the card; the storekeeper has no stock value and no money anywhere; on a phone nothing goes
// sideways and every button is at least 44 px; both languages; no page or console errors.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { wholePage } = require('./wh-shot'); // (the docs' pictures)

const SHOTS = process.env.WH_SHOTS || '';
const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
let srv;
let browser;
let token;
const ids = {};
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
/** A paid mug order (as test/wh-workshops.test.js). */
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
  // (Orders here skip the proof approval, as the server tests' orders do.)
  srv = await startServer({ requireApproval: false });
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  const sup = (await asOwner('/api/admin/parties', 'POST', { name: 'مصنع الأمل للتيشرتات' })).id;
  const house = await asOwner('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01012345678' });
  ids.house = house.id;
  const tee = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'تيشيرت قطن سادة', unit: 'piece', kind: 'blank', productId: 'tshirt', lowAt: 3, suppliers: [{ partyId: sup, price: 95 }] })).item;
  const mug = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'مج سيراميك', unit: 'piece', kind: 'blank', productId: 'mug', suppliers: [{ partyId: sup, price: 36 }] })).item;
  const film = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'فيلم DTF رول ٦٠ سم', unit: 'roll', kind: 'supply', suppliers: [{ partyId: sup, price: 900 }] })).item;
  Object.assign(ids, { tee, mug, film, sup });
  const lines = [];
  for (const l of tee.lines) lines.push({ materialId: tee.id, variantId: l.id, counted: ['white|M', 'black|L'].includes(l.id) ? 10 : 0 });
  for (const l of mug.lines) lines.push({ materialId: mug.id, variantId: l.id, counted: 12 });
  lines.push({ materialId: film.id, variantId: '', counted: 3 });
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines });
  await asOwner('/api/admin/warehouse/receipts', 'POST', { partyId: sup, lines: [{ materialId: tee.id, variantId: 'white|M', qty: 20 }] });
  // A mug handed to Al Nour and back: 1 good, 1 spoiled, 1 missing (the gap charged to Al Nour as the return is saved:
  // no printing in house, picture 4a).
  await asOwner('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: mug.id, qty: 1 }] });
  const order = await mugOrder();
  const vid = mug.lines.find((l) => l.colorId === 'white').id;
  const ho = (await asOwner('/api/admin/warehouse/handovers', 'POST', { itemId: order.items[0].id, houseId: house.id, lines: [{ materialId: mug.id, variantId: vid, qty: 3 }] })).note;
  await asOwner(`/api/admin/warehouse/handovers/${ho.id}/back`, 'POST', { lines: [{ materialId: mug.id, variantId: vid, good: 1, spoiled: 1, missing: 1 }] });
  // The film has sat on the shelf since August (a state the screens can't make now: its lots dated back).
  srv.store.mutate((db) => { for (const l of db.stockLots) if (l.materialId === film.id) { l.date = '2026-08-01'; l.createdAt = '2026-08-01T09:00:00.000Z'; } });
  const r = await asOwner('/api/admin/staff', 'POST', { name: 'محمود حسن', username: 'mahmoud', roles: ['warehouse'] });
  assert.strictEqual((await post('/api/admin/setup', { token: new URL(r.setupLink).searchParams.get('setup'), password: 'mahmoud-long-password' })).status, 200);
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
  await page.click('#wh-root [data-wh-view="rep"]');
  await page.waitForSelector('#wh-root .wh-rep .wh-rep-body');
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
const rowsOf = (page) => page.$$eval('#wh-root .wh-rep-body table.wt tbody tr', (trs) => trs.map((tr) => [...tr.children].map((td) => td.textContent.trim())));
async function phoneChecks(page, where) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 1, `${where}: ${wide}px sideways`);
  const small = await page.$$eval('#wh-root .wh-body button, #wh-root .wh-body input:not([type=hidden]), #wh-root .wh-body select', (els) => els.filter((e) => e.offsetParent && !e.classList.contains('wchip') && !e.classList.contains('btn-link') && e.getBoundingClientRect().height < 43.5).map((e) => `${e.tagName}.${e.className} ${Math.round(e.getBoundingClientRect().height)}`));
  assert.deepStrictEqual(small, [], `${where}: under 44 px`);
}

test('Management: the stock\'s value (= the server\'s whole), every item\'s sizes × colours; printed', async () => {
  const { ctx, page } = await open();
  const chips = await page.$$eval('#wh-root .wh-rep-chips [data-wh-rep]', (b) => b.map((x) => x.dataset.whRep));
  assert.deepStrictEqual(chips, ['value', 'moves', 'ws', 'slow', 'sheet']);
  await page.waitForSelector('#wh-root [data-wh-rep-card="value"] table.wt');
  const api = await asOwner('/api/admin/warehouse/reports/value');
  const money = (v) => page.evaluate((x) => window.POD.money(x), v);
  const nums = await page.textContent('#wh-root [data-wh-rep-card="value"] .wnums');
  assert.ok(nums.includes(await money(api.total.all.value)), `${nums} has ${api.total.all.value}`);
  assert.match(await page.textContent('#wh-root [data-wh-rep-card="value"] h2'), /قيمة المخزون/);
  const rows = await rowsOf(page);
  assert.strictEqual(rows.length, api.items.length);
  assert.ok(rows[0][0].includes(api.items[0].name), 'the most value first');
  // The T-shirt's sizes × colours open under it.
  await page.click(`#wh-root [data-wh-rep-open="${ids.tee.id}"]`);
  await page.waitForSelector('#wh-root tr.wh-rep-sub');
  const tee = api.items.find((i) => i.materialId === ids.tee.id);
  assert.strictEqual(await page.$$eval('#wh-root tr.wh-rep-sub', (x) => x.length), tee.lines.length);
  assert.match(await page.textContent('#wh-root tr.wh-rep-sub'), /أبيض M/);
  await shot(page, 'rep-value-ar-1366');
  const doc = await printed(page);
  assert.match(await doc.textContent('.wh-rep-print .ph'), /قيمة المخزون/);
  assert.ok((await doc.$$eval('table.wt tbody tr', (x) => x.length)) >= api.items.length + tee.lines.length, 'every item and its lines printed');
  assert.ok((await doc.textContent('table.wt tfoot')).includes(await money(api.total.all.value)));
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('one item\'s moves by period and kind of note; the workshops\' losses; slow-moving; the count sheet (blind); each printed; an error said', async () => {
  const { ctx, page } = await open({ lang: 'en' });
  await report(page, 'moves');
  await page.selectOption('#wh-root [data-wh-rep-mid]', ids.tee.id);
  await page.waitForFunction((id) => document.querySelector('#wh-root [data-wh-rep-mid]').value === id && document.querySelector('#wh-root [data-wh-rep-card="moves"] table.wt'), ids.tee.id);
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
  const api = await asOwner(`/api/admin/warehouse/reports/moves?materialId=${ids.tee.id}&from=${today.slice(0, 8)}01&to=${today}`);
  let rows = await rowsOf(page);
  assert.strictEqual(rows.length, api.moves.length);
  assert.ok(api.moves.length >= 3, 'the first count of two lines and the receipt');
  assert.match(await page.textContent('#wh-root [data-wh-rep-card="moves"] .wnums'), new RegExp(`\\+${api.totalIn}`));
  const receipt = rows.find((r) => /Received/.test(r[2]));
  assert.ok(receipt && /^\+20$/.test(receipt[4]), `${receipt}`);
  assert.ok(receipt[1].startsWith('IN-'), 'with its note');
  assert.ok(rows[rows.length - 1][5].includes(String(api.heldAfter)), 'what we held at the end');
  assert.ok(rows[0].length === 7, 'Management sees the cost');
  // A kind of note: counts only.
  await page.selectOption('#wh-root [data-wh-rep-kind]', 'count');
  await page.waitForFunction(() => /moves shown/.test(document.querySelector('#wh-root [data-wh-rep-card="moves"]').textContent));
  rows = await rowsOf(page);
  assert.strictEqual(rows.length, api.moves.filter((m) => m.kind === 'count').length);
  assert.ok(rows.every((r) => /Count/.test(r[2])));
  let doc = await printed(page);
  assert.match(await doc.textContent('.ph'), /تيشيرت قطن سادة · .+ · Counts/);
  assert.strictEqual(await doc.$$eval('table.wt tbody tr', (x) => x.length), rows.length);
  // A period with nothing in it.
  await page.fill('#wh-root [data-wh-rep-from]', '2026-01-01');
  await page.fill('#wh-root [data-wh-rep-to]', '2026-01-31');
  await page.waitForFunction(() => /No moves in this period/.test(document.querySelector('#wh-root [data-wh-rep-card="moves"]').textContent));
  await page.fill('#wh-root [data-wh-rep-from]', `${today.slice(0, 8)}01`);
  await page.fill('#wh-root [data-wh-rep-to]', today);
  await page.waitForFunction(() => document.querySelector('#wh-root [data-wh-rep-card="moves"] table.wt'));

  // The printers & workshops' losses.
  await report(page, 'ws');
  rows = await rowsOf(page);
  assert.strictEqual(rows.length, 1);
  assert.match(rows[0][0], /مطبعة النور/);
  assert.deepStrictEqual(rows[0].slice(1, 7), ['3', '1', '0', '1', '1', '0']);
  assert.match(rows[0][7], /66\.7%/);
  // (Who pays for the 2 lost: Al Nour, charged as the return was saved, 2 × EGP 36; nothing waits for Management.)
  const losses = (await asOwner('/api/admin/warehouse/reports/workshops')).houses[0];
  assert.deepStrictEqual([losses.charged, losses.chargedCost, losses.wasted, losses.gapWaiting], [2, 72, 0, 0]);
  assert.match(rows[0][8], /paid 2 ?EGP\s72$/);
  assert.doesNotMatch(rows[0][8], /waiting|Our waste/);
  doc = await printed(page);
  assert.match(await doc.textContent('table.wt tbody'), /مطبعة النور/);

  // Slow-moving: the film since August, by 60 days; none by 365.
  await report(page, 'slow');
  rows = await rowsOf(page);
  assert.strictEqual(rows.length, 1);
  assert.match(rows[0][0], /فيلم DTF/);
  assert.match(rows[0][4], /Never/);
  await page.click('#wh-root [data-wh-rep-days="365"]');
  await page.waitForFunction(() => /Nothing slow/.test(document.querySelector('#wh-root [data-wh-rep-card="slow"]').textContent));
  await page.click('#wh-root [data-wh-rep-days="60"]');
  await page.waitForSelector('#wh-root [data-wh-rep-card="slow"] table.wt');

  // The count sheet: every line to count, nothing expected written.
  await report(page, 'sheet');
  const sheet = await asOwner('/api/admin/warehouse/reports/count-sheet');
  rows = await rowsOf(page);
  assert.strictEqual(rows.length, sheet.lines.length);
  assert.ok(rows.every((r) => r[5] === '' && r[6] === ''), 'blind: the counted column is empty');
  assert.match(await page.textContent('#wh-root [data-wh-rep-card="sheet"]'), /A blind count/);
  doc = await printed(page);
  assert.strictEqual(await doc.$$eval('table.wh-rep-sheet tbody tr', (x) => x.length), sheet.lines.length);
  assert.match(await doc.textContent('.wh-rep-sig'), /Counted by.*Checked by/);
  await shot(page, 'rep-sheet-en-1366');

  // The server's error, said in the card.
  await page.route('**/api/admin/warehouse/reports/slow*', (r) => r.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ error: 'The server tripped (test).' }) }));
  await report(page, 'slow');
  assert.match(await page.textContent('#wh-root [data-wh-rep-card="slow"] .rule.bad'), /The server tripped/);
  await page.unroute('**/api/admin/warehouse/reports/slow*');
  assert.deepStrictEqual(page.errors.filter((e) => !/500/.test(e)), []);
  await ctx.close();
});

test('the storekeeper: no stock value and no money; on a phone nothing goes sideways', async () => {
  const { ctx, page } = await open({ who: 'mahmoud', width: 360 });
  const chips = await page.$$eval('#wh-root .wh-rep-chips [data-wh-rep]', (b) => b.map((x) => x.dataset.whRep));
  assert.deepStrictEqual(chips, ['moves', 'ws', 'slow', 'sheet'], 'no stock value without its tick (W-56)');
  await page.waitForSelector('#wh-root [data-wh-rep-card="moves"] table.wt');
  const head = await page.$$eval('#wh-root [data-wh-rep-card="moves"] table.wt thead th', (x) => x.length);
  assert.strictEqual(head, 6, 'no cost column');
  assert.doesNotMatch(await page.textContent('#wh-root .wh-rep-body'), /ج\.م/);
  await phoneChecks(page, 'moves 360');
  await shot(page, 'rep-moves-ar-360');
  for (const r of ['ws', 'slow', 'sheet']) {
    await report(page, r);
    await phoneChecks(page, `${r} 360`);
    assert.doesNotMatch(await page.textContent('#wh-root .wh-rep-body'), /ج\.م/);
  }
  await shot(page, 'rep-sheet-ar-360');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('#282 F23: in English at 1366 every report fits the screen for Management (nothing sideways), with one place and with three; the item card at 360 too', async () => {
  const sideways = async (page, where) => {
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const culprits = wide > 1 ? await page.$$eval('#wh-root *', (els) => els.filter((e) => e.getBoundingClientRect().right > document.documentElement.clientWidth + 1).slice(0, 5).map((e) => `${e.tagName}.${e.className}`)) : [];
    assert.ok(wide <= 1, `${where}: ${wide}px sideways (${culprits.join(', ')})`);
  };
  for (const more of [false, true]) {
    if (more) {
      // Two more places with long English names, and pieces on the way between two of them: the value report's
      // columns (a column per place, «في الطريق», «عند المطابع والورش», the total) were 103 px wider than 1366.
      const a = await asOwner('/api/admin/warehouse/places', 'POST', { name: 'Nasr City branch store and showroom', address: '12 Abbas El Akkad St' });
      await asOwner('/api/admin/warehouse/places', 'POST', { name: 'Sheikh Zayed warehouse number two', address: 'Beverly Hills' });
      const main = a.list.find((x) => x.production).id;
      await asOwner('/api/admin/warehouse/transfers', 'POST', { from: main, to: a.added, lines: [{ materialId: ids.tee.id, variantId: 'white|M', qty: 2 }] });
    }
    const { ctx, page } = await open({ lang: 'en' });
    for (const id of ['value', 'moves', 'ws', 'slow', 'sheet']) {
      if (!(await page.$(`#wh-root [data-wh-rep="${id}"]`))) continue;
      await report(page, id);
      await sideways(page, `${more ? 'three places' : 'one place'}, ${id}`);
    }
    if (more) {
      // (The table fits first: a column's name breaks between its words; it scrolls inside its card only past that.)
      await report(page, 'value');
      const fits = await page.$$eval('#wh-root [data-wh-rep-card="value"] .wh-rep-sec table.wt', (ts) => ts.map((x) => Math.round(x.getBoundingClientRect().width - x.parentElement.clientWidth)));
      assert.ok(fits.length === 2 && fits.every((d) => d <= 1), `the value tables fit their card: ${fits}`);
    }
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
  // The item card on a phone, in English, with the three places.
  const { ctx, page } = await open({ lang: 'en', width: 360 });
  await page.click('#wh-root [data-wh-view="items"]');
  await page.click(`#wh-root [data-wh-item="${ids.tee.id}"]`);
  await page.waitForSelector('#wh-root .itp-pcards');
  await sideways(page, 'the item card at 360');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
