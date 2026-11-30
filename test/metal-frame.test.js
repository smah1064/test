'use strict';

// Metal calligraphy wall art (owner, 30 Nov 2026; docs/metal-calligraphy-plan.md): the product and the frame every
// design has (public/js/metal-frame.js).
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { PRODUCTS } = require('../src/products');
const F = require('../public/js/metal-frame');
const laser = require('../src/laser');

const p = PRODUCTS.find((x) => x.id === 'metalcalligraphy');

test('the product: a hidden draft, cut in one piece of 1.5 mm steel, three finishes, two sizes of one shape, three frames', () => {
  assert.ok(p);
  assert.strictEqual(p.status, 'hidden');
  assert.strictEqual(p.category, 'laser');
  assert.strictEqual(p.process, 'lasercut');
  assert.deepStrictEqual({ ...p.laser }, { kind: 'cut', bridgeMm: 2, pieces: 'one' });
  assert.deepStrictEqual({ ...p.metal }, { thicknessMm: 1.5, minLineMm: 2, minGapMm: 2, minHoleMm: 2, linkMm: 2.5, bandMm: 16, holeMm: 5, standoffMm: 20 });
  assert.strictEqual(p.noExpress, true, 'no express delivery (the owner, 30 Nov)');
  assert.deepStrictEqual(p.colors.map((c) => c.id), ['black', 'gold', 'bronze']);
  assert.deepStrictEqual(p.sizes.map((s) => s.id), ['60x80', '75x100']);
  assert.deepStrictEqual(p.options.map((o) => o.id), ['shape']);
  assert.deepStrictEqual(p.options[0].choices.map((c) => c.id), F.SHAPES);
  assert.ok(p.options[0].choices.every((c) => c.price === 0));
  assert.match(p.description.ar, /1\.5 مم/);
  assert.ok(!PRODUCTS.some((x) => x.id === 'ayatalkursi'), 'the earlier ready-made draft is replaced');
  // Both sizes are the same 3 : 4 panel, so one design fits both.
  assert.deepStrictEqual(F.panelMm(p, '60x80'), { W: 600, H: 800 });
  assert.deepStrictEqual(F.panelMm(p, '75x100'), { W: 750, H: 1000 });
});

test('each frame is one piece with its 4 holes open and solid metal round them, at both sizes', async () => {
  const m = F.spec(p);
  for (const sizeId of ['60x80', '75x100']) {
    const { W, H } = F.panelMm(p, sizeId);
    for (const shape of F.SHAPES) {
      const ppm = 2;
      const svg = F.frameSvg(shape, W, H, m).replace(/width="[^"]+" height="[^"]+"/, `width="${W * ppm}" height="${H * ppm}"`);
      const png = await sharp(Buffer.from(svg)).png().toBuffer();
      const r = await laser.cutReport(png, { widthMm: W, heightMm: H });
      assert.strictEqual(r.pieces, 1, `${shape} ${sizeId}: one piece`);
      const { data, info } = await sharp(png).ensureAlpha().extractChannel('alpha').raw().toBuffer({ resolveWithObject: true });
      const at = (x, y) => data[Math.round(y * ppm) * info.width + Math.round(x * ppm)];
      const hs = F.holes(shape, W, H, m);
      assert.strictEqual(hs.length, 4);
      for (const h of hs) {
        assert.strictEqual(at(h.x, h.y), 0, `${shape} ${sizeId}: the hole at ${h.x},${h.y} is open`);
        // Metal on both sides of the hole, across the band (a quarter of the band out from the hole's edge).
        const ring = h.r + (m.bandMm / 2 - h.r) / 2;
        const solid = [[ring, 0], [-ring, 0], [0, ring], [0, -ring]].filter(([dx, dy]) => at(h.x + dx, h.y + dy) > 200).length;
        assert.ok(solid >= 2, `${shape} ${sizeId}: metal round the hole at ${h.x},${h.y}`);
      }
      // The middle of the panel is open (the lettering goes there).
      assert.strictEqual(at(W / 2, H * 0.6), 0, `${shape}: open inside`);
    }
  }
});

test('the frame path maps to the editor\'s units, and the inside test follows the shape', () => {
  const d = F.framePath('rect', 600, 800, F.DEFAULTS, { s: 0.5, ox: 85, oy: 50 });
  assert.match(d, /^M87 50H/, 'mapped by s and the offset');
  assert.ok(F.inside('rect', 600, 800, F.DEFAULTS, 300, 400));
  assert.ok(!F.inside('rect', 600, 800, F.DEFAULTS, 5, 400), 'on the band');
  assert.ok(F.inside('round', 600, 800, F.DEFAULTS, 300, 100), 'the crown space above the ring');
  assert.ok(!F.inside('round', 600, 800, F.DEFAULTS, 300, 795), 'below the ring\'s inner edge');
  assert.ok(F.inside('arch', 600, 800, F.DEFAULTS, 300, 50), 'under the top of the arch');
  assert.ok(!F.inside('arch', 600, 800, F.DEFAULTS, 20, 20), 'outside the arch\'s corner');
  assert.strictEqual(F.shapeOf('nope'), 'round');
});
