'use strict';

// «المخزن» → «قائمة الشراء» in the browser against a real server (public/js/admin-warehouse-buy.js; picture wh-7; W-9,
// W-13, W-41): what paid orders need beyond the shelf («محجوز أكتر من الموجود»), what is bought per order
// («بيتشترى مع الطلب») and what is at its warning level («قرب يخلص»), grouped by the usual supplier, with the numbers
// and the orders; the chips; the quantity it starts with, changed before sending; «ابعت القايمة واتساب» to the
// supplier's number (Finance's) and «اطبع»; a quantity that isn't a number marked; the storekeeper (the «المخزن» role)
// sees the list and sends it to the supplier's number too (the warehouse's own list carries it); both languages; on a phone nothing goes sideways; no page or console errors.
// WH_SHOTS=<dir> saves the screenshots (ar 1366, en 1366, ar 360).
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.WH_SHOTS || '';
let srv;
let browser;
let token;
const M = {};
const O = {};
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
async function addMember(name, username, roles) {
  const r = await asOwner('/api/admin/staff', 'POST', { name, username, roles });
  await post('/api/admin/setup', { token: new URL(r.setupLink).searchParams.get('setup'), password: `${username}-long-password` });
}
/** A paid order of one design (approved when it waits for our review). */
async function order(design, print, name) {
  const r = await (await post('/api/designs', { ...design, sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } })).json();
  assert.ok(r.files, JSON.stringify(r));
  for (const f of r.files) await fetch(`${srv.base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await art(...print) : await art(60, 72) });
  await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const proof = (await (await fetch(`${srv.base}/api/designs/${r.id}/proof`)).json()).proofHash;
  const o = await post('/api/orders', { customer: { name, phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash: proof } } });
  assert.strictEqual(o.status, 201, await o.clone().text());
  const body = await o.json();
  const it = body.items[0];
  if (it.status === 'review') await asOwner(`/api/admin/items/${it.id}/review`, 'POST', { action: 'approve' });
  return { id: it.id, no: body.number };
}

test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  await addMember('محمود حسن', 'mahmoud', ['warehouse']);
  const party = async (name, phone) => (await asOwner('/api/admin/parties', 'POST', { name, phone, whatsapp: phone })).id;
  const P = { amal: await party('أمل للملابس', '01012345678'), nasig: await party('نسيج القاهرة', '01198765432'), nile: await party('النيل للخامات', '01223344556'), haram: await party('كراتين الهرم', '01555667788') };
  const item = async (b) => (await asOwner('/api/admin/warehouse/items', 'POST', { unit: 'piece', ...b })).item;
  const items = {
    tee: await item({ name: 'تيشيرت قطن سادة', kind: 'blank', productId: 'tshirt', lowAt: 5, suppliers: [{ partyId: P.amal, price: 95 }] }),
    hood: await item({ name: 'هودي سادة', kind: 'blank', productId: 'hoodie', mode: 'perOrder', suppliers: [{ partyId: P.nasig, price: 240 }] }),
    film: await item({ name: 'فيلم DTF رول 60 سم', unit: 'roll', kind: 'supply', lowAt: 4, suppliers: [{ partyId: P.nile, price: 900 }] }),
    carton: await item({ name: 'كرتونة صغيرة 20×20', kind: 'packaging', lowAt: 50, suppliers: [{ partyId: P.haram, price: 4 }] }),
  };
  for (const [k, v] of Object.entries(items)) M[k] = v;
  // The first count: every T-shirt line 20 but black L (1) and black 2XL (none); 3 rolls of film; 35 cartons.
  const counted = { tee: { 'black|L': 1, 'black|2XL': 0 }, film: { '': 3 }, carton: { '': 35 } };
  const lines = [];
  for (const k of ['tee', 'film', 'carton']) for (const l of items[k].lines) lines.push({ materialId: items[k].id, variantId: l.id, counted: counted[k][l.id] ?? 20, unitCost: 10 });
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines });
  for (const [p, m] of [['tshirt', 'tee'], ['hoodie', 'hood']]) await asOwner(`/api/admin/recipes/${p}`, 'PUT', { recipe: [{ materialId: M[m].id, qty: 1 }] });
  // Paid orders: two black 2XL (none on the shelf), a black hoodie L (bought per order).
  O.tee = await order({ productId: 'tshirt', color: 'black', size: '2XL', quantities: [{ color: 'black', size: '2XL', qty: 2 }] }, [3600, 4800], 'كريم عادل');
  O.hood = await order({ productId: 'hoodie', color: 'black', size: 'L' }, [3150, 3150], 'عمر خالد');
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
    // (WhatsApp opens a new tab: kept here instead.)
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
  await page.waitForSelector('#wh-root .parts [data-wh-view="buy"]');
  await page.click('#wh-root .parts [data-wh-view="buy"]');
  await page.waitForSelector('#wh-root .buy-tool');
  return { ctx, page };
}
const text = (page, sel = '#wh-root') => page.textContent(sel);
const group = (page, name) => page.locator('#wh-root .buy-group').filter({ hasText: name });
const row = (page, name) => page.locator('#wh-root .buy-group tbody tr').filter({ hasText: name });
const qBox = (page, variantId) => page.locator(`#wh-root [data-buy-q="${M.tee.id}|${variantId}"]`);
const teeRow = (page, variantId) => page.locator('#wh-root .buy-group tbody tr').filter({ has: page.locator(`[data-buy-q="${M.tee.id}|${variantId}"]`) });
async function sideways(page, where) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 1, `${where}: ${wide}px sideways`);
  const over = await page.$$eval('#wh-root .wcard, #wh-root .btn, #wh-root input, #wh-root .wchip', (els) => els.filter((e) => e.offsetParent && (e.getBoundingClientRect().right > window.innerWidth + 1 || e.getBoundingClientRect().left < -1)).map((e) => e.className));
  assert.deepStrictEqual(over, [], `${where}: past the edge`);
}
// (From the top, so the sticky bars stay where they are; without the toasts: the docs' pictures.)
const shot = async (page, name) => { if (SHOTS) { await page.evaluate(() => window.scrollTo(0, 0)); await page.screenshot({ path: path.join(SHOTS, name), fullPage: true, style: '#toast-root{display:none!important}' }); } };

test('Management: the list grouped by the usual supplier, why each line is there and its numbers, the chips', async () => {
  const { ctx, page } = await open();
  assert.match(await text(page, '#wh-root .lead'), /الطلب من المورد بيحصل برّه السيستم/);
  // The chips: 5 lines, 1 for paid orders, 4 running low (the short one too).
  const chips = (await page.locator('#wh-root [data-buy-chip]').allTextContents()).map((s) => s.replace(/\s+/g, ' ').trim());
  assert.deepStrictEqual(chips, ['كله ٥', 'لطلبات مدفوعة ١', 'قرب يخلص ٤']);
  // One card per usual supplier, «المورد المعتاد» under its name.
  assert.strictEqual(await page.locator('#wh-root .buy-group').count(), 4);
  assert.match(await text(page, '#wh-root .buy-group h2'), /المورد المعتاد/);
  // Black 2XL: reserved beyond the shelf, for the order; 2 short + up to 8 (warn at 5): 10.
  const b2 = teeRow(page, 'black|2XL');
  assert.match(await b2.textContent(), /محجوز أكتر من الموجود/);
  assert.match(await b2.textContent(), /على الرف ٠، محجوز ٢، الحد ٥/);
  assert.match(await b2.textContent(), new RegExp(O.tee.no));
  assert.strictEqual(await b2.locator('[data-buy-q]').inputValue(), '١٠');
  // Black L: at its warning level; 1 free: 7 more.
  const bl = teeRow(page, 'black|L');
  assert.match(await bl.textContent(), /قرب يخلص/);
  assert.match(await bl.textContent(), /متاح ١، الحد ٥/);
  assert.strictEqual(await bl.locator('[data-buy-q]').inputValue(), '٧');
  // The hoodie: bought per order, for its order.
  const hd = row(page, 'هودي');
  assert.match(await hd.textContent(), /بيتشترى مع الطلب/);
  assert.match(await hd.textContent(), new RegExp(O.hood.no));
  assert.strictEqual(await hd.locator('[data-buy-q]').inputValue(), '١');
  // The film in its unit; the cartons.
  assert.match(await row(page, 'فيلم').textContent(), /متاح ٣ رول، الحد ٤ رول/);
  assert.strictEqual(await row(page, 'كرتونة').locator('[data-buy-q]').inputValue(), '٤٠');
  assert.doesNotMatch(await text(page), /[٠-٩] ·|· [٠-٩]/, 'no «·» by an Arabic number');
  assert.match(await text(page, '#wh-root .buy-rule'), /السطر بيختفي لوحده/);
  await shot(page, 'buy-ar-1366.png');
  // The chips.
  await page.click('#wh-root [data-buy-chip="paid"]');
  assert.deepStrictEqual(await page.locator('#wh-root .buy-group tbody tr').count(), 1);
  assert.match(await text(page, '#wh-root .buy-group'), /هودي/);
  await page.click('#wh-root [data-buy-chip="low"]');
  assert.strictEqual(await page.locator('#wh-root .buy-group tbody tr').count(), 4);
  assert.strictEqual(await row(page, 'هودي').count(), 0);
  await page.click('#wh-root [data-buy-chip="all"]');
  assert.strictEqual(await page.locator('#wh-root .buy-group tbody tr').count(), 5);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the quantity changed before sending; WhatsApp to the supplier\'s number; print; a quantity that isn\'t a number is marked', async () => {
  const { ctx, page } = await open();
  await teeRow(page, 'black|L').locator('[data-buy-q]').fill('١٢');
  // (Kept when the chips redraw the list.)
  await page.click('#wh-root [data-buy-chip="low"]');
  await page.click('#wh-root [data-buy-chip="all"]');
  assert.strictEqual(await teeRow(page, 'black|L').locator('[data-buy-q]').inputValue(), '١٢');
  await group(page, 'أمل للملابس').locator('[data-buy-wa]').click();
  const sent = await page.evaluate(() => window.__opened.slice());
  assert.strictEqual(sent.length, 1);
  assert.match(sent[0], /^https:\/\/wa\.me\/201012345678\?text=/, 'the supplier\'s WhatsApp number');
  const said = decodeURIComponent(sent[0].split('?text=')[1]);
  assert.match(said, /السلام عليكم/);
  assert.match(said, /تيشيرت قطن سادة أسود L.*: ١٢ قطعة/);
  assert.match(said, /تيشيرت قطن سادة أسود 2XL.*: ١٠ قطعة/);
  assert.doesNotMatch(said, /هودي/, 'only this supplier\'s lines');
  // Print: the list as shown, with the quantity typed.
  await page.click('#wh-root [data-buy-print]');
  await page.waitForFunction(() => { const f = document.querySelector('.wh-print-frame'); return f && f.contentDocument && /قائمة الشراء/.test(f.contentDocument.body.textContent); });
  const printed = await page.evaluate(() => document.querySelector('.wh-print-frame').contentDocument.body.textContent);
  for (const re of [/أمل للملابس/, /نسيج القاهرة/, /كراتين الهرم/, /١٢ قطعة/, new RegExp(O.hood.no)]) assert.match(printed, re);
  // An error: not a number.
  const q = row(page, 'كرتونة').locator('[data-buy-q]');
  await q.fill('كتير');
  assert.match(await q.getAttribute('class'), /\bbad\b/);
  await q.fill('300');
  assert.doesNotMatch(await q.getAttribute('class'), /\bbad\b/);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the storekeeper sees the list (no money) and sends it to the supplier\'s number', async () => {
  const { ctx, page } = await open({ who: 'mahmoud' });
  assert.strictEqual(await page.locator('#wh-root .buy-group tbody tr').count(), 5);
  assert.match(await teeRow(page, 'black|2XL').textContent(), /على الرف ٠، محجوز ٢/);
  assert.doesNotMatch(await text(page), /ج\.م/);
  await group(page, 'كراتين الهرم').locator('[data-buy-wa]').click();
  const sent = await page.evaluate(() => window.__opened.slice());
  assert.match(sent[0], /^https:\/\/wa\.me\/201555667788\?text=/, 'the carton supplier\'s number, from the warehouse\'s own list');
  assert.match(decodeURIComponent(sent[0]), /كرتونة صغيرة 20×20.*: ٤٠ قطعة/);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('English, and on a phone nothing goes sideways (both languages)', async () => {
  {
    const { ctx, page } = await open({ lang: 'en' });
    const chips = (await page.locator('#wh-root [data-buy-chip]').allTextContents()).map((s) => s.replace(/\s+/g, ' ').trim());
    assert.deepStrictEqual(chips, ['All 5', 'For paid orders 1', 'Running low 4']);
    assert.match(await teeRow(page, 'black|2XL').textContent(), /Reserved beyond stock/);
    assert.match(await teeRow(page, 'black|2XL').textContent(), /Shelf 0 · reserved 2 · warn at 5/);
    assert.match(await text(page, '#wh-root .buy-group h2'), /The usual supplier/);
    assert.match(await text(page), /Send the list on WhatsApp/);
    await shot(page, 'buy-en-1366.png');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
  for (const lang of ['ar', 'en']) {
    const { ctx, page } = await open({ width: 360, lang });
    await sideways(page, `${lang} 360`);
    await qBox(page, 'black|L').fill('9');
    await page.click('#wh-root [data-buy-chip="low"]');
    await sideways(page, `${lang} 360, running low`);
    await page.click('#wh-root [data-buy-chip="all"]');
    if (lang === 'ar') await shot(page, 'buy-ar-360.png');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});
