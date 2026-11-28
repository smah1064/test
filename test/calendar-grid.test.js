'use strict';
// The month grids of the wall and desk calendars (src/calendar-grid.js): the dates, the week order per language,
// and the finished 13-page print PDFs.
const test = require('node:test');
const assert = require('node:assert/strict');
const sharp = require('sharp');
const cal = require('../src/calendar-grid');
const hol = require('../src/calendar-holidays');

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

test('digits by language; the years offered follow the Cairo date', () => {
  assert.equal(cal.formatNumber(2027, 'ar'), '٢٠٢٧');
  assert.equal(cal.formatNumber(31, 'ar'), '٣١');
  assert.equal(cal.formatNumber(2027, 'en'), '2027');
  // January–August: this year first, then the next.
  assert.deepEqual(cal.yearChoices(new Date('2027-01-05T10:00:00Z')), [2027, 2028]);
  assert.deepEqual(cal.yearChoices('2027-08-31T12:00:00Z'), [2027, 2028]);
  // September–December: next year first, then the one after.
  assert.deepEqual(cal.yearChoices(new Date('2026-11-28T10:00:00Z')), [2027, 2028]);
  assert.deepEqual(cal.yearChoices(new Date('2027-09-01T12:00:00Z')), [2028, 2029]);
  // Cairo is ahead of UTC: 31 August 22:30 UTC is already September there, 31 December 22:30 UTC already January.
  assert.deepEqual(cal.yearChoices(new Date('2027-08-31T22:30:00Z')), [2028, 2029]);
  assert.deepEqual(cal.yearChoices(new Date('2026-12-31T21:30:00Z')), [2027, 2028], 'still 31 December in Cairo');
  assert.deepEqual(cal.yearChoices(new Date('2026-12-31T22:30:00Z')), [2027, 2028], '1 January 2027 in Cairo: the new year itself comes first');
  assert.deepEqual(cal.yearChoices(new Date('2027-12-31T22:30:00Z')), [2028, 2029]);
  assert.equal(cal.defaultYear(new Date('2026-11-28T10:00:00Z')), 2027);
  assert.equal(cal.defaultYear('2027-01-05T10:00:00Z'), 2027);
});

test('holidays: fixed and moving days together, multi-day holidays expanded', () => {
  const h = hol.holidaysFor(2027);
  assert.equal(h.complete, true);
  const of = (name) => h.days.filter((d) => d.en === name).map((d) => `${d.month}-${d.day}`);
  assert.deepEqual(of('Eid al-Fitr'), ['3-9', '3-10', '3-11']);
  assert.deepEqual(of('Eid al-Adha'), ['5-16', '5-17', '5-18', '5-19']);
  assert.deepEqual(of('Arafat Day'), ['5-15']);
  assert.deepEqual(of('Labour Day'), ['5-1']);
  assert.equal(h.days.length, hol.FIXED.length + 3 + 1 + 1 + 4 + 1 + 1);
  assert.deepEqual(h.days.map((d) => d.month * 100 + d.day), h.days.map((d) => d.month * 100 + d.day).sort((a, b) => a - b), 'in date order');
  // Everything that follows the moon is provisional; the fixed days and Sham El-Nessim are not.
  assert.deepEqual(h.list.filter((x) => x.provisional).map((x) => x.en), ['Eid al-Fitr', 'Arafat Day', 'Eid al-Adha', 'Islamic New Year', "Prophet's Birthday"]);
  assert.equal(cal.FIXED_HOLIDAYS_EG, hol.FIXED);
  // A holiday that runs over the end of a month continues in the next one.
  hol.MOVING[1999] = [{ month: 1, day: 30, days: 4, ar: 'تجربة', en: 'Test', provisional: true }];
  try {
    assert.deepEqual(hol.holidaysFor(1999).days.filter((d) => d.en === 'Test').map((d) => `${d.month}-${d.day}`), ['1-30', '1-31', '2-1', '2-2']);
    assert.deepEqual(cal.monthData(1999, 2).holidays, [{ from: 1, to: 2, ar: 'تجربة', en: 'Test', provisional: true }]);
  } finally { delete hol.MOVING[1999]; }
});

test('Coptic Easter is computed: 2 May 2027, and Sham El-Nessim is the Monday after', () => {
  assert.deepEqual(hol.orthodoxEaster(2027), { month: 5, day: 2 });
  // Known Orthodox Easter dates.
  assert.deepEqual(hol.orthodoxEaster(2024), { month: 5, day: 5 });
  assert.deepEqual(hol.orthodoxEaster(2025), { month: 4, day: 20 });
  assert.deepEqual(hol.orthodoxEaster(2026), { month: 4, day: 12 });
  assert.deepEqual(hol.orthodoxEaster(2028), { month: 4, day: 16 });
  for (let y = 2024; y <= 2040; y++) {
    const e = hol.orthodoxEaster(y);
    assert.equal(cal.weekdayOf(y, e.month, e.day), 0, `Easter ${y} is a Sunday`);
    const s = hol.shamElNessim(y);
    assert.equal(cal.weekdayOf(y, s.month, s.day), 1, `Sham El-Nessim ${y} is a Monday`);
  }
  assert.deepEqual(hol.shamElNessim(2027), { month: 5, day: 3 });
  // Every entered year's Sham El-Nessim agrees with the computus.
  for (const [y, list] of Object.entries(hol.MOVING)) {
    const s = list.find((x) => x.en === 'Sham El-Nessim');
    assert.ok(s && !s.provisional, `${y} has Sham El-Nessim`);
    assert.deepEqual({ month: s.month, day: s.day }, hol.shamElNessim(Number(y)));
  }
});

test('a year whose moving holidays are not entered shows the fixed days only and is not complete', () => {
  const h = hol.holidaysFor(2031);
  assert.equal(h.complete, false);
  assert.deepEqual(h.days.map((d) => `${d.month}-${d.day}`), hol.FIXED.map((x) => `${x.month}-${x.day}`));
  assert.ok(h.days.every((d) => !d.provisional));
  assert.equal(cal.monthData(2031, 3).holidaysComplete, false);
  assert.deepEqual(cal.monthData(2031, 3).holidays, []);
  assert.equal(cal.monthData(2027, 3).holidaysComplete, true);
});

test('holidays on the month: on by default, named in the legend, off with holidays: false', () => {
  const mar = cal.monthData(2027, 3, 'ar');
  assert.deepEqual(cells(mar).filter((c) => c.holiday).map((c) => c.day), [9, 10, 11]);
  assert.deepEqual(mar.holidays, [{ from: 9, to: 11, ar: 'عيد الفطر', en: 'Eid al-Fitr', provisional: true }]);
  assert.deepEqual(cal.legendLines(mar), [{ ar: '٩–١١ عيد الفطر*', en: '9–11 Eid al-Fitr*', provisional: true }]);
  // May 2027, the busiest month. 1 May is a Saturday and 15 May too: they are in the legend all the same.
  const may = cal.monthData(2027, 5, 'en');
  assert.deepEqual(cal.legendLines(may).map((l) => l.en), ['1 Labour Day', '3 Sham El-Nessim', '15 Arafat Day*', '16–19 Eid al-Adha*']);
  assert.deepEqual(cal.legendLines(may).map((l) => l.ar), ['١ عيد العمال', '٣ شم النسيم', '١٥ وقفة عرفات*', '١٦–١٩ عيد الأضحى*']);
  assert.equal(cells(may).find((c) => c.day === 1).weekend, true);
  assert.ok(cells(may).find((c) => c.day === 1).holiday);
  assert.deepEqual(cells(may).filter((c) => c.holiday).map((c) => c.day), [1, 3, 15, 16, 17, 18, 19]);
  assert.deepEqual(cells(cal.monthData(2027, 1)).filter((c) => c.holiday).map((c) => c.day), [7, 25]);
  // Off.
  const off = cal.monthData(2027, 5, 'ar', { holidays: false });
  assert.ok(cells(off).every((c) => !c.holiday));
  assert.deepEqual(off.holidays, []);
  assert.deepEqual(cal.legendLines(off), []);
});

test('in a right-to-left line a range reads from the right and the star follows the name', () => {
  const types = cal.textRuns('٩–١١ عيد الفطر*').map((r) => r.type);
  assert.deepEqual(types, ['digit', 'mark', 'digit', 'digit', 'space', 'ar', 'space', 'ar', 'mark']);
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

test('options: crop marks, the chosen year wins, holidays off, 13 artworks', async () => {
  const png = await art(DESK);
  const marked = pageSizes(await cal.calendarPdf('deskcalendar', png, DESK, { lang: 'ar', year: 2028, marks: true, slug: 'A-1001 · Desk Calendar' }));
  assert.equal(marked.length, 13);
  near(marked[0][0], (DESK.widthIn * 2 + 0.16 + 0.8) * 72, 'width with the marks margin');
  // The customer's year wins over the order date (also when it arrives as text from a product option).
  const order = new Date('2026-11-28T10:00:00Z');
  assert.match((await cal.calendarPdf('deskcalendar', png, DESK, { lang: 'en', year: 2028, orderDate: order })).toString('latin1'), /Calendar 2028/);
  assert.match((await cal.calendarPdf('deskcalendar', png, DESK, { lang: 'en', year: '2028', orderDate: order })).toString('latin1'), /Calendar 2028/);
  assert.match((await cal.calendarPdf('deskcalendar', new Array(13).fill(png), DESK, { lang: 'en', orderDate: order })).toString('latin1'), /Calendar 2027/);
  // Holidays off: still 13 pages, and a smaller file (no legend text).
  const on = await cal.calendarPdf('deskcalendar', png, DESK, { lang: 'ar', year: 2027 });
  const off = await cal.calendarPdf('deskcalendar', png, DESK, { lang: 'ar', year: 2027, holidays: false });
  assert.equal(pageSizes(off).length, 13);
  assert.ok(off.length < on.length, 'the legend is gone');
  await assert.rejects(cal.calendarPdf('poster', png, DESK));
  await assert.rejects(cal.calendarPdf('calendar', null, WALL));
});

test('the legend never runs into the weeks or off the sheet (May 2027, both products, both languages)', async () => {
  const PDFDocument = require('pdfkit');
  const doc = new PDFDocument({ autoFirstPage: false });
  doc.addPage({ size: [600, 600], margin: 0 });
  // The month regions calendarPdf uses, in points: the wall pad sheet and the desk sheet's right half.
  const cm = 72 / 2.54;
  const regions = { calendar: { w: 25 * cm - 1.6 * cm, h: 18.8 * cm - 2.3 * cm }, deskcalendar: { w: 10.5 * cm - 1.4 * cm, h: 14.8 * cm - 2 * cm } };
  for (const [id, r] of Object.entries(regions)) {
    for (const lang of ['ar', 'en']) {
      const may = cal.monthData(2027, 5, lang);
      const lg = cal.holidayLegend(doc, may, r.w, r.h);
      assert.equal(lg.lines.length, 4);
      assert.ok(lg.note, 'the footnote is there when a holiday is provisional');
      assert.ok(lg.size >= 6, `${id} ${lang}: legend type ${lg.size.toFixed(1)} pt is readable`);
      for (const l of lg.lines) assert.ok(cal.textWidth(doc, l.en, lg.size, 400) + cal.textWidth(doc, l.ar, lg.size, 400) < r.w, 'both languages fit side by side');
      const rowH = (r.h * (1 - 0.15 - 0.13) - lg.height) / 6;
      assert.ok(rowH >= 0.8 * cm, `${id} ${lang}: six rows of ${(rowH / cm).toFixed(2)} cm remain`);
      // No footnote without a provisional holiday; no legend at all in a month without holidays.
      assert.equal(cal.holidayLegend(doc, cal.monthData(2027, 1, lang), r.w, r.h).note, null);
      assert.equal(cal.holidayLegend(doc, cal.monthData(2027, 2, lang), r.w, r.h).height, 0);
    }
  }
  doc.end();
  const desk = await cal.calendarPdf('deskcalendar', await art(DESK), DESK, { lang: 'ar', year: 2027 });
  assert.equal(pageSizes(desk).length, 13);
});

// Owner, 28 Nov 2026: print the fixed holidays and leave out the ones that follow the moon (forecast dates).
test("holidays: 'certain' keeps the fixed and computed days and drops every provisional one", () => {
  const grid = require('../src/calendar-grid');
  const names = (opts) => Array.from({ length: 12 }, (_, i) => grid.monthData(2027, i + 1, 'en', opts).holidays).flat();
  const all = names({});
  const certain = names({ holidays: 'certain' });
  assert.ok(all.some((h) => h.provisional), 'the full list has forecast dates');
  assert.ok(certain.length > 0 && certain.every((h) => !h.provisional));
  assert.deepStrictEqual(certain.map((h) => h.en), all.filter((h) => !h.provisional).map((h) => h.en));
  for (const gone of ['Eid al-Fitr', 'Eid al-Adha', 'Islamic New Year', "Prophet's Birthday"]) assert.ok(!certain.some((h) => h.en === gone), gone);
  for (const kept of ['Coptic Christmas', 'Labour Day', 'Armed Forces Day']) assert.ok(certain.some((h) => h.en === kept), kept);
  assert.strictEqual(names({ holidays: false }).length, 0);
});
