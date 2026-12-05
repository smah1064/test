/* Strings for the free gifts Management adds to an order before it ships (owner's design, 29 Nov: "3a. The customer:
 * a surprise after delivery" and "3b. The invoice line"): the order page's «هدية من إبداع» card, the «هدية» tag and
 * «مجانًا» in the items list, and the invoice's gift lines. [English, Arabic]. Loaded after /js/i18n-help.js (the
 * order page) or /js/i18n-invoice.js (the invoice), before common.js.
 * Also holds the small helpers both pages share (PODGifts: they only use POD when called).
 * The server's side (src/app.js publicOrder): `items` (a gift item has `gift: { message }`), `extras`
 * ([{ id, name, unit, qty, message }]) and `gifts` ({ count, messages } or null), the visible ones only: a surprise
 * stays out until the order is delivered. The totals never change. */
(function () {
  'use strict';
  const S = window.POD_STRINGS || (window.POD_STRINGS = {});
  Object.assign(S, {
    // The order page: the card near the top, and each gift item in the items list.
    'gift.title': ['A gift from ebda3', 'هدية من إبداع'],
    // (QA #328: two gifts or more.)
    'gift.titleMany': ['Gifts from ebda3', 'هدايا من إبداع'],
    'gift.tag': ['Gift', 'هدية'],
    'gift.free': ['Free', 'مجانًا'],
    'gift.quote': ['“{text}”', '«{text}»'],
    // "Order again": under a gift line while it is ticked (ordering it again means buying it. QA #91).
    'gift.reorderNote': ['The gift is charged at its price', 'الهدية هتتحسب بسعرها'],
    // The invoice: a line per gift, «مجانًا» as its amount.
    'gift.invoiceLine': ['Gift from ebda3: {name}', 'هدية من إبداع: {name}'],
    'gift.invoiceExtra': ['Gift from ebda3: {name} × {qty}', 'هدية من إبداع: {name} × {qty}'],
    // A plain extra's quantity, in its unit (the dashboard's units: js/i18n-admin-finance.js 'fin.unit.*').
    'gift.unit.piece.one': ['1 piece', 'قطعة واحدة'],
    'gift.unit.piece.two': ['2 pieces', 'قطعتين'],
    'gift.unit.piece.few': ['{n} pieces', '{n} قطع'],
    'gift.unit.piece.many': ['{n} pieces', '{n} قطعة'],
    'gift.unit.sheet.one': ['1 sheet', 'ورقة واحدة'],
    'gift.unit.sheet.two': ['2 sheets', 'ورقتين'],
    'gift.unit.sheet.few': ['{n} sheets', '{n} ورقات'],
    'gift.unit.sheet.many': ['{n} sheets', '{n} ورقة'],
    'gift.unit.meter.one': ['1 metre', 'متر واحد'],
    'gift.unit.meter.two': ['2 metres', 'مترين'],
    'gift.unit.meter.few': ['{n} metres', '{n} متر'],
    'gift.unit.meter.many': ['{n} metres', '{n} متر'],
    'gift.unit.sqm.one': ['1 square metre', 'متر مربع واحد'],
    'gift.unit.sqm.two': ['2 square metres', '٢ متر مربع'],
    'gift.unit.sqm.few': ['{n} square metres', '{n} متر مربع'],
    'gift.unit.sqm.many': ['{n} square metres', '{n} متر مربع'],
    'gift.unit.kg.one': ['1 kilo', 'كيلو واحد'],
    'gift.unit.kg.two': ['2 kilos', '٢ كيلو'],
    'gift.unit.kg.few': ['{n} kilos', '{n} كيلو'],
    'gift.unit.kg.many': ['{n} kilos', '{n} كيلو'],
    'gift.unit.liter.one': ['1 litre', 'لتر واحد'],
    'gift.unit.liter.two': ['2 litres', 'لترين'],
    'gift.unit.liter.few': ['{n} litres', '{n} لتر'],
    'gift.unit.liter.many': ['{n} litres', '{n} لتر'],
    'gift.unit.roll.one': ['1 roll', 'رول واحد'],
    'gift.unit.roll.two': ['2 rolls', '٢ رول'],
    'gift.unit.roll.few': ['{n} rolls', '{n} رول'],
    'gift.unit.roll.many': ['{n} rolls', '{n} رول'],
    'gift.unit.pack.one': ['1 pack', 'باكو واحد'],
    'gift.unit.pack.two': ['2 packs', '٢ باكو'],
    'gift.unit.pack.few': ['{n} packs', '{n} باكو'],
    'gift.unit.pack.many': ['{n} packs', '{n} باكو'],
  });

  const UNITS = ['piece', 'sheet', 'meter', 'sqm', 'kg', 'liter', 'roll', 'pack'];
  // (Inline stroke icons, no emoji: a wrapped gift for the card, a small box for a plain extra.)
  const ICONS = {
    gift: '<rect x="3" y="9" width="18" height="12" rx="1.5"/><path d="M3 13h18M12 9v12"/><path d="M12 9c-2-4-6-4-6-1.5S9 9 12 9zM12 9c2-4 6-4 6-1.5S15 9 12 9z"/>',
    extra: '<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  };
  const svg = (name, size) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

  // ---------- What the customer may see ----------
  /** A gift item (another copy of an item, price 0): the server sends `gift: { message }` on it, else null. */
  const isGift = (item) => Boolean(item && item.gift && typeof item.gift === 'object');
  /** The plain extras (sticker pack, keychain…) the customer may see; [] when none. */
  const extras = (o) => (o && Array.isArray(o.extras) ? o.extras.filter((x) => x && x.name != null && Number(x.qty) > 0) : []);
  /** Every gift the customer may see: { items, extras }. */
  const visible = (o) => ({ items: (o && Array.isArray(o.items) ? o.items : []).filter(isGift), extras: extras(o) });
  const has = (o) => { const v = visible(o); return v.items.length + v.extras.length > 0; };
  /** Management's messages, each once (the server's list first, then any on a gift). */
  function messages(o) {
    const v = visible(o);
    const all = [...((o && o.gifts && Array.isArray(o.gifts.messages)) ? o.gifts.messages : []), ...v.items.map((it) => it.gift.message), ...v.extras.map((x) => x.message)];
    return [...new Set(all.map((m) => String(m == null ? '' : m).trim()).filter(Boolean))];
  }
  /** A gift item's pieces: its quantity lines when it has them (a copy of 2 has one line × 2), else its copies. */
  function pieces(item) {
    const lines = Array.isArray(item.quantities) ? item.quantities.filter((l) => l && Number(l.qty) > 0) : [];
    const sum = lines.reduce((n, l) => n + Number(l.qty), 0);
    return Math.max(1, sum || Number(item.copies) || 1);
  }
  /** A plain extra's quantity in its unit: "1 piece", «٣ قطع», «مترين»; an unknown unit: the number alone. */
  function qtyText(x) {
    const P = window.POD;
    const n = Number(x.qty) || 0;
    return UNITS.includes(x.unit) ? P.plural(`gift.unit.${x.unit}`, n) : P.num(n);
  }
  /** On the invoice line, after "×": pieces as a count («× ٢»), other units with their word («× مترين»). */
  const invoiceQty = (x) => (x.unit === 'piece' || !UNITS.includes(x.unit) ? window.POD.num(Number(x.qty) || 0) : qtyText(x));

  // ---------- HTML (every server text escaped) ----------
  /** `key`'s words with `name` (a customer- or Management-typed text) in its own direction, escaped. */
  function withName(key, params, name) {
    const { t, esc } = window.POD;
    return esc(t(key, { ...params, name: '⁣' })).replace('⁣', () => `<bdi>${esc(name)}</bdi>`);
  }
  const freeHtml = () => `<span class="gift-free">${window.POD.esc(window.POD.t('gift.free'))}</span>`;
  const tagHtml = () => `<span class="gift-tag">${window.POD.esc(window.POD.t('gift.tag'))}</span>`;
  /** Under a gift item's name: its colour and size, then its pieces when more than one. Plain text. */
  function itemMore(item) {
    const P = window.POD;
    const A = window.PODAftercare;
    const parts = [];
    if (item.color && item.color.name) parts.push(P.tr(item.color.name));
    if (item.size && item.size.label) parts.push(P.tr(item.size.label));
    const n = pieces(item);
    if (n > 1) parts.push(A ? A.piecesText(n) : P.plural('gift.unit.piece', n));
    return parts.filter(Boolean).join(P.sep());
  }
  /** The order page's «هدية من إبداع» card: the messages in quotes, each once; each gift with «مجانًا». '' when none
   *  (or the order was cancelled: nothing will be sent). */
  function cardHtml(o) {
    const { t, tr, esc } = window.POD;
    if (!o || o.cancelled) return '';
    const v = visible(o);
    if (!v.items.length && !v.extras.length) return '';
    const quote = (m) => esc(t('gift.quote', { text: '⁣' })).replace('⁣', () => `<bdi>${esc(m)}</bdi>`);
    const row = (pic, name, more) => `
          <li class="gift-row">${pic}<span class="gift-row-text"><strong>${esc(name)}</strong>${more ? `<span class="gift-row-more">${esc(more)}</span>` : ''}</span>${freeHtml()}</li>`;
    const itemPic = (item) => {
      const url = item.sides && item.sides[0] && item.sides[0].previewUrl;
      return typeof url === 'string' && url ? `<img class="gift-pic" src="${esc(url)}" alt="" loading="lazy">` : `<span class="gift-pic gift-pic-ico">${svg('extra', 24)}</span>`;
    };
    return `
      <section class="card gift-card" aria-labelledby="gift-h" data-gift-card>
        <h2 id="gift-h"><span class="gift-ico">${svg('gift', 24)}</span><span>${esc(t(v.items.length + v.extras.length > 1 ? 'gift.titleMany' : 'gift.title'))}</span></h2>
        ${messages(o).map((m) => `<p class="gift-msg">${quote(m)}</p>`).join('')}
        <ul class="gift-list">${v.items.map((it) => row(itemPic(it), tr(it.productName), itemMore(it))).join('')}${v.extras.map((x) => row(`<span class="gift-pic gift-pic-ico">${svg('extra', 24)}</span>`, tr(x.name), qtyText(x))).join('')}
        </ul>
      </section>`;
  }
  /** The invoice: «هدية من إبداع: <name>» for a gift item (escaped HTML). */
  const invoiceItemName = (item) => withName('gift.invoiceLine', {}, window.POD.tr(item.productName));
  /** The invoice: «هدية من إبداع: <name> × <qty>» for a plain extra (escaped HTML). «× <qty>» is one piece that never
   *  breaks in two («×» on one row, the number on the next), and shows only where the invoice has no quantity column
   *  (a phone: css/gifts.css), so the quantity is said once (QA #99, G-8). */
  function invoiceExtraName(x) {
    const { t, tr, esc } = window.POD;
    const NAME = '\u2063';
    const QTY = '\u2064';
    const html = esc(t('gift.invoiceExtra', { name: NAME, qty: QTY }));
    const at = html.indexOf(NAME) + 1;
    const tail = html.slice(at).trim().replace(QTY, () => esc(invoiceQty(x)));
    return `${html.slice(0, at).replace(NAME, () => `<bdi>${esc(tr(x.name))}</bdi>`)} <span class="inv-gift-x">${tail}</span>`;
  }

  window.PODGifts = { UNITS, isGift, extras, visible, has, messages, pieces, qtyText, invoiceQty, freeHtml, tagHtml, itemMore, cardHtml, invoiceItemName, invoiceExtraName };
})();
