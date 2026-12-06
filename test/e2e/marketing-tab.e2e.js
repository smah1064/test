'use strict';

// «التسويق» stage 1 in the browser (Management's approved pictures m1, m2, m7, 1 Dec 2026): the menu's new group with
// «التسويق» and «الكوبونات» (moved from «الفلوس»); the overview's tiles, path to purchase, sources and campaigns; the
// sources table, top pages and the note; the tools (Google Analytics saved by Management, read only for the role), the
// consent message and the role's card; the «التسويق» role sees the tab and coupons, nothing else of money; Arabic and
// English; on a phone nothing sideways and the table as rows. No page error. MARKETING_SHOTS=<dir> saves screenshots.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { loadPlaywright, goTab } = require('./helpers');
const { startServer } = require('../marketing-server');

const SHOTS = process.env.MARKETING_SHOTS || '';
const PHONE = 'Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';
const PC = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';
let srv;
let browser;
let token;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const hit = (data, ip, ua = PHONE) => fetch(`${srv.base}/api/m/hit`, { method: 'POST', body: JSON.stringify(data), headers: { 'Content-Type': 'text/plain', 'User-Agent': ua, 'X-Forwarded-For': ip, 'CF-IPCountry': ip.endsWith('9') ? 'SA' : 'EG' } });

test.before(async () => {
  srv = await startServer({ requireApproval: false });
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  // Visitors: Instagram (a campaign), Facebook, Google, direct; some open a product, design, add to the cart.
  const plan = [
    ['10.1.0.1', { q: { utm_source: 'instagram', utm_medium: 'cpc', utm_campaign: 'December hoodies' } }, ['product', 'editor', 'cart', 'checkout']],
    ['10.1.0.2', { q: { utm_source: 'instagram', utm_medium: 'cpc', utm_campaign: 'December hoodies' } }, ['product', 'editor']],
    ['10.1.0.3', { r: 'l.facebook.com' }, ['product']],
    ['10.1.0.4', { r: 'www.google.com' }, ['product', 'editor', 'cart']],
    ['10.1.0.5', {}, []],
    ['10.1.0.9', {}, ['product'], PC],
  ];
  for (const [ip, landing, steps, ua] of plan) {
    await hit({ p: '/', ...landing, w: ua ? 1366 : 390 }, ip, ua);
    if (steps.includes('product')) await hit({ p: '/product', i: 'mug', w: 390 }, ip, ua);
    if (steps.includes('editor')) await hit({ p: '/editor', w: 390 }, ip, ua);
    if (steps.includes('cart')) await hit({ p: '/editor', ev: 'cart' }, ip, ua);
    if (steps.includes('checkout')) { await hit({ p: '/cart', w: 390 }, ip, ua); await hit({ p: '/cart', ev: 'checkout' }, ip, ua); }
  }
  srv.marketing.analytics.flush();
  const now = new Date().toISOString();
  const order = (id, extra) => ({ id, number: `POD-${id}`, createdAt: now, customer: { name: 'X', phone: `0100000${id}` }, items: [], subtotal: 0, shipping: 0, discount: 0, total: 450, payment: { method: 'wallet', status: 'paid', paidAt: now }, ...extra });
  // (#170: the Instagram visitor who reached checkout placed 2001: its design was saved under their key for the day.
  // 2002 and 2003 come from visitors the counter didn't see: no design of theirs carries a counted key.)
  const key = srv.marketing.visitorKey({ ip: '10.1.0.1', get: (h) => (/user-agent/i.test(h) ? PHONE : '') });
  srv.store.mutate((db) => {
    db.designs['d-2001'] = { id: 'd-2001', createdAt: now, cartKey: key, productId: 'hoodie', productName: 'Hoodie', status: 'ready', orderId: '2001' };
    db.orders.push(order('2001', { source: { channel: 'instagram', campaign: 'December hoodies' }, items: [{ designId: 'd-2001', productId: 'hoodie', productName: { en: 'Hoodie', ar: 'هودي' }, color: { id: 'black', name: { en: 'Black', ar: 'أسود' }, hex: '#111111' }, size: { id: 'M', label: 'M' }, sides: [], price: 450, status: 'new', history: [] }] }), order('2002', { source: { channel: 'google' }, total: 300 }),
      order('2003', { payment: { method: 'wallet', status: 'awaiting' }, cancelled: { at: now, reason: 'notPaid', auto: true } }));
  });
  const made = await (await post('/api/admin/staff', { name: 'Mona منى', username: 'mona', roles: ['marketing'] }, { Authorization: `Bearer ${token}` })).json();
  await post('/api/admin/setup', { token: new URL(made.setupLink, srv.base).searchParams.get('setup'), password: 'mona-long-password' });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open({ who = 'owner', width = 1366, lang = 'ar' } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/admin`);
  if (who === 'marketing') await page.fill('#username', 'mona');
  await page.fill('#password', who === 'marketing' ? 'mona-long-password' : 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'marketing');
  await page.waitForSelector('#tab-marketing .st-tiles');
  return { ctx, page };
}
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true }); };
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

test('the menu: a «التسويق» group after «الكتالوج» and before «التقارير والإعداد», with «التسويق» and «الكوبونات» (#293)', async () => {
  const { ctx, page } = await open();
  const menu = await page.$$eval('#na-nav > *', (els) => els.filter((e) => !e.hidden).map((e) => e.dataset.group ? `[${e.dataset.group}]` : e.dataset.tab));
  const at = (x) => menu.indexOf(x);
  // (One menu order for every role, #293: … «الفلوس» · «الكتالوج» · «التسويق» · «التقارير والإعداد».)
  assert.ok(at('[money]') < at('[catalogue]') && at('[catalogue]') < at('[marketing]') && at('[marketing]') < at('[reportsSetup]'), menu.join(' '));
  assert.deepStrictEqual(menu.slice(at('[marketing]'), at('[reportsSetup]')), ['[marketing]', 'marketing', 'coupons']);
  assert.strictEqual((await page.innerText('#na-nav [data-group="marketing"]')).trim(), 'التسويق');
  assert.strictEqual((await page.innerText('#dash-title')).trim(), 'التسويق');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('«نظرة عامة»: the tiles, the path to purchase, where they come from, the campaigns (Arabic, a computer)', async () => {
  const { ctx, page } = await open();
  assert.deepStrictEqual(await page.$$eval('#tab-marketing .mk-tabs button', (b) => b.map((x) => x.innerText.trim())), ['نظرة عامة', 'الزوار والمصادر', 'السلات والعملاء', 'الرسائل', 'الحملات والمؤثرين', 'المواسم', 'الأدوات']);
  assert.match(await page.innerText('#tab-marketing .st-periods .na-chip.on'), /الشهر ده/);
  assert.deepStrictEqual(await page.$$eval('#tab-marketing .st-tile', (t) => t.map((x) => x.dataset.mkTile)), ['visits', 'uniques', 'paidOrders', 'sales', 'avgOrder', 'newCustomers', 'cac', 'roas'], 'stage 3: the cost of a new customer and the return, for Management');
  assert.match(await page.innerText('[data-mk-tile="visits"]'), /^٦\s*زيارة/);
  assert.match(await page.innerText('[data-mk-tile="uniques"]'), /^٦\s*زائر مختلف/);
  // (#206: «اشتروا من الزوار» counts visitors: of the 6 counted, only the Instagram visitor (2001) paid; 2002 came from a
  // visitor the counter didn't see. 1 ÷ 6, not 2 orders ÷ 6 visitors.)
  assert.match(await page.innerText('[data-mk-tile="paidOrders"]'), /٢\s*طلب مدفوع\s*اشتروا: ١٦٫٧٪ من الزوار/);
  assert.match(await page.innerText('[data-mk-tile="sales"]'), /٧٥٠/);
  const steps = await page.$$eval('#tab-marketing .mk-fun-r', (r) => r.map((x) => [x.dataset.mkStep, x.querySelector('b').innerText]));
  // (#170: a path: the visitor who ordered is the one who reached checkout; the two other orders under the box.)
  assert.deepStrictEqual(steps, [['visited', '٦'], ['product', '٥'], ['editor', '٣'], ['cart', '٢'], ['checkout', '١'], ['ordered', '١'], ['paid', '١']]);
  assert.match(await page.innerText('[data-mk-step="product"] small'), /↓ ١٧٪ وقفوا هنا/);
  assert.strictEqual(await page.innerText('[data-mk-step="paid"] small'), '', 'paid: nobody stopped');
  assert.match(await page.innerText('[data-mk-unseen]'), /^\+ طلبين من زوار ماتعدّوش/);
  assert.match(await page.innerText('[data-mk-box="funnel"]'), /طلب واحد اتلغى لوحده/);
  const src = await page.innerText('[data-mk-box="sources"]');
  assert.match(src, /إنستجرام[\s\S]*٢ زيارة/);
  assert.match(src, /واتساب ومباشر/);
  assert.match(await page.innerText('[data-mk-box="campaigns"]'), /December hoodies[\s\S]*إنستجرام[\s\S]*٤٥٠/);
  await shot(page, 'ar-1366-overview');
  // The period: today; then back.
  await page.click('[data-mk-period="today"]');
  await page.waitForFunction(() => document.querySelector('[data-mk-period="today"]').classList.contains('on'));
  assert.match(await page.innerText('[data-mk-tile="visits"]'), /^٦/);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('«الزوار والمصادر»: the tiles, every source with its total, the most visited pages and the note', async () => {
  const { ctx, page } = await open();
  await page.click('[data-mk-sub="visitors"]');
  await page.waitForSelector('#tab-marketing [data-mk-part="sources"]');
  assert.deepStrictEqual(await page.$$eval('#tab-marketing .st-tile', (t) => t.map((x) => x.dataset.mkTile)), ['visits', 'uniques', 'views', 'perVisit', 'mobile', 'egypt', 'wa', 'duration']);
  assert.match(await page.innerText('[data-mk-tile="mobile"]'), /٨٣٫٣٪/);
  assert.match(await page.innerText('[data-mk-tile="egypt"]'), /٨٣٫٣٪[\s\S]*السعودية/);
  const rows = await page.$$eval('#tab-marketing [data-mk-ch]', (r) => r.map((x) => x.dataset.mkCh));
  assert.deepStrictEqual(rows, ['instagram', 'facebook', 'google', 'direct']);
  assert.match(await page.innerText('#tab-marketing .mk-table tfoot'), /الإجمالي\s*٦\s*٦\s*٢/);
  assert.match(await page.innerText('[data-mk-box="pages"]'), /الصفحة الرئيسية\s*٦/);
  assert.match(await page.innerText('[data-mk-note]'), /إزاي بنعرف الزائر جاي منين؟/);
  await shot(page, 'ar-1366-visitors');
  // English.
  await page.click('#lang-toggle').catch(() => {});
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('«الأدوات»: Management saves Google Analytics; the consent message as visitors see it; the role\'s card', async () => {
  const { ctx, page } = await open();
  await page.click('[data-mk-sub="tools"]');
  await page.waitForSelector('[data-mk-tool="ga4"]');
  assert.match(await page.innerText('[data-mk-tool="ga4"] h3'), /مقفول/);
  await page.fill('#mk-ga-id', 'nope');
  await page.click('[data-mk-ga] button[type=submit]');
  assert.match(await page.innerText('[data-mk-ga-err]'), /G-/);
  await page.fill('#mk-ga-id', 'g-test12345');
  await page.click('[data-mk-ga] button[type=submit]');
  await page.waitForFunction(() => /شغّال/.test(document.querySelector('[data-mk-tool="ga4"] h3').innerText));
  assert.strictEqual(await page.inputValue('#mk-ga-id'), 'G-TEST12345');
  // (Stage 2: the WhatsApp button's card; this test server has no SHOP_WHATSAPP number.)
  assert.match(await page.innerText('[data-mk-tool="wa"]'), /زرار الواتساب في صفحات الموقع\s*مقفول[\s\S]*مفيش رقم واتساب متسجل[\s\S]*اعرض الزرار/);
  assert.match(await page.innerText('[data-mk-consent-preview]'), /بنستخدم جوجل أناليتكس[\s\S]*موافق[\s\S]*لا، شكرًا[\s\S]*التفاصيل/);
  const role = await page.innerText('[data-mk-box="role"]');
  assert.match(role, /المكسب والتكاليف والحسابات\s*✗ لأ/);
  assert.match(role, /أرقام موبايلات العملاء\s*بس للي وافقوا على الرسائل/);
  await shot(page, 'ar-1366-tools');
  // Off again.
  await page.fill('#mk-ga-id', '');
  await page.click('[data-mk-ga] button[type=submit]');
  await page.waitForFunction(() => /مقفول/.test(document.querySelector('[data-mk-tool="ga4"] h3').innerText));
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the «التسويق» role: the tab and coupons; the tools read only; no orders, accounts or money screens', async () => {
  const { ctx, page } = await open({ who: 'marketing' });
  const visible = await page.$$eval('#na-nav [data-tab]', (b) => b.filter((x) => !x.hidden).map((x) => x.dataset.tab));
  assert.deepStrictEqual(visible.filter((x) => !['today', 'approvals', 'activity', 'myreports'].includes(x)), ['marketing', 'coupons']);
  assert.match(await page.innerText('[data-mk-tile="sales"]'), /٧٥٠/, 'sales per channel: yes');
  await page.click('[data-mk-sub="tools"]');
  await page.waitForSelector('[data-mk-tool="ga4"]');
  assert.strictEqual(await page.$('#mk-ga-id'), null, 'no field to change');
  assert.match(await page.innerText('[data-mk-tool="ga4"]'), /الإدارة بس تقدر تغيّره/);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('English, and a phone: nothing sideways, the sources as rows, every button big enough', async () => {
  for (const [lang, width] of [['en', 1366], ['ar', 390], ['en', 390], ['ar', 360]]) {
    const { ctx, page } = await open({ lang, width });
    if (lang === 'en') {
      assert.deepStrictEqual(await page.$$eval('#tab-marketing .mk-tabs button', (b) => b.map((x) => x.innerText.trim())), ['Overview', 'Visitors & sources', 'Carts & customers', 'Messages', 'Campaigns & influencers', 'Occasions', 'Tools']);
      assert.match(await page.innerText('[data-mk-box="funnel"] h3'), /The path to purchase/);
    }
    assert.ok(await noSideways(page), `${lang} ${width}: overview`);
    await shot(page, `${lang}-${width}-overview`);
    await page.click('[data-mk-sub="visitors"]');
    await page.waitForSelector('#tab-marketing [data-mk-part="sources"]');
    if (width < 600) {
      assert.strictEqual(await page.$('#tab-marketing .mk-table'), null, 'rows, not a table');
      assert.ok((await page.$$('#tab-marketing .st-card[data-mk-ch]')).length === 4);
    }
    assert.ok(await noSideways(page), `${lang} ${width}: visitors`);
    await shot(page, `${lang}-${width}-visitors`);
    if (width < 1000) {
      const small = await page.$$eval('#tab-marketing button, #tab-marketing input', (els) => els.filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5).map((e) => e.outerHTML.slice(0, 80)));
      assert.deepStrictEqual(small, [], 'every button at least 44 px');
    }
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});
