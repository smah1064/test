'use strict';
// Issue #11: the Family Fanous / Arabesque lantern jobs offered a "cut lines" SVG that held nothing (their name
// plaque is cut from the workshop's own drawings, docs/lanterns/). laser.hasCutLines tells whether a product's
// laser settings give any cut line, so the job offers (and serves) the cut file only when there is one.
// Checked against the file itself: for every laser product, hasCutLines is true exactly when cutSvg of a sample
// design draws a path.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const laser = require('../src/laser');
const { PRODUCTS } = require('../src/products');

const sample = () => sharp({ create: { width: 240, height: 160, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="160"><rect x="60" y="40" width="120" height="80" fill="#000"/></svg>'), left: 0, top: 0 }])
  .png().toBuffer();

test('hasCutLines: the lanterns have nothing to cut, the plaque and cut products do', () => {
  assert.strictEqual(typeof laser.hasCutLines, 'function');
  const by = (id) => PRODUCTS.find((p) => p.id === id).laser;
  assert.strictEqual(laser.hasCutLines(by('familyfanous')), false);
  assert.strictEqual(laser.hasCutLines(by('arabesquelantern')), false);
  assert.strictEqual(laser.hasCutLines(by('engrplaque')), true); // rounded board
  assert.strictEqual(laser.hasCutLines({ kind: 'engrave', cut: 'arch' }), true);
  assert.strictEqual(laser.hasCutLines({ kind: 'engrave', cut: 'rect' }), true);
  assert.strictEqual(laser.hasCutLines({ kind: 'cut', pieces: 'one' }), true);
  assert.strictEqual(laser.hasCutLines(null), false);
  assert.strictEqual(laser.hasCutLines({ kind: 'engrave' }), false);
});

test('hasCutLines agrees with the cut file of every laser product', async () => {
  const png = await sample();
  const products = PRODUCTS.filter((p) => p.laser);
  assert.ok(products.length > 10);
  const wrong = [];
  for (const p of products) {
    const svg = await laser.cutSvg(png, { widthMm: 60, heightMm: 40, laser: p.laser });
    const drawn = /<path /.test(svg);
    if (drawn !== laser.hasCutLines(p.laser)) wrong.push(`${p.id}: file has paths ${drawn}, hasCutLines ${laser.hasCutLines(p.laser)}`);
  }
  assert.deepStrictEqual(wrong, []);
});
