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
 * Stages 2 to 5 follow in their own sections: receipts and sub-boxes, cheques and the morning message, payroll and
 * payslips, then «الشركاء والأصول», the machines, the year close and «ابدأ الدفاتر من جديد». Each route is listed in
 * docs/accounting/how-it-works.md §4.
 */
const crypto = require('crypto');
const finance = require('./finance');
const ledger = require('./ledger');
const excel = require('./acct-excel');
const fs = require('fs');
const path = require('path');
const receipts = require('./acct-receipts');
const boxes = require('./acct-boxes');
const cheques = require('./acct-cheques');
const payroll = require('./acct-payroll');
const { payslipPdf } = require('./acct-payslip');
const assets = require('./acct-assets');
const reset = require('./acct-reset');
const whIn = require('./wh-receive'); // wh: «المخزن» W-76, a bill's difference on «مستني منك»
const stock = require('./stock'); // wh:
const { Backups } = require('./backup');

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
  // Stage 2: receipts and sub-boxes.
  badDir: { en: 'Choose money in or money out.', ar: 'اختار استلام ولا صرف.' },
  receiptText: { en: 'Write who it is from or to, and what for.', ar: 'اكتب من مين أو لمين، وعن إيه.' },
  receiptGone: { en: 'That receipt isn\'t there.', ar: 'الإيصال ده مش موجود.' },
  photoMax: { en: 'A receipt has at most 5 photos.', ar: 'الإيصال آخره ٥ صور.' },
  photoBad: { en: 'Send a photo (JPEG, PNG or WebP) under 5 MB.', ar: 'ابعت صورة (JPEG أو PNG أو WebP) أقل من ٥ ميجا.' },
  badHolder: { en: 'Choose a team member.', ar: 'اختار حد من الفريق.' },
  boxExists: { en: 'This person already has a box: refill it instead.', ar: 'الشخص ده معاه صندوق بالفعل: زوّده بدل ما تفتح واحد جديد.' },
  boxGone: { en: 'That box isn\'t there (or it is closed).', ar: 'الصندوق ده مش موجود (أو اتقفل).' },
  noBox: { en: 'You have no box.', ar: 'معاكش صندوق.' },
  badCategory: { en: 'Choose a category.', ar: 'اختار البند.' },
  boxExpenseText: { en: 'Write what it was for.', ar: 'اكتب اتصرف في إيه.' },
  boxNotEnough: { en: 'The box has only {left}: Management refills it, or pays it from the main cash box.', ar: 'الصندوق فيه {left} بس: الإدارة تزوّده، أو تدفعه من الخزنة الرئيسية.' },
  boxExpenseDone: { en: 'This expense was already reviewed.', ar: 'المصروف ده اتراجع قبل كده.' },
  employeeName: { en: 'Write the person\'s name.', ar: 'اكتب اسم الشخص.' },
  payKind: { en: 'Choose how they are paid: monthly, daily or per piece.', ar: 'اختار بيقبض إزاي: شهري ولا يومية ولا بالقطعة.' },
  staffLinked: { en: 'That login is already linked to another employee.', ar: 'الحساب ده مربوط بموظف تاني.' },
  badEmployee: { en: 'Choose an employee.', ar: 'اختار موظف.' },
  badMonths: { en: 'Spread it over 2 to 24 months.', ar: 'قسّطها على من ٢ لـ ٢٤ شهر.' },
  payrollApproved: { en: 'This month is approved: reopen it first.', ar: 'الشهر ده اتعتمد: افتحه الأول.' },
  assetFromBill: { en: 'This machine came with a supplier\'s bill: cancel the bill (in Suppliers & printers) and it goes with it.', ar: 'الأصل ده جه مع فاتورة مورد: الغي الفاتورة (من «الموردين والمطابع») وهو هيتلغي معاها.' },
  payrollNegative: { en: 'A salary comes out below zero: the deductions are more than the pay. Fix it before approving.', ar: 'في مرتب طالع بالسالب: الخصومات أكتر من المرتب. صلّحه قبل الاعتماد.' },
  payrollEarlier: { en: 'Approve {month} first: the months are approved in order.', ar: 'اعتمد {month} الأول: الشهور بتتعتمد بالترتيب.' },
  payrollFuture: { en: 'That month hasn\'t come yet: it can be approved once it starts.', ar: 'الشهر ده لسه مجاش: يتعتمد لما يبدأ.' },
  payrollNotApproved: { en: 'Approve the month first.', ar: 'اعتمد الشهر الأول.' },
  payrollPaid: { en: 'Someone was already paid this month: it can\'t be reopened.', ar: 'في حد اتدفعله الشهر ده: مينفعش يتفتح تاني.' },
  overNet: { en: 'More than what is left to pay ({left}).', ar: 'أكتر من الباقي ({left}).' },
  slipGone: { en: 'That payslip isn\'t there.', ar: 'القسيمة دي مش موجودة.' },
  slipOld: { en: 'This link has expired. Ask Management for a new one.', ar: 'اللينك ده خلص. اطلب واحد جديد من الإدارة.' },
  chequeNo: { en: 'Write the cheque\'s number.', ar: 'اكتب رقم الشيك.' },
  chequeBank: { en: 'Write the bank.', ar: 'اكتب البنك.' },
  chequeName: { en: 'Write who it is from or to.', ar: 'اكتب من مين أو لمين.' },
  chequeStatus: { en: 'That cheque can\'t move to this status now.', ar: 'الشيك ده مينفعش يتحوّل للحالة دي دلوقتي.' },
  chequeGone: { en: 'That cheque isn\'t there.', ar: 'الشيك ده مش موجود.' },
  rejectWhy: { en: 'Write why it is rejected (the person sees it).', ar: 'اكتب ليه اترفض (الشخص هيشوفه).' },
  badWay: { en: 'Choose how it is paid.', ar: 'اختار هيتدفع إزاي.' },
  boxWaitingOne: { en: '1 expense waits for your decision: approve or reject it first.', ar: 'فيه ١ مصروف مستني قرارك: اعتمده أو ارفضه الأول.' },
  boxWaitingMany: { en: '{n} expenses wait for your decision: approve or reject them first.', ar: 'فيه {n} مصروفات مستنية قرارك: اعتمدهم أو ارفضهم الأول.' },
  nothingToRefill: { en: 'Nothing approved since the last refill.', ar: 'مفيش حاجة اتعتمدت من آخر تزويد.' },
  // Stage 5: machines, the year close, start again.
  assetName: { en: 'Write the machine\'s name.', ar: 'اكتب اسم الأصل.' },
  assetScrap: { en: 'What it sells for at the end is less than its price.', ar: 'اللي هيتباع بيه في الآخر لازم يكون أقل من تمنه.' },
  assetLife: { en: 'Write its life: 1 month to 50 years.', ar: 'اكتب عمره: من شهر لـ ٥٠ سنة.' },
  assetSpent: { en: 'What was spread before the start is more than it can be.', ar: 'اللي اتحسب منه قبل البداية أكتر من تمنه.' },
  assetFrom: { en: 'Choose where it was paid from, or the supplier it was bought from.', ar: 'اختار اتدفع منين، أو المورد اللي اتشرى منه.' },
  assetBeforeStart: { en: 'A machine bought before the books started goes in the opening balances, in «Books setup».', ar: 'الأصل اللي اتشرى قبل بداية الدفاتر بيتكتب في أرصدة البداية، من «إعداد الدفاتر».' },
  assetGone: { en: 'That machine isn\'t there, or it was already sold or thrown away.', ar: 'الأصل ده مش موجود، أو اتباع أو اترمى قبل كده.' },
  assetUsed: { en: 'This machine is already spread over months: sell or throw it away instead.', ar: 'الأصل ده بدأ يتحسب على الشهور: سجّل إنه اتباع أو اترمى بدل ما تمسحه.' },
  yearBad: { en: 'Choose a year that has ended, after the books started.', ar: 'اختار سنة خلصت، بعد ما الدفاتر بدأت.' },
  yearOpenMonths: { en: 'Close all of {year}\'s months first (the month lock, up to December).', ar: 'اقفل كل شهور {year} الأول (قفل الشهور لحد ديسمبر).' },
  yearBefore: { en: 'Close {year} first.', ar: 'اقفل سنة {year} الأول.' },
  yearDone: { en: 'That year is already closed.', ar: 'السنة دي اتقفلت قبل كده.' },
  yearNotLast: { en: 'Only the last closed year can be reopened.', ar: 'ينفع تفتح آخر سنة اتقفلت بس.' },
  startWord: { en: 'Type «start again» to confirm.', ar: 'اكتب «ابدأ من جديد» عشان تأكّد.' },
  startBackup: { en: 'The backup couldn\'t be made, so nothing was wiped. Try again, or check «Backups».', ar: 'النسخة الاحتياطية ماتعملتش، فمفيش حاجة اتمسحت. جرّب تاني، أو بُص على «النسخ الاحتياطي».' },
};
Object.assign(require('./i18n').MESSAGES, WORDS);

/** A receipt's signer as people read it: the name, or «الإدارة» / "Management" for the shared password (#185). */
const byOf = (name) => (!name ? '' : name === 'owner' ? { en: 'Management', ar: 'الإدارة' } : name);
/** Digits of any script as 0-9 («١٠٠٠», «۱۰۰۰» → "1000"), and «٫» as the decimal point. */
const plainDigits = (v) => String(v == null ? '' : v).replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x6f0)).replace(/\u066b/g, '.');
/**
 * Does a receipt match what was typed in «دوّر» (#190)? Its number (as stored, in Arabic digits or as "IN-" / "OUT-"),
 * the name in either language, what it was for, the order, and the amount typed any way: Arabic or English digits,
 * with or without the thousands mark («٬» / «,»), «٫» or «.» for the decimal point.
 */
function receiptMatches(r, typed) {
  const find = String(typed || '').trim().toLowerCase();
  if (!find) return true;
  const plain = plainDigits(find).replace(/^in-/, 'س-').replace(/^out-/, 'ص-');
  const texts = [r.no, ...(r.who && typeof r.who === 'object' ? [r.who.ar, r.who.en] : [r.who]), r.what && r.what.ar, r.what && r.what.en, r.source && r.source.no].map((v) => String(v || '').toLowerCase());
  if (texts.some((v) => v.includes(find) || v.includes(plain))) return true;
  const amt = plain.replace(/[\u066c,\s]/g, '');
  if (!/^\d+(\.\d*)?$|^\.\d+$/.test(amt)) return false;
  return String(r.amount).includes(amt.replace(/\.$/, '')) || Number(amt) === Number(r.amount);
}
const MONTHS_BACK = 3;
/** Receipt rows later stages add (cheques cleared, salaries paid, advances): (db) => [row]. */
const RECEIPT_ROWS = [];
/** Words of a receipt row for stage 4's records, set in mount (they need the store). */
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
      const rec = (db.monthlyDue || []).find((x) => (ledger.OLD_CATEGORY[x.categoryId] || x.categoryId) === c.id && x.month === m); // (D-73: an old «خامات» month is «خامات سادة»)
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
  const info = sourceKind(db, s);
  // (#189: a line that came with a receipt shows its number and opens it, like a box's line: a partner's drawing, an
  // advance, an expense, a salary paid… The receipt's number rides along with lines that open elsewhere (an order).)
  if (s.receiptNo && info) {
    if (!info.label) return { ...info, label: s.receiptNo, receiptNo: s.receiptNo, go: { tab: 'accounts', books: 'receipts', no: s.receiptNo } };
    if (info.label !== s.receiptNo) return { ...info, receiptNo: s.receiptNo };
  }
  return info;
}
function sourceKind(db, s) {
  switch (s.type) {
    case 'order': case 'payment': case 'refund': return { kind: s.type, label: s.no || '', go: { tab: 'orders', q: s.no || '' } };
    case 'wallet': return { kind: 'wallet', label: s.orderNo || '', go: s.orderNo ? { tab: 'orders', q: s.orderNo } : { tab: 'customers' } };
    case 'bill': case 'supPayment': case 'supReturn': case 'jobCharge': case 'houseInvoice': return { kind: s.type, label: s.no || s.orderNo || '', go: { tab: 'parties', id: s.partyId } };
    case 'stockMove': case 'stockLot': return { kind: s.type, label: s.orderNo || '', go: { tab: 'materials', id: s.materialId } };
    case 'stockNote': return { kind: 'stockNote', label: s.no || '', go: { tab: 'materials', id: s.materialId } }; // wh: a warehouse note (IN-…: goods received before their bill)
    case 'cashMove': return { kind: 'cashMove', label: '', go: { tab: 'cash' } };
    case 'expense': return { kind: 'expense', label: '', go: { tab: 'accounts', view: 'expenses' } };
    case 'manual': return { kind: 'manual', label: '', go: { tab: 'accounts', books: 'setup' } };
    case 'opening': return { kind: 'opening', label: '', go: { tab: 'accounts', books: 'setup' } };
    case 'boxMove': case 'boxExpense': return { kind: s.type, label: s.receiptNo || '', go: { tab: 'accounts', books: 'boxes', id: s.boxId } };
    case 'cheque': return { kind: 'cheque', label: s.no || '', go: { tab: 'accounts', books: 'cheques', id: s.id } };
    case 'manualReceipt': return { kind: 'manualReceipt', label: s.receiptNo || '', go: { tab: 'accounts', books: 'receipts', no: s.receiptNo } };
    case 'asset': case 'assetGone': case 'depreciation': return { kind: s.type, label: s.month || '', go: { tab: 'accounts', books: 'partners', id: s.id } };
    case 'yearClose': return { kind: 'yearClose', label: s.id, go: { tab: 'accounts', books: 'setup' } };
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
    // Sub-boxes (Management, who reviews them): requests over the limit first, then what waits for review per box.
    const openBoxes = (db.boxes || []).filter((x) => !x.closedAt);
    // (#191: a box closed while a spend of it still waited (before that was refused) keeps that spend on «مستني منك»
    // until Management approves or rejects it.)
    const states = (db.boxes || []).map((x) => ({ box: x, st: boxes.boxState(db, x) })).filter((x) => !x.box.closedAt || x.st.waitingN);
    const review = { n: states.reduce((n, x) => n + x.st.waitingN, 0), amount: ledger.round2(states.reduce((n, x) => n + x.st.waiting, 0)), requests: states.reduce((n, x) => n + x.st.requests.length, 0), requestsAmount: ledger.round2(states.reduce((n, x) => n + x.st.requests.reduce((m, r) => m + r.amount, 0), 0)), per: states.filter((x) => x.st.waitingN).map((x) => ({ boxId: x.box.id, name: x.box.name, n: x.st.waitingN, amount: x.st.waiting, ...(x.box.closedAt ? { closed: true } : {}) })) };
    if (can(req, 'boxes.review')) {
      for (const x of states) for (const r of x.st.requests) waiting.push({ kind: 'boxRequest', id: r.id, boxId: x.box.id, name: x.box.name, amount: r.amount, text: r.text, left: x.st.left, limit: limitNow() });
      if (review.n) waiting.push({ kind: 'boxReview', n: review.n, amount: review.amount, per: review.per });
    }
    // Cheques due within 3 days (or late): the reminders (decision 5), for whoever records cheques.
    const due = cheques.dueSoon(db, t);
    if (can(req, 'books.edit')) {
      const bankNow = (pid) => (now.places.find((p) => p.id === pid) || {}).balance;
      for (const c of due) waiting.push({ kind: 'cheque', id: c.id, dir: c.dir, no: c.no, name: c.name, amount: c.amount, dueDate: c.dueDate, days: cheques.daysTo(c.dueDate, t), status: c.status, ...(c.dir === 'out' ? { bank: bankNow(c.placeId || (finance.placesOf(db).find((p) => p.kind === 'bank') || {}).id) } : {}) });
    }
    // The salaries (Management only, D-7): this month's or last month's still to approve or pay.
    // (#192: a month still to approve is listed only when it has someone to pay (an employee who had started by then)
    // and is not before the books' start month; the count is those people, not every employee.)
    if (can(req, 'payroll') && (db.employees || []).some((e) => e.active !== false)) {
      for (const m of [payroll.addMonths(t.slice(0, 7), -1), t.slice(0, 7)]) {
        if (m < b.startDate.slice(0, 7)) continue;
        const pm = (db.payrolls || {})[m];
        if (pm && pm.status === 'approved') {
          const tt = payroll.monthTotals(pm);
          if (tt.left > 0.004) waiting.push({ kind: 'payroll', month: m, status: 'approved', people: tt.people, paidFull: tt.paidFull, left: tt.left });
        } else if (m < t.slice(0, 7) || t.slice(8) >= '25') {
          const people = payroll.draftLines(db, m, (pm && pm.typed) || {}).length;
          if (people) waiting.push({ kind: 'payroll', month: m, status: 'draft', people });
        }
      }
    }
    for (const m of monthlyList(db, t)) if (m.status === 'due' || m.status === 'soon') waiting.push({ kind: 'monthly', ...m });
    // wh: «المخزن» W-76 (Management, 3 Dec 2026): a bill whose counted pieces differ from it, from the day it is counted
    // until it is decided, for whoever keeps the bills (docs/warehouse/decisions.md; the row: js/admin-warehouse-in.js).
    if (can(req, 'payables')) { // wh:
      const nameOf = (x) => (x && typeof x.name === 'object' ? x.name : { en: (x && x.name) || '', ar: (x && x.name) || '' }); // wh:
      for (const g of whIn.billGaps(db)) waiting.push({ kind: 'billGap', ...g, partyName: nameOf(finance.partyOf(db, g.partyId)), items: g.items.map((x) => ({ ...x, name: nameOf(stock.materialOf(db, x.materialId)) })) }); // wh:
    } // wh:
    // (#187: a place below zero can't be real (a cash box can't hold less than nothing; a bank only with an overdraft):
    // a payment was recorded from the wrong place, or money that came in wasn't recorded. First on the list.)
    const below = now.places.filter((p) => p.balance < -0.004).map((p) => ({ kind: 'negative', placeId: p.id, code: p.code, name: p.name, placeKind: p.kind, balance: p.balance }));
    waiting.unshift(...below);
    out.money = now;
    out.month = { from: month.from, to: month.to, revenue: inc.revenue, sales: (inc.income.find((r) => r.code === '4100') || {}).amount || 0, costTotal: inc.costTotal, gross: inc.gross, expenses: inc.expenses, salaries: (inc.expense.find((r) => r.code === '6300') || {}).amount || 0, net: inc.net, partners: inc.partners };
    out.waiting = waiting;
    out.review = review;
    out.money.boxes = out.money.boxes.map((x) => { const s2 = (states.find((y) => y.box.id === x.id) || {}).st || {}; return { ...x, waiting: s2.waiting || 0, waitingN: s2.waitingN || 0, almostOut: Boolean(s2.almostOut) }; });
    out.cheques = { n: due.length, in: ledger.round2(due.filter((c) => c.dir === 'in').reduce((n, c) => n + c.amount, 0)), out: ledger.round2(due.filter((c) => c.dir === 'out').reduce((n, c) => n + c.amount, 0)), countIn: (db.cheques || []).filter((c) => c.dir === 'in' && !c.void).length, countOut: (db.cheques || []).filter((c) => c.dir === 'out' && !c.void).length };
    out.balanced = tb.balanced;
    const monthRec = receiptList(db).filter((r) => r.date >= month.from && r.date <= month.to);
    out.payroll = can(req, 'payroll') ? { people: (db.employees || []).filter((e) => e.active !== false).length } : null;
    out.counts = { receipts: { in: monthRec.filter((r) => r.dir === 'in').length, out: monthRec.filter((r) => r.dir === 'out').length }, boxes: openBoxes.length, boxesWaiting: review.n };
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
    const placeName = (id) => (id ? { ar: nameOfPlace(id), en: nameOfPlace(id, 'en') } : null);
    const rec = receiptsFor(req, receiptList(store.db)).filter((r) => (!range.from || r.date >= range.from) && (!range.to || r.date <= range.to)).map((r) => ({ ...r, placeName: placeName(r.placeId) || (r.boxId ? { ar: `صندوق ${r.who}`, en: `${r.who}'s box` } : null) }));
    const buf = excel.workbook(b, { lang, ...range, payroll: can(req, 'payroll'), receipts: rec });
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
      boxes: (db.boxes || []).filter((b) => !b.closedAt).map((b) => ({ id: b.id, name: b.name, code: ledger.boxCode(db, b.id) })),
      parties: finance.partiesOf(db).filter((p) => !p.archived && !p.gone).map((p) => ({ id: p.id, kind: p.kind, name: p.name })),
      partners: ledger.PARTNERS,
      categories: ledger.categoriesOf(db),
      monthly: monthlyList(db, today()),
      manual: ((bk.manual) || []).filter((m) => !m.void).slice(-50).reverse(),
      machines: (db.assets || []).filter((a) => a.opening && !a.void).map((a) => ({ id: a.id, name: a.name, cost: a.cost, scrap: a.scrap || 0, lifeMonths: a.lifeMonths, spent: a.spent || 0, date: a.date || null, sold: Boolean(a.disposed) })),
      accounts: ledger.chart(db),
      payLimit: deps.finSettings ? deps.finSettings().payLimit : 5000,
      today: today(),
    });
  });
  app.put('/api/admin/books/opening', guard, express.json({ limit: '16kb' }), (req, res) => {
    const b = req.body || {};
    if (!finance.isDay(b.startDate)) throw new HttpError(400, 'badDate');
    lockCheck(b.startDate);
    const { lines: typed, error } = ledger.cleanOpening(store.db, b);
    if (error) throw new HttpError(400, error);
    // (Stage 5: the machines owned on the start day, D-50: their cost and what was spread before; kept as assets too.)
    const mach = assets.cleanOpeningMachines(store.db, b.machines, () => crypto.randomUUID());
    if (mach.error) throw new HttpError(400, mach.error);
    const lines = [...typed, ...mach.lines];
    const auto = ledger.autoOpeningFor(store.db, b.startDate);
    const check = ledger.openingCheck(store.db, lines, auto);
    // (It must balance: the screen says «متوازنة ✓» or the difference, and refuses to save while it doesn't. §4.)
    if (!check.balanced) throw new HttpError(409, 'openingUnbalanced', { diff: check.diff });
    store.mutate((db) => {
      db.books = { ...(db.books || {}), startDate: b.startDate, opening: { at: new Date().toISOString(), ...who(req), lines } };
      // (A machine of the opening sold since keeps its sale; one left out of the form is taken out of the books.)
      const kept = new Map((db.assets || []).filter((a) => a.opening).map((a) => [a.id, a]));
      db.assets = [...(db.assets || []).filter((a) => !a.opening), ...mach.list.map((a) => ({ ...(kept.get(a.id) || { createdAt: new Date().toISOString(), ...who(req) }), ...a }))];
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

  // ==================== Receipt numbers (stage 2; D-24) ====================
  // Every write numbers the money records it made (src/acct-receipts.js assignMissing), under the store's lock and in
  // the same write, so no money route of src/app.js has to ask for a number itself.
  if (!store.mutate.acctReceipts) {
    const plain = store.mutate.bind(store);
    store.mutate = function mutateWithReceipts(fn) {
      return plain((db) => {
        const out = fn ? fn(db) : undefined;
        if (receipts.assignMissing(db)) movePhotos(db);
        return out;
      });
    };
    store.mutate.acctReceipts = true;
  }
  /** Numbers for records saved without one (before this code, or by a copy of the site without it): one write. */
  const numberNow = () => {
    const since = (store.db.books || {}).startDate;
    if (since && receipts.moneyRecords(store.db, since).some((x) => !x.holder.receiptNo)) store.mutate(() => {});
  };
  numberNow();
  const photosDir = path.join(deps.dataDir || '.', 'receipts');
  /** Photos kept under 'x-<id>' before a box expense had its number: moved to the number once it has one (D-31). */
  function movePhotos(db) {
    for (const x of db.boxExpenses || []) {
      const key = `x-${x.id}`;
      const list = (db.receiptPhotos || {})[key];
      if (!x.receiptNo || !list) continue;
      const to = receipts.keyOf(x.receiptNo);
      try {
        fs.mkdirSync(path.join(photosDir, to), { recursive: true });
        for (const p of list) fs.renameSync(path.join(photosDir, key, `${p.n}.jpg`), path.join(photosDir, to, `${p.n}.jpg`));
        fs.rmSync(path.join(photosDir, key), { recursive: true, force: true });
      } catch (e) { continue; }
      db.receiptPhotos[x.receiptNo] = list;
      delete db.receiptPhotos[key];
    }
  }
  const staffOf = () => (deps.staff ? deps.staff() : []).map((u) => ({ id: u.id, name: u.name || u.username, username: u.username, disabled: u.active === false }));
  const limitNow = () => Number((deps.finSettings ? deps.finSettings() : { payLimit: 5000 }).payLimit || 0);
  /**
   * The places money can be taken from, with what each holds in the books now (#187: a form that would take one below
   * zero asks first, «الخزنة فيها ١٥ ج.م. بس، متأكد؟»). `balance` is null before the books start.
   */
  const placesWithBalance = (db) => {
    const bal = (db.books || {}).startDate ? new Map(ledger.moneyNow(db, books()).places.map((p) => [p.id, p.balance])) : new Map();
    return finance.placesOf(db).filter((p) => !p.archived).map((p) => ({ id: p.id, name: p.name, kind: p.kind, balance: bal.has(p.id) ? bal.get(p.id) : null }));
  };
  const nameOfPlace = (id, lang = 'ar') => { const p = finance.placesOf(store.db).find((x) => x.id === id); return p ? (typeof p.name === 'object' ? p.name[lang] || p.name.en : p.name) : ''; };

  /**
   * Every receipt, newest first: [{ no, dir, date, who, what, placeId?, boxId?, amount, photos, manual, void, waiting,
   * source }]. Worked out from the records that carry a number (src/acct-receipts.js).
   */
  function receiptList(db) {
    const out = [];
    const photos = db.receiptPhotos || {};
    const add = (no, x) => { if (no) out.push({ no, dir: receipts.dirOfNo(no), photos: (photos[no] || []).length, ...x }); };
    const partyName = new Map(finance.partiesOf(db).map((p) => [p.id, p.name]));
    for (const o of db.orders || []) {
      const c = (o.customer && o.customer.name) || '';
      for (const r of (o.payment && o.payment.received) || []) add(r.receiptNo, { date: finance.dayOf(r.at), at: r.at, who: c, what: { en: `Order ${o.number}`, ar: `طلب ${o.number}` }, placeId: r.placeId || finance.placeForMethod(db, o.payment.method), amount: r.amount, source: { type: 'payment', id: o.id, no: o.number } });
      for (const r of o.refunds || []) add(r.receiptNo, { date: finance.dayOf(r.at), at: r.at, who: c, what: { en: `Refund on order ${o.number}`, ar: `استرجاع على الطلب ${o.number}` }, placeId: r.placeId || finance.placeForMethod(db, (o.payment || {}).method), amount: r.amount, source: { type: 'refund', id: o.id, no: o.number } });
    }
    const cat = (id) => ledger.categoryOf(db, id).name;
    for (const e of db.expenses || []) {
      const no = e.receiptNo || (e.paid && e.paid.receiptNo);
      add(no, { date: e.paid && e.paid.receiptNo ? e.paid.date : e.date, at: e.createdAt, who: e.description || '', what: cat(e.category), category: e.category, placeId: e.placeId || (e.paid && e.paid.placeId), amount: e.amount, void: Boolean(e.void), by: byOf(e.byName), source: { type: 'expense', id: e.id } });
    }
    for (const p of db.supPayments || []) add(p.receiptNo, { date: p.date, at: p.createdAt, who: partyName.get(p.partyId) || '', what: { en: 'Payment on account', ar: 'دفعة من حسابه' }, placeId: p.placeId, amount: p.amount, void: Boolean(p.void), by: byOf(p.byName), source: { type: 'supPayment', id: p.id, partyId: p.partyId } });
    for (const m of db.cashMoves || []) {
      if (!m.receiptNo) continue;
      const partner = ledger.partnerOf(m.partnerId);
      const what = m.kind === 'transfer' ? { en: `Transfer to ${nameOfPlace(m.to, 'en')}`, ar: `تحويل لـ ${nameOfPlace(m.to)}` } : { en: m.reason || m.kind, ar: { capital: 'رأس مال', drawings: 'سحب شريك', income: 'دخل تاني', fees: 'رسوم بنك أو محفظة', other: m.kind === 'deposit' ? 'فلوس داخلة' : 'سحب' }[m.reason] || '' };
      add(m.receiptNo, { date: m.date, at: m.createdAt, who: partner ? { ...partner.name } : m.note || '', what, placeId: m.kind === 'transfer' ? m.from : m.placeId, amount: Math.abs(m.amount), void: Boolean(m.void), by: byOf(m.byName), source: { type: 'cashMove', id: m.id } });
    }
    const boxName = new Map((db.boxes || []).map((b) => [b.id, b.name]));
    for (const m of db.boxMoves || []) add(m.receiptNo, { date: m.date, at: m.createdAt, who: boxName.get(m.boxId) || '', what: m.kind === 'close' ? { en: 'Box closed: money back', ar: 'قفل الصندوق: الباقي رجع' } : { en: 'Money for the box', ar: 'تزويد الصندوق' }, placeId: m.placeId, amount: m.amount, by: byOf(m.byName), source: { type: 'boxMove', id: m.id, boxId: m.boxId } });
    for (const x of db.boxExpenses || []) add(x.receiptNo, { date: x.date, at: x.createdAt, who: boxName.get(x.boxId) || '', what: { en: x.text, ar: x.text }, boxId: x.paidFromPlace ? null : x.boxId, fromBox: x.boxId, placeId: x.paidFromPlace || null, amount: x.amount, waiting: x.status === 'waiting', rejected: x.status === 'rejected', category: cat(x.categoryId), source: { type: 'boxExpense', id: x.id, boxId: x.boxId } });
    for (const r of db.manualReceipts || []) add(r.receiptNo, { date: r.date, at: r.createdAt, who: r.party ? (partyName.get(r.party) || r.party) : '', what: { en: r.text, ar: r.text }, placeId: r.placeId, amount: r.amount, manual: true, void: Boolean(r.void), by: byOf(r.byName), source: { type: 'manualReceipt', id: r.id } });
    const empName = new Map((db.employees || []).map((e) => [e.id, e.name]));
    for (const a of db.advances || []) add(a.receiptNo, { date: a.date, at: a.createdAt, who: empName.get(a.employeeId) || '', what: { en: 'Advance', ar: 'سلفة' }, placeId: a.placeId, amount: a.amount, void: Boolean(a.void), by: byOf(a.byName), source: { type: 'advance', id: a.id } });
    for (const [m, p] of Object.entries(db.payrolls || {})) for (const l of p.lines || []) for (const x of l.paid || []) add(x.receiptNo, { date: x.date, at: x.at, who: empName.get(l.employeeId) || '', what: { en: `Salary ${m}`, ar: `مرتب ${m}` }, placeId: x.placeId, amount: x.amount, by: byOf(x.byName), source: { type: 'salaryPaid', id: x.id, month: m } });
    for (const c of db.cheques || []) add(c.receiptNo, { date: c.date, at: c.createdAt, who: c.name, what: { en: `Cheque ${c.no} · ${c.bank}`, ar: `شيك ${c.no}، ${c.bank}` }, chequeAccount: c.dir === 'in' ? '1200' : '2200', amount: c.amount, void: Boolean(c.void), by: byOf(c.byName), chequeId: c.id, source: { type: 'cheque', id: c.id } });
    for (const a of db.assets || []) {
      if (a.opening) continue;
      if (a.from && a.from.placeId) add(a.receiptNo, { date: a.date, at: a.createdAt, who: a.name, what: { en: 'Machine bought', ar: 'أصل اتشرى' }, placeId: a.from.placeId, amount: a.cost, void: Boolean(a.void), by: byOf(a.byName), source: { type: 'asset', id: a.id } });
      if (a.disposed && a.disposed.price > 0) add(a.disposed.receiptNo, { date: a.disposed.date, at: a.disposed.at, who: a.name, what: { en: 'Machine sold', ar: 'أصل اتباع' }, placeId: a.disposed.placeId, amount: a.disposed.price, by: byOf(a.disposed.byName), source: { type: 'assetGone', id: a.id } });
    }
    for (const fn of RECEIPT_ROWS) out.push(...fn(db));
    return out.sort((a, b) => b.date.localeCompare(a.date) || b.no.localeCompare(a.no));
  }
  /**
   * A receipt as someone without `payroll` may read it (D-19, D-40): one that pays a salary (an expense under a
   * category whose account is 6300, and stage 4's salaries and advances) names no one and says «مرتبات <الشهر>».
   */
  const PAY_RECEIPTS = new Set(['salaryPaid', 'advance']);
  const isPayReceipt = (r) => PAY_RECEIPTS.has(r.source && r.source.type) || (r.source && r.source.type === 'expense' && ledger.categoryOf(store.db, r.category).code === '6300');
  const receiptsFor = (req, list) => (can(req, 'payroll') ? list : list.map((r) => (isPayReceipt(r) ? { ...r, who: '', what: { en: `Salaries ${r.date.slice(0, 7)}`, ar: `مرتبات ${r.date.slice(0, 7)}` }, salaries: true } : r)));
  /** Who may see a receipt's photos: Management and Finance; a box holder their own box's (decision 7). */
  // (A salary or advance receipt's photo (a signed slip names the person): Management only, like payroll. #181 review.)
  const mayPhotos = (req, row) => (row && isPayReceipt(row) && !can(req, 'payroll') ? false : can(req, 'books.edit') || Boolean(row && row.fromBox && (boxes.boxOf(store.db, row.fromBox) || {}).holderStaffId === (req.adminWho || {}).id));
  /**
   * A receipt by its number; or, for a box expense over the limit that has no number yet (it waits before paying),
   * 'x-<expense id>': its photos are kept under that key and shown with the expense once it is numbered (D-31).
   */
  const findReceipt = (no) => {
    if (/^x-[0-9a-f-]{36}$/.test(no)) {
      const x = (store.db.boxExpenses || []).find((e) => e.id === no.slice(2));
      return x ? { no, dir: 'out', date: x.date, who: (boxes.boxOf(store.db, x.boxId) || {}).name || '', what: { en: x.text, ar: x.text }, fromBox: x.boxId, amount: x.amount, source: { type: 'boxExpense', id: x.id, boxId: x.boxId } } : null;
    }
    if (/^c-[0-9a-f-]{36}$/.test(no)) {
      const c = (store.db.cheques || []).find((x) => x.id === no.slice(2));
      return c ? { no, dir: c.dir, date: c.date, who: c.name, what: { en: `Cheque ${c.no}`, ar: `شيك ${c.no}` }, amount: c.amount, chequeId: c.id, source: { type: 'cheque', id: c.id } } : null;
    }
    return receiptList(store.db).find((r) => r.no === no) || null;
  };

  app.get('/api/admin/books/receipts', guard, (req, res) => {
    numberNow();
    const q = req.query || {};
    const range = rangeOf(q);
    let list = receiptsFor(req, receiptList(store.db)).filter((r) => (!range.from || r.date >= range.from) && (!range.to || r.date <= range.to));
    const counts = { all: list.length, in: list.filter((r) => r.dir === 'in').length, out: list.filter((r) => r.dir === 'out').length, manual: list.filter((r) => r.manual).length, waiting: list.filter((r) => r.waiting).length };
    if (q.chip === 'in' || q.chip === 'out') list = list.filter((r) => r.dir === q.chip);
    if (q.chip === 'manual') list = list.filter((r) => r.manual);
    if (q.chip === 'waiting') list = list.filter((r) => r.waiting);
    if (String(q.q || '').trim()) list = list.filter((r) => receiptMatches(r, q.q));
    const size = 50;
    const page = Math.max(1, Number(q.page) || 1);
    const placeNames = Object.fromEntries(finance.placesOf(store.db).map((p) => [p.id, typeof p.name === 'object' ? p.name : { ar: p.name, en: p.name }]));
    res.json({ startDate: (store.db.books || {}).startDate || null, counts, total: list.length, page, pages: Math.max(1, Math.ceil(list.length / size)), receipts: list.slice((page - 1) * size, page * size), payLimit: limitNow(), placeNames });
  });
  /** One receipt: the voucher's details, its photos, and its entry (the lines the books made from it). */
  app.get('/api/admin/books/receipts/:no', guard, (req, res) => {
    const found = findReceipt(String(req.params.no));
    if (!found) throw new HttpError(404, 'receiptGone');
    const [row] = receiptsFor(req, [found]);
    const b = booksFor(req);
    const lines = b.entries.filter((e) => e.source && e.source.type === row.source.type && (e.source.id === row.source.id) && (!e.source.receiptNo || e.source.receiptNo === row.no))
      .flatMap((e) => e.lines.map((l) => ({ ...l, date: e.date, memo: e.memo })));
    const names = new Map(b.accounts.map((a) => [a.code, a.name]));
    res.json({ receipt: row, photos: ((store.db.receiptPhotos || {})[row.no] || []).map((p) => ({ n: p.n, at: p.at })), entry: lines.map((l) => ({ ...l, name: names.get(l.account) || l.account })), placeName: row.placeId ? { ar: nameOfPlace(row.placeId), en: nameOfPlace(row.placeId, 'en') } : null });
  });
  /** «+ إيصال بإيدك»: a receipt written by hand (in or out of a place, against an account). */
  function saveManualReceipt(req) {
    const { receipt, error } = receipts.cleanManual(store.db, req.body, { accounts: ledger.chart(store.db) });
    if (error) throw new HttpError(400, error);
    lockCheck(receipt.date);
    return store.mutate((db) => {
      db.manualReceipts ||= [];
      const r = { id: crypto.randomUUID(), ...receipt, createdAt: new Date().toISOString(), ...who(req) };
      db.manualReceipts.push(r);
      return r;
    });
  }
  const manualSaid = (r) => say(`Receipt ${r.receiptNo} by hand: ${money(r.amount, 'en')}`, `إيصال بإيدك ${r.receiptNo}: ${money(r.amount, 'ar')}`);
  app.post('/api/admin/books/receipts', guard, express.json({ limit: '4kb' }), (req, res) => {
    const r = saveManualReceipt(req);
    res.locals.summary = manualSaid(r);
    res.status(201).json(r);
  });
  app.delete('/api/admin/books/receipts/:no', guard, (req, res) => {
    const r = (store.db.manualReceipts || []).find((x) => x.receiptNo === req.params.no && !x.void);
    if (!r) throw new HttpError(404, 'receiptGone');
    lockCheck(r.date);
    store.mutate((db) => { const x = db.manualReceipts.find((y) => y.id === r.id); x.void = { at: new Date().toISOString(), ...who(req) }; });
    res.locals.summary = say(`Cancelled receipt ${r.receiptNo}`, `لغى الإيصال ${r.receiptNo}`);
    res.json({ ok: true });
  });
  // ---- Photos: up to 5 per receipt, Management and Finance (and a box holder their own box's) ----
  app.post('/api/admin/books/receipts/:no/photos', guard, express.raw({ type: () => true, limit: '6mb' }), async (req, res, next) => {
    try {
      const row = findReceipt(String(req.params.no));
      if (!row) throw new HttpError(404, 'receiptGone');
      if (!mayPhotos(req, row)) throw new HttpError(403, 'noPermission');
      const buf = req.body;
      if (!Buffer.isBuffer(buf) || !buf.length || buf.length > receipts.MAX_PHOTO_BYTES) throw new HttpError(400, 'photoBad');
      const head = buf.subarray(0, 12);
      const isImg = (head[0] === 0xff && head[1] === 0xd8) || head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) || (head.toString('latin1', 0, 4) === 'RIFF' && head.toString('latin1', 8, 12) === 'WEBP');
      if (!isImg) throw new HttpError(400, 'photoBad');
      // (Kept as a JPEG at most 1600 px, its hidden details (place, camera) dropped: what is kept is the picture.)
      let jpg;
      try { jpg = await require('sharp')(buf, { limitInputPixels: 60e6, failOn: 'truncated' }).rotate().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer(); } catch (e) { throw new HttpError(400, 'photoBad'); }
      const key = receipts.keyOf(row.no) || row.no;
      const n = store.mutate((db) => {
        db.receiptPhotos ||= {};
        const list = db.receiptPhotos[row.no] || [];
        if (list.length >= receipts.MAX_PHOTOS) throw new HttpError(409, 'photoMax');
        const next = list.reduce((m, p) => Math.max(m, p.n), 0) + 1;
        fs.mkdirSync(path.join(photosDir, key), { recursive: true });
        fs.writeFileSync(path.join(photosDir, key, `${next}.jpg`), jpg);
        db.receiptPhotos[row.no] = [...list, { n: next, at: new Date().toISOString(), by: (req.adminWho || {}).id || null }];
        return next;
      });
      res.locals.summary = say(`A photo on receipt ${row.no}`, `صورة على الإيصال ${row.no}`);
      res.status(201).json({ n });
    } catch (e) { next(e); }
  });
  app.get('/api/admin/books/receipts/:no/photos/:n', guard, (req, res) => {
    const row = findReceipt(String(req.params.no));
    if (!row) throw new HttpError(404, 'receiptGone');
    if (!mayPhotos(req, row)) throw new HttpError(403, 'noPermission');
    const n = Number(req.params.n);
    if (!((store.db.receiptPhotos || {})[row.no] || []).some((p) => p.n === n)) throw new HttpError(404, 'notFound');
    res.set('Cache-Control', 'private, no-store');
    const file = path.join(photosDir, receipts.keyOf(row.no) || row.no, `${n}.jpg`);
    if (!fs.existsSync(file)) throw new HttpError(404, 'notFound'); // (a photo listed but its file gone: 404, not 500)
    res.type('image/jpeg').send(fs.readFileSync(file));
  });
  app.delete('/api/admin/books/receipts/:no/photos/:n', guard, (req, res) => {
    const row = findReceipt(String(req.params.no));
    if (!row) throw new HttpError(404, 'receiptGone');
    if (!mayPhotos(req, row)) throw new HttpError(403, 'noPermission');
    const n = Number(req.params.n);
    store.mutate((db) => {
      const list = (db.receiptPhotos || {})[row.no] || [];
      if (!list.some((p) => p.n === n)) throw new HttpError(404, 'notFound');
      db.receiptPhotos[row.no] = list.filter((p) => p.n !== n);
    });
    // (The file goes too: a photo taken back by mistake is not kept anywhere.)
    try { fs.rmSync(path.join(photosDir, receipts.keyOf(row.no) || row.no, `${n}.jpg`), { force: true }); } catch (e) { /* gone */ }
    res.locals.summary = say(`Removed a photo from receipt ${row.no}`, `شال صورة من الإيصال ${row.no}`);
    res.json({ ok: true });
  });

  // ==================== «الصناديق الفرعية» (Management: boxes.review; Finance reads) ====================
  const boxFor = (id, { open = true } = {}) => {
    const b = boxes.boxOf(store.db, String(id || ''));
    if (!b || (open && b.closedAt)) throw new HttpError(404, 'boxGone');
    return b;
  };
  const expenseFor = (id) => {
    const x = (store.db.boxExpenses || []).find((e) => e.id === id && !e.void);
    if (!x) throw new HttpError(404, 'notFound');
    return x;
  };
  /** A box as the screens show it: its numbers and, when asked, its expenses (newest first) with their photos. */
  function boxView(db, b, { full = false } = {}) {
    const st = boxes.boxState(db, b);
    const holder = staffOf().find((s) => s.id === b.holderStaffId);
    const out = { id: b.id, name: b.name, job: b.job || '', holderStaffId: b.holderStaffId, holder: holder ? holder.name : b.name, placeId: b.placeId, since: ((db.boxMoves || []).find((m) => m.boxId === b.id && m.kind === 'fund') || {}).date || null, closedAt: b.closedAt || null, ...st };
    if (full) {
      const photos = db.receiptPhotos || {};
      out.expenses = (db.boxExpenses || []).filter((x) => x.boxId === b.id && !x.void).map((x) => ({ ...x, category: ledger.categoryOf(db, x.categoryId).name, photoKey: x.receiptNo || `x-${x.id}`, photos: (photos[x.receiptNo || `x-${x.id}`] || []).map((p) => p.n) })).sort((a, c) => c.date.localeCompare(a.date) || String(c.createdAt).localeCompare(String(a.createdAt)));
      out.moves = (db.boxMoves || []).filter((m) => m.boxId === b.id && !m.void).sort((a, c) => c.date.localeCompare(a.date));
    }
    return out;
  }
  app.get('/api/admin/books/boxes', guard, (req, res) => {
    const db = store.db;
    const list = (db.boxes || []).filter((b) => !b.closedAt || req.query.closed === '1').map((b) => boxView(db, b));
    const sum = (k) => ledger.round2(list.reduce((n, x) => n + (x[k] || 0), 0));
    const one = req.query.id ? (db.boxes || []).find((b) => b.id === req.query.id) : null;
    res.json({
      boxes: list, totals: { given: sum('given'), spent: sum('spent'), left: sum('left'), waiting: sum('waiting'), approvedSinceRefill: sum('approvedSinceRefill') },
      box: one ? boxView(db, one, { full: true }) : null, limit: limitNow(),
      staff: can(req, 'boxes.review') ? staffOf().filter((s) => !s.disabled && !boxes.holderBox(db, s.id)) : [],
      places: placesWithBalance(db),
      categories: ledger.categoriesOf(db).filter((c) => !c.archived),
      review: can(req, 'boxes.review'),
    });
  });
  /** «+ صندوق جديد»: a box for a staff member, with its first money from a place. */
  app.post('/api/admin/books/boxes', guard, express.json({ limit: '2kb' }), (req, res) => {
    const { box, fund, error } = boxes.cleanNewBox(store.db, req.body, { staff: staffOf(), today: today() });
    if (error) throw new HttpError(400, error);
    lockCheck(fund.date);
    const out = store.mutate((db) => {
      db.boxes ||= [];
      db.boxMoves ||= [];
      if (boxes.holderBox(db, box.holderStaffId)) throw new HttpError(409, 'boxExists');
      const b = { id: crypto.randomUUID(), ...box, createdAt: new Date().toISOString(), ...who(req) };
      db.boxes.push(b);
      db.boxMoves.push({ id: crypto.randomUUID(), boxId: b.id, ...fund, createdAt: b.createdAt, ...who(req) });
      return b;
    });
    res.locals.summary = say(`New box for ${out.name}: ${money(fund.amount, 'en')}`, `صندوق جديد لـ ${out.name}: ${money(fund.amount, 'ar')}`);
    res.status(201).json(boxView(store.db, out, { full: true }));
  });
  /** «زوّد الصندوق بـ …»: the approved total since the last refill (or an amount typed), from a place. */
  app.post('/api/admin/books/boxes/:id/refill', guard, express.json({ limit: '1kb' }), (req, res) => {
    const b = boxFor(req.params.id);
    const st = boxes.boxState(store.db, b);
    const body = req.body || {};
    const amount = body.amount == null || body.amount === '' ? st.approvedSinceRefill : finance.amountOf(body.amount);
    if (!(amount > 0)) throw new HttpError(400, amount === 0 ? 'nothingToRefill' : 'badAmount');
    const placeId = body.placeId || b.placeId;
    if (!finance.placesOf(store.db).some((p) => p.id === placeId && !p.archived)) throw new HttpError(400, 'badPlace');
    const date = finance.isDay(body.date) ? body.date : today();
    lockCheck(date);
    store.mutate((db) => { db.boxMoves ||= []; db.boxMoves.push({ id: crypto.randomUUID(), boxId: b.id, kind: 'refill', amount, placeId, date, createdAt: new Date().toISOString(), ...who(req) }); });
    res.locals.summary = say(`Refilled ${b.name}'s box: ${money(amount, 'en')}`, `زوّد صندوق ${b.name}: ${money(amount, 'ar')}`);
    res.json(boxView(store.db, boxes.boxOf(store.db, b.id), { full: true }));
  });
  /** «اقفل الصندوق»: what is left goes back to a place; the box keeps its history. */
  app.post('/api/admin/books/boxes/:id/close', guard, express.json({ limit: '1kb' }), (req, res) => {
    const b = boxFor(req.params.id);
    const st = boxes.boxState(store.db, b);
    // (#191: not while a spend of it waits for review, or a request over the limit for a decision: closed first, it
    // would wait for good with nobody pointed to it.)
    const undecided = st.waitingN + st.requests.length;
    if (undecided) {
      const lang = deps.langOf ? deps.langOf(req) : 'ar';
      throw new HttpError(409, undecided === 1 ? 'boxWaitingOne' : 'boxWaitingMany', { n: lang === 'ar' ? undecided.toLocaleString('ar-EG') : String(undecided) });
    }
    const placeId = (req.body || {}).placeId || b.placeId;
    if (!finance.placesOf(store.db).some((p) => p.id === placeId && !p.archived)) throw new HttpError(400, 'badPlace');
    lockCheck(today());
    store.mutate((db) => {
      const x = db.boxes.find((y) => y.id === b.id);
      if (st.left > 0) db.boxMoves.push({ id: crypto.randomUUID(), boxId: b.id, kind: 'close', amount: st.left, placeId, date: today(), createdAt: new Date().toISOString(), ...who(req) });
      x.closedAt = new Date().toISOString();
    });
    res.locals.summary = say(`Closed ${b.name}'s box (${money(st.left, 'en')} back)`, `قفل صندوق ${b.name} (رجع ${money(st.left, 'ar')})`);
    res.json({ ok: true });
  });
  /** Approve an expense spent from a box (it counts as an expense now: Management's answer 2). */
  app.post('/api/admin/books/box-expenses/:id/approve', guard, express.json({ limit: '1kb' }), (req, res) => {
    const x = expenseFor(req.params.id);
    if (x.status !== 'waiting') throw new HttpError(409, 'boxExpenseDone');
    lockCheck(today());
    store.mutate((db) => { const e = db.boxExpenses.find((y) => y.id === x.id); e.status = 'approved'; e.review = { at: new Date().toISOString(), ...who(req) }; });
    res.locals.summary = say(`Approved a box expense: ${x.text} (${money(x.amount, 'en')})`, `اعتمد مصروف صندوق: ${x.text} (${money(x.amount, 'ar')})`);
    res.json({ ok: true });
  });
  /** Reject it (why is required): the person owes it, taken from their salary (decision 5c). */
  app.post('/api/admin/books/box-expenses/:id/reject', guard, express.json({ limit: '1kb' }), (req, res) => {
    const x = expenseFor(req.params.id);
    if (x.status !== 'waiting' && x.status !== 'request') throw new HttpError(409, 'boxExpenseDone');
    const why = String((req.body || {}).why || '').replace(/\s+/g, ' ').trim().slice(0, 200);
    if (!why) throw new HttpError(400, 'rejectWhy');
    lockCheck(today());
    store.mutate((db) => { const e = db.boxExpenses.find((y) => y.id === x.id); e.status = x.status === 'request' ? 'refused' : 'rejected'; e.review = { at: new Date().toISOString(), ...who(req), why }; });
    res.locals.summary = say(`Rejected a box expense: ${x.text} (${why})`, `رفض مصروف صندوق: ${x.text} (${why})`);
    res.json({ ok: true });
  });
  /**
   * An expense over the limit, waiting BEFORE it is paid: Management chooses how (decision 5, the two ways):
   * { way: 'main', placeId } paid from that place, or { way: 'refill', placeId } the box refilled by what it lacks first.
   * Either way the receipt names the box it was for.
   */
  app.post('/api/admin/books/box-expenses/:id/decide', guard, express.json({ limit: '1kb' }), (req, res) => {
    const x = expenseFor(req.params.id);
    if (x.status !== 'request') throw new HttpError(409, 'boxExpenseDone');
    const b = boxFor(x.boxId);
    const body = req.body || {};
    if (body.way !== 'main' && body.way !== 'refill') throw new HttpError(400, 'badWay');
    const st = boxes.boxState(store.db, b);
    // (#194: "refill first" when the box already holds enough: nothing moves into it, so no place is asked for; it is
    // paid from the box. Recorded as way 'box'.)
    const lackNow = ledger.round2(Math.max(0, x.amount - st.left));
    const placeId = body.placeId || b.placeId;
    if ((body.way === 'main' || lackNow > 0) && !finance.placesOf(store.db).some((p) => p.id === placeId && !p.archived)) throw new HttpError(400, 'badPlace');
    lockCheck(today());
    const now = new Date().toISOString();
    store.mutate((db) => {
      const e = db.boxExpenses.find((y) => y.id === x.id);
      if (body.way === 'main') {
        Object.assign(e, { status: 'approved', paidFromPlace: placeId, review: { at: now, ...who(req), way: 'main' } });
      } else {
        const lack = ledger.round2(Math.max(0, x.amount - st.left));
        if (lack > 0) db.boxMoves.push({ id: crypto.randomUUID(), boxId: b.id, kind: 'refill', amount: lack, placeId, date: today(), createdAt: now, ...who(req), forExpense: x.id });
        // (Paid from the box once it has the money: approved at once, Management having said yes before paying.)
        Object.assign(e, { status: 'approved', date: today(), createdAt: new Date(Date.parse(now) + 1).toISOString(), review: { at: new Date(Date.parse(now) + 2).toISOString(), ...who(req), way: lack > 0 ? 'refill' : 'box' } });
      }
    });
    res.locals.summary = say(`Approved before paying: ${x.text} (${money(x.amount, 'en')}, ${body.way === 'main' ? 'from the main cash box' : lackNow > 0 ? 'box refilled first' : 'paid from the box, it had enough'})`, `وافق قبل الدفع: ${x.text} (${money(x.amount, 'ar')}، ${body.way === 'main' ? 'من الخزنة الرئيسية' : lackNow > 0 ? 'الصندوق اتزوّد الأول' : 'اتدفع من الصندوق، كان فيه كفاية'})`);
    res.json({ ok: true });
  });

  // ==================== «صندوقي»: a holder's own box (anyone signed in; only their own) ====================
  app.get('/api/admin/books/mybox', guard, (req, res) => {
    const b = boxes.holderBox(store.db, (req.adminWho || {}).id);
    if (!b) return res.json({ box: null });
    const v = boxView(store.db, b, { full: true });
    // (Their own rejected ones, and what they owe: Management's reason shown to them.)
    res.json({ box: { ...v, owed: v.rejected, moves: undefined }, limit: limitNow(), categories: ledger.categoriesOf(store.db).filter((c) => !c.archived).map((c) => ({ id: c.id, name: c.name })) });
  });
  app.post('/api/admin/books/mybox/expenses', guard, express.json({ limit: '2kb' }), (req, res) => {
    const b = boxes.holderBox(store.db, (req.adminWho || {}).id);
    if (!b) throw new HttpError(404, 'noBox');
    const { expense, error } = boxes.cleanExpense(store.db, req.body, { today: today(), limit: limitNow() });
    if (error) throw new HttpError(400, error);
    lockCheck(expense.date);
    const st = boxes.boxState(store.db, b);
    // (Within the limit it is paid from the box, so the box must have it; over the limit Management decides first.)
    if (expense.status === 'waiting' && expense.amount > st.left + 0.004) throw new HttpError(409, 'boxNotEnough', { left: money(st.left, deps.langOf ? deps.langOf(req) : 'ar') });
    const out = store.mutate((db) => {
      db.boxExpenses ||= [];
      const x = { id: crypto.randomUUID(), boxId: b.id, ...expense, createdAt: new Date().toISOString(), ...who(req) };
      db.boxExpenses.push(x);
      return x;
    });
    res.locals.summary = say(`Box expense: ${out.text} (${money(out.amount, 'en')})${out.status === 'request' ? ', waits for Management before paying' : ''}`, `مصروف صندوق: ${out.text} (${money(out.amount, 'ar')})${out.status === 'request' ? '، مستني موافقة الإدارة قبل الدفع' : ''}`);
    res.status(201).json(out);
  });

  // ==================== «الشيكات» (stage 3; Finance records them and moves them: Management's answer C) ====================
  const chequeFor = (id) => {
    const c = (store.db.cheques || []).find((x) => x.id === id && !x.void);
    if (!c) throw new HttpError(404, 'chequeGone');
    return c;
  };
  app.get('/api/admin/books/cheques', guard, (req, res) => {
    const db = store.db;
    const t = today();
    const dir = req.query.dir === 'out' ? 'out' : 'in';
    const photos = db.receiptPhotos || {};
    const view = (c) => ({ ...c, days: cheques.daysTo(c.dueDate, t), open: cheques.isOpen(c), photos: (photos[`c-${c.id}`] || []).map((p) => p.n), next: cheques.NEXT[c.dir][c.status] || [] });
    const list = (db.cheques || []).filter((c) => c.dir === dir && !c.void).map(view).sort((a, b) => (Number(b.open) - Number(a.open)) || a.dueDate.localeCompare(b.dueDate));
    const one = req.query.id ? (db.cheques || []).find((c) => c.id === req.query.id && !c.void) : null;
    res.json({
      dir, list, totals: { in: cheques.totals(db, 'in'), out: cheques.totals(db, 'out') }, counts: { in: (db.cheques || []).filter((c) => c.dir === 'in' && !c.void).length, out: (db.cheques || []).filter((c) => c.dir === 'out' && !c.void).length },
      due: cheques.dueSoon(db, t).map(view), one: one ? view(one) : null, today: t,
      bank: ledger.moneyNow(db, books()).places.filter((p) => p.kind === 'bank'),
      places: placesWithBalance(db),
      parties: finance.partiesOf(db).filter((p) => !p.archived && !p.gone).map((p) => ({ id: p.id, name: p.name, kind: p.kind })),
      accounts: ledger.chart(db).filter((a) => cheques.allowedAccounts(db).includes(a.code) && a.code !== '2100' && a.code !== '2150').map((a) => ({ code: a.code, name: a.name })),
      payLimit: limitNow(),
    });
  });
  function saveCheque(req) {
    const { cheque, error } = cheques.cleanCheque(store.db, req.body);
    if (error) throw new HttpError(400, error);
    lockCheck(cheque.date);
    return store.mutate((db) => {
      db.cheques ||= [];
      const now = new Date().toISOString();
      const c = { id: crypto.randomUUID(), ...cheque, history: [{ status: cheque.status, date: cheque.date, at: now, ...who(req) }], createdAt: now, ...who(req) };
      db.cheques.push(c);
      return c;
    });
  }
  const chequeSaid = (c) => say(`Cheque ${c.no} ${c.dir === 'in' ? 'received from' : 'paid to'} ${c.name}: ${money(c.amount, 'en')}, due ${c.dueDate}`, `شيك ${c.no} ${c.dir === 'in' ? 'من' : 'لـ'} ${c.name}: ${money(c.amount, 'ar')}، ميعاده ${c.dueDate}`);
  app.post('/api/admin/books/cheques', guard, express.json({ limit: '2kb' }), (req, res) => {
    const c = saveCheque(req);
    res.locals.summary = chequeSaid(c);
    res.status(201).json(c);
  });
  /** A cheque moved through its statuses: { status, date, placeId? } (deposited, cleared, bounced; cashed, cancelled). */
  app.post('/api/admin/books/cheques/:id/status', guard, express.json({ limit: '1kb' }), (req, res) => {
    const c = chequeFor(req.params.id);
    const { move, error } = cheques.cleanMove(store.db, c, req.body);
    if (error) throw new HttpError(400, error);
    lockCheck(move.date);
    const out = store.mutate((db) => {
      const x = db.cheques.find((y) => y.id === c.id);
      if (!(cheques.NEXT[x.dir][x.status] || []).includes(move.status)) throw new HttpError(409, 'chequeStatus');
      x.status = move.status;
      if (move.placeId) x.placeId = move.placeId;
      x.history = [...(x.history || []), { ...move, at: new Date().toISOString(), ...who(req) }];
      return x;
    });
    const words = { deposited: ['deposited', 'اتودع'], cleared: ['cleared', 'اتصرف'], cashed: ['cashed', 'اتصرف'], bounced: ['bounced', 'رجع'], cancelled: ['cancelled', 'اتلغى'], held: ['back in hand', 'رجع في إيدنا'] }[move.status];
    res.locals.summary = say(`Cheque ${c.no} ${words[0]}`, `الشيك ${c.no} ${words[1]}`);
    res.json(out);
  });

  // ---- The morning message to Management: cheques due within 3 days (decision 5; plan §10.3) ----
  /**
   * Once a day, from 8:00 Cairo time, Management gets one message (email, and WhatsApp when it is set up) listing the
   * cheques due within 3 days; each cheque listed is marked `remindedAt`. Under the store's lock, so two copies of the
   * site never send it twice (`books.morningSent`). Only where timers run (not in tests). D-38.
   */
  async function morning({ force = false } = {}) {
    const t = today();
    const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: process.env.SHOP_TIMEZONE || 'Africa/Cairo', hour: '2-digit', hour12: false }).format(new Date()));
    if (!force && (hour < 8 || ((store.db.books || {}).morningSent === t))) return null;
    let list = [];
    store.mutate((db) => {
      if (!force && (db.books || {}).morningSent === t) return;
      list = cheques.dueSoon(db, t);
      db.books = { ...(db.books || {}), morningSent: t };
      for (const c of db.cheques || []) if (list.some((x) => x.id === c.id)) c.remindedAt = t;
    });
    if (!list.length) return { sent: false, n: 0 };
    const lang = process.env.ADMIN_LANG === 'en' ? 'en' : 'ar';
    const line = (c) => {
      const d = cheques.daysTo(c.dueDate, t);
      const when = lang === 'ar' ? (d < 0 ? `متأخر ${-d} يوم` : d === 0 ? 'النهارده' : `بعد ${d} يوم`) : (d < 0 ? `${-d} days late` : d === 0 ? 'today' : `in ${d} days`);
      return lang === 'ar' ? `• شيك ${c.no} ${c.dir === 'in' ? 'من' : 'لـ'} ${c.name}: ${money(c.amount, 'ar')}، ميعاده ${c.dueDate} (${when})` : `• Cheque ${c.no} ${c.dir === 'in' ? 'from' : 'to'} ${c.name}: ${money(c.amount, 'en')}, due ${c.dueDate} (${when})`;
    };
    const head = lang === 'ar' ? `🏦 شيكات ميعادها خلال ٣ أيام (${list.length})` : `🏦 Cheques due within 3 days (${list.length})`;
    const text = [head, ...list.map(line)].join('\n');
    const notify = deps.notify || require('./notify');
    const sent = {};
    try { if (process.env.ADMIN_EMAIL && notify.emailReady && notify.emailReady()) { await notify.emailTo(process.env.ADMIN_EMAIL, lang === 'ar' ? `إبداع · ${head}` : `ebda3 · ${head}`, `<pre dir="auto" style="font:14px/1.6 Arial,sans-serif;white-space:pre-wrap">${text.replace(/[&<>]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch]))}</pre>`, text); sent.email = true; } } catch (e) { console.warn('[books] morning email', e.message); }
    // (WhatsApp the way src/notify.js sends Management's alerts (CallMeBot, the same settings), D-38.)
    try {
      const phone = (process.env.CALLMEBOT_PHONE || '').trim();
      const key = (process.env.CALLMEBOT_APIKEY || '').trim();
      if (phone && key) {
        const url = `${(process.env.CALLMEBOT_URL || 'https://api.callmebot.com/whatsapp.php').trim()}?phone=${encodeURIComponent(phone)}&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(key)}`;
        const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
        sent.whatsApp = r.ok;
      }
    } catch (e) { console.warn('[books] morning WhatsApp', e.message); }
    return { sent: true, n: list.length, text, ...sent };
  }
  if (deps.timers) setInterval(() => { morning().catch((e) => console.warn('[books] morning', e.message)); }, 15 * 60e3).unref();

  // ==================== «المرتبات» (stage 4; Management only: `payroll`) ====================
  const employeeFor = (id) => {
    const e = (store.db.employees || []).find((x) => x.id === id);
    if (!e) throw new HttpError(404, 'badEmployee');
    return e;
  };
  const monthOf = (m) => {
    if (!payroll.MONTH_RE.test(String(m || ''))) throw new HttpError(400, 'badMonth');
    return String(m);
  };
  /**
   * The first month before `month` that still waits to be approved (#199): from the books' start month (or, before a
   * start, the first month anyone started), a month with someone to pay that is not approved. null: none.
   */
  function payrollEarlier(db, month) {
    const starts = (db.employees || []).filter((e) => e.active !== false && e.from).map((e) => e.from.slice(0, 7)).sort();
    const start = ((db.books || {}).startDate || '').slice(0, 7) || starts[0];
    if (!start) return null;
    for (let m = start; m < month; m = addMonths(m, 1)) {
      const p = (db.payrolls || {})[m];
      if (p && p.status === 'approved') continue;
      if (payroll.draftLines(db, m, (p && p.typed) || {}).length) return m;
    }
    return null;
  }
  const monthLabel = (ym, lang) => new Date(`${ym}-15T12:00:00Z`).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  /** A month as the screen shows it: stored (draft or approved) or proposed, with each person, totals and advances. */
  function monthView(db, month) {
    const stored = (db.payrolls || {})[month];
    const lines = stored && stored.status === 'approved' ? stored.lines : payroll.draftLines(db, month, (stored && stored.typed) || {});
    const emp = new Map((db.employees || []).map((e) => [e.id, e]));
    const staff = new Set(staffOf().map((s) => s.id));
    return {
      month, status: stored ? stored.status : 'draft', approvedAt: stored && stored.approvedAt, approvedBy: stored && stored.byName,
      lines: lines.map((l) => {
        const e = emp.get(l.employeeId) || {};
        const advances = (db.advances || []).filter((a) => a.employeeId === l.employeeId && !a.void);
        return { ...l, name: e.name, job: e.job || '', pay: e.pay, phone: e.phone || '', login: Boolean(e.staffId && staff.has(e.staffId)), payPlaceId: e.payPlaceId || null, paidAmount: payroll.paidOf(l), advancesLeft: payroll.advancesLeft(db, l.employeeId), advances: advances.map((a) => ({ id: a.id, date: a.date, amount: a.amount, plan: a.plan, schedule: payroll.advanceSchedule(a) })) };
      }),
      totals: payroll.monthTotals({ lines }),
    };
  }
  app.get('/api/admin/books/payroll', guard, (req, res) => {
    const db = store.db;
    const month = req.query.month ? monthOf(req.query.month) : today().slice(0, 7);
    const months = [...new Set([...Object.keys(db.payrolls || {}), month, today().slice(0, 7)])].sort().reverse();
    res.json({
      ...monthView(db, month), months,
      employees: (db.employees || []).map((e) => ({ ...e, login: Boolean(e.staffId) })),
      staff: staffOf().filter((s) => !s.disabled),
      places: placesWithBalance(db),
    });
  });
  app.post('/api/admin/books/employees', guard, express.json({ limit: '2kb' }), (req, res) => {
    const { employee, error } = payroll.cleanEmployee(store.db, req.body, { staff: staffOf() });
    if (error) throw new HttpError(400, error);
    const out = store.mutate((db) => {
      db.employees ||= [];
      const e = { id: crypto.randomUUID(), ...employee, from: today(), createdAt: new Date().toISOString(), ...who(req) };
      db.employees.push(e);
      return e;
    });
    res.locals.summary = say(`New employee: ${out.name}`, `موظف جديد: ${out.name}`);
    res.status(201).json(out);
  });
  app.put('/api/admin/books/employees/:id', guard, express.json({ limit: '2kb' }), (req, res) => {
    const cur = employeeFor(req.params.id);
    const { employee, error } = payroll.cleanEmployee(store.db, { ...req.body, id: cur.id }, { staff: staffOf() });
    if (error) throw new HttpError(400, error);
    const out = store.mutate((db) => { const e = db.employees.find((x) => x.id === cur.id); Object.keys(e).forEach((k) => { if (!['id', 'from', 'createdAt', 'by', 'byName'].includes(k)) delete e[k]; }); Object.assign(e, employee); return e; });
    res.locals.summary = say(`Employee details: ${out.name}`, `بيانات موظف: ${out.name}`);
    res.json(out);
  });
  /** «+ سلفة»: an advance, taken back all from the next salary or over N months (Management's answer 7). */
  app.post('/api/admin/books/advances', guard, express.json({ limit: '1kb' }), (req, res) => {
    const { advance, error } = payroll.cleanAdvance(store.db, req.body);
    if (error) throw new HttpError(400, error);
    lockCheck(advance.date);
    const out = store.mutate((db) => {
      db.advances ||= [];
      const a = { id: crypto.randomUUID(), ...advance, createdAt: new Date().toISOString(), ...who(req) };
      db.advances.push(a);
      return a;
    });
    const e = employeeFor(out.employeeId);
    res.locals.summary = say(`Advance to ${e.name}: ${money(out.amount, 'en')}`, `سلفة لـ ${e.name}: ${money(out.amount, 'ar')}`);
    res.status(201).json({ ...out, schedule: payroll.advanceSchedule(out) });
  });
  /** The month's typed parts (days or pieces, extra, other deductions, what is taken back), kept as a draft. */
  app.put('/api/admin/books/payroll/:month', guard, express.json({ limit: '32kb' }), (req, res) => {
    const month = monthOf(req.params.month);
    if (((store.db.payrolls || {})[month] || {}).status === 'approved') throw new HttpError(409, 'payrollApproved');
    // Only what was sent changes: each worker's box sent is set (emptied: cleared), the others are kept as saved. The
    // page sent only the boxes typed since it opened the month, and every other worker's saved days, pieces, extras
    // and deductions were wiped (#282 F1).
    const sent = {};
    const FIELDS = ['units', 'extra', 'otherDeduct', 'advanceBack', 'owedBack', 'extraWhy', 'otherWhy'];
    for (const [id, x] of Object.entries((req.body || {}).typed || {})) {
      if (!(store.db.employees || []).some((e) => e.id === id) || !x || typeof x !== 'object') continue;
      const n = (v, places = 2) => (v === '' || v == null ? null : finance.amountOf(v, { min: 0, places }));
      const parse = { units: (v) => n(v, 3), extra: n, otherDeduct: n, advanceBack: n, owedBack: n, extraWhy: (v) => (v ? String(v).slice(0, 120) : null), otherWhy: (v) => (v ? String(v).slice(0, 120) : null) };
      sent[id] = {};
      for (const f of FIELDS) if (Object.prototype.hasOwnProperty.call(x, f)) { const v = parse[f](x[f]); if (v !== undefined) sent[id][f] = v; }
    }
    store.mutate((db) => {
      db.payrolls ||= {};
      const typed = JSON.parse(JSON.stringify(((db.payrolls[month] || {}).typed) || {}));
      for (const [id, fields] of Object.entries(sent)) {
        const line = { ...(typed[id] || {}) };
        for (const [f, v] of Object.entries(fields)) { if (v === null) delete line[f]; else line[f] = v; }
        if (Object.keys(line).length) typed[id] = line; else delete typed[id];
      }
      db.payrolls[month] = { status: 'draft', typed, at: new Date().toISOString(), ...who(req) };
    });
    res.json(monthView(store.db, month));
  });
  /** «اعتمد الشهر»: the lines are fixed as proposed; the books count the month's salaries (Dr 6300 / Cr 2400). */
  app.post('/api/admin/books/payroll/:month/approve', guard, express.json({ limit: '1kb' }), (req, res) => {
    const month = monthOf(req.params.month);
    // (#199, Management's decision: a month that hasn't come is not approved, and the months are approved in order: an
    // earlier one with someone to pay (from the books' start month) still a draft is approved first. Out of order, an
    // advance's instalment was taken twice.)
    if (month > today().slice(0, 7)) throw new HttpError(409, 'payrollFuture');
    const earlier = payrollEarlier(store.db, month);
    if (earlier) throw new HttpError(409, 'payrollEarlier', { month: monthLabel(earlier, deps.langOf ? deps.langOf(req) : 'ar') });
    lockCheck(payroll.postDay(month, new Date().toISOString()));
    const out = store.mutate((db) => {
      db.payrolls ||= {};
      const cur = db.payrolls[month];
      if (cur && cur.status === 'approved') throw new HttpError(409, 'payrollApproved');
      const lines = payroll.draftLines(db, month, (cur && cur.typed) || {});
      // (A line below zero (deductions over the pay) is not approved: the books would take an advance back that nobody
      // was paid. #181 review.)
      if (lines.some((l) => l.gross < 0 || l.net < 0)) throw new HttpError(400, 'payrollNegative');
      db.payrolls[month] = { status: 'approved', typed: (cur && cur.typed) || {}, lines, approvedAt: new Date().toISOString(), ...who(req) };
      return payroll.monthTotals({ lines });
    });
    res.locals.summary = say(`Approved the salaries of ${month}: ${money(out.gross, 'en')}`, `اعتمد مرتبات ${month}: ${money(out.gross, 'ar')}`);
    res.json(monthView(store.db, month));
  });
  /** Reopen an approved month nobody was paid in yet (to put something right). */
  app.post('/api/admin/books/payroll/:month/reopen', guard, express.json({ limit: '1kb' }), (req, res) => {
    const month = monthOf(req.params.month);
    lockCheck(payroll.postDay(month, ((store.db.payrolls || {})[month] || {}).approvedAt));
    store.mutate((db) => {
      const cur = (db.payrolls || {})[month];
      if (!cur || cur.status !== 'approved') throw new HttpError(409, 'payrollNotApproved');
      if ((cur.lines || []).some((l) => (l.paid || []).length)) throw new HttpError(409, 'payrollPaid');
      db.payrolls[month] = { status: 'draft', typed: cur.typed || {}, at: new Date().toISOString(), ...who(req) };
    });
    res.locals.summary = say(`Reopened the salaries of ${month}`, `فتح مرتبات ${month} تاني`);
    res.json(monthView(store.db, month));
  });
  /** «ادفع»: pay one person (what is left by default) or everyone left ({ all: true }), from a place, on a day. */
  app.post('/api/admin/books/payroll/:month/pay', guard, express.json({ limit: '1kb' }), (req, res) => {
    const month = monthOf(req.params.month);
    const b = req.body || {};
    const date = finance.isDay(b.date) ? b.date : today();
    lockCheck(date);
    const out = store.mutate((db) => {
      const cur = (db.payrolls || {})[month];
      if (!cur || cur.status !== 'approved') throw new HttpError(409, 'payrollNotApproved');
      const who2 = who(req);
      const paid = [];
      for (const l of cur.lines) {
        if (!b.all && l.employeeId !== b.employeeId) continue;
        const left = ledger.round2(l.net - payroll.paidOf(l));
        if (left <= 0.004) continue;
        const e = (db.employees || []).find((x) => x.id === l.employeeId) || {};
        const placeId = b.placeId || e.payPlaceId || (finance.placesOf(db).find((p) => p.kind === 'cash') || {}).id;
        if (!finance.placesOf(db).some((p) => p.id === placeId && !p.archived)) throw new HttpError(400, 'badPlace');
        const amount = !b.all && b.amount != null && b.amount !== '' ? finance.amountOf(b.amount) : left;
        if (amount === undefined || amount > left + 0.004) throw new HttpError(400, 'overNet', { left: money(left, deps.langOf ? deps.langOf(req) : 'ar') });
        const x = { id: crypto.randomUUID(), amount, placeId, date, at: new Date().toISOString(), by: who2.by, byName: who2.byName };
        l.paid = [...(l.paid || []), x];
        paid.push(x);
      }
      return paid;
    });
    res.locals.summary = say(`Paid salaries of ${month}: ${out.length} (${money(out.reduce((n, x) => n + x.amount, 0), 'en')})`, `دفع مرتبات ${month}: ${out.length} (${money(out.reduce((n, x) => n + x.amount, 0), 'ar')})`);
    res.json(monthView(store.db, month));
  });
  // ---- Payslips: the PDF (Management; the person their own), a signed link for WhatsApp (30 days), «مرتبي» ----
  const slipKey = deps.linkKey ? crypto.createHmac('sha256', deps.linkKey).update('payslips').digest() : crypto.randomBytes(32);
  const slipSign = (body) => crypto.createHmac('sha256', slipKey).update(`payslip.${body}`).digest('base64url');
  const SLIP_DAYS = 30;
  async function slipFor(db, month, employeeId, lang) {
    const p = (db.payrolls || {})[month];
    const l = p && p.status === 'approved' && p.lines.find((x) => x.employeeId === employeeId);
    if (!l) throw new HttpError(404, 'slipGone');
    const e = (db.employees || []).find((x) => x.id === employeeId) || {};
    const placeName = (id) => nameOfPlace(id, lang === 'en' ? 'en' : 'ar');
    return payslipPdf({ lang, month, employee: { name: e.name, job: e.job, pay: e.pay }, line: { ...l, paid: (l.paid || []).map((x) => ({ ...x, placeName: placeName(x.placeId) })) }, advancesLeft: payroll.advancesLeft(db, employeeId) });
  }
  const sendPdf = (res, buf, name) => { res.set({ 'Content-Disposition': `inline; filename="${name}"`, 'Cache-Control': 'private, no-store' }); res.type('application/pdf').send(buf); };
  app.get('/api/admin/books/payroll/:month/slip/:employeeId.pdf', guard, async (req, res, next) => {
    try { sendPdf(res, await slipFor(store.db, monthOf(req.params.month), req.params.employeeId, deps.langOf ? deps.langOf(req) : 'ar'), `payslip-${req.params.month}.pdf`); } catch (e) { next(e); }
  });
  /** «ابعت القسيمة واتساب (PDF)»: a link valid 30 days, and the WhatsApp message to the worker's number. */
  app.post('/api/admin/books/payroll/:month/slip/:employeeId/link', guard, express.json({ limit: '1kb' }), (req, res) => {
    const month = monthOf(req.params.month);
    const e = employeeFor(req.params.employeeId);
    const p = (store.db.payrolls || {})[month];
    if (!p || p.status !== 'approved' || !p.lines.some((l) => l.employeeId === e.id)) throw new HttpError(404, 'slipGone');
    const lang = (req.body || {}).lang === 'en' ? 'en' : 'ar';
    const body = Buffer.from(JSON.stringify({ m: month, e: e.id, x: Date.now() + SLIP_DAYS * 864e5, l: lang })).toString('base64url');
    const token = `${body}.${slipSign(body)}`;
    const base = (deps.siteUrl && deps.siteUrl()) || `${req.protocol}://${req.get('host')}`;
    const url = `${base}/api/admin/payslip?t=${token}`;
    const wa = String(e.phone || '').replace(/[^\d]/g, '').replace(/^0(?=1)/, '20');
    const msg = lang === 'ar' ? `أهلا ${e.name}، دي قسيمة مرتبك عن ${month} من إبداع: ${url}` : `Hello ${e.name}, here is your payslip for ${month} from ebda3: ${url}`;
    res.locals.summary = say(`Payslip link for ${e.name} (${month})`, `لينك قسيمة لـ ${e.name} (${month})`);
    res.json({ url, expiresAt: new Date(Date.now() + SLIP_DAYS * 864e5).toISOString(), whatsapp: wa ? `https://wa.me/${wa}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`, text: msg });
  });
  /**
   * The payslip a link opens (public, signed, 30 days): the PDF only. Under /api/admin/ so it opens even while the site
   * is in its private preview (src/preview.js keeps that prefix open; the dashboard's data there needs a sign-in, this one
   * its signed token instead). D-47.
   */
  app.get('/api/admin/payslip', async (req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      const m = /^([A-Za-z0-9_-]{20,400})\.([A-Za-z0-9_-]{43})$/.exec(String(req.query.t || ''));
      const good = m && slipSign(m[1]);
      if (!m || !(good.length === m[2].length && crypto.timingSafeEqual(Buffer.from(good), Buffer.from(m[2])))) throw new HttpError(404, 'slipGone');
      const t = JSON.parse(Buffer.from(m[1], 'base64url').toString('utf8'));
      if (!(t.x > Date.now())) throw new HttpError(410, 'slipOld');
      sendPdf(res, await slipFor(store.db, t.m, t.e, t.l), `payslip-${t.m}.pdf`);
    } catch (e) { next(e); }
  });
  /** «مرتبي»: a person's own payslips (their dashboard login linked to an employee), read only. */
  app.get('/api/admin/books/myslips', guard, (req, res) => {
    const me = (store.db.employees || []).find((e) => e.staffId && e.staffId === (req.adminWho || {}).id);
    if (!me) return res.json({ employee: null, slips: [] });
    const slips = Object.entries(store.db.payrolls || {}).filter(([, p]) => p.status === 'approved').map(([month, p]) => ({ month, line: p.lines.find((l) => l.employeeId === me.id) })).filter((x) => x.line)
      .map((x) => ({ month: x.month, ...x.line, paidAmount: payroll.paidOf(x.line), paid: (x.line.paid || []).map((y) => ({ date: y.date, amount: y.amount, placeName: { ar: nameOfPlace(y.placeId), en: nameOfPlace(y.placeId, 'en') }, receiptNo: y.receiptNo })) })).sort((a, b) => b.month.localeCompare(a.month));
    const boxIds = new Set((store.db.boxes || []).filter((b) => b.holderStaffId === me.staffId).map((b) => b.id));
    const rejected = (store.db.boxExpenses || []).filter((x) => boxIds.has(x.boxId) && x.status === 'rejected').map((x) => ({ text: x.text, date: x.date, amount: x.amount, why: (x.review || {}).why || '' }));
    res.json({ employee: { id: me.id, name: me.name, job: me.job || '', pay: me.pay }, slips, advancesLeft: payroll.advancesLeft(store.db, me.id), rejected });
  });
  app.get('/api/admin/books/myslips/:month.pdf', guard, async (req, res, next) => {
    try {
      const me = (store.db.employees || []).find((e) => e.staffId && e.staffId === (req.adminWho || {}).id);
      if (!me) throw new HttpError(404, 'slipGone');
      sendPdf(res, await slipFor(store.db, monthOf(req.params.month), me.id, deps.langOf ? deps.langOf(req) : 'ar'), `payslip-${req.params.month}.pdf`);
    } catch (e) { next(e); }
  });

  // ==================== Stage 5: «الشركاء والأصول», the year close, «ابدأ الدفاتر من جديد» ====================
  const assetFor = (id) => { const a = (store.db.assets || []).find((x) => x.id === id && !x.void); if (!a) throw new HttpError(404, 'assetGone'); return a; };
  /** A machine as the page shows it: its numbers today. */
  const assetView = (db, a, t) => {
    const st = assets.stateOn(a, t, (db.books || {}).startDate);
    const from = a.opening ? { opening: true } : a.from.placeId ? { placeId: a.from.placeId, placeName: { ar: nameOfPlace(a.from.placeId), en: nameOfPlace(a.from.placeId, 'en') } } : { partyId: a.from.partyId, partyName: (finance.partiesOf(db).find((p) => p.id === a.from.partyId) || {}).name || '' };
    return { id: a.id, name: a.name, cost: a.cost, scrap: a.scrap || 0, lifeMonths: a.lifeMonths, date: a.date || null, opening: Boolean(a.opening), spentBefore: a.opening ? a.spent || 0 : 0, from, receiptNo: a.receiptNo || null, disposed: a.disposed ? { date: a.disposed.date, price: a.disposed.price, placeId: a.disposed.placeId || null, receiptNo: a.disposed.receiptNo || null, result: assets.disposalOf(a, (db.books || {}).startDate).result } : null, ...st };
  };
  /**
   * «الشركاء والأصول» (acc-6, Management only): each partner's capital at the start, capital added and drawings since,
   * their share of each month's profit not closed into 3300 yet and of the years closed, and their balance today (the
   * two balances add up to the partners' equity on the balance sheet); the machines with their numbers.
   */
  app.get('/api/admin/books/partners', guard, (req, res) => {
    const db = store.db;
    const t = today();
    const b = books();
    const start = b.startDate;
    const closed = [...(((db.books || {}).yearClosed) || [])].sort();
    const firstOpen = closed.length ? `${Number(closed[closed.length - 1]) + 1}-01` : (start || t).slice(0, 7);
    const months = [];
    for (let m = start && firstOpen < start.slice(0, 7) ? start.slice(0, 7) : firstOpen; m <= t.slice(0, 7); m = addMonths(m, 1)) {
      const to = assets.lastDay(m) < t ? assets.lastDay(m) : t;
      months.push({ month: m, profit: ledger.incomeStatement(b, { from: `${m}-01`, to }).net, partial: to === t && assets.lastDay(m) !== t });
    }
    const tot = ledger.totals(b, { to: t });
    const after = (code) => ((tot.get(code) || {}).after) || 0;
    const retained = ledger.round2(-after('3300'));
    const partners = ledger.PARTNERS.map((p) => {
      const startCap = ledger.round2(((b.opening || { lines: [] }).lines.filter((l) => l.account === p.capital).reduce((n, l) => n + l.credit - l.debit, 0)));
      const moves = [];
      for (const e of b.entries) {
        if (e.date > t || !e.source || ['opening', 'yearClose'].includes(e.source.type)) continue;
        for (const l of e.lines) {
          if (l.account === p.capital && (l.credit || l.debit)) moves.push({ kind: 'capital', date: e.date, amount: ledger.round2(l.credit - l.debit), receiptNo: e.source.receiptNo || null, memo: e.memo });
          if (l.account === p.drawings && (l.credit || l.debit)) moves.push({ kind: 'drawings', date: e.date, amount: ledger.round2(l.debit - l.credit), receiptNo: e.source.receiptNo || null, memo: e.memo });
        }
      }
      const shares = months.map((m) => ({ ...m, share: ledger.round2(m.profit * p.share) }));
      const fromYears = ledger.round2(retained * p.share);
      const balance = ledger.round2(-after(p.capital) - after(p.drawings) + fromYears + shares.reduce((n, x) => n + x.share, 0));
      return { id: p.id, name: p.name, share: p.share, startCapital: startCap, moves, months: shares, fromYears, balance };
    });
    const bs = ledger.balanceSheet(b, { to: t });
    const list = (db.assets || []).filter((a) => !a.void).map((a) => assetView(db, a, t));
    const live = list.filter((a) => !a.gone);
    const sum = (f) => ledger.round2(live.reduce((n, a) => n + f(a), 0));
    res.json({
      today: t, startDate: start, yearClosed: closed,
      partners, equity: bs.totalEquity,
      assets: list, assetTotals: { cost: sum((a) => a.cost), monthly: sum((a) => (a.done ? 0 : a.monthly)), spent: sum((a) => a.spent), value: sum((a) => a.value) },
      places: placesWithBalance(db),
      suppliers: finance.partiesOf(db).filter((p) => !p.archived && !p.gone && p.kind !== 'house').map((p) => ({ id: p.id, name: p.name })),
    });
  });
  /** «+ أصل جديد»: a machine bought from a place (an out receipt) or on credit from a supplier. */
  app.post('/api/admin/books/assets', guard, express.json({ limit: '2kb' }), (req, res) => {
    const { asset, error } = assets.cleanAsset(store.db, req.body);
    if (error) throw new HttpError(400, error);
    lockCheck(asset.date);
    const out = store.mutate((db) => {
      db.assets ||= [];
      const a = { id: crypto.randomUUID(), ...asset, createdAt: new Date().toISOString(), ...who(req) };
      db.assets.push(a);
      return a;
    });
    res.locals.summary = say(`New machine: ${out.name} (${money(out.cost, 'en')})`, `أصل جديد: ${out.name} (${money(out.cost, 'ar')})`);
    res.status(201).json(assetView(store.db, store.db.assets.find((a) => a.id === out.id), today()));
  });
  /** Sold or thrown away: { date, price?, placeId? }. */
  app.post('/api/admin/books/assets/:id/dispose', guard, express.json({ limit: '1kb' }), (req, res) => {
    const a = assetFor(req.params.id);
    const { disposed, error } = assets.cleanDispose(store.db, a, req.body);
    if (error) throw new HttpError(400, error);
    lockCheck(disposed.date);
    store.mutate((db) => { const x = db.assets.find((y) => y.id === a.id); x.disposed = { ...disposed, at: new Date().toISOString(), ...who(req) }; });
    res.locals.summary = disposed.price ? say(`Machine sold: ${a.name} (${money(disposed.price, 'en')})`, `أصل اتباع: ${a.name} (${money(disposed.price, 'ar')})`) : say(`Machine thrown away: ${a.name}`, `أصل اترمى: ${a.name}`);
    res.json(assetView(store.db, store.db.assets.find((x) => x.id === a.id), today()));
  });
  /** Take back a machine typed by mistake (voided, kept; its receipt keeps its number), before any month is spread. */
  app.delete('/api/admin/books/assets/:id', guard, (req, res) => {
    const a = assetFor(req.params.id);
    if (a.opening) throw new HttpError(409, 'assetGone');
    // (D-50: one bought with a bill goes when the bill is cancelled, in «الموردين والمطابع», so the two never differ.)
    if (a.from && a.from.billId) throw new HttpError(409, 'assetFromBill');
    lockCheck(a.date);
    if (assets.stateOn(a, today(), (store.db.books || {}).startDate).months > 0 || a.disposed) throw new HttpError(409, 'assetUsed');
    store.mutate((db) => { db.assets.find((x) => x.id === a.id).void = { at: new Date().toISOString(), ...who(req) }; });
    res.locals.summary = say(`Took back the machine ${a.name}`, `لغى الأصل ${a.name}`);
    res.json({ ok: true });
  });
  /** «قفل السنة»: the year's profit goes to 3300 (D-53). Its months must be closed first, and the year before it. */
  app.put('/api/admin/books/year-close', guard, express.json({ limit: '1kb' }), (req, res) => {
    const y = String((req.body || {}).year || '');
    const bk = store.db.books || {};
    const closed = bk.yearClosed || [];
    if (!/^\d{4}$/.test(y) || !bk.startDate || y < bk.startDate.slice(0, 4) || y >= today().slice(0, 4)) throw new HttpError(400, 'yearBad');
    if (closed.includes(y)) throw new HttpError(409, 'yearDone');
    if (!bk.closedThrough || bk.closedThrough < `${y}-12`) throw new HttpError(409, 'yearOpenMonths', { year: y });
    const prev = String(Number(y) - 1);
    if (prev >= bk.startDate.slice(0, 4) && !closed.includes(prev)) throw new HttpError(409, 'yearBefore', { year: prev });
    store.mutate((db) => { db.books = { ...db.books, yearClosed: [...closed, y].sort() }; });
    const net = ledger.incomeStatement(books(), { from: `${y}-01-01`, to: `${y}-12-31` }).net;
    res.locals.summary = say(`Closed the year ${y}: profit ${money(net, 'en')} to retained profit`, `قفل سنة ${y}: المكسب ${money(net, 'ar')} راح للأرباح المحتجزة`);
    res.json({ yearClosed: store.db.books.yearClosed, net });
  });
  app.delete('/api/admin/books/year-close/:year', guard, (req, res) => {
    const y = req.params.year;
    const closed = [...((store.db.books || {}).yearClosed || [])].sort();
    if (closed[closed.length - 1] !== y) throw new HttpError(409, 'yearNotLast');
    store.mutate((db) => { db.books = { ...db.books, yearClosed: closed.slice(0, -1) }; });
    res.locals.summary = say(`Reopened the year ${y}`, `فتح سنة ${y} تاني`);
    res.json({ yearClosed: store.db.books.yearClosed });
  });
  /**
   * «ابدأ الدفاتر من جديد» (plan §9; D-54): the typed word, a full backup first (nothing is wiped if it fails), then
   * lists A and B wiped in one write (src/acct-reset.js), the receipts' photo files removed, one activity line.
   */
  const backups = deps.backups || new Backups(deps.dataDir);
  app.post('/api/admin/books/start-again', guard, express.json({ limit: '1kb' }), async (req, res, next) => {
    try {
      const b = req.body || {};
      if (!reset.wordOk(b.word)) throw new HttpError(400, 'startWord');
      if (b.startDate != null && b.startDate !== '' && !finance.isDay(b.startDate)) throw new HttpError(400, 'badDate');
      let made;
      try {
        const { finished } = backups.start();
        made = await finished;
      } catch (e) {
        if (e && e.code === 'backupBusy') throw new HttpError(409, 'backupBusy');
        throw new HttpError(500, 'startBackup');
      }
      const w = who(req);
      // (Right before the wipe, inside the same lock: the data exactly as it is, written next to the shop's data, read
      // back and checked; kept out of the backups' clean-up, so nothing recorded while the backup ran is lost. #181
      // review.)
      let snapshot = null;
      const removed = store.mutate((db) => {
        if (deps.dataDir) {
          const dir = path.join(deps.dataDir, 'books-start-again');
          fs.mkdirSync(dir, { recursive: true });
          const text = JSON.stringify(db);
          snapshot = path.join(dir, `db-before-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
          fs.writeFileSync(snapshot, text);
          if (fs.readFileSync(snapshot, 'utf8') !== text) throw new HttpError(500, 'startBackup');
        }
        return reset.wipe(db, { startDate: b.startDate || null, by: w.byName });
      });
      if (deps.dataDir) fs.rmSync(path.join(deps.dataDir, 'receipts'), { recursive: true, force: true });
      const n = Object.values(removed).reduce((x, v) => x + v, 0) - 1;
      res.locals.summary = say(`Started the books again (backup ${made.name}; ${n} test records wiped)`, `بدأ الدفاتر من جديد (نسخة احتياطية ${made.name}، اتمسح ${n} تسجيل تجربة)`);
      res.json({ ok: true, backup: made.name, snapshot: snapshot ? path.basename(snapshot) : null, removed, startDate: store.db.books.startDate });
    } catch (e) { next(e); }
  });

  // ==================== What Management reads on an approval card (#198) ====================
  /**
   * A books change waiting for Management, in words: `about` (after the route's label: «أكّد مصروف شهري: إعلانات،
   * ديسمبر ٢٠٢٦، ٦٬٠٠٠ ج.م. من البنك») and `changes` ([{ field, value }], each in both languages), so the card never
   * shows a raw field («dir: out», «account: 6100»). Read by src/app.js's approval gate (`checked.about`,
   * `checked.changes`; the wiring the main chat adds, how-it-works §8).
   */
  const both = (f) => ({ en: f('en'), ar: f('ar') });
  const dayLabel = (d, lang) => (finance.isDay(d) ? new Date(`${d}T12:00:00Z`).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
  const accountLabel = (code, lang) => { const a = ledger.chart(store.db).find((x) => x.code === code); return a ? `${(a.name || {})[lang] || (a.name || {}).en || code} (${code})` : String(code || ''); };
  const cardRow = (en, ar, value) => ({ field: { en, ar }, value: typeof value === 'function' ? both(value) : { en: String(value), ar: String(value) } });
  const SEP = { en: ', ', ar: '، ' };
  function approvalCard(key, req) {
    const b = req.body || {};
    if (key === 'POST /api/admin/books/monthly/:id/confirm') {
      const m = monthlyFor(req.params.id);
      const amount = b.amount == null || b.amount === '' ? m.amount : finance.amountOf(b.amount);
      const placeId = b.placeId === undefined ? m.placeId : b.placeId || null;
      const where = (l) => (placeId ? (l === 'ar' ? `من ${nameOfPlace(placeId)}` : `from ${nameOfPlace(placeId, 'en')}`) : (l === 'ar' ? 'لسه ماتدفعش' : 'not paid yet'));
      return {
        about: both((l) => [m.name[l] || m.name.en, monthLabel(m.month, l), `${money(amount, l)} ${where(l)}`].join(SEP[l])),
        changes: [cardRow('Expense', 'المصروف', (l) => m.name[l] || m.name.en), cardRow('Month', 'الشهر', (l) => monthLabel(m.month, l)), cardRow('Amount', 'المبلغ', (l) => money(amount, l)), cardRow('Paid from', 'اتدفع من', (l) => (placeId ? nameOfPlace(placeId, l) : where(l))), ...(finance.isDay(b.date) ? [cardRow('Day', 'اليوم', (l) => dayLabel(b.date, l))] : [])],
      };
    }
    if (key === 'POST /api/admin/books/receipts') {
      const { receipt: r } = receipts.cleanManual(store.db, b, { accounts: ledger.chart(store.db) });
      if (!r) return {};
      const inn = r.dir === 'in';
      const party = r.party ? ((finance.partiesOf(store.db).find((x) => x.id === r.party) || {}).name || r.party) : '';
      return {
        about: both((l) => [`${l === 'ar' ? (inn ? 'استلام' : 'صرف') : (inn ? 'money in' : 'money out')} ${money(r.amount, l)} ${l === 'ar' ? (inn ? 'في' : 'من') : (inn ? 'into' : 'from')} ${nameOfPlace(r.placeId, l)}`, accountLabel(r.account, l), r.text].join(SEP[l])),
        changes: [cardRow('Kind', 'النوع', (l) => (l === 'ar' ? (inn ? 'إيصال استلام' : 'إيصال صرف') : (inn ? 'Money in' : 'Money out'))), cardRow('Amount', 'المبلغ', (l) => money(r.amount, l)), cardRow('Day', 'اليوم', (l) => dayLabel(r.date, l)), cardRow(inn ? 'Into' : 'Paid from', inn ? 'دخل في' : 'اتدفع من', (l) => nameOfPlace(r.placeId, l)), cardRow('Account', 'الحساب', (l) => accountLabel(r.account, l)), ...(party ? [cardRow('Supplier or printer / workshop', 'المورد أو المطبعة/الورشة', party)] : []), cardRow('What for', 'البيان', r.text)],
      };
    }
    if (key === 'POST /api/admin/books/cheques') {
      const { cheque: c } = cheques.cleanCheque(store.db, b);
      if (!c) return {};
      const out = c.dir === 'out';
      const against = (l) => (c.partyId ? ((finance.partiesOf(store.db).find((x) => x.id === c.partyId) || {}).name || c.name) : accountLabel(c.account, l));
      return {
        about: both((l) => (l === 'ar'
          ? [`شيك ${out ? 'صادر' : 'وارد'} ${money(c.amount, l)} ${out ? 'لـ' : 'من'} ${c.name}`, `بنك ${c.bank}`, `رقم ${c.no}`, `يستحق ${dayLabel(c.dueDate, l)}`]
          : [`${out ? 'Cheque out' : 'Cheque in'} ${money(c.amount, l)} ${out ? 'to' : 'from'} ${c.name}`, `bank ${c.bank}`, `no. ${c.no}`, `due ${dayLabel(c.dueDate, l)}`]).join(SEP[l])),
        changes: [cardRow('Kind', 'النوع', (l) => (l === 'ar' ? (out ? 'شيك صادر (بندفعه)' : 'شيك وارد (استلمناه)') : (out ? 'Cheque we pay' : 'Cheque we received'))), cardRow('Cheque number', 'رقم الشيك', c.no), cardRow('Bank', 'البنك', c.bank), cardRow(out ? 'To' : 'From', out ? 'لـ' : 'من', c.name), cardRow('Against', 'على حساب', against), cardRow('Amount', 'المبلغ', (l) => money(c.amount, l)), cardRow('Written on', 'تاريخه', (l) => dayLabel(c.date, l)), cardRow('Due', 'ميعاد الصرف', (l) => dayLabel(c.dueDate, l)), ...(c.note ? [cardRow('Note', 'ملاحظة', c.note)] : [])],
      };
    }
    if (key === 'POST /api/admin/expenses/:id/paid') {
      const e = (store.db.expenses || []).find((x) => x.id === req.params.id && !x.void);
      if (!e) return {};
      const cat = ledger.categoryOf(store.db, e.category).name;
      return {
        about: both((l) => [e.description || cat[l] || cat.en, `${money(e.amount, l)} ${l === 'ar' ? 'من' : 'from'} ${nameOfPlace(b.placeId, l)}`].join(SEP[l])),
        changes: [cardRow('Expense', 'المصروف', (l) => e.description || cat[l] || cat.en), cardRow('Category', 'البند', (l) => cat[l] || cat.en), cardRow('Amount', 'المبلغ', (l) => money(e.amount, l)), cardRow('Paid from', 'اتدفع من', (l) => nameOfPlace(b.placeId, l)), ...(finance.isDay(b.date) ? [cardRow('Day', 'اليوم', (l) => dayLabel(b.date, l))] : [])],
      };
    }
    return {};
  }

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
      if (overLimit(amount)) { req.body = { ...b, amount }; return approvalCard('POST /api/admin/books/monthly/:id/confirm', req); }
      const e = confirmMonthly(req);
      req.res.locals.summary = monthlySaid(e);
      return { answer: e };
    },
    // A manual receipt by Finance: up to the limit at once; more waits for Management (as every money change).
    'POST /api/admin/books/receipts': (req) => {
      const { receipt, error } = receipts.cleanManual(store.db, req.body, { accounts: ledger.chart(store.db) });
      if (error) throw new HttpError(400, error);
      if (overLimit(receipt.amount)) return approvalCard('POST /api/admin/books/receipts', req);
      const r = saveManualReceipt(req);
      req.res.locals.summary = manualSaid(r);
      return { answer: r };
    },
    // A cheque by Finance: one we pay over the limit waits for Management (as every payment); a received one never does.
    'POST /api/admin/books/cheques': (req) => {
      const { cheque, error } = cheques.cleanCheque(store.db, req.body);
      if (error) throw new HttpError(400, error);
      if (cheque.dir === 'out' && overLimit(cheque.amount)) return approvalCard('POST /api/admin/books/cheques', req);
      const c = saveCheque(req);
      req.res.locals.summary = chequeSaid(c);
      return { answer: c };
    },
    'POST /api/admin/expenses/:id/paid': (req) => {
      const e = (store.db.expenses || []).find((x) => x.id === req.params.id && !x.void);
      if (!e) throw new HttpError(404, 'expenseGone');
      if (overLimit(e.amount)) { req.body = { ...(req.body || {}), amount: e.amount }; return approvalCard('POST /api/admin/expenses/:id/paid', req); }
      const out = payExpense(req);
      return { answer: out };
    },
  };

  return {
    receiptList: () => receiptList(store.db),
    morning,
    approvalChecks,
    approvalCard,
    lockCheck,
    books,
    categoryIds: () => ledger.categoriesOf(store.db).map((c) => c.id),
    categoryList: () => ledger.categoriesOf(store.db),
    voidRecord: (kind, id, req, why) => ledger.voidRecord(store.db, kind, id, who(req), why),
  };
}

module.exports = { mount, monthlyList, sourceInfo, receiptMatches, byOf, WORDS, addReceiptRows: (fn) => RECEIPT_ROWS.push(fn) };
