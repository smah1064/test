'use strict';

/**
 * #352 (Management, 5 Dec 2026): laser and CNC designs kept as exact vectors, and the workshop's file rebuilt from them
 * with the customer's changes.
 *  - groupByStem: the vector files of one design (gold.svg, gold.dxf, gold.ai, gold.cdr…) found by their shared name.
 *  - pickPrimary: the file the drawing is read from (SVG, then DXF, PDF, AI, EPS); the others are kept as they are.
 *  - toObjects: the drawing as the editor's objects (fabric 5 JSON) at PX pixels a millimetre: every shape a path that
 *    remembers which item it is (vecId), every text that wasn't outlined editable words (vecText).
 *  - rebuild: the customer's saved objects back to a model in millimetres (moved / resized shapes, the words outlined
 *    in their site font), ready for the cut checks and the exports in src/vector-cut.js.
 * Buffers and plain data in and out; nothing written here.
 */
const path = require('path');
const fs = require('fs');
const vcut = require('./vector-cut');

const PX = 10; // editor pixels a millimetre, in the ready design as stored (the editor fits it to the product)
const VECTOR_EXT = /\.(svg|dxf|ai|pdf|eps|cdr)$/i;
const READ_ORDER = ['svg', 'dxf', 'pdf', 'ai', 'eps'];
const extOf = (p) => (String(p).match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase() || '';
const stemOf = (p) => String(p).replace(/\.[a-z0-9]+$/i, '').toLowerCase();

/** Vector files grouped by their name without the extension: Map stem → [{ path, ext, … }] (the given entries). */
function groupByStem(entries) {
  const groups = new Map();
  for (const e of entries) {
    if (!VECTOR_EXT.test(e.path)) continue;
    const k = stemOf(e.path);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push({ ...e, ext: extOf(e.path) });
  }
  return groups;
}
/** The file to read the drawing from ({ … } of the group), or null when only a CDR is there. */
function pickPrimary(files, prefer = null) {
  if (prefer) { const f = files.find((x) => x.ext === prefer); if (f && f.ext !== 'cdr') return f; }
  for (const ext of READ_ORDER) { const f = files.find((x) => x.ext === ext); if (f) return f; }
  return null;
}

const r3 = (v) => Math.round(v * 1000) / 1000;
/** A model's items as fabric path arrays in editor pixels. */
const toPx = (d) => d.map((c) => (c[0] === 'Z' ? ['Z'] : [c[0], ...c.slice(1).map((v) => r3(v * PX))]));
function boxOf(d) {
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  for (const c of d) for (let i = 1; i + 1 < c.length; i += 2) { x0 = Math.min(x0, c[i]); x1 = Math.max(x1, c[i]); y0 = Math.min(y0, c[i + 1]); y1 = Math.max(y1, c[i + 1]); }
  return Number.isFinite(x0) ? { x0, y0, x1, y1 } : { x0: 0, y0: 0, x1: 0, y1: 0 };
}
/** How each role looks in the editor (the customer sees the piece, not the machine's colours). */
const LOOK = {
  cut: { fill: null, stroke: '#7a5a2e' },
  engrave: { fill: '#3b2a16', stroke: null },
  score: { fill: null, stroke: '#9c7c4c' },
};

/**
 * The drawing as editor objects. `roleOf(item)` gives each item's role ('cut' | 'engrave' | 'score' | 'skip'); `moves`
 * says which items the customer may move and resize (default: everything but the cut lines, which are the piece).
 */
function toObjects(model, roleOf, { moves = (it, role) => role !== 'cut' } = {}) {
  const out = [];
  for (const it of model.items) {
    const role = roleOf(it);
    if (role === 'skip' || role === 'unknown') continue;
    const b = boxOf(it.d);
    const look = LOOK[role] || LOOK.engrave;
    const free = moves(it, role);
    out.push({
      type: 'path', version: '5.3.0', originX: 'center', originY: 'center',
      left: r3(((b.x0 + b.x1) / 2) * PX), top: r3(((b.y0 + b.y1) / 2) * PX), scaleX: 1, scaleY: 1, angle: 0,
      path: toPx(it.d), fill: look.fill || '', stroke: look.stroke, strokeWidth: look.stroke ? 2 : 0, strokeUniform: true, fillRule: it.fillRule || 'nonzero',
      name: role === 'cut' ? 'Cut line' : role === 'score' ? 'Score line' : 'Engraving',
      vecId: it.id, vecRole: role, vecBox: { cx: r3((b.x0 + b.x1) / 2), cy: r3((b.y0 + b.y1) / 2) },
      ...(free ? {} : { selectable: false, evented: false, lockMovementX: true, lockMovementY: true, lockScalingX: true, lockScalingY: true, lockRotation: true }),
    });
  }
  for (const tx of model.texts || []) {
    out.push({
      type: 'i-text', version: '5.3.0', styles: [], originX: tx.anchor === 'end' ? 'right' : tx.anchor === 'middle' ? 'center' : 'left', originY: 'bottom',
      left: r3(tx.x * PX), top: r3(tx.y * PX), text: tx.text, fontFamily: tx.fontFamily || 'Cairo', fontWeight: tx.bold ? 'bold' : 'normal',
      fontSize: r3((tx.size || 5) * PX), fill: '#3b2a16', direction: tx.rtl ? 'rtl' : 'ltr', textAlign: tx.anchor === 'end' ? 'right' : tx.anchor === 'middle' ? 'center' : 'left',
      name: 'Text', vecText: tx.id, vecRole: tx.role || 'engrave',
    });
  }
  return out;
}

const ORIGIN = { left: 0, center: 0.5, right: 1, top: 0, bottom: 1 };
/**
 * The customer's saved objects back to a model in millimetres. `objects` are the side's objects as the editor saved
 * them, in the side's pixels; `area` the print area they were placed in ({ x, y, w, h } px) and `mm` its real size
 * ({ w, h }); `model` the design's drawing (mm) and `roleOf` its roles. Words (the design's and any the customer added)
 * are outlined with `fontsFor(family, bold)` → [fontkit fonts]. Gives { model, changed }.
 */
function rebuild({ model, roleOf, objects, area, mm, fontsFor }) {
  const k = mm.w / area.w; // millimetres a pixel
  const toMm = (x, y) => [(x - area.x) * k, (y - area.y) * k];
  const items = [];
  let changed = false;
  const byId = new Map(model.items.map((it) => [it.id, it]));
  const seen = new Set();
  for (const o of objects || []) {
    if (o.vecId && byId.has(o.vecId)) {
      const it = byId.get(o.vecId);
      seen.add(it.id);
      // The original centre (mm, as stored) → where the object's centre is now, scaled and turned as the customer left it.
      const c0 = o.vecBox || { cx: 0, cy: 0 };
      const sx = (o.scaleX || 1) * (o.flipX ? -1 : 1);
      const sy = (o.scaleY || 1) * (o.flipY ? -1 : 1);
      const a = ((o.angle || 0) * Math.PI) / 180;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      // (The object's centre from its origin: left / top are the origin's place.)
      const w = (o.width || 0) * Math.abs(sx);
      const h = (o.height || 0) * Math.abs(sy);
      const ox = (0.5 - (ORIGIN[o.originX] ?? 0.5)) * w;
      const oy = (0.5 - (ORIGIN[o.originY] ?? 0.5)) * h;
      const cxPx = o.left + ox * cos - oy * sin;
      const cyPx = o.top + ox * sin + oy * cos;
      const map = (x, y) => {
        const dx = (x - c0.cx) * PX * sx;
        const dy = (y - c0.cy) * PX * sy;
        return toMm(cxPx + dx * cos - dy * sin, cyPx + dx * sin + dy * cos);
      };
      const d = it.d.map((c) => {
        if (c[0] === 'Z') return ['Z'];
        const out = [c[0]];
        for (let i = 1; i + 1 < c.length; i += 2) out.push(...map(c[i], c[i + 1]));
        return out;
      });
      if (Math.abs(sx - 1) > 1e-6 || Math.abs(sy - 1) > 1e-6 || Math.abs(o.angle || 0) > 1e-6) changed = true;
      items.push({ ...it, d, role: roleOf(it) });
    } else if ((o.type === 'i-text' || o.type === 'textbox' || o.type === 'text') && String(o.text || '').trim()) {
      const fonts = fontsFor(o.fontFamily || 'Cairo', o.fontWeight === 'bold' || Number(o.fontWeight) >= 600);
      if (!fonts.length) continue;
      const sy = Math.abs(o.scaleY || 1);
      const sizeMm = (o.fontSize || 20) * sy * k;
      const lines = String(o.text).split('\n');
      const lh = sizeMm * (o.lineHeight || 1.16);
      // (The words' box: its centre from the origin, then each line's baseline, centred on that.)
      const w = (o.width || 0) * Math.abs(o.scaleX || 1);
      const h = (o.height || 0) * sy;
      const cx = o.left + (0.5 - (ORIGIN[o.originX] ?? 0)) * w;
      const cy = o.top + (0.5 - (ORIGIN[o.originY] ?? 0)) * h;
      const [mx, my] = toMm(cx, cy);
      const top = my - ((lines.length - 1) * lh) / 2;
      const d = [];
      lines.forEach((line, i) => {
        if (!line.trim()) return;
        d.push(...vcut.outlineText({ text: line, size: sizeMm, x: mx, y: top + i * lh + sizeMm * 0.35, anchor: 'middle', fonts }));
      });
      if (!d.length) continue;
      const orig = o.vecText ? (model.texts || []).find((t) => t.id === o.vecText) : null;
      if (!orig || orig.text !== o.text) changed = true;
      const role = o.vecRole || (orig && orig.role) || 'engrave';
      items.push({ id: `t-${items.length}`, d, stroke: role === 'cut' ? '#ff0000' : null, fill: role === 'cut' ? null : '#000000', closed: true, role, fromText: true });
    }
  }
  if (model.items.some((it) => !seen.has(it.id) && roleOf(it) !== 'skip')) changed = true; // (a shape removed)
  return { model: { width: mm.w, height: mm.h, items, texts: [] }, changed };
}

// ---------- The site's fonts as files, for outlining words ----------
let faceCache = null;
/** The site's font faces (public/fonts/fonts.css): [{ family, weight, file, arabic }]. */
function siteFaces(root = path.join(__dirname, '..', 'public', 'fonts')) {
  if (faceCache) return faceCache;
  const css = fs.readFileSync(path.join(root, 'fonts.css'), 'utf8');
  faceCache = [];
  for (const block of css.split('@font-face').slice(1)) {
    const fam = (block.match(/font-family:\s*'([^']+)'/) || [])[1];
    const weight = Number((block.match(/font-weight:\s*(\d+)/) || [])[1] || 400);
    const url = (block.match(/url\(([^)]+)\)/) || [])[1];
    if (!fam || !url) continue;
    faceCache.push({ family: fam, weight, file: path.join(root, url.replace(/^\/fonts\//, '').replace(/^["']|["']$/g, '')), arabic: /U\+0600/i.test(block) });
  }
  return faceCache;
}
const fontObjs = new Map();
/** fontkit fonts for a family (Latin first, then Arabic), the nearest weight; [] when the family isn't on the site. */
function siteFontsFor(family, bold) {
  const faces = siteFaces().filter((f) => f.family.toLowerCase() === String(family).toLowerCase());
  if (!faces.length) return [];
  const want = bold ? 700 : 400;
  const pick = (list) => list.slice().sort((a, b) => Math.abs(a.weight - want) - Math.abs(b.weight - want))[0];
  const open = (f) => {
    if (!f) return null;
    if (!fontObjs.has(f.file)) { try { fontObjs.set(f.file, require('fontkit').create(fs.readFileSync(f.file))); } catch (e) { fontObjs.set(f.file, null); } }
    return fontObjs.get(f.file);
  };
  return [open(pick(faces.filter((f) => !f.arabic))), open(pick(faces.filter((f) => f.arabic)))].filter(Boolean);
}

/**
 * True when the customer changed nothing on a side made from a vector design: every piece still there, all moved and
 * sized together (the editor fitting the design to the product), none turned, the words as they were, nothing added.
 * Then the design's original files (CDR, AI…) may go to the workshop (Management, 5 Dec 2026).
 */
function isUnchanged(model, roleOf, objects) {
  const vec = (objects || []).filter((o) => o && o.vecId);
  const want = model.items.filter((it) => !['skip', 'unknown'].includes(roleOf(it)));
  if (vec.length !== want.length) return false;
  const words = (objects || []).filter((o) => o && ['i-text', 'textbox', 'text'].includes(o.type));
  if (words.some((o) => !o.vecText)) return false;
  for (const o of words) { const t = (model.texts || []).find((x) => x.id === o.vecText); if (!t || t.text !== o.text) return false; }
  if ((objects || []).some((o) => o && !o.vecId && !o.vecText && o.type !== 'rect')) return false;
  const s0 = vec[0] ? vec[0].scaleX || 1 : 1;
  const ok = (a, b) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
  for (const o of vec) {
    if (!ok(o.scaleX || 1, s0) || !ok(o.scaleY || 1, s0) || Math.abs(o.angle || 0) > 1e-6 || o.flipX || o.flipY) return false;
  }
  // (Their places, one from another, as in the design, at that scale.)
  const a = vec[0];
  for (const o of vec.slice(1)) {
    const dx = (o.vecBox.cx - a.vecBox.cx) * PX * s0;
    const dy = (o.vecBox.cy - a.vecBox.cy) * PX * s0;
    if (Math.abs(o.left - a.left - dx) > 0.5 || Math.abs(o.top - a.top - dy) > 0.5) return false;
  }
  return true;
}

module.exports = { PX, VECTOR_EXT, groupByStem, pickPrimary, toObjects, rebuild, siteFontsFor, boxOf, isUnchanged };
