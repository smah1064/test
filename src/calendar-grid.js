'use strict';
/*
 * Month grids for the two calendar products, so the printer receives complete pages (owner, 28 Nov 2026:
 * "the site adds the months"). Before this module the print file was only the customer's artwork.
 *
 * What the products are (src/products.js, their descriptions and mockup drawings):
 *
 *   calendar      Wall calendar. An A3 card (29.7 × 42 cm) printed with the customer's design all over, and a PAD OF
 *                 12 MONTH SHEETS stapled on its lower half. The pad is separate paper: in the mockup (WALL_CAL_PAD)
 *                 it is 244/290 of the card's width and 184/410.1 of its height = 25 × 18.8 cm, landscape.
 *                 Complete pages = 13: page 1 the card (the artwork, exactly as printPdf makes it), pages 2–13 the
 *                 twelve pad sheets (25 × 18.8 cm), one month each.
 *
 *   deskcalendar  Desk calendar (tent). 13 A5 landscape sheets (21 × 14.8 cm): a cover and 12 months, wire-bound on
 *                 the top edge. The customer's design (one A6 side, 10.5 × 14.8 cm) is on the LEFT half of every
 *                 sheet, the month on the RIGHT half.
 *                 Complete pages = 13, all 21 × 14.8 cm: page 1 the cover (design + the year), pages 2–13 the months.
 *
 * Both descriptions promise the months in "Arabic and English", so every month sheet carries both languages. The
 * design's language (`lang`) only chooses which one leads: the week's first day, the direction of the columns and
 * the digits.
 *
 *   ar  week starts Saturday, columns run right to left, Arabic-Indic digits (١٢٣)
 *   en  week starts Sunday,   columns run left to right, Latin digits
 *
 * (Egyptian printed calendars: the Arabic ones start the week on Saturday with Friday last, English ones on Sunday.
 * Friday and Saturday are the weekend; both can be overridden with `weekStart` / `weekend`.)
 *
 * Text: vector, never pictures. pdfkit embeds the TrueType copies of Cairo in src/book-fonts (the WOFF2 web fonts
 * fail in its subsetter, see src/calibration-card.js). pdfkit's fontkit joins Arabic letters and lays a word out
 * right to left, but it knows nothing about bidi: it reverses numbers and drops the order of mixed text. So text is
 * split into runs here: each Arabic word is drawn on its own, digits one by one from left to right, Latin with the
 * Latin font, and the runs are placed in visual order by this module.
 *
 * Colours are DeviceCMYK: text is 100% K only (no rich black, so small text cannot mis-register).
 *
 * Holidays (src/calendar-holidays.js): on by default. Every official holiday of the year is drawn in the accent
 * colour with a dot, and named in a small legend under the month, in both languages. Holidays that follow the moon
 * are entered by hand per year and marked "*" (subject to moon sighting) while they are provisional. A year whose
 * moving holidays are not entered yet shows the fixed national days only. `holidays: false` switches all of it off.
 */
const path = require('path');
const PDFDocument = require('pdfkit');
const { drawSlug } = require('./pdf-slug');
const holidayData = require('./calendar-holidays');

const PT = 72;
const CM = PT / 2.54;
const FONT_DIR = path.join(__dirname, 'book-fonts');
const FONTS = {
  ar: { 400: path.join(FONT_DIR, 'cairo-arabic-400-normal.ttf'), 700: path.join(FONT_DIR, 'cairo-arabic-700-normal.ttf') },
  en: { 400: path.join(FONT_DIR, 'cairo-latin-400-normal.ttf'), 700: path.join(FONT_DIR, 'cairo-latin-700-normal.ttf') },
};
// Cairo's capital / digit height, as a part of the font size (used to centre a line on its middle).
const CAP = 0.7;

// ---------- Names ----------
// Gregorian month names as used in Egypt (not the Levantine كانون الثاني…).
const MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// Weekdays by JavaScript's number: 0 = Sunday … 6 = Saturday.
const WEEKDAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAYS_EN_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const FRIDAY = 5;
const SATURDAY = 6;

// The fixed national days (kept under this name for callers; the table lives in src/calendar-holidays.js).
const FIXED_HOLIDAYS_EG = holidayData.FIXED;

// ---------- Dates (pure) ----------
const normLang = (lang) => (lang === 'en' ? 'en' : 'ar');

function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** Days in a month (month 1–12). */
function daysInMonth(year, month) {
  return [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
}

/** Weekday of a Gregorian date, 0 = Sunday … 6 = Saturday (Sakamoto's method; no Date, so no time zones). */
function weekdayOf(year, month, day) {
  const t = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4];
  const y = month < 3 ? year - 1 : year;
  return (((y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) + t[month - 1] + day) % 7) + 7) % 7;
}

/**
 * The two years to offer for a calendar ordered on `date` (by the date in Cairo), the default first:
 * January–August [this year, next year], September–December [next year, the one after].
 */
function yearChoices(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Cairo', year: 'numeric', month: 'numeric' }).formatToParts(d);
  const y = Number(parts.find((p) => p.type === 'year').value);
  const m = Number(parts.find((p) => p.type === 'month').value);
  return m >= 9 ? [y + 1, y + 2] : [y, y + 1];
}

/** The year used when the customer's choice is missing: the first of yearChoices(). */
function defaultYear(orderDate = new Date()) {
  return yearChoices(orderDate)[0];
}

/** First day of the week: Saturday (6) for Arabic, Sunday (0) for English. */
function weekStart(lang) {
  return normLang(lang) === 'ar' ? SATURDAY : 0;
}

/** The seven weekday numbers in reading order (for Arabic the first one is the right-hand column). */
function weekdayOrder(lang, start = weekStart(lang)) {
  return Array.from({ length: 7 }, (_, i) => (start + i) % 7);
}

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
/** A whole number in the language's digits: Arabic-Indic for Arabic, Latin for English. */
function formatNumber(n, lang) {
  const s = String(Math.trunc(n));
  return normLang(lang) === 'ar' ? s.replace(/\d/g, (d) => AR_DIGITS[d]) : s;
}

/**
 * One month.
 *   weeks: rows of 7 cells in reading order (see weekdayOrder); a cell is null outside the month, or
 *          { day, weekday, friday, weekend, holiday? }; holiday is { ar, en, provisional }.
 *   holidays: the month's legend, in date order: { from, to, ar, en, provisional } (a holiday of several days is
 *          one entry; one that crosses into the next month has an entry in each).
 *   holidaysComplete: whether the year's moving holidays are entered (see src/calendar-holidays.js).
 * `holidays: false` leaves the holidays out.
 */
function monthData(year, month, lang = 'ar', { weekStart: start = weekStart(lang), weekend = [FRIDAY, SATURDAY], holidays = true } = {}) {
  if (!Number.isInteger(year) || year < 1583 || year > 9999) throw new RangeError('calendar year out of range');
  if (!Number.isInteger(month) || month < 1 || month > 12) throw new RangeError('calendar month out of range');
  const l = normLang(lang);
  const days = daysInMonth(year, month);
  const firstWeekday = weekdayOf(year, month, 1);
  const lead = (firstWeekday - start + 7) % 7;
  const yearHolidays = holidays ? holidayData.holidaysFor(year) : { complete: false, days: [] };
  // `holidays: 'certain'` (owner, 28 Nov 2026): only the days whose date is sure. The holidays that follow the moon
  // are forecasts until they are announced, and a calendar hangs on the wall all year.
  const offDays = yearHolidays.days.filter((h) => h.month === month && !(holidays === 'certain' && h.provisional));
  // The legend: consecutive days of the same holiday become one line.
  const legend = [];
  for (const h of offDays) {
    const open = legend.find((e) => e.ar === h.ar && e.to === h.day - 1);
    if (open) open.to = h.day;
    else legend.push({ from: h.day, to: h.day, ar: h.ar, en: h.en, provisional: h.provisional });
  }
  const weeks = [];
  for (let i = 0; i < lead + days; i++) {
    if (i % 7 === 0) weeks.push(new Array(7).fill(null));
    if (i < lead) continue;
    const day = i - lead + 1;
    const weekday = (firstWeekday + day - 1) % 7;
    const cell = { day, weekday, friday: weekday === FRIDAY, weekend: weekend.includes(weekday) };
    const h = offDays.find((x) => x.day === day);
    if (h) cell.holiday = { ar: h.ar, en: h.en, provisional: h.provisional };
    weeks[weeks.length - 1][i % 7] = cell;
  }
  return {
    year, month, lang: l, days, firstWeekday, weekStart: start,
    name: { ar: MONTHS_AR[month - 1], en: MONTHS_EN[month - 1] },
    weekdays: weekdayOrder(l, start).map((wd) => ({ weekday: wd, ar: WEEKDAYS_AR[wd], en: WEEKDAYS_EN[wd], enShort: WEEKDAYS_EN_SHORT[wd], weekend: weekend.includes(wd) })),
    weeks,
    holidays: legend,
    holidaysComplete: yearHolidays.complete,
  };
}

/** The twelve months of a year. */
function yearData(year, lang = 'ar', opts = {}) {
  return Array.from({ length: 12 }, (_, i) => monthData(year, i + 1, lang, opts));
}

// ---------- Products ----------
// Accent colours (CMYK, percent), the ones the mockups show: orange-red for the wall pad, blue for the desk sheets.
const KINDS = {
  calendar: { kind: 'wall', accent: [0, 78, 95, 5] },
  deskcalendar: { kind: 'desk', accent: [85, 45, 0, 0] },
};
// The wall pad, as parts of the card (WALL_CAL_PAD in src/products.js: 244 × 184 on the 290 × 410.1 card).
const WALL_PAD = { w: 244 / 290, h: 184 / 410.1 };

/** 'wall' | 'desk' | null. */
function calendarKind(productId) {
  return Object.hasOwn(KINDS, productId) ? KINDS[productId].kind : null;
}

const roundMm = (inches) => Math.round(inches * 25.4) / 25.4;

/**
 * The pages of a finished calendar, in order, with their trim sizes in inches.
 *   wall: [{ role: 'card' }, { role: 'month', month: 1 } … 12]   (card = the side's size, months = the pad sheets)
 *   desk: [{ role: 'cover' }, { role: 'month', month: 1 } … 12]  (all twice the side's width: design half + month half)
 */
function calendarPages(productId, side) {
  const kind = calendarKind(productId);
  if (!kind) throw new Error(`not a calendar product: ${productId}`);
  const months = (size) => Array.from({ length: 12 }, (_, i) => ({ role: 'month', month: i + 1, ...size }));
  if (kind === 'wall') {
    const pad = { widthIn: roundMm(side.widthIn * WALL_PAD.w), heightIn: roundMm(side.heightIn * WALL_PAD.h) };
    return [{ role: 'card', widthIn: side.widthIn, heightIn: side.heightIn }, ...months(pad)];
  }
  const sheet = { widthIn: side.widthIn * 2, heightIn: side.heightIn };
  return [{ role: 'cover', ...sheet }, ...months(sheet)];
}

// ---------- Text (vector, bidi by hand) ----------
const K100 = [0, 0, 0, 100];
const WHITE = [0, 0, 0, 0];
const GREY_TEXT = [0, 0, 0, 60];
const GREY_LINE = [0, 0, 0, 22];

const AR_LETTER = /[؀-ٟٮ-ۿ]/;
const AR_DIGIT = /[٠-٩]/;

// Marks with no direction of their own (the dash of a range, the footnote star): in a right-to-left line they are
// placed like a word, so "٩–١١" reads from the right (9 first) and the star comes after (left of) the name.
const NEUTRAL = /[–*]/;

/** Split text into runs: Arabic words, Arabic-Indic digits (one run per digit), spaces, neutral marks, Latin. */
function textRuns(str) {
  const runs = [];
  for (const ch of String(str)) {
    const type = ch === ' ' ? 'space' : NEUTRAL.test(ch) ? 'mark' : AR_DIGIT.test(ch) ? 'digit' : AR_LETTER.test(ch) ? 'ar' : 'latin';
    const last = runs[runs.length - 1];
    if (last && last.type === type && type !== 'digit' && type !== 'space' && type !== 'mark') last.text += ch;
    else runs.push({ type, text: ch });
  }
  return runs;
}

function setFont(doc, run, size, weight) {
  doc.font(FONTS[run.type === 'ar' || run.type === 'digit' ? 'ar' : 'en'][weight]).fontSize(size);
}

function measureRuns(doc, runs, size, weight) {
  let w = 0;
  for (const r of runs) {
    setFont(doc, r, size, weight);
    r.w = doc.widthOfString(r.text);
    w += r.w;
  }
  return w;
}

/** Width of a line of text (any mix of Arabic, digits and Latin) in points. */
function textWidth(doc, str, size, weight = 700) {
  return measureRuns(doc, textRuns(str), size, weight);
}

/**
 * Draw one line of text. `x` is the left edge, the centre or the right edge (align: 'left' | 'center' | 'right'),
 * `yMid` the middle of the capitals / digits. A line with Arabic letters is laid out right to left; numbers inside
 * it keep their own left-to-right order. `dir` ('rtl' | 'ltr') overrides the direction found from the text.
 */
function drawText(doc, str, x, yMid, { size, weight = 700, color = K100, align = 'center', dir } = {}) {
  const runs = textRuns(str);
  const total = measureRuns(doc, runs, size, weight);
  const left = align === 'left' ? x : align === 'right' ? x - total : x - total / 2;
  const rtl = dir ? dir === 'rtl' : runs.some((r) => r.type === 'ar' || r.type === 'digit');
  // Visual order, left to right. In a right-to-left line the runs are reversed, but a number's digits (and a Latin
  // word after it) stay in their own order: reverse each such group back.
  let visual = runs;
  if (rtl) {
    visual = [];
    let group = [];
    const flush = () => { visual.unshift(...group); group = []; };
    for (const r of runs) {
      if (r.type === 'ar' || r.type === 'space' || r.type === 'mark') { flush(); visual.unshift(r); } else group.push(r);
    }
    flush();
  }
  const baseline = yMid + (size * CAP) / 2;
  let cx = left;
  doc.fillColor(color);
  for (const r of visual) {
    if (r.type !== 'space') {
      setFont(doc, r, size, weight);
      doc.text(r.text, cx, baseline, { lineBreak: false, baseline: 'alphabetic' });
    }
    cx += r.w;
  }
  return total;
}

/** The largest size (up to `size`) at which every one of `strings` fits in `maxW`. */
function fitSize(doc, strings, size, maxW, weight = 700) {
  let widest = 0;
  for (const s of strings) widest = Math.max(widest, textWidth(doc, s, size, weight));
  return widest > maxW ? (size * maxW) / widest : size;
}

// ---------- Drawing ----------
/**
 * Draw one month into a region of a pdfkit page (points, origin top-left).
 *   month:  monthData(...)
 *   region: { x, y, w, h }
 *   accent: CMYK colour of the title bar and of the weekend / holiday numbers
 * Layout (as the mockups show it): a coloured title bar with the month and year in both languages, a row of weekday
 * names (the leading language large, the other small under it), then the weeks, with hairlines between them, then
 * the legend of the month's holidays (see holidayLegend). The weeks give up the room the legend needs.
 *   legendLines: size the day numbers as if the legend had this many lines (calendarPdf passes the year's longest
 *                legend, so the numbers are the same size on all twelve sheets).
 */
function drawMonth(doc, month, region, { accent = KINDS.calendar.accent, legendLines } = {}) {
  const { x, y, w, h } = region;
  const ar = month.lang === 'ar';
  const other = ar ? 'en' : 'ar';
  const lead = ar ? 'ar' : 'en';
  const cellW = w / 7;
  // Column i of the reading order: from the right for Arabic.
  const colX = (i) => (ar ? x + w - (i + 1) * cellW : x + i * cellW);
  doc.save();

  // Title bar.
  const barH = h * 0.15;
  doc.rect(x, y, w, barH).fill(accent);
  const pad = Math.min(cellW * 0.35, barH * 0.6);
  const titles = { ar: `${month.name.ar} ${formatNumber(month.year, 'ar')}`, en: `${month.name.en} ${month.year}` };
  const titleSize = fitSize(doc, [titles.ar, titles.en], barH * 0.48, (w - 3 * pad) / 2);
  drawText(doc, titles.en, x + pad, y + barH / 2, { size: titleSize, color: WHITE, align: 'left' });
  drawText(doc, titles.ar, x + w - pad, y + barH / 2, { size: titleSize, color: WHITE, align: 'right' });

  // Weekday names.
  const headY = y + barH;
  const headH = h * 0.13;
  const names = (l) => month.weekdays.map((d) => d[l]);
  // English names in full where they fit at a readable size, else Sun, Mon…
  const enWanted = lead === 'en' ? headH * 0.34 : headH * 0.22;
  const fullEn = fitSize(doc, names('en'), enWanted, cellW * 0.88, lead === 'en' ? 700 : 400) >= enWanted * 0.85;
  const enNames = fullEn ? names('en') : names('enShort');
  const byLang = { ar: names('ar'), en: enNames };
  const leadSize = fitSize(doc, byLang[lead], headH * 0.34, cellW * 0.88);
  const otherSize = fitSize(doc, byLang[other], Math.min(headH * 0.22, leadSize * 0.72), cellW * 0.88, 400);
  month.weekdays.forEach((d, i) => {
    const cx = colX(i) + cellW / 2;
    drawText(doc, byLang[lead][i], cx, headY + headH * 0.4, { size: leadSize, color: d.weekend ? accent : K100 });
    drawText(doc, byLang[other][i], cx, headY + headH * 0.76, { size: otherSize, weight: 400, color: d.weekend ? accent : GREY_TEXT });
  });

  // Weeks.
  const gridY = headY + headH;
  const legend = holidayLegend(doc, month, w, h);
  const gridH = h - barH - headH - legend.height;
  const rows = month.weeks.length;
  const rowH = gridH / rows;
  // One number size for every month of the year: sized for six rows (the most a month can need) and for the
  // year's longest legend.
  const smallest = h - barH - headH - legend.heightOf(Math.max(legend.lines.length + (legend.note ? 1 : 0), legendLines || 0));
  const numSize = Math.min((smallest / 6) * 0.56, cellW * 0.5);
  doc.lineWidth(0.5).strokeColor(GREY_LINE);
  for (let r = 0; r <= rows; r++) doc.moveTo(x, gridY + r * rowH).lineTo(x + w, gridY + r * rowH).stroke();
  month.weeks.forEach((week, r) => {
    week.forEach((cell, i) => {
      if (!cell) return;
      const red = cell.weekend || cell.holiday;
      drawText(doc, formatNumber(cell.day, month.lang), colX(i) + cellW / 2, gridY + (r + 0.5) * rowH, { size: numSize, color: red ? accent : K100 });
      // A holiday that is not on a weekend also gets a small dot, so it is not taken for a weekend.
      if (cell.holiday) doc.circle(colX(i) + cellW / 2, gridY + (r + 0.5) * rowH + numSize * 0.62, Math.max(0.8, numSize * 0.07)).fill(accent);
    });
  });

  // Holiday legend: English on the left, Arabic on the right, like the title bar.
  let ly = gridY + gridH + legend.gap + legend.pitch / 2;
  for (const line of legend.lines) {
    drawText(doc, line.en, x, ly, { size: legend.size, weight: 400, color: K100, align: 'left', dir: 'ltr' });
    drawText(doc, line.ar, x + w, ly, { size: legend.size, weight: 400, color: K100, align: 'right', dir: 'rtl' });
    ly += legend.pitch;
  }
  if (legend.note) {
    drawText(doc, legend.note.en, x, ly, { size: legend.size * 0.85, weight: 400, color: GREY_TEXT, align: 'left', dir: 'ltr' });
    drawText(doc, legend.note.ar, x + w, ly, { size: legend.size * 0.85, weight: 400, color: GREY_TEXT, align: 'right', dir: 'rtl' });
  }
  doc.restore();
}

const NOTE = { ar: '* حسب الرؤية', en: '* subject to moon sighting' };

/** A month's legend lines as text: { ar: '٩–١١ عيد الفطر*', en: '9–11 Eid al-Fitr*' }, in date order. */
function legendLines(month) {
  return (month.holidays || []).map((e) => {
    const range = (l) => (e.to > e.from ? `${formatNumber(e.from, l)}–${formatNumber(e.to, l)}` : formatNumber(e.from, l));
    const star = e.provisional ? '*' : '';
    return { ar: `${range('ar')} ${e.ar}${star}`, en: `${range('en')} ${e.en}${star}`, provisional: e.provisional };
  });
}

/**
 * The legend under a month drawn `w` wide in a region `h` high: its lines, type size and height (0 with no
 * holidays). One line per holiday, a footnote line when any of them is provisional. The type shrinks until the
 * English and the Arabic of every line fit side by side.
 */
function holidayLegend(doc, month, w, h) {
  const lines = legendLines(month);
  const note = lines.some((l) => l.provisional) ? NOTE : null;
  let size = Math.max(6.5, Math.min(12, h * 0.024));
  for (const l of lines) {
    const need = textWidth(doc, l.en, size, 400) + textWidth(doc, l.ar, size, 400) + size * 2;
    if (need > w) size *= w / need;
  }
  const pitch = size * 1.5;
  const gap = size * 0.9;
  const heightOf = (n) => (n ? gap + n * pitch : 0);
  return { lines, note, size, pitch, gap, heightOf, height: heightOf(lines.length + (note ? 1 : 0)) };
}

/** The desk calendar's cover half: the year, in both digit sets. */
function drawCoverYear(doc, year, lang, region, { accent = KINDS.deskcalendar.accent } = {}) {
  const { x, y, w, h } = region;
  const lead = normLang(lang);
  const other = lead === 'ar' ? 'en' : 'ar';
  const big = fitSize(doc, [formatNumber(year, lead)], h * 0.3, w * 0.8);
  doc.save();
  drawText(doc, formatNumber(year, lead), x + w / 2, y + h * 0.44, { size: big, color: K100 });
  doc.rect(x + w * 0.38, y + h * 0.44 + big * 0.62, w * 0.24, Math.max(1.5, big * 0.035)).fill(accent);
  drawText(doc, formatNumber(year, other), x + w / 2, y + h * 0.44 + big * 1.0, { size: big * 0.36, color: accent });
  doc.restore();
}

// ---------- The finished PDF ----------
/** A new page: trim + bleed (+ a margin with crop marks), boxes set as printfiles.printPdf sets them. */
function addPage(doc, trimW, trimH, b, m, slug) {
  const W = trimW + 2 * b + 2 * m;
  const H = trimH + 2 * b + 2 * m;
  doc.addPage({ size: [W, H], margin: 0 });
  doc.page.dictionary.data.BleedBox = [m, m, W - m, H - m];
  doc.page.dictionary.data.TrimBox = [m + b, m + b, W - m - b, H - m - b];
  doc.page.dictionary.data.ArtBox = [m + b, m + b, W - m - b, H - m - b];
  return {
    W, H, x0: m + b, y0: m + b, trimW, trimH,
    marks() {
      if (!m) return;
      const len = 0.25 * PT;
      const gap = Math.max(b, 0.0625 * PT) + 2;
      doc.save().lineWidth(0.25).strokeColor(K100);
      for (const [x, sx] of [[m + b, -1], [W - m - b, 1]]) {
        for (const [y, sy] of [[m + b, -1], [H - m - b, 1]]) {
          doc.moveTo(x + sx * gap, y).lineTo(x + sx * (gap + len), y).stroke();
          doc.moveTo(x, y + sy * gap).lineTo(x, y + sy * (gap + len)).stroke();
        }
      }
      if (slug) drawSlug(doc, slug, { W, H, m, b }, K100);
      doc.restore();
    },
  };
}

/**
 * The finished print PDF of a calendar.
 *
 *   productId  'calendar' | 'deskcalendar'
 *   art        the customer's print PNG (trim + bleed, as the editor uploads it) or an array of them
 *              (desk calendar: one for every sheet, or 13 in page order; a shorter list repeats)
 *   side       { widthIn, heightIn, bleedIn } of the product's printed side
 *   opts       lang ('ar' | 'en'), year (default: the year after `orderDate`, Cairo time), orderDate,
 *              weekStart, weekend, holidays (default true; false = none), marks (crop marks), title, slug
 *
 * Returns Promise<Buffer>: 13 pages, see calendarPages().
 */
function calendarPdf(productId, art, side, opts = {}) {
  const spec = KINDS[productId];
  if (!spec) return Promise.reject(new Error(`not a calendar product: ${productId}`));
  const arts = (Array.isArray(art) ? art : [art]).filter(Boolean);
  if (!arts.length) return Promise.reject(new Error('calendar artwork missing'));
  const lang = normLang(opts.lang);
  // The customer's chosen year wins; the default (see yearChoices) is only for an order without one.
  const chosen = Number(opts.year);
  const year = Number.isInteger(chosen) && chosen >= 1583 && chosen <= 9999 ? chosen : defaultYear(opts.orderDate);
  const dataOpts = { holidays: opts.holidays === false ? false : opts.holidays === 'certain' ? 'certain' : true };
  if (opts.weekStart !== undefined) dataOpts.weekStart = opts.weekStart;
  if (opts.weekend) dataOpts.weekend = opts.weekend;
  const months = yearData(year, lang, dataOpts);
  const longest = Math.max(...months.map((mo) => mo.holidays.length + (mo.holidays.some((e) => e.provisional) ? 1 : 0)));
  const pages = calendarPages(productId, side);
  const b = (side.bleedIn || 0) * PT;
  const m = opts.marks ? 0.4 * PT : 0;
  const accent = opts.accent || spec.accent;

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ autoFirstPage: false, margin: 0, info: { Title: opts.title || `Calendar ${year}`, Creator: 'ebda3' } });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    try {
      // Each design opened once and drawn on every page: pdfkit caches only images it opened (openImage), so a Buffer
      // passed to doc.image() was stored again on each of the 13 desk pages (Code check #210).
      const pics = arts.map((a) => doc.openImage(a));
      pages.forEach((p, i) => {
        const label = p.role === 'month' ? `${MONTHS_EN[p.month - 1]} ${year}` : p.role;
        const pg = addPage(doc, p.widthIn * PT, p.heightIn * PT, b, m, [opts.slug, `${i + 1}/${pages.length} ${label}`].filter(Boolean).join(' · '));
        if (spec.kind === 'wall') {
          if (p.role === 'card') {
            doc.image(pics[0], m, m, { width: pg.trimW + 2 * b, height: pg.trimH + 2 * b });
          } else {
            // A pad sheet: white paper; room at the top for the staples and the glued head.
            const mx = 0.8 * CM;
            drawMonth(doc, months[p.month - 1], { x: pg.x0 + mx, y: pg.y0 + 1.5 * CM, w: pg.trimW - 2 * mx, h: pg.trimH - 1.5 * CM - 0.8 * CM }, { accent, legendLines: longest });
          }
        } else {
          // Left half: the design, cut at the middle of the sheet (its right-hand bleed is not needed there).
          const halfW = pg.trimW / 2;
          doc.save().rect(m, m, b + halfW, pg.trimH + 2 * b).clip();
          doc.image(pics[i % pics.length], m, m, { width: halfW + 2 * b, height: pg.trimH + 2 * b });
          doc.restore();
          // Right half: room at the top for the wire binding.
          const region = { x: pg.x0 + halfW + 0.6 * CM, y: pg.y0 + 1.2 * CM, w: halfW - 0.6 * CM - 0.8 * CM, h: pg.trimH - 1.2 * CM - 0.8 * CM };
          if (p.role === 'cover') drawCoverYear(doc, year, lang, region, { accent });
          else drawMonth(doc, months[p.month - 1], region, { accent, legendLines: longest });
        }
        pg.marks();
      });
      doc.end();
    } catch (e) {
      reject(e);
    }
  });
}

module.exports = {
  MONTHS_AR, MONTHS_EN, WEEKDAYS_AR, WEEKDAYS_EN, WEEKDAYS_EN_SHORT, FIXED_HOLIDAYS_EG, WALL_PAD,
  isLeapYear, daysInMonth, weekdayOf, yearChoices, defaultYear, legendLines, holidayLegend, weekStart, weekdayOrder, formatNumber, monthData, yearData,
  calendarKind, calendarPages, textRuns, textWidth, drawText, drawMonth, drawCoverYear, calendarPdf,
};
