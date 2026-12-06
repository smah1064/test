'use strict';
/**
 * #342 (Management, 6 Dec 2026): one kind of field for every ready design, and its recognition when the team uploads
 * templates (a zip of PSDs). Each editable text of a design may carry a field:
 *
 *   { key, kind, label: { ar, en }, required, max, minScale }
 *
 * kind is one of KINDS. Two texts with the same key are the same value (the bride's name on the front and on the
 * envelope; in phase 3 the same names on the whole wedding set). `recognise(layerName, text)` guesses the field of a
 * PSD text layer from its layer name and from its words; null means it could not tell, and the upload then asks the team
 * (Management: "it can recognize the text field and ask if it didn't recognize any"). Pure functions: no store, no
 * request.
 */

const t = (en, ar) => ({ en, ar });
const KINDS = ['name', 'age', 'date', 'time', 'place', 'phone', 'text', 'longtext', 'qr', 'photo'];
/** A field's default label by kind (the team can rename it). */
const LABELS = {
  name: t('Name', 'الاسم'), age: t('Age', 'السن'), date: t('Date', 'التاريخ'), time: t('Time', 'الساعة'),
  place: t('Place', 'المكان'), phone: t('Phone for replies', 'رقم للرد'), text: t('Text', 'نص'),
  longtext: t('Message', 'الرسالة'), qr: t('QR code', 'كود QR'), photo: t('Photo', 'الصورة'),
};
// Who a name belongs to, when the layer says so: a label of its own and a key of its own.
const WHO = [
  { key: 'bride', re: /bride|عروس|العروسة/i, label: t('Bride’s name', 'اسم العروسة') },
  { key: 'groom', re: /groom|عريس|العريس/i, label: t('Groom’s name', 'اسم العريس') },
  { key: 'child', re: /child|kid|baby|طفل|بيبي|المولود/i, label: t('Child’s name', 'اسم الطفل') },
  { key: 'guest', re: /guest|ضيف|المعزوم/i, label: t('Guest’s name', 'اسم الضيف') },
];
// The layer's name: the words designers use, Arabic and English.
const BY_NAME = [
  ['phone', /phone|mobile|tel\b|whats|rsvp|تليفون|تلفون|موبايل|هاتف|رقم|واتس/i],
  ['date', /date|day\b|تاريخ|اليوم|يوم/i],
  ['time', /time|hour|الساعة|ساعة|وقت|الوقت|ميعاد/i],
  ['place', /place|venue|hall|location|address|hotel|المكان|مكان|القاعة|قاعة|العنوان|فندق/i],
  ['age', /\bage\b|السن|سن\b|عمر/i],
  ['qr', /\bqr\b|كود/i],
  ['longtext', /message|quote|verse|poem|رسالة|آية|اية|كلمة|دعاء|شعر/i],
  ['name', /name|اسم|الاسم|bride|groom|عروس|عريس|couple|العروسين/i],
];
// The words themselves.
const DIGITS = /[٠-٩]/g;
const latin = (s) => String(s || '').replace(DIGITS, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
const MONTHS = /(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec|يناير|فبراير|مارس|أبريل|ابريل|مايو|يونيو|يوليو|أغسطس|اغسطس|سبتمبر|أكتوبر|اكتوبر|نوفمبر|ديسمبر|محرم|صفر|ربيع|جمادى|رجب|شعبان|رمضان|شوال|ذو القعدة|ذو الحجة)/i;
const WEEKDAYS = /(saturday|sunday|monday|tuesday|wednesday|thursday|friday|السبت|الأحد|الاحد|الاثنين|الإثنين|التلات|الثلاثاء|الأربعاء|الاربعاء|الخميس|الجمعة)/i;
const PLACES = /(قاعة|فندق|نادي|نادى|دار|مسجد|كنيسة|حديقة|المكان|العنوان|شارع|\bhall\b|hotel|ballroom|\bclub\b|garden|venue|resort|palace|location|church|street|\bst\.|avenue|\bave\b|\broad\b|\bcity\b|country|address|apartment|apartament)/i;

/** The kind the words alone say, or null. */
function kindOfWords(text) {
  const s = latin(text).trim();
  if (!s) return null;
  if (/(\+?20|0)1[0125]\d{8}(?!\d)/.test(s.replace(/[\s-]/g, ''))) return 'phone'; // (an Egyptian mobile, spaces and dashes or not)
  if (/\b\d{1,2}[:.]\d{2}/.test(s) && /(p\.?\s?m\b|a\.?\s?m\b|مساء|مساءً|صباح|صباحًا|م\b|ص\b|الساعة)/i.test(s)) return 'time';
  if (/\b(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s*o[’']?\s*clock\b/i.test(s)) return 'time';
  if (/^(الساعة\s*)?\d{1,2}(:\d{2})?\s*(pm|am|مساءً?|صباحًا?)$/i.test(s)) return 'time';
  if (/\b\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}\b/.test(s) || ((MONTHS.test(s) || WEEKDAYS.test(s)) && /\d/.test(s))) return 'date';
  if (PLACES.test(s) && s.length <= 120) return 'place';
  if (/^\d{1,3}$/.test(s)) return 'age';
  return null;
}

/**
 * The field a PSD text layer most likely is: { key, kind, label, how: 'layer' | 'words' } or null when it can't tell
 * (the upload asks). The layer's name is read first (designers name them «اسم العروسة», "date"…), then the words.
 * Plain words with no clue (a couple's names, «دعوة فرح») are never guessed: names and fixed words look alike.
 */
function recognise(layerName, text) {
  const name = String(layerName || '').trim();
  // (Photoshop's own names for a layer it named after its words, «Layer 3», and the words themselves say nothing.)
  const named = name && !/^(layer|طبقة|text|نص)\s*\d*$/i.test(name) && name !== String(text || '').trim();
  let kind = null;
  let how = null;
  if (named) {
    const hit = BY_NAME.find(([, re]) => re.test(name));
    if (hit) { kind = hit[0]; how = 'layer'; }
  }
  if (!kind) { kind = kindOfWords(text); how = kind ? 'words' : null; }
  if (!kind) return null;
  const who = kind === 'name' ? WHO.find((w) => w.re.test(name)) : null;
  return { key: who ? who.key : kind, kind, label: who ? who.label : LABELS[kind], how };
}

/**
 * Keys made unique on one design: two different "name" fields are name and name2 (the same key twice is allowed only
 * when the team says they are one value). `fields` is the list in layer order (null for no field); gives the same list.
 */
function uniqueKeys(fields) {
  const seen = new Map();
  return fields.map((f) => {
    if (!f) return f;
    const n = (seen.get(f.key) || 0) + 1;
    seen.set(f.key, n);
    return n === 1 ? f : { ...f, key: `${f.key}${n}` };
  });
}

/**
 * A field as the team set or confirmed it, checked: { key, kind, label, required, max, minScale } or null for a fixed
 * text (not for the customer). Returns { field } or { error }.
 */
function clean(raw) {
  if (raw === null || raw === 'fixed') return { field: null };
  if (!raw || typeof raw !== 'object') return { error: 'badField' };
  const kind = String(raw.kind || '');
  if (!KINDS.includes(kind)) return { error: 'badField' };
  const key = String(raw.key || kind).trim().toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 30);
  if (!key) return { error: 'badField' };
  const lab = raw.label && typeof raw.label === 'object' ? raw.label : {};
  const word = (v, d) => String(v == null ? d : v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 40) || d;
  const label = { en: word(lab.en, LABELS[kind].en), ar: word(lab.ar, LABELS[kind].ar) };
  const max = raw.max == null ? null : Number(raw.max);
  if (max !== null && !(Number.isInteger(max) && max >= 1 && max <= 500)) return { error: 'badField' };
  const minScale = raw.minScale == null ? 0.6 : Number(raw.minScale);
  if (!(minScale >= 0.3 && minScale <= 1)) return { error: 'badField' };
  return { field: { key, kind, label, required: raw.required !== false, ...(max ? { max } : {}), minScale } };
}

module.exports = { KINDS, LABELS, recognise, kindOfWords, uniqueKeys, clean };
