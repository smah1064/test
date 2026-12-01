'use strict';

// #117: the print position's label and what is saved for the printer are rounded the same way, to the nearest half
// centimetre with halves away from zero on both sides (2.25 cm left was «٢ سم» on screen and 2.5 cm saved).
const test = require('node:test');
const assert = require('node:assert');
const { offsetCm } = require('../src/app');
const { getProduct, printAreaFor } = require('../src/products');

test('the offset in cm: halves away from zero, left the same as right, as the editor shows it', () => {
  const product = getProduct('hoodie');
  const side = product.sides.find((s) => s.id === 'front');
  const sizeId = product.sizes[0].id;
  const u = printAreaFor(product, side.id, sizeId).w / (side.printWidthIn * 2.54);
  // The editor's own rounding (public/js/editor.js renderPlacement).
  const half = (v) => (Math.sign(v) * Math.round(Math.abs(v) * 2)) / 2 || 0;
  for (const cm of [0.25, 0.75, 1.25, 2.25, 2.6, 3.1]) {
    const dx = cm * u;
    const left = offsetCm(product, side, sizeId, { dx: -dx, dy: 0 });
    const right = offsetCm(product, side, sizeId, { dx, dy: 0 });
    assert.strictEqual(left.x, -right.x, `${cm} cm: ${left.x} / ${right.x}`);
    assert.strictEqual(right.x, half(dx / u), `${cm} cm: saved as shown`);
    assert.strictEqual(left.x, half(-dx / u));
  }
  assert.deepStrictEqual(offsetCm(product, side, sizeId, { dx: 0, dy: 0 }), { x: 0, y: 0 });
});

test('the half-centimetres the page showed are printed as shown, unless far from where the design really is', () => {
  const product = getProduct('hoodie');
  const side = product.sides.find((s) => s.id === 'front');
  const sizeId = product.sizes[0].id;
  const u = printAreaFor(product, side.id, sizeId).w / (side.printWidthIn * 2.54);
  // 2.25 cm measured here, «٢ سم» on the page (its own numbers a hair under): the 2 shown is what is printed.
  assert.deepStrictEqual(offsetCm(product, side, sizeId, { dx: -2.25 * u, dy: 0, cm: { x: -2, y: 0 } }), { x: -2, y: 0 });
  // A number that doesn't match where the design is: the server's own measure.
  assert.deepStrictEqual(offsetCm(product, side, sizeId, { dx: -2.25 * u, dy: 0, cm: { x: -9, y: 0 } }), { x: -2.5, y: 0 });
});
