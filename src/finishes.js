'use strict';

/**
 * Finishes on letterheads and folders (#340, Management 5–6 Dec 2026): flat gloss, 3D raised gloss, raised foil in five
 * colours and hot foil in those five plus white; the black folder card. The main chat's part: the passes and their names,
 * which product takes which, the sample prices, and what the server refuses. Everything inside the editor (the layer, the
 * looks, the geometry checks) is the «editor» chat's (public/js/gloss-rules.js, src/gloss.js).
 *
 * HOW A FINISH IS STORED (agreed shape, #340): one layer per pass per side, a stored side of its own
 *   { id: 'fin-<pass>-<side>', on: '<side>', pass: '<pass id>', process: 'finish', parts: n }
 * with its one-colour K100 mask (`fin-<pass>-<side>-print.png`). The server reads the finishes from these layers only;
 * the client never sends a price or a list.
 *
 * BUILT SWITCHED OFF: FINISHES=on (or createApp({ finishes: true }) in tests). Off: no product carries a finish, a pack of
 * 1,000 and more, or the black card; a request with any of them is refused.
 *
 * PRICES ARE SAMPLES (the build file, part 2) until the printer's quote: Management fills them in by hand (question 33).
 * Each pass is its own priced line for the item's whole quantity; a second part with the same pass costs nothing more.
 */

const t = (en, ar) => ({ en, ar });
const round2 = (v) => Math.round(v * 100) / 100;

/** The foil colours, in the order every list shows them. White exists for hot foil only. */
const FOILS = ['gold', 'silver', 'rosegold', 'holo', 'glitter'];
const FOIL_NAMES = {
  gold: t('Gold', 'ذهبي'), silver: t('Silver', 'فضي'), rosegold: t('Rose gold', 'روز جولد'), holo: t('Holographic', 'هولوجرام'),
  glitter: t('Glitter', 'جليتر'), white: t('White', 'أبيض'),
};
/** The four finishes (kinds of pass), in the fixed order: flat gloss, raised gloss, raised foil, hot foil. */
const KINDS = ['spotuv', 'raisedgloss', 'raisedfoil', 'hotfoil'];
const KIND_NAMES = {
  spotuv: t('Flat gloss', 'لمعة مسطّحة'), raisedgloss: t('3D raised gloss', 'لمعة بارزة 3D'),
  raisedfoil: t('Raised foil', 'فويل بارز'), hotfoil: t('Hot foil', 'بصمة فويل'),
};

/** The 13 passes: spotuv, raisedgloss, raisedfoil-<5 colours>, hotfoil-<5 colours + white>. Fixed order. */
const PASSES = [
  'spotuv', 'raisedgloss',
  ...FOILS.map((c) => `raisedfoil-${c}`),
  ...[...FOILS, 'white'].map((c) => `hotfoil-${c}`),
];
/** { kind, colour } of a pass id, or null for an id that is not one of the 13. */
function parsePass(id) {
  if (typeof id !== 'string' || !PASSES.includes(id)) return null;
  const [kind, colour = null] = id.split('-');
  return { kind, colour };
}
/** The pass's full name ({ en, ar }): «بصمة فويل ذهبي», "Hot foil, gold". */
function passName(id) {
  const p = parsePass(id);
  if (!p) return t(String(id), String(id));
  const k = KIND_NAMES[p.kind];
  if (!p.colour) return k;
  const c = FOIL_NAMES[p.colour];
  return t(`${k.en}, ${c.en.toLowerCase()}`, `${k.ar} ${c.ar}`);
}

/** The black folder card: a real black card (a blank, «خامة سادة»), folders only, from MIN copies. */
const BLACK_CARD = 'blackcard';
/** The least copies an item with any finish (or the black card) is made in: the item's total copies. A setting. */
const MIN = 1000;

/**
 * Per product (DATA, not code): the passes it allows, the papers a pass does not go with, the lamination a pass needs, the
 * most passes the printer runs on one job (null: none given yet) and the SAMPLE prices per pack of copies.
 * Hot foil goes on every paper of both products; 3D raised gloss and raised foil not on glossy white or kraft folders
 * (#306's rule for folders, the printer's test to confirm). On folders, flat gloss, raised gloss and raised foil need the
 * matte lamination, its price inside the finish's (question 28).
 * prices[kind][copies]: the price of that pass for an item of exactly that many copies (each foil colour on its own).
 */
const CONFIG = {
  letterhead: {
    passes: PASSES,
    notOn: {},
    lamination: null,
    maxPasses: null,
    prices: {
      spotuv: { 1000: 600, 2000: 1000, 5000: 2200 },
      raisedgloss: { 1000: 900, 2000: 1600, 5000: 3400 },
      raisedfoil: { 1000: 1100, 2000: 1900, 5000: 4200 },
      hotfoil: { 1000: 800, 2000: 1400, 5000: 3000 },
    },
  },
  folders: {
    passes: PASSES,
    notOn: { raisedgloss: ['gloss', 'kraft'], raisedfoil: ['gloss', 'kraft'] },
    lamination: { option: 'lamination', value: 'matte', kinds: ['spotuv', 'raisedgloss', 'raisedfoil'] },
    maxPasses: null,
    prices: {
      spotuv: { 1000: 1800, 2000: 3200 },
      raisedgloss: { 1000: 2600, 2000: 4600 },
      raisedfoil: { 1000: 3200, 2000: 5800 },
      hotfoil: { 1000: 2400, 2000: 4300 },
    },
  },
};
const config = (productId) => CONFIG[productId] || null;

/** The ONE switch: createApp({ finishes: true }) (tests) or FINISHES=on in the environment. Off by default. */
function enabled(appOptions) {
  return Boolean(appOptions && appOptions.finishes === true) || process.env.FINISHES === 'on';
}

/** A stored side of a finish (process 'finish')? It is no printed side: no side charge, no print checks. */
const isFinishSide = (sd) => Boolean(sd) && sd.process === 'finish';
/** Is this the id of a finish layer ('fin-hotfoil-gold-front')? */
const isFinishId = (id) => /^fin-[a-z]+(?:-[a-z]+)?-[a-z0-9]+$/.test(String(id));
/** The layer's id for a pass on a side. */
const layerId = (pass, sideId) => `fin-${pass}-${sideId}`;
/** { pass, on } of a layer id, or null when it names no pass of the 13. */
function parseLayerId(id) {
  const m = /^fin-(.+)-([a-z0-9]+)$/.exec(String(id));
  if (!m || !parsePass(m[1])) return null;
  return { pass: m[1], on: m[2] };
}

/**
 * The finishes of a stored design, read from its layers: [{ pass, name, sides: [...], parts }], in the fixed order
 * (flat gloss, raised gloss, raised foil colours, hot foil colours). [] without any.
 */
function finishesOf(design) {
  const by = new Map();
  for (const sd of (design && design.sides) || []) {
    if (!isFinishSide(sd) || !parsePass(sd.pass)) continue;
    const f = by.get(sd.pass) || { pass: sd.pass, name: passName(sd.pass), sides: [], parts: 0 };
    if (!f.sides.includes(sd.on)) f.sides.push(sd.on);
    f.parts += Math.max(0, Math.floor(Number(sd.parts) || 0));
    by.set(sd.pass, f);
  }
  return PASSES.filter((p) => by.has(p)).map((p) => by.get(p));
}

/** The pack sizes (copies) a product's finish prices are given for, smallest first. */
const tiersOf = (cfg) => [...new Set(Object.values(cfg.prices).flatMap((x) => Object.keys(x).map(Number)))].sort((a, b) => a - b);

/**
 * One pass's price for an item of `copies` copies: the price at the largest listed pack not above it, and above it at that
 * pack's rate per copy (1,500 letterheads with flat gloss: 600 for 1,000, so 900). null below MIN or without a price.
 */
function passPrice(productId, pass, copies) {
  const cfg = config(productId);
  const p = parsePass(pass);
  if (!cfg || !p || !(copies >= MIN)) return null;
  const table = cfg.prices[p.kind] || {};
  const tiers = Object.keys(table).map(Number).filter((n) => n <= copies).sort((a, b) => b - a);
  if (!tiers.length) return null;
  const at = tiers[0];
  return round2(at === copies ? table[at] : (table[at] / at) * copies);
}

/** The price lines of a design's finishes: [{ pass, name, price }], and their total. Copies: the item's total copies. */
function priceLines(productId, finishes, copies) {
  const lines = (finishes || []).map((f) => ({ pass: f.pass, name: f.name || passName(f.pass), price: passPrice(productId, f.pass, copies) }));
  return { lines, total: lines.some((l) => l.price == null) ? null : round2(lines.reduce((n, l) => n + l.price, 0)) };
}

/**
 * Why a choice cannot be ordered: null (fine) or an error key of src/i18n.js.
 * `passes`: the pass ids on the design (from its layers); `paper`: the colour id; `copies`: the item's total copies;
 * `options`: the stored or sent options ({ lamination: 'matte' } or { lamination: { id } }); `ink`: true when a printed
 * (non-finish) side is on the black card; `on`: the switch.
 * Order: off → not this product → unknown colour → paper → black card rules → minimum → lamination → too many passes.
 */
function problem(product, { passes = [], paper = null, copies = 0, options = null, ink = false } = {}, on) {
  const black = paper === BLACK_CARD;
  const list = [...new Set(passes)];
  if (!list.length && !black) return null;
  if (!on) return list.length ? 'finishOff' : 'badOption';
  const cfg = product && config(product.id);
  if (black && (!product || product.id !== 'folders')) return 'badOption';
  if (list.length && !cfg) return 'finishNotHere';
  for (const id of list) {
    const p = parsePass(id);
    if (!p) return /^(raisedfoil|hotfoil)-/.test(String(id)) ? 'foilColour' : 'finishNotHere';
    if (!cfg.passes.includes(id)) return 'foilColour';
    if (paper && (cfg.notOn[p.kind] || []).includes(paper)) return 'finishPaper';
  }
  if (black && ink) return 'blackInk';
  if (black && !(copies >= MIN)) return 'blackMin';
  if (list.length && !(copies >= MIN)) return 'finishMin';
  if (cfg && cfg.lamination && list.some((id) => cfg.lamination.kinds.includes(parsePass(id).kind))) {
    const raw = options && options[cfg.lamination.option];
    const lam = raw && typeof raw === 'object' ? raw.id : raw;
    if (lam !== cfg.lamination.value) return 'finishCheck';
  }
  if (cfg && cfg.maxPasses && list.length > cfg.maxPasses) return 'finishCheck';
  return null;
}

/**
 * After payment (question 27): the finishes may move or grow, none added and none removed. 'finishPaid' when the new set
 * of passes differs from the paid one, else null.
 */
function paidProblem(paidPasses, newPasses) {
  const a = [...new Set(paidPasses || [])].sort().join('|');
  const b = [...new Set(newPasses || [])].sort().join('|');
  return a === b ? null : 'finishPaid';
}

/**
 * What the editor reads on a product while the switch is on: the passes, the papers each kind does not go with, min, and
 * each pass's price per pack, `prices: { <pass>: { <sizeId>: n } }` (as an option's price), for the packs of MIN copies
 * and more (agreed with the «editor» chat on #340: it shows them while she designs; the server's prices are the ones that
 * count). With several quantity lines the price is the one for the item's total copies (passPrice).
 */
function productInfo(productId, sizes = []) {
  const cfg = config(productId);
  if (!cfg) return null;
  const prices = {};
  for (const pass of cfg.passes) {
    for (const z of sizes) {
      const n = passPrice(productId, pass, Number(z && z.copies));
      if (n != null) (prices[pass] ||= {})[z.id] = n;
    }
  }
  return {
    passes: cfg.passes.slice(), notOn: JSON.parse(JSON.stringify(cfg.notOn)), min: MIN, maxPasses: cfg.maxPasses,
    lamination: cfg.lamination ? { ...cfg.lamination, kinds: cfg.lamination.kinds.slice() } : null,
    prices,
    ...(productId === 'folders' ? { blackCard: BLACK_CARD } : {}),
  };
}

/**
 * The product as the shop's pages get it. Off: without the packs and the paper that exist only for finishes (sizes or
 * colours marked `finishOnly`). On: with them, and with `finishes` (productInfo) on letterheads and folders.
 */
function forShop(product, on) {
  if (!product) return product;
  const onlyFor = (x) => Boolean(x && x.finishOnly);
  if (!on) {
    if (!(product.sizes || []).some(onlyFor) && !(product.colors || []).some(onlyFor)) return product;
    return { ...product, sizes: (product.sizes || []).filter((x) => !onlyFor(x)), colors: (product.colors || []).filter((x) => !onlyFor(x)) };
  }
  const info = productInfo(product.id, product.sizes || []);
  return info ? { ...product, finishes: info } : product;
}

/** Is this size or colour of the product offered right now (a finish-only one only while switched on)? */
const offered = (x, on) => Boolean(x) && (on || !x.finishOnly);

module.exports = {
  FOILS, FOIL_NAMES, KINDS, KIND_NAMES, PASSES, BLACK_CARD, MIN, CONFIG,
  enabled, config, parsePass, passName, isFinishSide, isFinishId, layerId, parseLayerId, finishesOf, tiersOf,
  passPrice, priceLines, problem, paidProblem, productInfo, forShop, offered,
};
