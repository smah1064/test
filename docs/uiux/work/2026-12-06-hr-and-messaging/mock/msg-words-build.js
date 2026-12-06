// Builds msg-words.js from ../ux-spec-b.md section 4 (rows "| `key` | English | Arabic |"). Run: node msg-words-build.js
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'ux-spec-b.md'), 'utf8');
const sec = src.split('\n## 4. Words')[1].split('\n## 5.')[0];
const W = {};
for (const line of sec.split('\n')) {
  if (!/^\|\s*`/.test(line)) continue;
  const cells = line.replace(/^\||\|\s*$/g, '').split('|').map((s) => s.trim());
  if (cells.length !== 3) continue;
  const key = (/`([^`]+)`/.exec(cells[0]) || [])[1];
  let en = cells[1], ar = cells[2];
  ar = ar.replace(/\s*\((reuse|stays|retired)[^)]*\)\s*$/, '').replace(/:\s*retired.*$/, '').trim();
  if (!key || !ar || /^`?hj\./.test(key)) continue;
  if (key === 'ord.notes') continue;
  W[key] = { en, ar };
}
fs.writeFileSync(path.join(__dirname, 'msg-words.js'), '// GENERATED from ux-spec-b.md section 4 by msg-words-build.js. Do not edit by hand.\nwindow.MW = ' + JSON.stringify(W, null, 1) + ';\n');
console.log(Object.keys(W).length + ' keys');
