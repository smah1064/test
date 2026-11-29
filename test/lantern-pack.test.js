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

test("an order's pack: the drawings plus the customer's name for LightBurn, as SVG outlines and as DXF", async () => {
  const { validateDxf } = require('../scripts/lantern-drawings');
  // A real name: the Family Fanous sample «عائلة حسن» (its engraving image, 65 × 45 mm).
  const b64 = /base64,([^"]+)"/.exec(fs.readFileSync(path.join(DIR, 'samples', 'familyfanous-sample-aela-hassan-laser.svg'), 'utf8'))[1];
  const png = Buffer.from(b64, 'base64');
  const p = PRODUCTS.find((x) => x.id === 'familyfanous');
  const zip = await pack.orderPackZip('familyfanous', { png, widthMm: 65, heightMm: 44.96, color: p.colors[0], order: { number: 'POD-1005', names: ['عائلة حسن'] } });
  const files = unzip(zip);
  for (const name of ['POD-1005-name-laser.svg', 'POD-1005-name.svg', 'POD-1005-name.dxf', 'familyfanous-body.dxf', 'familyfanous-assembly.svg', 'slot-fit-test.dxf']) assert.ok(files[name], name);
  // The outlines: real size in mm, every letter and dot (the name is 6 pieces, 8 loops with the holes).
  const svg = files['POD-1005-name.svg'].toString();
  assert.match(svg, /width="65mm" height="44.96mm" viewBox="0 0 65 44.96"/);
  assert.ok((svg.match(/<path /g) || []).length >= 5, 'one path per piece');
  const dxf = validateDxf(files['POD-1005-name.dxf'].toString());
  assert.strictEqual(dxf.insunits, 4, 'mm');
  assert.ok(dxf.polylines >= 7, `${dxf.polylines} closed outlines`);
  assert.match(files['POD-1005-name-laser.svg'].toString(), /<image /);
  const readme = files['README.txt'].toString('utf8');
  for (const s of ['POD-1005', 'عائلة حسن', 'POD-1005-name.dxf', 'vector outlines', 'خطوط فكتور']) assert.ok(readme.includes(s), s);
  assert.ok(readme.includes('فانوس العيلة — طلب رقم POD-1005') && readme.includes('Family Fanous — order POD-1005'), 'the order number in both titles');
  assert.ok(readme.includes('natural plywood, no paint') && !readme.includes('Paint after cutting'), 'Family Fanous is not painted');
  assert.ok(Object.keys(files).filter((n) => n.includes('name')).every((n) => n.startsWith('POD-1005-')), 'every customer file starts with the order number');
  await assert.rejects(pack.orderPackZip('familyfanous', {}), /print PNG/);
  assert.strictEqual(await pack.orderPackZip('mug', { png }), null);
});
