'use strict';

// Coupons and Customer accounts in the dashboard's new layout (owner's approved redesign, QA #67 stage 3), on a real
// server with paying in advance on, a team (Finance, Operations) made through the Team API, three customer accounts
// (one with an order and credit in its wallet) and three coupons:
// - Coupons (Management): the list first with «الكل / شغالة / متوقفة أو منتهية»; «+ كوبون» opens the short form, the
//   rest folded in «حدود وشروط»; number boxes in Arabic digits on the Arabic page; pausing asks in the page and answers
//   with «تراجع»; deleting offers «وقّفه مؤقتًا بدل كده»; editing opens the limits.
// - Coupons (Finance): Save reads «ابعته للموافقة»; a new coupon waiting for Management is in the list with «اسحب الطلب».
// - Customer accounts: the purpose line, rows, the wallet open on the row; «طلباته» opens All orders on that customer;
//   a number not found offers «دوّر عليه في كل الطلبات»; Management's «ضيف أو صحّح الرصيد» picks «زوّد» / «نقّص»,
//   shows the balance after saving and greys Save under zero; Finance reads the wallet only; Operations sees no amounts,
//   no wallet and no reset link.
// Each role in Arabic and English on a computer (1366 px) and in Arabic on a 360 px phone: no browser boxes, no page
// errors, no sideways scroll, nothing to tap under 44 px on the phone. CC_SHOTS=<dir> saves screenshots there.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.CC_SHOTS || '';
let srv;
let browser;
let ownerToken;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const call = (url, method, body, token) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
const asOwner = (url, method = 'GET', body) => call(url, method, body, ownerToken)
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();

const PEOPLE = {
  finance: { username: 'hala', name: 'Hala هالة', roles: ['finance'] },
  operations: { username: 'omar', name: 'Omar عمر', roles: ['operations'] },
};
const password = (role) => `${PEOPLE[role].username}-long-password`;
const tokens = {};
async function addMember(role) {
  const p = PEOPLE[role];
  const r = await asOwner('/api/admin/staff', 'POST', { name: p.name, username: p.username, roles: p.roles });
  const token = new URL(r.setupLink, srv.base).searchParams.get('setup');
  const done = await post('/api/admin/setup', { token, password: password(role) });
  assert.strictEqual(done.status, 200, await done.clone().text());
  tokens[role] = (await (await post('/api/admin/login', { username: p.username, password: password(role) })).json()).token;
}
const MONA = { name: 'منى علي', phone: '01012345678' };
/** Mona's order, placed while signed in to her account: her own (a guest one with her mobile is shown apart: #57). */
async function placeOrder(cookie) {
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const f of r.files) {
    const body = f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await png(2590, 1049) : await png(60, 72);
    await fetch(`${srv.base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
  }
  await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const proof = (await (await fetch(`${srv.base}/api/designs/${r.id}/proof`)).json()).proofHash;
  const o = await post('/api/orders', { customer: { ...MONA, governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash: proof } }, payWith: 'wallet' }, { Cookie: cookie });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}
const coupon = async (code) => (await asOwner('/api/admin/coupons')).coupons.find((c) => c.code === code);
const balance = async () => (await asOwner(`/api/admin/wallets/${MONA.phone}`)).balance;

test.before(async () => {
  srv = await startServer({ prepayOnly: true });
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  for (const role of Object.keys(PEOPLE)) await addMember(role);
  let monaCookie = '';
  for (const [name, phone] of [[MONA.name, MONA.phone], ['يوسف إبراهيم', '01155501234'], ['Noha Samir', '01277705566']]) {
    const r = await post('/api/account/signup', { name, phone, password: `${phone}-long-password` });
    assert.strictEqual(r.status, 201, await r.clone().text());
    if (phone === MONA.phone) monaCookie = r.headers.getSetCookie().map((x) => x.split(';')[0]).find((x) => x.startsWith('pod_c='));
  }
  const o = await placeOrder(monaCookie);
  await asOwner(`/api/admin/wallets/${MONA.phone}`, 'POST', { amount: 25, note: `Late transfer for ${o.number}` });
  await asOwner(`/api/admin/wallets/${MONA.phone}`, 'POST', { amount: -10, note: 'اتسجل ١٠ ج.م. أكتر من اللي وصل' });
  await asOwner('/api/admin/coupons', 'POST', { code: 'EID20', type: 'percent', value: 20, maxDiscount: 150, note: 'عرض العيد', active: true });
  await asOwner('/api/admin/coupons', 'POST', { code: 'WELCOME50', type: 'fixed', value: 50, minOrder: 300, perCustomer: 1, active: true });
  await asOwner('/api/admin/coupons', 'POST', { code: 'OLD10', type: 'percent', value: 10, active: false });
  // Finance asks for a new coupon: it waits for Management.
  const fin = await call('/api/admin/coupons', 'POST', { code: 'SUMMER15', type: 'percent', value: 15, maxDiscount: 100, active: true }, tokens.finance);
  assert.strictEqual(fin.status, 202, await fin.clone().text());
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function signIn(role, { lang = 'ar', width = 1366 } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.boxes = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  // (The browser's own confirm / prompt boxes: none on these screens. Counted, and dismissed so nothing hangs.)
  page.on('dialog', (d) => { page.boxes.push(d.message()); d.dismiss().catch(() => {}); });
  await page.goto(`${srv.base}/admin`);
  if (role !== 'owner') await page.fill('#username', PEOPLE[role].username);
  await page.fill('#password', role === 'owner' ? 'secret' : password(role));
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  return { ctx, page };
}
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
/** Controls on screen (in the screen, an open dialog, a toast) shorter than 44 px. */
const small = (page, scope) => page.evaluate((sel) => {
  const els = [...document.querySelectorAll(`${sel} :is(button, a.btn, input:not([type=checkbox]):not([type=hidden]), select, summary, label.check-chip, label.cc-check), dialog[open] :is(button, input:not([type=hidden]), select), #toast-root button`)];
  return els.filter((el) => { const r = el.getBoundingClientRect(); return r.width && r.height && r.height < 44; })
    .map((el) => `${el.tagName.toLowerCase()}#${el.id || ''}.${el.className}: ${Math.round(el.getBoundingClientRect().height)} "${(el.textContent || el.value || '').trim().slice(0, 30)}"`);
}, scope);
async function shot(page, name) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
}
async function waitToast(page, re) {
  await page.waitForFunction((src) => [...document.querySelectorAll('#toast-root .toast')].some((x) => new RegExp(src).test(x.textContent)), re.source, { timeout: 10000 });
}
/** Text without the direction marks numbers and money carry (RLM, LRM, isolates). */
const plain = (s) => String(s == null ? '' : s).replace(/[\u200e\u200f\u2066-\u2069]/g, '');
const rowCodes = (page) => page.$$eval('#cp-list .cp-row .cp-code', (els) => els.map((e) => e.textContent.trim()));
async function done(page, ctx, label) {
  assert.deepStrictEqual(page.boxes, [], `${label}: no browser boxes`);
  assert.deepStrictEqual(page.errors, [], `${label}: no page errors`);
  await ctx.close();
}

test('Coupons, Management: the list first, the short form, Arabic digits, pause with «تراجع», delete or pause instead, edit', { timeout: 150000 }, async () => {
  const { ctx, page } = await signIn('owner', { lang: 'ar' });
  try {
    await goTab(page, 'coupons');
    await page.waitForSelector('#cp-list .cp-row');
    assert.strictEqual(plain(await page.textContent('#dash-title')), 'الكوبونات');
    assert.strictEqual(plain(await page.textContent('#cp-lead')), 'أكواد خصم العميل بيكتبها وقت الطلب.');
    assert.strictEqual(await page.isVisible('#cp-form'), false, 'the list first');
    assert.strictEqual(await page.isVisible('#cp-new'), true);
    assert.deepStrictEqual(await page.$$eval('#cp-chips .na-chip', (els) => els.map((e) => e.textContent.trim())), ['الكل٣', 'شغالة٢', 'متوقفة أو منتهية١']);
    assert.deepStrictEqual(await rowCodes(page), ['OLD10', 'WELCOME50', 'EID20'], 'the newest first; no waiting row for Management');
    const eid = page.locator('#cp-list .cp-row', { hasText: 'EID20' });
    assert.match(plain(await eid.textContent()), /شغال/);
    assert.match(plain(await eid.textContent()), /خصم ٢٠٪، لحد ١٥٠/);
    assert.match(plain(await eid.textContent()), /لسه ما اتستخدمش، /);
    assert.match(plain(await eid.textContent()), /عرض العيد/);
    assert.match(plain(await page.locator('#cp-list .cp-row', { hasText: 'WELCOME50' }).textContent()), /مرة واحدة لكل عميل/);
    assert.match(plain(await page.locator('#cp-list .cp-row', { hasText: 'OLD10' }).textContent()), /متوقف مؤقتًا/);
    assert.deepStrictEqual(await eid.locator('.na-acts .btn').allTextContents(), ['إيقاف مؤقت', 'تعديل', 'حذف']);
    assert.strictEqual(await page.locator('#cp-list .cp-row', { hasText: 'OLD10' }).locator('[data-cp-toggle]').textContent(), 'شغّله');
    await shot(page, 'coupons-owner-desk-ar');
    // The chips.
    await page.click('[data-cp-chip="off"]');
    assert.deepStrictEqual(await rowCodes(page), ['OLD10']);
    await page.click('[data-cp-chip="live"]');
    assert.deepStrictEqual(await rowCodes(page), ['WELCOME50', 'EID20']);
    await page.click('[data-cp-chip="all"]');

    // «+ كوبون»: the short form; the limits folded; the value in Arabic digits as it is typed.
    await page.click('#cp-new');
    assert.strictEqual(await page.isVisible('#cp-form'), true);
    assert.strictEqual(await page.isVisible('#cp-new'), false);
    assert.strictEqual(plain(await page.textContent('#cp-save')), 'حفظ');
    assert.strictEqual(await page.isVisible('#cp-max'), false, 'the maximum discount is inside «حدود وشروط»');
    assert.strictEqual(await page.isVisible('#cp-note'), false);
    assert.match(plain(await page.textContent('#cp-limits summary')), /حدود وشروط/);
    await shot(page, 'coupons-owner-form-desk-ar');
    await page.fill('#cp-code', 'new5');
    await page.selectOption('#cp-type', 'fixed');
    await page.locator('#cp-value').pressSequentially('5');
    assert.strictEqual(await page.inputValue('#cp-value'), '٥', 'Arabic digits on the Arabic page');
    await page.click('#cp-limits summary');
    await page.locator('#cp-min').pressSequentially('200');
    assert.strictEqual(await page.inputValue('#cp-min'), '٢٠٠');
    await shot(page, 'coupons-owner-limits-desk-ar');
    await page.click('#cp-save');
    await waitToast(page, /الكوبون اتحفظ وشغال دلوقتي/);
    await page.waitForSelector('#cp-form', { state: 'hidden' });
    const made = await coupon('NEW5');
    assert.ok(made && made.type === 'fixed' && made.value === 5 && made.minOrder === 200 && made.active, JSON.stringify(made));
    assert.ok((await rowCodes(page)).includes('NEW5'));

    // Pause: asked in the page, then «تراجع».
    await page.locator('#cp-list .cp-row', { hasText: 'WELCOME50' }).locator('[data-cp-toggle]').click();
    await page.waitForSelector('dialog.cc-ask[open]');
    assert.strictEqual(plain(await page.textContent('dialog.cc-ask h3')), 'توقّف الكوبون WELCOME50 مؤقتًا؟');
    assert.match(plain(await page.textContent('dialog.cc-ask .cc-ask-text')), /العملاء مش هيقدروا يستخدموه لحد ما تشغّله تاني\. لسه ما اتستخدمش\./);
    await shot(page, 'coupons-owner-pause-desk-ar');
    // (Cancel: nothing changes.)
    await page.click('dialog.cc-ask [data-cc-ask="no"]');
    assert.strictEqual((await coupon('WELCOME50')).active, true);
    await page.locator('#cp-list .cp-row', { hasText: 'WELCOME50' }).locator('[data-cp-toggle]').click();
    await page.click('dialog.cc-ask [data-cc-ask="ok"]');
    await waitToast(page, /الكوبون WELCOME50 اتوقف مؤقتًا/);
    assert.strictEqual((await coupon('WELCOME50')).active, false);
    await shot(page, 'coupons-owner-paused-desk-ar');
    await page.click('#toast-root .toast-action');
    await waitToast(page, /الكوبون WELCOME50 شغال تاني/);
    assert.strictEqual((await coupon('WELCOME50')).active, true, '«تراجع» turned it on again');

    // Delete: «وقّفه مؤقتًا بدل كده» pauses it instead; «احذف الكوبون» deletes.
    await page.locator('#cp-list .cp-row', { hasText: 'NEW5' }).locator('[data-cp-del]').click();
    await page.waitForSelector('dialog.cc-ask[open]');
    assert.strictEqual(plain(await page.textContent('dialog.cc-ask h3')), 'تحذف الكوبون NEW5؟');
    assert.match(plain(await page.textContent('dialog.cc-ask .cc-ask-text')), /الكوبون هيتشال ومش هيرجع، والعملاء مش هيقدروا يستخدموه\./);
    assert.deepStrictEqual(await page.locator('dialog.cc-ask .ask-form-btns .btn').allTextContents(), ['وقّفه مؤقتًا بدل كده', 'إلغاء', 'احذف الكوبون']);
    await shot(page, 'coupons-owner-delete-desk-ar');
    await page.click('dialog.cc-ask [data-cc-ask="alt"]');
    await waitToast(page, /الكوبون NEW5 اتوقف مؤقتًا/);
    assert.strictEqual((await coupon('NEW5')).active, false);
    await page.locator('#cp-list .cp-row', { hasText: 'NEW5' }).locator('[data-cp-del]').click();
    await page.waitForSelector('dialog.cc-ask[open]');
    assert.strictEqual(await page.locator('dialog.cc-ask [data-cc-ask="alt"]').count(), 0, 'a paused coupon has no «pause instead»');
    await page.click('dialog.cc-ask [data-cc-ask="ok"]');
    await waitToast(page, /الكوبون NEW5 اتحذف/);
    assert.strictEqual(await coupon('NEW5'), undefined);

    // Edit: the form with the limits open, in Arabic digits; Cancel folds it away.
    await page.locator('#cp-list .cp-row', { hasText: 'EID20' }).locator('[data-cp-edit]').click();
    assert.strictEqual(plain(await page.textContent('#cp-form-title')), 'تعديل الكوبون');
    assert.strictEqual(await page.getAttribute('#cp-limits', 'open'), '');
    assert.strictEqual(await page.inputValue('#cp-value'), '٢٠');
    assert.strictEqual(await page.inputValue('#cp-max'), '١٥٠');
    await page.fill('#cp-max', '١٢٠');
    await page.click('#cp-save');
    await waitToast(page, /الكوبون اتحفظ/);
    assert.strictEqual((await coupon('EID20')).maxDiscount, 120);
    assert.strictEqual(await overflow(page), 0);
  } finally { await done(page, ctx, 'owner ar'); }
});

test('Coupons on a 360 px phone (Arabic) and in English on a computer', { timeout: 120000 }, async () => {
  {
    const { ctx, page } = await signIn('owner', { lang: 'ar', width: 360 });
    try {
      await goTab(page, 'coupons');
      await page.waitForSelector('#cp-list .cp-row');
      assert.strictEqual(await overflow(page), 0, 'no sideways scroll');
      assert.deepStrictEqual(await small(page, '#tab-coupons'), []);
      await shot(page, 'coupons-owner-m360-ar');
      await page.click('#cp-new');
      await page.click('#cp-limits summary');
      assert.strictEqual(await overflow(page), 0);
      assert.deepStrictEqual(await small(page, '#tab-coupons'), []);
      await shot(page, 'coupons-owner-form-m360-ar');
      await page.click('#cp-cancel');
      await page.locator('#cp-list .cp-row', { hasText: 'EID20' }).locator('[data-cp-del]').click();
      await page.waitForSelector('dialog.cc-ask[open]');
      assert.deepStrictEqual(await small(page, '#tab-coupons'), []);
      assert.strictEqual(await overflow(page), 0);
      await shot(page, 'coupons-owner-delete-m360-ar');
      await page.keyboard.press('Escape');
      await page.waitForSelector('dialog.cc-ask', { state: 'detached' });
      assert.ok(await coupon('EID20'), 'Esc: nothing deleted');
    } finally { await done(page, ctx, 'owner ar 360'); }
  }
  {
    const { ctx, page } = await signIn('owner', { lang: 'en' });
    try {
      await goTab(page, 'coupons');
      await page.waitForSelector('#cp-list .cp-row');
      assert.strictEqual(plain(await page.textContent('#cp-lead')), 'Discount codes the customer types at checkout.');
      assert.deepStrictEqual(await page.$$eval('#cp-chips .na-chip', (els) => els.map((e) => e.textContent.trim())), ['All3', 'Active2', 'Paused or ended1']);
      const eid = plain(await page.locator('#cp-list .cp-row', { hasText: 'EID20' }).textContent());
      assert.match(eid, /20% off · up to EGP\s?120/);
      assert.match(eid, /Not used yet/);
      assert.strictEqual(plain(await page.textContent('#cp-new')), 'Coupon');
      await page.click('#cp-new');
      await page.locator('#cp-value').pressSequentially('١٥');
      assert.strictEqual(await page.inputValue('#cp-value'), '15', '0-9 on the English page');
      assert.strictEqual(await overflow(page), 0);
      await shot(page, 'coupons-owner-desk-en');
    } finally { await done(page, ctx, 'owner en'); }
  }
});

test('Coupons, Finance: «ابعته للموافقة», a new coupon waiting with «اسحب الطلب»', { timeout: 120000 }, async () => {
  for (const [lang, width] of [['ar', 1366], ['en', 1366], ['ar', 360]]) {
    const { ctx, page } = await signIn('finance', { lang, width });
    try {
      await goTab(page, 'coupons');
      await page.waitForSelector('#cp-list .cp-row.wait');
      assert.strictEqual(plain(await page.textContent('#cp-lead')), lang === 'ar' ? 'أكواد خصم العميل بيكتبها وقت الطلب. أي كوبون جديد أو تعديل بيستنى موافقة الإدارة.' : 'Discount codes the customer types at checkout. A new coupon or a change waits for Management\'s approval.');
      const wait = page.locator('#cp-list .cp-row.wait');
      assert.strictEqual(plain(await wait.locator('.cp-code').textContent()), 'SUMMER15');
      assert.match(plain(await wait.textContent()), lang === 'ar' ? /مستني موافقة الإدارة[\s\S]*مش هيشتغل غير لما الإدارة توافق/ : /Waiting for Management[\s\S]*It works only after Management approves/);
      assert.strictEqual(plain(await wait.locator('[data-cp-withdraw]').textContent()), lang === 'ar' ? 'اسحب الطلب' : 'Withdraw');
      await page.click('#cp-new');
      assert.strictEqual(plain(await page.textContent('#cp-save')), lang === 'ar' ? 'ابعته للموافقة' : 'Send for approval');
      await page.click('#cp-cancel');
      assert.strictEqual(await overflow(page), 0);
      if (width < 1000) assert.deepStrictEqual(await small(page, '#tab-coupons'), []);
      await shot(page, `coupons-finance-${width < 1000 ? 'm360' : 'desk'}-${lang}`);
      if (lang === 'ar' && width === 360) {
        // Withdrawn: asked in the page, then gone from the list.
        await wait.locator('[data-cp-withdraw]').click();
        await page.waitForSelector('dialog.cc-ask[open]');
        assert.strictEqual(plain(await page.textContent('dialog.cc-ask h3')), 'تسحب الطلب ده؟');
        await page.click('dialog.cc-ask [data-cc-ask="ok"]');
        await waitToast(page, /الطلب اتسحب/);
        await page.waitForSelector('#cp-list .cp-row.wait', { state: 'detached' });
      }
    } finally { await done(page, ctx, `finance ${lang} ${width}`); }
  }
  const left = (await call('/api/admin/approvals?status=pending', 'GET', undefined, ownerToken).then((r) => r.json())).approvals;
  assert.ok(!left.some((a) => a.path === '/api/admin/coupons'), 'the request is withdrawn');
});

test('Customer accounts, Management: rows, the wallet open, «طلباته», not found, the credit form (add / take off)', { timeout: 150000 }, async () => {
  const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
  let bal = 15; // (5 is taken off on the computer, in Arabic)
  let entries = 2;
  for (const [lang, width] of [['ar', 1366], ['en', 1366], ['ar', 360]]) {
    const { ctx, page } = await signIn('owner', { lang, width });
    try {
      await goTab(page, 'customers');
      await page.waitForSelector('#cu-list .cu-row');
      assert.strictEqual(plain(await page.textContent('#dash-title')), lang === 'ar' ? 'حسابات العملاء' : 'Customer accounts');
      assert.strictEqual(plain(await page.textContent('#cu-help')), lang === 'ar' ? 'العملاء اللي عملوا حساب على الموقع بس. اللي طلب من غير حساب تلاقيه في «كل الطلبات».' : 'Only customers who made an account on the site. Someone who ordered without one is in "All orders".');
      assert.strictEqual(plain(await page.textContent('#cu-count')), lang === 'ar' ? 'معروض ٣ من ٣' : 'Showing 3 of 3');
      const mona = page.locator('#cu-list .cu-row', { hasText: MONA.name });
      const text = plain(await mona.textContent());
      assert.match(text, lang === 'ar' ? /طلب واحد، [^،]*ج\.م\.‏?، آخر طلب/ : /1 order · EGP[\s\d,.]+ · last order/);
      assert.match(text, lang === 'ar' ? /عنده حساب من/ : /account since/);
      // The wallet, open on the row, in columns: amount, where it came from, the day.
      assert.match(plain(await mona.locator('.cu-wallet-h').textContent()), lang === 'ar' ? new RegExp(`المحفظة: ${AR(bal)}\\s`) : new RegExp(`Wallet: EGP\\s?${bal}( |$)`));
      // (Nobody confirmed this mobile by a code yet: said next to the credit, which follows the number. #98)
      assert.match(plain(await mona.locator('.cu-wallet-h [data-cu-unconfirmed]').textContent()), lang === 'ar' ? /الموبايل لسه ماتأكدش/ : /Mobile not confirmed/);
      const lines = await mona.locator('.cu-wallet li').evaluateAll((els) => els.map((li) => [...li.children].map((c) => c.textContent.replace(/[\u200e\u200f]/g, '').trim())));
      assert.strictEqual(lines.length, entries);
      assert.ok(lines.every((l) => l.length === 3), JSON.stringify(lines));
      assert.match(lines[0][0], /^− /);
      assert.ok(lines.some((l) => /POD-\d+/.test(l[1])), 'the order number in the note');
      if (lang === 'ar') assert.doesNotMatch(text, /·/, 'no «·» on the Arabic page');
      assert.deepStrictEqual(await mona.locator('.na-acts .btn').allTextContents(), lang === 'ar' ? ['طلباته', 'ضيف أو صحّح الرصيد', 'رابط تغيير كلمة المرور'] : ['Their orders', 'Add or correct credit', 'Password reset link']);
      // Someone without orders: no «طلباته».
      assert.strictEqual(await page.locator('#cu-list .cu-row', { hasText: 'Noha Samir' }).locator('[data-cu-orders]').count(), 0);
      assert.strictEqual(await overflow(page), 0);
      if (width < 1000) assert.deepStrictEqual(await small(page, '#tab-customers'), []);
      await shot(page, `customers-owner-${width < 1000 ? 'm360' : 'desk'}-${lang}`);

      if (lang === 'ar') {
        // The credit form: «نقّص الرصيد», the balance after saving, under zero refused.
        await mona.locator('[data-cu-credit]').click();
        await page.waitForSelector('dialog.cu-credit[open]');
        assert.strictEqual(plain(await page.textContent('dialog.cu-credit h3')), 'ضيف أو صحّح رصيد العميل ده');
        await page.waitForFunction((b) => new RegExp(`الرصيد دلوقتي ${b}\\s`).test(document.querySelector('dialog.cu-credit .cu-credit-who').textContent.replace(/[\u200e\u200f]/g, '')), AR(bal));
        assert.deepStrictEqual(await page.locator('dialog.cu-credit [data-cu-dir]').allTextContents(), ['زوّد الرصيد', 'نقّص الرصيد']);
        await page.click('dialog.cu-credit [data-cu-dir="off"]');
        await page.locator('#cu-credit-amount').pressSequentially('5');
        assert.strictEqual(await page.inputValue('#cu-credit-amount'), '٥');
        assert.match(plain(await page.textContent('dialog.cu-credit [data-cu-after]')), new RegExp(`الرصيد بعد الحفظ: ${AR(bal - 5)}\\s`));
        await page.fill('#cu-credit-note', 'خصم رسوم التحويل');
        if (width < 1000) assert.deepStrictEqual(await small(page, '#tab-customers'), []);
        await shot(page, `customers-owner-credit-${width < 1000 ? 'm360' : 'desk'}-ar`);
        await page.fill('#cu-credit-amount', '40');
        assert.match(plain(await page.textContent('dialog.cu-credit [data-cu-after]')), new RegExp(`ما ينفعش: الرصيد مش بينزل تحت الصفر\. أقصى مبلغ تنقّصه ${AR(bal)}\\s`));
        assert.strictEqual(await page.isDisabled('dialog.cu-credit [data-cu-save]'), true, 'Save greyed');
        await shot(page, `customers-owner-credit-toomuch-${width < 1000 ? 'm360' : 'desk'}-ar`);
        if (width === 1366) {
          await page.fill('#cu-credit-amount', '5');
          await page.click('dialog.cu-credit [data-cu-save]');
          await waitToast(page, /اتحفظ في محفظة العميل/);
          await page.waitForSelector('dialog.cu-credit', { state: 'detached' });
          assert.strictEqual(await balance(), 10);
          bal = 10;
          entries = 3;
          await page.waitForFunction(() => /المحفظة: ١٠/.test(document.querySelector('#cu-list').textContent.replace(/[\u200e\u200f]/g, '')));
          // Adding, with no reason: asked for one, nothing sent.
          await mona.locator('[data-cu-credit]').click();
          await page.locator('#cu-credit-amount').pressSequentially('5');
          assert.match(plain(await page.textContent('dialog.cu-credit [data-cu-after]')), /الرصيد بعد الحفظ: ١٥/);
          await page.click('dialog.cu-credit [data-cu-save]');
          assert.strictEqual(plain(await page.textContent('dialog.cu-credit .ask-form-msg')), 'اكتب السبب.');
          // "1,5": «قصدك ١٫٥٠ ج.م.؟» before anything is saved (QA #76); an amount changed since is asked about again;
          // the same amount saved again is the answer yes.
          await page.fill('#cu-credit-note', 'تعويض');
          await page.fill('#cu-credit-amount', '1,5');
          await page.click('dialog.cu-credit [data-cu-save]');
          assert.match(plain(await page.textContent('dialog.cu-credit .ask-form-msg')), /^قصدك ١٫٥٠\s?ج\.م\.؟ الفاصلة اتقرت علامة عشرية\. دوس «احفظ الرصيد» تاني/);
          assert.strictEqual(await balance(), 10, 'nothing saved before the answer');
          await page.fill('#cu-credit-amount', '2,5');
          assert.strictEqual(await page.isHidden('dialog.cu-credit .ask-form-msg'), true, 'the question goes when the amount changes');
          await page.click('dialog.cu-credit [data-cu-save]');
          assert.match(plain(await page.textContent('dialog.cu-credit .ask-form-msg')), /^قصدك ٢٫٥٠\s?ج\.م\.؟/);
          assert.strictEqual(await balance(), 10);
          await page.click('dialog.cu-credit [data-cu-save]');
          await page.waitForSelector('dialog.cu-credit', { state: 'detached' });
          assert.strictEqual(await balance(), 12.5, '"2,5" is 2.50, never 25');
          await page.waitForFunction(() => /المحفظة: ١٢٫٥/.test(document.querySelector('#cu-list').textContent.replace(/[\u200e\u200f]/g, '')));
          // (Taken off again the same way, so the rest of the walk sees the balance it expects.)
          await mona.locator('[data-cu-credit]').click();
          await page.click('dialog.cu-credit [data-cu-dir="off"]');
          await page.fill('#cu-credit-amount', '2,5');
          await page.fill('#cu-credit-note', 'تصحيح');
          await page.click('dialog.cu-credit [data-cu-save]');
          assert.match(plain(await page.textContent('dialog.cu-credit .ask-form-msg')), /^قصدك ٢٫٥٠\s?ج\.م\.؟/);
          await page.click('dialog.cu-credit [data-cu-save]');
          await page.waitForSelector('dialog.cu-credit', { state: 'detached' });
          assert.strictEqual(await balance(), 10);
          entries = 5;
          await page.waitForFunction(() => /المحفظة: ١٠\s/.test(document.querySelector('#cu-list').textContent.replace(/[\u200e\u200f]/g, '')));
        } else {
          await page.click('dialog.cu-credit [data-cu-cancel]');
        }
        // A number with no account: «دوّر عليه في كل الطلبات» opens All orders on it.
        await page.fill('#cu-q', '01033344455');
        await page.waitForSelector('#cu-list .na-empty');
        assert.match(plain(await page.textContent('#cu-list .na-empty')), /مفيش حساب بالرقم ده[\s\S]*هنا العملاء اللي عملوا حساب بس/);
        assert.strictEqual(plain(await page.textContent('#cu-count')), 'معروض ٠ من ٣');
        await shot(page, `customers-owner-notfound-${width < 1000 ? 'm360' : 'desk'}-ar`);
        await page.click('#cu-list [data-cu-in-orders]');
        await page.waitForSelector('#tab-orders', { state: 'visible' });
        assert.strictEqual(await page.inputValue('#of-q'), '01033344455');
        // «طلباته»: All orders on that customer.
        await goTab(page, 'customers');
        await page.fill('#cu-q', '');
        await page.waitForSelector(`#cu-list .cu-row:has-text("${MONA.name}") [data-cu-orders]`);
        await page.locator('#cu-list .cu-row', { hasText: MONA.name }).locator('[data-cu-orders]').click();
        await page.waitForSelector('#tab-orders', { state: 'visible' });
        assert.strictEqual(await page.inputValue('#of-q'), MONA.phone);
        await page.waitForSelector('#orders tr.order-row');
        assert.strictEqual(await overflow(page), 0);
      }
    } finally { await done(page, ctx, `owner customers ${lang} ${width}`); }
  }
});

test('Customer accounts, Finance reads wallets (no credit, no reset link); Operations: no amounts, no wallet', { timeout: 150000 }, async () => {
  for (const role of ['finance', 'operations']) {
    for (const [lang, width] of [['ar', 1366], ['en', 1366], ['ar', 360]]) {
      const { ctx, page } = await signIn(role, { lang, width });
      try {
        await goTab(page, 'customers');
        await page.waitForSelector('#cu-list .cu-row');
        assert.match(plain(await page.textContent('#cu-help')), lang === 'ar' ? /لو عميل نسي كلمة المرور: الإدارة هي اللي بتعمله رابط تغيير\.$/ : /Management makes them a reset link\.$/);
        const list = plain(await page.textContent('#cu-list'));
        assert.strictEqual(await page.locator('[data-cu-credit]').count(), 0, 'credit is Management\'s');
        assert.strictEqual(await page.locator('[data-cu-reset]').count(), 0, 'the reset link is Management\'s');
        const mona = page.locator('#cu-list .cu-row', { hasText: MONA.name });
        if (role === 'finance') {
          assert.match(plain(await mona.locator('.cu-wallet-h').textContent()), lang === 'ar' ? /المحفظة: ١٠/ : /Wallet: EGP\s?10/, 'Finance reads the wallet (decision 6)');
          assert.strictEqual(await mona.locator('.cu-wallet li').count(), 5); // (the two comma amounts of the test before: QA #76)
          assert.match(list, lang === 'ar' ? /ج\.م/ : /EGP/);
        } else {
          assert.strictEqual(await page.locator('#cu-list .cu-wallet').count(), 0, 'no wallet for Operations');
          assert.doesNotMatch(list, /EGP|ج\.م|NaN|undefined/, 'no amounts');
          assert.match(list, lang === 'ar' ? /طلب واحد، آخر طلب/ : /1 order · last order/);
        }
        assert.deepStrictEqual(await mona.locator('.na-acts .btn').allTextContents(), [lang === 'ar' ? 'طلباته' : 'Their orders']);
        assert.strictEqual(await overflow(page), 0);
        if (width < 1000) assert.deepStrictEqual(await small(page, '#tab-customers'), []);
        await shot(page, `customers-${role}-${width < 1000 ? 'm360' : 'desk'}-${lang}`);
      } finally { await done(page, ctx, `${role} customers ${lang} ${width}`); }
    }
  }
});
