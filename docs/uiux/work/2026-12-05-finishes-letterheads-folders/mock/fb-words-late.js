// Lot B (prefix fb-), #340: the words of the spec that finish-words.js does not have yet, or has in an older wording.
// finish-words.js is Lot A's and is made from the spec's tables by fa-words-build.js; when the spec's words change after it was
// last made (ruling 22), a frame would show "[key]" or an old wording. This reads the SAME tables of ux-spec-customer.md
// section 8 at shoot time, with the same two patterns as Lot A's generator, and hands the shoot only the keys that are missing
// or different, so no word is ever typed by hand here. Once Lot A has run the generator again this returns nothing.
const fs = require('fs');
const path = require('path');
require('./finish-words.js');

exports.late = function () {
  const W = globalThis.FINISH_WORDS;
  const spec = fs.readFileSync(path.join(__dirname, '..', 'ux-spec-customer.md'), 'utf8');
  const s8 = spec.slice(spec.indexOf('\n## 8. '), spec.indexOf('\n## 9. '));
  const one = (cell) => { const m = /^`([A-Za-z0-9_.-]+)`(?:\s*\((?!existing|approved).*\))?$/.exec(cell.trim()); return m ? m[1] : null; };
  const bad = (v) => !v || /^\(?(as today|names file)\)?$/i.test(v);
  const out = {};
  s8.split('\n').filter((l) => /^\|/.test(l) && !/^\|\s*-/.test(l)).map((l) => l.replace(/^\|/, '').replace(/\|\s*$/, '').split(/(?<!\\)\|/).map((c) => c.trim())).forEach((c) => {
    const key = one(c[0]);
    if (!key) return;
    const en = c.length === 3 ? c[1] : c.length === 4 ? c[2] : null, ar = c.length === 3 ? c[2] : c.length === 4 ? c[3] : null;
    if (bad(en) || bad(ar) || out[key]) return;
    if (!W[key] || W[key][0] !== en || W[key][1] !== ar) out[key] = [en, ar];
  });
  return out;
};
if (require.main === module) console.log(exports.late());
