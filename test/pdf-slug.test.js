'use strict';

// The job label ("slug") of a print PDF with crop marks fits small pieces: it stays between the bottom crop marks,
// inside the page, and the whole label is kept (wrapped / smaller), not cut at the page edge (issue #10).
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const PDFDocument = require('pdfkit');
const printfiles = require('../src/printfiles');

const PT = 72;
const art = () => sharp({ create: { width: 60, height: 80, channels: 3, background: { r: 240, g: 200, b: 40 } } }).png().toBuffer();

// Every text drawn while the PDF is made: [text, x, y, options, font size].
async function slugCalls(make) {
  const calls = [];
  const orig = PDFDocument.prototype.text;
  PDFDocument.prototype.text = function (t, x, y, opts) {
    calls.push({ text: t, x, y, opts: opts || {}, size: this._fontSize, doc: this });
    return orig.apply(this, arguments);
  };
  try {
    await make();
  } finally {
    PDFDocument.prototype.text = orig;
  }
  return calls;
}

const PIECES = [
  // [name, trim width in, trim height in, bleed in, slug] — the pieces from the issue.
  ['keychain', 1.4, 1.88, 0, 'POD-1006 · Acrylic Keychain · 1 keychain · White · Front · trim 1.4 x 1.88 in · 300 DPI · UV'],
  ['labels', 1.969, 1.181, 0.04, 'POD-1009 · Product Labels · 100 labels, 5 × 3 cm · On a roll · White gloss · Front · trim 1.969 x 1.181 in + 0.04 in bleed · 300 DPI · PAPER'],
  ['magnets', 2.362, 3.543, 0.08, 'POD-1009 · Fridge Magnets · 6 × 9 cm · Acrylic-faced · Glossy · Front · trim 2.362 x 3.543 in + 0.08 in bleed · 300 DPI · UV'],
  ['business cards', 3.54, 2.16, 0.08, 'POD-1010 · Business Cards · 100 cards · Matt white · Front · trim 3.54 x 2.16 in + 0.08 in bleed · 300 DPI · PAPER'],
  ['phone case', 2.95, 7.05, 0.08, 'POD-1011 · Phone Case · iPhone 16 · Clear · Back · trim 2.95 x 7.05 in + 0.08 in bleed · 300 DPI · UV'],
];

for (const [name, w, h, bleed, slug] of PIECES) {
  test(`crop-marks PDF, ${name}: the whole job label fits between the bottom crop marks`, async () => {
    const spec = { widthIn: w, heightIn: h, bleedIn: bleed };
    const png = await art();
    for (const make of [printfiles.printPdf, printfiles.printPdfMirrored]) {
      const calls = await slugCalls(() => make(png, spec, { marks: true, slug }));
      assert.strictEqual(calls.length, 1, 'one slug');
      const c = calls[0];
      assert.ok(c.text.startsWith(slug), 'the whole label is drawn');
      const m = 0.4 * PT;
      const b = bleed * PT;
      const W = w * PT + 2 * b + 2 * m;
      const H = h * PT + 2 * b + 2 * m;
      const x0 = m + b;
      const x1 = W - m - b;
      // Clear of the crop marks (the lines at the trim edges) and inside the page.
      assert.ok(c.x >= x0 + 2, `starts right of the left crop mark (${c.x} vs ${x0})`);
      assert.ok(typeof c.opts.width === 'number' && c.x + c.opts.width <= x1 - 2, 'ends before the right crop mark');
      assert.notStrictEqual(c.opts.lineBreak, false, 'wraps on a narrow page');
      assert.ok(c.y >= H - m, 'under the artwork and its bleed');
      // Every line of it fits in the margin at the size it is drawn (nothing cut off at the page edge).
      c.doc.font(require('../src/pdf-slug').MARK_FONT).fontSize(c.size); // (the slug's own font: Code check #210)
      const textH = c.doc.heightOfString(c.text, { width: c.opts.width, lineGap: 0 });
      assert.ok(c.y + textH <= H - 1, `fits above the page edge (${(c.y + textH).toFixed(1)} of ${H.toFixed(1)})`);
      assert.ok(c.size >= 3.5, 'still readable');
    }
  });
}

test('crop-marks PDF on a big sheet: the label stays one line at 6 pt; no marks, no label', async () => {
  const spec = { widthIn: 5.829, heightIn: 8.23, bleedIn: 0.08 };
  const slug = 'POD-1011 · Flyers · A5 × 100 · Satin white · Front · trim 5.829 x 8.23 in + 0.08 in bleed · 300 DPI · PAPER';
  const calls = await slugCalls(async () => printfiles.printPdf(await art(), spec, { marks: true, slug }));
  assert.strictEqual(calls[0].size, 6);
  calls[0].doc.font('Helvetica').fontSize(6);
  assert.ok(calls[0].doc.widthOfString(slug) <= calls[0].opts.width, 'one line');
  assert.strictEqual((await slugCalls(async () => printfiles.printPdf(await art(), spec, { slug }))).length, 0);
});

test('name-list PDF with crop marks: each copy\'s label fits a small place card too', async () => {
  const merge = require('../src/merge');
  const side = { id: 'front', name: { en: 'Front' }, widthIn: 1.97, heightIn: 1.18, bleedIn: 0.04 };
  const lays = [{ side, base: await art(), box: null, overlays: null }];
  const calls = await slugCalls(() => merge.pdf(lays, [0, 1], { marks: true, title: 'POD-1027 · Place cards · 5 × 3 cm · White', label: (r) => `Name ${r + 1}` }));
  assert.strictEqual(calls.length, 2);
  const m = 0.4 * PT;
  const b = side.bleedIn * PT;
  const W = side.widthIn * PT + 2 * b + 2 * m;
  const H = side.heightIn * PT + 2 * b + 2 * m;
  for (const c of calls) {
    assert.match(c.text, /^POD-1027 · Place cards · 5 × 3 cm · White · copy \d · Name \d · Front$/);
    assert.ok(c.x >= m + b + 2 && c.x + c.opts.width <= W - m - b - 2, 'between the crop marks');
    c.doc.font('Helvetica').fontSize(c.size);
    assert.ok(c.y >= H - m && c.y + c.doc.heightOfString(c.text, { width: c.opts.width, lineGap: 0 }) <= H - 1, 'inside the page');
  }
});
