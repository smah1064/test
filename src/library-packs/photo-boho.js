'use strict';
/*
 * The designs shown in the product photos, as ready designs (owner's request, 28 Nov 2026): the flat "boho"
 * pictures (arches, suns, hills in terracotta, sage and mustard) on the lifestyle photos of twelve products
 * (public/img/lifestyle/<product>.webp), redrawn as clean vector art in public/img/art/photo-boho/<product>.svg
 * with the photo's colours and layout. One design per product, offered only there (`products`), drawn for that
 * product's print area (`full`: edge to edge) and shown on the material of the photo. Where a photo shows grey
 * bars for text (flyer, gift voucher) the design carries real text the customer changes.
 * `heroes` links each photo to its design (product id -> design id).
 */
const { I, T, D } = require('../library-dsl');

const art = (id) => `/img/art/photo-boho/${id}.svg`;
const on = (product, aspect) => ({ product, aspect, products: [product] });
const full = (id) => I(art(id), 1, 0.5, 0.5, { full: true });
const INK = '#4a4a4a';
const BROWN = '#8a6248';

const designs = [
  // (The T-shirt print has no background: the shirt shows through.)
  D('ph-tshirt', 'artsy', 'Boho arches and suns (as in the photo)', 'أقواس وشموس بوهو (زي الصورة)', [
    I(art('tshirt'), 0.84, 0.5, 0.52),
  ], 'white', on('tshirt', 171 / 228)),
  D('ph-poster', 'artsy', 'Boho rainbow arches and hills (as in the photo)', 'أقواس وتلال بوهو (زي الصورة)', [full('poster')], 'black', on('poster', 300 / 400)),
  D('ph-mousepad', 'artsy', 'Boho sunset hills (as in the photo)', 'تلال وغروب بوهو (زي الصورة)', [full('mousepad')], 'white', on('mousepad', 380 / 300)),
  D('ph-notebook', 'artsy', 'Boho shapes and rainbows pattern (as in the photo)', 'نقشة أشكال وأقواس بوهو (زي الصورة)', [full('notebook')], 'white', on('notebook', 255 / 365)),
  D('ph-deskmat', 'artsy', 'Boho mountains and sun (as in the photo)', 'جبال وشمس بوهو (زي الصورة)', [full('deskmat')], 'white', on('deskmat', 440 / 193)),
  D('ph-canvas', 'artsy', 'Boho abstract arch (as in the photo)', 'قوس تجريدي بوهو (زي الصورة)', [full('canvas')], 'wrap', on('canvas', 264 / 396)),
  // (The wall calendar's ready zone is its top half: the picture on its sage card.)
  D('ph-calendar', 'artsy', 'Boho valley and sun (as in the photo)', 'وادي وشمس بوهو (زي الصورة)', [full('calendar')], 'matte', on('calendar', 290 / 201)),
  D('ph-coasters', 'artsy', 'Boho terracotta rainbow (as in the photo)', 'قوس قزح تيراكوتا بوهو (زي الصورة)', [full('coasters')], 'white', on('coasters', 1)),
  D('ph-flyers', 'business', 'Summer offer flyer with a beach (as in the photo)', 'فلاير عروض الصيف بالبحر (زي الصورة)', [
    full('flyers'),
    T('عروض الصيف وصلت', 'Cairo', 0.062, 0.5, 0.73, { weight: 'bold', fill: INK }),
    T('خصومات لحد 50% على كل المنتجات', 'Cairo', 0.042, 0.5, 0.805, { fill: INK }),
    T('العرض ساري لآخر الشهر', 'Cairo', 0.042, 0.5, 0.865, { fill: INK }),
    T('اطلب دلوقتي', 'Cairo', 0.042, 0.5, 0.932, { weight: 'bold', fill: '#28a6ad' }),
  ], 'gloss', on('flyers', 240 / 339)),
  // (The folder's ready zone is its front cover.)
  D('ph-folders', 'business', 'Teal and terracotta circles cover (as in the photo)', 'غلاف دواير تركواز وتيراكوتا (زي الصورة)', [full('folders')], 'matte', on('folders', 220 / 310)),
  D('ph-banners', 'business', 'Boho arches and waves banner (as in the photo)', 'بانر أقواس وموج بوهو (زي الصورة)', [full('banners')], 'flex', on('banners', 440 / 220)),
  D('ph-giftvouchers', 'business', 'Boho rainbow gift voucher (as in the photo)', 'كوبون هدية بقوس بوهو (زي الصورة)', [
    full('giftvouchers'),
    T('كوبون هدية', 'El Messiri', 0.055, 0.638, 0.305, { weight: 'bold', fill: BROWN }),
    T('إلى:', 'Cairo', 0.03, 0.89, 0.455, { fill: INK }),
    T('من:', 'Cairo', 0.03, 0.89, 0.64, { fill: INK }),
    T('القيمة:', 'Cairo', 0.03, 0.875, 0.82, { fill: INK }),
  ], 'pearl', on('giftvouchers', 420 / 200)),
];

/** Product id -> the ready design its lifestyle photo shows. */
const heroes = Object.fromEntries(designs.map((d) => [d.product, d.id]));

module.exports = { categories: [], designs, heroes };
