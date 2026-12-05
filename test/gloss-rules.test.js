'use strict';

// #306, 3D raised gloss («لمعة بارزة 3D»): guards the shared rules in public/js/gloss-rules.js, which the editor and the
// server both run (zones, text sizes, gaps, coverage, grouping). If a number changes in SETTINGS, the printer's test
// said so: change the tests with it, never weaken them.
const test = require('node:test');
const assert = require('node:assert');
const G = require('../public/js/gloss-rules');
const { getProduct } = require('../src/products');

// Since the owner's rule of 5 Dec 2026 (#339) business and folded cards are test-only gloss products (gloss-rules.js
// TEST_PRODUCTS): no customer gets gloss on them, but the rules are still tested on them until letterheads and folders get
// finishes (#340). So this file turns them on, as every test app does (`raisedGloss: true`). That they stay off for customers
// is checked in test/gloss-finishes-339.test.js.
G.useTestProducts(true);

const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.01, `${msg || ''} ${a} vs ${b}`);

test('SETTINGS holds the placeholder values of the build file', () => {
  assert.deepStrictEqual(G.SETTINGS, {
    textStopPt: 10, textWarnPt: 12, textStopPtArabic: 10, lineStopMm: 0.5, lineWarnMm: 1, gapWarnMm: 2, edgeMm: 3, foldBandMm: 6,
    coverageWarnPct: 30, coverageStopPct: 50, bigSolidMm: [25, 25], sameKindListed: 3, markHideUnderPx: 28, maskPpi: 600, maskFormat: 'k100',
  });
});

test('config and sidesFor: business cards and folded cards (test-only since #339), nothing for other products', () => {
  assert.strictEqual(G.config('tshirt'), null);
  assert.strictEqual(G.config('constructor'), null);
  assert.strictEqual(G.config('bizcards').coverage, 'side');
  assert.deepStrictEqual(G.sidesFor('bizcards', 'none'), []);
  assert.deepStrictEqual(G.sidesFor('bizcards', 'front'), ['front']);
  assert.deepStrictEqual(G.sidesFor('bizcards', 'both'), ['front', 'back']);
  assert.deepStrictEqual(G.sidesFor('bizcards', 'cover'), []);
  assert.deepStrictEqual(G.sidesFor('foldedcards', 'cover'), ['front']);
  assert.deepStrictEqual(G.sidesFor('foldedcards', 'both'), []);
  assert.deepStrictEqual(G.sidesFor('tshirt', 'front'), []);
  assert.strictEqual(G.config('foldedcards').noSide.back, 'fold');
  assert.strictEqual(G.config('foldedcards').lamination, null);
  assert.deepStrictEqual(G.config('bizcards').lamination, { option: 'lamination', set: 'matte', allowed: ['matte'] });
});

test('edgeMm is the larger of 3 mm and the safe line', () => {
  near(G.edgeMm({ safeIn: 0.12 }), 3.05);
  near(G.edgeMm({ safeIn: 0.15 }), 3.81);
  assert.strictEqual(G.edgeMm({ safeIn: 0.05 }), 3);
  assert.strictEqual(G.edgeMm({}), 3);
  // The real products keep the safe line on their sides.
  near(G.edgeMm(getProduct('bizcards')), 3.05);
  near(G.edgeMm(getProduct('foldedcards')), 3.81);
});

test('foldEdge follows the fold option; missing means the first choice (right)', () => {
  assert.strictEqual(G.foldEdge('foldedcards', { fold: 'right' }), 'right');
  assert.strictEqual(G.foldEdge('foldedcards', { fold: 'left' }), 'left');
  assert.strictEqual(G.foldEdge('foldedcards', { fold: { id: 'left' } }), 'left');
  assert.strictEqual(G.foldEdge('foldedcards', {}), 'right');
  assert.strictEqual(G.foldEdge('foldedcards'), 'right');
  assert.strictEqual(G.foldEdge('bizcards', { fold: 'left' }), null);
  assert.strictEqual(G.foldEdge('tshirt', {}), null);
});

test('zones: business cards get the four-sided edge band, none for a side without gloss', () => {
  const p = getProduct('bizcards');
  const z = G.zones(p, 'front', {});
  assert.strictEqual(z.length, 1);
  assert.strictEqual(z[0].kind, 'edge');
  assert.strictEqual(z[0].rects.length, 4);
  const w = 3.54 * 25.4;
  const h = (w * 220) / 360;
  const e = G.edgeMm(p);
  const [top, bottom, left, right] = z[0].rects;
  near(top.w, w); near(top.h, e); near(bottom.y, h - e); near(left.w, e); near(left.h, h); near(right.x, w - e);
  assert.deepStrictEqual(G.zones(p, 'inside', {}), []);
  assert.deepStrictEqual(G.zones(getProduct('tshirt'), 'front', {}), []);
});

test('zones: the fold band replaces the edge band on the fold edge, right and left', () => {
  const p = getProduct('foldedcards');
  const w = 4.1339 * 25.4;
  const h = (w * 310) / 220;
  const e = G.edgeMm(p);
  const right = G.zones(p, 'front', { fold: 'right' });
  assert.strictEqual(right[0].rects.length, 3);
  assert.ok(!right[0].rects.some((r) => r.x > w - e - 0.01 && r.w < 0.5 * w && r.h > 0.9 * h), 'no right edge rect');
  assert.strictEqual(right[1].kind, 'fold');
  assert.strictEqual(right[1].edge, 'right');
  near(right[1].rect.x, w - 6); near(right[1].rect.w, 6); near(right[1].rect.h, h);
  const left = G.zones(p, 'front', { fold: 'left' });
  assert.strictEqual(left[0].rects.length, 3);
  assert.ok(!left[0].rects.some((r) => r.x === 0 && r.w < 0.5 * w && r.h > 0.9 * h), 'no left edge rect');
  assert.strictEqual(left[1].edge, 'left');
  near(left[1].rect.x, 0); near(left[1].rect.w, 6);
  // The other three edges stay in both cases.
  for (const zs of [right, left]) assert.ok(zs[0].rects.some((r) => r.y === 0 && r.w > 0.9 * w) && zs[0].rects.some((r) => r.y > 0 && r.w > 0.9 * w));
  assert.deepStrictEqual(G.zones(p, 'back', { fold: 'right' }), [], 'the Inside never takes gloss');
});

test('textPt is the font size, not the letter height', () => {
  near(G.textPt(24, 1, 72), 24);
  near(G.textPt(20, 0.5, 100), 7.2);
  near(G.textPt(20, -0.5, 100), 7.2);
});

test('coverageLevel boundaries', () => {
  assert.strictEqual(G.coverageLevel(0), 'none');
  assert.strictEqual(G.coverageLevel(0.1), 'ok');
  assert.strictEqual(G.coverageLevel(30), 'ok');
  assert.strictEqual(G.coverageLevel(30.1), 'warn');
  assert.strictEqual(G.coverageLevel(50), 'warn');
  assert.strictEqual(G.coverageLevel(50.1), 'stop');
});

const ZS = G.zones(getProduct('bizcards'), 'front', {});
const TRIM = { w: 3.54 * 25.4, h: (3.54 * 25.4 * 220) / 360 };
const ctx = (extra) => ({ trimMm: TRIM, zones: ZS, coveragePct: 10, side: 'front', ...extra });
const text = (id, pt, extra) => ({ id, name: id, kind: 'text', arabic: false, pt, rectMm: { x: 20, y: 20, w: 20, h: 6 }, solid: false, ...extra });
const keys = (list) => list.map((i) => i.key);

test('text sizes: 9.9 stops, 10 and 11.9 warn, 12 is fine', () => {
  assert.deepStrictEqual(keys(G.checkElements([text('a', 9.9)], ctx())), ['gloss.check.textStop']);
  const stop = G.checkElements([text('a', 9.9)], ctx())[0];
  assert.strictEqual(stop.level, 'stop');
  assert.deepStrictEqual(stop.ids, ['a']);
  assert.deepStrictEqual(stop.vars, { name: 'a', pt: 9.9, min: 10 });
  assert.deepStrictEqual(keys(G.checkElements([text('a', 10)], ctx())), ['gloss.check.textWarn']);
  assert.strictEqual(G.checkElements([text('a', 10)], ctx())[0].level, 'warn');
  assert.deepStrictEqual(keys(G.checkElements([text('a', 11.9)], ctx())), ['gloss.check.textWarn']);
  assert.deepStrictEqual(G.checkElements([text('a', 12)], ctx()), []);
});

test('Arabic text uses its own floor, a setting', () => {
  const ar = (pt) => text('ع', pt, { arabic: true });
  assert.deepStrictEqual(keys(G.checkElements([ar(9.9)], ctx())), ['gloss.check.textStop']);
  assert.deepStrictEqual(keys(G.checkElements([ar(11)], ctx())), ['gloss.check.textWarn']);
  const before = G.SETTINGS.textStopPtArabic;
  try {
    G.SETTINGS.textStopPtArabic = 12;
    assert.deepStrictEqual(keys(G.checkElements([ar(11)], ctx())), ['gloss.check.textStop']);
    assert.strictEqual(G.checkElements([ar(11)], ctx())[0].vars.min, 12);
    assert.deepStrictEqual(keys(G.checkElements([text('a', 11)], ctx())), ['gloss.check.textWarn'], 'Latin text keeps its floor');
  } finally {
    G.SETTINGS.textStopPtArabic = before;
  }
});

test('edge: inside the band or outside the trim stops; a clear element is fine', () => {
  const at = (x, y, w, h) => ({ id: 'e', name: 'E', kind: 'shape', arabic: false, rectMm: { x, y, w, h }, solid: false });
  assert.deepStrictEqual(G.checkElements([at(20, 20, 20, 10)], ctx()), []);
  const edge = G.checkElements([at(1, 20, 20, 10)], ctx());
  assert.deepStrictEqual(keys(edge), ['gloss.check.edge']);
  assert.strictEqual(edge[0].level, 'stop');
  assert.strictEqual(edge[0].vars.name, 'E');
  near(edge[0].vars.mm, 3);
  assert.strictEqual(edge[0].vars.mm, Math.round(G.edgeMm(getProduct('bizcards')) * 10) / 10);
  assert.deepStrictEqual(keys(G.checkElements([at(20, 20, 200, 10)], ctx())), ['gloss.check.edge'], 'outside the trim');
  assert.deepStrictEqual(keys(G.checkElements([at(-5, 20, 10, 10)], ctx())), ['gloss.check.edge']);
  // A side that takes no gloss has no zones: nothing to compare with.
  assert.deepStrictEqual(G.checkElements([at(1, 1, 5, 5)], ctx({ zones: [] })), []);
});

test('fold: gloss in the fold band stops, on either side', () => {
  const p = getProduct('foldedcards');
  const trim = { w: 4.1339 * 25.4, h: (4.1339 * 25.4 * 310) / 220 };
  const el = (x) => ({ id: 'f', name: 'F', kind: 'shape', arabic: false, rectMm: { x, y: 40, w: 10, h: 10 }, solid: false });
  const run = (fold, x) => G.checkElements([el(x)], { trimMm: trim, zones: G.zones(p, 'front', { fold }), coveragePct: 5, side: 'front' });
  assert.deepStrictEqual(keys(run('right', trim.w - 12)), ['gloss.check.fold']);
  assert.strictEqual(run('right', trim.w - 12)[0].vars.mm, 6);
  assert.deepStrictEqual(run('right', 30), []);
  assert.deepStrictEqual(keys(run('left', 2)), ['gloss.check.fold']);
  assert.deepStrictEqual(run('left', trim.w - 30), []);
  // Deep in the old edge band of the other side: now the fold edge's own band applies, not the plain edge band.
  assert.deepStrictEqual(keys(run('left', trim.w - 15)), []);
});

test('gap: touching and close warn once per pair, overlapping does not', () => {
  const box = (id, x, y, w, h) => ({ id, name: id, kind: 'shape', arabic: false, rectMm: { x, y, w, h }, solid: false });
  const gap = (a, b) => G.checkElements([a, b], ctx()).filter((i) => i.key === 'gloss.check.gap');
  const one = gap(box('a', 20, 20, 10, 10), box('b', 31, 20, 10, 10));
  assert.strictEqual(one.length, 1);
  assert.strictEqual(one[0].level, 'warn');
  assert.deepStrictEqual(one[0].ids, ['a', 'b']);
  assert.deepStrictEqual(one[0].vars, { a: 'a', b: 'b', mm: 1, min: 2 });
  assert.strictEqual(gap(box('a', 20, 20, 10, 10), box('b', 30, 20, 10, 10))[0].vars.mm, 0, 'touching (QA 62) warns');
  assert.strictEqual(gap(box('a', 20, 20, 10, 10), box('b', 32, 20, 10, 10)).length, 0, 'exactly 2 mm is fine');
  assert.strictEqual(gap(box('a', 20, 20, 10, 10), box('b', 25, 25, 10, 10)).length, 0, 'overlapping is one area');
  assert.strictEqual(gap(box('a', 20, 20, 10, 10), box('b', 31, 31, 10, 10))[0].vars.mm, 1.4, 'diagonal distance, one decimal');
  assert.strictEqual(G.checkElements([box('a', 20, 20, 10, 10), box('b', 31, 20, 10, 10), box('c', 20, 31, 10, 10)], ctx()).filter((i) => i.key === 'gloss.check.gap').length, 3, 'a-b, a-c and the diagonal b-c');
});

test('big solid area: over 25 x 25 mm in both directions warns', () => {
  const solid = (w, h) => ({ id: 's', name: 'S', kind: 'shape', arabic: false, rectMm: { x: 10, y: 10, w, h }, solid: true });
  const big = G.checkElements([solid(26, 26.04)], ctx());
  assert.deepStrictEqual(keys(big), ['gloss.check.big']);
  assert.deepStrictEqual(big[0].vars, { w: 26, h: 26 });
  assert.deepStrictEqual(G.checkElements([solid(25, 30)], ctx()), []);
  assert.deepStrictEqual(G.checkElements([solid(30, 25)], ctx()), []);
  assert.deepStrictEqual(G.checkElements([{ ...solid(30, 30), solid: false }], ctx()), [], 'text and lines are not solid areas');
});

test('coverage issues: warn above 30, stop above 50', () => {
  const cov = (pct) => G.checkElements([], ctx({ coveragePct: pct }));
  assert.deepStrictEqual(cov(0), []);
  assert.deepStrictEqual(cov(30), []);
  assert.deepStrictEqual(keys(cov(30.1)), ['gloss.meter.warn']);
  assert.strictEqual(cov(30.1)[0].level, 'warn');
  assert.deepStrictEqual(keys(cov(50)), ['gloss.meter.warn']);
  assert.deepStrictEqual(keys(cov(50.1)), ['gloss.meter.stop']);
  assert.strictEqual(cov(50.1)[0].level, 'stop');
  assert.deepStrictEqual(cov(50.1)[0].vars, { pct: 50 });
});

test('group keeps three of a kind and counts the rest', () => {
  const issue = (key, n, level = 'warn') => ({ key, level, ids: [`${key}${n}`], vars: { n } });
  const five = [1, 2, 3, 4, 5].map((n) => issue('gloss.check.gap', n, n === 5 ? 'stop' : 'warn'));
  const out = G.group([...five, issue('gloss.check.big', 1)]);
  assert.deepStrictEqual(keys(out), ['gloss.check.gap', 'gloss.check.gap', 'gloss.check.gap', 'gloss.check.more', 'gloss.check.big']);
  const more = out[3];
  assert.deepStrictEqual(more.vars, { n: 2 });
  assert.strictEqual(more.level, 'stop');
  assert.deepStrictEqual(more.ids, ['gloss.check.gap4', 'gloss.check.gap5']);
  assert.deepStrictEqual(G.group(five.slice(0, 3)).length, 3, 'three are listed in full');
  assert.deepStrictEqual(G.group([]), []);
});
