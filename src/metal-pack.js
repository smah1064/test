'use strict';

/**
 * The workshop files of a metal order (metal calligraphy wall art, docs/metal-calligraphy-plan.md): what a fibre-laser
 * workshop needs to cut one piece of 1.5 mm steel, in one ZIP, and the test sheet that sets the workshop's limits.
 *
 *   hasMetalPack(productId)     true for products with a `metal` profile
 *   findShape(png, product, { widthMm, heightMm }) -> Promise<{ shape, sizeId, holes, panel } | null>
 *       which frame (round / arch / rect) the print has: the PNG does not say, so each shape's 4 hanging holes
 *       (public/js/metal-frame.js holes()) are looked for in it: transparent at the centre, metal in a ring r + 2 mm
 *       out. null when no shape has all 4 (a design without a frame).
 *   orderPackZip({ png, widthMm, heightMm, color, order, productId? }) -> Promise<Buffer>
 *       <order>-cut.dxf (layers OUTSIDE, INSIDE, HOLES), <order>-cut.svg, <order>-preview.png (in the finish colour),
 *       <order>-job-sheet.pdf (A4, Arabic and English) and README.txt (Arabic, then English)
 *   testCutZip() -> Buffer      test-cut.dxf / .svg / .pdf and README.txt: one 200 × 150 mm sheet to cut first
 *
 * `order` = { number, names } as in src/lantern-pack.js. The files are the shop's cutting files: staff and workshops
 * only, never a public page.
 */
const MM_PER_PT = 25.4 / 72;
const STEEL_G_PER_CM3 = 7.85;
// (Arabic lines keep numbers apart from Latin codes and symbols, so right-to-left text keeps them in order.)
// (The sheet the piece is cut from, said as «الصاج» / "Sheet": never a plain «الخامة» / "Material", which could mean a blank
// or a production supply. Owner's rule, 3 Dec 2026.)
const MATERIAL = { en: '1.5 mm cold-rolled mild steel (DC01)', ar: 'صاج حديد مدرفل على البارد، سمك 1.5 مم' };
const SHAPE_NAME = {
  round: { en: 'Round', ar: 'دايرة' },
  arch: { en: 'Arch', ar: 'قوس' },
  rect: { en: 'Rectangle', ar: 'مستطيل' },
};
const SIZE_TOLERANCE = 0.02;
const HOLE_RING_MM = 2; // the ring of metal looked for around a hole starts at r + this
const pick = (v, lang) => (v && typeof v === 'object' ? v[lang] || v.en || v.ar || '' : String(v == null ? '' : v));
const r1 = (v) => Math.round(v * 10) / 10;
const frame = () => require('../public/js/metal-frame');
const products = () => require('./products');

const hasMetalPack = (productId) => {
  const p = typeof productId === 'string' ? products().getProduct(productId) : null;
  return Boolean(p && p.metal);
};

/** The size of the product whose panel is within 2% of widthMm × heightMm (or null). */
function sizeFor(product, widthMm, heightMm) {
  const F = frame();
  for (const size of product.sizes || []) {
    const { W, H } = F.panelMm(product, size.id);
    if (Math.abs(widthMm - W) <= W * SIZE_TOLERANCE && Math.abs(heightMm - H) <= H * SIZE_TOLERANCE) return size;
  }
  return null;
}

async function alphaOf(png, widthMm, heightMm) {
  const sharp = require('sharp');
  const meta = await sharp(png, { limitInputPixels: false }).metadata();
  const ppm = Math.min(4, meta.width / widthMm); // 0.25 mm per pixel is plenty to see a 5 mm hole
  const w = Math.max(1, Math.round(widthMm * ppm));
  const h = Math.max(1, Math.round(heightMm * ppm));
  let img = sharp(png, { limitInputPixels: false });
  img = meta.hasAlpha ? img.ensureAlpha().extractChannel('alpha') : img.greyscale().negate({ alpha: false });
  const { data } = await img.resize(w, h, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
  return { a: data, w, h, sx: w / widthMm, sy: h / heightMm };
}

async function findShape(png, product, { widthMm, heightMm } = {}) {
  const F = frame();
  const spec = F.spec(product);
  const size = sizeFor(product, widthMm, heightMm);
  const { a, w, h, sx, sy } = await alphaOf(png, widthMm, heightMm);
  const at = (x, y) => {
    const px = Math.min(w - 1, Math.max(0, Math.floor(x * sx)));
    const py = Math.min(h - 1, Math.max(0, Math.floor(y * sy)));
    return a[py * w + px];
  };
  for (const shape of F.SHAPES) {
    const holes = F.holes(shape, widthMm, heightMm, spec);
    const ok = holes.every((hole) => {
      if (at(hole.x, hole.y) > 40) return false; // the middle is open
      for (let k = 0; k < 8; k++) { // and metal all round it
        const t = (k * Math.PI) / 4;
        const reach = hole.r + HOLE_RING_MM;
        if (at(hole.x + reach * Math.cos(t), hole.y + reach * Math.sin(t)) < 200) return false;
      }
      return true;
    });
    if (ok) return { shape, sizeId: size ? size.id : null, holes, panel: { W: widthMm, H: heightMm } };
  }
  return null;
}

// ---------------------------------------------------------------------------------------------------------------
// ZIP and PDF helpers

const zipOf = (entries) => require('./lantern-pack').zip(entries);

/** A PDF made at once (pdfkit buffers it, so a sync caller can have it): build(doc) draws, the Buffer comes back. */
function pdfNow(info, build) {
  const PDFDocument = require('pdfkit');
  const doc = new PDFDocument({ size: 'A4', margin: 0, info: { Creator: 'ebda3.me', ...info } });
  build(doc);
  doc.end();
  const chunks = [];
  for (let c = doc.read(); c !== null; c = doc.read()) chunks.push(c);
  return Buffer.concat(chunks);
}

const text = (doc, t, x, y, o = {}) => {
  doc.font(o.bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(o.size || 9).fillColor(o.color || '#111111');
  doc.text(String(t), x, y, { lineBreak: false, ...(o.width ? { width: o.width, ellipsis: true, height: (o.size || 9) * 1.3 } : {}) });
};
const arab = (doc, t, x, y, o = {}) => require('./laser').arabicText(doc, t, x, y, o);

const crlf = (lines) => '﻿' + lines.join('\r\n'); // (a byte-order mark and Windows line ends, so Notepad shows the Arabic)

const safe = (s) => String(s || 'order').replace(/[^\w.-]+/g, '-');

// ---------------------------------------------------------------------------------------------------------------
// The order pack

/** The design in the finish colour on white, about 1600 px tall. */
async function previewPng(png, hex, widthMm, heightMm) {
  const sharp = require('sharp');
  const meta = await sharp(png, { limitInputPixels: false }).metadata();
  const h = 1600;
  const w = Math.max(1, Math.round((h * widthMm) / heightMm));
  let img = sharp(png, { limitInputPixels: false });
  img = meta.hasAlpha ? img.ensureAlpha().extractChannel('alpha') : img.greyscale().negate({ alpha: false });
  const alpha = await img.resize(w, h, { fit: 'fill' }).raw().toBuffer();
  const n = parseInt(String(/^#[0-9a-f]{6}$/i.test(hex || '') ? hex : '#1f1f22').slice(1), 16);
  const rgba = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    rgba[i * 4] = (n >> 16) & 255; rgba[i * 4 + 1] = (n >> 8) & 255; rgba[i * 4 + 2] = n & 255; rgba[i * 4 + 3] = alpha[i];
  }
  return sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).flatten({ background: '#ffffff' }).png().toBuffer();
}

function jobSheetPdf(d) {
  return pdfNow({ Title: `Metal job sheet ${d.number}` }, (doc) => {
    const M = 36;
    const L = M;
    const R = doc.page.width - M;
    const W = R - L;
    const t = (s, x, y, o) => text(doc, s, x, y, o);
    const ar = (s, x, y, o) => arab(doc, s, x, y, o);
    t('Metal job sheet', L, M, { size: 17, bold: true });
    ar('ورقة شغل المعدن', R, M, { size: 17, bold: true });
    t(`Order ${d.number}`, L, M + 26, { size: 12, bold: true });
    ar(`طلب رقم ${d.number}`, R, M + 26, { size: 12, bold: true });
    doc.moveTo(L, M + 48).lineTo(R, M + 48).lineWidth(0.8).strokeColor('#222222').stroke();

    // Picture (left) and the key facts (right: English, then Arabic under it)
    const py = M + 58;
    doc.rect(L, py, 190, 250).fill('#f1efea');
    try { doc.image(d.preview, L + 4, py + 4, { fit: [182, 242], align: 'center', valign: 'center' }); } catch (e) { /* unreadable picture */ }
    const fx0 = L + 206;
    const fw = R - fx0;
    const facts = [
      ['Product', 'المنتج', d.product.en, d.product.ar],
      ['Size and shape', 'المقاس والشكل', `${d.sizeCm} cm, ${d.shape ? d.shape.en : 'shape not found'}`, `${d.sizeAr} سم، ${d.shape ? d.shape.ar : 'الشكل مش معروف'}`],
      ['Sheet', 'الصاج', MATERIAL.en, MATERIAL.ar],
      ['Finish', 'التشطيب', `Powder coat: ${d.color.en}${d.hex ? ` (${d.hex})` : ''}`, `دهان إلكتروستاتيك ${d.color.ar || d.color.en}`],
      ['Standoffs', 'الفواصل', '4 x 20 mm, included', '4 فواصل طول الواحد 20 مم، مرفقة'],
      ['Text', 'النص', d.names.en, d.names.ar],
    ];
    let y = py;
    for (const [le, la, ve, va] of facts) {
      t(le, fx0, y, { size: 7.5, color: '#666666' });
      ar(la, R, y, { size: 7.5, color: '#666666' });
      t(ve, fx0, y + 10, { size: 9.5, bold: true, width: fw });
      ar(va, R, y + 22, { size: 9.5, bold: true, maxWidth: fw });
      y += 40;
    }

    // Holes
    y = py + 262;
    doc.rect(L, y, W, 17).fill('#eeeeee');
    t('Hanging holes: centre in mm from the top-left, diameter in mm', L + 3, y + 4, { size: 8.5, bold: true });
    ar('فتحات التعليق: المركز بالملي من أعلى الشمال، والقطر بالملي', R - 3, y + 3, { size: 8.5, bold: true, maxWidth: W / 2 - 6 });
    y += 21;
    if (d.holes.length) {
      d.holes.forEach((h, i) => {
        t(`${i + 1}:  x ${r1(h.x)}   y ${r1(h.y)}   dia ${r1(2 * h.r)}`, L + 3, y, { size: 9 });
        ar(`${i + 1}:  س ${r1(h.x)}   ص ${r1(h.y)}   قطر ${r1(2 * h.r)}`, R - 3, y, { size: 9 });
        y += 13;
      });
    } else {
      t('Frame shape not found: the holes are not listed (see the file: they are on the INSIDE layer).', L + 3, y, { size: 9, color: '#b00020' });
      ar('الإطار مش متعرّف: الفتحات مش مكتوبة (هي في طبقة INSIDE).', R - 3, y, { size: 9, color: '#b00020' });
      y += 13;
    }
    y += 6;

    // Cut data
    doc.rect(L, y, W, 17).fill('#eeeeee');
    t('Cutting data', L + 3, y + 4, { size: 8.5, bold: true });
    ar('بيانات القص', R - 3, y + 3, { size: 8.5, bold: true });
    y += 21;
    const data = [
      [`Cut length: ${(d.cutLengthMm / 1000).toFixed(2)} m`, `طول القص ${(d.cutLengthMm / 1000).toFixed(2)} متر`],
      [`Pierces (closed contours): ${d.pierces}`, `نقط بداية القص ${d.pierces}`],
      [`Metal area: ${Math.round(d.areaMm2 / 100) / 100} dm2 (${Math.round(d.areaMm2 / 100)} cm2)`, `مساحة المعدن ${Math.round(d.areaMm2 / 100)} سنتيمتر مربع`],
      [`Estimated weight: ${d.weightKg.toFixed(2)} kg (steel 7.85 g/cm3 x area x 1.5 mm)`, `الوزن حوالي ${d.weightKg.toFixed(2)} كيلو`],
    ];
    for (const [e, a] of data) { t(e, L + 3, y, { size: 9, width: W * 0.55 }); ar(a, R - 3, y, { size: 9, maxWidth: W * 0.44 }); y += 13; }
    y += 6;

    // Checks
    doc.rect(L, y, W, 17).fill('#eeeeee');
    t('Checks to do', L + 3, y + 4, { size: 8.5, bold: true });
    ar('اللي يتراجع', R - 3, y + 3, { size: 8.5, bold: true });
    y += 21;
    const checks = [
      ['One piece, no part loose after cutting.', 'قطعة واحدة، ومفيش جزء سايب بعد القص.'],
      ['Holes open after coating (clear the 4 hanging holes of paint).', 'الفتحات مفتوحة بعد الدهان (نضّفوا فتحات التعليق الأربعة من الدهان).'],
      ['Compare the size with the sheet: ' + d.sizeCm + ' cm.', 'قارنوا المقاس بالورقة: ' + d.sizeAr + ' سم.'],
      ['Files carry no kerf compensation: set it in the laser software.', 'الملفات من غير تعويض عرض القص: اظبطوه في برنامج الليزر.'],
    ];
    for (const [e, a] of checks) { t(`- ${e}`, L + 3, y, { size: 9, width: W * 0.52 }); ar(a, R - 3, y, { size: 9, maxWidth: W * 0.46 }); y += 14; }
    if (d.warning) {
      y += 6;
      t(d.warning.en, L + 3, y, { size: 9, bold: true, color: '#b00020', width: W });
      ar(d.warning.ar, R - 3, y + 12, { size: 9, bold: true, color: '#b00020', maxWidth: W });
    }
    t('Files: <order>-cut.dxf (layers OUTSIDE, INSIDE, HOLES; mm), <order>-cut.svg (red = cut; mm). ebda3.me', L, doc.page.height - M, { size: 6.5, color: '#888888', width: W });
  });
}

function orderReadme(d) {
  const ar = [];
  const en = [];
  const holesAr = d.holes.map((h, i) => `  ${i + 1}: س ${r1(h.x)} ص ${r1(h.y)} (مم من أعلى الشمال)، قطر ${r1(2 * h.r)} مم`);
  const holesEn = d.holes.map((h, i) => `  ${i + 1}: x ${r1(h.x)}, y ${r1(h.y)} (mm from the top-left), diameter ${r1(2 * h.r)} mm`);
  ar.push(`إبداع · ebda3.me — ملفات ورشة المعدن: ${d.product.ar} — طلب رقم ${d.number}`);
  ar.push(`المقاس: ${d.sizeAr} سم، الشكل: ${d.shape ? d.shape.ar : 'مش معروف'}.`);
  ar.push(`الصاج: ${MATERIAL.ar}. التشطيب: دهان إلكتروستاتيك ${d.color.ar || d.color.en}${d.hex ? ` (${d.hex})` : ''}، بعد القص.`);
  if (d.names.ar) ar.push(`النص: ${d.names.ar}`);
  ar.push('', 'الملفات:');
  ar.push(`- ${d.base}-cut.dxf: ملف القص (DXF بالملي، الطبقات: OUTSIDE الحافة الخارجية، INSIDE القطع الداخلية، HOLES فتحات التعليق الأربعة).`);
  ar.push(`- ${d.base}-cut.svg: نفس القص كـ SVG بالملي (خطوط حمرا رفيعة = قص).`);
  ar.push(`- ${d.base}-preview.png: شكل القطعة بلون التشطيب.`);
  ar.push(`- ${d.base}-job-sheet.pdf: ورقة الشغل (A4): الصورة والمقاس ونوع الصاج واللون ومواضع الفتحات وطول القص ووزن الصاج.`);
  ar.push('', `فتحات التعليق (${d.holes.length}):`, ...holesAr);
  ar.push('', `طول القص ${(d.cutLengthMm / 1000).toFixed(2)} م، ${d.pierces} ثقب بادئ، مساحة المعدن ${Math.round(d.areaMm2 / 100)} سم²، الوزن حوالي ${d.weightKg.toFixed(2)} كجم.`);
  ar.push('الفواصل: 4 × 20 مم، مرفقة مع الطلب.');
  ar.push('اتأكدوا: قطعة واحدة من غير أجزاء سايبة، والفتحات مفتوحة بعد الدهان. الملفات من غير تعويض عرض القص.');
  if (d.warning) ar.push('', `تنبيه: ${d.warning.ar}`);

  en.push(`ebda3.me — metal workshop files: ${d.product.en} — order ${d.number}`);
  en.push(`Size: ${d.sizeCm} cm, shape: ${d.shape ? d.shape.en : 'not found'}.`);
  en.push(`Sheet: ${MATERIAL.en}. Finish: powder coat ${d.color.en}${d.hex ? ` (${d.hex})` : ''}, applied after cutting.`);
  if (d.names.all) en.push(`Text: ${d.names.all}`);
  en.push('', 'Files:');
  en.push(`- ${d.base}-cut.dxf: the cutting file (DXF, mm; layers OUTSIDE = the outer edge, INSIDE = inner cut-outs, HOLES = the 4 hanging holes).`);
  en.push(`- ${d.base}-cut.svg: the same cut as SVG in mm (thin red lines = cut).`);
  en.push(`- ${d.base}-preview.png: the piece in its finish colour.`);
  en.push(`- ${d.base}-job-sheet.pdf: the A4 job sheet: picture, size, sheet type, colour, hole positions, cut length, steel weight.`);
  en.push('', `Hanging holes (${d.holes.length}):`, ...holesEn);
  en.push('', `Cut length ${(d.cutLengthMm / 1000).toFixed(2)} m, ${d.pierces} pierces, metal area ${Math.round(d.areaMm2 / 100)} cm2, weight about ${d.weightKg.toFixed(2)} kg.`);
  en.push('Standoffs: 4 x 20 mm, included with the order.');
  en.push('Check: one piece with nothing loose, and the holes open after coating. The files carry no kerf compensation.');
  if (d.warning) en.push('', `WARNING: ${d.warning.en}`);
  return crlf([...ar, '', '────────────', '', ...en, '']);
}

/**
 * The workshop pack of one metal order: see the top of this file. `png`: the order's print PNG (alpha = metal) of the
 * side at its real size `widthMm` × `heightMm`; `color`: the finish ({ id, name, hex }); `order`: { number, names }.
 */
async function orderPackZip({ png, widthMm, heightMm, color = null, order = null, productId = 'metalcalligraphy' } = {}) {
  if (!Buffer.isBuffer(png)) throw new Error('metal pack: the order needs its print PNG');
  const product = products().getProduct(productId);
  if (!product || !product.metal) throw new Error(`metal pack: ${productId} is not a metal product`);
  const laser = require('./laser');
  const { sizeId: _s, ...found } = (await findShape(png, product, { widthMm, heightMm })) || {};
  const shape = found.shape || null;
  const cut = await laser.metalCut(png, { widthMm, heightMm, holes: found.holes || [] });
  const base = safe(order && order.number);
  const size = sizeFor(product, widthMm, heightMm);
  const sizeCm = size ? pick(size.label, 'en').replace(/\s*cm\s*$/i, '').replace(/×/g, 'x') : `${r1(widthMm / 10)} x ${r1(heightMm / 10)}`;
  // (In Arabic «عرض 60 في طول 80»: words between the numbers keep them in reading order.)
  const sizeAr = sizeCm.replace(/^\s*([\d.]+)\s*x\s*([\d.]+)\s*$/, 'عرض $1 في طول $2');
  // (The product's own colour by its id, so the sheet has its names even when the caller passes only the id.)
  const own = (product.colors || []).find((c) => color && c.id === color.id);
  const finish = (color && own ? { ...own, ...color, name: color.name || own.name } : color) || (product.colors && product.colors[0]) || {};
  const colorName = { en: pick(finish.name, 'en') || String(finish.id || ''), ar: pick(finish.name, 'ar') };
  const names = (order && order.names && order.names.length ? order.names : []).map(String);
  const warnings = [];
  if (!shape) warnings.push({ en: 'No frame found in the file (no 4 hanging holes): check the design before cutting.', ar: 'مفيش إطار في الملف (مفيش 4 فتحات تعليق): راجعوا التصميم قبل القص.' });
  if (cut.contours.outside !== 1) warnings.push({ en: `The design is ${cut.contours.outside} pieces, not one: do NOT cut before checking.`, ar: `التصميم ${cut.contours.outside} قطع مش قطعة واحدة: متقصّوش قبل المراجعة.` });
  if (shape && cut.contours.holes !== 4) warnings.push({ en: `Only ${cut.contours.holes} of the 4 hanging holes are open in the cut file.`, ar: `${cut.contours.holes} بس من فتحات التعليق الأربعة مفتوحة في ملف القص.` });
  const d = {
    base, number: String((order && order.number) || 'order'), product: { en: pick(product.name, 'en'), ar: pick(product.name, 'ar') },
    sizeCm, sizeAr, shape: shape ? SHAPE_NAME[shape] : null, color: colorName, hex: finish.hex || '', holes: found.holes || [],
    // (The sheet's English column is in a Latin font: an Arabic name there came out as «c–'bfDb'ò-c6F». Latin names
    // as they are; an Arabic one is pointed to the Arabic column. The README, plain text, keeps them all.)
    names: {
      en: [...names.filter((n) => !/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(n)), ...(names.some((n) => /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(n)) ? ['(Arabic: see right)'] : [])].join(' / '),
      ar: names.join(' / '),
      all: names.join(' / '),
    },
    cutLengthMm: cut.cutLengthMm, pierces: cut.pierces, areaMm2: cut.areaMm2,
    weightKg: (cut.areaMm2 / 100) * ((product.metal.thicknessMm || 1.5) / 10) * STEEL_G_PER_CM3 / 1000,
    warning: warnings.length ? { en: warnings.map((w) => w.en).join(' '), ar: warnings.map((w) => w.ar).join(' ') } : null,
  };
  d.preview = await previewPng(png, finish.hex, widthMm, heightMm);
  return zipOf([
    { name: `${base}-cut.dxf`, data: Buffer.from(cut.dxf, 'utf8') },
    { name: `${base}-cut.svg`, data: Buffer.from(cut.svg, 'utf8') },
    { name: `${base}-preview.png`, data: d.preview },
    { name: `${base}-job-sheet.pdf`, data: jobSheetPdf(d) },
    { name: 'README.txt', data: Buffer.from(orderReadme(d), 'utf8') },
  ]);
}

// ---------------------------------------------------------------------------------------------------------------
// The test cut

const SHEET_W = 200;
const SHEET_H = 150;
const EDGE = 10; // the solid frame all round
const WIDTHS = [0.8, 1, 1.25, 1.5, 2, 2.5, 3]; // bars, slots and holes
const DOTS = [2, 3, 4];
const LINKS = [1.5, 2, 2.5];
const ARC_STEPS = 64;
const rectLoop = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const circleLoop = (cx, cy, r) => Array.from({ length: ARC_STEPS }, (_, i) => [cx + r * Math.cos((2 * Math.PI * i) / ARC_STEPS), cy + r * Math.sin((2 * Math.PI * i) / ARC_STEPS)]);
const r3 = (v) => Math.round(v * 1000) / 1000;

/**
 * The test sheet as loops (mm, y down) with the numbered legend: one 200 × 150 mm plate (top-left corner cut off, so
 * it can be told apart), with, from the top, row 1 bars (cut-outs between standing bars of 0.8 … 3 mm), row 2 slots
 * (0.8 … 3 mm), row 3 round holes (0.8 … 3 mm), rows 4 to 6 dots of 2, 3 and 4 mm in pockets, each joined to the plate
 * by a link of 1.5, 2 and 2.5 mm (a link wider than its dot is left out).
 */
function testSheet() {
  const outside = [[[14, 0], [SHEET_W, 0], [SHEET_W, SHEET_H], [0, SHEET_H], [0, 14]]];
  const inside = [];
  const labels = []; // { n, x, y }: where the number goes in the drawing
  const x0 = EDGE + 8;
  const x1 = SHEET_W - EDGE - 8;
  const pitch = (x1 - x0) / (WIDTHS.length - 1);
  const cx = (i) => x0 + i * pitch;
  // Row 1: bars. The window between bars is cut out; the bars stand in it, joined to the plate at both ends.
  const barY0 = 15;
  const barY1 = 35;
  let left = EDGE;
  WIDTHS.forEach((w, i) => {
    inside.push(rectLoop(left, barY0, r3(cx(i) - w / 2), barY1));
    left = r3(cx(i) + w / 2);
    labels.push({ n: `1.${i + 1}`, x: cx(i), y: barY1 + 5 });
  });
  inside.push(rectLoop(left, barY0, SHEET_W - EDGE, barY1));
  // Row 2: slots.
  WIDTHS.forEach((w, i) => {
    inside.push(rectLoop(r3(cx(i) - w / 2), 45, r3(cx(i) + w / 2), 65));
    labels.push({ n: `2.${i + 1}`, x: cx(i), y: 70 });
  });
  // Row 3: round holes.
  WIDTHS.forEach((w, i) => {
    inside.push(circleLoop(cx(i), 82, w / 2));
    labels.push({ n: `3.${i + 1}`, x: cx(i), y: 90 });
  });
  // Rows 4 to 6: a pocket with a dot in it, held by a link to the pocket's left wall.
  const LINK_LEN = 3;
  const MARGIN = 3;
  const rows = [[98, 4], [111, 5], [124, 6]];
  const colX = [EDGE + 6, 76, 140];
  DOTS.forEach((d, di) => {
    LINKS.forEach((lw, li) => {
      if (lw >= d) return;
      const r = d / 2;
      const h = lw / 2;
      const px = colX[di];
      const yc = rows[li][0] + 5;
      const dcx = px + LINK_LEN + r;
      const pw = LINK_LEN + d + MARGIN;
      const ph = d + 2 * MARGIN;
      const a = Math.asin(h / r);
      const pts = [[px, yc - ph / 2], [px + pw, yc - ph / 2], [px + pw, yc + ph / 2], [px, yc + ph / 2], [px, yc + h]];
      for (let k = 0; k <= 24; k++) { // round the far side of the dot, from the link's lower edge to its upper edge
        const th = Math.PI - a - ((2 * Math.PI - 2 * a) * k) / 24;
        pts.push([dcx + r * Math.cos(th), yc + r * Math.sin(th)]);
      }
      pts.push([px, yc - h]);
      inside.push(pts.map(([x, y]) => [r3(x), r3(y)]));
      labels.push({ n: `${rows[li][1]}.${di + 1}`, x: px + pw + 2, y: yc - 2, left: true });
    });
  });
  return { outside, inside, labels };
}

// (Short lines: the PDF does not wrap Arabic. The README joins them.)
const TEST_LEGEND = [
  ['1.1 to 1.7', ['Bars standing in a window, left to right 0.8, 1, 1.25, 1.5, 2, 2.5, 3 mm wide.', 'Each is 20 mm long, joined to the plate at both ends.'],
    ['قضبان واقفة في فتحة، من الشمال لليمين عرضها 0.8 و1 و1.25 و1.5 و2 و2.5 و3 مم.', 'طول كل واحد 20 مم، ومتوصل باللوح من الطرفين.']],
  ['2.1 to 2.7', ['Slots (gaps) 0.8, 1, 1.25, 1.5, 2, 2.5, 3 mm wide, 20 mm long.'],
    ['شقوق عرضها 0.8 و1 و1.25 و1.5 و2 و2.5 و3 مم، طولها 20 مم.']],
  ['3.1 to 3.7', ['Round holes, diameter 0.8, 1, 1.25, 1.5, 2, 2.5, 3 mm.'],
    ['فتحات دايرية، قطرها 0.8 و1 و1.25 و1.5 و2 و2.5 و3 مم.']],
  ['4.x, 5.x, 6.x', ['Dots of 2 mm (x.1), 3 mm (x.2), 4 mm (x.3), each held by a link 3 mm long.', 'Link width: 1.5 mm in row 4, 2 mm in row 5, 2.5 mm in row 6.', 'A link as wide as its dot is left out (no 5.1, 6.1, 6.2).'],
    ['نقط 2 مم (x.1) و3 مم (x.2) و4 مم (x.3)، كل واحدة ماسكها رابط طوله 3 مم.', 'عرض الرابط: 1.5 مم في صف 4، و2 مم في صف 5، و2.5 مم في صف 6.', 'الرابط اللي بعرض نقطته مش موجود (مفيش 5.1 و6.1 و6.2).']],
];
const TEST_REPORT = [
  ['The thinnest bar (row 1) that stayed straight after cutting.', 'أرفع قضيب (صف 1) فضل مستقيم بعد القص.'],
  ['The narrowest slot (row 2) still open after powder coating.', 'أضيق شق (صف 2) فضل مفتوح بعد الدهان.'],
  ['The smallest hole (row 3) still open after powder coating.', 'أصغر فتحة (صف 3) فضلت مفتوحة بعد الدهان.'],
  ['The thinnest link (rows 4 to 6) that held its dot.', 'أرفع رابط (صفوف 4 إلى 6) مسك نقطته.'],
];

function testPdf(sheet) {
  return pdfNow({ Title: 'Metal test cut' }, (doc) => {
    const pt = 1 / MM_PER_PT;
    const ox = (doc.page.width - SHEET_W * pt) / 2; // 200 mm = 567 pt: at 1:1 it just fits the A4's 595 pt
    const oy = 64;
    const R = doc.page.width - 14;
    const L = 14;
    const t = (s, x, y, o) => text(doc, s, x, y, o);
    const ar = (s, x, y, o) => arab(doc, s, x, y, o);
    t('Metal test cut: cut this first', L, 14, { size: 15, bold: true });
    ar('اختبار قص المعدن: اقصّوه الأول', R, 14, { size: 15, bold: true });
    t('1.5 mm cold-rolled mild steel. Print at 100% (no scaling): the drawing is 1:1, 200 x 150 mm.', L, 38, { size: 8.5, color: '#444444' });
    ar('صاج 1.5 مم. اطبعوا 100% من غير تصغير: الرسمة بمقاسها الحقيقي 200 × 150 مم.', R, 48, { size: 8.5, color: '#444444' });
    const d = (loop) => `M${loop.map(([x, y]) => `${(ox + x * pt).toFixed(2)} ${(oy + y * pt).toFixed(2)}`).join('L')}Z`;
    doc.path([...sheet.outside, ...sheet.inside].map(d).join('')).fill('#c9c9c9', 'even-odd');
    doc.path(sheet.outside.map(d).join('')).lineWidth(0.4).stroke('#cc0000');
    doc.path(sheet.inside.map(d).join('')).lineWidth(0.4).stroke('#cc0000');
    for (const l of sheet.labels) t(l.n, ox + l.x * pt - (l.left ? 0 : 7), oy + l.y * pt, { size: 6.5, color: '#222222' });
    let y = oy + SHEET_H * pt + 12;
    t('What is on it', L, y, { size: 10, bold: true });
    ar('إيه اللي عليها', R, y, { size: 10, bold: true });
    y += 15;
    for (const [n, e, a] of TEST_LEGEND) {
      t(n, L, y, { size: 8, bold: true });
      e.forEach((line, i) => t(line, L + 62, y + i * 11, { size: 7 }));
      a.forEach((line, i) => ar(line, R, y + i * 11, { size: 7.5, maxWidth: 235 }));
      y += Math.max(e.length, a.length) * 11 + 6;
    }
    y += 4;
    t('Report back (for each: the number of the feature)', L, y, { size: 10, bold: true });
    ar('ابعتوا لنا (برقم الجزء في كل واحدة)', R, y, { size: 10, bold: true });
    y += 15;
    TEST_REPORT.forEach(([e, a], i) => {
      t(`${i + 1}. ${e}`, L, y, { size: 8, width: 270 });
      ar(a, R, y, { size: 8, maxWidth: 270 });
      y += 15;
    });
    y += 4;
    t('Also: the cutting speed and power used, the kerf, and any bar that bent or burnt.', L, y, { size: 8, width: 540 });
    ar('وكمان: السرعة والقدرة المستخدمة، وعرض القص، وأي قضيب اتعوج أو اتحرق.', R, y + 11, { size: 8, maxWidth: 540 });
  });
}

function testReadme() {
  const ar = ['إبداع · ebda3.me — اختبار قص المعدن (اقصّوه قبل أول طلب)', '',
    'لوح واحد 200 × 150 مم من صاج مدرفل على البارد 1.5 مم، قطعة واحدة في إطار عرضه 10 مم. الركن العلوي الشمال مقطوع مائل عشان نعرف الاتجاه.',
    'الغرض: نعرف أضيق خط وأضيق شق وأصغر فتحة وأرفع رابط تقدر الورشة تقصّه ويفضل سليم بعد الدهان، ونظبّط حدود المنتج (صفحة الحدود في ebda3.me) على ده.', '',
    'الملفات:', '- test-cut.dxf: ملف القص (DXF بالملي، الطبقات: OUTSIDE الحافة، INSIDE القطع الداخلية).', '- test-cut.svg: نفسه كـ SVG بالملي.',
    '- test-cut.pdf: رسمة بمقاسها الحقيقي (اطبعوا 100%) بأرقام الأجزاء، وشرحها، واللي نطلبه منكم.', '',
    'الأجزاء (من فوق لتحت):', ...TEST_LEGEND.map(([n, , a]) => `- ${n}: ${a.join(' ')}`), '',
    'ابعتوا لنا:', ...TEST_REPORT.map(([, a], i) => `${i + 1}. ${a}`)];
  const en = ['ebda3.me — metal test cut (cut this before the first order)', '',
    'One 200 x 150 mm sheet of 1.5 mm cold-rolled steel, one piece inside a 10 mm frame. The top-left corner is cut off at an angle, to tell its orientation.',
    'Purpose: to learn the thinnest line, the narrowest slot, the smallest hole and the thinnest link the workshop can cut so that it stays sound after powder coating, and set the product\'s limits to that.', '',
    'Files:', '- test-cut.dxf: the cutting file (DXF, mm; layers OUTSIDE = the edge, INSIDE = inner cut-outs).', '- test-cut.svg: the same as SVG in mm.',
    '- test-cut.pdf: a 1:1 drawing (print at 100%) with the part numbers, their meaning, and what we ask you to report.', '',
    'Parts (from the top):', ...TEST_LEGEND.map(([n, e]) => `- ${n}: ${e.join(' ')}`), '',
    'Please report:', ...TEST_REPORT.map(([e], i) => `${i + 1}. ${e}`)];
  return crlf([...ar, '', '────────────', '', ...en, '']);
}

/** The calibration sheet for the owner's workshop (synchronous: the admin route sends it as it is). */
function testCutZip() {
  const laser = require('./laser');
  const sheet = testSheet();
  const layers = [{ name: 'OUTSIDE', color: 1 }, { name: 'INSIDE', color: 5 }];
  const loops = [...sheet.outside.map((points) => ({ layer: 'OUTSIDE', points })), ...sheet.inside.map((points) => ({ layer: 'INSIDE', points }))];
  const { dxf } = laser.dxfOfLoops(SHEET_W, SHEET_H, layers, loops);
  const svg = laser.svgOfLayers(SHEET_W, SHEET_H, { OUTSIDE: sheet.outside, INSIDE: sheet.inside });
  return zipOf([
    { name: 'test-cut.dxf', data: Buffer.from(dxf, 'utf8') },
    { name: 'test-cut.svg', data: Buffer.from(svg, 'utf8') },
    { name: 'test-cut.pdf', data: testPdf(sheet) },
    { name: 'README.txt', data: Buffer.from(testReadme(), 'utf8') },
  ]);
}

module.exports = { hasMetalPack, findShape, orderPackZip, testCutZip };
