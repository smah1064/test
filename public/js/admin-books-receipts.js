/*
 * Admin → «الحسابات» → «الدفاتر» → «الإيصالات» (Management's decisions 4 and 7, #142; plan §8; picture acc-3). Guide:
 * docs/accounting/how-it-works.md, "public/js/admin-books-receipts.js".
 *
 *  - The list: every receipt the system numbered by itself («تلقائي») or written by hand («بإيدك»): number, day, in /
 *    out, who and what for, the place (or the box), its photos, the amount, how it was made; chips (all, in, out, by
 *    hand, waiting for review) and the period; search; 50 at a time; «⬇ Excel»; «+ إيصال بإيدك».
 *  - One receipt: the voucher as it prints («إيصال استلام نقدية» / «إيصال صرف نقدية», the box it was taken from when it
 *    is a box's), print / PDF (the browser's print) and a WhatsApp message; its photos (up to 5: both sides of a cheque,
 *    the receipt, the invoice), added from the camera or the gallery; and its entry (the lines the books made).
 *  - Photos are for Management and Finance only (and a box holder's own): served behind the sign-in.
 *
 * Registered with js/admin-books.js (AdminBooks.register('receipts', …)). The server: src/acct-routes.js.
 */
window.AdminBooksReceipts = (() => {
  'use strict';
  if (typeof document === 'undefined' || !window.AdminBooks) return {};
  const R = { chip: 'all', q: '', page: 1, open: null, one: null };
  const CHIPS = ['all', 'in', 'out', 'manual', 'waiting'];

  async function load(k) {
    // (Opened from elsewhere, e.g. a cheque's receipt: that receipt, whatever the period.)
    if (k.S.receiptNo) { R.open = k.S.receiptNo; k.S.receiptNo = null; }
    const q = `chip=${R.chip}&page=${R.page}&q=${encodeURIComponent(R.q)}&${k.periodQuery(k.S.period, k.S.from, k.S.to)}`;
    const list = await k.H.api(`/api/admin/books/receipts?${q}`);
    R.one = R.open ? await k.H.api(`/api/admin/books/receipts/${encodeURIComponent(R.open)}`).catch(() => null) : null;
    return list;
  }
  /** The number as people read it: «س-٠٠٢١٤» in Arabic, "IN-00214" / "OUT-00132" in English. */
  const shownNo = (k, no) => (k.ar() ? k.boxNum(no) : String(no || '').replace(/^س-/, 'IN-').replace(/^ص-/, 'OUT-'));
  function html(k) {
    const d = k.S.part;
    if (!d) return '';
    const { t, esc, money, num } = k;
    if (!d.startDate) return k.notStarted();
    const tools = `<div class="na-toolbar bk-tools"><div class="na-chips">${CHIPS.map((c) => `<button type="button" class="na-chip${R.chip === c ? ' on' : ''}" data-bk-rchip="${c}">${esc(t(`bk.rc.chip.${c}`))}${d.counts[c] ? ` <span class="na-tag">${esc(num(d.counts[c]))}</span>` : ''}</button>`).join('')}</div>
      <div class="na-chips">${['month', 'lastMonth', 'year', 'custom'].map((p) => k.chip('data-bk-period', p, t(`bk.per.${p}`), k.S.period === p)).join('')}</div>
      <div class="ac-acts bk-acts"><button class="btn" type="button" data-bk-excel>${esc(t('bk.rc.excel'))}</button>${k.can('books.edit') ? `<button class="btn btn-dark" type="button" data-bk-rnew>${esc(t('bk.rc.new'))}</button>` : ''}</div></div>
      ${k.S.period === 'custom' ? `<div class="bk-custom"><label><span>${esc(t('bk.per.from'))}</span> <input type="date" id="bk-from" value="${esc(k.S.from)}"></label><label><span>${esc(t('bk.per.to'))}</span> <input type="date" id="bk-to" value="${esc(k.S.to)}"></label></div>` : ''}
      <label class="na-find bk-find"><input type="search" data-bk-rq value="${esc(R.q)}" placeholder="${esc(t('bk.rc.find'))}" aria-label="${esc(t('bk.rc.find'))}"></label>`;
    const placeOf = (r) => (r.placeId ? k.tr((d.placeNames || {})[r.placeId]) || '' : r.boxId ? t('bk.rc.box', { name: k.tr(r.who) }) : r.chequeAccount ? t(r.chequeAccount === '1200' ? 'bk.rc.chequesIn' : 'bk.rc.chequesOut') : '');
    // (#193: on a phone each row is a card: number, day and kind, the amount large, who and what for, then place,
    // photos and how it was made small, each with its label (data-l); css/admin-books.css.)
    const L = (key) => ` data-l="${esc(t(key))}"`;
    const rows = d.receipts.map((r) => `<tr class="${R.open === r.no ? 'on' : ''}${r.void ? ' void' : ''}" data-bk-ropen="${esc(r.no)}" tabindex="0">
      <td class="bk-no c-in">${esc(shownNo(k, r.no))}</td><td class="c-in">${esc(k.shortDay(r.date))}</td>
      <td class="c-in"><span class="na-tag ${r.dir === 'in' ? 'green' : 'red'}">${esc(t(r.dir === 'in' ? 'bk.rc.in' : 'bk.rc.out'))}</span></td>
      <td class="c-full"><b><bdi dir="auto">${esc(k.tr(r.who))}</bdi></b><small><bdi dir="auto">${esc(k.tr(r.what))}</bdi>${r.waiting ? ` <span class="na-tag amber">${esc(t('bk.rc.waiting'))}</span>` : ''}${r.void ? ` <span class="na-tag red">${esc(t('bk.rc.void'))}</span>` : ''}</small></td>
      <td class="c-sm${placeOf(r) ? '' : ' none'}"${L('bk.rc.place')}>${esc(placeOf(r))}</td><td class="n c-sm${r.photos ? '' : ' none'}"${L('bk.rc.photos')}>${r.photos ? esc(t('bk.rc.photosN', { n: num(r.photos) })) : '—'}</td>
      <td class="n c-amt ${r.dir === 'in' ? 'good' : 'bad'}">${r.dir === 'in' ? '+' : '−'} ${money(r.amount)}</td>
      <td class="n c-sm"${L('bk.rc.made')}>${r.manual ? `<span class="na-tag blue">${esc(t('bk.rc.manual'))}</span>` : `<span class="muted">${esc(t('bk.rc.auto'))}</span>`}</td></tr>`).join('');
    const table = `<div class="na-card"><div class="bk-scroll"><table class="fin-table bk-rlist bk-cards"><thead><tr><th>${esc(t('bk.rc.no'))}</th><th>${esc(t('bk.rc.day'))}</th><th>${esc(t('bk.rc.kind'))}</th><th>${esc(t('bk.rc.whoWhat'))}</th><th>${esc(t('bk.rc.place'))}</th><th class="n">${esc(t('bk.rc.photos'))}</th><th class="n">${esc(t('bk.rc.amount'))}</th><th class="n">${esc(t('bk.rc.made'))}</th></tr></thead>
      <tbody>${rows || `<tr><td colspan="8" class="muted">${esc(t('bk.rc.none'))}</td></tr>`}</tbody></table></div>
      ${d.pages > 1 ? `<div class="ac-acts bk-pages"><button class="btn" type="button" data-bk-rpage="${d.page - 1}"${d.page <= 1 ? ' disabled' : ''}>${esc(t('bk.rc.prev'))}</button><span class="muted">${esc(t('bk.rc.pageOf', { p: num(d.page), n: num(d.pages) }))}</span><button class="btn" type="button" data-bk-rpage="${d.page + 1}"${d.page >= d.pages ? ' disabled' : ''}>${esc(t('bk.rc.next'))}</button></div>` : ''}</div>`;
    return `${tools}${table}${R.one ? oneHtml(k, R.one) : ''}`;
  }
  /** One receipt: the voucher, its photos, its entry. */
  function oneHtml(k, one) {
    const { t, esc, money, num } = k;
    const r = one.receipt;
    const inn = r.dir === 'in';
    const place = one.placeName ? k.tr(one.placeName) : '';
    const from = r.fromBox ? (r.placeId ? t('bk.rc.fromBoxMain', { box: k.tr(r.who), place }) : t('bk.rc.fromBox', { box: k.tr(r.who) })) : place;
    const voucher = `<div class="voucher" id="bk-voucher"><div class="vb"><span>ebda3.me</span><b>${esc(t('bk.rc.shop'))}</b></div>
      <div class="vh"><b class="t">${esc(t(inn ? 'bk.rc.vIn' : 'bk.rc.vOut'))}</b><span>${esc(t('bk.rc.vNo', { no: shownNo(k, r.no), d: k.longDay(r.date) }))}</span></div>
      <div>${esc(t(inn ? 'bk.rc.vFrom' : 'bk.rc.vTo'))} <b><bdi dir="auto">${esc(k.tr(r.who) || '—')}</bdi></b></div>
      <div>${esc(t('bk.rc.vAmount'))} <span class="amt">${money(r.amount)}</span></div>
      <div>${esc(t('bk.rc.vFor'))} <bdi dir="auto">${esc(k.tr(r.what))}</bdi>${r.category ? ` · ${esc(t('bk.rc.vCat', { c: k.tr(r.category) }))}` : ''}</div>
      ${from ? `<div>${esc(t(inn ? 'bk.rc.vInto' : 'bk.rc.vOutOf'))} <b>${esc(from)}</b></div>` : ''}
      ${r.void ? `<div class="bad"><b>${esc(t('bk.rc.void'))}</b></div>` : ''}
      <div class="sig"><span>${esc(t(inn ? 'bk.rc.sigPaid' : 'bk.rc.sigGot'))}</span><span>${esc(t(inn ? 'bk.rc.sigGotUs' : 'bk.rc.sigPaidUs'))}${r.by ? `<br>${esc(k.whoName(r.by))}` : ''}</span><span>${esc(t('bk.rc.sigMgmt'))}</span></div></div>
      <p class="muted small">${esc(t('bk.rc.vNote'))}</p>`;
    const photos = `<div class="ac-sec"><h3>${esc(t('bk.rc.photosTitle', { n: num(one.photos.length) }))} <small>${esc(t('bk.rc.photosWho'))}</small></h3>
      <div class="bk-photos">${one.photos.map((p) => `<span class="bk-pwrap">${k.photoTag(r.no, p.n, 'big')}${k.can('books.edit') ? `<button type="button" class="bk-x" data-bk-rdel="${p.n}" aria-label="${esc(t('bk.rc.photoDel'))}">×</button>` : ''}</span>`).join('')}
      ${one.photos.length < 5 && k.can('books.edit') ? `<label class="ph-add bk-addph"><input type="file" accept="image/*" capture="environment" data-bk-rfile hidden multiple><span>${esc(t('bk.rc.photoAdd'))}</span><small>${esc(t('bk.rc.photoKinds'))}</small></label>` : ''}</div></div>`;
    const entry = `<div class="ac-sec"><h3>${esc(t('bk.rc.entry'))} <small>${esc(t('bk.rc.entrySub'))}</small></h3><table class="entry"><thead><tr><th>${esc(t('bk.tb.account'))}</th><th class="n">${esc(t('bk.tb.debit'))}</th><th class="n">${esc(t('bk.tb.credit'))}</th></tr></thead><tbody>
      ${one.entry.map((l) => `<tr><td>${esc(k.tr(l.name))}${l.name && l.party ? '' : ''}</td><td class="n">${l.debit ? num(l.debit) : ''}</td><td class="n">${l.credit ? num(l.credit) : ''}</td></tr>`).join('') || `<tr><td colspan="3" class="muted">${esc(t('bk.rc.noEntry'))}</td></tr>`}</tbody></table></div>`;
    const acts = `<div class="ac-acts"><button class="btn" type="button" data-bk-rprint>${esc(t('bk.rc.print'))}</button><button class="btn" type="button" data-bk-rprint>PDF</button><button class="btn bk-wa" type="button" data-bk-rwa>${esc(t('bk.rc.wa'))}</button>${r.manual && !r.void && k.owner() ? `<button class="btn no-btn" type="button" data-bk-rvoid>${esc(t('bk.rc.cancel'))}</button>` : ''}</div>
      ${r.waiting && r.source && r.source.type === 'boxExpense' && k.can('boxes.review') ? `<div class="bk-rdecide"><p class="na-note">${esc(t('bk.rc.decideNote'))}</p><div class="ac-row-acts"><button class="btn ok-btn" type="button" data-bk-rapprove="${esc(r.source.id)}">${esc(t('bk.box.approve'))}</button><button class="btn no-btn" type="button" data-bk-rreject="${esc(r.source.id)}">${esc(t('bk.box.reject'))}</button></div></div>` : ''}`;
    return `<div class="ac-grid2 bk-rone"><div class="na-card"><div class="ac-head"><h2 class="na-h2">${esc(shownNo(k, r.no))} · <bdi dir="auto">${esc(k.tr(r.who))}</bdi>${r.waiting ? ` <span class="na-tag amber">${esc(t('bk.rc.waiting'))}</span>` : ''}</h2><button class="btn btn-sm" type="button" data-bk-rclose>${esc(t('bk.close'))}</button></div>${acts}${photos}${entry}</div><div>${voucher}</div></div>`;
  }
  async function click(e, k) {
    const { t } = k;
    const c = e.target.closest('[data-bk-rchip]');
    if (c) { R.chip = c.dataset.bkRchip; R.page = 1; await k.refresh(); return true; }
    const pg = e.target.closest('[data-bk-rpage]');
    if (pg) { R.page = Number(pg.dataset.bkRpage); await k.refresh(); return true; }
    if (e.target.closest('[data-bk-rclose]')) { R.open = null; R.one = null; k.render(); return true; }
    const o = e.target.closest('[data-bk-ropen]');
    if (o && !e.target.closest('button')) { R.open = o.dataset.bkRopen; await k.refresh(); const v = document.querySelector('#bk-root .bk-rone'); if (v) v.scrollIntoView({ block: 'start' }); return true; }
    if (e.target.closest('[data-bk-rprint]')) { document.body.classList.add('bk-print-voucher'); window.print(); setTimeout(() => document.body.classList.remove('bk-print-voucher'), 500); return true; }
    if (e.target.closest('[data-bk-rwa]')) {
      const r = R.one.receipt;
      const text = t('bk.rc.waText', { kind: t(r.dir === 'in' ? 'bk.rc.vIn' : 'bk.rc.vOut'), no: shownNo(k, r.no), d: k.longDay(r.date), who: k.tr(r.who), v: k.money(r.amount), what: k.tr(r.what) });
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
      return true;
    }
    // (#191: a spend waiting for review is decided here too, even when its box was closed meanwhile.)
    const ap = e.target.closest('[data-bk-rapprove]');
    if (ap) { await k.send(`/api/admin/books/box-expenses/${encodeURIComponent(ap.dataset.bkRapprove)}/approve`, 'POST', {}, t('bk.box.approved')); return true; }
    const rj = e.target.closest('[data-bk-rreject]');
    if (rj) {
      const v = await k.H.ask({ title: t('bk.box.rejectTitle'), note: t('bk.box.rejectNote'), fields: [{ key: 'why', label: t('bk.box.why') }], ok: t('bk.box.reject'), danger: true, check: (x) => (!x.why ? t('bk.box.whyNeeded') : '') });
      if (v) await k.send(`/api/admin/books/box-expenses/${encodeURIComponent(rj.dataset.bkRreject)}/reject`, 'POST', { why: v.why }, t('bk.box.rejected'));
      return true;
    }
    const del = e.target.closest('[data-bk-rdel]');
    if (del) { await k.send(`/api/admin/books/receipts/${encodeURIComponent(R.open)}/photos/${del.dataset.bkRdel}`, 'DELETE', undefined, t('bk.rc.photoDeleted')); return true; }
    if (e.target.closest('[data-bk-rvoid]')) {
      const ok = await k.H.ask({ title: t('bk.rc.cancelTitle'), note: t('bk.rc.cancelNote'), fields: [], ok: t('bk.rc.cancel'), danger: true });
      if (ok) await k.send(`/api/admin/books/receipts/${encodeURIComponent(R.open)}`, 'DELETE', undefined, t('bk.rc.cancelled'));
      return true;
    }
    if (e.target.closest('[data-bk-rnew]')) {
      const d = k.S.part;
      const acc = await k.H.api('/api/admin/books/accounts');
      const places = (await k.H.api('/api/admin/books/boxes')).places;
      const v = await k.H.ask({
        title: t('bk.rc.newTitle'),
        note: t('bk.rc.newNote', { v: k.num(d.payLimit) }),
        fields: [
          { key: 'dir', label: t('bk.rc.kind'), type: 'select', options: [{ value: 'in', label: t('bk.rc.vIn') }, { value: 'out', label: t('bk.rc.vOut') }] },
          { key: 'date', label: t('bk.rc.day'), value: k.todayOf(), dir: 'ltr' },
          { key: 'placeId', label: t('bk.rc.place'), type: 'select', options: places.map((p) => ({ value: p.id, label: k.tr(p.name) })) },
          { key: 'account', label: t('bk.rc.against'), type: 'select', options: acc.accounts.filter((a) => !a.place && !a.box && !a.archived && !a.group && !['2100', '2150'].includes(a.code)).map((a) => ({ value: a.code, label: `${k.boxNum(a.code)} · ${k.tr(a.name)}` })), value: '4500' },
          { key: 'amount', label: t('bk.rc.amount'), inputmode: 'decimal', dir: 'ltr' },
          { key: 'text', label: t('bk.rc.text') },
        ],
        ok: t('bk.rc.save'),
        check: (x) => (k.amountErr(x.amount) || (!k.isDay(x.date) ? t('bk.op.needDay') : !x.text ? t('bk.rc.needText') : '')),
      });
      if (!v) return true;
      if (v.dir === 'out' && !(await k.placeOk(places, v.placeId, k.amountOf(v.amount)))) return true;
      const r = await k.send('/api/admin/books/receipts', 'POST', { dir: v.dir, date: v.date, placeId: v.placeId, account: v.account, amount: k.amountOf(v.amount), text: v.text }, null);
      if (r && r.receiptNo) { k.H.toast(t('bk.rc.saved', { no: shownNo(k, r.receiptNo) })); R.open = r.receiptNo; await k.refresh(); }
      return true;
    }
    return false;
  }
  let typing = null;
  function input(e, k) {
    if (e.target.matches('[data-bk-rq]')) {
      R.q = e.target.value;
      clearTimeout(typing);
      typing = setTimeout(() => { R.page = 1; k.refresh(); }, 300);
    }
  }
  async function change(e, k) {
    const el = e.target;
    if (el.matches('[data-bk-rfile]')) {
      for (const f of [...el.files].slice(0, 5)) await k.uploadPhoto(R.open, f).catch((err) => k.H.toast(err.message, 'error'));
      k.H.toast(k.t('bk.rc.photoSaved'));
      k.S.drawn = '';
      await k.refresh();
      return;
    }
    if (el.id === 'bk-from' || el.id === 'bk-to') {
      k.S[el.id === 'bk-from' ? 'from' : 'to'] = el.value;
      if (k.isDay(k.S.from) && k.isDay(k.S.to) && k.S.from <= k.S.to) k.refresh();
    }
  }
  function after(root, k) {
    // (The search box keeps the cursor while the list is drawn again under it.)
    const q = root.querySelector('[data-bk-rq]');
    if (q && R.q && document.activeElement === document.body) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
    void k;
  }
  AdminBooks.register('receipts', { load, html, click, input, change, after, reset() { Object.assign(R, { chip: 'all', q: '', page: 1, open: null, one: null }); } });
  return { shownNo };
})();
