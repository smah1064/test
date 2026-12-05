/*
 * #340, finishes on letterheads and folders: the two SAMPLE DESIGNS drawn once (window.FINISH_ART), so every picture of every
 * lot shows the same letterhead and the same folder: the editor frames, the preview, the proof, the cart thumbnail and the
 * dashboard's mask thumbnails. Mock only. Owner: the customer's side, Lot A (prefix fa-). Needs finish-draw.js and finish-data.js.
 *
 * The designs are ux-spec-customer.md 9.1 and 9.2 (made-up companies, no real brand, no customer's data, no photo of a person;
 * the folder's "photo" is a drawn building, not a real picture).
 *
 *   const art = FINISH_ART.letterhead({ lang: 'ar', w: 244, k: 2 })       // or .folder({ lang, w, k })
 *       -> { w, h, k, mm (screen px per mm), parts: [{ id, kind, mask, colour, deco }], edgeMm, spine }
 *   FINISH_ART.draw(ctx, art, { view, passes: { logo: 'raisedfoil-gold', … }, paper, x, y, light, bg, hide: ['photo'] })
 *       view: 'print'    the Print layer: print at full strength, finished parts in their look (also "finishes over the artwork")
 *             'finishes' the Finishes layer: print as a 50% ghost, finished parts in their look
 *             'still'    the preview (Realistic, or one 3D still with `light` 0..1)
 *             'only'     "finishes only": the finished parts in their look, no print
 *             'art'      the artwork alone, no finish drawn (a foil part shows its print)
 *   FINISH_ART.bands(ctx, art, { paper, x, y })        the "no finishes here" bands (edge; the folder's spine)
 *   FINISH_ART.passMask(art, passes, passId)           one canvas: every part of that pass (the printer's file for it)
 *   FINISH_ART.coverage(art, passes, passId, panel)    percent of the sheet (or of one folder panel) that pass covers, counted
 * A part's mask is a canvas the size of the whole piece (k pixels per screen px), so parts line up by themselves.
 * The canvas never mirrors: an Arabic letterhead has its logo at the right, an Arabic folder its front on the left half.
 */
(function (root) {
  'use strict';
  const FD = root.FINISH_DRAW;
  const DATA = root.FINISH_DATA;
  const FONT = 'Cairo, "Segoe UI", Tahoma, Arial, sans-serif';
  const PT = 25.4 / 72; // one point in mm

  /** One line of text into a context, sizes in mm. o: { x, y (baseline), pt, weight, align, rtl }. */
  function text(cx, mm, str, o) {
    cx.save();
    cx.font = (o.weight || 400) + ' ' + (o.pt * PT * mm).toFixed(2) + 'px ' + FONT;
    cx.direction = o.rtl ? 'rtl' : 'ltr';
    cx.textAlign = o.align || 'left';
    cx.textBaseline = 'alphabetic';
    cx.fillText(str, o.x * mm, o.y * mm);
    cx.restore();
  }
  /** The Rawafed logo: three wavy lines in a ring. x, y: its box's corner; d: its size (screen px). */
  function waves(cx, x, y, d) {
    cx.save();
    cx.translate(x, y);
    cx.lineWidth = d * 0.085;
    cx.beginPath();
    cx.arc(d / 2, d / 2, d / 2 - d * 0.05, 0, Math.PI * 2);
    cx.stroke();
    cx.lineWidth = d * 0.075;
    cx.lineCap = 'round';
    [0.36, 0.5, 0.64].forEach((t) => {
      cx.beginPath();
      cx.moveTo(d * 0.25, d * t);
      cx.bezierCurveTo(d * 0.4, d * (t - 0.1), d * 0.6, d * (t + 0.1), d * 0.75, d * t);
      cx.stroke();
    });
    cx.restore();
  }
  /** The Bayt Al Yasmin logo: a jasmine flower of five petals. cx0, cy0: its centre; r: its radius (screen px). */
  function jasmine(cx, cx0, cy0, r, part) {
    cx.save();
    cx.translate(cx0, cy0);
    if (part !== 'heart') {
      for (let i = 0; i < 5; i++) {
        cx.save();
        cx.rotate((i * 2 * Math.PI) / 5);
        cx.beginPath();
        cx.ellipse(0, -r * 0.56, r * 0.3, r * 0.44, 0, 0, Math.PI * 2);
        cx.fill();
        cx.restore();
      }
    }
    if (part !== 'petals') { cx.beginPath(); cx.arc(0, 0, r * 0.17, 0, Math.PI * 2); cx.fill(); }
    cx.restore();
  }
  const mask = (art, draw) => FD.shapeMask(art.w, art.h, art.k, (cx) => draw(cx, art.mm));

  // ---------- the letterhead (A4): «روافد للاستشارات الهندسية» / “Rawafed Engineering Consultants” ----------
  /**
   * o: { lang, w (the sheet's width on screen, px), k, caseId: 'main' | 'biggest' (adds the round seal) | 'warn' (the band made
   * taller, for the meter's warning frame), edge: true to put the band inside the edge band (the stop frame) }.
   */
  function letterhead(o) {
    const d = DATA.letterhead;
    const ar = o.lang !== 'en';
    const mm = o.w / d.size.wMm;
    const art = { id: 'letterhead', lang: o.lang, w: o.w, h: Math.round(d.size.hMm * mm), k: o.k || 2, mm, wMm: d.size.wMm, hMm: d.size.hMm, edgeMm: 6.4, parts: [], data: d };
    const L = ar ? 1 : 0;
    const side = 14, right = d.size.wMm - side;
    const logoD = 24, logoX = ar ? right - logoD : side;
    const tx = ar ? logoX - 6 : side + logoD + 6;
    const align = ar ? 'right' : 'left';
    const bandH = o.caseId === 'warn' ? 96 : 12;
    const bandY = o.edge ? d.size.hMm - 3 - bandH : d.size.hMm - 13 - bandH;
    art.parts.push({ id: 'logo', kind: 'logo', colour: d.ink, mask: mask(art, (cx, m) => waves(cx, logoX * m, side * m, logoD * m)) });
    art.parts.push({ id: 'name', kind: 'text', colour: d.ink, mask: mask(art, (cx, m) => text(cx, m, d.company[L], { x: tx, y: 26.5, pt: 22, weight: 700, align, rtl: ar })) });
    art.parts.push({ id: 'tagline', kind: 'text', colour: d.grey, mask: mask(art, (cx, m) => text(cx, m, d.parts[2].label[L], { x: tx, y: 34, pt: 11, align, rtl: ar })) });
    art.parts.push({ id: 'line', kind: 'line', colour: null, finishOnly: true, mask: mask(art, (cx, m) => cx.fillRect(side * m, 44 * m, (right - side) * m, 1 * m)) });
    art.parts.push({ id: 'address', kind: 'text', colour: d.grey, mask: mask(art, (cx, m) => text(cx, m, d.parts[5].label[L], { x: d.size.wMm / 2, y: bandY - 5, pt: 9, align: 'center', rtl: ar })) });
    art.parts.push({
      id: 'band', kind: 'band', colour: d.paleBlue,
      mask: mask(art, (cx, m) => cx.fillRect(side * m, bandY * m, (right - side) * m, bandH * m)),
      // the band's own print: pale blue with the three lines as a pattern, a little darker
      deco: (cx, m) => {
        cx.save();
        cx.beginPath();
        cx.rect(side * m, bandY * m, (right - side) * m, bandH * m);
        cx.clip();
        cx.strokeStyle = '#b9cfe8';
        cx.lineWidth = 0.7 * m;
        for (let x = side; x < right; x += 9) {
          for (let row = 0; row * 9 < bandH; row++) [3, 6, 9].forEach((t) => { cx.beginPath(); cx.moveTo(x * m, (bandY + row * 9 + t) * m); cx.bezierCurveTo((x + 3) * m, (bandY + row * 9 + t - 2) * m, (x + 6) * m, (bandY + row * 9 + t + 2) * m, (x + 9) * m, (bandY + row * 9 + t) * m); cx.stroke(); });
        }
        cx.restore();
      }
    });
    if (o.caseId === 'biggest') {
      const sx = ar ? side + 4 : right - 26, sy = bandY - 34;
      art.parts.push({ id: 'seal', kind: 'seal', colour: null, finishOnly: true, mask: mask(art, (cx, m) => { cx.lineWidth = 1.2 * m; cx.beginPath(); cx.arc((sx + 11) * m, (sy + 11) * m, 10.4 * m, 0, Math.PI * 2); cx.stroke(); cx.lineWidth = 0.5 * m; cx.beginPath(); cx.arc((sx + 11) * m, (sy + 11) * m, 8.4 * m, 0, Math.PI * 2); cx.stroke(); text(cx, m, d.parts[6].label[L], { x: sx + 11, y: sy + 13, pt: ar ? 13 : 9, weight: 700, align: 'center', rtl: ar }); }) });
    }
    return art;
  }

  // ---------- the folder (44 x 31 cm, the whole outside): «بيت الياسمين للتطوير العقاري» / “Bayt Al Yasmin Developments” ----------
  /** o: { lang, w (the piece's width on screen), k, border (Journey E's finish-only frame: true, or { x, y, w, h, t } in mm) }. An Arabic folder's front is the LEFT half; an English one's the right half. */
  function folder(o) {
    const d = DATA.folder;
    const ar = o.lang !== 'en';
    const mm = o.w / d.size.wMm;
    const L = ar ? 1 : 0;
    const P = d.size.panelMm;
    const fx = ar ? 0 : P, bx = ar ? P : 0; // the front and back panels' left edges
    const art = { id: 'folder', lang: o.lang, w: o.w, h: Math.round(d.size.hMm * mm), k: o.k || 2, mm, wMm: d.size.wMm, hMm: d.size.hMm, edgeMm: 6.4, spine: { x: P - 4, w: 8, bandMm: 6 }, panels: { front: { x: fx, w: P }, back: { x: bx, w: P } }, parts: [], data: d };
    const mid = fx + P / 2, bmid = bx + P / 2;
    art.parts.push({ id: 'photo', kind: 'photo', panel: 'front', colour: null, mask: mask(art, (cx, m) => cx.fillRect((fx + 20) * m, 176 * m, (P - 40) * m, 84 * m)),
      deco: (cx, m) => {
        const x = (fx + 20) * m, y = 176 * m, w = (P - 40) * m, h = 84 * m;
        const g = cx.createLinearGradient(0, y, 0, y + h);
        g.addColorStop(0, '#cfe3f1'); g.addColorStop(1, '#f1e7d6');
        cx.fillStyle = g; cx.fillRect(x, y, w, h);
        [[0.08, 0.38, 0.2, '#8fa3b5'], [0.3, 0.16, 0.26, '#6f8597'], [0.58, 0.3, 0.18, '#9aaec0'], [0.78, 0.46, 0.16, '#7d92a4']].forEach((b) => {
          cx.fillStyle = b[3]; cx.fillRect(x + b[0] * w, y + b[1] * h, b[2] * w, h - b[1] * h);
          cx.fillStyle = 'rgba(255,255,255,.55)';
          for (let wy = y + b[1] * h + 3 * m; wy < y + h - 4 * m; wy += 7 * m) for (let wx = x + b[0] * w + 3 * m; wx < x + (b[0] + b[2]) * w - 4 * m; wx += 7 * m) cx.fillRect(wx, wy, 3.4 * m, 3.4 * m);
        });
      } });
    art.parts.push({ id: 'logo', kind: 'logo', panel: 'front', colour: d.ink, mask: mask(art, (cx, m) => jasmine(cx, mid * m, 62 * m, 26 * m)),
      deco: (cx, m) => { cx.fillStyle = d.ink; jasmine(cx, mid * m, 62 * m, 26 * m, 'petals'); cx.fillStyle = d.gold; jasmine(cx, mid * m, 62 * m, 26 * m, 'heart'); } });
    art.parts.push({ id: 'name', kind: 'text', panel: 'front', colour: d.ink, mask: mask(art, (cx, m) => text(cx, m, d.company[L], { x: mid, y: 118, pt: ar ? 30 : 27, weight: 700, align: 'center', rtl: ar })) });
    art.parts.push({ id: 'tagline', kind: 'text', panel: 'front', colour: d.grey, mask: mask(art, (cx, m) => text(cx, m, d.parts[2].label[L], { x: mid, y: 134, pt: 14, align: 'center', rtl: ar })) });
    art.parts.push({ id: 'band', kind: 'band', panel: 'both', colour: d.paleGreen, gradient: true,
      // the band stops 6 mm each side of the spine, so nothing sits on the fold
      mask: mask(art, (cx, m) => { cx.fillRect(14 * m, 272 * m, (P - 4 - 6 - 14) * m, 18 * m); cx.fillRect((P + 4 + 6) * m, 272 * m, (P - 4 - 6 - 14) * m, 18 * m); }),
      deco: (cx, m) => {
        [[14, P - 24], [P + 10, P - 24]].forEach((s) => {
          const g = cx.createLinearGradient(s[0] * m, 0, (s[0] + s[1]) * m, 0);
          g.addColorStop(0, '#dcefe6'); g.addColorStop(1, '#b9dccb');
          cx.fillStyle = g; cx.fillRect(s[0] * m, 272 * m, s[1] * m, 18 * m);
          cx.fillStyle = 'rgba(31,92,74,.22)';
          for (let x = s[0] + 9; x < s[0] + s[1] - 6; x += 18) jasmine(cx, x * m, 281 * m, 6.5 * m);
        });
      } });
    art.parts.push({ id: 'logoSmall', kind: 'logo', panel: 'back', colour: d.ink, mask: mask(art, (cx, m) => jasmine(cx, bmid * m, 222 * m, 12 * m)) });
    art.parts.push({ id: 'address', kind: 'text', panel: 'back', colour: d.grey, mask: mask(art, (cx, m) => text(cx, m, d.parts[5].label[L], { x: bmid, y: 250, pt: 11, align: 'center', rtl: ar })) });
    // Journey E's border (the data's `white` case: flat gloss on a border): a finish-only frame round the name on the front,
    // 196 x 48 mm, 1.6 mm thick, 12 mm in from the fold (Lot B's measures). Only when asked for: o.border true, or
    // { x, y, w, h, t } in mm from the piece's left edge to place it elsewhere (across the fold, for the check's red state).
    if (o.border) {
      const b = Object.assign({ x: fx + 12, y: 96, w: 196, h: 48, t: 1.6 }, typeof o.border === 'object' ? o.border : {});
      art.parts.push({ id: 'border', kind: 'frame', panel: 'front', colour: null, finishOnly: true, box: b,
        mask: mask(art, (cx, m) => { cx.fillRect(b.x * m, b.y * m, b.w * m, b.t * m); cx.fillRect(b.x * m, (b.y + b.h - b.t) * m, b.w * m, b.t * m); cx.fillRect(b.x * m, b.y * m, b.t * m, b.h * m); cx.fillRect((b.x + b.w - b.t) * m, b.y * m, b.t * m, b.h * m); }) });
    }
    return art;
  }

  // ---------- drawing a design in a view ----------
  function draw(ctx, art, o) {
    o = o || {};
    const view = o.view || 'print';
    const passes = o.passes || {};
    const paper = FD.PAPERS[o.paper] || FD.PAPERS.white;
    const x = o.x || 0, y = o.y || 0;
    const hide = o.hide || [];
    const res = {};
    if (o.bg) { ctx.fillStyle = paper.hex; ctx.fillRect(x, y, art.w, art.h); }
    // v3 (ruling 29): in the preview's still on a light paper the sheet falls off from the light, so every ink is drawn first, then the
    // light's shade multiplies the card, then the finishes go on (a gloss streak is brighter than the paper beside it)
    const shaded = view === 'still' && !paper.dark && o.shade !== false;
    const later = [];
    art.parts.forEach((p) => {
      if (hide.indexOf(p.id) >= 0) return;
      const passId = view === 'art' ? null : passes[p.id];
      const pass = passId ? FD.passOf(passId) : null;
      const foil = pass && !pass.clear;
      // the print: not on the black card (no ink there), not under a foil (the foil takes the ink's place), not for a finish-only part
      const inked = (p.colour || p.deco) && !paper.dark && !foil && view !== 'only';
      if (inked) {
        ctx.save();
        ctx.globalAlpha = view === 'finishes' ? 0.5 : 1;
        if (p.colour) ctx.drawImage(FD.filled(p.mask, art.w, art.h, art.k, p.colour), x, y, art.w, art.h);
        if (p.deco) { ctx.translate(x, y); p.deco(ctx, art.mm); }
        ctx.restore();
      }
      if (!pass || p.kind === 'photo') return;
      if (shaded) { later.push([p, pass]); return; }
      res[p.id] = view === 'still'
        ? FD.still(ctx, p.mask, pass.id, { paper: paper.id, k: art.k, x, y, light: o.light, card: { x, y, w: art.w, h: art.h } })
        : FD.paint(ctx, p.mask, pass.id, { paper: paper.id, k: art.k, x, y, mark: o.marks });
    });
    if (shaded) {
      FD.shade(ctx, { light: o.light, card: { x, y, w: art.w, h: art.h } });
      later.forEach((q) => { res[q[0].id] = FD.still(ctx, q[0].mask, q[1].id, { paper: paper.id, k: art.k, x, y, light: o.light, card: { x, y, w: art.w, h: art.h } }); });
    }
    return res;
  }
  /** The "no finishes here" bands: the edge all round, and on a folder the spine with its margin each side. */
  function bands(ctx, art, o) {
    o = o || {};
    const x = o.x || 0, y = o.y || 0, e = art.edgeMm * art.mm;
    FD.band(ctx, x, y, art.w, e, o);
    FD.band(ctx, x, y + art.h - e, art.w, e, o);
    FD.band(ctx, x, y + e, e, art.h - 2 * e, o);
    FD.band(ctx, x + art.w - e, y + e, e, art.h - 2 * e, o);
    if (art.spine) {
      const sx = (art.spine.x - art.spine.bandMm) * art.mm, sw = (art.spine.w + 2 * art.spine.bandMm) * art.mm;
      // today's fold band (editor.js glossPaintBands): #e3e6ec at full strength, and the fold itself as a dash-dot line
      // (1.5 px --ink-2, 8 3 2 3); a folder's spine has two folds
      ctx.save();
      ctx.fillStyle = o.paper === 'black' ? 'rgba(227,230,236,.40)' : '#e3e6ec';   // on the black card 40% (ds-check 8.3 A2)
      ctx.fillRect(x + sx, y + e, sw, art.h - 2 * e);
      ctx.strokeStyle = '#4a5160';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 3, 2, 3]);
      [art.spine.x, art.spine.x + art.spine.w].forEach((f) => { ctx.beginPath(); ctx.moveTo(x + f * art.mm, y + e); ctx.lineTo(x + f * art.mm, y + art.h - e); ctx.stroke(); });
      ctx.restore();
    }
  }
  /** Every part of one pass on one canvas (the size of the piece): what the printer or workshop gets for that pass. */
  function passMask(art, passes, passId) {
    const { cv, cx } = FD.scratch(art.w, art.h, art.k);
    art.parts.forEach((p) => { if (passes[p.id] === passId && p.kind !== 'photo') cx.drawImage(p.mask, 0, 0, art.w, art.h); });
    return cv;
  }
  /** Percent (one decimal) of the sheet, or of one folder panel ('front' | 'back'), that a pass covers: counted, never typed. */
  function coverage(art, passes, passId, panel) {
    const m = passMask(art, passes, passId);
    const pn = panel && art.panels ? art.panels[panel] : { x: 0, w: art.wMm };
    const x0 = Math.round(pn.x * art.mm * art.k), w = Math.round(pn.w * art.mm * art.k);
    const d = m.getContext('2d').getImageData(x0, 0, w, m.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 127) n++;
    return Math.round((1000 * n) / (w * m.height)) / 10;
  }

  root.FINISH_ART = { letterhead, folder, draw, bands, passMask, coverage, waves, jasmine };
})(typeof window !== 'undefined' ? window : globalThis);
