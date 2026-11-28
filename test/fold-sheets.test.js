'use strict';

// Folded products go to the printer as ONE flat sheet (owner, 28 Nov 2026): every panel in its place and
// the right way up, the panels meeting exactly on the fold, crop marks at the flat trim and fold marks
// outside it. Checked on the geometry the module exposes and on the PDF itself, rendered with pdftoppm.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const sharp = require('sharp');
const products = require('../src/products');
const { FOLD_SHEETS, foldSheetFor, foldSheetGeometry, foldSheetPdf } = require('../src/fold-sheets');

const PT = 72;
// Each side's own colour; every panel has a black bleed band and a yellow block in its top-left quarter.
const BODY = { front: [220, 40, 40], back: [40, 90, 220] };
const MARK = [250, 220, 0];
const BLEED = [0, 0, 0];
const WHITE = [255, 255, 255];

/** A print PNG (trim + bleed) at 1 px per point. */
async function panelPng(side, spec) {
  const b = Math.round(spec.bleedIn * PT);
  const w = Math.round(spec.widthIn * PT);
  const h = Math.round(spec.heightIn * PT);
  const rgb = (c) => ({ r: c[0], g: c[1], b: c[2] });
  const block = (bw, bh, c) => sharp({ create: { width: bw, height: bh, channels: 3, background: rgb(c) } }).png().toBuffer();
  return sharp({ create: { width: w + 2 * b, height: h + 2 * b, channels: 3, background: rgb(BLEED) } })
    .composite([
      { input: await block(w, h, BODY[side]), left: b, top: b },
      { input: await block(Math.round(w / 2), Math.round(h / 2), MARK), left: b, top: b },
    ])
    .png()
    .toBuffer();
}

/** The stored side of a product for a size, as the server keeps it (design.sides[0]). */
function specOf(productId, sizeId) {
  const p = products.getProduct(productId);
  const side = p.sides[0];
  const size = sizeId || p.sizes[0].id;
  return { productId, widthIn: products.printWidthFor(p, side, size), heightIn: products.round2(products.printHeightFor(p, side, size)), bleedIn: side.bleedIn || 0 };
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fold-sheets-'));
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
let seq = 0;
/** The PDF's pages as raw RGB at 1 px per point (the sample folder keeps a copy when FOLD_SAMPLES is set). */
async function render(pdf, name) {
  const base = path.join(tmp, `r${seq++}`);
  fs.writeFileSync(`${base}.pdf`, pdf);
  execFileSync('pdftoppm', ['-r', '72', '-png', `${base}.pdf`, base]);
  if (process.env.FOLD_SAMPLES && name) {
    fs.mkdirSync(process.env.FOLD_SAMPLES, { recursive: true });
    fs.writeFileSync(path.join(process.env.FOLD_SAMPLES, `${name}.pdf`), pdf);
  }
  const files = fs.readdirSync(tmp).filter((f) => f.startsWith(`${path.basename(base)}-`) && f.endsWith('.png')).sort();
  return Promise.all(files.map(async (f) => {
    const { data, info } = await sharp(path.join(tmp, f)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    return { data, width: info.width, height: info.height, at: (x, y) => { const i = (Math.round(y) * info.width + Math.round(x)) * 3; return [data[i], data[i + 1], data[i + 2]]; } };
  }));
}
/** The darkest value within a pixel of a point (marks are hairlines: they fall on either neighbour). */
const ink = (page, x, y) => {
  let d = 255;
  for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) d = Math.min(d, ...page.at(Math.min(page.width - 1, Math.max(0, x + dx)), Math.min(page.height - 1, Math.max(0, y + dy))));
  return d;
};
const near = (a, b, tol = 40) => a.every((v, i) => Math.abs(v - b[i]) <= tol);
const boxes = (pdf, name) => [...pdf.toString('latin1').matchAll(new RegExp(`/${name}\\s*\\[([^\\]]+)\\]`, 'g'))].map((m) => m[1].trim().split(/\s+/).map(Number));
const close = (a, b, tol = 0.02) => Math.abs(a - b) <= tol;

/** What a point of the page should show, from the geometry: the panel under it, turned back the right way up. */
function expected(geo, face, has, x, y) {
  for (const p of face.panels) {
    const c = p.clip;
    if (x < c.x || x > c.x + c.w || y < c.y || y > c.y + c.h) continue;
    if (!p.side || !has(p.side)) return WHITE;
    // The point in the panel's own (unturned) frame.
    let u = (x - p.cell.x) / p.cell.w;
    let v = (y - p.cell.y) / p.cell.h;
    if (p.rotate === 180) [u, v] = [1 - u, 1 - v];
    if (u < 0 || u > 1 || v < 0 || v > 1) return BLEED;
    return u < 0.5 && v < 0.5 ? MARK : BODY[p.side];
  }
  return WHITE;
}

/** Points to look at on a face: a grid in every panel, both sides of every fold, and the outer bleed. */
function probes(geo, face) {
  const pts = [];
  for (const p of face.panels) {
    for (const u of [0.12, 0.3, 0.7, 0.88]) for (const v of [0.12, 0.3, 0.7, 0.88]) pts.push([p.cell.x + u * p.cell.w, p.cell.y + v * p.cell.h, 'panel']);
    // Right against each edge of the panel, inside it: a neighbour's bleed must not show here.
    for (const t of [0.2, 0.8]) {
      pts.push([p.cell.x + 2, p.cell.y + t * p.cell.h, 'edge'], [p.cell.x + p.cell.w - 2, p.cell.y + t * p.cell.h, 'edge']);
      pts.push([p.cell.x + t * p.cell.w, p.cell.y + 2, 'edge'], [p.cell.x + t * p.cell.w, p.cell.y + p.cell.h - 2, 'edge']);
    }
  }
  if (geo.bleed >= 3) {
    const t = geo.trim;
    const d = geo.bleed / 2;
    for (const k of [0.2, 0.8]) {
      pts.push([t.x - d, t.y + k * t.h, 'bleed'], [t.x + t.w + d, t.y + k * t.h, 'bleed'], [t.x + k * t.w, t.y - d, 'bleed'], [t.x + k * t.w, t.y + t.h + d, 'bleed']);
    }
  }
  return pts;
}

const CASES = [
  { id: 'foldedcards', sides: ['front', 'back'], cm: [21, 14.8], pages: 2 },
  { id: 'greetingcard', size: 'A6', sides: ['front'], cm: [21, 14.8], pages: 1 },
  { id: 'greetingcard', size: 'A5', sides: ['front'], cm: [29.6, 20.9], pages: 1 },
  { id: 'tablenumbers', sides: ['front', 'back'], cm: [15, 20], pages: 1 },
  { id: 'placecards', sides: ['front', 'back'], cm: [9, 10], pages: 1 },
  { id: 'brochures', sides: ['front', 'back'], cm: [29.7, 21], pages: 2 },
  { id: 'folders', sides: ['front'], cm: [44, 31], pages: 1 },
];

test('every product in the table is in the catalogue, with the sides the layout names', () => {
  assert.deepStrictEqual(Object.keys(FOLD_SHEETS).sort(), [...new Set(CASES.map((c) => c.id))].sort());
  for (const [id, layout] of Object.entries(FOLD_SHEETS)) {
    const p = products.getProduct(id);
    assert.ok(p, id);
    const ids = p.sides.map((s) => s.id);
    const used = layout.faces.flatMap((f) => f.panels.map((x) => x.side)).filter(Boolean);
    assert.deepStrictEqual([...new Set(used)].sort(), ids.slice().sort(), `${id}: every side is on the sheet once`);
    assert.strictEqual(used.length, new Set(used).size, `${id}: no side twice`);
    for (const f of layout.faces) {
      const cells = f.panels.map((x) => `${x.col},${x.row}`);
      assert.strictEqual(new Set(cells).size, layout.cols * layout.rows, `${id} ${f.id}: every cell of the sheet has its panel`);
    }
    for (const f of layout.folds) assert.ok(f.at > 0 && f.at < 1, `${id}: folds lie inside the sheet`);
    assert.strictEqual(foldSheetFor(id), layout);
  }
  // Every product drawn as a folded card or a tent has its flat sheet.
  for (const p of products.PRODUCTS) if (p.model && ['foldcard', 'tent'].includes(p.model.type)) assert.ok(foldSheetFor(p.id), `${p.id} folds`);
  assert.strictEqual(foldSheetFor('postcards'), null);
  assert.strictEqual(foldSheetFor('constructor'), null);
});

for (const c of CASES) {
  const name = `${c.id}${c.size ? '-' + c.size : ''}`;
  test(`${name}: one flat sheet, panels in place and the right way up, fold marks outside the trim`, async () => {
    const spec = specOf(c.id, c.size);
    const layout = FOLD_SHEETS[c.id];
    const geo = foldSheetGeometry(spec);
    const panels = {};
    for (const s of c.sides) panels[s] = await panelPng(s, spec);
    const pdf = await foldSheetPdf(panels, spec, { title: name, slug: `TEST · ${name}` });

    // The flat sheet's size.
    const trimW = layout.cols * spec.widthIn * PT;
    const trimH = layout.rows * spec.heightIn * PT;
    assert.ok(Math.abs(trimW / PT * 2.54 - c.cm[0]) < 0.06 && Math.abs(trimH / PT * 2.54 - c.cm[1]) < 0.06, `${name}: flat trim ${(trimW / PT * 2.54).toFixed(2)} x ${(trimH / PT * 2.54).toFixed(2)} cm`);
    const b = spec.bleedIn * PT;
    const m = 0.4 * PT;
    const W = trimW + 2 * b + 2 * m;
    const H = trimH + 2 * b + 2 * m;
    assert.ok(close(geo.pageW, W) && close(geo.pageH, H));

    // Pages: one per printed face, each with the sheet's boxes.
    const media = boxes(pdf, 'MediaBox');
    const trims = boxes(pdf, 'TrimBox');
    const bleeds = boxes(pdf, 'BleedBox');
    assert.strictEqual(media.length, c.pages, `${name}: ${c.pages} page(s)`);
    assert.strictEqual(trims.length, c.pages);
    assert.strictEqual(bleeds.length, c.pages);
    for (let i = 0; i < c.pages; i++) {
      assert.ok(close(media[i][2], W) && close(media[i][3], H), `${name}: page ${media[i]} is ${W} x ${H} pt`);
      assert.ok([m + b, m + b, W - m - b, H - m - b].every((v, k) => close(trims[i][k], v)), `${name}: TrimBox ${trims[i]}`);
      assert.ok([m, m, W - m, H - m].every((v, k) => close(bleeds[i][k], v)), `${name}: BleedBox ${bleeds[i]}`);
    }

    // Marks: outside the trim (and the bleed), on the page, at both ends of every fold.
    const t = geo.trim;
    const outside = ([x0, y0, x1, y1]) => {
      const onPage = [x0, x1].every((x) => x >= 0 && x <= geo.pageW) && [y0, y1].every((y) => y >= 0 && y <= geo.pageH);
      const br = geo.bleedRect;
      const clear = Math.max(x0, x1) <= br.x || Math.min(x0, x1) >= br.x + br.w || Math.max(y0, y1) <= br.y || Math.min(y0, y1) >= br.y + br.h;
      return onPage && clear;
    };
    assert.strictEqual(geo.cropMarks.length, 8);
    for (const mk of geo.cropMarks) assert.ok(outside(mk), `${name}: crop mark ${mk}`);
    for (const face of geo.faces) {
      assert.strictEqual(face.folds.length, layout.folds.length);
      for (const f of face.folds) {
        assert.strictEqual(f.marks.length, 2, `${name}: a mark at each end of the fold`);
        for (const mk of f.marks) {
          assert.ok(outside(mk), `${name}: fold mark ${mk} is outside the bleed and the trim`);
          if (f.axis === 'v') assert.ok(close(mk[0], f.pos) && close(mk[2], f.pos) && f.pos > t.x && f.pos < t.x + t.w);
          else assert.ok(close(mk[1], f.pos) && close(mk[3], f.pos) && f.pos > t.y && f.pos < t.y + t.h);
        }
        // One before the sheet, one after it.
        const k = f.axis === 'v' ? 1 : 0;
        assert.ok(f.marks[0][k] < (f.axis === 'v' ? t.y : t.x) && f.marks[1][k] > (f.axis === 'v' ? t.y + t.h : t.x + t.w));
      }
    }

    // The PDF itself: every panel where the geometry says, the right way up; white where nothing prints;
    // the panels meet on the fold with no bleed between them; the outer bleed is kept.
    const shown = await render(pdf, name);
    assert.strictEqual(shown.length, c.pages);
    const faces = geo.faces.filter((f) => f.panels.some((p) => p.side && panels[p.side]));
    assert.strictEqual(faces.length, c.pages);
    faces.forEach((face, i) => {
      const page = shown[i];
      assert.ok(Math.abs(page.width - W) <= 1 && Math.abs(page.height - H) <= 1, `${name}: rendered ${page.width} x ${page.height}`);
      for (const [x, y, what] of probes(geo, face)) {
        const want = expected(geo, face, (s) => Boolean(panels[s]), x, y);
        const got = page.at(x, y);
        assert.ok(near(got, want), `${name} ${face.id}: ${what} at ${x.toFixed(1)},${y.toFixed(1)} shows ${got}, expected ${want}`);
      }
      // Each fold mark is drawn (dark pixels along it), and the margin beside it is paper.
      for (const f of face.folds) {
        for (const [x0, y0, x1, y1] of f.marks) {
          let dark = 0;
          for (let s = 0; s <= 24; s++) {
            if (ink(page, x0 + ((x1 - x0) * s) / 24, y0 + ((y1 - y0) * s) / 24) < 235) dark++;
          }
          assert.ok(dark >= 6, `${name} ${face.id}: fold mark drawn at ${x0.toFixed(1)},${y0.toFixed(1)} (${dark} dark samples)`);
          const off = f.axis === 'v' ? [8, 0] : [0, 8];
          assert.ok(near(page.at((x0 + x1) / 2 + off[0], (y0 + y1) / 2 + off[1]), WHITE, 12), `${name}: clean margin beside the fold mark`);
        }
      }
      // A crop mark at every corner of the flat trim.
      for (const [x0, y0, x1, y1] of geo.cropMarks) {
        let dark = 0;
        for (let s = 2; s <= 22; s++) if (ink(page, x0 + ((x1 - x0) * s) / 24, y0 + ((y1 - y0) * s) / 24) < 245) dark++;
        assert.ok(dark >= 10, `${name} ${face.id}: crop mark drawn at ${x0.toFixed(1)},${y0.toFixed(1)} (${dark})`);
      }
    });
  });
}

test('a side-fold card: outside is back | front, the inside page is the right-hand one; Arabic copies are mirrored', async () => {
  const spec = specOf('foldedcards');
  const ltr = foldSheetGeometry(spec);
  const [out, ins] = ltr.faces;
  const front = out.panels.find((p) => p.side === 'front');
  const inside = ins.panels.find((p) => p.side === 'back');
  assert.ok(close(front.cell.x, ltr.trim.x + ltr.trim.w / 2), 'front cover on the right half');
  assert.ok(close(inside.cell.x, ltr.trim.x + ltr.trim.w / 2), 'inside page on the right half');
  // The cover keeps its bleed on the three outer edges and is cut on the fold.
  assert.ok(close(front.clip.x, front.cell.x) && close(front.clip.w, front.cell.w + ltr.bleed) && close(front.clip.y, front.cell.y - ltr.bleed) && close(front.clip.h, front.cell.h + 2 * ltr.bleed));
  assert.ok(close(out.folds[0].pos, ltr.trim.x + ltr.trim.w / 2));

  const rtl = foldSheetGeometry(spec, { rtl: true });
  assert.ok(rtl.mirrored);
  assert.ok(close(rtl.faces[0].panels.find((p) => p.side === 'front').cell.x, rtl.trim.x), 'Arabic: front cover on the left half');
  assert.ok(close(rtl.faces[1].panels.find((p) => p.side === 'back').cell.x, rtl.trim.x), 'Arabic: inside page on the left half');
  const panels = { front: await panelPng('front', spec), back: await panelPng('back', spec) };
  const shown = await render(await foldSheetPdf(panels, spec, { rtl: true, slug: 'TEST · foldedcards rtl' }), 'foldedcards-rtl');
  const t = rtl.trim;
  assert.ok(near(shown[0].at(t.x + t.w * 0.35, t.y + t.h * 0.7), BODY.front), 'front printed on the left');
  assert.ok(near(shown[0].at(t.x + t.w * 0.75, t.y + t.h * 0.5), WHITE), 'back cover blank on the right');
  assert.ok(near(shown[1].at(t.x + t.w * 0.35, t.y + t.h * 0.7), BODY.back), 'inside page printed on the left');
  // Tents and brochures have no other way round.
  assert.strictEqual(foldSheetGeometry(specOf('placecards'), { rtl: true }).mirrored, false);
});

test('a tent card: the front upright below the fold, the back upside down above it', async () => {
  for (const id of ['tablenumbers', 'placecards']) {
    const spec = specOf(id);
    const geo = foldSheetGeometry(spec);
    const [face] = geo.faces;
    assert.strictEqual(geo.faces.length, 1, 'nothing is printed inside a tent');
    const front = face.panels.find((p) => p.side === 'front');
    const back = face.panels.find((p) => p.side === 'back');
    assert.strictEqual(front.rotate, 0);
    assert.strictEqual(back.rotate, 180);
    assert.ok(close(back.cell.y, geo.trim.y) && close(front.cell.y, geo.trim.y + spec.heightIn * PT));
    assert.ok(close(face.folds[0].pos, geo.trim.y + geo.trim.h / 2) && face.folds[0].axis === 'h');
    // One face only (the back was not designed): the other half stays white, still one flat sheet.
    const pdf = await foldSheetPdf({ front: await panelPng('front', spec) }, spec, { slug: `TEST · ${id} front only` });
    const [page] = await render(pdf, `${id}-front-only`);
    assert.ok(close(boxes(pdf, 'MediaBox')[0][3], geo.pageH));
    assert.ok(near(page.at(geo.trim.x + geo.trim.w * 0.7, back.cell.y + back.cell.h * 0.5), WHITE));
    assert.ok(near(page.at(geo.trim.x + geo.trim.w * 0.7, front.cell.y + front.cell.h * 0.5), BODY.front));
    // The yellow block is top-left on the front, and bottom-right on the turned back.
    const both = await render(await foldSheetPdf({ front: await panelPng('front', spec), back: await panelPng('back', spec) }, spec));
    assert.ok(near(both[0].at(front.cell.x + front.cell.w * 0.25, front.cell.y + front.cell.h * 0.25), MARK));
    assert.ok(near(both[0].at(back.cell.x + back.cell.w * 0.75, back.cell.y + back.cell.h * 0.75), MARK));
    assert.ok(near(both[0].at(back.cell.x + back.cell.w * 0.25, back.cell.y + back.cell.h * 0.25), BODY.back));
  }
});

test('the tri-fold without a stored choice (designs saved before 28 Nov 2026): marks at equal thirds on both faces', () => {
  const spec = specOf('brochures');
  const geo = foldSheetGeometry(spec);
  for (const face of geo.faces) {
    assert.deepStrictEqual(face.folds.map((f) => Math.round(((f.pos - geo.trim.x) / geo.trim.w) * 1e4)).sort(), [3333, 6667], `${face.id}: thirds`);
  }
  assert.ok(Math.abs(((geo.faces[0].folds[0].pos - geo.trim.x) / PT) * 2.54 - 9.9) < 0.01);
});

test('an uneven fold is mirrored on the inside face', () => {
  const layout = { ...FOLD_SHEETS.brochures, folds: [{ axis: 'v', at: 97 / 297 }, { axis: 'v', at: 197 / 297 }] };
  const geo = foldSheetGeometry({ layout, widthIn: 29.7 / 2.54, heightIn: 21 / 2.54, bleedIn: 0.08 });
  const mmOf = (face) => face.folds.map((f) => Math.round(((f.pos - geo.trim.x) / PT) * 25.4)).sort((x, y) => x - y);
  assert.deepStrictEqual(mmOf(geo.faces[0]), [97, 197]);
  assert.deepStrictEqual(mmOf(geo.faces[1]), [100, 200]);
});

test('the folder: the flat outside with its two spine creases, marked as not the whole sheet', async () => {
  const spec = specOf('folders');
  const geo = foldSheetGeometry(spec);
  assert.ok(geo.partial);
  const mm = geo.faces[0].folds.map((f) => Math.round(((f.pos - geo.trim.x) / PT) * 25.4));
  assert.deepStrictEqual(mm, [216, 224]);
});

test('blank faces, several copies, no marks, unknown products', async () => {
  const spec = specOf('greetingcard', 'A6');
  const front = await panelPng('front', spec);
  // A card that is blank inside: one page; with blankFaces, the blank inside page as well.
  assert.strictEqual(boxes(await foldSheetPdf({ front }, spec), 'MediaBox').length, 1);
  const two = await foldSheetPdf({ front }, spec, { blankFaces: true });
  assert.strictEqual(boxes(two, 'MediaBox').length, 2);
  const pages = await render(two);
  const geo = foldSheetGeometry(spec);
  assert.ok(near(pages[1].at(geo.trim.x + geo.trim.w * 0.75, geo.trim.y + geo.trim.h / 2), WHITE));
  // A folded card whose inside was not designed: the outside only.
  const fc = specOf('foldedcards');
  assert.strictEqual(boxes(await foldSheetPdf({ front: await panelPng('front', fc) }, fc), 'MediaBox').length, 1);
  // A name list: every copy's sheet in turn.
  const tent = specOf('placecards');
  const copy = { front: await panelPng('front', tent), back: await panelPng('back', tent) };
  assert.strictEqual(boxes(await foldSheetPdf([copy, copy, { front: copy.front }], tent), 'MediaBox').length, 3);
  // Without the margin: page = flat trim + bleed, the fold marks in the bleed (still outside the trim).
  const bare = foldSheetGeometry(tent, { marks: false });
  assert.ok(close(bare.pageW, (tent.widthIn + 2 * tent.bleedIn) * PT) && close(bare.pageH, (2 * tent.heightIn + 2 * tent.bleedIn) * PT));
  assert.strictEqual(bare.cropMarks.length, 0);
  for (const mk of bare.faces[0].folds[0].marks) assert.ok(Math.max(mk[0], mk[2]) <= bare.trim.x || Math.min(mk[0], mk[2]) >= bare.trim.x + bare.trim.w);
  const barePdf = await foldSheetPdf(copy, tent, { marks: false });
  assert.ok(close(boxes(barePdf, 'MediaBox')[0][2], bare.pageW));
  assert.ok(boxes(barePdf, 'TrimBox')[0].every((v, k) => close(v, bare.trimBox[k])));
  // Not a folding product, or no size.
  assert.throws(() => foldSheetGeometry({ productId: 'postcards', widthIn: 4, heightIn: 6 }), /no flat sheet/);
  assert.throws(() => foldSheetGeometry({ productId: 'placecards' }), /panel size/);
});

test('tri-fold brochures: the tuck-in panel is 2 mm narrower, on the side the fold choice says; old designs keep thirds', () => {
  const { foldSheetGeometry } = require('../src/fold-sheets');
  const { PRODUCTS } = require('../src/products');
  const p = PRODUCTS.find((x) => x.id === 'brochures');
  const spec = { productId: 'brochures', widthIn: 29.7 / 2.54, heightIn: 21 / 2.54, bleedIn: 0.08 };
  const mm = (fold) => {
    const geo = foldSheetGeometry(spec, { marks: true, fold });
    return geo.faces.map((f) => f.folds.map((x) => Math.round(((x.pos - geo.trim.x) / geo.trim.w) * 2970) / 10).sort((a, b) => a - b));
  };
  assert.deepStrictEqual(mm('left'), [[97, 197], [100, 200]], 'English: outside 97 | 100 | 100, inside 100 | 100 | 97');
  assert.deepStrictEqual(mm('right'), [[100, 200], [97, 197]], 'Arabic: outside 100 | 100 | 97, inside 97 | 100 | 100');
  assert.deepStrictEqual(mm(null), [[99, 198], [99, 198]], 'no choice stored: equal thirds, as before');
  // The product's own guides say the same.
  const [front, back] = p.sides;
  const r = (a) => a.map((v) => Math.round(v * 297));
  assert.deepStrictEqual([r(front.folds), r(front.rtlArt.folds), r(back.folds), r(back.rtlArt.folds)], [[97, 197], [100, 200], [100, 200], [97, 197]]);
  assert.ok(front.overlay !== front.rtlArt.overlay && front.overlay === back.rtlArt.overlay && front.rtlArt.overlay === back.overlay);
  // rtlArt carries the Arabic print area too: the same box, the cover zone on the left; the inside has no zone.
  const box = (a) => [a.x, a.y, a.w, a.h];
  assert.deepStrictEqual(box(front.rtlArt.printArea), box(front.printArea));
  assert.deepStrictEqual(front.rtlArt.printArea.readyZone, front.printArea.readyZoneRtl);
  assert.ok(!back.printArea.readyZone && !back.rtlArt.printArea.readyZone);
  // The cover panel (where ready designs go) is a full 100 mm panel either way.
  assert.deepStrictEqual([front.printArea.readyZone, front.printArea.readyZoneRtl].map((z) => [Math.round(z.x * 297), Math.round(z.w * 297)]), [[197, 100], [0, 100]]);
  assert.deepStrictEqual(p.options.map((o) => o.id), ['fold']);
});

test('folded cards carry the drawings for opening from the right: fold on the cover\'s right edge, the printed page inside on the left', () => {
  const { PRODUCTS } = require('../src/products');
  const [front, back] = PRODUCTS.find((x) => x.id === 'foldedcards').sides;
  assert.ok(front.rtlArt.svg && front.rtlArt.svg !== front.svg && !front.rtlArt.printArea, 'the cover area is centred: only the drawing changes');
  assert.match(front.rtlArt.svg, /M358\.5 101 V409/);
  // The inside page stays where it is (one printArea for every renderer); only the drawing and the fold shadow change.
  assert.ok(!back.rtlArt.printArea);
  assert.ok(back.rtlArt.svg !== back.svg && back.rtlArt.overlay !== back.overlay);
  assert.match(back.rtlArt.svg, /M460 150 V446/, 'the fold is the page\'s right edge');
  assert.match(back.rtlArt.overlay, /x="444"/);
});
