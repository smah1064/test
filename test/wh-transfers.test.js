'use strict';

// «المخزن», phase 2, stage 2: transfers between our places (src/wh-transfers.js; W-85, W-90 points 8 and 9). Sent from
// one place to another (only what it holds; reserved pieces asked first; never the pieces waste waiting holds), on the
// way at the transfer's own place `t-…`, counted at the other place (good / damaged / missing, adding up to what was
// sent), the gap left on the way for Management and decided as our waste; cancelled before it is counted.
const test = require('node:test');
const assert = require('node:assert');
const stock = require('../src/stock');
const places = require('../src/wh-places');
const trans = require('../src/wh-transfers');
const whHouse = require('../src/wh-house');

const AT = '2026-12-17T10:00:00.000Z';
const DATE = '2026-12-17';
let seq = 0;
const newId = () => `id${++seq}`;
function fresh() {
  const db = {
    materials: [{ id: 'carton', name: 'Small carton', unit: 'piece', kind: 'packaging' }, { id: 'film', name: 'DTF film', unit: 'meter', kind: 'supply' }],
    stockNotes: [{ id: 'cnt', no: 'CNT-0001', type: 'count', opening: true, status: 'done', lines: [{ materialId: 'carton', variantId: '' }, { materialId: 'film', variantId: '' }] }],
    stockLots: [
      { id: 'l1', materialId: 'carton', qty: 30, left: 30, unitCost: 4, date: '2026-12-01', createdAt: AT },
      { id: 'l2', materialId: 'carton', qty: 10, left: 10, unitCost: 5, date: '2026-12-02', createdAt: AT },
      { id: 'l3', materialId: 'film', qty: 3, left: 3, unitCost: 300, date: '2026-12-01', createdAt: AT },
    ],
    stockMoves: [],
    staff: [],
  };
  places.add(db, { name: { ar: 'مخزن مدينة نصر', en: 'Nasr City store' } }, { id: 'nasr', at: AT });
  return db;
}
const at = (db, id, placeId) => stock.stockOf(db, id, { placeId }).qty;
const valueAll = (db) => Math.round(db.materials.reduce((s, m) => s + stock.stockOf(db, m.id).value, 0) * 100) / 100;
const send = (db, body, opts) => {
  const r = trans.cleanSend(db, body, opts);
  assert.ok(!r.error, JSON.stringify(r));
  return trans.applySend(db, { ...r, date: DATE, at: AT, by: 'MAHMOUD', newId });
};

test('a transfer sent: the pieces leave the sending place and wait on the way (t-…), still ours at their cost', () => {
  const db = fresh();
  const before = valueAll(db);
  const n = send(db, { from: 'main', to: 'p-nasr', lines: [{ materialId: 'carton', variantId: '', qty: 35 }, { materialId: 'film', variantId: '', qty: 1.5 }], note: 'للفرع' });
  assert.deepStrictEqual([n.no, n.type, n.status, n.from, n.to, n.pieces, n.note], ['TR-0001', 'transfer', 'sent', 'main', 'p-nasr', 36.5, 'للفرع']);
  // First in, first out: 30 × 4 + 5 × 5 = 145; film 1.5 × 300 = 450.
  assert.deepStrictEqual(n.lines.map((l) => [l.materialId, l.qty, l.value]), [['carton', 35, 145], ['film', 1.5, 450]]);
  assert.strictEqual(n.value, 595);
  assert.deepStrictEqual([at(db, 'carton', 'main'), at(db, 'carton', 'p-nasr'), at(db, 'carton', trans.transitOf(n.id))], [5, 0, 35]);
  assert.strictEqual(valueAll(db), before, 'nothing lost: the value is the same (1300 unchanged)');
  assert.ok(db.stockMoves.every((m) => m.kind === 'transfer' && !m.cost), 'a transfer is never a cost (never in the books)');
  assert.deepStrictEqual(trans.onTheWay(db).map((x) => x.no), ['TR-0001']);
  assert.deepStrictEqual(places.onTheWayWith(db, 'p-nasr').map((x) => x.no), ['TR-0001']);
  assert.deepStrictEqual(trans.leftOnTheWay(db, n).map((l) => l.left), [35, 1.5]);
});

test('sending: two different places of ours, something to send, only what the place holds', () => {
  const db = fresh();
  const c = (body) => trans.cleanSend(db, body);
  const line = [{ materialId: 'carton', variantId: '', qty: 5 }];
  assert.strictEqual(c({ from: 'main', to: 'main', lines: line }).error, 'whTrSamePlace');
  assert.deepStrictEqual(c({ from: 'main', to: 'p-zzz', lines: line }), { error: 'whPlaceUnknown', status: 404 });
  assert.strictEqual(c({ from: 'main', to: 'p-nasr', lines: [] }).error, 'whTrEmpty');
  assert.strictEqual(c({ from: 'main', to: 'p-nasr', lines: [{ materialId: 'carton', variantId: '', qty: 2.5 }] }).error, 'whWhole', 'pieces are whole');
  assert.deepStrictEqual(c({ from: 'p-nasr', to: 'main', lines: line }), { error: 'whTrNotThere', params: { name: 'Small carton', place: { en: 'Nasr City store', ar: 'مخزن مدينة نصر' }, have: 0 } });
  assert.strictEqual(c({ from: 'main', to: 'p-nasr', lines: [{ materialId: 'carton', variantId: '', qty: 41 }] }).error, 'whTrNotThere');
  // Waste waiting for Management holds its pieces (#222).
  db.stockNotes.push({ id: 'w1', no: 'WST-0001', type: 'waste', status: 'waiting', lines: [{ materialId: 'carton', variantId: '', qty: 38 }] });
  assert.deepStrictEqual(c({ from: 'main', to: 'p-nasr', lines: line }), { error: 'whWasteHeld', params: { name: 'Small carton', free: 2, held: 38, nos: 'WST-0001' } });
});

test('pieces reserved for paid orders at the sending place: asked first, sent when the sender says yes (W-90 point 8)', () => {
  const db = fresh();
  const reserved = new Map([[whHouse.keyOf('carton', ''), 30]]);
  const body = { from: 'main', to: 'p-nasr', lines: [{ materialId: 'carton', variantId: '', qty: 15 }] };
  const r = trans.cleanSend(db, body, { reserved });
  assert.deepStrictEqual(r, { error: 'whTrReserved', status: 409, params: { name: 'Small carton', n: 5 }, extra: { reserved: [{ materialId: 'carton', variantId: '', name: 'Small carton', qty: 15, free: 10, reserved: 5 }] } });
  const ok = trans.cleanSend(db, { ...body, reservedOk: true }, { reserved });
  assert.deepStrictEqual(ok.reservedSent, [{ materialId: 'carton', variantId: '', qty: 5 }]);
  const n = trans.applySend(db, { ...ok, date: DATE, at: AT, newId });
  assert.deepStrictEqual(n.reservedSent, [{ materialId: 'carton', variantId: '', qty: 5 }], 'kept on the note');
  // What is free is sent without asking; and with nothing reserved at the sending place (stage 3: the route passes that
  // place's reservations, whOut.reservedAt), nothing is asked.
  assert.ok(!trans.cleanSend(db, { ...body, lines: [{ materialId: 'carton', variantId: '', qty: 10 }] }, { reserved: new Map([[whHouse.keyOf('carton', ''), 15]]) }).error);
  assert.ok(!trans.cleanSend(db, { ...body, lines: [{ materialId: 'carton', variantId: '', qty: 20 }] }, { reserved: new Map() }).error);
});

test('received with nothing missing: onto the receiving place\'s shelf; the transfer is done', () => {
  const db = fresh();
  const n = send(db, { from: 'main', to: 'p-nasr', lines: [{ materialId: 'carton', variantId: '', qty: 12 }] });
  const r = trans.cleanReceive(db, n, { lines: [{ materialId: 'carton', variantId: '', good: 12 }] });
  assert.deepStrictEqual(r.lines, [{ materialId: 'carton', variantId: '', sent: 12, good: 12, damaged: 0, missing: 0 }]);
  trans.applyReceive(db, n, { ...r, date: DATE, at: AT, by: 'KARIM', newId });
  assert.deepStrictEqual([n.status, at(db, 'carton', 'p-nasr'), at(db, 'carton', 'main'), at(db, 'carton', trans.transitOf(n.id))], ['received', 12, 28, 0]);
  assert.strictEqual(n.received.by, 'KARIM');
  assert.deepStrictEqual(trans.onTheWay(db), []);
  assert.deepStrictEqual(trans.cleanReceive(db, n, { lines: r.lines }), { error: 'whTrReceived', status: 409, params: { no: 'TR-0001' } });
  assert.deepStrictEqual(trans.cancel(db, n, { date: DATE, at: AT, newId }), { error: 'whTrReceived', params: { no: 'TR-0001' } });
});

test('a gap: damaged and missing stay on the way for Management, decided as our waste (5400) at the pieces\' cost', () => {
  const db = fresh();
  const before = valueAll(db);
  const n = send(db, { from: 'main', to: 'p-nasr', lines: [{ materialId: 'carton', variantId: '', qty: 10 }, { materialId: 'film', variantId: '', qty: 2 }] });
  const c = (lines) => trans.cleanReceive(db, n, { lines });
  assert.strictEqual(c([{ materialId: 'carton', variantId: '', good: 10 }]).error, 'whTrCountAll', 'every line');
  assert.deepStrictEqual(c([{ materialId: 'carton', variantId: '', good: 8, damaged: 1, missing: 3 }, { materialId: 'film', variantId: '', good: 2 }]), { error: 'whTrCountSum', params: { name: 'Small carton', sent: 10 } });
  assert.strictEqual(c([{ materialId: 'carton', variantId: '', good: 11 }, { materialId: 'film', variantId: '', good: 2 }]).error, 'whTrCountSum', 'more than sent');
  // Missing worked out: 10 − 8 − 1 = 1.
  const r = c([{ materialId: 'carton', variantId: '', good: 8, damaged: 1 }, { materialId: 'film', variantId: '', good: 1.5, damaged: 0.5, missing: 0 }]);
  assert.deepStrictEqual(r.lines.map((l) => [l.good, l.damaged, l.missing]), [[8, 1, 1], [1.5, 0.5, 0]]);
  trans.applyReceive(db, n, { ...r, date: DATE, at: AT, by: 'KARIM', newId });
  assert.strictEqual(n.status, 'waiting');
  // The gap's worth now: the transit's lots first in first out (all at 4; film at 300).
  assert.deepStrictEqual(n.gap, { lines: [{ materialId: 'carton', variantId: '', damaged: 1, missing: 1, cost: 8 }, { materialId: 'film', variantId: '', damaged: 0.5, missing: 0, cost: 150 }], pieces: 2.5, cost: 158 });
  assert.deepStrictEqual([at(db, 'carton', 'p-nasr'), at(db, 'carton', trans.transitOf(n.id))], [8, 2]);
  assert.strictEqual(valueAll(db), before, 'still ours until decided (1300)');
  assert.deepStrictEqual(trans.waitingGaps(db).map((x) => x.no), ['TR-0001']);
  assert.strictEqual(places.archive(db, 'p-nasr', { at: AT }).error, 'whPlaceHolds');
  // Management decides: our waste.
  trans.decide(db, n, { date: DATE, at: AT, by: 'owner', newId });
  assert.deepStrictEqual([n.status, n.decision.wastedCost, n.decision.lines.map((l) => [l.wasted, l.wastedCost])], ['received', 158, [[2, 8], [0.5, 150]]]);
  const waste = db.stockMoves.filter((m) => m.kind === 'waste');
  assert.deepStrictEqual(waste.map((m) => [m.materialId, m.qty, m.cost, m.note, m.noteId]), [['carton', 2, 8, 'TR-0001', n.id], ['film', 0.5, 150, 'TR-0001', n.id]]);
  assert.strictEqual(valueAll(db), Math.round((before - 158) * 100) / 100);
  assert.deepStrictEqual(trans.leftOnTheWay(db, n).map((l) => l.left), [0, 0]);
  assert.strictEqual(trans.decide(db, n, { date: DATE, at: AT, newId }).error, 'whGapDecided');
});

test('cancelled before it is counted: its pieces back at the sending place; never counted afterwards', () => {
  const db = fresh();
  const n = send(db, { from: 'main', to: 'p-nasr', lines: [{ materialId: 'carton', variantId: '', qty: 7 }] });
  trans.cancel(db, n, { date: DATE, at: AT, by: 'MAHMOUD', newId });
  assert.deepStrictEqual([n.status, n.cancelled.by, at(db, 'carton', 'main'), at(db, 'carton', trans.transitOf(n.id))], ['cancelled', 'MAHMOUD', 40, 0]);
  assert.strictEqual(trans.cancel(db, n, { date: DATE, at: AT, newId }).error, 'whTrCancelled');
  assert.deepStrictEqual(trans.cleanReceive(db, n, { lines: [] }), { error: 'whTrCancelled', status: 409 });
  assert.deepStrictEqual(trans.onTheWay(db), []);
});
