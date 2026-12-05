// «شوفه في مكانك» (#323): N3, the room drawing. Designer B, 5 Dec 2026.
//
// bRoom({ product, sizeId, room, lang, width, height, colour, flat, lines }) returns an SVG string.
//
// ONE SCALE FOR EVERYTHING. Every shape is computed from real centimetres and multiplied by k (px per cm):
//   wall rooms (living, bedroom): k = height / 316  (12 cm of ceiling slab + 270 cm wall + 34 cm of floor band)
//   prayer corner (plan from above): k = height / 204  (14 cm wall + 190 cm of floor)
//   desk (front view):               k = min(height / 46, width / 62)
// Heights are never cropped (k comes from the height); at narrow widths the sides are cropped around the piece.
// The SVG carries data-k (px per cm) and every known-size thing carries data-cm="w×h" so a script can check it.
//
// Colours are the named tokens only (ds-check item 9): wall var(--bg), floor var(--line), furniture
// var(--tone-neutral-bg) with a 2 px var(--ink-3) outline, soft parts (cushions, mattress, plate) var(--card) with the same
// outline, rulers / tile lines / size lines var(--ink-2). Inner seams are 1.5 px, outlines 2 px, all round joins.
// The piece keeps its own picture, with the --shadow values and a 1 px rgba(0,0,0,.2) edge.
// Labels are the N2 pill (.ar-pill, designer A's win-shared.css) in a <foreignObject>, numbers in the page's digits,
// every dimension inside <bdi>. The drawing's coordinate system is physical (it is a picture); right to left mirrors
// it: the ruler is always on the inline-start side, the side table / bedside table / handle on the inline-end side.
(function (root) {
  'use strict';

  const SIZES = { // cm, from src/products.js (size labels) and ux-spec.md section 3
    poster: { '30x40': [30, 40], '45x60': [45, 60] },
    canvas: { '30x45': [30, 45], '40x60': [40, 60], '60x90': [60, 90] },
    canvaswide: { '30x45': [45, 30], '40x60': [60, 40], '60x90': [90, 60] },
    calligraphypanel: { '40x80': [40, 80], '60x120': [60, 120] },
    prayermat: { '65x115': [65, 115] },
    mug: { '11oz': [8.3, 9.7], '15oz': [8.3, 9.7] }, // 15 oz is not measured: the 325 ml mug is drawn for both (section 11)
  };
  const FRAME = { black: '#1d1d1f', white: '#f6f6f4', oak: '#b9895a', walnut: '#5b3b26' }; // poster frame hex, src/products.js
  const PRODUCT = {
    // the products' own names (src/products.js), as {product} of ar.roomCaption
    poster: ['Framed Poster', 'بوستر بإطار'], canvas: ['Canvas Print (portrait)', 'لوحة كانفاس (طولية)'], canvaswide: ['Canvas Print (landscape)', 'لوحة كانفاس (عرضية)'],
    calligraphypanel: ['Tall Calligraphy Wall Panel', 'لوحة كاليجرافي طولية خشب'], prayermat: ['Personalised Prayer Mat', 'سجادة صلاة باسمك'], mug: ['Ceramic Mug', 'مج سيراميك'],
  };
  // Labels of the known-size things: ux-spec.md section 11, ar.thing.* letter for letter. {n} etc. are the page's
  // digits; every dimension is wrapped in <bdi> by label().
  const L = {
    sofa: ['Sofa: {n cm} wide', 'الكنبة: عرض {n cm}'], back: ['Back: {n cm} high', 'الضهر: ارتفاع {n cm}'], seat: ['Seat: {n cm} high', 'القعدة: ارتفاع {n cm}'],
    sideTable: ['Side table: {n cm} high', 'الترابيزة: ارتفاع {n cm}'], switch: ['Light switch: {n cm} up', 'مفتاح النور: على ارتفاع {n cm}'],
    bed: ['Bed: {n cm} wide', 'السرير: عرض {n cm}'], headboard: ['Headboard: {n cm} high', 'ضهر السرير: ارتفاع {n cm}'], mattress: ['Mattress: {n cm} high', 'المرتبة: ارتفاع {n cm}'],
    bedside: ['Bedside table: {n cm} high', 'الكومودينو: ارتفاع {n cm}'], lamp: ['Lamp: {n cm} tall', 'الأباجورة: طولها {n cm}'],
    tile: ['Floor tile: {a × b cm}', 'البلاطة: {a × b cm}'], slippers: ['Slippers: {n cm} long', 'الشبشب: طوله {n cm}'],
    can: ['{c ml} can: {a cm} wide, {b cm} tall', 'كانز {c ml}: عرض {a}، طول {b cm}'], pencil: ['Pencil: {n cm} long', 'قلم رصاص: طوله {n cm}'],
    cm: ['{n cm}', '{n cm}'], ml: ['{n ml}', '{n ml}'],
  };
  // ar.roomCaption's {thing} and {thingSize} (section 11: fixed per room, so the gender is fixed too).
  const THING = {
    living: [['sofa', 'الكنبة'], ['{200 cm} wide', 'عرضها {200 cm}']], bedroom: [['bed', 'السرير'], ['{160 cm} wide', 'عرضه {160 cm}']],
    prayer: [['floor tiles', 'البلاط'], ['{60 × 60 cm}', '{60 × 60 cm}']], desk: [['can', 'الكانز'], ['{6.6 × 11.5 cm}', '{6.6 × 11.5 cm}']],
  };

  const num = (lang, n) => new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', { maximumFractionDigits: 1 }).format(n);
  const word = (lang, pair) => pair[lang === 'ar' ? 1 : 0];
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  /** Fills {…} groups: a group is a dimension (names or numbers, ×, unit cm / ml), written in the page's digits and
   *  units inside one <bdi>. Params: { n, a, b, c }. */
  function fill(lang, tpl, p = {}) {
    return esc(tpl).replace(/\{([^}]+)\}/g, (m, g) => {
      const out = g.replace(/[a-z]\b(?!\w)|[0-9.]+/g, (t) => {
        if (/^[0-9.]+$/.test(t)) return num(lang, Number(t));
        return t in p ? num(lang, p[t]) : t;
      }).replace(/\bcm\b/, lang === 'ar' ? 'سم' : 'cm').replace(/\bml\b/, lang === 'ar' ? 'مل' : 'ml');
      return '<bdi>' + out + '</bdi>';
    });
  }
  function label(lang, key, p) { return fill(lang, word(lang, L[key]), p); }
  /** "45 × 60 cm" in the page's digits (the size words of ux-spec.md section 3). */
  function sizeWords(lang, product, sizeId) {
    const [w, h] = SIZES[product][sizeId];
    // ux-spec section 11: {size} is the dimensions only (no depth / thickness in the caption)
    if (product === 'mug') return `${num(lang, sizeId === '15oz' ? 440 : 325)} ${lang === 'ar' ? 'مل' : 'ml'}`;
    return `${num(lang, w)} × ${num(lang, h)} ${lang === 'ar' ? 'سم' : 'cm'}`;
  }
  /** ar.roomCaption (section 11), letter for letter: «{product} {size}، بنفس مقياس {thing} ({thingSize}).»
   *  The 440 ml mug (not measured yet) gets ar.mug440 instead. ar.roomNote follows in the same paragraph (b-win.js). */
  function caption({ product, sizeId, room, lang, productName }) {
    if (product === 'mug' && sizeId === '15oz') {
      return lang === 'ar' ? 'الرسم بيوري مج الـ <bdi>٣٢٥ مل</bdi>، ومج الـ <bdi>٤٤٠ مل</bdi> أكبر منه شوية.'
        : 'The drawing shows the <bdi>325 ml</bdi> mug; the <bdi>440 ml</bdi> one is a little bigger.';
    }
    const [thingPair, tsPair] = THING[room];
    const thing = word(lang, thingPair);
    const thingSize = fill(lang, word(lang, tsPair));
    const name = productName || word(lang, PRODUCT[product]);
    const size = sizeWords(lang, product, sizeId);
    return lang === 'ar'
      ? `${esc(name)} <bdi>${size}</bdi>، بنفس مقياس ${thing} (${thingSize}).`
      : `${esc(name)} <bdi>${size}</bdi>, to the same scale as the ${thing} (${thingSize}).`;
  }

  function bRoom(o) {
    const { product, sizeId, room, lang = 'ar', width: W, height: H, colour, flat, lines = true } = o;
    const s = lang === 'ar' ? -1 : 1; // x < 0 is the inline-start side
    const P = []; // svg parts
    const F = []; // labels (foreignObject), drawn last
    const r1 = (v) => Math.round(v * 100) / 100;
    let k, X, Y;
    const OUT = 'stroke="var(--ink-3)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
    const SEAM = 'stroke="var(--ink-3)" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"';
    const FURN = `fill="var(--tone-neutral-bg)" ${OUT}`;
    const SOFT = `fill="var(--card)" ${OUT}`;
    /** rect from cm (x0..x1 along the floor, y0..y1 up), mirrored for rtl. */
    const R = (x0, x1, y0, y1, attrs, rx = 0, extra = '') => {
      const a = X(x0), b = X(x1), t = Y(Math.max(y0, y1)), bt = Y(Math.min(y0, y1));
      return `<rect x="${r1(Math.min(a, b))}" y="${r1(t)}" width="${r1(Math.abs(b - a))}" height="${r1(bt - t)}" rx="${r1(rx * k)}" ${attrs} ${extra}/>`;
    };
    const line = (x0, y0, x1, y1, attrs) => `<line x1="${r1(X(x0))}" y1="${r1(Y(y0))}" x2="${r1(X(x1))}" y2="${r1(Y(y1))}" ${attrs}/>`;
    /** N2 pill centred on (x cm, y cm), kept inside the drawing (est = estimated px width). */
    let ZONE = 4; // px kept free on the inline-start side (the ruler and its numbers)
    const pill = (x, y, html, { own = false, est, free = false, wrap = 0 } = {}) => {
      if (wrap) return pill2(x, y, html, wrap, { own, free });
      const estW = est || Math.max(36, html.replace(/<[^>]+>/g, '').length * 6.9 + 22);
      let cx = X(x);
      const zs = free ? 4 : ZONE;
      const lo = (s > 0 ? zs : 4) + estW / 2, hi = W - (s > 0 ? 4 : zs) - estW / 2;
      cx = Math.min(Math.max(cx, lo), hi);
      const cy = Y(y);
      const fw = estW + 40;
      F.push(`<foreignObject x="${r1(cx - fw / 2)}" y="${r1(cy - 14)}" width="${r1(fw)}" height="28"><div xmlns="http://www.w3.org/1999/xhtml" class="b-room-lbl" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><span class="ar-pill${own ? ' is-own' : ''}">${html}</span></div></foreignObject>`);
    };
    /** a two-line label (radius 12, as ds-consistency item 6), at most maxW px wide, centred on (x, y). */
    function pill2(x, y, html, maxW, { own, free }) {
      const zs = free ? 4 : ZONE;
      let cx = X(x);
      const lo = (s > 0 ? zs : 4) + maxW / 2, hi = W - (s > 0 ? 4 : zs) - maxW / 2;
      cx = Math.min(Math.max(cx, lo), hi);
      const cy = Y(y);
      html = html.replace(': ', ':<br/>'); // the thing on line 1, its size on line 2
      F.push(`<foreignObject x="${r1(cx - maxW / 2)}" y="${r1(cy - 24)}" width="${maxW}" height="48"><div xmlns="http://www.w3.org/1999/xhtml" class="b-room-lbl is-two" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><span class="ar-pill${own ? ' is-own' : ''}">${html}</span></div></foreignObject>`);
    }
    /** a dimension line with 6 px end ticks (white under-stroke), horizontal or vertical, in cm. */
    const dim = (x0, y0, x1, y1) => {
      const hz = y0 === y1;
      const t = 3; // half tick in px
      let d = `M${r1(X(x0))},${r1(Y(y0))} L${r1(X(x1))},${r1(Y(y1))}`;
      if (hz) d += ` M${r1(X(x0))},${r1(Y(y0) - t)} v${2 * t} M${r1(X(x1))},${r1(Y(y1) - t)} v${2 * t}`;
      else d += ` M${r1(X(x0) - t)},${r1(Y(y0))} h${2 * t} M${r1(X(x1) - t)},${r1(Y(y1))} h${2 * t}`;
      return `<path d="${d}" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/><path d="${d}" stroke="var(--ink-2)" stroke-width="1.5" stroke-linecap="round" fill="none"/>`;
    };
    const [pw, ph] = SIZES[product][sizeId];
    const cmText = (n) => label(lang, 'cm', { n });
    /** a ruler number: plain 12 px 700 --ink-2 text on the wall, just to the inline-end of the tick. */
    const rnum = (xcm, y, n) => `<text x="${r1(X(xcm) + s * 12)}" y="${r1(Y(y))}" dy="0.35em" text-anchor="start" direction="${lang === 'ar' ? 'rtl' : 'ltr'}" font-size="12" font-weight="700" fill="var(--ink-2)">${num(lang, n)}</text>`;

    /** the piece itself: its own picture, --shadow, 1 px edge; size lines on it. */
    function piece(x0, yBottom, { frame } = {}) {
      const x1 = x0 + pw, y1 = yBottom + ph;
      const fx = frame ? 2 : 0; // poster frame band, drawn 2 cm (illustrative: its outside size is not measured, ruling 8)
      const left = Math.min(X(x0), X(x1)), top = Y(y1);
      const g = [];
      if (frame) g.push(R(x0 - fx, x1 + fx, yBottom - fx, y1 + fx, `fill="${FRAME[colour] || FRAME.black}" filter="url(#b-sh)"`, 0.3));
      const rx = product === 'calligraphypanel' ? 0 : 0;
      g.push(`<image id="b-piece" data-cm="${pw}×${ph}" href="${flat}" x="${r1(left)}" y="${r1(top)}" width="${r1(pw * k)}" height="${r1(ph * k)}" preserveAspectRatio="none" ${frame ? '' : 'filter="url(#b-sh)"'}/>`);
      g.push(`<rect x="${r1(left + 0.5)}" y="${r1(top + 0.5)}" width="${r1(pw * k - 1)}" height="${r1(ph * k - 1)}" rx="${rx}" fill="none" stroke="rgba(0,0,0,.2)" stroke-width="1"/>`);
      if (frame) g.push(R(x0 - fx, x1 + fx, yBottom - fx, y1 + fx, 'fill="none" stroke="rgba(0,0,0,.2)" stroke-width="1"', 0.3));
      P.push(g.join(''));
      if (lines) {
        const gap = (fx + 8 / k); // 8 px beyond the piece (and its frame)
        const gapT = (fx + 13 / k); // the width line sits under the bottom edge (as designer A's 3D size lines), its pill clear of the piece
        // x grows to the inline-end in our cm space (X mirrors): x0 is the inline-start edge, x1 the inline-end edge.
        // QA S5: the inline-end side is left to the light switch and its label, so the height line sits on the
        // inline-start side (towards the ruler), its pill outside it.
        P.push(dim(x0 - gap, yBottom, x0 - gap, y1));
        const ht = cmText(ph), he = ht.replace(/<[^>]+>/g, '').length * 6.9 + 22;
        pill(x0 - gap - (4 + he / 2) / k, yBottom + ph / 2, ht, { est: he, free: true }); // outside the line
        // the width line under the bottom edge; QA S3: when the line is shorter than its pill + 16 px, the pill goes
        // beside the line (inline-start, 6 px beyond the height line), so both ends of the line show
        P.push(dim(x0, yBottom - gapT, x1, yBottom - gapT));
        const wt = cmText(pw), we = wt.replace(/<[^>]+>/g, '').length * 6.9 + 22;
        if (pw * k >= we + 16) pill(x0 + pw / 2, yBottom - gapT, wt, { free: true, est: we });
        else pill(x0 - gap - (6 + we / 2) / k, yBottom - gapT, wt, { free: true, est: we });
      }
    }

    if (room === 'living' || room === 'bedroom') {
      const TOP = 12, WALL = 270, FLOOR = 60; // QA S4: the floor band holds two label rows, 6 px apart
      k = H / (TOP + WALL + FLOOR);
      X = (x) => W / 2 + s * x * k;
      Y = (y) => (TOP + WALL - y) * k;
      const V = W / k; // visible width in cm
      const half = V / 2;
      P.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="var(--room-wall, var(--bg))"/>`);
      P.push(`<rect x="0" y="0" width="${W}" height="${r1(TOP * k)}" fill="var(--line)"/>`, line(-half - 5, WALL, half + 5, WALL, OUT));
      P.push(`<rect x="0" y="${r1(Y(0))}" width="${W}" height="${r1(FLOOR * k)}" fill="var(--line)"/>`);
      P.push(R(-half - 5, half + 5, 0, 8, 'fill="var(--card)" ' + SEAM)); // skirting board 8 cm
      P.push(line(-half - 5, 0, half + 5, 0, OUT));
      // height ruler, every 10 cm, long ticks and numbers every 50 cm
      const rx = -half + 10 / k;
      const tk = [];
      for (let y = 0; y <= 270; y += 10) {
        const long = y % 50 === 0 || y === 270;
        tk.push(`M${r1(X(rx))},${r1(Y(y))} h${r1(s * (long ? 8 : 4))}`);
      }
      P.push(`<path data-ruler="270" d="M${r1(X(rx))},${r1(Y(0))} V${r1(Y(270))} ${tk.join(' ')}" stroke="var(--ink-2)" stroke-width="1.5" stroke-linecap="round" fill="none"/>`);
      for (let y = 50; y <= 250; y += 50) P.push(rnum(rx, y, y));
      P.push(rnum(rx, 270 - 7 / k, 270).replace('</text>', lang === 'ar' ? ' سم</text>' : ' cm</text>')); // the ceiling
      ZONE = 10 + 12 + 30; // ruler + its numbers


      let topOf;
      if (room === 'living') {
        topOf = 85;
        const sw = 100, arm = 18;
        // back cushions (behind), frame, seat cushions, arms (in front), legs
        const third = (2 * (sw - arm)) / 3;
        const g = [`<g id="b-sofa" data-cm="200×85">`];
        for (let i = 0; i < 3; i++) g.push(R(-sw + arm + i * third + 0.5, -sw + arm + (i + 1) * third - 0.5, 40, 85, SOFT, 5));
        g.push(R(-sw, sw, 8, 31, FURN, 3));
        for (let i = 0; i < 3; i++) g.push(R(-sw + arm + i * third + 0.5, -sw + arm + (i + 1) * third - 0.5, 29, 45, SOFT, 3));
        g.push(R(-sw, -sw + arm, 8, 62, FURN, 6), R(sw - arm, sw, 8, 62, FURN, 6));
        g.push(R(-sw + 6, -sw + 10, 0, 8, FURN, 1), R(sw - 10, sw - 6, 0, 8, FURN, 1));
        g.push('</g>');
        P.push(g.join(''));
        // side table 50 cm, inline-end side
        const t0 = sw + 6, t1 = sw + 46;
        P.push(`<g id="b-table" data-cm="40×50">` + R(t0 + 2, t0 + 5, 0, 47, FURN, 0.5) + R(t1 - 5, t1 - 2, 0, 47, FURN, 0.5) + R(t0 + 3, t1 - 3, 14, 17, FURN, 0.5) + R(t0, t1, 46, 50, FURN, 1) + '</g>');
        // light switch, centre at 120 cm, inline-end side above the side table
        const sx = sw + 16;
        P.push(`<g id="b-switch" data-cm="8×8">` + R(sx - 4, sx + 4, 116, 124, SOFT, 1) + R(sx - 1.5, sx + 1.5, 117.8, 122.2, `fill="var(--tone-neutral-bg)" ${SEAM}`, 0.6) + '</g>');
        // labels
        // floor band: row 1 the sofa's width line and pill (18 px under the floor line), row 2 the side table (34 px lower)
        P.push(dim(-sw, -18 / k, sw, -18 / k));
        pill(0, -18 / k, label(lang, 'sofa', { n: 200 }));
        pill(0, 64, label(lang, 'back', { n: 85 }));
        pill(0, 37, label(lang, 'seat', { n: 45 }));
        pill((t0 + t1) / 2, -52 / k, label(lang, 'sideTable', { n: 50 }), { free: true });
        pill(sx, 124 + (6 + 24) / k, label(lang, 'switch', { n: 120 }), { wrap: 112 }); // two lines, 6 px above the switch (QA S5: the switch shows)
      } else {
        topOf = 110;
        const bw = 80;
        const g = [`<g id="b-bed" data-cm="160×110">`];
        g.push(R(-bw, bw, 0, 110, FURN, 5)); // headboard
        for (const x of [-bw / 2, 0, bw / 2]) g.push(line(x, 62, x, 104, SEAM));
        g.push(R(-bw + 8, -4, 50, 68, SOFT, 7), R(4, bw - 8, 50, 68, SOFT, 7)); // pillows
        g.push(R(-bw, bw, 8, 32, FURN, 2)); // frame
        g.push(R(-bw + 1, bw - 1, 30, 55, SOFT, 4)); // mattress and cover
        g.push(line(-bw + 3, 46, bw - 3, 46, SEAM));
        g.push(R(-bw + 4, -bw + 9, 0, 8, FURN, 1), R(bw - 9, bw - 4, 0, 8, FURN, 1));
        g.push('</g>');
        P.push(g.join(''));
        // bedside table 55 cm with a 40 cm lamp, inline-end side
        const t0 = bw + 6, t1 = bw + 46, tc = (t0 + t1) / 2;
        P.push(`<g id="b-bedside" data-cm="40×55">` + R(t0 + 2, t0 + 5, 0, 10, FURN, 0.5) + R(t1 - 5, t1 - 2, 0, 10, FURN, 0.5) + R(t0, t1, 9, 55, FURN, 2) + line(t0 + 2, 34, t1 - 2, 34, SEAM) + R(tc - 4, tc + 4, 43, 45, `fill="var(--ink-3)" stroke="none"`, 1) + '</g>');
        P.push(`<g id="b-lamp" data-cm="26×40">` + R(tc - 7, tc + 7, 55, 58, FURN, 1) + R(tc - 0.8, tc + 0.8, 58, 76, FURN, 0.4)
          + `<path d="M${r1(X(tc - 13))},${r1(Y(76))} L${r1(X(tc + 13))},${r1(Y(76))} L${r1(X(tc + 9))},${r1(Y(95))} L${r1(X(tc - 9))},${r1(Y(95))} Z" fill="var(--card)" ${OUT}/>` + '</g>');
        P.push(dim(-bw, -18 / k, bw, -18 / k));
        pill(0, -18 / k, label(lang, 'bed', { n: 160 }));
        pill(0, 80, label(lang, 'headboard', { n: 110 }));
        pill(0, 39, label(lang, 'mattress', { n: 55 }));
        pill(tc, -52 / k, label(lang, 'bedside', { n: 55 }), { free: true });
        pill(tc, 110 + 30 / k, label(lang, 'lamp', { n: 40 }), { wrap: 110 }); // above the headboard's height, clear of it
      }
      // the piece: centred, bottom 25 cm above the furniture, centre never below 150 cm
      const bottom = Math.max(topOf + 25, 150 - ph / 2);
      piece(-pw / 2, bottom, { frame: product === 'poster' });
    } else if (room === 'prayer') {
      // plan from above: y is cm from the wall face, down the page
      const WALLT = 14, DEPTH = 190;
      k = H / (WALLT + DEPTH);
      X = (x) => W / 2 + s * x * k;
      Y = (y) => (WALLT - y) * k; // here y is negative going away from the wall: we pass -d
      const D = (d) => -d; // distance from the wall -> our y
      const half = W / k / 2;
      P.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="var(--line)"/>`);
      // tiles 60 × 60, a column centred under the mat
      const t = [];
      for (let x = -30 - 60 * 4; x <= 30 + 60 * 4; x += 60) t.push(`M${r1(X(x))},${r1(Y(0))} V${H}`);
      for (let d = 60; d <= DEPTH; d += 60) t.push(`M0,${r1(Y(D(d)))} H${W}`);
      P.push(`<path id="b-tiles" data-cm="60×60" d="${t.join(' ')}" stroke="var(--ink-2)" stroke-width="1" fill="none"/>`);
      P.push(`<rect x="-4" y="-2" width="${W + 8}" height="${r1(WALLT * k + 2)}" fill="var(--room-wall, var(--bg))" ${OUT}/>`); // the wall, seen from above
      // the mat: short side to the wall, 8 cm from it
      const m0 = 8;
      const left = Math.min(X(-pw / 2), X(pw / 2)), top = Y(D(m0));
      P.push(`<image id="b-piece" data-cm="${pw}×${ph}" href="${flat}" x="${r1(left)}" y="${r1(top)}" width="${r1(pw * k)}" height="${r1(ph * k)}" preserveAspectRatio="none" filter="url(#b-sh)"/>`);
      P.push(`<rect x="${r1(left + 0.5)}" y="${r1(top + 0.5)}" width="${r1(pw * k - 1)}" height="${r1(ph * k - 1)}" fill="none" stroke="rgba(0,0,0,.2)" stroke-width="1"/>`);
      if (lines) {
        const g = 8 / k;
        P.push(dim(-pw / 2, D(m0 + ph + g), pw / 2, D(m0 + ph + g)));
        pill(0, D(m0 + ph + g), cmText(pw));
        P.push(dim(pw / 2 + g, D(m0), pw / 2 + g, D(m0 + ph)));
        pill(pw / 2 + g, D(m0 + ph / 2), cmText(ph));
      }
      // one tile measured (QA S1): a line exactly one tile long, from the row line at 60 cm to the row line at 120 cm,
      // 8 px beyond the mat's inline-start side (the mat's own height line is on its inline-end side); pill outside it
      const tx = -pw / 2 - 8 / k;
      P.push(dim(tx, D(60), tx, D(120)));
      pill(tx - (6 + 48) / k, D(90), label(lang, 'tile', { a: 60, b: 60 }), { wrap: 96, free: true });
      // slippers, 28 cm, toes to the mat, inline-end side below it
      const sl = (cx, d0) => {
        const L0 = d0, L1 = d0 + 28, w = 10;
        // a sole: rounded toe (towards the wall), narrower heel; the heel curve's control points sit so it reaches L1 exactly
        const p = `M${r1(X(cx))},${r1(Y(D(L0)))} C${r1(X(cx + w / 2))},${r1(Y(D(L0)))} ${r1(X(cx + w / 2))},${r1(Y(D(L0 + 6)))} ${r1(X(cx + w / 2))},${r1(Y(D(L0 + 10)))} L${r1(X(cx + w / 2 - 1))},${r1(Y(D(L1 - 5)))} C${r1(X(cx + w / 2 - 1))},${r1(Y(D(L1 + 5 / 0.75 - 5)))} ${r1(X(cx - w / 2 + 1))},${r1(Y(D(L1 + 5 / 0.75 - 5)))} ${r1(X(cx - w / 2 + 1))},${r1(Y(D(L1 - 5)))} L${r1(X(cx - w / 2))},${r1(Y(D(L0 + 10)))} C${r1(X(cx - w / 2))},${r1(Y(D(L0 + 6)))} ${r1(X(cx - w / 2))},${r1(Y(D(L0)))} ${r1(X(cx))},${r1(Y(D(L0)))} Z`;
        return `<path d="${p}" fill="var(--tone-neutral-bg)" ${OUT}/>` + R(cx - w / 2 + 0.6, cx + w / 2 - 0.6, D(L0 + 7), D(L0 + 12), `fill="var(--card)" ${SEAM}`, 1.5);
      };
      const sd = m0 + ph + 20;
      P.push(`<g id="b-slippers" data-cm="10×28">` + sl(42, sd) + sl(55, sd) + '</g>'); // inline-end column, beside the mat's foot
      pill(48.5, D(sd + 28 + 18 / k), label(lang, 'slippers', { n: 28 }));
      void half;
    } else if (room === 'desk') {
      const ABOVE = 32, BELOW = 14;
      k = Math.min(H / (ABOVE + BELOW), W / 52);
      const Htot = (ABOVE + BELOW) * k;
      const oy = (H - Htot) / 2;
      X = (x) => W / 2 + s * x * k;
      Y = (y) => oy + (ABOVE - y) * k;
      const half = W / k / 2;
      P.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="var(--room-wall, var(--bg))"/>`);
      P.push(R(-half - 2, half + 2, -(H / k), -3, FURN, 0)); // the desk's front, to the bottom of the drawing
      P.push(R(-half - 2, half + 2, -3, 0, FURN, 0)); // desk top, 3 cm
      // ruler 0..25 cm, every 1 cm, numbers every 5
      const rx = -half + 8 / k;
      const tk = [];
      for (let y = 0; y <= 25; y += 1) tk.push(`M${r1(X(rx))},${r1(Y(y))} h${r1(s * (y % 5 === 0 ? 8 : 4))}`);
      P.push(`<path data-ruler="25" d="M${r1(X(rx))},${r1(Y(0))} V${r1(Y(25))} ${tk.join(' ')}" stroke="var(--ink-2)" stroke-width="1.5" stroke-linecap="round" fill="none"/>`);
      for (let y = 5; y <= 20; y += 5) P.push(rnum(rx, y, y));
      const t25 = fill(lang, '{25 cm}');
      pill(rx + (12 + 27) / k, 25, t25, { est: 54, free: true });
      ZONE = 8 + 12 + 22;
      // can 6.6 × 11.5, inline-start side
      const c0 = -17, c1 = c0 + 6.6;
      P.push(`<g id="b-can" data-cm="6.6×11.5">` + R(c0 + 0.4, c1 - 0.4, 0, 0.6, FURN, 0.3) + R(c0, c1, 0.5, 10.9, FURN, 0.4) + R(c0 + 0.6, c1 - 0.6, 10.8, 11.5, FURN, 0.3) + line(c0 + 0.3, 3, c1 - 0.3, 3, SEAM) + line(c0 + 0.3, 8.4, c1 - 0.3, 8.4, SEAM) + '</g>');
      // pencil 17.5 cm lying, inline-end side
      const p0 = 7.6, p1 = p0 + 17.5, ph2 = 0.8;
      P.push(`<g id="b-pencil" data-cm="17.5×0.8">` + R(p0, p0 + 1.4, 0, ph2, `fill="var(--card)" ${SEAM}`, 0.3) + R(p0 + 1.4, p1 - 2.2, 0, ph2, FURN, 0) + `<path d="M${r1(X(p1 - 2.2))},${r1(Y(0))} L${r1(X(p1))},${r1(Y(ph2 / 2))} L${r1(X(p1 - 2.2))},${r1(Y(ph2))} Z" fill="var(--card)" ${SEAM}/>` + '</g>');
      // the mug: its own picture on a white body, the handle on the inline-end side
      const [mw, mh] = SIZES.mug['11oz']; // section 11: the desk always draws the measured 325 ml mug
      const m0 = -mw / 2, m1 = mw / 2;
      const body = `M${r1(X(m0))},${r1(Y(mh))} L${r1(X(m1))},${r1(Y(mh))} L${r1(X(m1))},${r1(Y(0.7))} Q${r1(X(m1))},${r1(Y(0))} ${r1(X(m1 - 0.7))},${r1(Y(0))} L${r1(X(m0 + 0.7))},${r1(Y(0))} Q${r1(X(m0))},${r1(Y(0))} ${r1(X(m0))},${r1(Y(0.7))} Z`;
      const hs = mw / 8.3; // the handle grows with the mug
      const handle = `M${r1(X(m1 - 0.2))},${r1(Y(mh * 0.8))} C${r1(X(m1 + 3.6 * hs))},${r1(Y(mh * 0.86))} ${r1(X(m1 + 3.6 * hs))},${r1(Y(mh * 0.2))} ${r1(X(m1 - 0.2))},${r1(Y(mh * 0.26))}`;
      // the wrap print (21.9 × 8.9 cm on the 325 ml mug) seen front-on: b-flat/mug-design.png is already projected on
      // the 8.3 cm cylinder, so it spans the mug's full width and 8.9 cm of its height, centred
      const dw = mw, dh = 8.88 * (mw / 8.3);
      const dl = Math.min(X(-dw / 2), X(dw / 2));
      P.push(`<g id="b-piece" data-cm="${r1(mw)}×${r1(mh)}" filter="url(#b-sh)"><path d="${handle}" fill="none" stroke="rgba(0,0,0,.2)" stroke-width="${r1(1.25 * k + 2)}" stroke-linecap="round"/><path d="${handle}" fill="none" stroke="#fff" stroke-width="${r1(1.25 * k)}" stroke-linecap="round"/><path d="${body}" fill="#fff" stroke="rgba(0,0,0,.2)" stroke-width="1"/></g>`);
      P.push(`<image href="${flat}" x="${r1(dl)}" y="${r1(Y(mh / 2 + dh / 2))}" width="${r1(dw * k)}" height="${r1(dh * k)}" preserveAspectRatio="none"/>`);
      P.push(line(m0 + 0.15, mh - 0.35, m1 - 0.15, mh - 0.35, 'stroke="rgba(0,0,0,.12)" stroke-width="1"'));
      const g = 8 / k;
      if (lines) {
        const gt = 16 / k;
        P.push(dim(m0, mh + gt, m1, mh + gt));
        const mt = cmText(8.3), me = mt.replace(/<[^>]+>/g, '').length * 6.9 + 22;
        if (mw * k >= me + 16) pill(0, mh + gt, mt, { free: true, est: me });
        else pill(0, mh + gt + (6 + 14) / k, mt, { free: true, est: me }); // above the line, both its ends show
        // the height line beyond the handle (inline-end side), its pill outside it: clear of the mug and the can
        const hx = m1 + 0.75 * 3.6 * (mw / 8.3) + g;
        P.push(dim(hx, 0, hx, mh));
        pill(hx + (4 + 30) / k, mh / 2, cmText(9.7), { free: true, est: 60 });
      }
      // the can's and the pencil's labels sit on the desk's front, under each
      pill((c0 + c1) / 2, -3 - 28 / k, label(lang, 'can', { a: 6.6, b: 11.5, c: 330 }), { free: true, wrap: 150 });
      pill((p0 + p1) / 2, -3 - 28 / k, label(lang, 'pencil', { n: 17.5 }), { free: true });
    }

    const defs = `<defs><filter id="b-sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="1" stdDeviation="1" flood-color="rgb(16,24,40)" flood-opacity=".06"/><feDropShadow dx="0" dy="4" stdDeviation="8" flood-color="rgb(16,24,40)" flood-opacity=".06"/><feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="rgb(16,24,40)" flood-opacity=".10"/></filter></defs>`;
    return `<svg class="b-room" xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" data-k="${r1(k * 1000) / 1000}" data-room="${room}" role="img" aria-label="${esc(captionText({ product, sizeId, room, lang }))}">${defs}${P.join('')}${F.join('')}</svg>`;
  }
  function captionText(o) { return caption(o).replace(/<[^>]+>/g, ''); }

  const api = { bRoom, caption, captionText, sizeWords, SIZES, THING, num, label, fill };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.B_ROOM = api;
})(this);
