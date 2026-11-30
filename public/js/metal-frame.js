/*
 * Metal calligraphy wall art (owner, 30 Nov 2026, via the CNC & Laser chat; docs/metal-calligraphy-plan.md): the
 * frame every design has, in the chosen shape, and the 4 mounting holes in it. Browser (window.POD_METAL_FRAME) and
 * Node (require), no dependencies.
 *
 * All sizes in mm, the panel W × H with its origin at the top left, y down. The frame is a band `bandMm` wide along
 * the panel's outline; the holes (Ø `holeMm`, for the standoff screws) sit in the middle of the band, so there is
 * solid metal all round them and they never land on the customer's lettering.
 *   rect   the panel's outline (corners rounded 4 mm); holes in the four corners;
 *   arch   straight sides and bottom, a half circle across the full width on top; holes in the bottom corners and
 *          on the arch at 45° either side of the top;
 *   round  a ring of diameter W at the bottom of the panel, the space above it (H − W) left open for a crown
 *          element such as «الله» (the traditional Ayat al-Kursi layout); holes at 45°, 135°, 225° and 315°.
 * framePath() gives the band with its holes as one SVG path (fill-rule evenodd), mapped by `s` (units per mm) and
 * `ox`, `oy`, so the same geometry serves the editor (canvas units), the workshop files and the 3D preview (mm).
 */
(function (root) {
  'use strict';

  const SHAPES = ['round', 'arch', 'rect'];
  // (Conservative, to suit most fibre-laser workshops and powder coating: the owner, 30 Nov.)
  const DEFAULTS = Object.freeze({ thicknessMm: 1.5, minLineMm: 2, minGapMm: 2, minHoleMm: 2, linkMm: 2.5, bandMm: 16, holeMm: 5, standoffMm: 20 });
  const RECT_RADIUS_MM = 4;

  /** The product's metal profile over the defaults. */
  const spec = (product) => ({ ...DEFAULTS, ...((product && product.metal) || {}) });
  const shapeOf = (id) => (SHAPES.includes(id) ? id : SHAPES[0]);

  /** The panel's size in mm for a size of the product: the side's print width (× the size's printScale) and its shape. */
  function panelMm(product, sizeId) {
    const side = product.sides[0];
    const size = product.sizes.find((z) => z.id === sizeId) || product.sizes[0];
    const W = side.printWidthIn * 25.4 * ((size && size.printScale) || 1);
    const H = (W * side.printArea.h) / side.printArea.w;
    return { W: Math.round(W * 100) / 100, H: Math.round(H * 100) / 100 };
  }

  /** The centres of the 4 holes, in mm, with their radius. */
  function holes(shape, W, H, m = DEFAULTS) {
    const b = m.bandMm / 2;
    const r = m.holeMm / 2;
    const at = (x, y) => ({ x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, r });
    if (shapeOf(shape) === 'rect') return [at(b, b), at(W - b, b), at(b, H - b), at(W - b, H - b)];
    if (shapeOf(shape) === 'arch') {
      const R = W / 2;
      const cy = Math.min(R, H);
      const mid = R - b;
      const d = mid * Math.SQRT1_2;
      return [at(R - d, cy - d), at(R + d, cy - d), at(b, H - b), at(W - b, H - b)];
    }
    const R = W / 2;
    const cy = H - R;
    const mid = R - b;
    const d = mid * Math.SQRT1_2;
    return [at(R - d, cy - d), at(R + d, cy - d), at(R - d, cy + d), at(R + d, cy + d)];
  }

  const f = (v) => String(Math.round(v * 1000) / 1000);

  /** The band with its holes as one SVG path (fill-rule evenodd); points mapped as (ox + x·s, oy + y·s). */
  function framePath(shape, W, H, m = DEFAULTS, { s = 1, ox = 0, oy = 0 } = {}) {
    const X = (x) => f(ox + x * s);
    const Y = (y) => f(oy + y * s);
    const L = (v) => f(v * s);
    const band = m.bandMm;
    const circle = (cx, cy, r) => `M${X(cx - r)} ${Y(cy)}A${L(r)} ${L(r)} 0 1 0 ${X(cx + r)} ${Y(cy)}A${L(r)} ${L(r)} 0 1 0 ${X(cx - r)} ${Y(cy)}Z`;
    let d = '';
    const sh = shapeOf(shape);
    if (sh === 'rect') {
      const rr = Math.min(RECT_RADIUS_MM, W / 2, H / 2);
      const a = `A${L(rr)} ${L(rr)} 0 0 1`;
      d += `M${X(rr)} ${Y(0)}H${X(W - rr)}${a} ${X(W)} ${Y(rr)}V${Y(H - rr)}${a} ${X(W - rr)} ${Y(H)}H${X(rr)}${a} ${X(0)} ${Y(H - rr)}V${Y(rr)}${a} ${X(rr)} ${Y(0)}Z`;
      d += `M${X(band)} ${Y(band)}H${X(W - band)}V${Y(H - band)}H${X(band)}Z`;
    } else if (sh === 'arch') {
      const R = W / 2;
      const cy = Math.min(R, H);
      const ri = R - band;
      d += `M${X(0)} ${Y(H)}V${Y(cy)}A${L(R)} ${L(R)} 0 0 1 ${X(W)} ${Y(cy)}V${Y(H)}Z`;
      d += `M${X(band)} ${Y(H - band)}V${Y(cy)}A${L(ri)} ${L(ri)} 0 0 1 ${X(W - band)} ${Y(cy)}V${Y(H - band)}Z`;
    } else {
      const R = W / 2;
      d += circle(R, H - R, R);
      d += circle(R, H - R, R - band);
    }
    for (const h of holes(sh, W, H, m)) d += circle(h.x, h.y, h.r);
    return d;
  }

  /** The frame as an SVG document in mm (black, evenodd): for the workshop files and the tests. */
  function frameSvg(shape, W, H, m = DEFAULTS) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${f(W)}mm" height="${f(H)}mm" viewBox="0 0 ${f(W)} ${f(H)}">`
      + `<path fill="#000000" fill-rule="evenodd" d="${framePath(shape, W, H, m)}"/></svg>`;
  }

  /**
   * Where the design sits inside the frame (mm): true when (x, y) is inside the band's inner edge, or, on a round
   * panel, in the open space above the ring.
   */
  function inside(shape, W, H, m, x, y) {
    const band = m.bandMm;
    const sh = shapeOf(shape);
    if (sh === 'rect') return x > band && x < W - band && y > band && y < H - band;
    const R = W / 2;
    if (sh === 'arch') {
      const cy = Math.min(R, H);
      if (x <= band || x >= W - band || y >= H - band) return false;
      return y >= cy || Math.hypot(x - R, y - cy) < R - band;
    }
    const cy = H - R;
    if (y < cy - R) return x >= 0 && x <= W && y >= 0;
    return Math.hypot(x - R, y - cy) < R - band || (y < cy && Math.hypot(x - R, y - cy) >= R);
  }

  const api = { SHAPES, DEFAULTS, spec, shapeOf, panelMm, holes, framePath, frameSvg, inside };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.POD_METAL_FRAME = api;
})(typeof window !== 'undefined' ? window : this);
