'use strict';

/**
 * #340 F3 (the dashboard's build file, part a; Management's approval of 6 Dec 2026): the ORDER OF WORK of an item with finishes,
 * the same everywhere (the job card, the send panel, the printer's message, the file names):
 *
 *   printing (none on the black card) → matte lamination (when a finish on it needs it) → flat gloss → 3D raised gloss →
 *   raised foil (colours in the names' order) → hot foil (the same, then white) → cutting (cutting and folding on a folder).
 *
 * The passes' order is src/finishes.js PASSES (one place, so the printer's test can change it once). Each finish file is named
 * `<order>-<product>-<side>_<nn>_<PASS>.pdf`: nn = the pass's two-digit place in the order of work, PASS its id in capitals; a
 * folder's outside is written `outside`. Pure functions: no store, no request.
 */
const finishes = require('./finishes');
const rules = require('../public/js/gloss-rules');

const t = (en, ar) => ({ en, ar });
/** How the trade calls each finish, in brackets after its name in the message. */
const TRADE = { spotuv: t('spot UV', 'سبوت يو في'), raisedgloss: t('raised spot UV', 'سبوت يو في بارز'), raisedfoil: t('3D foil', 'فويل 3D'), hotfoil: t('foil stamping', 'هوت فويل') };

const isFinish = (sd) => finishes.isFinishSide(sd);
const passIndex = (p) => { const i = finishes.PASSES.indexOf(p); return i < 0 ? finishes.PASSES.length : i; };
/** The design's passes, once each, in the order of work. */
const passesOf = (design) => [...new Set(((design && design.sides) || []).filter(isFinish).map((sd) => sd.pass))].sort((a, b) => passIndex(a) - passIndex(b));
/** A black card has no print: its sides carry no ink. */
const isBlack = (design) => Boolean(design && ((design.color && design.color.id === finishes.BLACK_CARD) || (design.sides || []).some((sd) => sd && sd.ink === false)));
const folds = (design) => Boolean(design && design.productId === 'folders');
/** Does one of its finishes need the matte lamination under it (the product's rule in src/finishes.js)? */
function needsLam(design, passes) {
  const cfg = finishes.config(design && design.productId);
  return Boolean(cfg && cfg.lamination && passes.some((p) => { const k = finishes.parsePass(p); return k && cfg.lamination.kinds.includes(k.kind); }));
}

/**
 * The order of work: { black, steps: [{ kind: 'print' | 'lam' | 'pass' | 'cut', n, pass?, fold? }], passes: [pass] }, or null for
 * a design without finishes.
 */
function workOf(design) {
  const passes = passesOf(design);
  if (!passes.length) return null;
  const black = isBlack(design);
  const steps = [];
  const add = (x) => steps.push({ ...x, n: steps.length + 1 });
  if (!black) add({ kind: 'print' });
  if (needsLam(design, passes)) add({ kind: 'lam' });
  for (const pass of passes) add({ kind: 'pass', pass });
  add({ kind: 'cut', fold: folds(design) });
  return { black, steps, passes };
}
/** «_04_RAISEDFOIL-GOLD»: the end of a pass's file name in this design's order of work. */
function tail(design, pass) {
  const w = workOf(design);
  const st = w && w.steps.find((x) => x.kind === 'pass' && x.pass === pass);
  const tag = finishes.PASSES.includes(pass) ? String(pass).toUpperCase() : 'FINISH';
  return st ? `_${String(st.n).padStart(2, '0')}_${tag}` : `_${tag}`;
}
/** The side as file names write it: a folder's front is its `outside`. */
const fileSide = (design, sideId) => (folds(design) && sideId === 'front' ? 'outside' : sideId);
/** The mask's file name, without its extension: 1047-letterhead-front_04_RAISEDFOIL-GOLD. */
const fileBase = (orderNo, design, side) => `${orderNo || 'design'}-${design.productId}-${fileSide(design, side.on)}${tail(design, side.pass)}`;

/**
 * The message's block (#340 4.5, the examples of item A and B), lines in the message's language: the paper lines of a black card,
 * «ترتيب الشغل:», one numbered line per step (a pass with its trade name and its file's ending, a left-to-right mark before the
 * ending in Arabic), then the files' rule, the edge band (and the fold on a folder) and whose foil it is. [] without finishes.
 * `card`: 'ours' (with `cards`, how many go with the job) or 'theirs' for a black card; `digits(n, lang)`.
 */
function messageLines(design, lang, { digits = (v) => String(v), card = null, cards = 0, step = null } = {}) {
  const w0 = workOf(design);
  if (!w0) return [];
  const ar = lang === 'ar';
  // (#340 F3, part a's step message: a work plan's step says what was done before on the sheets, then only its own work, numbered
  // in the whole item's order of work as its file names are; the cutting goes with the last step.)
  let w = w0;
  let before = [];
  if (step) {
    const mine = new Set((step.sides || []).map((id) => (finishes.parseLayerId(id) || {}).pass).filter(Boolean));
    const prints = (step.sides || []).some((id) => !finishes.isFinishId(id));
    const keep = (x) => (x.kind === 'print' || x.kind === 'lam' ? prints : x.kind === 'pass' ? mine.has(x.pass) : x.kind === 'cut' ? Boolean(step.last) : false);
    const first = w0.steps.findIndex(keep);
    before = first > 0 ? w0.steps.slice(0, first).filter((x) => !keep(x)) : [];
    w = { ...w0, steps: w0.steps.filter(keep), passes: w0.passes.filter((p) => mine.has(p)) };
  }
  const word = (x) => (x.kind === 'print' ? (ar ? 'الطباعة' : 'printing') : x.kind === 'lam' ? (ar ? 'السلوفان المط' : 'matte lamination') : finishes.passName(x.pass)[ar ? 'ar' : 'en']);
  const name = (p) => finishes.passName(p)[ar ? 'ar' : 'en'];
  const lines = [];
  if (w.black) {
    lines.push(ar ? 'الورق: كارت أسود حقيقي (مش أسود مطبوع على أبيض). من غير طباعة ومن غير حبر.' : 'Paper: real black card (not black printed on white). No printing and no ink.');
    if (card === 'ours') lines.push(ar ? `الكارت الأسود: من عندنا، ${digits(Number(cards).toLocaleString('en-US'), lang).replace(/,/g, '٬')} كارت رايحين مع الشغلانة.` : `The black card: ours, ${Number(cards).toLocaleString('en-US')} cards go with this job.`);
    else if (card === 'theirs') lines.push(ar ? 'الكارت الأسود: من عندكم.' : 'The black card: yours.');
  }
  if (before.length) lines.push(ar ? `اتعمل قبل كده على الورق: ${before.map(word).join('، ')}.` : `Done before on the sheets: ${before.map(word).join(', ')}.`);
  lines.push(before.length ? (ar ? 'المطلوب منكم:' : 'What you do:') : ar ? 'ترتيب الشغل:' : 'Order of work:');
  for (const st of w.steps) {
    const n = ar ? `${digits(st.n, lang)}.` : `${st.n}.`;
    if (st.kind === 'print') lines.push(`${n} ${ar ? 'الطباعة' : 'Printing'}`);
    else if (st.kind === 'lam') lines.push(`${n} ${ar ? 'السلوفان المط' : 'Matte lamination'}`);
    else if (st.kind === 'cut') lines.push(`${n} ${st.fold ? (ar ? 'التقطيع والتطبيق' : 'Cutting and folding') : ar ? 'القص' : 'Cutting'}${w.black ? (ar ? ': ملف «القطعة كلها مفرودة»' : ': the file “The whole piece, flat”') : ''}`);
    else {
      const k = finishes.parsePass(st.pass);
      const trade = k && TRADE[k.kind] ? ` (${TRADE[k.kind][ar ? 'ar' : 'en']})` : '';
      lines.push(ar ? `${n} ${name(st.pass)}${trade}: الملف اللي آخره ‎${tail(design, st.pass)}` : `${n} ${name(st.pass)}${trade}: the file ending ${tail(design, st.pass)}`);
    }
  }
  lines.push(w.black
    ? (ar ? 'ملفات التشطيب: كل ملف صفحة واحدة، أسود K100، بمقاس القطعة مفرودة. الأسود = مكان التشطيب.' : 'Finish files: each is one page, black K100, the size of the piece laid flat. Black = where the finish goes.')
    : (ar ? 'ملفات التشطيب: كل ملف صفحة واحدة، أسود K100، بنفس مقاس ومكان صفحة الطباعة. الأسود = مكان التشطيب.' : 'Finish files: each is one page, black K100, the same size and position as the print page. Black = where the finish goes.'));
  const mm = (rules.SETTINGS && rules.SETTINGS.edgeMm) || 3;
  const fold = folds(design);
  lines.push(ar ? `من غير تشطيب في آخر ${digits(mm, lang)} مم من الحواف${fold ? '، ولا على الطيّة' : ''}.` : `No finish within ${mm} mm of the edges${fold ? ', or on the fold' : ''}.`);
  const foils = w.passes.map((p) => finishes.parsePass(p)).filter((k) => k && k.colour);
  if (foils.length) {
    const word = (k) => { const c = finishes.FOIL_NAMES[k.colour] || t(k.colour, k.colour); return ar ? `${k.kind === 'raisedfoil' ? 'بارز' : 'بصمة'} ${c.ar}` : `${k.kind === 'raisedfoil' ? 'raised' : 'hot'} ${c.en.toLowerCase()}`; };
    lines.push(ar ? `الفويل من عندكم: ${foils.map(word).join('، ')}.` : `The foil is yours: ${foils.map(word).join(', ')}.`);
  }
  return lines;
}

module.exports = { TRADE, passesOf, isBlack, workOf, tail, fileSide, fileBase, messageLines };
