'use strict';
/*
 * Egypt's official holidays for the printed calendars (src/calendar-grid.js). Owner, 28 Nov 2026: all official
 * holidays are shown on the month sheets, with their names.
 *
 *   FIXED            the national days with the same Gregorian date every year
 *   MOVING[year]     the holidays that move, ENTERED BY HAND for each year (see the table below)
 *   holidaysFor(y)   both together, multi-day holidays expanded into single days
 *   orthodoxEaster   Coptic Easter (computed; Sham El-Nessim is the Monday after it)
 *
 * Arabic names use Arabic-Indic digits, English names Latin ones, as the rest of a sheet.
 */

/** The day off is sometimes moved to a Thursday by a cabinet decision; the date itself does not move. */
const FIXED = [
  { month: 1, day: 7, ar: 'عيد الميلاد المجيد', en: 'Coptic Christmas' },
  { month: 1, day: 25, ar: 'عيد الشرطة وثورة ٢٥ يناير', en: 'Police Day and 25 January Revolution' },
  { month: 4, day: 25, ar: 'عيد تحرير سيناء', en: 'Sinai Liberation Day' },
  { month: 5, day: 1, ar: 'عيد العمال', en: 'Labour Day' },
  { month: 6, day: 30, ar: 'ثورة ٣٠ يونيو', en: '30 June Revolution' },
  { month: 7, day: 23, ar: 'ثورة ٢٣ يوليو', en: '23 July Revolution' },
  { month: 10, day: 6, ar: 'عيد القوات المسلحة', en: 'Armed Forces Day' },
];

/*
 * ======================================================================================================
 *  THE MOVING HOLIDAYS — ENTERED BY HAND, ONE LIST PER YEAR. READ THIS BEFORE SELLING A NEW YEAR.
 * ======================================================================================================
 *  - The Islamic holidays follow the moon. The dates here come from astronomical forecasts and unofficial
 *    calendar sites, which disagree by a day. Every such entry is `provisional: true`: it is printed with a
 *    "*" and the footnote "subject to moon sighting".
 *  - REPLACE THEM WITH THE OFFICIALLY ANNOUNCED DATES (Dar al-Ifta / the cabinet's decisions) as soon as they
 *    are known, and set `provisional: false` for the ones that are then certain.
 *  - 2027 below is NOT YET CONFIRMED BY THE OWNER. He confirms the dates before calendars for 2027 go live.
 *  - To add a year: add `2028: [ ... ]` with the same holidays. `day` is the first day, `days` how many days
 *    the holiday lasts (default 1). Sham El-Nessim is the Monday after Coptic Easter: take it from
 *    orthodoxEaster(year) (the test checks it); it is not provisional.
 *  - A year that is not in this table shows only the FIXED days, and holidaysFor(year).complete is false:
 *    do not sell that year as a calendar "with all holidays" before its list is entered.
 * ======================================================================================================
 */
const MOVING = {
  2027: [
    { month: 3, day: 9, days: 3, ar: 'عيد الفطر', en: 'Eid al-Fitr', provisional: true },
    { month: 5, day: 3, ar: 'شم النسيم', en: 'Sham El-Nessim', provisional: false },
    { month: 5, day: 15, ar: 'وقفة عرفات', en: 'Arafat Day', provisional: true },
    { month: 5, day: 16, days: 4, ar: 'عيد الأضحى', en: 'Eid al-Adha', provisional: true },
    { month: 6, day: 6, ar: 'رأس السنة الهجرية', en: 'Islamic New Year', provisional: true },
    { month: 8, day: 15, ar: 'المولد النبوي', en: "Prophet's Birthday", provisional: true },
  ],
};

const leap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const monthDays = (y, m) => [31, leap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
/** The date `n` days after a date of the same year (stops at 31 December). */
function addDays(year, month, day, n) {
  let m = month;
  let d = day + n;
  while (m < 12 && d > monthDays(year, m)) { d -= monthDays(year, m); m += 1; }
  return d > monthDays(year, m) ? null : { month: m, day: d };
}

/**
 * Orthodox (Coptic) Easter Sunday as a Gregorian date { month, day }: Meeus's Julian computus, then the
 * difference between the Julian and the Gregorian calendar (13 days from 1900 to 2099).
 */
function orthodoxEaster(year) {
  const a = year % 4;
  const b = year % 7;
  const c = year % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const jMonth = Math.floor((d + e + 114) / 31); // 3 = March, 4 = April (Julian calendar)
  const jDay = ((d + e + 114) % 31) + 1;
  const shift = Math.floor(year / 100) - Math.floor(year / 400) - 2;
  let month = jMonth;
  let day = jDay + shift;
  while (day > monthDays(year, month)) { day -= monthDays(year, month); month += 1; }
  return { month, day };
}

/** Sham El-Nessim: the Monday after Coptic Easter. */
function shamElNessim(year) {
  const e = orthodoxEaster(year);
  return addDays(year, e.month, e.day, 1);
}

/**
 * The holidays of a year.
 *   complete  true when the year's moving holidays are entered (MOVING[year]); false = the fixed days only
 *   list      every holiday once, in date order: { month, day, days, ar, en, provisional }
 *   days      one entry per day off, in date order: { month, day, ar, en, provisional }
 */
function holidaysFor(year) {
  const moving = Object.hasOwn(MOVING, year) ? MOVING[year] : null;
  const list = [...FIXED, ...(moving || [])]
    .map((h) => ({ month: h.month, day: h.day, days: h.days || 1, ar: h.ar, en: h.en, provisional: !!h.provisional }))
    .sort((p, q) => p.month - q.month || p.day - q.day);
  const days = [];
  for (const h of list) {
    for (let i = 0; i < h.days; i++) {
      const at = addDays(year, h.month, h.day, i);
      if (at) days.push({ ...at, ar: h.ar, en: h.en, provisional: h.provisional });
    }
  }
  days.sort((p, q) => p.month - q.month || p.day - q.day);
  return { year, complete: Boolean(moving), list, days };
}

module.exports = { FIXED, MOVING, holidaysFor, orthodoxEaster, shamElNessim };
