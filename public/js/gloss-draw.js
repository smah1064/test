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
  const LOOK = { violet: '#6b2fb3', tint: 'rgba(107,47,179,.16)', hatchStep: 5.5, hatchLine: 1.5, outline: 1.5, halo: 2.5, haloAlpha: 0.95 };
  // The shine (ds-check addendum section 3, copied): rim and shadow are 1 screen px; the band leans 30 degrees from vertical,
  // is 8% of the card's width across and soft (transparent, 70% white at its core, transparent).
  const SHINE = { rim: 'rgba(255,255,255,.9)', shadow: 'rgba(0,0,0,.15)', edge: 1, blur: 0.5, bandDeg: 30, bandWidth: 0.08, bandAlpha: 0.7, bandAt: 0.58 };
  // #306 second sheet, E4/E5 (ds-check-2 §1; pictures b03 and b04a; the build file's tables "Marks on black" and "Shine on black"):
  // the sets for a DARK card (the editor's own test: its ink is white). Settings, not code: the printer's sample may change them.
  //  - LOOK.dark: the tint's lilac, 5.8:1 on black where the violet is 2.2:1 (same sizes). The preview's «اللمعة فوق التصميم» reads it, and so does the
  //    PROOF's (gloss-proof.js, #306 re-check note 7: `data-gp-dark` from the paper's colour, luminance under 0.45). «اللمعة بس» stays solid
  //    LOOK.violet on white in both.
  //  - SHINE.dark: the top-left rim stays; the 15% black shadow vanishes on black, so a pale rim `rimFar` takes its place at the bottom-right;
  //    the band core is 70% white and 10% of the card across (the picture he approved; ds-check-2 asked .55 and 8%); no violet.
  LOOK.dark = { violet: '#b07cf0', tint: 'rgba(176,124,240,.35)' };
  SHINE.dark = { rim: 'rgba(255,255,255,.9)', rimFar: 'rgba(255,255,255,.25)', bandWidth: 0.1, bandAlpha: 0.7 };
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
   * canvas, size, k and `dark` (true on a dark card: the lilac set, E4). Returns a canvas to lay over the artwork. Why: view «اللمعة فوق التصميم» (#306, point 6 "How gloss
   * shows"; same drawing as editor.js glossSilhouette, minus the zoom handling).
   */
  function tint(ink, w, h, k, dark) {
    const L = dark ? { ...LOOK, ...LOOK.dark } : LOOK; // (E4: lilac on a dark card; the proof passes it for a black card since the #306 re-check, note 7)
    const hatch = scratch(w, h, k);
    hatch.cx.fillStyle = L.tint;
    hatch.cx.fillRect(0, 0, w, h);
    hatch.cx.strokeStyle = L.violet;
    hatch.cx.lineWidth = L.hatchLine;
    hatch.cx.beginPath();
    for (let c = -h; c < w; c += L.hatchStep * Math.SQRT2) { hatch.cx.moveTo(c, 0); hatch.cx.lineTo(c + h, h); } // 45 degrees, top-left to bottom-right
    hatch.cx.stroke();
    hatch.cx.globalCompositeOperation = 'destination-in';
    hatch.cx.drawImage(ink, 0, 0, w, h);
    const out = scratch(w, h, k);
    out.cx.globalAlpha = L.haloAlpha;
    out.cx.drawImage(grown(filled(ink, w, h, k, '#ffffff'), w, h, k, L.halo), 0, 0, w, h);
    out.cx.globalAlpha = 1;
    out.cx.drawImage(grown(filled(ink, w, h, k, L.violet), w, h, k, L.outline), 0, 0, w, h);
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
  function overView(design, mask, box, k, dark) {
    const out = copy(design);
    const w = box.w / k;
    const h = box.h / k;
    out.getContext('2d').drawImage(tint(shape(part(mask, box), ZERO, w, h, k), w, h, k, dark), box.x, box.y, box.w, box.h);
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
   * Where the Realistic shine band should fall (#306 re-check, note 4). Takes the mask and the box (the card in layer pixels). Returns a list of
   * { x, y } (0..1 of the box's width and height), one per cluster of glossed shapes: x is the middle of the cluster's ink, y the middle
   * of its height; an empty list when nothing is glossed (the caller then falls back to SHINE.bandAt). Why: handoff point 11 says the glossed
   * parts get the highlight, but a band baked at a fixed 58% of the width could fall on empty paper and leave a glossed name with only its
   * rim. Shapes are grouped by their columns: ink columns closer than 15% of the width are one cluster, so a name (or a row of words) gets
   * one band at its middle and a name on the far left and a logo on the far right each get theirs, never more than four (the nearest
   * clusters are joined). Done on a small copy of the mask (at most 200 columns), so it costs next to nothing.
   */
  function bandCentres(mask, box) {
    const sc = Math.min(1, 200 / box.w);
    const w = Math.max(1, Math.round(box.w * sc));
    const h = Math.max(1, Math.round(box.h * sc));
    const small = document.createElement('canvas');
    small.width = w;
    small.height = h;
    const sx = small.getContext('2d', { willReadFrequently: true });
    sx.drawImage(mask, box.x, box.y, box.w, box.h, 0, 0, w, h);
    const d = sx.getImageData(0, 0, w, h).data;
    const colTop = new Int32Array(w).fill(-1);
    const colBot = new Int32Array(w).fill(-1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 6) { if (colTop[x] < 0) colTop[x] = y; colBot[x] = y; }
    }
    const runs = []; // [x0, x1, top, bottom], the columns with ink, joined while the gap is under 15% of the width
    const gap = Math.max(1, Math.ceil(0.15 * w));
    for (let x = 0; x < w; x++) {
      if (colTop[x] < 0) continue;
      const last = runs[runs.length - 1];
      if (last && x - last[1] <= gap) { last[1] = x; last[2] = Math.min(last[2], colTop[x]); last[3] = Math.max(last[3], colBot[x]); } else runs.push([x, x, colTop[x], colBot[x]]);
    }
    while (runs.length > 4) { // (the two nearest clusters become one)
      let at = 0;
      for (let i = 1; i < runs.length - 1; i++) if (runs[i + 1][0] - runs[i][1] < runs[at + 1][0] - runs[at][1]) at = i;
      const a = runs[at]; const b = runs[at + 1];
      runs.splice(at, 2, [a[0], b[1], Math.min(a[2], b[2]), Math.max(a[3], b[3])]);
    }
    return runs.map((r) => ({ x: (r[0] + r[1] + 1) / 2 / w, y: (r[2] + r[3] + 1) / 2 / h }));
  }

  /**
   * The raised shine, with no violet (ds-check addendum section 3): a 1 px light rim at (-1, -1) and a 1 px soft shadow at
   * (+1, +1) just outside each glossed shape, so the ink inside keeps 100% of its colours; and, when `centre` is given, a
   * white band at 30 degrees from vertical (leaning right in both languages), 8% of the card's width across, soft edges,
   * 70% white at its core, painted ONLY inside the shapes. Takes the design layer, the mask (same size), the box (the card
   * in layer pixels), k (layer pixels per pixel on screen) and centre (0..1 of the card's width at mid-height, or null for
   * no band) and `dark` (true on a dark card: SHINE.dark, E5). Returns a new canvas the size of the layer. Why: point 11 / point 6. Realistic bakes it
   * on the glossed shapes (#306 re-check, note 4): `centre` may also be a list of { x, y } (0..1 of the box, from bandCentres()), one band each, at that
   * point, still 30 degrees from vertical and the same width and strength; a plain number is the old form (that x at mid-height; 0.58 is the fallback, g11b);
   * 3D bakes the rim and shadow (centre null) and draws the band as a moving overlay (preview3d.js).
   */
  function shine(design, mask, box, k, centre, dark) {
    const out = copy(design);
    const SD = dark ? { ...SHINE, ...SHINE.dark } : SHINE; // (E5: on a dark card the shadow is a pale rim and the band is wider)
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
    lx.shadowColor = dark ? SD.rimFar : SHINE.shadow; // (E5: black on black cannot be seen: a pale 25% rim at the bottom-right instead)
    lx.shadowBlur = SHINE.blur * k;
    lx.shadowOffsetX = far + o;
    lx.shadowOffsetY = o;
    lx.drawImage(m, -far, 0);
    lx.restore();
    const rim = document.createElement('canvas');
    rim.width = box.w;
    rim.height = box.h;
    const rx = rim.getContext('2d');
    rx.fillStyle = SD.rim;
    rx.fillRect(0, 0, box.w, box.h);
    rx.globalCompositeOperation = 'destination-in';
    rx.drawImage(m, -o, -o);
    lx.drawImage(rim, 0, 0);
    lx.globalCompositeOperation = 'destination-out'; // rim and shadow only OUTSIDE the shape: the ink keeps its colours
    lx.drawImage(m, 0, 0);
    lx.globalCompositeOperation = 'source-over';
    const ox = out.getContext('2d');
    ox.drawImage(layer, box.x, box.y);
    if (centre != null && !(Array.isArray(centre) && !centre.length)) {
      const band = document.createElement('canvas');
      band.width = box.w;
      band.height = box.h;
      const bx = band.getContext('2d');
      const a = (SHINE.bandDeg * Math.PI) / 180;
      const nx = Math.cos(a); // the band's normal (across it); the band itself runs (sin a, -cos a): up and to the right
      const ny = Math.sin(a);
      const hw = (SD.bandWidth * box.w) / 2;
      for (const c of Array.isArray(centre) ? centre : [{ x: centre, y: 0.5 }]) {
        const cx0 = c.x * box.w;
        const cy0 = c.y * box.h;
        const g = bx.createLinearGradient(cx0 - nx * hw, cy0 - ny * hw, cx0 + nx * hw, cy0 + ny * hw);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.5, `rgba(255,255,255,${SD.bandAlpha})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        bx.fillStyle = g;
        bx.fillRect(0, 0, box.w, box.h);
      }
      bx.globalCompositeOperation = 'destination-in';
      bx.drawImage(m, 0, 0);
      ox.drawImage(band, box.x, box.y);
    }
    return out;
  }

  window.POD_GLOSS_DRAW = { LOOK, SHINE, ZERO, scratch, trimmed, filled, grown, shape, tint, boxOf, part, copy, inked, overView, onlyView, shine, bandCentres };
})();
