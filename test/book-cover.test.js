'use strict';

// The cover spread of a bound book (src/book-cover.js): spine width, panel positions, and the print PDF.
const test = require('node:test');
const assert = require('node:assert/strict');
const sharp = require('sharp');
const books = require('../src/books');
const cover = require('../src/book-cover');

const { ASSUMPTIONS: A, MM } = cover;
const TRIM = books.TRIM_IN * 25.4; // 203.2 mm
const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);

/** The real books: their inside pages (the printed pages without the front and back cover). */
const REAL = Object.values(books.BOOKS).map((book) => {
  const printed = books.printPages(book);
  return { book, inside: printed.length - 2 };
});

/** A stand-in page picture (trim + 1/8 inch bleed), small so the tests are quick. */
const page = (hex, px = 330) => sharp({ create: { width: px, height: px, channels: 3, background: hex } }).jpeg().toBuffer();

/** A PDF box of the first page, e.g. box(pdf, 'TrimBox') -> [x0, y0, x1, y1]. */
function box(pdf, name) {
  const m = new RegExp(`/${name} \\[([^\\]]+)\\]`).exec(pdf.toString('latin1'));
  assert.ok(m, `${name} is in the PDF`);
  return m[1].trim().split(/\s+/).map(Number);
}

test('the real books: a front cover first, a back cover last, an even number of inside pages', () => {
  assert.deepEqual(REAL.map((r) => [r.book.id, r.inside]), [['space-hero', 12], ['dream-jobs', 16]]);
  for (const { book } of REAL) {
    assert.equal(book.pages[0].type, 'cover');
    assert.equal(book.pages.at(-1).type, 'back');
  }
});

test('spine width: grows with the pages, whole sheets, the paper named or given', () => {
  assert.equal(cover.spineWidthMm(0), 0);
  let last = 0;
  for (const pages of [4, 12, 16, 32, 64, 120]) {
    const w = cover.spineWidthMm(pages);
    assert.ok(w > last, `${pages} pages is thicker than fewer`);
    last = w;
  }
  near(cover.spineWidthMm(12), 6 * A.paperSheetMm[A.defaultPaper]);
  near(cover.spineWidthMm(12, 'offset120'), 6 * A.paperSheetMm.offset120);
  near(cover.spineWidthMm(100, 0.1), 5); // the binder's own figure: mm per sheet
  near(cover.spineWidthMm(100, { sheetMm: 0.2 }), 10);
  assert.equal(cover.spineWidthMm(13), cover.spineWidthMm(14)); // an odd page still takes a whole sheet
  near(cover.spineWidthMm(12, null, { paperSheetMm: { x: 0.5 }, defaultPaper: 'x' }), 3); // replaced assumptions
  assert.throws(() => cover.spineWidthMm(12, 'nosuchpaper'), RangeError);
  assert.throws(() => cover.spineWidthMm(-2), RangeError);
});

test('soft cover: flat size = back + spine + front exactly, bleed all round', () => {
  for (const pages of [12, 16, 64]) {
    const s = cover.coverSpec({ trimWmm: TRIM, trimHmm: TRIM, pages, cover: 'soft', rtl: false });
    near(s.spineMm, cover.spineWidthMm(pages));
    near(s.flatWmm, s.panels.back.w + s.panels.spine.w + s.panels.front.w);
    near(s.flatWmm, 2 * TRIM + s.spineMm);
    assert.equal(s.flatHmm, TRIM);
    assert.equal(s.bleedMm, A.softBleedMm);
    // The panels touch: back, then the spine, then the front.
    assert.equal(s.panels.back.x, 0);
    near(s.panels.spine.x, s.panels.back.w);
    near(s.panels.front.x, s.panels.spine.x + s.panels.spine.w);
    near(s.panels.front.x + s.panels.front.w, s.flatWmm);
    for (const p of ['back', 'front']) assert.deepEqual([s.panels[p].w, s.panels[p].h], [TRIM, TRIM]);
    assert.deepEqual(s.folds.map((f) => f.kind), ['spine', 'spine']);
  }
});

test('hard cover: flat size = wrap + board + hinge + spine board + hinge + board + wrap exactly', () => {
  const s = cover.coverSpec({ trimWmm: TRIM, trimHmm: TRIM, pages: 12, cover: 'hard', rtl: false });
  near(s.boardWmm, TRIM + A.hardOverhangMm);
  near(s.boardHmm, TRIM + 2 * A.hardOverhangMm);
  near(s.blockMm, cover.spineWidthMm(12) + A.hardEndpapersMm);
  near(s.spineMm, s.blockMm + A.hardSpineBoardsAdded * A.hardBoardMm);
  near(s.flatWmm, 2 * A.hardWrapMm + s.panels.back.w + 2 * A.hardHingeMm + s.panels.spine.w + s.panels.front.w);
  near(s.flatHmm, 2 * A.hardWrapMm + s.boardHmm);
  // Left to right with no gaps: wrap, board, hinge, spine board, hinge, board, wrap.
  const run = [s.panels.back, s.hinges[0], s.panels.spine, s.hinges[1], s.panels.front];
  let x = A.hardWrapMm;
  for (const p of run) { near(p.x, x); x += p.w; }
  near(x + A.hardWrapMm, s.flatWmm);
  // The page's trim sits inside the board by the overhang (top, bottom, fore edge) and meets the board's hinge edge.
  near(s.art.back.trim.x, s.panels.back.x + A.hardOverhangMm);
  near(s.art.front.trim.x, s.panels.front.x);
  near(s.art.front.trim.x + TRIM + A.hardOverhangMm, s.panels.front.x + s.panels.front.w);
  near(s.art.front.trim.y, A.hardWrapMm + A.hardOverhangMm);
  // The art fills its board and the whole turn-in, out to the bleed.
  near(s.art.front.clip.x + s.art.front.clip.w, s.flatWmm + s.bleedMm);
  near(s.art.back.clip.x, -s.bleedMm);
  // Everything binder-dependent is reported as assumed.
  for (const k of ['hardBoardMm', 'hardWrapMm', 'hardHingeMm', 'hardOverhangMm', 'hardEndpapersMm', 'paperSheetMm']) assert.ok(k in s.assumed, k);
});

test('the binder\'s own numbers replace the assumptions', () => {
  const s = cover.coverSpec({ trimWmm: 200, trimHmm: 200, pages: 16, cover: 'hard', assumptions: { hardBoardMm: 3, hardWrapMm: 20, hardHingeMm: 8, hardOverhangMm: 2 }, paper: 0.2 });
  near(s.spineMm, 8 * 0.2 + A.hardEndpapersMm + 2 * 3);
  near(s.flatWmm, 2 * 20 + 2 * 202 + 2 * 8 + s.spineMm);
  near(s.flatHmm, 2 * 20 + 204);
  const given = cover.coverSpec({ trimWmm: 200, trimHmm: 200, pages: 16, cover: 'soft', spineMm: 4 });
  assert.equal(given.spineMm, 4);
  near(given.flatWmm, 404);
  assert.ok(given.warnings.some((w) => /given/.test(w)));
});

test('rtl (bound on the right) flips the panels: front | spine | back', () => {
  for (const kind of ['soft', 'hard']) {
    const ltr = cover.coverSpec({ trimWmm: TRIM, trimHmm: TRIM, pages: 16, cover: kind, rtl: false });
    const rtl = cover.coverSpec({ trimWmm: TRIM, trimHmm: TRIM, pages: 16, cover: kind, rtl: true });
    assert.deepEqual(ltr.order, ['back', 'spine', 'front']);
    assert.deepEqual(rtl.order, ['front', 'spine', 'back']);
    assert.ok(ltr.panels.back.x < ltr.panels.spine.x && ltr.panels.spine.x < ltr.panels.front.x);
    assert.ok(rtl.panels.front.x < rtl.panels.spine.x && rtl.panels.spine.x < rtl.panels.back.x);
    // The same sheet, mirrored: sizes and the spine's place don't change.
    assert.deepEqual([rtl.flatWmm, rtl.flatHmm, rtl.spineMm], [ltr.flatWmm, ltr.flatHmm, ltr.spineMm]);
    assert.deepEqual(rtl.panels.spine, ltr.panels.spine);
    assert.deepEqual(rtl.panels.front, ltr.panels.back);
    assert.deepEqual(rtl.art.front, ltr.art.back);
  }
});

test('a thin soft spine and an odd page count are flagged for the binder', () => {
  const s = cover.coverSpec({ trimWmm: TRIM, trimHmm: TRIM, pages: 12, cover: 'soft' });
  assert.ok(s.spineMm < 3);
  assert.ok(s.warnings.some((w) => /saddle stitch/.test(w)));
  assert.ok(cover.coverSpec({ trimWmm: TRIM, trimHmm: TRIM, pages: 15, cover: 'soft' }).warnings.some((w) => /odd/.test(w)));
  assert.throws(() => cover.coverSpec({ trimWmm: TRIM, trimHmm: TRIM, pages: 12, cover: 'spiral' }), RangeError);
});

test('PDF page: size in points, TrimBox = the flat cut size, BleedBox = + bleed, marks outside both', () => {
  for (const kind of ['soft', 'hard']) {
    for (const rtl of [false, true]) {
      const s = cover.coverSpec({ trimWmm: TRIM, trimHmm: TRIM, pages: 16, cover: kind, rtl });
      const pg = cover.coverPage(s);
      near(pg.widthPt, (s.flatWmm + 2 * s.bleedMm + 2 * cover.MARKS.marginMm) * MM, 1e-6);
      near(pg.heightPt, (s.flatHmm + 2 * s.bleedMm + 2 * cover.MARKS.marginMm) * MM, 1e-6);
      const [tx0, ty0, tx1, ty1] = pg.trimBox;
      near(tx1 - tx0, s.flatWmm * MM);
      near(ty1 - ty0, s.flatHmm * MM);
      const [bx0, by0, bx1, by1] = pg.bleedBox;
      near(tx0 - bx0, s.bleedMm * MM);
      near(by1 - ty1, s.bleedMm * MM);
      const marks = cover.coverMarks(s);
      assert.equal(marks.filter((m) => m.kind === 'crop').length, 8);
      assert.equal(marks.filter((m) => m.kind === 'fold').length, 2 * s.folds.length);
      for (const m of marks) {
        // Each mark lies wholly on one side of the bleed box (so also of the trim box), and on the page.
        const outside = (Math.max(m.x1, m.x2) < bx0) || (Math.min(m.x1, m.x2) > bx1) || (Math.max(m.y1, m.y2) < by0) || (Math.min(m.y1, m.y2) > by1);
        assert.ok(outside, `mark ${JSON.stringify(m)} is outside the bleed`);
        for (const v of [m.x1, m.x2]) assert.ok(v >= 0 && v <= pg.widthPt);
        for (const v of [m.y1, m.y2]) assert.ok(v >= 0 && v <= pg.heightPt);
      }
      // Fold marks point at the folds: the spine's two edges are among them.
      const xs = marks.filter((m) => m.kind === 'fold' && m.x1 === m.x2).map((m) => m.x1);
      for (const x of [s.panels.spine.x, s.panels.spine.x + s.panels.spine.w]) assert.ok(xs.some((v) => Math.abs(v - (pg.ox + x * MM)) < 1e-6));
    }
  }
});

test('the slug line says the pages, the spine width and that the values are assumed', () => {
  const s = cover.coverSpec({ trimWmm: TRIM, trimHmm: TRIM, pages: 16, cover: 'hard' });
  const slug = cover.coverSlug(s, 'EB-1001 storybook');
  assert.match(slug, /^EB-1001 storybook · HARD COVER SPREAD \(back \| spine \| front, bound on the left\)/);
  assert.match(slug, /16 inside pages/);
  assert.ok(slug.includes(`spine board ${Math.round(s.spineMm * 10) / 10} mm`));
  assert.match(slug, /ASSUMED VALUES, CONFIRM WITH THE BINDER$/);
  assert.match(cover.coverSlug(cover.coverSpec({ trimWmm: TRIM, trimHmm: TRIM, pages: 16, cover: 'soft', rtl: true })), /front \| spine \| back, bound on the right/);
});

test('builds a one-page PDF for soft and hard covers of the real books (8 x 8 inch, 12 and 16 inside pages)', async () => {
  const [front, back] = await Promise.all([page('#3355aa'), page('#1c2a55')]);
  for (const { book, inside } of REAL) {
    for (const kind of ['soft', 'hard']) {
      for (const rtl of [false, true]) {
        const s = cover.coverSpec({ trimWmm: TRIM, trimHmm: TRIM, pages: inside, cover: kind, rtl });
        const pdf = await cover.coverSpreadPdf({ front, back, title: 'Omar in Space', label: `TEST ${book.product}` }, s);
        assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
        assert.equal((pdf.toString('latin1').match(/\/Type \/Page\b/g) || []).length, 1, 'one page');
        const pg = cover.coverPage(s);
        const media = box(pdf, 'MediaBox');
        near(media[2], pg.widthPt, 0.01);
        near(media[3], pg.heightPt, 0.01);
        const trim = box(pdf, 'TrimBox');
        const bleed = box(pdf, 'BleedBox');
        near(trim[2] - trim[0], s.flatWmm * MM, 0.01);
        near(trim[3] - trim[1], s.flatHmm * MM, 0.01);
        near(trim[0] - bleed[0], s.bleedMm * MM, 0.01);
        assert.ok(bleed[0] > media[0] && bleed[2] < media[2], 'a margin for the marks round the bleed');
      }
    }
  }
});

test('a real cover page from the book renderer goes in (the page size the books print at)', async () => {
  const { book, inside } = REAL[0];
  const data = { book, answers: { name: 'Omar', gender: 'boy', birthday: '2019-03-12', city: 'Cairo', father: 'Ali', mother: 'Mona', fruit: 'mango', animal: 'cat', friend: 'Adam', dedication: '' } };
  const [front, back] = await Promise.all([0, book.pages.length - 1].map(async (i) => (await books.renderPage(data, i, 500)).jpeg().toBuffer()));
  const s = cover.coverSpec({ trimWmm: TRIM, trimHmm: TRIM, pages: inside, cover: 'hard' });
  const pdf = await cover.coverSpreadPdf({ front, back, spineColor: '#1c2a55' }, s);
  assert.ok(pdf.length > 20000);
  await assert.rejects(() => cover.coverSpreadPdf({ front }, s), TypeError);
});
