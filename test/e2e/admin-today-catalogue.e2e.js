'use strict';

// «الأرقام» on «اليوم» for Catalogue (Management's approved picture and five refinements, 1 Dec 2026), in the browser
// against a real server: the card shows for Catalogue (not for Management, who has the orders' card); its four tiles
// say what GET /api/admin/today says; no orders yet: each period is one quiet line; with orders: the best and least
// sold, the complaints with the main reason, the ready designs used, and the chips switch the period; a tile or a
// product's name opens the Products screen at that list or that product, the designs tile Ready designs; «نظرة سريعة»
// doesn't repeat the products and designs; a phone (390 px) has nothing sideways; Arabic and English; no money; no
// page error. CAT_SHOTS=<dir> saves screenshots there.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { madeOutside } = require('../made-outside');

const SHOTS = process.env.CAT_SHOTS || '';
let srv;
let browser;
let token;
let libId;
let libName;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();
const PASSWORD = 'mai-long-password-1';
let catToken;
const catToday = async () => (await (await fetch(`${srv.base}/api/admin/today`, { headers: { Authorization: `Bearer ${catToken}` } })).json()).catalogue;

/** A mug ordered (from a ready design when `library` is given); `delivered`: made, paid and delivered. */
async function mugOrder(name, { library, delivered = false } = {}) {
  const editor = { objects: [{ type: 'i-text', text: 'hi' }], ...(library ? { library } : {}) };
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor } } })).json();
  for (const f of r.files) await fetch(`${srv.base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await png(2590, 1049) : await png(60, 52) });
  await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const proof = (await (await fetch(`${srv.base}/api/designs/${r.id}/proof`)).json()).proofHash;
  const res = await post('/api/orders', { customer: { name, phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash: proof } } });
  assert.strictEqual(res.status, 201, await res.clone().text());
  const o = await res.json();
  if (delivered) {
    await madeOutside(asOwner, o.items[0].id);
    await asOwner(`/api/admin/orders/${o.id}/payment`, 'PATCH', { status: 'paid' });
    await asOwner(`/api/admin/orders/${o.id}/shipment`, 'PATCH', { courier: 'Bosta', delivered: true });
  }
  return o;
}

test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const made = await asOwner('/api/admin/staff', 'POST', { name: 'Mai مي', username: 'mai', roles: ['catalogue'] });
  await post('/api/admin/setup', { token: new URL(made.setupLink, srv.base).searchParams.get('setup'), password: PASSWORD });
  catToken = (await (await post('/api/admin/login', { username: 'mai', password: PASSWORD })).json()).token;
  // A new product (paused until it is checked, no photo of its own yet): «منتج متوقف» and «منتج من غير صورة».
  await asOwner('/api/admin/catalog', 'POST', { id: 'kids-cap', template: 'cap', name: { en: 'Kids cap', ar: 'كاب أطفال' } });
  const lib = await asOwner('/api/admin/library');
  const d = lib.designs.find((x) => !x.deleted && !x.hidden);
  libId = d.id;
  libName = d.name;
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open({ who = 'mai', lang = 'ar', width = 1366 } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 844 : 900 }, deviceScaleFactor: SHOTS ? 2 : 1, ...(phone ? { hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/admin`);
  if (who === 'mai') await page.fill('#username', 'mai');
  await page.fill('#password', who === 'mai' ? PASSWORD : 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  return { ctx, page };
}
const CARD = '#tab-today [data-today-catalogue]';
const tileVal = (page, k) => page.$eval(`${CARD} [data-tc="${k}"] b`, (e) => e.textContent.trim());
const shown = (page) => page.$eval(`${CARD} .tc-period:not([hidden])`, (e) => e.dataset.tnRow);
const ar = (n) => n.toLocaleString('ar-EG', { useGrouping: false });
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

test('no orders yet: the tiles say what the server says, each period is one quiet line, «نظرة سريعة» doesn\'t repeat them', { timeout: 120000 }, async () => {
  const c = await catToday();
  assert.ok(c.now.off >= 1 && Number.isInteger(c.now.noPhoto) && Number.isInteger(c.now.designs), JSON.stringify(c.now));
  const { ctx, page } = await open();
  try {
    await page.waitForSelector(CARD);
    assert.strictEqual(await page.innerText(`${CARD} .tn-h`), 'الأرقام');
    assert.strictEqual(await page.innerText(`${CARD} .tn-sub`), 'المنتجات والتصميمات دلوقتي');
    assert.deepStrictEqual(await page.$$eval(`${CARD} [data-tc]`, (els) => els.map((e) => e.dataset.tc)), ['live', 'off', 'noPhoto', 'designs']);
    for (const k of ['live', 'off', 'noPhoto', 'designs']) assert.strictEqual(await tileVal(page, k), ar(c.now[k]), k);
    assert.deepStrictEqual(await page.$$eval(`${CARD} [data-tc] span`, (els) => els.map((e) => e.textContent)), ['منتج شغال على الموقع', 'منتج متوقف', 'منتج من غير صورة', 'تصميم جاهز شغال']);
    // (Something without a photo: its number in the warning colour; the server counts none here, see the unit test.)
    assert.strictEqual(await page.$eval(`${CARD} [data-tc="noPhoto"]`, (e) => e.classList.contains('warn')), c.now.noPhoto > 0);
    assert.strictEqual((await page.innerText(`${CARD} .tn-chips .na-chip.on`)).trim(), 'الشهر ده');
    assert.deepStrictEqual(await page.$$eval(`${CARD} .tn-chips .na-chip`, (els) => els.map((e) => e.textContent.trim())), ['النهارده', 'الأسبوع ده', 'الشهر ده', 'السنة دي']);
    assert.strictEqual(await shown(page), 'month');
    assert.strictEqual((await page.innerText(`${CARD} .tc-period:not([hidden])`)).trim(), 'مفيش طلبات في الفترة دي');
    await page.click(`${CARD} [data-tn-period="year"]`);
    assert.strictEqual(await shown(page), 'year');
    assert.strictEqual((await page.innerText(`${CARD} .tc-period:not([hidden])`)).trim(), 'مفيش طلبات في الفترة دي');
    assert.strictEqual(await page.locator(`${CARD} .tc-box`).count(), 0);
    // «نظرة سريعة»: the products and designs are on the card now, not again under it.
    assert.strictEqual(await page.locator('#tab-today .na-num[data-num="productsLive"], #tab-today .na-num[data-num="designs"]').count(), 0);
    assert.doesNotMatch(await page.innerText('#tab-today'), /نظرة سريعة/);
    await page.click(`${CARD} [data-tn-period="month"]`);
    assert.deepStrictEqual(page.errors, []);
  } finally { await ctx.close(); }
});

test('with orders: the best and least sold, the complaints and their reason, the ready designs; the chips switch; no money', { timeout: 180000 }, async () => {
  await mugOrder('Ali', { library: libId });
  await mugOrder('Mona');
  const done = await mugOrder('Rana', { delivered: true });
  const r = await post(`/api/orders/${done.id}/problems`, { itemId: done.items[0].id, kind: 'print', note: 'الألوان باهتة' }, { 'x-order-key': done.key });
  assert.strictEqual(r.status, 201, await r.clone().text());
  const c = await catToday();
  const m = c.periods.month;
  assert.strictEqual(m.orders, 3);
  assert.strictEqual(m.top[0].id, 'mug');
  assert.strictEqual(m.complaints[0].id, 'mug');
  assert.strictEqual(m.reason, 'print');
  assert.strictEqual(m.designs[0].id, libId);
  const { ctx, page } = await open();
  try {
    await page.waitForSelector(`${CARD} .tc-period:not([hidden]) .tc-box`);
    const box = (k) => page.innerText(`${CARD} .tc-period:not([hidden]) [data-tc-list="${k}"]`);
    const mugAr = m.top[0].name.ar;
    assert.match(await box('top'), new RegExp(`^الأكتر مبيعًا\\s*بعدد القطع\\s*١\\. ${mugAr}\\s*٣ قطع`));
    assert.match(await box('least'), /^الأقل مبيعًا\s*منتجات شغالة على الموقع من أكتر من ٣٠ يوم/);
    assert.strictEqual(await page.locator(`${CARD} .tc-period:not([hidden]) [data-tc-list="least"] .tc-li`).count(), m.least.length);
    if (m.least.length && m.least[0].pieces === 0) assert.ok(await page.$eval(`${CARD} .tc-period:not([hidden]) [data-tc-list="least"] .tc-li b`, (e) => e.classList.contains('red')), 'a 0 in red');
    assert.match(await box('complaints'), new RegExp(`^العملاء بيشتكوا منها أكتر\\s*من «مشاكل العملاء»\\s*${mugAr}\\s*شكوى واحدة\\s*أكتر سبب\\s*الطباعة مش زي التصميم$`));
    assert.ok(await page.$eval(`${CARD} .tc-period:not([hidden]) [data-tc-list="complaints"] .tc-li b`, (e) => e.classList.contains('red')));
    const line = await page.innerText(`${CARD} .tc-period:not([hidden]) [data-tc-designs]`);
    assert.strictEqual(line, `والتصميمات الجاهزة الأكتر استخدامًا في الطلبات الشهر ده: «${libName.ar}» (١)`);
    // The chips: another period, its own words; today has the same orders.
    await page.click(`${CARD} [data-tn-period="year"]`);
    assert.strictEqual(await shown(page), 'year');
    assert.match(await page.innerText(`${CARD} .tc-period:not([hidden]) [data-tc-designs]`), /في الطلبات السنة دي:/);
    await page.click(`${CARD} [data-tn-period="today"]`);
    assert.strictEqual(await shown(page), 'today');
    assert.match(await box('top'), /٣ قطع/);
    assert.strictEqual(await page.locator(`${CARD} .tn-chips .na-chip[aria-pressed="true"]`).count(), 1);
    assert.doesNotMatch(await page.innerText(CARD), /ج\.م|EGP|undefined|NaN|\btc\.|\bst\./);
    await page.click(`${CARD} [data-tn-period="month"]`);
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'cat-built-desk.png') });
    assert.deepStrictEqual(page.errors, []);
  } finally { await ctx.close(); }
});

test('every number opens its list: no photo, paused, live, a product\'s name, the ready designs', { timeout: 180000 }, async () => {
  const { ctx, page } = await open();
  const back = async () => { await goTab(page, 'today'); await page.waitForSelector(`${CARD} [data-tc="live"]`); };
  try {
    await page.waitForSelector(CARD);
    // «منتج من غير صورة»: Products, only those without a photo.
    await page.click(`${CARD} [data-tc="noPhoto"]`);
    await page.waitForSelector('#tab-products #pm-rows .pm-row');
    assert.strictEqual(await page.$eval('#pm-miss [data-pm-need="photo"]', (e) => e.getAttribute('aria-pressed')), 'true');
    assert.strictEqual(await page.$eval('#pm-state', (e) => e.value), 'all');
    const c = await catToday();
    assert.ok(await page.locator('#pm-rows .pm-row').count() >= Math.min(50, c.now.noPhoto));
    assert.ok(await page.locator('#pm-rows .pm-row[data-id="kids-cap"]').count());
    // «منتج متوقف»: the paused ones.
    await back();
    await page.click(`${CARD} [data-tc="off"]`);
    await page.waitForFunction(() => document.querySelector('#pm-state') && document.querySelector('#pm-state').value === 'paused');
    assert.strictEqual(await page.$$eval('#pm-miss [aria-pressed="true"]', (els) => els.length), 0, 'the photo filter is off again');
    assert.ok(await page.locator('#pm-rows .pm-row[data-id="kids-cap"]').count());
    // «منتج شغال على الموقع»: the ones on the site.
    await back();
    await page.click(`${CARD} [data-tc="live"]`);
    await page.waitForFunction(() => document.querySelector('#pm-state') && document.querySelector('#pm-state').value === 'live');
    // A product's name: that product's page.
    await back();
    await page.click(`${CARD} .tc-period:not([hidden]) [data-tc-list="top"] [data-tc-product="mug"]`);
    await page.waitForSelector('#tab-products [data-pm-act="back"]');
    assert.match(await page.evaluate(() => location.hash), /#product=mug/);
    // Back to Today, then a list again: the product's page gives way to the list.
    await back();
    await page.click(`${CARD} [data-tc="noPhoto"]`);
    await page.waitForSelector('#tab-products #pm-rows .pm-row[data-id="kids-cap"]');
    assert.doesNotMatch(await page.evaluate(() => location.hash), /#product=/);
    // «تصميم جاهز شغال»: Ready designs.
    await back();
    await page.click(`${CARD} [data-tc="designs"]`);
    await page.waitForSelector('#tab-library', { state: 'visible' });
    // A plain visit to Products afterwards is not filtered.
    await goTab(page, 'products');
    await page.waitForSelector('#tab-products #pm-rows .pm-row');
    assert.deepStrictEqual(page.errors, []);
  } finally { await ctx.close(); }
});

test('Management sees the orders\' «الأرقام», not Catalogue\'s', { timeout: 60000 }, async () => {
  const { ctx, page } = await open({ who: 'owner' });
  try {
    await page.waitForSelector('#tab-today [data-today-numbers]');
    assert.strictEqual(await page.locator(CARD).count(), 0);
    assert.deepStrictEqual(page.errors, []);
  } finally { await ctx.close(); }
});

test('a phone (390 px): tiles two by two, the boxes one under another, the chips wrap, nothing sideways', { timeout: 60000 }, async () => {
  const { ctx, page } = await open({ width: 390 });
  try {
    // (On a phone the card starts folded into one line: issue #134, test/e2e/admin-today-numbers-fold.e2e.js.)
    await page.tap(`${CARD} [data-tn-fold]`);
    await page.waitForSelector(`${CARD} .tc-period:not([hidden]) .tc-box`);
    assert.ok(await noSideScroll(page));
    const boxes = await page.$$eval(`${CARD} [data-tc]`, (els) => els.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.width)]; }));
    assert.strictEqual(new Set(boxes.map((b) => b[0])).size, 2, 'two rows of tiles');
    const three = await page.$$eval(`${CARD} .tc-period:not([hidden]) .tc-box`, (els) => els.map((e) => Math.round(e.getBoundingClientRect().left)));
    assert.strictEqual(new Set(three).size, 1, 'the boxes one under another');
    const card = await page.$eval(CARD, (e) => { const r = e.getBoundingClientRect(); return [r.left, r.right]; });
    assert.ok(card[0] >= 0 && card[1] <= 390, JSON.stringify(card));
    // (What a finger taps is 44 px or more.)
    const small = await page.$$eval(`${CARD} button`, (els) => els.filter((e) => e.getClientRects().length && e.getBoundingClientRect().height < 44).map((e) => e.outerHTML.slice(0, 80)));
    assert.deepStrictEqual(small, []);
    if (SHOTS) {
      await page.$eval(CARD, (e) => e.scrollIntoView({ block: 'start' }));
      await page.screenshot({ path: path.join(SHOTS, 'cat-built-phone.png'), fullPage: true });
    }
    assert.deepStrictEqual(page.errors, []);
  } finally { await ctx.close(); }
});

test('English: the same card in English words', { timeout: 60000 }, async () => {
  const { ctx, page } = await open({ lang: 'en' });
  try {
    await page.waitForSelector(`${CARD} .tc-period:not([hidden]) .tc-box`);
    assert.strictEqual(await page.innerText(`${CARD} .tn-h`), 'The numbers');
    assert.deepStrictEqual(await page.$$eval(`${CARD} [data-tc] span`, (els) => els.map((e) => e.textContent)), ['products live on the site', 'products paused', 'products without a photo', 'ready designs live']);
    const c = await catToday();
    for (const k of ['live', 'off', 'noPhoto', 'designs']) assert.strictEqual(await tileVal(page, k), String(c.now[k]), k);
    const text = await page.innerText(`${CARD} .tc-period:not([hidden])`);
    assert.match(text, /Best sellers[^]*1\. .+\s+3 pieces/);
    assert.match(text, /Customers complain about these most[^]*1 complaint[^]*Most common reason\s+The print doesn't match the design/);
    assert.match(text, new RegExp(`And the ready designs used most in orders this month: “${libName.en}” \\(1\\)`));
    assert.doesNotMatch(await page.innerText(CARD), /[؀-ۿ]|undefined|NaN/);
    assert.doesNotMatch(await page.innerText('#tab-today'), /At a glance/);
    assert.deepStrictEqual(page.errors, []);
  } finally { await ctx.close(); }
});
