'use strict';

// «المخزن» → «المطابع والورش» in the browser against a real server, the hand-back form after the owner's yes of 4 Dec
// 2026 (public/js/admin-warehouse-ws.js):
//  - card 5 (#287, handoff c05): the slip folds to one line «إيصال WS-0001، ١ صنف، اتسلّم …» so the form starts on the
//    first screen; «كله رجع سليم» fills «سليم» of every line with what is still out, with its hint; opened, the fold
//    shows today's slip (print, WhatsApp, «الغي التسليم ده»); no button for a blind count, the fold all the same.
//  - card 25 (#288, handoff c06b): the line above «سجّل الاستلام» says what the save does to the job («بعد ما تسجّل، شغل
//    … بيروح للإنتاج يتفحص.» or «… بيفضل مستني لحد ما يرجع الباقي من …»), and the saved message says it went; never
//    to a blind count.
//  - #282 F16: a slip waiting for «سلّم» under «آخر الإيصالات» and «آخر الأذونات» says so, with no «−»; the tab's
//    number counts the slips waiting there.
//  - Card 6's way in: a slip opened, or brought into view on the list, from elsewhere (AdminWarehouse.open).
// The storekeeper, Management and Operations; Arabic and English; 360 and 1366 px. Screenshots: WH_SHOTS=<dir>.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { wholePage } = require('./wh-shot');

const SHOTS = process.env.WH_SHOTS || '';
const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
let srv;
let browser;
let token;
let karimToken;
let houseId;
let mat;
let vid;
const orders = [];
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const as = (tk) => (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tk}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const asOwner = (...a) => as(token)(...a);
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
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
async function addMember(username, name, roles) {
  const r = await asOwner('/api/admin/staff', 'POST', { name, username, roles });
  const s = await post('/api/admin/setup', { token: new URL(r.setupLink).searchParams.get('setup'), password: `${username}-long-password` });
  assert.strictEqual(s.status, 200);
  return (await (await post('/api/admin/login', { username, password: `${username}-long-password` })).json()).token;
}
const line = (qty) => ({ materialId: mat, variantId: vid, qty });
/** The job's send with its slip (src/app.js POST …/send): the slip, out at once for whoever may hand over. */
const send = async (o, tk = token) => (await as(tk)(`/api/admin/items/${o.items[0].id}/send`, 'POST', { houseId, channel: 'whatsapp', due: today, formats: ['pdf'], slip: { place: 'main', lines: [line(1)] } })).slip;
const tripOf = (o) => srv.store.findItem(o.items[0].id).item.house;

test.before(async () => {
  srv = await startServer({ requireApproval: false });
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  houseId = (await asOwner('/api/admin/houses', 'POST', { name: 'مطبعة السلام', whatsapp: '01012345678' })).id;
  const sup = (await asOwner('/api/admin/parties', 'POST', { name: 'شركة النيل للخامات' })).id;
  const item = await asOwner('/api/admin/warehouse/items', 'POST', { name: 'مج سيراميك أبيض', unit: 'piece', kind: 'blank', productId: 'mug', lowAt: 2, suppliers: [{ partyId: sup, price: 36 }] });
  mat = item.item.id;
  vid = item.item.lines.find((l) => l.colorId === 'white').id;
  await asOwner('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: mat, qty: 1 }] });
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines: item.item.lines.map((l) => ({ materialId: mat, variantId: l.id, counted: l.id === vid ? 20 : 0 })) });
  for (let i = 0; i < 6; i += 1) orders.push(await mugOrder());
  await addMember('mahmoud', 'محمود حسن', ['warehouse']);
  karimToken = await addMember('karim', 'كريم عادل', ['operations']);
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
  await goTab(page, 'warehouse');
  await page.click('#wh-root [data-wh-view="ws"]');
  await page.waitForSelector('#wh-root .ws-list');
  return { ctx, page };
}
const shot = async (page, name) => { if (SHOTS) await wholePage(page, path.join(SHOTS, `${name}.png`)); };
const text = (page, sel) => page.textContent(sel).then((s) => s.replace(/[⁨⁩‎‏]/g, '').replace(/\s+/g, ' ').trim());
const toast = (page, re) => page.waitForFunction((src) => [...document.querySelectorAll('#toast-root .toast')].some((x) => new RegExp(src).test(x.textContent.replace(/[⁨⁩]/g, ''))), re.source);
const toasts = (page) => page.$$eval('#toast-root .toast', (els) => els.map((x) => x.textContent.replace(/[⁨⁩]/g, '').replace(/\s+/g, ' ').trim()));
async function noSideways(page, where) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 1, `${where}: ${wide}px sideways`);
  const small = await page.$$eval('#wh-root .wh-body button, #wh-root .wh-body input:not([type=file]), #wh-root .wh-body select, #wh-root .wh-body summary', (els) => els.filter((e) => e.offsetParent && !e.classList.contains('ws-x') && e.getBoundingClientRect().height < 39.5).map((e) => `${e.tagName}.${e.className} ${Math.round(e.getBoundingClientRect().height)}`));
  assert.deepStrictEqual(small, [], `${where}: too small to tap`);
}
const badge = (page) => page.locator('#wh-root [data-wh-view="ws"] .n').textContent().catch(() => '');

test('the storekeeper on a phone (Arabic, 360): the slip folded, «كله رجع سليم», the job goes on to the check', async () => {
  const slip = await send(orders[0]);
  assert.deepStrictEqual([slip.no, slip.status], ['WS-0001', 'out']);
  const { ctx, page } = await open({ who: 'mahmoud', width: 360 });
  // (#282 F16: the tab says a slip waits there: due back today.)
  assert.strictEqual(await badge(page), '١');
  await page.click('#wh-root [data-ws-ho="WS-0001"] .btn-dark');
  await page.waitForSelector('#wh-root .ws-back [data-ws-save]');
  // The fold: one line, closed; the slip inside it hidden; the form and its button on the first screen.
  assert.strictEqual(await page.locator('#wh-root details.ws-fold:not([open])').count(), 1);
  assert.match(await text(page, '#wh-root .ws-fold > summary'), /^إيصال WS-0001، ١ صنف، اتسلّم [٠-٩]+ \S+$/);
  assert.strictEqual(await page.locator('#wh-root .ws-slip').isVisible(), false);
  const btn = await page.locator('#wh-root [data-ws-allok]').boundingBox();
  assert.ok(btn.y + btn.height <= 780, `«كله رجع سليم» on the first screen: ${btn.y}`);
  assert.ok(btn.height >= 44, `${btn.height}px`);
  assert.ok(btn.width >= 300, 'full width on a phone');
  const sum = await page.locator('#wh-root .ws-fold > summary').boundingBox();
  assert.ok(sum.height >= 44, `the fold's line: ${sum.height}px`);
  assert.strictEqual(await text(page, '#wh-root [data-ws-allok]'), 'كله رجع سليم');
  // Nothing filled, no line about the job, until something is typed.
  assert.strictEqual(await page.inputValue('#wh-root [data-ws-q="0:good"]'), '');
  assert.strictEqual(await page.locator('#wh-root [data-ws-goes] p').count(), 0);
  assert.strictEqual(await page.locator('#wh-root .ws-allok-hint').count(), 0);
  await noSideways(page, 'the form, folded');
  // Opened: today's slip, its print, WhatsApp and «الغي التسليم ده».
  await page.click('#wh-root .ws-fold > summary');
  await page.waitForSelector('#wh-root .ws-fold[open] .ws-slip [data-ws-print]');
  for (const sel of ['[data-ws-print]', '[data-ws-wa]', '[data-ws-cancel]']) assert.ok(await page.locator(`#wh-root .ws-fold ${sel}`).isVisible(), sel);
  assert.match(await text(page, '#wh-root .ws-fold .ws-slip .paper'), /WS-0001.*مطبعة السلام/);
  await noSideways(page, 'the fold open');
  await page.click('#wh-root .ws-fold > summary');
  // One tap: «سليم» filled with what was handed over, the hint, the page's own boxes and rule; the job's line.
  await page.click('#wh-root [data-ws-allok]');
  await page.waitForSelector('#wh-root .ws-allok-hint');
  assert.strictEqual(await page.inputValue('#wh-root [data-ws-q="0:good"]'), '١');
  assert.strictEqual(await page.inputValue('#wh-root [data-ws-q="0:spoiled"]'), '');
  assert.strictEqual(await text(page, '#wh-root .ws-allok-hint span:last-child'), 'اتملت باللي اتسلّم. غيّر بس السطر اللي فيه مشكلة.');
  assert.match(await text(page, '#wh-root [data-ws-rule]'), /القطعة السليمة بتكمل على الطلب/);
  assert.match(await text(page, '#wh-root [data-ws-boxes]'), /١ ?سليم/);
  assert.strictEqual(await text(page, '#wh-root [data-ws-go="check"]'), `بعد ما تسجّل، شغل ${orders[0].number} بيروح للإنتاج يتفحص.`);
  // (The fold stays closed through the tap; the line just above «سجّل الاستلام».)
  assert.strictEqual(await page.locator('#wh-root details.ws-fold[open]').count(), 0);
  const go = await page.locator('#wh-root [data-ws-go="check"]').boundingBox();
  const save = await page.locator('#wh-root [data-ws-save]').boundingBox();
  assert.ok(go.y < save.y, 'above «سجّل الاستلام»');
  await noSideways(page, 'after the tap');
  await shot(page, 'ws-countfirst-ar-360');
  await page.click('#wh-root [data-ws-save]');
  await toast(page, new RegExp(`اتسجّل WR-0001\\. شغل ${orders[0].number} راح للإنتاج يتفحص\\.`));
  const t = tripOf(orders[0]);
  assert.deepStrictEqual([t.state, t.step], ['back', 'back']);
  assert.deepStrictEqual(t.log.slice(-2).map((l) => [l.kind, l.by]), [['counted', 'محمود حسن'], ['step', 'محمود حسن']]);
  // All back: no form, the slip shown as today.
  await page.waitForFunction(() => /رجع كله/.test(document.querySelector('#wh-root .ws-slip h2').textContent));
  assert.strictEqual(await page.locator('#wh-root .ws-fold').count(), 0);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the storekeeper in English (1366): a part still out waits for the rest; the last of it sends the job on; a slip waiting for «سلّم» says so', async () => {
  const slip = await send(orders[1]);
  const more = (await asOwner('/api/admin/warehouse/handovers', 'POST', { itemId: orders[1].items[0].id, houseId: `h-${houseId}`, lines: [line(1)] })).note;
  // Operations sends without the tick: a slip waiting for Mahmoud's «سلّم».
  const waiting = await send(orders[2], karimToken);
  assert.deepStrictEqual([slip.no, more.no, waiting.no, waiting.status], ['WS-0002', 'WS-0003', 'WS-0004', 'pending']);
  const { ctx, page } = await open({ who: 'mahmoud', lang: 'en' });
  // (#282 F16: two due back today and one to hand over.)
  assert.strictEqual(await badge(page), '3');
  const row = page.locator('#wh-root tr.ws-click', { hasText: 'WS-0004' });
  assert.match((await row.textContent()).replace(/\s+/g, ' '), /WS-0004.*Waiting to be handed over/);
  assert.strictEqual((await row.locator('td').last().textContent()).trim(), '—', 'nothing left our shelf yet');
  await page.click('#wh-root [data-ws-ho="WS-0002"] .btn-dark');
  await page.waitForSelector('#wh-root .ws-back [data-ws-save]');
  assert.match(await text(page, '#wh-root .ws-fold > summary'), /^Slip WS-0002 · 1 item · handed over \d{1,2} [A-Z][a-z]{2}$/);
  // Side by side on a computer: the fold in the slip's own column, the form in the other, the button the form's width.
  const fold = await page.locator('#wh-root .ws-fold').boundingBox();
  const form = await page.locator('#wh-root .ws-back').boundingBox();
  assert.ok(fold.x + fold.width <= form.x + 1 && Math.abs(fold.y - form.y) < 2, `fold ${JSON.stringify(fold)}, form ${JSON.stringify(form)}`);
  const all = await page.locator('#wh-root [data-ws-allok]').boundingBox();
  assert.ok(all.width > form.width - 40, 'full width of the form');
  assert.strictEqual(await text(page, '#wh-root [data-ws-allok]'), 'All came back fine');
  await page.click('#wh-root [data-ws-allok]');
  assert.strictEqual(await page.inputValue('#wh-root [data-ws-q="0:good"]'), '1');
  assert.strictEqual(await text(page, '#wh-root .ws-allok-hint span:last-child'), 'Filled with what was handed over. Change only a line with a problem.');
  // More of the job is out on WS-0003: it waits.
  assert.strictEqual(await text(page, '#wh-root [data-ws-go="wait"]'), `The work for ${orders[1].number} waits until the rest comes back from مطبعة السلام.`);
  await shot(page, 'ws-countfirst-en-1366-wait');
  await page.click('#wh-root [data-ws-save]');
  await toast(page, /WR-0002 saved\./);
  assert.ok((await toasts(page)).every((x) => !/went to Production/.test(x)));
  assert.strictEqual(tripOf(orders[1]).state, 'away');
  // The rest: one missing, typed by hand (no tap): charged to the printer, and the job goes on.
  await page.click('#wh-root [data-ws-list]');
  await page.click('#wh-root [data-ws-ho="WS-0003"] .btn-dark');
  await page.waitForSelector('#wh-root .ws-back [data-ws-save]');
  await page.fill('#wh-root [data-ws-q="0:missing"]', '1');
  assert.strictEqual(await text(page, '#wh-root [data-ws-go="check"]'), `Once you save, the work for ${orders[1].number} goes to Production to be checked.`);
  assert.match(await text(page, '#wh-root [data-ws-rule]'), /charged to مطبعة السلام/);
  await page.click('#wh-root [data-ws-save]');
  await toast(page, new RegExp(`WR-0003 saved: the gap is charged to مطبعة السلام\\. The work for ${orders[1].number} went to Production to be checked\\.`));
  assert.strictEqual(tripOf(orders[1]).state, 'back');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Management (Arabic, 1366): a slip brought into view and opened from elsewhere; «كله رجع سليم»; «آخر الأذونات» says a slip waits', async () => {
  const slip = await send(orders[3]);
  const { ctx, page } = await open();
  // (Card 6's «اليوم» card with several slips: the list, the oldest in view.)
  await page.evaluate((id) => window.AdminWarehouse.open('ws', { open: null, slip: null, focus: id }), slip.id);
  await page.waitForSelector(`#wh-root .wrow.ws-focus[data-ws-open="${slip.id}"]`);
  // (With one: its form.)
  await page.evaluate((id) => window.AdminWarehouse.open('ws', { open: id, slip: null }), slip.id);
  await page.waitForSelector('#wh-root .ws-back [data-ws-save]');
  // (Right to left: the fold in the first column, on the right.)
  const fold = await page.locator('#wh-root .ws-fold').boundingBox();
  const form = await page.locator('#wh-root .ws-back').boundingBox();
  assert.ok(fold.x > form.x + form.width - 1, 'the fold on the right');
  await page.click('#wh-root [data-ws-allok]');
  assert.strictEqual(await page.inputValue('#wh-root [data-ws-q="0:good"]'), '١');
  assert.match(await text(page, '#wh-root [data-ws-go="check"]'), new RegExp(`شغل ${orders[3].number} بيروح للإنتاج يتفحص`));
  await shot(page, 'ws-countfirst-ar-1366');
  await page.click('#wh-root [data-ws-save]');
  await toast(page, new RegExp(`اتسجّل WR-0004\\. شغل ${orders[3].number} راح للإنتاج يتفحص\\.`));
  assert.strictEqual(tripOf(orders[3]).state, 'back');
  // «سلّم» from the list: the slip opens unfolded, to print it.
  await page.click('#wh-root [data-ws-list]');
  await page.click('#wh-root [data-ws-pending="WS-0004"] [data-ws-hand]');
  await page.waitForSelector('#wh-root .ws-fold[open] [data-ws-slip="WS-0004"] [data-ws-print]');
  await page.click('#wh-root [data-ws-list]');
  // «الإيصال» on the list opens the slip itself; «استلم منهم» the form with it folded.
  await page.click('#wh-root [data-ws-ho="WS-0004"] [data-ws-fold-to="1"]');
  await page.waitForSelector('#wh-root .ws-fold[open] [data-ws-print]');
  await page.click('#wh-root [data-ws-list]');
  await page.click('#wh-root [data-ws-ho="WS-0004"] [data-ws-fold-to="0"]');
  await page.waitForSelector('#wh-root .ws-fold:not([open])');
  // (#282 F16: «آخر الأذونات» on the home: a handed-over slip as before; one waiting (made with a send) says so.)
  const waits = await send(orders[4], karimToken);
  assert.deepStrictEqual([slip.no, waits.no, waits.status], ['WS-0005', 'WS-0006', 'pending']);
  await page.click('#wh-root [data-wh-view="home"]');
  await page.waitForSelector('#wh-root .wh-body tr:has-text("WS-0006")');
  const home = page.locator('#wh-root .wh-body tr', { hasText: 'WS-0006' }).first();
  assert.match((await home.textContent()).replace(/\s+/g, ' '), /WS-0006.*مستني يتسلّم/);
  assert.strictEqual((await home.locator('td').last().textContent()).trim(), '—');
  assert.match((await page.locator('#wh-root .wh-body tr', { hasText: 'WS-0005' }).first().locator('td').last().textContent()).trim(), /^−١$/);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('a blind count (English, 360): no «All came back fine» and no line about the job, the slip folded all the same; the save moves the job', async () => {
  const ticks = (await asOwner('/api/admin/warehouse/ticks')).ticks;
  await asOwner('/api/admin/warehouse/ticks', 'PUT', { on: ticks.filter((x) => x.on && x.id !== 'wh.qty').map((x) => x.id) });
  try {
    const { ctx, page } = await open({ who: 'mahmoud', width: 360, lang: 'en' });
    await page.click('#wh-root [data-ws-ho="WS-0004"] .btn-dark');
    await page.waitForSelector('#wh-root .ws-back [data-ws-save]');
    assert.match(await text(page, '#wh-root .ws-fold > summary'), /^Slip WS-0004 · 1 item · handed over/);
    assert.strictEqual(await page.locator('#wh-root [data-ws-allok], #wh-root [data-ws-boxes]').count(), 0);
    await page.fill('#wh-root [data-ws-q="0:good"]', '1');
    assert.strictEqual(await page.locator('#wh-root [data-ws-goes] p').count(), 0);
    await noSideways(page, 'a blind form');
    await shot(page, 'ws-countfirst-en-360-blind');
    await page.click('#wh-root [data-ws-save]');
    await toast(page, /WR-0005 saved\./);
    assert.ok((await toasts(page)).every((x) => !/went to Production/.test(x)), 'it would tell a blind count it was whole');
    assert.strictEqual(tripOf(orders[2]).state, 'back', 'the job went on all the same');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally {
    await asOwner('/api/admin/warehouse/ticks', 'PUT', { on: ticks.filter((x) => x.on).map((x) => x.id) });
  }
});

test('Operations without the cover (Arabic 1366, English 360): the slip as today, no fold, no form, no button', async () => {
  const slip = await send(orders[5]);
  for (const [width, lang] of [[1366, 'ar'], [360, 'en']]) {
    const { ctx, page } = await open({ who: 'karim', width, lang });
    await page.click(`#wh-root [data-ws-ho="${slip.no}"]`);
    await page.waitForSelector('#wh-root .ws-back');
    assert.ok(await page.locator(`#wh-root [data-ws-slip="${slip.no}"]`).isVisible());
    assert.strictEqual(await page.locator('#wh-root .ws-fold, #wh-root [data-ws-allok], #wh-root [data-ws-save]').count(), 0);
    await noSideways(page, `Operations ${lang} ${width}`);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});
