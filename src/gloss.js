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
 */
function enabled(appOptions) {
  return Boolean(appOptions && appOptions.raisedGloss === true) || process.env.RAISED_GLOSS === 'on';
}

/**
 * The product as customers' pages get it. Switch off: a copy without the `gloss` option and without the `raisedGloss`
 * marker, so no page can show any word of it; on: the product unchanged. (#306, Management 5 Dec: hidden everywhere while off.)
 */
function forShop(product, on) {
  if (on || !product) return product;
  if (!product.raisedGloss && !(product.options || []).some((o) => o.id === 'gloss')) return product;
  const { raisedGloss, ...rest } = product; // eslint-disable-line no-unused-vars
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
  const choice = options && idOf(options.gloss);
  if (choice == null || choice === '' || choice === 'none') return null;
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
 * (SETTINGS.maskFormat) for the printer's spot-UV pass.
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
  };
}

/**
 * A design without its gloss layers. The automatic checks of print files (src/preflight.js) look at printed sides: a mask
 * is not artwork, so it would fail "nothing to print" or "outside the safe line" for the wrong reason.
 */
function withoutGlossSides(design) {
  return Array.isArray(design && design.sides) && design.sides.some(isGlossSide) ? { ...design, sides: design.sides.filter((sd) => !isGlossSide(sd)) } : design;
}

module.exports = { enabled, forShop, problem, glossSides, sideRecord, sideIdOf, isGlossId, isGlossSide, withoutGlossSides };
