'use strict';

/**
 * 3D raised gloss («لمعة بارزة 3D», issue #306): the server's part.
 *
 * WHAT IT IS FOR: the one switch, what customers may see while the feature is off, what the server refuses, and how a
 * gloss layer is stored. The rules and numbers are in public/js/gloss-rules.js (shared with the editor); per-product
 * gloss settings are DATA there (a product is added by data plus its approved picture, never by new code).
 *
 * WHO USES IT: src/app.js (the product list, the design routes, the checks on uploaded files); tests. src/products.js
 * holds the gloss option and its SAMPLE prices (not real: Management sets them from the printer's quote before go-live).
 *
 * BUILT SWITCHED OFF (#306, Management 5 Dec: no printer in Egypt is confirmed yet; he decides when it goes live).
 * Off: no page gets the gloss option or any word of it, and the server refuses a gloss choice (badOption) so an old link
 * or a hand-made request cannot order it. Prepayment only and «بينتج مخصوص ليك» wording apply as everywhere.
 */
const rules = require('../public/js/gloss-rules');
const { printWidthFor, printHeightFor } = require('./products');

// Helpers: bilingual text { en, ar } and rounding to 2 decimals (as the rest of the server writes them).
const t = (en, ar) => ({ en, ar });
const round2 = (v) => Math.round(v * 100) / 100;

/**
 * The ONE switch: true when appOptions.raisedGloss === true (createApp, used by tests) or RAISED_GLOSS=on in the environment.
 * Off by default. (#306, Management 5 Dec: switched off for customers until a printer is confirmed.)
 * createApp calls this once per app. An app created with `raisedGloss: true` is a TEST app (the shop's server.js never passes
 * it), so it also turns on the test-only products, business and folded cards (public/js/gloss-rules.js TEST_PRODUCTS; the
 * owner's rule of 5 Dec 2026, #339, took gloss off them, and his answer the same day kept them for the tests). RAISED_GLOSS=on
 * never does: switched on for customers, only PRODUCTS offer gloss. (The rules module is one per process: once a test
 * app has turned them on they stay on in that process. A test of the customers' switch runs in a file of its own:
 * test/gloss-finishes-339.test.js.)
 */
function enabled(appOptions) {
  const testApp = Boolean(appOptions && appOptions.raisedGloss === true);
  if (testApp) rules.useTestProducts(true);
  return testApp || process.env.RAISED_GLOSS === 'on';
}

/**
 * The product as customers' pages get it. Switch off, or a product without gloss data (since 5 Dec 2026 business and folded
 * cards outside the tests, #339): a copy without the `gloss` option, the `raisedGloss` marker and the
 * team's gloss fee (`glossTeamFee`, and the `glossTeamFeeDefault` src/app.js keeps beside it: #306 second sheet, F3), so no
 * page can show any word or price of it; on, for a product with gloss data: the product unchanged (a test-only one marked
 * `glossTest: true`). (#306, Management 5 Dec: hidden everywhere while off;
 * the fee is part of gloss, the main chat asked on #306 that it hide with the option.)
 */
function forShop(product, on) {
  if (!product) return product;
  // Switched on: a product with gloss data keeps its option (a test-only one is marked `glossTest: true`, so the editor turns
  // the test products on too: gloss-rules.js useTestProducts). A product without gloss data loses it as when switched off:
  // business and folded cards still carry the option in src/products.js, but the owner took gloss off them (5 Dec 2026, #339).
  if (on && rules.config(product.id)) return rules.isTestProduct(product.id) ? { ...product, glossTest: true } : product;
  if (!product.raisedGloss && !(product.options || []).some((o) => o.id === 'gloss') && !('glossTeamFee' in product)) return product;
  const { raisedGloss, glossTeamFee, glossTeamFeeDefault, ...rest } = product; // eslint-disable-line no-unused-vars
  if (rest.options) rest.options = rest.options.filter((o) => o.id !== 'gloss');
  return rest;
}

// An option value as the server holds it ({ id, name }) or as a plain id string.
const idOf = (v) => (v && typeof v === 'object' ? v.id : v);

/**
 * Why the gloss choice cannot be ordered: null (fine, or no gloss chosen) or 'badOption' (the existing error). Refused: the
 * switch is off, the product has no gloss data, the paper is one that does not work with gloss (it must be matte: the shine
 * shows and sticks best on a matte surface), or the lamination is not one gloss allows (matte only; the matte lamination is
 * included in the gloss price). (#306 build file point 13 and "Built switched off".)
 * `options` is what the customer sent ({ gloss: 'front', lamination: 'matte' }) or what cleanOptions kept ({ gloss: { id } }):
 * both work. The routes pass what was SENT, so a product with no options at all (which cleanOptions ignores) refuses it too.
 */
function problem(product, { color, options } = {}, on) {
  if (!options || typeof options !== 'object') return null;
  const raw = options.gloss;
  if (raw == null || raw === '' || raw === 'none') return null;
  // Only a plain id (text) or the stored { id } object is a gloss choice. Anything else (a list, a number, true…) is refused,
  // switched on or off: `idOf` read a list as "no gloss chosen" and cleanOptions then turned ["front"] into "front", so a
  // hand-made order got the gloss at the sample price while it was switched off (QA #322, 5 Dec 2026).
  const choice = typeof raw === 'string' ? raw : raw && typeof raw === 'object' && !Array.isArray(raw) && typeof raw.id === 'string' ? raw.id : null;
  if (choice === null) return 'badOption';
  if (choice === '' || choice === 'none') return null;
  if (!on) return 'badOption';
  const cfg = product && rules.config(product.id);
  if (!cfg || !product.raisedGloss) return 'badOption';
  if (!rules.sidesFor(product.id, choice).length) return 'badOption';
  const paper = idOf(color);
  if (paper != null && cfg.greyPapers.includes(paper)) return 'badOption';
  if (cfg.lamination && !cfg.lamination.allowed.includes(idOf(options[cfg.lamination.option]))) return 'badOption';
  return null;
}

/**
 * The side ids the chosen gloss covers: ['front','back'] for "both" on business cards, ['front'] for the folded cover;
 * [] for none or a product without gloss data. The design route accepts gloss layers for exactly these sides.
 * (#306, Management 5 Dec: both sides of a business card from day one; the folded Inside never.)
 */
function glossSides(product, options) {
  const choice = options && idOf(options.gloss);
  if (!product || !choice || !rules.config(product.id)) return [];
  return rules.sidesFor(product.id, choice);
}

/** The id of the gloss layer on a side: sideIdOf('front') -> 'gloss-front' (like embroidery's 'emb'; research point 6). */
const sideIdOf = (sideId) => `gloss-${sideId}`;
/** Is this the id of a gloss layer ('gloss-front', 'gloss-back')? Used to tell the layer from the product's own sides. */
const isGlossId = (id) => /^gloss-[a-z0-9]+$/.test(String(id));
/**
 * Is this STORED side a gloss layer (process 'spot-uv')? It is no printed side: it adds no side charge and the print-file
 * checks skip it. (#306: gloss is priced by its own option, never per side.)
 */
const isGlossSide = (sd) => Boolean(sd) && sd.process === 'spot-uv';

/**
 * The stored side of a gloss layer, like embroidery's (research point 6): { id: 'gloss-<side>', name, on: <side>, widthIn,
 * heightIn, bleedIn, process: 'spot-uv' }. Size and bleed are the printed side's (for the chosen size when `sizeId` is given);
 * name is "Front gloss" / «لمعة الأمام». null for a side the product does not have. It is made as a one-colour mask
 * (SETTINGS.maskFormat) for the printer's spot-UV pass. `folds: true` when the product folds (its gloss data has a `fold`):
 * the dashboard's return check then asks for a sheet between the pieces (research point 10), read from the stored layer so
 * the dashboard needs no product id and no rules file.
 */
function sideRecord(product, sideId, sizeId) {
  const side = product.sides.find((s) => s.id === sideId);
  if (!side) return null;
  return {
    id: sideIdOf(sideId),
    name: t(`${side.name.en} gloss`, `لمعة ${side.name.ar}`),
    on: sideId,
    widthIn: printWidthFor(product, side, sizeId),
    heightIn: round2(printHeightFor(product, side, sizeId)),
    bleedIn: side.bleedIn || 0,
    process: 'spot-uv',
    ...((rules.config(product.id) || {}).fold ? { folds: true } : {}),
  };
}

/**
 * A design without its gloss layers. The automatic checks of print files (src/preflight.js) look at printed sides: a mask
 * is not artwork, so it would fail "nothing to print" or "outside the safe line" for the wrong reason.
 */
function withoutGlossSides(design) {
  return Array.isArray(design && design.sides) && design.sides.some(isGlossSide) ? { ...design, sides: design.sides.filter((sd) => !isGlossSide(sd)) } : design;
}

/**
 * The printer's job-sheet line for a design with raised gloss (#306 build file, research point 8 "Job sheet and plan"):
 * which sides, one black K100 mask page per side named _GLOSS, the order of work (print, matte lamination where the product
 * has it, gloss on the flat sheet, then cut and fold), the standard height and the no-gloss bands. Lives here, not in the
 * shared src/dispatch.js, so the job sheet only calls it (the brief's wiring rule: "logic goes in your own modules").
 * Takes the design ({ sides, productId }), the language ('ar' | 'en') and dispatch's own helpers { pick, digits, next }
 * (bilingual pick, Arabic digits, the language's arrow) so the line reads exactly like the rest of the job sheet.
 * Returns the text, or '' when the design has no gloss side.
 * - The side names are the PRINTED sides' names (each gloss side's `on`), e.g. «الأمام + الضهر».
 * - Matte lamination is named only where the product has it (gloss-rules config().lamination): folded cards have none.
 * - The edge band is SETTINGS.edgeMm (3 mm), the least the printer needs; the editor may keep a wider one on screen.
 * - The fold band is the product's own (config().fold.bandMm, 6 mm on folded cards), never the edge's 3 mm.
 */
function jobText(design, lang, { pick, digits, next }) {
  const masks = ((design && design.sides) || []).filter(isGlossSide);
  if (!masks.length) return '';
  // (A side with gloss and no print, e.g. a back with only a gloss-only border: named by its gloss layer and said to have no
  // print, so the printer runs the mask on the blank side of the sheet and does not look for a missing print file.)
  const bare = { en: ' (no print on this side: gloss only)', ar: ' (الوش ده من غير طباعة: لمعة بس)' };
  const names = masks.map((m) => { const host = design.sides.find((s) => s.id === m.on); return host ? pick(host.name, lang) : pick(m.name, lang) + bare[lang === 'ar' ? 'ar' : 'en']; });
  const list = names.map((n) => digits(n, lang)).join(' + ');
  const cfg = rules.config(design.productId);
  const fold = Boolean(cfg && cfg.fold);
  const lam = Boolean(cfg && cfg.lamination);
  const edge = rules.SETTINGS.edgeMm;
  const band = fold ? cfg.fold.bandMm : 0;
  if (lang === 'ar') {
    return `${list} · صفحة ماسك سودا K100 لكل وش (الملفات اللي آخرها _GLOSS)، بنفس مقاس ومكان صفحة الطباعة`
      + ` · الترتيب: طباعة${next}${lam ? `سلوفان مط${next}` : ''}اللمعة البارزة على الفرخ المفرود${next}وبعدين القص${fold ? ' والطي' : ''}`
      + ` · ارتفاع عادي (حوالي ${digits(50, lang)} ميكرون)`
      + ` · مفيش لمعة أقرب من ${digits(edge, lang)} مم من الحواف${fold ? ` ولا أقرب من ${digits(band, lang)} مم من الطية` : ''}`;
  }
  return `${list} · one black K100 mask page per side (files ending _GLOSS), same size and position as the print page`
    + ` · order: print${next}${lam ? `matte lamination${next}` : ''}raised gloss on the flat sheet${next}then cut${fold ? ', fold' : ''}`
    + ' · standard height (about 50 µm)'
    + ` · no gloss within ${edge} mm of the edges${fold ? ` or ${band} mm of the fold` : ''}`;
}

/**
 * The gloss layers a send to a printer carries (#306 build file, "Sending to a printer": a gloss layer ALWAYS goes as its mask
 * PDF, once, whatever formats were ticked; the formats are for the printed sides). Takes the design and the planned step (or
 * null for an item without a plan): with a step, only the layers in that step's sides (a plan made before gloss existed, or a
 * step for another process, sends none). Returns the gloss side ids, in the design's order.
 */
function sendSides(design, step) {
  return ((design && design.sides) || []).filter(isGlossSide).map((sd) => sd.id).filter((id) => !step || (step.sides || []).includes(id));
}

/**
 * The proof's view of a design's gloss (#306 build file, "The proof page and the printer's file"): the customer approves the
 * gloss on the PRINTED side it shines on, never on a gloss layer of its own (a mask is no side: it has no mock-up, and as a side
 * of its own the proof would show a black picture and a broken one). `proofSides(design)` is the design's sides without the
 * gloss layers (a design without gloss: its own list, unchanged). `proofSide(design, sd, urlOf)` is what a printed side adds:
 * `{ gloss: { maskUrl, coveragePct } }` when a gloss layer is on it (`urlOf(layer)` makes the mask picture's address), else {}.
 * `proofSummary(design, { product, urlOf })` is the summary's data, `{ choice: { id, name }, lamination: { id, name } | null,
 * bare: [...] }`, or null without gloss: the proof shows «لمعة بارزة 3D» with the choice, and «السلوفان» «مط (داخل في السعر)» where
 * the product has lamination. `bare` lists the sides that have gloss and NO print (a business card's back with only a gloss-only
 * border: the editor allows it, the build file has no picture of it), each `{ id, name, widthIn, heightIn, bleedIn, gloss: {
 * maskUrl, coveragePct } }` (the shape of a printed side's gloss, its name the product's side name): with no print the side is no
 * proof side, yet the customer must see and approve that gloss too (point 12: "approves the gloss on the side it shines on").
 * Without `urlOf` (or with no such side) `bare` is [].
 */
function proofSides(design) {
  return withoutGlossSides(design).sides || [];
}
function proofSide(design, sd, urlOf) {
  const layer = ((design && design.sides) || []).find((g) => isGlossSide(g) && g.on === sd.id);
  if (!layer || isGlossSide(sd)) return {};
  return { gloss: { maskUrl: urlOf(layer), ...(Number.isFinite(layer.coveragePct) ? { coveragePct: layer.coveragePct } : {}) } };
}
function proofSummary(design, { product = null, urlOf = null } = {}) {
  const o = (design && design.options) || {};
  const choice = o.gloss && typeof o.gloss === 'object' ? o.gloss : null;
  if (!choice || !((design.sides || []).some(isGlossSide))) return null;
  const lam = o.lamination && typeof o.lamination === 'object' ? o.lamination : null;
  return { choice: { id: choice.id, name: choice.name }, lamination: lam ? { id: lam.id, name: lam.name } : null, bare: urlOf ? bareSides(design, product, urlOf) : [] };
}
/** The gloss layers whose side is not printed (see proofSummary), as proof sides with only their gloss. */
function bareSides(design, product, urlOf) {
  const printed = new Set((design.sides || []).filter((sd) => !isGlossSide(sd)).map((sd) => sd.id));
  return (design.sides || []).filter((g) => isGlossSide(g) && !printed.has(g.on)).map((g) => {
    const def = product && (product.sides || []).find((x) => x.id === g.on);
    return {
      id: g.on, name: def ? def.name : g.name, widthIn: g.widthIn, heightIn: g.heightIn, bleedIn: g.bleedIn || 0,
      gloss: { maskUrl: urlOf(g), ...(Number.isFinite(g.coveragePct) ? { coveragePct: g.coveragePct } : {}) },
    };
  });
}

module.exports = { enabled, forShop, problem, glossSides, sideRecord, sideIdOf, isGlossId, isGlossSide, withoutGlossSides, jobText, sendSides, proofSides, proofSide, proofSummary };
