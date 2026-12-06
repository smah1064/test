'use strict';

// #342 (Management, 6 Dec 2026): one kind of field for every ready design, and its recognition when the team uploads a
// zip of PSD templates: each text layer's field guessed from its layer name and its words; a text it can't tell is asked.
const test = require('node:test');
const assert = require('node:assert');
const { writePsdBuffer, initializeCanvas } = require('ag-psd');
const F = require('../src/fields');
const { readPsdItem } = require('../src/psd-design');
const { siteFonts } = require('../src/font-match');

initializeCanvas(() => { throw new Error('no canvas'); }, (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }));

test('recognise: the layer name first, then the words; plain words with no clue are asked', () => {
  const r = (n, t) => { const f = F.recognise(n, t); return f && [f.key, f.kind, f.how]; };
  assert.deepStrictEqual(r('اسم العروسة', 'سارة'), ['bride', 'name', 'layer']);
  assert.deepStrictEqual(r('groom name', 'Mohamed'), ['groom', 'name', 'layer']);
  assert.deepStrictEqual(r('venue', 'قاعة الماسة'), ['place', 'place', 'layer']);
  assert.deepStrictEqual(r('Layer 4', 'الجمعة ١٢ ديسمبر ٢٠٢٦'), ['date', 'date', 'words']);
  assert.deepStrictEqual(r('', '12/12/2026'), ['date', 'date', 'words']);
  assert.deepStrictEqual(r('', 'الساعة ٨ مساءً'), ['time', 'time', 'words']);
  assert.deepStrictEqual(r('Text', '8:30 PM'), ['time', 'time', 'words']);
  assert.deepStrictEqual(r('', '٠١٠١٢٣٤٥٦٧٨'), ['phone', 'phone', 'words']);
  assert.deepStrictEqual(r('', '+20 100 123 4567'), ['phone', 'phone', 'words']);
  assert.deepStrictEqual(r('', 'فندق النيل ريتز كارلتون'), ['place', 'place', 'words']);
  // A couple's names, «دعوة فرح»: names and fixed words look alike, so the team is asked.
  assert.strictEqual(F.recognise('', 'سارة و محمد'), null);
  assert.strictEqual(F.recognise('Layer 2', 'دعوة فرح'), null);
  assert.strictEqual(F.recognise('دعوة فرح', 'دعوة فرح'), null, 'a layer named after its own words says nothing');
  assert.deepStrictEqual(F.recognise('date', 'x').label, { en: 'Date', ar: 'التاريخ' });
});

test('keys made unique; a field set by the team is checked', () => {
  const two = F.uniqueKeys([F.recognise('name', 'A'), null, F.recognise('name', 'B')]);
  assert.deepStrictEqual(two.map((f) => f && f.key), ['name', null, 'name2']);
  assert.deepStrictEqual(F.clean('fixed'), { field: null });
  assert.deepStrictEqual(F.clean({ kind: 'date' }).field, { key: 'date', kind: 'date', label: { en: 'Date', ar: 'التاريخ' }, required: true, minScale: 0.6 });
  assert.deepStrictEqual(F.clean({ kind: 'name', key: 'Bride!', label: { ar: 'اسم العروسة' }, max: 24, required: false }).field, { key: 'bride', kind: 'name', label: { en: 'Name', ar: 'اسم العروسة' }, required: false, max: 24, minScale: 0.6 });
  for (const bad of [{ kind: 'colour' }, { kind: 'name', max: 0 }, { kind: 'name', minScale: 0.1 }, 'x', 5]) assert.strictEqual(F.clean(bad).error, 'badField', JSON.stringify(bad));
});

test('a PSD invitation: each text layer gets its field; the ones it cannot tell are listed to ask', async () => {
  const text = (name, words, y) => ({ name, text: { text: words, transform: [1, 0, 0, 1, 10, y], style: { font: { name: 'Arial' }, fontSize: 12, fillColor: { r: 0, g: 0, b: 0 } } } });
  const psd = {
    width: 200, height: 300,
    children: [
      text('دعوة فرح', 'دعوة فرح', 20),
      text('اسم العروسة', 'سارة', 60),
      text('اسم العريس', 'محمد', 90),
      text('Layer 5', 'الجمعة ١٢ ديسمبر ٢٠٢٦', 130),
      text('Layer 6', 'الساعة ٨ مساءً', 160),
      text('Layer 7', 'قاعة الماسة، فندق النيل', 190),
      text('Layer 8', 'بكل الحب ندعوكم', 220),
    ],
  };
  const out = await readPsdItem(writePsdBuffer(psd), { fonts: siteFonts() });
  const texts = out.sides[0].layers.filter((l) => l.kind === 'text');
  assert.deepStrictEqual(texts.map((l) => l.field && l.field.key), [null, 'bride', 'groom', 'date', 'time', 'place', null]);
  assert.deepStrictEqual(out.asks.map((a) => a.text), ['دعوة فرح', 'بكل الحب ندعوكم']);
  assert.ok(out.asks.every((a) => a.side === 0 && Number.isInteger(a.layer)));
});
