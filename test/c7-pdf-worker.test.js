'use strict';

// Code check (#210), batch 4c: pdfkit 0.21 embeds a transparent PNG by decoding it and splitting off the alpha
// synchronously (PNGImage.splitAlphaChannel). Print files with transparency (DTF film, gang sheets, print-and-cut)
// are built on a worker thread, so the web process keeps answering visitors meanwhile.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { pngHasAlpha } = require('../src/pdf-worker');

/** A big transparent print PNG with real detail (noise deflates badly, as photos do). */
async function bigAlphaPng(w, h) {
  const px = Buffer.alloc(w * h * 4);
  for (let i = 0; i < px.length; i++) px[i] = (i * 2654435761) >>> 24;
  return sharp(px, { raw: { width: w, height: h, channels: 4 } }).png({ compressionLevel: 1 }).toBuffer();
}

/** Runs `work` and returns the longest time (ms) the event loop was held up while it ran. */
async function longestStall(work) {
  let last = Date.now();
  let worst = 0;
  const tick = setInterval(() => { const now = Date.now(); worst = Math.max(worst, now - last); last = now; }, 5);
  try {
    const out = await work();
    // (Built in one go, the timer never even fires: the time since its last tick counts too.)
    return { out, worst: Math.max(worst, Date.now() - last) };
  } finally {
    clearInterval(tick);
  }
}

test('pngHasAlpha: tells transparent PNGs (which pdfkit decodes) from opaque ones (passed through)', async () => {
  const rgba = await sharp({ create: { width: 4, height: 4, channels: 4, background: { r: 1, g: 2, b: 3, alpha: 0.5 } } }).png().toBuffer();
  const rgb = await sharp({ create: { width: 4, height: 4, channels: 3, background: '#123456' } }).png().toBuffer();
  const pal = await sharp({ create: { width: 4, height: 4, channels: 4, background: { r: 1, g: 2, b: 3, alpha: 0 } } }).png({ palette: true }).toBuffer();
  assert.strictEqual(pngHasAlpha(rgba), true);
  assert.strictEqual(pngHasAlpha(rgb), false);
  assert.strictEqual(pngHasAlpha(pal), true, 'a palette PNG with a tRNS chunk');
  assert.strictEqual(pngHasAlpha(Buffer.from('not a png')), false);
  assert.strictEqual(pngHasAlpha(null), false);
});

test('a big transparent print PDF is built without holding up the web process', { timeout: 120e3 }, async () => {
  const printfiles = require('../src/printfiles');
  const png = await bigAlphaPng(4000, 4000);
  const spec = { widthIn: 13.33, heightIn: 13.33, bleedIn: 0 };
  const { out: pdf, worst } = await longestStall(() => printfiles.printPdf(png, spec, { title: 'DTF film' }));
  assert.ok(Buffer.isBuffer(pdf), 'a Buffer, as before');
  assert.strictEqual(pdf.subarray(0, 5).toString(), '%PDF-');
  assert.match(pdf.toString('latin1'), /\/SMask \d+ 0 R/, 'the transparency is kept (soft mask)');
  assert.ok(worst < 400, `the event loop was held up for ${worst} ms`);
});

test('DTF film sheet: built off the web process too, same answer shape', { timeout: 120e3 }, async () => {
  const printfiles = require('../src/printfiles');
  const png = await bigAlphaPng(2400, 2400);
  const { out, worst } = await longestStall(() => printfiles.filmPdf([{ png, widthIn: 8, heightIn: 8, label: 'A-1001' }, { png, widthIn: 8, heightIn: 8, label: 'A-1002' }], { title: 'DTF film' }));
  assert.ok(Buffer.isBuffer(out.pdf));
  assert.strictEqual(out.pieces, 2);
  assert.ok(out.lengthIn > 8, 'the two pieces side by side on the 22 in roll');
  assert.ok(worst < 400, `the event loop was held up for ${worst} ms`);
});

test('print-and-cut PDF with transparent artwork: built off the web process, cut line kept', { timeout: 120e3 }, async () => {
  const cutLines = require('../src/cut-lines');
  const png = await bigAlphaPng(3000, 3000);
  const cut = { widthMm: 254, heightMm: 254, trim: { x: 0, y: 0, w: 254, h: 254 }, bleedMm: 0, paths: [{ d: 'M 10 10 L 244 10 L 244 244 L 10 244 Z' }], marks: [] };
  const { out: pdf, worst } = await longestStall(() => cutLines.cutPdf(cut, { artwork: png }));
  assert.ok(Buffer.isBuffer(pdf));
  assert.match(pdf.toString('latin1'), /CutContour/);
  assert.ok(worst < 400, `the event loop was held up for ${worst} ms`);
});

test('an opaque print PNG is still built right here (pdfkit passes it through without decoding)', async () => {
  const printfiles = require('../src/printfiles');
  const png = await sharp({ create: { width: 300, height: 300, channels: 3, background: '#88aacc' } }).png().toBuffer();
  const pdf = await printfiles.printPdf(png, { widthIn: 1, heightIn: 1, bleedIn: 0 }, {});
  assert.ok(Buffer.isBuffer(pdf));
  assert.doesNotMatch(pdf.toString('latin1'), /\/SMask/);
});
