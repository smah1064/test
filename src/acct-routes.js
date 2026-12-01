'use strict';

/**
 * «الدفاتر» The books' routes (Management's approved plan, 1 Dec 2026, issue #142; docs/accounting/README.md).
 * Mounted by src/app.js once its money helpers exist:
 *
 *   const acct = require('./acct-routes').mount(app, deps);
 *   Object.assign(APPROVAL_CHECKS, acct.approvalChecks);
 *
 * deps: { store, guard (requireAdmin), HttpError, express, dataDir, finSettings, whoStamp, enAr, moneyIn, langOf }.
 * What the mount gives back: approvalChecks (for APPROVAL_CHECKS), lockCheck(day) (the month lock, for every money
 * route of src/app.js), categoryIds() and categoryList() (the expense categories as data), books() (the worked-out
 * books, cached by the store's stamp).
 *
 * Stage 1: «خلاصة الفلوس» (GET home), the four reports and drill-down (GET report, lines, accounts), the Excel for the
 * accountant (GET excel), «إعداد الدفاتر» (GET setup; PUT opening, categories, lock; manual entries), the monthly
 * expenses to confirm, and «اتدفع» for an expense typed with no place. Permissions: src/roles.js (§7 of the plan).
 */
const crypto = require('crypto');
const finance = require('./finance');
const ledger = require('./ledger');
const excel = require('./acct-excel');

/**
 * The books' server messages (refusals), in both languages. Added to src/i18n.js MESSAGES when this file loads, so
 * the shared table is not edited and every books word stays here (how-it-works.md §2).
 */
const WORDS = {
  monthClosed: { en: 'That month is closed in the books ({month}). Management can reopen it in «Books setup».', ar: 'الشهر ده مقفول في الدفاتر ({month}). الإدارة تقدر تفتحه من «إعداد الدفاتر».' },
  badPartner: { en: 'Choose whose money it is: Ezzat or Sherif.', ar: 'اختار الفلوس دي بتاعة مين: عزت ولا شريف.' },
  openingUnbalanced: { en: 'The opening balances don\'t balance yet: the difference is {diff}. Check the partners\' capital.', ar: 'أرصدة البداية لسه مش متوازنة: الفرق {diff}. راجع رأس مال الشريكين.' },
  badOpening: { en: 'An opening line isn\'t right. Check the accounts and amounts.', ar: 'في سطر في أرصدة البداية مش مظبوط. راجع الحسابات والمبالغ.' },
  badParty: { en: 'That supplier or printer / workshop isn\'t in the list.', ar: 'المورد أو المطبعة/الورشة دي مش موجودة في القايمة.' },
  badCategories: { en: 'The expense categories couldn\'t be saved. Try again.', ar: 'بنود المصروفات ماتحفظتش. جرّب تاني.' },
  categoryName: { en: 'Write the category\'s name.', ar: 'اكتب اسم البند.' },
  badMonthlyDay: { en: 'The day of a monthly expense is from 1 to 28.', ar: 'يوم المصروف الشهري من ١ لـ ٢٨.' },
  tooManyCategories: { en: 'There is no room for another category.', ar: 'مفيش مكان لبند تاني.' },
  manualMemo: { en: 'Write what the entry is for.', ar: 'اكتب القيد ده عشان إيه.' },
  manualLines: { en: 'An entry has at least two lines.', ar: 'القيد لازم يكون فيه سطرين على الأقل.' },
  manualLine: { en: 'Each line is either a debit or a credit, not both.', ar: 'كل سطر يا مدين يا دائن، مش الاتنين.' },
  manualUnbalanced: { en: 'The debits and credits differ by {diff}.', ar: 'المدين والدائن بينهم فرق {diff}.' },
  badAccount: { en: 'Choose an account from the list.', ar: 'اختار حساب من القايمة.' },
  badMonth: { en: 'Choose a month.', ar: 'اختار شهر.' },
  monthNotOver: { en: 'Only a month that has ended can be closed.', ar: 'ينفع تقفل شهر خلص بس.' },
  monthlyDone: { en: 'This monthly expense was already confirmed or skipped.', ar: 'المصروف الشهري ده اتأكّد أو اتفوّت قبل كده.' },
  expensePaid: { en: 'This expense is already paid.', ar: 'المصروف ده اتدفع قبل كده.' },
  booksNotStarted: { en: 'Set the books\' start date first, in «Books setup».', ar: 'حدد تاريخ بداية الدفاتر الأول، من «إعداد الدفاتر».' },
  badReport: { en: 'Unknown report.', ar: 'تقرير مش معروف.' },
};
Object.assign(require('./i18n').MESSAGES, WORDS);

const MONTHS_BACK = 3;
const pad2 = (n) => String(n).padStart(2, '0');
const addMonths = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}`; };

/**
 * The monthly expenses (rent…) around today: each category's amount on its day, for this month and the last few since
 * the books started, with what was done about it (confirmed, skipped) or still due; the next one within 7 days as a
 * heads-up. [{ id 'cat:YYYY-MM', categoryId, name, month, day, amount, rough, placeId, status 'due'|'soon'|'confirmed'|'skipped' }].
 */
function monthlyList(db, today) {
  const start = (db.books || {}).startDate;
  if (!start) return [];
  const out = [];
  const month = today.slice(0, 7);
  for (const c of ledger.categoriesOf(db)) {
    if (!c.monthly || c.archived) continue;
    for (let k = -MONTHS_BACK; k <= 1; k++) {
      const m = addMonths(month, k);
      const day = `${m}-${pad2(c.monthly.day)}`;
      if (day < start) continue;
      const rec = (db.monthlyDue || []).find((x) => x.categoryId === c.id && x.month === m);
      let status = rec ? rec.status : day <= today ? 'due' : finance.addDays(today, 7) >= day ? 'soon' : null;
      if (!status) continue;
      if (rec && rec.status === 'confirmed' && rec.expenseId && ((db.expenses || []).find((e) => e.id === rec.expenseId) || {}).void) status = 'due';
      out.push({ id: `${c.id}:${m}`, categoryId: c.id, code: c.code, name: c.name, month: m, day, amount: c.monthly.amount, rough: Boolean(c.monthly.rough), placeId: c.monthly.placeId || null, status, ...(rec && rec.expenseId ? { expenseId: rec.expenseId } : {}) });
    }
  }
  return out.sort((a, b) => a.day.localeCompare(b.day));
}

/** A source record named for a person: what it is and where it opens on the dashboard. */
function sourceInfo(db, s) {
  if (!s) return null;
  switch (s.type) {
    case 'order': case 'payment': case 'refund': return { kind: s.type, label: s.no || '', go: { tab: 'orders', q: s.no || '' } };
    case 'wallet': return { kind: 'wallet', label: s.orderNo || '', go: s.orderNo ? { tab: 'orders', q: s.orderNo } : { tab: 'customers' } };
    case 'bill': case 'supPayment': case 'supReturn': case 'jobCharge': return { kind: s.type, label: s.no || s.orderNo || '', go: { tab: 'parties', id: s.partyId } };
    case 'stockMove': case 'stockLot': return { kind: s.type, label: s.orderNo || '', go: { tab: 'materials', id: s.materialId } };
    case 'cashMove': return { kind: 'cashMove', label: '', go: { tab: 'cash' } };
    case 'expense': return { kind: 'expense', label: '', go: { tab: 'accounts', view: 'expenses' } };
    case 'manual': return { kind: 'manual', label: '', go: { tab: 'accounts', books: 'setup' } };
    case 'opening': return { kind: 'opening', label: '', go: { tab: 'accounts', books: 'setup' } };
    default: return { kind: s.type, label: '' };
  }
}

function mount(app, deps) {
  const { store, guard, HttpError, express } = deps;
  const today = () => finance.dayOf(new Date().toISOString());
  const who = (req) => (deps.whoStamp ? deps.whoStamp(req) : { by: null, byName: 'owner' });
  const can = (req, perm) => Boolean(req.adminWho && (req.adminWho.role === 'owner' || (req.adminWho.perms && req.adminWho.perms.has(perm))));
  const books = () => ledger.build(store.db, { stamp: store.stamp });
  /** The books as this person may read them: no person's pay without `payroll` (§7). */
  const booksFor = (req) => (can(req, 'payroll') ? books() : ledger.redactBooks(books()));
  const say = (en, ar) => (deps.enAr ? deps.enAr(en, ar) : { en, ar });
  const money = (n, lang) => (deps.moneyIn ? deps.moneyIn(n, lang) : String(n));

  // ---------- One-time: each recorded transfer gets its own id (§5.1; rows and receipts no longer shift) ----------
  const missingIds = (db) => (db.orders || []).some((o) => o.payment && Array.isArray(o.payment.received) && o.payment.received.some((r) => r && !r.id));
  if (missingIds(store.db)) {
    store.mutate((db) => {
      for (const o of db.orders || []) for (const r of (o.payment && o.payment.received) || []) if (r && !r.id) r.id = crypto.randomUUID();
    });
  }

  /** The month lock (§2): a record dated in a closed month is refused, unless Management reopens the month. */
  function lockCheck(day) {
    if (ledger.locked(store.db, day)) throw new HttpError(409, 'monthClosed', { month: String(day).slice(0, 7) });
  }
  const rangeOf = (q) => ledger.periodRange(String(q.period || 'month'), { from: q.from, to: q.to }, today());

  // ==================== «خلاصة الفلوس» ====================
  app.get('/api/admin/books/home', guard, (req, res) => {
    const db = store.db;
    const b = booksFor(req);
    const t = today();
    const started = Boolean(b.startDate);
    const out = { started, startDate: b.startDate, closedThrough: b.closedThrough, today: t, owner: can(req, 'books.setup') };
    if (!started) return res.json(out);
    const month = ledger.periodRange('month', {}, t);
    const inc = ledger.incomeStatement(b, month);
    const tb = ledger.trialBalance(b, {});
    const now = ledger.moneyNow(db, b);
    const waiting = [];
    for (const m of monthlyList(db, t)) if (m.status === 'due' || m.status === 'soon') waiting.push({ kind: 'monthly', ...m });
    out.money = now;
    out.month = { from: month.from, to: month.to, revenue: inc.revenue, sales: (inc.income.find((r) => r.code === '4100') || {}).amount || 0, costTotal: inc.costTotal, gross: inc.gross, expenses: inc.expenses, salaries: (inc.expense.find((r) => r.code === '6300') || {}).amount || 0, net: inc.net, partners: inc.partners };
    out.waiting = waiting;
    out.review = { n: 0, amount: 0 };
    out.cheques = { n: 0 };
    out.balanced = tb.balanced;
    out.counts = { receipts: { in: 0, out: 0 }, boxes: (db.boxes || []).filter((x) => !x.closedAt).length };
    res.json(out);
  });

  // ==================== The reports ====================
  /** { kind: income | balance | trial | ledger, period, from, to, account?, party? } → the report. */
  app.get('/api/admin/books/report', guard, (req, res) => {
    const b = booksFor(req);
    const q = req.query || {};
    const range = rangeOf(q);
    const kind = String(q.kind || 'income');
    const head = { kind, startDate: b.startDate, from: range.from, to: range.to, started: Boolean(b.startDate) };
    if (!b.startDate) return res.json(head);
    if (kind === 'income') return res.json({ ...head, report: ledger.incomeStatement(b, range) });
    if (kind === 'balance') return res.json({ ...head, report: ledger.balanceSheet(b, { to: range.to }) });
    if (kind === 'trial') return res.json({ ...head, report: ledger.trialBalance(b, range) });
    if (kind === 'ledger') {
      if (q.account) return res.json({ ...head, report: withSources(ledger.accountLedger(b, String(q.account), { ...range, party: q.party ? String(q.party) : null, redact: !can(req, 'payroll') })) });
      // Every account with movement: its opening, debits, credits and balance (opens to its lines).
      return res.json({ ...head, report: ledger.trialBalance(b, range) });
    }
    throw new HttpError(400, 'badReport');
  });
  const withSources = (r) => ({ ...r, lines: r.lines.map((l) => ({ ...l, src: sourceInfo(store.db, l.source) })) });
  /** Drill-down: an account's lines in the period, each with its source. */
  app.get('/api/admin/books/lines', guard, (req, res) => {
    const b = booksFor(req);
    const q = req.query || {};
    if (!q.account) throw new HttpError(400, 'badAccount');
    const range = rangeOf(q);
    res.json(withSources(ledger.accountLedger(b, String(q.account), { ...range, party: q.party ? String(q.party) : null, redact: !can(req, 'payroll') })));
  });
  app.get('/api/admin/books/accounts', guard, (req, res) => res.json({ accounts: ledger.chart(store.db), partners: ledger.PARTNERS }));
  /** «⬇ Excel للمحاسب»: one .xlsx with the entries, the four reports and the ledger account by account. */
  app.get('/api/admin/books/excel', guard, (req, res) => {
    const b = booksFor(req);
    if (!b.startDate) throw new HttpError(409, 'booksNotStarted');
    const range = rangeOf(req.query || {});
    const lang = deps.langOf ? deps.langOf(req) : 'ar';
    const buf = excel.workbook(b, { lang, ...range, payroll: can(req, 'payroll') });
    res.set('Content-Disposition', `attachment; filename="books-${range.from || b.startDate}-to-${range.to || today()}.xlsx"`);
    res.type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet').send(buf);
  });

  // ==================== «إعداد الدفاتر» (Management) ====================
  app.get('/api/admin/books/setup', guard, (req, res) => {
    const db = store.db;
    const bk = db.books || {};
    const start = finance.isDay(req.query.start) ? req.query.start : bk.startDate || null;
    const auto = start ? ledger.autoOpeningFor(db, start) : {};
    const typed = ((bk.opening || {}).lines) || [];
    res.json({
      startDate: bk.startDate || null, closedThrough: bk.closedThrough || null, yearClosed: bk.yearClosed || [],
      opening: { at: (bk.opening || {}).at || null, byName: (bk.opening || {}).byName || '', lines: typed },
      auto, check: ledger.openingCheck(db, typed, auto),
      places: finance.placesOf(db).filter((p) => !p.archived).map((p) => ({ id: p.id, kind: p.kind, name: p.name, code: ledger.placeCode(db, p.id) })),
      parties: finance.partiesOf(db).filter((p) => !p.archived && !p.gone).map((p) => ({ id: p.id, kind: p.kind, name: p.name })),
      partners: ledger.PARTNERS,
      categories: ledger.categoriesOf(db),
      monthly: monthlyList(db, today()),
      manual: ((bk.manual) || []).filter((m) => !m.void).slice(-50).reverse(),
      accounts: ledger.chart(db),
      payLimit: deps.finSettings ? deps.finSettings().payLimit : 5000,
      today: today(),
    });
  });
  app.put('/api/admin/books/opening', guard, express.json({ limit: '16kb' }), (req, res) => {
    const b = req.body || {};
    if (!finance.isDay(b.startDate)) throw new HttpError(400, 'badDate');
    lockCheck(b.startDate);
    const { lines, error } = ledger.cleanOpening(store.db, b);
    if (error) throw new HttpError(400, error);
    const auto = ledger.autoOpeningFor(store.db, b.startDate);
    const check = ledger.openingCheck(store.db, lines, auto);
    // (It must balance: the screen says «متوازنة ✓» or the difference, and refuses to save while it doesn't. §4.)
    if (!check.balanced) throw new HttpError(409, 'openingUnbalanced', { diff: check.diff });
    store.mutate((db) => {
      db.books = { ...(db.books || {}), startDate: b.startDate, opening: { at: new Date().toISOString(), ...who(req), lines } };
    });
    res.locals.summary = say(`Books start on ${b.startDate}; opening balances saved (${money(check.debit, 'en')})`, `الدفاتر بتبدأ يوم ${b.startDate}، واتحفظت أرصدة البداية (${money(check.debit, 'ar')})`);
    res.json({ ok: true, startDate: b.startDate, check });
  });
  app.put('/api/admin/books/categories', guard, express.json({ limit: '16kb' }), (req, res) => {
    const { list, error } = ledger.cleanCategories(store.db, (req.body || {}).categories);
    if (error) throw new HttpError(400, error);
    store.mutate((db) => { db.expenseCategories = list; });
    res.locals.summary = say(`Expense categories: ${list.filter((c) => !c.archived).length}`, `بنود المصروفات: ${list.filter((c) => !c.archived).length}`);
    res.json({ categories: list });
  });
  /** Close the months up to one (records dated then are refused), or reopen (null or an earlier month). */
  app.put('/api/admin/books/lock', guard, express.json({ limit: '1kb' }), (req, res) => {
    const v = (req.body || {}).closedThrough;
    if (v !== null && !(typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v))) throw new HttpError(400, 'badMonth');
    if (v && v >= today().slice(0, 7)) throw new HttpError(400, 'monthNotOver');
    store.mutate((db) => { db.books = { ...(db.books || {}), closedThrough: v }; });
    res.locals.summary = v ? say(`Closed the books up to ${v}`, `قفل الدفاتر لحد ${v}`) : say('Reopened every month', 'فتح كل الشهور');
    res.json({ closedThrough: v });
  });
  app.post('/api/admin/books/manual', guard, express.json({ limit: '8kb' }), (req, res) => {
    const { manual, error, diff } = ledger.cleanManual(store.db, req.body);
    if (error) throw new HttpError(400, error, diff != null ? { diff } : undefined);
    lockCheck(manual.date);
    const saved = store.mutate((db) => {
      db.books = { ...(db.books || {}) };
      db.books.manual = [...(db.books.manual || [])];
      const m = { id: crypto.randomUUID(), ...manual, createdAt: new Date().toISOString(), ...who(req) };
      db.books.manual.push(m);
      return m;
    });
    const total = ledger.round2(manual.lines.reduce((n, l) => n + l.debit, 0));
    res.locals.summary = say(`Manual entry: ${manual.memo} (${money(total, 'en')})`, `قيد يدوي: ${manual.memo} (${money(total, 'ar')})`);
    res.status(201).json(saved);
  });
  app.delete('/api/admin/books/manual/:id', guard, (req, res) => {
    const m = (((store.db.books || {}).manual) || []).find((x) => x.id === req.params.id && !x.void);
    if (!m) throw new HttpError(404, 'notFound');
    lockCheck(m.date);
    store.mutate((db) => {
      const x = (db.books.manual || []).find((y) => y.id === req.params.id);
      if (x) x.void = { at: new Date().toISOString(), ...who(req) };
    });
    res.locals.summary = say(`Cancelled a manual entry: ${m.memo}`, `لغى قيد يدوي: ${m.memo}`);
    res.json({ ok: true });
  });

  // ==================== Monthly expenses: proposed each month, confirmed ====================
  const monthlyFor = (id) => {
    const m = monthlyList(store.db, today()).find((x) => x.id === id);
    if (!m) throw new HttpError(404, 'notFound');
    if (m.status === 'confirmed' || m.status === 'skipped') throw new HttpError(409, 'monthlyDone');
    return m;
  };
  /** { amount?, placeId? (none: not paid yet), date? } → the expense, saved. */
  function confirmMonthly(req) {
    const m = monthlyFor(req.params.id);
    const b = req.body || {};
    const amount = b.amount == null || b.amount === '' ? m.amount : finance.amountOf(b.amount);
    if (amount === undefined) throw new HttpError(400, 'badAmount');
    const placeId = b.placeId === undefined ? m.placeId : b.placeId || null;
    if (placeId && !finance.placesOf(store.db).some((p) => p.id === placeId && !p.archived)) throw new HttpError(400, 'badPlace');
    const date = finance.isDay(b.date) ? b.date : m.day;
    lockCheck(date);
    return store.mutate((db) => {
      if ((db.monthlyDue || []).some((x) => x.categoryId === m.categoryId && x.month === m.month && x.status !== 'due' && !(x.expenseId && ((db.expenses || []).find((e) => e.id === x.expenseId) || {}).void))) throw new HttpError(409, 'monthlyDone');
      db.expenses ||= [];
      const e = { id: crypto.randomUUID(), date, amount, category: m.categoryId, description: `${m.name.ar} ${m.month}`, ...(placeId ? { placeId } : {}), createdAt: new Date().toISOString(), monthly: m.month, ...who(req) };
      db.expenses.push(e);
      db.monthlyDue = (db.monthlyDue || []).filter((x) => !(x.categoryId === m.categoryId && x.month === m.month));
      db.monthlyDue.push({ id: crypto.randomUUID(), categoryId: m.categoryId, month: m.month, amount, status: 'confirmed', expenseId: e.id, at: e.createdAt, ...who(req) });
      return e;
    });
  }
  const monthlySaid = (e) => say(`Monthly expense confirmed: ${e.description} (${money(e.amount, 'en')})`, `مصروف شهري اتأكّد: ${e.description} (${money(e.amount, 'ar')})`);
  app.post('/api/admin/books/monthly/:id/confirm', guard, express.json({ limit: '2kb' }), (req, res) => {
    const e = confirmMonthly(req);
    res.locals.summary = monthlySaid(e);
    res.status(201).json(e);
  });
  app.post('/api/admin/books/monthly/:id/skip', guard, express.json({ limit: '1kb' }), (req, res) => {
    const m = monthlyFor(req.params.id);
    store.mutate((db) => {
      db.monthlyDue = (db.monthlyDue || []).filter((x) => !(x.categoryId === m.categoryId && x.month === m.month));
      db.monthlyDue.push({ id: crypto.randomUUID(), categoryId: m.categoryId, month: m.month, amount: 0, status: 'skipped', at: new Date().toISOString(), ...who(req) });
    });
    res.locals.summary = say(`Skipped the monthly expense ${m.name.en} ${m.month}`, `فوّت المصروف الشهري ${m.name.ar} ${m.month}`);
    res.json({ ok: true });
  });

  // ==================== «اتدفع»: an expense typed with no place, paid later (§5.3) ====================
  function payExpense(req) {
    const b = req.body || {};
    const e = (store.db.expenses || []).find((x) => x.id === req.params.id && !x.void);
    if (!e) throw new HttpError(404, 'expenseGone');
    if (e.placeId || e.paid) throw new HttpError(409, 'expensePaid');
    if (!finance.placesOf(store.db).some((p) => p.id === b.placeId && !p.archived)) throw new HttpError(400, 'badPlace');
    const date = finance.isDay(b.date) ? b.date : today();
    if (date < e.date) throw new HttpError(400, 'badDate');
    lockCheck(date);
    return store.mutate((db) => {
      const x = db.expenses.find((y) => y.id === e.id);
      x.paid = { date, placeId: b.placeId, at: new Date().toISOString(), ...who(req) };
      return x;
    });
  }
  app.post('/api/admin/expenses/:id/paid', guard, express.json({ limit: '1kb' }), (req, res) => {
    const e = payExpense(req);
    res.locals.summary = say(`Expense paid: ${e.description || e.category} (${money(e.amount, 'en')})`, `مصروف اتدفع: ${e.description || e.category} (${money(e.amount, 'ar')})`);
    res.json(e);
  });

  // ==================== Approval checks (src/app.js APPROVAL_CHECKS) ====================
  // A team member's money change up to the limit Management set goes through at once; more waits (as today).
  const overLimit = (amount) => Number(amount) > Number((deps.finSettings ? deps.finSettings() : { payLimit: 5000 }).payLimit || 0);
  const approvalChecks = {
    'POST /api/admin/books/monthly/:id/confirm': (req) => {
      const m = monthlyFor(req.params.id);
      const b = req.body || {};
      const amount = b.amount == null || b.amount === '' ? m.amount : finance.amountOf(b.amount);
      if (amount === undefined) throw new HttpError(400, 'badAmount');
      // (Kept as the server will save it: the amount said, so Management approves the number shown.)
      if (overLimit(amount)) { req.body = { ...b, amount }; return {}; }
      const e = confirmMonthly(req);
      req.res.locals.summary = monthlySaid(e);
      return { answer: e };
    },
    'POST /api/admin/expenses/:id/paid': (req) => {
      const e = (store.db.expenses || []).find((x) => x.id === req.params.id && !x.void);
      if (!e) throw new HttpError(404, 'expenseGone');
      if (overLimit(e.amount)) { req.body = { ...(req.body || {}), amount: e.amount }; return {}; }
      const out = payExpense(req);
      return { answer: out };
    },
  };

  return {
    approvalChecks,
    lockCheck,
    books,
    categoryIds: () => ledger.categoriesOf(store.db).map((c) => c.id),
    categoryList: () => ledger.categoriesOf(store.db),
    voidRecord: (kind, id, req, why) => ledger.voidRecord(store.db, kind, id, who(req), why),
  };
}

module.exports = { mount, monthlyList, sourceInfo, WORDS };
