'use strict';

// The send panel's «الخامة السادة اللي رايحة معاها» in the browser against a real server (public/js/admin-warehouse-send.js and
// the `// wh:` wiring in public/js/admin.js and the send route; picture ni-w1a, proposal 1): Management opens a paid
// mug's send panel in «الإنتاج», picks Al Nour: the block lists what the job takes, what the shelf has and what goes
// on the slip; typed up to 2, the button says it hands them over; sent: the slip WS-… made with the send, printed from
// the panel, the pieces at the printer. More than the shelf: the send stops with the warehouse's words. Operations
// (no tick; stage 2, proposal 15): the slip goes with the send and waits for the storekeeper, who hands it over from
// «المخزن» → «المطابع والورش». On a phone nothing goes sideways. Both languages. Screenshots: WH_SHOTS=<dir>.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.WH_SHOTS || '';
const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
let srv;
let browser;
let token;
let houseId;
let mat;
let vid;
let sup;
const items = [];
const orders = [];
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

test.before(async () => {
  srv = await startServer({ requireApproval: false });
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  houseId = (await asOwner('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01012345678' })).id;
  sup = (await asOwner('/api/admin/parties', 'POST', { name: 'شركة النيل للخامات' })).id;
  const item = await asOwner('/api/admin/warehouse/items', 'POST', { name: 'مج سيراميك أبيض', unit: 'piece', kind: 'blank', productId: 'mug', lowAt: 2, suppliers: [{ partyId: sup, price: 36 }] });
  mat = item.item.id;
  vid = item.item.lines.find((l) => l.colorId === 'white').id;
  await asOwner('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: mat, qty: 1 }] });
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines: item.item.lines.map((l) => ({ materialId: mat, variantId: l.id, counted: l.id === vid ? 5 : 0 })) });
  for (let i = 0; i < 6; i += 1) { const o = await mugOrder(); orders.push(o); items.push(o.items[0].id); }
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
/** A job's send panel in «الإنتاج», with Al Nour picked and the day agreed typed. */
async function sendPanel(page, itemId) {
  await goTab(page, 'queue');
  await page.waitForSelector(`[data-job-row="${itemId}"] [data-send-toggle]`);
  await page.click(`[data-job-row="${itemId}"] [data-send-toggle]`);
  await page.waitForSelector(`#na-panel [data-send-card="${houseId}"]`);
  await page.click(`#na-panel [data-send-card="${houseId}"]`);
  await page.waitForFunction((id) => document.querySelector(`#na-panel [data-send-house="${id}"]:checked`), itemId);
  await page.fill(`#na-panel [data-send-due="${itemId}"]`, today);
  await page.dispatchEvent(`#na-panel [data-send-due="${itemId}"]`, 'change');
}
const text = (page, sel) => page.textContent(sel).then((s) => s.replace(/[⁦-⁩]/g, '').replace(/\s+/g, ' '));
/**
 * #265 and #282 points 2 and 3: the block's layout at the page's width: the lines the order number and the first code take,
 * the box's width, what "100" and "1000" need in it, and anything wider than the block.
 */
async function layout(page, B) {
  const box = `${B} input.whs-q`;
  const was = await page.inputValue(box);
  const fits = {};
  for (const v of ['100', '1000']) {
    await page.fill(box, v);
    fits[v] = await page.$eval(box, (el) => el.scrollWidth <= el.clientWidth);
  }
  await page.fill(box, was);
  return {
    fits,
    ...(await page.$eval(B, (el) => {
      const lines = (x) => (x ? new Set([...x.getClientRects()].map((r) => Math.round(r.top))).size : 0);
      const block = el.querySelector('.whs-block');
      return { order: lines(el.querySelector('td.whs-o bdi.l')), code: lines(el.querySelector('td .whs-c small bdi.l')), box: el.querySelector('input.whs-q').getBoundingClientRect().width, wide: block.scrollWidth - block.clientWidth };
    })),
  };
}
const fine = (x, what) => {
  assert.deepStrictEqual([x.order, x.code, x.fits], [1, 1, { 100: true, 1000: true }], `${what}: the order number and the code on one line, 100 and 1000 read in full`);
  assert.ok(x.box >= 64, `${what}: the box ${x.box}px`);
  assert.ok(x.wide <= 1, `${what}: ${x.wide}px wider than the block`);
};
/** #282 point 7: «🖨️ اطبع» on its own row, under the slip's sentence. */
const printRow = (page, B) => page.$eval(`${B} [data-whs-print]`, (b) => {
  const rule = b.closest('.whs-print').previousElementSibling;
  return { inRule: Boolean(b.closest('.rule')), under: b.getBoundingClientRect().top >= rule.getBoundingClientRect().bottom - 0.5 };
});
const shot = async (page, name, sel = '#na-panel [data-whs]') => { if (SHOTS) await page.locator(sel).first().screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const atHouse = async () => (await asOwner('/api/admin/warehouse/workshops')).places.reduce((n, p) => n + p.pieces, 0);

test('Management: the blanks go with the send, on one slip; typed, sent, printed; more than the shelf stops the send', async () => {
  // (#282 point 6: a storekeeper's waste of one mug waits for Management: still on the shelf, no one's to use. The job's
  // row and the block say the same shelf; the block says what the waste holds. The storekeeper is turned off after, so
  // the slips below wait for «أمين …», as before.)
  const r = await asOwner('/api/admin/staff', 'POST', { name: 'حسن', username: 'hassan', roles: ['warehouse'] });
  assert.strictEqual((await post('/api/admin/setup', { token: new URL(r.setupLink).searchParams.get('setup'), password: 'hassan-long-password' })).status, 200);
  const keeper = (await (await post('/api/admin/login', { username: 'hassan', password: 'hassan-long-password' })).json()).token;
  const w = await fetch(`${srv.base}/api/admin/warehouse/waste`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${keeper}` }, body: JSON.stringify({ lines: [{ materialId: mat, variantId: vid, qty: 1 }], reason: 'اتكسر في الكرتونة' }) }).then((x) => x.json());
  assert.strictEqual(w.note.status, 'waiting');
  await asOwner(`/api/admin/staff/${(await asOwner('/api/admin/staff')).staff.find((u) => u.username === 'hassan').id}`, 'PATCH', { active: false });
  const { ctx, page } = await open();
  await goTab(page, 'queue');
  await page.waitForFunction((id) => /على الرف/.test((document.querySelector(`[data-job-row="${id}"]`) || {}).textContent || ''), items[0]);
  const rowShelf = (await text(page, `[data-job-row="${items[0]}"]`)).match(/على الرف (\S+?)[،\s]/)[1];
  await sendPanel(page, items[0]);
  const B = `#na-panel [data-whs="${items[0]}"]`;
  await page.waitForSelector(`${B} [data-whs-q]`);
  const block = await text(page, B);
  for (const re of [/الخامة السادة اللي رايحة معاها/, /سلّم الخامة السادة مع الإرسال، على إيصال واحد/, /بيسلّم/, /الإدارة/, /على الإيصال/, /مج سيراميك أبيض/, /على الرف ٥/, /قطعة واحدة منهم محجوزة ليه/, /قطعة واحدة منهم هالك مستني الإدارة/, /إيصال تسليم واحد لـ مطبعة النور: قطعة واحدة، من غير أسعار\./]) assert.match(block, re);
  assert.strictEqual(rowShelf, '٥', '#282 point 6: the job\'s row says the same shelf');
  assert.doesNotMatch(block, /١ منهم|لـمطبعة/, '#282 points 1 and 4');
  assert.strictEqual(await page.locator(`${B} [data-whs-on]:checked`).count(), 1, 'ticked by itself');
  assert.strictEqual(await page.inputValue(`${B} [data-whs-q]`), '١', '#282 point 5: the page\'s digits');
  assert.strictEqual(await page.locator('#na-panel [data-wh-slip]').count(), 0, 'no second way beside «إرسال»');
  // Five on the shelf, one held by the waste: five typed is more than is free.
  await page.fill(`${B} [data-whs-q]`, '٥');
  await page.waitForFunction((sel) => /أكتر من المتاح/.test(document.querySelector(sel).textContent), B);
  await page.fill(`${B} [data-whs-q]`, '١');
  // #265 and #282 points 2 and 3: at 1366 and on a phone, the order number and the code whole, a box for 4 digits.
  fine(await layout(page, B), 'ar 1366');
  await page.setViewportSize({ width: 360, height: 780 });
  fine(await layout(page, B), 'ar 360');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth) <= 1, 'nothing sideways');
  await page.setViewportSize({ width: 1366, height: 900 });
  // (The waste rejected: the rest as before.)
  await asOwner(`/api/admin/warehouse/waste/${w.note.id}/decide`, 'POST', { approve: false, why: 'test' });
  // Typed 2 (one spare): the total and the button say so.
  await page.fill(`${B} [data-whs-q]`, '٢');
  assert.strictEqual(await text(page, `${B} [data-whs-total]`), '٢');
  assert.match(await text(page, `#na-panel [data-send-go="${items[0]}"]`), /إرسال وتسليم الخامة السادة \(قطعتين\)/);
  assert.match(await text(page, `${B} [data-whs-slip]`), /إيصال تسليم واحد لـ مطبعة النور: قطعتين، من غير أسعار\./);
  await shot(page, 'send-block-ar-1366');
  // Sent: the slip made with it, printed from the panel.
  const popup = ctx.waitForEvent('page');
  await page.click(`#na-panel [data-send-go="${items[0]}"]`);
  (await popup).close().catch(() => {});
  await page.waitForSelector(`${B} [data-whs-print]`);
  assert.match(await text(page, B), /اتعمل إيصال التسليم WS-0001 مع الإرسال: قطعتين لـ مطبعة النور\./);
  assert.deepStrictEqual(await printRow(page, B), { inRule: false, under: true }, '#282 point 7: «اطبع» on its own row');
  await shot(page, 'send-made-ar-1366');
  assert.strictEqual(await atHouse(), 2);
  await page.click(`${B} [data-whs-print]`);
  await page.waitForSelector('iframe.wh-print-frame', { state: 'attached' });
  const paper = await page.evaluate(() => document.querySelector('iframe.wh-print-frame').contentDocument.body.textContent.replace(/[⁦-⁩]/g, '').replace(/\s+/g, ' '));
  for (const re of [/إيصال تسليم خامات/, /WS-0001/, /مطبعة النور/, /المجموع\s*٢/, /توقيع المستلم من المطبعة\/الورشة/]) assert.match(paper, re);
  // The next job: more than the shelf (3 left) stops the send, in the warehouse's words, and nothing goes out.
  await page.click('#na-panel [data-panel-close]');
  await sendPanel(page, items[1]);
  const B2 = `#na-panel [data-whs="${items[1]}"]`;
  await page.waitForSelector(`${B2} [data-whs-q]`);
  await page.fill(`${B2} [data-whs-q]`, '4');
  await page.waitForFunction((sel) => /أكتر من الرف/.test(document.querySelector(sel).textContent), B2);
  const popup2 = ctx.waitForEvent('page').catch(() => null);
  await page.click(`#na-panel [data-send-go="${items[1]}"]`);
  await page.waitForFunction(() => /الرف عندنا عليه/.test((document.querySelector('#na-panel .send-msg') || {}).textContent || ''));
  const p2 = await Promise.race([popup2, new Promise((r) => setTimeout(() => r(null), 500))]);
  if (p2) await p2.close().catch(() => {});
  assert.strictEqual(await atHouse(), 2, 'nothing handed over');
  const sends = (await asOwner('/api/admin/queue')).waiting.find((i) => i.id === items[1]);
  assert.ok(sends && !(sends.sends || []).length, 'and nothing sent');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

// Stage 2 (proposal 15, picture 1b): whoever sends without the tick: the slip goes with the send and waits for the
// place's storekeeper; nothing leaves the shelf until «سلّم» in «المخزن» → «المطابع والورش».
test('Operations (no tick): the slip waits for the storekeeper, handed over from “Printers & workshops”; English; a phone: nothing sideways', async () => {
  let { ctx, page } = await open({ who: 'karim' });
  await sendPanel(page, items[2]);
  const K = `#na-panel [data-whs="${items[2]}"]`;
  await page.waitForSelector(`${K} [data-whs-on]`);
  const said = await text(page, K);
  for (const re of [/الخامة السادة اللي رايحة معاها/, /ابعت إيصال الخامة السادة مع الإرسال، وأمين .+ يسلّمه/, /مستني أمين .+ يسلّمه\./]) assert.match(said, re);
  assert.match(await text(page, `#na-panel [data-send-go="${items[2]}"]`), /إرسال مع إيصال الخامة السادة/);
  await shot(page, 'send-ask-ar-1366', K);
  const popup = ctx.waitForEvent('page');
  await page.click(`#na-panel [data-send-go="${items[2]}"]`);
  (await popup).close().catch(() => {});
  await page.waitForSelector(`${K} [data-whs-print]`);
  assert.match(await text(page, K), /اتعمل إيصال التسليم WS-0002 مع الإرسال.*لـ مطبعة النور من .+، مستني أمين .+ يسلّم/);
  assert.deepStrictEqual(await printRow(page, K), { inRule: false, under: true }, '#282 point 7: «اطبع» on its own row');
  await page.setViewportSize({ width: 360, height: 780 });
  assert.deepStrictEqual(await printRow(page, K), { inRule: false, under: true }, '#282 point 7: on a phone too');
  await shot(page, 'send-ask-made-ar-360', K);
  assert.strictEqual(await atHouse(), 2, 'nothing left the shelf yet');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
  // #282 point 8, in English: “the storekeeper at {place}”, never “Warehouse’s storekeeper”; #265 at 1366 and a phone.
  ({ ctx, page } = await open({ who: 'karim', lang: 'en' }));
  await sendPanel(page, items[3]);
  const KE = `#na-panel [data-whs="${items[3]}"]`;
  await page.waitForSelector(`${KE} [data-whs-q]`);
  const en = await text(page, KE);
  for (const re of [/Send the blanks’ slip with it, for the storekeeper at \S.* to hand over/, /Handed over by ?The storekeeper at /, /It waits for the storekeeper at .+ to hand it over\./]) assert.match(en, re);
  assert.doesNotMatch(en, /’s storekeeper/);
  assert.strictEqual(await page.inputValue(`${KE} [data-whs-q]`), '1', 'English digits in English');
  fine(await layout(page, KE), 'en 1366');
  await shot(page, 'send-ask-en-1366', KE);
  await page.setViewportSize({ width: 360, height: 780 });
  fine(await layout(page, KE), 'en 360');
  await shot(page, 'send-ask-en-360', KE);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
  // Management: «مطلوب النهارده», then «المطابع والورش»: the slip waiting, «سلّم».
  ({ ctx, page } = await open());
  await goTab(page, 'warehouse');
  await page.waitForFunction(() => /إيصال اتعمل مع الإرسال، مستني يتسلّم/.test(document.querySelector('#wh-root').textContent));
  await page.click('#wh-root [data-wh-view="ws"]');
  await page.waitForSelector('#wh-root [data-ws-pending="WS-0002"] [data-ws-hand]');
  assert.match(await text(page, '#wh-root .ws-pending'), /إيصالات مستنية تتسلّم.*WS-0002.*مطبعة النور.*مستني أمين .+ يسلّمه/);
  await shot(page, 'ws-pending-ar-1366', '#wh-root .ws-pending');
  await page.click('#wh-root [data-ws-pending="WS-0002"] [data-ws-hand]');
  await page.waitForFunction(() => [...document.querySelectorAll('#toast-root .toast')].some((x) => /اتسلّم WS-0002 لـ⁨?مطبعة النور/.test(x.textContent)));
  await page.waitForSelector('#wh-root [data-ws-slip="WS-0002"]');
  assert.match(await text(page, '#wh-root [data-ws-slip="WS-0002"]'), /\(اتطلب مع الإرسال من كريم عادل\)/);
  assert.strictEqual(await atHouse(), 3, 'handed over now');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
  // English, a phone: Management hands over with the send.
  ({ ctx, page } = await open({ lang: 'en', width: 360 }));
  await sendPanel(page, items[3]);
  const B = `#na-panel [data-whs="${items[3]}"]`;
  await page.waitForSelector(`${B} [data-whs-q]`);
  const block = await text(page, B);
  for (const re of [/The blanks going with it/, /Hand the blanks over with the send, on one slip/, /On the slip/, /One hand-over slip to مطبعة النور: 1 piece, with no prices\./]) assert.match(block, re);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 1, `${wide}px sideways`);
  const tight = await page.$$eval(`${B} input, ${B} select`, (els) => els.filter((e) => e.offsetParent && e.type !== 'checkbox' && e.getBoundingClientRect().height < 39.5).length);
  assert.strictEqual(tight, 0, 'big enough to tap');
  await shot(page, 'send-block-en-360');
  // Unticked: nothing on a slip, the button its own words.
  await page.click(`${B} [data-whs-on]`);
  await page.waitForFunction((sel) => /storekeeper hands them over/.test(document.querySelector(sel).textContent), B);
  assert.match(await text(page, `#na-panel [data-send-go="${items[3]}"]`), /^\s*Send\s*$/);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

// Stage 2 (proposal 4, picture 1a): Main is short and Nasr City has it free: two cards, «مخزن مدينة نصر تسلّمهم
// للمطبعة/الورشة» chosen by itself; sent: Nasr City's own slip, waiting for its storekeeper.
test('Main short, Nasr City has it: the two cards; sent with the first, Nasr City\'s own slip waits there', async () => {
  const nasr = (await asOwner('/api/admin/warehouse/places', 'POST', { name: { ar: 'مخزن مدينة نصر', en: 'Nasr City store' } })).added;
  await asOwner('/api/admin/warehouse/receipts', 'POST', { partyId: sup, lines: [{ materialId: mat, variantId: vid, qty: 3 }], place: nasr });
  // Main's last two go with the jobs before it (WS-0003, WS-0004): none left there for this one.
  for (const id of [items[1], items[3]]) await asOwner(`/api/admin/items/${id}/send`, 'POST', { houseId, channel: 'whatsapp', due: today, formats: ['pdf'], slip: { place: 'main', lines: [{ materialId: mat, variantId: vid, qty: 1 }] } });
  const { ctx, page } = await open();
  await sendPanel(page, items[4]);
  const B = `#na-panel [data-whs="${items[4]}"]`;
  await page.waitForSelector(`${B} [data-whs-cover]`);
  const said = await text(page, B);
  for (const re of [/ناقص ١ في/, /فيه ٣ في مخزن مدينة نصر/, /مخزن مدينة نصر تسلّمهم للمطبعة\/الورشة/, /إيصال لوحده لـ قطعة واحدة: بيظهر في «مطلوب النهارده» عند أمين مخزن مدينة نصر\./, /تحويل لـ .+ الأول/, /الإيصال ده فيه اللي في .+ بس/]) assert.match(said, re);
  assert.strictEqual(await page.locator(`${B} [data-whs-cover][value="there"]:checked`).count(), 1, 'the first card by itself');
  // Choosing the other card and back: in place, the same panel.
  await page.check(`${B} [data-whs-cover][value="stock"]`);
  assert.strictEqual(await page.locator(`${B} .whs-card.on input[value="stock"]`).count(), 1);
  await page.check(`${B} [data-whs-cover][value="there"]`);
  await shot(page, 'send-cover-ar-1366');
  const popup = ctx.waitForEvent('page');
  await page.click(`#na-panel [data-send-go="${items[4]}"]`);
  (await popup).close().catch(() => {});
  await page.waitForSelector(`${B} [data-whs-print]`);
  assert.match(await text(page, B), /اتعمل إيصال التسليم WS-0005 مع الإرسال: قطعة واحدة لـ مطبعة النور من مخزن مدينة نصر، مستني أمين مخزن مدينة نصر يسلّمهم\./);
  const ws = await asOwner('/api/admin/warehouse/workshops');
  assert.deepStrictEqual(ws.pending.map((n) => [n.no, n.placeId, n.waits]), [['WS-0005', nasr, 'there']]);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

// Stage 3 (proposal 13, picture ni-w6b): POD-…'s order cancelled with its 2 mugs at Al Nour (WS-0001): the next job sent
// there counts them first: no slip, nothing moves; the item page lists them, the free one with «اطلب رجوعهم».
test('Free at Al Nour: counted first, set aside with the send, no slip; the item page lists ours there', async () => {
  await asOwner(`/api/admin/orders/${orders[0].id}/cancel`, 'POST', { reason: 'test' });
  const before = await atHouse();
  const { ctx, page } = await open();
  await sendPanel(page, items[5]);
  const B = `#na-panel [data-whs="${items[5]}"]`;
  await page.waitForFunction((sel) => /بتوعنا فاضيين/.test((document.querySelector(sel) || {}).textContent || ''), B);
  const said = await text(page, B);
  for (const re of [/من مطبعة النور: عندهم ٢ بتوعنا فاضيين، بيتحسبوا الأول\./, /عند مطبعة النور/, /٢ بتوعنا فاضيين/, /من POD-\d+ اللي اتلغى/, /هيتخصص له ١/, /مفيش إيصال: القطع عندهم أصلًا\./, /بيتسجل في حركات الصنف «اتخصص لـ POD-\d+ عند مطبعة النور»، ومفيش قطعة بتتحرك\./]) assert.match(said, re);
  await shot(page, 'send-athouse-ar-1366');
  const popup = ctx.waitForEvent('page');
  await page.click(`#na-panel [data-send-go="${items[5]}"]`);
  (await popup).close().catch(() => {});
  await page.waitForFunction((sel) => /مفيش حاجة اتحركت/.test((document.querySelector(sel) || {}).textContent || ''), B);
  assert.match(await text(page, B), /اتخصص قطعة واحدة لـ POD-\d+ عند مطبعة النور، على WS-0001: مفيش حاجة اتحركت\./);
  assert.strictEqual(await atHouse(), before, 'nothing moved');
  // The item page: «عند المطابع والورش», the free one with «اطلب رجوعهم».
  await page.click('#na-panel [data-panel-close]');
  await goTab(page, 'warehouse');
  await page.click('#wh-root [data-wh-view="items"]');
  await page.waitForSelector(`#wh-root [data-wh-item="${mat}"]`);
  await page.click(`#wh-root [data-wh-item="${mat}"]`);
  await page.waitForSelector('#wh-root [data-wh-houses]');
  const card = await text(page, '#wh-root [data-wh-houses]');
  for (const re of [/عند المطابع والورش/, /مطبعة النور/, /WS-0001/, /فاضيين/, /اتخصص/, /اطلب رجوعهم/, /من POD-\d+ اللي اتلغى/]) assert.match(card, re);
  await shot(page, 'item-athouse-ar-1366', '#wh-root [data-wh-houses]');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
