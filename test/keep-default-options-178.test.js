'use strict';

// #178: an option that is always shown (a calendar's year, a booklet's binding, a card's fold, a frame) is kept with
// the design and the order even when the customer leaves it on its first choice: the editor sends only what was
// tapped, so a wall calendar left on 2027 reached the order with no year (and its months followed "today's" year).
const test = require('node:test');
const assert = require('node:assert');
const { getProduct, cleanOptions, calendarYears } = require('../src/products');

test('the default year, binding and fold are kept when nothing was tapped; a tapped choice still wins', () => {
  const [first, second] = (calendarYears ? calendarYears() : []).map(String);
  for (const id of ['calendar', 'deskcalendar']) {
    const p = getProduct(id);
    assert.ok(p, id);
    const year = p.options.find((o) => o.id === 'year');
    assert.ok(year && year.keepDefault, `${id} has the year`);
    for (const raw of [undefined, null, {}, { year: '' }]) {
      const r = cleanOptions(p, raw);
      assert.ok(!r.error, `${id} ${JSON.stringify(raw)}`);
      assert.strictEqual(r.options.year.id, year.choices[0].id, `${id} ${JSON.stringify(raw)}`);
      if (first) assert.strictEqual(r.options.year.id, first);
    }
    const other = year.choices[1].id;
    if (second) assert.strictEqual(other, second);
    assert.strictEqual(cleanOptions(p, { year: other }).options.year.id, other);
  }
  // A booklet's binding: the printer needs the side even when it is the default (Arabic, on the right).
  const booklet = getProduct('booklets');
  assert.strictEqual(cleanOptions(booklet, {}).options.binding.id, 'right');
  assert.strictEqual(cleanOptions(booklet, { binding: 'left' }).options.binding.id, 'left');
  // An option that isn't always shown (no lamination) is still left out on its default.
  for (const p of [getProduct('bizcards')].filter(Boolean)) {
    for (const opt of p.options || []) {
      if (opt.keepDefault) continue;
      const r = cleanOptions(p, {});
      assert.ok(!r.options || !r.options[opt.id], `${p.id}.${opt.id} kept on its default`);
    }
  }
});
