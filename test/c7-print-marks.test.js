'use strict';

// Code check (#210), batch 4b: text and marks in print PDFs. pdfkit docs (0.21): the 14 standard fonts ship "as AFM
// metric files only. Because of this, these fonts cannot be embedded"; a print shop's preflight wants every font in the
// file. Marks and printed black text are pure black ink (CMYK K100), not RGB black, which prints as a four-colour mix.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');

const zlib = require('zlib');
/** The PDF as text, with its compressed page contents unpacked (pdfkit deflates them). */
const text = (pdf) => {
  const raw = pdf.toString('latin1');
  const parts = [raw];
  const re = /stream\r?\n/g;
  let m;
  while ((m = re.exec(raw))) {
    const from = m.index + m[0].length;
    const to = raw.indexOf('endstream', from);
    if (to < 0) break;
    try { parts.push(zlib.inflateSync(Buffer.from(raw.slice(from, to), 'latin1')).toString('latin1')); } catch (e) { /* not deflated */ }
    re.lastIndex = to + 9;
  }
  return parts.join('\n');
};
const pic = (w, h, c) => sharp({ create: { width: w, height: h, channels: 3, background: c } }).jpeg().toBuffer();

function assertPrintReady(pdf, what) {
  const t = text(pdf);
  assert.doesNotMatch(t, /\/BaseFont \/Helvetica/, `${what}: no font that can't be embedded`);
  assert.match(t, /\/BaseFont \/[A-Z]{6}\+Cairo/, `${what}: its text in an embedded font`);
  assert.match(t, /\/DeviceCMYK CS\s+0 0 0 1 SCN/, `${what}: marks in black ink only (K100)`);
  assert.doesNotMatch(t, /\/DeviceRGB CS\s+0 0 0 SCN/, `${what}: no RGB black marks`);
}

test('print PDF with crop marks and a slug: embedded font, K100 marks', async () => {
  const printfiles = require('../src/printfiles');
  const png = await sharp({ create: { width: 60, height: 80, channels: 3, background: '#f0c828' } }).png().toBuffer();
  const pdf = await printfiles.printPdf(png, { widthIn: 5.829, heightIn: 8.23, bleedIn: 0.08 }, { marks: true, slug: 'A-1001 · Notebook A5 · front · 300 dpi' });
  assertPrintReady(pdf, 'print PDF');
});

test('book cover: the spine title is printed in an embedded font, in black ink', async () => {
  const cover = require('../src/book-cover');
  const s = cover.coverSpec({ trimWmm: 200, trimHmm: 200, pages: 200, cover: 'hard' });
  const [front, back] = await Promise.all([pic(400, 400, '#88aacc'), pic(400, 400, '#ccaa88')]);
  const pdf = await cover.coverSpreadPdf({ front, back, spineColor: '#f4f1e8', title: 'Omar in Space', label: 'A-1001 cover' }, s);
  assertPrintReady(pdf, 'cover');
  assert.match(text(pdf), /\/DeviceCMYK cs\s+0 0 0 1 scn/, 'the spine title in black ink (fill K100) on a light spine');
});
