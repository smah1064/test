/*
 * Lot C (prefix fc-), #340: the BLACK FOLDER in the editor, frames f31 to f41. What the frames share (window.FC), put into the
 * local copy's editor page by fc-shoot.js after finish.css, fc.css and the finish scripts. Mock only: nothing is saved, nothing
 * leaves the page, the site's own files are not touched.
 *
 * What is TODAY'S (the local copy's own, untouched): the page, its CSS and fonts, the top bar, the tools, the element bar, the
 *   design area and its canvas, the card and its guide lines (the editor draws the black card itself once «كارت أسود» is a paper
 *   of the product), the selection outline and the bar under it, the product sheet (papers, packs), the layers list, the check
 *   list, the "more" list, the dialog (POD.ask), the toast (POD.toast), the buy bar, the docked panel on a computer.
 * What is the MOCK'S (written here over it):
 *   - the product, in this page's memory only: a fourth paper «كارت أسود» and the packs of 1,000 and 2,000 (sample prices);
 *   - the design and its finishes, painted on the real canvas (finish-art.js / finish-draw.js) over real, unseen objects, one per
 *     part, so the selection, the element bar and the lists are the editor's own;
 *   - the no-finish bands and their labels (finish-art.js; the labels in today's look, editor.js glossLabel);
 *   - the pill's two words, the line in the pill's slot, the chip, the finish row in #el-strip, the meter's row, the list,
 *     the greyed tools, the move dialog (dialog.move-ask), and the sample numbers.
 */
(function () {
  'use strict';
  const E = window.__editor, c = E.canvas, st = E.st, POD = window.POD;
  const D = window.FINISH_DATA, W = window.FINISH_WORDS, A = window.FINISH_ART, P = window.FINISH_PARTS;
  const fo = D.folder;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const $ = (id) => document.getElementById(id);
  const esc = P.esc;
  const S = { lang: 'ar', paper: 'white', view: 'print', passes: {}, hide: [], bands: false, labels: {}, objs: {}, boxes: {}, art: null, small: null, res: null, sheet: null, paintOff: false, fit: null };
  const t = (k, v) => W.t(k, S.lang, v);
  const site = (k, v) => POD.t(k, v); // a word of today's site that the spec's table does not carry
  const num = (n) => D.num(n, S.lang), money = (n) => D.money(n, S.lang), plus = (n) => D.plus(n, S.lang);
  const partOf = (id) => fo.parts.find((p) => p.id === id);
  const label = (id) => D.t(id === 'name' ? fo.companyShort : partOf(id).label, S.lang);
  const paperName = (id) => (id === 'black' ? t('paper.blackcard') : POD.tr(st.product.colors.find((x) => x.id === id).name));
  const packLabel = (n) => num(n) + ' ' + D.t(fo.unit, S.lang);
  const MOBILE = () => window.innerWidth <= 820;

  /** The alpha box of a mask, in mm of the piece. */
  function boxOf(art, mask) {
    const d = mask.getContext('2d').getImageData(0, 0, mask.width, mask.height).data;
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let y = 0; y < mask.height; y++) for (let x = 0; x < mask.width; x++) if (d[(y * mask.width + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const k = art.k * art.mm;
    return { x: x0 / k, y: y0 / k, w: (x1 - x0 + 1) / k, h: (y1 - y0 + 1) / k };
  }

  /** The art drawn now: on a white paper with finishes kept (journey D), the band is one solid colour (its gradient went at the move). */
  function artNow(art) {
    if (!S.solid) return art;
    return Object.assign({}, art, { parts: art.parts.map((p) => (S.solid.indexOf(p.id) >= 0 ? Object.assign({}, p, { deco: null }) : p)) });
  }

  /** Today's band label (editor.js glossLabel): a white pill, 12 px bold, 20 px high; rot: turned to read along a fold. */
  function bandLabel(ctx, text, x, y, rot) {
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(-Math.PI / 2);
    ctx.font = '700 12px Cairo, system-ui, sans-serif';
    ctx.direction = S.lang === 'ar' ? 'rtl' : 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width + 20, h = 20;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); else ctx.rect(-w / 2, -h / 2, w, h);
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#e3e6ec';
    ctx.stroke();
    ctx.fillStyle = '#171a21';
    ctx.fillText(text, 0, 1);
    ctx.restore();
  }

  /** Once per page: the product's black card and big packs, the real unseen objects, the painter. */
  async function init(o) {
    S.lang = o.lang;
    // ds row 6 of the final review: the editor draws the label of the print area (its words are today's) in the colour for a dark product,
    // but on the black card it sits on the light stage: here (this page only) it is drawn in the dark grey, and slid inside the canvas
    // when it would be cut by the canvas's edge. Words and size are today's.
    if (!CanvasRenderingContext2D.prototype.__fcLabel) {
      const orig = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.__fcLabel = true;
      CanvasRenderingContext2D.prototype.fillText = function (txt, x, y, mw) {
        if (typeof txt === 'string' && /[٤4]{2}\s*[×x]\s*[٣3][١1]/.test(txt)) {
          this.fillStyle = '#4a4f58';
          const m = this.getTransform(), w = this.measureText(txt).width, left = -m.e / m.a + 3, right = (this.canvas.width - m.e) / m.a - 3;
          if (w > right - left) { const f = /(\d+(?:\.\d+)?)px/.exec(this.font); if (f) this.font = this.font.replace(f[0], (f[1] * (right - left) / w).toFixed(2) + 'px'); } // wider than the canvas itself: a little smaller, whole
          const w2 = this.measureText(txt).width, rtl = this.textAlign === 'right', x0 = rtl ? x - w2 : x;
          if (x0 < left) { this.textAlign = 'left'; x = left; } else if (x0 + w2 > right) { this.textAlign = 'right'; x = right; }
        }
        return orig.call(this, txt, x, y, mw);
      };
    }
    document.body.classList.add('fc-page', 'gloss-page'); // (gloss-page: today's phone toast rules for a product with a finishes layer)
    // the product, in this page's memory only (never saved, never sent)
    const p = st.product;
    p.colors.push({ id: 'black', name: { en: D.papers.black.name[0], ar: D.papers.black.name[1] }, hex: D.papers.black.hex });
    const tpl = p.sizes[p.sizes.length - 1];
    fo.packs.filter((x) => x.sample).forEach((x) => p.sizes.push(Object.assign({}, tpl, { id: String(x.n), copies: x.n, surcharge: x.price - p.basePrice, label: { en: D.num(x.n, 'en') + ' ' + fo.unit[0], ar: D.num(x.n, 'ar') + ' ' + fo.unit[1] } })));
    // (the editor draws its lists again when a paper is tapped: one tap away and back, as a customer could do)
    const other = p.colors.find((x) => x.id !== st.colorId && x.id !== 'black').id, first = st.colorId;
    await tapPaper(other);
    await tapPaper(first);
    // one real, unseen object per part, at the part's own place
    const R = E.rects().trim, mm = R.w / fo.size.wMm;
    const probe = A.folder({ lang: S.lang, w: 440, k: 1 });
    const pad = 1.2;
    for (const part of probe.parts) {
      const b = boxOf(probe, part.mask);
      const at = { left: R.x + (b.x - pad) * mm, top: R.y + (b.y - pad) * mm, opacity: 0, objectCaching: false };
      const w = (b.w + 2 * pad) * mm, h = (b.h + 2 * pad) * mm;
      const def = partOf(part.id);
      let obj;
      if (part.kind === 'text') {
        obj = new fabric.IText(D.t(def.label, S.lang), Object.assign({ fontFamily: 'Cairo', fontSize: def.pt * 0.3528 * mm, fontWeight: part.id === 'name' ? 700 : 400, fill: part.colour }, at));
      } else if (part.kind === 'logo' || part.kind === 'photo') {
        const cv = document.createElement('canvas'); cv.width = cv.height = 64;
        obj = new fabric.Image(cv, Object.assign({}, at));
        obj.name = D.t(def.label, S.lang);
      } else {
        obj = new fabric.Rect(Object.assign({ width: w, height: h, fill: part.colour || '#bfc4ca' }, at));
      }
      obj.fcPart = part.id;
      c.add(obj);
      S.objs[part.id] = obj;
      S.boxes[part.id] = { left: at.left, top: at.top, w, h };
    }
    await wait(350);
    place();
    c.discardActiveObject();
    // the bands and the design, painted with the objects (under the editor's guide lines and the selection outline)
    const base = c._renderObjects;
    c._renderObjects = function (ctx, objects) {
      base.call(this, ctx, objects);
      if (S.paintOff) return;
      const main = ctx === c.getContext();
      const vt = this.viewportTransform, T = E.rects().trim;
      const w = T.w * vt[0], x = T.x * vt[0] + vt[4], y = T.y * vt[3] + vt[5];
      if (w < 8) return;
      let art = main ? S.art : S.small;
      if (!art || Math.abs(art.w - w) > 0.01) { art = A.folder({ lang: S.lang, w, k: main ? 2 : 3 }); if (main) S.art = art; else S.small = art; }
      const r = main ? c.getRetinaScaling() : 1;
      ctx.save();
      ctx.setTransform(r, 0, 0, r, 0, 0);
      if (S.bands) A.bands(ctx, art, { paper: S.paper, x, y });
      const res = A.draw(ctx, artNow(art), { view: S.view, passes: S.passes, paper: S.paper, x, y, marks: main, hide: S.hide });
      ctx.restore();
      if (!main) return;
      S.res = res;
      S.sheet = { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, w: Math.round(w * 10) / 10, h: Math.round(T.h * vt[3] * 10) / 10, mm: Math.round((w / fo.size.wMm) * 100) / 100 };
    };
    // the labels of the bands, above everything (as today's)
    c.on('after:render', (opt) => {
      const ctx = (opt && opt.ctx) || c.getContext();
      if (S.paintOff || ctx !== c.getContext() || !S.bands || !S.art || !S.sheet) return;
      const r = c.getRetinaScaling(), a = S.art, s = S.sheet;
      ctx.save();
      ctx.setTransform(r, 0, 0, r, 0, 0);
      if (S.labels.fold) bandLabel(ctx, t('gloss.zone.fold'), s.x + (a.spine.x + a.spine.w / 2) * a.mm, s.y + s.h / 2, true);
      if (S.labels.edge) bandLabel(ctx, t('gloss.zone.edge'), s.x + s.w / 2, s.y + (a.edgeMm * a.mm) / 2, false);
      ctx.restore();
    });
    await wait(200);
  }

  /** Each unseen object back on its part's box (the editor's own handlers may have re-measured a new object). */
  function place() {
    Object.keys(S.objs).forEach((id) => { const o = S.objs[id], b = S.boxes[id]; o.set({ originX: 'left', originY: 'top', angle: 0, left: b.left, top: b.top, scaleX: b.w / o.width, scaleY: b.h / o.height }); o.setCoords(); });
  }

  /** A tap on a paper swatch / a pack chip: the editor's own handlers do the rest (the card's colour, the lists, the price). */
  async function tapPaper(id) { const b = document.querySelector('#swatches [data-color="' + id + '"]'); if (!b) throw new Error('no paper ' + id); b.classList.remove('gloss-off'); b.click(); await wait(700); }
  async function tapPack(n) { const b = document.querySelector('#sizes [data-size="' + n + '"]'); if (!b) throw new Error('no pack ' + n); b.click(); await wait(500); }

  /**
   * The state of the design. o: { paper: 'matte' | 'black', qty, view: 'print' | 'finishes', passes, hide: [part ids],
   * bands: true, labels: { edge, fold }, solid: [part ids whose gradient became one colour] }.
   */
  async function scene(o) {
    if (o.qty && String(o.qty) !== st.sizeId) await tapPack(o.qty);
    if (o.paper && o.paper !== st.colorId) await tapPaper(o.paper);
    S.paper = st.colorId === 'black' ? 'black' : 'white';
    S.view = o.view || 'print';
    S.passes = Object.assign({}, o.passes || {});
    S.hide = o.hide || [];
    S.bands = Boolean(o.bands);
    S.labels = o.labels || {};
    S.solid = o.solid || null;
    Object.keys(S.objs).forEach((id) => { const hid = S.hide.indexOf(id) >= 0; S.objs[id].set({ visible: !hid, selectable: !hid, evented: !hid }); });
    place();
    c.discardActiveObject();
    c.requestRenderAll();
    await wait(300);
  }

  /** Selects a part's real object as a tap would (or nothing), and lets the editor draw its own element bar. */
  async function select(id) {
    if (!id) { c.discardActiveObject(); c.fire('selection:cleared', {}); c.requestRenderAll(); await wait(350); return; }
    const o = S.objs[id];
    c.setActiveObject(o);
    c.fire('selection:created', { selected: [o], target: o });
    c.requestRenderAll();
    await wait(450);
  }

  /** The finish row in #el-strip (phone). html: FINISH_PARTS markup and the lines round it. */
  function strip(html) {
    const s = $('el-strip');
    s.innerHTML = html;
    s.hidden = !html;
    document.querySelectorAll('#el-bar .el-btn.active, #el-bar [data-el].active').forEach((b) => b.classList.remove('active'));
  }
  /** On the black card the colour button and the text styles are not shown (spec 4.6). */
  function noInkBar() { document.querySelectorAll('#el-bar [data-el="colour"], #el-bar [data-el="fx"]').forEach((b) => { b.hidden = true; b.classList.add('fc-off'); }); }

  /**
   * The room the design keeps: one run of today's own fit() with the pill's room (108 px above and below, what a product with
   * a pill gets today), then the piece in the middle of the room left. room: px kept free above and below, 108 if left out.
   */
  async function fit(room) {
    room = room || 108;
    const stage = $('stage');
    const run = (zoom) => {
      const emb = st.product.embroidery;
      st.product.embroidery = true; // (one fit() with the pill's room)
      st.zoom = zoom / 0.8;
      $('zoom-out').disabled = false;
      $('zoom-out').click();
      st.product.embroidery = emb;
    };
    await wait(350);
    c.wrapperEl.style.top = '';
    run(1);
    await wait(300);
    const h108 = E.rects().trim.h * c.viewportTransform[3];
    const Hs = stage.clientHeight;
    const want = Math.max(40, Hs - 24 - 2 * room);
    const k = Math.min(1, Math.max(0.5, want / h108));
    if (Math.abs(k - 1) > 0.005) { run(k); await wait(300); }
    const sr = stage.getBoundingClientRect();
    const mid = () => { const vt = c.viewportTransform, T = E.rects().trim, cr = c.lowerCanvasEl.getBoundingClientRect(); return cr.top + (T.y + T.h / 2) * vt[3] + vt[5]; };
    const goal = sr.top + Hs / 2;
    stage.scrollTop += mid() - goal;
    await wait(60);
    const left = Math.round(goal - mid());
    if (Math.abs(left) > 0) c.wrapperEl.style.top = left + 'px';
    place();
    c.requestRenderAll();
    await wait(350);
    S.fit = { k: Math.round(k * 1000) / 1000, Hs, room, shift: left };
    return S.fit;
  }

  // ---------- the words and parts the mock writes over today's ----------
  /** The pill «طباعة | تشطيبات» (phone). o: { layer: 'print' | 'finishes', greyed: true under the minimum }, or null: no pill (black). */
  function pill(o) {
    const el = $('method-pill');
    if (!o) { el.hidden = true; el.innerHTML = ''; return; }
    const fin = o.layer === 'finishes';
    el.innerHTML = '<button type="button" class="side-tab' + (fin ? '' : ' active') + '" aria-pressed="' + !fin + '">' + esc(t('emb.print')) + '</button>' +
      (o.greyed ? '<button type="button" class="side-tab" aria-pressed="false" aria-disabled="true">' + esc(t('finish.layer')) + ' <span class="gloss-tag">' + esc(t('finish.from', { n: num(1000) })) + '</span></button>'
        : '<button type="button" class="side-tab' + (fin ? ' active' : '') + '" aria-pressed="' + fin + '">' + esc(t('finish.layer')) + '</button>');
    el.hidden = false;
  }
  /** black.layerNote in the pill's slot (today's .gloss-inside-note), or nothing. */
  function note(on) {
    const e = $('gloss-inside-note');
    e.textContent = on ? t('black.layerNote') : '';
    e.hidden = !on;
    e.classList.toggle('fc-slot', Boolean(on));
  }
  /** The chip finish.chip at the far end of the pill's row. o: { count, price } or null. */
  function chip(o) {
    document.querySelectorAll('.stage-bar .finish-chip').forEach((e) => e.remove());
    if (o) document.querySelector('.stage-bar').insertAdjacentHTML('beforeend', '<button type="button" class="finish-chip">' + esc(t('finish.chip', { count: D.finishCount(o.count, S.lang), price: money(o.price) })) + '</button>');
    base();
  }
  /** What the editor's own redraws take back: today's phone toast rules for a product with a finishes layer; the note's room beside the chip. */
  function base() {
    document.body.classList.add('fc-page', 'gloss-page');
    const ch = document.querySelector('.stage-bar .finish-chip');
    document.querySelector('.stage-bar').style.setProperty('--fc-chip', (ch ? Math.ceil(ch.getBoundingClientRect().width) : 0) + 'px');
  }
  /** Today's check chip in one of its own states: 'ok' (make: «جاهز للتنفيذ») | 'idle' | 'warn' (count). */
  function checkChip(kind, count) {
    const el = $('check-chip');
    el.className = 'check-chip ' + (kind === 'make' ? 'ok' : kind);
    el.innerHTML = kind === 'ok' || kind === 'make' ? '✓ <span>' + esc(t(kind === 'make' ? 'check.ok.make' : 'check.ok')) + '</span>' : kind === 'idle' ? '<span>' + esc(t('check.nothing')) + '</span>' : '⚠ <span>' + esc(site('check.issues', { n: POD.num ? POD.num(count) : num(count) })) + '</span>';
  }
  /** The sample numbers: the total in the buy bar and the top bar's line (paper, pack). */
  function total(sum, qty, paper) {
    const price = $('price'); if (price) price.textContent = money(sum);
    const line = paperName(paper) + (S.lang === 'en' ? ', ' : '، ') + packLabel(qty);
    ['ed-prod-sub', 'buy-sum'].forEach((id) => { const e = $(id); if (e) e.textContent = line; });
  }

  /** Percent of each panel that each finish in use covers, counted from the drawing (a foil's colours together). */
  function coverage() {
    const out = {};
    const art = A.folder({ lang: S.lang, w: 440, k: 1 });
    Object.keys(S.passes).forEach((id) => { const pass = S.passes[id]; if (!pass || S.hide.indexOf(id) >= 0) return; const f = pass.split('-')[0]; out[f] = out[f] || { passes: {}, pass }; out[f].passes[id] = 'x'; });
    Object.keys(out).forEach((f) => { const fr = A.coverage(art, out[f].passes, 'x', 'front'), bk = A.coverage(art, out[f].passes, 'x', 'back'); out[f].front = fr; out[f].back = bk; out[f].panel = bk > fr ? 'back' : 'front'; out[f].pct = Math.max(fr, bk); });
    return out;
  }
  function worst() {
    const cov = coverage();
    const f = Object.keys(cov).sort((a, b) => cov[b].pct - cov[a].pct || D.finishOrder.indexOf(a) - D.finishOrder.indexOf(b))[0];
    return f ? Object.assign({ finish: f }, cov[f]) : null;
  }
  /** The meter: one row, the worst, naming its panel (spec 6.1); on the design area's foot (phone) or sticky in the panel (desk). */
  function meter(on) {
    const desk = !MOBILE();
    let m = desk ? $('fc-meter') : $('gloss-meter');
    const w = on ? worst() : null;
    if (!w) { if (m) { m.hidden = true; m.innerHTML = ''; } return null; }
    if (!m) { m = document.createElement('div'); m.id = 'fc-meter'; m.setAttribute('role', 'group'); $('sec-product').prepend(m); }
    m.hidden = false;
    m.className = 'gloss-meter ' + (desk ? 'in-panel' : 'on-stage');
    m.innerHTML = meterRows([w]);
    m.setAttribute('aria-label', m.textContent.trim());
    return w;
  }
  /** The meter's rows: the shared FINISH_PARTS.meterRow (Lot A's step 2), one per finish, each naming its worse panel. */
  function meterRows(rows) {
    const lim = D.letterhead.meter; // (30 and 50: samples, the printer's numbers; the same for every finish in the pictures)
    return rows.map((w) => P.meterRow({ lang: S.lang, finish: w.finish, pass: w.pass, pct: w.pct, side: t('finish.side.' + w.panel), warnPct: lim.warnPct, stopPct: lim.stopPct })).join('');
  }

  // ---------- the product sheet ----------
  async function openSheet() { if (!document.body.classList.contains('sheet-product')) $('ed-prod').click(); await wait(500); }
  async function closeSheet() { const x = $('sheet-close'); if (x && document.body.className.indexOf('sheet-') >= 0) x.click(); await wait(400); }
  /**
   * The paper row and the packs as the black card needs them (spec 4.6). o.blackOff: under 1,000, the black swatch greyed with
   * its tag in the name line. o.blackOn: black chosen: its name and price in the name line, the packs under 1,000 greyed with
   * the tag and black.packWhy.
   */
  function sheetDress(o) {
    document.querySelectorAll('.fc-paper-off, .fc-paper-price, .fc-pack-why').forEach((e) => e.remove());
    const sw = document.querySelector('#swatches [data-color="black"]');
    const from = t('finish.from', { n: num(1000) });
    const line = $('color-name').closest('label') || $('color-name').parentElement;
    if (o.blackOff) {
      sw.classList.add('gloss-off');
      sw.setAttribute('aria-disabled', 'true');
      const full = t('paper.blackcard') + (S.lang === 'en' ? ', ' : '، ') + from;
      sw.setAttribute('aria-label', full); sw.title = full;
      line.insertAdjacentHTML('beforeend', '<span class="fc-paper-off"><span>' + esc(t('paper.blackcard')) + '</span><span class="gloss-tag">' + esc(from) + '</span></span>');
    }
    if (o.blackOn) {
      $('color-name').textContent = t('paper.blackcard');
      $('color-name').insertAdjacentHTML('afterend', ' <span class="fc-paper-price" style="font-size:12px;font-weight:400;color:var(--ink-2)">' + esc(plus(fo.blackCard.per1000 * (o.qty || 1000) / 1000)) + '</span>');
      document.querySelectorAll('#sizes [data-size]').forEach((b) => {
        if (Number(b.dataset.size) >= 1000) return;
        const name = b.firstChild.textContent.replace(/\s*\|?\s*$/, '').trim();
        b.className = 'chip gloss-off';
        b.setAttribute('aria-disabled', 'true');
        b.setAttribute('aria-label', name + (S.lang === 'en' ? ', ' : '، ') + from);
        b.innerHTML = '<span>' + esc(name) + '</span><span class="gloss-tag">' + esc(from) + '</span>';
      });
      $('sizes').insertAdjacentHTML('afterend', '<p class="gloss-why fc-pack-why" role="status">' + esc(t('black.packWhy', { n: num(1000) })) + '</p>');
    }
  }
  /** Scrolls the sheet (or the docked panel) so an element is at its top, less `gap` px. */
  async function scrollTo(sel, gap) {
    const sc = document.querySelector('.panel-scroll'), e = document.querySelector(sel);
    if (!e || !sc) throw new Error('nothing to scroll to: ' + sel);
    sc.scrollTop += e.getBoundingClientRect().top - sc.getBoundingClientRect().top - (gap || 0);
    await wait(200);
  }

  // ---------- dialogs and toasts (today's own) ----------
  /** The under-1,000 dialog of the black swatch: today's POD.ask. */
  function askMin() {
    const cs = fo.cases.under;
    POD.ask({ title: t('finish.minAsk.title.folders', { n: num(cs.goTo) }), text: t('black.minWhy', { n: num(cs.goTo) }), yes: t('finish.minGo.folders', { n: num(cs.goTo), price: money(cs.goPrice) }), no: t('finish.minAsk.no') });
  }
  /** The move dialog (dialog.move-ask), opened as a modal over the page. */
  function askMove() {
    document.querySelectorAll('dialog.move-ask').forEach((e) => e.remove());
    document.body.insertAdjacentHTML('beforeend', window.FC_PARTS.moveAsk({ lang: S.lang, from: paperName('matte') }));
    const d = document.querySelector('dialog.move-ask');
    d.showModal();
    const h = d.querySelector('.ma-title'); h.tabIndex = -1; h.style.outline = 'none'; h.focus(); // (focus on the dialog's title, spec 4.6; a heading focused by the page shows no ring)
  }
  function toast(text, kind, undo) {
    base();
    document.querySelectorAll('#toast-root .toast').forEach((e) => e.remove());
    POD.toast(text, kind, undo ? { label: t('cp.undo'), run: function () {} } : undefined);
    // (today's stacking: the toast comes up over the foot of the design area, so the meter's row is under it for its few seconds)
  }

  // ---------- the lists (phone: today's own sheets; the mock adds the black card's tags) ----------
  /** The "more" list with the AI row greyed and tagged (spec 4.6). Today the row is hidden on the local copy: shown for the picture. */
  async function moreList() {
    document.querySelector('.tool-more').click();
    await wait(450);
    const row = document.querySelector('#flyout-more [data-more="ai"]');
    row.hidden = false;
    row.setAttribute('aria-disabled', 'true');
    const name = (row.querySelector('.more-txt b') || row).textContent.trim();
    row.setAttribute('aria-label', name + (S.lang === 'en' ? ', ' : '، ') + t('black.tag'));
    row.querySelectorAll('.gloss-tag').forEach((e) => e.remove());
    row.insertAdjacentHTML('beforeend', '<span class="gloss-tag">' + esc(t('black.tag')) + '</span>');
  }
  /** The layers list: each part named as the sample names it; a hidden photo tagged black.hidden (today's .gloss-ltag, neutral pair). */
  function layersDress() {
    const objs = c.getObjects();
    $('layers').querySelectorAll('li[data-i]').forEach((li) => {
      const o = objs[Number(li.dataset.i)];
      if (!o || !o.fcPart) return;
      const nameEl = li.querySelector('.lname');
      if (o.type !== 'i-text') nameEl.textContent = label(o.fcPart);
      if (S.hide.indexOf(o.fcPart) >= 0 && !li.querySelector('.gloss-ltag')) {
        const wrap = document.createElement('span');
        wrap.className = 'l-name';
        nameEl.replaceWith(wrap);
        wrap.appendChild(nameEl);
        wrap.insertAdjacentHTML('beforeend', '<span class="gloss-ltag fc-ltag">' + esc(t('black.hidden')) + '</span>');
      }
      li.classList.remove('locked');
    });
  }
  async function layersSheet() {
    document.querySelector('.tool-more').click();
    await wait(400);
    document.querySelector('#flyout-more [data-more="layers"]').click();
    await wait(500);
    layersDress();
    // (the photo is the lowest layer: the list is moved so its row is in view)
    const li = $('layers').querySelector('.fc-ltag'), sc = document.querySelector('.panel-scroll');
    if (li && sc) { sc.scrollTop += li.closest('li').getBoundingClientRect().bottom - sc.getBoundingClientRect().bottom + 12; await wait(200); }
  }
  /**
   * The check sheet (phone) or the check section (desk): the meter's rows (one per finish in use, each naming its worse panel),
   * the list, the legend. lines: [{ level: 'warn' | 'error', marks: [pass ids], text }].
   */
  async function checkSheet(lines) {
    if (MOBILE() && !document.body.classList.contains('sheet-check')) { $('check-chip').click(); await wait(500); }
    const sec = $('sec-check');
    document.querySelectorAll('#fc-meter-all').forEach((e) => e.remove());
    const cov = coverage();
    const rows = D.finishOrder.filter((f) => cov[f]).map((f) => Object.assign({ finish: f }, cov[f]));
    if (rows.length) {
      const el = document.createElement('div');
      el.id = 'fc-meter-all';
      el.className = 'gloss-meter in-sheet';
      el.setAttribute('role', 'group');
      el.innerHTML = meterRows(rows);
      sec.querySelector('h3').after(el);
      sec.classList.add('gloss-order');
    }
    $('check-list').innerHTML = lines.length
      ? lines.map((l, k) => '<li class="' + l.level + '" data-issue="' + k + '"><span>' + (l.level === 'error' ? '⛔' : '⚠') + '</span><span>' + (l.marks || []).map((p) => P.mark(p)).join('') + esc(l.text) + '</span></li>').join('')
      : '<li class="ok"><span>✓</span><span>' + esc(site('check.allGood')) + '</span></li>';
    const leg = $('check-legend');
    leg.querySelectorAll('.fc-leg').forEach((e) => e.remove());
    const inUse = Array.from(new Set(Object.keys(S.passes).filter((id) => S.hide.indexOf(id) < 0).map((id) => S.passes[id]))).sort((a, b) => D.passes.indexOf(a) - D.passes.indexOf(b));
    const dark = S.paper === 'black';
    leg.insertAdjacentHTML('beforeend', '<li class="fc-leg"><i class="lg lg-nogloss' + (dark ? ' on-dark" style="background-color:' + D.papers.black.hex : '') + '"></i>' + esc(t('finish.legend.none')) + '</li>' +
      '<li class="fc-leg"><i class="lg lg-fold"></i>' + esc(t('gloss.zone.fold')) + '</li>' +
      inUse.map((p) => '<li class="fc-leg">' + P.mark(p) + esc(D.passName(p, S.lang)) + '</li>').join(''));
  }

  // ---------- the computer's panel ----------
  /**
   * The docked panel on the black card: the line black.layerNote where the layer's chips and note are today (no chips on
   * black), and under it the list «التشطيبات في تصميمك» (spec 4.4: "a section of the panel under the switch").
   */
  function panelList(o) {
    document.querySelectorAll('.fc-list-field').forEach((e) => e.remove());
    const html = '<div class="field fc-list-field">' + (S.paper === 'black' ? '<p class="gloss-why fc-layer-note" role="status">' + esc(t('black.layerNote')) + '</p>' : '') +
      '<label>' + esc(t('finish.list')) + '</label>' + window.FC_PARTS.list(Object.assign({ lang: S.lang }, o)) + '</div>';
    $('qty-field').insertAdjacentHTML('beforebegin', html);
  }
  /** The AI tool's button greyed on the black card (desk): aria-disabled, the dashed look, black.tag in its tooltip and its name. */
  function aiToolOff() {
    const b = document.querySelector('.tools .tool-ai');
    if (!b) return;
    b.hidden = false;   // ux 16.3: the AI tool stays LIVE on black (a slogan is text); only its tab «لوجو من اسمك» is greyed, inside the tool, not drawn
  }
  const noInk = () => '<p class="gloss-why fc-noink">' + esc(t('black.noInk')) + '</p>';
  const line = (key, vars) => '<p class="gloss-why fc-line">' + esc(t(key, vars)) + '</p>';
  /** dress, today's fit with the pill's room (phone), dress again, the stand-ins' outlines off, dress again. */
  async function settle(dress, room) {
    dress(); base();
    if (MOBILE() && !/\bsheet-/.test(document.body.className)) await fit(room); // (a sheet open: today's own fit, the pill's row is not on screen)
    dress();
    await last();
    dress(); base();
    c.requestRenderAll();
    await wait(150);
  }

  /** Last thing before the picture: today's problem outlines are for the unseen stand-in objects, not for the design. */
  async function last() {
    S.seen = (st.issues || []).map((i) => i.key || '?');
    st.issues = [];
    st.issueObjs = new Set();
    place();
    c.requestRenderAll();
    await wait(200);
  }

  const report = () => { const o = {}; Object.keys(S.res || {}).forEach((id) => { if (S.res[id]) o[id] = S.res[id].tier + ' ' + Math.round(S.res[id].short * 10) / 10; }); return { fit: S.fit, issues: S.seen, sheet: S.sheet, tiers: o, wide: document.documentElement.scrollWidth - window.innerWidth, blackTag: t('black.tag') }; };

  /** The states of the sample folder (ux-spec-customer 9.2; finish-data.js cases `moved` and `black`). */
  const gold = { logo: 'hotfoil-gold', name: 'hotfoil-gold', tagline: 'hotfoil-gold', band: 'hotfoil-gold', address: 'hotfoil-gold', logoSmall: 'hotfoil-gold' };
  const CASES = {
    under: { paper: 'matte', qty: 250, view: 'print' },
    white: { paper: 'matte', qty: 1000, view: 'print' },
    moved: { paper: 'black', qty: 1000, view: 'finishes', passes: gold, hide: ['photo'], bands: true, labels: { fold: true } },
    two: { paper: 'black', qty: 1000, view: 'finishes', passes: Object.assign({}, gold, { tagline: 'hotfoil-white' }), hide: ['photo'], bands: true, labels: { fold: true } },
    black: { paper: 'black', qty: 1000, view: 'finishes', passes: Object.assign({}, gold, { tagline: 'hotfoil-white', band: 'raisedgloss' }), hide: ['photo'], bands: true, labels: { fold: true } },
    back: { paper: 'matte', qty: 1000, view: 'print', passes: Object.assign({}, gold, { tagline: 'hotfoil-white', band: 'raisedgloss' }), solid: ['band'] }
  };

  window.FC = { base, moreList, layersSheet, layersDress, checkSheet, panelList, aiToolOff, noInk, line, settle, meterRows, CASES, S, init, scene, select, strip, noInkBar, fit, pill, note, chip, checkChip, total, coverage, worst, meter, openSheet, closeSheet, sheetDress, scrollTo, askMin, askMove, toast, last, report, tapPaper, tapPack, label, paperName, packLabel, t, site, num, money, plus, wait };
})();
