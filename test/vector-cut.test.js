'use strict';
// Laser / CNC files rebuilt from vectors (issue #352): roles, fit, text outlines, cut checks, exporters.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fontkit = require('fontkit');
const vc = require('../src/vector-cut');

const FONTS = path.join(__dirname, '..', 'src', 'book-fonts');
const arabic = fontkit.openSync(path.join(FONTS, 'cairo-arabic-700-normal.ttf'));
const latin = fontkit.openSync(path.join(FONTS, 'cairo-latin-400-normal.ttf'));

// ---- small fixtures ----
const K = 0.5522847498;
function circle(cx, cy, r) {
  const k = r * K;
  return [
    ['M', cx + r, cy],
    ['C', cx + r, cy + k, cx + k, cy + r, cx, cy + r],
    ['C', cx - k, cy + r, cx - r, cy + k, cx - r, cy],
    ['C', cx - r, cy - k, cx - k, cy - r, cx, cy - r],
    ['C', cx + k, cy - r, cx + r, cy - k, cx + r, cy],
    ['Z'],
  ];
}
function rect(x, y, w, h) {
  return [['M', x, y], ['L', x + w, y], ['L', x + w, y + h], ['L', x, y + h], ['Z']];
}
const item = (id, d, stroke, fill = null, extra = {}) =>
  ({ id, d, stroke, fill, strokeWidth: 0.1, layer: 'a', closed: true, ...extra });
const model = (width, height, items) => ({ width, height, items, texts: [] });

function bbox(d) {
  const xs = [], ys = [];
  for (const c of d) for (let i = 1; i < c.length; i += 2) { xs.push(c[i]); ys.push(c[i + 1]); }
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
}
function subpaths(d) {
  const out = [];
  for (const c of d) { if (c[0] === 'M') out.push([]); out[out.length - 1].push(c); }
  return out;
}

// ---- roles ----
test('colourRoles: Management defaults', () => {
  const m = model(100, 100, [
    item('a', rect(0, 0, 10, 10), '#ff0000'),
    item('b', rect(0, 0, 10, 10), '#E02020'),
    item('c', rect(0, 0, 10, 10), '#0000ff'),
    item('d', rect(0, 0, 10, 10), null, '#000000'),
    item('e', rect(0, 0, 10, 10), '#00ff00'),
    item('f', rect(0, 0, 10, 10), '#000000'),
  ]);
  const roles = vc.colourRoles(m);
  const by = Object.fromEntries(roles.map((r) => [r.key, r.role]));
  assert.equal(by['stroke:#ff0000'], 'cut');
  assert.equal(by['stroke:#e02020'], 'cut');
  assert.equal(by['stroke:#0000ff'], 'score');
  assert.equal(by['fill:#000000'], 'engrave');
  assert.equal(by['stroke:#000000'], 'engrave');
  assert.equal(by['stroke:#00ff00'], 'unknown');
  assert.deepEqual(roles.map((r) => r.role), ['cut', 'cut', 'engrave', 'engrave', 'score', 'unknown']);
  const red = roles.find((r) => r.key === 'stroke:#ff0000');
  assert.deepEqual([red.colour, red.kind, red.count], ['#ff0000', 'stroke', 1]);
});

test('applyRoles: roleMap overrides the defaults', () => {
  const m = model(100, 100, [
    item('a', rect(0, 0, 10, 10), '#00ff00'),
    item('b', rect(0, 0, 10, 10), '#ff0000'),
    item('c', rect(0, 0, 10, 10), null, '#333333'),
  ]);
  const out = vc.applyRoles(m, { 'stroke:#00ff00': 'cut', 'stroke:#ff0000': 'skip' });
  assert.deepEqual(out.items.map((i) => i.role), ['cut', 'skip', 'engrave']);
  assert.equal(m.items[0].role, undefined, 'original untouched');
});

// ---- size ----
test('fitToArea and transformModel', () => {
  const m = model(400, 200, [item('a', rect(0, 0, 400, 200), '#ff0000')]);
  const fit = vc.fitToArea(m, { w: 300, h: 150 });
  assert.equal(fit.scale, 0.75);
  assert.equal(fit.changed, true);
  assert.deepEqual([fit.dx, fit.dy], [0, 0]);
  assert.deepEqual(fit.to, { w: 300, h: 150 });
  assert.equal(vc.fitToArea(m, { w: 400, h: 200 }).changed, false);
  assert.equal(vc.fitToArea(m, { w: 401, h: 200.5 }).changed, false); // 0.25 % is not a change

  const centred = vc.fitToArea(m, { w: 300, h: 300 });
  assert.equal(centred.dy, 75);
  const t = vc.transformModel(m, centred);
  assert.equal(t.width, 300);
  assert.equal(t.height, 300);
  assert.deepEqual(bbox(t.items[0].d), { x0: 0, x1: 300, y0: 75, y1: 225 });
});

// ---- text outlines ----
test('outlineText: Latin "Ahmed" gives paths on the baseline, anchors work', () => {
  const d = vc.outlineText({ text: 'Ahmed', size: 10, x: 20, y: 30, anchor: 'start', font: latin });
  assert.ok(d.length > 10);
  assert.equal(d[0][0], 'M');
  const b = bbox(d);
  assert.ok(b.x0 >= 20 && b.x0 < 21, 'starts at x');
  assert.ok(b.y1 <= 30.2 && b.y0 < 24, 'sits on the baseline, y down');
  const end = bbox(vc.outlineText({ text: 'Ahmed', size: 10, x: 20, y: 30, anchor: 'end', font: latin }));
  assert.ok(end.x1 <= 20 && end.x1 > 19, 'end anchor ends at x');
});

test('outlineText: Arabic "أحمد" is shaped (joined forms), right to left', () => {
  const word = 'أحمد';
  const run = arabic.layout(word, [], 'arab', undefined, 'rtl');
  const isolated = [...word].map((ch) => arabic.glyphForCodePoint(ch.codePointAt(0)).id);
  const joined = run.glyphs.map((g) => g.id);
  assert.notDeepEqual([...joined].reverse(), isolated, 'fontkit picked joined forms');

  const d = vc.outlineText({ text: word, size: 10, x: 100, y: 50, anchor: 'start', font: arabic });
  assert.ok(d.length > 10);
  const b = bbox(d);
  assert.ok(b.x1 <= 100.01 && b.x1 > 98, 'rtl start = right edge');
  // The same letters outlined one by one (isolated) give a different outline
  const sep = [...word].map((ch) => vc.pathData(vc.outlineText({ text: ch, size: 10, font: arabic }))).join(' ');
  assert.notEqual(vc.pathData(vc.outlineText({ text: word, size: 10, font: arabic })), sep);
});

test('outlineText: mixed Arabic + Latin, runs ordered right to left', () => {
  const d = vc.outlineText({ text: 'أحمد Ahmed', size: 10, x: 10, y: 50, anchor: 'end', fonts: [latin, arabic] });
  const alone = vc.outlineText({ text: 'Ahmed', size: 10, x: 10, y: 50, font: latin });
  // In an rtl line the Latin word is on the left: the first glyph drawn is its "A"
  assert.deepEqual(subpaths(d)[0], subpaths(alone)[0]);
  const ar = bbox(vc.outlineText({ text: 'أحمد', size: 10, font: arabic }));
  assert.ok(bbox(d).x1 > bbox(alone).x1 + (ar.x1 - ar.x0), 'Arabic sits to the right');
});

test('removeOverlaps: overlapping contours become one outline', () => {
  const d = vc.removeOverlaps([...rect(0, 0, 10, 10), ...rect(5, 5, 10, 10), ...rect(1, 1, 2, 2), ...circle(30, 5, 3)]);
  const subs = subpaths(d);
  assert.equal(subs.length, 2, 'two squares merged, the small one inside dropped, the circle kept');
  const merged = subs.find((s) => s.every((c) => c[0] !== 'C'));
  assert.equal(merged.filter((c) => c[0] !== 'Z').length, 8);
  assert.ok(subs.some((s) => s.some((c) => c[0] === 'C')), 'a contour that touches nothing keeps its curves');
});

test('outlineText: Arabic overlaps merged, cut-out word bridges to one piece', async () => {
  const raw = vc.outlineText({ text: 'أحمد هو', size: 30, x: 100, y: 45, anchor: 'middle', font: arabic, merge: false });
  const d = vc.outlineText({ text: 'أحمد هو', size: 30, x: 100, y: 45, anchor: 'middle', font: arabic });
  assert.ok(subpaths(d).length < subpaths(raw).length, 'overlapping glyph parts merged');
  const m = model(200, 60, [item('plate', rect(0, 0, 200, 60), '#ff0000'), item('word', d, '#ff0000')]);
  const r = await vc.cutChecks(m, { onePiece: true });
  assert.ok(r.islands.length >= 1, 'the counter of ه is an island');
  assert.ok(r.islands.every((i) => i.itemId === 'word' && i.letterOf === 'word'));
  const again = await vc.cutChecks(r.bridged, { onePiece: true });
  assert.equal(again.pieces, 1);
  assert.deepEqual(again.warnings, []);
});

// ---- cut checks ----
test('cutChecks: a ring is one piece with a hole', async () => {
  const m = model(60, 60, [item('outer', circle(30, 30, 20), '#ff0000'), item('inner', circle(30, 30, 10), '#ff0000')]);
  const r = await vc.cutChecks(m, { onePiece: true });
  assert.equal(r.pieces, 1);
  assert.deepEqual(r.islands, []);
  assert.deepEqual(r.warnings, []);
});

test('cutChecks: an O cut out inside a frame falls out, bridging keeps it', async () => {
  const frame = item('frame', [...rect(0, 0, 100, 60), ...rect(10, 10, 80, 40)], '#ff0000');
  const O = item('O', [...circle(50, 30, 15), ...circle(50, 30, 8)], '#ff0000');
  const m = model(100, 60, [frame, O]);
  const r = await vc.cutChecks(m, { onePiece: true, bridgeMm: 0.8 });
  assert.equal(r.pieces, 2);
  assert.equal(r.islands.length, 1);
  assert.equal(r.islands[0].itemId, 'O');
  assert.equal(r.islands[0].letterOf, 'frame');
  assert.ok(r.warnings.some((w) => w.code === 'fallsApart' && w.pieces === 2));
  assert.ok(r.warnings.some((w) => w.code === 'islandsBridged' && w.count === 1));

  // the O's outer contour is now 2 open pieces with gaps of about 0.8 mm; its counter is untouched
  const bo = r.bridged.items.find((i) => i.id === 'O');
  const subs = subpaths(bo.d);
  assert.equal(subs.length, 3);
  const open = subs.filter((s) => s[s.length - 1][0] !== 'Z');
  assert.equal(open.length, 2);
  const ends = open.map((s) => ({ a: s[0].slice(1), b: s[s.length - 1].slice(1) }));
  const gap1 = Math.hypot(ends[0].b[0] - ends[1].a[0], ends[0].b[1] - ends[1].a[1]);
  const gap2 = Math.hypot(ends[1].b[0] - ends[0].a[0], ends[1].b[1] - ends[0].a[1]);
  for (const gap of [gap1, gap2]) assert.ok(Math.abs(gap - 0.8) < 0.05, `gap ${gap}`);
  // joining lines up to the frame were added, and the bridged design is one piece
  assert.ok(r.bridged.items.find((i) => i.id === 'O-bridges'));
  const again = await vc.cutChecks(r.bridged, { onePiece: true });
  assert.equal(again.pieces, 1);
  assert.equal(again.islands.length, 0);
  assert.ok(!again.warnings.some((w) => w.code === 'fallsApart'));
});

test('cutChecks: a 0.15 mm strip between two cuts is too thin', async () => {
  const thin = model(40, 20, [
    item('plate', rect(0, 0, 40, 20), '#ff0000'),
    item('h1', rect(5, 5, 14.925, 10), '#ff0000'),
    item('h2', rect(20.075, 5, 14.925, 10), '#ff0000'),
  ]);
  const r = await vc.cutChecks(thin, {});
  const w = r.warnings.find((x) => x.code === 'thinLines');
  assert.ok(w, 'thinLines warning');
  assert.ok(r.thin.length >= 1);
  const spot = r.thin[0];
  assert.ok(Math.abs(spot.x - 20) < 0.5 && Math.abs(spot.y - 10) < 1, JSON.stringify(spot));
  assert.ok(spot.w < 0.3);

  const ok = model(40, 20, [
    item('plate', rect(0, 0, 40, 20), '#ff0000'),
    item('h1', rect(5, 5, 14, 10), '#ff0000'),
    item('h2', rect(21, 5, 14, 10), '#ff0000'),
  ]);
  const r2 = await vc.cutChecks(ok, {});
  assert.deepEqual(r2.thin, []);
  assert.deepEqual(r2.warnings, []);
});

test('cutChecks: a thin engraved fill is found too, and a big design stays quick', async () => {
  const m = model(40, 20, [item('bar', rect(5, 5, 0.1, 10), null, '#000000'), item('box', rect(10, 5, 10, 10), null, '#000000')]);
  const r = await vc.cutChecks(m, {});
  assert.equal(r.thin.length, 1);
  assert.equal(r.thin[0].kind, 'engrave');

  const items = [item('plate', rect(0, 0, 300, 150), '#ff0000')];
  for (let i = 0; i < 20; i++) items.push(item('c' + i, circle(15 + i * 14, 75, 5), '#ff0000'));
  const t0 = Date.now();
  await vc.cutChecks(model(300, 150, items), { onePiece: true });
  assert.ok(Date.now() - t0 < 5000, `took ${Date.now() - t0} ms`);
});

// ---- exporters ----
const exportModel = () => vc.applyRoles(model(40, 20, [
  item('plate', rect(0, 0, 40, 20), '#ff0000'),
  item('hole', circle(10, 10, 3), '#ff0000'),
  item('logo', rect(20, 5, 10, 10), null, '#000000'),
  item('fold', [['M', 35, 0], ['L', 35, 20]], '#0000ff', null, { closed: false }),
  item('guide', rect(1, 1, 2, 2), '#00ff00'),
]));

test('toLightBurnSvg: three groups, mm size', () => {
  const svg = vc.toLightBurnSvg(exportModel());
  assert.match(svg, /width="40mm" height="20mm" viewBox="0 0 40 20"/);
  for (const id of ['cut', 'engrave', 'score']) assert.match(svg, new RegExp(`<g id="${id}"`));
  assert.match(svg, /<g id="cut"[^>]*stroke="#FF0000"[^>]*stroke-width="0.1"/);
  assert.match(svg, /1 item\(s\) left out/);
  assert.equal((svg.match(/<path /g) || []).length, 4);
});

// tiny DXF reader: list of entities { type, layer, flags, vertices }
function readDxf(text) {
  const lines = text.split(/\r?\n/);
  const pairs = [];
  for (let i = 0; i + 1 < lines.length; i += 2) pairs.push([+lines[i].trim(), lines[i + 1].trim()]);
  const layers = [], polys = [];
  let cur = null, section = null, entity = null;
  for (const [code, val] of pairs) {
    if (code === 2 && entity === 'SECTION') section = val;
    if (code === 0) {
      entity = val;
      if (val === 'POLYLINE') { cur = { flags: 0, vertices: [] }; polys.push(cur); }
      if (val === 'VERTEX') cur.vertices.push({});
    }
    if (section === 'TABLES' && entity === 'LAYER' && code === 2) layers.push(val);
    if (section === 'ENTITIES' && cur) {
      if (entity === 'POLYLINE' && code === 8) cur.layer = val;
      if (entity === 'POLYLINE' && code === 70) cur.flags = +val;
      if (entity === 'VERTEX' && code === 10) cur.vertices[cur.vertices.length - 1].x = +val;
      if (entity === 'VERTEX' && code === 20) cur.vertices[cur.vertices.length - 1].y = +val;
    }
  }
  return { layers, polys };
}

test('toDxf: R12 with layers and every vertex, y flipped', () => {
  const m = exportModel();
  const dxf = vc.toDxf(m);
  assert.match(dxf, /\$INSUNITS\r\n 70\r\n4\r\n/);
  const { layers, polys } = readDxf(dxf);
  assert.deepEqual(layers, ['CUT', 'ENGRAVE', 'SCORE']);
  let expected = 0;
  for (const it of m.items.filter((i) => ['cut', 'engrave', 'score'].includes(i.role))) {
    for (const p of vc.flattenPath(it.d, 0.05, it.closed)) expected += p.pts.length;
  }
  assert.equal(polys.reduce((s, p) => s + p.vertices.length, 0), expected);
  assert.equal(polys.length, 4);
  const plate = polys[0];
  assert.equal(plate.layer, 'CUT');
  assert.equal(plate.flags, 1);
  assert.deepEqual(plate.vertices.map((v) => [v.x, v.y]), [[0, 20], [40, 20], [40, 0], [0, 0]]);
  const fold = polys.find((p) => p.layer === 'SCORE');
  assert.equal(fold.flags, 0);
  assert.equal(dxf.match(/\r\nVERTEX\r\n/g).length, expected);
});

test('toPdf: vector page exactly W × H mm', async () => {
  const buf = await vc.toPdf(exportModel());
  assert.equal(buf.subarray(0, 4).toString(), '%PDF');
  const m = /\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/.exec(buf.toString('latin1'));
  assert.ok(m, 'MediaBox');
  assert.ok(Math.abs(+m[1] - (40 * 72) / 25.4) < 0.1);
  assert.ok(Math.abs(+m[2] - (20 * 72) / 25.4) < 0.1);
  assert.doesNotMatch(buf.toString('latin1'), /\/Subtype \/Image/);
});
