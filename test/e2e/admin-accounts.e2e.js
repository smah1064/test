'use strict';

// Accounts, stage 3 of the dashboard redesign (#67; the approved design: docs/uiux/admin-redesign-2026-11-29/money,
// section 1, and the owner's decisions of 29 Nov), in the browser against a real server with real team members
// (Management and Finance), in Arabic and English on a computer (1366 px) and in Arabic on a phone (360 px):
//  - «الأرباح والطلبات»: two lead numbers, the "to refund" line, the statement top to bottom with «تقريبي», no
//    "shipped: collected / due", the orders as a table (rows on a phone) that open to their real-cost boxes, the
//    period's cancelled orders folded, «نزّل ملف إكسل».
//  - «الأسعار والتكاليف»: chips with «من غير تكاليف», boxes in the page's digits, one Save bar with «تراجع», a cream
//    "not saved yet" row, leaving asks in the page; Finance's selling prices locked and «ابعت للموافقة».
//  - «المصروفات»: delete asked in the page; Finance's expense waiting for Management with «اسحب الطلب».
//  - «إعدادات التوصيل والدفع»: Management sees both cards, Finance the delivery prices only (sent for approval);
//    0 in "free from" asks first.
// No browser dialog anywhere, no page error, nothing sideways, nothing under 44 px to tap on the phone.
// ACC_SHOTS=<dir> saves screenshots there.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.ACC_SHOTS || '';
let srv;
let browser;
let ownerToken;
let financeToken;
const O = {};
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const call = (url, method, body, token) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
const asOwner = (url, method = 'GET', body) => call(url, method, body, ownerToken)
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });

const PEOPLE = {
  owner: { username: 'sherif', name: 'Sherif شريف', roles: ['owner'] },
  finance: { username: 'sara', name: 'Sara سارة', roles: ['finance'] },
};
const password = (role) => `${PEOPLE[role].username}-long-password`;
async function addMember(role) {
  const p = PEOPLE[role];
  const r = await asOwner('/api/admin/staff', 'POST', { name: p.name, username: p.username, roles: p.roles });
  const token = new URL(r.setupLink, srv.base).searchParams.get('setup');
  const done = await post('/api/admin/setup', { token, password: password(role) });
  assert.strictEqual(done.status, 200, await done.clone().text());
}
const pngs = {};
const png = (w, h) => (pngs[`${w}x${h}`] ||= sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer());
async function design(productId) {
  const spec = productId === 'mug' ? { productId, color: 'white', size: '11oz' } : { productId, color: 'black', size: 'M' };
  const r = await (await post('/api/designs', { ...spec, sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const name of r.files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')
      : name.includes('print') ? await (productId === 'mug' ? png(2590, 1049) : png(3600, 4800)) : await png(60, 72);
    const up = await fetch(`${srv.base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
    assert.strictEqual(up.status, 204);
  }
  const done = await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  assert.strictEqual(done.status, 200);
  return r.id;
}
async function placeOrder(name, products) {
  const ids = [];
  for (const p of products) ids.push(await design(p));
  const q = await (await post('/api/cart/quote', { designIds: ids })).json();
  const approvals = {};
  for (const id of ids) approvals[id] = { proofHash: (await (await fetch(`${srv.base}/api/designs/${id}/proof`)).json()).proofHash };
  const o = await post('/api/orders', { customer: { name, phone: '01012345678', email: 'c@example.com', address: '3 Street 9', governorate: 'cairo', city: 'Nasr City' }, designIds: ids, expectedTotal: q.total, approvals });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}

async function signIn(role, { width = 1366, lang = 'ar' } = {}) {
  const phone = width < 1000;
  // (Not isMobile: a phone browser widens its layout to fit what sticks out, and the sideways check would not see it.)
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { hasTouch: true, deviceScaleFactor: 2 } : {}), locale: lang === 'ar' ? 'ar-EG' : 'en-GB' });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.browserDialogs = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  // (In-page questions only: a browser confirm / alert would be a failure.)
  page.on('dialog', (d) => { page.browserDialogs.push(d.message()); d.dismiss().catch(() => {}); });
  await page.goto(`${srv.base}/admin`);
  await page.fill('#username', PEOPLE[role].username);
  await page.fill('#password', password(role));
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  return { ctx, page };
}
/** Nothing sideways: the page no wider than the window, and nothing in Accounts outside it (a list that scrolls on its own excepted). */
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth
  && [...document.querySelectorAll('#tab-accounts *')].every((e) => {
    const b = e.getBoundingClientRect();
    if (!b.width || e.closest('.na-chips, .acc-ptable')) return true;
    return b.left >= -1 && b.right <= innerWidth + 1;
  }));
/** Every control in Accounts that can be tapped, on screen and smaller than 44 px (the phone's rule). */
const small = (page) => page.evaluate(() => [...document.querySelectorAll('#tab-accounts button, #tab-accounts input, #tab-accounts select, #tab-accounts summary, #tab-accounts a')]
  .filter((el) => el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden')
  .map((el) => { const r = el.getBoundingClientRect(); return { el: el.outerHTML.slice(0, 90), w: Math.round(r.width), h: Math.round(r.height) }; })
  .filter((x) => x.h < 44 || x.w < 44));
const clean = (s) => String(s || '').replace(/[⁦-⁩‎‏]/g, '').replace(/\s+/g, ' ').trim();
async function shot(page, name, full = true) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: full });
}
async function waitToast(page, re) {
  await page.waitForFunction((src) => [...document.querySelectorAll('#toast-root .toast')].some((x) => new RegExp(src).test(x.textContent)), re.source, { timeout: 10000 });
}
async function part(page, view) {
  await page.click(`#acc-parts [data-acc-view="${view}"]`);
  await page.waitForSelector(`#acc-${view}:not([hidden])`);
}
/** The page's own question: its words, then the answer (true: the main button; false: Cancel). */
async function answer(page, yes) {
  await page.waitForSelector('dialog.ask-form[open]');
  const text = clean(await page.textContent('dialog.ask-form'));
  await page.click(yes ? 'dialog.ask-form button[value="ok"]' : 'dialog.ask-form [data-ask-close]');
  await page.waitForSelector('dialog.ask-form', { state: 'detached' });
  return text;
}
const noKeys = async (page) => assert.doesNotMatch(await page.textContent('#tab-accounts'), /\bacc\.[a-z]|dlvp\.|undefined|NaN/, 'no raw keys');

test.before(async () => {
  // (No transfer details saved yet: the settings part asks for them.)
  srv = await startServer({ noPayDetails: true });
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  for (const role of Object.keys(PEOPLE)) await addMember(role);
  financeToken = (await (await post('/api/admin/login', { username: 'sara', password: password('finance') })).json()).token;
  assert.ok(financeToken);
  O.a = await placeOrder('منى علي', ['mug']);
  O.b = await placeOrder('أحمد سمير', ['tshirt']);
  O.c = await placeOrder('Yousef', ['mug', 'mug', 'tshirt']);
  O.gone = await placeOrder('نهى سمير', ['mug']);
  // Paid: the first; paid and cancelled (so something is to refund): the fourth.
  await asOwner(`/api/admin/orders/${O.a.id}/payment`, 'PATCH', { status: 'paid' });
  await asOwner(`/api/admin/orders/${O.gone.id}/payment`, 'PATCH', { status: 'paid' });
  await asOwner(`/api/admin/orders/${O.gone.id}/cancel`, 'POST', { reason: 'العميل غيّر رأيه' });
  // The mug's costs (the T-shirt has none: the profit is approximate).
  await asOwner('/api/admin/pricing/mug', 'PUT', { costs: { blank: 30, printFirst: 20, printExtra: 0, other: 5 } });
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  O.today = today;
  O.exp = await asOwner('/api/admin/expenses', 'POST', { date: today, category: 'marketing', description: 'Facebook ads', amount: 950 });
  // Finance's expense: waits for Management.
  const r = await call('/api/admin/expenses', 'POST', { date: today, category: 'marketing', description: 'إعلان إنستجرام', amount: 1200 }, financeToken);
  assert.strictEqual(r.status, 202, await r.clone().text());
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('Management, Arabic, 1366 px: the four parts as approved, every question in the page', { timeout: 180000 }, async () => {
  const { ctx, page } = await signIn('owner');
  try {
    await goTab(page, 'accounts');
    await page.waitForSelector('#acc-over .acc-kpi');
    // Profit and orders: two lead numbers, the "to refund" line, the statement; no "shipped: collected / due".
    assert.strictEqual(await page.locator('#acc-over .acc-kpi').count(), 2);
    const over = clean(await page.textContent('#acc-over'));
    assert.match(over, /اتدفع الشهر ده/);
    assert.match(over, /لسه ما اتدفعش/);
    assert.match(over, /لازم يرجع/);
    assert.match(over, /تكلفة المنتجات والتنفيذ/);
    assert.match(over, /صافي الربح تقريبي/);
    assert.match(over, /الربح تقريبي: .* من غير تكاليف متسجلة/);
    assert.doesNotMatch(over, /اتشحن \(فلوس|محصلة|·/);
    assert.match(clean(await page.textContent('#acc-csv')), /نزّل ملف إكسل/);
    assert.strictEqual(await page.locator('#acc-orders tr[data-acc-sum]').count(), 3);
    // The period's cancelled order, folded, with what happened to its money.
    await page.click('#acc-gone summary');
    assert.match(clean(await page.textContent('#acc-gone')), /مدفوع ولسه ما رجعش/);
    // A real cost typed in Arabic digits: saved when the box is left, the row follows.
    await page.click(`[data-acc-order="${O.b.id}"]`);
    const box = page.locator('[data-acc-item-cost]').first();
    await box.fill('١٥٠');
    await box.press('Tab');
    await waitToast(page, /تم الحفظ/);
    await page.waitForFunction(() => /١٥٠/.test(document.querySelector('#acc-orders tr[data-acc-sum].is-open').textContent));
    await shot(page, 'owner-overview-ar-1366');
    await noKeys(page);

    // Prices and costs: chips, the boxes in Arabic digits, one Save bar.
    await part(page, 'prices');
    await page.waitForSelector('[data-price-field="mug"][data-key="basePrice"]');
    assert.match(await page.inputValue('[data-price-field="mug"][data-key="basePrice"]'), /^[٠-٩]+$/);
    assert.match(clean(await page.textContent('#acc-price-chips')), /من غير تكاليف/);
    assert.match(clean(await page.textContent('#acc-savebar')), /كل الأسعار والتكاليف محفوظة/);
    await page.click('[data-acc-chip="nocost"]');
    assert.strictEqual(await page.locator('[data-acc-prow="mug"]').count(), 0, 'the mug has costs');
    await page.click('[data-acc-chip="all"]');
    await page.fill('#acc-price-q', 'mug');
    await page.waitForSelector('[data-acc-prow="mug"]');
    assert.strictEqual(await page.locator('[data-acc-prow="tshirt"]').count(), 0);
    const price = page.locator('[data-price-field="mug"][data-key="basePrice"]');
    await price.fill('٢٧٠');
    await page.waitForSelector('[data-acc-prow="mug"].is-edited');
    assert.match(clean(await page.textContent('[data-acc-prow="mug"]')), /لسه ما اتحفظش/);
    assert.match(clean(await page.textContent('#acc-savebar')), /منتج واحد لسه ما اتحفظش.*تراجع.*حفظ \(١\)/);
    await shot(page, 'owner-prices-unsaved-ar-1366', false);
    // Leaving asks in the page; "no" stays here.
    await page.click('#na-nav [data-tab="orders"]');
    assert.match(await answer(page, false), /تمشي من غير ما تحفظ؟/);
    assert.strictEqual(await page.isVisible('#tab-accounts'), true);
    // Another part asks too.
    await page.click('#acc-parts [data-acc-view="expenses"]');
    await answer(page, false);
    assert.strictEqual(await page.isVisible('#acc-prices'), true);
    // Undo, then type again and Save.
    await page.click('[data-acc-undo]');
    await waitToast(page, /رجعنا للأسعار المحفوظة/);
    assert.strictEqual(await page.locator('[data-acc-prow="mug"].is-edited').count(), 0);
    await price.fill('٢٧٠');
    await page.fill('#acc-ship-cost', '٤٠');
    assert.match(clean(await page.textContent('#acc-savebar')), /حفظ \(٢\)/);
    await page.click('[data-price-save-all]');
    await waitToast(page, /اتحفظ\. الأسعار الجديدة ظاهرة في الموقع دلوقتي/);
    const pricing = await asOwner('/api/admin/pricing');
    assert.strictEqual(pricing.products.find((p) => p.id === 'mug').basePrice, 270);
    assert.strictEqual(pricing.settings.shippingCost, 40);
    assert.match(clean(await page.textContent('#acc-savebar')), /كل الأسعار والتكاليف محفوظة/);
    await page.fill('#acc-price-q', '');
    await page.dispatchEvent('#acc-price-q', 'input');
    await shot(page, 'owner-prices-ar-1366', false);
    await noKeys(page);

    // Expenses: the list, delete asked in the page (answered no: still there).
    await part(page, 'expenses');
    await page.waitForSelector(`[data-exp="${O.exp.id}"]`);
    assert.strictEqual(await page.isVisible('#acc-exp-form'), true, 'one line on a computer');
    await page.click(`[data-exp-del="${O.exp.id}"]`);
    const q = await answer(page, false);
    assert.match(q, /تحذف المصروف ده؟/);
    assert.match(q, /صافي الربح هيزيد/);
    assert.strictEqual(await page.locator(`[data-exp="${O.exp.id}"]`).count(), 1);
    // A new one from the one-line form.
    await page.fill('#exp-desc', 'إيجار الورشة');
    await page.fill('#exp-amount', '٣٠٠٠');
    await page.selectOption('#exp-cat', 'rent');
    await page.click('#exp-submit');
    await waitToast(page, /المصروف اتسجل/);
    await page.waitForFunction(() => /إيجار الورشة/.test(document.getElementById('acc-exp-list').textContent));
    await shot(page, 'owner-expenses-ar-1366', false);
    await noKeys(page);

    // Settings: delivery prices in Arabic digits; 0 in "free from" asks first; the transfer card.
    await part(page, 'settings');
    await page.waitForFunction(() => document.getElementById('dlvp-flat').value !== '');
    assert.match(await page.inputValue('#dlvp-flat'), /^[٠-٩]+$/);
    assert.strictEqual(await page.isVisible('#acc-pay'), true);
    assert.match(clean(await page.textContent('#acc-dlv')), /لو كتبت صفر: التوصيل يبقى مجاني لكل الطلبات\./);
    await page.waitForSelector('#payset-none:not([hidden])');
    const before = (await asOwner('/api/admin/delivery-prices')).prices;
    await page.fill('#dlvp-free', '٠');
    await page.click('#dlvp-save');
    assert.match(await answer(page, false), /التوصيل يبقى مجاني لكل الطلبات؟/);
    assert.deepStrictEqual((await asOwner('/api/admin/delivery-prices')).prices, before, 'nothing saved');
    await page.fill('#dlvp-free', '١٢٠٠');
    await page.click('#dlvp-save');
    await waitToast(page, /اتحفظت أسعار التوصيل/);
    assert.strictEqual((await asOwner('/api/admin/delivery-prices')).prices.freeOver, 1200);
    // #306 P1: the team's gloss fee, beside the delivery prices: 0 asks first; a typed amount is saved at once.
    await page.waitForFunction(() => document.getElementById('gfee-fee').value !== '');
    assert.match(await page.inputValue('#gfee-fee'), /^[٠-٩]+$/);
    assert.match(clean(await page.textContent('#acc-gfee')), /مبلغ واحد للقطعة الواحدة/);
    await page.fill('#gfee-fee', '٠');
    await page.click('#gfee-save');
    assert.match(await answer(page, false), /شغل فريقنا في اللمعة يبقى ببلاش؟/);
    assert.strictEqual((await asOwner('/api/admin/gloss-team-fee')).saved, false, 'nothing saved');
    await page.fill('#gfee-fee', '٦٥');
    await page.click('#gfee-save');
    await waitToast(page, /اتحفظ الأجر/);
    assert.strictEqual((await asOwner('/api/admin/gloss-team-fee')).fee, 65);
    await page.fill('#payset-wallet', '01011112222');
    await page.click('#payset-save');
    await waitToast(page, /بيانات الدفع اتحفظت/);
    await page.waitForSelector('#payset-none', { state: 'hidden' });
    await shot(page, 'owner-settings-ar-1366', false);
    await noKeys(page);
    assert.strictEqual(await noSideScroll(page), true);
    assert.deepStrictEqual(page.browserDialogs, []);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('Management, English, 1366 px: every part in English, no raw keys', { timeout: 120000 }, async () => {
  const { ctx, page } = await signIn('owner', { lang: 'en' });
  try {
    await goTab(page, 'accounts');
    await page.waitForSelector('#acc-over .acc-kpi');
    const over = clean(await page.textContent('#acc-over'));
    assert.match(over, /Paid this month/);
    assert.match(over, /Not paid yet/);
    assert.match(over, /Product and making costs/);
    assert.match(clean(await page.textContent('#acc-csv')), /Download for Excel/);
    await shot(page, 'owner-overview-en-1366');
    await noKeys(page);
    for (const v of ['prices', 'expenses', 'settings']) {
      await part(page, v);
      await page.waitForTimeout(300);
      await noKeys(page);
      assert.strictEqual(await noSideScroll(page), true, v);
    }
    await part(page, 'prices');
    await page.waitForSelector('[data-acc-prow]');
    assert.match(clean(await page.textContent('#acc-savebar')), /Every price and cost is saved/);
    assert.strictEqual(await page.inputValue('[data-price-field="mug"][data-key="basePrice"]'), '270');
    await shot(page, 'owner-prices-en-1366', false);
    assert.deepStrictEqual(page.browserDialogs, []);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('Finance, Arabic, 1366 px: selling prices locked, «ابعت للموافقة», a waiting expense withdrawn, delivery prices only', { timeout: 180000 }, async () => {
  const { ctx, page } = await signIn('finance');
  try {
    await goTab(page, 'accounts');
    await page.waitForSelector('#acc-over .acc-kpi');
    assert.strictEqual(await page.isVisible('#acc-team-note'), true);
    assert.match(clean(await page.textContent('#acc-parts')), /أسعار التوصيل/);
    await shot(page, 'finance-overview-ar-1366');
    // Prices: the selling price locked, a cost sent for approval; the row says it waits.
    await part(page, 'prices');
    await page.waitForSelector('[data-price-field="tshirt"][data-key="blank"]');
    assert.strictEqual(await page.isDisabled('[data-price-field="tshirt"][data-key="basePrice"]'), true);
    assert.match(clean(await page.textContent('#acc-prices thead')), /للإدارة بس/);
    await page.fill('[data-price-field="tshirt"][data-key="blank"]', '١٦٠');
    assert.match(clean(await page.textContent('#acc-savebar')), /ابعت للموافقة \(١\)/);
    await shot(page, 'finance-prices-ar-1366', false);
    await page.click('[data-price-save-all]');
    await waitToast(page, /للموافقة/);
    await page.waitForFunction(() => /مستني موافقة الإدارة/.test(document.querySelector('[data-acc-prow="tshirt"]').textContent));
    assert.strictEqual((await asOwner('/api/admin/pricing')).products.find((p) => p.id === 'tshirt').costs.blank, 0, 'not saved yet');
    // Expenses: their own waiting one, not counted, withdrawn after a question.
    await part(page, 'expenses');
    await page.waitForSelector('[data-acc-wait]');
    const row = clean(await page.textContent('[data-acc-wait]'));
    assert.match(row, /إعلان إنستجرام/);
    assert.match(row, /مستني موافقة الإدارة/);
    assert.match(clean(await page.textContent('#exp-submit')), /ابعته للموافقة/);
    await shot(page, 'finance-expenses-ar-1366', false);
    await page.click('[data-acc-wait] [data-acc-withdraw]');
    assert.match(await answer(page, true), /تسحب الطلب ده؟/);
    await waitToast(page, /الطلب اتسحب/);
    await page.waitForSelector('[data-acc-wait]', { state: 'detached' });
    // Delivery prices: shown, Save sends them for approval; the transfer card is Management's.
    await part(page, 'settings');
    await page.waitForFunction(() => document.getElementById('dlvp-flat').value !== '');
    assert.strictEqual(await page.isVisible('#acc-pay'), false);
    assert.match(clean(await page.textContent('#dlvp-save')), /ابعت للموافقة/);
    await page.fill('#dlvp-flat', '٨٠');
    await page.click('#dlvp-save');
    await waitToast(page, /للموافقة/);
    await page.waitForSelector('#dlvp-wait:not([hidden])');
    assert.match(clean(await page.textContent('#dlvp-wait')), /مستني موافقة الإدارة/);
    // #306 P1: Finance's gloss fee waits for Management too.
    assert.match(clean(await page.textContent('#gfee-save')), /ابعت للموافقة/);
    assert.match(clean(await page.textContent('#gfee-help')), /بيستنى موافقة الإدارة/);
    await page.fill('#gfee-fee', '٧٠');
    await page.click('#gfee-save');
    await waitToast(page, /للموافقة/);
    await page.waitForSelector('#gfee-wait:not([hidden])');
    assert.match(clean(await page.textContent('#gfee-wait')), /مستني موافقة الإدارة/);
    await shot(page, 'finance-settings-ar-1366', false);
    await noKeys(page);
    assert.strictEqual(await noSideScroll(page), true);
    assert.deepStrictEqual(page.browserDialogs, []);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

for (const role of ['owner', 'finance']) {
  test(`${role === 'owner' ? 'Management' : 'Finance'}, Arabic, 360 px: rows not tables, forms behind a tap, nothing sideways, 44 px`, { timeout: 180000 }, async () => {
    const { ctx, page } = await signIn(role, { width: 360 });
    try {
      await goTab(page, 'accounts');
      await page.waitForSelector('#acc-over .acc-kpi');
      assert.strictEqual(await page.locator('#acc-orders table').count(), 0, 'no table on a phone');
      assert.ok(await page.locator('#acc-orders .acc-oitem').count() >= 3);
      await page.click('#acc-orders .acc-ohead');
      await page.waitForSelector('#acc-orders .acc-oitem.open [data-acc-item-cost]');
      assert.strictEqual(await noSideScroll(page), true, 'overview');
      assert.deepStrictEqual(await small(page), [], 'overview: 44 px');
      await shot(page, `${role}-overview-ar-360`);
      await part(page, 'prices');
      await page.waitForSelector('#acc-price-list .acc-pitem');
      assert.strictEqual(await page.locator('#acc-price-list table').count(), 0);
      await page.click('[data-acc-popen="mug"]');
      await page.waitForSelector('[data-acc-prow="mug"] .acc-pform [data-key="blank"]');
      await page.fill('[data-acc-prow="mug"] [data-key="blank"]', '٣٥');
      await page.waitForSelector('#acc-savebar.on');
      assert.strictEqual(await page.isVisible('#acc-savebar [data-price-save-all]'), true, 'Save in view');
      await shot(page, `${role}-prices-open-ar-360`, false);
      const bar = await page.locator('#acc-savebar').boundingBox();
      const nav = await page.locator('#na-bottom').boundingBox();
      assert.ok(bar.y + bar.height <= nav.y + 1, `the Save bar sits above the bottom bar: ${JSON.stringify([bar, nav])}`);
      assert.strictEqual(await noSideScroll(page), true, 'prices');
      assert.deepStrictEqual(await small(page), [], 'prices: 44 px');
      await page.click('[data-acc-undo]');
      await part(page, 'expenses');
      await page.waitForSelector('#acc-exp-list .na-row, #acc-exp-list .na-empty');
      assert.strictEqual(await page.isVisible('#acc-exp-form'), false, 'the list first');
      await page.click('#acc-exp-open');
      await page.waitForSelector('#acc-exp-form:not([hidden])');
      assert.strictEqual(await noSideScroll(page), true, 'expenses');
      assert.deepStrictEqual(await small(page), [], 'expenses: 44 px');
      await shot(page, `${role}-expenses-open-ar-360`);
      await page.click('#exp-cancel');
      await part(page, 'settings');
      await page.waitForFunction(() => document.getElementById('dlvp-flat').value !== '');
      assert.strictEqual(await noSideScroll(page), true, 'settings');
      assert.deepStrictEqual(await small(page), [], 'settings: 44 px');
      await shot(page, `${role}-settings-ar-360`);
      assert.deepStrictEqual(page.browserDialogs, []);
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  });
}
