'use strict';

// «التسويق» stage 3 in the browser (Management's approved picture m5; decision 6): «الحملات والمؤثرين»: an influencer
// added with their coupon; a campaign link made for a product and an Instagram ad, its QR shown and downloaded, the link
// copied; a visitor who comes by the link lands on the product with the campaign's words and is counted under it; the
// campaigns table; the «التسويق» role makes links; Arabic and English, a computer and a phone, nothing sideways.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { loadPlaywright, goTab } = require('./helpers');
const { startServer } = require('../marketing-server');

const SHOTS = process.env.MARKETING_SHOTS || '';
const UA = 'Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';
let srv;
let browser;
let token;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });

test.before(async () => {
  srv = await startServer({ requireApproval: false });
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  await post('/api/admin/coupons', { code: 'SARA10', type: 'percent', value: 10 }, { Authorization: `Bearer ${token}` });
  const made = await (await post('/api/admin/staff', { name: 'Mona منى', username: 'mona', roles: ['marketing'] }, { Authorization: `Bearer ${token}` })).json();
  await post('/api/admin/setup', { token: new URL(made.setupLink, srv.base).searchParams.get('setup'), password: 'mona-long-password' });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open({ who = 'owner', width = 1366, lang = 'ar' } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { hasTouch: true } : {}), permissions: ['clipboard-read', 'clipboard-write'] });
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
  await page.click('[data-mk-sub="campaigns"]');
  await page.waitForSelector('[data-mk-box="maker"]');
  return { ctx, page };
}
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true }); };
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

test('Management adds an influencer and makes a campaign link with its QR; a visitor by it is counted under it', async () => {
  const { ctx, page } = await open();
  assert.deepStrictEqual(await page.$$eval('#tab-marketing .mk-tabs button', (b) => b.map((x) => x.innerText.trim())), ['نظرة عامة', 'الزوار والمصادر', 'السلات والعملاء', 'الرسائل', 'الحملات والمؤثرين', 'المواسم', 'الأدوات']);
  // An influencer, with her coupon.
  await page.click('[data-mk-pnew]');
  await page.fill('#mk-p-name', 'سارة');
  await page.fill('#mk-p-handle', '@sara.style');
  await page.selectOption('#mk-p-coupon', { label: 'SARA10' });
  await page.click('[data-mk-pform] button[type=submit]');
  await page.waitForSelector('[data-mk-partner="sarastyle"]');
  assert.match(await page.innerText('[data-mk-partner="sarastyle"]'), /سارة\s*@sara\.style[\s\S]*\/go\/sarastyle[\s\S]*SARA10/);
  // A link: a product, an Instagram ad, a campaign name.
  await page.selectOption('#mk-l-target', { label: 'منتج: مج سيراميك' });
  await page.click('[data-mk-place="ig-ad"]');
  assert.strictEqual(await page.getAttribute('[data-mk-place="ig-ad"]', 'aria-pressed'), 'true');
  await page.fill('#mk-l-campaign', 'valentine mugs');
  await page.click('[data-mk-lform] button[type=submit]');
  await page.waitForSelector('[data-mk-made="valentine-mugs"]');
  assert.match(await page.innerText('[data-mk-made]'), /\/go\/valentine-mugs/);
  assert.strictEqual(await page.$eval('[data-mk-made] img.mk-qr', (i) => i.complete && i.naturalWidth > 0), true, 'the QR is drawn');
  await page.click('[data-mk-copy]');
  assert.strictEqual(await page.evaluate(() => navigator.clipboard.readText()), `${srv.base}/go/valentine-mugs`);
  const dl = page.waitForEvent('download');
  await page.click('[data-mk-made] [data-download]');
  assert.strictEqual((await dl).suggestedFilename(), 'qr-valentine-mugs.png');
  // An influencer's link: chosen under «مؤثر».
  await page.click('[data-mk-place="influencer"]');
  await page.selectOption('#mk-l-partner', { label: 'سارة' });
  await page.fill('#mk-l-campaign', 'sara december');
  await page.click('[data-mk-lform] button[type=submit]');
  await page.waitForSelector('[data-mk-made="sara-december"]');
  await shot(page, 'ar-1366-campaigns');
  // A visitor comes by the link: the product, with the campaign's words; counted under the campaign.
  const v = await browser.newContext({ viewport: { width: 390, height: 800 }, userAgent: UA });
  const vp = await v.newPage();
  await vp.goto(`${srv.base}/go/valentine-mugs`, { waitUntil: 'load' });
  assert.match(vp.url(), /\/product\?id=mug&utm_source=instagram&utm_medium=cpc&utm_campaign=valentine\+mugs/);
  await vp.waitForTimeout(500);
  assert.deepStrictEqual(await vp.evaluate(() => { const s = JSON.parse(localStorage.getItem('pod-src')); return [s.ch, s.camp, s.paid]; }), ['instagram', 'valentine mugs', true]);
  await v.close();
  srv.marketing.analytics.flush();
  await page.click('[data-mk-period="today"]');
  await page.waitForFunction(() => /valentine mugs/.test((document.querySelector('[data-mk-part="campaigns"]') || {}).innerText || ''));
  assert.match(await page.innerText('[data-mk-part="campaigns"]'), /valentine mugs\s*إعلان إنستجرام\s*١/);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the «التسويق» role makes links; English and a phone: nothing sideways, rows instead of tables', async () => {
  const { ctx, page } = await open({ who: 'marketing' });
  await page.click('[data-mk-place="flyer"]');
  await page.fill('#mk-l-campaign', 'expo flyer');
  await page.click('[data-mk-lform] button[type=submit]');
  await page.waitForSelector('[data-mk-made="expo-flyer"]');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
  for (const [lang, width] of [['en', 1366], ['ar', 390], ['en', 360]]) {
    const o = await open({ lang, width });
    if (lang === 'en') assert.match(await o.page.innerText('[data-mk-box="maker"] h3'), /Make a campaign link/);
    if (width < 600) assert.strictEqual(await o.page.$('[data-mk-box="partners"] table'), null);
    assert.ok(await noSideways(o.page), `${lang} ${width}`);
    await shot(o.page, `${lang}-${width}-campaigns`);
    assert.deepStrictEqual(o.page.errors, []);
    await o.ctx.close();
  }
});

test('ad spend typed once in «الحسابات» («إعلانات» with its channel and influencer) shows in «الحملات والمؤثرين» for Management only', async () => {
  const { ctx, page } = await open();
  await goTab(page, 'accounts');
  await page.click('#acc-parts [data-acc-view="expenses"]');
  await page.waitForSelector('#acc-exp-form');
  if (!(await page.isVisible('#exp-cat'))) await page.click('#exp-new, [data-acc-expnew]').catch(() => {});
  await page.selectOption('#exp-cat', 'rent');
  assert.strictEqual(await page.isVisible('#exp-ad'), false, 'only for «إعلانات»');
  await page.selectOption('#exp-cat', 'marketing');
  await page.waitForSelector('#exp-ad:not([hidden])');
  assert.deepStrictEqual(await page.$$eval('#exp-ad-ch .mk-exp-chip span', (s) => s.map((x) => x.innerText.trim())), ['إنستجرام', 'فيسبوك', 'تيك توك', 'جوجل', 'مؤثر', 'مطبوعات', 'تاني']);
  await page.click('#exp-ad-ch .mk-exp-chip:has(input[value="influencer"]) span');
  await page.fill('#exp-ad-camp', 'sarastyle');
  await page.fill('#exp-desc', 'سارة: ستوري ديسمبر');
  await page.fill('#exp-amount', '٧٠٠');
  await shot(page, 'ar-1366-expense-form');
  await page.click('#exp-submit');
  await page.waitForFunction(() => /سارة: ستوري ديسمبر/.test(document.getElementById('acc-exp-list').textContent));
  const e = (srv.store.db.expenses || []).find((x) => x.description === 'سارة: ستوري ديسمبر');
  assert.deepStrictEqual([e.category, e.amount, e.channel, e.campaign], ['marketing', 700, 'influencer', 'sarastyle']);
  // Back to Marketing: the spend, and what Sara was paid.
  await goTab(page, 'marketing');
  await page.click('[data-mk-sub="campaigns"]');
  await page.waitForSelector('[data-mk-tile="spend"]');
  assert.match(await page.innerText('[data-mk-tile="spend"]'), /٧٠٠[\s\S]*مصروف الإعلانات والمؤثرين/);
  assert.match(await page.innerText('[data-mk-part="spend"]'), /مؤثر\s*‏?٧٠٠/);
  assert.match(await page.innerText('[data-mk-partner="sarastyle"]'), /٧٠٠/);
  assert.match(await page.innerText('[data-mk-box="expense"]'), /مصروف الإعلانات بيتسجّل في «الفلوس»/);
  await shot(page, 'ar-1366-campaigns-spend');
  await page.click('[data-mk-sub="overview"]');
  await page.waitForSelector('[data-mk-tile="cac"]');
  assert.match(await page.innerText('[data-mk-tile="roas"]'), /العائد على الإعلانات/);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
  // The «التسويق» role: no spend anywhere.
  const r = await open({ who: 'marketing' });
  assert.strictEqual(await r.page.$('[data-mk-tile="spend"]'), null);
  assert.strictEqual(await r.page.$('[data-mk-box="expense"]'), null);
  await r.page.click('[data-mk-sub="overview"]');
  await r.page.waitForSelector('[data-mk-tile="visits"]');
  assert.strictEqual(await r.page.$('[data-mk-tile="cac"]'), null);
  await r.ctx.close();
});

test('coupon results on «الكوبونات»\'s rows (once admin.js shows them: the stage 3 [MERGE] list)', async (t) => {
  const adminJs = await (await fetch(`${srv.base}/js/admin.js`)).text();
  if (!/AdminMarketing\.couponLine/.test(adminJs)) { t.skip('admin.js not wired yet'); return; }
  const now = new Date().toISOString();
  srv.store.mutate((db) => db.orders.push({ id: 'cp1', number: 'POD-cp1', createdAt: now, customer: { name: 'z', phone: '01077770000' }, items: [], subtotal: 300, discount: 30, shipping: 0, total: 270, payment: { status: 'paid', paidAt: now }, coupon: { code: 'SARA10' } }));
  const { ctx, page } = await open();
  await goTab(page, 'coupons');
  await page.waitForSelector('[data-mk-cp="SARA10"]');
  assert.strictEqual((await page.innerText('[data-mk-cp="SARA10"]')).replace(/[\u200e\u200f\u061c\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim(), 'اتستخدم مرة في طلب مدفوع، مبيعاتها ٢٧٠ ج.م.، خصم ٣٠ ج.م.');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
