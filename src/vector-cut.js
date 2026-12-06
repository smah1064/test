'use strict';
// Laser and CNC files rebuilt from exact vectors (issue #352).
// The customer may change words and move/resize parts in the editor; the workshop gets a file
// rebuilt from the vectors, with the words as outlined shapes (no fonts needed at the workshop).
//
// Model (from src/vector-read.js): { width, height (mm), items: [{ id, d, stroke, fill,
// strokeWidth, layer, closed, role? }], texts: [{ id, text, x, y, size, font, fill, stroke, anchor, rtl }] }
// d is a list of commands in mm, y down: ['M',x,y] ['L',x,y] ['C',x1,y1,x2,y2,x,y] ['Q',x1,y1,x,y] ['Z'].

const ROLE_ORDER = ['cut', 'engrave', 'score', 'unknown'];
const EXPORT_ROLES = ['cut', 'engrave', 'score'];
const FLAT_TOL = 0.05; // mm: how far a flattened curve may stray from the real one
const PT_PER_MM = 72 / 25.4;

// ---------- colours and roles ----------

const NAMED = { black: '#000000', white: '#ffffff', red: '#ff0000', blue: '#0000ff', green: '#008000', lime: '#00ff00' };

// '#F00', 'rgb(255,0,0)', 'red' → '#ff0000'; none/empty → null
function normColour(c) {
  if (!c || typeof c !== 'string') return null;
  c = c.trim().toLowerCase();
  if (!c || c === 'none' || c === 'transparent') return null;
  let m = /^#([0-9a-f]{3})$/.exec(c);
  if (m) return '#' + m[1].split('').map((h) => h + h).join('');
  if (/^#[0-9a-f]{6}$/.test(c)) return c;
  m = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/.exec(c);
  if (m) return '#' + [m[1], m[2], m[3]].map((v) => Math.min(255, +v).toString(16).padStart(2, '0')).join('');
  return NAMED[c] || c;
}

// '#rrggbb' → { h (0..360), s (0..1), v (0..1) }
function hsv(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), c = max - min;
  let h = 0;
  if (c) {
    if (max === r) h = ((g - b) / c) % 6;
    else if (max === g) h = (b - r) / c + 2;
    else h = (r - g) / c + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: max ? c / max : 0, v: max };
}

// Management's default: red stroke = cut, blue stroke = score, black or any fill = engrave.
function defaultRole(kind, colour) {
  if (!/^#[0-9a-f]{6}$/.test(colour || '')) return kind === 'fill' ? 'engrave' : 'unknown';
  if (kind === 'fill') return 'engrave';
  const { h, s, v } = hsv(colour);
  if (v <= 0.2) return 'engrave'; // black line = line engraving
  if ((h <= 15 || h >= 345) && s >= 0.6 && v >= 0.5) return 'cut';
  if (h >= 200 && h <= 250 && s >= 0.4 && v >= 0.3) return 'score';
  return 'unknown';
}

// The colour keys an item carries ('stroke:#ff0000', 'fill:#000000')
function itemKeys(item) {
  const keys = [];
  const s = normColour(item.stroke), f = normColour(item.fill);
  if (s) keys.push({ key: 'stroke:' + s, colour: s, kind: 'stroke' });
  if (f) keys.push({ key: 'fill:' + f, colour: f, kind: 'fill' });
  return keys;
}

// Every colour used in the design with its default role, cut first
function colourRoles(model) {
  const map = new Map();
  for (const item of (model && model.items) || []) {
    for (const k of itemKeys(item)) {
      const row = map.get(k.key) || { ...k, count: 0, role: defaultRole(k.kind, k.colour) };
      row.count++;
      map.set(k.key, row);
    }
  }
  return [...map.values()].sort((a, b) =>
    ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role) || b.count - a.count || a.key.localeCompare(b.key));
}

// An item with a red stroke and a black fill is cut (cut beats score beats engrave).
const ROLE_PRIORITY = ['cut', 'score', 'engrave', 'unknown', 'skip'];
function itemRole(item, roleMap) {
  const roles = itemKeys(item).map((k) => (roleMap && roleMap[k.key]) || defaultRole(k.kind, k.colour));
  if (!roles.length) return 'unknown';
  return roles.sort((a, b) => ROLE_PRIORITY.indexOf(a) - ROLE_PRIORITY.indexOf(b))[0];
}

// A copy of the model with each item tagged role, roleMap { key: role } over the defaults
function applyRoles(model, roleMap = {}) {
  return { ...model, items: (model.items || []).map((it) => ({ ...it, role: itemRole(it, roleMap) })) };
}

function roleOf(item) {
  return item.role || itemRole(item, null);
}

// ---------- size ----------

// Uniform scale into the product's area, centred
function fitToArea(model, area) {
  const w = model.width, h = model.height;
  const scale = Math.min(area.w / w, area.h / h);
  const to = { w: w * scale, h: h * scale };
  return {
    scale,
    dx: (area.w - to.w) / 2,
    dy: (area.h - to.h) / 2,
    from: { w, h },
    to,
    changed: Math.abs(scale - 1) > 0.005,
  };
}

function transformPath(d, f) {
  return (d || []).map((c) => {
    if (c[0] === 'Z') return ['Z'];
    const out = [c[0]];
    for (let i = 1; i < c.length; i += 2) out.push(...f(c[i], c[i + 1]));
    return out;
  });
}

// New model scaled by scale then moved by dx, dy (the page becomes the fitted area)
function transformModel(model, { scale = 1, dx = 0, dy = 0 }) {
  const f = (x, y) => [x * scale + dx, y * scale + dy];
  return {
    ...model,
    width: model.width * scale + 2 * dx,
    height: model.height * scale + 2 * dy,
    items: (model.items || []).map((it) => ({
      ...it,
      d: transformPath(it.d, f),
      strokeWidth: it.strokeWidth == null ? it.strokeWidth : it.strokeWidth * scale,
    })),
    texts: (model.texts || []).map((t) => ({ ...t, x: t.x * scale + dx, y: t.y * scale + dy, size: t.size * scale })),
  };
}

// ---------- paths ----------

function fmt(n, dp = 3) {
  const p = 10 ** dp;
  const v = Math.round(n * p) / p;
  return Object.is(v, -0) ? '0' : String(v);
}

// Commands → SVG path data, 3 decimals
function pathData(d) {
  return (d || []).map((c) => c[0] + (c.length > 1 ? ' ' + c.slice(1).map((n) => fmt(n)).join(' ') : '')).join(' ');
}

// Split commands into subpaths, each starting with M
function splitSubpaths(d) {
  const subs = [];
  let cur = null;
  for (const c of d || []) {
    if (c[0] === 'M' || !cur) { cur = []; subs.push(cur); }
    cur.push(c);
  }
  return subs;
}

function cubicSteps(p0, p1, p2, p3, tol) {
  const ax = p0[0] - 2 * p1[0] + p2[0], ay = p0[1] - 2 * p1[1] + p2[1];
  const bx = p1[0] - 2 * p2[0] + p3[0], by = p1[1] - 2 * p2[1] + p3[1];
  const L = Math.max(Math.hypot(ax, ay), Math.hypot(bx, by));
  return Math.min(256, Math.max(1, Math.ceil(Math.sqrt((0.75 * L) / tol))));
}

// One subpath → { pts: [[x,y]...], hasZ }
function flattenSub(sub, tol = FLAT_TOL) {
  const pts = [];
  let hasZ = false, cur = [0, 0], start = [0, 0];
  for (const c of sub) {
    const op = c[0];
    if (op === 'M') { cur = [c[1], c[2]]; start = cur; pts.push(cur); }
    else if (op === 'L') { cur = [c[1], c[2]]; pts.push(cur); }
    else if (op === 'C' || op === 'Q') {
      const p0 = cur;
      // a quadratic is turned into the same cubic
      const p1 = op === 'C' ? [c[1], c[2]] : [p0[0] + (2 / 3) * (c[1] - p0[0]), p0[1] + (2 / 3) * (c[2] - p0[1])];
      const p3 = op === 'C' ? [c[5], c[6]] : [c[3], c[4]];
      const p2 = op === 'C' ? [c[3], c[4]] : [p3[0] + (2 / 3) * (c[1] - p3[0]), p3[1] + (2 / 3) * (c[2] - p3[1])];
      const n = cubicSteps(p0, p1, p2, p3, tol);
      for (let i = 1; i <= n; i++) {
        const t = i / n, u = 1 - t;
        const a = u * u * u, b = 3 * u * u * t, cc = 3 * u * t * t, e = t * t * t;
        pts.push([a * p0[0] + b * p1[0] + cc * p2[0] + e * p3[0], a * p0[1] + b * p1[1] + cc * p2[1] + e * p3[1]]);
      }
      cur = p3;
    } else if (op === 'Z') { hasZ = true; cur = start; }
  }
  return { pts, hasZ };
}

// Whole path → polylines [{ pts, closed }] (closing point not repeated)
function flattenPath(d, tol = FLAT_TOL, itemClosed = false) {
  return splitSubpaths(d).map((sub) => {
    const { pts, hasZ } = flattenSub(sub, tol);
    const first = pts[0], last = pts[pts.length - 1];
    const meets = pts.length > 2 && Math.hypot(first[0] - last[0], first[1] - last[1]) < 0.01;
    const closed = hasZ || meets || !!itemClosed;
    if (closed && meets) pts.pop();
    return { pts, closed };
  }).filter((p) => p.pts.length > 1);
}

function polyToCommands(pts, closed) {
  const d = pts.map((p, i) => [i ? 'L' : 'M', p[0], p[1]]);
  if (closed) d.push(['Z']);
  return d;
}

// ---------- overlapping contours ----------
// Fonts (the Arabic Cairo cut among them) build letters from overlapping contours: fine on screen,
// but a laser would cut along every overlap line. removeOverlaps keeps only the outline of the
// filled area (nonzero rule). Contours that touch nothing keep their curves; merged ones become
// polylines (flattened at 0.05 mm).

const ptKey = (p) => p[0].toFixed(6) + ',' + p[1].toFixed(6);

function winding(pt, contours) {
  let w = 0;
  const [x, y] = pt;
  for (const c of contours) {
    const b = c.bbox;
    if (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1) continue;
    const P = c.pts;
    for (let i = 0; i < P.length; i++) {
      const a = P[i], q = P[(i + 1) % P.length];
      const side = (q[0] - a[0]) * (y - a[1]) - (x - a[0]) * (q[1] - a[1]);
      if (a[1] <= y) { if (q[1] > y && side > 0) w++; }
      else if (q[1] <= y && side < 0) w--;
    }
  }
  return w;
}

function removeOverlaps(d, tol = FLAT_TOL) {
  const contours = [], openSubs = [];
  for (const sub of splitSubpaths(d)) {
    const { pts: raw, hasZ } = flattenSub(sub, tol);
    const pts = raw.filter((p, i) => !i || p[0] !== raw[i - 1][0] || p[1] !== raw[i - 1][1]);
    const meets = pts.length > 2 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 1e-6;
    if (!hasZ && !meets) { openSubs.push(sub); continue; }
    if (meets) pts.pop();
    if (pts.length < 3) continue;
    contours.push({ sub, pts, bbox: bboxOf(pts), touched: false });
  }
  // every edge, then every crossing between edges (sweep on x)
  const edges = [];
  contours.forEach((c, ci) => {
    c.pts.forEach((a, i) => {
      const b = c.pts[(i + 1) % c.pts.length];
      edges.push({ ci, i, a, b, cuts: [], x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), y0: Math.min(a[1], b[1]), y1: Math.max(a[1], b[1]) });
    });
  });
  const EPS = 1e-9;
  const onEdge = (e, p) => {
    const rx = e.b[0] - e.a[0], ry = e.b[1] - e.a[1], l2 = rx * rx + ry * ry;
    const t = ((p[0] - e.a[0]) * rx + (p[1] - e.a[1]) * ry) / l2;
    if (t > EPS && t < 1 - EPS) e.cuts.push({ t, p });
  };
  const meet = (e, f) => {
    const n = contours[e.ci].pts.length;
    if (e.ci === f.ci && (Math.abs(e.i - f.i) === 1 || Math.abs(e.i - f.i) === n - 1)) return; // neighbours
    const rx = e.b[0] - e.a[0], ry = e.b[1] - e.a[1], sx = f.b[0] - f.a[0], sy = f.b[1] - f.a[1];
    const qx = f.a[0] - e.a[0], qy = f.a[1] - e.a[1];
    const den = rx * sy - ry * sx;
    const lr = Math.hypot(rx, ry), ls = Math.hypot(sx, sy);
    if (Math.abs(den) > 1e-12 * lr * ls) {
      const t = (qx * sy - qy * sx) / den, u = (qx * ry - qy * rx) / den;
      if (t < -EPS || t > 1 + EPS || u < -EPS || u > 1 + EPS) return;
      // a crossing at a corner uses that corner exactly, so the pieces join up later
      const p = t <= EPS ? e.a : t >= 1 - EPS ? e.b : u <= EPS ? f.a : u >= 1 - EPS ? f.b : [e.a[0] + rx * t, e.a[1] + ry * t];
      if (t > EPS && t < 1 - EPS) e.cuts.push({ t, p });
      if (u > EPS && u < 1 - EPS) f.cuts.push({ t: u, p });
    } else {
      if (Math.abs(qx * ry - qy * rx) > 1e-7 * lr) return; // parallel, not on one line
      const before = e.cuts.length + f.cuts.length;
      onEdge(e, f.a); onEdge(e, f.b); onEdge(f, e.a); onEdge(f, e.b);
      const tt = (p) => ((p[0] - e.a[0]) * rx + (p[1] - e.a[1]) * ry) / (lr * lr);
      const overlap = Math.min(1, Math.max(tt(f.a), tt(f.b))) - Math.max(0, Math.min(tt(f.a), tt(f.b)));
      if (overlap <= EPS && e.cuts.length + f.cuts.length === before) return;
    }
    contours[e.ci].touched = true;
    contours[f.ci].touched = true;
  };
  const order = edges.slice().sort((e, f) => e.x0 - f.x0);
  let active = [];
  for (const e of order) {
    active = active.filter((f) => f.x1 >= e.x0 - 1e-9);
    for (const f of active) if (f.y1 >= e.y0 - 1e-9 && f.y0 <= e.y1 + 1e-9) meet(e, f);
    active.push(e);
  }
  // keep each piece of edge that has filled area on one side only
  const isIn = (p) => winding(p, contours) !== 0;
  const keepSide = (a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    if (len < 1e-9) return 0;
    const e = Math.max(1e-6, Math.min(1e-3, len / 4));
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const L = isIn([m[0] - (dy / len) * e, m[1] + (dx / len) * e]);
    const R = isIn([m[0] + (dy / len) * e, m[1] - (dx / len) * e]);
    return L === R ? 0 : L ? 1 : -1;
  };
  const out = [];
  for (const c of contours) {
    if (c.touched) continue;
    const a = c.pts[0], b = c.pts[1];
    if (keepSide(a, b) === 0) continue; // a contour lost inside another filled one
    out.push(...c.sub);
    if (c.sub[c.sub.length - 1][0] !== 'Z') out.push(['Z']);
  }
  const pieces = [], seen = new Set();
  for (const e of edges) {
    if (!contours[e.ci].touched) continue;
    const cuts = e.cuts.sort((x, y) => x.t - y.t);
    const pts = [e.a, ...cuts.map((c) => c.p), e.b];
    for (let i = 0; i + 1 < pts.length; i++) {
      const side = keepSide(pts[i], pts[i + 1]);
      if (!side) continue;
      const [p, q] = side > 0 ? [pts[i], pts[i + 1]] : [pts[i + 1], pts[i]]; // filled side on the left
      const k = ptKey(p) + '|' + ptKey(q);
      if (ptKey(p) === ptKey(q) || seen.has(k)) continue;
      seen.add(k);
      pieces.push({ p, q, from: ptKey(p), to: ptKey(q), used: false });
    }
  }
  // join the pieces into closed loops
  const byStart = new Map();
  for (const s of pieces) {
    if (!byStart.has(s.from)) byStart.set(s.from, []);
    byStart.get(s.from).push(s);
  }
  for (const s0 of pieces) {
    if (s0.used) continue;
    const loop = [];
    let s = s0;
    while (s && !s.used) {
      s.used = true;
      loop.push(s.p);
      if (s.to === s0.from) break;
      s = (byStart.get(s.to) || []).find((x) => !x.used);
    }
    // drop points in the middle of a straight run
    const simple = loop.filter((p, i) => {
      const a = loop[(i - 1 + loop.length) % loop.length], b = loop[(i + 1) % loop.length];
      const cr = (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]);
      const dot = (p[0] - a[0]) * (b[0] - p[0]) + (p[1] - a[1]) * (b[1] - p[1]);
      return Math.abs(cr) > 1e-12 || dot <= 0;
    });
    if (simple.length >= 3) out.push(...polyToCommands(simple, true));
  }
  for (const sub of openSubs) out.push(...sub);
  return out;
}

// ---------- text outlines ----------

const ARABIC_RE = /[؀-ٟ٪-ۯۺ-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;
const STRONG_RE = /[\p{L}\p{N}]/u;

// Split text into runs of one direction. Arabic letters are rtl; Latin letters and all digits
// are ltr; spaces and punctuation take the side they sit in (the paragraph's between two sides).
function textRuns(text, rtlFlag) {
  const chars = [...text];
  const cls = chars.map((ch) => (ARABIC_RE.test(ch) ? 'rtl' : STRONG_RE.test(ch) ? 'ltr' : null));
  const firstStrong = cls.find((c) => c);
  const para = typeof rtlFlag === 'boolean' ? (rtlFlag ? 'rtl' : 'ltr') : firstStrong || 'ltr';
  for (let i = 0; i < chars.length; i++) {
    if (cls[i]) continue;
    let j = i;
    while (j < chars.length && !cls[j]) j++;
    const p = i > 0 ? cls[i - 1] : null, q = j < chars.length ? cls[j] : null;
    const c = p && q ? (p === q ? p : para) : p || q || para;
    for (let k = i; k < j; k++) cls[k] = c;
    i = j - 1;
  }
  const runs = [];
  chars.forEach((ch, i) => {
    const last = runs[runs.length - 1];
    if (last && last.dir === cls[i]) last.text += ch;
    else runs.push({ dir: cls[i], text: ch });
  });
  return { runs, para };
}

// First font that has every visible character of the run
function pickFont(fonts, str) {
  for (const f of fonts) {
    if ([...str].every((ch) => /\s/.test(ch) || f.hasGlyphForCodePoint(ch.codePointAt(0)))) return f;
  }
  return fonts[0];
}

// Shaped text → path commands (mm, y down). x, y is the baseline point named by anchor;
// for right-to-left text 'start' is the right edge. size is the em size in mm.
// font: a fontkit font, or a list of fonts tried in order per run (e.g. [arabicFont, latinFont]).
// Overlapping glyph contours are merged into one outline unless merge is false.
function outlineText({ text, size, x = 0, y = 0, anchor = 'start', font, fonts, rtl, merge = true }) {
  const list = [].concat(fonts || font || []).filter(Boolean);
  if (!list.length) throw new Error('outlineText: no font');
  if (!text) return [];
  const { runs, para } = textRuns(String(text), rtl);
  // Shape each run; fontkit hands back rtl runs already in visual (left-to-right) order
  const shaped = runs.map((r) => {
    const f = pickFont(list, r.text);
    const isArabic = r.dir === 'rtl';
    const run = f.layout(r.text, [], isArabic ? 'arab' : undefined, undefined, isArabic ? 'rtl' : 'ltr');
    const s = size / f.unitsPerEm;
    const width = run.positions.reduce((sum, p) => sum + p.xAdvance, 0) * s;
    return { run, s, width };
  });
  if (para === 'rtl') shaped.reverse(); // runs go right to left in an rtl line
  const total = shaped.reduce((sum, r) => sum + r.width, 0);
  let left;
  if (anchor === 'middle') left = x - total / 2;
  else if (anchor === 'end') left = para === 'rtl' ? x : x - total;
  else left = para === 'rtl' ? x - total : x;

  const out = [];
  let pen = left;
  for (const { run, s } of shaped) {
    run.glyphs.forEach((g, i) => {
      const pos = run.positions[i];
      const ox = pen + pos.xOffset * s, oy = pos.yOffset * s;
      const P = (gx, gy) => [ox + gx * s, y - (oy + gy * s)];
      let cur = [0, 0], start = [0, 0];
      for (const c of g.path.commands) {
        const a = c.args;
        if (c.command === 'moveTo') { cur = P(a[0], a[1]); start = cur; out.push(['M', ...cur]); }
        else if (c.command === 'lineTo') { cur = P(a[0], a[1]); out.push(['L', ...cur]); }
        else if (c.command === 'quadraticCurveTo') {
          const q = P(a[0], a[1]), e = P(a[2], a[3]);
          out.push(['C', cur[0] + (2 / 3) * (q[0] - cur[0]), cur[1] + (2 / 3) * (q[1] - cur[1]),
            e[0] + (2 / 3) * (q[0] - e[0]), e[1] + (2 / 3) * (q[1] - e[1]), e[0], e[1]]);
          cur = e;
        } else if (c.command === 'bezierCurveTo') {
          const c1 = P(a[0], a[1]), c2 = P(a[2], a[3]), e = P(a[4], a[5]);
          out.push(['C', ...c1, ...c2, ...e]);
          cur = e;
        } else if (c.command === 'closePath') { out.push(['Z']); cur = start; }
      }
      pen += pos.xAdvance * s;
    });
  }
  return merge ? removeOverlaps(out) : out;
}

// Turn every text of the model into an outlined item. fontFor(text) → font or [fonts],
// or one font / list for all.
function outlineTexts(model, fontFor) {
  const pick = typeof fontFor === 'function' ? fontFor : () => fontFor;
  const items = (model.texts || []).map((t) => ({
    id: t.id,
    d: outlineText({ ...t, font: undefined, fonts: pick(t) }),
    stroke: t.stroke || null,
    fill: t.fill === undefined ? '#000000' : t.fill,
    strokeWidth: t.strokeWidth == null ? null : t.strokeWidth,
    layer: t.layer || 'text',
    closed: true,
    fromText: true,
  }));
  return { ...model, items: [...(model.items || []), ...items], texts: [] };
}

// ---------- cut checks ----------

function bboxOf(pts) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) {
    if (x < x0) x0 = x; if (x > x1) x1 = x;
    if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
}

// Even-odd point in polygon
function inside(pt, pts) {
  const [x, y] = pt;
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

// Arc lengths along a closed polyline: cum[i] = distance to vertex i, cum[n] = full length
function arcLengths(pts) {
  const cum = [0];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  return cum;
}

function pointAt(pts, cum, s) {
  const L = cum[cum.length - 1];
  s = ((s % L) + L) % L;
  let lo = 0, hi = pts.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (cum[mid] <= s) lo = mid; else hi = mid - 1; }
  const a = pts[lo], b = pts[(lo + 1) % pts.length];
  const seg = cum[lo + 1] - cum[lo] || 1;
  const t = (s - cum[lo]) / seg;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

// Part of a closed polyline from arc length s0 to s1 (s1 may pass the end and wrap)
function subPolyline(pts, cum, s0, s1) {
  const n = pts.length, L = cum[n];
  const out = [pointAt(pts, cum, s0)];
  for (let k = 0; k < 2 * n; k++) {
    const pos = cum[k % n] + (k >= n ? L : 0);
    if (pos > s0 + 1e-9 && pos < s1 - 1e-9) out.push(pts[k % n]);
  }
  out.push(pointAt(pts, cum, s1));
  return out;
}

// Where a polyline crosses the line u = c (in transformed coordinates): [{ pt, v, s }]
function crossings(P, cum, c) {
  const out = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length];
    if ((a[0] - c) * (b[0] - c) > 0 || a[0] === b[0]) continue;
    const t = (c - a[0]) / (b[0] - a[0]);
    if (t < 0 || t > 1) continue;
    out.push({ v: a[1] + (b[1] - a[1]) * t, s: cum[i] + (cum[i + 1] - cum[i]) * t, i, t });
  }
  return out;
}

// The arc between sA and sB that lies inside the bridge strip (or the shorter one)
function stripArc(P, cum, sA, sB, u1, u2) {
  const L = cum[cum.length - 1];
  const fwd = (b, a) => (((b - a) % L) + L) % L;
  const arcs = [{ start: sA, len: fwd(sB, sA) }, { start: sB, len: fwd(sA, sB) }];
  const isIn = (arc) => {
    const u = pointAt(P, cum, arc.start + arc.len / 2)[0];
    return u >= u1 - 1e-6 && u <= u2 + 1e-6;
  };
  const inn = arcs.filter(isIn);
  const pick = inn.length === 1 ? inn[0] : arcs.sort((a, b) => a.len - b.len)[0];
  return { start: pick.start, end: pick.start + pick.len };
}

// Coordinates turned so that the bridge always goes "up" (towards smaller v) across lines u = const
const SIDES = {
  top: { f: ([x, y]) => [x, y], inv: ([u, v]) => [u, v] },
  bottom: { f: ([x, y]) => [x, -y], inv: ([u, v]) => [u, -v] },
  left: { f: ([x, y]) => [y, x], inv: ([u, v]) => [v, u] },
  right: { f: ([x, y]) => [y, -x], inv: ([u, v]) => [-v, u] },
};

// One bridge: a strip bridgeMm wide from the island out to the contour around it.
// Records the removed arcs on both contours and the two joining cut lines.
function addBridge(island, parent, side, b, removals, joins) {
  const { f, inv } = SIDES[side];
  const P = island.pts.map(f);
  const us = P.map((p) => p[0]);
  const uc = (Math.min(...us) + Math.max(...us)) / 2, u1 = uc - b / 2, u2 = uc + b / 2;
  const top = (list) => list.reduce((m, c) => (!m || c.v < m.v ? c : m), null);
  const a1 = top(crossings(P, island.cum, u1)), a2 = top(crossings(P, island.cum, u2));
  if (!a1 || !a2) return false;
  const arc = stripArc(P, island.cum, a1.s, a2.s, u1, u2);
  removals.get(island).push(arc);
  if (!parent) return true;
  // the parent's crossing just beyond the island on each strip line
  const Q = parent.pts.map(f);
  const near = (list, v) => list.filter((c) => c.v < v).reduce((m, c) => (!m || c.v > m.v ? c : m), null);
  const p1 = near(crossings(Q, parent.cum, u1), a1.v), p2 = near(crossings(Q, parent.cum, u2), a2.v);
  if (!p1 || !p2) return true;
  removals.get(parent).push(stripArc(Q, parent.cum, p1.s, p2.s, u1, u2));
  joins.push([inv([u1, a1.v]), inv([u1, p1.v])], [inv([u2, a2.v]), inv([u2, p2.v])]);
  return true;
}

// What is left of a closed contour after its removed arcs, as open polylines
function keptPieces(c, arcs) {
  const L = c.cum[c.cum.length - 1];
  const iv = [];
  for (const a of arcs) {
    const s = ((a.start % L) + L) % L, e = s + (a.end - a.start);
    if (e <= L) iv.push([s, e]); else { iv.push([s, L]); iv.push([0, e - L]); }
  }
  iv.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const r of iv) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]); else merged.push([...r]);
  }
  const kept = [];
  for (let i = 0; i < merged.length; i++) {
    const s0 = merged[i][1];
    const s1 = i + 1 < merged.length ? merged[i + 1][0] : merged[0][0] + L;
    if (s1 - s0 > 1e-6) kept.push(subPolyline(c.pts, c.cum, s0, s1));
  }
  return kept;
}

function buildBridged(model, contours, islands, b) {
  const removals = new Map(contours.map((c) => [c, []]));
  const joinsByItem = new Map();
  for (const isl of islands) {
    const bb = isl.contour.bbox;
    const sides = bb.w > bb.h ? ['left', 'right'] : ['top', 'bottom'];
    const joins = [];
    for (const side of sides) addBridge(isl.contour, isl.contour.parent, side, b, removals, joins);
    if (joins.length) {
      const key = isl.contour.item;
      joinsByItem.set(key, (joinsByItem.get(key) || []).concat(joins));
    }
  }
  const items = [];
  for (const it of model.items) {
    const mine = contours.filter((c) => c.item === it && removals.get(c).length);
    if (!mine.length) { items.push(it); } else {
      const d = [];
      splitSubpaths(it.d).forEach((sub, si) => {
        const c = mine.find((m) => m.sub === si);
        if (!c) { d.push(...sub); return; }
        for (const piece of keptPieces(c, removals.get(c))) d.push(...polyToCommands(piece, false));
      });
      items.push({ ...it, d, closed: false });
    }
    const joins = joinsByItem.get(it);
    if (joins) {
      items.push({
        id: it.id + '-bridges', d: joins.flatMap((seg) => polyToCommands(seg, false)),
        stroke: it.stroke, fill: null, strokeWidth: it.strokeWidth, layer: it.layer, closed: false, role: 'cut',
      });
    }
  }
  return { ...model, items };
}

// ---- thin parts: rasterise, morphological opening, what the opening loses is too thin ----

// Erode a mask by a disc of radius r px. Pixels outside the image count as outsideFg.
function erode(mask, W, H, r, outsideFg) {
  const BIG = 60000;
  const h = new Uint16Array(W * H);
  for (let y = 0; y < H; y++) {
    const row = y * W;
    let run = outsideFg ? BIG : 0;
    for (let x = 0; x < W; x++) { run = mask[row + x] ? Math.min(BIG, run + 1) : 0; h[row + x] = run; }
    run = outsideFg ? BIG : 0;
    for (let x = W - 1; x >= 0; x--) { run = mask[row + x] ? Math.min(BIG, run + 1) : 0; if (run < h[row + x]) h[row + x] = run; }
  }
  const R = Math.floor(r);
  const need = [];
  for (let dy = -R; dy <= R; dy++) need.push([dy, Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy))) + 1]);
  const out = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!mask[i]) continue;
      let ok = 1;
      for (let k = 0; k < need.length; k++) {
        const yy = y + need[k][0];
        if (yy < 0 || yy >= H) { if (!outsideFg) { ok = 0; break; } continue; }
        if (h[yy * W + x] < need[k][1]) { ok = 0; break; }
      }
      out[i] = ok;
    }
  }
  return out;
}

function invert(m) {
  const o = new Uint8Array(m.length);
  for (let i = 0; i < m.length; i++) o[i] = m[i] ? 0 : 1;
  return o;
}

// Pixels of mask lost by an opening of radius r, grouped into spots (8-connected)
function thinSpots(mask, W, H, r, ppm, minArea) {
  const opened = invert(erode(invert(erode(mask, W, H, r, false)), W, H, r, true));
  const thin = new Uint8Array(mask.length);
  for (let i = 0; i < mask.length; i++) thin[i] = mask[i] && !opened[i] ? 1 : 0;
  const spots = [];
  let stack = new Int32Array(1024);
  for (let i0 = 0; i0 < thin.length; i0++) {
    if (!thin[i0]) continue;
    let sp = 0, area = 0, sx = 0, sy = 0, x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
    stack[sp++] = i0; thin[i0] = 0;
    while (sp) {
      const i = stack[--sp], x = i % W, y = (i - x) / W;
      area++; sx += x; sy += y;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= H) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= W) continue;
          const j = yy * W + xx;
          if (!thin[j]) continue;
          thin[j] = 0;
          if (sp >= stack.length) { const s2 = new Int32Array(stack.length * 2); s2.set(stack); stack = s2; }
          stack[sp++] = j;
        }
      }
    }
    if (area < minArea) continue; // small bits rounded off sharp corners are not thin parts
    const diag = Math.hypot(x1 - x0 + 1, y1 - y0 + 1);
    spots.push({ x: (sx / area + 0.5) / ppm, y: (sy / area + 0.5) / ppm, w: area / diag / ppm, area });
  }
  return spots;
}

async function rasterMask(svgBody, W, H, ppm) {
  const sharp = require('sharp');
  const pw = Math.max(1, Math.round(W * ppm)), ph = Math.max(1, Math.round(H * ppm));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${pw}" height="${ph}" viewBox="0 0 ${fmt(W)} ${fmt(H)}">` +
    `<rect x="0" y="0" width="${fmt(W)}" height="${fmt(H)}" fill="#000"/>${svgBody}</svg>`;
  const { data, info } = await sharp(Buffer.from(svg), { limitInputPixels: false })
    .extractChannel(0).raw().toBuffer({ resolveWithObject: true });
  const mask = new Uint8Array(info.width * info.height);
  for (let i = 0; i < mask.length; i++) mask[i] = data[i] >= 128 ? 1 : 0;
  return { mask, W: info.width, H: info.height };
}

// Find every closed cut contour with its nesting depth and the contour around it
function cutContours(model) {
  const contours = [];
  for (const item of model.items) {
    if (roleOf(item) !== 'cut') continue;
    splitSubpaths(item.d).forEach((sub, si) => {
      const { pts, hasZ } = flattenSub(sub);
      if (pts.length < 3) return;
      const first = pts[0], last = pts[pts.length - 1];
      const meets = Math.hypot(first[0] - last[0], first[1] - last[1]) < 0.01;
      if (!(hasZ || meets || item.closed)) return;
      if (meets) pts.pop();
      if (pts.length < 3) return;
      contours.push({ item, sub: si, pts, bbox: bboxOf(pts), cum: arcLengths(pts) });
    });
  }
  for (const c of contours) {
    const p = c.pts[0];
    c.containers = contours.filter((o) => o !== c && p[0] >= o.bbox.x0 && p[0] <= o.bbox.x1 &&
      p[1] >= o.bbox.y0 && p[1] <= o.bbox.y1 && inside(p, o.pts));
    c.depth = c.containers.length;
  }
  for (const c of contours) {
    c.parent = c.containers.reduce((m, o) => (!m || o.depth > m.depth ? o : m), null);
  }
  return contours;
}

// Checks before cutting: pieces, islands that fall out (with a bridged copy), thin parts
async function cutChecks(model, { onePiece = false, minLine = 0.3, bridgeMm = 0.8, pxPerMm = 20, maxPixels = 40e6 } = {}) {
  if (model.items.some((it) => !it.role)) model = applyRoles(model, {});
  const contours = cutContours(model);
  const pieces = contours.filter((c) => c.depth % 2 === 0).length;
  const islandContours = contours.filter((c) => c.depth >= 2 && c.depth % 2 === 0);
  const islands = islandContours.map((c) => ({
    itemId: c.item.id, sub: c.sub, depth: c.depth, letterOf: c.parent ? c.parent.item.id : null, contour: c,
  }));
  const bridged = islands.length ? buildBridged(model, contours, islands, bridgeMm) : model;

  // Thin parts
  const W = model.width, H = model.height;
  let ppm = pxPerMm;
  if (W * ppm * H * ppm > maxPixels) ppm = Math.sqrt(maxPixels / (W * H));
  const r = (minLine / 2) * ppm;
  const minArea = Math.max(4, (minLine * ppm) ** 2);
  const thin = [];
  if (contours.length) {
    // material = inside an even number of cut contours; open cut lines slice through it
    const closedD = contours.map((c) => pathData(polyToCommands(c.pts, true))).join(' ');
    const openD = model.items.filter((it) => roleOf(it) === 'cut')
      .flatMap((it) => flattenPath(it.d, FLAT_TOL, it.closed).filter((p) => !p.closed))
      .map((p) => pathData(polyToCommands(p.pts, false))).join(' ');
    const body = `<path d="${closedD}" fill="#fff" fill-rule="evenodd"/>` +
      (openD ? `<path d="${openD}" fill="none" stroke="#000" stroke-width="${fmt(Math.max(0.1, 1 / ppm))}"/>` : '');
    const m = await rasterMask(body, W, H, ppm);
    for (const s of thinSpots(m.mask, m.W, m.H, r, ppm, minArea)) thin.push({ ...s, kind: 'cut' });
  }
  const fills = model.items.filter((it) => roleOf(it) === 'engrave' && normColour(it.fill));
  if (fills.length) {
    const body = fills.map((it) => `<path d="${pathData(it.d)}" fill="#fff" fill-rule="${it.fillRule === 'evenodd' ? 'evenodd' : 'nonzero'}"/>`).join('');
    const m = await rasterMask(body, W, H, ppm);
    for (const s of thinSpots(m.mask, m.W, m.H, r, ppm, minArea)) thin.push({ ...s, kind: 'engrave' });
  }
  thin.sort((a, b) => b.area - a.area);
  const spots = thin.slice(0, 20).map((s) => ({ x: +s.x.toFixed(2), y: +s.y.toFixed(2), w: +s.w.toFixed(2), kind: s.kind }));

  const warnings = [];
  if (onePiece && pieces > 1) warnings.push({ code: 'fallsApart', pieces });
  if (thin.length) {
    const w = { code: 'thinLines', count: thin.length, min: Math.min(...spots.map((s) => s.w)), pxPerMm: +ppm.toFixed(2) };
    if (ppm < pxPerMm) w.reduced = true; // design too big for the full check: coarser raster
    warnings.push(w);
  } else if (ppm < pxPerMm && (contours.length || fills.length)) {
    warnings.push({ code: 'thinCheckReduced', pxPerMm: +ppm.toFixed(2) });
  }
  if (islands.length) warnings.push({ code: 'islandsBridged', count: islands.length });

  return {
    pieces,
    islands: islands.map(({ contour, ...rest }) => rest),
    thin: spots,
    bridged,
    warnings,
  };
}

// ---------- exporters ----------

function byRole(model) {
  const groups = { cut: [], engrave: [], score: [] };
  let skipped = 0;
  for (const it of model.items || []) {
    const role = roleOf(it);
    if (groups[role]) groups[role].push(it); else skipped++;
  }
  return { groups, skipped };
}

// SVG for LightBurn: red cut, black engrave, blue score; skip/unknown left out
function toLightBurnSvg(model) {
  const { groups, skipped } = byRole(model);
  const W = fmt(model.width), H = fmt(model.height);
  const p = (it, extra = '') => `<path d="${pathData(it.d)}"${extra}/>`;
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">`,
    `<!-- ebda3.me laser file: ${skipped} item(s) left out (skip/unknown) -->`,
    '<g id="cut" fill="none" stroke="#FF0000" stroke-width="0.1">',
    ...groups.cut.map((it) => p(it)),
    '</g>',
    '<g id="engrave" fill="#000000" stroke="none">',
    ...groups.engrave.map((it) => (normColour(it.fill)
      ? p(it, it.fillRule === 'evenodd' ? ' fill-rule="evenodd"' : '')
      : p(it, ` fill="none" stroke="#000000" stroke-width="${fmt(it.strokeWidth || 0.1)}"`))),
    '</g>',
    '<g id="score" fill="none" stroke="#0000FF" stroke-width="0.1">',
    ...groups.score.map((it) => p(it)),
    '</g>',
    '</svg>',
  ];
  return lines.join('\n') + '\n';
}

// AutoCAD R12 ASCII DXF, mm, y up (flipped from the model)
function toDxf(model) {
  const { groups } = byRole(model);
  const H = model.height;
  const out = [];
  const g = (code, val) => out.push(String(code).padStart(3), String(val));
  const n = (v) => fmt(v, 4);
  g(0, 'SECTION'); g(2, 'HEADER');
  g(9, '$ACADVER'); g(1, 'AC1009');
  g(9, '$INSUNITS'); g(70, 4);
  g(9, '$EXTMIN'); g(10, n(0)); g(20, n(0)); g(30, n(0));
  g(9, '$EXTMAX'); g(10, n(model.width)); g(20, n(H)); g(30, n(0));
  g(0, 'ENDSEC');
  g(0, 'SECTION'); g(2, 'TABLES');
  g(0, 'TABLE'); g(2, 'LTYPE'); g(70, 1);
  g(0, 'LTYPE'); g(2, 'CONTINUOUS'); g(70, 0); g(3, 'Solid line'); g(72, 65); g(73, 0); g(40, n(0));
  g(0, 'ENDTAB');
  const layers = [['CUT', 1], ['ENGRAVE', 7], ['SCORE', 5]];
  g(0, 'TABLE'); g(2, 'LAYER'); g(70, layers.length);
  for (const [name, colour] of layers) { g(0, 'LAYER'); g(2, name); g(70, 0); g(62, colour); g(6, 'CONTINUOUS'); }
  g(0, 'ENDTAB');
  g(0, 'ENDSEC');
  g(0, 'SECTION'); g(2, 'ENTITIES');
  for (const [role, layer] of [['cut', 'CUT'], ['engrave', 'ENGRAVE'], ['score', 'SCORE']]) {
    for (const it of groups[role]) {
      for (const poly of flattenPath(it.d, FLAT_TOL, it.closed)) {
        g(0, 'POLYLINE'); g(8, layer); g(66, 1); g(10, n(0)); g(20, n(0)); g(30, n(0)); g(70, poly.closed ? 1 : 0);
        for (const [x, y] of poly.pts) { g(0, 'VERTEX'); g(8, layer); g(10, n(x)); g(20, n(H - y)); g(30, n(0)); }
        g(0, 'SEQEND'); g(8, layer);
      }
    }
  }
  g(0, 'ENDSEC');
  g(0, 'EOF');
  return out.join('\r\n') + '\r\n';
}

// Vector PDF, page exactly W × H mm
function toPdf(model) {
  const PDFDocument = require('pdfkit');
  const { groups } = byRole(model);
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: [model.width * PT_PER_MM, model.height * PT_PER_MM], margin: 0,
      info: { Title: 'ebda3.me laser file', Producer: 'ebda3.me' },
    });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.save();
    doc.scale(PT_PER_MM); // draw in mm from here on
    doc.lineJoin('round').lineCap('round');
    for (const it of groups.engrave) {
      if (normColour(it.fill)) doc.path(pathData(it.d)).fillColor('#000000').fill(it.fillRule === 'evenodd' ? 'even-odd' : 'non-zero');
      else doc.path(pathData(it.d)).lineWidth(it.strokeWidth || 0.1).strokeColor('#000000').stroke();
    }
    for (const it of groups.score) doc.path(pathData(it.d)).lineWidth(0.1).strokeColor('#0000FF').stroke();
    for (const it of groups.cut) doc.path(pathData(it.d)).lineWidth(0.1).strokeColor('#FF0000').stroke();
    doc.restore();
    doc.end();
  });
}

module.exports = {
  colourRoles,
  applyRoles,
  fitToArea,
  transformModel,
  outlineText,
  outlineTexts,
  removeOverlaps,
  cutChecks,
  toLightBurnSvg,
  toDxf,
  toPdf,
  // helpers others may reuse
  flattenPath,
  pathData,
  normColour,
};
