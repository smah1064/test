'use strict';

// The lanterns' own editor tools (owner, 29 Nov 2026, via the CNC & Laser chat): logo files but no photos, no AI help,
// only the one-tone stickers drawn for engraving, no general starting designs; the logo-or-photo rule
// (public/js/logo-check.js) and the server's photoNotAllowed check.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { PRODUCTS } = require('../src/products');
const fs = require('fs');
const sharp = require('sharp');
const { preflight } = require('../src/preflight');
const { logoColours, PHOTO_SHADES } = require('../public/js/logo-check');

global.window = global.window || {};
require(path.join(__dirname, '../public/js/stickers.js'));
const SK = global.window.POD_STICKERS;

const LANTERNS = PRODUCTS.filter((p) => p.model && p.model.type === 'lantern');
const ENGRAVE = SK.STICKERS.filter((s) => s.cat === 'engrave');

test('every lantern: logo files but no photos, no AI, engraving stickers only, no general starting designs', () => {
  assert.deepStrictEqual(LANTERNS.map((p) => p.id).sort(), ['arabesquelantern', 'familyfanous', 'mashrabiyalantern', 'mihrablantern']);
  for (const p of LANTERNS) assert.deepStrictEqual({ ...p.tools }, { upload: 'logo', ai: false, stickers: 'engrave', basics: false }, p.id);
  // No other product is touched (but the metal calligraphy, 30 Nov, which takes the same tools: its own test).
  assert.deepStrictEqual(PRODUCTS.filter((p) => p.tools && p.id !== 'metalcalligraphy').map((p) => p.id).sort(), LANTERNS.map((p) => p.id).sort());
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

// Pictures as the editor would hold them: an SVG drawn to pixels, and a product photo.
const rgba = async (input, opts) => (await sharp(input, opts).resize(1000, 1000, { fit: 'inside' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true })).data;
const pngUrl = async (input) => `data:image/png;base64,${(await sharp(input).resize(1000, 1000, { fit: 'inside' }).png().toBuffer()).toString('base64')}`;
const PHOTO = path.join(__dirname, '../public/img/lifestyle/mug.webp');
const svg = (body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400">${body}</svg>`);
const ONE = svg('<circle cx="200" cy="200" r="150" fill="#1b2a4a"/><text x="380" y="260" font-size="160" font-family="sans-serif" fill="#1b2a4a">LOGO</text>');
const TWO = svg('<circle cx="200" cy="200" r="150" fill="#e03131"/><rect x="420" y="60" width="300" height="280" fill="#1c7ed6"/>');
const GRADIENT = svg('<defs><linearGradient id="g"><stop offset="0" stop-color="#e03131"/><stop offset="1" stop-color="#1c7ed6"/></linearGradient></defs><rect x="20" y="20" width="760" height="360" rx="40" fill="url(#g)"/>');

test('logo or photo: a drawing is a logo (its colours counted), a photo is a photo', async () => {
  const one = logoColours(await rgba(ONE));
  assert.strictEqual(one.photo, false);
  assert.strictEqual(one.colours, 1, 'one colour');
  assert.strictEqual(logoColours(await rgba(TWO)).colours, 2, 'two colours');
  assert.strictEqual(logoColours(await rgba(GRADIENT)).photo, false, 'a gradient logo is still a logo');
  assert.strictEqual(logoColours(await rgba(Buffer.from(ENGRAVE[0].svg.replace('width="100" height="100"', 'width="800" height="800"')))).colours, 1);
  // Black on white is one tone (white is not engraved).
  assert.strictEqual(logoColours(await rgba(svg('<rect width="800" height="400" fill="#fff"/><circle cx="400" cy="200" r="150" fill="#000"/>'))).colours, 1);
  // Every product photo of the shop is a photo.
  const dir = path.join(__dirname, '../public/img/lifestyle');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.webp'))) {
    const r = logoColours(await rgba(path.join(dir, f)));
    assert.ok(r.photo, `${f}: ${r.shades} shades, over ${PHOTO_SHADES}`);
  }
  assert.deepStrictEqual(logoColours(new Uint8Array(0)), { opaque: 0, shades: 0, photo: false, colours: 0 });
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

test('server: a photo on a lantern sends it to the shop to look at (photoNotAllowed); logos, text and stickers are fine', async () => {
  const lantern = PRODUCTS.find((p) => p.id === 'mashrabiyalantern');
  const text = { type: 'i-text', text: 'سارة' };
  const photo = { type: 'image', src: await pngUrl(PHOTO) };
  const logo = { type: 'image', logoFile: true, src: await pngUrl(ONE) };
  assert.strictEqual(await photoCheck(lantern, [text, logo, { type: 'group', name: 'sticker:eng-heart', objects: [{ type: 'path' }] }]), undefined, 'a logo, text and a sticker');
  const c = await photoCheck(lantern, [text, logo, photo, { type: 'group', objects: [{ type: 'image', src: photo.src }] }]);
  assert.deepStrictEqual(c, { id: 'photoNotAllowed', level: 'fail', side: 'front', params: { count: 2 } }, 'a photo inside a group counts too');
  // Marked as a logo but a photo (an older editor, or sent by hand): read, and counted.
  assert.strictEqual((await photoCheck(lantern, [{ ...photo, logoFile: true }])).params.count, 1);
  assert.strictEqual((await photoCheck(lantern, [{ type: 'image', logoFile: true, src: '/uploads/x.png' }])).params.count, 1, 'a picture that cannot be read counts');
  assert.strictEqual(await photoCheck(lantern, [text, { ...photo, visible: false }]), undefined, 'a hidden photo is not printed');
  assert.strictEqual(await photoCheck(PRODUCTS.find((p) => p.id === 'tshirt'), [photo]), undefined, 'a T-shirt takes photos');
  // A product taking no pictures at all (`upload: false`) counts logos too.
  assert.strictEqual((await photoCheck({ ...lantern, tools: { upload: false } }, [logo])).params.count, 1);
});
