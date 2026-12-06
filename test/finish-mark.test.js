'use strict';

// #340 F3: the one finish mark (public/js/finish-mark.js), which runs in Node: the pass reader, the names in both languages, the SVG and the
// HTML of each of the four kinds and of every foil colour. The canvas drawing is tested in test/e2e/finish-look.e2e.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

// The site's words: i18n.js assigns window.POD_STRINGS.
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'public/js/i18n.js'), 'utf8'), sandbox);
globalThis.POD_STRINGS = sandbox.window.POD_STRINGS;
const M = require('../public/js/finish-mark');
const F = require('../src/finishes');

test('parse reads a pass id and nothing else', () => {
  assert.deepStrictEqual(M.parse('spotuv'), { pass: 'spotuv', kind: 'spotuv', colour: null, clear: true, raised: false });
  assert.deepStrictEqual(M.parse('raisedgloss'), { pass: 'raisedgloss', kind: 'raisedgloss', colour: null, clear: true, raised: true });
  assert.deepStrictEqual(M.parse('raisedfoil-holo'), { pass: 'raisedfoil-holo', kind: 'raisedfoil', colour: 'holo', clear: false, raised: true });
  assert.deepStrictEqual(M.parse('hotfoil-white'), { pass: 'hotfoil-white', kind: 'hotfoil', colour: 'white', clear: false, raised: false });
  for (const bad of ['', null, 'gloss', 'spotuv-gold', 'hotfoil-blue', 'Hotfoil-gold', 'hotfoil-gold-x']) assert.strictEqual(M.parse(bad), null, String(bad));
  assert.strictEqual(M.svg('nope'), '');
  assert.strictEqual(M.html('nope', 'en'), '');
});

test('every one of the 13 passes of the server has a mark, a name in each language and its own picture', () => {
  assert.strictEqual(F.PASSES.length, 13);
  const names = { en: new Set(), ar: new Set() };
  const svgs = new Set();
  for (const pass of F.PASSES) {
    assert.ok(M.parse(pass), pass);
    for (const lang of ['en', 'ar']) {
      const n = M.name(pass, lang);
      assert.ok(n && !/finish\.|foil\./.test(n), `${pass} ${lang}: ${n}`);
      names[lang].add(n);
    }
    svgs.add(M.svg(pass));
  }
  assert.strictEqual(names.en.size, 13, 'the names differ');
  assert.strictEqual(names.ar.size, 13);
  assert.strictEqual(svgs.size, 13, 'so do the pictures');
});

test('names match the approved words', () => {
  assert.strictEqual(M.name('spotuv', 'ar'), 'لمعة مسطّحة');
  // (the full name by default, as the server's passName: names.md keeps the short form for where a full name cannot fit)
  assert.strictEqual(M.name('raisedgloss', 'en'), '3D raised gloss');
  assert.strictEqual(M.name('raisedgloss', 'ar'), 'لمعة بارزة 3D');
  assert.strictEqual(M.name('raisedgloss', 'en', { short: true }), 'Raised gloss');
  assert.strictEqual(M.name('raisedgloss', 'ar', { short: true }), 'لمعة بارزة');
  assert.strictEqual(M.name('raisedfoil-gold', 'en', { short: true }), 'Raised foil, gold');
  assert.strictEqual(M.name('hotfoil-gold', 'en'), 'Hot foil, gold');
  assert.strictEqual(M.name('hotfoil-gold', 'ar'), 'بصمة فويل ذهبي');
  assert.strictEqual(M.name('raisedfoil-rosegold', 'ar'), 'فويل بارز روز جولد');
  assert.strictEqual(M.name('raisedfoil-holo', 'en'), 'Raised foil, holographic');
});

test('svg: a clear gloss is a sparkle, a foil a dot in its colour, raised kinds add the lift crescent', () => {
  const flat = M.svg('spotuv');
  assert.match(flat, /^<svg [^>]*width="16" height="16"/);
  assert.ok(flat.includes('#6b2fb3') && !flat.includes('rgba(23,26,33,.6)'));
  const raised = M.svg('raisedgloss', { size: 24 });
  assert.match(raised, /width="24" height="24"/);
  assert.ok(raised.includes('rgba(23,26,33,.6)'), 'the lift edge');
  assert.ok(M.svg('raisedgloss', { dark: true }).includes('rgba(255,255,255,.35)'), 'light on the black card');
  const gold = M.svg('hotfoil-gold');
  assert.ok(gold.includes('#d4af37') && gold.includes('stroke="#4a5160"') && !gold.includes('rgba(23,26,33,.6)'));
  assert.ok(M.svg('raisedfoil-gold').includes('rgba(23,26,33,.6)'));
  assert.ok(M.svg('hotfoil-white').includes('fill="#ffffff"'));
  assert.ok(M.svg('hotfoil-holo').includes('<pattern') && M.svg('hotfoil-glitter').includes('#5b6170'));
});

test('html: one span with the kind, the colour and a name for a screen reader', () => {
  assert.strictEqual(M.html('spotuv', 'ar'), '<span class="finish-mark finish-mark--spotuv" data-pass="spotuv" role="img" aria-label="لمعة مسطّحة"></span>');
  assert.strictEqual(M.html('raisedfoil-rosegold', 'en'), '<span class="finish-mark finish-mark--raisedfoil foil-rosegold" data-pass="raisedfoil-rosegold" role="img" aria-label="Raised foil, rose gold"></span>');
  assert.match(M.html('hotfoil', 'en'), /foil-gold/, 'a foil named without a colour shows the gold dot');
});

test('the css has a rule for every kind and every colour the script writes', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'public/css/finish.css'), 'utf8');
  for (const kind of M.KINDS) assert.ok(css.includes(`.finish-mark--${kind}`), kind);
  for (const colour of Object.keys(M.FOILS)) assert.ok(css.includes(`.foil-${colour} {`), colour);
  assert.ok(!/\.fin-/.test(css), 'prefix finish- and foil- only');
});

test('the names are the server\'s: name(pass) equals src/finishes.js passName for all 13 passes, in each language', () => {
  for (const pass of F.PASSES) {
    const server = F.passName(pass);
    assert.strictEqual(M.name(pass, 'en'), server.en, pass);
    assert.strictEqual(M.name(pass, 'ar'), server.ar, pass);
  }
});
