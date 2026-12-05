/*
 * #340, finishes on letterheads and folders: the ONE script that draws a finish (window.FINISH_DRAW).
 * Mock only (docs/uiux/work/2026-12-05-finishes-letterheads-folders/mock/). Owner: the customer's side, Lot A (prefix fa-).
 * Every other lot and the dashboard link this file; nobody copies or redraws a look. Ask Lot A for a change.
 *
 * It follows ds-check-customer.md section 2 ("two cues"): the FILL says the material (clear gloss = the approved violet hatch;
 * foil = solid metal of its colour), the EDGE says the height (flat = nothing; raised = the lift edge at the lower right).
 * The numbers of the clear look are today's (public/js/editor.js GLOSS_LOOK, public/js/gloss-draw.js LOOK and SHINE), unchanged.
 *
 * A part is given as a MASK: a canvas whose alpha is the part's shape (glyphs, a logo's solid pixels, a rectangle), drawn at
 * `k` canvas pixels per screen pixel. That is how today's editor, preview, proof and printer's mask already work.
 *
 *   FINISH_DRAW.paint(ctx, mask, passId, { paper, k, x, y })    the editor look (both layers), the proof's "finishes only" and
 *                                                               "finishes over the artwork", a cart thumbnail
 *   FINISH_DRAW.still(ctx, mask, passId, { paper, k, x, y, light, card })   the preview look (Realistic, one 3D still)
 *   FINISH_DRAW.maskPicture(mask, { size, k })                  the printer's mask as a small picture (black on white): dashboard
 *   FINISH_DRAW.mark(passId, { on })  /  markHtml()  /  markOn(ctx, x, y, passId, { paper })      the 16 px finish mark
 *   FINISH_DRAW.cssFill(colourId)                               the foil's fill as a CSS background (the same as the token)
 *   FINISH_DRAW.band(ctx, x, y, w, h, { paper })                the "no finishes here" hatch
 *   FINISH_DRAW.wordMask(text, { font, k, rtl })  /  shapeMask(w, h, k, draw)      masks for sheets and frames
 *   FINISH_DRAW.sample(passId | 'plain', { ... })               a ready canvas: one word or shape in one pass on one paper
 *
 * Needs nothing else. Runs nothing by itself. Browser APIs: canvas 2D only (drawImage, globalCompositeOperation,
 * createLinearGradient, getImageData, shadowBlur), read in today's vendored code (gloss-draw.js uses the same calls).
 * Context7 could not be reached from this session (proxy 403), so no library documentation was consulted.
 */
(function (root) {
  'use strict';

  // ---------- the numbers (screen pixels at the size the thing is shown) ----------
  const LOOK = {
    // clear gloss, light papers: today's approved look (editor.js 5192)
    violet: '#6b2fb3', tint: 'rgba(107,47,179,.16)', hatchStep: 5.5, hatchLine: 1.5, outline: 1.5, halo: 2.5, haloAlpha: 0.95,
    // clear gloss on a dark paper: approved on #306, sheet 2 (ds-check-2.md section 1)
    lilac: '#b07cf0', tintDark: 'rgba(176,124,240,.35)',
    // foil on light papers: one outline colour for every metal (ds-check-customer 2.3), none on the black card
    foilLine: '#4a5160', foilOutline: 1.5,
    // raised = the lift edge: the shape's outline once more, 2 px right and 2 px down, under the shape (ds-check-customer 2.1)
    // (on the black card .35: 3.21 : 1 on the card and still told from the halo and from a foil; ds-check-customer 7.2 A2)
    lift: 'rgba(23,26,33,.6)', liftDark: 'rgba(255,255,255,.35)', liftBy: 2, liftBySmall: 1,
    // hot foil is the fill to its edge with one 1 px shade just inside the top and left edges (light papers only; nothing on
    // the black card); raised foil has a light rim in the very same band (ds-check-customer 7.2 A9)
    press: 'rgba(23,26,33,.35)', rim: 'rgba(255,255,255,.9)',
    // the size floor (ds-check-customer 2.1): by the part's shorter side on screen
    floorFlat: 12, floorMark: 28, mark: 8,
    // the "no finishes here" band: today's hatch (editor.js 5511); alpha .9 on cream and kraft is proposed (ds-check 2.3 point 4)
    band: 'rgba(70,74,82,.6)', bandStrong: 'rgba(70,74,82,.9)', bandDark: 'rgba(255,255,255,.8)', bandStep: 6
  };
  // the preview's shine: today's values (gloss-draw.js SHINE). On the black card the band is .70, the ceiling: the .55 cap was
  // withdrawn on #306 as too faint (ds-consistency-2 row 7; ds-check-customer 7.3 F4). bandAt: where the band rests (Realistic).
  const SHINE = { rim: 'rgba(255,255,255,.9)', shadow: 'rgba(0,0,0,.15)', rimDark: 'rgba(255,255,255,.25)', edge: 1, blur: 0.5, bandDeg: 30, bandWidth: 0.08, bandAlpha: 0.7, bandAlphaFlat: 0.45, bandAlphaDark: 0.7, bandAt: 0.58,
    // (ds-check-customer 7.7.5 point 3) on the black card a clear gloss keeps a faint sheen over its whole shape, so a part the
    // band does not cross is still seen: white .10 on the card is 1.3 : 1, far under the band and under any foil
    sheenDark: 'rgba(255,255,255,.10)' };

  const PAPERS = {
    white: { id: 'white', hex: '#ffffff', dark: false },
    cream: { id: 'cream', hex: '#efe6d2', dark: false },
    // previewLine: in the preview a foil on kraft keeps the editor's 1.5 px outline (gold is 1.08 : 1 and rose gold 1.01 : 1
    // against kraft: without it a hot foil word holds only by its 1 px shade; ds-check-customer 7.7.5 point 3)
    kraft: { id: 'kraft', hex: '#c8a77a', dark: false, previewLine: true },
    black: { id: 'black', hex: '#1d1d1d', dark: true } // --card-black (src/products.js 1073-1076)
  };

  // The six foil colours, all from values already in the code (ds-check-customer 2.2). The CSS tokens in finish.css are these.
  const FOILS = {
    gold: { token: '--foil-gold', kind: 'metal', stops: ['#f7d774', '#d4af37', '#b8860b'] },
    silver: { token: '--foil-silver', kind: 'metal', stops: ['#eef1f6', '#bfc4ca', '#aeb4bb'] },
    rosegold: { token: '--foil-rose', kind: 'metal', stops: ['#fde4e1', '#d8a08c', '#cf8f7a'] },
    holo: { token: '--foil-holo', kind: 'holo', deg: 60, step: 3, bands: ['#fde4e1', '#bfc4ca', '#fff1c2', '#bfc4ca', '#dcf3e4', '#bfc4ca', '#e7ecff', '#bfc4ca', '#f3e8ff', '#bfc4ca'], small: '#bfc4ca' },
    glitter: { token: '--foil-glitter', kind: 'glitter', base: '#bfc4ca', tile: 8, light: [[1, 1], [5, 0], [3, 4], [7, 5], [0, 6]], dark: [[4, 2], [6, 7], [2, 3], [7, 2]], darkHex: '#5b6170', small: '#bfc4ca' },
    white: { token: '--foil-white', kind: 'flat', hex: '#ffffff' }
  };
  const FINISHES = {
    spotuv: { id: 'spotuv', clear: true, raised: false, colours: null },
    raisedgloss: { id: 'raisedgloss', clear: true, raised: true, colours: null },
    raisedfoil: { id: 'raisedfoil', clear: false, raised: true, colours: ['gold', 'silver', 'rosegold', 'holo', 'glitter'] },
    hotfoil: { id: 'hotfoil', clear: false, raised: false, colours: ['gold', 'silver', 'rosegold', 'holo', 'glitter', 'white'] }
  };
  // The thirteen passes, in the names file's order (names.md section 3): the list never jumps.
  const PASSES = ['spotuv', 'raisedgloss'];
  ['raisedfoil', 'hotfoil'].forEach((f) => FINISHES[f].colours.forEach((c) => PASSES.push(f + '-' + c)));

  /** What a pass id means. Takes 'hotfoil-gold'. Returns { id, finish, colour, clear, raised } or null. */
  function passOf(id) {
    const [f, c] = String(id || '').split('-');
    const fin = FINISHES[f];
    if (!fin) return null;
    if (fin.clear ? c : !(fin.colours.indexOf(c) >= 0)) return null;
    return { id: fin.clear ? f : f + '-' + c, finish: f, colour: c || null, clear: fin.clear, raised: fin.raised };
  }

  // ---------- small canvas helpers (the same idea as gloss-draw.js: build the look in layers) ----------
  function scratch(w, h, k) {
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.ceil(w * k - 1e-6));
    cv.height = Math.max(1, Math.ceil(h * k - 1e-6));
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.scale(k, k);
    return { cv, cx };
  }
  /** The mask on a padded canvas, all-or-nothing (alpha above 24, as the editor), with the box of what it holds (screen px). */
  function hard(mask, w, h, k, pad) {
    const { cv, cx } = scratch(w, h, k);
    cx.drawImage(mask, pad, pad, mask.width / k, mask.height / k);
    const img = cx.getImageData(0, 0, cv.width, cv.height);
    const d = img.data;
    let x0 = cv.width, y0 = cv.height, x1 = -1, y1 = -1;
    for (let y = 0, i = 3; y < cv.height; y++) {
      for (let x = 0; x < cv.width; x++, i += 4) {
        const on = d[i] > 24;
        d[i - 3] = d[i - 2] = d[i - 1] = 0;
        d[i] = on ? 255 : 0;
        if (on) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
    }
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.putImageData(img, 0, 0);
    cx.setTransform(k, 0, 0, k, 0, 0);
    const box = x1 < 0 ? null : { x: x0 / k, y: y0 / k, w: (x1 - x0 + 1) / k, h: (y1 - y0 + 1) / k };
    return { cv, box };
  }
  function filled(ink, w, h, k, color) {
    const { cv, cx } = scratch(w, h, k);
    cx.fillStyle = color;
    cx.fillRect(0, 0, w, h);
    cx.globalCompositeOperation = 'destination-in';
    cx.drawImage(ink, 0, 0, w, h);
    return cv;
  }
  function grown(src, w, h, k, r) {
    const { cv, cx } = scratch(w, h, k);
    for (let i = 0; i < 16; i++) cx.drawImage(src, r * Math.cos((i * Math.PI) / 8), r * Math.sin((i * Math.PI) / 8), w, h);
    cx.drawImage(src, 0, 0, w, h);
    return cv;
  }
  function shifted(src, w, h, k, dx, dy) {
    const { cv, cx } = scratch(w, h, k);
    cx.drawImage(src, dx, dy, w, h);
    return cv;
  }
  /** a with b punched out. */
  function minus(a, b, w, h, k) {
    const { cv, cx } = scratch(w, h, k);
    cx.drawImage(a, 0, 0, w, h);
    cx.globalCompositeOperation = 'destination-out';
    cx.drawImage(b, 0, 0, w, h);
    return cv;
  }
  // ---------- the foil fills ----------
  /** The CSS gradient line for an angle over a box (the CSS rule: the line passes the centre, its length reaches the corners). */
  function gradLine(r, deg) {
    const a = (deg * Math.PI) / 180;
    const dx = Math.sin(a), dy = -Math.cos(a);
    const half = (Math.abs(r.w * dx) + Math.abs(r.h * dy)) / 2;
    const cx0 = r.x + r.w / 2, cy0 = r.y + r.h / 2;
    return { x0: cx0 - dx * half, y0: cy0 - dy * half, x1: cx0 + dx * half, y1: cy0 + dy * half, dx, dy, half, cx0, cy0 };
  }
  /**
   * Fills the box r (screen px, in the context's own units) with a foil. o.flat: the under-12-px form (one flat tone);
   * o.shift: holographic's bands moved along their run (px) for the preview; o.deep: the metal away from the light (preview).
   */
  function foilFill(cx, colour, r, o) {
    o = o || {};
    const f = FOILS[colour] || FOILS.gold;
    cx.save();
    cx.beginPath();
    cx.rect(r.x, r.y, r.w, r.h);
    cx.clip();
    if (f.kind === 'flat') {
      cx.fillStyle = f.hex;
      cx.fillRect(r.x, r.y, r.w, r.h);
    } else if (f.kind === 'metal') {
      if (o.flat) cx.fillStyle = f.stops[1];
      else {
        const l = gradLine(r, 135);
        const g = cx.createLinearGradient(l.x0, l.y0, l.x1, l.y1);
        if (o.deep) { g.addColorStop(0, f.stops[1]); g.addColorStop(1, f.stops[2]); }
        else { g.addColorStop(0, f.stops[0]); g.addColorStop(0.5, f.stops[1]); g.addColorStop(1, f.stops[2]); }
        cx.fillStyle = g;
      }
      cx.fillRect(r.x, r.y, r.w, r.h);
    } else if (f.kind === 'holo') {
      if (o.flat) { cx.fillStyle = f.small; cx.fillRect(r.x, r.y, r.w, r.h); }
      else {
        const l = gradLine(r, f.deg);
        const period = f.step * f.bands.length;
        const reach = Math.hypot(r.w, r.h);
        cx.translate(l.x0, l.y0);
        cx.rotate(Math.atan2(l.dy, l.dx));
        const shift = (((o.shift || 0) % period) + period) % period;
        for (let x = -period - shift, i = 0; x < l.half * 2 + period; x += f.step, i++) {
          cx.fillStyle = f.bands[i % f.bands.length];
          cx.fillRect(x, -reach, f.step + 0.05, reach * 2);
        }
      }
    } else if (f.kind === 'glitter') {
      cx.fillStyle = f.base;
      cx.fillRect(r.x, r.y, r.w, r.h);
      if (!o.flat) {
        for (let ty = r.y; ty < r.y + r.h; ty += f.tile) {
          for (let tx = r.x; tx < r.x + r.w; tx += f.tile) {
            cx.fillStyle = '#ffffff';
            f.light.forEach((p) => cx.fillRect(tx + p[0], ty + p[1], 1, 1));
            cx.fillStyle = f.darkHex;
            f.dark.forEach((p) => cx.fillRect(tx + p[0], ty + p[1], 1, 1));
          }
        }
      }
    }
    cx.restore();
  }
  /** The same fill as a CSS background value. Takes a colour id. Returns the string the token in finish.css holds. */
  function cssFill(colour) {
    const f = FOILS[colour];
    if (!f) return 'none';
    if (f.kind === 'flat') return f.hex;
    if (f.kind === 'metal') return 'linear-gradient(135deg, ' + f.stops[0] + ', ' + f.stops[1] + ' 50%, ' + f.stops[2] + ')';
    if (f.kind === 'holo') return 'repeating-linear-gradient(' + f.deg + 'deg, ' + f.bands.map((c, i) => c + ' ' + i * f.step + 'px ' + (i + 1) * f.step + 'px').join(', ') + ')';
    const dots = f.light.map((p) => "<rect x='" + p[0] + "' y='" + p[1] + "' width='1' height='1' fill='%23ffffff'/>").join('') +
      f.dark.map((p) => "<rect x='" + p[0] + "' y='" + p[1] + "' width='1' height='1' fill='%23" + f.darkHex.slice(1) + "'/>").join('');
    return 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'' + f.tile + '\' height=\'' + f.tile + '\'%3E' +
      dots.replace(/</g, '%3C').replace(/>/g, '%3E') + '%3C/svg%3E") 0 0 / ' + f.tile + 'px ' + f.tile + 'px, ' + f.base;
  }

  // ---------- the 16 px mark ----------
  const SPARKLE = [[0, -4.6], [1.06, -1.06], [4.6, 0], [1.06, 1.06], [0, 4.6], [-1.06, 1.06], [-4.6, 0], [-1.06, -1.06]];
  /**
   * The mark on a canvas, centred at x, y (the context's own units = screen px). Glyph = material (sparkle: clear; dot: foil),
   * disc = height (ring only: flat; a crescent at the lower right: raised). o.paper: the lift is light on the black card.
   */
  function markOn(ctx, x, y, passId, o) {
    o = o || {};
    const p = passOf(passId);
    if (!p) return;
    const dark = (PAPERS[o.paper] || PAPERS.white).dark;
    const r = LOOK.mark;
    ctx.save();
    ctx.translate(x, y);
    if (p.raised) {
      ctx.beginPath();
      ctx.arc(LOOK.liftBy, LOOK.liftBy, r, 0, Math.PI * 2);
      ctx.fillStyle = dark ? LOOK.liftDark : LOOK.lift;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, r - 0.75, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = p.clear ? LOOK.violet : LOOK.foilLine;
    ctx.stroke();
    if (p.clear) {
      ctx.beginPath();
      SPARKLE.forEach((q, i) => ctx[i ? 'lineTo' : 'moveTo'](q[0], q[1]));
      ctx.closePath();
      ctx.fillStyle = LOOK.violet;
      ctx.fill();
    } else {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.clip();
      foilFill(ctx, p.colour, { x: -4, y: -4, w: 8, h: 8 });
      ctx.restore();
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.lineWidth = 1;
      ctx.strokeStyle = LOOK.foilLine;
      ctx.stroke();
    }
    ctx.restore();
  }
  /** The mark for a page: one element drawn by finish.css. Takes a pass id; o.on = 'black' on the black card. Returns HTML. */
  function markHtml(passId, o) {
    const p = passOf(passId);
    if (!p) return '';
    // (An <i>, not a <span>: the site has rules such as `.layers li span` that would stretch and clip a span.)
    return '<i class="finish-mark' + (o && o.on === 'black' ? ' on-black' : '') + '" data-pass="' + p.id + '" aria-hidden="true"></i>';
  }
  function mark(passId, o) {
    const t = document.createElement('template');
    t.innerHTML = markHtml(passId, o);
    return t.content.firstChild;
  }

  // ---------- the editor look ----------
  /**
   * Paints one part in one pass. ctx: the target (its units are screen px: scale it by k first on a high-density canvas).
   * mask: the part's shape (alpha), k pixels per screen px. o: { paper: 'white' | 'cream' | 'kraft' | 'black', k, x, y (where
   * the mask's top-left goes), short (the part's shorter side on screen, if the caller knows better than the mask's box),
   * mark: false to leave the mark out }. The print under a clear gloss is the caller's (draw it first); a foil hides it.
   * Returns { tier: 'flat' | 'full' | 'mark', box } (box in the target's units).
   */
  function paint(ctx, mask, passId, o) {
    o = o || {};
    const p = passOf(passId);
    if (!p || !mask) return null;
    const k = o.k || 1;
    const paper = PAPERS[o.paper] || PAPERS.white;
    const dark = paper.dark;
    const pad = 12;
    const w = mask.width / k + pad * 2, h = mask.height / k + pad * 2;
    const src = hard(mask, w, h, k, pad);
    const ink = src.cv;
    if (!src.box) return null;
    const short = o.short != null ? o.short : Math.min(src.box.w, src.box.h);
    const tier = short < LOOK.floorFlat ? 'flat' : short < LOOK.floorMark ? 'full' : 'mark';
    const out = scratch(w, h, k);
    const x = out.cx;
    const liftBy = tier === 'flat' ? LOOK.liftBySmall : LOOK.liftBy;
    const liftOf = (base) => filled(minus(shifted(base, w, h, k, liftBy, liftBy), base, w, h, k), w, h, k, dark ? LOOK.liftDark : LOOK.lift);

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
        for (let c = -h; c < w; c += LOOK.hatchStep * Math.SQRT2) { fill.cx.moveTo(c, 0); fill.cx.lineTo(c + h, h); }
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
      foilFill(fill.cx, p.colour, src.box, { flat: tier === 'flat' });
      fill.cx.globalCompositeOperation = 'destination-in';
      fill.cx.drawImage(ink, 0, 0, w, h);
      x.drawImage(fill.cv, 0, 0, w, h);
      if (tier !== 'flat') {
        // the band just inside the top and left edges (the shape minus itself moved 1 px right and down): lit on a raised
        // foil, shaded on a hot foil; a hot foil on the black card is the fill alone
        const inner = () => minus(ink, shifted(ink, w, h, k, 1, 1), w, h, k);
        if (p.raised) x.drawImage(filled(inner(), w, h, k, LOOK.rim), 0, 0, w, h);
        else if (!dark) x.drawImage(filled(inner(), w, h, k, LOOK.press), 0, 0, w, h);
      }
    }
    if (tier === 'mark' && o.mark !== false) markOn(x, src.box.x, src.box.y, p.id, { paper: paper.id });
    const ox = o.x || 0, oy = o.y || 0;
    ctx.drawImage(out.cv, ox - pad, oy - pad, w, h);
    return { tier, short, box: { x: ox + src.box.x - pad, y: oy + src.box.y - pad, w: src.box.w, h: src.box.h } };
  }

  // ---------- the preview look (Realistic, one still of 3D) ----------
  // ds-check-customer 8.1 (ruling 25/27): `light` is the middle lamp's place at mid-height of the piece; the streaks lean 30 deg,
  // so at the head of a sheet they sit further along and at the foot further back; the side the light comes from changes at 0.34 and 0.66.
  // o: { paper, k, x, y, light, card: { x, y, w, h } }. Clear gloss keeps the print (the caller draws it first).
  const ST = {
    sweepWidth: 0.34, sweepMin: 48,          // the wide soft light: part of the card's width (and at least this many px)
    bandWidth: 0.08, bandMin: 12,            // the narrow bright streak inside it (today's band)
    glaze: '31,42,68',                       // clear gloss on light papers: the print's ink tone, as a wet film
    glazeFlat: [0.05, 0.13], glazeRaised: [0.08, 0.18],
    glazeDarkFlat: [0.16, 0.05], glazeDarkRaised: [0.24, 0.07],   // on the black card: white, brighter toward the light
    sweepFlat: 0.30, sweepRaised: 0.42, sweepDarkFlat: 0.14, sweepDarkRaised: 0.20,
    bandFlat: 0.6, bandRaised: 0.65, bandDarkFlat: 0.45, bandDarkRaised: 0.75,
    foilSweep: 0.55, foilBand: 0.9, foilDark: 'rgba(16,24,40,.16)',   // a metal's reflection: light core, dark flanks
    shadow: 'rgba(16,24,40,.38)', shadowBy: 1.2, shadowBlur: 0.6,
    rim: 'rgba(255,255,255,.9)', rimBlack: 'rgba(255,255,255,.5)',
    bevelFrom: 20, bevelLitGloss: 'rgba(255,255,255,.75)', bevelLitFoil: 'rgba(255,255,255,.9)',
    bevelShade: 'rgba(16,24,40,.28)', bevelShadeBlack: 'rgba(0,0,0,.4)',
    lamps: [[-0.42, 0.6], [0, 1], [0.42, 0.6]],   // the light is a row of lamps: the streak comes back every .42 of the card's width, weaker
    sheenFlat: 0.14, sheenRaised: 0.10, sheenReach: 0.6,   // clear gloss on light papers: a white sheen from the lit end (shows on the ink)
    holoShine: ['#f4a39a', '#f2cf5b', '#7fd3a0', '#8fa6f5', '#c39af0'], holoPeriod: 30,
    // v3 (ruling 29, ds-check-customer 9): the look on LIGHT papers. The sheet itself falls off from the light to a soft grey (shade()),
    // clear gloss is a deep film with a crisp near-white streak between two dark flanks and a thin second reflection, raised parts
    // carry a hard shadow, and a metal swings from near-white (under a lamp) to dark (between lamps). The black card keeps v2's numbers.
    shade: { near: [0.985, 0.985, 0.99], far: [0.8, 0.82, 0.87], reach: 0.78 },
    lampsLight: [[-0.34, 0.8], [0, 1], [0.34, 0.8]],
    glazeL: '8,14,32', glazeLFlat: [0.12, 0.22], glazeLRaised: [0.2, 0.34],
    sweepL: { flat: 0.16, raised: 0.36 }, streakL: { flat: 0.9, raised: 1 }, flankL: { flat: 0.26, raised: 0.34 }, twinL: 0.55,
    shadowL: 'rgba(12,18,34,.62)', shadowLBy: 1.5, shadowLBlur: 0.5,
    metalBase: { silver: 0.5, gold: 0.1, rosegold: 0.14 },      // a dark veil over the metal's fill: the metal away from the lamps
    metalFlank: { silver: 0.5, gold: 0.24, rosegold: 0.28 }, metalSweep: 0.8, metalStreak: 1
  };
  /**
   * v3: the sheet under the light (light papers only). Multiplies the whole card by a soft grey that is lightest at the lamp's place and
   * falls off along the lean of the streaks, so the paper is never one flat white and a highlight on a glossed part has something to be
   * brighter than. Call it after the inks and before the finishes. o: { light, card: { x, y, w, h } }.
   */
  function shade(ctx, o) {
    const c = o.card, light = o.light == null ? SHINE.bandAt : o.light, S = ST.shade;
    const a = (SHINE.bandDeg * Math.PI) / 180, nx = Math.cos(a), ny = Math.sin(a);
    const cx0 = c.x + light * c.w, cy0 = c.y + c.h / 2, hw = ST.shade.reach * c.w;
    const g = ctx.createLinearGradient(cx0 - nx * hw, cy0 - ny * hw, cx0 + nx * hw, cy0 + ny * hw);
    const mix = (t) => 'rgb(' + [0, 1, 2].map((i) => Math.round(255 * (S.far[i] + (S.near[i] - S.far[i]) * t))).join(',') + ')';
    [[0, 0], [0.2, 0.28], [0.36, 0.78], [0.5, 1], [0.64, 0.78], [0.8, 0.28], [1, 0]].forEach((q) => g.addColorStop(q[0], mix(q[1])));
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = g;
    ctx.fillRect(c.x, c.y, c.w, c.h);
    ctx.restore();
  }
  function still(ctx, mask, passId, o) {
    o = o || {};
    const p = passOf(passId);
    if (!p || !mask) return null;
    const k = o.k || 1;
    const paper = PAPERS[o.paper] || PAPERS.white;
    const dark = paper.dark;
    const light = o.light == null ? SHINE.bandAt : o.light;
    const pad = 8;
    const w = mask.width / k + pad * 2, h = mask.height / k + pad * 2;
    const src = hard(mask, w, h, k, pad);
    const ink = src.cv;
    if (!src.box) return null;
    const ox = o.x || 0, oy = o.y || 0;
    const card = o.card ? { x: o.card.x - ox + pad, y: o.card.y - oy + pad, w: o.card.w, h: o.card.h } : { x: pad, y: pad, w: mask.width / k, h: mask.height / k };
    const out = scratch(w, h, k);
    const x = out.cx;
    const put = (cv) => x.drawImage(cv, 0, 0, w, h);
    const inInk = (s) => { s.cx.globalCompositeOperation = 'destination-in'; s.cx.drawImage(ink, 0, 0, w, h); s.cx.globalCompositeOperation = 'source-over'; return s.cv; };
    const big = Math.min(src.box.w, src.box.h) >= ST.bevelFrom;
    // v3.1 (ruling 29, second round): a raised clear gloss drawn at a close-up's size (the card is 400 px or more across) is drawn crisp:
    // a dark outline all round, a hard narrow shadow, a bright rim towards the light and a hard-edged bluish-white streak inside the letters
    const isCrisp = !dark && p.clear && p.raised && card.w >= 400;
    if (isCrisp) put(filled(minus(grown(ink, w, h, k, 0.8), ink, w, h, k), w, h, k, 'rgba(10,16,32,.55)'));
    // where the light is: the shadow falls away from it, the lit edge faces it
    const side = light < 0.34 ? 1 : light > 0.66 ? -1 : 0;              // +1: light at the left, shadow to the right
    const by = dark ? ST.shadowBy : ST.shadowLBy * (card.w >= 400 && p.clear && p.raised ? 1.4 : 1);
    const sh = { x: side * by, y: side ? 1 : by };
    const lit = { x: -side, y: -1 };
    const f = p.clear ? null : FOILS[p.colour];

    // 1. the body
    if (p.clear) {
      const a = dark ? (p.raised ? ST.glazeDarkRaised : ST.glazeDarkFlat) : p.raised ? ST.glazeLRaised : ST.glazeLFlat;
      const tone = dark ? '255,255,255' : ST.glazeL;
      const l = gradLine(src.box, side < 0 ? 225 : 135);   // from the corner that faces the light to the far one
      const s = scratch(w, h, k);
      const g = s.cx.createLinearGradient(l.x0, l.y0, l.x1, l.y1);
      g.addColorStop(0, 'rgba(' + tone + ',' + a[0] + ')');
      g.addColorStop(1, 'rgba(' + tone + ',' + a[1] + ')');
      s.cx.fillStyle = g;
      s.cx.fillRect(0, 0, w, h);
      if (!dark) {
        const g2 = s.cx.createLinearGradient(l.x0, l.y0, l.x1, l.y1);
        g2.addColorStop(0, 'rgba(255,255,255,' + (p.raised ? ST.sheenRaised : ST.sheenFlat) + ')');
        g2.addColorStop(ST.sheenReach, 'rgba(255,255,255,0)');
        s.cx.fillStyle = g2;
        s.cx.fillRect(0, 0, w, h);
      }
      put(inInk(s));
    } else {
      if (paper.previewLine) put(grown(filled(ink, w, h, k, LOOK.foilLine), w, h, k, LOOK.foilOutline));
      const s = scratch(w, h, k);
      if (f.kind === 'holo') {
        // the hologram's colours, smooth, sliding with the light
        const l = gradLine(src.box, f.deg);
        const n = ST.holoShine.length, P = ST.holoPeriod;
        const reach = Math.hypot(src.box.w, src.box.h) + P * 2;
        const shift = (light * P * 1.5) % P;
        s.cx.save();
        s.cx.translate(l.x0, l.y0);
        s.cx.rotate(Math.atan2(l.dy, l.dx));
        const g = s.cx.createLinearGradient(-P - shift, 0, -P - shift + reach + P, 0);
        const total = reach + P;
        for (let d = 0, i = 0; d <= total; d += P / n, i++) g.addColorStop(Math.min(1, d / total), ST.holoShine[i % n]);
        s.cx.fillStyle = g;
        s.cx.fillRect(-P * 2, -reach, reach + P * 4, reach * 2);
        s.cx.restore();
      } else {
        foilFill(s.cx, p.colour, src.box, { deep: true });
        const veil = !dark && f.kind === 'metal' ? ST.metalBase[p.colour] : 0;   // the metal away from the lamps is dark
        if (veil) { s.cx.fillStyle = 'rgba(20,26,40,' + veil + ')'; s.cx.fillRect(0, 0, w, h); }
      }
      put(inInk(s));
      // hot foil: pressed in: one 1 px shade inside the edge that faces the light (light papers only)
      if (!p.raised && !dark) put(filled(minus(ink, shifted(ink, w, h, k, -lit.x, -lit.y), w, h, k), w, h, k, LOOK.press));
    }

    // 2. raised: an edge that faces the light, a shadow on the far side
    if (p.raised) {
      const s = scratch(w, h, k);
      if (!dark) {
        s.cx.save();
        s.cx.shadowColor = isCrisp ? 'rgba(10,16,32,.9)' : ST.shadowL;
        s.cx.shadowBlur = isCrisp ? 0 : ST.shadowLBlur * k;
        s.cx.shadowOffsetX = (w + 2000 + sh.x) * k;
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

    // 3. the light: a wide soft sweep, and the narrow streak in its middle
    {
      const a = (SHINE.bandDeg * Math.PI) / 180;
      const nx = Math.cos(a), ny = Math.sin(a);
      const cy0 = card.y + card.h / 2;
      (dark ? ST.lamps : ST.lampsLight).forEach((lamp) => {
      const cx0 = card.x + (light + lamp[0]) * card.w, P = lamp[1];
      const along = (hw, stops, off) => {
        const s = scratch(w, h, k);
        const ox2 = cx0 + nx * (off || 0), oy2 = cy0 + ny * (off || 0);
        const g = s.cx.createLinearGradient(ox2 - nx * hw, oy2 - ny * hw, ox2 + nx * hw, oy2 + ny * hw);
        stops.forEach((q) => g.addColorStop(q[0], q[1]));
        s.cx.fillStyle = g;
        s.cx.globalAlpha = P;
        s.cx.fillRect(0, 0, w, h);
        s.cx.globalAlpha = 1;
        return s;
      };
      const hwS = Math.max(ST.sweepMin, ST.sweepWidth * card.w) / 2;
      const hwB = Math.max(ST.bandMin, ST.bandWidth * card.w) / 2 * (p.clear ? 1 : 1.6);
      const metal = f && f.kind === 'metal';
      const tone = metal ? f.stops[0] : '#ffffff';
      const rgb = [1, 3, 5].map((i) => parseInt(tone.slice(i, i + 2), 16)).join(',');
      const c = (al) => 'rgba(' + rgb + ',' + al + ')';
      const crispP = (al) => [[0, c(0)], [0.2, c(al * 0.4)], [0.35, c(al)], [0.65, c(al)], [0.8, c(al * 0.4)], [1, c(0)]];
      if (p.clear && !dark) {
        // clear gloss on a light paper: dark flanks, a soft sweep, a crisp near-white streak and a thin twin beside it
        const kind = p.raised ? 'raised' : 'flat';
        const dk0 = 'rgba(12,18,34,0)', dkA = 'rgba(12,18,34,' + ST.flankL[kind] + ')';
        put(inInk(along(hwS * 0.75, [[0, dk0], [0.16, dkA], [0.34, dk0], [0.66, dk0], [0.84, dkA], [1, dk0]])));
        if (isCrisp) {
          const hard = (al) => [[0, 'rgba(228,236,255,0)'], [0.27, 'rgba(228,236,255,0)'], [0.29, 'rgba(228,236,255,' + al + ')'], [0.71, 'rgba(228,236,255,' + al + ')'], [0.73, 'rgba(228,236,255,0)'], [1, 'rgba(228,236,255,0)']];
          // one hard band through the word itself (a close-up shows one part: the band crosses it where `light` says, 25 to 75% along)
          if (lamp[0] === 0) {
            const bx = src.box.x + (0.25 + 0.5 * light) * src.box.w, by = src.box.y + src.box.h / 2;
            const off = (bx - cx0) * nx + (by - cy0) * ny;
            put(inInk(along(hwS * 0.6, [[0, c(0)], [0.5, c(0.12)], [1, c(0)]], off)));
            // the band's body is a steel tint of the ink (letters stay clearly darker than the paper); white only as a thin glint line
            const steel = (al) => [[0, 'rgba(110,132,176,0)'], [0.2, 'rgba(110,132,176,0)'], [0.22, 'rgba(110,132,176,' + al + ')'], [0.78, 'rgba(110,132,176,' + al + ')'], [0.8, 'rgba(110,132,176,0)'], [1, 'rgba(110,132,176,0)']];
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
        const sw = dark ? (p.raised ? ST.sweepDarkRaised : ST.sweepDarkFlat) : p.raised ? ST.sweepRaised : ST.sweepFlat;
        const bd = dark ? (p.raised ? ST.bandDarkRaised : ST.bandDarkFlat) : p.raised ? ST.bandRaised : ST.bandFlat;
        put(inInk(along(hwS, [[0, c(0)], [0.5, c(sw)], [1, c(0)]])));
        put(inInk(along(hwB, [[0, c(0)], [0.5, c(bd)], [1, c(0)]])));
      } else {
        const strong = !dark && metal;   // v3: a metal on a light paper swings from near-white to dark
        const flankA = strong ? 'rgba(14,20,34,' + ST.metalFlank[p.colour] + ')' : ST.foilDark;
        const dk = flankA.replace(/[\d.]+\)$/, '0)');
        if (f.kind !== 'flat') put(inInk(along(hwS * 1.5, [[0, dk], [0.2, flankA], [0.36, dk], [0.64, dk], [0.8, flankA], [1, dk]])));
        put(inInk(along(hwS, [[0, c(0)], [0.5, c(f.kind === 'flat' ? 0 : strong ? ST.metalSweep : ST.foilSweep)], [1, c(0)]])));
        const s = strong ? along(hwB * 1.15, crispP(ST.metalStreak)) : along(hwB, [[0, c(0)], [0.5, c(f.kind === 'flat' ? 0 : metal ? ST.foilBand : 0.6)], [1, c(0)]]);
        if (f.kind === 'glitter') {
          s.cx.fillStyle = '#ffffff';
          for (let ty = src.box.y; ty < src.box.y + src.box.h; ty += f.tile) {
            for (let tx = src.box.x; tx < src.box.x + src.box.w; tx += f.tile) {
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
    }
    ctx.drawImage(out.cv, ox - pad, oy - pad, w, h);
    return { box: { x: ox + src.box.x - pad, y: oy + src.box.y - pad, w: src.box.w, h: src.box.h } };
  }

  // ---------- the printer's mask as a small picture (dashboard) ----------
  /** Black where the pass goes, on white, fitted in a square. Takes the mask; o: { size (css px, default 52), k }. Returns a canvas. */
  function maskPicture(mask, o) {
    o = o || {};
    const size = o.size || 52, k = o.k || (root.devicePixelRatio || 1), m = o.margin == null ? 3 : o.margin;
    const { cv, cx } = scratch(size, size, k);
    cx.fillStyle = '#ffffff';
    cx.fillRect(0, 0, size, size);
    const s = Math.min((size - 2 * m) / mask.width, (size - 2 * m) / mask.height);
    const black = document.createElement('canvas');
    black.width = mask.width;
    black.height = mask.height;
    const bx = black.getContext('2d');
    bx.fillStyle = '#000';
    bx.fillRect(0, 0, black.width, black.height);
    bx.globalCompositeOperation = 'destination-in';
    bx.drawImage(mask, 0, 0);
    cx.imageSmoothingQuality = 'high';
    cx.drawImage(black, (size - mask.width * s) / 2, (size - mask.height * s) / 2, mask.width * s, mask.height * s);
    cv.style.width = size + 'px';
    cv.style.height = size + 'px';
    return cv;
  }

  // ---------- the "no finishes here" band ----------
  /** The band's hatch over a box (the context's units = screen px): -45 degrees, 1 px every 6 px. o: { paper }. */
  function band(ctx, bx, by, bw, bh, o) {
    const paper = PAPERS[(o && o.paper) || 'white'] || PAPERS.white;
    ctx.save();
    ctx.beginPath();
    ctx.rect(bx, by, bw, bh);
    ctx.clip();
    ctx.strokeStyle = paper.dark ? LOOK.bandDark : paper.id === 'white' ? LOOK.band : LOOK.bandStrong;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = -bh; c < bw + bh; c += LOOK.bandStep * Math.SQRT2) { ctx.moveTo(bx + c, by + bh); ctx.lineTo(bx + c + bh, by); }
    ctx.stroke();
    ctx.restore();
  }

  // ---------- masks for sheets and frames ----------
  /** A mask from a drawing. Takes the size (screen px), k and draw(cx) (anything opaque is the shape). Returns the canvas. */
  function shapeMask(w, h, k, draw) {
    const { cv, cx } = scratch(w, h, k);
    cx.fillStyle = '#000';
    cx.strokeStyle = '#000';
    draw(cx, w, h);
    return cv;
  }
  /** A mask of one line of text, tight to its ink. o: { font: '700 22px Cairo', k, rtl }. Returns { mask, w, h } (screen px). */
  function wordMask(text, o) {
    o = o || {};
    const k = o.k || 1;
    const probe = document.createElement('canvas').getContext('2d');
    probe.font = o.font || '700 22px Cairo, sans-serif';
    probe.direction = o.rtl ? 'rtl' : 'ltr';
    probe.textAlign = 'left'; // (measured as it is drawn below: with 'start' an Arabic line would be measured leftwards of its x)
    const m = probe.measureText(text);
    const l = Math.ceil(m.actualBoundingBoxLeft) + 1, r = Math.ceil(m.actualBoundingBoxRight) + 1;
    const a = Math.ceil(m.actualBoundingBoxAscent) + 1, d = Math.ceil(m.actualBoundingBoxDescent) + 1;
    const w = l + r, h = a + d;
    const mask = shapeMask(w, h, k, (cx) => {
      cx.font = probe.font;
      cx.direction = probe.direction;
      cx.textAlign = 'left';
      cx.textBaseline = 'alphabetic';
      cx.fillText(text, l, a);
    });
    return { mask, w, h, left: l, ascent: a };
  }

  /**
   * A ready sample: one word (or a shape) in one pass on one paper, as a canvas for a sheet, a legend or a thumbnail.
   * what: a pass id, or 'plain'. o: { paper, text, font, rtl, shape: 'word' | 'bar' | 'ring' | 'line' (default word), w, h (the
   * tile, css px), k, ink (the print colour under a clear gloss or for plain), ghost (true: the print at 50%, as on the
   * Finishes layer), mode: 'layer' (default) | 'still', light, mark, bg (false: leave the paper to the page) }.
   * Returns the canvas (its css size is set); canvas.finish = { tier, short }.
   */
  function sample(what, o) {
    o = o || {};
    const k = o.k || Math.max(2, root.devicePixelRatio || 1);
    const paper = PAPERS[o.paper] || PAPERS.white;
    const p = passOf(what);
    let m;
    if (o.shape === 'bar') m = { mask: shapeMask(o.sw || 56, o.sh || 14, k, (cx, w, h) => cx.fillRect(0, 0, w, h)), w: o.sw || 56, h: o.sh || 14 };
    else if (o.shape === 'line') m = { mask: shapeMask(o.sw || 56, o.sh || 2, k, (cx, w, h) => cx.fillRect(0, 0, w, h)), w: o.sw || 56, h: o.sh || 2 };
    else if (o.shape === 'ring') {
      const d = o.sw || 34;
      m = { mask: shapeMask(d, d, k, (cx) => { cx.lineWidth = d * 0.12; cx.beginPath(); cx.arc(d / 2, d / 2, d / 2 - d * 0.07, 0, 7); cx.stroke(); cx.lineWidth = d * 0.08; cx.lineCap = 'round'; [0.36, 0.5, 0.64].forEach((t) => { cx.beginPath(); cx.moveTo(d * 0.27, d * t); cx.bezierCurveTo(d * 0.4, d * (t - 0.09), d * 0.6, d * (t + 0.09), d * 0.73, d * t); cx.stroke(); }); }), w: d, h: d };
    } else m = wordMask(o.text || 'Aa', { font: o.font, k, rtl: o.rtl });
    const W = o.w || Math.ceil(m.w + 28), H = o.h || Math.ceil(m.h + 28);
    const { cv, cx } = scratch(W, H, k);
    if (o.bg !== false) { cx.fillStyle = paper.hex; cx.fillRect(0, 0, W, H); }
    const x = Math.round((W - m.w) / 2), y = Math.round((H - m.h) / 2);
    const ink = o.ink || (paper.dark ? '#ffffff' : '#1f2a44');
    const needsInk = !p || (p.clear && !paper.dark && o.ink !== 'none');
    if (needsInk && !(paper.dark && !p)) {
      cx.save();
      cx.globalAlpha = o.ghost ? 0.5 : 1;
      cx.drawImage(filled(m.mask, m.w, m.h, k, ink), x, y, m.w, m.h);
      cx.restore();
    }
    let res = null;
    if (p) res = o.mode === 'still' ? still(cx, m.mask, p.id, { paper: paper.id, k, x, y, light: o.light, card: { x: 0, y: 0, w: W, h: H } }) : paint(cx, m.mask, p.id, { paper: paper.id, k, x, y, mark: o.mark, short: o.short });
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    cv.finish = res;
    return cv;
  }

  root.FINISH_DRAW = { LOOK, ST, SHINE, PAPERS, FOILS, FINISHES, PASSES, passOf, paint, still, maskPicture, band, shade, mark, markHtml, markOn, cssFill, foilFill, shapeMask, wordMask, sample, scratch, filled };
})(typeof window !== 'undefined' ? window : globalThis);
