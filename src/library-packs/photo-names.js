'use strict';

// The designs shown in the product photos (owner's request, 28 Nov 2026): for each product whose lifestyle photo
// (public/img/lifestyle/<id>.webp) shows a name, initials or simple lettering, the same design ready to order, so
// what a customer sees in the photo is what opens. One per product, offered only there (`products`), drawn for its
// print area and shown on the material of the photo. `heroes` links each photo to its design.
//
// Engraved and cut products (pen, wallet, villa sign, wooden nameplate, name art, event letters, the lanterns) are one
// tone: no colours, and their small ornaments (public/img/art/photo-names/*.svg) take the material's tone like
// everything else. The UV products (acrylic nameplate, shield, crystal award, QR stand, favour tags) print in colour.
// Names and initials are samples the customer replaces (sampleName). The QR stand leaves a plain square for the
// customer's own code, as its other designs do (no code is drawn). The lanterns' crescent, star and ornaments are
// part of the lantern, so their designs hold only the name.
const { T, S, I, D } = require('../library-dsl');

const NAVY = '#1b2a4a';
const STAR_NAVY = '#1f3566';
const GOLD_FOIL = '#c9a03a'; // the gold of the photos: a little deeper than the library's GOLD
const TAG_GOLD = '#c9a45c';
const INK_GREY = '#5a534d';
const GREY = '#868e96';
const WHITE = '#ffffff';

const categories = [];
const art = (name) => `/img/art/photo-names/${name}.svg`;
/** One photo design: on its own product only, at its print area's shape (src/products.js: width / height). */
const photo = (product, aspect, color, category, en, ar, items) => D(`ph-${product}`, category, en, ar, items, color, { product, aspect, products: [product] });

const designs = [
  // Engraved pen: initials in a classic serif, near the clip end of the barrel.
  photo('engrpen', 238 / 34, 'black', 'business', 'Pen: initials A.H, as in the photo', 'قلم بالحروف A.H زي الصورة', [
    T('A.H', 'Playfair Display', 0.085, 0.24, 0.5, { sampleName: 'initials' }),
  ]),
  // Leather wallet: a monogram in a double circle, in the lower corner.
  photo('engrwallet', 230 / 130, 'brown', 'family', 'Wallet: initials in a double circle, as in the photo', 'محفظة بالحروف في دايرتين زي الصورة', [
    I(art('double-circle'), 0.4, 0.73, 0.5),
    T('AH', 'Playfair Display', 0.175, 0.73, 0.5, { sampleName: 'initials' }),
  ]),
  // Villa sign: the house number, big, with a palm leaf under it.
  photo('villasign', 360 / 270, 'teak', 'family', 'Villa sign: big number with a palm leaf, as in the photo', 'يافطة فيلا: رقم كبير وتحته سعفة زي الصورة', [
    T('27', 'El Messiri', 0.5, 0.5, 0.37),
    I(art('palm-leaf'), 0.34, 0.5, 0.75),
  ]),
  // Acrylic desk nameplate: navy name, a gold rule, the job title.
  photo('acrylicnameplate', 400 / 140, 'clear', 'business', 'Acrylic desk nameplate: Sara Adel, as in the photo', 'اسم مكتب أكريليك: Sara Adel زي الصورة', [
    T('Sara Adel', 'Playfair Display', 0.135, 0.5, 0.36, { weight: 'bold', fill: NAVY, sampleName: 'name' }),
    I(art('gold-rule'), 0.62, 0.5, 0.63),
    T('Marketing Manager', 'Montserrat', 0.047, 0.5, 0.8, { fill: '#2b2f3a' }),
  ]),
  // Wooden desk nameplate: the name alone, in spaced capitals.
  photo('woodnameplate', 400 / 120, 'walnut', 'business', 'Wooden desk nameplate: OMAR HASSAN, as in the photo', 'اسم مكتب خشب: OMAR HASSAN زي الصورة', [
    T('OMAR HASSAN', 'El Messiri', 0.112, 0.5, 0.5, { weight: 'bold', spacing: 30, sampleName: 'name' }),
  ]),
  // Honour shield: a gold laurel wreath round a navy star, THANK YOU and the year.
  photo('shield', 240 / 300, 'clear', 'business', 'Honour shield: laurel wreath, star and THANK YOU 2026, as in the photo', 'درع تكريم: إكليل غار ونجمة و THANK YOU 2026 زي الصورة', [
    I(art('laurel-wreath'), 0.62, 0.5, 0.42),
    S('star', 0.24, 0.5, 0.415, { fill: STAR_NAVY }),
    T('THANK YOU', 'El Messiri', 0.105, 0.5, 0.735, { fill: GOLD_FOIL, spacing: 20 }),
    T('2026', 'El Messiri', 0.085, 0.5, 0.835, { fill: GOLD_FOIL }),
  ]),
  // Crystal award: one small gold star in the middle of the crystal.
  photo('glassaward', 200 / 300, 'clear', 'business', 'Crystal award: a small gold star, as in the photo', 'درع كريستال: نجمة دهبي صغيرة زي الصورة', [
    I(art('facet-star'), 0.3, 0.5, 0.56),
  ]),
  // QR table stand: the café's badge, the customer's code, SCAN FOR MENU.
  photo('qrstand', 210 / 296, 'clear', 'business', 'QR table stand: café badge and SCAN FOR MENU, as in the photo', 'ستاند QR: شعار الكافيه و SCAN FOR MENU زي الصورة', [
    I(art('coffee-badge'), 0.36, 0.5, 0.18),
    T('BEAN', 'Montserrat', 0.075, 0.5, 0.232, { weight: 'bold', fill: INK_GREY }),
    S('rounded', 0.65, 0.5, 0.585, { fill: '#ced4da' }),
    S('rounded', 0.62, 0.5, 0.585, { fill: WHITE }),
    T('YOUR CODE HERE', 'Montserrat', 0.05, 0.5, 0.565, { fill: GREY, weight: 'bold' }),
    T('QR', 'Montserrat', 0.06, 0.5, 0.63, { fill: GREY, weight: 'bold', spacing: 200 }),
    T('SCAN FOR MENU', 'Montserrat', 0.062, 0.5, 0.875, { fill: INK_GREY, spacing: 40 }),
  ]),
  // Name art: the name in a flowing script with a small heart after it.
  photo('nameart', 440 / 220, 'pink', 'kids', 'Name art: Nour in script with a heart, as in the photo', 'اسم كاليجرافي: Nour خط يد وقلب زي الصورة', [
    T('Nour', 'Pacifico', 0.27, 0.45, 0.52, { sampleName: 'name' }),
    S('heart', 0.095, 0.84, 0.3, { angle: 14 }),
  ]),
  // Favour tag: the couple's initials in gold script over a fine sprig.
  photo('favourtags', 1, 'clear', 'wedding', 'Favour tag: S & M in gold with a sprig, as in the photo', 'تاج توزيعات: S & M دهبي وتحتها غصن زي الصورة', [
    T('S & M', 'Great Vibes', 0.2, 0.5, 0.46, { fill: TAG_GOLD, weight: 'bold', spacing: 60, sampleName: 'initials' }),
    I(art('sprig'), 0.4, 0.46, 0.71),
  ]),
  // Event letters: the couple's initials as giant white letters.
  photo('eventletters', 450 / 180, 'white', 'wedding', 'Event letters: S&M in white, as in the photo', 'حروف كبيرة للمناسبات: S&M أبيض زي الصورة', [
    T('S&M', 'Montserrat', 0.3, 0.5, 0.5, { weight: 'bold', sampleName: 'initials' }),
  ]),
  // Family Fanous: the family name on two lines (the crescent and star are part of the lantern).
  photo('familyfanous', 110 / 76, 'wood', 'ramadan', 'Family Fanous: El Saad Family, as in the photo', 'فانوس العيلة: El Saad Family زي الصورة', [
    T('El Saad', 'Playfair Display', 0.22, 0.5, 0.33, { weight: 'bold', sampleName: 'family' }),
    T('Family', 'Playfair Display', 0.17, 0.5, 0.72, { weight: 'bold' }),
  ]),
  // Arabesque Arch lantern: one first name (the two ornaments are part of the lantern).
  photo('arabesquelantern', 84 / 25, 'wood', 'ramadan', 'Arabesque lantern: Farida, as in the photo', 'فانوس الأرابيسك: Farida زي الصورة', [
    T('Farida', 'Playfair Display', 0.22, 0.5, 0.5, { weight: 'bold', sampleName: 'name' }),
  ]),
  // Mashrabiya lantern: one first name on the round plaque, as in its photo (owner, 29 Nov: «عدل على التصميم» there too).
  photo('mashrabiyalantern', 44 / 30, 'sage', 'ramadan', 'Mashrabiya lantern: سارة, as in the photo', 'فانوس المشربية: سارة زي الصورة', [
    T('سارة', 'El Messiri', 0.34, 0.5, 0.5, { weight: 'bold', sampleName: 'name' }),
  ]),
  // Mihrab lantern: «بيت العيلة» on one line of the long plaque, as in its photo (the customer puts their family name).
  photo('mihrablantern', 70 / 16, 'white', 'ramadan', 'Mihrab lantern: بيت العيلة, as in the photo', 'فانوس المحراب: بيت العيلة زي الصورة', [
    T('بيت العيلة', 'El Messiri', 0.16, 0.5, 0.5, { weight: 'bold', sampleName: 'family', samplePart: 'العيلة' }),
  ]),
];

// Which design each product photo shows.
const heroes = Object.fromEntries(designs.map((d) => [d.product, d.id]));

module.exports = { categories, designs, heroes };
