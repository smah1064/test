'use strict';

// «عند المطابع والورش» / "At printers & workshops" (public/js/admin-house-jobs.js; Management's approved design, 30 Nov
// 2026): the pure helpers (the chips and their counts, the search, the jobs grouped by printer or workshop, the five-step
// bar, the pill's state, a row's one action, the steps still to come, Cairo days and times), the views (lateness and
// quantity in Egyptian counting, the ready WhatsApp messages by the place's own name, everything typed escaped, the cost
// column and the buttons only for those who may see or use them), and the words (public/js/i18n-admin-house-jobs.js):
// both languages, the same {placeholders}, never «مورد» / "supplier" (Management's words, 30 Nov), never «محل», no "·".
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
const sandbox = { window: {} };
vm.runInNewContext(read('js/admin-house-jobs.js'), sandbox);
const M = sandbox.window.AdminHouseJobs;
const plain = (x) => JSON.parse(JSON.stringify(x));
const H = Object.fromEntries(Object.entries(M.helpers).map(([k, fn]) => [k, typeof fn !== 'function' ? plain(fn) : (...a) => { const r = fn(...a); return r && typeof r === 'object' ? plain(r) : r; }]));

const WORDS = (() => {
  const window = { POD_STRINGS: {} };
  vm.runInNewContext(read('js/i18n-admin-house-jobs.js'), { window });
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
  const num = (n) => new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', { maximumFractionDigits: 1 }).format(n);
  const t = (k, p) => {
    const pair = ALL[k];
    if (!pair) return k;
    const s = lang === 'ar' ? ar(pair[1]) : pair[0];
    return p ? s.replace(/\{(\w+)\}/g, (_, n) => (p[n] ?? '')) : s;
  };
  const form = (n) => (n === 1 ? 'one' : n === 2 ? 'two' : n % 100 >= 3 && n % 100 <= 10 ? 'few' : 'many');
  return {
    lang, t, num,
    esc: (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    sep: () => (lang === 'ar' ? '، ' : ' · '),
    tr: (v) => (v && typeof v === 'object' ? (lang === 'ar' && v.ar ? ar(v.ar) : v[lang] || v.en || '') : v == null ? '' : String(v)),
    money: (n) => new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-EG', { style: 'currency', currency: 'EGP', minimumFractionDigits: n % 1 ? 2 : 0 }).format(n),
    plural: (base, n, params) => t(`${base}.${form(n)}`, { ...params, n: num(n) }),
    packCopies: (lines) => (lines.length && lines.every((l) => l.size && l.size.pack) ? lines.reduce((s, l) => s + l.qty * (l.size.copies || 1), 0) : null),
    packWord: () => 'qty.copies',
  };
}
function view(lang, fn) {
  sandbox.window.POD = fakePod(lang);
  return fn(M.views);
}

// ---------- A board's worth of jobs, as GET /api/admin/house-jobs sends them (late first) ----------
const TODAY = '2026-11-30';
const job = (id, house, extra = {}) => ({
  itemId: id, orderId: `o-${id}`, orderNumber: `POD-10${id.length}${id.charCodeAt(0) % 10}`, customer: 'منى علي', productName: { en: 'T-shirt', ar: 'تيشيرت' },
  color: { name: { en: 'Black', ar: 'أسود' } }, size: { label: 'M' }, quantities: null, pieces: 1, preview: null, status: 'queued', deliverBy: null, late: 0, waitsSample: false,
  ...extra, house: { state: 'away', step: 'sent', houseId: house, houseName: house === 'nour' ? 'مطبعة النور' : 'ورشة الأمل', at: '2026-11-22T09:40:00Z', due: null, needsSample: false, samples: [], sample: null, log: [], ...(extra.house || {}) },
});
const JOBS = [
  job('a', 'nour', { late: 2, pieces: 12, house: { step: 'received', due: '2026-11-28' } }),
  job('b', 'amal', { late: 4, house: { step: 'working', due: '2026-11-26' } }),
  job('c', 'nour', { house: { step: 'ready', due: '2026-12-01' } }),
  job('d', 'nour', { house: { step: 'sent', due: '2026-12-03' } }),
  job('e', 'amal', { waitsSample: true, house: { step: 'received', due: '2026-12-02', needsSample: true } }),
  job('f', 'amal', { house: { step: 'working', due: '2026-12-02' } }),
  job('g', 'nour', { house: { state: 'back', step: 'back', due: '2026-11-29' } }),
];
const HOUSES = [
  { id: 'amal', name: 'ورشة الأمل', whatsapp: '201112223344', notes: '', out: 3, onTime: 72, timed: 10, avgDays: 3.8, sentMonth: 30, redosMonth: 2 },
  { id: 'nour', name: 'مطبعة النور', whatsapp: '201001112222', notes: 'طباعة DTF وملابس', out: 4, onTime: 91, timed: 20, avgDays: 2.4, sentMonth: 12, redosMonth: 0, owed: 3450 },
  { id: 'idle', name: 'مطبعة فاضية', whatsapp: null, notes: '', out: 0, onTime: null, timed: 0, avgDays: null, sentMonth: 0, redosMonth: 0 },
];
const ids = (list) => list.map((j) => j.itemId);

test('loads without a page: init, show, count, onLang, reset, the helpers and the views', () => {
  for (const k of ['init', 'show', 'count', 'onLang', 'reset']) assert.strictEqual(typeof M[k], 'function', k);
  for (const k of ['rowHtml', 'groupHtml', 'jobHtml', 'tilesHtml', 'chipsHtml', 'waText', 'qtyWords', 'lateWords']) assert.strictEqual(typeof M.views[k], 'function', k);
  assert.deepStrictEqual(H.STEPS, ['sent', 'received', 'working', 'ready', 'back']);
  assert.deepStrictEqual(H.CHIPS, ['all', 'late', 'sent', 'working', 'ready', 'back', 'sampleIn', 'sample']);
});

// ---------- Chips, counts, search ----------
test('the chips and their counts: late, not confirmed, in progress (has it + being made), ready, back, waiting for a sample', () => {
  assert.deepStrictEqual(H.countsOf(JOBS), { all: 7, late: 2, sent: 1, working: 4, ready: 1, back: 1, sampleIn: 0, sample: 1 });
  assert.deepStrictEqual(ids(H.filterJobs(JOBS, 'late')), ['a', 'b']);
  assert.deepStrictEqual(ids(H.filterJobs(JOBS, 'sent')), ['d']);
  assert.deepStrictEqual(ids(H.filterJobs(JOBS, 'working')), ['a', 'b', 'e', 'f']);
  assert.deepStrictEqual(ids(H.filterJobs(JOBS, 'ready')), ['c']);
  assert.deepStrictEqual(ids(H.filterJobs(JOBS, 'back')), ['g']);
  assert.deepStrictEqual(ids(H.filterJobs(JOBS, 'sample')), ['e']);
  assert.deepStrictEqual(ids(H.filterJobs(JOBS, 'all')), ids(JOBS), 'the server\'s order kept');
  assert.deepStrictEqual(ids(H.filterJobs(JOBS, 'nonsense')), ids(JOBS));
  assert.deepStrictEqual(H.countsOf(null), { all: 0, late: 0, sent: 0, working: 0, ready: 0, back: 0, sampleIn: 0, sample: 0 });
  // (Back with us: never late, never waiting for its sample.)
  assert.strictEqual(H.chipHas(job('x', 'nour', { late: 3, waitsSample: true, house: { state: 'back', step: 'back' } }), 'late'), false);
  assert.strictEqual(H.chipHas(job('x', 'nour', { late: 3, waitsSample: true, house: { state: 'back', step: 'back' } }), 'sample'), false);
});

test('the search: the order number (with or without POD-, # or Arabic digits), the place, the customer, the product in either language', () => {
  const list = [job('a', 'nour', { orderNumber: 'POD-1048', customer: 'Mona Ali', productName: { en: 'Hoodie', ar: 'هودي' } }), job('b', 'amal', { orderNumber: 'POD-1050', customer: 'سارة حسن' })];
  for (const q of ['1048', 'POD-1048', 'pod-1048', '#1048', '١٠٤٨', ' 1048 ']) assert.deepStrictEqual(ids(H.filterJobs(list, 'all', q)), ['a'], q);
  assert.deepStrictEqual(ids(H.filterJobs(list, 'all', 'النور')), ['a']);
  assert.deepStrictEqual(ids(H.filterJobs(list, 'all', 'الامل')), ['b'], 'أ and ا are the same letter to the search');
  assert.deepStrictEqual(ids(H.filterJobs(list, 'all', 'mona')), ['a']);
  assert.deepStrictEqual(ids(H.filterJobs(list, 'all', 'ساره')), ['b'], 'ة and ه too');
  assert.deepStrictEqual(ids(H.filterJobs(list, 'all', 'hoodie')), ['a']);
  assert.deepStrictEqual(ids(H.filterJobs(list, 'all', 'هودي mona')), ['a'], 'every word');
  assert.deepStrictEqual(ids(H.filterJobs(list, 'all', 'تيشيرت')), ['b']);
  assert.deepStrictEqual(ids(H.filterJobs(list, 'all', 'zzz')), []);
  assert.deepStrictEqual(ids(H.filterJobs(list, 'late', 'النور')), [], 'with the chip');
});

test('grouped by printer or workshop: in the order of their first job, a place with nothing listed left out', () => {
  const g = H.groupJobs(JOBS, HOUSES);
  assert.deepStrictEqual(g.map((x) => x.house.id), ['nour', 'amal'], 'the one with the first (late) job first');
  assert.deepStrictEqual(ids(g[0].jobs), ['a', 'c', 'd', 'g']);
  assert.deepStrictEqual(ids(g[1].jobs), ['b', 'e', 'f']);
  assert.strictEqual(g[0].house.owed, 3450, 'its record with it');
  // (A place that is no longer in the list: its own name from the job.)
  const gone = H.groupJobs([job('z', 'old', { house: { houseName: 'مطبعة قديمة' } })], HOUSES);
  assert.strictEqual(gone[0].house.name, 'مطبعة قديمة');
  assert.deepStrictEqual(H.groupJobs([], HOUSES), []);
});

// ---------- One job's state ----------
test('the five-step bar: green up to where it is, red on the next step when the agreed day has passed', () => {
  assert.deepStrictEqual(H.barOf(job('x', 'n', { house: { step: 'sent' } })), ['done', 'todo', 'todo', 'todo', 'todo']);
  assert.deepStrictEqual(H.barOf(job('x', 'n', { late: 2, house: { step: 'received' } })), ['done', 'done', 'late', 'todo', 'todo']);
  assert.deepStrictEqual(H.barOf(job('x', 'n', { house: { step: 'ready' } })), ['done', 'done', 'done', 'done', 'todo']);
  assert.deepStrictEqual(H.barOf(job('x', 'n', { house: { state: 'back', step: 'back' } })), ['done', 'done', 'done', 'done', 'done']);
  assert.deepStrictEqual(H.barOf(job('x', 'n', { house: { step: 'odd' } })), ['done', 'todo', 'todo', 'todo', 'todo'], 'an unknown step reads as sent');
});

test('the pill\'s state: late first, then back, ready, the sample, the step; its colour', () => {
  const st = (extra) => H.stateOf(job('x', 'n', extra));
  assert.strictEqual(st({ late: 1, house: { step: 'sent' } }), 'late');
  assert.strictEqual(st({ late: 1, waitsSample: true, house: { step: 'received' } }), 'late');
  assert.strictEqual(st({ house: { state: 'back', step: 'back' } }), 'back');
  assert.strictEqual(st({ house: { step: 'ready' } }), 'ready');
  assert.strictEqual(st({ waitsSample: true, house: { step: 'received' } }), 'sample');
  assert.strictEqual(st({ waitsSample: true, house: { step: 'sent' } }), 'sent', 'not confirmed yet comes first');
  assert.strictEqual(st({ house: { step: 'working' } }), 'working');
  assert.deepStrictEqual([H.TONE.late, H.TONE.sent, H.TONE.ready, H.TONE.back, H.TONE.working], ['red', 'amber', 'blue', 'green', 'grey']);
});

test('a row\'s one action: back → fine / a problem, ready → we collected it, late → ask them, not confirmed → remind them, else open', () => {
  const w = { work: true, wa: '201001112222' };
  assert.strictEqual(H.rowAction(JOBS[6], w), 'check');
  assert.strictEqual(H.rowAction(JOBS[2], w), 'collect');
  assert.strictEqual(H.rowAction(JOBS[0], w), 'ask');
  assert.strictEqual(H.rowAction(JOBS[3], w), 'remind');
  assert.strictEqual(H.rowAction(JOBS[5], w), 'open');
  assert.strictEqual(H.rowAction(JOBS[0], { work: true }), 'open', 'no WhatsApp number: open');
  for (const j of JOBS) assert.strictEqual(H.rowAction(j, { work: false, wa: '2010' }), 'open', 'read only: open, nothing else');
});

test('the steps still to mark by hand and those still to come; the ones a needed sample holds back', () => {
  assert.deepStrictEqual(H.nextSteps(job('x', 'n', { house: { step: 'sent' } })), ['received', 'working', 'ready', 'back']);
  assert.deepStrictEqual(H.nextSteps(job('x', 'n', { house: { step: 'working' } })), ['ready', 'back']);
  assert.deepStrictEqual(H.nextSteps(job('x', 'n', { house: { step: 'ready' } })), ['back']);
  assert.deepStrictEqual(H.nextSteps(JOBS[6]), []);
  assert.deepStrictEqual(H.futureSteps(job('x', 'n', { house: { step: 'sent' } })), ['received', 'working', 'ready', 'back', 'checked']);
  assert.deepStrictEqual(H.futureSteps(job('x', 'n', { house: { step: 'ready' } })), ['back', 'checked']);
  assert.deepStrictEqual(H.futureSteps(JOBS[6]), ['checked']);
  assert.strictEqual(H.needsSampleFirst(JOBS[4], 'working'), true);
  assert.strictEqual(H.needsSampleFirst(JOBS[4], 'back'), true);
  assert.strictEqual(H.needsSampleFirst(JOBS[4], 'received'), false);
  assert.strictEqual(H.needsSampleFirst(JOBS[5], 'working'), false);
});

test('days: whole days between, days left to the agreed day (none once late, ready or without a day), the "on time" colour', () => {
  assert.strictEqual(H.daysBetween('2026-11-28', '2026-11-30'), 2);
  assert.strictEqual(H.daysBetween('2026-11-30', '2026-12-02'), 2);
  assert.strictEqual(H.daysBetween('2027-03-27', '2027-03-29'), 2, 'over a clock change');
  assert.strictEqual(H.leftDays(JOBS[5], TODAY), 2);
  assert.strictEqual(H.leftDays(job('x', 'n', { house: { step: 'working', due: TODAY } }), TODAY), 0);
  assert.strictEqual(H.leftDays(JOBS[0], TODAY), null, 'late');
  assert.strictEqual(H.leftDays(JOBS[2], TODAY), null, 'ready');
  assert.strictEqual(H.leftDays(job('x', 'n', { house: { step: 'working' } }), TODAY), null, 'no day');
  assert.deepStrictEqual([95, 85, 84, 60, 59, 0, null].map(H.onTimeTone), ['green', 'green', 'amber', 'amber', 'red', 'red', '']);
});

test('Cairo days and times: the day a moment falls on in Cairo, a day in words without a comma, the time', () => {
  assert.strictEqual(H.cairoDay('2026-11-29T22:30:00Z'), '2026-11-30', 'past midnight in Cairo');
  assert.strictEqual(H.cairoDay('bad'), '');
  assert.strictEqual(H.dayText('2026-11-28', 'ar'), 'السبت ٢٨ نوفمبر');
  assert.strictEqual(H.dayText('2026-11-28', 'en'), 'Saturday 28 November');
  assert.strictEqual(H.dayText('', 'ar'), '');
  assert.match(H.timeText('2026-11-22T09:40:00Z', 'ar'), /^١١:٤٠/);
  assert.strictEqual(H.whenText('2026-11-22T09:40:00Z', 'en'), 'Sunday 22 November 11:40 am');
});

test('the WhatsApp link: wa.me/<digits> with the text typed (encoded), none without a number', () => {
  const link = H.waLink('201001112222', 'أهلًا مطبعة النور، طلب #1048 & كده?');
  assert.ok(link.startsWith('https://wa.me/201001112222?text='));
  assert.strictEqual(decodeURIComponent(link.split('?text=')[1]), 'أهلًا مطبعة النور، طلب #1048 & كده?');
  assert.strictEqual(H.waLink('201001112222'), 'https://wa.me/201001112222');
  assert.strictEqual(H.waLink(null, 'x'), '');
  assert.strictEqual(H.waLink('٢٠١٠٠١١١٢٢٢٢', ''), 'https://wa.me/201001112222');
});

// ---------- Words ----------
test('lateness, days left and quantities in Egyptian counting (and English)', () => view('ar', (V) => {
  assert.deepStrictEqual([1, 2, 3, 10, 11, 25].map(V.lateWords), ['متأخر يوم', 'متأخر يومين', 'متأخر ٣ أيام', 'متأخر ١٠ أيام', 'متأخر ١١ يوم', 'متأخر ٢٥ يوم']);
  assert.deepStrictEqual([0, 1, 2, 4].map(V.leftWords), ['معادها النهارده', 'باقي يوم', 'باقي يومين', 'باقي ٤ أيام']);
  assert.deepStrictEqual([1, 2, 3, 12].map((n) => V.qtyWords({ pieces: n })), ['قطعة واحدة', 'قطعتين', '٣ قطع', '١٢ قطعة']);
  assert.strictEqual(V.qtyWords({ pieces: 2, quantities: [{ qty: 2, size: { pack: true, copies: 100 } }] }), '٢٠٠ نسخة', 'packs: their copies');
  assert.strictEqual(V.stateWords(JOBS[5], TODAY), 'شغالين عليها، باقي يومين');
  assert.strictEqual(V.stateWords(JOBS[0], TODAY), 'متأخر يومين');
  assert.strictEqual(V.stateWords(JOBS[3], TODAY), 'مستني تأكيدهم');
  view('en', (E) => {
    assert.deepStrictEqual([1, 2, 5].map(E.lateWords), ['1 day late', '2 days late', '5 days late']);
    assert.deepStrictEqual([1, 12].map((n) => E.qtyWords({ pieces: n })), ['1 piece', '12 pieces']);
    assert.strictEqual(E.stateWords(JOBS[5], TODAY), 'Being made, 2 days left');
  });
}));

test('the ready WhatsApp messages: the place by its own name, the order, the item and how many, the days; Arabic and English', () => view('ar', (V) => {
  const j = job('a', 'nour', { orderNumber: 'POD-1048', pieces: 12, house: { due: '2026-11-28', at: '2026-11-22T09:40:00Z' } });
  const ask = V.waText('ask', j, HOUSES[1]);
  assert.strictEqual(ask, 'أهلًا مطبعة النور، بخصوص شغلانة طلب ⁦POD-1048⁩ (تيشيرت، أسود، M، ١٢ قطعة) اللي اتبعتتلكم يوم الأحد ٢٢ نوفمبر: وصلت لفين؟ المعاد اللي اتفقنا عليه السبت ٢٨ نوفمبر.');
  assert.match(V.waText('remind', j, HOUSES[1]), /^أهلًا مطبعة النور، بنفكّركم بشغلانة طلب .*ياريت تأكدولنا إنها وصلتكم\. المعاد اللي اتفقنا عليه السبت ٢٨ نوفمبر\.$/);
  const noDue = job('a', 'nour', { orderNumber: 'POD-1048' });
  assert.match(V.waText('ask', noDue, HOUSES[1]), /وهتبقى جاهزة إمتى؟$/);
  assert.match(V.waText('remind', noDue, HOUSES[1]), /وهتبقى جاهزة إمتى\.$/);
  const bad = job('a', 'nour', { orderNumber: 'POD-1048', house: { sample: { ok: false, n: 1, note: 'اللون باهت' } } });
  assert.strictEqual(V.waText('sampleBad', bad, HOUSES[1]), 'أهلًا مطبعة النور، بخصوص عينة شغلانة طلب ⁦POD-1048⁩ (تيشيرت، أسود، M): فيها مشكلة: اللون باهت. ياريت تظبطوها وتبعتولنا صورة عينة جديدة قبل ما تكملوا الباقي.');
  assert.match(V.waText('sampleBad', bad, HOUSES[1], { why: 'مقلوبة' }), /فيها مشكلة: مقلوبة\./);
  // (No place record: the job's own name for it.)
  assert.match(V.waText('ask', j, null), /^أهلًا مطبعة النور،/);
  for (const s of [ask, V.waText('sampleBad', bad, HOUSES[1])]) assert.doesNotMatch(s, /مورد|·/);
  view('en', (E) => {
    assert.strictEqual(E.waText('ask', j, { name: 'Al Nour Press' }), 'Hello Al Nour Press, about the job for order ⁦POD-1048⁩ (T-shirt · Black · M, 12 pieces) we sent you on Sunday 22 November: how far along is it? The day we agreed is Saturday 28 November.');
    assert.doesNotMatch(E.waText('remind', j, { name: 'X' }), /supplier/i);
  });
}));

// ---------- The views ----------
const ctxOf = (extra = {}) => ({ today: TODAY, work: true, money: true, ...extra });
test('a row: the item, the order and the customer (escaped), how many, the bar and its pill, the days, the cost, one action', () => view('ar', (V) => {
  const j = job('a', 'nour', { orderNumber: 'POD-1048', customer: '<b>منى</b>', pieces: 12, late: 2, cost: { amount: 680, priced: true }, house: { step: 'received', due: '2026-11-28' } });
  const html = V.rowHtml(j, { ...ctxOf(), wa: '201001112222', house: HOUSES[1] });
  assert.match(html, /class="hj-row is-late"/);
  assert.match(html, /تيشيرت، أسود، M/);
  assert.match(html, /طلب ⁦POD-1048⁩، <bdi dir="auto">&lt;b&gt;منى&lt;\/b&gt;<\/bdi>/);
  assert.doesNotMatch(html, /<b>منى/);
  assert.match(html, /١٢ قطعة/);
  assert.match(html, /<i class="done"><\/i><i class="done"><\/i><i class="late"><\/i><i class="todo"><\/i><i class="todo"><\/i>/);
  assert.match(html, /data-hj-state="late">متأخر يومين</);
  assert.match(html, /class="hj-c hj-due late">.*السبت ٢٨ نوفمبر/s);
  assert.match(html, /data-hj-cost>.*٦٨٠/s);
  assert.match(html, /data-hj-wa="ask">اسألهم</);
  // Not priced: «من غير سعر»; no amounts: no cost at all.
  assert.match(V.rowHtml({ ...j, cost: { amount: 0, priced: false } }, ctxOf()), /من غير سعر/);
  assert.doesNotMatch(V.rowHtml({ ...j, cost: undefined }, ctxOf({ money: false })), /data-hj-cost/);
  // Read only: «افتح», nothing that changes the job.
  const ro = V.rowHtml(JOBS[6], ctxOf({ work: false }));
  assert.match(ro, /data-hj-open="g">افتح</);
  assert.doesNotMatch(ro, /data-hj-act/);
  assert.match(V.rowHtml(JOBS[6], ctxOf()), /data-hj-act="ok"[^>]*>سليمة ✓<.*data-hj-act="bad"[^>]*>فيها مشكلة</s);
  assert.match(V.rowHtml(JOBS[2], ctxOf()), /data-hj-act="back"[^>]*>استلمناها</);
  assert.match(V.rowHtml(JOBS[3], { ...ctxOf(), wa: '2010', house: HOUSES[1] }), /data-hj-wa="remind">فكّرهم</);
  assert.match(V.rowHtml(job('x', 'n', { house: { at: new Date().toISOString() } }), { ...ctxOf(), today: H.cairoDay(new Date().toISOString()) }), /النهارده /);
  assert.match(V.rowHtml(JOBS[3], ctxOf()), /الأحد ٢٢ نوفمبر/);
  assert.match(V.rowHtml(job('x', 'n'), ctxOf()), /من غير معاد/);
}));

test('a place\'s header: its record as pills (on time coloured, days on average, made again, what we owe), its WhatsApp; empty ones left out', () => view('ar', (V) => {
  const [nour, amal] = H.groupJobs(JOBS, HOUSES);
  const a = V.groupHtml(nour, ctxOf());
  assert.match(a, /مطبعة النور/);
  assert.match(a, /طباعة DTF وملابس<\/bdi>، ٤ شغلانات برة/);
  assert.match(a, /na-tag hj-tag green"[^>]*data-hj-ontime>في المعاد ٩١٪</);
  assert.match(a, /data-hj-avg>متوسط ٢٫٤ يوم</);
  assert.match(a, /data-hj-owed>ليه علينا .*٣٬٤٥٠/);
  assert.doesNotMatch(a, /data-hj-redos/, 'none made again');
  assert.match(a, /href="https:\/\/wa\.me\/201001112222"[^>]*data-hj-house-wa>واتساب</);
  assert.match(a, /<span>التكلفة<\/span>/, 'the cost column');
  const b = V.groupHtml(amal, ctxOf({ money: false }));
  assert.match(b, /amber"[^>]*data-hj-ontime>في المعاد ٧٢٪/);
  assert.match(b, /data-hj-redos>أعاد ٢ من ٣٠ الشهر ده</);
  assert.doesNotMatch(b, /data-hj-owed|التكلفة|data-hj-cost/, 'no amounts: no cost column, no owed');
  const bare = V.groupHtml({ house: { ...HOUSES[2], out: 1 }, jobs: [JOBS[5]] }, ctxOf());
  assert.doesNotMatch(bare, /data-hj-ontime|data-hj-avg|data-hj-house-wa/);
  assert.match(bare, /شغلانة واحدة برة/);
  // (Under a day on average: in words, never «متوسط ٠ يوم».)
  assert.match(V.groupHtml({ house: { ...HOUSES[2], avgDays: 0 }, jobs: [JOBS[5]] }, ctxOf()), /data-hj-avg>متوسط أقل من يوم</);
  assert.match(V.groupHtml({ house: { ...HOUSES[2], avgDays: 1 }, jobs: [JOBS[5]] }, ctxOf()), /data-hj-avg>متوسط يوم</);
}));

test('tiles and chips: the counts in Arabic digits, «مستني عينة» only when a job waits for one', () => view('ar', (V) => {
  const c = H.countsOf(JOBS);
  const tiles = V.tilesHtml(c);
  assert.match(tiles, /data-hj-tile="out"><b>٧<\/b><span class="hj-tile-l">شغلانة برة عند المطابع والورش<\/span><span class="hj-tile-s">برة<\/span>/);
  assert.match(tiles, /<span class="hj-tile-l">متأخرة أو بعد معاد العميل<\/span><span class="hj-tile-s">متأخرة<\/span>/, 'the late tile counts the customer\'s day at risk too');
  assert.match(tiles, /hj-tile red hot" data-hj-chip="late" data-hj-tile="late"><b>٢</);
  assert.match(tiles, /لسه ما أكدوش الاستلام/);
  const chips = V.chipsHtml(c, 'late');
  assert.match(chips, /na-chip on" data-hj-chip="late" aria-pressed="true">متأخر <span class="hj-n">\(٢\)/);
  assert.match(chips, /مستني عينة <span class="hj-n">\(١\)/);
  assert.doesNotMatch(V.chipsHtml({ ...c, sample: 0 }, 'all'), /data-hj-chip="sample"/);
}));

const LOG = [
  { at: '2026-11-22T09:40:00Z', by: 'أحمد', kind: 'sent', channel: 'whatsapp', files: ['PNG للطباعة', 'صورة المعاينة'], due: '2026-11-28', needsSample: true },
  { at: '2026-11-22T10:05:00Z', by: 'أحمد', kind: 'step', step: 'received' },
  { at: '2026-11-23T10:05:00Z', by: 'owner', kind: 'samplePhoto', n: 1 },
  { at: '2026-11-23T11:05:00Z', by: 'أحمد', kind: 'sampleBad', n: 1, text: 'اللون باهت' },
  { at: '2026-11-24T11:05:00Z', by: 'أحمد', kind: 'due', due: '2026-11-28', was: '2026-11-27' },
  { at: '2026-11-25T11:05:00Z', by: 'أحمد', kind: 'note', text: 'الفيلم خلص <باقي> الكبس' },
];
test('the job: the top card (late in red), its story in Cairo time with who did it, the steps to come, the sample, the money, the buttons', () => view('ar', (V) => {
  const j = job('a', 'nour', { orderNumber: 'POD-1048', pieces: 12, late: 2, deliverBy: '2026-12-03', waitsSample: true, cost: { amount: 680, priced: true },
    house: { step: 'received', due: '2026-11-28', needsSample: true, samples: [{ n: 1, at: '2026-11-23T10:05:00Z', by: 'owner' }], sample: { ok: false, n: 1, note: 'اللون باهت' }, log: LOG } });
  const html = V.jobHtml(j, { ...ctxOf(), house: HOUSES[1], blob: () => '' });
  assert.match(html, /<h2 id="hj-h"><bdi dir="auto">تيشيرت، أسود، M، ١٢ قطعة</);
  assert.match(html, /hj-card hj-top late/);
  assert.match(html, /class="hj-red" data-hj-due>السبت ٢٨ نوفمبر \(متأخر يومين\)/);
  assert.match(html, /data-hj-order>⁦POD-1048⁩، <bdi dir="auto">منى علي<\/bdi>، لازم يوصل الخميس ٣ ديسمبر/);
  assert.match(html, /اتبعتت لـمطبعة النور على واتساب \(PNG للطباعة \+ صورة المعاينة\)، معادها السبت ٢٨ نوفمبر، ومحتاجة عينة الأول/);
  assert.match(html, /<small>الأحد ٢٢ نوفمبر ١١:٤٠ ص، أحمد<\/small>/, 'Cairo time (UTC+2 in winter)');
  assert.match(html, /أكدوا الاستلام/);
  assert.match(html, /المعاد بقى السبت ٢٨ نوفمبر \(كان الجمعة ٢٧ نوفمبر\)/);
  assert.match(html, /ملاحظة: &quot;الفيلم خلص &lt;باقي&gt; الكبس&quot;/);
  assert.match(html, /class="now" data-hj-log="note"/, 'the latest line is "now"');
  assert.match(html, /data-hj-future="working"><span>شغالين عليها<.*data-hj-future="checked"><span>اتفحصت</s);
  assert.match(html, /<h3>عينة من مطبعة النور<\/h3>/);
  assert.match(html, /data-hj-photo="\/api\/admin\/items\/a\/house-sample\/1\?v=2026-11-23T10%3A05%3A00Z"/, 'a whole item: no ?job=, the time of the photo');
  assert.match(html, /data-hj-verdict="bad">العينة فيها مشكلة: اللون باهت/);
  assert.match(html, /data-hj-tell>قولّهم على واتساب</);
  assert.match(html, /type="file" accept="image\/\*" data-hj-file/);
  assert.match(html, /data-hj-needs checked/);
  assert.match(html, /التكلفة \(من قائمة أسعارهم\)<\/dt><dd data-hj-money><b>.*٦٨٠/);
  assert.match(html, /data-hj-wa="ask">اسألهم على واتساب \(رسالة جاهزة\)</);
  assert.match(html, /data-hj="due">غيّر المعاد</);
  assert.match(html, /data-hj="note">اكتب ملاحظة</);
  // (Waiting for a new sample: the steps the server refuses are off, with the reason; none is the main button.)
  assert.match(html, /data-hj-why>مستنيين صورة العينة منهم، وبعدها نقول إنها تمام</);
  assert.match(html, /<button type="button" class="btn" data-hj-step="working" disabled aria-describedby="hj-why">شغالين عليها<.*data-hj-step="ready" disabled[^>]*>جاهزة للاستلام<.*data-hj-step="back" disabled[^>]*>استلمناها</s);
  assert.doesNotMatch(html, /hj-next/);
  assert.match(html, /class="btn btn-primary hj-add"/, 'adding the new photo is the main action');
  // No sample needed: the next step is the main button, the later ones under it.
  const free = V.jobHtml({ ...j, waitsSample: false, house: { ...j.house, needsSample: false, samples: [], sample: null } }, { ...ctxOf(), house: HOUSES[1] });
  assert.match(free, /btn btn-primary hj-next hj-wide" data-hj-step="working">شغالين عليها</);
  assert.match(free, /data-hj-step="ready">جاهزة للاستلام<.*data-hj-step="back">استلمناها</s);
  assert.doesNotMatch(free, /disabled|data-hj-why/);
  // A photo not checked yet: fine / a problem, «العينة تمام ✓» the main action; the steps off with «مستنيين نقول إن العينة تمام».
  const wait = V.jobHtml({ ...j, house: { ...j.house, sample: null } }, { ...ctxOf(), house: HOUSES[1] });
  assert.match(wait, /class="btn btn-primary" data-hj="sampleOk">العينة تمام ✓<.*data-hj="sampleBad">العينة فيها مشكلة</s);
  assert.match(wait, /data-hj-verdict="wait"/);
  assert.match(wait, /data-hj-why>مستنيين نقول إن العينة تمام</);
  assert.match(wait, /data-hj-step="working" disabled/);
  assert.doesNotMatch(wait, /hj-next|btn-primary hj-add/);
  // Not confirmed yet, a sample needed: «استلموا الشغلانة» is still the main button; the rest off.
  const sent = V.jobHtml({ ...j, late: 0, house: { ...j.house, step: 'sent', samples: [], sample: null } }, { ...ctxOf(), house: HOUSES[1] });
  assert.match(sent, /btn btn-primary hj-next hj-wide" data-hj-step="received">استلموا الشغلانة</);
  assert.match(sent, /data-hj-step="working" disabled/);
  assert.doesNotMatch(sent, /btn-primary hj-add/);
  // Read only (Finance): the story and the money, no buttons, no upload, no switch.
  const ro = V.jobHtml(j, { ...ctxOf({ work: false }), house: HOUSES[1] });
  for (const re of [/data-hj-step=/, /data-hj="(due|note|ok|bad|sampleOk|sampleBad)"/, /data-hj-file/, /data-hj-needs/, /data-hj-wa=/, /data-hj-tell/]) assert.doesNotMatch(ro, re);
  assert.match(ro, /data-hj-verdict="bad">العينة فيها مشكلة: اللون باهت/, 'the problem is read, without «قولّهم على واتساب»');
  assert.match(ro, /للقراءة بس/);
  assert.match(ro, /data-hj-money-card/);
  // No amounts: no money card.
  assert.doesNotMatch(V.jobHtml({ ...j, cost: undefined }, { ...ctxOf({ money: false }), house: HOUSES[1] }), /data-hj-money-card|الفلوس/);
  // Back with us: fine / a problem, a note; no steps, no agreed day to change.
  const back = V.jobHtml(JOBS[6], { ...ctxOf(), house: HOUSES[1] });
  assert.match(back, /data-hj="ok">سليمة ✓<.*data-hj="bad">فيها مشكلة</s);
  assert.doesNotMatch(back, /data-hj-step=|data-hj="due"/);
  // No sample needed and no photos: only the switch (off), for those who work on it.
  const plainJob = V.jobHtml(JOBS[5], { ...ctxOf(), house: HOUSES[0] });
  assert.match(plainJob, /hj-card slim" data-hj-sample>/);
  assert.match(plainJob, /data-hj-needs>/);
  assert.doesNotMatch(V.jobHtml(JOBS[5], { ...ctxOf({ work: false }), house: HOUSES[0] }), /data-hj-sample/);
  // No WhatsApp number: said instead of the button.
  assert.match(V.jobHtml(JOBS[5], { ...ctxOf(), house: HOUSES[2] }), /مفيش رقم واتساب متسجل لـمطبعة فاضية/);
}));

test('the whole screen in English: the same parts, English words', () => view('en', (V) => {
  const html = V.groupHtml(H.groupJobs(JOBS, HOUSES)[0], ctxOf()) + V.jobHtml(JOBS[0], { ...ctxOf(), house: HOUSES[1] }) + V.tilesHtml(H.countsOf(JOBS)) + V.chipsHtml(H.countsOf(JOBS), 'all');
  assert.match(html, /On time 91%/);
  assert.match(html, /2.4 days on average/);
  assert.match(html, /Ask them on WhatsApp/);
  assert.match(html, /jobs out at printers &amp; workshops/);
  assert.doesNotMatch(html, /supplier/i);
  assert.match(html, /We collected it|They have it/);
}));

// ---------- The customer's delivery day (#123, 1.1) and a sample here for our check (#123, 1.2) ----------
test('the customer\'s day: after it (the printer\'s day later), gone by, or fine; red, counted as late, sorted to the top', () => {
  const after = job('x', 'amal', { orderNumber: 'POD-1014', deliverBy: '2026-12-03', house: { step: 'sent', due: '2026-12-05' } });
  const past = job('y', 'nour', { deliverBy: '2026-11-29', house: { step: 'working', due: '2026-12-02' } });
  const fine = job('z', 'nour', { deliverBy: '2026-12-08', house: { step: 'working', due: '2026-12-05' } });
  const same = job('w', 'nour', { deliverBy: '2026-12-05', house: { step: 'working', due: '2026-12-05' } });
  assert.strictEqual(H.customerRisk(after, TODAY), 'after');
  assert.strictEqual(H.customerRisk(past, TODAY), 'past');
  assert.strictEqual(H.customerRisk(fine, TODAY), '');
  assert.strictEqual(H.customerRisk(same, TODAY), '', 'ready on the customer\'s day: fine');
  assert.strictEqual(H.customerRisk(job('v', 'nour', { deliverBy: '2026-12-03', house: { step: 'working' } }), TODAY), '', 'no agreed day');
  assert.strictEqual(H.customerRisk(job('u', 'nour', { deliverBy: null, house: { due: '2026-12-05' } }), TODAY), '', 'no customer\'s day');
  assert.strictEqual(H.customerRisk({ ...past, house: { ...past.house, state: 'back', step: 'back' } }, TODAY), '', 'back with us');
  assert.strictEqual(H.customerRisk(after, ''), 'after', 'without today: the days compared still');
  // Counted with the late ones (the tile, the chip, the menu's badge), the late at the printer too.
  const list = [JOBS[0], fine, after, JOBS[5], past];
  assert.strictEqual(H.countsOf(list, TODAY).late, 3);
  assert.deepStrictEqual(ids(H.filterJobs(list, 'late', '', TODAY)), ['a', 'x', 'y']);
  assert.strictEqual(H.isHot(after, TODAY), true);
  assert.strictEqual(H.isHot(fine, TODAY), false);
  // To the top, the rest in the server's order.
  assert.deepStrictEqual(ids(H.orderJobs(list, TODAY)), ['x', 'y', 'a', 'z', 'f']);
  assert.deepStrictEqual(ids(H.orderJobs(JOBS, TODAY)), ids(JOBS), 'none at risk: the server\'s order');
  // Its row's one action: ask them (with a number).
  assert.strictEqual(H.rowAction(after, { work: true, wa: '2010', today: TODAY }), 'ask');
  assert.strictEqual(H.rowAction(fine, { work: true, wa: '2010', today: TODAY }), 'open');
});

test('the customer\'s day as the board and the job show it: «بعد معاد العميل» in red, «العميل لازم يستلم …»; English', () => view('ar', (V) => {
  const after = job('x', 'amal', { orderNumber: 'POD-1014', deliverBy: '2026-12-03', house: { step: 'sent', due: '2026-12-05' } });
  const row = V.rowHtml(after, { ...ctxOf(), wa: '201112223344', house: HOUSES[0] });
  assert.match(row, /class="hj-row is-late"/);
  assert.match(row, /<span class="na-tag hj-tag red" data-hj-cust="after">بعد معاد العميل<\/span>/);
  assert.match(row, /class="hj-c hj-due late">.*السبت ٥ ديسمبر<small class="hj-custday" data-hj-custday>العميل لازم يستلم الخميس ٣ ديسمبر<\/small>/s);
  assert.match(row, /data-hj-wa="ask">اسألهم</);
  const past = V.rowHtml(job('y', 'nour', { deliverBy: '2026-11-29', house: { step: 'working', due: '2026-12-02' } }), ctxOf());
  assert.match(past, /data-hj-cust="past">فات معاد العميل</);
  assert.match(past, /data-hj-custday>العميل كان لازم يستلم الأحد ٢٩ نوفمبر</);
  assert.doesNotMatch(past, /class="hj-c hj-due late"/, 'the printer\'s day is not the late one');
  const fine = V.rowHtml(job('z', 'nour', { deliverBy: '2026-12-08', house: { step: 'working', due: '2026-12-05' } }), ctxOf());
  assert.doesNotMatch(fine, /data-hj-cust|data-hj-custday|is-late/);
  // The job: its own red line with the tag, the agreed day in red; otherwise «لازم يوصل …» with the order, as before.
  const html = V.jobHtml(after, { ...ctxOf(), house: HOUSES[0] });
  assert.match(html, /hj-card hj-top late/);
  assert.match(html, /class="hj-red" data-hj-due>السبت ٥ ديسمبر</);
  assert.match(html, /<dt>معاد العميل<\/dt><dd class="hj-red" data-hj-custday>العميل لازم يستلم الخميس ٣ ديسمبر <span class="na-tag hj-tag red" data-hj-cust="after">بعد معاد العميل</);
  assert.doesNotMatch(html, /لازم يوصل/);
  assert.match(V.jobHtml(job('z', 'nour', { deliverBy: '2026-12-08', house: { step: 'working', due: '2026-12-05' } }), { ...ctxOf(), house: HOUSES[1] }), /لازم يوصل الثلاثاء ٨ ديسمبر/);
  view('en', (E) => {
    const en = E.rowHtml(after, ctxOf());
    assert.match(en, /data-hj-cust="after">After the customer&#39;s day</);
    assert.match(en, /data-hj-custday>The customer must get it Thursday 3 December</);
  });
}));

test('a sample here for our check: «العينة وصلت: شوفها», its own chip, the row opens the sample; not once checked', () => view('ar', (V) => {
  const pic = [{ n: 1, at: '2026-11-23T10:05:00Z', by: 'أحمد' }];
  const here = job('s', 'nour', { waitsSample: true, house: { step: 'received', due: '2026-12-02', needsSample: true, samples: pic, sample: null } });
  const waiting = job('t', 'nour', { waitsSample: true, house: { step: 'received', due: '2026-12-02', needsSample: true } });
  const bad = job('u', 'nour', { waitsSample: true, house: { step: 'received', due: '2026-12-02', needsSample: true, samples: pic, sample: { ok: false, n: 1, note: 'باهت' } } });
  const ok = job('v', 'nour', { house: { step: 'working', due: '2026-12-02', needsSample: true, samples: pic, sample: { ok: true, n: 1 } } });
  assert.deepStrictEqual([here, waiting, bad, ok].map(H.sampleIn), [true, false, false, false]);
  assert.strictEqual(H.sampleIn({ ...here, house: { ...here.house, state: 'back', step: 'back' } }), false);
  assert.deepStrictEqual([here, waiting, bad, ok].map(H.stateOf), ['sampleIn', 'sample', 'sample', 'working']);
  assert.strictEqual(H.TONE.sampleIn, 'blue');
  const c = H.countsOf([here, waiting, bad, ok]);
  assert.strictEqual(c.sampleIn, 1);
  assert.strictEqual(c.sample, 2, 'waiting on them: no photo yet, or a new one after a problem');
  assert.deepStrictEqual(ids(H.filterJobs([here, waiting, bad, ok], 'sampleIn')), ['s']);
  assert.strictEqual(H.rowAction(here, { work: true, wa: '2010' }), 'sample');
  assert.strictEqual(H.rowAction({ ...here, late: 2 }, { work: true, wa: '2010' }), 'sample', 'before asking a late one');
  assert.strictEqual(H.rowAction(here, { work: false, wa: '2010' }), 'open');
  // Collecting is refused while the sample isn't fine: the ready row opens the job instead.
  assert.strictEqual(H.rowAction(job('r', 'nour', { waitsSample: true, house: { step: 'ready', needsSample: true } }), { work: true }), 'open');
  const row = V.rowHtml(here, { ...ctxOf(), wa: '2010', house: HOUSES[1] });
  assert.match(row, /na-tag hj-tag blue" data-hj-state="sampleIn">العينة وصلت: شوفها</);
  assert.match(row, /class="btn btn-sm btn-primary" data-hj-see="s">شوف العينة</);
  assert.doesNotMatch(row, /فكّرهم|مستني تأكيدهم/);
  assert.match(V.chipsHtml(c, 'all'), /data-hj-chip="sampleIn" aria-pressed="false">العينة وصلت <span class="hj-n">\(١\)/);
  assert.doesNotMatch(V.chipsHtml({ ...c, sampleIn: 0 }, 'all'), /data-hj-chip="sampleIn"/);
  view('en', (E) => assert.match(E.rowHtml(here, ctxOf()), /data-hj-state="sampleIn">The sample is here: look at it</));
}));

// ---------- A work plan's jobs (Management, 30 Nov 2026: one item split between printers and workshops) ----------
const LINES = [{ size: { label: 'M' }, color: { name: { en: 'Black', ar: 'أسود' } }, qty: 2 }, { size: { label: 'L' }, color: { name: { en: 'Black', ar: 'أسود' } }, qty: 1 }];
const STAGE = {
  1: { process: 'dtf', name: { en: 'DTF transfer', ar: 'DTF (نقل حراري)' } },
  2: { process: 'embroidery', name: { en: 'Embroidery', ar: 'تطريز' } },
};
/** One job of a two-step plan, as GET /api/admin/house-jobs sends it: its part's pieces and lines. */
const pjob = (jobId, extra = {}) => {
  const [step, part] = jobId.split(':');
  const n = Number(step.slice(1));
  return job('p', 'nour', { orderNumber: 'POD-1048', jobId, stage: { n, of: 2, ...STAGE[n], part, parts: 2 }, pieces: 3, quantities: LINES, ...extra });
};

test('a plan\'s job: its key (item and job, the item alone for a whole item), ?job= on its calls and photos, the part letters', () => {
  assert.strictEqual(H.keyOf(pjob('s1:A')), 'p~s1:A');
  assert.strictEqual(H.keyOf(pjob('s2:B')), 'p~s2:B');
  assert.strictEqual(H.keyOf(JOBS[0]), 'a', 'a whole item: its item id, as before');
  assert.strictEqual(H.keyOf(null), '');
  assert.notStrictEqual(H.keyOf(pjob('s1:A')), H.keyOf(pjob('s1:B')), 'two jobs of one item: two keys');
  assert.strictEqual(H.isPlanned(pjob('s1:A')), true);
  assert.strictEqual(H.isPlanned(JOBS[0]), false);
  assert.strictEqual(H.jobQuery(pjob('s1:A')), '?job=s1%3AA');
  assert.strictEqual(H.jobQuery(JOBS[0]), '');
  assert.strictEqual(H.sampleUrl(pjob('s2:B'), { n: 2, at: '2026-11-23T10:05:00Z' }), '/api/admin/items/p/house-sample/2?job=s2%3AB&v=2026-11-23T10%3A05%3A00Z');
  assert.strictEqual(H.sampleUrl(JOBS[0], { n: 1 }), '/api/admin/items/a/house-sample/1');
  assert.deepStrictEqual('ABCDEFGHIJ'.split('').map((x) => H.partLetter(x, 'ar')), 'أبجدهوزحطي'.split(''));
  assert.deepStrictEqual(['A', 'B', 'J'].map((x) => H.partLetter(x, 'en')), ['A', 'B', 'J']);
  assert.strictEqual(H.partLetter('Z', 'ar'), 'Z', 'unknown: as it is');
  // (The chips and the grouping count each job as its own row.)
  const list = [pjob('s1:A', { house: { state: 'back', step: 'back' } }), pjob('s1:B', { house: { houseId: 'amal', houseName: 'ورشة الأمل' } })];
  assert.deepStrictEqual(H.countsOf(list).back, 1);
  assert.deepStrictEqual(H.groupJobs(list, HOUSES).map((g) => g.jobs.map(H.keyOf)), [['p~s1:A'], ['p~s1:B']]);
});

test('a plan\'s job in words: «المرحلة ١ من ٢: …» and «دفعة أ: ٣ قطع» (no part when the quantity is not split); English', () => view('ar', (V) => {
  assert.strictEqual(V.stageWords(pjob('s1:A')), 'المرحلة ١ من ٢: DTF (نقل حراري)');
  assert.strictEqual(V.stageWords(pjob('s2:B')), 'المرحلة ٢ من ٢: تطريز');
  assert.strictEqual(V.partWords(pjob('s1:A')), 'دفعة أ: ٣ قطع');
  assert.strictEqual(V.partWords(pjob('s2:B', { pieces: 2, quantities: LINES.slice(0, 1) })), 'دفعة ب: قطعتين');
  assert.strictEqual(V.partWords(pjob('s1:A', { stage: { n: 1, of: 2, ...STAGE[1], part: 'A', parts: 1 } })), '', 'one part: no part tag');
  // (A part of one line: that line's colour and size, not the item's own; several lines: the product only.)
  assert.strictEqual(V.itemWords(pjob('s1:B', { pieces: 1, quantities: LINES.slice(1) })), 'تيشيرت، أسود، L');
  assert.strictEqual(V.itemWords(pjob('s1:A')), 'تيشيرت');
  assert.strictEqual(V.itemWords(JOBS[0]), 'تيشيرت، أسود، M', 'no lines: the item\'s');
  assert.strictEqual(V.stageWords(JOBS[0]), '');
  assert.strictEqual(V.stageTags(JOBS[0]), '', 'a whole item: no tags');
  for (const s of [V.stageWords(pjob('s1:A')), V.partWords(pjob('s1:A'))]) assert.doesNotMatch(s, /[0-9]|·/, s);
  view('en', (E) => {
    assert.strictEqual(E.stageWords(pjob('s1:A')), 'Step 1 of 2: DTF transfer');
    assert.strictEqual(E.partWords(pjob('s1:A')), 'Part A: 3 pieces');
  });
}));

test('a plan\'s job as a row: keyed by item and job, its tags; two rows of one item, only the open one marked', () => view('ar', (V) => {
  const a = pjob('s1:A');
  const html = V.rowHtml(a, { ...ctxOf(), wa: '201001112222', house: HOUSES[1] });
  assert.match(html, /data-hj-row="p~s1:A"/);
  assert.match(html, /data-hj-job="s1:A"/);
  assert.match(html, /class="hj-row is-planned"/);
  assert.match(html, /data-hj-open="p~s1:A"/);
  assert.match(html, /<span class="hj-stage" data-hj-stage><span class="na-tag hj-tag plan" data-hj-stage-n>المرحلة ١ من ٢: DTF \(نقل حراري\)<\/span><span class="na-tag hj-tag plan" data-hj-part>دفعة أ: ٣ قطع<\/span><\/span>/);
  assert.match(html, /hj-qty">٣ قطع</, 'that part\'s pieces');
  // Back with us: fine / a problem, keyed by the job.
  const back = V.rowHtml(pjob('s1:A', { house: { state: 'back', step: 'back' } }), ctxOf());
  assert.match(back, /data-hj-act="ok" data-hj-id="p~s1:A">سليمة ✓<.*data-hj-act="bad" data-hj-id="p~s1:A">فيها مشكلة</s);
  // A whole item's row: no tags, no job.
  assert.doesNotMatch(V.rowHtml(JOBS[6], ctxOf()), /data-hj-stage|data-hj-job|is-planned/);
  // Two jobs of one item at one place: two rows; open = the key of one of them.
  const g = { house: HOUSES[1], jobs: [pjob('s1:A'), pjob('s1:B')] };
  const two = V.groupHtml(g, { ...ctxOf(), open: 'p~s1:B' });
  assert.strictEqual((two.match(/data-hj-row="/g) || []).length, 2);
  assert.match(two, /class="hj-row is-planned" data-hj-row="p~s1:A"/);
  assert.match(two, /class="hj-row is-open is-planned" data-hj-row="p~s1:B"/);
  assert.doesNotMatch(V.groupHtml(g, { ...ctxOf(), open: 'p' }), /is-open/, 'the item id alone opens neither');
}));

test('a plan\'s job, opened: the tags under its title, its sample photos with ?job=; the check buttons as for any job', () => view('ar', (V) => {
  const j = pjob('s2:B', { house: { step: 'received', needsSample: true, samples: [{ n: 1, at: '2026-11-23T10:05:00Z', by: 'owner' }], sample: null } });
  const html = V.jobHtml(j, { ...ctxOf(), house: HOUSES[1] });
  assert.match(html, /<h2 id="hj-h"><bdi dir="auto">تيشيرت، ٣ قطع</);
  assert.match(html, /<p class="hj-sub hj-stagebar"><span class="hj-stage" data-hj-stage>.*المرحلة ٢ من ٢: تطريز.*دفعة ب: ٣ قطع/s);
  assert.match(html, /data-hj-photo="\/api\/admin\/items\/p\/house-sample\/1\?job=s2%3AB&amp;v=2026-11-23T10%3A05%3A00Z"/);
  const back = V.jobHtml(pjob('s1:A', { house: { state: 'back', step: 'back' } }), { ...ctxOf(), house: HOUSES[1] });
  assert.match(back, /data-hj="ok">سليمة ✓<.*data-hj="bad">فيها مشكلة</s);
  assert.doesNotMatch(V.jobHtml(JOBS[6], { ...ctxOf(), house: HOUSES[1] }), /hj-stagebar/);
}));

test('a plan\'s job\'s ready WhatsApp messages name its step and part (Arabic and English); a whole item\'s are as before', () => view('ar', (V) => {
  const j = pjob('s1:A', { house: { due: '2026-11-28', at: '2026-11-22T09:40:00Z' } });
  assert.strictEqual(V.waText('ask', j, HOUSES[1]), 'أهلًا مطبعة النور، بخصوص شغلانة طلب ⁦POD-1048⁩ (تيشيرت، ٣ قطع، المرحلة ١ من ٢: DTF (نقل حراري)، دفعة أ) اللي اتبعتتلكم يوم الأحد ٢٢ نوفمبر: وصلت لفين؟ المعاد اللي اتفقنا عليه السبت ٢٨ نوفمبر.');
  assert.match(V.waText('remind', j, HOUSES[1]), /^أهلًا مطبعة النور، بنفكّركم بشغلانة طلب ⁦POD-1048⁩ \(تيشيرت، ٣ قطع، المرحلة ١ من ٢: DTF \(نقل حراري\)، دفعة أ\) اللي/);
  assert.match(V.waText('sampleBad', j, HOUSES[1], { why: 'مقلوبة' }), /بخصوص عينة شغلانة طلب ⁦POD-1048⁩ \(تيشيرت، المرحلة ١ من ٢: DTF \(نقل حراري\)، دفعة أ\): فيها مشكلة: مقلوبة\./);
  const one = pjob('s2:A', { stage: { n: 2, of: 2, ...STAGE[2], part: 'A', parts: 1 } });
  assert.match(V.waText('ask', one, HOUSES[1]), /\(تيشيرت، ٣ قطع، المرحلة ٢ من ٢: تطريز\) اللي/, 'one part: the step only');
  for (const s of [V.waText('ask', j, HOUSES[1]), V.waText('remind', j, HOUSES[1])]) assert.doesNotMatch(s, /مورد|·/);
  view('en', (E) => {
    assert.strictEqual(E.waText('ask', j, { name: 'Al Nour Press' }), 'Hello Al Nour Press, about the job for order ⁦POD-1048⁩ (T-shirt, 3 pieces, step 1 of 2: DTF transfer, part A) we sent you on Sunday 22 November: how far along is it? The day we agreed is Saturday 28 November.');
  });
}));

// ---------- The words ----------
test('the words: both languages for every key, the same {placeholders}, Egyptian Arabic, never «مورد» / "supplier", «محل» or "·"', () => {
  const keys = Object.keys(WORDS);
  assert.ok(keys.length > 100, keys.length);
  for (const k of keys) {
    const [en, ar] = WORDS[k];
    assert.ok(k.startsWith('hj.'), k);
    assert.ok(en && ar, k);
    const ph = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
    assert.strictEqual(ph(en), ph(ar), `${k}: the same placeholders`);
    assert.doesNotMatch(ar, /مورد|محل|المتجر|صاحب الموقع|·/, `${k}: ${ar}`);
    assert.doesNotMatch(en, /supplier|owner|\bstore\b|\bshop\b/i, `${k}: ${en}`);
    assert.doesNotMatch(ar, /[0-9]/, `${k}: Arabic digits in Arabic`);
  }
  // Every hj.* key the module uses is there.
  const src = read('js/admin-house-jobs.js');
  const used = new Set([...src.matchAll(/'(hj\.[\w.]+)'/g)].map((m) => m[1]).filter((k) => !k.endsWith('.')));
  for (const k of used) assert.ok(WORDS[k] || ['one', 'two', 'few', 'many'].every((f) => WORDS[`${k}.${f}`]), `${k} is missing`);
  for (const base of ['hj.pieces', 'hj.late', 'hj.left', 'hj.out', 'hj.avg']) for (const f of ['one', 'two', 'few', 'many']) assert.ok(WORDS[`${base}.${f}`], `${base}.${f}`);
  for (const k of ['sent', 'received', 'working', 'ready', 'back', 'sample', 'sampleIn']) assert.ok(WORDS[`hj.st.${k}`], k);
  for (const k of ['out', 'late', 'sent', 'ready', 'back']) assert.ok(WORDS[`hj.tileShort.${k}`], k);
  for (const k of ['after', 'past']) assert.ok(WORDS[`hj.cust.${k}`], k);
  // One wording per step on this screen (#123): «استلمناها», «سليمة ✓», «جاهزة للاستلام».
  const ar = Object.values(WORDS).map((x) => x[1]).join('\n');
  assert.doesNotMatch(ar, /استلمته منهم|سليم ✓|سليم: خلص|جاهز للاستلام|فيه مشكلة/);
  for (const k of ['hj.st.ready', 'hj.chip.ready', 'hj.a.ready', 'hj.future.ready', 'hj.step.ready']) assert.strictEqual(WORDS[k][1], 'جاهزة للاستلام', k);
  // The words the module borrows exist in the page's own files.
  for (const k of ['sh.close', 'me.emergencyName', 'ord.bySystem', 'qty.copies.many']) assert.ok(ALL[k], k);
});
