'use strict';

/**
 * Print-file production: everything the print shop downloads is derived from
 * the transparent RGB PNG the editor uploads (artwork + bleed at ~300 DPI).
 */
const sharp = require('sharp');
const PDFDocument = require('pdfkit');
const { drawSlug, K100 } = require('./pdf-slug');
const { inWorker, pngHasAlpha, onWorker } = require('./pdf-worker');

sharp.cache(false); // print files are big and used once; don't keep them in memory

/** Embed the sRGB profile and the DPI so print software reads the right size and colours. */
async function finalizePrintPng(buf, dpi) {
  return sharp(buf, { limitInputPixels: 80e6 })
    .withIccProfile('srgb')
    .withDensity(dpi)
    .png({ compressionLevel: 6 })
    .toBuffer();
}

async function pngInfo(buf) {
  const m = await sharp(buf, { limitInputPixels: 80e6 }).metadata();
  return { width: m.width, height: m.height, hasAlpha: !!m.hasAlpha };
}

/** Mirror image, for sublimation transfer paper. */
async function mirroredPng(buf, dpi) {
  return sharp(buf, { limitInputPixels: 80e6 }).flop().withIccProfile('srgb').withDensity(dpi).png().toBuffer();
}

/**
 * CMYK TIFF for paper/offset printing. Transparent areas become white paper.
 * Converted with libvips' built-in CMYK profile, which is embedded in the file.
 */
async function cmykTiff(buf, dpi) {
  return sharp(buf, { limitInputPixels: 80e6 })
    .flatten({ background: '#ffffff' })
    .withIccProfile('cmyk')
    .withDensity(dpi)
    .tiff({ compression: 'lzw' })
    .toBuffer();
}

/** RGB -> CMYK -> RGB round trip so shoppers can see how bright colours will print. */
async function cmykProof(buf) {
  // (The limit on every decode of the shopper's picture, not only the first: Code check #210.)
  const IN = { limitInputPixels: 8e6, failOn: 'truncated' };
  const meta = await sharp(buf, IN).metadata();
  const alpha = meta.hasAlpha ? await sharp(buf, IN).extractChannel('alpha').toBuffer() : null;
  const cmyk = await sharp(buf, IN).flatten({ background: '#ffffff' }).withIccProfile('cmyk').tiff().toBuffer();
  let back = sharp(cmyk).toColourspace('srgb').withIccProfile('srgb');
  if (alpha) back = back.joinChannel(alpha);
  return back.png().toBuffer();
}

/**
 * Print-ready PDF at the exact physical size.
 * Page = trim + bleed (+ a margin with crop marks when `marks` is set).
 * TrimBox and BleedBox are set so prepress software knows where to cut.
 */
function printPdf(pngBuf, spec, opts = {}) {
  // c7 (#210): pdfkit decodes a transparent PNG synchronously; a big one is built on a worker thread.
  if (!onWorker && pngHasAlpha(pngBuf)) return inWorker(__filename, '_printPdfHere', [pngBuf, spec, opts]);
  return printPdfHere(pngBuf, spec, opts);
}
function printPdfHere(pngBuf, spec, { marks = false, title = '', slug = '' } = {}) {
  const pt = 72;
  const trimW = spec.widthIn * pt;
  const trimH = spec.heightIn * pt;
  const b = (spec.bleedIn || 0) * pt;
  const m = marks ? 0.4 * pt : 0;
  const W = trimW + 2 * b + 2 * m;
  const H = trimH + 2 * b + 2 * m;
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: [W, H], margin: 0, autoFirstPage: true, info: { Title: title, Creator: 'ebda3' } });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const box = (x0, y0, x1, y1) => [x0, y0, x1, y1]; // PDF boxes, origin bottom-left (margins are symmetric)
    doc.page.dictionary.data.BleedBox = box(m, m, W - m, H - m);
    doc.page.dictionary.data.TrimBox = box(m + b, m + b, W - m - b, H - m - b);
    doc.page.dictionary.data.ArtBox = box(m + b, m + b, W - m - b, H - m - b);

    doc.image(pngBuf, m, m, { width: trimW + 2 * b, height: trimH + 2 * b });

    if (marks) {
      const len = 0.25 * pt;
      const gap = Math.max(b, 0.0625 * pt) + 2;
      const x0 = m + b;
      const y0 = m + b;
      const x1 = W - m - b;
      const y1 = H - m - b;
      doc.lineWidth(0.25).strokeColor(K100);
      for (const [x, sx] of [[x0, -1], [x1, 1]]) {
        for (const [y, sy] of [[y0, -1], [y1, 1]]) {
          doc.moveTo(x + sx * gap, y).lineTo(x + sx * (gap + len), y).stroke(); // horizontal mark
          doc.moveTo(x, y + sy * gap).lineTo(x, y + sy * (gap + len)).stroke(); // vertical mark
        }
      }
      // Fits small pieces too: wraps and gets smaller, between the bottom crop marks (issue #10).
      if (slug) drawSlug(doc, slug, { W, H, m, b });
    }
    doc.end();
  });
}

/**
 * The same print-ready PDF, mirrored left to right: for prints that are read through the material
 * (a clear window sticker stuck inside the glass). The slug says so, so nobody mirrors it twice.
 */
async function printPdfMirrored(pngBuf, spec, opts = {}) {
  const flopped = await sharp(pngBuf, { limitInputPixels: 80e6 }).flop().png().toBuffer();
  return printPdf(flopped, spec, { ...opts, slug: [opts.slug, 'MIRRORED'].filter(Boolean).join(' · ') });
}

// ---------- UV ----------
/**
 * UV white-ink layer (clear acrylic with a white backing, dark or see-through materials): solid white
 * wherever the design has ink, the same size and DPI as the print file. No choke: on UV the white sits
 * under (or, printed in reverse on clear acrylic, behind) the colour, and the printer's RIP sets its own.
 */
async function uvWhite(buf, dpi, cutoff = 40) {
  const { data: mask, info } = await sharp(buf, { limitInputPixels: 80e6 }).ensureAlpha().extractChannel('alpha')
    .threshold(cutoff).raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(info.width * info.height * 4, 255);
  for (let i = 0; i < info.width * info.height; i++) out[i * 4 + 3] = mask[i * info.channels];
  return sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } }).withDensity(dpi).png().toBuffer();
}

// ---------- DTG & DTF ----------
// Note: sharp's morphology is named for dark shapes on light backgrounds, so on
// an alpha mask (light shape) `dilate` shrinks the shape and `erode` grows it.

/** Edges soft enough to leave half-transparent pixels print badly on film: make the alpha crisp. */
async function hardAlpha(buf, cutoff = 128) {
  const { data, info } = await sharp(buf, { limitInputPixels: 80e6 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 3; i < data.length; i += 4) data[i] = data[i] >= cutoff ? 255 : 0;
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

/**
 * DTF film file: crisp alpha (the RIP builds the white layer from it) and
 * mirrored, because the film is pressed print-side down.
 */
async function dtfFilmPng(buf, dpi, { mirror = true } = {}) {
  let out = sharp(await hardAlpha(buf), { limitInputPixels: 80e6 });
  if (mirror) out = out.flop();
  return out.withIccProfile('srgb').withDensity(dpi).png().toBuffer();
}

/**
 * DTG white underbase for dark garments: white wherever the design has ink,
 * choked (pulled in) by a couple of pixels so no white peeks out at the edges.
 */
async function dtgUnderbase(buf, dpi, chokePx = 2) {
  const { data: mask, info } = await sharp(buf, { limitInputPixels: 80e6 }).ensureAlpha().extractChannel('alpha')
    .threshold(40).dilate(chokePx).raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(info.width * info.height * 4, 255);
  for (let i = 0; i < info.width * info.height; i++) out[i * 4 + 3] = mask[i * info.channels];
  return sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } }).withDensity(dpi).png().toBuffer();
}

/**
 * Lay several pieces of artwork out on one roll of DTF film and return a PDF.
 * pieces: [{ png, widthIn, heightIn, label }]. Pieces are nested with the
 * shared packer, made crisp and mirrored; each gets a small label for sorting.
 */
async function filmPdf(pieces, { rollWidthIn = 22, gapIn = 0.25, mirror = true, title = 'DTF film', labels = true, margin = 0.25, placements = null, lengthIn: fixedLength = null } = {}) {
  const { pack } = require('../public/js/nesting');
  const labelH = labels ? 0.14 : 0;
  const usable = rollWidthIn - 2 * margin;
  // A ready-made layout (customer gang sheets) is used as is; otherwise nest the pieces.
  const layout = placements ? { placements, length: fixedLength - 2 * margin } : pack(pieces.map((p, i) => ({ id: i, w: p.widthIn, h: p.heightIn + labelH })), usable, gapIn);
  const lengthIn = fixedLength || layout.length + 2 * margin;
  const pt = 72;
  const maxPageIn = 196; // PDF readers cap pages at 200 in; longer films continue on the next page
  const pages = Math.max(1, Math.ceil(lengthIn / maxPageIn));
  const prepared = await Promise.all(layout.placements.map(async (pl) => {
    const piece = pieces[pl.id];
    let img = sharp(await hardAlpha(piece.png), { limitInputPixels: 80e6 });
    if (pl.rotated) img = img.rotate(90);
    if (mirror) img = img.flop();
    return { pl, piece, png: await img.png().toBuffer(), label: labels && piece.label ? labelSpot(pl, piece) : null };
  }));
  // Each label is drawn once, on a page where its piece is printed: right under the piece, or right
  // above it when the space under it is cut off by a page break (e.g. a piece ending exactly at the break).
  function labelSpot(pl, piece) {
    const y = margin + pl.y;
    const ih = pl.rotated ? piece.widthIn : piece.heightIn;
    const lineIn = (6 / 72) * 1.2; // one 6 pt line
    const pageOf = (v) => Math.min(pages - 1, Math.max(0, Math.floor(v / maxPageIn)));
    const fits = (top) => top >= 0 && top + lineIn <= lengthIn && pageOf(top) === pageOf(top + lineIn - 1e-6);
    const under = y + ih + 0.02;
    const above = y - 0.02 - lineIn;
    const bottomPage = pageOf(y + ih - 1e-6);
    const topPage = pageOf(y);
    if (fits(under) && pageOf(under) === bottomPage) return { y: under, page: bottomPage };
    if (fits(above) && pageOf(above) === topPage) return { y: above, page: topPage };
    // A piece filling its pages from top to bottom: the label goes on the first line of its last page.
    return { y: fits(under) ? under : bottomPage * maxPageIn, page: fits(under) ? pageOf(under) : bottomPage };
  }
  // c7 (#210): every piece is a transparent PNG, which pdfkit decodes synchronously: the sheet is built on a worker.
  const job = {
    prepared: prepared.map(({ pl, piece, png, label }) => ({ pl, piece: { label: piece.label, widthIn: piece.widthIn, heightIn: piece.heightIn }, png, label })),
    pages, maxPageIn, lengthIn, rollWidthIn, margin, mirror, title, count: layout.placements.length,
  };
  return onWorker ? filmDoc(job) : inWorker(__filename, '_filmDoc', [job]);
}

/** The film sheet's PDF from the prepared pieces (filmPdf's last step). */
function filmDoc({ prepared, pages, maxPageIn, lengthIn, rollWidthIn, margin, mirror, title, count }) {
  const pt = 72;
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ autoFirstPage: false, margin: 0, info: { Title: title, Creator: 'ebda3' } });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve({ pdf: Buffer.concat(chunks), lengthIn, pieces: count }));
    doc.on('error', reject);
    // A piece across two pages is opened once and drawn on both (pdfkit stores a Buffer again on every doc.image()).
    const opened = new Map();
    const pic = (png) => { if (!opened.has(png)) opened.set(png, doc.openImage(png)); return opened.get(png); };
    for (let pg = 0; pg < pages; pg++) {
      const top = pg * maxPageIn;
      const h = Math.min(maxPageIn, lengthIn - top);
      doc.addPage({ size: [rollWidthIn * pt, h * pt], margin: 0 });
      for (const { pl, piece, png, label } of prepared) {
        const y = margin + pl.y;
        const w = pl.rotated ? piece.heightIn : piece.widthIn;
        const ih = pl.rotated ? piece.widthIn : piece.heightIn;
        // On mirrored film, positions are mirrored too so the whole sheet reads correctly after pressing.
        const x = mirror ? rollWidthIn - margin - pl.x - w : margin + pl.x;
        if (y + ih > top && y < top + h) doc.image(pic(png), x * pt, (y - top) * pt, { width: w * pt, height: ih * pt });
        if (label && label.page === pg) {
          doc.font('Helvetica').fontSize(6).fillColor('#9aa0a6').text(piece.label, x * pt, (label.y - top) * pt, { lineBreak: false });
        }
      }
    }
    doc.end();
  });
}

/**
 * Photo quality boost: enlarge with Lanczos resampling (up to `scale` times,
 * at most 4000 px on the long side), lightly clean JPEG noise, then sharpen.
 * Keeps transparency (PNG out) or returns a high-quality JPEG.
 */
async function enhancePhoto(buf, scale) {
  const meta = await sharp(buf, { limitInputPixels: 40e6 }).metadata();
  if (!meta.width || !meta.height) throw new Error('not an image');
  // The size as the photo is shown, after its EXIF turn (.rotate() below): metadata()'s width and height are as stored,
  // so a phone's portrait photo was resized into a landscape box and cut (Code check #210, sharp 0.35 docs).
  const up = meta.autoOrient && meta.autoOrient.width ? meta.autoOrient : (meta.orientation || 1) >= 5 ? { width: meta.height, height: meta.width } : meta;
  const long = Math.max(up.width, up.height);
  const k = Math.max(1, Math.min(scale, 4, 4000 / long));
  const w = Math.round(up.width * k);
  const h = Math.round(up.height * k);
  const alpha = Boolean(meta.hasAlpha);
  let img = sharp(buf, { limitInputPixels: 40e6 }).rotate();
  if (!alpha && meta.format === 'jpeg') img = img.median(3);
  img = img.resize(w, h, { kernel: 'lanczos3' }).sharpen({ sigma: 0.6 + 0.25 * k, m1: 0.6, m2: 2.2 });
  const data = alpha ? await img.png({ compressionLevel: 8 }).toBuffer() : await img.jpeg({ quality: 92, mozjpeg: true }).toBuffer();
  return { data, format: alpha ? 'png' : 'jpeg', scale: +(w / up.width).toFixed(3), width: w, height: h };
}


// ---------- Finish masks (#340; built for raised gloss, #306) ----------
/**
 * Reads a finish mask PNG (#340; the same engine as #306's gloss mask) into the printer's rule: a pixel is FINISH (gloss, foil)
 * when it is opaque enough (alpha >= 128) AND dark (mean of R, G, B < 128); everything else is empty. Every pixel in the
 * bleed (outside the trim box) is forced empty, whatever the file holds ("No finish in the bleed").
 * Takes the mask PNG (600 ppi, the size of the print page's bleed box) and the side's spec { widthIn, heightIn, bleedIn }.
 * Returns { width, height, bits, trimPx, glossPx }: `bits` is the 1-bit stencil data (MSB first, each row padded
 * to a whole byte; bit 0 = paint, 1 = leave empty: the PDF's /Decode [0 1] reading), glossPx = gloss pixels (only the
 * trim box can hold any), trimPx = the trim box's pixel count. Shared by glossMaskPdf and glossCoverage so the PDF
 * and the coverage figure can never disagree about what is gloss.
 */
async function glossBits(png, spec) {
  const { data, info } = await sharp(png, { limitInputPixels: 80e6 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const bleedIn = spec.bleedIn || 0;
  const ppi = width / (spec.widthIn + 2 * bleedIn); // the mask's own resolution
  const bleedPx = Math.round(bleedIn * ppi);
  const rowBytes = Math.ceil(width / 8);
  const bits = Buffer.alloc(rowBytes * height, 0xff); // all 1 = nothing painted
  let glossPx = 0;
  const x0 = bleedPx, x1 = width - bleedPx, y0 = bleedPx, y1 = height - bleedPx;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * width + x) * channels;
      if (data[i + 3] >= 128 && data[i] + data[i + 1] + data[i + 2] < 384) { // mean of R,G,B < 128
        bits[y * rowBytes + (x >> 3)] &= ~(0x80 >> (x & 7)); // bit 0 = paint
        glossPx++;
      }
    }
  }
  return { width, height, bits, trimPx: Math.max(0, x1 - x0) * Math.max(0, y1 - y0), glossPx, };
}

/**
 * How much of the side's trim area a finish mask covers (#340), in percent with one decimal (0 to 100), counted from the server's own
 * copy of the mask with the same rule as glossMaskPdf. Stored as `coveragePct` on the finish layer and read by the return check
 * (more than SETTINGS.coverageWarnPct means "put a sheet between the pieces"). (#306, research point 10.)
 */
async function glossCoverage(png, spec) {
  const g = await glossBits(png, spec);
  return g.trimPx ? Math.round((g.glossPx / g.trimPx) * 1000) / 10 : 0;
}

/**
 * The printer's mask page for ONE finish layer (a finish mask, #340; #306 research point 7 "one 100% K page per glossed side"; build file
 * "The printer's file"). Page size, BleedBox, TrimBox and ArtBox are exactly those of the side's print PDF without marks
 * (printPdfHere with marks = false), so the two pages stack. The only content is one 1-bit STENCIL IMAGE MASK
 * (/ImageMask true) painted in DeviceCMYK 0 0 0 1: pure 100% K, hard edges, no grey, no transparency, no slug, no marks,
 * no label (on a mask any black is read as a finish). It is a stencil mask in K100 and not an RGB picture because RGB black
 * is turned by a printer's RIP into a four-colour mix (src/pdf-slug.js says the same for marks), and spot-UV machines
 * (MOO "0/0/0/100", Duplo, MGI) read a one-colour mask.
 * Takes the stored mask PNG (600 ppi, bleed box size, black where gloss goes, transparent elsewhere), the side's spec
 * { widthIn, heightIn, bleedIn } and { title }. Returns a Promise of the PDF Buffer. Gloss pixels: see glossBits.
 */
async function glossMaskPdf(maskPng, spec, { title = '' } = {}) {
  const g = await glossBits(maskPng, spec);
  const pt = 72;
  const b = (spec.bleedIn || 0) * pt;
  const W = spec.widthIn * pt + 2 * b;
  const H = spec.heightIn * pt + 2 * b;
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: [W, H], margin: 0, autoFirstPage: true, info: { Title: title, Creator: 'ebda3' } });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    // The same boxes printPdfHere sets with marks = false (margin 0).
    doc.page.dictionary.data.BleedBox = [0, 0, W, H];
    doc.page.dictionary.data.TrimBox = [b, b, W - b, H - b];
    doc.page.dictionary.data.ArtBox = [b, b, W - b, H - b];
    // The stencil (pdfkit 0.21: doc.ref + ref.end deflates it; placed like doc.image does: transform(w,0,0,-h,x,y+h) then Do).
    const ref = doc.ref({ Type: 'XObject', Subtype: 'Image', Width: g.width, Height: g.height, ImageMask: true, BitsPerComponent: 1, Decode: [0, 1] });
    ref.end(g.bits);
    doc.page.xobjects.GlossMask = ref;
    doc.fillColor(K100);
    doc.save();
    doc.transform(W, 0, 0, -H, 0, H);
    doc.addContent('/GlossMask Do');
    doc.restore();
    doc.end();
  });
}

/**
 * A PDF of what the customer designed, to show or send them: one A4 page per
 * picture, with the order details at the top. `pages` = [{ img, label }].
 */
function previewPdf(pages, { title = '', lines = [] } = {}) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 36, autoFirstPage: false, info: { Title: title, Creator: 'ebda3' } });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    pages.forEach((pg, i) => {
      doc.addPage();
      const W = doc.page.width - 72;
      doc.fillColor('#111111').font('Helvetica-Bold').fontSize(15).text(title, 36, 36, { width: W });
      doc.font('Helvetica').fontSize(9.5).fillColor('#555555');
      for (const l of lines) doc.text(l, { width: W });
      doc.moveDown(0.4).font('Helvetica-Bold').fontSize(11).fillColor('#111111').text(`${pg.label}${pages.length > 1 ? `   (${i + 1}/${pages.length})` : ''}`, { width: W });
      const top = doc.y + 10;
      const H = doc.page.height - 36 - top - 14;
      doc.image(pg.img, 36, top, { fit: [W, H], align: 'center', valign: 'center' });
      doc.font('Helvetica').fontSize(7.5).fillColor('#999999').text('Preview only: colours on screen and paper may differ slightly from the printed product.', 36, doc.page.height - 36 - 9, { width: W, align: 'center', lineBreak: false });
    });
    doc.end();
  });
}

/**
 * Fabric: the whole piece (fabricCm) covered with the tile repeated the way the
 * customer chose, at up to 20 px per cm (6000 px on the long side), as a JPEG
 * on white, for the print house to check the repeat before printing.
 */
async function repeatPreview(tilePng, { repeat, tileCm, fabricCm }) {
  const [wCm, hCm] = fabricCm;
  const k = Math.min(20, 6000 / Math.max(wCm, hCm));
  const W = Math.max(1, Math.round(wCm * k));
  const H = Math.max(1, Math.round(hCm * k));
  const t = Math.max(2, Math.round(tileCm * k));
  const tile = await sharp(tilePng).resize(t, t, { fit: 'fill' }).png().toBuffer();
  const variants = { n: tile };
  if (repeat === 'mirror') {
    variants.x = await sharp(tile).flop().png().toBuffer();
    variants.y = await sharp(tile).flip().png().toBuffer();
    variants.xy = await sharp(tile).flip().flop().png().toBuffer();
  }
  // Placed on a bigger sheet (one tile of margin on every side), then cut out.
  const cols = Math.ceil(W / t) + 2;
  const rows = Math.ceil(H / t) + 2;
  const SW = (cols + 2) * t;
  const SH = (rows + 2) * t;
  const parts = [];
  for (let c = -1; c <= cols; c++) {
    for (let r = -1; r <= rows; r++) {
      let x = c * t;
      let y = r * t;
      if (repeat === 'halfdrop' && c & 1) y += Math.round(t / 2);
      if (repeat === 'halfbrick' && r & 1) x += Math.round(t / 2);
      const left = x + t;
      const top = y + t;
      if (left < 0 || top < 0 || left + t > SW || top + t > SH) continue;
      const v = repeat === 'mirror' ? (c & 1 ? (r & 1 ? 'xy' : 'x') : r & 1 ? 'y' : 'n') : 'n';
      parts.push({ input: variants[v], left, top });
    }
  }
  const sheet = await sharp({ create: { width: SW, height: SH, channels: 3, background: '#ffffff' } }).composite(parts).png().toBuffer();
  return sharp(sheet).extract({ left: t, top: t, width: W, height: H }).jpeg({ quality: 85 }).toBuffer();
}

/**
 * A booklet as print PDFs. `pages` are the print PNGs (trim + bleed) in reading order,
 * front cover first, back cover last; null is a blank page.
 *  - reading order: one PDF page per booklet page, at its size with bleed (TrimBox set);
 *  - imposed (saddle stitch): the pages paired on sheets the size of two pages, so the
 *    printed stack folds into the booklet. Right-bound booklets (Arabic) turn the other way.
 * The page count is made a multiple of 4 with blank pages before the back cover.
 */
function bookletPdf(pages, spec, { imposed = false, rtl = false, title = '' } = {}) {
  const pt = 72;
  const trimW = spec.widthIn * pt;
  const trimH = spec.heightIn * pt;
  const b = (spec.bleedIn || 0) * pt;
  const list = pages.slice();
  while (list.length % 4) list.splice(list.length - 1, 0, null);
  const N = list.length;
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ autoFirstPage: false, margin: 0, info: { Title: title, Creator: 'ebda3' } });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    const boxes = (W, H, trim) => {
      doc.page.dictionary.data.BleedBox = [0, 0, W, H];
      doc.page.dictionary.data.TrimBox = trim;
      doc.page.dictionary.data.ArtBox = trim;
    };
    if (!imposed) {
      const W = trimW + 2 * b;
      const H = trimH + 2 * b;
      for (const png of list) {
        doc.addPage({ size: [W, H], margin: 0 });
        boxes(W, H, [b, b, W - b, H - b]);
        if (png) doc.image(png, 0, 0, { width: W, height: H });
      }
    } else {
      // Sheet s (outside, inside): which pages sit left and right (1-based), for a left-bound booklet.
      const W = 2 * trimW + 2 * b;
      const H = trimH + 2 * b;
      const sides = [];
      for (let k = 0; k < N / 4; k++) {
        sides.push([N - 2 * k, 1 + 2 * k]); // outside of sheet k
        sides.push([2 + 2 * k, N - 1 - 2 * k]); // inside
      }
      const place = (png, left) => {
        if (!png) return;
        // Each page keeps its bleed on the three outer edges; the fold edge is cut at the trim.
        const x = left ? 0 : trimW;
        const clipX = left ? 0 : b + trimW;
        doc.save();
        doc.rect(clipX, 0, b + trimW, H).clip();
        doc.image(png, x, 0, { width: trimW + 2 * b, height: H });
        doc.restore();
      };
      for (const [l, r] of sides) {
        const [left, right] = rtl ? [r, l] : [l, r];
        doc.addPage({ size: [W, H], margin: 0 });
        boxes(W, H, [b, b, W - b, H - b]);
        place(list[left - 1], true);
        place(list[right - 1], false);
        // The fold: a short mark top and bottom, in the bleed.
        if (b > 2) doc.lineWidth(0.25).strokeColor(K100).moveTo(b + trimW, 0).lineTo(b + trimW, b * 0.7).stroke().moveTo(b + trimW, H).lineTo(b + trimW, H - b * 0.7).stroke();
      }
    }
    doc.end();
  });
}

/** Pictures as pages of a PDF, each filling a W x H point page (pages added on top of a customer's PDF pages). */
function imagesPdf(pngs, W, H) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ autoFirstPage: false, margin: 0 });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    for (const png of pngs) {
      doc.addPage({ size: [W, H], margin: 0 });
      doc.image(png, 0, 0, { width: W, height: H });
    }
    doc.end();
  });
}

module.exports = { imagesPdf, bookletPdf, previewPdf, repeatPreview, enhancePhoto, finalizePrintPng, pngInfo, mirroredPng, cmykTiff, cmykProof, printPdf, printPdfMirrored, uvWhite, hardAlpha, glossMaskPdf, glossCoverage, dtfFilmPng, dtgUnderbase, filmPdf, _printPdfHere: printPdfHere, _filmDoc: filmDoc };
