'use strict';
/**
 * Automatic preflight of a design's production files (the print PNGs).
 *
 * preflight(design, { readFile, product }) -> { status, checks }
 *   checks: [ { id, level: 'info'|'warn'|'fail', side?, params } ]
 * Check ids and params follow the shared proof contract (resolution, exportSize,
 * empty, outsideSafe, semiTransparent, blankPages, fontNoArabic, fanMismatch, fanTemplate; fontFallback,
 * lowResImage, tinyText and fileType come from the editor through mergeClientChecks).
 */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const METAL_FRAME = require('../public/js/metal-frame');
const METAL_RULES = require('../public/js/metal-rules');
const { pageSides } = require('./products');
const drinkGeom = require('../public/js/drinkware-geom');

const DPI_FAIL = 100;
const DPI_WARN = 150;
/**
 * Resolution needed at final size. Big prints are seen from further away, so they need fewer
 * dots per inch (and browsers can't draw them at 300 DPI anyway). Same tiers as the editor.
 */
function dpiLimits(longSideIn) {
  if (longSideIn > 48) return { fail: 40, warn: 60 }; // roll-ups, tablecloths, banners
  if (longSideIn > 24) return { fail: 72, warn: 110 }; // A1 signs, big canvases, prayer mats
  return { fail: DPI_FAIL, warn: DPI_WARN };
}
const ASPECT_TOLERANCE = 0.015;
const ALPHA_EMPTY = 8; // alpha <= this everywhere: nothing prints
const ALPHA_VISIBLE = 24; // alpha > this: visible artwork
const ALPHA_SOLID = 230; // alpha >= this: prints as solid
const SEMI_WARN_PERCENT = 3;
const ANALYSIS_MAX = 1500; // long side of the sampled alpha grid
const MIN_STRAY_PX = 3; // ignore fewer near-cut pixels than this (stray antialiasing)
const MAX_PIXELS = 130e6; // app.js refuses > 120 MP at upload
const MM_PER_IN = 25.4;
const GARMENT = ['dtf', 'dtg'];
const FAN_TOLERANCE = 0.01; // the print's width against the fan's long arc (drinkware made from measurements)

const round1 = (n) => Math.round(n * 10) / 10;

function statusOf(checks) {
  if (checks.some((c) => c.level === 'fail')) return 'fail';
  if (checks.some((c) => c.level === 'warn')) return 'warn';
  return 'pass';
}

/** Width/height from the PNG header, or null when it is not a PNG. */
function pngSize(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 33) return null;
  if (buf.readUInt32BE(0) !== 0x89504e47 || buf.readUInt32BE(4) !== 0x0d0a1a0a) return null;
  if (buf.toString('latin1', 12, 16) !== 'IHDR') return null;
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  if (!width || !height) return null;
  return { width, height };
}

/** Full-resolution alpha channel (1 byte per pixel). */
async function readAlpha(buf) {
  const { data, info } = await sharp(buf, { limitInputPixels: MAX_PIXELS })
    .ensureAlpha()
    .extractChannel(3)
    .raw()
    .toBuffer({ resolveWithObject: true });
  if (info.channels !== 1) throw new Error('unexpected channel count');
  return { data, width: info.width, height: info.height };
}

/**
 * Nearest-neighbour sample of the alpha channel on a grid of at most
 * ANALYSIS_MAX px on the long side. Nearest (not averaging) keeps the real
 * alpha values, so antialiased edges do not turn into fake soft areas.
 */
function sampleAlpha({ data, width, height }) {
  const scale = Math.min(1, ANALYSIS_MAX / Math.max(width, height));
  if (scale === 1) return { a: data, w: width, h: height };
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));
  const a = new Uint8Array(w * h);
  const xs = new Uint32Array(w);
  for (let x = 0; x < w; x++) xs[x] = Math.min(width - 1, Math.floor(((x + 0.5) * width) / w));
  for (let y = 0; y < h; y++) {
    const row = Math.min(height - 1, Math.floor(((y + 0.5) * height) / h)) * width;
    const o = y * w;
    for (let x = 0; x < w; x++) a[o + x] = data[row + xs[x]];
  }
  return { a, w, h };
}

function maxAlpha(data) {
  let m = 0;
  for (let i = 0; i < data.length; i++) {
    if (data[i] > m) {
      m = data[i];
      if (m === 255) break;
    }
  }
  return m;
}

/**
 * Share of visible pixels that are half transparent (24 < alpha < 230) inside
 * a soft area: the pixel and its 4 neighbours on the sampled grid are all
 * half transparent. One-pixel antialiased edges of crisp shapes do not count.
 */
function semiPercent({ a, w, h }) {
  let visible = 0;
  let soft = 0;
  const semi = (v) => v > ALPHA_VISIBLE && v < ALPHA_SOLID;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const v = a[i];
      if (v <= ALPHA_VISIBLE) continue;
      visible++;
      if (v >= ALPHA_SOLID) continue;
      if (x > 0 && x < w - 1 && y > 0 && y < h - 1 && semi(a[i - 1]) && semi(a[i + 1]) && semi(a[i - w]) && semi(a[i + w])) soft++;
    }
  }
  return visible ? (soft / visible) * 100 : 0;
}

/** Does visible artwork touch the outer edge of the file (within tol px)? Needs a few pixels, not one stray dot. */
function touchesEdge({ a, w, h }, tol = 1) {
  let n = 0;
  for (let y = 0; y < h; y++) {
    const edgeRow = y < tol || y >= h - tol;
    for (let x = 0; x < w; x++) {
      if (!edgeRow && x >= tol && x < w - tol) {
        x = w - tol - 1; // skip the inside of the row
        continue;
      }
      if (a[y * w + x] > ALPHA_VISIBLE && ++n >= MIN_STRAY_PX) return true;
    }
  }
  return false;
}

/**
 * Paper-type rule: visible artwork outside the safe area that is NOT part of a
 * shape reaching the outer (bleed) edge, e.g. text or a logo too close to the
 * cut. Shapes connected to the outer edge (full backgrounds, edge-to-edge
 * stripes) are deliberate bleed and are fine. Returns the smallest distance
 * from the trim in mm, or null.
 */
function nearCutMm({ a, w, h }, { physW, physH, bleedIn, safeIn }) {
  const pxPerInX = w / physW;
  const pxPerInY = h / physH;
  const bleedX = bleedIn * pxPerInX;
  const bleedY = bleedIn * pxPerInY;
  const safeX = (bleedIn + safeIn) * pxPerInX;
  const safeY = (bleedIn + safeIn) * pxPerInY;
  // Artwork that reaches at least half way into the bleed counts as "reaching the edge".
  const tolX = Math.max(1, Math.floor(bleedX * 0.5));
  const tolY = Math.max(1, Math.floor(bleedY * 0.5));
  // Flood fill from visible pixels at the outer edge.
  const reached = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  let sp = 0;
  const seed = (i) => {
    if (!reached[i] && a[i] > ALPHA_VISIBLE) {
      reached[i] = 1;
      stack[sp++] = i;
    }
  };
  for (let y = 0; y < h; y++) {
    const edgeRow = y < tolY || y >= h - tolY;
    for (let x = 0; x < w; x++) {
      if (edgeRow || x < tolX || x >= w - tolX) seed(y * w + x);
      else x = w - tolX - 1;
    }
  }
  while (sp > 0) {
    const i = stack[--sp];
    const x = i % w;
    if (x > 0) seed(i - 1);
    if (x < w - 1) seed(i + 1);
    if (i >= w) seed(i - w);
    if (i < w * (h - 1)) seed(i + w);
  }
  let count = 0;
  let minPxIn = Infinity; // distance to the trim, in inches
  for (let y = 0; y < h; y++) {
    const inSafeY = y >= safeY && y < h - safeY;
    for (let x = 0; x < w; x++) {
      if (inSafeY && x >= safeX && x < w - safeX) {
        x = Math.ceil(w - safeX) - 1; // skip the safe area
        continue;
      }
      const i = y * w + x;
      if (a[i] <= ALPHA_VISIBLE || reached[i]) continue;
      count++;
      const dx = Math.min(x - bleedX, w - 1 - x - bleedX) / pxPerInX;
      const dy = Math.min(y - bleedY, h - 1 - y - bleedY) / pxPerInY;
      const d = Math.max(0, Math.min(dx, dy));
      if (d < minPxIn) minPxIn = d;
    }
  }
  if (count < MIN_STRAY_PX) return null;
  return round1(minPxIn * MM_PER_IN);
}

async function checkSide(design, side, { readFile, product }) {
  const checks = [];
  const add = (id, level, params = {}) => checks.push({ id, level, side: side.id, params });
  const bleed = Number(side.bleedIn) || 0;
  const physW = Number(side.widthIn) + 2 * bleed;
  const physH = Number(side.heightIn) + 2 * bleed;

  // 0. Tapered drinkware: the rectangle is warped to a fan for printing. Its width must be the fan's long arc
  // (φ·r1), or the print would not go round the cup (a design saved before the product was measured again).
  // Params: widthMm (the print's), arcMm (the fan's); fanTemplate (info): squeezePct, how much narrower the design
  // comes out at the narrow edge.
  const fan = side.fan && typeof side.fan === 'object' ? side.fan : null;
  if (fan) {
    const arcMm = Number(fan.phi) * Number(fan.r1);
    const widthMm = Number(side.widthIn) * MM_PER_IN;
    if (!(arcMm > 0) || !(Math.abs(widthMm - arcMm) <= arcMm * FAN_TOLERANCE)) add('fanMismatch', 'fail', { widthMm: round1(widthMm), arcMm: round1(arcMm) || 0 });
    if (Number(fan.r1) > 0 && Number(fan.r2) > 0) add('fanTemplate', 'info', { squeezePct: drinkGeom.squeezePct({ r1: Number(fan.r1), r2: Number(fan.r2) }) });
  }

  let buf;
  try {
    buf = await readFile(`${side.id}-print.png`);
  } catch (e) {
    add('exportSize', 'fail', { error: 'missing' });
    return checks;
  }
  const size = pngSize(buf);
  if (!size) {
    add('exportSize', 'fail', { error: 'notPng' });
    return checks;
  }
  if (!(physW > 0) || !(physH > 0)) {
    add('exportSize', 'fail', { error: 'noPhysicalSize' });
    return checks;
  }

  // 2. Pixel size vs the recorded size and the physical shape.
  const expectedW = Number(side.widthPx) || size.width;
  const expectedH = Number(side.heightPx) || Math.round((expectedW * physH) / physW);
  const aspectOff = Math.abs(size.width / size.height / (physW / physH) - 1);
  if (size.width !== expectedW || size.height !== expectedH || aspectOff > ASPECT_TOLERANCE) {
    add('exportSize', 'fail', {
      widthPx: size.width,
      heightPx: size.height,
      expectedW,
      // The height the physical shape needs (the recorded height comes from the uploaded file itself).
      expectedH: aspectOff > ASPECT_TOLERANCE ? Math.round((expectedW * physH) / physW) : expectedH,
    });
  }

  // 1. Effective resolution at the physical size (bleed included).
  const dpi = Math.round(Math.min(size.width / physW, size.height / physH));
  const lim = dpiLimits(Math.max(physW, physH));
  if (dpi < lim.fail) add('resolution', 'fail', { dpi, minDpi: lim.fail });
  else if (dpi < lim.warn) add('resolution', 'warn', { dpi, minDpi: lim.warn });

  let alpha;
  try {
    alpha = await readAlpha(buf);
  } catch (e) {
    add('exportSize', 'fail', { error: 'unreadable' });
    return checks;
  }

  // 3. Nothing to print.
  if (maxAlpha(alpha.data) <= ALPHA_EMPTY) {
    add('empty', 'fail', {});
    return checks;
  }

  const grid = sampleAlpha(alpha);
  alpha = null; // let the full-size buffer go
  // Embroidered chest with a printed back: only the stitched side skips the print checks.
  const embSide = design.embSide || (design.sides && design.sides[0] && design.sides[0].id);
  const embroidery = side.process ? side.process === 'embroidery' : (design.method === 'embroidery' || design.process === 'embroidery') && side.id === embSide;
  const methods = (product && Array.isArray(product.methods) ? product.methods : [product && product.process]).filter(Boolean);
  const garment = !embroidery && methods.some((m) => GARMENT.includes(m));
  const productSide = product && Array.isArray(product.sides) ? product.sides.find((s) => s.id === side.id) : null;
  const safeIn = Number(productSide && productSide.safeIn) || 0;

  // 4. Artwork too close to the cut / cut off at the edge.
  if (!embroidery && !design.pattern) {
    if (garment) {
      if (touchesEdge(grid)) add('outsideSafe', 'warn', { mm: 0 });
    } else if (safeIn > 0) {
      const mm = nearCutMm(grid, { physW, physH, bleedIn: bleed, safeIn });
      if (mm != null) add('outsideSafe', 'warn', { mm });
    }
  }

  // 5. Soft shadows, glows, half-transparent pictures on film/garment prints.
  if (garment) {
    const percent = semiPercent(grid);
    if (percent > SEMI_WARN_PERCENT) add('semiTransparent', 'warn', { percent: round1(percent) });
  }
  return checks;
}

// ---------- Booklets: pages with nothing on them ----------
/** "2–4, 6, 8–9" from sorted page numbers. */
function pageRanges(nums) {
  const parts = [];
  for (let i = 0; i < nums.length; i++) {
    let j = i;
    while (j + 1 < nums.length && nums[j + 1] === nums[j] + 1) j++;
    parts.push(j > i ? `${nums[i]}\u2013${nums[j]}` : String(nums[i]));
    i = j;
  }
  return parts.join(', ');
}

/**
 * 7. A booklet prints every page its size has (front cover = page 1, back cover = the last page). The editor sends
 * only the pages with something on them, and the others print as blank paper: a warning, not a problem (a blank
 * page can be on purpose). QA tester 1, 26 Nov: an 8-page booklet with only its cover said "Ready to print".
 * Params: pages ("2–8", in reading order), count (how many), total (pages printed).
 */
function blankPages(design, product) {
  if (!product || !product.paged || !Array.isArray(product.sides) || !product.sides.length || !Array.isArray(product.sizes)) return null;
  const order = pageSides(product, design.size && design.size.id);
  const designed = new Set((design.sides || []).map((sd) => sd && sd.id));
  const blank = [];
  order.forEach((sd, i) => {
    if (!designed.has(sd.id)) blank.push(i + 1);
  });
  if (!blank.length || blank.length === order.length) return null; // (no pages at all is the `empty` failure)
  return { id: 'blankPages', level: 'warn', params: { pages: pageRanges(blank), count: blank.length, total: order.length } };
}

// ---------- Arabic text in a font without Arabic letters ----------
/*
 * The editor's English fonts (public/js/templates.js FONTS.english) have no Arabic letters: public/fonts/fonts.css
 * has only their Latin files. Arabic typed in one is drawn by the browser in some other font, so the print is not
 * the font the customer picked, and the SVG print file names a font that can't draw it. Each one with the Arabic
 * font of the same feel the editor uses for it (templates.js ARABIC_FOR; test/qa-tester1-2603.test.js keeps the
 * two lists the same).
 */
const ARABIC_FOR = {
  'Dancing Script': 'Aref Ruqaa', Pacifico: 'Aref Ruqaa', Lobster: 'Aref Ruqaa', Caveat: 'Aref Ruqaa',
  'Playfair Display': 'El Messiri', 'Abril Fatface': 'El Messiri', 'Roboto Slab': 'El Messiri',
  Anton: 'Lalezar', Bungee: 'Lalezar', 'Bebas Neue': 'Lalezar', Oswald: 'Lalezar', Righteous: 'Lalezar', 'Permanent Marker': 'Lalezar',
  Montserrat: 'Cairo',
  'Great Vibes': 'Aref Ruqaa', Cookie: 'Aref Ruqaa', Yesteryear: 'Aref Ruqaa', Kalam: 'Marhey',
  'Irish Grover': 'Lemonada', Julee: 'Marhey', Chewy: 'Lemonada', 'Lilita One': 'Lalezar', Caprasimo: 'Lalezar',
  'League Gothic': 'Lalezar', 'Six Caps': 'Lalezar', Ultra: 'Lalezar', Smokum: 'Rakkas',
};
// Arabic letters and digits (not the Arabic comma, question mark or direction marks alone, nor U+FEFF).
const ARABIC_LETTER_RE = /[\u0620-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFC]/;
const MAX_FONT_CHECKS = 10;
const familyOf = (f) => (typeof f === 'string' ? f.split(',')[0].replace(/["']/g, '').trim() : '');
/** A text as the layers list names it: spaces joined, cut by whole characters with "…". */
function textName(s) {
  const all = Array.from(String(s).replace(/\s+/g, ' ').trim());
  return all.length > 28 ? `${all.slice(0, 27).join('')}\u2026` : all.join('');
}

/**
 * 8. Texts with Arabic letters in a font that has none, from the editor's layout (editor.json), per printed side.
 * Sides the shop replaced with its own file are not drawn from these texts any more. Params: name (the text),
 * font, suggest (an Arabic font of the same feel).
 */
async function arabicFontChecks(design, readFile) {
  if (typeof readFile !== 'function') return [];
  let editor;
  try {
    editor = JSON.parse(String(await readFile('editor.json')));
  } catch (e) {
    return []; // no layout kept (uploaded files, older designs): nothing to check
  }
  if (!editor || typeof editor !== 'object') return [];
  const out = [];
  const replaced = design.replaced || {};
  const walk = (objs, sideId, depth) => {
    if (!Array.isArray(objs) || depth > 20) return;
    for (const o of objs) {
      if (out.length >= MAX_FONT_CHECKS) return;
      if (!o || typeof o !== 'object' || o.visible === false) continue;
      if (Array.isArray(o.objects)) walk(o.objects, sideId, depth + 1);
      if (typeof o.text !== 'string' || !/text/i.test(String(o.type || ''))) continue;
      const font = familyOf(o.fontFamily);
      if (!Object.prototype.hasOwnProperty.call(ARABIC_FOR, font) || !ARABIC_LETTER_RE.test(o.text)) continue;
      const params = { name: textName(o.text), font, suggest: ARABIC_FOR[font] };
      if (!out.some((c) => c.side === sideId && c.params.name === params.name && c.params.font === font)) out.push({ id: 'fontNoArabic', level: 'warn', side: sideId, params });
    }
  };
  for (const side of Array.isArray(design.sides) ? design.sides : []) {
    if (!side || replaced[side.id] || !Object.prototype.hasOwnProperty.call(editor, side.id)) continue;
    const ed = editor[side.id];
    walk(ed && ed.objects, side.id, 0);
  }
  return out;
}

/**
 * 9. Products sold by the number of letters at the size's height (Giant Event Letters: `laser.maxPieces`,
 * `laser.fillHeight`; QA 28 Nov), from the editor's layout: tooManyPieces (fail; params n, max) counts the letters of
 * every text (spaces left out) and one for every other shape; lettersSmall (fail; params name) a text whose box is
 * under 75 % of the print area's height.
 */
async function letterSetChecks(design, readFile, product) {
  const L = product && product.laser;
  if (!L || !(L.maxPieces || L.fillHeight) || typeof readFile !== 'function') return [];
  let editor;
  try {
    editor = JSON.parse(String(await readFile('editor.json')));
  } catch (e) {
    return [];
  }
  const out = [];
  for (const side of Array.isArray(design.sides) ? design.sides : []) {
    const ed = editor && editor[side.id];
    const objs = (ed && Array.isArray(ed.objects) ? ed.objects : []).filter((o) => o && typeof o === 'object' && o.visible !== false);
    const isText = (o) => typeof o.text === 'string' && /text/i.test(String(o.type || ''));
    const pieces = objs.reduce((n, o) => n + (isText(o) ? [...o.text.replace(/\s+/g, '')].length : 1), 0);
    if (L.maxPieces && pieces > L.maxPieces) out.push({ id: 'tooManyPieces', level: 'fail', side: side.id, params: { n: pieces, max: L.maxPieces } });
    const def = (product.sides || []).find((sd) => sd.id === side.id);
    const areaH = def && def.printArea && Number(def.printArea.h);
    if (L.fillHeight && areaH > 0) {
      for (const o of objs.filter(isText)) {
        if ((Number(o.height) || 0) * Math.abs(Number(o.scaleY) || 1) < areaH * 0.75) out.push({ id: 'lettersSmall', level: 'fail', side: side.id, params: { name: textName(o.text) } });
      }
    }
  }
  return out;
}

// ---------- Metal calligraphy: one piece of steel, and the verses never changed ----------
const METAL_PPM = 2; // the mask is judged at 2 px per mm
const METAL_MAX_PX = 8e6;

/**
 * 11. Products cut from one piece of metal (`product.metal`; metal calligraphy wall art, 30 Nov 2026): the print
 * PNG's alpha, taken to 2 px/mm of the side's physical size and cut at 128, goes through public/js/metal-rules.js
 * (the editor's own rules). Fails send the item to the shop's review. Ids (params): metalPieces (n: pieces of
 * metal, more than one), metalThin (n: thin spots, lines under `metal.minLineMm`), metalNarrow (n: gaps between
 * parts under `metal.minGapMm`). Small enclosed holes do not fail: the editor fills them.
 */
async function metalChecks(design, readFile, product) {
  if (!product || !product.metal || typeof readFile !== 'function') return [];
  const out = [];
  for (const side of Array.isArray(design.sides) ? design.sides : []) {
    const bleed = Number(side.bleedIn) || 0;
    const physW = (Number(side.widthIn) + 2 * bleed) * MM_PER_IN;
    const physH = (Number(side.heightIn) + 2 * bleed) * MM_PER_IN;
    if (!(physW > 0) || !(physH > 0)) continue;
    let buf;
    try {
      buf = await readFile(`${side.id}-print.png`);
    } catch (e) {
      continue; // (checkSide already fails a missing file)
    }
    const w = Math.round(physW * METAL_PPM);
    const h = Math.round(physH * METAL_PPM);
    if (!Buffer.isBuffer(buf) || w < 8 || h < 8 || w * h > METAL_MAX_PX) continue;
    let data;
    try {
      data = await sharp(buf, { limitInputPixels: MAX_PIXELS }).ensureAlpha().extractChannel(3).resize(w, h, { fit: 'fill' }).raw().toBuffer();
    } catch (e) {
      continue;
    }
    const mask = new Uint8Array(w * h);
    for (let i = 0; i < mask.length; i++) mask[i] = data[i] >= 128 ? 1 : 0;
    const m = METAL_FRAME.spec(product);
    // (The editor judges the drawing itself at the limit plus one pixel; the print file, resampled here, can lose that
    // pixel along an edge, and a design the editor passed came back «thin» and went to review. Here one pixel less is
    // asked: the server is the safety net for a part clearly too thin (at 2 px/mm, a straight part passes from 3 px,
    // 1.5 mm); the editor and the quick order keep the limit itself, with a pixel to spare.)
    const slack = 1 / METAL_PPM;
    const a = METAL_RULES.analyse(mask, w, h, { ppm: METAL_PPM, minLineMm: m.minLineMm - slack, minGapMm: m.minGapMm - slack, minHoleMm: m.minHoleMm });
    if (a.pieces > 1) out.push({ id: 'metalPieces', level: 'fail', side: side.id, params: { n: a.pieces } });
    if (a.thin.length) out.push({ id: 'metalThin', level: 'fail', side: side.id, params: { n: a.thin.length } });
    if (a.narrow.length) out.push({ id: 'metalNarrow', level: 'fail', side: side.id, params: { n: a.narrow.length } });
  }
  return out;
}

/** The verses the shop offers, exactly as saved from Tanzil (src/quran/*.txt, whitespace collapsed), and the phrases. */
let METAL_TEXTS = null;
function metalTexts() {
  if (METAL_TEXTS) return METAL_TEXTS;
  const dir = path.join(__dirname, 'quran');
  const verses = [];
  const bySource = {};
  for (const f of fs.readdirSync(dir)) {
    if (!/^\d+-\d+\.txt$/.test(f)) continue;
    const text = fs.readFileSync(path.join(dir, f), 'utf8').trim().replace(/\s+/g, ' ');
    verses.push(text);
    bySource[f] = text.split(' ');
  }
  // «الْحَمْدُ لِلَّهِ» opens 1:2; «مَا شَاءَ اللَّهُ» is in 18:39 (the words are taken from the files, never typed here).
  const phrases = [];
  const hamd = bySource['1-2.txt'];
  if (hamd) phrases.push(hamd.slice(0, 2).join(' '));
  const kahf = bySource['18-39.txt'];
  if (kahf) {
    const i = kahf.findIndex((x, k) => x === 'مَا' && kahf[k + 1] === 'شَاءَ');
    if (i >= 0) phrases.push(kahf.slice(i, i + 3).join(' '));
  }
  METAL_TEXTS = new Set([...verses, ...phrases]);
  return METAL_TEXTS;
}

/**
 * 12. THE VERSE RULE (owner, 30 Nov 2026): a verse is never changed, not one word fewer or more, not one letter or
 * mark. The text objects marked `lockLayer` (the ready designs' locked items) of a side, in their saved order and
 * joined with single spaces, must be EXACTLY (no Unicode normalising) one of the verses in src/quran/*.txt or one of
 * the phrases «الْحَمْدُ لِلَّهِ», «مَا شَاءَ اللَّهُ»; otherwise metalVerse fails (params name: the text). A side with no
 * locked text is the customer's own and is not checked. Only for products with `metal`.
 */
async function metalVerseChecks(design, readFile, product) {
  if (!product || !product.metal || typeof readFile !== 'function') return [];
  let editor;
  try {
    editor = JSON.parse(String(await readFile('editor.json')));
  } catch (e) {
    return [];
  }
  if (!editor || typeof editor !== 'object') return [];
  const known = metalTexts();
  const out = [];
  for (const side of Array.isArray(design.sides) ? design.sides : []) {
    const ed = editor[side.id];
    if (!ed || !Array.isArray(ed.objects)) continue;
    const locked = [];
    const walk = (objs, depth) => {
      if (!Array.isArray(objs) || depth > 20) return;
      for (const o of objs) {
        if (!o || typeof o !== 'object' || o.visible === false) continue;
        if (Array.isArray(o.objects)) walk(o.objects, depth + 1);
        if (o.lockLayer === true && typeof o.text === 'string' && /text/i.test(String(o.type || ''))) locked.push(o.text.trim().replace(/\s+/g, ' '));
      }
    };
    walk(ed.objects, 0);
    if (!locked.length) continue;
    const joined = locked.join(' ');
    if (!known.has(joined)) out.push({ id: 'metalVerse', level: 'fail', side: side.id, params: { name: textName(joined) } });
  }
  return out;
}

/**
 * 10. A product that takes no photos (`tools.upload`: false takes no pictures at all, 'logo' takes logo files only;
 * the Ramadan lanterns, engraved in one tone on a small plaque; owner, 29 Nov 2026): a photo in the layout fails
 * photoNotAllowed (params count), so the shop looks at the item before it is made. The editor already refuses them;
 * this catches an older draft or a layout sent some other way. Pictures inside groups count too. On a 'logo' product a
 * picture the editor marked as a logo file (`logoFile`) is read and passes when its colours are a drawing's, not a
 * photo's (public/js/logo-check.js, the editor's own rule); one that can't be read counts as a photo.
 */
const LOGO = require('../public/js/logo-check');
const MAX_LOGOS_READ = 12;
async function photoLike(o) {
  const m = /^data:image\/(?:png|jpeg|webp|gif);base64,([A-Za-z0-9+/=]+)$/.exec(typeof o.src === 'string' ? o.src : '');
  if (!m) return true;
  try {
    const { data } = await require('sharp')(Buffer.from(m[1], 'base64'), { limitInputPixels: 40e6 })
      .resize(1000, 1000, { fit: 'inside', withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    return LOGO.logoColours(data).photo;
  } catch (e) {
    return true;
  }
}
async function noPhotoChecks(design, readFile, product) {
  const mode = product && product.tools ? product.tools.upload : undefined;
  if ((mode !== false && mode !== 'logo') || typeof readFile !== 'function') return [];
  let editor;
  try {
    editor = JSON.parse(String(await readFile('editor.json')));
  } catch (e) {
    return [];
  }
  if (!editor || typeof editor !== 'object') return [];
  const out = [];
  let read = 0;
  const count = async (objs, depth) => {
    if (!Array.isArray(objs) || depth > 20) return 0;
    let n = 0;
    for (const o of objs) {
      if (!o || typeof o !== 'object' || o.visible === false) continue;
      if (/^image$/i.test(String(o.type || ''))) {
        const logo = mode === 'logo' && o.logoFile === true && read++ < MAX_LOGOS_READ;
        if (!logo || (await photoLike(o))) n++;
      }
      if (Array.isArray(o.objects)) n += await count(o.objects, depth + 1);
    }
    return n;
  };
  for (const side of Array.isArray(design.sides) ? design.sides : []) {
    if (!side || !Object.prototype.hasOwnProperty.call(editor, side.id)) continue;
    const ed = editor[side.id];
    const n = await count(ed && ed.objects, 0);
    if (n) out.push({ id: 'photoNotAllowed', level: 'fail', side: side.id, params: { count: n } });
  }
  return out;
}

/**
 * Checks every printed side of a saved design. Never throws for bad or
 * missing files: those come back as a failed `exportSize` check.
 */
async function preflight(design, { readFile, product } = {}) {
  if (!design || typeof design !== 'object') {
    const checks = [{ id: 'exportSize', level: 'fail', params: { error: 'noDesign' } }];
    return { status: 'fail', checks };
  }
  // Gang sheets and books have their own checks (per item / per page).
  if (design.kind === 'gangsheet' || design.kind === 'book') {
    return { status: 'pass', checks: [{ id: 'skipped', level: 'info', params: { kind: design.kind } }] };
  }
  const checks = [];
  const sides = Array.isArray(design.sides) ? design.sides : [];
  if (!sides.length) checks.push({ id: 'empty', level: 'fail', params: {} });
  for (const side of sides) {
    try {
      checks.push(...(await checkSide(design, side, { readFile, product })));
    } catch (e) {
      checks.push({ id: 'exportSize', level: 'fail', side: side && side.id, params: { error: 'unreadable' } });
    }
  }
  // 6. fileType: the design does not record converted PDF/AI/EPS artwork (the
  // editor converts it through /api/artwork without marking the object), so
  // it can only arrive from the editor via mergeClientChecks.
  // 7. Booklet pages left blank, 8. Arabic in a font without Arabic letters (warnings: neither stops the order).
  try {
    const blank = blankPages(design, product);
    if (blank) checks.push(blank);
    checks.push(...(await arabicFontChecks(design, readFile)));
    checks.push(...(await letterSetChecks(design, readFile, product)));
  } catch (e) {
    // (Only warnings: a layout that can't be read never fails the print files' own checks.)
  }
  try {
    checks.push(...(await metalVerseChecks(design, readFile, product)));
    checks.push(...(await metalChecks(design, readFile, product)));
  } catch (e) {
    // (Metal checks that can't run are left to the shop's own review.)
  }
  try {
    checks.push(...(await noPhotoChecks(design, readFile, product)));
  } catch (e) {
    // (A layout that can't be read is not checked for photos.)
  }
  return { status: statusOf(checks), checks };
}

// ---------- Checks reported by the editor ----------
const CLIENT_IDS = new Set(['fontFallback', 'lowResImage', 'tinyText', 'outsideSafe', 'fileType', 'hiddenText', 'inkOnColour', 'fieldText', 'sampleText', 'cutPieces', 'cutPhoto', 'cutEdge', 'embSmallText', 'embColors', 'embPhoto', 'embGradient']);
const LEVELS = new Set(['info', 'warn', 'fail']);
const MAX_CLIENT_CHECKS = 50;
const MAX_STR = 100;
const MAX_PARAMS = 8;
const MAX_LIST = 10;
const SIDE_RE = /^[A-Za-z0-9_-]{1,40}$/;
const KEY_RE = /^[A-Za-z][A-Za-z0-9_]{0,31}$/;

function cleanValue(v) {
  if (typeof v === 'string') return v.length <= MAX_STR ? v : undefined;
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
  if (typeof v === 'boolean') return v;
  return undefined;
}

function cleanParams(params) {
  if (params == null) return {};
  if (typeof params !== 'object' || Array.isArray(params)) return null;
  const keys = Object.keys(params);
  if (keys.length > MAX_PARAMS) return null;
  const out = {};
  for (const k of keys) {
    if (!KEY_RE.test(k)) return null;
    const v = params[k];
    if (Array.isArray(v)) {
      // e.g. fontFallback { fonts: ['Cairo', ...] }
      if (v.length > MAX_LIST) return null;
      const list = v.map(cleanValue);
      if (list.some((x) => x === undefined)) return null;
      out[k] = list;
    } else {
      const c = cleanValue(v);
      if (c === undefined) return null;
      out[k] = c;
    }
  }
  return out;
}

/**
 * Adds the editor's own checks to a server result. Unknown ids, bad levels and
 * checks with oversized or non-primitive params are dropped; at most 50 are
 * kept. `fileType` is always info. Returns a new result with the status recomputed.
 */
function mergeClientChecks(serverResult, clientChecks) {
  const base = serverResult && Array.isArray(serverResult.checks) ? serverResult.checks.slice() : [];
  const seen = new Set(base.map((c) => JSON.stringify([c.id, c.side || null, c.params || {}])));
  const added = [];
  for (const c of Array.isArray(clientChecks) ? clientChecks : []) {
    if (added.length >= MAX_CLIENT_CHECKS) break;
    if (!c || typeof c !== 'object' || !CLIENT_IDS.has(c.id)) continue;
    let level = c.level == null ? 'warn' : c.level;
    if (!LEVELS.has(level)) continue;
    if (c.id === 'fileType') level = 'info';
    if (c.side != null && (typeof c.side !== 'string' || !SIDE_RE.test(c.side))) continue;
    const params = cleanParams(c.params);
    if (!params) continue;
    const check = { id: c.id, level, ...(c.side != null ? { side: c.side } : {}), params };
    const key = JSON.stringify([check.id, check.side || null, params]);
    if (seen.has(key)) continue;
    seen.add(key);
    added.push(check);
  }
  const checks = [...base, ...added];
  return { ...(serverResult || {}), status: statusOf(checks), checks };
}

module.exports = {
  preflight,
  dpiLimits,
  mergeClientChecks,
  metalChecks,
  metalVerseChecks,
  statusOf,
  ARABIC_FOR,
  THRESHOLDS: { DPI_FAIL, DPI_WARN, ASPECT_TOLERANCE, ALPHA_EMPTY, ALPHA_VISIBLE, ALPHA_SOLID, SEMI_WARN_PERCENT, FAN_TOLERANCE },
};
