/*
 * Admin → «الحسابات» → «الدفاتر» → «الشيكات» (Management's decisions 5 and 6 and answer C, #142; plan §8; picture
 * acc-4). Guide: docs/accounting/how-it-works.md, "public/js/admin-books-cheques.js".
 *
 *  - Who: Finance records cheques and moves them through their statuses (Management sees everything and gets the same
 *    reminders), said in the line at the top.
 *  - Two tabs, «اللي استلمناها» and «اللي دفعناها», «⬇ Excel», «+ شيك جديد»; four totals for the tab; the reminder strip
 *    (cheques due within 3 days, and late ones); the table: number and bank, from / to, amount, due date (with «بعد
 *    يومين» or «بتاريخ مؤجل»), status chip, front and back photos, the next move («اتودع», «اتصرف ✓ / رجع ✗», «كلّمهم»
 *    for a bounced one).
 *  - One cheque: its path of statuses, front and back pictures (added from the camera), the details (amount, for,
 *    received on and by whom, due, the reminder, its receipt), print.
 *
 * Registered with js/admin-books.js (AdminBooks.register('cheques', …)). The server: src/acct-routes.js and
 * src/acct-cheques.js.
 */
window.AdminBooksCheques = (() => {
  'use strict';
  if (typeof document === 'undefined' || !window.AdminBooks) return {};
  const C = { dir: 'in', open: null };
  const LOOK = { held: 'amber', deposited: 'blue', cleared: 'green', bounced: 'red', issued: 'amber', cashed: 'green', cancelled: '' };

  async function load(k) {
    if (k.S.chequeId) { C.open = k.S.chequeId; k.S.chequeId = null; }
    const d = await k.H.api(`/api/admin/books/cheques?dir=${C.dir}${C.open ? `&id=${encodeURIComponent(C.open)}` : ''}`);
    if (d.one && d.one.dir !== C.dir) { C.dir = d.one.dir; return k.H.api(`/api/admin/books/cheques?dir=${C.dir}&id=${encodeURIComponent(C.open)}`); }
    return d;
  }
  const when = (k, c) => {
    const { t, num } = k;
    if (!c.open) return '';
    if (c.days < 0) return `<span class="na-tag red">⏰ ${k.esc(t('bk.cq.late', { n: num(-c.days) }))}</span>`;
    if (c.days <= 3) return `<span class="na-tag amber">⏰ ${k.esc(c.days === 0 ? t('bk.cq.today') : t(c.days === 1 ? 'bk.cq.tomorrow' : c.days === 2 ? 'bk.cq.in2' : 'bk.cq.inDays', { n: num(c.days) }))}</span>`;
    return `<span class="na-tag blue">${k.esc(t('bk.cq.postDated'))}</span>`;
  };
  const statusChip = (k, c) => {
    const h = (c.history || []).slice(-1)[0] || {};
    const day = h.status === c.status && h.date && h.date !== c.date ? ` ${k.shortDay(h.date)}` : '';
    return `<span class="na-tag ${LOOK[c.status] || ''}">${k.esc(k.t(`bk.cq.st.${c.dir}.${c.status}`))}${k.esc(day)}</span>`;
  };
  function html(k) {
    const d = k.S.part;
    if (!d) return '';
    const { t, esc, money, num } = k;
    const who = `<p class="ac-rule bk-cq-who">${esc(t('bk.cq.who'))}</p>`;
    const tools = `<div class="na-toolbar bk-tools"><div class="na-chips">${['in', 'out'].map((x) => `<button type="button" class="na-chip${C.dir === x ? ' on' : ''}" data-bk-cdir="${x}">${esc(t(`bk.cq.tab.${x}`))} <span class="na-tag">${esc(num(d.counts[x]))}</span></button>`).join('')}</div>
      <div class="ac-acts bk-acts"><button class="btn" type="button" data-bk-excel>${esc(t('bk.rc.excel'))}</button>${k.can('books.edit') ? `<button class="btn btn-dark" type="button" data-bk-cnew>${esc(t('bk.cq.new'))}</button>` : ''}</div></div>`;
    const tt = d.totals[C.dir];
    const other = d.totals[C.dir === 'in' ? 'out' : 'in'];
    const tiles = C.dir === 'in'
      ? `<div class="na-nums">${k.tile(money(tt.held.amount), t('bk.cq.t.held', { n: num(tt.held.n) }), '', 'warn')}${k.tile(money(tt.deposited.amount), t('bk.cq.t.deposited', { n: num(tt.deposited.n) }))}${k.tile(money(tt.bounced.amount), t('bk.cq.t.bounced', { n: num(tt.bounced.n) }), '', tt.bounced.n ? 'bad' : '')}${k.tile(money(other.issued.amount), t('bk.cq.t.outOpen', { n: num(other.issued.n) }), esc(t('bk.cq.t.inOtherTab')))}</div>`
      : `<div class="na-nums">${k.tile(money(tt.issued.amount), t('bk.cq.t.issued', { n: num(tt.issued.n) }), '', 'warn')}${k.tile(money(tt.cashed.amount), t('bk.cq.t.cashed', { n: num(tt.cashed.n) }))}${k.tile(money(tt.bounced.amount + tt.cancelled.amount), t('bk.cq.t.outBounced', { n: num(tt.bounced.n + tt.cancelled.n) }), '', tt.bounced.n ? 'bad' : '')}${k.tile(money(other.held.amount + other.deposited.amount), t('bk.cq.t.inOpen', { n: num(other.held.n + other.deposited.n) }), esc(t('bk.cq.t.inOtherTab')))}</div>`;
    const bank = (d.bank || [])[0];
    const strips = (d.due || []).map((c) => (c.dir === 'in'
      ? `<p class="bk-strip warn">⏰ ${esc(t(c.status === 'held' ? 'bk.cq.remindHeld' : 'bk.cq.remindDep', { name: c.name, v: money(c.amount), d: k.longDay(c.dueDate), when: c.days < 0 ? t('bk.cq.late', { n: num(-c.days) }) : c.days === 0 ? t('bk.cq.today') : t(c.days === 1 ? 'bk.cq.tomorrow' : c.days === 2 ? 'bk.cq.in2' : 'bk.cq.inDays', { n: num(c.days) }) }))}</p>`
      : `<p class="bk-strip ${bank && bank.balance >= c.amount ? 'ok' : 'bad'}">⏰ ${esc(t('bk.cq.remindOut', { name: c.name, v: money(c.amount), d: k.longDay(c.dueDate) }))}${bank ? ` ${esc(t(bank.balance >= c.amount ? 'bk.cq.bankOk' : 'bk.cq.bankShort', { v: money(bank.balance) }))}` : ''}</p>`)).join('');
    // (#193: on a phone each cheque is a card: number and bank, the amount, who, then the due day, the state and the
    // photos with their labels, the buttons full width.)
    const L = (key) => ` data-l="${esc(t(key))}"`;
    const rows = d.list.map((c) => `<tr class="${C.open === c.id ? 'on' : ''}${c.status === 'bounced' ? ' rej' : ''}" data-bk-copen="${esc(c.id)}" tabindex="0">
      <td class="c-in"><b class="bk-no">${esc(k.boxNum(c.no))}</b><small>${esc(c.bank)}</small></td>
      <td class="c-full"><b><bdi dir="auto">${esc(c.name)}</bdi></b>${c.note ? `<small><bdi dir="auto">${esc(c.note)}</bdi></small>` : ''}</td>
      <td class="n c-amt">${money(c.amount)}</td>
      <td class="c-sm"${L('bk.cq.due')}>${esc(k.longDay(c.dueDate))}<br>${when(k, c)}${c.status === 'bounced' && c.dir === 'in' ? `<small class="bad">${esc(t('bk.cq.backOnThem', { v: money(c.amount) }))}</small>` : ''}</td>
      <td class="c-sm"${L('bk.cq.state')}>${statusChip(k, c)}</td>
      <td class="c-sm${c.photos.length ? '' : ' none'}"${L('bk.cq.photos')}><span class="ac-th">${c.photos.map((n) => k.photoTag(`c-${c.id}`, n)).join('')}</span></td>
      <td class="n c-acts${acts(k, c) ? '' : ' none'}">${acts(k, c)}</td></tr>`).join('');
    const table = `<div class="na-card"><div class="bk-scroll"><table class="fin-table bk-cq bk-cards"><thead><tr><th>${esc(t('bk.cq.no'))}</th><th>${esc(t(C.dir === 'in' ? 'bk.cq.from' : 'bk.cq.to'))}</th><th class="n">${esc(t('bk.cq.amount'))}</th><th>${esc(t('bk.cq.due'))}</th><th>${esc(t('bk.cq.state'))}</th><th>${esc(t('bk.cq.photos'))}</th><th></th></tr></thead>
      <tbody>${rows || `<tr><td colspan="7" class="muted">${esc(t('bk.cq.none'))}</td></tr>`}</tbody></table></div></div>`;
    return `${who}${tools}${tiles}${strips}${table}${d.one ? oneHtml(k, d.one) : ''}`;
  }
  function acts(k, c) {
    const { t, esc } = k;
    if (!k.can('books.edit')) return '';
    if (c.dir === 'in' && c.status === 'held') return `<button class="btn btn-sm${c.days <= 3 ? ' btn-dark' : ''}" type="button" data-bk-cmove="${esc(c.id)}|deposited">${esc(t('bk.cq.do.deposited'))}</button>`;
    if (c.dir === 'in' && c.status === 'deposited') return `<div class="ac-row-acts"><button class="btn btn-sm ok-btn" type="button" data-bk-cmove="${esc(c.id)}|cleared">${esc(t('bk.cq.do.cleared'))}</button><button class="btn btn-sm no-btn" type="button" data-bk-cmove="${esc(c.id)}|bounced">${esc(t('bk.cq.do.bounced'))}</button></div>`;
    if (c.dir === 'out' && c.status === 'issued') return `<div class="ac-row-acts"><button class="btn btn-sm ok-btn" type="button" data-bk-cmove="${esc(c.id)}|cashed">${esc(t('bk.cq.do.cashed'))}</button><button class="btn btn-sm no-btn" type="button" data-bk-cmove="${esc(c.id)}|cancelled">${esc(t('bk.cq.do.cancelled'))}</button></div>`;
    if (c.status === 'bounced' && c.dir === 'in') return `<button class="btn btn-sm" type="button" data-bk-ccall="${esc(c.id)}">${esc(t('bk.cq.call'))}</button>`;
    return '';
  }
  function oneHtml(k, c) {
    const { t, esc, money } = k;
    const path = c.dir === 'in' ? ['held', 'deposited', 'cleared'] : ['issued', 'cashed'];
    const done = (c.history || []).map((h) => h.status);
    const chips = path.map((s) => `<span class="na-tag ${c.status === s ? 'cur' : done.includes(s) ? '' : 'off'}">${esc(t(`bk.cq.st.${c.dir}.${s}`))}${c.status === s && s === path[0] ? ` · ${esc(k.shortDay(c.date))}` : ''}</span>`).join(`<span class="arrow">${k.ar() ? '←' : '→'}</span>`)
      + ` <span class="muted">${esc(t('bk.cq.or'))}</span> <span class="na-tag ${c.status === 'bounced' ? 'red cur' : 'off'}">${esc(t(`bk.cq.st.${c.dir}.bounced`))}</span>`;
    const sides = [1, 2].map((n) => (c.photos.includes(n) ? k.photoTag(`c-${c.id}`, n, 'big chq') : k.can('books.edit') ? `<label class="ph-add bk-addph chq"><input type="file" accept="image/*" capture="environment" data-bk-cfile hidden><span>${esc(t(n === 1 ? 'bk.cq.front' : 'bk.cq.back'))}</span><small>${esc(t('bk.rc.photoAdd'))}</small></label>` : '')).join('') + c.photos.filter((n) => n > 2).map((n) => k.photoTag(`c-${c.id}`, n, 'big')).join('');
    const first = (c.history || [])[0] || {};
    const row = (a, b) => `<tr><td>${esc(a)}</td><td>${b}</td></tr>`;
    const details = `<table class="entry bk-cq-details"><tbody>
      ${row(t('bk.cq.amount'), money(c.amount))}
      ${c.note ? row(t('bk.cq.for'), `<bdi dir="auto">${esc(c.note)}</bdi>`) : ''}
      ${row(t(c.dir === 'in' ? 'bk.cq.received' : 'bk.cq.issuedOn'), esc(`${k.longDay(c.date)}${first.byName ? ` · ${k.whoName(first.byName)}` : ''}`))}
      ${row(t('bk.cq.due'), esc(k.longDay(c.dueDate)))}
      ${row(t('bk.cq.reminder'), esc(c.remindedAt ? t('bk.cq.remindedOn', { d: k.shortDay(c.remindedAt) }) : c.open ? t('bk.cq.remindLater') : '—'))}
      ${row(t('bk.cq.receipt'), c.receiptNo ? `<button type="button" class="link-btn ac-link" data-bk-creceipt="${esc(c.receiptNo)}">${esc(k.shownNo(c.receiptNo))}</button> <small class="muted">${esc(t('bk.cq.receiptAuto'))}</small>` : '—')}
    </tbody></table><p class="muted small">${esc(t(c.dir === 'in' ? 'bk.cq.bounceNote' : 'bk.cq.bounceNoteOut'))}</p>`;
    const actions = `<div class="ac-acts">${k.can('books.edit') && c.next.length ? c.next.filter((s) => s !== 'held').map((s) => `<button class="btn ${s === c.next[0] ? 'btn-dark' : ''}" type="button" data-bk-cmove="${esc(c.id)}|${s}">${esc(t(`bk.cq.do.${s}`))}</button>`).join('') : ''}<button class="btn" type="button" data-bk-cprint>${esc(t('bk.rc.print'))}</button></div>`;
    return `<div class="ac-grid2 bk-cone" id="bk-cone"><div class="na-card"><div class="ac-head"><h2 class="na-h2">${esc(t('bk.cq.title', { no: k.boxNum(c.no), name: c.name }))}</h2>${actions}</div>
      <div class="ac-flow">${chips}</div><div class="bk-photos bk-cq-sides">${sides}</div></div>
      <div class="na-card"><div class="ac-head"><h2 class="na-h2">${esc(t('bk.cq.details'))}</h2><button class="btn btn-sm" type="button" data-bk-cclose>${esc(t('bk.close'))}</button></div>${details}</div></div>`;
  }
  async function move(k, id, status) {
    const d = k.S.part;
    const c = d.list.find((x) => x.id === id) || d.one;
    const { t } = k;
    const banks = d.places.filter((p) => p.kind === 'bank');
    const needsBank = ['deposited', 'cleared', 'cashed'].includes(status);
    const v = await k.H.ask({
      title: t(`bk.cq.ask.${status}`, { no: k.boxNum(c.no) }),
      note: t(`bk.cq.askNote.${status}`),
      fields: [
        { key: 'date', label: t('bk.cq.on'), value: k.todayOf(), dir: 'ltr' },
        ...(needsBank ? [{ key: 'placeId', label: t('bk.cq.bank'), type: 'select', options: (banks.length ? banks : d.places).map((p) => ({ value: p.id, label: k.tr(p.name) })), value: c.placeId || (banks[0] || d.places[0] || {}).id }] : []),
      ],
      ok: t(`bk.cq.do.${status}`),
      danger: status === 'bounced' || status === 'cancelled',
      check: (x) => (!k.isDay(x.date) ? t('bk.op.needDay') : ''),
    });
    if (!v) return;
    // (#187: a cheque we paid, cashed from a bank that holds less: asked first.)
    if (status === 'cashed' && !(await k.placeOk(d.places, v.placeId, c.amount))) return;
    await k.send(`/api/admin/books/cheques/${encodeURIComponent(id)}/status`, 'POST', { status, date: v.date, ...(v.placeId ? { placeId: v.placeId } : {}) }, t(`bk.cq.done.${status}`));
  }
  async function create(k) {
    const d = k.S.part;
    const { t } = k;
    const parties = d.parties.map((p) => ({ value: `p:${p.id}`, label: `${p.name} (${t(p.kind === 'house' ? 'bk.op.house' : 'bk.op.supplier')})` }));
    const accounts = d.accounts.map((a) => ({ value: `a:${a.code}`, label: `${k.boxNum(a.code)} · ${k.tr(a.name)}` }));
    const v = await k.H.ask({
      title: t('bk.cq.newTitle'),
      note: t(C.dir === 'in' ? 'bk.cq.newNoteIn' : 'bk.cq.newNoteOut', { v: k.num(d.payLimit) }),
      fields: [
        { key: 'dir', label: t('bk.cq.kind'), type: 'select', options: [{ value: 'in', label: t('bk.cq.tab.in') }, { value: 'out', label: t('bk.cq.tab.out') }], value: C.dir },
        { key: 'no', label: t('bk.cq.no'), dir: 'ltr', inputmode: 'numeric' },
        { key: 'bank', label: t('bk.cq.bankName') },
        { key: 'name', label: t('bk.cq.name') },
        { key: 'against', label: t('bk.cq.against'), type: 'select', options: [...parties, ...accounts], value: C.dir === 'in' ? 'a:1350' : (parties[0] || accounts[0] || {}).value },
        { key: 'amount', label: t('bk.cq.amount'), inputmode: 'decimal', dir: 'ltr' },
        { key: 'date', label: t('bk.cq.dateIn'), value: k.todayOf(), dir: 'ltr' },
        { key: 'dueDate', label: t('bk.cq.due'), value: k.todayOf(), dir: 'ltr' },
        { key: 'note', label: t('bk.cq.for') },
      ],
      ok: t('bk.cq.save'),
      check: (x) => (!x.no ? t('bk.cq.needNo') : !x.bank ? t('bk.cq.needBank') : k.amountErr(x.amount) ? k.amountErr(x.amount) : !k.isDay(x.date) || !k.isDay(x.dueDate) ? t('bk.op.needDay') : ''),
    });
    if (!v) return;
    const [kind, ref] = String(v.against).split(':');
    const body = { dir: v.dir, no: v.no, bank: v.bank, name: v.name, amount: k.amountOf(v.amount), date: v.date, dueDate: v.dueDate, note: v.note, ...(kind === 'p' ? { partyId: ref } : { account: ref }) };
    const r = await k.send('/api/admin/books/cheques', 'POST', body, t('bk.cq.saved'));
    if (r && r.id) { C.dir = r.dir; C.open = r.id; await k.refresh(); }
  }
  async function click(e, k) {
    const dd = e.target.closest('[data-bk-cdir]');
    if (dd) { C.dir = dd.dataset.bkCdir; C.open = null; await k.refresh(); return true; }
    if (e.target.closest('[data-bk-cnew]')) { await create(k); return true; }
    const mv = e.target.closest('[data-bk-cmove]');
    if (mv) { const [id, st] = mv.dataset.bkCmove.split('|'); await move(k, id, st); return true; }
    if (e.target.closest('[data-bk-cclose]')) { C.open = null; await k.refresh(); return true; }
    if (e.target.closest('[data-bk-cprint]')) { document.body.classList.add('bk-print-cheque'); window.print(); setTimeout(() => document.body.classList.remove('bk-print-cheque'), 500); return true; }
    const rc = e.target.closest('[data-bk-creceipt]');
    if (rc) { k.S.receiptNo = rc.dataset.bkCreceipt; await k.open('receipts'); return true; }
    const call = e.target.closest('[data-bk-ccall]');
    if (call) {
      const c = k.S.part.list.find((x) => x.id === call.dataset.bkCcall);
      const msg = k.t('bk.cq.callText', { no: c.no, v: k.money(c.amount), name: c.name });
      window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
      return true;
    }
    const o = e.target.closest('[data-bk-copen]');
    if (o && !e.target.closest('button') && !e.target.closest('label')) { C.open = o.dataset.bkCopen; await k.refresh(); const v = document.getElementById('bk-cone'); if (v) v.scrollIntoView({ block: 'start' }); return true; }
    return false;
  }
  async function change(e, k) {
    if (e.target.matches('[data-bk-cfile]')) {
      const f = e.target.files[0];
      if (f) await k.uploadPhoto(`c-${C.open}`, f).catch((err) => k.H.toast(err.message, 'error'));
      k.S.drawn = '';
      await k.refresh();
    }
  }
  AdminBooks.register('cheques', { load, html, click, change, reset() { C.dir = 'in'; C.open = null; } });
  return {};
})();
