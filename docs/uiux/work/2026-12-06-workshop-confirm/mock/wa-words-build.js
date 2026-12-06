// Builds wa-words.js from ux-spec.md section 5.1 (rows "| wk.key | English | Arabic |"). Run: node wa-words-build.js
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'ux-spec.md'), 'utf8');
const W = {};
for (const line of src.split('\n')) {
  const m = line.match(/^\|\s*(wk\.[\w.]+)\s*\|(.*)\|\s*$/);
  if (!m) continue;
  const cells = m[2].split('|').map(s => s.trim());
  if (cells.length !== 2) continue;
  W[m[1]] = { en: cells[0], ar: cells[1] };
}
fs.writeFileSync(path.join(__dirname, 'wa-words.js'),
  '// GENERATED from ux-spec.md by wa-words-build.js. Do not edit by hand.\nwindow.WK = ' + JSON.stringify(W, null, 1) + ';\n');
console.log(Object.keys(W).length + ' keys');
