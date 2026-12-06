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

/**
 * The geometry checks the server repeats before a design with finishes is accepted: text below its stop size, a part in the edge
 * or spine band, a finish-only part over a photo… Filled in stage F6 (#340); refusal key `finishCheck` (src/i18n.js).
 * Returns null (nothing to refuse) for now.
 */
function finishCheck(product, editorBySide, { paper } = {}) { // eslint-disable-line no-unused-vars
  return null;
}

module.exports = { enabled, isGlossId, isGlossSide, withoutGlossSides, jobText, sendSides, proofSides, proofSide, fileTag, finishCheck };
