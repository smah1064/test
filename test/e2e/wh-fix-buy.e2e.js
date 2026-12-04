'use strict';

// «المخزن»: QA fixes in a real browser, «قائمة الشراء» and «استلام» (public/js/admin-warehouse-buy.js,
// admin-warehouse-in.js, css/admin-warehouse-in.css, i18n-admin-warehouse-in.js):
//  - #217: on a phone a product code never breaks over two lines («1001-01-» / «01»), in «قائمة الشراء» and in
//    «مرتجع من عميل»; the rows still fit at 360 and 390 px with nothing sideways, Arabic and English;
//  - #223: a count of pieces takes its forms: "1 piece", «قطعة واحدة», «قطعتين», «٣ قطع» (the receipt note's total, the
//    customer return's total, the to-buy list sent on WhatsApp), never "1 pieces" or «٢ قطعة».
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { madeOutside } = require('../made-outside');

let srv;
let browser;
let token;
const M = {};
let sup;
let mugOrder;
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
/** A paid order of one mug (as test/e2e/wh-in.e2e.js). */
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
  sup = (await asOwner('/api/admin/parties', 'POST', { name: 'أمل للملابس', phone: '01012345678', whatsapp: '01012345678' })).id;
  const item = async (b) => (await asOwner('/api/admin/warehouse/items', 'POST', { unit: 'piece', suppliers: [{ partyId: sup, price: 95 }], ...b })).item;
  M.tee = await item({ name: 'تيشيرت قطن سادة', kind: 'blank', productId: 'tshirt', lowAt: 2 });
  M.mug = await item({ name: 'مج سيراميك أبيض', kind: 'blank', productId: 'mug' });
  // At its warning level (2): black L has 2 (1 to buy), black XL 1 (2 to buy), black 2XL none (3 to buy).
  const left = { 'black|L': 2, 'black|XL': 1, 'black|2XL': 0 };
  const lines = [];
  for (const l of M.tee.lines) lines.push({ materialId: M.tee.id, variantId: l.id, counted: left[l.id] ?? 20 });
  for (const l of M.mug.lines) lines.push({ materialId: M.mug.id, variantId: l.id, counted: 10 });
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines });
  // A mug order made (its mug used without a note), then cancelled: the mug may come back.
  await asOwner('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: M.mug.id, qty: 1 }] });
  mugOrder = await mug('ليلى سمير');
  await madeOutside(asOwner, mugOrder.itemId);
  await asOwner(`/api/admin/orders/${mugOrder.id}/cancel`, 'POST', { reason: 'the customer refused it' });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open({ width = 1366, lang = 'ar', part }) {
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
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'warehouse');
  await page.waitForSelector(`#wh-root .parts [data-wh-view="${part}"]`);
  await page.click(`#wh-root .parts [data-wh-view="${part}"]`);
  await page.waitForSelector(part === 'buy' ? '#wh-root .buy-tool' : '#wh-root .in-top');
  return { ctx, page };
}
async function sideways(page, where) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 1, `${where}: ${wide}px sideways`);
  const over = await page.$$eval('#wh-root .wh-body *', (els) => els.filter((e) => {
    const r = e.getBoundingClientRect();
    return r.width && r.height && (r.right > window.innerWidth + 1 || r.left < -1);
  }).map((e) => `${e.tagName}.${e.className} «${e.textContent.trim().slice(0, 30)}»`));
  assert.deepStrictEqual(over, [], `${where}: past the edge`);
}
/** Codes drawn on more than one line: [code, lines]. */
const broken = (page, sel) => page.$$eval(sel, (els) => els.map((e) => [e.textContent, e.getClientRects().length]).filter(([, n]) => n !== 1));
const text = (page, sel) => page.textContent(sel);

for (const lang of ['ar', 'en']) {
  for (const width of [360, 390]) {
    test(`#217 «قائمة الشراء» and «مرتجع من عميل» on a phone (${lang}, ${width} px): every code on one line, nothing sideways`, async () => {
      const { ctx, page } = await open({ width, lang, part: 'buy' });
      const codes = '#wh-root .buy-group tbody td bdi.l';
      assert.ok((await page.$$(codes)).length >= 3, 'the T-shirt lines\' codes');
      assert.deepStrictEqual(await broken(page, codes), [], 'codes never break');
      await sideways(page, `buy ${lang} ${width}`);
      // «مرتجع من عميل»: the cancelled order's mug, its code on one line.
      await page.click('#wh-root .parts [data-wh-view="in"]');
      await page.waitForSelector('#wh-root .in-top');
      await page.click('#wh-root [data-in-mode="return"]');
      await page.fill('#wh-root [data-in-ret-q]', mugOrder.no);
      await page.click('#wh-root [data-in-ret-find]');
      await page.waitForSelector('#wh-root .in-ret-body td bdi.l');
      assert.deepStrictEqual(await broken(page, '#wh-root .in-ret-body td bdi.l'), [], 'codes never break');
      await sideways(page, `return ${lang} ${width}`);
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    });
  }
}

test('#223 pieces in their forms: the receipt note\'s total, the customer return\'s, the to-buy list sent (Arabic and English)', async () => {
  const want = {
    ar: { one: 'قطعة واحدة، سطر واحد', two: 'قطعتين، سطرين', three: '٣ قطع، ٣ سطور', ret: 'قطعة واحدة', wa: [': قطعة واحدة', ': قطعتين', ': ٣ قطع'] },
    en: { one: '1 piece · 1 line', two: '2 pieces · 2 lines', three: '3 pieces · 3 lines', ret: '1 piece', wa: [': 1 piece', ': 2 pieces', ': 3 pieces'] },
  };
  for (const lang of ['ar', 'en']) {
    const w = want[lang];
    // The receipt note: one piece, then two, then three, each on its own line.
    let { ctx, page } = await open({ lang, part: 'in' });
    await page.selectOption('#wh-root [data-in-party]', sup);
    await page.fill('#wh-root [data-in-find]', 'تيشيرت');
    await page.waitForSelector('#wh-root [data-in-pick]');
    await page.click('#wh-root [data-in-pick]');
    const chip = page.locator(`#wh-root [data-in-col="${M.tee.id}|black"]`);
    if (await chip.count()) await chip.click();
    const box = (v) => page.locator(`#wh-root [data-in-q="${M.tee.id}"][data-v="${v}"]`);
    await box('black|M').fill('1');
    assert.strictEqual((await text(page, '#wh-root [data-in-total]')).trim(), w.one);
    await box('black|L').fill(lang === 'ar' ? '١' : '1');
    assert.strictEqual((await text(page, '#wh-root [data-in-total]')).trim(), w.two);
    await box('black|XL').fill('1');
    assert.strictEqual((await text(page, '#wh-root [data-in-total]')).trim(), w.three);
    // The customer return: one mug back.
    await page.click('#wh-root [data-in-mode="return"]');
    await page.fill('#wh-root [data-in-ret-q]', mugOrder.no);
    await page.click('#wh-root [data-in-ret-find]');
    await page.waitForSelector('#wh-root [data-in-ret-qty]');
    await page.fill('#wh-root [data-in-ret-qty]', '1');
    assert.strictEqual((await text(page, '#wh-root [data-in-ret-total]')).trim(), w.ret);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
    // The to-buy list, sent: black L 1, black XL 2, black 2XL 3.
    ({ ctx, page } = await open({ lang, part: 'buy' }));
    await page.click('#wh-root .buy-group [data-buy-wa]');
    const sent = decodeURIComponent((await page.evaluate(() => window.__opened[0])).split('?text=')[1]);
    for (const x of w.wa) assert.ok(sent.split('\n').some((line) => line.endsWith(x)), `«${x}» in ${sent}`);
    assert.doesNotMatch(sent, /\b1 pieces\b|[١٢] قطعة/);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});
