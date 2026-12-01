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

test('compared like for like: the same days of last month and last year, last week\'s same days, else the days just before', () => {
  assert.deepStrictEqual(h.previousOf('month', { from: '2026-11-01', to: '2026-11-10' }), { from: '2026-10-01', to: '2026-10-10' });
  assert.deepStrictEqual(h.previousOf('month', { from: '2026-03-01', to: '2026-03-31' }), { from: '2026-02-01', to: '2026-02-28' });
  assert.deepStrictEqual(h.previousOf('year', { from: '2026-01-01', to: '2026-11-30' }), { from: '2025-01-01', to: '2025-11-30' });
  assert.deepStrictEqual(h.previousOf('today', { from: '2026-11-30', to: '2026-11-30' }), { from: '2026-11-29', to: '2026-11-29' });
  // (This week, Saturday → Monday: last week's Saturday → Monday, not the Wednesday → Friday just before. Issue #125.)
  assert.deepStrictEqual(h.previousOf('week', { from: '2026-11-28', to: '2026-11-30' }), { from: '2026-11-21', to: '2026-11-23' });
  // (Saturday → Tuesday 1 Dec, across a month's end: Saturday 21 → Tuesday 24 Nov.)
  assert.deepStrictEqual(h.previousOf('week', h.rangeOf('week', {}, '2026-12-01')), { from: '2026-11-21', to: '2026-11-24' });
  // (A Friday: the whole week, Saturday → Friday, against the whole week before.)
  assert.deepStrictEqual(h.previousOf('week', h.rangeOf('week', {}, '2026-12-04')), { from: '2026-11-21', to: '2026-11-27' });
  assert.deepStrictEqual(h.previousOf('quarter', { from: '2026-09-02', to: '2026-11-30' }), { from: '2026-06-04', to: '2026-09-01' });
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

test('the table\'s search: the Arabic and English names whatever the page\'s language, the id, Arabic letters loosely (#128)', () => {
  const rows = [
    { productId: 'mug', productName: { en: 'Ceramic mug', ar: 'مج سيراميك' }, pieces: 3 },
    { productId: 'hoodie', productName: { en: 'Pullover hoodie', ar: 'هودي بكابيشون' }, pieces: 2 },
    { productId: 'card', productName: { en: 'Greeting card', ar: 'كارت تهنئة' }, pieces: 1 },
    { productId: 'pen', productName: { en: 'Pen', ar: 'قلم إسمك' }, pieces: 1 },
  ];
  const ids = (r) => r.map((p) => p.productId);
  const en = (p) => p.productName.en;
  const arName = (p) => p.productName.ar;
  // (The English screen: an Arabic name finds it; the Arabic screen: an English one.)
  assert.deepStrictEqual(ids(h.rowsOf(rows, { name: en, q: 'مج' })), ['mug']);
  assert.deepStrictEqual(ids(h.rowsOf(rows, { name: en, q: 'هودي' })), ['hoodie']);
  assert.deepStrictEqual(ids(h.rowsOf(rows, { name: arName, q: 'Ceramic' })), ['mug']);
  assert.deepStrictEqual(ids(h.rowsOf(rows, { name: arName, q: 'pullover' })), ['hoodie']);
  assert.deepStrictEqual(ids(h.rowsOf(rows, { name: arName, q: 'HOODIE' })), ['hoodie'], 'the id');
  // (Letter forms: «تهنيه» finds «تهنئة», «اسمك» finds «إسمك».)
  assert.deepStrictEqual(ids(h.rowsOf(rows, { name: en, q: 'كارت تهنيه' })), ['card']);
  assert.deepStrictEqual(ids(h.rowsOf(rows, { name: en, q: 'تهنئه' })), ['card']);
  assert.deepStrictEqual(ids(h.rowsOf(rows, { name: en, q: 'شاي' })), []);
  assert.deepStrictEqual(ids(h.rowsOf(rows, { name: en, q: 'اسمك' })), ['pen']);
  assert.strictEqual(h.fold('  أإآ ى ة  '), 'ااا ي ه');
  // (A name kept as plain text, e.g. a printer or workshop's: still searched.)
  assert.deepStrictEqual(h.rowsOf([{ houseId: 'a', name: 'ورشة الأمل' }], { name: (x) => x.name, q: 'امل' }).length, 1);
});
