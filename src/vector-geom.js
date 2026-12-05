'use strict';

// Shared pieces of the vector reader (src/vector-read.js, issue #352): errors and limits, 2D matrices,
// arcs as cubic Béziers, colours, the box around a drawing and the SVG path string.
// A path ("d") is a list of absolute commands: ['M',x,y] ['L',x,y] ['C',x1,y1,x2,y2,x,y] ['Z'].

const MM_PER_PT = 25.4 / 72;
const MM_PER_PX = 25.4 / 96;

/** An Error with a code the caller can switch on ('vectorUnreadable', 'dxfBinary', …). */
function vectorError(code, message) {
  const e = new Error(message || code);
  e.code = code;
  return e;
}

/** What one reading carries along: the limits (segments, time), the warnings and the decoded bytes. */
class Ctx {
  constructor(opts = {}) {
    this.maxSegments = opts.maxSegments ?? 300000;
    this.deadline = Date.now() + (opts.timeoutMs ?? 20000);
    this.maxDecoded = opts.maxDecodedBytes ?? 512 * 1024 * 1024; // all decompressed PDF streams together
    this.decoded = 0;
    this.segments = 0;
    this.full = false; // true once maxSegments is reached: the readers stop adding items
    this.warnings = [];
    this.ticks = 0;
  }
  /** Called inside every loop: throws 'vectorTimeout' once the time is up (checked every 1024 calls). */
  tick() {
    if ((++this.ticks & 1023) === 0 && Date.now() > this.deadline) throw vectorError('vectorTimeout', 'reading the file took too long');
  }
  timeLeft() {
    return this.deadline - Date.now();
  }
  /** A warning, once per code. */
  warn(code, details) {
    if (!this.warnings.some((w) => w.code === code)) this.warnings.push({ code, ...details });
  }
  /** A counted warning: one per code and `key` values (e.g. unsupportedEntity per type), with a count. */
  count(code, key = {}, n = 1) {
    const w = this.warnings.find((x) => x.code === code && Object.keys(key).every((k) => x[k] === key[k]));
    if (w) w.count += n;
    else this.warnings.push({ code, ...key, count: n });
  }
  /** Room for n more segments? False (and the warning) once the limit is reached. */
  addSegments(n) {
    if (this.full) return false;
    if (this.segments + n > this.maxSegments) {
      this.full = true;
      this.warn('tooManySegments', { max: this.maxSegments });
      return false;
    }
    this.segments += n;
    return true;
  }
  /** Counts decompressed bytes; throws 'vectorTooBig' when a file inflates to too much (a zip bomb). */
  addDecoded(n) {
    this.decoded += n;
    if (this.decoded > this.maxDecoded) throw vectorError('vectorTooBig', 'the file unpacks to too much data');
  }
}

// ---- matrices [a, b, c, d, e, f]: x' = a x + c y + e, y' = b x + d y + f ----

const IDENT = Object.freeze([1, 0, 0, 1, 0, 0]);

/** The matrix that applies B first, then A. */
function mul(A, B) {
  return [
    A[0] * B[0] + A[2] * B[1],
    A[1] * B[0] + A[3] * B[1],
    A[0] * B[2] + A[2] * B[3],
    A[1] * B[2] + A[3] * B[3],
    A[0] * B[4] + A[2] * B[5] + A[4],
    A[1] * B[4] + A[3] * B[5] + A[5],
  ];
}
const translate = (x, y) => [1, 0, 0, 1, x, y];
const scale = (sx, sy = sx) => [sx, 0, 0, sy, 0, 0];
function rotate(deg) {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return [c, s, -s, c, 0, 0];
}
function apply(m, x, y) {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}
/** How much a matrix scales lengths (the square root of its area factor). */
function scaleOf(m) {
  return Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
}
/** A path moved through a matrix (M, L and C stay M, L and C under any affine matrix). */
function transformPath(d, m) {
  const out = new Array(d.length);
  for (let i = 0; i < d.length; i++) {
    const c = d[i];
    if (c[0] === 'Z') out[i] = c;
    else if (c[0] === 'C') {
      const p1 = apply(m, c[1], c[2]);
      const p2 = apply(m, c[3], c[4]);
      const p = apply(m, c[5], c[6]);
      out[i] = ['C', p1[0], p1[1], p2[0], p2[1], p[0], p[1]];
    } else {
      const p = apply(m, c[1], c[2]);
      out[i] = [c[0], p[0], p[1]];
    }
  }
  return out;
}

// ---- arcs ----

/**
 * An elliptical arc as cubic Béziers [[x1,y1,x2,y2,x,y], …]: centre (cx, cy), radii rx, ry, the x axis turned
 * by phi radians, from angle t0 through dt radians (positive: from +x towards +y). At most 90° per piece.
 */
function arcCubics(cx, cy, rx, ry, phi, t0, dt) {
  const n = Math.max(1, Math.ceil(Math.abs(dt) / (Math.PI / 2) - 1e-9));
  const step = dt / n;
  const k = (4 / 3) * Math.tan(step / 4);
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const pt = (t) => {
    const x = rx * Math.cos(t);
    const y = ry * Math.sin(t);
    return [cx + x * cos - y * sin, cy + x * sin + y * cos];
  };
  const der = (t) => {
    const x = -rx * Math.sin(t);
    const y = ry * Math.cos(t);
    return [x * cos - y * sin, x * sin + y * cos];
  };
  const out = [];
  let t = t0;
  for (let i = 0; i < n; i++) {
    const t1 = t + step;
    const p0 = pt(t);
    const d0 = der(t);
    const p1 = pt(t1);
    const d1 = der(t1);
    out.push([p0[0] + k * d0[0], p0[1] + k * d0[1], p1[0] - k * d1[0], p1[1] - k * d1[1], p1[0], p1[1]]);
    t = t1;
  }
  return out;
}

/**
 * An SVG-style arc (from x1,y1 to x2,y2) as cubic Béziers, or null when it is a straight line
 * (a zero radius). The same end point gives []. (SVG 1.1 appendix F.6.5.)
 */
function endpointArc(x1, y1, rx, ry, angleDeg, large, sweep, x2, y2) {
  if (x1 === x2 && y1 === y2) return [];
  rx = Math.abs(rx);
  ry = Math.abs(ry);
  if (!rx || !ry || !Number.isFinite(rx) || !Number.isFinite(ry)) return null;
  const phi = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const x1p = cos * dx + sin * dy;
  const y1p = -sin * dx + cos * dy;
  const lam = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
  if (lam > 1) {
    const s = Math.sqrt(lam);
    rx *= s;
    ry *= s;
  }
  const num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p;
  const den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
  let co = den ? Math.sqrt(Math.max(0, num / den)) : 0;
  if (Boolean(large) === Boolean(sweep)) co = -co;
  const cxp = (co * rx * y1p) / ry;
  const cyp = (-co * ry * x1p) / rx;
  const cx = cos * cxp - sin * cyp + (x1 + x2) / 2;
  const cy = sin * cxp + cos * cyp + (y1 + y2) / 2;
  const ang = (ux, uy, vx, vy) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
  const t1 = ang(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let dt = ang((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
  if (!sweep && dt > 0) dt -= 2 * Math.PI;
  else if (sweep && dt < 0) dt += 2 * Math.PI;
  const segs = arcCubics(cx, cy, rx, ry, phi, t1, dt);
  const last = segs[segs.length - 1];
  last[4] = x2; // land exactly on the end point
  last[5] = y2;
  return segs;
}

/** A whole ellipse as a closed path. */
function ellipsePath(cx, cy, rx, ry, phi = 0) {
  const segs = arcCubics(cx, cy, rx, ry, phi, 0, 2 * Math.PI);
  const c = Math.cos(phi);
  const s = Math.sin(phi);
  return [['M', cx + rx * c, cy + rx * s], ...segs.map((q) => ['C', ...q]), ['Z']];
}

// ---- colours ----

const NAMED = {
  black: '#000000', white: '#ffffff', red: '#ff0000', lime: '#00ff00', green: '#008000', blue: '#0000ff',
  yellow: '#ffff00', orange: '#ffa500', cyan: '#00ffff', aqua: '#00ffff', magenta: '#ff00ff', fuchsia: '#ff00ff',
  gray: '#808080', grey: '#808080', silver: '#c0c0c0', maroon: '#800000', navy: '#000080', olive: '#808000',
  purple: '#800080', teal: '#008080', pink: '#ffc0cb', brown: '#a52a2a', gold: '#ffd700', violet: '#ee82ee',
  indigo: '#4b0082', darkred: '#8b0000', darkgreen: '#006400', darkblue: '#00008b', darkgray: '#a9a9a9',
  darkgrey: '#a9a9a9', lightgray: '#d3d3d3', lightgrey: '#d3d3d3', dimgray: '#696969', dimgrey: '#696969',
  darkorange: '#ff8c00', orangered: '#ff4500', crimson: '#dc143c', tomato: '#ff6347', coral: '#ff7f50',
  salmon: '#fa8072', khaki: '#f0e68c', beige: '#f5f5dc', tan: '#d2b48c', chocolate: '#d2691e', skyblue: '#87ceeb',
  royalblue: '#4169e1', steelblue: '#4682b4', lightblue: '#add8e6', turquoise: '#40e0d0', limegreen: '#32cd32',
  forestgreen: '#228b22', seagreen: '#2e8b57', hotpink: '#ff69b4', deeppink: '#ff1493', plum: '#dda0dd',
  orchid: '#da70d6', lavender: '#e6e6fa', ivory: '#fffff0', whitesmoke: '#f5f5f5', gainsboro: '#dcdcdc',
};
const hex2 = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
/** r, g, b from 0 to 1 → '#rrggbb'. */
const rgbHex = (r, g, b) => `#${hex2(r * 255)}${hex2(g * 255)}${hex2(b * 255)}`;
const grayHex = (v) => rgbHex(v, v, v);
/** CMYK (0 to 1) → RGB, the simple formula. */
const cmykHex = (c, m, y, k) => rgbHex((1 - c) * (1 - k), (1 - m) * (1 - k), (1 - y) * (1 - k));

/** A CSS / SVG colour → '#rrggbb', null for none / transparent, undefined when it is not a colour. */
function cssColor(value) {
  if (value == null) return undefined;
  const v = String(value).trim().toLowerCase();
  if (!v) return undefined;
  if (v === 'none' || v === 'transparent') return null;
  if (NAMED[v]) return NAMED[v];
  let m = /^#([0-9a-f]{3,8})$/.exec(v);
  if (m) {
    const h = m[1];
    if (h.length === 3 || h.length === 4) return `#${h[0]}${h[0]}${h[1]}${h[1]}${h[2]}${h[2]}`;
    if (h.length === 6 || h.length === 8) return `#${h.slice(0, 6)}`;
    return undefined;
  }
  m = /^rgba?\(([^)]*)\)$/.exec(v);
  if (m) {
    const parts = m[1].split(/[\s,/]+/).filter(Boolean).slice(0, 3);
    if (parts.length < 3) return undefined;
    const n = parts.map((p) => (p.endsWith('%') ? (parseFloat(p) / 100) * 255 : parseFloat(p)));
    if (n.some((x) => !Number.isFinite(x))) return undefined;
    return `#${hex2(n[0])}${hex2(n[1])}${hex2(n[2])}`;
  }
  return undefined;
}

// AutoCAD colour index (ACI) → '#rrggbb'. 1–9 as the shop's table; 10–249 from the standard hue wheel
// (24 hues of 15°, five brightness steps, every second one half saturated); 250–255 greys.
const ACI_FIXED = { 1: '#ff0000', 2: '#ffff00', 3: '#00ff00', 4: '#00ffff', 5: '#0000ff', 6: '#ff00ff', 7: '#000000', 8: '#808080', 9: '#c0c0c0' };
const ACI_GREYS = ['#333333', '#505050', '#696969', '#828282', '#bebebe', '#ffffff'];
function aciHex(i) {
  i = Math.abs(Math.round(i));
  if (ACI_FIXED[i]) return ACI_FIXED[i];
  if (i >= 250 && i <= 255) return ACI_GREYS[i - 250];
  if (i < 10 || i > 249) return '#000000';
  const h = Math.floor((i - 10) / 10) * 15;
  const step = (i - 10) % 10;
  const v = [1, 1, 0.8, 0.8, 0.6, 0.6, 0.5, 0.5, 0.3, 0.3][step];
  const s = step % 2 ? 0.5 : 1;
  const f = (n) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return rgbHex(f(5), f(3), f(1));
}

// ---- paths ----

/**
 * A path cleaned for output: subpaths that draw nothing are dropped, and a fill-only shape has each subpath
 * closed (a fill closes it anyway). Returns { d, closed, segs } or null when nothing is left.
 */
function cleanPath(d, closeAll) {
  const out = [];
  let sub = [];
  let segs = 0;
  let closed = true;
  const flush = () => {
    const draws = sub.some((c) => c[0] === 'L' || c[0] === 'C');
    if (draws) {
      if (closeAll && sub[sub.length - 1][0] !== 'Z') sub.push(['Z']);
      if (sub[sub.length - 1][0] !== 'Z') closed = false;
      for (const c of sub) {
        if (c[0] !== 'M' && c[0] !== 'Z') segs++;
        out.push(c);
      }
    }
    sub = [];
  };
  for (const c of d) {
    for (let i = 1; i < c.length; i++) if (!Number.isFinite(c[i])) return null;
    if (c[0] === 'M') {
      flush();
      sub.push(c);
    } else if (c[0] === 'Z') {
      if (sub.length && sub[sub.length - 1][0] !== 'Z') sub.push(c);
    } else if (sub.length) {
      if (sub[sub.length - 1][0] === 'Z') {
        // drawing on after a Z starts again at the subpath's start
        const start = sub[0];
        flush();
        sub.push(['M', start[1], start[2]]);
      }
      sub.push(c);
    }
  }
  flush();
  return out.length ? { d: out, closed, segs } : null;
}

/** The box around commands: exact for Béziers (their turning points, not their control points). */
function extendBox(box, d) {
  let x = 0;
  let y = 0;
  const add = (px, py) => {
    if (px < box.minX) box.minX = px;
    if (px > box.maxX) box.maxX = px;
    if (py < box.minY) box.minY = py;
    if (py > box.maxY) box.maxY = py;
  };
  for (const c of d) {
    if (c[0] === 'M' || c[0] === 'L') {
      x = c[1];
      y = c[2];
      add(x, y);
    } else if (c[0] === 'C') {
      add(c[5], c[6]);
      for (const t of bezierTurns(x, c[1], c[3], c[5])) add(bez(x, c[1], c[3], c[5], t), bez(y, c[2], c[4], c[6], t));
      for (const t of bezierTurns(y, c[2], c[4], c[6])) add(bez(x, c[1], c[3], c[5], t), bez(y, c[2], c[4], c[6], t));
      x = c[5];
      y = c[6];
    }
  }
}
function bez(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
}
/** Where (0 < t < 1) a cubic turns along one axis. */
function bezierTurns(p0, p1, p2, p3) {
  const a = 3 * (-p0 + 3 * p1 - 3 * p2 + p3);
  const b = 6 * (p0 - 2 * p1 + p2);
  const c = 3 * (p1 - p0);
  const out = [];
  if (Math.abs(a) < 1e-12) {
    if (Math.abs(b) > 1e-12) out.push(-c / b);
  } else {
    const disc = b * b - 4 * a * c;
    if (disc >= 0) {
      const s = Math.sqrt(disc);
      out.push((-b + s) / (2 * a), (-b - s) / (2 * a));
    }
  }
  return out.filter((t) => t > 0 && t < 1);
}

/** The box (mm) around all items' drawings: { minX, minY, maxX, maxY, width, height }, or null when empty. */
function bbox(items) {
  const box = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const it of items || []) extendBox(box, it.d || []);
  if (!Number.isFinite(box.minX)) return null;
  return { ...box, width: box.maxX - box.minX, height: box.maxY - box.minY };
}

/** Commands → an SVG path string with 3 decimals. */
function toSvgPath(d) {
  const f = (n) => {
    const v = Math.round(n * 1000) / 1000;
    return String(v === 0 ? 0 : v);
  };
  const parts = [];
  for (const c of d || []) {
    if (c[0] === 'Z') parts.push('Z');
    else parts.push(c[0] + c.slice(1).map(f).join(' '));
  }
  return parts.join('');
}

/** Lengths in a path after rounding to 0.0001 mm (keeps the JSON small, no -0). */
function roundPath(d) {
  const r = (n) => {
    const v = Math.round(n * 10000) / 10000;
    return v === 0 ? 0 : v;
  };
  return d.map((c) => (c.length === 1 ? c : [c[0], ...c.slice(1).map(r)]));
}

// Arabic, Hebrew, Syriac, Thaana… and their presentation forms: text written right to left.
const RTL = /[֐-ࣿיִ-﷿ﹰ-﻿]/;
const isRtl = (s) => RTL.test(s);

/** Where the readers put what they find (paths and texts already in output space). */
class Out {
  constructor(ctx) {
    this.ctx = ctx;
    this.items = [];
    this.texts = [];
  }
  /** One drawn path. Nothing is kept when it is invisible (no stroke, no fill) or the segment limit is reached. */
  addItem(d, { stroke = null, fill = null, strokeWidth = null, layer = null } = {}) {
    if (this.ctx.full || (stroke == null && fill == null)) return;
    const p = cleanPath(d, fill != null && stroke == null);
    if (!p || !this.ctx.addSegments(p.segs)) return;
    this.items.push({
      id: '', d: p.d, stroke: stroke ?? null, fill: fill ?? null,
      strokeWidth: strokeWidth > 0 && Number.isFinite(strokeWidth) ? strokeWidth : null,
      layer: layer ?? null, closed: p.closed,
    });
  }
  /** One text that is not outlined. */
  addText(t) {
    const text = String(t.text || '');
    if (!text.trim() || !Number.isFinite(t.x) || !Number.isFinite(t.y)) return;
    this.texts.push({
      id: '', text, x: t.x, y: t.y, size: Number.isFinite(t.size) ? t.size : null, font: t.font || null,
      fill: t.fill ?? null, stroke: t.stroke ?? null, anchor: t.anchor || 'start', rtl: Boolean(t.rtl) || isRtl(text), layer: t.layer ?? null,
      rotate: Number.isFinite(t.rotate) && Math.abs(t.rotate) > 1e-6 ? t.rotate : 0,
    });
  }
}

module.exports = {
  Out, MM_PER_PT, MM_PER_PX, vectorError, Ctx, IDENT, mul, translate, scale, rotate, apply, scaleOf, transformPath,
  arcCubics, endpointArc, ellipsePath, cssColor, rgbHex, grayHex, cmykHex, aciHex, cleanPath, extendBox, bbox,
  toSvgPath, roundPath, isRtl,
};
