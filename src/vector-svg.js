'use strict';

// SVG → vector model (src/vector-read.js, issue #352). A small XML reader of our own (no package): elements,
// attributes, text, CDATA and comments. Scripts, <foreignObject>, event attributes and links to other files are
// never followed or run. Shapes become absolute M/L/C/Z paths in mm, y down, origin at the top-left of the SVG.

const G = require('./vector-geom');

// ---- the XML reader ----

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
function decodeEntities(s) {
  if (s.indexOf('&') < 0) return s;
  return s.replace(/&(#[xX][0-9a-fA-F]{1,6}|#[0-9]{1,7}|[A-Za-z]{2,8});/g, (m, e) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : '';
    }
    return ENT[e] ?? m; // other named entities (DOCTYPE ones) are left as they are: never expanded
  });
}

// Elements whose text we keep (everything else's text is only whitespace or not drawn).
const TEXT_PARENTS = new Set(['text', 'tspan', 'textPath', 'style']);
const MAX_DEPTH = 256;

/** The element tree: { name, local, attrs, children, parent } and text nodes { text }. */
function parseXml(src, ctx) {
  const root = { name: '#root', local: '#root', attrs: Object.create(null), children: [], parent: null };
  const stack = [root];
  const n = src.length;
  let i = 0;
  let illustrator = false;
  const top = () => stack[stack.length - 1];
  const addText = (t) => {
    if (TEXT_PARENTS.has(top().local)) top().children.push({ text: t });
  };
  while (i < n) {
    ctx.tick();
    const lt = src.indexOf('<', i);
    const end = lt < 0 ? n : lt;
    if (end > i) addText(decodeEntities(src.slice(i, end)));
    if (lt < 0) break;
    if (src.startsWith('<!--', lt)) {
      const e = src.indexOf('-->', lt + 4);
      const body = src.slice(lt + 4, e < 0 ? Math.min(n, lt + 400) : Math.min(e, lt + 400));
      if (/Adobe Illustrator/i.test(body)) illustrator = true;
      i = e < 0 ? n : e + 3;
      continue;
    }
    if (src.startsWith('<![CDATA[', lt)) {
      const e = src.indexOf(']]>', lt + 9);
      addText(src.slice(lt + 9, e < 0 ? n : e));
      i = e < 0 ? n : e + 3;
      continue;
    }
    if (src.startsWith('<?', lt)) {
      const e = src.indexOf('?>', lt + 2);
      i = e < 0 ? n : e + 2;
      continue;
    }
    if (src.startsWith('<!', lt)) {
      // <!DOCTYPE …> with an optional [internal subset]: skipped (its entities are not used)
      let j = lt + 2;
      let depth = 0;
      for (; j < n; j++) {
        const c = src[j];
        if (c === '[') depth++;
        else if (c === ']') depth--;
        else if (c === '>' && depth <= 0) break;
      }
      i = j + 1;
      continue;
    }
    if (src[lt + 1] === '/') {
      const e = src.indexOf('>', lt);
      const name = src.slice(lt + 2, e < 0 ? n : e).trim();
      for (let k = stack.length - 1; k > 0; k--) {
        if (stack[k].name === name) {
          stack.length = k;
          break;
        }
      }
      i = e < 0 ? n : e + 1;
      continue;
    }
    // a start tag: up to the first '>' outside quotes
    let j = lt + 1;
    let q = 0;
    for (; j < n; j++) {
      const c = src.charCodeAt(j);
      if (q) {
        if (c === q) q = 0;
      } else if (c === 34 || c === 39) q = c;
      else if (c === 62) break;
    }
    let body = src.slice(lt + 1, j);
    i = j + 1;
    const selfClosing = body.endsWith('/');
    if (selfClosing) body = body.slice(0, -1);
    const m = /^[^\s/>]+/.exec(body);
    if (!m) continue;
    const name = m[0];
    const node = {
      name,
      local: name.startsWith('svg:') ? name.slice(4) : name,
      attrs: parseAttrs(body.slice(name.length)),
      children: [],
      parent: top(),
    };
    top().children.push(node);
    if (!selfClosing) {
      if (stack.length > MAX_DEPTH) throw G.vectorError('vectorUnreadable', 'SVG nested too deeply');
      stack.push(node);
    }
  }
  return { root, illustrator };
}

function parseAttrs(s) {
  const attrs = Object.create(null);
  const re = /([^\s=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"']+)))?/g;
  let m;
  while ((m = re.exec(s))) {
    const name = m[1];
    if (/^on/i.test(name)) continue; // event attributes: never kept
    attrs[name] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? '');
  }
  return attrs;
}

// ---- CSS: <style> rules with simple selectors (.class, #id, tag), as Illustrator writes them ----

function parseDecls(s) {
  const out = Object.create(null);
  for (const part of String(s || '').split(';')) {
    const k = part.indexOf(':');
    if (k < 0) continue;
    const name = part.slice(0, k).trim().toLowerCase();
    const value = part.slice(k + 1).replace(/!important/i, '').trim();
    if (name) out[name] = value;
  }
  return out;
}
function stripCssComments(s) {
  let out = '';
  let i = 0;
  for (;;) {
    const a = s.indexOf('/*', i);
    if (a < 0) return out + s.slice(i);
    out += s.slice(i, a);
    const b = s.indexOf('*/', a + 2);
    if (b < 0) return out;
    i = b + 2;
  }
}
function parseCss(text, rules) {
  const blocks = stripCssComments(text).split('}');
  for (const block of blocks) {
    const k = block.indexOf('{');
    if (k < 0) continue;
    const decls = parseDecls(block.slice(k + 1));
    for (const raw of block.slice(0, k).split(',')) {
      const sel = raw.trim();
      let m;
      if ((m = /^\.([\w-]+)$/.exec(sel))) rules.push({ type: 'class', v: m[1], spec: 2, order: rules.length, decls });
      else if ((m = /^#([\w-]+)$/.exec(sel))) rules.push({ type: 'id', v: m[1], spec: 3, order: rules.length, decls });
      else if ((m = /^([a-zA-Z][\w-]*)$/.exec(sel))) rules.push({ type: 'tag', v: m[1], spec: 1, order: rules.length, decls });
      else if ((m = /^([a-zA-Z][\w-]*)\.([\w-]+)$/.exec(sel))) rules.push({ type: 'tagclass', v: m[2], tag: m[1], spec: 2.5, order: rules.length, decls });
    }
  }
}

// ---- numbers, lengths, transforms ----

const NUM_RE = /[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g;
const numbers = (s) => (String(s || '').match(NUM_RE) || []).map(Number);

const UNIT_PX = { px: 1, mm: 96 / 25.4, cm: 96 / 2.54, in: 96, pt: 96 / 72, pc: 16 };
/** A length in user units (px); `pct` is what 100% means; null when it is not a length. */
function length(s, fontSize = 16, pct = 0) {
  if (s == null) return null;
  const m = /^([-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?)([a-z%]*)$/i.exec(String(s).trim());
  if (!m) return null;
  const v = Number(m[1]);
  const u = m[2].toLowerCase();
  if (!u) return v;
  if (UNIT_PX[u]) return v * UNIT_PX[u];
  if (u === 'em') return v * fontSize;
  if (u === 'ex') return (v * fontSize) / 2;
  if (u === '%') return (v / 100) * pct;
  return v;
}

function parseTransform(s) {
  let m = G.IDENT;
  const re = /(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g;
  let t;
  while ((t = re.exec(String(s || '')))) {
    const a = numbers(t[2]);
    let k = null;
    switch (t[1]) {
      case 'matrix':
        if (a.length >= 6) k = a.slice(0, 6);
        break;
      case 'translate':
        k = G.translate(a[0] || 0, a[1] || 0);
        break;
      case 'scale':
        k = G.scale(a[0] ?? 1, a[1] ?? a[0] ?? 1);
        break;
      case 'rotate':
        k = G.rotate(a[0] || 0);
        if (a.length >= 3) k = G.mul(G.translate(a[1], a[2]), G.mul(k, G.translate(-a[1], -a[2])));
        break;
      case 'skewX':
        k = [1, 0, Math.tan(((a[0] || 0) * Math.PI) / 180), 1, 0, 0];
        break;
      case 'skewY':
        k = [1, Math.tan(((a[0] || 0) * Math.PI) / 180), 0, 1, 0, 0];
        break;
    }
    if (k) m = G.mul(m, k);
  }
  return m;
}

/** The matrix that fits a viewBox [x, y, w, h] into a w × h viewport (preserveAspectRatio, default xMidYMid meet). */
function viewBoxMatrix(vb, width, height, par) {
  const sx = width / vb[2];
  const sy = height / vb[3];
  const p = String(par || '').trim().split(/\s+/);
  const align = p[0] === 'defer' ? p[1] || 'xMidYMid' : p[0] || 'xMidYMid';
  const slice = (p[0] === 'defer' ? p[2] : p[1]) === 'slice';
  if (align === 'none') return [sx, 0, 0, sy, -vb[0] * sx, -vb[1] * sy];
  const s = slice ? Math.max(sx, sy) : Math.min(sx, sy);
  let tx = -vb[0] * s;
  let ty = -vb[1] * s;
  const ax = /xMid/.test(align) ? 0.5 : /xMax/.test(align) ? 1 : 0;
  const ay = /YMid/.test(align) ? 0.5 : /YMax/.test(align) ? 1 : 0;
  tx += (width - vb[2] * s) * ax;
  ty += (height - vb[3] * s) * ay;
  return [s, 0, 0, s, tx, ty];
}

// ---- path data ----

/** An SVG path's d → absolute M/L/C/Z commands (arcs and quadratics as cubics). Stops at the first error, as browsers do. */
function parsePathData(s, ctx) {
  const out = [];
  const n = s.length;
  let i = 0;
  let cmd = null;
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let lastC = null; // the previous cubic's second control point (for S)
  let lastQ = null; // the previous quadratic's control point (for T)
  let afterZ = false;
  const isDigit = (c) => c >= 48 && c <= 57;
  const skipSep = () => {
    while (i < n) {
      const c = s.charCodeAt(i);
      if (c === 32 || c === 9 || c === 10 || c === 13 || c === 12 || c === 44) i++;
      else break;
    }
  };
  const num = () => {
    skipSep();
    const st = i;
    if (s[i] === '+' || s[i] === '-') i++;
    let digits = false;
    while (i < n && isDigit(s.charCodeAt(i))) {
      i++;
      digits = true;
    }
    if (s[i] === '.') {
      i++;
      while (i < n && isDigit(s.charCodeAt(i))) {
        i++;
        digits = true;
      }
    }
    if (!digits) {
      i = st;
      return null;
    }
    if (s[i] === 'e' || s[i] === 'E') {
      let j = i + 1;
      if (s[j] === '+' || s[j] === '-') j++;
      if (j < n && isDigit(s.charCodeAt(j))) {
        i = j;
        while (i < n && isDigit(s.charCodeAt(i))) i++;
      }
    }
    return Number(s.slice(st, i));
  };
  const flag = () => {
    skipSep();
    const c = s[i];
    if (c === '0' || c === '1') {
      i++;
      return c === '1' ? 1 : 0;
    }
    return null;
  };
  const moveIfNeeded = () => {
    if (afterZ) {
      out.push(['M', cx, cy]);
      afterZ = false;
    }
  };
  for (;;) {
    ctx.tick();
    skipSep();
    if (i >= n) break;
    const ch = s[i];
    if (/[a-zA-Z]/.test(ch)) {
      cmd = ch;
      i++;
      if (ch === 'z' || ch === 'Z') {
        out.push(['Z']);
        cx = sx;
        cy = sy;
        lastC = lastQ = null;
        afterZ = true;
        cmd = null;
        continue;
      }
    } else if (!cmd) break;
    const rel = cmd === cmd.toLowerCase();
    const ox = rel ? cx : 0;
    const oy = rel ? cy : 0;
    const up = cmd.toUpperCase();
    if (up === 'M') {
      const x = num();
      const y = num();
      if (x === null || y === null) break;
      cx = sx = ox + x;
      cy = sy = oy + y;
      out.push(['M', cx, cy]);
      afterZ = false;
      lastC = lastQ = null;
      cmd = rel ? 'l' : 'L'; // further pairs are lines
    } else if (up === 'L' || up === 'H' || up === 'V') {
      let x = cx;
      let y = cy;
      if (up === 'L') {
        const a = num();
        const b = num();
        if (a === null || b === null) break;
        x = ox + a;
        y = oy + b;
      } else {
        const a = num();
        if (a === null) break;
        if (up === 'H') x = ox + a;
        else y = oy + a;
      }
      moveIfNeeded();
      out.push(['L', x, y]);
      cx = x;
      cy = y;
      lastC = lastQ = null;
    } else if (up === 'C' || up === 'S') {
      let x1;
      let y1;
      if (up === 'C') {
        const a = num();
        const b = num();
        if (a === null || b === null) break;
        x1 = ox + a;
        y1 = oy + b;
      } else if (lastC) {
        x1 = 2 * cx - lastC[0];
        y1 = 2 * cy - lastC[1];
      } else {
        x1 = cx;
        y1 = cy;
      }
      const c2 = num();
      const d2 = num();
      const e = num();
      const f = num();
      if (c2 === null || d2 === null || e === null || f === null) break;
      const x2 = ox + c2;
      const y2 = oy + d2;
      moveIfNeeded();
      out.push(['C', x1, y1, x2, y2, ox + e, oy + f]);
      lastC = [x2, y2];
      lastQ = null;
      cx = ox + e;
      cy = oy + f;
    } else if (up === 'Q' || up === 'T') {
      let qx;
      let qy;
      if (up === 'Q') {
        const a = num();
        const b = num();
        if (a === null || b === null) break;
        qx = ox + a;
        qy = oy + b;
      } else if (lastQ) {
        qx = 2 * cx - lastQ[0];
        qy = 2 * cy - lastQ[1];
      } else {
        qx = cx;
        qy = cy;
      }
      const e = num();
      const f = num();
      if (e === null || f === null) break;
      const x = ox + e;
      const y = oy + f;
      moveIfNeeded();
      out.push(['C', cx + (2 / 3) * (qx - cx), cy + (2 / 3) * (qy - cy), x + (2 / 3) * (qx - x), y + (2 / 3) * (qy - y), x, y]);
      lastQ = [qx, qy];
      lastC = null;
      cx = x;
      cy = y;
    } else if (up === 'A') {
      const rx = num();
      const ry = num();
      const rot = num();
      const large = flag();
      const sweep = flag();
      const e = num();
      const f = num();
      if ([rx, ry, rot, large, sweep, e, f].some((v) => v === null)) break;
      const x = ox + e;
      const y = oy + f;
      moveIfNeeded();
      const segs = G.endpointArc(cx, cy, rx, ry, rot, large, sweep, x, y);
      if (segs === null) out.push(['L', x, y]);
      else for (const q of segs) out.push(['C', ...q]);
      cx = x;
      cy = y;
      lastC = lastQ = null;
    } else break;
  }
  return out;
}

// ---- shapes ----

const pointsPath = (s, close) => {
  const a = numbers(s);
  if (a.length < 4) return [];
  const d = [['M', a[0], a[1]]];
  for (let k = 2; k + 1 < a.length; k += 2) d.push(['L', a[k], a[k + 1]]);
  if (close) d.push(['Z']);
  return d;
};

function rectPath(x, y, w, h, rx, ry) {
  if (!(w > 0 && h > 0)) return [];
  if (rx == null && ry == null) rx = ry = 0;
  else if (rx == null) rx = ry;
  else if (ry == null) ry = rx;
  rx = Math.min(Math.max(0, rx), w / 2);
  ry = Math.min(Math.max(0, ry), h / 2);
  if (!rx || !ry) return [['M', x, y], ['L', x + w, y], ['L', x + w, y + h], ['L', x, y + h], ['Z']];
  const corner = (cx, cy, t0) => G.arcCubics(cx, cy, rx, ry, 0, t0, Math.PI / 2).map((q) => ['C', ...q]);
  return [
    ['M', x + rx, y], ['L', x + w - rx, y], ...corner(x + w - rx, y + ry, -Math.PI / 2),
    ['L', x + w, y + h - ry], ...corner(x + w - rx, y + h - ry, 0),
    ['L', x + rx, y + h], ...corner(x + rx, y + h - ry, Math.PI / 2),
    ['L', x, y + ry], ...corner(x + rx, y + ry, Math.PI), ['Z'],
  ];
}

// ---- styles ----

const PROPS = [
  'fill', 'stroke', 'stroke-width', 'display', 'visibility', 'opacity', 'fill-opacity', 'stroke-opacity', 'font-size',
  'font-family', 'text-anchor', 'color', 'direction', 'clip-path', 'mask', 'stop-color', 'vector-effect',
];
const INHERITED = ['fill', 'stroke', 'stroke-width', 'visibility', 'fill-opacity', 'stroke-opacity', 'font-size', 'font-family', 'text-anchor', 'color', 'direction'];
const DEFAULT_STYLE = { fill: 'black', stroke: 'none', 'stroke-width': '1', visibility: 'visible', 'font-size': '16', 'text-anchor': 'start', color: 'black', direction: 'ltr' };

// Not drawn where they stand (only through <use> or a reference) or never drawn.
const SKIP = new Set([
  'defs', 'symbol', 'clipPath', 'mask', 'pattern', 'marker', 'linearGradient', 'radialGradient', 'filter', 'script',
  'style', 'foreignObject', 'metadata', 'title', 'desc', 'font', 'font-face', 'glyph', 'cursor', 'view', 'animate',
  'animateTransform', 'animateMotion', 'set', 'sodipodi:namedview', 'i:pgf',
]);
const SHAPES = new Set(['path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon']);

function readSvg(buf, ctx) {
  let src;
  if (buf[0] === 0xff && buf[1] === 0xfe) src = buf.subarray(2).toString('utf16le');
  else src = buf.toString('utf8').replace(/^﻿/, '');
  const { root, illustrator } = parseXml(src, ctx);
  const out = new G.Out(ctx);

  // the first <svg>, ids and the <style> rules
  let svg = null;
  const ids = new Map();
  const rules = [];
  const walkAll = (node) => {
    const stack = [node];
    while (stack.length) {
      ctx.tick();
      const nd = stack.pop();
      if (!nd.children) continue;
      if (!svg && nd.local === 'svg') svg = nd;
      if (nd.attrs && nd.attrs.id && !ids.has(nd.attrs.id)) ids.set(nd.attrs.id, nd);
      if (nd.local === 'style') parseCss(nd.children.map((c) => c.text || '').join(''), rules);
      for (let k = nd.children.length - 1; k >= 0; k--) stack.push(nd.children[k]);
    }
  };
  walkAll(root);
  if (!svg) throw G.vectorError('vectorUnreadable', 'no <svg> element found');

  // Each element's own declarations: presentation attributes < CSS rules (by specificity) < style="".
  const declsOf = (node) => {
    if (node._decls) return node._decls;
    const d = Object.create(null);
    for (const p of PROPS) if (node.attrs[p] != null) d[p] = node.attrs[p].trim();
    if (rules.length) {
      const classes = String(node.attrs.class || '').split(/\s+/).filter(Boolean);
      const hit = rules.filter((r) =>
        (r.type === 'class' && classes.includes(r.v)) || (r.type === 'id' && node.attrs.id === r.v) ||
        (r.type === 'tag' && node.local === r.v) || (r.type === 'tagclass' && node.local === r.tag && classes.includes(r.v)));
      hit.sort((a, b) => a.spec - b.spec || a.order - b.order);
      for (const r of hit) Object.assign(d, r.decls);
    }
    if (node.attrs.style) Object.assign(d, parseDecls(node.attrs.style));
    node._decls = d;
    return d;
  };
  const styleOf = (node, parent) => {
    const own = declsOf(node);
    const st = Object.create(null);
    for (const p of INHERITED) st[p] = parent[p];
    for (const p of PROPS) {
      const v = own[p];
      if (v == null || v === '') continue;
      st[p] = v === 'inherit' ? parent[p] : v;
    }
    if (own.display == null) st.display = 'inline';
    if (own.opacity == null) st.opacity = '1';
    return st;
  };

  // gradients and patterns: their first stop's colour, with a warning
  const paintFromRef = (id, fallback, depth = 0) => {
    const ref = ids.get(id);
    if (!ref) return fallback === undefined ? null : fallback;
    if (ref.local === 'linearGradient' || ref.local === 'radialGradient') {
      ctx.warn('gradientFill');
      const stop = ref.children.find((c) => c.local === 'stop');
      if (stop) {
        const d = declsOf(stop);
        const col = G.cssColor(d['stop-color'] || 'black');
        return col === undefined ? '#000000' : col;
      }
      const href = ref.attrs.href || ref.attrs['xlink:href'];
      if (href && href.startsWith('#') && depth < 10) return paintFromRef(href.slice(1), fallback, depth + 1);
      return '#000000';
    }
    ctx.warn('gradientFill', { kind: ref.local });
    return '#000000';
  };
  const paint = (v, st) => {
    if (v == null) return null;
    v = String(v).trim();
    const m = /^url\(\s*['"]?#([^)'"]+)['"]?\s*\)\s*(.*)$/.exec(v);
    if (m) return paintFromRef(m[1], m[2] ? G.cssColor(m[2]) : undefined);
    if (v.toLowerCase() === 'currentcolor') v = st.color;
    const c = G.cssColor(v);
    return c === undefined ? '#000000' : c;
  };
  const opacityZero = (v) => v != null && parseFloat(v) === 0;

  // ---- the drawing's size and the root matrix (user units → mm) ----
  const dpi = illustrator ? 72 : 96; // Illustrator's SVG "px" is a point
  const mmPerUnitless = 25.4 / dpi;
  const abs = (s) => /^[-+]?[\d.]+(?:[eE][-+]?\d+)?(mm|cm|in|pt|pc)$/i.test(String(s || '').trim());
  const mmOf = (s) => {
    if (s == null || /%/.test(s)) return null;
    const v = length(s);
    if (!(v > 0)) return null;
    return abs(s) ? v * G.MM_PER_PX : v * mmPerUnitless;
  };
  let vb = numbers(svg.attrs.viewBox);
  vb = vb.length >= 4 && vb[2] > 0 && vb[3] > 0 ? vb.slice(0, 4) : null;
  let W = mmOf(svg.attrs.width);
  let H = mmOf(svg.attrs.height);
  let unitsKnown = abs(svg.attrs.width) || abs(svg.attrs.height);
  if (vb) {
    if (W && !H) H = (W * vb[3]) / vb[2];
    if (H && !W) W = (H * vb[2]) / vb[3];
    if (!W) {
      W = vb[2] * mmPerUnitless;
      H = vb[3] * mmPerUnitless;
      unitsKnown = false;
    }
  }
  let rootM;
  if (vb) rootM = viewBoxMatrix(vb, W, H, svg.attrs.preserveAspectRatio);
  else rootM = G.scale(W && abs(svg.attrs.width) ? G.MM_PER_PX : mmPerUnitless);
  if (!unitsKnown) ctx.warn('unitsGuessed', { dpi, ...(illustrator ? { from: 'illustrator' } : {}) });

  // ---- drawing ----
  const fontSizeOf = (st) => length(st['font-size'], 16, 16) || 16;
  const emitShape = (node, st, m, layer) => {
    const a = node.attrs;
    const fs = fontSizeOf(st);
    const L = (k, pct = 0) => length(a[k], fs, pct) || 0;
    let d;
    switch (node.local) {
      case 'path':
        d = parsePathData(String(a.d || ''), ctx);
        break;
      case 'rect':
        d = rectPath(L('x'), L('y'), L('width'), L('height'), a.rx != null && a.rx !== 'auto' ? L('rx') : null, a.ry != null && a.ry !== 'auto' ? L('ry') : null);
        break;
      case 'circle': {
        const r = L('r');
        d = r > 0 ? G.ellipsePath(L('cx'), L('cy'), r, r) : [];
        break;
      }
      case 'ellipse': {
        const rx = L('rx');
        const ry = L('ry');
        d = rx > 0 && ry > 0 ? G.ellipsePath(L('cx'), L('cy'), rx, ry) : [];
        break;
      }
      case 'line':
        d = [['M', L('x1'), L('y1')], ['L', L('x2'), L('y2')]];
        break;
      case 'polyline':
        d = pointsPath(a.points, false);
        break;
      case 'polygon':
        d = pointsPath(a.points, true);
        break;
    }
    if (!d || !d.length) return;
    const fill = node.local === 'line' || opacityZero(st['fill-opacity']) ? null : paint(st.fill, st);
    const stroke = opacityZero(st['stroke-opacity']) ? null : paint(st.stroke, st);
    let strokeWidth = null;
    if (stroke) {
      const w = length(st['stroke-width'], fs, 0);
      const s = st['vector-effect'] === 'non-scaling-stroke' ? G.scaleOf(rootM) : G.scaleOf(m);
      strokeWidth = w > 0 ? w * s : null;
    }
    out.addItem(G.transformPath(d, m), { fill, stroke, strokeWidth, layer });
  };

  const emitText = (node, st, m, layer) => {
    const runs = [];
    let cur = null;
    const startRun = (n, s) => {
      const xs = numbers(n.attrs.x);
      const ys = numbers(n.attrs.y);
      if (cur && !xs.length && !ys.length) return;
      cur = { x: xs.length ? xs[0] : cur ? cur.x : 0, y: ys.length ? ys[0] : cur ? cur.y : 0, st: s, text: '' };
      runs.push(cur);
    };
    const visit = (n, s, depth) => {
      if (depth > 32) return;
      for (const c of n.children) {
        if (c.text != null) {
          if (cur) cur.text += c.text;
        } else if (c.local === 'tspan' || c.local === 'textPath') {
          const s2 = styleOf(c, s);
          if (s2.display === 'none') continue;
          startRun(c, s2);
          visit(c, s2, depth + 1);
        }
      }
    };
    startRun(node, st);
    visit(node, st, 0);
    for (const r of runs) {
      const text = r.text.replace(/\s+/g, ' ').trim();
      if (!text || r.st.visibility === 'hidden' || r.st.visibility === 'collapse') continue;
      const [x, y] = G.apply(m, r.x, r.y);
      const fam = String(r.st['font-family'] || '').split(',')[0].trim().replace(/^['"]|['"]$/g, '');
      const anchor = r.st['text-anchor'];
      out.addText({
        text, x, y, size: fontSizeOf(r.st) * G.scaleOf(m), font: fam || null,
        fill: opacityZero(r.st['fill-opacity']) ? null : paint(r.st.fill, r.st),
        stroke: paint(r.st.stroke, r.st), anchor: anchor === 'middle' || anchor === 'end' ? anchor : 'start',
        rtl: r.st.direction === 'rtl', layer, rotate: (Math.atan2(m[1], m[0]) * 180) / Math.PI,
      });
    }
  };

  const layerName = (node) => node.attrs['inkscape:label'] || node.attrs['data-name'] || node.attrs.id || null;

  const walk = (node, parentStyle, ctm, layer, depth, useStack) => {
    ctx.tick();
    if (ctx.full || depth > MAX_DEPTH || node.text != null) return;
    const local = node.local;
    if (SKIP.has(local) || local.includes(':') && !local.startsWith('svg:')) return; // other namespaces (sodipodi, i:…)
    const st = styleOf(node, parentStyle);
    if (st.display === 'none' || opacityZero(st.opacity)) return;
    if (st['clip-path'] && st['clip-path'] !== 'none' || st.mask && st.mask !== 'none') ctx.warn('clipIgnored');
    let m = node.attrs.transform ? G.mul(ctm, parseTransform(node.attrs.transform)) : ctm;
    const kids = (lay) => {
      for (const c of node.children) walk(c, st, m, lay, depth + 1, useStack);
    };
    if (local === 'g' || local === 'a') {
      let lay = layer;
      // a layer: a top-level group (also inside Illustrator's top-level <switch>) or an Inkscape layer anywhere
      const top = node.parent === svg || (node.parent && node.parent.local === 'switch' && node.parent.parent === svg);
      if (top || node.attrs['inkscape:groupmode'] === 'layer') lay = layerName(node) || layer;
      kids(lay);
    } else if (local === 'switch') {
      // the first child that can be drawn (Illustrator puts a <foreignObject> first)
      const first = node.children.find((c) => c.local && !SKIP.has(c.local) && !c.local.includes(':'));
      if (first) walk(first, st, m, layer, depth + 1, useStack);
    } else if (local === 'svg') {
      if (node !== svg) {
        const a = node.attrs;
        const x = length(a.x) || 0;
        const y = length(a.y) || 0;
        let v = numbers(a.viewBox);
        v = v.length >= 4 && v[2] > 0 && v[3] > 0 ? v : null;
        m = G.mul(m, G.translate(x, y));
        if (v) {
          const w = length(a.width, 16, v[2]) || v[2];
          const h = length(a.height, 16, v[3]) || v[3];
          m = G.mul(m, viewBoxMatrix(v, w, h, a.preserveAspectRatio));
        }
      }
      kids(layer);
    } else if (local === 'use') {
      const href = node.attrs.href || node.attrs['xlink:href'] || '';
      if (!href.startsWith('#')) return; // only the file's own elements, never other files
      const target = ids.get(href.slice(1));
      if (!target) return;
      if (useStack.length >= 10 || useStack.includes(target)) {
        ctx.warn('useTooDeep');
        return;
      }
      const stack2 = [...useStack, target];
      m = G.mul(m, G.translate(length(node.attrs.x) || 0, length(node.attrs.y) || 0));
      if (target.local === 'symbol') {
        let v = numbers(target.attrs.viewBox);
        v = v.length >= 4 && v[2] > 0 && v[3] > 0 ? v : null;
        if (v) m = G.mul(m, viewBoxMatrix(v, length(node.attrs.width) || v[2], length(node.attrs.height) || v[3], target.attrs.preserveAspectRatio));
        const st2 = styleOf(target, st);
        for (const c of target.children) walk(c, st2, m, layer, depth + 1, stack2);
      } else {
        walk(target, st, m, layer, depth + 1, stack2);
      }
    } else if (SHAPES.has(local)) {
      if (st.visibility === 'hidden' || st.visibility === 'collapse') return;
      emitShape(node, st, m, layer);
    } else if (local === 'text') {
      emitText(node, st, m, layer);
    } else if (local === 'image') {
      ctx.count('images');
    }
  };

  const base = Object.assign(Object.create(null), DEFAULT_STYLE);
  walk(svg, base, rootM, null, 0, []);

  if (!W || !H) {
    // no size and no viewBox: the box of what is drawn, from the origin
    const b = G.bbox(out.items);
    W = b ? Math.max(0, b.maxX) : 0;
    H = b ? Math.max(0, b.maxY) : 0;
  }
  return { format: 'svg', unitsKnown: Boolean(unitsKnown), width: W, height: H, items: out.items, texts: out.texts };
}

module.exports = { readSvg, parsePathData, parseXml };
