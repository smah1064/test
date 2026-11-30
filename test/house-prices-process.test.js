'use strict';
// A printer's or workshop's price list by making method ("step"): the same T-shirt at one price for DTF and another for
// embroidery (Management's decision, 30 Nov 2026: "prices per step: yes"). src/finance.js cleanHousePrices and
// housePriceFor, and the price list editor's helpers in public/js/admin-finance.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const finance = require('../src/finance');
const dispatch = require('../src/dispatch');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const F = (() => {
  const window = { POD_AMOUNT: require('../public/js/amount-text.js') };
  vm.runInNewContext(read('public/js/admin-finance.js'), { window, URLSearchParams, Intl, Date, Math, JSON, Number, String, Object, Array, Set, Map, Promise });
  return window.AdminFinance;
})();
const plain = (x) => JSON.parse(JSON.stringify(x));
const H = Object.fromEntries(Object.entries(F.helpers).map(([k, fn]) => [k, typeof fn !== 'function' ? plain(fn) : (...a) => { const r = fn(...a); return r && typeof r === 'object' ? plain(r) : r; }]));
const WORDS = (() => {
  const window = { POD_STRINGS: {} };
  vm.runInNewContext(read('public/js/i18n-admin-finance.js'), { window });
  return window.POD_STRINGS;
})();
// (METHOD_NAMES isn't exported: its keys read from the source.)
const METHOD_KEYS = (() => {
  const src = read('src/dispatch.js');
  const block = src.slice(src.indexOf('const METHOD_NAMES = {'), src.indexOf('};', src.indexOf('const METHOD_NAMES = {')));
  return [...block.matchAll(/^\s+(\w+): \{ en:/gm)].map((m) => m[1]);
})();

const products = [{ id: 'tshirt', sizes: [{ id: 'M' }, { id: 'XL' }] }, { id: 'mug', sizes: [] }];

test('the methods a line can be for are the dispatch methods, named as dispatch names them', () => {
  assert.ok(METHOD_KEYS.length >= 13);
  assert.deepStrictEqual(finance.HOUSE_PROCESSES, METHOD_KEYS);
  assert.deepStrictEqual(H.METHODS, METHOD_KEYS, 'the editor offers the same methods');
  for (const k of METHOD_KEYS) {
    assert.deepStrictEqual(plain(WORDS[`fin.hp.m.${k}`]), [dispatch.methodName({ process: k }, 'en'), dispatch.methodName({ process: k }, 'ar')], k);
  }
  assert.deepStrictEqual(plain(WORDS['fin.hp.anyMethod']), ['Any method', 'أي طريقة']);
  assert.deepStrictEqual(plain(WORDS['fin.hp.method']), ['Method', 'طريقة الشغل']);
});

test('cleanHousePrices: a line may carry a method; one line per product, size and method', () => {
  const list = [
    { productId: 'tshirt', sizeId: null, first: 85, extra: 45 },
    { productId: 'tshirt', sizeId: null, process: 'dtf', first: 90, extra: 40 },
    { productId: 'tshirt', sizeId: 'M', process: 'embroidery', first: 150 },
    { productId: 'tshirt', sizeId: 'M', process: 'dtf', first: 95 },
    { productId: 'tshirt', sizeId: 'M', first: 88, process: '' },
  ];
  assert.deepStrictEqual(finance.cleanHousePrices(list, { products }).prices, [
    { productId: 'tshirt', sizeId: null, first: 85, extra: 45 },
    { productId: 'tshirt', sizeId: null, process: 'dtf', first: 90, extra: 40 },
    { productId: 'tshirt', sizeId: 'M', process: 'embroidery', first: 150, extra: 0 },
    { productId: 'tshirt', sizeId: 'M', process: 'dtf', first: 95, extra: 0 },
    { productId: 'tshirt', sizeId: 'M', first: 88, extra: 0 },
  ], 'no method (or an empty one): no `process` kept, as before');
  // The same product, size and method twice: refused.
  assert.deepStrictEqual(finance.cleanHousePrices([list[1], { ...list[1], first: 70 }], { products }), { error: 'badPrices' });
  assert.deepStrictEqual(finance.cleanHousePrices([list[2], { productId: 'tshirt', sizeId: 'M', process: 'embroidery', first: 1 }], { products }), { error: 'badPrices' });
  // Without a method, as before: the same product and size twice refused.
  assert.deepStrictEqual(finance.cleanHousePrices([list[0], { productId: 'tshirt', first: 1 }], { products }), { error: 'badPrices' });
  // A method that isn't one: refused.
  for (const process of ['silk', 'DTF', 'toString', 5, true, {}, ['dtf']]) {
    assert.deepStrictEqual(finance.cleanHousePrices([{ productId: 'mug', process, first: 60 }], { products }), { error: 'badPrices' }, String(process));
  }
  for (const process of METHOD_KEYS) assert.ok(finance.cleanHousePrices([{ productId: 'mug', process, first: 60 }], { products }).prices, process);
});

test('cleanHousePrices: a list without methods comes out exactly as before', () => {
  const old = [{ productId: 'tshirt', sizeId: null, first: 85, extra: 45 }, { productId: 'tshirt', sizeId: 'XL', first: 95, extra: 50 }, { productId: 'mug', sizeId: null, first: 60, extra: 0 }];
  assert.deepStrictEqual(finance.cleanHousePrices(old, { products }), { prices: old });
});

test('housePriceFor: the method\'s lines first (its size, then every size), then the lines for any method', () => {
  const L = {
    any: { productId: 'tshirt', sizeId: null, first: 85, extra: 45 },
    anyXL: { productId: 'tshirt', sizeId: 'XL', first: 95, extra: 50 },
    dtf: { productId: 'tshirt', sizeId: null, process: 'dtf', first: 90, extra: 40 },
    embM: { productId: 'tshirt', sizeId: 'M', process: 'embroidery', first: 150, extra: 0 },
    mugUv: { productId: 'mug', sizeId: null, process: 'uv', first: 70, extra: 0 },
  };
  const db = { housePrices: { h1: Object.values(L) } };
  const at = (item, process) => finance.housePriceFor(db, 'h1', item, process);
  // Embroidery, M: its own line.
  assert.deepStrictEqual(at({ productId: 'tshirt', size: 'M' }, 'embroidery'), L.embM);
  assert.deepStrictEqual(at({ productId: 'tshirt', size: { id: 'M' } }, 'embroidery'), L.embM, 'a size given as an object');
  // Embroidery, XL: no embroidery line for XL or every size: the XL line for any method.
  assert.deepStrictEqual(at({ productId: 'tshirt', size: 'XL' }, 'embroidery'), L.anyXL);
  // Embroidery, L: then the line for every size and any method.
  assert.deepStrictEqual(at({ productId: 'tshirt', size: 'L' }, 'embroidery'), L.any);
  // DTF: the DTF line for every size beats the XL line for any method.
  assert.deepStrictEqual(at({ productId: 'tshirt', size: 'XL' }, 'dtf'), L.dtf);
  assert.deepStrictEqual(at({ productId: 'tshirt', size: 'M' }, 'DTF'), L.dtf, 'the method in any case');
  // A method with no line of its own: as with none.
  assert.deepStrictEqual(at({ productId: 'tshirt', size: 'XL' }, 'dtg'), L.anyXL);
  // No method: exactly as before (lines for one method aren't used).
  assert.deepStrictEqual(at({ productId: 'tshirt', size: 'M' }), L.any);
  assert.deepStrictEqual(at({ productId: 'tshirt', size: 'XL' }), L.anyXL);
  assert.deepStrictEqual(at({ productId: 'tshirt', size: 'M' }, null), L.any);
  assert.deepStrictEqual(at({ productId: 'tshirt', size: 'M' }, ''), L.any);
  // A product priced only for one method: nothing for another method or none.
  assert.deepStrictEqual(at({ productId: 'mug', size: null }, 'uv'), L.mugUv);
  assert.strictEqual(at({ productId: 'mug', size: null }, 'sublimation'), null);
  assert.strictEqual(at({ productId: 'mug', size: null }), null);
  assert.strictEqual(finance.housePriceFor({}, 'h1', { productId: 'tshirt' }, 'dtf'), null);
});

test('housePriceFor: an old list (no methods) gives the same price with or without a method', () => {
  const old = [{ productId: 'tshirt', sizeId: null, first: 85, extra: 45 }, { productId: 'tshirt', sizeId: 'XL', first: 95, extra: 50 }];
  const db = { housePrices: { h1: old } };
  for (const size of ['M', 'XL', null]) {
    for (const process of [undefined, 'dtf', 'embroidery']) {
      assert.deepStrictEqual(finance.housePriceFor(db, 'h1', { productId: 'tshirt', size }, process), size === 'XL' ? old[1] : old[0]);
    }
  }
});

test('the editor: a line per product, size and method; a duplicate names the method; what it sends the server takes', () => {
  const list = [{ productId: 'tshirt', sizeId: null, first: 85, extra: 45 }, { productId: 'mug', sizeId: null, first: 60, extra: 0 }];
  assert.strictEqual(H.priceKey(list[0]), 'tshirt|*', 'a line for any method keeps its key');
  assert.strictEqual(H.priceKey({ productId: 'tshirt', sizeId: 'M', process: 'embroidery' }), 'tshirt|M|embroidery');
  // The same product and size by embroidery: a line of its own.
  const one = H.putPrice(list, { productId: 'tshirt', sizeId: null, process: 'embroidery', first: 140 });
  assert.deepStrictEqual(one.prices, [...list, { productId: 'tshirt', sizeId: null, process: 'embroidery', first: 140, extra: 0 }]);
  // Twice: refused, naming the method.
  assert.deepStrictEqual(H.putPrice(one.prices, { productId: 'tshirt', sizeId: '', process: 'embroidery', first: 1 }), { error: 'fin.hp.e.dupMethod', process: 'embroidery' });
  assert.deepStrictEqual(H.putPrice(one.prices, { productId: 'tshirt', sizeId: '', process: '', first: 1 }), { error: 'fin.hp.e.dup' }, 'any method: as before');
  // Changed to another method, in its place; then dropped.
  const two = H.putPrice(one.prices, { productId: 'tshirt', sizeId: null, process: 'dtf', first: 90 }, 'tshirt|*|embroidery');
  assert.deepStrictEqual(two.prices.map(H.priceKey), ['tshirt|*', 'mug|*', 'tshirt|*|dtf']);
  assert.deepStrictEqual(H.dropPrice(two.prices, 'tshirt|*|dtf'), list);
  assert.deepStrictEqual(H.dropPrice(two.prices, 'tshirt|*').map(H.priceKey), ['mug|*', 'tshirt|*|dtf'], 'dropping the any-method line keeps the DTF one');
  assert.deepStrictEqual(finance.cleanHousePrices(two.prices, { products }).prices, two.prices);
  // The dialog's messages.
  assert.match(WORDS['fin.hp.e.dupMethod'][1], /\{method\}/);
  assert.match(WORDS['fin.hp.e.dupMethod'][0], /\{method\}/);
});

test('the editor\'s estimate of a job\'s cost picks the line the server would', () => {
  const prices = [{ productId: 'tshirt', sizeId: null, first: 85, extra: 45 }, { productId: 'tshirt', sizeId: 'XL', first: 95, extra: 50 },
    { productId: 'tshirt', sizeId: null, process: 'embroidery', first: 150, extra: 60 }];
  assert.strictEqual(H.listPriceFor(prices, { productId: 'tshirt', text: 'تيشيرت كلاسيك M', sides: 1, pieces: 1 }), 85, 'no method: as before');
  assert.strictEqual(H.listPriceFor(prices, { productId: 'tshirt', text: 'تيشيرت كلاسيك XL', sides: 1, pieces: 1, process: 'embroidery' }), 150);
  assert.strictEqual(H.listPriceFor(prices, { productId: 'tshirt', text: 'تيشيرت كلاسيك XL', sides: 2, pieces: 2, process: 'dtf' }), 290, '(95 + 50) × 2');
});

test('the wording: Egyptian Arabic, no «مورد» for printers and workshops, no "·" in Arabic', () => {
  const keys = Object.keys(WORDS).filter((k) => /^fin\.hp\.(m\.|c\.sizeMethod|method|anyMethod|e\.dupMethod)/.test(k));
  assert.ok(keys.length >= 17);
  for (const k of keys) {
    const [en, ar] = WORDS[k];
    assert.ok(en && ar, k);
    assert.doesNotMatch(ar, /مورد|محل|·/, k);
    assert.doesNotMatch(en, /supplier/i, k);
  }
});
