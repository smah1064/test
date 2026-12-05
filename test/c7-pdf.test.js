'use strict';

// Code check (#210), batch 4a: pdfkit, Ghostscript and ONNX Runtime used as their documentation says.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');

/** How many pictures a PDF holds (each Image XObject; a picture with transparency also has its mask). */
const images = (pdf) => (pdf.toString('latin1').match(/\/Subtype \/Image/g) || []).length;
const cmIn = (cm) => cm / 2.54;

test('desk calendar: one design used on all 13 pages is stored in the PDF once (pdfkit caches only what openImage opened)', async () => {
  const cal = require('../src/calendar-grid');
  const DESK = { widthIn: cmIn(10.5), heightIn: cmIn(14.8), bleedIn: 0.08 };
  const png = await sharp({ create: { width: 140, height: 190, channels: 3, background: '#9fd3f4' } }).png().toBuffer();
  const pdf = await cal.calendarPdf('deskcalendar', png, DESK, { lang: 'ar', year: 2027 });
  assert.strictEqual(images(pdf), 1, 'one picture, drawn on every page');
});

test('DTF film longer than one PDF page: a piece across two pages is stored once', async () => {
  const printfiles = require('../src/printfiles');
  const png = await sharp({ create: { width: 40, height: 400, channels: 4, background: { r: 200, g: 30, b: 30, alpha: 1 } } }).png().toBuffer();
  const film = await printfiles.filmPdf([{ png, widthIn: 2, heightIn: 250, label: 'A-1' }], { labels: false });
  const text = film.pdf.toString('latin1');
  assert.strictEqual((text.match(/\/Type \/Page\b/g) || []).length, 2, 'two pages');
  assert.strictEqual(images(film.pdf), 2, 'the picture and its transparency mask, once');
});

test('spec sheet: a product with only an Arabic name gets its name in a font that has Arabic (Helvetica drew nothing)', async () => {
  const files = require('../src/fan-files');
  const drinkware = require('../src/drinkware');
  const spec = drinkware.buildSpec({ kind: 'mug', handle: { widthMm: 15, y0Mm: 20, y1Mm: 90 }, material: 'gloss', typed: { heightMm: 110, topDiaMm: 85, bottomDiaMm: 75, printTopMm: 8, printHeightMm: 90 } });
  const pdf = await files.specSheetPdf({ id: 'cup-ar', name: { ar: 'مج حراري' } }, spec);
  assert.match(pdf.toString('latin1'), /\/BaseFont \/[A-Z]{6}\+Cairo/, 'Cairo embedded for the title');
  // An English name is as before.
  const en = await files.specSheetPdf({ id: 'cup-en', name: { en: 'Measured mug', ar: 'مج' } }, spec);
  assert.doesNotMatch(en.toString('latin1'), /\+Cairo/);
});

test('Ghostscript: the current option for no interpolation, not the deprecated -dNOINTERPOLATE', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'artwork-worker.mjs'), 'utf8');
  assert.doesNotMatch(src, /-dNOINTERPOLATE/);
  assert.match(src, /-dInterpolateControl=0/);
});

test('background removal: a worker that uses too much memory is stopped, as the Ghostscript one is', { timeout: 30e3 }, async (t) => {
  if (process.platform !== 'linux') return t.skip('reads /proc');
  const fs = require('fs');
  const os = require('os');
  const path = require('path');
  const bg = require('../src/bgremove');
  assert.strictEqual(typeof bg._runWorker, 'function', 'the worker runner can be given a limit');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'c7-bg-'));
  const greedy = path.join(dir, 'greedy-worker.js');
  // Takes 400 MB and never answers (the real worker on a huge photo, for the test).
  fs.writeFileSync(greedy, "process.on('message', () => { const b = Buffer.alloc(400 * 1024 * 1024, 1); globalThis.keep = b; setInterval(() => {}, 1000); });");
  try {
    const started = Date.now();
    await assert.rejects(bg._runWorker('model.onnx', Buffer.alloc(10), { worker: greedy, maxMb: 200 }), (e) => e instanceof bg.BgError && e.reason === 'failed' && /MB/.test(e.detail || e.message));
    assert.ok(Date.now() - started < 20e3, 'stopped well before the 90 s time limit');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
