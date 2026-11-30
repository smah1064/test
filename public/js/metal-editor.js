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
  const OVERLAP = 2; // px (1 mm at 2 px/mm): how far a repair reaches into the parts it joins
  const isMine = (o) => typeof (o && o.name) === 'string' && o.name.startsWith('metal:');
  // The page it works on (a "host"): the editor (attach) or the ready-design page's picture (prepare). Each says
  // its canvas, product, size, shape, colour and where the panel is, and how to draw the design alone.
  let ed = null;
  let report = null; // the last analysis
  let dirty = true;
  let timer = null;
  let busy = false;
  let panel = null;

  const product = () => ed && ed.product();
  const on = () => Boolean(product() && product().metal && F && R());
  const spec = () => F.spec(product());
  const shape = () => F.shapeOf(ed.shape());
  const sizeId = () => ed.sizeId() || product().sizes[0].id;
  const panelMm = () => F.panelMm(product(), sizeId());
  const area = () => ed.area(); // the panel on the canvas
  const ink = () => {
    const c = product().colors.find((x) => x.id === ed.colorId()) || product().colors[0];
    return c.ink || c.hex;
  };

  // ---------- The frame ----------
  function syncFrame() {
    const a = area();
    const { W, H } = panelMm();
    const key = [shape(), sizeId(), a.x, a.y, a.w, a.h].map(String).join('|');
    const objs = ed.canvas.getObjects();
    const old = objs.filter((o) => o.name === 'metal:frame');
    if (key === ed.frameKey && old.length === 1) return false;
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
      ed.frameKey = key;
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
      el = ed.render(k, a);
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
    // Where the loose parts are (all but the biggest, the frame and what holds to it), for their red rings.
    let looseSpots = [];
    if (r.pieces > 1) {
      const list = R().components(m, w, h).list.filter((c) => c.area >= 0.25 * ppm * ppm).sort((a, b) => b.area - a.area).slice(1);
      looseSpots = list.map((c) => ({ x: c.cx, y: c.cy, r: Math.max(c.box.x1 - c.box.x0, c.box.y1 - c.box.y0) / 2 }));
    }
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
    report = { ...r, looseSpots, covered, empty: words().length === 0, biggerOk, bigLabel: big.label, at: Date.now() };
    dirty = false;
    if (!ed.picture) {
      paintMarks();
      renderPanel();
    }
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
      const owner = ed;
      const ring = (x, y, r) => {
        const c = new fabric.Circle({
          name: 'metal:mark', left: a.x + x * k, top: a.y + y * k, radius: Math.max(r * k, 6), originX: 'center', originY: 'center',
          fill: 'rgba(224,49,49,0.08)', stroke: MARK_STROKE, strokeWidth: 2, strokeUniform: true,
          selectable: false, evented: false, excludeFromExport: true, objectCaching: false,
        });
        // (Not in any picture made from the canvas: the 3D, the live preview, the print. Fabric draws every object
        // there, `excludeFromExport` or not; the 3D showed the rings as solid discs.)
        const draw = c.render;
        c.render = function (cx) { if (owner.exporting && owner.exporting()) return; draw.call(this, cx); };
        return c;
      };
      const spots = [...(report.looseSpots || []), ...report.thin, ...report.narrow];
      for (const s of spots.slice(0, 60)) ed.canvas.add(ring(s.x, s.y, (s.r || 4) + 6));
      ed.canvas.requestRenderAll();
    } finally {
      busy = false;
    }
  }

  // ---------- One-tap fixes ----------
  /** Distance (chamfer 3-4, in thirds of a pixel) from every pixel to the nearest pixel where `isSet` is true. */
  function chamfer(m, w, h, isSet) {
    const INF = 1e9;
    const d = new Float32Array(w * h);
    for (let i = 0; i < d.length; i++) d[i] = isSet(m[i]) ? 0 : INF;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        let v = d[i];
        if (x > 0) v = Math.min(v, d[i - 1] + 3);
        if (y > 0) {
          v = Math.min(v, d[i - w] + 3);
          if (x > 0) v = Math.min(v, d[i - w - 1] + 4);
          if (x < w - 1) v = Math.min(v, d[i - w + 1] + 4);
        }
        d[i] = v;
      }
    }
    for (let y = h - 1; y >= 0; y--) {
      for (let x = w - 1; x >= 0; x--) {
        const i = y * w + x;
        let v = d[i];
        if (x < w - 1) v = Math.min(v, d[i + 1] + 3);
        if (y < h - 1) {
          v = Math.min(v, d[i + w] + 3);
          if (x < w - 1) v = Math.min(v, d[i + w + 1] + 4);
          if (x > 0) v = Math.min(v, d[i + w - 1] + 4);
        }
        d[i] = v;
      }
    }
    return d;
  }
  /** Gaps narrower than 2r px closed: grown by r, then shrunk by r (a "closing"). */
  function closeGaps(m, w, h, r) {
    const toMetal = chamfer(m, w, h, (v) => v === 1);
    const grown = new Uint8Array(w * h);
    for (let i = 0; i < grown.length; i++) grown[i] = toMetal[i] <= 3 * r ? 1 : 0;
    const toEmpty = chamfer(grown, w, h, (v) => v === 0);
    const out = new Uint8Array(w * h);
    for (let i = 0; i < out.length; i++) out[i] = m[i] || toEmpty[i] > 3 * r ? 1 : 0;
    return out;
  }
  /** The 4 hanging holes open again, whatever was added round them. */
  function openHoles(m, w, h, ppm) {
    const { W, H } = panelMm();
    for (const c of F.holes(shape(), W, H, spec())) {
      const cx = c.x * ppm;
      const cy = c.y * ppm;
      const r = c.r * ppm + 0.5;
      for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(h - 1, Math.ceil(cy + r)); y++) {
        for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(w - 1, Math.ceil(cx + r)); x++) {
          if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) m[y * w + x] = 0;
        }
      }
    }
  }
  /** Thin spots made thick enough: steel added round each one (where the metal is within reach), up to 3 rounds. */
  function thickenSpots(m, w, h, ppm, minLineMm) {
    let cur = m;
    const rr = Math.ceil((minLineMm / 2) * ppm) + 1;
    for (let round = 0; round < 3; round++) {
      const spots = R().thinSpots(cur, w, h, { ppm, minLineMm });
      if (!spots.length) break;
      const toMetal = chamfer(cur, w, h, (v) => v === 1);
      const next = Uint8Array.from(cur);
      for (const sp of spots) {
        const R0 = (sp.r || 2) + rr + 2;
        for (let y = Math.max(0, Math.floor(sp.y - R0)); y <= Math.min(h - 1, Math.ceil(sp.y + R0)); y++) {
          for (let x = Math.max(0, Math.floor(sp.x - R0)); x <= Math.min(w - 1, Math.ceil(sp.x + R0)); x++) {
            const i = y * w + x;
            if (!cur[i] && (x - sp.x) ** 2 + (y - sp.y) ** 2 <= R0 * R0 && toMetal[i] <= 3 * rr) next[i] = 1;
          }
        }
      }
      cur = next;
    }
    return cur;
  }
  const fixes = { close: false, link: false, thicken: false }; // what the customer has asked for on this design
  /**
   * The repairs, made again from the design as it is (without the old ones): narrow gaps closed (when asked), loose
   * parts joined by the shortest links (when asked), holes too small to stay open filled. What they add, exactly as
   * drawn at the checks' resolution, becomes the `metal:links` object.
   */
  function repair() {
    if (!on()) return { bars: 0 };
    const s = spec();
    const old = ed.canvas.getObjects().filter((o) => o.name === 'metal:links');
    const { m: base, w, h, ppm } = mask({ without: old });
    let cur = base;
    if (fixes.close) {
      cur = closeGaps(cur, w, h, Math.ceil((s.minGapMm / 2) * ppm) + 1);
      openHoles(cur, w, h, ppm);
    }
    let bars = [];
    if (fixes.link) {
      bars = R().links(cur, w, h, { ppm, linkMm: s.linkMm, minAreaPx: Math.round(0.25 * ppm * ppm) });
      cur = R().drawLinks(cur, w, h, bars, s.linkMm * ppm + 1);
    }
    cur = R().fillHoles(cur, w, h, R().smallHoles(cur, w, h, { ppm, minHoleMm: s.minHoleMm }));
    if (fixes.thicken) {
      cur = thickenSpots(cur, w, h, ppm, s.minLineMm);
      // (Thickening can bring two parts closer than the narrowest gap: closed again.)
      if (fixes.close) cur = closeGaps(cur, w, h, Math.ceil((s.minGapMm / 2) * ppm) + 1);
    }
    openHoles(cur, w, h, ppm);
    const added = new Uint8Array(w * h);
    let any = 0;
    for (let i = 0; i < added.length; i++) if (cur[i] && !base[i]) { added[i] = 255; any++; }
    // What is added reaches OVERLAP px into the parts it joins (they are steel there already: nothing changes on the
    // design). Only touching them at this 2 px/mm, a link met a dot's edge pixel, which the dot may half cover: in the
    // print file at 300 DPI a hairline was left between them, and the cut file had the dot loose (the job sheet said
    // «2 pieces»).
    if (any) {
      for (let pass = 0; pass < OVERLAP; pass++) {
        const grow = [];
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const i = y * w + x;
            if (added[i] || !base[i]) continue;
            if ((x > 0 && added[i - 1]) || (x < w - 1 && added[i + 1]) || (y > 0 && added[i - w]) || (y < h - 1 && added[i + w])) grow.push(i);
          }
        }
        for (const i of grow) added[i] = 255;
      }
    }
    const a = area();
    const { W } = panelMm();
    const k = a.w / W / ppm; // canvas units per px
    let d = '';
    if (any) {
      const tr = window.POD_TRACE.trace(added, w, h, { threshold: 128, simplify: 0.6, minArea: 1 });
      d = window.POD_TRACE.pathData(tr.contours, [k, k], [a.x, a.y]);
    }
    busy = true;
    try {
      old.forEach((o) => ed.canvas.remove(o));
      if (d) {
        const links = new fabric.Path(d, { name: 'metal:links', fill: ink(), fillRule: 'evenodd', stroke: null, strokeWidth: 0, selectable: false, evented: false, lockLayer: true, objectCaching: false });
        ed.canvas.add(links);
        const frame = ed.canvas.getObjects().find((o) => o.name === 'metal:frame');
        ed.canvas.moveTo(links, frame ? 1 : 0);
      }
    } finally {
      busy = false;
    }
    if (ed.commit) ed.commit();
    analyse();
    if (ed.renderCheck) ed.renderCheck();
    return { bars: bars.length, any };
  }
  /** «اربطها بالإطار»: loose parts joined (and the small holes filled). */
  function fixLinks() {
    if (!on()) return;
    fixes.link = true;
    const r = repair();
    ed.toast(ed.t(r.any ? 'metal.linked' : 'metal.nothingToLink', { n: POD.num(r.bars) }));
  }
  /** «اقفل المسافات الضيقة»: parts closer than the narrowest gap joined into one (a mark onto its letter). */
  function fixGaps() {
    if (!on()) return;
    fixes.close = true;
    repair();
    ed.toast(ed.t('metal.gapsClosed'));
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
    // (Thicker letters change what the links join; and what is still thin gets steel added round it: made again.)
    fixes.thicken = true;
    repair();
    if (ed.renderCheck) ed.renderCheck();
    ed.toast(ed.t(n ? 'metal.thickened' : 'metal.noText'));
  }

  // ---------- Its panel: the one-tap fixes, above the check list (the list itself says what is wrong) ----------
  function renderPanel() {
    if (!panel) {
      const list = document.getElementById('check-list');
      if (!list) return;
      panel = document.createElement('div');
      panel.id = 'metal-panel';
      panel.className = 'metal-panel';
      list.insertAdjacentElement('beforebegin', panel);
      panel.addEventListener('click', (e) => {
        const b = e.target.closest('[data-metal-fix]');
        if (!b) return;
        if (b.dataset.metalFix === 'links') fixLinks();
        if (b.dataset.metalFix === 'thicken') fixThicken();
        if (b.dataset.metalFix === 'gaps') fixGaps();
      });
    }
    const t = ed.t;
    const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const btn = (id, key) => `<button type="button" class="btn btn-sm metal-fix" data-metal-fix="${id}">${esc(t(key))}</button>`;
    const parts = [];
    if (on() && report) {
      if (report.pieces > 1) parts.push(btn('links', 'metal.fixLinks'));
      else if (report.smallHoles.length) parts.push(btn('links', 'metal.fixHoles'));
      if (report.narrow.length) parts.push(btn('gaps', 'metal.fixGaps'));
      if (report.thin.length) parts.push(btn('thicken', 'metal.fixThicken'));
      if (report.biggerOk) parts.push(`<p class="metal-tip">${esc(t('metal.biggerOk', { size: POD.tr ? POD.tr(report.bigLabel) : report.bigLabel.en }))}</p>`);
    }
    panel.hidden = !parts.length;
    panel.innerHTML = parts.join('');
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
    const st = ctx.st;
    const host = {
      canvas: ctx.canvas,
      product: () => st.product,
      shape: () => st.options && st.options.shape,
      sizeId: () => st.sizeId,
      colorId: () => st.colorId,
      area: () => ctx.rects().trim,
      render: (k, a) => ctx.withArtworkOnly(() => ctx.canvas.toCanvasElement(k, { left: a.x, top: a.y, width: a.w, height: a.h }), a),
      commit: ctx.commit,
      renderCheck: ctx.renderCheck,
      t: ctx.t,
      toast: ctx.toast,
      exporting: () => Boolean(st.exporting),
      frameKey: '',
    };
    ed = host;
    const changed = (e) => {
      if (ed !== host || busy || (e && e.target && e.target.name === 'metal:mark')) return;
      schedule();
    };
    ['object:added', 'object:removed', 'object:modified', 'text:changed'].forEach((ev) => host.canvas.on(ev, changed));
    // The shape, size, colour or product can change without a canvas event: checked after each drawing (cheap).
    host.canvas.on('after:render', () => {
      if (ed !== host) return;
      if (!on() || busy) {
        if (panel && !on()) panel.hidden = true;
        return;
      }
      const a = area();
      const key = [shape(), sizeId(), a.x, a.y, a.w, a.h].map(String).join('|');
      const frame = host.canvas.getObjects().find((o) => o.name === 'metal:frame');
      if (key !== host.frameKey || !frame) setTimeout(() => { if (ed === host && syncFrame()) { host.commit(); schedule(); } }, 0);
      else if (frame.fill !== ink()) frame.set('fill', ink());
    });
    setTimeout(async () => {
      if (!on()) return;
      syncFrame();
      // A ready design just opened (not one with its links already, from a draft or the cart): repaired as on the
      // quick order, so a verse doesn't open with 242 red rings the customer can't touch. Its fonts first.
      const ready = st.libraryId && !host.canvas.getObjects().some((o) => o.name === 'metal:links');
      if (!ready) return schedule();
      try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) { /* drawn as it is */ }
      if (ed !== host || !on()) return;
      fixes.close = true;
      fixes.link = true;
      fixes.thicken = true;
      const r = repair();
      if (r.any) host.toast(host.t('metal.linked', { n: POD.num(r.bars) }));
    }, 0);
  }

  /**
   * The ready-design page (public/js/design-render.js): on its picture's canvas, the frame in the chosen shape and the
   * repairs a quick order needs with no fix buttons to press (narrow gaps closed, loose parts joined, small holes
   * filled). Returns the analysis afterwards: `ok` false means the design must be finished in the editor.
   * opts: { product, sizeId, shape, colorId, area: the panel on that canvas }.
   */
  function prepare(canvas, opts) {
    const before = ed;
    const host = {
      picture: true,
      canvas,
      product: () => opts.product,
      shape: () => opts.shape,
      sizeId: () => opts.sizeId,
      colorId: () => opts.colorId,
      area: () => opts.area,
      render: (k, a) => {
        const bg = [canvas.backgroundImage, canvas.backgroundColor, canvas.overlayImage];
        canvas.backgroundImage = null;
        canvas.backgroundColor = '';
        canvas.overlayImage = null;
        try {
          return canvas.toCanvasElement(k, { left: a.x, top: a.y, width: a.w, height: a.h });
        } finally {
          [canvas.backgroundImage, canvas.backgroundColor, canvas.overlayImage] = bg;
        }
      },
      t: (k) => k,
      frameKey: '',
    };
    const saved = { fixes: { ...fixes }, report };
    ed = host;
    try {
      if (!on()) return null;
      syncFrame();
      fixes.close = true;
      fixes.link = true;
      fixes.thicken = true;
      repair();
      return report;
    } finally {
      const out = report;
      ed = before;
      Object.assign(fixes, saved.fixes);
      report = saved.report;
      host.result = out;
    }
  }

  window.POD_METAL_EDITOR = { attach, prepare, issues, stops, layerName, analyse, fixLinks, fixGaps, fixThicken, get report() { return report; } };
})();
