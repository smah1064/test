'use strict';

// DXF (ASCII) → vector model (src/vector-read.js, issue #352). Reads the HEADER units, the LAYER and STYLE
// tables, BLOCKS and ENTITIES. Arcs, circles, ellipses, bulges and splines become cubic Béziers in mm.
// DXF y points up: at the end everything is flipped to y down, with the top-left of the drawing at 0,0.

const G = require('./vector-geom');

// $INSUNITS → mm per drawing unit (0 / missing: guessed as mm)
const UNITS = { 1: 25.4, 2: 304.8, 3: 1609344, 4: 1, 5: 10, 6: 1000, 7: 1e6, 8: 0.0000254, 9: 0.0254, 10: 914.4, 11: 1e-7, 12: 1e-6, 13: 0.001, 14: 100, 15: 10000, 16: 100000 };

// Entities read as nothing, quietly (they draw nothing on a cut sheet).
const QUIET = new Set(['POINT', 'VIEWPORT', 'SEQEND', 'VERTEX', 'ATTDEF', 'OLE2FRAME', 'OLEFRAME', 'XLINE', 'RAY', 'LIGHT', 'SUN']);

/** One record: { type, g: [[code, value], …] }. */
const get = (o, code, d) => {
  for (const p of o.g) if (p[0] === code) return p[1];
  return d;
};
const num = (o, code, d = 0) => {
  const v = get(o, code);
  if (v === undefined) return d;
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : d;
};
const trueColor = (v) => `#${(Number(v) & 0xffffff).toString(16).padStart(6, '0')}`;

/** The file's (code, value) pairs → records split at each code 0. */
function records(text, ctx) {
  const lines = text.split(/\r\n|\r|\n/);
  const recs = [];
  let cur = null;
  for (let i = 0; i + 1 < lines.length; i += 2) {
    ctx.tick();
    const code = parseInt(lines[i], 10);
    if (!Number.isFinite(code)) {
      if (!recs.length) throw G.vectorError('vectorUnreadable', 'not a DXF file');
      break; // a broken tail: keep what was read
    }
    let value = lines[i + 1];
    value = code === 1 || code === 3 ? value.trimEnd() : value.trim();
    if (code === 0) {
      cur = { type: value, g: [] };
      recs.push(cur);
    } else if (cur) cur.g.push([code, value]);
  }
  return recs;
}

// ---- text ----

/** %%d %%p %%c %%u … and \U+XXXX in TEXT. */
function plainText(s) {
  return String(s)
    .replace(/\\U\+([0-9a-fA-F]{4})/g, (m, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/%%([dpcuoDPCUO%]|\d{3})/g, (m, c) => {
      const k = c.toLowerCase();
      if (k === 'd') return '°';
      if (k === 'p') return '±';
      if (k === 'c') return '⌀';
      if (k === '%') return '%';
      if (/^\d{3}$/.test(c)) return String.fromCharCode(Number(c));
      return '';
    });
}
/** MTEXT without its formatting codes (\P new line, \f…; fonts, \H…; heights, {groups}, \S stacks …). */
function mtextPlain(s) {
  s = plainText(s);
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '{' || c === '}') continue;
    if (c !== '\\') {
      out += c;
      continue;
    }
    const n = s[i + 1];
    if (n === undefined) break;
    if (n === 'P' || n === 'n') {
      out += '\n';
      i++;
    } else if (n === '~') {
      out += ' ';
      i++;
    } else if (n === '\\' || n === '{' || n === '}') {
      out += n;
      i++;
    } else if ('LlOoKkNX'.includes(n)) {
      i++;
    } else if (n === 'S') {
      const e = s.indexOf(';', i + 2);
      out += s.slice(i + 2, e < 0 ? s.length : e).replace(/[\^#]/g, '/');
      i = e < 0 ? s.length : e;
    } else {
      // \f…; \F…; \H…; \W…; \Q…; \T…; \A…; \C…; \c…; \p…; and anything else with a value up to ';'
      const e = s.indexOf(';', i + 2);
      i = e < 0 ? i + 1 : e;
    }
  }
  return out;
}

// ---- splines ----

/** The B-spline's point at the blossom (t1 … tp) on span k (de Boor's algorithm with one t per level). */
function blossom(P, U, p, k, ts) {
  const d = [];
  for (let j = 0; j <= p; j++) d[j] = P[k - p + j];
  for (let r = 1; r <= p; r++) {
    for (let j = p; j >= r; j--) {
      const i = k - p + j;
      const den = U[i + p - r + 1] - U[i];
      const a = den === 0 ? 0 : (ts[r - 1] - U[i]) / den;
      const A = d[j - 1];
      const B = d[j];
      d[j] = A.map((v, n) => (1 - a) * v + a * B[n]);
    }
  }
  return d[p];
}

function splinePath(o, tolLocal, ctx) {
  const p = Math.round(num(o, 71, 3));
  const flags = num(o, 70, 0);
  const knots = [];
  const weights = [];
  const ctrl = [];
  const fit = [];
  for (const [c, v] of o.g) {
    const n = parseFloat(v);
    if (c === 40) knots.push(n);
    else if (c === 41) weights.push(n);
    else if (c === 10) ctrl.push([n, 0]);
    else if (c === 20 && ctrl.length) ctrl[ctrl.length - 1][1] = n;
    else if (c === 11) fit.push([n, 0]);
    else if (c === 21 && fit.length) fit[fit.length - 1][1] = n;
  }
  const closed = Boolean(flags & 1);
  let d = null;
  if (p >= 1 && p <= 25 && ctrl.length >= p + 1) {
    const n = ctrl.length - 1;
    let U = knots;
    const ok = U.length === n + p + 2 && U.every((u, i) => Number.isFinite(u) && (i === 0 || u >= U[i - 1])) && U[n + 1] > U[p];
    if (!ok) {
      // a clamped uniform knot vector
      U = [];
      for (let i = 0; i <= n + p + 1; i++) U.push(i <= p ? 0 : i > n ? 1 : (i - p) / (n - p + 1));
    }
    const rational = weights.length === ctrl.length && weights.some((w) => Math.abs(w - 1) > 1e-9);
    if (!rational && p <= 3) {
      // exact: each knot span as one Bézier (control points by blossoming), raised to cubic
      d = [];
      for (let k = p; k <= n; k++) {
        ctx.tick();
        const a = U[k];
        const b = U[k + 1];
        if (!(b > a)) continue;
        const cp = [];
        for (let j = 0; j <= p; j++) cp.push(blossom(ctrl, U, p, k, [...Array(p - j).fill(a), ...Array(j).fill(b)]));
        if (!d.length) d.push(['M', cp[0][0], cp[0][1]]);
        if (p === 1) d.push(['L', cp[1][0], cp[1][1]]);
        else if (p === 2) {
          const [q0, q1, q2] = cp;
          d.push(['C', q0[0] + (2 / 3) * (q1[0] - q0[0]), q0[1] + (2 / 3) * (q1[1] - q0[1]), q2[0] + (2 / 3) * (q1[0] - q2[0]), q2[1] + (2 / 3) * (q1[1] - q2[1]), q2[0], q2[1]]);
        } else d.push(['C', cp[1][0], cp[1][1], cp[2][0], cp[2][1], cp[3][0], cp[3][1]]);
      }
    } else {
      // rational or higher degree: points along the curve, close enough (tolerance 0.05 mm)
      const W = ctrl.map((c, i) => {
        const w = rational ? weights[i] : 1;
        return [c[0] * w, c[1] * w, w];
      });
      const at = (u) => {
        let k = p;
        while (k < n && U[k + 1] <= u) k++;
        const h = blossom(W, U, p, k, Array(p).fill(u));
        return [h[0] / h[2], h[1] / h[2]];
      };
      const u0 = U[p];
      const u1 = U[n + 1];
      d = [['M', ...at(u0)]];
      const steps = Math.max(8, (n - p + 1) * 4);
      let budget = 20000;
      const split = (ua, pa, ub, pb, depth) => {
        ctx.tick();
        const um = (ua + ub) / 2;
        const pm = at(um);
        const dx = pb[0] - pa[0];
        const dy = pb[1] - pa[1];
        const len = Math.hypot(dx, dy);
        const dev = len ? Math.abs(dx * (pa[1] - pm[1]) - dy * (pa[0] - pm[0])) / len : Math.hypot(pm[0] - pa[0], pm[1] - pa[1]);
        if (depth < 12 && budget-- > 0 && dev > tolLocal) {
          split(ua, pa, um, pm, depth + 1);
          split(um, pm, ub, pb, depth + 1);
        } else d.push(['L', pb[0], pb[1]]);
      };
      let ua = u0;
      let pa = at(u0);
      for (let s = 1; s <= steps; s++) {
        const ub = s === steps ? u1 - 1e-12 * (u1 - u0) : u0 + ((u1 - u0) * s) / steps;
        const pb = at(ub);
        split(ua, pa, ub, pb, 0);
        ua = ub;
        pa = pb;
      }
    }
  } else if (fit.length >= 2) {
    // only fit points: a smooth curve through them (Catmull-Rom as Béziers)
    const F = fit;
    const m = F.length;
    const P = (i) => (closed ? F[(i + m) % m] : F[Math.max(0, Math.min(m - 1, i))]);
    d = [['M', F[0][0], F[0][1]]];
    const last = closed ? m : m - 1;
    for (let i = 0; i < last; i++) {
      const p0 = P(i - 1);
      const p1 = P(i);
      const p2 = P(i + 1);
      const p3 = P(i + 2);
      d.push(['C', p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]]);
    }
  }
  if (!d || d.length < 2) return null;
  if (closed) d.push(['Z']);
  return d;
}

// ---- polylines ----

/** Vertices [{x, y, b}] (b: bulge to the next one) → a path. */
function polyPath(v, closed) {
  if (v.length < 2 && !(v.length === 1 && closed)) return null;
  const d = [['M', v[0].x, v[0].y]];
  const segs = closed ? v.length : v.length - 1;
  for (let i = 0; i < segs; i++) {
    const a = v[i];
    const b = v[(i + 1) % v.length];
    if (a.b && Number.isFinite(a.b) && (a.x !== b.x || a.y !== b.y)) {
      const theta = 4 * Math.atan(Math.abs(a.b));
      const chord = Math.hypot(b.x - a.x, b.y - a.y);
      const r = chord / (2 * Math.sin(theta / 2));
      const arc = G.endpointArc(a.x, a.y, r, r, 0, theta > Math.PI ? 1 : 0, a.b > 0 ? 1 : 0, b.x, b.y);
      if (arc) for (const q of arc) d.push(['C', ...q]);
      else d.push(['L', b.x, b.y]);
    } else d.push(['L', b.x, b.y]);
  }
  if (closed) d.push(['Z']);
  return d;
}

function readDxf(buf, ctx) {
  if (buf.subarray(0, 22).toString('latin1').startsWith('AutoCAD Binary DXF')) {
    throw G.vectorError('dxfBinary', 'binary DXF is not supported: save it as ASCII DXF');
  }
  let text = buf.toString('utf8');
  if (text.includes('�')) text = buf.toString('latin1'); // older DXF: a Windows code page
  const recs = records(text, ctx);

  // sections
  const header = new Map();
  const layers = new Map();
  const styles = new Map();
  const blocks = new Map();
  let entities = [];
  let section = null;
  let block = null;
  for (let i = 0; i < recs.length; i++) {
    ctx.tick();
    const r = recs[i];
    if (r.type === 'SECTION') {
      section = get(r, 2, '');
      if (section === 'HEADER') {
        let name = null;
        for (const [c, v] of r.g) {
          if (c === 9) name = v;
          else if (name && !header.has(name)) header.set(name, v);
        }
      }
      continue;
    }
    if (r.type === 'ENDSEC') {
      section = null;
      continue;
    }
    if (r.type === 'EOF') break;
    if (section === 'TABLES') {
      if (r.type === 'LAYER') {
        const aci = num(r, 62, 7);
        const tc = get(r, 420);
        layers.set(get(r, 2, ''), {
          color: tc !== undefined ? trueColor(tc) : G.aciHex(aci),
          hidden: aci < 0 || (num(r, 70, 0) & 1) === 1,
          lineweight: num(r, 370, -3),
        });
      } else if (r.type === 'STYLE') {
        const font = String(get(r, 3, '') || '').replace(/\.(ttf|otf|shx|ttc)$/i, '');
        styles.set(get(r, 2, ''), font || null);
      }
    } else if (section === 'BLOCKS') {
      if (r.type === 'BLOCK') {
        block = { name: get(r, 2, ''), base: [num(r, 10), num(r, 20)], xref: (num(r, 70, 0) & 4) === 4, ents: [] };
        blocks.set(block.name, block);
      } else if (r.type === 'ENDBLK') block = null;
      else if (block) block.ents.push(r);
    } else if (section === 'ENTITIES') entities.push(r);
  }
  if (!entities.length && !blocks.size && !recs.some((r) => r.type === 'SECTION')) {
    throw G.vectorError('vectorUnreadable', 'not a DXF file');
  }

  const unitsCode = Number(header.get('$INSUNITS') || 0);
  const unitsKnown = Boolean(UNITS[unitsCode]);
  const mm = UNITS[unitsCode] || 1;
  if (!unitsKnown) ctx.warn('unitsGuessed', { unit: 'mm' });

  const out = new G.Out(ctx);
  const hiddenLayers = new Set();

  const draw = (list, M, inh, depth) => {
    for (let i = 0; i < list.length; i++) {
      ctx.tick();
      if (ctx.full) return;
      const o = list[i];
      const type = o.type;
      let layerName = get(o, 8, '0');
      if (inh && layerName === '0') layerName = inh.layer; // a block's layer-0 entities take the INSERT's layer
      const layer = layers.get(layerName);
      if (layer && layer.hidden) {
        hiddenLayers.add(layerName);
        continue;
      }
      if (num(o, 60, 0) === 1) continue; // invisible
      // colour: true colour, else ACI (256 BYLAYER, 0 BYBLOCK)
      const tc = get(o, 420);
      const aci = num(o, 62, 256);
      let color;
      if (tc !== undefined) color = trueColor(tc);
      else if (aci === 256) color = layer ? layer.color : '#000000';
      else if (aci === 0) color = inh ? inh.color : '#000000';
      else color = G.aciHex(aci);
      let lw = num(o, 370, -1);
      if (lw === -1 && layer) lw = layer.lineweight;
      else if (lw === -2 && inh) lw = inh.lineweight;
      const strokeWidth = lw > 0 ? lw / 100 : null; // hundredths of a mm, whatever the units
      const mirrored = num(o, 230, 1) < 0; // OCS seen from below: x mirrored
      const Mo = mirrored ? G.mul(M, [-1, 0, 0, 1, 0, 0]) : M;
      const style = { stroke: color, fill: null, strokeWidth, layer: layerName };
      const add = (d, m = Mo, st = style) => {
        if (d) out.addItem(G.transformPath(d, m), st);
      };
      const addText = (str, x, y, h, rotDeg, anchor, styleName, m = Mo) => {
        const [px, py] = G.apply(m, x, y);
        const dir = G.apply(m, Math.cos((rotDeg * Math.PI) / 180), Math.sin((rotDeg * Math.PI) / 180));
        const o0 = G.apply(m, 0, 0);
        out.addText({
          text: str, x: px, y: py, size: h * G.scaleOf(m), font: styles.get(styleName) || styleName || null,
          fill: color, stroke: null, anchor, layer: layerName,
          rotate: (Math.atan2(-(dir[1] - o0[1]), dir[0] - o0[0]) * 180) / Math.PI, // y down: clockwise
        });
      };
      switch (type) {
        case 'LINE':
          add([['M', num(o, 10), num(o, 20)], ['L', num(o, 11), num(o, 21)]], M);
          break;
        case 'LWPOLYLINE': {
          const v = [];
          for (const [c, val] of o.g) {
            if (c === 10) v.push({ x: parseFloat(val) || 0, y: 0, b: 0 });
            else if (c === 20 && v.length) v[v.length - 1].y = parseFloat(val) || 0;
            else if (c === 42 && v.length) v[v.length - 1].b = parseFloat(val) || 0;
          }
          add(polyPath(v, (num(o, 70, 0) & 1) === 1));
          break;
        }
        case 'POLYLINE': {
          const flags = num(o, 70, 0);
          const v = [];
          let j = i + 1;
          for (; j < list.length && list[j].type === 'VERTEX'; j++) {
            const vf = num(list[j], 70, 0);
            if (vf & 16) continue; // a spline frame's control point
            v.push({ x: num(list[j], 10), y: num(list[j], 20), b: num(list[j], 42) });
          }
          if (j < list.length && list[j].type === 'SEQEND') j++;
          i = j - 1;
          if (flags & (16 | 64)) ctx.count('unsupportedEntity', { type: flags & 64 ? 'POLYFACE' : 'POLYMESH' });
          else add(polyPath(v, (flags & 1) === 1), flags & 8 ? M : Mo);
          break;
        }
        case 'CIRCLE': {
          const r = num(o, 40);
          if (r > 0) add(G.ellipsePath(num(o, 10), num(o, 20), r, r));
          break;
        }
        case 'ARC': {
          const r = num(o, 40);
          const a0 = num(o, 50);
          let a1 = num(o, 51, 360);
          while (a1 <= a0) a1 += 360;
          if (r > 0) {
            const cx = num(o, 10);
            const cy = num(o, 20);
            const t0 = (a0 * Math.PI) / 180;
            const segs = G.arcCubics(cx, cy, r, r, 0, t0, ((a1 - a0) * Math.PI) / 180);
            add([['M', cx + r * Math.cos(t0), cy + r * Math.sin(t0)], ...segs.map((q) => ['C', ...q])]);
          }
          break;
        }
        case 'ELLIPSE': {
          const cx = num(o, 10);
          const cy = num(o, 20);
          let mx = num(o, 11);
          let my = num(o, 21);
          const ratio = num(o, 40, 1);
          const rx = Math.hypot(mx, my);
          if (!(rx > 0) || !(ratio > 0)) break;
          let t0 = num(o, 41, 0);
          let t1 = num(o, 42, 2 * Math.PI);
          while (t1 <= t0) t1 += 2 * Math.PI;
          const full = Math.abs(t1 - t0 - 2 * Math.PI) < 1e-6;
          let EM = M;
          if (num(o, 230, 1) < 0) {
            // an ELLIPSE's points are in world coordinates, but its parameter runs the other way when seen from below
            mx = -mx;
            EM = G.mul(M, [-1, 0, 0, 1, 2 * cx, 0]);
          }
          const phi = Math.atan2(my, mx);
          if (full) add(G.ellipsePath(cx, cy, rx, rx * ratio, phi), EM);
          else {
            const segs = G.arcCubics(cx, cy, rx, rx * ratio, phi, t0, t1 - t0);
            const c = Math.cos(phi);
            const s = Math.sin(phi);
            const x0 = rx * Math.cos(t0);
            const y0 = rx * ratio * Math.sin(t0);
            add([['M', cx + x0 * c - y0 * s, cy + x0 * s + y0 * c], ...segs.map((q) => ['C', ...q])], EM);
          }
          break;
        }
        case 'SPLINE':
          add(splinePath(o, 0.05 / Math.max(1e-9, G.scaleOf(M)), ctx), M);
          break;
        case 'SOLID':
        case 'TRACE': {
          const p = [[num(o, 10), num(o, 20)], [num(o, 11), num(o, 21)], [num(o, 13, num(o, 12)), num(o, 23, num(o, 22))], [num(o, 12), num(o, 22)]];
          add([['M', ...p[0]], ['L', ...p[1]], ['L', ...p[2]], ['L', ...p[3]], ['Z']], Mo, { ...style, stroke: null, fill: color });
          break;
        }
        case 'TEXT':
        case 'ATTRIB': {
          if (type === 'ATTRIB' && num(o, 70, 0) & 1) break; // an invisible attribute
          const h = num(o, 72, 0);
          const v = num(o, 73, 0);
          const useSecond = (h || v) && get(o, 11) !== undefined;
          const x = useSecond ? num(o, 11) : num(o, 10);
          const y = useSecond ? num(o, 21) : num(o, 20);
          const anchor = h === 1 || h === 4 ? 'middle' : h === 2 ? 'end' : 'start';
          addText(plainText(get(o, 1, '')), x, y, num(o, 40, 2.5), num(o, 50, 0), anchor, get(o, 7, 'STANDARD'));
          break;
        }
        case 'MTEXT': {
          let raw = '';
          for (const [c, val] of o.g) if (c === 3) raw += val;
          raw += get(o, 1, '');
          const att = num(o, 71, 1);
          const anchor = [2, 5, 8].includes(att) ? 'middle' : [3, 6, 9].includes(att) ? 'end' : 'start';
          let rot = (num(o, 50, 0) * 180) / Math.PI;
          if (get(o, 11) !== undefined) rot = (Math.atan2(num(o, 21), num(o, 11)) * 180) / Math.PI;
          addText(mtextPlain(raw), num(o, 10), num(o, 20), num(o, 40, 2.5), rot, anchor, get(o, 7, 'STANDARD'), M);
          break;
        }
        case 'INSERT': {
          const b = blocks.get(get(o, 2, ''));
          if (!b || b.xref) break;
          if (depth >= 10) {
            ctx.warn('blocksTooDeep');
            break;
          }
          const sx = num(o, 41, 1);
          const sy = num(o, 42, 1);
          const rot = num(o, 50, 0);
          const cols = Math.max(1, Math.round(num(o, 70, 1)));
          const rows = Math.max(1, Math.round(num(o, 71, 1)));
          if (cols * rows > 10000) {
            ctx.warn('tooManyCopies');
            break;
          }
          const inh2 = { layer: layerName, color, lineweight: lw };
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              let BM = G.mul(Mo, G.translate(num(o, 10), num(o, 20)));
              BM = G.mul(BM, G.rotate(rot));
              BM = G.mul(BM, G.translate(c * num(o, 44, 0), r * num(o, 45, 0)));
              BM = G.mul(BM, G.scale(sx, sy));
              BM = G.mul(BM, G.translate(-b.base[0], -b.base[1]));
              draw(b.ents, BM, inh2, depth + 1);
            }
          }
          break;
        }
        case 'IMAGE':
          ctx.count('images');
          break;
        default:
          if (!QUIET.has(type)) ctx.count('unsupportedEntity', { type });
      }
    }
  };
  draw(entities, G.scale(mm), null, 0);
  if (hiddenLayers.size) ctx.warn('hiddenLayers', { names: [...hiddenLayers].slice(0, 50) });

  // y up → y down, the top-left of the drawing at 0,0
  const box = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const it of out.items) G.extendBox(box, it.d);
  for (const t of out.texts) G.extendBox(box, [['M', t.x, t.y]]);
  if (!Number.isFinite(box.minX)) return { format: 'dxf', unitsKnown, width: 0, height: 0, items: [], texts: [] };
  const flip = [1, 0, 0, -1, -box.minX, box.maxY];
  for (const it of out.items) it.d = G.transformPath(it.d, flip);
  for (const t of out.texts) [t.x, t.y] = G.apply(flip, t.x, t.y);
  return { format: 'dxf', unitsKnown, width: box.maxX - box.minX, height: box.maxY - box.minY, items: out.items, texts: out.texts };
}

module.exports = { readDxf, mtextPlain };
