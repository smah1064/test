/*
 * Metal calligraphy in the editor (owner, 30 Nov 2026; docs/metal-calligraphy-plan.md): the frame, the checks the
 * workshop needs, the red marks on the design and the one-tap fixes. Loaded by public/editor.html after
 * metal-frame.js and metal-rules.js; does nothing on other products.
 *
 * The editor (public/js/editor.js) only calls:
 *   POD_METAL_EDITOR.attach({ canvas, st, rects, withArtworkOnly, commit, renderCheck, t, toast })   once, at start;
 *   POD_METAL_EDITOR.issues()      its problems for the check list (each { level, key, obj: null, params });
 *   POD_METAL_EDITOR.stops()       what blocks "Add to cart" (texts), analysed afresh if anything changed;
 *   POD_METAL_EDITOR.layerName(o)  the layer list's name for its own objects (null for others).
 * Everything else happens here: it follows the canvas's own events and keeps its own panel under the check list.
 *
 * Objects it owns (all `selectable: false, evented: false`): `metal:frame` (the band in the chosen shape with its
 * 4 hanging holes, at the bottom; rebuilt when the shape or the size changes), `metal:links` (the bars that join loose
 * parts and the plugs that fill holes too small to stay open; made only when the customer taps «اربطها بالإطار»),
 * `metal:mark` (red rings on the problems; `excludeFromExport`, so never printed or saved).
 */
(function () {
  'use strict';

  const F = window.POD_METAL_FRAME;
  const R = () => window.POD_METAL_RULES;
  const PPM = 2; // the checks' resolution: 2 px per mm (a 2 mm line is 4 px)
  const MARK_STROKE = '#e03131';
  const isMine = (o) => typeof (o && o.name) === 'string' && o.name.startsWith('metal:');
  let ed = null; // what the editor passed to attach()
  let report = null; // the last analysis
  let dirty = true;
  let timer = null;
  let busy = false;
  let frameKey = '';
  let panel = null;

  const product = () => ed && ed.st.product;
  const on = () => Boolean(product() && product().metal && F && R());
  const spec = () => F.spec(product());
  const shape = () => F.shapeOf(ed.st.options && ed.st.options.shape);
  const sizeId = () => ed.st.sizeId || product().sizes[0].id;
  const panelMm = () => F.panelMm(product(), sizeId());
  const area = () => ed.rects().trim; // the panel on the canvas
  const ink = () => {
    const c = product().colors.find((x) => x.id === ed.st.colorId) || product().colors[0];
    return c.ink || c.hex;
  };

  // ---------- The frame ----------
  function syncFrame() {
    const a = area();
    const { W, H } = panelMm();
    const key = [shape(), sizeId(), a.x, a.y, a.w, a.h].map(String).join('|');
    const objs = ed.canvas.getObjects();
    const old = objs.filter((o) => o.name === 'metal:frame');
    if (key === frameKey && old.length === 1) return false;
    busy = true;
    try {
      old.forEach((o) => ed.canvas.remove(o));
      const d = F.framePath(shape(), W, H, spec(), { s: a.w / W, ox: a.x, oy: a.y });
      const frame = new fabric.Path(d, {
        name: 'metal:frame', fill: ink(), fillRule: 'evenodd', stroke: null, strokeWidth: 0,
        selectable: false, evented: false, lockLayer: true, objectCaching: false,
      });
      ed.canvas.add(frame);
      ed.canvas.sendToBack(frame);
      frameKey = key;
    } finally {
      busy = false;
    }
    return true;
  }

  // ---------- Rendering the design as a mask ----------
  /** The design (everything printed) as a mask at PPM px/mm; `without` objects hidden for the render. */
  function mask({ without = [] } = {}) {
    const a = area();
    const { W, H } = panelMm();
    const k = (PPM * W) / a.w;
    const hidden = without.filter((o) => o.visible !== false);
    hidden.forEach((o) => { o.visible = false; });
    const marks = ed.canvas.getObjects().filter((o) => o.name === 'metal:mark');
    marks.forEach((o) => { o.visible = false; });
    let el;
    try {
      el = ed.withArtworkOnly(() => ed.canvas.toCanvasElement(k, { left: a.x, top: a.y, width: a.w, height: a.h }), a);
    } finally {
      hidden.forEach((o) => { o.visible = true; });
      marks.forEach((o) => { o.visible = true; });
    }
    const w = el.width;
    const h = el.height;
    const px = el.getContext('2d').getImageData(0, 0, w, h).data;
    const m = new Uint8Array(w * h);
    for (let i = 0; i < m.length; i++) m[i] = px[i * 4 + 3] >= 128 ? 1 : 0;
    return { m, w, h, ppm: w / W };
  }

  // ---------- Analysis ----------
  const words = () => ed.canvas.getObjects().filter((o) => !isMine(o) && o.visible !== false && !o.excludeFromExport);
  function analyse() {
    clearTimeout(timer);
    if (!on()) { report = null; return null; }
    syncFrame();
    const s = spec();
    const { m, w, h, ppm } = mask();
    const opts = { ppm, minLineMm: s.minLineMm, minGapMm: s.minGapMm, minHoleMm: s.minHoleMm };
    const r = R().analyse(m, w, h, opts);
    // The hanging holes must stay open (nothing drawn over them).
    const { W, H } = panelMm();
    const covered = F.holes(shape(), W, H, s).filter((c) => m[Math.round(c.y * ppm) * w + Math.round(c.x * ppm)]).length;
    // Would the bigger size pass where this one doesn't? (The same design, everything 1.25 times as big.)
    let biggerOk = false;
    const sizes = product().sizes;
    const now = sizes.find((z) => z.id === sizeId());
    const big = sizes.reduce((b, z) => ((z.printScale || 1) > (b.printScale || 1) ? z : b), sizes[0]);
    if (!r.ok && r.pieces === 1 && big !== now) {
      const f = (big.printScale || 1) / ((now && now.printScale) || 1);
      biggerOk = R().analyse(m, w, h, { ...opts, ppm: ppm * f }).ok;
    }
    report = { ...r, covered, empty: words().length === 0, biggerOk, bigLabel: big.label, at: Date.now() };
    dirty = false;
    paintMarks();
    renderPanel();
    return report;
  }
  function schedule() {
    if (!on() || busy) return;
    dirty = true;
    clearTimeout(timer);
    timer = setTimeout(() => {
      analyse();
      if (ed.renderCheck) ed.renderCheck();
    }, 450);
  }

  // ---------- Red marks on the design ----------
  function paintMarks() {
    busy = true;
    try {
      ed.canvas.getObjects().filter((o) => o.name === 'metal:mark').forEach((o) => ed.canvas.remove(o));
      if (!report) return;
      const a = area();
      const { W } = panelMm();
      const k = a.w / W / PPM; // canvas units per mask px
      const ring = (x, y, r) => new fabric.Circle({
        name: 'metal:mark', left: a.x + x * k, top: a.y + y * k, radius: Math.max(r * k, 6), originX: 'center', originY: 'center',
        fill: 'rgba(224,49,49,0.08)', stroke: MARK_STROKE, strokeWidth: 2, strokeUniform: true,
        selectable: false, evented: false, excludeFromExport: true, objectCaching: false,
      });
      const spots = [...(report.looseSpots || []), ...report.thin, ...report.narrow];
      for (const s of spots.slice(0, 60)) ed.canvas.add(ring(s.x, s.y, (s.r || 4) + 6));
      ed.canvas.requestRenderAll();
    } finally {
      busy = false;
    }
  }

  // ---------- One-tap fixes ----------
  /** «اربطها بالإطار»: links that join every loose part (shortest first), and plugs in holes too small to stay open. */
  function fixLinks() {
    if (!on()) return;
    const s = spec();
    const oldLinks = ed.canvas.getObjects().filter((o) => o.name === 'metal:links');
    const { m, w, h, ppm } = mask({ without: oldLinks });
    const bars = R().links(m, w, h, { ppm, linkMm: s.linkMm, minAreaPx: Math.round(0.25 * ppm * ppm) });
    const holes = R().smallHoles(R().drawLinks(m, w, h, bars, Math.max(1, s.linkMm * ppm)), w, h, { ppm, minHoleMm: s.minHoleMm });
    const a = area();
    const { W } = panelMm();
    const k = a.w / W / ppm; // canvas units per px
    const half = (s.linkMm * ppm) / 2;
    let d = '';
    for (const b of bars) {
      // Each bar as a rectangle `linkMm` wide along the segment (canvas units).
      const dx = b.x2 - b.x1;
      const dy = b.y2 - b.y1;
      const len = Math.hypot(dx, dy) || 1;
      const nx = (-dy / len) * half;
      const ny = (dx / len) * half;
      const ex = (dx / len) * half; // a little past each end, into the metal
      const ey = (dy / len) * half;
      const P = (x, y) => `${(a.x + (x + 0.5) * k).toFixed(2)} ${(a.y + (y + 0.5) * k).toFixed(2)}`;
      d += `M${P(b.x1 - ex + nx, b.y1 - ey + ny)}L${P(b.x2 + ex + nx, b.y2 + ey + ny)}L${P(b.x2 + ex - nx, b.y2 + ey - ny)}L${P(b.x1 - ex - nx, b.y1 - ey - ny)}Z`;
    }
    for (const c of holes) {
      const r = (c.r + 1) * k;
      const cx = a.x + (c.x + 0.5) * k;
      const cy = a.y + (c.y + 0.5) * k;
      d += `M${(cx - r).toFixed(2)} ${cy.toFixed(2)}A${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(cx + r).toFixed(2)} ${cy.toFixed(2)}A${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(cx - r).toFixed(2)} ${cy.toFixed(2)}Z`;
    }
    busy = true;
    try {
      oldLinks.forEach((o) => ed.canvas.remove(o));
      if (d) {
        const links = new fabric.Path(d, { name: 'metal:links', fill: ink(), stroke: null, strokeWidth: 0, selectable: false, evented: false, lockLayer: true, objectCaching: false });
        ed.canvas.add(links);
        const frame = ed.canvas.getObjects().find((o) => o.name === 'metal:frame');
        ed.canvas.moveTo(links, frame ? 1 : 0);
      }
    } finally {
      busy = false;
    }
    ed.commit();
    analyse();
    if (ed.renderCheck) ed.renderCheck();
    ed.toast(ed.t(bars.length || holes.length ? 'metal.linked' : 'metal.nothingToLink', { n: bars.length }));
  }
  /** «تخين الحروف»: every text one step thicker (its joining outline, public/js/fabric-ext.js laserTone `thicken`). */
  function fixThicken() {
    if (!on()) return;
    let n = 0;
    for (const o of words()) {
      if (!/text/i.test(o.type || '')) continue;
      o.thicken = Math.min(2, (Number(o.thicken) || 0) + 0.5);
      o.dirty = true;
      n++;
    }
    ed.commit();
    analyse();
    if (ed.renderCheck) ed.renderCheck();
    ed.toast(ed.t(n ? 'metal.thickened' : 'metal.noText'));
  }

  // ---------- Its panel, under the check list ----------
  function renderPanel() {
    if (!panel) {
      const list = document.getElementById('check-list');
      if (!list) return;
      panel = document.createElement('div');
      panel.id = 'metal-panel';
      panel.className = 'metal-panel';
      list.insertAdjacentElement('afterend', panel);
      panel.addEventListener('click', (e) => {
        const b = e.target.closest('[data-metal-fix]');
        if (!b) return;
        if (b.dataset.metalFix === 'links') fixLinks();
        if (b.dataset.metalFix === 'thicken') fixThicken();
      });
    }
    panel.hidden = !on() || !report;
    if (panel.hidden) return;
    const t = ed.t;
    const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const lines = [];
    const btn = (id, key) => `<button type="button" class="btn btn-sm metal-fix" data-metal-fix="${id}">${esc(t(key))}</button>`;
    if (report.empty) lines.push(`<p class="metal-bad">${esc(t('metal.empty'))}</p>`);
    if (report.pieces > 1) lines.push(`<p class="metal-bad">${esc(t('metal.loose', { n: POD.num(report.pieces - 1) }))}</p>${btn('links', 'metal.fixLinks')}`);
    if (report.thin.length) lines.push(`<p class="metal-bad">${esc(t('metal.thin', { n: POD.num(report.thin.length), mm: POD.num(spec().minLineMm) }))}</p>${btn('thicken', 'metal.fixThicken')}`);
    if (report.narrow.length) lines.push(`<p class="metal-bad">${esc(t('metal.narrow', { n: POD.num(report.narrow.length), mm: POD.num(spec().minGapMm) }))}</p>`);
    if (report.covered) lines.push(`<p class="metal-bad">${esc(t('metal.holeCovered'))}</p>`);
    if (report.smallHoles.length && report.pieces === 1) lines.push(`<p class="metal-warn">${esc(t('metal.smallHoles', { n: POD.num(report.smallHoles.length) }))}</p>${btn('links', 'metal.fixHoles')}`);
    if (report.biggerOk) lines.push(`<p class="metal-tip">${esc(t('metal.biggerOk', { size: POD.tr ? POD.tr(report.bigLabel) : report.bigLabel.en }))}</p>`);
    if (!lines.length) lines.push(`<p class="metal-ok">${esc(t('metal.ok'))}</p>`);
    panel.innerHTML = lines.join('');
  }

  // ---------- What the editor asks ----------
  function current() {
    if (!on()) return null;
    if (dirty || !report) analyse();
    return report;
  }
  function issues() {
    const r = on() ? report : null; // (the check list is drawn often: the last analysis; stops() analyses afresh)
    if (!r) return [];
    const out = [];
    const t = (key, params = {}) => ({ level: 'error', key, obj: null, params });
    if (r.empty) out.push(t('metal.empty'));
    if (r.pieces > 1) out.push(t('metal.loose', { n: POD.num(r.pieces - 1) }));
    if (r.thin.length) out.push(t('metal.thin', { n: POD.num(r.thin.length), mm: POD.num(spec().minLineMm) }));
    if (r.narrow.length) out.push(t('metal.narrow', { n: POD.num(r.narrow.length), mm: POD.num(spec().minGapMm) }));
    if (r.covered) out.push(t('metal.holeCovered'));
    if (r.smallHoles.length && r.pieces === 1) out.push({ level: 'warn', key: 'metal.smallHoles', obj: null, params: { n: POD.num(r.smallHoles.length) } });
    return out;
  }
  function stops() {
    const r = current();
    if (!r) return [];
    return issues().filter((i) => i.level === 'error').map((i) => ed.t(i.key, i.params));
  }
  function layerName(o) {
    if (!isMine(o) || !ed) return null;
    return ed.t(o.name === 'metal:frame' ? 'metal.layerFrame' : 'metal.layerLinks');
  }

  function attach(ctx) {
    ed = ctx;
    const changed = (e) => {
      if (busy || (e && e.target && e.target.name === 'metal:mark')) return;
      schedule();
    };
    ['object:added', 'object:removed', 'object:modified', 'text:changed'].forEach((ev) => ed.canvas.on(ev, changed));
    // The shape, size, colour or product can change without a canvas event: checked after each drawing (cheap).
    ed.canvas.on('after:render', () => {
      if (!on() || busy) {
        if (panel && !on()) panel.hidden = true;
        return;
      }
      const a = area();
      const key = [shape(), sizeId(), a.x, a.y, a.w, a.h].map(String).join('|');
      const frame = ed.canvas.getObjects().find((o) => o.name === 'metal:frame');
      if (key !== frameKey || !frame) setTimeout(() => { if (syncFrame()) { ed.commit(); schedule(); } }, 0);
      else if (frame.fill !== ink()) { frame.set('fill', ink()); }
    });
    setTimeout(() => { if (on()) { syncFrame(); schedule(); } }, 0);
  }

  window.POD_METAL_EDITOR = { attach, issues, stops, layerName, analyse, fixLinks, fixThicken, get report() { return report; } };
})();
