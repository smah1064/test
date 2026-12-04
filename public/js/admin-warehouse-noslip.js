/*
 * «المخزن», no printing in house: a job done with no slip «خلصت» من غير إيصال (picture 2,
 * docs/warehouse/pictures/ni-w2-noslip-*, proposal 7; approved by Management on 3 Dec 2026, #202 / #240; decisions W-96;
 * how it works: docs/warehouse/how-it-works.md, "Stock out"). The server: src/wh-noslip.js and its routes in
 * src/warehouse-routes.js (after «issue/confirm»).
 *
 * A job back good from a printer or workshop and marked «سليمة ✓» with no hand-over slip took its blanks from the
 * sending place's shelf (nothing stops). It is flagged «اتسلّم للمطبعة/الورشة من غير إيصال»:
 *
 *  - on the home's «مطلوب النهارده» (`todoRow`): «٣ قطع اتسلّموا للمطبعة/الورشة من غير إيصال» with «راجعهم», first;
 *  - in its own card beside it (`card`): each job, where it went and when, who marked it, the shelf it was taken from
 *    (the numbers for whoever sees quantities), and the two buttons for whoever hands over to printers & workshops
 *    («يسلّم للمطابع والورش ويستلم منها», wh.workshop) at that place (Management always): «أكّد: اعمل الإيصال بعد كده» (a
 *    hand-over slip after the fact, nothing moves) and «مش من رفنا» (a small choice: the printer or workshop used its
 *    own blanks, or, with several places, they went from another of ours);
 *  - on the stock item's moves (`cardRow`, `tableRow`, `merge`): a «من غير إيصال» tag; a slip made after the fact says
 *    «بعد التسليم» (`afterTag`).
 *
 * Its words: wh.ns.* in js/i18n-admin-warehouse-noslip.js; its styles: css/admin-warehouse-noslip.css (.ns-…). The
 * pure helpers need no page (test/wh-ui-noslip.test.js).
 */
window.AdminWarehouseNoSlip = (() => {
  'use strict';

  // ==================== Pure helpers (no page) ====================
  const round3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
  /** Which form a counted word takes in Arabic: 1, 2, 3–10, 11 or more (a part of a piece: the last). */
  const formOf = (n) => (n === 1 ? 'one' : n === 2 ? 'two' : Number.isInteger(n) && n >= 3 && n <= 10 ? 'few' : 'many');
  /** The places a job's blanks were taken from ('main' when none is said). */
  const placesOf = (row) => [...new Set(((row && row.lines) || []).map((l) => l.placeId || (row && row.placeId) || 'main'))];
  /** The places of all the jobs, in their order. */
  const allPlaces = (rows) => [...new Set((rows || []).flatMap(placesOf))];
  /** Their pieces: the orders' own count of each job. */
  const piecesOf = (rows) => round3((rows || []).reduce((n, r) => n + (Number(r.count) || 0), 0));
  /**
   * The home's to-do row in words: { title, sub, go } keys and the place said (`place`: the one shelf they were all
   * taken from, or null for several of ours).
   */
  function todoKeys(rows, pieces) {
    const n = pieces != null ? Number(pieces) : piecesOf(rows);
    const at = allPlaces(rows);
    const one = n === 1;
    return {
      title: `wh.ns.todo.${formOf(n)}`,
      sub: at.length > 1 ? 'wh.ns.todoSubOurs' : one ? 'wh.ns.todoSubOne' : 'wh.ns.todoSub',
      go: one ? 'wh.ns.reviewOne' : 'wh.ns.review',
      place: at.length === 1 ? at[0] : null,
    };
  }
  /** May this person press the two buttons on a job: wh.workshop and works where its blanks were taken (Management: always). */
  function canAct(row, { owner = false, has = () => false, mine = null } = {}) {
    if (owner) return true;
    if (!has('wh.workshop')) return false;
    return mine == null || placesOf(row).every((p) => mine.includes(p));
  }
  /** The places «راحت من مكان تاني» offers: our open places other than the job's, where this person works. */
  function otherPlaces(row, where) {
    const w = where || {};
    if (!w.several) return [];
    const here = placesOf(row);
    return (w.list || []).filter((p) => p && !p.archived && !here.includes(p.id) && (w.mine == null || w.mine.includes(p.id)));
  }
  /** «قبل → بعد» of a line: the shelf right after it was taken (the server's `shelf`) with its pieces added back, and it; null when not sent. */
  const beforeAfter = (l) => (l && typeof l.shelf === 'number' && typeof l.qty === 'number' ? { before: round3(l.shelf + l.qty), after: round3(l.shelf) } : null);
  /** A stock item's notes with its moves taken with no slip, newest first (its page's «حركاته»). */
  const merge = (notes, noSlip) => [...(notes || []), ...(noSlip || [])].map((n, i) => ({ n, i }))
    .sort((a, b) => String(b.n.at || '').localeCompare(String(a.n.at || '')) || a.i - b.i).map((x) => x.n);
  /** A hand-over slip made after the fact (stage 3, proposal 7): its pieces were used, not held at a printer or workshop. */
  const isAfter = (n) => Boolean(n && n.type === 'handover' && n.afterUse);
  /** What «مش من رفنا» sends: { itemId } (the printer or workshop used its own), { itemId, place }, or { error }. */
  function notOursBody(itemId, why, place) {
    if (why !== 'other') return { itemId };
    return place ? { itemId, place } : { error: 'wh.ns.pickFirst' };
  }
  const helpers = { formOf, placesOf, allPlaces, piecesOf, todoKeys, canAct, otherPlaces, beforeAfter, merge, isAfter, notOursBody };

  if (typeof document === 'undefined' || !window.AdminWarehouse || !window.AdminWarehouse.kit) return { helpers };

  // ==================== The page ====================
  // (Which job's «مش من رفنا» choice is open, what is picked: kept over the dashboard's own refresh.)
  const S = { open: null, why: 'house', place: '' };
  const ourRows = (kit) => ((kit.home() && kit.home().noSlip) || []);
  const mine = (kit) => { const w = kit.where(); return w && Array.isArray(w.mine) ? w.mine : null; };
  const may = (kit, row) => canAct(row, { owner: kit.owner(), has: kit.has, mine: mine(kit) });
  /** Our place's name; with several places, ⭐ after the production place's (as the place switcher). */
  const placeSaid = (kit, id) => kit.ourName(id) || kit.placeName(id) || id;
  const star = (kit, id) => { const w = kit.where(); return w && w.several && w.production === id ? ` <span class="pl-star" aria-hidden="true">⭐</span>` : ''; };
  /** The printer's or workshop's name: as it is now, else as the trip kept it. */
  const houseSaid = (kit, row) => {
    const h = (row && row.house) || null;
    const name = h ? kit.tr(h.partyName) || kit.partyName(h.partyId) || h.houseName : (row && (kit.tr(row.houseName) || kit.partyName(row.partyId)));
    return name || kit.t('wh.ns.aHouse');
  };
  /** A line's colour and size («أسود S»), else its stock item's name. */
  const lineSaid = (kit, l) => { const m = kit.itemOf(l.materialId); return kit.linePart(kit.lineOf(m, l.variantId)) || (m ? m.name : '') || ''; };

  // ---------- The home's to-do (first in «مطلوب النهارده») ----------
  function todoRow(kit) {
    const d = (kit.home() && kit.home().todo) || {};
    const rows = ourRows(kit);
    if (!d.noSlip || !rows.length) return '';
    const n = d.noSlipPieces != null ? Number(d.noSlipPieces) : piecesOf(rows);
    const k = todoKeys(rows, n);
    const go = `<div class="wacts"><button type="button" class="btn btn-sm btn-dark" data-wh-ns-review>${kit.esc(kit.t(k.go))}</button></div>`;
    return kit.row(kit.ico('⚠️', 'red'), kit.esc(kit.t(k.title, { n: kit.num(n) })), kit.esc(kit.t(k.sub, { place: k.place ? placeSaid(kit, k.place) : '' })), go, 'data-wh-ns-todo');
  }

  // ---------- The card: each job ----------
  function tookHtml(kit, row) {
    const id = placesOf(row)[0];
    const took = `${kit.esc(kit.t(Number(row.count) === 1 ? 'wh.ns.tookOne' : 'wh.ns.took', { place: placeSaid(kit, id) }))}${star(kit, id)}`;
    if (!kit.seesQty()) return took;
    const arrow = kit.ar() ? '←' : '→';
    const nums = (row.lines || []).map((l) => {
      const x = beforeAfter(l);
      return x ? `${kit.esc(lineSaid(kit, l))} ${kit.esc(kit.num(x.before))} ${arrow} <b>${kit.esc(kit.num(x.after))}</b>` : '';
    }).filter(Boolean);
    return nums.length ? `${took}: ${nums.join(kit.ar() ? '، ' : ', ')}` : took;
  }
  function choiceHtml(kit, row) {
    const others = otherPlaces(row, kit.where());
    const why = others.length ? S.why : 'house';
    const here = placeSaid(kit, placesOf(row)[0]);
    const name = `ns-why-${row.itemId}`;
    const opt = (v, title, sub) => `<label class="ns-opt"><input type="radio" name="${kit.esc(name)}" value="${v}" data-wh-ns-why${why === v ? ' checked' : ''}><span><b>${kit.esc(title)}</b><small>${kit.esc(sub)}</small></span></label>`;
    const pick = others.length && why === 'other'
      ? `<label class="ns-pick"><span>${kit.esc(kit.t('wh.ns.pick'))}</span><select class="ns-sel" data-wh-ns-place><option value="">—</option>${others.map((p) => `<option value="${kit.esc(p.id)}"${S.place === p.id ? ' selected' : ''}>${kit.esc(kit.tr(p.name))}</option>`).join('')}</select></label>` : '';
    return `<div class="ns-no" role="group" aria-label="${kit.esc(kit.t('wh.ns.why'))}">
        <p class="ns-q"><b>${kit.esc(kit.t('wh.ns.why'))}</b></p>
        ${opt('house', kit.t('wh.ns.whyHouse'), kit.t('wh.ns.whyHouseSub', { place: here }))}
        ${others.length ? opt('other', kit.t('wh.ns.whyOther'), kit.t('wh.ns.whyOtherSub', { place: here })) : ''}
        ${pick}
        <div class="wacts"><button type="button" class="btn btn-sm btn-dark" data-wh-ns-go="${kit.esc(row.itemId)}">${kit.esc(kit.t('wh.ns.go'))}</button><button type="button" class="btn btn-sm" data-wh-ns-cancel>${kit.esc(kit.t('wh.ns.cancel'))}</button></div>
      </div>`;
  }
  function jobHtml(kit, row) {
    const one = (row.lines || []).length === 1 ? lineSaid(kit, row.lines[0]) : '';
    const item = kit.itemOf(((row.lines || [])[0] || {}).materialId);
    const part = one && item && one !== item.name ? one : '';
    const what = `${[kit.tr(row.productName), part].filter(Boolean).join(' ')} × ${kit.num(row.count)}`;
    const h = row.house || {};
    const sent = h.sentAt ? kit.day(kit.todayOf(new Date(h.sentAt))) : '';
    const where = kit.t(sent ? 'wh.ns.at' : 'wh.ns.atNoDay', { house: houseSaid(kit, row), day: sent });
    const back = kit.dots([kit.t('wh.ns.backGood', { when: kit.when(row.at) }), row.by ? kit.t('wh.ns.marked', { who: kit.who(row.by) }) : '']);
    const acts = may(kit, row)
      ? (S.open === row.itemId ? choiceHtml(kit, row)
        : `<div class="wacts">${kit.btn(kit.t('wh.ns.confirm'), `data-wh-ns-confirm="${kit.esc(row.itemId)}"`, 'btn-dark')}${kit.btn(kit.t('wh.ns.no'), `data-wh-ns-no="${kit.esc(row.itemId)}"`)}</div>`)
      : `<p class="muted small ns-keeper">${kit.esc(kit.t('wh.ns.keeper'))}</p>`;
    return `<div class="ns-job" data-wh-ns-job="${kit.esc(row.itemId)}">
        <div class="ns-job-h"><b>${kit.code(row.orderNo)}${kit.esc(kit.ar() ? '، ' : ' · ')}${kit.esc(what)}</b>${kit.tag(kit.t('wh.ns.flag'), 'amber')}</div>
        <p class="muted small">${kit.esc(where)}<br>${kit.esc(back)}</p>
        <p class="ns-took">📦 ${tookHtml(kit, row)}</p>
        ${acts}
      </div>`;
  }
  function card(kit) {
    const rows = ourRows(kit);
    if (!rows.length) return '';
    const several = Boolean(kit.where() && kit.where().several);
    const rule = (icon, b, text, cls = '') => kit.rule(icon, `<b>${kit.esc(kit.t(b))}</b> ${kit.esc(kit.t(text))}`, `ns-r ${cls}`.trim());
    return `<div class="wcard ns-card" id="wh-ns-card" tabindex="-1"><h2>${kit.esc(kit.t('wh.ns.flag'))}<small>${kit.esc(kit.t('wh.ns.sub'))}</small></h2>
        ${rows.map((r) => jobHtml(kit, r)).join('')}
        ${rule('ⓘ', 'wh.ns.rule.stopB', 'wh.ns.rule.stop')}
        ${rule('✓', 'wh.ns.rule.confirmB', 'wh.ns.rule.confirm', 'ok')}
        ${rule('↩️', 'wh.ns.rule.notOursB', several ? 'wh.ns.rule.notOurs' : 'wh.ns.rule.notOursOne')}
      </div>`;
  }

  // ---------- A stock item's moves («حركاته») ----------
  const noTag = (kit) => `<span class="muted">—</span> ${kit.tag(kit.t('wh.ns.tag'), 'amber')}`;
  /** «بعد التسليم» on a slip made after the fact. */
  const afterTag = (kit) => kit.tag(kit.t('wh.ns.after'), 'amber');
  /** The pieces of the item the job took, in words with «×» for whoever sees quantities: «أسود S × ٢». */
  function whatOf(kit, n, lines) {
    const sum = round3((n.lines || []).reduce((x, l) => x + (Number(l.qty) || 0), 0));
    const has = (n.lines || []).some((l) => typeof l.qty === 'number');
    return `${lines || ''}${kit.seesQty() && has ? `${lines ? ' ' : ''}× ${kit.num(sum)}` : ''}`;
  }
  /** One place (the card of moves): `lines` is the page's own words for the item's lines in it (noteLines). */
  function cardRow(kit, n, { lines = '' } = {}) {
    const sum = round3((n.lines || []).reduce((x, l) => x + (Number(l.qty) || 0), 0));
    const has = kit.seesQty() && (n.lines || []).some((l) => typeof l.qty === 'number');
    const tg = has ? `<span class="tg red" dir="ltr">−${kit.esc(kit.num(sum))}</span>` : kit.tag(kit.t('wh.ns.tag'), 'amber');
    const sub = [lines, kit.t('wh.ns.atHouse', { house: houseSaid(kit, n) }), kit.who(n.by), kit.when(n.at) || kit.day(n.date)].filter(Boolean);
    return kit.row(tg, `${noTag(kit)}${kit.esc(kit.ar() ? '، ' : ' · ')}<bdi>${kit.esc(n.orderNo || '')}</bdi>`, kit.esc(sub.join(kit.ar() ? '، ' : ' · ')), '', 'data-wh-ns-move');
  }
  /** Several places (the table of moves): { cells, cls } with `place` the page's own place pill. */
  function tableRow(kit, n, { lines = '', place = '', qty = false } = {}) {
    const sum = round3((n.lines || []).reduce((x, l) => x + (Number(l.qty) || 0), 0));
    const has = (n.lines || []).some((l) => typeof l.qty === 'number');
    const what = `${kit.esc(whatOf(kit, n, lines))} ${kit.esc(kit.t('wh.ns.for'))} ${kit.code(n.orderNo)}<small>${kit.esc(kit.dots([kit.t('wh.ns.atHouse', { house: houseSaid(kit, n) }), kit.t('wh.ns.flag')]))}</small>`;
    return {
      cls: 'ns-flag',
      attrs: 'data-wh-ns-move',
      cells: [noTag(kit), `<span class="itp-cell">${what}</span>`, place, kit.esc(kit.who(n.by)), kit.esc(kit.when(n.at) || kit.day(n.date)), ...(qty ? [has ? `<bdi class="l">−${kit.esc(kit.num(sum))}</bdi>` : '—'] : [])],
    };
  }

  // ---------- Events ----------
  const K = () => window.AdminWarehouse.kit();
  const rowOf = (kit, id) => ourRows(kit).find((r) => r.itemId === id) || null;
  async function done(kit, msg) {
    S.open = null;
    S.why = 'house';
    S.place = '';
    if (msg) kit.toast(msg);
    await kit.refresh();
  }
  document.addEventListener('click', async (e) => {
    const t = e.target;
    if (!t || !t.closest || !t.closest('#wh-root')) return;
    const kit = K();
    if (t.closest('[data-wh-ns-review]')) {
      const c = document.getElementById('wh-ns-card');
      if (c) {
        c.scrollIntoView({ behavior: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
        c.focus({ preventScroll: true });
      }
      return;
    }
    const conf = t.closest('[data-wh-ns-confirm]');
    if (conf) {
      const r = await kit.send('/api/admin/warehouse/noslip/confirm', { itemId: conf.dataset.whNsConfirm });
      if (r && r.note) await done(kit, kit.t('wh.ns.made', { no: kit.ltr(r.note.no) }));
      return;
    }
    const no = t.closest('[data-wh-ns-no]');
    if (no) {
      Object.assign(S, { open: no.dataset.whNsNo, why: 'house', place: '' });
      kit.render();
      const first = document.querySelector('#wh-root [data-wh-ns-why]');
      if (first) first.focus();
      return;
    }
    if (t.closest('[data-wh-ns-cancel]')) {
      const id = S.open;
      Object.assign(S, { open: null, why: 'house', place: '' });
      kit.render();
      const back = id && document.querySelector(`#wh-root [data-wh-ns-no="${CSS.escape(id)}"]`);
      if (back) back.focus();
      return;
    }
    const go = t.closest('[data-wh-ns-go]');
    if (go) {
      const id = go.dataset.whNsGo;
      const row = rowOf(kit, id);
      const why = otherPlaces(row, kit.where()).length ? S.why : 'house';
      const b = notOursBody(id, why, S.place);
      if (b.error) { kit.toast(kit.t(b.error), 'error'); const sel = document.querySelector('#wh-root [data-wh-ns-place]'); if (sel) sel.focus(); return; }
      const r = await kit.send('/api/admin/warehouse/noslip/not-ours', b);
      if (!r) return;
      await done(kit, r.note ? kit.t('wh.ns.moved', { place: placeSaid(kit, b.place), no: kit.ltr(r.note.no) }) : kit.t('wh.ns.putBack'));
    }
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (!t || !t.closest || !t.closest('#wh-root')) return;
    if (t.matches('[data-wh-ns-why]')) {
      S.why = t.value === 'other' ? 'other' : 'house';
      K().render();
      const again = document.querySelector(`#wh-root [data-wh-ns-why][value="${S.why}"]`);
      if (again) again.focus();
      return;
    }
    if (t.matches('[data-wh-ns-place]')) S.place = t.value || '';
  });

  return { helpers, todoRow, card, cardRow, tableRow, afterTag, merge, isAfter, reset() { Object.assign(S, { open: null, why: 'house', place: '' }); } };
})();
if (typeof module !== 'undefined') module.exports = window.AdminWarehouseNoSlip;
