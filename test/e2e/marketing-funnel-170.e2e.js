'use strict';

// #170 (UI/UX review, 2 Dec; approved by the owner): «طريق الشراء» as a path, with a real visitor in the browser:
// home → a ready design → cart → order, never a product page. Every bar from «زاروا الموقع» to «عملوا طلب» is 1 and
// there is no «وقفوا هنا» on «فتحوا منتج»; the unpaid order inside its hold is «مستنيين الدفع: ١», not «١٠٠٪ وقفوا
// هنا»; an order whose visitor the counter didn't see is the line under the box; once the order cancels itself for not
// paying, the drop appears. Arabic and English, 1366 and 360 px.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, goTab } = require('./helpers');
const { startServer } = require('../marketing-server');

const path = require('path');
const SHOTS = process.env.MARKETING_SHOTS || '';
const UA = 'Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';
let srv;
let browser;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });

test.before(async () => {
  // (The private preview counts nobody: the counter is on, as after the opening.)
  srv = await startServer({ requireApproval: false });
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function dashboard({ width, lang }) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'marketing');
  await page.waitForSelector('[data-mk-box="funnel"]');
  return { ctx, page };
}
const rows = (page) => page.$$eval('[data-mk-step]', (r) => r.map((x) => [x.dataset.mkStep, x.querySelector('b').textContent.trim(), x.querySelector('small').textContent.trim()]));
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

test('a real visitor without a product page: every step 1, «مستنيين الدفع» within the hold; other orders under the box', { timeout: 240000 }, async () => {
  // The visitor: home → a ready design → «add» → cart → order (paying by transfer: waiting for the money).
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, userAgent: UA, hasTouch: true });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  const p = await ctx.newPage();
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(String(e)));
  await p.goto(`${srv.base}/`, { waitUntil: 'load' });
  await p.waitForTimeout(400);
  await p.goto(`${srv.base}/design?id=mesh-fady&product=mug&color=white`, { waitUntil: 'load' });
  await p.waitForFunction(() => document.getElementById('dp-img').src.startsWith('blob:') && document.getElementById('dp-spin').hidden, null, { timeout: 60000 });
  await p.click('#dp-add');
  await p.waitForURL(/\/cart/, { timeout: 60000 });
  await p.waitForSelector('[data-proof-for].ok', { timeout: 60000 });
  await p.fill('#name', 'منى علي');
  await p.fill('#phone', '01023456789');
  await p.selectOption('#governorate', 'cairo');
  await p.fill('#city', 'مدينة نصر');
  await p.fill('#address', '١٢ شارع عباس العقاد');
  await p.click('#place-order');
  await p.waitForURL(/\/order\?/, { timeout: 60000 });
  await p.waitForTimeout(400);
  assert.deepStrictEqual(p.errors, []);
  await ctx.close();
  // Another order, from a design saved somewhere the counter never saw (here: by the test itself).
  const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const f of r.files) await fetch(`${srv.base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await png(1200, 1200) : await png(60, 72) });
  await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const proof = (await (await fetch(`${srv.base}/api/designs/${r.id}/proof`)).json()).proofHash;
  const o2 = await post('/api/orders', { customer: { name: 'Karim', phone: '01155554433', governorate: 'giza', city: 'Dokki', address: '5 Nile St' }, designIds: [r.id], expectedTotal: q.total, payWith: 'transfer', approvals: { [r.id]: { proofHash: proof } } });
  assert.strictEqual(o2.status, 201, await o2.clone().text());
  srv.marketing.analytics.flush();

  // Management: Arabic, a computer, then a phone; English on both.
  for (const [lang, width] of [['ar', 1366], ['ar', 360], ['en', 1366], ['en', 360]]) {
    const { ctx: c, page } = await dashboard({ width, lang });
    const got = await rows(page);
    if (lang === 'ar') {
      assert.deepStrictEqual(got.map(([s, n]) => [s, n]), [['visited', '١'], ['product', '١'], ['editor', '١'], ['cart', '١'], ['checkout', '١'], ['ordered', '١'], ['paid', '٠']]);
      assert.deepStrictEqual(got.map(([, , s]) => s), ['', '', '', '', '', '', 'مستنيين الدفع: ١'], 'no «وقفوا هنا» anywhere: nobody stopped');
      assert.strictEqual(await page.innerText('[data-mk-unseen]'), '+ طلب واحد من زوار ماتعدّوش (من جهاز تاني أو متصفح بيمنع العداد)');
    } else {
      assert.deepStrictEqual(got.map(([, n]) => n), ['1', '1', '1', '1', '1', '1', '0']);
      assert.strictEqual(got[6][2], 'waiting to pay: 1');
      assert.strictEqual(await page.innerText('[data-mk-unseen]'), '+ 1 order from visitors not counted (another device, or a browser that blocks the counter)');
    }
    assert.ok(await noSideways(page), `${lang} ${width}: nothing sideways`);
    if (SHOTS) { await page.locator('[data-mk-box="funnel"]').scrollIntoViewIfNeeded(); await page.locator('[data-mk-box="funnel"]').screenshot({ path: path.join(SHOTS, `funnel-${lang}-${width}.png`) }); }
    assert.deepStrictEqual(page.errors, []);
    await c.close();
  }

  // The visitor's order cancels itself for not paying: now they stopped at «دفعوا».
  srv.store.mutate((db) => { const o = db.orders.find((x) => x.customer.phone === '01023456789'); o.cancelled = { at: new Date().toISOString(), auto: true, reason: 'unpaid' }; });
  const { ctx: c2, page } = await dashboard({ width: 1366, lang: 'ar' });
  const after = await rows(page);
  assert.deepStrictEqual(after[6], ['paid', '٠', '↓ ١٠٠٪ وقفوا هنا']);
  if (SHOTS) await page.locator('[data-mk-box="funnel"]').screenshot({ path: path.join(SHOTS, 'funnel-ar-1366-cancelled.png') });
  assert.deepStrictEqual(page.errors, []);
  await c2.close();
});
