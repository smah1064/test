'use strict';

/**
 * The workshop pack of a Ramadan lantern (owner's requirement, 29 Nov 2026): everything a laser workshop needs to
 * make the lantern, in one ZIP. Each lantern's body is the same for every order, so its drawings (docs/lanterns/, made
 * by scripts/lantern-drawings.js) go in the pack as they are:
 *   <id>-body.svg / .dxf       every wood part, 1:1 mm (walls, base, roof or dome, plaque)
 *   <id>-acrylic.svg / .dxf    the mirror acrylic parts, when the lantern has them (Mashrabiya, Mihrab)
 *   <id>-ball.svg              the Mihrab's wooden ball: a dimension drawing, NOT a laser part
 *   <id>-assembly.svg          how it goes together, the LED or candle, assembly order (Arabic and English)
 *   slot-fit-test.svg / .dxf   cut this first: it sets the slot width for the real sheet
 *   README.txt                 what each file is, materials, bought parts, the order's colour and name (Arabic and English)
 * With an order, the pack also carries that order's name file(s) (`extras`, e.g. the LightBurn file of the plaque) and
 * says the colour to paint and whether the engraved name is filled with gold paint (dark colours).
 *
 *   hasPack(productId)                          true for every lantern that has drawings
 *   packFiles(productId)                        [{ name, file }]: the drawings that go in the pack
 *   packReadme(productId, { color, order })     the README text
 *   lanternPackZip(productId, { color, order, extras }) -> Buffer   the ZIP (deflated; UTF-8 names)
 *   (A metal product, `product.metal`: hasPack is true, orderPackZip makes src/metal-pack.js' job pack, lanternPackZip
 *   its test-cut sheet.)
 *   orderPackZip(productId, { png, widthMm, heightMm, color, order }) -> Promise<Buffer>
 *       the pack for one order: the drawings plus the customer's name made from the order's print PNG (the plaque's
 *       name area) in three forms: <order>-name-laser.svg (LightBurn, engraving image), <order>-name.svg and
 *       <order>-name.dxf (vector outlines, real size in mm)
 *
 * The drawings are the shop's own cutting files: serve the pack to staff and workshops only (signed links), never
 * as a public page.
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const DIR = path.join(__dirname, '..', 'docs', 'lanterns');
const SLOT_TEST = ['slot-fit-test.svg', 'slot-fit-test.dxf'];
const GOLD_INK = '#d9b45f';
let data = null;
const lanterns = () => {
  if (!data) data = JSON.parse(fs.readFileSync(path.join(DIR, 'lanterns.json'), 'utf8'));
  return data;
};
const model = (productId) => (typeof productId === 'string' && Object.prototype.hasOwnProperty.call(lanterns().models, productId) ? lanterns().models[productId] : null);
const exists = (name) => fs.existsSync(path.join(DIR, name));

/** The drawings of a lantern's pack, in the order they are listed in the README. */
function packFiles(productId) {
  if (!model(productId)) return null;
  const names = [
    `${productId}-body.svg`, `${productId}-body.dxf`,
    `${productId}-acrylic.svg`, `${productId}-acrylic.dxf`,
    `${productId}-ball.svg`,
    `${productId}-assembly.svg`,
    ...SLOT_TEST,
  ].filter(exists);
  return names.map((name) => ({ name, file: path.join(DIR, name) }));
}
// (Metal wall art, src/metal-pack.js, rides on the same admin routes: loaded only when asked, it needs no files here.)
const isMetal = (productId) => require('./metal-pack').hasMetalPack(productId);
const hasPack = (productId) => {
  const files = packFiles(productId);
  return Boolean(files && files.some((f) => f.name.endsWith('-body.dxf'))) || isMetal(productId);
};

const WHAT = {
  'body.svg': ['Every wood part, 1:1 mm (walls, base, roof or dome, plaque). Red = cut, black = engrave, blue = score lightly.', 'كل قطع الخشب بمقاسها الحقيقي بالملي (الجوانب، القاعدة، السقف أو القبة، اللوحة). الأحمر قص، الأسود حفر، الأزرق تحديد خفيف.'],
  'body.dxf': ['The same wood parts as DXF (layers CUT, ENGRAVE, SCORE, NOTES; units mm).', 'نفس قطع الخشب بصيغة DXF (طبقات CUT و ENGRAVE و SCORE و NOTES، بالملي).'],
  'acrylic.svg': ['The mirror acrylic parts (2 mm), cut separately from the wood.', 'قطع الأكريليك المراية (٢ مم)، تتقص لوحدها بعيد عن الخشب.'],
  'acrylic.dxf': ['The same acrylic parts as DXF.', 'نفس قطع الأكريليك بصيغة DXF.'],
  'ball.svg': ['The wooden ball: a dimension drawing for a CNC shop or a supplier. It is NOT a laser part.', 'الكورة الخشب: رسمة مقاسات لورشة CNC أو مورّد. مش قطعة ليزر.'],
  'assembly.svg': ['How it goes together, the light, and the assembly order (open it in a browser).', 'إزاي يتركّب، والإضاءة، وترتيب التجميع (افتحها في المتصفح).'],
  'slot-fit-test.svg': ['Cut this FIRST on the real sheet: it tells which slot width fits snugly.', 'اقصّوا ده الأول على نفس اللوح: بيحدد عرض الشق المظبوط.'],
  'slot-fit-test.dxf': ['The same slot-fit test as DXF.', 'نفس اختبار الشق بصيغة DXF.'],
  'name-laser.svg': ["The customer's name for LightBurn: the engraving as an image, real size.", 'اسم العميل لـ LightBurn: الحفر كصورة بمقاسه الحقيقي.'],
  'name.svg': ["The customer's name as vector outlines (SVG), real size in mm: for fill engraving or any vector software.", 'اسم العميل كخطوط فكتور (SVG) بمقاسه الحقيقي بالملي: للحفر بالتعبئة أو لأي برنامج فكتور.'],
  'name.dxf': ["The customer's name as vector outlines (DXF, layer ENGRAVE, mm).", 'اسم العميل كخطوط فكتور (DXF، طبقة ENGRAVE، بالملي).'],
};
const whatIs = (name) => WHAT[Object.keys(WHAT).find((k) => name.endsWith(k))] || ['', ''];
const luminance = (hex) => {
  const n = parseInt(String(hex || '#000000').slice(1), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
};
// What the workshop buys for each lantern (not cut), in both languages.
const BOUGHT = {
  familyfanous: [['LED tea light Ø40 × 20 mm with a coin battery', 'شمعة LED صغيرة (تي لايت) ٤٠ × ٢٠ مم ببطارية']],
  arabesquelantern: [['LED tea light Ø40 × 20 mm with a coin battery', 'شمعة LED صغيرة (تي لايت) ٤٠ × ٢٠ مم ببطارية']],
  mashrabiyalantern: [
    ['LED tea light Ø40 × 20 mm with a coin battery', 'شمعة LED صغيرة (تي لايت) ٤٠ × ٢٠ مم ببطارية'],
    ['Ø3 mm brass rod or wooden dowel, 47 mm', 'سيخ نحاس أو خشب قطر ٣ مم، طول ٤٧ مم'],
    ['tassel with cord, in the lantern\'s colour', 'شرابة بخيط بلون الفانوس'],
    ['2 wooden beads', 'حبايتين خشب'],
  ],
  mihrablantern: [
    ['battery LED pillar candle about Ø50 × 75 mm', 'شمعة LED عمود ببطارية حوالي ٥٠ × ٧٥ مم'],
    ['Ø4 mm brass rod or wooden dowel, 91 mm', 'سيخ نحاس أو خشب قطر ٤ مم، طول ٩١ مم'],
    ['wooden ball Ø70 mm with a Ø4 mm hole (or CNC-carved in two halves)', 'كورة خشب قطر ٧٠ مم فيها خرم ٤ مم (أو تتنحت CNC نصين)'],
    ['grey tassel with cord and a bead', 'شرابة رمادي بخيط وحباية'],
  ],
};
// The lanterns painted after cutting; the others stay natural plywood.
const PAINTED = new Set(['mashrabiyalantern', 'mihrablantern']);
let products = null;
const productName = (productId) => {
  if (!products) products = require('./products'); // (loaded when first needed: pure data)
  const p = products.getProduct(productId);
  return p ? p.name : null;
};
const pick = (v, lang) => (v && typeof v === 'object' ? v[lang] || v.en || '' : String(v || ''));

/**
 * The README of a pack. `color` is the product colour the customer chose ({ id, name, hex, ink }); `order` is
 * { number, names: ['the name as typed'] } when the pack goes with an order. Arabic first, then English.
 */
function packReadme(productId, { color = null, order = null, files = null } = {}) {
  const m = model(productId);
  if (!m) return null;
  const list = files || packFiles(productId);
  const gold = color && (color.ink === GOLD_INK || (color.ink && luminance(color.ink) > luminance(color.hex)));
  const title = productName(productId) || { en: m.title || productId, ar: m.title || productId };
  const bought = BOUGHT[productId] || (m.boughtParts || []).map((x) => [x, x]);
  const nameArea = m.nameAreaMm ? `${m.nameAreaMm.w} × ${m.nameAreaMm.h}` : '';
  const ar = [];
  const en = [];
  ar.push(`إبداع · ebda3.me — ملفات الورشة: ${pick(title, 'ar')}${order && order.number ? ` — طلب رقم ${order.number}` : ''}`);
  ar.push('نموذج أولي: مش للإنتاج قبل ما الورشة تأكد سُمك اللوح وتركيب الشقوق ومقاس الإضاءة.');
  if (order && order.number) ar.push(`رقم الطلب: ${order.number}${order.piece ? `، القطعة رقم ${order.piece} في الطلب (في الطلب أكتر من فانوس: ملفات كل واحد عليها رقم قطعته)` : ''} (ملفات اسم العميل اسمها بيبدأ برقم الطلب).`);
  if (color) {
    ar.push(PAINTED.has(productId) ? `اللون: ${pick(color.name, 'ar')} (${color.hex}). الدهان بعد القص وقبل اللزق.` : `التشطيب: ${pick(color.name, 'ar')}: خشب طبيعي من غير دهان.`);
    ar.push(gold ? 'الاسم المحفور يتملي بدهان دهبي عشان يبان على اللون الغامق.' : 'الاسم المحفور يفضل بلون الحفر (من غير دهان).');
  }
  if (order && order.names && order.names.length) ar.push(`الاسم: ${order.names.join(' / ')} (ملف الاسم جوه الملف المضغوط).`);
  if (nameArea) ar.push(`مكان الاسم على اللوحة: ${nameArea} مم، على بعد ${m.nameAreaMm.fromPlaqueTopMm} مم من أعلى اللوحة، في النص (الخط الأزرق المتقطع على الرسمة).`);
  ar.push('', 'الملفات:');
  for (const f of list) ar.push(`- ${f.name}: ${whatIs(f.name)[1]}`);
  if (order && order.extras && order.extras.length) for (const x of order.extras) ar.push(`- ${x}: ${whatIs(x)[1] || 'ملف خاص بالطلب ده.'}`);
  if (bought.length) ar.push('', 'قطع بتتشتري (مش بتتقص):', ...bought.map((b) => `- ${b[1]}`));
  ar.push('', PAINTED.has(productId)
    ? 'الخطوات: ١) اقصّوا اختبار الشق الأول. ٢) اقصّوا الخشب والأكريليك. ٣) ادهنوا الخشب. ٤) احفروا الاسم على اللوحة. ٥) جمّعوا حسب ورقة التجميع.'
    : 'الخطوات: ١) اقصّوا اختبار الشق الأول. ٢) اقصّوا الخشب (خشب طبيعي من غير دهان). ٣) احفروا الاسم على اللوحة. ٤) جمّعوا حسب ورقة التجميع.');

  en.push(`ebda3.me — workshop files: ${pick(title, 'en')}${order && order.number ? ` — order ${order.number}` : ''}`);
  en.push('PROTOTYPE: not for production until the workshop confirms the sheet thickness, the slot fit and the light size.');
  if (order && order.number) en.push(`Order number: ${order.number}${order.piece ? `, piece ${order.piece} of the order (more than one lantern in it: each one's files carry its piece number)` : ''} (the customer's name files start with it).`);
  if (color) {
    en.push(PAINTED.has(productId) ? `Colour: ${pick(color.name, 'en')} (${color.hex}). Paint after cutting and before gluing.` : `Finish: ${pick(color.name, 'en')}: natural plywood, no paint.`);
    en.push(gold ? 'Fill the engraved name with gold paint, so it reads on the dark colour.' : 'Leave the engraved name in its engraved colour (no paint).');
  }
  if (order && order.names && order.names.length) en.push(`Name: ${order.names.join(' / ')} (its file is in this ZIP).`);
  if (nameArea) en.push(`Name area on the plaque: ${nameArea} mm, ${m.nameAreaMm.fromPlaqueTopMm} mm below the plaque's top, centred (the dashed blue box on the drawing).`);
  en.push('', 'Files:');
  for (const f of list) en.push(`- ${f.name}: ${whatIs(f.name)[0]}`);
  if (order && order.extras && order.extras.length) for (const x of order.extras) en.push(`- ${x}: ${whatIs(x)[0] || 'a file of this order.'}`);
  if (bought.length) en.push('', 'Bought parts (not cut):', ...bought.map((b) => `- ${b[0]}`));
  en.push('', PAINTED.has(productId)
    ? 'Steps: 1) cut the slot-fit test first; 2) cut the wood and the acrylic; 3) paint the wood; 4) engrave the name on the plaque; 5) assemble as the assembly sheet shows.'
    : 'Steps: 1) cut the slot-fit test first; 2) cut the wood (natural plywood, no paint); 3) engrave the name on the plaque; 4) assemble as the assembly sheet shows.');

  // (UTF-8 with a byte-order mark and Windows line ends, so Notepad shows the Arabic.)
  return '﻿' + [...ar, '', '────────────', '', ...en, ''].join('\r\n');
}

/** A ZIP of { name, data } entries, deflated, with UTF-8 names. */
function zip(entries) {
  const parts = [];
  const central = [];
  let offset = 0;
  const DOS_DATE = ((2026 - 1980) << 9) | (11 << 5) | 29;
  for (const { name, data: raw } of entries) {
    const nameBuf = Buffer.from(name, 'utf8');
    const packed = zlib.deflateRawSync(raw, { level: 9 });
    const crc = zlib.crc32(raw) >>> 0;
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0);
    h.writeUInt16LE(20, 4);
    h.writeUInt16LE(0x0800, 6); // UTF-8 names
    h.writeUInt16LE(8, 8); // deflate
    h.writeUInt16LE(0, 10);
    h.writeUInt16LE(DOS_DATE, 12);
    h.writeUInt32LE(crc, 14);
    h.writeUInt32LE(packed.length, 18);
    h.writeUInt32LE(raw.length, 22);
    h.writeUInt16LE(nameBuf.length, 26);
    h.writeUInt16LE(0, 28);
    parts.push(h, nameBuf, packed);
    central.push({ nameBuf, crc, csize: packed.length, usize: raw.length, offset });
    offset += h.length + nameBuf.length + packed.length;
  }
  const start = offset;
  for (const c of central) {
    const h = Buffer.alloc(46);
    h.writeUInt32LE(0x02014b50, 0);
    h.writeUInt16LE(20, 4);
    h.writeUInt16LE(20, 6);
    h.writeUInt16LE(0x0800, 8);
    h.writeUInt16LE(8, 10);
    h.writeUInt16LE(0, 12);
    h.writeUInt16LE(DOS_DATE, 14);
    h.writeUInt32LE(c.crc, 16);
    h.writeUInt32LE(c.csize, 20);
    h.writeUInt32LE(c.usize, 24);
    h.writeUInt16LE(c.nameBuf.length, 28);
    h.writeUInt32LE(c.offset, 42);
    parts.push(h, c.nameBuf);
    offset += h.length + c.nameBuf.length;
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(central.length, 8);
  end.writeUInt16LE(central.length, 10);
  end.writeUInt32LE(offset - start, 12);
  end.writeUInt32LE(start, 16);
  parts.push(end);
  return Buffer.concat(parts);
}

/**
 * The pack as a ZIP. `extras`: the order's own files, [{ name, data }] (e.g. the plaque's LightBurn SVG); their names
 * must not clash with the drawings'. `color`, `order`: see packReadme.
 */
function lanternPackZip(productId, { color = null, order = null, extras = [] } = {}) {
  if (!model(productId) && isMetal(productId)) return require('./metal-pack').testCutZip(); // (the product-level pack of a metal product: the test cut)
  const files = packFiles(productId);
  if (!files || !hasPack(productId)) return null;
  const taken = new Set(files.map((f) => f.name).concat('README.txt'));
  for (const x of extras) {
    if (!x || typeof x.name !== 'string' || !x.name || x.name.includes('/') || x.name.includes('\\') || taken.has(x.name)) throw new Error(`lantern pack: bad extra file name ${x && x.name}`);
    taken.add(x.name);
  }
  const readme = packReadme(productId, { color, files, order: order ? { ...order, extras: extras.map((x) => x.name) } : (extras.length ? { extras: extras.map((x) => x.name) } : null) });
  return zip([
    { name: 'README.txt', data: Buffer.from(readme, 'utf8') },
    ...files.map((f) => ({ name: f.name, data: fs.readFileSync(f.file) })),
    ...extras.map((x) => ({ name: x.name, data: Buffer.isBuffer(x.data) ? x.data : Buffer.from(String(x.data), 'utf8') })),
  ]);
}

/**
 * The pack for one order. `png`: the order's print file of the plaque (the name area, transparent around the text);
 * `widthMm` × `heightMm`: its real size (the name area). The name goes in three forms (see the top of this file).
 */
async function orderPackZip(productId, { png, widthMm, heightMm, color = null, order = null } = {}) {
  if (!hasPack(productId)) return null;
  if (!model(productId) && isMetal(productId)) return require('./metal-pack').orderPackZip({ png, widthMm, heightMm, color, order, productId });
  if (!Buffer.isBuffer(png)) throw new Error('lantern pack: the order needs its print PNG');
  const laser = require('./laser'); // (sharp and the tracer: loaded only for an order's pack)
  // (More than one lantern in the order: each one's name files carry its piece number, "POD-1016-2-name.dxf", so two
  // packs unzipped into one folder don't overwrite each other. QA #99.)
  const base = `${String((order && order.number) || 'order')}${order && order.piece ? `-${order.piece}` : ''}`.replace(/[^\w.-]+/g, '-');
  const lightburn = await laser.laserSvg(png, { widthMm, heightMm, laser: { kind: 'engrave', cut: null } });
  const vec = await laser.engraveOutlines(png, { widthMm, heightMm });
  return lanternPackZip(productId, {
    color,
    order: order || {},
    extras: [
      { name: `${base}-name-laser.svg`, data: lightburn },
      { name: `${base}-name.svg`, data: vec.svg },
      { name: `${base}-name.dxf`, data: vec.dxf },
    ],
  });
}

module.exports = { hasPack, packFiles, packReadme, lanternPackZip, orderPackZip, zip };
