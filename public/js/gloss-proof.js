/*
 * #306 (3D raised gloss), stage D1, moved to #340's finishes (Management, 6 Dec 2026): the finishes on the PROOF (build file point 12
 * and "The proof page and the printer's file"; picture g12). Used by public/js/proof-ui.js (every proof, at checkout and on /proof) and
 * public/js/proof-page.js (the second tick). Nothing here runs for a proof whose sides carry no `finishes`: every other proof is
 * drawn exactly as before.
 *
 * What it does:
 *  - three flat views for each side with finishes, drawn with canvas from the side's print-file picture (`artworkUrl`) and the
 *    UNION of the side's finish masks (`side.finishes[].maskUrl`, same box, black where a finish goes; one picture per finish for
 *    now, the later stages show each finish in its own look): «التصميم» (the artwork alone), «اللمعة بس» (solid violet shapes on
 *    white) and «اللمعة فوق التصميم» (the editor's tint: violet 45 degree hatch over a light violet wash, a 1.5 px outline
 *    hugging the shapes, a white halo outside it). They show the TRIM area, so they line up;
 *  - the second tick of the /proof page. (#340: the server sends no `proof.gloss` summary any more, so the two summary rows and the
 *    bare sides of #306 are gone: summaryRows() and bareSides() stay as empty lists for their callers.)
 * Same origin pictures only; a picture that fails to load leaves its view as an empty box, never a broken-image icon, and
 * nothing throws. Needs common.js (POD), i18n-gloss.js and gloss-draw.js (window.POD_GLOSS_DRAW, the shared canvas helpers). Loaded before proof-ui.js.
 *
 * Browser APIs used (checked against MDN, Dec 2026): canvas 2D drawImage with a source rectangle, getImageData, ResizeObserver
 * (its callback only schedules the redraw with requestAnimationFrame, which MDN recommends so it cannot loop), MutationObserver.
 */
(function () {
  'use strict';
  const { esc, t, tr } = POD;

  // The canvas helpers (scratch, trimmed, filled, grown, shape, tint) and LOOK live in public/js/gloss-draw.js since stage D2, shared with the
  // preview (no copies). Loaded before this file.
  const { LOOK, trimmed, filled, shape, tint } = window.POD_GLOSS_DRAW;
  const VIEWS = ['art', 'only', 'over']; // the order the picture draws them (the first is on the start side)

  /**
   * The mask addresses of a side's finishes, in the server's order (the order of the passes). Takes the side. Returns a list of strings
   * ([] when the side has no finishes). Why: #340 sends `finishes: [{ id, pass, name, maskUrl, parts, coveragePct? }]` per printed side.
   */
  const maskUrls = (s) => (s && Array.isArray(s.finishes) ? s.finishes.map((f) => f && f.maskUrl).filter((u) => typeof u === 'string' && u) : []);

  /**
   * Does this proof have finishes on this side? Takes the side. Returns true when at least one finish carries a mask address.
   * Why: every view and heading is drawn only for a side with finishes, so a proof without them stays as it was (#306, point 12).
   */
  function glossy(s) {
    return maskUrls(s).length > 0;
  }

  /**
   * The sides that have a finish and NO print at all. Takes the proof. Returns [] always (#340): a letterhead or folder side is always
   * printed (or the black card, which has its own picture), so no side exists only for its finishes. Kept for proof-ui.js, which spreads it.
   */
  function bareSides() {
    return [];
  }

  /** Is this side one of the bare ones? Always false (#340, see bareSides). */
  const isBare = () => false;

  /**
   * The side's name, drawn above its group. Takes the proof and the side. Returns the HTML ('' for a side without gloss).
   * Why: the picture puts the name above the group; the figcaption (name and size) stays below as today, so this copy is
   * hidden from screen readers to avoid reading the name twice (#306, "The proof page", "the side's name above its group").
   */
  function nameHtml(proof, s) {
    return glossy(s) ? `<strong class="gloss-side-name" aria-hidden="true">${esc(tr(s.name))}</strong>` : '';
  }

  /**
   * The group «بروفة اللمعة» of one glossed side: title, three captioned boxes with a canvas each, and the guide line.
   * Takes the proof and the side. Returns the HTML ('' for a side without gloss). The canvases are painted by `paint`.
   * Why: the customer approves the gloss on the printed side it shines on (#306, point 12, g12). Addresses and the trim
   * geometry travel in data attributes so painting needs nothing but the DOM (cart and /proof both render by innerHTML).
   */
  function groupHtml(proof, s) {
    if (!glossy(s)) return '';
    const name = tr(s.name);
    const label = (v) => t('gloss.view.' + v);
    return `
        <div class="gloss-proof" role="group" aria-label="${esc(t('gloss.proof.title'))}"${isBare(proof, s) ? ' data-gp-bare="1"' : ''} data-gp-art="${esc(s.artworkUrl || '')}" data-gp-mask="${esc(JSON.stringify(maskUrls(s)))}" data-gp-w="${Number(s.widthIn) || 0}" data-gp-h="${Number(s.heightIn) || 0}" data-gp-b="${Number(s.bleedIn) || 0}">
          <h5 class="gloss-proof-title">${esc(t('gloss.proof.title'))}</h5>
          <div class="gloss-views">
            ${VIEWS.map((v) => `<div class="gloss-view"><span class="proof-cap">${esc(label(v))}</span><div class="gloss-box"><canvas hidden role="img" data-gp-view="${v}" aria-label="${esc(`${label(v)} — ${name}`)}"></canvas></div></div>`).join('')}
          </div>
          <p class="gloss-proof-note">${esc(t('gloss.pv.note'))}</p>
        </div>`;
  }

  /**
   * The summary rows of a proof with finishes. Takes the proof. Returns [] (#340: the server's `proof.gloss` summary, the choice and the
   * lamination, is gone; the finishes are named by the later stages' own rows). Kept for proof-ui.js `specHtml`.
   */
  function summaryRows() {
    return [];
  }

  /**
   * Does approving this proof need the second tick? Takes the proof. Returns true when a side has finishes.
   * Why: the customer must also confirm where the finish goes (#306, point 12: "Both ticks are needed to approve").
   */
  function needsSecondTick(proof) {
    return Boolean(proof && (proof.sides || []).some(glossy));
  }

  /**
   * The second tick's row for the /proof page, drawn like today's first tick. Takes the proof and whether it is ticked.
   * Returns the HTML ('' without gloss). Why: g12 and point 12; id `ok2` so the page can focus it and keep it across redraws.
   */
  function tickHtml(proof, checked) {
    if (!needsSecondTick(proof)) return '';
    return `<label class="approve-check gloss-tick" for="ok2"><input type="checkbox" id="ok2"${checked ? ' checked' : ''} aria-describedby="form-err"><span>${esc(t('gloss.proof.ok'))}</span></label>`;
  }

  // ---------- painting ----------
  // The «art» of a bare side (no print): blank paper. A stand-in with a size, so drawView draws it (white box, as the other views)
  // instead of the empty box a FAILED print file gives (#306, point 12). A printed side whose picture fails still gets null.
  const BLANK = { blank: true, naturalWidth: 1, naturalHeight: 1 };
  const pictures = new Map(); // address -> Promise of the loaded <img>, or null when it failed (kept: the page redraws often)

  /**
   * Load a picture once. Takes its address. Returns a promise of the image, or null (empty address, failed, or not a picture).
   * Why: a missing mask or print file must leave an empty box, never throw or show a broken-image icon (brief, point 1).
   */
  function load(url) {
    if (!url) return Promise.resolve(null);
    if (!pictures.has(url)) {
      pictures.set(url, new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img.naturalWidth && img.naturalHeight ? img : null);
        img.onerror = () => resolve(null);
        img.src = url;
      }));
    }
    return pictures.get(url);
  }

  /**
   * The union of the finishes' masks as one picture. Takes the loaded mask pictures (null for one that failed). Returns a canvas the size
   * of the first one that loaded, with every mask drawn over it (they share one box, black where a finish goes), or null when none
   * loaded. Why: #340, the three views show where ANY finish goes until the later stages give each finish its own look.
   */
  function union(list) {
    const ok = list.filter(Boolean);
    if (!ok.length) return null;
    if (ok.length === 1) return ok[0];
    const cv = document.createElement('canvas');
    cv.width = ok[0].naturalWidth;
    cv.height = ok[0].naturalHeight;
    const cx = cv.getContext('2d');
    ok.forEach((img) => cx.drawImage(img, 0, 0, cv.width, cv.height));
    cv.naturalWidth = cv.width; // (drawView reads these two when a side has no geometry)
    cv.naturalHeight = cv.height;
    return cv;
  }

  /**
   * Draw one view into its canvas at the size it is shown at. Takes the canvas, the group's pictures { art, mask }, the
   * geometry. Returns nothing. Why: #306 point 12. A view that lacks a picture it needs stays hidden (an empty box): the
   * tinted view needs both, so a lost mask never shows the artwork as if nothing were glossed under that name.
   */
  function drawView(canvas, pics, geo) {
    const view = canvas.dataset.gpView;
    const box = canvas.parentElement;
    const need = view === 'art' ? pics.art : view === 'only' ? pics.mask : pics.art && pics.mask;
    const availW = box.clientWidth - 12; // (the box's padding: 6 px each side, in proof.css)
    const availH = box.clientHeight - 12;
    if (!need || availW < 4 || availH < 4) { if (!need) canvas.hidden = true; return; }
    const ratio = geo.w > 0 && geo.h > 0 ? geo.w / geo.h : (pics.art || pics.mask).naturalWidth / (pics.art || pics.mask).naturalHeight;
    const w = Math.max(1, Math.floor(Math.min(availW, availH * ratio)));
    const h = Math.max(1, Math.round(w / ratio));
    const k = Math.min(3, window.devicePixelRatio || 1);
    const stamp = `${w}x${h}@${k}`;
    if (canvas.dataset.gpDrawn === stamp) return; // nothing changed: no redraw (also keeps the resize observer quiet)
    canvas.width = Math.max(1, Math.ceil(w * k));
    canvas.height = Math.max(1, Math.ceil(h * k));
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const cx = canvas.getContext('2d');
    cx.scale(k, k);
    cx.fillStyle = '#fff';
    cx.fillRect(0, 0, w, h);
    if (view === 'only') {
      cx.drawImage(filled(shape(pics.mask, geo, w, h, k), w, h, k, LOOK.violet), 0, 0, w, h);
    } else {
      if (!pics.art.blank) cx.drawImage(trimmed(pics.art, geo, w, h, k), 0, 0, w, h); // (blank paper: the white fill above is the art)
      if (view === 'over') cx.drawImage(tint(shape(pics.mask, geo, w, h, k), w, h, k), 0, 0, w, h);
    }
    canvas.dataset.gpDrawn = stamp;
    canvas.hidden = false;
  }

  /** The geometry a group carries in its data attributes. Returns { w, h, b } in inches. Why: the trim crop (#306, point 12). */
  const geoOf = (g) => ({ w: Number(g.dataset.gpW) || 0, h: Number(g.dataset.gpH) || 0, b: Number(g.dataset.gpB) || 0 });

  /** Draw every view of a group from its loaded pictures. Takes the group. Why: first paint and every size change. */
  function drawGroup(group) {
    const pics = group._gpPics;
    if (!pics) return;
    for (const c of group.querySelectorAll('canvas[data-gp-view]')) {
      try { drawView(c, pics, geoOf(group)); } catch (e) { c.hidden = true; } // (a picture the page can't read: an empty box, no error)
    }
  }

  // One observer for all boxes: when a box changes size (rotation, window, the cart opening the details) its views are redrawn.
  const redraw = new Set();
  let redrawQueued = false;
  const sizes = typeof ResizeObserver === 'function' ? new ResizeObserver((entries) => {
    for (const e of entries) { const g = e.target.closest('.gloss-proof'); if (g) redraw.add(g); }
    if (redrawQueued) return;
    redrawQueued = true;
    requestAnimationFrame(() => { redrawQueued = false; const todo = [...redraw]; redraw.clear(); todo.forEach(drawGroup); });
  }) : null;

  /**
   * Paint the gloss groups under a root that have not been painted yet. Takes a root element or document. Returns nothing.
   * Why: the cart and the /proof page build proofs with innerHTML, so the canvases are drawn after the fact (#306, point 12);
   * called by the observer below, and open to a caller that wants to paint at once.
   */
  function paint(root) {
    for (const g of (root || document).querySelectorAll('.gloss-proof:not([data-gp-ready])')) {
      g.dataset.gpReady = '1';
      let urls = [];
      try { urls = JSON.parse(g.dataset.gpMask || '[]'); } catch (e) { urls = []; }
      Promise.all([g.dataset.gpBare ? BLANK : load(g.dataset.gpArt), Promise.all((Array.isArray(urls) ? urls : []).map(load)).then(union)]).then(([art, mask]) => {
        g._gpPics = { art, mask };
        drawGroup(g);
        if (sizes) g.querySelectorAll('.gloss-box').forEach((b) => sizes.observe(b));
      });
    }
  }

  // Paint whatever the page draws later: a light watcher that only looks for new, unpainted groups, once per frame.
  let scanQueued = false;
  new MutationObserver(() => {
    if (scanQueued) return;
    scanQueued = true;
    requestAnimationFrame(() => { scanQueued = false; paint(document); });
  }).observe(document.documentElement, { childList: true, subtree: true });
  paint(document);

  window.PODGlossProof = { bareSides, groupHtml, nameHtml, summaryRows, paint, needsSecondTick, tickHtml };
})();
