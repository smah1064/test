// qb-: runs INSIDE the real editor page (the local copy of the site; never the live site). Draws what the build will add, over today's real editor:
//   QBE.card()            Sara's business card (real fabric text) ; QBE.code(...) a real QR code as vector squares on the canvas, with its clear zone
//   QBE.strip(...)        the selected-code strip (today's .el-bar markup) ; QBE.hint(text) the plain-words line (today's .stage-hint)
// Needs window.QBQR, window.QBDATA, window.QBW (words) loaded before.
(function () {
  const E = () => window.__editor, C = () => E().canvas;
  const W = (k, p) => { if (k === 'qb.dup') return 'تكرار';
     const s = (QBW.qr[k] != null ? QBW.qr[k] : QBW.site[k]); if (s == null) throw new Error('word missing: ' + k); return s.replace(/\{(\w+)\}/g, (_, x) => (p && p[x] != null ? p[x] : '')); };
  const area = () => E().area();
  const ppc = (cmW) => area().w / cmW;                 // design units per cm on this product
  async function fonts() { const sample = 'سارة أحمد مصممة جرافيك abc sara-ahmed.example 0123456789 ٠١٢٣٤٥٦٧٨٩ كافيه النيل'; await Promise.all(['400 20px Cairo', '700 20px Cairo', '600 12px Cairo'].map((f) => document.fonts.load(f, sample))); await document.fonts.ready; fabric.charWidthsCache = {}; }
  function text(s, o) {
    // (an invisible U+200C at the end: "Sara Ahmed" and 01001234567 are the editor's own sample words and the real build would flag them as «still the sample»; this picture is of a card she filled in herself)
    const right = o.right, cx = o.cx; o = Object.assign({}, o); delete o.right; delete o.cx;
    const t = new fabric.IText(s + '\u200c', Object.assign({ name: 'Text', fontFamily: 'Cairo', fontSize: 20, fill: '#16181d', direction: /[\u0600-\u06ff]/.test(s) ? 'rtl' : 'ltr', textAlign: 'right', originX: 'left', originY: 'top', objectCaching: false }, o));
    t.initDimensions(); if (right != null) t.set({ left: right - t.getScaledWidth() }); if (cx != null) t.set({ left: cx - t.getScaledWidth() / 2 });
    t.setCoords(); C().add(t); return t;
  }
  /** A code: `cm` is the code's own width (dark squares area, without its border), x,y its centre, in the same units as the area. */
  function code(txt, o) {
    const q = QBQR.path(txt, 1, 0, 0), n = q.n;
    const codeU = o.cm * ppc(o.cmW), mu = codeU / n, tile = (n + 8) * mu;
    const p = QBQR.path(txt, mu, 0, 0);
    const path = new fabric.Path(p.d, { fill: o.ink || '#000', stroke: null, strokeWidth: 0, objectCaching: false, originX: 'center', originY: 'center', left: 0, top: 0 });
    path.set({ width: codeU, height: codeU });
    const g = new fabric.Group([path], { left: o.x, top: o.y, originX: 'center', originY: 'center', name: W('qr.layer'), objectCaching: false, lockUniScaling: true, padding: 0, qb: { n, mu, tile, codeU } });
    g.setControlsVisibility({ mt: false, mb: false, ml: false, mr: false, mtr: false });
    // the clear zone's white tile (under the code; where the product prints white it is the paper) and its guide line (N3)
    const white = new fabric.Rect({ left: o.x, top: o.y, width: tile, height: tile, originX: 'center', originY: 'center', fill: o.ground || '#fff', selectable: false, evented: false, excludeFromExport: true });
    const guide = new fabric.Rect({ left: o.x, top: o.y, width: tile, height: tile, originX: 'center', originY: 'center', fill: 'transparent', stroke: 'rgba(70,74,82,.75)', strokeWidth: 1.2 / C().getZoom(), strokeDashArray: [2 / C().getZoom(), 3 / C().getZoom()], selectable: false, evented: false, excludeFromExport: true, qbGuide: true, visible: false });
    C().add(white); C().add(g); C().add(guide);
    g.qbGuide = guide; g.qbWhite = white;
    return g;
  }
  function select(g) { for (const x of C().getObjects()) if (x.qbGuide === undefined && x.qbWhite) { /* none */ } C().setActiveObject(g); if (g.qbGuide) { g.qbGuide.visible = true; C().bringToFront(g.qbGuide); } C().requestRenderAll(); }
  const SVG = (d) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const PEN = '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>', DOT = '<circle cx="12" cy="12" r="8" fill="currentColor" stroke="none"></circle>',
    MORE = '<circle cx="5" cy="12" r="1.6" fill="currentColor"></circle><circle cx="12" cy="12" r="1.6" fill="currentColor"></circle><circle cx="19" cy="12" r="1.6" fill="currentColor"></circle>';
  /** The strip of the selected code, in today's .el-bar markup: «تم · غيّر الكود · اللون · المزيد». */
  function strip(ink, active) {
    document.body.classList.add('el-on');
    const bar = document.getElementById('el-bar'); bar.hidden = false;
    bar.innerHTML = `<button type="button" class="el-done" data-el="done">${W('el.done')}</button>`
      + `<button type="button" class="el-btn" data-el="change" aria-pressed="false">${SVG(PEN)}<span>${W('qr.change')}</span></button>`
      + `<button type="button" class="el-btn${active === 'colour' ? ' active' : ''}" data-el="colour" aria-pressed="${active === 'colour'}" style="--dot:${ink || '#000'}">${SVG(DOT)}<span>${W('qr.colour')}</span></button>`
      + `<button type="button" class="el-btn" data-el="more" aria-pressed="false">${SVG(MORE)}<span>${W('more.tool')}</span></button>`;
  }
  /** The floating bar of a selected code: copy and delete, today's markup (the group's «اختار الكل» is not for a code). */
  function floatBar(g) {
    const fb = document.getElementById('float-bar'); fb.hidden = false;
    const ic = (d) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
    fb.innerHTML = `<button type="button" data-fb="duplicate" title="${W('qb.dup')}" aria-label="${W('qb.dup')}">${ic('<rect x="8" y="8" width="13" height="13" rx="2"></rect><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"></path>')}</button><button type="button" data-fb="delete" class="danger" title="${W('props.delete')}" aria-label="${W('props.delete')}">${ic('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"></path>')}</button>`;
    const r = g.getBoundingRect(true, true), cv = C().upperCanvasEl.getBoundingClientRect(), par = fb.offsetParent.getBoundingClientRect();
    const w = fb.getBoundingClientRect().width || 110;
    fb.style.transform = `translate(${Math.round(cv.left - par.left + r.left + r.width / 2 - w / 2)}px, ${Math.round(cv.top - par.top + r.top + r.height + 12)}px)`;
  }
  function hint(s, html) { const h = document.getElementById('stage-hint'); h.hidden = false; h.removeAttribute('data-i18n'); if (html) h.innerHTML = html; else h.textContent = s; }
  const ESC = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /** A sentence with its {fields} isolated left to right (a link, a number, a network name keep their order inside the right-to-left line). */
  function line(key, params) { const keep = {}; Object.keys(params).forEach((k) => { keep[k] = '{' + k + '}'; }); return W(key, keep).split(/(\{\w+\})/).map((x) => { const m = /^\{(\w+)\}$/.exec(x); return m ? `<bdi dir="ltr">${ESC(params[m[1]])}</bdi>` : ESC(x); }).join(''); }
  window.QBE = { line, ESC, W, E, C, fonts, text, code, select, strip, hint, floatBar, ppc, area };
})();
