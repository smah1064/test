'use strict';

// The server's metal checks (src/preflight.js): one piece, no thin parts, no narrow gaps, and the verses never changed.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { preflight } = require('../src/preflight');
const { getProduct } = require('../src/products');
const F = require('../public/js/metal-frame');
const pack = require('../src/library-packs/metal-calligraphy');

const product = getProduct('metalcalligraphy');
const SIDE = product.sides[0];
const WIN = SIDE.printWidthIn; // 60 cm
const HIN = (WIN * SIDE.printArea.h) / SIDE.printArea.w;
// A small test render: 1.575 px per mm (about 40 dpi); the check takes it to 2 px/mm itself.
const PXMM = 1.575;
const PW = Math.round(WIN * 25.4 * PXMM);
const PH = Math.round(HIN * 25.4 * PXMM);

const sideDef = { id: 'front', widthIn: WIN, heightIn: HIN, bleedIn: 0, widthPx: PW, heightPx: PH, dpi: 40 };
const design = { id: 'm1', productId: 'metalcalligraphy', process: 'lasercut', kind: 'product', sides: [sideDef] };

async function render(body) {
  const frame = F.framePath('round', WIN * 25.4, HIN * 25.4, F.spec(product), { s: PXMM });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${PW}" height="${PH}"><path fill-rule="evenodd" d="${frame}"/>${body}</svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}
const run = (files, d = design) => preflight(d, { product, readFile: async (n) => { if (!(n in files)) throw new Error('ENOENT'); return files[n]; } });
const ids = (r) => r.checks.map((c) => c.id);
const cx = PW / 2;
const cy = PH - PW / 2; // the ring's centre

test('one piece passes the metal checks', async () => {
  // A 6 mm bar across the ring, joined to it, and a dot joined to the bar.
  const body = `<rect x="${cx - 300 * PXMM}" y="${cy - 3 * PXMM}" width="${600 * PXMM}" height="${6 * PXMM}"/><circle cx="${cx}" cy="${cy - 10 * PXMM}" r="${8 * PXMM}"/>`;
  const r = await run({ 'front-print.png': await render(body) });
  const metal = r.checks.filter((c) => /^metal/.test(c.id));
  assert.deepStrictEqual(metal, [], JSON.stringify(metal));
});

test('two pieces fail metalPieces', async () => {
  const body = `<rect x="${cx - 300 * PXMM}" y="${cy - 3 * PXMM}" width="${600 * PXMM}" height="${6 * PXMM}"/><circle cx="${cx}" cy="${cy + 100 * PXMM}" r="${15 * PXMM}"/>`;
  const r = await run({ 'front-print.png': await render(body) });
  const c = r.checks.find((x) => x.id === 'metalPieces');
  assert.ok(c, ids(r).join());
  assert.strictEqual(c.level, 'fail');
  assert.strictEqual(c.params.n, 2);
  assert.strictEqual(r.status, 'fail');
});

test('a thin bar fails metalThin', async () => {
  const body = `<rect x="${cx - 300 * PXMM}" y="${cy - 0.5 * PXMM}" width="${600 * PXMM}" height="${1 * PXMM}"/>`;
  const r = await run({ 'front-print.png': await render(body) });
  const c = r.checks.find((x) => x.id === 'metalThin');
  assert.ok(c, ids(r).join());
  assert.strictEqual(c.level, 'fail');
  assert.ok(c.params.n >= 1);
});

test('at the limit: a 2.3 mm bar and a 2.3 mm gap pass (what the editor passed is never failed here; a 1 mm bar still fails, below)', async () => {
  const y0 = Math.round(cy);
  const bar = (mm, y) => `<rect x="${cx - 300 * PXMM}" y="${y}" width="${600 * PXMM}" height="${mm * PXMM}"/>`;
  // Two 10 mm bars 2.3 mm apart, joined to the ring at both ends, and a 2.3 mm bar across below them.
  const ok = await run({ 'front-print.png': await render(bar(10, y0 - 12.3 * PXMM) + bar(10, y0) + bar(2.3, y0 + 40 * PXMM)) });
  assert.deepStrictEqual(ok.checks.filter((c) => /^metal(Thin|Narrow)$/.test(c.id)), []);
});

test('a narrow gap fails metalNarrow', async () => {
  // Two 10 mm bars 2 px (1.3 mm) apart, both joined to the ring on the left, the slit open on the right.
  const y0 = Math.round(cy);
  const body = `<rect x="${cx - 300 * PXMM}" y="${y0 - 18}" width="${400 * PXMM}" height="16"/><rect x="${cx - 300 * PXMM}" y="${y0}" width="${400 * PXMM}" height="16"/>`;
  const r = await run({ 'front-print.png': await render(body) });
  const c = r.checks.find((x) => x.id === 'metalNarrow');
  assert.ok(c, ids(r).join());
  assert.strictEqual(c.level, 'fail');
});

test('a product without metal is not checked', async () => {
  const tee = getProduct('tshirt');
  const r = await preflight(design, { product: tee, readFile: async () => render('') });
  assert.ok(!ids(r).some((i) => /^metal/.test(i)));
});

// ---- The verses ----
const kursi = pack.designs.find((d) => d.id === 'metal-ayat-al-kursi');
const textObj = (text, extra = {}) => ({ type: 'textbox', text, lockLayer: true, visible: true, ...extra });
const kursiObjects = () => kursi.items.filter((i) => i.kind === 'text').map((i) => textObj(i.text));
const verseRun = (objects) => run({ 'front-print.png': null, 'editor.json': Buffer.from(JSON.stringify({ front: { objects } })) });
const verse = (r) => r.checks.filter((c) => c.id === 'metalVerse');
const { metalVerseChecks } = require('../src/preflight');
const verseOnly = (objects) => metalVerseChecks(design, async () => JSON.stringify({ front: { objects } }), product);

test('the exact Ayat al-Kursi, locked, in saved order, passes', async () => {
  assert.ok(kursi.items.length > 5);
  assert.deepStrictEqual(await verseOnly(kursiObjects()), []);
  // Phrases of remembrance, and the other verses, as the pack builds them.
  for (const d of pack.designs.filter((x) => x.items.every((i) => i.lock))) {
    assert.deepStrictEqual(await verseOnly(d.items.map((i) => textObj(i.text))), [], d.id);
  }
  // Groups and unlocked texts around it do not matter.
  const objs = [{ type: 'textbox', text: 'عائلة حسن' }, { type: 'group', objects: kursiObjects() }];
  assert.deepStrictEqual(await verseOnly(objs), []);
  const phrase = pack.designs.find((d) => d.id === 'metal-mashallah').items[0].text;
  assert.deepStrictEqual(await verseOnly([textObj(phrase)]), []);
});

test('a verse with one word removed, one word added or one mark changed fails metalVerse', async () => {
  const objs = kursiObjects();
  const last = objs.length - 1;
  const words = objs[last].text.split(' ');
  const mutate = (fn) => objs.map((o, i) => (i === last ? { ...o, text: fn(o.text, words) } : o));
  const bad = [
    mutate((t, w) => w.slice(0, -1).join(' ')), // one word fewer
    mutate((t) => `${t} الْعَظِيمُ`), // one word more
    mutate((t) => t.replace('ُ', '')), // one mark gone
    mutate((t) => t.replace(/َ/, 'ُ')), // a mark changed (fatha -> damma)
    objs.slice(1), // a whole line missing
    [objs[1], objs[0], ...objs.slice(2)], // lines out of order
  ];
  for (const o of bad) {
    const c = await verseOnly(o);
    assert.strictEqual(c.length, 1, JSON.stringify(o.map((x) => x.text).join(' ').slice(-30)));
    assert.deepStrictEqual([c[0].id, c[0].level, c[0].side], ['metalVerse', 'fail', 'front']);
  }
  // No Unicode normalising: the same letters in another composition do not pass.
  const alt = objs.map((o, i) => (i === last ? { ...o, text: o.text.normalize('NFD') } : o));
  const same = alt[last].text === objs[last].text;
  if (!same) assert.strictEqual((await verseOnly(alt)).length, 1);
});

test('through preflight: a changed verse is a fail, an exact one is not; unlocked texts are not checked', async () => {
  const files = (objects) => ({ 'front-print.png': null, 'editor.json': Buffer.from(JSON.stringify({ front: { objects } })) });
  const png = await render(`<rect x="${cx - 300 * PXMM}" y="${cy - 3 * PXMM}" width="${600 * PXMM}" height="${6 * PXMM}"/>`);
  const okObjs = kursiObjects();
  const ok = await run({ ...files(okObjs), 'front-print.png': png });
  assert.deepStrictEqual(verse(ok), []);
  const badObjs = okObjs.map((o, i) => (i === 3 ? { ...o, text: o.text.split(' ').slice(1).join(' ') } : o));
  const bad = await run({ ...files(badObjs), 'front-print.png': png });
  assert.strictEqual(verse(bad).length, 1);
  assert.strictEqual(bad.status, 'fail');
  const free = await run({ ...files([{ type: 'textbox', text: 'آية مكتوبة' }]), 'front-print.png': png });
  assert.deepStrictEqual(verse(free), []);
});
