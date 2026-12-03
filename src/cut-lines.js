'use strict';
/**
 * Cut-line files for printed products that are cut to a shape after printing (owner, 28 Nov 2026):
 * paper stickers and labels, UV on acrylic, UV DTF sheets and glass wraps.
 *
 *   shapeFor(product, side, sizeId)   the product's FIXED cut shape in mm, from the product data
 *                                     (print area radius, overlay hole, a wrap's fan), relative to the trim box
 *   shapeCut / shapeCutSvg            that shape as a cut file
 *   contourCut / contourCutSvg        a cut that follows the customer's ARTWORK: its alpha grown by a border,
 *                                     close islands merged, specks dropped, smoothed for a vinyl cutter
 *   cutPdf / shapeCutPdf / contourCutPdf   the same paths as a PDF, stroked in a spot colour named "CutContour"
 *                                     (optionally over the artwork: one print-and-cut file)
 *   cutFormatsFor(product, side)      which of the two files a product gets
 *
 * Conventions (every file):
 *  - real millimetres: `width`/`height` in mm, `viewBox` in mm;
 *  - the origin is the top-left of the BLEED box (trim + bleed on every side), so a cut file lies exactly on the
 *    print PNG / PDF, which carry the bleed too. With `marks: true` a margin of 0.4 in is added all round with
 *    crop marks at the trim corners, exactly as printfiles.printPdf({ marks: true }) ("pdf-marks") draws them;
 *  - the cut path is a 0.1 mm hairline in magenta #ff00ff, in a group / layer with id "CutContour", the usual
 *    print-and-cut name (Roland VersaWorks, Mimaki RasterLink, Summa, Illustrator). Laser files (src/laser.js)
 *    use RED hairlines in a group "cut": the two are different machines, keep them apart.
 *
 * The outline tracing is the laser's (src/laser.js cutSvg, which runs public/js/trace.js): the grown mask goes
 * through it and its paths are read back, so both count pieces the same way.
 */
const sharp = require('sharp');
const PDFDocument = require('pdfkit');
const { inWorker, pngHasAlpha, onWorker } = require('./pdf-worker');
const { K100 } = require('./pdf-slug');
const laser = require('./laser');
const fanFiles = require('./fan-files');
const geom = require('../public/js/drinkware-geom');
const { printWidthFor, printHeightFor } = require('./products');

const MM_PER_IN = 25.4;
const PT_PER_MM = 72 / MM_PER_IN;
const CUT_COLOR = '#ff00ff';
const CUT_LAYER = 'CutContour';
const CUT_STROKE_MM = 0.1;
const MARK_MARGIN_MM = 0.4 * MM_PER_IN; // as printfiles.printPdf with marks
const MARK_LEN_MM = 0.25 * MM_PER_IN;
const MARK_STROKE_MM = 0.25 / PT_PER_MM;
// The laser traces at 12 px per mm, at most 4000 px on the long side (src/laser.js); the mask is made at that
// size so it is traced pixel for pixel. (If the laser's numbers change it resamples the mask: still correct.)
const TRACE_PX_PER_MM = 12;
const TRACE_MAX_PX = 4000;
const LIMIT = { limitInputPixels: 130e6 };

const r2 = (v) => Math.round(v * 100) / 100;
const r3 = (v) => Math.round(v * 1000) / 1000; // (the bleed keeps its microns: it places the trim box on the print file)
const n = (v) => String(Math.round(v * 1000) / 1000);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- Which products, and what the data says about each ----------
/**
 * The products that are cut after printing. `contour`: also gets the artwork contour (sticker sheets and UV DTF).
 * `holes: 'overlay'`: the drilled hole is the circle of the side's overlay drawing. `outline: 'drawing'`: the
 * print area is NOT the piece's outline (the print sits inside a bigger blank that only the mockup drawing shows).
 */
const CUT_PRODUCTS = {
  stickersheet: { contour: true },
  namelabels: {},
  logostickers: {},
  labels: {},
  keychain: { outline: 'drawing' },
  favourtags: { holes: 'overlay' },
  uvdtf: { contour: true },
  uvwrap16: { contour: true },
  uvwrap20: { contour: true },
  uvwraptumbler: { contour: true },
  uvwraptaper: { contour: true },
};

/** The formats a product's side gets: [] (not a cut product), ['cut-shape-svg'] or both. */
function cutFormatsFor(product) {
  const c = product && CUT_PRODUCTS[product.id];
  if (!c) return [];
  // No shape cut where the data does not define the shape (the keychain's blank): the trim rectangle would
  // cut the print out of the blank.
  const defined = product.sides && product.sides.length ? shapeFor(product, product.sides[0], product.sizes && product.sizes[0] && product.sizes[0].id).defined !== false : true;
  return [...(defined ? ['cut-shape-svg'] : []), ...(c.contour ? ['cut-contour-svg'] : [])];
}

/** Attributes of every `<tag …>` in an SVG string. */
function elements(svg, tag) {
  const out = [];
  for (const m of String(svg || '').matchAll(new RegExp(`<${tag}\\b([^>]*)>`, 'g'))) {
    const a = {};
    for (const k of m[1].matchAll(/([\w:-]+)="([^"]*)"/g)) a[k[1]] = k[2];
    out.push(a);
  }
  return out;
}

/** The fan outline (an annular sector) as path data, mm from the fan box's top-left: as fan-files templateSvg. */
function fanOutline(fan, ox = 0, oy = 0) {
  const P = (pt) => `${n(pt[0] + ox)} ${n(pt[1] + oy)}`;
  const big = fan.theta > Math.PI ? 1 : 0;
  const sw = fan.wideTop ? 1 : 0;
  const a0 = geom.fanXY(0, 0, fan);
  const a1 = geom.fanXY(1, 0, fan);
  const b1 = geom.fanXY(1, 1, fan);
  const b0 = geom.fanXY(0, 1, fan);
  const [rTop, rBot] = fan.wideTop ? [fan.Ro, fan.Ri] : [fan.Ri, fan.Ro];
  return `M${P(a0)}A${n(rTop)} ${n(rTop)} 0 ${big} ${sw} ${P(a1)}L${P(b1)}A${n(rBot)} ${n(rBot)} 0 ${big} ${1 - sw} ${P(b0)}Z`;
}

/**
 * The fixed cut shape of a product's side for a size, in mm relative to the TRIM box's top-left.
 *
 * `side` is a side id, the product's side, or a stored design side ({ id, widthIn, heightIn, bleedIn, fan }: its
 * own numbers win, they are what the print file was made at).
 *
 * Returns {
 *   productId, sideId, sizeId,
 *   trim: { widthMm, heightMm }, bleedMm,
 *   shapes: [{ type: 'rect', x, y, w, h, r } | { type: 'ellipse', cx, cy, rx, ry } | { type: 'path', d, fan }],
 *   holes:  [{ type: 'ellipse', cx, cy, rx, ry, source }],
 *   grid:   null | { cols, rows, gapXMm, gapYMm, marginXMm, marginYMm, unit: { widthMm, heightMm } },
 *   defined: is the shape in the data?  When false the shape is the plain trim rectangle (nothing is invented),
 *   source, notes: where each part comes from,
 *   registersWith: 'print' (the side's print PNG/PDF) | 'fan-png' (a tapered wrap: the warped fan file),
 *   drawing: only for a product whose outline exists just as a mockup drawing: that outline, NOT used unless
 *            `fromDrawing: true` is passed.
 * }
 *
 * Where the numbers come from:
 *  - printArea.rx ≥ half the smaller side: a circle / ellipse; a smaller rx: a rounded rectangle, the radius
 *    scaled from mockup units to mm with the print width; no rx: the trim rectangle (sheets, straight wraps);
 *  - side.fan (tapered wrap): the annular sector of src/fan-files.js, in the fan box;
 *  - the hole of a tag: the circle of the side's overlay drawing;
 *  - `cut` on the product, side or size overrides all of that once the workshop gives real numbers:
 *    { shape: 'rect' | 'round', radiusMm, holes: [{ xMm, yMm, diameterMm }], grid: { cols, rows, gapXMm, gapYMm,
 *    marginXMm, marginYMm } }. No product has one today, so no label sheet has a grid yet.
 */
function shapeFor(product, side, sizeId, { fromDrawing = false } = {}) {
  if (!product || !Array.isArray(product.sides)) throw new Error('cut-lines: product is required');
  const stored = side && typeof side === 'object' ? side : {};
  const sideId = typeof side === 'string' ? side : stored.id;
  const def = product.sides.find((s) => s.id === sideId) || (stored.printArea ? stored : product.sides[0]);
  const size = (product.sizes || []).find((z) => z.id === sizeId) || null;
  const rule = CUT_PRODUCTS[product.id] || {};
  const hook = { ...(product.cut || {}), ...(def.cut || {}), ...((size && size.cut) || {}) };
  const notes = [];
  const out = { productId: product.id, sideId: def.id, sizeId: size ? size.id : sizeId || null };

  // A tapered wrap is printed and cut as a fan: the shape lives in the fan box, not on the design rectangle.
  const fanIn = stored.fan || def.fan;
  if (fanIn) {
    const fan = fanFiles.fullFan(fanIn);
    if (fan.template === 'fan') {
      return {
        ...out,
        trim: { widthMm: r2(fan.W), heightMm: r2(fan.H) },
        bleedMm: 0,
        shapes: [{ type: 'path', d: fanOutline(fan), fan }],
        holes: [],
        grid: null,
        defined: true,
        source: 'side.fan (annular sector, as src/fan-files.js)',
        notes: ['Registers with the fan print file (fan-png / fan-pdf), not with the unrolled rectangle.'],
        registersWith: 'fan-png',
      };
    }
  }

  const a = def.printArea;
  const widthMm = stored.widthIn > 0 ? stored.widthIn * MM_PER_IN : printWidthFor(product, def, sizeId) * MM_PER_IN;
  const heightMm = stored.heightIn > 0 ? stored.heightIn * MM_PER_IN : printHeightFor(product, def, sizeId) * MM_PER_IN;
  const bleedIn = stored.bleedIn != null ? stored.bleedIn : def.bleedIn;
  const bleedMm = (Number(bleedIn) || 0) * MM_PER_IN;
  const k = widthMm / a.w; // mm per mockup unit
  const ky = heightMm / a.h;
  const rect = (r) => ({ type: 'rect', x: 0, y: 0, w: r2(widthMm), h: r2(heightMm), r: r2(Math.max(0, Math.min(r || 0, widthMm / 2, heightMm / 2))) });
  const round = () => ({ type: 'ellipse', cx: r2(widthMm / 2), cy: r2(heightMm / 2), rx: r2(widthMm / 2), ry: r2(heightMm / 2) });

  let shape;
  let defined = true;
  let source;
  let drawing = null;
  if (hook.shape || hook.radiusMm != null) {
    shape = hook.shape === 'round' ? round() : rect(hook.radiusMm);
    source = 'cut (explicit numbers on the product)';
  } else if (rule.outline === 'drawing') {
    // The print area sits inside a bigger blank whose outline is only drawn in the mockup: not real data.
    const body = elements(def.svg, 'rect').find((e) => e.fill === '{{C}}');
    if (body) {
      const bx = (Number(body.x) - a.x) * k;
      const by = (Number(body.y) - a.y) * ky;
      const bw = Number(body.width) * k;
      const bh = Number(body.height) * ky;
      const inBody = (c) => Number(c.cx) > Number(body.x) && Number(c.cx) < Number(body.x) + Number(body.width) && Number(c.cy) > Number(body.y) && Number(c.cy) < Number(body.y) + Number(body.height);
      const holes = elements(def.svg, 'circle')
        .filter((c) => c.fill && c.fill !== 'none' && inBody(c) && Number(c.r) < Number(body.width) * 0.15)
        .map((c) => ({ type: 'ellipse', cx: r2((Number(c.cx) - a.x) * k), cy: r2((Number(c.cy) - a.y) * ky), rx: r2(Number(c.r) * k), ry: r2(Number(c.r) * ky), source: 'mockup drawing' }));
      drawing = { shapes: [{ type: 'rect', x: r2(bx), y: r2(by), w: r2(bw), h: r2(bh), r: r2((Number(body.rx) || 0) * k) }], holes, source: 'mockup drawing (side.svg), scaled with the print width' };
    }
    if (fromDrawing && drawing) {
      notes.push('Outline and hole are measured off the mockup DRAWING, not real blank dimensions: confirm with the workshop before cutting.');
      return { ...out, trim: { widthMm: r2(widthMm), heightMm: r2(heightMm) }, bleedMm: r3(bleedMm), shapes: drawing.shapes, holes: drawing.holes, grid: null, defined: false, source: drawing.source, notes, registersWith: 'print', printArea: rect(a.rx ? a.rx * k : 0) };
    }
    shape = rect(0);
    defined = false;
    source = 'shape not in data: plain trim rectangle of the print area';
    notes.push('The print area is not the piece\'s outline (the blank is bigger and has a ring hole); its real size is not in the product data.');
  } else if (a.rx && a.rx >= Math.min(a.w, a.h) / 2 - 0.01) {
    shape = round();
    source = 'printArea.rx = half the side: round';
  } else if (a.rx) {
    shape = rect(a.rx * k);
    source = `printArea.rx ${a.rx} of ${a.w} mockup units, scaled to mm`;
  } else {
    shape = rect(0);
    source = 'printArea has no radius: the trim rectangle';
  }

  let holes = [];
  if (Array.isArray(hook.holes)) {
    holes = hook.holes.map((h) => ({ type: 'ellipse', cx: r2(h.xMm), cy: r2(h.yMm), rx: r2(h.diameterMm / 2), ry: r2(h.diameterMm / 2), source: 'cut (explicit numbers on the product)' }));
  } else if (rule.holes === 'overlay' && def.overlay) {
    holes = elements(def.overlay, 'circle')
      .filter((c) => Number(c.r) < a.w * 0.15 && Number(c.cx) > a.x && Number(c.cx) < a.x + a.w && Number(c.cy) > a.y && Number(c.cy) < a.y + a.h)
      .map((c) => ({ type: 'ellipse', cx: r2((Number(c.cx) - a.x) * k), cy: r2((Number(c.cy) - a.y) * ky), rx: r2(Number(c.r) * k), ry: r2(Number(c.r) * ky), source: 'side.overlay drawing' }));
    if (holes.length) notes.push('Hole size and position are measured off the overlay drawing (the customer designs around it): confirm the drill size with the workshop.');
  }

  const unit = { widthMm: r2(widthMm), heightMm: r2(heightMm) };
  const g = hook.grid && hook.grid.cols > 0 && hook.grid.rows > 0 ? hook.grid : null;
  if (!g) {
    return { ...out, trim: unit, bleedMm: r3(bleedMm), shapes: [shape], holes, grid: null, defined, source, notes, registersWith: 'print', ...(drawing ? { drawing } : {}) };
  }
  // A sheet of labels: the same shape cols × rows times; the page is the whole sheet, the labels' bleed lies in the gaps.
  const grid = { cols: g.cols, rows: g.rows, gapXMm: g.gapXMm || 0, gapYMm: g.gapYMm || 0, marginXMm: g.marginXMm || 0, marginYMm: g.marginYMm || 0, unit };
  const move = (s, dx, dy) => (s.type === 'rect' ? { ...s, x: r2(s.x + dx), y: r2(s.y + dy) } : { ...s, cx: r2(s.cx + dx), cy: r2(s.cy + dy) });
  const shapes = [];
  const sheetHoles = [];
  for (let row = 0; row < grid.rows; row++) {
    for (let col = 0; col < grid.cols; col++) {
      const dx = grid.marginXMm + col * (widthMm + grid.gapXMm);
      const dy = grid.marginYMm + row * (heightMm + grid.gapYMm);
      shapes.push(move(shape, dx, dy));
      for (const h of holes) sheetHoles.push(move(h, dx, dy));
    }
  }
  notes.push('The page is the whole sheet (no bleed round the sheet); each label\'s bleed lies in the gaps.');
  return {
    ...out,
    trim: { widthMm: r2(2 * grid.marginXMm + grid.cols * widthMm + (grid.cols - 1) * grid.gapXMm), heightMm: r2(2 * grid.marginYMm + grid.rows * heightMm + (grid.rows - 1) * grid.gapYMm) },
    bleedMm: 0,
    shapes,
    holes: sheetHoles,
    grid,
    defined,
    source: `${source}; cut.grid ${grid.cols} × ${grid.rows}`,
    notes,
    registersWith: 'sheet',
  };
}

// ---------- A cut: paths on a page ----------
/** Path data of a shape moved by (ox, oy). */
function shapePath(s, ox, oy) {
  if (s.type === 'ellipse') {
    const x0 = s.cx - s.rx + ox;
    const x1 = s.cx + s.rx + ox;
    const y = s.cy + oy;
    return `M${n(x0)} ${n(y)}A${n(s.rx)} ${n(s.ry)} 0 1 1 ${n(x1)} ${n(y)}A${n(s.rx)} ${n(s.ry)} 0 1 1 ${n(x0)} ${n(y)}Z`;
  }
  if (s.type === 'rect') {
    const x = s.x + ox;
    const y = s.y + oy;
    const r = Math.max(0, Math.min(s.r || 0, s.w / 2, s.h / 2));
    if (!r) return `M${n(x)} ${n(y)}H${n(x + s.w)}V${n(y + s.h)}H${n(x)}Z`;
    const arc = `A${n(r)} ${n(r)} 0 0 1`;
    return `M${n(x + r)} ${n(y)}H${n(x + s.w - r)}${arc} ${n(x + s.w)} ${n(y + r)}V${n(y + s.h - r)}${arc} ${n(x + s.w - r)} ${n(y + s.h)}H${n(x + r)}${arc} ${n(x)} ${n(y + s.h - r)}V${n(y + r)}${arc} ${n(x + r)} ${n(y)}Z`;
  }
  if (!ox && !oy) return s.d;
  if (s.fan) return fanOutline(s.fan, ox, oy);
  throw new Error('cut-lines: a free path cannot be moved');
}
/** A shape as a plain SVG element (cutters and Illustrator keep circles and rounded rectangles as such). */
function shapeElement(s, ox, oy, extra = '') {
  if (s.type === 'ellipse') {
    return Math.abs(s.rx - s.ry) < 0.005
      ? `<circle cx="${n(s.cx + ox)}" cy="${n(s.cy + oy)}" r="${n(s.rx)}"${extra}/>`
      : `<ellipse cx="${n(s.cx + ox)}" cy="${n(s.cy + oy)}" rx="${n(s.rx)}" ry="${n(s.ry)}"${extra}/>`;
  }
  if (s.type === 'rect') return `<rect x="${n(s.x + ox)}" y="${n(s.y + oy)}" width="${n(s.w)}" height="${n(s.h)}"${s.r ? ` rx="${n(s.r)}"` : ''}${extra}/>`;
  return `<path d="${shapePath(s, ox, oy)}"${extra}/>`;
}
function shapeBox(s) {
  if (s.type === 'ellipse') return [s.cx - s.rx, s.cy - s.ry, s.cx + s.rx, s.cy + s.ry];
  if (s.type === 'rect') return [s.x, s.y, s.x + s.w, s.y + s.h];
  return null;
}

/** Crop marks at the trim corners, as printfiles.printPdf({ marks: true }): [[x0, y0, x1, y1], …] in page mm. */
function cropMarks(trim, bleedMm) {
  const gap = Math.max(bleedMm, 0.0625 * MM_PER_IN) + 2 / PT_PER_MM;
  const lines = [];
  for (const [x, sx] of [[trim.x, -1], [trim.x + trim.w, 1]]) {
    for (const [y, sy] of [[trim.y, -1], [trim.y + trim.h, 1]]) {
      lines.push([x + sx * gap, y, x + sx * (gap + MARK_LEN_MM), y]);
      lines.push([x, y + sy * gap, x, y + sy * (gap + MARK_LEN_MM)]);
    }
  }
  return lines;
}

/**
 * The fixed shape as a cut: { widthMm, heightMm, view: [minX, minY, w, h], trim: { x, y, w, h }, bleedMm,
 * paths: [{ d, element, role: 'cut' | 'hole' }], guides, marks, shape }.
 * Takes shapeFor()'s result, or (product, side, sizeId, opts). `marks` adds the margin and crop marks (off by
 * default); `holes: false` leaves the holes out.
 */
function shapeCut(shapeOrProduct, sideOrOpts, sizeId, opts) {
  const isShape = shapeOrProduct && Array.isArray(shapeOrProduct.shapes);
  const o = (isShape ? sideOrOpts : opts) || {};
  const shape = isShape ? shapeOrProduct : shapeFor(shapeOrProduct, sideOrOpts, sizeId, o);
  const m = o.marks ? MARK_MARGIN_MM : 0;
  const b = shape.bleedMm || 0;
  const off = m + b;
  const W = shape.trim.widthMm + 2 * off;
  const H = shape.trim.heightMm + 2 * off;
  const paths = shape.shapes.map((s) => ({ d: shapePath(s, off, off), element: shapeElement(s, off, off), role: 'cut' }));
  if (o.holes !== false) for (const h of shape.holes) paths.push({ d: shapePath(h, off, off), element: shapeElement(h, off, off), role: 'hole' });
  // An outline bigger than the print (a blank measured off its drawing): the view grows, the origin stays put.
  const view = [0, 0, W, H];
  for (const s of [...shape.shapes, ...shape.holes]) {
    const box = shapeBox(s);
    if (!box) continue;
    const out = (v, lim, sign) => (sign * (v - lim) > 0.005 ? v + sign : lim); // 1 mm of air round what sticks out
    const x0 = Math.min(view[0], out(box[0] + off, 0, -1));
    const y0 = Math.min(view[1], out(box[1] + off, 0, -1));
    const x1 = Math.max(view[0] + view[2], out(box[2] + off, W, 1));
    const y1 = Math.max(view[1] + view[3], out(box[3] + off, H, 1));
    view[0] = x0; view[1] = y0; view[2] = x1 - x0; view[3] = y1 - y0;
  }
  const trim = { x: off, y: off, w: shape.trim.widthMm, h: shape.trim.heightMm };
  const guides = shape.printArea ? [{ d: shapePath(shape.printArea, off, off), element: shapeElement(shape.printArea, off, off), id: 'PrintArea' }] : [];
  return { widthMm: view[2], heightMm: view[3], view, trim, bleedMm: b, paths, guides, marks: o.marks ? cropMarks(trim, b) : [], shape, title: o.title || `${shape.productId} ${shape.sideId} cut shape` };
}

/** A cut as an SVG in mm. */
function cutSvg(cut, { title = cut.title || 'Cut lines' } = {}) {
  const [vx, vy, vw, vh] = cut.view || [0, 0, cut.widthMm, cut.heightMm];
  const t = cut.trim;
  let body = `<title>${esc(title)}</title>\n`
    + `<desc>${CUT_LAYER}: cut path, ${CUT_STROKE_MM} mm ${CUT_COLOR} hairline. Units mm. Origin = top-left of the bleed box${cut.marks.length ? ' plus the marks margin' : ''}; trim box x ${n(t.x)} y ${n(t.y)} w ${n(t.w)} h ${n(t.h)}.</desc>\n`;
  if (cut.guides && cut.guides.length) {
    body += `<g id="Guide" inkscape:groupmode="layer" inkscape:label="Guide (do not cut)" fill="none" stroke="#00a0ff" stroke-width="${CUT_STROKE_MM}" stroke-dasharray="1 1">\n${cut.guides.map((g) => g.element).join('\n')}\n</g>\n`;
  }
  if (cut.marks.length) {
    body += `<g id="RegMarks" inkscape:groupmode="layer" inkscape:label="RegMarks" fill="none" stroke="#000000" stroke-width="${n(MARK_STROKE_MM)}">\n`
      + cut.marks.map(([x0, y0, x1, y1]) => `<path d="M${n(x0)} ${n(y0)}L${n(x1)} ${n(y1)}"/>`).join('\n') + '\n</g>\n';
  }
  body += `<g id="${CUT_LAYER}" inkscape:groupmode="layer" inkscape:label="${CUT_LAYER}" fill="none" stroke="${CUT_COLOR}" stroke-width="${CUT_STROKE_MM}" stroke-linejoin="round">\n`
    + cut.paths.map((p) => p.element || `<path d="${p.d}"/>`).join('\n') + '\n</g>\n';
  return '<?xml version="1.0" encoding="UTF-8"?>\n'
    + `<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="${n(vw)}mm" height="${n(vh)}mm" viewBox="${n(vx)} ${n(vy)} ${n(vw)} ${n(vh)}">\n`
    + body + '</svg>\n';
}

/** The fixed shape's cut file (SVG, mm). Takes shapeFor()'s result or (product, side, sizeId, { marks, holes, title }). */
function shapeCutSvg(shapeOrProduct, sideOrOpts, sizeId, opts) {
  return cutSvg(shapeCut(shapeOrProduct, sideOrOpts, sizeId, opts));
}

// ---------- The artwork contour ----------
/** Squared distance from every pixel to the nearest set pixel (exact Euclidean, Felzenszwalb & Huttenlocher). */
function distanceSq(mask, w, h) {
  const INF = 1e12;
  const out = new Float32Array(w * h);
  // Columns: distance along y to the nearest set pixel.
  for (let x = 0; x < w; x++) {
    let d = INF;
    for (let y = 0, i = x; y < h; y++, i += w) {
      d = mask[i] ? 0 : d + 1;
      out[i] = d;
    }
    d = INF;
    for (let y = h - 1, i = (h - 1) * w + x; y >= 0; y--, i -= w) {
      d = mask[i] ? 0 : d + 1;
      if (d < out[i]) out[i] = d;
    }
  }
  // Rows: lower envelope of the parabolas f(q) + (x − q)².
  const f = new Float64Array(w);
  const v = new Int32Array(w);
  const z = new Float64Array(w + 1);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let k = -1;
    for (let q = 0; q < w; q++) {
      const g = out[row + q];
      if (g >= 1e6) continue; // nothing set in this column
      const fq = g * g;
      f[q] = fq;
      let s = 0;
      while (k >= 0) {
        const p = v[k];
        s = ((fq + q * q) - (f[p] + p * p)) / (2 * q - 2 * p);
        if (s > z[k]) break;
        k--;
      }
      k++;
      v[k] = q;
      z[k] = k ? s : -Infinity;
      z[k + 1] = Infinity;
    }
    if (k < 0) { for (let x = 0; x < w; x++) out[row + x] = INF; continue; }
    for (let x = 0, j = 0; x < w; x++) {
      while (z[j + 1] < x) j++;
      const p = v[j];
      out[row + x] = (x - p) * (x - p) + f[p];
    }
  }
  return out;
}

/** Clear islands (8-connected) whose bounding box is smaller than minPx both ways; returns how many went. */
function dropSpecks(mask, w, h, minPx) {
  if (!(minPx > 1)) return 0;
  const seen = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let dropped = 0;
  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || seen[start]) continue;
    let head = 0, tail = 0;
    queue[tail++] = start;
    seen[start] = 1;
    let x0 = w, x1 = 0, y0 = h, y1 = 0;
    while (head < tail) {
      const i = queue[head++];
      const x = i % w;
      const y = (i - x) / w;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= w) continue;
          const j = yy * w + xx;
          if (mask[j] && !seen[j]) { seen[j] = 1; queue[tail++] = j; }
        }
      }
    }
    if (Math.max(x1 - x0 + 1, y1 - y0 + 1) < minPx) {
      for (let q = 0; q < tail; q++) mask[queue[q]] = 0;
      dropped++;
    }
  }
  return dropped;
}

/** The rings of the laser's cut SVG: [{ outer: [[x, y], …], holes: [[…], …] }] in its mm. */
function readRings(svg) {
  const pieces = [];
  for (const [, d] of svg.matchAll(/<path\b[^>]*\sd="([^"]+)"/g)) {
    const rings = d.split('M').filter(Boolean).map((sub) => [...sub.matchAll(/(-?[\d.]+(?:e-?\d+)?)[ ,](-?[\d.]+(?:e-?\d+)?)/g)].map((m) => [Number(m[1]), Number(m[2])]));
    const good = rings.filter((r) => r.length >= 3);
    if (good.length) pieces.push({ outer: good[0], holes: good.slice(1) });
  }
  return pieces;
}

function ringArea(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return Math.abs(a) / 2;
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const neg = (a) => [-a[0], -a[1]];
const unit = (a) => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
/** Distance of p from the segment a–b. */
function offLine(p, a, b) {
  const v = sub(b, a);
  const len2 = dot(v, v);
  const t = len2 ? Math.max(0, Math.min(1, dot(sub(p, a), v) / len2)) : 0;
  return Math.hypot(p[0] - a[0] - t * v[0], p[1] - a[1] - t * v[1]);
}
const bezAt = (b, t) => {
  const u = 1 - t;
  const k0 = u * u * u, k1 = 3 * u * u * t, k2 = 3 * u * t * t, k3 = t * t * t;
  return [k0 * b[0][0] + k1 * b[1][0] + k2 * b[2][0] + k3 * b[3][0], k0 * b[0][1] + k1 * b[1][1] + k2 * b[2][1] + k3 * b[3][1]];
};

/**
 * Cubic curves through the points d[first..last] within `tol` (Schneider, "An algorithm for automatically fitting
 * digitized curves", Graphics Gems 1990): t1 is the direction the curve leaves d[first] in, t2 the direction it
 * arrives at d[last] FROM (pointing back into the run). Appends [p0, c1, c2, p3] to `out`.
 */
function fitCubic(d, first, last, t1, t2, tol, out) {
  const p0 = d[first];
  const p3 = d[last];
  const chord = Math.hypot(p3[0] - p0[0], p3[1] - p0[1]);
  const plain = () => [p0, [p0[0] + t1[0] * chord / 3, p0[1] + t1[1] * chord / 3], [p3[0] + t2[0] * chord / 3, p3[1] + t2[1] * chord / 3], p3];
  if (last - first < 2) { out.push(plain()); return; }
  // Chord-length parameters.
  let u = new Float64Array(last - first + 1);
  for (let i = first + 1; i <= last; i++) u[i - first] = u[i - first - 1] + Math.hypot(d[i][0] - d[i - 1][0], d[i][1] - d[i - 1][1]);
  const total = u[last - first] || 1;
  for (let i = 0; i < u.length; i++) u[i] /= total;
  const generate = () => {
    let c00 = 0, c01 = 0, c11 = 0, x0 = 0, x1 = 0;
    for (let i = first; i <= last; i++) {
      const t = u[i - first];
      const s = 1 - t;
      const b0 = s * s * s, b1 = 3 * s * s * t, b2 = 3 * s * t * t, b3 = t * t * t;
      const a0 = [t1[0] * b1, t1[1] * b1];
      const a1 = [t2[0] * b2, t2[1] * b2];
      const tmp = [d[i][0] - (p0[0] * (b0 + b1) + p3[0] * (b2 + b3)), d[i][1] - (p0[1] * (b0 + b1) + p3[1] * (b2 + b3))];
      c00 += dot(a0, a0); c01 += dot(a0, a1); c11 += dot(a1, a1);
      x0 += dot(a0, tmp); x1 += dot(a1, tmp);
    }
    const det = c00 * c11 - c01 * c01;
    let al = det ? (x0 * c11 - x1 * c01) / det : 0;
    let ar = det ? (c00 * x1 - c01 * x0) / det : 0;
    const eps = 1e-6 * chord;
    if (!(al > eps) || !(ar > eps) || al > 1.5 * chord || ar > 1.5 * chord) al = ar = chord / 3;
    return [p0, [p0[0] + t1[0] * al, p0[1] + t1[1] * al], [p3[0] + t2[0] * ar, p3[1] + t2[1] * ar], p3];
  };
  const worst = (bez) => {
    let max = 0;
    let at = (first + last) >> 1;
    for (let i = first + 1; i < last; i++) {
      const q = bezAt(bez, u[i - first]);
      const e = (q[0] - d[i][0]) ** 2 + (q[1] - d[i][1]) ** 2;
      if (e > max) { max = e; at = i; }
    }
    return [max, at];
  };
  let bez = generate();
  let [err, split] = worst(bez);
  const tol2 = tol * tol;
  if (err <= tol2) { out.push(bez); return; }
  if (err <= 25 * tol2) {
    // Nearly there: move each point's parameter to the closest place on the curve (Newton) and fit again.
    for (let pass = 0; pass < 4; pass++) {
      const next = new Float64Array(u.length);
      for (let i = first; i <= last; i++) {
        const t = u[i - first];
        const s = 1 - t;
        const q = bezAt(bez, t);
        const q1 = [3 * (s * s * (bez[1][0] - bez[0][0]) + 2 * s * t * (bez[2][0] - bez[1][0]) + t * t * (bez[3][0] - bez[2][0])), 3 * (s * s * (bez[1][1] - bez[0][1]) + 2 * s * t * (bez[2][1] - bez[1][1]) + t * t * (bez[3][1] - bez[2][1]))];
        const q2 = [6 * (s * (bez[2][0] - 2 * bez[1][0] + bez[0][0]) + t * (bez[3][0] - 2 * bez[2][0] + bez[1][0])), 6 * (s * (bez[2][1] - 2 * bez[1][1] + bez[0][1]) + t * (bez[3][1] - 2 * bez[2][1] + bez[1][1]))];
        const diff = [q[0] - d[i][0], q[1] - d[i][1]];
        const den = dot(q1, q1) + dot(diff, q2);
        next[i - first] = den ? Math.max(0, Math.min(1, t - dot(diff, q1) / den)) : t;
      }
      u = next;
      bez = generate();
      [err, split] = worst(bez);
      if (err <= tol2) { out.push(bez); return; }
    }
  }
  // Too far off: split at the worst point and fit both halves, sharing the tangent there.
  split = Math.max(first + 1, Math.min(last - 1, split));
  const lo = Math.max(first, split - 2);
  const hi = Math.min(last, split + 2);
  const back = unit(sub(d[lo], d[hi]));
  fitCubic(d, first, split, t1, back, tol, out);
  fitCubic(d, split, last, neg(back), t2, tol, out);
}

/** Douglas–Peucker on an open run pts[s..e]; marks the points to keep. */
function simplifyRun(pts, s, e, tol, keep) {
  const N = pts.length;
  const at = (i) => pts[i % N];
  const stack = [[s, e]];
  const tol2 = tol * tol;
  while (stack.length) {
    const [i0, i1] = stack.pop();
    if (i1 - i0 < 2) continue;
    const [ax, ay] = at(i0);
    const [bx, by] = at(i1);
    const vx = bx - ax;
    const vy = by - ay;
    const len2 = vx * vx + vy * vy;
    let worst = -1;
    let wi = -1;
    for (let i = i0 + 1; i < i1; i++) {
      const [px, py] = at(i);
      let d;
      if (len2 === 0) d = (px - ax) ** 2 + (py - ay) ** 2;
      else {
        // (to the segment, not the endless line: a run that folds back on itself keeps its tip)
        const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / len2));
        d = (px - ax - t * vx) ** 2 + (py - ay - t * vy) ** 2;
      }
      if (d > worst) { worst = d; wi = i; }
    }
    if (worst > tol2) { keep[wi % N] = 1; stack.push([i0, wi], [wi, i1]); }
  }
}

/**
 * One traced ring made fit for a cutter: evened out (a Gaussian along the outline, which removes the pixel
 * stairs), reduced to few nodes, and joined with tangent-continuous cubic curves. Points on the trim box's edge
 * stay exactly there (straight runs along the edge stay straight, and where the outline leaves the edge there is a
 * real corner). Everything is clamped to the box, control points too, so the curve cannot leave it.
 * Returns { d, nodes, points, segments: [{ from, c1, c2, to } | { from, to }] }.
 */
function fitRing(ring, box, { sigma, tol, eps, curves }) {
  const onEdge = (p) => Math.abs(p[0] - box.x0) < eps || Math.abs(p[0] - box.x1) < eps || Math.abs(p[1] - box.y0) < eps || Math.abs(p[1] - box.y1) < eps;
  const snap = (p) => {
    let [x, y] = p;
    if (Math.abs(x - box.x0) < eps) x = box.x0; else if (Math.abs(x - box.x1) < eps) x = box.x1;
    if (Math.abs(y - box.y0) < eps) y = box.y0; else if (Math.abs(y - box.y1) < eps) y = box.y1;
    return [Math.max(box.x0, Math.min(box.x1, x)), Math.max(box.y0, Math.min(box.y1, y))];
  };
  const sameEdge = (p, q) => (p[0] === q[0] && (p[0] === box.x0 || p[0] === box.x1)) || (p[1] === q[1] && (p[1] === box.y0 || p[1] === box.y1));

  // 1. Dense, evenly spaced samples.
  const STEP = 0.25;
  const src = ring.map(snap);
  let pts = [];
  for (let i = 0; i < src.length; i++) {
    const p = src[i];
    const q = src[(i + 1) % src.length];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (!len) continue;
    const parts = Math.max(1, Math.ceil(len / STEP));
    for (let k = 0; k < parts; k++) pts.push([p[0] + ((q[0] - p[0]) * k) / parts, p[1] + ((q[1] - p[1]) * k) / parts]);
  }
  if (pts.length < 3) return null;
  let N = pts.length;
  const pinned = new Uint8Array(N);
  for (let i = 0; i < N; i++) pinned[i] = onEdge(pts[i]) ? 1 : 0;

  // 2. Gaussian along the outline (weights by arc length; pinned points do not move).
  if (sigma > 0) {
    const seg = new Float64Array(N); // length of the edge i -> i+1
    let total = 0;
    for (let i = 0; i < N; i++) {
      const q = pts[(i + 1) % N];
      seg[i] = Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]);
      total += seg[i];
    }
    const reach = Math.min(3 * sigma, total / 2);
    const inv = 1 / (2 * sigma * sigma);
    const smoothed = new Array(N);
    for (let i = 0; i < N; i++) {
      if (pinned[i]) { smoothed[i] = pts[i]; continue; }
      // Up to a point that stays put the window is cut to the same length on both sides: a lopsided window
      // would drag the outline along the edge it is about to meet.
      let lim = reach;
      for (let j = (i + 1) % N, steps = 1, dd = 0; steps < N; j = (j + 1) % N, steps++) {
        dd += seg[(j - 1 + N) % N];
        if (dd > lim) break;
        if (pinned[j]) { lim = dd; break; }
      }
      for (let j = (i - 1 + N) % N, steps = 1, dd = 0; steps < N; j = (j - 1 + N) % N, steps++) {
        dd += seg[j];
        if (dd > lim) break;
        if (pinned[j]) { lim = dd; break; }
      }
      const w0 = (seg[i] + seg[(i - 1 + N) % N]) / 2;
      let sw = w0;
      let sx = pts[i][0] * w0;
      let sy = pts[i][1] * w0;
      let dist = 0;
      for (let j = (i + 1) % N, steps = 1; steps < N; j = (j + 1) % N, steps++) {
        dist += seg[(j - 1 + N) % N];
        if (dist > lim) break;
        const wj = Math.exp(-dist * dist * inv) * (seg[j] + seg[(j - 1 + N) % N]) / 2;
        sw += wj; sx += pts[j][0] * wj; sy += pts[j][1] * wj;
      }
      dist = 0;
      for (let j = (i - 1 + N) % N, steps = 1; steps < N; j = (j - 1 + N) % N, steps++) {
        dist += seg[j];
        if (dist > lim) break;
        const wj = Math.exp(-dist * dist * inv) * (seg[j] + seg[(j - 1 + N) % N]) / 2;
        sw += wj; sx += pts[j][0] * wj; sy += pts[j][1] * wj;
      }
      smoothed[i] = [sx / sw, sy / sw];
    }
    pts = smoothed;
  }

  // 3. Corners that must survive: where the outline meets or leaves the edge, and the box's corners.
  const isCorner = new Uint8Array(N);
  const anchors = [];
  for (let i = 0; i < N; i++) {
    if (!pinned[i]) continue;
    const prev = (i - 1 + N) % N;
    const next = (i + 1) % N;
    if (!pinned[prev] || !pinned[next] || !sameEdge(pts[prev], pts[i]) || !sameEdge(pts[i], pts[next]) || !sameEdge(pts[prev], pts[next])) {
      isCorner[i] = 1;
      anchors.push(i);
    }
  }
  if (anchors.length < 2) {
    // A free loop: split it at one point and the point farthest from it (the curve runs smoothly through both).
    const a0 = anchors.length ? anchors[0] : 0;
    let far = a0;
    let best = -1;
    for (let i = 0; i < N; i++) {
      const d = (pts[i][0] - pts[a0][0]) ** 2 + (pts[i][1] - pts[a0][1]) ** 2;
      if (d > best) { best = d; far = i; }
    }
    if (far === a0) return null;
    anchors.length = 0;
    anchors.push(Math.min(a0, far), Math.max(a0, far));
  }

  // 4. Each run between two anchors: a straight line along the edge, or as few cubic curves as follow it within `tol`.
  const P = (i) => pts[((i % N) + N) % N];
  const ringTangent = (i) => unit(sub(P(i + 2), P(i - 2)));
  const clampBox = (p) => [Math.max(box.x0, Math.min(box.x1, p[0])), Math.max(box.y0, Math.min(box.y1, p[1]))];
  const segments = [];
  for (let a = 0; a < anchors.length; a++) {
    const s = anchors[a];
    const e = a + 1 < anchors.length ? anchors[a + 1] : anchors[0] + N;
    const run = [];
    let allPinned = true;
    for (let i = s; i <= e; i++) { run.push(P(i)); if (!pinned[i % N]) allPinned = false; }
    const A = run[0];
    const B = run[run.length - 1];
    if (allPinned && sameEdge(A, B)) { segments.push({ from: A, to: B }); continue; }
    if (!curves) {
      const keep = new Uint8Array(run.length);
      simplifyRun(run, 0, run.length - 1, tol, keep);
      let from = A;
      for (let i = 1; i < run.length; i++) if (keep[i] || i === run.length - 1) { segments.push({ from, to: run[i] }); from = run[i]; }
      continue;
    }
    const k = Math.min(3, run.length - 1);
    const t1 = isCorner[s] ? unit(sub(run[k], A)) : ringTangent(s);
    const t2 = isCorner[e % N] ? unit(sub(run[run.length - 1 - k], B)) : neg(ringTangent(e));
    const fitted = [];
    fitCubic(run, 0, run.length - 1, t1, t2, tol, fitted);
    for (const [p0, p1, p2, p3] of fitted) {
      const c1 = clampBox(p1);
      const c2 = clampBox(p2);
      // (Handles lying on the chord: it is a straight line.)
      if (offLine(c1, p0, p3) < 0.01 && offLine(c2, p0, p3) < 0.01) segments.push({ from: p0, to: p3 });
      else segments.push({ from: p0, c1, c2, to: p3 });
    }
  }
  if (segments.length < 2) return null;
  let d = `M${n(segments[0].from[0])} ${n(segments[0].from[1])}`;
  for (const g of segments) {
    d += g.c1 ? `C${n(g.c1[0])} ${n(g.c1[1])} ${n(g.c2[0])} ${n(g.c2[1])} ${n(g.to[0])} ${n(g.to[1])}` : `L${n(g.to[0])} ${n(g.to[1])}`;
  }
  d += 'Z';
  return { d, nodes: segments.length, points: segments.map((g) => g.from), segments };
}

/**
 * A cut that follows the artwork: the print PNG's alpha grown by `offsetMm` with round joins.
 *
 *   widthMm, heightMm  the TRIM size; the PNG covers trim + bleedMm on every side (as the print file does)
 *   offsetMm (2)       the border between the artwork and the cut
 *   filletMm           inside corners of the outline are rounded with this radius and slots narrower than twice
 *                      it are closed (default half the offset, at least 0.5 mm), so a blade can turn in them
 *   minIslandMm (1)    artwork islands smaller than this both ways are specks: no cut round them
 *   smooth (true)      even the outline out and draw it with curves; a number is the Gaussian's sigma in mm
 *                      (default 0.3); false gives the plain simplified polygon
 *   holes (false)      also cut the inside of closed shapes (rings), when the opening is ≥ minHoleMm (5) across
 *   insetMm (0)        keep the cut this far inside the trim box
 *   alphaCutoff (128)  what counts as artwork
 *   marks (false)      margin and crop marks, as shapeCut
 *
 * Islands closer than 2 × offsetMm always merge into one outline (their borders overlap); up to
 * 2 × (offsetMm + filletMm) they merge when they face each other broadly. The outline never leaves the trim box.
 * A PNG without transparency gives the trim box itself.
 *
 * Returns a cut (see shapeCut) with `stats`: { islands, droppedSpecks, nodes, lengthMm, minSegmentMm,
 * maxSegmentMm, pxPerMm }.
 */
async function contourCut(png, { widthMm, heightMm, bleedMm = 0, offsetMm = 2, filletMm, minIslandMm = 1, smooth = true, holes = false, minHoleMm = 5, insetMm = 0, alphaCutoff = 128, toleranceMm = 0.05, marks = false, title = 'Contour cut' } = {}) {
  if (!(widthMm > 0 && heightMm > 0)) throw new Error('cut-lines: contourCut needs widthMm and heightMm (the trim size)');
  if (!(offsetMm >= 0)) throw new Error('cut-lines: bad offsetMm');
  const b = Math.max(0, Number(bleedMm) || 0);
  const pageW = widthMm + 2 * b;
  const pageH = heightMm + 2 * b;
  const ppm = Math.min(TRACE_PX_PER_MM, TRACE_MAX_PX / Math.max(pageW, pageH));
  const w = Math.max(1, Math.round(pageW * ppm));
  const h = Math.max(1, Math.round(pageH * ppm));
  const fillet = filletMm != null ? Math.max(0, filletMm) : Math.max(0.5, offsetMm / 2);

  // The artwork: where the print is opaque enough.
  const meta = await sharp(png, LIMIT).metadata();
  const mask = new Uint8Array(w * h);
  if (meta.hasAlpha) {
    const { data } = await sharp(png, LIMIT).ensureAlpha().extractChannel('alpha').resize(w, h, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
    const ch = data.length / (w * h);
    for (let i = 0; i < mask.length; i++) mask[i] = data[i * ch] >= alphaCutoff ? 1 : 0;
  } else {
    mask.fill(1);
  }
  const droppedSpecks = dropSpecks(mask, w, h, minIslandMm * ppm);

  // Grow by offset + fillet (a disc: round joins), then take the fillet off again: a closing, which rounds the
  // inside corners and fills the slivers between islands that nearly touch.
  let any = false;
  for (let i = 0; i < mask.length && !any; i++) any = !!mask[i];
  if (any) {
    const R = (offsetMm + fillet) * ppm;
    let d2 = distanceSq(mask, w, h);
    for (let i = 0; i < mask.length; i++) mask[i] = d2[i] <= R * R ? 1 : 0;
    if (fillet > 0) {
      const inv = new Uint8Array(w * h);
      for (let i = 0; i < inv.length; i++) inv[i] = mask[i] ? 0 : 1;
      d2 = distanceSq(inv, w, h);
      const K = fillet * ppm;
      for (let i = 0; i < mask.length; i++) if (mask[i] && d2[i] <= K * K) mask[i] = 0;
    }
    d2 = null;
  }

  // Clip to the trim box.
  const box = { x0: b + insetMm, y0: b + insetMm, x1: pageW - b - insetMm, y1: pageH - b - insetMm };
  const px0 = Math.round(box.x0 * ppm);
  const py0 = Math.round(box.y0 * ppm);
  const px1 = Math.round(box.x1 * ppm);
  const py1 = Math.round(box.y1 * ppm);
  const raw = Buffer.alloc(w * h * 2); // grey + alpha: the laser reads the alpha
  for (let y = py0; y < py1; y++) {
    for (let x = px0, i = y * w + px0; x < px1; x++, i++) if (mask[i]) raw[i * 2 + 1] = 255;
  }

  // Trace with the laser's tracer.
  const pieces = [];
  if (any) {
    const maskPng = await sharp(raw, { raw: { width: w, height: h, channels: 2 } }).png({ compressionLevel: 1 }).toBuffer();
    pieces.push(...readRings(await laser.cutSvg(maskPng, { widthMm: pageW, heightMm: pageH, laser: { kind: 'cut', pieces: 'many' } })));
  }

  const sigma = smooth === false || smooth === 0 ? 0 : typeof smooth === 'number' && smooth > 0 ? smooth : 0.3;
  // (The polygon needs a looser fit than the curves: at 0.05 mm it would keep every pixel stair of a slanted line.)
  const fit = { sigma, tol: sigma > 0 ? toleranceMm : Math.max(toleranceMm, 0.1), eps: 0.75 / ppm, curves: sigma > 0 };
  const m = marks ? MARK_MARGIN_MM : 0;
  const paths = [];
  let nodes = 0;
  let lengthMm = 0;
  let minSeg = Infinity;
  let maxSeg = 0;
  for (const piece of pieces) {
    const rings = [fitRing(piece.outer, box, fit)];
    if (!rings[0]) continue;
    if (holes) for (const hole of piece.holes) if (ringArea(hole) >= minHoleMm * minHoleMm) rings.push(fitRing(hole, box, fit));
    const good = rings.filter(Boolean);
    for (const r of good) {
      nodes += r.nodes;
      for (const s of r.segments) {
        const len = Math.hypot(s.to[0] - s.from[0], s.to[1] - s.from[1]);
        lengthMm += len;
        if (len < minSeg) minSeg = len;
        if (len > maxSeg) maxSeg = len;
      }
    }
    let d = good.map((r) => r.d).join('');
    if (m) d = shiftPath(d, m, m);
    paths.push({ d, role: 'cut', nodes: good.reduce((s, r) => s + r.nodes, 0) });
  }
  const trim = { x: m + b, y: m + b, w: widthMm, h: heightMm };
  return {
    widthMm: pageW + 2 * m,
    heightMm: pageH + 2 * m,
    view: [0, 0, pageW + 2 * m, pageH + 2 * m],
    trim,
    bleedMm: b,
    paths,
    guides: [],
    marks: marks ? cropMarks(trim, b) : [],
    title,
    stats: { islands: paths.length, droppedSpecks, nodes, lengthMm: r2(lengthMm), minSegmentMm: paths.length ? r2(minSeg) : 0, maxSegmentMm: r2(maxSeg), pxPerMm: r2(ppm), offsetMm, filletMm: fillet },
  };
}

/** Path data (absolute M/L/C/Z only, as fitRing writes it) moved by (dx, dy). */
function shiftPath(d, dx, dy) {
  let i = 0;
  return d.replace(/-?\d+(?:\.\d+)?/g, (v) => n(Number(v) + (i++ % 2 ? dy : dx)));
}

/** The artwork contour's cut file (SVG, mm, same coordinates as shapeCutSvg). Options as contourCut. */
async function contourCutSvg(png, opts = {}) {
  return cutSvg(await contourCut(png, opts));
}

/**
 * Points along path data made of absolute M, L, H, V, C and Z (what contourCut writes; rectangles of shapeCut
 * too): one polyline per subpath, curves sampled every `stepMm`. For checks and previews.
 */
function flattenPath(d, stepMm = 0.1) {
  const out = [];
  let cur = null;
  let pos = [0, 0];
  let start = [0, 0];
  for (const m of String(d).matchAll(/([MLHVCZ])([^MLHVCZ]*)/g)) {
    const v = (m[2].match(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g) || []).map(Number);
    if (m[1] === 'M') { cur = [[v[0], v[1]]]; out.push(cur); pos = [v[0], v[1]]; start = pos; for (let i = 2; i + 1 < v.length; i += 2) { pos = [v[i], v[i + 1]]; cur.push(pos); } }
    else if (m[1] === 'L') { for (let i = 0; i + 1 < v.length; i += 2) { pos = [v[i], v[i + 1]]; cur.push(pos); } }
    else if (m[1] === 'H') { for (const x of v) { pos = [x, pos[1]]; cur.push(pos); } }
    else if (m[1] === 'V') { for (const y of v) { pos = [pos[0], y]; cur.push(pos); } }
    else if (m[1] === 'C') {
      for (let i = 0; i + 5 < v.length; i += 6) {
        const p0 = pos;
        const p1 = [v[i], v[i + 1]];
        const p2 = [v[i + 2], v[i + 3]];
        const p3 = [v[i + 4], v[i + 5]];
        const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) + Math.hypot(p3[0] - p2[0], p3[1] - p2[1]);
        const steps = Math.max(2, Math.ceil(len / stepMm));
        for (let k = 1; k <= steps; k++) {
          const t = k / steps;
          const u = 1 - t;
          cur.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]);
        }
        pos = p3;
      }
    } else if (cur) { cur.push(start); pos = start; }
  }
  return out;
}

// ---------- PDF ----------
/**
 * A cut as a PDF at true size: the paths stroked 0.1 mm in a separation (spot) colour named "CutContour"
 * (alternate: 100 % magenta), which print-and-cut RIPs pick out as the cut line. TrimBox and BleedBox are set as
 * printfiles.printPdf sets them. `artwork` (the side's print PNG, bleed included) is drawn under the cut line:
 * one print-and-cut file.
 */
function cutPdf(cut, opts = {}) {
  // c7 (#210): pdfkit decodes a transparent artwork PNG synchronously; then the file is built on a worker thread.
  if (!onWorker && pngHasAlpha(opts.artwork)) return inWorker(__filename, '_cutPdfHere', [cut, opts]);
  return cutPdfHere(cut, opts);
}
function cutPdfHere(cut, { title = cut.title || 'Cut lines', artwork = null } = {}) {
  const [vx, vy, vw, vh] = cut.view || [0, 0, cut.widthMm, cut.heightMm];
  const W = vw * PT_PER_MM;
  const H = vh * PT_PER_MM;
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: [W, H], margin: 0, autoFirstPage: true, info: { Title: title, Creator: 'ebda3' } });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    const t = cut.trim;
    const b = cut.bleedMm || 0;
    const box = (x, y, w, h) => [(x - vx) * PT_PER_MM, H - (y - vy + h) * PT_PER_MM, (x - vx + w) * PT_PER_MM, H - (y - vy) * PT_PER_MM];
    doc.page.dictionary.data.BleedBox = box(t.x - b, t.y - b, t.w + 2 * b, t.h + 2 * b);
    doc.page.dictionary.data.TrimBox = box(t.x, t.y, t.w, t.h);
    doc.page.dictionary.data.ArtBox = box(t.x, t.y, t.w, t.h);
    doc.scale(PT_PER_MM).translate(-vx, -vy);
    if (artwork) doc.image(artwork, t.x - b, t.y - b, { width: t.w + 2 * b, height: t.h + 2 * b });
    if (cut.marks && cut.marks.length) {
      doc.lineWidth(MARK_STROKE_MM).strokeColor(K100);
      for (const [x0, y0, x1, y1] of cut.marks) doc.moveTo(x0, y0).lineTo(x1, y1).stroke();
    }
    doc.addSpotColor(CUT_LAYER, 0, 100, 0, 0);
    doc.lineWidth(CUT_STROKE_MM).lineJoin('round');
    for (const p of cut.paths) doc.path(p.d).stroke(CUT_LAYER);
    doc.end();
  });
}
/** The fixed shape as a PDF (arguments as shapeCut; `artwork` in the options puts the print under it). */
function shapeCutPdf(shapeOrProduct, sideOrOpts, sizeId, opts) {
  const o = (shapeOrProduct && Array.isArray(shapeOrProduct.shapes) ? sideOrOpts : opts) || {};
  return cutPdf(shapeCut(shapeOrProduct, sideOrOpts, sizeId, opts), { artwork: o.artwork || null, ...(o.title ? { title: o.title } : {}) });
}
/** The artwork contour as a PDF; `artwork: true` draws the PNG itself under the cut line. */
async function contourCutPdf(png, { artwork = false, ...opts } = {}) {
  return cutPdf(await contourCut(png, opts), { artwork: artwork === true ? png : artwork || null });
}

module.exports = {
  CUT_PRODUCTS,
  CUT_LAYER,
  CUT_COLOR,
  cutFormatsFor,
  shapeFor,
  shapeCut,
  shapeCutSvg,
  shapeCutPdf,
  contourCut,
  contourCutSvg,
  contourCutPdf,
  cutSvg,
  cutPdf,
  flattenPath,
  _cutPdfHere: cutPdfHere,
};
