'use strict';

// Ayat al-Kursi metal wall art (owner, 30 Nov 2026, via the CNC & Laser chat): a draft product sold as it is
// (`blank: true`), laser cut from steel sheet, in three sizes and six finishes.
const test = require('node:test');
const assert = require('node:assert');
const { PRODUCTS } = require('../src/products');

const p = PRODUCTS.find((x) => x.id === 'ayatalkursi');

test('a hidden draft, sold as it is, in the laser category, made by cutting', () => {
  assert.ok(p, 'the product');
  assert.strictEqual(p.status, 'hidden', 'a draft until the owner shows it');
  assert.strictEqual(p.blank, true);
  assert.strictEqual(p.category, 'laser');
  assert.deepStrictEqual(p.name, { en: 'Ayat al-Kursi Metal Wall Art', ar: 'لوحة آية الكرسي معدن' });
  assert.match(p.description.ar, /آية الكرسي/);
  assert.ok(p.blankNote && p.blankNote.en && p.blankNote.ar, 'its own words on the product page');
  assert.strictEqual(p.process, 'lasercut');
  assert.strictEqual(p.model.no3d, true);
});

test('three sizes (as the owner\'s reference: 49 × 63, 70 × 90, 90 × 115 cm), each dearer; six finishes', () => {
  assert.deepStrictEqual(p.sizes.map((s) => s.id), ['63', '90', '115']);
  assert.deepStrictEqual(p.sizes.map((s) => s.label.en), ['49 × 63 cm', '70 × 90 cm', '90 × 115 cm']);
  const prices = p.sizes.map((s) => p.basePrice + s.surcharge);
  assert.ok(prices[0] < prices[1] && prices[1] < prices[2], prices.join(' < '));
  assert.deepStrictEqual(p.colors.map((c) => c.id), ['silver', 'gold', 'black', 'goldsilver', 'silvergold', 'goldblack']);
  for (const c of p.colors) {
    assert.match(c.hex, /^#[0-9a-f]{6}$/);
    assert.ok(c.name.en && /[؀-ۿ]/.test(c.name.ar), c.id);
  }
  assert.strictEqual(new Set(p.colors.map((c) => c.hex)).size, p.colors.length, 'each finish its own swatch colour');
});

test('its picture is the layout\'s outline only: no lettering (the artwork is still to come, never a competitor\'s)', () => {
  const svg = p.sides[0].svg;
  assert.match(svg, /^<svg [^>]*viewBox="0 0 500 600"/);
  assert.doesNotMatch(svg, /<text|<image|href=/);
  assert.match(svg, /\{\{C\}\}/, 'drawn in the chosen finish');
});
