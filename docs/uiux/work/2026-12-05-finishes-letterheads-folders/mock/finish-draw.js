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
  /**
   * Paints one part as the preview shows it (ds-check-customer 2.5): no violet, no outline. Clear gloss keeps the print (the
   * caller draws it first); raised parts get the approved rim and soft shadow; a foil is its metal, darker away from the light;
   * `light` (0..1 across `card`) is where the light band is; left out, the band is at rest (SHINE.bandAt): Realistic is always
   * drawn with the band, never without. Two exceptions to "no outline" (ds-check-customer 7.7.5 point 3): on the black card a
   * clear gloss keeps a faint sheen over its whole shape (SHINE.sheenDark), and on kraft a foil keeps the editor's outline. o: { paper, k, x, y, light, card:
   * { x, y, w, h } (the whole piece, in the target's units; the mask's own box if left out) }.
   * NOT APPROVED YET (rulings 20): the design-system specialist sees its first picture (f42) before anyone builds on it.
   */
  function still(ctx, mask, passId, o) {
    o = o || {};
    const p = passOf(passId);
    if (!p || !mask) return null;
    const k = o.k || 1;
    const paper = PAPERS[o.paper] || PAPERS.white;
    const dark = paper.dark;
    const light = o.light == null ? SHINE.bandAt : o.light;
    const pad = 6;
    const w = mask.width / k + pad * 2, h = mask.height / k + pad * 2;
    const src = hard(mask, w, h, k, pad);
    const ink = src.cv;
    if (!src.box) return null;
    const ox = o.x || 0, oy = o.y || 0;
    const card = o.card ? { x: o.card.x - ox + pad, y: o.card.y - oy + pad, w: o.card.w, h: o.card.h } : { x: pad, y: pad, w: mask.width / k, h: mask.height / k };
    const out = scratch(w, h, k);
    const x = out.cx;
    const e = SHINE.edge;
    if (p.clear && dark) x.drawImage(filled(ink, w, h, k, SHINE.sheenDark), 0, 0, w, h);
    if (!p.clear) {
      // on kraft the foil keeps the editor's outline (the one --ink-2 line for every metal), raised and hot alike
      if (paper.previewLine) x.drawImage(grown(filled(ink, w, h, k, LOOK.foilLine), w, h, k, LOOK.foilOutline), 0, 0, w, h);
      const fill = scratch(w, h, k);
      foilFill(fill.cx, p.colour, src.box, { deep: true, shift: light * 60 });
      fill.cx.globalCompositeOperation = 'destination-in';
      fill.cx.drawImage(ink, 0, 0, w, h);
      x.drawImage(fill.cv, 0, 0, w, h);
      // hot foil, as in paint(): one 1 px shade inside the top and left edges on light papers, nothing on the black card
      if (!p.raised && !dark) x.drawImage(filled(minus(ink, shifted(ink, w, h, k, 1, 1), w, h, k), w, h, k, LOOK.press), 0, 0, w, h);
    }
    if (p.raised) {
      // rim at (-1, -1) and shadow at (+1, +1), outside the shape only (gloss-draw.js shine()); on black a pale rim replaces the shadow
      const sh = scratch(w, h, k);
      if (dark) sh.cx.drawImage(filled(shifted(ink, w, h, k, e, e), w, h, k, SHINE.rimDark), 0, 0, w, h);
      else {
        sh.cx.save();
        sh.cx.shadowColor = SHINE.shadow;
        sh.cx.shadowBlur = SHINE.blur * k;
        sh.cx.shadowOffsetX = (w + 2000 + e) * k;
        sh.cx.shadowOffsetY = e * k;
        sh.cx.drawImage(ink, -(w + 2000), 0, w, h);
        sh.cx.restore();
      }
      sh.cx.drawImage(filled(shifted(ink, w, h, k, -e, -e), w, h, k, SHINE.rim), 0, 0, w, h);
      sh.cx.globalCompositeOperation = 'destination-out';
      sh.cx.drawImage(ink, 0, 0, w, h);
      x.drawImage(sh.cv, 0, 0, w, h);
    }
    {
      const a = (SHINE.bandDeg * Math.PI) / 180;
      const nx = Math.cos(a), ny = Math.sin(a);
      const hw = Math.max(6, (SHINE.bandWidth * card.w) / 2) * (p.clear ? 1 : 1.6);
      const cx0 = card.x + light * card.w, cy0 = card.y + card.h / 2;
      const band = scratch(w, h, k);
      const g = band.cx.createLinearGradient(cx0 - nx * hw, cy0 - ny * hw, cx0 + nx * hw, cy0 + ny * hw);
      const f = p.clear ? null : FOILS[p.colour];
      const core = p.clear ? (dark ? (p.raised ? SHINE.bandAlphaDark : 0.4) : p.raised ? SHINE.bandAlpha : SHINE.bandAlphaFlat) : 0.85;
      const tone = f && f.kind === 'metal' ? f.stops[0] : '#ffffff';
      const rgb = [1, 3, 5].map((i) => parseInt(tone.slice(i, i + 2), 16)).join(',');
      g.addColorStop(0, 'rgba(' + rgb + ',0)');
      g.addColorStop(0.5, 'rgba(' + rgb + ',' + (f && f.kind !== 'metal' ? 0.5 : core) + ')');
      g.addColorStop(1, 'rgba(' + rgb + ',0)');
      band.cx.fillStyle = g;
      band.cx.fillRect(0, 0, w, h);
      if (f && f.kind === 'glitter') {
        // grains catch the light one by one: inside the band every light grain is a 2 px white point
        band.cx.fillStyle = '#ffffff';
        for (let ty = src.box.y; ty < src.box.y + src.box.h; ty += f.tile) {
          for (let tx = src.box.x; tx < src.box.x + src.box.w; tx += f.tile) {
            f.light.forEach((q, i) => {
              const d = Math.abs((tx + q[0] - cx0) * nx + (ty + q[1] - cy0) * ny);
              if (d < hw * (0.5 + 0.25 * (i % 3))) band.cx.fillRect(tx + q[0] - 0.5, ty + q[1] - 0.5, 2, 2);
            });
          }
        }
      }
      band.cx.globalCompositeOperation = 'destination-in';
      band.cx.drawImage(ink, 0, 0, w, h);
      x.drawImage(band.cv, 0, 0, w, h);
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

  root.FINISH_DRAW = { LOOK, SHINE, PAPERS, FOILS, FINISHES, PASSES, passOf, paint, still, maskPicture, band, mark, markHtml, markOn, cssFill, foilFill, shapeMask, wordMask, sample, scratch, filled };
})(typeof window !== 'undefined' ? window : globalThis);
