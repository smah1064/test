'use strict';

// #286 (cards 4, 21 and 23, owner's yes 4 Dec): several pieces ticked in «الإنتاج» → «مستني يتبعت» and sent together, in
// the browser against a real server. Management, no blanks of ours (no recipe yet): two mugs of one order ticked, the bar
// «قطعتين متعلّمين · شيل العلامات · ابعتهم مع بعض», one panel listing both, the printers and workshops, one file group
// per piece, one day, one line per piece in the blanks block, sent by one WhatsApp message, the result card. One
// ticked: today's single send. Operations with blanks of ours (card 23): one slip for both, waiting for the storekeeper,
// the button and the result card say so. A phone in English: nothing sideways. Screenshots: PICK_SHOTS=<dir>.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.PICK_SHOTS || '';
const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
let srv;
let browser;
let token;
let houseId;
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
async function mugDesign(text, extra = {}) {
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text }] } } }, ...extra })).json();
  for (const name of r.files) {
    const data = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.endsWith('-print.png') ? await art(2590, 1049) : await art(60, 52);
    assert.strictEqual((await fetch(`${srv.base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: data })).status, 204);
  }
  assert.strictEqual((await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } })).status, 200);
  return r.id;
}
/** A paid order of `n` mugs: its items' ids. */
async function order(n) {
  const ids = [];
  for (let i = 0; i < n; i += 1) ids.push(await mugDesign(`Hi ${i}`));
  const q = await (await post('/api/cart/quote', { designIds: ids })).json();
  const o = await post('/api/orders', { customer: CUSTOMER, designIds: ids, expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return (await o.json()).items.map((x) => x.id);
}

test.before(async () => {
  srv = await startServer({ requireApproval: false });
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  houseId = (await asOwner('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01012345678' })).id;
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
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } window.open = () => null; }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
  await page.goto(`${srv.base}/admin`);
  if (who !== 'owner') await page.fill('#username', who);
  await page.fill('#password', who === 'owner' ? 'secret' : `${who}-long-password`);
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'queue');
  return { ctx, page };
}
const text = (page, sel) => page.textContent(sel).then((s) => s.replace(/[⁦-⁩]/g, '').replace(/\s+/g, ' ').trim());
const shot = async (page, name, sel = '#na-panel') => { if (SHOTS) await page.locator(sel).first().screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
/** The panel's printer picked and the day typed. */
async function pickHouseAndDay(page) {
  await page.waitForSelector(`#na-panel [data-send-card="${houseId}"]`);
  await page.click(`#na-panel [data-send-card="${houseId}"]`);
  await page.waitForFunction(() => document.querySelector('#na-panel [data-pick-house]:checked'));
  await page.fill('#na-panel [data-pick-due]', today);
  await page.dispatchEvent('#na-panel [data-pick-due]', 'change');
  await page.waitForFunction(() => document.querySelector('#na-panel [data-pick-go]') && !document.querySelector('#na-panel [data-pick-go]').disabled);
}

test('Management, no blanks of ours: two pieces ticked, one panel, one message, the result card', async () => {
  const ids = await order(2);
  const [solo] = await order(1);
  const { page } = await open();
  await page.waitForSelector(`[data-job-row="${ids[0]}"] [data-pick]`);
  assert.strictEqual(await page.locator('#pick-bar:not([hidden])').count(), 0, 'no bar before a tick');
  // One ticked: today's single send for it.
  await page.check(`[data-pick="${solo}"]`);
  assert.match(await text(page, '#pick-bar'), /شغلانة واحدة متعلّمة/); // (#358: a ticked row is a «شغلانة»)
  await page.click('[data-pick-send]');
  await page.waitForSelector(`#na-panel [data-send-panel="${solo}"]`);
  await page.click('#na-panel [data-panel-close]');
  await page.click('[data-pick-clear]');
  await page.waitForSelector('#pick-bar', { state: 'hidden' });
  assert.strictEqual(await page.locator('[data-pick]:checked').count(), 0, '«شيل العلامات» clears them');
  // Two ticked.
  for (const id of ids) await page.check(`[data-pick="${id}"]`);
  const bar = await text(page, '#pick-bar');
  assert.match(bar, /شغلانتين متعلّمين/);
  assert.match(bar, /شيل العلامات/);
  assert.match(bar, /ابعتهم مع بعض/);
  const tick = await page.$eval(`[data-job-row="${ids[0]}"] .q-tick`, (el) => { const r = el.getBoundingClientRect(); const b = el.querySelector('input').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), Math.round(b.width)]; });
  assert.deepStrictEqual(tick, [44, 44, 22], 'a 44 px target around a 22 px box');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'list-ar-1366.png') });
  await page.click('[data-pick-send]');
  await page.waitForSelector('#na-panel.na-panel-pick');
  const head = await text(page, '#na-panel .na-panel-head');
  assert.match(head, /ابعت شغلانتين لمطبعة أو ورشة واحدة/);
  assert.match(head, /٢ من ٢ منتجات/);
  assert.strictEqual(await page.locator('#na-panel [data-pick-row]').count(), 2, 'the ticked pieces listed');
  assert.strictEqual(await page.locator('#na-panel [data-pick-files]').count(), 2, 'one file group per piece');
  assert.strictEqual(await page.locator('#na-panel [data-pick-blank]').count(), 2, 'one blanks line per piece');
  assert.match(await text(page, '#na-panel [data-whs="pick"]'), /مج سيراميك: مفيش خامة سادة من مخزننا رايحة معاها/);
  assert.match(await text(page, '#na-panel [data-pick-go]'), /اختار المطبعة|اختار/);
  await pickHouseAndDay(page);
  assert.match(await text(page, '#na-panel [data-pick-go]'), /^إرسال$/);
  // Every file of a piece off: the send button off, as today.
  const first = `#na-panel [data-pick-files="${ids[0]}"] input:checked`;
  const was = await page.$$eval(first, (xs) => xs.map((x) => x.value));
  for (const v of was) { await page.uncheck(`#na-panel [data-pick-files="${ids[0]}"] input[value="${v}"]`); }
  assert.ok(await page.$eval('#na-panel [data-pick-go]', (b) => b.disabled), 'a piece with no file: not ready');
  for (const v of was) { await page.check(`#na-panel [data-pick-files="${ids[0]}"] input[value="${v}"]`); }
  await page.fill('#na-panel [data-pick-note]', 'بالراحة عليها');
  await shot(page, 'panel-ar-1366');
  await page.click('#na-panel [data-pick-go]');
  await page.waitForSelector('#na-panel [data-pick-done]');
  const done = await text(page, '#na-panel [data-pick-done]');
  assert.match(done, /اتبعتت شغلانتين لـمطبعة النور ✓/);
  assert.match(done, /على الواتساب/);
  for (const re of [/شوف/, /افتح واتساب تاني/, /اقفل/]) assert.match(done, re);
  assert.ok(await page.$eval('#na-panel .q-pick-form', (f) => f.disabled), 'the fields read-only');
  await shot(page, 'sent-ar-1366');
  const q = await asOwner('/api/admin/queue');
  for (const id of ids) {
    const it = q.printing.find((i) => i.id === id);
    assert.ok(it && it.house && it.house.houseId === houseId && it.house.due === today, 'at the printer with the agreed day');
    assert.strictEqual(it.sends.slice(-1)[0].batch, true);
  }
  await page.waitForSelector(`[data-job-row="${ids[0]}"] [data-pick]`, { state: 'detached' });
  await page.click('#na-panel [data-pick-done] [data-panel-close]');
  await page.waitForSelector('#na-panel', { state: 'detached' });
  assert.strictEqual(await page.locator('#pick-bar:not([hidden])').count(), 0, 'ticks and bar cleared');
  assert.deepStrictEqual(page.errors, []);
  await page.context().close();
});

test('Operations with blanks of ours (card 23): one slip for both pieces, waiting for the storekeeper', async () => {
  const sup = (await asOwner('/api/admin/parties', 'POST', { name: 'شركة النيل' })).id;
  const item = await asOwner('/api/admin/warehouse/items', 'POST', { name: 'مج سيراميك أبيض', unit: 'piece', kind: 'blank', productId: 'mug', suppliers: [{ partyId: sup, price: 36 }] });
  const mat = item.item.id;
  const vid = item.item.lines.find((l) => l.colorId === 'white').id;
  await asOwner('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: mat, qty: 1 }] });
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines: item.item.lines.map((l) => ({ materialId: mat, variantId: l.id, counted: l.id === vid ? 6 : 0 })) });
  const ids = await order(2);
  const { page } = await open({ who: 'karim' });
  for (const id of ids) { await page.waitForSelector(`[data-pick="${id}"]`); await page.check(`[data-pick="${id}"]`); }
  await page.click('[data-pick-send]');
  await page.waitForSelector('#na-panel.na-panel-pick');
  await pickHouseAndDay(page);
  const B = '#na-panel [data-whs="pick"]';
  await page.waitForSelector(`${B} [data-whs-q]`);
  const block = await text(page, B);
  for (const re of [/الخامة السادة اللي رايحة معاها/, /ابعت إيصال الخامة السادة مع الإرسال، وأمين/, /بيسلّم/, /على الإيصال/, /المجموع/]) assert.match(block, re);
  assert.strictEqual(await page.locator(`${B} [data-whs-q]`).count(), 2, 'one line per blank of each piece');
  assert.match(await text(page, '#na-panel [data-pick-go]'), /إرسال مع إيصال الخامة السادة \(قطعتين\)/);
  await shot(page, 'slip-ar-1366');
  await page.click('#na-panel [data-pick-go]');
  await page.waitForSelector('#na-panel [data-pick-done] [data-whs-print]');
  const done = await text(page, '#na-panel [data-pick-done]');
  assert.match(done, /اتبعتت شغلانتين/);
  assert.match(done, /اتعمل إيصال التسليم WS-\d+ مع الإرسال: قطعتين لـ ?مطبعة النور/);
  assert.match(done, /مستني/);
  const notes = (await asOwner('/api/admin/warehouse/workshops')).places;
  assert.ok(notes, 'the workshops page answers');
  await shot(page, 'slip-sent-ar-1366');
  // Management may hand blanks over: several pieces with blanks aren't drawn for them (c04c), so the first goes alone.
  const more = await order(2);
  const { page: own } = await open();
  for (const id of more) { await own.waitForSelector(`[data-pick="${id}"]`); await own.check(`[data-pick="${id}"]`); }
  await own.click('[data-pick-send]');
  await own.waitForSelector(`#na-panel [data-send-panel="${more[0]}"]`);
  assert.strictEqual(await own.locator(`[data-pick="${more[1]}"]:checked`).count(), 1, 'the other stays ticked');
  assert.deepStrictEqual(own.errors, []);
  await own.context().close();
  assert.deepStrictEqual(page.errors, []);
  await page.context().close();
});

test('a phone in English: the ticks, the bar and the panel, nothing sideways', async () => {
  const ids = await order(2);
  const { page } = await open({ who: 'karim', width: 360, lang: 'en' });
  for (const id of ids) { await page.waitForSelector(`[data-pick="${id}"]`); await page.check(`[data-pick="${id}"]`); }
  assert.match(await text(page, '#pick-bar'), /2 ticked/);
  assert.ok(await sideways(page) <= 1, 'the list: nothing sideways');
  const barBox = await page.$eval('#pick-bar', (el) => { const r = el.getBoundingClientRect(); return { bottom: r.bottom, h: window.innerHeight }; });
  assert.ok(barBox.bottom <= barBox.h, 'the bar on screen');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'list-en-360.png') });
  await page.click('[data-pick-send]');
  await page.waitForSelector('#na-panel.na-panel-pick');
  assert.match(await text(page, '#na-panel .na-panel-head'), /Send 2 jobs to one printer or workshop/);
  await pickHouseAndDay(page);
  assert.ok(await page.$eval('#na-panel', (el) => el.scrollWidth - el.clientWidth) <= 1, 'the panel: nothing sideways');
  await shot(page, 'panel-en-360');
  assert.deepStrictEqual(page.errors, []);
  await page.context().close();
});

test('#312: a piece of several colours and sizes is said by its colours alone, never as its first line\'s size with the whole count', async () => {
  const many = await mugDesign('Sizes', { productId: 'tshirt', color: 'white', size: 'S', quantities: [{ color: 'white', size: 'S', qty: 2 }, { color: 'black', size: 'M', qty: 3 }] });
  const one = await mugDesign('One', { productId: 'tshirt', color: 'white', size: 'L' });
  const q = await (await post('/api/cart/quote', { designIds: [many, one] })).json();
  const o = await post('/api/orders', { customer: CUSTOMER, designIds: [many, one], expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
  const ids = (await o.json()).items.map((x) => x.id);
  const { page } = await open({ who: 'karim' });
  for (const id of ids) { await page.waitForSelector(`[data-pick="${id}"]`); await page.check(`[data-pick="${id}"]`); }
  await page.click('[data-pick-send]');
  await page.waitForSelector('#na-panel.na-panel-pick');
  const row = await text(page, `#na-panel [data-pick-row="${ids[0]}"]`);
  assert.match(row, /أبيض، أسود، ٥ قطع/);
  assert.doesNotMatch(row, /أبيض، S|\bS\b|\bM\b/, 'no single size named');
  assert.doesNotMatch(await text(page, `#na-panel [data-pick-files="${ids[0]}"] .q-pick-fh`), /\bS\b|\bM\b/);
  assert.match(await text(page, `#na-panel [data-pick-row="${ids[1]}"]`), /أبيض، L، قطعة واحدة/, 'one line: its size as before');
  assert.deepStrictEqual(page.errors, []);
  await page.context().close();
});
