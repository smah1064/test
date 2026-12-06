'use strict';

// «التسويق» stage 4 in the browser (Management's approved pictures m4, m9, m3's «الرسائل» column, m7's licence card):
// the unticked «ابعتولي عروض وأخبار» box at checkout (a real order) and on the sign-up form, the account page's switch;
// «الرسائل» for Management (a test to myself, an offer by email and WhatsApp, the WhatsApp list, a «وقف» marked, the
// consent record), the carts' «الرسائل» column, the licence in «الأدوات»; the «التسويق» role without the settings;
// Arabic and English, a computer and a phone, nothing sideways, no page error. MARKETING_SHOTS=<dir> saves screenshots.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, goTab } = require('./helpers');
const { startServer } = require('../marketing-server');

const SHOTS = process.env.MARKETING_SHOTS || '';
const UA = 'Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';
const ENV = { BREVO_API_KEY: 'test-key', MAIL_FROM: 'shop@example.test', BREVO_API_URL: 'http://brevo.invalid/v3/smtp/email', SITE_URL: 'https://ebda3.me', ADMIN_EMAIL: 'boss@example.test' };
const H = 3600e3;
const iso = (t) => new Date(t).toISOString();
let srv;
let browser;
let token;
let mails = [];
const realFetch = global.fetch;
const post = (url, body, headers = {}) => realFetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const consent = () => srv.store.db.mkConsent || [];
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true }); };
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

async function mugEntry() {
  const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const name of r.files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(1200, 1200) : await png(60, 72);
    await realFetch(`${srv.base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
  }
  const d = await (await realFetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } })).json();
  return { designId: d.id, productId: d.productId, productName: d.productName, colorName: d.color.name, sizeLabel: d.size.label, sides: d.sides.map((s) => s.name), price: d.price, previewUrl: d.previewUrl, addedAt: new Date().toISOString() };
}
async function sitePage({ lang = 'ar', width = 390, url = '/' } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 800 }, userAgent: UA, hasTouch: true });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const p = await ctx.newPage();
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(String(e)));
  await p.goto(srv.base + url, { waitUntil: 'load' });
  return { ctx, p };
}
async function admin({ who = 'owner', width = 1366, lang = 'ar', sub = 'messages' } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  // (WhatsApp never opens for real from a test: its address is answered here.)
  await ctx.route(/^https:\/\/(wa\.me|api\.whatsapp\.com)\//, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<p>WhatsApp</p>' }));
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('dialog', (d) => d.accept());
  await page.goto(`${srv.base}/admin`);
  if (who === 'marketing') await page.fill('#username', 'sara');
  await page.fill('#password', who === 'marketing' ? 'sara-long-password' : 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'marketing');
  await page.waitForSelector('#tab-marketing .st-tiles');
  await page.click(`[data-mk-sub="${sub}"]`);
  await page.waitForSelector(sub === 'messages' ? '[data-mk-box="offer"]' : sub === 'tools' ? '[data-mk-tool="licence"]' : '[data-mk-box="abandoned"]');
  return { ctx, page };
}

test.before(async () => {
  for (const [k, v] of Object.entries(ENV)) process.env[k] = v;
  global.fetch = (url, init) => {
    if (String(url).startsWith('http://brevo.invalid/')) {
      const b = JSON.parse(init.body);
      mails.push({ to: b.to[0].email, subject: b.subject, html: b.htmlContent, text: b.textContent });
      return Promise.resolve(new Response('{}', { status: 201 }));
    }
    return realFetch(url, init);
  };
  srv = await startServer({ requireApproval: false, limits: Object.fromEntries(['designs', 'designsAll', 'orders', 'shares', 'artwork', 'draftSave', 'accountSignup', 'accountLogin', 'accountLoginId'].map((k) => [k, [{ max: 1e6, ms: 1000 }]])) });
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  const made = await (await post('/api/admin/staff', { name: 'Sara سارة', username: 'sara', roles: ['marketing'] }, { Authorization: `Bearer ${token}` })).json();
  await post('/api/admin/setup', { token: new URL(made.setupLink, srv.base).searchParams.get('setup'), password: 'sara-long-password' });
});
test.after(async () => {
  global.fetch = realFetch;
  for (const k of Object.keys(ENV)) delete process.env[k];
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('checkout (picture m9): the box after the delivery notes, unticked; ticked, the order keeps the choice', { timeout: 180000 }, async () => {
  const { ctx, p } = await sitePage({ lang: 'ar', width: 390 });
  await p.evaluate((it) => POD.setCart([it]), await mugEntry());
  await p.goto(`${srv.base}/cart`);
  await p.waitForFunction(() => document.querySelectorAll('[data-proof-for] .proof-line').length === 1, null, { timeout: 60000 });
  const box = p.locator('[data-mk-offers="checkout"]');
  assert.match(await box.innerText(), /ابعتولي عروض وأخبار على واتساب والإيميل\s*اختياري\. تقدر توقفها في أي وقت بكلمة «وقف»\./);
  assert.strictEqual(await box.locator('input').isChecked(), false, 'unticked');
  // (Right after the delivery notes, as in the picture.)
  assert.ok(await p.evaluate(() => document.getElementById('notes').closest('.field').nextElementSibling.matches('[data-mk-offers="checkout"]')));
  await p.fill('#name', 'منى علي');
  await p.fill('#phone', '01023456789');
  await p.fill('#email', 'mona@example.test');
  await p.selectOption('#governorate', 'cairo');
  await p.fill('#city', 'مدينة نصر');
  await p.fill('#address', '١٢ شارع عباس العقاد');
  await box.locator('label').click();
  assert.strictEqual(await box.locator('input').isChecked(), true);
  assert.ok(await noSideways(p));
  if (SHOTS) await box.scrollIntoViewIfNeeded();
  await shot(p, 'site-checkout-box-ar-390');
  let sent = null;
  p.on('request', (r) => { if (/\/api\/orders$/.test(r.url()) && r.method() === 'POST') sent = JSON.parse(r.postData()); });
  await p.check('#proof-ok-box');
  await p.click('#place-order');
  await p.waitForURL(/\/order\?/, { timeout: 60000 });
  assert.deepStrictEqual([sent.offers, sent.offersLang], [true, 'ar']);
  const order = srv.store.listOrders().find((o) => o.customer.phone === '01023456789');
  const row = consent().find((r) => r.orderId === order.id);
  assert.deepStrictEqual([row.on, row.where, row.lang, row.email], [true, 'checkout', 'ar', 'mona@example.test']);
  assert.deepStrictEqual(p.errors, []);
  await ctx.close();
});

test('sign-up with the box (English, 360 px), then the account page\'s switch turns it off and on', { timeout: 120000 }, async () => {
  const { ctx, p } = await sitePage({ lang: 'en', width: 360, url: '/account?mode=signup' });
  await p.waitForSelector('#f-up:not([hidden])');
  const box = p.locator('[data-mk-offers="signup"]');
  assert.match(await box.innerText(), /Send me offers and news on WhatsApp and email\s*Optional\./);
  await p.fill('#up-name', 'Karim Hassan');
  await p.fill('#up-phone', '01155554433');
  await p.fill('#up-email', 'karim@example.test');
  await p.fill('#up-pass', 'karim-long-password-1');
  await box.locator('label').click();
  assert.ok(await noSideways(p));
  await shot(p, 'site-signup-box-en-360');
  await p.click('#f-up button[type=submit]');
  await p.waitForSelector('#acct-in:not([hidden])');
  const id = srv.store.db.customers.find((c) => c.phone === '01155554433').id;
  assert.deepStrictEqual(consent().filter((r) => r.customerId === id).map((r) => [r.on, r.where, r.lang]), [[true, 'signup', 'en']]);
  await p.click('[data-acct-view="profile"]');
  const sw = p.locator('[data-mk-consent-switch]');
  await sw.locator('input:checked').waitFor();
  await sw.locator('label').click();
  await p.waitForFunction(() => /no more offers/.test(document.querySelector('[data-mk-consent-switch] .mk-offers-msg').textContent));
  assert.strictEqual(consent().filter((r) => r.customerId === id).pop().where, 'account');
  assert.strictEqual(consent().filter((r) => r.customerId === id).pop().on, false);
  await sw.locator('label').click();
  await p.waitForFunction(() => /we’ll send you/.test(document.querySelector('[data-mk-consent-switch] .mk-offers-msg').textContent));
  assert.ok(await noSideways(p));
  await shot(p, 'site-account-switch-en-360');
  assert.deepStrictEqual(p.errors, []);
  await ctx.close();
});

test('«الرسائل» for Management (Arabic, a computer): no licence, then a test, an offer, the WhatsApp list, a «وقف»', { timeout: 120000 }, async () => {
  srv.store.mutate((db) => { (db.mkConsent ||= []).push({ id: 'x1', at: iso(Date.now() - 50 * H), on: true, where: 'checkout', lang: 'ar', phone: '01011112222', name: 'هالة عادل' }); });
  let { ctx, page } = await admin();
  assert.match(await page.innerText('[data-mk-nolicence]'), /رقم الترخيص لسه متكتبش/);
  assert.ok(await page.$eval('[data-mk-oform] button[type=submit]', (b) => b.disabled), 'nothing is sent without the licence');
  await ctx.close();
  // Management types it in «الأدوات» (picture m7).
  ({ ctx, page } = await admin({ sub: 'tools' }));
  assert.match(await page.innerText('[data-mk-tool="licence"]'), /ترخيص التسويق المباشر\s*مقفول/);
  await page.fill('#mk-lic', 'PDPC-2026-0042');
  await page.click('[data-mk-lic] button[type=submit]');
  await page.waitForFunction(() => /شغّال/.test(document.querySelector('[data-mk-tool="licence"] h3').textContent));
  await page.click('[data-mk-sub="messages"]');
  await page.waitForSelector('[data-mk-box="offer"]');
  assert.strictEqual(await page.$('[data-mk-nolicence]'), null);
  // The tiles (picture m4): three agreed (Mona at checkout, Karim at sign-up, Hala), of three known customers; Mona's order waits for her transfer: not «bought» yet.
  assert.match(await page.innerText('[data-mk-tile="agreed"]'), /^٣\s*عميل موافق على الرسائل\s*من ٣ عميل/);
  assert.deepStrictEqual(await page.$$eval('[data-mk-aud]', (b) => b.map((x) => x.innerText.trim())), ['كل الموافقين (٣)', 'اشتروا قبل كده (٠)', 'ماطلبوش من ٩٠ يوم (٣)', 'محافظة…']);
  assert.match(await page.innerText('[data-mk-box="offer"]'), /بيتضاف لوحده تحت كل رسالة: «إبداع · لو مش عايز رسايل تانية ابعت «وقف» أو اضغط هنا\.»/);
  // A governorate: Cairo (Mona's order).
  await page.click('[data-mk-aud="gov"]');
  await page.selectOption('[data-mk-gov]', 'cairo');
  await page.waitForFunction(() => /ابعت لعميل واحد/.test(document.querySelector('[data-mk-oform] button[type=submit]').textContent));
  await page.click('[data-mk-aud="all"]');
  await page.fill('[data-mk-otext]', 'عيد الحب قرّب ❤️ ماج باسمكم الاتنين بخصم ١٥٪ بالكوبون LOVE15 لحد ١٤ فبراير.\nصمّمه هنا: ebda3.me/go/love-mugs');
  await page.waitForFunction(() => !document.querySelector('[data-mk-oform] button[type=submit]').disabled);
  assert.strictEqual((await page.innerText('[data-mk-oform] button[type=submit]')).trim(), 'ابعت لـ ٣ عملاء');
  // A test to myself: Management's email.
  mails = [];
  const popup = ctx.waitForEvent('page');
  await page.click('[data-mk-otest]');
  const wa = await popup;
  assert.match(decodeURIComponent(wa.url()), /^https:\/\/wa\.me\/\?text=عيد الحب/);
  await wa.close();
  await page.waitForFunction(() => document.body.innerText.includes('التجربة اتبعتت'));
  assert.deepStrictEqual(mails.map((m) => m.to), ['boss@example.test']);
  // The offer: by email (sent one at a time) and a WhatsApp list.
  await page.click('[data-mk-oform] button[type=submit]');
  await page.waitForSelector('.mk-walist');
  for (let i = 0; i < 30 && mails.length < 3; i++) { await srv.marketing.messages.pump(); await page.waitForTimeout(30); }
  assert.deepStrictEqual(mails.slice(1).map((m) => m.to).sort(), ['karim@example.test', 'mona@example.test'], 'Hala gave no email: WhatsApp only');
  const lines = await page.$$eval('[data-mk-waline]', (r) => r.map((x) => x.innerText.replace(/\s+/g, ' ').trim()));
  assert.strictEqual(lines.length, 3);
  assert.ok(lines.some((l) => /هالة عادل 01011112222 واتساب ردّ بـ«وقف»/.test(l)), lines.join(' | '));
  const href = await page.getAttribute('[data-mk-waline="p:01011112222"] [data-mk-owa]', 'href');
  assert.match(decodeURIComponent(href), /^https:\/\/wa\.me\/201011112222\?text=عيد الحب[\s\S]*اضغط هنا: https:\/\/ebda3\.me\/stop\?t=/);
  const opened = ctx.waitForEvent('page');
  await page.click('[data-mk-waline="p:01011112222"] [data-mk-owa]');
  await (await opened).close();
  await page.waitForFunction(() => /✓/.test(document.querySelector('[data-mk-waline="p:01011112222"] [data-mk-owa]').textContent));
  // Hala answers «وقف» on WhatsApp: the team marks it.
  await page.click('[data-mk-waline="p:01011112222"] [data-mk-stop]');
  await page.waitForFunction(() => /وقف/.test(document.querySelector('[data-mk-waline="p:01011112222"]').innerText) && !document.querySelector('[data-mk-waline="p:01011112222"] [data-mk-owa]'));
  const log = await page.innerText('[data-mk-box="consentLog"]');
  assert.match(log, /هالة عادل\s*وقف\s*[^\n]*\s*ردّ «وقف» على واتساب/);
  assert.match(log, /منى علي\s*موافق\s*[^\n]*\s*صفحة الدفع/);
  assert.match(log, /Karim Hassan\s*موافق\s*[^\n]*\s*صفحة الحساب/);
  // (Arabic dates and times, with «،» and no «·» next to a number.)
  assert.doesNotMatch(await page.innerText('#tab-marketing'), /[0-9٠-٩]\s*·|·\s*[0-9٠-٩]/);
  assert.match(await page.innerText('[data-mk-tile="sent"]'), /^٣\s*رسالة اتبعتت الشهر ده\s*إيميل ٢، واتساب ١/);
  // The search in the consent record.
  await page.fill('[data-mk-msearch] input', '01023456789');
  await page.click('[data-mk-msearch] button');
  await page.waitForFunction(() => document.querySelectorAll('[data-mk-consent]').length === 1);
  await page.fill('[data-mk-msearch] input', '');
  await page.click('[data-mk-msearch] button');
  await page.waitForFunction(() => document.querySelectorAll('[data-mk-consent]').length === 3);
  assert.ok(await noSideways(page));
  await shot(page, 'ar-1366-messages');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the carts\' «الرسائل» column (m3): the reminder sent, the team\'s WhatsApp button; not for one who didn\'t agree', { timeout: 120000 }, async () => {
  const now = Date.now();
  srv.store.mutate((db) => {
    db.customers.push({ id: 'cust-tamer', name: 'تامر', phone: '01277779999', email: 'tamer@example.test', createdAt: iso(now) });
    const mona = db.customers.find((c) => c.phone === '01155554433');
    db.designs.c1 = { id: 'c1', cartKey: 'KC', createdAt: iso(now - 30 * H), price: 260, productId: 'mug', productName: { en: 'White mug', ar: 'ماج أبيض' }, status: 'ready' };
    db.designs.c2 = { id: 'c2', cartKey: 'KT', createdAt: iso(now - 28 * H), price: 450, productId: 'hoodie', productName: { en: 'Hoodie', ar: 'هودي' }, status: 'ready' };
    fs.mkdirSync(path.join(srv.dataDir, 'accounts', mona.id), { recursive: true });
    fs.writeFileSync(path.join(srv.dataDir, 'accounts', mona.id, 'cart.json'), JSON.stringify({ items: [{ designId: 'c1', addedAt: iso(now - 30 * H) }] }));
  });
  fs.mkdirSync(path.join(srv.dataDir, 'accounts', 'cust-tamer'), { recursive: true });
  fs.writeFileSync(path.join(srv.dataDir, 'accounts', 'cust-tamer', 'cart.json'), JSON.stringify({ items: [{ designId: 'c2', addedAt: iso(now - 28 * H) }] }));
  mails = [];
  assert.strictEqual(await srv.marketing.messages.remindCarts(), 1);
  assert.deepStrictEqual(mails.map((m) => [m.to, m.subject]), [['karim@example.test', 'Your design is still in your cart']], 'in Karim\'s language');
  for (const [lang, width] of [['ar', 1366], ['en', 360]]) {
    const { ctx, page } = await admin({ sub: 'carts', lang, width });
    await page.click('[data-mk-period="quarter"]');
    await page.waitForFunction(() => document.querySelectorAll('[data-mk-cart="account"]').length === 2);
    // (Read once both rows are on screen: the tab's 15-second refresh can catch them mid-way, read as one run of text.)
    const rows = await (await page.waitForFunction(() => { const r = [...document.querySelectorAll('[data-mk-cart="account"]')]; return r.length === 2 && r.every((x) => x.isConnected && x.getClientRects().length && /\s(موافق|agreed)\s/i.test(` ${x.innerText.replace(/\s+/g, ' ')} `)) ? r.map((x) => x.innerText.replace(/\s+/g, ' ').trim()) : null; })).jsonValue();
    const karim = rows.find((r) => /Karim/.test(r));
    const tamer = rows.find((r) => /تامر/.test(r));
    if (lang === 'ar') {
      assert.match(karim, /موافق ✓ اتبعتله إيميل تذكير واتساب/);
      assert.match(tamer, /مش موافق مينفعش نبعتله \(ماوافقش\)/);
      assert.match(await page.innerText('[data-mk-tile="afterReminder"]'), /رجعوا واشتروا بعد التذكير/);
    } else {
      assert.match(karim, /Agreed ✓ Reminder email sent WhatsApp/);
      assert.match(tamer, /Not agreed Can’t be messaged/);
    }
    assert.ok(await noSideways(page));
    await shot(page, `${lang}-${width}-carts-stage4`);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});

test('the «التسويق» role (English, a phone): sends offers, sees the switches but can\'t change them; nothing sideways', { timeout: 120000 }, async () => {
  const { ctx, page } = await admin({ who: 'marketing', lang: 'en', width: 360 });
  assert.match(await page.innerText('[data-mk-box="reminder"]'), /Cart reminder[\s\S]*Only Management can change it/);
  assert.ok(await page.$$eval('[data-mk-set]', (b) => b.length === 2 && b.every((x) => x.disabled)));
  assert.match(await page.innerText('[data-mk-tile="agreed"]'), /^2\s*customers agreed to messages/);
  assert.ok(await noSideways(page));
  await shot(page, 'en-360-messages');
  await page.click('[data-mk-sub="tools"]');
  await page.waitForSelector('[data-mk-tool="licence"]');
  assert.strictEqual(await page.$('#mk-lic'), null, 'the licence: Management\'s');
  assert.match(await page.innerText('[data-mk-tool="licence"]'), /PDPC-2026-0042/);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
