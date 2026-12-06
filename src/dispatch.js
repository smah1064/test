'use strict';

/**
 * Sending print jobs to outside printing houses.
 *
 *  - Printing houses: name, email and/or WhatsApp number, preferred channel.
 *  - Each product can have a default printing house.
 *  - A job is sent by email (Brevo, files attached when small enough, plus
 *    links) or by WhatsApp (a wa.me link the admin opens; the message holds
 *    the download links, since WhatsApp links cannot carry attachments).
 *  - Download links are signed and expire, so only the printing house that
 *    got the message can download the files, and only for a while.
 */
const crypto = require('crypto');
const { normalizeEgyptMobile, normalizeDigits } = require('./egypt');
const { arabicDigits } = require('./i18n');
const { PRODUCTS } = require('./products');
const { threadName } = require('./embroidery');
const calendarGrid = require('./calendar-grid');
const gloss = require('./gloss'); // ed: raised gloss (#306): the printer's gloss line (gloss.jobText)
const finishWork = require('./finish-work'); // (#340 F3: the order of work, in place of the one finishes line)

const LINK_DAYS = 30;
// (The same pattern as src/app.js: an address that can receive mail.)
const EMAIL_RE = /^(?!.*\.\.)[^\s@,;<>()"]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/;
/**
 * The shop's own bilingual words (product, colour, size, print area) in the message language. In
 * Arabic their numbers become ١٢٣ like the rest of the message ("٣٠ × ٤٠ سم ×٢", not "30 × 40 سم ×٢");
 * codes such as A4 or 2XL stay as they are.
 */
const pick = (v, lang) => {
  if (!(v && typeof v === 'object')) return v;
  const s = v[lang] || v.en;
  return lang === 'ar' && v.ar && s ? arabicDigits(s) : s;
};

// ---------- Signed download links ----------
const b64 = (buf) => Buffer.from(buf).toString('base64url');
function signLink(key, { designId, side, format, rows = null, days = LINK_DAYS, film = null, pick = null }) {
  const exp = Math.floor(Date.now() / 1000) + days * 86400;
  // (A DTF film sent to a printer (#240): its own file, `F12`, not a design's.)
  if (film) {
    const fb = b64(JSON.stringify({ fl: String(film), e: exp }));
    return { token: `${fb}.${b64(crypto.createHmac('sha256', key).update(fb).digest()).slice(0, 32)}`, expires: new Date(exp * 1000).toISOString() };
  }
  // (`rows`: one part's names of a names list split between printers, #119: [from, to].)
  // (`pick`: a remake's own file, #337 R2: the key of the ZIP of the remade photos only.)
  const body = b64(JSON.stringify({ d: designId, s: side, f: format, e: exp, ...(rows ? { r: [rows.from, rows.to] } : {}), ...(pick ? { k: String(pick) } : {}) }));
  const sig = b64(crypto.createHmac('sha256', key).update(body).digest()).slice(0, 32);
  return { token: `${body}.${sig}`, expires: new Date(exp * 1000).toISOString() };
}
/** Returns { designId, side, format } or null when the link is bad or expired. */
function readLink(key, token) {
  const m = /^([A-Za-z0-9_-]{10,400})\.([A-Za-z0-9_-]{32})$/.exec(String(token || ''));
  if (!m) return null;
  const want = b64(crypto.createHmac('sha256', key).update(m[1]).digest()).slice(0, 32);
  if (!crypto.timingSafeEqual(Buffer.from(want), Buffer.from(m[2]))) return null;
  let p;
  try {
    p = JSON.parse(Buffer.from(m[1], 'base64url').toString('utf8'));
  } catch (e) {
    return null;
  }
  if (!p || typeof p.e !== 'number' || p.e * 1000 < Date.now()) return null;
  if (typeof p.fl === 'string' && /^F\d{1,7}$/.test(p.fl)) return { film: p.fl };
  const rows = Array.isArray(p.r) && p.r.length === 2 && p.r.every((n) => Number.isInteger(n) && n >= 0) && p.r[0] < p.r[1] ? { from: p.r[0], to: p.r[1] } : null;
  return { designId: String(p.d), side: String(p.s), format: String(p.f), ...(rows ? { rows } : {}), ...(typeof p.k === 'string' && /^[a-f0-9]{12}$/.test(p.k) ? { pick: p.k } : {}) };
}

// ---------- Printing houses ----------
/**
 * WhatsApp number in international digits for wa.me, '' when empty, or null when it can't be a
 * WhatsApp mobile. Egyptian mobiles (010/011/012/015, with or without the 0, +20 or 0020, Arabic
 * digits, spaces, dashes) become 201XXXXXXXXX. Egyptian landlines (02…, 03…, +20 2…) and local
 * numbers without a country code are refused; other countries need their code (+971…, 00966…).
 */
function whatsappDigits(input) {
  // Spaces, dashes, brackets and the invisible direction marks phones add when a number is copied.
  let d = normalizeDigits(String(input || '')).replace(/[\s\-().\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff\u061c\u00a0\u2010-\u2015\u2212]/g, '');
  if (!d) return '';
  const eg = normalizeEgyptMobile(d) || (/^1[0125]\d{8}$/.test(d) ? '0' + d : null); // 1001234567: the 0 left out
  if (eg) return '20' + eg.slice(1);
  let international = false;
  if (d.startsWith('+')) [d, international] = [d.slice(1), true];
  else if (d.startsWith('00')) [d, international] = [d.slice(2), true];
  if (!/^[1-9]\d{7,14}$/.test(d)) return null;
  if (d.startsWith('20')) return null; // Egypt, but not a mobile (a landline or a digit missing / extra)
  if (!international && d.length < 11) return null; // a local number without its country code
  return d;
}

/** The laser / CNC file kinds a printer or workshop can say it takes (#352). */
const HOUSE_TAKES = ['svg', 'dxf', 'pdf'];

/** Checks and cleans a printing house from the admin form; returns { house } or { error }. */
function cleanHouse(input) {
  const name = String((input && input.name) || '').trim().slice(0, 80);
  const email = String((input && input.email) || '').trim().replace(/[.,;\s]+$/, '').slice(0, 120);
  const whatsapp = whatsappDigits(input && input.whatsapp);
  const notes = String((input && input.notes) || '').trim().slice(0, 300);
  if (!name) return { error: 'houseName' };
  if (email && !EMAIL_RE.test(email)) return { error: 'houseEmail' };
  if (whatsapp === null) return { error: 'houseWhatsApp' };
  if (!email && !whatsapp) return { error: 'houseContact' };
  let prefer = input && input.prefer === 'whatsapp' ? 'whatsapp' : 'email';
  if (prefer === 'email' && !email) prefer = 'whatsapp';
  if (prefer === 'whatsapp' && !whatsapp) prefer = 'email';
  // #352 (Management, 5 Dec 2026): the laser / CNC files this printer or workshop takes; ticked by themselves when sending to it.
  const takes = [...new Set(Array.isArray(input && input.takes) ? input.takes.map(String) : [])].filter((f) => HOUSE_TAKES.includes(f));
  return { house: { name, email, whatsapp, prefer, notes, takes } };
}

// ---------- The message ----------
/**
 * #373 (Management, 6 Dec 2026): steps in a row done at one place, in one message: «المرحلتين ١ و٢ من ٢: DTG وبعدها
 * تطريز، دفعة أ.», and that the pieces come back once, after the last of them.
 */
function stageWith(x, lang) {
  const all = [{ n: x.n, method: x.method }, ...x.with];
  if (lang === 'ar') {
    const ns = all.map((s) => digits(s.n, 'ar')).join(' و');
    return `🔁 ${all.length === 2 ? 'المرحلتين' : 'المراحل'} ${ns} من ${digits(x.of, 'ar')}: ${all.map((s) => s.method).join(' وبعدها ')}${x.part ? `، دفعة ${x.part}` : ''}. اعملوا المراحل دي ورا بعض عندكم، والقطع ترجع لنا مرة واحدة بعد آخر مرحلة.${x.n > 1 ? ' القطع جاية لكم معمولة من المرحلة اللي قبلها.' : ''}`;
  }
  const ns = all.length === 2 ? `${all[0].n} and ${all[1].n}` : `${all.slice(0, -1).map((s) => s.n).join(', ')} and ${all[all.length - 1].n}`;
  return `🔁 Steps ${ns} of ${x.of}: ${all.map((s) => s.method).join(', then ')}${x.part ? `, part ${x.part}` : ''}. Please do these steps one after the other at your place; the pieces come back to us once, after the last one.${x.n > 1 ? ' The pieces come to you already made in the step before.' : ''}`;
}

const T = {
  en: {
    dir: 'ltr', hello: (n) => `Hello ${n},`, intro: 'Please print the following job for ebda3:',
    cm: 'cm', order: 'Order', product: 'Product', sku: 'Code', colour: 'Colour / size', method: 'Print method', sides: 'Print areas', qty: 'Quantity',
    threads: 'Thread colours, in sewing order', next: ' → ', options: 'Options',
    gloss: 'Finishes (K100 masks)', // ed: #340: the label of the printer's finishes line
    mirror: 'Mirrored print', mirrored: 'YES: the file named "mirrored" is already mirrored, print it as it is (do not mirror again)',
    placement: (v) => `moved ${v} from the standard position, see the preview PDF`,
    note: 'Note', files: 'Files', attached: 'attached to this email', expires: (d) => `Download links work until ${d}.`,
    thanks: 'Thank you!', subject: (o, p) => `Print job ${o} · ${p}`,
    express: (d) => `⚡ Express order: the customer expects it by ${d}`,
    sample: '🧪 Sample first: print ONE piece first and send us a photo of it. Print the rest only after we confirm.',
    due: (d) => `📅 Needed ready by: ${d}`,
    stage: (x) => (x.with && x.with.length ? stageWith(x, 'en')
      : `🔁 Step ${x.n} of ${x.of}: ${x.method}${x.part ? `, part ${x.part}` : ''}.${x.n > 1 ? ' The pieces come to you already made in the step before.' : ''}`),
    // (#373: steps in a row at one place: one finished piece as the sample, after all of them.)
    sampleAll: '🧪 Sample first: make ONE piece through all these steps and send us a photo of the finished piece. Make the rest only after we confirm.',
    // (#337 R3: a remake, only these pieces, why, and at whose cost.)
    redo: (list) => `🔁 Remake of a job made before, not a new order.${list ? ' Only these pieces:' : ''}`,
    redoWhy: (r) => `What was wrong: ${r}`, redoFree: 'At your cost, as agreed: no new charge.',
    // (#337 R2: a names list or a photo set: only these names, or these photos.)
    redoNames: (x) => `📋 Only these names are remade (${x.n} of ${x.of}): ${x.list.join(', ')}${x.more ? ` and ${x.more} more` : ''}.`,
    redoPhotos: (x) => `📷 Only these photos are remade: ${x.list.map((p) => `${p.n} (${[p.size, p.copies > 1 ? `${p.copies} copies` : ''].filter(Boolean).join(', ')})`).join(', ')}.`,
    // (#286: one message for several pieces: the order said once, then each piece.)
    // (#358, the #286 note: in a send, each ticked row is a «شغلانة» / "job".)
    orderPieces: (o, n) => `*Order:* ${o} · ${n === 1 ? '1 job' : `${n} jobs`}`,
    // (#286 S1: pieces of several orders in one message: the total first, then each order under its own line.)
    ordersTotal: (p, m) => `*Total:* ${p === 1 ? '1 job' : `${p} jobs`} from ${m} orders`,
    pieceOf: (i, n, p) => `*Job ${i} of ${n}: ${p}*`,
    names: (x) => `📋 Names ${x.from}–${x.to} of ${x.of} (this part only)${x.list.length ? `: ${x.list.join(', ')}${x.more ? ` and ${x.more} more` : ''}` : ''}.`,
  },
  ar: {
    dir: 'rtl', hello: (n) => `أهلًا ${n}،`, intro: 'من فضلك اطبعوا الشغل ده لـ إبداع:',
    cm: 'سم', order: 'الطلب', product: 'المنتج', sku: 'الكود', colour: 'اللون / المقاس', method: 'طريقة الطباعة', sides: 'أماكن الطباعة', qty: 'الكمية',
    threads: 'ألوان الخيط بترتيب التطريز', next: ' ← ', options: 'الاختيارات',
    gloss: 'التشطيبات (ماسكات K100)', // ed: #340: the label of the printer's finishes line
    mirror: 'طباعة معكوسة', mirrored: 'أيوه: الملف اللي اسمه «mirrored» معكوس جاهز، اطبعوه زي ما هو (من غير عكس تاني)',
    placement: (v) => `متحرك ${v} عن المكان القياسي، شوف ملف المعاينة`,
    note: 'ملاحظة', files: 'الملفات', attached: 'مرفقة في الإيميل ده', expires: (d) => `روابط التحميل شغالة لحد ${d}.`,
    thanks: 'شكرًا!', subject: (o, p) => `شغل طباعة ${o} · ${p}`,
    express: (d) => `⚡ طلب سريع: لازم يوصل للعميل لحد ${d}`,
    sample: '🧪 عينة الأول: اطبعوا قطعة واحدة بس الأول وابعتولنا صورتها، والباقي يتطبع بعد ما نأكد عليكم.',
    due: (d) => `📅 مطلوب تبقى جاهزة يوم: ${d}`,
    stage: (x) => (x.with && x.with.length ? stageWith(x, 'ar')
      : `🔁 المرحلة ${digits(x.n, 'ar')} من ${digits(x.of, 'ar')}: ${x.method}${x.part ? `، دفعة ${x.part}` : ''}.${x.n > 1 ? ' القطع جاية لكم معمولة من المرحلة اللي قبلها.' : ''}`),
    sampleAll: '🧪 عينة الأول: اعملوا قطعة واحدة بس بكل المراحل دي وابعتولنا صورتها خلصانة، والباقي يتعمل بعد ما نأكد عليكم.',
    redo: (list) => `🔁 إعادة لشغلانة اتعملت قبل كده، مش طلب جديد.${list ? ' القطع دي بس:' : ''}`,
    redoWhy: (r) => `المشكلة: ${r}`, redoFree: 'على حسابكم زي ما اتفقنا: من غير حساب جديد.',
    redoNames: (x) => `📋 الأسماء اللي تتعاد بس (${digits(x.n, 'ar')} من ${digits(x.of, 'ar')}): ${x.list.join('، ')}${x.more ? ` و${digits(x.more, 'ar')} كمان` : ''}.`,
    redoPhotos: (x) => `📷 الصور اللي تتعاد بس: ${x.list.map((p) => `${digits(p.n, 'ar')} (${[p.size ? digits(p.size, 'ar') : '', p.copies > 1 ? arCopies(p.copies) : ''].filter(Boolean).join('، ')})`).join('، ')}.`,
    orderPieces: (o, n) => `*الطلب:* ${o}، ${arJobs(n)}`,
    ordersTotal: (p, m) => `*المجموع:* ${arJobs(p)} من ${m === 2 ? 'طلبين' : m <= 10 ? `${digits(m, 'ar')} طلبات` : `${digits(m, 'ar')} طلب`}`,
    pieceOf: (i, n, p) => `*الشغلانة ${digits(i, 'ar')} من ${digits(n, 'ar')}: ${p}*`,
    names: (x) => `📋 الأسماء ${digits(x.from, 'ar')}–${digits(x.to, 'ar')} من ${digits(x.of, 'ar')} (الدفعة دي بس)${x.list.length ? `: ${x.list.join('، ')}${x.more ? ` و${digits(x.more, 'ar')} كمان` : ''}` : ''}.`,
  },
};
/** Print methods by their names (the process ids of src/products.js PRODUCTION / METHODS). */
const METHOD_NAMES = {
  dtg: { en: 'DTG (direct to garment)', ar: 'DTG (طباعة مباشرة على القماش)' },
  dtf: { en: 'DTF transfer', ar: 'DTF (نقل حراري)' },
  sublimation: { en: 'Sublimation', ar: 'تسامي (سبليميشن)' },
  paper: { en: 'Paper printing', ar: 'طباعة على الورق' },
  uv: { en: 'UV printing', ar: 'طباعة UV' },
  canvas: { en: 'Canvas printing', ar: 'طباعة كانفاس' },
  textile: { en: 'Textile roll printing', ar: 'طباعة أقمشة (رول)' },
  embroidery: { en: 'Embroidery', ar: 'تطريز' },
  engrave: { en: 'Laser engraving', ar: 'حفر بالليزر' },
  lasercut: { en: 'Laser cutting', ar: 'قص بالليزر' },
  cnc: { en: 'CNC routing', ar: 'حفر وقص CNC' },
  photo: { en: 'Photo prints (photo paper)', ar: 'طباعة صور (ورق فوتوغرافي)' },
  book: { en: 'Printed book', ar: 'كتاب مطبوع' },
  // (No printing in house, #240: a DTF film printed at one place is pressed on the garment at a workshop, a step of its own.)
  press: { en: 'Heat pressing (DTF transfer onto the garment)', ar: 'كبس (لزق الـ DTF على القطعة بالمكبس الحراري)' },
};
/**
 * How the item is made, as process ids: an embroidered item whose other sides (or the same side, next to
 * the stitches) are printed is ['embroidery', 'dtg'], so the print is never skipped (QA 25 Nov: a printed
 * front with embroidery said only "Embroidery"). Each stored side of an embroidery design records how it is
 * made (the stitched layer 'embroidery', the printed sides the product's process); items saved before sides
 * carried their process were embroidery only.
 */
function processesOf(item) {
  if (item.kind === 'photoset') return ['photo'];
  if (item.kind === 'book') return ['book'];
  if (item.method !== 'embroidery') return item.process ? [String(item.process).toLowerCase()] : [];
  const printed = (item.sides || []).map((s) => s && s.process && String(s.process).toLowerCase()).filter((p) => p && p !== 'embroidery');
  return ['embroidery', ...new Set(printed)];
}
function methodName(item, lang) {
  const name = (id) => (METHOD_NAMES[id] ? METHOD_NAMES[id][lang] || METHOD_NAMES[id].en : id.toUpperCase());
  return processesOf(item).map(name).join(' + ');
}
/**
 * A calendar day (YYYY-MM-DD) in the message language: "Thursday 26 November" / "الخميس ٢٦ نوفمبر". The
 * express date and the download links' last day are both written this way.
 */
function dayText(ymd, lang) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(ymd || ''))) return digits(ymd || '', lang);
  try {
    return digits(new Date(ymd + 'T12:00:00Z').toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }), lang);
  } catch (e) {
    return digits(ymd, lang);
  }
}
const isExpress = (order) => Boolean(order && order.delivery && order.delivery.speed === 'express');
/** The customer asked for one sample to be printed (and checked) before the rest. */
const wantsSample = (item) => Boolean(item && (item.sample === true || (item.approval && item.approval.sample === true)));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cm = (inches) => Math.round(inches * 2.54 * 10) / 10;
/** Digits in the message language: Arabic-Indic in Arabic, Latin in English. */
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
/** «قطعة واحدة» «قطعتين» «٣ قطع» … «١١ قطعة». */
const arCopies = (n) => (n === 1 ? 'نسخة واحدة' : n === 2 ? 'نسختين' : n <= 10 ? `${digits(n, 'ar')} نسخ` : `${digits(n, 'ar')} نسخة`);
const arJobs = (n) => (n === 1 ? 'شغلانة واحدة' : n === 2 ? 'شغلانتين' : n <= 10 ? `${digits(n, 'ar')} شغلانات` : `${digits(n, 'ar')} شغلانة`);
const digits = (v, lang) => (lang === 'ar' ? String(v).replace(/\d/g, (d) => ARABIC_DIGITS[d]).replace(/(\S)\.(\S)/g, '$1٫$2') : String(v));
/** A count with its thousands mark: «١٠٬٠٠٠» / "10,000" (QA #149: the printer read «١٠٠٠٠ نسخة»). */
const countDigits = (n, lang) => (Number.isInteger(Number(n)) ? digits(Number(n).toLocaleString('en-US').replace(/,/g, lang === 'ar' ? '٬' : ','), lang) : digits(n, lang));
/** "3 cm lower, 2 cm left" in the message language. */
function placement(o, lang) {
  const ar = lang === 'ar';
  const parts = [];
  if (o.y) parts.push(ar ? `${digits(Math.abs(o.y), lang)} سم ${o.y > 0 ? 'لتحت' : 'لفوق'}` : `${Math.abs(o.y)} cm ${o.y > 0 ? 'lower' : 'higher'}`);
  if (o.x) parts.push(ar ? `${digits(Math.abs(o.x), lang)} سم ${o.x > 0 ? 'يمين' : 'شمال'}` : `${Math.abs(o.x)} cm ${o.x > 0 ? 'right' : 'left'}`);
  return parts.join(ar ? ' و' : ', ');
}

/**
 * How many to print. Pieces add up (S ×2 + XL ×1 = 3), but packs don't: 2 × "1 voucher" and 1 × "10 vouchers"
 * are 12 vouchers, not 3, so a mix of pack sizes is written out pack by pack (QA 25 Nov). A pack size says the
 * copies to print, with the packs after it: "100 copies (1 pack of 100)", not "1" (QA 28 Nov, issue #15).
 */
const COUNT_WORDS = {
  en: { copy: ['copy', 'copies'], piece: ['piece', 'pieces'], pack: ['pack', 'packs'] },
  // Arabic: 1 and 2 have their own words; 3–10 take the plural, 11 and up the singular.
  ar: {
    copy: ['نسخة واحدة', 'نسختين', 'نسخ', 'نسخة'],
    piece: ['قطعة واحدة', 'قطعتين', 'قطع', 'قطعة'],
    pack: ['باكو واحد', 'باكوين', 'باكوهات', 'باكو'],
  },
};
function countText(n, word, lang) {
  const w = COUNT_WORDS[lang === 'ar' ? 'ar' : 'en'][word];
  if (lang !== 'ar') return `${Number(n).toLocaleString('en-US')} ${n === 1 ? w[0] : w[1]}`;
  if (n === 1) return w[0];
  if (n === 2) return w[1];
  return `${countDigits(n, lang)} ${n % 100 >= 3 && n % 100 <= 10 ? w[2] : w[3]}`;
}
function quantityText(item, lang) {
  const given = Array.isArray(item.quantities) && item.quantities.length ? item.quantities : null;
  const lines = given || [{ size: item.size, qty: item.copies || 1 }];
  const product = PRODUCTS.find((p) => p.id === item.productId);
  const sizeOf = (l) => (l.size && product && product.sizes.find((z) => z.id === l.size.id)) || null;
  const isPack = (l) => Boolean((sizeOf(l) || {}).pack);
  // Copies in one pack of the line's size (the shop's size first, else what the order carries); 0 = not known.
  const perPack = (l) => {
    const z = sizeOf(l);
    const c = Number((z && z.pack && z.copies) || (l.size && l.size.pack && l.size.copies) || 0);
    return c > 0 ? c : 0;
  };
  const unit = (l) => (((sizeOf(l) || {}).unit || (l.size && l.size.unit)) === 'piece' ? 'piece' : 'copy');
  const qtyOf = (l) => Number(l.qty) || 0;
  const packs = lines.every((l) => isPack(l) || (l.size && l.size.pack));
  const counted = packs && lines.every((l) => perPack(l) > 0);
  const total = counted ? lines.reduce((n, l) => n + qtyOf(l) * perPack(l), 0) : 0;
  if (new Set(lines.map((l) => l.size && l.size.id)).size > 1 && lines.some(isPack)) {
    const list = lines.map((l) => `${pick(l.size && l.size.label, lang)} ×${countDigits(l.qty, lang)}`).join(' + ');
    // One total only when every pack prints the same thing (the same paper size / page count: "family").
    const oneFamily = new Set(lines.map((l) => (sizeOf(l) || {}).family)).size === 1;
    return counted && oneFamily ? `${countText(total, unit(lines[0]), lang)} (${list})` : list;
  }
  const n = given ? lines.reduce((k, l) => k + qtyOf(l), 0) : item.copies || 1;
  if (!counted) return countDigits(n, lang);
  const each = perPack(lines[0]);
  // (#380: a size of one copy (a wall calendar, a booklet «× نسخة واحدة») is no pack: «نسختين», not «باكوين، كل باكو ١».)
  if (each === 1 && lines.every((l) => perPack(l) === 1)) return countText(total, unit(lines[0]), lang);
  const packsText = lang === 'ar'
    ? (n === 1 ? `${countText(1, 'pack', lang)} فيه ${countDigits(each, lang)}` : `${countText(n, 'pack', lang)}، كل باكو ${countDigits(each, lang)}`)
    : `${countText(n, 'pack', lang)} of ${each.toLocaleString('en-US')}`;
  return `${countText(total, unit(lines[0]), lang)} (${packsText})`;
}

/**
 * A pack product's quantity as the dashboard says it (#118, Management 1 Dec): the packs first, the copies after,
 * «٣ باكوهات (٣٠٠ نسخة)» / "3 packs (300 copies)". Null when it isn't counted in packs of one size (clothes count
 * pieces: «٣ قطع» stays), so the screens keep their own words.
 */
function packCountText(item, lang) {
  const given = Array.isArray(item.quantities) && item.quantities.length ? item.quantities : null;
  const lines = (given || [{ size: item.size, qty: item.copies || 1 }]).filter((l) => (Number(l.qty) || 0) > 0);
  const product = PRODUCTS.find((p) => p.id === item.productId);
  const sizeOf = (l) => (l.size && product && product.sizes.find((z) => z.id === (l.size.id || l.size))) || null;
  const perPack = (l) => { const z = sizeOf(l); const c = Number((z && z.pack && z.copies) || (l.size && l.size.pack && l.size.copies) || 0); return c > 0 ? c : 0; };
  if (!lines.length || new Set(lines.map((l) => perPack(l))).size !== 1 || !perPack(lines[0])) return null;
  const unit = (((sizeOf(lines[0]) || {}).unit || (lines[0].size && lines[0].size.unit)) === 'piece') ? 'piece' : 'copy';
  const n = lines.reduce((k, l) => k + (Number(l.qty) || 0), 0);
  // (#380: one copy a "pack": the copies only, «نسختين».)
  if (perPack(lines[0]) === 1) return countText(n, unit, lang);
  return `${countText(n, 'pack', lang)} (${countText(n * perPack(lines[0]), unit, lang)})`;
}
const packCount = (item) => { const en = packCountText(item, 'en'); return en ? { en, ar: packCountText(item, 'ar') } : null; };

/**
 * Colour and size together: "White · 325 ml" / "أبيض، ٣٢٥ مل". In Arabic a "·" next to ١٢٣ reads badly
 * (QA 25 Nov), so the Arabic comma joins them there.
 */
const colourSize = (color, size, lang) => [pick(color && color.name, lang), pick(size && size.label, lang)].filter(Boolean).join(lang === 'ar' ? '، ' : ' · ');
/** #345: an Arabic message never keeps a « · » beside a digit (a size stored as «نتيجة واحدة · 2027» before the fix). */
const noDotByDigit = (text, lang) => (lang === 'ar' ? String(text).replace(/\s*·\s*(?=[0-9\u0660-\u0669])|(?<=[0-9\u0660-\u0669])\s*·\s*/g, '، ') : text);

/**
 * Embroidery: the thread colours in the order they are sewn, named in the message language with their hex
 * ("1. Red #d01c1f → 2. Gold #c9a227" / «١. أحمر #d01c1f ← ٢. دهبي #c9a227»). A DST file only marks where the
 * thread changes, so without this the printing house doesn't know which colours to load (QA 25 Nov). The colours
 * are the design's (digitised with the DST that is sent), else the item's. In Arabic a left-to-right mark keeps
 * the "#" in front of its code.
 */
function threadsText(item, design, lang) {
  if (!processesOf(item).includes('embroidery')) return '';
  const emb = [design && design.emb, item.emb].find((e) => e && Array.isArray(e.colors) && e.colors.length);
  if (!emb) return '';
  const t = T[lang];
  return emb.colors.map((c, k) => `${digits(k + 1, lang)}. ${threadName(c, lang)} ${lang === 'ar' ? '\u200e' : ''}${String(c.hex || '').toLowerCase()}`).join(t.next);
}

/**
 * The options the customer chose, each with its own name ("Backing: White-backed; Lamination: Matt"). They are
 * also at the end of the size label; here the printing house reads what each one is.
 */
function optionsText(design, lang) {
  const o = design && design.options;
  if (!o || typeof o !== 'object') return '';
  return Object.values(o).filter((c) => c && c.name).map((c) => (c.optionName ? `${pick(c.optionName, lang)}: ` : '') + pick(c.name, lang)).join(lang === 'ar' ? '؛ ' : '; ');
}
/** The item's colour is one that prints mirrored (a clear sticker read through the glass): products.js `mirrored`. */
function printsMirrored(item) {
  const product = PRODUCTS.find((p) => p.id === item.productId);
  const ids = [item.color && item.color.id, ...(Array.isArray(item.quantities) ? item.quantities.map((l) => l.color && l.color.id) : [])].filter(Boolean);
  return Boolean(product && product.colors.some((c) => c.mirrored && ids.includes(c.id)));
}

/**
 * A calendar's printed sheets (QA #31): the PDF the house prints is not the customer's art area. A desk calendar is
 * 13 sheets twice the art's width (the picture on one half, the month on the other); a wall calendar is the picture
 * card and 12 month sheets of another size. Null for other products.
 */
function calendarSheetsText(productId, side, lang) {
  if (!side || !side.widthIn || !calendarGrid.calendarKind(productId)) return '';
  const pages = calendarGrid.calendarPages(productId, side);
  const size = (p) => `${digits(cm(p.widthIn), lang)} × ${digits(cm(p.heightIn), lang)} ${T[lang].cm}`;
  const n = digits(pages.length, lang);
  if (calendarGrid.calendarKind(productId) === 'wall') {
    return lang === 'ar'
      ? `كارت الصورة ${size(pages[0])} + ${digits(12, lang)} ورقة شهور ${size(pages[1])} (${n} صفحة)`
      : `picture card ${size(pages[0])} + 12 month sheets ${size(pages[1])} (${n} pages)`;
  }
  return lang === 'ar'
    ? `كل ورقة ${size(pages[0])}، ${n} ورقة (غلاف + ${digits(12, lang)} شهر)`
    : `each sheet ${size(pages[0])}, ${n} sheets (cover + 12 months)`;
}

/**
 * A booklet's pages (QA #146): «٣٢ صفحة، كل صفحة ١٤٫٨ × ٢١ سم», not 32 names each with its size (755 characters of
 * the message). The size's pages when the product is paged (all are printed, designed or not), else the designed ones.
 */
function pagesText(item, design, lang) {
  const product = PRODUCTS.find((p) => p.id === (item.productId || design.productId));
  const list = (design.sides || []).filter((s) => s.widthIn && s.process !== 'embroidery' && s.process !== 'finish'); // ed: #340: a finish layer (process 'finish') is no print area
  if (list.length <= 4 && !(product && product.paged)) return '';
  const sizeId = item.size && (item.size.id || item.size);
  const z = product && product.paged ? (product.sizes || []).find((x) => x.id === sizeId) : null;
  const n = (z && z.pages) || list.length;
  if (!list.length || n <= 4) return '';
  const each = `${digits(cm(list[0].widthIn), lang)} × ${digits(cm(list[0].heightIn), lang)} ${T[lang].cm}`;
  const same = list.every((s) => cm(s.widthIn) === cm(list[0].widthIn) && cm(s.heightIn) === cm(list[0].heightIn));
  return lang === 'ar' ? `${digits(n, lang)} ${n % 100 >= 3 && n % 100 <= 10 ? 'صفحات' : 'صفحة'}${same ? `، كل صفحة ${each}` : ''}` : `${n} pages${same ? `, each ${each}` : ''}`;
}

/** The job's facts, in the admin's language. */
function jobLines(order, item, design, lang) {
  const t = T[lang];
  const sheets = calendarSheetsText(item.productId || design.productId, (design.sides || [])[0], lang) || pagesText(item, design, lang);
  const sides = sheets || (design.sides || [])
    .filter((s) => s.widthIn && s.process !== 'finish') // ed: #340: the finish masks are told in their own line
    .map((s) => `${pick(s.name, lang)} ${digits(cm(s.widthIn), lang)} × ${digits(cm(s.heightIn), lang)} ${t.cm}${s.offsetCm ? ` (${t.placement(placement(s.offsetCm, lang))})` : ''}`)
    .join(' + ');
  return [
    [t.order, `${order.number} (${digits(item.position, lang)}/${digits(order.items.length, lang)})`],
    [t.product, pick(item.productName, lang)],
    // Its product code (#136): one, or each line's when its colours or sizes differ.
    // (#150: in Arabic each code starts with a left-to-right mark: digits after Arabic letters otherwise count as Arabic
    // numbers and the hyphens run right to left, so «1001-02-02» showed as «02-02-1001» in WhatsApp, e-mail and text.)
    [t.sku, (item.skuLines ? [...new Set(item.skuLines.map((l) => l.sku))] : item.sku ? [item.sku] : []).filter(Boolean).map((c) => (lang === 'ar' ? `\u200e${c}` : c)).join(lang === 'ar' ? '، ' : ', ')],
    // Several colours / sizes: every line with its count (S×2, 2XL×1), not the design's first size. In
    // Arabic the comma is already inside each line (أبيض، M ×٣٠), so the lines are kept apart with "؛".
    [t.colour, Array.isArray(item.quantities) && item.quantities.length
      ? item.quantities.map((l) => `${colourSize(l.color, l.size, lang)} ×${digits(l.qty, lang)}`).join(lang === 'ar' ? '؛ ' : ', ')
      : colourSize(item.color, item.size, lang)],
    [t.method, methodName(item, lang)],
    [t.options, optionsText(design, lang)],
    // (#340 F3: the finishes are told in their own block, finishLines below, in the order of work.)
    [t.mirror, printsMirrored(item) ? t.mirrored : ''],
    [t.threads, threadsText(item, design, lang)],
    ...(sides ? [[t.sides, sides]] : []),
    [t.qty, quantityText(item, lang)],
  ].filter(([, v]) => v);
}

/**
 * #340 F3 (the dashboard's build file 4.5): the order of work of an item with finishes, its files' endings, the files' rule, the
 * edge band and whose foil it is; on the black card, the paper and who brings the card. [] without finishes.
 */
function finishLines(item, design, lang) {
  // (A work plan's step: the whole design, and the step's sides, so the numbers are the item's own; app.js marks it `finStep`.)
  const fs = design && design.finStep;
  const full = fs ? fs.full : design;
  if (!full || !(full.sides || []).some((sd) => sd && sd.process === 'finish')) return [];
  if (fs && !(design.sides || []).length) return [];
  const per = (item && item.size && Number(item.size.copies)) || 1;
  const cards = per * ((item && Number(item.copies)) || 1);
  return finishWork.messageLines(full, lang, { digits, card: item && item.blanksOurs ? 'ours' : item && item.blanksOurs === false ? 'theirs' : null, cards, ...(fs ? { step: { sides: fs.sides, last: fs.last } } : {}) });
}

/**
 * #337 (R3): a remake's lines for the maker: [before the job's lines, after them]. Free when the maker that made it pays and
 * is the one it goes to (a different maker is charged as for any job).
 */
function remakeLines(item, house, lang) {
  const r = item && item.remake;
  if (!r) return { head: null, why: null, free: null };
  const t = T[lang];
  const free = r.pays !== 'us' && (!r.houseId || !house || r.houseId === house.id);
  const ticks = r.names ? t.redoNames(r.names) : r.photos && r.photos.length ? t.redoPhotos({ list: r.photos }) : null;
  return { head: t.redo(r.list && !ticks), ticks, why: r.why ? t.redoWhy(r.why) : null, free: free ? t.redoFree : null };
}
function whatsappText({ house, order, item, design, files, note, lang, expires, due, stage }) {
  const t = T[lang];
  const rm = remakeLines(item, house, lang);
  return noDotByDigit([
    t.hello(house.name),
    t.intro,
    '',
    ...(isExpress(order) ? [`*${t.express(dayText(order.delivery.by, lang))}*`, ''] : []),
    ...(wantsSample(item) ? [`*${stage && stage.with ? t.sampleAll : t.sample}*`, ''] : []),
    // The day agreed with the printing house («عند المطابع والورش»: typed when sending, Management 30 Nov).
    ...(due ? [`*${t.due(dayText(due, lang))}*`, ''] : []),
    // (One step of a job split between printers and workshops: which, Management 30 Nov.)
    ...(stage ? [`*${t.stage(stage)}*`, ...(stage.names ? [`*${t.names(stage.names)}*`] : []), ''] : []),
    ...(rm.head ? [`*${rm.head}*`] : []),
    ...jobLines(order, item, design, lang).map(([k, v]) => `*${k}:* ${v}`),
    ...((fl) => (fl.length ? ['', ...fl.map((l, i) => (i === 0 || /^(ترتيب الشغل:|Order of work:)$/.test(l) ? `*${l}*` : l))] : []))(finishLines(item, design, lang)),
    ...(rm.ticks ? [`*${rm.ticks}*`] : []),
    ...(rm.why ? [rm.why] : []),
    ...(rm.free ? [`*${rm.free}*`] : []),
    ...(note ? ['', `*${t.note}:* ${note}`] : []),
    '',
    `*${t.files}:*`,
    ...files.map((f) => `• ${f.label}: ${f.url}`),
    '',
    t.expires(dayText(expires.slice(0, 10), lang)),
    t.thanks,
  ].join('\n'), lang);
}

/**
 * #286 (approved design, cards 4 and 21): one WhatsApp message for several pieces of one order sent together to one
 * printer or workshop: the order said once, then «القطعة ١ من ٣» to «القطعة ٣ من ٣», each with today's lines (without
 * its «الطلب» line) and its own files. pieces: [{ item, design, files, stage }]. The single message is unchanged.
 */
function whatsappTextMany({ house, order, pieces, note, lang, expires, due, needsSample }) {
  const t = T[lang];
  const n = pieces.length;
  // #286 S1 (Management's yes, 5 Dec): pieces of several orders. Each piece may carry its own `order`; the orders come in
  // the order the pieces are given (the server sorts them by order number). One order: today's message, character for
  // character.
  const orderOf = (p) => p.order || order;
  const orders = [];
  for (const p of pieces) if (!orders.some((o) => o.id === orderOf(p).id)) orders.push(orderOf(p));
  const block = (p, i) => [
    t.pieceOf(i + 1, n, pick(p.item.productName, lang)),
    ...(p.stage ? [`${t.stage(p.stage)}`, ...(p.stage.names ? [t.names(p.stage.names)] : [])] : []),
    ...((rm) => (rm.head ? [`*${rm.head}*`] : []))(remakeLines(p.item, house, lang)), // (#337 R3: inside its own piece)
    ...jobLines(orderOf(p), p.item, p.design, lang).filter(([k]) => k !== t.order && k !== t.product).map(([k, v]) => `*${k}:* ${v}`),
    ...finishLines(p.item, p.design, lang),
    ...((rm) => [...(rm.ticks ? [`*${rm.ticks}*`] : []), ...(rm.why ? [rm.why] : []), ...(rm.free ? [`*${rm.free}*`] : [])])(remakeLines(p.item, house, lang)),
    `*${t.files}:*`,
    ...p.files.map((f) => `• ${f.label}: ${f.url}`),
    '',
  ];
  const tail = [
    ...(note ? [`*${t.note}:* ${note}`, ''] : []),
    ...(needsSample ? [`*${t.sample}*`, ''] : []),
    t.expires(dayText(expires.slice(0, 10), lang)),
    t.thanks,
  ];
  if (orders.length <= 1) {
    const one = orders[0] || order;
    return noDotByDigit([
      t.hello(house.name),
      t.intro,
      '',
      ...(isExpress(one) ? [`*${t.express(dayText(one.delivery.by, lang))}*`, ''] : []),
      ...(due ? [`*${t.due(dayText(due, lang))}*`, ''] : []),
      t.orderPieces(one.number, n),
      '',
      ...pieces.flatMap(block),
      ...tail,
    ].join('\n'), lang);
  }
  let i = 0;
  const perOrder = orders.flatMap((o) => {
    const mine = pieces.filter((p) => orderOf(p).id === o.id);
    return [
      t.orderPieces(o.number, mine.length),
      ...(isExpress(o) ? [`*${t.express(dayText(o.delivery.by, lang))}*`] : []),
      '',
      ...mine.flatMap((p) => block(p, i++)),
    ];
  });
  return noDotByDigit([
    t.hello(house.name),
    t.intro,
    '',
    t.ordersTotal(n, orders.length),
    '',
    ...(due ? [`*${t.due(dayText(due, lang))}*`, ''] : []),
    ...perOrder,
    ...tail,
  ].join('\n'), lang);
}

function emailBody({ house, order, item, design, files, note, lang, expires, attached, due, stage }) {
  const t = T[lang];
  const rmE = remakeLines(item, house, lang); // (#337 R3: the same lines in the e-mail)
  const rows = jobLines(order, item, design, lang).map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#666">${esc(k)}</td><td style="padding:4px 0;font-weight:600">${esc(v)}</td></tr>`).join('');
  const list = files.map((f) => `<li style="margin:4px 0"><a href="${esc(f.url)}">${esc(f.label)}</a> <span style="color:#888">(${esc(f.name)})</span></li>`).join('');
  const html = `<div dir="${t.dir}" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#111">
<p>${esc(t.hello(house.name))}</p><p>${esc(t.intro)}</p>
${isExpress(order) ? `<p style="background:#fff3bf;color:#7a5800;padding:6px 10px;border-radius:6px;font-weight:700">${esc(t.express(dayText(order.delivery.by, lang)))}</p>` : ''}
${wantsSample(item) ? `<p style="background:#e7f5ff;color:#0b4f71;padding:6px 10px;border-radius:6px;font-weight:700">${esc(stage && stage.with ? t.sampleAll : t.sample)}</p>` : ''}
${due ? `<p style="font-weight:700">${esc(t.due(dayText(due, lang)))}</p>` : ''}
${stage ? `<p style="font-weight:700">${esc(t.stage(stage))}</p>` : ''}
${stage && stage.names ? `<p style="font-weight:700">${esc(t.names(stage.names))}</p>` : ''}
${rmE.head ? `<p style="font-weight:700">${esc(rmE.head)}</p>` : ''}
<table style="border-collapse:collapse;margin:8px 0 14px">${rows}</table>
${((fl) => (fl.length ? `<p style="margin:0 0 14px">${fl.map((l) => esc(l)).join('<br>')}</p>` : ''))(finishLines(item, design, lang))}
${rmE.ticks ? `<p style="font-weight:700">${esc(rmE.ticks)}</p>` : ''}${rmE.why ? `<p>${esc(rmE.why)}</p>` : ''}${rmE.free ? `<p style="font-weight:700">${esc(rmE.free)}</p>` : ''}
${note ? `<p><strong>${esc(t.note)}:</strong> ${esc(note)}</p>` : ''}
<p style="margin-bottom:4px"><strong>${esc(t.files)}</strong>${attached ? ` (${esc(t.attached)})` : ''}:</p><ul style="margin-top:0">${list}</ul>
<p style="color:#666;font-size:13px">${esc(t.expires(dayText(expires.slice(0, 10), lang)))}</p><p>${esc(t.thanks)}</p></div>`;
  const text = [
    t.hello(house.name), t.intro, '',
    ...(isExpress(order) ? [t.express(dayText(order.delivery.by, lang)), ''] : []),
    ...(wantsSample(item) ? [stage && stage.with ? t.sampleAll : t.sample, ''] : []),
    ...(due ? [t.due(dayText(due, lang)), ''] : []),
    ...(stage ? [t.stage(stage), ...(stage.names ? [t.names(stage.names)] : []), ''] : []),
    ...(rmE.head ? [rmE.head] : []),
    ...jobLines(order, item, design, lang).map(([k, v]) => `${k}: ${v}`),
    ...((fl) => (fl.length ? ['', ...fl] : []))(finishLines(item, design, lang)),
    ...(rmE.ticks ? [rmE.ticks] : []), ...(rmE.why ? [rmE.why] : []), ...(rmE.free ? [rmE.free] : []),
    ...(note ? ['', `${t.note}: ${note}`] : []),
    '', `${t.files}${attached ? ` (${t.attached})` : ''}:`,
    ...files.map((f) => `- ${f.label}: ${f.url}`),
    '', t.expires(dayText(expires.slice(0, 10), lang)), t.thanks,
  ].join('\n');
  return { subject: t.subject(order.number, pick(item.productName, lang)), html, text };
}

module.exports = { packCount, METHOD_NAMES, dayText, calendarSheetsText, printsMirrored, optionsText, LINK_DAYS, signLink, readLink, whatsappDigits, cleanHouse, HOUSE_TAKES, processesOf, methodName, whatsappText, whatsappTextMany, emailBody };
