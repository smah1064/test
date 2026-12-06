'use strict';
// #352 (Management, 5 Dec 2026): a vector laser design as editor objects, and the workshop's file rebuilt from the
// customer's saved objects: moved / resized shapes keep their exact vectors, the words become outlines in their font.
const test = require('node:test');
const assert = require('node:assert');
const vd = require('../src/vector-design');
const vcut = require('../src/vector-cut');

const MODEL = {
  width: 300, height: 150,
  items: [
    { id: 'p1', d: [['M', 10, 10], ['L', 290, 10], ['L', 290, 140], ['L', 10, 140], ['Z']], stroke: '#ff0000', fill: null, closed: true },
    { id: 'p2', d: [['M', 140, 30], ['L', 160, 30], ['L', 160, 50], ['L', 140, 50], ['Z']], stroke: null, fill: '#000000', closed: true },
  ],
  texts: [{ id: 't1', text: 'Ahmed', x: 150, y: 110, size: 20, anchor: 'middle', fill: '#000000' }],
};
const roleOf = (it) => (it.stroke === '#ff0000' ? 'cut' : 'engrave');

test('#352: files of one design grouped by name; the drawing read from SVG first, never from a CDR', () => {
  const g = vd.groupByStem([{ path: 'signs/Gold.svg' }, { path: 'signs/gold.DXF' }, { path: 'signs/gold.cdr' }, { path: 'other.png' }, { path: 'x.cdr' }]);
  assert.deepStrictEqual([...g.keys()], ['signs/gold', 'x']);
  assert.strictEqual(vd.pickPrimary(g.get('signs/gold')).ext, 'svg');
  assert.strictEqual(vd.pickPrimary(g.get('signs/gold'), 'dxf').ext, 'dxf');
  assert.strictEqual(vd.pickPrimary(g.get('x')), null, 'a CDR alone is only kept');
});

test('#352: the drawing as editor objects: the cut line fixed, the engraving free, the words editable', () => {
  const objs = vd.toObjects(MODEL, roleOf);
  assert.deepStrictEqual(objs.map((o) => [o.type, o.vecId || o.vecText, o.vecRole]), [['path', 'p1', 'cut'], ['path', 'p2', 'engrave'], ['i-text', 't1', 'engrave']]);
  assert.strictEqual(objs[0].selectable, false, 'the piece’s own edge can’t be moved');
  assert.strictEqual(objs[1].selectable, undefined);
  assert.deepStrictEqual([objs[1].left, objs[1].top], [1500, 400], 'the engraving’s centre, at 10 px a mm');
});

test('#352: rebuilt from the customer’s objects: the square moved and doubled, a new name outlined', () => {
  const objs = vd.toObjects(MODEL, roleOf);
  // The editor fitted the 3000×1500 px drawing into an area 600×300 px at (50, 20): a fifth, around the centre.
  const area = { x: 50, y: 20, w: 600, h: 300 };
  const fit = (o) => ({ ...o, left: area.x + o.left / 5, top: area.y + o.top / 5, scaleX: (o.scaleX || 1) / 5, scaleY: (o.scaleY || 1) / 5, width: 200, height: 200 });
  const saved = objs.map(fit);
  // The customer moved the square 20 px (= 10 mm) right and made it twice as big, and typed another name.
  saved[1] = { ...saved[1], left: saved[1].left + 20, scaleX: saved[1].scaleX * 2, scaleY: saved[1].scaleY * 2 };
  saved[2] = { ...saved[2], text: 'Yasmine', originX: 'center', originY: 'center', width: 80, height: 10 };
  const fontsFor = (family, bold) => vd.siteFontsFor('Montserrat', bold);
  const { model, changed } = vd.rebuild({ model: MODEL, roleOf, objects: saved, area, mm: { w: 300, h: 150 }, fontsFor });
  assert.strictEqual(changed, true);
  const frame = model.items.find((x) => x.id === 'p1');
  assert.deepStrictEqual(frame.d[0], ['M', 10, 10], 'the fixed edge exactly where it was');
  const sq = model.items.find((x) => x.id === 'p2');
  const b = vd.boxOf(sq.d);
  assert.ok(Math.abs(b.x0 - 140) < 1e-6 && Math.abs(b.x1 - 180) < 1e-6, `40 mm wide, centred 10 mm further right (${b.x0}–${b.x1})`);
  const words = model.items.find((x) => x.fromText);
  assert.ok(words && words.d.length > 20, 'the name as outlines');
  const wb = vd.boxOf(words.d);
  assert.ok(Math.abs((wb.x0 + wb.x1) / 2 - 150) < 3, 'centred where the words were');
  // The exports take it as it is.
  const svg = vcut.toLightBurnSvg(model);
  assert.match(svg, /width="300mm"/);
  assert.match(svg, /id="cut"/);
});

test('#352: nothing changed → not changed (the original may go to the workshop)', () => {
  const objs = vd.toObjects(MODEL, roleOf);
  const area = { x: 0, y: 0, w: 3000, h: 1500 };
  const { changed } = vd.rebuild({ model: MODEL, roleOf, objects: objs.slice(0, 2).concat([{ ...objs[2], width: 100, height: 20 }]), area, mm: { w: 300, h: 150 }, fontsFor: (f, b) => vd.siteFontsFor('Montserrat', b) });
  assert.strictEqual(changed, false);
});
