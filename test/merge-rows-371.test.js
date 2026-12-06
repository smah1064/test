'use strict';

// #371 (card R2 of #337): the names files can be cut to a list of ticked rows. Management decided on 5 Dec 2026
// («اعملها تاني») that making a names list again makes only the names the customer and Management tick.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const PDFDocument = require('pdfkit');
const merge = require('../src/merge');
const { readZip } = require('../src/merge-data');

const COUNT = 20;
const png = (c) => sharp({ create: { width: 30, height: 20, channels: 3, background: c } }).png().toBuffer();
const tmpFile = (n) => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'm371-')), n);
const rows = Array.from({ length: COUNT }, (_, i) => [`Name${i + 1}`, `City${i + 1}`]);
const side = { id: 'front', name: { en: 'Front' }, widthIn: 1.97, heightIn: 1.18, bleedIn: 0.04, dpi: 300 };

// Every text drawn while the PDF is made (the crop-mark labels), as in pdf-slug.test.js.
async function texts(make) {
  const out = [];
  const orig = PDFDocument.prototype.text;
  PDFDocument.prototype.text = function (t) { out.push(t); return orig.apply(this, arguments); };
  try { await make(); } finally { PDFDocument.prototype.text = orig; }
  return out;
}
const pageCount = (buf) => (buf.toString('latin1').match(/\/Type \/Page\b(?!s)/g) || []).length;
const lays = async () => [{ side, base: await png({ r: 240, g: 200, b: 40 }), box: null, overlays: null }];

test('rowsOf: none, range and list', () => {
  assert.deepStrictEqual(merge.rowsOf(null, 4), [0, 1, 2, 3]);
  assert.deepStrictEqual(merge.rowsOf(undefined, 3), [0, 1, 2]);
  assert.deepStrictEqual(merge.rowsOf({ from: 2, to: 5 }, 60), [2, 3, 4]);
  assert.deepStrictEqual(merge.rowsOf({ from: 5, to: 5 }, 60), []);
  assert.deepStrictEqual(merge.rowsOf({ from: -3, to: 99 }, 4), [0, 1, 2, 3]); // clamped as before
  assert.deepStrictEqual(merge.rowsOf({ from: 3, to: 1 }, 4), []);
  assert.deepStrictEqual(merge.rowsOf({ from: 70, to: 80 }, 60), []);
  // whole numbers only (a string '3' is not a row number: dropped), once each, ascending, inside 0..count-1
  assert.deepStrictEqual(merge.rowsOf([17, 2, 2, 60, -1, 1.5, '3'], 60), [2, 17]);
  assert.deepStrictEqual(merge.rowsOf([], 60), []);
  assert.deepStrictEqual(merge.rowsOf([99, -4, NaN, null], 60), []);
});

test('writePdf with a list of rows: those pages only, labelled with their real copy numbers', async () => {
  const file = tmpFile('a.pdf');
  const l = await lays();
  const t = await texts(() => merge.writePdf(l, COUNT, file, { marks: true, title: 'Job', rows: [17, 2, 2] }));
  assert.strictEqual(pageCount(fs.readFileSync(file)), 2);
  assert.strictEqual(t.length, 2);
  assert.match(t[0], /copy 3 · Front$/);
  assert.match(t[1], /copy 18 · Front$/);
  // a range and no rows give what they always did
  const all = tmpFile('b.pdf');
  await merge.writePdf(l, COUNT, all, {});
  assert.strictEqual(pageCount(fs.readFileSync(all)), COUNT);
  const rng = tmpFile('c.pdf');
  const t2 = await texts(() => merge.writePdf(l, COUNT, rng, { marks: true, rows: { from: 2, to: 5 } }));
  assert.strictEqual(pageCount(fs.readFileSync(rng)), 3);
  assert.match(t2[0], /copy 3 /);
  assert.match(t2[2], /copy 5 /);
});

test('writePdf with nothing to make: same as the empty range, a PDF with no pages', async () => {
  const l = await lays();
  const a = tmpFile('e1.pdf');
  const b = tmpFile('e2.pdf');
  await merge.writePdf(l, COUNT, a, { rows: [] });
  await merge.writePdf(l, COUNT, b, { rows: { from: 5, to: 5 } });
  assert.strictEqual(pageCount(fs.readFileSync(a)), 0);
  assert.strictEqual(pageCount(fs.readFileSync(b)), 0);
  assert.ok(fs.readFileSync(a).subarray(0, 5).toString() === '%PDF-');
});

const names = (file) => [...readZip(fs.readFileSync(file)).keys()];

test('writeZipOfPdfs with only: a list of rows', async () => {
  const l = await lays();
  const file = tmpFile('p.zip');
  await merge.writeZipOfPdfs(l, COUNT, rows, file, { title: 'Job', only: [17, 2] });
  assert.deepStrictEqual(names(file), ['0003-Name3.pdf', '0018-Name18.pdf']);
  const range = tmpFile('r.zip');
  await merge.writeZipOfPdfs(l, COUNT, rows, range, { only: { from: 0, to: 2 } });
  assert.deepStrictEqual(names(range), ['0001-Name1.pdf', '0002-Name2.pdf']);
  const all = tmpFile('all.zip');
  await merge.writeZipOfPdfs(l, 3, rows, all, {});
  assert.strictEqual(names(all).length, 3);
  const none = tmpFile('none.zip');
  await merge.writeZipOfPdfs(l, COUNT, rows, none, { only: [] });
  assert.deepStrictEqual(names(none), []);
});

test('writeZipOfNames with only: a list of rows (the placement note stays)', async () => {
  const pics = [];
  for (let i = 0; i < COUNT; i++) pics.push(await png({ r: i * 10, g: 50, b: 90 }));
  const bin = Buffer.concat(pics);
  const design = { merge: { count: COUNT, sides: { front: { box: { x: 30, y: 60, w: 30, h: 20 } } } }, sides: [side] };
  const read = () => bin;
  const file = tmpFile('n.zip');
  await merge.writeZipOfNames(design, read, rows, file, { only: [17, 2, 99] });
  assert.deepStrictEqual(names(file), ['0003-Name3-City3.png', '0018-Name18-City18.png', 'front-placement.txt']);
  const none = tmpFile('n0.zip');
  await merge.writeZipOfNames(design, read, rows, none, { only: [] });
  assert.deepStrictEqual(names(none), ['front-placement.txt']);
  const range = tmpFile('nr.zip');
  await merge.writeZipOfNames(design, read, rows, range, { only: { from: 1, to: 3 } });
  assert.deepStrictEqual(names(range), ['0002-Name2-City2.png', '0003-Name3-City3.png', 'front-placement.txt']);
});

test('csv: the # column can carry the real row numbers', () => {
  const lines = (b) => b.toString('utf8').replace(/^﻿/, '').trim().split('\r\n');
  const r = [['Ali', 'Cairo'], ['Mona', 'Giza']];
  assert.deepStrictEqual(lines(merge.csv(['Name', 'City'], r, [3, 18])), ['#,Name,City', '3,Ali,Cairo', '18,Mona,Giza']);
  assert.deepStrictEqual(lines(merge.csv(['Name', 'City'], r)), ['#,Name,City', '1,Ali,Cairo', '2,Mona,Giza']);
  assert.deepStrictEqual(lines(merge.csv(['Name', 'City'], r, [3])), ['#,Name,City', '1,Ali,Cairo', '2,Mona,Giza']);
  assert.deepStrictEqual(lines(merge.csv(['Name', 'City'], r, null)), ['#,Name,City', '1,Ali,Cairo', '2,Mona,Giza']);
});
