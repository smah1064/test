/*
 * Dashboard Lot C (dc-), #340: the parts this lot draws over today's real pages (window.DC). Mock only: nothing here is the
 * site's code. Load after the shared files (da-lib.js `inject(page, ['dc.css', 'dc-data.js', 'dc-frames.js'])`).
 *
 * Every part is made of today's own classes (the money screens' `.fin-*`, the accounts' `.acc-*`, the makers' `.pr-*`, the
 * warehouse's `.whm` family) and the dashboard's shared parts (D_SHARED.passLines, the finish mark). What is added is marked
 * `data-d="…"` so that the checks look at it. Words: D_SHARED.t (the spec's tables, then the customer's side's, then today's).
 *
 *   DC.prices(o)     the finish prices block under today's table, in the card «قايمة أسعارها»            d32 d33 d34 d37
 *   DC.form(o)       today's price dialog, drawn as «سعر تشطيب جديد»                                     d35 d36
 *   DC.makers(o)     the four finish ticks in the product's makers form                                  d38
 *   DC.cost(o)       the item's parts line and the fold «تكلفة التشطيبات» in the order's cost box        d39 … d43
 *   DC.jobRows(o)    one more line in a maker's job row;  DC.jobDialog(o): the lines and fields          d44 d57
 *   DC.whRow(o), DC.whPage(o), DC.whForm(o)   the black card as a stock item                             d45 … d48 d58
 */
(function (root) {
  'use strict';
  const S = root.D_SHARED, D = root.FINISH_DATA, FP = root.FINISH_PARTS, C = root.DC_DATA;
  const t = S.t, esc = S.esc, num = S.num, money = S.money;
  const ar = () => S.ar();
  const two = (pair) => pair[ar() ? 1 : 0];
  const $ = (sel, el) => (el || document).querySelector(sel);
  const $$ = (sel, el) => [...(el || document).querySelectorAll(sel)];
  const html = (s) => { const d = document.createElement('div'); d.innerHTML = s.trim(); return d.firstElementChild; };
  /** Today's separator between items: «،» in Arabic, " · " in English. */
  const sep = () => (ar() ? '، ' : ' · ');
  const names = { letterhead: null, folder: null };   // today's product names (the site's own, read by the script)
  const productName = (design) => two(names[design]);
  const packText = (design, n) => num(n) + ' ' + S.pair(D[design].unit);
  const makerName = (id) => two([D.makers[id].name[0], D.makers[id].name[1]]);
  /** The pass a price line's mark shows: a foil with no colour of its own takes the shared default, gold. */
  const markOf = (l) => (l.colour == null ? l.finish : l.finish + '-' + (l.colour === 'any' ? 'gold' : l.colour));
  const finishName = (id) => t('fin.hp.m.' + id);
  const colourName = (id) => (id == null ? '' : id === 'any' ? t('fin.fp.anyColourShort') : two(D.colours[id]));

  // ============================================================================================================ (d)
  /** The chip of a group: “Letterhead Paper · 5,000 sheets”; in Arabic «،» (never « · » beside Arabic-Indic digits). */
  function groupText(g) {
    const s = t('fin.fp.group', { product: productName(g.design), pack: packText(g.design, g.pack) });
    return ar() ? s.replace(' · ', '، ') : s;
  }
  /**
   * The finish prices under today's table. o: { empty (no line yet: today's «لسه مفيش» look, no chips), noKinds (the muted
   * line “They aren't set to do any finish yet.”), link (the link to the makers form: only with `houses.edit`) }.
   */
  function prices(o) {
    o = o || {};
    const card = $('.fin-prices-card');
    if (!card) throw new Error('today\'s price card is not on the page');
    const plus = $('[data-fin="price-new"] svg', card);
    const head = '<div class="fin-st-head"><h2 class="na-h2">' + esc(t('fin.fp.title')) + '</h2>' +
      '<button type="button" class="btn btn-sm" data-dc="fp-new">' + (plus ? plus.outerHTML : '') + esc(t('fin.fp.new')) + '</button></div>' +
      '<p class="muted small fin-card-note">' + esc(t('fin.fp.note')) + '</p>';
    let body;
    if (o.empty) {
      body = '<p class="muted fin-allpaid">' + esc(t('fin.fp.none')) + '</p>';
    } else {
      const chips = C.groups.map((g) => '<button type="button" class="na-chip' + (g.on ? ' on' : '') + '" aria-pressed="' + (g.on ? 'true' : 'false') + '">' + esc(groupText(g)) + ' <small>' + esc(num(g.n)) + '</small></button>').join('');
      const days = t('fin.fp.c.days');
      const rows = C.list.map((l) => '<tr>' +
        '<td><button type="button" class="fin-link">' + FP.mark(markOf(l)) + '<bdi>' + esc(finishName(l.finish)) + '</bdi></button></td>' +
        '<td>' + esc(colourName(l.colour)) + '</td>' +
        '<td>' + esc(money(l.price)) + '</td>' +
        '<td' + (l.days ? ' data-l="' + esc(days) + '"' : '') + '>' + (l.days ? esc(num(l.days)) : '') + '</td></tr>').join('');
      body = '<div class="na-chips" role="group" aria-label="' + esc(t('fin.fp.groups.aria')) + '">' + chips + '</div>' +
        '<table class="fin-table fin-prices"><thead><tr><th>' + esc(t('fin.fp.c.finish')) + '</th><th>' + esc(t('foil.colour')) + '</th><th>' + esc(t('fin.fp.c.price')) + '</th><th>' + esc(days) + '</th></tr></thead><tbody>' + rows + '</tbody></table>';
    }
    if (o.noKinds) body += '<p class="muted small dc-fp-nokinds">' + esc(t('fin.fp.noKinds')) + (o.link ? ' <button type="button" class="link-btn">' + esc(t('fin.fp.setKinds')) + '</button>' : '') + '</p>';
    const part = html('<div class="dc-fp" data-d="finish-prices">' + head + body + '</div>');
    card.appendChild(part);
    // on a phone the chosen chip is in view (the line scrolls sideways)
    const on = $('.na-chip.on', part);
    if (on && on.parentElement.scrollWidth > on.parentElement.clientWidth) { const r = on.getBoundingClientRect(), p = on.parentElement.getBoundingClientRect(); on.parentElement.scrollLeft += ar() ? r.right - p.right + 0 : r.left - p.left; }
    return part;
  }

  /**
   * Today's price dialog (`dialog.fin-dlg > form.na-form`, opened by today's «سعر جديد») drawn as the finish price's form:
   * product and pack side by side, the finish, the foil colour (closed on its choice), the price, the extra days.
   * o: { v: { finish, colour, price, days }, err (a key of 7.3, shown alone above the buttons), at (the field it speaks of) }.
   */
  function form(o) {
    const dlg = $('dialog.fin-dlg'), f = dlg && $('form.na-form', dlg);
    if (!f) throw new Error('today\'s price dialog is not open');
    const v = o.v;
    const sel = (id, name, label, opts, hint) => '<label for="' + id + '">' + esc(label) + (hint ? '<span class="hint">' + esc(hint) + '</span>' : '') + '<select id="' + id + '" name="' + name + '">' + opts.map((x) => '<option' + (x[2] ? ' selected' : '') + ' value="' + esc(x[0]) + '">' + esc(x[1]) + '</option>').join('') + '</select></label>';
    const inp = (id, name, label, value, hint, mode) => '<label for="' + id + '">' + esc(label) + (hint ? '<span class="hint">' + esc(hint) + '</span>' : '') + '<input type="text" class="fin-in" id="' + id + '" name="' + name + '" inputmode="' + mode + '" autocomplete="off" dir="ltr" maxlength="20" value="' + esc(value) + '"></label>';
    const design = 'letterhead', pack = 5000;
    const packs = D[design].packs.filter((p) => p.n >= D.min).map((p) => [String(p.n), packText(design, p.n), p.n === pack]);
    const foil = !!D.foilColours[v.finish];
    const colours = [['any', t('fin.fp.anyColour'), v.colour === 'any']].concat((D.foilColours[v.finish] || []).map((c) => [c, two(D.colours[c]), c === v.colour]));
    const okBtn = $('[data-ok]', f), noBtn = $('[data-close]', f);
    f.setAttribute('data-d', 'finish-price-form');
    f.innerHTML = '<h3>' + esc(t('fin.fp.new')) + '</h3>' +
      '<div class="two">' + sel('dc-f1', 'productId', t('fin.hp.product'), [['letterhead', productName('letterhead'), true], ['folders', productName('folder'), false]]) + sel('dc-f2', 'pack', t('fin.fp.pack'), packs) + '</div>' +
      sel('dc-f3', 'finish', t('fin.fp.finish'), D.finishOrder.map((id) => [id, finishName(id), id === v.finish])) +
      (foil ? sel('dc-f4', 'colour', t('foil.colour'), colours) : '') +
      inp('dc-f5', 'price', t('fin.fp.price'), v.price, '', 'decimal') +
      inp('dc-f6', 'days', t('fin.fp.days'), v.days, t('fin.fp.days.help'), 'numeric') +
      '<div class="fin-live" data-live aria-live="polite"></div>' +
      '<p class="na-note bad" data-err role="alert"' + (o.err ? '' : ' hidden') + '>' + (o.err ? esc(t(o.err)) : '') + '</p>' +
      '<div class="acts">' + noBtn.outerHTML + okBtn.outerHTML + '</div>';
    if (o.err && o.at) { const el = $('[name="' + o.at + '"]', f); el.setAttribute('aria-invalid', 'true'); el.classList.add('dc-focus'); el.focus(); }
    else if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    return { colours: colours.map((c) => c[1]) };
  }

  /**
   * The product's makers form («بتعمل إيه للمنتج ده», `.pr-form`): under today's ticks, the small label «تشطيبات» and the
   * four finish ticks (`label.check-chip`, names only). o: { on: [finish ids ticked] }.
   */
  function makers(o) {
    const f = $('.pr-form');
    if (!f) throw new Error('the makers form is not open');
    const kinds = $('.pr-kinds', f);
    const part = html('<div data-d="finish-ticks"><div class="pr-lbl">' + esc(t('pr.f.kindsFinish')) + '</div><div class="pr-kinds">' +
      D.finishOrder.map((id) => '<label class="check-chip"><input type="checkbox" value="' + id + '"' + (o.on.includes(id) ? ' checked' : '') + '> ' + esc(finishName(id)) + '</label>').join('') + '</div></div>');
    kinds.insertAdjacentElement('afterend', part);
    return part;
  }
  /** A maker's chip in the product's row: what it does for this product, the finishes after today's kind. */
  function makerChip(houseId, finishes, only) {
    const k = $('[data-pr-chip$="|' + houseId + '"] .pr-k');
    if (!k || !finishes.length) return;
    // only: a finishing workshop that prints nothing (the copy holds it under today's printing kind; the sample says finishes only)
    if (only) k.innerHTML = '<span data-d="finish-kinds">' + esc(finishes.map(finishName).join(sep())) + '</span>';
    else k.insertAdjacentHTML('beforeend', '<span data-d="finish-kinds">' + esc(sep() + finishes.map(finishName).join(sep())) + '</span>');
  }

  // ============================================================================================================ (e)
  /**
   * The order's cost box: the item's parts line gains « + تشطيبات {v}» and, right under the item's line, the fold
   * «تكلفة التشطيبات ({n})» with one read line a pass.
   * o: { lineId (today's `data-line`), orderNo, key, maker ('alnour'), state: 'charged' | 'list', open (the fold),
   *      black (the printing part reads «تقطيع وتطبيق»), parts: { blank, print, other } (as the patched answer),
   *      redo: 'house' (the second trip's lines, not charged again) }.
   */
  function cost(o) {
    const line = $('.acc-cost-line[data-line="' + o.lineId + '"]');
    if (!line) throw new Error('no cost line ' + o.lineId);
    const it = S.item(o.orderNo, o.key);
    const passes = it.work.filter((w) => w.pass);
    const title = S.counted('acc.fin.title', passes.length);
    // no printer or workshop picked yet: the fold holds one line, and the parts line stays today's
    if (o.state === 'none') {
      const f0 = html('<details class="na-fold dc-cost-fold" data-d="finish-costs"' + (o.open ? ' open' : '') + '><summary>' + esc(title) + '</summary><div class="in"><p class="muted small dc-none">' + esc(t('acc.fin.noHouse')) + '</p></div></details>');
      line.insertAdjacentElement('afterend', f0);
      return { sum: 0, lines: 0 };
    }
    const none = o.state === 'list' ? C.noPrice : [];
    // from their price list: a pass's own line, else the any-colour line of its finish (finish-data.js's amounts are the same)
    const priced = passes.filter((w) => !none.includes(w.pass));
    const sum = priced.reduce((n, w) => n + w.makerPrice, 0);
    // the parts line: today's own words, with the new part before the source
    const small = $('.acc-cost-what small', line);
    const P = root.POD;
    let parts = P.t('acc.parts', { blank: money(o.parts.blank), print: '\u0001', other: money(o.parts.other) });
    parts = o.black ? parts.replace(/\S+ \u0001/, t('acc.partsCutFold', { v: money(o.parts.print) })) : parts.replace('\u0001', money(o.parts.print));
    // sent and charged: the printing and the finishes are one charge, so the source reads so (16.3 point 16)
    const src = o.state === 'charged' && !o.black ? '(' + t('acc.src.houseFin') + ')' : small.textContent.slice(small.textContent.lastIndexOf('('));
    small.innerHTML = esc(P.t('acc.realCostItem') + sep() + parts) + ' <span data-d="finish-part">' + esc(t('acc.partsFinish', { v: money(sum) })) + '</span> ' + esc(src);
    // the fold
    const who = '<bdi>' + esc(makerName(o.maker)) + '</bdi>';
    const from = esc(sep() + t(o.state === 'list' ? 'acc.fin.src.list' : 'acc.fin.src.charged'));
    const tag = (cls, key) => '<span class="na-tag' + (cls ? ' ' + cls : '') + '">' + esc(t(key)) + '</span>';
    const lines = passes.map((w) => ({ n: w.n, pass: w.pass, sub: who + from,
      end: none.includes(w.pass) ? tag('amber', 'fin.j.noPrice') + ' <button type="button" class="link-btn">' + esc(t('acc.fin.setPrice')) + '</button>' : '<span class="dc-amt">' + esc(money(w.makerPrice)) + '</span>' }));
    if (o.redo === 'house') passes.forEach((w) => lines.push({ n: w.n, pass: w.pass, sub: who, end: tag('red', 'fin.j.redo') + ' <span class="dc-amt">' + esc(money(0)) + '</span>' }));
    const fold = html('<details class="na-fold dc-cost-fold" data-d="finish-costs"' + (o.open ? ' open' : '') + '><summary>' + esc(S.counted('acc.fin.title', passes.length)) + '</summary><div class="in">' +
      S.passLines(lines, { cls: 'dc-cost-lines', noNum: true, label: S.counted('acc.fin.title', passes.length) }) + '</div></details>');
    line.insertAdjacentElement('afterend', fold);
    return { sum, lines: lines.length };
  }

  /** A maker's job row gains one more `small`: what the job was (“printing + 5 finishes”). ids: the rows' `data-fin-job`. */
  function jobRows(o) {
    const n = S.item(o.orderNo, o.key).passes.length;
    $$('.fin-jrow').forEach((row) => {
      if (!o.ids.includes(row.getAttribute('data-fin-job'))) return;
      const main = $('.fin-job-main', row), first = $('small', main);
      first.insertAdjacentHTML('afterend', '<small data-d="job-made">' + esc(S.counted('fin.j.made', n)) + '</small>');
    });
  }
  /**
   * The job's own dialog (today's `jobDialog`): today's facts stay; today's one «التكلفة» field gives its place to the lines
   * (`dl.fin-dl`: printing, then a line a pass with its mark and full name, a `.fin-in` field each) and the total is the
   * dialog's live line. o: { orderNo, key }.
   */
  function jobDialog(o) {
    const dlg = $('dialog.fin-dlg'), f = dlg && $('form.na-form', dlg);
    if (!f) throw new Error('today\'s job dialog is not open');
    const work = S.work(o.orderNo, o.key).filter((w) => w.makerPrice != null);
    const amount = $('[name="amount"]', f).closest('label');
    const row = (w, i) => '<dt><label for="dc-j' + i + '">' + (w.pass ? S.named(w.pass) : esc(t('fin.j.linePrint'))) + '</label></dt>' +
      '<dd><input type="text" class="fin-in" id="dc-j' + i + '" inputmode="decimal" autocomplete="off" dir="ltr" maxlength="20" value="' + w.makerPrice + '"></dd>';
    const part = html('<div class="dc-jl" data-d="job-lines" role="group" aria-labelledby="dc-jl-h"><b class="dc-jl-h" id="dc-jl-h">' + esc(t('fin.j.lines')) + '</b><dl class="fin-dl dc-jl-dl">' + work.map(row).join('') + '</dl></div>');
    amount.replaceWith(part);
    const total = work.reduce((n, w) => n + w.makerPrice, 0);
    const live = $('[data-live]', f);
    live.setAttribute('data-d', 'job-total');
    live.innerHTML = '<div class="fin-totals"><div class="t"><span>' + esc(t('fin.j.total')) + '</span><b class="fin-amt">' + esc(money(total)) + '</b></div></div>';
    // the fixed foot (16.3 point 18): the total and the two buttons stay in view; the lines scroll above them
    const acts = $('.acts', f);
    const foot = html('<div class="dc-jfoot" data-d="job-foot"></div>');
    live.before(foot);
    foot.append(live, acts);
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    return { total, lines: work.length };
  }

  // ============================================================================================================ (f)
  /** The card's count with its unit in the four forms («٤٠٠ كارت»); a count under zero keeps its sign. */
  const cards = (n) => (n < 0 ? '−' : '') + S.counted('wh.unit.card', Math.abs(n));
  /** The unit's own word, from the spec's 9.1 («كارت» / “card”): the spec's tables have no key for it (notes-dc.md). */
  const unitWord = () => (ar() ? 'كارت' : 'card');
  /** «الأصناف»: the black card's row. Its count reads in cards; the row's picture is today's own box, not a T-shirt. */
  function whRow(o) {
    const row = $('.wh-it-row[data-wh-item="' + o.id + '"]');
    if (!row) throw new Error('the black card is not in the list');
    row.setAttribute('data-d', 'card-row');
    const emo = $('.wh-it-emo', row); if (emo) emo.textContent = '📦';
    const b = $('.q > b', row);
    if (b && o.available != null) b.textContent = cards(o.available);
    return row;
  }
  /**
   * The item's page: the unit reads «كارت» in the head line and on the shelf's count, and two of today's neutral rule
   * lines say what the card is for and that the foil is not ours. o: { shelf, product ('folder') }.
   */
  function whPage(o) {
    const page = $('.wh-it-page');
    if (!page) throw new Error('the item\'s page is not open');
    const P = root.POD;
    const small = $('.whead h2 > small', page);
    // today's «الوحدة: قطعة» → the card
    const was = P.t('wh.items.unitIs', { unit: '\u0001' }).split('\u0001')[0];
    small.innerHTML = small.innerHTML.replace(new RegExp(was.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^،·<]*'), '<span data-d="unit">' + esc(P.t('wh.items.unitIs', { unit: unitWord() })) + '</span>');
    const shelf = $('.wnums .wnum b', page);
    if (shelf && o.shelf != null) { shelf.textContent = cards(o.shelf); shelf.setAttribute('data-d', 'shelf-count'); }
    const rule = (icon, text, key) => '<div class="rule" data-d="' + key + '"><span aria-hidden="true">' + icon + '</span><span>' + esc(text) + '</span></div>';
    const nums = $('.wnums', page) || $('.whead', page);
    const lines = rule('🔗', t('wh.blackcard.for', { product: productName(o.product || 'folder') }), 'card-for') + rule('ℹ️', t('wh.blackcard.foil'), 'card-foil');
    if ($('.wnums', page)) nums.insertAdjacentHTML('beforebegin', lines); else nums.insertAdjacentHTML('afterend', lines);
    // the held count never reads negative: the shelf holds what it can, and one line says how many the paid orders still lack
    if (o.short) {
      const n = $('.wnums', page) || nums;
      n.insertAdjacentHTML('afterend', '<p class="dc-short" data-d="card-short" role="status">' + esc(t('wh.items.short', { n: num(o.short) })) + '</p>');
    }
    return page;
  }
  /** Today's «عدّل» form of the item (where the suppliers' prices live today): the unit's choice reads the card. */
  function whForm() {
    const f = $('#wh-item-form');
    if (!f) throw new Error('the item\'s form is not open');
    const unit = $('select[name="unit"]', f);
    if (unit) { const op = unit.options[unit.selectedIndex]; op.textContent = unitWord(); unit.setAttribute('data-d', 'unit-choice'); }
    // the linked product: «فولدرات شركات», and under it what the link means for this card (in place of today's «كل مقاس ولون…»)
    const prod = $('select[name="productId"]', f);
    if (prod) {
      if ([...prod.options].some((x) => x.value === 'folders')) prod.value = 'folders';
      const help = prod.parentElement.querySelector('.wh-f-help');
      if (help) { help.textContent = t('wh.blackcard.for', { product: productName('folder') }); help.setAttribute('data-d', 'card-for'); }
    }
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    return !!unit;
  }

  root.DC = { names, prices, form, makers, makerChip, cost, jobRows, jobDialog, whRow, whPage, whForm, cards, groupText, productName };
})(typeof window !== 'undefined' ? window : globalThis);
