'use strict';

/*
 * Order notifications.
 *   - Admin: a WhatsApp message (CallMeBot, free, to the admin's own number)
 *     and an email (Brevo).
 *   - Customer: a confirmation email (Brevo) when they gave an email address.
 *     (Their WhatsApp confirmation is a button on the order page that opens a
 *     chat with the shop's number; see SHOP_WHATSAPP.)
 * Every channel is optional and switched on by its environment variables.
 * Sending never blocks or fails an order: results are recorded on it.
 */
const { GOVERNORATES } = require('./egypt');
const { getProduct } = require('./products');
const { arabicDigits } = require('./i18n');

const env = (k) => (process.env[k] || '').trim();
const config = () => ({
  brevoKey: env('BREVO_API_KEY'),
  brevoUrl: env('BREVO_API_URL') || 'https://api.brevo.com/v3/smtp/email',
  mailFrom: env('MAIL_FROM'),
  mailFromName: env('MAIL_FROM_NAME') || 'ebda3',
  adminEmail: env('ADMIN_EMAIL'),
  adminLang: env('ADMIN_LANG') === 'en' ? 'en' : 'ar',
  callmebotPhone: env('CALLMEBOT_PHONE'),
  callmebotKey: env('CALLMEBOT_APIKEY'),
  callmebotUrl: env('CALLMEBOT_URL') || 'https://api.callmebot.com/whatsapp.php',
  shopWhatsApp: env('SHOP_WHATSAPP').replace(/[^\d]/g, ''),
  siteUrl: env('SITE_URL').replace(/\/+$/, ''),
});

/** Which channels are set up (for the admin dashboard). */
function status() {
  const c = config();
  const email = Boolean(c.brevoKey && c.mailFrom);
  return {
    adminWhatsApp: Boolean(c.callmebotPhone && c.callmebotKey),
    adminEmail: email && Boolean(c.adminEmail),
    customerEmail: email,
    customerWhatsAppButton: Boolean(c.shopWhatsApp),
  };
}

// ---------- Text helpers ----------
/**
 * A number in the message language: Arabic-Indic digits in Arabic (like money()), Latin in English, grouped as the
 * site's pages write them («١٠٬٠٠٠», "10,000"; not "10000 copies". QA #149).
 */
function num(n, lang) {
  // (Not a number: as it is, as before.)
  if (lang !== 'ar' && (n == null || n === '' || !Number.isFinite(Number(n)))) return String(n);
  try {
    return new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-US').format(n);
  } catch (e) {
    return String(n);
  }
}
/**
 * The order number as customers see it: without the shop's own "POD-" (it means nothing to them), in the
 * message's digits and never grouped ("١٠٠١", "1001"). The shop's own messages keep the full number.
 */
function custNo(number, lang) {
  const n = String(number == null ? '' : number).replace(/^POD-/i, '');
  return lang === 'ar' ? n.replace(/[0-9]/g, (d) => String.fromCharCode(0x0660 + Number(d))) : n;
}
/** Arabic counting (as on the rest of the shop): 1 and 2 have their own words, 3–10 (103–110…) the plural, others the singular. */
const arCount = (n, one, two, few, many) => (n === 1 ? one : n === 2 ? two : n % 100 >= 3 && n % 100 <= 10 ? `${num(n, 'ar')} ${few}` : `${num(n, 'ar')} ${many}`);
const enCount = (n, word) => `${num(n, 'en')} ${word}${n === 1 ? '' : 's'}`;
const L = {
  ar: {
    newOrder: 'طلب جديد', items: (n) => arCount(n, 'منتج واحد', 'منتجين', 'منتجات', 'منتج'), brand: 'إبداع',
    total: 'الإجمالي', subtotal: 'المنتجات', discount: 'الخصم', shipping: 'الشحن', free: 'مجاني',
    customer: 'العميل', phone: 'الموبايل', email: 'البريد', address: 'العنوان', notes: 'ملاحظات',
    openAdmin: 'افتح لوحة الإنتاج', track: 'تابع طلبك',
    thanksSubject: (n) => `تم استلام طلبك رقم ${n} · إبداع`,
    thanksHi: (name) => `أهلًا ${name}،`,
    // (#264: no customer text says we print it; Management, 5 Dec 2026: nor that we make it ourselves: passive, as #333.)
    thanksBody: 'شكرًا لطلبك! استلمنا طلبك، وكل قطعة فيه هتتعمل مخصوص ليك. هنتواصل معاك قبل الشحن.',
    thanksBodyMade: 'شكرًا لطلبك! استلمنا طلبك، وكل قطعة فيه هتتعمل مخصوص ليك. هنتواصل معاك قبل الشحن.',
    adminSubject: (n, total) => `طلب جديد ${n} · ${total}`,
    sides: ' + ', dir: 'rtl', test: 'رسالة تجريبية من متجرك: الإشعارات شغالة ✅',
    shippedSubject: (n) => `طلبك رقم ${n} في الطريق ليك · إبداع`,
    shippedBodyPaid: 'طلبك اتشحن وفي الطريق ليك!',
    // Paid in advance (the only way since 1 Dec 2026): nothing for the courier.
    prepay: 'الدفع مقدّمًا', shippedBodyPrepay: 'طلبك اتشحن وفي الطريق ليك! ومفيش حاجة تدفعها للمندوب.',
    // The money-back guarantee (owner's decision, 26 Nov): how to use it.
    guarTitle: '🛡️ ضمان استرجاع الفلوس',
    // (The guarantee in words that fit every piece, printed, engraved or cut: owner's decision, 28 Nov. QA #4.)
    guarHow: (n, wa, mail) => `لو القطعة مش زي التصميم، أو وصلت بايظة أو غلط: صوّرها وابعت الصورة مع رقم الطلب ${n} على واتساب${wa ? ` (${wa})` : ''} أو الإيميل${mail ? ` (${mail})` : ''} خلال ${num(7, 'ar')} أيام من ما الطلب يوصلك، واختار: القطعة تتعمل تاني ببلاش أو ترجعلك فلوسك. ومش محتاج ترجّع القطعة.`,
    guarMore: 'تفاصيل الضمان',
    courier: 'شركة الشحن', trackingNumber: 'رقم التتبع', trackingLink: 'تتبع الشحنة عند شركة الشحن', eta: 'الاستلام المتوقع',
    invoice: 'الفاتورة', copies: (n) => arCount(n, 'نسخة واحدة', 'نسختين', 'نسخ', 'نسخة'), order: 'الطلب', orderNo: 'طلب رقم',
    pages: (n) => arCount(n, 'صفحة واحدة', 'صفحتين', 'صفحات', 'صفحة'), pieces: (n) => arCount(n, 'قطعة واحدة', 'قطعتين', 'قطع', 'قطعة'), photos: (n) => arCount(n, 'صورة واحدة', 'صورتين', 'صور', 'صورة'),
    names: (n) => `قائمة أسماء: ${arCount(n, 'اسم واحد', 'اسمين', 'أسماء', 'اسم')}`, listSep: '، ', partSep: '، ',
    delivery: 'التوصيل', express: '⚡ توصيل سريع', expressAdmin: '⚡ توصيل سريع: خلال يومين عمل',
    deliveryLine: (d, by) => `${d.speed === 'express' ? '⚡ توصيل سريع' : 'توصيل عادي'} خلال ${arCount(d.days, 'يوم', 'يومين', 'أيام', 'يوم')} عمل (حتى ${by})`,
    deliveryAfterPay: (d) => `${d.speed === 'express' ? '⚡ توصيل سريع' : 'توصيل عادي'} خلال ${arCount(Number(d.days) || 5, 'يوم', 'يومين', 'أيام', 'يوم')} عمل من تأكيد الدفع`,
  },
  en: {
    newOrder: 'New order', items: (n) => enCount(n, 'item'), brand: 'ebda3',
    total: 'Total', subtotal: 'Items', discount: 'Discount', shipping: 'Shipping', free: 'Free',
    customer: 'Customer', phone: 'Mobile', email: 'Email', address: 'Address', notes: 'Notes',
    openAdmin: 'Open the production dashboard', track: 'Track your order',
    thanksSubject: (n) => `We received your order no. ${n} · ebda3`,
    thanksHi: (name) => `Hi ${name},`,
    thanksBody: 'Thank you for your order! We have received it, and each item will be made just for you. We will contact you before shipping.',
    thanksBodyMade: 'Thank you for your order! We have received it, and each item will be made just for you. We will contact you before shipping.',
    adminSubject: (n, total) => `New order ${n} · ${total}`,
    sides: ' + ', dir: 'ltr', test: 'Test message from your shop: notifications are working ✅',
    shippedSubject: (n) => `Your order no. ${n} is on its way · ebda3`,
    shippedBodyPaid: 'Your order has shipped and is on its way to you!',
    prepay: 'Payment in advance', shippedBodyPrepay: 'Your order has shipped and is on its way to you! There is nothing to pay the courier.',
    guarTitle: '🛡️ Money-back guarantee',
    guarHow: (n, wa, mail) => `If the item doesn't match your design, or arrives damaged or wrong: send a photo of it with your order number ${n} on WhatsApp${wa ? ` (${wa})` : ''} or by email${mail ? ` (${mail})` : ''} within 7 days of delivery, and choose: the item made again free, or your money back. No need to send the item back.`,
    guarMore: 'Guarantee details',
    courier: 'Courier', trackingNumber: 'Tracking number', trackingLink: 'Track the parcel with the courier', eta: 'Expected delivery',
    invoice: 'Invoice', copies: (n) => `${num(n, 'en')} cop${n === 1 ? 'y' : 'ies'}`, order: 'Order', orderNo: 'Order no.',
    pages: (n) => enCount(n, 'page'), pieces: (n) => enCount(n, 'piece'), photos: (n) => enCount(n, 'photo'), names: (n) => `Name list: ${enCount(n, 'name')}`, listSep: ', ', partSep: ' · ',
    delivery: 'Delivery', express: '⚡ Express delivery', expressAdmin: '⚡ EXPRESS: deliver within 2 business days',
    deliveryLine: (d, by) => `${d.speed === 'express' ? '⚡ Express' : 'Standard'} delivery within ${d.days} business day${d.days === 1 ? '' : 's'} (by ${by})`,
    deliveryAfterPay: (d) => { const n = Number(d.days) || 5; return `${d.speed === 'express' ? '⚡ Express' : 'Standard'} delivery within ${n} business day${n === 1 ? '' : 's'} of confirmed payment`; },
  },
};
/**
 * The shop's own bilingual words (product, colour, size, print area…) in the message language. In
 * Arabic their numbers become ١٢٣ like the counts and prices around them ("١٠ × ١٥ سم ×٥", not
 * "10 × 15 سم ×٥"); codes such as A4 or 2XL stay as they are. Plain strings (customer text) pass through.
 */
const tr = (v, lang) => {
  if (!(v && typeof v === 'object')) return String(v == null ? '' : v);
  const s = v[lang] || v.en || '';
  return lang === 'ar' && v.ar ? arabicDigits(s) : s;
};
/**
 * An amount as the site and the invoice show it (common.js money()): whole pounds without
 * decimals ("٣٥٠ ج.م.", "EGP 350"), piastres with two ("EGP 106.50") only when there are some.
 */
function money(n, lang) {
  const v = Math.round((Number(n) || 0) * 100) / 100;
  try {
    return new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-EG', { style: 'currency', currency: 'EGP', minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(v);
  } catch (e) {
    return `${v} EGP`;
  }
}
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const govName = (id, lang) => tr((GOVERNORATES.find((g) => g.id === id) || {}).name, lang) || id;
/**
 * One order line: product, colour, size, print areas and how many. Several colours / sizes
 * (and photo sets) show the total and every line with its count, like the printing-house
 * message (src/dispatch.js); name lists show the number of names; other items their copies.
 */
/** Copies in an item's pack lines (100 cards × 2 = 200), from the lines' marks or the product as it is now; else null. */
function packCopies(it, lines) {
  const p = getProduct(it.productId);
  const sizeOf = (l) => {
    const z = p && l.size && p.sizes.find((x) => x.id === l.size.id);
    return { pack: Boolean((l.size && l.size.pack) || (z && z.pack)), copies: Number((l.size && l.size.copies) || (z && z.copies)) || 1 };
  };
  if (!lines.length || !lines.every((l) => sizeOf(l).pack)) return null;
  return lines.reduce((n, l) => n + Number(l.qty) * sizeOf(l).copies, 0);
}
function itemLine(it, lang) {
  const t = L[lang];
  const name = (v) => tr(v, lang);
  const photoset = it.kind === 'photoset';
  // A plain item (sold unprinted, kind 'blank'): no print side, and pieces rather than copies (QA 28 Nov).
  const blank = it.kind === 'blank';
  // (A booklet's many pages: their count, «٣٢ صفحة», not 32 names. Management, 1 Dec 2026.)
  const printed = (it.sides || []).filter((s) => !(s && (s.process === 'spot-uv' || s.process === 'finish'))); // (#340: a finish layer is no side either: the finishes are listed under the item) // ed: raised gloss (#306): a gloss layer is no side of the customer's (the cart and the order page leave it out too)
  const sides = photoset || blank ? '' : printed.length > 4 ? t.pages(printed.length) : printed.map((s) => name(s && s.name)).filter(Boolean).join(t.sides); // ed: raised gloss (#306): the printed sides only
  const lines = Array.isArray(it.quantities) ? it.quantities.filter((l) => l && Number(l.qty) > 0) : [];
  const parts = [name(it.productName)];
  if (lines.length) {
    const colorOf = (l) => name(l.color && l.color.name);
    const oneColor = new Set(lines.map(colorOf)).size === 1;
    const total = lines.reduce((n, l) => n + Number(l.qty), 0);
    const breakdown = lines.map((l) => `${[oneColor ? '' : colorOf(l), name(l.size && l.size.label)].filter(Boolean).join(lang === 'ar' ? ' ' : ' · ')} ×${num(Number(l.qty), lang)}`).join(t.listSep);
    // Packs (100 cards × 2 + 1000 cards): the copies, never "2 pieces" (QA 25 Nov).
    const copies = packCopies(it, lines);
    const count = photoset
      ? [Array.isArray(it.photos) && it.photos.length ? t.photos(it.photos.length) : '', t.copies(total)].filter(Boolean).join(t.partSep)
      : copies != null ? t.copies(copies) : t.pieces(total);
    parts.push(oneColor ? colorOf(lines[0]) : '', `${count} (${breakdown})`);
    // A photo set's size label is its summary; its options (border…) are not on the lines.
    if (photoset && it.options && typeof it.options === 'object') parts.push(...Object.values(it.options).map((o) => name(o && o.name)));
    parts.push(sides);
  } else {
    parts.push(it.color && name(it.color.name), it.size && name(it.size.label), sides);
    if (!it.merge && Number(it.copies) > 1) parts.push(blank ? t.pieces(Number(it.copies)) : t.copies(Number(it.copies)));
  }
  if (it.merge && Number(it.merge.count) > 0) parts.push(t.names(Number(it.merge.count)));
  // (#363: in Arabic the parts are joined with «، »: a « · » beside «٢٠٠ كارت» can read as ٢٠٠٠.)
  return parts.filter(Boolean).join(t.partSep);
}
/** #340: an item's finishes, one name each («بصمة فويل ذهبي»), listed under the item in the e-mails; [] without any. */
const finishNames = (it, lang) => (Array.isArray(it && it.finishes) ? it.finishes : []).map((f) => tr(f && f.name, lang)).filter(Boolean);
const dayOf = (ymd, lang) => {
  try {
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(ymd + 'T12:00:00Z'));
  } catch (e) {
    return ymd;
  }
};
/**
 * Paid in advance and not paid yet: its delivery day isn't fixed, it counts from the confirmed payment (as on the
 * order page, delivery.afterPayment: owner, 28 Nov; QA #61). The day it was given at checkout would mislead.
 */
const waitsForPay = (order) => Boolean(order && order.payment && order.payment.method && order.payment.method !== 'cod' && order.payment.status !== 'paid');
const deliveryText = (order, lang) => {
  const d = order.delivery;
  if (!d) return '';
  if (waitsForPay(order) || !d.by) return L[lang].deliveryAfterPay(d);
  return L[lang].deliveryLine(d, dayOf(d.by, lang));
};
const addressOf = (c, lang) => [c.address, c.city, govName(c.governorate, lang)].filter(Boolean).join(lang === 'ar' ? '، ' : ', ');

/** How the order is paid, after its total: in advance (the only way since 1 Dec 2026). */
const payWord = (t) => t.prepay;

/**
 * The money-back guarantee, for the customer's emails (owner's decision, 26 Nov): how to use it (a photo and the
 * order number on WhatsApp or by email, within 7 days of delivery) and a link to its page.
 */
function guarantee(order, lang, base) {
  const t = L[lang];
  const cfg = config();
  const wa = cfg.shopWhatsApp ? `wa.me/${cfg.shopWhatsApp}` : '';
  const how = t.guarHow(custNo(order.number, lang), wa, cfg.mailFrom);
  const page = base ? `${String(base).replace(/\/+$/, '')}/guarantee` : '';
  return {
    html: `<div style="margin:16px 0 0;padding:12px 14px;border-radius:10px;background:#eef8f1;border:1px solid #bfe3cd">
        <p style="margin:0 0 6px;font-weight:700;color:#0f6b3a">${esc(t.guarTitle)}</p>
        <p style="margin:0;line-height:1.6">${esc(how)}</p>
        ${page ? `<p style="margin:8px 0 0"><a href="${esc(page)}" style="color:#0f6b3a;font-weight:700">${esc(t.guarMore)}</a></p>` : ''}
      </div>`,
    text: [t.guarTitle, how, page ? `${t.guarMore}: ${page}` : ''].filter(Boolean).join('\n'),
  };
}

// ---------- Messages ----------
function adminWhatsAppText(order, links, lang) {
  const t = L[lang];
  const c = order.customer;
  const lines = [
    `🛒 ${t.newOrder} ${order.number}`,
    order.delivery && order.delivery.speed === 'express' ? t.expressAdmin : '',
    `${t.items(order.items.length)} · ${t.total} ${money(order.total, lang)} (${payWord(t)})`,
    deliveryText(order, lang),
    `${c.name} · ${c.phone}`,
    addressOf(c, lang),
    ...order.items.slice(0, 10).flatMap((it) => [`- ${itemLine(it, lang)}`, ...finishNames(it, lang).map((n) => `  ${n}`)]),
    order.items.length > 10 ? '…' : '',
    c.notes ? `${t.notes}: ${c.notes}` : '',
    links.admin,
  ];
  return lines.filter(Boolean).join('\n').slice(0, 1500);
}

function emailHtml(order, links, lang, forAdmin) {
  const t = L[lang];
  const guar = forAdmin ? '' : guarantee(order, lang, links.base).html;
  const c = order.customer;
  const rows = order.items.map((it, i) => `
    <tr>
      <td style="padding:8px 0;border-bottom:1px solid #eee">${num(i + 1, lang)}. ${esc(itemLine(it, lang))}${finishNames(it, lang).map((n) => `<br><span style="color:#555;font-size:13px">${esc(n)}</span>`).join('')}</td>
      <td style="padding:8px 0;border-bottom:1px solid #eee;white-space:nowrap;text-align:${lang === 'ar' ? 'left' : 'right'}">${esc(money(it.price, lang))}</td>
    </tr>`).join('');
  const sum = (label, value, bold) => `<tr><td style="padding:4px 0;${bold ? 'font-weight:700' : ''}">${esc(label)}</td><td style="padding:4px 0;text-align:${lang === 'ar' ? 'left' : 'right'};${bold ? 'font-weight:700' : ''}">${esc(value)}</td></tr>`;
  const intro = forAdmin
    ? `<h2 style="margin:0 0 12px">🛒 ${esc(t.newOrder)} ${esc(order.number)}</h2>`
    : `<h2 style="margin:0 0 12px">${esc(t.thanksHi(c.name))}</h2><p style="margin:0 0 16px">${esc(madeOrder(order) ? t.thanksBodyMade : t.thanksBody)}</p><p style="margin:0 0 12px;font-weight:700">${esc(t.orderNo)} ${esc(custNo(order.number, lang))}</p>${payNowHtml(order, lang, links.track) ? `<p style="margin:0 0 16px;padding:10px 12px;background:#fff7e6;border-radius:8px;line-height:1.7">${payNowHtml(order, lang, links.track)}</p>` : ''}`;
  const details = forAdmin
    ? `<table style="width:100%;margin-top:16px;border-collapse:collapse">
        ${sum(t.customer, c.name)}${sum(t.phone, c.phone)}${c.email ? sum(t.email, c.email) : ''}${sum(t.address, addressOf(c, lang))}${c.notes ? sum(t.notes, c.notes) : ''}
      </table>`
    : `<p style="margin:16px 0 0;color:#555">${esc(t.address)}: ${esc(addressOf(c, lang))}</p>`;
  const link = forAdmin ? links.admin : links.track;
  const button = link ? `<p style="margin:20px 0 0"><a href="${esc(link)}" style="background:#ca3d1a;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px;display:inline-block;font-weight:700">${esc(forAdmin ? t.openAdmin : t.track)}</a></p>` : '';
  return `<!doctype html><html lang="${lang}" dir="${t.dir}"><body style="margin:0;background:#f4f5f7;font-family:Tahoma,Arial,sans-serif;color:#16181d">
  <div style="max-width:560px;margin:0 auto;padding:24px 16px">
    <div style="font-weight:800;font-size:18px;margin-bottom:16px">${esc(t.brand)}</div>
    <div style="background:#fff;border-radius:14px;padding:20px;direction:${t.dir};text-align:${lang === 'ar' ? 'right' : 'left'}">
      ${intro}
      <table style="width:100%;border-collapse:collapse">${rows}</table>
      <table style="width:100%;margin-top:12px;border-collapse:collapse">
        ${sum(t.subtotal, money(order.subtotal, lang))}
        ${order.discount ? sum(`${t.discount} (${order.coupon ? order.coupon.code : ''})`, `-${money(order.discount, lang)}`) : ''}
        ${sum(order.delivery && order.delivery.speed === 'express' ? `${t.shipping} (${t.express})` : t.shipping, order.shipping ? money(order.shipping, lang) : t.free)}
        ${sum(`${t.total} (${payWord(t)})`, money(order.total, lang), true)}
      </table>
      ${order.delivery ? `<p style="margin:12px 0 0;font-weight:700">🚚 ${esc(deliveryText(order, lang))}</p>` : ''}
      ${details}${guar}
      ${button}
    </div>
  </div></body></html>`;
}
const emailText = (order, links, lang, forAdmin) => {
  const t = L[lang];
  const c = order.customer;
  return [
    forAdmin ? `${t.newOrder} ${order.number}` : `${t.thanksHi(c.name)}\n${madeOrder(order) ? t.thanksBodyMade : t.thanksBody}\n${t.orderNo} ${custNo(order.number, lang)}${payNowText(order, lang, links.track) ? `\n\n${payNowText(order, lang, links.track)}` : ''}`,
    '',
    ...order.items.flatMap((it, i) => [`${num(i + 1, lang)}. ${itemLine(it, lang)} · ${money(it.price, lang)}`, ...finishNames(it, lang).map((n) => `   ${n}`)]),
    '',
    // (The same sums as the HTML part, so the lines add up to the total: QA 25 Nov.)
    `${t.subtotal}: ${money(order.subtotal, lang)}`,
    ...(order.discount ? [`${t.discount}${order.coupon ? ` (${order.coupon.code})` : ''}: -${money(order.discount, lang)}`] : []),
    `${order.delivery && order.delivery.speed === 'express' ? `${t.shipping} (${t.express})` : t.shipping}: ${order.shipping ? money(order.shipping, lang) : t.free}`,
    `${t.total} (${payWord(t)}): ${money(order.total, lang)}`,
    deliveryText(order, lang),
    forAdmin ? `${t.customer}: ${c.name} · ${c.phone}${c.email ? ' · ' + c.email : ''}\n${t.address}: ${addressOf(c, lang)}${c.notes ? `\n${t.notes}: ${c.notes}` : ''}` : `${t.address}: ${addressOf(c, lang)}`,
    ...(!forAdmin ? ['', guarantee(order, lang, links.base).text] : []),
    '',
    forAdmin ? links.admin : links.track,
  ].filter((x) => x !== undefined).join('\n');
};

// ---------- Senders ----------
async function sendEmail(cfg, to, subject, html, text, attachments) {
  const res = await fetch(cfg.brevoUrl, {
    method: 'POST',
    headers: { 'api-key': cfg.brevoKey, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { email: cfg.mailFrom, name: cfg.mailFromName }, to: [{ email: to }], subject, htmlContent: html, textContent: text,
      ...(attachments && attachments.length ? { attachment: attachments.map((a) => ({ name: a.name, content: a.data.toString('base64') })) } : {}),
    }),
    signal: AbortSignal.timeout(attachments && attachments.length ? 60000 : 15000),
  });
  if (!res.ok) throw new Error(`Brevo ${res.status}: ${(await res.text()).slice(0, 200)}`);
}
async function sendWhatsApp(cfg, text) {
  const url = `${cfg.callmebotUrl}?phone=${encodeURIComponent(cfg.callmebotPhone)}&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(cfg.callmebotKey)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  const body = await res.text();
  // CallMeBot answers 200 with an HTML page; failures mention an error in it.
  if (!res.ok || /error|invalid|not\s+allowed/i.test(body.replace(/<[^>]+>/g, ' ').slice(0, 2000))) throw new Error(`CallMeBot ${res.status}: ${body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160)}`);
}

/** The ways to send a transfer, in the message language. */
const WAYS = {
  wallet: { ar: 'فودافون كاش', en: 'Vodafone Cash' },
  instapay: { ar: 'إنستاباي', en: 'InstaPay' },
  // ('transfer' without its details: the order doesn't record which of the two was used.)
  transfer: { ar: 'فودافون كاش أو إنستاباي', en: 'Vodafone Cash or InstaPay' },
};
const wayWord = (method, lang) => (WAYS[method] || WAYS.transfer)[lang === 'en' ? 'en' : 'ar'];
/**
 * Where to send the money, as on the order page: a 'transfer' order has both the wallet number and the InstaPay address
 * (payment.payToAll, whichever the shop has set); older ones one way and its number. [[method, number]].
 */
function payWays(p) {
  const all = p && p.payToAll && typeof p.payToAll === 'object' ? ['wallet', 'instapay'].filter((k) => p.payToAll[k]).map((k) => [k, String(p.payToAll[k])]) : [];
  if (all.length) return all;
  return p && p.payTo ? [[WAYS[p.method] ? p.method : 'transfer', String(p.payTo)]] : [];
}
const receivedSum = (p) => Math.round(((p && Array.isArray(p.received) ? p.received : []).reduce((n, r) => n + (Number(r && r.amount) || 0), 0)) * 100) / 100;
/**
 * The payment reminder's deadline rounded DOWN to the hour (Management, 2 Dec 2026: "8:33 pm, 8:45 pm or 8:05 pm will
 * all be 8 pm"): «٣٠ نوفمبر الساعة ٨ م» / "30 November at 8 pm". Earlier than the real end, never later. In the hour
 * after midnight: 11 pm of the day before (#207), never "12 am".
 */
const cairoHour = (iso, lang) => {
  const t = Date.parse(iso);
  if (!iso || Number.isNaN(t)) return '';
  let d = new Date(Math.floor(t / 3600e3) * 3600e3); // (Cairo is a whole number of hours from UTC)
  // (#207: a deadline in the hour after midnight would read «١ ديسمبر الساعة ١٢ ص» / "1 December at 12 am", which many
  // read as the END of 1 December, nearly a day more than they have. It goes down to 11 pm of the day before: still
  // earlier than the real end, as Management asked.)
  if (Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Africa/Cairo' }).format(d)) === 0) d = new Date(d.getTime() - 3600e3);
  if (lang !== 'ar') return d.toLocaleString('en-GB', { hourCycle: 'h12', day: 'numeric', month: 'long', hour: 'numeric', timeZone: 'Africa/Cairo' });
  const day = d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' });
  const hour = d.toLocaleTimeString('ar-EG', { hourCycle: 'h12', hour: 'numeric', timeZone: 'Africa/Cairo' });
  return `${day} الساعة ${hour}`;
};
/** A date and time in Cairo, in the message language ("١ ديسمبر، ١٢:٠٠ م", "1 December, 12:00"). */
const cairoTime = (iso, lang) => {
  const d = new Date(iso);
  if (!iso || Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB', { hourCycle: 'h12', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' });
};
/** A day in Cairo ("الأحد، ٦ ديسمبر ٢٠٢٦", "Sunday 6 December 2026"). */
const cairoDay = (iso, lang) => {
  const d = new Date(iso);
  if (!iso || Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Cairo' });
};
/**
 * How to send (the rest of) the money: the amount, every way with its number, the order number to write on the
 * transfer and the deadline. Plain text, or HTML with the numbers kept left-to-right.
 */
function sendMoneyLine(order, lang, { amount, dueAt, rest = false, html = false } = {}) {
  const p = order.payment || {};
  const e = html ? esc : (x) => x;
  const v = html ? (x) => `<bdi dir="ltr"><b>${esc(x)}</b></bdi>` : (x) => x;
  const ways = payWays(p);
  const n = custNo(order.number, lang);
  const by = cairoHour(dueAt, lang); // (to the hour, the earlier one: Management, 2 Dec 2026)
  if (lang === 'ar') {
    const to = ways.map(([k, x]) => `${e(wayWord(k, 'ar'))} ${v(x)}`).join(' أو ');
    return `${e(rest ? `حوّل الباقي (${money(amount, 'ar')})` : `حوّل ${money(amount, 'ar')}`)} على ${to}${e(`، واكتب رقم الطلب ${n} مع التحويل${by ? `، لحد ${by}` : ''}.`)}`;
  }
  const to = ways.map(([k, x]) => `${e(wayWord(k, 'en'))} to ${v(x)}`).join(' or ');
  return `${e(rest ? `Send the rest (${money(amount, 'en')})` : `Send ${money(amount, 'en')}`)} by ${to}${e(`, and write your order number ${n} with the transfer${by ? `, by ${by}` : ''}.`)}`;
}
/** "Upload the transfer's screenshot on your order page" (with its link when there is one). */
function screenshotLine(lang, link, { second = false, html = false } = {}) {
  const words = lang === 'ar'
    ? `وبعد ما تحوّل، ارفع صورة (سكرين شوت) من رسالة ${second ? 'التحويل التاني' : 'التحويل'} على صفحة طلبك`
    : `Once you have sent it, upload a screenshot of the ${second ? 'second ' : ''}transfer message on your order page`;
  if (html) return link ? `${esc(words)}: <a href="${esc(link)}">${esc(lang === 'ar' ? 'افتح صفحة طلبك' : 'open your order page')}</a>` : `${esc(words)}.`;
  return link ? `${words}: ${link}` : `${words}.`;
}

/**
 * Paid in advance and not paid yet (launch; QA #24 / #30 / #60): how to pay, in the customer's order email, the same as
 * the order page: both ways with their numbers, the order number on the transfer, the deadline (Cairo time), and the
 * transfer's screenshot on the order page (`link`). '' otherwise.
 */
function payNowParts(order, lang, link, html) {
  const p = order && order.payment;
  if (!p || !p.method || p.method === 'cod' || p.status === 'paid' || !payWays(p).length) return '';
  const due = p.amount != null ? Number(p.amount) : Number(order.total);
  const got = receivedSum(p);
  const left = Math.max(0, Math.round((due - got) * 100) / 100);
  const pay = sendMoneyLine(order, lang, { amount: got > 0 ? left : due, dueAt: p.dueAt, rest: got > 0, html });
  const starts = lang === 'ar' ? 'طلبك هيبدأ أول ما الفلوس توصل.' : 'Your order starts as soon as the money arrives.';
  return `${pay} ${html ? esc(starts) : starts} ${screenshotLine(lang, link, { html, second: got > 0 })}`;
}
const payNowText = (order, lang, link) => payNowParts(order, lang, link, false);
const payNowHtml = (order, lang, link) => payNowParts(order, lang, link, true);

/** Engraved, laser-cut and CNC pieces are made, not printed (QA #4): their own words in the customer's messages. */
const MADE_PROCESSES = ['engrave', 'lasercut', 'cnc'];
const madeItem = (item) => Boolean(item && MADE_PROCESSES.includes(item.process));
/** An order with a made piece: words that fit every piece in it («كل قطعة فيه هتتعمل»). */
const madeOrder = (order) => Boolean(order && (order.items || []).some(madeItem));

/**
 * The customer's link to their order page (or invoice): with the order's secret key, which the team never
 * sees (an order placed before the keys came in opens with its number, as its earlier emails do).
 */
function orderLink(base, order, page = 'order') {
  if (!base || !order || !order.id) return '';
  const b = String(base).replace(/\/+$/, '');
  // (An English order's link opens in English in a browser that hasn't chosen a language yet. QA #18.)
  return `${b}/${page}?id=${encodeURIComponent(order.id)}${order.linkKey ? `&k=${encodeURIComponent(order.linkKey)}` : ''}${order.lang === 'en' ? '&lang=en' : ''}`;
}

/** Send every configured notification for a new order. Returns a result per channel. */
async function orderPlaced(order, { origin, lang, admin = true, customer = true }) {
  const cfg = config();
  const base = cfg.siteUrl || origin || '';
  const links = { admin: base ? `${base}/admin` : '', track: orderLink(base, order), base };
  const adminLang = cfg.adminLang;
  const custLang = lang === 'en' ? 'en' : 'ar';
  const result = {};
  const run = async (key, enabled, fn) => {
    if (!enabled) { result[key] = 'off'; return; }
    try {
      await fn();
      result[key] = 'sent';
    } catch (e) {
      result[key] = 'failed';
      console.warn(`[notify] ${key} for ${order.number} failed: ${e.message}`);
    }
  };
  const st = status();
  await Promise.all([
    run('adminWhatsApp', admin && st.adminWhatsApp, () => sendWhatsApp(cfg, adminWhatsAppText(order, links, adminLang))),
    run('adminEmail', admin && st.adminEmail, () => sendEmail(cfg, cfg.adminEmail, L[adminLang].adminSubject(order.number, money(order.total, adminLang)), emailHtml(order, links, adminLang, true), emailText(order, links, adminLang, true))),
    run('customerEmail', customer && st.customerEmail && Boolean(order.customer.email), () => sendEmail(cfg, order.customer.email, L[custLang].thanksSubject(custNo(order.number, custLang)), emailHtml(order, links, custLang, false), emailText(order, links, custLang, false))),
  ]);
  return result;
}

/** The shop's message when a customer sends a new version of an item after a change request. */
function revisionText(order, item, links, lang) {
  const pos = order.items.findIndex((it) => it.id === item.id) + 1;
  const name = tr(item.productName, lang) || '';
  return lang === 'en'
    ? `✏️ ${order.number}: the customer sent a new version of item ${pos} (${name}) after your change request. Check it in Review, then approve to send them its proof.${links.admin ? `\n${links.admin}` : ''}`
    : `✏️ ${order.number}: العميل بعت نسخة جديدة من القطعة ${num(pos, lang)} (${name}) بعد طلب التعديل. راجعها في تبويب المراجعة، ووافق عشان تتبعتله البروفة.${links.admin ? `\n${links.admin}` : ''}`;
}
/** Tell the shop (WhatsApp and email, as for new orders) that a revised design is waiting in Review. */
async function revisionSent(order, item, { origin } = {}) {
  const cfg = config();
  const base = cfg.siteUrl || origin || '';
  const links = { admin: base ? `${base}/admin` : '' };
  const lang = cfg.adminLang;
  const text = revisionText(order, item, links, lang);
  const st = status();
  const subject = lang === 'en' ? `New version for ${order.number}` : `نسخة جديدة للطلب ${order.number}`;
  const result = {};
  const run = async (key, enabled, fn) => {
    if (!enabled) { result[key] = 'off'; return; }
    try { await fn(); result[key] = 'sent'; } catch (e) { result[key] = 'failed'; console.warn(`[notify] ${key} (revision ${order.number}) failed: ${e.message}`); }
  };
  await Promise.all([
    run('adminWhatsApp', st.adminWhatsApp, () => sendWhatsApp(cfg, text)),
    run('adminEmail', st.adminEmail, () => sendEmail(cfg, cfg.adminEmail, subject, `<p dir="${lang === 'ar' ? 'rtl' : 'ltr'}" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6">${esc(text).replace(/\n/g, '<br>')}</p>`, text)),
  ]);
  return result;
}

/**
 * A rights / takedown request (someone says a design uses their work): to the owner on every admin channel,
 * like a new order, so it is seen the same day. `t` = { name, contact, owner, link, details }.
 */
async function rightsRequest(t, { origin } = {}) {
  const cfg = config();
  const st = status();
  const lang = cfg.adminLang;
  const base = cfg.siteUrl || origin || '';
  const head = lang === 'en' ? '⚠️ Rights / takedown request' : '⚠️ طلب حقوق ملكية / إزالة تصميم';
  const lines = [
    head,
    `${lang === 'en' ? 'From' : 'من'}: ${t.name} (${t.contact})`,
    t.owner ? `${lang === 'en' ? 'Rights holder' : 'صاحب الحق'}: ${t.owner}` : '',
    t.link ? `${lang === 'en' ? 'Link' : 'الرابط'}: ${t.link}` : '',
    '',
    String(t.details || '').slice(0, 700),
    base ? `\n${lang === 'en' ? 'Admin → Rights requests' : 'لوحة التحكم ← طلبات الحقوق'}: ${base}/admin#rights` : '',
  ].filter((l, i) => l || i === 4);
  const text = lines.join('\n');
  const subject = lang === 'en' ? 'ebda3 · Rights request' : 'إبداع · طلب حقوق ملكية';
  const result = {};
  const run = async (key, enabled, fn) => {
    if (!enabled) { result[key] = 'off'; return; }
    try { await fn(); result[key] = 'sent'; } catch (e) { result[key] = 'failed'; console.warn(`[notify] ${key} (rights request) failed: ${e.message}`); }
  };
  await Promise.all([
    run('adminWhatsApp', st.adminWhatsApp, () => sendWhatsApp(cfg, text)),
    run('adminEmail', st.adminEmail, () => sendEmail(cfg, cfg.adminEmail, subject, `<pre dir="auto" style="font:14px/1.5 Arial,sans-serif;white-space:pre-wrap">${esc(text)}</pre>`, text)),
  ]);
  return result;
}

/**
 * «بلّغ الفريق التقني» (#386, rule 17): a team member's report says it is stopping their work. One short WhatsApp line
 * to Management only: the report's number and who is stopped (display name and role), no details of the report.
 */
async function teamReportStop(r, { origin } = {}) {
  const cfg = config();
  const st = status();
  const lang = cfg.adminLang;
  const base = cfg.siteUrl || origin || '';
  const no = lang === 'en' ? String(r.no) : String(r.no).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
  const who = `${r.who || ''}${r.role ? ` (${r.role})` : ''}`;
  const text = [
    lang === 'en' ? `🛑 Report ${no} to the tech team: work is stopped for ${who}` : `🛑 بلاغ ${no} للفريق التقني: الشغل واقف عند ${who}`,
    base ? `${lang === 'en' ? 'Admin → Team reports' : 'لوحة التحكم ← بلاغات الفريق'}: ${base}/admin#reportsall` : '',
  ].filter(Boolean).join('\n');
  const result = {};
  if (!st.adminWhatsApp) { result.adminWhatsApp = 'off'; return result; }
  try { await sendWhatsApp(cfg, text); result.adminWhatsApp = 'sent'; } catch (e) { result.adminWhatsApp = 'failed'; console.warn(`[notify] adminWhatsApp (team report) failed: ${e.message}`); }
  return result;
}

/** A transfer's screenshot came in: Management is told, like a new order (owner, 28 Nov: QA #30). */
async function transferWaiting(order, { origin } = {}) {
  const cfg = config();
  const st = status();
  const lang = cfg.adminLang;
  const base = cfg.siteUrl || origin || '';
  const p = order.payment || {};
  // ('transfer': the order doesn't record which of the two the customer used. QA #60.)
  const way = wayWord(WAYS[p.method] ? p.method : 'transfer', lang);
  const text = [
    lang === 'en' ? `💸 Transfer to check: order ${custNo(order.number, lang)}` : `💸 تحويل محتاج مراجعة: الطلب ${custNo(order.number, lang)}`,
    `${lang === 'en' ? 'Amount due' : 'المطلوب'}: ${money(p.amount, lang)} · ${way}`,
    `${lang === 'en' ? 'Customer' : 'العميل'}: ${(order.customer && order.customer.name) || ''}`,
    base ? `${lang === 'en' ? 'Dashboard → All orders' : 'لوحة التحكم ← كل الطلبات'}: ${base}/admin` : '',
  ].filter(Boolean).join('\n');
  const subject = lang === 'en' ? `ebda3 · Transfer to check (${order.number})` : `إبداع · تحويل محتاج مراجعة (${order.number})`;
  const result = {};
  const run = async (key, enabled, fn) => {
    if (!enabled) { result[key] = 'off'; return; }
    try { await fn(); result[key] = 'sent'; } catch (e) { result[key] = 'failed'; console.warn(`[notify] ${key} (transfer) failed: ${e.message}`); }
  };
  await Promise.all([
    run('adminWhatsApp', st.adminWhatsApp, () => sendWhatsApp(cfg, text)),
    run('adminEmail', st.adminEmail, () => sendEmail(cfg, cfg.adminEmail, subject, `<pre dir="auto" style="font:14px/1.5 Arial,sans-serif;white-space:pre-wrap">${esc(text)}</pre>`, text)),
  ]);
  return result;
}

/** A customer reported a problem after delivery (Get help, owner's option B, 29 Nov): Management is told, like a transfer. */
const PROBLEM_WORDS = {
  print: ['The print doesn\'t match the design', 'الطباعة مش زي التصميم'], damaged: ['Arrived broken or damaged', 'وصلت مكسورة أو فيها عيب'],
  wrong: ['Wrong size or colour', 'مقاس أو لون غلط'], missing: ['A piece is missing', 'قطعة ناقصة'], other: ['Something else', 'حاجة تانية'],
};
async function problemReported(order, problem, { origin } = {}) {
  const cfg = config();
  const st = status();
  const lang = cfg.adminLang;
  const base = cfg.siteUrl || origin || '';
  const item = problem.itemId && (order.items || []).find((i) => i.id === problem.itemId);
  const itemName = item ? ((item.productName && (item.productName[lang] || item.productName.en)) || '') : (lang === 'en' ? 'the whole order' : 'الطلب كله');
  const what = (PROBLEM_WORDS[problem.kind] || PROBLEM_WORDS.other)[lang === 'en' ? 0 : 1];
  const text = [
    lang === 'en' ? `🛟 Customer problem: order ${custNo(order.number, lang)}` : `🛟 مشكلة عميل: الطلب ${custNo(order.number, lang)}`,
    `${itemName}: ${what}`,
    problem.note ? `"${String(problem.note).slice(0, 300)}"` : '',
    `${lang === 'en' ? 'Customer' : 'العميل'}: ${(order.customer && order.customer.name) || ''}`,
    base ? `${lang === 'en' ? 'Dashboard → Customer problems' : 'لوحة التحكم ← مشاكل العملاء'}: ${base}/admin` : '',
  ].filter(Boolean).join('\n');
  const subject = lang === 'en' ? `ebda3 · Customer problem (${order.number})` : `إبداع · مشكلة عميل (${order.number})`;
  const result = {};
  const run = async (key, enabled, fn) => {
    if (!enabled) { result[key] = 'off'; return; }
    try { await fn(); result[key] = 'sent'; } catch (e) { result[key] = 'failed'; console.warn(`[notify] ${key} (problem) failed: ${e.message}`); }
  };
  await Promise.all([
    run('adminWhatsApp', st.adminWhatsApp, () => sendWhatsApp(cfg, text)),
    run('adminEmail', st.adminEmail, () => sendEmail(cfg, cfg.adminEmail, subject, `<pre dir="auto" style="font:14px/1.5 Arial,sans-serif;white-space:pre-wrap">${esc(text)}</pre>`, text)),
  ]);
  return result;
}

/** A test message to the admin on every configured admin channel. */
async function adminTest() {
  const cfg = config();
  const st = status();
  const t = L[cfg.adminLang];
  const result = {};
  const run = async (key, enabled, fn) => {
    if (!enabled) { result[key] = 'off'; return; }
    try { await fn(); result[key] = 'sent'; } catch (e) { result[key] = 'failed'; result[key + 'Error'] = e.message.slice(0, 200); }
  };
  await Promise.all([
    run('adminWhatsApp', st.adminWhatsApp, () => sendWhatsApp(cfg, t.test)),
    run('adminEmail', st.adminEmail, () => sendEmail(cfg, cfg.adminEmail, `${t.brand} · ✅`, `<p dir="${t.dir}">${esc(t.test)}</p>`, t.test)),
  ]);
  return result;
}

/** Email to anyone (printing houses), with optional attachments [{ name, data }]. */
function emailReady() {
  const c = config();
  return Boolean(c.brevoKey && c.mailFrom);
}
async function emailTo(to, subject, html, text, attachments) {
  await sendEmail(config(), to, subject, html, text, attachments);
}

// ---------- "Your order has shipped" (to the customer) ----------
const safeLine = (it, lang) => {
  try {
    return itemLine(it, lang);
  } catch (e) {
    return tr(it && it.productName, lang);
  }
};
const httpUrl = (u) => (typeof u === 'string' && /^https?:\/\/[^\s"'<>]+$/i.test(u.trim()) ? u.trim() : '');
function etaText(eta, lang) {
  if (!eta || !/^\d{4}-\d{2}-\d{2}$/.test(eta)) return eta ? String(eta) : '';
  try {
    return new Date(`${eta}T12:00:00Z`).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  } catch (e) {
    return eta;
  }
}

function shippedContent(order, links, lang) {
  const t = L[lang];
  const c = order.customer || {};
  const sh = order.shipment || {};
  const paid = order.payment && order.payment.status === 'paid';
  const body = paid ? t.shippedBodyPaid : t.shippedBodyPrepay;
  const trackingUrl = httpUrl(sh.trackingUrl);
  const facts = [
    sh.courier ? [t.courier, sh.courier] : null,
    sh.trackingNumber ? [t.trackingNumber, sh.trackingNumber] : null,
    sh.eta ? [t.eta, etaText(sh.eta, lang)] : null,
  ].filter(Boolean);
  const items = (order.items || []).flatMap((it, i) => [`${num(i + 1, lang)}. ${safeLine(it, lang)}`, ...finishNames(it, lang).map((n) => `   ${n}`)]); // (#340: each finish on its own line under the item)
  const end = lang === 'ar' ? 'left' : 'right';
  const guar = guarantee(order, lang, links.base);
  const button = (href, label, primary) => `<a href="${esc(href)}" style="${primary ? 'background:#ca3d1a;color:#fff;' : 'background:#fff;color:#16181d;border:1px solid #d5d8de;'}text-decoration:none;padding:11px 18px;border-radius:10px;display:inline-block;font-weight:700;margin:0 0 8px">${esc(label)}</a>`;
  const html = `<!doctype html><html lang="${lang}" dir="${t.dir}"><body style="margin:0;background:#f4f5f7;font-family:Tahoma,Arial,sans-serif;color:#16181d">
  <div style="max-width:560px;margin:0 auto;padding:24px 16px">
    <div style="font-weight:800;font-size:18px;margin-bottom:16px">${esc(t.brand)}</div>
    <div style="background:#fff;border-radius:14px;padding:20px;direction:${t.dir};text-align:${lang === 'ar' ? 'right' : 'left'}">
      <h2 style="margin:0 0 12px">📦 ${esc(t.thanksHi(c.name || ''))}</h2>
      <p style="margin:0 0 16px;line-height:1.6">${esc(body)}</p>
      <p style="margin:0 0 12px;font-weight:700">${esc(t.orderNo)} ${esc(custNo(order.number, lang))}</p>
      ${facts.length ? `<table style="width:100%;border-collapse:collapse;margin:0 0 12px;background:#f8f9fb;border-radius:10px">${facts.map(([k, v]) => `<tr><td style="padding:8px 12px;color:#555">${esc(k)}</td><td style="padding:8px 12px;text-align:${end};font-weight:700"><bdi>${esc(v)}</bdi></td></tr>`).join('')}</table>` : ''}
      <table style="width:100%;border-collapse:collapse">${items.map((line) => `<tr><td style="padding:8px 0;border-bottom:1px solid #eee">${esc(line)}</td></tr>`).join('')}</table>
      <p style="margin:12px 0 0;font-weight:700">${esc(t.total)}${paid ? '' : ` (${esc(payWord(t))})`}: ${esc(money(order.total, lang))}</p>${guar.html}
      <p style="margin:20px 0 0">${[
        trackingUrl ? button(trackingUrl, t.trackingLink, true) : '',
        links.track ? button(links.track, t.track, !trackingUrl) : '',
        links.invoice ? button(links.invoice, t.invoice, false) : '',
      ].filter(Boolean).join(' ')}</p>
    </div>
  </div></body></html>`;
  const text = [
    t.thanksHi(c.name || ''),
    body,
    `${t.orderNo} ${custNo(order.number, lang)}`,
    '',
    ...facts.map(([k, v]) => `${k}: ${v}`),
    trackingUrl ? `${t.trackingLink}: ${trackingUrl}` : '',
    '',
    ...items,
    '',
    `${t.total}${paid ? '' : ` (${payWord(t)})`}: ${money(order.total, lang)}`,
    ...(guar.text ? ['', guar.text, ''] : []),
    links.track ? `${t.track}: ${links.track}` : '',
    links.invoice ? `${t.invoice}: ${links.invoice}` : '',
  ].join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return { subject: t.shippedSubject(custNo(order.number, lang)), html, text };
}

/**
 * Email the customer that their order has shipped (courier, tracking and links to the
 * order page and the invoice), in the language they ordered in. Never throws.
 * Returns { email: 'sent' | 'skipped' | 'failed', reason? }.
 */
async function orderShipped(order, { siteUrl } = {}) {
  try {
    const cfg = config();
    const to = order && order.customer && String(order.customer.email || '').trim();
    if (!to) return { email: 'skipped', reason: 'noEmail' };
    if (!emailReady()) return { email: 'skipped', reason: 'emailOff' };
    const base = (cfg.siteUrl || String(siteUrl || '')).replace(/\/+$/, '');
    const links = { track: orderLink(base, order), invoice: orderLink(base, order, 'invoice'), base };
    const lang = order.lang === 'en' ? 'en' : 'ar';
    const { subject, html, text } = shippedContent(order, links, lang);
    await sendEmail(cfg, to, subject, html, text);
    return { email: 'sent' };
  } catch (e) {
    console.warn(`[notify] shipped email for ${order && order.number} failed: ${e.message}`);
    return { email: 'failed', error: String(e.message || e).slice(0, 200) };
  }
}

/**
 * Email the customer about a proof: a new proof to approve (kind 'proof') or
 * the shop asking for changes (kind 'changes'), with the shop's note and the
 * link. In the customer's language. Never throws. Returns like orderShipped.
 */
async function proofMessage(order, item, { kind = 'proof', note = '', link = '', orderLink: toOrder = '' } = {}) {
  try {
    const cfg = config();
    const to = order && order.customer && String(order.customer.email || '').trim();
    if (!to) return { email: 'skipped', reason: 'noEmail' };
    if (!emailReady()) return { email: 'skipped', reason: 'emailOff' };
    const ar = order.lang !== 'en';
    // (The order page too, when the button opens the proof: its link carries the order's key.)
    const orderTo = /^https?:\/\//.test(toOrder) && toOrder !== link ? toOrder : '';
    const h = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const product = item && item.productName ? tr(item.productName, ar ? 'ar' : 'en') : '';
    // (An engraved, cut or CNC piece is made, not printed. QA #4.)
    const made = madeItem(item);
    const T = ar && made
      ? {
        subject: kind === 'proof' ? `طلبك رقم ${custNo(order.number, 'ar')}: محتاجين موافقتك على البروفة` : `طلبك رقم ${custNo(order.number, 'ar')}: محتاج تعديل قبل التنفيذ`,
        lead: kind === 'proof' ? `بروفة جديدة لـ ${product} جاهزة ليك. راجعها ووافق عليها عشان التنفيذ يبدأ.` : `${product} اتراجع ومحتاج تعديل قبل ما يتنفّذ.`,
        button: kind === 'proof' ? 'راجع البروفة' : 'افتح الطلب',
        noteLabel: 'رسالة من إبداع:',
        order: 'صفحة طلبك:',
        screen: 'دي بروفة على الشاشة؛ شكل القطعة الحقيقية ممكن يفرق شوية عن اللي شايفه على شاشتك.',
      }
      : made
        ? {
          subject: kind === 'proof' ? `Order no. ${custNo(order.number, 'en')}: please approve your proof` : `Order no. ${custNo(order.number, 'en')}: a change is needed before it is made`,
          lead: kind === 'proof' ? `A new proof for your ${product} is ready. Please check and approve it so it can be made.` : `Your ${product} was checked and something needs changing before it is made.`,
          button: kind === 'proof' ? 'Check the proof' : 'Open your order',
          noteLabel: 'Message from ebda3:',
          order: 'Your order page:',
          screen: 'This is a screen proof; the real piece can look a little different from your screen.',
        }
    : ar
      ? {
        subject: kind === 'proof' ? `طلبك رقم ${custNo(order.number, 'ar')}: محتاجين موافقتك على البروفة` : `طلبك رقم ${custNo(order.number, 'ar')}: محتاج تعديل قبل الطباعة`,
        lead: kind === 'proof' ? `بروفة جديدة لـ ${product} جاهزة ليك. راجعها ووافق عليها عشان الطباعة تبدأ.` : `${product} اتراجع ومحتاج تعديل قبل ما يتطبع.`,
        button: kind === 'proof' ? 'راجع البروفة' : 'افتح الطلب',
        noteLabel: 'رسالة من إبداع:',
        order: 'صفحة طلبك:',
        screen: 'دي بروفة على الشاشة؛ ألوان الطباعة ممكن تفرق شوية عن اللي شايفه على شاشتك.',
      }
      : {
        subject: kind === 'proof' ? `Order no. ${custNo(order.number, 'en')}: please approve your proof` : `Order no. ${custNo(order.number, 'en')}: a change is needed before printing`,
        lead: kind === 'proof' ? `A new proof for your ${product} is ready. Please check and approve it so printing can start.` : `Your ${product} was checked and something needs changing before it is printed.`,
        button: kind === 'proof' ? 'Check the proof' : 'Open your order',
        noteLabel: 'Message from ebda3:',
        order: 'Your order page:',
        screen: 'This is a screen proof; printed colours can look a little different from your screen.',
      };
    const dir = ar ? 'rtl' : 'ltr';
    const html = `<div dir="${dir}" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#1b1f27">
      <p>${h(T.lead)}</p>
      ${note ? `<p><strong>${h(T.noteLabel)}</strong><br><span dir="auto">${h(note).replace(/\n/g, '<br>')}</span></p>` : ''}
      ${/^https?:\/\//.test(link) ? `<p><a href="${h(link)}" style="display:inline-block;background:#ca3d1a;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:bold">${h(T.button)}</a></p>` : ''}
      ${orderTo ? `<p style="font-size:14px">${h(T.order)} <a href="${h(orderTo)}">${h(orderTo)}</a></p>` : ''}
      <p style="color:#666;font-size:13px">${h(T.screen)}</p></div>`;
    const text = [T.lead, note ? `${T.noteLabel} ${note}` : '', link, orderTo ? `${T.order} ${orderTo}` : '', T.screen].filter(Boolean).join('\n\n');
    await sendEmail(cfg, to, T.subject, html, text);
    return { email: 'sent' };
  } catch (e) {
    console.warn(`[notify] proof email for ${order && order.number} failed: ${e.message}`);
    return { email: 'failed', error: String(e.message || e).slice(0, 200) };
  }
}

// ---------- Payment and cancellation emails to the customer (QA #61) ----------
/**
 * One customer email: a heading, paragraphs (a string, or { text, html } when the HTML keeps numbers left-to-right),
 * and buttons to the order page and the invoice. In the order's language. { subject, html, text }.
 */
function customerCard(order, lang, { subject, icon = '', paras, buttons = [] }) {
  const t = L[lang];
  const c = order.customer || {};
  const list = paras.filter(Boolean).map((x) => (typeof x === 'string' ? { text: x, html: esc(x) } : x));
  const btns = buttons.filter(([href]) => href);
  const button = ([href, label], i) => `<a href="${esc(href)}" style="${i === 0 ? 'background:#ca3d1a;color:#fff;' : 'background:#fff;color:#16181d;border:1px solid #d5d8de;'}text-decoration:none;padding:11px 18px;border-radius:10px;display:inline-block;font-weight:700;margin:0 0 8px">${esc(label)}</a>`;
  const html = `<!doctype html><html lang="${lang}" dir="${t.dir}"><body style="margin:0;background:#f4f5f7;font-family:Tahoma,Arial,sans-serif;color:#16181d">
  <div style="max-width:560px;margin:0 auto;padding:24px 16px">
    <div style="font-weight:800;font-size:18px;margin-bottom:16px">${esc(t.brand)}</div>
    <div style="background:#fff;border-radius:14px;padding:20px;direction:${t.dir};text-align:${lang === 'ar' ? 'right' : 'left'}">
      <h2 style="margin:0 0 12px">${icon ? `${icon} ` : ''}${esc(t.thanksHi(c.name || ''))}</h2>
      ${list.map((x) => `<p style="margin:0 0 12px;line-height:1.7">${x.html}</p>`).join('\n      ')}
      ${btns.length ? `<p style="margin:20px 0 0">${btns.map(button).join(' ')}</p>` : ''}
    </div>
  </div></body></html>`;
  const text = [
    t.thanksHi(c.name || ''),
    ...list.map((x) => x.text),
    '',
    ...btns.map(([href, label]) => `${label}: ${href}`),
  ].join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return { subject, html, text };
}

/**
 * Sends one customer email built by `build(lang, links)`, only when the customer gave an email and email is set up
 * (as orderShipped). Never throws. Returns { email: 'sent' | 'skipped' | 'failed', reason?, error? }.
 */
async function customerEmail(kind, order, origin, build) {
  try {
    const cfg = config();
    const to = order && order.customer && String(order.customer.email || '').trim();
    if (!to) return { email: 'skipped', reason: 'noEmail' };
    if (!emailReady()) return { email: 'skipped', reason: 'emailOff' };
    const base = (cfg.siteUrl || String(origin || '') || String(order.site || '')).replace(/\/+$/, ''); // (order.site: QA #61)
    const links = { track: orderLink(base, order), invoice: orderLink(base, order, 'invoice'), base };
    const lang = order.lang === 'en' ? 'en' : 'ar';
    const { subject, html, text } = build(lang, links);
    await sendEmail(cfg, to, subject, html, text);
    return { email: 'sent' };
  } catch (e) {
    console.warn(`[notify] ${kind} email for ${order && order.number} failed: ${e.message}`);
    return { email: 'failed', error: String(e.message || e).slice(0, 200) };
  }
}
const W = {
  ar: { track: 'افتح صفحة طلبك', invoice: 'الفاتورة' },
  en: { track: 'Open your order page', invoice: 'Invoice' },
};
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

/**
 * The transfer was confirmed and the order is paid: the amount, any extra kept as credit, and the new delivery day
 * (order.delivery.by, counted from the confirmed payment). Call it after the payment made the order 'paid'.
 */
function paymentConfirmed(order, { origin } = {}) {
  return customerEmail('payment confirmed', order, origin, (lang, links) => {
    const p = order.payment || {};
    const n = custNo(order.number, lang);
    const due = round2(p.amount != null ? p.amount : order.total);
    const got = receivedSum(p);
    const extra = got > due ? round2(got - due) : 0;
    const dlv = order.delivery ? deliveryText(order, lang) : '';
    const ar = lang === 'ar';
    return customerCard(order, lang, {
      icon: '✅',
      subject: ar ? `إبداع: اتأكدنا من الدفع لطلبك رقم ${n}` : `Payment confirmed for your order no. ${n} · ebda3`,
      paras: [
        ar ? `اتأكدنا من تحويلك ووصلنا المبلغ كامل (${money(due, lang)})، وطلبك رقم ${n} اتدفع.` : `We have confirmed your transfer and received the full amount (${money(due, lang)}). Your order no. ${n} is paid.`,
        extra ? (ar ? `حوّلت ${money(got, lang)}، والـ${money(extra, lang)} الزيادة اتحفظت رصيد لطلبك الجاي.` : `You sent ${money(got, lang)}. The extra ${money(extra, lang)} is saved as credit for your next order.`) : '',
        ar ? 'كل قطعة هتتعمل دلوقتي مخصوص ليك.' : 'Each item will now be made just for you.', // (#264: printed or made, the same words)
        dlv ? `🚚 ${dlv}` : '',
      ],
      buttons: [[links.track, W[lang].track], [links.invoice, W[lang].invoice]],
    });
  });
}

/**
 * Part of the transfer arrived: what arrived, what is left, both ways to send the rest, the deadline (Cairo time) and
 * what happens if the rest doesn't come. `left` and `dueAt` default to the order's own (amount − received, payment.dueAt).
 */
function paymentPartial(order, { origin, left, dueAt } = {}) {
  return customerEmail('payment partial', order, origin, (lang, links) => {
    const p = order.payment || {};
    const n = custNo(order.number, lang);
    const got = receivedSum(p);
    const rest = left != null && Number.isFinite(Number(left)) ? round2(left) : Math.max(0, round2((Number(p.amount) || 0) - got));
    const by = dueAt || p.dueAt;
    const ar = lang === 'ar';
    const send = { text: sendMoneyLine(order, lang, { amount: rest, dueAt: by, rest: true }), html: sendMoneyLine(order, lang, { amount: rest, dueAt: by, rest: true, html: true }) };
    const shot = { text: screenshotLine(lang, links.track, { second: true }), html: screenshotLine(lang, links.track, { second: true, html: true }) };
    return customerCard(order, lang, {
      icon: '💸',
      subject: ar ? `إبداع: وصلنا جزء من المبلغ لطلبك رقم ${n}` : `Part of your payment arrived for order no. ${n} · ebda3`,
      paras: [
        ar ? `وصلنا ${money(got, lang)} من تحويلك لطلبك رقم ${n}، وفاضل ${money(rest, lang)} عشان المبلغ يكمل.` : `We received ${money(got, lang)} of your transfer for order no. ${n}. ${money(rest, lang)} is left.`,
        payWays(p).length ? send : '',
        shot,
        ar ? 'طلبك هيبدأ لما المبلغ يكمل. ولو الباقي ماوصلش في الميعاد، الطلب هيتلغي واللي وصل هيتحفظ رصيد لطلبك الجاي.' : 'Your order starts when the full amount is in. If the rest does not arrive in time, the order is cancelled and what arrived is saved as credit for your next order.',
      ],
      buttons: [[links.track, W[lang].track]],
    });
  });
}

/**
 * The order was cancelled: why (not paid in time, or Management's reason in order.cancelled.reason) and what happens
 * to money already paid (kept as credit: payment.toCredit; refunded: order.refunds; otherwise Management will contact
 * them). Call it after order.cancelled is set.
 */
function orderCancelled(order, { origin } = {}) {
  return customerEmail('order cancelled', order, origin, (lang, links) => {
    const p = order.payment || {};
    const c = order.cancelled || {};
    const n = custNo(order.number, lang);
    const ar = lang === 'ar';
    const notPaid = c.reason === 'notPaid' && c.auto;
    const got = receivedSum(p);
    const paid = got > 0 ? got : p.status === 'paid' ? round2(p.method === 'cod' ? order.total : p.amount) : 0;
    const refunded = round2((order.refunds || []).reduce((s, r) => s + (Number(r && r.amount) || 0), 0));
    const toCredit = round2(p.toCredit);
    // (Credit the order used goes back on any cancel: by itself when not paid in time, and by the team's cancel. QA #63.)
    const creditBack = round2(c.creditBack || (notPaid ? order.creditUsed : 0));
    const h = Number(p.holdHours) || 24;
    const hours = ar ? arCount(h, 'ساعة', 'ساعتين', 'ساعات', 'ساعة') : enCount(h, 'hour');
    const why = notPaid
      ? (ar ? `${got > 0 ? 'المبلغ كامل' : 'التحويل'} ماوصلش خلال ${hours}، فطلبك رقم ${n} اتلغى ومفيش حاجة هتتعمل أو تتبعت.` : `${got > 0 ? 'The full amount did not arrive' : 'No transfer arrived'} within ${hours}, so your order no. ${n} was cancelled and nothing will be made or sent.`)
      : (ar ? `طلبك رقم ${n} اتلغى${c.at ? ` يوم ${cairoDay(c.at, lang)}` : ''}، ومفيش حاجة هتتعمل أو تتبعت.` : `Your order no. ${n} was cancelled${c.at ? ` on ${cairoDay(c.at, lang)}` : ''}, and nothing will be made or sent.`);
    // (The team's reason stays the team's, as on the order page: it is typed freely for colleagues.)
    const reason = '';
    let moneyLine;
    if (toCredit > 0) moneyLine = ar ? `الـ${money(toCredit, lang)} اللي حوّلتها اتحفظت رصيد لطلبك الجاي.` : `The ${money(toCredit, lang)} you sent is saved as credit for your next order.`;
    else if (paid > 0 && refunded + 0.004 >= paid) moneyLine = ar ? `رجعنالك ${money(refunded, lang)} من اللي دفعته.` : `${money(refunded, lang)} has been refunded to you.`;
    else if (paid > 0 && refunded > 0) moneyLine = ar ? `رجعنالك ${money(refunded, lang)}، والإدارة هتتواصل معاك بخصوص باقي اللي دفعته.` : `${money(refunded, lang)} has been refunded to you, and Management will contact you about the rest of what you paid.`;
    else if (paid > 0) moneyLine = ar ? `اللي دفعته (${money(paid, lang)}) هيرجعلك، والإدارة هتتواصل معاك بخصوصه.` : `What you paid (${money(paid, lang)}) will be refunded to you. Management will contact you about it.`;
    else moneyLine = creditBack > 0 ? '' : ar ? 'ومفيش حاجة تدفعها.' : 'There is nothing to pay.';
    return customerCard(order, lang, {
      subject: ar ? `إبداع: طلبك رقم ${n} اتلغى` : `Your order no. ${n} was cancelled · ebda3`,
      paras: [
        why,
        reason ? (ar ? `السبب: ${reason}` : `Reason: ${reason}`) : '',
        moneyLine,
        creditBack > 0 ? (ar ? `الرصيد اللي استخدمته في الطلب ده (${money(creditBack, lang)}) رجع لمحفظتك.` : `The credit you used on this order (${money(creditBack, lang)}) is back in your wallet.`) : '',
        notPaid ? (ar ? 'تقدر تطلبه تاني بنفس التصميمات من صفحة طلبك.' : 'You can order it again with the same designs from your order page.') : '',
      ],
      buttons: [[links.track, W[lang].track]],
    });
  });
}

/**
 * The hold is ending soon and nothing has arrived (#61, the owner's choice C, point 4): once per order, a few hours
 * before payment.dueAt, in the order's language and Cairo time: held until when, how much, both ways with their
 * numbers, the screenshot on the order page. Not for orders paid, part-paid or cancelled (the caller checks).
 */
function paymentReminder(order, { origin } = {}) {
  return customerEmail('payment reminder', order, origin, (lang, links) => {
    const p = order.payment || {};
    const n = custNo(order.number, lang);
    const ar = lang === 'ar';
    const due = round2(p.amount != null ? p.amount : order.total);
    const by = cairoHour(p.dueAt, lang); // (to the hour, the earlier one)
    const send = { text: sendMoneyLine(order, lang, { amount: due }), html: sendMoneyLine(order, lang, { amount: due, html: true }) };
    const shot = { text: screenshotLine(lang, links.track), html: screenshotLine(lang, links.track, { html: true }) };
    return customerCard(order, lang, {
      icon: '⏰',
      subject: ar ? `إبداع: طلبك رقم ${n} محجوز لحد ${by}` : `Your order no. ${n} is held until ${by} · ebda3`,
      paras: [
        ar ? `طلبك رقم ${n} محجوز لحد ${by}. لسه ماوصلناش تحويلك.` : `Your order no. ${n} is held until ${by}. We haven't received your transfer yet.`,
        payWays(p).length ? send : '',
        shot,
        ar ? 'لو التحويل ماوصلش لحد المعاد ده، الطلب هيتلغي لوحده.' : 'If the transfer does not arrive by then, the order is cancelled on its own.',
      ],
      buttons: [[links.track, W[lang].track]],
    });
  });
}

/** Money given back on an order (`refund` = { amount, ... } as recorded in order.refunds): the amount, and the total so far. */
function refundRecorded(order, refund, { origin } = {}) {
  return customerEmail('refund', order, origin, (lang, links) => {
    const n = custNo(order.number, lang);
    const ar = lang === 'ar';
    const amount = round2(refund && refund.amount);
    const all = Math.max(amount, round2((order.refunds || []).reduce((s, r) => s + (Number(r && r.amount) || 0), 0)));
    return customerCard(order, lang, {
      subject: ar ? `إبداع: رجعنالك ${money(amount, lang)} من طلبك رقم ${n}` : `Refund of ${money(amount, lang)} for your order no. ${n} · ebda3`,
      paras: [
        ar ? `رجعنالك ${money(amount, lang)} من طلبك رقم ${n}.` : `We have refunded ${money(amount, lang)} to you for your order no. ${n}.`,
        all > amount + 0.004 ? (ar ? `كده رجعلك ${money(all, lang)} من الطلب ده لحد دلوقتي.` : `In all, ${money(all, lang)} has been refunded for this order.`) : '',
        ar ? 'لو عندك أي سؤال، رد على الإيميل ده.' : 'If you have any question, just reply to this email.',
      ],
      buttons: [[links.track, W[lang].track], [links.invoice, W[lang].invoice]],
    });
  });
}

/**
 * A refund recorded by mistake and taken back (Management, 4 Dec 2026, #278 option B): the customer, who was emailed
 * the amount, is told it was a mistake and what has really come back from the order so far (`order` already without it).
 */
function refundCorrected(order, refund, { origin } = {}) {
  return customerEmail('refund correction', order, origin, (lang, links) => {
    const n = custNo(order.number, lang);
    const ar = lang === 'ar';
    const amount = round2(refund && refund.amount);
    const left = round2((order.refunds || []).reduce((s, r) => s + (Number(r && r.amount) || 0), 0));
    return customerCard(order, lang, {
      subject: ar ? `إبداع: تصحيح على استرجاع طلبك رقم ${n}` : `A correction about the refund on your order no. ${n} · ebda3`,
      paras: [
        ar ? `استرجاع ${money(amount, lang)} على طلبك رقم ${n} اتسجّل بالغلط. اللي رجعلك من الطلب ده لحد دلوقتي: ${money(left, lang)}.`
          : `The refund of ${money(amount, lang)} on your order no. ${n} was recorded by mistake. What you've had back from this order so far: ${money(left, lang)}.`,
        ar ? 'لو عندك أي سؤال، رد على الإيميل ده.' : 'If you have any question, just reply to this email.',
      ],
      buttons: [[links.track, W[lang].track], [links.invoice, W[lang].invoice]],
    });
  });
}

/**
 * #337 (Management, 5 Dec 2026): the pieces of an item being made again (Management's pick, `again.pieces`: [{ key, qty }],
 * `key` the line's place in the item's quantities), in the e-mail's language: { count, packs, list } or null (no pick: the
 * whole item, as before). `list` is the build note's recipe: «أسود M ×١، XL ×٢؛ كحلي M ×١» / "Black M ×1, XL ×2; Navy M ×1"
 * (the colour once, before its first line); one line of several «٢ من ٥» / "2 of 5"; packs «باكو واحد (١٠٠ كارت)».
 */
function againPieces(item, lang) {
  // (#337 R2: a names list or a photo set made again by name or by photo: counted in names or photos.)
  const ticks = againTicks(item, lang);
  if (ticks) return ticks;
  const pick = item && item.again && Array.isArray(item.again.pieces) ? item.again.pieces : null;
  if (!pick || !pick.length) return null;
  const ar = lang === 'ar';
  const all = Array.isArray(item.quantities) && item.quantities.length ? item.quantities : null;
  const p = getProduct(item.productId);
  const isPack = (l) => Boolean(l && l.size && (l.size.pack || (p && (p.sizes || []).some((z) => z.id === l.size.id && z.pack))));
  const rows = pick.map(({ key, qty }) => {
    const l = all ? all[Number(key)] : { color: item.color, size: item.size, qty: Number(item.copies) || 1 };
    return l && Number(qty) > 0 ? { qty: Number(qty), of: Number(l.qty) || 0, color: tr(l.color && l.color.name, lang), size: tr(l.size && l.size.label, lang), pack: isPack(l) } : null;
  }).filter(Boolean);
  if (!rows.length) return null;
  const count = rows.reduce((n, r) => n + r.qty, 0);
  const packs = rows.every((r) => r.pack);
  const packWord = (n) => (ar ? arCount(n, 'باكو واحد', 'باكوين', 'باكو', 'باكو') : `${num(n, 'en')} pack${n === 1 ? '' : 's'}`);
  const sep = ar ? '، ' : ', ';
  const groupSep = ar ? '؛ ' : '; ';
  const single = !all || all.filter((l) => l && Number(l.qty) > 0).length === 1;
  let list;
  if (packs) list = rows.map((r) => `${packWord(r.qty)}${r.size ? ` (${r.size})` : ''}`).join(groupSep);
  else if (single) list = ar ? `${num(rows[0].qty, 'ar')} من ${num(rows[0].of, 'ar')}` : `${num(rows[0].qty, 'en')} of ${num(rows[0].of, 'en')}`;
  else {
    const groups = [];
    for (const r of rows) {
      const last = groups[groups.length - 1];
      const words = `${r.size ? `${r.size} ` : ''}×${num(r.qty, lang)}`;
      if (last && last.color === r.color) last.lines.push(words);
      else groups.push({ color: r.color, lines: [`${r.color ? `${r.color} ` : ''}${words}`] });
    }
    list = groups.map((g) => g.lines.join(sep)).join(groupSep);
  }
  return { count, packs, list, words: packs ? packWord(count) : L[lang].pieces(count) };
}

/**
 * #337 card R2 (Management, 5 Dec 2026): the names or photos of an item being made again (`again.rows` [{ i, name }],
 * `again.prints` [{ n, copies }]), in the e-mail's language: { count, packs: false, list, words } or null. `words` is `{pieces}`
 * counted in names or photos («اسمين», «٣ صور»; one photo of several copies «صورة واحدة (نسختين)»); `list` the first 3 names
 * then «و{n} كمان» (a name ticked twice carries its number, «أحمد علي #١٢»; «، » between Arabic names, also in English), or
 * the photos' numbers bare, each photo's copies in brackets above 1 («٧، ١٢ (نسختين)»). `count` > 1 means "many": several
 * names, or photos other than one photo with one copy.
 */
function againTicks(item, lang) {
  const a = item && item.again;
  const ar = lang === 'ar';
  const t = L[lang] || L.en;
  const more = (n) => (ar ? ` و${num(n, 'ar')} كمان` : `, and ${num(n, 'en')} more`);
  if (a && Array.isArray(a.rows) && a.rows.length) {
    const seen = {};
    a.rows.forEach((r) => { const s = String((r && r.name) || '').trim(); seen[s] = (seen[s] || 0) + 1; });
    const names = a.rows.map((r) => {
      const name = String((r && r.name) || '').trim();
      const no = `#${num(Number(r && r.i) + 1, lang)}`;
      return !name ? no : seen[name] > 1 ? `${name} ${no}` : name;
    });
    const head = names.slice(0, 3);
    const sep = ar || head.some((s) => /[؀-ۿ]/.test(s)) ? '، ' : ', ';
    const n = names.length;
    return { count: n, packs: false, list: head.join(sep) + (n > head.length ? more(n - head.length) : ''), words: ar ? arCount(n, 'اسم واحد', 'اسمين', 'أسماء', 'اسم') : enCount(n, 'name') };
  }
  if (a && Array.isArray(a.prints) && a.prints.length) {
    const prints = a.prints.map((p) => ({ n: Number(p && p.n), copies: Math.max(1, Number(p && p.copies) || 1) }));
    const copies = prints.reduce((s, p) => s + p.copies, 0);
    const shown = prints.slice(0, 3).map((p) => num(p.n, lang) + (p.copies > 1 && prints.length > 1 ? ` (${t.copies(p.copies)})` : ''));
    const list = shown.join(ar ? '، ' : ', ') + (prints.length > 3 ? more(prints.length - 3) : '');
    const words = prints.length === 1 && copies > 1 ? `${t.photos(1)} (${t.copies(copies)})` : t.photos(prints.length);
    return { count: copies, packs: false, list, words };
  }
  return null;
}

/** A piece made again after a problem is on its way (Get help → "Make it again": QA #80), with its tracking if any. */
function againShipped(order, item, { origin } = {}) {
  return customerEmail('newPiece', order, origin, (lang, links) => {
    const n = custNo(order.number, lang);
    const ar = lang === 'ar';
    const product = item && item.productName ? tr(item.productName, lang) : '';
    const a = (item && item.again) || {};
    const t = L[lang];
    // (#337: several pieces made again: their own words, passive; one piece: today's.)
    const g = againPieces(item, lang);
    const many = Boolean(g && g.count > 1);
    return customerCard(order, lang, {
      subject: many ? (ar ? `طلبك رقم ${n}: القطع الجديدة في الطريق` : `Order no. ${n}: your new pieces are on their way · ebda3`)
        : ar ? `طلبك رقم ${n}: القطعة الجديدة في الطريق` : `Order no. ${n}: your new piece is on its way · ebda3`,
      paras: [
        // (QA #333: passive, as #259: no customer text says we make it ourselves.)
        many ? (ar ? `${g.words} من ${product} اتعملوا من جديد مخصوص ليك، واتشحنوا ودلوقتي في الطريق ليك.` : `${g.words} of your ${product} were made again just for you, and they have shipped: they are on their way to you.`)
          : ar ? `القطعة الجديدة من ${product} اتعملت مخصوص ليك، واتشحنت ودلوقتي في الطريق ليك.` /* (QA #333: «القطعة» carries the verb, so a feminine or plural product reads right) */ : `Your ${product} was made again just for you, and it has shipped: it is on its way to you.`,
        a.courier ? `${t.courier}: ${a.courier}` : '',
        a.trackingNumber ? { text: `${t.trackingNumber}: ${a.trackingNumber}`, html: `${esc(t.trackingNumber)}: <span dir="ltr">${esc(a.trackingNumber)}</span>` } : '',
        ar ? 'مفيش حاجة تدفعها. لو عندك أي سؤال، رد على الإيميل ده.' : 'There is nothing to pay. If you have any question, just reply to this email.',
      ],
      buttons: [[links.track, W[lang].track]],
    });
  });
}

/**
 * The shop answered a problem report (owner's decision, 29 Nov 2026: QA #80 point 2): a reply was written, or the
 * report changed to "looking into it", "being made again", "refunded" or "closed". A short email with the order's
 * link, in the customer's language; the customer no longer has to keep opening the page to see whether we answered.
 * `what` = { reply, status: 'looking' | 'solved' | '', resolution: 'remade' | 'refunded' | 'none' | null, item }.
 */
function problemAnswered(order, what, { origin } = {}) {
  return customerEmail('problemAnswered', order, origin, (lang, links) => {
    const n = custNo(order.number, lang);
    const ar = lang === 'ar';
    const w = what || {};
    const product = w.item && w.item.productName ? tr(w.item.productName, lang) : '';
    const about = product ? (ar ? ` (${product})` : ` (${product})`) : '';
    // (#337: several pieces made again: how many, and which; one piece: today's words.)
    const g = w.item ? againPieces(w.item, lang) : null;
    const many = Boolean(g && g.count > 1 && product);
    const state = w.status === 'looking'
      ? (ar ? `بنراجع المشكلة اللي بلّغت عنها${about} دلوقتي، وهنرد عليك.` : `We are looking into the problem you reported${about}, and will get back to you.`)
      : w.status === 'solved' && w.resolution === 'remade' && many
        ? (ar ? `${g.words} من ${product} بيتعملوا من جديد مخصوص ليك (${g.list}). تقدر تتابعهم من صفحة طلبك، وهنبعتلك لما يتشحنوا.` : `${g.words} of your ${product} are being made again just for you (${g.list}). You can follow them on your order page, and we will write to you when they ship.`)
      : w.status === 'solved' && w.resolution === 'remade'
        ? (ar ? `القطعة${about} بتتعمل من جديد مخصوص ليك. هتلاقي هي فين في صفحة طلبك، وهنبعتلك لما تتشحن.` : `The piece${about} is being made again just for you. Your order page shows where it is, and we will write to you when it ships.`)
        : w.status === 'solved' && w.resolution === 'refunded'
          ? (ar ? `رجّعنالك فلوسك عن المشكلة اللي بلّغت عنها${about}.` : `We gave your money back for the problem you reported${about}.`)
          : w.status === 'solved'
            ? (ar ? `قفلنا المشكلة اللي بلّغت عنها${about}. لو لسه محتاج حاجة، رد على الإيميل ده أو كلّمنا على واتساب.` : `We have closed the problem you reported${about}. If you still need anything, reply to this email or talk to us on WhatsApp.`)
            : '';
    const reply = String(w.reply || '').trim();
    return customerCard(order, lang, {
      subject: ar ? `طلبك رقم ${n}: ${reply ? 'ردّينا على مشكلتك' : 'جديد في المشكلة اللي بلّغت عنها'}` : `Order no. ${n}: ${reply ? 'we replied about your problem' : 'news about the problem you reported'} · ebda3`,
      paras: [
        reply ? (ar ? `ردّينا على المشكلة اللي بلّغت عنها${about}:` : `We replied about the problem you reported${about}:`) : '',
        reply ? { text: `«${reply}»`, html: `<span style="display:block;background:#f4f5f7;border-radius:10px;padding:10px 12px" dir="auto">${esc(reply)}</span>` } : '',
        state,
        ar ? 'تقدر ترد علينا من صفحة طلبك.' : 'You can answer us from your order page.',
      ],
      buttons: [[links.track, W[lang].track]],
    });
  });
}

module.exports = { teamReportStop, againPieces, paymentReminder, problemAnswered, itemLine, orderLink, payNowText, status, transferWaiting, problemReported, orderPlaced, orderShipped, againShipped, proofMessage, paymentConfirmed, paymentPartial, orderCancelled, refundRecorded, refundCorrected, adminTest, revisionSent, rightsRequest, revisionText, emailReady, emailTo, shopWhatsApp: () => config().shopWhatsApp, siteUrl: () => config().siteUrl };
