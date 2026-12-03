'use strict';

/**
 * «⬇ Excel للمحاسب» The workbook for the outside accountant (Management's decision 2, #142; plan §8 "Excel").
 * Guide: docs/accounting/how-it-works.md, "src/acct-excel.js".
 *
 * One real .xlsx file (Office Open XML), written with the small ZIP writer already in the code
 * (src/merge-data.js zipStore) and plain XML: no new dependency. Sheets, in this order:
 *   القيود (every entry line) · ميزان المراجعة · قائمة الدخل · الميزانية · دفتر الأستاذ (account by account).
 * Later stages add الإيصالات, الشيكات and (Management only) المرتبات.
 *
 * Why these choices:
 *   - Numbers are real numbers (the accountant adds them up), days are text YYYY-MM-DD (sortable, no time zone).
 *   - In Arabic the sheet names and headings are Arabic and every sheet is right to left (plan §8).
 *   - Text cells are "inline strings": no shared-strings table to keep in step, and Excel, LibreOffice and Google
 *     Sheets all read them.
 *   - The books passed in are already the reader's (salaries folded for anyone without `payroll`: decision D-19),
 *     so the file never holds more than the screens show.
 */
const { zipStore } = require('./merge-data');
const ledger = require('./ledger');

const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
const colName = (i) => { let s = ''; let n = i + 1; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };

/** A cell: a number stays a number; anything else is text. `bold` uses style 1. */
function cell(v, r, c, bold = false) {
  const ref = `${colName(c)}${r + 1}`;
  const s = bold ? ' s="1"' : '';
  if (typeof v === 'number' && Number.isFinite(v)) return `<c r="${ref}"${s}><v>${Math.round(v * 100) / 100}</v></c>`;
  if (v === null || v === undefined || v === '') return '';
  return `<c r="${ref}" t="inlineStr"${s}><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
}
/** One sheet's XML from rows (arrays); a row given as { bold: true, cells } is bold. */
function sheetXml(rows, { rtl = false, widths = [] } = {}) {
  const cols = widths.length ? `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>` : '';
  const body = rows.map((row, r) => {
    const bold = row && !Array.isArray(row) && row.bold;
    const cells = Array.isArray(row) ? row : (row && row.cells) || [];
    return `<row r="${r + 1}">${cells.map((v, c) => cell(v, r, c, bold)).join('')}</row>`;
  }).join('');
  return `${XML_HEAD}<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"${rtl ? ' rightToLeft="1"' : ''}/></sheetViews>${cols}<sheetData>${body}</sheetData></worksheet>`;
}

const STYLES = `${XML_HEAD}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs></styleSheet>`;

/** The .xlsx file from [{ name, rows, widths }]. Sheet names are cut to Excel's 31 characters. */
function xlsx(sheets, { rtl = false } = {}) {
  const files = [];
  const ct = `${XML_HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`;
  files.push({ name: '[Content_Types].xml', data: Buffer.from(ct) });
  files.push({ name: '_rels/.rels', data: Buffer.from(`${XML_HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`) });
  const names = sheets.map((s) => String(s.name).replace(/[\\/?*[\]:]/g, ' ').slice(0, 31));
  files.push({ name: 'xl/workbook.xml', data: Buffer.from(`${XML_HEAD}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${rtl ? '<workbookPr/>' : ''}<sheets>${names.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`) });
  files.push({ name: 'xl/_rels/workbook.xml.rels', data: Buffer.from(`${XML_HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`) });
  files.push({ name: 'xl/styles.xml', data: Buffer.from(STYLES) });
  sheets.forEach((s, i) => files.push({ name: `xl/worksheets/sheet${i + 1}.xml`, data: Buffer.from(sheetXml(s.rows, { rtl, widths: s.widths || [] })) }));
  return zipStore(files);
}

const W = {
  ar: {
    journal: 'القيود', trial: 'ميزان المراجعة', income: 'قائمة الدخل', balance: 'الميزانية', ledger: 'دفتر الأستاذ',
    date: 'التاريخ', entry: 'رقم القيد', memo: 'البيان', code: 'كود الحساب', account: 'الحساب', debit: 'مدين', credit: 'دائن', source: 'المصدر', party: 'الحساب الفرعي', balanceCol: 'الرصيد',
    opening: 'رصيد أول الفترة', closing: 'رصيد آخر الفترة', closingDebit: 'رصيد مدين', closingCredit: 'رصيد دائن', total: 'المجموع',
    revenue: 'الإيرادات', cost: 'تكلفة المبيعات', gross: 'مجمل الربح', expenses: 'المصروفات', net: 'صافي المكسب', share: 'نصيب',
    assets: 'اللي عندنا', liabilities: 'اللي علينا', equity: 'حق الشركاء', profit: 'أرباح الفترة', liabEq: 'اللي علينا + حق الشركاء',
    period: 'الفترة', from: 'من', to: 'لحد', on: 'يوم',
    receipts: 'الإيصالات', no: 'الرقم', kind: 'النوع', who: 'مين', place: 'المكان', amount: 'المبلغ', how: 'اتعمل', state: 'الحالة', in: 'استلام', out: 'صرف', manual: 'بإيدك', auto: 'لوحده', void: 'ملغي', waiting: 'مستني مراجعة', note: 'البيع بيتحسب يوم الشحن، والتكاليف يوم ما بتحصل (مش زي «الأرباح والطلبات» اللي بتحسب بتاريخ الطلب).',
  },
  en: {
    journal: 'Journal', trial: 'Trial balance', income: 'Income statement', balance: 'Balance sheet', ledger: 'General ledger',
    date: 'Date', entry: 'Entry', memo: 'Details', code: 'Account code', account: 'Account', debit: 'Debit', credit: 'Credit', source: 'Source', party: 'Sub-account', balanceCol: 'Balance',
    opening: 'Opening balance', closing: 'Closing balance', closingDebit: 'Closing debit', closingCredit: 'Closing credit', total: 'Total',
    revenue: 'Income', cost: 'Cost of sales', gross: 'Gross profit', expenses: 'Expenses', net: 'Net profit', share: 'Share of',
    assets: 'What we have', liabilities: 'What we owe', equity: "Partners' equity", profit: 'Profit of the period', liabEq: 'What we owe + partners\' equity',
    period: 'Period', from: 'From', to: 'To', on: 'On',
    receipts: 'Receipts', no: 'Number', kind: 'Kind', who: 'Who', place: 'Place', amount: 'Amount', how: 'Made', state: 'State', in: 'In', out: 'Out', manual: 'By hand', auto: 'Automatic', void: 'Cancelled', waiting: 'Waiting for review', note: 'A sale counts on the day it ships and costs on the day they happen (unlike «Profit & orders», which goes by the order date).',
  },
};

/**
 * The accountant's workbook for a period: { lang ('ar' | 'en'), from, to }. `books` is ledger.build()'s answer as the
 * reader may see it (ledger.redactBooks for anyone without `payroll`). Returns the .xlsx as a Buffer.
 */
function workbook(books, { lang = 'ar', from = null, to = null, receipts = null } = {}) {
  const L = lang === 'en' ? 'en' : 'ar';
  const w = W[L];
  const nm = (n) => (n && typeof n === 'object' ? n[L] || n.en : n || '');
  const accounts = new Map(books.accounts.map((a) => [a.code, a]));
  const accName = (code) => nm((accounts.get(code) || {}).name) || code;
  const range = { from, to };
  const inRange = (e) => (!from || e.date >= from) && (!to || e.date <= to);
  const periodRow = [w.period, `${from || books.startDate || ''} → ${to || ''}`];

  // القيود: every line of every entry in the period.
  const journal = [periodRow, [], { bold: true, cells: [w.date, w.entry, w.memo, w.code, w.account, w.party, w.debit, w.credit, w.source] }];
  for (const e of books.entries.filter(inRange)) for (const l of e.lines) journal.push([e.date, e.id, nm(e.memo), l.account, accName(l.account), l.party || l.name || '', l.debit || 0, l.credit || 0, e.source ? `${e.source.type}${e.source.no ? ` ${e.source.no}` : ''}` : '']);

  const tb = ledger.trialBalance(books, range);
  const trial = [periodRow, [], { bold: true, cells: [w.code, w.account, w.opening, w.debit, w.credit, w.closingDebit, w.closingCredit] }];
  for (const r of tb.rows) trial.push([r.code, nm(r.name), r.opening, r.debit, r.credit, r.closingDebit, r.closingCredit]);
  trial.push({ bold: true, cells: [w.total, '', '', tb.debit, tb.credit, tb.closingDebit, tb.closingCredit] });

  const inc = ledger.incomeStatement(books, range);
  const income = [periodRow, [w.note], [], { bold: true, cells: [w.revenue] }];
  for (const r of inc.income) income.push([r.code, nm(r.name), r.amount]);
  income.push({ bold: true, cells: ['', w.revenue, inc.revenue] }, [], { bold: true, cells: [w.cost] });
  for (const r of inc.cost) income.push([r.code, nm(r.name), -r.amount]);
  income.push({ bold: true, cells: ['', w.gross, inc.gross] }, [], { bold: true, cells: [w.expenses] });
  for (const r of inc.expense) income.push([r.code, nm(r.name), -r.amount]);
  income.push({ bold: true, cells: ['', w.expenses, -inc.expenses] }, { bold: true, cells: ['', w.net, inc.net] });
  for (const p of inc.partners) income.push(['', `${w.share} ${nm(p.name)} (${Math.round(p.share * 100)}%)`, p.amount]);

  const bs = ledger.balanceSheet(books, { to });
  const balance = [[w.on, to || ''], [], { bold: true, cells: [w.assets] }];
  // (D-73: the stock group 1300 once, bold, its kinds' accounts under it, a step in; the total counts the group.)
  for (const r of bs.assets) balance.push(r.group ? { bold: true, cells: [r.code, nm(r.name), r.amount] } : [r.code, `${r.parent ? '   ' : ''}${nm(r.name)}`, r.amount]);
  balance.push({ bold: true, cells: ['', w.total, bs.totalAssets] }, [], { bold: true, cells: [w.liabilities] });
  for (const r of bs.liabilities) balance.push([r.code, nm(r.name), r.amount]);
  balance.push({ bold: true, cells: ['', w.total, bs.totalLiabilities] }, [], { bold: true, cells: [w.equity] });
  for (const r of bs.equity) balance.push([r.code, nm(r.name), r.amount]);
  balance.push(['', w.profit, bs.profit], { bold: true, cells: ['', w.total, bs.totalEquity] }, [], { bold: true, cells: ['', w.liabEq, ledger.round2(bs.totalLiabilities + bs.totalEquity)] });

  // دفتر الأستاذ: account by account, the opening, each line with its running balance, the closing.
  const gl = [periodRow, []];
  for (const r of tb.rows) {
    const a = ledger.accountLedger(books, r.code, { ...range, redact: false, own: true }); // (D-73: a group's own lines only here)
    gl.push({ bold: true, cells: [r.code, nm(r.name)] });
    gl.push({ bold: true, cells: [w.date, w.memo, w.party, w.debit, w.credit, w.balanceCol] });
    gl.push(['', w.opening, '', '', '', a.opening]);
    for (const l of a.lines) gl.push([l.date, nm(l.memo), l.party || l.name || '', l.debit || 0, l.credit || 0, l.balance]);
    gl.push({ bold: true, cells: ['', w.closing, '', a.debit, a.credit, a.closing] }, []);
  }

  // الإيصالات (stage 2): every receipt of the period, in or out, with its place and whether it was written by hand.
  const extra = [];
  if (receipts) {
    const rr = [periodRow, [], { bold: true, cells: [w.no, w.date, w.kind, w.who, w.memo, w.place, w.amount, w.how, w.state] }];
    for (const r of receipts) rr.push([r.no, r.date, r.dir === 'in' ? w.in : w.out, nm(r.who), /* (#185: a partner's name is { en, ar }) */ nm(r.what), r.placeName ? nm(r.placeName) : '', r.dir === 'in' ? r.amount : -r.amount, r.manual ? w.manual : w.auto, r.void ? w.void : r.waiting ? w.waiting : '']);
    extra.push({ name: w.receipts, rows: rr, widths: [12, 12, 10, 26, 40, 22, 14, 10, 14] });
  }
  return xlsx([
    { name: w.journal, rows: journal, widths: [12, 24, 40, 10, 30, 22, 14, 14, 18] },
    { name: w.trial, rows: trial, widths: [10, 34, 14, 14, 14, 14, 14] },
    { name: w.income, rows: income, widths: [10, 40, 16] },
    { name: w.balance, rows: balance, widths: [10, 40, 16] },
    { name: w.ledger, rows: gl, widths: [12, 40, 22, 14, 14, 14] },
    ...extra,
  ], { rtl: L === 'ar' });
}

module.exports = { workbook, xlsx, sheetXml };
