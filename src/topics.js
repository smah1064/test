'use strict';

/**
 * #387 (Management, 6 Dec 2026: "sticker panel, clip arts, etc should also follow the product as the ready designs tab,
 * which means it opens on the related items first"): the topics a design can be about, and what each panel opens on
 * for it. Data only (no screen): the editor's panels use it once the pictures on #387 are approved (the «editor»
 * chat's part); the free clip-art sets and the Arabic words are here already (Management: "3. yes").
 *
 *  - TOPICS: each topic's name, its clip-art set (ids of the free icon sets in src/assets.js), the stickers tab it opens
 *    on (public/js/stickers.js), the ready-design groups it covers (src/library.js FITS), the fonts it puts first, and
 *    the Arabic search words it adds (to join src/asset-words.js).
 *  - PRODUCT_TOPICS: the products whose own topics are clear, in order (the invitation card: wedding first).
 *  - topicsFor({ product, designCategory, from }): the topics for the editor to open on, first match first: the ready
 *    design's own group, then where the customer came from in the shop, then the product's. Which wins when the design
 *    and the product differ is Management's open question 1 on #387; this gives both, the design's first.
 */

const t = (en, ar) => ({ en, ar });

const TOPICS = {
  wedding: {
    name: t('Wedding', 'فرح'),
    sticker: 'wedding',
    designs: ['wedding'],
    fonts: ['Great Vibes', 'Playfair Display', 'Aref Ruqaa', 'El Messiri', 'Amiri', 'Dancing Script'],
    clipart: [
      'fluent-emoji-flat:ring', 'mdi:ring', 'fluent-emoji-flat:gem-stone', 'fluent-emoji-flat:wedding', 'fluent-emoji-flat:bouquet',
      'fluent-emoji-flat:rose', 'lucide:rose', 'fluent-emoji-flat:white-flower', 'fluent-emoji-flat:tulip', 'ph:flower-tulip',
      'fluent-emoji-flat:blossom', 'fluent-emoji-flat:cherry-blossom', 'fluent-emoji-flat:hibiscus', 'tabler:flower', 'ph:flower',
      'fluent-emoji-flat:dove', 'fluent-emoji-flat:butterfly', 'fluent-emoji-flat:red-heart', 'fluent-emoji-flat:white-heart',
      'fluent-emoji-flat:heart-suit', 'tabler:heart', 'ph:heart-fill', 'fluent-emoji-flat:love-letter', 'fluent-emoji-flat:ribbon',
      'fluent-emoji-flat:clinking-glasses', 'ph:champagne', 'tabler:glass-champagne', 'mdi:cake-layered', 'fluent-emoji-flat:candle',
      'fluent-emoji-flat:sparkles', 'tabler:sparkles', 'fluent-emoji-flat:crown', 'tabler:crown', 'tabler:diamond',
      'fluent-emoji-flat:bell', 'fluent-emoji-flat:wrapped-gift', 'fluent-emoji-flat:woman-with-veil', 'fluent-emoji-flat:person-in-tuxedo',
    ],
    words: {
      'دبل': 'ring wedding', 'دبلة': 'ring', 'دبله': 'ring', 'خاتم': 'ring', 'شبكة': 'ring gem diamond', 'عروسة': 'veil wedding bride',
      'عروسه': 'veil wedding bride', 'عروس': 'veil wedding bride', 'عريس': 'groom tuxedo wedding', 'عرسان': 'wedding couple',
      'فرح': 'wedding ring bouquet', 'زفاف': 'wedding ring bouquet', 'جواز': 'wedding ring', 'زواج': 'wedding ring',
      'كتب كتاب': 'wedding ring love letter', 'كتب الكتاب': 'wedding ring love letter', 'خطوبة': 'ring heart', 'خطوبه': 'ring heart',
      'حنة': 'hibiscus flower', 'حنه': 'hibiscus flower', 'بوكيه': 'bouquet', 'ورد': 'rose flower bouquet',
    },
  },
  birthday: {
    name: t('Birthday', 'عيد ميلاد'),
    sticker: 'birthday',
    designs: ['birthday'],
    fonts: ['Lilita One', 'Chewy', 'Pacifico', 'Caprasimo', 'Lemonada', 'Marhey'],
    clipart: [
      'fluent-emoji-flat:birthday-cake', 'fluent-emoji-flat:cupcake', 'fluent-emoji-flat:balloon', 'fluent-emoji-flat:party-popper',
      'fluent-emoji-flat:confetti-ball', 'fluent-emoji-flat:partying-face', 'fluent-emoji-flat:wrapped-gift', 'fluent-emoji-flat:candle',
      'fluent-emoji-flat:crown', 'fluent-emoji-flat:star', 'fluent-emoji-flat:glowing-star', 'fluent-emoji-flat:dizzy',
      'fluent-emoji-flat:rainbow', 'fluent-emoji-flat:unicorn', 'fluent-emoji-flat:teddy-bear', 'fluent-emoji-flat:candy',
      'fluent-emoji-flat:lollipop', 'fluent-emoji-flat:ribbon', 'tabler:balloon', 'ph:balloon', 'lucide:party-popper',
      'tabler:confetti', 'tabler:cake', 'ph:cake', 'lucide:cake-slice', 'mdi:cake-layered', 'tabler:gift', 'ph:gift', 'lucide:gift',
      'tabler:crown', 'tabler:star',
    ],
    words: { 'عيد ميلاد': 'birthday cake balloon', 'تورتة': 'birthday cake', 'تورته': 'birthday cake', 'كيكة': 'cake cupcake', 'شمعة': 'candle', 'بالونات': 'balloon', 'حفلة': 'party confetti balloon' },
  },
  baby: {
    name: t('New baby', 'مولود'),
    sticker: null,
    designs: ['baby'],
    fonts: ['Chewy', 'Kalam', 'Lemonada', 'Marhey', 'Dancing Script'],
    clipart: [
      'fluent-emoji-flat:baby', 'fluent-emoji-flat:baby-angel', 'fluent-emoji-flat:baby-chick', 'fluent-emoji-flat:hatching-chick',
      'fluent-emoji-flat:baby-bottle', 'fluent-emoji-flat:baby-symbol', 'tabler:baby-bottle', 'mdi:baby-bottle', 'mdi:baby-carriage',
      'tabler:baby-carriage', 'mdi:baby-face-outline', 'fluent-emoji-flat:footprints', 'ph:footprints', 'fluent-emoji-flat:teddy-bear',
      'mdi:teddy-bear', 'fluent-emoji-flat:star', 'fluent-emoji-flat:crescent-moon', 'fluent-emoji-flat:cloud', 'fluent-emoji-flat:rainbow',
      'fluent-emoji-flat:yellow-heart', 'fluent-emoji-flat:ribbon', 'fluent-emoji-flat:balloon',
    ],
    words: { 'سبوع': 'baby rattle bottle', 'السبوع': 'baby bottle', 'مولود': 'baby', 'مولوده': 'baby', 'بيبي': 'baby', 'رضاعة': 'baby bottle', 'ببرونة': 'baby bottle', 'عربية اطفال': 'baby carriage' },
  },
  ramadan: {
    name: t('Ramadan', 'رمضان'),
    sticker: 'ramadan',
    designs: ['ramadan', 'islamic'],
    fonts: ['Aref Ruqaa', 'Amiri', 'Reem Kufi', 'El Messiri', 'Jomhuria', 'Rakkas'],
    clipart: [
      'fluent-emoji-flat:crescent-moon', 'fluent-emoji-flat:star-and-crescent', 'mdi:star-crescent', 'ph:star-and-crescent',
      'ph:star-and-crescent-fill', 'mdi:moon-waxing-crescent', 'fluent-emoji-flat:mosque', 'tabler:mosque', 'ph:mosque', 'lucide:mosque',
      'mdi:mosque', 'tabler:building-mosque', 'fluent-emoji-flat:kaaba', 'fluent-emoji-flat:prayer-beads', 'fluent-emoji-flat:star',
      'fluent-emoji-flat:glowing-star', 'fluent-emoji-flat:eight-pointed-star', 'tabler:star', 'fluent-emoji-flat:candle', 'fluent-emoji-flat:sparkles',
    ],
    words: {},
  },
  eid: {
    name: t('Eid', 'العيد'),
    sticker: 'eid',
    designs: ['eid'],
    fonts: ['Aref Ruqaa', 'Reem Kufi', 'El Messiri', 'Lalezar', 'Lemonada'],
    clipart: [
      'fluent-emoji-flat:star-and-crescent', 'fluent-emoji-flat:crescent-moon', 'fluent-emoji-flat:mosque', 'tabler:mosque',
      'fluent-emoji-flat:wrapped-gift', 'fluent-emoji-flat:balloon', 'fluent-emoji-flat:sparkles', 'fluent-emoji-flat:glowing-star',
      'fluent-emoji-flat:star', 'fluent-emoji-flat:confetti-ball', 'fluent-emoji-flat:party-popper', 'fluent-emoji-flat:candy',
      'fluent-emoji-flat:ewe', 'fluent-emoji-flat:ram', 'fluent-emoji-flat:kaaba', 'tabler:gift', 'mdi:star-crescent',
    ],
    words: { 'عيدية': 'gift money', 'خروف': 'ram ewe', 'عيد الاضحى': 'ram ewe mosque', 'عيد الفطر': 'crescent moon gift' },
  },
  graduation: {
    name: t('Graduation', 'تخرج'),
    sticker: 'grad',
    designs: ['graduation', 'school'],
    fonts: ['Playfair Display', 'Abril Fatface', 'El Messiri', 'Montserrat', 'Changa'],
    clipart: [
      'fluent-emoji-flat:graduation-cap', 'ph:graduation-cap', 'lucide:graduation-cap', 'ph:graduation-cap-fill', 'fluent-emoji-flat:scroll',
      'tabler:certificate', 'ph:certificate', 'mdi:certificate', 'fluent-emoji-flat:trophy', 'tabler:trophy', 'fluent-emoji-flat:1st-place-medal',
      'fluent-emoji-flat:sports-medal', 'tabler:medal', 'fluent-emoji-flat:open-book', 'fluent-emoji-flat:books', 'tabler:book',
      'fluent-emoji-flat:pencil', 'fluent-emoji-flat:school', 'tabler:school', 'fluent-emoji-flat:party-popper', 'fluent-emoji-flat:sparkles',
      'fluent-emoji-flat:glowing-star',
    ],
    words: { 'دفعة': 'graduation cap', 'شهادة': 'certificate diploma', 'جامعة': 'school graduation', 'كلية': 'school graduation' },
  },
  business: {
    name: t('Business', 'شغل وشركات'),
    sticker: null,
    designs: ['business'],
    fonts: ['Montserrat', 'Cairo', 'Tajawal', 'Roboto Slab', 'Oswald', 'Changa'],
    clipart: [
      'tabler:phone', 'ph:phone', 'lucide:phone', 'mdi:phone', 'mdi:whatsapp', 'tabler:brand-whatsapp', 'tabler:mail', 'lucide:mail', 'mdi:mail',
      'tabler:map-pin', 'mdi:map-marker', 'ph:map-pin', 'tabler:world-www', 'tabler:globe', 'ph:globe', 'mdi:facebook', 'mdi:instagram',
      'tabler:qrcode', 'tabler:clock', 'fluent-emoji-flat:briefcase', 'tabler:briefcase', 'ph:briefcase', 'fluent-emoji-flat:office-building',
      'tabler:building', 'tabler:building-bank', 'lucide:store', 'mdi:store', 'fluent-emoji-flat:handshake', 'ph:handshake',
      'fluent-emoji-flat:bar-chart', 'fluent-emoji-flat:chart-increasing', 'tabler:chart-bar', 'tabler:chart-pie',
    ],
    words: { 'واتساب': 'whatsapp', 'واتس': 'whatsapp', 'فيسبوك': 'facebook', 'فيس': 'facebook', 'انستجرام': 'instagram', 'انستا': 'instagram', 'لوكيشن': 'map pin marker location', 'عنوان': 'map pin marker location' },
  },
};

const BUSINESS = ['bizcards', 'flyers', 'letterhead', 'dlenvelopes', 'logostickers', 'rollup', 'paperbags', 'invoicebook', 'idcards', 'brochures', 'menus', 'folders', 'labels', 'windowstickers', 'banners', 'acrylicnameplate', 'woodnameplate', 'qrstand', 'giftvouchers', 'booklets'];
const LANTERNS = ['ramadandecor', 'ramadanlight', 'familyfanous', 'arabesquelantern', 'mashrabiyalantern', 'mihrablantern'];
/** The products whose own topics are clear, the first one first. Products not here have none (they open as today). */
const PRODUCT_TOPICS = {
  invitations: ['wedding', 'birthday', 'baby', 'graduation'],
  tablenumbers: ['wedding', 'birthday'],
  placecards: ['wedding', 'birthday'],
  woodinvite: ['wedding'],
  weddingsign: ['wedding'],
  couplestand: ['wedding'],
  couplemugs: ['wedding'],
  favourtags: ['wedding', 'baby', 'ramadan', 'eid'],
  eventletters: ['birthday', 'wedding'],
  caketopper: ['birthday', 'wedding'],
  greetingcard: ['birthday', 'wedding', 'eid', 'ramadan', 'baby'],
  foldedcards: ['birthday', 'wedding', 'eid', 'ramadan', 'baby'],
  postcards: ['birthday', 'wedding', 'eid', 'ramadan'],
  eidenvelopes: ['eid'],
  onesie: ['baby'],
  prayermat: ['ramadan'],
  quranbox: ['ramadan'],
  rehal: ['ramadan'],
  certificates: ['graduation', 'business'],
  shield: ['business', 'graduation'],
  glassaward: ['business', 'graduation'],
  ...Object.fromEntries(LANTERNS.map((id) => [id, ['ramadan']])),
  ...Object.fromEntries(BUSINESS.map((id) => [id, ['business']])),
};

/** The topic of a ready-design group (src/library.js categories), or null. */
function topicOfDesign(category) {
  const c = String(category || '');
  return Object.keys(TOPICS).find((k) => TOPICS[k].designs.includes(c)) || null;
}

/**
 * The topics to open on, first first: the ready design's own, then where the customer came from (a topic id), then
 * the product's. No repeats; [] when nothing is known (the panels open as today).
 */
function topicsFor({ product, designCategory, from } = {}) {
  const out = [];
  const add = (k) => { if (k && TOPICS[k] && !out.includes(k)) out.push(k); };
  add(topicOfDesign(designCategory));
  add(from);
  for (const k of PRODUCT_TOPICS[product] || []) add(k);
  return out;
}

/** What a browser needs, small: each topic's name, stickers tab, fonts and clip-art ids, and the products' topics. */
function publicTopics() {
  return {
    topics: Object.fromEntries(Object.entries(TOPICS).map(([k, v]) => [k, { name: v.name, sticker: v.sticker, designs: v.designs, fonts: v.fonts, clipart: v.clipart }])),
    products: PRODUCT_TOPICS,
  };
}

/** Every topic's Arabic search words together (to join src/asset-words.js's AR). */
function arabicWords() {
  return Object.assign({}, ...Object.values(TOPICS).map((v) => v.words));
}

module.exports = { TOPICS, PRODUCT_TOPICS, topicOfDesign, topicsFor, publicTopics, arabicWords };
