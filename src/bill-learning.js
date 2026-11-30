'use strict';

/**
 * What the bill reader learns from the bills people save (#103): per supplier, what the names it prints mean and how
 * its units convert. No model is trained: this is plain data, kept in the shop's own store, that `check`
 * (src/bill-reader.js) applies to the next read and a person can look at and delete on the supplier's account.
 *
 *   aliases  { [supplierId]: { [normalised printed text]: materialId } }
 *   units    { [supplierId]: { [materialId]: { [normalised printed unit]: factor } } }
 *            factor: how many of the material's own unit one printed unit holds (a «كرتونة» of 36 pieces: 36).
 *
 * Only what a person did teaches: a material they set or changed on a read line, a factor they typed. Nothing here
 * touches the store: the routes in src/app.js read the two objects, call these, and write what comes back.
 * Every function returns new objects and leaves what it was given as it was.
 */
const finance = require('./finance');

const MAX_TEXT = 120;
const MAX_UNIT = 20; // a unit as the reader keeps it
const MAX_ALIASES = 2000; // per supplier
const MAX_UNITS = 500; // per supplier, over all its materials
const MAX_FACTOR = 100000;

// Arabic marks that change nothing about which word it is: the short vowels, shadda and sukun (U+064B to U+065F),
// the small alef above (U+0670), the Quranic signs, and the tatweel that only stretches a word (U+0640).
const MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED\u0640]/g;
// Characters nobody sees: the direction marks and isolates, the zero-width ones, the byte order mark.
const UNSEEN = /[\u061C\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g;
const ENDS = /^[^\p{L}\p{N}\p{M}]+|[^\p{L}\p{N}\p{M}]+$/gu;

/**
 * A printed name (or unit) as it is compared: two spellings of one name give one text. Deterministic, the same on
 * every machine (no locale), and normalising twice changes nothing. The rules, in order:
 *
 *   1. Unicode's compatibility form (NFKC): the Arabic presentation forms a PDF can carry («ﻻ», «ﷲ») and full-width
 *      Latin become the ordinary letters.
 *   2. Arabic diacritics and the tatweel are dropped: «مَجّ», «مـــج» and «مج» are one name.
 *   3. Unseen characters (direction marks, zero-width joiners) are dropped.
 *   4. Arabic-Indic (٠-٩) and Persian (۰-۹) digits become 0-9.
 *   5. The alef forms أ إ آ ٱ become ا.
 *   6. ى becomes ي (and the Persian ی, which some keyboards and readers give for it).
 *   7. ة becomes ه.
 *   8. The Persian ک becomes ك (the same letter from another keyboard).
 *   9. Latin letters are lower-cased.
 *  10. Any run of spaces (line breaks and no-break spaces too) is one space; none at the ends.
 *  11. Punctuation and symbols at the two ends are dropped («- ورق A4.» is «ورق a4»); inside the text they stay.
 *  12. At most 120 characters.
 *
 * '' for nothing, or for text that holds no letter or digit.
 */
function normalise(v) {
  if (typeof v !== 'string' && typeof v !== 'number') return '';
  const s = String(v).normalize('NFKC')
    .replace(MARKS, '')
    .replace(UNSEEN, '')
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0))
    .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
    .replace(/[\u0649\u06CC]/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .replace(/\u06A9/g, '\u0643')
    .toLowerCase()
    // (A few capitals lower-case to a letter and a mark; composed again, so a second pass finds nothing to do.)
    .normalize('NFKC')
    .replace(/\s+/g, ' ')
    .replace(ENDS, '');
  // (Cut by characters, not half of one; the cut can leave a space or a comma at the end.)
  return [...s].slice(0, MAX_TEXT).join('').replace(ENDS, '');
}
/** A printed unit as it is compared: the reader keeps 20 characters of a unit, so no more are looked at. */
const unitKey = (v) => (typeof v === 'string' ? normalise(v.replace(/\s+/g, ' ').trim().slice(0, MAX_UNIT)) : '');

/** A factor as a person typed it: above 0, at most 100000, up to 3 decimals; null when it isn't one. */
function factorOf(v) {
  const n = finance.amountOf(v, { min: 0.001, max: MAX_FACTOR, places: 3 });
  return n === undefined ? null : n;
}

const round3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
/**
 * A line counted in the supplier's unit, as the form needs it (in the material's unit): quantity × factor, and the
 * price that keeps the line's total to the piastre. A price has 2 decimals, so it cannot always: then null, and the
 * line stays as printed for a person to settle. (10 cartons at 120 with 12 in a carton: 120 pieces at 10. At 125:
 * 10.42 a piece would make 1250.40, so nothing.)
 */
function convert({ qty, price, factor } = {}) {
  const f = factorOf(factor);
  if (f === null || typeof qty !== 'number' || typeof price !== 'number' || !(qty > 0) || !(price >= 0)) return null;
  const total = finance.round2(qty * price);
  const q = round3(qty * f);
  // (The form's own limits for a quantity and a price: src/finance.js, cleanBill.)
  if (!(q >= 0.001 && q <= 1e6)) return null;
  const near = finance.round2(total / q);
  for (const p of [near, finance.round2(near - 0.01), finance.round2(near + 0.01)]) {
    if (p >= 0 && p <= 1e7 && finance.round2(q * p) === total) return { qty: q, price: p };
  }
  return null;
}

// (Ids are keys of plain objects that go through JSON: one that would reach the prototype is nobody's id.)
const isId = (v) => typeof v === 'string' && v !== '' && v !== '__proto__' && v.length <= 200;
const plain = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
const own = (o, k) => (o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined);
/** The materials a line can name: the reader's own rule (not archived). */
const existing = (materials) => new Map((Array.isArray(materials) ? materials : []).filter((m) => m && !m.archived && isId(m.id)).map((m) => [m.id, m]));

/** The two objects, copied down to their values. */
function copyOf(data) {
  const d = plain(data);
  const aliases = {};
  for (const [sid, names] of Object.entries(plain(d.aliases))) if (isId(sid)) aliases[sid] = { ...plain(names) };
  const units = {};
  for (const [sid, byMaterial] of Object.entries(plain(d.units))) {
    if (!isId(sid)) continue;
    units[sid] = {};
    for (const [mid, factors] of Object.entries(plain(byMaterial))) if (isId(mid)) units[sid][mid] = { ...plain(factors) };
  }
  return { aliases, units };
}
/** A supplier's part put back: nothing kept for an empty one. */
function put(all, supplierId, part) {
  if (Object.keys(part).length) all[supplierId] = part;
  else delete all[supplierId];
}

/** The material a supplier's printed name was learned to be, or null. */
function aliasFor(aliases, supplierId, printed) {
  const key = normalise(printed);
  const id = key && isId(supplierId) ? own(own(aliases, supplierId), key) : undefined;
  return isId(id) ? id : null;
}
/** How many of the material's unit one of the supplier's printed unit holds, or null when nobody has said. */
function factorFor(units, supplierId, materialId, printedUnit) {
  const key = unitKey(printedUnit);
  if (!key || !isId(supplierId) || !isId(materialId)) return null;
  return factorOf(own(own(own(units, supplierId), materialId), key));
}

/**
 * What a saved bill teaches. `draftLines`: the read's lines as the server kept them (check's `draftLines`:
 * [{ text, materialId, unit, added? }]); `savedLines`: the lines as the form sent them, each with `readLine` (the
 * index of the draft line it came from; none for a line typed by hand), `materialId`, and, when the person was asked
 * how many are in the printed unit, `unitFactor` with `printedUnit`. `supplierId`: the saved bill's supplier.
 *
 *  - A read line saved with another material than the draft proposed (or with one where it proposed none) is a name
 *    learned: its printed text → that material. A line saved as proposed teaches nothing new, except when this
 *    supplier's alias says otherwise (the draft was read for another supplier): the person's last word stands.
 *  - A read line whose proposed material the person took away forgets the alias for its text.
 *  - Lines the server added (delivery, tax, rounding), lines typed by hand and lines without printed text teach no name.
 *  - A valid `unitFactor` on a line with a material and a printed unit that is not the material's own is a factor learned.
 *  - A material that is gone (or archived) is never stored.
 *  - A supplier keeps its newest 2000 names and 500 factors; the oldest go first. (Order is the objects' own key
 *    order, which survives JSON; a name that is only a whole number sorts first there, so it counts as the oldest.)
 *
 * Returns { aliases, units, learned }: `learned` lists what changed, for the route's log and the page:
 *   { kind: 'alias', text, materialId, was }   (materialId null: forgotten; was: the material before, or null)
 *   { kind: 'unit', materialId, unit, factor, was }
 */
function learn(data, { supplierId, draftLines, savedLines, materials } = {}) {
  const out = copyOf(data);
  const learned = [];
  if (!isId(supplierId)) return { ...out, learned };
  const mats = existing(materials);
  const drafts = Array.isArray(draftLines) ? draftLines : [];
  const names = own(out.aliases, supplierId) || {};
  const factors = own(out.units, supplierId) || {};
  for (const s of Array.isArray(savedLines) ? savedLines : []) {
    if (!s || typeof s !== 'object') continue;
    const d = Number.isInteger(s.readLine) && s.readLine >= 0 && s.readLine < drafts.length ? drafts[s.readLine] : null;
    const from = d && typeof d === 'object' && !d.added ? d : null;
    const saved = isId(s.materialId) ? s.materialId : null;
    if (saved && !mats.has(saved)) continue;

    // (A read line the person rewrote into another item teaches nothing about the printed name: the material they
    // then picked is for what they typed, not for what the bill said.)
    const typed = from && typeof s.text === 'string' ? normalise(s.text) : '';
    const key = from && !(typed && typed !== normalise(from.text)) ? normalise(from.text) : '';
    if (key) {
      const proposed = isId(from.materialId) ? from.materialId : null;
      const was = isId(own(names, key)) ? names[key] : null;
      if (saved && (saved !== proposed || was) && was !== saved) {
        // (Taken out first: a name learned again is the newest, not where it stood.)
        delete names[key];
        names[key] = saved;
        learned.push({ kind: 'alias', text: key, materialId: saved, was });
      } else if (!saved && proposed && was) {
        delete names[key];
        learned.push({ kind: 'alias', text: key, materialId: null, was });
      }
    }

    const factor = saved ? factorOf(s.unitFactor) : null;
    const unit = factor === null ? '' : unitKey(typeof s.printedUnit === 'string' && s.printedUnit.trim() ? s.printedUnit : from ? from.unit : '');
    // (The material's own unit holds one of itself: nothing to learn.)
    if (unit && unit !== unitKey(mats.get(saved).unit)) {
      const mine = own(factors, saved) || {};
      const was = factorOf(own(mine, unit));
      if (was !== factor) {
        delete mine[unit];
        mine[unit] = factor;
        // (The material goes last too: the oldest factors are those of the materials touched longest ago.)
        delete factors[saved];
        factors[saved] = mine;
        learned.push({ kind: 'unit', materialId: saved, unit, factor, was });
      }
    }
  }
  const keys = Object.keys(names);
  for (const k of keys.slice(0, Math.max(0, keys.length - MAX_ALIASES))) delete names[k];
  let count = Object.values(factors).reduce((n, f) => n + Object.keys(f).length, 0);
  for (const mid of Object.keys(factors)) {
    for (const u of Object.keys(factors[mid])) {
      if (count <= MAX_UNITS) break;
      delete factors[mid][u];
      count -= 1;
    }
    if (!Object.keys(factors[mid]).length) delete factors[mid];
  }
  put(out.aliases, supplierId, names);
  put(out.units, supplierId, factors);
  return { ...out, learned };
}

/**
 * One thing forgotten, from the supplier's account. { supplierId, kind: 'alias', key } (the name as listFor gives
 * it, or as printed) or { supplierId, kind: 'unit', materialId, unit }. Returns { aliases, units, forgotten }:
 * `forgotten` false when there was nothing of that name to forget.
 */
function forget(data, { supplierId, kind, key, materialId, unit } = {}) {
  const out = copyOf(data);
  let forgotten = false;
  // (As stored first, then as it would be stored: the page may send either.)
  const find = (part, v, norm) => [v, norm(v)].find((k) => typeof k === 'string' && k !== '' && own(part, k) !== undefined);
  if (isId(supplierId) && kind === 'alias') {
    const names = own(out.aliases, supplierId) || {};
    const k = find(names, key, normalise);
    if (k !== undefined) {
      delete names[k];
      forgotten = true;
      put(out.aliases, supplierId, names);
    }
  }
  if (isId(supplierId) && kind === 'unit' && isId(materialId)) {
    const factors = own(out.units, supplierId) || {};
    const mine = own(factors, materialId) || {};
    const k = find(mine, unit, unitKey);
    if (k !== undefined) {
      delete mine[k];
      forgotten = true;
      put(factors, materialId, mine);
      put(out.units, supplierId, factors);
    }
  }
  return { ...out, forgotten };
}

/**
 * What a supplier has taught, for its account page, oldest first:
 * { aliases: [{ text, materialId, materialName }], units: [{ materialId, materialName, unit, factor, materialUnit }] }.
 * A material that is gone (or archived) is not shown: what was learned for it does nothing while it is away.
 */
function listFor(data, supplierId, materials) {
  const d = plain(data);
  const mats = existing(materials);
  const out = { aliases: [], units: [] };
  if (!isId(supplierId)) return out;
  for (const [text, id] of Object.entries(plain(own(d.aliases, supplierId)))) {
    if (mats.has(id)) out.aliases.push({ text, materialId: id, materialName: mats.get(id).name });
  }
  for (const [mid, factors] of Object.entries(plain(own(d.units, supplierId)))) {
    const m = mats.get(mid);
    if (!m) continue;
    for (const [unit, v] of Object.entries(plain(factors))) {
      const factor = factorOf(v);
      if (factor !== null) out.units.push({ materialId: mid, materialName: m.name, unit, factor, materialUnit: m.unit });
    }
  }
  return out;
}

module.exports = { normalise, unitKey, factorOf, convert, aliasFor, factorFor, learn, forget, listFor, MAX_ALIASES, MAX_UNITS, MAX_FACTOR };
