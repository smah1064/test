'use strict';

/**
 * The job label ("slug") under the artwork of a print PDF with crop marks: order, product, size, side, trim size,
 * DPI, method. It sits in the bottom margin between the two bottom crop marks, starting clear of them. On a wide
 * page it is one line at 6 pt, as before; on a small piece (a keychain, a 5 × 3 cm label, a business card) it
 * wraps onto more lines and the type gets smaller until the whole label fits the margin, instead of running past
 * the page edge and over the marks (QA 28 Nov, issue #10).
 *
 * Geometry in points: W × H page, m = crop-mark margin, b = bleed. The crop marks are drawn at the trim corners
 * (x = m + b and W − m − b), so the label keeps `pad` away from those lines.
 */
const path = require('path');

const SIZES = [6, 5.5, 5, 4.5, 4, 3.5, 3];
// Text and marks in print PDFs (Code check #210, pdfkit 0.21 docs): the 14 built-in fonts can't be embedded, and a print
// shop's preflight wants every font in the file, so labels use the bundled Cairo (Latin); marks and black text are
// black ink only (CMYK K100), not RGB black, which a printer turns into a four-colour mix.
const MARK_FONT = path.join(__dirname, 'book-fonts', 'cairo-latin-400-normal.ttf');
const MARK_FONT_BOLD = path.join(__dirname, 'book-fonts', 'cairo-latin-700-normal.ttf');
const K100 = [0, 0, 0, 100];

function slugLayout(doc, slug, { W, H, m, b }, { pad = 3 } = {}) {
  const x = m + b + pad;
  const width = Math.max(1, W - 2 * (m + b + pad));
  const top = H - m + 1.5; // just under the bleed edge
  const height = Math.max(1, m - 4); // and 2.5 pt above the page edge
  let size = SIZES[SIZES.length - 1];
  let textH = 0;
  doc.font(MARK_FONT);
  for (const s of SIZES) {
    doc.fontSize(s);
    const oneLine = doc.widthOfString(slug) <= width;
    const h = oneLine ? doc.currentLineHeight() : doc.heightOfString(slug, { width, lineGap: 0 });
    size = s;
    textH = h;
    if (h <= height) break;
  }
  // Centred in the margin band (a single 6 pt line lands where the old one did).
  const y = top + Math.max(0, (height - textH) / 2);
  return { x, y, width, height: Math.min(height, H - y - 0.5), size, textH, top, bottom: top + height };
}

/** Draws the slug (see slugLayout). `color` is what the page uses for its marks (black, or a CMYK K100). */
function drawSlug(doc, slug, geom, color = K100) {
  if (!slug || !geom.m) return null;
  const at = slugLayout(doc, String(slug), geom);
  doc.font(MARK_FONT).fontSize(at.size).fillColor(color)
    .text(String(slug), at.x, at.y, { width: at.width, height: at.height, lineGap: 0, ellipsis: true });
  return at;
}

module.exports = { slugLayout, drawSlug, MARK_FONT, MARK_FONT_BOLD, K100 };
