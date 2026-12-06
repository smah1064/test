'use strict';

// #387 (Management, 6 Dec 2026): the topics a design can be about and what each panel opens on. Every clip-art id,
// product, font, stickers tab and ready-design group named in src/topics.js must exist, so nothing opens empty.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const T = require('../src/topics');
const assets = require('../src/assets');
const { PRODUCTS } = require('../src/products');

test('every clip-art id, product, font and stickers tab named exists', () => {
  const fontsCss = fs.readFileSync(path.join(__dirname, '..', 'public', 'fonts', 'fonts.css'), 'utf8');
  const stickers = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'stickers.js'), 'utf8');
  const ids = new Set(PRODUCTS.map((p) => p.id));
  for (const [k, v] of Object.entries(T.TOPICS)) {
    assert.ok(v.clipart.length >= 15, `${k}: ${v.clipart.length} items`);
    assert.strictEqual(new Set(v.clipart).size, v.clipart.length, `${k}: no repeats`);
    for (const id of v.clipart) assert.ok(assets.get(id), `${k}: ${id}`);
    for (const f of v.fonts) assert.ok(fontsCss.includes(`font-family: '${f}'`), `${k}: font ${f}`);
    if (v.sticker) assert.ok(stickers.includes(`id: '${v.sticker}'`), `${k}: stickers tab ${v.sticker}`);
    assert.ok(v.name.ar && v.name.en);
  }
  for (const [p, list] of Object.entries(T.PRODUCT_TOPICS)) {
    assert.ok(ids.has(p), `product ${p}`);
    for (const k of list) assert.ok(T.TOPICS[k], `${p}: topic ${k}`);
  }
});

test('the topics to open on: the design\'s own first, then where the customer came from, then the product\'s', () => {
  assert.deepStrictEqual(T.topicsFor({ product: 'invitations' }), ['wedding', 'birthday', 'baby', 'graduation']);
  assert.deepStrictEqual(T.topicsFor({ product: 'invitations', designCategory: 'birthday' }), ['birthday', 'wedding', 'baby', 'graduation']);
  assert.deepStrictEqual(T.topicsFor({ product: 'mug', designCategory: 'ramadan' }), ['ramadan']);
  assert.deepStrictEqual(T.topicsFor({ product: 'mug', designCategory: 'islamic' }), ['ramadan']);
  assert.deepStrictEqual(T.topicsFor({ product: 'tshirt', from: 'eid' }), ['eid']);
  assert.deepStrictEqual(T.topicsFor({ product: 'tshirt' }), [], 'a plain T-shirt opens as today');
  assert.deepStrictEqual(T.topicsFor({ product: 'bizcards' }), ['business']);
  assert.deepStrictEqual(T.topicsFor({ product: 'tshirt', from: 'nonsense' }), []);
});

test('the Arabic words find the wedding items the search missed', () => {
  const words = T.arabicWords();
  for (const w of ['دبل', 'عروسة', 'كتب كتاب', 'خطوبة', 'حنة', 'سبوع']) assert.ok(words[w], w);
  // Each word's English meanings find at least one item of the free sets.
  for (const [ar, en] of Object.entries(words)) {
    assert.ok(assets.search(en.split(' ')[0], { type: 'all' }).total > 0, `${ar} → ${en}`);
  }
  const pub = T.publicTopics();
  assert.deepStrictEqual(Object.keys(pub.topics), Object.keys(T.TOPICS));
  assert.ok(!('words' in pub.topics.wedding), 'the browser gets the sets, not the word list');
});
