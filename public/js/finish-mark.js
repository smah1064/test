/*
 * #340, finishes on letterheads and folders: THE ONE FINISH MARK (window.POD_FINISH_MARK), and the foil colours' fills.
 * Management's decision (6 Dec 2026, "Yes and do recommended for all"): the pictures of the UI/UX account are the spec
 * (docs/uiux/work/2026-12-05-finishes-letterheads-folders/ds-check-customer.md sections 2.1 to 2.4, mock/finish-draw.js).
 * The numbers below are the approved design's.
 *
 * ONE SCRIPT, so no page draws its own dot: the editor (now), and later the proof, the cart, the order page and the invoice
 * load this same file. Nothing here touches the page by itself; it runs in Node as well (the unit tests), so it needs no
 * DOM except `draw()` and `foilFill()`, which take a canvas context.
 *
 * The mark is 16 px: a white disc with a 1.5 px ring. Two cues, both safe in grey scale:
 *   - the GLYPH says the material: a four-point sparkle = a clear gloss; a dot in the foil's own colour = a foil;
 *   - the DISC says the height: a plain ring = flat (flat gloss, hot foil); a dark crescent at the lower right (the lift edge,
 *     2 px right and down) = raised (3D raised gloss, raised foil).
 * So the four finishes are four shapes and no colour is needed. It never mirrors (it is a picture of the product).
 *
 *   svg(pass, { size = 16 })              the mark as an SVG string (carts, invoices, anywhere a page wants a picture)
 *   html(pass, lang)                      `<span class="finish-mark finish-mark--<kind> foil-<colour>" role="img" aria-label="…">`,
 *                                         drawn by public/css/finish.css; the name comes from the words (lang 'ar' | 'en')
 *   draw(ctx, x, y, pass, px, opts)       the mark on a canvas, centred at x, y; px = its diameter (16); opts.dark = on the black card
 *   foilFill(ctx, colour, rect, opts)     fills a rectangle with a foil (also used by public/js/gloss-draw.js paintFinish)
 *   parse(pass)                           'hotfoil-gold' -> { pass, kind, colour, clear, raised } | null (the id only: which passes exist is the
 *                                         main chat's list, src/finishes.js)
 *   name(pass, lang, { short })           the pass's name in words: «بصمة فويل ذهبي» / "Hot foil, gold", the same as the server's
 *                                         src/finishes.js passName (tested); { short: true } gives the short form, only where a full
 *                                         name cannot fit (names.md: a tag on the canvas, a legend dot, a 360 px chip)
 *
 * Words used (public/js/i18n.js, the #340 block): finish.<kind>, finish.<kind>.short, finish.withColour, foil.<colour>.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(root);
  else root.POD_FINISH_MARK = factory(root);
}(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';

  /** The approved look's numbers (ds-check-customer 2.1 and 2.2), SCREEN pixels. */
  const LOOK = {
    violet: '#6b2fb3', // a clear gloss's colour: today's #306 violet
    foilLine: '#4a5160', // the one outline of every foil on light papers (--ink-2)
    lift: 'rgba(23,26,33,.6)', // the lift edge on light papers (--ink at 60%)
    liftDark: 'rgba(255,255,255,.35)', // on the black card
    liftBy: 2, // 2 px right and 2 px down
    mark: 8, // the mark's radius: 16 px across
  };

  /** The six foil colours, all from values already in the code (ds-check-customer 2.2). The CSS tokens in public/css/finish.css are these. */
  const FOILS = {
    gold: { kind: 'metal', stops: ['#f7d774', '#d4af37', '#b8860b'] },
    silver: { kind: 'metal', stops: ['#eef1f6', '#bfc4ca', '#aeb4bb'] },
    rosegold: { kind: 'metal', stops: ['#fde4e1', '#d8a08c', '#cf8f7a'] },
    // holographic: hard bands at 60 degrees, 3 px each, silver between the tints (it survives grey scale as stripes)
    holo: { kind: 'holo', deg: 60, step: 3, bands: ['#fde4e1', '#bfc4ca', '#fff1c2', '#bfc4ca', '#dcf3e4', '#bfc4ca', '#e7ecff', '#bfc4ca', '#f3e8ff', '#bfc4ca'], small: '#bfc4ca' },
    // glitter: a silver base with fixed grains on an 8 px tile (five white 1 px dots, four dark ones)
    glitter: { kind: 'glitter', base: '#bfc4ca', tile: 8, light: [[1, 1], [5, 0], [3, 4], [7, 5], [0, 6]], dark: [[4, 2], [6, 7], [2, 3], [7, 2]], darkHex: '#5b6170', small: '#bfc4ca' },
    white: { kind: 'flat', hex: '#ffffff' },
  };
  const KINDS = ['spotuv', 'raisedgloss', 'raisedfoil', 'hotfoil'];
  const CLEAR = { spotuv: true, raisedgloss: true, raisedfoil: false, hotfoil: false };
  const RAISED = { spotuv: false, raisedgloss: true, raisedfoil: true, hotfoil: false };
  /** The pass the mark of a foil WITHOUT a colour shows (rule 7.4.1: a foil named without a colour shows the gold dot). */
  const DEFAULT_COLOUR = 'gold';

  /**
   * What a pass id means: { pass, kind, colour (null for a clear gloss), clear, raised }, or null when it is not a pass id
   * (a clear gloss never has a colour; a foil's colour must be one of FOILS). Reads the id only.
   */
  function parse(pass) {
    const m = /^([a-z]+)(?:-([a-z]+))?$/.exec(String(pass || ''));
    if (!m || !KINDS.includes(m[1])) return null;
    const kind = m[1];
    if (CLEAR[kind]) return m[2] ? null : { pass: kind, kind, colour: null, clear: true, raised: RAISED[kind] };
    if (m[2] && !Object.prototype.hasOwnProperty.call(FOILS, m[2])) return null;
    return { pass: m[2] ? kind + '-' + m[2] : kind, kind, colour: m[2] || null, clear: false, raised: RAISED[kind] };
  }

  // ---------- the words ----------
  /** One word from the site's strings (window.POD_STRINGS / globalThis.POD_STRINGS), in 'ar' or 'en'; the key itself when missing. */
  function word(key, lang, vars) {
    const S = (root && root.POD_STRINGS) || {};
    const pair = S[key];
    let s = pair ? pair[lang === 'en' ? 0 : 1] : key;
    if (vars) s = String(s).replace(/\{(\w+)\}/g, (all, k) => (vars[k] == null ? all : vars[k]));
    return s;
  }
  /**
   * The pass's name in words: «لمعة مسطّحة» / "Flat gloss", «لمعة بارزة 3D» / "3D raised gloss"; a foil «بصمة فويل ذهبي» / "Hot foil,
   * gold" (finish.withColour). The FULL name by default: it is the mark's accessible name and the same words as the server's passName,
   * so the cart, the order page and the invoice read alike (names.md: "short forms only where a full name cannot fit").
   * opts.short: the short form (finish.<kind>.short) for a tag on the canvas, a legend dot or a 360 px chip.
   */
  function name(pass, lang, opts) {
    const p = parse(pass);
    if (!p) return '';
    const kindWord = word('finish.' + p.kind + (opts && opts.short ? '.short' : ''), lang);
    if (p.clear) return kindWord;
    // (English reads "Hot foil, gold", as the approved pass names do: the colour word is lower case after the comma; Arabic has no case.)
    const colour = word('foil.' + (p.colour || DEFAULT_COLOUR), lang);
    return word('finish.withColour', lang, { finish: kindWord, colour: lang === 'en' ? colour.toLowerCase() : colour });
  }

  // ---------- the foil fills (canvas) ----------
  /** The CSS gradient line for an angle over a box (the CSS rule: the line passes the centre, its length reaches the corners). */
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
   * Fills the box r = { x, y, w, h } (in the context's own units) with a foil. opts.flat: the under-12-px form (one flat tone: silver
   * for holographic and glitter, the base metal for gold, silver and rose gold). A gradient's colours run across the BOX of the part,
   * as a CSS gradient does, so the whole word is one piece of metal.
   */
  function foilFill(ctx, colour, r, opts) {
    const o = opts || {};
    const f = FOILS[colour] || FOILS[DEFAULT_COLOUR];
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x, r.y, r.w, r.h);
    ctx.clip();
    if (f.kind === 'flat') {
      ctx.fillStyle = f.hex;
      ctx.fillRect(r.x, r.y, r.w, r.h);
    } else if (f.kind === 'metal') {
      if (o.flat) ctx.fillStyle = f.stops[1];
      else {
        const l = gradLine(r, 135);
        const g = ctx.createLinearGradient(l.x0, l.y0, l.x1, l.y1);
        g.addColorStop(0, f.stops[0]);
        g.addColorStop(0.5, f.stops[1]);
        g.addColorStop(1, f.stops[2]);
        ctx.fillStyle = g;
      }
      ctx.fillRect(r.x, r.y, r.w, r.h);
    } else if (f.kind === 'holo') {
      if (o.flat) { ctx.fillStyle = f.small; ctx.fillRect(r.x, r.y, r.w, r.h); } else {
        const l = gradLine(r, f.deg);
        const reach = Math.hypot(r.w, r.h);
        ctx.translate(l.x0, l.y0);
        ctx.rotate(Math.atan2(l.dy, l.dx));
        for (let x = 0, i = 0; x < l.half * 2 + f.step * f.bands.length; x += f.step, i++) {
          ctx.fillStyle = f.bands[i % f.bands.length];
          ctx.fillRect(x, -reach, f.step + 0.05, reach * 2);
        }
      }
    } else if (f.kind === 'glitter') {
      ctx.fillStyle = o.flat ? f.small : f.base;
      ctx.fillRect(r.x, r.y, r.w, r.h);
      if (!o.flat) {
        for (let ty = r.y; ty < r.y + r.h; ty += f.tile) {
          for (let tx = r.x; tx < r.x + r.w; tx += f.tile) {
            ctx.fillStyle = '#ffffff';
            f.light.forEach((p) => ctx.fillRect(tx + p[0], ty + p[1], 1, 1));
            ctx.fillStyle = f.darkHex;
            f.dark.forEach((p) => ctx.fillRect(tx + p[0], ty + p[1], 1, 1));
          }
        }
      }
    }
    ctx.restore();
  }

  // ---------- the mark on a canvas ----------
  const SPARKLE = [[0, -4.6], [1.06, -1.06], [4.6, 0], [1.06, 1.06], [0, 4.6], [-1.06, 1.06], [-4.6, 0], [-1.06, -1.06]];
  /**
   * Draws the mark centred at x, y (the context's own units = screen px). px: its diameter (16 = the design's size; other sizes scale
   * it). opts.dark: the part is on the black card, where the disc stays white and the lift edge turns light.
   */
  function draw(ctx, x, y, pass, px, opts) {
    const p = parse(pass);
    if (!p) return;
    const dark = Boolean(opts && opts.dark);
    const r = LOOK.mark;
    ctx.save();
    ctx.translate(x, y);
    if (px && px !== 2 * r) ctx.scale(px / (2 * r), px / (2 * r));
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
      foilFill(ctx, p.colour || DEFAULT_COLOUR, { x: -4, y: -4, w: 8, h: 8 });
      ctx.restore();
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.lineWidth = 1;
      ctx.strokeStyle = LOOK.foilLine;
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---------- the mark as SVG ----------
  /** The foil's fill as an SVG paint: { defs, fill }. The ids are per pass, so the same mark twice on a page repeats an identical definition. */
  function svgFill(p) {
    const id = 'finish-fill-' + p.pass;
    const f = FOILS[p.colour || DEFAULT_COLOUR];
    if (f.kind === 'flat') return { defs: '', fill: f.hex };
    if (f.kind === 'metal') {
      return { defs: `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${f.stops[0]}"/><stop offset=".5" stop-color="${f.stops[1]}"/><stop offset="1" stop-color="${f.stops[2]}"/></linearGradient>`, fill: `url(#${id})` };
    }
    if (f.kind === 'holo') {
      const bands = f.bands.map((c, i) => `<rect x="${i * f.step}" y="0" width="${f.step + 0.05}" height="${f.step * f.bands.length}" fill="${c}"/>`).join('');
      return { defs: `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${f.step * f.bands.length}" height="${f.step * f.bands.length}" patternTransform="rotate(${f.deg - 90})">${bands}</pattern>`, fill: `url(#${id})` };
    }
    const dots = f.light.map((q) => `<rect x="${q[0]}" y="${q[1]}" width="1" height="1" fill="#ffffff"/>`).join('') + f.dark.map((q) => `<rect x="${q[0]}" y="${q[1]}" width="1" height="1" fill="${f.darkHex}"/>`).join('');
    return { defs: `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${f.tile}" height="${f.tile}"><rect width="${f.tile}" height="${f.tile}" fill="${f.base}"/>${dots}</pattern>`, fill: `url(#${id})` };
  }
  /**
   * The mark as an SVG string, size x size px (default 16). Centred in a 16 x 16 box, the lift edge may reach 2 px beyond it
   * (overflow visible). aria-hidden: the caller names the finish beside it (or uses html(), which names it).
   */
  function svg(pass, opts) {
    const p = parse(pass);
    if (!p) return '';
    const size = (opts && opts.size) || 16;
    const dark = Boolean(opts && opts.dark);
    let defs = '';
    let glyph;
    if (p.clear) glyph = `<path d="${SPARKLE.map((q, i) => (i ? 'L' : 'M') + (8 + q[0]) + ' ' + (8 + q[1])).join(' ')} Z" fill="${LOOK.violet}"/>`;
    else {
      const f = svgFill(p);
      defs = f.defs;
      glyph = `<circle cx="8" cy="8" r="3.5" fill="${f.fill}" stroke="${LOOK.foilLine}" stroke-width="1"/>`;
    }
    const lift = p.raised ? `<circle cx="${8 + LOOK.liftBy}" cy="${8 + LOOK.liftBy}" r="8" fill="${dark ? LOOK.liftDark : LOOK.lift}"/>` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" class="finish-mark-svg" width="${size}" height="${size}" viewBox="0 0 16 16" overflow="visible" aria-hidden="true" focusable="false">${defs ? `<defs>${defs}</defs>` : ''}${lift}<circle cx="8" cy="8" r="7.25" fill="#fff" stroke="${p.clear ? LOOK.violet : LOOK.foilLine}" stroke-width="1.5"/>${glyph}</svg>`;
  }

  /**
   * The mark for a page: one element drawn by public/css/finish.css. `lang` names it ('ar' | 'en'; the page's language by default).
   * A foil with no colour shows the gold dot. Returns '' for something that is not a pass.
   */
  function html(pass, lang) {
    const p = parse(pass);
    if (!p) return '';
    const l = lang || (root && root.document && root.document.documentElement.lang) || 'ar';
    const label = name(p.pass, l).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    const colour = p.clear ? '' : ' foil-' + (p.colour || DEFAULT_COLOUR);
    return `<span class="finish-mark finish-mark--${p.kind}${colour}" data-pass="${p.pass}" role="img" aria-label="${label}"></span>`;
  }

  return { LOOK, FOILS, KINDS, DEFAULT_COLOUR, parse, name, foilFill, draw, svg, html };
}));
