#!/usr/bin/env node
'use strict';
// PROTOTYPE laser-cut drawings for the two wooden Ramadan lanterns (familyfanous, arabesquelantern).
//
// One parametric generator writes, into docs/lanterns/ (or --out):
//   <model>-body.svg / .dxf   every part of one lantern, 1:1 in mm, laid out flat (CUT / ENGRAVE / SCORE / NOTES)
//   <model>-assembly.svg      front elevation, LED + battery access (bayonet hatch), assembly steps (EN + AR)
//   slot-fit-test.svg / .dxf  a strip with slots 2.8 … 3.4 mm and a matching tab, to find --slot for the sheet
//   lanterns.json             the numbers (overall size, name area on the plaque, parameters)
//   README.md                 what each file is and how to regenerate
//
//   node scripts/lantern-drawings.js --thickness 3 --slot 3.1 --kerf 0.15
//
// Construction (both models): four lattice walls finger-jointed at the corners, tabs top and bottom; the walls are
// glued into a base (top plate on a low skirt box whose ends are the feet) and into a cap plate; a faceted pierced
// dome (four faces per tier) glued over two crossed spines that carry the hanging ring and are tabbed into the cap.
// The LED tea light sits in a pocket in the base and is reached from below through a twist-lock (bayonet) hatch,
// so the lantern can hang by its ring with the hatch locked. Proportions are measured from the approved mockups
// (scratchpad lanterns/tl.png and bl.png); overall height 300 mm from the feet to the top of the ring.
//
// Lattice and arabesque cut-outs are made on a fine grid (a distance field of the wood strokes, contoured with
// marching squares), so every web is at least --web mm wide before the kerf, no wood island can fall out, and
// slivers are dropped.
//
// No dependencies: plain Node. Everything here is a PROTOTYPE until the workshop has cut the fit test, measured
// the sheet and the LED, and confirmed the joints.

const fs = require('fs');
const path = require('path');

const TAU = Math.PI * 2;
const D2R = Math.PI / 180;

// ---------------------------------------------------------------------------------------------- parameters
const DEFAULTS = {
  thickness: 3, // nominal sheet thickness (mm): finger depth, tab length, layer stack
  slot: 3.1, // drawn slot width (mm) for every tab-and-slot joint
  kerf: 0.15, // laser kerf (mm): finger joints are compensated, webs are drawn web + kerf
  web: 3, // the narrowest wood web in the lattice after cutting (mm), never below 2.5
  ledDia: 40, // LED tea light diameter (mm)
  ledHeight: 20, // LED tea light height (mm), for the clearance check and the diagram
  ledClear: 1, // added to ledDia for the pocket
  sheetWidth: 600, // the layout's width (mm)
  res: 6, // lattice grid, cells per mm
  out: path.join(__dirname, '..', 'docs', 'lanterns'),
};
const ARG_KEYS = {
  thickness: 'thickness', slot: 'slot', kerf: 'kerf', web: 'web', 'led-dia': 'ledDia', 'led-height': 'ledHeight',
  'led-clearance': 'ledClear', 'sheet-width': 'sheetWidth', res: 'res', out: 'out',
};

function parseArgs(argv) {
  const o = { ...DEFAULTS };
  for (let i = 0; i < argv.length; i++) {
    const m = String(argv[i]).match(/^--([\w-]+)(?:=(.*))?$/);
    if (!m) throw new Error(`Unknown argument ${argv[i]}`);
    if (m[1] === 'help') { o.help = true; continue; }
    const key = ARG_KEYS[m[1]];
    if (!key) throw new Error(`Unknown option --${m[1]}`);
    const v = m[2] !== undefined ? m[2] : argv[++i];
    o[key] = key === 'out' ? v : Number(v);
    if (key !== 'out' && !Number.isFinite(o[key])) throw new Error(`--${m[1]} needs a number`);
  }
  return o;
}

function checkParams(p) {
  if (!(p.thickness >= 2.5 && p.thickness <= 3.6)) throw new Error('--thickness must be 2.5 … 3.6 mm (the design is for 3 mm sheet)');
  if (!(p.slot >= p.thickness - 0.4 && p.slot <= p.thickness + 0.8)) throw new Error('--slot must be within thickness −0.4 … +0.8 mm');
  if (!(p.kerf >= 0 && p.kerf <= 0.5)) throw new Error('--kerf must be 0 … 0.5 mm');
  if (!(p.web >= 2.5)) throw new Error('--web must be at least 2.5 mm (3 mm ply)');
  if (!(p.ledDia >= 20 && p.ledDia <= 60)) throw new Error('--led-dia must be 20 … 60 mm');
  if (!(p.res >= 3 && p.res <= 12)) throw new Error('--res must be 3 … 12');
}

// ---------------------------------------------------------------------------------------------- the two models
// All lengths in mm. Heights measured on the mockups (front view, perspective allowed for), scaled to 300 mm:
//   Family Fanous  ring 9.4 %, roof 18.1 %, body 64.6 %, base 7.9 %; body W/H 0.60; plaque 0.83 W × 0.69 body H
//   Arabesque Arch ring 8 %, roof 21 %, body 62.5 %, base 8.6 %; body W/H 0.65; nameplate 85 × 70 at 53 % of the body
const MODELS = {
  familyfanous: {
    id: 'familyfanous',
    title: 'Family Fanous',
    titleAr: 'فانوس العيلة',
    H: 300,
    W: 116, // body, outside of the walls (square plan)
    bodyH: 194,
    base: { skirtH: 21, footH: 8, footL: 18, skirtInset: 3, plateOv: 9, steps: [], pocketRings: 1 },
    cap: [{ ov: 3, walls: true, spines: true }],
    roof: { r: [43.5, 42, 36, 25, 13], z: [0, 15, 29, 40, 46] },
    ring: { od: 26, id: 16, stemW: 10 },
    walls: { style: 'stars', frame: 10, period: 24 },
    plaque: { kind: 'scallop', w: 96, h: 133, top: 19 },
  },
  arabesquelantern: {
    id: 'arabesquelantern',
    title: 'Arabesque Arch Lantern',
    titleAr: 'فانوس الأرابيسك',
    H: 300,
    W: 122,
    bodyH: 188,
    base: { skirtH: 17, footH: 6, footL: 18, skirtInset: 3, plateOv: 10, steps: [{ ov: 4 }, { ov: 4 }], pocketRings: 0 },
    cap: [{ ov: 3, walls: true, spines: false }, { ov: 6, walls: false, spines: true }],
    roof: { r: [54, 52.5, 45.5, 32, 13.5], z: [0, 15, 31, 44, 52] },
    ring: { od: 22, id: 13, stemW: 10 },
    walls: { style: 'arabesque', frame: 8, archFrame: 12, sideFrame: 11 },
    plaque: { kind: 'cartouche', w: 85, h: 70, centerY: 99 },
  },
  // Mashrabiya Lantern: slim, 90 × 90 body; wood (sage green) + gold mirror acrylic. Built by buildMashrabiya().
  mashrabiyalantern: {
    id: 'mashrabiyalantern',
    title: 'Mashrabiya Lantern',
    titleAr: 'فانوس المشربية',
    style: 'mashrabiya',
    H: 300,
    W: 90, // body, outside of the walls
    bodyH: 176,
    acrylicT: 2, // gold mirror acrylic (base strips, plaque backing, crescent layers)
    base: { skirtH: 14, step: 3, pocketRings: 1, steps: [] }, // plain skirt box, 3 mm wider than the body all round
    walls: { frame: 8, cols: 8, rows: 17, pad: 5.4 }, // cols/rows: half-cells across and down; pad: half-side of the diamond boss
    plaque: { backing: 68, wood: 62, lobes: 8, lobeK: 0.2, pad: 76, centreY: 98, nameW: 44, nameH: 30 },
    lid: { ov: 3, lightHole: 50, cordHole: 3.5, cordInset: 12 },
    dome: {
      ringOD: 72, ringID: 56, ringLayers: 2, // plain rings under the drum
      drumOD: 70, drumLayers: 5, diamonds: 14, tabW: 6, locatorID: 50, // drum strip height = drumLayers × thickness
      altBand: 6, altGap: 6, // alternative drum: ring width and the radial gap
      onionH: 34, onionProfile: [[0, 64], [0.1, 68.5], [0.22, 72], [0.4, 70], [0.55, 62], [0.7, 48], [0.85, 30], [1, 14]],
      crescentH: 44, minStem: 2,
    },
  },
  // Mihrab Lantern: wide and low, a pointed arch in every wall for a battery LED pillar candle, two mosque shapes and a
  // Ø70 wooden ball (not a laser part) on the roof; wood (warm white) + silver mirror acrylic. Built by buildMihrab().
  mihrablantern: {
    id: 'mihrablantern',
    title: 'Mihrab Lantern',
    titleAr: 'فانوس المحراب',
    style: 'mihrab',
    H: 300,
    W: 130, // body, outside of the walls
    bodyH: 150,
    acrylicT: 2, // silver mirror acrylic (the two crescent layers)
    base: { skirtH: 19, plateOv: 4, skirtInset: 3, footL: 18, footH: 7 }, // plate 4 mm wider than the body all round, plain skirt with feet
    candle: { dia: 50, height: 75, ringID: 52, ringW: 4 }, // bought battery LED pillar candle; locating ring on the base plate
    walls: { frame: 8, period: 16, archHalfW: 33, archBand: 6, rail: 12, openH: 100, padMargin: 2.5, plaqueTop: 10, minArchW: 62 },
    plaque: { w: 86, h: 26, nameW: 70, nameH: 16, border: 2 },
    roof: { ov: 5, cordHole: 3.5, cordInset: 12, rodHole: 4 },
    ring: { od: 30, id: 20 }, // ball locating ring on the roof
    mosque: {
      w: 60, h: 80, bodyTop: 44, domeHW: 15, ctrl1: [33, 34], ctrl2: [8, 17], tabW: 10, tabDx: 15,
      winW: 6.5, winPitch: 10, winCount: 5, winTop: 48, winBot: 60, period: 13, domeMargin: 4, yFront: 18,
      neckW: 5, neckH: 4, cres: { R: 9.5, d: 3.2, thick: 4.6 },
      braceL: 22, braceH: 28, braceU0: 6, braceU1: 16, braceV0: 5, braceV1: 15, // brace triangle: foot tab along u, edge tab along v
    },
    ball: { dia: 70, hole: 4, flat: 24, bandH: 5, bandProud: 1, deco: 8, decoDepth: 1 },
    crescent: { h: 45, R: 24, d: 6, thick: 8.6, starR: 7.5, starGap: 7, bridge: 3.5, foot: 9, footW: 10, slotW: 4.2, slotD: 8, minStem: 2 },
  },
};

// ---------------------------------------------------------------------------------------------- geometry helpers
const fx = (v) => (Math.round(v * 1000) / 1000).toString();
function arc(cx, cy, r, a0, a1, step = 0.35) {
  const n = Math.max(2, Math.ceil((Math.abs(a1 - a0) * r) / step));
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return pts;
}
function circle(cx, cy, r, step = 0.3) { const p = arc(cx, cy, r, 0, TAU, step); p.pop(); return p; }
function rect(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
function roundRect(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  return [
    ...arc(x + w - r, y + r, r, -Math.PI / 2, 0), ...arc(x + w - r, y + h - r, r, 0, Math.PI / 2),
    ...arc(x + r, y + h - r, r, Math.PI / 2, Math.PI), ...arc(x + r, y + r, r, Math.PI, 1.5 * Math.PI),
  ];
}
function area(p) { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i]; const b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
function bboxOf(polys) {
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  for (const p of polys) for (const [x, y] of p) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
}
const tr = (p, dx, dy) => p.map(([x, y]) => [x + dx, y + dy]);
const scalePts = (p, sx, sy, cx = 0, cy = 0) => p.map(([x, y]) => [cx + (x - cx) * sx, cy + (y - cy) * sy]);
const rot = (p, a, cx = 0, cy = 0) => { const c = Math.cos(a); const s = Math.sin(a); return p.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]); };
function dedupe(p, eps = 1e-6) {
  const out = [];
  for (const q of p) { const l = out[out.length - 1]; if (!l || Math.abs(l[0] - q[0]) > eps || Math.abs(l[1] - q[1]) > eps) out.push(q); }
  while (out.length > 1 && Math.abs(out[0][0] - out[out.length - 1][0]) < eps && Math.abs(out[0][1] - out[out.length - 1][1]) < eps) out.pop();
  return out;
}
function pip(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]; const [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax; const dy = by - ay; const l2 = dx * dx + dy * dy;
  let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const ex = ax + t * dx - px; const ey = ay + t * dy - py;
  return Math.sqrt(ex * ex + ey * ey);
}
/** Offset a convex polygon inward by d. */
function insetConvex(poly, d) {
  const s = area(poly) > 0 ? 1 : -1;
  const lines = poly.map((a, i) => {
    const b = poly[(i + 1) % poly.length]; const dx = b[0] - a[0]; const dy = b[1] - a[1]; const l = Math.hypot(dx, dy);
    const nx = (s * -dy) / l; const ny = (s * dx) / l;
    return { p: [a[0] + nx * d, a[1] + ny * d], v: [dx, dy] };
  });
  return lines.map((L, i) => {
    const M = lines[(i + lines.length - 1) % lines.length];
    const den = M.v[0] * L.v[1] - M.v[1] * L.v[0];
    const t = ((L.p[0] - M.p[0]) * L.v[1] - (L.p[1] - M.p[1]) * L.v[0]) / den;
    return [M.p[0] + M.v[0] * t, M.p[1] + M.v[1] * t];
  });
}
function quad(p0, p1, p2, n = 16) {
  const out = [];
  for (let i = 0; i <= n; i++) { const t = i / n; const u = 1 - t; out.push([u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]); }
  return out;
}
function cubic(p0, p1, p2, p3, n = 24) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n; const u = 1 - t;
    out.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]);
  }
  return out;
}
/** Closed outline through the cusps, each pair joined by an arc bulging outward (sagitta k × chord). */
function lobedOutline(cusps, k) {
  const s = area(cusps) > 0 ? 1 : -1;
  const out = [];
  for (let i = 0; i < cusps.length; i++) {
    const a = cusps[i]; const b = cusps[(i + 1) % cusps.length];
    const dx = b[0] - a[0]; const dy = b[1] - a[1]; const c = Math.hypot(dx, dy);
    const nin = [(s * -dy) / c, (s * dx) / c]; // inward normal
    const sag = k * c; const R = (c * c / 4 + sag * sag) / (2 * sag);
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const C = [m[0] + nin[0] * (R - sag), m[1] + nin[1] * (R - sag)];
    let a0 = Math.atan2(a[1] - C[1], a[0] - C[0]); let a1 = Math.atan2(b[1] - C[1], b[0] - C[0]);
    // take the sweep whose middle lies on the outward side
    let d = a1 - a0; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
    const mid = [C[0] + R * Math.cos(a0 + d / 2), C[1] + R * Math.sin(a0 + d / 2)];
    if ((mid[0] - m[0]) * nin[0] + (mid[1] - m[1]) * nin[1] > 0) d = d > 0 ? d - TAU : d + TAU;
    a1 = a0 + d;
    const pts = arc(C[0], C[1], R, a0, a1, 0.3); pts.pop();
    out.push(...pts);
  }
  return out;
}
/** Points of a mirrored shape: right half (top to bottom, x ≥ 0) + its mirror (bottom to top). */
function mirrorHalf(right) {
  const left = right.slice(1, -1).reverse().map(([x, y]) => [-x, y]);
  return [...right, ...left];
}
function fitTo(poly, w, h) {
  const b = bboxOf([poly]);
  return poly.map(([x, y]) => [((x - (b.x0 + b.x1) / 2) * w) / b.w, ((y - b.y0) * h) / b.h]);
}
/** Half-width of a polygon (symmetric about x = 0) at height y: the smallest |x| where y crosses an edge. */
function halfWidthAt(poly, y) {
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]; const b = poly[(i + 1) % poly.length];
    if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) {
      const x = a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]);
      if (Math.abs(x) < best) best = Math.abs(x);
    }
  }
  return best;
}
/** Douglas-Peucker for an open polyline. */
function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [i0, i1] = stack.pop(); let md = 0; let mi = -1;
    for (let i = i0 + 1; i < i1; i++) { const d = segDist(pts[i][0], pts[i][1], pts[i0][0], pts[i0][1], pts[i1][0], pts[i1][1]); if (d > md) { md = d; mi = i; } }
    if (md > tol) { keep[mi] = 1; stack.push([i0, mi], [mi, i1]); }
  }
  return pts.filter((_, i) => keep[i]);
}
function simplifyClosed(loop, tol) {
  if (loop.length < 8) return loop;
  let far = 0; let fd = 0;
  for (let i = 1; i < loop.length; i++) { const d = Math.hypot(loop[i][0] - loop[0][0], loop[i][1] - loop[0][1]); if (d > fd) { fd = d; far = i; } }
  const a = simplify(loop.slice(0, far + 1), tol); const b = simplify([...loop.slice(far), loop[0]], tol);
  return [...a.slice(0, -1), ...b.slice(0, -1)];
}

// ---------------------------------------------------------------------------------------------- lattice engine
/**
 * Holes of a lattice inside `win` (a polygon): wood = outside the window ∪ strokes (polylines, width strokeW) ∪
 * solids (polygons). Returns hole polygons. Wood islands not joined to the frame become holes; holes thinner than
 * 2·minR or smaller than minArea become wood.
 */
function latticeHoles({ win, strokes = [], strokeW, solids = [], res = 6, minArea = 10, minR = 1.0, neck = 0.75, tol = 0.04 }) {
  const b = bboxOf([win]);
  const pad = 2;
  const x0 = b.x0 - pad; const y0 = b.y0 - pad;
  const W = Math.ceil((b.w + 2 * pad) * res) + 1; const H = Math.ceil((b.h + 2 * pad) * res) + 1;
  const f = new Float32Array(W * H);
  const n = win.length; const BAND = 6; // exact distance within BAND mm of the window edge, ±BAND beyond
  const ins = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) {
    const py = y0 + j / res;
    const xs = []; // crossings of this row with the window: fast inside test
    for (let i = 0, k = n - 1; i < n; k = i++) {
      const [xi, yi] = win[i]; const [xk, yk] = win[k];
      if ((yi > py) !== (yk > py)) xs.push(xi + ((py - yi) * (xk - xi)) / (yk - yi));
    }
    xs.sort((a, c) => a - c);
    let inside = false; let xi = 0;
    for (let i = 0; i < W; i++) {
      const px = x0 + i / res;
      while (xi < xs.length && xs[xi] < px) { inside = !inside; xi++; }
      ins[j * W + i] = inside ? 1 : 0; f[j * W + i] = inside ? -BAND : BAND;
    }
  }
  for (let e = 0, k = n - 1; e < n; k = e++) {
    const [ax, ay] = win[k]; const [bx, by] = win[e];
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - BAND - x0) * res)); const i1 = Math.min(W - 1, Math.ceil((Math.max(ax, bx) + BAND - x0) * res));
    const j0 = Math.max(0, Math.floor((Math.min(ay, by) - BAND - y0) * res)); const j1 = Math.min(H - 1, Math.ceil((Math.max(ay, by) + BAND - y0) * res));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const idx = j * W + i; const d = segDist(x0 + i / res, y0 + j / res, ax, ay, bx, by);
      if (ins[idx]) { if (-d > f[idx]) f[idx] = -d; } else if (d < f[idx]) f[idx] = d;
    }
  }
  const hw = strokeW / 2;
  for (const line of strokes) {
    for (let s = 0; s + 1 < line.length; s++) {
      const [ax, ay] = line[s]; const [bx, by] = line[s + 1];
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - hw - 1 - x0) * res)); const i1 = Math.min(W - 1, Math.ceil((Math.max(ax, bx) + hw + 1 - x0) * res));
      const j0 = Math.max(0, Math.floor((Math.min(ay, by) - hw - 1 - y0) * res)); const j1 = Math.min(H - 1, Math.ceil((Math.max(ay, by) + hw + 1 - y0) * res));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const v = hw - segDist(x0 + i / res, y0 + j / res, ax, ay, bx, by);
        if (v > f[j * W + i]) f[j * W + i] = v;
      }
    }
  }
  for (const poly of solids) { // wood inside: +distance inside (exact within 3 mm of its edge), −distance outside
    const SB = 3; const sb = bboxOf([poly]);
    const i0 = Math.max(0, Math.floor((sb.x0 - SB - x0) * res)); const i1 = Math.min(W - 1, Math.ceil((sb.x1 + SB - x0) * res));
    const j0 = Math.max(0, Math.floor((sb.y0 - SB - y0) * res)); const j1 = Math.min(H - 1, Math.ceil((sb.y1 + SB - y0) * res));
    const sw = i1 - i0 + 1; const sv = new Float32Array(sw * (j1 - j0 + 1)); const sin = new Uint8Array(sv.length);
    for (let j = j0; j <= j1; j++) {
      const py = y0 + j / res; const xs = [];
      for (let e = 0, k = poly.length - 1; e < poly.length; k = e++) {
        const [xa, ya] = poly[e]; const [xb, yb] = poly[k];
        if ((ya > py) !== (yb > py)) xs.push(xa + ((py - ya) * (xb - xa)) / (yb - ya));
      }
      xs.sort((a, c) => a - c); let inside = false; let xi = 0;
      for (let i = i0; i <= i1; i++) {
        const px = x0 + i / res; while (xi < xs.length && xs[xi] < px) { inside = !inside; xi++; }
        const q = (j - j0) * sw + (i - i0); sin[q] = inside ? 1 : 0; sv[q] = inside ? SB : -SB;
      }
    }
    for (let e = 0, k = poly.length - 1; e < poly.length; k = e++) {
      const [ax, ay] = poly[k]; const [bx, by] = poly[e];
      const a0 = Math.max(i0, Math.floor((Math.min(ax, bx) - SB - x0) * res)); const a1 = Math.min(i1, Math.ceil((Math.max(ax, bx) + SB - x0) * res));
      const b0 = Math.max(j0, Math.floor((Math.min(ay, by) - SB - y0) * res)); const b1 = Math.min(j1, Math.ceil((Math.max(ay, by) + SB - y0) * res));
      for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) {
        const q = (j - j0) * sw + (i - i0); const d = segDist(x0 + i / res, y0 + j / res, ax, ay, bx, by);
        if (sin[q]) { if (d < sv[q]) sv[q] = d; } else if (-d > sv[q]) sv[q] = -d;
      }
    }
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const v = sv[(j - j0) * sw + (i - i0)]; if (v > f[j * W + i]) f[j * W + i] = v; }
  }
  // wood islands → holes (4-connected flood from the border, which is frame)
  const seen = new Uint8Array(W * H); const q = new Int32Array(W * H); let qh = 0; let qt = 0;
  const pushIf = (idx) => { if (!seen[idx] && f[idx] >= 0) { seen[idx] = 1; q[qt++] = idx; } };
  for (let i = 0; i < W; i++) { pushIf(i); pushIf((H - 1) * W + i); }
  for (let j = 0; j < H; j++) { pushIf(j * W); pushIf(j * W + W - 1); }
  while (qh < qt) {
    const idx = q[qh++]; const i = idx % W; const j = (idx - i) / W;
    if (i > 0) pushIf(idx - 1); if (i < W - 1) pushIf(idx + 1); if (j > 0) pushIf(idx - W); if (j < H - 1) pushIf(idx + W);
  }
  for (let idx = 0; idx < W * H; idx++) if (f[idx] >= 0 && !seen[idx]) f[idx] = -0.01;
  // opening of the holes by neck: drop hole necks narrower than 2·neck (they would burn or leave hairlines)
  if (neck > 0) {
    const g = new Float32Array(W * H).fill(-1e9); const rp = Math.ceil((neck + 0.5) * res);
    for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
      const idx = j * W + i; if (-f[idx] < neck) continue; g[idx] = Math.max(g[idx], -f[idx]);
      if (-f[idx - 1] >= neck && -f[idx + 1] >= neck && -f[idx - W] >= neck && -f[idx + W] >= neck) continue; // interior of the eroded set
      const dep = -f[idx];
      for (let dj = -rp; dj <= rp; dj++) for (let di = -rp; di <= rp; di++) {
        const jj = j + dj; const ii = i + di; if (jj < 0 || ii < 0 || jj >= H || ii >= W) continue;
        const v = dep - Math.hypot(di, dj) / res; const k = jj * W + ii; if (v > g[k]) g[k] = v;
      }
    }
    for (let idx = 0; idx < W * H; idx++) { if (f[idx] < 0) f[idx] = g[idx] > -1e8 ? Math.max(f[idx], -g[idx]) : 0.01; }
  }
  // small or thin holes → wood
  const lab = new Int32Array(W * H).fill(-1);
  for (let start = 0; start < W * H; start++) {
    if (f[start] >= 0 || lab[start] >= 0) continue;
    qh = 0; qt = 0; q[qt++] = start; lab[start] = start; let count = 0; let depth = 0;
    while (qh < qt) {
      const idx = q[qh++]; count++; if (-f[idx] > depth) depth = -f[idx];
      const i = idx % W; const j = (idx - i) / W;
      for (const nb of [i > 0 ? idx - 1 : -1, i < W - 1 ? idx + 1 : -1, j > 0 ? idx - W : -1, j < H - 1 ? idx + W : -1]) {
        if (nb >= 0 && f[nb] < 0 && lab[nb] < 0) { lab[nb] = start; q[qt++] = nb; }
      }
    }
    if (count / (res * res) < minArea || depth < minR) for (let k = 0; k < qt; k++) f[q[k]] = 0.01;
  }
  return marchingSquares(f, W, H, x0, y0, res).map((l) => simplifyClosed(l, tol)).filter((l) => l.length >= 3 && Math.abs(area(l)) >= minArea * 0.5);
}

function marchingSquares(f, W, H, x0, y0, res) {
  const pts = new Map(); // edge key → point
  const adj = new Map(); // edge key → [other keys]
  const P = (key, ia, ja, ib, jb) => {
    if (!pts.has(key)) {
      const va = f[ja * W + ia]; const vb = f[jb * W + ib]; const t = va / (va - vb);
      pts.set(key, [x0 + (ia + (ib - ia) * t) / res, y0 + (ja + (jb - ja) * t) / res]);
    }
    return key;
  };
  const link = (a, b) => { (adj.get(a) || adj.set(a, []).get(a)).push(b); (adj.get(b) || adj.set(b, []).get(b)).push(a); };
  for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) {
    const tl = f[j * W + i] < 0; const trr = f[j * W + i + 1] < 0; const br = f[(j + 1) * W + i + 1] < 0; const bl = f[(j + 1) * W + i] < 0;
    const c = (tl ? 8 : 0) | (trr ? 4 : 0) | (br ? 2 : 0) | (bl ? 1 : 0);
    if (c === 0 || c === 15) continue;
    const T = () => P(`h${i},${j}`, i, j, i + 1, j); const B = () => P(`h${i},${j + 1}`, i, j + 1, i + 1, j + 1);
    const L = () => P(`v${i},${j}`, i, j, i, j + 1); const R = () => P(`v${i + 1},${j}`, i + 1, j, i + 1, j + 1);
    const centre = (f[j * W + i] + f[j * W + i + 1] + f[(j + 1) * W + i + 1] + f[(j + 1) * W + i]) / 4 < 0;
    switch (c) {
      case 1: case 14: link(L(), B()); break;
      case 2: case 13: link(B(), R()); break;
      case 3: case 12: link(L(), R()); break;
      case 4: case 11: link(T(), R()); break;
      case 6: case 9: link(T(), B()); break;
      case 7: case 8: link(L(), T()); break;
      case 5: if (centre) { link(L(), T()); link(B(), R()); } else { link(T(), R()); link(L(), B()); } break;
      case 10: if (centre) { link(T(), R()); link(L(), B()); } else { link(L(), T()); link(B(), R()); } break;
      default: break;
    }
  }
  const used = new Set(); const loops = [];
  for (const start of adj.keys()) {
    if (used.has(start)) continue;
    const loop = []; let prev = null; let cur = start;
    while (cur && !used.has(cur)) {
      used.add(cur); loop.push(pts.get(cur));
      const nb = adj.get(cur); const next = nb.find((k) => k !== prev && !used.has(k)) || null;
      prev = cur; cur = next;
    }
    if (loop.length >= 3) loops.push(loop);
  }
  return loops;
}

// ---------------------------------------------------------------------------------------------- pattern strokes
/** The outline of an eight-point star {8/2} (two squares), tips at radius R. */
function starOutline(cx, cy, R, rot0 = 0) {
  const ri = R * Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8);
  const pts = [];
  for (let k = 0; k < 16; k++) { const a = rot0 + (k * Math.PI) / 8; const r = k % 2 ? ri : R; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  pts.push(pts[0]);
  return pts;
}
/** Eight-point-star strapwork over a box: stars on a square grid (period P) whose tips touch, so the holes are stars and four-armed crosses. */
function starStrokes(b, cx, cy, P) {
  const out = [];
  const i0 = Math.floor((b.x0 - cx) / P) - 1; const i1 = Math.ceil((b.x1 - cx) / P) + 1;
  const j0 = Math.floor((b.y0 - cy) / P) - 1; const j1 = Math.ceil((b.y1 - cy) / P) + 1;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const sx = cx + i * P; const sy = cy + j * P;
    out.push(starOutline(sx, sy, P / 2));
  }
  return out;
}
/**
 * Eight-point star holes in rows inside a convex window (already inset by a web), webs ≥ web between them. Always an
 * even number per row, so the facet's centre line (where it is glued to the spine) stays solid.
 */
function starRow(win, web) {
  const b = bboxOf([win]); const rows = Math.max(1, Math.floor(b.h / 22)); const out = [];
  const rh = b.h / rows;
  for (let r = 0; r < rows; r++) {
    const cy = b.y0 + rh * (r + 0.5);
    for (let R = Math.min(rh / 2 - 0.2, 9); R >= 2.5; R *= 0.9) {
      const pitch = 2 * R + web; let done = false;
      for (let n = 2 * Math.floor((b.w / pitch + 1) / 2); n >= 2 && !done; n -= 2) {
        const stars = []; for (let k = 0; k < n; k++) stars.push(starOutline((k - (n - 1) / 2) * pitch + (b.x0 + b.x1) / 2, cy, R, 0).slice(0, -1));
        if (stars.every((st) => st.every(([x, y]) => pip(x, y, win)))) { out.push(...stars); done = true; }
      }
      if (done) break;
    }
  }
  return out;
}
/** The narrowest gap (mm) between any two of the polygons (vertex to edge), ignoring pairs whose boxes are > limit apart. */
function minGap(polys, limit = 6) {
  const bb = polys.map((q) => bboxOf([q])); let best = Infinity;
  const vd = (A, B) => { let m = Infinity; for (const [x, y] of A) for (let i = 0, k = B.length - 1; i < B.length; k = i++) { const d = segDist(x, y, B[k][0], B[k][1], B[i][0], B[i][1]); if (d < m) m = d; } return m; };
  for (let i = 0; i < polys.length; i++) for (let j = i + 1; j < polys.length; j++) {
    const a = bb[i]; const c = bb[j];
    if (a.x0 - limit > c.x1 || c.x0 - limit > a.x1 || a.y0 - limit > c.y1 || c.y0 - limit > a.y1) continue;
    best = Math.min(best, vd(polys[i], polys[j]), vd(polys[j], polys[i]));
  }
  return best;
}
/** A spiral from radius r0 to r1 around c, starting at angle a0 (radians, y down), turning `turns` (negative = anticlockwise on screen). */
function spiral(c, r0, r1, a0, turns) {
  const n = Math.max(12, Math.ceil(Math.abs(turns) * 80));
  const out = [];
  for (let i = 0; i <= n; i++) { const t = i / n; const a = a0 + turns * TAU * t; const r = r0 + (r1 - r0) * Math.pow(t, 0.85); out.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); }
  return out;
}
const mirrorLine = (line, cx) => line.map(([x, y]) => [2 * cx - x, y]);
/** One heart of two curled scrolls (unit size: about 0.96 wide, from y −0.46 to the stem end at +0.95). */
const HEART_RIGHT = (() => {
  const a = cubic([0, 0.55], [0.1, 0.42], [0.48, 0.3], [0.48, -0.02], 16);
  const b = cubic([0.48, -0.02], [0.48, -0.33], [0.36, -0.47], [0.24, -0.47], 12).slice(1);
  const c = cubic([0.24, -0.47], [0.1, -0.47], [0.04, -0.37], [0.06, -0.27], 10).slice(1);
  const C = [0.2, -0.2]; const v = [0.06 - C[0], -0.27 - C[1]];
  const d = spiral(C, Math.hypot(v[0], v[1]), 0.06, Math.atan2(v[1], v[0]), -0.68).slice(1);
  return [...a, ...b, ...c, ...d];
})();
/** Rows of hearts (3 across, then 2 + two halves, staggered), joined by short stems, over a window. */
function heartStrokes(cx, top, bottom, hw, across = 3) {
  const s = (2 * hw) / across; const dy = 0.95 * s; const out = [];
  const rows = Math.ceil((bottom - top) / dy) + 2;
  for (let r = -1; r < rows; r++) {
    const y = top + 0.47 * s + r * dy; const odd = ((r % 2) + 2) % 2 === 1;
    for (let k = -3; k <= 3; k++) {
      const x = cx + (odd ? (k + 0.5) * s : k * s);
      if (Math.abs(x - cx) > hw + s) continue;
      const R = HEART_RIGHT.map(([u, v]) => [x + u * s, y + v * s]);
      out.push(R, mirrorLine(R, x), [[x, y + 0.5 * s], [x, y + 0.97 * s]]);
    }
  }
  return out;
}
// ---------------------------------------------------------------------------------------------- parts
function part(id, label, outline, extra = {}) {
  return { id, label, outline: dedupe(outline), holes: [], slots: [], engrave: [], score: [], notes: [], qty: 1, ...extra };
}
/**
 * A wall: outer width w, body height h (y 0 … h), finger joints t deep on both vertical edges (n segments; full
 * segments where (k even) === startFull), tabs t long on the top and bottom edges centred at tabXs.
 */
function wallOutline({ w, h, t, kerf, n, startFull, tabXs, tabW, topTabs = true, bottomTabs = true, feet = null }) {
  const full = (k) => (k % 2 === 0) === startFull;
  const bounds = (k) => { // y of boundary k (between segment k-1 and k), moved into the notch by kerf/2
    const y = (k * h) / n; if (k <= 0 || k >= n) return y;
    return full(k - 1) && !full(k) ? y + kerf / 2 : !full(k - 1) && full(k) ? y - kerf / 2 : y;
  };
  const xR = (k) => (full(k) ? w : w - t); const xL = (k) => (full(k) ? 0 : t);
  const pts = [[xL(0), 0]];
  if (topTabs) for (const c of tabXs) pts.push([c - tabW / 2, 0], [c - tabW / 2, -t], [c + tabW / 2, -t], [c + tabW / 2, 0]);
  pts.push([xR(0), 0]);
  for (let k = 1; k < n; k++) { const y = bounds(k); pts.push([xR(k - 1), y], [xR(k), y]); }
  pts.push([xR(n - 1), h]);
  if (feet) {
    const { footL, footH } = feet;
    pts.push([w - footL, h], [w - footL - 1.5, h - footH], [footL + 1.5, h - footH], [footL, h]);
  } else if (bottomTabs) for (const c of [...tabXs].reverse()) pts.push([c + tabW / 2, h], [c + tabW / 2, h + t], [c - tabW / 2, h + t], [c - tabW / 2, h]);
  pts.push([xL(n - 1), h]);
  for (let k = n - 1; k >= 1; k--) { const y = bounds(k); pts.push([xL(k), y], [xL(k - 1), y]); }
  return dedupe(pts);
}
/** Slots in a plate (centre cx, cy) for four walls of a W × W box: tabs at ±W/4 along each wall, wall thickness t. */
function boxSlots(cx, cy, W, t, slot, tabW) {
  const len = tabW + (slot - t); const d = W / 2 - t / 2; const out = [];
  for (const o of [-W / 4, W / 4]) {
    out.push(rect(cx + o - len / 2, cy - d - slot / 2, len, slot), rect(cx + o - len / 2, cy + d - slot / 2, len, slot));
    out.push(rect(cx - d - slot / 2, cy + o - len / 2, slot, len), rect(cx + d - slot / 2, cy + o - len / 2, slot, len));
  }
  return out;
}

const ARCH_K = 1.25; // two-centred pointed arch: radius = 1.25 × half-width (measured on the mockup: rise ≈ 1.2 × half-width)
/** Pointed arch (y down): spring line ys, half-width A around cx; returns the curve left spring → apex → right spring. */
function archCurve(cx, ys, A) { return archCurveOffset(cx, ys, A, 0); }

/** Crescent: disc (c, R) minus disc (c + d, r); outline. */
function crescent(cx, cy, R, dx, dy, r) {
  const ox = cx + dx; const oy = cy + dy; const d = Math.hypot(dx, dy);
  const a = (R * R - r * r + d * d) / (2 * d); const h = Math.sqrt(R * R - a * a);
  const ux = dx / d; const uy = dy / d;
  const mx = cx + a * ux; const my = cy + a * uy;
  const I1 = [mx - h * uy, my + h * ux]; const I2 = [mx + h * uy, my - h * ux];
  const angO = (p) => Math.atan2(p[1] - cy, p[0] - cx); const angI = (p) => Math.atan2(p[1] - oy, p[0] - ox);
  // outer arc from I1 to I2 the long way (away from the inner disc)
  let a1 = angO(I1); let a2 = angO(I2); const away = Math.atan2(-dy, -dx);
  let sweep = a2 - a1; while (sweep < 0) sweep += TAU;
  const midA = a1 + sweep / 2; const contains = Math.cos(midA - away) > 0;
  if (!contains) sweep -= TAU;
  const outer = arc(cx, cy, R, a1, a1 + sweep, 0.25);
  // inner arc back from I2 to I1, the part inside the outer disc
  let b1 = angI(I2); const b2 = angI(I1); let sw = b2 - b1; while (sw < 0) sw += TAU;
  const mb = b1 + sw / 2; if (Math.hypot(ox + r * Math.cos(mb) - cx, oy + r * Math.sin(mb) - cy) > R) sw -= TAU;
  const inner = arc(ox, oy, r, b1, b1 + sw, 0.25);
  return dedupe([...outer, ...inner.slice(1, -1)]);
}
function star5(cx, cy, R, r, a0 = -Math.PI / 2) {
  const pts = []; for (let k = 0; k < 10; k++) { const a = a0 + (k * Math.PI) / 5; const rr = k % 2 ? r : R; pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]); }
  return pts;
}
/** A leaf from base to tip, width w (two quadratic sides). */
function leaf(b, t, w) {
  const mx = (b[0] + t[0]) / 2; const my = (b[1] + t[1]) / 2; const dx = t[0] - b[0]; const dy = t[1] - b[1]; const l = Math.hypot(dx, dy);
  const nx = -dy / l; const ny = dx / l; const c1 = [mx + nx * w, my + ny * w]; const c2 = [mx - nx * w, my - ny * w];
  return dedupe([...quad(b, c1, t, 14), ...quad(t, c2, b, 14).slice(1)]);
}
/** The small floret above/below the arch nameplate (about 23 × 12 mm), pointing up (flip = pointing down). */
function floret(cx, cy, flip = false) {
  const s = flip ? -1 : 1; const P = (x, y) => [cx + x, cy + s * y];
  return [
    leaf(P(0, -1.7), P(0, -8), 2.6), // top petal
    leaf(P(1.7, -0.9), P(9, -4.6), 2.1), leaf(P(-1.7, -0.9), P(-9, -4.6), 2.1), // upper side petals
    leaf(P(1.8, 0.5), P(11.5, 0.6), 1.6), leaf(P(-1.8, 0.5), P(-11.5, 0.6), 1.6), // side petals
    leaf(P(0, 1.8), P(0, 4.6), 1.1), // drop
    circle(cx, cy, 1.1, 0.2), // centre
  ].map((p) => (flip ? p.slice().reverse() : p));
}

// ---------------------------------------------------------------------------------------------- stroke font (score)
const SEG = { a: [[0, 0], [1, 0]], b: [[1, 0], [1, 0.5]], c: [[1, 0.5], [1, 1]], d: [[0, 1], [1, 1]], e: [[0, 0.5], [0, 1]], f: [[0, 0], [0, 0.5]], g: [[0, 0.5], [1, 0.5]] };
const DIGITS = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
function strokeText(str, x, y, h) {
  const w = h * 0.55; const out = []; let cx = x;
  for (const ch of str) {
    if (ch === '.') { out.push([[cx, y + h], [cx + h * 0.12, y + h]]); cx += h * 0.35; continue; }
    const segs = DIGITS[ch]; if (!segs) { cx += w * 0.8; continue; }
    for (const s of segs) out.push(SEG[s].map(([u, v]) => [cx + u * w, y + v * h]));
    cx += w + h * 0.3;
  }
  return out;
}

/** The bayonet (twist-lock) hatch parts under the base plate, shared by every lantern; fills bay (sq, notchA, lugA, turn). */
function bayonetParts(model, p, bay) {
  const sq = 2 * bay.rl + 16; const c = sq / 2; const lugA = 30 * D2R; const notchA = 34 * D2R; const turn = 60 * D2R;
  const notchStarts = [0, 1, 2].map((k) => -Math.PI / 2 + (k * TAU) / 3 - notchA / 2);
  const withLobes = (r, rl, spans) => { // circle r with outward lobes to rl over the angular spans
    const pts = []; const step = 0.25;
    const sorted = spans.map(([a, b]) => [((a % TAU) + TAU) % TAU, ((a % TAU) + TAU) % TAU + (b - a)]).sort((x, y) => x[0] - y[0]);
    let a = sorted[sorted.length - 1][1] - TAU;
    for (const [s, e] of sorted) {
      pts.push(...arc(c, c, r, a, s, step));
      pts.push(...arc(c, c, rl, s, e, step));
      a = e;
    }
    return dedupe(pts);
  };
  const lugLayer = part(`${model.id}-bay-space`, 'Bayonet lug-space layer (under the base plate, laser side UP)', roundRect(0, 0, sq, sq, 3));
  lugLayer.holes.push(withLobes(bay.d0 / 2, bay.rl + 0.5, notchStarts.map((s) => [s - turn, s + notchA])));
  const lock = part(`${model.id}-bay-lock`, 'Bayonet lock layer (under the lug-space layer)', roundRect(0, 0, sq, sq, 3));
  lock.holes.push(withLobes(bay.d0 / 2, bay.rl + 0.3, notchStarts.map((s) => [s, s + notchA])));
  const lugDisc = part(`${model.id}-hatch-lugs`, 'Hatch 1: lug disc (top, the LED sits on it)', withLobes(bay.d0 / 2 - 0.2, bay.rl - 0.3, notchStarts.map((s) => [s + (notchA - lugA) / 2, s + (notchA + lugA) / 2])));
  const core = part(`${model.id}-hatch-core`, 'Hatch 2: core disc', circle(c, c, bay.d0 / 2 - 0.2));
  const gr = bay.d0 / 2 + 8; const grip = [];
  for (let k = 0; k < 360; k += 2) { const a = k * D2R; const rr = gr - (Math.cos(a * 16) > 0.6 ? 1.4 * (Math.cos(a * 16) - 0.6) / 0.4 : 0); grip.push([gr + rr * Math.cos(a), gr + rr * Math.sin(a)]); }
  const gp = part(`${model.id}-hatch-grip`, 'Hatch 3: grip disc (engraving faces DOWN; arrow = lock)', grip);
  // engraved twist arrow (clockwise seen from below = lock) and a padlock
  const ar = []; const ra = gr * 0.62; const a0 = -150 * D2R; const a1 = -40 * D2R;
  const outer = arc(gr, gr, ra + 1.4, a0, a1, 0.3); const innerA = arc(gr, gr, ra - 1.4, a1, a0, 0.3);
  const tip = [gr + ra * Math.cos(a1 + 0.32), gr + ra * Math.sin(a1 + 0.32)];
  const h1 = [gr + (ra + 3.6) * Math.cos(a1), gr + (ra + 3.6) * Math.sin(a1)]; const h2 = [gr + (ra - 3.6) * Math.cos(a1), gr + (ra - 3.6) * Math.sin(a1)];
  ar.push(dedupe([...outer, h1, tip, h2, ...innerA]));
  const lx = gr - 4; const ly = gr + 4;
  ar.push(rect(lx, ly + 4, 8, 6.5));
  const sh = [...arc(lx + 4, ly + 3.6, 3.4, Math.PI, TAU, 0.25), ...arc(lx + 4, ly + 3.6, 2.2, TAU, Math.PI, 0.25)];
  ar.push(dedupe(sh));
  gp.engrave = ar;
  Object.assign(bay, { sq, notchA, lugA, turn });
  return [lugLayer, lock, lugDisc, core, gp];
}

// ---------------------------------------------------------------------------------------------- one lantern
function build(model, p) {
  const t = p.thickness; const W = model.W; const Hb = model.bodyH;
  const webDrawn = p.web + p.kerf; // webs grow back to p.web after the laser takes kerf/2 from each side
  const parts = [];
  const lat = (o) => latticeHoles({ res: p.res, strokeW: webDrawn, ...o });
  const tabW = 16; const tabXs = [W / 4, (3 * W) / 4];
  const nF = Math.max(5, 2 * Math.round(Hb / 22 / 2) + 1);

  // --- stack heights (z up from the floor)
  const B = model.base; const steps = B.steps.length;
  const plateW = W + 2 * B.plateOv; const skirtW = plateW - 2 * B.skirtInset;
  const zPlateBottom = B.skirtH; const zBaseTop = B.skirtH + t * (1 + steps);
  const capT = t * model.cap.length;
  const R = model.roof; const zn = R.z[R.z.length - 1];
  const ring = model.ring;
  let stem = model.H - (zBaseTop + Hb + capT + zn + t + ring.od);
  if (stem < 1) { // a thick sheet: the ring gets a little smaller so the total stays 300
    ring.od = Math.round((ring.od + stem - 1) * 10) / 10; ring.id = Math.min(ring.id, ring.od - 9); stem = 1;
    if (ring.od < 18) throw new Error(`${model.id}: no room for the ring with thickness ${t}`);
  }
  const Z = { zPlateBottom, zBaseTop, zBodyTop: zBaseTop + Hb, zCapTop: zBaseTop + Hb + capT, zRoofTop: zBaseTop + Hb + capT + zn, stem };

  // --- walls
  const plaque = makePlaque(model);
  const wallFrame = model.walls.frame;
  const walls = [
    { id: 'front', label: 'Wall FRONT', startFull: true },
    { id: 'back', label: 'Wall BACK', startFull: true },
    { id: 'left', label: 'Wall LEFT', startFull: false },
    { id: 'right', label: 'Wall RIGHT', startFull: false },
  ];
  for (const wl of walls) {
    const outline = wallOutline({ w: W, h: Hb, t, kerf: p.kerf, n: nF, startFull: wl.startFull, tabXs, tabW });
    const pt = part(`${model.id}-wall-${wl.id}`, wl.label, outline);
    if (model.walls.style === 'stars') {
      const win = rect(wallFrame, wallFrame, W - 2 * wallFrame, Hb - 2 * wallFrame);
      const solids = [];
      if (wl.id === 'front') {
        const pl = tr(plaque.outline, W / 2, model.plaque.top);
        solids.push(scalePts(pl, (model.plaque.w - 4) / model.plaque.w, (model.plaque.h - 4) / model.plaque.h, W / 2, model.plaque.top + model.plaque.h / 2));
        pt.score.push({ pts: scalePts(pl, (model.plaque.w - 3) / model.plaque.w, (model.plaque.h - 3) / model.plaque.h, W / 2, model.plaque.top + model.plaque.h / 2), closed: true });
      }
      const P = model.walls.period;
      pt.holes = lat({ win, strokes: starStrokes(bboxOf([win]), W / 2, Hb / 2, P), solids });
    } else {
      const front = wl.id === 'front';
      const A = W / 2 - t - 1; const fw = model.walls.archFrame;
      let win; let strokes;
      if (front) {
        const ys = 1 + archRise(A); // outer apex 1 mm below the top
        const winCurve = archCurveOffset(W / 2, ys, A, fw - 1.5);
        win = [...winCurve, [W / 2 + (A - fw + 1.5), Hb - wallFrame], [W / 2 - (A - fw + 1.5), Hb - wallFrame]];
        const top = bboxOf([winCurve]).y0;
        strokes = heartStrokes(W / 2, top + 2, Hb - wallFrame, A - fw + 1.5, 3);
        const np = tr(plaque.outline, W / 2, model.plaque.centerY - model.plaque.h / 2);
        const solids = [scalePts(np, (model.plaque.w - 4) / model.plaque.w, (model.plaque.h - 4) / model.plaque.h, W / 2, model.plaque.centerY)];
        pt.holes = lat({ win, strokes, solids });
        pt.score.push({ pts: scalePts(np, (model.plaque.w - 3) / model.plaque.w, (model.plaque.h - 3) / model.plaque.h, W / 2, model.plaque.centerY), closed: true });
        // where the arch overlay goes (1 mm inside its outer edge; hidden once glued)
        const ov = archCurveOffset(W / 2, ys, A, 1);
        pt.score.push({ pts: [[ov[0][0], Hb - 1], ...ov, [ov[ov.length - 1][0], Hb - 1]], closed: false });
        model._arch = { ys, A, fw };
      } else {
        const a = W / 2 - model.walls.sideFrame; const apex = 12; const ys = apex + archRise(a);
        const c = archCurve(W / 2, ys, a);
        win = [...c, [W / 2 + a, Hb - 12], [W / 2 - a, Hb - 12]];
        strokes = heartStrokes(W / 2, apex + 2, Hb - 12, a, 3);
        pt.holes = lat({ win, strokes });
      }
    }
    parts.push(pt);
  }

  // --- plaque / nameplate
  {
    const pl = part(`${model.id}-plaque`, model.plaque.kind === 'scallop' ? 'Family plaque (front, glued on)' : 'Nameplate (in the arch, glued on)', plaque.outline);
    pl.engrave = plaque.engrave;
    pl.notes.push({ dashed: rect(plaque.nameArea.x, plaque.nameArea.y, plaque.nameArea.w, plaque.nameArea.h), text: `name area ${plaque.nameArea.w} × ${plaque.nameArea.h}` });
    parts.push(pl);
  }
  // --- arch overlay (Arabesque)
  if (model._arch) {
    const { ys, A, fw } = model._arch; const cx = 0;
    const outer = archCurve(cx, ys, A); const inner = archCurveOffset(cx, ys, A, fw);
    const bot = Hb;
    const outline = [[-A, bot], ...outer, [A, bot], [A - fw, bot], ...inner.slice().reverse(), [-(A - fw), bot]];
    parts.push(part(`${model.id}-arch`, 'Arch overlay (front, light wood, glued on)', outline));
  }

  // --- cap plates
  const r0 = R.r[0];
  const alphas = []; for (let i = 0; i + 1 < R.r.length; i++) alphas.push(Math.atan2(R.z[i + 1] - R.z[i], R.r[i] - R.r[i + 1]));
  const spineOff = (i) => { // inner surface of the facets at the mid-plane, level i
    const as = [alphas[i - 1], alphas[i]].filter((a) => a !== undefined);
    return R.r[i] - Math.max(...as.map((a) => t / Math.sin(a))) - 0.3;
  };
  const hw0 = spineOff(0);
  const spineTabW = 10; const spineTabX = hw0 * 0.55;
  model.cap.forEach((layer, li) => {
    const S = W + 2 * layer.ov; const c = S / 2;
    const pt = part(`${model.id}-cap-${li + 1}`, model.cap.length > 1 ? `Cap layer ${li + 1} (${li ? 'top' : 'bottom'})` : 'Cap plate', roundRect(0, 0, S, S, 1.5));
    if (layer.walls) pt.slots.push(...boxSlots(c, c, W, t, p.slot, tabW));
    if (layer.spines) {
      const len = spineTabW + (p.slot - t);
      for (const s of [-1, 1]) {
        pt.slots.push(rect(c + s * spineTabX - len / 2, c - p.slot / 2, len, p.slot)); // spine A (left–right)
        pt.slots.push(rect(c - p.slot / 2, c + s * spineTabX - len / 2, p.slot, len)); // spine B (front–back)
      }
      const bar = 6; const rw = r0 - t - 4;
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        const x = sx > 0 ? c + bar : c - rw; const y = sy > 0 ? c + bar : c - rw;
        pt.holes.push(roundRect(x, y, rw - bar, rw - bar, 3));
      }
    } else {
      const o = W / 2 - t - 5; pt.holes.push(roundRect(c - o, c - o, 2 * o, 2 * o, 4));
    }
    parts.push(pt);
  });

  // --- roof facets (4 per tier), cut to the inner hip so the corners meet inside; tier ends shortened by t·tan(β/2)
  const facets = [];
  for (let i = 0; i < alphas.length; i++) {
    const a = alphas[i]; const ri = R.r[i]; const rj = R.r[i + 1]; const L = Math.hypot(R.z[i + 1] - R.z[i], ri - rj);
    const db = i > 0 ? t * Math.tan((alphas[i - 1] - a) / 2) : 0;
    const dt = i + 1 < alphas.length ? t * Math.tan((a - alphas[i + 1]) / 2) : 0;
    const hwAt = (s) => ri - (ri - rj) * (s / L) - t * Math.sin(a);
    const sB = db; const sT = L - dt;
    const trap = [[-hwAt(sT), L - sT], [hwAt(sT), L - sT], [hwAt(sB), L - sB], [-hwAt(sB), L - sB]];
    const margin = 3.2;
    const win = insetConvex(trap, margin);
    const ok = area(win) * Math.sign(area(trap)) > 40;
    const wb = bboxOf([win]);
    const holes = ok ? starRow(win, p.web + p.kerf) : [];
    facets.push({ i, a, L, sB, sT, trap, holes, hwAt });
    for (let k = 0; k < 4; k++) {
      const pt = part(`${model.id}-roof-${i + 1}-${k + 1}`, `Roof tier ${i + 1} (${k + 1}/4)`, trap);
      pt.holes = holes.map((h) => h.slice());
      parts.push(pt);
    }
  }

  // --- spines (A carries the ring, left–right; B front–back), half-lapped at the centre
  const prof = R.r.map((_, i) => [spineOff(i), -R.z[i]]); // [half-width, y]
  const halfY = -zn / 2;
  // the ring stem passes the collar; on a thicker sheet the dome's top gets narrower inside, so the stem follows
  const sw = Math.min(ring.stemW, Math.floor((2 * prof[prof.length - 1][0] - 1) * 10) / 10);
  if (sw < 6) throw new Error(`${model.id}: roof top too narrow for the ring stem at thickness ${t}`);
  const spineBottom = (withNotch) => {
    const pts = [[hw0, 0]];
    for (const s of [1, -1]) { // right to left
      const x = s * spineTabX;
      pts.push([x + spineTabW / 2, 0], [x + spineTabW / 2, t], [x - spineTabW / 2, t], [x - spineTabW / 2, 0]);
      if (s === 1 && withNotch) pts.push([p.slot / 2, 0], [p.slot / 2, halfY], [-p.slot / 2, halfY], [-p.slot / 2, 0]);
    }
    pts.push([-hw0, 0]);
    return pts;
  };
  const leftSide = prof.map(([x, y]) => [-x, y]); // bottom → top
  const rightSide = prof.map(([x, y]) => [x, y]).reverse(); // top → bottom
  {
    // A: left profile up, stem, ring, stem, right profile down, bottom with tabs and the notch from below
    const yTopRoof = -zn; const yCollarTop = yTopRoof - t; const ringCy = yCollarTop - stem - ring.od / 2; const ro = ring.od / 2;
    const ay = Math.asin(Math.min(1, sw / 2 / ro));
    const yJoin = ringCy + ro * Math.cos(ay);
    const ringArc = arc(0, ringCy, ro, Math.PI / 2 + ay, Math.PI / 2 - ay + TAU, 0.3);
    const outline = [...leftSide, [-sw / 2, yTopRoof], [-sw / 2, yJoin], ...ringArc, [sw / 2, yJoin], [sw / 2, yTopRoof], ...rightSide, ...spineBottom(true)];
    const pt = part(`${model.id}-spine-a`, 'Spine A + hanging ring (left–right)', outline);
    pt.holes.push(circle(0, ringCy, ring.id / 2));
    const win = [...leftSide, ...rightSide].map(([x, y]) => [x, y]);
    const winIn = insetConvex(win.filter((q, k) => k === 0 || q[0] !== win[k - 1][0] || q[1] !== win[k - 1][1]), 5.5);
    pt.holes.push(...lat({ win: winIn, solids: [rect(-(p.slot / 2 + 5), -zn - 5, p.slot + 10, zn + 10)] }));
    parts.push(pt);
    // B: notch from the top
    const outlineB = [...leftSide, [-p.slot / 2, yTopRoof], [-p.slot / 2, halfY], [p.slot / 2, halfY], [p.slot / 2, yTopRoof], ...rightSide, ...spineBottom(false)];
    const pb = part(`${model.id}-spine-b`, 'Spine B (front–back)', outlineB);
    pb.holes.push(...lat({ win: winIn, solids: [rect(-(p.slot / 2 + 5), -zn - 5, p.slot + 10, zn + 10)] }));
    parts.push(pb);
  }
  // --- collar on top of the dome, the ring stem through it
  {
    const cw = R.r[R.r.length - 1] + 1.5; const len = sw + (p.slot - t);
    const pt = part(`${model.id}-collar`, 'Collar (top of the dome)', roundRect(0, 0, 2 * cw, 2 * cw, 1.5));
    pt.slots.push(rect(cw - len / 2, cw - p.slot / 2, len, p.slot));
    parts.push(pt);
  }

  // --- base: step plates (Arabesque), top plate, skirt boards with feet, LED pocket and bayonet hatch
  const led = { hole: p.ledDia + p.ledClear };
  const bay = { d0: p.ledDia + 10 };
  bay.rl = bay.d0 / 2 + 4; // lug radius
  B.steps.forEach((st, si) => {
    const S = W + 2 * st.ov; const c = S / 2;
    const pt = part(`${model.id}-step-${si + 1}`, `Base step ${si + 1} (${si === 0 ? 'top, walls slot in' : 'under step 1'})`, roundRect(0, 0, S, S, 1.5));
    if (si === 0) pt.slots.push(...boxSlots(c, c, W, t, p.slot, tabW));
    pt.holes.push(circle(c, c, led.hole / 2));
    parts.push(pt);
  });
  {
    const c = plateW / 2;
    const pt = part(`${model.id}-base-plate`, 'Base top plate', roundRect(0, 0, plateW, plateW, 2));
    if (!steps) pt.slots.push(...boxSlots(c, c, W, t, p.slot, tabW));
    pt.slots.push(...boxSlots(c, c, skirtW, t, p.slot, 14));
    pt.holes.push(circle(c, c, led.hole / 2));
    parts.push(pt);
  }
  for (let k = 0; k < B.pocketRings; k++) {
    const od = led.hole + 12;
    const pt = part(`${model.id}-pocket-${k + 1}`, 'LED pocket ring (on the base plate)', circle(od / 2, od / 2, od / 2));
    pt.holes.push(circle(od / 2, od / 2, led.hole / 2));
    parts.push(pt);
  }
  const skH = B.skirtH; const nS = 3;
  for (const [k, sf] of [['front', true], ['back', true], ['left', false], ['right', false]]) {
    const outline = wallOutline({ w: skirtW, h: skH, t, kerf: p.kerf, n: nS, startFull: sf, tabXs: [skirtW / 4, (3 * skirtW) / 4], tabW: 14, feet: { footL: B.footL, footH: B.footH } });
    parts.push(part(`${model.id}-skirt-${k}`, `Base skirt ${k.toUpperCase()} (feet at the ends)`, outline));
  }
  // bayonet: lug-space layer and lock layer glued under the base plate; the hatch (3 discs) twists in from below
  parts.push(...bayonetParts(model, p, bay));

  const dims = {
    W: Math.max(plateW, W + 2 * Math.max(...model.cap.map((l) => l.ov))), D: 0, H: model.H,
    body: { W, D: W, H: Hb }, baseH: zBaseTop, capT, roofH: zn, collarT: t, ringOD: ring.od, stem: Math.round(stem * 10) / 10,
    plate: plateW, skirt: skirtW,
  };
  dims.D = dims.W;
  return { model, parts, Z, dims, plaque, facets, led, bay, p, stemW: sw };
}
const archRise = (A) => { const c = archCurve(0, 0, A); return -bboxOf([c]).y0; };
function archCurveOffset(cx, ys, A, inset) {
  // the curve `inset` mm inside the arch of half-width A (concentric arcs)
  const R = ARCH_K * A; const Cx = cx - A + R; const r = R - inset;
  const aApex = TAU - Math.acos((cx - Cx) / r);
  const left = arc(Cx, ys, r, Math.PI, aApex, 0.3);
  const right = left.slice(0, -1).reverse().map(([x, y]) => [2 * cx - x, y]);
  return [...left, ...right];
}

/** The plaque outline (x centred, y from 0 at the top), its engraving and the blank name area. */
function makePlaque(model) {
  const pq = model.plaque;
  if (pq.kind === 'scallop') {
    const right = [[0, 0], [17, 12], [34, 20], [45, 38], [48, 64], [45, 92], [36, 110], [20, 122], [0, 133]];
    let outline = lobedOutline(mirrorHalf(right), 0.16);
    outline = fitTo(outline, pq.w, pq.h);
    const k = pq.h / 133;
    const engrave = [crescent(-2 * k, 40 * k, 15.5, 6.5, -5.5, 12.8), star5(7.5 * k, 34 * k, 5.2, 2.2)];
    const eb = bboxOf(engrave);
    const ya = Math.ceil(eb.y1 + 6); const margin = 5;
    let best = null;
    for (let yb = ya + 20; yb < pq.h - 6; yb += 0.5) {
      let hw = Infinity; for (let y = ya; y <= yb; y += 0.5) hw = Math.min(hw, halfWidthAt(outline, y));
      const w = Math.floor(2 * (hw - margin)); const h = Math.floor(yb - ya);
      if (!best || w * h > best.w * best.h) best = { x: -w / 2, y: ya, w, h };
    }
    return { outline, engrave, nameArea: best };
  }
  // cartouche as in the mockup: ogee point top and bottom, a lobe on each shoulder, rounded corners, bulging sides
  const arcThrough = (a, b, k) => { // arc from a to b bulging to the right of a→b (outward for this clockwise half)
    const dx = b[0] - a[0]; const dy = b[1] - a[1]; const c = Math.hypot(dx, dy); const nout = [-dy / c, dx / c];
    const sag = k * c; const R = (c * c / 4 + sag * sag) / (2 * sag); const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const C = [m[0] - nout[0] * (R - sag), m[1] - nout[1] * (R - sag)];
    const a0 = Math.atan2(a[1] - C[1], a[0] - C[0]); let a1 = Math.atan2(b[1] - C[1], b[0] - C[0]);
    let d = a1 - a0; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
    return arc(C[0], C[1], R, a0, a0 + d, 0.3);
  };
  const half = [
    ...cubic([0, 0], [4.5, 0.4], [9, 6.2], [15, 6.6], 16),
    ...arcThrough([15, 6.6], [32, 8.2], 0.16).slice(1),
    ...arcThrough([32, 8.2], [40.5, 19], 0.3).slice(1),
    ...arcThrough([40.5, 19], [40.5, 51], 0.07).slice(1),
    ...arcThrough([40.5, 51], [32, 61.8], 0.3).slice(1),
    ...arcThrough([32, 61.8], [15, 63.4], 0.16).slice(1),
    ...cubic([15, 63.4], [9, 63.8], [4.5, 69.6], [0, 70], 16).slice(1),
  ];
  const outline = fitTo(mirrorHalf(dedupe(half)), pq.w, pq.h);
  const engrave = [...floret(0, 17.5 * pq.h / 70), ...floret(0, 52.5 * pq.h / 70, true)];
  const top = floret(0, 17.5 * pq.h / 70); const bot = floret(0, 52.5 * pq.h / 70, true);
  const ya = Math.ceil(bboxOf(top).y1 + 2.5); const yb = Math.floor(bboxOf(bot).y0 - 2.5);
  let hw = Infinity; for (let y = ya; y <= yb; y += 0.5) hw = Math.min(hw, halfWidthAt(outline, y));
  const w = Math.floor(2 * (hw - 6));
  return { outline, engrave, nameArea: { x: -w / 2, y: ya, w, h: yb - ya } };
}

// ---------------------------------------------------------------------------------------------- Mashrabiya Lantern
// Slim square lantern: lattice walls (a 45° grid with a diamond at every second crossing), a plain skirt box wrapped in
// gold mirror acrylic, a name plaque on a gold backing, and a dome of two plain rings, a lattice drum, an onion of
// stacked rings and a three-layer acrylic crescent on a Ø3 pin. Wood parts go to <id>-body, acrylic to <id>-acrylic.
// Every size is a named value in MODELS.mashrabiyalantern; the sheet thickness only changes the ring counts and the
// pin stem (the pin stem takes up the difference, so the height stays 300).

/** Eight-lobed scalloped disc, D across the lobes, centred on 0,0 (a lobe on each axis). */
function scallopDisc(D, lobes = 8, k = 0.2) {
  const cusps = [];
  for (let i = 0; i < lobes; i++) { const a = ((i + 0.5) * TAU) / lobes; cusps.push([30 * Math.cos(a), 30 * Math.sin(a)]); }
  const o = lobedOutline(cusps, k);
  let rmax = 0; for (const [x, y] of o) rmax = Math.max(rmax, Math.hypot(x, y));
  return o.map(([x, y]) => [(x * D) / 2 / rmax, (y * D) / 2 / rmax]);
}
/** Bars of a 45° grid over a box at (ox, oy): crossings every q mm on both axes where (i + j) is even. */
function diagonalGrid(ox, oy, w, h, q) {
  const out = []; const m = Math.ceil((w + h) / (2 * q)) + 1;
  for (let k = -m; k <= m; k++) {
    const c = 2 * q * k;
    out.push([[ox - 4, oy + c + 4], [ox + w + 4, oy + c - w - 4]]); // x + y = c
    out.push([[ox - 4, oy - c - 4], [ox + w + 4, oy - c + w + 4]]); // x − y = c
  }
  return out;
}
/** Diameter of onion ring i of n (0 = bottom) from the profile [[height fraction, diameter], …], to 0.5 mm. */
function onionDia(profile, i, n) {
  const f = (i + 0.5) / n;
  for (let k = 0; k + 1 < profile.length; k++) {
    const [f0, d0] = profile[k]; const [f1, d1] = profile[k + 1];
    if (f >= f0 && f <= f1) { const u = (f - f0) / (f1 - f0); const s = u * u * (3 - 2 * u); return Math.round((d0 + (d1 - d0) * s) * 2) / 2; }
  }
  return profile[profile.length - 1][1];
}
/** Crescent (horns up) of total height h with a small foot that has a slot for the pin; x centred on 0, y from 0 (horn tips) down. */
function crescentWithFoot(h, p) {
  const raw = crescent(0, 0, 16, 2.8, -7.6, 14.2);
  const b = bboxOf([raw]); const foot = 6; const k = (h - foot) / b.h;
  const poly = raw.map(([x, y]) => [x * k, (y - b.y0) * k]);
  const cb = bboxOf([poly]); const yb = cb.y1; const fw = 9; const sw = p.pinHole; const sd = 8;
  const n = poly.length; let imax = 0; for (let i = 1; i < n; i++) if (poly[i][1] > poly[imax][1]) imax = i;
  const inRun = (i) => Math.abs(poly[(i + n) % n][0]) <= fw / 2;
  let i0 = imax; while (inRun(i0 - 1) && imax - i0 < n) i0--; let i1 = imax; while (inRun(i1 + 1) && i1 - imax < n) i1++;
  const yL = poly[(i0 + n) % n][1]; const yR = poly[(i1 + n) % n][1]; const yf = yb + foot;
  let path = [[-fw / 2, yL], [-fw / 2, yf], [-sw / 2, yf], [-sw / 2, yf - sd], [sw / 2, yf - sd], [sw / 2, yf], [fw / 2, yf], [fw / 2, yR]];
  if (poly[(imax + 1) % n][0] < poly[(imax - 1 + n) % n][0]) path = path.reverse();
  const rest = []; for (let i = i1 + 1; i < i0 + n; i++) rest.push(poly[((i % n) + n) % n]);
  return dedupe([...rest, ...path]);
}

function buildMashrabiya(model, p) {
  const t = p.thickness; const W = model.W; const Hb = model.bodyH; const B = model.base; const D = model.dome;
  const lid = model.lid; const PQ = model.plaque; const at = model.acrylicT; const wl = model.walls;
  const webDrawn = p.web + p.kerf;
  const parts = [];
  const acr = (id, label, outline) => part(id, label, outline, { material: 'acrylic' });
  const tabW = 16; const tabXs = [W / 4, (3 * W) / 4];
  const nF = Math.max(5, 2 * Math.round(Hb / 22 / 2) + 1);

  // --- stack heights (z up from the table)
  const skirtW = W + 2 * B.step; const plateW = skirtW; const lidS = W + 2 * lid.ov; const baseW = skirtW + 2 * at;
  const zPlate = B.skirtH; const zBaseTop = zPlate + t; const zBodyTop = zBaseTop + Hb; const zLidTop = zBodyTop + t;
  const zRingsTop = zLidTop + D.ringLayers * t; const drumH = D.drumLayers * t; const zDrumTop = zRingsTop + drumH;
  const nOn = Math.max(6, Math.round(D.onionH / t)); const zOnionTop = zDrumTop + nOn * t;
  let crH = D.crescentH; let stem = model.H - zOnionTop - crH;
  if (stem < D.minStem) { // a thick sheet: the crescent gets a little shorter so the total stays 300
    crH = Math.round((crH - (D.minStem - stem)) * 10) / 10;
    if (crH < 36) throw new Error(`${model.id}: no room for the crescent with thickness ${t}`);
  }
  stem = model.H - zOnionTop - crH;
  const Z = { zPlateBottom: zPlate, zBaseTop, zBodyTop, zLidTop, zRingsTop, zDrumTop, zOnionTop, zCrescent: zOnionTop + stem };
  const led = { hole: p.ledDia + p.ledClear };
  const bay = { d0: p.ledDia + 10 }; bay.rl = bay.d0 / 2 + 4;
  const pinHole = 3.2; const slotD = 8;

  // --- plaque shapes (centred on 0,0): gold backing, wood plaque, the pad behind them on the wall
  const backing = scallopDisc(PQ.backing, PQ.lobes, PQ.lobeK);
  const woodPlaque = scallopDisc(PQ.wood, PQ.lobes, PQ.lobeK);
  const padShape = scallopDisc(PQ.pad, PQ.lobes, PQ.lobeK);
  // the name area is centred on the plaque (x, y relative to the plaque centre); fromTop is measured from the plaque top
  const nameArea = { x: -PQ.nameW / 2, y: -PQ.nameH / 2, w: PQ.nameW, h: PQ.nameH, fromTop: PQ.wood / 2 - PQ.nameH / 2 };

  // --- walls: plain frame, lattice window with a whole number of half-cells
  const q = (W - 2 * wl.frame) / wl.cols; const winH = wl.rows * q; const fy = (Hb - winH) / 2; const fxm = wl.frame;
  const walls = [
    { id: 'front', label: 'Wall FRONT (plaque)', startFull: true },
    { id: 'back', label: 'Wall BACK', startFull: true },
    { id: 'left', label: 'Wall LEFT', startFull: false },
    { id: 'right', label: 'Wall RIGHT', startFull: false },
  ];
  const win = rect(fxm, fy, wl.cols * q, winH);
  const strokes = diagonalGrid(fxm, fy, wl.cols * q, winH, q);
  const r = wl.pad * Math.SQRT2; const pads = [];
  for (let i = 0; i <= wl.cols; i += 2) for (let j = 0; j <= wl.rows; j += 2) { const x = fxm + i * q; const y = fy + j * q; pads.push([[x - r, y], [x, y - r], [x + r, y], [x, y + r]]); }
  for (const w of walls) {
    const pt = part(`${model.id}-wall-${w.id}`, w.label, wallOutline({ w: W, h: Hb, t, kerf: p.kerf, n: nF, startFull: w.startFull, tabXs, tabW }));
    const solids = [...pads];
    if (w.id === 'front') {
      solids.push(tr(padShape, W / 2, PQ.centreY));
      pt.score.push({ pts: tr(backing, W / 2, PQ.centreY), closed: true });
    }
    pt.holes = latticeHoles({ res: p.res, strokeW: webDrawn, win, strokes, solids });
    parts.push(pt);
  }
  // --- plaque (wood) and its gold backing
  const pl = part(`${model.id}-plaque`, 'Plaque (wood, glued on the gold backing)', woodPlaque);
  pl.notes.push({ dashed: rect(nameArea.x, nameArea.y, nameArea.w, nameArea.h), text: `name area ${nameArea.w} × ${nameArea.h}` });
  parts.push(pl);
  parts.push(acr(`${model.id}-plaque-backing`, `Plaque backing (gold acrylic ${at} mm)`, backing));

  // --- lid: walls tab in, light hole, cord hole near the front right corner, score ring where the dome goes
  {
    const c = lidS / 2;
    const pt = part(`${model.id}-lid`, 'Lid (cord hole at the front right)', roundRect(0, 0, lidS, lidS, 1.5));
    pt.slots.push(...boxSlots(c, c, W, t, p.slot, tabW));
    pt.holes.push(circle(c, c, lid.lightHole / 2), circle(lidS - lid.cordInset, lidS - lid.cordInset, lid.cordHole / 2));
    pt.score.push({ pts: circle(c, c, D.ringOD / 2), closed: true });
    parts.push(pt);
  }
  // --- base: top plate (walls tab in), LED pocket ring, plain skirt box wrapped in gold strips, bayonet hatch
  {
    const c = plateW / 2;
    const pt = part(`${model.id}-base-plate`, 'Base top plate', roundRect(0, 0, plateW, plateW, 2));
    pt.slots.push(...boxSlots(c, c, W, t, p.slot, tabW));
    pt.holes.push(circle(c, c, led.hole / 2));
    parts.push(pt);
    for (let k = 0; k < B.pocketRings; k++) {
      const od = led.hole + 12;
      const pr = part(`${model.id}-pocket-${k + 1}`, 'LED pocket ring (on the base plate)', circle(od / 2, od / 2, od / 2));
      pr.holes.push(circle(od / 2, od / 2, led.hole / 2));
      parts.push(pr);
    }
  }
  for (const [k, sf] of [['front', true], ['back', true], ['left', false], ['right', false]]) {
    parts.push(part(`${model.id}-skirt-${k}`, `Base skirt ${k.toUpperCase()} (plain, glued under the plate)`, wallOutline({ w: skirtW, h: B.skirtH, t, kerf: p.kerf, n: 3, startFull: sf, tabXs: [], tabW: 0, topTabs: false, bottomTabs: false })));
  }
  const stripH = B.skirtH + t;
  for (const [k, len] of [['front', skirtW + 2 * at], ['back', skirtW + 2 * at], ['left', skirtW], ['right', skirtW]]) {
    parts.push(acr(`${model.id}-base-strip-${k}`, `Gold base strip ${k.toUpperCase()} (acrylic ${at} mm)`, rect(0, 0, len, stripH)));
  }
  parts.push(...bayonetParts(model, p, bay));

  // --- dome: two plain rings on the lid
  for (let k = 1; k <= D.ringLayers; k++) {
    const pt = part(`${model.id}-ring-${k}`, `Plain ring ${k} of ${D.ringLayers} (${k === 1 ? 'on the lid' : 'on ring 1'}) Ø${D.ringOD}`, circle(0, 0, D.ringOD / 2));
    pt.holes.push(circle(0, 0, D.ringID / 2)); parts.push(pt);
  }
  // --- lattice drum: one strip bent round (mean Ø = outer Ø − t), a row of diamonds, notches for the locating rings
  const N = D.diamonds; const meanD = D.drumOD - t; const stripL = Math.PI * meanD; const pitch = stripL / N;
  const bridge = webDrawn + 0.7; const dw = pitch - bridge; const gap = webDrawn + 0.2; const dh = drumH - 2 * gap;
  const nW = D.tabW + (p.slot - t); const nD = p.slot; const cy = drumH / 2;
  const sp = []; sp.push([0, 0]);
  for (let k = 1; k < N; k += 2) { const x = k * pitch; sp.push([x - nW / 2, 0], [x - nW / 2, nD], [x + nW / 2, nD], [x + nW / 2, 0]); }
  sp.push([stripL, 0], [stripL, drumH]);
  for (let k = N - 1; k >= 1; k -= 2) { const x = k * pitch; sp.push([x + nW / 2, drumH], [x + nW / 2, drumH - nD], [x - nW / 2, drumH - nD], [x - nW / 2, drumH]); }
  sp.push([0, drumH]);
  const strip = part(`${model.id}-drum-strip`, `Lattice drum strip, bend round Ø${D.drumOD} (seam = the two ends) – TEST FIRST: bend`, sp);
  for (let k = 0; k < N; k++) { const cx = (k + 0.5) * pitch; strip.holes.push([[cx - dw / 2, cy], [cx, cy - dh / 2], [cx + dw / 2, cy], [cx, cy + dh / 2]]); }
  parts.push(strip);
  // --- two locating rings inside the drum (top and bottom): tabs go into the strip's notches and hold it round
  {
    const rb = D.drumOD / 2 - t - 0.1; const rt = D.drumOD / 2; const hw = D.tabW / 2; const da = Math.asin(hw / rb); const xb = Math.sqrt(rb * rb - hw * hw);
    const angles = []; for (let k = 1; k < N; k += 2) angles.push((TAU * k) / N);
    const pts = []; let cur = angles[angles.length - 1] + da - TAU;
    for (const a of angles) {
      pts.push(...arc(0, 0, rb, cur, a - da, 0.4));
      pts.push(...rot([[xb, -hw], [rt, -hw], [rt, hw], [xb, hw]], a)); cur = a + da;
    }
    for (const k of [1, 2]) {
      const pt = part(`${model.id}-locator-${k}`, `Locating ring ${k} of 2 (inside the drum, ${k === 1 ? 'bottom' : 'top'}; tabs into the strip notches)`, pts);
      pt.holes.push(circle(0, 0, D.locatorID / 2)); parts.push(pt);
    }
  }
  // --- onion: stacked rings, widest a little above the base, narrowing to a slim neck; Ø3 pin hole through all
  const onion = [];
  for (let i = 0; i < nOn; i++) {
    const od = onionDia(D.onionProfile, i, nOn); onion.push(od);
    const pt = part(`${model.id}-onion-${String(i + 1).padStart(2, '0')}`, `Onion ring ${i + 1} of ${nOn} (1 = bottom) Ø${od}`, circle(0, 0, od / 2));
    pt.holes.push(circle(0, 0, pinHole / 2)); parts.push(pt);
  }
  // --- alternative drum: five stacked rings, rings 2 and 4 cut into loose segments (radial gaps), glued between plain rings
  const altRO = D.drumOD / 2; const altRI = altRO - D.altBand;
  for (const k of [1, 2, 3]) {
    const pt = part(`${model.id}-alt-ring-${k}`, `ALT drum plain ring ${k} of 3 (alternative if the strip does not bend)`, circle(0, 0, altRO));
    pt.holes.push(circle(0, 0, altRI)); parts.push(pt);
  }
  {
    const half = (pitch - D.altGap) / ((altRO + altRI) / 2) / 2;
    const seg = part(`${model.id}-alt-segment`, `ALT drum segment, cut ${2 * N}, ${N} per gapped layer (alternative if the strip does not bend)`, [...arc(0, 0, altRO, -half, half, 0.3), ...arc(0, 0, altRI, half, -half, 0.3)], { qty: 2 * N });
    parts.push(seg);
  }
  // --- crescent: three layers of gold acrylic
  const cres = crescentWithFoot(crH, { pinHole });
  for (let k = 1; k <= 3; k++) parts.push(acr(`${model.id}-crescent-${k}`, `Crescent layer ${k} of 3 (gold acrylic ${at} mm)`, cres));

  const pinLen = Math.round((nOn * t + stem + slotD) * 10) / 10;
  const pinNote = `Ø3 brass rod or wooden dowel, ${pinLen} mm`;
  const dims = { W: baseW, D: baseW, H: model.H, body: { W, D: W, H: Hb }, baseH: zBaseTop, plate: plateW, skirt: skirtW };
  const woodN = parts.filter((q) => q.material !== 'acrylic').length; const acrN = parts.length - woodN;
  const titleExtra = [
    `Overall ${baseW} × ${baseW} × ${model.H} mm (W × D × H, gold base strips to the crescent tip) · body ${W} × ${W} × ${Hb} · base ${fx(zBaseTop)} · lid ${t} · drum Ø${D.drumOD} × ${fx(drumH)} · onion ${nOn} rings · crescent ${fx(crH)}`,
    `Plaque ${PQ.wood} mm on a ${PQ.backing} mm gold backing · blank NAME AREA ${nameArea.w} × ${nameArea.h} mm (dashed, NOTES) · ${woodN} wood parts (${t} mm plywood or MDF) · ${acrN} gold acrylic parts are in ${model.id}-acrylic.svg / .dxf`,
    `Paint the wood parts sage green AFTER cutting and BEFORE gluing. Bought: ${pinNote}; tassel with cord (through the lid hole); 2 wooden beads. Onion rings are numbered 1 (bottom) to ${nOn} (top): glue in order, sand the stack smooth.`,
    'Drum strip: TEST FIRST whether the sheet bends to this radius. If not, use the ALT drum parts (3 plain rings + 28 loose segments) in the same place and leave out the strip and the locating rings.',
  ];
  return { model, parts, Z, dims, plaque: { outline: woodPlaque, nameArea: { w: nameArea.w, h: nameArea.h, y: nameArea.fromTop } }, facets: [], led, bay, p, stemW: 0,
    acrylic: true, acrylicT: at, titleExtra,
    raw: { backing, woodPlaque, cres, stripHoles: strip.holes, stripL, onion, nOn, drumH, crH, stem, pinLen, zones: { skirtW, lidS, baseW } },
    asmY: 352,
    asm: {
      en: [
        'Workshop assembly: 1) cut the slot-fit strip first and set --slot; try the drum strip bend; paint the wood parts sage green after cutting and before gluing;',
        '2) glue the 4 walls at the finger joints; glue the gold backing on the front wall inside the blue score line, then the wood plaque on it;',
        '3) glue the 4 skirt boards into a box and under the base plate; glue the walls into the plate; glue the gold strips round the base (front/back strips wrap the corners);',
        '4) glue the lug-space and lock layers centred under the base plate; glue the 3 hatch discs; 5) glue the LED pocket ring on the plate; 6) glue the lid onto the walls;',
        '7) glue plain rings 1, 2 on the lid (blue circle), the drum (locating rings inside, tabs in the notches; ends meet at one seam), then onion rings 1 to top over the Ø3 pin;',
        '8) fit the crescent (3 glued layers) on the pin; thread the tassel cord through the lid hole (front right) and knot it under the lid.',
      ],
      ar: 'الحيطان الأربعة بتتلزق بالأسنان، والقاعدة بشرايط دهبي حواليها. الغطا اللي تحت بيتقفل بلفة. الحلقات بتتلزق بالترتيب وبعدين الهلال على السيخ.',
    },
    insideNote: `Inside height from the pocket floor to the lid: ${fx(zBodyTop - zPlate)} mm (LED + flame need ~${p.ledHeight + 15} mm). The skirt is a plain box: lift the lantern to turn the hatch (the grip is ${fx(B.skirtH - 3 * t)} mm above the table).`,
    materialNote: `${t} mm ply + ${at} mm gold acrylic`,
    pinLen, pinNote };
}

const SAGE = '#9db59a'; const SAGE_D = '#5f7a5d'; const GOLD = '#dcb54e'; const GOLD_D = '#8a6a14';
/** The dome (lid up to the crescent tip) seen from the front, z up; Y(z) gives the drawing y. Returns SVG markup. */
function mashDomeSvg(L, Y) {
  const { model, Z, raw, p } = L; const t = p.thickness; const D = model.dome; const o = [];
  const box = (w, z0, hh, fill, stroke = SAGE_D) => `<rect x="${fx(-w / 2)}" y="${fx(Y(z0 + hh))}" width="${fx(w)}" height="${fx(hh)}" fill="${fill}" stroke="${stroke}" stroke-width="0.3"/>`;
  o.push(box(raw.zones.lidS, Z.zBodyTop, t, SAGE));
  o.push(box(D.ringOD, Z.zLidTop, D.ringLayers * t, SAGE));
  o.push(box(D.drumOD, Z.zRingsTop, raw.drumH, SAGE));
  // the drum's diamonds on the front half (strip x → angle)
  const R = D.drumOD / 2; const xc = raw.stripL / 2 - 0.5 * (raw.stripL / D.diamonds);
  const front = raw.stripHoles.filter((h) => { const cx = (h[0][0] + h[2][0]) / 2; return Math.abs(cx - xc) < raw.stripL / 4; });
  o.push(`<path d="${front.map((h) => dPoly(h.map(([x, y]) => [R * Math.sin((TAU * (x - xc)) / raw.stripL), Y(Z.zRingsTop + raw.drumH) + y]))).join('')}" fill="#f6c35b"/>`);
  raw.onion.forEach((od, i) => o.push(box(od, Z.zDrumTop + i * t, t, SAGE)));
  o.push(`<rect x="-1.5" y="${fx(Y(Z.zOnionTop + raw.stem + 4))}" width="3" height="${fx(raw.stem + 4)}" fill="#c9a24a" stroke="#6b5214" stroke-width="0.2"/>`);
  o.push(`<path d="${dPoly(raw.cres.map(([x, y]) => [x, Y(Z.zCrescent + raw.crH) + y]))}" fill="${GOLD}" stroke="${GOLD_D}" stroke-width="0.3"/>`);
  return o.join('\n');
}
/** Front elevation of the Mashrabiya Lantern, mm, y down from the crescent tip (0) to the table (H). */
function mashElevationSvg(L) {
  const { model, Z, parts, raw, p } = L; const H = model.H; const W = model.W; const PQ = model.plaque; const at = model.acrylicT;
  const Y = (z) => H - z; const o = [];
  o.push(`<rect x="${fx(-raw.zones.baseW / 2)}" y="${fx(Y(Z.zBaseTop))}" width="${fx(raw.zones.baseW)}" height="${fx(Z.zBaseTop)}" fill="${GOLD}" stroke="${GOLD_D}" stroke-width="0.4"/>`);
  const fw = parts.find((q) => q.id.endsWith('wall-front'));
  const tw = (poly) => poly.map(([x, y]) => [x - fw.off[0] - W / 2, Y(Z.zBodyTop) + y - fw.off[1]]);
  o.push(`<rect x="${fx(-W / 2)}" y="${fx(Y(Z.zBodyTop))}" width="${fx(W)}" height="${fx(model.bodyH)}" fill="${SAGE}" stroke="${SAGE_D}" stroke-width="0.4"/>`);
  o.push(`<path d="${fw.holes.map((hh) => dPoly(tw(hh))).join('')}" fill="#f6c35b"/>`);
  const tp = (poly) => poly.map(([x, y]) => [x, Y(Z.zBodyTop) + PQ.centreY + y]);
  o.push(`<path d="${dPoly(tp(raw.backing))}" fill="${GOLD}" stroke="${GOLD_D}" stroke-width="0.3"/>`);
  o.push(`<path d="${dPoly(tp(raw.woodPlaque))}" fill="${SAGE}" stroke="${SAGE_D}" stroke-width="0.3"/>`);
  o.push(`<path d="${dPoly(tp(rect(-PQ.nameW / 2, -PQ.nameH / 2, PQ.nameW, PQ.nameH)))}" fill="none" stroke="${SAGE_D}" stroke-width="0.3" stroke-dasharray="1.5 1"/>`);
  void at; void p;
  o.push(mashDomeSvg(L, Y));
  return o.join('\n');
}
/** The dome stacking order at 1:1 with numbered call-outs (EN + AR), at (x0, y0) = centre line, lid bottom. */
function mashDomeSheet(L, x0, yBase, txt, ar) {
  const { model, Z, raw, p } = L; const t = p.thickness; const D = model.dome; const o = [];
  const Y = (z) => yBase - (z - Z.zBodyTop);
  o.push(`<g transform="translate(${fx(x0)} 0)">${mashDomeSvg(L, Y)}</g>`);
  const items = [
    [Z.zCrescent + raw.crH * 0.6, 'crescent: 3 gold acrylic layers glued together, its foot slot on the pin', 'الهلال: ٣ طبقات أكريليك دهبي ملزوقة، ورجله على السيخ'],
    [Z.zOnionTop + raw.stem * 0.5, `Ø3 pin: ${raw.pinLen} mm brass rod or dowel, glued in the onion, ${fx(raw.stem)} mm shows`, `سيخ Ø٣: ${fx(raw.pinLen)} مم`],
    [Z.zDrumTop + raw.nOn * t * 0.5, `onion: ${raw.nOn} rings, 1 = bottom … ${raw.nOn} = top (Ø${raw.onion[0]} … Ø${raw.onion[raw.nOn - 1]}), centre hole Ø3.2, sand smooth`, `البصلة: ${raw.nOn} حلقة، من تحت لفوق`],
    [Z.zRingsTop + raw.drumH * 0.5, `lattice drum: one strip bent round (seam = the ends) + 2 locating rings inside (top and bottom)`, 'الطبلة: شريط واحد متنني + حلقتين جوه'],
    [Z.zLidTop + D.ringLayers * t * 0.5, `plain rings 1 and 2 (Ø${D.ringOD}) on the lid, inside the blue circle`, 'حلقتين سادة على الغطا'],
    [Z.zBodyTop + t * 0.5, `lid: walls tab in; Ø${model.lid.lightHole} light hole; cord hole at the front right`, 'الغطا: فتحة النور وفتحة الخيط'],
  ];
  const tx = x0 + 50; let ty = Y(Z.zCrescent + raw.crH) + 8;
  o.push(`<text x="${fx(tx)}" y="${fx(ty - 6)}" font-size="3.6" font-weight="bold">Dome stacking order, bottom to top, 1:1 (glue each to the one below)  ·  ترتيب القبة من تحت لفوق</text>`);
  items.forEach(([z, en, aa], i) => {
    const n = items.length - i;
    o.push(`<path d="M${fx(x0 + 38)} ${fx(Y(z))}L${fx(tx - 2)} ${fx(ty - 1)}" stroke="#333" stroke-width="0.2"/>`);
    txt(tx, ty, `${n}. ${en}`, 3);
    ar(410, ty + 4.5, `${'١٢٣٤٥٦'[n - 1]}. ${aa}`, 3);
    ty += 14;
  });
  return o.join('\n');
}
function mashSummary(L, model, p, lay, acrLay, wood, acrParts) {
  const r1 = (v) => Math.round(v * 10) / 10; const r2 = (v) => Math.round(v * 100) / 100;
  const { Z, raw, dims } = L; const D = model.dome; const t = p.thickness;
  const list = (ps) => ps.map((q) => ({ id: q.id, label: q.label, qty: q.qty, wMm: r1(q.bbox.w), hMm: r1(q.bbox.h), ...(/-alt-/.test(q.id) ? { alternative: true } : {}) }));
  return {
    title: model.title,
    overallMm: { W: dims.W, D: dims.D, H: model.H },
    bodyMm: { W: model.W, D: model.W, H: model.bodyH },
    stackMm: { base: r2(Z.zBaseTop), body: model.bodyH, lid: t, plainRings: r2(D.ringLayers * t), drum: r2(raw.drumH), onion: r2(raw.nOn * t), pinStem: r2(raw.stem), crescent: raw.crH },
    heightCheckMm: Math.round((Z.zOnionTop + raw.stem + raw.crH) * 1000) / 1000,
    plaqueMm: { w: model.plaque.wood, h: model.plaque.wood, kind: 'scallop8', backingMm: model.plaque.backing },
    nameAreaMm: { w: model.plaque.nameW, h: model.plaque.nameH, fromPlaqueTopMm: model.plaque.wood / 2 - model.plaque.nameH / 2 },
    led: { pocketDiaMm: L.led.hole, access: 'bayonet hatch under the base (turn 60°)', bayonetDiaMm: L.bay.d0 },
    sheetMm: { w: Math.round(lay.w), h: Math.round(lay.h) },
    acrylicSheetMm: { w: Math.round(acrLay.w), h: Math.round(acrLay.h) },
    parts: wood.length,
    acrylicParts: acrParts.length,
    woodParts: list(wood),
    acrylicPartList: list(acrParts),
    onion: { rings: raw.nOn, diametersMm: raw.onion, heightMm: r2(raw.nOn * t) },
    drum: { outerDiaMm: D.drumOD, meanDiaMm: D.drumOD - t, heightMm: raw.drumH, stripLengthMm: Math.round(raw.stripL * 100) / 100, diamonds: D.diamonds, status: 'TEST FIRST: bend; alternative = stacked rings (alt parts)' },
    crescent: { heightMm: raw.crH, layers: 3, material: `gold mirror acrylic ${model.acrylicT} mm` },
    materials: { wood: `${t} mm plywood or MDF, painted sage green after cutting and before gluing`, acrylic: `gold mirror acrylic ${model.acrylicT} mm (base strips, plaque backing, crescent layers), cut separately` },
    boughtParts: [`Ø3 mm brass rod or wooden dowel, ${raw.pinLen} mm`, 'tassel with cord', '2 wooden beads'],
  };
}

// ---------------------------------------------------------------------------------------------- Mihrab Lantern
// Wide, low square lantern, 300 mm tall: four walls with a pointed arch each (a battery LED pillar candle goes in and
// out through the arch), a star lattice round the arch, a name plaque above the front arch, a flat roof with two
// mosque shapes standing in slots, a Ø70 wooden ball (NOT a laser part, see mihrablantern-ball.svg) on a locating ring,
// a Ø4 rod and a silver mirror acrylic crescent (two layers). Wood is painted warm white after cutting and before
// gluing. No twist-lock hatch and no hanging ring. Every size is a named value in MODELS.mihrablantern; the sheet
// thickness only changes the stack, the visible rod under the crescent takes up the difference (height stays 300).

/** Plaque with bracket-shaped (scalloped) ends: w × h, x centred on 0, y from 0 at the top. */
function bracketPlaque(w, h) {
  const a = w / 2; const r = [[a - 10, 0]];
  r.push(...cubic([a - 10, 0], [a - 4, 0], [a, 1.5], [a, 7], 10).slice(1));
  r.push(...quad([a, 7], [a - 5, h * 0.36], [a - 3.5, h / 2], 10).slice(1));
  r.push(...quad([a - 3.5, h / 2], [a - 5, h * 0.64], [a, h - 7], 10).slice(1));
  r.push(...cubic([a, h - 7], [a, h - 1.5], [a - 4, h], [a - 10, h], 10).slice(1));
  const l = r.slice().reverse().map(([x, y]) => [-x, y]);
  return dedupe([...r, ...l]);
}
/**
 * A crescent (horns up, centre 0,0) split where its bottom meets a neck or foot: `head` runs from the right horn tip
 * down to the right edge of the neck, `tail` from the left edge of the neck round to the right horn tip again.
 * With `star` a five-point star (radius sR, bridge bw wide) is joined to the inner arc, so it is one piece.
 */
function crescentRing(R, r, d, neckW, star = null) {
  const pts = crescent(0, 0, R, 0, -d, r);
  let k = 0; while (k < pts.length && Math.abs(Math.hypot(pts[k][0], pts[k][1]) - R) < 1e-4) k++;
  const outer = pts.slice(0, k); let inner = pts.slice(k);
  const hw = neckW / 2; const yE = Math.sqrt(R * R - hw * hw);
  const run = (q) => q[1] > 0 && Math.abs(q[0]) <= hw;
  const i0 = outer.findIndex(run); let i1 = -1; outer.forEach((q, i) => { if (run(q)) i1 = i; });
  if (star) {
    const bw = star.bw; const sR = star.R; const sc = [0, -d + r - star.gap - 0.809 * sR]; const sp = star5(sc[0], sc[1], sR, sR * 0.4); // the star sits low between the horns, a short bridge to the inner arc
    const run2 = (q) => Math.abs(q[0]) <= bw / 2;
    const j0 = inner.findIndex(run2); let j1 = -1; inner.forEach((q, i) => { if (run2(q)) j1 = i; });
    const yIn = -d + Math.sqrt(r * r - (bw / 2) * (bw / 2));
    const k5 = sp[5]; const k6 = sp[6]; const k4 = sp[4];
    const onEdge = (a, b) => { const u = (bw / 2) / Math.abs(b[0] - a[0]); return [a[0] + (b[0] > a[0] ? 1 : -1) * (bw / 2), a[1] + u * (b[1] - a[1])]; };
    const pl = onEdge(k5, k6); const pr = onEdge(k5, k4);
    const mid = [[-bw / 2, yIn], pl, sp[6], sp[7], sp[8], sp[9], sp[0], sp[1], sp[2], sp[3], sp[4], pr, [bw / 2, yIn]];
    inner = [...inner.slice(0, j0), ...mid, ...inner.slice(j1 + 1)];
  }
  return { head: [...outer.slice(0, i0), [hw, yE]], tail: [[-hw, yE], ...outer.slice(i1 + 1), ...inner], yE };
}

/** The mosque outline pieces (x ≥ 0 profile, y down from the dome tip): dome base → tip, truncated at half-width tipHW. */
function mosqueProfile(MQ, tipHW) {
  const P = cubic([MQ.domeHW, MQ.bodyTop], MQ.ctrl1, MQ.ctrl2, [0, 0], 48);
  if (!tipHW) return P;
  const out = [];
  for (let i = 0; i < P.length; i++) {
    if (P[i][0] >= tipHW) { out.push(P[i]); continue; }
    const a = P[i - 1]; const b = P[i]; const u = (a[0] - tipHW) / (a[0] - b[0]);
    out.push([tipHW, a[1] + u * (b[1] - a[1])]); break;
  }
  return out;
}

function buildMihrab(model, p) {
  const t = p.thickness; const W = model.W; const Hb = model.bodyH; const B = model.base; const WL = model.walls;
  const PQ = model.plaque; const RF = model.roof; const RG = model.ring; const MQ = model.mosque; const BL = model.ball; const CR = model.crescent;
  const at = model.acrylicT; const webDrawn = p.web + p.kerf;
  const parts = [];
  const acr = (id, label, outline) => part(id, label, outline, { material: 'acrylic' });
  const tabW = 16; const tabXs = [W / 4, (3 * W) / 4];
  const nF = Math.max(5, 2 * Math.round(Hb / 22 / 2) + 1);
  const plateW = W + 2 * B.plateOv; const skirtW = plateW - 2 * B.skirtInset; const S = W + 2 * RF.ov;

  // --- stack heights (z up from the table): base, body, roof, locating ring, ball, visible rod, crescent
  const R = BL.dia / 2; const flatH = Math.sqrt(R * R - (BL.flat / 2) * (BL.flat / 2)); const ballH = R + flatH;
  const zPlate = B.skirtH; const zBaseTop = zPlate + t; const zBodyTop = zBaseTop + Hb; const zRoofTop = zBodyTop + t; const zRingTop = zRoofTop + t;
  const zBallTop = zRingTop + ballH;
  const stem = model.H - zBallTop - CR.h;
  if (stem < CR.minStem) throw new Error(`${model.id}: no room for the rod under the crescent with thickness ${t}`);
  const rodLen = Math.round((zBallTop + stem + CR.slotD - zBodyTop) * 10) / 10;
  const Z = { zPlateBottom: zPlate, zBaseTop, zBodyTop, zRoofTop, zRingTop, zBallTop, zCrescent: zBallTop + stem };

  // --- arch: half-width A, solid band round it, bottom rail; the front arch point is lowered if the plaque needs the room
  const cx = W / 2; const A = WL.archHalfW; const band = WL.archBand; const floorY = Hb - WL.rail;
  const apexIn = bboxOf([archCurveOffset(cx, 0, A, 0)]).y0; const bandApex = apexIn - bboxOf([archCurveOffset(cx, 0, A, -band)]).y0;
  const padBottom = WL.plaqueTop + PQ.h + WL.padMargin;
  const apexSide = floorY - WL.openH; const apexFront = Math.max(apexSide, Math.round((padBottom + bandApex) * 10) / 10);
  const archOf = (apex) => { const ys = apex - apexIn; return { apex, ys, openH: floorY - apex, curve: archCurveOffset(cx, ys, A, 0), outer: archCurveOffset(cx, ys, A, -band) }; };
  const archSide = archOf(apexSide); const archFront = archOf(apexFront);

  // --- plaque (bracket ends, score border 2 mm inside) and the blank name area, centred
  const plaqueOut = bracketPlaque(PQ.w, PQ.h);
  const nameArea = { x: -PQ.nameW / 2, y: (PQ.h - PQ.nameH) / 2, w: PQ.nameW, h: PQ.nameH };
  const plaqueAt = tr(plaqueOut, cx, WL.plaqueTop);

  // --- walls: plain frame, solid band round the arch, star lattice (eight-point stars and crosses) in between
  const walls = [
    { id: 'front', label: 'Wall FRONT (plaque above the arch)', startFull: true },
    { id: 'back', label: 'Wall BACK', startFull: true },
    { id: 'left', label: 'Wall LEFT', startFull: false },
    { id: 'right', label: 'Wall RIGHT', startFull: false },
  ];
  for (const w of walls) {
    const ar = w.id === 'front' ? archFront : archSide; const f = WL.frame; const xr = cx + A + band; const xl = cx - A - band;
    const win = dedupe([[f, f], [W - f, f], [W - f, Hb - f], [xr, Hb - f], ...ar.outer.slice().reverse(), [xl, Hb - f], [f, Hb - f]]);
    const strokes = starStrokes(bboxOf([win]), cx, Hb / 2 + WL.period / 2, WL.period);
    const solids = [];
    const pt = part(`${model.id}-wall-${w.id}`, w.label, wallOutline({ w: W, h: Hb, t, kerf: p.kerf, n: nF, startFull: w.startFull, tabXs, tabW }));
    if (w.id === 'front') {
      solids.push(scalePts(plaqueAt, (PQ.w + 2 * WL.padMargin) / PQ.w, (PQ.h + 2 * WL.padMargin) / PQ.h, cx, WL.plaqueTop + PQ.h / 2));
      pt.score.push({ pts: plaqueAt, closed: true });
    }
    pt.holes = latticeHoles({ res: p.res, strokeW: webDrawn, win, strokes, solids });
    pt.holes.push([...ar.curve, [cx + A, floorY], [cx - A, floorY]]); // the arch opening
    parts.push(pt);
  }
  // --- plaque (wood): scored border 2 mm inside, blank name area dashed
  {
    const pl = part(`${model.id}-plaque`, 'Name plaque (wood, glued on the front wall above the arch)', plaqueOut);
    pl.score.push({ pts: scalePts(plaqueOut, (PQ.w - 2 * PQ.border) / PQ.w, (PQ.h - 2 * PQ.border) / PQ.h, 0, PQ.h / 2), closed: true });
    pl.notes.push({ dashed: rect(nameArea.x, nameArea.y, nameArea.w, nameArea.h), text: `name area ${nameArea.w} × ${nameArea.h}` });
    parts.push(pl);
  }

  // --- base: top plate (walls tab in), plain skirt boards with feet, a thin locating ring for the candle
  {
    const c = plateW / 2; const od = model.candle.ringID + 2 * model.candle.ringW;
    const pt = part(`${model.id}-base-plate`, 'Base top plate (candle ring goes inside the blue circle)', roundRect(0, 0, plateW, plateW, 2));
    pt.slots.push(...boxSlots(c, c, W, t, p.slot, tabW));
    pt.score.push({ pts: circle(c, c, od / 2), closed: true });
    parts.push(pt);
    const cr = part(`${model.id}-candle-ring`, `Candle locating ring (on the base plate) Ø${model.candle.ringID} inside`, circle(od / 2, od / 2, od / 2));
    cr.holes.push(circle(od / 2, od / 2, model.candle.ringID / 2));
    parts.push(cr);
  }
  for (const [k, sf] of [['front', true], ['back', true], ['left', false], ['right', false]]) {
    parts.push(part(`${model.id}-skirt-${k}`, `Base skirt ${k.toUpperCase()} (plain, feet at the ends, glued under the plate)`, wallOutline({ w: skirtW, h: B.skirtH, t, kerf: p.kerf, n: 3, startFull: sf, tabXs: [], tabW: 0, topTabs: false, bottomTabs: false, feet: { footL: B.footL, footH: B.footH } })));
  }

  // --- the two mosque shapes: a building with a row of arched windows, an onion dome with a lattice, two tabs
  const mq = { half: MQ.w / 2, tabs: [MQ.tabDx - MQ.tabW / 2, MQ.tabDx + MQ.tabW / 2] };
  const slotLen = MQ.tabW + (p.slot - t);
  const mosque = (key, crescent) => {
    const prof = mosqueProfile(MQ, crescent ? MQ.neckW / 2 : 0); // base → tip
    const down = prof.slice().reverse(); // tip → base
    const hw = mq.half; const yb = MQ.h; const [t0, t1] = mq.tabs;
    const ledge = [[MQ.domeHW, MQ.bodyTop], [MQ.domeHW + 8, MQ.bodyTop], [hw, MQ.bodyTop + 4.5], [hw, yb]];
    const bottom = [[t1, yb], [t1, yb + t], [t0, yb + t], [t0, yb], [-t0, yb], [-t0, yb + t], [-t1, yb + t], [-t1, yb], [-hw, yb]];
    const up = [...ledge.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
    let ring;
    let cr = null;
    if (crescent) {
      const cs = crescentRing(MQ.cres.R, MQ.cres.R + MQ.cres.d - MQ.cres.thick, MQ.cres.d, MQ.neckW);
      const yT = down[0][1]; const cy = yT - MQ.neckH - cs.yE; cr = cs;
      ring = [...cs.head.map(([x, y]) => [x, y + cy]), ...down, ...ledge.slice(1), ...bottom, ...up, ...down.slice().reverse().map(([x, y]) => [-x, y]), ...cs.tail.map(([x, y]) => [x, y + cy])];
    } else {
      ring = [...down, ...ledge.slice(1), ...bottom, ...up, ...down.slice(1).reverse().map(([x, y]) => [-x, y])];
    }
    const pt = part(`${model.id}-mosque-${key}`, `Mosque shape ${key.toUpperCase()}${crescent ? ' + crescent on its tip' : ''}`, ring);
    // row of small arched windows through the building, the middle of the plinth stays solid for the brace slot
    const wA = MQ.winW / 2; const ysW = MQ.winTop + archRise(wA);
    for (let i = 0; i < MQ.winCount; i++) {
      const x = (i - (MQ.winCount - 1) / 2) * MQ.winPitch;
      pt.holes.push(dedupe([...archCurve(x, ysW, wA), [x + wA, MQ.winBot], [x - wA, MQ.winBot]]));
    }
    // lattice in the dome: eight-point stars, kept MQ.domeMargin inside the dome edge
    const domePoly = dedupe([...down, ...down.slice().reverse().map(([x, y]) => [-x, y])]);
    const rightEdge = []; const leftEdge = [];
    for (let y = 0; y <= MQ.bodyTop - MQ.domeMargin; y += 0.5) {
      const h = halfWidthAt(domePoly, y) - MQ.domeMargin;
      if (!Number.isFinite(h)) continue;
      if (h >= 3 || rightEdge.length) { rightEdge.push([h, y]); leftEdge.push([-h, y]); }
    }
    const dwin = dedupe([...rightEdge, ...leftEdge.reverse()]);
    pt.holes.push(...latticeHoles({ res: p.res, strokeW: webDrawn, win: dwin, strokes: starStrokes(bboxOf([dwin]), 0, MQ.bodyTop - MQ.domeMargin - MQ.period / 2, MQ.period) }));
    // slot for the brace: vertical, centred, in the plinth
    pt.slots.push(rect(-p.slot / 2, yb - MQ.braceV1 - (p.slot - t) / 2, p.slot, MQ.braceV1 - MQ.braceV0 + (p.slot - t)));
    return { pt, cr };
  };
  const mL = mosque('left', false); const mR = mosque('right', true);

  // --- braces: a right triangle behind each mosque shape; tab into the roof and tab through the mosque plinth
  const brace = (key) => {
    const L = MQ.braceL; const Hh = MQ.braceH; const [u0, u1] = [MQ.braceU0, MQ.braceU1]; const [v0, v1] = [MQ.braceV0, MQ.braceV1];
    const o = [[0, -Hh], [L, 0], [u1, 0], [u1, t], [u0, t], [u0, 0], [0, 0], [0, -v0], [-t, -v0], [-t, -v1], [0, -v1]];
    return part(`${model.id}-brace-${key}`, `Brace ${key.toUpperCase()} (behind the ${key} mosque shape)`, o);
  };
  parts.push(mL.pt, mR.pt, brace('left'), brace('right'));

  // --- roof: walls tab in, mosque and brace slots, rod hole, cord hole at the front right, score ring for the ball ring
  const mosqueAt = [
    { key: 'left', x: RF.ov + MQ.w / 2, y: S - MQ.yFront, dir: -1 }, // front left, brace towards the back
    { key: 'right', x: S - RF.ov - MQ.w / 2, y: MQ.yFront, dir: 1 }, // back right, brace towards the front
  ];
  {
    const c = S / 2;
    const pt = part(`${model.id}-roof`, 'Roof (cord hole at the front right; ball ring goes inside the blue circle)', roundRect(0, 0, S, S, 1.5));
    pt.slots.push(...boxSlots(c, c, W, t, p.slot, tabW));
    const bl = MQ.braceU1 - MQ.braceU0 + (p.slot - t); const bc = (MQ.braceU0 + MQ.braceU1) / 2;
    for (const m of mosqueAt) {
      for (const s of [-1, 1]) pt.slots.push(rect(m.x + s * MQ.tabDx - slotLen / 2, m.y - p.slot / 2, slotLen, p.slot));
      const yc = m.y + m.dir * (t / 2 + bc);
      pt.slots.push(rect(m.x - p.slot / 2, yc - bl / 2, p.slot, bl));
    }
    pt.holes.push(circle(c, c, RF.rodHole / 2), circle(S - RF.cordInset, S - RF.cordInset, RF.cordHole / 2));
    pt.score.push({ pts: circle(c, c, RG.od / 2), closed: true });
    parts.push(pt);
    const br = part(`${model.id}-ball-ring`, `Ball locating ring (glued at the roof centre) Ø${RG.od} / Ø${RG.id}`, circle(RG.od / 2, RG.od / 2, RG.od / 2));
    br.holes.push(circle(RG.od / 2, RG.od / 2, RG.id / 2));
    parts.push(br);
  }

  // --- crescent with a small star inside its horns: silver mirror acrylic, two layers glued together
  const sc0 = CR.h - CR.foot; // crescent body height without the foot
  const rawC = { R: CR.R, d: CR.d, r: CR.R + CR.d - CR.thick };
  const aTip = (rawC.R * rawC.R - rawC.r * rawC.r + rawC.d * rawC.d) / (2 * rawC.d); const sk = sc0 / (rawC.R + aTip);
  const cs = crescentRing(rawC.R * sk, rawC.r * sk, rawC.d * sk, CR.footW, { R: CR.starR * sk, bw: CR.bridge, gap: CR.starGap });
  const yf = rawC.R * sk + CR.foot; const yTop = -aTip * sk;
  const crOutline = dedupe([...cs.head, [CR.footW / 2, yf], [CR.slotW / 2, yf], [CR.slotW / 2, yf - CR.slotD], [-CR.slotW / 2, yf - CR.slotD], [-CR.slotW / 2, yf], [-CR.footW / 2, yf], ...cs.tail]).map(([x, y]) => [x, y - yTop]);
  for (let k = 1; k <= 2; k++) parts.push(acr(`${model.id}-crescent-${k}`, `Crescent layer ${k} of 2 (silver mirror acrylic ${at} mm, star in the horns)`, crOutline));

  // --- the wooden ball: not a laser part. Positions of the carved decorations (longitude from the front centre, latitude)
  const deco = [];
  for (let i = 0; i < 6; i++) deco.push({ kind: 'crescent', lon: i * 60, lat: 25 });
  for (let i = 0; i < 6; i++) deco.push({ kind: 'star', lon: 30 + i * 60, lat: -25 });
  for (let i = 0; i < 5; i++) deco.push({ kind: 'star', lon: i * 72, lat: 58 });
  for (let i = 0; i < 5; i++) deco.push({ kind: 'star', lon: 36 + i * 72, lat: -52 });
  let ns = 0; let nc = 0; for (const d of deco) d.id = d.kind === 'star' ? `S${++ns}` : `C${++nc}`;

  const woodN = parts.filter((q) => q.material !== 'acrylic').length; const acrN = parts.length - woodN;
  const r1 = (v) => Math.round(v * 10) / 10; const r2 = (v) => Math.round(v * 100) / 100;
  const archW = 2 * A;
  const titleExtra = [
    `Overall ${S} × ${S} × ${model.H} mm (W × D × H, feet to the crescent tip) · body ${W} × ${W} × ${Hb} · base ${fx(zBaseTop)} · roof ${t} · ball Ø${BL.dia} (NOT a laser part) · crescent ${CR.h} (acrylic)`,
    `Name plaque ${PQ.w} × ${PQ.h} mm · blank NAME AREA ${nameArea.w} × ${nameArea.h} mm (dashed, NOTES) · ${woodN} wood parts (${t} mm plywood or MDF) · the ${acrN} silver acrylic parts are in ${model.id}-acrylic.svg / .dxf`,
    `Paint the wood parts warm white AFTER cutting and BEFORE gluing. Bought: battery LED pillar candle about Ø${model.candle.dia} × ${model.candle.height}; Ø${RF.rodHole} brass rod or wooden dowel, ${rodLen} mm; wooden ball Ø${BL.dia} with a Ø${BL.hole} hole (see ${model.id}-ball.svg); tassel with cord.`,
    `Arch openings ${archW} mm wide (candle Ø${model.candle.dia} + 10 needs ${model.candle.dia + 10}), ${r1(archSide.openH)} mm tall (front ${r1(archFront.openH)}: its point is lowered for the plaque). Each mosque shape stands in two roof slots and is braced by its triangle at 90°.`,
  ];
  const dims = { W: S, D: S, H: model.H, body: { W, D: W, H: Hb }, baseH: zBaseTop, plate: plateW, skirt: skirtW };
  return { model, parts, Z, dims, plaque: { outline: plaqueOut, nameArea: { w: nameArea.w, h: nameArea.h, y: nameArea.y } }, facets: [], p, stemW: 0,
    acrylic: true, acrylicT: at, titleExtra, deco,
    paramLine: `Parameters: thickness ${p.thickness} mm · slot ${p.slot} mm · kerf ${p.kerf} mm · min web ${p.web} mm · candle Ø${model.candle.dia} × ${model.candle.height} mm (arch ${archW} mm wide)`,
    acrylicInfo: { title: `${model.title} – SILVER MIRROR ACRYLIC ${at} mm – cut separately (${model.titleAr})`, extra: [
      `Silver mirror acrylic ${at} mm: ${acrN} parts, the two layers of the crescent with its star. The wood parts are in ${model.id}-body.svg / .dxf (different material, other laser settings).`,
      'Check the real sheet thickness, cut a test piece for the laser settings (protective film on), and keep the mirror side up/down as the workshop prefers. Slot fit is not tested here: the two layers are glued flat.',
      `Glue the 2 layers together (4 mm); the rod (${rodLen} mm, Ø${RF.rodHole}) goes into the foot slot (${CR.slotW} mm wide, ${CR.slotD} deep).`,
    ] },
    raw: { plaqueOut, nameArea, plaqueTop: WL.plaqueTop, crOutline, mqL: mL.pt, mqR: mR.pt, mosqueAt, archSide, archFront, archW, flatH, ballH, rodLen, stem, R, S, plateW, skirtW, woodN, acrN, r1, r2, bandApex, padBottom },
    rodLen,
    asm: {
      en: [
        'Workshop assembly: 1) cut the slot-fit strip first and set --slot; paint the wood parts warm white after cutting and before gluing (the ball too, or leave it natural);',
        '2) glue the 4 walls at the finger joints; glue the plaque on the front wall inside the blue outline; 3) glue the 4 skirt boards into a box and under the base plate;',
        '4) glue the walls into the base plate and glue the candle ring on the plate (blue circle); 5) press the roof onto the wall tabs and glue it;',
        '6) tabs of the mosque shapes into the roof slots, then each brace (its tab through the mosque plinth, its foot into the roof slot) at 90°; check with a square;',
        '7) glue the ball ring on the roof (blue circle); push the rod through the roof hole; put the ball on the rod, its flat on the ring; 8) glue the 2 crescent layers, fit the foot slot on the rod;',
        '9) thread the tassel cord through the roof hole (front right) and knot it under the roof; set the candle in the ring.',
      ],
      ar: 'الحيطان الأربعة بتتلزق بالأسنان، والقاعدة والسقف بالألسنة في الشقوق. الجامعين بيقفوا على السقف بالسناد بتاعهم، والكورة على الحلقة، والهلال على السيخ.',
    },
    materialNote: `${t} mm ply + ${at} mm silver acrylic` };
}

/** The decoration glyph (8 mm) projected on a front or rear view of the ball: centre (0,0) = the ball centre. */
function ballGlyphs(L, viewLon, R) {
  const out = [];
  for (const d of L.deco) {
    const lo = (d.lon - viewLon) * D2R; const la = d.lat * D2R;
    const cs = Math.cos(lo) * Math.cos(la);
    if (cs <= 0.15) continue;
    const gx = R * Math.sin(lo) * Math.cos(la); const gy = -R * Math.sin(la);
    const g = d.kind === 'star' ? star5(0, 0, 4, 1.6) : crescent(0, 0, 4, 1.3, -0.7, 3.3);
    out.push({ d, pts: g.map(([x, y]) => [gx + x * Math.max(0.25, cs), gy + y]) });
  }
  return out;
}

/** The ball drawing: NOT a laser part. NOTES and SCORE colours only. */
function mihrabBallSvg(L) {
  const { model, p, raw } = L; const BL = model.ball; const R = raw.R; const fH = raw.flatH; const o = []; const sc = [];
  const SW = 297;
  const txt = (x, y, s, size = 3.4, extra = '') => o.push(`<text x="${fx(x)}" y="${fx(y)}" font-size="${size}" ${extra}>${esc(s)}</text>`);
  const ar = (x, y, s, size = 3.8, extra = '') => o.push(`<text x="${fx(x)}" y="${fx(y)}" font-size="${size}" direction="rtl" text-anchor="start" unicode-bidi="embed" ${extra}>${esc(s)}</text>`);
  o.push(`<rect x="3" y="3" width="${SW - 6}" height="45" fill="#fff6f6" stroke="#c00000" stroke-width="0.4"/>`);
  txt(8, 11, `${model.title} – wooden ball Ø${BL.dia} (${model.titleAr}) – dimension drawing`, 7, 'font-weight="bold"');
  txt(8, 18, 'NOT A LASER PART: CNC-carved in two halves or a bought wooden ball', 5, 'font-weight="bold" fill="#c00000"');
  txt(8, 24, WARN_EN, 4.2, 'font-weight="bold" fill="#c00000"');
  ar(SW - 8, 30, WARN_AR, 4.6, 'font-weight="bold" fill="#c00000"');
  txt(8, 36, 'Scale 1:1, units mm. Layers: SCORE blue (carved decoration positions) · NOTES grey (outline, dimensions, table).', 3.2);
  txt(8, 40.5, 'Nothing here is cut: this sheet is for the carver or the supplier. Paint the ball warm white and the carvings dark.', 3.2);
  txt(8, 45, `Ball Ø${BL.dia} with a Ø${BL.hole} hole through the vertical axis (the rod goes through it). Its flat sits on the roof ring (Ø${model.ring.od} / Ø${model.ring.id}).`, 3.2);
  const view = (cxv, cyv, label, viewLon) => {
    const ell = arc(cxv, cyv, R, Math.atan2(fH, BL.flat / 2), -Math.PI - Math.atan2(fH, BL.flat / 2), 0.3);
    o.push(`<path d="${dPoly(ell)}" fill="none" stroke="#666" stroke-width="0.35"/>`);
    // raised band round the middle, 1 mm proud
    const bh = BL.bandH / 2; const bx = Math.sqrt(R * R - bh * bh);
    o.push(`<path d="M${fx(cxv - bx)} ${fx(cyv - bh)}H${fx(cxv - R - BL.bandProud)}V${fx(cyv + bh)}H${fx(cxv - bx)}M${fx(cxv + bx)} ${fx(cyv - bh)}H${fx(cxv + R + BL.bandProud)}V${fx(cyv + bh)}H${fx(cxv + bx)}" fill="none" stroke="#666" stroke-width="0.35"/>`);
    o.push(`<path d="M${fx(cxv - bx)} ${fx(cyv - bh)}H${fx(cxv + bx)}M${fx(cxv - bx)} ${fx(cyv + bh)}H${fx(cxv + bx)}" fill="none" stroke="#999" stroke-width="0.2" stroke-dasharray="1.2 0.8"/>`);
    // flat at the bottom, hole on the axis
    o.push(`<path d="M${fx(cxv - BL.flat / 2)} ${fx(cyv + fH)}H${fx(cxv + BL.flat / 2)}" stroke="#666" stroke-width="0.6"/>`);
    o.push(`<path d="M${fx(cxv - BL.hole / 2)} ${fx(cyv - R)}V${fx(cyv + fH)}M${fx(cxv + BL.hole / 2)} ${fx(cyv - R)}V${fx(cyv + fH)}M${fx(cxv)} ${fx(cyv - R - 4)}V${fx(cyv + R + 4)}" fill="none" stroke="#999" stroke-width="0.2" stroke-dasharray="1.5 1"/>`);
    for (const g of ballGlyphs(L, viewLon, R)) sc.push(`<path d="${dPoly(tr(g.pts, cxv, cyv))}"/>`);
    txt(cxv, cyv - R - 8, label, 3.6, 'font-weight="bold" text-anchor="middle"');
    return [cxv, cyv];
  };
  const cy0 = 100;
  view(55, cy0, 'Front view (longitude 0°)  ·  منظر أمامي', 0);
  view(150, cy0, 'Rear view (longitude 180°)  ·  منظر خلفي', 180);
  // dimensions on the front view
  const dim = (x0, y0, x1, y1, s, extra = '') => { o.push(`<path d="M${fx(x0)} ${fx(y0)}L${fx(x1)} ${fx(y1)}" stroke="#333" stroke-width="0.2"/>`); txt((x0 + x1) / 2, (y0 + y1) / 2 - 1, s, 3, extra); };
  dim(55 - R, cy0 + R + 12, 55 + R, cy0 + R + 12, `Ø${BL.dia}`, 'text-anchor="middle"');
  dim(55 - BL.flat / 2, cy0 + fH + 6, 55 + BL.flat / 2, cy0 + fH + 6, `flat Ø${BL.flat}`, 'text-anchor="middle"');
  txt(55 + R + 4, cy0 - 1.5, `raised band ${BL.bandH} tall, ${BL.bandProud} proud (hides the seam of the two halves)`, 2.8);
  txt(55 + 4, cy0 - R - 1.5, `Ø${BL.hole} hole on the axis`, 2.8);
  // axial section at the right
  const sx = 243; const sy = cy0;
  const sec = arc(sx, sy, R, Math.atan2(fH, BL.flat / 2), -Math.PI - Math.atan2(fH, BL.flat / 2), 0.3);
  txt(sx, sy - R - 8, 'Section through the axis  ·  قطاع', 3.6, 'font-weight="bold" text-anchor="middle"');
  o.push(`<path d="${dPoly(sec)}" fill="#f2f2f2" stroke="#666" stroke-width="0.35"/>`);
  o.push(`<rect x="${fx(sx - BL.hole / 2)}" y="${fx(sy - R)}" width="${BL.hole}" height="${fx(R + fH)}" fill="#fff" stroke="#666" stroke-width="0.25"/>`);
  o.push(`<path d="M${fx(sx - R - BL.bandProud)} ${fx(sy - bhOf(BL))}h${fx(BL.bandProud + 1)}M${fx(sx - R - BL.bandProud)} ${fx(sy + bhOf(BL))}h${fx(BL.bandProud + 1)}M${fx(sx + R + BL.bandProud)} ${fx(sy - bhOf(BL))}h${fx(-BL.bandProud - 1)}M${fx(sx + R + BL.bandProud)} ${fx(sy + bhOf(BL))}h${fx(-BL.bandProud - 1)}" stroke="#666" stroke-width="0.3"/>`);
  o.push(`<path d="M${fx(sx - R - 6)} ${fx(sy)}H${fx(sx + R + 6)}" stroke="#c00000" stroke-width="0.2" stroke-dasharray="2 1"/>`);
  txt(sx - R, sy + 2.6, 'seam of the two halves (if carved in two)', 2.6);
  txt(sx, sy + fH + 8, `height flat to top ${fx(Math.round(raw.ballH * 100) / 100)}`, 3, 'text-anchor="middle"');
  txt(sx, sy + fH + 12, `flat ${fx(Math.round((R - fH) * 100) / 100)} mm below the sphere's bottom`, 2.8, 'text-anchor="middle"');
  // table of positions
  let ty = 160;
  txt(8, ty, `Carved decorations: ${L.deco.filter((d) => d.kind === 'star').length} five-point stars (S) and ${L.deco.filter((d) => d.kind === 'crescent').length} crescents (C), each about ${BL.deco} mm, carved ${BL.decoDepth} mm deep and painted dark.`, 3.2, 'font-weight="bold"');
  txt(8, ty + 4.5, 'Longitude from the front centre (to the right +), latitude from the equator (up +).', 3.2);
  ar(SW - 8, ty + 4.5, 'الزخارف: نجوم وهلالات محفورة ١ مم وبتتدهن غامق. الأماكن بزاوية الطول والعرض زي الجدول.', 3.4);
  ty += 13;
  txt(8, ty, 'No.', 3.2, 'font-weight="bold"'); txt(26, ty, 'Type', 3.2, 'font-weight="bold"'); txt(46, ty, 'Longitude', 3.2, 'font-weight="bold"'); txt(70, ty, 'Latitude', 3.2, 'font-weight="bold"');
  L.deco.forEach((d, i) => {
    const col = Math.floor(i / 8); const row = i % 8; const x0 = 8 + col * 95; const y = ty + 5 + row * 4.6;
    txt(x0, y, d.id, 3); txt(x0 + 14, y, d.kind === 'star' ? 'star' : 'crescent', 3); txt(x0 + 38, y, `${d.lon}°`, 3); txt(x0 + 60, y, `${d.lat > 0 ? '+' : ''}${d.lat}°`, 3);
  });
  const hh = ty + 5 + 8 * 4.6 + 8;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${SW}mm" height="${fx(hh)}mm" viewBox="0 0 ${SW} ${fx(hh)}">
<title>${esc(model.title)} – wooden ball, NOT A LASER PART – PROTOTYPE</title>
<rect x="0" y="0" width="${SW}" height="${fx(hh)}" fill="#ffffff"/>
<g id="NOTES" fill="#666666" font-family="Arial, 'Noto Sans Arabic', sans-serif">
${o.join('\n')}
</g>
<g id="SCORE" fill="none" stroke="#0000ff" stroke-width="0.1">
${sc.join('\n')}
</g>
</svg>
`;
}
const bhOf = (BL) => BL.bandH / 2;

const WARM = '#f4f0e6'; const WARM_D = '#8a8576'; const SILVER = '#d5dbe0'; const SILVER_D = '#6b7780';
/** The ball (flat bottom, centre (0, cy)) as a drawing path, mm. */
function ballPath(R, flat, cy) {
  const fH = Math.sqrt(R * R - (flat / 2) * (flat / 2)); const a0 = Math.atan2(fH, flat / 2);
  return dPoly(arc(0, cy, R, a0, -Math.PI - a0, 0.3));
}
/** Front elevation of the Mihrab Lantern, mm, y down from the crescent tip (0) to the table (H). Optionally the candle ghost. */
function mihrabElevationSvg(L) {
  const { model, Z, parts, raw, p } = L; const H = model.H; const W = model.W; const t = p.thickness; const B = model.base; const BL = model.ball;
  const Y = (z) => H - z; const o = []; const glow = '#f6c35b';
  const un = (pt, poly) => poly.map(([x, y]) => [x - pt.off[0], y - pt.off[1]]);
  const sk = raw.skirtW; const fl = B.footL; const fh = B.footH;
  o.push(`<path d="${dPoly([[-sk / 2, Y(B.skirtH)], [sk / 2, Y(B.skirtH)], [sk / 2, Y(0)], [sk / 2 - fl, Y(0)], [sk / 2 - fl - 1.5, Y(fh)], [-sk / 2 + fl + 1.5, Y(fh)], [-sk / 2 + fl, Y(0)], [-sk / 2, Y(0)]])}" fill="#d9d3c3" stroke="${WARM_D}" stroke-width="0.3"/>`);
  o.push(`<rect x="${fx(-raw.plateW / 2)}" y="${fx(Y(B.skirtH + t))}" width="${fx(raw.plateW)}" height="${fx(t)}" fill="${WARM}" stroke="${WARM_D}" stroke-width="0.3"/>`);
  // the body: front wall with its holes, the candle seen through the arch
  const fw = parts.find((q) => q.id.endsWith('wall-front'));
  o.push(`<rect x="${fx(-W / 2)}" y="${fx(Y(Z.zBodyTop))}" width="${fx(W)}" height="${fx(model.bodyH)}" fill="${WARM}" stroke="${WARM_D}" stroke-width="0.4"/>`);
  o.push(`<path d="${fw.holes.map((hh) => dPoly(un(fw, hh).map(([x, y]) => [x - W / 2, Y(Z.zBodyTop) + y]))).join('')}" fill="${glow}"/>`);
  const cd = model.candle;
  o.push(`<rect x="${fx(-cd.dia / 2)}" y="${fx(Y(Z.zBaseTop + cd.height))}" width="${cd.dia}" height="${cd.height}" rx="3" fill="#fff3c4" stroke="#b08a00" stroke-width="0.4" stroke-dasharray="1.5 1"/>`);
  o.push(`<path d="M0 ${fx(Y(Z.zBaseTop + cd.height + 9))}q3 4 0 8q-3 -4 0 -8z" fill="#ffb000"/>`);
  // plaque
  const tp = (poly) => poly.map(([x, y]) => [x, Y(Z.zBodyTop) + raw.plaqueTop + y]);
  o.push(`<path d="${dPoly(tp(raw.plaqueOut))}" fill="#e9e2d0" stroke="${WARM_D}" stroke-width="0.3"/>`);
  const na = raw.nameArea; o.push(`<path d="${dPoly(tp(rect(na.x, na.y, na.w, na.h)))}" fill="none" stroke="${WARM_D}" stroke-width="0.3" stroke-dasharray="1.5 1"/>`);
  // roof, ball ring
  o.push(`<rect x="${fx(-raw.S / 2)}" y="${fx(Y(Z.zRoofTop))}" width="${fx(raw.S)}" height="${fx(t)}" fill="${WARM}" stroke="${WARM_D}" stroke-width="0.3"/>`);
  o.push(`<rect x="-15" y="${fx(Y(Z.zRingTop))}" width="30" height="${fx(t)}" fill="${WARM}" stroke="${WARM_D}" stroke-width="0.3"/>`);
  // the mosque shapes: the back one (right) first, then the ball, then the front one (left)
  const mosqueSvg = (pt, mx) => {
    const base = Y(Z.zRoofTop) - model.mosque.h;
    const T = (poly) => un(pt, poly).map(([x, y]) => [x + mx - raw.S / 2, base + y]);
    return `<path d="${dPoly(T(pt.outline))}" fill="${WARM}" stroke="${WARM_D}" stroke-width="0.35"/><path d="${pt.holes.map((hh) => dPoly(T(hh))).join('')}" fill="${glow}"/>`;
  };
  o.push(mosqueSvg(raw.mqR, raw.mosqueAt[1].x));
  const cyBall = Y(Z.zRingTop + raw.flatH);
  o.push(`<path d="${ballPath(raw.R, BL.flat, cyBall)}" fill="${WARM}" stroke="${WARM_D}" stroke-width="0.4"/>`);
  o.push(`<path d="M${fx(-raw.R - BL.bandProud)} ${fx(cyBall - BL.bandH / 2)}h${fx(2 * (raw.R + BL.bandProud))}v${BL.bandH}h${fx(-2 * (raw.R + BL.bandProud))}z" fill="${WARM}" stroke="${WARM_D}" stroke-width="0.3"/>`);
  for (const g of ballGlyphs(L, 0, raw.R)) o.push(`<path d="${dPoly(tr(g.pts, 0, cyBall))}" fill="#6b4b2a"/>`);
  o.push(mosqueSvg(raw.mqL, raw.mosqueAt[0].x));
  // rod and crescent
  o.push(`<rect x="${fx(-RF_ROD(model) / 2)}" y="${fx(Y(Z.zCrescent + model.crescent.slotD))}" width="${RF_ROD(model)}" height="${fx(Z.zCrescent - Z.zBallTop + model.crescent.slotD)}" fill="#c9a24a" stroke="#6b5214" stroke-width="0.2"/>`);
  o.push(`<path d="${dPoly(raw.crOutline)}" fill="${SILVER}" stroke="${SILVER_D}" stroke-width="0.3"/>`);
  return o.join('\n');
}
const RF_ROD = (model) => model.roof.rodHole;
/** Roof seen from above, mm (1:1), the roof's centre at (0, 0). */
function mihrabPlanSvg(L) {
  const { model, parts, raw, p } = L; const t = p.thickness; const S = raw.S; const o = [];
  const roof = parts.find((q) => q.id.endsWith('-roof'));
  const un = (poly) => poly.map(([x, y]) => [x - roof.off[0] - S / 2, y - roof.off[1] - S / 2]);
  o.push(`<path d="${dPoly(un(roof.outline))}" fill="${WARM}" stroke="${WARM_D}" stroke-width="0.4"/>`);
  o.push(`<path d="${roof.slots.map((s) => dPoly(un(s))).join('')}" fill="#fff" stroke="${WARM_D}" stroke-width="0.25"/>`);
  o.push(`<path d="${roof.holes.map((s) => dPoly(un(s))).join('')}" fill="#fff" stroke="${WARM_D}" stroke-width="0.25"/>`);
  const m = model.mosque;
  for (const a of raw.mosqueAt) {
    o.push(`<rect x="${fx(a.x - S / 2 - m.w / 2)}" y="${fx(a.y - S / 2 - t / 2)}" width="${m.w}" height="${t}" fill="#b5793f" stroke="#5a3418" stroke-width="0.3"/>`);
    const bc = (m.braceU0 + m.braceU1) / 2;
    const y0 = a.y - S / 2 + a.dir * (t / 2); const y1 = y0 + a.dir * m.braceL;
    o.push(`<rect x="${fx(a.x - S / 2 - t / 2)}" y="${fx(Math.min(y0, y1))}" width="${t}" height="${m.braceL}" fill="#d9a56b" stroke="#5a3418" stroke-width="0.3"/>`);
    void bc;
  }
  o.push(`<circle cx="0" cy="0" r="${raw.R}" fill="none" stroke="#666" stroke-width="0.3" stroke-dasharray="2 1"/>`);
  o.push(`<circle cx="0" cy="0" r="${model.ring.od / 2}" fill="none" stroke="#0000ff" stroke-width="0.3"/>`);
  return o.join('\n');
}

function mihrabAssemblySvg(L) {
  const { model, Z, dims, p, raw } = L; const t = p.thickness; const H = model.H; const BL = model.ball; const CR = model.crescent; const cd = model.candle;
  const SW = 420; const o = [];
  const txt = (x, y, s, size = 3.6, extra = '') => o.push(`<text x="${fx(x)}" y="${fx(y)}" font-size="${size}" ${extra}>${esc(s)}</text>`);
  const ar = (x, y, s, size = 3.8, extra = '') => o.push(`<text x="${fx(x)}" y="${fx(y)}" font-size="${size}" direction="rtl" text-anchor="start" unicode-bidi="embed" ${extra}>${esc(s)}</text>`);
  o.push(`<rect x="4" y="4" width="${SW - 8}" height="27" fill="#fff6f6" stroke="#c00000" stroke-width="0.4"/>`);
  txt(8, 11, `${model.title} (${model.titleAr}) – assembly and candle`, 6, 'font-weight="bold" fill="#222"');
  txt(8, 18, WARN_EN, 3.8, 'font-weight="bold" fill="#c00000"');
  ar(SW - 8, 25, WARN_AR, 4.2, 'font-weight="bold" fill="#c00000"');
  txt(8, 29.5, `Overall ${dims.W} × ${dims.D} × ${H} mm (W × D × H, feet to the crescent tip) · body ${dims.body.W} × ${dims.body.D} × ${dims.body.H} · ${L.materialNote} · slot ${p.slot} · kerf ${p.kerf} · candle Ø${cd.dia} × ${cd.height}`, 3.1, 'fill="#333"');
  // (1) front view 1:2
  const ex = 12; const ey = 40; const sc = 0.5;
  o.push(`<g transform="translate(${ex + (dims.W / 2) * sc + 8} ${ey}) scale(${sc})">${mihrabElevationSvg(L)}</g>`);
  const exL = ex + 8; const exR = ex + 8 + dims.W * sc;
  o.push(`<g stroke="#333" stroke-width="0.2" fill="none"><path d="M${exR + 6} ${ey}H${exR + 12}M${exR + 6} ${ey + H * sc}H${exR + 12}M${exR + 9} ${ey}V${ey + H * sc}"/><path d="M${exL} ${ey + H * sc + 5}V${ey + H * sc + 9}M${exR} ${ey + H * sc + 5}V${ey + H * sc + 9}M${exL} ${ey + H * sc + 7}H${exR}"/></g>`);
  txt(exR + 10.5, ey + (H * sc) / 2, `H ${H}`, 3.4, `transform="rotate(-90 ${exR + 10.5} ${ey + (H * sc) / 2})" text-anchor="middle"`);
  txt((exL + exR) / 2, ey + H * sc + 13, `${dims.W} (roof) · body ${dims.body.W} · base ${raw.plateW}`, 3.2, 'text-anchor="middle"');
  txt(exL, ey - 3, 'Front view, scale 1:2  ·  منظر أمامي، مقياس ١:٢', 3.4, 'font-weight="bold"');
  txt(exL, ey + H * sc + 19, `Dashed candle: Ø${cd.dia} × ${cd.height}, seen through the arch.`, 2.8);
  // (2) roof plan 1:1 at the right
  const px = 172; const py = 40;
  txt(px, py, 'Roof from above, 1:1  ·  السقف من فوق', 3.4, 'font-weight="bold"');
  o.push(`<g transform="translate(${px + raw.S / 2} ${py + 8 + raw.S / 2})">${mihrabPlanSvg(L)}</g>`);
  txt(px, py + 8 + raw.S + 6, 'brown: the 2 mosque shapes (60 mm wide) and their braces · dashed: the ball Ø70 · blue: ball ring', 2.8);
  txt(px, py + 8 + raw.S + 10, 'front of the lantern is at the bottom of this plan; the cord hole is at the front right', 2.8);
  // (3) the candle goes in and out through the arch (front view of the lower body 1:2 is above): notes
  const nx = 330; let ny = 48;
  txt(nx, ny, 'Candle and arch', 3.6, 'font-weight="bold"'); ny += 5;
  const nt = [`arch opening ${raw.archW} mm wide (candle Ø${cd.dia} + 10 = ${cd.dia + 10})`, `${raw.r1(raw.archSide.openH)} mm tall on 3 walls, ${raw.r1(raw.archFront.openH)} mm on the front`, `bottom rail ${model.walls.rail} mm: lift the candle over it`, `inside height ${fx(Z.zBodyTop - Z.zBaseTop)} mm (candle ${cd.height})`, `locating ring Ø${model.candle.ringID} on the base plate`];
  for (const s of nt) { txt(nx, ny, s, 2.9); ny += 4.2; }
  { // the candle comes out through the arch: wall seen from the front at 1:2.5, the candle lifted over the rail and slid out
    const k = 0.32; const W = model.W; const Hb = model.bodyH; const ar0 = raw.archSide; const cdl = cd.height; const fl = model.walls.rail;
    const gx = nx + 1; const gy = ny + 6;
    o.push(`<g transform="translate(${fx(gx)} ${fx(gy)}) scale(${k})">`
      + `<rect x="0" y="0" width="${W}" height="${Hb}" fill="${WARM}" stroke="${WARM_D}" stroke-width="0.8"/>`
      + `<path d="${dPoly([...ar0.curve, [W / 2 + raw.archW / 2, Hb - fl], [W / 2 - raw.archW / 2, Hb - fl]])}" fill="#f6c35b" stroke="${WARM_D}" stroke-width="0.8"/>`
      + `<rect x="${fx(W / 2 - cd.dia / 2)}" y="${fx(Hb - fl - cdl - 12)}" width="${cd.dia}" height="${cdl}" rx="3" fill="#fff3c4" stroke="#b08a00" stroke-width="0.8" stroke-dasharray="3 2"/>`
      + `<rect x="${fx(W + 28)}" y="${fx(Hb - fl - cdl - 12)}" width="${cd.dia}" height="${cdl}" rx="3" fill="#fff3c4" stroke="#b08a00" stroke-width="0.8"/>`
      + `<path d="M${fx(W / 2 + 10)} ${fx(Hb - fl - cdl / 2 - 12)}H${fx(W + 24)}" stroke="#c00000" stroke-width="1.6" marker-end="url(#mihArrow)"/>`
      + `<path d="M${fx(W / 2)} ${fx(Hb - fl - 12)}v10" stroke="#c00000" stroke-width="1.2" stroke-dasharray="2 1.5"/>`
      + '</g>');
    o.push('<defs><marker id="mihArrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6z" fill="#c00000"/></marker></defs>');
    txt(gx, gy + Hb * k + 5, 'lift over the rail, slide out through the arch', 2.6);
  }
  // (4) stack order, bottom to top (EN + AR)
  let yy = ey + H * sc + 30;
  txt(12, yy, 'Stack order, bottom to top (glue each to the one below)', 4, 'font-weight="bold"'); ar(SW - 12, yy, 'ترتيب التركيب من تحت لفوق', 4.2, 'font-weight="bold"'); yy += 7;
  const items = [
    ['skirt boards (feet at the ends) under the base plate; candle ring Ø52 inside on the plate', 'ألواح القاعدة تحت اللوح، وحلقة الشمعة فوقه'],
    [`4 walls with an arch each, tabs into the base plate; plaque on the front wall (blue outline), blank name area ${L.plaque.nameArea.w} × ${L.plaque.nameArea.h}`, 'الحيطان الأربعة بالأقواس، واللوحة على الحيط الأمامي'],
    ['roof on the wall tabs; cord hole at the front right for the tassel (bought)', 'السقف على ألسنة الحيطان، وفتحة الخيط قدام يمين'],
    ['two mosque shapes in the roof slots (left front, right back, crescent on the right one), each with its triangle brace at 90°', 'الجامعين في شقوق السقف وكل واحد له سناد مثلث'],
    [`ball ring Ø${model.ring.od} / Ø${model.ring.id} at the roof centre (blue circle); Ø${model.roof.rodHole} rod ${L.rodLen} mm through the roof and the ball`, 'حلقة الكورة في نص السقف، والسيخ من السقف للكورة'],
    [`wooden ball Ø${BL.dia} (NOT a laser part, see mihrablantern-ball.svg): its flat Ø${BL.flat} sits on the ring`, 'الكورة الخشب مش ليزر: بتتنحت CNC أو بتتشترى'],
    [`crescent (2 silver acrylic layers glued, ${CR.h} mm) with its foot slot on the rod; ${fx(Math.round((Z.zCrescent - Z.zBallTop) * 100) / 100)} mm of rod shows under it`, 'الهلال (طبقتين فضي ملزوقين) على السيخ'],
  ];
  items.forEach(([en, aa], i) => { txt(12, yy, `${i + 1}. ${en}`, 3.2); yy += 4.6; ar(SW - 12, yy, `${'١٢٣٤٥٦٧'[i]}. ${aa}`, 3.4); yy += 6.4; });
  yy += 2;
  // (5) candle in 3 steps
  const stepsEn = [
    `Candle: it goes in and out through any arch. Lift it over the ${model.walls.rail} mm rail and slide it out (the roof, ball and crescent stay as they are).`,
    'Switch it on at its base (most LED pillar candles have a switch underneath) or change its batteries.',
    `Slide it back in and stand it inside the Ø${model.candle.ringID} ring on the base plate. This lantern stands on its feet and is not hung up.`,
  ];
  const stepsAr = [
    'الشمعة: بتدخل وتطلع من أي قوس. ارفعها فوق الحافة (١٢ مم) واسحبها بره، والسقف والكورة والهلال يفضلوا مكانهم.',
    'شغّلها من الزرار اللي تحتها، أو غيّر البطاريات.',
    'رجّعها جوه وحطها جوه الحلقة Ø٥٢ على القاعدة. الفانوس بيقف على رجليه.',
  ];
  txt(12, yy, 'Candle: switching it on and changing batteries – 3 steps', 4.2, 'font-weight="bold"'); ar(SW - 12, yy, 'تشغيل الشمعة وتغيير البطاريات – ٣ خطوات', 4.4, 'font-weight="bold"'); yy += 7;
  stepsEn.forEach((s, i) => { txt(12, yy, `${i + 1}. ${s}`, 3.2); yy += 5; ar(SW - 12, yy, `${'١٢٣'[i]}. ${stepsAr[i]}`, 3.5); yy += 7; });
  yy += 3;
  txt(12, yy, 'Assembly order (workshop)', 4, 'font-weight="bold"'); ar(SW - 12, yy, 'ترتيب التجميع (للورشة)', 4.2, 'font-weight="bold"'); yy += 6;
  for (const s of L.asm.en) { txt(12, yy, s, 3); yy += 4.6; }
  ar(SW - 12, yy + 1, L.asm.ar, 3.4); yy += 8;
  txt(12, yy, `Paint the wood warm white after cutting and before gluing. Bought: candle, rod Ø${model.roof.rodHole} × ${L.rodLen} mm, ball Ø${BL.dia}, tassel with cord. Silver acrylic: ${model.id}-acrylic.svg.`, 2.9);
  const h2 = Math.max(250, yy + 10);
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${SW}mm" height="${fx(h2)}mm" viewBox="0 0 ${SW} ${fx(h2)}">
<title>${esc(model.title)} – assembly and candle (PROTOTYPE)</title>
<rect width="${SW}" height="${fx(h2)}" fill="#ffffff"/>
<g font-family="Arial, 'Noto Sans Arabic', sans-serif" fill="#222">
${o.join('\n')}
</g>
</svg>
`;
}

function mihrabSummary(L, model, p, lay, acrLay, wood, acrParts) {
  const r1 = (v) => Math.round(v * 10) / 10; const r2 = (v) => Math.round(v * 100) / 100;
  const { Z, raw, dims } = L; const t = p.thickness; const BL = model.ball; const CR = model.crescent; const cd = model.candle;
  const list = (ps) => ps.map((q) => ({ id: q.id, label: q.label, qty: q.qty, wMm: r1(q.bbox.w), hMm: r1(q.bbox.h) }));
  const na = L.plaque.nameArea; const MQ = model.mosque;
  return {
    title: model.title,
    overallMm: { W: dims.W, D: dims.D, H: model.H },
    bodyMm: { W: model.W, D: model.W, H: model.bodyH },
    stackMm: { base: r2(Z.zBaseTop), body: model.bodyH, roof: t, locatingRing: t, ball: r2(raw.ballH), rodStem: r2(raw.stem), crescent: CR.h },
    heightCheckMm: Math.round((Z.zBallTop + raw.stem + CR.h) * 1000) / 1000,
    plaqueMm: { w: model.plaque.w, h: model.plaque.h, kind: 'bracket-ends', scoreBorderMm: model.plaque.border },
    nameAreaMm: { w: na.w, h: na.h, fromPlaqueTopMm: na.y },
    led: {
      kind: 'battery LED pillar candle (bought)', candleDiaMm: cd.dia, candleHeightMm: cd.height, access: 'in and out through the arch (no hatch, no hanging)',
      archOpeningMm: { w: raw.archW, sidesH: r1(raw.archSide.openH), frontH: r1(raw.archFront.openH), minW: model.walls.minArchW }, railMm: model.walls.rail, locatingRingInnerDiaMm: cd.ringID,
    },
    sheetMm: { w: Math.round(lay.w), h: Math.round(lay.h) },
    acrylicSheetMm: { w: Math.round(acrLay.w), h: Math.round(acrLay.h) },
    parts: wood.length,
    acrylicParts: acrParts.length,
    woodParts: list(wood),
    acrylicPartList: list(acrParts),
    arch: { openingWidthMm: raw.archW, openingHeightSidesMm: r1(raw.archSide.openH), openingHeightFrontMm: r1(raw.archFront.openH), bandMm: model.walls.archBand, frameMm: model.walls.frame, railMm: model.walls.rail, frontPointLoweredMm: r1(raw.archFront.apex - raw.archSide.apex) },
    mosque: { widthMm: MQ.w, bodyHeightMm: MQ.h, rightHeightWithCrescentMm: r1(raw.mqR.bbox.h - t), tabs: 2, brace: 'triangle behind each shape, tab into the roof and tab through the plinth', positions: 'left shape front left, right shape back right (both face the front)', crescentNeckMm: MQ.neckW },
    ball: { diameterMm: BL.dia, holeMm: BL.hole, flatMm: BL.flat, heightMm: r2(raw.ballH), laserPart: false, note: 'NOT a laser part: CNC-carved in two halves or a bought wooden ball', bandMm: { h: BL.bandH, proud: BL.bandProud }, decorations: { stars: L.deco.filter((d) => d.kind === 'star').length, crescents: L.deco.filter((d) => d.kind === 'crescent').length, sizeMm: BL.deco, depthMm: BL.decoDepth, positions: L.deco.map((d) => ({ id: d.id, kind: d.kind, lonDeg: d.lon, latDeg: d.lat })) }, locatingRingMm: { outer: model.ring.od, inner: model.ring.id } },
    crescent: { heightMm: CR.h, layers: 2, material: `silver mirror acrylic ${model.acrylicT} mm`, star: true, footSlotMm: { w: CR.slotW, depth: CR.slotD }, visibleRodMm: r2(raw.stem) },
    materials: { wood: `${t} mm plywood or MDF, painted warm white after cutting and before gluing`, acrylic: `silver mirror acrylic ${model.acrylicT} mm (the two crescent layers only), cut separately`, ball: 'wooden ball, CNC-carved in two halves or bought (not in the cut sheet)' },
    boughtParts: [`battery LED pillar candle about Ø${cd.dia} × ${cd.height} mm`, `Ø${model.roof.rodHole} mm brass rod or wooden dowel, ${raw.rodLen} mm`, `wooden ball Ø${BL.dia} mm with a Ø${BL.hole} mm hole (or carved in two halves)`, 'tassel with cord'],
  };
}

// ---------------------------------------------------------------------------------------------- layout
function layout(parts, sheetW, gap = 7, labelH = 6, top = 0) {
  const items = parts.map((pt) => ({ pt, b: bboxOf([pt.outline]) })).sort((a, b) => b.b.h - a.b.h || b.b.w - a.b.w);
  let x = gap; let y = top + gap; let rowH = 0;
  for (const it of items) {
    if (x + it.b.w + gap > sheetW && x > gap) { x = gap; y += rowH + gap; rowH = 0; }
    const dx = x - it.b.x0; const dy = y + labelH - it.b.y0;
    const T = (poly) => tr(poly, dx, dy);
    const pt = it.pt;
    pt.outline = T(pt.outline); pt.holes = pt.holes.map(T); pt.slots = pt.slots.map(T); pt.engrave = pt.engrave.map(T);
    pt.score = pt.score.map((s) => ({ ...s, pts: T(s.pts) })); pt.notes = pt.notes.map((n) => ({ ...n, dashed: T(n.dashed) }));
    pt.off = [dx, dy]; pt.bbox = bboxOf([pt.outline]); pt.labelAt = [x, y + labelH - 1.6];
    x += Math.max(it.b.w, pt.label.length * 1.95 + 22) + gap; rowH = Math.max(rowH, it.b.h + labelH);
  }
  return { w: sheetW, h: y + rowH + gap };
}
function overlaps(parts) {
  const bad = [];
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
    const a = parts[i].bbox; const b = parts[j].bbox;
    if (a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1) bad.push([parts[i].id, parts[j].id]);
  }
  return bad;
}

// ---------------------------------------------------------------------------------------------- writers
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dPoly = (p, close = true) => `M${p.map(([x, y]) => `${fx(x)} ${fx(y)}`).join('L')}${close ? 'Z' : ''}`;
const WARN_EN = 'PROTOTYPE – not for production until the workshop confirms material thickness, joint fit and LED dimensions';
const WARN_AR = 'نموذج أولي – ليس للإنتاج قبل تأكيد الورشة لسُمك الخامة وتركيب الوصلات ومقاس الـ LED';

function titleLines(title, p, extra) {
  return [
    { t: title, size: 7, bold: true },
    { t: WARN_EN, size: 4.2, bold: true, fill: '#c00000' },
    { t: WARN_AR, size: 4.6, bold: true, fill: '#c00000', rtl: true },
    ...extra.map((t) => ({ t, size: 3.6 })),
    { t: `Parameters: thickness ${p.thickness} mm · slot ${p.slot} mm · kerf ${p.kerf} mm · min web ${p.web} mm · LED ${p.ledDia} × ${p.ledHeight} mm (pocket Ø${p.ledDia + p.ledClear})`, size: 3.6 },
    { t: 'Scale 1:1, units mm. Layers: CUT red #ff0000 0.1 mm · ENGRAVE black fill · SCORE blue · NOTES grey (do not output). Regenerate: node scripts/lantern-drawings.js --thickness 3 --slot 3.1 --kerf 0.15', size: 3.2 },
  ];
}

function svgDoc({ w, h, lines, parts, extraNotes = '' }) {
  const title = []; let ty = 10;
  for (const l of lines) {
    title.push(`<text x="${l.rtl ? w - 10 : 8}" y="${fx(ty)}" font-size="${l.size}" ${l.bold ? 'font-weight="bold"' : ''} fill="${l.fill || '#555555'}"${l.rtl ? ' direction="rtl" text-anchor="start" unicode-bidi="embed"' : ''}>${esc(l.t)}</text>`);
    ty += l.size * 1.45;
  }
  const cut = []; const eng = []; const score = []; const notes = [];
  for (const pt of parts) {
    const b = pt.bbox;
    cut.push(`<g class="part" id="part-${pt.id}" data-bbox="${fx(b.x0)} ${fx(b.y0)} ${fx(b.w)} ${fx(b.h)}"><path d="${dPoly(pt.outline)}"/>`
      + pt.holes.map((hh) => `<path d="${dPoly(hh)}"/>`).join('')
      + pt.slots.map((s) => `<path class="slot" d="${dPoly(s)}"/>`).join('') + '</g>');
    if (pt.engrave.length) eng.push(`<path id="eng-${pt.id}" d="${pt.engrave.map((e) => dPoly(e)).join('')}"/>`);
    for (const s of pt.score) score.push(`<path d="${dPoly(s.pts, s.closed)}"/>`);
    notes.push(`<text x="${fx(pt.labelAt[0])}" y="${fx(pt.labelAt[1])}" font-size="3.4">${esc(pt.label)} · ${fx(Math.round(b.w * 10) / 10)} × ${fx(Math.round(b.h * 10) / 10)}</text>`);
    for (const n of pt.notes) {
      notes.push(`<path d="${dPoly(n.dashed)}" fill="none" stroke="#9a9a9a" stroke-width="0.25" stroke-dasharray="1.5 1"/>`);
      const nb = bboxOf([n.dashed]);
      notes.push(`<text x="${fx(nb.x0 + nb.w / 2)}" y="${fx(nb.y0 + nb.h / 2)}" font-size="3" text-anchor="middle">${esc(n.text)}</text>`);
    }
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${fx(w)}mm" height="${fx(h)}mm" viewBox="0 0 ${fx(w)} ${fx(h)}">
<title>${esc(lines[0].t)} – PROTOTYPE</title>
<rect x="0" y="0" width="${fx(w)}" height="${fx(h)}" fill="#ffffff"/>
<g id="NOTES" fill="#666666" font-family="Arial, 'Noto Sans Arabic', sans-serif">
<rect x="3" y="3" width="${fx(w - 6)}" height="${fx(ty - 4)}" fill="#fff6f6" stroke="#c00000" stroke-width="0.4"/>
${title.join('\n')}
${notes.join('\n')}
${extraNotes}
</g>
<g id="ENGRAVE" fill="#000000" stroke="none" fill-rule="nonzero">
${eng.join('\n')}
</g>
<g id="SCORE" fill="none" stroke="#0000ff" stroke-width="0.1">
${score.join('\n')}
</g>
<g id="CUT" fill="none" stroke="#ff0000" stroke-width="0.1">
${cut.join('\n')}
</g>
</svg>
`;
}
function titleHeight(lines) { return 10 + lines.reduce((s, l) => s + l.size * 1.45, 0) + 2; }

// DXF R12 (AC1009) ASCII, mm, y up
function dxfDoc({ w, h, parts, lines, extra = [] }) {
  const out = [];
  const g = (code, v) => out.push(String(code), String(v));
  const Y = (y) => h - y;
  const enc = (s) => Array.from(String(s)).map((ch) => (ch.charCodeAt(0) < 128 ? ch : `\\U+${ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`)).join('');
  g(0, 'SECTION'); g(2, 'HEADER');
  g(9, '$ACADVER'); g(1, 'AC1009');
  g(9, '$INSUNITS'); g(70, 4);
  g(9, '$MEASUREMENT'); g(70, 1);
  g(9, '$EXTMIN'); g(10, 0); g(20, 0); g(30, 0);
  g(9, '$EXTMAX'); g(10, fx(w)); g(20, fx(h)); g(30, 0);
  g(0, 'ENDSEC');
  g(0, 'SECTION'); g(2, 'TABLES');
  g(0, 'TABLE'); g(2, 'LTYPE'); g(70, 1);
  g(0, 'LTYPE'); g(2, 'CONTINUOUS'); g(70, 0); g(3, 'Solid line'); g(72, 65); g(73, 0); g(40, 0);
  g(0, 'ENDTAB');
  g(0, 'TABLE'); g(2, 'LAYER'); g(70, 4);
  for (const [name, col] of [['CUT', 1], ['ENGRAVE', 7], ['SCORE', 5], ['NOTES', 8]]) { g(0, 'LAYER'); g(2, name); g(70, 0); g(62, col); g(6, 'CONTINUOUS'); }
  g(0, 'ENDTAB');
  g(0, 'ENDSEC');
  g(0, 'SECTION'); g(2, 'BLOCKS'); g(0, 'ENDSEC');
  g(0, 'SECTION'); g(2, 'ENTITIES');
  const poly = (layer, pts, closed = true) => {
    g(0, 'POLYLINE'); g(8, layer); g(66, 1); g(10, 0); g(20, 0); g(30, 0); g(70, closed ? 1 : 0);
    for (const [x, y] of pts) { g(0, 'VERTEX'); g(8, layer); g(10, fx(x)); g(20, fx(Y(y))); g(30, 0); }
    g(0, 'SEQEND'); g(8, layer);
  };
  const text = (layer, x, y, size, s) => { g(0, 'TEXT'); g(8, layer); g(10, fx(x)); g(20, fx(Y(y))); g(30, 0); g(40, fx(size)); g(1, enc(s)); };
  let ty = 10;
  for (const l of lines) { text('NOTES', 8, ty, l.size * 0.8, l.t); ty += l.size * 1.45; }
  for (const pt of parts) {
    poly('CUT', pt.outline); for (const hh of pt.holes) poly('CUT', hh); for (const s of pt.slots) poly('CUT', s);
    for (const e of pt.engrave) poly('ENGRAVE', e);
    for (const s of pt.score) poly('SCORE', s.pts, s.closed);
    text('NOTES', pt.labelAt[0], pt.labelAt[1], 3, `${pt.label}`);
    for (const n of pt.notes) poly('NOTES', n.dashed);
  }
  for (const e of extra) if (e.kind === 'poly') poly(e.layer, e.pts, e.closed !== false); else text(e.layer, e.x, e.y, e.size, e.t);
  g(0, 'ENDSEC'); g(0, 'EOF');
  return out.join('\n') + '\n';
}

/** Re-read a DXF and check its structure. Throws on a problem, returns counts. */
function validateDxf(src) {
  const lines = src.replace(/\r/g, '').split('\n'); if (lines[lines.length - 1] === '') lines.pop();
  if (lines.length % 2) throw new Error('DXF: odd number of lines');
  const pairs = [];
  for (let i = 0; i < lines.length; i += 2) {
    const code = Number(lines[i].trim()); if (!Number.isInteger(code)) throw new Error(`DXF: bad group code at line ${i + 1}`);
    pairs.push([code, lines[i + 1]]);
  }
  const res = { layers: new Set(), used: {}, polylines: 0, vertices: 0, texts: 0, insunits: null, version: null };
  let section = null; let inPoly = null;
  for (let i = 0; i < pairs.length; i++) {
    const [c, v] = pairs[i];
    if (c === 9 && v === '$INSUNITS') res.insunits = Number(pairs[i + 1][1]);
    if (c === 9 && v === '$ACADVER') res.version = pairs[i + 1][1];
    if (c !== 0) { if ([10, 20, 30, 40].includes(c) && !Number.isFinite(Number(v))) throw new Error(`DXF: non-numeric value for code ${c}`); continue; }
    if (v === 'SECTION') { section = pairs[i + 1][1]; continue; }
    if (v === 'ENDSEC') { section = null; continue; }
    if (section === 'TABLES' && v === 'LAYER' && pairs[i + 1][0] === 2) res.layers.add(pairs[i + 1][1]);
    if (section !== 'ENTITIES') continue;
    const layer = (() => { for (let k = i + 1; k < pairs.length && pairs[k][0] !== 0; k++) if (pairs[k][0] === 8) return pairs[k][1]; return null; })();
    if (v === 'POLYLINE') { if (inPoly) throw new Error('DXF: POLYLINE inside POLYLINE'); inPoly = { n: 0, layer }; res.polylines++; res.used[layer] = (res.used[layer] || 0) + 1; }
    else if (v === 'VERTEX') { if (!inPoly) throw new Error('DXF: VERTEX outside POLYLINE'); inPoly.n++; res.vertices++; }
    else if (v === 'SEQEND') { if (!inPoly || inPoly.n < 2) throw new Error('DXF: POLYLINE with fewer than 2 vertices'); inPoly = null; }
    else if (v === 'TEXT') { res.texts++; }
    else if (v !== 'EOF') throw new Error(`DXF: unexpected entity ${v}`);
    if (layer && !res.layers.has(layer)) throw new Error(`DXF: entity on undeclared layer ${layer}`);
  }
  if (inPoly) throw new Error('DXF: unterminated POLYLINE');
  if (pairs[pairs.length - 1][1] !== 'EOF') throw new Error('DXF: missing EOF');
  return res;
}

// ---------------------------------------------------------------------------------------------- elevation (assembled front view)
/** Front elevation, mm, y down from the top of the ring (0) to the floor (H). Returns SVG markup. */
function elevationSvg(L, opts = {}) {
  const { model, Z, dims, parts, facets, plaque } = L; const H = model.H; const W = model.W; const t = L.p.thickness;
  const wood = opts.wood || '#b5793f'; const dark = '#7a4a22'; const glow = '#f6c35b'; const light = '#ecca92';
  const Y = (z) => H - z; const o = [];
  const B = model.base;
  // skirt (front board) with feet
  const sk = dims.skirt; const fl = B.footL; const fh = B.footH;
  o.push(`<path d="${dPoly([[-sk / 2, Y(B.skirtH)], [sk / 2, Y(B.skirtH)], [sk / 2, Y(0)], [sk / 2 - fl, Y(0)], [sk / 2 - fl - 1.5, Y(fh)], [-sk / 2 + fl + 1.5, Y(fh)], [-sk / 2 + fl, Y(0)], [-sk / 2, Y(0)]])}" fill="${dark}"/>`);
  o.push(`<rect x="${fx(-dims.plate / 2)}" y="${fx(Y(B.skirtH + t))}" width="${fx(dims.plate)}" height="${fx(t)}" fill="${wood}" stroke="${dark}" stroke-width="0.3"/>`);
  B.steps.forEach((st, si) => { const s = W + 2 * st.ov; o.push(`<rect x="${fx(-s / 2)}" y="${fx(Y(B.skirtH + t * (si + 2)))}" width="${fx(s)}" height="${fx(t)}" fill="${wood}" stroke="${dark}" stroke-width="0.3"/>`); });
  // front wall with its holes
  const fw = parts.find((q) => q.id.endsWith('wall-front'));
  const tw = (poly) => poly.map(([x, y]) => [x - fw.off[0] - W / 2, Y(Z.zBodyTop) + y - fw.off[1]]);
  o.push(`<rect x="${fx(-W / 2)}" y="${fx(Y(Z.zBodyTop))}" width="${fx(W)}" height="${fx(model.bodyH)}" fill="${wood}" stroke="${dark}" stroke-width="0.4"/>`);
  o.push(`<path d="${fw.holes.map((hh) => dPoly(tw(hh))).join('')}" fill="${glow}"/>`);
  if (model._arch) {
    const ar = parts.find((q) => q.id.endsWith('-arch'));
    o.push(`<path d="${dPoly(ar.outline.map(([x, y]) => [x - ar.off[0], Y(Z.zBodyTop) + y - ar.off[1]]))}" fill="${light}" stroke="${dark}" stroke-width="0.3"/>`);
  }
  const pTop = model.plaque.kind === 'scallop' ? model.plaque.top : model.plaque.centerY - model.plaque.h / 2;
  const tp = (poly) => poly.map(([x, y]) => [x, Y(Z.zBodyTop) + pTop + y]);
  o.push(`<path d="${dPoly(tp(plaque.outline))}" fill="${light}" stroke="${dark}" stroke-width="0.3"/>`);
  o.push(`<path d="${plaque.engrave.map((e) => dPoly(tp(e))).join('')}" fill="#4a2a12"/>`);
  if (opts.nameArea !== false) { const na = plaque.nameArea; o.push(`<path d="${dPoly(tp(rect(na.x, na.y, na.w, na.h)))}" fill="none" stroke="#4a2a12" stroke-width="0.3" stroke-dasharray="1.5 1"/>`); }
  // cap
  let zc = Z.zBodyTop;
  for (const l of model.cap) { const s = W + 2 * l.ov; o.push(`<rect x="${fx(-s / 2)}" y="${fx(Y(zc + t))}" width="${fx(s)}" height="${fx(t)}" fill="${wood}" stroke="${dark}" stroke-width="0.3"/>`); zc += t; }
  // roof: front facets projected (x = u, z = z_i + s·sin α)
  const R = model.roof;
  for (const f of facets) {
    const z0 = Z.zCapTop + R.z[f.i];
    const pr = (poly) => poly.map(([u, y]) => [u * 1, Y(z0 + (f.L - y) * Math.sin(f.a))]);
    const outer = [[-R.r[f.i], Y(z0)], [R.r[f.i], Y(z0)], [R.r[f.i + 1], Y(Z.zCapTop + R.z[f.i + 1])], [-R.r[f.i + 1], Y(Z.zCapTop + R.z[f.i + 1])]];
    o.push(`<path d="${dPoly(outer)}" fill="${wood}" stroke="${dark}" stroke-width="0.4"/>`);
    o.push(`<path d="${f.holes.map((hh) => dPoly(pr(hh))).join('')}" fill="${glow}" opacity="0.85"/>`);
  }
  const cw = R.r[R.r.length - 1] + 1.5;
  o.push(`<rect x="${fx(-cw)}" y="${fx(Y(Z.zRoofTop + t))}" width="${fx(2 * cw)}" height="${fx(t)}" fill="${wood}" stroke="${dark}" stroke-width="0.3"/>`);
  const sp = parts.find((q) => q.id.endsWith('spine-a'));
  // ring + stem: the spine A part above the collar
  const ro = model.ring.od / 2; const ringCy = Y(Z.zRoofTop + t + Z.stem + ro);
  o.push(`<rect x="${fx(-L.stemW / 2)}" y="${fx(Y(Z.zRoofTop + t + Z.stem) - 0.5)}" width="${fx(L.stemW)}" height="${fx(Z.stem + 1)}" fill="${wood}"/>`);
  o.push(`<path d="${dPoly(circle(0, ringCy, ro))}${dPoly(circle(0, ringCy, model.ring.id / 2).reverse())}" fill="${wood}" fill-rule="evenodd" stroke="${dark}" stroke-width="0.3"/>`);
  void sp;
  return o.join('\n');
}

// ---------------------------------------------------------------------------------------------- assembly / LED sheet
function assemblySvg(L) {
  const { model, Z, dims, p, bay, led } = L; const t = p.thickness; const H = model.H;
  const SW = 420; const SH = 297 + 60;
  const o = [];
  const txt = (x, y, s, size = 3.6, extra = '') => o.push(`<text x="${fx(x)}" y="${fx(y)}" font-size="${size}" ${extra}>${esc(s)}</text>`);
  const ar = (x, y, s, size = 3.8, extra = '') => o.push(`<text x="${fx(x)}" y="${fx(y)}" font-size="${size}" direction="rtl" text-anchor="start" unicode-bidi="embed" ${extra}>${esc(s)}</text>`);
  // title
  o.push(`<rect x="4" y="4" width="${SW - 8}" height="27" fill="#fff6f6" stroke="#c00000" stroke-width="0.4"/>`);
  txt(8, 11, `${model.title} (${model.titleAr}) – assembly and LED access`, 6, 'font-weight="bold" fill="#222"');
  txt(8, 18, WARN_EN, 3.8, 'font-weight="bold" fill="#c00000"');
  ar(SW - 8, 25, WARN_AR, 4.2, 'font-weight="bold" fill="#c00000"');
  txt(8, 29.5, `Overall ${dims.W} × ${dims.D} × ${H} mm (W × D × H, ${L.acrylic ? 'base to crescent' : 'feet to ring'}) · body ${dims.body.W} × ${dims.body.D} × ${dims.body.H} · ${L.materialNote || `${p.thickness} mm ply`} · slot ${p.slot} · kerf ${p.kerf} · LED ${p.ledDia} × ${p.ledHeight}`, 3.1, 'fill="#333"');
  // (1) front elevation at 1:2
  const ex = 12; const ey = 40; const sc = 0.5;
  o.push(`<g transform="translate(${ex + (dims.W / 2) * sc + 8} ${ey}) scale(${sc})">${(L.acrylic ? mashElevationSvg : elevationSvg)(L)}</g>`);
  const exL = ex + 8; const exR = ex + 8 + dims.W * sc;
  o.push(`<g stroke="#333" stroke-width="0.2" fill="none"><path d="M${exR + 6} ${ey}H${exR + 12}M${exR + 6} ${ey + H * sc}H${exR + 12}M${exR + 9} ${ey}V${ey + H * sc}"/><path d="M${exL} ${ey + H * sc + 5}V${ey + H * sc + 9}M${exR} ${ey + H * sc + 5}V${ey + H * sc + 9}M${exL} ${ey + H * sc + 7}H${exR}"/></g>`);
  txt(exR + 10.5, ey + (H * sc) / 2, `H ${H}`, 3.4, `transform="rotate(-90 ${exR + 10.5} ${ey + (H * sc) / 2})" text-anchor="middle"`);
  txt((exL + exR) / 2, ey + H * sc + 13, `${dims.W} (base) · body ${dims.body.W}`, 3.2, 'text-anchor="middle"');
  txt(exL, ey - 3, 'Front view, scale 1:2  ·  منظر أمامي، مقياس ١:٢', 3.4, 'font-weight="bold"');
  // (2) section through the base at 1:1
  const sx0 = 106; const sy0 = 50; const bw = dims.plate; const cx = sx0 + bw / 2; const floor = sy0 + 70;
  txt(sx0, sy0 - 6, 'Section through the base, 1:1  ·  قطاع في القاعدة، مقياس ١:١', 3.4, 'font-weight="bold"');
  const zY = (z) => floor - z;
  const B = model.base; const sk = dims.skirt;
  const box = (x0, z0, w, hh, fill, stroke = '#5a3418') => o.push(`<rect x="${fx(x0)}" y="${fx(zY(z0 + hh))}" width="${fx(w)}" height="${fx(hh)}" fill="${fill}" stroke="${stroke}" stroke-width="0.25"/>`);
  box(cx - sk / 2, 0, t, B.skirtH, '#c9925a'); box(cx + sk / 2 - t, 0, t, B.skirtH, '#c9925a');
  if (L.acrylic) { box(cx - sk / 2 - L.acrylicT, 0, L.acrylicT, B.skirtH + t, '#dcb54e', '#8a6a14'); box(cx + sk / 2, 0, L.acrylicT, B.skirtH + t, '#dcb54e', '#8a6a14'); }
  const plateZ = B.skirtH;
  const hole = led.hole;
  box(cx - bw / 2, plateZ, (bw - hole) / 2, t, '#d9a56b'); box(cx + hole / 2, plateZ, (bw - hole) / 2, t, '#d9a56b');
  B.steps.forEach((st, si) => { const s = model.W + 2 * st.ov; box(cx - s / 2, plateZ + t * (si + 1), (s - hole) / 2, t, '#d9a56b'); box(cx + hole / 2, plateZ + t * (si + 1), (s - hole) / 2, t, '#d9a56b'); });
  for (let k = 0; k < B.pocketRings; k++) { const od = hole + 12; box(cx - od / 2, Z.zBaseTop + k * t, 6, t, '#e7bd85'); box(cx + hole / 2, Z.zBaseTop + k * t, 6, t, '#e7bd85'); }
  // walls (stubs)
  box(cx - model.W / 2, Z.zBaseTop, t, 34, '#b5793f'); box(cx + model.W / 2 - t, Z.zBaseTop, t, 34, '#b5793f');
  o.push(`<path d="M${fx(cx - model.W / 2)} ${fx(zY(Z.zBaseTop + 36))}h${t}M${fx(cx + model.W / 2 - t)} ${fx(zY(Z.zBaseTop + 36))}h${t}" stroke="#5a3418" stroke-width="0.25" stroke-dasharray="1 1"/>`);
  // bayonet layers under the plate
  const sq = bay.sq;
  box(cx - sq / 2, plateZ - t, (sq - 2 * (bay.rl + 0.5)) / 2, t, '#e0b27a'); box(cx + bay.rl + 0.5, plateZ - t, (sq - 2 * (bay.rl + 0.5)) / 2, t, '#e0b27a');
  box(cx - sq / 2, plateZ - 2 * t, (sq - bay.d0) / 2, t, '#e8c18c'); box(cx + bay.d0 / 2, plateZ - 2 * t, (sq - bay.d0) / 2, t, '#e8c18c');
  // hatch
  box(cx - bay.rl + 0.3, plateZ - t, 2 * bay.rl - 0.6, t, '#9fd0a0', '#2f6b31');
  box(cx - bay.d0 / 2 + 0.2, plateZ - 2 * t, bay.d0 - 0.4, t, '#9fd0a0', '#2f6b31');
  box(cx - bay.d0 / 2 - 8, plateZ - 3 * t, bay.d0 + 16, t, '#9fd0a0', '#2f6b31');
  // LED
  const ledZ = plateZ; // sits on the lug disc
  o.push(`<rect x="${fx(cx - p.ledDia / 2)}" y="${fx(zY(ledZ + p.ledHeight))}" width="${fx(p.ledDia)}" height="${fx(p.ledHeight)}" rx="2" fill="#fff3c4" stroke="#b08a00" stroke-width="0.35"/>`);
  o.push(`<path d="M${fx(cx)} ${fx(zY(ledZ + p.ledHeight + 9))}q3 4 0 8q-3 -4 0 -8z" fill="#ffb000"/>`);
  txt(cx, zY(ledZ + p.ledHeight / 2) + 1, `LED ${p.ledDia} × ${p.ledHeight}`, 3, 'text-anchor="middle"');
  // labels
  const lab = (x, y, xx, yy, s, sAr) => { o.push(`<path d="M${fx(x)} ${fx(y)}L${fx(xx)} ${fx(yy)}" stroke="#333" stroke-width="0.2"/>`); txt(xx + 1, yy + 1, s, 2.8); if (sAr) ar(xx + 62, yy + 5, sAr, 3); };
  const rx = cx + bw / 2 + 4;
  lab(cx + hole / 2 + 3, zY(Z.zBaseTop - 1), rx, zY(Z.zBaseTop + 8), `pocket Ø${hole} × ${fx(Z.zBaseTop - plateZ + B.pocketRings * t)} deep`, 'جيب الشمعة');
  lab(cx + bay.rl + 3, zY(plateZ - t / 2), rx, zY(plateZ - 2), 'lug-space layer (lugs turn here)', 'طبقة دوران السنون');
  lab(cx + bay.d0 / 2 + 6, zY(plateZ - 1.5 * t), rx, zY(plateZ - 11), 'lock layer (3 notches)', 'طبقة القفل (٣ فتحات)');
  lab(cx + bay.d0 / 2 + 4, zY(plateZ - 2.5 * t), rx, zY(plateZ - 20), 'hatch: lug disc + core + grip (green)', 'الغطا: ٣ طبقات (أخضر)');
  if (L.acrylic) lab(cx - sk / 2 - 1, zY(B.skirtH / 2), cx - sk / 2 + 8, zY(-7), 'plain skirt box + gold acrylic strip (yellow)', null);
  else lab(cx - sk / 2 + 1.5, zY(B.footH + 3), cx - sk / 2 + 8, zY(-7), 'skirt; its ends are the feet', null);
  // (3) bottom view of the bayonet, 1:1
  const bx = 368; const by = 96; const r0 = bay.d0 / 2;
  txt(bx - 40, 52, 'Seen from below, 1:1  ·  الغطا من تحت', 3.4, 'font-weight="bold"');
  o.push(`<rect x="${fx(bx - bay.sq / 2)}" y="${fx(by - bay.sq / 2)}" width="${fx(bay.sq)}" height="${fx(bay.sq)}" fill="#e8c18c" stroke="#5a3418" stroke-width="0.25"/>`);
  const lockPath = L.parts.find((q) => q.id.endsWith('bay-lock')); const lugPath = L.parts.find((q) => q.id.endsWith('hatch-lugs'));
  const centreOf = (pt) => { const b = bboxOf([pt.outline]); return [b.x0 + b.w / 2, b.y0 + b.h / 2]; };
  const [lcx, lcy] = centreOf(lockPath); const [hcx, hcy] = centreOf(lugPath);
  const below = (poly, cx0, cy0) => poly.map(([x, y]) => [bx - (x - cx0), by + (y - cy0)]); // seen from below = mirrored
  o.push(`<path d="${dPoly(below(lockPath.holes[0], lcx, lcy))}" fill="#fff" stroke="#5a3418" stroke-width="0.25"/>`);
  o.push(`<path d="${dPoly(below(rot(lugPath.outline, -bay.turn, hcx, hcy), hcx, hcy))}" fill="#9fd0a0" stroke="#2f6b31" stroke-width="0.3" stroke-dasharray="1 0.6"/>`);
  o.push(`<circle cx="${bx}" cy="${by}" r="${fx(r0 - 0.2)}" fill="#bfe3bf" stroke="#2f6b31" stroke-width="0.3"/>`);
  o.push(`<path d="${dPoly(arc(bx, by, r0 * 0.62, -150 * D2R, -40 * D2R), false)}" fill="none" stroke="#1d4f20" stroke-width="1.2"/><path d="M${fx(bx + r0 * 0.62 * Math.cos(-40 * D2R) + 3)} ${fx(by + r0 * 0.62 * Math.sin(-40 * D2R) - 1)}l-4 -2.5l0.5 5z" fill="#1d4f20"/>`);
  txt(bx, by + 4, 'LOCK: turn clockwise 60°', 2.8, 'text-anchor="middle" fill="#1d4f20"');
  ar(bx + 20, by + 9, 'للقفل: لف مع عقارب الساعة ٦٠°', 3, 'fill="#1d4f20"');
  txt(bx - bay.sq / 2 - 2, by + bay.sq / 2 + 6, 'white: notches in the lock layer', 2.6); txt(bx - bay.sq / 2 - 2, by + bay.sq / 2 + 10, 'dashed green: lugs, locked position', 2.6);
  // (4) steps
  const stepsEn = [
    'LED / battery: hold the lantern upside down or lift it; turn the hatch under the base ANTICLOCKWISE (against the arrow) until it stops, about 60°.',
    'Pull the hatch down: the tea light comes out with it. Switch it on, or open it and change its coin battery (CR2032 in most tea lights).',
    'Put the tea light back on the hatch, line the 3 lugs up with the 3 notches, push in and turn CLOCKWISE (with the arrow) until it stops. Now it can hang.',
  ];
  const stepsAr = [
    'الشمعة / البطارية: اقلب الفانوس أو ارفعه، ولف الغطا اللي تحت القاعدة عكس عقارب الساعة (عكس السهم) لحد ما يقف، حوالي ٦٠°.',
    'اسحب الغطا لتحت، الشمعة هتنزل معاه. شغّلها، أو افتحها وغيّر البطارية (CR2032 في أغلب الشموع).',
    'رجّع الشمعة على الغطا، وطابق السنون الـ٣ على الفتحات الـ٣، ودخّله ولفه مع عقارب الساعة (مع السهم) لحد ما يقف. كده الفانوس ينفع يتعلق.',
  ];
  // (A lantern with no hanging ring stands on its base: its sheet does not say it can hang.)
  if (model.style === 'mashrabiya') {
    stepsEn[2] = stepsEn[2].replace(' Now it can hang.', '');
    stepsAr[2] = stepsAr[2].replace(' كده الفانوس ينفع يتعلق.', '');
  }
  const asmEn = L.asm ? L.asm.en : [
    'Workshop assembly: 1) cut the slot-fit strip first and set --slot; 2) glue the 4 walls at the finger joints (front/back have the full corner fingers);',
    '3) glue the plaque/arch on the front wall inside the blue score line; 4) glue the walls into the base plate (or base step 1) and the skirt under it;',
    '5) glue the lug-space and lock layers centred under the base plate (notches as drawn); glue the 3 hatch discs (lugs on top, grip at the bottom);',
    '6) half-lap spine A and B, tab them into the cap, glue the roof facets tier by tier onto the spines (hips meet inside), then the collar; 7) glue the cap onto the walls.',
  ];
  if (L.acrylic) o.push(mashDomeSheet(L, 70, 337, txt, ar));
  let yy = L.asmY || 214;
  txt(12, yy, 'LED and battery access – 3 steps', 4.2, 'font-weight="bold"'); ar(SW - 12, yy, 'تغيير الشمعة والبطارية – ٣ خطوات', 4.4, 'font-weight="bold"'); yy += 7;
  stepsEn.forEach((s, i) => { txt(12, yy, `${i + 1}. ${s}`, 3.2); yy += 5; ar(SW - 12, yy, `${'١٢٣'[i]}. ${stepsAr[i]}`, 3.5); yy += 7; });
  yy += 3;
  txt(12, yy, 'Assembly order (workshop)', 4, 'font-weight="bold"'); ar(SW - 12, yy, 'ترتيب التجميع (للورشة)', 4.2, 'font-weight="bold"'); yy += 6;
  for (const s of asmEn) { txt(12, yy, s, 3); yy += 4.6; }
  ar(SW - 12, yy + 1, L.asm ? L.asm.ar : 'الحيطان الأربعة بتتلزق في بعض بالأسنان، والقاعدة والسقف بالألسنة في الشقوق. الغطا اللي تحت بيتقفل بلفة، فالفانوس يتعلق بأمان.', 3.4); yy += 8;
  txt(12, yy, L.insideNote || `Inside height from the pocket floor to the cap: ${fx(Z.zBodyTop - Z.zPlateBottom)} mm (LED + flame need ~${p.ledHeight + 15} mm). Hatch, notches and pocket follow --led-dia; the lantern stands on the skirt ends (feet), the grip is ${fx(B.skirtH - 3 * t)} mm above the table.`, 2.9);
  const h2 = Math.max(250, yy + 10); void SH;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${SW}mm" height="${fx(h2)}mm" viewBox="0 0 ${SW} ${fx(h2)}">
<title>${esc(model.title)} – assembly and LED access (PROTOTYPE)</title>
<rect width="${SW}" height="${fx(h2)}" fill="#ffffff"/>
<g font-family="Arial, 'Noto Sans Arabic', sans-serif" fill="#222">
${o.join('\n')}
</g>
</svg>
`;
}

// ---------------------------------------------------------------------------------------------- slot fit test
function slotTest(p) {
  const t = p.thickness; const widths = []; for (let s = 2.8; s <= 3.4001; s += 0.1) widths.push(Math.round(s * 10) / 10);
  const pitch = 14; const sw = 10 + 0.5; const W = widths.length * pitch + 12; const H = 30;
  const strip = part('slot-strip', `Slot strip: slot widths ${widths[0]} … ${widths[widths.length - 1]} mm (length ${sw})`, roundRect(0, 0, W, H, 2));
  widths.forEach((s, i) => {
    const cx = 6 + pitch / 2 + i * pitch;
    strip.slots.push(rect(cx - s / 2, 6, s, sw));
    strip.score.push(...strokeText(s.toFixed(1), cx - 4.2, 20, 5).map((pts) => ({ pts, closed: false })));
  });
  const tab = part('slot-tab', 'Matching tab (10 mm): try it in each slot', [[0, 0], [30, 0], [30, 14], [20, 14], [20, 22], [10, 22], [10, 14], [0, 14]]);
  tab.holes.push(circle(15, 6, 2.5));
  // finger-joint pair, with this --kerf
  const fa = part('finger-a', 'Finger pair A (kerf-compensated)', wallOutline({ w: 40, h: 30, t, kerf: p.kerf, n: 3, startFull: true, tabXs: [], tabW: 0, topTabs: false, bottomTabs: false }));
  const fb = part('finger-b', 'Finger pair B', wallOutline({ w: 40, h: 30, t, kerf: p.kerf, n: 3, startFull: false, tabXs: [], tabW: 0, topTabs: false, bottomTabs: false }));
  return [strip, tab, fa, fb];
}

// ---------------------------------------------------------------------------------------------- main
function generate(opts = {}) {
  const p = { ...DEFAULTS, ...opts }; checkParams(p);
  fs.mkdirSync(p.out, { recursive: true });
  const summary = { generator: 'scripts/lantern-drawings.js', prototype: true, warning: { en: WARN_EN, ar: WARN_AR }, params: { thicknessMm: p.thickness, slotMm: p.slot, kerfMm: p.kerf, minWebMm: p.web, ledDiaMm: p.ledDia, ledHeightMm: p.ledHeight, ledPocketMm: p.ledDia + p.ledClear }, models: {}, files: [] };
  const written = [];
  const write = (name, data) => { fs.writeFileSync(path.join(p.out, name), data); written.push(name); };
  for (const key of Object.keys(MODELS)) {
    const model = JSON.parse(JSON.stringify(MODELS[key]));
    const mash = model.style === 'mashrabiya'; const mih = model.style === 'mihrab';
    const L = mash ? buildMashrabiya(model, p) : mih ? buildMihrab(model, p) : build(model, p);
    const na = L.plaque.nameArea;
    const extra = mash || mih ? L.titleExtra : [
      `Overall ${L.dims.W} × ${L.dims.D} × ${model.H} mm (W × D × H, feet to top of ring) · body ${model.W} × ${model.W} × ${model.bodyH} · base ${fx(L.Z.zBaseTop)} · cap ${fx(L.dims.capT)} · dome ${L.dims.roofH} · ring Ø${model.ring.od}`,
      `${model.plaque.kind === 'scallop' ? 'Plaque' : 'Nameplate'} ${model.plaque.w} × ${model.plaque.h} mm · blank NAME AREA ${na.w} × ${na.h} mm (dashed, NOTES) · ${L.parts.length} parts · 3 mm plywood (MDF also works)`,
    ];
    let lines = titleLines(`${model.title} – body, all parts (${model.titleAr})`, p, extra);
    if (L.paramLine) lines = lines.map((l) => (/^Parameters:/.test(l.t) ? { ...l, t: L.paramLine } : l)); // no tea light on this one
    const top = titleHeight(lines);
    const wood = L.parts.filter((q) => q.material !== 'acrylic'); // gold acrylic parts go to their own file
    const lay = layout(wood, p.sheetWidth, 7, 6, top);
    const bad = overlaps(wood); if (bad.length) throw new Error(`overlapping parts: ${JSON.stringify(bad.slice(0, 3))}`);
    write(`${key}-body.svg`, svgDoc({ w: lay.w, h: lay.h, lines, parts: wood }));
    const dxf = dxfDoc({ w: lay.w, h: lay.h, parts: wood, lines });
    validateDxf(dxf);
    write(`${key}-body.dxf`, dxf);
    let acrLay = null; const acrParts = L.parts.filter((q) => q.material === 'acrylic');
    if (acrParts.length) {
      let aLines = titleLines(L.acrylicInfo ? L.acrylicInfo.title : `${model.title} – GOLD MIRROR ACRYLIC ${model.acrylicT} mm – cut separately (${model.titleAr})`, p, L.acrylicInfo ? L.acrylicInfo.extra : [
        `Gold mirror acrylic ${model.acrylicT} mm: ${acrParts.length} parts (base strips, plaque backing, 3 crescent layers). The wood parts are in ${key}-body.svg / .dxf (different material, other laser settings).`,
        'Check the real sheet thickness, cut a test piece for the laser settings (protective film on), and keep the mirror side up/down as the workshop prefers. Slot fit is not tested here: the acrylic parts are glued flat.',
        `Glue the 3 crescent layers together; the pin (${L.pinNote}) goes in the foot slot. Base strips: front/back wrap the corners, left/right fit between them.`,
      ]);
      if (L.paramLine) aLines = aLines.map((l) => (/^Parameters:/.test(l.t) ? { ...l, t: L.paramLine } : l));
      acrLay = layout(acrParts, 420, 7, 6, titleHeight(aLines));
      const badA = overlaps(acrParts); if (badA.length) throw new Error(`overlapping acrylic parts: ${JSON.stringify(badA.slice(0, 3))}`);
      write(`${key}-acrylic.svg`, svgDoc({ w: acrLay.w, h: acrLay.h, lines: aLines, parts: acrParts }));
      const dxfA = dxfDoc({ w: acrLay.w, h: acrLay.h, parts: acrParts, lines: aLines }); validateDxf(dxfA); write(`${key}-acrylic.dxf`, dxfA);
    }
    if (mih) write(`${key}-ball.svg`, mihrabBallSvg(L)); // the wooden ball is not a laser part: dimension drawing only
    write(`${key}-assembly.svg`, mih ? mihrabAssemblySvg(L) : assemblySvg(L));
    summary.models[key] = mash ? mashSummary(L, model, p, lay, acrLay, wood, acrParts) : mih ? mihrabSummary(L, model, p, lay, acrLay, wood, acrParts) : {
      title: model.title,
      overallMm: { W: L.dims.W, D: L.dims.D, H: model.H },
      bodyMm: { W: model.W, D: model.W, H: model.bodyH },
      stackMm: { base: Math.round(L.Z.zBaseTop * 100) / 100, body: model.bodyH, cap: L.dims.capT, dome: L.dims.roofH, collar: p.thickness, ringStem: L.dims.stem, ringOD: model.ring.od },
      heightCheckMm: Math.round((L.Z.zRoofTop + p.thickness + L.Z.stem + model.ring.od) * 1000) / 1000,
      plaqueMm: { w: model.plaque.w, h: model.plaque.h, kind: model.plaque.kind },
      nameAreaMm: { w: na.w, h: na.h, fromPlaqueTopMm: na.y },
      led: { pocketDiaMm: L.led.hole, access: 'bayonet hatch under the base (turn 60°)', bayonetDiaMm: L.bay.d0 },
      sheetMm: { w: Math.round(lay.w), h: Math.round(lay.h) },
      parts: L.parts.length,
      roofTiers: L.facets.length,
    };
    generate.last = generate.last || {}; generate.last[key] = L;
  }
  // slot fit test
  {
    const parts = slotTest(p);
    const lines = titleLines('Slot-fit test (cut this first)', p, [
      'Cut in the sheet you will use. Push the tab into each slot: pick the narrowest slot the tab enters by hand with light friction, and use that number as --slot.',
      'The finger pair checks the kerf: the fingers should press together by hand. Too loose → raise --kerf by 0.05; too tight → lower it.',
    ]);
    const top = titleHeight(lines);
    const lay = layout(parts, 420, 7, 6, top);
    write('slot-fit-test.svg', svgDoc({ w: lay.w, h: lay.h, lines, parts }));
    const dxf = dxfDoc({ w: lay.w, h: lay.h, parts, lines }); validateDxf(dxf); write('slot-fit-test.dxf', dxf);
  }
  summary.files = [...written, 'lanterns.json', 'README.md'];
  write('lanterns.json', JSON.stringify(summary, null, 2) + '\n');
  write('README.md', readme(summary, p));
  return { summary, written, out: p.out };
}

function readme(s, p) {
  const m = s.models; const ff = m.familyfanous; const bl = m.arabesquelantern; const ma = m.mashrabiyalantern; const mi = m.mihrablantern;
  return `# Ramadan lanterns – laser-cut drawings (PROTOTYPE)

> **${WARN_EN}**
>
> **${WARN_AR}**

Generated by \`scripts/lantern-drawings.js\` (plain Node, no dependencies). Do not edit the files by hand: change
the parameters or the script and regenerate.

\`\`\`
node scripts/lantern-drawings.js --thickness 3 --slot 3.1 --kerf 0.15
\`\`\`

| Option | Default | What it changes |
|---|---|---|
| \`--thickness\` | 3 | sheet thickness: finger depth, tab length, the layer stack (the ring stem absorbs the difference, so the height stays 300) |
| \`--slot\` | 3.1 | drawn width of every slot (tab-and-slot joints, half-laps, slot lengths = tab + (slot − thickness)) |
| \`--kerf\` | 0.15 | finger joints are drawn kerf-compensated; lattice webs are drawn web + kerf |
| \`--web\` | 3 | narrowest lattice web after cutting (never below 2.5) |
| \`--led-dia\` / \`--led-height\` | 40 / 20 | the LED tea light: pocket Ø = dia + 1, bayonet hatch Ø = dia + 10 (not used by the Mihrab Lantern: its candle is Ø50 × 75, set in the script) |
| \`--out\` | docs/lanterns | where the files go |

Material: 3 mm plywood (birch/poplar) preferred, 3 mm MDF also works. The arch overlay and the plaques read best in a
lighter ply than the walls. The Mashrabiya Lantern also uses gold mirror acrylic 2 mm (base strips, plaque
backing, crescent layers): its wood parts are painted sage green after cutting and before gluing. The Mihrab Lantern uses silver mirror
acrylic 2 mm (the two crescent layers) and a wooden ball that is not laser-cut; its wood is painted warm white after
cutting and before gluing.

## Files

| File | What it is |
|---|---|
| \`familyfanous-body.svg\` / \`.dxf\` | every part of one Family Fanous, 1:1 mm, laid out flat (sheet ${ff.sheetMm.w} × ${ff.sheetMm.h} mm) |
| \`arabesquelantern-body.svg\` / \`.dxf\` | every part of one Arabesque Arch Lantern (sheet ${bl.sheetMm.w} × ${bl.sheetMm.h} mm) |
| \`familyfanous-assembly.svg\`, \`arabesquelantern-assembly.svg\` | front view with the overall size, section of the base with the LED, the bayonet hatch from below, LED/battery steps and assembly order (EN + AR) |
| \`mashrabiyalantern-body.svg\` / \`.dxf\` | every wood part of one Mashrabiya Lantern (sheet ${ma.sheetMm.w} × ${ma.sheetMm.h} mm), the drum strip with its "TEST FIRST: bend" mark and the alternative stacked-ring drum |
| \`mashrabiyalantern-acrylic.svg\` / \`.dxf\` | the ${ma.acrylicParts} gold mirror acrylic 2 mm parts (4 base strips, plaque backing, 3 crescent layers), cut separately (sheet ${ma.acrylicSheetMm.w} × ${ma.acrylicSheetMm.h} mm) |
| \`mashrabiyalantern-assembly.svg\` | front view with the overall size, base section with the LED, the bayonet hatch from below, the dome stacking order, LED steps and assembly order (EN + AR) |
| \`mihrablantern-body.svg\` / \`.dxf\` | every wood part of one Mihrab Lantern (${mi.parts} parts, sheet ${mi.sheetMm.w} × ${mi.sheetMm.h} mm): 4 walls with an arch each, plaque, roof, base plate, skirts, rings, 2 mosque shapes and their braces |
| \`mihrablantern-acrylic.svg\` / \`.dxf\` | the ${mi.acrylicParts} silver mirror acrylic 2 mm parts (two crescent layers with the star), cut separately (sheet ${mi.acrylicSheetMm.w} × ${mi.acrylicSheetMm.h} mm) |
| \`mihrablantern-ball.svg\` | NOT A LASER PART: dimension drawing of the Ø${mi.ball.diameterMm} wooden ball (band, Ø${mi.ball.holeMm} hole, Ø${mi.ball.flatMm} flat, table of the carved stars and crescents), NOTES and SCORE only |
| \`mihrablantern-assembly.svg\` | front view with the overall size, the candle in the arch, the roof from above, the stack order, how the candle is switched on and assembly order (EN + AR); no hatch, no hanging |
| \`slot-fit-test.svg\` / \`.dxf\` | cut this first: a strip with slots 2.8 … 3.4 mm (labels scored), a matching 10 mm tab and a finger-joint pair |
| \`lanterns.json\` | the numbers below, for the shop's product data |

Layers: **CUT** red #ff0000 0.1 mm, no fill (outlines, holes, slots) · **ENGRAVE** black fill (crescent and star,
florets, the hatch arrow and padlock; in the DXF closed outlines to fill) · **SCORE** blue (where the plaque/arch
are glued, slot-test numbers) · **NOTES** grey (title block, part labels, name area: do not output). The DXF is
R12 ASCII (AC1009), mm (\`$INSUNITS\` 4), closed POLYLINEs. Each body is laid out on one sheet 600 mm wide
(taller than most beds): split it into beds in the laser software; parts never overlap and keep 7 mm apart.

## Sizes

| | Family Fanous | Arabesque Arch | Mashrabiya | Mihrab |
|---|---|---|---|---|
| Overall W × D × H (feet to top of ring) | **${ff.overallMm.W} × ${ff.overallMm.D} × ${ff.overallMm.H} mm** | **${bl.overallMm.W} × ${bl.overallMm.D} × ${bl.overallMm.H} mm** | **${ma.overallMm.W} × ${ma.overallMm.D} × ${ma.overallMm.H} mm** (gold base to crescent tip) | **${mi.overallMm.W} × ${mi.overallMm.D} × ${mi.overallMm.H} mm** (roof is the widest; feet to crescent tip) |
| Body (walls) | ${ff.bodyMm.W} × ${ff.bodyMm.D} × ${ff.bodyMm.H} | ${bl.bodyMm.W} × ${bl.bodyMm.D} × ${bl.bodyMm.H} | ${ma.bodyMm.W} × ${ma.bodyMm.D} × ${ma.bodyMm.H} | ${mi.bodyMm.W} × ${mi.bodyMm.D} × ${mi.bodyMm.H} |
| Base / cap / dome / collar / ring | ${ff.stackMm.base} / ${ff.stackMm.cap} / ${ff.stackMm.dome} / ${ff.stackMm.collar} / Ø${ff.stackMm.ringOD} | ${bl.stackMm.base} / ${bl.stackMm.cap} / ${bl.stackMm.dome} / ${bl.stackMm.collar} / Ø${bl.stackMm.ringOD} | base ${ma.stackMm.base} / lid ${ma.stackMm.lid} / plain rings ${ma.stackMm.plainRings} / drum ${ma.stackMm.drum} / onion ${ma.stackMm.onion} (${ma.onion.rings} rings) / pin ${ma.stackMm.pinStem} / crescent ${ma.stackMm.crescent} | base ${mi.stackMm.base} / roof ${mi.stackMm.roof} / ball ring ${mi.stackMm.locatingRing} / ball ${mi.stackMm.ball} (not laser) / rod ${mi.stackMm.rodStem} / crescent ${mi.stackMm.crescent} |
| Plaque | scalloped, ${ff.plaqueMm.w} × ${ff.plaqueMm.h}, crescent and star engraved | cusped, ${bl.plaqueMm.w} × ${bl.plaqueMm.h}, two florets engraved | eight-lobed, Ø${ma.plaqueMm.w} wood on a Ø${ma.plaqueMm.backingMm} gold acrylic backing | bracket ends, ${mi.plaqueMm.w} × ${mi.plaqueMm.h}, scored border ${mi.plaqueMm.scoreBorderMm} mm inside |
| **Blank name area** | **${ff.nameAreaMm.w} × ${ff.nameAreaMm.h} mm** (under the crescent, ${ff.nameAreaMm.fromPlaqueTopMm} mm from the plaque top; 1–2 lines) | **${bl.nameAreaMm.w} × ${bl.nameAreaMm.h} mm** (between the florets, ${bl.nameAreaMm.fromPlaqueTopMm} mm from the plate top; 1 line) | **${ma.nameAreaMm.w} × ${ma.nameAreaMm.h} mm** (centred on the plaque; 1–2 lines) | **${mi.nameAreaMm.w} × ${mi.nameAreaMm.h} mm** (centred on the plaque; 1 line) |
| Parts | ${ff.parts} | ${bl.parts} | ${ma.parts} wood (incl. 4 alternative drum parts) + ${ma.acrylicParts} gold acrylic | ${mi.parts} wood (the 2 braces and the 2 mosque shapes included) + ${mi.acrylicParts} silver acrylic + 1 bought ball |

Proportions are measured on the approved mockups (front face, perspective allowed for) and scaled to 300 mm.

## How it goes together

- **Walls**: four lattice walls, finger joints on the corners (front/back carry the corner fingers), two tabs on the
  top and two on the bottom of each wall.
- **Base**: walls glue into the base top plate (Arabesque: into base step 1, with step 2 under it); a low skirt box
  under the plate, its ends cut away so the corners are the feet.
- **Roof**: cap plate on the walls; two crossed spines (half-lap) tab into the cap, spine A carries the hanging ring
  through the collar. The dome is faceted, four faces per tier (Family Fanous ${ff.roofTiers} tiers, ${ff.stackMm.dome} mm;
  Arabesque ${bl.roofTiers} tiers, ${bl.stackMm.dome} mm), glued to the spines and to each other; faces are cut to meet
  on the inside, leaving a small V at the hips like the ribs in the mockup. Flat facets stand in for the mockups'
  curved dome (3 mm ply does not bend that tightly).
- **LED**: the tea light sits in a pocket in the base (Ø${ff.led.pocketDiaMm}). Under the base plate there is a
  twist-lock (bayonet) hatch: a lug-space layer and a lock layer with three notches are glued under the plate; the
  hatch is three discs (lugs, core, grip with an engraved arrow and padlock). Turn the hatch 60° anticlockwise and
  pull: the tea light comes out with it (switch / CR2032 battery). Put it back, push and turn clockwise until it
  stops. Locked, the lantern can hang by its ring.
- **Mashrabiya Lantern** (slim, ${ma.bodyMm.W} × ${ma.bodyMm.D} mm body): four lattice walls (a 45° grid of bars with a small diamond at every
  second crossing, cells about 13 mm, frame 8 mm) finger-jointed at the corners, tabs into the base plate and the lid. The base is a
  plain skirt box (3 mm wider than the body all round) under the plate, wrapped in four gold mirror acrylic strips; the LED pocket
  and the twist-lock hatch are the same as the other two. The name plaque (eight-lobed wood, Ø${ma.plaqueMm.w}, blank area
  ${ma.nameAreaMm.w} × ${ma.nameAreaMm.h} mm) is glued on a gold acrylic backing (Ø${ma.plaqueMm.backingMm}) over a solid pad in the front wall's lattice (blue
  score line). The lid has a Ø50 light hole and a small cord hole near the front right corner for the tassel. On the lid: two plain rings
  (Ø72), a lattice drum (one ${ma.drum.heightMm} mm strip, ${ma.drum.stripLengthMm} mm long, bent round to Ø${ma.drum.outerDiaMm}, ends meeting in one seam, held round by two locating rings
  whose tabs go into notches in the strip), an onion of ${ma.onion.rings} stacked rings (numbered 1 = bottom in the drawing) with a Ø3.2 centre hole, and a
  Ø3 pin (brass rod or wooden dowel, ${ma.boughtParts[0].replace('Ø3 mm brass rod or wooden dowel, ', '')}) that carries the crescent (3 glued layers of gold acrylic, ${ma.crescent.heightMm} mm, foot slot on the pin). If the
  strip does not bend, the alternative drum (3 plain rings + ${ma.woodParts.find((q) => /alt-segment/.test(q.id)).qty} loose segments) takes its place. Bought: pin, tassel with
  cord, 2 wooden beads. Paint the wood sage green after cutting and before gluing.
- **Mihrab Lantern** (wide and low, ${mi.bodyMm.W} × ${mi.bodyMm.D} × ${mi.bodyMm.H} mm body, ${mi.overallMm.W} mm roof): four walls finger-jointed at the corners, tabs into the base plate and the roof. Each wall has
  a pointed arch ${mi.arch.openingWidthMm} mm wide (${mi.arch.openingHeightSidesMm} mm tall; the front one ${mi.arch.openingHeightFrontMm} mm, its point lowered ${mi.arch.frontPointLoweredMm} mm to make room for the
  plaque), a bottom rail of ${mi.arch.railMm} mm, a solid band of ${mi.arch.bandMm} mm round the arch and a ${mi.arch.frameMm} mm frame; the rest is a star lattice (eight-point stars and crosses, 16 mm cells, webs ${p.web} mm).
  The base plate is 4 mm wider than the body all round on a plain skirt box with the feet at the corners (no tabs, glued under the plate); a thin ring (Ø${mi.led.locatingRingInnerDiaMm} inside) keeps
  the candle centred. The light is a bought battery LED pillar candle (about Ø${mi.led.candleDiaMm} × ${mi.led.candleHeightMm}): it goes in and out through any arch, over the rail. There is no hatch and no hanging ring. The name plaque
  (${mi.plaqueMm.w} × ${mi.plaqueMm.h}, bracket ends, blank area ${mi.nameAreaMm.w} × ${mi.nameAreaMm.h} mm) is glued on a solid pad above the front arch (blue score outline). The roof (5 mm overhang) has slots for the two mosque shapes
  (${mi.mosque.widthMm} mm wide, onion dome with a lattice, a row of small arched windows; the left one front left, the right one back right, the right one carries a slim crescent on its tip), each held at 90° by its own triangle brace
  (a tab into the roof and a tab through the plinth), a Ø${mi.ball.locatingRingMm.outer} / Ø${mi.ball.locatingRingMm.inner} ring at the centre for the ball, a Ø4 rod hole and a Ø3.5 cord hole at the front right for the tassel. The ball (Ø${mi.ball.diameterMm}, Ø${mi.ball.holeMm} hole, Ø${mi.ball.flatMm} flat)
  is not laser-cut: see \`mihrablantern-ball.svg\`. A Ø4 rod goes through the roof and the ball and carries the crescent (2 glued layers of silver mirror acrylic, ${mi.crescent.heightMm} mm, with a small star in the horns, foot slot on the rod).
  Bought: candle, rod (${mi.boughtParts[1].replace(/^.*dowel, /, '')}), ball, tassel with cord. Paint the wood warm white after cutting and before gluing.

## To confirm in the workshop before production

1. **Sheet thickness**: measure the real sheet (3 mm ply is often 2.7–3.2). Regenerate with \`--thickness\`.
2. **Joint fit**: cut \`slot-fit-test\`; choose \`--slot\` (snug by hand) and check \`--kerf\` with the finger pair.
3. **LED**: measure the tea light you will buy (diameter, height, where its switch is) and set \`--led-dia\` /
   \`--led-height\`; check that the bayonet turns smoothly and holds when the lantern hangs (it carries only the LED).
4. **Roof**: the faceted dome is glued; check the facet angles and the hip gaps on the first piece.
5. **Lattice**: webs are ${p.web} mm after the kerf (never below 2.5); check that nothing burns through and the plaque glue area is enough.
   The hatch's lug disc turns in a layer of the same thickness: if it binds, sand it lightly; if it rattles, add a paper shim.
6. **Hanging**: the ring is part of spine A (3 mm ply, Ø${ff.stackMm.ringOD}); test it with the finished lantern before
   selling it as hangable.
7. **Mashrabiya drum strip**: does ${p.thickness} mm sheet bend to Ø${ma.drum.outerDiaMm} (radius about ${ma.drum.meanDiaMm / 2} mm) without cracking? Try a test strip first (wet or steamed ply
   may help). If not, build the drum from the alternative stacked rings.
8. **Gold acrylic thickness**: measure the real 2 mm mirror acrylic (the strips cover skirt + plate edge, 17 mm) and cut a test piece for the laser settings.
9. **Onion rings**: sand the glued stack smooth (it is stepped by one sheet thickness per ring) before painting.
10. **Mihrab candle**: buy the battery LED pillar candle first and measure it (diameter, height, where the switch is). The arches are ${mi.arch.openingWidthMm} mm wide (candle + 10 mm = ${mi.led.candleDiaMm + 10}) and ${mi.arch.openingHeightFrontMm}–${mi.arch.openingHeightSidesMm} mm tall; it must lift over the ${mi.arch.railMm} mm rail and clear the arch. Set the ring (Ø${mi.led.locatingRingInnerDiaMm}) to the real diameter plus about 2 mm.
11. **Mihrab ball**: who makes it (CNC in two halves, or a bought wooden ball), its real diameter and hole (Ø${mi.ball.diameterMm} and Ø${mi.ball.holeMm} on the drawing), and that the Ø${mi.ball.flatMm} flat sits steady on the Ø${mi.ball.locatingRingMm.outer} / Ø${mi.ball.locatingRingMm.inner} ring. If a bought ball has no flat, grind one.
12. **Mihrab mosque shapes**: do they stand square on their two tabs and brace (check with a square)? The 4 mm neck under the right crescent must not snap.
13. **Silver acrylic**: measure the real 2 mm mirror acrylic, cut a test piece, and check the rod (Ø4) fits the ${mi.crescent.footSlotMm.w} mm foot slot of the two glued layers.

## Per-order engraving (unchanged workflow)

Each order keeps the customer's design with its words as editable text. The workshop downloads the name's LightBurn
SVG from the order (dashboard → the item → LightBurn file): real size in mm, the engraving as an image layer, no cut
lines (the plaque is cut from the body drawing above). No DXF per name is needed. Samples made with the shop's own
export, at 1:1:

- \`samples/familyfanous-sample-aela-hassan-laser.svg\`: «عائلة حسن», 65 × 45 mm, engraved in the plaque's name area
  (62 mm below the plaque's top, centred).
- \`samples/arabesquelantern-sample-lara-laser.svg\`: «لارا», 68 × 20 mm, between the two florets (25 mm below the
  nameplate's top, centred).

In LightBurn: import the name file, place it on the plaque's dashed name area (the blue score guide on the drawing),
engrave, then glue the plaque on the front wall.
`;
}

if (require.main === module) {
  try {
    const o = parseArgs(process.argv.slice(2));
    if (o.help) { console.log('node scripts/lantern-drawings.js [--thickness 3] [--slot 3.1] [--kerf 0.15] [--web 3] [--led-dia 40] [--led-height 20] [--out docs/lanterns]'); process.exit(0); }
    const t0 = Date.now();
    const { summary, written, out } = generate(o);
    for (const [k, m] of Object.entries(summary.models)) console.log(`${k}: overall ${m.overallMm.W} × ${m.overallMm.D} × ${m.overallMm.H} mm, name area ${m.nameAreaMm.w} × ${m.nameAreaMm.h} mm, ${m.parts} parts, sheet ${m.sheetMm.w} × ${m.sheetMm.h}`);
    console.log(`wrote ${written.length} files to ${path.relative(process.cwd(), out) || out} in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  } catch (e) { console.error(e.message); process.exit(1); }
}

module.exports = { generate, build, simplifyClosed, parseArgs, validateDxf, minGap, DEFAULTS, MODELS, elevationSvg, latticeHoles };
