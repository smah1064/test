'use strict';

// «الإحصائيات»: the page's own counting (public/js/admin-stats.js): the periods, the one to compare with (like for
// like), how a tile moved, and the table's search, category and sorting.
const test = require('node:test');
const assert = require('node:assert');

global.window = global.window || {};
const { helpers: h } = require('../public/js/admin-stats.js');

test('periods: today, this week from Saturday, this month, the last 3 months, this year, two days typed', () => {
  const today = '2026-11-30'; // a Monday
  assert.deepStrictEqual(h.rangeOf('today', {}, today), { from: today, to: today });
  assert.deepStrictEqual(h.rangeOf('week', {}, today), { from: '2026-11-28', to: today });
  assert.deepStrictEqual(h.rangeOf('week', {}, '2026-11-28'), { from: '2026-11-28', to: '2026-11-28' });
  assert.deepStrictEqual(h.rangeOf('month', {}, today), { from: '2026-11-01', to: today });
  assert.deepStrictEqual(h.rangeOf('quarter', {}, today), { from: '2026-09-02', to: today });
  assert.deepStrictEqual(h.rangeOf('year', {}, today), { from: '2026-01-01', to: today });
  assert.deepStrictEqual(h.rangeOf('custom', { from: '2026-11-10', to: '2026-11-01' }, today), { from: '2026-11-01', to: '2026-11-10' });
});

test('compared like for like: the same days of last month and last year, else the days just before', () => {
  assert.deepStrictEqual(h.previousOf('month', { from: '2026-11-01', to: '2026-11-10' }), { from: '2026-10-01', to: '2026-10-10' });
  assert.deepStrictEqual(h.previousOf('month', { from: '2026-03-01', to: '2026-03-31' }), { from: '2026-02-01', to: '2026-02-28' });
  assert.deepStrictEqual(h.previousOf('year', { from: '2026-01-01', to: '2026-11-30' }), { from: '2025-01-01', to: '2025-11-30' });
  assert.deepStrictEqual(h.previousOf('today', { from: '2026-11-30', to: '2026-11-30' }), { from: '2026-11-29', to: '2026-11-29' });
  assert.deepStrictEqual(h.previousOf('week', { from: '2026-11-28', to: '2026-11-30' }), { from: '2026-11-25', to: '2026-11-27' });
  assert.strictEqual(h.previousOf('custom', { from: '', to: '' }), null);
});

test('a tile\'s move: percent for counts and money, a difference for products and the problem share (down is good)', () => {
  assert.deepStrictEqual(h.change('orders', 118, 100), { dir: 'up', good: true, pct: 18 });
  assert.deepStrictEqual(h.change('revenue', 0, 0), { dir: 'same', good: null, pct: null });
  assert.deepStrictEqual(h.change('orders', 5, 0), { dir: 'up', good: true, pct: null });
  assert.deepStrictEqual(h.change('products', 29, 32), { dir: 'down', good: false, diff: 3 });
  assert.deepStrictEqual(h.change('problemRate', 4, 3), { dir: 'up', good: false, diff: 1 });
  assert.strictEqual(h.change('orders', 3, undefined), null);
});

test('the table: search by name or id, one category, sorted by any column', () => {
  const rows = [
    { productId: 'tshirt', n: 'تيشيرت', category: 'apparel', pieces: 640, margin: 19 },
    { productId: 'mug', n: 'مج', category: 'home', pieces: 410, margin: 17 },
    { productId: 'hoodie', n: 'هودي', category: 'apparel', pieces: 220, margin: null },
  ];
  const name = (p) => p.n;
  const ids = (r) => r.map((p) => p.productId);
  assert.deepStrictEqual(ids(h.rowsOf(rows, { name })), ['tshirt', 'mug', 'hoodie']);
  assert.deepStrictEqual(ids(h.rowsOf(rows, { name, cat: 'apparel', dir: 'asc' })), ['hoodie', 'tshirt']);
  assert.deepStrictEqual(ids(h.rowsOf(rows, { name, q: 'MUG' })), ['mug']);
  assert.deepStrictEqual(ids(h.rowsOf(rows, { name, q: 'هود' })), ['hoodie']);
  assert.deepStrictEqual(ids(h.rowsOf(rows, { name, sort: 'margin' })), ['tshirt', 'mug', 'hoodie']);
  assert.deepStrictEqual(ids(h.rowsOf(rows, { name, sort: 'name', dir: 'asc' })), ['tshirt', 'mug', 'hoodie'].sort((a, b) => name(rows.find((x) => x.productId === a)).localeCompare(name(rows.find((x) => x.productId === b)), 'ar')));
});
