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

  // ---------- the preview's look per finish (#340, stage F8a) ----------
  // Management (6 Dec 2026, "Yes and do recommended for all"; his test of 5 Dec: spot UV, raised gloss and raised foil "must show well in
  // editor and in preview"). The numbers are the approved design's (ds-check-customer 8.1, ruling 25, and 9, ruling 29: v3 for light papers,
  // v2 for the black card; docs/uiux/work/2026-12-05-finishes-letterheads-folders/mock/finish-draw.js ST) used as the TARGET, written here in
  // this module's style. All sizes are SCREEN pixels at the size the piece is shown, as LOOK's.
  const ST = {
    sweepWidth: 0.34, sweepMin: 48, // the wide soft light: part of the card's width (and at least this many px)
    bandWidth: 0.08, bandMin: 12, // the narrow bright streak inside it (a foil's is 1.6 times wider)
    glazeDarkFlat: [0.16, 0.05], glazeDarkRaised: [0.24, 0.07], // on the black card: white, brighter toward the light
    sweepDarkFlat: 0.14, sweepDarkRaised: 0.2, bandDarkFlat: 0.45, bandDarkRaised: 0.75,
    foilSweep: 0.55, foilBand: 0.9, foilDark: 'rgba(16,24,40,.16)', // a metal's reflection: light core, dark flanks
    shadowBy: 1.2, // (the black card keeps v2's numbers; light papers use shadowL below)
    rim: 'rgba(255,255,255,.9)', rimBlack: 'rgba(255,255,255,.5)',
    bevelFrom: 20, bevelLitGloss: 'rgba(255,255,255,.75)', bevelLitFoil: 'rgba(255,255,255,.9)', bevelShade: 'rgba(16,24,40,.28)', bevelShadeBlack: 'rgba(0,0,0,.4)',
    lamps: [[-0.42, 0.6], [0, 1], [0.42, 0.6]], // the black card's row of lamps
    holoShine: ['#f4a39a', '#f2cf5b', '#7fd3a0', '#8fa6f5', '#c39af0'], holoPeriod: 30, // `--foil-holo-shine` in finish.css (preview only)
    // v3 (light papers): the sheet falls off from the light to a soft grey (shade()); clear gloss is a deep film with a crisp streak between
    // two dark flanks and a thin twin; raised parts carry a hard shadow; a metal swings from near-white to dark.
    shade: { near: [0.985, 0.985, 0.99], far: [0.8, 0.82, 0.87], reach: 0.78 },
    lampsLight: [[-0.34, 0.8], [0, 1], [0.34, 0.8]],
    sheenFlat: 0.14, sheenRaised: 0.1, sheenReach: 0.6,
    glazeL: '8,14,32', glazeLFlat: [0.12, 0.22], glazeLRaised: [0.2, 0.34],
    sweepL: { flat: 0.16, raised: 0.36 }, streakL: { flat: 0.9, raised: 1 }, flankL: { flat: 0.26, raised: 0.34 }, twinL: 0.55,
    shadowL: 'rgba(12,18,34,.62)', shadowLBy: 1.5, shadowLBlur: 0.5,
    metalBase: { silver: 0.5, gold: 0.1, rosegold: 0.14 }, metalFlank: { silver: 0.5, gold: 0.24, rosegold: 0.28 }, metalSweep: 0.8, metalStreak: 1,
    crispFrom: 400, // a piece drawn this wide (px) or more: the close-up's crisp raised gloss (section 9.1)
    darkCap: SHINE.bandAlpha, // on the black card a clear gloss is never past this much white (the approved bandAlpha)
  };
  /** Which side the light comes from. Takes `light` (0..1 of the card's width, the middle lamp's place). Returns +1 (from the left: lit edge up-left, shadow right and down), 0 (from above) or -1 (from the right). Why: changes at 0.34 and 0.66, so the three stills differ. */
  function lightSide(light) { return light < 0.34 ? 1 : light > 0.66 ? -1 : 0; }

  /** The CSS gradient line for an angle over a box (the line passes the centre; its length reaches the corners). */
  function gradLine(r, deg) {
    const a = (deg * Math.PI) / 180;
    const dx = Math.sin(a);
    const dy = -Math.cos(a);
    const half = (Math.abs(r.w * dx) + Math.abs(r.h * dy)) / 2;
    const cx0 = r.x + r.w / 2;
    const cy0 = r.y + r.h / 2;
    return { x0: cx0 - dx * half, y0: cy0 - dy * half, x1: cx0 + dx * half, y1: cy0 + dy * half, dx, dy, half };
  }

  /**
   * The sheet under the light (light papers only): a soft grey, lightest at the lamp's place, falling along the lean of the streaks, so a
   * highlight on a glossed part has something to be brighter than (ds-check 9, rule 1). Drawn as a dark veil of alpha 1 - m, which over any
   * paper is the same as multiplying it by m, and which leaves what the layer holds under it untouched. Takes the context and
   * { light, card: { x, y, w, h } } in the context's units. Returns nothing.
   */
  function shade(ctx, o) {
    const c = o.card;
    const light = o.light == null ? SHINE.bandAt : o.light;
    const S = ST.shade;
    const a = (SHINE.bandDeg * Math.PI) / 180;
    const nx = Math.cos(a);
    const ny = Math.sin(a);
    const cx0 = c.x + light * c.w;
    const cy0 = c.y + c.h / 2;
    const hw = S.reach * c.w;
    const g = ctx.createLinearGradient(cx0 - nx * hw, cy0 - ny * hw, cx0 + nx * hw, cy0 + ny * hw);
    // (the multiplier per stop, from "near" at the lamp to "far"; the veil's alpha is its complement, in the paper's cool grey)
    const veil = (t) => `rgba(10,16,40,${(1 - (S.far[1] + (S.near[1] - S.far[1]) * t)).toFixed(4)})`;
    [[0, 0], [0.2, 0.28], [0.36, 0.78], [0.5, 1], [0.64, 0.78], [0.8, 0.28], [1, 0]].forEach((q) => g.addColorStop(q[0], veil(q[1])));
    ctx.save();
    ctx.fillStyle = g;
    ctx.fillRect(c.x, c.y, c.w, c.h);
    ctx.restore();
  }

  /** A foil's fill for the preview: a metal away from the light (its middle and dark stops), holographic as a smooth run of five tints sliding with `light`. Takes the context, colour id, the box and `light`. Why: ds-check 9 (the metal is veiled dark away from the lamps; `--foil-holo-shine`). */
  function deepFill(cx, colour, box, light) {
    const FM = window.POD_FINISH_MARK;
    const f = FM.FOILS[colour] || FM.FOILS[FM.DEFAULT_COLOUR];
    if (f.kind === 'metal') {
      cx.save();
      cx.beginPath();
      cx.rect(box.x, box.y, box.w, box.h);
      cx.clip();
      const l = gradLine(box, 135);
      const g = cx.createLinearGradient(l.x0, l.y0, l.x1, l.y1);
      g.addColorStop(0, f.stops[1]);
      g.addColorStop(1, f.stops[2]);
      cx.fillStyle = g;
      cx.fillRect(box.x, box.y, box.w, box.h);
      cx.restore();
    } else if (f.kind === 'holo') {
      cx.save();
      cx.beginPath();
      cx.rect(box.x, box.y, box.w, box.h);
      cx.clip();
      const l = gradLine(box, f.deg);
      const n = ST.holoShine.length;
      const P = ST.holoPeriod;
      const reach = Math.hypot(box.w, box.h) + P * 2;
      const shift = (light * P * 1.5) % P; // one and a half runs as the light goes from 0 to 1
      cx.translate(l.x0, l.y0);
      cx.rotate(Math.atan2(l.dy, l.dx));
      const total = reach + P;
      const g = cx.createLinearGradient(-P - shift, 0, -P - shift + total, 0);
      for (let d = 0, i = 0; d <= total; d += P / n, i++) g.addColorStop(Math.min(1, d / total), ST.holoShine[i % n]);
      cx.fillStyle = g;
      cx.fillRect(-P * 2, -reach, reach + P * 4, reach * 2);
      cx.restore();
    } else FM.foilFill(cx, colour, box, {});
  }

  /** Alpha of a canvas held to at most `max` (0..1). Why: on the black card a clear gloss is white over the card; its parts together never pass the approved band strength. */
  function capAlpha(cv, max) {
    const cx = cv.getContext('2d', { willReadFrequently: true });
    const img = cx.getImageData(0, 0, cv.width, cv.height);
    const d = img.data;
    const top = Math.round(max * 255);
    for (let i = 3; i < d.length; i += 4) if (d[i] > top) d[i] = top;
    cx.putImageData(img, 0, 0);
  }

  /**
   * THE PREVIEW'S LOOK of a part's finish (Realistic; #340 F8a; ds-check-customer 8.1 and 9): what a finished part does in the light, not the
   * editor's legend look (paintFinish). Takes the context to draw on (scaled by k, as `scratch` makes it), the part's SILHOUETTE (all-or-nothing
   * alpha, css size o.w x o.h at o.k: every part of ONE pass together), the pass id and the options { w, h, k (required), paper ('white' | 'cream' |
   * 'kraft' | 'black'), light (0..1 of the card's width, the middle lamp's place; default SHINE.bandAt: Realistic is always drawn with the light
   * at rest, never none), card { x, y, w, h } (the whole piece in css px, in the context's own units; it may reach outside the canvas, as in a
   * close-up; default: the whole canvas) }. Draws the look and returns { box } (css px) or null for an empty shape or an unknown pass.
   * Per finish: flat gloss = film, sheen and streak, NO edge; raised gloss adds a shadow on the far side, a lit rim toward the light and a bevel
   * inside from 20 px; hot foil = flat metal pressed in on the light's side, no shadow; raised foil = metal with shadow or rim; holographic =
   * five tints that slide with the light; glitter = grains lighting one by one; white = flat. A piece drawn card.w >= 400 px wide gets the
   * close-up's crisp raised gloss (section 9.1). On the black card the clear glosses never pass bandAlpha 0.7 of white. The print under it is
   * drawn by the caller; dark ink stays dark (the film is a veil, never a lightening).
   */
  function still(ctx, ink, pass, o) {
    const FM = window.POD_FINISH_MARK;
    const p = FM && FM.parse(pass);
    if (!p || !ink) return null;
    const { w, h, k } = o;
    const paper = o.paper || 'white';
    const dark = paper === 'black';
    const light = o.light == null ? SHINE.bandAt : o.light;
    const box = inkBox(ink, w, h, k);
    if (!box) return null;
    const card = o.card || { x: 0, y: 0, w, h };
    const out = scratch(w, h, k);
    const x = out.cx;
    const put = (cv) => x.drawImage(cv, 0, 0, w, h);
    const inInk = (s) => { s.cx.globalCompositeOperation = 'destination-in'; s.cx.drawImage(ink, 0, 0, w, h); s.cx.globalCompositeOperation = 'source-over'; return s.cv; };
    const big = Math.min(box.w, box.h) >= ST.bevelFrom;
    const crisp = !dark && p.clear && p.raised && card.w >= ST.crispFrom;
    if (crisp) put(filled(minus(grown(ink, w, h, k, 0.8), ink, w, h, k), w, h, k, 'rgba(10,16,32,.55)'));
    const side = lightSide(light);
    const by = dark ? ST.shadowBy : ST.shadowLBy * (crisp ? 1.4 : 1);
    const sh = { x: side * by, y: side ? 1 : by };
    const lit = { x: -side, y: -1 };
    const f = p.clear ? null : FM.FOILS[p.colour || FM.DEFAULT_COLOUR];

    // 1. the body
    if (p.clear) {
      const a = dark ? (p.raised ? ST.glazeDarkRaised : ST.glazeDarkFlat) : p.raised ? ST.glazeLRaised : ST.glazeLFlat;
      const tone = dark ? '255,255,255' : ST.glazeL;
      const l = gradLine(box, side < 0 ? 225 : 135); // from the corner that faces the light to the far one
      const s = scratch(w, h, k);
      const g = s.cx.createLinearGradient(l.x0, l.y0, l.x1, l.y1);
      g.addColorStop(0, `rgba(${tone},${a[0]})`);
      g.addColorStop(1, `rgba(${tone},${a[1]})`);
      s.cx.fillStyle = g;
      s.cx.fillRect(0, 0, w, h);
      if (!dark) {
        const g2 = s.cx.createLinearGradient(l.x0, l.y0, l.x1, l.y1);
        g2.addColorStop(0, `rgba(255,255,255,${p.raised ? ST.sheenRaised : ST.sheenFlat})`);
        g2.addColorStop(ST.sheenReach, 'rgba(255,255,255,0)');
        s.cx.fillStyle = g2;
        s.cx.fillRect(0, 0, w, h);
      }
      put(inInk(s));
    } else {
      if (paper === 'kraft') put(grown(filled(ink, w, h, k, LOOK.foilLine), w, h, k, LOOK.foilOutline)); // (kraft keeps the editor's outline: gold is 1.08 : 1 against it)
      const s = scratch(w, h, k);
      deepFill(s.cx, p.colour || FM.DEFAULT_COLOUR, box, light);
      const veil = !dark && f.kind === 'metal' ? ST.metalBase[p.colour || FM.DEFAULT_COLOUR] : 0; // the metal away from the lamps is dark
      if (veil) { s.cx.fillStyle = `rgba(20,26,40,${veil})`; s.cx.fillRect(0, 0, w, h); }
      put(inInk(s));
      if (!p.raised && !dark) put(filled(minus(ink, shifted(ink, w, h, k, -lit.x, -lit.y), w, h, k), w, h, k, LOOK.press)); // hot foil: pressed in on the light's side
    }

    // 2. raised: an edge that faces the light, a shadow on the far side
    if (p.raised) {
      const s = scratch(w, h, k);
      if (!dark) {
        s.cx.save();
        s.cx.shadowColor = crisp ? 'rgba(10,16,32,.9)' : ST.shadowL;
        s.cx.shadowBlur = crisp ? 0 : ST.shadowLBlur * k;
        s.cx.shadowOffsetX = (w + 2000 + sh.x) * k; // (shadow offsets ignore the transform: the shape is drawn far off the canvas and its shadow brought back)
        s.cx.shadowOffsetY = sh.y * k;
        s.cx.drawImage(ink, -(w + 2000), 0, w, h);
        s.cx.restore();
      }
      s.cx.drawImage(filled(shifted(ink, w, h, k, lit.x, lit.y), w, h, k, dark ? ST.rimBlack : ST.rim), 0, 0, w, h);
      s.cx.globalCompositeOperation = 'destination-out';
      s.cx.drawImage(ink, 0, 0, w, h);
      put(s.cv);
      if (big) {
        put(filled(minus(ink, shifted(ink, w, h, k, lit.x, lit.y), w, h, k), w, h, k, dark ? ST.bevelShadeBlack : ST.bevelShade));
        put(filled(minus(ink, shifted(ink, w, h, k, -lit.x, -lit.y), w, h, k), w, h, k, p.clear ? ST.bevelLitGloss : ST.bevelLitFoil));
      }
    }

    // 3. the light: a row of lamps, each a wide soft sweep with the narrow streak in its middle
    const a = (SHINE.bandDeg * Math.PI) / 180;
    const nx = Math.cos(a);
    const ny = Math.sin(a);
    const cy0 = card.y + card.h / 2;
    (dark ? ST.lamps : ST.lampsLight).forEach((lamp) => {
      const cx0 = card.x + (light + lamp[0]) * card.w;
      const P = lamp[1];
      const along = (hw, stops, off) => {
        const s = scratch(w, h, k);
        const ox2 = cx0 + nx * (off || 0);
        const oy2 = cy0 + ny * (off || 0);
        const g = s.cx.createLinearGradient(ox2 - nx * hw, oy2 - ny * hw, ox2 + nx * hw, oy2 + ny * hw);
        stops.forEach((q) => g.addColorStop(q[0], q[1]));
        s.cx.fillStyle = g;
        s.cx.globalAlpha = P;
        s.cx.fillRect(0, 0, w, h);
        s.cx.globalAlpha = 1;
        return s;
      };
      const hwS = Math.max(ST.sweepMin, ST.sweepWidth * card.w) / 2;
      const hwB = (Math.max(ST.bandMin, ST.bandWidth * card.w) / 2) * (p.clear ? 1 : 1.6);
      const metal = f && f.kind === 'metal';
      const tone = metal ? f.stops[0] : '#ffffff';
      const rgb = [1, 3, 5].map((i) => parseInt(tone.slice(i, i + 2), 16)).join(',');
      const c = (al) => `rgba(${rgb},${al})`;
      const crispP = (al) => [[0, c(0)], [0.2, c(al * 0.4)], [0.35, c(al)], [0.65, c(al)], [0.8, c(al * 0.4)], [1, c(0)]];
      if (p.clear && !dark) {
        // clear gloss on a light paper: dark flanks, a soft sweep, a crisp near-white streak and a thin twin beside it
        const kind = p.raised ? 'raised' : 'flat';
        const dk0 = 'rgba(12,18,34,0)';
        const dkA = `rgba(12,18,34,${ST.flankL[kind]})`;
        put(inInk(along(hwS * 0.75, [[0, dk0], [0.16, dkA], [0.34, dk0], [0.66, dk0], [0.84, dkA], [1, dk0]])));
        if (crisp) {
          const hard = (al) => [[0, 'rgba(228,236,255,0)'], [0.27, 'rgba(228,236,255,0)'], [0.29, `rgba(228,236,255,${al})`], [0.71, `rgba(228,236,255,${al})`], [0.73, 'rgba(228,236,255,0)'], [1, 'rgba(228,236,255,0)']];
          if (lamp[0] === 0) {
            // one hard band through the word itself (a close-up shows one part: the band crosses it where `light` says, 25 to 75% along)
            const bx = box.x + (0.25 + 0.5 * light) * box.w;
            const byy = box.y + box.h / 2;
            const off = (bx - cx0) * nx + (byy - cy0) * ny;
            put(inInk(along(hwS * 0.6, [[0, c(0)], [0.5, c(0.12)], [1, c(0)]], off)));
            // the band's body is a steel tint of the ink (the letters stay darker than the paper); white is only a thin glint line
            const steel = (al) => [[0, 'rgba(110,132,176,0)'], [0.2, 'rgba(110,132,176,0)'], [0.22, `rgba(110,132,176,${al})`], [0.78, `rgba(110,132,176,${al})`], [0.8, 'rgba(110,132,176,0)'], [1, 'rgba(110,132,176,0)']];
            put(inInk(along(hwB * 2.2, steel(0.55), off)));
            put(inInk(along(hwB * 0.2, hard(0.95), off - hwB * 0.2)));
            put(inInk(along(hwB * 0.1, hard(0.8), off + hwB * 0.9)));
          }
        } else {
          put(inInk(along(hwS, [[0, c(0)], [0.5, c(ST.sweepL[kind])], [1, c(0)]])));
          put(inInk(along(hwB * (p.raised ? 1.7 : 1.15), crispP(ST.streakL[kind]))));
          put(inInk(along(hwB * 0.35, crispP(ST.streakL[kind] * ST.twinL), hwB * 1.9)));
        }
      } else if (p.clear) {
        const sw = dark ? (p.raised ? ST.sweepDarkRaised : ST.sweepDarkFlat) : p.raised ? 0.42 : 0.3;
        const bd = dark ? (p.raised ? ST.bandDarkRaised : ST.bandDarkFlat) : p.raised ? 0.65 : 0.6;
        put(inInk(along(hwS, [[0, c(0)], [0.5, c(sw)], [1, c(0)]])));
        put(inInk(along(hwB, [[0, c(0)], [0.5, c(bd)], [1, c(0)]])));
      } else {
        const strong = !dark && metal; // a metal on a light paper swings from near-white to dark
        const flankA = strong ? `rgba(14,20,34,${ST.metalFlank[p.colour]})` : ST.foilDark;
        const dk = flankA.replace(/[\d.]+\)$/, '0)');
        if (f.kind !== 'flat') put(inInk(along(hwS * 1.5, [[0, dk], [0.2, flankA], [0.36, dk], [0.64, dk], [0.8, flankA], [1, dk]])));
        put(inInk(along(hwS, [[0, c(0)], [0.5, c(f.kind === 'flat' ? 0 : strong ? ST.metalSweep : ST.foilSweep)], [1, c(0)]])));
        const s = strong ? along(hwB * 1.15, crispP(ST.metalStreak)) : along(hwB, [[0, c(0)], [0.5, c(f.kind === 'flat' ? 0 : metal ? ST.foilBand : 0.6)], [1, c(0)]]);
        if (f.kind === 'glitter') {
          s.cx.fillStyle = '#ffffff';
          for (let ty = box.y; ty < box.y + box.h; ty += f.tile) {
            for (let tx = box.x; tx < box.x + box.w; tx += f.tile) {
              f.light.forEach((q, i) => {
                const d = Math.abs((tx + q[0] - cx0) * nx + (ty + q[1] - cy0) * ny);
                if (d < hwS * (0.5 + 0.25 * (i % 3))) s.cx.fillRect(tx + q[0] - 0.5, ty + q[1] - 0.5, 2, 2);
              });
            }
          }
        }
        put(inInk(s));
      }
    });
    if (dark && p.clear) capAlpha(out.cv, ST.darkCap); // (the clear gloss on black: clear, not silver; never past bandAlpha)
    ctx.drawImage(out.cv, 0, 0, w, h);
    return { box };
  }

  window.POD_GLOSS_DRAW = { LOOK, SHINE, ZERO, scratch, trimmed, filled, grown, shape, tint, boxOf, part, copy, inked, overView, onlyView, shine, paintFinish, inkBox, ST, still, shade, lightSide, capAlpha };
})();
