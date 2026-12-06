/*
 * Admin → «الحسابات» → «الدفاتر» → «الشركاء والأصول» (Management only; Management's decisions 10 and 11, #142; plan §8;
 * picture acc-6). Guide: docs/accounting/how-it-works.md, "public/js/admin-books-partners.js".
 *
 *  - Ezzat and Sherif side by side: the capital on the start day, capital added and drawings since (each with its
 *    receipt), their 50 % of each month's profit not closed yet (and of the years closed), and their balance today. The
 *    two balances add up to «حق الشركاء» on the balance sheet. «+ سحب» and «+ رأس مال» record today's cash move with
 *    the partner (the cash book's own route, so it gets its receipt and shows in «الخزنة والبنوك»).
 *  - «الماكينات والأجهزة»: each machine (bought, cost, life, spread each month, spread so far, value today) and the
 *    totals; «+ أصل جديد» (paid from a place, or on credit from a supplier); a machine opens to «اتباع أو اترمى» or,
 *    before anything was spread, «إلغاء».
 *
 * Registered with js/admin-books.js (AdminBooks.register('partners', …)). The server: src/acct-routes.js and
 * src/acct-assets.js.
 */
window.AdminBooksPartners = (() => {
  'use strict';
  if (typeof document === 'undefined' || !window.AdminBooks) return {};
  const life = (k, n) => (n % 12 === 0 ? k.t(n === 12 ? 'bk.pa.year1' : 'bk.pa.years', { n: k.num(n / 12) }) : k.t('bk.pa.months', { n: k.num(n) }));
  const neg = (k, v) => (v ? `(${k.num(v)})` : '—');

  async function load(k) {
    return k.H.api('/api/admin/books/partners');
  }
  function partnerCard(k, p, start) {
    const { t, esc, num, tr } = k;
    const first = tr(p.name).slice(0, 1);
    const rows = [`<tr><td>${esc(t('bk.pa.startCapital', { d: k.longDay(start) }))}</td><td>${num(p.startCapital)}</td></tr>`];
    for (const m of p.moves) {
      rows.push(m.kind === 'drawings'
        ? `<tr><td>${esc(t('bk.pa.drew'))} <small class="muted">(${esc(k.longDay(m.date))}${m.receiptNo ? ` · ${esc(k.shownNo(m.receiptNo))}` : ''})</small></td><td class="neg">${neg(k, m.amount)}</td></tr>`
        : `<tr class="g"><td>${esc(t('bk.pa.added'))} <small class="muted">(${esc(k.longDay(m.date))}${m.receiptNo ? ` · ${esc(k.shownNo(m.receiptNo))}` : ''})</small></td><td>+ ${num(m.amount)}</td></tr>`);
    }
    if (p.fromYears) rows.push(`<tr class="${p.fromYears >= 0 ? 'g' : ''}"><td>${esc(t('bk.pa.fromYears'))}</td><td class="${p.fromYears < 0 ? 'neg' : ''}">${p.fromYears < 0 ? neg(k, -p.fromYears) : `+ ${num(p.fromYears)}`}</td></tr>`);
    for (const m of p.months) {
      if (!m.profit) continue;
      const label = t(m.partial ? 'bk.pa.shareSoFar' : 'bk.pa.share', { month: k.monthName(m.month).split(' ')[0], pct: num(Math.round(p.share * 100)), v: num(m.profit) });
      rows.push(`<tr class="${m.share >= 0 ? 'g' : ''}"><td>${esc(label)}</td><td class="${m.share < 0 ? 'neg' : ''}">${m.share < 0 ? neg(k, -m.share) : `+ ${num(m.share)}`}</td></tr>`);
    }
    rows.push(`<tr class="big"><td>${esc(t('bk.pa.balance'))}</td><td>${k.money(p.balance)}</td></tr>`);
    return `<div class="na-card ac-partner"><div class="top"><span class="av" aria-hidden="true">${esc(first)}</span><div><b>${esc(tr(p.name))}</b><small class="muted">${esc(t('bk.pa.partner', { pct: num(Math.round(p.share * 100)) }))}</small></div>
      <span class="ac-acts"><button class="btn btn-sm" type="button" data-bk-pa-move="drawings|${esc(p.id)}">${esc(t('bk.pa.draw'))}</button><button class="btn btn-sm" type="button" data-bk-pa-move="capital|${esc(p.id)}">${esc(t('bk.pa.capital'))}</button></span></div>
      <table class="ac-st">${rows.join('')}</table></div>`;
  }
  function html(k) {
    const d = k.S.part;
    if (!d) return '';
    const { t, esc, num } = k;
    if (!d.startDate) return k.notStarted ? k.notStarted() : '';
    const sum = d.partners.reduce((n, p) => n + p.balance, 0);
    const cards = `<p class="na-note warn bk-mgmt-note">${esc(t('bk.pa.mgmtOnly'))}</p><div class="ac-grid2">${d.partners.map((p) => partnerCard(k, p, d.startDate)).join('')}</div>
      <p class="muted small bk-pa-sum">${esc(t('bk.pa.sum', { v: k.money(Math.round(sum * 100) / 100) }))}</p>`;
    const head = ['name', 'bought', 'cost', 'life', 'monthly', 'spent', 'value'].map((c) => `<th class="${['cost', 'monthly', 'spent', 'value'].includes(c) ? 'n' : ''}">${esc(t(`bk.pa.col.${c}`))}</th>`).join('');
    // (#193: on a phone each machine is a card: its name and value today first, the rest with their labels.)
    const L = (c) => ` data-l="${esc(t(`bk.pa.col.${c}`))}"`;
    const rows = d.assets.map((a) => {
      const bought = a.opening ? t('bk.pa.inOpening') : k.monthName(a.date.slice(0, 7));
      const state = a.disposed ? `<span class="na-tag ${a.disposed.price ? 'green' : ''}">${esc(t(a.disposed.price ? 'bk.pa.sold' : 'bk.pa.thrown', { d: k.shortDay(a.disposed.date) }))}</span>` : a.done ? `<span class="na-tag">${esc(t('bk.pa.done'))}</span>` : '';
      return `<tr class="${a.disposed ? 'void' : ''}"><td class="c-head"><button type="button" class="link-btn ac-link bk-pa-open" data-bk-asset="${esc(a.id)}"><b>${esc(a.name)}</b></button>${state}</td><td class="c-sm"${L('bought')}>${esc(bought)}</td><td class="n c-sm"${L('cost')}>${num(a.cost)}</td><td class="c-sm"${L('life')}>${esc(life(k, a.lifeMonths))}</td><td class="n c-sm"${L('monthly')}>${a.done || a.disposed ? '—' : num(a.monthly)}</td><td class="n c-sm"${L('spent')}>${neg(k, a.spent)}</td><td class="n c-amt"${L('value')}><b>${num(a.value)}</b></td></tr>`;
    }).join('');
    const tt = d.assetTotals;
    const foot = `<tr><td class="c-head"><b>${esc(t('bk.pa.total'))}</b></td><td></td><td class="n c-sm"${L('cost')}>${num(tt.cost)}</td><td></td><td class="n c-sm"${L('monthly')}>${k.money(tt.monthly)}</td><td class="n c-sm"${L('spent')}>${neg(k, tt.spent)}</td><td class="n c-amt"${L('value')}>${k.money(tt.value)}</td></tr>`;
    const machines = `<div class="na-card"><div class="ac-head"><h2 class="na-h2">${esc(t('bk.pa.machines'))}<small>${esc(t('bk.pa.machinesSub'))}</small></h2><button class="btn btn-sm btn-dark" type="button" data-bk-asset-new>${esc(t('bk.pa.newAsset'))}</button></div>
      ${d.assets.length ? `<div class="bk-scroll"><table class="fin-table bk-pa-tab bk-cards"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody><tfoot>${foot}</tfoot></table></div>` : `<p class="muted">${esc(t('bk.pa.noAssets'))}</p>`}
      <p class="na-note bk-pa-ex">${esc(t('bk.pa.example'))}</p></div>`;
    return `${cards}${machines}`;
  }
  const placeOpts = (k, d) => d.places.map((p) => ({ value: p.id, label: k.tr(p.name) }));
  async function click(e, k) {
    const d = k.S.part;
    const { t } = k;
    const mv = e.target.closest('[data-bk-pa-move]');
    if (mv) {
      const [kind, partnerId] = mv.dataset.bkPaMove.split('|');
      const p = d.partners.find((x) => x.id === partnerId);
      const v = await k.H.ask({
        title: t(kind === 'drawings' ? 'bk.pa.drawTitle' : 'bk.pa.capitalTitle', { name: k.tr(p.name) }),
        note: t(kind === 'drawings' ? 'bk.pa.drawNote' : 'bk.pa.capitalNote'),
        fields: [{ key: 'amount', label: t('bk.pr.amount'), inputmode: 'decimal', dir: 'ltr' }, { key: 'placeId', label: t(kind === 'drawings' ? 'bk.box.from' : 'bk.pa.into'), type: 'select', options: placeOpts(k, d) }, { key: 'date', label: t('bk.cq.on'), value: k.todayOf(), dir: 'ltr' }, { key: 'note', label: t('bk.pa.noteField') }],
        ok: t('bk.save'),
        check: (x) => k.amountErr(x.amount),
      });
      // (#187: a drawing that would take the place below zero is asked about first: «الخزنة فيها ١٥ ج.م. بس، متأكد؟».)
      if (v && kind === 'drawings' && !(await k.placeOk(d.places, v.placeId, k.amountOf(v.amount)))) return true;
      if (v) await k.send('/api/admin/cash/moves', 'POST', { kind: kind === 'drawings' ? 'withdraw' : 'deposit', reason: kind, partnerId, placeId: v.placeId, amount: k.amountOf(v.amount), date: v.date, ...(v.note && v.note.trim() ? { note: v.note.trim() } : {}) }, t('bk.pa.moveSaved'));
      return true;
    }
    if (e.target.closest('[data-bk-asset-new]')) {
      const from = [...placeOpts(k, d).map((o) => ({ value: `p:${o.value}`, label: t('bk.pa.paidFrom', { place: o.label }) })), ...d.suppliers.map((s) => ({ value: `s:${s.id}`, label: t('bk.pa.onCredit', { name: s.name }) }))];
      const v = await k.H.ask({
        title: t('bk.pa.newAssetTitle'),
        note: t('bk.pa.newAssetNote'),
        fields: [
          { key: 'name', label: t('bk.pa.col.name') }, { key: 'cost', label: t('bk.pa.col.cost'), inputmode: 'decimal', dir: 'ltr' },
          { key: 'years', label: t('bk.pa.lifeYears'), inputmode: 'numeric', dir: 'ltr' }, { key: 'scrap', label: t('bk.pa.scrap'), inputmode: 'decimal', dir: 'ltr' },
          { key: 'date', label: t('bk.pa.boughtOn'), value: k.todayOf(), dir: 'ltr' }, { key: 'from', label: t('bk.pa.from'), type: 'select', options: from },
        ],
        ok: t('bk.save'),
        check: (x) => (!x.name ? t('bk.e.name') : k.amountErr(x.cost) ? k.amountErr(x.cost) : !(k.amountOf(x.years) > 0) ? t('bk.pa.e.life') : ''),
      });
      if (!v) return true;
      const yrs = k.amountOf(v.years);
      const [w, id] = String(v.from).split(':');
      if (w === 'p' && !(await k.placeOk(d.places, id, k.amountOf(v.cost)))) return true;
      await k.send('/api/admin/books/assets', 'POST', { name: v.name, cost: k.amountOf(v.cost), lifeMonths: Math.round(yrs * 12), scrap: v.scrap ? k.amountOf(v.scrap) : 0, date: v.date, ...(w === 'p' ? { placeId: id } : { partyId: id }) }, t('bk.pa.assetSaved'));
      return true;
    }
    const op = e.target.closest('[data-bk-asset]');
    if (op) {
      const a = d.assets.find((x) => x.id === op.dataset.bkAsset);
      if (!a || a.disposed) return true;
      const canTakeBack = !a.opening && a.months === 0;
      const what = [{ value: 'sold', label: t('bk.pa.wSold') }, { value: 'thrown', label: t('bk.pa.wThrown') }, ...(canTakeBack ? [{ value: 'back', label: t('bk.pa.wBack') }] : [])];
      const v = await k.H.ask({
        title: t('bk.pa.goneTitle', { name: a.name }),
        note: t('bk.pa.goneNote', { v: k.money(a.value) }),
        fields: [{ key: 'what', label: t('bk.pa.what'), type: 'select', options: what }, { key: 'date', label: t('bk.cq.on'), value: k.todayOf(), dir: 'ltr' }, { key: 'price', label: t('bk.pa.price'), inputmode: 'decimal', dir: 'ltr' }, { key: 'placeId', label: t('bk.pa.into'), type: 'select', options: placeOpts(k, d) }],
        ok: t('bk.save'),
        check: (x) => (x.what === 'sold' ? k.amountErr(x.price) : ''),
      });
      if (!v) return true;
      if (v.what === 'back') await k.send(`/api/admin/books/assets/${encodeURIComponent(a.id)}`, 'DELETE', undefined, t('bk.pa.takenBack'));
      else await k.send(`/api/admin/books/assets/${encodeURIComponent(a.id)}/dispose`, 'POST', { date: v.date, price: v.what === 'sold' ? k.amountOf(v.price) : 0, placeId: v.placeId }, t('bk.pa.goneSaved'));
      return true;
    }
    return false;
  }
  AdminBooks.register('partners', { load, html, click });
  return { life };
})();
