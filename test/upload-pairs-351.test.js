'use strict';
// #351 (Management, 5 Dec 2026): front and back files paired by their names.
const test = require('node:test');
const assert = require('node:assert');
const { sideOf, pairByName } = require('../src/design-upload');

test('#351: the side words in a file name', () => {
  assert.deepStrictEqual(sideOf('cards/ahmed-front.psd'), { stem: 'cards/ahmed', side: 'front' });
  assert.deepStrictEqual(sideOf('cards/ahmed_back.png'), { stem: 'cards/ahmed', side: 'back' });
  assert.deepStrictEqual(sideOf('Ahmed-F.jpg'), { stem: 'ahmed', side: 'front' });
  assert.deepStrictEqual(sideOf('كروت/أحمد وش.png'), { stem: 'كروت/أحمد', side: 'front' });
  assert.deepStrictEqual(sideOf('كروت/أحمد-ضهر.png'), { stem: 'كروت/أحمد', side: 'back' });
  assert.deepStrictEqual(sideOf('omar/front.png'), { stem: 'omar/', side: 'front' });
  assert.strictEqual(sideOf('logo-blue.png').side, null);
  assert.strictEqual(sideOf('frontier.png').side, null, 'a word that only starts with front is not a side');
});

test('#351: pairs by name; a stem with two fronts, or a lone front, stays single', () => {
  const files = [
    { id: 'a', path: 'cards/ahmed-front.psd' }, { id: 'b', path: 'cards/ahmed-back.psd' },
    { id: 'c', path: 'sara-front.psd' },
    { id: 'd', path: 'x/front.png' }, { id: 'e', path: 'x/back.png' },
    { id: 'f', path: 'two-front.png' }, { id: 'g', path: 'two_front.jpg' }, { id: 'h', path: 'two-back.png' },
    { id: 'i', path: 'logo.png' },
  ];
  const r = pairByName(files);
  assert.deepStrictEqual(r.pairs, [{ front: 'a', back: 'b' }, { front: 'd', back: 'e' }]);
  assert.deepStrictEqual(r.single, ['c', 'f', 'g', 'h', 'i']);
});
