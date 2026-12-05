'use strict';

// «التسويق» stage 5 in the browser (Management's approved picture m6): «المواسم» with the ten occasions (#183: the picture's five and Egypt's biggest printing seasons; days left,
// the date, when to start the ads, products, ready designs), Management changing one and adding one, «اعمل رابط حملة»
// opening the link maker ready for the occasion and «اعمل رسالة عروض» a new offer with its first words; the «التسويق»
// role without the edit buttons; Arabic and English, a computer and a phone, nothing sideways, no page error.
// MARKETING_SHOTS=<dir> saves screenshots.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { loadPlaywright, goTab } = require('./helpers');
const { startServer } = require('../marketing-server');
const O = require('../../src/marketing-occasions');
const { cairoDay } = require('../../src/analytics-store');

const SHOTS = process.env.MARKETING_SHOTS || '';
let srv;
let browser;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true }); };
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const ar = (n) => Number(n).toLocaleString('ar-EG', { useGrouping: false });

test.before(async () => {
  srv = await startServer({ requireApproval: false });
  const token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  const made = await (await post('/api/admin/staff', { name: 'Sara سارة', username: 'sara', roles: ['marketing'] }, { Authorization: `Bearer ${token}` })).json();
  await post('/api/admin/setup', { token: new URL(made.setupLink, srv.base).searchParams.get('setup'), password: 'sara-long-password' });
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
  page.on('dialog', (d) => d.accept());
  await page.goto(`${srv.base}/admin`);
  if (who === 'marketing') await page.fill('#username', 'sara');
  await page.fill('#password', who === 'marketing' ? 'sara-long-password' : 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'marketing');
  await page.waitForSelector('#tab-marketing .st-tiles');
  await page.click('[data-mk-sub="occasions"]');
  await page.waitForSelector('[data-mk-occ]');
  return { ctx, page };
}

test('«المواسم» for Management (Arabic, a computer): the ten occasions in date order; change one, add one, remove a new one', { timeout: 120000 }, async () => {
  const { ctx, page } = await open();
  const today = cairoDay(Date.now());
  const ids = await page.$$eval('[data-mk-occ]', (c) => c.map((x) => x.dataset.mkOcc));
  // (#183: the picture's five and Egypt's biggest printing seasons, ten in date order.)
  assert.strictEqual(ids.length, 10);
  const dates = await page.evaluate(() => [...document.querySelectorAll('[data-mk-occ]')].map((c) => c.dataset.mkOcc));
  const expected = O.DEFAULTS.map((o) => [o.id, O.nextOf(o, today)]).sort((a, b) => (a[1].passed === b[1].passed ? a[1].date.localeCompare(b[1].date) : a[1].passed ? 1 : -1)).map(([id]) => id);
  assert.deepStrictEqual(dates, expected);
  assert.match(await page.innerText('[data-mk-occ="eid-al-fitr"]'), /^عيد الفطر\s+بعد ~[٠-٩]+ يوم[\s\S]*حوالي ١٠ مارس ٢٠٢٧ \(حسب الرؤية\)[\s\S]*مج سيراميك، تيشيرت كلاسيك، كارت تهنئة، ظروف عيدية/);
  assert.match(await page.innerText('[data-mk-occ="back-to-school"]'), /^الرجوع للمدارس\s+بعد ~[٠-٩]+ يوم[\s\S]*حوالي ١٥ سبتمبر ٢٠٢٧(?! \()[\s\S]*ستيكرات أسماء للمدرسة/);
  assert.match(await page.innerText('[data-mk-occ="sham-el-nessim"]'), /^شم النسيم\s+بعد [٠-٩]+ يوم[\s\S]*?٣ مايو ٢٠٢٧/);
  const val = O.nextOf(O.DEFAULTS.find((o) => o.id === 'valentine'), today);
  const card = await page.innerText('[data-mk-occ="valentine"]');
  assert.match(card, new RegExp(`^عيد الحب\\s+بعد ${ar(val.days)} (يوم|أيام)`));
  assert.match(card, new RegExp(`١٤ فبراير ${ar(val.date.slice(0, 4))}`));
  assert.match(card, /إمتى نبدأ\s+(ابدأ الإعلان|الإعلان بدأ من): ٣١ يناير/);
  assert.match(card, /منتجات\s+مجين للكابلز، خدادية، مج سيراميك/);
  assert.match(card, /تصميمات جاهزة للموسم\s+[٠-٩]+ (تصميم|تصميمات)\s*\(حب\)/);
  assert.match(card, /اعمل رابط حملة\s*اعمل رسالة عروض/);
  if (O.nextOf(O.DEFAULTS.find((o) => o.id === 'ramadan'), today).passed === false) assert.match(await page.innerText('[data-mk-occ="ramadan"]'), /رمضان\s+بعد ~[٠-٩]+[\s\S]*حوالي ٨ فبراير ٢٠٢٧ \(حسب الرؤية\)/);
  assert.match(await page.innerText('[data-mk-occ="new-year"]'), /تصميمات جاهزة للموسم\s+—/);
  assert.match(await page.innerText('#tab-marketing .mk-note'), /اللي السنة اللي فاتت:/);
  assert.ok(await noSideways(page));
  await shot(page, 'ar-1366-occasions');
  // Change Valentine's: a product more, ads from 21 days before.
  await page.click('[data-mk-occedit="valentine"]');
  await page.waitForSelector('[data-mk-occform="valentine"]');
  await page.selectOption('[data-mk-occpick]', 'magicmug');
  await page.fill('#mk-o-lead', '21');
  await page.click('[data-mk-occform] button[type=submit]');
  await page.waitForSelector('[data-mk-occ="valentine"]');
  assert.match(await page.innerText('[data-mk-occ="valentine"]'), /: ٢٤ يناير[\s\S]*مج سيراميك، مج سحري/);
  // A new one: Back to school.
  await page.click('[data-mk-occnew]');
  await page.fill('#mk-o-ar', 'العودة للمدارس');
  await page.fill('#mk-o-en', 'Back to school');
  await page.fill('#mk-o-date', '2027-09-20');
  await page.selectOption('[data-mk-occpick]', 'namelabels');
  await page.selectOption('[data-mk-occpick]', 'lunchbag');
  if (SHOTS) await shot(page, 'ar-1366-occasion-new');
  await page.click('[data-mk-occform] button[type=submit]');
  await page.waitForFunction(() => document.querySelectorAll('[data-mk-occ]').length === 11);
  assert.match(await page.innerText('#tab-marketing .mk-occ'), /العودة للمدارس[\s\S]*ستيكرات أسماء للمدرسة، شنطة لانش بوكس/);
  assert.strictEqual(srv.store.db.mkOccasions.length, 11);
  // One of the new ones is edited and removed like the others.
  await page.click('[data-mk-occedit="graduation"]');
  await page.waitForSelector('[data-mk-occform="graduation"]');
  assert.deepStrictEqual(await page.$$eval('[data-mk-occform] [data-mk-of="moon"], [data-mk-occform] [data-mk-of="approx"], [data-mk-occform] [data-mk-of="yearly"]', (b) => b.map((x) => [x.dataset.mkOf, x.checked])), [['moon', false], ['approx', true], ['yearly', true]]);
  await page.click('[data-mk-occdel="graduation"]');
  await page.waitForFunction(() => !document.querySelector('[data-mk-occ="graduation"]') && document.querySelectorAll('[data-mk-occ]').length === 10);
  assert.ok(srv.store.db.mkOccasionsGone.includes('graduation'));
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('«اعمل رابط حملة» opens the link maker ready for the occasion; «اعمل رسالة عروض» a new offer with its first words', { timeout: 120000 }, async () => {
  const { ctx, page } = await open();
  await page.click('[data-mk-occlink="valentine"]');
  await page.waitForSelector('#mk-l-campaign');
  assert.strictEqual(await page.inputValue('#mk-l-target'), 'designs:love');
  assert.match(await page.inputValue('#mk-l-campaign'), /^valentines-day-20\d\d$/);
  assert.strictEqual(await page.getAttribute('[data-mk-sub="campaigns"]', 'aria-selected'), 'true');
  await page.click('[data-mk-sub="occasions"]');
  await page.waitForSelector('[data-mk-occ]');
  await page.click('[data-mk-occmsg="ramadan"]');
  await page.waitForSelector('[data-mk-otext]');
  assert.match(await page.inputValue('[data-mk-otext]'), /^رمضان قرّب 🎉 اعمل هديتك باسمك وبصورتك:\n127\.0\.0\.1:\d+\/designs\?cat=ramadan$/);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the «التسويق» role (English, a phone): sees the occasions and their buttons, no editing; nothing sideways', { timeout: 120000 }, async () => {
  const { ctx, page } = await open({ who: 'marketing', lang: 'en', width: 360 });
  assert.strictEqual(await page.$('[data-mk-occedit]'), null);
  assert.strictEqual(await page.$('[data-mk-occnew]'), null);
  assert.match(await page.innerText('[data-mk-occ="valentine"]'), /Valentine’s Day\s+in \d+ days[\s\S]*14 February/);
  assert.ok(await page.$('[data-mk-occlink="valentine"]'));
  assert.ok(await noSideways(page));
  await shot(page, 'en-360-occasions');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
