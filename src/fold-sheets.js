'use strict';

/**
 * Folded paper products as the printer needs them: ONE flat sheet per item, laid out as it is printed
 * (outside and inside), with crop marks at the flat trim and small fold marks outside the trim
 * (owner, 28 Nov 2026). The editor's "sides" are the panels the customer designs; this module puts
 * them where they belong on the flat sheet.
 *
 * Self-contained: nothing here reads the store or the product list. The caller passes the panels'
 * print PNGs (trim + bleed, as `<side>-print.png`) and the stored side's size.
 */
const PDFDocument = require('pdfkit');
const { MARK_FONT, K100 } = require('./pdf-slug');

const PT = 72;
const MARGIN_IN = 0.4; // as printfiles.printPdf: the margin that carries the marks
const CROP_LEN = 0.25 * PT;
const FOLD_LEN = 12; // shorter than a crop mark, and dashed, so the two are never confused
const FOLD_DASH = [2.5, 1.5];

/**
 * The flat sheet of every folding product.
 *
 *   cols × rows   the sheet in panels: sheet trim = cols × panel width by rows × panel height, where the
 *                 panel is the stored side (its widthIn × heightIn for the chosen size).
 *   faces         the printed faces of the sheet, each as seen looking at that face. A panel is
 *                 { side, col, row, rotate, label }: `side` is the editor side id printed there (null =
 *                 always blank), `rotate` 180 = printed upside down on the flat sheet.
 *   folds         { axis: 'v' | 'h', at }: a fold line across the whole sheet, `at` = its place as a
 *                 fraction of the sheet's trim width ('v', from the left of the OUTSIDE face) or height
 *                 ('h', from the top). The inside face is the sheet turned over left to right, so its
 *                 vertical folds are mirrored (1 − at).
 *   rtl           true: an Arabic copy opens the other way, so with opts.rtl the columns are mirrored.
 *   basis         'data' = the product's own data says so; 'mockup' = read from the drawing / 3D model.
 */
const FOLD_SHEETS = {
  // A5 folded to A6, fold on the cover's left edge (FOLDED_COVER: "the fold is the cover's left edge").
  // Sides: front = cover, back = the inside right-hand page (the inside of the back cover).
  foldedcards: {
    fold: 'side',
    basis: 'data',
    cols: 2,
    rows: 1,
    rtl: true,
    faces: [
      { id: 'outside', panels: [{ side: null, col: 0, row: 0, rotate: 0, label: 'back cover (blank)' }, { side: 'front', col: 1, row: 0, rotate: 0, label: 'front cover' }] },
      { id: 'inside', panels: [{ side: null, col: 0, row: 0, rotate: 0, label: 'inside left (blank)' }, { side: 'back', col: 1, row: 0, rotate: 0, label: 'inside right page' }] },
    ],
    folds: [{ axis: 'v', at: 1 / 2 }],
  },
  // "Folded card ... blank inside": one side (the cover). A6 or A5 when folded (the size's printScale).
  // Which edge folds is not in the product's data: the 3D model (buildFoldCard) hinges the cover on its left edge.
  greetingcard: {
    fold: 'side',
    basis: 'mockup',
    cols: 2,
    rows: 1,
    rtl: true,
    faces: [
      { id: 'outside', panels: [{ side: null, col: 0, row: 0, rotate: 0, label: 'back cover (blank)' }, { side: 'front', col: 1, row: 0, rotate: 0, label: 'front cover' }] },
      { id: 'inside', panels: [{ side: null, col: 0, row: 0, rotate: 0, label: 'inside left (blank)' }, { side: null, col: 1, row: 0, rotate: 0, label: 'inside right (blank)' }] },
    ],
    folds: [{ axis: 'v', at: 1 / 2 }],
  },
  // Tent cards: fold along the top (tentSvg draws the ridge on the top edge; buildTent hangs both faces from it).
  // Flat: the front the right way up below the fold, the back upside down above it. Nothing printed inside.
  tablenumbers: {
    fold: 'top',
    basis: 'mockup',
    cols: 1,
    rows: 2,
    rtl: false,
    faces: [
      { id: 'outside', panels: [{ side: 'back', col: 0, row: 0, rotate: 180, label: 'back face (upside down)' }, { side: 'front', col: 0, row: 1, rotate: 0, label: 'front face' }] },
    ],
    folds: [{ axis: 'h', at: 1 / 2 }],
  },
  placecards: {
    fold: 'top',
    basis: 'mockup',
    cols: 1,
    rows: 2,
    rtl: false,
    faces: [
      { id: 'outside', panels: [{ side: 'back', col: 0, row: 0, rotate: 180, label: 'back face (upside down)' }, { side: 'front', col: 0, row: 1, rotate: 0, label: 'front face' }] },
    ],
    folds: [{ axis: 'h', at: 1 / 2 }],
  },
  // Tri-fold: the two sides ARE the flat A4 sheet already (front = outside, back = inside). Only the fold
  // marks are added, where the product's guides are (TRIFOLD_FOLDS: x = 180 and 320 of 40..460 = equal thirds).
  // NOTE: a real letter-fold needs the panel that tucks inside about 2 mm narrower; the product does not
  // say that, so the marks stay at the thirds the customer designed to. See the report before changing.
  brochures: {
    fold: 'tri',
    basis: 'data',
    cols: 1,
    rows: 1,
    rtl: false, // the Arabic cover is the left third, but the sheet itself is not mirrored; only the narrow panel changes side
    faces: [
      { id: 'outside', panels: [{ side: 'front', col: 0, row: 0, rotate: 0, label: 'outside (flat)' }] },
      { id: 'inside', panels: [{ side: 'back', col: 0, row: 0, rotate: 0, label: 'inside (flat)' }] },
    ],
    // Equal thirds for designs saved before the customer chose which way it opens. With the choice, the panel
    // that tucks inside is 2 mm narrower (owner, 28 Nov 2026; a letter fold does not close flat otherwise):
    // English (cover = right third of the outside): outside 97 | 100 | 100 mm; Arabic (cover = left third):
    // outside 100 | 100 | 97 mm. The inside face is the mirror of these (done for every vertical fold).
    folds: [{ axis: 'v', at: 1 / 3 }, { axis: 'v', at: 2 / 3 }],
    foldsBy: {
      left: [{ axis: 'v', at: 97 / 297 }, { axis: 'v', at: 197 / 297 }],
      right: [{ axis: 'v', at: 100 / 297 }, { axis: 'v', at: 200 / 297 }],
    },
  },
  // Presentation folders: the flat OUTSIDE only (44 × 31 cm), with the two spine creases the product draws
  // (FOLDER_SPINE: x = 246 and 254 of 30..470, i.e. 4 mm each side of the middle). The pocket and its die
  // line are not in the product, so this is not a complete flat sheet: `partial` says so on the slug.
  folders: {
    fold: 'spine',
    basis: 'data',
    partial: 'OUTSIDE ONLY: pocket, glue flap and die line are not in this file',
    cols: 1,
    rows: 1,
    rtl: false,
    faces: [{ id: 'outside', panels: [{ side: 'front', col: 0, row: 0, rotate: 0, label: 'outside (flat)' }] }],
    folds: [{ axis: 'v', at: 216 / 440 }, { axis: 'v', at: 224 / 440 }],
  },
};

/** The layout of a folding product (null for a product that does not fold). */
function foldSheetFor(productId) {
  return Object.hasOwn(FOLD_SHEETS, productId) ? FOLD_SHEETS[productId] : null;
}

function layoutOf(spec) {
  const layout = spec && (spec.layout || foldSheetFor(spec.productId));
  if (!layout) throw new Error(`fold-sheets: no flat sheet for "${spec && spec.productId}"`);
  if (!(spec.widthIn > 0) || !(spec.heightIn > 0)) throw new Error('fold-sheets: the panel size (widthIn, heightIn) is missing');
  return layout;
}

/**
 * Where everything sits, in PDF points with the origin at the page's TOP-left (as pdfkit draws).
 * spec: { productId (or layout), widthIn, heightIn, bleedIn } = one panel (the stored side).
 * opts: { marks = true, rtl = false }.
 * Returns { pageW, pageH, margin, bleed, trim, bleedRect, trimBox, bleedBox, cropMarks, faces } where
 * trimBox / bleedBox are PDF boxes (origin bottom-left) and each face is
 * { id, panels: [{ side, label, rotate, cell, image, clip }], folds: [{ axis, pos, marks: [[x0, y0, x1, y1], ...] }] }:
 *   cell  = the panel's trim rectangle;
 *   image = where its print PNG (trim + bleed) is drawn before clipping;
 *   clip  = what is kept of it: the trim, plus the bleed on the sheet's outer edges only, so two panels
 *           meet exactly on the fold.
 */
function foldSheetGeometry(spec, { marks = true, rtl = false, fold = null } = {}) {
  const layout = layoutOf(spec);
  const pw = spec.widthIn * PT;
  const ph = spec.heightIn * PT;
  const b = (spec.bleedIn || 0) * PT;
  const m = marks ? MARGIN_IN * PT : 0;
  const trimW = layout.cols * pw;
  const trimH = layout.rows * ph;
  const pageW = trimW + 2 * b + 2 * m;
  const pageH = trimH + 2 * b + 2 * m;
  const trim = { x: m + b, y: m + b, w: trimW, h: trimH };
  // `fold` is the customer's choice (products.js FOLD_OPTION): 'right' = opens from the right (Arabic), 'left' =
  // from the left (English); a design saved before the choice existed has none.
  const mirror = Boolean((rtl || fold === 'right') && layout.rtl);
  const foldLines = (layout.foldsBy && layout.foldsBy[fold]) || layout.folds;
  // Marks start just outside the bleed (so they are never trimmed into the sheet) and end inside the margin.
  const gap = Math.max(b, 0.0625 * PT) + 2;
  const room = m + b - gap - 1; // from the start of a mark to the page edge
  const cropLen = Math.max(0, Math.min(CROP_LEN, room));
  const foldLen = Math.max(0, Math.min(FOLD_LEN, room));
  // Without a margin the fold marks go in the bleed (as bookletPdf does), if there is one.
  const inBleed = !marks && b > 2;

  const cropMarks = [];
  if (marks) {
    for (const [x, sx] of [[trim.x, -1], [trim.x + trimW, 1]]) {
      for (const [y, sy] of [[trim.y, -1], [trim.y + trimH, 1]]) {
        cropMarks.push([x + sx * gap, y, x + sx * (gap + cropLen), y]);
        cropMarks.push([x, y + sy * gap, x, y + sy * (gap + cropLen)]);
      }
    }
  }

  const faces = layout.faces.map((face) => {
    const inside = face.id === 'inside';
    const panels = face.panels.map((p) => {
      const col = mirror ? layout.cols - 1 - p.col : p.col;
      const cell = { x: trim.x + col * pw, y: trim.y + p.row * ph, w: pw, h: ph };
      const left = col === 0 ? b : 0;
      const right = col === layout.cols - 1 ? b : 0;
      const top = p.row === 0 ? b : 0;
      const bottom = p.row === layout.rows - 1 ? b : 0;
      return {
        side: p.side,
        label: p.label,
        rotate: p.rotate || 0,
        col,
        row: p.row,
        cell,
        image: { x: cell.x - b, y: cell.y - b, w: pw + 2 * b, h: ph + 2 * b },
        clip: { x: cell.x - left, y: cell.y - top, w: pw + left + right, h: ph + top + bottom },
      };
    });
    const folds = foldLines.map((f) => {
      if (f.axis === 'v') {
        // The inside face is the sheet turned over left to right; an Arabic copy is mirrored as well.
        const at = inside !== mirror ? 1 - f.at : f.at;
        const x = trim.x + at * trimW;
        const lines = marks
          ? [[x, trim.y - gap - foldLen, x, trim.y - gap], [x, trim.y + trimH + gap, x, trim.y + trimH + gap + foldLen]]
          : inBleed ? [[x, 0, x, b * 0.7], [x, pageH - b * 0.7, x, pageH]] : [];
        return { axis: 'v', at, pos: x, marks: lines };
      }
      const y = trim.y + f.at * trimH;
      const lines = marks
        ? [[trim.x - gap - foldLen, y, trim.x - gap, y], [trim.x + trimW + gap, y, trim.x + trimW + gap + foldLen, y]]
        : inBleed ? [[0, y, b * 0.7, y], [pageW - b * 0.7, y, pageW, y]] : [];
      return { axis: 'h', at: f.at, pos: y, marks: lines };
    });
    return { id: face.id, panels, folds };
  });

  return {
    pageW,
    pageH,
    margin: m,
    bleed: b,
    trim,
    bleedRect: { x: m, y: m, w: trimW + 2 * b, h: trimH + 2 * b },
    trimBox: [m + b, m + b, pageW - m - b, pageH - m - b],
    bleedBox: [m, m, pageW - m, pageH - m],
    trimIn: { widthIn: layout.cols * spec.widthIn, heightIn: layout.rows * spec.heightIn },
    cropMarks,
    markGap: gap,
    foldLen,
    faces,
    mirrored: mirror,
    partial: layout.partial || null,
  };
}

const round = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d;
const cm = (inches) => round(inches * 2.54, 1);

/** The words on the slug for one face: which face, what is where, where it folds. */
function faceSlug(geo, face, drawn) {
  const cols = Math.max(...face.panels.map((p) => p.col)) + 1;
  const rows = Math.max(...face.panels.map((p) => p.row)) + 1;
  const where = (p) => (cols > 1 ? (p.col === 0 ? 'left' : p.col === cols - 1 ? 'right' : 'middle') : rows > 1 ? (p.row === 0 ? 'top' : p.row === rows - 1 ? 'bottom' : 'middle') : '');
  const panels = face.panels
    .slice()
    .sort((a, b) => a.row - b.row || a.col - b.col)
    .map((p) => `${where(p) ? where(p) + ': ' : ''}${p.label || p.side || 'blank'}${p.side && !drawn.has(p) ? ' (not printed)' : ''}`)
    .join(' | ');
  const folds = face.folds
    .map((f) => (f.axis === 'v' ? `${cm((f.pos - geo.trim.x) / PT)} cm from left` : `${cm((f.pos - geo.trim.y) / PT)} cm from top`))
    .join(', ');
  return `${face.id.toUpperCase()} of flat sheet ${cm(geo.trimIn.widthIn)} x ${cm(geo.trimIn.heightIn)} cm · ${panels} · fold (dashed marks) ${folds}`;
}

/**
 * The flat-sheet print PDF of one folded item.
 *
 * panels  { <sideId>: PNG buffer }: each side's print file (trim + bleed all round, as `<side>-print.png`).
 *         A side that is missing or null prints nothing there (white paper). An ARRAY of such objects
 *         makes one PDF with every copy's faces in turn (a name list: one object per row).
 * spec    { productId, widthIn, heightIn, bleedIn }: the product and ONE panel's size, i.e. the stored
 *         side (design.sides[0]); `layout` instead of productId for a layout that is not in the table.
 * opts    { marks = true, rtl = false, title = '', slug = '', blankFaces = false }
 *         marks       the 0.4 in margin with crop marks, fold marks and the slug (false: page = trim + bleed,
 *                     fold marks in the bleed);
 *         rtl         an Arabic copy that opens the other way (side-fold cards only);
 *         blankFaces  also add the pages of faces with nothing printed on them (default: left out, and
 *                     the slug of the printed face says the other one is blank).
 * Returns a Promise of the PDF buffer: one page per printed face, outside first.
 */
function foldSheetPdf(panels, spec, { marks = true, rtl = false, fold = null, title = '', slug = '', blankFaces = false } = {}) {
  const geo = foldSheetGeometry(spec, { marks, rtl, fold });
  const copies = (Array.isArray(panels) ? panels : [panels]).map((c) => c || {});
  if (!copies.length) throw new Error('fold-sheets: nothing to print');
  const has = (copy, p) => Boolean(p.side && Buffer.isBuffer(copy[p.side]));
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ autoFirstPage: false, margin: 0, info: { Title: title, Creator: 'ebda3' } });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    let pages = 0;
    copies.forEach((copy, n) => {
      const printed = geo.faces.filter((face) => face.panels.some((p) => has(copy, p)));
      // (A copy with nothing at all still gets its outside page, so the page count follows the copies.)
      const faces = blankFaces ? geo.faces : printed.length ? printed : geo.faces.slice(0, 1);
      const skipped = geo.faces.filter((f) => !faces.includes(f)).map((f) => f.id);
      faces.forEach((face, k) => {
        doc.addPage({ size: [geo.pageW, geo.pageH], margin: 0 });
        pages += 1;
        doc.page.dictionary.data.BleedBox = geo.bleedBox;
        doc.page.dictionary.data.TrimBox = geo.trimBox;
        doc.page.dictionary.data.ArtBox = geo.trimBox;
        const drawn = new Set();
        for (const p of face.panels) {
          if (!has(copy, p)) continue;
          drawn.add(p);
          doc.save();
          doc.rect(p.clip.x, p.clip.y, p.clip.w, p.clip.h).clip();
          if (p.rotate) doc.rotate(p.rotate, { origin: [p.cell.x + p.cell.w / 2, p.cell.y + p.cell.h / 2] });
          doc.image(copy[p.side], p.image.x, p.image.y, { width: p.image.w, height: p.image.h });
          doc.restore();
        }
        doc.strokeColor(K100);
        if (geo.cropMarks.length) {
          doc.lineWidth(0.25).undash();
          for (const [x0, y0, x1, y1] of geo.cropMarks) doc.moveTo(x0, y0).lineTo(x1, y1).stroke();
        }
        doc.lineWidth(0.5).dash(FOLD_DASH[0], { space: FOLD_DASH[1] });
        for (const f of face.folds) for (const [x0, y0, x1, y1] of f.marks) doc.moveTo(x0, y0).lineTo(x1, y1).stroke();
        doc.undash();
        if (marks) {
          const text = [
            slug,
            copies.length > 1 ? `copy ${n + 1}/${copies.length}` : '',
            faceSlug(geo, face, drawn),
            faces.length > 1 ? `page ${k + 1}/${faces.length}${face.id === 'inside' ? ' · turn the sheet over left to right' : ''}` : '',
            skipped.length ? `${skipped.join(', ')} blank` : '',
            geo.mirrored ? 'ARABIC: opens the other way (mirrored layout)' : '',
            geo.partial || '',
          ].filter(Boolean).join(' · ');
          // Below the fold marks' far end and clear of the corner crop marks; shrunk to stay on one line.
          const width = geo.trim.w - 12;
          let size = 6;
          doc.font(MARK_FONT).fontSize(size);
          while (size > 3 && doc.widthOfString(text) > width) doc.fontSize((size -= 0.25));
          const y = Math.min(geo.pageH - size - 1, geo.trim.y + geo.trim.h + geo.markGap + geo.foldLen + 2.5);
          doc.fillColor(K100).text(text, geo.trim.x + 6, y, { lineBreak: false });
        }
      });
    });
    if (!pages) return reject(new Error('fold-sheets: nothing to print'));
    doc.end();
  });
}

module.exports = { FOLD_SHEETS, foldSheetFor, foldSheetGeometry, foldSheetPdf };
