'use strict';

/**
 * Finishes on letterheads and folders (#340; the engine was built for 3D raised gloss, #306): the finish LAYERS' server side:
 * the proof, the printer's files and the job sheet.
 *
 * WHAT IT IS FOR: a finish (flat spot UV, 3D raised gloss, raised foil, hot foil) is stored as a layer of its own, one per pass per
 * side: `{ id: 'fin-<pass>-<side>', on: <side>, pass, process: 'finish', parts, ... }` with a one-colour K100 mask file. This
 * file knows what those layers are (isGlossSide, isGlossId), keeps them out of the print-file checks (withoutGlossSides), gives
 * the proof its view of them (proofSides, proofSide), names the printer's files (fileTag, sendSides) and writes the job-sheet
 * line (jobText). The ONE switch, the 13 passes, the products that take them, the prices and what the server refuses are in
 * src/finishes.js (the main chat's); the numbers and the geometry are in public/js/gloss-rules.js (shared with the editor).
 *
 * WHO USES IT: src/app.js (the design routes, the proof, the printer's files), src/dispatch.js (the job sheet); tests.
 *
 * Management's decision (5-6 Dec 2026, #340): finishes only on letterheads and folders, none on business cards or folded cards,
 * from 1,000 copies, behind one switch that is off in production. The names `isGlossId` / `isGlossSide` / `withoutGlossSides`
 * are kept from #306 because src/app.js and src/dispatch.js call them; they now mean the finish layers.
 */
const finishes = require('./finishes');
const rules = require('../public/js/gloss-rules');

/** The ONE switch (#340): the same as src/finishes.js (createApp({ finishes: true }) in tests, FINISHES=on in production). */
function enabled(appOptions) {
  return finishes.enabled(appOptions);
}

/** Is this the id of a finish layer ('fin-hotfoil-gold-front')? */
const isGlossId = (id) => finishes.isFinishId(id);
/** Is this STORED side a finish layer (process 'finish')? It is no printed side: no side charge, no print-file checks. */
const isGlossSide = (sd) => finishes.isFinishSide(sd);

/**
 * A design without its finish layers and without the sides that have no print (`ink: false`, the black folder card, #340): the
 * automatic checks of print files (src/preflight.js) look at printed sides, and a mask is not artwork (it would fail "nothing to
 * print" for the wrong reason); a black-card side has only a picture, so there is no print file to check.
 */
function withoutGlossSides(design) {
  const drop = (sd) => isGlossSide(sd) || (sd && sd.ink === false);
  return Array.isArray(design && design.sides) && design.sides.some(drop) ? { ...design, sides: design.sides.filter((sd) => !drop(sd)) } : design;
}

/** The pass's place in the fixed order of the passes (unknown ones last, in the order they were stored). */
const passOrder = (pass) => { const i = finishes.PASSES.indexOf(pass); return i < 0 ? finishes.PASSES.length : i; };

/** The finish layers of a design, in the fixed order of the passes (a stable sort: the stored order breaks ties). */
const layersOf = (design) => ((design && design.sides) || []).filter(isGlossSide).map((sd, i) => ({ sd, i })).sort((a, b) => passOrder(a.sd.pass) - passOrder(b.sd.pass) || a.i - b.i).map((x) => x.sd);

/**
 * The file-name tag of a pass (#340): `pass.toUpperCase()` ('SPOTUV', 'RAISEDFOIL-GOLD', 'HOTFOIL-WHITE'), 'FINISH' for anything
 * that is not one of the passes. The mask file's name ends with it: 1047-letterhead-front_HOTFOIL-GOLD.pdf.
 */
function fileTag(pass) {
  return finishes.PASSES.includes(pass) ? String(pass).toUpperCase() : 'FINISH';
}

/**
 * The printer's job-sheet line for a design with finishes (#340): which finish on which side, one black K100 mask page per
 * finish named after it, the order of work and the no-finish bands. Lives here, not in the shared src/dispatch.js, so the job
 * sheet only calls it. Takes the design ({ sides, productId }), the language ('ar' | 'en') and dispatch's own helpers
 * { pick, digits, next } (bilingual pick, Arabic digits, the language's arrow) so the line reads like the rest of the job sheet.
 * Returns the text, or '' when the design has no finish layer.
 * - Each layer is named «<pass name> (<side name>)», joined by « + », in the fixed order of the passes.
 * - The order of work: print (on the black card: "no print: black card"), the matte lamination ONLY when the product's finishes
 *   have one (src/finishes.js config().lamination) and a used pass's kind is in its `kinds`, then the passes in order, then the
 *   cut (and the fold on folders).
 * - The edge band is SETTINGS.edgeMm (3 mm), the least the printer needs; the editor may keep a wider one on screen. A product
 *   with a spine (folders, public/js/gloss-rules.js PRODUCTS) adds its spine band.
 */
function jobText(design, lang, { pick, digits, next }) {
  const layers = layersOf(design);
  if (!layers.length) return '';
  const ar = lang === 'ar';
  const sideName = (sd) => { const host = design.sides.find((s) => s.id === sd.on); return pick((host || sd).name, lang); };
  const list = layers.map((sd) => `${pick(finishes.passName(sd.pass), lang)} (${sideName(sd)})`).map((n) => digits(n, lang)).join(' + ');
  const used = [...new Set(layers.map((sd) => sd.pass))];
  const cfg = finishes.config(design.productId);
  const lam = Boolean(cfg && cfg.lamination && used.some((p) => { const k = finishes.parsePass(p); return k && cfg.lamination.kinds.includes(k.kind); }));
  const spine = (rules.config(design.productId) || {}).spine;
  const blackCard = (design.sides || []).some((sd) => sd.ink === false);
  const edge = rules.SETTINGS.edgeMm;
  const steps = [
    blackCard ? (ar ? 'من غير طباعة: كارت أسود' : 'no print: black card') : (ar ? 'طباعة' : 'print'),
    ...(lam ? [ar ? 'سلوفان مط' : 'matte lamination'] : []),
    ...used.sort((a, b) => passOrder(a) - passOrder(b)).map((p) => pick(finishes.passName(p), lang)),
    ar ? `القص${spine ? ' والطي' : ''}` : `cut${spine ? ' and fold' : ''}`,
  ];
  if (ar) {
    return `${list} · صفحة ماسك سودا K100 لكل تشطيب (الملف آخره اسم التشطيب، زي _HOTFOIL-GOLD)، بنفس مقاس ومكان صفحة الطباعة`
      + ` · الترتيب: ${steps.join(next)}`
      + ` · مفيش تشطيب أقرب من ${digits(edge, lang)} مم من الحواف${spine ? ` ولا أقرب من ${digits(spine.bandMm, lang)} مم من خطوط الكعب` : ''}`;
  }
  return `${list} · one black K100 mask page per finish (the file ends with the finish's name, e.g. _HOTFOIL-GOLD), same size and position as the print page`
    + ` · order: ${steps.join(next)}`
    + ` · no finish within ${edge} mm of the edges${spine ? ` or ${spine.bandMm} mm of the spine folds` : ''}`;
}

/**
 * The finish layers a send to a printer carries (#340, as #306: a finish layer ALWAYS goes as its mask PDF, once, whatever formats
 * were ticked; the formats are for the printed sides). Takes the design and the planned step (or null for an item without a
 * plan): with a step, only the layers in that step's sides. Returns the layer ids, in the stored order.
 */
function sendSides(design, step) {
  return ((design && design.sides) || []).filter(isGlossSide).map((sd) => sd.id).filter((id) => !step || (step.sides || []).includes(id));
}

/**
 * The proof's view of a design's finishes (#340; as #306 the customer approves a finish on the PRINTED side it sits on, never on
 * a layer of its own: a mask is no side, it has no mock-up). `proofSides(design)` is the design's sides without the finish layers
 * (an `ink: false` side stays: the proof shows its picture; a design without finishes: its own list). `proofSide(design, sd,
 * urlOf)` is what a side adds: `{ finishes: [{ id, pass, name, maskUrl, parts, coveragePct? }] }` for the layers on it, in the
 * fixed order of the passes (`urlOf(layer)` makes the mask picture's address), or {} when there is none or `sd` is a layer itself.
 */
function proofSides(design) {
  const sides = (design && design.sides) || [];
  return sides.some(isGlossSide) ? sides.filter((sd) => !isGlossSide(sd)) : sides;
}
function proofSide(design, sd, urlOf) {
  if (!sd || isGlossSide(sd)) return {};
  const mine = layersOf(design).filter((g) => g.on === sd.id);
  if (!mine.length) return {};
  return {
    finishes: mine.map((g) => ({
      id: g.id, pass: g.pass, name: finishes.passName(g.pass), maskUrl: urlOf(g), parts: g.parts,
      ...(Number.isFinite(g.coveragePct) ? { coveragePct: g.coveragePct } : {}),
    })),
  };
}

/*
 * The server's recheck of the editor's stops (#340, part 6, F6b; Management, 6 Dec 2026: "Yes and do recommended for all").
 * The editor refuses to add a design to the cart while a finished part breaks a stop; the server repeats ONLY the clear cases, from
 * the stored editor JSON, so a hand-made request cannot slip past. The stored JSON has no live canvas: rotation and groups are
 * only approximated here, so every doubt passes (no false refusal): a part with no numbers to measure is skipped; a group is
 * measured by its own box and its children never; a picture counts as a photo only when it is clearly one (a JPEG: it has no
 * transparent edge, which is what makes a logo in the editor's glossKindOf); a rotated part is measured by its real rotated box
 * (never by the larger box around it). Every number comes from public/js/gloss-rules.js, the file the editor reads too.
 */
const EPS = 1e-6; // mm: touching is not overlapping (the editor's rule too)
const ARABIC_RE = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;
const isTextObj = (o) => o.type === 'i-text' || o.type === 'text' || o.type === 'textbox';
const finite = (v) => typeof v === 'number' && Number.isFinite(v);

/** The four corners of a part's box in mockup units (rotation, scale, origin and stroke applied), or null when it cannot be measured. */
function cornersOf(o) {
  if (!finite(o.left) || !finite(o.top) || !finite(o.width) || !finite(o.height)) return null;
  const sx = finite(o.scaleX) ? o.scaleX : 1;
  const sy = finite(o.scaleY) ? o.scaleY : 1;
  const sw = finite(o.strokeWidth) && o.strokeWidth > 0 ? o.strokeWidth : 0;
  const w = o.strokeUniform ? Math.abs(o.width * sx) + sw : (Math.abs(o.width) + sw) * Math.abs(sx);
  const h = o.strokeUniform ? Math.abs(o.height * sy) + sw : (Math.abs(o.height) + sw) * Math.abs(sy);
  const a = ((finite(o.angle) ? o.angle : 0) * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const rot = (x, y) => ({ x: x * cos - y * sin, y: x * sin + y * cos });
  const frac = (v, d) => (v === 'center' ? 0.5 : v === 'right' || v === 'bottom' ? 1 : v === 'left' || v === 'top' ? 0 : d);
  const off = rot((0.5 - frac(o.originX, 0)) * w, (0.5 - frac(o.originY, 0)) * h);
  const c = { x: o.left + off.x, y: o.top + off.y };
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([kx, ky]) => { const p = rot((kx * w) / 2, (ky * h) / 2); return { x: c.x + p.x, y: c.y + p.y }; });
}

/** Do two convex polygons overlap by an area (separating-axis test; touching does not count)? */
function overlapPoly(A, B) {
  for (const poly of [A, B]) {
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i];
      const q = poly[(i + 1) % poly.length];
      const nx = q.y - p.y;
      const ny = p.x - q.x;
      const len = Math.hypot(nx, ny);
      if (!len) continue;
      const proj = (P) => { const v = P.map((z) => (z.x * nx + z.y * ny) / len); return [Math.min(...v), Math.max(...v)]; };
      const [a0, a1] = proj(A);
      const [b0, b1] = proj(B);
      if (a1 <= b0 + EPS || b1 <= a0 + EPS) return false;
    }
  }
  return true;
}
const rectPoly = (r) => [{ x: r.x, y: r.y }, { x: r.x + r.w, y: r.y }, { x: r.x + r.w, y: r.y + r.h }, { x: r.x, y: r.y + r.h }];

const isGradient = (v) => Boolean(v) && typeof v === 'object' && (Array.isArray(v.colorStops) || v.type === 'linear' || v.type === 'radial');
/** A clearly-a-photo picture: an `image` that is a JPEG and not marked as a logo file. */
const isPhoto = (o) => o.type === 'image' && o.visible !== false && !o.logoFile && typeof o.src === 'string' && (/^data:image\/jpe?g/i.test(o.src) || /\.jpe?g(\?|#|$)/i.test(o.src));
const partName = (o) => String(o.name || (isTextObj(o) ? o.text : '') || o.type || '').replace(/\s+/g, ' ').trim().slice(0, 60);

/**
 * The stops the server repeats before it accepts a design with finishes. `product`: the product as src/products.js has it;
 * `editorBySide`: { <side id>: the stored editor JSON { objects } }; `paper`: the colour id. Returns null, or `{ key, side, name }`
 * of the first stop, key one of: `off` (a part's finish is not one this product offers, or not on this paper), `text` (a text
 * under its stop size), `edge` (outside the trim or in the edge band), `spine` (a folder's spine band), `soft` (a gradient, a shadow,
 * an opacity under 1 or a soft text style under a finish), `cover` (a finish-only FOIL part over a photo; gloss over a photo passes). Old designs and designs with
 * no finish: null at once.
 */
function finishCheck(product, editorBySide, { paper } = {}) {
  const sides = editorBySide && typeof editorBySide === 'object' ? Object.entries(editorBySide) : [];
  const live = (o) => o && typeof o === 'object' && o.visible !== false && (typeof o.finish === 'string' || o.finish === true || o.finishOnly === true);
  const objectsOf = (ed) => (ed && Array.isArray(ed.objects) ? ed.objects : []);
  if (!sides.some(([id, ed]) => !isGlossId(id) && objectsOf(ed).some(live))) return null;
  const cfg = product && finishes.config(product.id);
  for (const [sideId, ed] of sides) {
    if (isGlossId(sideId)) continue;
    const def = product && (product.sides || []).find((x) => x.id === sideId);
    const objs = objectsOf(ed);
    const zones = def && def.printArea && def.printWidthIn > 0 ? rules.zones(product, sideId) : [];
    const u = def && def.printArea && def.printWidthIn > 0 ? def.printArea.w / def.printWidthIn : 0; // mockup units per inch, as rects().u in the editor
    const mm = u > 0 ? 25.4 / u : 0;
    const toMm = (pts) => pts.map((p) => ({ x: (p.x - def.printArea.x) * mm, y: (p.y - def.printArea.y) * mm }));
    const trim = u > 0 ? { w: def.printWidthIn * 25.4, h: (def.printWidthIn * 25.4 * def.printArea.h) / def.printArea.w } : null;
    const edgeZone = zones.find((z) => z.kind === 'edge');
    const foldZone = zones.find((z) => z.kind === 'fold');
    const stop = (key, o) => ({ key, side: sideId, name: partName(o) });
    const photos = objs.filter(isPhoto).map((o) => ({ o, box: cornersOf(o) })).filter((x) => x.box);
    for (const o of objs) {
      if (!live(o)) continue;
      // off: a finish this product does not offer, or not on this paper (the layers are checked by finishes.problem; this is the parts)
      const pass = typeof o.finish === 'string' ? o.finish : null;
      if (o.finish === true || (pass !== null && !(cfg && cfg.passes.includes(pass)))) return stop('off', o);
      if (pass !== null && paper && (cfg.notOn[rules.passKind(pass)] || []).includes(paper)) return stop('off', o);
      const foil = pass !== null && /^(raisedfoil|hotfoil)$/.test(rules.passKind(pass) || '');
      // text below its stop size
      if (isTextObj(o) && u > 0 && finite(o.fontSize) && finite(o.scaleY)) {
        const n = rules.numbers(rules.passKind(pass)); // (#340 F6b review: the kind's own numbers, as the editor's checkElements reads them; today every kind reads SETTINGS)
        const floor = ARABIC_RE.test(String(o.text || '')) ? n.textStopPtArabic : n.textStopPt;
        if (rules.textPt(o.fontSize, o.scaleY, u) < floor - EPS) return stop('text', o);
      }
      // the edge band, outside the trim, the spine band: by the rotated box
      const box = def && u > 0 ? cornersOf(o) : null;
      if (box && trim) {
        const mmBox = toMm(box);
        const outside = mmBox.some((p) => p.x < -EPS || p.y < -EPS || p.x > trim.w + EPS || p.y > trim.h + EPS);
        if (outside || (edgeZone && edgeZone.rects.some((r) => overlapPoly(mmBox, rectPoly(r))))) return stop('edge', o);
        if (foldZone && overlapPoly(mmBox, rectPoly(foldZone.rect))) return stop('spine', o);
      }
      // soft: a gradient, a shadow, a see-through part, a soft text style, read by the editor's own rule (`softOf` in gloss-rules.js), so
      // the server never refuses what the editor let through (#340 F6b review: the first version stopped every text with a shadow, and
      // the «ستيكر» style, which Part 7 keeps under a clear gloss, has one; and any opacity under 1, where the editor's line is 0.995).
      // A text with a foil is drawn plain (its style is off while it has the foil, Part 7): softOf leaves its style's looks out. A shadow
      // counts only when it shows (a blur or an offset), as the editor's finShadow; a shadow given as a string is a doubt and passes.
      const shadow = Boolean(o.shadow && typeof o.shadow === 'object' && ((finite(o.shadow.blur) && o.shadow.blur > 0) || (finite(o.shadow.offsetX) && o.shadow.offsetX !== 0) || (finite(o.shadow.offsetY) && o.shadow.offsetY !== 0)));
      const kind = pass !== null ? rules.passKind(pass) : null;
      // (#340 F7a, Management's approval 6 Dec 2026: on the black card the move turns every effect off, a gradient, a shadow or a see-through part
      // becomes one solid colour, so the editor does not ask for it there and neither does this: the foil is drawn solid.)
      const onBlack = Boolean(paper && paper === finishes.BLACK_CARD);
      if (kind && !onBlack && rules.softOf({ text: isTextObj(o), textFx: typeof o.textFx === 'string' ? o.textFx : null, gradient: isGradient(o.fill) || isGradient(o.stroke), shadow, opacity: finite(o.opacity) ? o.opacity : 1 }, kind).length) return stop('soft', o);
      // a finish-only part over a photo: only a FOIL is stopped (Management, 6 Dec 2026, in the «editor» chat: "Gloss OK, foil stopped");
      // flat spot UV and 3D raised gloss over a photo pass.
      if (foil && o.finishOnly === true && box && photos.some((x) => x.o !== o && overlapPoly(box, x.box))) return stop('cover', o);
    }
  }
  return null;
}

module.exports = { enabled, isGlossId, isGlossSide, withoutGlossSides, jobText, sendSides, proofSides, proofSide, fileTag, finishCheck };
