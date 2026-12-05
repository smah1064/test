'use strict';

// #260 (Management, 4 Dec 2026: "count an order only once it is paid?" → yes): sales and profit count paid orders
// only, as «التسويق» does; an order paid in advance with no payment yet (or only part) is on its own line, out of the
// sales, the costs, the profit and the products; money that came in for it still counts as money in.
const test = require('node:test');
const assert = require('node:assert');
const accounting = require('../src/accounting');
const stats = require('../src/stats');

const day = '2026-12-03T10:00:00.000Z';
const order = (n, total, payment, extra = {}) => ({
  id: `o${n}`, number: `POD-${1000 + n}`, createdAt: day, customer: { name: 'Mona' }, subtotal: total - 50, shipping: 50, discount: 0, total,
  items: [{ id: `i${n}`, productId: 'mug', productName: { en: 'Mug', ar: 'مج' }, price: total - 50, status: 'queued', sides: [{}] }],
  payment, ...extra,
});
const paid = (amount) => ({ method: 'transfer', status: 'paid', amount, received: [{ amount }] });

test('an unpaid order is out of the sales and the profit, on its own line; its part payment still counts as money in', () => {
  const orders = [
    order(1, 1050, paid(1050)),
    order(2, 550, paid(550)),
    order(3, 650, { method: 'transfer', status: 'pending', amount: 650, received: [] }),
    order(4, 560, { method: 'transfer', status: 'partial', amount: 560, received: [{ amount: 200 }] }),
  ];
  const r = accounting.report({ orders, costs: {}, expenses: [], settings: { shippingCost: 0 } });
  const t = r.totals;
  assert.strictEqual(t.orders, 2, 'two paid orders');
  assert.strictEqual(t.revenue, 1600);
  assert.strictEqual(t.grossProfit, 1600);
  assert.strictEqual(t.netProfit, 1600);
  assert.strictEqual(t.unpaidOrders, 2);
  assert.strictEqual(t.unpaidItems, 2);
  assert.strictEqual(t.unpaidSales, 1210);
  assert.strictEqual(t.paid, 1600);
  assert.strictEqual(t.unpaid, 1210);
  assert.strictEqual(t.collected, 1800, 'the 200 that came in for the part-paid order is money in');
  assert.strictEqual(t.pending, 1010);
  assert.deepStrictEqual(r.orders.map((o) => o.number).sort(), ['POD-1001', 'POD-1002']);
  assert.deepStrictEqual(r.products.map((p) => [p.productId, p.units, p.sales]), [['mug', 2, 1500]]);
  // The statistics' average is over the paid orders.
  const s = stats.totalsOf ? stats.totalsOf(r, orders) : null;
  if (s) assert.strictEqual(s.avgOrder, 800);
});

test('nothing paid yet: sales and profit 0, the unpaid line carries it all; old cash-on-delivery orders read as before', () => {
  const r = accounting.report({ orders: [order(5, 650, { method: 'transfer', status: 'pending', amount: 650 })], costs: {}, expenses: [], settings: {} });
  assert.strictEqual(r.totals.revenue, 0);
  assert.strictEqual(r.totals.netProfit, 0);
  assert.strictEqual(r.totals.unpaidSales, 650);
  const cod = accounting.report({ orders: [order(6, 650, { method: 'cod', status: 'pending' }), order(7, 300, undefined)], costs: {}, expenses: [], settings: {} });
  assert.strictEqual(cod.totals.revenue, 950);
  assert.strictEqual(cod.totals.unpaidOrders, 0);
});

// #282 F24: «الأرباح والطلبات» counts pieces (not order lines), and «الإحصائيات» counts paid orders only, as its sales do.
test('#282 F24: pieces, not lines; the statistics totals are of paid orders', () => {
  const accounting = require('../src/accounting');
  const stats = require('../src/stats');
  const o = (id, status, items) => ({ id, number: id, createdAt: '2026-12-02T10:00:00Z', status: 'in_production', customer: { name: 'Mona' }, subtotal: 100, shipping: 0, total: 100, items, payment: { method: 'instapay', status, amount: 100 } });
  const paid = o('POD-1', 'paid', [{ id: 'a', productId: 'tshirt', quantities: [{ qty: 6 }, { qty: 4 }], price: 100 }]);
  const unpaid = o('POD-2', 'awaiting', [{ id: 'b', productId: 'mug', copies: 5, price: 100 }]);
  const rep = accounting.report({ orders: [paid, unpaid], costs: {}, expenses: [], settings: {}, from: '2026-12-01', to: '2026-12-31' });
  assert.strictEqual(rep.totals.pieces, 10, 'the T-shirt line is 10 pieces');
  const t = stats.totalsOf ? stats.totalsOf(rep, [paid, unpaid]) : null;
  if (t) assert.deepStrictEqual([t.orders, t.pieces], [1, 10]);
});
