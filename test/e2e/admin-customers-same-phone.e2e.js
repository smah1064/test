'use strict';

// «حسابات العملاء»: guest orders with an account's mobile shown apart (#57, Management's OK of 1 Dec 2026 from the
// picture). Nobody proved the number is the account's yet (no SMS code), so those orders and the number's credit are in
// a yellow box, «بنفس رقم الموبايل، ومش متأكدين إنه صاحب الحساب», with «١ طلب كضيف (POD-…، … ج.م.)، رصيد ١٢٠ ج.م.»
// and what to check first; the account's own count reads «طلبات من الحساب نفسه: ٠». An account with only its own orders
// has no box. The dashboard's search says «+١ بنفس رقم الموبايل» next to the account. Arabic and English on a computer,
// Arabic on a 390 px phone (no sideways scroll); Operations sees the box without amounts. CU57_SHOTS=<dir> saves
// screenshots (built-57-desk.png, built-57-phone.png).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.CU57_SHOTS || '';
let srv;
let browser;
let ownerToken;
let guest;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();
const cookieOf = (r) => r.headers.getSetCookie().map((x) => x.split(';')[0]).find((x) => x.startsWith('pod_c='));
const STRANGER = { name: 'Stranger', phone: '01002223344' };
const OWNA = { name: 'سلمى فتحي', phone: '01005556677' };

async function placeOrder(who, cookie) {
  const headers = cookie ? { Cookie: cookie } : {};
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } }, headers)).json();
  for (const f of r.files) {
    const body = f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await png(2590, 1049) : await png(60, 72);
    await fetch(`${srv.base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
  }
  await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const proof = (await (await fetch(`${srv.base}/api/designs/${r.id}/proof`)).json()).proofHash;
  const o = await post('/api/orders', { customer: { ...who, governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash: proof } }, payWith: 'wallet' }, headers);
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}

test.before(async () => {
  srv = await startServer({ prepayOnly: true });
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  // Operations (no money).
  const st = await asOwner('/api/admin/staff', 'POST', { name: 'Omar عمر', username: 'omar', roles: ['operations'] });
  assert.strictEqual((await post('/api/admin/setup', { token: new URL(st.setupLink, srv.base).searchParams.get('setup'), password: 'omar-long-password' })).status, 200);
  // An account made with someone else's mobile; that someone ordered as a guest, and the number has credit.
  const s = await post('/api/account/signup', { ...STRANGER, password: 'stranger-long-password' });
  assert.strictEqual(s.status, 201, await s.clone().text());
  guest = await placeOrder({ name: 'Sara Real', phone: STRANGER.phone });
  await asOwner(`/api/admin/wallets/${STRANGER.phone}`, 'POST', { amount: 120, note: `Late transfer for ${guest.number}` });
  // An account with only its own order (placed signed in).
  const w = await post('/api/account/signup', { ...OWNA, password: 'owna-long-password' });
  assert.strictEqual(w.status, 201, await w.clone().text());
  await placeOrder(OWNA, cookieOf(w));
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function signIn({ lang = 'ar', width = 1366, user = '' } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 844 : 900 }, deviceScaleFactor: 2, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/admin`);
  if (user) await page.fill('#username', user);
  await page.fill('#password', user ? `${user}-long-password` : 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  return { ctx, page };
}
const plain = (s) => String(s == null ? '' : s).replace(/[‎‏⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();
const AR = (s) => String(s).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
async function openCustomers(page) {
  await goTab(page, 'customers');
  await page.waitForSelector('#cu-list .cu-row');
}

test('the yellow box: guest orders with the same mobile and the number\'s credit apart, Arabic and English, phone 390 px', { timeout: 120000 }, async () => {
  const total = guest.total;
  for (const [lang, width] of [['ar', 1366], ['en', 1366], ['ar', 390]]) {
    const { ctx, page } = await signIn({ lang, width });
    try {
      await openCustomers(page);
      const row = page.locator('#cu-list .cu-row', { hasText: STRANGER.name });
      const box = row.locator('[data-cu-same]');
      assert.strictEqual(await box.count(), 1);
      assert.ok(await box.evaluate((el) => el.classList.contains('na-note') && el.classList.contains('warn')), 'the dashboard\'s yellow note');
      const text = plain(await box.textContent());
      const money = await page.evaluate((n) => window.POD.money(n), total);
      if (lang === 'ar') {
        assert.strictEqual(plain(await box.locator('.cu-same-tag').textContent()), 'بنفس رقم الموبايل، ومش متأكدين إنه صاحب الحساب');
        assert.strictEqual(plain(await box.locator('.cu-same-line').textContent()), plain(`${AR(1)} طلب كضيف (${guest.number}، ${money})، رصيد ${await page.evaluate(() => window.POD.money(120))}`));
        assert.strictEqual(plain(await box.locator('.cu-same-check').textContent()), 'اتأكد إن اللي بيكلمك هو صاحب الرقم قبل ما تدي أي تفاصيل أو تستخدم الرصيد.');
        assert.match(plain(await row.locator('.cu-main').textContent()), /طلبات من الحساب نفسه: ٠/);
        assert.doesNotMatch(text, /·/, 'no «·» on the Arabic page');
      } else {
        assert.strictEqual(plain(await box.locator('.cu-same-tag').textContent()), 'Same mobile number, not confirmed as this account\'s');
        assert.strictEqual(plain(await box.locator('.cu-same-line').textContent()), plain(`1 guest order (${guest.number} · ${money}) · credit ${await page.evaluate(() => window.POD.money(120))}`));
        assert.strictEqual(plain(await box.locator('.cu-same-check').textContent()), 'Check the caller owns this number before giving details or using the credit.');
        assert.match(plain(await row.locator('.cu-main').textContent()), /Orders from this account itself: 0/);
      }
      // The number's credit is in the box (not shown as the account's own wallet), its entries with it.
      assert.strictEqual(await row.locator('.cu-wallet').count(), 1);
      assert.strictEqual(await box.locator('.cu-wallet li').count(), 1);
      assert.strictEqual(await row.locator('.cu-wallet-h').count(), 0, 'no green «المحفظة» as if it were theirs');
      // No «طلباته» (the account has no orders of its own).
      assert.strictEqual(await row.locator('[data-cu-orders]').count(), 0);
      // An account with only its own orders: no box.
      const owna = page.locator('#cu-list .cu-row', { hasText: OWNA.name });
      assert.strictEqual(await owna.locator('[data-cu-same]').count(), 0);
      assert.match(plain(await owna.textContent()), lang === 'ar' ? /طلب واحد/ : /1 order/);
      assert.strictEqual(await overflow(page), 0, `${lang} ${width}: no sideways scroll`);
      if (width < 1000) {
        const r = await box.boundingBox();
        assert.ok(r.x >= 0 && r.x + r.width <= width, JSON.stringify(r));
      }
      if (SHOTS && lang === 'ar') {
        fs.mkdirSync(SHOTS, { recursive: true });
        await row.scrollIntoViewIfNeeded();
        if (width < 1000) await page.screenshot({ path: path.join(SHOTS, 'built-57-phone.png') });
        else await row.screenshot({ path: path.join(SHOTS, 'built-57-desk.png') });
      }
      assert.deepStrictEqual(page.errors, []);
    } finally { await ctx.close(); }
  }
});

test('Operations: the box without amounts or credit; the search says «+١ بنفس رقم الموبايل»', { timeout: 60000 }, async () => {
  const { ctx, page } = await signIn({ lang: 'ar', user: 'omar' });
  try {
    await openCustomers(page);
    const box = page.locator('#cu-list .cu-row', { hasText: STRANGER.name }).locator('[data-cu-same]');
    assert.strictEqual(plain(await box.locator('.cu-same-line').textContent()), `${AR(1)} طلب كضيف (${guest.number})`);
    assert.doesNotMatch(plain(await box.textContent()), /ج\.م|رصيد ١/);
    // The dashboard's search: the account with its own count and the guest ones apart.
    await page.fill('#na-q', STRANGER.phone);
    const res = page.locator('#na-results .na-res', { hasText: STRANGER.name });
    await res.waitFor();
    assert.strictEqual(plain(await res.locator('[data-same-phone]').textContent()), '+١ بنفس رقم الموبايل');
    assert.deepStrictEqual(page.errors, []);
  } finally { await ctx.close(); }
  // English.
  const en = await signIn({ lang: 'en' });
  try {
    await en.page.fill('#na-q', 'Stranger');
    const res = en.page.locator('#na-results .na-res', { hasText: STRANGER.name });
    await res.waitFor();
    assert.strictEqual(plain(await res.locator('[data-same-phone]').textContent()), '+1 with the same mobile');
    assert.strictEqual(await en.page.locator('#na-results .na-res', { hasText: OWNA.name }).count(), 0);
  } finally { await en.ctx.close(); }
});
