'use strict';

/**
 * «قسيمة المرتب» A payslip as a PDF (Management's answer 5, #142: a worker without a dashboard login gets it by WhatsApp
 * as a PDF; plan §8 "Payslip PDF"; picture acc-5-payslip-phone). Guide: docs/accounting/how-it-works.md,
 * "src/acct-payslip.js"; the reasons: decisions.md D-46.
 *
 * Made with pdfkit (already a dependency) and the Cairo font the calendars use, laid out with src/calendar-grid.js's
 * drawText (Arabic right to left, numbers inside it left to right, by hand: pdfkit doesn't order bidirectional text).
 * One A5 page: the site's name, «قسيمة مرتب <الشهر>», the person (name, job, how they are paid), the lines (base, extra,
 * advance taken back, a rejected box expense taken back, other deductions), the net, how and when it was paid with its
 * receipt, and what advances are still owed. Numbers in Arabic-Indic digits in Arabic.
 */
const PDFDocument = require('pdfkit');
const { drawText } = require('./calendar-grid');

const K = [0, 0, 0, 100];
const GREY = [0, 0, 0, 60];
const RED = [0, 90, 85, 25];
const LINE = [0, 0, 0, 18];
const MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const arDigits = (s) => String(s).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

/** A month 'YYYY-MM' in words. */
const monthWords = (ym, lang) => { const [y, m] = ym.split('-').map(Number); return lang === 'ar' ? `${MONTHS_AR[m - 1]} ${arDigits(y)}` : `${MONTHS_EN[m - 1]} ${y}`; };
const dayWords = (d, lang) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) return ''; const [y, m, dd] = d.split('-').map(Number); return lang === 'ar' ? `${arDigits(dd)} ${MONTHS_AR[m - 1]} ${arDigits(y)}` : `${dd} ${MONTHS_EN[m - 1]} ${y}`; };
/** An amount with thousands marks and the currency: «١,٠٢٧.٥٠ ج.م.» / "EGP 1,027.50". */
function moneyText(n, lang) {
  const v = Math.round((Number(n) || 0) * 100) / 100;
  const s = v.toLocaleString('en-US', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
  // (The PDF draws «٬» and «٫» with the Latin Cairo, which has neither (src/calendar-grid.js puts only Arabic letters
  // and digits in the Arabic one): the thousands mark is a plain comma, as the pictures show «٥,٠٠٠», and the decimal
  // mark a plain point, «١,٠٢٧.٥٠» (#200; it printed a box).)
  return lang === 'ar' ? `${arDigits(s)} ج.م.` : `EGP ${s}`;
}

const W = {
  ar: { title: 'قسيمة مرتب', base: 'المرتب الأساسي', days: 'يوم', pieces: 'قطعة', extra: 'زيادة', advance: 'سلفة اتخصمت', owed: 'خصم: مصروف اترفض', other: 'خصومات تانية', net: 'الصافي', paid: 'اتدفع', on: 'يوم', receipt: 'إيصال', notPaid: 'لسه ماتدفعش', left: 'سلف لسه عليك', none: 'مفيش سلف عليك دلوقتي', kinds: { monthly: 'شهري', daily: 'يومية', piece: 'بالقطعة' }, foot: 'القسيمة دي من إبداع. أي سؤال كلّم الإدارة.' },
  en: { title: 'Payslip', base: 'Base salary', days: 'days', pieces: 'pieces', extra: 'Extra', advance: 'Advance taken back', owed: 'Deduction: rejected expense', other: 'Other deductions', net: 'Net', paid: 'Paid', on: 'on', receipt: 'receipt', notPaid: 'Not paid yet', left: 'Advances still owed', none: 'No advances owed now', kinds: { monthly: 'Monthly', daily: 'Daily', piece: 'Per piece' }, foot: 'This payslip is from ebda3. Any question: ask Management.' },
};

/**
 * The PDF: { lang, month, employee: { name, job, pay }, line: { units, base, extra, extraWhy, advanceBack, owedBack,
 * otherDeduct, otherWhy, net, paid: [{ date, amount, placeName, receiptNo }] }, advancesLeft }. Resolves to a Buffer.
 */
function payslipPdf({ lang = 'ar', month, employee, line, advancesLeft = 0 }) {
  const L = lang === 'en' ? 'en' : 'ar';
  const w = W[L];
  const rtl = L === 'ar';
  const num = (v) => (rtl ? arDigits(v) : String(v));
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A5', margin: 0, info: { Title: `${w.title} ${month} ${employee.name}`, Author: 'ebda3' } });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    const PW = doc.page.width;
    const M = 34;
    const start = rtl ? PW - M : M;
    const end = rtl ? M : PW - M;
    const a1 = rtl ? 'right' : 'left';
    const a2 = rtl ? 'left' : 'right';
    let y = 44;
    drawText(doc, rtl ? 'إبداع · ebda3.me' : 'ebda3 · ebda3.me', start, y, { size: 10, weight: 700, color: GREY, align: a1 });
    y += 30;
    drawText(doc, `${w.title} ${monthWords(month, L)}`, start, y, { size: 19, weight: 700, color: K, align: a1 });
    y += 24;
    const kind = w.kinds[(employee.pay || {}).kind] || '';
    drawText(doc, [employee.name, employee.job, kind].filter(Boolean).join(' · '), start, y, { size: 11, weight: 400, color: GREY, align: a1 });
    y += 22;
    const rule = (color = LINE, width = 0.8) => { doc.moveTo(M, y).lineTo(PW - M, y).lineWidth(width).strokeColor(color).stroke(); };
    rule();
    const row = (label, value, { note = '', color = K, bold = false } = {}) => {
      y += 20;
      drawText(doc, label, start, y, { size: 12, weight: bold ? 700 : 400, color: K, align: a1 });
      drawText(doc, value, end, y, { size: 12, weight: bold ? 700 : 400, color, align: a2 });
      if (note) { y += 15; drawText(doc, note, start, y, { size: 9, weight: 400, color: GREY, align: a1 }); }
      y += 10;
      rule();
    };
    const minus = (v) => (v ? `${rtl ? '' : '− '}${moneyText(v, L)}${rtl ? ' −' : ''}` : '—');
    const unitNote = line.units != null ? `${num(line.units)} ${employee.pay.kind === 'daily' ? w.days : w.pieces} × ${moneyText(employee.pay.rate, L)}` : '';
    row(w.base, moneyText(line.base, L), { note: unitNote });
    row(w.extra, line.extra ? moneyText(line.extra, L) : '—', { note: line.extraWhy || '' });
    row(w.advance, minus(line.advanceBack), { color: line.advanceBack ? RED : K });
    if (line.owedBack) row(w.owed, minus(line.owedBack), { color: RED });
    if (line.otherDeduct) row(w.other, minus(line.otherDeduct), { color: RED, note: line.otherWhy || '' });
    y += 6;
    doc.rect(M, y, PW - 2 * M, 34).fillColor([0, 0, 0, 4]).fill();
    doc.moveTo(M, y).lineTo(PW - M, y).lineWidth(1.6).strokeColor(K).stroke();
    drawText(doc, w.net, start - (rtl ? 8 : -8), y + 17, { size: 15, weight: 700, color: K, align: a1 });
    drawText(doc, moneyText(line.net, L), end + (rtl ? 8 : -8), y + 17, { size: 15, weight: 700, color: K, align: a2 });
    y += 52;
    const paid = (line.paid || []);
    const paidText = paid.length ? paid.map((p) => `${w.paid} ${p.placeName || ''} ${w.on} ${dayWords(p.date, L)} · ${w.receipt} ${rtl ? arDigits(String(p.receiptNo || '').replace(/-0*/, ' ')) : String(p.receiptNo || '').replace(/^س-/, 'IN-').replace(/^ص-/, 'OUT-')}`).join(' / ') : w.notPaid;
    drawText(doc, paidText, start, y, { size: 10.5, weight: 400, color: K, align: a1 });
    y += 24;
    drawText(doc, advancesLeft > 0 ? `${w.left}: ${moneyText(advancesLeft, L)}` : w.none, start, y, { size: 10.5, weight: 700, color: advancesLeft > 0 ? RED : [70, 0, 70, 30], align: a1 });
    drawText(doc, w.foot, PW / 2, doc.page.height - 30, { size: 8.5, weight: 400, color: GREY, align: 'center' });
    doc.end();
  });
}

module.exports = { payslipPdf, moneyText, monthWords };
