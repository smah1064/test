'use strict';

// «التسويق» stage 2: the «كلّمنا واتساب» button (Management's approved picture m8; confirmed 1 Dec 2026). It shows on
// the site's pages with the site's number (SHOP_WHATSAPP), not in the editor or the cart; it opens WhatsApp with the
// first line ready; a press is counted and an order after it says so («منهم طلبوا بعدها»); it sits above the consent
// message; Management turns it off in «الأدوات». Arabic and English, 390 and 360 px. MARKETING_SHOTS=<dir> saves shots.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { loadPlaywright } = require('./helpers');
const { startServer } = require('../marketing-server');
const { cairoDay } = require('../../src/analytics-store');

const SHOTS = process.env.MARKETING_SHOTS || '';
const UA = 'Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';
let srv;
let browser;
let token;
const before = process.env.SHOP_WHATSAPP;
const asOwner = async (url, method = 'GET', body) => {
  const r = await fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
  assert.ok(r.ok, `${method} ${url}: ${r.status}`);
  return r.json();
};

test.before(async () => {
  process.env.SHOP_WHATSAPP = '+20 100 123 4567';
  srv = await startServer();
  token = (await (await fetch(`${srv.base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"password":"secret"}' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (before === undefined) delete process.env.SHOP_WHATSAPP; else process.env.SHOP_WHATSAPP = before;
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function context(lang, width = 390) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, userAgent: UA, hasTouch: true, deviceScaleFactor: SHOTS ? 2 : 1 });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  // (WhatsApp itself is never opened from a test.)
  ctx.opened = [];
  await ctx.route(/wa\.me|whatsapp\.com/, (route) => { ctx.opened.push(route.request().url()); route.fulfill({ status: 200, contentType: 'text/html', body: '<p>WhatsApp</p>' }); });
  await ctx.route(/googletagmanager\.com|google-analytics\.com/, (route) => route.fulfill({ status: 200, body: '' }));
  return ctx;
}

test('the button: the site\'s number, the first line ready; counted when pressed; not in the editor or the cart', async () => {
  const ctx = await context('ar');
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/product?id=mug`, { waitUntil: 'load' });
  await page.waitForSelector('#mk-wa');
  assert.strictEqual((await page.innerText('#mk-wa')).trim(), 'كلّمنا واتساب');
  const href = await page.getAttribute('#mk-wa', 'href');
  const u = new URL(href);
  assert.strictEqual(`${u.origin}${u.pathname}`, 'https://wa.me/201001234567');
  assert.strictEqual(u.searchParams.get('text'), `أهلًا إبداع 👋 عندي سؤال عن:\n${srv.base}/product?id=mug`);
  assert.strictEqual(await page.getAttribute('#mk-wa', 'target'), '_blank');
  // On the side the page starts from (the right in Arabic), inside the screen, big enough to tap.
  const box = await page.$eval('#mk-wa .mk-wa-icon', (e) => { const r = e.getBoundingClientRect(); return { right: window.innerWidth - r.right, bottom: window.innerHeight - r.bottom, w: r.width }; });
  assert.ok(box.right >= 12 && box.right <= 20 && box.bottom >= 12 && box.w >= 44, JSON.stringify(box));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  const popup = page.waitForEvent('popup');
  await page.click('#mk-wa');
  await (await popup).close();
  await page.waitForTimeout(400);
  assert.ok(await page.evaluate(() => JSON.parse(localStorage.getItem('pod-wa')).at > 0), 'remembered in this browser');
  srv.marketing.analytics.flush();
  const d = await asOwner(`/api/admin/marketing?from=${cairoDay(Date.now())}&to=${cairoDay(Date.now())}`);
  assert.strictEqual(d.totals.waClicks, 1);
  // The order form's source says the button was pressed.
  assert.strictEqual(await page.evaluate(() => PODMarketing.source().wa), true);
  for (const p of ['/editor?product=mug', '/cart']) {
    await page.goto(`${srv.base}${p}`, { waitUntil: 'load' });
    await page.waitForTimeout(600);
    assert.strictEqual(await page.$('#mk-wa'), null, p);
  }
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('above the consent message while it shows (picture m8), in Arabic and English, at 360 px too', async () => {
  await asOwner('/api/admin/marketing/settings', 'PUT', { ga4: 'G-TEST12345' });
  for (const [lang, width] of [['ar', 390], ['en', 360]]) {
    const ctx = await context(lang, width);
    const page = await ctx.newPage();
    await page.goto(`${srv.base}/`, { waitUntil: 'load' });
    await page.waitForSelector('#mk-consent');
    await page.waitForSelector('#mk-wa');
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => ({ wa: document.querySelector('#mk-wa').getBoundingClientRect().bottom, bar: document.querySelector('#mk-consent').getBoundingClientRect().top, left: document.querySelector('#mk-wa').getBoundingClientRect().left, right: window.innerWidth - document.querySelector('#mk-wa').getBoundingClientRect().right }));
    assert.ok(r.wa <= r.bar, `${lang}: the button is above the message ${JSON.stringify(r)}`);
    if (lang === 'en') {
      assert.strictEqual((await page.innerText('#mk-wa')).trim(), 'Chat on WhatsApp');
      assert.ok(r.left >= 12 && r.left <= 20, 'the left in English');
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${lang} ${width}: nothing sideways`);
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `site-wa-consent-${lang}-${width}.png`) });
    await page.click('[data-mk-consent="no"]');
    await page.waitForFunction(() => !document.getElementById('mk-consent') && getComputedStyle(document.getElementById('mk-wa')).getPropertyValue('--mk-wa-lift').trim() === '0px');
    await ctx.close();
  }
  await asOwner('/api/admin/marketing/settings', 'PUT', { ga4: '' });
});

test('Management turns it off in «الأدوات»: gone from the site; an order after a press is «منهم طلبوا بعدها»', async () => {
  const s = await asOwner('/api/admin/marketing/settings', 'PUT', { wa: false });
  assert.deepStrictEqual([s.wa, s.waNumber], [false, true]);
  const ctx = await context('ar');
  const page = await ctx.newPage();
  await page.goto(`${srv.base}/`, { waitUntil: 'load' });
  await page.waitForTimeout(800);
  assert.strictEqual(await page.$('#mk-wa'), null);
  await ctx.close();
  await asOwner('/api/admin/marketing/settings', 'PUT', { wa: true });
  // A paid order whose source says the button was pressed.
  const now = new Date().toISOString();
  srv.store.mutate((db) => db.orders.push({ id: 'wa1', number: 'POD-77', createdAt: now, customer: { name: 'x', phone: '01011112222' }, items: [], subtotal: 0, shipping: 0, total: 100, payment: { status: 'paid', paidAt: now }, source: { channel: 'direct', wa: true } }));
  const d = await asOwner(`/api/admin/marketing?from=${cairoDay(Date.now())}&to=${cairoDay(Date.now())}`);
  assert.strictEqual(d.totals.waOrders, 1);
});
