/*
 * Lot C (prefix fc-), #340: the markup of two parts the lot draws and finish-parts.js does not carry yet (window.FC_PARTS),
 * written once so the live frames and the lot's sheet pages share it. The markup is the parts sheet's (fa-00-parts.html,
 * sections 7 and 9), copied as it stands; asked of Lot A in notes-fc.md as FINISH_PARTS.moveAsk() and FINISH_PARTS.list().
 * Needs finish-data.js, finish-words.js, finish-parts.js. Words come only from finish-words.js and finish-data.js.
 */
(function (root) {
  'use strict';
  const D = root.FINISH_DATA, W = root.FINISH_WORDS, P = root.FINISH_PARTS;
  const fo = D.folder, esc = P.esc;

  /**
   * The move onto the black card (dialog.move-ask): what becomes of each kind of part, the starting foil colour (gold
   * preselected), the two prices, two buttons. o: { lang, from: the paper she is on now (its name), inline: true for a sheet
   * page (drawn open in the page's flow) }.
   */
  function moveAsk(o) {
    const L = o.lang, t = (k, v) => W.t(k, L, v), mv = fo.cases.moved.move, prices = fo.finishPrices[1000];
    const nb = (x) => String(x).replace(/ /g, '\u00a0'); // (a price is one unbroken run: it never wraps away from its sign or its currency)
    const count = (key, n) => t(key + (n === 1 ? '.one' : n === 2 ? '.two' : n <= 10 ? '.few' : '.many'), { n: D.num(n, L), finish: D.passName(mv.to, L) });
    return '<dialog class="move-ask' + (o.inline ? ' fc-inline" open' : '"') + ' aria-labelledby="ma-t"><h2 class="ma-title" id="ma-t">' + esc(t('black.move.title')) + '</h2>' +
      '<ul class="ma-lines"><li>' + esc(t('black.move.noInk')) + '</li><li>' + esc(count('black.move.parts', mv.become)) + '</li>' +
      (mv.kept ? '<li>' + esc(count('black.move.kept', mv.kept)) + '</li>' : '') +
      (mv.photosHidden ? '<li>' + esc(count('black.move.photos', mv.photosHidden)) + '</li>' : '') +
      (mv.solid ? '<li>' + esc(t('black.move.fx')) + '</li>' : '') + '<li>' + esc(t('black.move.change')) + '</li></ul>' +
      '<div class="ma-pick"><span class="gloss-sub">' + esc(t('black.move.start')) + '</span>' + P.colours({ lang: L, finish: 'hotfoil', head: false, chosen: mv.to.split('-')[1] }) + '</div>' +
      '<p class="ma-price">' + esc(t('black.move.price', { paper: nb(D.money(fo.blackCard.per1000, L)), finish: D.passName(mv.to, L), price: nb(D.money(prices.hotfoil, L)) })) + '</p>' +
      '<div class="ma-foot"><button type="button" class="btn btn-primary">' + esc(t('black.move.yes')) + '</button><button type="button" class="btn">' + esc(t('black.move.no', { paper: o.from })) + '</button></div></dialog>';
  }

  /**
   * The list «التشطيبات في تصميمك» (spec 4.4): the pack and its price (on the black card one more line: the card and its
   * price, so the rows add up to the total), one row per finish or foil colour in the names file's order, the lamination line,
   * the total. o: { lang, qty, pack, paper: { name, price } | null, rows: [{ pass, parts, price }], active: pass id,
   * lamination: true, total }.
   */
  function list(o) {
    const L = o.lang, t = (k, v) => W.t(k, L, v);
    return '<div class="summary fc-sum"><div class="line"><span>' + esc(D.num(o.qty, L) + ' ' + D.t(fo.unit, L)) + '</span><span>' + esc(D.money(o.pack, L)) + '</span></div>' +
      (o.paper ? '<div class="line"><span>' + esc(o.paper.name) + '</span><span>' + esc(D.plus(o.paper.price, L)) + '</span></div>' : '') + '</div>' +
      '<ul class="layers finish-list">' + o.rows.map((r) => '<li' + (r.pass === o.active ? ' class="active"' : '') + '>' + P.mark(r.pass) + '<span class="l-name"><span class="lname">' + esc(D.passName(r.pass, L)) + '</span><small>' + esc(D.partsCount(r.parts, L)) + '</small></span><span class="fl-price">' + esc(D.plus(r.price, L)) + '</span>' +
        '<button type="button" class="finish-bin" aria-label="' + esc(t('finish.removeAll') + ': ' + D.passName(r.pass, L)) + '">' + P.BIN + '</button></li>').join('') + '</ul>' +
      (o.lamination ? '<p class="gloss-why fc-lam">' + esc(t('gloss.included')) + '</p>' : '') +
      '<div class="summary fc-sum"><div class="line total"><span>' + esc(t('finish.total')) + '</span><span>' + esc(D.money(o.total, L)) + '</span></div></div>';
  }

  root.FC_PARTS = { moveAsk, list };
})(typeof window !== 'undefined' ? window : globalThis);
