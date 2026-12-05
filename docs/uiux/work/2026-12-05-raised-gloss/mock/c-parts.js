// Page-side helpers (injected with addScriptTag into the real editor). Draws the NEW parts only.
// Geometry comes from the real fabric canvas, so marks sit exactly on the elements at the real scale.
window.GL = (function () {
  const V = '#b07cf0'; // dark-paper outline and hatch (ds-check-2 section 1)
  const VM = '#6b2fb3'; // the sparkle disc keeps the first sheet's violet
  const NS = 'http://www.w3.org/2000/svg';
  const wrap = () => document.querySelector('.stage-wrap');
  const shapes = []; // canvas units, for the coverage count
  function map() {
    const c = __editor.canvas, v = c.viewportTransform;
    const el = c.upperCanvasEl.getBoundingClientRect(), w = wrap().getBoundingClientRect();
    return { z: v[0], v, pt: (x, y) => [x * v[0] + v[4], y * v[3] + v[5]], inv: (x, y) => [(x - v[4]) / v[0], (y - v[5]) / v[3]], ptw: (x, y) => [el.left - w.left + x * v[0] + v[4], el.top - w.top + y * v[3] + v[5]] };
  }
  function svg() {
    let s = document.getElementById('gl-over');
    if (s) return s;
    s = document.createElementNS(NS, 'svg');
    s.id = 'gl-over';
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = `<defs>
      <pattern id="gl-h" width="5.5" height="5.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5.5" height="5.5" fill="rgba(176,124,240,.35)"/><line x1="0" y1="0" x2="0" y2="5.5" stroke="${V}" stroke-width="1.5"/></pattern>
      <pattern id="gl-n" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><line x1="0" y1="0" x2="0" y2="6" stroke="rgba(70,74,82,.6)" stroke-width="1"/></pattern>
      <pattern id="gl-nw" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><line x1="0" y1="0" x2="0" y2="6" stroke="rgba(255,255,255,.8)" stroke-width="1"/></pattern>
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
      const objs = c.getObjects(), o = objs.find((x) => x.__id === id);
      // draw only this element, so a neighbour's ink never counts
      const vis = objs.map((x) => x.visible);
      objs.forEach((x) => { if (x !== o) x.visible = false; });
      c.renderAll();
      const r = o.getBoundingRect(true, true), e = 6;
      const X0 = Math.max(0, Math.floor((r.left - e) * v[0] * k)), Y0 = Math.max(0, Math.floor((r.top - e) * v[3] * k));
      const W = Math.min(cv.width - X0, Math.ceil((r.width + 2 * e) * v[0] * k)), H = Math.min(cv.height - Y0, Math.ceil((r.height + 2 * e) * v[3] * k));
      const d = cx.getImageData(X0, Y0, W, H).data;
      let x0 = W, y0 = H, x1 = -1, y1 = -1;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (d[i + 3] > 200 && d[i] > 110 && d[i + 1] > 110 && d[i + 2] > 110) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
      cache[id] = { left: (X0 + x0) / k / v[0] - v[4] / v[0], top: (Y0 + y0) / k / v[3] - v[5] / v[3], width: (x1 - x0 + 1) / k / v[0], height: (y1 - y0 + 1) / k / v[3] };
      objs.forEach((x, i) => { x.visible = vis[i]; });
      c.renderAll();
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
  function reg(kind, b) {
    const m = map();
    const [x, y] = m.inv(b.x, b.y);
    shapes.push({ k: kind, x, y, w: b.w / m.z, h: b.h / m.z });
  }
  // sparkle mark: 16 px white disc, violet ring, four-point star; noInk = same disc with one diagonal slash
  function mark(cx, cy, noInk) {
    const g = add('g', {});
    add('circle', { cx, cy, r: 8, fill: '#fff' }, g);
    add('circle', { cx, cy, r: 7.25, fill: 'none', stroke: VM, 'stroke-width': 1.5 }, g);
    if (noInk) add('line', { x1: cx - 4.2, y1: cy + 4.2, x2: cx + 4.2, y2: cy - 4.2, stroke: VM, 'stroke-width': 1.5, 'stroke-linecap': 'round' }, g);
    else add('path', { d: `M${cx} ${cy - 4.8}L${cx + 1.3} ${cy - 1.3}L${cx + 4.8} ${cy}L${cx + 1.3} ${cy + 1.3}L${cx} ${cy + 4.8}L${cx - 1.3} ${cy + 1.3}L${cx - 4.8} ${cy}L${cx - 1.3} ${cy - 1.3}Z`, fill: VM }, g);
  }
  // tint: hatching over a flat tint, 1.5 px violet outline, white halo 1 px outside it (a 3.5 px white stroke under the line)
  function tint(id, o) {
    o = o || {};
    const b = box(id, o.pad == null ? 3 : o.pad);
    const shape = o.shape || 'rect';
    const mk = (extra) => shape === 'ellipse' ? add('ellipse', Object.assign({ cx: b.x + b.w / 2, cy: b.y + b.h / 2, rx: b.w / 2, ry: b.h / 2 }, extra)) : add('rect', Object.assign({ x: b.x, y: b.y, width: b.w, height: b.h, rx: 3 }, extra));
    mk({ fill: 'none', stroke: 'rgba(255,255,255,.95)', 'stroke-width': 3.5 });
    mk({ fill: 'url(#gl-h)', stroke: V, 'stroke-width': 1.5 });
    if (o.mark !== false && b.w >= 28) mark(b.x + 2, b.y + 2, o.noInk);
    reg(shape === 'ellipse' ? 'ell' : 'rect', b);
    return b;
  }
  function ringPath(ox, oy, ox2, oy2, ix, iy, ix2, iy2) {
    const ring = (a, b, c, d) => `M${a} ${b}H${c}V${d}H${a}Z`;
    return ring(ox, oy, ox2, oy2) + ring(ix, iy, ix2, iy2);
  }
  // gloss-only border (a band shape), canvas units
  function band(x1, y1, x2, y2, wUnits, o) {
    o = o || {};
    const m = map();
    const [ox, oy] = m.pt(x1, y1), [ox2, oy2] = m.pt(x2, y2);
    const t = wUnits * m.z;
    const d = ringPath(ox, oy, ox2, oy2, ox + t, oy + t, ox2 - t, oy2 - t);
    add('path', { d, fill: 'none', stroke: 'rgba(255,255,255,.95)', 'stroke-width': 3.5, 'fill-rule': 'evenodd' });
    add('path', { d, fill: 'url(#gl-h)', stroke: V, 'stroke-width': 1.5, 'fill-rule': 'evenodd' });
    if (o.mark !== false) mark(ox + 2, oy + 2, true);
    shapes.push({ k: 'ring', x: x1, y: y1, w: x2 - x1, h: y2 - y1, t: wUnits });
  }
  // a solid gloss-only shape
  function panel(x1, y1, x2, y2) {
    const m = map();
    const [a, b] = m.pt(x1, y1), [c, d] = m.pt(x2, y2);
    add('rect', { x: a, y: b, width: c - a, height: d - b, rx: 3, fill: 'none', stroke: 'rgba(255,255,255,.95)', 'stroke-width': 3.5 });
    add('rect', { x: a, y: b, width: c - a, height: d - b, rx: 3, fill: 'url(#gl-h)', stroke: V, 'stroke-width': 1.5 });
    mark(a + 2, b + 2, true);
    shapes.push({ k: 'rect', x: x1, y: y1, w: x2 - x1, h: y2 - y1 });
  }
  // no-gloss edge band: the strip between the trim and the margin, grey -45 deg hatching (white on a dark surface)
  function edgeBand(mmUnits, dark) {
    const m = map();
    const T = { x: 70, y: 220, w: 360, h: 220 };
    const [ox, oy] = m.pt(T.x, T.y), [ox2, oy2] = m.pt(T.x + T.w, T.y + T.h);
    const [ix, iy] = m.pt(T.x + mmUnits, T.y + mmUnits), [ix2, iy2] = m.pt(T.x + T.w - mmUnits, T.y + T.h - mmUnits);
    add('path', { d: ringPath(ox, oy, ox2, oy2, ix, iy, ix2, iy2), fill: dark ? 'url(#gl-nw)' : 'url(#gl-n)', 'fill-rule': 'evenodd' });
    return { ox, oy, ox2, oy2, ix, iy, ix2, iy2 };
  }
  function red(id) {
    const b = box(id, 3);
    add('rect', { x: b.x, y: b.y, width: b.w, height: b.h, fill: 'none', stroke: 'rgba(224,49,49,.95)', 'stroke-width': 2, 'stroke-dasharray': '4 3' });
    return b;
  }
  function redRect(x, y, w, h) {
    add('rect', { x, y, width: w, height: h, fill: 'none', stroke: 'rgba(224,49,49,.95)', 'stroke-width': 2, 'stroke-dasharray': '4 3' });
  }
  function label(text, cx, cy) {
    const d = document.createElement('div');
    d.className = 'gl-zone-label';
    d.textContent = text;
    d.style.left = cx + 'px';
    d.style.top = cy + 'px';
    d.style.transform = 'translate(-50%,-50%)';
    wrap().appendChild(d);
  }
  function edgeLabel(text) { const m = map(); const [x, y] = m.ptw(250, 226); label(text, x, y); }
  function ghost(on) {
    __editor.canvas.getObjects().forEach((o) => { if (o.__id) o.set({ opacity: on ? 0.5 : 1 }); });
    __editor.canvas.requestRenderAll();
  }
  // share of the card (trim area) covered by the drawn gloss shapes (union), in percent, one decimal
  function coverage() {
    const S = 2, W = 360 * S, H = 220 * S, c = document.createElement('canvas');
    c.width = W; c.height = H;
    const x = c.getContext('2d');
    x.fillStyle = '#000';
    shapes.forEach((s) => {
      const X = (s.x - 70) * S, Y = (s.y - 220) * S;
      if (s.k === 'ell') { x.beginPath(); x.ellipse(X + s.w * S / 2, Y + s.h * S / 2, s.w * S / 2, s.h * S / 2, 0, 0, 7); x.fill(); }
      else if (s.k === 'rect') x.fillRect(X, Y, s.w * S, s.h * S);
      else { x.fillRect(X, Y, s.w * S, s.h * S); x.clearRect(X + s.t * S, Y + s.t * S, (s.w - 2 * s.t) * S, (s.h - 2 * s.t) * S); }
    });
    const d = x.getImageData(0, 0, W, H).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 128) n++;
    return Math.round(1000 * n / (W * H)) / 10;
  }
  // fills the meter (text, bar, state) from the real count; tpl has {pct}; tags = {ok,warn,stop}
  function finishMeter(tpl, tags) {
    const el = document.querySelector('.gl-meter');
    const pct = coverage();
    const r = Math.round(pct);
    const st = pct > 50 ? 'stop' : pct > 30 ? 'warn' : 'ok';
    el.classList.remove('ok', 'warn', 'stop');
    el.classList.add(st);
    el.querySelector('b').textContent = tpl.replace('{pct}', POD.num(r));
    el.querySelector('.gl-meter-tag').textContent = tags[st];
    el.querySelector('.gl-bar > i').style.width = Math.min(100, pct) + '%';
    return { pct, r, st };
  }
  function placeMeter() {
    const m = map(), el = document.querySelector('.gl-meter.gl-on-stage');
    if (!el) return;
    const [, y] = m.ptw(0, 448);
    el.style.bottom = 'auto';
    el.style.top = Math.round(y + 12) + 'px';
  }
  return { measure, cache, map, svg, add, box, mark, tint, band, panel, edgeBand, red, redRect, label, edgeLabel, ghost, coverage, finishMeter, placeMeter, shapes, V };
})();
