/* One design moved from one product's print area to another's (the editor's product switch and «نفس التصميم على منتجات
 * تانية», #73 / #97).
 *
 * The design is sized by its own outline, never by the print area it was started on: fitting area to area made the
 * size depend on the first product (a design started on the mug, whose area is wide and short, came out at about a
 * third of its size on a T-shirt, and about half when started on the phone case. UI/UX test, 30 Nov 2026: #97).
 *
 * The rule, for one side:
 *  - the outline is the box round all its objects (a full-area «Background» fill is not part of it: it fills the new
 *    area as before);
 *  - how much of the area the customer made it fill is kept: the larger of "its width over the area's width" and "its
 *    height over the area's height" is the same on the new product (a design filling the mug fills the T-shirt; a small
 *    chest logo stays a small logo). Proportions are kept: nothing is ever stretched;
 *  - it sits at the same place in the area (the middle stays the middle, the top the top), moved inside the area when
 *    it was inside before and would stick out.
 * The same area in, the same design out.
 *
 *   box(objects)              -> { x, y, w, h } or null (nothing to place)
 *   fit(objects, from, to)    -> the objects for the area `to` ({ x, y, w, h, rx? })
 *
 * Objects are the editor's saved ones (Fabric JSON: left, top, width, height, scaleX, scaleY, angle, originX, originY).
 * Shared by the browser (js/editor.js, js/more-products.js) and the tests, like js/amount-text.js.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.POD_FIT = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const isBackground = (o) => Boolean(o) && o.name === 'Background' && o.type === 'rect';
  const ORIGIN = { left: -0.5, center: 0, right: 0.5, top: -0.5, bottom: 0.5 };

  /** One object's box on the canvas, its turn counted. */
  function boxOf(o) {
    const w = Math.abs((Number(o.width) || 0) * (o.scaleX == null ? 1 : Number(o.scaleX)));
    const h = Math.abs((Number(o.height) || 0) * (o.scaleY == null ? 1 : Number(o.scaleY)));
    const a = ((Number(o.angle) || 0) * Math.PI) / 180;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    // (left / top is the origin point: the middle is half a size away from it, turned with the object.)
    const ox = -(ORIGIN[o.originX] == null ? -0.5 : ORIGIN[o.originX]) * w;
    const oy = -(ORIGIN[o.originY] == null ? -0.5 : ORIGIN[o.originY]) * h;
    const cx = (Number(o.left) || 0) + ox * cos - oy * sin;
    const cy = (Number(o.top) || 0) + ox * sin + oy * cos;
    const bw = Math.abs(w * cos) + Math.abs(h * sin);
    const bh = Math.abs(w * sin) + Math.abs(h * cos);
    return { x: cx - bw / 2, y: cy - bh / 2, w: bw, h: bh };
  }

  /** The box round every object of a side (not its full-area background), or null. */
  function box(objects) {
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const o of objects || []) {
      if (!o || isBackground(o)) continue;
      const b = boxOf(o);
      if (!(b.w > 0) && !(b.h > 0)) continue;
      x0 = Math.min(x0, b.x);
      y0 = Math.min(y0, b.y);
      x1 = Math.max(x1, b.x + b.w);
      y1 = Math.max(y1, b.y + b.h);
    }
    if (!(x1 > x0) && !(y1 > y0)) return null;
    return { x: x0, y: y0, w: Math.max(0, x1 - x0), h: Math.max(0, y1 - y0) };
  }

  const background = (o, to) => ({ ...o, left: to.x + to.w / 2, top: to.y + to.h / 2, width: to.w, height: to.h, scaleX: 1, scaleY: 1, angle: 0, rx: to.rx || 0, ry: to.rx || 0 });

  function fit(objects, from, to) {
    const list = objects || [];
    const b = box(list);
    if (!b || !from || !to || !(from.w > 0) || !(from.h > 0) || !(to.w > 0) || !(to.h > 0)) {
      return list.map((o) => (isBackground(o) && to ? background(o, to) : { ...o }));
    }
    // How much of its area the design fills, by the side that fills more.
    const fill = Math.max(b.w / from.w, b.h / from.h);
    const s = Math.min((fill * to.w) / (b.w || 1e-9), (fill * to.h) / (b.h || 1e-9));
    const bcx = b.x + b.w / 2;
    const bcy = b.y + b.h / 2;
    // The same place in the area.
    let cx = to.x + ((bcx - from.x) / from.w) * to.w;
    let cy = to.y + ((bcy - from.y) / from.h) * to.h;
    const EPS = 0.01;
    const wasInside = b.x >= from.x - EPS && b.y >= from.y - EPS && b.x + b.w <= from.x + from.w + EPS && b.y + b.h <= from.y + from.h + EPS;
    if (wasInside) {
      const w = b.w * s;
      const h = b.h * s;
      cx = w <= to.w ? Math.min(Math.max(cx, to.x + w / 2), to.x + to.w - w / 2) : to.x + to.w / 2;
      cy = h <= to.h ? Math.min(Math.max(cy, to.y + h / 2), to.y + to.h - h / 2) : to.y + to.h / 2;
    }
    return list.map((o) => (isBackground(o)
      ? background(o, to)
      : { ...o, left: cx + ((Number(o.left) || 0) - bcx) * s, top: cy + ((Number(o.top) || 0) - bcy) * s, scaleX: (o.scaleX == null ? 1 : o.scaleX) * s, scaleY: (o.scaleY == null ? 1 : o.scaleY) * s }));
  }

  return { box, fit };
});
