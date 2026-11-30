'use strict';

/**
 * Laser production files (CO2 engraving and cutting), made from the print PNG
 * the editor uploads for each side. In that PNG only alpha matters: it is where
 * and how strongly the laser fires; the ink colour is just the on-screen look.
 *
 *   engravePng  black-on-white bitmap at the laser's DPI (LightBurn image layer)
 *   cutSvg      red hairline cut paths in mm (the design's outline and/or the board)
 *   laserSvg    both in one file, ready to open in LightBurn
 *   cutReport   how many pieces a cut makes and how small the smallest is
 *   hasCutLines whether a product's laser settings give any cut line at all (an engraving with `cut: null`
 *               gives none: its cut file would be empty, so it is not offered)
 *
 * Multi-layer wall art (docs/multilayer-plan.md): layerCutSvg (one LightBurn file per layer),
 * layerReport (pieces, thin parts, floating pieces of one layer) and assemblyPdf (the A4 sheet
 * for the workshop, Arabic and English).
 */
const sharp = require('sharp');
const { trace, pathData } = require('../public/js/trace.js');

sharp.cache(false); // big, one-off images

const MM_PER_IN = 25.4;
const EDITOR_DPI = 300; // print PNGs are made at ~300 DPI when they carry no density
const CUT_PX_PER_MM = 12; // trace resolution: 0.08 mm per pixel is finer than the kerf
const CUT_MAX_PX = 4000;
const CUT_MIN_AREA_MM2 = 0.25; // smaller bits are antialiasing dust, not pieces
const BOARD_RADIUS_MM = 4; // corners of the puzzle board
const LIMIT = { limitInputPixels: 80e6 };

/** Physical size of the print in mm: the caller's numbers win, then the PNG's density, then the editor's 300 DPI. */
async function sizeMm(buf, { widthMm, heightMm } = {}) {
  const m = await sharp(buf, LIMIT).metadata();
  const dpi = m.density && m.density > 1 ? m.density : EDITOR_DPI;
  const w = widthMm > 0 ? widthMm : (m.width / dpi) * MM_PER_IN;
  const h = heightMm > 0 ? heightMm : (w * m.height) / m.width;
  return { widthMm: w, heightMm: h, meta: m };
}

/**
 * Laser strength per pixel (0 = off, 255 = full) at w × h. Normally the alpha
 * channel; an image without alpha is taken as dark-on-light artwork instead.
 */
async function strength(buf, meta, w, h, region = null) {
  let img = sharp(buf, LIMIT);
  if (region) img = img.extract(region); // a panel of a set: crop first, then scale
  img = meta.hasAlpha ? img.ensureAlpha().extractChannel('alpha') : img.greyscale().negate({ alpha: false });
  const { data } = await img.resize(w, h, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
  // Some inputs come back with more than one channel; keep the first.
  if (data.length === w * h) return data;
  const ch = data.length / (w * h);
  const out = new Uint8Array(w * h);
  for (let i = 0; i < out.length; i++) out[i] = data[i * ch];
  return out;
}

/** True where any pixel within `r` (square window) passes `test`: a cheap separable dilation. */
function near(src, w, h, r, test) {
  const rows = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    let last = -1e9;
    const o = y * w;
    for (let x = 0; x < w; x++) { if (test(src[o + x])) last = x; if (x - last <= r) rows[o + x] = 1; }
    last = 1e9;
    for (let x = w - 1; x >= 0; x--) { if (test(src[o + x])) last = x; if (last - x <= r) rows[o + x] = 1; }
  }
  const out = new Uint8Array(w * h);
  for (let x = 0; x < w; x++) {
    let last = -1e9;
    for (let y = 0; y < h; y++) { if (rows[y * w + x]) last = y; if (y - last <= r) out[y * w + x] = 1; }
    last = 1e9;
    for (let y = h - 1; y >= 0; y--) { if (rows[y * w + x]) last = y; if (last - y <= r) out[y * w + x] = 1; }
  }
  return out;
}

const SOLID = 245;
const CLEAR = 10;

/**
 * 1-bit engraving: solid stays solid, antialiased edges are cut cleanly at 50%,
 * and real in-between tones (photos, soft shadows) are Floyd–Steinberg dithered.
 * An edge pixel is a partial one that sits between solid and clear within 2 px;
 * dithering those would fray the outline of every letter.
 */
function dither(a, w, h) {
  const nearSolid = near(a, w, h, 2, (v) => v >= SOLID);
  const nearClear = near(a, w, h, 2, (v) => v <= CLEAR);
  const out = new Uint8Array(w * h).fill(255);
  let err = new Float32Array(w + 2);
  let next = new Float32Array(w + 2);
  for (let y = 0; y < h; y++) {
    // Serpentine order avoids the diagonal "worms" of one-way scanning.
    const ltr = (y & 1) === 0;
    for (let k = 0; k < w; k++) {
      const x = ltr ? k : w - 1 - k;
      const i = y * w + x;
      const v = a[i];
      if (v >= SOLID || v <= CLEAR || (nearSolid[i] && nearClear[i])) {
        if (v >= 128) out[i] = 0;
        continue; // fixed pixels neither take nor pass on error
      }
      const want = v + err[x + 1];
      const fire = want >= 128;
      if (fire) out[i] = 0;
      const e = want - (fire ? 255 : 0);
      const s = ltr ? 1 : -1;
      err[x + 1 + s] += (e * 7) / 16;
      next[x + 1 - s] += (e * 3) / 16;
      next[x + 1] += (e * 5) / 16;
      next[x + 1 + s] += e / 16;
    }
    [err, next] = [next, err];
    next.fill(0);
  }
  return out;
}

/** Engraving bitmap for LightBurn: black = fire, white = off, at `dpi`, same physical size as the print. */
async function engravePng(buf, { widthMm, heightMm, dpi = 254 } = {}) {
  const size = await sizeMm(buf, { widthMm, heightMm });
  const w = Math.max(1, Math.round((size.widthMm / MM_PER_IN) * dpi));
  const h = Math.max(1, Math.round((size.heightMm / MM_PER_IN) * dpi));
  const bw = dither(await strength(buf, size.meta, w, h), w, h);
  return sharp(Buffer.from(bw.buffer), { raw: { width: w, height: h, channels: 1 } })
    .withDensity(dpi)
    .png({ palette: true, colours: 2, bitdepth: 1, dither: 0, compressionLevel: 9 })
    .toBuffer();
}

/** The design traced at cut resolution; `scale` turns pixels into mm. */
async function traceCut(buf, opts) {
  const size = await sizeMm(buf, opts);
  const ppm = Math.min(CUT_PX_PER_MM, CUT_MAX_PX / Math.max(size.widthMm, size.heightMm));
  const w = Math.max(1, Math.round(size.widthMm * ppm));
  const h = Math.max(1, Math.round(size.heightMm * ppm));
  const a = await strength(buf, size.meta, w, h);
  return traceAlpha(a, w, h, ppm, size.widthMm, size.heightMm);
}

/** Trace a strength array of w × h px that covers widthMm × heightMm. */
function traceAlpha(a, w, h, ppm, widthMm, heightMm) {
  const minArea = CUT_MIN_AREA_MM2 * ppm * ppm;
  const result = trace(a, w, h, { threshold: 128, simplify: 0.75, minArea });
  const sx = widthMm / w;
  const sy = heightMm / h;
  return { ...result, scale: [sx, sy], mm2: sx * sy, widthMm, heightMm };
}

const n = (v) => String(Math.round(v * 1000) / 1000);

/** Rounded rectangle path covering 0,0 .. w,h. */
function roundedRect(w, h, r) {
  r = Math.max(0, Math.min(r || 0, w / 2, h / 2));
  if (!r) return `M0 0H${n(w)}V${n(h)}H0Z`;
  const a = `A${n(r)} ${n(r)} 0 0 1`;
  return `M${n(r)} 0H${n(w - r)}${a} ${n(w)} ${n(r)}V${n(h - r)}${a} ${n(w - r)} ${n(h)}H${n(r)}${a} 0 ${n(h - r)}V${n(r)}${a} ${n(r)} 0Z`;
}

/** Church-window board: straight sides and bottom, a half circle across the full width on top (flattened if the board is shorter than that). */
function archPath(w, h) {
  const rx = w / 2;
  const ry = Math.min(rx, h);
  return `M0 ${n(h)}V${n(ry)}A${n(rx)} ${n(ry)} 0 0 1 ${n(w)} ${n(ry)}V${n(h)}Z`;
}

/** Board outline cut around an engraving (or around puzzle letters); '' when there is none. */
function boardPath(laser, w, h) {
  if (!laser) return '';
  if (laser.kind === 'cut') return laser.board ? roundedRect(w, h, BOARD_RADIUS_MM) : '';
  if (laser.cut === 'rounded') return roundedRect(w, h, laser.radiusMm ?? 3);
  if (laser.cut === 'arch') return archPath(w, h);
  if (laser.cut === 'rect') return roundedRect(w, h, 0);
  return '';
}

/**
 * Whether a product's laser settings (product.laser) give any cut line: a cut product traces the design's pieces
 * (and its board); an engraving has a cut line only when its board is cut out with it (`cut`: rounded, arch, rect).
 * An engraving with `cut: null` (pens, wallets, the lanterns' name plaques: cut from the workshop's own drawings in
 * docs/lanterns/) has none, so its cut-lines file would be an empty page and should not be offered (issue #11).
 */
function hasCutLines(laser) {
  if (!laser) return false;
  if (laser.kind === 'cut') return true;
  return boardPath(laser, 10, 10) !== '';
}

const CUT_STYLE = 'fill="none" stroke="#ff0000" stroke-width="0.1"';
const GUIDE_STYLE = 'fill="none" stroke="#0000ff" stroke-width="0.1"';

/** One `<path>` per traced piece, with its holes. */
function piecePaths(t, style) {
  const out = [];
  t.contours.forEach((c, i) => {
    if (c.hole) return;
    const group = [c, ...t.contours.filter((k) => k.parent === i)];
    out.push(`<path ${style} fill-rule="evenodd" d="${pathData(group, t.scale)}"/>`);
  });
  return out;
}

/** `<path>` elements for every cut line (no wrapper); one path per piece with its holes. */
async function cutPaths(buf, { widthMm, heightMm, laser }) {
  const paths = [];
  let w = widthMm;
  let h = heightMm;
  if (laser && laser.kind === 'cut') {
    const t = await traceCut(buf, { widthMm, heightMm });
    w = t.widthMm;
    h = t.heightMm;
    paths.push(...piecePaths(t, CUT_STYLE));
  } else if (!(w > 0 && h > 0)) {
    ({ widthMm: w, heightMm: h } = await sizeMm(buf, { widthMm, heightMm }));
  }
  const board = boardPath(laser, w, h);
  if (board) paths.push(`<path ${CUT_STYLE} d="${board}"/>`);
  return { paths, widthMm: w, heightMm: h };
}

function svgOpen(w, h) {
  return '<?xml version="1.0" encoding="UTF-8"?>\n'
    + `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${n(w)}mm" height="${n(h)}mm" viewBox="0 0 ${n(w)} ${n(h)}">\n`;
}

/** Cut lines only, in mm: red hairlines, which LightBurn and most laser software treat as "cut". */
async function cutSvg(buf, { widthMm, heightMm, laser } = {}) {
  const { paths, widthMm: w, heightMm: h } = await cutPaths(buf, { widthMm, heightMm, laser });
  return svgOpen(w, h) + `<g id="cut">\n${paths.join('\n')}\n</g>\n</svg>\n`;
}

/** One LightBurn file: the engraving bitmap (not for cut-only products) under the red cut lines. */
async function laserSvg(buf, { widthMm, heightMm, laser, dpi = 254 } = {}) {
  const size = await sizeMm(buf, { widthMm, heightMm });
  const { paths } = await cutPaths(buf, { widthMm: size.widthMm, heightMm: size.heightMm, laser });
  let body = '';
  if (!laser || laser.kind !== 'cut') {
    const png = await engravePng(buf, { widthMm: size.widthMm, heightMm: size.heightMm, dpi });
    body += `<g id="engrave"><image x="0" y="0" width="${n(size.widthMm)}" height="${n(size.heightMm)}" preserveAspectRatio="none" xlink:href="data:image/png;base64,${png.toString('base64')}"/></g>\n`;
  }
  if (paths.length) body += `<g id="cut">\n${paths.join('\n')}\n</g>\n`;
  return svgOpen(size.widthMm, size.heightMm) + body + '</svg>\n';
}

const OUTLINE_MIN_AREA_MM2 = 0.02; // engraving outlines keep the dots of Arabic letters (cut tracing drops < 0.25 mm²)
const OUTLINE_TOL_MM = 0.01; // an outline point this close to the line between its neighbours is left out
const OUTLINE_REACH = 3; // pixels to each side of an edge in which its antialiasing must end
const OUTLINE_SOFT_SHARE = 0.1; // a loop with a smaller share of soft (antialiased) edges than this is hard-edged
const fx = (v) => String(Math.round(v * 1000) / 1000);

/**
 * One loop of trace() (its pixel corners, not simplified) moved off the pixel grid: one point per pixel edge of the
 * loop, put on the line between the centre of the filled pixel and the centre of the empty one, where the real edge
 * crosses it. The order and the number of loops stay the tracer's.
 *
 * Where the edge is: an antialiased pixel's alpha is the share of it the ink covers, so along that line the alphas
 * from the last full pixel to the first empty one add up to the length the ink covers: the edge is that far from the
 * full pixel (exact for a straight edge at any angle). Where that cannot be read (a stroke or a gap too thin to
 * reach a full or an empty pixel within OUTLINE_REACH, a sharp corner), the edge is taken where a straight line
 * between the two alphas crosses 50%, as marching squares does.
 *
 * Returns x, y pairs in pixels, and the share of the edges that were soft (not 255 against 0).
 */
function softLoop(corners, a, w, h) {
  const at = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? a[y * w + x] : 0);
  let count = 0;
  for (let i = 0; i < corners.length; i++) {
    const p = corners[i];
    const q = corners[(i + 1) % corners.length];
    count += Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]);
  }
  const xy = new Float64Array(count * 2);
  let k = 0;
  let soft = 0;
  for (let i = 0; i < corners.length; i++) {
    const p = corners[i];
    const q = corners[(i + 1) % corners.length];
    const dx = Math.sign(q[0] - p[0]);
    const dy = Math.sign(q[1] - p[1]);
    const steps = Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]);
    for (let s = 0; s < steps; s++) {
      const mx = p[0] + dx * (s + 0.5); // the middle of this pixel edge
      const my = p[1] + dy * (s + 0.5);
      // (The tracer keeps the filled pixel on the same hand all the way round: at (dy, -dx) from the edge.)
      const ix = Math.floor(mx + dy / 2); // the filled pixel
      const iy = Math.floor(my - dx / 2);
      const ux = -dy; // one pixel outwards
      const uy = dx;
      const inside = a[iy * w + ix];
      const outside = at(ix + ux, iy + uy);
      if (inside < 255 || outside > 0) soft++;
      // How far the edge is from the centre of the filled pixel, in pixels towards the empty one (between 0 and 1).
      let e = (inside - 127.5) / (inside - outside);
      let sum = inside + outside;
      let clear = true; // the alpha only rises inwards up to a full pixel and only falls outwards down to an empty one
      let back = 0;
      for (let v = inside; clear && v < 255;) {
        back++;
        const next = at(ix - ux * back, iy - uy * back);
        clear = next >= v && back <= OUTLINE_REACH;
        sum += next;
        v = next;
      }
      for (let v = outside, out = 1; clear && v > 0;) {
        out++;
        const next = at(ix + ux * out, iy + uy * out);
        clear = next <= v && out <= OUTLINE_REACH + 1;
        sum += next;
        v = next;
      }
      const covered = sum / 255 - back - 0.5;
      if (clear && covered > 0 && covered < 1) e = covered;
      xy[k++] = mx + dy * (0.5 - e);
      xy[k++] = my - dx * (0.5 - e);
    }
  }
  return { xy, soft: count ? soft / count : 0 };
}

/** Douglas–Peucker for a closed loop of x, y pairs (as in trace.js, for points that are not on the pixel grid). */
function simplifyOutline(xy, tol) {
  const count = xy.length / 2;
  const all = () => Array.from({ length: count }, (_, i) => [xy[2 * i], xy[2 * i + 1]]);
  if (count <= 4 || !(tol > 0)) return all();
  let far = 0;
  let best = -1;
  for (let i = 1; i < count; i++) {
    const d = (xy[2 * i] - xy[0]) ** 2 + (xy[2 * i + 1] - xy[1]) ** 2;
    if (d > best) { best = d; far = i; }
  }
  const mark = new Uint8Array(count + 1);
  mark[0] = mark[far] = mark[count] = 1;
  const tol2 = tol * tol;
  const spans = [[0, far], [far, count]];
  while (spans.length) {
    const [s, e] = spans.pop();
    if (e - s < 2) continue;
    const ax = xy[2 * s];
    const ay = xy[2 * s + 1];
    const vx = xy[2 * (e % count)] - ax;
    const vy = xy[2 * (e % count) + 1] - ay;
    const len2 = vx * vx + vy * vy;
    let worst = -1;
    let wi = -1;
    for (let i = s + 1; i < e; i++) {
      const px = xy[2 * i] - ax;
      const py = xy[2 * i + 1] - ay;
      // (Distance to the stretch between the two ends, not to the endless line through them.)
      const u = len2 ? Math.max(0, Math.min(1, (px * vx + py * vy) / len2)) : 0;
      const d = (px - u * vx) ** 2 + (py - u * vy) ** 2;
      if (d > worst) { worst = d; wi = i; }
    }
    if (worst > tol2) { mark[wi] = 1; spans.push([s, wi], [wi, e]); }
  }
  const out = [];
  for (let i = 0; i < count; i++) if (mark[i]) out.push([xy[2 * i], xy[2 * i + 1]]);
  return out.length >= 3 ? out : all();
}

/**
 * Which of these loops (lists of [x, y]) cross another loop or themselves: their indexes. The segments are sorted by
 * their left end, so each is compared only with those that start before it ends.
 */
function crossingLoops(loops) {
  const segs = [];
  loops.forEach((p, loop) => {
    for (let i = 0; i < p.length; i++) {
      const a = p[i];
      const b = p[(i + 1) % p.length];
      segs.push(a[0] <= b[0] ? [a[0], a[1], b[0], b[1], loop] : [b[0], b[1], a[0], a[1], loop]);
    }
  });
  segs.sort((s, u) => s[0] - u[0]);
  // (Which side of segment s the point x, y is on: the sign.)
  const side = (s, x, y) => (s[2] - s[0]) * (y - s[1]) - (s[3] - s[1]) * (x - s[0]);
  const found = new Set();
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    for (let j = i + 1; j < segs.length && segs[j][0] < s[2]; j++) {
      const u = segs[j];
      if (side(s, u[0], u[1]) * side(s, u[2], u[3]) < 0 && side(u, s[0], s[1]) * side(u, s[2], s[3]) < 0) found.add(s[4]).add(u[4]);
    }
  }
  return [...found];
}

/**
 * The smooth outlines of the design (see engraveOutlines): the tracer's loops with their points moved onto the real
 * edge and simplified, in mm, y down. Shared by engraveOutlines and metalCut.
 */
async function smoothContours(buf, { widthMm, heightMm } = {}) {
  const size = await sizeMm(buf, { widthMm, heightMm });
  const shrink = Math.min(1, CUT_MAX_PX / Math.max(size.meta.width, size.meta.height));
  const w = Math.max(1, Math.round(size.meta.width * shrink));
  const h = Math.max(1, Math.round(size.meta.height * shrink));
  const a = await strength(buf, size.meta, w, h);
  const sx = size.widthMm / w;
  const sy = size.heightMm / h;
  const t = trace(a, w, h, { threshold: 128, simplify: 0, minArea: OUTLINE_MIN_AREA_MM2 / (sx * sy) });
  const full = t.contours.map((c) => {
    let { xy, soft } = softLoop(c.points, a, w, h);
    const hard = soft < OUTLINE_SOFT_SHARE;
    if (hard) xy = Float64Array.from(c.points.flat());
    for (let i = 0; i < xy.length; i += 2) { xy[i] *= sx; xy[i + 1] *= sy; }
    return { xy, tol: hard ? Math.max(OUTLINE_TOL_MM, Math.min(sx, sy) / 2) : OUTLINE_TOL_MM };
  });
  // Leaving points out can make two outlines that pass closer than the tolerance cross (a gap of a fraction of a
  // pixel between two letters). The full outlines never cross, so the loops that do are done again with half the
  // tolerance, then a quarter, an eighth, and in the end with every point kept. (Checked on the points as they are
  // written, to 0.001 mm.)
  const written = (pts) => pts.map(([x, y]) => [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000]);
  let todo = full.map((_, i) => i);
  for (let pass = 0; pass < 8 && todo.length; pass++) {
    for (const i of todo) t.contours[i].points = written(simplifyOutline(full[i].xy, pass < 4 ? full[i].tol / 2 ** pass : 0));
    todo = crossingLoops(t.contours.map((c) => c.points));
  }
  return { t, W: size.widthMm, H: size.heightMm };
}

/**
 * A DXF (R12, mm, y up, $INSUNITS 4) of closed POLYLINEs: the one DXF writer of engraveOutlines and metalCut.
 * `layers`: [{ name, color }] (AutoCAD colour numbers); `loops`: [{ layer, points: [[x, y], ...] }] with points in mm,
 * y DOWN from the top-left (flipped here).
 */
function dxfOfLoops(W, H, layers, loops) {
  const out = [];
  const g = (code, v) => out.push(String(code), String(v));
  g(0, 'SECTION'); g(2, 'HEADER');
  g(9, '$ACADVER'); g(1, 'AC1009');
  g(9, '$INSUNITS'); g(70, 4);
  g(9, '$MEASUREMENT'); g(70, 1);
  g(9, '$EXTMIN'); g(10, 0); g(20, 0); g(30, 0);
  g(9, '$EXTMAX'); g(10, fx(W)); g(20, fx(H)); g(30, 0);
  g(0, 'ENDSEC');
  g(0, 'SECTION'); g(2, 'TABLES');
  g(0, 'TABLE'); g(2, 'LTYPE'); g(70, 1);
  g(0, 'LTYPE'); g(2, 'CONTINUOUS'); g(70, 0); g(3, 'Solid line'); g(72, 65); g(73, 0); g(40, 0);
  g(0, 'ENDTAB');
  g(0, 'TABLE'); g(2, 'LAYER'); g(70, layers.length);
  for (const l of layers) { g(0, 'LAYER'); g(2, l.name); g(70, 0); g(62, l.color); g(6, 'CONTINUOUS'); }
  g(0, 'ENDTAB');
  g(0, 'ENDSEC');
  g(0, 'SECTION'); g(2, 'BLOCKS'); g(0, 'ENDSEC');
  g(0, 'SECTION'); g(2, 'ENTITIES');
  let count = 0;
  for (const c of loops) {
    if (!c.points || c.points.length < 3) continue;
    count++;
    g(0, 'POLYLINE'); g(8, c.layer); g(66, 1); g(10, 0); g(20, 0); g(30, 0); g(70, 1);
    for (const [x, y] of c.points) { g(0, 'VERTEX'); g(8, c.layer); g(10, fx(x)); g(20, fx(H - y)); g(30, 0); }
    g(0, 'SEQEND'); g(8, c.layer);
  }
  g(0, 'ENDSEC'); g(0, 'EOF');
  return { dxf: out.join('\n') + '\n', loops: count };
}

/**
 * The engraving as vector outlines, in mm at its real size: closed loops (holes inside), as an SVG (black fill,
 * even-odd) and as a DXF (R12, mm, layer ENGRAVE, y up). For workshops whose software takes outlines rather than an
 * image (a lantern's name on its plaque: src/lantern-pack.js).
 *
 * Smooth outlines (QA #99, L-4): the print is traced on its own pixels (no resampling; only an image with a side
 * over CUT_MAX_PX is scaled down first), then every point of an outline is moved to where the antialiased edge
 * really is between two pixels (softLoop), and points that add less than OUTLINE_TOL_MM are left out. So a curve is
 * a polygon within about 0.01 mm of the letter, not pixel steps of 0.08 mm. An image with hard edges (1-bit, no
 * antialiasing) has nothing between its pixels to find: its loops keep the pixel corners, simplified at half a
 * pixel. Which loops there are (pieces, holes, their parents) is the tracer's answer, as for the cut lines.
 */
async function engraveOutlines(buf, { widthMm, heightMm } = {}) {
  const { t, W, H } = await smoothContours(buf, { widthMm, heightMm });
  const paths = [];
  t.contours.forEach((c, i) => {
    if (c.hole) return;
    const group = [c, ...t.contours.filter((k) => k.parent === i)];
    paths.push(`<path fill="#000000" fill-rule="evenodd" stroke="none" d="${pathData(group)}"/>`);
  });
  const svg = svgOpen(W, H) + `<g id="engrave">\n${paths.join('\n')}\n</g>\n</svg>\n`;
  const { dxf, loops } = dxfOfLoops(W, H, [{ name: 'ENGRAVE', color: 7 }], t.contours.map((c) => ({ layer: 'ENGRAVE', points: c.points })));
  return { svg, dxf, widthMm: W, heightMm: H, pieces: paths.length, loops };
}

const METAL_LAYERS = [{ name: 'OUTSIDE', color: 1 }, { name: 'INSIDE', color: 5 }, { name: 'HOLES', color: 3 }];
const HOLE_CENTRE_MM = 1; // a hole's contour centre is this close to where the frame's hole is
const HOLE_SIZE_MM = 0.6; // and its width and height are 2r within this

const loopArea = (p) => {
  let s = 0;
  for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; s += p[i][0] * q[1] - q[0] * p[i][1]; }
  return Math.abs(s) / 2;
};
const loopLength = (p) => {
  let s = 0;
  for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; s += Math.hypot(q[0] - p[i][0], q[1] - p[i][1]); }
  return s;
};

/** Red hairline SVG (mm) of closed loops grouped by layer id: { OUTSIDE: [points, ...], ... }, points in mm, y down. */
function svgOfLayers(W, H, layers) {
  const groups = Object.keys(layers).map((id) => {
    const paths = layers[id].map((p) => `<path ${CUT_STYLE} d="M${p.map(([x, y]) => `${fx(x)} ${fx(y)}`).join('L')}Z"/>`);
    return `<g id="${id}">\n${paths.join('\n')}\n</g>`;
  });
  return svgOpen(W, H) + groups.join('\n') + '\n</svg>\n';
}

/**
 * The cutting file of a metal piece (fibre laser). `buf`: the print PNG whose alpha is the metal, `widthMm` ×
 * `heightMm` its real size; `holes`: [{ x, y, r }] in mm from the top-left, the frame's hanging holes. The metal is
 * traced as engraveOutlines does (smooth, on the real edge). Closed POLYLINEs on three DXF layers: OUTSIDE (a piece's
 * outer boundary; one when the piece is whole), INSIDE (inner cut-outs) and HOLES (inner contours that are the hanging
 * holes: centre within 1 mm of one of `holes`, size 2r within 0.6 mm). SVG: red hairlines, groups OUTSIDE/INSIDE/HOLES.
 * cutLengthMm: all contours; pierces: one per closed contour; areaMm2: metal (outer minus inner).
 */
async function metalCut(buf, { widthMm, heightMm, holes = [] } = {}) {
  const { t, W, H } = await smoothContours(buf, { widthMm, heightMm });
  const free = holes.slice();
  const layers = { OUTSIDE: [], INSIDE: [], HOLES: [] };
  let cutLengthMm = 0;
  let areaMm2 = 0;
  for (const c of t.contours) {
    const p = c.points;
    if (!p || p.length < 3) continue;
    let layer = 'OUTSIDE';
    if (c.hole) {
      layer = 'INSIDE';
      const xs = p.map((q) => q[0]);
      const ys = p.map((q) => q[1]);
      const x0 = Math.min(...xs); const x1 = Math.max(...xs);
      const y0 = Math.min(...ys); const y1 = Math.max(...ys);
      const k = free.findIndex((h) => Math.hypot((x0 + x1) / 2 - h.x, (y0 + y1) / 2 - h.y) <= HOLE_CENTRE_MM
        && Math.abs(x1 - x0 - 2 * h.r) <= HOLE_SIZE_MM && Math.abs(y1 - y0 - 2 * h.r) <= HOLE_SIZE_MM);
      if (k >= 0) { layer = 'HOLES'; free.splice(k, 1); }
    }
    layers[layer].push(p);
    cutLengthMm += loopLength(p);
    areaMm2 += (c.hole ? -1 : 1) * loopArea(p);
  }
  const loops = METAL_LAYERS.flatMap((l) => layers[l.name].map((points) => ({ layer: l.name, points })));
  const { dxf } = dxfOfLoops(W, H, METAL_LAYERS, loops);
  return {
    dxf, svg: svgOfLayers(W, H, layers), widthMm: W, heightMm: H,
    cutLengthMm: Math.round(cutLengthMm * 100) / 100, pierces: loops.length, areaMm2: Math.round(areaMm2 * 100) / 100,
    contours: { outside: layers.OUTSIDE.length, inside: layers.INSIDE.length, holes: layers.HOLES.length },
  };
}

/**
 * What a cut along the design's outline would produce: the number of separate
 * pieces and the area of the smallest one (its own holes taken out), so the
 * shop can warn before a topper falls apart or a dot is lost in the machine.
 */
async function cutReport(buf, { widthMm, heightMm } = {}) {
  const t = await traceCut(buf, { widthMm, heightMm });
  let smallest = null;
  t.contours.forEach((c, i) => {
    if (c.hole) return;
    let area = c.area;
    for (const k of t.contours) if (k.parent === i) area -= k.area;
    area *= t.mm2;
    if (smallest === null || area < smallest) smallest = area;
  });
  return { pieces: t.pieces, smallestMm2: smallest === null ? 0 : Math.round(smallest * 100) / 100 };
}


// ---------------------------------------------------------------------------
// Multi-layer wall art
// ---------------------------------------------------------------------------

const FULL = { x: 0, y: 0, w: 1, h: 1 };
const REPORT_PX_PER_MM = 4; // thin parts and floating pieces are judged on a coarser grid
const REPORT_MAX_PX = 3000;
const FLOATING_SHARE = 0.3;

/**
 * One layer's mask as a strength array at `maxPpm` px/mm (at most `maxPx` on the long side), cropped to the
 * panel and, for cut layers, with the rim painted in so the rim and the art trace as one outline.
 */
async function layerMask(buf, { widthMm, heightMm, layer, panel, maxPpm, maxPx, rim = true }) {
  const size = await sizeMm(buf, { widthMm, heightMm });
  const p = panel || FULL;
  const pw = size.widthMm * p.w;
  const ph = size.heightMm * p.h;
  const ppm = Math.min(maxPpm, maxPx / Math.max(pw, ph));
  const w = Math.max(1, Math.round(pw * ppm));
  const h = Math.max(1, Math.round(ph * ppm));
  let region = null;
  if (panel) {
    const left = Math.min(size.meta.width - 1, Math.max(0, Math.round(p.x * size.meta.width)));
    const top = Math.min(size.meta.height - 1, Math.max(0, Math.round(p.y * size.meta.height)));
    region = {
      left, top,
      width: Math.max(1, Math.min(size.meta.width - left, Math.round(p.w * size.meta.width))),
      height: Math.max(1, Math.min(size.meta.height - top, Math.round(p.h * size.meta.height))),
    };
  }
  const a = Uint8Array.from(await strength(buf, size.meta, w, h, region));
  const rimMm = rim && layer && layer.kind === 'cut' ? layer.rimMm || 0 : 0;
  if (rimMm > 0) {
    const r = Math.max(1, Math.round(rimMm * ppm));
    for (let y = 0; y < h; y++) {
      const edgeRow = y < r || y >= h - r;
      for (let x = 0; x < w; x++) if (edgeRow || x < r || x >= w - r) a[y * w + x] = 255;
    }
  }
  return { a, w, h, ppm, widthMm: pw, heightMm: ph };
}

/** Outline of a flat board: the layer's own geometry, no tracing. */
function backingPath(layer, w, h) {
  switch (layer.cut) {
    case 'rounded': return roundedRect(w, h, layer.radiusMm > 0 ? layer.radiusMm : BOARD_RADIUS_MM);
    case 'arch': return archPath(w, h);
    case 'round': {
      const r = Math.min(w, h) / 2;
      const cx = w / 2;
      const cy = h / 2;
      return `M${n(cx - r)} ${n(cy)}A${n(r)} ${n(r)} 0 1 1 ${n(cx + r)} ${n(cy)}A${n(r)} ${n(r)} 0 1 1 ${n(cx - r)} ${n(cy)}Z`;
    }
    default: return roundedRect(w, h, 0);
  }
}

const xml = (t) => String(t).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);

/**
 * One layer's LightBurn file (SVG, mm, origin top-left). Red hairlines cut; blue hairlines (`guide`) mark
 * where the next layer is glued; an embedded bitmap (`engrave`) is engraved on this layer.
 * `layer` is a snapshot entry (kind, cut, radiusMm, rimMm). A backing layer is drawn from its geometry
 * (give `widthMm` and `heightMm`); a cut layer is traced from `buf`.
 */
async function layerCutSvg(buf, { widthMm, heightMm, layer, panel = null, engrave = null, guide = null, label = '' } = {}) {
  if (!layer) throw new Error('layerCutSvg: layer is required');
  const p = panel || FULL;
  let w;
  let h;
  const paths = [];
  if (layer.kind === 'backing') {
    if (!(widthMm > 0 && heightMm > 0)) throw new Error('layerCutSvg: a backing layer needs widthMm and heightMm');
    w = widthMm * p.w;
    h = heightMm * p.h;
    paths.push(`<path ${CUT_STYLE} d="${backingPath(layer, w, h)}"/>`);
  } else {
    if (!buf) throw new Error('layerCutSvg: a cut layer needs its mask');
    const m = await layerMask(buf, { widthMm, heightMm, layer, panel, maxPpm: CUT_PX_PER_MM, maxPx: CUT_MAX_PX });
    w = m.widthMm;
    h = m.heightMm;
    paths.push(...piecePaths(traceAlpha(m.a, m.w, m.h, m.ppm, w, h), CUT_STYLE));
  }
  let body = '';
  if (label) body += `<title>${xml(label)}</title>\n<!-- ${xml(label).replace(/--+/g, '-')} -->\n`;
  if (engrave) {
    const size = await sizeMm(engrave, { widthMm, heightMm });
    let crop = engrave;
    if (panel) {
      const left = Math.min(size.meta.width - 1, Math.max(0, Math.round(p.x * size.meta.width)));
      const top = Math.min(size.meta.height - 1, Math.max(0, Math.round(p.y * size.meta.height)));
      crop = await sharp(engrave, LIMIT)
        .extract({ left, top, width: Math.max(1, Math.min(size.meta.width - left, Math.round(p.w * size.meta.width))), height: Math.max(1, Math.min(size.meta.height - top, Math.round(p.h * size.meta.height))) })
        .png().toBuffer();
    }
    const png = await engravePng(crop, { widthMm: w, heightMm: h });
    body += `<g id="engrave"><image x="0" y="0" width="${n(w)}" height="${n(h)}" preserveAspectRatio="none" xlink:href="data:image/png;base64,${png.toString('base64')}"/></g>\n`;
  }
  body += `<g id="cut">\n${paths.join('\n')}\n</g>\n`;
  if (guide) {
    const g = await layerMask(guide, { widthMm, heightMm, layer: null, panel, maxPpm: CUT_PX_PER_MM, maxPx: CUT_MAX_PX });
    const gp = piecePaths(traceAlpha(g.a, g.w, g.h, g.ppm, w, h), GUIDE_STYLE);
    if (gp.length) body += `<g id="guide">\n${gp.join('\n')}\n</g>\n`;
  }
  return svgOpen(w, h) + body + '</svg>\n';
}

/** 4-connected pieces of a mask: [{ area, overlap }] in pixels, `overlap` = pixels also set in `other`. */
function pieceStats(a, w, h, other) {
  const seen = new Uint8Array(w * h);
  const out = [];
  const stack = [];
  for (let s = 0; s < w * h; s++) {
    if (a[s] < 128 || seen[s]) continue;
    let area = 0;
    let overlap = 0;
    seen[s] = 1;
    stack.push(s);
    while (stack.length) {
      const i = stack.pop();
      area++;
      if (other && other[i] >= 128) overlap++;
      const x = i % w;
      if (x > 0 && a[i - 1] >= 128 && !seen[i - 1]) { seen[i - 1] = 1; stack.push(i - 1); }
      if (x < w - 1 && a[i + 1] >= 128 && !seen[i + 1]) { seen[i + 1] = 1; stack.push(i + 1); }
      if (i >= w && a[i - w] >= 128 && !seen[i - w]) { seen[i - w] = 1; stack.push(i - w); }
      if (i < w * (h - 1) && a[i + w] >= 128 && !seen[i + w]) { seen[i + w] = 1; stack.push(i + w); }
    }
    out.push({ area, overlap });
  }
  return out;
}

/**
 * What cutting a layer gives, for warnings: pieces and the smallest one (as `cutReport`), the area of the parts
 * thinner than `minFeatureMm` (what disappears when the shape is eroded and grown back by half of it), the
 * pieces with less than 30% of their area on top of `below` (nothing to glue them to) and the bounding box.
 * `below` is the union mask of all lower layers (a backing counts as full); null skips the check.
 */
async function layerReport(buf, { widthMm, heightMm, layer, panel = null, below = null, minFeatureMm = 2 } = {}) {
  const p = panel || FULL;
  if (!layer || layer.kind === 'backing' || !buf) {
    const w = (widthMm || 0) * p.w;
    const h = (heightMm || 0) * p.h;
    return { pieces: 1, smallestMm2: Math.round(w * h * 100) / 100, thinMm2: 0, floating: 0, bboxMm: { w, h } };
  }
  const hi = await layerMask(buf, { widthMm, heightMm, layer, panel, maxPpm: CUT_PX_PER_MM, maxPx: CUT_MAX_PX });
  const t = traceAlpha(hi.a, hi.w, hi.h, hi.ppm, hi.widthMm, hi.heightMm);
  let smallest = null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  t.contours.forEach((c, i) => {
    if (c.hole) return;
    let area = c.area;
    for (const k of t.contours) if (k.parent === i) area -= k.area;
    area *= t.mm2;
    if (smallest === null || area < smallest) smallest = area;
    for (const [x, y] of c.points) {
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
  });
  const bboxMm = smallest === null ? { w: 0, h: 0 } : { w: Math.round((x1 - x0) * t.scale[0] * 100) / 100, h: Math.round((y1 - y0) * t.scale[1] * 100) / 100 };

  const lo = await layerMask(buf, { widthMm, heightMm, layer, panel, maxPpm: REPORT_PX_PER_MM, maxPx: REPORT_MAX_PX });
  const { a, w, h, ppm } = lo;
  // Opening: erode, then grow back. Whatever does not come back is thinner than `minFeatureMm`.
  const r = Math.max(1, Math.round((minFeatureMm / 2) * ppm));
  const eroded = near(a, w, h, r, (v) => v < 128); // 1 where a clear pixel is within r
  const core = new Uint8Array(w * h);
  for (let i = 0; i < core.length; i++) core[i] = a[i] >= 128 && !eroded[i] ? 255 : 0;
  const opened = near(core, w, h, r, (v) => v >= 128);
  let thin = 0;
  for (let i = 0; i < a.length; i++) if (a[i] >= 128 && !opened[i]) thin++;
  const mm2PerPx = (lo.widthMm / w) * (lo.heightMm / h);

  let floating = 0;
  if (below) {
    const under = await layerMask(below, { widthMm, heightMm, layer: null, panel, maxPpm: REPORT_PX_PER_MM, maxPx: REPORT_MAX_PX });
    const minPx = CUT_MIN_AREA_MM2 / mm2PerPx;
    // `under` has the same grid as `a` (same size and panel), so pixels line up.
    for (const piece of pieceStats(a, w, h, under.w === w && under.h === h ? under.a : null)) {
      if (piece.area >= minPx && piece.overlap < piece.area * FLOATING_SHARE) floating++;
    }
  }
  return {
    pieces: t.pieces,
    smallestMm2: smallest === null ? 0 : Math.round(smallest * 100) / 100,
    thinMm2: Math.round(thin * mm2PerPx * 100) / 100,
    floating,
    bboxMm,
  };
}

// --- assembly sheet --------------------------------------------------------

const ARABIC_FONTS = { 400: 'cairo-arabic-400-normal.woff2', 700: 'cairo-arabic-700-normal.woff2' };
const arabicFonts = {};
const AR = '؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿';
const AR_RUN = new RegExp(`([${AR}][${AR}\\s،؟]*)`);
const AR_TEST = new RegExp(`[${AR}]`);

/** Cairo Arabic (the site's own font) through fontkit, which pdfkit already depends on; null if unavailable. */
function arabicFont(weight) {
  if (arabicFonts[weight] !== undefined) return arabicFonts[weight];
  try {
    const path = require('path').join(__dirname, '..', 'public', 'fonts', 'files', ARABIC_FONTS[weight]);
    arabicFonts[weight] = require('fontkit').openSync(path);
  } catch (e) {
    arabicFonts[weight] = null;
  }
  return arabicFonts[weight];
}

/**
 * Right-to-left line drawn as vector outlines (pdfkit cannot subset the site's woff2 fonts, and outlines
 * need no embedded font). Arabic runs are shaped by fontkit; digits and Latin words inside the line use
 * Helvetica. `anchor` = the right edge ('right') or the left edge ('left') of the line; the font shrinks
 * to fit `maxWidth`.
 */
function arabicText(doc, text, anchor, y, { size = 9, bold = false, color = '#111111', align = 'right', maxWidth = 1e9 } = {}) {
  text = String(text || '');
  if (!text) return 0;
  const font = arabicFont(bold ? 700 : 400);
  if (!font || !AR_TEST.test(text)) {
    doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(size).fillColor(color);
    const wd = doc.widthOfString(text);
    doc.text(text, align === 'right' ? anchor - wd : anchor, y, { lineBreak: false });
    return wd;
  }
  // Logical runs: Arabic words, and everything else (digits, Latin) as a left-to-right block whose leading and
  // trailing punctuation is split off so a colon after an Arabic label stays next to the label.
  // Punctuation and spaces alone (": ", " (", ")."), next to Arabic, go right to left as in a browser: the characters
  // reversed and the brackets mirrored. Drawn left to right they sat on the wrong side: \u00ab\u0641\u062a\u062d\u0627\u062a \u0627\u0644\u062a\u0639\u0644\u064a\u0642 :\u0627\u0644\u0645\u0631\u0643\u0632\u00bb,
  // \u00ab)\u0646\u0636\u0651\u0641\u0648\u0627 \u2026 \u0627\u0644\u062f\u0647\u0627\u0646(\u00bb.
  const NEUTRAL = /^[\s:.,;|()[\]{}\u00ab\u00bb\u2013-]+$/;
  const MIRROR = { '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{', '\u00ab': '\u00bb', '\u00bb': '\u00ab' };
  const rtlNeutral = (s) => [...s].reverse().map((c) => MIRROR[c] || c).join('');
  const logical = [];
  for (const r of text.split(AR_RUN).filter((x) => x !== '')) {
    if (AR_TEST.test(r)) { logical.push({ ar: true, text: r }); continue; }
    const m = /^([\s:.,;|()[\]{}\u00ab\u00bb\u2013-]*)([\s\S]*?)([\s:.,;|()[\]{}\u00ab\u00bb\u2013-]*)$/.exec(r);
    for (const part of [m[1], m[2], m[3]]) if (part) logical.push({ ar: false, text: NEUTRAL.test(part) ? rtlNeutral(part) : part });
  }
  const runs = logical.reverse(); // visual order, left to right
  const measure = (sz) => {
    const k = sz / font.unitsPerEm;
    return runs.map((r) => {
      if (!r.ar) { doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(sz); return { ...r, width: doc.widthOfString(r.text) }; }
      const lay = font.layout(r.text.trim(), [], 'arab', 'ar', 'rtl');
      const gap = sz * 0.25; // a space at either end of an Arabic run
      // (Drawn right to left: the space after its last word sits on its left, before its first word on its right.
      // They were the other way round, so «عرض 60» came out «عرض60».)
      const lead = /\s$/.test(r.text) ? gap : 0;
      const trail = /^\s/.test(r.text) ? gap : 0;
      return { ...r, lay, k, lead, width: lead + trail + lay.positions.reduce((q, g) => q + g.xAdvance * k, 0) };
    });
  };
  let sz = size;
  let parts = measure(sz);
  let total = parts.reduce((s, r) => s + r.width, 0);
  if (total > maxWidth) { sz = Math.max(4, (size * maxWidth) / total); parts = measure(sz); total = parts.reduce((s, r) => s + r.width, 0); }
  let x = align === 'right' ? anchor - total : anchor;
  const base = y + sz * 0.82; // baseline
  for (const r of parts) {
    if (!r.ar) {
      doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(sz).fillColor(color).text(r.text, x, y, { lineBreak: false });
    } else {
      let cx = x + r.lead;
      r.lay.glyphs.forEach((g, i) => {
        const q = r.lay.positions[i];
        const d = g.path.toSVG();
        if (d) doc.save().translate(cx + q.xOffset * r.k, base - q.yOffset * r.k).scale(r.k, -r.k).path(d).fill(color).restore();
        cx += q.xAdvance * r.k;
      });
    }
    x += r.width;
  }
  return total;
}

const bi = (v) => (v && typeof v === 'object' ? { en: String(v.en || v.ar || ''), ar: String(v.ar || '') } : { en: String(v == null ? '' : v), ar: '' });

const SHEET_NOTES = [
  { en: 'Glue from the back board up. Layer 1 is the back; stack the layers in number order.', ar: 'الصق من لوح الخلفية لفوق. الطبقة الأولى هي الخلفية، ورصّ الطبقات بترتيب الأرقام.' },
  { en: 'The rims line the layers up with each other.', ar: 'الحواف بتظبّط الطبقات فوق بعض.' },
  { en: 'Blue lines in the cut files are placement guides, not cuts.', ar: 'الخطوط الزرقاء في ملفات القص للتوجيه بس، مش للقص.' },
  { en: 'Files carry no kerf compensation: set it in LightBurn.', ar: 'الملفات من غير تعويض عرض القص: اظبطه في LightBurn.' },
];

/**
 * The A4 assembly sheet (PDF) for the workshop, in English and Arabic: stacking order, material, colour,
 * thickness, pieces and file of each layer with a picture of it, the finished piece, the frame and the
 * fixed notes. `layers` = [{ n, id, name, materialName, hex, thicknessMm, pieces, file, thumb: Buffer, zMm? }],
 * bottom to top. Names may be strings or { en, ar }. `preview` (optional PNG) is the finished piece;
 * `depthMm` (optional) overrides the total depth worked out from the layers.
 */
async function assemblyPdf({ title = '', product = '', sizeLabel = '', widthMm = 0, heightMm = 0, layers = [], panels = null, frame = null, notes = [], preview = null, depthMm = null } = {}) {
  const PDFDocument = require('pdfkit');
  const doc = new PDFDocument({ size: 'A4', margin: 0, info: { Title: `Assembly sheet ${title}`.trim(), Creator: 'ebda3.me' } });
  const chunks = [];
  doc.on('data', (c) => chunks.push(c));
  const done = new Promise((resolve, reject) => { doc.on('end', () => resolve(Buffer.concat(chunks))); doc.on('error', reject); });

  const M = 36;
  const W = doc.page.width - 2 * M;
  const L = M;
  const R = M + W;
  const pr = bi(product);
  const sz = bi(sizeLabel);
  const text = (t, x, y, o = {}) => {
    doc.font(o.bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(o.size || 9).fillColor(o.color || '#111111');
    doc.text(String(t), x, y, { lineBreak: false, ...(o.width ? { width: o.width, ellipsis: true, height: (o.size || 9) * 1.3 } : {}), ...(o.align ? { align: o.align } : {}) });
  };
  const ar = (t, x, y, o = {}) => arabicText(doc, t, x, y, o);

  // Header
  text('Assembly sheet', L, M, { size: 17, bold: true });
  ar('ورقة التجميع', R, M, { size: 17, bold: true });
  text([title, pr.en].filter(Boolean).join('  |  '), L, M + 24, { size: 10.5, bold: true, width: W * 0.62 });
  if (pr.ar) ar(pr.ar, R, M + 24, { size: 10.5, bold: true, maxWidth: W * 0.36 });
  const dim = widthMm && heightMm ? `${Math.round(widthMm / 10 * 10) / 10} x ${Math.round(heightMm / 10 * 10) / 10} cm` : '';
  text(['Size', sz.en || dim].join(': '), L, M + 41, { size: 9, color: '#444444' });
  ar(`المقاس: ${sz.ar || sz.en || dim}`, R, M + 41, { size: 9, color: '#444444' });
  const panelCount = Array.isArray(panels) ? panels.length : Number(panels) || 0;
  if (panelCount > 1) {
    text(`Panels: ${panelCount}`, L + 230, M + 41, { size: 9, color: '#444444' });
    ar(`عدد اللوحات: ${panelCount}`, R - 150, M + 41, { size: 9, color: '#444444' });
  }
  doc.moveTo(L, M + 58).lineTo(R, M + 58).lineWidth(0.8).strokeColor('#222222').stroke();

  // Table
  const list = layers.slice(0, 8);
  const cols = [
    { x: L, w: 26, en: 'Layer', ar: 'الطبقة' },
    { x: L + 26, w: 58, en: 'Picture', ar: 'الشكل' },
    { x: L + 86, w: 128, en: 'Name', ar: 'الاسم' },
    { x: L + 216, w: 118, en: 'Material', ar: 'الخامة' },
    { x: L + 336, w: 40, en: 'Colour', ar: 'اللون' },
    { x: L + 378, w: 38, en: 'mm', ar: 'السُمك' },
    { x: L + 418, w: 34, en: 'Pieces', ar: 'القطع' },
    { x: L + 454, w: W - 454, en: 'File', ar: 'الملف' },
  ];
  const ty = M + 66;
  doc.rect(L, ty, W, 22).fill('#eeeeee');
  for (const c of cols) {
    text(c.en, c.x + 2, ty + 3, { size: 7.5, bold: true, width: c.w - 3 });
    ar(c.ar, c.x + c.w - 2, ty + 12, { size: 7, color: '#333333', maxWidth: c.w - 4 });
  }
  const rowH = Math.min(58, Math.floor(400 / Math.max(1, list.length)));
  let y = ty + 24;
  list.forEach((l, i) => {
    const nm = bi(l.name);
    const mt = bi(l.materialName);
    if (i % 2 === 1) doc.rect(L, y - 1, W, rowH).fill('#f8f8f8');
    text(String(l.n != null ? l.n : i + 1), cols[0].x + 4, y + rowH / 2 - 9, { size: 14, bold: true });
    doc.rect(cols[1].x + 2, y + 1, cols[1].w - 4, rowH - 4).fill('#e4e4e4');
    if (l.thumb) { try { doc.image(l.thumb, cols[1].x + 3, y + 2, { fit: [cols[1].w - 6, rowH - 6], align: 'center', valign: 'center' }); } catch (e) { /* unreadable thumbnail: leave the grey box */ } }
    text(nm.en, cols[2].x + 2, y + 6, { size: 9, bold: true, width: cols[2].w - 4 });
    if (nm.ar) ar(nm.ar, cols[2].x + cols[2].w - 3, y + 20, { size: 9, maxWidth: cols[2].w - 6 });
    if (i === 0) { text('Back', cols[2].x + 2, y + 36, { size: 7.5, color: '#666666' }); ar('الخلفية', cols[2].x + cols[2].w - 3, y + 36, { size: 7.5, color: '#666666' }); }
    text(mt.en, cols[3].x + 2, y + 6, { size: 9, width: cols[3].w - 4 });
    if (mt.ar) ar(mt.ar, cols[3].x + cols[3].w - 3, y + 20, { size: 9, maxWidth: cols[3].w - 6 });
    doc.roundedRect(cols[4].x + 4, y + 6, 30, 22, 3).lineWidth(0.5).fillAndStroke(/^#[0-9a-f]{6}$/i.test(l.hex || '') ? l.hex : '#cccccc', '#555555');
    text(String(l.hex || ''), cols[4].x + 1, y + 32, { size: 6.5, color: '#555555', width: cols[4].w });
    text(`${l.thicknessMm != null ? l.thicknessMm : ''}`, cols[5].x + 2, y + 8, { size: 10, bold: true });
    text(String(l.pieces != null ? l.pieces : ''), cols[6].x + 2, y + 8, { size: 10 });
    doc.font('Helvetica').fontSize(6.5).fillColor('#333333').text(String(l.file || ''), cols[7].x + 2, y + 4, { width: cols[7].w - 3, height: rowH - 8, ellipsis: true });
    y += rowH;
  });
  doc.moveTo(L, y).lineTo(R, y).lineWidth(0.5).strokeColor('#999999').stroke();

  // Totals and frame
  const depth = depthMm != null ? depthMm : Math.round(Math.max(0, ...list.map((l) => (l.zMm != null ? l.zMm : 0) + (Number(l.thicknessMm) || 0))) * 100) / 100
    || list.reduce((s, l) => s + (Number(l.thicknessMm) || 0), 0);
  y += 8;
  const fr = bi(frame);
  text(`Total depth of the stack: ${depth} mm`, L, y, { size: 9, bold: true });
  ar(`عمق الطبقات كلها: ${depth} مم`, R, y, { size: 9, bold: true });
  y += 14;
  text(`Frame: ${fr.en || 'none'}`, L, y, { size: 9 });
  ar(`الإطار: ${fr.ar || (fr.en ? fr.en : 'من غير')}`, R, y, { size: 9 });
  y += 18;

  // Finished piece and notes
  const bottom = doc.page.height - M - 12;
  const picH = Math.min(150, bottom - y);
  let notesX = L;
  let notesW = W;
  if (preview && picH > 60) {
    doc.rect(L, y, 110, picH).fill('#eeeeee');
    try { doc.image(preview, L + 2, y + 2, { fit: [106, picH - 16], align: 'center', valign: 'center' }); } catch (e) { /* unreadable picture */ }
    text('Finished piece', L + 2, y + picH - 12, { size: 7, color: '#555555' });
    ar('الشكل النهائي', L + 108, y + picH - 12, { size: 7, color: '#555555' });
    notesX = L + 122;
    notesW = W - 122;
  }
  const all = [...SHEET_NOTES, ...(notes || []).map(bi)];
  const noteH = Math.min(36, Math.floor((bottom - y) / Math.max(1, all.length)));
  all.forEach((t, i) => {
    const ny = y + i * noteH;
    text(`${i + 1}. ${t.en}`, notesX, ny, { size: 8, width: notesW });
    if (t.ar) ar(t.ar, notesX + notesW, ny + 11, { size: 8, maxWidth: notesW });
  });
  text('Cut files: red = cut, blue = placement guide, image = engrave. Real size in mm.', L, doc.page.height - M - 2, { size: 6.5, color: '#888888', width: W });

  doc.end();
  return done;
}

module.exports = { engravePng, cutSvg, laserSvg, cutReport, hasCutLines, layerCutSvg, layerReport, assemblyPdf, engraveOutlines, metalCut, dxfOfLoops, svgOfLayers, arabicText };
