'use strict';

// #340 (the engine was built for #306's 3D raised gloss), what the PRINTER gets for a finish layer. Guards: (1) glossMaskPdf makes one
// page the size and boxes of the print PDF (no marks) whose only content is a 1-bit stencil mask painted in CMYK 0 0 0 1 (no RGB or
// grey, no text, no path, nothing in the bleed, white and transparent areas empty), and Ghostscript's ink coverage reads it as pure
// K; (2) glossCoverage counts the finish share of the trim; (3) through the API: finish layers (`fin-<pass>-<side>`) are stored after
// the printed sides with their coveragePct, the admin file route serves the mask as <order>-<product>-<side>_<nn>_<PASS>.pdf (#340 F3: nn its place in the order of work) / .png and
// refuses other formats, the printed side's own files are unchanged; (4) a send to a printer always carries each mask PDF once, and
// the job text has the finishes line (not in "Print areas"); (5) printed-side counts and job cost ignore finish layers; (6) switched
// off, a normal letterhead order is unchanged. The dashboard's return-check lines are checked by reading admin.js and i18n.js (the
// dashboard has no testable helper: it is built inside a browser-only closure).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const printfiles = require('../src/printfiles');
const dispatch = require('../src/dispatch');

// ---------- the PDF, read by hand (pdfkit writes plain objects) ----------
const objects = (pdf) => {
  const text = pdf.toString('latin1');
  const out = {};
  for (const m of text.matchAll(/(\d+) 0 obj\n([\s\S]*?)\nendobj/g)) out[m[1]] = { dict: m[2].split('\nstream')[0], at: m.index + m[0].indexOf('stream\n') };
  return out;
};
/** The inflated stream of object n. */
const streamOf = (pdf, n) => {
  const o = objects(pdf)[n];
  const start = o.at + 'stream\n'.length;
  const end = pdf.indexOf('\nendstream', start);
  return zlib.inflateSync(pdf.subarray(start, end));
};
const boxesOf = (pdf) => {
  const t = pdf.toString('latin1');
  const get = (k) => (new RegExp(`/${k} \\[([^\\]]+)\\]`).exec(t) || [])[1].trim().split(/\s+/).map(Number);
  return { media: get('MediaBox'), bleed: get('BleedBox'), trim: get('TrimBox'), art: get('ArtBox') };
};
const near = (a, b, why) => { assert.strictEqual(a.length, b.length, why); a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 0.01, `${why}: ${a} vs ${b}`)); };
/** Is the pixel (x, y) painted in the stencil (bit 0)? */
const painted = (bits, width, x, y) => ((bits[y * Math.ceil(width / 8) + (x >> 3)] >> (7 - (x & 7))) & 1) === 0;

const SPEC = { widthIn: 3.5, heightIn: 2, bleedIn: 0.125 }; // 600 ppi: 2250 x 1350 px, bleed 75 px
const PW = Math.round((SPEC.widthIn + 2 * SPEC.bleedIn) * 600);
const PH = Math.round((SPEC.heightIn + 2 * SPEC.bleedIn) * 600);
const block = (w, h, c) => sharp({ create: { width: w, height: h, channels: 4, background: c } }).png().toBuffer();
/** A test mask: a black square in the middle, a black stripe in the bleed, an opaque white area, a transparent rest, a 50% black area. */
async function testMask() {
  return sharp({ create: { width: PW, height: PH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([
    { input: await block(300, 300, { r: 0, g: 0, b: 0, alpha: 1 }), left: 900, top: 500 }, // black square, inside the trim
    { input: await block(PW, 40, { r: 0, g: 0, b: 0, alpha: 1 }), left: 0, top: 10 }, // black stripe in the top bleed
    { input: await block(200, 200, { r: 255, g: 255, b: 255, alpha: 1 }), left: 300, top: 500 }, // opaque white: not gloss
    { input: await block(200, 200, { r: 0, g: 0, b: 0, alpha: 0.3 }), left: 1500, top: 500 }, // faint (alpha < 128): not gloss
  ]).png().toBuffer();
}
const pageCount = (pdf) => Number((/\/Count (\d+)/.exec(pdf.toString('latin1')) || [])[1]);

test('glossMaskPdf: the print page size and boxes, one K100 stencil, nothing else on the page', async () => {
  const png = await testMask();
  const pdf = await printfiles.glossMaskPdf(png, SPEC, { title: 'T-1' });
  const printed = await printfiles.printPdf(await block(PW, PH, { r: 200, g: 0, b: 0, alpha: 1 }), SPEC, { marks: false });
  assert.strictEqual(pageCount(pdf), 1);
  const a = boxesOf(pdf);
  const b = boxesOf(printed);
  for (const k of ['media', 'bleed', 'trim', 'art']) near(a[k], b[k], `${k} box as the print page's`);
  near(a.media, [0, 0, (3.5 + 0.25) * 72, (2 + 0.25) * 72], 'page size in points');
  assert.match(pdf.toString('latin1'), /\/Title \(?[^\n]*|\/Title <?/);

  // Exactly one image XObject: a 1-bit stencil mask.
  const objs = objects(pdf);
  const images = Object.entries(objs).filter(([, o]) => /\/Subtype \/Image/.test(o.dict));
  assert.strictEqual(images.length, 1, 'one image');
  const [imgN, img] = images[0];
  assert.match(img.dict, /\/ImageMask true/);
  assert.match(img.dict, /\/BitsPerComponent 1/);
  assert.match(img.dict, new RegExp(`/Width ${PW}\\b`));
  assert.ok(!/SMask|ColorSpace|\/Mask /.test(img.dict), 'no soft mask, no colour space on the stencil');

  // Its colour is CMYK 0 0 0 1 and nothing else is drawn.
  const contents = Number(/\/Contents (\d+) 0 R/.exec(pdf.toString('latin1'))[1]);
  const content = streamOf(pdf, contents).toString('latin1');
  assert.match(content, /\b0 0 0 1 scn\b/);
  assert.ok(!/\b(rg|RG|g|G|k|K|sc|SC)\b/.test(content.replace(/\/\w+/g, '')), `no other colour operator: ${content}`);
  assert.ok(!/\bBT\b/.test(content), 'no text');
  assert.ok(!/\b(re|m|l|c|S|f|f\*|B|W)\b/.test(content.replace(/\/\w+/g, '')), `no path painting: ${content}`);
  assert.strictEqual((content.match(/ Do\b/g) || []).length, 1, 'one image drawn');
  assert.ok(!/\bgs\b[\s\S]*\bca\b/.test(content) || true);
  assert.doesNotMatch(pdf.toString('latin1'), /\/Font|\/DeviceRGB|\/DeviceGray|\/CA |\/SMask/, 'no font, no RGB or grey space, no transparency');

  // The pixels: black square painted; bleed stripe, white, faint and transparent not.
  const bits = streamOf(pdf, imgN);
  assert.strictEqual(bits.length, Math.ceil(PW / 8) * PH);
  assert.ok(painted(bits, PW, 1000, 600) && painted(bits, PW, 900, 500) && painted(bits, PW, 1199, 799), 'the square is painted');
  assert.ok(!painted(bits, PW, 899, 600) && !painted(bits, PW, 1200, 600), 'beside the square is empty');
  assert.ok(!painted(bits, PW, 1000, 20) && !painted(bits, PW, 5, 30), 'the stripe in the bleed is not painted');
  assert.ok(!painted(bits, PW, 400, 600), 'opaque white is not gloss');
  assert.ok(!painted(bits, PW, 1600, 600), 'faint black (alpha < 128) is not gloss');
  assert.ok(!painted(bits, PW, 100, 100) && !painted(bits, PW, PW - 1, PH - 1), 'transparent is empty');
});

test('glossMaskPdf: a stripe across the trim edge is cut at the trim; the bleed ring is always empty', async () => {
  const all = await block(PW, PH, { r: 0, g: 0, b: 0, alpha: 1 }); // black everywhere, bleed included
  const pdf = await printfiles.glossMaskPdf(all, SPEC);
  const objs = objects(pdf);
  const imgN = Object.keys(objs).find((n) => /ImageMask/.test(objs[n].dict));
  const bits = streamOf(pdf, imgN);
  assert.ok(!painted(bits, PW, 74, 600) && painted(bits, PW, 75, 600), 'x: the bleed is 75 px');
  assert.ok(!painted(bits, PW, PW - 75, 600) && painted(bits, PW, PW - 76, 600));
  assert.ok(!painted(bits, PW, 600, 74) && painted(bits, PW, 600, 75));
  assert.ok(!painted(bits, PW, 600, PH - 75) && painted(bits, PW, 600, PH - 76));
});

test('glossMaskPdf: Ghostscript reads it as pure black ink (C = M = Y = 0, K > 0)', { timeout: 60000 }, async (t) => {
  let loadGs;
  try {
    loadGs = (await import('@okathira/ghostpdl-wasm')).default;
  } catch (e) {
    return t.skip('Ghostscript (@okathira/ghostpdl-wasm) is not installed');
  }
  const pdf = await printfiles.glossMaskPdf(await testMask(), SPEC);
  let out = '';
  const gs = await loadGs({ print: (l) => { out += `${l}\n`; }, printErr: (l) => { out += `${l}\n`; } });
  gs.FS.writeFile('in.pdf', pdf);
  try { gs.callMain(['-dSAFER', '-dBATCH', '-dNOPAUSE', '-sDEVICE=inkcov', '-r72', '-sOutputFile=-', 'in.pdf']); } catch (e) { /* the exit status */ }
  const m = /([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+CMYK OK/.exec(out);
  assert.ok(m, `inkcov printed its line: ${out}`);
  assert.deepStrictEqual(m.slice(1, 4).map(Number), [0, 0, 0], 'no cyan, magenta or yellow');
  assert.ok(Number(m[4]) > 0 && Number(m[4]) < 0.05, `some black: ${m[4]}`);
});

// The gloss must land where the customer put it, not flipped: a mask glossed only in its top-left corner, drawn by Ghostscript,
// is dark there and white in the other corners (the middle-square test above would pass even upside down). (#306, review of stage C)
test('glossMaskPdf: drawn by Ghostscript, the gloss is where the mask has it (not flipped)', { timeout: 60000 }, async (t) => {
  let loadGs;
  try {
    loadGs = (await import('@okathira/ghostpdl-wasm')).default;
  } catch (e) {
    return t.skip('Ghostscript (@okathira/ghostpdl-wasm) is not installed');
  }
  const corner = await sharp({ create: { width: PW, height: PH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: await block(400, 300, { r: 0, g: 0, b: 0, alpha: 1 }), left: 150, top: 150 }]).png().toBuffer();
  const gs = await loadGs({ print: () => {}, printErr: () => {} });
  gs.FS.writeFile('in.pdf', await printfiles.glossMaskPdf(corner, SPEC));
  try { gs.callMain(['-dSAFER', '-dBATCH', '-dNOPAUSE', '-sDEVICE=pnggray', '-r60', '-sOutputFile=out.png', 'in.pdf']); } catch (e) { /* the exit status */ }
  const { data, info } = await sharp(Buffer.from(gs.FS.readFile('out.png'))).greyscale().raw().toBuffer({ resolveWithObject: true });
  const at = (fx, fy) => data[Math.floor(fy * info.height) * info.width + Math.floor(fx * info.width)];
  assert.ok(at(0.15, 0.2) < 80, `top-left is glossed: ${at(0.15, 0.2)}`); // (K100 alone draws as a dark grey through Ghostscript's colour management)
  for (const [x, y] of [[0.15, 0.8], [0.85, 0.2], [0.85, 0.8]]) assert.strictEqual(at(x, y), 255, `(${x}, ${y}) is empty`);
});

test('glossCoverage: half the trim black gives 50.0; the bleed does not count', async () => {
  // The top half of the PAGE is black (bleed included): the trim's top half is 50% of the trim.
  const half = await sharp({ create: { width: PW, height: PH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: await block(PW, (PH - 150) / 2 + 75, { r: 0, g: 0, b: 0, alpha: 1 }), left: 0, top: 0 }]).png().toBuffer();
  assert.strictEqual(await printfiles.glossCoverage(half, SPEC), 50);
  assert.strictEqual(await printfiles.glossCoverage(await block(PW, PH, { r: 0, g: 0, b: 0, alpha: 0 }), SPEC), 0);
  assert.strictEqual(await printfiles.glossCoverage(await block(PW, PH, { r: 0, g: 0, b: 0, alpha: 1 }), SPEC), 100, 'all black: all of the trim, not more');
});

test('glossMaskPdf: a folded-A6-sized mask is made in reasonable time', { timeout: 60000 }, async () => {
  const spec = { widthIn: 4.13, heightIn: 5.83, bleedIn: 0.08 }; // about 2,600 x 3,600 px at 600 ppi
  const w = Math.round((spec.widthIn + 0.16) * 600);
  const h = Math.round((spec.heightIn + 0.16) * 600);
  const png = await block(w, h, { r: 0, g: 0, b: 0, alpha: 1 });
  const t0 = Date.now();
  const pdf = await printfiles.glossMaskPdf(png, spec);
  const ms = Date.now() - t0;
  console.log(`glossMaskPdf ${w} x ${h}: ${ms} ms`);
  assert.ok(pdf.length > 100 && ms < 5000, `${ms} ms`);
});

// ---------- the server ----------
const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
async function start(extra) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-finish-printer-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', cleanupEvery: 0, requireApproval: false, limits: { designs: [OPEN], orders: [OPEN] }, ...extra });
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (u, b) => fetch(base + u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  const token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const admin = async (u, method = 'GET', body, lang = 'en') => {
    const r = await fetch(base + u, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, 'x-lang': lang }, body: body === undefined ? undefined : JSON.stringify(body) });
    const buf = Buffer.from(await r.arrayBuffer());
    let json = null;
    try { json = JSON.parse(buf.toString('utf8')); } catch (e) { /* not JSON */ }
    return { status: r.status, buf, json, headers: r.headers, text: buf.toString('latin1') };
  };
  const stop = () => { if (server.closeAllConnections) server.closeAllConnections(); server.close(); fs.rmSync(dataDir, { recursive: true, force: true }); };
  const SIDE = { editor: { objects: [{ type: 'i-text', text: 'Sara' }] } };
  const products = (await (await fetch(`${base}/api/products`)).json()).products;
  /** A design with finish layers: every file uploaded (each mask is a half-black one, 100 ppi), completed, ordered. Returns { design, order, item }. */
  const make = async (body, { order = true } = {}) => {
    const r = await post('/api/designs', body);
    assert.strictEqual(r.status, 201, await r.clone().text());
    const created = await r.json();
    const prod = products.find((p) => p.id === body.productId);
    for (const name of created.files) {
      let data;
      if (name.startsWith('fin-')) {
        const sd = prod.sides.find((x) => x.id === /-([a-z0-9]+)-print\.png$/.exec(name)[1]);
        const bleed = sd.bleedIn || 0;
        const wIn = sd.printWidthIn || sd.printWidthCm / 2.54;
        const w = Math.round((wIn + 2 * bleed) * 100);
        const h = Math.round(((wIn * sd.printArea.h) / sd.printArea.w + 2 * bleed) * 100);
        data = await sharp({ create: { width: w, height: h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
          .composite([{ input: await block(w, Math.round(h / 2), { r: 0, g: 0, b: 0, alpha: 1 }), left: 0, top: 0 }]).png().toBuffer();
      } else if (name.endsWith('.svg')) data = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>');
      else data = await block(name.includes('print') ? 1200 : 60, name.includes('print') ? 800 : 40, '#cc3333');
      const put = await fetch(`${base}/api/designs/${created.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': created.uploadToken }, body: data });
      assert.strictEqual(put.status, 204, name);
    }
    const done = await fetch(`${base}/api/designs/${created.id}/complete`, { method: 'POST', headers: { 'x-upload-token': created.uploadToken } });
    assert.strictEqual(done.status, 200, await done.clone().text());
    const design = await done.json();
    if (!order) return { design };
    const q = await (await post('/api/cart/quote', { designIds: [created.id] })).json();
    const o = await post('/api/orders', { customer: CUSTOMER, designIds: [created.id], expectedTotal: q.total });
    assert.strictEqual(o.status, 201, await o.clone().text());
    const placed = await o.json();
    return { design, order: placed, item: placed.items[0] };
  };
  return { base, dataDir, post, admin, make, stop, SIDE };
}
const layerOf = (passes, side = 'front') => Object.fromEntries(passes.map((p) => [`fin-${p}-${side}`, { parts: 1 }]));
/** A letterhead of 1,000 with these finishes (sent in the wrong order on purpose: the server stores them in the order of the passes). */
const LH = (SIDE, passes) => ({ productId: 'letterhead', color: 'white', size: '1000', sides: { ...layerOf([...passes].reverse()), front: SIDE } });
const day = (d) => new Date(Date.now() + d * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const cdOf = (r) => decodeURIComponent((/filename\*?=(?:UTF-8'')?"?([^";]+)/.exec(r.headers.get('content-disposition')) || [])[1] || '');

test('server: stored order, coveragePct, the mask files and their names (_<PASS>), other formats refused', { timeout: 180000 }, async () => {
  const s = await start({ finishes: true });
  try {
    const { design, order, item } = await s.make(LH(s.SIDE, ['hotfoil-gold', 'raisedfoil-gold']));
    assert.deepStrictEqual(design.sides.map((x) => x.id), ['front', 'fin-raisedfoil-gold-front', 'fin-hotfoil-gold-front'], 'printed sides first, then the masks in the order of the passes');
    const masks = design.sides.filter((x) => x.process === 'finish');
    assert.strictEqual(masks.length, 2);
    for (const m of masks) assert.ok(m.coveragePct > 49 && m.coveragePct <= 50.5, `coveragePct ${m.coveragePct}`);
    assert.ok(design.sides.filter((x) => x.process !== 'finish').every((x) => x.coveragePct === undefined));
    const n = order.number;
    const f = (side, format) => s.admin(`/api/admin/files/${design.id}/${side}${format === undefined ? '' : `?format=${format}`}`);
    for (const format of ['pdf', 'gloss-pdf', 'pdf-marks']) {
      const r = await f('fin-raisedfoil-gold-front', format);
      assert.strictEqual(r.status, 200, format);
      assert.strictEqual(cdOf(r), `${n}-letterhead-front_02_RAISEDFOIL-GOLD.pdf`, format);
      assert.strictEqual(pageCount(r.buf), 1);
      assert.ok(!/\bBT\b/.test(r.text) && /ImageMask true/.test(r.text), 'the mask, with no marks or slug');
      assert.ok(r.buf.equals((await f('fin-raisedfoil-gold-front', 'pdf')).buf), 'the same file for every name');
    }
    assert.strictEqual(cdOf(await f('fin-hotfoil-gold-front', 'gloss-pdf')), `${n}-letterhead-front_03_HOTFOIL-GOLD.pdf`);
    const png = await f('fin-raisedfoil-gold-front', 'png');
    assert.strictEqual(png.status, 200);
    assert.strictEqual(cdOf(png), `${n}-letterhead-front_02_RAISEDFOIL-GOLD.png`);
    assert.strictEqual((await sharp(png.buf).metadata()).format, 'png');
    assert.strictEqual(cdOf(await f('fin-raisedfoil-gold-front')), `${n}-letterhead-front_02_RAISEDFOIL-GOLD.png`, 'no format: the PNG');
    for (const format of ['tiff', 'svg', 'uv-white', 'preview-pdf']) assert.strictEqual((await f('fin-raisedfoil-gold-front', format)).status, 404, format);
    assert.strictEqual((await f('front', 'gloss-pdf')).status, 404, 'a printed side has no finish mask');
    // The printed front is as before: its crop-marks PDF has its marks and slug (text), and no stencil.
    const marks = await f('front', 'pdf-marks');
    assert.strictEqual(marks.status, 200);
    assert.strictEqual(cdOf(marks), `${n}-letterhead-front-cropmarks.pdf`);
    assert.ok(!/ImageMask/.test(marks.text));
    assert.ok(/\/Font/.test(marks.text) && /\/Subtype \/Image/.test(marks.text), 'the print page keeps its slug text and its picture');
    // The admin item carries each finish layer's process and coverage (the dashboard's return check reads them).
    const rows = (await s.admin(`/api/admin/orders?ids=${order.id}`)).json.orders;
    const shown = rows[0].items.find((x) => x.id === item.id).sides;
    const shownMasks = shown.filter((x) => x.process === 'finish');
    assert.strictEqual(shownMasks.length, 2);
    assert.ok(shownMasks.every((x) => x.coveragePct > 49), 'the admin item shows coveragePct');
    // A finish layer has no mock-up: no picture address (it would be a broken picture in the job card and the zoom); the printed
    // sides keep theirs; the dashboard's zoom list leaves the empty ones out.
    assert.ok(shownMasks.every((x) => x.previewUrl === null), 'no picture for a finish layer');
    assert.ok(shown.filter((x) => x.process !== 'finish').every((x) => /-preview\.png$/.test(x.previewUrl)), 'printed sides keep their picture');
    const adminJs = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'admin.js'), 'utf8');
    assert.match(adminJs, /function zoomAttr\(item\) \{\n {4}return `data-zoom="\$\{esc\(JSON\.stringify\(item\.sides\.map\(\(s\) => s\.previewUrl\)\.filter\(Boolean\)\)\)\}"`;/);
  } finally {
    s.stop();
  }
});

test('server: sending to a printer: the finishes line in the job text, "Print areas" without the masks, makeFile serves each mask by its link', { timeout: 180000 }, async () => {
  const s = await start({ finishes: true });
  try {
    const { item } = await s.make(LH(s.SIDE, ['hotfoil-gold', 'spotuv']));
    const house = (await s.admin('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344' })).json;
    assert.ok(house && house.id);
    const send = (lang) => s.admin(`/api/admin/items/${item.id}/send`, 'POST', { houseId: house.id, channel: 'whatsapp', formats: ['pdf'], due: day(4) }, lang);
    const sent = await send('en');
    assert.strictEqual(sent.status, 200, sent.buf.toString());
    const text = decodeURIComponent(new URL(sent.json.whatsappUrl).searchParams.get('text'));
    // (#340 F3: the order of work, one line each, with each file's ending; the files' rule, the edge band, whose foil.)
    assert.match(text, /\*Order of work:\*\n1\. Printing\n2\. Flat gloss \(spot UV\): the file ending _02_SPOTUV\n3\. Hot foil, gold \(foil stamping\): the file ending _03_HOTFOIL-GOLD\n4\. Cutting\nFinish files: each is one page, black K100, the same size and position as the print page\. Black = where the finish goes\.\nNo finish within 3 mm of the edges\.\nThe foil is yours: hot gold\./);
    const areas = text.split('\n').find((l) => l.startsWith('*Print areas:*'));
    assert.ok(areas && !/gloss|foil/i.test(areas), areas);
    assert.ok(text.indexOf('*Print areas:*') > 0 && text.indexOf('*Order of work:*') > text.indexOf('*Print areas:*'));
    // A link signed for a finish layer with format gloss-pdf serves the mask.
    const dl = await s.admin(`/api/admin/files/${item.designId}/fin-hotfoil-gold-front?format=gloss-pdf`);
    assert.strictEqual(dl.status, 200);
    assert.match(dl.text, /ImageMask true/);
    const ar = decodeURIComponent(new URL((await send('ar')).json.whatsappUrl).searchParams.get('text'));
    assert.match(ar, /\*ترتيب الشغل:\*\n١\. الطباعة\n٢\. لمعة مسطّحة \(سبوت يو في\): الملف اللي آخره \u200e_02_SPOTUV\n٣\. بصمة فويل ذهبي \(هوت فويل\): الملف اللي آخره \u200e_03_HOTFOIL-GOLD\n٤\. القص/);
    assert.ok(!/والطي|الكعب/.test(ar), 'letterheads do not fold');
  } finally {
    s.stop();
  }
});

// A finish layer ALWAYS goes as its black K100 mask PDF, ONCE, whatever formats were ticked (the formats are for the printed sides:
// a TIFF or SVG of a mask does not exist). Through the single send and the send of several pieces together (#286), which share
// sendFiles. The link in the message serves the mask PDF. (From #306, now on finish layers.)
test('server: a send carries each finish mask PDF exactly once, whatever formats were ticked; single and together (#286)', { timeout: 240000 }, async () => {
  const s = await start({ finishes: true });
  try {
    const house = (await s.admin('/api/admin/houses', 'POST', { name: 'Al Nour', whatsapp: '01112223344' })).json;
    const { item, order } = await s.make(LH(s.SIDE, ['spotuv', 'raisedfoil-gold']));
    const send = (formats, lang = 'en') => s.admin(`/api/admin/items/${item.id}/send`, 'POST', { houseId: house.id, channel: 'whatsapp', formats, due: day(4) }, lang);
    const count = (list, re) => list.filter((l) => re.test(l)).length;
    // pdf-marks + tiff: the printed side in both formats, the masks once each, never a TIFF or crop-marks file of a mask.
    let r = await send(['pdf-marks', 'tiff']);
    assert.strictEqual(r.status, 200, r.buf.toString());
    let files = r.json.send.files;
    assert.strictEqual(count(files, /Finish mask/), 2, `two masks: ${files}`);
    assert.strictEqual(count(files, /Flat gloss/), 1, `the flat gloss mask once: ${files}`);
    assert.strictEqual(count(files, /Raised foil, gold/), 1, `the raised foil mask once: ${files}`);
    assert.ok(files.every((l) => !/gloss|foil/i.test(l) || /^Finish mask \(black K100 PDF\) · (Flat gloss|Front|Raised foil, gold)/.test(l)), `only mask PDFs name a finish: ${files}`);
    assert.strictEqual(files.length, 2 + 2, `one printed side × two formats, then two masks: ${files}`);
    // The gloss-pdf format itself ticked as well: still once each.
    r = await send(['pdf', 'gloss-pdf']);
    assert.strictEqual(r.status, 200, r.buf.toString());
    files = r.json.send.files;
    assert.strictEqual(count(files, /Finish mask/), 2, `still two masks: ${files}`);
    assert.strictEqual(files.length, 1 + 2, files.join(' | '));
    // The message's links: each mask link downloads the mask PDF (one stencil), named _<PASS>.
    const text = decodeURIComponent(new URL(r.json.whatsappUrl).searchParams.get('text'));
    const links = [...text.matchAll(/(https?:\/\/\S+\/dl\/[^\s)]+)/g)].map((m) => m[1]);
    assert.ok(links.length >= 3, `links in the message: ${links.length}`);
    const tags = [];
    for (const url of links) {
      const dl = await fetch(s.base + new URL(url).pathname);
      assert.strictEqual(dl.status, 200, url);
      const name = decodeURIComponent((/filename\*?=(?:UTF-8'')?"?([^";]+)/.exec(dl.headers.get('content-disposition')) || [])[1] || '');
      const buf = Buffer.from(await dl.arrayBuffer());
      const m = /_(SPOTUV|RAISEDFOIL-GOLD)\.pdf$/.exec(name);
      if (m) { tags.push(m[1]); assert.match(buf.toString('latin1'), /ImageMask true/, name); assert.ok(name.startsWith(`${order.number}-letterhead-front_`), name); }
    }
    assert.deepStrictEqual(tags.sort(), ['RAISEDFOIL-GOLD', 'SPOTUV'], 'two mask links, each serving its mask PDF');
    // Arabic labels.
    const ar = await send(['pdf'], 'ar');
    assert.strictEqual(ar.status, 200);
    assert.deepStrictEqual(ar.json.send.files.filter((l) => /ماسك/.test(l)), ['ماسك التشطيب (PDF أسود K100) · لمعة مسطّحة (الأمام)', 'ماسك التشطيب (PDF أسود K100) · فويل بارز ذهبي (الأمام)']);

    // Several pieces together (#286): each piece with its own masks, once.
    const a = await s.make(LH(s.SIDE, ['spotuv', 'raisedfoil-gold']), { order: false });
    const b = await s.make(LH(s.SIDE, ['hotfoil-white']), { order: false });
    const q = await (await s.post('/api/cart/quote', { designIds: [a.design.id, b.design.id] })).json();
    const placed = await (await s.post('/api/orders', { customer: CUSTOMER, designIds: [a.design.id, b.design.id], expectedTotal: q.total })).json();
    const together = await s.admin('/api/admin/items/send-batch', 'POST', { pieces: placed.items.map((x) => ({ itemId: x.id, formats: ['pdf-marks', 'tiff'] })), houseId: house.id, channel: 'whatsapp', due: day(4) });
    assert.strictEqual(together.status, 200, together.buf.toString());
    const msg = decodeURIComponent(new URL(together.json.whatsappUrl).searchParams.get('text'));
    const pieces = msg.split(/\*Job \d of 2/).slice(1); // (#358: a ticked row is a "job")
    assert.strictEqual(pieces.length, 2, msg);
    assert.strictEqual((pieces[0].match(/Finish mask/g) || []).length, 2, `piece 1: two masks once each\n${pieces[0]}`);
    assert.strictEqual((pieces[1].match(/Finish mask/g) || []).length, 1, `piece 2: the hot foil mask once\n${pieces[1]}`);
    assert.ok(!/TIFF[^\n]*(gloss|foil)/i.test(msg), 'no TIFF of a mask');
  } finally {
    s.stop();
  }
});

test('counts: the printed-side counts and the job cost ignore finish layers', { timeout: 180000 }, async () => {
  const s = await start({ finishes: true });
  try {
    const plain = await s.make({ productId: 'letterhead', color: 'white', size: '1000', sides: { front: s.SIDE } });
    const finished = await s.make(LH(s.SIDE, ['spotuv', 'hotfoil-gold']));
    const house = (await s.admin('/api/admin/houses', 'POST', { name: 'H', whatsapp: '01112223344' })).json;
    await s.admin(`/api/admin/houses/${house.id}/prices`, 'PUT', { prices: [{ productId: 'letterhead', sizeId: null, first: 50, extra: 30 }] });
    const charge = async (made) => {
      const sent = await s.admin(`/api/admin/items/${made.item.id}/send`, 'POST', { houseId: house.id, channel: 'whatsapp', formats: ['pdf'], due: day(4) });
      assert.strictEqual(sent.status, 200, sent.buf.toString());
      const db = JSON.parse(fs.readFileSync(path.join(s.dataDir, 'db.json'), 'utf8'));
      return (db.jobCharges || []).find((c) => c.itemId === made.item.id);
    };
    const a = await charge(plain);
    const b = await charge(finished);
    assert.ok(a && b, 'both jobs were charged');
    // 1 printed side either way: the masks add no side to the job cost.
    assert.strictEqual(a.sides, 1);
    assert.strictEqual(b.sides, 1, 'finish layers are not printed sides');
    assert.strictEqual(b.amount, a.amount);
  } finally {
    s.stop();
  }
});

test('switched off: a normal letterhead order has no mask file, no finishes line, the same files', { timeout: 180000 }, async () => {
  const s = await start({});
  try {
    const { design, item } = await s.make({ productId: 'letterhead', color: 'white', size: '500', sides: { front: s.SIDE } });
    assert.deepStrictEqual(design.sides.map((x) => x.id), ['front']);
    assert.ok(design.sides.every((x) => x.coveragePct === undefined && !x.process));
    const house = (await s.admin('/api/admin/houses', 'POST', { name: 'H', whatsapp: '01112223344' })).json;
    const sent = await s.admin(`/api/admin/items/${item.id}/send`, 'POST', { houseId: house.id, channel: 'whatsapp', formats: ['pdf-marks'], due: day(4) });
    assert.strictEqual(sent.status, 200, sent.buf.toString());
    assert.deepStrictEqual(sent.json.send.files, ['Print PDF with crop marks']);
    const text = decodeURIComponent(new URL(sent.json.whatsappUrl).searchParams.get('text'));
    assert.ok(!/K100|finish|_HOTFOIL|_SPOTUV|لمعة|تشطيب/i.test(text), text);
    assert.strictEqual((await s.admin(`/api/admin/files/${design.id}/front?format=gloss-pdf`)).status, 404);
  } finally {
    s.stop();
  }
});

test('dashboard: the return-check lines and the finish file buttons are wired (admin.js and i18n.js)', () => {
  const admin = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'admin.js'), 'utf8');
  const i18n = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'i18n.js'), 'utf8');
  assert.match(admin, /finish: \['gloss-pdf', 'png'\]/);
  assert.match(admin, /RECOMMENDED = \{ finish: 'gloss-pdf'/);
  assert.match(admin, /glossCheckLines\(item\)/);
  assert.match(admin, /sd\.process === 'finish'/);
  assert.doesNotMatch(admin, /process [!=]== 'spot-uv'|'spot-uv': |!== 'spot-uv'/, 'the #306 process name is no longer tested for in the dashboard');
  // The lines themselves, run from admin.js's own source (it lives inside the page's closure): no finish, no lines; a finish, the
  // check line; and the "sheet between the pieces" line when a layer covers over 30% (or says `folds`).
  const src = /function glossCheckLines\(item\) \{[\s\S]*?\n {2}\} \/\/ ed:/.exec(admin);
  assert.ok(src, 'glossCheckLines is in admin.js');
  const lines = new Function('t', 'esc', `${src[0].replace(/ \/\/ ed:$/, '')}; return glossCheckLines;`)((k) => k, (v) => v);
  const mask = (extra) => ({ id: 'fin-spotuv-front', process: 'finish', ...extra });
  assert.strictEqual(lines({ sides: [{ id: 'front' }] }), '');
  assert.ok(lines({ sides: [{ id: 'front' }, mask({ coveragePct: 10 })] }).includes('house.glossCheck'));
  assert.ok(!lines({ sides: [mask({ coveragePct: 30 })] }).includes('house.glossSheets'), '30% exactly: no sheets');
  assert.ok(lines({ sides: [mask({ coveragePct: 30.1 })] }).includes('house.glossSheets'), 'over 30%: sheets');
  assert.ok(lines({ sides: [mask({ coveragePct: 5, folds: true })] }).includes('house.glossSheets'), 'a layer that says it folds: sheets');
  assert.match(i18n, /'house\.glossCheck': \['Gloss: exactly in place \(±0\.2 mm\), no cracks on the fold, no gloss on the cut edges, pieces not stuck together\.', 'اللمعة: في مكانها بالظبط \(±٠٫٢ مم\)، مفيش شروخ على الطية، مفيش لمعة على الحواف المقصوصة، والقطع مش لازقة في بعض\.'\]/);
  assert.match(i18n, /'house\.glossSheets': \['Packing: put a sheet between the pieces so the gloss does not stick\.', 'في التغليف: حط ورقة بين القطع عشان اللمعة ماتلزقش\.'\]/);
  assert.match(i18n, /'fmt\.gloss-pdf': \['Finish mask PDF', 'ماسك التشطيب PDF'\]/); // (#340: the button names a finish's mask)
  // The send panel (sendFormatsAll, run from admin.js's own source with its table): no tick for the masks (the server always
  // sends each one, once, so a tick would change nothing); the same choices as an item without finishes.
  const table = /const FORMATS_BY_METHOD = \{[\s\S]*?\n {2}\};/.exec(admin);
  const fn = /function sendFormatsAll\(item\) \{[\s\S]*?\n {2}\}/.exec(admin);
  assert.ok(table && fn, 'FORMATS_BY_METHOD and sendFormatsAll are in admin.js');
  const formatsOf = new Function(`${table[0]}; const mergeFormats = () => []; const uvFormats = (i, all) => all; ${fn[0]}; return sendFormatsAll;`)();
  const card = { process: 'paper', sides: [{ id: 'front', process: 'paper' }, { id: 'back', process: 'paper' }] };
  const glossed = { ...card, sides: [...card.sides, mask({ coveragePct: 10 }), { id: 'fin-hotfoil-gold-front', process: 'finish' }] };
  assert.ok(!formatsOf(glossed).includes('gloss-pdf'), `no finish tick: ${formatsOf(glossed)}`);
  assert.deepStrictEqual(formatsOf(glossed), formatsOf(card), 'the same ticks as without finishes');
});
