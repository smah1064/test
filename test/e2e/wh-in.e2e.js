'use strict';

// «المخزن» → «استلام» in the browser against a real server (public/js/admin-warehouse-in.js; picture wh-3; W-32 to
// W-36, customer returns W-20, W-51, W-65): the supplier's bill waiting to be received fills the receipt note; the
// pieces counted per size × colour (Arabic digits too), each colour's total and the note's; a quantity that isn't a
// number and an empty note are refused with the reason said; «سجّل الاستلام» makes IN-0001 in the person's name; the bill
// matched to it for Management (125 billed, 100 counted: 25 short, still on the way, its value); «🏷️ اطبع ملصقات» opens the
// labels for the note; cartons received before their bill wait in «وصلت ومستنية فاتورة» until matched to the bill
// Finance enters; the storekeeper (the «المخزن» role) counts the rest blind, with no prices and no match; «مرتجع من عميل»:
// a cancelled order's mug found by its number and put back on the shelf (RT-0001); both languages; on a phone nothing
// goes sideways; no page or console errors. WH_SHOTS=<dir> saves the screenshots (ar 1366, en 1366, ar 360).
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { madeOutside } = require('../made-outside');
const { wholePage } = require('./wh-shot'); // (the docs' pictures)
const { issuedBefore300 } = require('../issued-before-300');

const SHOTS = process.env.WH_SHOTS || '';
let srv;
let browser;
let token;
const M = {};
const P = {};
let mugOrder;
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
async function addMember(name, username, roles) {
  const r = await asOwner('/api/admin/staff', 'POST', { name, username, roles });
  await post('/api/admin/setup', { token: new URL(r.setupLink).searchParams.get('setup'), password: `${username}-long-password` });
}
/** A paid order of one mug (approved when it waits for our review). */
async function mug(name) {
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } })).json();
  for (const f of r.files) await fetch(`${srv.base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await art(2590, 1049) : await art(60, 52) });
  await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const proof = (await (await fetch(`${srv.base}/api/designs/${r.id}/proof`)).json()).proofHash;
  const o = await post('/api/orders', { customer: { name, phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash: proof } } });
  assert.strictEqual(o.status, 201, await o.clone().text());
  const body = await o.json();
  const it = body.items[0];
  if (it.status === 'review') await asOwner(`/api/admin/items/${it.id}/review`, 'POST', { action: 'approve' });
  return { id: body.id, itemId: it.id, no: body.number };
}

test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  await addMember('محمود حسن', 'mahmoud', ['warehouse']);
  P.amal = (await asOwner('/api/admin/parties', 'POST', { name: 'أمل للملابس', phone: '01012345678', whatsapp: '01012345678' })).id;
  P.haram = (await asOwner('/api/admin/parties', 'POST', { name: 'كراتين الهرم', phone: '01555667788' })).id;
  const item = async (b) => (await asOwner('/api/admin/warehouse/items', 'POST', { unit: 'piece', ...b })).item;
  M.tee = await item({ name: 'تيشيرت قطن سادة', kind: 'blank', productId: 'tshirt', lowAt: 5, suppliers: [{ partyId: P.amal, price: 95 }] });
  M.carton = await item({ name: 'كرتونة صغيرة 20×20', kind: 'packaging', lowAt: 50, suppliers: [{ partyId: P.haram, price: 4 }] });
  M.mug = await item({ name: 'مج سيراميك أبيض', kind: 'blank', productId: 'mug', lowAt: 3 });
  const lines = [];
  for (const [k, n] of [['tee', 0], ['carton', 35], ['mug', 10]]) for (const l of M[k].lines) lines.push({ materialId: M[k].id, variantId: l.id, counted: n, unitCost: 10 });
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines });
  await asOwner('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: M.mug.id, qty: 1 }] });
  // Finance's bill from the T-shirt supplier: 125 at 95, not received yet.
  await asOwner('/api/admin/bills', 'POST', { partyId: P.amal, no: 'F-0214', date: today(), lines: [{ materialId: M.tee.id, text: 'تيشيرتات قطن', qty: 125, price: 95 }] });
  // A mug order made (its mug used without a note), then cancelled: the mug may come back.
  mugOrder = await mug('ليلى سمير');
  await madeOutside(asOwner, mugOrder.itemId);
  await asOwner(`/api/admin/orders/${mugOrder.id}/cancel`, 'POST', { reason: 'the customer refused it' });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open({ who = 'owner', width = 1366, lang = 'ar' } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, deviceScaleFactor: 1, ...(phone ? { hasTouch: true } : {}) });
  await ctx.addInitScript((l) => {
    try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ }
    window.__opened = [];
    window.open = (u) => { window.__opened.push(String(u)); return null; };
  }, lang);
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
  await page.waitForSelector('#wh-root .parts [data-wh-view="in"]');
  await page.click('#wh-root .parts [data-wh-view="in"]');
  await page.waitForSelector('#wh-root .in-top');
  return { ctx, page };
}
const text = (page, sel = '#wh-root') => page.textContent(sel);
const box = (page, mid, vid) => page.locator(`#wh-root [data-in-q="${mid}"][data-v="${vid}"]`);
const toast = async (page, re) => {
  await page.waitForFunction((src) => [...document.querySelectorAll('#toast-root .toast')].some((x) => new RegExp(src).test(x.textContent)), re.source, { timeout: 10000 });
};
async function sideways(page, where) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 1, `${where}: ${wide}px sideways`);
  const over = await page.$$eval('#wh-root .wcard, #wh-root .btn, #wh-root select, #wh-root input', (els) => els.filter((e) => e.offsetParent && (e.getBoundingClientRect().right > window.innerWidth + 1 || e.getBoundingClientRect().left < -1)).map((e) => e.className));
  assert.deepStrictEqual(over, [], `${where}: past the edge`);
}
const shot = async (page, name) => {
  if (!SHOTS) return;
  await wholePage(page, path.join(SHOTS, name));
};
/** A colour that arrived: picked from the chips (the T-shirt has seven). */
async function colour(page, colorId) {
  const chip = page.locator(`#wh-root [data-in-col="${M.tee.id}|${colorId}"]`);
  if (await chip.count()) await chip.click();
  await page.waitForSelector(`#wh-root [data-in-q="${M.tee.id}"][data-v^="${colorId}|"]`);
}
/** The picture's count: black S 10, M 20, L 20, XL 10, 2XL 5; white M 20, L 15 (some in Arabic digits). */
async function countAsInPicture(page) {
  const t = M.tee.id;
  await colour(page, 'black');
  await colour(page, 'white');
  for (const [v, q] of [['black|S', '١٠'], ['black|M', '20'], ['black|L', '٢٠'], ['black|XL', '10'], ['black|2XL', '5'], ['white|M', '٢٠'], ['white|L', '15']]) await box(page, t, v).fill(q);
}

test('Management: the bill waiting fills the note; counted per size × colour; errors said; IN-0001 saved and matched to the bill; its labels', async () => {
  const { ctx, page } = await open();
  assert.match(await text(page, '#wh-root .lead'), /أمين المخزن بيعِد اللي وصل فعلًا/);
  // The bill still to receive, and the note already on it: the supplier, the bill, the T-shirt grid (blind: no bill numbers).
  assert.match(await text(page, '#wh-root .in-toreceive'), /F-0214/);
  assert.strictEqual(await page.locator('#wh-root [data-in-party]').inputValue(), P.amal);
  assert.match(await page.locator('#wh-root [data-in-bill] option:checked').textContent(), /F-0214/);
  assert.match(await text(page, '#wh-root .in-note'), /عِد اللي قدامك/);
  assert.doesNotMatch(await text(page, '#wh-root .in-note'), /١٢٥/, 'blind: the bill\'s quantity isn\'t in the form');
  assert.match(await text(page, '#wh-root .in-by'), /\S/);
  // Only the colours that arrived get a grid: none yet, the seven as chips.
  assert.strictEqual(await page.locator('#wh-root [data-in-q]').count(), 0);
  assert.strictEqual(await page.locator('#wh-root [data-in-col]').count(), 7);
  // An empty note.
  await page.click('#wh-root [data-in-save]');
  await toast(page, /اكتب اللي وصل: كمية واحدة على الأقل/);
  // Counted; each colour's total and the note's.
  await countAsInPicture(page);
  assert.strictEqual(await page.locator('#wh-root [data-in-col]').count(), 5, 'the other colours stay chips');
  assert.strictEqual((await text(page, `#wh-root [data-in-sum="${M.tee.id}|black"]`)).trim(), '٦٥');
  assert.strictEqual((await text(page, `#wh-root [data-in-sum="${M.tee.id}|white"]`)).trim(), '٣٥');
  assert.match(await text(page, '#wh-root [data-in-total]'), /١٠٠ قطعة، ٧ سطور/);
  assert.match(await text(page, '#wh-root [data-in-step1]'), /الـ ١٠٠ قطعة بتدخل الرف/, '«بعد ما يتسجل» follows the count');
  // A box that isn't a number: marked, and the note isn't saved.
  await box(page, M.tee.id, 'white|XL').fill('خمسة');
  assert.match(await box(page, M.tee.id, 'white|XL').getAttribute('class'), /\bbad\b/);
  await page.click('#wh-root [data-in-save]');
  await toast(page, /اكتب الكميات بالأرقام/);
  assert.match(await box(page, M.tee.id, 'white|XL').getAttribute('class'), /\bbad\b/);
  await box(page, M.tee.id, 'white|XL').fill('');
  await shot(page, 'in-ar-1366.png');
  // Saved: IN-0001, the form empty again, the note on the latest list, the bill matched.
  await page.click('#wh-root [data-in-save]');
  await toast(page, /اتسجل IN-0001/);
  await page.waitForSelector('#wh-root .in-saved');
  assert.match(await text(page, '#wh-root .in-saved'), /IN-0001/);
  assert.match(await text(page, '#wh-root .in-latest'), /IN-0001/);
  const match = page.locator('#wh-root .in-match');
  assert.match(await match.textContent(), /F-0214/);
  assert.match(await match.textContent(), /١٢٥/);
  assert.match(await match.textContent(), /١٠٠/);
  assert.match(await match.textContent(), /ناقص ٢٥/);
  assert.match(await match.textContent(), /٢[٬,]?٣٧٥/, '25 × 95');
  assert.strictEqual((await asOwner('/api/admin/warehouse/receipts')).toReceive[0].onTheWay, 25);
  // «كلّم المورد على الناقص»: WhatsApp to the supplier's number.
  await match.locator('[data-in-ask]').click();
  const sent = await page.evaluate(() => window.__opened.slice());
  assert.match(sent[0], /^https:\/\/wa\.me\/201012345678\?text=/);
  assert.match(decodeURIComponent(sent[0]), /تيشيرت قطن سادة: ٢٥/);
  await shot(page, 'in-ar-1366-saved.png');
  // «🏷️ اطبع ملصقات»: the labels part, for this note.
  assert.strictEqual(await page.locator('#wh-root .in-top .stack [data-in-labels]').count(), 1, 'in «بعد ما يتسجل» too');
  await page.click('#wh-root .in-saved [data-in-labels]');
  await page.waitForSelector('#wh-root [data-wh-part="qr"]');
  await page.waitForFunction(() => /IN-0001/.test(document.querySelector('#wh-root').textContent));
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('cartons received before their bill wait in «وصلت ومستنية فاتورة», then are matched to the bill Finance enters', async () => {
  const { ctx, page } = await open();
  await page.selectOption('#wh-root [data-in-party]', P.haram);
  assert.match(await page.locator('#wh-root [data-in-bill] option:checked').textContent(), /من غير فاتورة/);
  await page.fill('#wh-root [data-in-find]', 'كرتونة');
  await page.waitForSelector('#wh-root [data-in-pick]');
  await page.click('#wh-root [data-in-pick]');
  await box(page, M.carton.id, '').fill('١٠٠');
  // A photo of the supplier's delivery note goes with it (sent once the note has its number).
  await page.setInputFiles('#wh-root [data-in-photo]', { name: 'paper.png', mimeType: 'image/png', buffer: await art(400, 300) });
  await page.waitForSelector('#wh-root .in-ph');
  await page.click('#wh-root [data-in-save]');
  await toast(page, /اتسجل IN-0002/);
  const noteOf = () => (srv.store.db.stockNotes || []).find((n) => n.no === 'IN-0002') || {};
  for (const until = Date.now() + 5000; !(noteOf().photos || []).length && Date.now() < until;) await new Promise((r) => setTimeout(r, 100));
  assert.strictEqual((noteOf().photos || []).length, 1, 'the photo saved on the note');
  await page.waitForSelector('#wh-root .in-waiting');
  assert.match(await text(page, '#wh-root .in-waiting'), /IN-0002/);
  assert.match(await text(page, '#wh-root .in-waiting'), /١٠٠ كرتونة صغيرة/);
  // No bill from this supplier yet: nothing to match it to.
  assert.strictEqual(await page.locator('#wh-root [data-in-match-note]').count(), 0);
  // Finance enters the bill.
  await asOwner('/api/admin/bills', 'POST', { partyId: P.haram, no: 'H-77', date: today(), lines: [{ materialId: M.carton.id, text: 'كراتين', qty: 100, price: 4 }] });
  await page.click('#wh-root .parts [data-wh-view="home"]');
  await page.waitForSelector('#wh-root .wnums');
  await page.click('#wh-root .parts [data-wh-view="in"]');
  await page.waitForSelector('#wh-root [data-in-match-note]');
  await page.click('#wh-root [data-in-match-note]');
  await page.waitForSelector('dialog.ask-form[open]');
  assert.match(await page.textContent('dialog.ask-form'), /H-77/);
  await page.click('dialog.ask-form button[value="ok"]');
  await toast(page, /IN-0002/);
  await page.waitForFunction(() => !document.querySelector('#wh-root .in-waiting'));
  const r = await asOwner('/api/admin/warehouse/receipts');
  assert.deepStrictEqual(r.waitingBill, []);
  assert.ok(!r.toReceive.some((b) => b.no === 'H-77'), 'the bill is received');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the storekeeper counts the rest blind: no prices, no match; his name on the note; «مرتجع من عميل»: the cancelled order\'s printed mug waits for Management', async () => {
  const { ctx, page } = await open({ who: 'mahmoud' });
  assert.strictEqual((await page.textContent('#na-role')).trim(), 'المخزن', 'his role under his name');
  const all = await text(page);
  assert.doesNotMatch(all, /ج\.م/);
  assert.strictEqual(await page.locator('#wh-root .in-match').count(), 0);
  assert.match(all, /أمين المخزن مش بيشوف أسعار/);
  assert.match(await text(page, '#wh-root .in-by'), /محمود حسن/);
  assert.match(await page.locator('#wh-root [data-in-bill] option:checked').textContent(), /F-0214/);
  await colour(page, 'black');
  await box(page, M.tee.id, 'black|M').fill('٢٥');
  await page.click('#wh-root [data-in-save]');
  await toast(page, /اتسجل IN-0003/);
  await page.waitForSelector('#wh-root .in-saved');
  assert.strictEqual(await page.locator('#wh-root .in-saved [data-in-labels]').count(), 1, 'he prints labels');
  const r = await asOwner('/api/admin/warehouse/receipts');
  assert.strictEqual(r.notes.find((n) => n.no === 'IN-0003').by, 'محمود حسن');
  assert.ok(!r.toReceive.some((b) => b.no === 'F-0214'), 'the bill\'s 125 are all in');
  // A customer return.
  await page.click('#wh-root [data-in-mode="return"]');
  await page.waitForSelector('#wh-root .in-ret');
  await page.click('#wh-root [data-in-ret-find]');
  await toast(page, /اكتب رقم الطلب/);
  await page.fill('#wh-root [data-in-ret-q]', mugOrder.no.replace(/\D/g, '').replace(/\d/g, (x) => '٠١٢٣٤٥٦٧٨٩'[x]));
  await page.click('#wh-root [data-in-ret-find]');
  await page.waitForSelector('#wh-root [data-in-ret-qty]');
  assert.match(await text(page, '#wh-root .in-ret'), new RegExp(mugOrder.no));
  const key = `${M.mug.id}|white|11oz`;
  // (W-95, picture docs/blanks-supplies/returns.html step 1: a printed mug can't go back to the blanks: it waits for
  // Management's decision, said in the yellow note.)
  assert.strictEqual(await page.locator(`#wh-root [data-in-ret-to="${key}"]`).count(), 0, 'no choice for a printed piece');
  assert.match(await text(page, '#wh-root [data-in-ret-decide]'), /ترجع خامة سادة\s*\(مش متاح: القطعة مطبوعة\)\s*✓ تستنى قرار الإدارة/);
  assert.match(await text(page, '#wh-root .in-ret .rule.warn'), /القطع المطبوعة عمرها ما بترجع خامة سادة/);
  // More than the item used: refused.
  await page.fill(`#wh-root [data-in-ret-qty="${key}"]`, '٢');
  await page.click('#wh-root [data-in-ret-save]');
  await toast(page, /\S/);
  assert.match(await page.locator(`#wh-root [data-in-ret-qty="${key}"]`).getAttribute('class'), /\bbad\b/);
  await page.fill(`#wh-root [data-in-ret-qty="${key}"]`, '١');
  await page.fill('#wh-root [data-in-ret-why]', 'العميل رفض الطلب');
  await shot(page, 'in-ret-ar-1366.png');
  await page.click('#wh-root [data-in-ret-save]');
  await toast(page, /RT-0001/);
  await page.waitForSelector('#wh-root .in-ret .in-saved');
  const shelf = ((await asOwner(`/api/admin/warehouse/items/${M.mug.id}`)).item.lines.find((l) => l.id === 'white|11oz') || {}).shelf;
  assert.strictEqual(shelf, 9, 'used 1; the printed one is not a blank again');
  assert.deepStrictEqual((await asOwner('/api/admin/warehouse/approvals')).returns.map((n) => [n.no, n.orderNo]), [['RT-0001', mugOrder.no]]);
  await page.click('#wh-root [data-in-mode="receipt"]');
  await page.waitForSelector('#wh-root .in-note:not(.in-ret)');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('W-95: Management decides the returned printed mug on «المخزن»: kept as a ready-made piece, in «منتجات جاهزة (مرتجعة)» with its chips, made waste later', async () => {
  for (const lang of ['ar', 'en']) {
    if (lang === 'en') {
      // (A second printed mug comes back, for the English screens.)
      const o = await mug('منى علي');
      await madeOutside(asOwner, o.itemId);
      await asOwner(`/api/admin/orders/${o.id}/cancel`, 'POST', { reason: 'the customer refused it' });
      await asOwner('/api/admin/warehouse/returns', 'POST', { itemId: o.itemId, lines: [{ materialId: M.mug.id, variantId: 'white|11oz', qty: 1 }], reason: 'refused' });
    }
    const A = lang === 'ar';
    const { ctx, page } = await open({ lang });
    await page.click('#wh-root .parts [data-wh-view="home"]');
    await page.waitForSelector('#wh-root [data-wh-returns] [data-whd-ret]');
    const card = await text(page, '#wh-root [data-wh-returns]');
    assert.match(card, A ? /مرتجعات مستنية قرارك/ : /Returns waiting for your decision/);
    assert.match(card, A ? /رجعت من POD-\d+/ : /Came back from POD-\d+/);
    assert.match(card, A ? /تكلفتها .+ = خامة سادة .+ \+ المطبعة\/الورشة / : /It cost .+ = blank .+ \+ printer or workshop /);
    assert.match(card, A ? /هالك: تكلفتها تروح «هالك وفروق جرد»/ : /Waste: its cost goes to “Waste and count differences”/);
    assert.strictEqual(await page.locator('#wh-root [data-wh-returns] .whd-ret-pic').count(), 1, 'the piece\'s picture');
    const keep = page.locator('#wh-root [data-wh-returns] [data-whd-ret-keep="1"]');
    assert.match(await keep.textContent(), A ? /احتفظ بيها كمنتج جاهز/ : /Keep it as a ready-made piece/);
    if (lang === 'ar') await shot(page, 'ret-decide-ar-1366.png');
    await keep.click();
    await page.waitForFunction(() => !document.querySelector('#wh-root [data-whd-ret]'), null, { timeout: 15000 });
    const kept = (await asOwner('/api/admin/warehouse')).items.filter((m) => m.kind === 'ready');
    assert.strictEqual(kept.length, A ? 1 : 2);
    // Step 3: «منتجات جاهزة (مرتجعة)»: «لطلب مطابق», «ينفع هدية», «هالك» for Management.
    await page.click('#wh-root .parts [data-wh-view="items"]');
    await page.click('#wh-root [data-wh-chip="ready"]');
    const row = page.locator(`#wh-root .wh-it-row[data-wh-item="${kept[kept.length - 1].id}"]`);
    await row.waitFor();
    const rt = await row.textContent();
    assert.match(rt, A ? /لطلب مطابق/ : /For a matching order/);
    assert.match(rt, A ? /ينفع هدية/ : /Can be a gift/);
    assert.match(rt, /POD-\d+/);
    if (lang === 'ar') await shot(page, 'ret-ready-ar-1366.png');
    if (lang === 'en') {
      await row.locator('[data-wh-ready-waste]').click();
      await page.waitForSelector('dialog.ask-form[open]');
      await page.click('dialog.ask-form button[value="ok"]');
      await toast(page, /Waste recorded: WST-/);
      assert.strictEqual((await asOwner(`/api/admin/warehouse/items/${kept[kept.length - 1].id}`)).item.shelf, 0);
    }
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
  // The storekeeper sees neither the decision nor «هالك».
  const { ctx, page } = await open({ who: 'mahmoud' });
  await page.click('#wh-root .parts [data-wh-view="items"]');
  await page.click('#wh-root [data-wh-chip="ready"]');
  await page.waitForSelector('#wh-root .wh-it-row');
  assert.strictEqual(await page.locator('#wh-root [data-wh-ready-waste]').count(), 0);
  await ctx.close();
});

test('QA, 3 Dec: «مرتجع من عميل» finds an order that left on a note for several orders (W-67), for the storekeeper too', async () => {
  const a = await mug('سارة أحمد');
  const b = await mug('هبة محمود');
  // (A note for two made mugs, issued the old way: #300, «صرف» no longer issues a made job.)
  const out = issuedBefore300(srv.store, [a.itemId, b.itemId]).json;
  assert.ok(out.note && !out.note.itemId && out.note.items.length === 2, JSON.stringify(out.note));
  await asOwner(`/api/admin/orders/${b.id}/cancel`, 'POST', { reason: 'the customer refused it' });
  const { ctx, page } = await open({ who: 'mahmoud' });
  await page.click('#wh-root [data-in-mode="return"]');
  await page.waitForSelector('#wh-root .in-ret');
  await page.fill('#wh-root [data-in-ret-q]', b.no);
  await page.click('#wh-root [data-in-ret-find]');
  await page.waitForSelector('#wh-root [data-in-ret-qty]');
  assert.match(await text(page, '#wh-root .in-ret'), new RegExp(b.no));
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('English, and on a phone nothing goes sideways (both languages)', async () => {
  {
    const { ctx, page } = await open({ lang: 'en' });
    assert.match(await text(page, '#wh-root .in-note'), /Receipt note/);
    assert.match(await text(page, '#wh-root .in-note'), /Count what is in front of you/);
    assert.match(await text(page, '#wh-root .in-latest'), /IN-0003/);
    await page.selectOption('#wh-root [data-in-party]', P.amal);
    await page.fill('#wh-root [data-in-find]', 'تيشيرت');
    await page.waitForSelector('#wh-root [data-in-pick]');
    await page.click('#wh-root [data-in-pick]');
    await countAsInPicture(page);
    assert.match(await text(page, '#wh-root [data-in-total]'), /100 pieces · 7 lines/);
    await shot(page, 'in-en-1366.png');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
  for (const lang of ['ar', 'en']) {
    const { ctx, page } = await open({ width: 360, lang });
    await page.fill('#wh-root [data-in-find]', 'تيشيرت');
    await page.waitForSelector('#wh-root [data-in-pick]');
    await page.click('#wh-root [data-in-pick]');
    await countAsInPicture(page);
    await sideways(page, `${lang} 360, the note`);
    if (lang === 'ar') await shot(page, 'in-ar-360.png');
    await page.click('#wh-root [data-in-mode="return"]');
    await page.fill('#wh-root [data-in-ret-q]', mugOrder.no);
    await page.click('#wh-root [data-in-ret-find]');
    await page.waitForSelector('#wh-root .in-ret-body');
    await sideways(page, `${lang} 360, a return`);
    if (lang === 'ar') await shot(page, 'in-ret-ar-360.png');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});
