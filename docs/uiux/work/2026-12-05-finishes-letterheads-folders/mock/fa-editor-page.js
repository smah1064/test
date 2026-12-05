/*
 * Lot A (prefix fa-), #340, step 2: what the frames on TODAY'S REAL EDITOR share (window.FAE). Put into the local copy's
 * editor page by fa-editor.js, after finish.css and the finish scripts. Mock only: nothing is saved, nothing leaves the page.
 *
 * What is today's (the local copy's own, untouched): the page, its CSS and fonts, the top bar, the tools, the element bar, the
 *   design area and its canvas, the selection outline, the pill's element and its two halves, the note slot under the pill, the
 *   no-finish bands and the «حافة» label (the #306 code), the meter's element and classes, the check chip, the layers list,
 *   the corner picture of the whole item, the toast, undo and preview, the buy bar, the docked panel on a computer.
 * What is the mock's (written here over it): the letterhead takes the #306 layer at all (POD_GLOSS.PRODUCTS.letterhead and a
 *   `gloss` option exist only in this page's memory); the pill's second word («تشطيبات»); the words of the note; the meter's
 *   row (mark, name, percent); the finish row in #el-strip (FINISH_PARTS); the chip; the design and its finishes, painted on
 *   the real canvas after each render by finish-art.js / finish-draw.js over real, unseen objects (one per part, so the
 *   selection, the element bar and the layers list are the editor's own); the sample numbers (1,000 sheets is not a pack
 *   today); the room the design keeps (the rule each frame needs, said in notes-fa.md).
 */
(function () {
  'use strict';
  const E = window.__editor, c = E.canvas, st = E.st;
  const D = window.FINISH_DATA, W = window.FINISH_WORDS, A = window.FINISH_ART, P = window.FINISH_PARTS, FD = window.FINISH_DRAW;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const $ = (id) => document.getElementById(id);
  const S = { lang: 'ar', view: 'print', passes: {}, art: null, objs: {}, res: null, sheet: null, caseId: 'main', hide: [], paintOff: false };
  const t = (k, v) => W.t(k, S.lang, v);
  const lh = D.letterhead;
  const partOf = (id) => lh.parts.find((p) => p.id === id);
  const label = (id) => D.t(id === 'name' ? lh.companyShort : partOf(id).label, S.lang);

  /** The alpha box of a mask, in mm of the sheet. */
  function boxOf(art, mask) {
    const cx = mask.getContext('2d'), d = cx.getImageData(0, 0, mask.width, mask.height).data;
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let y = 0; y < mask.height; y++) for (let x = 0; x < mask.width; x++) if (d[(y * mask.width + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const k = art.k * art.mm;
    return { x: x0 / k, y: y0 / k, w: (x1 - x0 + 1) / k, h: (y1 - y0 + 1) / k };
  }

  /** Once per page: the letterhead takes the layer, the real unseen objects, the painter, the sample numbers. */
  async function init(o) {
    S.lang = o.lang; S.caseId = o.caseId || 'main';
    document.head.insertAdjacentHTML('beforeend', '<style>#start-here, #stage-hint, #sample-note { display: none !important; } .fae-off { display: none !important; }</style>');
    // the letterhead takes the #306 layer (in this page's memory only)
    window.POD_GLOSS.PRODUCTS.letterhead = { choices: { none: [], front: ['front'] }, sides: ['front'], greyPapers: [], setPaper: null, lamination: null, fold: null, coverage: 'side' };
    S.glossOpt = { id: 'gloss', name: { en: 'Finishes', ar: 'التشطيبات' }, choices: [{ id: 'none', name: { en: 'None', ar: 'من غير' }, price: 0 }, { id: 'front', name: { en: 'Sheet', ar: 'الورقة' }, price: 0 }] };
    st.product.options = (st.product.options || []).concat([S.glossOpt]);
    st.options = Object.assign({}, st.options, { gloss: 'front' });
    // one real, unseen object per part, at the part's own place (so the editor's selection and lists are its own)
    const R = E.rects().trim, mm = R.w / lh.size.wMm;
    const probe = A.letterhead({ lang: S.lang, w: 420, k: 1, caseId: S.caseId });
    const pad = 0.8;
    for (const p of probe.parts) {
      const b = boxOf(probe, p.mask);
      const at = { left: R.x + (b.x - pad) * mm, top: R.y + (b.y - pad) * mm, opacity: 0, objectCaching: false };
      const w = (b.w + 2 * pad) * mm, h = (b.h + 2 * pad) * mm;
      let obj;
      if (p.kind === 'text') {
        obj = new fabric.IText(D.t(partOf(p.id).label, S.lang), Object.assign({ fontFamily: 'Cairo', fontSize: partOf(p.id).pt * 0.3528 * mm, fontWeight: p.id === 'name' ? 700 : 400, fill: p.colour }, at));
        obj.set({ scaleX: w / obj.width, scaleY: h / obj.height });
      } else if (p.kind === 'logo') {
        const cv = document.createElement('canvas'); cv.width = cv.height = 640;
        const cx = cv.getContext('2d'); cx.strokeStyle = lh.ink; A.waves(cx, 0, 0, 640);
        obj = new fabric.Image(cv, Object.assign({}, at)); obj.set({ scaleX: w / 640, scaleY: h / 640 });
      } else obj = new fabric.Rect(Object.assign({ width: w, height: Math.max(h, 0.5), fill: p.colour || '#bfc4ca' }, at));
      obj.faPart = p.id;
      c.add(obj);
      S.objs[p.id] = obj;
      S.boxes = S.boxes || {};
      S.boxes[p.id] = { left: at.left, top: at.top, w, h };
    }
    await wait(300);
    // (the editor's own handlers may have re-measured a new object: each one is put back on its part's box)
    Object.keys(S.objs).forEach((id) => { const o = S.objs[id], b = S.boxes[id]; o.set({ originX: 'left', originY: 'top', angle: 0, left: b.left, top: b.top, scaleX: b.w / o.width, scaleY: b.h / o.height }); o.setCoords(); });
    c.discardActiveObject();
    // the design and its finishes, painted after every render on whichever context was rendered (the corner picture too)
    c.on('after:render', (opt) => {
      if (S.paintOff) return;
      const cx = (opt && opt.ctx) || c.getContext();
      const main = cx === c.getContext();
      const vt = c.viewportTransform, T = E.rects().trim;
      const w = T.w * vt[0], x = T.x * vt[0] + vt[4], y = T.y * vt[3] + vt[5];
      if (w < 8) return;
      let art = main ? S.art : S.small;
      if (!art || Math.abs(art.w - w) > 0.01) { art = A.letterhead({ lang: S.lang, w, k: main ? 2 : 3, caseId: S.caseId }); if (main) S.art = art; else S.small = art; }
      const r = main ? c.getRetinaScaling() : 1;
      cx.save();
      cx.setTransform(r, 0, 0, r, 0, 0);
      const res = A.draw(cx, art, { view: S.view, passes: S.passes, paper: 'white', x, y, marks: main, hide: S.hide });
      cx.restore();
      if (!main) return;
      S.res = res;
      S.sheet = { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, w: Math.round(w * 10) / 10, h: Math.round(T.h * vt[3] * 10) / 10, mm: Math.round((w / lh.size.wMm) * 100) / 100 };
    });
    // today's own switch drawn once (the pill and the panel's switch appear with the option)
    E.setGlossLayer(true); await wait(150); E.setGlossLayer(false);
    numbers(lh.cases.main.pack);
    await wait(200);
  }

  /** The sample pack in the top bar and the total in the buy bar (1,000 sheets is not a pack today). */
  function numbers(total, qty) {
    const price = $('price'); if (price) price.textContent = D.money(total, S.lang);
    const now = D.num(qty || 1000, S.lang);
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const re = new RegExp('(^|[^0-9٠-٩٬,.])(' + [100, 250, 500].map((n) => D.num(n, S.lang)).join('|') + ')(?=\\s)');
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      if (n.parentElement.closest('script, style, #stage, .el-strip, .finish-rows, .flyout, #toast-root, #prod-options, #sec-check, .layers')) continue;
      if (re.test(n.textContent)) n.textContent = n.textContent.replace(re, '$1' + now);
    }
  }

  /** Print or Finishes layer (today's own switch), then the mock's view. o.printNote: the note right after the sheet closed. */
  async function layer(name, o) {
    o = o || {};
    S.view = name === 'finishes' ? 'finishes' : 'print';
    E.setGlossLayer(name === 'finishes');
    st.glossPrintNote = Boolean(o.printNote);
    await wait(250);
  }

  /** Which part has which pass. */
  function passes(map) { S.passes = Object.assign({}, map); c.requestRenderAll(); }

  /** Selects a part's real object as a tap would (or nothing), and lets the editor draw its own element bar. */
  async function select(id) {
    if (!id) { c.discardActiveObject(); c.fire('selection:cleared', {}); c.requestRenderAll(); await wait(350); return; }
    const o = S.objs[id];
    c.setActiveObject(o);
    c.fire('selection:created', { selected: [o], target: o });
    c.requestRenderAll();
    await wait(450);
  }

  /** The finish row in #el-strip, in the tick row's place (phone). html: FINISH_PARTS markup and the one line under it. */
  function strip(html) {
    const s = $('el-strip');
    s.innerHTML = html;
    s.hidden = !html;
    document.querySelectorAll('#el-bar .el-btn.active').forEach((b) => b.classList.remove('active'));
  }

  /**
   * The room the design keeps. room: px kept free above and below the sheet (today's rule keeps them equal), or { top, bottom }
   * for the 360 x 640 crop ("the pill's room above only"). Runs today's own fit() once with the pill's room alone (108 px, what a
   * product with a pill gets) and a zoom under 100% for the rest, then puts the sheet in the middle of the room left.
   */
  async function fit(room) {
    const top = typeof room === 'number' ? room : room.top, bottom = typeof room === 'number' ? room : room.bottom;
    const stage = $('stage');
    const run = (zoom) => {
      const opts = st.product.options, emb = st.product.embroidery;
      st.product.options = opts.filter((x) => x !== S.glossOpt); st.product.embroidery = true; // one fit() with the pill's room alone
      st.zoom = zoom / 0.8;
      $('zoom-out').disabled = false;
      $('zoom-out').click();
      st.product.options = opts; st.product.embroidery = emb;
    };
    await wait(350); // (the stage's own resize observer has run by now: nothing of the editor's fits after this)
    c.wrapperEl.style.top = '';
    run(1);
    await wait(300);
    const h108 = E.rects().trim.h * c.viewportTransform[3];
    const Hs = stage.clientHeight;
    const want = Math.max(40, Hs - 24 - top - bottom);
    const k = Math.min(1, Math.max(0.5, want / h108));
    if (Math.abs(k - 1) > 0.005) { run(k); await wait(300); }
    // the middle of the room
    const sr = stage.getBoundingClientRect();
    const mid = () => { const vt = c.viewportTransform, T = E.rects().trim, cr = c.lowerCanvasEl.getBoundingClientRect(); return cr.top + (T.y + T.h / 2) * vt[3] + vt[5]; };
    const goal = sr.top + top + (Hs - top - bottom) / 2;
    stage.scrollTop += mid() - goal;
    await wait(60);
    const left = Math.round(goal - mid());
    if (Math.abs(left) > 0) c.wrapperEl.style.top = left + 'px'; // (the canvas's own box is position: relative; its place in the layout is not touched)
    c.requestRenderAll();
    await wait(350);
    S.fit = { k: Math.round(k * 1000) / 1000, shift: left, Hs, top, bottom, goal: Math.round(goal), mid: Math.round(mid()), scroll: stage.scrollTop };
    return S.fit;
  }

  /** The words and parts the mock writes over today's, last thing before a picture. */
  function dress(o) {
    o = o || {};
    S.dressed = o;
    // the pill's second word
    const halves = $('method-pill').querySelectorAll('.side-tab');
    if (halves[1]) halves[1].textContent = t('finish.layer');
    // the note slot
    const note = $('gloss-note');
    const words = o.note === 'print' ? [t('finish.printNote'), ''] : o.note === 'empty' ? [t('finish.empty'), t('finish.follows')] : null;
    note.hidden = !words;
    note.innerHTML = words ? (o.note === 'print' ? P.esc(words[0]) : '<b>' + P.esc(words[0]) + '</b><br>' + P.esc(words[1])) : '';
    // the chip in the pill's row
    document.querySelectorAll('.finish-chip').forEach((x) => x.remove());
    if (o.chip) document.querySelector('.stage-bar').insertAdjacentHTML('beforeend', '<button type="button" class="finish-chip">' + P.esc(t('finish.chip', { count: D.finishCount(o.chip.count, S.lang), price: D.money(o.chip.price, S.lang) })) + '</button>');
    // the check chip
    const chip = $('check-chip');
    if (o.check) {
      chip.className = 'check-chip ' + (o.check === 'check.ok' ? 'ok' : o.check === 'check.nothing' ? 'ok' : 'warn');
      chip.innerHTML = (o.check === 'check.ok' ? '✓ ' : '') + '<span>' + P.esc(t(o.check)) + '</span>';
    }
    // the meter: one row, the worst (the finish with the highest percentage), or away
    const m = $('gloss-meter');
    if (o.meter) {
      const txt = t('finish.meter', { finish: D.t(D.finishes[o.meter.finish].name, S.lang), pct: D.num(o.meter.pct, S.lang), side: t('finish.side.sheet') });
      m.hidden = false; m.classList.remove('fae-off');
      m.setAttribute('aria-label', txt);
      m.innerHTML = '<div class="gm-row"><span class="gm-text">' + P.mark(o.meter.pass) + ' ' + P.esc(txt) + '</span>' + (o.meter.pct > 0 ? '<span class="gm-tag">' + P.esc(t('gloss.meter.ok')) + '</span>' : '') + '</div>' +
        '<div class="gm-track" aria-hidden="true"><span class="gm-fill" style="width:' + o.meter.pct + '%"></span><i class="gm-tick" style="inset-inline-start:' + lh.meter.warnPct + '%"></i><i class="gm-tick" style="inset-inline-start:' + lh.meter.stopPct + '%"></i></div>';
    } else m.classList.add('fae-off');
    if (o.total != null) numbers(o.total);
    if (o.floatBar === false) $('float-bar').classList.add('fae-off'); else $('float-bar').classList.remove('fae-off');
  }

  /** Last thing before the picture: the editor's own late redraws are over, so the mock's words go on once more; today's
   * problem outlines are for the unseen stand-in objects, not for the design, and are left out. */
  async function last() {
    S.seen = (st.issues || []).map((i) => i.key || i.type || i.id || '?');
    st.issues = [];
    dress(S.dressed);
    c.requestRenderAll();
    await wait(150);
  }

  /** Percent of the sheet each finish in use covers, counted from the drawing (a foil's colours together). */
  function coverage() {
    const out = {};
    const art = A.letterhead({ lang: S.lang, w: 420, k: 1, caseId: S.caseId });
    Object.keys(S.passes).forEach((id) => { const pass = S.passes[id]; if (!pass) return; const f = pass.split('-')[0]; out[f] = out[f] || { passes: {}, pass }; out[f].passes[id] = 'x'; });
    Object.keys(out).forEach((f) => { out[f].pct = Math.round(A.coverage(art, out[f].passes, 'x')); });
    return out;
  }
  function worst() {
    const cov = coverage();
    const f = Object.keys(cov).sort((a, b) => cov[b].pct - cov[a].pct || D.finishOrder.indexOf(a) - D.finishOrder.indexOf(b))[0];
    return f ? { finish: f, pass: cov[f].pass, pct: cov[f].pct } : null;
  }

  /** Today's toast with «تراجع». */
  function toast(text) { window.POD.toast(text, undefined, { label: t('cp.undo'), run: function () {} }); }
  /** “Raised foil, gold: +EGP 1,100 for 1,000 copies.” (finish.added). */
  const addedText = (pass, price, qty) => t('finish.added', { finish: D.passName(pass, S.lang), price: D.money(price, S.lang), for: t('qty.copiesFor.many', { n: D.num(qty, S.lang) }) });

  /** What the last render drew: each finished part's tier and shorter side, and the sheet's box. */
  const report = () => { const o = {}; Object.keys(S.res || {}).forEach((id) => { if (S.res[id]) o[id] = S.res[id].tier + ' ' + Math.round(S.res[id].short * 10) / 10; }); return { fit: S.fit, issues: S.seen, sheet: S.sheet, tiers: o, wide: document.documentElement.scrollWidth - window.innerWidth }; };

  window.FAE = { S, init, layer, passes, select, strip, fit, dress, last, coverage, worst, toast, addedText, report, numbers, label, wait, t };
})();
