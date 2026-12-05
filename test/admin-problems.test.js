'use strict';

// «مشاكل العملاء» / "Customer problems" (public/js/admin-problems.js; Get help, owner's option B, 29 Nov 2026): the pure
// helpers the screen uses (the customer's phone as wa.me wants it, the chips, the counts, opening a new report marks it
// «بنراجعها», why an item is made again, a refund's amount as typed, Cairo time, the steps after the report), the views
// (everything a customer or a team member typed is escaped; the buttons and amounts each person may see), the Today card,
// and the words (public/js/i18n-admin-problems.js): both languages, the same {placeholders}, Egyptian Arabic,
// «الإدارة» / "Management", never «محل», no "·" in Arabic. Since 30 Nov 2026 (issue #90): «رد على واتساب» is the main
// button, closing without action is a quiet link that asks why, Today's card counts every open report and says how many
// waited more than a working day, and Today's quiet cards fold into one line.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
const SRC = read('js/admin-problems.js');
const sandbox = { window: { POD_AMOUNT: require('../public/js/amount-text.js') } };
vm.runInNewContext(SRC, sandbox);
const M = sandbox.window.AdminProblems;
// (Objects made inside the vm have its own prototypes: compared as plain JSON.)
const plain = (x) => JSON.parse(JSON.stringify(x));
const H = Object.fromEntries(Object.entries(M.helpers).map(([k, fn]) => [k, typeof fn !== 'function' ? plain(fn) : (...a) => { const r = fn(...a); return r && typeof r === 'object' ? plain(r) : r; }]));

const WORDS = (() => {
  const window = { POD_STRINGS: {} };
  vm.runInNewContext(read('js/i18n-admin-problems.js'), { window });
  return plain(window.POD_STRINGS);
})();
/** Every text the admin page loads (i18n.js and the i18n-*.js files), as the page has them. */
const ALL = (() => {
  const window = {};
  window.window = window;
  const ctx = { window, document: { addEventListener() {} }, localStorage: { getItem: () => null } };
  vm.runInNewContext(read('js/i18n.js'), ctx);
  for (const f of fs.readdirSync(path.join(__dirname, '../public/js')).filter((x) => /^i18n-.*\.js$/.test(x))) vm.runInNewContext(read(`js/${f}`), ctx);
  return window.POD_STRINGS;
})();

/** A stand-in for POD (common.js) in one language: the real words, the same filling, escaping and digits. */
function fakePod(lang) {
  const ar = (s) => String(s).replace(/[0-9]/g, (d) => String.fromCharCode(0x0660 + Number(d)));
  return {
    lang,
    t: (k, p) => {
      const pair = ALL[k];
      if (!pair) return k;
      const s = lang === 'ar' ? ar(pair[1]) : pair[0];
      return p ? s.replace(/\{(\w+)\}/g, (_, n) => (typeof p[n] === 'number' && lang === 'ar' ? ar(p[n]) : (p[n] ?? ''))) : s;
    },
    esc: (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    sep: () => (lang === 'ar' ? '، ' : ' · '),
    tr: (v) => (v && typeof v === 'object' ? (lang === 'ar' && v.ar ? ar(v.ar) : v[lang] || v.en || '') : v == null ? '' : String(v)),
    num: (n) => new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-GB').format(n),
    orderNo: (n) => { const x = String(n == null ? '' : n).replace(/^POD-/i, ''); return lang === 'ar' ? ar(x) : x; },
    money: (n) => new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-EG', { style: 'currency', currency: 'EGP', minimumFractionDigits: n % 1 ? 2 : 0 }).format(n),
    firstName: (s) => String(s || '').trim().split(/\s+/)[0] || '',
  };
}
const AdminRoles = {
  isAmount: (v) => (typeof v === 'number' && Number.isFinite(v)) || (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))),
  isPendingError: (e) => Boolean(e && e.pending === true),
};
function view(lang, fn) {
  sandbox.window.POD = fakePod(lang);
  sandbox.window.AdminRoles = AdminRoles;
  return fn(M.views);
}

test('loads without a page: init, show, onLang, reset, the helpers and the views', () => {
  for (const k of ['init', 'show', 'onLang', 'reset']) assert.strictEqual(typeof M[k], 'function', k);
  for (const k of ['waNumber', 'filterProblems', 'countsOf', 'redoReason', 'exactAmount', 'whenText']) assert.strictEqual(typeof H[k], 'function', k);
  for (const k of ['rowHtml', 'reportHtml']) assert.strictEqual(typeof M.views[k], 'function', k);
  assert.deepStrictEqual(H.KINDS, ['print', 'damaged', 'wrong', 'missing', 'other']);
  assert.deepStrictEqual(H.ENDS, ['remade', 'refunded', 'none']);
});

// ---------- The customer's phone for WhatsApp ----------
test('an Egyptian mobile in any form becomes 201… for wa.me (Arabic digits, +20, 0020, spaces and dashes too)', () => {
  for (const typed of ['01012345678', '1012345678', '+201012345678', '00201012345678', '201012345678', '0101 234 5678', '010-1234-5678', '(010) 1234 5678', '٠١٠١٢٣٤٥٦٧٨', '۰۱۰۱۲۳۴۵۶۷۸', '+٢٠ ١٠١ ٢٣٤ ٥٦٧٨', '‎01012345678']) {
    assert.strictEqual(H.waNumber(typed), '201012345678', typed);
  }
  assert.strictEqual(H.waNumber('01112223344'), '201112223344');
  assert.strictEqual(H.waNumber('01212223344'), '201212223344');
  assert.strictEqual(H.waNumber('01512223344'), '201512223344');
});

test('a landline, a typo or nothing gives no WhatsApp number; another country\'s number keeps its code', () => {
  for (const bad of ['0225551234', '02 2555 1234', '0131234567', '010123', '010123456789', 'abc', '', null, undefined, '+20225551234']) assert.strictEqual(H.waNumber(bad), '', String(bad));
  assert.strictEqual(H.waNumber('+971501234567'), '971501234567');
  assert.strictEqual(H.waNumber('00966501234567'), '966501234567');
  assert.strictEqual(H.waNumber('971501234567'), '', 'without + or 00 it may be a typo: not guessed');
});

test('the WhatsApp link: wa.me/<number> with the text already typed (encoded), none without a number', () => {
  const link = H.waLink('٠١٠١٢٣٤٥٦٧٨', 'أهلًا منى، طلبك #٢٤٥١ & كده?');
  assert.ok(link.startsWith('https://wa.me/201012345678?text='), link);
  assert.strictEqual(decodeURIComponent(link.split('?text=')[1]), 'أهلًا منى، طلبك #٢٤٥١ & كده?');
  assert.doesNotMatch(link.split('?text=')[1], /[ &#?]/, 'nothing raw in the text');
  assert.strictEqual(H.waLink('0225551234', 'x'), '');
});

// ---------- The list ----------
const LIST = [
  { id: 'a', status: 'new' }, { id: 'b', status: 'looking' }, { id: 'c', status: 'solved', resolution: 'remade' },
  { id: 'd', status: 'new' }, { id: 'e', status: 'solved', resolution: 'none' }, { id: 'f', status: 'odd' },
];
test('the chips: «مفتوحة» is new and looking (in the server\'s order), «اتحلت» the solved ones; the counts', () => {
  assert.deepStrictEqual(H.filterProblems(LIST, 'open').map((p) => p.id), ['a', 'b', 'd', 'f'], 'an unknown status counts as new');
  assert.deepStrictEqual(H.filterProblems(LIST, 'solved').map((p) => p.id), ['c', 'e']);
  assert.deepStrictEqual(H.filterProblems(null, 'open'), []);
  assert.deepStrictEqual(H.countsOf(LIST), { new: 3, looking: 1, solved: 2, open: 4 });
  assert.deepStrictEqual(H.countsOf([]), { new: 0, looking: 0, solved: 0, open: 0 });
  assert.deepStrictEqual(H.CHIPS, ['open', 'solved']);
});

test('opening a report marks it «بنراجعها» only when it is new and the person works on orders', () => {
  assert.strictEqual(H.marksLooking({ status: 'new' }, true), true);
  assert.strictEqual(H.marksLooking({ status: 'new' }, false), false, 'read-only: left as it is');
  assert.strictEqual(H.marksLooking({ status: 'looking' }, true), false);
  assert.strictEqual(H.marksLooking({ status: 'solved' }, true), false);
  assert.strictEqual(H.marksLooking(null, true), false);
});

test('why the item is made again: «what happened: the customer\'s note», on one line, at most 300 letters', () => {
  assert.strictEqual(H.redoReason('الطباعة مش زي التصميم', '  الألوان\n باهتة   خالص '), 'الطباعة مش زي التصميم: الألوان باهتة خالص');
  assert.strictEqual(H.redoReason('Arrived broken or damaged', ''), 'Arrived broken or damaged');
  assert.strictEqual(H.redoReason('Wrong size or colour', null), 'Wrong size or colour');
  assert.strictEqual(H.redoReason('x', 'y'.repeat(400)).length, 300);
});

test('a refund\'s amount is read exactly as typed (Arabic digits, one decimal mark, two decimals), never guessed', () => {
  assert.strictEqual(H.exactAmount('١٥٠'), 150);
  assert.strictEqual(H.exactAmount('99.50'), 99.5);
  assert.strictEqual(H.exactAmount('٩٩٫٥'), 99.5);
  assert.strictEqual(H.exactAmount('99,5'), 99.5);
  assert.strictEqual(H.exactAmount(' 200 '), 200);
  // (The dashboard's one rule for a comma, as every money box reads it: three digits after it = thousands. QA #76.)
  assert.strictEqual(H.exactAmount('1,250.50'), 1250.5);
  assert.strictEqual(H.exactAmount('1,250'), 1250);
  assert.strictEqual(H.exactAmount('١٬٢٥٠'), 1250);
  for (const bad of ['-5', '1,5000', '12.345', 'abc', '', '1e3', '0x10', null]) assert.ok(Number.isNaN(H.exactAmount(bad)), String(bad));
});

test('times are Cairo\'s: a report at 22:30 UTC on 28 Nov is 29 Nov 00:30; the year only when it isn\'t this year', () => {
  const now = new Date('2026-11-29T10:00:00Z');
  const en = H.whenText('2026-11-28T22:30:00Z', 'en', now);
  assert.match(en, /^29 Nov,? 12:30 am$/, en);
  const ar = H.whenText('2026-11-28T22:30:00Z', 'ar', now);
  assert.match(ar, /٢٩ نوفمبر/, ar);
  assert.doesNotMatch(ar, /[0-9]|·/, `${ar}: Arabic digits, no "·"`);
  assert.doesNotMatch(en, /2026/);
  assert.match(H.whenText('2025-12-31T23:30:00Z', 'en', now), /^1 Jan,? 1:30 am$/, 'already 2026 in Cairo: this year, no year');
  assert.match(H.whenText('2025-12-30T10:00:00Z', 'en', now), /30 Dec 2025/);
  assert.strictEqual(H.dayText('2026-11-27T23:00:00Z', 'en', now), '28 Nov');
  assert.strictEqual(H.whenText('', 'en'), '');
  assert.strictEqual(H.whenText('not a date', 'ar'), '');
});

test('the steps after the report: looking and solved, with who and the resolution (the report\'s own when not kept)', () => {
  const p = { status: 'solved', resolution: 'refunded', history: [{ status: 'new', at: '1' }, { status: 'looking', at: '2', by: 'Omar' }, { status: 'solved', at: '3', by: 'Nour' }] };
  assert.deepStrictEqual(H.laterSteps(p), [{ status: 'looking', at: '2', by: 'Omar', end: '' }, { status: 'solved', at: '3', by: 'Nour', end: 'refunded' }]);
  assert.deepStrictEqual(H.laterSteps({ history: [{ status: 'new', at: '1' }] }), []);
  assert.deepStrictEqual(H.laterSteps({ resolution: 'none', history: [{ status: 'solved', at: '3', resolution: 'remade' }] }), [{ status: 'solved', at: '3', by: '', end: 'remade' }]);
  assert.deepStrictEqual(H.laterSteps({}), []);
  // Closed without action: why, and the note (issue #90); an unknown reason is left out.
  const closed = { status: 'solved', resolution: 'none', history: [{ status: 'new', at: '1' }, { status: 'solved', at: '2', by: 'Nour', resolution: 'none', reason: 'other', note: 'He keeps it' }] };
  assert.deepStrictEqual(H.laterSteps(closed), [{ status: 'solved', at: '2', by: 'Nour', end: 'none', reason: 'other', note: 'He keeps it' }]);
  assert.deepStrictEqual(H.laterSteps({ history: [{ status: 'solved', at: '2', resolution: 'none', reason: 'whatsapp' }] }), [{ status: 'solved', at: '2', by: '', end: 'none', reason: 'whatsapp', note: '' }]);
  assert.deepStrictEqual(H.laterSteps({ history: [{ status: 'solved', at: '2', resolution: 'none', reason: 'made up' }] }), [{ status: 'solved', at: '2', by: '', end: 'none' }]);
});

test('closing without action: one of the four reasons is needed, and a note with «حاجة تانية»', () => {
  assert.deepStrictEqual(H.CLOSE_WHY, ['whatsapp', 'customerOk', 'notOurs', 'other']);
  for (const v of [undefined, {}, { reason: '' }, { reason: 'nope' }, { reason: 'toString' }]) assert.strictEqual(H.closeMissing(v), 'pick', JSON.stringify(v));
  for (const reason of ['whatsapp', 'customerOk', 'notOurs']) assert.strictEqual(H.closeMissing({ reason, note: '' }), '', reason);
  assert.strictEqual(H.closeMissing({ reason: 'other', note: '' }), 'noteNeeded');
  assert.strictEqual(H.closeMissing({ reason: 'other', note: '   ' }), 'noteNeeded');
  assert.strictEqual(H.closeMissing({ reason: 'other', note: 'He keeps it' }), '');
});

// ---------- The views ----------
const AT = '2026-11-28T09:15:00Z';
const report = (over = {}) => ({
  id: 'p1', orderId: '6f1c2a10-0000-4000-8000-000000000001', orderNo: 'POD-2451', at: AT, kind: 'print',
  note: 'الألوان <b>باهتة</b> "خالص"', status: 'new', resolution: null,
  history: [{ status: 'new', at: AT }],
  notes: [{ at: AT, by: 'customer', text: '<script>alert(1)</script>' }, { at: AT, by: 'shop', byName: 'Nour <i>نور</i>', text: 'هنبعتلك واحد تاني' }],
  photos: [{ n: 1, at: AT, url: '/api/admin/orders/x/problems/p1/photos/1' }, { n: 2, at: AT, url: '/api/admin/orders/x/problems/p1/photos/2' }],
  customer: { name: 'Mona <img src=x onerror=alert(1)>', phone: '٠١٠١٢٣٤٥٦٧٨' },
  deliveredAt: '2026-11-27T10:00:00Z', withinDays: true,
  item: {
    id: 'it1', productName: { en: 'Mug <x>', ar: 'مج <x>' }, color: { name: { en: 'White', ar: 'أبيض' } }, size: { label: { en: '11 oz', ar: '11 أونص' } }, status: 'shipped',
    sides: [{ id: 'front', name: { en: 'Front', ar: 'الأمام' }, previewUrl: '/api/designs/d1/files/front-preview.png' }],
    price: 150, orderTotal: 230, payment: { status: 'paid', method: 'cod' },
  },
  ...over,
});
const OWNER = { work: true, pay: true, go: true };
const OPS = { work: true, pay: false, go: true };
const READ = { work: false, pay: false, go: true };
const acts = (html) => [...html.matchAll(/data-prb="([a-z]+)"/g)].map((m) => m[1]).filter((a) => a !== 'close' && a !== 'order').sort();

test('views: everything a customer or a team member typed is escaped (names, the note, messages, product names)', () => {
  for (const lang of ['ar', 'en']) {
    const html = view(lang, (V) => V.reportHtml(report(), OWNER) + V.rowHtml(report(), { open: true }));
    for (const raw of ['<img src=x', '<script>', '<b>باهتة', '<i>نور', '<x>', '"خالص"']) assert.ok(!html.includes(raw), `${lang}: ${raw} raw`);
    for (const safe of ['&lt;img src=x onerror=alert(1)&gt;', '&lt;script&gt;alert(1)&lt;/script&gt;', '&lt;b&gt;باهتة&lt;/b&gt; &quot;خالص&quot;', 'Nour &lt;i&gt;نور&lt;/i&gt;']) assert.ok(html.includes(safe), `${lang}: ${safe}`);
  }
});

test('views: a row says the order «POD-2451» (as the rest of the dashboard: QA #77), the customer, the item, what happened, when, and its status', () => {
  const ar = view('ar', (V) => V.rowHtml(report(), {}));
  assert.match(ar, /⁦POD-2451⁩/);
  assert.doesNotMatch(ar, /#٢٤٥١/);
  assert.match(ar, /مج &lt;x&gt;، أبيض، ١١ أونص<\/bdi>، الطباعة مش زي التصميم/);
  assert.match(ar, /class="na-tag prb-new" data-prb-status="new">جديدة</);
  assert.match(ar, /٢٨ نوفمبر/);
  assert.doesNotMatch(ar, /[0-9]·|·[0-9]|·/, 'no "·" in Arabic');
  assert.match(ar, /<img src="\/api\/designs\/d1\/files\/front-preview\.png"/, 'the design\'s picture');
  const en = view('en', (V) => V.rowHtml(report({ status: 'looking' }), { open: true }));
  assert.match(en, /⁦POD-2451⁩/);
  assert.match(en, /class="na-tag amber" data-prb-status="looking">Looking into it</);
  assert.match(en, /is-open/);
  assert.match(en, /aria-current="true"/);
  const solved = view('ar', (V) => V.rowHtml(report({ status: 'solved', resolution: 'refunded' }), {}));
  assert.match(solved, /class="na-tag green" data-prb-status="solved">اتحلت<\/span><small class="prb-end">رجّعنا الفلوس</);
  const whole = view('ar', (V) => V.rowHtml(report({ item: null, kind: 'missing' }), {}));
  assert.match(whole, /الطلب كله<\/bdi>، قطعة ناقصة/);
  assert.match(whole, /<svg/, 'no picture for the whole order: an icon');
});

test('views: the report shows the order, the customer, the delivery day and the 7 days, what happened, the pictures and the messages', () => {
  const html = view('ar', (V) => V.reportHtml(report(), OWNER));
  assert.match(html, /<h2 id="prb-h">مشكلة في الطلب ⁦POD-2451⁩<\/h2>/);
  assert.match(html, /href="tel:01012345678"/, 'the phone to call, in 0-9');
  assert.match(html, /٢٧ نوفمبر <span class="na-tag green" data-prb-days>لسه جوه الـ٧ أيام</);
  assert.match(view('ar', (V) => V.reportHtml(report({ withinDays: false }), OWNER)), /data-prb-days>عدّى عليه أكتر من ٧ أيام</);
  assert.match(view('ar', (V) => V.reportHtml(report({ deliveredAt: null }), OWNER)), /لسه متسجلش إنه اتسلّم/);
  assert.match(html, /التصميم اللي وافق عليه/);
  assert.match(html, /صور العميل/);
  // The design opens large with the dashboard's viewer; the customer's photos once they are read with the sign-in.
  assert.match(html, /data-zoom-open="\[&quot;\/api\/designs\/d1\/files\/front-preview\.png&quot;\]"/);
  assert.match(html, /<img alt="" data-prb-src="\/api\/admin\/orders\/x\/problems\/p1\/photos\/1">/, 'not read yet: no picture yet');
  assert.doesNotMatch(html, /data-prb-photo[^>]*data-zoom-open/, 'nothing to open until every photo is read');
  const read = view('ar', (V) => V.reportHtml(report(), { ...OWNER, blob: (u) => `blob:${u.slice(-1)}` }));
  assert.match(read, /data-zoom-open="\[&quot;blob:1&quot;,&quot;blob:2&quot;\]"/);
  assert.match(read, /src="blob:2"/);
  // Messages: the customer's and ours (by name), and the reply box.
  assert.match(html, /class="prb-msg customer"><span class="prb-msg-who"><b><bdi dir="auto">Mona &lt;img/);
  assert.match(html, /class="prb-msg shop">/);
  assert.match(html, /<textarea id="prb-reply-p1" data-prb-reply="p1"/);
  assert.match(html, /هيظهر للعميل في صفحة طلبه/);
});

test('views: Management gets every action; Operations no refund and no amounts; anyone else reads it only', () => {
  const owner = view('ar', (V) => V.reportHtml(report(), OWNER));
  assert.deepStrictEqual(acts(owner), ['none', 'refund', 'remake', 'reply']);
  assert.match(owner, /<a class="btn btn-whatsapp" href="https:\/\/wa\.me\/201012345678\?text=[^"]+" target="_blank" rel="noopener" data-prb-wa>رد على واتساب<\/a>/);
  const text = decodeURIComponent(owner.match(/text=([^"]+)"/)[1]);
  assert.match(text, /^أهلًا Mona، بخصوص المشكلة اللي بلّغت عنها في طلبك ⁦#٢٤٥١⁩ \(مج <x>، أبيض، ١١ أونص\): $/, text);
  const ops = view('ar', (V) => V.reportHtml(report(), OPS));
  assert.deepStrictEqual(acts(ops), ['none', 'remake', 'reply']);
  assert.match(ops, /data-prb-wa/);
  for (const html of [ops, view('en', (V) => V.reportHtml(report(), OPS))]) {
    assert.doesNotMatch(html, /ج\.م|EGP|150|١٥٠|230|٢٣٠/, 'no amounts');
  }
  for (const lang of ['ar', 'en']) {
    const ro = view(lang, (V) => V.reportHtml(report(), READ));
    assert.deepStrictEqual(acts(ro), [], `${lang}: read-only`);
    assert.doesNotMatch(ro, /<textarea|data-prb-wa|wa\.me/);
    assert.match(ro, lang === 'ar' ? /تقدر تشوف المشكلة بس/ : /You can see this problem/);
  }
});

test('views: «رد على واتساب» first as the main button, «اعملها تاني» and «رجّع فلوس» as they were, the quiet link «اقفلها من غير إجراء» last (issue #90)', () => {
  const bar = (html) => html.slice(html.indexOf('<div class="na-actions prb-actions"'));
  const order = (html) => [...bar(html).matchAll(/data-prb-wa|data-prb="(remake|refund|none)"/g)].map((m) => m[1] || 'wa');
  for (const lang of ['ar', 'en']) {
    const owner = view(lang, (V) => V.reportHtml(report(), OWNER));
    assert.deepStrictEqual(order(owner), ['wa', 'remake', 'refund', 'none'], lang);
    assert.match(bar(owner), /^<div class="na-actions prb-actions" data-prb-mid="2"><a class="btn btn-whatsapp" /, 'WhatsApp is the main button, in the site\'s own style');
    assert.match(bar(owner), lang === 'ar'
      ? /<button type="button" class="link-btn prb-close" data-prb="none">اقفلها من غير إجراء<\/button><\/div>\s*$/
      : /<button type="button" class="link-btn prb-close" data-prb="none">Close without action<\/button><\/div>\s*$/);
    assert.match(bar(owner), /<button type="button" class="btn" data-prb="remake">/);
    assert.match(bar(owner), /<button type="button" class="btn" data-prb="refund">/);
    assert.doesNotMatch(bar(owner), /btn-primary/, 'no red main button any more');
    assert.doesNotMatch(owner, /اتحلت، مفيش حاجة تتعمل|Solved, nothing to do/);
    // Operations: no refund, so one button between WhatsApp and the link (it takes the whole row on a phone).
    const ops = view(lang, (V) => V.reportHtml(report(), OPS));
    assert.deepStrictEqual(order(ops), ['wa', 'remake', 'none'], lang);
    assert.match(bar(ops), /data-prb-mid="1"/);
  }
  // No WhatsApp number: said in the button's place; the rest in the same order.
  const noWa = view('ar', (V) => V.reportHtml(report({ customer: { name: 'Mona', phone: '0225551234' } }), OWNER));
  assert.match(bar(noWa), /^<div class="na-actions prb-actions" data-prb-mid="2"><span class="muted small prb-nowa">/);
  assert.deepStrictEqual(order(noWa), ['remake', 'refund', 'none']);
  // The whole order, not paid: nothing between them.
  const bare = view('ar', (V) => V.reportHtml(report({ item: null }), OPS));
  assert.deepStrictEqual(order(bare), ['wa', 'none']);
  assert.match(bar(bare), /data-prb-mid="0"/);
});

test('views: a report closed without action says why in «اللي حصل بعدها», with the note escaped; an older one keeps its words', () => {
  const closed = (lang, reason, note) => view(lang, (V) => V.reportHtml(report({ status: 'solved', resolution: 'none', history: [{ status: 'new', at: AT }, { status: 'solved', at: AT, by: 'Nour نور', resolution: 'none', reason, ...(note ? { note } : {}) }] }), OWNER));
  const ar = closed('ar', 'other', 'كلمته <b>وقال</b> خلاص');
  assert.match(ar, /<li data-prb-why="other"><b>اتقفلت من غير إجراء: حاجة تانية<\/b>، <bdi dir="auto">Nour نور<\/bdi>، [^<]+<p class="prb-why-note" dir="auto">كلمته &lt;b&gt;وقال&lt;\/b&gt; خلاص<\/p><\/li>/);
  const en = closed('en', 'whatsapp');
  assert.match(en, /<li data-prb-why="whatsapp"><b>Closed without action: Sorted out on WhatsApp<\/b> · /);
  assert.doesNotMatch(en, /prb-why-note/);
  for (const [reason, words] of [['customerOk', 'العميل قال خلاص'], ['notOurs', 'مش من الطباعة ولا من عندنا'], ['whatsapp', 'اتحلت على واتساب']]) assert.ok(closed('ar', reason).includes(`اتقفلت من غير إجراء: ${words}`), reason);
  // (Solved before the reasons came in: as it read.)
  const old = view('ar', (V) => V.reportHtml(report({ status: 'solved', resolution: 'none', history: [{ status: 'new', at: AT }, { status: 'solved', at: AT, by: 'Nour', resolution: 'none' }] }), OWNER));
  assert.match(old, /<li><b>اتحلت: مفيش حاجة تتعمل<\/b>/);
  // Solved: only WhatsApp is left of the buttons.
  assert.deepStrictEqual(acts(ar), ['reply']);
  assert.match(ar, /data-prb-mid="0"><a class="btn btn-whatsapp"/);
});

test('views: no «make it again» for the whole order; no refund for an unpaid order; a solved report keeps only WhatsApp and the reply', () => {
  const whole = view('ar', (V) => V.reportHtml(report({ item: null }), OWNER));
  assert.deepStrictEqual(acts(whole), ['none', 'refund', 'reply']);
  assert.match(whole, /prb-compare one/);
  assert.doesNotMatch(whole, /التصميم اللي وافق عليه/);
  assert.match(whole, /<dd><bdi dir="auto">الطلب كله<\/bdi><\/dd>/);
  const unpaid = view('ar', (V) => V.reportHtml(report({ item: { ...report().item, payment: { status: 'pending', method: 'cod' } } }), OWNER));
  assert.deepStrictEqual(acts(unpaid), ['none', 'remake', 'reply']);
  const solved = view('ar', (V) => V.reportHtml(report({ status: 'solved', resolution: 'remade', history: [{ status: 'new', at: AT }, { status: 'looking', at: AT, by: 'owner' }, { status: 'solved', at: AT, by: 'Nour نور' }] }), OWNER));
  assert.deepStrictEqual(acts(solved), ['reply']);
  assert.match(solved, /data-prb-wa/);
  assert.match(solved, /<p class="na-note ok" data-prb-solved>اتحلت: اتعملت تاني<\/p>/);
  assert.match(solved, /<b>بنراجعها<\/b>، <bdi dir="auto">الإدارة \(دخول الطوارئ\)<\/bdi>/, 'the emergency sign-in by its name');
  assert.match(solved, /<b>اتحلت: اتعملت تاني<\/b>، <bdi dir="auto">Nour نور<\/bdi>/);
  const noWa = view('en', (V) => V.reportHtml(report({ customer: { name: 'Mona', phone: '0225551234' } }), OWNER));
  assert.doesNotMatch(noWa, /wa\.me/);
  assert.match(noWa, /The customer&#39;s phone isn&#39;t a WhatsApp number\./);
});

test('views: no note, no photos and no messages each say so, in both languages', () => {
  const p = report({ note: '', photos: [], notes: [] });
  const ar = view('ar', (V) => V.reportHtml(p, READ));
  for (const s of ['العميل مكتبش ملاحظة.', 'العميل مبعتش صور.', 'مفيش رسايل لسه.']) assert.ok(ar.includes(s), s);
  const en = view('en', (V) => V.reportHtml(p, READ));
  for (const s of ['The customer wrote no note.', 'The customer sent no photos.', 'No messages yet.']) assert.ok(en.includes(s), s);
});

// ---------- Today's card ----------
function today(data, roles, canTab = () => true, lang = 'ar') {
  const window = { POD: fakePod(lang) };
  vm.runInNewContext(read('js/admin-today.js'), { window, Intl, Date });
  const box = { innerHTML: '' };
  window.AdminToday.render(box, data, { roles, can: canTab });
  return box.innerHTML;
}
const cardOf = (html) => (html.match(/<button type="button" class="na-need[^"]*" data-need="problemsOpen"[\s\S]*?<\/button>/) || [''])[0];
test('Today: «مشاكل من العملاء» counts every open report (new and being looked at) and opens the tab, only while there are some, for those who see the orders', () => {
  for (const roles of [['owner'], ['operations'], ['finance']]) {
    // (Nothing new, two being looked at: the card stays. It dropped off Today once anyone opened the report.)
    const html = today({ counts: { problemsNew: 0, problemsOpen: 2, problemsLate: 0 } }, roles);
    // (Management's: one line in «شغل الفريق», its count red, no hint line: #289, approved design card 7.)
    if (roles[0] === 'owner') assert.match(html, /<button type="button" class="na-qline" data-need="problemsOpen" data-go="problems" aria-label="مشاكل من العملاء، ٢"><b>مشاكل من العملاء<\/b><span class="na-tag red" aria-hidden="true">٢<\/span><span class="chev" aria-hidden="true">‹<\/span><\/button>/);
    else assert.match(html, /<button type="button" class="na-need urgent[^"]*" data-need="problemsOpen" data-go="problems"><span class="n">٢<\/span><b>مشاكل من العملاء<\/b><small>بلاغات مفتوحة من عملاء عن طلبات وصلتهم<\/small>/, roles.join());
    assert.doesNotMatch(today({ counts: { problemsNew: 0, problemsOpen: 0, problemsLate: 0 } }, roles), /problemsOpen|مشاكل من العملاء/, `${roles}: not at 0 (not among the quiet ones either)`);
    assert.doesNotMatch(today({ counts: { problemsOpen: 3 } }, roles, (tab) => tab !== 'problems'), /problemsOpen/, `${roles}: not without the tab`);
  }
  assert.doesNotMatch(today({ counts: { problemsOpen: 3 } }, ['catalogue']), /problemsOpen/, 'the catalogue doesn\'t see orders');
  assert.doesNotMatch(today({ counts: {} }, ['owner']), /problemsOpen|problemsNew/, 'no number sent: no card');
  assert.doesNotMatch(today({ counts: { problemsNew: 3 } }, ['owner']), /problemsNew|مشاكل من العملاء/, 'the new ones alone are not the card\'s number any more');
});

test('Today: the card\'s line says how many waited more than a working day with no reply («٢، واحدة فاتها يوم»), counted as Arabic counts', () => {
  const hint = (open, late, lang = 'ar') => (cardOf(today({ counts: { problemsOpen: open, problemsLate: late } }, ['operations'], undefined, lang)).match(/<small>([^<]*)<\/small>/) || [])[1];
  assert.strictEqual(hint(2, 1), '٢، واحدة فاتها يوم');
  assert.strictEqual(hint(2, 1, 'en'), '2, 1 waiting over a day');
  assert.strictEqual(hint(5, 2), '٥، اتنين فاتهم يوم');
  assert.strictEqual(hint(5, 2, 'en'), '5, 2 waiting over a day');
  assert.strictEqual(hint(7, 3), '٧، ٣ فاتهم يوم');
  assert.strictEqual(hint(14, 11), '١٤، ١١ فاتهم يوم');
  assert.strictEqual(hint(14, 11, 'en'), '14, 11 waiting over a day');
  // One report, and it is the late one: said once.
  assert.strictEqual(hint(1, 1), 'فاتها يوم');
  assert.strictEqual(hint(1, 1, 'en'), 'Waiting over a day');
  // None late (or no number sent): what the card is.
  assert.strictEqual(hint(3, 0), 'بلاغات مفتوحة من عملاء عن طلبات وصلتهم');
  assert.strictEqual(hint(3, undefined, 'en'), 'Open reports from customers about an order they received');
  // (Never more late than open; never a "·" next to the digits.)
  assert.strictEqual(hint(2, 9), '٢، اتنين فاتهم يوم');
  for (const [o, l] of [[2, 1], [5, 2], [7, 3], [14, 11]]) for (const lang of ['ar', 'en']) assert.doesNotMatch(hint(o, l, lang), /·/);
});

test('Today: only the cards with something are shown; the quiet ones fold into one line with their names, and come back when they have something', () => {
  const counts = { review: 2, late: 0, fresh: 4, toMake: 7, ready: 1, approvals: 3, transfers: 0, billsOverdue: 0, jobsUnpriced: 0, lowBlanks: 0, lowSupplies: 0, lowPackaging: 0, problemsOpen: 0 };
  const html = today({ counts }, ['owner']);
  // Management (#289, approved design card 7): his decisions are the only cards; the team's queues are lines.
  const grid = html.slice(html.indexOf('<div class="na-needs">'), html.indexOf('<button type="button" class="na-allgood"'));
  assert.deepStrictEqual([...grid.matchAll(/data-need="(\w+)"/g)].map((m) => m[1]), ['approvals'], 'only his decisions are cards');
  assert.doesNotMatch(grid, /na-need zero/);
  const team = html.slice(html.indexOf('<h2 class="na-h2">شغل الفريق</h2>'));
  assert.ok(team.length > 30, 'the team block');
  assert.deepStrictEqual([...team.matchAll(/class="na-qline" data-need="(\w+)"/g)].map((m) => m[1]), ['fresh', 'review', 'toMake', 'ready'], 'one line each, in the order of the work');
  assert.doesNotMatch(html, /المخزن والفلوس/, 'a block with nothing: no heading');
  // The line: a button, folded, with how many and their names.
  const line = html.match(/<button type="button" class="na-allgood" data-quiet-toggle aria-expanded="false" aria-controls="na-quiet">[\s\S]*?<\/button>/)[0];
  assert.match(line, /<span class="ok" aria-hidden="true">✓<\/span><span class="txt"><b>كل ده تمام دلوقتي \(٦\)<\/b><small>تحويلات مستنية مراجعة · طلبات متأخرة · خامات سادة قربت تخلص · مستلزمات إنتاج قربت تخلص · موردين ومطابع وورش ليهم فواتير فات ميعادها · شغل من غير سعر<\/small><\/span>/);
  // Under it, folded: the same cards as the zero cards were (not buttons, «مفيش حاجة دلوقتي»).
  const quiet = html.slice(html.indexOf('<div class="na-needs na-quiet" id="na-quiet" data-quiet hidden>'));
  assert.ok(html.includes('<div class="na-needs na-quiet" id="na-quiet" data-quiet hidden>'));
  assert.deepStrictEqual([...quiet.matchAll(/<div class="na-need zero" data-need="(\w+)"><span class="n" aria-hidden="true">✓<\/span><b>[^<]+<\/b><small>مفيش حاجة دلوقتي<\/small><\/div>/g)].map((m) => m[1]), ['transfers', 'late', 'lowBlanks', 'lowSupplies', 'billsOverdue', 'jobsUnpriced'], '(packaging only while some is low)');
  // English, Operations: unchanged, cards.
  const ops = today({ counts: { toMake: 7, review: 2, late: 1, ready: 1, houseBack: 0, waitingItem: 0, lowBlanks: 0, lowSupplies: 0, lowPackaging: 0 } }, ['operations'], undefined, 'en');
  assert.match(ops, /<b>All clear right now \(4\)<\/b><small>Back, to check · Orders waiting for an item · Blanks running low · Production supplies running low<\/small>/);
  assert.doesNotMatch(ops, /na-qline|The team's work/);
  // A quiet one with something again: back as a line (the second one: transfers come right after new orders), out of the fold.
  const back = today({ counts: { ...counts, transfers: 2 } }, ['owner']);
  const backTeam = back.slice(back.indexOf('شغل الفريق'));
  assert.deepStrictEqual([...backTeam.matchAll(/class="na-qline" data-need="(\w+)"/g)].map((m) => m[1]).slice(0, 2), ['fresh', 'transfers']);
  assert.match(back, /كل ده تمام دلوقتي \(٥\)/);
  assert.doesNotMatch(back.slice(back.indexOf('class="na-allgood"'), back.indexOf('شغل الفريق')), /data-need="transfers"/);
  // Red counts: late or a problem. English lines read their chevron the other way.
  const red = today({ counts: { late: 2, billsOverdue: 1, lowBlanks: 3, approvals: 1 } }, ['owner'], undefined, 'en');
  assert.match(red, /data-need="late" data-go="[^"]*"[^>]*aria-label="Late orders, 2"><b>Late orders<\/b><span class="na-tag red" aria-hidden="true">2<\/span><span class="chev" aria-hidden="true">›<\/span>/);
  assert.match(red, /<h2 class="na-h2">Stock and money<\/h2>/);
  assert.match(red, /data-need="lowBlanks"[^>]*><b>[^<]+<\/b><span class="na-tag" aria-hidden="true">3<\/span>/);
  // Both decisions at 0: one quiet line under «محتاج منك دلوقتي».
  const none = today({ counts: { approvals: 0, review: 1 } }, ['owner']);
  assert.match(none, /<h2 class="na-h2">محتاج منك دلوقتي<\/h2><div class="na-needs"><div class="na-need zero" data-need-none><span class="n" aria-hidden="true">✓<\/span><b>مفيش حاجة مستنية قرارك. ✓<\/b><\/div><\/div>/);
  // Nothing quiet: no fold. Everything quiet: the line alone, under the heading.
  const busy = today({ counts: { review: 1, late: 1, approvals: 2 } }, ['owner']);
  assert.doesNotMatch(busy, /na-allgood|na-quiet/);
  const calm = today({ counts: { myPending: 0, noPhoto: 0, pausedDesigns: 0 } }, ['catalogue']);
  assert.match(calm, /<h2 class="na-h2">محتاج منك دلوقتي<\/h2><button type="button" class="na-allgood"/);
  assert.match(calm, /كل ده تمام دلوقتي \(٣\)/);
});

test('Today\'s fold: a tap shows the quiet cards and folds them again; it stays as it was when Today is drawn again', () => {
  const window = { POD: fakePod('ar') };
  vm.runInNewContext(read('js/admin-today.js'), { window, Intl, Date });
  // A stand-in for the page's box: what the fold touches (the line's attribute, the list's `hidden`).
  const line = { attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } };
  const list = { hidden: true };
  let onClick = null;
  let wired = 0;
  const box = {
    innerHTML: '',
    addEventListener: (type, fn) => { if (type === 'click') { onClick = fn; wired += 1; } },
    contains: (x) => x === line,
    querySelector: (sel) => (sel === '[data-quiet]' ? list : null),
  };
  const draw = () => window.AdminToday.render(box, { counts: { review: 1, late: 0, fresh: 0 } }, { roles: ['owner'], can: () => true });
  draw();
  assert.match(box.innerHTML, /aria-expanded="false"/);
  assert.match(box.innerHTML, /data-quiet hidden>/);
  const tap = (target) => onClick({ target: { closest: (sel) => (sel === '[data-quiet-toggle]' ? target : null) } });
  tap(line);
  assert.deepStrictEqual([line.attrs['aria-expanded'], list.hidden], ['true', false], 'shown');
  // Drawn again (new numbers): still open; the listener is put on once.
  draw();
  assert.match(box.innerHTML, /aria-expanded="true"/);
  assert.doesNotMatch(box.innerHTML, /data-quiet hidden>/);
  assert.strictEqual(wired, 1);
  tap(line);
  assert.deepStrictEqual([line.attrs['aria-expanded'], list.hidden], ['false', true], 'folded again');
  tap(null);
  assert.strictEqual(list.hidden, true, 'a tap elsewhere does nothing');
  // Someone else signs in on the same page: folded.
  tap(line);
  window.AdminToday.render(box, { counts: { toMake: 1, late: 0 } }, { roles: ['operations'], can: () => true });
  assert.match(box.innerHTML, /aria-expanded="false"/);
});

// ---------- The words ----------
const pairs = Object.entries(WORDS);
test('the words: every text in English and Egyptian Arabic, with the same {placeholders}', () => {
  assert.ok(pairs.length > 60, `${pairs.length} texts`);
  for (const [k, v] of pairs) {
    assert.ok(k.startsWith('prb.'), k);
    assert.ok(Array.isArray(v) && v.length === 2 && v[0] && v[1], k);
    const holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
    assert.strictEqual(holes(v[0]), holes(v[1]), k);
    assert.doesNotMatch(v[0], /[؀-ۿ]/, `${k}: English`);
    assert.match(v[1], /[؀-ۿ]/, `${k}: Arabic`);
  }
});

test('the words: «الإدارة» / "Management", never the owner; never «محل»; no "·" in Arabic; plain Egyptian Arabic; nothing about VAT', () => {
  const FORMAL = /هل تريد|سيتم|تعذّر|تعذر|يمكنك|لم يتم|لا يوجد|لا توجد|جارٍ|جاري |الآن|حاليًا|يتجاوز|سيظهر|على أي حال/;
  for (const [k, [en, ar]] of pairs) {
    assert.doesNotMatch(ar, /صاحب الموقع|أصحاب الموقع|محل/, k);
    assert.doesNotMatch(en, /\bowners?\b/i, k);
    assert.doesNotMatch(ar, /·/, `${k}: the Arabic list mark is «، »`);
    assert.doesNotMatch(ar, FORMAL, k);
    assert.doesNotMatch(en, /\w\(s\)/, `${k}: counted words, not (s)`);
    assert.doesNotMatch(`${en} ${ar}`, /\bVAT\b|ضريبة|القيمة المضافة/i, k);
    assert.doesNotMatch(ar, /واتسابي/, k);
  }
});

test('the words: what happened, as the customer chose it, and the statuses, as approved', () => {
  assert.deepStrictEqual(WORDS['prb.kind.print'], ['The print doesn\'t match the design', 'الطباعة مش زي التصميم']);
  assert.deepStrictEqual(WORDS['prb.kind.damaged'], ['Arrived broken or damaged', 'وصلت مكسورة أو فيها عيب']);
  assert.deepStrictEqual(WORDS['prb.kind.wrong'], ['Wrong size or colour', 'مقاس أو لون غلط']);
  assert.deepStrictEqual(WORDS['prb.kind.missing'], ['A piece is missing', 'قطعة ناقصة']);
  assert.deepStrictEqual(WORDS['prb.kind.other'], ['Something else', 'حاجة تانية']);
  assert.deepStrictEqual(WORDS['prb.st.new'][1], 'جديدة');
  assert.deepStrictEqual(WORDS['prb.st.looking'][1], 'بنراجعها');
  assert.deepStrictEqual(WORDS['prb.st.solved'][1], 'اتحلت');
  assert.deepStrictEqual(WORDS['prb.chip.open'], ['Open', 'مفتوحة']);
  assert.deepStrictEqual(WORDS['prb.chip.solved'], ['Solved', 'اتحلت']);
  assert.deepStrictEqual(WORDS['prb.wholeOrder'], ['The whole order', 'الطلب كله']);
  assert.deepStrictEqual(WORDS['prb.a.wa'], ['Reply on WhatsApp', 'رد على واتساب']);
  assert.deepStrictEqual(WORDS['prb.a.remake'], ['Make it again', 'اعملها تاني']);
  assert.deepStrictEqual(WORDS['prb.a.refund'], ['Refund', 'رجّع فلوس']);
  assert.deepStrictEqual(WORDS['prb.a.none'], ['Close without action', 'اقفلها من غير إجراء']);
  assert.deepStrictEqual(WORDS['prb.design'][1], 'التصميم اللي وافق عليه');
  assert.deepStrictEqual(WORDS['prb.photos'][1], 'صور العميل');
  assert.deepStrictEqual(WORDS['prb.today.title'][1], 'مشاكل من العملاء');
});

test('the words: closing without action, as approved (issue #90)', () => {
  assert.deepStrictEqual(WORDS['prb.close.title'], ['Close this problem without action?', 'تقفل المشكلة من غير ما نعمل حاجة؟']);
  assert.deepStrictEqual(WORDS['prb.close.line'], ['Nothing is remade or refunded. The customer sees it as closed, and the reason is kept in its history.', 'مش هنعملها تاني ومش هنرجّع فلوس. العميل هيشوف إنها اتقفلت، والسبب بيتسجل في سجل المشكلة.']);
  assert.deepStrictEqual(WORDS['prb.close.why'], ['Why?', 'ليه؟']);
  assert.deepStrictEqual(WORDS['prb.why.whatsapp'], ['Sorted out on WhatsApp', 'اتحلت على واتساب']);
  assert.deepStrictEqual(WORDS['prb.why.customerOk'], ['The customer said it is fine', 'العميل قال خلاص']);
  assert.deepStrictEqual(WORDS['prb.why.notOurs'], ['Not a printing or shop fault', 'مش من الطباعة ولا من عندنا']);
  assert.deepStrictEqual(WORDS['prb.why.other'], ['Something else', 'حاجة تانية']);
  assert.deepStrictEqual(WORDS['prb.close.note'], ['Note (needed for "Something else")', 'ملاحظة (لازم لو اخترت «حاجة تانية»)']);
  assert.deepStrictEqual(WORDS['prb.close.ok'], ['Close it', 'اقفلها']);
  assert.deepStrictEqual(plain(ALL['me.cancel']), ['Cancel', 'إلغاء']);
  assert.deepStrictEqual(plain(ALL['sh.allClear']), ['All clear right now ({n})', 'كل ده تمام دلوقتي ({n})']);
  // The server keeps the same four reasons, and says them in the activity log with the same words.
  const app = fs.readFileSync(path.join(__dirname, '../src/app.js'), 'utf8');
  for (const k of H.CLOSE_WHY) assert.ok(app.includes(`${k}: { en: '${WORDS[`prb.why.${k}`][0]}', ar: '${WORDS[`prb.why.${k}`][1]}' }`), k);
});

test('every words key the screen and the Today card ask for is there (the families made from a key too), and the borrowed ones', () => {
  const used = new Set((SRC.match(/'prb\.[A-Za-z0-9.]+'/g) || []).map((s) => s.slice(1, -1)));
  const families = { 'prb.kind': H.KINDS, 'prb.end': H.ENDS, 'prb.st': H.STATUSES, 'prb.chip': H.CHIPS, 'prb.h': ['new', 'looking', 'solved'], 'prb.why': H.CLOSE_WHY, 'prb.close': ['pick', 'noteNeeded'], 'prb.today.late': ['one', 'two', 'few', 'many'] };
  for (const [base, ends] of Object.entries(families)) for (const e of ends) used.add(`${base}.${e}`);
  for (const k of (read('js/admin-today.js').match(/'prb\.[A-Za-z0-9.]+'/g) || []).map((s) => s.slice(1, -1))) used.add(k);
  assert.ok(used.has('prb.today.title') && used.has('prb.today.hint') && used.has('prb.today.late') && used.has('prb.today.lateOnly'));
  assert.ok(used.has('prb.close.title') && used.has('prb.h.closed'));
  const missing = [...used].filter((k) => !WORDS[k]);
  assert.deepStrictEqual(missing, []);
  // (Words borrowed from the rest of the dashboard: the Orders screen's refund, closing, the viewer, names.)
  const borrowed = [...new Set((SRC.match(/'(?:ord|sh|job|me)\.[A-Za-z0-9.]+'/g) || []).map((s) => s.slice(1, -1)))];
  assert.ok(borrowed.includes('ord.refundTitle') && borrowed.includes('sh.close'));
  for (const k of borrowed) assert.ok(Array.isArray(ALL[k]) && ALL[k][0] && ALL[k][1], k);
});

// ---------- The page ----------
test('the page: in-page dialogs only, no browser boxes; everything shown is escaped; refresh and panel rules', () => {
  assert.doesNotMatch(SRC, /\b(confirm|prompt|alert)\(/);
  // (What people typed is put in the page only through esc(): the views' test above feeds them markup.)
  assert.doesNotMatch(SRC, /\$\{(?:p|c|x|ph|s|item)\.(?:name|note|text|phone|byName|url|previewUrl)\}/);
  assert.doesNotMatch(SRC, /\$\{(?:what|who|name|title)\}/);
  // The 15-second refresh leaves the page alone while a dialog, the large picture or the phone's panel is open, a reply is typed.
  assert.match(SRC, /if \(auto && \(busy \|\| document\.querySelector\('dialog\[open\], \.na-zoom'\) \|\| panelEl\(\) \|\| typingIn\(box\)\)\) return;/);
  // Make it again: asks first, then the item back to Production with what happened, then the report solved.
  const remake = SRC.slice(SRC.indexOf('async function remake()'), SRC.indexOf('async function cashPlaces()'));
  assert.ok(remake.indexOf('o.ask(') < remake.indexOf("{ status: 'queued', redoReason: redoReason(") && remake.indexOf('redoReason(') < remake.indexOf("{ status: 'solved', resolution: 'remade' }"), 'ask, the item, then the report');
  // A refund waiting for Management (202) doesn't solve the report; the screen is drawn before the toast.
  const act = SRC.slice(SRC.indexOf('async function act('), SRC.indexOf('async function sendReply('));
  assert.match(act, /if \(!pending\(e\)\) failed = /);
  assert.ok(act.indexOf('render({ force: true })') < act.indexOf('if (ok) toast(t(done))') && act.indexOf('render({ force: true })') < act.indexOf("toast(failed, 'error')"), 'redraw first, then the toast');
  const refund = SRC.slice(SRC.indexOf('async function refund()'), SRC.indexOf('function dressCloseDialog()'));
  assert.ok(refund.length > 500 && refund.length < 4000);
  assert.ok(refund.indexOf("/refunds`, 'POST'") < refund.indexOf("resolution: 'refunded'"), 'the report is solved only after the refund is saved');
  // Closing without action: the dashboard's own dialog first (why; a note with "something else"), then the report closed
  // with the reason sent; never on one tap.
  const close = SRC.slice(SRC.indexOf('async function closeNone()'), SRC.indexOf('function goOrder()'));
  assert.ok(close.indexOf('o.ask(') > 0 && close.indexOf('o.ask(') < close.indexOf("{ status: 'solved', resolution: 'none', reason: got.reason"), 'ask, then close with the reason');
  assert.match(close, /if \(!got\) return;/);
  assert.match(close, /check: \(v\) => \{ const m = closeMissing\(v\);/);
  assert.match(SRC, /if \(a === 'none'\) return closeNone\(\);/);
  assert.doesNotMatch(SRC, /resolution: 'none' \}/, 'never closed without its reason');
  // The photos are read with the admin's sign-in.
  assert.match(SRC, /fetch\(url, \{ headers: \{ Authorization: `Bearer \$\{token\(\)\}` \} \}\)/);
});

test('the stylesheet keeps to its own screen and panel, with the dashboard\'s shaded rows', () => {
  const css = read('css/admin-problems.css');
  const sels = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]+\{/g, '').match(/[^{}]+(?=\{)/g).map((s) => s.trim()).filter(Boolean);
  // (#prb-ask: the close dialog, the dashboard's .ask-form with this screen's four reasons. Issue #90.)
  for (const s of sels) for (const one of s.split(',')) assert.match(one.trim(), /^(body\.na )?#(tab-problems|prb-panel|prb-ask)\b/, one.trim());
  // The close link is a quiet underlined link, still a full 44 px to tap; WhatsApp takes the whole row on a phone.
  assert.match(css, /#tab-problems \.prb-close, #prb-panel \.prb-close \{[^}]*min-height: 44px;[^}]*color: var\(--ink-2\);/);
  assert.match(css, /#prb-panel \.prb-actions \.btn-whatsapp, [^{]*\{ grid-column: 1 \/ -1; \}/);
  assert.match(css, /#prb-ask \.prb-reason \{[^}]*min-height: 44px;/);
  assert.match(css, /#tab-problems \.na-list > \.na-row:nth-child\(even of \.na-row\):not\(\.is-open\) \{ background-color: #f5f6f8; \}/);
});

test('the files are in admin.html, in order (words before common.js, the screen before admin.js, the style after the shell\'s)', () => {
  const html = read('admin.html');
  const at = (s) => html.indexOf(s);
  for (const f of ['/css/admin-problems.css', '/js/i18n-admin-problems.js', '/js/admin-problems.js']) assert.ok(at(f) > 0, `${f} in admin.html`);
  assert.ok(at('/css/admin-problems.css') > at('/css/admin-orders.css'));
  assert.ok(at('/js/i18n-admin-problems.js') > at('/js/i18n.js') && at('/js/i18n-admin-problems.js') < at('/js/common.js'));
  assert.ok(at('/js/admin-problems.js') > at('/js/admin-roles.js') && at('/js/admin-problems.js') < at('/js/admin.js'));
  assert.match(html, /<section id="tab-problems" hidden><\/section>/);
  assert.match(html, /data-tab="problems"/);
});

// #288 (approved design, card 6): the storekeeper's «اليوم»: «محتاج منك دلوقتي» above «صندوقي», a card only when
// something waits, in the order of their day, each opening its item in «المخزن»; the quiet line «ناقصين…».
test('Today, the storekeeper: their cards above «صندوقي», only what waits, each opening «المخزن»', () => {
  const wh = {
    whSlips: { n: 0 }, whBack: { n: 1, oldest: { id: 'ho1', no: 'WS-0003', orderNo: 'POD-1014', house: { en: 'Al Salam Press', ar: 'مطبعة السلام' } } },
    whReceive: { n: 2, oldest: { id: 'b1' } }, whTransfers: { n: 1, oldest: { id: 'tr2', no: 'TR-0002', from: { en: 'Main', ar: 'المخزن' }, to: { en: 'Packing room', ar: 'غرفة التغليف والشحن' } } },
    whCount: { n: 0 }, whShort: { n: 26 },
  };
  const html = today({ counts: {}, wh }, ['warehouse']);
  const block = html.slice(html.indexOf('<div data-wh-today>'), html.indexOf('data-bk-today'));
  assert.ok(block.length > 30, 'above «صندوقي»');
  assert.deepStrictEqual([...block.matchAll(/class="na-need ([^"]*)" data-need="(\w+)"/g)].map((m) => [m[2], m[1].trim()]), [['whBack', 'urgent'], ['whReceive', ''], ['whTransfers', 'odd']]);
  assert.match(block, /<span class="n">١<\/span><b>رجعت من المطابع والورش: عِدّ خاماتنا السادة<\/b><small>إيصال WS-0003 · POD-1014 · مطبعة السلام<\/small>/);
  assert.match(block, /data-need="whBack" data-go="warehouse" data-go-wh="ws" data-go-wh-opts="\{&quot;open&quot;:&quot;ho1&quot;,&quot;slip&quot;:null\}"/);
  assert.match(block, /data-need="whTransfers" data-go="warehouse" data-go-wh="tr"/);
  assert.match(block, /data-need="whShort" data-go="warehouse" data-go-wh="buy"[^>]*><b>ناقصين: الحسابات هي اللي بتطلبهم<\/b><span class="na-tag" aria-hidden="true">٢٦<\/span>/);
  // Nothing waiting: no block at all.
  const calm = today({ counts: {}, wh: { whSlips: { n: 0 }, whBack: { n: 0 }, whReceive: { n: 0 }, whTransfers: { n: 0 }, whCount: { n: 0 }, whShort: { n: 0 } } }, ['warehouse']);
  assert.doesNotMatch(calm, /data-wh-today|محتاج منك دلوقتي/);
  // Several slips to hand over: the list with the oldest in view.
  const many = today({ counts: {}, wh: { ...wh, whSlips: { n: 3, oldest: { id: 'ho9', no: 'WS-0009' } } } }, ['warehouse']);
  assert.match(many, /data-need="whSlips" data-go="warehouse" data-go-wh="ws" data-go-wh-opts="\{&quot;open&quot;:null,&quot;slip&quot;:null,&quot;focus&quot;:&quot;ho9&quot;\}"/);
  // Other roles: unchanged.
  assert.doesNotMatch(today({ counts: { toMake: 2 } }, ['operations']), /data-need="wh/);
});
