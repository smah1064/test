'use strict';

// «المخزن» → «الورش» in the browser against a real server (public/js/admin-warehouse-ws.js; picture wh-5;
// docs/warehouse/how-it-works.md §5, W-42 to W-47, W-62, W-66): Management opens a new slip for a paid mug from the
// job's panel (AdminWarehouseWs.handover, as admin.js calls it), hands three over to Al Nour, prints the slip and sends
// it on WhatsApp to the workshop's number; receives them back (1 good, 1 spoiled, 1 missing, with a photo): the gap in
// pieces and about what it is worth, then waiting for Management in «الموافقات»; the server's refusals shown in the card
// (more than the shelf holds, a piece already issued, a cancel when the workshop holds less than the slip); a slip made
// by mistake cancelled; on a phone nothing goes sideways; the storekeeper (no prices) receives back, Operations without
// the cover only reads. Both languages. Screenshots: WH_SHOTS=<dir>.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { wholePage } = require('./wh-shot'); // (the docs' pictures)

const SHOTS = process.env.WH_SHOTS || '';
const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
let srv;
let browser;
let token;
let houseId;
let mat;
let vid;
let photoFile;
const items = [];
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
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
async function addMember(username, roles) {
  const r = await asOwner('/api/admin/staff', 'POST', { name: username === 'mahmoud' ? 'محمود حسن' : 'كريم عادل', username, roles });
  const s = await post('/api/admin/setup', { token: new URL(r.setupLink).searchParams.get('setup'), password: `${username}-long-password` });
  assert.strictEqual(s.status, 200);
}

test.before(async () => {
  srv = await startServer({ requireApproval: false });
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  houseId = (await asOwner('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01012345678' })).id;
  const sup = (await asOwner('/api/admin/parties', 'POST', { name: 'شركة النيل للخامات' })).id;
  const item = await asOwner('/api/admin/warehouse/items', 'POST', { name: 'مج سيراميك أبيض', unit: 'piece', kind: 'blank', productId: 'mug', lowAt: 2, suppliers: [{ partyId: sup, price: 36 }] });
  mat = item.item.id;
  vid = item.item.lines.find((l) => l.colorId === 'white').id;
  await asOwner('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: mat, qty: 1 }] });
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines: item.item.lines.map((l) => ({ materialId: mat, variantId: l.id, counted: l.id === vid ? 20 : 0 })) });
  for (let i = 0; i < 4; i += 1) items.push((await mugOrder()).items[0].id);
  await addMember('mahmoud', ['warehouse']);
  await addMember('karim', ['operations']);
  photoFile = path.join(os.tmpdir(), `wh-ws-spoiled-${process.pid}.jpg`);
  await sharp({ create: { width: 800, height: 600, channels: 3, background: { r: 230, g: 236, b: 245 } } }).jpeg().toFile(photoFile);
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
  if (photoFile) fs.rmSync(photoFile, { force: true });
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
/** The job's «ابعت للورشة» panel's button (admin.js): the printing house's id, as the panel has it. */
const handover = (page, itemId) => page.evaluate(([i, h]) => window.AdminWarehouseWs.handover({ itemId: i, partyId: h }), [itemId, houseId]);
// (Names in another language's sentence are kept apart with Unicode isolates: read without them.)
const text = (page, sel) => page.textContent(sel).then((s) => s.replace(/[\u2068\u2069]/g, '').replace(/\s+/g, ' '));
const toast = (page, re) => page.waitForFunction((src) => [...document.querySelectorAll('#toast-root .toast')].some((x) => new RegExp(src).test(x.textContent)), re.source);
async function noSideways(page, where) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 1, `${where}: ${wide}px sideways`);
  const small = await page.$$eval('#wh-root .wh-body button, #wh-root .wh-body input:not([type=file]), #wh-root .wh-body select', (els) => els.filter((e) => e.offsetParent && !e.classList.contains('ws-x') && e.getBoundingClientRect().height < 39.5).map((e) => `${e.tagName}.${e.className} ${Math.round(e.getBoundingClientRect().height)}`));
  assert.deepStrictEqual(small, [], `${where}: too small to tap`);
}

test('Management: a new slip from the job\'s panel, «سلّم», print and WhatsApp; back: good, spoiled, missing, a photo; the gap waits in «الموافقات»', async () => {
  const { ctx, page } = await open();
  assert.match(await text(page, '#wh-root .ws-list'), /مفيش حاجة بتاعتنا عند ورشة دلوقتي/);
  assert.match(await text(page, '#wh-root .lead'), /ابعت للورشة/);
  // The job's panel opens the slip: the line the mug still takes, the workshop it was sent to.
  await handover(page, items[0]);
  await page.waitForSelector('#wh-root .ws-new [data-ws-give]');
  assert.strictEqual(await page.inputValue('#wh-root [data-ws-house]'), `h-${houseId}`);
  assert.strictEqual(await page.inputValue('#wh-root [data-ws-sq="0"]'), '1');
  assert.match(await text(page, '#wh-root .ws-new'), /على الرف عندنا ٢٠/);
  assert.match(await text(page, '#wh-root .ws-there'), /عند مطبعة النور دلوقتي/);
  await page.fill('#wh-root [data-ws-sq="0"]', '٣');
  assert.strictEqual(await text(page, '#wh-root [data-ws-total]'), '٣');
  await page.fill('#wh-root [data-ws-due]', today);
  await page.click('#wh-root [data-ws-give]');
  await page.waitForSelector('#wh-root [data-ws-slip="WS-0001"]');
  await toast(page, /اتسلّم WS-0001 لـ\u2068?مطبعة النور/);
  const slip = await text(page, '#wh-root .ws-slip .paper');
  for (const re of [/إيصال تسليم خامات/, /WS-0001/, /مطبعة النور/, /الشغل:/, /مج سيراميك أبيض/, /المجموع\s*٣/, /ميعاد الرجوع:/, /توقيع المستلم من المطبعة\/الورشة/, /سلّم: الإدارة/]) assert.match(slip, re);
  assert.match(await text(page, '#wh-root .ws-slip h2'), /ميعادها النهارده/);
  // Printed: a page of its own with the slip.
  await page.click('#wh-root [data-ws-print]');
  await page.waitForFunction(() => { const f = document.querySelector('iframe.wh-print-frame'); return f && /WS-0001/.test(f.contentDocument.body.textContent); });
  assert.match(await page.evaluate(() => document.querySelector('iframe.wh-print-frame').contentDocument.body.textContent), /مطبعة النور[\s\S]*المجموع/);
  // WhatsApp: to the workshop's number, the slip in words.
  await page.evaluate(() => { window.__opened = []; window.open = (u) => { window.__opened.push(u); return null; }; });
  await page.click('#wh-root [data-ws-wa]');
  const wa = await page.evaluate(() => window.__opened[0]);
  assert.ok(wa.startsWith('https://wa.me/201012345678?text='), wa);
  const said = decodeURIComponent(wa.split('text=')[1]);
  for (const re of [/WS-0001/, /لـ: مطبعة النور/, /: ٣/, /المجموع: ٣/, /ميعاد الرجوع/]) assert.match(said, re);
  // Back from the workshop: the picture's form.
  assert.match(await text(page, '#wh-root .ws-back h2'), /استلام من ورشة/);
  await page.fill('#wh-root [data-ws-q="0:good"]', '1');
  await page.fill('#wh-root [data-ws-q="0:spoiled"]', '١');
  await page.fill('#wh-root [data-ws-q="0:missing"]', '1');
  assert.deepStrictEqual(await page.$$eval('#wh-root [data-ws-boxes] > div', (els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim())), ['٣ اتسلموا', '١ سليم', '١ بايظ', '١ ناقص']);
  const rule = await text(page, '#wh-root [data-ws-rule]');
  assert.match(rule, /فيه فرق قطعتين \(١ بايظ و١ ناقص\): بيروح للإدارة تقرر\./);
  assert.match(rule.replace(/\u200f/g, ''), /قيمته حوالي ٧٢ ج\.م\./, `Management sees what the gap is worth (2 × EGP 36): ${rule}`);
  assert.match(rule, /القطعة السليمة بتكمل على الطلب/);
  assert.ok(await page.locator('#wh-root tr.flag').count() === 1);
  assert.ok(await page.locator('#wh-root [data-ws-q="0:missing"].bad').count() === 1);
  await page.setInputFiles('#wh-root [data-ws-file]', photoFile);
  await page.waitForSelector('#wh-root .ws-ph img');
  await shot(page, 'ws-ar-1366');
  await page.click('#wh-root [data-ws-save]');
  await toast(page, /اتسجّل WR-0001: الفرق مستني قرار الإدارة/);
  await page.waitForSelector('#wh-root [data-ws-gap="WR-0001"]');
  const gap = await text(page, '#wh-root [data-ws-gap="WR-0001"]');
  for (const re of [/في «الموافقات»: فرق مطبعة\/ورشة/, /الإدارة بس/, /اتسلم ٣، رجع ١ سليم، و١ بايظ، و١ ناقص/, /الفرق: قطعتين بـ\u200f?٧٢ ج\.م\./, /لحد ما الإدارة تقرر/]) assert.match(gap, re);
  assert.strictEqual(await page.locator('#wh-root [data-ws-gap="WR-0001"] [data-wh-approvals]').count(), 1, 'Management\'s way to «الموافقات»');
  assert.match(await text(page, '#wh-root .ws-back'), /استلام من ورشة WR-0001/);
  assert.match(await text(page, '#wh-root .ws-slip h2'), /رجع كله/);
  assert.match(await text(page, '#wh-root .ws-returns'), /WR-0001.*مستني الإدارة/);
  const ws = await asOwner('/api/admin/warehouse/workshops');
  const wr = ws.notes.find((n) => n.no === 'WR-0001');
  assert.deepStrictEqual([wr.status, wr.gap.pieces, (wr.photos || []).length], ['waiting', 2, 1], 'the photo went on the return');
  // The list: the gap at Al Nour, and the latest slips.
  await page.click('#wh-root [data-ws-list]');
  await page.waitForSelector('#wh-root .ws-list .ws-group');
  assert.match(await text(page, '#wh-root .ws-list'), /مطبعة النور.*WR-0001: فرق قطعتين مستني الإدارة/);
  assert.match(await text(page, '#wh-root table.wt'), /WR-0001.*WS-0001/);
  // «الموافقات» is one tap away for Management.
  await page.click('#wh-root .ws-group [data-wh-approvals]');
  await page.waitForSelector('#tab-approvals:not([hidden])');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the server\'s refusals are said in the card: more than the shelf holds, a piece already issued', async () => {
  const { ctx, page } = await open();
  await handover(page, items[1]);
  await page.waitForSelector('#wh-root .ws-new [data-ws-give]');
  await page.fill('#wh-root [data-ws-sq="0"]', '50');
  assert.strictEqual(await page.locator('#wh-root [data-ws-sq="0"].bad').count(), 1, 'more than the shelf: marked before sending');
  await page.click('#wh-root [data-ws-give]');
  await page.waitForSelector('#wh-root .ws-err');
  // (#220: the size × colour named.)
  assert.match(await text(page, '#wh-root .ws-err'), /الرف عندنا عليه ١٧ بس من «مج سيراميك أبيض · أبيض [^»]+»/);
  // Nothing typed: said before sending.
  await page.fill('#wh-root [data-ws-sq="0"]', '0');
  await page.click('#wh-root [data-ws-give]');
  await page.waitForFunction(() => /اكتب العدد لسطر واحد على الأقل/.test(document.querySelector('#wh-root .ws-err').textContent));
  // Issued to production meanwhile: no hand-over (W-62).
  await asOwner('/api/admin/warehouse/issue', 'POST', { itemId: items[1] });
  await page.fill('#wh-root [data-ws-sq="0"]', '1');
  await page.click('#wh-root [data-ws-give]');
  await page.waitForFunction(() => /خاماتها السادة اتصرفت قبل كده/.test(document.querySelector('#wh-root .ws-err').textContent));
  // Back to the list: the slip is dropped.
  await page.click('#wh-root [data-ws-list]');
  await page.waitForSelector('#wh-root .ws-list');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('English: a slip made by mistake is cancelled (its pieces back on our shelf); a slip out, a return typed', async () => {
  const { ctx, page } = await open({ lang: 'en' });
  await handover(page, items[2]);
  await page.waitForSelector('#wh-root .ws-new [data-ws-give]');
  await page.fill('#wh-root [data-ws-sq="0"]', '2');
  await page.click('#wh-root [data-ws-give]');
  await page.waitForSelector('#wh-root [data-ws-slip="WS-0002"]');
  await page.click('#wh-root [data-ws-cancel]');
  await page.waitForSelector('dialog.ask-form[open]');
  assert.match(await text(page, 'dialog.ask-form'), /Cancel WS-0002\?.*made by mistake/);
  await page.click('dialog.ask-form button[value=ok]');
  await toast(page, /WS-0002 cancelled: its pieces are back on our shelf/);
  await page.waitForFunction(() => /Cancelled/.test(document.querySelector('#wh-root .ws-slip h2').textContent));
  assert.strictEqual(await page.locator('#wh-root [data-ws-cancel]').count(), 0);
  const ws = await asOwner('/api/admin/warehouse/workshops');
  assert.strictEqual(ws.notes.find((n) => n.no === 'WS-0002').status, 'cancelled');
  // A slip out, due later: on the list with its day; its return typed (the picture's English).
  await handover(page, items[3]);
  await page.waitForSelector('#wh-root .ws-new [data-ws-give]');
  await page.fill('#wh-root [data-ws-sq="0"]', '2');
  await page.fill('#wh-root [data-ws-due]', '2026-12-30');
  await page.click('#wh-root [data-ws-give]');
  await page.waitForSelector('#wh-root [data-ws-slip="WS-0003"]');
  assert.match(await text(page, '#wh-root .ws-slip .paper'), /Blanks hand-over slip\s*WS-0003.*To: مطبعة النور.*Job:.*Total\s*2.*Due back: Wednesday 30 December\./);
  await page.click('#wh-root [data-ws-list]');
  await page.waitForSelector('#wh-root [data-ws-ho="WS-0003"]');
  assert.match(await text(page, '#wh-root [data-ws-ho="WS-0003"]'), /Due back 30 December/);
  await page.click('#wh-root [data-ws-ho="WS-0003"] .btn-dark');
  await page.waitForSelector('#wh-root .ws-back [data-ws-save]');
  await page.fill('#wh-root [data-ws-q="0:good"]', '1');
  await page.fill('#wh-root [data-ws-q="0:spoiled"]', '1');
  assert.match(await text(page, '#wh-root [data-ws-rule]'), /A gap of 1 piece \(1 spoiled, 0 missing\) goes to Management to decide\. Worth about EGP\s?36\./);
  await shot(page, 'ws-en-1366');
  // Left without saving: the typed numbers are dropped with the list.
  await page.click('#wh-root [data-ws-list]');
  await page.waitForSelector('#wh-root .ws-list');
  await shot(page, 'ws-en-1366-list');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('on a phone (360 px, Arabic): the list, the slip and the return, nothing sideways, everything big enough to tap', async () => {
  const { ctx, page } = await open({ width: 360 });
  await noSideways(page, 'the list');
  await shot(page, 'ws-ar-360-list');
  await page.click('#wh-root [data-ws-ho="WS-0003"]');
  await page.waitForSelector('#wh-root .ws-back [data-ws-save]');
  await page.fill('#wh-root [data-ws-q="0:good"]', '1');
  await page.fill('#wh-root [data-ws-q="0:missing"]', '1');
  await noSideways(page, 'a hand-over open');
  await shot(page, 'ws-ar-360');
  await page.click('#wh-root [data-ws-list]');
  await handover(page, items[2]);
  await page.waitForSelector('#wh-root .ws-new [data-ws-give]');
  await noSideways(page, 'a new slip');
  await shot(page, 'ws-ar-360-new');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the storekeeper (no prices) receives back; Operations without the cover only reads', async () => {
  let { ctx, page } = await open({ who: 'mahmoud' });
  await page.click('#wh-root [data-ws-ho="WS-0003"]');
  await page.waitForSelector('#wh-root .ws-back [data-ws-save]');
  await page.fill('#wh-root [data-ws-q="0:good"]', '1');
  await page.fill('#wh-root [data-ws-q="0:spoiled"]', '1');
  const rule = await text(page, '#wh-root [data-ws-rule]');
  assert.match(rule, /فيه فرق قطعة واحدة/);
  assert.doesNotMatch(rule, /ج\.م\./, 'no money without «يشوف الأسعار»');
  // More than is still out: said before sending.
  await page.fill('#wh-root [data-ws-q="0:unused"]', '5');
  await page.click('#wh-root [data-ws-save]');
  await page.waitForFunction(() => /أكتر من اللي لسه بره/.test((document.querySelector('#wh-root .ws-err') || {}).textContent || ''));
  await page.fill('#wh-root [data-ws-q="0:unused"]', '');
  await page.fill('#wh-root [data-ws-q="0:spoiled"]', '');
  await page.click('#wh-root [data-ws-save]');
  await toast(page, /اتسجّل WR-0002\./);
  await page.waitForFunction(() => /لسه بره/.test(document.querySelector('#wh-root [data-ws-boxes]').textContent));
  assert.strictEqual(await page.locator('#wh-root [data-ws-cancel]').count(), 0, 'something came back: no cancel');
  // The gap card: no money, no way to decide.
  await page.click('#wh-root [data-ws-list]');
  await page.click('#wh-root .ws-group .wrow:has-text("WR-0001")');
  await page.waitForSelector('#wh-root [data-ws-gap="WR-0001"]');
  assert.doesNotMatch(await text(page, '#wh-root [data-ws-gap="WR-0001"]'), /ج\.م\./);
  assert.strictEqual(await page.locator('#wh-root [data-wh-approvals]').count(), 0);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
  ({ ctx, page } = await open({ who: 'karim' }));
  assert.match(await text(page, '#wh-root .ws-list'), /WS-0003/);
  assert.strictEqual(await page.locator('#wh-root [data-ws-ho="WS-0003"] .btn-dark').count(), 0, 'no «استلم منهم» without the tick');
  await page.click('#wh-root [data-ws-ho="WS-0003"]');
  await page.waitForSelector('#wh-root .ws-back');
  assert.strictEqual(await page.locator('#wh-root [data-ws-save], #wh-root [data-ws-cancel]').count(), 0);
  assert.match(await text(page, '#wh-root .ws-back'), /لسه عند المطبعة\/الورشة.*يسلّم للمطابع والورش ويستلم منها/);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('W-66: a cancel when the workshop holds less than the slip is refused, and said', async () => {
  const { ctx, page } = await open();
  await handover(page, items[2]);
  await page.waitForSelector('#wh-root .ws-new [data-ws-give]');
  await page.fill('#wh-root [data-ws-sq="0"]', '1');
  await page.click('#wh-root [data-ws-give]');
  await page.waitForSelector('#wh-root [data-ws-slip="WS-0004"]');
  // (The workshop's pieces counted elsewhere since: its place holds none of them now.)
  srv.store.mutate((db) => { for (const l of db.stockLots) if (l.materialId === mat && l.placeId === `h-${houseId}`) l.left = 0; });
  await page.click('#wh-root [data-ws-cancel]');
  await page.click('dialog.ask-form button[value=ok]');
  await page.waitForSelector('#wh-root .ws-slip .ws-err');
  // (#220: the workshop and the line named.)
  assert.match(await text(page, '#wh-root .ws-slip .ws-err'), /مطبعة النور معاها ٠ بس من «مج سيراميك أبيض · أبيض [^»]+»/);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
