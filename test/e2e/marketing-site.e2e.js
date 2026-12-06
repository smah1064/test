'use strict';

// «التسويق» stage 1 on the site (Management's approved picture m8, 1 Dec 2026): the counter's beacon after each page,
// a campaign link remembered (`pod-src`) and sent with the order, the order then counted under its source once paid; a
// team member's device not counted; the consent message only while Google Analytics is on: Google's script absent
// before «موافق», there after it (and on the next pages), never after «لا، شكرًا»; Arabic and English; 360 px with
// nothing sideways. No page error.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright } = require('./helpers');
const { startServer } = require('../marketing-server');
const { cairoDay } = require('../../src/analytics-store');

// (A phone's own browser name: Playwright's says HeadlessChrome, which the counter leaves out as a robot.)
const UA = 'Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';
let srv;
let browser;
let token;
const today = () => cairoDay(Date.now());
const asOwner = async (url, method = 'GET', body) => {
  const r = await fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
  assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`);
  return r.json();
};
const numbers = async () => { srv.marketing.analytics.flush(); return asOwner(`/api/admin/marketing?from=${today()}&to=${today()}`); };

async function mugEntry() {
  const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();
  const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const name of r.files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(1200, 1200) : await png(60, 72);
    await fetch(`${srv.base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
  }
  const d = await (await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } })).json();
  return { designId: d.id, productId: d.productId, productName: d.productName, colorName: d.color.name, sizeLabel: d.size.label, sides: d.sides.map((s) => s.name), price: d.price, previewUrl: d.previewUrl, addedAt: new Date().toISOString() };
}

async function context({ lang = 'ar', width = 390, staff = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 800 }, userAgent: UA, hasTouch: true });
  await ctx.addInitScript(([l, s]) => { try { localStorage.setItem('pod-lang', l); if (s) localStorage.setItem('pod-staff', '1'); } catch (e) { /* ignore */ } }, [lang, staff]);
  // (Nothing really goes to Google from a test: its requests are answered here and written down.)
  ctx.google = [];
  await ctx.route(/googletagmanager\.com|google-analytics\.com/, (route) => { ctx.google.push(route.request().url()); route.fulfill({ status: 200, contentType: 'application/javascript', body: '' }); });
  return ctx;
}
async function page(ctx, url) {
  const p = await ctx.newPage();
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(String(e)));
  await p.goto(srv.base + url, { waitUntil: 'load' });
  return p;
}
const settle = (p) => p.waitForTimeout(400);

test.before(async () => {
  srv = await startServer();
  token = (await (await fetch(`${srv.base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'secret' }) })).json()).token;
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('a campaign link: counted, remembered for the order, and the paid order counted under it', { timeout: 180000 }, async () => {
  const ctx = await context({ lang: 'en', width: 1300 });
  const p = await page(ctx, '/?utm_source=instagram&utm_medium=cpc&utm_campaign=eid-mugs&phone=0100');
  await settle(p);
  const src = await p.evaluate(() => JSON.parse(localStorage.getItem('pod-src')));
  assert.deepStrictEqual([src.ch, src.camp, src.paid], ['instagram', 'eid-mugs', true]);
  assert.ok(!JSON.stringify(src).includes('0100'), 'nothing else from the address');
  let n = await numbers();
  assert.deepStrictEqual(n.channels.map((c) => [c.channel, c.visits]), [['instagram', 1]]);
  assert.strictEqual(await p.$('#mk-consent'), null, 'Google Analytics off: no message');
  // Into the cart (the cart step), then the checkout: the order carries the source.
  const item = await mugEntry();
  await p.evaluate((it) => POD.setCart([it]), item);
  await p.goto(`${srv.base}/cart`);
  await p.waitForFunction(() => document.querySelectorAll('[data-proof-for] .proof-line').length === 1, null, { timeout: 60000 });
  await p.waitForTimeout(600);
  let sent = null;
  p.on('request', (r) => { if (/\/api\/orders$/.test(r.url()) && r.method() === 'POST') sent = JSON.parse(r.postData()); });
  await p.fill('#name', 'Mona Ali');
  await p.fill('#phone', '01012345678');
  await p.selectOption('#governorate', 'cairo');
  await p.fill('#city', 'Nasr City');
  await p.fill('#address', '12 Abbas El Akkad St');
  await p.check('#proof-ok-box');
  await p.click('#place-order');
  await p.waitForURL(/\/order\?/, { timeout: 60000 });
  assert.deepStrictEqual(sent.source, { ch: 'instagram', camp: 'eid-mugs', paid: true });
  // (Paying in advance is the only way: the order names its way, and the source goes with it.)
  assert.strictEqual(sent.payWith, 'transfer');
  await settle(p);
  n = await numbers();
  // (#170: a path: the cart and checkout reached count as having seen a product and the designer too.)
  assert.deepStrictEqual(n.funnel.slice(0, 5).map(([, v]) => v), [1, 1, 1, 1, 1], 'the cart and the checkout counted');
  // (The test made its design outside the browser, so its order is one from a visitor the counter didn't see.)
  assert.deepStrictEqual(n.funnelMore, { waiting: 0, expired: 0, unseen: 1 });
  assert.strictEqual(n.totals.ordered, 1);
  assert.strictEqual(n.totals.paidOrders, 0, 'not paid yet: not counted');
  const order = srv.store.listOrders().find((o) => o.customer.name === 'Mona Ali');
  assert.deepStrictEqual(order.source, { channel: 'instagram', campaign: 'eid-mugs', paid: true });
  await asOwner(`/api/admin/orders/${order.id}/payment`, 'PATCH', { status: 'paid' });
  n = await numbers();
  const ig = n.channels.find((c) => c.channel === 'instagram');
  assert.deepStrictEqual([ig.paidOrders, ig.sales > 0, ig.newCustomers], [1, true, 1]);
  assert.deepStrictEqual(n.campaigns.map((c) => [c.campaign, c.orders]), [['eid-mugs', 1]]);
  assert.deepStrictEqual(p.errors, []);
  await ctx.close();
});

test('a team member\'s device is not counted', async () => {
  const before = (await numbers()).totals.views;
  const ctx = await context({ staff: true });
  const p = await page(ctx, '/');
  await settle(p);
  assert.strictEqual((await numbers()).totals.views, before);
  await ctx.close();
});

test('the consent message: only while Google Analytics is on; nothing from Google before «موافق»; never after «لا، شكرًا»', { timeout: 120000 }, async () => {
  await asOwner('/api/admin/marketing/settings', 'PUT', { ga4: 'G-TEST12345' });
  // «موافق»: Google's script, and on the next pages too, with no message.
  let ctx = await context({ lang: 'ar', width: 360 });
  let p = await page(ctx, '/');
  await p.waitForSelector('#mk-consent');
  assert.strictEqual((await p.innerText('#mk-consent .mk-consent-text')).trim(), 'بنستخدم جوجل أناليتكس عشان نفهم الموقع بيتزار إزاي ونحسّنه. موافق؟');
  assert.deepStrictEqual(await p.$$eval('#mk-consent button, #mk-consent a', (b) => b.map((x) => x.innerText.trim())), ['موافق', 'لا، شكرًا', 'التفاصيل']);
  assert.strictEqual(await p.getAttribute('#mk-consent a', 'href'), '/privacy#cookies');
  assert.strictEqual(await p.$('#pod-ga'), null, 'no Google script before «موافق»');
  assert.deepStrictEqual(ctx.google, [], 'nothing sent to Google');
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'nothing sideways at 360 px');
  const box = await p.$eval('#mk-consent', (el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: window.innerWidth - r.right, bottom: window.innerHeight - r.bottom }; });
  assert.ok(box.left >= 7 && box.right >= 7 && box.bottom >= 7, JSON.stringify(box));
  for (const h of await p.$$eval('#mk-consent button', (b) => b.map((x) => x.getBoundingClientRect().height))) assert.ok(h >= 44, String(h));
  await p.click('[data-mk-consent="yes"]');
  await p.waitForSelector('#pod-ga', { state: 'attached' });
  assert.match(await p.getAttribute('#pod-ga', 'src'), /googletagmanager\.com\/gtag\/js\?id=G-TEST12345/);
  assert.strictEqual(await p.$('#mk-consent'), null);
  const consentCalls = await p.evaluate(() => window.dataLayer.filter((a) => a[0] === 'consent').map((a) => [a[1], a[2].analytics_storage, a[2].ad_storage]));
  assert.deepStrictEqual(consentCalls, [['default', 'denied', 'denied'], ['update', 'granted', undefined]], 'Consent Mode: everything denied first, analytics granted');
  await p.goto(`${srv.base}/designs`, { waitUntil: 'load' });
  await p.waitForSelector('#pod-ga', { state: 'attached' });
  await settle(p);
  assert.strictEqual(await p.$('#mk-consent'), null, 'asked once');
  // Google sees the page without the rest of its address; a page with a private key never loads it.
  await p.goto(`${srv.base}/product?id=mug&utm_source=ig&secret=XYZ`, { waitUntil: 'load' });
  await p.waitForSelector('#pod-ga', { state: 'attached' });
  const cfg = await p.evaluate(() => window.dataLayer.filter((a) => a[0] === 'config').map((a) => a[2]));
  assert.deepStrictEqual(cfg, [{ page_location: `${srv.base}/product?utm_source=ig&id=mug`, page_referrer: '' }]);
  await p.goto(`${srv.base}/order?id=nope&k=SECRETKEY`, { waitUntil: 'load' });
  await settle(p);
  assert.strictEqual(await p.$('#pod-ga'), null, 'no Google on an order page');
  assert.ok(!ctx.google.some((u) => /SECRET|XYZ/.test(u)), 'no private word ever reached Google');
  assert.deepStrictEqual(p.errors, []);
  await ctx.close();
  // «لا، شكرًا»: no script now or later, no message again (English).
  ctx = await context({ lang: 'en', width: 1300 });
  p = await page(ctx, '/');
  await p.waitForSelector('#mk-consent');
  assert.strictEqual((await p.innerText('#mk-consent .mk-consent-text')).trim(), 'We use Google Analytics to understand how the site is used and make it better. OK?');
  await p.click('[data-mk-consent="no"]');
  await settle(p);
  assert.strictEqual(await p.$('#pod-ga'), null);
  await p.reload({ waitUntil: 'load' });
  await settle(p);
  assert.strictEqual(await p.$('#mk-consent'), null);
  assert.strictEqual(await p.$('#pod-ga'), null);
  assert.deepStrictEqual(ctx.google, [], 'nothing ever sent to Google');
  assert.deepStrictEqual(p.errors, []);
  await ctx.close();
  // The page policy lets Google's script in only while it is on.
  const csp = (await fetch(`${srv.base}/`)).headers.get('content-security-policy');
  assert.match(csp, /googletagmanager/);
  await asOwner('/api/admin/marketing/settings', 'PUT', { ga4: '' });
  assert.doesNotMatch((await fetch(`${srv.base}/`)).headers.get('content-security-policy'), /googletagmanager/);
});
