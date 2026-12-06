'use strict';

// #337 card R2: the pure checks of a names-list or photo-set pick (src/remake-ticks.js): which items take ticks, rows and
// photos checked (range, twice, within a remake, none), inside, all, the set cut to the ticked photos.
const test = require('node:test');
const assert = require('node:assert');
const T = require('../src/remake-ticks');

const set = { kind: 'photoset', photos: [{ n: 7, size: '10x15', copies: 1 }, { n: 12, size: '13x18', copies: 3 }, { n: 30, size: '10x15', copies: 2 }] };

test('which items take ticks: a names list of more than one row, a photo set of more than one print', () => {
  assert.strictEqual(T.kindOf({ merge: { count: 60 } }), 'names');
  assert.strictEqual(T.kindOf({ merge: { count: 1 } }), null);
  assert.strictEqual(T.kindOf(set), 'photos');
  assert.strictEqual(T.kindOf({ kind: 'photoset', photos: [{ n: 1, copies: 1 }] }), null, 'one photo, one copy');
  assert.strictEqual(T.kindOf({ kind: 'photoset', photos: [{ n: 1, copies: 2 }] }), 'photos', 'one photo, two copies');
  assert.strictEqual(T.kindOf({ productId: 'tshirt' }), null);
});

test('rows: whole numbers inside the list, once each, sorted; within a remake; none refused', () => {
  assert.deepStrictEqual(T.cleanRows([17, 2], 60), { rows: [2, 17] });
  for (const bad of [[], [60], [-1], [2, 2], ['x'], [1.5], null, 'a']) assert.ok(T.cleanRows(bad, 60).error, JSON.stringify(bad));
  assert.deepStrictEqual(T.cleanRows([17], 60, { within: [2, 17] }), { rows: [17] });
  assert.ok(T.cleanRows([3], 60, { within: [2, 17] }).error);
  assert.ok(T.rowsInside([2], [2, 17]) && !T.rowsInside([3], [2, 17]));
  assert.ok(T.allRows([0, 1, 2], 3) && !T.allRows([0, 1], 3));
});

test('photos: in the set, once, copies 1 to the photo\'s; within a remake; cut and counted', () => {
  assert.deepStrictEqual(T.cleanPhotos(set, [{ n: 12, copies: 1 }, { n: 7 }]), { photos: [{ n: 7, copies: 1 }, { n: 12, copies: 1 }] });
  for (const bad of [[], [{ n: 8 }], [{ n: 12, copies: 4 }], [{ n: 12, copies: 0 }], [{ n: 7 }, { n: 7 }], [{ n: 12, copies: 1.5 }]]) assert.ok(T.cleanPhotos(set, bad).error, JSON.stringify(bad));
  assert.ok(T.cleanPhotos(set, [{ n: 12, copies: 2 }], { within: [{ n: 12, copies: 1 }] }).error, 'more than came back');
  assert.ok(T.cleanPhotos(set, [{ n: 30 }], { within: [{ n: 12, copies: 1 }] }).error, 'not in the remake');
  assert.ok(T.photosInside([{ n: 12, copies: 1 }], [{ n: 12, copies: 2 }]) && !T.photosInside([{ n: 12, copies: 3 }], [{ n: 12, copies: 2 }]));
  assert.ok(T.allPhotos(set, [{ n: 7, copies: 1 }, { n: 12, copies: 3 }, { n: 30, copies: 2 }]) && !T.allPhotos(set, [{ n: 7, copies: 1 }]));
  assert.deepStrictEqual(T.cutPhotos(set, [{ n: 12, copies: 1 }]), [{ n: 12, size: '10x15'.replace('10x15', '13x18'), copies: 1 }]);
  assert.strictEqual(T.photoCopies([{ n: 12, copies: 2 }, { n: 7, copies: 1 }]), 3);
  assert.deepStrictEqual(T.rowsWithNames([2, 17], [{ name: 'a' }, { name: 'b' }, { name: 'منى سامي' }]), [{ i: 2, name: 'منى سامي' }, { i: 17, name: '' }]);
});
