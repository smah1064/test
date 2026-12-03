'use strict';
// N-7 pictures: what is drawn on top of the real dashboard (docs/no-inhouse/plan.md §2 and §3.3 point 4).
//  B1 «سجّل فاتورتهم»: a printer's or workshop's invoice matched to its open job charges, in the finance panel's own
//     side sheet (dialog.fin-dlg.fin-sheet, as a material's sheet in public/js/admin-finance.js).
//  B2 the expense form: «طباعة» is no longer an expense type, with a note pointing to the printer's account.
// Every class used is the site's own (na-card, na-form, na-tag, na-note, fin-opt, fin-table, fin-sheet-*), plus a few
// for what is new (ni7-*, CSS below).
const { JOBS, NAME, OCT_INVOICE, NOV_INVOICE } = require('./seed');

let L = 'ar';
const setLang = (l) => { L = l; };
const T = (ar, en) => (L === 'ar' ? ar : en);
const n = (v) => Number(v).toLocaleString(L === 'ar' ? 'ar-EG' : 'en-US', { maximumFractionDigits: 0 });
const egp = (v) => (L === 'ar' ? `${n(v)} ج.م.` : `EGP ${n(v)}`);
const bare = (v) => n(v);
const SEP = () => (L === 'ar' ? '، ' : ' · ');
const tag = (text, cls = '') => `<span class="na-tag ${cls}">${text}</span>`;
const order = (no) => `<bdi dir="ltr">#${no}</bdi>`;
const METHOD = {
  dtf: ['DTF', 'DTF'], sublimation: ['تسامي', 'Sublimation'], paper: ['ورق', 'Paper'], canvas: ['كانفاس', 'Canvas'],
};
const method = (m) => T(...METHOD[m]);
const pieces = (k) => T(k === 1 ? 'قطعة واحدة' : k === 2 ? 'قطعتين' : k <= 10 ? `${n(k)} قطع` : `${n(k)} قطعة`, k === 1 ? '1 piece' : `${k} pieces`);
const sides = (k) => (k > 1 ? T('وشين', '2 sides') : '');
const day = (d, year = false, short = false) => new Date(`${d}T12:00:00Z`).toLocaleDateString(L === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: short && L === 'en' ? 'short' : 'long', ...(year ? { year: 'numeric' } : {}), timeZone: 'UTC' });
const size = (s) => `<bdi dir="ltr" class="ni7-nw">${s}</bdi>`;

const OPEN = JOBS.filter((j) => j.day >= '2026-11-01');
const IN = OPEN.filter((j) => j.day <= NOV_INVOICE.day);
const OURS = IN.reduce((s, j) => s + j.amount, 0); // 3,300
const DIFF = NOV_INVOICE.total - OURS; // 150
const FIX = JOBS.find((j) => j.no === 'n5'); // the canvas: 450 on our list, 600 on theirs
const BAL = JOBS.reduce((s, j) => s + j.amount, 0) - OCT_INVOICE.total; // what we owe now: 3,680
const LIMIT = 5000;

const I = {
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
  file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg>',
  clip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21 11-8.5 8.5a5 5 0 0 1-7-7L14 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L15 7"/></svg>',
};
const isNew = () => `<span class="ni7-new">${T('جديد', 'New')}</span>`;
const proto = (text) => `<p class="ni7-proto">${text || T('صورة مقترحة للموافقة · الأرقام والأسماء كلها أمثلة', 'A proposed picture for approval · every number and name is an example')}</p>`;

// ---------- B1: the sheet ----------
function jobsTable(phone) {
  const row = (j) => {
    const on = j.day <= NOV_INVOICE.day;
    const tags = [j.redo ? tag(T('اتعادت: على حسابهم', 'Redone: on them'), 'red') : '', j.no === FIX.no ? tag(T(`بيتصلّح لـ${n(600)}`, `Fixed to ${n(600)}`), 'amber') : ''].filter(Boolean).join(' ');
    const what = [pieces(j.pieces), sides(j.sides)].filter(Boolean).join(SEP());
    const amt = phone ? `<b>${egp(j.amount)}</b>` : `<b>${bare(j.amount)}</b>`;
    const box = `<input type="checkbox" class="ni7-tick"${on ? ' checked' : ''} aria-label="${T('في فاتورتهم', 'On their invoice')}">`;
    if (phone) {
      return `<label class="ni7-jrow${on ? '' : ' off'}">${box}
        <span class="ni7-jmain"><span class="ni7-jhead"><b>${order(j.order)}</b> ${tags}</span>
          <span class="ni7-jwhat">${j[L]} ${size(j.size)}</span>
          <small>${[method(j.method), what, `<span class="ni7-nw">${day(j.day, false, true)}</span>`].join(SEP())}</small></span>
        <span class="ni7-amt">${amt}</span></label>`;
    }
    return `<tr class="${on ? '' : 'off'}">
      <td class="ni7-c">${box}</td>
      <td><b>${order(j.order)}</b><small class="ni7-nw">${day(j.day, false, true)}</small></td>
      <td><span class="ni7-jwhat">${j[L]}</span>${tags ? ` ${tags}` : ''}<small>${what}</small></td>
      <td>${size(j.size)}</td>
      <td>${method(j.method)}</td>
      <td class="ni7-num">${amt}</td></tr>`;
  };
  const group = (text, cols) => (phone ? `<div class="ni7-grp">${text}</div>` : `<tr class="ni7-grp"><td colspan="${cols}">${text}</td></tr>`);
  const nov = OPEN.filter((j) => j.day <= NOV_INVOICE.day);
  const dec = OPEN.filter((j) => j.day > NOV_INVOICE.day);
  const g1 = group(`${T('في فترة الفاتورة', 'In the invoice’s period')}: ${T(`${n(nov.length)} شغلانات، متعلّمين لوحدهم`, `${nov.length} jobs, ticked by themselves`)}`, 6);
  const g2 = group(`${T('بعد الفترة', 'After the period')}: ${T('مش متعلّمين (هيتطابقوا مع فاتورة ديسمبر)', 'not ticked (they go with December’s invoice)')}`, 6);
  if (phone) return `<div class="na-list ni7-jlist">${g1}${nov.map(row).join('')}${g2}${dec.map(row).join('')}</div>`;
  return `<table class="fin-table ni7-jt"><thead><tr><th class="ni7-c"><input type="checkbox" class="ni7-tick" checked aria-label="${T('الكل', 'All')}"></th><th>${T('الطلب', 'Order')}</th><th>${T('المنتج', 'Product')}</th><th>${T('المقاس', 'Size')}</th><th>${T('الخطوة', 'Step')}</th><th class="ni7-num">${T('سعرنا (ج.م.)', 'Our price (EGP)')}</th></tr></thead>
    <tbody>${g1}${nov.map(row).join('')}${g2}${dec.map(row).join('')}</tbody></table>`;
}

function sheetHtml(phone) {
  const name = NAME[L];
  const field = (label, value, { hint = '', dir = 'ltr', cls = '' } = {}) => `<label class="${cls}"><span>${label}${hint ? ` <span class="hint">${hint}</span>` : ''}</span><input type="text" value="${value}" dir="${dir}" readonly></label>`;
  const head = `<header class="fin-sheet-head"><div class="fin-sheet-h"><h2 id="fin-sheet-h">${T('سجّل فاتورتهم', 'Record their invoice')}: <bdi>${name}</bdi></h2> ${isNew()}</div>
      <button type="button" class="btn btn-sm fin-x" aria-label="${T('اقفل', 'Close')}">${I.x}</button></header>`;
  const lead = `<p class="na-note ni7-lead">${T(
    'الشغل اللي بعتناه ليهم <b>متسجّل على حسابهم من يوم ما اتبعت</b>، بسعر قايمتهم. هنا بنطابق فاتورتهم على الشغل ده، مش بنكتبها فاتورة جديدة، فمفيش حاجة بتتحسب مرتين.',
    'The jobs we sent them are <b>on their account from the day they were sent</b>, at their price list. Here their invoice is matched to those jobs, not typed as a new bill, so nothing is counted twice.')}
    <span class="ni7-from">${I.file}${T('بيتفتح من زرار «سجّل فاتورتهم» في صفحة حسابهم، مكان «فاتورة جديدة» (اللي اتشال من حسابات المطابع والورش).', 'Opens from “Record their invoice” on their account page, in place of “New bill” (gone from printers’ and workshops’ accounts).')}</span></p>`;
  const inv = `<section class="na-card na-form ni7-inv"><h3>${T('فاتورتهم', 'Their invoice')}</h3>
      <div class="two">${field(T('رقم فاتورتهم', 'Their invoice no.'), NOV_INVOICE.no)}${field(T('تاريخها', 'Its date'), day(NOV_INVOICE.day, true), { dir: 'auto' })}</div>
      <div class="two">${field(T('الشغل من', 'Jobs from'), day('2026-11-01', true), { dir: 'auto' })}${field(T('لحد', 'To'), day(NOV_INVOICE.day, true), { dir: 'auto' })}</div>
      <p class="hint ni7-hint">${T('الشغل اللي اتبعت في الفترة دي بيتعلّم لوحده، وتقدر تشيل أو تزوّد علامة بإيدك.', 'Jobs sent in this period are ticked by themselves; you can untick or tick any by hand.')}</p>
      <div class="two ni7-total">${field(T('إجمالي فاتورتهم', 'Their invoice total'), bare(NOV_INVOICE.total), { hint: T('ج.م.', 'EGP') })}
        <label><span>${T('صورة الفاتورة', 'Photo of the invoice')} <span class="hint">${T('(اختياري)', '(optional)')}</span></span><button type="button" class="btn ni7-photo">${I.clip}<span>${T('صوّرها أو ارفعها', 'Take or upload it')}</span></button></label></div>
    </section>`;
  const jobs = `<section class="na-card ni7-jobs"><div class="ni7-h3row"><h3>${T('شغلنا عندهم ولسه متطابقش', 'Our jobs with them, not matched yet')}</h3><span class="muted small">${T(`${n(OPEN.length)} شغلانة`, `${OPEN.length} jobs`)}</span></div>
      <p class="muted small ni7-sub">${T('علّم كل شغلانة موجودة في فاتورتهم.', 'Tick every job that is on their invoice.')}</p>
      ${jobsTable(phone)}
      <p class="ni7-ticked">${T(`متعلّم ${n(IN.length)} شغلانات`, `${IN.length} jobs ticked`)} <b>${egp(OURS)}</b></p>
    </section>`;
  const cmp = `<section class="ni7-cmp" aria-live="polite">
      <div><span>${T('فاتورتهم', 'Their invoice')}</span><b>${bare(NOV_INVOICE.total)}</b></div>
      <i aria-hidden="true">·</i>
      <div><span>${T('شغلنا المتعلّم', 'Our ticked jobs')}</span><b>${bare(OURS)}</b></div>
      <i aria-hidden="true">·</i>
      <div class="d"><span>${T('الفرق', 'Difference')}</span><b>${bare(DIFF)}</b></div>
    </section>`;
  const opt = (on, title, sub, more = '') => `<div class="fin-opt${on ? ' on' : ''} ni7-opt"><label><input type="radio" name="ni7-diff"${on ? ' checked' : ''}> <span>${title}</span></label><small>${sub}</small>${more}</div>`;
  const fix = `<div class="na-form ni7-fix">
      <label>${T('أنهي شغلانة؟', 'Which job?')}<select><option>${`#${FIX.order}`} · ${FIX[L]} ${FIX.size} · ${egp(FIX.amount)}</option></select></label>
      <label><span>${T('سعرها في فاتورتهم', 'Its price on their invoice')} <span class="hint">${T('ج.م.', 'EGP')}</span></span><input type="text" value="${bare(600)}" dir="ltr" readonly></label>
      <label class="ni7-chk"><input type="checkbox" checked> <span>${T(`وغيّر قايمة أسعارهم كمان: كانفاس 40×60 = ${egp(600)}`, `Change their price list too: canvas 40×60 = ${egp(600)}`)}</span></label>
      <p class="na-note ok ni7-zero">${I.check}<span>${T('بعد التصليح: الفرق <b>صفر</b>', 'After the fix: the difference is <b>zero</b>')}</span></p>
    </div>`;
  const diff = `<section class="na-card ni7-diff"><h3>${T(`الفرق ${egp(DIFF)}: سببه إيه؟`, `The ${egp(DIFF)} difference: why?`)}</h3>
      ${opt(true, T('صلّح سعر شغلانة', 'Fix a job’s price'), T('سعرهم اتغيّر، أو قايمتنا مش محدّثة.', 'Their price changed, or our list is out of date.'), fix)}
      ${opt(false, T('مصاريف زيادة على الفاتورة', 'An extra charge on the invoice'), T('زي توصيل أو شغل مستعجل: بتتسجّل على حسابهم باسم السبب.', 'Such as delivery or a rush job: put on their account with its reason.'))}
      ${opt(false, T('مش موافقين على الفرق', 'We don’t accept the difference'), T(`بنطابق شغلنا بس (${egp(OURS)})، والفرق يستنى لحد ما يبعتوا فاتورة مصحّحة.`, `Only our jobs are matched (${egp(OURS)}); the difference waits for a corrected invoice.`))}
      <p class="ni7-rule">🔒 <span>${T(`أي زيادة على حسابهم أكتر من ${egp(LIMIT)} (الحد اللي الإدارة حطّاه) <b>بتستنى موافقة الإدارة</b> قبل ما تتحسب، زي الدفعات بالظبط.`, `Anything added to their account over ${egp(LIMIT)} (the limit Management set) <b>waits for Management’s OK</b> before it counts, exactly like payments.`)}</span></p>
    </section>`;
  const save = `<section class="na-card ni7-save"><h3>${T('لما تحفظ', 'When you save')}</h3>
      <ul class="ni7-list">
        <li>${T(`الـ${n(IN.length)} شغلانات بيتكتب على كل واحدة: ${tag(`اتطابقت مع فاتورة رقم ${NOV_INVOICE.no}`, 'green')}، ومش هتظهر هنا تاني.`, `Each of the ${IN.length} jobs is marked ${tag(`Matched to invoice no. ${NOV_INVOICE.no}`, 'green')} and leaves this list.`)}</li>
        <li>${T('مفيش فاتورة جديدة بتتعمل: الشغل محسوب من يوم ما اتبعت.', 'No new bill is made: the jobs counted from the day they were sent.')}</li>
        <li>${T(`رصيدهم بيزيد بالفرق بس: <b class="ni7-nw">${egp(BAL)} ← ${egp(BAL + DIFF)}</b>`, `Their balance changes by the difference only: <b class="ni7-nw">${egp(BAL)} → ${egp(BAL + DIFF)}</b>`)}</li>
      </ul>
      <p class="muted small ni7-before">${I.file}<span>${T(`اتطابقت قبل كده: فاتورة ${OCT_INVOICE.no} (أكتوبر)${SEP()}٦ شغلانات${SEP()}${egp(OCT_INVOICE.total)}${SEP()}اتدفعت ${day(OCT_INVOICE.paid)}`, `Matched before: invoice ${OCT_INVOICE.no} (October) · 6 jobs · ${egp(OCT_INVOICE.total)} · paid ${day(OCT_INVOICE.paid)}`)}</span></p>
    </section>`;
  const acts = `<div class="fin-sheet-acts"><button type="button" class="btn">${T('إلغاء', 'Cancel')}</button><button type="button" class="btn btn-primary">${I.check}<span>${T(`احفظ وطابق ${n(IN.length)} شغلانات`, `Save and match ${IN.length} jobs`)}</span></button></div>`;
  return `${head}<div class="fin-sheet-body">${proto()}${lead}${inv}${jobs}${cmp}${diff}${save}</div>${acts}`;
}

// ---------- B1: the account page behind the sheet (the only changes: the button, and October's jobs marked) ----------
const RECORD_BTN = () => `${I.file}<span>${T('سجّل فاتورتهم', 'Record their invoice')}</span>`;
const MATCHED_TAG = () => tag(T(`اتطابقت مع فاتورة ${OCT_INVOICE.no}`, `Matched to invoice ${OCT_INVOICE.no}`), 'green');

// ---------- "Before": a note on the real page ----------
const BEFORE_NOTE = () => `<div class="ni7-warn"><b>${T('النهارده', 'Today')}:</b> ${T(
  'لو فاتورتهم الشهرية اتكتبت هنا بـ«فاتورة جديدة»، الشغل بيتحسب <b>مرتين</b>: مرة يوم ما اتبعت (قايمة «شغل اتبعتلها» تحت)، ومرة في الفاتورة. ومفيش أي تحذير.',
  'If their monthly invoice is typed here with “New bill”, the work counts <b>twice</b>: once on the day it was sent (the “Jobs sent to them” list below) and again in the bill. Nothing warns.')}</div>`;

// ---------- B2: the expense form ----------
const EXP_NOTE = () => `<div class="na-note ni7-expnote">${isNew()} <span>${T('«طباعة» مش نوع مصروف خلاص: حساب المطبعة/الورشة بيتدفع من حسابها في «المطابع والورش».', '“Printing” is no longer an expense type: a printer’s or workshop’s bill is paid from its own account in “Printers & workshops”.')}</span>
  <button type="button" class="btn btn-sm ni7-go">${T('افتح المطابع والورش', 'Open printers & workshops')}</button></div>`;
const OLD_TAG = () => tag(T('«طباعة» نوع مقفول: المسجّل قبل كده بيفضل زي ما هو', '“Printing” is closed: what was recorded stays'), '');

const CSS = `
.ni7-proto{margin:0;padding:6px 12px;border-radius:8px;background:#fff7e0;color:#8a5a00;font-size:13px;font-weight:600}
.ni7-new{display:inline-block;padding:0 8px;border-radius:6px;background:#e0522d;color:#fff;font-size:12px;font-weight:700;line-height:1.7;vertical-align:middle}
.fin-sheet .ni7-lead{font-size:14.5px;line-height:1.7}
.fin-sheet h3{margin:0 0 8px}
.ni7-inv .two{gap:10px 12px}
.ni7-inv input[readonly]{background:#fff;color:inherit}
.ni7-hint{margin:-4px 0 0;font-size:13.5px}
.ni7-total input{font-size:18px !important;font-weight:800}
.ni7-photo{min-height:44px;display:inline-flex;align-items:center;justify-content:center;gap:8px;font-weight:600}
.ni7-photo svg{width:16px;height:16px}
.ni7-h3row{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.ni7-h3row>span{white-space:nowrap}
.ni7-sub{margin:-4px 0 8px}
.ni7-jt{font-size:14px}
.ni7-jt th,.ni7-jt td{padding:8px 6px}
.ni7-jt td small{display:block;color:var(--ink-2);font-size:12.5px}
.ni7-jt .ni7-c{width:34px;text-align:center}
.ni7-jt .ni7-num{text-align:end;white-space:nowrap}
.ni7-jt td:nth-child(4),.ni7-jt td:nth-child(5){font-size:13.5px}
.ni7-jt tr.off td{color:#8a909c}
.ni7-jt tr.off .ni7-jwhat{color:#8a909c}
.ni7-jt tr.ni7-grp td,.ni7-grp{background:#f5f6f9;font-size:13px;font-weight:800;color:#3d4452;padding:6px 10px}
.ni7-tick{width:22px;height:22px;accent-color:#171a21;margin:0;vertical-align:middle}
.ni7-nw{white-space:nowrap}
.fin-sheet input[type=radio],.fin-sheet .ni7-chk input{accent-color:#171a21}
.ni7-from{display:flex;align-items:center;gap:8px;margin-top:8px;padding-top:8px;border-top:1px dashed #c9cdd6;font-size:13.5px;font-weight:700;color:#3d4452}
.ni7-from svg{width:16px;height:16px;flex:0 0 auto}
.fin-sheet .na-form label>span .hint{font-weight:400}
.ni7-jwhat{font-weight:600}
.ni7-was{color:#8a909c;font-weight:400}
.ni7-jlist{border-radius:10px}
.ni7-jrow{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px;align-items:start;padding:10px 12px;border-top:1px solid var(--line);min-height:44px}
.ni7-jrow .ni7-tick{margin-top:2px}
.ni7-jrow.off{color:#8a909c}
.ni7-jmain{display:grid;gap:2px;min-width:0}
.ni7-jhead{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px}
.ni7-jmain small{color:var(--ink-2);font-size:12.5px}
.ni7-amt{white-space:nowrap;font-size:15px}
.ni7-ticked{margin:10px 0 0;display:flex;justify-content:space-between;gap:10px;font-size:15px;font-weight:700;border-top:1px solid var(--line);padding-top:10px}
.ni7-cmp{display:flex;align-items:stretch;justify-content:space-between;gap:6px;padding:12px 14px;border-radius:14px;background:#fff;border:2px solid #f1d28a}
.ni7-cmp>div{display:grid;gap:2px;text-align:center;flex:1 1 0}
.ni7-cmp span{font-size:13px;color:var(--ink-2);font-weight:700}
.ni7-cmp b{font-size:22px;font-weight:800}
.ni7-cmp .d{background:#fff1c2;border-radius:10px;padding:4px 6px}
.ni7-cmp .d b{color:#6b4a00}
.ni7-cmp i{align-self:center;color:#9aa1ad;font-style:normal;font-size:20px}
.ni7-opt{display:grid;grid-template-columns:minmax(0,1fr);gap:2px;padding:6px 10px;border:1px solid var(--line);margin-top:8px}
.ni7-opt.on{border-color:#171a21;background:#f6f7f9}
.ni7-opt>small{color:var(--ink-2);font-size:13.5px;padding-inline-start:32px;margin-top:-6px}
.ni7-fix{margin:8px 0 4px;padding-inline-start:32px;gap:10px}
.ni7-fix select{min-height:44px;font:inherit;font-size:14.5px}
.ni7-chk{font-weight:600 !important}
.ni7-zero{display:flex;align-items:center;gap:8px}
.ni7-zero svg{width:18px;height:18px;flex:0 0 auto}
.ni7-rule{display:flex;gap:8px;margin:12px 0 0;padding:10px 12px;border-radius:10px;background:#f3f0ff;color:#3b2d7a;font-size:14px;line-height:1.6}
.ni7-list{margin:0;padding-inline-start:20px;display:grid;gap:8px;font-size:14.5px;line-height:1.65}
.ni7-before{display:flex;align-items:center;gap:8px;margin:12px 0 0;padding-top:10px;border-top:1px solid var(--line)}
.ni7-before svg{width:16px;height:16px;flex:0 0 auto}
.fin-sheet-acts .btn{display:inline-flex;align-items:center;justify-content:center;gap:8px}
.fin-sheet-acts .btn svg{width:18px;height:18px}
.ni7-warn{margin:12px 0;padding:12px 14px;border-radius:12px;background:#fde9e6;border:2px solid #e0522d;color:#7a1a10;font-size:15px;line-height:1.7}
.ni7-ring{outline:3px solid #e0522d !important;outline-offset:3px}
.ni7-expnote{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;margin:0 0 14px;background:#e7ecff;border-color:#b9c6f5;color:#1f3a8a;font-size:14.5px;line-height:1.6}
.ni7-expnote>span:not(.ni7-new){flex:1 1 260px}
.ni7-go{min-height:44px}
.ni7-oldtag{margin-top:6px}.ni7-oldtag .na-tag{white-space:normal}
.ni7-menu{position:absolute;z-index:20;margin-top:4px;background:#fff;border:1px solid var(--line);border-radius:12px;box-shadow:0 12px 32px rgba(16,24,40,.18);padding:6px;display:grid;min-width:220px}
.ni7-menu div{padding:10px 12px;border-radius:8px;font-size:15px;font-weight:500;min-height:44px;box-sizing:border-box;display:flex;align-items:center}
.ni7-menu div.on{background:#171a21;color:#fff}
.ni7-menu p{margin:4px 0 0;padding:8px 12px 6px;border-top:1px dashed var(--line);font-size:13px;color:#6b7280}
@media (max-width:700px){
 .ni7-cmp{padding:10px 8px;gap:2px}.ni7-cmp b{font-size:19px}.ni7-cmp span{font-size:12px}
 .ni7-opt>small,.ni7-fix{padding-inline-start:0}
 .ni7-opt>small{margin-top:0}
 .ni7-inv .two{grid-template-columns:1fr 1fr}
 .ni7-total{grid-template-columns:1fr !important}
}`;

module.exports = { setLang, T, sheetHtml, RECORD_BTN, MATCHED_TAG, BEFORE_NOTE, EXP_NOTE, OLD_TAG, proto, isNew, CSS, OPEN, OURS, DIFF, BAL };
