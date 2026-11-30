'use strict';

// The workshop files of a metal order (src/laser.js metalCut, src/metal-pack.js, the delegation in
// src/lantern-pack.js): the cut file with its layers, the shape finder, the order pack and the test-cut sheet.
const test = require('node:test');
const assert = require('node:assert/strict');
const sharp = require('sharp');
const laser = require('../src/laser');
const metalPack = require('../src/metal-pack');
const lanternPack = require('../src/lantern-pack');
const F = require('../public/js/metal-frame');
const { getProduct } = require('../src/products');
const { readZip } = require('../src/design-upload');
const { validateDxf } = require('../scripts/lantern-drawings');

const product = getProduct('metalcalligraphy');
const spec = F.spec(product);
const W = 600; // the 60 × 80 cm panel
const H = 800;
const PX = 4; // px per mm of the test prints
const unzip = (buf) => Object.fromEntries(readZip(buf).map((f) => [f.path, f.data]));

/** A print PNG from SVG shapes in mm: the frame plus `extra` (black, antialiased, transparent elsewhere). */
const design = (shape, extra = '', { w = W, h = H } = {}) => {
  const svg = F.frameSvg(shape, w, h, spec).replace('width="' + w + 'mm" height="' + h + 'mm"', `width="${w * PX}" height="${h * PX}"`).replace('</svg>', `${extra}</svg>`);
  return sharp(Buffer.from(svg)).png().toBuffer();
};
/** Polylines of the DXF with their layer and their vertices. */
function dxfLoops(dxf) {
  const lines = dxf.split('\n');
  const loops = [];
  let cur = null;
  for (let i = 0; i + 1 < lines.length; i += 2) {
    const code = Number(lines[i]);
    const v = lines[i + 1];
    if (code === 0 && v === 'POLYLINE') { cur = { layer: null, pts: [] }; loops.push(cur); } else if (code === 0 && v === 'VERTEX') cur.pts.push([NaN, NaN]);
    else if (code === 0) { if (v !== 'SEQEND') cur = cur && v === 'EOF' ? null : cur; } else if (cur && code === 8 && !cur.layer) cur.layer = v;
    else if (cur && cur.pts.length && code === 10) cur.pts[cur.pts.length - 1][0] = Number(v);
    else if (cur && cur.pts.length && code === 20) cur.pts[cur.pts.length - 1][1] = Number(v);
  }
  return loops;
}
const holesOf = (shape) => F.holes(shape, W, H, spec);
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

// A bar across the ring's middle and a disc on it: joined to the frame, so the piece stays one, with one inner cut-out
// on each side of the bar.
const BAR = '<rect x="10" y="396" width="580" height="8" fill="#000"/><circle cx="300" cy="400" r="30" fill="#000"/>';

test('metalCut: a round frame is 2 circles and 4 holes', async () => {
  const png = await design('round');
  const cut = await laser.metalCut(png, { widthMm: W, heightMm: H, holes: holesOf('round') });
  assert.deepEqual(cut.contours, { outside: 1, inside: 1, holes: 4 }); // the outer circle; the ring's inside; 4 holes
  assert.equal(cut.pierces, 6);
  const want = Math.PI * 600 + Math.PI * 568 + 4 * Math.PI * 5;
  near(cut.cutLengthMm, want, want * 0.01);
  const area = Math.PI * (300 ** 2 - 284 ** 2) - 4 * Math.PI * 2.5 ** 2;
  near(cut.areaMm2, area, area * 0.01);
  near(cut.widthMm, W, 0.001);
  near(cut.heightMm, H, 0.001);
});

test('metalCut: the DXF is valid, in mm, at the real size, with the three layers; the SVG has red hairlines', async () => {
  const png = await design('arch', BAR);
  const holes = holesOf('arch');
  const cut = await laser.metalCut(png, { widthMm: W, heightMm: H, holes });
  const info = validateDxf(cut.dxf);
  assert.equal(info.insunits, 4);
  assert.equal(info.version, 'AC1009');
  assert.deepEqual([...info.layers].sort(), ['HOLES', 'INSIDE', 'OUTSIDE']);
  assert.equal(info.used.OUTSIDE, 1);
  assert.equal(info.used.HOLES, 4);
  assert.equal(info.used.INSIDE, 2); // above and below the bar
  assert.equal(info.polylines, cut.pierces);
  const loops = dxfLoops(cut.dxf);
  const outer = loops.find((l) => l.layer === 'OUTSIDE');
  const xs = outer.pts.map((p) => p[0]);
  const ys = outer.pts.map((p) => p[1]);
  near(Math.max(...xs) - Math.min(...xs), W, 0.1);
  near(Math.max(...ys) - Math.min(...ys), H, 0.1);
  near(Math.min(...ys), 0, 0.1); // y up, from 0
  // each HOLES loop is a 5 mm circle at one of the frame's holes (y flipped)
  for (const l of loops.filter((q) => q.layer === 'HOLES')) {
    const x0 = Math.min(...l.pts.map((p) => p[0])); const x1 = Math.max(...l.pts.map((p) => p[0]));
    const y0 = Math.min(...l.pts.map((p) => p[1])); const y1 = Math.max(...l.pts.map((p) => p[1]));
    near(x1 - x0, 5, 0.1);
    near(y1 - y0, 5, 0.1);
    assert.ok(holes.some((h) => Math.hypot((x0 + x1) / 2 - h.x, (y0 + y1) / 2 - (H - h.y)) < 0.2), 'at a hanging hole');
  }
  assert.match(cut.svg, /width="600mm" height="800mm"/);
  assert.match(cut.svg, /<g id="OUTSIDE">/);
  assert.match(cut.svg, /<g id="INSIDE">/);
  assert.match(cut.svg, /<g id="HOLES">/);
  assert.equal((cut.svg.match(/stroke="#ff0000" stroke-width="0.1"/g) || []).length, cut.pierces);
});

test('metalCut: without the holes given, every inner contour is INSIDE; loose pieces are more OUTSIDE', async () => {
  const png = await design('rect', '<circle cx="300" cy="400" r="30" fill="#000"/>');
  const cut = await laser.metalCut(png, { widthMm: W, heightMm: H });
  assert.deepEqual(cut.contours, { outside: 2, inside: 5, holes: 0 }); // the disc floats: a second piece
  assert.equal(cut.pierces, 7);
});

test('findShape finds each of the three shapes and returns null for a frameless PNG', async () => {
  for (const shape of F.SHAPES) {
    const found = await metalPack.findShape(await design(shape, BAR), product, { widthMm: W, heightMm: H });
    assert.ok(found, shape);
    assert.equal(found.shape, shape);
    assert.equal(found.sizeId, '60x80');
    assert.equal(found.holes.length, 4);
  }
  // the big size
  const big = await metalPack.findShape(await design('arch', '', { w: 750, h: 1000 }), product, { widthMm: 750, heightMm: 1000 });
  assert.equal(big.shape, 'arch');
  assert.equal(big.sizeId, '75x100');
  const bare = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W * PX}" height="${H * PX}"><rect x="400" y="400" width="1200" height="400"/></svg>`)).png().toBuffer();
  assert.equal(await metalPack.findShape(bare, product, { widthMm: W, heightMm: H }), null);
});

test('orderPackZip has the five files named with the order number, a bilingual README and a PDF', async () => {
  const png = await design('arch', BAR);
  const zip = await lanternPack.orderPackZip('metalcalligraphy', {
    png, widthMm: W, heightMm: H, color: product.colors.find((c) => c.id === 'gold'), order: { number: 'POD-2042', names: ['آية الكرسي'] },
  });
  const files = unzip(zip);
  assert.deepEqual(Object.keys(files).sort(), ['POD-2042-cut.dxf', 'POD-2042-cut.svg', 'POD-2042-job-sheet.pdf', 'POD-2042-preview.png', 'README.txt']);
  validateDxf(files['POD-2042-cut.dxf'].toString('utf8'));
  assert.equal(files['POD-2042-job-sheet.pdf'].subarray(0, 5).toString(), '%PDF-');
  const meta = await sharp(files['POD-2042-preview.png']).metadata();
  assert.equal(meta.height, 1600);
  near(meta.width / meta.height, W / H, 0.01);
  const readme = files['README.txt'].toString('utf8');
  assert.equal(readme.charCodeAt(0), 0xfeff);
  assert.match(readme, /\r\n/);
  assert.match(readme, /[؀-ۿ]/);
  assert.match(readme, /OUTSIDE/);
  assert.match(readme, /INSIDE/);
  assert.match(readme, /HOLES/);
  assert.match(readme, /1\.5 mm cold-rolled mild steel \(DC01\)/);
  assert.match(readme, /Gold/);
  assert.ok(readme.indexOf('ملفات ورشة المعدن') < readme.indexOf('metal workshop files'), 'Arabic first');
  const holes = holesOf('arch');
  assert.match(readme, new RegExp(`x ${holes[0].x.toFixed(1).replace('.', '\\.')}, y ${holes[0].y.toFixed(1).replace('.', '\\.')}`));
  assert.match(readme, /Size: 60 x 80 cm, shape: Arch/);
  assert.doesNotMatch(readme, /WARNING/);
});

test('orderPackZip without a frame still makes the pack, with a warning', async () => {
  const bare = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W * PX}" height="${H * PX}"><rect x="400" y="400" width="1200" height="400"/></svg>`)).png().toBuffer();
  const files = unzip(await metalPack.orderPackZip({ png: bare, widthMm: W, heightMm: H, order: { number: 'POD-7' } }));
  assert.equal(Object.keys(files).length, 5);
  assert.match(files['README.txt'].toString('utf8'), /WARNING: No frame found/);
});

test('testCutZip has its files, a valid DXF at 200 x 150 mm and a 1:1 PDF', () => {
  const files = unzip(metalPack.testCutZip());
  assert.deepEqual(Object.keys(files).sort(), ['README.txt', 'test-cut.dxf', 'test-cut.pdf', 'test-cut.svg']);
  const info = validateDxf(files['test-cut.dxf'].toString('utf8'));
  assert.equal(info.insunits, 4);
  assert.equal(info.used.OUTSIDE, 1);
  assert.ok(info.used.INSIDE > 20);
  const loops = dxfLoops(files['test-cut.dxf'].toString('utf8'));
  const xs = loops.filter((l) => l.layer === 'OUTSIDE')[0].pts.map((p) => p[0]);
  near(Math.max(...xs) - Math.min(...xs), 200, 0.01);
  assert.match(files['test-cut.svg'].toString('utf8'), /width="200mm" height="150mm"/);
  assert.equal(files['test-cut.pdf'].subarray(0, 5).toString(), '%PDF-');
  const readme = files['README.txt'].toString('utf8');
  assert.match(readme, /[؀-ۿ]/);
  assert.match(readme, /Please report/);
});

test('lanternPack delegates metal products and leaves the lanterns alone', async () => {
  assert.equal(lanternPack.hasPack('metalcalligraphy'), true);
  assert.equal(metalPack.hasMetalPack('metalcalligraphy'), true);
  assert.equal(metalPack.hasMetalPack('mug'), false);
  assert.equal(lanternPack.hasPack('mug'), false);
  assert.equal(lanternPack.hasPack('familyfanous'), true);
  assert.equal(metalPack.hasMetalPack('familyfanous'), false);
  const files = unzip(lanternPack.lanternPackZip('metalcalligraphy'));
  assert.ok(files['test-cut.dxf']);
  assert.ok(unzip(lanternPack.lanternPackZip('familyfanous'))['familyfanous-body.dxf']);
});

// A pretend PDF page that keeps what is written where (Latin runs as text; Arabic runs as glyph paths).
function fakeDoc() {
  const calls = [];
  const doc = {
    font() { return doc; }, fontSize() { return doc; }, fillColor() { return doc; },
    widthOfString: (s) => String(s).length * 4,
    text(s, x) { calls.push({ kind: 'text', s, x }); return doc; },
    save() { return doc; }, translate(x) { calls.push({ kind: 'glyph', x }); return doc; }, scale() { return doc; }, path() { return doc; }, fill() { return doc; }, restore() { return doc; },
  };
  return { doc, calls };
}

test('Arabic lines in the PDFs: a colon stays after its word, brackets face the right way (right to left)', () => {
  const run = (s) => {
    const { doc, calls } = fakeDoc();
    laser.arabicText(doc, s, 500, 0, { size: 9 });
    return calls.filter((c) => c.kind === 'text' && String(c.s).trim()).sort((a, b) => a.x - b.x).map((c) => c.s);
  };
  // «التعليق: المركز»: drawn left to right as المركز, " :", التعليق (the colon touches التعليق, on its left).
  assert.deepStrictEqual(run('فتحات التعليق: المركز بالملي'), [' :']);
  // «(نضّفوا الفتحات).»: left to right ".(" … ")": the bracket on the right opens it.
  assert.deepStrictEqual(run('الفتحات مفتوحة (نضّفوا الفتحات).'), ['.(', ')']);
  // Numbers and Latin keep their own order.
  assert.deepStrictEqual(run('طول القص 6.03 متر'), ['6.03']);
  assert.ok(run('الملفات: OUTSIDE الحافة').includes('OUTSIDE'));
});

test('the job sheet: an Arabic name is written in the Arabic column only; the README has it in both', async () => {
  const png = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(W * 2)}" height="${Math.round(H * 2)}"><path fill-rule="evenodd" d="${F.framePath('round', W, H, F.spec(product), { s: 2 })}"/></svg>`)).png().toBuffer();
  const zip = await lanternPack.orderPackZip('metalcalligraphy', { png, widthMm: W, heightMm: H, color: { id: 'black' }, order: { number: 'POD-7', names: ['عائلة', 'حسن'] } });
  const files = unzip(zip);
  const readme = files['README.txt'].toString('utf8');
  assert.match(readme, /النص: عائلة \/ حسن/);
  assert.match(readme, /Text: عائلة \/ حسن/);
  const pdf = files['POD-7-job-sheet.pdf'];
  const zlib = require('zlib');
  const streams = [];
  const s = pdf.toString('latin1');
  // (Each content stream of the PDF, inflated: "stream\n" … "endstream".)
  const re = /(?:^|[^d])stream\r?\n/g;
  let m;
  while ((m = re.exec(s))) {
    const from = m.index + m[0].length;
    const end = s.indexOf('endstream', from);
    if (end < 0) break;
    try { streams.push(zlib.inflateSync(Buffer.from(s.slice(from, end), 'latin1')).toString('latin1')); } catch (e) { /* not deflated */ }
    re.lastIndex = end + 9;
  }
  const all = streams.join('\n');
  assert.ok(/Arabic: see right/.test(all) || /417261626963/i.test(all), 'the English column points to the Arabic one');
});
