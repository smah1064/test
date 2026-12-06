/*
 * #306, 3D raised gloss («لمعة بارزة 3D»), stage D2: the canvas drawing the gloss needs, in ONE place (window.POD_GLOSS_DRAW).
 * Used by public/js/gloss-proof.js (the proof's three views, stage D1), public/js/preview.js (the preview's «اللمعة» tab and
 * the shine in Realistic) and public/js/preview3d.js (the rim and shadow baked into a 3D face). The helpers that used to live
 * inside gloss-proof.js were moved here, not copied, so the proof, the preview and the editor's tint agree (build file point 6
 * "How gloss shows", point 11 "Preview", point 12 "Proof"; ds-check addendum section 3).
 *
 * What it draws:
 *  - the editor's violet tint (tint, with LOOK: 45 degree hatch, outline, white halo) for «اللمعة فوق التصميم»;
 *  - solid violet shapes for «اللمعة بس»;
 *  - the SHINE (no violet): a light rim and a soft shadow round each glossed shape, and a soft white band clipped to the shape.
 * Nothing here runs by itself and nothing here touches the page: pages without gloss never call it. Same-origin canvases only.
 *
 * Browser APIs used (checked against MDN, Dec 2026): canvas 2D drawImage with a source rectangle, globalCompositeOperation
 * ('destination-in' / 'destination-out' / 'source-over'), createLinearGradient, shadowColor / shadowBlur / shadowOffsetX / Y
 * (shadow offsets ignore the current transform; blur is drawn by the browser), getImageData.
 * Loaded before gloss-proof.js and preview.js. Needs nothing else.
 */
(function () {
  'use strict';

  // The editor's look (public/js/editor.js GLOSS_LOOK; build file point 6): the same numbers, so every view agrees. These are
  // SCREEN pixels at the size the thing is shown; callers scale with `k` (pixels of the canvas per screen pixel).
  const LOOK = {
    violet: '#6b2fb3', tint: 'rgba(107,47,179,.16)', hatchStep: 5.5, hatchLine: 1.5, outline: 1.5, halo: 2.5, haloAlpha: 0.95,
    // #340 (Management, 6 Dec 2026, "Yes and do recommended for all"): the numbers below are the approved design's
    // (docs/uiux/work/2026-12-05-finishes-letterheads-folders/mock/finish-draw.js LOOK; ds-check-customer 2.1 and 2.3). The clear look
    // above is unchanged; these add the other kinds and the black card.
    lilac: '#b07cf0', tintDark: 'rgba(176,124,240,.35)', // a clear gloss on the black card
    foilLine: '#4a5160', foilOutline: 1.5, // one outline for every foil on light papers, none on the black card
    lift: 'rgba(23,26,33,.6)', liftDark: 'rgba(255,255,255,.35)', liftBy: 2, liftBySmall: 1, // raised = the outline once more, 2 px right and down
    press: 'rgba(23,26,33,.35)', rim: 'rgba(255,255,255,.9)', // hot foil's 1 px pressed-in line inside the top and left; raised foil's light rim
  };
  // The shine (ds-check addendum section 3, copied): rim and shadow are 1 screen px; the band leans 30 degrees from vertical,
  // is 8% of the card's width across and soft (transparent, 70% white at its core, transparent).
  const SHINE = { rim: 'rgba(255,255,255,.9)', shadow: 'rgba(0,0,0,.15)', edge: 1, blur: 0.5, bandDeg: 30, bandWidth: 0.08, bandAlpha: 0.7, bandAt: 0.58 };
  const ZERO = { w: 0, h: 0, b: 0 }; // "no trim geometry": the whole picture is the box (a canvas that is already the trim)

  /** A scratch canvas of a css size, drawn at k pixels per css pixel. Takes w, h, k. Returns { cv, cx }. Why: the tint is built in layers, as the editor does (point 6). */
  function scratch(w, h, k) {
    const cv = document.createElement('canvas');
    // (The tiny epsilon keeps a size that should be a whole number of pixels from growing a pixel through float noise.)
    cv.width = Math.max(1, Math.ceil(w * k - 1e-6));
    cv.height = Math.max(1, Math.ceil(h * k - 1e-6));
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.scale(k, k);
    cx.imageSmoothingQuality = 'high';
    return { cv, cx };
  }

  /**
   * The trim part of a picture drawn into a css-size scratch canvas. Takes the image (or a canvas), the geometry { w, h, b }
   * (inches; ZERO means "all of it"), the size and k. Returns the canvas. Why: the proof's pictures include the bleed, so the
   * three views show the trim and line up (#306, point 12); the same fractions crop the print file's picture and the mask
   * (same box). A canvas works as well as an image so the preview can reuse it (point 11).
   */
  function trimmed(img, geo, w, h, k) {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    const full = { w: geo.w + 2 * geo.b, h: geo.h + 2 * geo.b };
    const ok = geo.w > 0 && geo.h > 0;
    const sx = ok ? (iw * geo.b) / full.w : 0;
    const sy = ok ? (ih * geo.b) / full.h : 0;
    const sw = ok ? (iw * geo.w) / full.w : iw;
    const sh = ok ? (ih * geo.h) / full.h : ih;
    const { cv, cx } = scratch(w, h, k);
    cx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    return cv;
  }

  /** `ink` (all-or-nothing alpha) filled with one colour. Takes the shape canvas, size, k, colour. Returns a canvas. Why: the halo and the outline are the shape in a colour (editor glossFilled, point 6). */
  function filled(ink, w, h, k, color) {
    const { cv, cx } = scratch(w, h, k);
    cx.fillStyle = color;
    cx.fillRect(0, 0, w, h);
    cx.globalCompositeOperation = 'destination-in';
    cx.drawImage(ink, 0, 0, w, h);
    return cv;
  }

  /** `src` grown by r css pixels in every direction (drawn 16 times round a circle and once in place). Takes the canvas, size, k, r. Returns a canvas. Why: the outline and halo hug the shape (editor glossGrown, point 6). */
  function grown(src, w, h, k, r) {
    const { cv, cx } = scratch(w, h, k);
    for (let i = 0; i < 16; i++) cx.drawImage(src, r * Math.cos((i * Math.PI) / 8), r * Math.sin((i * Math.PI) / 8), w, h);
    cx.drawImage(src, 0, 0, w, h);
    return cv;
  }

  /**
   * The mask as shape: the trimmed mask with every pixel either fully there or not at all. Takes the mask image or canvas,
   * geometry, size, k. Returns a canvas. Why: the mask's anti-aliased edges would give a soft, uneven outline; the editor makes
   * its silhouette all-or-nothing too (alpha above 24), so every view's shapes look like the editor's (#306, point 6).
   */
  function shape(mask, geo, w, h, k) {
    const cv = trimmed(mask, geo, w, h, k);
    const cx = cv.getContext('2d', { willReadFrequently: true });
    const data = cx.getImageData(0, 0, cv.width, cv.height);
    for (let i = 0; i < data.data.length; i += 4) {
      data.data[i] = data.data[i + 1] = data.data[i + 2] = 0;
      data.data[i + 3] = data.data[i + 3] > 24 ? 255 : 0;
    }
    cx.putImageData(data, 0, 0);
    return cv;
  }

  /**
   * The editor's tint of the shape: halo and outline outside it, violet hatch over the wash inside it. Takes the shape
   * canvas, size, k. Returns a canvas to lay over the artwork. Why: view «اللمعة فوق التصميم» (#306, point 6 "How gloss
   * shows"; same drawing as editor.js glossSilhouette, minus the zoom handling).
   */
  function tint(ink, w, h, k) {
    const hatch = scratch(w, h, k);
    hatch.cx.fillStyle = LOOK.tint;
    hatch.cx.fillRect(0, 0, w, h);
    hatch.cx.strokeStyle = LOOK.violet;
    hatch.cx.lineWidth = LOOK.hatchLine;
    hatch.cx.beginPath();
    for (let c = -h; c < w; c += LOOK.hatchStep * Math.SQRT2) { hatch.cx.moveTo(c, 0); hatch.cx.lineTo(c + h, h); } // 45 degrees, top-left to bottom-right
    hatch.cx.stroke();
    hatch.cx.globalCompositeOperation = 'destination-in';
    hatch.cx.drawImage(ink, 0, 0, w, h);
    const out = scratch(w, h, k);
    out.cx.globalAlpha = LOOK.haloAlpha;
    out.cx.drawImage(grown(filled(ink, w, h, k, '#ffffff'), w, h, k, LOOK.halo), 0, 0, w, h);
    out.cx.globalAlpha = 1;
    out.cx.drawImage(grown(filled(ink, w, h, k, LOOK.violet), w, h, k, LOOK.outline), 0, 0, w, h);
    out.cx.globalCompositeOperation = 'destination-out';
    out.cx.drawImage(ink, 0, 0, w, h);
    out.cx.globalCompositeOperation = 'source-over';
    out.cx.drawImage(hatch.cv, 0, 0, w, h);
    return out.cv;
  }

  // ---------- the preview (stage D2) ----------

  /**
   * A whole-pixel box from a rectangle. Takes { x, y, w, h } (any numbers) and the canvas it lives in. Returns a box inside
   * the canvas. Why: the preview's design layer and mask are one big canvas whose trim is a fractional rectangle; every
   * helper below works inside the trim only (the mask is empty outside it), which keeps the scratch canvases small on phones.
   */
  function boxOf(r, cv) {
    const x = Math.max(0, Math.floor(r.x));
    const y = Math.max(0, Math.floor(r.y));
    const w = Math.max(1, Math.min(cv.width - x, Math.ceil(r.x + r.w) - x));
    const h = Math.max(1, Math.min(cv.height - y, Math.ceil(r.y + r.h) - y));
    return { x, y, w, h };
  }

  /** The part of a canvas inside a box, at its own pixels. Takes the canvas and box. Returns a new canvas. Why: shapes are cut from the mask's trim part only. */
  function part(cv, box) {
    const out = document.createElement('canvas');
    out.width = box.w;
    out.height = box.h;
    out.getContext('2d').drawImage(cv, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);
    return out;
  }

  /** A copy of a canvas. Takes the canvas. Returns the copy. Why: the views change a copy; the editor's design layer stays as it is (point 11). */
  function copy(cv) {
    const out = document.createElement('canvas');
    out.width = cv.width;
    out.height = cv.height;
    out.getContext('2d').drawImage(cv, 0, 0);
    return out;
  }

  /**
   * Is anything glossed? Takes the mask canvas and a box. Returns true when some pixel inside has alpha above 24 (the
   * editor's "is there a shape" threshold). Why: "Gloss on, nothing glossed" shows the views without gloss and `gloss.pv.none`
   * (build file "States and edge cases", Preview row); 3D then adds no overlay.
   */
  function inked(mask, box) {
    const d = mask.getContext('2d', { willReadFrequently: true }).getImageData(box.x, box.y, box.w, box.h).data;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 24) return true;
    return false;
  }

  /**
   * «اللمعة فوق التصميم»: the design layer with the editor's tint over the glossed shapes. Takes the design layer, the mask
   * (same size and box), the box (the trim, in layer pixels) and k (layer pixels per pixel on screen). Returns a new canvas
   * the size of the design layer. Why: point 11 (the preview's «اللمعة» tab). LOOK's numbers are screen pixels at the size
   * the card is shown, so the tint is drawn at k.
   */
  function overView(design, mask, box, k) {
    const out = copy(design);
    const w = box.w / k;
    const h = box.h / k;
    out.getContext('2d').drawImage(tint(shape(part(mask, box), ZERO, w, h, k), w, h, k), box.x, box.y, box.w, box.h);
    return out;
  }

  /**
   * «اللمعة بس»: only the glossed shapes, solid violet, nothing else (no artwork, no photo). Takes the mask, the box and k.
   * Returns a new canvas the size of the mask, transparent outside the shapes. Why: point 11; the preview draws it on the
   * product's paper like any design layer.
   */
  function onlyView(mask, box, k) {
    const out = document.createElement('canvas');
    out.width = mask.width;
    out.height = mask.height;
    const w = box.w / k;
    const h = box.h / k;
    out.getContext('2d').drawImage(filled(shape(part(mask, box), ZERO, w, h, k), w, h, k, LOOK.violet), box.x, box.y, box.w, box.h);
    return out;
  }

  /**
   * The raised shine, with no violet (ds-check addendum section 3): a 1 px light rim at (-1, -1) and a 1 px soft shadow at
   * (+1, +1) just outside each glossed shape, so the ink inside keeps 100% of its colours; and, when `centre` is given, a
   * white band at 30 degrees from vertical (leaning right in both languages), 8% of the card's width across, soft edges,
   * 70% white at its core, painted ONLY inside the shapes. Takes the design layer, the mask (same size), the box (the card
   * in layer pixels), k (layer pixels per pixel on screen) and centre (0..1 of the card's width at mid-height, or null for
   * no band). Returns a new canvas the size of the layer. Why: point 11 / point 6. Realistic bakes it with centre 0.58 (g11b);
   * 3D bakes the rim and shadow (centre null) and draws the band as a moving overlay (preview3d.js).
   */
  function shine(design, mask, box, k, centre) {
    const out = copy(design);
    const m = part(mask, box);
    const layer = document.createElement('canvas');
    layer.width = box.w;
    layer.height = box.h;
    const lx = layer.getContext('2d');
    const o = SHINE.edge * k;
    // The shadow: the shape's own alpha, drawn far off the canvas with its shadow brought back (shadow offsets ignore the
    // transform, and drawing the shape itself would put ink on the layer), then the rim at the opposite corner.
    const far = box.w + box.h + 2000;
    lx.save();
    lx.shadowColor = SHINE.shadow;
    lx.shadowBlur = SHINE.blur * k;
    lx.shadowOffsetX = far + o;
    lx.shadowOffsetY = o;
    lx.drawImage(m, -far, 0);
    lx.restore();
    const rim = document.createElement('canvas');
    rim.width = box.w;
    rim.height = box.h;
    const rx = rim.getContext('2d');
    rx.fillStyle = SHINE.rim;
    rx.fillRect(0, 0, box.w, box.h);
    rx.globalCompositeOperation = 'destination-in';
    rx.drawImage(m, -o, -o);
    lx.drawImage(rim, 0, 0);
    lx.globalCompositeOperation = 'destination-out'; // rim and shadow only OUTSIDE the shape: the ink keeps its colours
    lx.drawImage(m, 0, 0);
    lx.globalCompositeOperation = 'source-over';
    const ox = out.getContext('2d');
    ox.drawImage(layer, box.x, box.y);
    if (centre != null) {
      const band = document.createElement('canvas');
      band.width = box.w;
      band.height = box.h;
      const bx = band.getContext('2d');
      const a = (SHINE.bandDeg * Math.PI) / 180;
      const nx = Math.cos(a); // the band's normal (across it); the band itself runs (sin a, -cos a): up and to the right
      const ny = Math.sin(a);
      const hw = (SHINE.bandWidth * box.w) / 2;
      const cx0 = centre * box.w;
      const cy0 = box.h / 2;
      const g = bx.createLinearGradient(cx0 - nx * hw, cy0 - ny * hw, cx0 + nx * hw, cy0 + ny * hw);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, `rgba(255,255,255,${SHINE.bandAlpha})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      bx.fillStyle = g;
      bx.fillRect(0, 0, box.w, box.h);
      bx.globalCompositeOperation = 'destination-in';
      bx.drawImage(m, 0, 0);
      ox.drawImage(band, box.x, box.y);
    }
    return out;
  }

  // ---------- the editor's finish looks (#340, stage F3) ----------

  /** `src` moved by dx, dy css pixels. Takes the canvas, size, k and the move. Returns a canvas. Why: the lift edge is the outline once more, 2 px right and down. */
  function shifted(src, w, h, k, dx, dy) {
    const { cv, cx } = scratch(w, h, k);
    cx.drawImage(src, dx, dy, w, h);
    return cv;
  }
  /** `a` with `b` punched out. Takes two canvases of one size. Returns a canvas. Why: the lift edge shows only OUTSIDE the shape; the pressed-in line is the shape minus itself moved. */
  function minus(a, b, w, h, k) {
    const { cv, cx } = scratch(w, h, k);
    cx.drawImage(a, 0, 0, w, h);
    cx.globalCompositeOperation = 'destination-out';
    cx.drawImage(b, 0, 0, w, h);
    return cv;
  }
  /** The box (css px) of what an all-or-nothing shape holds, or null for an empty one. Why: the size floor goes by the part's shorter side, and a foil's colours run across the part. */
  function inkBox(ink, w, h, k) {
    const d = ink.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, ink.width, ink.height).data;
    let x0 = ink.width;
    let y0 = ink.height;
    let x1 = -1;
    let y1 = -1;
    for (let y = 0, i = 3; y < ink.height; y++) {
      for (let x = 0; x < ink.width; x++, i += 4) {
        if (d[i] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
    }
    return x1 < 0 ? null : { x: x0 / k, y: y0 / k, w: (x1 - x0 + 1) / k, h: (y1 - y0 + 1) / k };
  }

  /**
   * THE ONE ENTRY POINT for drawing a part's finish on the editor's canvas (#340; later the proof and the preview move to it).
   * Takes the context to draw on (scaled by k, as `scratch` makes it: the look is added on top of what it holds), the part's SILHOUETTE (an all-or-nothing alpha shape,
   * css size o.w x o.h at o.k), the pass id ('spotuv', 'raisedgloss', 'raisedfoil-gold', 'hotfoil-white'...) and the options:
   * { w, h, k (required), paper: 'white' | 'cream' | 'kraft' | 'black' (default white), dark (default: paper is black),
   *   px (the part's shorter side on screen; by default read from the shape), floorFlat, floorMark (default: POD_GLOSS.SETTINGS) }.
   * Draws the look and returns { tier: 'flat' | 'full' | 'mark', short, box } (tier 'mark' = the caller may add the finish mark;
   * box in css px) or null for an empty shape or an unknown pass. Needs window.POD_FINISH_MARK (the foil fills).
   *
   * The approved design (ds-check-customer 2.1, "two cues"): the FILL says the material (a clear gloss = the violet hatch of #306,
   * unchanged; a foil = solid metal in its colour), the EDGE says the height (flat = nothing more; raised = the lift edge).
   *  - flat spot UV: today's #306 look, unchanged (white halo, violet outline, tint and 45 degree hatch);
   *  - raised gloss: the same plus the lift edge (the outline once more, 2 px right and down, rgba(23,26,33,.6));
   *  - raised foil: solid metal, the one #4a5160 outline, a light rim just inside the top and left, plus the lift edge;
   *  - hot foil: solid metal, the outline, no lift; on light papers a 1 px pressed-in line inside the top and left;
   *  - holographic: hard rainbow bands; glitter: speckles; white hot foil: white with the thin outline.
   * On the black card the foils carry themselves (no outline), the lift edge turns light (.35 white) and a clear gloss uses the lilac.
   * The size floor (SETTINGS lookFlatUnderPx / markHideUnderPx): under the first only the outline and a flat fill (no hatch, the lift
   * at 1 px, holographic and glitter flat silver); from the second the caller adds the mark.
   */
  function paintFinish(ctx, ink, pass, o) {
    const FM = window.POD_FINISH_MARK;
    const p = FM && FM.parse(pass);
    if (!p || !ink) return null;
    const { w, h, k } = o;
    const paper = o.paper || 'white';
    const dark = o.dark != null ? Boolean(o.dark) : paper === 'black';
    const box = inkBox(ink, w, h, k);
    if (!box) return null;
    const S = (window.POD_GLOSS && window.POD_GLOSS.SETTINGS) || {};
    const floorFlat = o.floorFlat != null ? o.floorFlat : S.lookFlatUnderPx;
    const floorMark = o.floorMark != null ? o.floorMark : S.markHideUnderPx;
    const short = o.px != null ? o.px : Math.min(box.w, box.h);
    const tier = short < floorFlat ? 'flat' : short < floorMark ? 'full' : 'mark';
    const liftBy = tier === 'flat' ? LOOK.liftBySmall : LOOK.liftBy;
    const liftOf = (base) => filled(minus(shifted(base, w, h, k, liftBy, liftBy), base, w, h, k), w, h, k, dark ? LOOK.liftDark : LOOK.lift);
    const out = scratch(w, h, k); // (built on its own canvas: the punching out below must never erase what the caller already drew)
    const x = out.cx;

    if (p.clear) {
      const line = dark ? LOOK.lilac : LOOK.violet;
      const halo = grown(filled(ink, w, h, k, '#ffffff'), w, h, k, LOOK.halo);
      const edge = grown(filled(ink, w, h, k, line), w, h, k, LOOK.outline);
      // (On the black card the white halo is the outermost edge, so the lift is the halo once more, under it: a light crescent.)
      if (p.raised && dark) x.drawImage(liftOf(halo), 0, 0, w, h);
      x.globalAlpha = LOOK.haloAlpha;
      x.drawImage(halo, 0, 0, w, h);
      x.globalAlpha = 1;
      if (p.raised && !dark) x.drawImage(liftOf(edge), 0, 0, w, h);
      x.drawImage(edge, 0, 0, w, h);
      // the shape itself is punched out of the halo and the outline, then the wash and the hatch go in
      x.globalCompositeOperation = 'destination-out';
      x.drawImage(ink, 0, 0, w, h);
      x.globalCompositeOperation = 'source-over';
      const fill = scratch(w, h, k);
      fill.cx.fillStyle = dark ? LOOK.tintDark : LOOK.tint;
      fill.cx.fillRect(0, 0, w, h);
      if (tier !== 'flat') {
        fill.cx.strokeStyle = line;
        fill.cx.lineWidth = LOOK.hatchLine;
        fill.cx.beginPath();
        for (let c = -h; c < w; c += LOOK.hatchStep * Math.SQRT2) { fill.cx.moveTo(c, 0); fill.cx.lineTo(c + h, h); } // 45 degrees, top-left to bottom-right
        fill.cx.stroke();
      }
      fill.cx.globalCompositeOperation = 'destination-in';
      fill.cx.drawImage(ink, 0, 0, w, h);
      x.drawImage(fill.cv, 0, 0, w, h);
    } else {
      const edge = dark ? ink : grown(filled(ink, w, h, k, LOOK.foilLine), w, h, k, LOOK.foilOutline);
      if (p.raised) x.drawImage(liftOf(edge), 0, 0, w, h);
      if (!dark) x.drawImage(edge, 0, 0, w, h);
      const fill = scratch(w, h, k);
      FM.foilFill(fill.cx, p.colour || FM.DEFAULT_COLOUR, box, { flat: tier === 'flat' });
      fill.cx.globalCompositeOperation = 'destination-in';
      fill.cx.drawImage(ink, 0, 0, w, h);
      x.drawImage(fill.cv, 0, 0, w, h);
      if (tier !== 'flat') {
        // the band just inside the top and left edges (the shape minus itself moved 1 px right and down): lit on a raised foil,
        // shaded on a hot foil; a hot foil on the black card is the fill alone
        const inner = () => minus(ink, shifted(ink, w, h, k, 1, 1), w, h, k);
        if (p.raised) x.drawImage(filled(inner(), w, h, k, LOOK.rim), 0, 0, w, h);
        else if (!dark) x.drawImage(filled(inner(), w, h, k, LOOK.press), 0, 0, w, h);
      }
    }
    ctx.drawImage(out.cv, 0, 0, w, h);
    return { tier, short, box };
  }

  window.POD_GLOSS_DRAW = { LOOK, SHINE, ZERO, scratch, trimmed, filled, grown, shape, tint, boxOf, part, copy, inked, overView, onlyView, shine, paintFinish, inkBox };
})();
