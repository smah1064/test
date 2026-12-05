'use strict';

// Approvals / My requests in the dashboard's new layout (the approved redesign, QA #67 stage 5), on a real server
// with paying in advance on and a team made through the Team API (Management, Finance, Operations, Catalogue).
// The requests are made through the real API by the team: an expense, a new coupon, a courier cost, a transfer more
// than 5% over the amount due, cancelling an order; one expense is approved before the browser opens.
// - Management (#284, approved 4 Dec 2026): the purpose line, one chip row for the whole page «الكل · طلبات الفريق ·
//   مرتجعات · المخزن» with what waits in each, the team's requests oldest first under «طلبات الفريق», a card per
//   request with no «مستني» tag (who and role, when, what, the values, one line for a note, «وافق» and «ارفض»); the
//   chips show one part of the page; «وافق» applies it and the card stays with its result while the chips drop;
//   «ارفض» asks in the page first; the over-5% transfer says what approving does, and approving makes the order paid
//   with the extra in the customer's wallet; the decided ones folded at the bottom as «اللي اتقرر»; the empty states.
// - A team member: «طلباتي للموافقة» with «مستني», «اتوافق عليه», «اترفض», who decided and when, Management's note,
//   and «اسحب الطلب» (asked in the page); chips «مستنية / اتردّ عليها / الكل»; the two empty states.
// Arabic on a computer (1366 px) and a 360 px phone, English once: no browser boxes, no page errors, no sideways
// scroll, nothing to tap under 44 px on the phone. APV_SHOTS=<dir> saves screenshots there.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab, switchLang } = require('./helpers');

const SHOTS = process.env.APV_SHOTS || '';
let srv;
let browser;
let ownerToken;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const call = (url, method, body, token) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
const asOwner = (url, method = 'GET', body) => call(url, method, body, ownerToken)
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();

const PEOPLE = {
  sherif: { username: 'sherif', name: 'شريف', roles: ['owner'] },
  finance: { username: 'sara', name: 'سارة', roles: ['finance'] },
  operations: { username: 'ahmed', name: 'أحمد', roles: ['operations'] },
  catalogue: { username: 'karim', name: 'كريم', roles: ['catalogue'] },
};
const password = (who) => `${PEOPLE[who].username}-long-password`;
const tokens = {};
async function addMember(who) {
  const p = PEOPLE[who];
  const r = await asOwner('/api/admin/staff', 'POST', { name: p.name, username: p.username, roles: p.roles });
  const token = new URL(r.setupLink, srv.base).searchParams.get('setup');
  const done = await post('/api/admin/setup', { token, password: password(who) });
  assert.strictEqual(done.status, 200, await done.clone().text());
  tokens[who] = (await (await post('/api/admin/login', { username: p.username, password: password(who) })).json()).token;
}
const MONA = { name: 'منى علي', phone: '01012345678' };
async function placeOrder(customer) {
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const f of r.files) {
    const body = f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await png(2590, 1049) : await png(60, 72);
    await fetch(`${srv.base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
  }
  await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const proof = (await (await fetch(`${srv.base}/api/designs/${r.id}/proof`)).json()).proofHash;
  const o = await post('/api/orders', { customer: { ...customer, governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash: proof } }, payWith: 'wallet' });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}
/** A change by a team member that must wait for Management: its request's id. */
async function ask(who, url, method, body) {
  const r = await call(url, method, body, tokens[who]);
  assert.strictEqual(r.status, 202, `${method} ${url}: ${r.status} ${await r.clone().text()}`);
  return (await r.json()).approval.id;
}
const requests = async () => (await asOwner('/api/admin/approvals?status=all')).approvals;
const request = async (id) => (await requests()).find((a) => a.id === id);
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

const R = {}; // the requests' ids
let paidOrder;
let dueAmount;
let overAmount;

test.before(async () => {
  srv = await startServer({ prepayOnly: true });
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  for (const who of Object.keys(PEOPLE)) await addMember(who);
  paidOrder = await placeOrder(MONA);
  const other = await placeOrder({ name: 'يوسف إبراهيم', phone: '01155501234' });
  dueAmount = Number(paidOrder.payment.amount);
  overAmount = Math.ceil(dueAmount * 1.2);
  // (One a second apart is not needed: the list sorts by the moment each was sent, to the millisecond.)
  R.old = await ask('finance', '/api/admin/expenses', 'POST', { date: today(), amount: 300, category: 'equipment', description: 'صيانة المكبس' });
  await asOwner(`/api/admin/approvals/${R.old}/approve`, 'POST', {});
  R.ship = await ask('finance', '/api/admin/accounts/settings', 'PUT', { shippingCost: 60 });
  R.expense = await ask('finance', '/api/admin/expenses', 'POST', { date: today(), amount: 1200, category: 'marketing', description: 'إعلان إنستجرام' });
  R.coupon = await ask('finance', '/api/admin/coupons', 'POST', { code: 'SUMMER15', type: 'percent', value: 15, maxDiscount: 100, active: true });
  R.cancel = await ask('operations', `/api/admin/orders/${other.id}/cancel`, 'POST', { reason: 'العميل طلب الإلغاء بالتليفون' });
  R.pay = await ask('finance', `/api/admin/orders/${paidOrder.id}/payments`, 'POST', { amount: overAmount });
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function signIn(who, { lang = 'ar', width = 1366 } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.boxes = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  // (The browser's own confirm / prompt / alert boxes: none on this screen. Counted, and dismissed so nothing hangs.)
  page.on('dialog', (d) => { page.boxes.push(d.message()); d.dismiss().catch(() => {}); });
  await page.goto(`${srv.base}/admin`);
  if (who !== 'emergency') await page.fill('#username', PEOPLE[who].username);
  await page.fill('#password', who === 'emergency' ? 'secret' : password(who));
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  return { ctx, page };
}
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
/** Controls on screen (in the screen, an open question) shorter than 44 px. */
const small = (page) => page.evaluate(() => {
  const els = [...document.querySelectorAll('#tab-approvals :is(button, a.btn, input:not([type=hidden]), select, summary), dialog[open] :is(button, input:not([type=hidden]), select)')];
  return els.filter((el) => { const r = el.getBoundingClientRect(); return r.width && r.height && r.height < 44; })
    .map((el) => `${el.tagName.toLowerCase()}.${el.className}: ${Math.round(el.getBoundingClientRect().height)} "${(el.textContent || el.value || '').trim().slice(0, 30)}"`);
});
async function shot(page, name, full = true) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: full });
}
/** Text without the direction marks numbers, names and money carry (RLM, LRM, isolates). */
const plain = (s) => String(s == null ? '' : s).replace(/[\u200e\u200f\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim();
const text = async (page, sel) => plain(await page.textContent(sel));
const chips = (page) => page.$$eval('#tab-approvals .na-chip', (els) => els.map((e) => e.textContent.trim()));
/** Management's four chips once every count is known (the warehouse's come with its cards). */
const groupChips = async (page, want) => {
  await page.waitForFunction((n) => document.querySelectorAll('#tab-approvals [data-ap-group] small:not([hidden])').length === n, want.length).catch(() => {});
  assert.deepStrictEqual(await chips(page), want);
};
/** «اللي اتقرر» opened, and its cards (asked for when it opens) in. */
async function openDecided(page, wait) {
  await page.click('#tab-approvals [data-apv-fold="done"] > summary');
  await page.waitForSelector(`#tab-approvals [data-apv-fold="done"][open] ${String(wait).replace(/^#tab-approvals /, '')}`);
}
const cards = (page) => page.$$eval('#tab-approvals .apv-card', (els) => els.map((e) => `${e.dataset.ap}:${e.dataset.apSt}`));
const card = (id) => `#tab-approvals .apv-card[data-ap="${id}"]`;
async function openApprovals(page, wait = '.apv-card') {
  await goTab(page, 'approvals');
  await page.waitForSelector(`#tab-approvals ${wait}`);
}
async function done(page, ctx, label) {
  assert.deepStrictEqual(page.boxes, [], `${label}: no browser boxes`);
  assert.deepStrictEqual(page.errors, [], `${label}: no page errors`);
  await ctx.close();
}
const money = (n, lang = 'ar') => new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-EG', { style: 'currency', currency: 'EGP', minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(n);

test('Management, Arabic, computer: the list, «وافق», «ارفض» asks in the page first, the over-5% transfer', { timeout: 180000 }, async () => {
  const { ctx, page } = await signIn('sherif');
  try {
    assert.strictEqual(await text(page, '#ap-tab-label'), 'الموافقات');
    assert.strictEqual(await text(page, '#ap-count'), '٥', 'the menu counts what waits');
    await openApprovals(page);
    assert.strictEqual(await text(page, '#dash-title'), 'الموافقات');
    assert.strictEqual(await text(page, '#tab-approvals .apv-lead'), 'تعديلات الفريق على المنتجات والفلوس بتستنى هنا. مفيش حاجة بتتغير في الموقع غير لما الإدارة توافق.');
    await groupChips(page, ['الكل٥', 'طلبات الفريق٥', 'مرتجعات٠', 'المخزن٠']);
    assert.strictEqual(await page.getAttribute('#tab-approvals [data-ap-group="all"]', 'aria-pressed'), 'true', '«الكل» pressed on opening');
    assert.strictEqual(await page.locator('#tab-approvals [data-ap-view]').count(), 0, 'no «مستنية / الكل» on Management\'s page');
    assert.deepStrictEqual(await cards(page), [R.ship, R.expense, R.coupon, R.cancel, R.pay].map((id) => `${id}:pending`), 'the oldest first');
    assert.strictEqual(await text(page, '#tab-approvals [data-apv-sec="team"] > h2'), 'طلبات الفريق');
    assert.strictEqual(await page.locator('#tab-approvals .apv-card .na-tag').count(), 0, 'no «مستني» tag: everything here waits');
    // The chip row is first, right under the purpose line; «اللي اتقرر» is folded at the bottom, closed.
    assert.deepStrictEqual(await page.evaluate(() => {
      const top = (s) => document.querySelector(`#tab-approvals ${s}`).getBoundingClientRect().top;
      return [top('.apv-lead') < top('.apv-toolbar'), top('.apv-toolbar') < top('.apv-card'), top('.apv-card') < top('[data-apv-fold="done"]')];
    }), [true, true, true]);
    assert.strictEqual(await page.getAttribute('#tab-approvals [data-apv-fold="done"]', 'open'), null);
    assert.strictEqual(await text(page, '#tab-approvals [data-apv-fold="done"] > summary'), 'اللي اتقرر');
    // Nothing from the warehouse waits here: «للعلم بس» does not show, nor «مفيش حاجة مستنية موافقتك».
    assert.strictEqual(await page.locator('#tab-approvals [data-apv-fold="fyi"]:visible').count(), 0);
    assert.strictEqual(await page.locator('#tab-approvals [data-ap-empty]:visible').count(), 0);
    // The chips show one part of the page; nothing is asked again and nothing moves.
    await page.click('#tab-approvals [data-ap-group="returns"]');
    assert.strictEqual(await page.locator('#tab-approvals .apv-card:visible').count(), 0);
    assert.strictEqual(await text(page, '#tab-approvals [data-ap-empty="returns"]'), 'مفيش مرتجعات مستنية قرارك.');
    assert.strictEqual(await page.locator('#tab-approvals [data-apv-fold="done"]:visible').count(), 0, '«اللي اتقرر» goes with the team\'s requests');
    await page.click('#tab-approvals [data-ap-group="stock"]');
    assert.strictEqual(await text(page, '#tab-approvals [data-ap-empty="stock"]'), 'مفيش حاجة من المخزن مستنياك.');
    assert.strictEqual(await page.locator('#tab-approvals [data-ap-empty]:visible').count(), 1);
    await page.click('#tab-approvals [data-ap-group="team"]');
    assert.strictEqual(await page.locator('#tab-approvals .apv-card:visible').count(), 5);
    assert.strictEqual(await page.locator('#tab-approvals [data-apv-fold="done"]:visible').count(), 1);
    assert.strictEqual(await page.locator('#tab-approvals [data-ap-empty]:visible').count(), 0);
    assert.strictEqual(await page.getAttribute('#tab-approvals [data-ap-group="team"]', 'aria-pressed'), 'true');
    await page.click('#tab-approvals [data-ap-group="all"]');
    assert.strictEqual(await page.locator('#tab-approvals .apv-card:visible').count(), 5);

    // A card: who and their role, when, what, the values asked for, one line for a note, the two answers.
    const coupon = await text(page, card(R.coupon));
    assert.match(coupon, /^سارة الحسابات اتبعت [٠-٩]+ \S+، [٠-٩]+:[٠-٩]{2} [صم] كوبون جديد: SUMMER15/, coupon);
    assert.match(coupon, /الكود: ?SUMMER15.*النوع: ?نسبة خصم.*القيمة: ?١٥.*أقصى خصم: ?١٠٠.*شغال: ?أيوه/, coupon);
    assert.match(await text(page, card(R.cancel)), /^أحمد التشغيل اتبعت .*إلغاء طلب: إلغاء POD-\d+: العميل طلب الإلغاء بالتليفون/);
    assert.strictEqual(await page.locator(`${card(R.cancel)} .apv-ord`).getAttribute('dir'), 'ltr', 'an order number reads left to right');
    assert.doesNotMatch(await text(page, '#tab-approvals'), /[·#]/, 'no raised dot and no # on the Arabic page');
    assert.strictEqual(await page.locator('#tab-approvals textarea').count(), 0, 'the note is one line');
    const note = page.locator(`#ap-note-${R.coupon}`);
    assert.strictEqual(await note.evaluate((el) => `${el.tagName}:${el.type}`), 'INPUT:text');
    assert.strictEqual(await note.getAttribute('placeholder'), 'ملاحظة لـسارة (لو حابب)');
    assert.strictEqual(await page.locator('#tab-approvals [data-ap-act="approve"]').count(), 5);
    assert.strictEqual(await page.locator('#tab-approvals [data-ap-act="reject"]').count(), 5);
    assert.strictEqual(await page.locator('#tab-approvals [data-ap-act="cancel"]').count(), 0, 'Management does not withdraw');
    // (The note and the two answers sit on one line on a computer.)
    const line = await page.$$eval(`${card(R.coupon)} .apv-decide > *`, (els) => els.map((e) => Math.round(e.getBoundingClientRect().top + e.getBoundingClientRect().height / 2)));
    assert.ok(Math.max(...line) - Math.min(...line) <= 2, JSON.stringify(line));

    // The transfer more than 5% over the amount due says what approving will do.
    const pay = await text(page, `${card(R.pay)} .apv-pay`);
    // (The server sends the amount due and what would be extra: the line names it, and the card shows both amounts.)
    const over = Math.round((overAmount - dueAmount) * 100) / 100;
    assert.strictEqual(pay, plain(`${money(overAmount)} أكتر من المطلوب بأكتر من ٥٪: مش هيتحسب غير لما توافق. لو وافقت، الطلب يبقى مدفوع والـ${money(over)} الزيادة تتحفظ رصيد في محفظة العميل.`));
    const dl = await text(page, `${card(R.pay)} .apv-dl`);
    assert.ok(dl.includes(plain(`المطلوب: ${money(dueAmount)}`)) || dl.includes(plain(`المطلوب:${money(dueAmount)}`)), dl);
    assert.ok(dl.includes(plain(money(overAmount))), dl);
    // The request says how much, for which order, left to right and with no «#».
    assert.ok(plain(await text(page, `${card(R.pay)} .apv-sum`)).includes(plain(`${money(overAmount)} للطلب ${paidOrder.number}`)), await text(page, `${card(R.pay)} .apv-sum`));
    assert.strictEqual(await page.locator('#tab-approvals .apv-pay').count(), 1, 'only on the transfer');
    assert.strictEqual(await overflow(page), 0);
    await shot(page, 'management-1366-ar');

    // «وافق»: applied at once, the card stays with its result until the screen is opened again.
    await page.click(`${card(R.coupon)} [data-ap-act="approve"]`);
    await page.waitForSelector(`${card(R.coupon)}[data-ap-st="approved"]`);
    assert.strictEqual(await text(page, `${card(R.coupon)} .apv-msg`), 'تمام: التعديل اتنفذ وظاهر دلوقتي.');
    assert.match(await text(page, `${card(R.coupon)} .apv-decided`), /^اتوافق عليه من شريف، [٠-٩]+ \S+، [٠-٩]+:[٠-٩]{2} [صم]$/);
    assert.strictEqual(await page.locator(`${card(R.coupon)} [data-ap-act]`).count(), 0);
    assert.strictEqual(await text(page, `${card(R.coupon)} .na-tag`), 'اتوافق عليه', 'a decided one keeps its tag');
    assert.deepStrictEqual(await cards(page), [`${R.ship}:pending`, `${R.expense}:pending`, `${R.coupon}:approved`, `${R.cancel}:pending`, `${R.pay}:pending`], 'it stays where it was');
    assert.deepStrictEqual(await chips(page), ['الكل٤', 'طلبات الفريق٤', 'مرتجعات٠', 'المخزن٠']);
    assert.strictEqual(await text(page, '#ap-count'), '٤');
    assert.ok((await asOwner('/api/admin/coupons')).coupons.some((c) => c.code === 'SUMMER15'), 'the coupon exists now');

    // «ارفض» asks first, in the page; «لا، سيبه» leaves the request as it was.
    await page.fill(`#ap-note-${R.ship}`, 'استني لما نتفق مع شركة الشحن الجديدة.');
    await page.click(`${card(R.ship)} [data-ap-act="reject"]`);
    await page.waitForSelector('dialog.cc-ask[open]');
    assert.strictEqual(await text(page, 'dialog.cc-ask h3'), 'ترفض الطلب ده؟');
    assert.match(await text(page, 'dialog.cc-ask .cc-ask-text'), /^«تكلفة الشحن \(الحسابات\): تكلفة الشحن .*» من سارة\. مفيش حاجة هتتغير، وهيشوف إنه اترفض مع ملاحظتك\.$/);
    assert.deepStrictEqual(await page.$$eval('dialog.cc-ask .ask-form-btns .btn', (els) => els.map((e) => e.textContent.trim())), ['لا، سيبه', 'ارفض الطلب']);
    await shot(page, 'management-1366-ar-refuse', false);
    await page.click('dialog.cc-ask [data-cc-ask="no"]');
    await page.waitForSelector('dialog.cc-ask', { state: 'detached' });
    assert.strictEqual((await request(R.ship)).status, 'pending', 'nothing was sent');
    assert.strictEqual(await page.inputValue(`#ap-note-${R.ship}`), 'استني لما نتفق مع شركة الشحن الجديدة.', 'the note typed is still there');
    await page.click(`${card(R.ship)} [data-ap-act="reject"]`);
    await page.click('dialog.cc-ask[open] [data-cc-ask="ok"]');
    await page.waitForSelector(`${card(R.ship)}[data-ap-st="rejected"]`);
    assert.strictEqual(await text(page, `${card(R.ship)} .apv-msg`), 'اترفض، ومفيش حاجة اتغيرت.');
    assert.strictEqual(await text(page, `${card(R.ship)} .apv-reply`), 'رد الإدارة: استني لما نتفق مع شركة الشحن الجديدة.');
    const refused = await request(R.ship);
    assert.deepStrictEqual([refused.status, refused.note, refused.decidedBy.name], ['rejected', 'استني لما نتفق مع شركة الشحن الجديدة.', 'شريف']);
    assert.deepStrictEqual(await chips(page), ['الكل٣', 'طلبات الفريق٣', 'مرتجعات٠', 'المخزن٠']);

    // Approving the transfer: the order is paid and what is over the amount due is the customer's credit.
    await page.click(`${card(R.pay)} [data-ap-act="approve"]`);
    await page.waitForSelector(`${card(R.pay)}[data-ap-st="approved"]`);
    const extra = Math.round((overAmount - dueAmount) * 100) / 100;
    assert.strictEqual(await text(page, `${card(R.pay)} .apv-msg`), plain(`تمام: الطلب بقى مدفوع، والـ${money(extra)} الزيادة اتحفظت في محفظة العميل.`));
    assert.strictEqual(await page.locator('#tab-approvals .apv-pay').count(), 0, 'decided: the warning is gone');
    assert.strictEqual((await asOwner(`/api/admin/wallets/${MONA.phone}`)).balance, extra);
    assert.strictEqual(await text(page, '#ap-count'), '٢');

    // «اللي اتقرر»: the decided ones, asked for when it is opened; the ones decided here stay above, where they were.
    await openDecided(page, card(R.old));
    assert.deepStrictEqual(await page.$$eval('#tab-approvals [data-apv-fold="done"] .apv-card', (els) => els.map((e) => `${e.dataset.ap}:${e.dataset.apSt}`)), [`${R.old}:approved`]);
    assert.deepStrictEqual(await cards(page), [`${R.ship}:rejected`, `${R.expense}:pending`, `${R.coupon}:approved`, `${R.cancel}:pending`, `${R.pay}:approved`, `${R.old}:approved`]);
    assert.match(await text(page, card(R.old)), /^اتوافق عليه سارة الحسابات اتبعت .*مصروف جديد: .*اتوافق عليه من الإدارة، /, 'decided with the shared password: «الإدارة»');
    assert.match(await text(page, card(R.ship)), /^اترفض سارة الحسابات .*اترفض من شريف، .*رد الإدارة: استني/);
    assert.deepStrictEqual(await chips(page), ['الكل٢', 'طلبات الفريق٢', 'مرتجعات٠', 'المخزن٠']);
    assert.strictEqual(await page.getAttribute('#tab-approvals [data-ap-group="all"]', 'aria-pressed'), 'true');
    assert.strictEqual(await overflow(page), 0);
    await shot(page, 'management-1366-ar-all');

    // Opened again: what was decided here goes into «اللي اتقرر» (newest first); the page opens on what waits.
    await goTab(page, 'today');
    // (Before it was opened again, the refused one sat with the team's requests; now it is in «اللي اتقرر», still open.)
    await openApprovals(page, `[data-apv-fold="done"] .apv-card[data-ap="${R.ship}"]`);
    assert.deepStrictEqual(await page.$$eval('#tab-approvals [data-apv-sec="team"] .apv-card', (els) => els.map((e) => e.dataset.ap)), [R.expense, R.cancel]);
    assert.deepStrictEqual(await page.$$eval('#tab-approvals [data-apv-fold="done"] .apv-card', (els) => els.map((e) => e.dataset.ap)), [R.pay, R.coupon, R.ship, R.old], 'the newest first');
  } finally {
    await done(page, ctx, 'Management, Arabic, computer');
  }
});

test('Management, Arabic, 360 px phone: the cards, the question, nothing sticking out, 44 px to tap', { timeout: 180000 }, async () => {
  const { ctx, page } = await signIn('sherif', { width: 360 });
  try {
    await openApprovals(page);
    await groupChips(page, ['الكل٢', 'طلبات الفريق٢', 'مرتجعات٠', 'المخزن٠']);
    assert.deepStrictEqual(await cards(page), [`${R.expense}:pending`, `${R.cancel}:pending`]);
    assert.strictEqual(await overflow(page), 0);
    assert.deepStrictEqual(await small(page), []);
    // (The chip row is one line, scrolling sideways inside itself if it must; the page never does.)
    assert.strictEqual(new Set(await page.$$eval('#tab-approvals .na-chip', (els) => els.map((e) => Math.round(e.getBoundingClientRect().top)))).size, 1);
    // (The first request starts on the first screen.)
    assert.ok(await page.evaluate(() => document.querySelector('#tab-approvals .apv-card').getBoundingClientRect().top < innerHeight), 'the first request on the first screen');
    // (The note takes the card's width, the two answers share the line under it.)
    const boxes = await page.$$eval(`${card(R.expense)} .apv-decide > *`, (els) => els.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.width)]; }));
    assert.ok(boxes[1][0] > boxes[0][0] && boxes[1][0] === boxes[2][0] && Math.abs(boxes[1][1] - boxes[2][1]) <= 2, JSON.stringify(boxes));
    // (The bar at the bottom of the phone does not cover the last card.)
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    const gap = await page.evaluate(() => {
      const last = [...document.querySelectorAll('#tab-approvals .apv-card')].pop().getBoundingClientRect();
      return Math.round(document.getElementById('na-bottom').getBoundingClientRect().top - last.bottom);
    });
    assert.ok(gap >= 0, `the last card ends ${gap} px above the bottom bar`);
    await shot(page, 'management-360-ar');

    await page.click(`${card(R.expense)} [data-ap-act="reject"]`);
    await page.waitForSelector('dialog.cc-ask[open]');
    assert.match(await text(page, 'dialog.cc-ask .cc-ask-text'), /^«مصروف جديد: .*» من سارة\. مفيش حاجة هتتغير، وهيشوف إنه اترفض\.$/, 'no note typed: none promised');
    assert.doesNotMatch(await text(page, 'dialog.cc-ask .cc-ask-text'), /[·—]/);
    assert.deepStrictEqual(await small(page), []);
    assert.strictEqual(await overflow(page), 0);
    await shot(page, 'management-360-ar-refuse', false);
    await page.keyboard.press('Escape');
    await page.waitForSelector('dialog.cc-ask', { state: 'detached' });
    assert.strictEqual((await request(R.expense)).status, 'pending');

    await openDecided(page, card(R.ship));
    assert.strictEqual(await overflow(page), 0);
    assert.deepStrictEqual(await small(page), []);
    await shot(page, 'management-360-ar-all');
  } finally {
    await done(page, ctx, 'Management, Arabic, phone');
  }
});

test('A team member, Arabic, phone then computer: «طلباتي للموافقة», the three states, the chips, «اسحب الطلب»', { timeout: 180000 }, async () => {
  let { ctx, page } = await signIn('finance', { width: 360 });
  try {
    await openApprovals(page);
    assert.strictEqual(await text(page, '#dash-title'), 'طلباتي للموافقة');
    assert.deepStrictEqual(await chips(page), ['مستنية١', 'اتردّ عليها٤', 'الكل']);
    assert.strictEqual(await overflow(page), 0);
    assert.deepStrictEqual(await small(page), []);
    await shot(page, 'mine-360-ar');
    // The question, on the phone; Esc leaves the request.
    await page.click(`${card(R.expense)} [data-ap-act="cancel"]`);
    await page.waitForSelector('dialog.cc-ask[open]');
    assert.deepStrictEqual(await small(page), []);
    assert.strictEqual(await overflow(page), 0);
    await page.click('dialog.cc-ask [data-cc-ask="no"]');
    await page.waitForSelector('dialog.cc-ask', { state: 'detached' });
    assert.strictEqual((await request(R.expense)).status, 'pending');
  } finally {
    await done(page, ctx, 'Finance, Arabic, phone');
  }

  ({ ctx, page } = await signIn('finance'));
  try {
    assert.strictEqual(await text(page, '#ap-tab-label'), 'طلباتي للموافقة');
    assert.strictEqual(await text(page, '#ap-count'), '١', 'their own waiting request');
    await openApprovals(page);
    assert.strictEqual(await text(page, '#tab-approvals .apv-lead'), 'تعديلاتك اللي محتاجة موافقة الإدارة: كل طلب وحصل فيه إيه.');
    assert.deepStrictEqual(await chips(page), ['مستنية١', 'اتردّ عليها٤', 'الكل']);
    assert.strictEqual(await page.getAttribute('#tab-approvals [data-ap-view="all"]', 'aria-pressed'), 'true', 'everything first');
    // Their own only (not Operations' request), the waiting one first; no names, nothing to approve.
    assert.deepStrictEqual(await cards(page), [`${R.expense}:pending`, `${R.pay}:approved`, `${R.coupon}:approved`, `${R.ship}:rejected`, `${R.old}:approved`]);
    assert.strictEqual(await page.locator('#tab-approvals :is([data-ap-act="approve"], [data-ap-act="reject"], [data-ap-note])').count(), 0);
    assert.match(await text(page, card(R.expense)), /^مستني اتبعت [٠-٩]+ \S+، [٠-٩]+:[٠-٩]{2} [صم] مصروف جديد: .*إعلان إنستجرام.*المبلغ: ?١[٬,]?٢٠٠.*اسحب الطلب$/);
    assert.match(await text(page, card(R.coupon)), /^اتوافق عليه اتبعت .*كوبون جديد: SUMMER15.*اتوافق عليه من شريف، [٠-٩]+ \S+، [٠-٩]+:[٠-٩]{2} [صم]$/);
    assert.match(await text(page, card(R.ship)), /^اترفض اتبعت .*اترفض من شريف، [٠-٩]+ \S+، [٠-٩]+:[٠-٩]{2} [صم] رد الإدارة: استني لما نتفق مع شركة الشحن الجديدة\.$/);
    assert.strictEqual(await page.locator('#tab-approvals [data-ap-act="cancel"]').count(), 1, '«اسحب الطلب» only on the one still waiting');
    assert.doesNotMatch(await text(page, '#tab-approvals'), /[·#]/);
    assert.strictEqual(await overflow(page), 0);
    await shot(page, 'mine-1366-ar');

    // The chips sort their own list.
    await page.click('#tab-approvals [data-ap-view="done"]');
    assert.deepStrictEqual(await cards(page), [`${R.pay}:approved`, `${R.coupon}:approved`, `${R.ship}:rejected`, `${R.old}:approved`]);
    await page.click('#tab-approvals [data-ap-view="pending"]');
    assert.deepStrictEqual(await cards(page), [`${R.expense}:pending`]);

    // «اسحب الطلب» asks in the page; «لا، سيبه» keeps it, «اسحب الطلب» takes it back.
    await page.click(`${card(R.expense)} [data-ap-act="cancel"]`);
    await page.waitForSelector('dialog.cc-ask[open]');
    assert.strictEqual(await text(page, 'dialog.cc-ask h3'), 'تسحب الطلب ده؟');
    assert.match(await text(page, 'dialog.cc-ask .cc-ask-text'), /^«مصروف جديد: .*إعلان إنستجرام»\. التعديل مش هيتعمل، والإدارة مش هتشوفه\.$/);
    assert.deepStrictEqual(await page.$$eval('dialog.cc-ask .ask-form-btns .btn', (els) => els.map((e) => e.textContent.trim())), ['لا، سيبه', 'اسحب الطلب']);
    await shot(page, 'mine-1366-ar-withdraw', false);
    await page.click('dialog.cc-ask [data-cc-ask="no"]');
    await page.waitForSelector('dialog.cc-ask', { state: 'detached' });
    assert.strictEqual((await request(R.expense)).status, 'pending');
    await page.click(`${card(R.expense)} [data-ap-act="cancel"]`);
    await page.click('dialog.cc-ask[open] [data-cc-ask="ok"]');
    await page.waitForSelector(`${card(R.expense)}[data-ap-st="cancelled"]`);
    assert.strictEqual(await text(page, `${card(R.expense)} .na-tag`), 'اتسحب');
    assert.strictEqual(await text(page, `${card(R.expense)} .apv-msg`), 'الطلب اتسحب.');
    assert.match(await text(page, `${card(R.expense)} .apv-decided`), /^اتسحب، [٠-٩]+ \S+، [٠-٩]+:[٠-٩]{2} [صم]$/);
    assert.strictEqual((await request(R.expense)).status, 'cancelled');
    assert.strictEqual(await page.isHidden('#ap-count'), true, 'nothing of theirs waits now');
    assert.deepStrictEqual(await chips(page), ['مستنية٠', 'اتردّ عليها٥', 'الكل']);

    // Nothing in this state: said so, with the way out.
    await page.click('#tab-approvals [data-ap-view="all"]');
    await page.click('#tab-approvals [data-ap-view="pending"]');
    await page.waitForSelector('#tab-approvals [data-ap-empty="filter"]');
    assert.strictEqual(await text(page, '#tab-approvals .apv-empty'), 'مفيش طلبات بالحالة دي جرّب «الكل».');
    await shot(page, 'mine-1366-ar-none-waiting');
  } finally {
    await done(page, ctx, 'Finance, Arabic, computer');
  }
});

test('A team member who sent nothing: the friendly empty state, on a computer and a phone', { timeout: 120000 }, async () => {
  for (const width of [1366, 360]) {
    const { ctx, page } = await signIn('catalogue', { width });
    try {
      await openApprovals(page, '.apv-empty');
      assert.strictEqual(await text(page, '#tab-approvals .apv-empty'), 'لسه ما بعتش أي تعديل للموافقة لما تغيّر حاجة محتاجة موافقة الإدارة هتلاقيها هنا، وهتعرف اتوافق عليها ولا لأ.');
      assert.deepStrictEqual(await chips(page), ['مستنية٠', 'اتردّ عليها٠', 'الكل']);
      assert.strictEqual(await page.locator('#tab-approvals .apv-card').count(), 0);
      assert.strictEqual(await overflow(page), 0);
      if (width < 1000) assert.deepStrictEqual(await small(page), []);
      await shot(page, `mine-${width}-ar-empty`);
    } finally {
      await done(page, ctx, `Catalogue, Arabic, ${width}`);
    }
  }
});

test('Management, English, the shared password: the same screen in English, the last request, the empty state in both languages', { timeout: 180000 }, async () => {
  const { ctx, page } = await signIn('emergency', { lang: 'en' });
  try {
    assert.strictEqual(await text(page, '#ap-tab-label'), 'Approvals');
    assert.strictEqual(await text(page, '#ap-count'), '1');
    await openApprovals(page);
    assert.strictEqual(await text(page, '#tab-approvals .apv-lead'), 'The team’s changes to products and money wait here. Nothing changes on the site until Management approves.');
    await groupChips(page, ['All1', 'Team requests1', 'Returns0', 'Warehouse0']);
    assert.strictEqual(await text(page, '#tab-approvals [data-apv-sec="team"] > h2'), 'Team requests');
    assert.deepStrictEqual(await cards(page), [`${R.cancel}:pending`]);
    assert.match(await text(page, card(R.cancel)), /^أحمد Operations Sent \d+ \w+ · \d+:\d{2} (am|pm) Cancel an order: cancel POD-\d+: العميل طلب الإلغاء بالتليفون reason: ?العميل طلب الإلغاء بالتليفون/);
    assert.strictEqual(await page.getAttribute(`#ap-note-${R.cancel}`, 'placeholder'), 'A note for أحمد (optional)');
    assert.deepStrictEqual(await page.$$eval(`${card(R.cancel)} .apv-decide .btn`, (els) => els.map((e) => e.textContent.trim())), ['Approve', 'Reject']);
    assert.strictEqual(await overflow(page), 0);
    await shot(page, 'management-1366-en');

    // The question in English; then the request is refused with a note.
    await page.fill(`#ap-note-${R.cancel}`, 'Call the customer first');
    await page.click(`${card(R.cancel)} [data-ap-act="reject"]`);
    await page.waitForSelector('dialog.cc-ask[open]');
    assert.strictEqual(await text(page, 'dialog.cc-ask h3'), 'Reject this request?');
    assert.match(await text(page, 'dialog.cc-ask .cc-ask-text'), /^“Cancel an order: cancel POD-\d+: .*” from أحمد\. Nothing changes, and they will see it was rejected, with your note\.$/);
    assert.deepStrictEqual(await page.$$eval('dialog.cc-ask .ask-form-btns .btn', (els) => els.map((e) => e.textContent.trim())), ['No, leave it', 'Reject the request']);
    await page.click('dialog.cc-ask[open] [data-cc-ask="ok"]');
    await page.waitForSelector(`${card(R.cancel)}[data-ap-st="rejected"]`);
    assert.strictEqual(await text(page, `${card(R.cancel)} .apv-msg`), 'Rejected: nothing was changed.');
    assert.match(await text(page, `${card(R.cancel)} .apv-decided`), /^Rejected by Management · \d+ \w+ · \d+:\d{2} (am|pm)$/, 'the shared password reads "Management"');
    assert.strictEqual(await text(page, `${card(R.cancel)} .apv-reply`), 'Management’s note: Call the customer first');
    assert.strictEqual(await page.isHidden('#ap-count'), true);

    // «اللي اتقرر» in English: who decided and when.
    assert.strictEqual(await text(page, '#tab-approvals [data-apv-fold="done"] > summary'), 'Decided');
    await openDecided(page, card(R.coupon));
    assert.match(await text(page, card(R.coupon)), /^Approved سارة Finance Sent .*New coupon: SUMMER15.*code: ?SUMMER15.*type: ?percent off.*Approved by شريف · \d+ \w+ · \d+:\d{2} (am|pm)$/);
    assert.match(await text(page, card(R.expense)), /^Withdrawn سارة Finance Sent .*Withdrawn · \d+ \w+ · \d+:\d{2} (am|pm)$/);
    await shot(page, 'management-1366-en-all');

    // Nothing waiting: the friendly empty state, with «اللي اتقرر» still under it; a chip with nothing in it says so
    // in one line; the language switches without a reload.
    await goTab(page, 'today');
    await openApprovals(page, '[data-ap-empty="pending"]');
    assert.strictEqual(await page.getAttribute('#tab-approvals [data-ap-group="all"]', 'aria-pressed'), 'true');
    assert.strictEqual(await text(page, '#tab-approvals [data-ap-empty="pending"]'), 'Nothing is waiting for your approval Any change the team makes to products or money shows here, and happens only after you approve.');
    await groupChips(page, ['All0', 'Team requests0', 'Returns0', 'Warehouse0']);
    assert.strictEqual(await page.locator('#tab-approvals [data-apv-sec="team"]:visible').count(), 0);
    assert.strictEqual(await page.locator('#tab-approvals [data-apv-fold="done"]:visible').count(), 1, '«اللي اتقرر» still shows under it');
    await page.click('#tab-approvals [data-ap-group="team"]');
    assert.strictEqual(await text(page, '#tab-approvals [data-ap-empty="team"]'), 'No team requests waiting. Requests the team sends show here.');
    assert.strictEqual(await page.locator('#tab-approvals [data-ap-empty]:visible').count(), 1);
    await page.click('#tab-approvals [data-ap-group="all"]');
    await switchLang(page);
    await page.waitForFunction(() => document.documentElement.lang === 'ar');
    assert.strictEqual(await text(page, '#tab-approvals [data-ap-empty="pending"]'), 'مفيش حاجة مستنية موافقتك أي تعديل من الفريق على المنتجات أو الفلوس هيظهر هنا، ومش هيتنفذ غير لما توافق.');
    await groupChips(page, ['الكل٠', 'طلبات الفريق٠', 'مرتجعات٠', 'المخزن٠']);
    assert.strictEqual(await overflow(page), 0);
    await shot(page, 'management-1366-ar-empty');
  } finally {
    await done(page, ctx, 'Management, English');
  }

  // The same empty state on the phone.
  const phone = await signIn('sherif', { width: 360 });
  try {
    await openApprovals(phone.page, '[data-ap-empty="pending"]');
    assert.strictEqual(await overflow(phone.page), 0);
    assert.deepStrictEqual(await small(phone.page), []);
    await shot(phone.page, 'management-360-ar-empty');
  } finally {
    await done(phone.page, phone.ctx, 'Management, Arabic, phone, empty');
  }
});

test('What the server may send is shown safely: old values, the transfer’s amounts, a request that failed, typed text', { timeout: 120000 }, async () => {
  const { ctx, page } = await signIn('sherif');
  const SARA = { id: 'u-sara', name: 'سارة' };
  let list = [
    // (The amount due and what is over it: the card says both, and what approving does with the extra.)
    { id: 'p1', at: '2026-11-29T06:03:00Z', by: SARA, roles: ['finance'], action: 'POST /api/admin/orders/:orderId/payments', summary: { en: 'Recorded a payment: EGP 350 for order #POD-1015', ar: 'سجّل دفعة: 350 ج.م. للطلب \u2066#POD-1015\u2069' }, details: { amount: 350 }, changes: [{ field: { en: 'amount', ar: 'المبلغ' }, value: { en: '350', ar: '350' } }], pay: { due: 325, amount: 350, extra: 25 }, method: 'POST', path: '/api/admin/orders/o1/payments', status: 'pending' },
    // (The old value next to the new one.)
    { id: 'p2', at: '2026-11-29T06:02:00Z', by: SARA, roles: ['finance'], action: 'PUT /api/admin/accounts/settings', summary: { en: 'Shipping cost (accounts): shipping cost EGP 60', ar: 'تكلفة الشحن (الحسابات): تكلفة الشحن 60 ج.م.' }, changes: [{ field: { en: 'shipping cost', ar: 'تكلفة الشحن' }, value: { en: 'EGP 60', ar: '60 ج.م.' }, from: { en: 'EGP 45', ar: '45 ج.م.' } }], changedSince: true, method: 'PUT', path: '/api/admin/accounts/settings', status: 'pending' },
    // (Approved, but it could not be applied: the reason, and it can be approved again or refused.)
    { id: 'p3', at: '2026-11-29T06:01:00Z', by: { id: 'u-x', name: '<img src=x onerror="window.hacked=1">' }, roles: ['catalogue'], action: 'PUT /api/admin/catalog/:id', summary: { en: 'Edit a product: <b>Mug</b> — name · colours', ar: 'تعديل منتج: <b>المج</b> — الاسم · الألوان' }, changes: [{ field: { en: 'name', ar: 'الاسم' }, value: { en: '<script>window.hacked=2</script>', ar: '<script>window.hacked=2</script>' } }], method: 'PUT', path: '/api/admin/catalog/mug', status: 'failed', decidedBy: { id: 'owner', name: 'owner' }, decidedAt: '2026-11-29T07:00:00Z', error: { en: 'Product not found', ar: 'المنتج مش موجود' }, note: 'جرّب تاني' },
  ];
  await ctx.route('**/api/admin/approvals?*', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ approvals: list }) }));
  try {
    await openApprovals(page);
    assert.deepStrictEqual(await cards(page), ['p3:failed', 'p2:pending', 'p1:pending'], 'the oldest first');
    assert.strictEqual(await text(page, `${card('p3')} .na-tag`), 'اتوافق عليه وما اتنفذش', 'another state keeps its tag');
    assert.strictEqual(await page.locator(`${card('p1')} .na-tag`).count(), 0);
    assert.match(await text(page, card('p1')), /سجّل دفعة: ٣٥٠ ج\.م\. للطلب POD-1015 المطلوب: ?٣٢٥ ج\.م\. المبلغ اللي وصل: ?٣٥٠ ج\.م\. ٣٥٠ ج\.م\. أكتر من المطلوب بأكتر من ٥٪: مش هيتحسب غير لما توافق\. لو وافقت، الطلب يبقى مدفوع والـ٢٥ ج\.م\. الزيادة تتحفظ رصيد في محفظة العميل\./);
    assert.strictEqual(await page.locator(`${card('p1')} .apv-dl dt`).count(), 2, 'the amount is not said a third time');
    assert.match(await text(page, `${card('p2')} .apv-dl`), /^تكلفة الشحن: ?٤٥ ج\.م\. ← ٦٠ ج\.م\.$/);
    assert.match(await text(page, `${card('p2')} .apv-changed`), /^اتغير بعد ما الطلب ده اتبعت/);
    const failed = await text(page, card('p3'));
    assert.match(failed, /^اتوافق عليه وما اتنفذش <img src=x onerror="window\.hacked=1"> المنتجات والتصميمات اتبعت .*تعديل منتج: <b>المج<\/b>، الاسم، الألوان الاسم: ?<script>window\.hacked=2<\/script>/, failed);
    assert.match(failed, /اتوافق عليه وما اتنفذش من الإدارة، ٢٩ نوفمبر(?: ٢٠٢٦)?، ٩:٠٠ ص رد الإدارة: جرّب تاني السبب: المنتج مش موجود/, failed);
    assert.strictEqual(await page.locator(`${card('p3')} [data-ap-act]`).count(), 2, 'it can be approved again or refused');
    assert.strictEqual(await page.locator('#tab-approvals .apv-card :is(img, script, b:not([dir]))').count(), 0, 'typed text stays text');
    assert.strictEqual(await page.evaluate(() => window.hacked), undefined);
    assert.strictEqual(await overflow(page), 0);
    await shot(page, 'management-1366-ar-server-extras');

    // Nothing decided yet: «اللي اتقرر» says so.
    list = [];
    await openDecided(page, '[data-ap-empty="all"]');
    assert.strictEqual(await text(page, '#tab-approvals [data-ap-empty="all"]'), 'لسه مفيش طلبات طلبات الفريق اللي وافقت عليها أو رفضتها هتفضل هنا.');
  } finally {
    await done(page, ctx, 'Management, Arabic, what the server may send');
  }
});
