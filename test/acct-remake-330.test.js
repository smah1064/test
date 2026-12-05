'use strict';

// QA #330 point 2: a remake «علينا إحنا» (`redo.pays === 'us'`) sent to a printer or workshop is charged as a new trip,
// and that charge comes ON TOP of the first making's cost, typed or priced, never in its place. A remake the printer or
// workshop pays (charged nothing, `redo: true`) adds nothing and leaves the first making's cost as it was. The books
// («الأرباح والطلبات» and the ledger) agree.
const test = require('node:test');
const assert = require('node:assert');
const ledger = require('../src/ledger');
const accounting = require('../src/accounting');

const at = (day, h = 10) => `${day}T${String(h).padStart(2, '0')}:00:00.000Z`;
// The issue's T-shirt line: 23 shirts, typed print 60 a piece (1,380), DTG at the printer 70 a piece (1,610).
const costs = { tee: { blank: 0, printFirst: 60, printExtra: 0, other: 0 } };
const redo = (pays) => ({ at: at('2026-12-07'), by: 'owner', houseId: 'cairo', houseName: 'Cairo Print House', reason: 'one shirt has a hole', pays, after: 'shipped' });
function order(redos) {
  return {
    id: 'o2', number: 'POD-1002', createdAt: at('2026-12-02'), customer: { name: 'Mona' },
    items: [{ id: 'tee1', productId: 'tee', price: 9200, status: 'shipped', sides: [{}], quantities: [{ size: { id: 'M' }, qty: 23 }], ...(redos ? { redo: redos[redos.length - 1], redos } : {}) }],
    subtotal: 9200, discount: 0, shipping: 0, total: 9200,
    payment: { method: 'instapay', status: 'paid', amount: 9200, paidAt: at('2026-12-02', 11), received: [{ id: 'r1', amount: 9200, at: at('2026-12-02', 11) }] },
    shipment: { shippedAt: at('2026-12-04') },
  };
}
const charge = (id, amount, day, extra = {}) => ({ id, itemId: 'tee1', partyId: 'h-cairo', houseId: 'cairo', amount, priced: true, date: day, createdAt: at(day, 9), ...extra });
const remake = charge('j2', 1610, '2026-12-08');
const COST = ['5100', '5150', '5200', '5500'];
const booksCost = (b, to) => { const t = ledger.totals(b, { from: '2026-12-01', to }); return Math.round(COST.reduce((n, c) => n + (t.get(c) ? t.get(c).debit - t.get(c).credit : 0), 0) * 100) / 100; };
const both = (o, jobCharges) => {
  const r = accounting.report({ orders: [o], costs, expenses: [], settings: { shippingCost: 0 }, jobCharges });
  const b = ledger.build({ orders: [o], costs, jobCharges, books: { startDate: '2026-12-01' }, accountSettings: { shippingCost: 0 } });
  assert.ok(ledger.trialBalance(b).balanced, 'the books balance');
  return { cost: r.orders[0].itemCost, parts: r.orders[0].items[0].costParts, books: booksCost(b, '2026-12-31') };
};

test('first making typed (no house price) + remake «علينا إحنا»: 1,380 + 1,610 = 2,990 in the report and the books', () => {
  const o = order([redo('us')]);
  const r = both(o, [remake]);
  assert.strictEqual(r.cost, 2990);
  assert.strictEqual(r.parts.print, 2990);
  assert.strictEqual(r.books, 2990, 'the books: the typed estimate stays, the remake on top');
  // Before the remake is sent: the first making only, as before.
  assert.deepStrictEqual(both(o, []), { cost: 1380, parts: { blank: 0, print: 1380, embroidery: 0, other: 0 }, books: 1380 });
});

test('first making priced by the printer + remake «علينا إحنا»: both charges', () => {
  const r = both(order([redo('us')]), [charge('j1', 1610, '2026-12-03'), remake]);
  assert.strictEqual(r.cost, 3220);
  assert.strictEqual(r.books, 3220);
  // (No remake: the printer's charge replaces the typed print, as before.)
  assert.strictEqual(both(order(null), [charge('j1', 1610, '2026-12-03')]).cost, 1610);
});

test('a remake the printer pays adds nothing: the first making as it was (typed or priced)', () => {
  const free = charge('j2', 0, '2026-12-08', { redo: true });
  const typed = both(order([redo('house')]), [free]);
  assert.strictEqual(typed.cost, 1380, 'typed: the free trip does not wipe the typed print');
  assert.strictEqual(typed.books, 1380);
  const priced = both(order([redo('house')]), [charge('j1', 1610, '2026-12-03'), free]);
  assert.strictEqual(priced.cost, 1610);
  assert.strictEqual(priced.books, 1610);
});

test('a work plan\'s job made again at our cost: its own job\'s redos decide, the charge goes to its own part', () => {
  const o = order(null);
  const it = o.items[0];
  it.sides = [{ id: 'front' }, { id: 'emb', process: 'embroidery' }];
  it.plan = { jobs: [{ id: 'jp', redos: [] }, { id: 'je', redos: [{ ...redo('us') }] }] };
  const c = { tee: { blank: 0, printFirst: 60, printExtra: 0, embroidery: 40, other: 0 } };
  const charges = [
    charge('a', 1610, '2026-12-03', { jobId: 'jp', process: 'dtg' }),
    charge('b', 920, '2026-12-03', { jobId: 'je', process: 'embroidery' }),
    charge('c', 920, '2026-12-08', { jobId: 'je', process: 'embroidery' }),
  ];
  assert.strictEqual(accounting.remakeCharge(it, charges[1]), false);
  assert.strictEqual(accounting.remakeCharge(it, charges[2]), true);
  assert.strictEqual(accounting.remakeCharge(it, { ...charges[2], jobId: 'jp' }), false, 'the other job was not made again');
  const r = accounting.report({ orders: [o], costs: c, expenses: [], settings: { shippingCost: 0 }, jobCharges: charges });
  assert.deepStrictEqual(r.orders[0].items[0].costParts, { blank: 0, print: 1610, embroidery: 1840, other: 0 });
});

test('QA #346: a delivered order whose piece is being made again stays "shipped" in Accounts (and its CSV)', () => {
  const o = order([redo('house')]);
  o.items[0].status = 'queued'; // made again: the line is back in the work
  o.shipment.deliveredAt = at('2026-12-05');
  const r = accounting.report({ orders: [o], costs, expenses: [], settings: { shippingCost: 0 }, jobCharges: [] });
  assert.strictEqual(r.orders[0].status, 'shipped');
  // An order never shipped is still "open" while a line waits.
  const fresh = order();
  fresh.items[0].status = 'queued';
  delete fresh.shipment;
  assert.strictEqual(accounting.report({ orders: [fresh], costs, expenses: [], settings: { shippingCost: 0 }, jobCharges: [] }).orders[0].status, 'open');
});
