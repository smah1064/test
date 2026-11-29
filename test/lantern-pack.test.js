'use strict';

// The workshop pack of each Ramadan lantern (src/lantern-pack.js; owner's requirement, 29 Nov 2026): body, acrylic,
// ball, assembly and slot-fit drawings plus a bilingual README in one ZIP, with the order's name file when there is one.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const pack = require('../src/lantern-pack');
const { readZip } = require('../src/design-upload');
const { PRODUCTS } = require('../src/products');

const DIR = path.join(__dirname, '..', 'docs', 'lanterns');
const LANTERNS = PRODUCTS.filter((p) => p.model && p.model.type === 'lantern').map((p) => p.id);
const unzip = (buf) => Object.fromEntries(readZip(buf).map((f) => [f.path, f.data]));

test('every lantern in the shop has a workshop pack', () => {
  assert.deepStrictEqual(LANTERNS.slice().sort(), ['arabesquelantern', 'familyfanous', 'mashrabiyalantern', 'mihrablantern']);
  for (const id of LANTERNS) assert.ok(pack.hasPack(id), id);
  assert.strictEqual(pack.hasPack('mug'), false);
  assert.strictEqual(pack.lanternPackZip('mug'), null);
});

test('each pack holds the body, acrylic, ball, assembly and slot-fit drawings, unchanged, and a README', () => {
  const want = {
    familyfanous: ['body.svg', 'body.dxf', 'assembly.svg'],
    arabesquelantern: ['body.svg', 'body.dxf', 'assembly.svg'],
    mashrabiyalantern: ['body.svg', 'body.dxf', 'acrylic.svg', 'acrylic.dxf', 'assembly.svg'],
    mihrablantern: ['body.svg', 'body.dxf', 'acrylic.svg', 'acrylic.dxf', 'ball.svg', 'assembly.svg'],
  };
  for (const id of LANTERNS) {
    const files = unzip(pack.lanternPackZip(id));
    const expected = ['README.txt', ...want[id].map((s) => `${id}-${s}`), 'slot-fit-test.svg', 'slot-fit-test.dxf'];
    assert.deepStrictEqual(Object.keys(files).sort(), expected.sort(), id);
    for (const name of expected.slice(1)) assert.ok(files[name].equals(fs.readFileSync(path.join(DIR, name))), `${id}: ${name} as drawn`);
    const readme = files['README.txt'].toString('utf8');
    assert.ok(readme.startsWith('﻿'), 'a byte-order mark, for Notepad');
    assert.match(readme, /PROTOTYPE/);
    assert.match(readme, /نموذج أولي/);
    for (const name of expected.slice(1)) assert.ok(readme.includes(name), `${id}: the README names ${name}`);
  }
});

test('with an order: the colour, gold paint on the dark colours, the name and its file', () => {
  const p = PRODUCTS.find((x) => x.id === 'mashrabiyalantern');
  const navy = p.colors.find((c) => c.id === 'navy');
  const sage = p.colors.find((c) => c.id === 'sage');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="44mm" height="30mm"></svg>';
  const zip = pack.lanternPackZip('mashrabiyalantern', { color: navy, order: { number: 'POD-1234', names: ['سارة'] }, extras: [{ name: 'POD-1234-name-laser.svg', data: svg }] });
  const files = unzip(zip);
  assert.strictEqual(files['POD-1234-name-laser.svg'].toString(), svg);
  const readme = files['README.txt'].toString('utf8');
  for (const s of ['POD-1234', 'سارة', 'كحلي', 'Navy', '#1b2a4a', 'دهان دهبي', 'gold paint', '44 × 30', 'POD-1234-name-laser.svg']) assert.ok(readme.includes(s), s);
  const plain = unzip(pack.lanternPackZip('mashrabiyalantern', { color: sage }))['README.txt'].toString('utf8');
  assert.ok(!plain.includes('gold paint') && plain.includes('no paint'), 'a light colour keeps the engraved colour');
  // The Mihrab: its ball is no laser part, its light a candle.
  const mihrab = unzip(pack.lanternPackZip('mihrablantern'))['README.txt'].toString('utf8');
  assert.match(mihrab, /NOT a laser part/);
  assert.match(mihrab, /pillar candle/);
  assert.ok(mihrab.includes('فانوس المحراب') && mihrab.includes('Mihrab Lantern'), 'the lantern named in both languages');
  assert.ok(mihrab.includes('شمعة LED عمود'), 'the bought parts in Arabic too');
  // The two older lanterns are natural plywood: no paint step.
  const fanous = unzip(pack.lanternPackZip('familyfanous'))['README.txt'].toString('utf8');
  assert.ok(fanous.includes('no paint') && !fanous.includes('paint the wood'));
  assert.ok(mihrab.includes('paint the wood'));
});

test('an order file may not replace a drawing or leave the pack', () => {
  for (const name of ['README.txt', 'slot-fit-test.dxf', '../x.svg', 'a/b.svg', '']) {
    assert.throws(() => pack.lanternPackZip('familyfanous', { extras: [{ name, data: 'x' }] }), /bad extra file name/, name);
  }
});

test('the ZIP opens with the standard tools too, and is much smaller than the drawings', () => {
  const zip = pack.lanternPackZip('arabesquelantern');
  const raw = pack.packFiles('arabesquelantern').reduce((n, f) => n + fs.statSync(f.file).size, 0);
  assert.ok(zip.length < raw / 2, `${zip.length} of ${raw}`);
});
