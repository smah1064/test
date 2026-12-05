'use strict';

// A supplier's statement (the finance panel, owner's plan 29 Nov 2026): the page a WhatsApp link opens, and what
// the dashboard's Print / PDF prints. Read-only: /api/statement?t=<signed link> gives that statement and nothing else.
// In the language the link was made in; ?print=1 opens the print dialog once it is drawn.
(function () {
  const q = new URLSearchParams(location.search);
  const box = document.getElementById('st');
  const tools = document.getElementById('st-tools');
  const W = {
    ar: {
      title: 'كشف حساب', from: (a, b) => `من ${a} لـ ${b}`, printed: (d) => `بتاريخ ${d}`, date: 'التاريخ', what: 'البيان', dr: 'علينا', cr: 'دفعنا', bal: 'الرصيد',
      opening: 'رصيد أول الفترة', due: 'الرصيد المستحق لكم', ours: 'الرصيد لينا عندكم', settled: 'الحساب خالص', bill: 'فاتورة', job: 'شغل طلب', pay: 'دفعة', ret: 'مرتجع أو خصم', extra: 'مصاريف زيادة على فاتورة',
      ask: 'لأي استفسار: واتساب', print: 'اطبع / احفظ PDF', valid: (d) => `اللينك ده شغال لحد ${d}.`,
      gone: 'اللينك ده مش شغال', goneNote: 'اطلب من إبداع لينك جديد للكشف.', old: 'اللينك ده خلصت مدته', none: 'مفيش حركة في الفترة دي.',
    },
    en: {
      title: 'Statement of account', from: (a, b) => `${a} to ${b}`, printed: (d) => `Issued ${d}`, date: 'Date', what: 'Details', dr: 'We owe', cr: 'We paid', bal: 'Balance',
      opening: 'Opening balance', due: 'Balance due to you', ours: 'Balance in our favour', settled: 'Account settled', bill: 'Bill', job: 'Job for order', pay: 'Payment', ret: 'Return or discount', extra: 'Extra charge on invoice',
      ask: 'Questions: WhatsApp', print: 'Print / save as PDF', valid: (d) => `This link works until ${d}.`,
      gone: 'This link does not work', goneNote: 'Ask ebda3 for a new link to the statement.', old: 'This link has expired', none: 'No movements in this period.',
    },
  };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let L = document.documentElement.lang === 'en' ? 'en' : 'ar';
  const money = (n) => new Intl.NumberFormat(L === 'ar' ? 'ar-EG' : 'en-EG', { style: 'currency', currency: 'EGP', minimumFractionDigits: Number(n) % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(Number(n) || 0);
  const day = (d, year) => new Intl.DateTimeFormat(L === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', ...(year ? { year: 'numeric' } : {}), timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`));
  const cairoDay = (iso) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date(iso));
  function setLang(l) {
    L = l === 'en' ? 'en' : 'ar';
    document.documentElement.lang = L;
    document.documentElement.dir = L === 'ar' ? 'rtl' : 'ltr';
  }
  function gone(old) {
    const w = W[L];
    box.innerHTML = `<div class="st-gone"><h1>${esc(old ? w.old : w.gone)}</h1><p>${esc(w.goneNote)}</p></div>`;
  }
  function what(e) {
    const w = W[L];
    // (Escaped like every typed text, and kept left to right: "#INV-12", not "INV-12#".)
    if (e.kind === 'bill') return `${w.bill}${e.no ? ` <bdi dir="ltr">#${esc(e.no)}</bdi>` : ''}`;
    if (e.kind === 'job') return `${w.job} <bdi dir="ltr">#${esc(e.orderNo)}</bdi>${e.text ? `<span class="st-sub">${esc(e.text)}</span>` : ''}`;
    // (The place after a comma: «دفعة، الخزنة (كاش)», not nested brackets.)
    if (e.kind === 'payment') return `${w.pay}${e.place ? `${L === 'ar' ? '، ' : ', '}${esc(e.place)}` : ''}${e.ref ? `<span class="st-sub" dir="auto">${esc(e.ref)}</span>` : ''}`;
    // (ni: an extra charge on a printer's or workshop's invoice, D-72.)
    if (e.kind === 'extra') return `${w.extra}${e.no ? ` <bdi dir="ltr">${esc(e.no)}</bdi>` : ''}${e.text ? `<span class="st-sub">${esc(e.text)}</span>` : ''}`;
    return `${w.ret}${e.text ? `<span class="st-sub">${esc(e.text)}</span>` : ''}`;
  }
  function draw(d) {
    setLang(d.lang);
    const w = W[L];
    const st = d.statement;
    document.title = `${w.title} · ${d.party.name}`;
    const row = (cls, date, text, dr, cr, bal) => `<tr class="${cls}"><td class="st-d">${date}</td><td class="st-w">${text}</td>`
      + `<td class="st-n st-dr" data-l="${esc(w.dr)}">${dr ? esc(money(dr)) : ''}</td><td class="st-n st-cr" data-l="${esc(w.cr)}">${cr ? esc(money(cr)) : ''}</td><td class="st-n st-bal" data-l="${esc(w.bal)}">${esc(money(bal))}</td></tr>`;
    const closeWord = st.closing > 0.004 ? w.due : st.closing < -0.004 ? w.ours : w.settled;
    const logo = L === 'ar' ? '/img/logo-ar-header.svg' : '/img/logo-en-header.svg';
    box.innerHTML = `
      <header class="st-head"><img src="${logo}" alt="${L === 'ar' ? 'إبداع' : 'ebda3'}"><div><h1>${esc(w.title)}</h1><p>${esc(d.party.name)}، ${esc(w.from(day(st.from, true), day(st.to, true)))}</p></div></header>
      <div class="st-meta"><span>${esc(d.shop.name)}</span><span>${esc(w.printed(day(cairoDay(d.printedAt), true)))}</span></div>
      <table class="st-table"><thead><tr><th>${esc(w.date)}</th><th>${esc(w.what)}</th><th class="st-n">${esc(w.dr)}</th><th class="st-n">${esc(w.cr)}</th><th class="st-n">${esc(w.bal)}</th></tr></thead><tbody>
        ${row('st-open', esc(day(st.from)), esc(w.opening), 0, 0, st.opening)}
        ${st.lines.map((e) => row('', esc(day(e.date)), what(e), e.debit, e.credit, e.balance)).join('') || `<tr><td colspan="5" class="st-note">${esc(w.none)}</td></tr>`}
        ${row('st-close', '', esc(closeWord), st.debit, st.credit, Math.abs(st.closing))}
      </tbody></table>
      <p class="st-note">${d.shop.whatsapp ? `${esc(w.ask)} <bdi dir="ltr">+${esc(d.shop.whatsapp)}</bdi>. ` : ''}${esc(w.valid(day(cairoDay(d.expiresAt), true)))}</p>`;
    // (Arabic separators: the comma after the name is «،»; English uses ", ".)
    if (L === 'en') box.querySelector('.st-head p').textContent = `${d.party.name}, ${w.from(day(st.from, true), day(st.to, true))}`;
    const btn = document.getElementById('st-print');
    btn.textContent = w.print;
    btn.onclick = () => window.print();
    tools.hidden = false;
    if (q.get('print') === '1') setTimeout(() => window.print(), 300);
  }
  const t = q.get('t');
  if (!t) { gone(false); return; }
  fetch(`/api/statement?t=${encodeURIComponent(t)}`, { headers: { Accept: 'application/json' } })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then(draw)
    .catch((s) => gone(s === 410));
}());
