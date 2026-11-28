'use strict';
// The month grids of the wall and desk calendars (src/calendar-grid.js): the dates, the week order per language,
// and the finished 13-page print PDFs.
const test = require('node:test');
const assert = require('node:assert/strict');
const sharp = require('sharp');
const cal = require('../src/calendar-grid');

const cmIn = (cm) => cm / 2.54;
const WALL = { widthIn: cmIn(29.7), heightIn: cmIn(42), bleedIn: 0.08 };
const DESK = { widthIn: cmIn(10.5), heightIn: cmIn(14.8), bleedIn: 0.08 };
const art = (side, dpi = 30) => sharp({ create: { width: Math.round((side.widthIn + 2 * side.bleedIn) * dpi), height: Math.round((side.heightIn + 2 * side.bleedIn) * dpi), channels: 4, background: '#9fd3f4' } }).png().toBuffer();
const cells = (m) => m.weeks.flat().filter(Boolean);
/** Page sizes of a pdfkit PDF, in points. */
const pageSizes = (pdf) => [...pdf.toString('latin1').matchAll(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/g)].map((m) => [Number(m[1]), Number(m[2])]);
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.05, `${msg}: ${a} vs ${b}`);

test('leap years and month lengths', () => {
  for (const y of [2024, 2028, 2000, 2400]) assert.ok(cal.isLeapYear(y), `${y} is a leap year`);
  for (const y of [2025, 2026, 2027, 1900, 2100]) assert.ok(!cal.isLeapYear(y), `${y} is not a leap year`);
  assert.equal(cal.daysInMonth(2028, 2), 29);
  assert.equal(cal.daysInMonth(2027, 2), 28);
  assert.equal(cal.daysInMonth(2100, 2), 28);
  assert.deepEqual(Array.from({ length: 12 }, (_, i) => cal.daysInMonth(2027, i + 1)), [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]);
  for (const y of [2027, 2028]) {
    const total = cal.yearData(y).reduce((n, m) => n + cells(m).length, 0);
    assert.equal(total, cal.isLeapYear(y) ? 366 : 365);
  }
});

test('the first weekday of every month matches Date (2027, and every day of 2024–2032)', () => {
  for (let m = 1; m <= 12; m++) {
    const want = new Date(Date.UTC(2027, m - 1, 1)).getUTCDay();
    assert.equal(cal.weekdayOf(2027, m, 1), want, `2027-${m}`);
    for (const lang of ['ar', 'en']) assert.equal(cal.monthData(2027, m, lang).firstWeekday, want);
  }
  assert.equal(cal.weekdayOf(2027, 1, 1), 5, '1 January 2027 is a Friday');
  for (let y = 2024; y <= 2032; y++) {
    for (let m = 1; m <= 12; m++) {
      for (let d = 1; d <= cal.daysInMonth(y, m); d++) assert.equal(cal.weekdayOf(y, m, d), new Date(Date.UTC(y, m - 1, d)).getUTCDay(), `${y}-${m}-${d}`);
    }
  }
});

test('twelve months with Egyptian Arabic and English names', () => {
  const year = cal.yearData(2027, 'ar');
  assert.equal(year.length, 12);
  assert.deepEqual(year.map((m) => m.month), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  assert.deepEqual(year.map((m) => m.name.ar), ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']);
  assert.equal(year[0].name.en, 'January');
  assert.equal(year[11].name.en, 'December');
  assert.throws(() => cal.monthData(2027, 13));
  assert.throws(() => cal.monthData(2027.5, 1));
});

test('week order: Saturday first in Arabic, Sunday first in English; Friday and Saturday are the weekend', () => {
  assert.equal(cal.weekStart('ar'), 6);
  assert.equal(cal.weekStart('en'), 0);
  assert.deepEqual(cal.weekdayOrder('ar'), [6, 0, 1, 2, 3, 4, 5]);
  assert.deepEqual(cal.weekdayOrder('en'), [0, 1, 2, 3, 4, 5, 6]);
  const ar = cal.monthData(2027, 1, 'ar');
  assert.deepEqual(ar.weekdays.map((d) => d.ar), ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة']);
  assert.deepEqual(ar.weekdays.map((d) => d.weekend), [true, false, false, false, false, false, true]);
  // 1 January 2027 is a Friday: the last column of the Arabic week, the sixth of the English one.
  assert.equal(ar.weeks[0].findIndex(Boolean), 6);
  assert.equal(ar.weeks[0][6].day, 1);
  assert.equal(ar.weeks.length, 6);
  const en = cal.monthData(2027, 1, 'en');
  assert.deepEqual(en.weekdays.map((d) => d.enShort), ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
  assert.equal(en.weeks[0].findIndex(Boolean), 5);
  for (const lang of ['ar', 'en']) {
    for (const m of cal.yearData(2027, lang)) {
      const order = cal.weekdayOrder(lang);
      assert.ok(m.weeks.length >= 4 && m.weeks.length <= 6);
      assert.deepEqual(cells(m).map((c) => c.day), Array.from({ length: m.days }, (_, i) => i + 1), 'every day once, in order');
      m.weeks.forEach((week) => week.forEach((c, i) => {
        if (!c) return;
        assert.equal(c.weekday, order[i], 'a day sits in its weekday column');
        assert.equal(c.weekday, new Date(Date.UTC(2027, m.month - 1, c.day)).getUTCDay());
        assert.equal(c.friday, c.weekday === 5);
        assert.equal(c.weekend, c.weekday === 5 || c.weekday === 6);
      }));
    }
  }
  // The week start and the weekend can be chosen.
  const mon = cal.monthData(2027, 2, 'en', { weekStart: 1, weekend: [5] });
  assert.equal(mon.weeks[0][0].day, 1, '1 February 2027 is a Monday');
  assert.equal(mon.weeks.length, 4);
  assert.ok(cells(mon).every((c) => c.weekend === (c.weekday === 5)));
});

test('digits by language, and the default year is the one after the order (Cairo time)', () => {
  assert.equal(cal.formatNumber(2027, 'ar'), '٢٠٢٧');
  assert.equal(cal.formatNumber(31, 'ar'), '٣١');
  assert.equal(cal.formatNumber(2027, 'en'), '2027');
  assert.equal(cal.defaultYear(new Date('2026-11-28T10:00:00Z')), 2027);
  assert.equal(cal.defaultYear('2027-01-05T10:00:00Z'), 2028);
  // 31 December, 22:30 UTC is already 1 January in Cairo.
  assert.equal(cal.defaultYear(new Date('2026-12-31T22:30:00Z')), 2028);
});

test('holidays are off by default; the fixed national days are marked only when asked', () => {
  assert.ok(cells(cal.monthData(2027, 1)).every((c) => !c.holiday));
  const jan = cells(cal.monthData(2027, 1, 'ar', { holidays: true })).filter((c) => c.holiday).map((c) => c.day);
  assert.deepEqual(jan, [7, 25]);
  const all = cal.yearData(2027, 'ar', { holidays: true }).flatMap((m) => cells(m).filter((c) => c.holiday).map((c) => `${m.month}-${c.day}`));
  assert.deepEqual(all, cal.FIXED_HOLIDAYS_EG.map((h) => `${h.month}-${h.day}`));
});

test('text runs: Arabic words, single digits and Latin are kept apart (pdfkit has no bidi)', () => {
  assert.deepEqual(cal.textRuns('يناير ٢٠٢٧').map((r) => r.type), ['ar', 'space', 'digit', 'digit', 'digit', 'digit']);
  assert.deepEqual(cal.textRuns('January 2027').map((r) => [r.type, r.text]), [['latin', 'January'], ['space', ' '], ['latin', '2027']]);
});

test('the pages of each product', () => {
  assert.equal(cal.calendarKind('calendar'), 'wall');
  assert.equal(cal.calendarKind('deskcalendar'), 'desk');
  assert.equal(cal.calendarKind('poster'), null);
  const wall = cal.calendarPages('calendar', WALL);
  assert.equal(wall.length, 13);
  assert.deepEqual(wall.map((p) => p.role), ['card', ...new Array(12).fill('month')]);
  assert.deepEqual(wall.slice(1).map((p) => p.month), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  // The pad sheet: 25 × 18.8 cm, as the mockup draws it on the lower half of the A3 card.
  near(wall[1].widthIn * 2.54, 25, 'pad width (cm)');
  near(wall[1].heightIn * 2.54, 18.8, 'pad height (cm)');
  assert.ok(wall[1].heightIn < WALL.heightIn * 0.49, 'the pad fits on the lower half');
  const desk = cal.calendarPages('deskcalendar', DESK);
  assert.deepEqual(desk.map((p) => p.role), ['cover', ...new Array(12).fill('month')]);
  for (const p of desk) { near(p.widthIn * 2.54, 21, 'A5 landscape width'); near(p.heightIn * 2.54, 14.8, 'A5 landscape height'); }
  assert.throws(() => cal.calendarPages('poster', WALL));
});

test('the print PDFs build for both products and both languages: 13 pages at the right sizes', async () => {
  for (const [id, side] of [['calendar', WALL], ['deskcalendar', DESK]]) {
    const png = await art(side);
    const pages = cal.calendarPages(id, side);
    for (const lang of ['ar', 'en']) {
      const pdf = await cal.calendarPdf(id, png, side, { lang, year: 2027 });
      assert.equal(pdf.subarray(0, 5).toString(), '%PDF-', `${id} ${lang}`);
      const sizes = pageSizes(pdf);
      assert.equal(sizes.length, 13, `${id} ${lang}: 13 pages`);
      sizes.forEach(([w, h], i) => {
        near(w, (pages[i].widthIn + 2 * side.bleedIn) * 72, `${id} ${lang} page ${i + 1} width`);
        near(h, (pages[i].heightIn + 2 * side.bleedIn) * 72, `${id} ${lang} page ${i + 1} height`);
      });
      const raw = pdf.toString('latin1');
      assert.equal((raw.match(/\/TrimBox/g) || []).length, 13, 'every page has a TrimBox');
      assert.equal((raw.match(/\/BleedBox/g) || []).length, 13);
      assert.match(raw, /Cairo/, 'the text is set in the embedded font (vector)');
      // Only the customer's artwork is a picture: once on the wall card, on every sheet of the desk calendar.
      assert.equal((raw.match(/\/Subtype \/Image/g) || []).length > 0, true);
    }
  }
  // First page of the wall calendar is the A3 card with its bleed.
  const [[w, h]] = pageSizes(await cal.calendarPdf('calendar', await art(WALL), WALL, { lang: 'ar', year: 2027 }));
  near(w, (WALL.widthIn + 0.16) * 72, 'card width');
  near(h, (WALL.heightIn + 0.16) * 72, 'card height');
});

test('options: crop marks add a margin, the year defaults from the order date, holidays and 13 artworks build', async () => {
  const png = await art(DESK);
  const marked = pageSizes(await cal.calendarPdf('deskcalendar', png, DESK, { lang: 'ar', year: 2028, marks: true, slug: 'A-1001 · Desk Calendar', holidays: true }));
  assert.equal(marked.length, 13);
  near(marked[0][0], (DESK.widthIn * 2 + 0.16 + 0.8) * 72, 'width with the marks margin');
  const byDate = await cal.calendarPdf('deskcalendar', new Array(13).fill(png), DESK, { lang: 'en', orderDate: new Date('2026-11-28T10:00:00Z') });
  assert.match(byDate.toString('latin1'), /Calendar 2027/);
  await assert.rejects(cal.calendarPdf('poster', png, DESK));
  await assert.rejects(cal.calendarPdf('calendar', null, WALL));
});
