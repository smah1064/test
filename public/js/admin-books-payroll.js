/*
 * Admin → «الحسابات» → «الدفاتر» → «المرتبات» (Management only), and a person's own «مرتبي» on «اليوم» (Management's
 * decision 8 and answers 5, 7 and C, #142; plan §8; pictures acc-5 and acc-5-payslip-phone). Guide:
 * docs/accounting/how-it-works.md, "public/js/admin-books-payroll.js".
 *
 *  - «المرتبات» (acc-5): the month (and the months before), «+ سلفة», «+ موظف»; four totals (the month's salaries,
 *    taken off, paid, left to pay); the table: each person (job, «من غير حساب» when they have no dashboard login), how
 *    they are paid (monthly, days × rate, pieces × rate), base, extra, advance taken back (with its plan), deductions
 *    (a rejected box expense, others), net, paid ✓ or «ادفع», the payslip («في حسابه ✓», or «ابعت القسيمة واتساب
 *    (PDF)»). While the month is a draft the days, pieces, extra and deductions are typed in the table and «اعتمد الشهر»
 *    fixes it; then «ادفع لـ … الباقيين». The advance card: all from the next salary, or over N months (its months
 *    shown before saving). Finance never opens this tab (the server refuses: `payroll`).
 *  - «مرتبي» (acc-5-payslip-phone): a card on «اليوم» for a person whose login is linked to an employee; it opens their
 *    payslips by month, read only, with the PDF.
 *
 * Registered with js/admin-books.js (AdminBooks.register('payroll', …)). The server: src/acct-routes.js and
 * src/acct-payroll.js; the PDF: src/acct-payslip.js.
 */
window.AdminBooksPayroll = (() => {
  'use strict';
  if (typeof document === 'undefined' || !window.AdminBooks) return {};
  const P = { month: '', typed: {}, adv: { employeeId: '', amount: '', placeId: '', plan: 'next', months: '3' }, saving: null, mine: null, mineMonth: '' };
  const addMonths = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`; };

  async function load(k) {
    const d = await k.H.api(`/api/admin/books/payroll${P.month ? `?month=${encodeURIComponent(P.month)}` : ''}`);
    P.month = d.month;
    if (!P.adv.placeId) P.adv.placeId = ((d.places.find((p) => p.kind === 'cash') || d.places[0]) || {}).id || '';
    return d;
  }
  const kindTag = (k, l) => {
    const look = { monthly: '', daily: 'blue', piece: 'amber' }[l.pay && l.pay.kind];
    return `<span class="na-tag ${look}">${k.esc(k.t(`bk.pr.kind.${(l.pay || {}).kind}`))}</span>`;
  };
  function html(k) {
    const d = k.S.part;
    if (!d) return '';
    const { t, esc, money, num } = k;
    const draft = d.status !== 'approved';
    const tt = d.totals;
    const months = `<div class="na-chips"><button type="button" class="na-chip on">${esc(k.monthName(d.month))}</button><label class="bk-months"><span class="sr-only">${esc(t('bk.pr.before'))}</span><select data-bk-pmonth aria-label="${esc(t('bk.pr.before'))}"><option value="">${esc(t('bk.pr.before'))} ▾</option>${d.months.filter((m) => m !== d.month).map((m) => `<option value="${m}">${esc(k.monthName(m))}</option>`).join('')}<option value="${addMonths(d.month, 1)}">${esc(k.monthName(addMonths(d.month, 1)))}</option></select></label></div>`;
    const tools = `<div class="na-toolbar bk-tools">${months}<div class="ac-acts bk-acts"><button class="btn" type="button" data-bk-padv-go>${esc(t('bk.pr.advance'))}</button><button class="btn" type="button" data-bk-pemp>${esc(t('bk.pr.employee'))}</button><button class="btn" type="button" data-bk-excel>${esc(t('bk.rc.excel'))}</button></div></div>`;
    if (!d.lines.length) return `${tools}<div class="na-card"><p class="muted">${esc(t('bk.pr.none'))}</p><button class="btn btn-primary" type="button" data-bk-pemp>${esc(t('bk.pr.employee'))}</button></div>${notes(k)}`;
    const tiles = `<div class="na-nums">${k.tile(money(tt.gross), t('bk.pr.t.month', { month: k.monthName(d.month) }), esc(t('bk.pr.t.monthSub', { n: num(tt.people) })))}${k.tile(money(tt.advanceBack + tt.owedBack + tt.otherDeduct), t('bk.pr.t.taken'), esc(t('bk.pr.t.takenSub', { a: num(tt.advanceBack), d: num(tt.owedBack + tt.otherDeduct) })))}${k.tile(money(tt.paid), t('bk.pr.t.paid', { n: num(tt.paidFull) }), '', 'good')}${k.tile(money(tt.left), t('bk.pr.t.left', { n: num(tt.people - tt.paidFull) }), '', tt.left > 0 ? 'warn' : '')}</div>`;
    const box = (l, f, ph) => `<input type="text" inputmode="decimal" dir="ltr" class="bk-pin" data-bk-pt="${esc(l.employeeId)}|${f}" value="${esc(k.boxNum((P.typed[l.employeeId] || {})[f] ?? (l[f] || '')))}" placeholder="${esc(ph || '')}" aria-label="${esc(t(`bk.pr.col.${f}`))}">`;
    // (#193: on a phone each person is a card: the name and the net first, the parts with their labels, «ادفع» and the
    // payslip full width.)
    const L = (c) => ` data-l="${esc(t(`bk.pr.col.${c}`))}"`;
    const rows = d.lines.map((l) => {
      const paid = l.paidAmount >= l.net - 0.004 && l.net > 0;
      const unitsLine = l.pay && l.pay.kind !== 'monthly' ? (draft ? `<span class="bk-units">${box(l, 'units', '0')} × ${num(l.pay.rate)}</span>` : `<small>${esc(t(l.pay.kind === 'daily' ? 'bk.pr.daysX' : 'bk.pr.piecesX', { n: num(l.units || 0), r: num(l.pay.rate) }))}</small>`) : '';
      const advNote = l.advanceBack ? `<small>${esc((l.advances || []).map((a) => (a.plan && a.plan.kind === 'months' ? t('bk.pr.advMonths', { v: num(a.amount), n: num(a.plan.months), m: num(a.schedule[0].amount) }) : t('bk.pr.advNext', { v: num(a.amount) }))).join(k.ar() ? '، ' : ' · '))}</small>` : '';
      const ded = draft ? box(l, 'otherDeduct', '0') : (l.otherDeduct ? `− ${num(l.otherDeduct)}` : '');
      const owed = l.owedBack ? `<span class="bad">− ${num(l.owedBack)}</span><small class="bad">${esc(t('bk.pr.owedWhy'))}</small>` : '';
      const pay = draft ? '<span class="muted">—</span>' : paid ? `<span class="na-tag green">${esc(t('bk.pr.paidOn', { d: k.shortDay((l.paid.slice(-1)[0] || {}).date) }))}</span><small>${esc(k.tr(((d.places.find((p) => p.id === (l.paid.slice(-1)[0] || {}).placeId)) || {}).name))}</small>` : `<button class="btn btn-sm btn-dark" type="button" data-bk-ppay="${esc(l.employeeId)}">${esc(t('bk.pr.pay'))}</button>${l.paidAmount ? `<small>${esc(t('bk.pr.paidPart', { v: num(l.paidAmount) }))}</small>` : ''}`;
      const slip = draft ? '' : l.login ? `<small>${esc(t('bk.pr.inAccount'))}</small><button class="btn btn-sm" type="button" data-bk-pslip="${esc(l.employeeId)}">${esc(t('bk.pr.waSmall'))}</button>` : `<button class="btn btn-sm bk-wa-btn" type="button" data-bk-pslip="${esc(l.employeeId)}">${esc(t('bk.pr.waSend'))}</button>`;
      return `<tr class="${l.owedBack ? 'rej' : ''}"><td class="c-head"><b>${esc(l.name)}</b><small>${esc(l.job)}</small>${l.login ? '' : `<span class="na-tag amber">${esc(t('bk.pr.noLogin'))}</span>`}</td>
        <td class="c-sm"${L('kind')}>${kindTag(k, l)}${unitsLine}</td><td class="n c-sm"${L('base')}>${num(l.base)}</td><td class="n c-sm"${L('extra')}>${draft ? box(l, 'extra', '0') : l.extra ? `+ ${num(l.extra)}` : '—'}</td>
        <td class="n c-sm"${L('advanceBack')}>${l.advanceBack ? `− ${num(l.advanceBack)}` : '—'}${advNote}</td><td class="n c-sm"${L('deduct')}>${owed}${ded || (owed ? '' : '—')}</td>
        <td class="n c-amt"${L('net')}><b>${money(l.net)}</b></td><td class="c-acts${draft ? ' none' : ''}">${pay}</td><td class="c-acts${slip ? '' : ' none'}">${slip}</td></tr>`;
    }).join('');
    const head = ['employee', 'kind', 'base', 'extra', 'advanceBack', 'deduct', 'net', 'pay', 'slip'].map((c) => `<th class="${['base', 'extra', 'advanceBack', 'deduct', 'net'].includes(c) ? 'n' : ''}">${esc(t(`bk.pr.col.${c}`))}</th>`).join('');
    const foot = `<tr><td class="c-head"><b>${esc(t('bk.pr.total', { n: num(tt.people) }))}</b></td><td></td><td class="n c-sm"${L('base')}>${num(tt.base)}</td><td class="n c-sm"${L('extra')}>+ ${num(tt.extra)}</td><td class="n c-sm"${L('advanceBack')}>− ${num(tt.advanceBack)}</td><td class="n c-sm"${L('deduct')}>− ${num(tt.owedBack + tt.otherDeduct)}</td><td class="n c-amt"${L('net')}>${money(tt.net)}</td><td colspan="2" class="c-acts">${draft && d.month > k.todayOf().slice(0, 7) ? `<small class="muted">${esc(t('bk.pr.futureNote'))}</small>` : draft ? `<button class="btn btn-primary" type="button" data-bk-papprove>${esc(t('bk.pr.approve'))}</button>` : tt.left > 0.004 ? `<button class="btn btn-primary" type="button" data-bk-ppayall>${esc(t('bk.pr.payAll', { n: num(tt.people - tt.paidFull), v: num(tt.left) }))}</button>` : `<span class="na-tag green">${esc(t('bk.pr.allPaid'))}</span>`}${!draft && tt.paid === 0 ? ` <button class="link-btn ac-link" type="button" data-bk-preopen>${esc(t('bk.pr.reopen'))}</button>` : ''}</td></tr>`;
    const table = `<div class="na-card">${draft ? `<p class="na-note">${esc(t('bk.pr.draftNote'))}</p>` : ''}<div class="bk-scroll"><table class="fin-table bk-pr bk-cards"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody><tfoot>${foot}</tfoot></table></div></div>`;
    return `${tools}${tiles}${table}<div class="ac-grid2">${advanceCard(k, d)}<div>${notes(k)}</div></div>`;
  }
  function notes(k) {
    return `<p class="bk-strip warn">${k.esc(k.t('bk.pr.note.private'))}</p><p class="bk-strip">${k.esc(k.t('bk.pr.note.slips'))}</p><p class="bk-strip">${k.esc(k.t('bk.pr.note.base'))}</p>`;
  }
  /** The schedule an advance would follow, as the server will make it (src/acct-payroll.js advanceSchedule). */
  function schedule(amount, plan, months, from) {
    const first = addMonths(from, 1);
    if (plan !== 'months') return [{ month: first, amount }];
    const n = Math.max(2, Math.min(24, Number(months) || 2));
    const part = Math.floor((amount * 100) / n) / 100;
    return Array.from({ length: n }, (_, i) => ({ month: addMonths(first, i), amount: i === n - 1 ? Math.round((amount - part * (n - 1)) * 100) / 100 : part }));
  }
  function advanceCard(k, d) {
    const { t, esc, num } = k;
    const a = P.adv;
    const amount = k.amountOf(a.amount) || 0;
    const sch = amount ? schedule(amount, a.plan, a.months, k.todayOf().slice(0, 7)) : [];
    const sched = (plan) => (amount ? schedule(amount, plan, a.months, k.todayOf().slice(0, 7)).map((s) => `${k.monthName(s.month).split(' ')[0]}: − ${num(s.amount)}`).join(k.ar() ? '، ' : ', ') : '');
    void sch;
    return `<form class="na-card bk-adv" data-bk-padv><h2 class="na-h2">${esc(t('bk.pr.advance'))}<small>${esc(t('bk.pr.advSub'))}</small></h2>
      <div class="ac-fgrid two"><label class="ac-f"><span>${esc(t('bk.pr.who'))}</span><select data-bk-pa="employeeId"><option value="">${esc(t('bk.pr.pick'))}</option>${d.employees.filter((e) => e.active !== false).map((e) => `<option value="${esc(e.id)}"${a.employeeId === e.id ? ' selected' : ''}>${esc(e.name)}</option>`).join('')}</select></label>
      <label class="ac-f"><span>${esc(t('bk.pr.amount'))}</span><span class="ac-in"><input type="text" inputmode="decimal" dir="ltr" data-bk-pa="amount" value="${esc(a.amount)}"><span class="u">${esc(t('bk.egp'))}</span></span></label>
      <label class="ac-f"><span>${esc(t('bk.box.from'))}</span><select data-bk-pa="placeId">${d.places.map((p) => `<option value="${esc(p.id)}"${a.placeId === p.id ? ' selected' : ''}>${esc(k.tr(p.name))}</option>`).join('')}</select></label></div>
      <div class="bk-ways"><label class="bk-way${a.plan === 'next' ? ' on' : ''}"><input type="radio" name="bk-pplan" value="next"${a.plan === 'next' ? ' checked' : ''}><span><b>${esc(t('bk.pr.planNext'))}</b><small>${esc(sched('next'))}</small></span></label>
      <label class="bk-way${a.plan === 'months' ? ' on' : ''}"><input type="radio" name="bk-pplan" value="months"${a.plan === 'months' ? ' checked' : ''}><span><b>${esc(t('bk.pr.planMonths'))} <input type="text" inputmode="numeric" dir="ltr" class="bk-pin bk-nmonths" data-bk-pa="months" value="${esc(k.boxNum(a.months))}" aria-label="${esc(t('bk.pr.months'))}"> ${esc(t('bk.pr.months'))}</b><small>${esc(sched('months'))}</small></span></label></div>
      <div class="ac-acts bk-save"><button class="btn btn-primary" type="submit">${esc(t('bk.pr.advSave'))}</button></div></form>`;
  }
  async function saveTyped(k) {
    clearTimeout(P.saving);
    P.saving = null;
    const d = k.S.part;
    if (!d || d.status === 'approved') return null;
    return k.H.api(`/api/admin/books/payroll/${d.month}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ typed: P.typed }) });
  }
  async function click(e, k) {
    const d = k.S.part;
    const { t } = k;
    if (e.target.closest('[data-bk-papprove]')) {
      // (The total as just saved, not the page's copy from before the last keys: #282 F25.)
      const now = (await saveTyped(k)) || d;
      const ok = await k.H.ask({ title: t('bk.pr.approveTitle', { month: k.monthName(d.month) }), note: t('bk.pr.approveNote', { v: k.money(((now && now.totals) || d.totals).gross) }), fields: [], ok: t('bk.pr.approve') });
      if (ok) await k.send(`/api/admin/books/payroll/${d.month}/approve`, 'POST', {}, t('bk.pr.approved'));
      return true;
    }
    if (e.target.closest('[data-bk-preopen]')) { await k.send(`/api/admin/books/payroll/${d.month}/reopen`, 'POST', {}, t('bk.pr.reopened')); return true; }
    const pp = e.target.closest('[data-bk-ppay]');
    if (pp || e.target.closest('[data-bk-ppayall]')) {
      const l = pp ? d.lines.find((x) => x.employeeId === pp.dataset.bkPpay) : null;
      const v = await k.H.ask({
        title: l ? t('bk.pr.payTitle', { name: l.name }) : t('bk.pr.payAllTitle', { n: k.num(d.totals.people - d.totals.paidFull) }),
        note: l ? t('bk.pr.payNote', { v: k.money(l.net - l.paidAmount) }) : t('bk.pr.payAllNote', { v: k.money(d.totals.left) }),
        fields: [{ key: 'placeId', label: t('bk.box.from'), type: 'select', options: d.places.map((p) => ({ value: p.id, label: k.tr(p.name) })), value: (l && l.payPlaceId) || P.adv.placeId }, { key: 'date', label: t('bk.cq.on'), value: k.todayOf(), dir: 'ltr' }],
        ok: t('bk.pr.pay'),
      });
      if (v && !(await k.placeOk(d.places, v.placeId, l ? k.round2(l.net - l.paidAmount) : d.totals.left))) return true;
      if (v) await k.send(`/api/admin/books/payroll/${d.month}/pay`, 'POST', { ...(l ? { employeeId: l.employeeId } : { all: true }), placeId: v.placeId, date: v.date }, t('bk.pr.paid'));
      return true;
    }
    const sl = e.target.closest('[data-bk-pslip]');
    if (sl) {
      const r = await k.H.api(`/api/admin/books/payroll/${d.month}/slip/${encodeURIComponent(sl.dataset.bkPslip)}/link`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lang: k.ar() ? 'ar' : 'en' }) });
      window.open(r.whatsapp, '_blank', 'noopener');
      k.H.toast(t('bk.pr.linkMade'));
      return true;
    }
    if (e.target.closest('[data-bk-padv-go]')) { const f = document.querySelector('#bk-root [data-bk-padv]'); if (f) { f.scrollIntoView({ block: 'center' }); f.querySelector('select').focus(); } return true; }
    if (e.target.closest('[data-bk-pemp]')) {
      const v = await k.H.ask({
        title: t('bk.pr.empTitle'),
        note: t('bk.pr.empNote'),
        fields: [
          { key: 'name', label: t('bk.pr.name') }, { key: 'job', label: t('bk.pr.job') },
          { key: 'kind', label: t('bk.pr.col.kind'), type: 'select', options: ['monthly', 'daily', 'piece'].map((x) => ({ value: x, label: t(`bk.pr.kind.${x}`) })) },
          { key: 'amount', label: t('bk.pr.rate'), inputmode: 'decimal', dir: 'ltr' },
          { key: 'phone', label: t('bk.pr.phone'), inputmode: 'tel', dir: 'ltr' },
          { key: 'staffId', label: t('bk.pr.login'), type: 'select', options: [{ value: '', label: t('bk.pr.noLoginOpt') }, ...d.staff.filter((s) => !d.employees.some((x) => x.staffId === s.id)).map((s) => ({ value: s.id, label: s.name }))] },
          { key: 'payPlaceId', label: t('bk.pr.payFrom'), type: 'select', options: d.places.map((p) => ({ value: p.id, label: k.tr(p.name) })) },
        ],
        ok: t('bk.save'),
        check: (x) => (!x.name ? t('bk.e.name') : k.amountErr(x.amount)),
      });
      if (!v) return true;
      const amount = k.amountOf(v.amount);
      await k.send('/api/admin/books/employees', 'POST', { name: v.name, job: v.job, phone: v.phone, staffId: v.staffId || undefined, payPlaceId: v.payPlaceId, pay: v.kind === 'monthly' ? { kind: 'monthly', base: amount } : { kind: v.kind, rate: amount } }, t('bk.pr.empSaved'));
      return true;
    }
    return false;
  }
  function input(e, k) {
    const el = e.target;
    if (el.dataset.bkPt) {
      const [id, f] = el.dataset.bkPt.split('|');
      P.typed[id] = { ...(P.typed[id] || {}), [f]: el.value.trim() };
      clearTimeout(P.saving);
      // (Kept as a draft a moment after typing stops; the totals are worked out again by the server.)
      P.saving = setTimeout(async () => { await saveTyped(k).catch(() => {}); k.S.drawn = ''; const a = document.activeElement; const key = a && a.dataset && a.dataset.bkPt; await k.refresh(); if (key) { const b = document.querySelector(`#bk-root [data-bk-pt="${key}"]`); if (b) { b.focus(); b.setSelectionRange(b.value.length, b.value.length); } } }, 700);
      return;
    }
    if (el.dataset.bkPa) { P.adv[el.dataset.bkPa] = el.value; if (el.dataset.bkPa !== 'employeeId' && el.dataset.bkPa !== 'placeId') { const f = document.querySelector('#bk-root [data-bk-padv]'); if (f) { const keep = el.dataset.bkPa; k.render(); const b = document.querySelector(`#bk-root [data-bk-pa="${keep}"]`); if (b) { b.focus(); b.setSelectionRange(b.value.length, b.value.length); } } } }
  }
  async function change(e, k) {
    const el = e.target;
    if (el.matches('[data-bk-pmonth]') && el.value) { P.month = el.value; P.typed = {}; await k.refresh(); return; }
    if (el.name === 'bk-pplan') { P.adv.plan = el.value; k.render(); return; }
    if (el.dataset.bkPa) P.adv[el.dataset.bkPa] = el.value;
  }
  document.addEventListener('submit', async (e) => {
    const f = e.target.closest && e.target.closest('#bk-root [data-bk-padv]');
    if (!f) return;
    e.preventDefault();
    const k = AdminBooks.kit();
    const a = P.adv;
    const amount = k.amountOf(a.amount);
    if (!a.employeeId) return void k.H.toast(k.t('bk.pr.pickWho'), 'error');
    if (!(amount > 0)) return void k.H.toast(k.amountErr(a.amount), 'error');
    // (#187: an advance that would take the place below zero is asked about first.)
    if (!(await k.placeOk((k.S.part || {}).places, a.placeId, amount))) return;
    const r = await k.send('/api/admin/books/advances', 'POST', { employeeId: a.employeeId, amount, placeId: a.placeId, date: k.todayOf(), plan: a.plan === 'months' ? { kind: 'months', months: Number(k.amountOf(a.months)) } : { kind: 'next' } }, k.t('bk.pr.advSaved'));
    if (r && r.id) { P.adv = { ...P.adv, employeeId: '', amount: '' }; k.render(); }
  });
  AdminBooks.register('payroll', { load, html, click, input, change, reset() { Object.assign(P, { month: '', typed: {}, mine: null }); } });

  // ==================== «مرتبي» on «اليوم» (acc-5-payslip-phone) ====================
  async function todayCard(host) {
    const k = AdminBooks.kit();
    if (!k || !k.H || !host) return;
    let r;
    try { r = await k.H.api('/api/admin/books/myslips'); } catch (e) { return; }
    P.mine = r;
    if (!r || !r.employee) return;
    const last = r.slips[0];
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'na-card bk-mycard';
    card.dataset.bkMyslips = '';
    card.innerHTML = `<b>💵 ${k.esc(k.t('bk.my.slips'))}</b><span>${k.esc(last ? k.t('bk.my.slipLast', { month: k.monthName(last.month), v: k.money(last.net) }) : k.t('bk.my.slipNone'))}</span>`;
    host.appendChild(card);
    host.hidden = false;
  }
  function slipHtml(k, r) {
    const { t, esc, money } = k;
    if (!r.slips.length) return `<p class="muted">${esc(t('bk.my.slipNone'))}</p>`;
    const month = P.mineMonth || r.slips[0].month;
    const s = r.slips.find((x) => x.month === month) || r.slips[0];
    const row = (a, b, note = '', cls = '') => `<tr><td>${esc(a)}${note ? `<small>${esc(note)}</small>` : ''}</td><td class="n ${cls}">${b}</td></tr>`;
    const paid = s.paidAmount >= s.net - 0.004 && s.net > 0;
    const chips = `<div class="na-chips">${r.slips.slice(0, 6).map((x) => `<button type="button" class="na-chip${x.month === s.month ? ' on' : ''}" data-bk-myslip="${x.month}">${esc(k.monthName(x.month))}</button>`).join('')}</div>`;
    return `${chips}<div class="na-card bk-slip"><div class="ac-head"><h3>${esc(t('bk.my.slipTitle', { month: k.monthName(s.month).split(' ')[0] }))}</h3><span class="na-tag ${paid ? 'green' : 'amber'}">${esc(t(paid ? 'bk.my.slipPaid' : 'bk.my.slipNotPaid'))}</span></div>
      <p class="muted">${esc([r.employee.name, r.employee.job, t(`bk.pr.kind.${r.employee.pay.kind}`)].filter(Boolean).join(' · '))}</p>
      <table class="ac-st"><tbody>${row(t('bk.my.base'), money(s.base), s.units != null ? t(r.employee.pay.kind === 'daily' ? 'bk.pr.daysX' : 'bk.pr.piecesX', { n: k.num(s.units), r: k.num(r.employee.pay.rate) }) : '')}
      ${row(t('bk.pr.col.extra'), s.extra ? money(s.extra) : '—', s.extraWhy || '')}
      ${row(t('bk.pr.col.advanceBack'), s.advanceBack ? `− ${money(s.advanceBack)}` : '—', '', s.advanceBack ? 'neg' : '')}
      ${s.owedBack ? row(t('bk.my.owedRow'), `− ${money(s.owedBack)}`, r.rejected.map((x) => `«${x.text}» ${k.shortDay(x.date)}: ${x.why}`).join(k.ar() ? '، ' : ', '), 'neg') : ''}
      ${s.otherDeduct ? row(t('bk.pr.col.deduct'), `− ${money(s.otherDeduct)}`, s.otherWhy || '', 'neg') : ''}
      <tr class="big"><td>${esc(t('bk.pr.col.net'))}</td><td>${money(s.net)}</td></tr></tbody></table>
      ${s.paid.length ? `<p>${esc(s.paid.map((p) => t('bk.my.paidLine', { place: k.tr(p.placeName), d: k.longDay(p.date), no: k.boxNum(p.receiptNo || '') })).join(' / '))}</p>` : ''}
      <p class="ac-balance${r.advancesLeft > 0 ? ' bad' : ''}">${esc(r.advancesLeft > 0 ? t('bk.my.advLeft', { v: money(r.advancesLeft) }) : t('bk.my.advNone'))}</p>
      <button class="btn btn-block" type="button" data-bk-myslip-pdf="${s.month}">${esc(t('bk.my.pdf'))}</button></div>
      <p class="muted small">${esc(t('bk.my.slipNote'))}</p>`;
  }
  async function openMine() {
    const k = AdminBooks.kit();
    const r = await k.H.api('/api/admin/books/myslips');
    const dlg = document.createElement('dialog');
    dlg.className = 'ask-form bk-sheet bk-mysheet';
    const draw = () => { dlg.innerHTML = `<div class="bk-sheet-head"><h2>${k.esc(k.t('bk.my.slips'))}</h2><button class="btn" type="button" data-sheet-close>${k.esc(k.t('bk.close'))}</button></div><div class="bk-mine">${slipHtml(k, r)}</div>`; };
    draw();
    document.body.appendChild(dlg);
    const done = () => { dlg.close(); dlg.remove(); };
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); done(); });
    dlg.addEventListener('click', async (e) => {
      if (e.target.closest('[data-sheet-close]')) return done();
      const m = e.target.closest('[data-bk-myslip]');
      if (m) { P.mineMonth = m.dataset.bkMyslip; draw(); return; }
      const pdf = e.target.closest('[data-bk-myslip-pdf]');
      if (pdf) {
        const token = (() => { try { return sessionStorage.getItem('pod-admin-token') || ''; } catch (err) { return ''; } })();
        const res = await fetch(`/api/admin/books/myslips/${pdf.dataset.bkMyslipPdf}.pdf`, { headers: { Authorization: `Bearer ${token}`, 'x-lang': k.ar() ? 'ar' : 'en' } });
        if (!res.ok) return void k.H.toast(k.t('bk.my.pdfFailed'), 'error');
        const url = URL.createObjectURL(await res.blob());
        const a = document.createElement('a');
        a.href = url;
        a.download = `payslip-${pdf.dataset.bkMyslipPdf}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      }
    });
    dlg.showModal();
  }
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('[data-bk-myslips]')) openMine(); });
  return { todayCard, schedule };
})();
