'use strict';

/**
 * Reads a layered PSD for the ready-designs import (issue #351). Every picture layer comes out as its own piece (PNG +
 * place), every text layer as editable words (text, font, size, colour…), in paint order (bottom first). A PSD with two
 * artboards, or two top-level groups named front/back («وش»/«ضهر», "f"/"b"…), gives the front and back of one design.
 *
 * The file is an untrusted upload, so it is read the way ag-psd's README advises for user files: the structure first
 * (useRawData, nothing decoded), sizes checked, then each bitmap decoded one at a time. Limits: opts.maxLayers (300),
 * opts.maxPixels for the document (120 million), opts.memoryLimit for ag-psd's own reading (default 1 GB).
 *
 * Errors carry `code`: notPsd, psdTooBig, psdUnreadable, psdUnsupported.
 */

const sharp = require('sharp');
const agPsd = require('ag-psd');
const { guessWeight, guessItalic, hasArabic } = require('./font-match');

const { readPsd, initializeCanvas, getLayerImageData, getLayerMaskImageData, getLayerRealMaskImageData, getCompositeImageData } = agPsd;

// No canvas in Node: ag-psd only needs a way to make plain RGBA pixel arrays.
initializeCanvas(() => { throw new Error('no canvas'); }, (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }));

const FRONT_WORDS = ['front', 'face', 'f', 'وش', 'الوش', 'وجه', 'الوجه', 'امامي', 'أمامي', 'الامامي', 'الأمامي'];
const BACK_WORDS = ['back', 'b', 'ضهر', 'ظهر', 'الضهر', 'الظهر', 'خلفي', 'الخلفي'];
const COLOR_MODES = { 0: 'Bitmap', 1: 'Grayscale', 2: 'Indexed', 3: 'RGB', 4: 'CMYK', 7: 'Multichannel', 8: 'Duotone', 9: 'Lab' };

function fail(code, message) { const e = new Error(message || code); e.code = code; return e; }

// 'front', 'back' or null for an artboard / group name.
function sideKey(name) {
  const n = String(name || '').trim().toLowerCase().replace(/\s+side$/, '').trim();
  if (FRONT_WORDS.includes(n)) return 'front';
  if (BACK_WORDS.includes(n)) return 'back';
  return null;
}

// ---- colours ----

const clamp255 = (v) => Math.max(0, Math.min(255, Math.round(v)));
const hex2 = (v) => clamp255(v).toString(16).padStart(2, '0');

/** ag-psd Color (RGB, FRGB, HSB, CMYK, Lab, Grayscale) → '#rrggbb'. Null for nothing. */
function colorToHex(c) {
  if (!c || typeof c !== 'object') return null;
  let r; let g; let b;
  if ('l' in c) { // Lab → approximate through a plain lightness grey (rare in text colours)
    r = g = b = c.l * 255;
  } else if ('c' in c) {
    const k = 1 - c.k / 255;
    r = 255 * (1 - c.c / 255) * k; g = 255 * (1 - c.m / 255) * k; b = 255 * (1 - c.y / 255) * k;
  } else if ('h' in c) { // HSB, 0..1
    const h = (c.h % 1) * 6; const s = c.s; const v = c.b; const i = Math.floor(h); const f = h - i;
    const p = v * (1 - s); const q = v * (1 - s * f); const t = v * (1 - s * (1 - f));
    [r, g, b] = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i % 6].map((x) => x * 255);
  } else if ('fr' in c) {
    r = c.fr * 255; g = c.fg * 255; b = c.fb * 255;
  } else if ('r' in c) {
    r = c.r; g = c.g; b = c.b;
  } else if ('k' in c) {
    r = g = b = c.k;
  } else return null;
  return `#${hex2(r)}${hex2(g)}${hex2(b)}`;
}

// ---- pixels: { left, top, width, height, data: Uint8ClampedArray RGBA 8-bit } in document coordinates ----

// 16-bit (Uint16Array) and 32-bit (Float32Array, linear) image data → 8-bit RGBA.
function to8bit(pd) {
  if (!pd) return null;
  const src = pd.data;
  if (src instanceof Uint8ClampedArray || src instanceof Uint8Array) return { width: pd.width, height: pd.height, data: new Uint8ClampedArray(src.buffer, src.byteOffset, src.length) };
  const out = new Uint8ClampedArray(src.length);
  if (src instanceof Float32Array) {
    for (let i = 0; i < src.length; i++) out[i] = (i & 3) === 3 ? src[i] * 255 : Math.pow(Math.max(0, src[i]), 1 / 2.2) * 255;
  } else {
    for (let i = 0; i < src.length; i++) out[i] = src[i] / 257;
  }
  return { width: pd.width, height: pd.height, data: out };
}

// The part of px inside rect (document coordinates), or null when nothing overlaps.
function clipTo(px, rect) {
  const l = Math.max(px.left, rect.left); const t = Math.max(px.top, rect.top);
  const r = Math.min(px.left + px.width, rect.right); const b = Math.min(px.top + px.height, rect.bottom);
  if (r <= l || b <= t) return null;
  if (l === px.left && t === px.top && r - l === px.width && b - t === px.height) return px;
  const w = r - l; const h = b - t; const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const from = ((t - px.top + y) * px.width + (l - px.left)) * 4;
    data.set(px.data.subarray(from, from + w * 4), y * w * 4);
  }
  return { left: l, top: t, width: w, height: h, data };
}

// Crops fully transparent edges; null when the whole thing is transparent.
function cropTransparent(px) {
  const { width: w, height: h, data } = px;
  let minX = w; let minY = h; let maxX = -1; let maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3]) {
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  return clipTo(px, { left: px.left + minX, top: px.top + minY, right: px.left + maxX + 1, bottom: px.top + maxY + 1 });
}

// Multiplies px's alpha by a grey mask (RGBA, grey in R) placed at mask.left/top; outside it the mask is `outside`.
function applyMask(px, mask, maskData, outside) {
  const { width: w, height: h, data } = px;
  const ml = mask.left || 0; const mt = mask.top || 0;
  for (let y = 0; y < h; y++) {
    const my = px.top + y - mt;
    for (let x = 0; x < w; x++) {
      const mx = px.left + x - ml;
      const v = (mx >= 0 && my >= 0 && mx < maskData.width && my < maskData.height) ? maskData.data[(my * maskData.width + mx) * 4] : outside;
      const i = (y * w + x) * 4 + 3;
      data[i] = (data[i] * v) / 255;
    }
  }
}

// Clipping mask: px is shown only where the base layer below it has pixels.
function applyClip(px, base) {
  applyMask(px, { left: base.left, top: base.top }, { width: base.width, height: base.height, data: alphaAsGrey(base) }, 0);
}

function alphaAsGrey(px) {
  const out = new Uint8ClampedArray(px.width * px.height * 4);
  for (let i = 3; i < px.data.length; i += 4) out[i - 3] = px.data[i];
  return out;
}

const rawBuffer = (data) => Buffer.from(data.buffer, data.byteOffset, data.byteLength);

function toPng(px) {
  return sharp(rawBuffer(px.data), { raw: { width: px.width, height: px.height, channels: 4 } }).png().toBuffer();
}

// True when every pixel is the same (a file saved without a real composite).
function isUniform(data) {
  for (let i = 4; i < data.length; i += 4) {
    if (data[i] !== data[0] || data[i + 1] !== data[1] || data[i + 2] !== data[2] || data[i + 3] !== data[3]) return false;
  }
  return true;
}

// ---- text ----

const JUSTIFY = { left: 'left', right: 'right', center: 'center', 'justify-left': 'justify', 'justify-right': 'justify', 'justify-center': 'justify', 'justify-all': 'justify' };
const on = (fx) => !!fx && fx.enabled !== false && fx.present !== false;
const anyOn = (list) => (Array.isArray(list) ? list.some(on) : on(list));
const unitsPx = (u) => (u && typeof u === 'object' ? Number(u.value) || 0 : Number(u) || 0);
const round2 = (v) => Math.round(v * 100) / 100;

// Which effects the editor drops or approximates, plus the stroke and colour overlay. Shared by text and images.
function readEffects(effects) {
  const dropped = []; const approx = []; let stroke = null; let overlay = null;
  if (effects && !effects.disabled) {
    if (anyOn(effects.dropShadow) || anyOn(effects.innerShadow)) dropped.push('shadow');
    if (on(effects.outerGlow) || on(effects.innerGlow)) dropped.push('glow');
    if (on(effects.bevel)) dropped.push('bevel');
    if (anyOn(effects.gradientOverlay)) dropped.push('gradient');
    if (on(effects.patternOverlay)) dropped.push('pattern');
    if (on(effects.satin)) dropped.push('satin');
    const st = (effects.stroke || []).find(on);
    if (st) {
      approx.push('stroke');
      stroke = { color: colorToHex(st.color) || '#000000', width: round2(unitsPx(st.size)) };
    }
    const fill = (effects.solidFill || []).find(on);
    if (fill) overlay = colorToHex(fill.color);
  }
  return { dropped, approx, stroke, overlay };
}

const sameStyle = (a, b) => {
  const fa = a.font && a.font.name; const fb = b.font && b.font.name;
  return fa === fb && (a.fontSize || 0) === (b.fontSize || 0) && colorToHex(a.fillColor) === colorToHex(b.fillColor);
};

/**
 * A readPsd text layer → the editor's text item, in document coordinates (left/top/width/height of the layer, or worked
 * out from the text box and transform when the layer has no pixels). opacity is the layer's own; the caller multiplies
 * in groups. Exported for the tests.
 */
function textLayerToItem(layer) {
  const t = layer.text || {};
  const text = String(t.text || '').replace(/\r\n?/g, '\n');
  const runs = Array.isArray(t.styleRuns) ? t.styleRuns : [];
  const style = Object.assign({}, t.style || {}, (runs[0] && runs[0].style) || {});
  const tr = Array.isArray(t.transform) && t.transform.length >= 6 ? t.transform : [1, 0, 0, 1, 0, 0];
  const scale = Math.sqrt(tr[2] * tr[2] + tr[3] * tr[3]) || 1;
  const fontName = (style.font && style.font.name) || '';
  const size = round2((Number(style.fontSize) || 12) * scale);
  const fx = readEffects(layer.effects);
  const effects = { dropped: fx.dropped.slice(), approx: fx.approx.slice() };
  if (runs.length > 1 && runs.some((r) => !sameStyle(Object.assign({}, t.style || {}, r.style || {}), style))) effects.approx.push('mixedStyles');
  if (t.warp && t.warp.style && t.warp.style !== 'none') effects.dropped.push('warp');
  if (t.orientation === 'vertical') effects.approx.push('vertical');
  let stroke = fx.stroke;
  if (!stroke && style.strokeFlag && style.strokeColor) { // Photoshop's character stroke (rare)
    stroke = { color: colorToHex(style.strokeColor) || '#000000', width: round2((Number(style.outlineWidth) || 1) * scale) };
    effects.approx.push('stroke');
  }
  const para = Object.assign({}, t.paragraphStyle || {}, (t.paragraphStyleRuns && t.paragraphStyleRuns[0] && t.paragraphStyleRuns[0].style) || {});
  const lineHeight = style.autoLeading === false && style.leading && style.fontSize ? round2(style.leading / style.fontSize) : null;

  // Box: the layer's own pixels when it has them, else the text box through the transform, else a rough guess.
  let left = layer.left || 0; let top = layer.top || 0;
  let width = (layer.right || 0) - left; let height = (layer.bottom || 0) - top;
  if (!(width > 0 && height > 0)) {
    const bb = t.boundingBox || t.bounds;
    const map = (x, y) => [tr[0] * x + tr[2] * y + tr[4], tr[1] * x + tr[3] * y + tr[5]];
    if (bb && bb.left && bb.right && unitsPx(bb.right) > unitsPx(bb.left)) {
      const pts = [map(unitsPx(bb.left), unitsPx(bb.top)), map(unitsPx(bb.right), unitsPx(bb.top)), map(unitsPx(bb.left), unitsPx(bb.bottom)), map(unitsPx(bb.right), unitsPx(bb.bottom))];
      left = Math.min(...pts.map((p) => p[0])); top = Math.min(...pts.map((p) => p[1]));
      width = Math.max(...pts.map((p) => p[0])) - left; height = Math.max(...pts.map((p) => p[1])) - top;
    } else {
      const lines = text.split('\n');
      width = Math.max(...lines.map((l) => l.length)) * size * 0.6;
      height = lines.length * size * 1.2;
      left = tr[4]; top = tr[5] - size;
    }
    left = Math.round(left); top = Math.round(top); width = Math.max(1, Math.round(width)); height = Math.max(1, Math.round(height));
  }

  return {
    kind: 'text',
    name: layer.name || '',
    text,
    left, top, width, height,
    opacity: layer.opacity == null ? 1 : layer.opacity,
    font: { name: fontName, weight: guessWeight(fontName, style.fauxBold), italic: guessItalic(fontName, style.fauxItalic) },
    size,
    color: fx.overlay || colorToHex(style.fillColor) || '#000000',
    align: JUSTIFY[para.justification] || 'left',
    lineHeight,
    letterSpacing: style.tracking ? style.tracking / 1000 : 0,
    rtl: hasArabic(text),
    effects,
    stroke,
  };
}

// ---- reading ----

function readHeader(buf) {
  if (buf.length < 4 || buf.toString('latin1', 0, 4) !== '8BPS') throw fail('notPsd', 'Not a PSD file');
  if (buf.length < 26) throw fail('psdUnreadable', 'PSD header is cut short');
  return { height: buf.readUInt32BE(14), width: buf.readUInt32BE(18), bits: buf.readUInt16BE(22), mode: buf.readUInt16BE(24) };
}

const countLeaves = (layer) => (layer.children ? layer.children.reduce((n, c) => n + countLeaves(c), 0) : 1);

/**
 * Reads a PSD (Buffer) into sides with their layers. See the module comment; the result shape:
 * { width, height, dpi, sides: [{ key, name, width, height, composite, layers }], warnings }.
 */
async function readPsdLayers(buffer, opts = {}) {
  const maxLayers = opts.maxLayers || 300;
  const maxPixels = opts.maxPixels || 120_000_000;
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer || []);
  const head = readHeader(buf);
  if (head.width * head.height > maxPixels) throw fail('psdTooBig', `PSD is ${head.width}×${head.height} px, over the ${maxPixels} px limit`);
  const modeName = COLOR_MODES[head.mode] || `mode ${head.mode}`;
  if (![0, 1, 2, 3, 4].includes(head.mode)) throw fail('psdUnsupported', `PSD colour mode ${modeName} is not supported`);
  if (head.mode === 4 && head.bits === 32) throw fail('psdUnsupported', 'PSD colour mode CMYK at 32 bits is not supported');

  let psd;
  try {
    psd = readPsd(buf, { useRawData: true, useRawThumbnail: true, skipThumbnail: true, skipLinkedFilesData: true, totalMemoryLimit: opts.memoryLimit || 1024 * 1024 * 1024 });
  } catch (e) {
    throw fail('psdUnreadable', e && e.message);
  }
  const docW = psd.width; const docH = psd.height;
  if (docW * docH > maxPixels) throw fail('psdTooBig', `PSD is ${docW}×${docH} px, over the ${maxPixels} px limit`);

  const warnings = [];
  if (psd.colorMode === 4) warnings.push({ code: 'cmyk' });
  if ((psd.bitsPerChannel || 8) > 8) warnings.push({ code: 'bitDepth', bits: psd.bitsPerChannel });

  const res = psd.imageResources && psd.imageResources.resolutionInfo;
  let dpi = null;
  if (res && res.horizontalResolution) dpi = Math.round(res.horizontalResolution * (res.horizontalResolutionUnit === 'PPCM' ? 2.54 : 1));

  // ---- which sides ----
  const top = psd.children || [];
  const docRect = { left: 0, top: 0, right: docW, bottom: docH };
  let plans; // [{ key, name, rect, roots, forceVisible, selfComposite }]
  const artboards = top.filter((l) => l.artboard && l.artboard.rect);
  if (artboards.length) {
    const outside = top.filter((l) => !(l.artboard && l.artboard.rect));
    if (outside.length) warnings.push({ code: 'outsideArtboards', count: outside.reduce((n, l) => n + countLeaves(l), 0) });
    plans = artboards.map((a) => {
      const r = a.artboard.rect;
      const rect = { left: Math.max(0, r.left), top: Math.max(0, r.top), right: Math.min(docW, r.right), bottom: Math.min(docH, r.bottom) };
      return { key: null, name: a.name || null, rect, roots: [a], forceVisible: true, selfComposite: !!a.hidden, opacity: 1 };
    }).filter((p) => p.rect.right > p.rect.left && p.rect.bottom > p.rect.top);
    if (plans.length === 2) {
      plans.sort((a, b) => a.rect.left - b.rect.left || a.rect.top - b.rect.top);
      assignKeys(plans);
    } else if (plans.length > 2) warnings.push({ code: 'manyArtboards', count: plans.length });
  } else {
    const groups = top.filter((l) => l.children);
    const keyed = groups.filter((g) => sideKey(g.name));
    const front = keyed.find((g) => sideKey(g.name) === 'front');
    const back = keyed.find((g) => sideKey(g.name) === 'back');
    if (groups.length >= 2 && front && back) {
      // Two groups on one canvas: usually one of them is hidden while the designer works on the other, so both are
      // read whatever their eye, and anything else at the top level (a shared background…) goes on both sides.
      const shared = (g) => top.map((l) => (l === front || l === back ? (l === g ? l : null) : l)).filter(Boolean);
      plans = [
        { key: 'front', name: front.name, rect: docRect, roots: shared(front), forceVisible: front, selfComposite: true },
        { key: 'back', name: back.name, rect: docRect, roots: shared(back), forceVisible: back, selfComposite: true },
      ];
    } else {
      plans = [{ key: null, name: null, rect: docRect, roots: top, forceVisible: null, selfComposite: false }];
    }
  }

  // ---- walk the layers of each side ----
  const ctx = { count: 0, stopped: false, hidden: 0, adjust: 0, maxLayers, maxPixels, warnings, decoded: new Map() };
  const sides = [];
  for (const plan of plans) {
    const pieces = []; // { item, px (clipped to side, for compositing), opacity }
    walk(plan.roots, 1, plan, pieces, ctx);
    const rect = plan.rect;
    const sw = rect.right - rect.left; const sh = rect.bottom - rect.top;
    const layers = [];
    for (const p of pieces) {
      const it = p.item;
      if (it.kind === 'image') {
        it.png = await toPng(p.px);
      }
      it.left -= rect.left; it.top -= rect.top;
      layers.push(it);
    }
    const composite = await sideComposite(psd, plan, pieces, sw, sh, ctx);
    sides.push({ key: plan.key, name: plan.name, width: sw, height: sh, composite, layers });
  }
  if (ctx.hidden) warnings.push({ code: 'hiddenLayers', count: ctx.hidden });
  if (ctx.adjust) warnings.push({ code: 'adjustmentLayers', count: ctx.adjust });
  if (!sides.some((s) => s.layers.length)) warnings.push({ code: 'noLayers' });
  return { width: docW, height: docH, dpi, sides, warnings };
}

// Two sides: names decide when they can, otherwise the first (leftmost) is the front.
function assignKeys(plans) {
  const [a, b] = plans;
  let ka = sideKey(a.name); let kb = sideKey(b.name);
  if (ka && kb && ka === kb) { ka = null; kb = null; }
  if (ka && !kb) kb = ka === 'front' ? 'back' : 'front';
  else if (kb && !ka) ka = kb === 'front' ? 'back' : 'front';
  else if (!ka && !kb) { ka = 'front'; kb = 'back'; }
  a.key = ka; b.key = kb;
  if (ka === 'back') plans.reverse();
}

// Decodes a layer's pixels (8-bit RGBA, document coordinates), with its own masks applied. Null when it has none.
function layerPixels(layer, ctx) {
  if (ctx.decoded.has(layer)) return ctx.decoded.get(layer);
  let px = null;
  const w = (layer.right || 0) - (layer.left || 0); const h = (layer.bottom || 0) - (layer.top || 0);
  if (w > 0 && h > 0) {
    if (w * h > ctx.maxPixels) ctx.warnings.push({ code: 'layerTooBig', name: layer.name || '' });
    else {
      let pd = null;
      try { pd = to8bit(getLayerImageData(layer)); } catch (e) { ctx.warnings.push({ code: 'layerUnreadable', name: layer.name || '', message: e.message }); }
      if (pd) px = { left: layer.left || 0, top: layer.top || 0, width: pd.width, height: pd.height, data: pd.data };
    }
  }
  if (px) {
    // The layer's own masks: the bitmap mask (user mask) and the "real" mask when it has both bitmap and vector masks.
    for (const [mask, get] of [[layer.mask, getLayerMaskImageData], [layer.realMask, getLayerRealMaskImageData]]) {
      if (!mask || mask.disabled) continue;
      const mw = (mask.right || 0) - (mask.left || 0); const mh = (mask.bottom || 0) - (mask.top || 0);
      let md = null;
      if (mw > 0 && mh > 0 && mw * mh <= ctx.maxPixels) {
        try { md = to8bit(get(layer)); } catch (e) { md = null; }
      }
      if (md) applyMask(px, mask, md, mask.defaultColor ? 255 : 0);
      else if (mw > 0 && mh > 0) ctx.warnings.push({ code: 'maskDropped', name: layer.name || '' });
      // (a mask record with no bitmap at all only carries flags: nothing to apply)
    }
    // A vector mask on a plain picture (not a shape layer, whose pixels already follow the shape) with no bitmap of it.
    if (px && layer.vectorMask && !layer.vectorFill && !layer.vectorMask.disable && !(layer.mask && layer.mask.fromVectorData)) {
      ctx.warnings.push({ code: 'maskDropped', name: layer.name || '' });
    }
  }
  ctx.decoded.set(layer, px);
  return px;
}

function walk(list, parentOpacity, plan, pieces, ctx) {
  let base = null; // the layer that clipping layers above it clip to
  for (const layer of list) {
    if (ctx.stopped) return;
    if (++ctx.count > ctx.maxLayers) {
      ctx.stopped = true;
      ctx.warnings.push({ code: 'tooManyLayers', limit: ctx.maxLayers });
      return;
    }
    const forced = plan.forceVisible === true ? plan.roots.includes(layer) : plan.forceVisible === layer;
    if (layer.hidden && !forced) {
      ctx.hidden += countLeaves(layer);
      if (!layer.clipping) base = undefined;
      continue;
    }
    const opacity = parentOpacity * (layer.opacity == null ? 1 : layer.opacity);
    if (layer.children) {
      if ((layer.mask && !layer.mask.disabled) || (layer.vectorMask && !layer.vectorMask.disable)) ctx.warnings.push({ code: 'maskDropped', name: layer.name || '' });
      walk(layer.children, opacity, plan, pieces, ctx);
      base = undefined;
      continue;
    }
    if (layer.adjustment) { ctx.adjust++; if (!layer.clipping) base = undefined; continue; }
    if (layer.blendMode && layer.blendMode !== 'normal' && layer.blendMode !== 'pass through') {
      ctx.warnings.push({ code: 'blendModeDropped', name: layer.name || '', mode: layer.blendMode });
    }
    let px = layerPixels(layer, ctx);
    if (px && layer.clipping) {
      px = { ...px, data: new Uint8ClampedArray(px.data) }; // the clip depends on the side; keep the decoded copy clean
      if (base) applyClip(px, base);
      else if (base === undefined) ctx.warnings.push({ code: 'maskDropped', name: layer.name || '' });
    }
    if (!layer.clipping) base = px || undefined;

    if (layer.text) {
      const item = textLayerToItem(layer);
      item.opacity = round2(opacity);
      const clipped = px ? clipTo(px, plan.rect) : null;
      if (clipped) { item.left = clipped.left; item.top = clipped.top; item.width = clipped.width; item.height = clipped.height; }
      pieces.push({ item, px: clipped, opacity });
      continue;
    }
    if (!px) { if (layer.vectorFill) ctx.adjust++; continue; } // a fill layer with no pixels, or an empty layer
    const inSide = clipTo(px, plan.rect);
    const cropped = inSide && cropTransparent(inSide);
    if (!cropped) continue; // nothing visible on this side
    if (layer.placedLayer) ctx.warnings.push({ code: 'smartObjectFlattened', name: layer.name || '' });
    const fx = readEffects(layer.effects);
    const effects = [...fx.dropped, ...fx.approx, ...(fx.overlay ? ['colorOverlay'] : [])];
    if (effects.length) ctx.warnings.push({ code: 'effectsDropped', name: layer.name || '', effects });
    pieces.push({
      item: { kind: 'image', name: layer.name || '', left: cropped.left, top: cropped.top, width: cropped.width, height: cropped.height, opacity: round2(opacity), png: null },
      px: cropped,
      opacity,
    });
  }
}

// The side as the PSD itself looks: the file's composite cut to the side, or the layers put together when the file
// has no real composite (or the side is a group that may be hidden in the file's own view).
async function sideComposite(psd, plan, pieces, sw, sh, ctx) {
  const rect = plan.rect;
  if (!plan.selfComposite && psd.rawCompositeData && !(psd.imageResources && psd.imageResources.versionInfo && psd.imageResources.versionInfo.hasRealMergedData === false)) {
    if (ctx.composite === undefined) {
      try { ctx.composite = to8bit(getCompositeImageData(psd)); } catch (e) { ctx.composite = null; }
    }
    const comp = ctx.composite;
    if (comp && comp.width === psd.width && comp.height === psd.height && !isUniform(comp.data)) {
      return sharp(rawBuffer(comp.data), { raw: { width: comp.width, height: comp.height, channels: 4 } })
        .extract({ left: rect.left, top: rect.top, width: sw, height: sh }).png().toBuffer();
    }
  }
  const overlays = [];
  for (const p of pieces) {
    if (!p.px) continue;
    let data = p.px.data;
    if (p.opacity < 1) {
      data = new Uint8ClampedArray(data);
      for (let i = 3; i < data.length; i += 4) data[i] = data[i] * p.opacity;
    }
    overlays.push({ input: rawBuffer(data), raw: { width: p.px.width, height: p.px.height, channels: 4 }, left: p.px.left - rect.left, top: p.px.top - rect.top });
  }
  const base = sharp({ create: { width: sw, height: sh, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } });
  return (overlays.length ? base.composite(overlays) : base).png().toBuffer();
}

module.exports = { readPsdLayers, textLayerToItem, colorToHex, sideKey };
