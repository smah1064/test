'use strict';

// Materials and stock (the finance panel, part 3; owner's decisions of 29 Nov 2026): first in, first out; nothing
// stops printing (with no stock, the highest listed price, put right by the next bill); recipes; counts; low stock.
const test = require('node:test');
const assert = require('node:assert');
const stock = require('../src/stock');

let n = 0;
const id = () => `x${++n}`;
const at = (k) => `2026-11-29T10:${String(k).padStart(2, '0')}:00Z`;
const fresh = () => ({
  parties: [{ id: 's1', kind: 'supplier', name: 'Mugs Co' }, { id: 's2', kind: 'supplier', name: 'Other Mugs' }],
  materials: [{ id: 'mug', name: 'Blank mug', unit: 'piece', lowAt: 50, suppliers: [{ partyId: 's1', price: 35 }, { partyId: 's2', price: 36 }] }],
});

test('a material: its unit, its suppliers with their listed prices; what is refused', () => {
  const ok = stock.cleanMaterial({ name: ' Blank mug ', unit: 'piece', lowAt: '٥٠', suppliers: [{ partyId: 's1', price: '35' }, { partyId: 's2', price: 36 }] }, { parties: fresh().parties });
  assert.deepStrictEqual(ok.material, { name: 'Blank mug', unit: 'piece', lowAt: 50, suppliers: [{ partyId: 's1', price: 35 }, { partyId: 's2', price: 36 }] });
  assert.strictEqual(stock.cleanMaterial({ name: '', unit: 'piece' }).error, 'materialName');
  assert.strictEqual(stock.cleanMaterial({ name: 'x', unit: 'bucket' }).error, 'materialUnit');
  assert.strictEqual(stock.cleanMaterial({ name: 'x', unit: 'piece', suppliers: [{ partyId: 'nobody', price: 1 }] }, { parties: fresh().parties }).error, 'materialSuppliers');
  assert.strictEqual(stock.cleanMaterial({ name: 'x', unit: 'piece', suppliers: [{ partyId: 's1', price: 1 }, { partyId: 's1', price: 2 }] }, { parties: fresh().parties }).error, 'materialSuppliers');
  assert.strictEqual(stock.qtyOf('0.25'), 0.25);
  assert.strictEqual(stock.qtyOf('0.0001'), undefined);
});

test('first in, first out: 200 at 35 then 100 at 32; the first 200 used cost 35 each, the next 100 cost 32', () => {
  const db = fresh();
  stock.addLot(db, { materialId: 'mug', qty: 200, unitCost: 35, date: '2026-11-01', source: 'bill', at: at(1), id: id() });
  stock.addLot(db, { materialId: 'mug', qty: 100, unitCost: 32, date: '2026-11-10', source: 'bill', at: at(2), id: id() });
  assert.deepStrictEqual(stock.stockOf(db, 'mug'), { qty: 300, value: 10200 });
  const a = stock.consume(db, { materialId: 'mug', qty: 150, kind: 'use', date: '2026-11-15', at: at(3), id: id() });
  assert.strictEqual(a.cost, 150 * 35);
  const b = stock.consume(db, { materialId: 'mug', qty: 100, kind: 'use', date: '2026-11-16', at: at(4), id: id() });
  assert.strictEqual(b.cost, 50 * 35 + 50 * 32, 'the rest of the first lot, then the second');
  assert.deepStrictEqual(stock.stockOf(db, 'mug'), { qty: 50, value: 1600 });
  assert.strictEqual(stock.recipeCost({ ...db, recipes: { mugProduct: [{ materialId: 'mug', qty: 1, per: 'piece' }] } }, 'mugProduct').total, 32, 'the next piece costs what the oldest lot left cost');
});

test('nothing stops printing: with no stock, the highest listed price; the next bill puts it right', () => {
  const db = fresh();
  stock.addLot(db, { materialId: 'mug', qty: 10, unitCost: 34, date: '2026-11-01', source: 'bill', at: at(1), id: id() });
  const mv = stock.consume(db, { materialId: 'mug', qty: 15, kind: 'use', date: '2026-11-02', at: at(2), id: id() });
  assert.strictEqual(mv.cost, 10 * 34 + 5 * 36, '5 owed at the highest listed price (36)');
  assert.strictEqual(mv.owed, 5);
  assert.strictEqual(stock.stockOf(db, 'mug').qty, -5, 'negative stock is allowed');
  stock.addLot(db, { materialId: 'mug', qty: 100, unitCost: 33, date: '2026-11-05', source: 'bill', at: at(3), id: id() });
  assert.strictEqual(mv.cost, 10 * 34 + 5 * 33, 'put right to the new bill\'s price');
  assert.strictEqual(mv.owed, 0);
  assert.deepStrictEqual(stock.stockOf(db, 'mug'), { qty: 95, value: 95 * 33 });
  // No listed price: the last price paid.
  const db2 = { materials: [{ id: 'ink', name: 'Ink', unit: 'liter', suppliers: [] }] };
  stock.addLot(db2, { materialId: 'ink', qty: 1, unitCost: 500, date: '2026-11-01', source: 'bill', at: at(1), id: id() });
  assert.strictEqual(stock.consume(db2, { materialId: 'ink', qty: 2, kind: 'use', date: '2026-11-02', at: at(2), id: id() }).cost, 1000);
});

test('recipes: an item done takes its materials once (per piece); an old per-side line is never used; its material cost is known', () => {
  const db = { ...fresh(), materials: [...fresh().materials, { id: 'film', name: 'DTF film', unit: 'meter', suppliers: [] }] };
  stock.addLot(db, { materialId: 'mug', qty: 100, unitCost: 35, date: '2026-11-01', source: 'bill', at: at(1), id: id() });
  stock.addLot(db, { materialId: 'film', qty: 10, unitCost: 120, date: '2026-11-01', source: 'bill', at: at(2), id: id() });
  // (Recipes hold blanks only, per piece: owner, 29 Nov. A per-side line saved before is never used: no printing in house,
  // the printer's or workshop's price has its film and ink. Management, 3 Dec 2026, #240; §3.3 point 2.)
  assert.strictEqual(stock.cleanRecipe([{ materialId: 'mug', qty: 1 }, { materialId: 'film', qty: '0.1', per: 'side' }], { materials: db.materials }).error, 'recipeBlanksOnly');
  const { recipe, error } = stock.cleanRecipe([{ materialId: 'mug', qty: 1 }], { materials: db.materials });
  assert.ifError(error);
  db.recipes = { mug: [...recipe, { materialId: 'film', qty: 0.1, per: 'side' }] };
  const item = { id: 'i1', productId: 'mug' };
  const moves = stock.useForItem(db, item, { pieces: 3, sides: 2, date: '2026-11-20', at: at(3), newId: id, orderNo: 'POD-1' });
  assert.deepStrictEqual(moves.map((m) => [m.materialId, m.qty, m.cost]), [['mug', 3, 105]]);
  assert.strictEqual(stock.itemMaterialCost(db, 'i1'), 105);
  assert.strictEqual(stock.stockOf(db, 'film').qty, 10, 'the film stays on the shelf');
  assert.strictEqual(stock.recipeCost(db, 'mug').total, 35, 'one piece: its blank only');
  assert.deepStrictEqual(stock.useForItem(db, item, { pieces: 3, sides: 2, date: '2026-11-20', at: at(4), newId: id }), [], 'once');
  assert.strictEqual(stock.itemMaterialCost(db, 'nothing'), null);
  assert.strictEqual(stock.cleanRecipe([{ materialId: 'mug', qty: 1 }, { materialId: 'mug', qty: 2 }], { materials: db.materials }).error, 'badRecipe');
});

test('counts: a shortage is waste from the oldest lot; a surplus comes in; low stock is a warning', () => {
  const db = fresh();
  stock.addLot(db, { materialId: 'mug', qty: 60, unitCost: 35, date: '2026-11-01', source: 'bill', at: at(1), id: id() });
  const short = stock.countStock(db, { materialId: 'mug', counted: 57, date: '2026-11-20', at: at(2), id: id() });
  assert.strictEqual(short.diff, -3);
  assert.strictEqual(short.move.kind, 'count');
  assert.strictEqual(short.move.cost, 105);
  assert.strictEqual(stock.stockOf(db, 'mug').qty, 57);
  assert.deepStrictEqual(stock.lowStock(db), [], '57 is over 50');
  stock.consume(db, { materialId: 'mug', qty: 10, kind: 'waste', date: '2026-11-21', at: at(3), id: id() });
  assert.deepStrictEqual(stock.lowStock(db).map((m) => [m.id, m.stock]), [['mug', 47]]);
  const over = stock.countStock(db, { materialId: 'mug', counted: 50, date: '2026-11-22', at: at(4), id: id() });
  assert.strictEqual(over.diff, 3);
  assert.strictEqual(over.lot.unitCost, 36, 'a surplus at the highest listed price');
  assert.strictEqual(stock.stockOf(db, 'mug').qty, 50);
});

test('an item done then back to be made: remade = its first materials are waste and it takes new ones; set back by mistake = they go back to stock', () => {
  const db = fresh();
  db.recipes = { mug: [{ materialId: 'mug', qty: 1, per: 'piece' }] };
  stock.addLot(db, { materialId: 'mug', qty: 10, unitCost: 35, date: '2026-11-01', source: 'bill', at: at(1), id: id() });
  const item = { id: 'i9', productId: 'mug' };
  const use = () => stock.useForItem(db, item, { pieces: 2, sides: 1, date: '2026-11-20', at: at(2), newId: id });
  use();
  assert.strictEqual(stock.stockOf(db, 'mug').qty, 8);
  // Set back by mistake: the two mugs return to their lot.
  assert.strictEqual(stock.itemBack(db, 'i9', { remade: false, at: at(3) }), 1);
  assert.strictEqual(stock.stockOf(db, 'mug').qty, 10);
  assert.strictEqual(stock.itemMaterialCost(db, 'i9'), null);
  // Done again, then remade: the first two are waste, the remake takes two more.
  use();
  assert.strictEqual(stock.itemBack(db, 'i9', { remade: true, at: at(4), note: 'colours off' }), 1);
  assert.ok(db.stockMoves.some((m) => m.itemId === 'i9' && m.kind === 'waste' && m.wasUse && m.note === 'colours off'));
  use();
  assert.strictEqual(stock.stockOf(db, 'mug').qty, 6);
  assert.strictEqual(stock.itemMaterialCost(db, 'i9'), 70, 'the item counts the remake; the spoiled try is waste');
});

test('a bill cancelled: its stock leaves; pieces already used from it are owed again and put right by the next bill', () => {
  const db = { materials: [{ id: 'ink', name: 'Ink', unit: 'liter', suppliers: [] }] };
  // A typo: 10 liters at 3 instead of 30.
  stock.addLot(db, { materialId: 'ink', qty: 10, unitCost: 30, date: '2026-11-01', source: 'bill', billId: 'b0', at: at(1), id: id() });
  stock.addLot(db, { materialId: 'ink', qty: 10, unitCost: 3, date: '2026-11-02', source: 'bill', billId: 'b1', at: at(2), id: id() });
  const mv = stock.consume(db, { materialId: 'ink', qty: 14, kind: 'use', date: '2026-11-03', at: at(3), id: id() });
  assert.strictEqual(mv.cost, 10 * 30 + 4 * 3);
  assert.strictEqual(stock.voidBillLots(db, 'b1', at(4)), 1);
  assert.deepStrictEqual(stock.stockOf(db, 'ink'), { qty: -4, value: 0 }, 'the 6 left of the cancelled bill are gone; 4 are owed');
  assert.strictEqual(mv.owed, 4);
  assert.strictEqual(mv.cost, 10 * 30 + 4 * 30, 'owed at the last price really paid, not the typo');
  stock.addLot(db, { materialId: 'ink', qty: 10, unitCost: 28, date: '2026-11-05', source: 'bill', billId: 'b2', at: at(5), id: id() });
  assert.strictEqual(mv.owed, 0);
  assert.strictEqual(mv.cost, 10 * 30 + 4 * 28);
  assert.strictEqual(stock.stockOf(db, 'ink').qty, 6);
  assert.strictEqual(stock.voidBillLots(db, 'b1', at(6)), 0, 'once');
});

test('recipes: never anything per side (printed or not, at whichever printer); packs count every copy', () => {
  const db = { ...fresh(), materials: [...fresh().materials, { id: 'film', name: 'DTF film', unit: 'meter', suppliers: [{ partyId: 's1', price: 100 }] }] };
  db.recipes = { mug: [{ materialId: 'mug', qty: 1, per: 'piece' }, { materialId: 'film', qty: 0.1, per: 'side' }] };
  const use = (itemId, o) => stock.useForItem(db, { id: itemId, productId: 'mug' }, { date: '2026-11-20', at: at(7), newId: id, ...o }).map((m) => [m.materialId, m.qty]);
  assert.deepStrictEqual(use('plain', { pieces: 2, sides: 0 }), [['mug', 2]]);
  assert.deepStrictEqual(use('house', { pieces: 3, sides: 2, atHouse: true }), [['mug', 3]]);
  assert.deepStrictEqual(use('ours', { pieces: 12, sides: 1 }), [['mug', 12]], 'ni: no printing in house, so no film of ours (§3.3 point 2)');
});
