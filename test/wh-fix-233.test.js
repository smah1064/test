'use strict';

// «المخزن» QA #233: a code inside an Arabic sentence is kept left to right. The scan box's hint «مثلًا 1001-02-03 أو
// تيشيرت» showed the code backwards («03-02-1001»): a placeholder can't hold <bdi>, so the code is wrapped in the Unicode
// isolates U+2066 … U+2069, as #150 did for messages. The same for every warehouse text with a code in an Arabic
// sentence (hints, toasts, slips): the examples of codes, a shelf someone typed, a supplier's bill number, and a list of
// note numbers (which would otherwise run backwards: «IN-0002، IN-0001»).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const PUB = path.join(__dirname, '../public/js');
const read = (f) => fs.readFileSync(path.join(PUB, f), 'utf8');
const WORDS = (() => {
  const w = { POD_STRINGS: {} };
  for (const f of fs.readdirSync(PUB).filter((x) => /^i18n-admin-warehouse(-[a-z0-9-]+)?\.js$/.test(x))) vm.runInNewContext(read(f), { window: w });
  return w.POD_STRINGS;
})();
const LRI = '⁦';
const PDI = '⁩';
/** The parts of a text outside isolates (where a code would follow the Arabic line's direction). */
const outside = (s) => {
  let out = '';
  let depth = 0;
  for (const c of s) {
    if (c >= '⁦' && c <= '⁨') depth += 1;
    else if (c === PDI) depth = Math.max(0, depth - 1);
    else if (!depth) out += c;
  }
  return out;
};

test('#233 the scan box hint shows the code left to right in Arabic; English unchanged', () => {
  const [en, ar] = WORDS['wh.scan.placeholder'];
  assert.strictEqual(en, 'e.g. 1001-02-03 or T-shirt');
  assert.strictEqual(ar, `مثلًا ${LRI}1001-02-03${PDI} أو تيشيرت`);
});

test('#233 no Arabic warehouse text has a code (letters or digits joined by dashes) outside isolates', () => {
  const bad = [];
  for (const [key, pair] of Object.entries(WORDS)) {
    if (!key.startsWith('wh.') || !Array.isArray(pair)) continue;
    const codes = outside(String(pair[1] || '')).match(/[A-Za-z0-9]+(?:-[A-Za-z0-9]+)+/g);
    if (codes) bad.push(`${key}: ${codes.join(', ')}`);
  }
  assert.deepStrictEqual(bad, []);
  // (Including the item code's help and error, whose example is «S-DTF-60».)
  for (const key of ['wh.items.f.codeHelp', 'wh.items.err.code']) assert.ok(WORDS[key][1].includes(`${LRI}S-DTF-60${PDI}`), key);
});

test('#233 a shelf someone typed is isolated in the Arabic sentence that names it (item page, count, label)', () => {
  assert.strictEqual(WORDS['wh.items.loc'][1], `رف ${LRI}{loc}${PDI}`);
  assert.strictEqual(WORDS['wh.cnt.loc'][1], `رف ${LRI}{loc}${PDI}`);
  assert.strictEqual(WORDS['wh.qr.shelf'][1], `رف ${LRI}{s}${PDI}`);
  for (const key of ['wh.items.loc', 'wh.cnt.loc', 'wh.qr.shelf']) assert.ok(!WORDS[key][0].includes(LRI), `${key}: English unchanged`);
});

test('#233 note numbers and bill numbers put into a sentence go through the kit’s ltr()', () => {
  const core = read('admin-warehouse.js');
  assert.match(core, /ltr: \(x\) => \(x == null \|\| x === '' \? '' : `\\u2066\$\{x\}\\u2069`\)/, 'the kit has ltr()');
  // (Run the same arrow: an empty number stays empty, anything else is wrapped once.)
  const ltr = (x) => (x == null || x === '' ? '' : `⁦${x}⁩`);
  assert.deepStrictEqual([ltr('IN-0001'), ltr(''), ltr(null)], [`${LRI}IN-0001${PDI}`, '', '']);
  const inSrc = read('admin-warehouse-in.js');
  const outSrc = read('admin-warehouse-out.js');
  // Every list of note numbers («اتاستلم جزء: …», «في …», «اتسجل الصرف: …») isolates each number.
  const nosArgs = [...`${inSrc}\n${outSrc}`.matchAll(/\bnos: ([^}]*)\}/g)].map((m) => m[1]);
  assert.ok(nosArgs.length >= 4, 'the four call sites are found');
  for (const a of nosArgs) assert.match(a, /ltr/, `nos: ${a}`);
  const booksNos = inSrc.match(/const nos = \(w\.notes \|\| \[\]\)([^;]*);/);
  assert.ok(booksNos && /\.map\(k\.ltr\)/.test(booksNos[1]), 'the books row\'s receipt notes');
  // The supplier's bill number, as typed («فاتورة 2024-17»), in the books' «مستني منك».
  assert.match(inSrc, /const no = w\.no \? k\.ltr\(w\.no\) : t\('wh\.in\.billNoNumber'\);/);
  // (The count card's numbers were done in #W-81 with the same isolates.)
  assert.match(read('admin-warehouse-decide.js'), /wasteNos \|\| \[\]\)\.map\(ltr\)/);
});
