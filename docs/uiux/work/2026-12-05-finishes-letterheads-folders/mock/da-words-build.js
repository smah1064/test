// Dashboard Lot A (da-), #340: writes the dashboard spec's NEW words into d-shared.js (between its WORDS:BEGIN and WORDS:END
// lines), read from the wording tables of ../ux-spec-dashboard.md (4.5, 5.6, 6.3, 7.3, 8.6, 9.5, 10.3), so every dashboard
// picture carries the spec's words exactly and nobody retypes one. Run again whenever the spec's wording changes:
//   node docs/uiux/work/2026-12-05-finishes-letterheads-folders/mock/da-words-build.js
// Today's own keys the spec reuses are NOT copied: on a real dashboard page D_SHARED.t() reads them from the page (POD.t).
// The message's words (the table with no keys in 4.5) get the keys msg.<the row's first cell, dashed>.
const fs = require('fs');
const path = require('path');
const HERE = __dirname;
const spec = fs.readFileSync(path.join(HERE, '..', 'ux-spec-dashboard.md'), 'utf8');
const words = {};
const rows = spec.split('\n').filter((l) => /^\|/.test(l) && !/^\|\s*-/.test(l)).map((l) => l.replace(/^\|/, '').replace(/\|\s*$/, '').split(/(?<!\\)\|/).map((c) => c.trim()));
let inMsg = false;
for (const c of rows) {
  if (c.length !== 3) { inMsg = false; continue; }
  if (c[0] === 'Word' && c[1] === 'English') { inMsg = true; continue; }
  if (/^(Key|State|What)$/.test(c[0])) { inMsg = false; continue; }
  const m = /^`([A-Za-z0-9_.-]+)`(?:\s*\(.*\))?$/.exec(c[0]);
  let key = m ? m[1] : inMsg ? 'msg.' + c[0].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') : null;
  if (!key) continue;
  let en = c[1], ar = c[2];
  // the pass line of the message: the note in brackets is an instruction, not words: the mark (U+200E) goes before {tail}
  if (/\(with a left-to-right mark, U\+200E, before \{tail\}\)$/.test(ar)) ar = ar.replace(/\s*\(with a left-to-right mark.*$/, '').replace('{tail}', '\u200e{tail}');
  if (key === 'job.order.lam') continue;   // no key any more (spec 16.1 point 5): the line is the lamination's own name
  en = en.replace(/\s*\((?:names in the list|same separators)[^)]*\)\s*$/, '');   // an instruction to the builder, not words
  if (words[key] && (words[key][0] !== en || words[key][1] !== ar)) console.warn('two wordings for ' + key + ': kept the first');
  if (!words[key]) words[key] = [en, ar];
}
// words the spec gives in a sentence of section 16, not in a table: read from the sentence, never typed here
const prose = /`acc\.src\.house` with finishes in the same charge: \u201c([^\u201d]+)\u201d \/ \u00ab([^\u00bb]+)\u00bb/.exec(spec.replace(/\s*\n\s*/g, ' '));
if (prose) words['acc.src.houseFin'] = [prose[1], prose[2]]; else console.warn('acc.src.houseFin: the spec sentence was not found');
const keys = Object.keys(words).sort();
const block = '  const WORDS = {\n' + keys.map((k) => '    ' + JSON.stringify(k) + ': ' + JSON.stringify(words[k]).replace(/\u200e/g, '\\u200e')).join(',\n') + '\n  };';
const file = path.join(HERE, 'd-shared.js');
const src = fs.readFileSync(file, 'utf8');
const a = src.indexOf('/* WORDS:BEGIN'), b = src.indexOf('/* WORDS:END */');
if (a < 0 || b < 0) { console.error('d-shared.js has no WORDS:BEGIN / WORDS:END lines'); process.exit(1); }
const head = src.slice(a, src.indexOf('*/', a) + 2);
fs.writeFileSync(file, src.slice(0, a) + head + '\n' + block + '\n  ' + src.slice(b));
console.log(keys.length + ' keys written into d-shared.js');
