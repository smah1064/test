'use strict';

// «المخزن» → «التحويلات» in the browser against a real server (public/js/admin-warehouse-tr.js and the transfer-gap
// card of public/js/admin-warehouse-decide.js; pictures pl-4a … pl-4d; W-85, W-90 points 8, 9 and 11). Two of our
// places (Main and Nasr City), a storekeeper in each. Main's storekeeper makes TR-0001 from the screen: the T-shirt
// scanned, the mugs found by name, what Main has free under each box, «بعد التحويل»; pieces held for a paid order are
// asked first («لأ، سيبهم»); sent, its slip printed (a QR, never a price). In English he sends the rest of the mugs,
// held piece and all («Send them anyway»), and cancels one sent by mistake. Nasr City's storekeeper finds both in his to-do, counts TR-0002 all good
// (the green line) and TR-0001 with a broken mug and its photo (missing works itself out); the gap goes to Management,
// who decides it in «الموافقات» with the one choice, «هالك علينا». Arabic and English, 1366 and 360 px: nothing goes
// sideways, finger-size controls, no page errors. Screenshots: WH_SHOTS=<dir>.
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
let nasr;
let photoFile;
const ids = {};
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
async function addMember(username, name) {
  const r = await asOwner('/api/admin/staff', 'POST', { name, username, roles: ['warehouse'] });
  const s = await post('/api/admin/setup', { token: new URL(r.setupLink).searchParams.get('setup'), password: `${username}-long-password` });
  assert.strictEqual(s.status, 200);
  return r.id;
}
const lineAt = async (materialId, variantId, place) => (await asOwner(`/api/admin/warehouse?place=${place}`)).items.find((x) => x.id === materialId).lines.find((l) => l.id === variantId);

test.before(async () => {
  srv = await startServer({ requireApproval: false });
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  const sup = (await asOwner('/api/admin/parties', 'POST', { name: 'شركة النيل للخامات' })).id;
  const mug = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'مج سيراميك أبيض', unit: 'piece', kind: 'blank', productId: 'mug', lowAt: 10, suppliers: [{ partyId: sup, price: 36 }] })).item;
  const tee = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'تيشيرت قطن سادة', unit: 'piece', kind: 'blank', productId: 'tshirt', lowAt: 10, suppliers: [{ partyId: sup, price: 95 }] })).item;
  const v11 = mug.lines.find((l) => l.colorId === 'white').id;
  const wS = tee.lines.find((l) => l.colorId === 'white' && /^S$/i.test((l.size && (l.size.en || l.size)) || '')) || tee.lines.find((l) => l.colorId === 'white');
  Object.assign(ids, { mug: mug.id, v11, tee: tee.id, wS: wS.id });
  await asOwner('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: mug.id, qty: 1 }] });
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines: [
    ...mug.lines.map((l) => ({ materialId: mug.id, variantId: l.id, counted: l.id === v11 ? 60 : 0, unitCost: 36 })),
    ...tee.lines.map((l) => ({ materialId: tee.id, variantId: l.id, counted: l.id === wS.id ? 18 : 0, unitCost: 95 })),
  ] });
  // A paid mug order: one mug held for it at Main (the production place).
  await mugOrder();
  assert.strictEqual((await lineAt(mug.id, v11, 'main')).reserved, 1, 'one mug held for a paid order');
  // Our second place, and a storekeeper in each.
  nasr = (await asOwner('/api/admin/warehouse/places', 'POST', { name: { ar: 'مدينة نصر', en: 'Nasr City' } })).added;
  const mahmoud = await addMember('mahmoud', 'محمود حسن');
  const karim = await addMember('karim', 'كريم عادل');
  await asOwner(`/api/admin/warehouse/places-of/${mahmoud}`, 'PUT', { places: ['main'] });
  await asOwner(`/api/admin/warehouse/places-of/${karim}`, 'PUT', { places: [nasr] });
  photoFile = path.join(os.tmpdir(), `wh-tr-broken-${process.pid}.jpg`);
  await sharp({ create: { width: 800, height: 600, channels: 3, background: { r: 230, g: 236, b: 245 } } }).jpeg().toFile(photoFile);
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
  if (photoFile) fs.rmSync(photoFile, { force: true });
});

async function open({ who = 'owner', width = 1366, lang = 'ar', view = 'tr' } = {}) {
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
  if (view === 'approvals') { await goTab(page, 'approvals'); return { ctx, page }; }
  await goTab(page, 'warehouse');
  if (view === 'tr') {
    await page.click('#wh-root [data-wh-view="tr"]');
    await page.waitForSelector('#wh-root .tr-list');
  }
  return { ctx, page };
}
const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(200); await wholePage(page, path.join(SHOTS, `${name}.png`)); } };
// (Names and numbers in a sentence are kept apart with Unicode isolates and marks: read without them.)
const plain = (s) => String(s == null ? '' : s).replace(/[‎‏⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();
const text = async (page, sel) => plain(await page.textContent(sel));
const toast = (page, re) => page.waitForFunction((src) => [...document.querySelectorAll('#toast-root .toast')].some((x) => new RegExp(src).test(x.textContent.replace(/[⁦-⁩]/g, ''))), re.source);
async function noSideways(page, where, root = '#wh-root .wh-body') {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 1, `${where}: ${wide}px sideways`);
  const small = await page.$$eval(`${root} button, ${root} input:not([type=file]), ${root} select`, (els) => els.filter((e) => e.offsetParent && !e.classList.contains('ws-x') && !e.classList.contains('in-x') && e.getBoundingClientRect().height < 37.5).map((e) => `${e.tagName}.${e.className} ${Math.round(e.getBoundingClientRect().height)}`));
  assert.deepStrictEqual(small, [], `${where}: too small to tap`);
}
/** The send form's box of a line. */
const box = (mid, vid) => `#wh-root [data-tr-q="${mid}"][data-v="${vid}"]`;
async function addByName(page, q) {
  await page.fill('#wh-root [data-tr-find]', q);
  await page.waitForSelector('#wh-root .tr-send .in-found [data-tr-pick]');
  await page.click('#wh-root .tr-send .in-found [data-tr-pick="0"]');
}

test('Main\'s storekeeper sends TR-0001 from the screen (Arabic, 1366): scan and name, what Main has free, «بعد التحويل», a held mug asked first, the slip printed', async () => {
  const { ctx, page } = await open({ who: 'mahmoud' });
  assert.match(await text(page, '#wh-root .tr-list'), /مفيش تحويلات هنا لسه/);
  assert.match(await text(page, '#wh-root .tr-nums'), /مفيش حاجة في الطريق/);
  assert.match(await text(page, '#wh-root .wh-body'), /التحويل مش قيد في الدفاتر/, 'the rule, for whoever doesn\'t see prices');
  assert.strictEqual(await page.locator('#wh-root .wnum.lock').count(), 0, 'no value without «يشوف الأسعار»');
  await page.click('#wh-root [data-tr-new]');
  await page.waitForSelector('#wh-root #tr-send');
  // From: his only place; to: the other.
  assert.strictEqual(await page.inputValue('#wh-root [data-tr-from]'), 'main');
  assert.strictEqual(await page.locator('#wh-root [data-tr-from] option').count(), 1);
  assert.strictEqual(await page.inputValue('#wh-root [data-tr-to]'), nasr);
  assert.match(await text(page, '#wh-root .tr-send .in-by'), /محمود حسن/);
  // The T-shirt scanned (its label's code typed into the scan sheet), the mugs found by name.
  await page.click('#wh-root [data-tr-scan]');
  await page.fill('.wh-scan #wh-scan-q', 'تيشيرت');
  await page.waitForSelector('.wh-scan [data-wh-pick]');
  const pick = await page.$$eval('.wh-scan [data-wh-pick]', (els, n) => els.findIndex((e) => e.textContent.includes(n)), 'أبيض');
  await page.click(`.wh-scan [data-wh-pick="${Math.max(0, pick)}"]`);
  await page.waitForSelector('#wh-root [data-tr-item]');
  await addByName(page, 'مج سيراميك');
  await page.waitForSelector(`${box(ids.mug, ids.v11)}`);
  // What Main has free under each box: 18 white S; 59 mugs (one held for a paid order: amber).
  const avS = await page.evaluate((sel) => document.querySelector(sel).closest('td').querySelector('.tr-av').textContent, box(ids.tee, ids.wS));
  assert.strictEqual(avS, 'متاح ١٨');
  const avMug = await page.evaluate((sel) => { const s = document.querySelector(sel).closest('td').querySelector('.tr-av'); return [s.textContent, s.className]; }, box(ids.mug, ids.v11));
  assert.deepStrictEqual(avMug, ['متاح ٥٩', 'tr-av res']);
  assert.match(await text(page, '#wh-root .tr-send'), /على الرف ٦٠، منهم ١ محجوزين/);
  // Typed: 6 T-shirts, 60 mugs (the held one too): the rule says it will ask.
  await page.fill(box(ids.tee, ids.wS), '٦');
  await page.fill(box(ids.mug, ids.v11), '60');
  assert.match(await text(page, '#wh-root [data-tr-live]'), /والباقي محجوز لطلبات مدفوعة. هيسألك قبل ما يبعت/);
  assert.match(await text(page, '#wh-root [data-tr-total]'), /٦٦ قطعة ?، سطرين/);
  const effect = await text(page, '#wh-root .tr-effect');
  assert.match(effect, /بعد التحويل/);
  assert.match(effect, /١٨ ← ١٢ ?الحد ١٠/, 'Main now and after, its minimum');
  assert.match(effect, /مدينة نصر لما يوصل/);
  assert.strictEqual(await page.locator('#wh-root .tr-value').count(), 0, 'no value for the storekeeper (W-90 point 11)');
  await shot(page, 'tr-send-ar-1366');
  await noSideways(page, 'send, 1366');
  // «ابعت التحويل»: the held mug asked first; «لأ، سيبهم» sends nothing.
  await page.click('#wh-root [data-tr-send]');
  await page.waitForSelector('dialog.cc-ask[open]');
  assert.match(plain(await page.textContent('dialog.cc-ask')), /تبعت قطع محجوزة لطلب مدفوع؟.*مج سيراميك أبيض.*١ محجوزين لطلبات مدفوعة.*لأ، سيبهم.*ابعتهم برضه/);
  await page.click('dialog.cc-ask [data-cc-ask="no"]');
  assert.deepStrictEqual((await asOwner('/api/admin/warehouse/transfers')).sent, [], 'nothing sent');
  await page.waitForSelector('#wh-root #tr-send');
  // Twelve mugs (above Main's minimum): sent; the toast, the slip, printed at once.
  await page.fill(box(ids.mug, ids.v11), '12');
  assert.match(await text(page, '#wh-root [data-tr-live]'), /المخزن هيفضل فوق حده في كل السطور|فوق حده/);
  await page.click('#wh-root [data-tr-send]');
  await toast(page, /TR-0001 اتبعت لـ\s?مدينة نصر: الإذن بيتطبع/);
  await page.waitForSelector('#wh-root [data-tr-slip="TR-0001"]');
  await page.waitForFunction(() => { const f = document.querySelector('iframe.wh-print-frame'); return f && /TR-0001/.test(f.contentDocument.body.textContent); });
  const printed = await page.evaluate(() => { const b = document.querySelector('iframe.wh-print-frame').contentDocument.body; return { text: b.textContent, qr: Boolean(b.querySelector('svg.tr-qrsvg path, svg.tr-qrsvg rect')) }; });
  assert.ok(printed.qr, 'the printed slip has its QR');
  for (const re of [/إذن تحويل بين أماكننا/, /من/, /المخزن/, /إلى/, /مدينة نصر/, /تيشيرت قطن سادة/, /مج سيراميك أبيض/, /المجموع\s*١٨/, /توقيع اللي استلم في/, /بعت:/]) assert.match(plain(printed.text), re);
  assert.ok(!/ج\.م|EGP|٣٦|٩٥/.test(printed.text), 'never a price on the slip');
  const slip = await text(page, '#wh-root .tr-slip');
  assert.match(slip, /إذن تحويل ?في الطريق/);
  assert.match(slip, /الغي التحويل ده/, 'the sending place may cancel it while it is on the way');
  assert.match(await text(page, '#wh-root .tr-onway'), /مستني يتعدّ في مدينة نصر/);
  // The list: «في الطريق», from ← to, its pieces.
  await page.click('#wh-root [data-tr-list]');
  await page.waitForSelector('#wh-root [data-tr-row]');
  const list = await text(page, '#wh-root .tr-list');
  assert.match(list, /🚚 في الطريق/);
  assert.match(list, /TR-0001 📍 المخزن ?← ?📍 مدينة نصر/);
  assert.match(list, /اتبعت النهارده/);
  assert.match(await text(page, '#wh-root .tr-nums'), /١٨ قطعة ?في الطريق ?TR-0001، من المخزن لـ\s?مدينة نصر/);
  await shot(page, 'tr-list-ar-1366');
  await noSideways(page, 'list, 1366');
  const line = await lineAt(ids.mug, ids.v11, 'main');
  assert.strictEqual(line.shelf, 48, 'twelve mugs left Main\'s shelf');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('On a phone (Arabic, 360) the list and the form fit; in English the held mug goes anyway («Send them anyway»), and one sent by mistake is cancelled', async () => {
  let { ctx, page } = await open({ who: 'mahmoud', width: 360 });
  await shot(page, 'tr-list-ar-360');
  await noSideways(page, 'list, 360');
  await page.click('#wh-root [data-tr-new]');
  await page.waitForSelector('#wh-root #tr-send');
  await addByName(page, 'تيشيرت');
  await page.waitForSelector('#wh-root [data-tr-item] .tr-av');
  await page.fill(box(ids.tee, ids.wS), '4');
  assert.match(await text(page, '#wh-root [data-tr-live]'), /هيتبعت برضه، والسطر يدخل «قرب يخلص» في المخزن/, 'under the minimum: a warning only (12 → 8, its minimum 10)');
  await shot(page, 'tr-send-ar-360');
  await noSideways(page, 'send, 360');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
  // English: the 48 mugs left at Main, the held one too.
  ({ ctx, page } = await open({ who: 'mahmoud', lang: 'en' }));
  await page.click('#wh-root [data-tr-new]');
  await page.waitForSelector('#wh-root #tr-send');
  assert.match(await text(page, '#wh-root .tr-send'), /From.*To.*Sending/);
  await addByName(page, 'مج سيراميك'); // (the item's own name, as it was typed)
  await page.waitForSelector(box(ids.mug, ids.v11));
  await page.fill(box(ids.mug, ids.v11), '48');
  assert.match(await text(page, '#wh-root [data-tr-live]'), /only 47 are free; the rest is reserved for paid orders/);
  await page.click('#wh-root [data-tr-send]');
  await page.waitForSelector('dialog.cc-ask[open]');
  assert.match(plain(await page.textContent('dialog.cc-ask')), /Send pieces reserved for a paid order\?.*No, keep them.*Send them anyway/);
  await page.click('dialog.cc-ask [data-cc-ask="ok"]');
  await toast(page, /TR-0002 sent to Nasr City: its slip is printing/);
  await page.waitForSelector('#wh-root [data-tr-slip="TR-0002"]');
  const slip = await text(page, '#wh-root .tr-slip .paper');
  assert.match(slip, /Transfer between our places/);
  assert.match(slip, /From ?Warehouse.*To ?Nasr City/);
  assert.match(await page.textContent('#wh-root .tr-slip .tr-route'), /→/);
  await noSideways(page, 'slip, English 1366');
  // One sent by mistake: cancelled by the sending place while it is on the way (asked first).
  await page.click('#wh-root [data-tr-list]');
  await page.waitForSelector('#wh-root .tr-list');
  await page.click('#wh-root [data-tr-new]');
  await page.waitForSelector('#wh-root #tr-send');
  await addByName(page, 'تيشيرت');
  await page.waitForSelector(box(ids.tee, ids.wS));
  await page.fill(box(ids.tee, ids.wS), '1');
  await page.click('#wh-root [data-tr-send]');
  await toast(page, /TR-0003 sent to Nasr City/);
  await page.waitForSelector('#wh-root [data-tr-slip="TR-0003"] [data-tr-cancel]');
  await page.click('#wh-root [data-tr-cancel]');
  await page.waitForSelector('dialog.ask-form[open]');
  assert.match(plain(await page.textContent('dialog.ask-form')), /Cancel TR-0003\?.*The pieces go back on the shelf at Warehouse, as if they never left/);
  await page.click('dialog.ask-form button[value="ok"]');
  await toast(page, /TR-0003 cancelled: the pieces are back on the shelf/);
  await page.waitForFunction(() => /Cancelled: the pieces went back on the shelf/.test(document.querySelector('#wh-root .tr-slip').textContent.replace(/[\u2066-\u2069]/g, '')));
  assert.strictEqual(await page.locator('#wh-root [data-tr-cancel]').count(), 0);
  assert.strictEqual((await lineAt(ids.tee, ids.wS, 'main')).shelf, 12, 'back on Main\'s shelf');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
  const sent = (await asOwner('/api/admin/warehouse/transfers')).sent;
  assert.deepStrictEqual(sent.map((n) => n.no).sort(), ['TR-0001', 'TR-0002']);
  assert.ok(sent.find((n) => n.no === 'TR-0002').reservedSent, 'sent with the held piece, as he said');
});

test('Nasr City\'s storekeeper: both in his to-do; TR-0002 all good (360), TR-0001 with a broken mug and its photo (1366)', async () => {
  let { ctx, page } = await open({ who: 'karim', width: 360, view: 'home' });
  assert.strictEqual(plain(await page.textContent('#wh-root [data-wh-view="tr"] .n')), '٢', 'the badge on «التحويلات»');
  await page.click('#wh-root [data-wh-view="tr"]');
  await page.waitForSelector('#wh-root .tr-list [data-tr-row]');
  assert.strictEqual(await page.locator('#wh-root .tr-list .btn-dark[data-tr-open]').count(), 2, 'two to count');
  assert.match(await text(page, '#wh-root .tr-list'), /✓ خلص.*TR-0003.*اتلغى: رجع رف اللي بعت/, 'the cancelled one, done');
  assert.strictEqual(await page.locator('#wh-root [data-tr-new]').count(), 1, 'he sends from his own place');
  // TR-0002: all 48 arrived good, nothing typed: the green line.
  const sent = (await asOwner('/api/admin/warehouse/transfers')).sent;
  ids.tr1 = sent.find((n) => n.no === 'TR-0001').id;
  await page.click(`#wh-root [data-tr-row="${sent.find((n) => n.no === 'TR-0002').id}"] [data-tr-open]`);
  await page.waitForSelector('#wh-root [data-tr-recv="TR-0002"]');
  const recv = await text(page, '#wh-root .tr-recv');
  assert.match(recv, /استلام تحويل ?TR-0002/);
  assert.match(recv, /من المخزن: اتبعت النهارده/);
  assert.match(recv, /مفيش فرق: كله وصل سليم \(٤٨ قطعة\)، وبيدخل رف مدينة نصر/);
  assert.strictEqual(await page.locator('#wh-root .tr-slip [data-tr-cancel]').count(), 0, 'only the sending place cancels');
  await shot(page, 'tr-receive-ar-360');
  await noSideways(page, 'receive, 360');
  await page.click('#wh-root [data-tr-save]');
  await toast(page, /TR-0002 اتستلم: كله على الرف/);
  await page.waitForSelector('#wh-root [data-tr-counted="TR-0002"]');
  assert.match(await text(page, '#wh-root .tr-counted'), /كله وصل سليم، وعلى رف مدينة نصر/);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
  // TR-0001 on a computer: the mugs 11 good, 1 broken; missing fills itself.
  ({ ctx, page } = await open({ who: 'karim' }));
  await page.click(`#wh-root [data-tr-row="${ids.tr1}"] [data-tr-open]`);
  await page.waitForSelector('#wh-root [data-tr-recv="TR-0001"]');
  const mugRow = await page.$$eval('#wh-root [data-tr-line]', (rows) => rows.findIndex((r) => /مج/.test(r.textContent)));
  assert.strictEqual(await page.inputValue(`#wh-root [data-tr-c="${mugRow}:good"]`), '١٢', 'good: what was sent, until counted');
  await page.fill(`#wh-root [data-tr-c="${mugRow}:good"]`, '11');
  assert.strictEqual(await page.inputValue(`#wh-root [data-tr-c="${mugRow}:missing"]`), '١', 'missing: sent − good − damaged');
  await page.fill(`#wh-root [data-tr-c="${mugRow}:damaged"]`, '1');
  assert.strictEqual(await page.inputValue(`#wh-root [data-tr-c="${mugRow}:missing"]`), '٠');
  assert.match(await text(page, '#wh-root [data-tr-boxes]'), /١٨ ?اتبعت ?١٧ ?سليم ?١ ?بايظ ?٠ ?ناقص/);
  assert.match(await text(page, '#wh-root [data-tr-rule]'), /فيه فرق قطعة واحدة: ١ بايظ و٠ ناقص/);
  await page.setInputFiles('#wh-root [data-tr-file]', photoFile);
  await page.waitForSelector('#wh-root .tr-recv .ws-ph img');
  await shot(page, 'tr-receive-ar-1366');
  await noSideways(page, 'receive, 1366');
  await page.click('#wh-root [data-tr-save]');
  await toast(page, /TR-0001 اتستلم، والفرق راح للإدارة/);
  await page.waitForSelector('#wh-root [data-tr-counted="TR-0001"]');
  const counted = await text(page, '#wh-root .tr-counted');
  assert.match(counted, /مستني الإدارة/);
  assert.match(counted, /السليم \(١٧\) دخل رف مدينة نصر. الفرق \(قطعة واحدة\) لسه «في الطريق» لحد ما الإدارة تقرر/);
  assert.match(await text(page, '#wh-root .wh-body'), /الفرق مستني قرار الإدارة في «الموافقات»/);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
  const n = (await asOwner('/api/admin/warehouse/transfers')).waiting[0];
  assert.deepStrictEqual([n.no, n.gap.pieces, (n.photos || []).length], ['TR-0001', 1, 1]);
});

test('Management: the list\'s value; the gap in «الموافقات» with its one decision, «هالك علينا» (Arabic 1366, English 360)', async () => {
  let { ctx, page } = await open();
  const nums = await text(page, '#wh-root .tr-nums');
  assert.match(nums, /مستني الإدارة/);
  assert.match(nums, /قيمة اللي في الطريق ?الإدارة والحسابات بس/);
  assert.match(nums, /٣٦ ج\.م\./, 'the broken mug, still on the way');
  assert.match(await text(page, '#wh-root .wh-body'), /التحويل والدفاتر/);
  assert.strictEqual(await page.locator('#wh-root .tr-list [data-wh-approvals]').count(), 1);
  await page.click('#wh-root .tr-list [data-wh-approvals]');
  await page.waitForSelector('#apv-wh .whd-card[data-whd-tr]');
  const card = await text(page, '#apv-wh [data-whd-tr]');
  for (const re of [/^فرق تحويل ?الإدارة بس ?قرار كل فرق للإدارة دايمًا/, /📍 المخزن ?← ?📍 مدينة نصر، ?TR-0001/, /📍 اتعدّ في مدينة نصر، النهارده/, /اتبعت ١٨، ووصل ١٧ سليم، ١ بايظ \(بالصور\)، ٠ ناقص. الفرق: قطعة واحدة، ٣٦ ج\.م\./,
    /هالك علينا ?٣٦ ج\.م\. بتتسجل هالك \(٥٤٠٠\)/, /مفيش «المطبعة\/الورشة تتحمّل» هنا/, /لحد ما تقرر، الفرق محسوب «في الطريق» من المخزن لـ\s?مدينة نصر، ولسه في ١٣٠٠/, /اعتمد: هالك علينا$/]) assert.match(card, re);
  await page.waitForFunction(() => { const i = document.querySelector('#apv-wh [data-whd-tr] img[data-whd-photo]'); return i && i.src.startsWith('blob:') && i.naturalWidth > 0; });
  assert.strictEqual(await page.locator('#apv-wh [data-whd-tr] button:not([data-whd-zoom])').count(), 1, 'one decision');
  await shot(page, 'tr-decide-ar-1366');
  await noSideways(page, 'approvals, 1366', '#apv-wh');
  await page.click('#apv-wh [data-whd-tr-ok]');
  await page.waitForFunction(() => /TR-0001: .*هالك علينا/.test((document.querySelector('#apv-wh .whd-flash') || {}).textContent || ''));
  assert.strictEqual(await page.locator('#apv-wh [data-whd-tr]').count(), 0);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
  const n = (await asOwner('/api/admin/warehouse/transfers')).done.find((x) => x.no === 'TR-0001');
  assert.deepStrictEqual([n.status, n.decision.wastedCost], ['received', 36]);
  // In English on a phone: the transfer's own page says what Management decided.
  ({ ctx, page } = await open({ lang: 'en', width: 360 }));
  await page.click(`#wh-root [data-tr-row="${n.id}"] [data-tr-open]`);
  await page.waitForSelector('#wh-root [data-tr-counted="TR-0001"]');
  const counted = await text(page, '#wh-root .tr-counted');
  assert.match(counted, /Management decided: the gap \(1 piece\) is our waste \(EGP\s?36(\.00)?\)/);
  assert.match(await text(page, '#wh-root .tr-slip .paper'), /Transfer between our places.*TR-0001/);
  await noSideways(page, 'transfer, English 360');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
