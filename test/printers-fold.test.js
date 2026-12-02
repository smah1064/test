'use strict';

// «مين يطبع كل منتج» folded by group (#158, Management 2 Dec 2026): the grouping and counting behind the folded view
// (public/js/admin-printers.js), and its words in both languages (public/js/i18n-admin-tools.js).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8');
const sandbox = { window: {} };
vm.runInNewContext(read('js/admin-printers.js'), sandbox);
const { fold } = sandbox.window.AdminPrinters.helpers;
const strings = { window: { POD_STRINGS: {} } };
vm.runInNewContext(read('js/i18n-admin-tools.js'), strings);
const S = strings.window.POD_STRINGS;

const CATS = [{ id: 'apparel', name: { en: 'Apparel', ar: 'ملابس' } }, { id: 'home', name: { en: 'Home', ar: 'المنزل' } }, { id: 'empty', name: { en: 'Empty', ar: 'فاضي' } }];
const LIST = [
  { id: 'tee', category: 'apparel' }, { id: 'mug', category: 'home' }, { id: 'cap', category: 'apparel' },
  { id: 'odd', category: 'unknown' }, { id: 'pillow', category: 'home' }, { id: 'polo', category: 'apparel' },
];
const HAS = new Set(['tee', 'cap', 'polo', 'pillow']);
const plain = (x) => JSON.parse(JSON.stringify(x));

test('the products with no printer or workshop first, in the list\'s order', () => {
  const f = fold(LIST, CATS, (p) => HAS.has(p.id));
  assert.deepStrictEqual(f.need.map((p) => p.id), ['mug', 'odd']);
});

test('a group per category, in the categories\' order; unknown ones after; empty ones left out; counts', () => {
  const f = fold(LIST, CATS, (p) => HAS.has(p.id));
  assert.deepStrictEqual(plain(f.groups.map((g) => [g.id, g.products.map((p) => p.id), g.without])), [
    ['apparel', ['tee', 'cap', 'polo'], 0],
    ['home', ['mug', 'pillow'], 1],
    ['unknown', ['odd'], 1],
  ]);
  assert.deepStrictEqual(plain(f.groups[0].name), CATS[0].name, 'the category\'s own name');
  assert.strictEqual(f.groups[2].name, 'unknown', 'a category the list doesn\'t know: its id');
  const total = f.groups.reduce((n, g) => n + g.products.length, 0);
  assert.strictEqual(total, LIST.length, 'every product in exactly one group');
});

test('no product, no group; everyone set, nobody waiting', () => {
  assert.deepStrictEqual(plain(fold([], CATS, () => false)), { need: [], groups: [] });
  const f = fold(LIST, CATS, () => true);
  assert.strictEqual(f.need.length, 0);
  assert.ok(f.groups.every((g) => g.without === 0));
});

test('the words: both languages, every plural form, printers AND workshops', () => {
  for (const k of ['pr.foldNote', 'pr.need', 'pr.more', 'pr.groups', 'pr.g.ok', 'pr.withoutN']) {
    assert.ok(Array.isArray(S[k]) && S[k].length === 2 && S[k][0] && S[k][1], k);
  }
  for (const base of ['pr.g.products', 'pr.g.without']) {
    for (const form of ['one', 'two', 'few', 'many']) assert.ok(S[`${base}.${form}`] && S[`${base}.${form}`][1], `${base}.${form}`);
  }
  assert.deepStrictEqual(plain(S['pr.withoutN']), ['Without a printer or workshop ({n})', 'من غير مطبعة أو ورشة ({n})']);
  assert.deepStrictEqual(plain(['one', 'two', 'few', 'many'].map((f) => S[`pr.g.products.${f}`][1])), ['منتج واحد', 'منتجين', '{n} منتجات', '{n} منتج']);
  assert.match(S['pr.need'][1], /مطبعة أو ورشة/);
  assert.match(S['pr.g.ok'][1], /مطبعة أو ورشة/);
  assert.strictEqual(S['pr.foldNote'][1], 'بتدوّر أو تختار مجموعة؟ هتظهر المنتجات في قايمة واحدة.');
});
