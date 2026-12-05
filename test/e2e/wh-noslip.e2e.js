'use strict';

// A job done with no slip in the browser against a real server (public/js/admin-warehouse-noslip.js and its hooks in
// admin-warehouse.js and admin-warehouse-items.js; src/wh-noslip.js and its routes; picture 2 «خلصت» من غير إيصال, ni-w2,
// proposal 7; W-96): two mugs sent to Al Nour with no hand-over slip, back and marked «سليمة ✓». The home's to-do
// «قطعتين اتسلّموا للمطبعة/الورشة من غير إيصال» first, with «راجعهم»; the card with each job, where it went, who marked
// it and the shelf it was taken from; «أكّد» makes the slip after the fact; the stock item's moves say «من غير إيصال»
// and «بعد التسليم»; «مش من رفنا» puts the other back on the shelf. The storekeeper in English; Operations sees no
// buttons; a phone never goes sideways; both languages; no page errors. Screenshots: WH_SHOTS=<dir>.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { madeOutside } = require('../made-outside');

const SHOTS = process.env.WH_SHOTS || '';
const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
let srv;
let browser;
let token;
let houseId;
let mat;
let vid;
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
// (The made-outside steps read the answer themselves.)
const raw = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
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
/** A mug sent to Al Nour with no slip, back and marked «سليمة ✓»: its order number. */
async function doneNoSlip() {
  const o = await mugOrder();
  const r = await madeOutside(raw, o.items[0].id, { houseId });
  assert.strictEqual(r.status, 200, r.text);
  return o;
}
async function addMember(username, name, roles) {
  const r = await asOwner('/api/admin/staff', 'POST', { name, username, roles });
  assert.strictEqual((await post('/api/admin/setup', { token: new URL(r.setupLink).searchParams.get('setup'), password: `${username}-long-password` })).status, 200);
}
const shelf = async () => (await asOwner(`/api/admin/warehouse/items/${mat}`)).item.lines.find((l) => l.id === vid).shelf;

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
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines: item.item.lines.map((l) => ({ materialId: mat, variantId: l.id, counted: l.id === vid ? 14 : 0, unitCost: 36 })) });
  await addMember('mahmoud', 'محمود حسن', ['warehouse']);
  await addMember('omar', 'عمر سعيد', ['operations']);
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
  await page.waitForSelector('#wh-root .wnums');
  return { ctx, page };
}
const text = (page, sel) => page.textContent(sel).then((s) => s.replace(/[⁦-⁩]/g, '').replace(/\s+/g, ' '));
const jobs = (page) => page.locator('#wh-root [data-wh-ns-job]').count();
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const shot = async (page, name, sel = '#wh-root .wh-body') => { if (SHOTS) await page.locator(sel).first().screenshot({ path: path.join(SHOTS, `${name}.png`) }); };

test('Management (Arabic, 1366): the to-do first, the card, «أكّد», the moves, «مش من رفنا»', async () => {
  const a = await doneNoSlip();
  const b = await doneNoSlip();
  assert.strictEqual(await shelf(), 12, 'nothing stopped: both took their mug');
  const { ctx, page } = await open();
  await page.waitForSelector('#wh-root [data-wh-ns-todo]');
  // The to-do, first in «مطلوب النهارده».
  const first = page.locator('#wh-root .wrows .wrow').first();
  assert.strictEqual(await first.getAttribute('data-wh-ns-todo'), '');
  const todo = await text(page, '#wh-root [data-wh-ns-todo]');
  assert.match(todo, /قطعتين اتسلّموا للمطبعة\/الورشة من غير إيصال/);
  assert.match(todo, /اتاخدوا من رف المخزن لما اتعلّموا «سليمة ✓»\. أكّدهم أو صحّحهم\./);
  assert.match(todo, /راجعهم/);
  assert.doesNotMatch(await text(page, '#wh-root'), /اتصرف بدون إذن/, 'not «اتصرف بدون إذن»');
  // The card: each job.
  assert.strictEqual(await jobs(page), 2);
  const card = await text(page, '#wh-root #wh-ns-card');
  for (const re of [/اتسلّم للمطبعة\/الورشة من غير إيصال/, /القطعة رجعت سليمة واتعلّم عليها «خلصت»، ومكانش ليها إيصال تسليم/, new RegExp(`${a.number}، .+ × ١`), /عند مطبعة النور: اتبعت .+ من غير إيصال/, /رجعت سليمة النهارده/, /علّمها الإدارة/, /📦 اتاخد من رف المخزن: أبيض [^←]*١٤ ← ١٣ .*📦 اتاخد من رف المخزن: أبيض [^←]*١٣ ← ١٢/, /مفيش حاجة بتقف:/, /«أكّد» بيعمل إيصال بعد كده/, /«مش من رفنا» بيرجّع القطع للرف/]) assert.match(card, re);
  assert.doesNotMatch(card, /[٠-٩] ·|· [٠-٩]/, 'no «·» by an Arabic number');
  // «راجعهم»: the card comes into view.
  await page.click('#wh-root [data-wh-ns-review]');
  await page.waitForFunction(() => document.activeElement && document.activeElement.id === 'wh-ns-card');
  await shot(page, 'noslip-home-ar-1366');
  // «أكّد»: the slip after the fact; one left; nothing moved.
  await page.click(`#wh-root [data-wh-ns-job="${a.items[0].id}"] [data-wh-ns-confirm]`);
  await page.waitForFunction(() => document.querySelectorAll('#wh-root [data-wh-ns-job]').length === 1);
  assert.match(await text(page, '#wh-root [data-wh-ns-todo]'), /قطعة واحدة اتسلّمت للمطبعة\/الورشة من غير إيصال.*اتاخدت من رف المخزن لما اتعلّمت «سليمة ✓»\. أكّدها أو صحّحها\..*راجعها/);
  assert.strictEqual(await shelf(), 12);
  // The stock item's moves: the one left «من غير إيصال», the slip «بعد التسليم».
  await page.click('#wh-root [data-wh-view="items"]');
  await page.waitForSelector(`#wh-root [data-wh-items-list] [data-wh-item="${mat}"]`);
  await page.click(`#wh-root [data-wh-items-list] [data-wh-item="${mat}"]`);
  await page.waitForSelector('#wh-root [data-wh-moves] [data-wh-ns-move]');
  const moves = await text(page, '#wh-root [data-wh-moves]');
  assert.match(moves, new RegExp(`من غير إيصال ?، ?${b.number}`));
  assert.match(moves, /عند مطبعة النور/);
  assert.match(moves, /WS-\d{4}.*بعد التسليم/);
  await shot(page, 'noslip-moves-ar-1366', '#wh-root [data-wh-moves]');
  // «المطابع والورش»: the slip after the fact is tagged «بعد التسليم», and its card says the job is done (not «لسه عند المطبعة/الورشة»).
  await page.click('#wh-root [data-wh-view="ws"]');
  await page.waitForSelector('#wh-root table.wt tr.ws-click');
  const slipRow = page.locator('#wh-root tr.ws-click', { hasText: 'بعد التسليم' });
  assert.strictEqual(await slipRow.count(), 1);
  await slipRow.click();
  await page.waitForSelector('#wh-root .ws-back');
  assert.match(await text(page, '#wh-root .whead h2 small'), /بعد التسليم/);
  const backCard = await text(page, '#wh-root .ws-back');
  assert.match(backCard, /اتعمل بعد ما الشغلانة خلصت من غير إيصال: رجعت سليمة .+، وخامتها السادة اتاخدت من الرف وقتها\./);
  assert.doesNotMatch(backCard, /لسه عند المطبعة\/الورشة/);
  // «مش من رفنا»: one place, so only «المطبعة/الورشة استعملت خامتها السادة»; the mug back on the shelf.
  await page.click('#wh-root [data-wh-view="home"]');
  await page.waitForSelector('#wh-root [data-wh-ns-no]');
  await page.click(`#wh-root [data-wh-ns-no="${b.items[0].id}"]`);
  await page.waitForSelector('#wh-root .ns-no');
  const choice = await text(page, '#wh-root .ns-no');
  assert.match(choice, /الخامة السادة جات منين؟.*المطبعة\/الورشة استعملت خامتها السادة.*القطع ترجع رف المخزن\./);
  assert.doesNotMatch(choice, /مكان تاني/);
  assert.strictEqual(await page.locator('#wh-root .ns-no [data-wh-ns-why]:checked').count(), 1);
  await shot(page, 'noslip-choice-ar-1366', '#wh-root #wh-ns-card');
  // Cancel, then again, and put it right.
  await page.click('#wh-root [data-wh-ns-cancel]');
  await page.waitForSelector(`#wh-root [data-wh-ns-no="${b.items[0].id}"]`);
  await page.click(`#wh-root [data-wh-ns-no="${b.items[0].id}"]`);
  await page.click(`#wh-root [data-wh-ns-go="${b.items[0].id}"]`);
  await page.waitForFunction(() => !document.querySelector('#wh-root #wh-ns-card') && !document.querySelector('#wh-root [data-wh-ns-todo]'));
  assert.strictEqual(await shelf(), 13, 'back on the shelf');
  assert.ok(await sideways(page) <= 1);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the storekeeper in English (1366, 360); Arabic on a phone; Operations sees no buttons; nothing sideways', async () => {
  const c = await doneNoSlip();
  for (const [lang, width] of [['en', 1366], ['en', 360], ['ar', 360]]) {
    const { ctx, page } = await open({ who: 'mahmoud', lang, width });
    await page.waitForSelector('#wh-root #wh-ns-card');
    const todo = await text(page, '#wh-root [data-wh-ns-todo]');
    const card = await text(page, '#wh-root #wh-ns-card');
    if (lang === 'en') {
      assert.match(todo, /1 piece handed to a printer or workshop with no slip/);
      assert.match(todo, /Taken from Warehouse’s shelf when it was marked “Good ✓”\. Confirm it or put it right\./);
      for (const re of [/Handed to the printer or workshop with no slip/, new RegExp(`${c.number} · .+ × 1`), /At مطبعة النور: sent .+ with no slip/, /Back good Today .+ · marked by Management/, /Taken from Warehouse’s shelf: .+ 13 → 12/, /Confirm: make the slip after the fact/, /Not from our shelf/]) assert.match(card, re);
      assert.doesNotMatch(card, /supplier|[«»]/i);
    } else {
      assert.match(todo, /قطعة واحدة اتسلّمت للمطبعة\/الورشة من غير إيصال/);
      assert.match(card, /أكّد: اعمل الإيصال بعد كده/);
    }
    // Big enough to tap; nothing sideways.
    const small = await page.$$eval('#wh-root #wh-ns-card .wacts .btn', (els) => els.filter((e) => e.getBoundingClientRect().height < 43.5).length);
    assert.strictEqual(small, 0, 'the buttons are 44 px');
    assert.ok(await sideways(page) <= 1, `${lang} ${width}: sideways`);
    if (width < 1000) {
      await page.click(`#wh-root [data-wh-ns-no="${c.items[0].id}"]`);
      await page.waitForSelector('#wh-root .ns-no');
      assert.ok(await sideways(page) <= 1, `${lang} ${width}: the choice sideways`);
      await page.click('#wh-root [data-wh-ns-cancel]');
    }
    await shot(page, `noslip-home-${lang}-${width}`);
    assert.deepStrictEqual(page.errors, [], `${lang} ${width}`);
    await ctx.close();
  }
  // Operations: sees it, no buttons (it isn't theirs to hand over).
  const { ctx, page } = await open({ who: 'omar', lang: 'en' });
  await page.waitForSelector('#wh-root #wh-ns-card');
  assert.strictEqual(await page.locator('#wh-root [data-wh-ns-confirm], #wh-root [data-wh-ns-no]').count(), 0);
  assert.match(await text(page, '#wh-root #wh-ns-card'), /Whoever hands over to printers & workshops here confirms it\./);
  // And on the order's card in «All orders» (picture ni-w2, «وعلى الطلب»).
  await goTab(page, 'orders');
  await page.waitForSelector(`[data-ship-toggle="${c.id}"]`, { state: 'attached' });
  await page.evaluate((id) => document.querySelector(`[data-ship-toggle="${id}"]`).click(), c.id);
  await page.waitForSelector('.ord-items [data-ord-noslip]');
  assert.strictEqual(await text(page, '.ord-items [data-ord-noslip]'), '⚠ Handed to the printer or workshop with no slipThe storekeeper will confirm it');
  await shot(page, 'noslip-order-en-1366', '.ord-items li');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
