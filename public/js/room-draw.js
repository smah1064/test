/* «شوفه في مكانك» / "View in your room" (issue #323): the tab «في أوضة» / "In a room", the drawn rooms.
 *
 * Management approved (5 Dec 2026: "A. Yes for all…", V3 b: the drawn room with the CREAM wall) a flat drawing that shows the
 * customer's piece at its true scale next to things of known size, each labelled. This is that drawing as a plain browser
 * script (no modules): it sets window.POD_ROOM. It is a port of the approved mock (docs/uiux/work/2026-12-05-view-in-your-room/
 * mock/b-room.js, with its fixes after the consistency check and the QA verdict), with these changes the build notes asked for:
 *  - the wall is always var(--room-wall) (the window sets it to var(--tone-warn-note) on .pv-modal; public/css/room-draw.css
 *    sets the same value on the drawing for safety). There is no grey wall and no switch;
 *  - the six pilot products and their real sizes are ONE table, PILOT. A product is added later by adding a row, never by a
 *    new code path (the drawing of a new kind of piece, a new room, would also need its approved picture first);
 *  - every visible word comes from POD.t('ar.…') (public/js/i18n-room.js) and POD.num; the product's own name comes from the
 *    caller (productName). Nothing is written in the code;
 *  - the labels are HTML in <foreignObject> on screen; toCanvas() draws the same room into a canvas with the labels drawn as
 *    canvas text (same positions, same words), because an SVG with a foreignObject loses its labels, or taints the canvas, when
 *    it is drawn into a canvas;
 *  - the piece's picture is given by the caller (`piece`, a canvas of the front exactly as printed); with null the piece's
 *    outline is drawn at its size, labels still there (the room is still true).
 *
 * ONE SCALE FOR EVERYTHING. Every shape is computed from real centimetres and multiplied by k (px per cm):
 *   wall rooms (living, bedroom): k = height / 342  (12 cm of ceiling slab + 270 cm wall + 60 cm of floor band that holds two
 *                                  rows of labels)
 *   prayer corner (seen from above): k = height / 204  (14 cm wall + 190 cm of floor)
 *   desk (front view):               k = min(height / 46, width / 52)
 * Heights are never cut (k comes from the height); on narrow phones the sides are cropped around the piece. The SVG carries
 * data-k (px per cm) and every thing of known size carries data-rd="<name>" and data-cm="w×h" so a test can check it.
 *
 * Colours are the named tokens only (N3): wall --room-wall, floor --line, furniture --tone-neutral-bg with a 2 px --ink-3
 * outline, soft parts --card, rulers and lines --ink-2. Right to left mirrors the drawing: the ruler is on the inline-start
 * side; the side table, the bedside table, the light switch and the mug's handle on the inline-end side.
 *
 * API (what the window calls): POD_ROOM.PILOT, isPilot, realSize, rooms, sizeWords, captionHtml, draw, toCanvas. */
(function (root) {
  'use strict';

  // ---------------------------------------------------------------------------------------------------------------
  // The data: the six pilot products (owner, 5 Dec 2026: "keep the 6 pilot products for now, will add more later").
  // Sizes are in cm, width × height as the piece stands; sizes are keyed by the catalogue's size ids (src/products.js).
  // `canvaswide`'s ids keep the portrait order but its pieces are landscape. Depth: canvases 4 cm, panel 1.8 cm, mat 0.8 cm.
  // Poster: the size is the PICTURE's; its frame is a band of about 2 cm, unlabelled, until the frame is measured.
  // The mug's 440 ml (`15oz`) is not measured: null here, and the 325 ml mug is drawn for both (`drawAs`).
  // ---------------------------------------------------------------------------------------------------------------
  const PILOT = {
    poster: { stands: 'wall', rooms: ['living', 'bedroom'], depth: null, depthKey: null, band: 2, sizes: { '30x40': [30, 40], '45x60': [45, 60] } },
    canvas: { stands: 'wall', rooms: ['living', 'bedroom'], depth: 4, depthKey: 'ar.depth', sizes: { '30x45': [30, 45], '40x60': [40, 60], '60x90': [60, 90] } },
    canvaswide: { stands: 'wall', rooms: ['living', 'bedroom'], depth: 4, depthKey: 'ar.depth', sizes: { '30x45': [45, 30], '40x60': [60, 40], '60x90': [90, 60] } },
    calligraphypanel: { stands: 'wall', rooms: ['living', 'bedroom'], depth: 1.8, depthKey: 'ar.thick', sizes: { '40x80': [40, 80], '60x120': [60, 120] } },
    prayermat: { stands: 'floor', rooms: ['prayer'], depth: 0.8, depthKey: null, sizes: { '65x115': [65, 115] } },
    // the mug: a cylinder, 8.3 cm across; `ml` is the size's volume for the words; `wrap` is the print's size (cm) on the 325 ml
    mug: { stands: 'table', rooms: ['desk'], depth: 8.3, depthKey: null, sizes: { '11oz': [8.3, 9.7], '15oz': null }, drawAs: { '15oz': '11oz' }, ml: { '11oz': 325, '15oz': 440 }, wrap: [21.9, 8.88] },
  };
  // The things of known size, in cm (common standard sizes; the labels' numbers are in the ar.thing.* words).
  const THINGS = {
    sofa: [200, 85], sofaSeat: [200, 45], sideTable: [40, 50], switch: [8, 8], bed: [160, 110], mattress: [160, 55], bedside: [40, 55],
    lamp: [26, 40], tile: [60, 60], slippers: [10, 28], can: [6.6, 11.5], pencil: [17.5, 0.8],
  };
  const WALL = { top: 12, wall: 270, floor: 60, gap: 25, eye: 150 }; // wall rooms: ceiling slab, wall, floor band; hang rule
  const PRAYER = { wall: 14, depth: 190, gap: 8 };
  const DESK = { above: 32, below: 14, width: 52 };
  const DEFAULT_FRAME = '#1d1d1f';
  const DEFAULT_BOARD = '#8b5e3c';

  const isPilot = (id) => Object.prototype.hasOwnProperty.call(PILOT, id);
  const rooms = (id) => (isPilot(id) ? PILOT[id].rooms.slice() : []);
  /** The piece's real size { w, h, d } in cm; null where it is not measured (the 440 ml mug) or not a pilot product. */
  function realSize(id, sizeId) {
    if (!isPilot(id)) return null;
    const p = PILOT[id];
    const s = p.sizes[sizeId];
    return s ? { w: s[0], h: s[1], d: p.depth } : null;
  }
  /** The size the drawing uses: the 440 ml mug draws the 325 ml one. */
  const drawSize = (id, sizeId) => { const p = PILOT[id]; return realSize(id, (p.drawAs && p.drawAs[sizeId]) || sizeId); };

  // ---------------------------------------------------------------------------------------------------------------
  // Words
  // ---------------------------------------------------------------------------------------------------------------
  const POD = () => root.POD;
  const lang = () => (POD().lang === 'en' ? 'en' : 'ar');
  const T = (key, params) => POD().t(key, params);
  const num = (n) => POD().num(n);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  // a dimension: digits, a decimal mark, "×", then the unit (cm / ml / سم / مل): one <bdi>, so the order reads right in Arabic
  const DIGIT = '[0-9٠-٩]';
  const NUMBER = `${DIGIT}+(?:[.٫]${DIGIT}+)?`;
  const DIM = new RegExp(`${NUMBER}(?:\\s*×\\s*${NUMBER})*(?:\\s*(?:cm|ml|سم|مل)(?![\\p{L}]))?`, 'gu');
  /** Escapes the text and puts every dimension inside <bdi> (the comma, the colon and the words stay outside). */
  const bdi = (text) => esc(text).replace(DIM, (m) => `<bdi>${m}</bdi>`);
  /** "45 cm" in the page's digits and unit, inside <bdi>. */
  const cmText = (n) => `<bdi>${esc(T('ar.cm', { n: num(n) }))}</bdi>`;
  const dimsText = (w, h) => T('ar.dims', { w: num(w), h: num(h) });
  const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

  /** The size words of the camera view's size pill (`ar.sizeNow`), as plain text: "40 × 60 cm, 4 cm deep" / «٤٠ × ٦٠ سم، عمق ٤ سم».
   *  Canvases: depth; panel: thickness; poster: the picture's size only; mat: its size; mug: `ar.size.mug325`. */
  function sizeWords(id, sizeId) {
    if (!isPilot(id)) return '';
    const p = PILOT[id];
    if (id === 'mug') return T('ar.size.mug325');
    const s = realSize(id, sizeId);
    if (!s) return '';
    const dims = dimsText(s.w, s.h);
    return p.depthKey ? T('ar.sizeJoin', { dims, more: T(p.depthKey) }) : dims;
  }
  /** The same with every dimension inside <bdi> (for HTML). */
  function sizeWordsHtml(id, sizeId) { return bdi(sizeWords(id, sizeId)); }
  /** `{size}` of the caption: the dimensions only («٣٠ × ٤٠ سم»; «٣٢٥ مل» for the mug). */
  function captionSize(id, sizeId) {
    if (id === 'mug') return T('ar.ml', { n: num(PILOT.mug.ml[(PILOT.mug.drawAs && PILOT.mug.drawAs[sizeId]) || sizeId]) });
    const s = realSize(id, sizeId);
    return s ? dimsText(s.w, s.h) : '';
  }
  /** The paragraph under the drawing: ar.roomCaption.<room> then ar.roomNote; the 440 ml mug gets ar.mug440 alone. */
  function captionHtml({ productId, productName, sizeId, room }) {
    if (productId === 'mug' && PILOT.mug.drawAs[sizeId]) return bdi(T('ar.mug440'));
    // {product} and {size} are held by private-use marks (U+E000, never in words or names) while the template is escaped and its
    // own dimensions wrapped; then the escaped name and the isolated size go in.
    const P = '\uE000P\uE000', S = '\uE000S\uE000';
    const text = esc(T(`ar.roomCaption.${room}`, { product: P, size: S })).replace(DIM, (m) => `<bdi>${m}</bdi>`);
    const name = productName == null ? '' : String(productName);
    return text.replace(P, () => esc(name)).replace(S, () => `<bdi>${esc(captionSize(productId, sizeId))}</bdi>`) + ' ' + esc(T('ar.roomNote'));
  }

  // ---------------------------------------------------------------------------------------------------------------
  // The look: tokens. On screen they are var(--…) (the window's own names); a raster (toCanvas) needs real colours.
  // ---------------------------------------------------------------------------------------------------------------
  const VAR_TOKENS = {
    wall: 'var(--room-wall, var(--tone-warn-note, #fff8e6))', line: 'var(--line)', ink2: 'var(--ink-2)', ink3: 'var(--ink-3)',
    neutral: 'var(--tone-neutral-bg)', card: 'var(--card)',
  };
  const DEFAULT_TOKENS = { wall: '#fff8e6', line: '#e3e6ec', ink2: '#4a5160', ink3: '#646b7a', neutral: '#eef1f6', card: '#ffffff', accent: '#ca3d1a' };
  /** The tokens as colours, read from the window (or the page) so the saved picture looks like the screen. */
  function rasterTokens() {
    const out = Object.assign({}, DEFAULT_TOKENS);
    try {
      const el = root.document.querySelector('.pv-modal') || root.document.documentElement;
      const cs = root.getComputedStyle(el);
      const get = (name) => { const v = cs.getPropertyValue(name).trim(); return v && !/var\(/.test(v) ? v : ''; };
      out.wall = get('--room-wall') || get('--tone-warn-note') || out.wall;
      out.line = get('--line') || out.line; out.ink2 = get('--ink-2') || out.ink2; out.ink3 = get('--ink-3') || out.ink3;
      out.neutral = get('--tone-neutral-bg') || out.neutral; out.card = get('--card') || out.card; out.accent = get('--accent') || out.accent;
    } catch (e) { /* the defaults are the site's own values */ }
    return out;
  }

  // ---------------------------------------------------------------------------------------------------------------
  // The piece's picture as an image href
  // ---------------------------------------------------------------------------------------------------------------
  const dpr = () => Math.min(3, Math.max(1, root.devicePixelRatio || 1));
  /** A data URL of the caller's canvas, scaled down to what is drawn (twice the pixels at most) so a big print is not copied whole. */
  function hrefOf(piece, wPx, hPx, density) {
    if (!piece) return null;
    try {
      if (typeof piece === 'string') return piece;
      const doc = root.document;
      const want = Math.ceil(wPx * density * 2);
      if (doc && doc.createElement && piece.width > want * 1.25 && piece.height > 0) {
        const c = doc.createElement('canvas');
        c.width = want; c.height = Math.max(1, Math.round((want * piece.height) / piece.width));
        c.getContext('2d').drawImage(piece, 0, 0, c.width, c.height);
        return c.toDataURL('image/png');
      }
      return piece.toDataURL('image/png');
    } catch (e) { return null; } // a tainted or empty canvas: the outline stays and the labels still tell the size
  }
  /** The mug's wrap print laid round the 8.3 cm body, seen from the front: the middle part of the wrap a viewer would see
   *  (a cylinder projection: each screen column x sees the angle asin(x / r), its arc length along the wrap is r × angle). */
  function mugFrontHref(piece, bodyW, wrapCm, wPx, density) {
    const doc = root.document;
    if (!piece || typeof piece === 'string' || !doc || !doc.createElement || !piece.width) return hrefOf(piece, wPx, 1, density);
    try {
      const cols = Math.max(32, Math.min(512, Math.ceil(wPx * density * 2)));
      const out = doc.createElement('canvas');
      out.width = cols; out.height = Math.max(1, Math.round((cols * wrapCm[1]) / bodyW));
      const g = out.getContext('2d');
      const r = bodyW / 2;
      for (let i = 0; i < cols; i++) {
        const a0 = Math.asin(Math.max(-1, Math.min(1, ((i / cols) * 2 - 1)))), a1 = Math.asin(Math.max(-1, Math.min(1, (((i + 1) / cols) * 2 - 1))));
        const u0 = 0.5 + (a0 * r) / wrapCm[0], u1 = 0.5 + (a1 * r) / wrapCm[0];
        g.drawImage(piece, u0 * piece.width, 0, Math.max(1, (u1 - u0) * piece.width), piece.height, i, 0, 1, out.height);
      }
      return out.toDataURL('image/png');
    } catch (e) { return null; }
  }

  // ---------------------------------------------------------------------------------------------------------------
  // The drawing
  // ---------------------------------------------------------------------------------------------------------------
  let shadowSeq = 0;
  /** Builds the room: the SVG shapes, the labels (to be drawn as HTML or as canvas text) and the ruler numbers.
   *  mode 'screen': tokens are var(--…); mode 'raster': real colours and a denser picture. */
  function build(o, mode) {
    const { productId: product, sizeId, room, colourHex, piece } = o;
    const W = Math.max(1, Math.round(o.width)), H = Math.max(1, Math.round(o.height));
    const ln = lang();
    const rtl = ln === 'ar';
    const s = rtl ? -1 : 1; // x < 0 is the inline-start side
    const C = mode === 'raster' ? rasterTokens() : VAR_TOKENS;
    const density = mode === 'raster' ? Math.max(1, o.scale || 1) : dpr();
    const P = []; // svg parts
    const labels = []; // label pills
    const rulers = []; // ruler numbers (SVG text on screen; canvas text in a raster)
    const r1 = (v) => Math.round(v * 100) / 100;
    const shId = `rd-sh${++shadowSeq}`;
    let k, X, Y;
    const OUT = `stroke="${C.ink3}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
    const SEAM = `stroke="${C.ink3}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"`;
    const FURN = `fill="${C.neutral}" ${OUT}`;
    const SOFT = `fill="${C.card}" ${OUT}`;
    /** rect from cm (x0..x1 along the floor, y0..y1 up), mirrored for rtl. */
    const R = (x0, x1, y0, y1, attrs, rx = 0, extra = '') => {
      const a = X(x0), b = X(x1), t = Y(Math.max(y0, y1)), bt = Y(Math.min(y0, y1));
      return `<rect x="${r1(Math.min(a, b))}" y="${r1(t)}" width="${r1(Math.abs(b - a))}" height="${r1(bt - t)}" rx="${r1(rx * k)}" ${attrs} ${extra}/>`;
    };
    const line = (x0, y0, x1, y1, attrs) => `<line x1="${r1(X(x0))}" y1="${r1(Y(y0))}" x2="${r1(X(x1))}" y2="${r1(Y(y1))}" ${attrs}/>`;
    const grp = (id, w, h, inner) => `<g data-rd="${id}" data-cm="${w}×${h}">${inner}</g>`;
    /** N2 label pill centred on (x cm, y cm), kept inside the drawing (est = estimated px width; `of` = the thing it names). */
    let ZONE = 4; // px kept free on the inline-start side (the ruler and its numbers)
    const pill = (x, y, html, { own = false, est, free = false, wrap = 0, of = '' } = {}) => {
      const zs = free ? 4 : ZONE;
      const w = wrap || est || Math.max(36, plain(html).length * 6.9 + 22);
      const lo = (s > 0 ? zs : 4) + w / 2, hi = W - (s > 0 ? 4 : zs) - w / 2;
      const cx = Math.min(Math.max(X(x), lo), hi);
      labels.push({ cx: r1(cx), cy: r1(Y(y)), w: r1(w), two: Boolean(wrap), html: wrap ? html.replace(': ', ':<br/>') : html, own, of });
    };
    /** a dimension line with 6 px end ticks (white under-stroke), horizontal or vertical, in cm. */
    const dim = (x0, y0, x1, y1) => {
      const hz = y0 === y1;
      const t = 3; // half tick in px
      let d = `M${r1(X(x0))},${r1(Y(y0))} L${r1(X(x1))},${r1(Y(y1))}`;
      if (hz) d += ` M${r1(X(x0))},${r1(Y(y0) - t)} v${2 * t} M${r1(X(x1))},${r1(Y(y1) - t)} v${2 * t}`;
      else d += ` M${r1(X(x0) - t)},${r1(Y(y0))} h${2 * t} M${r1(X(x1) - t)},${r1(Y(y1))} h${2 * t}`;
      return `<path d="${d}" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/><path d="${d}" stroke="${C.ink2}" stroke-width="1.5" stroke-linecap="round" fill="none"/>`;
    };
    /** a ruler number: plain 12 px 700 --ink-2 text on the wall, just to the inline-end of the tick. */
    const rnum = (xcm, y, text) => rulers.push({ x: r1(X(xcm) + s * 12), y: r1(Y(y)), text });

    const size = drawSize(product, sizeId) || { w: 0, h: 0 };
    const pw = size.w, ph = size.h;
    const pdef = PILOT[product];
    const sizeKnown = Boolean(realSize(product, sizeId)) || Boolean(pdef.drawAs && pdef.drawAs[sizeId]);

    /** the piece's picture (or, without it, its outline) at its place: x0/x1 along the floor, `bottom` its lower edge, in cm. */
    function pieceShape(x0, yBottom, { frame, board, planView }) {
      const left = Math.min(X(x0), X(x0 + pw)), top = planView ? Y(yBottom) : Y(yBottom + ph);
      const wPx = pw * k, hPx = ph * k;
      const g = [];
      const href = hrefOf(piece, wPx, hPx, density);
      const filt = `filter="url(#${shId})"`;
      if (frame && href) g.push(R(x0 - frame, x0 + pw + frame, yBottom - frame, yBottom + ph + frame, `data-rd="frame" fill="${colourHex || DEFAULT_FRAME}" ${filt}`, 0.3));
      if (board && href) g.push(`<rect x="${r1(left)}" y="${r1(top)}" width="${r1(wPx)}" height="${r1(hPx)}" fill="${colourHex || DEFAULT_BOARD}" ${filt}/>`);
      if (href) {
        g.push(`<image data-rd="piece" data-cm="${pw}×${ph}" href="${href}" x="${r1(left)}" y="${r1(top)}" width="${r1(wPx)}" height="${r1(hPx)}" preserveAspectRatio="none" ${frame || board ? '' : filt}/>`);
        g.push(`<rect x="${r1(left + 0.5)}" y="${r1(top + 0.5)}" width="${r1(wPx - 1)}" height="${r1(hPx - 1)}" fill="none" stroke="rgba(0,0,0,.2)" stroke-width="1"/>`);
        if (frame) g.push(R(x0 - frame, x0 + pw + frame, yBottom - frame, yBottom + ph + frame, 'fill="none" stroke="rgba(0,0,0,.2)" stroke-width="1"', 0.3));
      } else {
        // the picture is not ready (or could not be made): the piece's outline at its size, never a blank
        g.push(`<rect data-rd="piece" data-cm="${pw}×${ph}" x="${r1(left + 0.75)}" y="${r1(top + 0.75)}" width="${r1(wPx - 1.5)}" height="${r1(hPx - 1.5)}" fill="rgba(255,255,255,.35)" stroke="${C.ink2}" stroke-width="1.5" stroke-dasharray="6 4"/>`);
      }
      P.push(g.join(''));
    }

    if (room === 'living' || room === 'bedroom') {
      k = H / (WALL.top + WALL.wall + WALL.floor);
      X = (x) => W / 2 + s * x * k;
      Y = (y) => (WALL.top + WALL.wall - y) * k;
      const half = W / k / 2; // half the visible width, in cm
      P.push(`<rect data-rd="wall" x="0" y="0" width="${W}" height="${H}" fill="${C.wall}"/>`);
      P.push(`<rect x="0" y="0" width="${W}" height="${r1(WALL.top * k)}" fill="${C.line}"/>`, line(-half - 5, WALL.wall, half + 5, WALL.wall, OUT));
      P.push(`<rect x="0" y="${r1(Y(0))}" width="${W}" height="${r1(WALL.floor * k)}" fill="${C.line}"/>`);
      P.push(R(-half - 5, half + 5, 0, 8, `fill="${C.card}" ${SEAM}`)); // skirting board 8 cm
      P.push(line(-half - 5, 0, half + 5, 0, OUT));
      // height ruler, every 10 cm, long ticks and numbers every 50 cm
      const rx = -half + 10 / k;
      const tk = [];
      for (let y = 0; y <= 270; y += 10) {
        const long = y % 50 === 0 || y === 270;
        tk.push(`M${r1(X(rx))},${r1(Y(y))} h${r1(s * (long ? 8 : 4))}`);
      }
      P.push(`<path data-rd="ruler" data-cm="270" d="M${r1(X(rx))},${r1(Y(0))} V${r1(Y(270))} ${tk.join(' ')}" stroke="${C.ink2}" stroke-width="1.5" stroke-linecap="round" fill="none"/>`);
      for (let y = 50; y <= 250; y += 50) rnum(rx, y, num(y));
      rnum(rx, 270 - 7 / k, T('ar.thing.ceiling')); // the ceiling
      ZONE = 10 + 12 + 30; // ruler + its numbers

      let topOf;
      if (room === 'living') {
        topOf = THINGS.sofa[1];
        const sw = THINGS.sofa[0] / 2, arm = 18;
        // back cushions (behind), frame, seat cushions, arms (in front), legs
        const third = (2 * (sw - arm)) / 3;
        const g = [];
        for (let i = 0; i < 3; i++) g.push(R(-sw + arm + i * third + 0.5, -sw + arm + (i + 1) * third - 0.5, 40, 85, SOFT, 5));
        g.push(R(-sw, sw, 8, 31, FURN, 3));
        for (let i = 0; i < 3; i++) g.push(R(-sw + arm + i * third + 0.5, -sw + arm + (i + 1) * third - 0.5, 29, 45, SOFT, 3));
        g.push(R(-sw, -sw + arm, 8, 62, FURN, 6), R(sw - arm, sw, 8, 62, FURN, 6));
        g.push(R(-sw + 6, -sw + 10, 0, 8, FURN, 1), R(sw - 10, sw - 6, 0, 8, FURN, 1));
        P.push(grp('sofa', THINGS.sofa[0], THINGS.sofa[1], g.join('')));
        // side table 50 cm, inline-end side
        const t0 = sw + 6, t1 = sw + 6 + THINGS.sideTable[0];
        P.push(grp('sideTable', THINGS.sideTable[0], THINGS.sideTable[1], R(t0 + 2, t0 + 5, 0, 47, FURN, 0.5) + R(t1 - 5, t1 - 2, 0, 47, FURN, 0.5) + R(t0 + 3, t1 - 3, 14, 17, FURN, 0.5) + R(t0, t1, 46, 50, FURN, 1)));
        // light switch, centre at 120 cm, inline-end side above the side table
        const sx = sw + 16;
        P.push(grp('switch', THINGS.switch[0], THINGS.switch[1], R(sx - 4, sx + 4, 116, 124, SOFT, 1) + R(sx - 1.5, sx + 1.5, 117.8, 122.2, `fill="${C.neutral}" ${SEAM}`, 0.6)));
        // labels. Floor band: row 1 the sofa's width line and pill (18 px under the floor line), row 2 the side table (34 px lower)
        P.push(dim(-sw, -18 / k, sw, -18 / k));
        pill(0, -18 / k, bdi(T('ar.thing.sofa')), { of: 'sofa' });
        pill(0, 64, bdi(T('ar.thing.sofaBack')), { of: 'sofa' });
        pill(0, 37, bdi(T('ar.thing.seat')), { of: 'sofa' });
        pill((t0 + t1) / 2, -52 / k, bdi(T('ar.thing.sideTable')), { free: true, of: 'sideTable' });
        pill(sx, 124 + (6 + 24) / k, bdi(T('ar.thing.switch')), { wrap: 112, of: 'switch' }); // two lines, 6 px above the switch so the switch shows
      } else {
        topOf = THINGS.bed[1];
        const bw = THINGS.bed[0] / 2;
        const g = [];
        g.push(R(-bw, bw, 0, 110, FURN, 5)); // headboard
        for (const x of [-bw / 2, 0, bw / 2]) g.push(line(x, 62, x, 104, SEAM));
        g.push(R(-bw + 8, -4, 50, 68, SOFT, 7), R(4, bw - 8, 50, 68, SOFT, 7)); // pillows
        g.push(R(-bw, bw, 8, 32, FURN, 2)); // frame
        g.push(R(-bw + 1, bw - 1, 30, 55, SOFT, 4)); // mattress and cover
        g.push(line(-bw + 3, 46, bw - 3, 46, SEAM));
        g.push(R(-bw + 4, -bw + 9, 0, 8, FURN, 1), R(bw - 9, bw - 4, 0, 8, FURN, 1));
        P.push(grp('bed', THINGS.bed[0], THINGS.bed[1], g.join('')));
        // bedside table 55 cm with a 40 cm lamp, inline-end side
        const t0 = bw + 6, t1 = bw + 6 + THINGS.bedside[0], tc = (t0 + t1) / 2;
        P.push(grp('bedside', THINGS.bedside[0], THINGS.bedside[1], R(t0 + 2, t0 + 5, 0, 10, FURN, 0.5) + R(t1 - 5, t1 - 2, 0, 10, FURN, 0.5) + R(t0, t1, 9, 55, FURN, 2) + line(t0 + 2, 34, t1 - 2, 34, SEAM) + R(tc - 4, tc + 4, 43, 45, `fill="${C.ink3}" stroke="none"`, 1)));
        P.push(grp('lamp', THINGS.lamp[0], THINGS.lamp[1], R(tc - 7, tc + 7, 55, 58, FURN, 1) + R(tc - 0.8, tc + 0.8, 58, 76, FURN, 0.4)
          + `<path d="M${r1(X(tc - 13))},${r1(Y(76))} L${r1(X(tc + 13))},${r1(Y(76))} L${r1(X(tc + 9))},${r1(Y(95))} L${r1(X(tc - 9))},${r1(Y(95))} Z" fill="${C.card}" ${OUT}/>`));
        P.push(dim(-bw, -18 / k, bw, -18 / k));
        pill(0, -18 / k, bdi(T('ar.thing.bed')), { of: 'bed' });
        pill(0, 80, bdi(T('ar.thing.headboard')), { of: 'bed' });
        pill(0, 39, bdi(T('ar.thing.mattress')), { of: 'bed' });
        pill(tc, -52 / k, bdi(T('ar.thing.bedside')), { free: true, of: 'bedside' });
        pill(tc, 110 + 30 / k, bdi(T('ar.thing.lamp')), { wrap: 110, of: 'lamp' }); // above the headboard's height, clear of it
      }
      // The hanging rule (#323, E9 point 6): centred over the sofa or the bed, the piece's MIDDLE at 150 cm (eye height);
      // if that leaves less than 25 cm above the sofa's back (85) or the headboard (110) it goes up until there are 25 cm.
      // The poster's frame band counts as part of the piece (the band is its lowest edge), so the 25 cm is clear air.
      const band = pdef.band || 0;
      const bottom = Math.max(topOf + WALL.gap + band, WALL.eye - ph / 2);
      const x0 = -pw / 2;
      if (sizeKnown) {
        pieceShape(x0, bottom, { frame: band, board: product === 'calligraphypanel' });
        // size lines stay on the piece (no tick on this tab). The height line and its pill are on the inline-start side (the
        // ruler's side: the inline-end side is the light switch's); the width line is under the piece.
        const gap = band + 8 / k; // 8 px beyond the piece (and its frame)
        const gapT = band + 13 / k; // the width line sits under the bottom edge, its pill clear of the piece
        P.push(dim(x0 - gap, bottom, x0 - gap, bottom + ph));
        const ht = cmText(ph), he = plain(ht).length * 6.9 + 22;
        pill(x0 - gap - (4 + he / 2) / k, bottom + ph / 2, ht, { est: he, free: true, of: 'piece' }); // outside the line
        // the width line under the bottom edge; when it is shorter than its pill + 16 px the pill goes beside the line
        // (inline-start, 6 px beyond the height line), so both ends of the line show
        P.push(dim(x0, bottom - gapT, x0 + pw, bottom - gapT));
        const wt = cmText(pw), we = plain(wt).length * 6.9 + 22;
        if (pw * k >= we + 16) pill(x0 + pw / 2, bottom - gapT, wt, { free: true, est: we, of: 'piece' });
        else pill(x0 - gap - (6 + we / 2) / k, bottom - gapT, wt, { free: true, est: we, of: 'piece' });
      }
    } else if (room === 'prayer') {
      // plan from above: the mock's convention: y runs up the page, so a distance d from the wall is y = -d (D(d))
      const WALLT = PRAYER.wall, DEPTH = PRAYER.depth;
      k = H / (WALLT + DEPTH);
      X = (x) => W / 2 + s * x * k;
      Y = (y) => (WALLT - y) * k;
      const D = (d) => -d; // distance from the wall -> our y
      P.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="${C.line}"/>`);
      // tiles 60 × 60, a column centred under the mat
      const t = [];
      for (let x = -30 - 60 * 8; x <= 30 + 60 * 8; x += 60) t.push(`M${r1(X(x))},${r1(Y(0))} V${H}`);
      for (let d = 60; d <= DEPTH; d += 60) t.push(`M0,${r1(Y(D(d)))} H${W}`);
      P.push(`<path data-rd="tiles" data-cm="60×60" d="${t.join(' ')}" stroke="${C.ink2}" stroke-width="1" fill="none"/>`);
      P.push(`<rect data-rd="wall" x="-4" y="-2" width="${W + 8}" height="${r1(WALLT * k + 2)}" fill="${C.wall}" ${OUT}/>`); // the wall, seen from above
      // the mat: short side to the wall, 8 cm from it, seen from above
      const m0 = PRAYER.gap;
      if (sizeKnown) {
        pieceShape(-pw / 2, D(m0), { planView: true, frame: 0 });
        // the mat's size lines: the width under its foot, the height beside its inline-end edge, their pills clear of the mat
        // (the mock centred each pill on its line, which put it over the mat's edge: the notes say no label touches the piece)
        const g = 8 / k, gt = 13 / k;
        P.push(dim(-pw / 2, D(m0 + ph + gt), pw / 2, D(m0 + ph + gt)));
        pill(0, D(m0 + ph + gt), cmText(pw), { of: 'piece' });
        P.push(dim(pw / 2 + g, D(m0), pw / 2 + g, D(m0 + ph)));
        const ht = cmText(ph), he = plain(ht).length * 6.9 + 22;
        pill(pw / 2 + g + (4 + he / 2) / k, D(m0 + ph / 2), ht, { est: he, free: true, of: 'piece' });
      }
      // one tile measured: a line exactly one tile long, from the row line at 60 cm to the row line at 120 cm, 8 px beyond the
      // mat's inline-start side (the mat's own height line is on its inline-end side); its pill outside it
      const tx = -pw / 2 - 8 / k;
      P.push(dim(tx, D(60), tx, D(120)));
      pill(tx - (6 + 48) / k, D(90), bdi(T('ar.thing.tile')), { wrap: 96, free: true, of: 'tiles' });
      // slippers, 28 cm, toes to the mat, inline-end column below it
      const sl = (cx, d0) => {
        const L0 = d0, L1 = d0 + THINGS.slippers[1], w = THINGS.slippers[0];
        // a sole: rounded toe (towards the wall), narrower heel; the heel curve's control points sit so it reaches L1 exactly
        const p = `M${r1(X(cx))},${r1(Y(D(L0)))} C${r1(X(cx + w / 2))},${r1(Y(D(L0)))} ${r1(X(cx + w / 2))},${r1(Y(D(L0 + 6)))} ${r1(X(cx + w / 2))},${r1(Y(D(L0 + 10)))} L${r1(X(cx + w / 2 - 1))},${r1(Y(D(L1 - 5)))} C${r1(X(cx + w / 2 - 1))},${r1(Y(D(L1 + 5 / 0.75 - 5)))} ${r1(X(cx - w / 2 + 1))},${r1(Y(D(L1 + 5 / 0.75 - 5)))} ${r1(X(cx - w / 2 + 1))},${r1(Y(D(L1 - 5)))} L${r1(X(cx - w / 2))},${r1(Y(D(L0 + 10)))} C${r1(X(cx - w / 2))},${r1(Y(D(L0 + 6)))} ${r1(X(cx - w / 2))},${r1(Y(D(L0)))} ${r1(X(cx))},${r1(Y(D(L0)))} Z`;
        return `<path d="${p}" fill="${C.neutral}" ${OUT}/>` + R(cx - w / 2 + 0.6, cx + w / 2 - 0.6, D(L0 + 7), D(L0 + 12), `fill="${C.card}" ${SEAM}`, 1.5);
      };
      const sd = m0 + ph + 20;
      P.push(grp('slippers', THINGS.slippers[0], THINGS.slippers[1], sl(42, sd) + sl(55, sd)));
      pill(48.5, D(sd + THINGS.slippers[1] + 18 / k), bdi(T('ar.thing.slippers')), { of: 'slippers' });
    } else if (room === 'desk') {
      k = Math.min(H / (DESK.above + DESK.below), W / DESK.width);
      const oy = (H - (DESK.above + DESK.below) * k) / 2;
      X = (x) => W / 2 + s * x * k;
      Y = (y) => oy + (DESK.above - y) * k;
      const half = W / k / 2;
      P.push(`<rect data-rd="wall" x="0" y="0" width="${W}" height="${H}" fill="${C.wall}"/>`);
      P.push(R(-half - 2, half + 2, -(H / k), -3, FURN, 0)); // the desk's front, to the bottom of the drawing
      P.push(R(-half - 2, half + 2, -3, 0, FURN, 0)); // desk top, 3 cm
      // ruler 0..25 cm, every 1 cm, numbers every 5
      const rx = -half + 8 / k;
      const tk = [];
      for (let y = 0; y <= 25; y += 1) tk.push(`M${r1(X(rx))},${r1(Y(y))} h${r1(s * (y % 5 === 0 ? 8 : 4))}`);
      P.push(`<path data-rd="ruler" data-cm="25" d="M${r1(X(rx))},${r1(Y(0))} V${r1(Y(25))} ${tk.join(' ')}" stroke="${C.ink2}" stroke-width="1.5" stroke-linecap="round" fill="none"/>`);
      for (let y = 5; y <= 20; y += 5) rnum(rx, y, num(y));
      pill(rx + (12 + 27) / k, 25, cmText(25), { est: 54, free: true, of: 'ruler' });
      ZONE = 8 + 12 + 22;
      // can 6.6 × 11.5, inline-start side
      const c0 = -17, c1 = c0 + THINGS.can[0];
      P.push(grp('can', THINGS.can[0], THINGS.can[1], R(c0 + 0.4, c1 - 0.4, 0, 0.6, FURN, 0.3) + R(c0, c1, 0.5, 10.9, FURN, 0.4) + R(c0 + 0.6, c1 - 0.6, 10.8, 11.5, FURN, 0.3) + line(c0 + 0.3, 3, c1 - 0.3, 3, SEAM) + line(c0 + 0.3, 8.4, c1 - 0.3, 8.4, SEAM)));
      // pencil 17.5 cm lying, inline-end side
      const p0 = 7.6, p1 = p0 + THINGS.pencil[0], ph2 = THINGS.pencil[1];
      P.push(grp('pencil', THINGS.pencil[0], ph2, R(p0, p0 + 1.4, 0, ph2, `fill="${C.card}" ${SEAM}`, 0.3) + R(p0 + 1.4, p1 - 2.2, 0, ph2, FURN, 0) + `<path d="M${r1(X(p1 - 2.2))},${r1(Y(0))} L${r1(X(p1))},${r1(Y(ph2 / 2))} L${r1(X(p1 - 2.2))},${r1(Y(ph2))} Z" fill="${C.card}" ${SEAM}/>`));
      // the mug (the desk always draws the measured 325 ml one): its print on a white body, the handle on the inline-end side
      const mw = pw, mh = ph; // 8.3 × 9.7
      const m0 = -mw / 2, m1 = mw / 2;
      const body = `M${r1(X(m0))},${r1(Y(mh))} L${r1(X(m1))},${r1(Y(mh))} L${r1(X(m1))},${r1(Y(0.7))} Q${r1(X(m1))},${r1(Y(0))} ${r1(X(m1 - 0.7))},${r1(Y(0))} L${r1(X(m0 + 0.7))},${r1(Y(0))} Q${r1(X(m0))},${r1(Y(0))} ${r1(X(m0))},${r1(Y(0.7))} Z`;
      const handle = `M${r1(X(m1 - 0.2))},${r1(Y(mh * 0.8))} C${r1(X(m1 + 3.6))},${r1(Y(mh * 0.86))} ${r1(X(m1 + 3.6))},${r1(Y(mh * 0.2))} ${r1(X(m1 - 0.2))},${r1(Y(mh * 0.26))}`;
      P.push(`<g data-rd="mug" data-cm="${mw}×${mh}" filter="url(#${shId})"><path d="${handle}" fill="none" stroke="rgba(0,0,0,.2)" stroke-width="${r1(1.25 * k + 2)}" stroke-linecap="round"/><path d="${handle}" fill="none" stroke="#fff" stroke-width="${r1(1.25 * k)}" stroke-linecap="round"/><path data-rd="piece" data-cm="${mw}×${mh}" d="${body}" fill="#fff" stroke="rgba(0,0,0,.2)" stroke-width="1"/></g>`);
      // the wrap print (21.9 × 8.88 cm), the middle part a viewer sees, laid on the body: the full width, 8.88 cm of its height, centred
      const wrap = pdef.wrap;
      const href = piece ? mugFrontHref(piece, mw, wrap, mw * k, density) : null;
      if (href) {
        P.push(`<image data-rd="print" data-cm="${mw}×${wrap[1]}" href="${href}" x="${r1(Math.min(X(m0), X(m1)))}" y="${r1(Y(mh / 2 + wrap[1] / 2))}" width="${r1(mw * k)}" height="${r1(wrap[1] * k)}" preserveAspectRatio="none"/>`);
        P.push(line(m0 + 0.15, mh - 0.35, m1 - 0.15, mh - 0.35, 'stroke="rgba(0,0,0,.12)" stroke-width="1"'));
      }
      const g = 8 / k;
      const gt = 16 / k;
      P.push(dim(m0, mh + gt, m1, mh + gt));
      const mt = cmText(8.3), me = plain(mt).length * 6.9 + 22;
      if (mw * k >= me + 16) pill(0, mh + gt, mt, { free: true, est: me, of: 'piece' });
      else pill(0, mh + gt + (6 + 14) / k, mt, { free: true, est: me, of: 'piece' }); // above the line, both its ends show
      // the height line beyond the handle (inline-end side), its pill outside it: clear of the mug and the can
      const hx = m1 + 0.75 * 3.6 + g;
      P.push(dim(hx, 0, hx, mh));
      pill(hx + (4 + 30) / k, mh / 2, cmText(9.7), { free: true, est: 60, of: 'piece' });
      // the can's and the pencil's labels sit on the desk's front, under each
      pill((c0 + c1) / 2, -3 - 28 / k, bdi(T('ar.thing.can')), { free: true, wrap: 150, of: 'can' });
      pill((p0 + p1) / 2, -3 - 28 / k, bdi(T('ar.thing.pencil')), { free: true, of: 'pencil' });
    }

    const defs = `<defs><filter id="${shId}" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="1" stdDeviation="1" flood-color="rgb(16,24,40)" flood-opacity=".06"/><feDropShadow dx="0" dy="4" stdDeviation="8" flood-color="rgb(16,24,40)" flood-opacity=".06"/><feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="rgb(16,24,40)" flood-opacity=".10"/></filter></defs>`;
    return { W, H, k: Math.round(k * 1000) / 1000, room, rtl, defs, shapes: P.join(''), labels, rulers, tokens: C, product, sizeId, productName: o.productName };
  }

  const attr = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  /** The room as an SVG string. On screen the labels are HTML in <foreignObject>; `foreign` false leaves labels and numbers out
   *  (they are then drawn on the canvas as text). */
  function svgString(b, foreign) {
    const dir = b.rtl ? 'rtl' : 'ltr';
    let top = '';
    if (foreign) {
      top += b.rulers.map((r) => `<text data-rd="ruler-num" x="${r.x}" y="${r.y}" dy="0.35em" text-anchor="start" direction="${dir}" font-size="12" font-weight="700" fill="${b.tokens.ink2}">${esc(r.text)}</text>`).join('');
      top += b.labels.map((l) => {
        const own = l.own ? ' is-own' : '';
        if (l.two) return `<foreignObject x="${Math.round((l.cx - l.w / 2) * 100) / 100}" y="${Math.round((l.cy - 24) * 100) / 100}" width="${l.w}" height="48"><div xmlns="http://www.w3.org/1999/xhtml" class="rd-lbl is-two" dir="${dir}" data-for="${l.of}"><span class="rd-pill${own}">${l.html}</span></div></foreignObject>`;
        const fw = l.w + 40;
        return `<foreignObject x="${Math.round((l.cx - fw / 2) * 100) / 100}" y="${Math.round((l.cy - 14) * 100) / 100}" width="${Math.round(fw * 100) / 100}" height="28"><div xmlns="http://www.w3.org/1999/xhtml" class="rd-lbl" dir="${dir}" data-for="${l.of}"><span class="rd-pill${own}">${l.html}</span></div></foreignObject>`;
      }).join('');
    }
    return `<svg class="rd-room" xmlns="http://www.w3.org/2000/svg" width="${b.W}" height="${b.H}" viewBox="0 0 ${b.W} ${b.H}" data-k="${b.k}" data-room="${b.room}"${foreign ? ` role="img" aria-label="${attr(ariaText(b))}"` : ''}>${b.defs}${b.shapes}${top}</svg>`;
  }
  /** What a screen reader says for the drawing: the caption's sentence when the product's name is known, else the room's name. */
  function ariaText(b) {
    try {
      if (b.productName) return plain(captionHtml({ productId: b.product, productName: b.productName, sizeId: b.sizeId, room: b.room }));
      return `${T('ar.roomTab')}: ${T('ar.room.' + b.room)}`;
    } catch (e) { return ''; }
  }

  function check(o) {
    if (!o || !isPilot(o.productId)) throw new Error('POD_ROOM: not a pilot product: ' + (o && o.productId));
    if (!PILOT[o.productId].rooms.includes(o.room)) throw new Error(`POD_ROOM: ${o.productId} has no room ${o.room}`);
    if (!drawSize(o.productId, o.sizeId)) throw new Error(`POD_ROOM: ${o.productId} has no size ${o.sizeId}`);
    if (!(o.width > 0 && o.height > 0)) throw new Error('POD_ROOM: width and height are needed');
  }
  /** Replaces the container's content with the drawing; the language is POD.lang. Returns { k } (px per cm). */
  function draw(container, o) {
    check(o);
    const b = build(o, 'screen');
    container.innerHTML = svgString(b, true);
    return { k: b.k };
  }

  // ---------------------------------------------------------------------------------------------------------------
  // «حفظ الصورة»: the same room in a canvas, labels as canvas text
  // ---------------------------------------------------------------------------------------------------------------
  const FONT_PX = 12;
  /** a pill label's text for a canvas: <bdi> becomes the Unicode isolate pair, <br/> a new line. */
  const labelLines = (html) => plain(html.replace(/<bdi>/g, '⁨').replace(/<\/bdi>/g, '⁩').replace(/<br\/>/g, '\n')).split('\n');
  function roundRect(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new root.Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('POD_ROOM: the room could not be drawn into a canvas'));
      img.src = src;
    });
  }
  /** The labels and ruler numbers of a built room drawn on `g` (CSS px; the caller scales the context). */
  function drawLabels(g, b) {
    const family = (root.getComputedStyle && root.document.body && root.getComputedStyle(root.document.body).fontFamily) || 'sans-serif';
    g.font = `700 ${FONT_PX}px ${family}`;
    g.direction = b.rtl ? 'rtl' : 'ltr';
    g.textBaseline = 'middle';
    g.fillStyle = b.tokens.ink2;
    g.textAlign = 'start';
    for (const r of b.rulers) g.fillText(r.text, r.x, r.y);
    g.textAlign = 'center';
    for (const l of b.labels) {
      const lines = labelLines(l.html);
      const lh = FONT_PX * 1.4;
      const widest = Math.max(...lines.map((t) => g.measureText(t).width));
      const pw = l.two ? Math.min(l.w, widest + 18) : widest + 18;
      const ph = lines.length * lh + 6;
      g.save();
      g.shadowColor = 'rgba(20,16,10,.16)'; g.shadowBlur = 4; g.shadowOffsetY = 1;
      g.fillStyle = 'rgba(255,255,255,.94)';
      roundRect(g, l.cx - pw / 2, l.cy - ph / 2, pw, ph, l.two ? 12 : 999);
      g.fill();
      g.restore();
      g.fillStyle = l.own ? (b.tokens.accent || DEFAULT_TOKENS.accent) : b.tokens.ink2;
      lines.forEach((t, i) => g.fillText(t, l.cx, l.cy - ph / 2 + 3 + lh * (i + 0.5)));
    }
  }
  /** The room as a canvas: width × scale by height × scale pixels (scale 1 by default), the labels drawn as canvas text with the
   *  same positions and words as on screen. A promise of the canvas. */
  async function toCanvas(o) {
    check(o);
    const scale = o.scale > 0 ? o.scale : 1;
    const b = build(o, 'raster');
    const img = await loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgString(b, false)));
    const doc = root.document;
    if (doc.fonts && doc.fonts.ready) { try { await doc.fonts.ready; } catch (e) { /* the fallback font is fine */ } }
    const c = doc.createElement('canvas');
    c.width = Math.round(b.W * scale); c.height = Math.round(b.H * scale);
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, c.width, c.height);
    g.scale(scale, scale);
    drawLabels(g, b);
    return c;
  }

  root.POD_ROOM = { PILOT, THINGS, isPilot, realSize, rooms, sizeWords, sizeWordsHtml, captionHtml, draw, toCanvas };
})(typeof window !== 'undefined' ? window : globalThis);
