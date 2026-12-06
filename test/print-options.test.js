'use strict';
// Options the printer's files depend on (owner, 28 Nov 2026): the year of a calendar, and which way a folded card opens.
const test = require('node:test');
const assert = require('node:assert');
const { PRODUCTS, calendarYears } = require('../src/products');
const calendarGrid = require('../src/calendar-grid');
const { holidaysFor } = require('../src/calendar-holidays');

const product = (id) => PRODUCTS.find((p) => p.id === id);

test('calendars offer two years, the same pair the calendar file works out, the first one kept as the default', () => {
  for (const d of ['2026-11-28T10:00:00Z', '2026-12-31T22:30:00Z', '2027-01-01T00:00:00Z', '2027-08-31T20:00:00Z', '2027-08-31T22:30:00Z', '2027-09-15T00:00:00Z']) {
    assert.deepStrictEqual(calendarYears(new Date(d)), calendarGrid.yearChoices(new Date(d)), d);
  }
  assert.deepStrictEqual(calendarYears(new Date('2026-11-28T10:00:00Z')), [2027, 2028]);
  assert.deepStrictEqual(calendarYears(new Date('2027-03-01T10:00:00Z')), [2027, 2028]);
  assert.deepStrictEqual(calendarYears(new Date('2026-12-31T22:30:00Z')), [2027, 2028], 'already 2027 in Cairo');
  for (const id of ['calendar', 'deskcalendar']) {
    const [opt] = product(id).options;
    assert.strictEqual(opt.id, 'year');
    assert.strictEqual(opt.keepDefault, true);
    assert.deepStrictEqual(opt.choices.map((c) => Number(c.id)), calendarYears());
    assert.ok(opt.choices.every((c) => c.price === 0 && /^\d{4}$/.test(c.id)));
  }
});

test('the first year offered today has its moving holidays entered', () => {
  // When this fails a new year is on sale: add its officially announced holidays to src/calendar-holidays.js.
  assert.strictEqual(holidaysFor(2027).complete, true);
});

test('folded cards ask which way they open, Arabic (from the right) first', () => {
  for (const id of ['foldedcards', 'greetingcard']) {
    const [opt] = product(id).options;
    assert.strictEqual(opt.id, 'fold');
    assert.strictEqual(opt.keepDefault, true);
    assert.deepStrictEqual(opt.choices.map((c) => c.id), ['right', 'left']);
  }
});
