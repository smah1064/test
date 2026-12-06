'use strict';

// #340 F8a: the preview's look per finish (public/js/gloss-draw.js `still`, `ST`, `lightSide`, `shade`): what can be tested without a canvas.
// The drawing itself is tested in a real browser (test/e2e/finish-preview.e2e.js). Numbers: ds-check-customer 8.1 (ruling 25) and 9 (ruling 29).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

global.window = {};
require('../public/js/gloss-draw.js');
const D = global.window.POD_GLOSS_DRAW;

test('#340 F8a the module exports the preview look beside paintFinish', () => {
  for (const k of ['still', 'ST', 'shade', 'lightSide', 'capAlpha', 'paintFinish', 'SHINE']) assert.ok(D[k], k);
  assert.strictEqual(typeof D.still, 'function');
});

test('#340 F8a ST holds the approved numbers (8.1 and 9)', () => {
  const S = D.ST;
  assert.deepStrictEqual(S.lamps, [[-0.42, 0.6], [0, 1], [0.42, 0.6]], 'the black card: three lamps at light and +-0.42 at 0.6');
  assert.deepStrictEqual(S.lampsLight, [[-0.34, 0.8], [0, 1], [0.34, 0.8]], 'light papers (v3)');
  assert.strictEqual(S.sweepWidth, 0.34); assert.strictEqual(S.sweepMin, 48);
  assert.strictEqual(S.bandWidth, 0.08); assert.strictEqual(S.bandMin, 12);
  assert.strictEqual(D.SHINE.bandDeg, 30, 'the streaks lean 30 degrees');
  assert.strictEqual(D.SHINE.bandAt, 0.58, 'the light at rest');
  assert.strictEqual(S.bevelFrom, 20, 'the bevel from 20 px');
  assert.deepStrictEqual(S.glazeDarkFlat, [0.16, 0.05]); assert.deepStrictEqual(S.glazeDarkRaised, [0.24, 0.07]);
  assert.deepStrictEqual(S.glazeLFlat, [0.12, 0.22]); assert.deepStrictEqual(S.glazeLRaised, [0.2, 0.34]);
  assert.strictEqual(S.sheenFlat, 0.14); assert.strictEqual(S.sheenRaised, 0.1); assert.strictEqual(S.sheenReach, 0.6);
  assert.deepStrictEqual(S.holoShine, ['#f4a39a', '#f2cf5b', '#7fd3a0', '#8fa6f5', '#c39af0']);
  assert.strictEqual(S.holoPeriod, 30);
  assert.strictEqual(S.crispFrom, 400, 'the close-up\'s crisp raised gloss from 400 px');
  assert.deepStrictEqual(S.shade, { near: [0.985, 0.985, 0.99], far: [0.8, 0.82, 0.87], reach: 0.78 });
  assert.strictEqual(S.shadowLBy, 1.5); assert.strictEqual(S.shadowLBlur, 0.5); assert.strictEqual(S.shadowL, 'rgba(12,18,34,.62)');
  assert.deepStrictEqual(S.metalBase, { silver: 0.5, gold: 0.1, rosegold: 0.14 });
  assert.deepStrictEqual(S.metalFlank, { silver: 0.5, gold: 0.24, rosegold: 0.28 });
});

test('#340 F8a on black a clear gloss is never past bandAlpha 0.7', () => {
  assert.strictEqual(D.SHINE.bandAlpha, 0.7);
  assert.strictEqual(D.ST.darkCap, 0.7);
  // (the raised streak's own 0.75 is above it: the drawing holds the whole clear layer to the cap)
  assert.ok(D.ST.bandDarkRaised > D.ST.darkCap);
});

test('#340 F8a the light comes from the left under 0.34, from above to 0.66, from the right over it', () => {
  assert.strictEqual(D.lightSide(0.2), 1);
  assert.strictEqual(D.lightSide(0.5), 0);
  assert.strictEqual(D.lightSide(0.8), -1);
  assert.strictEqual(D.lightSide(0.34), 0);
  assert.strictEqual(D.lightSide(0.66), 0);
  assert.strictEqual(D.lightSide(D.SHINE.bandAt), 0, 'at rest the light is from above');
});

test('#340 F8a the preview\'s holographic tints are the token --foil-holo-shine in finish.css', () => {
  const css = fs.readFileSync(path.join(__dirname, '../public/css/finish.css'), 'utf8');
  const m = /--foil-holo-shine:\s*linear-gradient\(([^;]+)\);/.exec(css);
  assert.ok(m, 'the token exists');
  for (const c of D.ST.holoShine) assert.ok(m[1].includes(c), c);
});

test('#340 F8a still() ignores an unknown pass and an empty shape (no canvas needed)', () => {
  global.window.POD_FINISH_MARK = require('../public/js/finish-mark.js');
  assert.strictEqual(D.still({}, {}, 'nonsense', { w: 1, h: 1, k: 1 }), null);
  assert.strictEqual(D.still({}, null, 'spotuv', { w: 1, h: 1, k: 1 }), null);
});

test('#340 F8a the new words are in i18n-gloss.js and not in i18n.js', () => {
  const g = fs.readFileSync(path.join(__dirname, '../public/js/i18n-gloss.js'), 'utf8');
  const i = fs.readFileSync(path.join(__dirname, '../public/js/i18n.js'), 'utf8');
  for (const k of ['finish.view.all', 'finish.view.only', 'finish.view.over', 'finish.pv.tab', 'finish.pv.note', 'finish.pv.inkOnly', 'finish.pv.closer', 'finish.pv.turn.sheet', 'finish.pv.turn.folder', 'finish.pv.to3d', 'finish.pv.no3d', 'finish.more.one', 'finish.more.two', 'finish.more.few', 'finish.more.many']) {
    assert.ok(g.includes(`'${k}'`), `${k} in i18n-gloss.js`);
    assert.ok(!i.includes(`'${k}'`), `${k} not in i18n.js`);
  }
});
