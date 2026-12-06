'use strict';

// Production tools in the approved dashboard redesign (QA #67, stage 5): the counting and the words behind the DTF
// film and Printing houses screens (public/js/admin-tools.js), and the page's own parts for them.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8');
const sandbox = { window: {} };
vm.runInNewContext(read('js/admin-tools.js'), sandbox);
const T = sandbox.window.AdminTools;
const ar = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const en = (n) => String(n);

test('counted words: one, two, a few, many, in both languages', () => {
  assert.deepStrictEqual([1, 2, 3, 10, 11, 28, 0].map((n) => T.products(n, 'ar', ar)), ['منتج واحد', 'منتجين', '٣ منتجات', '١٠ منتجات', '١١ منتج', '٢٨ منتج', '٠ منتج']);
  assert.deepStrictEqual([1, 2, 13].map((n) => T.products(n, 'en', en)), ['1 product', '2 products', '13 products']);
  assert.deepStrictEqual([1, 2, 3, 11].map((n) => T.exceptions(n, 'ar', ar)), ['استثناء واحد', 'استثناءين', '٣ استثناءات', '١١ استثناء']);
  assert.deepStrictEqual([1, 4].map((n) => T.exceptions(n, 'en', en)), ['1 exception', '4 exceptions']);
});

const DATA = () => ({
  houses: [{ id: 'h1', name: 'One' }, { id: 'h2', name: 'Two' }],
  categories: [{ id: 'apparel', name: 'Apparel' }, { id: 'home', name: 'Home' }, { id: 'empty', name: 'Empty' }],
  products: [
    { id: 'tee', name: 'Tee', category: 'apparel' }, { id: 'cap', name: 'Cap', category: 'apparel' }, { id: 'polo', name: 'Polo', category: 'apparel' },
    { id: 'mug', name: 'Mug', category: 'home' }, { id: 'old', name: 'Old', category: 'home', archived: true },
  ],
  groupHouses: { apparel: 'h1' },
  productHouses: { cap: 'h2', polo: 'none', old: 'h2' },
});

test('who prints what: the product\'s own choice, else its group\'s, else none', () => {
  const v = T.view(DATA());
  assert.deepStrictEqual(JSON.parse(JSON.stringify(v.groups.map((g) => [g.id, g.house, g.exceptions]))), [['apparel', 'h1', 2], ['home', '', 1]], 'a group with no products is left out');
  const by = Object.fromEntries(v.groups.flatMap((g) => g.products).map((p) => [p.id, p]));
  assert.deepStrictEqual([by.tee.house, by.tee.exception, by.tee.own], ['h1', false, '']);
  assert.deepStrictEqual([by.cap.house, by.cap.exception, by.cap.own], ['h2', true, 'h2']);
  assert.deepStrictEqual([by.polo.house, by.polo.exception, by.polo.own], ['', true, 'none'], '"none" goes nowhere, whatever the group says');
  assert.deepStrictEqual([by.mug.house, by.mug.exception], ['', false]);
  assert.deepStrictEqual([by.old.house, by.old.exception, by.old.archived], ['h2', true, true]);
  assert.deepStrictEqual([v.set, v.total], [3, 5]);
  assert.deepStrictEqual([v.uses('h1'), v.uses('h2'), v.uses('nope')], [1, 2, 0]);
});

test('what the group says is no exception; a house that is gone counts as none; a choice waiting for approval shows as picked', () => {
  const d = DATA();
  d.productHouses = { tee: 'h1', mug: 'none', cap: 'gone' };
  const v = T.view(d);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(v.groups.map((g) => g.exceptions))), [0, 0]);
  const typed = T.view(DATA(), { 'g:home': 'h2', 'p:tee': 'none', 'p:cap': '' });
  const by = Object.fromEntries(typed.groups.flatMap((g) => g.products).map((p) => [p.id, p]));
  assert.strictEqual(typed.groups[1].house, 'h2');
  assert.deepStrictEqual([by.mug.house, by.mug.exception], ['h2', false]);
  assert.deepStrictEqual([by.old.house, by.old.exception], ['h2', false], 'its own choice is the group\'s now');
  assert.deepStrictEqual([by.tee.house, by.tee.exception], ['', true]);
  assert.deepStrictEqual([by.cap.house, by.cap.exception], ['h1', false]);
  // Nothing in the data at all (an old server answer): no groups set, nothing thrown.
  const bare = T.view({ houses: [], categories: DATA().categories, products: DATA().products });
  assert.deepStrictEqual([bare.set, bare.total], [0, 5]);
});

test('the film screen offers "choose none" only when everything is chosen', () => {
  assert.deepStrictEqual(JSON.parse(JSON.stringify([T.filmCount(3, 3), T.filmCount(1, 3), T.filmCount(0, 3), T.filmCount(0, 0)])), [
    { picked: 3, all: 3, link: 'none' }, { picked: 1, all: 3, link: 'all' }, { picked: 0, all: 3, link: 'all' }, { picked: 0, all: 0, link: 'all' },
  ]);
});

test('the page: the screens\' parts, their script, wording and styles are in place, and no browser box is used', () => {
  const html = read('admin.html');
  const js = read('js/admin.js');
  for (const id of ['film-lead', 'film-build', 'film-count', 'film-all', 'film-msg', 'film-list', 'film-empty', 'film-how', 'house-add', 'house-form', 'house-msg', 'house-list', 'house-n', 'house-map', 'house-map-n', 'houses-email-off']) {
    assert.ok(html.includes(`id="${id}"`), id);
  }
  assert.ok(html.indexOf('/js/admin-tools.js') > 0 && html.indexOf('/js/admin-tools.js') < html.indexOf('/js/admin.js"'), 'loaded before the dashboard');
  assert.ok(html.includes('/js/i18n-admin-tools.js') && html.includes('/css/admin-tools.css'));
  // The form waits behind its button, and the old long help lines are gone from the page.
  assert.match(html, /<form class="na-card tl-form-card" id="house-form" hidden novalidate>/);
  assert.doesNotMatch(html, /houses\.addHelp|houses\.mapHelp|admin\.filmTitle/);
  // The job's send form asks where the product goes (its own choice or its group's), not the per-product list.
  // (#143, Management 1 Dec: none picked by itself; the send form compares the product's own printers / workshops.)
  assert.doesNotMatch(js, /\(housesData\.effective \|\| \{\}\)\[item\.productId\]/);
  assert.match(js, /\/api\/admin\/items\/\$\{encodeURIComponent\(item\.id\)\}\/printers/);
  assert.ok(html.indexOf('/js/admin-printers.js') > 0 && html.indexOf('/js/admin-printers.js') < html.indexOf('/js/admin.js"'), 'the products\' printers screen loaded before the dashboard');
  assert.doesNotMatch(js, /housesData\.productHouses\[item\.productId\]/);
  // Every change on the houses screen that can be put back offers it; deleting asks in the page.
  assert.match(js, /AdminCoupons\.ask\(\{ title: t\('tl\.h\.delTitle'/);
  const houses = js.slice(js.indexOf('function renderHouses'), js.indexOf('The customer\'s design (all sides / book pages) as one PDF'));
  assert.doesNotMatch(houses, /\bconfirm\(|\bprompt\(|\balert\(/);
  // Wording: both languages for every key, no "·" beside a digit placeholder on the Arabic side, none of the words we don't use.
  const strings = {};
  vm.runInNewContext(read('js/i18n-admin-tools.js'), { window: { POD_STRINGS: strings } });
  assert.ok(Object.keys(strings).length > 40);
  for (const [k, v] of Object.entries(strings)) {
    assert.ok(Array.isArray(v) && v.length === 2 && v[0] && v[1], k);
    assert.doesNotMatch(v[1], /محل|صاحب الموقع|المتجر|\} ·|· \{/, k);
    assert.doesNotMatch(v[0], /\bowner\b|\bshop\b/i, k);
  }
  for (const key of new Set([...js.matchAll(/t\('(tl\.[a-zA-Z0-9.]+)'/g)].map((m) => m[1]))) assert.ok(strings[key], `${key} has its wording`);
  for (const key of new Set([...html.matchAll(/data-i18n="(tl\.[a-zA-Z0-9.]+)"/g)].map((m) => m[1]))) assert.ok(strings[key], `${key} has its wording`);
});

test('the customer\'s proof shows its version number only once there is a second version (owner, 30 Nov)', () => {
  const src = read('js/proof-ui.js');
  assert.match(src, /\$\{Number\(proof\.version\) > 1 \? `<span class="proof-ver">/);
  assert.doesNotMatch(src, /\$\{proof\.version \? `<span class="proof-ver">/);
});
