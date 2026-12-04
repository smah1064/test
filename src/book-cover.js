'use strict';

/**
 * The cover of a bound book as ONE flat piece for the printer/binder: back + spine + front
 * (a "cover spread"), with crop marks, fold marks, TrimBox/BleedBox and a slug line.
 *
 *  - Soft cover: back | spine | front at the book's trim size, plus bleed all round.
 *  - Hard cover (case binding): the printed sheet that is glued round the boards:
 *    wrap | board | hinge | spine board | hinge | board | wrap, and a wrap above and below.
 *
 * A book bound on the left (English) has its FRONT on the RIGHT of the flat sheet (seen from the
 * printed side): back | spine | front. A book bound on the right (Arabic, `rtl`) is the other way
 * round: front | spine | back.
 *
 * EVERY NUMBER THAT DEPENDS ON THE BINDER IS AN ASSUMPTION (see ASSUMPTIONS below): typical trade
 * values, not facts about the shop's binder. The slug line on every cover says so. Replace them with
 * the binder's real numbers (edit ASSUMPTIONS, or pass `assumptions` to the functions).
 *
 * All sizes are in millimetres; x runs left to right and y top to bottom from the top-left corner
 * of the flat trim (the cut sheet), as seen from the printed side.
 */
const sharp = require('sharp');
const PDFDocument = require('pdfkit');
const { MARK_FONT, MARK_FONT_BOLD, K100 } = require('./pdf-slug');

const MM = 72 / 25.4; // points per millimetre
const round = (v, d = 3) => Math.round(v * 10 ** d) / 10 ** d;

/**
 * ASSUMPTIONS: nothing here was measured or confirmed by a binder. Each one is a question for the binder.
 */
const ASSUMPTIONS = Object.freeze({
  /**
   * Thickness of ONE SHEET (= 2 pages) of the inside paper, in mm, by paper name. Typical catalogue
   * values; the real figure comes from the paper's data sheet (caliper) or from measuring a dummy.
   */
  paperSheetMm: Object.freeze({
    coated130: 0.10, // 130 gsm coated (silk/gloss)
    coated150: 0.12, // 150 gsm coated
    coated170: 0.14, // 170 gsm coated
    coated200: 0.17, // 200 gsm coated
    offset120: 0.15, // 120 gsm uncoated (takes crayons and pencils: colouring pages)
    offset150: 0.19, // 150 gsm uncoated
  }),
  /** The paper used when none is named. */
  defaultPaper: 'coated170',

  // ----- soft cover -----
  /** Thickness of the soft cover's card, in mm (about 300 gsm). Added twice to the spine when softSpineIncludesCover. */
  softCoverCardMm: 0.3,
  /** Does the soft cover's spine width include the two thicknesses of the cover card? (Most binders: no, block only.) */
  softSpineIncludesCover: false,
  /** Bleed round a soft cover, in mm. */
  softBleedMm: 3,

  // ----- hard cover (case) -----
  /** Grey board thickness, in mm (2 to 3 is usual). */
  hardBoardMm: 2.5,
  /** Paper turned in over the board edges on all four sides, in mm (15 to 20 is usual). */
  hardWrapMm: 15,
  /** The gap between each cover board and the spine board (the hinge/joint), in mm (6 to 8 is usual). */
  hardHingeMm: 7,
  /** How far the boards stick out past the book block at the top, the bottom and the fore edge, in mm. */
  hardOverhangMm: 3,
  /** Endpapers and glue added to the block's thickness for a hard cover, in mm (two folded endpapers). */
  hardEndpapersMm: 0.6,
  /** Spine board width = block thickness + this many board thicknesses (2: one each side). */
  hardSpineBoardsAdded: 2,
  /** Extra print beyond the cut edge of the hard cover's sheet, in mm (for the guillotine). */
  hardBleedMm: 3,

  // ----- spine text -----
  /** The narrowest spine that gets a title, in mm (narrower spines are too small to hit when folding). */
  minSpineForTextMm: 6,
  /** Clear space kept each side of the spine text, in mm. */
  spineTextMarginMm: 1.5,

  // ----- page art -----
  /** Bleed the page pictures carry on every side, in mm (src/books.js BLEED_IN = 1/8 inch). */
  artBleedMm: 3.175,
});

/** The marks' own sizes (the shop's choice, not the binder's). */
const MARKS = Object.freeze({
  marginMm: 12, // white margin round the bleed that holds the marks and the slug
  gapMm: 1, // between the bleed's edge and a mark
  cropMm: 5, // crop mark length
  foldMm: 3.5, // fold mark length (dashed)
});

const settings = (over) => ({ ...ASSUMPTIONS, ...(over || {}) });

/** Thickness of one sheet, in mm: a paper name from ASSUMPTIONS.paperSheetMm, a number (mm), or { sheetMm }. */
function sheetMm(paper, A = ASSUMPTIONS) {
  if (typeof paper === 'number') {
    if (!(paper > 0)) throw new RangeError('paper thickness must be above 0 mm');
    return paper;
  }
  if (paper && typeof paper === 'object') return sheetMm(paper.sheetMm, A);
  const name = paper || A.defaultPaper;
  if (!Object.hasOwn(A.paperSheetMm, name)) throw new RangeError(`unknown paper "${name}"`);
  return A.paperSheetMm[name];
}

/**
 * Thickness of the book block, in mm: `pages` inside pages (NOT counting the cover's own four pages),
 * two pages to a sheet. An odd count is rounded up to whole sheets.
 * `paper`: a name from ASSUMPTIONS.paperSheetMm (default ASSUMPTIONS.defaultPaper), a number of mm per sheet,
 * or { sheetMm }. ASSUMED paper thickness unless you pass the binder's figure.
 */
function spineWidthMm(pages, paper, assumptions) {
  if (!Number.isFinite(pages) || pages < 0) throw new RangeError('pages must be 0 or more');
  return round(Math.ceil(pages / 2) * sheetMm(paper, settings(assumptions)));
}

/**
 * The flat cover's measurements.
 *   trimWmm, trimHmm  the book's page size (one page, without bleed)
 *   pages             inside pages (the block; the cover's own pages are not counted)
 *   cover             'soft' | 'hard'
 *   rtl               true: bound on the right (Arabic): front | spine | back. false: back | spine | front
 *   paper             see spineWidthMm
 *   spineMm           the binder's own spine width (soft) / spine board width (hard), replacing the calculated one
 *   assumptions       values replacing ASSUMPTIONS (the binder's real numbers)
 *
 * Returns (mm, from the flat trim's top-left corner):
 *   flatWmm, flatHmm  the cut size of the sheet (the TrimBox)
 *   bleedMm           print beyond the cut size
 *   blockMm           thickness of the pages (hard: endpapers included)
 *   spineMm           soft: the spine's width; hard: the spine board's width
 *   order             the panels left to right: ['back','spine','front'], flipped for rtl
 *   panels            { back, spine, front }: { x, y, w, h }. Soft: the page-size panels. Hard: the boards.
 *   art               { back, front }: { trim: the page's trim box on the sheet, clip: the area its picture fills }
 *   spineFill         the area filled with the spine colour (hard: both hinges and the spine board)
 *   folds             [{ x | y, kind }]: fold lines (soft: the two spine folds; hard: board edges and spine board edges)
 *   hard: wrapMm, hingeMm, overhangMm, boardMm, boardWmm, boardHmm, hinges [{x,y,w,h}]
 *   assumed           the names and values of the ASSUMPTIONS used
 *   warnings          things to settle with the binder for this very book
 */
function coverSpec({ trimWmm, trimHmm, pages, cover = 'soft', rtl = false, paper, spineMm, assumptions } = {}) {
  if (!(trimWmm > 0) || !(trimHmm > 0)) throw new RangeError('trimWmm and trimHmm must be above 0');
  if (cover !== 'soft' && cover !== 'hard') throw new RangeError('cover must be "soft" or "hard"');
  const A = settings(assumptions);
  const hard = cover === 'hard';
  const given = Number.isFinite(spineMm) && spineMm >= 0;
  const warnings = [];
  const assumed = {};
  const use = (k) => { assumed[k] = A[k]; return A[k]; };
  if (pages % 2) warnings.push(`${pages} inside pages is odd: counted as ${pages + 1} (a sheet has two pages)`);

  let blockMm = spineWidthMm(pages, paper, A);
  if (!given) assumed.paperSheetMm = sheetMm(paper, A);
  if (!given && typeof paper !== 'number') assumed.paper = (paper && paper.sheetMm) ? 'given' : paper || use('defaultPaper');

  let spec;
  if (!hard) {
    const bleed = use('softBleedMm');
    const spine = given ? spineMm : round(blockMm + (use('softSpineIncludesCover') ? 2 * use('softCoverCardMm') : 0));
    const flatW = round(2 * trimWmm + spine);
    const flatH = round(trimHmm);
    const left = { x: 0, y: 0, w: trimWmm, h: trimHmm };
    const right = { x: round(trimWmm + spine), y: 0, w: trimWmm, h: trimHmm };
    const clip = (p, outerLeft) => ({ x: outerLeft ? -bleed : p.x, y: -bleed, w: p.w + bleed, h: flatH + 2 * bleed });
    spec = {
      flatWmm: flatW, flatHmm: flatH, bleedMm: bleed, spineMm: spine,
      panels: { [rtl ? 'front' : 'back']: left, spine: { x: trimWmm, y: 0, w: spine, h: trimHmm }, [rtl ? 'back' : 'front']: right },
      art: { [rtl ? 'front' : 'back']: { trim: left, clip: clip(left, true) }, [rtl ? 'back' : 'front']: { trim: right, clip: clip(right, false) } },
      spineFill: { x: trimWmm, y: -bleed, w: spine, h: flatH + 2 * bleed },
      folds: [{ x: trimWmm, kind: 'spine' }, { x: round(trimWmm + spine), kind: 'spine' }],
    };
    if (spine < 3) warnings.push(`spine ${spine} mm is too thin to glue (perfect binding): a book this thin is usually stapled (saddle stitch, no spine); ask the binder how the soft cover is bound`);
  } else {
    const board = use('hardBoardMm');
    const wrap = use('hardWrapMm');
    const hinge = use('hardHingeMm');
    const over = use('hardOverhangMm');
    const bleed = use('hardBleedMm');
    if (!given) blockMm = round(blockMm + use('hardEndpapersMm'));
    const spine = given ? spineMm : round(blockMm + use('hardSpineBoardsAdded') * board);
    const boardW = round(trimWmm + over); // overhang at the fore edge only; the spine edge of the board meets the hinge
    const boardH = round(trimHmm + 2 * over);
    const flatW = round(2 * wrap + 2 * boardW + 2 * hinge + spine);
    const flatH = round(2 * wrap + boardH);
    const left = { x: wrap, y: wrap, w: boardW, h: boardH };
    const hingeL = { x: round(wrap + boardW), y: wrap, w: hinge, h: boardH };
    const spineP = { x: round(hingeL.x + hinge), y: wrap, w: spine, h: boardH };
    const hingeR = { x: round(spineP.x + spine), y: wrap, w: hinge, h: boardH };
    const right = { x: round(hingeR.x + hinge), y: wrap, w: boardW, h: boardH };
    // The page's trim box on the sheet: inside the board by the overhang at the top, the bottom and the fore edge.
    const trimOf = (b, outerLeft) => ({ x: outerLeft ? round(b.x + over) : b.x, y: round(wrap + over), w: trimWmm, h: trimHmm });
    const clip = (b, outerLeft) => ({ x: outerLeft ? -bleed : b.x, y: -bleed, w: round(b.w + wrap + bleed), h: round(flatH + 2 * bleed) });
    spec = {
      flatWmm: flatW, flatHmm: flatH, bleedMm: bleed, spineMm: spine,
      wrapMm: wrap, hingeMm: hinge, overhangMm: over, boardMm: board, boardWmm: boardW, boardHmm: boardH,
      panels: { [rtl ? 'front' : 'back']: left, spine: spineP, [rtl ? 'back' : 'front']: right },
      hinges: [hingeL, hingeR],
      art: {
        [rtl ? 'front' : 'back']: { trim: trimOf(left, true), clip: clip(left, true) },
        [rtl ? 'back' : 'front']: { trim: trimOf(right, false), clip: clip(right, false) },
      },
      spineFill: { x: hingeL.x, y: -bleed, w: round(2 * hinge + spine), h: round(flatH + 2 * bleed) },
      folds: [
        { x: wrap, kind: 'board' }, { x: hingeL.x, kind: 'hinge' }, { x: spineP.x, kind: 'spine' },
        { x: hingeR.x, kind: 'spine' }, { x: right.x, kind: 'hinge' }, { x: round(right.x + boardW), kind: 'board' },
        { y: wrap, kind: 'board' }, { y: round(wrap + boardH), kind: 'board' },
      ],
    };
  }
  if (given) warnings.push(`spine width ${spineMm} mm was given, not calculated`);
  return {
    cover, rtl: Boolean(rtl), pages, trimWmm, trimHmm, blockMm,
    order: rtl ? ['front', 'spine', 'back'] : ['back', 'spine', 'front'],
    ...spec,
    spineGiven: given,
    assumed, warnings,
  };
}

/**
 * The PDF page for a cover: its size and boxes in points. `trimBox` and `bleedBox` are PDF boxes
 * ([x0, y0, x1, y1], origin bottom-left; the margins are the same on every side); `ox`, `oy`: where the
 * flat trim's top-left corner is on the page (pdfkit's top-left origin).
 */
function coverPage(spec) {
  const off = (MARKS.marginMm + spec.bleedMm) * MM;
  const m = MARKS.marginMm * MM;
  const W = spec.flatWmm * MM + 2 * off;
  const H = spec.flatHmm * MM + 2 * off;
  return { widthPt: W, heightPt: H, ox: off, oy: off, trimBox: [off, off, W - off, H - off], bleedBox: [m, m, W - m, H - m] };
}

/**
 * The marks, as lines in page points (pdfkit's top-left origin): { x1, y1, x2, y2, kind: 'crop' | 'fold' }.
 * Crop marks at the four corners of the flat trim; fold marks (drawn dashed) at the top and bottom (and, for the
 * hard cover's top and bottom board edges, at the left and right). All of them start past the bleed, in the margin.
 */
function coverMarks(spec) {
  const pg = coverPage(spec);
  const x0 = pg.ox;
  const y0 = pg.oy;
  const x1 = x0 + spec.flatWmm * MM;
  const y1 = y0 + spec.flatHmm * MM;
  const gap = (spec.bleedMm + MARKS.gapMm) * MM;
  const out = [];
  for (const [x, sx] of [[x0, -1], [x1, 1]]) {
    for (const [y, sy] of [[y0, -1], [y1, 1]]) {
      out.push({ kind: 'crop', x1: x + sx * gap, y1: y, x2: x + sx * (gap + MARKS.cropMm * MM), y2: y });
      out.push({ kind: 'crop', x1: x, y1: y + sy * gap, x2: x, y2: y + sy * (gap + MARKS.cropMm * MM) });
    }
  }
  const len = MARKS.foldMm * MM;
  for (const f of spec.folds) {
    if (f.x !== undefined) {
      const x = x0 + f.x * MM;
      out.push({ kind: 'fold', what: f.kind, x1: x, y1: y0 - gap, x2: x, y2: y0 - gap - len });
      out.push({ kind: 'fold', what: f.kind, x1: x, y1: y1 + gap, x2: x, y2: y1 + gap + len });
    } else {
      const y = y0 + f.y * MM;
      out.push({ kind: 'fold', what: f.kind, x1: x0 - gap, y1: y, x2: x0 - gap - len, y2: y });
      out.push({ kind: 'fold', what: f.kind, x1: x1 + gap, y1: y, x2: x1 + gap + len, y2: y });
    }
  }
  return out;
}

/** The slug line printed under the cover: what it is, its sizes, and that the binder's values are assumed. */
function coverSlug(spec, label = '') {
  const mm = (v) => `${round(v, 1)} mm`;
  const parts = [
    label,
    `${spec.cover.toUpperCase()} COVER SPREAD (${spec.order.join(' | ')}${spec.rtl ? ', bound on the right' : ', bound on the left'})`,
    `${spec.pages} inside pages`,
    spec.cover === 'hard' ? `spine board ${mm(spec.spineMm)} (block ${mm(spec.blockMm)})` : `spine ${mm(spec.spineMm)}`,
    `page ${mm(spec.trimWmm)} x ${mm(spec.trimHmm)}`,
    `flat cut size ${mm(spec.flatWmm)} x ${mm(spec.flatHmm)} + ${mm(spec.bleedMm)} bleed`,
    ...(spec.cover === 'hard' ? [`boards ${mm(spec.boardWmm)} x ${mm(spec.boardHmm)} x ${mm(spec.boardMm)}`, `turn-in ${mm(spec.wrapMm)}`, `hinge ${mm(spec.hingeMm)}`, `overhang ${mm(spec.overhangMm)}`] : []),
    'ASSUMED VALUES, CONFIRM WITH THE BINDER',
  ];
  return parts.filter(Boolean).join(' · ');
}

const hexOf = (rgb) => '#' + rgb.map((c) => Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, '0')).join('');
const isDark = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 < 0.55;
};

/**
 * A page picture (trim + its own bleed on every side) made big enough to fill its area of the cover.
 * Where the area goes past the picture (a hard cover's turn-in), the picture is continued by MIRRORING it at its
 * own edge (`extend: 'mirror'`), or by repeating its edge pixels (`extend: 'edge'`).
 * Returns { jpg, x, y, w, h } (mm on the sheet).
 */
async function panelArt(img, { trim, clip }, artBleed, extend) {
  const meta = await sharp(img).metadata();
  const ppmX = meta.width / (trim.w + 2 * artBleed);
  const ppmY = meta.height / (trim.h + 2 * artBleed);
  const have = { x: trim.x - artBleed, y: trim.y - artBleed, w: trim.w + 2 * artBleed, h: trim.h + 2 * artBleed };
  const px = (mm, ppm) => Math.max(0, Math.ceil(mm * ppm - 1e-6));
  const ext = {
    left: px(have.x - clip.x, ppmX),
    right: px(clip.x + clip.w - (have.x + have.w), ppmX),
    top: px(have.y - clip.y, ppmY),
    bottom: px(clip.y + clip.h - (have.y + have.h), ppmY),
  };
  let out = sharp(img).flatten({ background: '#ffffff' });
  if (ext.left || ext.right || ext.top || ext.bottom) out = out.extend({ ...ext, extendWith: extend === 'edge' ? 'copy' : 'mirror' });
  const jpg = await out.withIccProfile('srgb').jpeg({ quality: 92, chromaSubsampling: '4:4:4' }).toBuffer();
  return {
    jpg,
    x: have.x - ext.left / ppmX,
    y: have.y - ext.top / ppmY,
    w: (meta.width + ext.left + ext.right) / ppmX,
    h: (meta.height + ext.top + ext.bottom) / ppmY,
  };
}

/** The average colour of the picture's edge strip on its spine side ('left' | 'right'), as #rrggbb. */
async function edgeColour(img, side) {
  const meta = await sharp(img).metadata();
  const w = Math.max(1, Math.round(meta.width * 0.02));
  const st = await sharp(img).flatten({ background: '#ffffff' }).extract({ left: side === 'left' ? 0 : meta.width - w, top: 0, width: w, height: meta.height }).stats();
  return hexOf(st.channels.slice(0, 3).map((c) => c.mean));
}

/**
 * The cover spread as a one-page print PDF (a Buffer).
 *   front, back   the cover pages' pictures (Buffers: JPEG/PNG), each the page's trim PLUS `artBleedMm` of bleed on
 *                 every side, as src/books.js renders its pages (renderPage(data, i, PRINT_PX))
 *   spineColor    '#rrggbb' for the spine (hard: the hinges too). Default: the colour of the back cover's edge
 *                 next to the spine, so the back's colour runs round the spine.
 *   spineImage    a picture for the spine instead (stretched over the spine, bleed included)
 *   title         printed along the spine, top to bottom, when the spine is at least minSpineForTextMm wide
 *                 (Latin letters only: pdfkit's built-in font; anything else is left off)
 *   label         starts the slug line (order number, product)
 *   extend        how the art is continued into a hard cover's turn-in: 'mirror' (default) or 'edge'
 *   artBleedMm    the bleed the pictures carry (default ASSUMPTIONS.artBleedMm = 1/8 inch)
 *
 * Why mirror: the book pages carry only 1/8 inch of bleed, a hard cover needs 15 mm or more round the boards.
 * Mirroring keeps colour and texture continuous at the board's edge, so a wrap that lands a millimetre off shows
 * no line; repeating the edge pixels draws streaks on an illustrated cover, and enlarging the art would move the
 * title and the child's face towards the edges. What is mirrored sits on the inside of the boards, under the endpaper.
 */
async function coverSpreadPdf({ front, back, spineColor, spineImage, title = '', label = '', extend = 'mirror', artBleedMm, pdfTitle } = {}, spec) {
  if (!front || !back) throw new TypeError('front and back pictures are needed');
  if (!spec || !spec.panels) throw new TypeError('spec (from coverSpec) is needed');
  const artBleed = artBleedMm ?? ASSUMPTIONS.artBleedMm;
  const pg = coverPage(spec);
  const X = (mm) => pg.ox + mm * MM;
  const Y = (mm) => pg.oy + mm * MM;
  // The back cover's edge that meets the spine: its right edge when the back is the left panel.
  const backSpineSide = spec.order[0] === 'back' ? 'right' : 'left';
  const colour = /^#[0-9a-f]{6}$/i.test(spineColor || '') ? spineColor : await edgeColour(back, backSpineSide);
  const [f, b] = await Promise.all([panelArt(front, spec.art.front, artBleed, extend), panelArt(back, spec.art.back, artBleed, extend)]);
  const spineJpg = spineImage ? await sharp(spineImage).flatten({ background: '#ffffff' }).withIccProfile('srgb').jpeg({ quality: 92, chromaSubsampling: '4:4:4' }).toBuffer() : null;

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: [pg.widthPt, pg.heightPt], margin: 0, autoFirstPage: true, info: { Title: pdfTitle || label || 'Book cover spread', Creator: 'ebda3' } });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.page.dictionary.data.BleedBox = pg.bleedBox;
    doc.page.dictionary.data.TrimBox = pg.trimBox;
    doc.page.dictionary.data.ArtBox = pg.trimBox;

    // The spine colour (hard: across both hinges), then the two covers, each cut off at its own area.
    const s = spec.spineFill;
    // (The colour goes half a millimetre under each cover, so no white hairline shows where they meet.)
    doc.rect(X(s.x - 0.5), Y(s.y), (s.w + 1) * MM, s.h * MM).fill(colour);
    for (const [art, where] of [[b, spec.art.back], [f, spec.art.front]]) {
      const c = where.clip;
      doc.save();
      doc.rect(X(c.x), Y(c.y), c.w * MM, c.h * MM).clip();
      doc.image(art.jpg, X(art.x), Y(art.y), { width: art.w * MM, height: art.h * MM });
      doc.restore();
    }
    const sp = spec.panels.spine;
    if (spineJpg && sp.w > 0) doc.image(spineJpg, X(sp.x), Y(s.y), { width: sp.w * MM, height: s.h * MM });

    // The title along the spine, reading from top to bottom (it reads upright when the book lies face up).
    const text = String(title || '').trim();
    const room = sp.w - 2 * ASSUMPTIONS.spineTextMarginMm;
    if (text && /^[\x20-\x7e -ÿ]+$/.test(text) && sp.w >= ASSUMPTIONS.minSpineForTextMm && room > 0) {
      doc.font(MARK_FONT_BOLD);
      let size = Math.min(14, room * MM * 0.9);
      const maxLen = (sp.h - 20) * MM;
      doc.fontSize(size);
      if (doc.widthOfString(text) > maxLen) { size *= maxLen / doc.widthOfString(text); doc.fontSize(size); }
      const tw = doc.widthOfString(text);
      doc.save();
      doc.translate(X(sp.x + sp.w / 2), Y(sp.y + sp.h / 2)).rotate(90);
      doc.fillColor(isDark(colour) ? '#ffffff' : K100).text(text, -tw / 2, -size * 0.36, { lineBreak: false });
      doc.restore();
    }

    // Marks: solid crop marks at the flat trim's corners, dashed fold marks; all in the margin.
    doc.lineWidth(0.25).strokeColor(K100);
    for (const m of coverMarks(spec)) {
      if (m.kind === 'fold') doc.dash(1.5, { space: 1 }); else doc.undash();
      doc.moveTo(m.x1, m.y1).lineTo(m.x2, m.y2).stroke();
    }
    doc.undash();
    doc.font(MARK_FONT).fontSize(6).fillColor(K100);
    const folds = spec.cover === 'hard'
      ? 'Dashed marks: board edges (turn-in), hinges and spine board. Solid marks: cut.'
      : 'Dashed marks: spine folds. Solid marks: cut.';
    doc.text(folds, pg.bleedBox[0], 6, { lineBreak: false });
    const slug = coverSlug(spec, label);
    const maxW = pg.widthPt - 2 * pg.bleedBox[0];
    let size = 6;
    if (doc.widthOfString(slug) > maxW) size = Math.max(3.5, (6 * maxW) / doc.widthOfString(slug));
    doc.fontSize(size).text(slug, pg.bleedBox[0], pg.heightPt - 12, { lineBreak: false });
    doc.end();
  });
}

module.exports = { ASSUMPTIONS, MARKS, MM, spineWidthMm, coverSpec, coverPage, coverMarks, coverSlug, coverSpreadPdf };
