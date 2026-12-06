'use strict';

// What the bill reader learns from saved bills (#103, src/bill-learning.js): how a printed name is compared, what a
// saved bill teaches (a name, a unit's factor), what is forgotten, and what the supplier's account lists. Plain data
// in, plain data out: nothing here reads a store or calls anything.
const test = require('node:test');
const assert = require('node:assert');
const learning = require('../src/bill-learning');
const finance = require('../src/finance');

const { normalise } = learning;
const materials = () => [
  { id: 'mug', name: 'Blank mug', unit: 'piece', suppliers: [{ partyId: 's1', price: 35 }] },
  { id: 'paper', name: 'A4 paper', unit: 'pack', suppliers: [] },
  { id: 'film', name: 'DTF film', unit: 'meter', suppliers: [] },
  { id: 'old', name: 'Old film', unit: 'meter', suppliers: [], archived: true },
];
const nothing = () => ({ aliases: {}, units: {} });
/** Frozen all the way down: a function that changed what it was given would throw. */
const frozen = (o) => { if (o && typeof o === 'object') { Object.values(o).forEach(frozen); Object.freeze(o); } return o; };
const teach = (data, draftLines, savedLines, more = {}) => learning.learn(frozen(data), { supplierId: 's1', draftLines, savedLines, materials: materials(), ...more });
const read = (text, materialId = null, unit = null) => ({ text, materialId, unit });

// ---------- A printed name, as it is compared ----------
test('normalise: diacritics, tatweel and Arabic digits give the plain form', () => {
  const plain = 'مج ابيض 11 اونصه';
  assert.strictEqual(normalise('مَجّ أَبْيَض ١١ أُونصة'), plain);
  assert.strictEqual(normalise('مـــج أبيـــض ۱۱ أونصة'), plain, 'tatweel and Persian digits');
  assert.strictEqual(normalise('مج ابيض 11 اونصه'), plain, 'the plain form is itself');
  assert.strictEqual(normalise('  «مج   أبيض\n١١\u00A0أونصة».  '), plain, 'spaces, line breaks, quotes and the full stop');
  assert.strictEqual(normalise('\u200Fمج أبيض 11 أونصة\u200E'), plain, 'direction marks');
});

test('normalise: each rule on its own', () => {
  // The alef forms; the small alef above is a mark.
  assert.strictEqual(normalise('أحمد إبراهيم آدم ٱلله'), 'احمد ابراهيم ادم الله');
  assert.strictEqual(normalise('رحمٰن'), 'رحمن');
  // ى → ي, ة → ه, and the same letters from a Persian keyboard.
  assert.strictEqual(normalise('مستشفى'), 'مستشفي');
  assert.strictEqual(normalise('كرتونة'), 'كرتونه');
  assert.strictEqual(normalise('کرتونة ورقی'), 'كرتونه ورقي');
  // Presentation forms (a PDF's own letters) are the ordinary ones.
  assert.strictEqual(normalise('\uFEFB \uFDF2'), 'لا الله');
  assert.strictEqual(normalise('Ａ４'), 'a4');
  // Digits of every kind.
  assert.strictEqual(normalise('٠١٢٣٤٥٦٧٨٩ ۰۱۲۳۴۵۶۷۸۹'), '0123456789 0123456789');
  // Latin is lower-cased; Arabic has no case.
  assert.strictEqual(normalise('Blank MUG 11oz'), 'blank mug 11oz');
  // Punctuation goes at the ends only.
  assert.strictEqual(normalise('- ورق A4 (80 جم).'), 'ورق a4 (80 جم');
  assert.strictEqual(normalise('#12/5-B*'), '12/5-b');
  // Nothing to compare.
  for (const v of ['', '   ', '...', '—', 'ــــ', null, undefined, {}, ['a'], true]) assert.strictEqual(normalise(v), '', String(v));
  assert.strictEqual(normalise(4011), '4011');
});

test('normalise: at most 120 characters, the same every time, and a second pass changes nothing', () => {
  const long = normalise(`${'ورق '.repeat(40)}`);
  assert.strictEqual([...long].length, 119, 'cut at 120, and the space left at the end dropped');
  assert.strictEqual(normalise('x'.repeat(500)).length, 120);
  assert.strictEqual(normalise('😀'.repeat(200)), '', 'symbols only: nothing');
  assert.strictEqual(normalise(`${'😀'.repeat(200)}a`), 'a');
  assert.strictEqual([...normalise('a😀'.repeat(200))].length, 119, 'cut by characters, never half of one');
  for (const s of ['مَجّ أَبْيَض ١١ أُونصة', '  Carton (36) ', 'İstanbul ẞ Ω', `${'a, '.repeat(60)}`, '\uFDF2 \uFEFB', 'a\u0301b', '١٬٢٥٠٫٥']) {
    assert.strictEqual(normalise(normalise(s)), normalise(s), s);
    assert.strictEqual(normalise(s), normalise(String(s)), s);
  }
  // Two names that are different stay different.
  assert.notStrictEqual(normalise('مج أبيض'), normalise('مج أسود'));
  assert.notStrictEqual(normalise('ورق A4'), normalise('ورق A3'));
});

test('a unit and a factor as they are kept', () => {
  assert.strictEqual(learning.unitKey(' كَرتونة '), 'كرتونه');
  assert.strictEqual(learning.unitKey('Carton.'), 'carton');
  assert.strictEqual(learning.unitKey(`${'ab'.repeat(30)}`).length, 20, 'no more than the reader keeps of a unit');
  for (const v of [null, undefined, 12, '', '  ', {}]) assert.strictEqual(learning.unitKey(v), '');
  // A factor: above 0, at most 100000, up to 3 decimals; text is read by the dashboard's one rule.
  for (const [v, n] of [[36, 36], [0.5, 0.5], [0.001, 0.001], [100000, 100000], [33.333, 33.333], ['36', 36], ['٣٦', 36], ['1,000', 1000]]) assert.strictEqual(learning.factorOf(v), n, String(v));
  for (const v of [0, -1, 100000.001, 100001, 1.2345, 0.0001, NaN, Infinity, 'abc', '', '1,5', '1e3', '0x10', null, undefined, true, [36], { n: 36 }]) assert.strictEqual(learning.factorOf(v), null, String(v));
});

test('convert: quantity × factor, and the price that keeps the total to the piastre, or nothing', () => {
  assert.deepStrictEqual(learning.convert({ qty: 10, price: 120, factor: 12 }), { qty: 120, price: 10 });
  assert.deepStrictEqual(learning.convert({ qty: 2.5, price: 90, factor: 6 }), { qty: 15, price: 15 });
  assert.deepStrictEqual(learning.convert({ qty: 3, price: 99.99, factor: 3 }), { qty: 9, price: 33.33 });
  assert.deepStrictEqual(learning.convert({ qty: 4, price: 50, factor: 0.5 }), { qty: 2, price: 100 }, 'a printed unit smaller than ours');
  assert.deepStrictEqual(learning.convert({ qty: 5, price: 0, factor: 36 }), { qty: 180, price: 0 }, 'a free line');
  assert.deepStrictEqual(learning.convert({ qty: 7, price: 12.5, factor: 1 }), { qty: 7, price: 12.5 });
  // 1250 over 360 pieces is 3.4722: 3.47 makes 1249.20 and 3.48 makes 1252.80.
  assert.strictEqual(learning.convert({ qty: 10, price: 125, factor: 36 }), null);
  assert.strictEqual(learning.convert({ qty: 1, price: 100, factor: 3 }), null);
  // Outside what the form takes, or not numbers at all.
  assert.strictEqual(learning.convert({ qty: 100, price: 1, factor: 100000 }), null, 'more than a million of anything');
  for (const bad of [{ qty: 0, price: 5, factor: 2 }, { qty: -1, price: 5, factor: 2 }, { qty: 1, price: -5, factor: 2 }, { qty: null, price: 5, factor: 2 }, { qty: 1, price: null, factor: 2 }, { qty: '10', price: 120, factor: 12 }, { qty: 1, price: 5, factor: 0 }, { qty: 1, price: 5 }, undefined]) {
    assert.strictEqual(learning.convert(bad), null, JSON.stringify(bad));
  }
  // Whatever comes back is what the form would total, to the piastre.
  let seed = 11;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
  let landed = 0;
  for (let i = 0; i < 4000; i++) {
    const qty = (1 + rnd(4000)) / [1, 1, 2, 4, 8][rnd(5)];
    const price = (1 + rnd(200000)) / 100;
    const factor = [2, 6, 10, 12, 24, 36, 50, 100, 144, 0.5, 2.5][rnd(11)];
    const c = learning.convert({ qty, price, factor });
    if (!c) continue;
    landed += 1;
    assert.strictEqual(finance.round2(c.qty * c.price), finance.round2(qty * price), `${qty} × ${price} by ${factor}`);
    assert.strictEqual(c.qty, Math.round(qty * factor * 1000) / 1000);
    assert.strictEqual(c.price, finance.round2(c.price));
  }
  assert.ok(landed > 100, `${landed} of 4000 landed`);
});

// ---------- What a saved bill teaches ----------
test('a material the person set on a read line is a name learned, under the plain form of what was printed', () => {
  const draftLines = [read('مَجّ أبيـض ١١ أونصة'), read('ورق'), read('', null, null)];
  const out = teach(nothing(), draftLines, [{ readLine: 0, materialId: 'mug' }, { readLine: 1 }, { readLine: 2, materialId: 'paper' }]);
  assert.deepStrictEqual(out.aliases, { s1: { 'مج ابيض 11 اونصه': 'mug' } }, 'a line left without a material, and one with no printed text, teach nothing');
  assert.deepStrictEqual(out.units, {});
  assert.deepStrictEqual(out.learned, [{ kind: 'alias', text: 'مج ابيض 11 اونصه', materialId: 'mug', was: null }]);
  // The same name printed plainly, or dressed otherwise, is found again.
  assert.strictEqual(learning.aliasFor(out.aliases, 's1', 'مج ابيض 11 اونصه'), 'mug');
  assert.strictEqual(learning.aliasFor(out.aliases, 's1', ' مج  أبيض ۱۱ أُونصة. '), 'mug');
  assert.strictEqual(learning.aliasFor(out.aliases, 's1', 'مج أسود ١١ أونصة'), null);
  assert.strictEqual(learning.aliasFor(out.aliases, 's2', 'مج ابيض 11 اونصه'), null, 'what one supplier prints says nothing about another');
  for (const args of [[null, 's1', 'x'], [out.aliases, null, 'x'], [out.aliases, 's1', ''], [out.aliases, 's1', null], [{ s1: 'x' }, 's1', 'x'], [{ s1: { x: 5 } }, 's1', 'x']]) assert.strictEqual(learning.aliasFor(...args), null);
});

test('changed, kept, changed again, taken away', () => {
  // The draft proposed paper; the person made it the mug.
  const one = teach(nothing(), [read('Item 4011', 'paper')], [{ readLine: 0, materialId: 'mug' }]);
  assert.deepStrictEqual(one.aliases, { s1: { 'item 4011': 'mug' } });
  // Saved as proposed (the alias did its work): nothing new.
  const kept = teach(one, [read('ITEM 4011', 'mug')], [{ readLine: 0, materialId: 'mug' }]);
  assert.deepStrictEqual([kept.aliases, kept.learned], [one.aliases, []]);
  // A proposal the model made by itself and the person kept: nothing to learn either.
  assert.deepStrictEqual(teach(nothing(), [read('A4 paper', 'paper')], [{ readLine: 0, materialId: 'paper' }]).aliases, {});
  // An aliased line changed to another material: the alias is replaced, and says what it was.
  const changed = teach(one, [read('Item 4011', 'mug')], [{ readLine: 0, materialId: 'film' }]);
  assert.deepStrictEqual(changed.aliases, { s1: { 'item 4011': 'film' } });
  assert.deepStrictEqual(changed.learned, [{ kind: 'alias', text: 'item 4011', materialId: 'film', was: 'mug' }]);
  // The material taken off the line: the alias is forgotten, and the supplier with nothing left is not kept.
  const gone = teach(changed, [read('Item 4011', 'film')], [{ readLine: 0, materialId: null }]);
  assert.deepStrictEqual(gone.aliases, {});
  assert.deepStrictEqual(gone.learned, [{ kind: 'alias', text: 'item 4011', materialId: null, was: 'film' }]);
  for (const none of ['', undefined, null]) assert.deepStrictEqual(teach(changed, [read('Item 4011', 'film')], [{ readLine: 0, materialId: none }]).aliases, {}, String(none));
  // Taken off a line nobody had taught: nothing to forget, nothing said.
  assert.deepStrictEqual(teach(one, [read('Other thing', 'paper')], [{ readLine: 0 }]).learned, []);
  // A line the draft left empty and the person left empty does not forget a name (its material may only be away).
  assert.deepStrictEqual(teach(one, [read('Item 4011', null)], [{ readLine: 0 }]).aliases, one.aliases);
});

test('the draft was read for another supplier: the saved bill\'s supplier learns what the person kept', () => {
  // s1 was taught the mug; a bill read as a stranger's proposed paper, and the person saved it for s1 as paper.
  const had = { aliases: { s1: { 'item 4011': 'mug' } }, units: {} };
  const out = teach(had, [read('Item 4011', 'paper')], [{ readLine: 0, materialId: 'paper' }]);
  assert.deepStrictEqual(out.aliases, { s1: { 'item 4011': 'paper' } }, "the person's last word stands");
  assert.deepStrictEqual(out.learned, [{ kind: 'alias', text: 'item 4011', materialId: 'paper', was: 'mug' }]);
  // Changed to what the supplier's alias already says: nothing to do.
  assert.deepStrictEqual(teach(had, [read('Item 4011', 'paper')], [{ readLine: 0, materialId: 'mug' }]).learned, []);
  // Each supplier's names are its own.
  const other = learning.learn(had, { supplierId: 's2', draftLines: [read('Item 4011')], savedLines: [{ readLine: 0, materialId: 'film' }], materials: materials() });
  assert.deepStrictEqual(other.aliases, { s1: { 'item 4011': 'mug' }, s2: { 'item 4011': 'film' } });
});

test('lines that teach no name: added by the server, typed by hand, pointing nowhere', () => {
  const draftLines = [read('مج'), { text: '', materialId: null, unit: null, added: 'delivery' }, { text: 'ضريبة القيمة المضافة', materialId: null, unit: null, added: 'tax' }, { text: 'فرق تقريب بعد الخصم', materialId: null, unit: null, added: 'rounding' }];
  const savedLines = [
    { readLine: 1, materialId: 'mug' }, { readLine: 2, materialId: 'mug' }, { readLine: 3, materialId: 'mug' },
    { materialId: 'paper' }, { readLine: null, materialId: 'paper' }, { readLine: '0', materialId: 'paper' }, { readLine: 0.5, materialId: 'paper' },
    { readLine: -1, materialId: 'paper' }, { readLine: 4, materialId: 'paper' }, { readLine: 1e9, materialId: 'paper' },
    null, 'x', 7, [],
  ];
  const out = teach(nothing(), draftLines, savedLines);
  assert.deepStrictEqual([out.aliases, out.units, out.learned], [{}, {}, []]);
  // Nothing to learn from, or nobody to learn for: the data comes back as it was, in new objects.
  const had = frozen({ aliases: { s1: { a: 'mug' } }, units: { s1: { mug: { carton: 36 } } } });
  for (const args of [undefined, {}, { supplierId: 's1' }, { supplierId: '', draftLines: [read('x')], savedLines: [{ readLine: 0, materialId: 'mug' }], materials: materials() }, { supplierId: 's1', draftLines: 'x', savedLines: 5, materials: null }]) {
    const same = learning.learn(had, args);
    assert.deepStrictEqual([same.aliases, same.units, same.learned], [had.aliases, had.units, []]);
    assert.notStrictEqual(same.aliases, had.aliases);
    assert.notStrictEqual(same.aliases.s1, had.aliases.s1);
    assert.notStrictEqual(same.units.s1.mug, had.units.s1.mug);
  }
  assert.deepStrictEqual(learning.learn(undefined, undefined), { aliases: {}, units: {}, learned: [] });
  assert.deepStrictEqual(learning.learn({ aliases: 'x', units: [1] }, {}), { aliases: {}, units: {}, learned: [] });
});

test('a material deleted or archived meanwhile is never stored', () => {
  const draftLines = [read('مج'), read('فيلم', null, 'رول'), read('ورق', 'mug')];
  const savedLines = [{ readLine: 0, materialId: 'ghost' }, { readLine: 1, materialId: 'old', unitFactor: 50, printedUnit: 'رول' }, { readLine: 2, materialId: 'paper' }];
  const out = teach(nothing(), draftLines, savedLines);
  assert.deepStrictEqual(out.aliases, { s1: { 'ورق': 'paper' } });
  assert.deepStrictEqual(out.units, {});
  // The material went between the read and the save: the name it had is left as it was, not rewritten to a ghost.
  const had = { aliases: { s1: { 'مج': 'mug' } }, units: {} };
  const after = learning.learn(had, { supplierId: 's1', draftLines: [read('مج', 'mug')], savedLines: [{ readLine: 0, materialId: 'paper' }], materials: materials().filter((m) => m.id !== 'paper') });
  assert.deepStrictEqual([after.aliases, after.learned], [had.aliases, []]);
  assert.deepStrictEqual(learning.learn(nothing(), { supplierId: 's1', draftLines: [read('مج')], savedLines: [{ readLine: 0, materialId: 'mug' }], materials: [] }).aliases, {});
});

test('a factor the person typed is learned for that supplier, material and printed unit', () => {
  const out = teach(nothing(), [read('مج أبيض', 'mug', 'كَرتونة')], [{ readLine: 0, materialId: 'mug', unitFactor: 36, printedUnit: 'كَرتونة' }]);
  assert.deepStrictEqual(out.units, { s1: { mug: { 'كرتونه': 36 } } });
  assert.deepStrictEqual(out.aliases, {}, 'the material was the draft\'s own: no name to learn');
  assert.deepStrictEqual(out.learned, [{ kind: 'unit', materialId: 'mug', unit: 'كرتونه', factor: 36, was: null }]);
  assert.strictEqual(learning.factorFor(out.units, 's1', 'mug', 'كرتونة'), 36);
  assert.strictEqual(learning.factorFor(out.units, 's1', 'mug', ' كرتونه. '), 36);
  assert.strictEqual(learning.factorFor(out.units, 's1', 'mug', 'دستة'), null);
  assert.strictEqual(learning.factorFor(out.units, 's1', 'paper', 'كرتونة'), null, 'a carton of another material is another carton');
  assert.strictEqual(learning.factorFor(out.units, 's2', 'mug', 'كرتونة'), null, "another supplier's carton too");
  for (const args of [[null, 's1', 'mug', 'x'], [out.units, 's1', 'mug', null], [out.units, 's1', null, 'كرتونة'], [{ s1: { mug: { x: 'many' } } }, 's1', 'mug', 'x'], [{ s1: { mug: { x: -3 } } }, 's1', 'mug', 'x']]) assert.strictEqual(learning.factorFor(...args), null);

  // A name and a factor from one line; the printed unit taken from the read when the form did not send it; text as typed.
  const both = teach(out, [read('شريط', null, 'Roll')], [{ readLine: 0, materialId: 'film', unitFactor: '٥٠' }]);
  assert.deepStrictEqual(both.aliases, { s1: { 'شريط': 'film' } });
  assert.deepStrictEqual(both.units, { s1: { mug: { 'كرتونه': 36 }, film: { roll: 50 } } });
  assert.deepStrictEqual(both.learned.map((x) => x.kind), ['alias', 'unit']);
  // The same factor again: nothing; another: replaced, saying what it was.
  assert.deepStrictEqual(teach(both, [read('شريط', 'film', 'roll')], [{ readLine: 0, materialId: 'film', unitFactor: 50, printedUnit: 'ROLL' }]).learned, []);
  const fixed = teach(both, [read('شريط', 'film', 'roll')], [{ readLine: 0, materialId: 'film', unitFactor: 45.5, printedUnit: 'roll' }]);
  assert.deepStrictEqual(fixed.units.s1.film, { roll: 45.5 });
  assert.deepStrictEqual(fixed.learned, [{ kind: 'unit', materialId: 'film', unit: 'roll', factor: 45.5, was: 50 }]);
  // A line typed by hand can carry one too: the form sends the unit it asked about.
  assert.deepStrictEqual(teach(nothing(), [], [{ materialId: 'paper', unitFactor: 5, printedUnit: 'كرتونة' }]).units, { s1: { paper: { 'كرتونه': 5 } } });
});

test('a factor is refused when it is not one, has no unit, no material, or is for the material\'s own unit', () => {
  const draftLines = [read('مج', 'mug', 'كرتونة'), read('مج', 'mug', null)];
  for (const unitFactor of [0, -5, 100000.5, 1.2345, 'abc', '1,5', NaN, null, undefined, '', true, [36]]) {
    assert.deepStrictEqual(teach(nothing(), draftLines, [{ readLine: 0, materialId: 'mug', unitFactor, printedUnit: 'كرتونة' }]).units, {}, String(unitFactor));
  }
  assert.deepStrictEqual(teach(nothing(), draftLines, [{ readLine: 1, materialId: 'mug', unitFactor: 36 }]).units, {}, 'no printed unit anywhere');
  assert.deepStrictEqual(teach(nothing(), draftLines, [{ readLine: 1, materialId: 'mug', unitFactor: 36, printedUnit: ' . ' }]).units, {});
  assert.deepStrictEqual(teach(nothing(), draftLines, [{ readLine: 0, unitFactor: 36, printedUnit: 'كرتونة' }]).units, {}, 'no material');
  assert.deepStrictEqual(teach(nothing(), draftLines, [{ readLine: 0, materialId: 'mug', unitFactor: 36, printedUnit: 'Piece' }]).units, {}, 'a piece holds one piece');
  assert.deepStrictEqual(teach(nothing(), draftLines, [{ readLine: 0, materialId: 'mug', unitFactor: 100000, printedUnit: 'pallet' }]).units, { s1: { mug: { pallet: 100000 } } });
  // 1 is a factor like another: the supplier's word for the material's own unit.
  assert.deepStrictEqual(teach(nothing(), draftLines, [{ readLine: 0, materialId: 'mug', unitFactor: 1, printedUnit: 'قطعة' }]).units, { s1: { mug: { 'قطعه': 1 } } });
});

test('caps: a supplier keeps its newest 2000 names and 500 factors', () => {
  const many = (n, from = 0) => Array.from({ length: n }, (_, i) => read(`item ${String.fromCharCode(97 + ((from + i) % 26))}${from + i}`));
  const saved = (n) => Array.from({ length: n }, (_, i) => ({ readLine: i, materialId: 'mug' }));
  const first = learning.learn(nothing(), { supplierId: 's1', draftLines: many(2000), savedLines: saved(2000), materials: materials() });
  assert.strictEqual(Object.keys(first.aliases.s1).length, 2000);
  const more = learning.learn(first, { supplierId: 's1', draftLines: many(3, 2000), savedLines: saved(3), materials: materials() });
  const keys = Object.keys(more.aliases.s1);
  assert.strictEqual(keys.length, 2000);
  assert.deepStrictEqual([keys[0], keys[keys.length - 1]], [normalise(many(1, 3)[0].text), normalise(many(1, 2002)[0].text)], 'the three oldest went');
  assert.strictEqual(learning.aliasFor(more.aliases, 's1', many(1, 0)[0].text), null);
  assert.strictEqual(more.learned.length, 3);
  // A name learned again moves to the newest end, so it is not the next to go.
  const again = learning.learn(more, { supplierId: 's1', draftLines: [many(1, 3)[0]].map((d) => ({ ...d, materialId: 'mug' })), savedLines: [{ readLine: 0, materialId: 'paper' }], materials: materials() });
  assert.strictEqual(Object.keys(again.aliases.s1).pop(), normalise(many(1, 3)[0].text));
  // The order survives the store's JSON.
  assert.deepStrictEqual(Object.keys(JSON.parse(JSON.stringify(more.aliases)).s1), keys);
  // Another supplier's names are not counted with these.
  const two = learning.learn(more, { supplierId: 's2', draftLines: many(1), savedLines: saved(1), materials: materials() });
  assert.deepStrictEqual([Object.keys(two.aliases.s1).length, Object.keys(two.aliases.s2).length], [2000, 1]);

  // Factors: 500 over all the supplier's materials; the oldest go, a material left with none goes with them.
  const units = (n, from, materialId) => Array.from({ length: n }, (_, i) => ({ materialId, unitFactor: 2 + ((from + i) % 90), printedUnit: `u${from + i}` }));
  const a = learning.learn(nothing(), { supplierId: 's1', draftLines: [], savedLines: [...units(2, 0, 'paper'), ...units(498, 2, 'mug')], materials: materials() });
  assert.deepStrictEqual([Object.keys(a.units.s1.paper).length, Object.keys(a.units.s1.mug).length], [2, 498]);
  const b = learning.learn(a, { supplierId: 's1', draftLines: [], savedLines: units(3, 500, 'film'), materials: materials() });
  assert.deepStrictEqual(Object.keys(b.units.s1), ['mug', 'film'], 'paper, the oldest, is gone whole');
  assert.deepStrictEqual([Object.keys(b.units.s1.mug).length, Object.keys(b.units.s1.film).length], [497, 3]);
  assert.strictEqual(b.units.s1.mug.u2, undefined);
  assert.strictEqual(b.units.s1.mug.u3, 5);
});

// ---------- Forgetting, and the account's list ----------
test('forget: one name or one factor, as stored or as printed; nothing else moves', () => {
  const had = frozen({ aliases: { s1: { 'مج ابيض': 'mug', 'item 4011': 'paper' }, s2: { 'مج ابيض': 'film' } }, units: { s1: { mug: { 'كرتونه': 36, 'دسته': 12 }, film: { roll: 50 } } } });
  const a = learning.forget(had, { supplierId: 's1', kind: 'alias', key: 'مج ابيض' });
  assert.deepStrictEqual(a, { aliases: { s1: { 'item 4011': 'paper' }, s2: { 'مج ابيض': 'film' } }, units: had.units, forgotten: true });
  assert.deepStrictEqual(learning.forget(had, { supplierId: 's1', kind: 'alias', key: ' مَجّ أبيض. ' }).aliases, a.aliases, 'as it was printed');
  assert.deepStrictEqual(learning.forget(a, { supplierId: 's1', kind: 'alias', key: 'ITEM 4011' }).aliases, { s2: { 'مج ابيض': 'film' } }, 'the last of a supplier: the supplier is not kept empty');
  const u = learning.forget(had, { supplierId: 's1', kind: 'unit', materialId: 'mug', unit: 'كرتونة' });
  assert.deepStrictEqual([u.units, u.aliases, u.forgotten], [{ s1: { mug: { 'دسته': 12 }, film: { roll: 50 } } }, had.aliases, true]);
  assert.deepStrictEqual(learning.forget(u, { supplierId: 's1', kind: 'unit', materialId: 'mug', unit: 'دسته' }).units, { s1: { film: { roll: 50 } } });
  assert.deepStrictEqual(learning.forget(had, { supplierId: 's1', kind: 'unit', materialId: 'film', unit: 'Roll' }).units, { s1: { mug: { 'كرتونه': 36, 'دسته': 12 } } });
  // Nothing of that name: the same data, and said so.
  for (const what of [
    { supplierId: 's1', kind: 'alias', key: 'nothing' }, { supplierId: 's3', kind: 'alias', key: 'مج ابيض' }, { supplierId: 's1', kind: 'alias' }, { supplierId: 's1', kind: 'alias', key: '' },
    { supplierId: 's1', kind: 'unit', materialId: 'mug', unit: 'pallet' }, { supplierId: 's1', kind: 'unit', materialId: 'paper', unit: 'كرتونه' }, { supplierId: 's1', kind: 'unit', unit: 'كرتونه' },
    { supplierId: 's1', kind: 'everything', key: 'مج ابيض' }, { kind: 'alias', key: 'مج ابيض' }, {}, undefined,
  ]) {
    assert.deepStrictEqual(learning.forget(had, what), { aliases: had.aliases, units: had.units, forgotten: false }, JSON.stringify(what));
  }
  assert.deepStrictEqual(learning.forget(undefined, { supplierId: 's1', kind: 'alias', key: 'x' }), { aliases: {}, units: {}, forgotten: false });
});

test('listFor: what a supplier taught, with the materials\' names; a material that is gone is not shown', () => {
  const data = frozen({
    aliases: { s1: { 'مج ابيض': 'mug', 'item 4011': 'paper', 'gone thing': 'ghost', 'old film': 'old', broken: 5 }, s2: { x: 'film' } },
    units: { s1: { mug: { 'كرتونه': 36, 'دسته': 12, bad: 'many', zero: 0 }, ghost: { box: 4 }, old: { roll: 50 }, film: { roll: 50.5 } } },
  });
  assert.deepStrictEqual(learning.listFor(data, 's1', materials()), {
    aliases: [{ text: 'مج ابيض', materialId: 'mug', materialName: 'Blank mug' }, { text: 'item 4011', materialId: 'paper', materialName: 'A4 paper' }],
    units: [
      { materialId: 'mug', materialName: 'Blank mug', unit: 'كرتونه', factor: 36, materialUnit: 'piece' },
      { materialId: 'mug', materialName: 'Blank mug', unit: 'دسته', factor: 12, materialUnit: 'piece' },
      { materialId: 'film', materialName: 'DTF film', unit: 'roll', factor: 50.5, materialUnit: 'meter' },
    ],
  });
  assert.deepStrictEqual(learning.listFor(data, 's2', materials()), { aliases: [{ text: 'x', materialId: 'film', materialName: 'DTF film' }], units: [] });
  for (const args of [[data, 's9', materials()], [data, null, materials()], [data, 's1', []], [data, 's1', null], [null, 's1', materials()], [{}, 's1', materials()], [{ aliases: 'x', units: 7 }, 's1', materials()]]) {
    assert.deepStrictEqual(learning.listFor(...args), { aliases: [], units: [] });
  }
  // What the list shows is what forget takes.
  const shown = learning.listFor(data, 's1', materials());
  let left = data;
  for (const a of shown.aliases) left = learning.forget(left, { supplierId: 's1', kind: 'alias', key: a.text });
  for (const u of shown.units) left = learning.forget(left, { supplierId: 's1', kind: 'unit', materialId: u.materialId, unit: u.unit });
  assert.deepStrictEqual(learning.listFor(left, 's1', materials()), { aliases: [], units: [] });
});

test('names that are also an object\'s own words are only names', () => {
  const words = ['constructor', 'toString', 'hasOwnProperty', '__proto__', 'valueOf'];
  const out = teach(nothing(), words.map((w) => read(w)), words.map((_, i) => ({ readLine: i, materialId: 'mug' })));
  assert.deepStrictEqual(Object.keys(out.aliases.s1), ['constructor', 'tostring', 'hasownproperty', 'proto', 'valueof']);
  assert.strictEqual({}.proto, undefined);
  assert.strictEqual(Object.getPrototypeOf(out.aliases.s1), Object.prototype);
  // Nothing taught: a word every object answers to is still not a name, a supplier or a unit.
  for (const w of words) {
    assert.strictEqual(learning.aliasFor({ s1: {} }, 's1', w), null, w);
    assert.strictEqual(learning.aliasFor({}, w, 'x'), null, w);
    assert.strictEqual(learning.factorFor({ s1: { mug: {} } }, 's1', 'mug', w), null, w);
    assert.strictEqual(learning.factorFor({ s1: {} }, 's1', w, 'carton'), null, w);
    assert.deepStrictEqual(learning.listFor(nothing(), w, materials()), { aliases: [], units: [] }, w);
  }
  // An id that would reach the prototype is nobody's.
  const hostile = JSON.parse('{"aliases":{"__proto__":{"x":"mug"},"s1":{"a":"mug"}},"units":{"__proto__":{"mug":{"carton":3}}}}');
  const kept = learning.learn(hostile, { supplierId: '__proto__', draftLines: [read('y')], savedLines: [{ readLine: 0, materialId: 'mug' }], materials: materials() });
  assert.deepStrictEqual([kept.aliases, kept.units, kept.learned], [{ s1: { a: 'mug' } }, {}, []]);
  assert.strictEqual({}.y, undefined);
  assert.strictEqual({}.x, undefined);
});

// A read line rewritten into another item: the material picked is for what was typed, so the printed name learns nothing.
test('a read line the person rewrote teaches nothing about the printed name; the same words in another spelling still do', () => {
  const L = require('../src/bill-learning');
  const materials = [{ id: 'mug', name: 'Blank mug', unit: 'piece' }, { id: 'tape', name: 'Tape', unit: 'roll' }];
  const draftLines = [{ text: 'مج أبيض', materialId: null, unit: null }];
  const base = { supplierId: 's1', draftLines, materials };
  const rewritten = L.learn({ aliases: {}, units: {} }, { ...base, savedLines: [{ readLine: 0, materialId: 'tape', text: 'شريط لاصق' }] });
  assert.deepStrictEqual(rewritten.learned, []);
  assert.deepStrictEqual(rewritten.aliases, {});
  const same = L.learn({ aliases: {}, units: {} }, { ...base, savedLines: [{ readLine: 0, materialId: 'mug', text: '  مَج  أبيض ' }] });
  assert.strictEqual(same.learned.length, 1);
  assert.strictEqual(L.aliasFor(same.aliases, 's1', 'مج أبيض'), 'mug');
  const noText = L.learn({ aliases: {}, units: {} }, { ...base, savedLines: [{ readLine: 0, materialId: 'mug' }] });
  assert.strictEqual(noText.learned.length, 1, 'a save without the text learns as before');
});
