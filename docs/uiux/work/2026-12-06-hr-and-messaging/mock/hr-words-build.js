// Builds hr-words.js from ../ux-spec-a.md section 4 (rows "| `key` | English | Arabic |"; rows with several keys split on " / ").
// Run: node hr-words-build.js
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'ux-spec-a.md'), 'utf8');
const W = {};
for (const line of src.split('\n')) {
  if (!/^\|\s*`/.test(line)) continue;
  const cells = line.replace(/^\||\|\s*$/g, '').split('|').map(s => s.trim());
  if (cells.length !== 3) continue;
  const toks = [...cells[0].replace(/\([^)]*\)/g, '').matchAll(/`([^`]+)`/g)].map(m => m[1]);
  let en = cells[1], ar = cells[2];
  if (toks.length === 1) { W[toks[0]] = { en, ar }; continue; }
  const E = en.split(' / '), A = ar.split(' / ');
  if (E.length !== toks.length || A.length !== toks.length) { console.log('skip (counts differ): ' + toks.join(' ')); continue; }
  const base = toks[0];
  toks.forEach((t, i) => {
    const k = t.startsWith('.') ? base.replace(/\.[^.]+$/, '') + t : t;
    W[k] = { en: E[i], ar: A[i] };
  });
}
// rep.chip.all / .open / .answered / .fixed : first token is `rep.chip.all`, the rest are suffixes of it
fs.writeFileSync(path.join(__dirname, 'hr-words.js'), '// GENERATED from ux-spec-a.md section 4 by hr-words-build.js. Do not edit by hand.\nwindow.RW = ' + JSON.stringify(W, null, 1) + ';\n');
console.log(Object.keys(W).length + ' keys');
