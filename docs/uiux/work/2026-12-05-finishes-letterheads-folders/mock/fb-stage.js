/*
 * Lot B (prefix fb-), #340: what Lot B's frames put over TODAY'S REAL EDITOR (window.FB). Loaded into the local copy's editor
 * page by fb-editor.js, after finish.css, fb.css and the six shared finish scripts. Mock only: nothing is saved, nothing leaves
 * the page, no file of the site is changed.
 *
 * Today's own (the local copy's code, untouched): the page, its CSS and fonts, the top bar, the tools, the design area, the canvas
 *   and its guides, the product sheet (swatches, pack chips, the quantity table, drawn from the catalogue), the check sheet and
 *   its two legend lines, the docked panel, POD.ask's dialog, POD.toast's toast, the "please check" dialog, the buy bar, the
 *   elements #method-pill, #gloss-note, #method-field, #el-strip, #check-chip and their CSS.
 * The mock's (written here): the two sample designs painted on the real canvas after each render (finish-art.js, finish-draw.js),
 *   the no-finish bands, the stop outline and the "marked" outline round a part; the pill's two halves and the chip; the
 *   finishes row in the product sheet; the meter's rows; the check lines and legend entries; the list sheet; the finish row in
 *   #el-strip; the words handed to POD.ask and POD.toast; the total in the buy bar where finishes are in it.
 * Words: only FINISH_WORDS (the spec's tables) and, for the site's own keys, the page's POD.t. No sentence is typed here.
 */
(function () {
  'use strict';
  const E = window.__editor, c = E.canvas, st = E.st, POD = window.POD;
  const D = window.FINISH_DATA, W = window.FINISH_WORDS, A = window.FINISH_ART, P = window.FINISH_PARTS, FD = window.FINISH_DRAW;
  const $ = (id) => document.getElementById(id);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const esc = P.esc;
  let lang = 'ar';
  const t = (k, v) => { const s = W.t(k, lang, v); if (/^\[.*\]$/.test(s)) FB.missing.push(k); return s; };
  /** One of the site's own words (public/js/i18n*.js), as the page itself says it. */
  const site = (k, v) => POD.t(k, v);
  const n = (x) => D.num(x, lang);
  const money = (x) => D.money(x, lang);
  const sep = () => (lang === 'en' ? ', ' : '، ');
  const design = () => (st.product.id === 'folders' ? D.folder : D.letterhead);
  const unitKey = () => (st.product.id === 'folders' ? 'folders' : 'sheets');
  /** { partId: passId } from a case's { passId: [partIds] }. */
  const passesOf = (partsOf) => { const o = {}; Object.keys(partsOf || {}).forEach((p) => partsOf[p].forEach((id) => { o[id] = p; })); return o; };

  // ---------- the canvas ----------
  // S: what is painted. { design: 'letterhead' | 'folder', view, passes: { partId: passId }, paper, caseId, edge, bands, hide,
  //   stop: [part ids in the stop outline], marked: [part ids in the "marked" outline], more: [extra parts, see extraMask] }
  let S = null;
  const cache = {};
  let last = null;
  /** A part that is not in the shared designs (Journey E's border; a finish-only shape waiting for its finish), as a mask. mm. */
  function extraMask(art, m) {
    return FD.shapeMask(art.w, art.h, art.k, (cx) => {
      const k = art.mm;
      if (m.shape === 'frame') { cx.lineWidth = m.t * k; cx.strokeRect((m.x + m.t / 2) * k, (m.y + m.t / 2) * k, (m.w - m.t) * k, (m.h - m.t) * k); }
      else cx.fillRect(m.x * k, m.y * k, m.w * k, m.h * k);
    });
  }
  /** The box of what a part's mask holds, in screen px of the piece. */
  function maskBox(art, mask) {
    const d = mask.getContext('2d').getImageData(0, 0, mask.width, mask.height).data;
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let y = 0, i = 3; y < mask.height; y++) for (let x = 0; x < mask.width; x++, i += 4) if (d[i] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return x1 < 0 ? null : { x: x0 / art.k, y: y0 / art.k, w: (x1 - x0 + 1) / art.k, h: (y1 - y0 + 1) / art.k };
  }
  function paintAll(opt) {
    if (!S) return;
    const cx = (opt && opt.ctx) || c.getContext();
    const main = cx === c.getContext();
    const vt = c.viewportTransform, T = E.rects().trim;
    const w = T.w * vt[0], x = T.x * vt[0] + vt[4], y = T.y * vt[3] + vt[5];
    if (w < 8) return;
    const key = (main ? 'm' : 's') + S.design + (S.caseId || '') + (S.edge ? 'e' : '');
    let art = cache[key];
    if (!art || Math.abs(art.w - w) > 0.01) {
      art = cache[key] = A[S.design]({ lang, w, k: main ? 2 : 3, caseId: S.caseId, edge: S.edge });
      art.more = (S.more || []).map((m) => Object.assign({}, m, { mask: extraMask(art, m) }));
    }
    const r = main ? c.getRetinaScaling() : 1;
    cx.save();
    cx.setTransform(r, 0, 0, r, 0, 0);
    if (S.bands) A.bands(cx, art, { paper: S.paper, x, y });
    const res = A.draw(cx, art, { view: S.view, passes: S.passes, paper: S.paper, x, y, marks: main, hide: S.hide });
    (art.more || []).forEach((m) => {
      if (m.pass) res[m.id] = FD.paint(cx, m.mask, m.pass, { paper: S.paper, k: art.k, x, y, mark: main });
      else res[m.id] = { box: { x: x + m.x * art.mm, y: y + m.y * art.mm, w: m.w * art.mm, h: m.h * art.mm } };
    });
    const boxOf = (id) => {
      if (res[id] && res[id].box) return res[id].box;
      const p = art.parts.find((q) => q.id === id), b = p && maskBox(art, p.mask);
      return b ? { x: x + b.x, y: y + b.y, w: b.w, h: b.h } : null;
    };
    // the stop outline: today's own numbers (editor.js, "Elements with print problems get a red outline")
    cx.setLineDash([4, 3]); cx.lineWidth = 2; cx.strokeStyle = 'rgba(224, 49, 49, .95)';
    (S.stop || []).forEach((id) => { const b = boxOf(id); if (!b) return; if ((S.waiting || []).indexOf(id) >= 0) { cx.save(); cx.fillStyle = 'rgba(214,69,31,.08)'; cx.fillRect(b.x - 3, b.y - 3, b.w + 6, b.h + 6); cx.restore(); }   // a part waiting for its finish: a fill inside the outline (ds-check 8.2, no new colour)
      cx.strokeRect(b.x - 3, b.y - 3, b.w + 6, b.h + 6); });
    // a finish's parts marked from the list: the selection's own line (the editor's borderColor, 1.5 px), without handles
    cx.setLineDash([]); cx.lineWidth = 1.5; cx.strokeStyle = '#ca3d1a';
    (S.marked || []).forEach((id) => { const b = boxOf(id); if (b) cx.strokeRect(b.x - 5, b.y - 5, b.w + 10, b.h + 10); });
    cx.restore();
    if (main && c.getActiveObject()) c.drawControls(cx); // (the painter runs after the editor's own handles: put them back on top)
    if (!main) return;
    const tiers = {};
    Object.keys(res).forEach((id) => { if (res[id] && res[id].tier) tiers[id] = res[id].tier + ' ' + Math.round(res[id].short * 10) / 10; });
    last = { art, x, y, sheet: { w: Math.round(w * 10) / 10, h: Math.round(T.h * vt[3] * 10) / 10, mm: Math.round((w / art.wMm) * 100) / 100 }, tiers };
  }

  // ---------- small helpers on the page ----------
  /** Today's "sample numbers": the total in the buy bar where finishes are part of it (the pack's own price is the editor's). */
  const worn = {};
  function total(v) { worn.total = v; const p = $('price'); if (p && v != null) p.textContent = money(v); }
  function unstrip() { const s = $('el-strip'); if (s) { s.innerHTML = ''; s.hidden = true; } }

  const FB = {
    missing: [],
    /** Once per page. */
    init(l) {
      lang = l;
      document.head.insertAdjacentHTML('beforeend', '<style>#start-here, #stage-hint, #sample-note { display: none !important; }</style>');
      document.body.classList.add('gloss-page'); // (as a product with a finish layer has today: the phone's toast is full width with a 44 px action)
      c.on('after:render', paintAll);
      // handles for the shoot's scrolling (ids on today's own labels, in this page only)
      [['sizes', 'fb-sizes-label'], ['swatches', 'fb-colour-label']].forEach((x) => { const f = $(x[0]) && $(x[0]).closest('.field'), l = f && f.querySelector('label'); if (l) l.id = x[1]; });
    },
    t, site,
    /** What is painted on the canvas from now on (see S above). o.case: a case id of the design's data, for its passes. */
    async scene(o) {
      const d = o.design === 'folder' ? D.folder : D.letterhead;
      const cs = o.case ? d.cases[o.case] : null;
      S = Object.assign({ view: 'print', paper: 'white', passes: cs ? passesOf(cs.partsOf) : {}, caseId: o.case === 'biggest' ? 'biggest' : undefined }, o);
      c.requestRenderAll();
      await wait(250);
    },
    info: () => (last ? { sheet: last.sheet, tiers: last.tiers } : null),
    /** A real tap on a pack chip / a paper swatch of today's product sheet (the catalogue has the sample packs). */
    async pack(id) { const b = document.querySelector('#sizes [data-size="' + id + '"]'); if (!b) throw new Error('no pack ' + id); b.click(); await wait(500); },
    async paper(id) { const b = document.querySelector('#swatches [data-color="' + id + '"]'); if (!b) throw new Error('no paper ' + id); b.click(); await wait(500); },
    /** Today's own sheets on a phone: 'product' (the top bar's product button), 'check' (the check chip), or null (closed). */
    async sheet(mode) {
      if (st.sheet && st.sheet !== mode) { $('sheet-close').click(); await wait(400); }
      if (mode) c.wrapperEl.style.marginTop = ''; // (room()'s own shift: an open sheet fits the design by today's rule alone)
      if (mode === 'product' && st.sheet !== 'product') $('ed-prod').click();
      if (mode === 'check' && st.sheet !== 'check') $('check-chip').click();
      await wait(600);
    },
    /**
     * The room the design keeps on a phone: px free above and below the sheet (108: the pill alone; 144: with the meter at the
     * foot, today's GLOSS_METER_ROOM). One run of today's own fit() with the pill's room, a zoom under 100% for the rest, then
     * the sheet is put in the middle of the room (Lot A's finding: today's fit() cannot scroll a sheet this small into place).
     */
    async room(px) {
      const stage = $('stage');
      c.wrapperEl.style.marginTop = '';
      const emb = st.product.embroidery, pill = $('method-pill'), keep = { html: pill.innerHTML, hidden: pill.hidden };
      st.product.embroidery = { side: st.product.sides[0].id }; // (for this one fit() only; a draft save in the same moment reads its side)
      const H = stage.clientHeight;
      st.zoom = (px > 108 ? Math.min(1, (H - 24 - 2 * px) / (H - 24 - 216)) : 1) / 0.8;
      $('zoom-out').disabled = false;
      $('zoom-out').click();
      await wait(450);
      st.product.embroidery = emb;
      pill.innerHTML = keep.html; pill.hidden = keep.hidden;
      let m = 0;
      for (let i = 0; i < 4; i++) {
        const sr = stage.getBoundingClientRect(), vt = c.viewportTransform, R = E.rects().trim, cr = c.lowerCanvasEl.getBoundingClientRect();
        const by = Math.round(sr.top + sr.height / 2 - (cr.top + (R.y + R.h / 2) * vt[3] + vt[5]));
        if (Math.abs(by) <= 1) break;
        m = Math.max(0, m + by);
        c.wrapperEl.style.marginTop = m + 'px';
        await wait(60);
      }
      c.requestRenderAll();
      await wait(250);
    },
    /** The pill «طباعة | تشطيبات» (phone). o: { layer: 'print' | 'finishes', greyed: true under the minimum }, or null to hide it. */
    pill(o) {
      const pill = $('method-pill');
      if (!o) { pill.hidden = true; return; }
      const fin = o.layer === 'finishes';
      pill.innerHTML = '<button type="button" class="side-tab' + (fin ? '' : ' active') + '" aria-pressed="' + !fin + '">' + esc(t('emb.print')) + '</button>' +
        (o.greyed ? '<button type="button" class="side-tab" aria-pressed="false" aria-disabled="true">' + esc(t('finish.layer')) + ' <span class="gloss-tag">' + esc(t('finish.from', { n: n(D.min) })) + '</span></button>'
          : '<button type="button" class="side-tab' + (fin ? ' active' : '') + '" aria-pressed="' + fin + '">' + esc(t('finish.layer')) + '</button>');
      pill.hidden = false;
    },
    /** The same choice on a computer: today's chips in #method-field. */
    methodChips(o) {
      const f = $('method-field');
      const fin = o.layer === 'finishes';
      f.querySelector('label').textContent = t('finish.layerName', { side: lang === 'ar' ? D.t(design().side, lang) : POD.tr(E.sideDef().name) });
      $('method-chips').innerHTML = '<button class="chip' + (fin ? '' : ' active') + '" aria-pressed="' + !fin + '">' + esc(t('emb.print')) + '</button>' +
        (o.greyed ? '<button class="chip gloss-off" aria-disabled="true" aria-pressed="false"><span>' + esc(t('finish.layer')) + '</span><span class="gloss-tag">' + esc(t('finish.from', { n: n(D.min) })) + '</span></button>'
          : '<button class="chip' + (fin ? ' active' : '') + '" aria-pressed="' + fin + '">' + esc(t('finish.layer')) + '</button>');
      const note = $('method-note');
      note.textContent = o.note || '';
      note.hidden = !o.note;
      f.hidden = false;
      // (today's place for a product with a layer of its own: before the quantity box)
      const q = $('qty-field');
      if (q && f.nextElementSibling !== q) q.before(f);
    },
    /** The chip finish.chip at the far end of the pill's row. o: { count, price } or null. */
    chip(o) {
      document.querySelectorAll('.stage-bar .finish-chip').forEach((e) => e.remove());
      if (o) document.querySelector('.stage-bar').insertAdjacentHTML('beforeend', '<button type="button" class="finish-chip">' + esc(t('finish.chip', { count: D.finishCount(o.count, lang), price: money(o.price) })) + '</button>');
    },
    /** Today's check chip in one of its own states: 'ok' | 'idle' | 'warn' | 'bad' (count: how many to check). */
    checkChip(kind, count, make) {
      worn.chip = [kind, count, make];
      const chip = $('check-chip');
      chip.className = 'check-chip ' + kind;
      chip.innerHTML = kind === 'ok' ? '✓ <span>' + esc(t(make ? 'check.ok.make' : 'check.ok')) + '</span>' : kind === 'idle' ? '<span>' + esc(t('check.nothing')) + '</span>' : '⚠ <span>' + esc(site('check.issues', { n: POD.num(count) })) + '</span>';
    },
    /** Before each shot: the total and the check chip as the frame set them (the editor draws its own again after a tap or a selection). */
    dress() { if (worn.total != null) total(worn.total); if (worn.chip) FB.checkChip.apply(FB, worn.chip); },
    /** The one line in the pill's note slot (today's #gloss-note), or nothing. */
    note(key, vars) { const e = $('gloss-note'); e.textContent = key ? t(key, vars) : ''; e.hidden = !key; },
    total,
    /**
     * The finishes row in the product sheet / docked panel, after today's options (ux-spec 4.1, ds-check 1.2). o.state:
     *   'live'  1,000 or more, nothing used: rows with prices, the help line, the button, «بينتج مخصوص ليك.»
     *   'min'   under the minimum: the same rows with the tag, the reason, the button to the minimum
     *   o.kept: { count, price }  finishes kept from before: under the minimum one more line; at 1,000 the notice with two buttons
     *   o.used + o.sum: finishes in use (FINISH_PARTS.rows' `used`), and the line finish.sum under the rows ({ count, price })
     */
    field(o) {
      document.querySelectorAll('.fb-finish-field').forEach((e) => e.remove());
      const d = design(), u = unitKey(), min = D.min;
      const prices = d.finishPrices[o.qty || min];
      const cs = d.cases.under;
      let html = '<div class="field gloss-field fb-finish-field"><label id="fb-finish-label">' + esc(t('finish.words')) + '</label>';
      if (o.state === 'min') {
        // what she can do comes first (ux 16.2): the reason and the button to the minimum, then the rows
        html += '<p class="gloss-why" role="status">' + esc(t('finish.minWhy.' + u, { n: n(min) })) + (o.kept ? ' ' + esc(t('finish.kept', { count: D.finishCount(o.kept.count, lang) })) : '') + '</p>' +
          '<button type="button" class="btn btn-block fb-wide">' + esc(t('finish.minGo.' + u, { n: n(cs.goTo), price: money(cs.goPrice) })) + '</button>' + P.rows({ lang, prices, min });
      } else {
        if (o.kept) html += '<div class="notice fb-kept" role="status"><p>' + esc(t('finish.kept', { count: D.finishCount(o.kept.count, lang) })) + '</p>' +
          '<button type="button" class="btn btn-primary">' + esc(t('finish.kept.back', { price: money(o.kept.price) })) + '</button><button type="button" class="btn">' + esc(t('finish.kept.drop')) + '</button></div>';
        html += '<button type="button" class="btn fb-wide">' + esc(t('finish.go')) + '</button>' + P.rows({ lang, prices, used: o.used }) +
          (o.used ? P.sum({ lang, count: o.sum.count, price: o.sum.price }) : '') +
          '<p class="gloss-help">' + esc(t('finish.rowHelp')) + '</p>' +
          '<p class="gloss-days" role="status">' + esc(t('gloss.days')) + '</p>';
      }
      $('prod-options').insertAdjacentHTML('beforeend', html + '</div>');
    },
    /** The greyed black swatch under the minimum: today's .swatch.gloss-off, the tag in its name (ux-spec 4.6). */
    blackOff() {
      const b = document.querySelector('#swatches [data-color="black"]');
      if (!b) return;
      b.classList.add('gloss-off');
      b.setAttribute('aria-disabled', 'true');
      const label = D.t(D.papers.black.name, lang) + sep() + t('finish.from', { n: n(D.min) });
      b.setAttribute('aria-label', label);
      b.title = label;
    },
    /** Scrolls the sheet (or the docked panel) so an element is at its top, less `gap` px. */
    async scrollTo(sel, gap) {
      const sc = document.querySelector('.panel-scroll'), e = document.querySelector(sel);
      if (!e) throw new Error('nothing to scroll to: ' + sel);
      sc.scrollTop += e.getBoundingClientRect().top - sc.getBoundingClientRect().top - (gap || 0);
      await wait(200);
    },
    async scrollEnd(sel, gap) {
      const sc = document.querySelector('.panel-scroll'), e = document.querySelector(sel);
      sc.scrollTop += e.getBoundingClientRect().bottom - sc.getBoundingClientRect().bottom + (gap || 0);
      await wait(200);
    },
    /** Counted from the drawing, never typed: what each finish in use covers (percent of the sheet, or of the worse folder panel). */
    coverage() {
      if (!last) return [];
      const art = last.art, used = {};
      Object.keys(S.passes).forEach((id) => { const f = S.passes[id].split('-')[0]; (used[f] = used[f] || []).push(S.passes[id]); });
      return D.finishOrder.filter((f) => used[f]).map((f) => {
        const passes = Array.from(new Set(used[f])).sort((a, b) => D.passes.indexOf(a) - D.passes.indexOf(b));
        const of = (panel) => passes.reduce((s, p) => s + A.coverage(art, S.passes, p, panel), 0);
        let pct, side = D.t(design().side, lang);
        if (art.panels) { const fr = of('front'), bk = of('back'); pct = Math.max(fr, bk); side = D.t(design().panels[fr >= bk ? 'front' : 'back'], lang); } else pct = of();
        const m = D.letterhead.meter;
        if (!art.panels && D.letterhead.meter.band[f] != null) pct = D.letterhead.meter.band[f]; // one figure for the letterhead's band (finish-data.js), whatever its place in the frame
        return { finish: f, pass: passes[0], pct, side, level: pct <= 0 ? 'none' : pct > m.stopPct ? 'stop' : pct > m.warnPct ? 'warn' : 'ok' };
      });
    },
    /**
     * The meter: today's .gloss-meter card and its own classes, one row per finish in use, each starting with the finish's mark
     * (ds-check 1.8). where: 'sheet' (all rows, in the check sheet) | 'stage' (the worst row, at the foot of the design area) |
     * 'panel' (the worst row, sticky at the top of the docked panel) | null (none).
     */
    meter(where) {
      document.querySelectorAll('#fb-meter').forEach((e) => e.remove());
      $('sec-check').classList.remove('gloss-order');
      if (!where) return [];
      const all = FB.coverage();
      const rank = { stop: 3, warn: 2, ok: 1, none: 0 };
      const rows = where === 'sheet' ? all : all.slice().sort((a, b) => rank[b.level] - rank[a.level] || b.pct - a.pct).slice(0, 1);
      const m = D.letterhead.meter;
      const worst = rows.reduce((w, r) => (rank[r.level] > rank[w] ? r.level : w), 'none');
      const html = rows.map((r) => P.meterRow({ lang, finish: r.finish, pass: r.pass, pct: r.pct, side: r.side, warnPct: m.warnPct, stopPct: m.stopPct, level: r.level })).join('');   // the shared row (ds-check 8.2 row 1)
      const el = document.createElement('div');
      el.id = 'fb-meter';
      el.className = 'gloss-meter ' + (worst === 'none' || worst === 'ok' ? '' : worst + ' ') + (where === 'sheet' ? 'in-sheet' : where === 'panel' ? 'in-panel' : 'on-stage');
      el.setAttribute('role', 'group');
      el.innerHTML = html;
      if (where === 'sheet') { $('sec-check').querySelector('h3').after(el); $('sec-check').classList.add('gloss-order'); }
      else if (where === 'panel') $('sec-product').prepend(el);
      else document.querySelector('.stage-wrap').appendChild(el);
      return all.map((r) => r.finish + ' ' + r.pct + '% ' + r.level);
    },
    /**
     * The check list and its legend, in today's own elements (ux-spec 4.5, ds-check 1.8). lines: [{ level: 'error' | 'warn',
     * marks: [pass ids], key, vars }]: each finish line starts with its finish's mark. The legend keeps today's lines and adds
     * the no-finish band (and the fold band on a folder), then one entry per pass in use: mark + name.
     */
    checks(lines, o) {
      o = o || {};
      $('check-list').innerHTML = lines.map((l, k) => '<li class="' + l.level + '" data-issue="' + k + '"><span>' + (l.level === 'error' ? '⛔' : '⚠') + '</span><span>' + (l.marks || []).map((p) => P.mark(p)).join('') + esc(t(l.key, l.vars)) + '</span></li>').join('');
      const leg = $('check-legend');
      leg.querySelectorAll('.fb-leg').forEach((e) => e.remove());
      const inUse = Array.from(new Set(Object.keys(S.passes).map((id) => S.passes[id]).concat(((S && S.more) || []).filter((m) => m.pass).map((m) => m.pass)))).sort((a, b) => D.passes.indexOf(a) - D.passes.indexOf(b));
      leg.insertAdjacentHTML('beforeend', '<li class="fb-leg"><i class="lg lg-nogloss"></i>' + esc(t('finish.legend.none')) + '</li>' +
        (o.fold ? '<li class="fb-leg"><i class="lg lg-fold"></i>' + esc(t('gloss.zone.fold')) + '</li>' : '') +
        inUse.map((p) => '<li class="fb-leg">' + P.mark(p) + esc(D.passName(p, lang)) + '</li>').join(''));
      return inUse;
    },
    /**
     * The list «التشطيبات في تصميمك» as a bottom sheet (today's .flyout; ux-spec 4.4, ds-check 1.5). o: { case, tapped: pass id }.
     * The rows' markup is the parts sheet's (fa-00-parts.html, part 7).
     */
    list(o) {
      document.querySelectorAll('#fb-flyout-finishes').forEach((e) => e.remove());
      if (!o) return;
      const d = design(), cs = d.cases[o.case];
      const rows = cs.passes.map((x) => '<li' + (x === o.tapped ? ' class="active"' : '') + '>' + P.mark(x) + '<span class="l-name"><span class="lname">' + esc(D.passName(x, lang)) + '</span><small>' + esc(D.partsCount(cs.partsOf[x].length, lang)) + '</small></span>' +
        '<span class="fl-price">' + esc(D.plus(D.price(d.id === 'folders' ? 'folder' : 'letterhead', cs.qty, x), lang)) + '</span>' +
        '<button type="button" class="finish-bin" aria-label="' + esc(t('finish.removeAll') + ': ' + D.passName(x, lang)) + '">' + P.BIN + '</button></li>').join('');
      document.querySelector('.stage-wrap').insertAdjacentHTML('beforeend',
        '<div class="flyout fb-list" id="fb-flyout-finishes" role="dialog" aria-labelledby="fb-list-h"><div class="fly-head"><h4 id="fb-list-h">' + esc(t('finish.list')) + '</h4><button type="button" class="fly-close" aria-label="' + esc(site('bar.close')) + '">✕</button></div>' +
        '<div class="fb-list-scroll"><div class="summary"><div class="line"><span>' + esc(n(cs.qty) + ' ' + D.t(d.unit, lang)) + '</span><span>' + esc(money(cs.pack)) + '</span></div></div>' +
        '<ul class="layers finish-list">' + rows + '</ul></div>' +
        '<div class="summary fb-list-total"><div class="line total"><span>' + esc(t('finish.total')) + '</span><span>' + esc(money(cs.total)) + '</span></div></div></div>');
    },
    /**
     * The finish row in #el-strip (phone), from the shared parts. o: { part, cards: FINISH_PARTS.opts' options } or
     * { part, colours: FINISH_PARTS.colours' options }, and under it o.why (html of the one line), or null to close it.
     */
    strip(o) {
      const s = $('el-strip');
      if (!o) return unstrip();
      s.innerHTML = '<div class="fb-finish-strip">' + (o.cards ? P.opts(Object.assign({ lang, partName: o.part }, o.cards)) : P.colours(Object.assign({ lang }, o.colours))) + (o.why || '') + '</div>';
      s.hidden = false;
    },
    /** A greyed card's tag for the paper (the shared part's own words). */
    paperTag: (paperId) => P.paperTag(paperId, lang),
    /**
     * Selects a part as a tap would: one real, unseen object at the part's place (Lot A's way), so the selection's outline, its
     * handles and the element bar are the editor's own. id: a part of the design or of S.more; null: nothing selected.
     */
    async select(id) {
      c.getObjects().filter((o) => o.fbPart).forEach((o) => c.remove(o));
      c.discardActiveObject(); c.fire('selection:cleared', {});
      if (id && last) {
        const art = last.art, m = (art.more || []).find((q) => q.id === id), p = art.parts.find((q) => q.id === id);
        const b = m ? { x: m.x * art.mm, y: m.y * art.mm, w: m.w * art.mm, h: m.h * art.mm } : maskBox(art, p.mask);
        const vt = c.viewportTransform, T = E.rects().trim, k = 1 / vt[0], pad = 1.5;
        const o = new fabric.Rect({ left: T.x + (b.x - pad) * k, top: T.y + (b.y - pad) * k, width: (b.w + 2 * pad) * k, height: Math.max((b.h + 2 * pad) * k, 0.5), fill: '#bfc4ca', opacity: 0, objectCaching: false, originX: 'left', originY: 'top' });
        o.fbPart = id;
        c.add(o); c.setActiveObject(o); c.fire('selection:created', { selected: [o], target: o });
      }
      c.requestRenderAll();
      await wait(450);
    },
    /** Today's floating copy / delete bar under a selected part: left out of a shot (false) where it would cover what the shot is about. */
    floatBar(on) { document.querySelectorAll('#fb-nofloat').forEach((e) => e.remove()); if (!on) document.head.insertAdjacentHTML('beforeend', '<style id="fb-nofloat">#float-bar { display: none !important; }</style>'); },
    /** The site's own dialog (POD.ask) with the spec's words. Not awaited: the picture is the open dialog. */
    ask(o) { POD.ask({ title: o.title ? t(o.title[0], o.title[1]) : '', text: o.text.map((x) => t(x[0], x[1])).join(' '), yes: t(o.yes[0], o.yes[1]), no: t(o.no[0], o.no[1]) }); },
    /** The site's own toast (POD.toast). kind: '' | 'error'. undo: true for «تراجع». above: 'sheet' = just above the open product sheet (as built for #306). */
    toast(key, vars, kind, undo, above, own) {
      document.querySelectorAll('#toast-root .toast').forEach((e) => e.remove());
      document.body.classList.add('gloss-page'); // (today's code takes the class off a product with no #306 layer each time it draws the sheet)
      POD.toast(own ? site(key, vars) : t(key, vars), kind || '', undo ? { label: t('cp.undo'), run() {} } : undefined);
      const root = $('toast-root'), panel = document.querySelector('.panel');
      root.style.bottom = above === 'sheet' && panel ? Math.round(window.innerHeight - panel.getBoundingClientRect().top + 8) + 'px' : '';
    },
    /** Today's "please check" dialog (#check-ask) with warnings only: the finish lines, as text (as built). */
    checkAsk(lines) {
      $('check-ask-title').textContent = site('checkAsk.title');
      $('check-ask-add').textContent = site('checkAsk.add');
      $('check-ask-list').innerHTML = lines.map((l) => '<li>' + esc(t(l.key, l.vars)) + '</li>').join('');
      $('check-ask').hidden = false;
    },
    /** Words the frames need more than once. */
    words: {
      n, money, sep,
      part: (id) => { const p = design().parts.find((q) => q.id === id); return P.quote(D.t(p.label, lang), lang); },
      /** A part's name as today's layers list writes a long text (editor.js layerName: 27 characters, then "…"). */
      raw: (id) => { const p = design().parts.find((q) => q.id === id), all = Array.from(D.t(p.label, lang)); if (all.length <= 28) return all.join('');
      let cut = all.slice(0, 27).join('');
      const lri = cut.lastIndexOf('\u2066'); // cut inside a left-to-right isolate (the phone number): drop the isolate, so the Arabic sentence stays in order
      if (lri > cut.lastIndexOf('\u2069')) cut = cut.slice(0, lri);
      return cut.trim().replace(/[،,\s]+$/, '') + '…'; },
      name: (id) => P.quote(FB.words.raw(id), lang),
      quote: (s) => P.quote(s, lang),
      paper: (id) => D.t(D.papers[id].name, lang),
      pass: (id) => D.passName(id, lang),
      finish: (id) => D.t(D.finishes[id].name, lang),
      copies: (x) => t(x === 1 ? 'qty.copies.one' : x === 2 ? 'qty.copies.two' : x <= 10 ? 'qty.copies.few' : 'qty.copies.many', { n: n(x) }),
      side: () => D.t(design().side, lang),
      pt: (x) => site(x === 1 ? 'gloss.pt.one' : x === 2 ? 'gloss.pt.two' : x <= 10 ? 'gloss.pt.few' : 'gloss.pt.many', { n: POD.num(x) })
    },
    /** The gap in mm between two parts as drawn (the nearest edges of their boxes), counted from the drawing. */
    gapMm(a, b) {
      const art = A[S && S.design === 'folder' ? 'folder' : 'letterhead']({ lang, w: (S && S.design === 'folder' ? 440 : 210) * 3, k: 1 });
      const box = (id) => maskBox(art, art.parts.find((q) => q.id === id).mask);
      const A1 = box(a), B1 = box(b);
      const dy = Math.max(0, Math.max(A1.y, B1.y) - Math.min(A1.y + A1.h, B1.y + B1.h)), dx = Math.max(0, Math.max(A1.x, B1.x) - Math.min(A1.x + A1.w, B1.x + B1.w));
      return Math.round((Math.hypot(dx, dy) / art.mm) * 10) / 10;
    },
    /**
     * The checks every shot goes through, on the page as it stands: nothing wider than the screen; no finish name, price or tag
     * cut; the new controls at least 44 px; no text of the mock's parts under 12 px; the page's direction; no missing word.
     */
    measure() {
      const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
      const cut = [];
      document.querySelectorAll('.fo-name, .fo-state, .fs-name, .fr-price, .fr-name, .fl-price, .finish-chip, .fh-title, .gloss-tag, .gm-tag, .fb-finish-field .btn, .fb-kept .btn, .pod-ask-btns .btn, .method-pill .side-tab').forEach((e) => { if (seen(e) && e.scrollWidth > e.clientWidth + 1) cut.push(e.className + ': ' + e.textContent.trim().slice(0, 40)); });
      const small = [];
      document.querySelectorAll('.finish-opt, .foil-sw, .finish-back, .finish-bin, .finish-chip, .method-pill .side-tab, .fb-finish-field .btn, .pod-ask-btns .btn, .toast-action, #fb-flyout-finishes .fly-close, #fb-flyout-finishes .finish-list li, .fb-link').forEach((e) => { if (!seen(e)) return; const r = e.getBoundingClientRect(); if (r.height < 43.5 || r.width < 43.5) small.push((e.className || e.tagName) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); });
      const tiny = [];
      document.querySelectorAll('.fb-finish-field *, #fb-meter *, #check-list *, #check-legend *, #fb-flyout-finishes *, .fb-finish-strip *, dialog.pod-ask *, #toast-root *, .method-pill *, .finish-chip, #gloss-note, #check-ask-list li, #method-field *').forEach((e) => {
        if (!seen(e) || !Array.from(e.childNodes).some((x) => x.nodeType === 3 && x.textContent.trim())) return;
        const f = parseFloat(getComputedStyle(e).fontSize); if (f < 12) tiny.push((e.className || e.tagName) + ' ' + f + 'px: ' + e.textContent.trim().slice(0, 30));
      });
      // in view: every mock part that shows must be inside the screen sideways
      const out = [];
      document.querySelectorAll('.fb-finish-field, #fb-meter, #fb-flyout-finishes, .fb-finish-strip, dialog.pod-ask, #toast-root .toast, .finish-chip, .method-pill').forEach((e) => { if (!seen(e)) return; const r = e.getBoundingClientRect(); if (r.left < -0.5 || r.right > window.innerWidth + 0.5) out.push((e.id || e.className) + ' ' + Math.round(r.left) + '..' + Math.round(r.right)); });
      // contrast: the mock's own text against the first solid background behind it (4.5 : 1; 3 : 1 from 18.66 px bold or 24 px)
      const rgb = (v) => { const m = /rgba?\(([^)]+)\)/.exec(v); if (!m) return null; const a = m[1].split(/[ ,/]+/).map(Number); return { r: a[0], g: a[1], b: a[2], a: a.length > 3 ? a[3] : 1 }; };
      const lum = (c) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
      const over = (top, under) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 });
      const bgOf = (e) => { const stack = []; for (let x = e; x; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.backgroundImage !== 'none') return null; const c = rgb(cs.backgroundColor); if (c && c.a > 0) { stack.push(c); if (c.a >= 1) break; } } let base = { r: 255, g: 255, b: 255, a: 1 }; for (let i = stack.length - 1; i >= 0; i--) base = over(stack[i], base); return base; };
      const faint = [];
      document.querySelectorAll('.fb-finish-field *, #fb-meter *, #check-list *, #check-legend *, #fb-flyout-finishes *, .fb-finish-strip *, dialog.pod-ask *, #toast-root *, .method-pill *, .finish-chip, #gloss-note, #check-ask-list li, #method-field *').forEach((e) => {
        if (!seen(e) || !Array.from(e.childNodes).some((x) => x.nodeType === 3 && x.textContent.trim())) return;
        const cs = getComputedStyle(e), fg0 = rgb(cs.color), bg = bgOf(e);
        if (!fg0 || !bg) return;
        const fg = over(fg0, bg), a = lum(fg), b = lum(bg), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        const big = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && parseInt(cs.fontWeight, 10) >= 700);
        if (ratio < (big ? 3 : 4.5)) faint.push((e.className || e.tagName) + ' ' + ratio.toFixed(2) + ': ' + e.textContent.trim().slice(0, 24));
      });
      return { faint, wide: document.documentElement.scrollWidth - window.innerWidth, cut, small, tiny, out, dir: document.documentElement.dir, lang: document.documentElement.lang, missing: FB.missing.slice() };
    }
  };
  window.FB = FB;
})();
