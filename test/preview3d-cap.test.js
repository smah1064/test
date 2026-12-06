'use strict';

// The cap's 3D model (public/js/preview3d-cap.js). It used to be the cap's photo on a thin card, which turned into a
// flat dark sliver standing on edge whenever the view looked at it from the side (owner's report, 30 Nov 2026).
// The model has a real crown (as deep as it is wide), a visor in front, and the design wrapped on the front panels.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

// A browser ES module with no imports: loaded as a data: URL so node treats it as a module without a warning.
const SRC = fs.readFileSync(path.join(__dirname, '../public/js/preview3d-cap.js'), 'utf8');
const load = () => import(`data:text/javascript;base64,${Buffer.from(SRC).toString('base64')}`);
const near = (a, b, eps, what = '') => assert.ok(Math.abs(a - b) <= eps, `${what} ${a} ≉ ${b}`);

/** The bounding box of a point function sampled over a grid. */
function box(fn, nu = 120, nv = 60) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      const p = fn(i / nu, j / nv);
      for (let k = 0; k < 3; k++) {
        min[k] = Math.min(min[k], p[k]);
        max[k] = Math.max(max[k], p[k]);
      }
    }
  }
  return { min, max, size: max.map((x, k) => x - min[k]) };
}

test('the cap is modelled in 3D, not shown as a flat card', () => {
  const { PRODUCTS } = require('../src/products');
  const cap = PRODUCTS.find((p) => p.id === 'cap');
  assert.strictEqual(cap.model.shape, 'cap');
  const viewer = fs.readFileSync(path.join(__dirname, '../public/js/preview3d.js'), 'utf8');
  assert.match(viewer, /m\.shape === 'cap'\) obj = buildCap\(/, 'the 3D viewer builds the cap with its own model');
});

test('the crown has real width, depth and height (a head-sized dome), front at +z', async () => {
  const C = await load();
  const c = C.CAP;
  const b = box((u, v) => C.crownPoint(u * 2 * Math.PI - Math.PI, v));
  near(b.size[0], 2 * c.rx, 1e-3, 'width');
  near(b.size[2], 2 * c.rz, 1e-3, 'depth');
  near(b.size[1], c.height, 1e-3, 'height');
  // A head 54–60 cm round: the base's perimeter.
  let per = 0;
  let prev = C.crownPoint(-Math.PI, 0);
  for (let i = 1; i <= 720; i++) {
    const p = C.crownPoint(-Math.PI + (i / 720) * 2 * Math.PI, 0);
    per += Math.hypot(p[0] - prev[0], p[2] - prev[2]);
    prev = p;
  }
  assert.ok(per * 2.54 > 54 && per * 2.54 < 60, `round the head: ${(per * 2.54).toFixed(1)} cm`);
  // Nothing flat: the smallest of the three sizes is still more than half the biggest.
  assert.ok(Math.min(...b.size) > 0.5 * Math.max(...b.size), `proportions ${b.size.map((x) => x.toFixed(2))}`);
  // The top is the highest point, the front panel faces +z.
  near(C.crownPoint(0, 1)[1], c.height, 1e-9);
  assert.ok(C.crownPoint(0, 0.3)[2] > 0 && C.crownPoint(Math.PI, 0.3)[2] < 0);
});

test('the visor reaches out in front of the crown, starts at its base and curves down', async () => {
  const C = await load();
  const c = C.CAP;
  const b = box((s, t) => C.visorPoint(s * 2 - 1, t));
  near(b.max[2], c.rz + c.visorLength, 0.05, 'reaches visorLength beyond the front');
  assert.ok(b.min[2] > 0, 'all of it in front of the middle of the crown');
  assert.ok(b.size[0] > 1.6 * c.rx, `about as wide as the crown (${b.size[0].toFixed(2)})`);
  // The inner edge is on the crown's base (y = 0), just inside it.
  for (const s of [-0.9, -0.5, 0, 0.5, 0.9]) {
    const p = C.visorPoint(s, 0);
    near(p[1], 0, 1e-9, 'inner edge height');
    const q = C.crownPoint(s * c.visorSpan, 0);
    assert.ok(Math.hypot(p[0] - q[0], p[2] - q[2]) < 0.08, 'inner edge on the crown');
  }
  // Curved: the middle of its edge dips a little, the sides more (relative to where they start).
  const tip = C.visorPoint(0, 1);
  const side = C.visorPoint(0.7, 1);
  assert.ok(tip[1] < -0.2 && tip[1] > -1.2, `the tip tips down (${tip[1].toFixed(2)})`);
  assert.ok(side[1] / Math.hypot(side[0] - C.visorPoint(0.7, 0)[0], side[2] - C.visorPoint(0.7, 0)[2]) < tip[1] / c.visorLength, 'the sides bend down more');
});

test('the design is wrapped on the front panels at its real size, centred, above the visor', async () => {
  const C = await load();
  const c = C.CAP;
  const tables = C.capTables(c);
  const pw = 4.5;
  const ph = 3.15; // the cap's print area: 4.5 in wide, 120 × 84 in the mockup
  const mid = C.designCentre(ph, c, tables);
  assert.ok(mid - ph / 2 >= 0.35 - 1e-9, 'its bottom above the visor seam');
  assert.ok(mid + ph / 2 <= tables.mer[tables.N] - 0.6 + 1e-9, 'its top below the button');
  // Its centre line runs up the middle of the front; its height measured along the cloth is its print height.
  const [t0] = C.designPoint(0, mid, c, tables);
  near(t0, 0, 1e-9, 'centred at the front');
  const arc = (b0, b1) => {
    let len = 0;
    let prev = C.crownPoint(...C.designPoint(0, b0, c, tables), c);
    for (let i = 1; i <= 200; i++) {
      const p = C.crownPoint(...C.designPoint(0, b0 + ((b1 - b0) * i) / 200, c, tables), c);
      len += Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]);
      prev = p;
    }
    return len;
  };
  near(arc(mid - ph / 2, mid + ph / 2), ph, 0.02, 'height along the cloth');
  // Its width, measured round the crown at each height, is the print width; left and right are mirror images.
  for (const b of [mid - ph / 2, mid, mid + ph / 2]) {
    const [tl, v] = C.designPoint(-pw / 2, b, c, tables);
    const [tr] = C.designPoint(pw / 2, b, c, tables);
    near(tl, -tr, 1e-9, 'symmetric');
    let len = 0;
    let prev = C.crownPoint(tl, v, c);
    for (let i = 1; i <= 200; i++) {
      const p = C.crownPoint(tl + ((tr - tl) * i) / 200, v, c);
      len += Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]);
      prev = p;
    }
    near(len, pw, 0.03, `width round the crown at ${b.toFixed(2)} in`);
    assert.ok(Math.abs(tr) < Math.PI / 2, 'stays on the front half');
  }
});

test('the back opening is at the back, above the strap; the front is whole', async () => {
  const C = await load();
  assert.strictEqual(C.inOpening(Math.PI, 0.15), true);
  assert.strictEqual(C.inOpening(-Math.PI + 0.1, 0.15), true);
  assert.strictEqual(C.inOpening(Math.PI, 0.01), false, 'the strap');
  assert.strictEqual(C.inOpening(Math.PI, 0.6), false, 'above the arch');
  assert.strictEqual(C.inOpening(0, 0.15), false, 'the front');
  assert.strictEqual(C.inOpening(Math.PI / 2, 0.15), false, 'the sides');
});
