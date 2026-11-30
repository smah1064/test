/*
 * Metal calligraphy wall art: the rules a design must meet to be cut from ONE piece of 1.5 mm steel
 * (docs/metal-calligraphy-plan.md). One module for the browser (window.POD_METAL_RULES) and the server (require):
 * the editor uses it to show the problems and to draw the links, src/preflight.js to check every order again.
 * No dependencies; plain typed-array code on a mask.
 *
 * A mask is a Uint8Array of w × h pixels, 1 = metal, 0 = empty, rendered at `ppm` pixels per mm.
 *
 * Pixel tolerance: every width test is made on pixel centres, so it is good to about one pixel (0.5 mm at 2 px/mm):
 * a bar `minLineMm` wide passes, one that is a pixel narrower may pass too. Render at 2 px/mm or more.
 */
(function (root) {
  'use strict';

  // The defaults are those of public/js/metal-frame.js (kept here too, so this file has no dependencies).
  const DEFAULTS = Object.freeze({ minLineMm: 2, minGapMm: 2, minHoleMm: 2, linkMm: 2.5 });
  const INF = 1e6;
  const BIG_PIECE_MM = 40; // a piece larger than this square must be held by two links ...
  const LINK_APART_MM = 30; // ... at least this far apart
  const CELL_MM = 3; // candidate links are kept per pair of pieces and per cell of this size
  const MIN_THIN_MM2 = 0.5; // thin blobs under this area are ignored (corners, anti-aliasing)
  const MIN_NARROW_MM2 = 4; // narrow-gap blobs under this area are ignored (the sharp tip of a counter, the corner where a bar meets a letter)

  const num = (v, d) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : d);

  /**
   * Connected pieces of metal, 4-connected (pixels that touch only at a corner are separate pieces, as
   * public/js/trace.js counts them).
   * @param {Uint8Array} mask 1 = metal
   * @param {number} w width in px
   * @param {number} h height in px
   * @returns {{ labels: Int32Array, list: Array<{id:number, area:number, box:{x0:number,y0:number,x1:number,y1:number}, cx:number, cy:number}> }}
   *   labels: the piece id of each pixel, -1 = empty; box: inclusive pixel bounds; cx, cy: the centre of mass.
   */
  function components(mask, w, h) {
    const n = w * h;
    const labels = new Int32Array(n).fill(-1);
    const queue = new Int32Array(n);
    const list = [];
    for (let s = 0; s < n; s++) {
      if (!mask[s] || labels[s] >= 0) continue;
      const id = list.length;
      let head = 0;
      let tail = 0;
      queue[tail++] = s;
      labels[s] = id;
      let x0 = w;
      let y0 = h;
      let x1 = 0;
      let y1 = 0;
      let sx = 0;
      let sy = 0;
      while (head < tail) {
        const p = queue[head++];
        const y = (p / w) | 0;
        const x = p - y * w;
        sx += x;
        sy += y;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
        if (x > 0 && mask[p - 1] && labels[p - 1] < 0) { labels[p - 1] = id; queue[tail++] = p - 1; }
        if (x < w - 1 && mask[p + 1] && labels[p + 1] < 0) { labels[p + 1] = id; queue[tail++] = p + 1; }
        if (y > 0 && mask[p - w] && labels[p - w] < 0) { labels[p - w] = id; queue[tail++] = p - w; }
        if (y < h - 1 && mask[p + w] && labels[p + w] < 0) { labels[p + w] = id; queue[tail++] = p + w; }
      }
      list.push({ id, area: tail, box: { x0, y0, x1, y1 }, cx: sx / tail, cy: sy / tail });
    }
    return { labels, list };
  }

  /**
   * Squared Euclidean distance from every pixel to the nearest pixel where `feature` is set (exact, two passes: a
   * vertical sweep, then the lower envelope of parabolas along each row). INF² where there is no feature at all.
   * @param {Uint8Array|function(number):boolean} feature
   */
  function edt(feature, w, h, inverse) {
    const n = w * h;
    const g = new Int32Array(n);
    const isF = (i) => (inverse ? !feature[i] : !!feature[i]);
    for (let x = 0; x < w; x++) g[x] = isF(x) ? 0 : INF;
    for (let y = 1; y < h; y++) {
      const o = y * w;
      for (let x = 0; x < w; x++) {
        if (isF(o + x)) g[o + x] = 0;
        else { const u = g[o - w + x] + 1; g[o + x] = u < INF ? u : INF; }
      }
    }
    for (let y = h - 2; y >= 0; y--) {
      const o = y * w;
      for (let x = 0; x < w; x++) {
        const u = g[o + w + x] + 1;
        if (u < g[o + x]) g[o + x] = u;
      }
    }
    const d = new Float32Array(n);
    const v = new Int32Array(w);
    const z = new Float64Array(w + 1);
    const fv = new Float64Array(w);
    for (let y = 0; y < h; y++) {
      const o = y * w;
      let k = -1;
      for (let q = 0; q < w; q++) {
        const gq = g[o + q];
        if (gq >= INF) continue;
        const fq = gq * gq;
        if (k < 0) { k = 0; v[0] = q; fv[0] = fq; z[0] = -Infinity; z[1] = Infinity; continue; }
        let s;
        for (;;) {
          s = (fq + q * q - (fv[k] + v[k] * v[k])) / (2 * q - 2 * v[k]);
          if (s <= z[k]) k--; else break;
        }
        k++;
        v[k] = q; fv[k] = fq; z[k] = s; z[k + 1] = Infinity;
      }
      if (k < 0) { for (let q = 0; q < w; q++) d[o + q] = INF * INF; continue; }
      let j = 0;
      for (let q = 0; q < w; q++) {
        while (z[j + 1] < q) j++;
        const dx = q - v[j];
        d[o + q] = dx * dx + fv[j];
      }
    }
    return d;
  }

  /** Empty pixels connected (8-neighbours) to the image border: the outside of the design. 1 = outside. */
  function outsideOf(mask, w, h) {
    const n = w * h;
    const out = new Uint8Array(n);
    const queue = new Int32Array(n);
    let tail = 0;
    const seed = (p) => { if (!mask[p] && !out[p]) { out[p] = 1; queue[tail++] = p; } };
    for (let x = 0; x < w; x++) { seed(x); seed((h - 1) * w + x); }
    for (let y = 0; y < h; y++) { seed(y * w); seed(y * w + w - 1); }
    let head = 0;
    while (head < tail) {
      const p = queue[head++];
      const y = (p / w) | 0;
      const x = p - y * w;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          if ((!dx && !dy) || xx < 0 || xx >= w) continue;
          const q = yy * w + xx;
          if (!mask[q] && !out[q]) { out[q] = 1; queue[tail++] = q; }
        }
      }
    }
    return out;
  }

  /**
   * The bars (in px) that join all pieces into one, with the shortest total length. All pieces grow at once
   * (breadth-first over the empty pixels, each pixel remembering its piece and the pixel it started from); where
   * two fronts meet is a candidate link between those two pieces (the shortest kept per pair and per 3 mm cell of
   * the meeting line); then Kruskal over the candidates, shortest first. Dots join their own letter and words join
   * each other before anything joins the frame. EXTRA RULE: a piece larger than (40 mm)² (except the biggest piece,
   * the frame, which hangs on the screws) must end up held by at least two links whose ends on it are at least 30 mm apart, so for such a piece with fewer, its next-shortest
   * candidate whose end is 30 mm or more from the first is added (nothing is added when no candidate qualifies).
   * @param {Uint8Array} mask
   * @param {number} w
   * @param {number} h
   * @param {{ppm:number, linkMm?:number, minAreaPx?:number}} opts pieces under minAreaPx (default 4, anti-aliasing
   *   dust) are ignored. linkMm is the bar's width; it is only used by callers (drawLinks takes it in px).
   * @returns {Array<{x1:number,y1:number,x2:number,y2:number,a:number,b:number,lenPx:number}>} (x1, y1) lies on
   *   piece a, (x2, y2) on piece b (ids as in components()); empty when there is one piece or none.
   */
  function links(mask, w, h, opts = {}) {
    const ppm = num(opts.ppm, 2);
    const minAreaPx = num(opts.minAreaPx, 4);
    const comp = components(mask, w, h);
    const P = comp.list.length;
    const valid = comp.list.map((c) => c.area >= minAreaPx);
    const real = comp.list.filter((c) => c.area >= minAreaPx);
    if (real.length < 2) return [];
    const n = w * h;
    const src = new Int32Array(n).fill(-1);
    const org = new Int32Array(n);
    const queue = new Int32Array(n);
    let tail = 0;
    const lab = comp.labels;
    // Sources: the border pixels of every real piece.
    for (let p = 0; p < n; p++) {
      const l = lab[p];
      if (l < 0 || !valid[l]) continue;
      const x = p % w;
      const y = (p / w) | 0;
      const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1 || !mask[p - 1] || !mask[p + 1] || !mask[p - w] || !mask[p + w];
      if (edge) { src[p] = l; org[p] = p; queue[tail++] = p; }
      else { src[p] = l; org[p] = p; } // interior: claimed but never expanded from
    }
    const cell = Math.max(1, Math.round(CELL_MM * ppm));
    const cw = Math.ceil(w / cell);
    const cells = cw * Math.ceil(h / cell);
    const index = new Map();
    const cand = []; // { a, b, pa, pb, len }
    const meet = (p, q) => {
      let a = src[p];
      let b = src[q];
      let pa = org[p];
      let pb = org[q];
      if (a === b) return;
      if (a > b) { const t = a; a = b; b = t; const u = pa; pa = pb; pb = u; }
      const ax = pa % w;
      const ay = (pa / w) | 0;
      const bx = pb % w;
      const by = (pb / w) | 0;
      const len = Math.hypot(ax - bx, ay - by);
      const mx = (ax + bx) >> 1;
      const my = (ay + by) >> 1;
      const key = (a * P + b) * cells + Math.floor(my / cell) * cw + Math.floor(mx / cell);
      const at = index.get(key);
      if (at === undefined) { index.set(key, cand.length); cand.push({ a, b, pa, pb, len }); }
      else if (len < cand[at].len) cand[at] = { a, b, pa, pb, len };
    };
    let head = 0;
    while (head < tail) {
      const p = queue[head++];
      const y = (p / w) | 0;
      const x = p - y * w;
      const spread = (q) => {
        if (src[q] < 0) { src[q] = src[p]; org[q] = org[p]; queue[tail++] = q; } else if (src[q] !== src[p]) meet(p, q);
      };
      if (x > 0) spread(p - 1);
      if (x < w - 1) spread(p + 1);
      if (y > 0) spread(p - w);
      if (y < h - 1) spread(p + w);
    }
    const order = cand.map((c, i) => i).sort((i, j) => cand[i].len - cand[j].len);
    const parent = new Int32Array(P);
    for (let i = 0; i < P; i++) parent[i] = i;
    const find = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
    const chosen = [];
    const taken = new Set();
    for (const i of order) {
      const c = cand[i];
      const ra = find(c.a);
      const rb = find(c.b);
      if (ra === rb) continue;
      parent[ra] = rb;
      chosen.push(i);
      taken.add(i);
    }
    // Big pieces held by one link get a second one far from it.
    const bigPx = (BIG_PIECE_MM * ppm) ** 2;
    const apartPx = LINK_APART_MM * ppm;
    const endOn = (c, id) => (c.a === id ? c.pa : c.pb);
    const xy = (p) => [p % w, (p / w) | 0];
    const biggest = real.reduce((m, c) => (c.area > m.area ? c : m), real[0]);
    for (const piece of real) {
      if (piece.area <= bigPx || piece === biggest) continue; // (the biggest piece is the frame: it hangs on the screws)
      const mine = chosen.filter((i) => cand[i].a === piece.id || cand[i].b === piece.id);
      if (!mine.length) continue;
      const ends = mine.map((i) => xy(endOn(cand[i], piece.id)));
      const apart = ends.some((e, i) => ends.some((f, j) => j > i && Math.hypot(e[0] - f[0], e[1] - f[1]) >= apartPx));
      if (apart) continue;
      for (const i of order) {
        if (taken.has(i)) continue;
        const c = cand[i];
        if (c.a !== piece.id && c.b !== piece.id) continue;
        const e = xy(endOn(c, piece.id));
        if (Math.hypot(e[0] - ends[0][0], e[1] - ends[0][1]) < apartPx) continue;
        chosen.push(i);
        taken.add(i);
        break;
      }
    }
    return chosen.map((i) => {
      const c = cand[i];
      const [x1, y1] = xy(c.pa);
      const [x2, y2] = xy(c.pb);
      return { x1, y1, x2, y2, a: c.a, b: c.b, lenPx: Math.hypot(x2 - x1, y2 - y1) };
    });
  }

  /**
   * A copy of the mask with the link bars drawn in (round caps), so the result can be checked again.
   * @param {Uint8Array} mask
   * @param {number} w
   * @param {number} h
   * @param {Array<{x1:number,y1:number,x2:number,y2:number}>} list from links()
   * @param {number} widthPx the bar's width in px (linkMm × ppm)
   * @returns {Uint8Array}
   */
  function drawLinks(mask, w, h, list, widthPx) {
    const out = Uint8Array.from(mask);
    const r = Math.max(0.5, widthPx / 2);
    const R = Math.ceil(r);
    const offs = [];
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) if (dx * dx + dy * dy <= r * r + 0.25) offs.push(dx, dy);
    for (const l of list || []) {
      const len = Math.hypot(l.x2 - l.x1, l.y2 - l.y1);
      const steps = Math.max(1, Math.ceil(len * 2));
      for (let s = 0; s <= steps; s++) {
        const cx = Math.round(l.x1 + ((l.x2 - l.x1) * s) / steps);
        const cy = Math.round(l.y1 + ((l.y2 - l.y1) * s) / steps);
        for (let k = 0; k < offs.length; k += 2) {
          const x = cx + offs[k];
          const y = cy + offs[k + 1];
          if (x >= 0 && x < w && y >= 0 && y < h) out[y * w + x] = 1;
        }
      }
    }
    return out;
  }

  /**
   * Blobs of flagged pixels: flagged pixels are gathered into cells of about 1.5 mm, cells within about 3 mm of each
   * other are merged, and each blob gives its centre and radius (px). Blobs whose flagged area is under minMm2 are dropped.
   */
  function blobs(flag, w, h, ppm, minMm2) {
    const cell = Math.max(1, Math.round(1.5 * ppm));
    const cw = Math.ceil(w / cell);
    const ch = Math.ceil(h / cell);
    const cn = new Int32Array(cw * ch);
    const sx = new Float64Array(cw * ch);
    const sy = new Float64Array(cw * ch);
    const bx0 = new Int32Array(cw * ch).fill(w);
    const by0 = new Int32Array(cw * ch).fill(h);
    const bx1 = new Int32Array(cw * ch).fill(-1);
    const by1 = new Int32Array(cw * ch).fill(-1);
    for (let y = 0; y < h; y++) {
      const cy = (y / cell) | 0;
      for (let x = 0; x < w; x++) {
        if (!flag[y * w + x]) continue;
        const c = cy * cw + ((x / cell) | 0);
        cn[c]++; sx[c] += x; sy[c] += y;
        if (x < bx0[c]) bx0[c] = x;
        if (x > bx1[c]) bx1[c] = x;
        if (y < by0[c]) by0[c] = y;
        if (y > by1[c]) by1[c] = y;
      }
    }
    // Cells that count, grown by one cell, then labelled (8-connected).
    const grown = new Uint8Array(cw * ch);
    for (let c = 0; c < cn.length; c++) {
      if (!cn[c]) continue;
      const cy = (c / cw) | 0;
      const cx = c - cy * cw;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const yy = cy + dy;
        const xx = cx + dx;
        if (yy >= 0 && yy < ch && xx >= 0 && xx < cw) grown[yy * cw + xx] = 1;
      }
    }
    const seen = new Uint8Array(cw * ch);
    const out = [];
    const stack = [];
    for (let s = 0; s < grown.length; s++) {
      if (!grown[s] || seen[s]) continue;
      seen[s] = 1;
      stack.length = 0;
      stack.push(s);
      let n = 0;
      let X = 0;
      let Y = 0;
      let x0 = w;
      let y0 = h;
      let x1 = -1;
      let y1 = -1;
      while (stack.length) {
        const c = stack.pop();
        if (cn[c]) {
          n += cn[c]; X += sx[c]; Y += sy[c];
          if (bx0[c] < x0) x0 = bx0[c];
          if (bx1[c] > x1) x1 = bx1[c];
          if (by0[c] < y0) y0 = by0[c];
          if (by1[c] > y1) y1 = by1[c];
        }
        const cy = (c / cw) | 0;
        const cx = c - cy * cw;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const yy = cy + dy;
          const xx = cx + dx;
          if (yy < 0 || yy >= ch || xx < 0 || xx >= cw) continue;
          const q = yy * cw + xx;
          if (grown[q] && !seen[q]) { seen[q] = 1; stack.push(q); }
        }
      }
      if (n / (ppm * ppm) < minMm2) continue;
      out.push({ mm2: Math.round((n / (ppm * ppm)) * 100) / 100, x: X / n, y: Y / n, r: Math.max(1.5 * ppm, Math.hypot(x1 - x0 + 1, y1 - y0 + 1) / 2) });
    }
    return out;
  }

  /**
   * The pixels of `side` (1 = in the set) that an opening by `minPx` removes: the set eroded by half of minPx, then
   * grown back by half of it (an "opening", as layerReport in src/laser.js does). What does not come back is the
   * part of the set narrower than minPx. `dNot` is the squared distance of every pixel to the nearest pixel NOT in
   * the set. Returns a Uint8Array (1 = narrow part of the set).
   */
  function narrowPart(inSet, dNot, w, h, minPx) {
    // Pixel centres: a straight part g px wide has its best centre pixel (g + 1) / 2 px from the nearest outside
    // pixel (rounded up), so a width of exactly minPx would just fail to reach minPx / 2. The test asks for half a
    // pixel more, so a part passes when it is at least minPx + 1 px wide (conservative: better to flag than to miss);
    // growing back by the same radius covers the whole part and the stair-steps of its edge.
    const t = minPx / 2 + 0.5;
    const centres = new Uint8Array(w * h);
    const t2 = t * t;
    for (let i = 0; i < centres.length; i++) if (inSet[i] && dNot[i] >= t2) centres[i] = 1;
    const dc = edt(centres, w, h);
    const grow = (t + 1) * (t + 1); // (one pixel more: the rim of a round part is rasterised inside the exact circle)
    const out = new Uint8Array(w * h);
    for (let i = 0; i < out.length; i++) if (inSet[i] && dc[i] > grow) out[i] = 1;
    return out;
  }

  /** @returns {Float32Array} squared distance of every pixel to the nearest pixel of the other kind */
  const distToEmpty = (mask, w, h) => edt(mask, w, h, true);
  const distToMetal = (mask, w, h) => edt(mask, w, h, false);

  /**
   * Metal thinner than minLineMm: erode then grow back by minLineMm/2 (an opening); what does not come back is
   * thin. Thin pixels are clustered into blobs (merged within about 3 mm); blobs under 0.5 mm² are ignored.
   * @param {Uint8Array} mask
   * @param {number} w
   * @param {number} h
   * @param {{ppm:number, minLineMm?:number}} opts
   * @returns {Array<{x:number,y:number,r:number}>} centre and radius of each thin spot, in px (and its area in mm²)
   */
  function thinSpots(mask, w, h, opts = {}) {
    const ppm = num(opts.ppm, 2);
    const minPx = num(opts.minLineMm, DEFAULTS.minLineMm) * ppm;
    const thin = narrowPart(mask, opts._dEmpty || distToEmpty(mask, w, h), w, h, minPx);
    return blobs(thin, w, h, ppm, MIN_THIN_MM2);
  }

  /**
   * Enclosed empty regions (not connected to the image border) that powder coat would fill: an inscribed width under
   * minHoleMm or an area under (minHoleMm)². The editor fills them (fillHoles).
   * @param {Uint8Array} mask
   * @param {number} w
   * @param {number} h
   * @param {{ppm:number, minHoleMm?:number}} opts
   * @returns {Array<{x:number,y:number,r:number,area:number}>} x, y: a pixel inside the hole (the one farthest
   *   from the metal), r: its radius, area in px
   */
  function smallHoles(mask, w, h, opts = {}) {
    const ppm = num(opts.ppm, 2);
    const minPx = num(opts.minHoleMm, DEFAULTS.minHoleMm) * ppm;
    const outside = opts._outside || outsideOf(mask, w, h);
    const dMetal = opts._dMetal || distToMetal(mask, w, h);
    const n = w * h;
    const seen = new Uint8Array(n);
    const queue = new Int32Array(n);
    const res = [];
    for (let s = 0; s < n; s++) {
      if (mask[s] || outside[s] || seen[s]) continue;
      let head = 0;
      let tail = 0;
      queue[tail++] = s;
      seen[s] = 1;
      let best = s;
      while (head < tail) {
        const p = queue[head++];
        if (dMetal[p] > dMetal[best]) best = p;
        const y = (p / w) | 0;
        const x = p - y * w;
        for (let dy = -1; dy <= 1; dy++) {
          const yy = y + dy;
          if (yy < 0 || yy >= h) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx;
            if ((!dx && !dy) || xx < 0 || xx >= w) continue;
            const q = yy * w + xx;
            if (!mask[q] && !seen[q]) { seen[q] = 1; queue[tail++] = q; }
          }
        }
      }
      const width = 2 * Math.sqrt(dMetal[best]);
      if (width < minPx || tail < minPx * minPx) res.push({ x: best % w, y: (best / w) | 0, r: Math.sqrt(dMetal[best]), area: tail });
    }
    return res;
  }

  /**
   * A copy of the mask with the given small holes filled: each hole's whole enclosed region, found by flood fill from
   * the pixel in the hole (8-connected, as smallHoles).
   * @param {Uint8Array} mask
   * @param {number} w
   * @param {number} h
   * @param {Array<{x:number,y:number}>} holes from smallHoles()
   * @returns {Uint8Array}
   */
  function fillHoles(mask, w, h, holes) {
    const out = Uint8Array.from(mask);
    const queue = [];
    for (const hl of holes || []) {
      const s = Math.round(hl.y) * w + Math.round(hl.x);
      if (out[s]) continue;
      queue.length = 0;
      queue.push(s);
      out[s] = 1;
      for (let i = 0; i < queue.length; i++) {
        const p = queue[i];
        const y = (p / w) | 0;
        const x = p - y * w;
        for (let dy = -1; dy <= 1; dy++) {
          const yy = y + dy;
          if (yy < 0 || yy >= h) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx;
            if ((!dx && !dy) || xx < 0 || xx >= w) continue;
            const q = yy * w + xx;
            if (!out[q]) { out[q] = 1; queue.push(q); }
          }
        }
      }
    }
    return out;
  }

  /**
   * Gaps between metal parts narrower than minGapMm. The same opening test on the EMPTY space (an empty disc of
   * minGapMm across must fit round every empty pixel). The open space outside the design is wide, so it is not
   * flagged, but a narrow slit that is open to the outside still is when both its sides are metal within minGapMm
   * (that needs no special rule: the test is local). Enclosed holes that smallHoles reports (they get filled) are
   * left out. Blobs under 4 mm² (the sharp tip of a letter counter, the corner where a bar meets a letter) are ignored. Conservative: more gets
   * flagged than a perfect measure would.
   * @param {Uint8Array} mask
   * @param {number} w
   * @param {number} h
   * @param {{ppm:number, minGapMm?:number, minHoleMm?:number}} opts
   * @returns {Array<{x:number,y:number,r:number}>} centre and radius of each narrow gap, in px (and its area in mm²)
   */
  function narrowGaps(mask, w, h, opts = {}) {
    const ppm = num(opts.ppm, 2);
    const minPx = num(opts.minGapMm, DEFAULTS.minGapMm) * ppm;
    // The image is padded with empty pixels first: an empty disc may reach beyond the image border (a ring that
    // touches the border would otherwise show a false gap in the wedge between it and the border).
    const pad = Math.ceil(minPx / 2) + 2;
    const pw = w + 2 * pad;
    const ph = h + 2 * pad;
    const padded = new Uint8Array(pw * ph);
    for (let y = 0; y < h; y++) padded.set(mask.subarray(y * w, y * w + w), (y + pad) * pw + pad);
    const pEmpty = new Uint8Array(pw * ph);
    for (let i = 0; i < pEmpty.length; i++) if (!padded[i]) pEmpty[i] = 1;
    const pNarrow = narrowPart(pEmpty, distToMetal(padded, pw, ph), pw, ph, minPx);
    const narrow = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) narrow.set(pNarrow.subarray((y + pad) * pw + pad, (y + pad) * pw + pad + w), y * w);
    // The enclosed holes that will be filled are not gaps.
    const small = smallHoles(mask, w, h, { ppm, minHoleMm: opts.minHoleMm, _dMetal: opts._dMetal, _outside: opts._outside });
    if (small.length) {
      const filled = fillHoles(mask, w, h, small);
      for (let i = 0; i < narrow.length; i++) if (filled[i] && !mask[i]) narrow[i] = 0;
    }
    return blobs(narrow, w, h, ppm, MIN_NARROW_MM2);
  }

  /**
   * Everything the shop checks about a design's mask.
   * @param {Uint8Array} mask
   * @param {number} w
   * @param {number} h
   * @param {{ppm:number, minLineMm?:number, minGapMm?:number, minHoleMm?:number, minAreaMm2?:number}} opts
   * @returns {{pieces:number, loose:number, thin:Array, narrow:Array, smallHoles:Array, ok:boolean}} pieces: the
   *   pieces of at least minAreaMm2 (default 0.25 mm², smaller specks are dust); loose: pieces other than the
   *   biggest; ok: one piece, no thin spot, no narrow gap (small holes do not block: they get filled).
   */
  function analyse(mask, w, h, opts = {}) {
    const ppm = num(opts.ppm, 2);
    const minLineMm = num(opts.minLineMm, DEFAULTS.minLineMm);
    const minGapMm = num(opts.minGapMm, DEFAULTS.minGapMm);
    const minHoleMm = num(opts.minHoleMm, DEFAULTS.minHoleMm);
    const minArea = Math.max(1, num(opts.minAreaMm2, 0.25) * ppm * ppm);
    const comp = components(mask, w, h);
    const pieces = comp.list.filter((c) => c.area >= minArea).length;
    const dEmpty = distToEmpty(mask, w, h);
    const dMetal = distToMetal(mask, w, h);
    const outside = outsideOf(mask, w, h);
    const thin = thinSpots(mask, w, h, { ppm, minLineMm, _dEmpty: dEmpty });
    const narrow = narrowGaps(mask, w, h, { ppm, minGapMm, minHoleMm, _dMetal: dMetal, _outside: outside });
    const holes = smallHoles(mask, w, h, { ppm, minHoleMm, _dMetal: dMetal, _outside: outside });
    return { pieces, loose: Math.max(0, pieces - 1), thin, narrow, smallHoles: holes, ok: pieces <= 1 && !thin.length && !narrow.length };
  }

  const api = { DEFAULTS, components, links, drawLinks, thinSpots, narrowGaps, smallHoles, fillHoles, analyse };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.POD_METAL_RULES = api;
})(typeof window !== 'undefined' ? window : this);
