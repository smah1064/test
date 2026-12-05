'use strict';

// The name outlines of a lantern order (engraveOutlines in src/laser.js: the <order>-name.svg and .dxf of the workshop
// pack) follow the real edge of the letters, not the pixel steps (QA #99, point L-4: "the name outlines are
// stair-stepped").
//
// Measured on the inputs of this file, before the change (the print resampled to 12 px/mm, traced along pixel edges,
// simplified at 0.5 px) and after it (traced on the print's own pixels, every point moved to where the antialiased
// edge really is between two pixels, simplified at 0.01 mm):
//
//                                   before                         after
//   circle r 8 mm, vertices         362, up to 0.120 mm off        86, up to 0.004 mm off
//   circle, outline to circle       up to 0.120 mm                 up to 0.011 mm
//   bar at 7°, whole outline        236 vertices                   11 vertices
//   bar at 7°, each long side       96 steps, all at 0° or 90°     1 segment at 7°, on the side (< 0.001 mm)
//   Arabic name (2 words)           354 vertices, SVG 4.9 KB,      349 vertices, SVG 5.3 KB,
//                                   DXF 15.6 KB                    DXF 15.7 KB
//   Latin name (2 words)            654 vertices, SVG 8.8 KB,      550 vertices, SVG 8.1 KB,
//                                   DXF 28.6 KB                    DXF 24.8 KB
//   time for one plaque             about 15–20 ms                 about 5–10 ms
//
// (About 0.06 mm of the old 0.12 mm was a shift, not steps: sharp moves an image half a pixel down and to the right
// when it scales it UP, here from 520 to 528 px wide. The outlines are no longer resampled, so they no longer have
// it. Against the code before the change, eight of the ten tests below fail; the DXF header and the cut-line tests
// pass on both.)
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');
const sharp = require('sharp');
const laser = require('../src/laser');
const { trace, pathData } = require('../public/js/trace.js');
const { validateDxf } = require('../scripts/lantern-drawings');

const W = 44; // the name area of a plaque, mm
const H = 30;
const PW = Math.round((W / 25.4) * 300); // its print PNG at 300 DPI: 520 × 354 px
const PH = Math.round((H / 25.4) * 300);
const SIZE = { widthMm: W, heightMm: H };
const SIZE_CAP = 300 * 1024; // a name's SVG or DXF stays far under this

// What the code gave before the change (the last test).
const TRACE_SHA = '88fc4165d98b673d870bf781420b61ac7e030650e8cca2ff655d9face74645dc';
const CUT_SVG_SHA = 'bbf2172fec5d199ac486cab5db5ca2f0151d4beb2116ea36d126d9d9200b2581';
const LAYER_SVG_SHA = '7b91af5bd0a9b5c67253cdedc36b7a5b064a40499c5f0a3d5bbe2ccc27b884e0';
const CUT_REPORT = { pieces: 3, smallestMm2: 5.26 };

/** A print PNG drawn by sharp from SVG shapes given in mm: black on transparent, antialiased edges. */
const draw = (body, { w = PW, h = PH, wMm = W, hMm = H } = {}) => sharp(Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${wMm} ${hMm}" preserveAspectRatio="none">${body}</svg>`,
)).png().toBuffer();

/** A print PNG from raw alpha (w × h bytes), black ink. */
const fromAlpha = (a, w, h) => {
  const rgba = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) rgba[i * 4 + 3] = a[i];
  return sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
};

async function alphaOf(png) {
  const { data, info } = await sharp(png).ensureAlpha().extractChannel('alpha').raw().toBuffer({ resolveWithObject: true });
  return { a: data, w: info.width, h: info.height };
}

/** The SVG's paths, each a list of loops (the outer one first, then its holes), each loop a list of [x, y] in mm. */
function svgPaths(svg) {
  return [...svg.matchAll(/<path [^>]*\bd="([^"]+)"/g)].map((m) => m[1].split('Z').map((s) => s.trim()).filter(Boolean)
    .map((s) => {
      assert.match(s, /^M-?[\d.]+ -?[\d.]+(L-?[\d.]+ -?[\d.]+)+$/, 'a closed polygon of straight lines');
      return s.slice(1).split('L').map((p) => p.split(' ').map(Number));
    }));
}

/** The DXF's polylines, each with its layer, its closed flag and its points [x, y] in mm (y up). */
function dxfLoops(dxf) {
  const lines = dxf.split('\n');
  const loops = [];
  let cur = null; // the polyline being read
  let vertex = null; // the vertex being read
  for (let i = 0; i + 1 < lines.length; i += 2) {
    const code = Number(lines[i]);
    const v = lines[i + 1];
    if (code === 0) {
      vertex = null;
      if (v === 'POLYLINE') { cur = { layer: null, closed: null, pts: [] }; loops.push(cur); } else if (v === 'VERTEX') { vertex = [NaN, NaN]; cur.pts.push(vertex); } else cur = null;
    } else if (vertex) {
      if (code === 10) vertex[0] = Number(v);
      if (code === 20) vertex[1] = Number(v);
    } else if (cur) {
      if (code === 8) cur.layer = v;
      if (code === 70) cur.closed = Number(v);
    }
  }
  return loops;
}

/** Signed area of a polygon (y down: negative for an outer loop of the tracer, positive for a hole). */
function signedArea(p) {
  let s = 0;
  for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; s += p[i][0] * q[1] - q[0] * p[i][1]; }
  return s / 2;
}

/** Filled area of the SVG, even-odd: each path's outer loop less its holes. */
const filledArea = (paths) => paths.reduce((sum, loops) => sum + loops.reduce((s, p, i) => s + (i ? -1 : 1) * Math.abs(signedArea(p)), 0), 0);
const vertices = (paths) => paths.flat().reduce((s, p) => s + p.length, 0);

/** How far a loop is from a circle, in mm: at its vertices, and anywhere along its segments. */
function offCircle(p, cx, cy, r) {
  const d = (x, y) => Math.abs(Math.hypot(x - cx, y - cy) - r);
  let vertex = 0;
  let gap = 0;
  for (let i = 0; i < p.length; i++) {
    const q = p[(i + 1) % p.length];
    vertex = Math.max(vertex, d(p[i][0], p[i][1]));
    for (let k = 0; k <= 16; k++) gap = Math.max(gap, d(p[i][0] + ((q[0] - p[i][0]) * k) / 16, p[i][1] + ((q[1] - p[i][1]) * k) / 16));
  }
  return { vertex, gap };
}

const CIRCLE = { cx: 21.37, cy: 14.61, r: 8 }; // (off the pixel grid on purpose)

/** The DXF holds the same loops as the SVG: on layer ENGRAVE, closed, the same points with y flipped (H − y). */
function assertSameLoops(out, paths, heightMm = H) {
  const dxf = dxfLoops(out.dxf);
  assert.equal(validateDxf(out.dxf).polylines, out.loops);
  assert.equal(dxf.length, out.loops);
  const left = paths.flat();
  assert.equal(left.length, out.loops, 'as many loops in the SVG');
  for (const loop of dxf) {
    assert.equal(loop.layer, 'ENGRAVE');
    assert.equal(loop.closed, 1);
    // (Both files round to 0.001 mm, the DXF after flipping y: up to 0.001 mm apart.)
    const at = left.findIndex((p) => p.length === loop.pts.length && p.every(([x, y], i) => Math.abs(x - loop.pts[i][0]) < 1e-9 && Math.abs(heightMm - y - loop.pts[i][1]) < 0.0011));
    assert.ok(at >= 0, 'every DXF polyline is one of the SVG loops, y flipped');
    left.splice(at, 1);
  }
}

test('a circle: every vertex within 0.01 mm of the true edge, the outline within 0.02 mm (it was 0.12 mm)', async () => {
  const png = await draw(`<circle cx="${CIRCLE.cx}" cy="${CIRCLE.cy}" r="${CIRCLE.r}"/>`);
  const out = await laser.engraveOutlines(png, SIZE);
  assert.equal(out.pieces, 1);
  assert.equal(out.loops, 1);
  assert.ok(out.svg.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="44mm" height="30mm" viewBox="0 0 44 30">\n<g id="engrave">\n<path fill="#000000" fill-rule="evenodd" stroke="none" d="M'), 'the SVG opens as before');
  const [[loop]] = svgPaths(out.svg);
  const off = offCircle(loop, CIRCLE.cx, CIRCLE.cy, CIRCLE.r);
  // (The drawn circle is itself four Bézier arcs: up to 0.002 mm from a true circle of 8 mm.)
  assert.ok(off.vertex <= 0.01, `vertices up to ${off.vertex.toFixed(4)} mm off the circle (before: 0.1201)`);
  assert.ok(off.gap <= 0.02, `the outline up to ${off.gap.toFixed(4)} mm off the circle (before: 0.1201)`);
  assert.ok(loop.length >= 40 && loop.length <= 160, `${loop.length} vertices: enough for a round circle, no more than needed (before: 362)`);
  const area = Math.abs(signedArea(loop));
  assert.ok(Math.abs(area / (Math.PI * CIRCLE.r ** 2) - 1) < 0.005, `area ${area.toFixed(2)} mm²`);
  assertSameLoops(out, [[loop]]);
});

test('a ring: one piece, two loops, the hole still a hole, the area right within 1%', async () => {
  const R = 9;
  const r = 5;
  const { cx, cy } = CIRCLE;
  const png = await draw(`<circle cx="${cx}" cy="${cy}" r="${(R + r) / 2}" fill="none" stroke="#000" stroke-width="${R - r}"/>`);
  const out = await laser.engraveOutlines(png, SIZE);
  assert.equal(out.pieces, 1);
  assert.equal(out.loops, 2);
  const paths = svgPaths(out.svg);
  assert.equal(paths.length, 1, 'one path: the piece with its hole');
  assert.equal(paths[0].length, 2);
  assert.match(out.svg, /<path fill="#000000" fill-rule="evenodd" stroke="none" d="/);
  const [outer, hole] = paths[0];
  assert.ok(signedArea(outer) * signedArea(hole) < 0, 'the hole runs the other way round');
  const offOuter = offCircle(outer, cx, cy, R);
  const offHole = offCircle(hole, cx, cy, r);
  assert.ok(offOuter.gap <= 0.02 && offHole.gap <= 0.02, `outer ${offOuter.gap.toFixed(4)} mm, hole ${offHole.gap.toFixed(4)} mm off`);
  const area = filledArea(paths);
  const want = Math.PI * (R * R - r * r);
  assert.ok(Math.abs(area / want - 1) < 0.01, `area ${area.toFixed(2)} of ${want.toFixed(2)} mm²`);
  assertSameLoops(out, paths);
});

test('a shallow diagonal: each long side of a bar at 7° is one straight run, not steps', async () => {
  const bar = { cx: 22, cy: 15, w: 34, h: 6, deg: 7 };
  const png = await draw(`<rect x="${bar.cx - bar.w / 2}" y="${bar.cy - bar.h / 2}" width="${bar.w}" height="${bar.h}" transform="rotate(${bar.deg} ${bar.cx} ${bar.cy})"/>`);
  const out = await laser.engraveOutlines(png, SIZE);
  assert.equal(out.pieces, 1);
  const [[loop]] = svgPaths(out.svg);
  assert.ok(loop.length <= 24, `${loop.length} vertices for a rectangle (before: 236)`);
  // In the bar's own frame: u along it, v across it (the long sides are v = ±3).
  const rad = (bar.deg * Math.PI) / 180;
  const frame = ([x, y]) => [(x - bar.cx) * Math.cos(rad) + (y - bar.cy) * Math.sin(rad), -(x - bar.cx) * Math.sin(rad) + (y - bar.cy) * Math.cos(rad)];
  for (const side of [-1, 1]) {
    let count = 0;
    let length = 0;
    loop.forEach((p, i) => {
      const q = loop[(i + 1) % loop.length];
      const [u1, v1] = frame(p);
      const [u2, v2] = frame(q);
      // The segments of this side, away from the two corners.
      if (Math.abs((u1 + u2) / 2) > bar.w / 2 - 0.5 || ((v1 + v2) / 2) * side < bar.h / 4) return;
      count++;
      length += Math.hypot(q[0] - p[0], q[1] - p[1]);
      let turn = Math.abs((Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI - bar.deg) % 180;
      if (turn > 90) turn = 180 - turn;
      assert.ok(turn <= 2, `a segment ${turn.toFixed(2)}° off the bar's angle (before: every segment 7° or 83° off)`);
      for (const [u, v] of [[u1, v1], [u2, v2]]) {
        if (Math.abs(u) < bar.w / 2 - 0.2) assert.ok(Math.abs(Math.abs(v) - bar.h / 2) <= 0.01, `a vertex ${Math.abs(Math.abs(v) - bar.h / 2).toFixed(4)} mm off the side (before: up to 0.088)`);
      }
    });
    assert.ok(count >= 1 && count <= 3, `${count} segments along a long side (before: 96 steps)`);
    assert.ok(length >= bar.w - 2, `${length.toFixed(1)} mm of the side found`);
  }
});

/** A name set in the shop's Cairo Bold (another font if pango cannot load it: the point is curved letters), centred on the plaque. */
async function nameImage(text, px, fontfile) {
  let ink = await sharp({ text: { text: `<span foreground="black">${text}</span>`, font: `Cairo Bold ${px}`, fontfile, dpi: 72, rgba: true } }).png().toBuffer();
  ink = await sharp(ink).resize({ width: PW - 20, height: PH - 20, fit: 'inside', withoutEnlargement: true }).png().toBuffer();
  const m = await sharp(ink).metadata();
  return sharp({ create: { width: PW, height: PH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: ink, left: Math.round((PW - m.width) / 2), top: Math.round((PH - m.height) / 2) }]).png().toBuffer();
}

const FONTS = path.join(__dirname, '..', 'src', 'book-fonts'); // (sharp cannot load the .woff2 files of public/fonts/files)
const NAMES = [
  ['an Arabic name', 'عائلة حسن', 90, 'cairo-arabic-700-normal.ttf'],
  ['a Latin name', 'Sara &amp; Omar', 60, 'cairo-latin-700-normal.ttf'],
];

for (const [label, text, px, font] of NAMES) {
  test(`${label}: the same pieces and the same area as its pixels, small files, SVG and DXF the same loops`, async () => {
    const png = await nameImage(text, px, path.join(FONTS, font));
    const { a, w, h } = await alphaOf(png);
    const mm2 = (W / w) * (H / h); // one pixel
    let inked = 0;
    for (const v of a) if (v >= 128) inked++;
    assert.ok(inked * mm2 > 15, `the name was drawn (${(inked * mm2).toFixed(1)} mm²)`);
    const out = await laser.engraveOutlines(png, SIZE);

    // The pieces and loops the tracer counts on the same pixels, with the settings from before the change.
    const before = trace(a, w, h, { threshold: 128, simplify: 0.5, minArea: 0.02 / mm2 });
    assert.ok(before.pieces >= 3, `${before.pieces} pieces`);
    assert.equal(out.pieces, before.pieces, 'no piece lost or added');
    assert.equal(out.loops, before.contours.length, 'no hole lost or added');

    const paths = svgPaths(out.svg);
    assert.equal(paths.length, out.pieces, 'one path per piece');
    const area = filledArea(paths);
    assert.ok(Math.abs(area / (inked * mm2) - 1) < 0.015, `outlines ${area.toFixed(2)} mm², pixels ${(inked * mm2).toFixed(2)} mm²`);
    // Files far under the cap: a two-word name is a few hundred points (5 to 8 KB of SVG, 16 to 25 KB of DXF).
    assert.ok(Buffer.byteLength(out.svg) < SIZE_CAP && Buffer.byteLength(out.dxf) < SIZE_CAP, `SVG ${Buffer.byteLength(out.svg)} bytes, DXF ${Buffer.byteLength(out.dxf)} bytes`);
    assert.ok(vertices(paths) < 1500 && Buffer.byteLength(out.svg) < 30 * 1024 && Buffer.byteLength(out.dxf) < 75 * 1024, `${vertices(paths)} vertices, SVG ${Buffer.byteLength(out.svg)} bytes, DXF ${Buffer.byteLength(out.dxf)} bytes`);
    // No pixel steps left: hardly any segment runs exactly along a pixel row or column for a pixel or two.
    let steps = 0;
    let segments = 0;
    for (const p of paths.flat()) {
      p.forEach((v, i) => {
        const q = p[(i + 1) % p.length];
        const len = Math.hypot(q[0] - v[0], q[1] - v[1]);
        segments++;
        if ((v[0] === q[0] || v[1] === q[1]) && len < 0.2) steps++;
      });
    }
    assert.ok(steps / segments < 0.05, `${steps} of ${segments} segments are short axis-parallel steps`);

    assertSameLoops(out, paths);
  });
}

test('the DXF header and tables are as before', async () => {
  const out = await laser.engraveOutlines(await draw('<rect x="10" y="10" width="20" height="10"/>'), SIZE);
  const head = ['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '9', '$INSUNITS', '70', '4', '9', '$MEASUREMENT', '70', '1',
    '9', '$EXTMIN', '10', '0', '20', '0', '30', '0', '9', '$EXTMAX', '10', '44', '20', '30', '30', '0', '0', 'ENDSEC',
    '0', 'SECTION', '2', 'TABLES', '0', 'TABLE', '2', 'LTYPE', '70', '1',
    '0', 'LTYPE', '2', 'CONTINUOUS', '70', '0', '3', 'Solid line', '72', '65', '73', '0', '40', '0', '0', 'ENDTAB',
    '0', 'TABLE', '2', 'LAYER', '70', '1', '0', 'LAYER', '2', 'ENGRAVE', '70', '0', '62', '7', '6', 'CONTINUOUS', '0', 'ENDTAB', '0', 'ENDSEC',
    '0', 'SECTION', '2', 'BLOCKS', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES',
    '0', 'POLYLINE', '8', 'ENGRAVE', '66', '1', '10', '0', '20', '0', '30', '0', '70', '1', '0', 'VERTEX', '8', 'ENGRAVE', '10'];
  assert.ok(out.dxf.startsWith(`${head.join('\n')}\n`), 'the DXF opens as before');
  assert.ok(out.dxf.endsWith('0\nSEQEND\n8\nENGRAVE\n0\nENDSEC\n0\nEOF\n'));
  assert.deepEqual(Object.keys(out), ['svg', 'dxf', 'widthMm', 'heightMm', 'pieces', 'loops']);
  assert.equal(out.widthMm, W);
  assert.equal(out.heightMm, H);
});

test('specks under 0.02 mm² are dropped and dots over it kept, whatever the resolution', async () => {
  for (const [dpi, drop, keep] of [[300, 1, 2], [600, 3, 4]]) {
    const w = Math.round((W / 25.4) * dpi);
    const h = Math.round((H / 25.4) * dpi);
    const a = new Uint8Array(w * h);
    const square = (x0, y0, side) => { for (let y = y0; y < y0 + side; y++) for (let x = x0; x < x0 + side; x++) a[y * w + x] = 255; };
    square(40, 40, drop); // under 0.02 mm² at this resolution
    square(80, 40, keep); // over it
    const out = await laser.engraveOutlines(await fromAlpha(a, w, h), SIZE);
    assert.equal(out.pieces, 1, `${dpi} DPI: the ${keep} × ${keep} px dot only`);
    const [[loop]] = svgPaths(out.svg);
    const mm = (W / w) * (H / h);
    assert.ok(Math.abs(signedArea(loop)) >= 0.02 && Math.abs(Math.abs(signedArea(loop)) / (keep * keep * mm) - 1) < 0.01);
  }
});

test('a print with hard edges (no antialiasing) keeps its exact pixel corners', async () => {
  const a = new Uint8Array(PW * PH);
  for (let y = 100; y < 220; y++) for (let x = 60; x < 400; x++) a[y * PW + x] = 255;
  const out = await laser.engraveOutlines(await fromAlpha(a, PW, PH), SIZE);
  const [[loop]] = svgPaths(out.svg);
  assert.equal(loop.length, 4);
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const xs = [r3((60 * W) / PW), r3((400 * W) / PW)];
  const ys = [r3((100 * H) / PH), r3((220 * H) / PH)];
  for (const [x, y] of loop) assert.ok(xs.includes(x) && ys.includes(y), `corner ${x}, ${y}`);
});

test('a print wider than 4000 px is scaled down first and still traced within 0.02 mm', async () => {
  // 110 × 10 mm at 40 px/mm (4400 px): traced at 4000 px, about 36 px/mm.
  const png = await draw('<circle cx="31.3" cy="5.1" r="4"/>', { w: 4400, h: 400, wMm: 110, hMm: 10 });
  const out = await laser.engraveOutlines(png, { widthMm: 110, heightMm: 10 });
  const [[loop]] = svgPaths(out.svg);
  const off = offCircle(loop, 31.3, 5.1, 4);
  assert.ok(off.vertex <= 0.01 && off.gap <= 0.02, `vertices ${off.vertex.toFixed(4)} mm, outline ${off.gap.toFixed(4)} mm off (before: 0.0586)`);
  assert.ok(loop.length >= 30 && loop.length <= 160, `${loop.length} vertices`);
  assertSameLoops(out, [[loop]], 10);
});

test('the cut lines and the tracer are untouched: same output as before the change', async () => {
  // 1. The tracer itself, on a bitmap made here (no image library in between): its defaults give the same contours.
  const w = 240;
  const h = 120;
  const a = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const d1 = (x - 70) ** 2 + (y - 60) ** 2;
      const d2 = (x - 180) ** 2 + (y - 55) ** 2;
      const band = Math.abs(8 * (y - 20) - (x - 100)) < 24 && x > 100 && x < 230;
      if ((d1 < 1600 && d1 >= 225) || d2 < 400 || band) a[y * w + x] = 255;
      else if (d1 < 1681 && d1 >= 1600) a[y * w + x] = 120; // (under the threshold of 128)
      else if (d2 < 441) a[y * w + x] = 130; // (over it)
    }
  }
  const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
  const traced = trace(a, w, h);
  assert.equal(sha(JSON.stringify(traced) + pathData(traced.contours, 1 / 12)), TRACE_SHA, 'trace() with its defaults');
  assert.equal(traced.pieces, 3);
  assert.equal(traced.contours.length, 4);
  // 2. cutSvg, layerCutSvg and cutReport on that bitmap as a print of 20 × 10 mm (12 px/mm: the cut resolution, so
  //    nothing is resampled and the result is the same on every machine). Hashes taken from the code before the change.
  const png = await fromAlpha(a, w, h);
  const cut = await laser.cutSvg(png, { widthMm: 20, heightMm: 10, laser: { kind: 'cut', board: true } });
  assert.equal(sha(cut), CUT_SVG_SHA, 'cutSvg');
  const layer = await laser.layerCutSvg(png, { widthMm: 20, heightMm: 10, layer: { kind: 'cut' } });
  assert.equal(sha(layer), LAYER_SVG_SHA, 'layerCutSvg');
  assert.deepEqual(await laser.cutReport(png, { widthMm: 20, heightMm: 10 }), CUT_REPORT);
  // 3. cutSvg on an antialiased print: exactly what trace() gives with the cut settings of before (12 px/mm,
  //    simplify 0.75 px, pieces under 0.25 mm² dropped), one red path per piece.
  const ring = await draw(`<circle cx="${CIRCLE.cx}" cy="${CIRCLE.cy}" r="7" fill="none" stroke="#000" stroke-width="4"/><circle cx="38" cy="6" r="2.5"/>`);
  const rw = W * 12;
  const rh = H * 12;
  const ra = await sharp(ring).ensureAlpha().extractChannel('alpha').resize(rw, rh, { fit: 'fill' }).raw().toBuffer();
  const t = trace(ra, rw, rh, { threshold: 128, simplify: 0.75, minArea: 0.25 * 144 });
  const want = [];
  t.contours.forEach((c, i) => {
    if (!c.hole) want.push(`<path fill="none" stroke="#ff0000" stroke-width="0.1" fill-rule="evenodd" d="${pathData([c, ...t.contours.filter((k) => k.parent === i)], [W / rw, H / rh])}"/>`);
  });
  assert.equal(want.length, 2);
  assert.equal(
    await laser.cutSvg(ring, { ...SIZE, laser: { kind: 'cut' } }),
    `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="44mm" height="30mm" viewBox="0 0 44 30">\n<g id="cut">\n${want.join('\n')}\n</g>\n</svg>\n`,
  );
});
