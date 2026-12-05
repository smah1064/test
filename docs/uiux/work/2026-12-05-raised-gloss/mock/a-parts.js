// Page-side helpers (injected with addScriptTag into the real editor). Draws the NEW parts only.
// All geometry comes from the real fabric canvas, so the marks sit exactly on the elements at the real scale.
window.GL = (function () {
  const V = '#6b2fb3';
  const NS = 'http://www.w3.org/2000/svg';
  const wrap = () => document.querySelector('.stage-wrap');
  function map() {
    const c = __editor.canvas, v = c.viewportTransform;
    const el = c.upperCanvasEl.getBoundingClientRect(), w = wrap().getBoundingClientRect();
    // pt: canvas units -> pixels inside the canvas element (the SVG lives in the canvas container, under the selection);
    // ptw: canvas units -> pixels inside .stage-wrap (labels).
    return { z: v[0], pt: (x, y) => [x * v[0] + v[4], y * v[3] + v[5]], ptw: (x, y) => [el.left - w.left + x * v[0] + v[4], el.top - w.top + y * v[3] + v[5]] };
  }
  function svg() {
    let s = document.getElementById('gl-over');
    if (s) return s;
    s = document.createElementNS(NS, 'svg');
    s.id = 'gl-over';
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = `<defs>
      <pattern id="gl-h" width="5.5" height="5.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5.5" height="5.5" fill="rgba(107,47,179,.16)"/><line x1="0" y1="0" x2="0" y2="5.5" stroke="${V}" stroke-width="1.5"/></pattern>
      <pattern id="gl-n" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><line x1="0" y1="0" x2="0" y2="6" stroke="rgba(70,74,82,.6)" stroke-width="1"/></pattern>
    </defs>`;
    const cc = __editor.canvas.upperCanvasEl.parentElement;
    cc.insertBefore(s, __editor.canvas.upperCanvasEl);
    return s;
  }
  function add(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    (parent || svg()).appendChild(e);
    return e;
  }
  // the tight box of the ink in canvas units: scanned (dark pixels) from the real canvas BEFORE the ghost fades the print
  const cache = {};
  function measure(ids) {
    const c = __editor.canvas, v = c.viewportTransform, cv = c.lowerCanvasEl, k = cv.width / cv.clientWidth;
    const cx = cv.getContext('2d');
    ids.forEach((id) => {
      const o = c.getObjects().find((x) => x.__id === id);
      const r = o.getBoundingRect(true, true), e = 8;
      const X0 = Math.max(0, Math.floor((r.left - e) * v[0] * k)), Y0 = Math.max(0, Math.floor((r.top - e) * v[3] * k));
      const W = Math.min(cv.width - X0, Math.ceil((r.width + 2 * e) * v[0] * k)), H = Math.min(cv.height - Y0, Math.ceil((r.height + 2 * e) * v[3] * k));
      const d = cx.getImageData(X0, Y0, W, H).data;
      let x0 = W, y0 = H, x1 = -1, y1 = -1;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (d[i + 3] > 200 && d[i] < 90 && d[i + 1] < 90 && d[i + 2] < 100) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
      cache[id] = { left: (X0 + x0) / k / v[0] - v[4] / v[0], top: (Y0 + y0) / k / v[3] - v[5] / v[3], width: (x1 - x0 + 1) / k / v[0], height: (y1 - y0 + 1) / k / v[3] };
    });
    return cache;
  }
  function box(id, pad) {
    const m = map();
    const o = __editor.canvas.getObjects().find((x) => x.__id === id);
    const r = cache[id] || o.getBoundingRect(true, true);
    const [x, y] = m.pt(r.left, r.top);
    pad = pad || 0;
    return { x: x - pad, y: y - pad, w: r.width * m.z + 2 * pad, h: r.height * m.z + 2 * pad };
  }
  // sparkle mark: 16 px white disc, violet ring, four-point star. (cx, cy) = centre
  function mark(cx, cy, noInk) {
    const g = add('g', {});
    add('circle', { cx, cy, r: 8, fill: '#fff' }, g);
    add('circle', { cx, cy, r: 7.25, fill: 'none', stroke: V, 'stroke-width': 1.5 }, g);
    if (noInk) {
      add('line', { x1: cx - 4.2, y1: cy + 4.2, x2: cx + 4.2, y2: cy - 4.2, stroke: V, 'stroke-width': 1.5, 'stroke-linecap': 'round' }, g);
    } else {
      const s = 1;
      add('path', { d: `M${cx} ${cy - 4.8 * s}L${cx + 1.3} ${cy - 1.3}L${cx + 4.8} ${cy}L${cx + 1.3} ${cy + 1.3}L${cx} ${cy + 4.8}L${cx - 1.3} ${cy + 1.3}L${cx - 4.8} ${cy}L${cx - 1.3} ${cy - 1.3}Z`, fill: V }, g);
    }
  }
  // tint on an element: hatching over a flat tint, solid 1.5 px violet outline, white halo 1 px outside it
  function tint(id, o) {
    o = o || {};
    const b = box(id, o.pad == null ? 3 : o.pad);
    const shape = o.shape || 'rect';
    const mk = (extra) => {
      if (shape === 'ellipse') return add('ellipse', Object.assign({ cx: b.x + b.w / 2, cy: b.y + b.h / 2, rx: b.w / 2, ry: b.h / 2 }, extra));
      return add('rect', Object.assign({ x: b.x, y: b.y, width: b.w, height: b.h, rx: 3 }, extra));
    };
    // halo first (1 px outside the violet line), then fill, then the line
    const halo = shape === 'ellipse' ? { rx: b.w / 2 + 1.75, ry: b.h / 2 + 1.75 } : { x: b.x - 1.75, y: b.y - 1.75, width: b.w + 3.5, height: b.h + 3.5, rx: 4.5 };
    mk(Object.assign({ fill: 'none', stroke: 'rgba(255,255,255,.95)', 'stroke-width': 2.5 }, halo));
    mk({ fill: 'url(#gl-h)', stroke: V, 'stroke-width': 1.5 });
    if (o.mark !== false && b.w >= 28) mark(b.x + (o.markDx != null ? o.markDx : 2), b.y + (o.markDy != null ? o.markDy : 2), o.noInk);
    return b;
  }
  // a band shape (the gloss-only border): outer rect minus inner rect, in canvas units
  function band(x1, y1, x2, y2, wUnits, o) {
    o = o || {};
    const m = map();
    const [ox, oy] = m.pt(x1, y1), [ox2, oy2] = m.pt(x2, y2);
    const t = wUnits * m.z;
    const [ix, iy, ix2, iy2] = [ox + t, oy + t, ox2 - t, oy2 - t];
    const ring = (a, b2, c, d) => `M${a} ${b2}H${c}V${d}H${a}Z`;
    const d = ring(ox, oy, ox2, oy2) + ring(ix, iy, ix2, iy2);
    add('path', { d, fill: 'none', stroke: 'rgba(255,255,255,.95)', 'stroke-width': 4, 'fill-rule': 'evenodd' });
    add('path', { d, fill: 'url(#gl-h)', stroke: V, 'stroke-width': 1.5, 'fill-rule': 'evenodd' });
    if (o.mark !== false) mark(ox + 2, oy + 2, true);
    return { x: ox, y: oy, w: ox2 - ox, h: oy2 - oy };
  }
  // a solid gloss-only shape (canvas units)
  function panel(x1, y1, x2, y2, o) {
    const m = map();
    const [a, b] = m.pt(x1, y1), [c, d] = m.pt(x2, y2);
    add('rect', { x: a - 1.75, y: b - 1.75, width: c - a + 3.5, height: d - b + 3.5, rx: 4.5, fill: 'none', stroke: 'rgba(255,255,255,.95)', 'stroke-width': 2.5 });
    add('rect', { x: a, y: b, width: c - a, height: d - b, rx: 3, fill: 'url(#gl-h)', stroke: V, 'stroke-width': 1.5 });
    mark(a + 2, b + 2, true);
    return { x: a, y: b, w: c - a, h: d - b };
  }
  // no-gloss edge band: the strip between the trim and the margin, -45 degree grey hatching, no tint
  function edgeBand(mmUnits, labels) {
    const m = map();
    const T = { x: 70, y: 220, w: 360, h: 220 };
    const [ox, oy] = m.pt(T.x, T.y), [ox2, oy2] = m.pt(T.x + T.w, T.y + T.h);
    const [ix, iy] = m.pt(T.x + mmUnits, T.y + mmUnits), [ix2, iy2] = m.pt(T.x + T.w - mmUnits, T.y + T.h - mmUnits);
    const ring = (a, b, c, d) => `M${a} ${b}H${c}V${d}H${a}Z`;
    add('path', { d: ring(ox, oy, ox2, oy2) + ring(ix, iy, ix2, iy2), fill: 'url(#gl-n)', 'fill-rule': 'evenodd' });
    return { ox, oy, ox2, oy2, ix, iy, ix2, iy2 };
  }
  // red dashed problem outline, as the editor draws it (2 px, [4,3], 3 px outside the element)
  function red(id, o) {
    o = o || {};
    const b = box(id, 3);
    add('rect', { x: b.x, y: b.y, width: b.w, height: b.h, fill: 'none', stroke: 'rgba(224,49,49,.95)', 'stroke-width': 2, 'stroke-dasharray': '4 3' });
    return b;
  }
  function redRect(x, y, w, h) {
    add('rect', { x, y, width: w, height: h, fill: 'none', stroke: 'rgba(224,49,49,.95)', 'stroke-width': 2, 'stroke-dasharray': '4 3' });
  }
  function label(text, x, y, rot) {
    const d = document.createElement('div');
    d.className = 'gl-zone-label';
    d.textContent = text;
    d.style.left = x + 'px';
    d.style.top = y + 'px';
    d.style.transform = 'translate(-50%,-50%)' + (rot ? ' rotate(' + rot + 'deg)' : '');
    wrap().appendChild(d);
    return d;
  }
  function clear() {
    const s = document.getElementById('gl-over');
    if (s) s.remove();
    document.querySelectorAll('.gl-zone-label').forEach((e) => e.remove());
  }
  function ghost(on) {
    const c = __editor.canvas;
    c.getObjects().forEach((o) => { if (o.__id && !o.__glOnly) o.set({ opacity: on ? 0.35 : 1 }); });
    c.requestRenderAll();
  }
    // phone: the meter sits directly under the card, in the free space of the stage (never over the canvas)
  function placeMeter() {
    const m = map(), el = document.querySelector('.gl-meter.gl-on-stage');
    if (!el) return;
    const [, y] = m.ptw(0, 448);
    el.style.bottom = 'auto';
    el.style.top = Math.round(y + 12) + 'px';
  }
  return { placeMeter, panel, measure, map, svg, add, box, mark, tint, band, edgeBand, red, redRect, label, clear, ghost, V };
})();
