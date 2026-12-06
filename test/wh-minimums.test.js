'use strict';

// «المخزن», phase 2, stage 4 (W-86; W-90 points 6–8; pictures pl-3b, pl-5a): src/wh-minimums.js. Each place's minimum,
// the company-wide level (the places' minimums added up unless typed by hand), the item form that never undoes the
// minimums sheet, and the refill suggestions with the pictures' own numbers. One place: today's warning level.
const test = require('node:test');
const assert = require('node:assert');
const mins = require('../src/wh-minimums');
const stock = require('../src/stock');
const places = require('../src/wh-places');
const wh = require('../src/warehouse');

const N = 'p-nasr';
const TWO = ['main', N];

test('one place (today): its minimum is the warning level, whatever minimums were saved', () => {
  assert.strictEqual(mins.levelOf({ lowAt: 10 }, ['main']), 10);
  assert.strictEqual(mins.minOf({ lowAt: 10 }, 'main', ['main']), 10);
  assert.deepStrictEqual(mins.minsOf({ lowAt: 10 }, ['main']), { main: 10 });
  // (A second place archived: the one left holds the level, its own minimum.)
  assert.strictEqual(mins.minOf({ lowAt: 15, minAt: { main: 10, [N]: 5 } }, 'main', ['main']), 10);
  assert.strictEqual(mins.levelAt({ lowAt: 10 }, ['main'], ['main']), 10);
  assert.strictEqual(mins.levelOf({ lowAt: null }, ['main']), null);
});

test('several places: each its own minimum, the company-wide level their sum unless typed by hand (W-90 point 6)', () => {
  // No minimum ever set per place: today's level is Main's, the other place has none.
  assert.deepStrictEqual(mins.minsOf({ lowAt: 10 }, TWO), { main: 10 });
  assert.strictEqual(mins.levelOf({ lowAt: 10 }, TWO), 10);
  const src = { lowAt: 15, minAt: { main: 10, [N]: 5 } };
  assert.deepStrictEqual(mins.minsOf(src, TWO), { main: 10, [N]: 5 });
  assert.strictEqual(mins.levelOf(src, TWO), 15);
  assert.strictEqual(mins.levelAt(src, [N], TWO), 5, 'Nasr City shown: its own');
  assert.strictEqual(mins.levelAt(src, TWO, TWO), 15, 'all places: the company-wide level');
  // Empty at a place = no minimum there.
  assert.deepStrictEqual(mins.minsOf({ lowAt: 10, minAt: { main: 10 } }, TWO), { main: 10 });
  // Typed by hand: the hand level, the places' own minimums unchanged.
  const hand = { lowAt: 30, minAt: { main: 10, [N]: 5 }, lowHand: true };
  assert.strictEqual(mins.levelOf(hand, TWO), 30);
  assert.strictEqual(mins.minOf(hand, N, TWO), 5);
  // An archived place's minimum drops out of the sum (and is kept, for a place brought back).
  assert.strictEqual(mins.levelOf({ lowAt: 15, minAt: { main: 10, [N]: 5, 'p-old': 7 } }, TWO), 15);
});

test('the item form never undoes the minimums sheet (stage 4)', () => {
  const auto = { lowAt: 15, minAt: { main: 10, [N]: 5 } };
  assert.deepStrictEqual(mins.fromForm({ lowAt: 4 }, 6, TWO), { lowAt: 6 }, 'no minimums per place: as before');
  assert.deepStrictEqual(mins.fromForm(auto, 99, TWO), { lowAt: 15, minAt: auto.minAt }, 'several places, automatic: the sum stands');
  assert.deepStrictEqual(mins.fromForm({ ...auto, lowHand: true, lowAt: 30 }, 40, TWO), { lowAt: 40, minAt: auto.minAt, lowHand: true }, 'typed by hand: the new hand level');
  assert.deepStrictEqual(mins.fromForm(auto, 12, ['main']), { lowAt: 12, minAt: { main: 12, [N]: 5 } }, 'one place left: the form is its minimum');
  assert.deepStrictEqual(mins.fromForm({ lowAt: 10, minAt: { main: 10 } }, null, ['main']), { lowAt: null }, 'cleared');
});

test('the minimums sheet: places and lines checked, automatic or by hand, archived places kept (picture pl-3b)', () => {
  const lineIds = ['white|L', 'black|L'];
  assert.strictEqual(mins.cleanSheet({}, { lineIds, live: TWO }).error, 'whMinLines');
  assert.strictEqual(mins.cleanSheet({ lines: [{ variantId: 'red|S', minAt: {} }] }, { lineIds, live: TWO }).error, 'whVariant');
  assert.strictEqual(mins.cleanSheet({ lines: [{ variantId: 'white|L', minAt: { 'p-gone': 3 } }] }, { lineIds, live: TWO }).error, 'whPlaceUnknown');
  assert.strictEqual(mins.cleanSheet({ lines: [{ variantId: 'white|L', minAt: { main: -1 } }] }, { lineIds, live: TWO }).error, 'badQty');
  const r = mins.cleanSheet({ lines: [{ variantId: 'white|L', minAt: { main: 10, [N]: '' } }, { variantId: 'black|L', minAt: { main: 10, [N]: 5 }, level: 25 }] }, { lineIds, live: TWO });
  assert.deepStrictEqual(r.lines.get('white|L'), { minAt: { main: 10 }, lowHand: false, lowAt: 10 });
  assert.deepStrictEqual(r.lines.get('black|L'), { minAt: { main: 10, [N]: 5 }, lowHand: true, lowAt: 25 });
  const m = { id: 'tee', productId: 'classic', variants: [{ id: 'white|L', mode: 'stock', minAt: { 'p-old': 4 } }, { id: 'black|L', lowAt: 7 }, { id: 'black|M', lowAt: 3 }] };
  const out = mins.applySheet(m, r.lines, TWO);
  assert.deepStrictEqual(out.variants, [
    { id: 'white|L', mode: 'stock', lowAt: 10, minAt: { 'p-old': 4, main: 10 } },
    { id: 'black|L', lowAt: 25, minAt: { main: 10, [N]: 5 }, lowHand: true },
    { id: 'black|M', lowAt: 3 },
  ]);
  // A one-line item (a roll of film): on itself; «back to automatic» drops the hand mark.
  const film = mins.applySheet({ id: 'film', lowAt: 9, lowHand: true, minAt: { main: 4 } }, mins.cleanSheet({ lines: [{ variantId: '', minAt: { main: 4 } }] }, { lineIds: [''], live: TWO }).lines, TWO);
  assert.deepStrictEqual(film, { id: 'film', lowAt: 4, minAt: { main: 4 } });
});

/** A line as wh.itemRow draws it with every place (only what refills reads). */
const ln = (id, main, nasr, mode = 'stock') => ({ id, mode, perPlace: { main: { ...main }, [N]: { ...nasr } } });
const at = (shelf, reserved, min) => ({ shelf, reserved, wasteHeld: 0, available: shelf - reserved, min });

test('refill suggestions with picture pl-5a\'s numbers: spare first, one transfer per route, the rest to buy', () => {
  const rows = [
    { id: 'tee', lines: [
      ln('white|L', at(2, 8, 10), at(20, 0, 5)),
      ln('black|L', at(4, 0, 10), at(9, 0, 5)),
      ln('black|M', at(40, 5, 10), at(3, 0, 15)),
      ln('white|S', at(12, 0, 10), at(6, 0, 5)),
    ] },
    { id: 'film', lines: [ln('', at(3, 0, 4), at(0, 0, null))] },
    { id: 'gone', archived: true, lines: [ln('', at(0, 0, 4), at(9, 0, null))] },
  ];
  const r = mins.refills({}, rows, { live: TWO, production: 'main', inc: new Map() });
  // To Main (the production place) first: 15 + 4 = 19 from Nasr City; then 12 from Main to Nasr City.
  assert.deepStrictEqual(r.routes.map((x) => [x.from, x.to, x.pieces, x.lines.map((l) => `${l.materialId} ${l.variantId} ${l.qty}`)]), [
    [N, 'main', 19, ['tee white|L 15', 'tee black|L 4']],
    ['main', N, 12, ['tee black|M 12']],
  ]);
  const wl = r.routes[0].lines[0];
  assert.deepStrictEqual([wl.need, wl.toAvailable, wl.toMin, wl.fromAvailable, wl.fromMin, wl.spare], [16, -6, 10, 20, 5, 15]);
  assert.deepStrictEqual(r.routes[1].lines[0].fromShelf, 40);
  assert.deepStrictEqual(r.routes[1].lines[0].fromReserved, 5);
  // What no place could cover: white L 1, black L 2 (after the transfers), the film roll 1.
  assert.deepStrictEqual(r.short.map((x) => `${x.materialId} ${x.variantId} ${x.placeId} ${x.qty}`), ['tee white|L main 1', 'tee black|L main 2', 'film  main 1']);
  assert.deepStrictEqual(r.byLine.get('tee|white|L'), { transfers: [{ from: N, to: 'main', qty: 15 }], left: [{ placeId: 'main', qty: 1 }] });
  assert.strictEqual(r.byLine.has('tee|white|S'), false, 'at or over its minimum everywhere: nothing');
});

test('refills: what is on the way to a place counts there; one place gets nothing', () => {
  const rows = [{ id: 'tee', lines: [ln('black|M', at(40, 5, 10), at(3, 0, 15))] }];
  const inc = new Map([[`${N}\u0000tee\u0000black|M`, 12]]);
  assert.deepStrictEqual(mins.refills({}, rows, { live: TWO, production: 'main', inc }).routes, [], '12 already coming');
  const less = new Map([[`${N}\u0000tee\u0000black|M`, 6]]);
  assert.strictEqual(mins.refills({}, rows, { live: TWO, production: 'main', inc: less }).routes[0].lines[0].qty, 6);
  assert.deepStrictEqual(mins.refills({}, rows, { live: ['main'], production: 'main', inc: new Map() }), { routes: [], short: [], byLine: new Map() });
});

test('incoming: pieces sent between our places and not counted yet, by the place they go to', () => {
  const db = { materials: [{ id: 'mug', name: 'Mug', unit: 'piece' }], stockMoves: [],
    stockNotes: [{ id: 't1', type: 'transfer', status: 'sent', from: 'main', to: N }, { id: 't2', type: 'transfer', status: 'waiting', from: 'main', to: N }],
    stockLots: [{ id: 'a', materialId: 'mug', qty: 4, left: 4, unitCost: 1, placeId: 't-t1' }, { id: 'b', materialId: 'mug', qty: 2, left: 2, unitCost: 1, placeId: 't-t2' }, { id: 'c', materialId: 'mug', qty: 9, left: 9, unitCost: 1 }] };
  const inc = mins.incoming(db);
  assert.strictEqual(mins.comingTo(inc, N, 'mug', ''), 4, 'a gap waiting for Management is not coming');
  assert.strictEqual(mins.comingTo(inc, 'main', 'mug', ''), 0);
});

test('an item row: each place\'s minimum and shelf; a line over several places is low when one place is under its own', () => {
  const db = { materials: [], stockMoves: [], stockNotes: [], staff: [], stockLots: [
    { id: 'a', materialId: 'film', qty: 3, left: 3, unitCost: 1 },
    { id: 'b', materialId: 'film', qty: 9, left: 9, unitCost: 1, placeId: N },
  ] };
  const m = { id: 'film', name: 'Film', unit: 'roll', kind: 'supply', lowAt: 4 };
  db.materials.push(m);
  // One place: as before.
  let row = wh.itemRow(db, m, null);
  assert.deepStrictEqual([row.lines[0].low, row.lines[0].minAt, row.lines[0].perPlace], [true, undefined, undefined]);
  places.add(db, { name: { ar: 'مدينة نصر', en: 'Nasr City' } }, { id: 'nasr', at: '2026-12-03T10:00:00Z' });
  Object.assign(m, { minAt: { main: 4, [N]: 2 }, lowAt: 6 });
  const perPlace = { main: { reserved: {}, waste: {} }, [N]: { reserved: {}, waste: {} } };
  row = wh.itemRow(db, m, null, { at: TWO, perPlace });
  const l = row.lines[0];
  assert.deepStrictEqual(l.minAt, { main: 4, [N]: 2 });
  assert.strictEqual(l.lowAt, 6);
  assert.deepStrictEqual(l.perPlace.main, { shelf: 3, reserved: 0, wasteHeld: 0, available: 3, min: 4, low: true });
  assert.strictEqual(l.perPlace[N].low, false);
  assert.strictEqual(l.low, true, 'Main is under its own minimum, though all places have 12 of 6');
  // Nasr City shown: its own minimum.
  row = wh.itemRow(db, m, null, { at: [N] });
  assert.deepStrictEqual([row.lines[0].low, row.lines[0].minShown], [false, 2]);
  // All places, without each place's numbers (the «to buy» list): against the company-wide level.
  row = wh.itemRow(db, m, null, { at: TWO });
  assert.deepStrictEqual([row.lines[0].low, row.lines[0].minShown], [false, 6]);
  // The low-stock count of the dashboard: all our places together.
  assert.deepStrictEqual(stock.lowStock(db).map((x) => x.stock), []);
  m.lowAt = 12;
  assert.deepStrictEqual(stock.lowStock(db).map((x) => x.stock), [12]);
});
