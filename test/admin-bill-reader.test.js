'use strict';

// The purchase bill reader's page side (public/js/admin-bill-reader.js, #102): its pure helpers, which need no page:
// a draft the server read off a supplier's bill as the form's own state (the supplier, the number, the day, the lines
// with their marks and reasons), what happens to a form already typed in, a mark dropped once its box is typed in,
// the lines' sum against the bill's printed total, what the bill says about paying, the size a photo is sent at.
// And its words (public/js/i18n-admin-finance.js, `fin.br.*`) and how it sits in the page.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const reader = require('../src/bill-reader');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
const SRC = read('js/admin-bill-reader.js');
const FIN = read('js/admin-finance.js');
const window = {};
vm.runInNewContext(SRC, { window, URL, Math, JSON, Number, String, Object, Array, Map, WeakSet, Promise });
const R = window.AdminBillReader;
// (Objects made inside the vm have its own prototypes: compared as plain JSON.)
const plain = (x) => JSON.parse(JSON.stringify(x));
const H = Object.fromEntries(Object.entries(R.helpers).map(([k, fn]) => [k, typeof fn !== 'function' ? plain(fn) : (...a) => { const r = fn(...a); return r && typeof r === 'object' ? plain(r) : r; }]));
const WORDS = (() => {
  const w = { POD_STRINGS: {} };
  vm.runInNewContext(read('js/i18n-admin-finance.js'), { window: w });
  return w.POD_STRINGS;
})();

const SUP = { id: 'p1', kind: 'supplier', name: 'مصنع الأمل', phone: '01011112222' };
const MUG = { id: 'm1', name: 'مج أبيض', unit: 'piece', suppliers: [{ partyId: 'p1', price: 45 }] };
const INK = { id: 'm2', name: 'حبر', unit: 'liter', suppliers: [{ partyId: 'p9', price: 200 }] };
const word = (u) => ({ piece: 'قطعة', liter: 'لتر' }[u] || u);
const opts = { parties: [SUP, { id: 'p2', name: 'مورد اتمسح', gone: true }], materials: [MUG, INK, { id: 'm3', name: 'خامة مؤرشفة', unit: 'piece', archived: true }], word, lang: 'ar' };
const line = (over = {}) => ({ text: 'ورق تغليف', qty: 2, price: 12.5, unit: null, materialId: null, materialName: null, sure: 'high', why: null, ...over });
const draft = (over = {}) => ({
  supplier: { partyId: 'p1', name: 'مصنع الأمل', printedName: 'مصنع الامل', phone: '01011112222', taxNo: null, isNew: false, sure: 'high' },
  billNo: { value: '1287', sure: 'high' }, date: { value: '2026-11-28', sure: 'high' },
  lines: [line()], note: null, total: { read: 25, sum: 25, match: true },
  payment: { hint: null, paidNow: null, creditDays: null }, duplicate: null, problems: [], isReturn: false, etaUuid: null,
  ...over,
});

test('loads without a page: init, drawn, live, edited, reset and the helpers', () => {
  for (const k of ['init', 'drawn', 'live', 'edited', 'reset', 'linkHtml', 'billPhotoHtml', 'loadPics', 'photoClick']) assert.strictEqual(typeof R[k], 'function', k);
  // (Nothing drawn before the finance screen gives it the form.)
  assert.strictEqual(R.drawn(null, null), undefined);
  assert.deepStrictEqual([H.MAX_PAGES, H.MAX_LINES, H.LONG_SIDE, H.JPEG_QUALITY, H.PDF_MAX], [reader.MAX_PAGES, 60, 2576, 0.85, reader.MAX_PAGE_BYTES], 'the server\'s own limits');
});

test('the size a photo is sent at: 2576 px on its long side at most, never enlarged, turned by quarter turns', () => {
  assert.deepStrictEqual(H.sendSize(4000, 3000), { w: 2576, h: 1932, k: 0.644 });
  assert.deepStrictEqual(H.sendSize(4000, 3000, 1), { w: 1932, h: 2576, k: 0.644 });
  assert.deepStrictEqual(H.sendSize(4000, 3000, 2), { w: 2576, h: 1932, k: 0.644 });
  assert.deepStrictEqual(H.sendSize(3000, 4000, 3), { w: 2576, h: 1932, k: 0.644 });
  assert.deepStrictEqual(H.sendSize(900, 1200), { w: 900, h: 1200, k: 1 }, 'a small photo stays as it is');
  assert.deepStrictEqual(H.sendSize(900, 1200, 5), { w: 1200, h: 900, k: 1 });
  assert.deepStrictEqual(H.sendSize(5000, 10, 0), { w: 2576, h: 5, k: 0.5152 });
  assert.deepStrictEqual(H.sendSize(1000, 2000, 0, 1400), { w: 700, h: 1400, k: 0.7 }, 'the sheet\'s own smaller picture');
});

test('a line of the draft as the form keeps it: numbers as typed text, every box read marked green', () => {
  const l = H.lineFrom(line({ text: '  ورق   تغليف ', unit: 'رزمة' }), opts);
  assert.deepStrictEqual(l, { materialId: '', text: 'ورق تغليف', qty: '2', unit: 'رزمة', price: '12.5', read: { marks: { text: 'ok', qty: 'ok', unit: 'ok', price: 'ok' }, why: '', info: '' } });
  // A material the form has: chosen, in its own unit (set by the form, so not a box read), its name when no words came.
  const m = H.lineFrom(line({ text: '', qty: 100, price: 40, unit: 'piece', materialId: 'm1', materialName: 'مج أبيض' }), opts);
  assert.deepStrictEqual(m, { materialId: 'm1', text: 'مج أبيض', qty: '100', unit: 'قطعة', price: '40', unitAuto: true, read: { marks: { materialId: 'ok', text: 'ok', qty: 'ok', price: 'ok' }, why: '', info: '' } });
  // A material the form doesn't have (gone, archived): «مش خامة», the words as read.
  for (const id of ['nope', 'm3']) {
    const x = H.lineFrom(line({ materialId: id, unit: 'piece' }), opts);
    assert.deepStrictEqual([x.materialId, x.text, x.unit, x.unitAuto, x.read.marks.materialId], ['', 'ورق تغليف', 'piece', undefined, undefined]);
  }
});

test('a line that needs a look: amber on the boxes its reason is about, one reason a line', () => {
  const marks = (over) => { const l = H.lineFrom(line(over), opts); return [l.read.why, l.read.marks]; };
  assert.deepStrictEqual(marks({ sure: 'low', why: 'sum' }), ['sum', { text: 'ok', qty: 'check', price: 'check' }]);
  assert.deepStrictEqual(marks({ sure: 'medium', why: 'comma' }), ['comma', { text: 'ok', qty: 'check', price: 'check' }]);
  assert.deepStrictEqual(marks({ sure: 'medium', why: 'handwritten', unit: 'علبة' }), ['handwritten', { text: 'check', qty: 'check', unit: 'check', price: 'check' }]);
  // A number that could not be read: its box is empty and amber, the other stays green.
  const noQty = H.lineFrom(line({ qty: null, sure: 'low', why: 'number' }), opts);
  assert.deepStrictEqual([noQty.qty, noQty.price, noQty.read.marks], ['', '12.5', { text: 'ok', qty: 'check', price: 'ok' }]);
  assert.deepStrictEqual(marks({ qty: null, price: null, sure: 'low', why: 'number' })[1], { text: 'ok', qty: 'check', price: 'check' });
  assert.deepStrictEqual(marks({ sure: 'low', why: 'number' })[1], { text: 'ok', qty: 'check', price: 'check' });
  // Counted otherwise than the material: the quantity. Another supplier's material: the material.
  assert.deepStrictEqual(marks({ materialId: 'm1', sure: 'low', why: 'unit' }), ['unit', { materialId: 'ok', text: 'ok', qty: 'check', price: 'ok' }]);
  assert.deepStrictEqual(marks({ materialId: 'm2', sure: 'low', why: 'otherSupplier' }), ['otherSupplier', { materialId: 'check', text: 'ok', qty: 'ok', price: 'ok' }]);
  // (Those two are about a material: without one on the form, the whole line is to look at.)
  assert.deepStrictEqual(marks({ materialId: 'nope', sure: 'low', why: 'otherSupplier' }), ['check', { text: 'check', qty: 'check', price: 'check' }]);
  // Unsure with no reason given, or one this page doesn't know: the whole line, «مش واضحة في الصورة».
  assert.deepStrictEqual(marks({ sure: 'medium', why: null }), ['check', { text: 'check', qty: 'check', price: 'check' }]);
  assert.deepStrictEqual(marks({ sure: 'low', why: 'somethingNew' })[0], 'check');
  assert.deepStrictEqual(marks({ sure: undefined })[0], 'check', 'no level at all is not "sure"');
  assert.deepStrictEqual(marks({ sure: 'high', why: 'sum' }), ['', { text: 'ok', qty: 'ok', price: 'ok' }], 'sure: no reason shown');
  // Every reason the server gives has its words.
  for (const w of [...H.WHYS, 'check', 'supplier', 'noDate']) assert.ok(WORDS[`fin.br.why.${w}`], w);
  assert.deepStrictEqual(H.WHYS.slice().sort(), ['comma', 'handwritten', 'number', 'otherSupplier', 'sum', 'unit']);
  assert.strictEqual(H.lineDoubt(H.lineFrom(line({ sure: 'low', why: 'sum' }), opts)), true);
  assert.strictEqual(H.lineDoubt(H.lineFrom(line(), opts)), false);
  assert.strictEqual(H.lineDoubt({ text: 'typed by hand' }), false);
});

test('a line the server added under the bill\'s lines, and a price the bill\'s discount was taken off: said under the line', () => {
  const added = H.lineFrom({ text: 'مصاريف التوصيل', qty: 1, price: 60, unit: null, materialId: null, materialName: null, sure: 'high', why: null, added: 'delivery' }, opts);
  assert.deepStrictEqual([added.text, added.qty, added.price, added.read.info, added.read.marks], ['مصاريف التوصيل', '1', '60', 'added', { text: 'ok', qty: 'ok', price: 'ok' }]);
  const unproven = H.lineFrom({ text: 'ضريبة القيمة المضافة', qty: 1, price: 14, unit: null, materialId: null, sure: 'low', why: 'sum', added: 'tax' }, opts);
  assert.deepStrictEqual([unproven.read.info, unproven.read.why, unproven.read.marks.price], ['added', 'sum', 'check']);
  const off = H.lineFrom(line({ price: 11.88, printedPrice: 12.5 }), opts);
  assert.deepStrictEqual([off.price, off.read.info, off.read.printed], ['11.88', 'discount', 12.5]);
  assert.strictEqual(H.lineFrom(line({ printedPrice: 12.5 }), opts).read.info, '', 'the same price: nothing to say');
});

test('the draft as the form takes it: the supplier, the number, the day, the note in the page\'s language', () => {
  const f = H.fillFrom(draft({ note: { en: 'VAT shown on the bill: EGP 14', ar: 'ضريبة القيمة المضافة في الفاتورة: ١٤ ج.م.' }, payment: { hint: 'credit', paidNow: null, creditDays: 30 }, problems: ['blurry', 'two-bills', 'weird'] }), opts);
  assert.deepStrictEqual([f.partyId, f.no, f.date, f.total, f.supplierNew], ['p1', '1287', '2026-11-28', 25, null]);
  assert.deepStrictEqual(f.marks, { partyId: { level: 'ok', why: '' }, no: { level: 'ok', why: '' }, date: { level: 'ok', why: '' } });
  assert.strictEqual(f.note, 'ضريبة القيمة المضافة في الفاتورة: ١٤ ج.م.');
  assert.strictEqual(H.fillFrom(draft({ note: { en: 'VAT shown on the bill: EGP 14', ar: 'ض' } }), { ...opts, lang: 'en' }).note, 'VAT shown on the bill: EGP 14');
  assert.deepStrictEqual(f.pay, { kind: 'days', days: 30 });
  assert.deepStrictEqual(f.warn, ['blurry', 'two']);
  assert.strictEqual(f.lines.length, 1);
  // A supplier matched but not surely, a number hard to read, a day not read: amber, each with its reason.
  const unsure = H.fillFrom(draft({ supplier: { partyId: 'p1', name: 'مصنع الأمل', sure: 'medium' }, billNo: { value: '12B7', sure: 'low' }, date: { value: null, sure: 'low' } }), opts);
  assert.deepStrictEqual(unsure.marks, { partyId: { level: 'check', why: 'supplier' }, no: { level: 'check', why: 'check' }, date: { level: 'check', why: 'noDate' } });
  assert.strictEqual(unsure.date, '', 'the form keeps its own day');
  // An unknown supplier: none chosen, its name and number offered to be added.
  const unknown = H.fillFrom(draft({ supplier: { partyId: null, name: 'شركة النور', printedName: 'شركة النور', phone: '01099998888', isNew: true, sure: 'high' }, billNo: { value: null, sure: 'low' } }), opts);
  assert.deepStrictEqual([unknown.partyId, unknown.no, unknown.marks.partyId, unknown.marks.no], ['', '', undefined, undefined]);
  assert.deepStrictEqual(unknown.supplierNew, { name: 'شركة النور', phone: '01099998888' });
  // (An account that is gone, or not on the form's list: not chosen.)
  assert.strictEqual(H.fillFrom(draft({ supplier: { partyId: 'p2', name: 'مورد اتمسح', sure: 'high' } }), opts).partyId, '');
  // Nothing readable at all is still a draft: no supplier, no lines, no total.
  const empty = H.fillFrom({}, opts);
  assert.deepStrictEqual([empty.partyId, empty.no, empty.date, empty.lines, empty.total, empty.pay, empty.warn, empty.supplierNew, empty.note], ['', '', '', [], null, null, [], null, '']);
  assert.deepStrictEqual(H.fillFrom(null, opts).lines, []);
});

test('the draft from the server\'s own check (src/bill-reader.js) fills the form: the same lines, numbers and total', () => {
  const raw = {
    supplier: { name: 'مصنع الأمل', phone: '01011112222', taxNo: null, matchedId: 'p1', sure: 'high' }, billNo: 'B-9', billNoSure: 'high', date: '2026-11-28', dateSure: 'medium',
    lines: [
      { text: 'مج أبيض', qty: '١٠٠', unit: 'قطعة', unitPrice: '40', lineTotal: '4000', materialId: 'm1', unitDiffers: false, handwritten: false, sure: 'high' },
      { text: 'حبر', qty: '1,5', unit: 'لتر', unitPrice: '200', lineTotal: '300', materialId: 'm2', unitDiffers: false, handwritten: true, sure: 'high' },
    ],
    discount: null, delivery: '60', taxShown: '610.4', total: '4970.4', paymentHint: 'partly-paid', paidNow: '1500', creditDays: null, etaUuid: null, isReturn: false, problems: ['cut-off'],
  };
  const d = reader.check(raw, { parties: [SUP], materials: [MUG, INK], bills: [], today: '2026-11-30' });
  const f = H.fillFrom(d, opts);
  assert.deepStrictEqual([f.partyId, f.no, f.date, f.marks.date], ['p1', 'B-9', '2026-11-28', { level: 'check', why: 'check' }]);
  assert.deepStrictEqual(f.lines.map((l) => [l.materialId, l.text, l.qty, l.unit, l.price, l.read.why, l.read.info]), [
    ['m1', 'مج أبيض', '100', 'قطعة', '40', '', ''],
    // (The last reason the server found is the one shown: another supplier's material, over the comma and the handwriting.)
    ['m2', 'حبر', '1.5', 'لتر', '200', 'otherSupplier', ''],
    ['', 'مصاريف التوصيل', '1', '', '60', '', 'added'],
    ['', 'ضريبة القيمة المضافة', '1', '', '610.4', '', 'added'],
  ]);
  assert.deepStrictEqual([f.total, f.pay, f.warn], [4970.4, { kind: 'paid', amount: 1500 }, ['cut']]);
  assert.match(f.note, /^ضريبة القيمة المضافة في الفاتورة: /);
  // The form's own sum of those lines is the bill's total.
  const sum = f.lines.reduce((n, l) => n + Math.round(Number(l.qty) * Number(l.price) * 100) / 100, 0);
  assert.deepStrictEqual(H.totalState(sum, f.total), { match: true, sum: 4970.4, read: 4970.4 });
  assert.strictEqual(d.total.match, true);
});

test('a form filled from a read: lines typed by hand stay first; a read before this one is replaced; 60 lines at most', () => {
  const blankLine = { materialId: '', text: '', qty: '1', unit: '', price: '' };
  const bill = { partyId: '', no: 'typed', date: '2026-11-30', note: 'استلمها عمر', lines: [{ ...blankLine }], mode: 'all' };
  const fill = H.fillFrom(draft({ note: { en: 'VAT', ar: 'ضريبة' } }), opts);
  const b = H.applyFill(bill, fill, { readId: 'a'.repeat(24), photos: ['/api/admin/bills/photos/x/1'], via: 'camera' });
  assert.deepStrictEqual([b.partyId, b.no, b.date, b.note, b.mode], ['p1', '1287', '2026-11-28', 'استلمها عمر\nضريبة', 'all'], 'the way of paying is not touched');
  assert.deepStrictEqual(b.lines.map((l) => l.text), ['ورق تغليف'], 'the blank line gives way');
  assert.deepStrictEqual([b.read.readId, b.read.photos, b.read.via, b.read.pdf, b.read.total, b.read.more, b.read.supplierNew], ['a'.repeat(24), ['/api/admin/bills/photos/x/1'], 'camera', false, 25, null, null]);
  assert.deepStrictEqual(b.read.marks, { partyId: { level: 'ok', why: '' }, no: { level: 'ok', why: '' }, date: { level: 'ok', why: '' } });
  // A line typed by hand, then «صوّرها تاني»: the typed line stays, the old read's lines and note go, the new ones come.
  const typed = { partyId: 'p1', no: '1287', date: '2026-11-28', note: b.note, read: b.read, lines: [{ ...blankLine, text: 'بند بإيدي', price: '5' }, ...b.lines] };
  const again = H.applyFill(typed, H.fillFrom(draft({ billNo: { value: null, sure: 'low' }, date: { value: null, sure: 'low' }, lines: [line({ text: 'سطر جديد' }), line({ text: 'سطر تاني' })], note: { en: 'Discount', ar: 'خصم' } }), opts), { readId: 'b'.repeat(24), pdf: true });
  assert.deepStrictEqual(again.lines.map((l) => [l.text, Boolean(l.read)]), [['بند بإيدي', false], ['سطر جديد', true], ['سطر تاني', true]]);
  assert.deepStrictEqual([again.no, again.date, again.note, again.read.readId, again.read.pdf], ['1287', '2026-11-28', 'استلمها عمر\nخصم', 'b'.repeat(24), true], 'what was not read stays as it was');
  assert.deepStrictEqual(again.read.marks, { partyId: { level: 'ok', why: '' }, date: { level: 'check', why: 'noDate' } });
  // An unknown supplier: the one chosen on the form stays chosen, unmarked.
  const other = H.applyFill({ partyId: 'p7', no: '', date: '2026-11-30', note: '', lines: [{ ...blankLine }] }, H.fillFrom(draft({ supplier: { partyId: null, name: 'شركة النور', isNew: true, sure: 'high' } }), opts), { readId: 'c'.repeat(24) });
  assert.deepStrictEqual([other.partyId, other.read.marks.partyId, other.read.supplierNew], ['p7', undefined, { name: 'شركة النور', phone: '' }]);
  // 70 lines read: 60 fit (59 beside a line typed by hand), and the page is told how many there were.
  const many = H.fillFrom(draft({ lines: Array.from({ length: 70 }, (_, k) => line({ text: `بند ${k + 1}` })) }), opts);
  const full = H.applyFill({ partyId: '', no: '', date: '2026-11-30', note: '', lines: [{ ...blankLine }] }, many, {});
  assert.deepStrictEqual([full.lines.length, full.lines[59].text, full.read.more], [60, 'بند 60', { n: 70, filled: 60 }]);
  const beside = H.applyFill({ partyId: '', no: '', date: '2026-11-30', note: '', lines: [{ ...blankLine, text: 'بإيدي', price: '1' }] }, many, {});
  assert.deepStrictEqual([beside.lines.length, beside.lines[0].text, beside.lines[59].text, beside.read.more], [60, 'بإيدي', 'بند 59', { n: 70, filled: 59 }]);
  // Nothing read at all: the form keeps one blank line to type in.
  const none = H.applyFill({ partyId: '', no: '', date: '2026-11-30', note: '', lines: [{ ...blankLine }] }, H.fillFrom({}, opts), {});
  assert.deepStrictEqual(none.lines, [blankLine]);
});

test('the bill\'s note: the draft\'s after what was typed, once, within 300 letters', () => {
  assert.strictEqual(H.noteWith('', 'ضريبة ١٤'), 'ضريبة ١٤');
  assert.strictEqual(H.noteWith('  استلمها عمر ', 'ضريبة ١٤'), 'استلمها عمر\nضريبة ١٤');
  assert.strictEqual(H.noteWith('استلمها عمر\nضريبة ١٤', 'ضريبة ١٤'), 'استلمها عمر\nضريبة ١٤', 'not twice');
  assert.strictEqual(H.noteWith('استلمها عمر', ''), 'استلمها عمر');
  assert.strictEqual(H.noteWith('x'.repeat(290), 'y'.repeat(50)).length, 300);
});

test('a box typed in loses its mark; the supplier chosen by hand answers «المورد ده مش عندنا»', () => {
  const b = H.applyFill({ partyId: '', no: '', date: '2026-11-30', note: '', lines: [] }, H.fillFrom(draft({ lines: [line({ sure: 'low', why: 'sum' }), line()] }), opts), {});
  const R2 = window.AdminBillReader.helpers;
  assert.strictEqual(R2.dropMark(b, 'qty', 0), true);
  assert.deepStrictEqual(b.lines[0].read.marks, { text: 'ok', price: 'check' });
  assert.strictEqual(R2.lineDoubt(b.lines[0]), true, 'the price still needs a look');
  assert.strictEqual(R2.dropMark(b, 'price', 0), true);
  assert.strictEqual(R2.lineDoubt(b.lines[0]), false);
  assert.strictEqual(R2.dropMark(b, 'price', 0), false, 'nothing left to drop');
  assert.strictEqual(R2.dropMark(b, 'unit', 1), false, 'a box that was not read');
  assert.strictEqual(R2.dropMark(b, 'qty', 9), false);
  assert.strictEqual(R2.dropMark(b, 'no'), true);
  assert.deepStrictEqual(Object.keys(b.read.marks).sort(), ['date', 'partyId']);
  assert.strictEqual(R2.dropMark(b, 'note'), false);
  b.read.supplierNew = { name: 'x', phone: '' };
  assert.strictEqual(R2.dropMark(b, 'partyId'), true);
  assert.deepStrictEqual([b.read.supplierNew, b.read.marks.partyId], [null, undefined]);
  assert.strictEqual(R2.dropMark({ lines: [{}] }, 'qty', 0), false, 'a bill typed by hand has no marks');
  assert.strictEqual(R2.dropMark(null, 'no'), false);
});

test('the lines\' sum against the bill\'s printed total: the server\'s own rule (never more than a pound apart)', () => {
  assert.deepStrictEqual(H.totalState(4620, 4620), { match: true, sum: 4620, read: 4620 });
  assert.deepStrictEqual(H.totalState(4300, 4500), { match: false, sum: 4300, read: 4500 });
  assert.strictEqual(H.totalState(4619.6, 4620).match, true, 'bills round to the pound');
  assert.strictEqual(H.totalState(4618.9, 4620).match, false);
  assert.strictEqual(H.totalState(10.04, 10).match, true);
  assert.strictEqual(H.totalState(10.07, 10).match, false, 'half a percent on a small bill');
  assert.strictEqual(H.totalState(0, 25).match, false);
  assert.strictEqual(H.totalState(25, null), null, 'no total read: nothing to compare');
  assert.strictEqual(H.totalState(25, undefined), null);
  assert.strictEqual(H.totalState(25, '25'), null);
});

test('what the bill says about paying: said only (the kind, its days or its amount)', () => {
  assert.deepStrictEqual(H.payHint({ hint: 'credit', paidNow: null, creditDays: 30 }), { kind: 'days', days: 30 });
  assert.deepStrictEqual(H.payHint({ hint: 'credit', paidNow: null, creditDays: null }), { kind: 'credit' });
  assert.deepStrictEqual(H.payHint({ hint: 'cash', paidNow: 500, creditDays: null }), { kind: 'cash' });
  assert.deepStrictEqual(H.payHint({ hint: 'partly-paid', paidNow: 1500, creditDays: 15 }), { kind: 'paid', amount: 1500 });
  assert.deepStrictEqual(H.payHint({ hint: 'partly-paid', paidNow: null, creditDays: null }), { kind: 'part' });
  assert.deepStrictEqual(H.payHint({ hint: null, paidNow: 200, creditDays: null }), { kind: 'paid', amount: 200 });
  assert.deepStrictEqual(H.payHint({ hint: null, paidNow: null, creditDays: 45 }), { kind: 'days', days: 45 });
  assert.strictEqual(H.payHint({ hint: null, paidNow: null, creditDays: null }), null);
  assert.strictEqual(H.payHint(null), null);
  // The form's state has no way of paying in what a read gives it.
  assert.deepStrictEqual(Object.keys(H.fillFrom(draft({ payment: { hint: 'cash' } }), opts)).filter((k) => /^(mode|placeId|part|dueDate|paidNow)$/.test(k)), []);
  assert.deepStrictEqual(H.warningsOf(['cut-off', 'blurry']), ['blurry', 'cut']);
  assert.deepStrictEqual(H.warningsOf(undefined), []);
});

// ---------- The words ----------
const mine = Object.entries(WORDS).filter(([k]) => k.startsWith('fin.br.'));
test('the words: every text of the reader in English and Egyptian Arabic, the owner\'s wording, the house rules', () => {
  assert.ok(mine.length > 50, `${mine.length} texts`);
  const ar = (k) => WORDS[k][1];
  assert.strictEqual(ar('fin.br.camera'), 'صوّر الفاتورة');
  assert.strictEqual(ar('fin.br.upload'), 'ارفع صورة أو PDF');
  assert.strictEqual(ar('fin.br.hint'), 'هنقرا المورد والأصناف والأسعار من الصورة، وإنت تراجع قبل ما تحفظ.');
  assert.deepStrictEqual([ar('fin.br.rotate'), ar('fin.br.retake'), ar('fin.br.add'), ar('fin.br.read')], ['لفّ', 'صوّرها تاني', 'صفحة تانية', 'اقرا الفاتورة']);
  assert.strictEqual(ar('fin.br.kept'), 'الصورة بتتحفظ مع الفاتورة، وتقدر ترجعلها من كشف الحساب.');
  assert.strictEqual(ar('fin.br.reading'), 'بنقرا الفاتورة…');
  assert.strictEqual(ar('fin.br.done'), '✓ اتملت من صورة الفاتورة. راجع كل خانة قبل ما تحفظ: الخانات الصفرا محتاجة تتأكد منها.');
  assert.strictEqual(ar('fin.br.thumb'), 'صورة الفاتورة، اضغط عليها تكبّر وتقارنها بالخانات جنبها');
  assert.deepStrictEqual(['handwritten', 'sum', 'unit', 'otherSupplier', 'comma', 'number'].map((w) => ar(`fin.br.why.${w}`)),
    ['بخط اليد: اتأكد', 'المجموع مش مطابق: راجع الكمية والسعر', 'الوحدة مختلفة عن وحدة الخامة', 'الخامة دي مش من المورد ده', 'الفاصلة اتقرت علامة عشرية', 'الرقم مش واضح']);
  assert.strictEqual(ar('fin.br.totalOk'), '✓ مطابق لإجمالي الصورة: {amount}');
  assert.strictEqual(ar('fin.br.totalBad'), 'مجموع السطور {sum} ≠ إجمالي الفاتورة {total}');
  assert.strictEqual(ar('fin.br.newSupPhone'), 'المورد ده مش عندنا: «{name}»، {phone}. ضيفه؟');
  assert.deepStrictEqual([ar('fin.br.pay.said'), ar('fin.br.pay.credit'), ar('fin.br.pay.cash'), ar('fin.br.pay.paid')], ['مكتوب في الفاتورة: {what}', 'آجل', 'نقدي', 'مدفوع {amount}']);
  assert.deepStrictEqual([ar('fin.br.dup.title'), ar('fin.br.dup.no'), ar('fin.br.dup.open'), ar('fin.br.dup.other')], ['الفاتورة دي اتسجلت قبل كده', 'رقم {no} من {name} يوم {date}.', 'افتحها', 'دي فاتورة تانية']);
  for (const [k, [en, a]] of mine) {
    const holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
    assert.strictEqual(holes(en), holes(a), k);
    assert.doesNotMatch(en, /[؀-ۿ]/, `${k}: English`);
    assert.match(a, /[؀-ۿ]/, `${k}: Arabic`);
    // «الإدارة» / "Management", never the owner; «الموقع», never «المتجر» or «محل»; «، » and never "·" or a dash.
    assert.doesNotMatch(a, /صاحب|المتجر|متجر|محل(?!ي)|·|—|–/, k);
    assert.doesNotMatch(en, /\bowners?\b|\bstore\b|·/i, k);
    // (Nothing of the tool behind the reading is named to the people who use it.)
    assert.doesNotMatch(`${en} ${a}`, /\bAI\b|Claude|Anthropic|ذكاء اصطناعي|الذكاء/i, k);
  }
  // VAT is said only by the note the server gives: none of these words bring it up.
  for (const [k, [en, a]] of mine) assert.doesNotMatch(`${en} ${a}`, /VAT|ضريب/i, k);
});

test('every words key the reader asks for is there (the families made from a key too)', () => {
  const used = new Set((SRC.match(/'fin\.[A-Za-z0-9.]+'/g) || []).map((s) => s.slice(1, -1)));
  for (const w of [...H.WHYS, 'check', 'supplier', 'noDate']) used.add(`fin.br.why.${w}`);
  for (const w of ['blurry', 'cut', 'two']) used.add(`fin.br.warn.${w}`);
  for (const f of ['one', 'two', 'few', 'many']) used.add(`fin.f.terms.${f}`);
  used.delete('fin.f.terms');
  assert.deepStrictEqual([...used].filter((k) => !WORDS[k]), []);
  assert.match(SRC, /`fin\.br\.why\.\$\{/);
  assert.match(SRC, /`fin\.br\.warn\.\$\{/);
  // …and none of its words is left unused (by the reader, or by the finance screen for it).
  const all = `${SRC}\n${FIN}`;
  const unused = mine.map(([k]) => k).filter((k) => !all.includes(`'${k}'`) && !/^fin\.br\.(why|warn)\./.test(k));
  assert.deepStrictEqual(unused, []);
});

test('the page: in-page dialogs only, everything shown is escaped, no paid call from here, the file is in admin.html before the finance screen', () => {
  assert.doesNotMatch(SRC, /\b(confirm|prompt|alert)\(/);
  // (What a draft says, a supplier's or a file's name: never put in the page unescaped.)
  assert.doesNotMatch(SRC, /\$\{(?!esc\(|I\(|P\(\)\.|t\()[a-z]+\.(name|text|note|phone|partyName|no)\b[^}]*\}/i);
  // The one route it calls for a reading, through the dashboard's own api (its sign-in, its "signed out"); the photos
  // with the sign-in too. Nothing else leaves the page.
  assert.deepStrictEqual([...new Set(SRC.match(/\/api\/[a-z/-]+/g))].sort(), ['/api/admin/bills/photos/', '/api/admin/bills/read']);
  assert.match(SRC, /F\.api\('\/api\/admin\/bills\/read', \{ method: 'POST'.*signal: ctl\.signal \}\)/);
  assert.match(SRC, /Authorization: `Bearer \$\{token\(\)\}`/);
  assert.match(SRC, /createImageBitmap\(file, \{ imageOrientation: 'from-image' \}\)/);
  assert.match(SRC, /toBlob\(resolve, 'image\/jpeg', JPEG_QUALITY\)/);
  assert.match(SRC, /accept="image\/\*" capture="environment"/);
  assert.match(SRC, /accept="image\/\*,application\/pdf"/);
  // (No model's name in the page.)
  assert.doesNotMatch(SRC, /claude|anthropic|opus|sonnet|haiku|gpt/i);
  const html = read('admin.html');
  const at = (s) => html.indexOf(s);
  assert.ok(at('/js/admin-bill-reader.js') > at('/js/amount-text.js') && at('/js/admin-bill-reader.js') < at('/js/admin-finance.js'));
  assert.strictEqual(html.split('/js/admin-bill-reader.js').length, 2, 'once');
});

test('the finance screen\'s side: the reader is asked only for people who record bills; the save carries the read\'s id; the form works without the file', () => {
  assert.match(FIN, /const reader = \(\) => \(typeof window !== 'undefined' && window\.AdminBillReader && can\('payables'\) \? window\.AdminBillReader : null\)/);
  assert.match(FIN, /if \(d\.read && d\.read\.readId\) r\.body\.readId = d\.read\.readId;/);
  // (Every call of the reader from the screen is guarded: without the file the form is the form of before.)
  const calls = FIN.match(/reader\(\)\.[a-zA-Z]+\(/g) || [];
  assert.ok(calls.length >= 6, String(calls.length));
  for (const m of FIN.matchAll(/^.*reader\(\)\.[a-zA-Z]+\(.*$/gm)) assert.match(m[0], /reader\(\) (\?|&&)|if \(reader\(\)\)/, m[0].trim().slice(0, 120));
  // The pure check of a bill never sends the form's own notes about a read.
  const window2 = { POD_AMOUNT: require('../public/js/amount-text.js') };
  vm.runInNewContext(FIN, { window: window2, URLSearchParams, Intl, Date, Math, JSON, Number, String, Object, Array, Set, Map, Promise });
  const bill = H.applyFill({ partyId: 'p1', no: '', date: '2026-11-30', note: '', mode: 'credit', dueDate: '2026-12-30', lines: [] }, H.fillFrom(draft(), opts), { readId: 'a'.repeat(24) });
  const out = plain(window2.AdminFinance.helpers.checkBill(bill));
  assert.deepStrictEqual(out.body, { partyId: 'p1', no: '1287', date: '2026-11-28', lines: [{ text: 'ورق تغليف', qty: 2, unit: '', price: 12.5 }], paidNow: 0, dueDate: '2026-12-30' });
  assert.strictEqual(window2.AdminFinance.helpers.billTyped(bill), true, 'leaving a filled form asks first');
});

// ==================== #103: what a supplier taught (its names, its units), the pages' order ====================
const learning = require('../src/bill-learning');
// (The dashboard's one reader of a typed number, as admin.html loads it before the reader.)
window.POD_AMOUNT = require('../public/js/amount-text.js');
const RH = window.AdminBillReader.helpers;

test('#103 a factor and a conversion: the page mirrors the server\'s rule (src/bill-learning.js), fed the same cases', () => {
  assert.strictEqual(H.MAX_FACTOR, learning.MAX_FACTOR);
  // A factor: above 0, at most 100000, up to 3 decimals; "1,5" is nobody's answer until it is written 1.5.
  const factors = [36, 0.5, 0.001, 100000, 33.333, '36', '٣٦', '1,000', '٠٫٥', ' 12 ', 1, '1', 0, -1, 100000.001, 100001, 1.2345, 0.0001, NaN, Infinity, 'abc', '', '1,5', '1e3', '0x10', null, undefined, true, [36], { n: 36 }];
  for (const v of factors) assert.strictEqual(RH.factorOf(v), learning.factorOf(v), String(v));
  assert.deepStrictEqual([RH.factorOf('٣٦'), RH.factorOf('0.5'), RH.factorOf('1,5'), RH.factorOf('0')], [36, 0.5, null, null]);
  // A conversion: the server's own cases, then a sweep of both with the same numbers.
  const cases = [
    { qty: 10, price: 120, factor: 12 }, { qty: 2.5, price: 90, factor: 6 }, { qty: 3, price: 99.99, factor: 3 }, { qty: 4, price: 50, factor: 0.5 }, { qty: 5, price: 0, factor: 36 }, { qty: 7, price: 12.5, factor: 1 },
    { qty: 10, price: 125, factor: 36 }, { qty: 1, price: 100, factor: 3 }, { qty: 100, price: 1, factor: 100000 },
    { qty: 0, price: 5, factor: 2 }, { qty: -1, price: 5, factor: 2 }, { qty: 1, price: -5, factor: 2 }, { qty: null, price: 5, factor: 2 }, { qty: 1, price: null, factor: 2 }, { qty: '10', price: 120, factor: 12 }, { qty: 1, price: 5, factor: 0 }, { qty: 1, price: 5 }, { qty: Infinity, price: 5, factor: 2 }, { qty: 1, price: NaN, factor: 2 }, undefined,
  ];
  for (const c of cases) assert.deepStrictEqual(H.convert(c), learning.convert(c), JSON.stringify(c));
  assert.deepStrictEqual(H.convert({ qty: 10, price: 120, factor: 12 }), { qty: 120, price: 10 });
  assert.strictEqual(H.convert({ qty: 10, price: 125, factor: 36 }), null, '1250 over 360 pieces is no price to the piastre');
  let seed = 11;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
  let landed = 0;
  for (let i = 0; i < 6000; i++) {
    const c = { qty: (1 + rnd(4000)) / [1, 1, 2, 4, 8][rnd(5)], price: rnd(200000) / 100, factor: [2, 6, 10, 12, 24, 36, 50, 100, 144, 0.5, 2.5, 1, 0.125, 33.333][rnd(14)] };
    const mine = RH.convert(c);
    assert.deepStrictEqual(mine ? { ...mine } : null, learning.convert(c), JSON.stringify(c));
    if (mine) landed += 1;
  }
  assert.ok(landed > 500 && landed < 6000, `${landed} landed`);
});

test('#103 a printed unit against the material\'s own: one unit under its names, another unit otherwise', () => {
  for (const v of [' كَرتونة ', 'كرتونه', 'Carton.', 'دستة', 'PIECES', '٣ قطع']) assert.strictEqual(H.unitKey(v), learning.unitKey(v), v);
  for (const v of [null, undefined, 12, '', '  ', {}]) assert.strictEqual(H.unitKey(v), '');
  const piece = ['piece', 'Piece', 'قطعة', ' pieces', ' قطع'];
  assert.strictEqual(H.sameUnit('قطعه', piece), true);
  assert.strictEqual(H.sameUnit('Pieces.', piece), true);
  assert.strictEqual(H.sameUnit('كرتونة', piece), false);
  assert.strictEqual(H.sameUnit('', piece), true, 'no unit printed: nothing to ask');
});

test('#103 a line of the draft keeps its place in the read, the unit as printed and what the supplier taught', () => {
  // (Called for one line alone, a line says nothing new: the form's state of before.)
  assert.deepStrictEqual(Object.keys(H.lineFrom(line({ unit: 'رزمة' }), opts).read), ['marks', 'why', 'info']);
  const f = H.fillFrom(draft({ lines: [
    line({ unit: 'كرتونة' }),
    null,
    line({ materialId: 'm1', unit: 'piece', qty: 360, price: 10, learned: true, converted: { qty: 10, unit: 'كرتونة', factor: 36, price: 360 } }),
    line({ materialId: 'm1', unit: 'piece', qty: 10, price: 360, sure: 'low', why: 'unit', askUnit: { unit: ' كرتونة ', materialUnit: 'piece' } }),
    line({ materialId: 'm1', unit: 'piece', qty: 10, price: 125, sure: 'low', why: 'unit', notConverted: { unit: 'كرتونة', factor: 36, materialUnit: 'piece' } }),
    line({ materialId: 'm1', unit: 'piece', qty: 5, price: 40 }),
    'junk',
    line({ unit: null, added: 'tax' }),
  ] }), opts);
  assert.deepStrictEqual(f.lines.map((l) => l.read.at), [0, 2, 3, 4, 5, 7], 'each line\'s own place, whatever was left out');
  const more = (l) => { const { marks, why, info, at, ...rest } = l.read; return rest; };
  assert.deepStrictEqual(more(f.lines[0]), { unit: 'كرتونة' }, 'no material: the line\'s own unit is the printed one');
  assert.deepStrictEqual(more(f.lines[1]), { unit: 'كرتونة', learned: true, conv: { qty: 10, price: 360, factor: 36 } });
  assert.deepStrictEqual([f.lines[1].qty, f.lines[1].price, f.lines[1].unit, f.lines[1].read.marks], ['360', '10', 'قطعة', { materialId: 'ok', text: 'ok', qty: 'ok', price: 'ok' }]);
  assert.deepStrictEqual(more(f.lines[2]), { unit: 'كرتونة', ask: true });
  assert.deepStrictEqual([f.lines[2].read.why, f.lines[2].read.marks.qty], ['unit', 'check']);
  assert.deepStrictEqual(more(f.lines[3]), { unit: 'كرتونة', manual: 36 });
  assert.deepStrictEqual(more(f.lines[4]), {}, 'a material\'s line with nothing said: the printed unit is not known');
  assert.deepStrictEqual(more(f.lines[5]), {});
  // A material the form doesn't have: «مش خامة», so nothing is said about its unit; a broken note is no note.
  const gone = H.lineFrom(line({ materialId: 'nope', unit: 'piece', learned: true, askUnit: { unit: 'كرتونة' } }), { ...opts, at: 0 });
  assert.deepStrictEqual(more(gone), {});
  for (const bad of [{ converted: { qty: 10, unit: 'كرتونة', factor: '36', price: 360 } }, { converted: 'yes' }, { converted: { qty: 10, unit: '', factor: 36, price: 360 } }, { askUnit: { unit: 7 } }, { notConverted: { unit: 'كرتونة' } }]) {
    const x = more(H.lineFrom(line({ materialId: 'm1', unit: 'piece', ...bad }), { ...opts, at: 0 }));
    assert.deepStrictEqual([x.conv, x.ask, x.manual], [undefined, undefined, undefined], JSON.stringify(bad));
  }
  // The server's own draft, with what it learned: read, converted, and filled.
  const aliases = { p1: { [learning.normalise('مج ابيض سادة')]: 'm1' } };
  const units = { p1: { m1: { [learning.unitKey('كرتونة')]: 36 } } };
  const raw = { supplier: { name: 'مصنع الأمل', phone: null, taxNo: null, matchedId: 'p1', sure: 'high' }, billNo: 'B-1', billNoSure: 'high', date: '2026-11-28', dateSure: 'high', lines: [
    { text: 'مج أبيض سادة', qty: '10', unit: 'كرتونة', unitPrice: '360', lineTotal: '3600', materialId: null, unitDiffers: false, handwritten: false, sure: 'high' },
    { text: 'مج أبيض سادة', qty: '10', unit: 'كرتونة', unitPrice: '125', lineTotal: '1250', materialId: 'm1', unitDiffers: true, handwritten: false, sure: 'high' },
    { text: 'مج تاني', qty: '2', unit: 'دستة', unitPrice: '240', lineTotal: '480', materialId: 'm1', unitDiffers: true, handwritten: false, sure: 'high' },
  ], discount: null, delivery: null, taxShown: null, total: '5330', paymentHint: null, paidNow: null, creditDays: null, etaUuid: null, isReturn: false, problems: [] };
  const d = reader.check(raw, { parties: [SUP], materials: [MUG, INK], bills: [], today: '2026-11-30', aliases, units });
  const g = H.fillFrom(d, opts);
  assert.deepStrictEqual(g.lines.map((l) => [l.materialId, l.qty, l.price, l.read.at, more(l)]), [
    ['m1', '360', '10', 0, { unit: 'كرتونة', learned: true, conv: { qty: 10, price: 360, factor: 36 } }],
    ['m1', '10', '125', 1, { unit: 'كرتونة', learned: true, manual: 36 }],
    ['m1', '2', '240', 2, { unit: 'دستة', ask: true }],
  ]);
});

test('#103 «افتكرها»: the line converted in the form, or said why not; 1 is the same unit', () => {
  const asked = (over = {}) => H.lineFrom(line({ materialId: 'm1', unit: 'piece', qty: 10, price: 360, sure: 'low', why: 'unit', askUnit: { unit: 'كرتونة', materialUnit: 'piece' }, ...over }), { ...opts, at: 4 });
  let l = asked();
  assert.deepStrictEqual(H.answerUnit(l, '٣٦'), { qty: '360', price: '10', factor: 36 });
  assert.deepStrictEqual([l.qty, l.price, l.priceAuto, l.read.why, l.read.marks.qty, l.read.ask, l.read.factor, plain(l.read.conv)], ['360', '10', false, '', 'ok', undefined, 36, { qty: 10, price: 360, factor: 36 }]);
  assert.strictEqual(H.lineDoubt(l), false, 'the amber mark goes with the answer');
  assert.deepStrictEqual(H.answerUnit(l, '36'), { error: 'gone' }, 'answered once');
  // Not a factor: nothing changes.
  for (const bad of ['', '0', 'abc', '1,5', '100001', '1.2345', '-3']) {
    l = asked();
    assert.deepStrictEqual(H.answerUnit(l, bad), { error: 'bad' }, bad);
    assert.deepStrictEqual([l.qty, l.price, l.read.ask, l.read.factor, l.read.why], ['10', '360', true, undefined, 'unit']);
  }
  // No price lands on the piastre: the line as it is, still asked, nothing remembered.
  l = asked({ price: 125 });
  assert.deepStrictEqual(H.answerUnit(l, '36'), { error: 'cant' });
  assert.deepStrictEqual([l.qty, l.price, l.read.ask, l.read.cant, l.read.factor, l.read.conv, l.read.why, l.read.marks.qty], ['10', '125', true, true, undefined, undefined, 'unit', 'check']);
  // …and another answer that does land takes that back.
  assert.deepStrictEqual(H.answerUnit(l, '5'), { qty: '50', price: '25', factor: 5 });
  assert.strictEqual(l.read.cant, undefined);
  // The same unit under another name: nothing to convert, and it is remembered as 1.
  l = asked({ qty: 5, price: 40 });
  assert.deepStrictEqual(H.answerUnit(l, '1'), { qty: '5', price: '40', factor: 1 });
  assert.deepStrictEqual([l.read.factor, plain(l.read.conv), l.read.why], [1, { qty: 5, price: 40, factor: 1 }, '']);
  // A line with no quantity read: nothing to convert yet. Another reason than the unit stays the line's reason.
  l = asked({ qty: null, why: 'number' });
  assert.deepStrictEqual(H.answerUnit(l, '36'), { error: 'nums' });
  l = asked({ why: 'sum' });
  assert.deepStrictEqual([H.answerUnit(l, '36').factor, l.read.why, l.read.marks.qty], [36, 'sum', 'check']);
  assert.deepStrictEqual(H.answerUnit({ text: 'by hand', qty: '1', price: '1' }, '36'), { error: 'gone' });
});

test('#103 a read line typed over or given another material: the question, the «=» line and the factor go; a converted line is as printed again', () => {
  const asked = () => H.lineFrom(line({ materialId: 'm1', unit: 'piece', qty: 10, price: 360, sure: 'low', why: 'unit', askUnit: { unit: 'كرتونة', materialUnit: 'piece' } }), { ...opts, at: 0 });
  // Typed over: the quantity or the price, never the item's words.
  let l = asked();
  assert.strictEqual(H.typedOver(l, 'text'), false);
  assert.strictEqual(l.read.ask, true);
  assert.strictEqual(H.typedOver(l, 'price'), true);
  assert.strictEqual(l.read.ask, undefined);
  assert.strictEqual(H.typedOver(l, 'price'), false, 'nothing left to go');
  l = asked();
  H.answerUnit(l, '36');
  assert.strictEqual(H.typedOver(l, 'qty'), true);
  assert.deepStrictEqual([l.read.conv, l.read.factor, l.qty], [undefined, undefined, '360'], 'the numbers are the person\'s now');
  assert.strictEqual(H.typedOver({ text: 'by hand' }, 'qty'), false);
  const manual = H.lineFrom(line({ materialId: 'm1', unit: 'piece', qty: 10, price: 125, sure: 'low', why: 'unit', notConverted: { unit: 'كرتونة', factor: 36 } }), { ...opts, at: 0 });
  assert.strictEqual(H.typedOver(manual, 'qty'), true);
  assert.strictEqual(manual.read.manual, undefined);

  // Another material: asked when the printed unit is not its own and the numbers are still the read's.
  const same = (printed, m) => m.unit === 'liter' && printed === 'لتر';
  l = H.lineFrom(line({ text: 'مج سيراميك', qty: 4, price: 240, unit: 'دستة' }), { ...opts, at: 0 });
  l.materialId = 'm1';
  assert.deepStrictEqual(H.materialSet(l, MUG, same), { back: null });
  assert.deepStrictEqual([l.read.ask, l.read.why, l.read.marks], [true, 'unit', { text: 'ok', qty: 'check', price: 'ok' }], 'the unit box is the material\'s now, not a box read');
  // …answered, then another material after all: as printed again, and asked anew; «مش خامة»: nothing asked.
  H.answerUnit(l, '12');
  assert.deepStrictEqual([l.qty, l.price], ['48', '20']);
  assert.deepStrictEqual(H.materialSet(l, INK, same), { back: { qty: '4', price: '240' } });
  assert.deepStrictEqual([l.qty, l.price, l.read.conv, l.read.factor, l.read.ask, l.read.why], ['4', '240', undefined, undefined, true, 'unit']);
  assert.deepStrictEqual(H.materialSet(l, null, same), { back: null });
  assert.deepStrictEqual([l.read.ask, l.read.why, l.read.marks.qty, H.lineDoubt(l)], [undefined, '', 'ok', false]);
  // The same unit under the material's own name: nothing to ask.
  l = H.lineFrom(line({ unit: 'لتر' }), { ...opts, at: 0 });
  H.materialSet(l, INK, same);
  assert.deepStrictEqual([l.read.ask, l.read.why], [undefined, '']);
  // A quantity already typed by hand is the person's: not asked about.
  l = H.lineFrom(line({ unit: 'دستة' }), { ...opts, at: 0 });
  H.dropMark({ read: {}, lines: [l] }, 'qty', 0);
  H.materialSet(l, MUG, same);
  assert.strictEqual(l.read.ask, undefined);
  // A line doubted for another reason keeps its reason; the question says the rest.
  l = H.lineFrom(line({ unit: 'دستة', sure: 'low', why: 'sum' }), { ...opts, at: 0 });
  H.materialSet(l, MUG, same);
  assert.deepStrictEqual([l.read.ask, l.read.why], [true, 'sum']);
  // A learned name's note goes with the material it named.
  l = H.lineFrom(line({ materialId: 'm1', unit: 'piece', learned: true, qty: 360, price: 10, converted: { qty: 10, unit: 'كرتونة', factor: 36, price: 360 } }), { ...opts, at: 0 });
  assert.deepStrictEqual(H.materialSet(l, null, same), { back: { qty: '10', price: '360' } });
  assert.deepStrictEqual([l.read.learned, l.read.conv, l.read.unit, l.read.at], [undefined, undefined, 'كرتونة', 0], 'its place in the read and its printed unit stay');
  assert.strictEqual(H.materialSet({ text: 'by hand' }, MUG, same), null);
});

test('#103 the save: each line says which line of the read it was, and the factor answered; a line typed by hand says nothing', () => {
  const fill = H.fillFrom(draft({ lines: [
    line({ text: 'شريط' }),
    line({ materialId: 'm1', unit: 'piece', qty: 10, price: 360, sure: 'low', why: 'unit', askUnit: { unit: 'كرتونة', materialUnit: 'piece' } }),
    line({ text: 'كراتين' }),
  ] }), opts);
  const blankLine = { materialId: '', text: '', qty: '1', unit: '', price: '' };
  const bill = H.applyFill({ partyId: 'p1', no: '', date: '2026-11-30', note: '', mode: 'credit', lines: [{ ...blankLine, text: 'بإيدي أول', price: '3' }] }, fill, { readId: 'a'.repeat(24) });
  assert.deepStrictEqual(bill.lines.map((l) => (l.read ? l.read.at : null)), [null, 0, 1, 2]);
  H.answerUnit(bill.lines[2], '36');
  // A read line removed, a blank line left in the middle, a line added by hand at the end.
  bill.lines.splice(1, 1);
  bill.lines.splice(1, 0, { ...blankLine });
  bill.lines.push({ ...blankLine, text: 'بإيدي آخر', price: '4' });
  const window2 = { POD_AMOUNT: require('../public/js/amount-text.js') };
  vm.runInNewContext(FIN, { window: window2, URLSearchParams, Intl, Date, Math, JSON, Number, String, Object, Array, Set, Map, Promise });
  const body = plain(window2.AdminFinance.helpers.checkBill(bill).body);
  assert.deepStrictEqual(body.lines.map((l) => Object.keys(l).filter((k) => /read|unitFactor|printedUnit/i.test(k))), [[], [], [], []], 'the form\'s own check says nothing of the read');
  H.withRead(bill, body);
  assert.deepStrictEqual(body.lines, [
    { text: 'بإيدي أول', qty: 1, unit: '', price: 3 },
    { materialId: 'm1', text: 'ورق تغليف', qty: 360, unit: 'قطعة', price: 10, readLine: 1, unitFactor: 36, printedUnit: 'كرتونة' },
    { text: 'كراتين', qty: 2, unit: '', price: 12.5, readLine: 2 },
    { text: 'بإيدي آخر', qty: 1, unit: '', price: 4 },
  ]);
  // The photo read again: the old read's lines go, the new ones carry the new read's places.
  const again = H.applyFill(bill, H.fillFrom(draft({ lines: [line({ text: 'جديد ١' }), line({ text: 'جديد ٢' })] }), opts), { readId: 'b'.repeat(24) });
  assert.deepStrictEqual(again.lines.map((l) => [l.text, l.read ? l.read.at : null]), [['بإيدي أول', null], ['بإيدي آخر', null], ['جديد ١', 0], ['جديد ٢', 1]]);
  const body2 = H.withRead(again, plain(window2.AdminFinance.helpers.checkBill(again).body));
  assert.deepStrictEqual(body2.lines.map((l) => l.readLine), [undefined, undefined, 0, 1]);
  // A factor without its material (the person took the material away) is nobody's; lines that don't line up: untouched.
  const lone = { lines: [{ text: 'x', qty: '1', price: '1', read: { at: 3, factor: 12, unit: 'دستة', marks: {} } }] };
  assert.deepStrictEqual(H.withRead(lone, { lines: [{ text: 'x', qty: 1, price: 1 }] }).lines, [{ text: 'x', qty: 1, price: 1, readLine: 3 }]);
  assert.deepStrictEqual(H.withRead(lone, { lines: [] }).lines, []);
  assert.deepStrictEqual(H.withRead({ lines: [{ text: 'by hand', qty: '1', price: '1' }] }, { lines: [{ text: 'by hand', qty: 1, price: 1 }] }).lines, [{ text: 'by hand', qty: 1, price: 1 }]);
  // The finance screen hands the save to the reader, guarded, right after the read's id.
  assert.match(FIN, /if \(d\.read && d\.read\.readId\) r\.body\.readId = d\.read\.readId;\n\s+\/\/[^\n]*\n\s+if \(reader\(\)\) reader\(\)\.saving\(d, r\.body\);/);
  assert.match(FIN, /if \(reader\(\)\) reader\(\)\.material\(i, S\.bill\);/);
  assert.match(FIN, /\$\{reader\(\) && k === 'supplier' \? reader\(\)\.namesHtml\(p\) : ''\}/, 'on a supplier\'s account only, for people who record bills');
});

test('#103 the pages\' order: one place earlier or later, never past an end', () => {
  const pages = ['a', 'b', 'c'];
  assert.deepStrictEqual(H.movePage(pages, 2, -1), { pages: ['a', 'c', 'b'], at: 1 });
  assert.deepStrictEqual(H.movePage(pages, 0, 1), { pages: ['b', 'a', 'c'], at: 1 });
  assert.deepStrictEqual(H.movePage(pages, 0, -1), { pages, at: 0 });
  assert.deepStrictEqual(H.movePage(pages, 2, 1), { pages, at: 2 });
  assert.deepStrictEqual(H.movePage(['a'], 0, 1), { pages: ['a'], at: 0 });
  assert.deepStrictEqual(pages, ['a', 'b', 'c'], 'the list it was given is left as it was');
});

test('#103 the words and the page: the question, the notes, the section; the learned names go through the finance screen\'s own calls', () => {
  const ar = (k) => WORDS[k][1];
  const en = (k) => WORDS[k][0];
  assert.strictEqual(ar('fin.br.learned'), 'اتعرفت من فواتير المورد ده قبل كده');
  assert.strictEqual(en('fin.br.learned'), 'Known from this supplier\'s earlier bills');
  assert.deepStrictEqual([ar('fin.br.remember'), en('fin.br.remember')], ['افتكرها', 'Remember it']);
  assert.strictEqual(ar('fin.br.conv'), '{n} {unit} = {qty} ({per} في {the})');
  assert.strictEqual(ar('fin.br.cant'), 'السعر {per} مش بيطلع بالقرش: ظبّط الكمية والسعر بإيدك');
  assert.match(ar('fin.br.manual'), /بس السعر \{per\} مش بيطلع بالقرش: ظبّط الكمية والسعر بإيدك$/);
  assert.deepStrictEqual([ar('fin.br.earlier'), ar('fin.br.later')], ['قدّم', 'أخّر']);
  assert.strictEqual(ar('fin.br.warn.two'), 'في الصورة دي فاتورتين: اتقرت الأولى بس. صوّر كل واحدة لوحدها.');
  assert.strictEqual(ar('fin.br.dup.uuid'), 'نفس الفاتورة الإلكترونية اتسجلت قبل كده');
  assert.deepStrictEqual([ar('fin.br.names.title'), ar('fin.br.names.drop')], ['أسماء الأصناف عند المورد ده', 'شيل']);
  assert.strictEqual(ar('fin.br.names.empty'), 'لسه مفيش. الأسماء بتتسجل لما تصحّح خامة في فاتورة مقرية من الصورة.');
  assert.strictEqual(ar('fin.br.names.unit'), '{unit} = {qty}، {name}');
  // The page: the question is its box's label, Enter in it never submits the bill, the section opens folded and is
  // read when opened, «شيل» asks in the page before the server is told.
  assert.match(SRC, /<label for="fin-br-f-\$\{i\}">\$\{esc\(askText\(d, l, m\)\)\}<\/label>/);
  assert.match(SRC, /if \(e\.key !== 'Enter' \|\| !e\.target\.matches \|\| !e\.target\.matches\('\[data-fin-br-factor\]'\)\) return;\n\s+e\.preventDefault\(\);/);
  assert.match(SRC, /root\.addEventListener\('toggle', [^\n]+, true\);/);
  assert.match(SRC, /const got = await F\.modal\(\{[\s\S]{0,700}danger: true,[\s\S]{0,200}await F\.forget\(id, body\)/);
  assert.match(SRC, /party\.kind === 'house' \|\| party\.gone\) return '';/);
  assert.match(SRC, /data-fin-br-say aria-live="polite"/);
  assert.match(SRC, /data-fin-br-moved aria-live="polite"/);
  // (The two routes for the learned names are the finance screen's, with its sign-in and its "signed out".)
  assert.match(FIN, /names: \(id\) => o\.api\(`\/api\/admin\/parties\/\$\{encodeURIComponent\(id\)\}\/bill-names`\),/);
  assert.match(FIN, /forget: \(id, body\) => send\(`\/api\/admin\/parties\/\$\{encodeURIComponent\(id\)\}\/bill-names\/forget`, 'POST', body\),/);
  for (const k of ['material', 'saving', 'namesHtml']) assert.strictEqual(typeof R[k], 'function', k);
  assert.strictEqual(R.namesHtml({ id: 'p1', kind: 'supplier' }), '', 'nothing before the finance screen gives it the form');
});
