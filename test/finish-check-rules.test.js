'use strict';

// #340 F6b (Part 6 of the approved build file; Management, 6 Dec 2026: "Yes and do recommended for all"): the checks before the cart, per
// kind of finish, in public/js/gloss-rules.js (the editor and the server run the same file). Each check at its boundary, for each kind,
// with its keys, levels and ids; the per-kind numbers; "first three of a kind". The numbers are Management's samples until a printer
// quotes one: if one changes, change the test with it, never weaken it.
const test = require('node:test');
const assert = require('node:assert');
const G = require('../public/js/gloss-rules');
const { getProduct } = require('../src/products');

const LETTER = getProduct('letterhead');
const FOLDERS = getProduct('folders');
const TRIM = { w: 8.27 * 25.4, h: (8.27 * 25.4 * 339) / 240 };
const KINDS = ['spotuv', 'raisedgloss', 'raisedfoil-gold', 'hotfoil-gold']; // one pass of each kind
const ZS = G.zones(LETTER, 'front');
const ctx = (extra) => ({ trimMm: TRIM, zones: ZS, coverage: {}, side: 'front', ...extra });
const el = (id, pass, extra) => ({ id, name: id, kind: 'shape', pass, arabic: false, rectMm: { x: 30, y: 30, w: 10, h: 10 }, solid: false, ...extra });
const keys = (list) => list.map((i) => i.key);
const one = (list, key) => list.filter((i) => i.key === key);

test('text: each kind has its own numbers, read at the moment of the check (an Arabic floor of its own)', () => {
  for (const pass of KINDS) {
    const kind = G.passKind(pass);
    const run = (pt, arabic) => G.checkElements([el('t', pass, { kind: 'text', pt, arabic: Boolean(arabic) })], ctx());
    assert.deepStrictEqual(keys(run(9.9)), ['finish.check.textStop'], pass);
    assert.deepStrictEqual(keys(run(10)), ['finish.check.textWarn'], pass);
    assert.deepStrictEqual(keys(run(11.9)), ['finish.check.textWarn'], pass);
    assert.deepStrictEqual(run(12), [], pass);
    assert.strictEqual(run(9.9)[0].kind, kind);
    assert.strictEqual(run(9.9)[0].pass, pass);
    assert.deepStrictEqual(run(9.9)[0].vars, { name: 't', pt: 9.9, min: 10 });
  }
  // The Arabic floor is its own number: with it at 12 an Arabic 11 pt text stops while a Latin one only warns.
  const before = G.SETTINGS.textStopPtArabic;
  try {
    G.SETTINGS.textStopPtArabic = 12;
    const t = (arabic) => G.checkElements([el('t', 'hotfoil-gold', { kind: 'text', pt: 11, arabic })], ctx());
    assert.deepStrictEqual(keys(t(true)), ['finish.check.textStop']);
    assert.strictEqual(t(true)[0].vars.min, 12);
    assert.deepStrictEqual(keys(t(false)), ['finish.check.textWarn'], 'Latin keeps its floor');
  } finally { G.SETTINGS.textStopPtArabic = before; }
  // A kind's own number: hot foil may print finer text than a clear gloss (a printer's number, here a test value).
  try {
    G.NUMBERS_BY_KIND.hotfoil = { textStopPt: 6, textWarnPt: 8 };
    const run = (pass, pt) => keys(G.checkElements([el('t', pass, { kind: 'text', pt })], ctx()));
    assert.deepStrictEqual(run('hotfoil-gold', 7), ['finish.check.textWarn']);
    assert.deepStrictEqual(run('hotfoil-gold', 8), []);
    assert.deepStrictEqual(run('spotuv', 7), ['finish.check.textStop'], 'another kind keeps the samples');
    assert.deepStrictEqual(G.numbers('hotfoil').textStopPt, 6);
  } finally { delete G.NUMBERS_BY_KIND.hotfoil; }
  assert.strictEqual(G.numbers('hotfoil').textStopPt, 10);
});

test('line: under 0.5 mm stops, under 1 mm warns, 1 mm is fine; the thickness is lineMm', () => {
  for (const pass of KINDS) {
    const run = (mm) => G.checkElements([el('l', pass, { lineMm: mm })], ctx());
    assert.deepStrictEqual(keys(run(0.49)), ['finish.check.lineStop'], pass);
    assert.deepStrictEqual(keys(run(0.5)), ['finish.check.lineWarn'], pass);
    assert.deepStrictEqual(keys(run(0.99)), ['finish.check.lineWarn'], pass);
    assert.deepStrictEqual(run(1), [], pass);
    assert.strictEqual(run(0.49)[0].level, 'stop');
    assert.strictEqual(run(0.99)[0].level, 'warn');
    assert.deepStrictEqual(run(0.49)[0].vars, { name: 'l', mm: 0.5, min: 0.5 });
  }
});

test('gap: the same finish too close warns; two finishes (or two foil colours) too close warn as mixGap; 2 mm is fine', () => {
  const at = (id, pass, x) => el(id, pass, { rectMm: { x, y: 30, w: 10, h: 10 } });
  const run = (a, b) => G.checkElements([a, b], ctx());
  for (const pass of KINDS) {
    const near = run(at('a', pass, 30), at('b', pass, 41.9));
    assert.deepStrictEqual(keys(near), ['finish.check.gap'], pass);
    assert.strictEqual(near[0].level, 'warn');
    assert.deepStrictEqual(near[0].ids, ['a', 'b']);
    assert.deepStrictEqual(near[0].vars, { a: 'a', b: 'b', mm: 1.9, min: 2 });
    assert.deepStrictEqual(run(at('a', pass, 30), at('b', pass, 42)), [], '2 mm exactly is fine');
  }
  // Different finishes, and two colours of one foil: mixGap, a warning (the printer may make it a stop).
  for (const [p, q] of [['spotuv', 'hotfoil-gold'], ['raisedgloss', 'raisedfoil-gold'], ['raisedfoil-gold', 'raisedfoil-silver'], ['hotfoil-gold', 'hotfoil-white']]) {
    const mix = run(at('a', p, 30), at('b', q, 41.9));
    assert.deepStrictEqual(keys(mix), ['finish.check.mixGap'], `${p} / ${q}`);
    assert.strictEqual(mix[0].level, 'warn');
    assert.deepStrictEqual(mix[0].vars, { a: 'a', b: 'b', mm: 1.9, min: 2 });
    assert.deepStrictEqual(mix[0].passes, [p, q]);
    assert.deepStrictEqual(run(at('a', p, 30), at('b', q, 42)), [], `${p} / ${q}: 2 mm is fine`);
  }
  // On top of each other is the overlap check's, not a gap's (a ring round a word of another finish is fine: no pixels touch).
  assert.deepStrictEqual(run(at('a', 'spotuv', 30), at('b', 'hotfoil-gold', 35)), []);
  // The pair keeps the larger of the two kinds' numbers.
  try {
    G.NUMBERS_BY_KIND.raisedfoil = { mixGapMm: 4 };
    assert.deepStrictEqual(keys(run(at('a', 'spotuv', 30), at('b', 'raisedfoil-gold', 43))), ['finish.check.mixGap']);
    assert.deepStrictEqual(run(at('a', 'spotuv', 30), at('b', 'raisedfoil-gold', 44)), []);
  } finally { delete G.NUMBERS_BY_KIND.raisedfoil; }
});

test('overlap: two finishes on the same pixels stop (the editor gives the pairs); the same finish twice is one area', () => {
  const a = el('a', 'spotuv');
  const b = el('b', 'hotfoil-gold');
  const c = el('c', 'spotuv');
  const out = G.checkElements([a, b, c], ctx({ overlaps: [['a', 'b'], ['a', 'c']] }));
  assert.deepStrictEqual(keys(out).filter((k) => k === 'finish.check.overlap'), ['finish.check.overlap'], 'a with c is the same finish: not a stop');
  const ov = one(out, 'finish.check.overlap')[0];
  assert.strictEqual(ov.level, 'stop');
  assert.deepStrictEqual(ov.ids, ['a', 'b']);
  assert.deepStrictEqual(ov.vars, { a: 'a', b: 'b' });
  assert.deepStrictEqual(ov.passes, ['spotuv', 'hotfoil-gold']);
  assert.deepStrictEqual(G.checkElements([a, b], ctx({ overlaps: [] })).filter((i) => i.key === 'finish.check.overlap'), []);
});

test('edge and fold: inside the band stops, exactly on its line is fine; each kind reads its own band', () => {
  const band = G.edgeMm(LETTER);
  for (const pass of KINDS) {
    const at = (x) => G.checkElements([el('e', pass, { rectMm: { x, y: 60, w: 20, h: 20 } })], ctx());
    assert.deepStrictEqual(keys(at(band - 0.1)), ['finish.check.edge'], pass);
    assert.strictEqual(at(band - 0.1)[0].level, 'stop');
    assert.deepStrictEqual(at(band), [], `${pass}: touching the band's line is outside it`);
    assert.deepStrictEqual(keys(G.checkElements([el('e', pass, { rectMm: { x: 60, y: 60, w: TRIM.w, h: 20 } })], ctx())), ['finish.check.edge'], 'outside the trim');
  }
  // A kind with a wider band of its own: zones(product, side, kind) and ctx.zonesByKind.
  try {
    G.NUMBERS_BY_KIND.hotfoil = { edgeMm: 9 };
    const hz = G.zones(LETTER, 'front', 'hotfoil');
    assert.strictEqual(hz[0].rects[0].h, 9);
    assert.strictEqual(G.zones(LETTER, 'front', 'spotuv')[0].rects[0].h, band, 'another kind keeps the product band');
    const run = (pass) => keys(G.checkElements([el('e', pass, { rectMm: { x: 8, y: 60, w: 20, h: 20 } })], ctx({ zonesByKind: { hotfoil: hz } })));
    assert.deepStrictEqual(run('hotfoil-gold'), ['finish.check.edge']);
    assert.deepStrictEqual(run('spotuv'), []);
  } finally { delete G.NUMBERS_BY_KIND.hotfoil; }
  // The folder's spine: the band is the spine and 6 mm each side; a part touching its line from outside is fine.
  const zs = G.zones(FOLDERS, 'front');
  const trim = { w: 17.3228 * 25.4, h: (17.3228 * 25.4 * 310) / 440 };
  const fold = zs.find((z) => z.kind === 'fold').rect;
  const run = (x) => G.checkElements([el('f', 'raisedgloss', { rectMm: { x, y: 60, w: 10, h: 10 } })], { trimMm: trim, zones: zs, coverage: {}, side: 'front' });
  assert.deepStrictEqual(keys(run(fold.x - 9.9)), ['finish.check.fold']);
  assert.deepStrictEqual(run(fold.x - 10), [], 'ends on the band\'s line');
  assert.deepStrictEqual(keys(run(fold.x + fold.w - 0.1)), ['finish.check.fold']);
  assert.deepStrictEqual(run(fold.x + fold.w), []);
  assert.strictEqual(run(fold.x)[0].vars.mm, 20);
});

test('big: a solid area over 25 x 25 mm in both directions warns, for each kind', () => {
  for (const pass of KINDS) {
    const big = (w, h) => G.checkElements([el('s', pass, { rectMm: { x: 30, y: 30, w, h }, solid: true })], ctx());
    assert.deepStrictEqual(keys(big(26, 26)), ['finish.check.big'], pass);
    assert.strictEqual(big(26, 26)[0].level, 'warn');
    assert.deepStrictEqual(big(26, 26)[0].vars, { w: 26, h: 26 });
    assert.strictEqual(big(26, 26)[0].pass, pass);
    assert.deepStrictEqual(big(25, 30), []);
    assert.deepStrictEqual(big(30, 25), []);
  }
});

test('soft: a gradient, a shadow or a see-through part under a finish stops, by what the finish is', () => {
  // Under a clear gloss a text style that is a gradient or a shadow stops; outline and sticker stay.
  for (const kind of ['spotuv', 'raisedgloss']) {
    for (const fx of G.SOFT_FX) assert.ok(G.softOf({ text: true, textFx: fx }, kind).length, `${kind} ${fx}`);
    for (const fx of G.LETTER_FX) assert.deepStrictEqual(G.softOf({ text: true, textFx: fx, shadow: true }, kind), [], `${kind} ${fx}`);
    assert.deepStrictEqual(G.softOf({ text: true, textFx: 'sunset' }, kind), ['gradient']);
    assert.deepStrictEqual(G.softOf({ text: true, textFx: 'neon' }, kind), ['shadow']);
  }
  // Under a foil the style is drawn plain (F3, Part 7), so only see-through stops a text.
  for (const kind of ['raisedfoil', 'hotfoil']) {
    for (const fx of G.SOFT_FX) assert.deepStrictEqual(G.softOf({ text: true, textFx: fx, shadow: true, gradient: true }, kind), [], `${kind} ${fx}`);
    assert.deepStrictEqual(G.softOf({ text: true, textFx: 'gold', opacity: 0.5 }, kind), ['clear']);
  }
  // A shape is checked as it is, under every finish; the whats come in a fixed order.
  for (const kind of ['spotuv', 'raisedgloss', 'raisedfoil', 'hotfoil']) {
    assert.deepStrictEqual(G.softOf({ gradient: true, shadow: true, opacity: 0.4 }, kind), ['gradient', 'shadow', 'clear']);
    assert.deepStrictEqual(G.softOf({ opacity: 1 }, kind), []);
    assert.deepStrictEqual(G.softOf({ opacity: 0.99 }, kind), ['clear']);
    assert.deepStrictEqual(G.softOf({}, kind), []);
  }
  const out = G.checkElements([el('s', 'raisedfoil-gold', { soft: ['gradient', 'clear'] })], ctx());
  assert.deepStrictEqual(keys(out), ['finish.check.soft']);
  assert.strictEqual(out[0].level, 'stop');
  assert.deepStrictEqual(out[0].vars, { name: 's', what: ['gradient', 'clear'] });
  assert.deepStrictEqual(G.checkElements([el('s', 'spotuv', { soft: [] })], ctx()), []);
  // FX_WHAT names exactly the soft styles.
  assert.deepStrictEqual(Object.keys(G.FX_WHAT).sort(), [...G.SOFT_FX].sort());
});

test('photo: a finish-only part over a photo stops; a printed part with a finish does not', () => {
  assert.deepStrictEqual(keys(G.checkElements([el('p', 'hotfoil-gold', { finishOnly: true, overPhoto: true })], ctx())), ['finish.check.photo']);
  assert.strictEqual(G.checkElements([el('p', 'hotfoil-gold', { finishOnly: true, overPhoto: true })], ctx())[0].level, 'stop');
  assert.deepStrictEqual(G.checkElements([el('p', 'hotfoil-gold', { finishOnly: true, overPhoto: false })], ctx()), []);
  assert.deepStrictEqual(G.checkElements([el('p', 'hotfoil-gold', { overPhoto: true })], ctx()), [], 'printed text with a foil over a photo is the foil replacing its ink');
  // #340, Management 6 Dec 2026 ("Gloss OK, foil stopped"): any foil over a photo stops; flat and raised gloss over a photo pass with nothing said.
  for (const pass of ['raisedfoil-silver', 'hotfoil-white']) assert.deepStrictEqual(keys(G.checkElements([el('p', pass, { finishOnly: true, overPhoto: true })], ctx())), ['finish.check.photo'], pass);
  for (const pass of ['spotuv', 'raisedgloss']) assert.deepStrictEqual(G.checkElements([el('p', pass, { finishOnly: true, overPhoto: true })], ctx()), [], pass + ' over a photo is allowed');
});

test('white: white foil on white or cream paper warns; other foils and other papers do not', () => {
  const run = (pass, light) => G.checkElements([el('w', pass, { kind: 'text', pt: 20 })], ctx({ paperLight: light, paperName: 'Cream' }));
  assert.deepStrictEqual(keys(run('hotfoil-white', true)), ['finish.check.white']);
  assert.strictEqual(run('hotfoil-white', true)[0].level, 'warn');
  assert.deepStrictEqual(run('hotfoil-white', true)[0].vars, { name: 'w', paper: 'Cream' });
  assert.deepStrictEqual(run('hotfoil-white', false), [], 'on kraft or the black card white shows');
  assert.deepStrictEqual(run('hotfoil-gold', true), []);
  assert.deepStrictEqual(run('spotuv', true), []);
  const luma = (hex) => G.lightPaper(hex);
  assert.ok(luma('#ffffff') && luma('#efe6d2'), 'white and cream are light');
  assert.ok(!luma('#c8a77a') && !luma('#1b1b1d') && !luma('nonsense'), 'kraft, the black card and a bad colour are not');
});

test('off: a pass no longer offered, or not on this paper, stops once per pass naming its parts; too many finishes stops', () => {
  const fin = { passes: ['spotuv', 'raisedgloss', 'hotfoil-gold'], notOn: { raisedgloss: ['gloss', 'kraft'], raisedfoil: ['gloss', 'kraft'] }, maxPasses: null };
  const list = [el('a', 'raisedfoil-silver'), el('b', 'raisedfoil-silver'), el('c', 'raisedgloss'), el('d', 'spotuv')];
  const out = one(G.checkElements(list, ctx({ fin, paper: 'matte' })), 'finish.check.off');
  assert.strictEqual(out.length, 1, 'raised foil silver is not on offer: one stop for its two parts');
  assert.deepStrictEqual(out[0].ids, ['a', 'b']);
  assert.deepStrictEqual(out[0].vars, { parts: ['a', 'b'], why: 'gone' });
  assert.strictEqual(out[0].pass, 'raisedfoil-silver');
  assert.strictEqual(out[0].level, 'stop');
  const onKraft = one(G.checkElements([el('c', 'raisedgloss')], ctx({ fin, paper: 'kraft' })), 'finish.check.off');
  assert.deepStrictEqual(onKraft.map((i) => i.vars.why), ['paper']);
  assert.deepStrictEqual(G.checkElements([el('c', 'raisedgloss')], ctx({ fin, paper: 'matte' })), []);
  assert.strictEqual(G.offReason(fin, 'hotfoil-gold', 'kraft'), null, 'hot foil goes on every paper');
  assert.strictEqual(G.offReason(null, 'x', 'kraft'), null);
  // More finishes than the limit (an old draft; the picker greys the extras).
  const many = [el('a', 'spotuv'), el('b', 'raisedgloss'), el('c', 'hotfoil-gold')];
  assert.deepStrictEqual(one(G.checkElements(many, ctx({ fin: { ...fin, maxPasses: 2 }, paper: 'matte' })), 'finish.check.tooMany').map((i) => [i.level, i.vars]), [['stop', { n: 2 }]]);
  assert.deepStrictEqual(one(G.checkElements(many, ctx({ fin: { ...fin, maxPasses: 3 }, paper: 'matte' })), 'finish.check.tooMany'), []);
  assert.deepStrictEqual(one(G.checkElements(many, ctx({ fin, paper: 'matte' })), 'finish.check.tooMany'), [], 'no limit until the printer gives one');
});

test('waiting: a finish-only part with no finish stops, and nothing else is said of it', () => {
  const w = { id: 'w', name: 'Box', kind: 'shape', pass: null, finishOnly: true, waiting: true, rectMm: { x: 1, y: 1, w: 5, h: 5 }, solid: true };
  const out = G.checkElements([w], ctx());
  assert.deepStrictEqual(keys(out), ['finish.check.waiting'], 'in the edge band too, but a part with no finish has no edge rule yet');
  assert.strictEqual(out[0].level, 'stop');
  assert.deepStrictEqual(out[0].ids, ['w']);
  assert.deepStrictEqual(out[0].vars, { name: 'Box' });
});

test('coverage: each kind has its own warn and stop numbers; a kind over its stop number stops', () => {
  const cov = (kind, raw) => G.checkElements([], ctx({ coverage: { [kind]: { raw, panel: 'back' } } }));
  for (const kind of ['spotuv', 'raisedgloss', 'raisedfoil', 'hotfoil']) {
    assert.deepStrictEqual(cov(kind, 30), [], kind);
    assert.deepStrictEqual(keys(cov(kind, 30.1)), ['finish.meter.warn']);
    assert.deepStrictEqual(keys(cov(kind, 50)), ['finish.meter.warn']);
    assert.deepStrictEqual(keys(cov(kind, 50.1)), ['finish.meter.stop']);
    assert.strictEqual(cov(kind, 50.1)[0].level, 'stop');
    assert.strictEqual(cov(kind, 50.1)[0].kind, kind);
    assert.strictEqual(cov(kind, 50.1)[0].panel, 'back');
    assert.deepStrictEqual(cov(kind, 50.1)[0].vars, { pct: 50 });
  }
  try {
    G.COVERAGE_BY_KIND.hotfoil = { warn: 10, stop: 20 };
    assert.deepStrictEqual(keys(cov('hotfoil', 10.1)), ['finish.meter.warn']);
    assert.deepStrictEqual(keys(cov('hotfoil', 20.1)), ['finish.meter.stop']);
    assert.deepStrictEqual(cov('spotuv', 20.1), [], 'another kind keeps 30 and 50');
  } finally { delete G.COVERAGE_BY_KIND.hotfoil; }
  // Two kinds over their numbers: one issue each.
  assert.deepStrictEqual(keys(G.checkElements([], ctx({ coverage: { spotuv: { raw: 60 }, hotfoil: { raw: 35 } } }))), ['finish.meter.stop', 'finish.meter.warn']);
});

test('first three of a kind, then "and n more", for the new keys too', () => {
  const list = [1, 2, 3, 4, 5].map((n) => el(`t${n}`, 'hotfoil-gold', { kind: 'text', pt: 8, rectMm: { x: 30, y: 30 + n * 12, w: 20, h: 6 } }));
  const out = G.group(G.checkElements(list, ctx()));
  assert.deepStrictEqual(keys(out), ['finish.check.textStop', 'finish.check.textStop', 'finish.check.textStop', 'gloss.check.more']);
  assert.deepStrictEqual(out[3].vars, { n: 2 });
  assert.strictEqual(out[3].level, 'stop');
  assert.deepStrictEqual(out[3].ids, ['t4', 't5']);
});
