'use strict';
/*
 * The designs shown in the product photos (public/img/lifestyle/<product>.webp), as ready designs: the badge or
 * logo each photo shows, redrawn flat as vector art (public/img/art/photo-badges/*.svg, colours taken from the
 * photos), placed where the photo has it. One design per product, offered only on that product (`products`),
 * in the colour the photo shows. `heroes` links each product's photo to its design.
 *
 * Stationery: the logo is artwork; the grey placeholder bars of the photos are real text here, sample details
 * the customer types over (plain text, not {Name} blanks, so the design can be ordered or edited straight away;
 * the editor's print check reminds them while a sample is still there). Sized to stay readable in print (6 pt
 * and up). The ID card's colour bands and the round sticker cover the whole piece (`full`).
 * The card holder's mark is line art: engraved in one tone, like the rest of the laser pack.
 */
const { T, I, D } = require('../library-dsl');

const art = (name) => `/img/art/photo-badges/${name}.svg`;
/** One design for one product: (product, colour, print area w / h, category, en, ar, items). */
const photo = (product, color, aspect, category, en, ar, items) => D(`ph-${product}`, category, en, ar, items, color, { product, aspect, products: [product] });
const GREY = '#8d8e8a';
const INK = '#4a4d50';

const designs = [
  // ---------- Clothes: small badges ----------
  photo('cap', 'black', 120 / 84, 'travel', 'Sun over waves badge (line art)', 'بادج شمس وموج (خطوط)', [
    I(art('sun-waves-line'), 0.6, 0.5, 0.5),
  ]),
  photo('polo', 'navy', 1, 'travel', 'Sunrise and waves chest badge', 'بادج شروق وموج على الصدر', [
    I(art('sun-waves-rays'), 0.84, 0.5, 0.5),
  ]),
  photo('ziphoodie', 'heather', 1, 'travel', 'Soft sun and waves chest badge', 'بادج شمس هادية وموج على الصدر', [
    I(art('sun-waves-soft'), 0.84, 0.5, 0.5),
  ]),
  photo('hoodie', 'black', 1, 'travel', 'Sunset over the mountains', 'غروب ورا الجبال', [
    I(art('sunset-mountains'), 0.84, 0.5, 0.5),
  ]),
  photo('oversized', 'sand', 196 / 252, 'travel', 'Palm trees at sunset', 'نخل وقت الغروب', [
    I(art('palm-sunset'), 0.84, 0.5, 0.37),
  ]),
  photo('shorts', 'black', 1, 'fitness', 'Lightning bolt with a wave', 'برق وموجة', [
    I(art('bolt-wave'), 0.72, 0.5, 0.5, { h: 0.84 }),
  ]),

  // ---------- Stationery ----------
  photo('bizcards', 'matte', 360 / 220, 'business', 'Business card with a wings logo', 'كارت شخصي بلوجو جناحين', [
    I(art('logo-wings'), 0.2, 0.51, 0.37),
    T('Sara Ahmed', 'Montserrat', 0.05, 0.5, 0.7, { weight: 'bold', fill: GREY }),
    T('Graphic Designer', 'Montserrat', 0.036, 0.5, 0.79, { fill: GREY }),
    T('01001234567', 'Montserrat', 0.036, 0.5, 0.87, { fill: GREY }),
  ]),
  photo('letterhead', 'white', 240 / 339, 'business', 'Letterhead with a lotus logo and ruled lines', 'ورق مراسلات بلوجو لوتس وسطور', [
    I(art('logo-lotus'), 0.105, 0.506, 0.1),
    I(art('ruled-lines'), 0.78, 0.515, 0.4915),
  ]),
  photo('dlenvelopes', 'white', 440 / 220, 'business', 'Envelope with a small corner logo', 'ظرف بلوجو صغير في الركن', [
    I(art('logo-shapes'), 0.09, 0.11, 0.8),
  ]),
  photo('logostickers', 'white', 1, 'business', 'Leaf logo round sticker', 'ستيكر دايرة بلوجو ورقة شجر', [
    I(art('sticker-leaf'), 1, 0.5, 0.5, { full: true }),
  ]),
  photo('paperbags', 'kraft', 200 / 222, 'business', 'Paper bag with a leaf ring logo', 'شنطة ورق بلوجو ورقة شجر في حلقة', [
    I(art('logo-leaf-ring'), 0.56, 0.5, 0.53),
  ]),
  photo('invoicebook', 'two', 220 / 311, 'business', 'Invoice page with a logo and table', 'صفحة فاتورة بلوجو وجدول', [
    I(art('logo-blocks'), 0.1, 0.493, 0.1),
    I(art('invoice-table'), 0.851, 0.4935, 0.5855),
    T('No.', 'Montserrat', 0.03, 0.11, 0.3495, { fill: GREY }),
    T('Description', 'Montserrat', 0.03, 0.353, 0.3495, { fill: GREY }),
    T('Qty', 'Montserrat', 0.03, 0.6, 0.3495, { fill: GREY }),
    T('Price', 'Montserrat', 0.03, 0.705, 0.3495, { fill: GREY }),
    T('Total', 'Montserrat', 0.03, 0.84, 0.3495, { fill: GREY }),
  ]),
  photo('idcards', 'white', 180 / 285, 'business', 'ID card with colour bands and a photo', 'كارنيه بشريطين ألوان وصورة', [
    I(art('id-bands'), 1, 0.5, 0.5, { full: true }),
    I(art('logo-geo'), 0.2, 0.5, 0.19),
    I(art('id-photo'), 0.44, 0.5, 0.445),
    T('Sara Ahmed', 'Montserrat', 0.08, 0.5, 0.655, { weight: 'bold', fill: INK }),
    T('Graphic Designer', 'Montserrat', 0.06, 0.5, 0.715, { fill: GREY }),
    T('01001234567', 'Montserrat', 0.058, 0.5, 0.768, { fill: GREY }),
    T('sara@example.com', 'Montserrat', 0.058, 0.5, 0.818, { fill: GREY }),
    T('Company name', 'Montserrat', 0.058, 0.5, 0.88, { fill: GREY }),
  ]),
  photo('windowstickers', 'clear', 1, 'business', 'White leaf logo in a dotted oval', 'لوجو ورقة شجر أبيض في إطار منقّط', [
    I(art('window-leaf'), 0.69, 0.5, 0.5),
  ]),

  // ---------- Engraved ----------
  photo('engrcardholder', 'tan', 240 / 140, 'business', 'Card holder: engraved diamond mark', 'حافظة كروت بعلامة ماسة محفورة', [
    I(art('gem-diamond'), 0.27, 0.48, 0.61),
  ]),
];

/** The ready design each product's photo shows (product id -> design id). */
const heroes = Object.fromEntries(designs.map((d) => [d.product, d.id]));

module.exports = { categories: [], designs, heroes };
