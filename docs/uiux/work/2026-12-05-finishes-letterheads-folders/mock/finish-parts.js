/*
 * #340, finishes on letterheads and folders: the MARKUP of the shared parts, written once (window.FINISH_PARTS), so every
 * lot's frame carries the same HTML for the same part. Mock only. Owner: the customer's side, Lot A (prefix fa-).
 * Needs finish.css, finish-draw.js, finish-data.js, finish-words.js. Every function returns an HTML string.
 * The looks are finish.css's; the words are the spec's (finish-words.js) and the names file's (finish-data.js).
 *
 *   FINISH_PARTS.mark(passId, { on })                       the 16 px finish mark
 *   FINISH_PARTS.named(passId, lang, { short })             mark + the pass's name
 *   FINISH_PARTS.opts({ lang, partName, chosen, prices, inUse, off, allOff, deleteCard, head })     the five finish cards
 *   FINISH_PARTS.colours({ lang, finish, price, chosen, inUse, off, back })                         the foil colours
 *   FINISH_PARTS.rows({ lang, prices, used, min, none })    the info rows of the product sheet
 *   FINISH_PARTS.paperTag(paperId, lang)                    the one-line tag of a card greyed by the paper (spec 15.1, 15.2)
 *   FINISH_PARTS.lines({ lang, lines, prices, fold, open }) the finishes block under an item
 *   FINISH_PARTS.legend(passes, lang, { none })             the legend row (mark + name; the no-finish band first)
 */
(function (root) {
  'use strict';
  const D = root.FINISH_DATA, W = root.FINISH_WORDS, FD = root.FINISH_DRAW;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const langOf = (lang) => lang || document.documentElement.lang || 'ar';
  /** A name in the quotes of the language: “Logo” / «اللوجو». */
  const quote = (s, lang) => (langOf(lang) === 'en' ? '“' + s + '”' : '«' + s + '»');
  const mark = (passId, o) => FD.markHtml(passId, o);
  /**
   * The tag of a finish card greyed BY THE PAPER (spec 15.1 and 15.2): 'black' gives black.tag («مش على الأسود»), any other
   * paper id its own key finish.tag.paper.<id> («مش على كرافت»). A paper with no key yet gives '' : the card is greyed with no
   * tag and finish.notWith under the cards says why. (finish.tag.not keeps its one meaning: a paper or lamination choice greyed
   * by a finish; it is never set on a finish card.)
   */
  const paperTag = (paperId, lang) => { const k = paperId === 'black' ? 'black.tag' : 'finish.tag.paper.' + paperId; return W[k] ? W.t(k, langOf(lang)) : ''; };
  const named = (passId, lang, o) => '<span class="finish-named">' + mark(passId) + '<span>' + esc(o && o.short && !/-/.test(passId) ? D.t(D.finishes[passId].short, langOf(lang)) : D.passName(passId, langOf(lang))) + '</span></span>';
  const BIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>';
  const BACK = '<svg class="finish-back-arrow" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';

  /**
   * The five finish cards (one radio group). o: { lang, partName (for the title; head: false to leave the title out),
   * chosen: 'plain' | a finish id, prices: { spotuv, raisedgloss, raisedfoil, hotfoil } (numbers), inUse: [finish ids already
   * in the design], markOf: { raisedfoil: 'raisedfoil-gold' } (the colour a foil's mark shows; gold if left out),
   * off: { finishId: { paper: 'kraft' | 'black' | … } } (greyed by the paper, with the paper's one-line tag: paperTag) or
   * { finishId: tag text } (greyed, with that tag; '' for no tag), allOff: true (a photo: the whole grid greyed),
   * deleteCard: true (a finish-only part: the delete card in «عادي»'s place; its word is today's props.delete, «حذف») }.
   */
  function opts(o) {
    const lang = langOf(o.lang);
    const off = {};
    Object.keys(o.off || {}).forEach((id) => { const v = o.off[id]; off[id] = v && typeof v === 'object' ? paperTag(v.paper, lang) : v; });
    const title = o.head === false ? '' : '<p class="finish-head" id="finish-pick"><span class="fh-title">' + esc(W.t('finish.pick', lang, { name: quote(o.partName || '', lang) })) + '</span></p>';
    const card = (id) => {
      const plain = id === 'plain';
      const isOff = o.allOff || off[id] != null;
      const used = (o.inUse || []).indexOf(id) >= 0;
      const passId = plain ? null : (o.markOf && o.markOf[id]) || (D.foilColours[id] ? id + '-gold' : id);
      const price = !plain && o.prices && o.prices[id] != null ? D.plus(o.prices[id], lang) : '';
      const state = plain ? '' : used ? W.t('finish.inUse.short', lang) : price;
      const full = plain ? '' : used ? W.t('finish.inUse', lang) : D.foilColours[id] && o.prices ? W.t('finish.perColour', lang, { price: D.money(o.prices[id], lang) }) : price;
      const tag = off[id] ? '<span class="gloss-tag">' + esc(off[id]) + '</span>' : '';
      const second = tag ? '<span class="fo-state is-tag">' + tag + '</span>' : plain ? '' : '<span class="fo-state">' + mark(passId) + '<span>' + esc(state) + '</span></span>';
      return '<button type="button" class="finish-opt" role="radio" data-finish="' + id + '" aria-checked="' + (o.chosen === id && !isOff) + '"' + (isOff ? ' aria-disabled="true"' : '') +
        ' aria-label="' + esc(D.t(D.finishes[id].name, lang) + (full ? ', ' + full : '') + (off[id] ? ', ' + off[id] : '')) + '">' +
        '<span class="fo-name">' + esc(D.t(D.finishes[id].name, lang)) + '</span>' + second + '</button>';
    };
    const first = o.deleteCard
      ? '<button type="button" class="finish-opt is-delete"><span class="fo-name">' + BIN + esc(o.deleteWord || (lang === 'en' ? 'Delete' : 'حذف')) + '</span></button>'
      : card('plain');
    // a finish-only part: the delete card is outside the radio group (the grid is the wrapper's; the group's box leaves the layout)
    if (o.deleteCard) return title + '<div class="finish-opts">' + first + '<div class="finish-group" role="radiogroup" aria-labelledby="finish-pick">' + D.finishOrder.map(card).join('') + '</div></div>';
    return title + '<div class="finish-opts" role="radiogroup" aria-labelledby="finish-pick"' + (o.allOff ? ' aria-disabled="true"' : '') + '>' + first + D.finishOrder.map(card).join('') + '</div>';
  }

  /**
   * The foil colours in the cards' place (a second radio group). o: { lang, finish: 'raisedfoil' | 'hotfoil', price (per
   * colour), chosen: colour id, inUse: [colour ids], off: [colour ids] (greyed: the limit is reached), back: false to leave
   * the back link out (the desk, the move dialog), head: false for no title at all }.
   */
  function colours(o) {
    const lang = langOf(o.lang);
    const list = D.foilColours[o.finish];
    const title = W.t('foil.title', lang, { finish: D.t(D.finishes[o.finish].name, lang), price: D.money(o.price, lang) });
    const head = o.head === false ? '' : '<p class="finish-head">' + (o.back === false ? '' : '<button type="button" class="finish-back" aria-label="' + esc(W.t('finish.back.aria', lang)) + '">' + BACK + esc(W.t('finish.back', lang)) + '</button>') +
      '<span class="fh-title" id="foil-title">' + esc(title) + '</span></p>';
    const card = (c) => {
      const used = (o.inUse || []).indexOf(c) >= 0, isOff = (o.off || []).indexOf(c) >= 0;
      return '<button type="button" class="foil-sw' + (used ? ' in-use' : '') + '" role="radio" data-foil="' + c + '" aria-checked="' + (o.chosen === c) + '"' + (isOff ? ' aria-disabled="true"' : '') +
        ' aria-label="' + esc(D.t(D.colours[c], lang) + (used ? ', ' + W.t('finish.inUse', lang) : '')) + '"><span class="fs-disc"></span><span class="fs-name">' + esc(D.t(D.colours[c], lang)) + '</span></button>';
    };
    return head + '<div class="foil-sws" role="radiogroup" aria-label="' + esc(W.t('foil.colour', lang)) + '">' + list.map(card).join('') + '</div>';
  }

  /**
   * The info rows of the product sheet (not controls). o: { lang, prices: { finishId: number }, used: { finishId: { price,
   * parts: n, colours: [ids] } } (in use, spec 15.3: under the name finish.inDesign with the count of parts, or a foil's
   * colours; at the line's end its price as it stands in her total, a foil the sum of its colours; never finish.inUse here),
   * min: number (under the minimum: every row
   * shows the tag «من ١٬٠٠٠» where the price was), none: [finish ids with no price for this pack] }.
   */
  function rows(o) {
    const lang = langOf(o.lang);
    return '<ul class="finish-rows">' + D.finishOrder.map((id) => {
      const foil = !!D.foilColours[id];
      const u = (o.used || {})[id];
      const none = (o.none || []).indexOf(id) >= 0;
      const passId = foil ? id + '-' + ((u && u.colours && u.colours[0]) || 'gold') : id;
      let end, sub = D.t(D.finishes[id].sub, lang), cls = '';
      if (o.min) { cls = ' is-min'; end = '<span class="gloss-tag">' + esc(W.t('finish.from', lang, { n: D.num(o.min, lang) })) + '</span>'; }
      else if (none) { cls = ' is-none'; end = '<span class="fr-price">' + esc(W.t('finish.noPrice', lang)) + '</span>'; }
      else if (u) { end = '<span class="fr-price">' + esc(D.plus(u.price, lang)) + '</span>'; sub = W.t('finish.inDesign', lang, { what: u.colours ? u.colours.map((c) => D.t(D.colours[c], lang).toLowerCase()).join(lang === 'en' ? ', ' : '، ') : D.partsCount(u.parts || 1, lang) }); cls = ' is-used'; }
      else end = '<span class="fr-price">' + esc(foil ? W.t('finish.perColour', lang, { price: D.money(o.prices[id], lang) }) : D.plus(o.prices[id], lang)) + '</span>';
      return '<li class="finish-row' + cls + '">' + mark(passId) + '<span class="fr-text"><span class="fr-name">' + esc(D.t(D.finishes[id].name, lang)) + '</span><span class="fr-sub">' + esc(sub) + '</span></span>' + end + '</li>';
    }).join('') + '</ul>';
  }

  /**
   * The finishes block under an item. o: { lang, lines: [{ pass, price }], prices: false for names only (the order page, the
   * proof), fold: true to fold past three (cart and order page only; the proof and the invoice never fold), open: true }.
   */
  function lines(o) {
    const lang = langOf(o.lang);
    const fold = o.fold && o.lines.length > 3;
    const more = o.lines.length - 3;
    const moreWord = more === 1 ? W.t('finish.more.one', lang) : more === 2 ? W.t('finish.more.two', lang) : W.t(more <= 10 ? 'finish.more.few' : 'finish.more.many', lang, { n: D.num(more, lang) });
    return '<div class="finish-lines' + (o.open || !fold ? ' is-open' : '') + '"><p class="fl-head">' + esc(W.t('finish.words', lang)) + '</p>' +
      o.lines.map((l, i) => '<p class="finish-line' + (fold && i >= 3 ? ' is-extra' : '') + '" data-pass="' + l.pass + '">' + mark(l.pass) + '<span class="fl-name">' + esc(D.passName(l.pass, lang)) + '</span>' +
        (o.prices === false ? '' : '<span class="fl-price">' + esc(D.plus(l.price, lang)) + '</span>') + '</p>').join('') +
      (fold ? '<button type="button" class="finish-more" aria-expanded="' + !!o.open + '">' + esc(o.open ? W.t('finish.fewer', lang) : moreWord) + '</button>' : '') + '</div>';
  }

  /**
   * The legend: the no-finish band first (none: false to leave it out), then one entry per finish in use: mark + name.
   * o.paper ('white' | 'cream' | 'kraft' | 'black'): the band's swatch takes the paper's colour and the hatch drawn on it.
   */
  function legend(passes, lang, o) {
    lang = langOf(lang);
    const paper = o && o.paper && o.paper !== 'white' ? FD.PAPERS[o.paper] : null;
    const sw = '<span class="lg lg-nogloss' + (paper ? (paper.dark ? ' on-dark' : ' on-tint') + '" style="background-color:' + paper.hex : '') + '"></span>';
    return '<ul class="pv-legend">' + (o && o.none === false ? '' : '<li>' + sw + esc(W.t('finish.legend.none', lang)) + '</li>') +
      passes.map((p) => '<li>' + mark(p) + esc(D.passName(p, lang)) + '</li>').join('') + '</ul>';
  }

  /**
   * The line under the rows in use (finish.sum: «التشطيبات (٣): +٣٬١٠٠ ج.م.»). o: { lang, count, price }.
   */
  function sum(o) {
    const lang = langOf(o.lang);
    return '<p class="finish-sum">' + esc(W.t('finish.sum', lang, { count: D.num(o.count, lang), price: D.money(o.price, lang) })) + '</p>';
  }

  /**
   * One row of the meter, for today's .gloss-meter card (its own classes): the finish's mark, finish.meter, the tag, the bar
   * with its two ticks. o: { lang, finish, pass (for the mark), pct (as counted), side (the word: finish.side.*), warnPct,
   * stopPct, level: 'none' | 'ok' | 'warn' | 'stop' (left out: from pct and the two numbers) }. A finish in use that covers
   * less than 1% reads 1% (never «٠٪» for something she pays for); 0 means not in use: no tag.
   */
  function meterRow(o) {
    const lang = langOf(o.lang);
    const shown = o.pct > 0 && o.pct < 1 ? 1 : Math.round(o.pct);
    const level = o.level || (o.pct <= 0 ? 'none' : o.stopPct != null && o.pct > o.stopPct ? 'stop' : o.warnPct != null && o.pct > o.warnPct ? 'warn' : 'ok');
    const text = W.t('finish.meter', lang, { finish: D.t(D.finishes[o.finish].name, lang), pct: D.num(shown, lang), side: o.side });
    const tag = level === 'ok' ? W.t('gloss.meter.ok', lang) : level === 'warn' ? W.t('finish.meter.warnTag', lang) : level === 'stop' ? W.t('finish.meter.stopTag', lang) : '';
    const cls = level === 'warn' || level === 'stop' ? ' ' + level : '';
    return '<div class="gm-row"><span class="finish-named gm-named">' + mark(o.pass || o.finish) + '<span class="gm-text">' + esc(text) + '</span></span>' + (tag ? '<span class="gm-tag' + cls + '">' + esc(tag) + '</span>' : '') + '</div>' +
      '<div class="gm-track" aria-hidden="true"><span class="gm-fill' + cls + '" style="width:' + Math.min(100, o.pct) + '%"></span>' +
      (o.warnPct != null ? '<i class="gm-tick" style="inset-inline-start:' + o.warnPct + '%"></i>' : '') + (o.stopPct != null ? '<i class="gm-tick" style="inset-inline-start:' + o.stopPct + '%"></i>' : '') + '</div>';
  }

  /**
   * The list «التشطيبات في تصميمك» (the rows of the parts sheet, part 7): the pack's line, one row per finish or foil colour
   * with its bin, the total. o: { lang, pack: { words (e.g. «١٬٠٠٠ ورقة»), price }, rows: [{ pass, parts: n, price }],
   * active: pass id (the row tapped, or the chosen part's finish), total, paper: { name, price } (a paper with its own price: its line right after the pack's, ds-check 8.3 A3), extra: html (a row such as the lamination's) }.
   * The title (finish.list) and the box round it are the caller's: a sheet on a phone, a field in the docked panel.
   */
  function list(o) {
    const lang = langOf(o.lang);
    return '<div class="summary"><div class="line"><span>' + esc(o.pack.words) + '</span><span>' + esc(D.money(o.pack.price, lang)) + '</span></div></div>' +
      (o.paper ? '<div class="summary fc-sum"><div class="line"><span>' + esc(o.paper.name) + '</span><span>' + esc(D.plus(o.paper.price, lang)) + '</span></div></div>' : '') +
      '<ul class="layers finish-list">' + o.rows.map((r) => '<li' + (r.pass === o.active ? ' class="active"' : '') + '>' + mark(r.pass) + '<span class="l-name"><span class="lname">' + esc(D.passName(r.pass, lang)) + '</span><small>' + esc(D.partsCount(r.parts, lang)) + '</small></span>' +
        '<span class="fl-price">' + esc(D.plus(r.price, lang)) + '</span><button type="button" class="finish-bin" aria-label="' + esc(W.t('finish.removeAll', lang) + ': ' + D.passName(r.pass, lang)) + '">' + BIN + '</button></li>').join('') + '</ul>' + (o.extra || '') +
      '<div class="summary"><div class="line total"><span>' + esc(W.t('finish.total', lang)) + '</span><span>' + esc(D.money(o.total, lang)) + '</span></div></div>';
  }

  root.FINISH_PARTS = { mark, named, opts, colours, rows, lines, legend, paperTag, sum, meterRow, list, quote, esc, BIN, BACK };
})(typeof window !== 'undefined' ? window : globalThis);
