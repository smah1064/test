'use strict';

/**
 * «التسويق» stage 5: occasions (docs/marketing/README.md §10; Management's approved picture m6, 1 Dec 2026, #139).
 *
 * An editable list (Management adds, changes and removes; the «التسويق» role sees it and uses its buttons): each
 * occasion has its name in both languages, its date, how many days before it the ads start, its products, and the
 * ready designs' category shown for it. A fixed-date occasion comes back every year on the same day; one that moves
 * («حسب الرؤية», Ramadan) waits for Management to type its next date. Until Management changes anything, the five
 * defaults below are shown (nothing is stored). Once a year of paid sales exists, each occasion also shows last year's
 * paid sales of its products over the same days.
 *
 *   GET    /api/admin/marketing/occasions        { today, occasions: [...], since }   (marketing.view)
 *   POST   /api/admin/marketing/occasions        a new one                           (Management)
 *   PUT    /api/admin/marketing/occasions/:id    changed                             (Management)
 *   DELETE /api/admin/marketing/occasions/:id    removed                             (Management)
 */
const crypto = require('crypto');
const express = require('express');
const marketing = require('./marketing');
const { cairoDay } = require('./analytics-store');

const DAY_MS = 864e5;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const ID_RE = /^[a-z0-9][a-z0-9_-]{0,39}$/i;
const MAX = 40;
/** The defaults (plan §10; the picture's dates). */
const DEFAULTS = [
  { id: 'new-year', name: { ar: 'الكريسماس ورأس السنة', en: 'Christmas & New Year' }, date: '2027-01-01', lead: 17, yearly: true, products: ['mug', 'hoodie', 'greetingcard', 'giftvouchers'], cat: '' },
  { id: 'coptic-christmas', name: { ar: 'عيد الميلاد', en: 'Coptic Christmas' }, date: '2027-01-07', lead: 14, yearly: true, products: ['mug', 'greetingcard', 'sign'], cat: '' },
  { id: 'ramadan', name: { ar: 'رمضان', en: 'Ramadan' }, date: '2027-02-08', approx: true, moon: true, lead: 14, yearly: false, products: ['ramadandecor', 'mug', 'tablecloth', 'prayermat'], cat: 'ramadan' },
  { id: 'valentine', name: { ar: 'عيد الحب', en: 'Valentine’s Day' }, date: '2027-02-14', lead: 14, yearly: true, products: ['couplemugs', 'cushion', 'mug'], cat: 'love' },
  { id: 'mothers-day', name: { ar: 'عيد الأم', en: 'Mother’s Day' }, date: '2027-03-21', lead: 14, yearly: true, products: ['mug', 'tshirt', 'greetingcard'], cat: 'family' },
  // Egypt's biggest printing seasons (#183, the UI/UX review of 2 Dec; Management: "Yes for all"). The two Eids move
  // with the moon; Sham el-Nessim with Coptic Easter (the day after); back to school and graduation come back every
  // year about the same time.
  { id: 'eid-al-fitr', name: { ar: 'عيد الفطر', en: 'Eid al-Fitr' }, date: '2027-03-10', approx: true, moon: true, lead: 21, yearly: false, products: ['mug', 'tshirt', 'greetingcard', 'eidenvelopes'], cat: 'eid' },
  { id: 'sham-el-nessim', name: { ar: 'شم النسيم', en: 'Sham el-Nessim' }, date: '2027-05-03', lead: 14, yearly: false, products: ['tshirt', 'mug'], cat: '' },
  { id: 'eid-al-adha', name: { ar: 'عيد الأضحى', en: 'Eid al-Adha' }, date: '2027-05-16', approx: true, moon: true, lead: 21, yearly: false, products: ['mug', 'greetingcard', 'sign'], cat: 'eid' },
  { id: 'graduation', name: { ar: 'موسم التخرج', en: 'Graduation' }, date: '2027-06-15', approx: true, lead: 14, yearly: true, products: ['tshirt', 'certificates', 'engrplaque'], cat: '' },
  { id: 'back-to-school', name: { ar: 'الرجوع للمدارس', en: 'Back to school' }, date: '2027-09-15', approx: true, lead: 21, yearly: true, products: ['namelabels', 'notebook', 'lunchbag', 'pencilcase', 'kidstee'], cat: '' },
];
/**
 * An occasion's kind (#183): `approx` (the date is about then: «حوالي»), `moon` (it moves with the moon sighting: «حسب
 * الرؤية»; never yearly), `yearly` (back every year on the same day). One kept before `moon` existed, approximate and
 * not yearly, was a moon one (Ramadan).
 */
const kindOf = (o) => {
  const moon = o.moon === true || (o.moon === undefined && o.approx === true && o.yearly !== true);
  return { approx: o.approx === true || moon, moon, yearly: !moon && o.yearly !== false };
};

const at = (day) => Date.parse(`${day}T12:00:00Z`);
const shift = (day, days) => new Date(at(day) + days * DAY_MS).toISOString().slice(0, 10);
const validDay = (d) => typeof d === 'string' && DAY_RE.test(d) && new Date(`${d}T12:00:00Z`).toISOString().slice(0, 10) === d;

/**
 * An occasion as shown on `today` (YYYY-MM-DD, Cairo): its next date (a yearly one moved to this year or the next once
 * passed), when the ads start, the days left, and `passed` for one that moves and whose date has gone by.
 */
function nextOf(o, today) {
  let date = o.date;
  if (kindOf(o).yearly) {
    let y = Number(today.slice(0, 4)) - 1;
    const md = o.date.slice(5);
    // (29 Feb comes back on 28 Feb in other years.)
    const on = (yy) => { const d = `${yy}-${md}`; return validDay(d) ? d : `${yy}-02-28`; };
    date = on(y);
    while (date < today) { y += 1; date = on(y); }
  }
  const days = Math.round((at(date) - at(today)) / DAY_MS);
  const start = shift(date, -o.lead);
  return { date, start, days, startIn: Math.round((at(start) - at(today)) / DAY_MS), passed: days < 0 };
}

/** What Management typed, cleaned: { fields } or { error }. */
function cleanOccasion(b, { products = new Set(), categories = new Set() } = {}) {
  const x = b && typeof b === 'object' ? b : {};
  const str = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f​-‏‪-‮⁠-⁩﻿]/g, '').trim().replace(/\s+/g, ' ').slice(0, n) : '');
  const name = { ar: str(x.name && x.name.ar, 60), en: str(x.name && x.name.en, 60) };
  if (!name.ar && !name.en) return { error: 'mkOccName' };
  if (!name.ar) name.ar = name.en;
  if (!name.en) name.en = name.ar;
  if (!validDay(x.date)) return { error: 'mkOccDate' };
  const lead = Math.round(Number(x.lead));
  if (!Number.isFinite(lead) || lead < 0 || lead > 120) return { error: 'mkOccLead' };
  const list = Array.isArray(x.products) ? [...new Set(x.products.filter((p) => typeof p === 'string' && products.has(p)))].slice(0, 12) : [];
  const cat = typeof x.cat === 'string' && categories.has(x.cat) ? x.cat : '';
  const moon = x.moon === true;
  return { fields: { name, date: x.date, lead, approx: moon || x.approx === true, moon, yearly: !moon && x.yearly !== false, products: list, cat } };
}

/**
 * Last year's paid sales of an occasion's products over the same days (from its ads' start to the day itself, a year
 * earlier), or null while the shop's first paid order is younger than that window.
 */
function lastYear(o, next, orders, firstPaid) {
  const from = shift(next.start, -365);
  const to = shift(next.date, -365);
  if (!firstPaid || firstPaid > from) return null;
  const want = new Set(o.products || []);
  let n = 0;
  let sales = 0;
  for (const ord of orders) {
    if (!marketing.isPaid(ord)) continue;
    const day = cairoDay(Date.parse((ord.payment && ord.payment.paidAt) || ord.createdAt) || 0);
    if (day < from || day > to) continue;
    const items = (ord.items || []).filter((it) => want.has(it.productId));
    if (!items.length) continue;
    n += 1;
    sales += items.reduce((s, it) => s + (Number(it.price) || 0), 0); // (an item's price is its line: all its copies)
  }
  return { from, to, orders: n, sales: Math.round(sales * 100) / 100 };
}

/** deps: { store, guard, HttpError, products() → [{ id }], categories() → [{ id }] }. */
function mount(app, { store, guard, HttpError, products, categories }) {
  // (Once Management changed the list it is kept; a default added later (#183) still joins it, unless Management
  // removed that one: db.mkOccasionsGone.)
  const list = () => {
    if (!Array.isArray(store.db.mkOccasions)) return DEFAULTS;
    const have = new Set(store.db.mkOccasions.map((o) => o.id));
    const gone = new Set(store.db.mkOccasionsGone || []);
    return [...store.db.mkOccasions, ...DEFAULTS.filter((o) => !have.has(o.id) && !gone.has(o.id))];
  };
  const sets = () => ({ products: new Set(products().map((p) => p.id)), categories: new Set(categories().map((c) => c.id)) });

  app.get('/api/admin/marketing/occasions', guard, (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    store.sync();
    const today = cairoDay(Date.now());
    const orders = store.listOrders();
    let firstPaid = null;
    for (const o of orders) {
      if (!marketing.isPaid(o)) continue;
      const d = cairoDay(Date.parse((o.payment && o.payment.paidAt) || o.createdAt) || 0);
      if (!firstPaid || d < firstPaid) firstPaid = d;
    }
    const out = list().map((o) => {
      const next = nextOf(o, today);
      return { ...o, ...kindOf(o), ...next, lastYear: lastYear(o, next, orders, firstPaid) };
    });
    // (Coming ones first, the nearest first; one that moves and has gone by last, waiting for its next date.)
    out.sort((a, b) => (a.passed === b.passed ? a.date.localeCompare(b.date) : a.passed ? 1 : -1));
    res.json({ today, since: firstPaid, defaults: !Array.isArray(store.db.mkOccasions), occasions: out });
  });
  const save = (fn) => store.mutate((db) => {
    const have = new Set((db.mkOccasions || []).map((o) => o.id));
    const gone = new Set(db.mkOccasionsGone || []);
    db.mkOccasions = [...(db.mkOccasions || []), ...DEFAULTS.filter((o) => !have.has(o.id) && !gone.has(o.id)).map((o) => ({ ...o, name: { ...o.name }, products: [...o.products] }))];
    return fn(db.mkOccasions, db);
  });
  app.post('/api/admin/marketing/occasions', guard, express.json({ limit: '4kb' }), (req, res) => {
    store.sync();
    const { fields, error } = cleanOccasion(req.body, sets());
    if (error) throw new HttpError(400, error);
    const made = save((l) => {
      if (l.length >= MAX) throw new HttpError(400, 'mkOccMany');
      const o = { id: crypto.randomBytes(5).toString('hex'), ...fields };
      l.push(o);
      return o;
    });
    res.locals.summary = { en: `New occasion: ${made.name.en}`, ar: `موسم جديد: ${made.name.ar}` };
    res.status(201).json(made);
  });
  app.put('/api/admin/marketing/occasions/:id', guard, express.json({ limit: '4kb' }), (req, res) => {
    store.sync();
    if (!ID_RE.test(req.params.id)) throw new HttpError(404, 'notFound');
    const { fields, error } = cleanOccasion(req.body, sets());
    if (error) throw new HttpError(400, error);
    const done = save((l) => {
      const o = l.find((x) => x.id === req.params.id);
      if (!o) throw new HttpError(404, 'notFound');
      Object.assign(o, fields);
      return o;
    });
    res.locals.summary = { en: `Changed an occasion: ${done.name.en}`, ar: `عدّل موسم: ${done.name.ar}` };
    res.json(done);
  });
  app.delete('/api/admin/marketing/occasions/:id', guard, (req, res) => {
    store.sync();
    const gone = save((l, db) => {
      const i = l.findIndex((x) => x.id === req.params.id);
      if (i < 0) throw new HttpError(404, 'notFound');
      // (A default removed stays removed, even when the defaults grow.)
      if (DEFAULTS.some((o) => o.id === req.params.id)) db.mkOccasionsGone = [...new Set([...(db.mkOccasionsGone || []), req.params.id])];
      return l.splice(i, 1)[0];
    });
    res.locals.summary = { en: `Removed an occasion: ${gone.name.en}`, ar: `شال موسم: ${gone.name.ar}` };
    res.json({ ok: true });
  });
}

module.exports = { mount, nextOf, cleanOccasion, lastYear, kindOf, DEFAULTS };
