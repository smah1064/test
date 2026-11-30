'use strict';
// One design moved to another product's print area (#97): sized by its own outline, not by the area it was started on.
const test = require('node:test');
const assert = require('node:assert');
const { box, fit } = require('../public/js/fit-design.js');

const MUG = { x: 50, y: 219, w: 400, h: 162 };
const TEE = { x: 165, y: 140, w: 171, h: 228 };
const CASE = { x: 160, y: 85, w: 180, h: 430, rx: 38 };
const POSTER = { x: 100, y: 100, w: 300, h: 400 };
// A design filling the given share of an area's limiting side, in its middle: two lines of text and a picture.
const design = (a, share = 0.9, aspect = 1.1) => {
  const h = Math.min(a.h * share, (a.w * share) / aspect);
  const w = h * aspect;
  const cx = a.x + a.w / 2;
  const cy = a.y + a.h / 2;
  return [
    { type: 'image', left: cx - w / 4, top: cy - h / 2, width: 200, height: 100, scaleX: (w / 2) / 200, scaleY: (h / 3) / 100, originX: 'left', originY: 'top' },
    { type: 'i-text', left: cx, top: cy, width: w / 2, height: h / 6, scaleX: 2, scaleY: 2, originX: 'center', originY: 'center' },
    { type: 'i-text', left: cx, top: cy + h / 3, width: w, height: h / 3, originX: 'center', originY: 'center' },
  ];
};
const near = (a, b, tol = 0.5) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test('the box round a side: every object, turned ones too; not the full-area background', () => {
  const b = box([{ type: 'rect', name: 'Background', left: 250, top: 300, width: 400, height: 162 }, { left: 100, top: 100, width: 50, height: 20, scaleX: 2, originX: 'left', originY: 'top' }, { left: 300, top: 300, width: 40, height: 10, angle: 90, originX: 'center', originY: 'center' }]);
  assert.deepStrictEqual({ x: b.x, y: b.y }, { x: 100, y: 100 });
  near(b.x + b.w, 305);
  near(b.y + b.h, 320);
  assert.strictEqual(box([]), null);
  assert.strictEqual(box([{ type: 'rect', name: 'Background', left: 0, top: 0, width: 9, height: 9 }]), null);
});

test('the same area in, the same design out', () => {
  const d = design(TEE);
  const out = fit(d, TEE, TEE);
  d.forEach((o, i) => { near(out[i].left, o.left, 1e-6); near(out[i].top, o.top, 1e-6); near(out[i].scaleX || 1, o.scaleX || 1, 1e-9); });
});

test('the size does not depend on the product the design was started on', () => {
  // The design filling 90% of each product's area: moved to the T-shirt, it fills 90% of the T-shirt's from any of them.
  const straight = box(design(TEE));
  for (const [name, from] of [['mug', MUG], ['phone case', CASE], ['poster', POSTER]]) {
    const b = box(fit(design(from), from, TEE));
    near(b.w, straight.w, 1);
    near(b.h, straight.h, 1);
    near(b.x + b.w / 2, TEE.x + TEE.w / 2, 1);
    assert.ok(b.x >= TEE.x - 0.01 && b.y >= TEE.y - 0.01 && b.x + b.w <= TEE.x + TEE.w + 0.01 && b.y + b.h <= TEE.y + TEE.h + 0.01, `${name}: inside the T-shirt's area`);
  }
  // (Area to area, as before: about a third of that from the mug.)
  const old = Math.min(TEE.w / MUG.w, TEE.h / MUG.h) * box(design(MUG)).w;
  assert.ok(old < straight.w * 0.5, 'the old rule shrank it');
});

test('there and back through any products: as at the start; never stretched', () => {
  const d = design(TEE, 0.6, 1.8);
  let cur = d;
  let area = TEE;
  for (const next of [MUG, CASE, POSTER, MUG, CASE, TEE]) { cur = fit(cur, area, next); area = next; }
  const a = box(d);
  const b = box(cur);
  near(b.w, a.w, 0.01);
  near(b.h, a.h, 0.01);
  near(b.x, a.x, 0.01);
  near(b.y, a.y, 0.01);
  for (const o of fit(d, TEE, MUG)) near((o.scaleX || 1) / (o.scaleY || 1), (d[0].scaleX && o.type === 'image') ? d[0].scaleX / d[0].scaleY : (o.scaleX || 1) / (o.scaleY || 1), 1e-9);
});

test('a small logo stays small and where it was; a full-area background fills the new area', () => {
  // A chest logo: a quarter of the T-shirt's width, top left.
  const logo = [{ type: 'rect', name: 'Background', left: 250, top: 254, width: TEE.w, height: TEE.h, originX: 'center', originY: 'center' }, { type: 'group', left: TEE.x + 10, top: TEE.y + 12, width: 100, height: 100, scaleX: 0.42, scaleY: 0.42, originX: 'left', originY: 'top' }];
  const out = fit(logo, TEE, POSTER);
  const b = box(out);
  near(b.w / POSTER.w, 42 / TEE.w, 0.01); // the same share of the area
  assert.ok(b.x - POSTER.x < POSTER.w * 0.15 && b.y - POSTER.y < POSTER.h * 0.15, 'still top left');
  assert.deepStrictEqual([out[0].width, out[0].height, out[0].left, out[0].top], [POSTER.w, POSTER.h, POSTER.x + POSTER.w / 2, POSTER.y + POSTER.h / 2]);
});
