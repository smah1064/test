'use strict';
// #267 and #268 (QA, 4 Dec 2026): a made piece back from a customer.
// #267 (Management's decision, 4 Dec 2026): a kept piece comes back into 1345 at its blank + the printer's or workshop's
// charge only. When that charge isn't priced yet, the estimate the books took at shipping (D-75) is used, and the
// difference moves when the charge is priced. «أخرى» (5150) never comes back.
// #268: a gift copy's own blank was booked to 5500 (#263), so its return comes back off 5500, never 5100.
const test = require('node:test');
const assert = require('node:assert');
const ledger = require('../src/ledger');
const stock = require('../src/stock');
const whControl = require('../src/wh-control');

const at = (day, h = 10) => `${day}T${String(h).padStart(2, '0')}:00:00.000Z`;
let seq = 0;
const newId = () => `id-${++seq}`;
const bal = (db, code) => Math.round((((ledger.totals(ledger.build(db)).get(code) || {}).after) || 0) * 100) / 100;

/** A shop with one printed mug sold (blank 40 from stock, print estimate 30, other 5), shipped, its job not priced. */
function shop({ gift = false, priced = null } = {}) {
  const db = {
    books: { startDate: '2026-12-01' }, accountSettings: { shippingCost: 0 },
    parties: [{ id: 's1', kind: 'supplier', name: 'مصنع الأمل' }], printHouses: [{ id: 'h1', name: 'مطبعة النور' }],
    materials: [{ id: 'mug', name: 'Mug blank', unit: 'piece', kind: 'blank' }],
    costs: { mugP: { blank: 40, printFirst: 30, other: 5 } },
    stockLots: [], stockMoves: [], stockNotes: [],
  };
  stock.addLot(db, { materialId: 'mug', qty: 5, unitCost: 40, date: '2026-12-02', source: 'count', at: at('2026-12-02', 9), id: 'l-mug' });
  const item = { id: 'i1', productId: 'mugP', price: 300, status: 'shipped', sides: [{ id: 'front' }], ...(gift ? { gift: true, price: 0 } : {}) };
  const order = { id: 'o1', number: 'POD-1', createdAt: at('2026-12-03'), customer: { name: 'Mona' }, subtotal: 300, discount: 0, shipping: 0, total: 300,
    payment: { method: 'wallet', status: 'paid', amount: 300, paidAt: at('2026-12-03'), received: [{ id: 'r1', amount: 300, at: at('2026-12-03') }] },
    items: [item], shipment: { shippedAt: at('2026-12-06') } };
  db.orders = [order];
  stock.consume(db, { materialId: 'mug', qty: 1, kind: 'use', date: '2026-12-04', at: at('2026-12-04'), id: 'u1', itemId: 'i1', orderNo: 'POD-1' });
  db.jobCharges = [{ id: 'j1', partyId: 'h-h1', houseId: 'h1', itemId: 'i1', jobId: 'jb1', process: 'dtf', amount: priced || 0, priced: Boolean(priced), date: '2026-12-04' }];
  return { db, order, item };
}
function returned(db, order, item) {
  const c = whControl.cleanReturn(db, order, item.id, { lines: [{ materialId: 'mug', variantId: '', qty: 1, to: 'decide' }] });
  assert.ok(!c.error, JSON.stringify(c));
  return whControl.applyReturn(db, { order, item, lines: c.lines, made: c.made, date: '2026-12-10', at: at('2026-12-10'), newId });
}
const priceIt = (db, amount) => {
  const c = db.jobCharges[0];
  Object.assign(c, { amount, priced: true, date: '2026-12-12' });
  return whControl.settleHouseCost(db, c.itemId);
};

test('#267: kept before the printer\'s charge is typed: into 1345 at blank 40 + the estimate 30 = 70; typed 30 later: nothing more moves', () => {
  const { db, order, item } = shop();
  const note = returned(db, order, item);
  assert.deepStrictEqual([note.lines[0].unitCost, note.lines[0].houseCost, note.lines[0].houseEstimate], [40, 30, true], 'the estimate, flagged');
  const r = whControl.decideReturn(db, note, { keep: true, date: '2026-12-11', at: at('2026-12-11'), newId });
  assert.strictEqual(r.note.decided.cost, 70);
  assert.strictEqual(bal(db, '1345'), 70);
  // The issue's table, priced at 30 (the estimate): 1345 70, 5200 = the job's 30 less the kept piece's 30.
  assert.strictEqual(priceIt(db, 30), 1, 'the line is no longer an estimate');
  assert.strictEqual(db.stockNotes[0].lines[0].houseEstimate, undefined);
  assert.deepStrictEqual(['1345', '5200', '5150'].map((c) => bal(db, c)), [70, 0, 5], '«أخرى» stays a cost of the first order');
  assert.strictEqual(bal(db, '2160'), -5, 'the print estimate came back off; only «أخرى»\'s 5 is still an estimate');
  const books = ledger.build(db);
  for (const e of books.entries || books) {
    const d = e.lines.reduce((n, l) => n + (l.debit || 0) - (l.credit || 0), 0);
    assert.ok(Math.abs(d) < 0.005, `${e.id} balances`);
  }
});

test('#267: the charge typed at 35, not the estimate: the kept piece moves to 75 (1345 ↔ 5200), and a piece used from it follows', () => {
  const { db, order, item } = shop();
  const note = returned(db, order, item);
  whControl.decideReturn(db, note, { keep: true, date: '2026-12-11', at: at('2026-12-11'), newId });
  const lot = db.stockLots.find((l) => l.source === 'readyReturn');
  assert.strictEqual(lot.unitCost, 70);
  priceIt(db, 35);
  assert.strictEqual(lot.unitCost, 75);
  assert.deepStrictEqual(lot.costLines, [{ account: '5100', amount: 40 }, { account: '5200', amount: 35 }]);
  assert.deepStrictEqual(['1345', '5200'].map((c) => bal(db, c)), [75, 0]);
  assert.strictEqual(db.stockNotes[0].decided.cost, 75);
});

test('#267: priced before Management decides: the decision takes the real charge; decided «هالك» with the estimate, the waste follows the price', () => {
  const a = shop();
  const n1 = returned(a.db, a.order, a.item);
  priceIt(a.db, 25);
  assert.deepStrictEqual([n1.lines[0].houseCost, n1.lines[0].houseEstimate], [25, undefined], 'the waiting line follows');
  assert.strictEqual(whControl.decideReturn(a.db, n1, { keep: true, date: '2026-12-13', at: at('2026-12-13'), newId }).note.decided.cost, 65);
  assert.strictEqual(bal(a.db, '1345'), 65);

  const b = shop();
  const n2 = returned(b.db, b.order, b.item);
  const waste0 = bal(b.db, '5400'); // (the opening count's own line is on 5400 too)
  whControl.decideReturn(b.db, n2, { keep: false, date: '2026-12-11', at: at('2026-12-11'), newId });
  assert.strictEqual(bal(b.db, '5400') - waste0, 70);
  priceIt(b.db, 35);
  assert.deepStrictEqual([bal(b.db, '5400') - waste0, bal(b.db, '5200'), bal(b.db, '1345')], [75, 0, 0]);
});

test('#268: a gift copy\'s blank comes back off 5500, kept or made waste; 5100 never moves', () => {
  for (const keep of [true, false]) {
    const { db, order, item } = shop({ gift: true, priced: 20 });
    const before = bal(db, '5100');
    assert.deepStrictEqual(whControl.returnable(db, item.id).map((l) => [l.unitCost, l.account]), [[40, '5500']]);
    const note = returned(db, order, item);
    assert.deepStrictEqual([note.lines[0].account, note.lines[0].houseAccount], ['5500', '5500']);
    const gifts = bal(db, '5500');
    const waste0 = bal(db, '5400');
    whControl.decideReturn(db, note, { keep, date: '2026-12-11', at: at('2026-12-11'), newId });
    assert.strictEqual(bal(db, '5100'), before, `5100 unchanged (${keep ? 'kept' : 'waste'})`);
    assert.strictEqual(bal(db, '5500'), Math.round((gifts - 60) * 100) / 100, `5500 down by blank 40 + printer 20 (${keep ? 'kept' : 'waste'})`);
    assert.strictEqual(keep ? bal(db, '1345') : bal(db, '5400') - waste0, 60);
  }
});
