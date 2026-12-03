'use strict';

// «الأرباح والطلبات» and the statistics (owner, 3 Dec 2026): a T-shirt printed on the back at a DTF printer and
// embroidered on the front at a workshop. Each charge replaces its own part of the typed cost, so the embroidery is
// counted once. Before, every charge replaced the typed print only and the workshop's embroidery came on top of the
// typed embroidery (blank 100 + print 40 + embroidery 60 = 200 showed as 260).
const test = require('node:test');
const assert = require('node:assert');
const accounting = require('../src/accounting');

const costs = { tshirt: { blank: 100, printFirst: 40, printExtra: 20, embroidery: 60, other: 5 } };
const item = (id) => ({ id, productId: 'tshirt', productName: { en: 'T-shirt', ar: 'تيشيرت' }, price: 400, status: 'printed', sides: [{ id: 'front', process: 'embroidery' }, { id: 'back', process: 'dtf' }] });
const order = (items) => ({ id: 'o1', number: 'POD-1', createdAt: '2026-12-02T10:00:00Z', customer: { name: 'x' }, subtotal: 400 * items.length, shipping: 0, total: 400 * items.length, payment: { method: 'transfer', status: 'paid' }, items });
const costOf = (charges, it = item('i1')) => accounting.report({ orders: [order([it])], costs, expenses: [], settings: {}, jobCharges: charges }).orders[0].items[0];

test('typed costs only: blank + print + embroidery + packaging', () => {
  assert.strictEqual(costOf([]).cost, 205);
});

test('a work plan: the DTF printer\'s step replaces the print, the embroidery workshop\'s step the embroidery (counted once)', () => {
  const c = costOf([
    { itemId: 'i1', jobId: 'A1', process: 'dtf', amount: 35, priced: true },
    { itemId: 'i1', jobId: 'B1', process: 'embroidery', amount: 70, priced: true },
  ]);
  assert.strictEqual(c.cost, 100 + 35 + 70 + 5);
});

test('a plan whose embroidery step has no price yet keeps the typed embroidery; the priced print step replaces the print', () => {
  const c = costOf([
    { itemId: 'i1', jobId: 'A1', process: 'dtf', amount: 35, priced: true },
    { itemId: 'i1', jobId: 'B1', process: 'embroidery', amount: 0, priced: false },
  ]);
  assert.strictEqual(c.cost, 100 + 35 + 60 + 5);
});

test('one job for the whole item (no plan): its price covers all the making, print and embroidery', () => {
  assert.strictEqual(costOf([{ itemId: 'i1', amount: 90, priced: true }]).cost, 100 + 90 + 5);
});

test('an embroidery-only item made at a workshop: the workshop\'s charge replaces the typed embroidery', () => {
  const it = { ...item('i1'), sides: [{ id: 'front', process: 'embroidery' }] };
  assert.strictEqual(costOf([], it).cost, 100 + 60 + 5);
  assert.strictEqual(costOf([{ itemId: 'i1', jobId: 'A1', process: 'embroidery', amount: 50, priced: true }], it).cost, 100 + 50 + 5);
});
