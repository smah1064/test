'use strict';

// Coupons and Customer accounts in the dashboard's new layout (owner's approved redesign, QA #67 stage 3):
// public/js/admin-coupons.js (a coupon's state and the three chips, number boxes in the page's digits, the in-page
// question), public/js/admin-customers.js (the credit form's check, the day words), the screens' places in admin.html
// and admin.js, and their words (public/js/i18n.js). The screens themselves: test/e2e/coupons-customers.e2e.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
const HTML = read('admin.html');
const ADMIN = read('js/admin.js');

function load(file, extra = {}) {
  const window = { POD_STRINGS: {}, ...extra };
  vm.runInNewContext(read(file), { window, Intl, Date, Math, Number, String, Array, Promise, Set, Map, Object, JSON, RegExp, ...extra });
  return window;
}
const C = load('js/admin-coupons.js').AdminCoupons;
const AMOUNT = (() => { const root = {}; vm.runInNewContext(read('js/amount-text.js'), { self: root, window: root, globalThis: root }); return root.POD_AMOUNT; })();
const CU = load('js/admin-customers.js', { POD_AMOUNT: AMOUNT }).AdminCustomers;
const S = (() => { const window = {}; vm.runInNewContext(read('js/i18n.js'), { window }); return window.POD_STRINGS; })();

test('a coupon\'s state: paused, ended (on the shop\'s day), used up, active', () => {
  const today = '2026-11-29';
  assert.strictEqual(C.state({ active: false, endsOn: '2026-01-01' }, today), 'paused');
  assert.strictEqual(C.state({ active: true, endsOn: '2026-11-28' }, today), 'expired');
  assert.strictEqual(C.state({ active: true, endsOn: '2026-11-29' }, today), 'live', 'its last day is still on');
  assert.strictEqual(C.state({ active: true, maxUses: 2, uses: 2 }, today), 'usedUp');
  assert.strictEqual(C.state({ active: true, maxUses: 2, uses: 1 }, today), 'live');
  assert.strictEqual(C.state({ active: true }, today), 'live');
});

test('the chips «الكل / شغالة / متوقفة أو منتهية»: counts and which rows each shows', () => {
  const today = '2026-11-29';
  const list = [{ active: true }, { active: false }, { active: true, endsOn: '2026-11-01' }, { active: true, maxUses: 1, uses: 1 }, { active: true }];
  assert.deepStrictEqual(Object.assign({}, C.counts(list, today)), { all: 5, live: 2, later: 0, off: 3 });
  assert.deepStrictEqual(Array.from(C.CHIPS), ['all', 'live', 'later', 'off']);
  assert.deepStrictEqual(Array.from(C.chipsFor(C.counts(list, today))), ['all', 'live', 'off'], 'no coupon waits to start: three chips');
  for (const s of ['live', 'paused', 'expired', 'usedUp']) assert.strictEqual(C.inChip('all', s), true);
  assert.deepStrictEqual(['live', 'paused', 'expired', 'usedUp'].filter((s) => C.inChip('live', s)), ['live']);
  assert.deepStrictEqual(['live', 'paused', 'expired', 'usedUp'].filter((s) => C.inChip('off', s)), ['paused', 'expired', 'usedUp']);
});

test('a team member\'s new coupon waiting for Management is told apart from a change to one', () => {
  assert.strictEqual(C.isNewCouponRequest({ method: 'POST', path: '/api/admin/coupons', status: 'pending' }), true);
  assert.strictEqual(C.isNewCouponRequest({ method: 'POST', path: '/api/admin/coupons?x=1', status: 'pending' }), true);
  assert.strictEqual(C.isNewCouponRequest({ method: 'PUT', path: '/api/admin/coupons/abc', status: 'pending' }), false);
  assert.strictEqual(C.isNewCouponRequest({ method: 'DELETE', path: '/api/admin/coupons/abc', status: 'pending' }), false);
  assert.strictEqual(C.isNewCouponRequest({ method: 'POST', path: '/api/admin/expenses', status: 'pending' }), false);
});

test('number boxes show the page\'s digits (Arabic ones on the Arabic page), and are read the same', () => {
  assert.strictEqual(C.pageDigits('150', 'ar'), '١٥٠');
  assert.strictEqual(C.pageDigits('12.5', 'ar'), '١٢٫٥');
  assert.strictEqual(C.pageDigits('1,5', 'ar'), '١,٥', 'a comma stays a comma (read as 1.5, never as 15)');
  assert.strictEqual(C.pageDigits(20, 'ar'), '٢٠');
  assert.strictEqual(C.pageDigits('١٢٫٥', 'en'), '12.5');
  assert.strictEqual(C.pageDigits('۱۵', 'en'), '15');
  // The dashboard's number rule reads them back as 0-9 (POD.latinDigits + js/amount-text.js).
  assert.strictEqual(AMOUNT.amountText('١٢٫٥'.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace('٫', '.')), '12.5');
  assert.match(HTML, /<input[^>]*id="cp-value"[^>]*data-page-digits/);
  for (const id of ['cp-max', 'cp-min', 'cp-uses', 'cp-per']) assert.match(HTML, new RegExp(`<input[^>]*id="${id}"[^>]*data-page-digits`), id);
});

test('the credit form: add or take off, the balance after saving, never under zero', () => {
  assert.deepStrictEqual(Object.assign({}, CU.creditCheck(15, false, '')), { state: 'empty', amount: 0, after: 15 });
  assert.deepStrictEqual(Object.assign({}, CU.creditCheck(15, false, '25')), { state: 'ok', amount: 25, after: 40 });
  assert.deepStrictEqual(Object.assign({}, CU.creditCheck(15, true, '٥')), { state: 'ok', amount: 5, after: 10 }, 'Arabic digits');
  assert.deepStrictEqual(Object.assign({}, CU.creditCheck(15, true, '15')), { state: 'ok', amount: 15, after: 0 }, 'down to zero is fine');
  assert.deepStrictEqual(Object.assign({}, CU.creditCheck(15, true, '40')), { state: 'tooMuch', amount: 40, after: -25 });
  assert.deepStrictEqual(Object.assign({}, CU.creditCheck(0, true, '1')), { state: 'tooMuch', amount: 1, after: -1 });
  assert.strictEqual(CU.creditCheck(10.5, true, '0.25').after, 10.25);
  // A minus sign, letters, three decimals or zero: not an amount (the direction is picked with the two buttons).
  for (const v of ['-5', '5-', 'abc', '1.234', '0', '1 5']) assert.strictEqual(CU.creditCheck(15, false, v).state, 'bad', v);
  assert.strictEqual(CU.typedAmount('1,5'), 1.5);
  assert.strictEqual(CU.typedAmount('١٬٢٥٠'), 1250);
});

test('days as people say them, in Cairo time (the year only when it is another year)', () => {
  const now = new Date('2026-11-29T10:00:00Z');
  assert.strictEqual(CU.shortDay('2026-11-16T22:30:00Z', 'en', now), '17 November', 'past midnight in Cairo');
  assert.strictEqual(CU.shortDay('2026-11-16T10:00:00Z', 'ar', now), '١٦ نوفمبر');
  assert.strictEqual(CU.shortDay('2025-03-02T10:00:00Z', 'en', now), '2 March 2025');
  assert.strictEqual(CU.shortDay('', 'en', now), '');
});

test('admin.html: the list first, the short form behind «+ كوبون», the limits folded; the customers\' toolbar', () => {
  const cp = HTML.slice(HTML.indexOf('<section id="tab-coupons"'), HTML.indexOf('</section>', HTML.indexOf('<section id="tab-coupons"')));
  const at = (s) => cp.indexOf(s);
  assert.ok(at('id="cp-chips"') > 0 && at('id="cp-new"') > 0, 'chips and «+ كوبون»');
  assert.match(cp, /<div id="cp-form-wrap" hidden>/, 'the form starts folded away');
  // The short form: code, kind, value and Save before «حدود وشروط»; the rest inside it.
  const fold = at('id="cp-limits"');
  for (const id of ['cp-code', 'cp-type', 'cp-value', 'cp-save', 'cp-cancel']) assert.ok(at(`id="${id}"`) > 0 && at(`id="${id}"`) < fold, id);
  for (const id of ['cp-max', 'cp-min', 'cp-uses', 'cp-per', 'cp-start', 'cp-end', 'cp-cats', 'cp-auto', 'cp-active', 'cp-note']) assert.ok(at(`id="${id}"`) > fold, `${id} inside the limits`);
  assert.ok(at('id="cp-list"') > at('id="cp-form-wrap"'));
  const cu = HTML.slice(HTML.indexOf('<section id="tab-customers"'), HTML.indexOf('</section>', HTML.indexOf('<section id="tab-customers"')));
  for (const id of ['cu-help', 'cu-q', 'cu-count', 'cu-list']) assert.match(cu, new RegExp(`id="${id}"`), id);
  assert.match(cu, /class="na-find"/);
  // The two modules load after the screens they need and before admin.js; the CSS after the shell's.
  const pos = (s) => HTML.indexOf(s);
  const js = (f) => pos(`<script src="/js/${f}"></script>`);
  assert.ok(js('amount-text.js') > 0 && js('amount-text.js') < js('admin-customers.js'));
  assert.ok(js('admin-coupons.js') > 0 && js('admin-coupons.js') < js('admin-customers.js') && js('admin-customers.js') < js('admin.js'));
  assert.ok(pos('/css/admin-shell.css') < pos('href="/css/admin-coupons-customers.css"'));
});

test('admin.js: no browser boxes on these screens; pausing and deleting ask in the page; credit as two directions', () => {
  const cp = ADMIN.slice(ADMIN.indexOf('// ---------- Coupons (QA #67 stage 3'), ADMIN.indexOf('// ---------- Review: complex or flagged jobs'));
  assert.ok(cp.length > 1000);
  assert.doesNotMatch(cp, /\bconfirm\(|\bprompt\(|\balert\(/);
  assert.match(cp, /AdminCoupons\.ask\(\{ title: t\('cp\.pauseAsk'/);
  assert.match(cp, /AdminCoupons\.ask\(\{ title: t\('cp\.deleteAsk'[^\n]*alt: c\.active \? t\('cp\.pauseInstead'\)/);
  assert.match(cp, /label: t\('cp\.undo'\)/, 'a pause answers with «تراجع»');
  const cuSrc = read('js/admin-customers.js');
  assert.doesNotMatch(cuSrc, /\bconfirm\(|\bprompt\(|\balert\(/);
  assert.match(cuSrc, /amount: \(off \? -1 : 1\) \* r\.amount/, 'take off is sent as a negative amount (no server change)');
  // Credit: Management only, and only while paying in advance is on; the reset link: customers.contact.
  // (Paying in advance is the only way since 1 Dec 2026: the credit button whenever the shop's payment is known.)
  assert.match(cuSrc, /cfg\.isOwner\(\) && c\.phone && P_\.payment \? `<button class="btn btn-sm" type="button" data-cu-credit=/);
  assert.match(cuSrc, /cfg\.can\('customers\.contact'\)/);
});

test('the words of the two screens: both languages, «الإدارة», no «محل», no "·" next to Arabic digits, no cash on delivery', () => {
  const keys = Object.keys(S).filter((k) => /^(cp|cu)\./.test(k));
  assert.ok(keys.length > 90, keys.length);
  for (const k of keys) {
    const [en, ar] = S[k];
    assert.ok(en && ar, k);
    assert.doesNotMatch(ar, /محل|صاحب الموقع|[٠-٩}]\s?·|·\s?[٠-٩{]/, k);
    assert.doesNotMatch(en, /\bowner\b|cash on delivery/i, k);
    assert.doesNotMatch(ar, /عند الاستلام/, k);
  }
  // As drawn in the approved pictures (money/README.md, "Wording").
  const ar = (k) => S[k][1];
  assert.strictEqual(ar('cp.chip.off'), 'متوقفة أو منتهية');
  assert.strictEqual(ar('cp.pause'), 'إيقاف مؤقت');
  assert.strictEqual(ar('cp.pauseInstead'), 'وقّفه مؤقتًا بدل كده');
  assert.strictEqual(ar('cp.sendApproval'), 'ابعته للموافقة');
  assert.strictEqual(ar('cp.withdraw'), 'اسحب الطلب');
  assert.strictEqual(ar('cp.limits'), 'حدود وشروط');
  assert.strictEqual(ar('cu.searchOrders'), 'دوّر عليه في كل الطلبات');
  assert.strictEqual(ar('cu.creditAdd'), 'زوّد الرصيد');
  assert.strictEqual(ar('cu.creditOff'), 'نقّص الرصيد');
  assert.strictEqual(ar('cu.creditBtn'), 'ضيف أو صحّح الرصيد');
  assert.strictEqual(ar('cu.theirOrders'), 'طلباته');
  assert.match(ar('cu.help'), /^العملاء اللي عملوا حساب على الموقع بس\./);
  assert.match(ar('cu.helpTeam'), /الإدارة هي اللي بتعمله رابط تغيير/);
  // Every key the screens use is there.
  const used = new Set();
  for (const src of [ADMIN.slice(ADMIN.indexOf('// ---------- Coupons (QA #67 stage 3'), ADMIN.indexOf('// ---------- Review: complex or flagged jobs')), read('js/admin-customers.js')]) {
    for (const m of src.matchAll(/t\('((?:cp|cu)\.[\w.]*\w)'/g)) used.add(m[1]);
    for (const m of src.matchAll(/plural\('((?:cp|cu)\.[\w.]+)'/g)) for (const f of ['one', 'two', 'few', 'many']) used.add(`${m[1]}.${f}`);
  }
  for (const m of HTML.matchAll(/data-i18n(?:-placeholder|-aria)?="((?:cp|cu)\.[\w.]+)"/g)) used.add(m[1]);
  for (const k of used) assert.ok(S[k], `missing ${k}`);
});

// ---- GET /api/admin/customers: guest orders with the account's mobile apart (#57, Management's decision of 1 Dec) ----
test('customers: a guest order with an account\'s mobile is under samePhone (not its orders); a signed-in order is its own; no amounts for a role without money', async () => {
  const os = require('os');
  const sharp = require('sharp');
  const { createApp } = require('../src/app');
  const OPEN = { max: 1e6, ms: 1000 };
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-cu57-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', limits: { designs: [OPEN], orders: [OPEN] }, cleanupEvery: 0, requireApproval: false, prepayOnly: true });
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (url, body, headers = {}) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
  const admin = (tok, method, url, body) => fetch(base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` }, body: body === undefined ? undefined : JSON.stringify(body) });
  const cookieOf = (r) => r.headers.getSetCookie().map((x) => x.split(';')[0]).find((x) => x.startsWith('pod_c='));
  try {
    const owner = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
    assert.strictEqual((await admin(owner, 'PUT', '/api/admin/pay-settings', { wallet: '01012345678', instapay: 'shop@instapay', holdHours: 24 })).status, 200);
    const st = await (await admin(owner, 'POST', '/api/admin/staff', { name: 'Karim', username: 'karim', roles: ['operations'] })).json();
    assert.strictEqual((await post('/api/admin/setup', { token: new URL(st.setupLink, base).searchParams.get('setup'), password: 'karim-long-password-1' })).status, 200);
    const ops = (await (await post('/api/admin/login', { username: 'karim', password: 'karim-long-password-1' })).json()).token;
    const design = async (cookie) => {
      const c = await (await post('/api/designs', { productId: 'tote', color: 'natural', size: 'one', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } }, cookie ? { Cookie: cookie } : {})).json();
      for (const f of c.files) {
        const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: '#ffffff' } }).png().toBuffer();
        await fetch(`${base}/api/designs/${c.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': c.uploadToken }, body: f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await png(1200, 1200) : await png(60, 60) });
      }
      await fetch(`${base}/api/designs/${c.id}/complete`, { method: 'POST', headers: { 'x-upload-token': c.uploadToken } });
      return c.id;
    };
    const order = async (phone, cookie) => {
      const ids = [await design(cookie)];
      const q = await (await post('/api/cart/quote', { designIds: ids })).json();
      const r = await post('/api/orders', { customer: { name: 'Someone', phone, governorate: 'cairo', city: 'X', address: '1 Street' }, designIds: ids, expectedTotal: q.total, payWith: 'transfer' }, cookie ? { Cookie: cookie } : {});
      assert.strictEqual(r.status, 201, await r.clone().text());
      return r.json();
    };
    const list = async (tok, q) => {
      const r = await admin(tok, 'GET', `/api/admin/customers?q=${encodeURIComponent(q)}`);
      assert.strictEqual(r.status, 200, await r.clone().text());
      return (await r.json()).customers;
    };
    // An account made with someone else's mobile; that someone ordered as a guest.
    const su = await post('/api/account/signup', { name: 'Stranger', phone: '01002223344', password: 'a-long-password-1' });
    assert.strictEqual(su.status, 201, await su.clone().text());
    const guest = await order('01002223344');
    let [c] = await list(owner, 'Stranger');
    assert.strictEqual(c.orders, 0, 'the guest order is not the account\'s own');
    assert.strictEqual(c.spent, 0);
    assert.strictEqual(c.lastOrder, null);
    assert.strictEqual(c.phoneConfirmed, false);
    assert.deepStrictEqual(Object.keys(c.samePhone).sort(), ['lastOrder', 'numbers', 'orders', 'spent']);
    assert.strictEqual(c.samePhone.orders, 1);
    assert.deepStrictEqual(c.samePhone.numbers, [guest.number]);
    assert.strictEqual(c.samePhone.spent, guest.total);
    // Signed in: the account's own order; the guest one stays apart.
    const mine = await order('01002223344', cookieOf(su));
    [c] = await list(owner, '01002223344');
    assert.strictEqual(c.orders, 1);
    assert.strictEqual(c.spent, mine.total);
    assert.strictEqual(c.samePhone.orders, 1);
    assert.deepStrictEqual(c.samePhone.numbers, [guest.number]);
    // Operations sees no money: no amount inside samePhone either.
    const [o] = await list(ops, 'Stranger');
    assert.ok(!('spent' in o) && !('wallet' in o), JSON.stringify(o));
    assert.deepStrictEqual(Object.keys(o.samePhone).sort(), ['lastOrder', 'numbers', 'orders']);
    assert.deepStrictEqual(o.samePhone.numbers, [guest.number]);
    // Only its own orders: no samePhone at all.
    const own = await post('/api/account/signup', { name: 'Owna', phone: '01005556677', password: 'a-long-password-1' });
    await order('01005556677', cookieOf(own));
    const [w] = await list(owner, 'Owna');
    assert.strictEqual(w.orders, 1);
    assert.ok(!('samePhone' in w));
  } finally {
    server.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test('the yellow box\'s words (#57): both languages, as in the approved picture', () => {
  const ar = (k) => S[k][1];
  assert.strictEqual(ar('cu.same.tag'), 'بنفس رقم الموبايل، ومش متأكدين إنه صاحب الحساب');
  assert.strictEqual(ar('cu.same.check'), 'اتأكد إن اللي بيكلمك هو صاحب الرقم قبل ما تدي أي تفاصيل أو تستخدم الرصيد.');
  assert.strictEqual(S['cu.same.check'][0], 'Check the caller owns this number before giving details or using the credit.');
  assert.strictEqual(S['cu.same.tag'][0], 'Same mobile number, not confirmed as this account\'s');
  assert.strictEqual(ar('cu.ownOrders'), 'طلبات من الحساب نفسه: {n}');
  const src = read('js/admin-customers.js');
  assert.match(src, /class="na-note warn cu-same"/, 'the dashboard\'s own yellow note');
  assert.match(src, /creditApart\(c\) \? '' : walletBox\(c\.wallet, c\)/, 'the credit in the yellow box while the number is not confirmed');
});

// #302 (Management, 4 Dec 2026: "Use ur suggestion"): a coupon that starts on a later day isn't «شغال».
test('#302: a coupon that starts later: «هيبدأ يوم …», not green, under its own chip «لسه ما بدأتش»; saved, it says when it starts', () => {
  const today = '2026-12-04';
  assert.strictEqual(C.state({ active: true, startsOn: '2026-12-06' }, today), 'later');
  assert.strictEqual(C.state({ active: true, startsOn: '2026-12-04' }, today), 'live', 'its first day: on');
  assert.strictEqual(C.state({ active: false, startsOn: '2026-12-06' }, today), 'paused', 'paused stays first');
  assert.strictEqual(C.state({ active: true, startsOn: '2026-12-06', endsOn: '2026-12-01' }, today), 'expired');
  // (Its own chip «لسه ما بدأتش», only while one waits to start: Management, 5 Dec 2026.)
  const n = C.counts([{ active: true, startsOn: '2026-12-06' }, { active: true }, { active: false }], today);
  assert.deepStrictEqual(Object.assign({}, n), { all: 3, live: 1, later: 1, off: 1 });
  assert.deepStrictEqual(Array.from(C.chipsFor(n)), ['all', 'live', 'later', 'off']);
  assert.deepStrictEqual(['live', 'later', 'paused', 'expired', 'usedUp'].filter((x) => C.inChip('later', x)), ['later']);
  assert.deepStrictEqual(['live', 'later', 'paused', 'expired', 'usedUp'].filter((x) => C.inChip('off', x)), ['paused', 'expired', 'usedUp']);
  assert.deepStrictEqual([...S['cp.chip.later']], ['Not started yet', 'لسه ما بدأتش']);
  assert.match(read('js/admin.js'), /if \(cpChip === 'later' && !n\.later\) cpChip = 'all';/);
  assert.deepStrictEqual([...S['cp.state.later']], ['Starts on {day}', 'هيبدأ يوم {day}']);
  assert.deepStrictEqual([...S['cp.savedLater']], ['The coupon is saved. It starts on {day}.', 'الكوبون اتحفظ، وهيبدأ يوم {day}.']);
  const admin = read('js/admin.js');
  assert.match(admin, /const cpTag = \(s, c\) => `<span class="na-tag\$\{s === 'live' \? ' green' : ''\}">/);
  assert.match(admin, /!id && live && later \? t\('cp\.savedLater'/);
  // «نوع الخصم» on its own row on a phone (its choices were cut at half width).
  assert.match(read('css/admin-coupons-customers.css'), /@media \(max-width: 599px\) \{\n  \.cp-grid > label\[for="cp-type"\] \{ grid-column: 1 \/ -1; \}/);
});
