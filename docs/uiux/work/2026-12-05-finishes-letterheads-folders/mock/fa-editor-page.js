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
    document.head.insertAdjacentHTML('beforeend', '<style>#start-here, #stage-hint, #sample-note { display: none !important; } .fae-off { display: none !important; } .panel-scroll .gloss-meter.in-panel { box-shadow: 0 -17px 0 #fff; } /* (nothing shows through the top padding of the panel above the sticky meter: a build note) */</style>');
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
      S.mmBoxes = S.mmBoxes || {};
      S.mmBoxes[p.id] = b;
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
      // the corner picture of the whole item: the print at full strength, foils as their flat colour, clear gloss as its print
      // (ds-check-customer 7.7.6); the design area: the layer's own view
      const small = {};
      if (!main) Object.keys(S.passes).forEach((id) => { if (/foil/.test(S.passes[id] || '')) small[id] = S.passes[id]; });
      if (S.photo) photo(cx, x, y, art.mm, main && S.view === 'finishes' ? 0.5 : 1);
      const res = A.draw(cx, art, { view: main ? S.view : 'print', passes: main ? S.passes : small, paper: 'white', x, y, marks: main, hide: S.hide });
      cx.restore();
      if (!main) return;
      S.res = res;
      S.sheet = { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, w: Math.round(w * 10) / 10, h: Math.round(T.h * vt[3] * 10) / 10, mm: Math.round((w / lh.size.wMm) * 100) / 100 };
    });
    // today's own switch drawn once (the pill and the panel's switch appear with the option)
    E.setGlossLayer(true); await wait(150); E.setGlossLayer(false);
    numbers(lh.cases.main.pack);
    // (the editor writes its bars again a moment after many actions: the sample numbers follow each time)
    ['ed-prod-sub', 'buy-sum', 'price', 'qty-chip'].forEach((id) => { const e = $(id); if (e) new MutationObserver(() => numbers(S.total)).observe(e, { childList: true, characterData: true, subtree: true }); });
    await wait(200);
  }

  /** f13 only: a photo on the letterhead (a drawn street, not a real picture; the sample design itself has none). */
  const PHOTO = { x: 0, y: 96, w: 70, h: 46 };
  function photo(cx, x0, y0, mm, alpha) {
    const ar = S.lang !== 'en', px = (ar ? lh.size.wMm - 14 - PHOTO.w : 14) * mm + x0, py = PHOTO.y * mm + y0, w = PHOTO.w * mm, h = PHOTO.h * mm;
    cx.save(); cx.globalAlpha = alpha;
    const g = cx.createLinearGradient(0, py, 0, py + h); g.addColorStop(0, '#cfe3f1'); g.addColorStop(1, '#f1e7d6');
    cx.fillStyle = g; cx.fillRect(px, py, w, h);
    [[0.08, 0.38, 0.2, '#8fa3b5'], [0.3, 0.16, 0.26, '#6f8597'], [0.58, 0.3, 0.18, '#9aaec0'], [0.78, 0.46, 0.16, '#7d92a4']].forEach((b) => { cx.fillStyle = b[3]; cx.fillRect(px + b[0] * w, py + b[1] * h, b[2] * w, h - b[1] * h); });
    cx.restore();
  }
  async function addPhoto() {
    const R = E.rects().trim, mm = R.w / lh.size.wMm, ar = S.lang !== 'en';
    const cv = document.createElement('canvas'); cv.width = 700; cv.height = 460;
    const cx = cv.getContext('2d'); cx.fillStyle = '#8fa3b5'; cx.fillRect(0, 0, 700, 460);
    const o = new fabric.Image(cv, { left: R.x + (ar ? lh.size.wMm - 14 - PHOTO.w : 14) * mm, top: R.y + PHOTO.y * mm, opacity: 0, objectCaching: false });
    o.set({ scaleX: (PHOTO.w * mm) / 700, scaleY: (PHOTO.h * mm) / 460 });
    c.add(o); S.objs.photo = o; S.photo = true;
    await wait(300);
    o.set({ originX: 'left', originY: 'top', angle: 0, left: R.x + (ar ? lh.size.wMm - 14 - PHOTO.w : 14) * mm, top: R.y + PHOTO.y * mm }); o.setCoords();
    c.discardActiveObject(); c.requestRenderAll();
  }

  /** The sample pack in the top bar and the total in the buy bar (1,000 sheets is not a pack today). */
  function numbers(total, qty) {
    S.total = total;
    const price = $('price'); if (price && price.textContent !== D.money(total, S.lang)) price.textContent = D.money(total, S.lang);
    const now = D.num(qty || 1000, S.lang);
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const re = new RegExp('(^|[^0-9٠-٩٬,.])(' + [100, 250, 500].map((n) => D.num(n, S.lang)).join('|') + ')(?=\\s|$)');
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
    const k = Math.min(typeof room === 'number' ? 1 : 3, Math.max(0.5, want / h108)); // (over 100% only for the changed room rule: less kept under the sheet than above it)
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

  /**
   * The design close up (today's own zoom, as a pinch gives it): the sheet at `pxPerMm` on screen. The editor's zoom figure is
   * counted from the fit it would make now (the pill's room alone); returned as `zoom`. Then the stage is scrolled so that
   * `at(sheetBox, stageBox)` -> { x, y } (a point of the sheet, screen px) sits at `to` -> { x, y } (screen px).
   */
  async function zoom(pxPerMm, place) {
    const stage = $('stage');
    const run = (z) => {
      const opts = st.product.options, emb = st.product.embroidery;
      st.product.options = opts.filter((x) => x !== S.glossOpt); st.product.embroidery = true;
      st.zoom = z / 0.8; $('zoom-out').disabled = false; $('zoom-out').click();
      st.product.options = opts; st.product.embroidery = emb;
    };
    await wait(350);
    c.wrapperEl.style.top = '';
    run(1); await wait(300);
    const base = (E.rects().trim.w * c.viewportTransform[0]) / lh.size.wMm;
    const z = Math.min(8, pxPerMm / base);
    run(z); await wait(700);
    const box = () => { const vt = c.viewportTransform, T = E.rects().trim, cr = c.lowerCanvasEl.getBoundingClientRect(); return { x: cr.left + T.x * vt[0] + vt[4], y: cr.top + T.y * vt[3] + vt[5], w: T.w * vt[0], h: T.h * vt[3], mm: (T.w * vt[0]) / lh.size.wMm }; };
    if (place) {
      const sr = stage.getBoundingClientRect();
      const p = place(box(), { x: sr.left, y: sr.top, w: sr.width, h: sr.height });
      stage.scrollLeft += p.from.x - p.to.x; stage.scrollTop += p.from.y - p.to.y;
      await wait(120);
      // (what the stage could not scroll to is made up by the canvas's own offset, as in fit())
      const q = place(box(), { x: sr.left, y: sr.top, w: sr.width, h: sr.height });
      const dx = Math.round(q.to.x - q.from.x), dy = Math.round(q.to.y - q.from.y);
      if (dx || dy) { c.wrapperEl.style.top = dy + 'px'; c.wrapperEl.style.left = dx + 'px'; }
    }
    c.requestRenderAll();
    await wait(700); // (the corner picture is drawn 250 ms after the last render)
    S.zoom = { figure: Math.round(z * 100), base: Math.round(base * 100) / 100, mm: Math.round(box().mm * 100) / 100 };
    return S.zoom;
  }
  /** A part's box on screen now (from the art's mask), for placing a close-up. */
  function partBox(id, sheet) {
    const b = S.mmBoxes[id];
    return { x: sheet.x + b.x * sheet.mm, y: sheet.y + b.y * sheet.mm, w: b.w * sheet.mm, h: b.h * sheet.mm };
  }
  /**
   * The corner picture as the design-system check sizes it on a phone (7.7.6, proposed): the picture at most 80 px (today's
   * code draws it at 96); the button's size is finish.css's. The frame round what is on screen is scaled with the picture.
   */
  function corner() {
    const box = $('overview'), cv = $('overview-canvas'), view = $('overview-view');
    if (!box || box.hidden) return null;
    const s = Math.min(1, 80 / Math.max(cv.width, cv.height));
    cv.style.width = cv.width * s + 'px'; cv.style.height = cv.height * s + 'px';
    if (!view.dataset.fa) { ['left', 'top', 'width', 'height'].forEach((k) => { view.style[k] = parseFloat(view.style[k]) * s + 'px'; }); view.dataset.fa = '1'; }
    const r = box.getBoundingClientRect(), b = $('overview-all').getBoundingClientRect();
    return { card: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], button: [Math.round(b.width), Math.round(b.height)] };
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
    if (S.deskArgs) { desk(S.deskArgs); c.requestRenderAll(); await wait(150); return; }
    if (S.keep) { numbers(S.dressed.total); $('gloss-meter').classList.add('fae-off'); // (a sheet is open: the meter is not on the design area)
      const h = $('method-pill').querySelectorAll('.side-tab'); if (h[1]) h[1].textContent = t('finish.layer'); c.requestRenderAll(); await wait(150); return; }
    dress(S.dressed);
    if (!S.zoom) { $('overview').hidden = true; S.corner = null; } // (a fit by the changed room rule is not a zoom: no corner picture)
    if (!$('overview').hidden) { await wait(450); S.corner = corner(); }
    else { c.requestRenderAll(); await wait(150); }
  }

  /**
   * The computer (1366): what the mock writes over today's panel and dock, for the main case with one part chosen.
   * Dock (today's #props-dock): the finish cards in the tick row's place, two columns, the colours open under them.
   * Panel (today's .panel): the sample packs; the four information rows in the option's place (in use: «في تصميمك: …»); the
   * switch's words; the list with prices under the switch; the one worst meter row sticky at the top (today's node); all the
   * meter rows, the check line and the legend in today's check section. o: { part, finish, colour, used, passes, total }.
   */
  function desk(o) {
    const L = S.lang, prices = lh.finishPrices[1000], cov = coverage();
    const meterRow = (f) => { const txt = t('finish.meter', { finish: D.t(D.finishes[f].name, L), pct: D.num(cov[f].pct, L), side: t('finish.side.sheet') });
      return '<div class="gm-row"><span class="gm-text">' + P.mark(cov[f].pass) + ' ' + P.esc(txt) + '</span>' + (cov[f].pct > 0 ? '<span class="gm-tag">' + P.esc(t('gloss.meter.ok')) + '</span>' : '') + '</div>' +
        '<div class="gm-track" aria-hidden="true"><span class="gm-fill" style="width:' + cov[f].pct + '%"></span><i class="gm-tick" style="inset-inline-start:' + lh.meter.warnPct + '%"></i><i class="gm-tick" style="inset-inline-start:' + lh.meter.stopPct + '%"></i></div>'; };
    // the dock: cards, then the colours of the chosen foil, then every line that applies
    const tick = document.querySelector('#props .gl-tick');
    const inUse = D.finishOrder.filter((f) => cov[f]);
    const row = '<div class="fae-row" style="margin-bottom:12px">' + P.opts({ lang: L, partName: label(o.part), chosen: o.finish, prices, inUse }) +
      (o.colour ? '<div style="margin-top:12px">' + P.colours({ lang: L, finish: o.finish, price: prices[o.finish], chosen: o.colour, back: false }) + '</div><p class="gloss-why">' + P.esc(t('finish.logoFoil')) + '</p>' : '') + '</div>';
    if (tick) tick.outerHTML = row; else if (!document.querySelector('#props .fae-row')) $('props').insertAdjacentHTML('afterbegin', row);
    // the packs: 1,000 and more are samples
    const sizes = $('sizes');
    if (sizes && !sizes.dataset.fa) {
      sizes.dataset.fa = '1';
      const base = lh.packs[0].price;
      sizes.innerHTML = lh.packs.map((pk) => '<button class="chip ' + (pk.n === 1000 ? 'active' : '') + '" data-size="' + pk.n + '">' + D.num(pk.n, L).replace(/[٬,]/g, '') + ' ' + D.t(lh.unit, L) + (pk.price > base ? ' <span style="opacity:.7">' + P.esc(D.plus(pk.price - base, L)) + '</span>' : '') + '</button>').join('');
    }
    // the four information rows, in the option's place
    const field = document.querySelector('#prod-options .gloss-field');
    if (field) {
      field.innerHTML = '<label>' + P.esc(t('finish.words')) + '</label>' + P.rows({ lang: L, prices, used: o.used }) +
        '<p class="gloss-sub" style="margin:6px 0 0;font-weight:700;color:var(--ink)">' + P.esc(t('finish.sum', { count: D.num(o.count, L), price: D.money(o.sum, L) })) + '</p>' +
        '<p class="gloss-help">' + P.esc(t('finish.rowHelp')) + '</p><button type="button" class="btn btn-block" style="margin-top:8px;min-height:44px">' + P.esc(t('finish.go')) + '</button><p class="gloss-days" role="status">' + P.esc(t('gloss.days')) + '</p>';
    }
    // the switch's words
    const mf = $('method-field');
    { const ln = t('finish.layerName', { side: t('finish.side.sheet') }); mf.querySelector('label').textContent = ln.charAt(0).toUpperCase() + ln.slice(1); } // a label starts with a capital in English (a build note)
    const chips = mf.querySelectorAll('.chip'); if (chips[1]) chips[1].textContent = t('finish.layer');
    $('method-note').textContent = t('finish.layerNote') + ' ' + t('finish.follows'); $('method-note').hidden = false;
    // the list, under the switch
    document.querySelectorAll('.fae-list').forEach((x) => x.remove());
    const passesInUse = D.passes.filter((x) => Object.keys(S.passes).some((id) => S.passes[id] === x));
    mf.insertAdjacentHTML('afterend', '<div class="field fae-list"><label>' + P.esc(t('finish.list')) + '</label><div class="summary"><div class="line"><span>' + D.num(1000, L) + ' ' + D.t(lh.unit, L) + '</span><span>' + D.money(lh.cases.main.pack, L) + '</span></div></div>' +
      '<ul class="layers finish-list">' + passesInUse.map((x) => { const n = Object.keys(S.passes).filter((id) => S.passes[id] === x).length; return '<li' + (S.passes[o.part] === x ? ' class="active"' : '') + '>' + P.mark(x) + '<span class="l-name"><span class="lname">' + P.esc(D.passName(x, L)) + '</span><small>' + P.esc(D.partsCount(n, L)) + '</small></span><span class="fl-price">' + P.esc(D.plus(D.price('letterhead', 1000, x), L)) + '</span>' +
        '<button type="button" class="finish-bin" aria-label="' + P.esc(t('finish.removeAll') + ': ' + D.passName(x, L)) + '">' + P.BIN + '</button></li>'; }).join('') + '</ul>' +
      '<div class="summary"><div class="line total"><span>' + P.esc(t('finish.total')) + '</span><span>' + D.money(o.total, L) + '</span></div></div></div>');
    // the meter: the worst row, sticky at the panel's top (today's node)
    const w = worst(), m = $('gloss-meter');
    m.hidden = false; m.classList.remove('fae-off'); m.innerHTML = meterRow(w.finish);
    // the check section: every meter row, the line, the legend
    const sec = $('sec-check');
    sec.querySelectorAll('.fae-meters').forEach((x) => x.remove());
    sec.querySelector('h3').insertAdjacentHTML('afterend', '<div class="gloss-meter in-sheet fae-meters" role="group" style="margin:0 0 10px">' + D.finishOrder.filter((f) => cov[f]).map(meterRow).join('') + '</div>');
    $('check-list').innerHTML = '<li class="ok"><span>✓</span><span>' + P.esc(t('check.ok')) + '</span></li>';
    const leg = $('check-legend');
    leg.querySelectorAll('.lg-gloss').forEach((x) => x.parentElement.remove());
    leg.querySelectorAll('.fae-leg').forEach((x) => x.remove());
    const none = leg.querySelector('.lg-nogloss'); if (none) none.parentElement.lastChild.textContent = t('finish.legend.none');
    leg.insertAdjacentHTML('beforeend', passesInUse.map((x) => '<li class="fae-leg">' + P.mark(x) + P.esc(D.passName(x, L)) + '</li>').join(''));
    const chip = $('check-chip'); chip.className = 'check-chip ok'; chip.innerHTML = '✓ <span>' + P.esc(t('check.ok')) + '</span>';
    numbers(o.total);
    const halves = $('method-pill').querySelectorAll('.side-tab'); if (halves[1]) halves[1].textContent = t('finish.layer');
    S.deskArgs = o;
  }
  /** Scrolls the computer's panel so that an element sits under the sticky meter. */
  function panelTo(sel) { const sc = document.querySelector('.panel-scroll'), e = document.querySelector(sel); if (!sc || !e) return; sc.scrollTop += e.getBoundingClientRect().top - sc.getBoundingClientRect().top - ($('gloss-meter').offsetHeight + 28); }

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
  const report = () => { const o = {}; Object.keys(S.res || {}).forEach((id) => { if (S.res[id]) o[id] = S.res[id].tier + ' ' + Math.round(S.res[id].short * 10) / 10; }); return { fit: S.fit, zoom: S.zoom, close: S.close, corner: S.corner, issues: S.seen, sheet: S.sheet, tiers: o, wide: document.documentElement.scrollWidth - window.innerWidth }; };

  window.FAE = { S, init, layer, passes, select, strip, fit, zoom, partBox, corner, addPhoto, desk, panelTo, dress, last, coverage, worst, toast, addedText, report, numbers, label, wait, t };
})();
