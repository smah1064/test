/* Printable invoice for one order: /invoice?id=<orderId>&k=<the order's key> (orders placed before the keys
 * came in open with their id alone), or the team's view from the dashboard: /invoice?id=…&team=<30-minute link>. */
(function () {
  'use strict';

  const { money, esc, t, tr } = POD;
  const params = new URLSearchParams(location.search);
  const orderId = params.get('id') || '';
  const team = /^[A-Za-z0-9_-]{20,600}\.[A-Za-z0-9_-]{43}$/.test(params.get('team') || '') ? params.get('team') : '';
  let key = team ? '' : POD.orderKey(orderId, params.get('k'));
  const content = document.getElementById('content');
  const actions = document.getElementById('inv-actions');
  const FALLBACK_SHOP = { name: { en: 'ebda3', ar: 'إبداع' }, url: null, whatsapp: null, email: null };
  let order = null;
  // Why the order could not be shown (the Error from POD.api: its status, or no connection). Kept as it is, not as a
  // text, so the line under the heading follows the page's language after a switch, like the heading.
  let error = null;

  const round2 = (n) => Math.round(Number(n) * 100) / 100;
  /** A calendar date (no time) in the page's language. */
  const day = (iso) => {
    const d = iso ? new Date(iso) : null;
    // (In Cairo time, as the shop's accounts, coupons and delivery dates: an order at 00:08 in Cairo is on that day.)
    return d && !isNaN(d) ? d.toLocaleDateString(POD.lang === 'ar' ? 'ar-EG' : 'en-GB', { dateStyle: 'long', timeZone: 'Africa/Cairo' }) : '';
  };
  /** A date and time in Cairo, in the page's language (a cancelled order's mark: QA #45). */
  const dayTime = (iso) => {
    const d = iso ? new Date(iso) : null;
    return d && !isNaN(d) ? d.toLocaleString(POD.lang === 'ar' ? 'ar-EG' : 'en-GB', { hourCycle: 'h12', dateStyle: 'long', timeStyle: 'short', timeZone: 'Africa/Cairo' }) : '';
  };
  /** Latin identifiers (order numbers, links, phone numbers) keep their direction inside Arabic text. */
  const ltr = (s) => `<bdi dir="ltr">${esc(s)}</bdi>`;
  /** Between the parts of a line ("Black · XL · front"): the Arabic comma in Arabic, where "·" next to ١٢٣ looks like the zero ٠. */
  const SEP = () => (POD.lang === 'ar' ? '، ' : ' · ');

  function shopOf(o) {
    const s = o.shop || {};
    return {
      name: s.name && tr(s.name) ? s.name : FALLBACK_SHOP.name,
      url: s.url || null,
      whatsapp: s.whatsapp || null,
      email: s.email || null,
    };
  }
  function invoiceNumber(o) {
    return (o.invoice && o.invoice.number) || 'INV-' + o.number;
  }

  // Styles for the colour/size sub-rows (this page's own styles live in invoice.html).
  if (!document.querySelector('link[href="/css/quantities.css"]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/css/quantities.css';
    document.head.appendChild(link);
  }
  /** Arabic counts: 1, 2, 3–10 (plural), 11+ (singular), as elsewhere in the shop. */
  const countKey = (n) => (n === 1 ? 'one' : n === 2 ? 'two' : n % 100 >= 3 && n % 100 <= 10 ? 'few' : 'many');
  const copiesText = (n, price) => t(n === 2 || countKey(n) === 'few' ? `invoice.copies.${countKey(n)}` : 'invoice.copies', { n: POD.num(n), price });
  const namesText = (n) => t(n === 2 || countKey(n) === 'few' ? `invoice.qty.names.${countKey(n)}` : 'invoice.qty.names', { n: POD.num(n) });
  /** Packs (100 cards × 2 + 1000 cards): their copies, else null (see POD.packCopies). */
  const packCopies = (lines) => (POD.packCopies ? POD.packCopies(lines) : null);
  const piecesText = (n) => t('invoice.qty.' + (n === 1 ? 'one' : n === 2 ? 'two' : n % 100 >= 3 && n % 100 <= 10 ? 'few' : 'many'), { n: POD.num(n) });
  /** The colour/size lines of an item ordered in several colours or sizes (sorted by colour). */
  function qtyLines(item) {
    const lines = Array.isArray(item.quantities) ? item.quantities.filter((l) => l && Number(l.qty) > 0) : [];
    const order = [];
    for (const l of lines) {
      const key = (l.color && (l.color.id || tr(l.color.name))) || '';
      if (!order.includes(key)) order.push(key);
    }
    const keyOf = (l) => order.indexOf((l.color && (l.color.id || tr(l.color.name))) || '');
    return lines.map((l, k) => ({ l, k })).sort((a, b) => keyOf(a.l) - keyOf(b.l) || a.k - b.k).map((x) => x.l);
  }

  // Gifts from ebda3 (owner's design, 29 Nov: screen 3b): js/i18n-gifts.js, when the page loads it.
  const G = () => (typeof window !== 'undefined' && window.PODGifts) || null;
  /** A free gift item (another copy of an item, price 0): «هدية من إبداع: <name>», «مجانًا» as its amount. */
  const giftItem = (item) => Boolean(G() && G().isGift(item));

  // ---------- #340 (part 7): an item with finishes ----------
  /** A folder on the real black card: made, not printed (no sides text). */
  const blackCard = (item) => Boolean(item && item.color && item.color.id === 'blackcard');
  /**
   * The finishes of an item as priced at checkout ([{ pass, name, price }]) and the paper and pack's own amount: the item's
   * total minus the finishes, so the sub-rows add up to the item's row. null without finishes (or for a gift).
   */
  function finishSplit(item) {
    const lines = Array.isArray(item.finishes) ? item.finishes.filter((l) => l && l.pass) : [];
    if (!lines.length || giftItem(item)) return null;
    const total = round2(lines.reduce((n, l) => n + (Number(l.price) || 0), 0));
    return { lines, total, base: round2(Number(item.price) - total) };
  }
  /** The one finish mark (the «editor» chat's script, when the page has it) and the pass's full name, the name wrapping under itself. */
  function finishName(l) {
    const M = window.POD_FINISH_MARK;
    let mark = '';
    try { mark = M && M.html ? M.html(l.pass, POD.lang) : ''; } catch (e) { mark = ''; }
    return `${mark}<span class="fin-name">${esc(tr(l.name) || l.pass)}</span>`;
  }
  /** One sub-row per finish, every finish (a bill is never folded), each with its amount. `last`: the item's last row. */
  function finishRows(fin, last = true) {
    return fin.lines.map((l, k) => `
      <tr class="inv-sub inv-fin${last && k === fin.lines.length - 1 ? ' last' : ''}" data-inv-finish="${esc(l.pass)}">
        <td class="n"></td>
        <td><div class="qty-sub-item inv-fin-name">${finishName(l)}</div></td>
        <td class="num opt"></td>
        <td class="num opt"></td>
        <td class="num">${esc(money(Number(l.price) || 0))}</td>
      </tr>`).join('');
  }
  /** The small heading row «التشطيبات» between the pack lines and the finishes (several pack lines). */
  const finishHead = () => `
      <tr class="inv-sub inv-fin-head" data-inv-finish-head>
        <td class="n"></td>
        <td colspan="4"><div class="qty-sub-item"><b>${esc(t('fin.p.invHead'))}</b></div></td>
      </tr>`;
  /** One pack line with finishes: the item with its total in bold; the paper and pack with its amount; then each finish. */
  function finishItemRows(item, i, fin, copies, sides, color, size) {
    const paper = [color && tr(color.name), size && tr(size.label)].filter(Boolean).join(SEP());
    return `
      <tr class="qty-has-sub" data-inv-fin-item>
        <td class="n">${esc(POD.num(i + 1))}</td>
        <td>
          <div class="prod">${esc(tr(item.productName))}</div>
          ${sides ? `<div class="desc">${esc(sides)}</div>` : ''}
        </td>
        <td class="num opt">${esc(POD.num(copies))}</td>
        <td class="num opt"></td>
        <td class="num"><strong>${esc(money(item.price))}</strong></td>
      </tr>
      <tr class="inv-sub" data-inv-fin-paper>
        <td class="n"></td>
        <td><div class="qty-sub-item inv-fin-name">${color && color.hex ? `<span class="qty-dot" style="background:${esc(color.hex)}"></span>` : ''}<span class="inv-fin-text">${esc(paper)}</span></div></td>
        <td class="num opt">${esc(POD.num(copies))}</td>
        <td class="num opt"></td>
        <td class="num">${esc(money(fin.base))}</td>
      </tr>${finishRows(fin)}`;
  }

  function itemRow(item, i) {
    const lines = qtyLines(item);
    const gift = giftItem(item);
    // (A gift copy of 2 carries one quantity line × 2 and no copies.)
    const copies = gift ? G().pieces(item) : Math.max(1, Number(item.copies) || lines.reduce((n, l) => n + Number(l.qty), 0) || 1);
    // A plain item (sold unprinted) has no print side (QA 28 Nov); nor has a folder on the black card (#340: nothing printed on it).
    const sides = item.kind === 'blank' || blackCard(item) ? '' : POD.sidesText(item.sides);
    const fin = finishSplit(item);
    if (lines.length > 1) return mixedRows(item, i, lines, copies, sides, fin);
    if (fin) {
      const one = lines[0];
      return finishItemRows(item, i, fin, copies, sides, one && one.color ? one.color : item.color, one && one.size ? one.size : item.size);
    }
    const unit = item.unitPrice != null ? Number(item.unitPrice) : round2(Number(item.price) / copies);
    const one = lines[0];
    const color = one && one.color ? one.color : item.color;
    const size = one && one.size ? one.size : item.size;
    const desc = [color && tr(color.name), size && tr(size.label), sides].filter(Boolean).join(SEP());
    if (gift) {
      return `
      <tr class="inv-gift" data-inv-gift>
        <td class="n">${esc(POD.num(i + 1))}</td>
        <td>
          <div class="prod">${G().invoiceItemName(item)}</div>
          ${desc ? `<div class="desc">${esc(desc)}</div>` : ''}
          ${copies > 1 ? `<div class="copies">${esc(piecesText(copies))}</div>` : ''}
        </td>
        <td class="num opt">${esc(POD.num(copies))}</td>
        <td class="num opt"></td>
        <td class="num">${G().freeHtml()}</td>
      </tr>`;
    }
    return `
      <tr>
        <td class="n">${esc(POD.num(i + 1))}</td>
        <td>
          <div class="prod">${esc(tr(item.productName))}</div>
          ${desc ? `<div class="desc">${esc(desc)}</div>` : ''}
          ${copies > 1 ? `<div class="copies">${esc(packCopies(lines) != null ? POD.plural(POD.packWord(lines), packCopies(lines)) : (one || item.kind === 'blank') && !item.merge ? t('invoice.qty.same', { pieces: piecesText(copies), price: money(unit) }) : copiesText(copies, money(unit)))}</div>` : ''}
        </td>
        <td class="num opt">${esc(POD.num(copies))}</td>
        <td class="num opt">${esc(money(unit))}</td>
        <td class="num">${esc(money(item.price))}</td>
      </tr>`;
  }

  /** One artwork in several colours/sizes: the item with its total, then one sub-row per colour · size. */
  function mixedRows(item, i, lines, copies, sides, fin = null) {
    const units = new Set(lines.map((l) => (l.unitPrice != null ? Number(l.unitPrice) : null)));
    const same = units.size === 1 && !units.has(null);
    // One price for every piece: show it on the item; otherwise each line carries its own (bigger sizes cost more).
    // (item.unitPrice may be an average of the lines, so it is not used here.)
    const unit = same ? [...units][0] : null;
    const lineUnit = (l) => (l.unitPrice != null ? Number(l.unitPrice) : round2(Number(item.price) / copies));
    const names = item.merge && item.merge.count > 1 ? namesText(item.merge.count) : '';
    const desc = [sides, names].filter(Boolean).join(SEP());
    // (A gift: its name as a gift line, «مجانًا», and no prices on its colour/size lines.)
    const gift = giftItem(item);
    // Packs whose own prices add up to more than the item costs (400 cards as 300 + 100 never cost more than the
    // pack of 500): the difference has its own line, so the lines under the item add up to its total. And packs of
    // one colour are not "in different colours/sizes" (QA #105).
    const packs = packCopies(lines) != null;
    // (#340: with finishes, the packs add up to the item's total without them; the finishes follow under their heading.)
    const saving = packs && !gift ? round2(lines.reduce((n, l) => n + lineUnit(l) * Number(l.qty), 0) - (fin ? fin.base : Number(item.price))) : 0;
    const oneColour = new Set(lines.map((l) => (l.color && l.color.id) || '')).size === 1;
    const head = `
      <tr class="qty-has-sub${gift ? ' inv-gift' : ''}"${gift ? ' data-inv-gift' : ''}>
        <td class="n">${esc(POD.num(i + 1))}</td>
        <td>
          <div class="prod">${gift ? G().invoiceItemName(item) : esc(tr(item.productName))}</div>
          ${desc ? `<div class="desc">${esc(desc)}</div>` : ''}
          <div class="copies">${esc(t(packs && oneColour ? 'invoice.qty.packs' : 'invoice.qty.mixed', { pieces: packs ? POD.plural(POD.packWord(lines), packCopies(lines)) : piecesText(copies) }))}</div>
        </td>
        <td class="num opt">${esc(POD.num(copies))}</td>
        <td class="num opt">${unit != null && !gift ? esc(money(unit)) : ''}</td>
        <td class="num">${gift ? G().freeHtml() : `<strong>${esc(money(item.price))}</strong>`}</td>
      </tr>`;
    return head + lines.map((l, k) => {
      const u = lineUnit(l);
      const label = [l.color && tr(l.color.name), l.size && tr(l.size.label)].filter(Boolean).join(SEP());
      return `
      <tr class="inv-sub ${k === lines.length - 1 && !(saving > 0.004) && !fin ? 'last' : ''}">
        <td class="n"></td>
        <td><div class="qty-sub-item">${l.color && l.color.hex ? `<span class="qty-dot" style="background:${esc(l.color.hex)}"></span>` : ''}<span>${esc(label)}</span><span class="qty-sub-ph">${esc(gift ? `× ${POD.num(Number(l.qty))}` : t('invoice.qty.line', { n: POD.num(Number(l.qty)), price: money(u) }))}</span></div></td>
        <td class="num opt">${esc(POD.num(Number(l.qty)))}</td>
        <td class="num opt">${gift ? '' : esc(money(u))}</td>
        <td class="num">${gift ? '' : esc(money(round2(u * Number(l.qty))))}</td>
      </tr>`;
    }).join('') + (saving > 0.004 ? `
      <tr class="inv-sub${fin ? '' : ' last'}" data-inv-pack-saving>
        <td class="n"></td>
        <td><div class="qty-sub-item"><span>${esc(t('invoice.qty.packSaving'))}</span></div></td>
        <td class="num opt"></td>
        <td class="num opt"></td>
        <td class="num">${esc(`−${money(saving)}`)}</td>
      </tr>` : '') + (fin ? finishHead() + finishRows(fin) : '');
  }

  /** A plain extra from ebda3 (sticker pack, keychain…): «هدية من إبداع: <name> × <qty>», «مجانًا» as its amount. */
  function extraRow(x, i) {
    return `
      <tr class="inv-gift" data-inv-gift-extra>
        <td class="n">${esc(POD.num(i + 1))}</td>
        <td><div class="prod">${G().invoiceExtraName(x)}</div></td>
        <td class="num opt">${esc(G().invoiceQty(x))}</td>
        <td class="num opt"></td>
        <td class="num">${G().freeHtml()}</td>
      </tr>`;
  }

  /** The line under "Order not found": none for a link to no order (the heading says it all), else what went wrong. */
  const errorText = (e) => (e.status === 404 ? '' : e.network ? t('msg.network') : e.message);

  function render() {
    if (error) {
      actions.hidden = true;
      document.title = t('invoice.pageTitle');
      const why = errorText(error);
      const title = error.code === 'orderLinkNeeded' ? 'invoice.linkNeededTitle' : team && error.status === 401 ? 'invoice.teamOverTitle' : 'order.notFound';
      content.innerHTML = `<div class="card empty" style="margin-top:32px"><h2>${esc(t(title))}</h2>${why ? `<p class="muted">${esc(why)}</p>` : ''}<a class="btn" href="${team ? '/admin' : '/'}">${esc(t(team ? 'team.toAdmin' : 'order.back'))}</a></div>`;
      return;
    }
    if (order.team && !order.team.amounts) {
      // (The dashboard offers the invoice only to people allowed amounts; a role changed since lands here.)
      actions.hidden = true;
      content.innerHTML = `<div class="card empty" style="margin-top:32px"><h2>${esc(t('invoice.title'))}</h2><p class="muted">${esc(t('invoice.noAmounts'))}</p></div>`;
      return;
    }
    const o = order;
    const shop = shopOf(o);
    const inv = invoiceNumber(o);
    const comma = POD.lang === 'ar' ? '، ' : ', ';
    const c = o.customer || {};
    // What the customer typed (their name, their city) reads in its own direction but stays on the
    // column's side (<bdi>, not dir="auto" on the paragraph, which moved an English name to the left
    // of the Arabic invoice). Returned escaped.
    const place = [c.city && `<bdi>${esc(c.city)}</bdi>`, esc(tr(c.governorate))].filter(Boolean).join(esc(comma));
    const paid = Boolean(o.payment && o.payment.status === 'paid');
    // Cancelled (QA #45): marked at the top, nothing left to pay, any refund shown, and no "made just for you".
    const cancelled = o.cancelled ? o.cancelled : null;
    // (Paid in advance, the only way: "Payment in advance · InstaPay", never the stored word. QA #24.)
    const way = o.payment && ['wallet', 'instapay', 'transfer', 'credit', 'online'].includes(o.payment.method) ? t('pay.way.' + o.payment.method) : '';
    const method = way ? `${t('invoice.methodPrepay')} · ${way}` : t('invoice.methodPrepay');
    const site = shop.url ? shop.url.replace(/^https?:\/\//, '').replace(/\/$/, '') : '';
    const contacts = [
      site && `<li><span>${esc(t('invoice.website'))}:</span> ${ltr(site)}</li>`,
      shop.whatsapp && `<li><span>${esc(t('invoice.whatsapp'))}:</span> ${ltr('+' + String(shop.whatsapp).replace(/^\+/, ''))}</li>`,
      shop.email && `<li><span>${esc(t('invoice.email'))}:</span> ${ltr(shop.email)}</li>`,
    ].filter(Boolean).join('');

    document.title = t('invoice.docTitle', { n: inv });
    document.getElementById('inv-back').href = team ? `/order?id=${encodeURIComponent(o.id || orderId)}&team=${encodeURIComponent(team)}` : POD.orderPath('order', o.id || orderId, key);
    actions.hidden = false;

    content.innerHTML = `
      <article class="card invoice${cancelled ? ' is-cancelled' : ''}" id="invoice">
        ${cancelled ? `<p class="inv-cancelled" role="note" data-inv-cancelled><strong>${esc(t('invoice.cancelledMark'))}</strong>${cancelled.at ? ` <span>${esc(t('invoice.cancelledOn', { date: dayTime(cancelled.at) }))}</span>` : ''}</p>` : ''}
        <header class="inv-head">
          <div class="inv-shop">
            <div class="inv-brand"><img class="inv-logo" src="/img/logo-${POD.lang === 'ar' ? 'ar' : 'en'}-header.svg" alt="${esc(tr(shop.name))}"></div>
            ${contacts ? `<ul class="inv-contact">${contacts}</ul>` : ''}
          </div>
          <div class="inv-title">
            <h1>${esc(t('invoice.title'))}</h1>
            <dl class="inv-meta">
              <dt>${esc(t('invoice.number'))}</dt><dd>${ltr(inv)}</dd>
              <dt>${esc(t('invoice.issued'))}</dt><dd>${esc(day((o.invoice && o.invoice.issuedAt) || o.createdAt))}</dd>
              <dt>${esc(t('invoice.order'))}</dt><dd>${ltr(POD.orderNo(o.number))}</dd>
              <dt>${esc(t('invoice.orderDate'))}</dt><dd>${esc(day(o.createdAt))}</dd>
            </dl>
          </div>
        </header>

        <section class="inv-parties">
          <div>
            <h2>${esc(t('invoice.billTo'))}</h2>
            <p class="who"><bdi>${esc(c.name || '')}</bdi></p>
            ${place ? `<p>${place}</p>` : ''}
          </div>
          <div>
            <h2>${esc(t('invoice.payment'))}</h2>
            <p>${esc(method)}</p>
            <span class="inv-pay-status ${cancelled ? 'cancelled' : paid ? 'paid' : 'pending'}">${esc(t(cancelled ? 'invoice.cancelledMark' : paid ? 'invoice.paid' : 'invoice.unpaid'))}</span>
          </div>
        </section>

        <div class="inv-table-wrap">
          <table class="inv-table">
            <thead>
              <tr>
                <th class="n">#</th>
                <th>${esc(t('invoice.colItem'))}</th>
                <th class="num opt">${esc(t('invoice.colQty'))}</th>
                <th class="num opt">${esc(t('invoice.colUnit'))}</th>
                <th class="num">${esc(t('invoice.colAmount'))}</th>
              </tr>
            </thead>
            <tbody>${(o.items || []).map(itemRow).join('')}${G() ? G().extras(o).map((x, k) => extraRow(x, (o.items || []).length + k)).join('') : ''}</tbody>
          </table>
        </div>

        <div class="inv-bottom">
          <p class="inv-note">${esc(t('invoice.currency'))}</p>
          <div class="inv-totals">
            <div class="line"><span>${esc(t('checkout.subtotal'))}</span><span>${esc(money(o.subtotal))}</span></div>
            ${o.discount || o.coupon ? `<div class="line"><span>${esc(t('coupon.discount'))}${o.coupon ? ` (${ltr(o.coupon)})` : ''}</span><span>${o.discount ? esc(money(-o.discount)) : esc(t('coupon.freeShipping'))}</span></div>` : ''}
            ${(() => {
              // Express: the shipping and the express fee on their own lines (as in the cart and the order page).
              const fee = o.delivery && o.delivery.speed === 'express' ? Number(o.delivery.fee) || 0 : 0;
              const ship = Math.max(0, (Number(o.shipping) || 0) - fee);
              return `<div class="line"><span>${esc(t('checkout.shipping'))}</span><span>${ship ? esc(money(ship)) : esc(t('free'))}</span></div>`
                + (fee ? `<div class="line"><span>${esc(t('delivery.expressFee'))}</span><span>${esc(money(fee))}</span></div>` : '');
            })()}
            <div class="line total"><span>${esc(t('checkout.total'))}</span><span>${esc(money(o.total))}</span></div>
            ${o.refunded > 0 ? `<div class="line" data-inv-refunded><span>${esc(t('invoice.refunded'))}</span><span>${esc(money(-o.refunded))}</span></div>` : ''}
            ${cancelled ? `<div class="line due" data-inv-nothing><span>${esc(t('invoice.nothingToPay'))}</span><span></span></div>` : !paid ? `<div class="line due"><span>${esc(t('invoice.amountDue'))}</span><span>${esc(money(o.total))}</span></div>` : ''}
          </div>
        </div>

        <p class="inv-thanks">${esc(cancelled ? t('invoice.cancelledLine') : POD.tMade('invoice.thanks', {}, (o.items || []).some((it) => POD.isMade(it))))}</p>
        <p class="inv-foot">${esc(tr(shop.name))}${site ? ` · ${ltr(site)}` : ''}</p>
      </article>`;
  }

  async function load() {
    try {
      order = team
        ? await POD.api('/api/orders/' + encodeURIComponent(orderId) + '/team', { headers: { 'x-team-view': team } })
        : await POD.api('/api/orders/' + encodeURIComponent(orderId), { headers: POD.orderHeaders(key) });
      if (!team && order.key) key = order.key;
      // The ways to pay (paid in advance only).
      if (order.shop) POD.payment.set(order.shop.payment);
      error = null;
    } catch (e) {
      error = e;
    }
    render();
  }

  document.getElementById('inv-print').addEventListener('click', () => window.print());
  // (The site's own message about a failure comes in the language it was asked in: asked again in the new one.)
  document.addEventListener('pod:langchange', () => {
    if (error && error.status && error.status !== 404) load();
    else if (order || error) render();
  });
  load();
})();
