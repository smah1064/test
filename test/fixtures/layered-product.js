'use strict';

/**
 * Test-only multi-layer wall art products (plan: docs/multilayer-plan.md, step 2). They are never in `PRODUCTS`
 * unless `install()` was called, so customers never see them.
 *   layeredProduct()  id 'mltest': a 5-layer framed wall scene (the plan's 3.3 example plus one more cut layer)
 *   setProduct()      id 'mlset': a 3-panel wall set, 2 layers on each panel
 * Each call returns a NEW, complete product: with what the load-time loops of src/products.js would have set
 * (process, methods, model, mix, safeIn / bleedIn on each side, printScale on the bigger size).
 *
 * `install()` pushes both into the exported `PRODUCTS` array and `uninstall()` takes them out (both are safe to
 * call twice). Call `install()` BEFORE `require('../src/app')`: src/app.js hands PRODUCTS to src/catalog.js and
 * src/accounting.js when the module loads (catalog.init copies the list once; the first catalog.apply then rebuilds
 * the array from that copy, so a product pushed later is dropped from it).
 */
const { PRODUCTS, MOCKUP_WIDTH, MOCKUP_HEIGHT, layerOptions, frameOption } = require('../../src/products');

const t = (en, ar) => ({ en, ar });
const cmIn = (v) => Math.round((v / 2.54) * 10000) / 10000;
// Same kind of string as `sv(...)` in src/products.js.
const sv = (inner) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${MOCKUP_WIDTH}" height="${MOCKUP_HEIGHT}" viewBox="0 0 ${MOCKUP_WIDTH} ${MOCKUP_HEIGHT}">${inner}</svg>`;
const WALL = (hex) => `<rect x="0" y="0" width="500" height="600" fill="${hex}"/>`;
const shadowRect = (x, y, w, h, rx = 0) => `<rect x="${x + 6}" y="${y + 8}" width="${w}" height="${h}" rx="${rx}" fill="#000" opacity=".12"/>`;
const board = (a) => shadowRect(a.x, a.y, a.w, a.h, 4) + `<rect x="${a.x}" y="${a.y}" width="${a.w}" height="${a.h}" rx="4" fill="{{C}}" stroke="{{L}}" stroke-width="2"/>`;

const COLORS = [
  { id: 'white', name: t('White', 'أبيض'), hex: '#f2eee7', ink: '#f2eee7', look: 'paint' },
  { id: 'navy', name: t('Navy', 'كحلي'), hex: '#1b2a4a', ink: '#1b2a4a', look: 'paint' },
  { id: 'black', name: t('Black', 'أسود'), hex: '#232326', ink: '#232326', look: 'paint' },
];
const FRAME_MODEL = { widthIn: 0.8, depthIn: 1.2 };

/** What the loops after PRODUCTION and SIZE_PRINT_SCALE give a laser product. */
function finish(p, scale) {
  p.process = 'cnc';
  p.methods = ['cnc'];
  for (const side of p.sides) {
    side.safeIn = 0.4;
    side.bleedIn = 0;
  }
  p.sizes = p.sizes.map((sz) => (scale[sz.id] ? { ...sz, printScale: scale[sz.id] } : sz));
  // Same as the mix loop: laser = one material per design; sizes mix only without a printScale.
  p.mix = { colors: false, sizes: p.sizes.length > 1 && !p.sizes.some((sz) => sz.printScale) };
  return p;
}

function layeredProduct() {
  const area = { x: 90, y: 60, w: 320, h: 480 };
  const mirror = { price: { mirror: { '40x60': 100, '60x90': 200 } } };
  const frames = { '40x60': 250, '60x90': 400 };
  const cut = (id, name, option, extra = {}) => ({ id, kind: 'cut', name, from: 'option', option, rimMm: 15, pieces: 'one', accepts: [], ...extra });
  return finish({
    id: 'mltest',
    category: 'home',
    name: t('Layered Wood Wall Art (test)', 'لوحة خشب طبقات (اختبار)'),
    description: t('Test product: a scene cut in layers of painted wood, one on top of the other, with a name. Never sold.', 'منتج للاختبار: منظر مقصوص طبقات خشب ملوّن فوق بعض، باسم. مش للبيع.'),
    basePrice: 1400,
    colorLabel: t('Back board', 'لوح الخلفية'),
    colors: COLORS.map((c) => ({ ...c, name: { ...c.name } })),
    sizes: [
      { id: '40x60', label: t('40 × 60 cm', '40 × 60 سم'), surcharge: 0 },
      { id: '60x90', label: t('60 × 90 cm', '60 × 90 سم'), surcharge: 1000 },
    ],
    options: [
      ...layerOptions([
        ['l2', 'Far layer', 'الطبقة البعيدة', ['navy', 'sky', 'sand', 'sage', 'terracotta', 'white', 'black'], mirror],
        ['l3', 'Middle layer', 'الطبقة الوسطى', ['sand', 'mustard', 'terracotta', 'sage', 'white', 'black', 'walnut'], mirror],
        ['l4', 'Near layer', 'الطبقة القريبة', ['teal', 'blush', 'sand', 'mustard', 'white', 'black'], mirror],
        ['l5', 'Front layer and name', 'الطبقة الأمامية والاسم', ['gold', 'white', 'black', 'walnut', 'natural'], mirror],
      ]),
      frameOption({ natural: { ...frames }, black: { ...frames }, white: { ...frames } }),
    ],
    sides: [{
      id: 'front',
      name: t('Front', 'الأمام'),
      svg: sv(WALL('#e9e4dc') + board(area)),
      printArea: { ...area },
      printWidthIn: cmIn(40),
    }],
    cardArt: '<path d="M120 420 q60 -120 130 -40 t130 -60" fill="none" stroke="{{I}}" stroke-width="14" stroke-linecap="round"/>',
    laser: {
      kind: 'cut', bridgeMm: 2, pieces: 'many', board: true,
      layers: [
        { id: 'l1', kind: 'backing', name: t('Back board', 'لوح الخلفية'), from: 'color', cut: 'rect', thicknessMm: { '40x60': 3, '60x90': 5 }, accepts: [] },
        cut('l2', t('Far layer', 'الطبقة البعيدة'), 'l2'),
        cut('l3', t('Middle layer', 'الطبقة الوسطى'), 'l3'),
        cut('l4', t('Near layer', 'الطبقة القريبة'), 'l4'),
        cut('l5', t('Front layer', 'الطبقة الأمامية'), 'l5', { bridgeMm: 2, accepts: ['text'], default: true }),
      ],
      included: 3,
      layerPrice: { '40x60': 150, '60x90': 250 },
      palettes: [
        { id: 'night', name: t('Night', 'ليل'), options: { l2: 'navy', l3: 'sand', l4: 'teal', l5: 'gold' } },
        { id: 'desert', name: t('Desert', 'صحرا'), options: { l2: 'sky', l3: 'terracotta', l4: 'mustard', l5: 'walnut' } },
      ],
    },
    model: { type: 'layered', material: 'laser', frame: { ...FRAME_MODEL } },
  }, { '60x90': 1.5 });
}

function setProduct() {
  // Three panels 30 cm wide, 5 cm apart: 100 × 60 cm in all (5:3), as fractions of the print area.
  const area = { x: 50, y: 150, w: 400, h: 240 };
  const frames = { '30x60': 450, '40x80': 650 };
  const panels = [
    { x: 0, y: 0, w: 0.3, h: 1 },
    { x: 0.35, y: 0, w: 0.3, h: 1 },
    { x: 0.7, y: 0, w: 0.3, h: 1 },
  ];
  return finish({
    id: 'mlset',
    category: 'home',
    name: t('Three-Panel Wall Set (test)', 'طقم لوحات ٣ قطع (اختبار)'),
    description: t('Test product: three wooden panels side by side, two layers on each. Never sold.', 'منتج للاختبار: ٣ لوحات خشب جنب بعض، طبقتين في كل لوحة. مش للبيع.'),
    basePrice: 1800,
    colorLabel: t('Back board', 'لوح الخلفية'),
    colors: COLORS.map((c) => ({ ...c, name: { ...c.name } })),
    sizes: [
      { id: '30x60', label: t('3 × 30 × 60 cm', '3 × 30 × 60 سم'), surcharge: 0 },
      { id: '40x80', label: t('3 × 40 × 80 cm', '3 × 40 × 80 سم'), surcharge: 900 },
    ],
    options: [
      ...layerOptions([['l2', 'Motif', 'الرسمة', ['white', 'black', 'sand', 'terracotta', 'sage', 'gold', 'walnut']]]),
      frameOption({ natural: { ...frames }, black: { ...frames }, white: { ...frames } }),
    ],
    sides: [{
      id: 'front',
      name: t('Front', 'الأمام'),
      // One board per panel, so the wall shows in the gaps between them (as a real set's drawing would).
      svg: sv(WALL('#e9e4dc') + panels.map((q) => board({ x: area.x + q.x * area.w, y: area.y + q.y * area.h, w: q.w * area.w, h: q.h * area.h })).join('')),
      printArea: { ...area },
      printWidthIn: cmIn(100),
    }],
    cardArt: '<rect x="90" y="220" width="100" height="160" fill="none" stroke="{{I}}" stroke-width="10"/><rect x="200" y="220" width="100" height="160" fill="none" stroke="{{I}}" stroke-width="10"/><rect x="310" y="220" width="100" height="160" fill="none" stroke="{{I}}" stroke-width="10"/>',
    laser: {
      kind: 'cut', bridgeMm: 2, pieces: 'many', board: true,
      layers: [
        { id: 'l1', kind: 'backing', name: t('Back board', 'لوح الخلفية'), from: 'color', cut: 'rect', thicknessMm: 3, accepts: [] },
        { id: 'l2', kind: 'cut', name: t('Motif', 'الرسمة'), from: 'option', option: 'l2', pieces: 'many', accepts: ['text'], default: true },
      ],
      panels: panels.map((q) => ({ ...q })),
    },
    model: { type: 'layered', material: 'laser', frame: { ...FRAME_MODEL }, gapIn: 2 },
  }, { '40x80': Math.round((4 / 3) * 10000) / 10000 });
}

let installed = null;
/** Put both test products into PRODUCTS (once). Returns { scene, set }. */
function install() {
  if (!installed) installed = { scene: layeredProduct(), set: setProduct() };
  for (const p of [installed.scene, installed.set]) if (!PRODUCTS.includes(p)) PRODUCTS.push(p);
  return installed;
}
/** Take them out again; PRODUCTS is exactly as it was before install(). */
function uninstall() {
  if (!installed) return;
  for (const p of [installed.scene, installed.set]) {
    const i = PRODUCTS.indexOf(p);
    if (i >= 0) PRODUCTS.splice(i, 1);
  }
  installed = null;
}

module.exports = { layeredProduct, setProduct, install, uninstall };
