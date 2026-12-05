/*
 * Admin → «أضف هدية» / "Add a gift" (Gifts, release 1; owner's design of 29 Nov 2026, screen "1b. Adding a gift").
 * Management (the owner role only) adds a free gift to a customer's order before it ships, made and packed with it:
 *
 *  - «نسخة تانية من قطعة»: another copy of an item in the order (a product or a plain item; never a name list, a photo
 *    set, a book, a gang sheet or a gift itself, as the server refuses them), 1 to 20 pieces, in its first colour and size;
 *  - «حاجة زيادة من المخزون»: a plain extra (a sticker pack, a keychain, a card…) from the materials ticked «ينفع هدية»
 *    in «المخزون» (blanks only, W-95), taken from stock (whole pieces, 1 to 20; other units up to 3 decimals);
 *  - the two kinds of release 2 are shown greyed, «قريبًا», so Management sees where they will be.
 *
 * A message for the gift card (up to 200 characters), «مفاجأة» (ticked: the customer sees it only after delivery;
 * unticked: on their order page straight away, and the hints say which) and what it costs us (GET
 * /api/admin/gifts/estimate, asked again as the choice changes). Saving POSTs it, closes the dialog and hands the
 * server's answer ({ gift, order }) to the caller, who draws the order again and says it. A server error stays in the
 * dialog; a double click sends once.
 *
 * admin.js calls init({ api, ask, toast, can, access, go }) once and open(order, { from, onDone }) from the order panel's
 * «أضف هدية»; reset() on signing out closes an open dialog. One in-page <dialog> (the finance screens' pattern and
 * classes, as .gift-dlg in public/css/admin-gifts.css). The server side: src/app.js ("Gifts from Management"). The pure
 * helpers at the top need no page (test/admin-gifts.test.js).
 */
window.AdminGifts = (() => {
  'use strict';

  // ==================== Pure helpers (no page, no POD) ====================
  const MAX_PIECES = 20;
  const MAX_QTY = 1e4;
  const MSG_MAX = 200;
  const KINDS = ['copy', 'extra'];
  /** Release 2, shown greyed: the customer's design on another product, a ready design. */
  const SOON = ['design', 'ready'];
  /** The items a copy can be made of, as the server: a product or a plain item (not a photo set, a book, a gang sheet). */
  const COPY_KINDS = ['product', 'blank'];
  /** Arabic-Indic and Persian digits and the Arabic decimal mark as 0-9 and ".". */
  const latin = (s) => String(s == null ? '' : s)
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06F0))
    .replace(/٫/g, '.');
  const round3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
  /** Can a copy of this item be a gift? Not a gift itself, not a name list (merge), a product or a plain item. */
  const copyable = (it) => Boolean(it) && !it.gift && !it.merge && COPY_KINDS.includes(it.kind || 'product');
  /** Still in Review: no gift copy until it is approved (the copy is then made from the approved design. QA #88). */
  const inReview = (it) => Boolean(it) && (it.status === 'review' || Boolean(it.review && it.review.needed && it.review.status === 'pending'));
  const copyNow = (it) => copyable(it) && !inReview(it);
  /** Too late for a gift: the order was cancelled, or it has shipped (as the server: shipped, or an item shipped). */
  const tooLate = (order) => !order || Boolean(order.cancelled)
    || Boolean(order.shipment && (order.shipment.shippedAt || order.shipment.deliveredAt))
    || order.status === 'shipped' || order.status === 'delivered'
    || (order.items || []).some((i) => i && i.status === 'shipped');
  /** May a gift be added to this order (the order panel shows «أضف هدية» then)? */
  const canGift = (order) => !tooLate(order);
  /**
   * The stock items that can be given: ticked «ينفع هدية», still used, and blanks (W-95, the owner's rule of 3 Dec 2026:
   * never production supplies or packaging; an item not sorted into a kind yet stays offered until it is); by name.
   */
  const giftable = (list) => (list || []).filter((m) => m && m.gift === true && !m.archived && !['supply', 'packaging'].includes(m.kind)
    && !(readyPiece(m) && readyLeft(m) < 1))
    .sort((a, b) => String(a.name).localeCompare(String(b.name)));
  /**
   * A kept customer return («منتج جاهز (مرتجع)»): a real piece, given once. With none left it isn't offered, and the
   * count stops at what is left (Management, 4 Dec 2026, #274). A blank is never a block: up to 20 (#269).
   */
  function readyPiece(m) { return Boolean(m && m.kind === 'ready' && m.returned); }
  function readyLeft(m) { return Math.max(0, Math.floor((Number(m && m.stock) || 0) + 1e-9)); }
  /** The most pieces one gift of this stock item takes: 20, or what is left of a returned piece. */
  const mostOf = (m) => (readyPiece(m) ? Math.min(MAX_PIECES, readyLeft(m)) : MAX_PIECES);
  /** What was typed as a number (any digits, thousands marks dropped), or undefined. */
  function numOf(v) {
    if (typeof v !== 'number' && typeof v !== 'string') return undefined;
    const s = typeof v === 'string' ? latin(v).trim().replace(/[,٬\s]/g, '') : v;
    if (s === '') return undefined;
    const n = Number(s);
    return Number.isFinite(n) ? n : undefined;
  }
  /**
   * A quantity as typed (any digits): the number, or undefined. `piece`: a whole number from 1 to 20 (as the server
   * counts pieces); else more than 0, up to 3 decimals (0.5 m of ribbon), at most 10,000.
   */
  function qtyOf(v, { piece = true, most = MAX_PIECES } = {}) {
    const n = numOf(v);
    if (n === undefined || n <= 0) return undefined;
    if (piece) return Number.isInteger(n) && n <= most ? n : undefined;
    if (n > MAX_QTY || Math.abs(round3(n) - n) > 1e-9) return undefined;
    return round3(n);
  }
  /** More whole pieces than one gift takes (the server's giftQtyMost: 21 is "20 at most", not "a number"). QA #99, G-10. */
  const overMost = (v) => { const n = numOf(v); return n !== undefined && Number.isInteger(n) && n > MAX_PIECES; };
  /** The words for a count of pieces that can't be sent. */
  const piecesError = (v) => (overMost(v) ? 'giftDlg.e.most' : 'giftDlg.e.pieces');
  /** The stepper's next quantity: one more or one less, within what may be sent (else the quantity as it was). */
  function stepQty(v, dir, { piece = true, most = MAX_PIECES } = {}) {
    const n = qtyOf(v, { piece, most });
    if (n === undefined) {
      // (More than a returned piece has left, typed: «−» brings it back to what is left.)
      const typed = numOf(v);
      if (piece && dir < 0 && typed !== undefined && typed > most && most >= 1) return String(most);
      return piece ? '1' : String(v == null ? '' : v);
    }
    const next = round3(n + dir);
    return qtyOf(next, { piece, most }) === undefined ? String(n) : String(next);
  }
  /** The message as the server keeps it: control characters as spaces, trimmed. */
  const cleanMessage = (v) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
  /** The material a gift names, from the giftable list. */
  const materialOf = (materials, id) => giftable(materials).find((m) => m.id === id) || null;
  /**
   * The form checked: { body } to POST, or { error: <words key>, field } for the first problem. d = { kind, itemId,
   * materialId, qtyCopy, qtyExtra, message, surprise }; `items`: the order's items; `materials`: GET /api/admin/materials.
   */
  function checkGift(d, { items = [], materials = [] } = {}) {
    if (!d || !KINDS.includes(d.kind)) return { error: 'giftDlg.e.kind', field: 'kind' };
    const message = cleanMessage(d.message);
    const tail = { message, surprise: d.surprise !== false };
    if (d.kind === 'copy') {
      const it = (items || []).find((x) => x.id === d.itemId);
      if (!it || !copyable(it)) return { error: 'giftDlg.e.item', field: 'itemId' };
      if (inReview(it)) return { error: 'giftDlg.e.review', field: 'itemId' };
      const qty = qtyOf(d.qtyCopy, { piece: true });
      if (qty === undefined) return { error: piecesError(d.qtyCopy), field: 'qtyCopy' };
      if (message.length > MSG_MAX) return { error: 'giftDlg.e.message', field: 'message' };
      return { body: { kind: 'copy', itemId: it.id, qty, ...tail } };
    }
    const m = materialOf(materials, d.materialId);
    if (!m) return { error: 'giftDlg.e.material', field: 'materialId' };
    const piece = m.unit === 'piece';
    const most = mostOf(m);
    const qty = qtyOf(d.qtyExtra, { piece, most });
    if (qty === undefined && readyPiece(m) && piece && Number.isInteger(numOf(d.qtyExtra)) && numOf(d.qtyExtra) > most) return { error: 'giftDlg.e.readyLeft', field: 'qtyExtra', n: most };
    if (qty === undefined) return { error: piece ? piecesError(d.qtyExtra) : 'giftDlg.e.qty', field: 'qtyExtra' };
    if (message.length > MSG_MAX) return { error: 'giftDlg.e.message', field: 'message' };
    return { body: { kind: 'extra', materialId: m.id, qty, ...tail } };
  }
  /** What the cost line asks the server for this choice, or '' while there is nothing to ask (no choice, a bad quantity). */
  function estimateUrl(orderId, d, ctx) {
    const c = checkGift({ ...d, message: '' }, ctx);
    if (!c.body) return '';
    const q = new URLSearchParams({ orderId: String(orderId || ''), kind: c.body.kind, ...(c.body.kind === 'copy' ? { itemId: c.body.itemId } : { materialId: c.body.materialId }), qty: String(c.body.qty) });
    return `/api/admin/gifts/estimate?${q.toString()}`;
  }
  /** The box a server error is about (the cursor goes there), or ''. 'qty': the quantity of the kind being sent. */
  const FIELD_OF = { itemNotFound: 'itemId', giftNotCopyable: 'itemId', giftInReview: 'itemId', materialNotFound: 'materialId', notGiftable: 'materialId', giftMessage: 'message', badQty: 'qty', giftQtyMost: 'qty' };
  const fieldOf = (code, kind) => { const f = FIELD_OF[code] || ''; return f === 'qty' ? (kind === 'extra' ? 'qtyExtra' : 'qtyCopy') : f; };
  /**
   * The first choices: a copy of the first item that can be copied, else an extra. (With several items none was
   * chosen: an order with one item opened with its item ticked, one with two opened with nothing ticked. QA #99, G-10.)
   */
  function firstChoice(order) {
    const can = ((order && order.items) || []).filter(copyNow); // (an item still in Review can't be copied yet: #88)
    return can.length ? { kind: 'copy', itemId: can[0].id } : { kind: 'extra', itemId: '' };
  }
  /**
   * Is every piece of the order made already (printed; a cancelled piece doesn't count)? A copy has to be made first,
   * so the order goes back to waiting for it: the dialog says so before saving. QA #99, G-10.
   */
  const MADE = ['printed', 'shipped'];
  function allMade(order) {
    const its = ((order && order.items) || []).filter((i) => i && !i.cancelled);
    return its.length > 0 && its.every((i) => MADE.includes(i.status));
  }

  const helpers = { MAX_PIECES, MSG_MAX, KINDS, SOON, latin, copyable, inReview, copyNow, tooLate, canGift, giftable, readyPiece, readyLeft, mostOf, qtyOf, overMost, stepQty, cleanMessage, checkGift, estimateUrl, fieldOf, firstChoice, allMade };

  // ==================== The dialog ====================
  let o = null; // { api, ask, toast, can, access, go }
  let cur = null; // the dialog open now (one at a time)
  let seq = 0;

  const P = () => window.POD;
  const t = (k, p) => P().t(k, p);
  const esc = (s) => P().esc(s == null ? '' : s);
  const money = (n) => P().money(Math.round((Number(n) || 0) * 100) / 100);
  const isMgmt = () => { const a = o && o.access && o.access(); return Boolean(a && a.owner); };
  const pending = (e) => Boolean(window.AdminRoles && AdminRoles.isPendingError && AdminRoles.isPendingError(e));
  const JSONH = () => ({ 'Content-Type': 'application/json', 'x-lang': P().lang });
  const send = (url, method, body) => o.api(url, { method, headers: JSONH(), ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
  const get = (url) => o.api(url, { headers: { 'x-lang': P().lang } });

  // ---------- Words for things shown ----------
  const UNITS = ['piece', 'sheet', 'meter', 'sqm', 'kg', 'liter', 'roll', 'pack'];
  const unitKey = (u) => (UNITS.includes(u) ? u : 'piece');
  /** A unit's name as the materials screen says it: «قطعة» / "Piece". */
  const unitName = (u) => t(`fin.unit.${unitKey(u)}`);
  /** A quantity in the page's digits, to 3 decimals when it has them. */
  function qtyNum(n) {
    const v = round3(Math.abs(Number(n) || 0));
    if (Math.abs(Math.round(v * 10) / 10 - v) < 1e-9) return P().num(v);
    try { return new Intl.NumberFormat(P().lang === 'ar' ? 'ar-EG' : 'en-GB', { maximumFractionDigits: 3 }).format(v); } catch (e) { return String(v); }
  }
  /** "199 pieces" / «١٩٩ قطعة» (the materials screen's words). */
  function qtyText(n, unit) {
    const v = round3(Math.abs(Number(n) || 0));
    const form = Number.isInteger(v) ? P().pluralForm(v) : 'many';
    return t(`fin.u.${unitKey(unit)}.${form}`, { n: qtyNum(v) });
  }
  /** What is left of a material: «فاضل ١٩٩ قطعة», or below zero (taken with none in stock: never a block). */
  const leftText = (m) => (Number(m.stock) < -1e-9 ? t('giftDlg.leftNeg', { qty: `−${qtyText(m.stock, m.unit)}` }) : t('giftDlg.left', { qty: qtyText(m.stock, m.unit) }));
  /** The colour and size a copy is made in: the item's first line (as the server makes it), else its own. */
  function copySpec(it) {
    const first = Array.isArray(it.quantities) && it.quantities.length ? it.quantities[0] : null;
    const color = (first && first.color) || it.color;
    const size = (first && first.size) || it.size;
    const parts = [color && P().tr(color.name), size && P().tr(size.label)].filter(Boolean);
    return { text: parts.join(P().lang === 'ar' ? '، ' : ', '), several: Boolean(first) && it.quantities.length > 1 };
  }

  // ---------- Icons (the dashboard's stroke icons) ----------
  const ICONS = {
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/>',
    box: '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
    shirt: '<path d="M8 3l-5 3 2 5 3-1v11h8V10l3 1 2-5-5-3a4 4 0 01-8 0z"/>',
    star: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13"/><path d="M12 8H8.5a2.5 2.5 0 010-5C11 3 12 8 12 8zM12 8h3.5a2.5 2.5 0 000-5C13 3 12 8 12 8z"/>',
    minus: '<path d="M5 12h14"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  };
  const I = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;

  // ---------- The parts of the dialog ----------
  function kindCard(k, on, disabled) {
    const icon = { copy: 'copy', extra: 'box', design: 'shirt', ready: 'star' }[k];
    const soon = SOON.includes(k);
    // (No item in the order can be copied: the card says so instead of opening on nothing.)
    const note = k === 'copy' ? t(disabled ? 'giftDlg.noCopyable' : 'giftDlg.k.copyNote') : k === 'extra' ? t('giftDlg.k.extraNote') : '';
    return `<label class="gift-card gift-kind${soon ? ' soon' : disabled ? ' off' : ''}" data-gift-kind="${esc(k)}"${soon ? ' aria-disabled="true"' : ''}>
      <input type="radio" name="kind" value="${esc(k)}"${on ? ' checked' : ''}${soon || disabled ? ' disabled' : ''}>
      <span class="gift-ico">${I(icon)}</span>
      <span class="gift-card-text"><b>${esc(t(`giftDlg.k.${k}`))}</b>${note ? `<small>${esc(note)}</small>` : ''}${soon ? `<span class="na-tag gift-soon">${esc(t('giftDlg.soon'))}</span>` : ''}</span>
    </label>`;
  }
  /** What an item's card reads as (its product, colour and size): two cards that read the same get their numbers. */
  const cardSays = (it) => { const spec = copySpec(it); return [P().tr(it.productName), spec.text, spec.several ? 1 : 0].join('\u0001'); };
  /** `no`: the item's number in the order, said only when another card reads the same (two mugs: QA #99, G-10). */
  function itemCard(it, on, no = 0) {
    const spec = copySpec(it);
    const pic = it.sides && it.sides[0] && it.sides[0].previewUrl;
    const wait = inReview(it);
    return `<label class="gift-card gift-item${wait ? ' gift-wait' : ''}" data-gift-item="${esc(it.id)}"${wait ? ' data-gift-inreview' : ''}>
      <input type="radio" name="itemId" value="${esc(it.id)}"${on && !wait ? ' checked' : ''}${wait ? ' disabled' : ''}>
      ${pic ? `<img src="${esc(pic)}" alt="" loading="lazy">` : `<span class="gift-ico">${I('gift')}</span>`}
      <span class="gift-card-text"><b><bdi>${esc(P().tr(it.productName))}</bdi></b>${spec.text ? `<small><bdi>${esc(spec.text)}</bdi></small>` : ''}${spec.several ? `<small class="gift-first">${esc(t('giftDlg.firstSize'))}</small>` : ''}${wait ? `<small class="gift-inreview"><span class="na-tag amber">${esc(t('giftDlg.inReview'))}</span> ${esc(t('giftDlg.inReviewHint'))}</small>` : ''}${no ? `<small class="gift-itemno" data-gift-itemno>${esc(t('giftDlg.itemNo', { n: P().num(no) }))}</small>` : ''}</span>
    </label>`;
  }
  function stepper(name, value, { id, piece = true, unit = '' } = {}) {
    return `<div class="gift-step" data-gift-step="${esc(name)}">
      <button type="button" class="btn gift-stepbtn" data-step="-1" aria-label="${esc(t('giftDlg.less'))}">${I('minus')}</button>
      <input type="text" id="${esc(id)}" name="${esc(name)}" value="${esc(value)}" inputmode="${piece ? 'numeric' : 'decimal'}" autocomplete="off" dir="ltr" maxlength="9">
      <button type="button" class="btn gift-stepbtn" data-step="1" aria-label="${esc(t('giftDlg.more'))}">${I('plus')}</button>
      ${unit ? `<span class="gift-unit" data-gift-unit>${esc(unit)}</span>` : ''}
    </div>`;
  }
  function copyHtml(st) {
    const items = (st.order.items || []).filter(copyable);
    const left = (st.order.items || []).some((it) => !copyable(it));
    if (!items.length) return `<p class="na-note" data-gift-nocopy>${esc(t('giftDlg.noCopyable'))}</p>`;
    const id = `gift-q${++seq}`;
    const all = st.order.items || [];
    const same = new Map();
    for (const it of items) same.set(cardSays(it), (same.get(cardSays(it)) || 0) + 1);
    // (Every piece made already: the copy sends the order back to waiting, said here, calmly, before saving. In the
    // copy's own part, so an extra from stock, with nothing to make, never shows it. QA #99, G-10.)
    const remake = allMade(st.order) && !tooLate(st.order) ? `<p class="na-note gift-remake" role="note" data-gift-remake>${I('info')}<span>${esc(t('giftDlg.remake'))}</span></p>` : '';
    return `${remake}<fieldset class="gift-set"><legend>${esc(t('giftDlg.item'))}</legend>
        <div class="gift-cards gift-items" data-gift-items>${items.map((it) => itemCard(it, it.id === st.itemId, same.get(cardSays(it)) > 1 ? all.indexOf(it) + 1 : 0)).join('')}</div>
        ${left ? `<p class="muted small gift-hint" data-gift-notcopyable>${esc(t('giftDlg.notCopyable'))}</p>` : ''}
      </fieldset>
      <div class="gift-qty"><label for="${id}-in">${esc(t('giftDlg.qtyCopy'))} <span class="hint">${esc(t('giftDlg.qtyHint'))}</span></label>${stepper('qtyCopy', st.qtyCopy, { id: `${id}-in` })}</div>`;
  }
  function matCard(m, on) {
    const neg = Number(m.stock) < -1e-9;
    return `<label class="gift-card gift-mat" data-gift-mat="${esc(m.id)}">
      <input type="radio" name="materialId" value="${esc(m.id)}"${on ? ' checked' : ''}>
      <span class="gift-ico">${I('box')}</span>
      <span class="gift-card-text"><b><bdi>${esc(m.name)}</bdi></b><small class="${neg ? 'gift-neg' : ''}" data-gift-left>${esc(leftText(m))}</small></span>
    </label>`;
  }
  /** «من ١ لـ ٢٠»; a returned piece: up to what is left («من ١ لـ ١»). */
  const qtyHintOf = (m, piece) => (!piece ? t('giftDlg.qtyHintDec') : m && readyPiece(m) ? t('giftDlg.qtyHintLeft', { n: P().num(mostOf(m)) }) : t('giftDlg.qtyHint'));
  function extraHtml(st) {
    if (st.mats === null) {
      if (st.matsErr) return `<div class="na-note bad gift-matserr" data-gift-matserr><span>${esc(t('giftDlg.matsFailed'))} ${esc(st.matsErr)}</span> <button type="button" class="btn btn-sm" data-gift-retry>${esc(t('giftDlg.retry'))}</button></div>`;
      return `<p class="muted" data-gift-matsloading>${esc(t('giftDlg.matsLoading'))}</p>`;
    }
    const list = giftable(st.mats);
    if (!list.length) {
      return `<div class="na-note warn gift-nomats" data-gift-nomats><p>${esc(t('giftDlg.noMats'))}</p>${o && o.go ? `<button type="button" class="btn btn-sm" data-gift-gomats>${esc(t('giftDlg.goMats'))}</button>` : ''}</div>`;
    }
    const m = list.find((x) => x.id === st.materialId) || null;
    const piece = !m || m.unit === 'piece';
    const id = `gift-q${++seq}`;
    return `<fieldset class="gift-set"><legend>${esc(t('giftDlg.material'))}</legend>
        <div class="gift-cards gift-mats" data-gift-mats>${list.map((x) => matCard(x, m && x.id === m.id)).join('')}</div>
      </fieldset>
      <div class="gift-qty"><label for="${id}-in">${esc(t('giftDlg.qtyExtra'))} <span class="hint" data-gift-qtyhint>${esc(qtyHintOf(m, piece))}</span></label>${stepper('qtyExtra', st.qtyExtra, { id: `${id}-in`, piece, unit: m ? unitName(m.unit) : '' })}</div>`;
  }
  // (Every text that says when the customer sees the gift follows «مفاجأة»: unticked, the message's hint still said
  // "after delivery". QA #99, G-10.)
  const msgHint = (st) => t(st.surprise ? 'giftDlg.messageHint' : 'giftDlg.messageHintNow');
  /** Under the tick, once it is unticked: the customer sees the gift on their order page straight away. */
  const whenText = (st) => (st.surprise ? '' : t('giftDlg.notSurprise'));
  function formHtml(st) {
    const order = st.order;
    const late = tooLate(order);
    const canCopy = (order.items || []).some(copyable);
    const msgId = `gift-m${++seq}`;
    const surId = `gift-s${++seq}`;
    return `<form class="na-form" novalidate>
      <div class="gift-head"><span class="gift-ico gift-headico">${I('gift')}</span><div><h3 id="${esc(st.titleId)}">${esc(t('giftDlg.title', { no: P().orderNo(order.number) }))}</h3><p class="muted gift-dlg-note">${esc(t('giftDlg.lead'))}</p></div></div>
      ${late ? `<p class="na-note warn" data-gift-late>${esc(t('giftDlg.tooLate'))}</p>` : ''}
      <fieldset class="gift-set gift-kinds"><legend>${esc(t('giftDlg.kind'))}</legend>
        <div class="gift-cards" data-gift-kinds>${['copy', 'extra', ...SOON].map((k) => kindCard(k, st.kind === k, k === 'copy' && !canCopy)).join('')}</div>
      </fieldset>
      <div class="gift-part" data-gift-part="copy"${st.kind === 'copy' ? '' : ' hidden'}>${copyHtml(st)}</div>
      <div class="gift-part" data-gift-part="extra"${st.kind === 'extra' ? '' : ' hidden'}>${extraHtml(st)}</div>
      <label for="${msgId}">${esc(t('giftDlg.message'))}<span class="hint" data-gift-msghint>${esc(msgHint(st))}</span>
        <textarea id="${msgId}" name="message" rows="2" maxlength="${MSG_MAX}" dir="auto" placeholder="${esc(t('giftDlg.messagePh'))}">${esc(st.message)}</textarea>
        <small class="gift-count" data-gift-count aria-live="polite">${esc(t('giftDlg.chars', { n: P().num(st.message.length), max: P().num(MSG_MAX) }))}</small>
      </label>
      <label for="${surId}" class="gift-surprise"><input type="checkbox" id="${surId}" name="surprise"${st.surprise ? ' checked' : ''}> <span>${esc(t('giftDlg.surprise'))}</span></label>
      <p class="muted small gift-hint gift-when" data-gift-when aria-live="polite">${esc(whenText(st))}</p>
      <p class="gift-cost" data-gift-cost data-state="unknown" aria-live="polite">${esc(t('giftDlg.costUnknown'))}</p>
      <p class="na-note bad" data-err role="alert" hidden></p>
      <div class="acts"><button class="btn" type="button" data-close>${esc(t('me.cancel'))}</button><button class="btn btn-primary" type="submit" data-ok${late ? ' disabled' : ''}>${I('gift')}${esc(t('giftDlg.save'))}</button></div>
    </form>`;
  }

  // ---------- Reading, drawing again, the cost line ----------
  function read(st) {
    const f = st.dlg.querySelector('form');
    const kind = f.querySelector('[name="kind"]:checked');
    if (kind && KINDS.includes(kind.value)) st.kind = kind.value;
    const item = f.querySelector('[name="itemId"]:checked');
    if (item) st.itemId = item.value;
    const mat = f.querySelector('[name="materialId"]:checked');
    if (mat) st.materialId = mat.value;
    const qc = f.querySelector('[name="qtyCopy"]');
    if (qc) st.qtyCopy = qc.value;
    const qe = f.querySelector('[name="qtyExtra"]');
    if (qe) st.qtyExtra = qe.value;
    const msg = f.querySelector('[name="message"]');
    if (msg) st.message = msg.value;
    const sur = f.querySelector('[name="surprise"]');
    if (sur) st.surprise = sur.checked;
    return { kind: st.kind, itemId: st.itemId, materialId: st.materialId, qtyCopy: st.qtyCopy, qtyExtra: st.qtyExtra, message: st.message, surprise: st.surprise };
  }
  const ctxOf = (st) => ({ items: st.order.items || [], materials: st.mats || [] });
  /** The extra's part drawn again (the materials came, the material changed: its unit and quantity rule). */
  function drawExtra(st) {
    const box = st.dlg.querySelector('[data-gift-part="extra"]');
    if (!box) return;
    const a = document.activeElement;
    const had = a && box.contains(a) ? (a.name === 'materialId' ? `[name="materialId"][value="${CSS.escape(a.value)}"]` : a.name ? `[name="${CSS.escape(a.name)}"]` : '') : '';
    box.innerHTML = extraHtml(st);
    if (had) { const el = box.querySelector(had); if (el) el.focus(); }
  }
  function drawWhen(st) {
    const hint = st.dlg.querySelector('[data-gift-msghint]');
    if (hint) hint.textContent = msgHint(st);
    const when = st.dlg.querySelector('[data-gift-when]');
    if (when) when.textContent = whenText(st);
  }
  function showPart(st) {
    for (const p of st.dlg.querySelectorAll('[data-gift-part]')) p.hidden = p.dataset.giftPart !== st.kind;
  }
  function setCost(st, state, cost) {
    const el = st.dlg.querySelector('[data-gift-cost]');
    if (!el) return;
    el.dataset.state = state;
    if (state === 'known') el.textContent = t('giftDlg.cost', { cost: money(cost) });
    else if (state === 'unknown') el.textContent = t('giftDlg.costUnknown');
    el.setAttribute('aria-busy', state === 'busy' ? 'true' : 'false');
  }
  /** Ask what the choice costs (after a short pause while typing); an older answer never replaces a newer one. */
  function refreshCost(st, { now = false } = {}) {
    clearTimeout(st.costTimer);
    const url = estimateUrl(st.order.id, read(st), ctxOf(st));
    st.costUrl = url;
    if (!url) return setCost(st, 'unknown');
    if (st.costs.has(url)) { const c = st.costs.get(url); return c == null ? setCost(st, 'unknown') : setCost(st, 'known', c); }
    setCost(st, 'busy');
    // (The same question already on its way: its answer is the one shown.)
    if (st.asking.has(url)) return undefined;
    const ask = async () => {
      if (st.asking.has(url)) return;
      st.asking.add(url);
      let cost = null;
      try {
        const r = await get(url);
        cost = r && typeof r.cost === 'number' && Number.isFinite(r.cost) ? r.cost : null;
        st.costs.set(url, cost);
      } catch (e) {
        cost = null; // (not kept: asked again next time)
      } finally {
        st.asking.delete(url);
      }
      if (cur !== st || st.costUrl !== url) return;
      if (cost == null) setCost(st, 'unknown');
      else setCost(st, 'known', cost);
    };
    if (now) ask();
    else st.costTimer = setTimeout(ask, 250);
  }
  async function loadMats(st) {
    st.mats = null;
    st.matsErr = '';
    drawExtra(st);
    try {
      const r = await get('/api/admin/materials');
      if (cur !== st) return;
      st.mats = (r && r.materials) || [];
      const list = giftable(st.mats);
      if (!list.some((m) => m.id === st.materialId)) st.materialId = list.length === 1 ? list[0].id : '';
    } catch (e) {
      if (cur !== st) return;
      if (e && e.status === 401) { close(st); return; }
      st.matsErr = (e && e.message) || '';
    }
    drawExtra(st);
    refreshCost(st, { now: true });
  }
  function showErr(st, msg, field) {
    const box = st.dlg.querySelector('[data-err]');
    box.textContent = msg || '';
    box.hidden = !msg;
    const f = st.dlg.querySelector('form');
    f.querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid'));
    if (!field) { if (msg && box.scrollIntoView) box.scrollIntoView({ block: 'center' }); return; }
    const el = field === 'kind' || field === 'itemId' || field === 'materialId'
      ? f.querySelector(`[name="${field}"]:checked`) || f.querySelector(`[name="${field}"]:not(:disabled)`)
      : f.querySelector(`[name="${field}"]`);
    if (el) { el.setAttribute('aria-invalid', 'true'); el.focus({ preventScroll: true }); }
    // (Where it can be read: the dialog's foot sits over the end of its body, and a phone's screen ends before it. #274.)
    if (msg && box.scrollIntoView) box.scrollIntoView({ block: 'center' });
  }

  // ---------- Where the keyboard goes back ----------
  /** A selector that finds the opening button again if the order panel was drawn again meanwhile. */
  function keyOf(el) {
    if (!el || !el.getAttribute) return '';
    if (el.id) return `#${CSS.escape(el.id)}`;
    const data = [...el.attributes].filter((a) => a.name.startsWith('data-')).map((a) => `[${a.name}="${CSS.escape(a.value)}"]`).join('');
    return data ? `${el.tagName.toLowerCase()}${data}` : '';
  }
  function focusBack(st) {
    const to = st.from && st.from.isConnected ? st.from : st.fromKey ? [...document.querySelectorAll(st.fromKey)].find((b) => b.offsetParent !== null) : null;
    if (to) to.focus({ preventScroll: true });
  }
  function close(st, { back = true } = {}) {
    if (!st || st.closed) return;
    st.closed = true;
    clearTimeout(st.costTimer);
    try { st.dlg.close(); } catch (e) { /* closed */ }
    st.dlg.remove();
    if (cur === st) cur = null;
    if (back) focusBack(st);
  }

  // ---------- Open ----------
  /** A new dialog's state: the first choices made, nothing typed, «مفاجأة» ticked. */
  function stateFor(order) {
    const first = firstChoice(order);
    return {
      order, from: null, fromKey: '', onDone: null,
      kind: first.kind, itemId: first.itemId, materialId: '',
      qtyCopy: '1', qtyExtra: '1', message: '', surprise: true,
      mats: null, matsErr: '', busy: false, closed: false, saved: false,
      costs: new Map(), asking: new Set(), costUrl: '', costTimer: 0,
      titleId: `gift-t${++seq}`,
    };
  }
  /**
   * The dialog for `order` (the order panel's own object). `from`: the button that opened it (the keyboard goes back
   * there); `onDone(answer)`: called once the gift is saved, with the server's { gift, order }.
   */
  function open(order, { from = null, onDone = null } = {}) {
    if (!o || !order || !order.id || !isMgmt()) return false;
    if (cur) { const f = cur.dlg.querySelector('[data-ok]'); if (f) f.focus(); return false; }
    const st = { ...stateFor(order), from, fromKey: keyOf(from), onDone };
    const dlg = document.createElement('dialog');
    dlg.className = 'gift-dlg';
    dlg.setAttribute('aria-labelledby', st.titleId);
    st.dlg = dlg;
    dlg.innerHTML = formHtml(st);
    document.body.appendChild(dlg);
    cur = st;
    const form = dlg.querySelector('form');
    const okBtn = () => dlg.querySelector('[data-ok]');
    // (Something changed since a problem was said: it no longer stands under the form. Too late stays said.)
    const clearErr = () => { if (!st.late && !dlg.querySelector('[data-err]').hidden) showErr(st, ''); };

    const changed = (e) => {
      if (st.busy) return;
      const name = e.target && e.target.name;
      const before = st.materialId;
      read(st);
      clearErr();
      if (name === 'kind') showPart(st);
      if (name === 'materialId' && st.materialId !== before) drawExtra(st);
      if (name === 'message') {
        const c = dlg.querySelector('[data-gift-count]');
        if (c) c.textContent = t('giftDlg.chars', { n: P().num(st.message.length), max: P().num(MSG_MAX) });
        return; // (the message changes nothing in the cost)
      }
      if (name === 'surprise') { drawWhen(st); return; } // (nothing in the cost either)
      refreshCost(st, { now: e.type === 'change' && name !== 'qtyCopy' && name !== 'qtyExtra' });
    };
    form.addEventListener('input', changed);
    form.addEventListener('change', changed);
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); if (!st.busy) close(st); });
    dlg.addEventListener('click', (e) => {
      if (st.busy) return;
      if (e.target.closest('[data-close]')) { close(st); return; }
      const step = e.target.closest('[data-step]');
      if (step) {
        const box = step.closest('[data-gift-step]');
        const input = box && box.querySelector('input');
        if (!input) return;
        const m = materialOf(st.mats, st.materialId);
        const piece = input.name === 'qtyCopy' || !m || m.unit === 'piece';
        input.value = stepQty(input.value, Number(step.dataset.step), { piece, most: input.name === 'qtyExtra' && m ? mostOf(m) : MAX_PIECES });
        read(st);
        clearErr();
        refreshCost(st);
        return;
      }
      if (e.target.closest('[data-gift-retry]')) { loadMats(st); return; }
      if (e.target.closest('[data-gift-gomats]')) {
        close(st, { back: false });
        if (o.go) o.go('materials');
      }
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      // (A double click, or Enter pressed twice: the first one sends; the rest wait for its answer.)
      if (st.busy || st.saved || st.closed) return;
      if (tooLate(st.order)) { showErr(st, t('giftDlg.tooLate')); return; }
      showErr(st, '');
      const c = checkGift(read(st), ctxOf(st));
      if (c.error) { showErr(st, t(c.error, { n: P().num(c.n || MAX_PIECES) }), c.field); return; }
      st.busy = true;
      const btn = okBtn();
      btn.disabled = true;
      btn.setAttribute('aria-busy', 'true');
      dlg.querySelector('[data-close]').disabled = true;
      let answer;
      try {
        answer = await send(`/api/admin/orders/${encodeURIComponent(st.order.id)}/gifts`, 'POST', c.body);
        st.saved = true;
      } catch (err) {
        st.busy = false;
        btn.disabled = false;
        btn.removeAttribute('aria-busy');
        dlg.querySelector('[data-close]').disabled = false;
        if (err && err.status === 401) { close(st, { back: false }); return; } // (signed out: the sign-in form says why)
        if (pending(err)) { close(st); return; }
        showErr(st, (err && err.message) || t('giftDlg.failed'), fieldOf(err && err.code, c.body.kind));
        if (err && err.code === 'giftTooLate') { st.late = true; btn.disabled = true; }
        // (Unticked or removed meanwhile: the list as it is now.)
        if (err && (err.code === 'notGiftable' || err.code === 'materialNotFound')) loadMats(st);
        return;
      }
      // Saved: the dialog closes, then the caller draws the order again and says it; the keyboard goes back to the
      // button (or the one drawn in its place).
      close(st);
      if (typeof onDone === 'function') {
        try { await onDone(answer); } catch (err) { /* the caller's own */ }
        const a = document.activeElement;
        if (!a || a === document.body) focusBack(st);
      }
    });

    dlg.showModal();
    // The cursor on the first choice to make.
    const start = form.querySelector('[name="kind"]:checked') || form.querySelector('[name="kind"]:not(:disabled)');
    if (start) start.focus();
    loadMats(st);
    refreshCost(st, { now: true });
    return true;
  }

  function init(opts) {
    o = opts || null;
  }
  /** Signing out: an open dialog goes. */
  function reset() {
    if (cur) close(cur, { back: false });
  }

  /** The dialog's HTML for a state (tests: no page needed, only POD). */
  const views = { formHtml: (order, more = {}) => formHtml({ ...stateFor(order), ...more }) };

  return { init, open, reset, canGift, helpers, views };
})();
