'use strict';

// The finance panel's screens (public/js/admin-finance.js, owner's plan 29 Nov 2026): the pure helpers the page uses
// (amounts typed in any digits, a bill's sums and checks, what a payment settles, the statement's periods, an account's
// state in the list, the list's search and chips, the cash book's lines; part 3: quantities, the materials list, listed
// prices, a recipe's cost today and a material's movements as the server counts them, the material, recipe and bill-line
// checks), and its words (public/js/i18n-admin-finance.js):
// both languages, the same {placeholders}, Egyptian Arabic, «الإدارة» / "Management", never «محل», no "·" by a digit.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
const SRC = read('js/admin-finance.js');
function load() {
  // (The page loads js/amount-text.js first: the one rule for amounts, shared with the server. QA #76.)
  const window = { POD_AMOUNT: require('../public/js/amount-text.js') };
  vm.runInNewContext(SRC, { window, URLSearchParams, Intl, Date, Math, JSON, Number, String, Object, Array, Set, Map, Promise });
  return window.AdminFinance;
}
const F = load();
// (Objects made inside the vm have its own prototypes: compared as plain JSON.)
const plain = (x) => JSON.parse(JSON.stringify(x));
const H = Object.fromEntries(Object.entries(F.helpers).map(([k, fn]) => [k, typeof fn !== 'function' ? plain(fn) : (...a) => { const r = fn(...a); return r && typeof r === 'object' ? plain(r) : r; }]));
const WORDS = (() => {
  const window = { POD_STRINGS: {} };
  vm.runInNewContext(read('js/i18n-admin-finance.js'), { window });
  return window.POD_STRINGS;
})();

test('loads without a page: init, show, onLang, reset and the helpers', () => {
  for (const k of ['init', 'show', 'onLang', 'reset']) assert.strictEqual(typeof F[k], 'function', k);
  assert.strictEqual(typeof H.checkBill, 'function');
});

test('amounts: Arabic or English digits, thousands marks, at most 2 decimals, within the limits (as the server reads them)', () => {
  assert.strictEqual(H.amountOf('١٬٢٥٠٫٥'), 1250.5);
  assert.strictEqual(H.amountOf('1,250.50'), 1250.5);
  assert.strictEqual(H.amountOf(' ٥٠٠٠ '), 5000);
  assert.strictEqual(H.amountOf('۱۲'), 12, 'Persian digits too');
  assert.strictEqual(H.amountOf(12.345), undefined);
  assert.strictEqual(H.amountOf('0'), undefined);
  assert.strictEqual(H.amountOf('0', { min: 0 }), 0);
  assert.strictEqual(H.amountOf('abc'), undefined);
  assert.strictEqual(H.amountOf(''), undefined);
  assert.strictEqual(H.amountOf(null), undefined);
  assert.strictEqual(H.amountOf('1e9'), undefined);
  // The same answers as the server's own reading, for what both accept.
  const server = require('../src/finance');
  for (const v of ['١٬٢٥٠٫٥', '1,250.50', '35', '0.01', '12.345', '-5', '100000000', '100000001']) assert.strictEqual(H.amountOf(v), server.amountOf(v), v);
});

test('QA #76: the money boxes asked about before saving: a comma read as the decimal mark, once, until the box changes', () => {
  const boxes = [
    { name: 'line-0-price', label: 'سعر الوحدة ١', value: '12,5' },
    { name: 'line-1-price', label: 'سعر الوحدة ٢', value: '1,250' },
    { name: 'line-2-price', label: 'سعر الوحدة ٣', value: '3.5' },
    { name: 'part', label: 'المدفوع دلوقتي', value: ' ١,٥ ' },
    { name: 'fee', label: '', value: '' },
  ];
  assert.deepStrictEqual(H.commaDoubts(boxes), [
    { name: 'line-0-price', label: 'سعر الوحدة ١', typed: '12,5', amount: 12.5 },
    { name: 'part', label: 'المدفوع دلوقتي', typed: '١,٥', amount: 1.5 },
  ]);
  assert.deepStrictEqual(H.commaDoubts([{ name: 'amount', value: '1,50' }]), [{ name: 'amount', label: '', typed: '1,50', amount: 1.5 }]);
  // Nothing to ask: thousands commas, points, plain numbers, what is refused anyway (the form says so itself), no boxes.
  for (const v of ['1,250', '1.5', '١٫٥', '15', '1,5000', '0x10', '', '12,500.50']) assert.deepStrictEqual(H.commaDoubts([{ name: 'amount', value: v }]), [], v);
  assert.deepStrictEqual(H.commaDoubts([]), []);
  assert.deepStrictEqual(H.commaDoubts(null), []);
  // Answered «أيوه، سجّلها»: that box saying the same is not asked about again; changed, or another box, is.
  const sure = H.commaDoubts(boxes).map((x) => H.commaKey(x));
  assert.deepStrictEqual(sure, ['line-0-price=12,5', 'part=١,٥']);
  assert.deepStrictEqual(H.commaDoubts(boxes, sure), []);
  assert.deepStrictEqual(H.commaDoubts([{ name: 'line-0-price', value: '12,5' }, { name: 'part', value: '2,5' }], sure).map((x) => x.name), ['part']);
  assert.deepStrictEqual(H.commaDoubts([{ name: 'line-1-price', value: '12,5' }], sure).map((x) => x.name), ['line-1-price'], 'the same text in another box');
  // What it will be saved as is what the form's own reading gives.
  for (const x of H.commaDoubts(boxes)) assert.strictEqual(x.amount, H.amountOf(x.typed));
});

test('QA #76: every save goes out through send(), which asks first; money boxes and quantities are marked', () => {
  // One gate: nothing saves around it (o.api is called with a method only there).
  const direct = SRC.split('\n').filter((l) => /o\.api\([^)]*\{\s*method/.test(l));
  assert.strictEqual(direct.length, 1, direct.join('\n'));
  assert.match(SRC, /async function send\(url, method, body\) \{[\s\S]{0,200}sureOfCommas\(from\.form, from\.sure\)\)\) throw CHANGE;/);
  // A dialog's submit and the bill's save both run as the save of their form.
  assert.match(SRC, /savingFrom\(form, sure, \(\) => submit\(valuesOf\(form\), dlg\)\)/);
  assert.match(SRC, /savingFrom\(root\(\)\.querySelector\('\[data-fin-bill\]'\), d\.sure, \(\) => send\('\/api\/admin\/bills', 'POST', r\.body\)\)/);
  // The question is the page's own dialog, with the two answers.
  assert.match(SRC, /ok: t\('fin\.cm\.yes'\), cancel: t\('fin\.cm\.change'\)/);
  // The bill's prices and «مدفوع دلوقتي» are money boxes; a dialog's 'amount' field is one; a 'qty' field is asked about as a quantity.
  assert.match(SRC, /data-fin-money data-l="price"/);
  assert.match(SRC, /data-fin-money data-b="part"/);
  assert.match(SRC, /f\.type === 'amount' \? ' data-fin-money' : ' data-fin-qty'/);
  assert.match(SRC, /data-fin-qty data-l="qty"/);
  assert.match(SRC, /querySelectorAll\('input\[data-fin-money\], input\[data-fin-qty\]'\)/);
  // Every box read as money by a dialog is an 'amount' field (so it is asked about); every quantity a 'qty' field.
  const fieldsOf = (type) => [...SRC.matchAll(new RegExp(`key: (?:'([\\w-]+)'|\`([\\w-]+)-\\$\\{i\\}\`)[^{}]*type: '${type}'`, 'g'))].map((m) => m[1] || m[2]).sort();
  assert.deepStrictEqual([...new Set(fieldsOf('amount'))], ['amount', 'counted', 'extra', 'fee', 'first', 'limit', 'price', 'print']); // (#340 F3 e2: the job's printing line)
  assert.deepStrictEqual([...new Set(fieldsOf('qty'))], ['counted', 'lowAt', 'qty']);
  for (const k of ['amount', 'fee', 'first', 'extra', 'limit']) assert.match(SRC, new RegExp(`amountOf\\(v\\.${k}\\b`), k);
  for (const k of ['fin.cm.title', 'fin.cm.titleMany', 'fin.cm.line', 'fin.cm.note', 'fin.cm.yes', 'fin.cm.change']) assert.ok(WORDS[k], k);
  assert.deepStrictEqual(plain(WORDS['fin.cm.title']), ['Did you mean {amount}?', 'قصدك {amount}؟']);
  assert.deepStrictEqual(plain(WORDS['fin.cm.yes']), ['Yes, save it', 'أيوه، سجّلها']);
  assert.deepStrictEqual(plain(WORDS['fin.cm.change']), ['Change it', 'عدّلها']);
});

test('days: real calendar days only; adding days and counting them', () => {
  assert.ok(H.isDay('2026-11-29'));
  assert.ok(!H.isDay('2026-02-30'));
  assert.ok(!H.isDay('29/11/2026'));
  assert.strictEqual(H.addDays('2026-11-29', 30), '2026-12-29');
  assert.strictEqual(H.addDays('2026-03-01', -1), '2026-02-28');
  assert.strictEqual(H.daysBetween('2026-11-26', '2026-11-29'), 3);
});

test('a bill\'s total: each line the quantity times the price of one, as the server makes it', () => {
  const lines = [
    { text: 'Plain mugs', qty: '٢٠٠', price: '35' },
    { text: 'Magic mugs', qty: '50', price: '55' },
    { text: 'Delivery', qty: '1', price: '200' },
    { text: '', qty: '1', price: '' }, // (a line added and left empty)
  ];
  const s = H.billSums(lines);
  assert.strictEqual(s.total, 9950);
  assert.deepStrictEqual(s.rows.map((r) => r.total), [7000, 2750, 200, 0]);
  assert.strictEqual(s.rows[3].ok, false);
  const server = require('../src/finance').cleanBill({ date: '2026-11-29', lines: lines.slice(0, 3).map((l) => ({ ...l, qty: H.amountOf(l.qty), price: H.amountOf(l.price, { min: 0 }) })) }).bill;
  assert.strictEqual(server.total, s.total);
  assert.deepStrictEqual(server.lines.map((l) => l.total), [7000, 2750, 200]);
});

test('W-95 / D-73: a bill line with no stock item sends its kind, so the books put it on that kind\'s cost; a copy keeps it', () => {
  const base = { partyId: 'p1', date: '2026-12-03', mode: 'credit', lines: [
    { text: 'DTF film', qty: '2', unit: 'm', price: '40', kind: 'supply' },
    { text: 'Boxes', qty: '10', unit: 'piece', price: '5', kind: 'packaging' },
    { text: 'Transport', qty: '1', unit: '', price: '50', kind: '' },
    { materialId: 'mug', text: '', qty: '1', unit: '', price: '30', kind: 'supply' },
    { text: 'A press', qty: '1', unit: '', price: '9000', kind: 'supply', isAsset: true, years: '5' },
    { text: 'Odd', qty: '1', unit: '', price: '1', kind: 'ready' },
  ] };
  const ok = H.checkBill(base);
  assert.ok(!ok.error, JSON.stringify(ok));
  assert.deepStrictEqual(ok.body.lines.map((l) => l.kind), ['supply', 'packaging', undefined, undefined, undefined, undefined], 'only the three kinds, never on a stock item\'s line or an asset');
  // The server: each to its kind's cost account (src/material-kinds.js USED_ACCOUNT).
  const server = require('../src/finance').cleanBill(ok.body, { materials: [{ id: 'mug', name: 'Mug', unit: 'piece', kind: 'blank' }] });
  assert.deepStrictEqual(server.bill.lines.map((l) => l.account), ['5110', '5150', undefined, undefined, '1500', undefined]);
  // «الغي واعمل نسخة»: the kind comes back from the account.
  const copy = H.billCopy(server.bill, { materials: [{ id: 'mug', name: 'Mug', unit: 'piece', kind: 'blank' }] });
  assert.deepStrictEqual(copy.lines.map((l) => l.kind), ['supply', 'packaging', undefined, undefined, undefined, undefined]);
  // The form: a kind box under a line with no stock item (not under an asset or a stock item's line).
  assert.match(SRC, /data-l="kind" data-i="\$\{i\}" name="line-\$\{i\}-kind"/);
});

test('a bill checked before it is sent: the first problem, with its line and box; else the body for the server', () => {
  const base = { partyId: 'p1', no: ' 2451 ', date: '2026-11-29', note: '', mode: 'part', placeId: 'cash', part: '٥٠٠٠', dueDate: '2026-12-29',
    lines: [{ text: 'Plain mugs', qty: '200', unit: 'piece', price: '35' }, { text: ' ', qty: '1', price: '' }] };
  const ok = H.checkBill(base);
  assert.ok(!ok.error, JSON.stringify(ok));
  assert.deepStrictEqual(ok.body, { partyId: 'p1', no: '2451', date: '2026-11-29', lines: [{ text: 'Plain mugs', qty: 200, unit: 'piece', price: 35 }], paidNow: 5000, dueDate: '2026-12-29', placeId: 'cash' });
  assert.strictEqual(ok.total, 7000);
  // All now: 'all', the place, no due date. On credit: nothing now, no place.
  assert.deepStrictEqual([H.checkBill({ ...base, mode: 'all' }).body.paidNow, H.checkBill({ ...base, mode: 'all' }).body.placeId, H.checkBill({ ...base, mode: 'all' }).body.dueDate], ['all', 'cash', undefined]);
  const credit = H.checkBill({ ...base, mode: 'credit' }).body;
  assert.strictEqual(credit.paidNow, 0);
  assert.ok(!('placeId' in credit));
  const bad = (d) => { const r = H.checkBill({ ...base, ...d }); return [r.error, r.n, r.field]; };
  assert.deepStrictEqual(bad({ partyId: '' }), ['fin.e.party', undefined, 'partyId']);
  assert.deepStrictEqual(bad({ date: '2026-02-30' }), ['fin.e.date', undefined, 'date']);
  assert.deepStrictEqual(bad({ lines: [{ text: '', qty: '1', price: '20' }] }), ['fin.e.lineText', 1, 'line-0-text']);
  assert.deepStrictEqual(bad({ lines: [base.lines[0], { text: 'Tape', qty: 'two', price: '5' }] }), ['fin.e.lineQty', 2, 'line-1-qty']);
  assert.deepStrictEqual(bad({ lines: [{ text: 'Tape', qty: '1', price: '5.555' }] }), ['fin.e.linePrice', 1, 'line-0-price']);
  assert.deepStrictEqual(bad({ lines: [{ text: '', qty: '1', price: '' }] }), ['fin.e.noLines', undefined, 'line-0-text']);
  assert.deepStrictEqual(bad({ lines: [{ text: 'Free sample', qty: '1', price: '0' }] }).slice(0, 1), ['fin.e.total']);
  assert.deepStrictEqual(bad({ part: '7000' }), ['fin.e.part', undefined, 'part'], 'part now is less than the total');
  assert.deepStrictEqual(bad({ part: '' }), ['fin.e.part', undefined, 'part']);
  assert.deepStrictEqual(bad({ placeId: '' }), ['fin.e.place', undefined, 'placeId']);
  assert.deepStrictEqual(bad({ dueDate: '2026-11-28' }), ['fin.e.due', undefined, 'dueDate']);
  assert.ok(!H.checkBill({ ...base, mode: 'credit', dueDate: '' }).error, 'no due date: the server uses the account\'s days of credit');
  assert.strictEqual(H.checkBill({ ...base, note: '  paid by Ahmed ' }).body.note, 'paid by Ahmed');
});

test('a payment settles the oldest open bills first; what is more is paid in advance', () => {
  const open = [{ id: 'a', no: '2301', left: 6661.2 }, { id: 'b', no: '2347', left: 5985 }, { id: 'c', no: '2410', left: 5953.8 }];
  const r = H.allocate(open, 12000);
  assert.deepStrictEqual(r.rows.map((x) => [x.id, x.take]), [['a', 6661.2], ['b', 5338.8]]);
  assert.strictEqual(r.extra, 0);
  const all = H.allocate(open, 20000);
  assert.deepStrictEqual(all.rows.map((x) => x.take), [6661.2, 5985, 5953.8]);
  assert.strictEqual(all.extra, 1400);
  assert.deepStrictEqual(H.allocate([], 100), { rows: [], extra: 100 });
});

test('the statement\'s periods: this month, the last 3 months (the server\'s default), this year', () => {
  assert.deepStrictEqual(H.periodOf('month', '2026-11-29'), { from: '2026-11-01', to: '2026-11-29' });
  assert.deepStrictEqual(H.periodOf('90', '2026-11-29'), { from: '2026-08-31', to: '2026-11-29' });
  assert.deepStrictEqual(H.periodOf('year', '2026-11-29'), { from: '2026-01-01', to: '2026-11-29' });
});

test('an account in the list: days late, due soon (amber within a week), due later, settled, paid in advance', () => {
  const day = '2026-11-29';
  assert.deepStrictEqual(H.partyState({ balance: 18600, overdue: 6000, oldestOverdue: '2026-11-26', nextDue: '2026-12-24' }, day), { key: 'late', days: 3, cls: 'red' });
  assert.deepStrictEqual(H.partyState({ balance: 12400, overdue: 0, nextDue: '2026-12-02' }, day), { key: 'due', date: '2026-12-02', cls: 'amber' });
  assert.deepStrictEqual(H.partyState({ balance: 9800, overdue: 0, nextDue: '2026-12-15' }, day), { key: 'due', date: '2026-12-15', cls: '' });
  assert.deepStrictEqual(H.partyState({ balance: 0, overdue: 0 }, day), { key: 'settled', cls: 'green' });
  assert.deepStrictEqual(H.partyState({ balance: -300, overdue: 0 }, day), { key: 'ahead', cls: 'blue' });
});

test('the list: search by name, note or number in any digits; chips; overdue first, then what we owe most', () => {
  const list = [
    { id: '1', kind: 'supplier', name: 'مصنع الأمل للمجات', note: 'مجات سادة', balance: 18600, overdue: 6000 },
    { id: '2', kind: 'house', name: 'مطبعة النور', balance: 12400, overdue: 0, whatsapp: '01112223344', unpriced: 2 },
    { id: '3', kind: 'supplier', name: 'DTF Misr', balance: 3200, overdue: 3200 },
    { id: '4', kind: 'supplier', name: 'مكتبة الخليفة', balance: 0, overdue: 0 },
    { id: '5', kind: 'supplier', name: 'Old Paper Co', balance: 0, overdue: 0, archived: true },
    { id: '6', kind: 'house', name: 'Gone House', balance: 150, overdue: 0, gone: true },
  ];
  const ids = (o) => H.filterParties(list, o).map((p) => p.id);
  assert.deepStrictEqual(ids({}), ['1', '3', '2', '6', '4'], 'archived with nothing open: only under Archived');
  assert.deepStrictEqual(ids({ chip: 'supplier' }), ['1', '3', '4']);
  assert.deepStrictEqual(ids({ chip: 'house' }), ['2', '6']);
  assert.deepStrictEqual(ids({ chip: 'owed' }), ['1', '3', '2', '6']);
  assert.deepStrictEqual(ids({ chip: 'late' }), ['1', '3']);
  assert.deepStrictEqual(ids({ chip: 'archived' }), ['6', '5']);
  assert.deepStrictEqual(ids({ chip: 'unpriced' }), ['2'], 'Today\'s «شغل من غير سعر»: the houses with jobs waiting for a price');
  assert.deepStrictEqual(ids({ q: 'الامل' }), ['1'], 'أ and ا are one letter when searching');
  assert.deepStrictEqual(ids({ q: 'سادة' }), ['1'], 'the note');
  assert.deepStrictEqual(ids({ q: '٠١١١٢٢٢' }), ['2'], 'a number in Arabic digits');
  assert.deepStrictEqual(ids({ q: 'dtf' }), ['3']);
  assert.deepStrictEqual(H.chipCounts(list), { all: 5, supplier: 3, house: 2, owed: 4, late: 2, unpriced: 1, archived: 2 });
});

test('the cash book: a transfer once in "all", left out of in / out, each half signed for its own place', () => {
  const moves = [
    { id: 'm1-out', kind: 'transfer', placeId: 'vodafone', amount: -5000, to: 'bank' },
    { id: 'm1-in', kind: 'transfer', placeId: 'bank', amount: 5000, from: 'vodafone' },
    { id: 'pay-1', kind: 'customer', placeId: 'vodafone', amount: 650 },
    { id: 's1', kind: 'supplier', placeId: 'cash', amount: -3000, party: 'مطبعة النور' },
    { id: 'm2-in', kind: 'transfer', placeId: 'cash', amount: 200, from: 'bank' }, // (its other half on the next page)
  ];
  const all = H.moveRows(moves, 'all');
  assert.deepStrictEqual(all.map((m) => [m.id, m.dir, m.amount]), [['m1', 'move', 5000], ['pay-1', 'in', 650], ['s1', 'out', -3000], ['m2', 'move', 200]]);
  assert.deepStrictEqual([all[0].from, all[0].to], ['vodafone', 'bank']);
  assert.deepStrictEqual([all[3].from, all[3].to], ['bank', 'cash']);
  assert.deepStrictEqual(H.moveRows(moves, 'in').map((m) => m.id), ['pay-1']);
  assert.deepStrictEqual(H.moveRows(moves, 'out').map((m) => m.id), ['s1']);
  const bank = H.moveRows([moves[1]], 'bank');
  assert.deepStrictEqual(bank.map((m) => [m.id, m.dir, m.amount]), [['m1-in', 'in', 5000]]);
});

test('the cash book: counts are neither in nor out; a transfer with a fee shows the amount sent', () => {
  const moves = [
    { id: 'c1', kind: 'count', placeId: 'cash', amount: -50, counted: 1150, start: false },
    { id: 'c0', kind: 'count', placeId: 'cash', amount: 200, counted: 1200, start: true },
    { id: 't1-out', kind: 'transfer', placeId: 'bank', amount: -1000, to: 'vodafone', fee: 10 },
    { id: 't1-in', kind: 'transfer', placeId: 'vodafone', amount: 990, from: 'bank', fee: 10 },
    { id: 'd1', kind: 'deposit', placeId: 'bank', amount: 3000, reason: 'capital' },
  ];
  assert.deepStrictEqual(H.moveRows(moves, 'all').map((m) => [m.id, m.dir, m.amount]), [['c1', 'count', -50], ['c0', 'count', 200], ['t1', 'move', 1000], ['d1', 'in', 3000]]);
  assert.deepStrictEqual(H.moveRows(moves, 'in').map((m) => m.id), ['d1']);
  assert.deepStrictEqual(H.moveRows(moves, 'out').map((m) => m.id), []);
  assert.deepStrictEqual(H.moveRows([moves[3]], 'all').map((m) => [m.id, m.amount, m.from, m.to]), [['t1', 1000, 'bank', 'vodafone']], 'only the half that arrived: the amount sent');
  assert.deepStrictEqual(H.moveRows([moves[0]], 'cash').map((m) => m.dir), ['count']);
});

test('a count: the first one is where the place starts; later ones short, over or matching the book', () => {
  assert.deepStrictEqual(H.countView(1200, -4000, false), { first: true, key: 'first', diff: 5200 });
  assert.deepStrictEqual(H.countView(1150, 1200, true), { first: false, key: 'short', diff: -50 });
  assert.deepStrictEqual(H.countView(1250.5, 1200, true), { first: false, key: 'over', diff: 50.5 });
  assert.deepStrictEqual(H.countView(1200, 1200, true), { first: false, key: 'match', diff: 0 });
  // Ever counted: the server's word when it gives one; a count in the movements; none in all of them; not known.
  assert.strictEqual(H.everCounted({ id: 'cash', counted: true }, [], true), true);
  assert.strictEqual(H.everCounted({ id: 'cash' }, [{ kind: 'count', placeId: 'cash' }], true), true);
  assert.strictEqual(H.everCounted({ id: 'cash' }, [{ kind: 'count', placeId: 'bank' }], false), false);
  assert.strictEqual(H.everCounted({ id: 'cash' }, [], true), null);
});

test('the limit counts the day: what was already paid to an account, or taken from a place, that day', () => {
  const lines = [{ kind: 'payment', date: '2026-11-29', credit: 3000 }, { kind: 'payment', date: '2026-11-29', credit: 1000 }, { kind: 'payment', date: '2026-11-28', credit: 700 }, { kind: 'bill', date: '2026-11-29', debit: 8180, credit: 0 }];
  assert.strictEqual(H.paidThatDay(lines, '2026-11-29'), 4000);
  assert.strictEqual(H.paidThatDay(lines, '2026-11-27'), 0);
  const moves = [{ kind: 'withdraw', placeId: 'bank', date: '2026-11-29', amount: -1500 }, { kind: 'withdraw', placeId: 'cash', date: '2026-11-29', amount: -200 }, { kind: 'deposit', placeId: 'bank', date: '2026-11-29', amount: 900 }];
  assert.strictEqual(H.takenThatDay(moves, 'bank', '2026-11-29'), 1500);
  assert.deepStrictEqual(H.REASONS, { deposit: ['capital', 'income', 'other'], withdraw: ['drawings', 'fees', 'other'] });
  // (The same pairs the server takes.)
  const server = require('../src/finance');
  // (Capital and drawings name the partner since the accounting plan §5.4: the form sends one with them.)
  for (const [kind, reasons] of Object.entries(H.REASONS)) for (const reason of reasons) assert.ok(server.cleanCashMove({ kind, reason, placeId: 'cash', amount: 5, date: '2026-11-29', ...(reason === 'capital' || reason === 'drawings' ? { partnerId: 'ezzat' } : {}) }, { places: server.DEFAULT_PLACES }).move, `${kind} ${reason}`);
  assert.strictEqual(server.cleanCashMove({ kind: 'deposit', reason: 'capital', placeId: 'cash', amount: 5, date: '2026-11-29' }, { places: server.DEFAULT_PLACES }).error, 'badPartner', 'capital with no partner is refused');
});

test('phone numbers typed in Arabic digits reach the server as 0-9 (it keeps only digits)', () => {
  assert.strictEqual(H.digitsOnly('٠١٠ ٠١٢٣ ٤٥٦٧'), '01001234567');
  assert.strictEqual(H.digitsOnly('+20 100-123-4567'), '+201001234567');
});

test('a house\'s price list: one line per product and size, a line changed in its place, a line removed', () => {
  const list = [{ productId: 'tshirt', sizeId: null, first: 85, extra: 45 }, { productId: 'mug', sizeId: null, first: 60, extra: 0 }];
  assert.strictEqual(H.priceKey(list[0]), 'tshirt|*');
  assert.strictEqual(H.priceKey({ productId: 'tshirt', sizeId: 'XL' }), 'tshirt|XL');
  // Added at the end; a size of its own is another line.
  assert.deepStrictEqual(H.putPrice(list, { productId: 'tshirt', sizeId: 'XL', first: 95 }).prices.map(H.priceKey), ['tshirt|*', 'mug|*', 'tshirt|XL']);
  assert.strictEqual(H.putPrice(list, { productId: 'tshirt', sizeId: 'XL', first: 95 }).prices[2].extra, 0, 'no extra side price: 0');
  // The same product and size twice: no.
  assert.deepStrictEqual(H.putPrice(list, { productId: 'mug', sizeId: '', first: 70 }), { error: 'fin.hp.e.dup' });
  // Changed: in its place; changed to another size: still one line per product and size.
  assert.deepStrictEqual(H.putPrice(list, { productId: 'tshirt', sizeId: null, first: 90, extra: 40 }, 'tshirt|*').prices, [{ productId: 'tshirt', sizeId: null, first: 90, extra: 40 }, list[1]]);
  assert.deepStrictEqual(H.putPrice(list, { productId: 'tshirt', sizeId: 'M', first: 90 }, 'tshirt|*').prices.map(H.priceKey), ['tshirt|M', 'mug|*']);
  assert.deepStrictEqual(H.putPrice(list, { productId: 'mug', sizeId: null, first: 90 }, 'tshirt|*'), { error: 'fin.hp.e.dup' });
  assert.deepStrictEqual(H.dropPrice(list, 'mug|*'), [list[0]]);
  // What the server takes, as it is sent.
  const server = require('../src/finance');
  const products = [{ id: 'tshirt', sizes: [{ id: 'M' }, { id: 'XL' }] }, { id: 'mug', sizes: [] }];
  assert.deepStrictEqual(server.cleanHousePrices(H.putPrice(list, { productId: 'tshirt', sizeId: 'XL', first: 95, extra: 50 }).prices, { products }).prices, H.putPrice(list, { productId: 'tshirt', sizeId: 'XL', first: 95, extra: 50 }).prices);
});

test('a job\'s cost from the price list, as the server makes it: its size\'s line, else the product\'s line', () => {
  const prices = [{ productId: 'tshirt', sizeId: null, first: 85, extra: 45 }, { productId: 'tshirt', sizeId: 'XL', first: 95, extra: 50 }, { productId: 'mug', sizeId: null, first: 60, extra: 0 }];
  assert.strictEqual(H.listPriceFor(prices, { productId: 'tshirt', text: 'تيشيرت كلاسيك M', sides: 1, pieces: 1 }), 85);
  assert.strictEqual(H.listPriceFor(prices, { productId: 'tshirt', text: 'تيشيرت كلاسيك XL', sides: 2, pieces: 3 }), 435, '(95 + 50) × 3');
  assert.strictEqual(H.listPriceFor(prices, { productId: 'mug', text: 'مج سيراميك 11oz', sides: 2, pieces: 1 }), 60);
  assert.strictEqual(H.listPriceFor(prices, { productId: 'hoodie', text: 'هودي L', sides: 1, pieces: 1 }), null);
  const server = require('../src/finance');
  for (const [sides, pieces] of [[1, 1], [2, 1], [3, 25]]) assert.strictEqual(H.jobAmount(prices[0], sides, pieces), server.jobAmount(prices[0], sides, pieces));
});

test('a house\'s jobs: where each is (an item sent again is back from its earlier trip), what lacks a price; this month', () => {
  const jobs = [
    { id: 'j4', itemId: 'i1', date: '2026-11-28', amount: 0, priced: true, redo: true, houseState: 'away', itemStatus: 'queued' },
    { id: 'j3', itemId: 'i2', date: '2026-11-27', amount: 0, priced: false, houseState: 'away' },
    { id: 'j2', itemId: 'i3', date: '2026-11-20', amount: 165, priced: true, houseState: null, itemStatus: 'shipped' },
    { id: 'j1', itemId: 'i1', date: '2026-10-30', amount: 85, priced: true, houseState: 'away' },
  ];
  assert.deepStrictEqual(H.jobRows(jobs).map((j) => [j.id, j.state, j.noPrice]), [['j4', 'away', false], ['j3', 'away', true], ['j2', 'back', false], ['j1', 'back', false]]);
  assert.deepStrictEqual(H.houseMonth(jobs, '2026-11-29'), { count: 3, cost: 165 });
  assert.deepStrictEqual(H.houseMonth([], '2026-11-29'), { count: 0, cost: 0 });
  assert.strictEqual(H.needsPrice({ kind: 'house', unpriced: 2 }), true);
  assert.strictEqual(H.needsPrice({ kind: 'house', unpriced: 0 }), false);
  assert.strictEqual(H.needsPrice({ kind: 'supplier', unpriced: 1 }), false);
});

// ---------- Materials and stock (part 3) ----------
const stock = require('../src/stock');
test('#292: a printer\'s or workshop\'s page: the jobs with them now apart from the rest (back, not known, a redo\'s earlier trips); the fold opens by itself on a job with no price', () => {
  const jobs = [
    { id: 'j5', itemId: 'i5', jobId: 'jB', date: '2026-12-03', amount: 20, priced: true, houseState: 'away' },
    { id: 'j4', itemId: 'i1', date: '2026-12-02', amount: 0, priced: true, redo: true, houseState: 'away' },
    { id: 'j3', itemId: 'i5', jobId: 'jA', date: '2026-12-01', amount: 30, priced: true, houseState: 'away' },
    { id: 'j2', itemId: 'i3', date: '2026-11-30', amount: 0, priced: false, houseState: null },
    { id: 'j1', itemId: 'i1', date: '2026-11-25', amount: 85, priced: true, houseState: 'away' },
    { id: 'j0', itemId: 'i9', date: '2026-11-20', amount: 140, priced: true, houseState: 'back' },
  ];
  const { now, back } = H.splitJobs(jobs);
  assert.deepStrictEqual(now.map((j) => j.id), ['j5', 'j4', 'j3'], 'a plan\'s two jobs are each their own; a redo counts once');
  assert.deepStrictEqual(back.map((j) => [j.id, j.state]), [['j2', null], ['j1', 'back'], ['j0', 'back']]);
  assert.strictEqual(H.backOpen(back), true, 'a job in it with no price: open');
  assert.strictEqual(H.backOpen(back.filter((j) => !j.noPrice)), false, 'else closed');
  assert.strictEqual(H.backOpen(back, false), false, 'closed by hand stays closed');
  assert.strictEqual(H.backOpen([], true), true, 'opened by hand stays open');
  assert.deepStrictEqual(H.splitJobs([]), { now: [], back: [] });
});

test('#292: the days to pay of «الحساب»: not set (a printer\'s or workshop\'s box left empty), 0 (cash) or days; the WhatsApp button\'s number', () => {
  assert.strictEqual(H.termsState({ kind: 'house' }), 'none');
  assert.strictEqual(H.termsState({ kind: 'house', termsDays: null }), 'none');
  assert.strictEqual(H.termsState({ kind: 'house', termsDays: 0 }), 'cash');
  assert.strictEqual(H.termsState({ kind: 'house', termsDays: 30 }), 'days');
  assert.strictEqual(H.termsUnset({ kind: 'supplier' }), false, 'suppliers: as today');
  assert.strictEqual(H.termsUnset({ kind: 'house', termsDays: 0 }), false);
  assert.strictEqual(H.waDigits('0100 000 0304'), '201000000304');
  assert.strictEqual(H.waDigits('+20 100 000 0304'), '201000000304');
  assert.strictEqual(H.waDigits('٠١٠٠٠٠٠٠٣٠٤'), '201000000304');
  // Its words, in both languages; the late tag and «مفيش منتجات عليها» are borrowed from the board's and the tools' words.
  assert.deepStrictEqual(plain(WORDS['fin.page.jobsNow']), ['Jobs with them now ({n})', 'شغل عندهم دلوقتي ({n})']);
  assert.deepStrictEqual(plain(WORDS['fin.page.back']), ['Back from them ({n})', 'رجع منهم ({n})']);
  assert.deepStrictEqual(plain(WORDS['fin.page.terms.many']), ['Days to pay: {n} days', 'أيام الآجل: {n} يوم']);
  assert.deepStrictEqual(plain(WORDS['fin.page.termsHint']), ['Until they are set, no bill here counts as late.', 'لحد ما تتحدد، مفيش فاتورة هنا بتتحسب متأخرة.']);
  assert.deepStrictEqual(plain(WORDS['fin.open.noDue']), ['No due date yet', 'لسه ملهاش ميعاد']);
  const other = (f) => { const window = { POD_STRINGS: {} }; vm.runInNewContext(read(f), { window }); return window.POD_STRINGS; };
  const hj = other('js/i18n-admin-house-jobs.js');
  for (const e of ['one', 'two', 'few', 'many']) assert.ok(hj[`hj.late.${e}`], e);
  assert.ok(other('js/i18n-admin-tools.js')['tl.h.noProducts']);
  assert.match(SRC, /P\(\)\.plural\('hj\.late'/);
  assert.match(SRC, /t\('tl\.h\.noProducts'\)/);
});

test('quantities: up to 3 decimals in any digits, as the server reads them (0.25 m of film)', () => {
  assert.strictEqual(H.qtyOf('٢٫٥'), 2.5);
  assert.strictEqual(H.qtyOf('0.25'), 0.25);
  assert.strictEqual(H.qtyOf('1,200'), 1200);
  assert.strictEqual(H.qtyOf('0.0001'), undefined);
  assert.strictEqual(H.qtyOf('0'), undefined);
  assert.strictEqual(H.qtyOf('0', { min: 0 }), 0);
  assert.strictEqual(H.qtyOf(''), undefined);
  for (const v of ['٢٫٥', '0.25', '1,200', '57', '0.001', '0.0001', '-3', 'abc', '', '٥٠', 12.3456]) assert.strictEqual(H.qtyOf(v), stock.qtyOf(v), String(v));
  for (const v of ['0', '٠', '12']) assert.strictEqual(H.qtyOf(v, { min: 0 }), stock.qtyOf(v, { min: 0 }), v);
});

const MATS = [
  { id: 'mug', name: 'مج سادة أبيض ١١ أونص', unit: 'piece', lowAt: 50, stock: 342, low: false, suppliers: [{ partyId: 's1', price: 35.6 }, { partyId: 's2', price: 32 }, { partyId: 's3', price: 33.5 }] },
  { id: 'tee', name: 'تيشيرت أسود M سادة', unit: 'piece', lowAt: 20, stock: 18, low: true, suppliers: [{ partyId: 's4', price: 95 }] },
  { id: 'film', name: 'فيلم DTF ٥٦ سم', unit: 'meter', lowAt: null, stock: -3, low: false, suppliers: [] },
  { id: 'ink', name: 'حبر DTG أبيض', unit: 'liter', lowAt: 3, stock: -1, low: true, suppliers: [] },
  { id: 'old', name: 'Old box', unit: 'piece', lowAt: 10, stock: 2, low: true, archived: true, suppliers: [] },
];
test('the materials list: below zero first, then low, then by name; chips; search in any digits; archived apart', () => {
  assert.deepStrictEqual(MATS.map(H.matState), ['ok', 'low', 'neg', 'neg', 'low']);
  assert.deepStrictEqual(H.filterMaterials(MATS).map((m) => m.id), ['ink', 'film', 'tee', 'mug']);
  assert.deepStrictEqual(H.filterMaterials(MATS, { chip: 'low' }).map((m) => m.id), ['ink', 'tee'], 'the server\'s low (at or under its level), archived left out');
  assert.deepStrictEqual(H.filterMaterials(MATS, { chip: 'neg' }).map((m) => m.id), ['ink', 'film']);
  assert.deepStrictEqual(H.filterMaterials(MATS, { chip: 'archived' }).map((m) => m.id), ['old']);
  assert.deepStrictEqual(H.filterMaterials(MATS, { q: 'مج ١١' }).map((m) => m.id), ['mug']);
  assert.deepStrictEqual(H.filterMaterials(MATS, { q: 'dtf 56' }).map((m) => m.id), ['film'], 'Arabic digits found with 0-9');
  assert.deepStrictEqual(H.matChipCounts(MATS), { all: 4, low: 2, neg: 2, archived: 1 });
});

test('listed prices: the cheapest and the highest (the one used with no stock), whose they are; a supplier\'s own', () => {
  assert.deepStrictEqual(H.priceRange(MATS[0]), { low: 32, high: 35.6, cheapest: 's2', highest: 's1', one: false });
  assert.strictEqual(H.priceRange(MATS[1]).one, true);
  assert.strictEqual(H.priceRange(MATS[2]), null);
  assert.strictEqual(H.listedPrice(MATS[0], 's3'), 33.5);
  assert.strictEqual(H.listedPrice(MATS[0], 'nobody'), null);
  assert.strictEqual(H.listedPrice(null, 's1'), null);
});

/** The server's data as GET /api/admin/materials sends it: the materials with their stock, the lots newest first. */
function asSent(db) {
  const materials = db.materials.map((m) => ({ ...m, stock: stock.stockOf(db, m.id).qty, stockValue: stock.stockOf(db, m.id).value }));
  const lots = (db.stockLots || []).filter((l) => !l.void).slice().reverse().map((l) => ({ id: l.id, materialId: l.materialId, qty: l.qty, left: l.left, unitCost: l.unitCost, date: l.date, source: l.source, ...(l.partyId ? { partyId: l.partyId } : {}) }));
  return { materials, lots, moves: (db.stockMoves || []).slice().reverse(), counts: (db.stockCounts || []).slice().reverse() };
}
test('a product\'s materials today, as the server counts them: first in first out, else the highest listed price, else the last paid', () => {
  let k = 0;
  const id = () => `x${++k}`;
  const at = (m) => `2026-11-29T10:${String(m).padStart(2, '0')}:00Z`;
  const db = {
    materials: [
      { id: 'mug', name: 'Blank mug', unit: 'piece', suppliers: [{ partyId: 's1', price: 35 }, { partyId: 's2', price: 36 }] },
      { id: 'film', name: 'DTF film', unit: 'meter', suppliers: [] },
      { id: 'bag', name: 'Bag', unit: 'piece', suppliers: [{ partyId: 's1', price: 3 }] },
    ],
  };
  // (Lots of one day out of order on purpose: the later bill first in the list.)
  stock.addLot(db, { materialId: 'mug', qty: 10, unitCost: 34, date: '2026-11-05', source: 'bill', partyId: 's1', at: at(1), id: id() });
  stock.addLot(db, { materialId: 'mug', qty: 10, unitCost: 33, date: '2026-11-01', source: 'bill', partyId: 's2', at: at(2), id: id() });
  stock.addLot(db, { materialId: 'film', qty: 2, unitCost: 120, date: '2026-11-01', source: 'bill', at: at(3), id: id() });
  stock.consume(db, { materialId: 'film', qty: 3, kind: 'use', date: '2026-11-02', at: at(4), id: id() });
  // (Blanks only, one set per piece: owner, 29 Nov. The film here is costed as one more blank: it has no listed price.)
  const recipe = [{ materialId: 'mug', qty: 1, per: 'piece' }, { materialId: 'film', qty: 0.3, per: 'piece' }, { materialId: 'bag', qty: 1, per: 'piece' }];
  db.recipes = { mug: recipe };
  const sent = asSent(db);
  assert.deepStrictEqual(H.lotQueue(sent.lots, 'mug').map((l) => l.unitCost), [33, 34], 'the oldest day first');
  assert.strictEqual(H.unitCostNow(sent.materials[0], sent.lots), 33);
  assert.strictEqual(H.unitCostNow(sent.materials[1], sent.lots), 120, 'none in stock, nothing listed: the last price paid');
  assert.strictEqual(H.unitCostNow(sent.materials[2], sent.lots), 3, 'nothing ever bought: the listed price');
  for (const sides of [1, 2]) {
    const mine = H.recipeSums(recipe, sent.materials, sent.lots, { sides });
    const server = stock.recipeCost(db, 'mug', { sides });
    assert.strictEqual(mine.total, server.total, `${sides} sides`);
    assert.deepStrictEqual(mine.parts, plain(server.parts));
  }
  assert.strictEqual(H.owedOf('film', sent.moves), 1, 'one metre taken with none in stock');
  // A count and waste, and their history, newest first; a count's own stock move is said by the count.
  stock.countStock(db, { materialId: 'mug', counted: 18, date: '2026-11-06', at: at(5), id: 'c1', by: 'Omar' });
  stock.consume(db, { materialId: 'mug', qty: 1, kind: 'waste', date: '2026-11-07', at: at(6), id: 'w1', note: 'broken' });
  stock.consume(db, { materialId: 'mug', qty: 2, kind: 'use', date: '2026-11-07', at: at(7), id: 'u1', orderNo: 'POD-1044', itemId: 'i1' });
  const h = H.matHistory('mug', asSent(db));
  assert.deepStrictEqual(h.map((x) => [x.kind, x.qty]), [['use', -2], ['waste', -1], ['count', -2], ['bill', 10], ['bill', 10]]);
  assert.deepStrictEqual([h[0].orderNo, h[1].note, h[2].counted, h[2].by], ['POD-1044', 'broken', 18, 'Omar']);
  assert.deepStrictEqual(h.slice(3).map((x) => x.date), ['2026-11-05', '2026-11-01']);
  assert.deepStrictEqual(H.matHistory('nothing', asSent(db)), []);
});

test('a count against what is recorded: short, over or matching', () => {
  assert.deepStrictEqual(H.stockDiff(57, 60), { key: 'short', diff: -3 });
  assert.deepStrictEqual(H.stockDiff(5, -3), { key: 'over', diff: 8 }, 'counted after taking with no stock');
  assert.deepStrictEqual(H.stockDiff(2.5, 2.5), { key: 'match', diff: 0 });
  assert.deepStrictEqual(H.stockDiff(0.3, 0.1), { key: 'over', diff: 0.2 });
});

test('a material checked before it is sent: the server\'s own reading; rows left empty dropped; the first problem with its row', () => {
  const parties = [{ id: 's1' }, { id: 's2' }];
  const d = { name: '  مج  سادة ', unit: 'piece', lowAt: '٥٠', note: ' ', suppliers: [{ partyId: 's1', price: '٣٥٫٦' }, { partyId: '', price: '' }, { partyId: 's2', price: '32' }] };
  const ok = H.checkMaterial(d);
  assert.deepStrictEqual(ok.body, { name: 'مج سادة', unit: 'piece', lowAt: 50, suppliers: [{ partyId: 's1', price: 35.6 }, { partyId: 's2', price: 32 }] });
  assert.deepStrictEqual(plain(stock.cleanMaterial(ok.body, { parties }).material), ok.body, 'the server keeps it as sent');
  // «ينفع هدية» ticked: sent as gift: true and kept (offered in an order's «أضف هدية»); not ticked: left out.
  const gift = H.checkMaterial({ ...d, gift: true }).body;
  assert.strictEqual(gift.gift, true);
  assert.deepStrictEqual(plain(stock.cleanMaterial(gift, { parties }).material), gift, 'the server keeps the tick');
  assert.strictEqual('gift' in H.checkMaterial({ ...d, gift: 'yes' }).body, false, 'only a tick is a yes');
  assert.strictEqual(H.checkMaterial({ ...d, lowAt: '' }).body.lowAt, null, 'no warning level');
  assert.strictEqual(H.checkMaterial({ ...d, archived: true, note: 'x' }).body.archived, true);
  const bad = (x) => { const r = H.checkMaterial({ ...d, ...x }); return [r.error, r.n, r.field]; };
  assert.deepStrictEqual(bad({ name: ' ' }), ['fin.md.e.name', undefined, 'name']);
  assert.deepStrictEqual(bad({ unit: 'bucket' }), ['fin.md.e.unit', undefined, 'unit']);
  assert.deepStrictEqual(bad({ lowAt: 'lots' }), ['fin.md.e.low', undefined, 'lowAt']);
  assert.deepStrictEqual(bad({ suppliers: [{ partyId: '', price: '30' }] }), ['fin.md.e.supplier', 1, 'sup-0']);
  assert.deepStrictEqual(bad({ suppliers: [{ partyId: 's1', price: '30' }, { partyId: 's1', price: '31' }] }), ['fin.md.e.twice', 2, 'sup-1']);
  assert.deepStrictEqual(bad({ suppliers: [{ partyId: 's1', price: '' }] }), ['fin.md.e.price', 1, 'price-0']);
  assert.deepStrictEqual(bad({ suppliers: [{ partyId: 's1', price: '3.555' }] }), ['fin.md.e.price', 1, 'price-0']);
  // W-95 (the owner's rule of 3 Dec 2026): a new item names its kind (three kinds, no ready-made pieces); sent, the server keeps it.
  assert.deepStrictEqual([H.checkMaterial(d, { isNew: true }).error, H.checkMaterial(d, { isNew: true }).field], ['fin.md.e.kind', 'kind']);
  assert.strictEqual(H.checkMaterial({ ...d, kind: 'ready' }, { isNew: true }).error, 'fin.md.e.kind');
  const film = H.checkMaterial({ ...d, kind: 'supply' }, { isNew: true }).body;
  assert.strictEqual(film.kind, 'supply');
  assert.deepStrictEqual(plain(stock.cleanMaterial(film, { parties, needKind: true }).material), film);
  assert.ok(!('kind' in H.checkMaterial(d).body), 'a change with no kind picked: kept as it is');
  assert.deepStrictEqual(plain(H.KINDS), ['blank', 'supply', 'packaging']);
});

test('a recipe checked before it is sent: the server\'s own reading; a material no longer used or twice is refused', () => {
  const mats = [{ id: 'mug' }, { id: 'film' }, { id: 'old', archived: true }];
  const rows = [{ materialId: 'mug', qty: '١', per: 'piece' }, { materialId: '', qty: '1', per: 'piece' }, { materialId: 'film', qty: '0.3' }];
  const ok = H.checkRecipe(rows, mats);
  assert.deepStrictEqual(ok.recipe, [{ materialId: 'mug', qty: 1, per: 'piece' }, { materialId: 'film', qty: 0.3, per: 'piece' }], 'every line per piece');
  assert.deepStrictEqual(plain(stock.cleanRecipe(ok.recipe, { materials: mats }).recipe), ok.recipe);
  assert.deepStrictEqual(H.checkRecipe([], mats), { recipe: [] }, 'no materials: nothing taken');
  const bad = (r) => { const x = H.checkRecipe(r, mats); return [x.error, x.n, x.field]; };
  assert.deepStrictEqual(bad([rows[0], { materialId: 'old', qty: '1' }]), ['fin.rc.e.archived', 2, 'mat-1']);
  assert.deepStrictEqual(bad([rows[0], { materialId: 'mug', qty: '2' }]), ['fin.rc.e.twice', 2, 'mat-1']);
  assert.deepStrictEqual(bad([{ materialId: 'film', qty: '0.0001' }]), ['fin.rc.e.qty', 1, 'qty-0']);
  // W-95: blanks only. The dialog offers blanks (and an item not sorted yet that a recipe takes already); a supply refused.
  const kinded = [{ id: 'mug', kind: 'blank' }, { id: 'film', kind: 'supply' }, { id: 'box', kind: 'packaging' }, { id: 'old-tee' }, { id: 'old-roll' }, { id: 'gone', kind: 'blank', archived: true }];
  assert.deepStrictEqual(H.recipeChoices(kinded, { tee: [{ materialId: 'old-tee', qty: 1, per: 'piece' }] }).map((m) => m.id), ['mug', 'old-tee']);
  assert.deepStrictEqual((({ error, n }) => [error, n])(H.checkRecipe([{ materialId: 'mug', qty: '1' }, { materialId: 'film', qty: '1' }], kinded)), ['fin.rc.e.kind', 2]);
  assert.strictEqual(H.checkRecipe([{ materialId: 'box', qty: '1' }], kinded).error, 'fin.rc.e.kind');
  assert.strictEqual(stock.cleanRecipe([{ materialId: 'old', qty: 1 }], { materials: mats }).error, 'badRecipe', 'as the server');
  // A line per printed side (saved before 29 Nov) is refused, as the server refuses it: printing supplies are in the
  // printing cost.
  assert.deepStrictEqual(bad([rows[0], { materialId: 'film', qty: '0.3', per: 'side' }]), ['fin.rc.e.side', 2, 'mat-1']);
  assert.strictEqual(stock.cleanRecipe([{ materialId: 'film', qty: 0.3, per: 'side' }], { materials: mats }).error, 'recipeBlanksOnly');
});

test('a bill\'s line naming a material: sent with it (its item may be left to the server), never taken for an empty line', () => {
  const base = { partyId: 'p1', no: '', date: '2026-11-29', note: '', mode: 'credit', placeId: 'cash', part: '', dueDate: '',
    lines: [{ materialId: 'mug', text: 'مج سادة', qty: '٢٠٠', unit: 'قطعة', price: '35', priceAuto: true }, { materialId: '', text: 'Delivery', qty: '1', unit: '', price: '200' }] };
  const ok = H.checkBill(base);
  assert.deepStrictEqual(ok.body.lines, [{ materialId: 'mug', text: 'مج سادة', qty: 200, unit: 'قطعة', price: 35 }, { text: 'Delivery', qty: 1, unit: '', price: 200 }]);
  assert.strictEqual(H.blankLine({ materialId: 'mug', text: '', price: '' }), false);
  const noText = H.checkBill({ ...base, lines: [{ materialId: 'mug', text: ' ', qty: '10', unit: '', price: '35' }] });
  assert.deepStrictEqual(noText.body.lines, [{ materialId: 'mug', text: '', qty: 10, unit: '', price: 35 }]);
  const server = require('../src/finance').cleanBill({ date: base.date, lines: noText.body.lines }, { materials: [{ id: 'mug', name: 'Blank mug', unit: 'piece' }] }).bill;
  assert.deepStrictEqual(server.lines, [{ materialId: 'mug', text: 'Blank mug', qty: 10, unit: 'piece', price: 35, total: 350 }], 'the server names it');
  assert.deepStrictEqual([H.checkBill({ ...base, lines: [{ materialId: 'mug', text: '', qty: '1', price: '' }] }).error], ['fin.e.linePrice']);
});

test('a bill line\'s quantity takes up to 3 decimals (2.255 m of film), its amount 2, as the server reads them', () => {
  const base = { partyId: 'p1', no: '', date: '2026-11-29', note: '', mode: 'credit', placeId: 'cash', part: '', dueDate: '',
    lines: [{ materialId: 'film', text: 'DTF film', qty: '٢٫٢٥٥', unit: 'متر', price: '120' }] };
  const ok = H.checkBill(base);
  assert.deepStrictEqual(ok.body.lines, [{ materialId: 'film', text: 'DTF film', qty: 2.255, unit: 'متر', price: 120 }]);
  assert.strictEqual(ok.total, 270.6);
  const server = require('../src/finance').cleanBill({ date: base.date, lines: ok.body.lines }, { materials: [{ id: 'film', name: 'DTF film', unit: 'meter' }] }).bill;
  assert.strictEqual(server.total, ok.total, 'the same total as the server');
  assert.strictEqual(server.lines[0].unit, 'meter', 'the server keeps the material\'s own unit');
  const bad = (qty) => H.checkBill({ ...base, lines: [{ ...base.lines[0], qty }] }).error;
  assert.strictEqual(bad('0.0001'), 'fin.e.lineQty');
  assert.strictEqual(bad('1.2345'), 'fin.e.lineQty');
  assert.strictEqual(bad('0.001'), undefined);
  assert.strictEqual(H.checkBill({ ...base, lines: [{ ...base.lines[0], price: '1.234' }] }).error, 'fin.e.linePrice', 'amounts keep 2 decimals');
});

test('a bill with something typed is asked about before it is left; a fresh one is not', () => {
  const fresh = { no: '', note: '', part: '', lines: [{ materialId: '', text: '', qty: '1', unit: '', price: '' }] };
  assert.strictEqual(H.billTyped(fresh), false);
  assert.strictEqual(H.billTyped(null), false);
  assert.strictEqual(H.billTyped({ ...fresh, no: '2451' }), true);
  assert.strictEqual(H.billTyped({ ...fresh, part: '500' }), true);
  assert.strictEqual(H.billTyped({ ...fresh, lines: [{ ...fresh.lines[0], price: '35' }] }), true);
  assert.strictEqual(H.billTyped({ ...fresh, lines: [{ ...fresh.lines[0], materialId: 'mug' }] }), true, 'a bill started from a material');
});

test('«cancel and copy»: the new bill has the old one\'s number, days, note and lines, on credit (what was paid stays a payment)', () => {
  const bill = { no: 'INV-12', date: '2026-11-20', dueDate: '2026-12-20', note: 'cartons', total: 7250,
    lines: [{ materialId: 'mug', text: 'Blank mug', qty: 200, unit: 'piece', price: 35, total: 7000 }, { text: 'Delivery', qty: 1, unit: '', price: 200, total: 200 }, { materialId: 'gone', text: 'Old box', qty: 2.5, unit: 'pack', price: 20, total: 50 }] };
  const word = (u) => ({ piece: 'قطعة', pack: 'باكو' }[u] || u);
  const c = H.billCopy(bill, { materials: [{ id: 'mug', name: 'Blank mug', unit: 'piece' }], word });
  assert.deepStrictEqual([c.no, c.date, c.dueDate, c.dueTyped, c.note, c.mode, c.modeTyped], ['INV-12', '2026-11-20', '2026-12-20', true, 'cartons', 'credit', true]);
  assert.deepStrictEqual(c.lines, [
    { materialId: 'mug', text: 'Blank mug', qty: '200', unit: 'قطعة', price: '35', unitAuto: true },
    { materialId: '', text: 'Delivery', qty: '1', unit: '', price: '200' },
    { materialId: '', text: 'Old box', qty: '2.5', unit: 'باكو', price: '20' },
  ], 'a material no longer there: its words only');
  const again = H.checkBill({ partyId: 'p1', placeId: 'cash', part: '', ...c });
  assert.strictEqual(again.total, bill.total, 'saved as it is, the same total');
  assert.strictEqual(again.body.paidNow, 0, 'nothing paid twice');
  assert.strictEqual(H.billCopy({ lines: [] }).lines.length, 1, 'never a bill with no line');
});

test('a material\'s movements: goods sent back to a supplier are a return (not use); a cancelled bill\'s lot is marked and never used', () => {
  const moves = [
    { id: 'r1', materialId: 'mug', kind: 'return', qty: 12, date: '2026-11-28', createdAt: '2026-11-28T09:00:00Z', note: 'broken' },
    { id: 'u1', materialId: 'mug', kind: 'use', qty: 1, date: '2026-11-27', createdAt: '2026-11-27T09:00:00Z', orderNo: 'POD-1044' },
  ];
  const lots = [
    { id: 'l3', materialId: 'mug', qty: 10, left: 0, unitCost: 3, date: '2026-11-26', source: 'bill', partyId: 's1', void: { at: '2026-11-26T12:00:00Z', left: 10 } },
    { id: 'l2', materialId: 'mug', qty: 10, left: 10, unitCost: 31, date: '2026-11-25', source: 'bill', partyId: 's1', voided: { left: 10, at: '2026-11-25T12:00:00Z' } },
    { id: 'l1', materialId: 'mug', qty: 50, left: 37, unitCost: 33, date: '2026-11-20', source: 'bill', partyId: 's2' },
  ];
  const h = H.matHistory('mug', { moves, lots });
  assert.deepStrictEqual(h.map((x) => [x.kind, x.qty, Boolean(x.cancelled)]), [['return', -12, false], ['use', -1, false], ['bill', 10, true], ['bill', 10, true], ['bill', 50, false]]);
  assert.strictEqual(H.lotVoid(lots[0]) && H.lotVoid(lots[1]), true, 'either mark is a cancelled bill');
  assert.deepStrictEqual(H.lotQueue(lots, 'mug').map((l) => l.id), ['l1'], 'a cancelled bill\'s lot is never used');
  assert.strictEqual(H.zeroStockCost({ id: 'mug', suppliers: [] }, lots), 33, 'nor its price taken as the last paid');
});

test('the words: one name per thing (a bill line names a stock item; a customer\'s refund is «استرجاع»); dead keys gone', () => {
  // (W-95, the owner's rule of 3 Dec 2026: a stock item «صنف» of any kind; never a plain «خامات» for blanks and supplies both.)
  assert.deepStrictEqual(plain(WORDS['fin.b.c.mat']), ['Stock item', 'الصنف']);
  assert.deepStrictEqual(plain(WORDS['fin.b.matsOther']), ['Other stock items', 'أصناف تانية من المخزن']);
  assert.deepStrictEqual(plain(WORDS['fin.chip.supplier']), ['Suppliers (blanks, production supplies & packaging)', 'موردين (خامات سادة ومستلزمات إنتاج وتغليف)']);
  assert.deepStrictEqual(plain(WORDS['fin.rc.title']), ['Products and their blanks', 'المنتجات وخاماتها السادة']);
  assert.doesNotMatch(WORDS['fin.rc.blanksNote'][1], /تكلفة الطباعة/, 'supplies are not in the printing cost any more');
  for (const k of ['fin.mt.new', 'fin.md.titleNew']) assert.strictEqual(WORDS[k][1], 'صنف جديد');
  for (const [k, [en, ar]] of Object.entries(WORDS).filter(([x]) => /^fin\.(mt|mc|md|rc|b\.c|b\.notMat|b\.stockNote|b\.matsOther|b\.sugLabel|b\.isMatNote|br)\b/.test(x))) {
    assert.doesNotMatch(ar, /مستلزمات طباعة|الخامات والمخزون/, k);
    assert.doesNotMatch(ar.replace(/خام\S*\s+(ال)?سادة/g, ''), /خام/, `${k}: «خامة» alone`);
    assert.doesNotMatch(en, /\bmaterials?\b/i, `${k}: “material”`);
  }
  assert.strictEqual(WORDS['fin.tag.refund'][1], 'استرجاع');
  assert.match(WORDS['fin.mt.neg'][1], /اتسحب/);
  assert.match(WORDS['fin.ret.saved'][1], /المرتجع \/ الخصم/);
  for (const k of ['fin.st.open', 'fin.a.bought.house', 'fin.rc.p.side', 'fin.rc.extraSide']) assert.strictEqual(WORDS[k], undefined, k);
  for (const k of ['fin.limitNote', 'fin.lim.note']) assert.match(WORDS[k][1], /فاتورة/, `${k}: a bill over the limit waits too`);
  assert.match(WORDS['fin.limitTransfer'][1], /التحويل بين أماكننا/);
  // (The order number as the dashboard shows it, «#٢٤٥١», never the shop's own "POD-" in these screens.)
  assert.doesNotMatch(SRC, /ltr\(m\.orderNo|ltr\(h\.orderNo|ltr\(j\.orderNo/);
});

// ---------- #75: a bill line's item linked to its stock material; money waiting for Management; wording ----------
const STOCK = [
  { id: 'mug', name: 'مج سادة أبيض ١١ أونص', unit: 'piece', suppliers: [{ partyId: 'amal', price: 45 }] },
  { id: 'mug-black', name: 'مج سادة أسود ١١ أونص', unit: 'piece', suppliers: [{ partyId: 'nour', price: 50 }] },
  { id: 'white-mug', name: 'White mug 11oz, blank', unit: 'piece', suppliers: [] },
  { id: 'film', name: 'DTF film 60cm', unit: 'meter', suppliers: [{ partyId: 'amal', price: 120 }] },
  { id: 'tee', name: 'تيشيرت قطن أبيض M', unit: 'piece', suppliers: [] },
  { id: 'old', name: 'مج سحري', unit: 'piece', suppliers: [], archived: true },
];
const best = (text, partyId = '') => (H.bestMaterial(text, STOCK, { partyId }) || {}).id || null;
const sug = (text, partyId = '') => H.matchMaterials(text, STOCK, { partyId }).map((x) => x.m.id);

test('a bill line\'s item: the words compared in any digits and spellings, a number apart from its unit', () => {
  assert.deepStrictEqual(H.itemWords('مج سادة أبيض ١١ أونص'), ['مج', 'ساده', 'ابيض', '11', 'اونص']);
  assert.deepStrictEqual(H.itemWords('White mug 11oz, blank'), ['white', 'mug', '11', 'oz', 'blank']);
  assert.deepStrictEqual(H.itemWords('المَجّ  الأبيض'), ['مج', 'ابيض'], '«ال» and the marks left off');
  assert.ok(H.wordFits('mugs', 'mug') && H.wordFits('مجات', 'مج'), 'a plural fits');
  assert.ok(H.wordFits('سا', 'ساده'), 'the start of a word fits');
  assert.ok(!H.wordFits('1', '11') && !H.wordFits('15', '11'), 'a number only whole');
  assert.ok(H.wordFits('1', '11', true), '…except while it is still being typed');
});

test('a bill line\'s item names its material: «مج سادة» is the supplier\'s white mug (Arabic, any digits)', () => {
  // The review's case (#75): the supplier sells the white mug; typed «مج سادة», the line is asked about.
  assert.strictEqual(best('مج سادة', 'amal'), 'mug');
  assert.strictEqual(best('مج سادة أبيض ١١ أونص', 'amal'), 'mug');
  assert.strictEqual(best('مج سادة ابيض 11 اونص'), 'mug', 'typed without hamza, in Latin digits');
  assert.strictEqual(best('مجات سادة أبيض'), 'mug', 'a plural');
  assert.strictEqual(best('مج سادة أبيض ١١ أونص، كرتونة ٣٦'), 'mug', 'the whole name and more');
  assert.strictEqual(best('تيشيرت أبيض'), 'tee');
  // The suggestions as it is typed: the supplier's own first, a number while it is typed.
  assert.deepStrictEqual(sug('مج سادة', 'nour'), ['mug-black', 'mug']);
  assert.deepStrictEqual(sug('مج سادة', 'amal'), ['mug', 'mug-black']);
  assert.deepStrictEqual(sug('مج سادة ١', 'amal'), ['mug', 'mug-black']);
  assert.deepStrictEqual(sug('م'), [], 'nothing for one letter');
});

test('a bill line\'s item names its material in English too: "White mugs 11 oz", "DTF film"', () => {
  assert.strictEqual(best('White mugs 11 oz'), 'white-mug');
  assert.strictEqual(best('white mug 11oz'), 'white-mug');
  assert.strictEqual(best('DTF film'), 'film');
  assert.strictEqual(best('dtf film 60 cm', 'amal'), 'film');
  assert.deepStrictEqual(sug('white m'), ['white-mug']);
});

test('a bill line\'s item: no false match (another size, another thing, too little typed, two alike, one no longer used)', () => {
  assert.strictEqual(best('مج سادة ١٥ أونص', 'amal'), null, 'another size is not this material');
  assert.deepStrictEqual(sug('مج سادة ١٥ أونص'), []);
  for (const x of ['نقل وتوصيل', 'Delivery', 'كرتونة', 'ink', '']) assert.strictEqual(best(x), null, x);
  assert.strictEqual(best('مج'), null, 'two letters: suggested, not asked about');
  assert.deepStrictEqual(sug('مج'), ['mug', 'mug-black']);
  assert.strictEqual(best('mugs'), null, 'one word of four: suggested only');
  assert.deepStrictEqual(sug('mugs'), ['white-mug']);
  assert.strictEqual(best('dtf'), null);
  assert.strictEqual(best('مج سادة'), null, 'two materials alike and neither the supplier\'s: no answer');
  assert.strictEqual(best('مج سادة', 'someone-else'), null);
  assert.strictEqual(best('مج سحري'), null, 'a material no longer used is never named');
  assert.deepStrictEqual(sug('سحري'), []);
});

test('the bill: a line\'s material question is the page\'s own dialog, asked before saving; the supplier\'s materials first', () => {
  assert.match(SRC, /async function askMaterials\(\)[\s\S]*?await modal\(\{[\s\S]*?fin\.b\.isMat/);
  assert.match(SRC, /if \(!\(await askMaterials\(\)\) \|\| S\.bill !== d\) return;[\s\S]*?send\('\/api\/admin\/bills'/);
  assert.match(SRC, /fin\.b\.matsOf[\s\S]*?fin\.b\.matsOther/);
  assert.match(SRC, /role="combobox" aria-autocomplete="list" aria-expanded="false"/);
  assert.match(WORDS['fin.b.isMat'][1], /^ده «\{name\}» اللي في المخزون؟$/);
});

test('money waiting for Management on the cash book: newest first; in / out by its sign; never a transfer or a count there', () => {
  const list = [
    { approvalId: 'a1', at: '2026-11-29T10:00:00Z', kind: 'withdraw', placeId: 'cash', amount: -7000 },
    { approvalId: 'a2', at: '2026-11-29T12:00:00Z', kind: 'deposit', placeId: 'bank', amount: 6000 },
    { approvalId: 'a3', at: '2026-11-29T11:00:00Z', kind: 'transfer', from: 'cash', to: 'bank', amount: 6000 },
    { approvalId: 'a4', at: '2026-11-29T09:00:00Z', kind: 'count', placeId: 'bank', counted: 50000 },
    { approvalId: 'a5', at: '2026-11-29T08:00:00Z', kind: 'supplier', placeId: 'cash', amount: -1500, party: 'مصنع الأمل' },
    { kind: 'withdraw', amount: -5 }, // (not a waiting request)
  ];
  assert.deepStrictEqual(H.waitingRows(list).map((w) => w.approvalId), ['a2', 'a3', 'a1', 'a4', 'a5']);
  assert.deepStrictEqual(H.waitingRows(list, 'cash').map((w) => w.approvalId), ['a2', 'a3', 'a1', 'a4', 'a5'], 'a place: the server sends only its own');
  assert.deepStrictEqual(H.waitingRows(list, 'in').map((w) => w.approvalId), ['a2']);
  assert.deepStrictEqual(H.waitingRows(list, 'out').map((w) => w.approvalId), ['a1', 'a5']);
  assert.deepStrictEqual(H.waitingRows(undefined), []);
  // Greyed rows that open nothing, and the balances are the server's (it leaves them out).
  assert.match(SRC, /const waitRow = [^\n]*<div class="na-row fin-pend"/);
  assert.doesNotMatch(SRC, /<button[^>]*fin-pend/);
  assert.deepStrictEqual(plain(WORDS['fin.pend.tag']), ['Waiting for Management\'s approval', 'مستني موافقة الإدارة']);
});

test('#75 wording: the statement without «(مدين)» / «(دائن)»; the kinds of money in; «والباقي آجل لـ»; the places never counted', () => {
  assert.deepStrictEqual(plain(WORDS['fin.c.dr']), ['We owe', 'علينا']);
  assert.deepStrictEqual(plain(WORDS['fin.c.cr']), ['We paid', 'دفعنا']);
  for (const [k, [en, ar]] of Object.entries(WORDS)) {
    assert.doesNotMatch(ar, /مدين|دائن/, k);
    assert.doesNotMatch(en, /\((debit|credit)\)/i, k);
  }
  for (const k of ['fin.c.drShort', 'fin.c.crShort']) assert.strictEqual(WORDS[k], undefined, `${k}: one name per column`);
  assert.deepStrictEqual(plain(WORDS['fin.r.income']), ['Income not from an order', 'دخل مش من طلب']);
  assert.deepStrictEqual(plain(WORDS['fin.r.depositOther']), ['Other money in', 'فلوس داخلة تانية']);
  assert.strictEqual(WORDS['fin.b.restAll'][1], 'والباقي آجل لـ');
  assert.strictEqual(WORDS['fin.cash.uncounted'][1], 'لسه ما اتجردتش');
  assert.match(WORDS['fin.cash.uncountedMany'][1], /^\{places\} لسه ما اتجردوش/);
  assert.strictEqual(H.andList(['فودافون كاش', 'إنستاباي'], true), 'فودافون كاش وإنستاباي');
  assert.strictEqual(H.andList(['الخزنة (كاش)', 'فودافون كاش', 'إنستاباي'], true), 'الخزنة (كاش)، فودافون كاش وإنستاباي');
  assert.strictEqual(H.andList(['Cash box', 'Vodafone Cash', 'InstaPay'], false), 'Cash box, Vodafone Cash and InstaPay');
  assert.strictEqual(H.andList(['البنك'], true), 'البنك');
  // «أول جرد للخزنة (كاش)…», not «لـ الخزنة».
  assert.strictEqual(H.arTo('الخزنة (كاش)'), 'للخزنة (كاش)');
  assert.strictEqual(H.arTo('فودافون كاش'), 'لـ فودافون كاش');
  assert.strictEqual(WORDS['fin.ct.first'][1].replace('{place}', H.arTo('الخزنة (كاش)')), 'أول جرد للخزنة (كاش): ده المبلغ اللي بدأنا بيه.');
  // The limit's sentence behind «ⓘ حدود الموافقة», a button that says whether it is open.
  assert.strictEqual(WORDS['fin.limitBtn'][1], 'حدود الموافقة');
  assert.match(SRC, /<button type="button" class="fin-limit-btn" data-fin-limtoggle aria-expanded="\$\{open\}" aria-controls="\$\{id\}">/);
});

// ---------- The words ----------
const pairs = Object.entries(WORDS);
test('the words: every text in English and Egyptian Arabic, with the same {placeholders}', () => {
  assert.ok(pairs.length > 150, `${pairs.length} texts`);
  for (const [k, v] of pairs) {
    assert.ok(k.startsWith('fin.'), k);
    assert.ok(Array.isArray(v) && v.length === 2 && v[0] && v[1], k);
    const holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
    assert.strictEqual(holes(v[0]), holes(v[1]), k);
    assert.doesNotMatch(v[0], /[؀-ۿ]/, `${k}: English`);
    if (k !== 'fin.share.excel') assert.match(v[1], /[؀-ۿ]/, `${k}: Arabic`);
  }
});

test('the words: «الإدارة» / "Management", never the owner; never «محل»; no "·" in Arabic; plain Egyptian Arabic', () => {
  const FORMAL = /هل تريد|سيتم|تعذّر|تعذر|يمكنك|لم يتم|لا يوجد|لا توجد|جارٍ|جاري |الآن|حاليًا|يتجاوز|سيظهر|على أي حال/;
  for (const [k, [en, ar]] of pairs) {
    assert.doesNotMatch(ar, /صاحب الموقع|أصحاب الموقع|محل(?!ي)/, k);
    assert.doesNotMatch(en, /\b(the|an|shop) owners?\b|^Owner\b/i, k);
    assert.doesNotMatch(ar, /·/, `${k}: the Arabic list mark is «، »`);
    assert.doesNotMatch(ar, FORMAL, k);
    assert.doesNotMatch(en, /\w\(s\)/, `${k}: counted words, not (s)`);
  }
  assert.match(WORDS['fin.pay.wait'][1], /الإدارة/);
  assert.match(WORDS['fin.pay.wait'][0], /Management/);
});

test('every words key the screens ask for is there (the families made from a key too)', () => {
  const used = new Set((SRC.match(/'fin\.[A-Za-z0-9.]+'/g) || []).map((s) => s.slice(1, -1)));
  const families = {
    'fin.chip': ['all', 'supplier', 'house', 'owed', 'late', 'unpriced', 'archived'],
    'fin.p': ['month', '90', 'year', 'custom'],
    'fin.a.owe': ['supplier', 'house'], 'fin.a.ahead': ['supplier', 'house'],
    'fin.last': ['bill', 'job', 'payment', 'return'],
    'fin.st.closing': ['owe', 'ahead', 'zero'],
    'fin.cc': ['all', 'in', 'out'],
    'fin.pl.k': ['cash', 'bank', 'wallet', 'instapay'],
    'fin.r': ['capital', 'income', 'drawings', 'fees'], 'fin.ct': ['short', 'over'],
    'fin.late': ['one', 'two', 'few', 'many'], 'fin.f.terms': ['one', 'two', 'few', 'many'],
    'fin.j.sides': ['one', 'two', 'few', 'many'], 'fin.j.pieces': ['one', 'two', 'few', 'many'], 'fin.j': ['away', 'back'],
    'fin.hi.jobs': ['one', 'two', 'few', 'many'], // (ni: «سجّل فاتورتهم»)
    'fin.j.made': ['one', 'two', 'few', 'many'], 'fin.j.madeFin': ['one', 'two', 'few', 'many'], // (#340 F3 e: «طباعة + ٥ تشطيبات»)
    'fin.page.terms': ['one', 'two', 'few', 'many'], // (#292: «أيام الآجل: ٣٠ يوم»)
    // Part 3: the materials' chips and units (a unit's name, a quantity of it in every count form, a price for one).
    'fin.mt.chip': H.MAT_CHIPS, 'fin.unit': H.UNITS, 'fin.per': H.UNITS, 'fin.mc': ['short', 'over', 'match'],
    ...Object.fromEntries(H.UNITS.map((u) => [`fin.u.${u}`, ['one', 'two', 'few', 'many']])),
  };
  for (const [base, ends] of Object.entries(families)) for (const e of ends) used.add(`${base}.${e}`);
  for (const k of ['fin.j.made', 'fin.j.madeFin', 'fin.hi.jobs', 'fin.page.terms', 'fin.late', 'fin.f.terms', 'fin.j.sides', 'fin.j.pieces', 'fin.a.owe', 'fin.a.ahead', 'fin.chip', 'fin.cc', 'fin.p', 'fin.last', 'fin.pl.k', 'fin.st.closing', 'fin.r', 'fin.ct', 'fin.mt.chip', 'fin.unit', 'fin.per', 'fin.mc']) used.delete(k);
  const missing = [...used].filter((k) => !WORDS[k]);
  assert.deepStrictEqual(missing, []);
  // (And the shared ones it borrows.)
  assert.match(SRC, /t\('me\.cancel'\)|'me\.cancel'/);
});

test('the page: no confirm / prompt / alert, everything shown is escaped, the files are in admin.html in order', () => {
  assert.doesNotMatch(SRC, /\b(confirm|prompt|alert)\(/);
  assert.doesNotMatch(SRC, /innerHTML\s*=\s*[^;]*\$\{(?!esc\(|I\(|tag\(|tile\()[a-z]+\.(name|text|note|ref)\b/i);
  const html = read('admin.html');
  const at = (s) => html.indexOf(s);
  assert.ok(at('/css/admin-finance.css') > at('/css/admin-shell.css'));
  assert.ok(at('/js/i18n-admin-finance.js') > at('/js/i18n-admin-shell.js') && at('/js/i18n-admin-finance.js') < at('/js/common.js'));
  assert.ok(at('/js/admin-finance.js') > at('/js/admin-roles.js') && at('/js/admin-finance.js') < at('/js/admin.js'));
  const css = read('css/admin-finance.css');
  // Every rule of its own under .fin / .fin-dlg / the dashboard's ids (nothing restyles another screen).
  const sels = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]+\{/g, '').match(/[^{}]+(?=\{)/g).map((s) => s.trim()).filter(Boolean);
  for (const s of sels) for (const one of s.split(',')) assert.match(one.trim(), /(^|[\s>.#\[])(\.?fin|#dash\.fin-inner|dialog\.fin-dlg|\[dir="rtl"\] \.fin)/, one.trim());
});
