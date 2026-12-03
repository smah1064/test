'use strict';

// «التسويق» stage 2 in the browser (Management's approved pictures m1, m2, m3, 1 Dec 2026): «السلات والعملاء» with
// its carts, the abandoned list (a signed-in customer first, a visitor without an account as numbers only), the
// customers' tiles, best customers and governorates; «منتجات بتتفتح كتير وبتتباع قليل» on «الزوار والمصادر»;
// «دوّروا عليها ومش لاقيينها» on the overview, from a real search on the home page; the «التسويق» role without mobiles
// or profit; Arabic and English, a computer and a phone, nothing sideways. MARKETING_SHOTS=<dir> saves screenshots.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { loadPlaywright, goTab } = require('./helpers');
const { startServer } = require('../marketing-server');

const SHOTS = process.env.MARKETING_SHOTS || '';
const UA = 'Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';
const H = 3600e3;
let srv;
let browser;
let token;
const iso = (t) => new Date(t).toISOString();
const sharp = require('sharp');
/** A real order of a mug through the shop, then marked paid by Management: its id. */
async function paidMugOrder(name, phone, governorate) {
  const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const f of r.files) await fetch(`${srv.base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await png(2590, 1049) : await png(60, 52) });
  await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const proof = (await (await fetch(`${srv.base}/api/designs/${r.id}/proof`)).json()).proofHash;
  const o = await (await post('/api/orders', { customer: { name, phone, governorate, city: 'City', address: '3 Street 9' }, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash: proof } } })).json();
  await fetch(`${srv.base}/api/admin/orders/${o.id}/payment`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ status: 'paid' }) });
  return o.id;
}
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const hit = (data, ip) => fetch(`${srv.base}/api/m/hit`, { method: 'POST', body: JSON.stringify(data), headers: { 'Content-Type': 'text/plain', 'User-Agent': UA, 'X-Forwarded-For': ip } });

test.before(async () => {
  srv = await startServer({ requireApproval: false });
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  const now = Date.now();
  // Carts: a signed-in customer's left two days ago, a visitor's left yesterday, one open now, one ordered.
  srv.store.mutate((db) => {
    db.customers = [...(db.customers || []), { id: 'cust-mona', name: 'منى علي', phone: '01023456789', createdAt: iso(now - 40 * 864e5) }];
    const d = (id, key, hoursAgo, price, name, extra = {}) => { db.designs[id] = { id, cartKey: key, createdAt: iso(now - hoursAgo * H), price, productId: 'mug', productName: name, status: 'ready', ...extra }; };
    d('m1', 'KM', 49, 260, { en: 'White mug', ar: 'ماج أبيض' });
    d('m2', 'KM', 48, 260, { en: 'Classic T-shirt', ar: 'تيشيرت كلاسيك' });
    d('g1', 'KG', 30, 310, { en: 'Cap', ar: 'كاب' });
    d('o1', 'KO', 2, 450, { en: 'Hoodie', ar: 'هودي' });
    d('x1', 'KX', 60, 999, { en: 'Gift box', ar: 'بوكس هدايا' }, { orderId: 'ord-x' });
  });
  // Paid orders, through the shop: Mona twice (Cairo; the first 20 days ago), Karim once (Giza).
  const first = await paidMugOrder('منى علي', '01023456789', 'cairo');
  await paidMugOrder('منى علي', '01023456789', 'cairo');
  await paidMugOrder('كريم حسن', '01155544332', 'giza');
  srv.store.mutate((db) => {
    const o = db.orders.find((x) => x.id === first);
    o.createdAt = iso(now - 20 * 864e5);
    o.payment.paidAt = iso(now - 20 * 864e5);
  });
  fs.mkdirSync(path.join(srv.dataDir, 'accounts', 'cust-mona'), { recursive: true });
  fs.writeFileSync(path.join(srv.dataDir, 'accounts', 'cust-mona', 'cart.json'), JSON.stringify({ items: [{ designId: 'm1', addedAt: iso(now - 49 * H) }, { designId: 'm2', addedAt: iso(now - 48 * H) }] }));
  // A product opened 25 times and bought once; another opened 20 times and never bought.
  for (let i = 0; i < 25; i++) await hit({ p: '/product', i: 'mug', w: 390 }, `10.7.0.${i + 1}`);
  for (let i = 0; i < 20; i++) await hit({ p: '/product', i: 'hoodie', w: 390 }, `10.8.0.${i + 1}`);
  srv.marketing.analytics.flush();
  const made = await (await post('/api/admin/staff', { name: 'Sara سارة', username: 'sara', roles: ['marketing'] }, { Authorization: `Bearer ${token}` })).json();
  await post('/api/admin/setup', { token: new URL(made.setupLink, srv.base).searchParams.get('setup'), password: 'sara-long-password' });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open({ who = 'owner', width = 1366, lang = 'ar', sub = 'carts', period = sub === 'carts' ? 'quarter' : 'month' } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/admin`);
  if (who === 'marketing') await page.fill('#username', 'sara');
  await page.fill('#password', who === 'marketing' ? 'sara-long-password' : 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'marketing');
  await page.waitForSelector('#tab-marketing .st-tiles');
  if (sub !== 'overview') {
    await page.click(`[data-mk-sub="${sub}"]`);
    await page.waitForSelector(sub === 'carts' ? '[data-mk-box="abandoned"]' : '[data-mk-box="views"]');
  }
  // (Today may be the 1st: a cart left two days ago is last month's. The carts are read over the last 3 months.)
  if (period !== 'month') {
    await page.click(`[data-mk-period="${period}"]`);
    await page.waitForFunction((p) => document.querySelector(`[data-mk-period="${p}"]`).classList.contains('on') && !document.querySelector('#tab-marketing .na-loading'), period);
    await page.waitForTimeout(300);
  }
  return { ctx, page };
}
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true }); };
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

test('a search on the home page that finds nothing reaches «دوّروا عليها ومش لاقيينها»', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1300, height: 900 }, userAgent: UA });
  const page = await ctx.newPage();
  // (The visitor reads the results for a moment: the search is sent once typing stops, or when the page is left.)
  // (c7 #210: waits until the server has the search, not 2.5 s. The browser sends it as a beacon, whose body
  // Playwright does not show, so the server's analytics store is watched.)
  const store = srv.marketing.analytics;
  const record = store.record;
  const seen = new Map();
  store.record = function (hit) { if (hit && typeof hit.s === 'string' && seen.has(hit.s)) seen.get(hit.s)(); return record.call(this, hit); };
  const searchSent = (q) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`the search "${q}" never reached the server`)), 20000);
    seen.set(q, () => { clearTimeout(timer); resolve(); });
  });
  let sent = searchSent('مخدة بصورة زرقا');
  await page.goto(`${srv.base}/?q=${encodeURIComponent('مخدة بصورة زرقا')}`, { waitUntil: 'load' });
  await sent;
  sent = searchSent('mug');
  await page.goto(`${srv.base}/?q=mug`, { waitUntil: 'load' }); // (found something: not listed)
  await sent;
  await page.goto(`${srv.base}/`, { waitUntil: 'load' });
  await ctx.close();
  store.record = record;
  srv.marketing.analytics.flush();
  const { ctx: c2, page: p2 } = await open({ sub: 'overview' });
  const box = await p2.innerText('[data-mk-box="noResults"]');
  assert.match(box, /دوّروا عليها ومش لاقيينها[\s\S]*مخدة بصورة زرقا\s*١ مرة/);
  assert.doesNotMatch(box, /mug/);
  await shot(p2, 'ar-1366-overview-stage2');
  assert.deepStrictEqual(p2.errors, []);
  await c2.close();
});

test('«السلات والعملاء» for Management (Arabic, a computer): carts, the abandoned list, customers', async () => {
  const { ctx, page } = await open();
  assert.deepStrictEqual(await page.$$eval('#tab-marketing .mk-tabs button', (b) => b.map((x) => x.innerText.trim())), ['نظرة عامة', 'الزوار والمصادر', 'السلات والعملاء', 'الرسائل', 'الحملات والمؤثرين', 'المواسم', 'الأدوات']);
  assert.match(await page.innerText('[data-mk-tile="open"]'), /^١\s*سلة مفتوحة دلوقتي\s*فيها ‏?٤٥٠/);
  assert.match(await page.innerText('[data-mk-tile="abandoned"]'), /^٢\s*سلة اتسابت في آخر ٣ شهور\s*فيها ‏?٨٣٠/);
  const rows = await page.$$eval('[data-mk-box="abandoned"] tbody tr', (r) => r.map((x) => x.innerText.replace(/\s+/g, ' ').trim()));
  assert.strictEqual(rows.length, 2);
  assert.match(rows[0], /^منى علي مسجّل، 01023456789 ماج أبيض، تيشيرت كلاسيك ‏?٥٢٠ ج\.م\.‏? من يومين مش موافق مينفعش نبعتله \(ماوافقش\)$/, "stage 4: the «الرسائل» column (she never ticked the box)");
  assert.match(rows[1], /^زائر من غير حساب كاب ‏?٣١٠ ج\.م\.‏? امبارح — مش معروف: أرقام بس$/);
  assert.deepStrictEqual(await page.$$eval('#tab-marketing .st-tile', (t) => t.map((x) => x.dataset.mkTile)), ['open', 'abandoned', 'afterReminder', 'avgCart', 'avgOrder', 'perCustomer', 'repeat', 'newReturning', 'ltvSales', 'ltvProfit', 'customers']);
  assert.match(await page.innerText('[data-mk-tile="repeat"]'), /٥٠٪/);
  assert.match(await page.innerText('[data-mk-tile="ltvSales"]'), /تقريبي/);
  assert.match(await page.innerText('[data-mk-tile="ltvProfit"]'), /الإدارة بس/);
  assert.match(await page.innerText('[data-mk-box="top"]'), /منى علي\s*طلبين،[\s\S]*كريم حسن\s*طلب واحد،/);
  assert.match(await page.innerText('[data-mk-box="governorates"]'), /القاهرة\s*٦٦٫٧٪[\s\S]*الجيزة\s*٣٣٫٣٪/, 'three orders of the same price');
  assert.match(await page.innerText('[data-mk-tile="newReturning"]'), /^٣ \/ ٠/, 'all three customers\' orders are new in the last 3 months');
  assert.match(await page.innerText('#tab-marketing [data-mk-note]'), /قيمة العميل «تقريبي»/);
  await shot(page, 'ar-1366-carts');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('«الزوار والمصادر»: products opened a lot but rarely bought', async () => {
  const { ctx, page } = await open({ sub: 'visitors' });
  // (Cell by cell: the tab draws again when its numbers arrive, and a row read at that moment has no spaces.)
  await page.waitForTimeout(400);
  const rows = await page.$$eval('[data-mk-box="views"] tbody tr', (r) => r.map((x) => [...x.cells].map((c) => c.textContent.trim()).filter(Boolean).join(' ')));
  assert.strictEqual(rows.length, 2);
  assert.match(rows[0], /^هودي ٢٠ ٠ ٠٪ قليلة أوي$/);
  assert.match(rows[1], /^مج سيراميك ٢٥ ٢ ٨٪ كويسة$/, 'two paid orders this month');
  await shot(page, 'ar-1366-visitors-stage2');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the «التسويق» role: no mobiles and no value in profit', async () => {
  const { ctx, page } = await open({ who: 'marketing' });
  assert.doesNotMatch(await page.innerText('#tab-marketing'), /01023456789/);
  assert.strictEqual(await page.$('[data-mk-tile="ltvProfit"]'), null);
  assert.match(await page.innerText('[data-mk-box="abandoned"]'), /منى علي\s*مسجّل/);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('English, and a phone: rows instead of tables, nothing sideways', async () => {
  for (const [lang, width] of [['en', 1366], ['ar', 390], ['en', 360]]) {
    const { ctx, page } = await open({ lang, width });
    if (lang === 'en') {
      assert.match(await page.innerText('[data-mk-tile="abandoned"]'), /carts abandoned in the last 3 months/);
      assert.match(await page.innerText('[data-mk-box="abandoned"]'), /2 days ago/);
    }
    if (width < 600) {
      assert.strictEqual(await page.$('[data-mk-box="abandoned"] table'), null);
      assert.strictEqual((await page.$$('[data-mk-box="abandoned"] .st-card')).length, 2);
    }
    assert.ok(await noSideways(page), `${lang} ${width}`);
    await shot(page, `${lang}-${width}-carts`);
    await page.click('[data-mk-sub="visitors"]');
    await page.waitForSelector('[data-mk-box="views"]');
    assert.ok(await noSideways(page), `${lang} ${width}: visitors`);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});
