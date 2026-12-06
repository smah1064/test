'use strict';

// #340 (the engine was built for #306's 3D raised gloss): guards the shared rules in public/js/gloss-rules.js, which the
// editor and the server both run (zones, the pass-id readers, the price mirror, text sizes, gaps, coverage, grouping). Only
// letterheads and folders take finishes (Management, 5-6 Dec 2026). If a number changes in SETTINGS, the printer's test said so:
// change the tests with it, never weaken them.
const test = require('node:test');
const assert = require('node:assert');
const G = require('../public/js/gloss-rules');
const F = require('../src/finishes');
const { getProduct } = require('../src/products');

const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.01, `${msg || ''} ${a} vs ${b}`);

test('SETTINGS holds the placeholder values of the build file', () => {
  assert.deepStrictEqual(G.SETTINGS, {
    textStopPt: 10, textWarnPt: 12, textStopPtArabic: 10, lineStopMm: 0.5, lineWarnMm: 1, gapWarnMm: 2, mixGapMm: 2, lightPaperLuma: 0.6, edgeMm: 3, lookFlatUnderPx: 12, foldBandMm: 6,
    coverageWarnPct: 30, coverageStopPct: 50, bigSolidMm: [25, 25], sameKindListed: 3, markHideUnderPx: 28, maskPpi: 600, maskFormat: 'k100',
  });
});

test('config: letterheads and folders only; business cards, folded cards and others have none (#340)', () => {
  assert.deepStrictEqual(Object.keys(G.PRODUCTS).sort(), ['folders', 'letterhead']);
  assert.deepStrictEqual(G.config('letterhead'), { sides: ['front'], spine: null, coverage: 'side' });
  assert.strictEqual(G.config('folders').coverage, 'panel');
  assert.deepStrictEqual(G.config('folders').spine, { x0: 216 / 440, x1: 224 / 440, bandMm: 6 });
  for (const id of ['bizcards', 'foldedcards', 'tshirt', 'constructor']) assert.strictEqual(G.config(id), null, id);
  for (const gone of ['TEST_PRODUCTS', 'useTestProducts', 'isTestProduct', 'sidesFor', 'foldEdge']) assert.strictEqual(G[gone], undefined, `${gone} is gone`);
});

test('edgeMm is the larger of 3 mm and the safe line', () => {
  near(G.edgeMm({ safeIn: 0.12 }), 3.05);
  near(G.edgeMm({ safeIn: 0.15 }), 3.81);
  assert.strictEqual(G.edgeMm({ safeIn: 0.05 }), 3);
  assert.strictEqual(G.edgeMm({}), 3);
  // The real products keep the safe line on their sides: 0.25 in on both.
  near(G.edgeMm(getProduct('letterhead')), 6.35);
  near(G.edgeMm(getProduct('folders')), 6.35);
});

test('zones: a letterhead gets the four-sided edge band and no spine; a side or product without data gets none', () => {
  const p = getProduct('letterhead');
  const z = G.zones(p, 'front');
  assert.strictEqual(z.length, 1);
  assert.strictEqual(z[0].kind, 'edge');
  assert.strictEqual(z[0].rects.length, 4);
  const w = 8.27 * 25.4;
  const h = (w * 339) / 240;
  const e = G.edgeMm(p);
  const [top, bottom, left, right] = z[0].rects;
  near(top.w, w); near(top.h, e); near(bottom.y, h - e); near(left.w, e); near(left.h, h); near(right.x, w - e);
  assert.deepStrictEqual(G.zones(p, 'back'), []);
  for (const id of ['tshirt', 'bizcards', 'foldedcards']) assert.deepStrictEqual(G.zones(getProduct(id), 'front'), [], id);
  assert.deepStrictEqual(G.zones(null, 'front'), []);
});

test('zones: a folder has the edge band (6.35 mm) on all four sides and the spine band 216-6 .. 224+6 mm, full height', () => {
  const p = getProduct('folders');
  const z = G.zones(p, 'front');
  assert.strictEqual(z.length, 2);
  assert.strictEqual(z[0].kind, 'edge');
  assert.strictEqual(z[0].rects.length, 4, 'no fold replaces an edge any more');
  near(z[0].rects[2].w, 6.35); near(z[0].rects[3].w, 6.35); near(z[0].rects[0].h, 6.35);
  const h = (17.3228 * 25.4 * 310) / 440;
  assert.strictEqual(z[1].kind, 'fold');
  assert.strictEqual(z[1].edge, 'spine');
  near(z[1].rect.x, 216 - 6); near(z[1].rect.x + z[1].rect.w, 224 + 6); near(z[1].rect.y, 0); near(z[1].rect.h, h);
});

test('passKind and passColour read the id like finishes.parsePass, for all 13 passes; junk gives null', () => {
  assert.strictEqual(F.PASSES.length, 13);
  for (const id of F.PASSES) {
    const p = F.parsePass(id);
    assert.strictEqual(G.passKind(id), p.kind, id);
    assert.strictEqual(G.passColour(id), p.colour, id);
  }
  assert.strictEqual(G.passKind('raisedfoil-gold'), 'raisedfoil');
  assert.strictEqual(G.passColour('raisedfoil-gold'), 'gold');
  assert.strictEqual(G.passKind('spotuv'), 'spotuv');
  assert.strictEqual(G.passColour('spotuv'), null);
  for (const junk of [null, undefined, '', 5, {}, [], 'a-b-c', 'HOT FOIL', 'hotfoil-', '-gold', 'fin-spotuv-front']) {
    assert.strictEqual(G.passKind(junk), null, String(junk));
    assert.strictEqual(G.passColour(junk), null, String(junk));
  }
});

test('passPrice (the editor mirror) equals finishes.passPrice for both products, 13 passes and many copies', () => {
  for (const id of ['letterhead', 'folders']) {
    const product = getProduct(id);
    const info = F.productInfo(id, product.sizes);
    for (const pass of F.PASSES) {
      for (const copies of [0, 999, 1000, 1234, 1500, 2000, 2500, 5000, 7000]) {
        assert.strictEqual(G.passPrice(info.prices, product.sizes, pass, copies, info.min), F.passPrice(id, pass, copies), `${id} ${pass} ${copies}`);
      }
    }
  }
  const lh = getProduct('letterhead');
  const info = F.productInfo('letterhead', lh.sizes);
  assert.strictEqual(G.passPrice(info.prices, lh.sizes, 'spotuv', 1500, info.min), 900, 'above a pack: that pack\'s rate per copy');
  assert.strictEqual(G.passPrice(info.prices, lh.sizes, 'spotuv', 999, info.min), null);
  assert.strictEqual(G.passPrice({}, lh.sizes, 'spotuv', 5000, 1000), null, 'no price for the pass');
  // The biggest case (the build file): a letterhead of 5,000 with five passes.
  const five = ['spotuv', 'raisedgloss', 'raisedfoil-gold', 'raisedfoil-silver', 'hotfoil-gold'];
  const prices = five.map((p) => G.passPrice(info.prices, lh.sizes, p, 5000, info.min));
  assert.deepStrictEqual(prices, [2200, 3400, 4200, 4200, 3000]);
  assert.strictEqual(prices.reduce((a, b) => a + b, 0), 17000);
});

test('lamIncluded: the matte lamination is inside the price of flat gloss, raised gloss and raised foil on folders only', () => {
  const folders = F.productInfo('folders', getProduct('folders').sizes);
  const letterhead = F.productInfo('letterhead', getProduct('letterhead').sizes);
  assert.strictEqual(G.lamIncluded(folders, ['spotuv']), true);
  assert.strictEqual(G.lamIncluded(folders, ['raisedfoil-gold']), true);
  assert.strictEqual(G.lamIncluded(folders, ['hotfoil-gold']), false);
  assert.strictEqual(G.lamIncluded(folders, ['hotfoil-gold', 'raisedgloss']), true);
  assert.strictEqual(G.lamIncluded(folders, []), false);
  assert.strictEqual(G.lamIncluded(letterhead, ['spotuv', 'raisedgloss']), false);
  assert.strictEqual(G.lamIncluded(null, ['spotuv']), false);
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

const ZS = G.zones(getProduct('letterhead'), 'front');
const TRIM = { w: 8.27 * 25.4, h: (8.27 * 25.4 * 339) / 240 };
const ctx = (extra) => ({ trimMm: TRIM, zones: ZS, coveragePct: 10, side: 'front', ...extra });
const text = (id, pt, extra) => ({ id, name: id, kind: 'text', pass: 'spotuv', arabic: false, pt, rectMm: { x: 20, y: 20, w: 20, h: 6 }, solid: false, ...extra });
const keys = (list) => list.map((i) => i.key);

test('text sizes: 9.9 stops, 10 and 11.9 warn, 12 is fine', () => {
  assert.deepStrictEqual(keys(G.checkElements([text('a', 9.9)], ctx())), ['finish.check.textStop']);
  const stop = G.checkElements([text('a', 9.9)], ctx())[0];
  assert.strictEqual(stop.level, 'stop');
  assert.deepStrictEqual(stop.ids, ['a']);
  assert.deepStrictEqual(stop.vars, { name: 'a', pt: 9.9, min: 10 });
  assert.deepStrictEqual(keys(G.checkElements([text('a', 10)], ctx())), ['finish.check.textWarn']);
  assert.strictEqual(G.checkElements([text('a', 10)], ctx())[0].level, 'warn');
  assert.deepStrictEqual(keys(G.checkElements([text('a', 11.9)], ctx())), ['finish.check.textWarn']);
  assert.deepStrictEqual(G.checkElements([text('a', 12)], ctx()), []);
});

test('Arabic text uses its own floor, a setting', () => {
  const ar = (pt) => text('ع', pt, { arabic: true });
  assert.deepStrictEqual(keys(G.checkElements([ar(9.9)], ctx())), ['finish.check.textStop']);
  assert.deepStrictEqual(keys(G.checkElements([ar(11)], ctx())), ['finish.check.textWarn']);
  const before = G.SETTINGS.textStopPtArabic;
  try {
    G.SETTINGS.textStopPtArabic = 12;
    assert.deepStrictEqual(keys(G.checkElements([ar(11)], ctx())), ['finish.check.textStop']);
    assert.strictEqual(G.checkElements([ar(11)], ctx())[0].vars.min, 12);
    assert.deepStrictEqual(keys(G.checkElements([text('a', 11)], ctx())), ['finish.check.textWarn'], 'Latin text keeps its floor');
  } finally {
    G.SETTINGS.textStopPtArabic = before;
  }
});

test('edge: inside the band or outside the trim stops; a clear element is fine', () => {
  const at = (x, y, w, h) => ({ id: 'e', name: 'E', kind: 'shape', pass: 'spotuv', arabic: false, rectMm: { x, y, w, h }, solid: false });
  assert.deepStrictEqual(G.checkElements([at(20, 20, 20, 10)], ctx()), []);
  const edge = G.checkElements([at(1, 20, 20, 10)], ctx());
  assert.deepStrictEqual(keys(edge), ['finish.check.edge']);
  assert.strictEqual(edge[0].level, 'stop');
  assert.strictEqual(edge[0].vars.name, 'E');
  near(edge[0].vars.mm, 6.4);
  assert.strictEqual(edge[0].vars.mm, Math.round(G.edgeMm(getProduct('letterhead')) * 10) / 10);
  assert.deepStrictEqual(keys(G.checkElements([at(20, 20, 200, 10)], ctx())), ['finish.check.edge'], 'outside the trim');
  assert.deepStrictEqual(keys(G.checkElements([at(-5, 20, 10, 10)], ctx())), ['finish.check.edge']);
  // A side that takes no gloss has no zones: nothing to compare with.
  assert.deepStrictEqual(G.checkElements([at(1, 1, 5, 5)], ctx({ zones: [] })), []);
});

test('spine: a finish in the folder\'s spine band stops; the rest of the panel is fine', () => {
  const p = getProduct('folders');
  const trim = { w: 17.3228 * 25.4, h: (17.3228 * 25.4 * 310) / 440 };
  const zones = G.zones(p, 'front');
  const el = (x) => ({ id: 'f', name: 'F', kind: 'shape', pass: 'spotuv', arabic: false, rectMm: { x, y: 40, w: 10, h: 10 }, solid: false });
  const run = (x) => G.checkElements([el(x)], { trimMm: trim, zones, coveragePct: 5, side: 'front' });
  assert.deepStrictEqual(keys(run(205)), ['finish.check.fold'], 'ends 5 mm inside the band that starts at 210');
  assert.strictEqual(run(205)[0].vars.mm, 20, 'the band is 20 mm wide: 210 to 230');
  assert.deepStrictEqual(keys(run(225)), ['finish.check.fold']);
  assert.deepStrictEqual(run(150), []);
  assert.deepStrictEqual(run(240), []);
});

test('gap: touching and close warn once per pair, overlapping does not', () => {
  const box = (id, x, y, w, h) => ({ id, name: id, kind: 'shape', pass: 'spotuv', arabic: false, rectMm: { x, y, w, h }, solid: false });
  const gap = (a, b) => G.checkElements([a, b], ctx()).filter((i) => i.key === 'finish.check.gap');
  const one = gap(box('a', 20, 20, 10, 10), box('b', 31, 20, 10, 10));
  assert.strictEqual(one.length, 1);
  assert.strictEqual(one[0].level, 'warn');
  assert.deepStrictEqual(one[0].ids, ['a', 'b']);
  assert.deepStrictEqual(one[0].vars, { a: 'a', b: 'b', mm: 1, min: 2 });
  assert.strictEqual(gap(box('a', 20, 20, 10, 10), box('b', 30, 20, 10, 10))[0].vars.mm, 0, 'touching (QA 62) warns');
  assert.strictEqual(gap(box('a', 20, 20, 10, 10), box('b', 32, 20, 10, 10)).length, 0, 'exactly 2 mm is fine');
  assert.strictEqual(gap(box('a', 20, 20, 10, 10), box('b', 25, 25, 10, 10)).length, 0, 'overlapping is one area');
  assert.strictEqual(gap(box('a', 20, 20, 10, 10), box('b', 31, 31, 10, 10))[0].vars.mm, 1.4, 'diagonal distance, one decimal');
  assert.strictEqual(G.checkElements([box('a', 20, 20, 10, 10), box('b', 31, 20, 10, 10), box('c', 20, 31, 10, 10)], ctx()).filter((i) => i.key === 'finish.check.gap').length, 3, 'a-b, a-c and the diagonal b-c');
});

test('big solid area: over 25 x 25 mm in both directions warns', () => {
  const solid = (w, h) => ({ id: 's', name: 'S', kind: 'shape', pass: 'spotuv', arabic: false, rectMm: { x: 10, y: 10, w, h }, solid: true });
  const big = G.checkElements([solid(26, 26.04)], ctx());
  assert.deepStrictEqual(keys(big), ['finish.check.big']);
  assert.deepStrictEqual(big[0].vars, { w: 26, h: 26 });
  assert.deepStrictEqual(G.checkElements([solid(25, 30)], ctx()), []);
  assert.deepStrictEqual(G.checkElements([solid(30, 25)], ctx()), []);
  assert.deepStrictEqual(G.checkElements([{ ...solid(30, 30), solid: false }], ctx()), [], 'text and lines are not solid areas');
});

test('coverage issues: warn above 30, stop above 50', () => {
  const cov = (pct) => G.checkElements([], ctx({ coveragePct: pct }));
  assert.deepStrictEqual(cov(0), []);
  assert.deepStrictEqual(cov(30), []);
  assert.deepStrictEqual(keys(cov(30.1)), ['finish.meter.warn']);
  assert.strictEqual(cov(30.1)[0].level, 'warn');
  assert.deepStrictEqual(keys(cov(50)), ['finish.meter.warn']);
  assert.deepStrictEqual(keys(cov(50.1)), ['finish.meter.stop']);
  assert.strictEqual(cov(50.1)[0].level, 'stop');
  assert.deepStrictEqual(cov(50.1)[0].vars, { pct: 50 });
});

test('group keeps three of a kind and counts the rest', () => {
  const issue = (key, n, level = 'warn') => ({ key, level, ids: [`${key}${n}`], vars: { n } });
  const five = [1, 2, 3, 4, 5].map((n) => issue('finish.check.gap', n, n === 5 ? 'stop' : 'warn'));
  const out = G.group([...five, issue('finish.check.big', 1)]);
  assert.deepStrictEqual(keys(out), ['finish.check.gap', 'finish.check.gap', 'finish.check.gap', 'gloss.check.more', 'finish.check.big']);
  const more = out[3];
  assert.deepStrictEqual(more.vars, { n: 2 });
  assert.strictEqual(more.level, 'stop');
  assert.deepStrictEqual(more.ids, ['finish.check.gap4', 'finish.check.gap5']);
  assert.deepStrictEqual(G.group(five.slice(0, 3)).length, 3, 'three are listed in full');
  assert.deepStrictEqual(G.group([]), []);
});

test('the size floor numbers of the finish looks are settings (#340 F3: 12 px and 28 px, by the part\'s shorter side on screen)', () => {
  assert.strictEqual(G.SETTINGS.lookFlatUnderPx, 12);
  assert.strictEqual(G.SETTINGS.markHideUnderPx, 28);
  assert.ok(G.SETTINGS.lookFlatUnderPx < G.SETTINGS.markHideUnderPx, 'outline-only < full look < full look and mark');
});

test('SOFT_FX and LETTER_FX name the text styles the editor has, with none left over (#340 part 7, for the checks stage F6)', () => {
  assert.deepStrictEqual(G.SOFT_FX, ['shadow', 'neon', 'extrude', 'retro', 'sunset', 'gold', 'ocean']);
  assert.deepStrictEqual(G.LETTER_FX, ['outline', 'sticker']);
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'public/js/editor.js'), 'utf8');
  const textFx = JSON.parse(/const TEXT_FX = (\[[^\]]*\])/.exec(src)[1].replace(/'/g, '"'));
  assert.deepStrictEqual([...G.SOFT_FX, ...G.LETTER_FX].sort(), textFx.filter((id) => id !== 'none').sort(), 'every style is in exactly one list');
});
