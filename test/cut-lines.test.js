'use strict';
// Cut-line files for printed products that are cut to shape: the fixed shape from the product data, and the
// contour that follows the customer's artwork (src/cut-lines.js).
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { getProduct, printWidthFor, printHeightFor } = require('../src/products');
const cutLines = require('../src/cut-lines');
const { shapeFor, shapeCut, shapeCutSvg, contourCut, contourCutSvg, cutSvg, cutPdf, shapeCutPdf, flattenPath, cutFormatsFor, CUT_PRODUCTS } = cutLines;

/** Transparent print PNG covering wMm × hMm (bleed included) at `dpi`, with SVG drawn in mm on it. */
async function art(wMm, hMm, body, dpi = 300) {
  const w = Math.round((wMm / 25.4) * dpi);
  const h = Math.round((hMm / 25.4) * dpi);
  const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${wMm} ${hMm}">${body}</svg>`);
  return sharp({ create: { width: w, height: h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: svg, left: 0, top: 0 }]).png().toBuffer();
}
const header = (svg) => /<svg[^>]*\swidth="([\d.]+)mm"[^>]*\sheight="([\d.]+)mm"[^>]*\sviewBox="([-\d. ]+)"/.exec(svg);
const cutGroup = (svg) => (/<g id="CutContour"[^>]*>([\s\S]*?)<\/g>/.exec(svg) || [])[1] || '';
/** Every point of a cut's paths, curves sampled every 0.05 mm. */
const pointsOf = (cut) => cut.paths.flatMap((p) => flattenPath(p.d, 0.05).flat());
/** Distance from a point to an axis-aligned rectangle [x0, y0, x1, y1] (0 inside). */
const toRect = (p, [x0, y0, x1, y1]) => Math.hypot(Math.max(x0 - p[0], 0, p[0] - x1), Math.max(y0 - p[1], 0, p[1] - y1));
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || 'value'}: ${a} is not within ${tol} of ${b}`);

// ---------- The fixed shape ----------
test('shapeFor: every cut product has a shape in mm that matches its print size', () => {
  for (const id of Object.keys(CUT_PRODUCTS)) {
    const p = getProduct(id);
    assert.ok(p, `${id} exists`);
    for (const size of p.sizes) {
      const s = shapeFor(p, 'front', size.id);
      assert.ok(s.shapes.length >= 1, `${id} ${size.id} has a shape`);
      if (s.registersWith === 'print') {
        near(s.trim.widthMm, printWidthFor(p, p.sides[0], size.id) * 25.4, 0.01, `${id} ${size.id} width`);
        near(s.trim.heightMm, printHeightFor(p, p.sides[0], size.id) * 25.4, 0.01, `${id} ${size.id} height`);
        near(s.bleedMm, (p.sides[0].bleedIn || 0) * 25.4, 0.01, `${id} bleed`);
      }
    }
  }
});

test('shapeFor: round products give a circle of the right diameter', () => {
  const logo = shapeFor(getProduct('logostickers'), 'front', '100');
  assert.strictEqual(logo.defined, true);
  assert.strictEqual(logo.shapes.length, 1);
  assert.strictEqual(logo.shapes[0].type, 'ellipse');
  near(logo.shapes[0].rx * 2, 50, 0.1, '5 cm sticker');
  near(logo.shapes[0].ry * 2, 50, 0.1, '5 cm sticker');
  near(logo.shapes[0].cx, logo.trim.widthMm / 2, 0.01, 'centred');
  assert.deepStrictEqual(logo.holes, []);

  const svg = shapeCutSvg(getProduct('logostickers'), 'front', '100');
  const c = /<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"\/>/.exec(cutGroup(svg));
  assert.ok(c, 'a <circle> in the CutContour group');
  near(Number(c[3]) * 2, 50, 0.1, 'diameter in the file');
  // The circle sits on the trim box, which starts one bleed in from the file's origin.
  near(Number(c[1]), logo.bleedMm + 25.02, 0.02, 'cx');
  near(Number(c[2]), logo.bleedMm + 25.02, 0.02, 'cy');
});

test('shapeFor: favour tags are a 5 cm circle with the ribbon hole of the overlay drawing', () => {
  const tag = shapeFor(getProduct('favourtags'), 'front', '25');
  assert.strictEqual(tag.shapes[0].type, 'ellipse');
  near(tag.shapes[0].rx * 2, 50, 0.1, '5 cm tag');
  assert.strictEqual(tag.holes.length, 1);
  const h = tag.holes[0];
  // The overlay's circle (cx 250, cy 178, r 10) in a 300-unit print area that is 50 mm wide.
  near(h.cx, 25, 0.02, 'hole centred');
  near(h.cy, (28 / 300) * 50, 0.02, 'hole height');
  near(h.rx * 2, (20 / 300) * 50, 0.02, 'hole diameter');
  assert.match(h.source, /overlay/);
  // Inside the tag, and in the file (unless left out).
  assert.ok(Math.hypot(h.cx - 25, h.cy - 25) + h.rx < 25);
  assert.strictEqual((cutGroup(shapeCutSvg(tag)).match(/<circle/g) || []).length, 2);
  assert.strictEqual((cutGroup(shapeCutSvg(tag, { holes: false })).match(/<circle/g) || []).length, 1);
});

test('shapeFor: labels are rounded rectangles, the radius scaled from the mockup to mm', () => {
  const name = shapeFor(getProduct('namelabels'), 'front', '40');
  assert.strictEqual(name.shapes[0].type, 'rect');
  near(name.shapes[0].w, 55, 0.2, 'name label width');
  near(name.shapes[0].h, 40, 0.2, 'name label height');
  near(name.shapes[0].r, (26 / 360) * 55.12, 0.02, 'name label radius');
  const small = shapeFor(getProduct('labels'), 'front', '50x30-100');
  const big = shapeFor(getProduct('labels'), 'front', '100x60-100');
  near(small.shapes[0].w, 50, 0.05, '5 cm');
  near(small.shapes[0].r, 1.5, 0.02, 'radius');
  near(big.shapes[0].w, 100, 0.05, '10 cm');
  near(big.shapes[0].r, 3, 0.02, 'the radius grows with the label');
  assert.match(shapeCutSvg(small), /<rect x="1\.016" y="1\.016" width="50\.01" height="30" rx="1\.5"\/>/);
});

test('shapeFor: sheets and straight wraps are the trim rectangle; no label sheet has a grid in the data', () => {
  for (const [id, size] of [['stickersheet', 'A4'], ['uvdtf', 'A3'], ['uvwrap16', '16oz'], ['uvwrap20', '20oz'], ['uvwraptumbler', '20oz']]) {
    const s = shapeFor(getProduct(id), 'front', size);
    assert.strictEqual(s.defined, true, id);
    assert.deepStrictEqual({ type: s.shapes[0].type, r: s.shapes[0].r, x: s.shapes[0].x, y: s.shapes[0].y }, { type: 'rect', r: 0, x: 0, y: 0 }, id);
    assert.strictEqual(s.shapes[0].w, s.trim.widthMm, id);
  }
  near(shapeFor(getProduct('uvdtf'), 'front', 'A3').trim.widthMm, 297, 0.05, 'A3');
  for (const id of ['namelabels', 'labels', 'logostickers', 'stickersheet']) assert.strictEqual(shapeFor(getProduct(id), 'front', getProduct(id).sizes[0].id).grid, null, `${id}: the data has no grid`);
});

test('shapeFor: a stored design side\'s own size and bleed win', () => {
  const s = shapeFor(getProduct('logostickers'), { id: 'front', widthIn: 2, heightIn: 2, bleedIn: 0.1 }, '100');
  near(s.trim.widthMm, 50.8, 0.01);
  near(s.bleedMm, 2.54, 0.01);
  near(s.shapes[0].rx, 25.4, 0.01);
});

test('shapeFor: the keychain\'s outline is not in the data: plain trim rectangle, the drawing only on request', () => {
  const p = getProduct('keychain');
  const s = shapeFor(p, 'front', '1');
  assert.strictEqual(s.defined, false);
  assert.match(s.source, /shape not in data/);
  assert.deepStrictEqual(s.shapes, [{ type: 'rect', x: 0, y: 0, w: s.trim.widthMm, h: s.trim.heightMm, r: 0 }]);
  assert.deepStrictEqual(s.holes, []);
  assert.ok(s.drawing && s.drawing.holes.length === 1, 'the drawn blank is reported, not used');

  const drawn = shapeFor(p, 'front', '1', { fromDrawing: true });
  assert.strictEqual(drawn.defined, false);
  near(drawn.shapes[0].w, 40, 0.2, 'drawn blank width');
  near(drawn.shapes[0].h, 60, 0.2, 'drawn blank height');
  assert.ok(drawn.holes[0].cy < 0, 'the ring hole is above the print area');
  // The file grows round the blank; its origin stays the print's top-left.
  const svg = shapeCutSvg(p, 'front', '1', { fromDrawing: true });
  const [, w, h, vb] = header(svg);
  const [vx, vy, vw, vh] = vb.split(' ').map(Number);
  assert.ok(vx < 0 && vy < 0);
  assert.strictEqual(Number(w), vw);
  assert.strictEqual(Number(h), vh);
  assert.match(svg, /<g id="Guide"/);
});

test('shapeFor: the tapered wrap is the fan of fan-files, in the fan box', () => {
  const p = getProduct('uvwraptaper');
  const s = shapeFor(p, 'front', '12oz');
  assert.strictEqual(s.registersWith, 'fan-png');
  assert.strictEqual(s.shapes[0].type, 'path');
  const fan = require('../src/fan-files').fullFan(p.sides[0].fan);
  near(s.trim.widthMm, fan.W, 0.01);
  near(s.trim.heightMm, fan.H, 0.01);
  // Two arcs with the fan's radii.
  const radii = [...s.shapes[0].d.matchAll(/A([\d.]+) /g)].map((m) => Number(m[1]));
  near(radii[0], fan.Ro, 0.01);
  near(radii[1], fan.Ri, 0.01);
  // A stored design side carries the fan too.
  assert.strictEqual(shapeFor(p, { id: 'front', widthIn: 9.963, heightIn: 3.554, bleedIn: 0, fan: p.sides[0].fan }, '12oz').shapes[0].d, s.shapes[0].d);
  // With marks the outline moves by the margin and keeps its radii.
  const moved = shapeCut(s, { marks: true }).paths[0].d;
  assert.match(moved, /^M10\.16 /);
  near(Number(/A([\d.]+) /.exec(moved)[1]), fan.Ro, 0.01);
});

test('shapeFor: a label sheet gets one shape per label when the data defines the grid', () => {
  const base = getProduct('namelabels');
  const grid = { cols: 5, rows: 8, gapXMm: 3, gapYMm: 2, marginXMm: 6, marginYMm: 10 };
  const product = { ...base, sizes: base.sizes.map((z) => (z.id === '40' ? { ...z, cut: { grid } } : z)) };
  const s = shapeFor(product, 'front', '40');
  assert.strictEqual(s.shapes.length, 40);
  assert.strictEqual(s.grid.cols * s.grid.rows, 40);
  near(s.trim.widthMm, 2 * 6 + 5 * 55.12 + 4 * 3, 0.05, 'sheet width');
  near(s.trim.heightMm, 2 * 10 + 8 * 40.11 + 7 * 2, 0.05, 'sheet height');
  assert.strictEqual(s.bleedMm, 0);
  // Row by row, each one pitch from the last, none overlapping.
  near(s.shapes[1].x - s.shapes[0].x, 55.12 + 3, 0.02, 'pitch x');
  near(s.shapes[5].y - s.shapes[0].y, 40.11 + 2, 0.02, 'pitch y');
  near(s.shapes[39].x + s.shapes[39].w, s.trim.widthMm - 6, 0.05, 'last label ends at the margin');
  assert.strictEqual((cutGroup(shapeCutSvg(s)).match(/<rect /g) || []).length, 40);
  // The other size has no grid: one label.
  assert.strictEqual(shapeFor(product, 'front', '80').shapes.length, 1);
  // Holes repeat with their label; explicit numbers replace the drawing's.
  const tags = { ...getProduct('favourtags'), cut: { holes: [{ xMm: 25, yMm: 5, diameterMm: 4 }], grid: { cols: 3, rows: 2, gapXMm: 5, gapYMm: 5 } } };
  const t = shapeFor(tags, 'front', '25');
  assert.strictEqual(t.shapes.length, 6);
  assert.strictEqual(t.holes.length, 6);
  assert.strictEqual(t.holes[0].rx, 2);
});

test('shapeCutSvg: real millimetres, origin at the bleed box, magenta 0.1 mm hairline in "CutContour"', () => {
  const p = getProduct('stickersheet');
  const s = shapeFor(p, 'front', 'A5');
  const svg = shapeCutSvg(s);
  const [, w, h, vb] = header(svg);
  near(Number(w), s.trim.widthMm + 2 * s.bleedMm, 0.01, 'page width = trim + bleed both sides');
  near(Number(h), s.trim.heightMm + 2 * s.bleedMm, 0.01, 'page height');
  assert.strictEqual(vb, `0 0 ${w} ${h}`, 'viewBox in the same mm');
  assert.match(svg, /<g id="CutContour"[^>]* fill="none" stroke="#ff00ff" stroke-width="0\.1"/);
  assert.ok(!/#ff0000/i.test(svg), 'not the laser\'s red');
  assert.ok(!/RegMarks/.test(svg), 'no registration marks unless asked');
  const r = /<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"\/>/.exec(cutGroup(svg));
  near(Number(r[1]), s.bleedMm, 0.01, 'the trim box starts one bleed in');
  near(Number(r[3]), s.trim.widthMm, 0.01);
  // A renderer reads the same physical size: at 72 DPI, 72 px per 25.4 mm.
  return sharp(Buffer.from(svg), { density: 72 }).metadata().then((m) => near(m.width, (Number(w) / 25.4) * 72, 1.5, 'rasterised width'));
});

test('shapeCutSvg: marks add printPdf\'s margin and crop marks at the trim corners', () => {
  const s = shapeFor(getProduct('logostickers'), 'front', '100');
  const plain = shapeCut(s);
  const cut = shapeCut(s, { marks: true });
  const m = 0.4 * 25.4;
  near(cut.widthMm, plain.widthMm + 2 * m, 0.001);
  near(cut.trim.x, m + s.bleedMm, 0.001);
  assert.strictEqual(cut.marks.length, 8);
  const svg = cutSvg(cut);
  assert.match(svg, /<g id="RegMarks"/);
  // No mark touches the bleed box.
  for (const [x0, y0, x1, y1] of cut.marks) {
    for (const [x, y] of [[x0, y0], [x1, y1]]) {
      const inside = x > m && x < cut.widthMm - m && y > m && y < cut.heightMm - m;
      assert.ok(!inside, 'marks stay in the margin');
    }
  }
});

// ---------- The artwork contour ----------
test('contourCut: a square is cut 2 mm out, with round corners and few nodes', async () => {
  // Trim 60 × 60 mm with 2 mm bleed: the page is 64 × 64. A 20 mm square at 22..42 on the page.
  // (304.8 DPI is the tracer's 12 px per mm: the square's edges fall on pixel edges, so the numbers are exact.)
  const png = await art(64, 64, '<rect x="22" y="22" width="20" height="20" fill="#000"/>', 304.8);
  const cut = await contourCut(png, { widthMm: 60, heightMm: 60, bleedMm: 2 });
  assert.strictEqual(cut.paths.length, 1);
  assert.strictEqual(cut.stats.islands, 1);
  near(cut.widthMm, 64, 0.001, 'page width');
  assert.deepStrictEqual(cut.trim, { x: 2, y: 2, w: 60, h: 60 });
  const pts = pointsOf(cut);
  const box = [22, 22, 42, 42];
  let min = Infinity;
  let max = 0;
  for (const p of pts) { const d = toRect(p, box); min = Math.min(min, d); max = Math.max(max, d); }
  assert.ok(min > 1.85 && max < 2.15, `2 mm from the square all round (± 0.15), got ${min.toFixed(3)} .. ${max.toFixed(3)}`);
  const mean = pts.reduce((sum, p) => sum + toRect(p, box), 0) / pts.length;
  near(mean, 2, 0.05, 'mean distance');
  // Round joins: the outline's corner is 2 mm from the square's corner, not 2.83.
  const corner = pts.reduce((best, p) => Math.max(best, Math.hypot(p[0] - 42, p[1] - 42) * (p[0] > 42 && p[1] > 42 ? 1 : 0)), 0);
  near(corner, 2, 0.15, 'round join');
  // Extent: 20 + 2 × 2.
  const xs = pts.map((p) => p[0]);
  near(Math.max(...xs) - Math.min(...xs), 24, 0.2, 'width of the outline');
  // A cutter can follow it: a handful of nodes, no pixel stairs.
  assert.ok(cut.stats.nodes >= 8 && cut.stats.nodes <= 40, `nodes: ${cut.stats.nodes}`);
  assert.ok(cut.stats.minSegmentMm >= 0.3, `shortest segment ${cut.stats.minSegmentMm} mm`);
  assert.match(cut.paths[0].d, /C/, 'curves');

  // Another border.
  const wide = await contourCut(png, { widthMm: 60, heightMm: 60, bleedMm: 2, offsetMm: 4 });
  for (const p of pointsOf(wide)) { const d = toRect(p, box); assert.ok(d > 3.85 && d < 4.15, `4 mm border, got ${d.toFixed(3)}`); }
});

test('contourCut: a circle stays a smooth circle', async () => {
  const png = await art(80, 80, '<circle cx="40" cy="40" r="20" fill="#f00"/>');
  const cut = await contourCut(png, { widthMm: 80, heightMm: 80 });
  const pts = pointsOf(cut);
  for (const p of pts) near(Math.hypot(p[0] - 40, p[1] - 40), 22, 0.12, 'radius 20 + 2');
  assert.ok(cut.stats.nodes <= 24, `nodes: ${cut.stats.nodes}`);
  // No stairs: the direction never turns sharply between neighbouring samples.
  const ring = flattenPath(cut.paths[0].d, 0.5)[0];
  let worst = 0;
  for (let i = 2; i < ring.length; i++) {
    const a = Math.atan2(ring[i - 1][1] - ring[i - 2][1], ring[i - 1][0] - ring[i - 2][0]);
    const b = Math.atan2(ring[i][1] - ring[i - 1][1], ring[i][0] - ring[i - 1][0]);
    let turn = Math.abs(b - a);
    if (turn > Math.PI) turn = 2 * Math.PI - turn;
    if (Math.hypot(ring[i][0] - ring[i - 1][0], ring[i][1] - ring[i - 1][1]) > 0.2 && Math.hypot(ring[i - 1][0] - ring[i - 2][0], ring[i - 1][1] - ring[i - 2][1]) > 0.2) worst = Math.max(worst, turn);
  }
  assert.ok(worst < 0.2, `sharpest turn between 0.5 mm steps: ${worst.toFixed(3)} rad`);
});

test('contourCut: close shapes merge into one outline, far ones stay separate', async () => {
  // Two 15 mm squares 3 mm apart (less than 2 × 2 mm), and a third 12 mm away.
  const png = await art(100, 50, '<rect x="10" y="15" width="15" height="15" fill="#000"/><rect x="28" y="15" width="15" height="15" fill="#000"/><rect x="55" y="15" width="15" height="15" fill="#000"/>');
  const cut = await contourCut(png, { widthMm: 100, heightMm: 50 });
  assert.strictEqual(cut.paths.length, 2, 'the close pair is one piece');
  const boxes = cut.paths.map((p) => { const xs = flattenPath(p.d)[0].map((q) => q[0]); return [Math.min(...xs), Math.max(...xs)]; }).sort((a, b) => a[0] - b[0]);
  near(boxes[0][0], 8, 0.15); near(boxes[0][1], 45, 0.15);
  near(boxes[1][0], 53, 0.15); near(boxes[1][1], 72, 0.15);
  // With a 1 mm border the pair is 3 mm apart with 2 × (1 + 0.5) = 3 mm of border and fillet: on the limit; at
  // 0.5 mm they are clearly apart.
  const tight = await contourCut(png, { widthMm: 100, heightMm: 50, offsetMm: 0.5 });
  assert.strictEqual(tight.paths.length, 3);
});

test('contourCut: specks are dropped, real small artwork is kept', async () => {
  const body = '<rect x="10" y="10" width="20" height="20" fill="#000"/><circle cx="50" cy="20" r="0.3" fill="#000"/><rect x="60" y="30" width="0.4" height="0.4" fill="#000"/><circle cx="50" cy="45" r="1.5" fill="#000"/>';
  const png = await art(80, 60, body);
  const cut = await contourCut(png, { widthMm: 80, heightMm: 60 });
  assert.strictEqual(cut.stats.droppedSpecks, 2);
  assert.strictEqual(cut.paths.length, 2, 'the square and the 3 mm dot');
  const all = await contourCut(png, { widthMm: 80, heightMm: 60, minIslandMm: 0 });
  assert.strictEqual(all.paths.length, 4);
  // Nothing drawn: no cut.
  const empty = await contourCut(await art(40, 40, ''), { widthMm: 40, heightMm: 40 });
  assert.strictEqual(empty.paths.length, 0);
  assert.match(cutSvg(empty), /<g id="CutContour"/);
});

test('contourCut: the outline never leaves the trim box', async () => {
  // Artwork into the bleed on two sides and near a corner; trim 50 × 40 with 2 mm bleed.
  const body = '<circle cx="3" cy="20" r="8" fill="#00f"/><rect x="30" y="-2" width="12" height="9" fill="#0a0"/><circle cx="50" cy="40" r="5" fill="#f0f"/><circle cx="27" cy="24" r="4" fill="#fa0"/>';
  const png = await art(54, 44, body);
  for (const opts of [{}, { smooth: false }, { offsetMm: 5 }, { insetMm: 1 }]) {
    const cut = await contourCut(png, { widthMm: 50, heightMm: 40, bleedMm: 2, ...opts });
    const inset = opts.insetMm || 0;
    assert.ok(cut.paths.length >= 1);
    for (const p of cut.paths) {
      // Curves stay inside when their control points do; check both the numbers written and the sampled curve.
      const nums = [...p.d.matchAll(/-?\d+(?:\.\d+)?/g)].map(Number);
      const pts = flattenPath(p.d, 0.05).flat();
      for (let i = 0; i < nums.length; i += 2) pts.push([nums[i], nums[i + 1]]);
      for (const [x, y] of pts) {
        assert.ok(x >= 2 + inset - 1e-6 && x <= 52 - inset + 1e-6 && y >= 2 + inset - 1e-6 && y <= 42 - inset + 1e-6, `${JSON.stringify(opts)}: (${x}, ${y}) is outside the trim box`);
      }
    }
  }
  // Along the edge the outline is one straight line on the trim line itself.
  const cut = await contourCut(png, { widthMm: 50, heightMm: 40, bleedMm: 2 });
  const left = cut.paths.map((p) => flattenPath(p.d)[0]).find((ring) => ring.some((q) => q[0] === 2));
  assert.ok(left.filter((q) => q[0] === 2).length >= 2, 'a run on the left trim line');
  // An opaque print (no transparency) is the trim box.
  const solid = await sharp({ create: { width: 300, height: 200, channels: 3, background: '#336699' } }).png().toBuffer();
  const full = await contourCut(solid, { widthMm: 30, heightMm: 20 });
  assert.strictEqual(full.paths.length, 1);
  assert.deepStrictEqual(flattenPath(full.paths[0].d)[0].slice(0, 4).map((q) => q.join(',')).sort(), ['0,0', '0,20', '30,0', '30,20']);
  assert.ok(!/C/.test(full.paths[0].d), 'four straight lines');
});

test('contourCut: a busy sheet keeps a reasonable node count; holes only on request', async () => {
  const body = '<polygon points="40,10 46,28 66,29 50,41 56,60 40,49 24,60 30,41 14,29 34,28" fill="#fc0"/>'
    + '<text x="70" y="45" font-family="DejaVu Sans, Arial, sans-serif" font-weight="bold" font-size="20">Hey</text>'
    + '<circle cx="45" cy="95" r="16" fill="none" stroke="#077" stroke-width="5"/>';
  const png = await art(130, 120, body);
  const cut = await contourCut(png, { widthMm: 130, heightMm: 120 });
  assert.strictEqual(cut.paths.length, 3, 'the star, the word (one piece) and the ring');
  assert.ok(cut.stats.nodes <= 200, `nodes: ${cut.stats.nodes}`);
  assert.ok(cut.stats.nodes / cut.stats.lengthMm < 0.5, 'fewer than one node per 2 mm of cut');
  assert.ok(cut.stats.minSegmentMm >= 0.2, `shortest segment ${cut.stats.minSegmentMm} mm`);
  assert.ok(cut.paths.every((p) => (p.d.match(/M/g) || []).length === 1), 'outer outlines only');
  const holes = await contourCut(png, { widthMm: 130, heightMm: 120, holes: true });
  assert.ok(holes.paths.some((p) => (p.d.match(/M/g) || []).length === 2), 'the ring\'s opening is cut too');
  // The polygon version has no curves and is still not a pixel staircase.
  const poly = await contourCut(png, { widthMm: 130, heightMm: 120, smooth: false });
  assert.ok(poly.paths.every((p) => !/C/.test(p.d)));
  assert.ok(poly.stats.nodes < 600, `polygon nodes: ${poly.stats.nodes}`);
});

test('contourCutSvg: same coordinates as the shape file, and rasterises onto the artwork', async () => {
  const p = getProduct('stickersheet');
  const s = shapeFor(p, 'front', 'A5');
  const pageW = s.trim.widthMm + 2 * s.bleedMm;
  const pageH = s.trim.heightMm + 2 * s.bleedMm;
  const png = await art(pageW, pageH, '<circle cx="50" cy="60" r="15" fill="#e33"/>', 150);
  const svg = await contourCutSvg(png, { widthMm: s.trim.widthMm, heightMm: s.trim.heightMm, bleedMm: s.bleedMm });
  assert.strictEqual(header(svg)[0], header(shapeCutSvg(s))[0], 'the two files share width, height and viewBox');
  assert.match(svg, /<g id="CutContour"[^>]* stroke="#ff00ff" stroke-width="0\.1"/);
  const d = / d="([^"]+)"/.exec(cutGroup(svg))[1];
  for (const q of flattenPath(d, 0.05)[0]) near(Math.hypot(q[0] - 50, q[1] - 60), 17, 0.15, 'the cut is 2 mm round the circle, in page mm');
  // With marks everything moves by the margin.
  const marked = await contourCut(png, { widthMm: s.trim.widthMm, heightMm: s.trim.heightMm, bleedMm: s.bleedMm, marks: true });
  const m = 0.4 * 25.4;
  for (const q of flattenPath(marked.paths[0].d, 0.05)[0]) near(Math.hypot(q[0] - 50 - m, q[1] - 60 - m), 17, 0.15, 'moved by the margin');
  await assert.rejects(() => contourCut(png, {}), /widthMm/);
});

// ---------- PDF ----------
test('cutPdf: true size, the path in a spot colour named CutContour, trim and bleed boxes', async () => {
  const s = shapeFor(getProduct('logostickers'), 'front', '100');
  const pdf = (await shapeCutPdf(s)).toString('latin1');
  assert.match(pdf, /\[\/Separation \/CutContour \/DeviceCMYK/);
  assert.match(pdf, /\/C1 \[0 1 0 0\]/, '100 % magenta as the alternate');
  const pt = (mm) => (mm * 72) / 25.4;
  const page = pt(s.trim.widthMm + 2 * s.bleedMm);
  const media = /\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/.exec(pdf);
  near(Number(media[1]), page, 0.01, 'page width in points');
  const trim = /\/TrimBox \[([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+)\]/.exec(pdf).slice(1).map(Number);
  near(trim[0], pt(s.bleedMm), 0.01);
  near(trim[2] - trim[0], pt(s.trim.widthMm), 0.01);
  assert.match(pdf, /\/BleedBox \[0 0 /);
  // A contour, with the artwork under it.
  const png = await art(40, 40, '<circle cx="20" cy="20" r="8" fill="#e33"/>', 150);
  const both = await cutPdf(await contourCut(png, { widthMm: 40, heightMm: 40 }), { artwork: png });
  const text = both.toString('latin1');
  assert.match(text, /\/Separation \/CutContour/);
  assert.match(text, /\/Subtype \/Image/);
  assert.ok(both.length > 1000);
});

test('cutFormatsFor leaves out the shape cut where the shape is not in the data (keychain)', () => {
  assert.strictEqual(shapeFor(getProduct('keychain'), getProduct('keychain').sides[0], getProduct('keychain').sizes[0].id).defined, false);
  assert.ok(!cutFormatsFor(getProduct('keychain')).includes('cut-shape-svg'));
  for (const id of Object.keys(CUT_PRODUCTS).filter((x) => x !== 'keychain')) assert.ok(cutFormatsFor(getProduct(id)).includes('cut-shape-svg'), id);
});

test('cutFormatsFor: the shape for every cut product, the contour for sticker sheets and UV DTF', () => {
  assert.deepStrictEqual(cutFormatsFor(getProduct('stickersheet')), ['cut-shape-svg', 'cut-contour-svg']);
  assert.deepStrictEqual(cutFormatsFor(getProduct('uvdtf')), ['cut-shape-svg', 'cut-contour-svg']);
  assert.deepStrictEqual(cutFormatsFor(getProduct('uvwraptaper')), ['cut-shape-svg', 'cut-contour-svg']);
  assert.deepStrictEqual(cutFormatsFor(getProduct('logostickers')), ['cut-shape-svg']);
  assert.deepStrictEqual(cutFormatsFor(getProduct('keychain')), [], 'its blank is not in the data');
  assert.deepStrictEqual(cutFormatsFor(getProduct('mug')), []);
  for (const id of Object.keys(CUT_PRODUCTS)) assert.ok(getProduct(id), `${id} is a product`);
});
