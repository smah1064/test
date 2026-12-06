'use strict';

/**
 * Font matching for imported designs (issue #351). A PSD names its fonts by PostScript name (e.g. "HelveticaNeue-Bold",
 * "GESSTwoMedium-Medium"); the editor can only use the site's own fonts (public/fonts/fonts.css) and, later, custom
 * fonts uploaded by the admins. matchFont() picks the same family when the site has it, otherwise the closest one for
 * the text's script (Arabic or Latin) and the font's style (serif, script, Kufi, condensed, plain sans).
 *
 * Everything here is deterministic: the same name and text always give the same answer.
 */

const ARABIC_RE = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;
const LATIN_RE = /[A-Za-zÀ-ɏ]/;

// Words that name a weight or style at the end of a font name ("Cairo-Bold", "HelveticaNeueBoldItalic").
const STYLE_WORDS = [
  'extrabold', 'ultrabold', 'semibold', 'demibold', 'extralight', 'ultralight', 'bold', 'black', 'heavy', 'medium',
  'regular', 'light', 'thin', 'hairline', 'book', 'roman', 'normal', 'italic', 'oblique', 'demi', 'plain', 'std', 'pro',
];

/** True when the text has Arabic letters. */
function hasArabic(text) { return ARABIC_RE.test(String(text || '')); }

/** 700 for bold-ish names (Bold, Black, Heavy, SemiBold…), else 400. Light/Thin names stay 400. */
function guessWeight(name, fauxBold) {
  const n = String(name || '').toLowerCase();
  if (fauxBold) return 700;
  if (/light|thin|hairline/.test(n)) return 400;
  return /bold|black|heavy|ultra|demi/.test(n) ? 700 : 400;
}

/** True for Italic / Oblique names. */
function guessItalic(name, fauxItalic) {
  return !!fauxItalic || /italic|oblique/i.test(String(name || ''));
}

// Lower case with spaces, hyphens and underscores removed.
function squash(s) { return String(s || '').toLowerCase().replace(/[\s\-_]+/g, ''); }

// The family part of a font name: "HelveticaNeue-Bold" → "helveticaneue", "CairoBold" → "cairo".
function familyKey(name) {
  let s = String(name || '').trim();
  const dash = s.indexOf('-');
  if (dash > 0) s = s.slice(0, dash); // PostScript names put the style after the hyphen
  let k = squash(s);
  for (let changed = true; changed && k;) {
    changed = false;
    for (const w of STYLE_WORDS) {
      if (k.length > w.length && k.endsWith(w)) { k = k.slice(0, -w.length); changed = true; break; }
    }
  }
  return k;
}

// Parses "U+0600-06FF,U+0750" into [[0x600, 0x6ff], [0x750, 0x750]].
function parseRanges(value) {
  const out = [];
  for (const part of String(value).split(',')) {
    const m = /U\+([0-9A-F?]+)(?:-([0-9A-F]+))?/i.exec(part.trim());
    if (!m) continue;
    if (m[1].includes('?')) { // wildcard form U+04??
      out.push([parseInt(m[1].replace(/\?/g, '0'), 16), parseInt(m[1].replace(/\?/g, 'F'), 16)]);
    } else {
      const a = parseInt(m[1], 16);
      out.push([a, m[2] ? parseInt(m[2], 16) : a]);
    }
  }
  return out;
}

function covers(ranges, code) { return ranges.some(([a, b]) => code >= a && code <= b); }

/**
 * Reads the site's fonts.css text into one entry per family:
 * [{ family, weights: [400, 700], arabic, latin, italic }], in the order the families first appear.
 */
function siteFonts(fontsCssText) {
  const byFamily = new Map();
  const blocks = String(fontsCssText || '').match(/@font-face\s*\{[^}]*\}/g) || [];
  for (const block of blocks) {
    const fam = /font-family\s*:\s*(['"]?)([^;'"]+)\1\s*;/i.exec(block);
    if (!fam) continue;
    const family = fam[2].trim();
    const weightM = /font-weight\s*:\s*([^;]+);/i.exec(block);
    const styleM = /font-style\s*:\s*([^;]+);/i.exec(block);
    const rangeM = /unicode-range\s*:\s*([^;]+);/i.exec(block);
    const weights = [];
    if (weightM) {
      const nums = weightM[1].trim().split(/\s+/).map(Number).filter(Number.isFinite);
      if (nums.length === 2) { // variable font range "100 900"
        for (let w = Math.ceil(nums[0] / 100) * 100; w <= nums[1]; w += 100) weights.push(w);
      } else if (nums.length) weights.push(nums[0]);
      else if (/bold/i.test(weightM[1])) weights.push(700);
      else weights.push(400);
    } else weights.push(400);
    const ranges = rangeM ? parseRanges(rangeM[1]) : null;
    let f = byFamily.get(family);
    if (!f) { f = { family, weights: [], arabic: false, latin: false, italic: false }; byFamily.set(family, f); }
    for (const w of weights) if (!f.weights.includes(w)) f.weights.push(w);
    if (!ranges) f.latin = true;
    else {
      if (covers(ranges, 0x0600)) f.arabic = true;
      if (covers(ranges, 0x0041)) f.latin = true;
    }
    if (styleM && /italic|oblique/i.test(styleM[1])) f.italic = true;
  }
  const out = [...byFamily.values()];
  for (const f of out) f.weights.sort((a, b) => a - b);
  return out;
}

// The weight to use from a family: asked ≥ 600 → its boldest weight up to 900, else the one nearest 400.
function pickWeight(font, asked) {
  const ws = (font.weights && font.weights.length ? font.weights : [400]).slice().sort((a, b) => a - b);
  if (asked >= 600) {
    const upTo900 = ws.filter((w) => w <= 900);
    const top = upTo900.length ? upTo900[upTo900.length - 1] : ws[0];
    if (top >= 600) return top;
  }
  let best = ws[0];
  for (const w of ws) if (Math.abs(w - 400) < Math.abs(best - 400)) best = w;
  return best;
}

// Families to try, in order, for a font name's style and the text's script.
function candidates(nameLower, arabic) {
  if (/kuf[iy]|kufic/.test(nameLower)) return ['Reem Kufi', 'Kufam'];
  // (#342: the formal scripts of wedding templates, by name: Parisienne, Great Vibes, Allura, Champagne…)
  const formal = /parisienne|vibes|allura|sacramento|alex ?brush|champagne|signature|tangerine|pinyon|italianno|windsong|monsieur|petit ?formal|rouge ?script|parisian|edwardian|kunstler|bickham|wedding/.test(nameLower);
  if (formal || /script|brush|hand|ruq[ae]a|diwani|thuluth|callig|marker/.test(nameLower)) {
    if (arabic) return ['Aref Ruqaa'];
    if (formal) return ['Great Vibes', 'Dancing Script'];
    return /brush|marker/.test(nameLower) ? ['Pacifico', 'Dancing Script'] : ['Dancing Script', 'Pacifico'];
  }
  const serif = (/serif/.test(nameLower) && !/sans/.test(nameLower)) ||
    /times|georgia|garamond|naskh|amiri|baskerville|didot|bodoni|minion|caslon|palatino|cambria|slab|rockwell|courier|lora|colus|butler|cinzel|cormorant|merriweather|crimson|trajan|playfair|prata|marcellus|forum|bellefair|gilda/.test(nameLower);
  if (serif) {
    if (arabic) return ['Amiri'];
    return /slab|rockwell|courier/.test(nameLower) ? ['Roboto Slab', 'Playfair Display'] : ['Playfair Display', 'Roboto Slab'];
  }
  if (!arabic && /condensed|compressed|narrow|display|impact|gothic|bebas|anton|oswald/.test(nameLower)) {
    return /impact|anton|compressed|bebas/.test(nameLower) ? ['Anton', 'Oswald'] : ['Oswald', 'Anton'];
  }
  return arabic ? ['Cairo'] : ['Montserrat'];
}

/**
 * Picks the site font for a PSD font. `name` is the PostScript name (or family), `weight` 400/700 (guessed from the
 * name when missing), `text` the words that will be set in it. `fonts` is siteFonts() output, optionally with custom
 * fonts in the same shape plus `postscript: [names]`. Returns { family, weight, replaced }.
 */
function matchFont({ name, weight, italic } = {}, text, fonts) {
  const list = Array.isArray(fonts) ? fonts : [];
  const asked = Number(weight) || guessWeight(name);
  void italic; // the site has no italic faces today; kept in the signature for custom fonts later
  const fullKey = squash(name);
  const famKey = familyKey(name);

  // Same font: family or a listed PostScript name, ignoring spaces, hyphens, case and weight words.
  if (fullKey) {
    for (const f of list) {
      const fk = squash(f.family);
      const ps = (f.postscript || []).map(squash);
      if (fk === famKey || fk === fullKey || ps.includes(fullKey) || (famKey && ps.map(familyKey).includes(famKey))) {
        return { family: f.family, weight: pickWeight(f, asked), replaced: false };
      }
    }
  }

  // Closest font for the script: Arabic letters → Arabic-capable families (mixed text too); otherwise Latin.
  const nameLower = String(name || '').toLowerCase();
  const t = String(text || '');
  const arabic = hasArabic(t) || (!LATIN_RE.test(t) && /arab|naskh|kuf|ruq|diwani|thuluth|ge ?ss|gess/.test(nameLower));
  const capable = list.filter((f) => (arabic ? f.arabic : f.latin));
  const pool = capable.length ? capable : list;
  if (!pool.length) return { family: arabic ? 'Cairo' : 'Montserrat', weight: asked >= 600 ? 700 : 400, replaced: true };
  const byName = new Map(pool.map((f) => [f.family.toLowerCase(), f]));
  const tries = [...candidates(nameLower, arabic), arabic ? 'Cairo' : 'Montserrat'];
  let chosen = null;
  for (const fam of tries) { chosen = byName.get(fam.toLowerCase()); if (chosen) break; }
  if (!chosen) chosen = pool.slice().sort((a, b) => a.family.localeCompare(b.family))[0];
  return { family: chosen.family, weight: pickWeight(chosen, asked), replaced: true };
}

module.exports = { siteFonts, matchFont, guessWeight, guessItalic, hasArabic, familyKey };
