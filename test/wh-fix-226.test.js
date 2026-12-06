'use strict';

// «المخزن» #226 (QA): a count started by mistake, or by the wrong person, stayed open for ever, holding its lines: a
// count in progress can now be cancelled while nothing of it waits for Management. Its lines still to count are
// dropped and free for other counts; what was already counted stays as it was; the month's or the week's count can be
// started again. A count with a difference waiting is Management's to decide, as before.
const test = require('node:test');
const assert = require('node:assert');
const stock = require('../src/stock');
const wh = require('../src/warehouse');
const whControl = require('../src/wh-control');
const skus = require('../src/sku');

const at = (day, h = 10) => `${day}T${String(h).padStart(2, '0')}:00:00.000Z`;
const TEE = { id: 'tee', name: { en: 'Tee', ar: 'تيشيرت' }, colors: [{ id: 'white', name: { en: 'White', ar: 'أبيض' } }], sizes: [{ id: 'M', label: { en: 'M', ar: 'M' } }, { id: 'L', label: { en: 'L', ar: 'L' } }] };
const productOf = (id) => (id === 'tee' ? TEE : null);
const W_M = stock.variantKey('white', 'M');
const W_L = stock.variantKey('white', 'L');
let n = 0;
const newId = () => `x${++n}`;
function shop() {
  const db = { orders: [], books: { startDate: '2026-12-01' }, accountSettings: {}, materials: [
    { id: 'm-tee', name: 'Tee blank', unit: 'piece', lowAt: null, suppliers: [{ partyId: 's1', price: 95 }], kind: 'blank', mode: 'stock', productId: 'tee' },
  ] };
  skus.ensure(db, [TEE]);
  const [tee] = db.materials;
  tee.variants = wh.savedVariants(db, TEE, []);
  wh.applyOpening(db, wh.linesOf(db, tee, TEE).map((l) => ({ materialId: tee.id, variantId: l.id, counted: 10 })), { date: '2026-12-01', at: at('2026-12-01', 8), newId, productOf });
  return db;
}
const D = '2026-12-03';
const ctx = (h = 12) => ({ date: D, at: at(D, h), by: 'mahmoud', newId });
const LINES = [{ materialId: 'm-tee', variantId: W_M }, { materialId: 'm-tee', variantId: W_L }];

test('a count in progress is cancelled: its lines still to count are dropped and free; what was counted stays', () => {
  const db = shop();
  const cnt = whControl.startCount(db, { kind: 'free', lines: LINES, ...ctx(), productOf }).note;
  whControl.saveCount(db, cnt, { lines: [{ materialId: 'm-tee', variantId: W_L, counted: 10 }], needsOk: true, ...ctx(13) });
  assert.strictEqual(whControl.startCount(db, { kind: 'free', lines: [LINES[0]], ...ctx(13), productOf }).error, 'whCountBusy');
  const r = whControl.cancelCount(db, cnt, { ...ctx(14), by: 'mahmoud' });
  assert.ok(r.note, JSON.stringify(r));
  assert.deepStrictEqual([cnt.status, cnt.cancelled.by, cnt.lines.map((l) => l.status)], ['cancelled', 'mahmoud', ['cancelled', 'ok']]);
  assert.strictEqual(stock.stockOf(db, 'm-tee', { variantId: W_M, placeId: 'main' }).qty, 10, 'nothing moves');
  // (Free for another count; the cancelled one takes nothing more.)
  assert.ok(whControl.startCount(db, { kind: 'free', lines: [LINES[0]], ...ctx(15), productOf }).note);
  assert.strictEqual(whControl.saveCount(db, cnt, { lines: [{ materialId: 'm-tee', variantId: W_M, counted: 9 }], ...ctx(15) }).error, 'whCountCancelled');
  assert.strictEqual(whControl.cancelCount(db, cnt, ctx(16)).error, 'whCountCancelled');
  assert.strictEqual(whControl.countView(cnt).lines[0].status, 'cancelled');
});

test('not while a difference waits for Management, nor once done', () => {
  const db = shop();
  const cnt = whControl.startCount(db, { kind: 'free', lines: LINES, ...ctx(), productOf }).note;
  whControl.saveCount(db, cnt, { lines: [{ materialId: 'm-tee', variantId: W_M, counted: 9 }], needsOk: true, ...ctx(13) });
  assert.strictEqual(cnt.status, 'open', 'a line still to count');
  assert.strictEqual(whControl.cancelCount(db, cnt, ctx(14)).error, 'whCountWaits');
  whControl.saveCount(db, cnt, { lines: [{ materialId: 'm-tee', variantId: W_L, counted: 10 }], needsOk: true, ...ctx(14) });
  whControl.decideCount(db, cnt, { all: 'reject' }, { ...ctx(15), by: 'ezzat' });
  assert.strictEqual(cnt.status, 'done');
  assert.strictEqual(whControl.cancelCount(db, cnt, ctx(16)).error, 'whCountClosed');
});

test('the month\'s or the week\'s count cancelled can be started again', () => {
  const db = shop();
  for (const kind of ['month', 'spot']) {
    const first = whControl.startCount(db, { kind, ...ctx(), productOf }).note;
    assert.ok(whControl.cancelCount(db, first, ctx(13)).note);
    if (kind === 'month') assert.deepStrictEqual([whControl.monthCount(db, D).noteId, whControl.monthCount(db, D).done], [null, false]);
    const again = whControl.startCount(db, { kind, ...ctx(14), productOf }).note;
    assert.ok(again && again.id !== first.id && again.status === 'open', kind);
    assert.ok(whControl.cancelCount(db, again, ctx(15)).note);
  }
});
