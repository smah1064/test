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
  assert.deepStrictEqual(Object.assign({}, C.counts(list, today)), { all: 5, live: 2, off: 3 });
  assert.deepStrictEqual(Array.from(C.CHIPS), ['all', 'live', 'off']);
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
  assert.match(cuSrc, /cfg\.isOwner\(\) && c\.phone && P_\.payment && \(P_\.payment\.prepayOnly \|\| P_\.payment\.choice\)/);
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
