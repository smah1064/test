'use strict';

// The lanterns' own editor tools (owner, 29 Nov 2026, via the CNC & Laser chat): no photos, no AI help, only the
// one-tone stickers drawn for engraving, no general starting designs; and the server's photoNotAllowed check.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { PRODUCTS } = require('../src/products');
const { preflight } = require('../src/preflight');

global.window = global.window || {};
require(path.join(__dirname, '../public/js/stickers.js'));
const SK = global.window.POD_STICKERS;

const LANTERNS = PRODUCTS.filter((p) => p.model && p.model.type === 'lantern');
const ENGRAVE = SK.STICKERS.filter((s) => s.cat === 'engrave');

test('every lantern: no photos, no AI, engraving stickers only, no general starting designs', () => {
  assert.deepStrictEqual(LANTERNS.map((p) => p.id).sort(), ['arabesquelantern', 'familyfanous', 'mashrabiyalantern', 'mihrablantern']);
  for (const p of LANTERNS) assert.deepStrictEqual({ ...p.tools }, { upload: false, ai: false, stickers: 'engrave', basics: false }, p.id);
  // No other product is touched.
  assert.deepStrictEqual(PRODUCTS.filter((p) => p.tools).map((p) => p.id).sort(), LANTERNS.map((p) => p.id).sort());
});

test('a lantern is offered only the ten engraving stickers; a T-shirt all of them', () => {
  const lantern = SK.forProduct(LANTERNS[0]);
  assert.deepStrictEqual(lantern.categories.map((c) => c.id), ['engrave']);
  assert.deepStrictEqual(lantern.stickers.map((s) => s.id), ENGRAVE.map((s) => s.id));
  assert.strictEqual(ENGRAVE.length, 10);
  const shirt = SK.forProduct(PRODUCTS.find((p) => p.id === 'tshirt'));
  assert.strictEqual(shirt.stickers.length, SK.STICKERS.length);
  assert.strictEqual(shirt.categories.length, SK.CATEGORIES.length);
  assert.strictEqual(SK.engraveOnly(LANTERNS[0]), true);
  assert.strictEqual(SK.engraveOnly(null), false);
});

test('the engraving stickers: one colour, lines thick enough to engrave, names in both languages, unique ids', () => {
  const ids = new Set(SK.STICKERS.map((s) => s.id));
  assert.strictEqual(ids.size, SK.STICKERS.length, 'unique ids');
  for (const s of ENGRAVE) {
    assert.match(s.id, /^eng-[a-z0-9-]+$/);
    assert.ok(s.name.en && /[؀-ۿ]/.test(s.name.ar), s.id);
    const colours = new Set([...s.svg.matchAll(/(?:fill|stroke)="([^"]+)"/g)].map((m) => m[1].toLowerCase()).filter((c) => c !== 'none'));
    assert.deepStrictEqual([...colours], ['#5c3d0e'], `${s.id}: one colour`);
    for (const m of s.svg.matchAll(/stroke-width="([\d.]+)"/g)) assert.ok(Number(m[1]) >= 5, `${s.id}: line ${m[1]} is at least 5 units (about 1 mm on a plaque)`);
    assert.doesNotMatch(s.svg, /<image|href=|<text/, `${s.id}: drawn shapes only`);
  }
});

// A saved design whose layout (editor.json) holds the given objects on the front.
const designWith = (objects) => ({
  design: { id: 'd1', productId: 'x', sides: [{ id: 'front', file: 'front.png' }] },
  readFile: (name) => {
    if (name === 'editor.json') return Buffer.from(JSON.stringify({ front: { objects } }));
    throw new Error('no file');
  },
});
const photoCheck = async (product, objects) => {
  const { design, readFile } = designWith(objects);
  return (await preflight(design, { readFile, product })).checks.find((c) => c.id === 'photoNotAllowed');
};

test('server: a photo on a lantern sends it to the shop to look at (photoNotAllowed); a T-shirt or a text-only lantern is fine', async () => {
  const lantern = PRODUCTS.find((p) => p.id === 'mashrabiyalantern');
  const text = { type: 'i-text', text: 'سارة' };
  const photo = { type: 'image', src: 'data:image/png;base64,AAAA' };
  const c = await photoCheck(lantern, [text, photo, { type: 'group', objects: [{ type: 'image' }] }]);
  assert.deepStrictEqual(c, { id: 'photoNotAllowed', level: 'fail', side: 'front', params: { count: 2 } }, 'a photo inside a group counts');
  assert.strictEqual(await photoCheck(lantern, [text, { type: 'group', name: 'sticker:eng-heart', objects: [{ type: 'path' }] }]), undefined, 'text and stickers are fine');
  assert.strictEqual(await photoCheck(lantern, [text, { ...photo, visible: false }]), undefined, 'a hidden photo is not printed');
  assert.strictEqual(await photoCheck(PRODUCTS.find((p) => p.id === 'tshirt'), [photo]), undefined, 'a T-shirt takes photos');
});
