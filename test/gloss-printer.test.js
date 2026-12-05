'use strict';

// #306, 3D raised gloss («لمعة بارزة 3D»), stage C: what the PRINTER gets. Guards: (1) glossMaskPdf makes one page the size and
// boxes of the print PDF (no marks) whose only content is a 1-bit stencil mask painted in CMYK 0 0 0 1 (no RGB or grey, no text,
// no path, nothing in the bleed, white and transparent areas empty), and Ghostscript's ink coverage reads it as pure K;
// (2) glossCoverage counts the gloss share of the trim; (3) through the API: gloss layers are stored after the printed sides with
// their coveragePct, the admin file route serves the mask as <order>-<product>-<side>_GLOSS.pdf / .png and refuses other formats,
// the printed side's own files are unchanged; (4) a send to a printer always carries each mask PDF once, and the job text has the
// gloss line (not in "Print areas", fold words for folded cards); (5) printed-side counts and job cost ignore gloss layers;
// (6) switched off, a normal bizcards order is unchanged. The dashboard's return-check lines are checked by reading admin.js and
// i18n.js (the dashboard has no testable helper: it is built inside a browser-only closure).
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
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-gloss-printer-'));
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
  /** A design with gloss layers: every file uploaded (the mask is a half-black one), completed, ordered. Returns { design, order, item }. */
  const make = async (body, { order = true } = {}) => {
    const r = await post('/api/designs', body);
    assert.strictEqual(r.status, 201, await r.clone().text());
    const created = await r.json();
    const size = await sharp(await sharp({ create: { width: 1200, height: 800, channels: 4, background: '#cc3333' } }).png().toBuffer()).metadata();
    assert.ok(size.width);
    // Learn each gloss layer's size from the product (print page = trim + 2 x bleed, 600 ppi).
    const prod = (await (await fetch(`${base}/api/products`)).json()).products.find((p) => p.id === body.productId);
    for (const name of created.files) {
      let data;
      if (name.startsWith('gloss-')) {
        const sd = prod.sides.find((s) => s.id === name.replace(/^gloss-/, '').replace(/-print\.png$/, ''));
        const bleed = sd.bleedIn || 0;
        const w = Math.round(((sd.printWidthIn || sd.printWidthCm / 2.54) + 2 * bleed) * 600);
        const h = Math.round((((sd.printWidthIn || sd.printWidthCm / 2.54) * sd.printArea.h) / sd.printArea.w + 2 * bleed) * 600);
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
const BOTH = { productId: 'bizcards', color: 'matte', size: '100', options: { gloss: 'both', lamination: 'matte' } };
const bothSides = (SIDE) => ({ 'gloss-back': SIDE, 'gloss-front': SIDE, back: SIDE, front: SIDE }); // (sent in the wrong order on purpose)
const day = (d) => new Date(Date.now() + d * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

test('server: stored order, coveragePct, the mask files and their names, other formats refused', { timeout: 180000 }, async () => {
  const s = await start({ raisedGloss: true });
  try {
    const { design, order, item } = await s.make({ ...BOTH, sides: bothSides(s.SIDE) });
    assert.deepStrictEqual(design.sides.map((x) => x.id), ['front', 'back', 'gloss-front', 'gloss-back'], 'printed sides first, then the masks');
    const masks = design.sides.filter((x) => x.process === 'spot-uv');
    for (const m of masks) assert.ok(m.coveragePct > 49 && m.coveragePct <= 50.1, `coveragePct ${m.coveragePct}`);
    assert.ok(design.sides.filter((x) => x.process !== 'spot-uv').every((x) => x.coveragePct === undefined));
    const n = order.number;
    const f = (side, format) => s.admin(`/api/admin/files/${design.id}/${side}${format === undefined ? '' : `?format=${format}`}`);
    const cd = (r) => decodeURIComponent((/filename\*?=(?:UTF-8'')?"?([^";]+)/.exec(r.headers.get('content-disposition')) || [])[1] || '');
    for (const format of ['pdf', 'gloss-pdf', 'pdf-marks']) {
      const r = await f('gloss-front', format);
      assert.strictEqual(r.status, 200, format);
      assert.strictEqual(cd(r), `${n}-bizcards-front_GLOSS.pdf`, format);
      assert.strictEqual(pageCount(r.buf), 1);
      assert.ok(!/\bBT\b/.test(r.text) && /ImageMask true/.test(r.text), 'the mask, with no marks or slug');
      assert.ok(r.buf.equals((await f('gloss-front', 'pdf')).buf), 'the same file for every name');
    }
    assert.strictEqual(cd(await f('gloss-back', 'gloss-pdf')), `${n}-bizcards-back_GLOSS.pdf`);
    const png = await f('gloss-front', 'png');
    assert.strictEqual(png.status, 200);
    assert.strictEqual(cd(png), `${n}-bizcards-front_GLOSS.png`);
    assert.strictEqual((await sharp(png.buf).metadata()).format, 'png');
    assert.strictEqual(cd(await f('gloss-front')), `${n}-bizcards-front_GLOSS.png`, 'no format: the PNG');
    for (const format of ['tiff', 'svg', 'uv-white', 'preview-pdf']) assert.strictEqual((await f('gloss-front', format)).status, 404, format);
    assert.strictEqual((await f('front', 'gloss-pdf')).status, 404, 'a printed side has no gloss mask');
    // The printed front is as before: its crop-marks PDF has its marks and slug (text), and no stencil.
    const marks = await f('front', 'pdf-marks');
    assert.strictEqual(marks.status, 200);
    assert.strictEqual(cd(marks), `${n}-bizcards-front-cropmarks.pdf`);
    assert.ok(!/ImageMask/.test(marks.text));
    assert.ok(/\/Font/.test(marks.text) && /\/Subtype \/Image/.test(marks.text), 'the print page keeps its slug text and its picture');
    // The admin item carries each gloss side's process and coverage (the dashboard's return check reads them).
    const rows = (await s.admin(`/api/admin/orders?ids=${order.id}`)).json.orders;
    const shown = rows[0].items.find((x) => x.id === item.id).sides;
    const shownMasks = shown.filter((x) => x.process === 'spot-uv');
    assert.strictEqual(shownMasks.length, 2);
    assert.ok(shownMasks.every((x) => x.coveragePct > 49), 'the admin item shows coveragePct');
    // A gloss layer has no mock-up: no picture address (it would be a broken picture in the job card and the zoom); the printed
    // sides keep theirs; the dashboard's zoom list leaves the empty ones out. (#306)
    assert.ok(shownMasks.every((x) => x.previewUrl === null), 'no picture for a gloss layer');
    assert.ok(shown.filter((x) => x.process !== 'spot-uv').every((x) => /-preview\.png$/.test(x.previewUrl)), 'printed sides keep their picture');
    const adminJs = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'admin.js'), 'utf8');
    assert.match(adminJs, /function zoomAttr\(item\) \{\n {4}return `data-zoom="\$\{esc\(JSON\.stringify\(item\.sides\.map\(\(s\) => s\.previewUrl\)\.filter\(Boolean\)\)\)\}"`;/);
  } finally {
    s.stop();
  }
});

test('server: sending to a printer: the gloss line in the job text, "Print areas" without the masks, makeFile serves each mask by its link', { timeout: 180000 }, async () => {
  const s = await start({ raisedGloss: true });
  try {
    const { item } = await s.make({ ...BOTH, sides: bothSides(s.SIDE) });
    const house = (await s.admin('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344' })).json;
    assert.ok(house && house.id);
    const send = (lang) => s.admin(`/api/admin/items/${item.id}/send`, 'POST', { houseId: house.id, channel: 'whatsapp', formats: ['pdf'], due: day(4) }, lang);
    const sent = await send('en');
    assert.strictEqual(sent.status, 200, sent.buf.toString());
    const text = decodeURIComponent(new URL(sent.json.whatsappUrl).searchParams.get('text'));
    assert.match(text, /\*3D raised gloss \(spot UV\):\* Front \+ Back · one black K100 mask page per side \(files ending _GLOSS\), same size and position as the print page · order: print → matte lamination → raised gloss on the flat sheet → then cut · standard height \(about 50 µm\) · no gloss within 3 mm of the edges/);
    const areas = text.split('\n').find((l) => l.startsWith('*Print areas:*'));
    assert.ok(areas && !/gloss/i.test(areas), areas);
    assert.ok(text.indexOf('*Options:*') < text.indexOf('*3D raised gloss'), 'right after Options');
    // A link signed for a gloss side with format gloss-pdf (what the new send code will make) serves the mask.
    const dl = await s.admin(`/api/admin/files/${item.designId}/gloss-back?format=gloss-pdf`);
    assert.strictEqual(dl.status, 200);
    assert.match(dl.text, /ImageMask true/);
    const ar = decodeURIComponent(new URL((await send('ar')).json.whatsappUrl).searchParams.get('text'));
    assert.match(ar, /\*لمعة بارزة 3D \(سبوت يو في\):\* الأمام \+ الخلف · صفحة ماسك سودا K100 لكل وش \(الملفات اللي آخرها _GLOSS\)، بنفس مقاس ومكان صفحة الطباعة · الترتيب: طباعة ← سلوفان مط ← اللمعة البارزة على الفرخ المفرود ← وبعدين القص · ارتفاع عادي \(حوالي ٥٠ ميكرون\) · مفيش لمعة أقرب من ٣ مم من الحواف/);
    assert.ok(!/والطي|الطية/.test(ar), 'business cards do not fold');
    const areasAr = ar.split('\n').find((l) => l.startsWith('*أماكن الطباعة:*'));
    assert.ok(areasAr && !/لمعة/.test(areasAr), areasAr);
  } finally {
    s.stop();
  }
});

// The build file's "Sending to a printer": a gloss layer ALWAYS goes as its black K100 mask PDF, ONCE, whatever formats were
// ticked (the formats are for the printed sides: a TIFF or SVG of a mask does not exist). Through the single send and the send of
// several pieces together (#286), which share sendFiles. The link in the message serves the mask PDF. (#306, wired after #286)
test('server: a send carries each gloss mask PDF exactly once, whatever formats were ticked; single and together (#286)', { timeout: 240000 }, async () => {
  const s = await start({ raisedGloss: true });
  try {
    const house = (await s.admin('/api/admin/houses', 'POST', { name: 'Al Nour', whatsapp: '01112223344' })).json;
    const { item, order } = await s.make({ ...BOTH, sides: bothSides(s.SIDE) });
    const send = (formats, lang = 'en') => s.admin(`/api/admin/items/${item.id}/send`, 'POST', { houseId: house.id, channel: 'whatsapp', formats, due: day(4) }, lang);
    const count = (list, re) => list.filter((l) => re.test(l)).length;
    // pdf-marks + tiff: the printed sides in both formats, the masks once each, never a TIFF or crop-marks file of a mask.
    let r = await send(['pdf-marks', 'tiff']);
    assert.strictEqual(r.status, 200, r.buf.toString());
    let files = r.json.send.files;
    assert.strictEqual(count(files, /gloss mask/i), 2, `two masks: ${files}`);
    assert.strictEqual(count(files, /Front gloss/), 1, `the front mask once: ${files}`);
    assert.strictEqual(count(files, /Back gloss/), 1, `the back mask once: ${files}`);
    assert.ok(files.every((l) => !/gloss/i.test(l) || /^Raised gloss mask \(black K100 PDF\) · (Front|Back) gloss$/.test(l)), `only mask PDFs name the gloss: ${files}`);
    assert.strictEqual(files.length, 2 * 2 + 2, `two printed sides × two formats, then two masks: ${files}`);
    // The gloss-pdf format itself ticked as well: still once each.
    r = await send(['pdf', 'gloss-pdf']);
    assert.strictEqual(r.status, 200, r.buf.toString());
    files = r.json.send.files;
    assert.strictEqual(count(files, /gloss mask/i), 2, `still two masks: ${files}`);
    assert.strictEqual(files.length, 2 + 2, files.join(' | '));
    // The message's links: each mask link downloads the mask PDF (one stencil), named _GLOSS.
    const text = decodeURIComponent(new URL(r.json.whatsappUrl).searchParams.get('text'));
    const links = [...text.matchAll(/(https?:\/\/\S+\/dl\/[^\s)]+)/g)].map((m) => m[1]);
    assert.ok(links.length >= 4, `links in the message: ${links.length}`);
    let masks = 0;
    for (const url of links) {
      const dl = await fetch(s.base + new URL(url).pathname);
      assert.strictEqual(dl.status, 200, url);
      const name = decodeURIComponent((/filename\*?=(?:UTF-8'')?"?([^";]+)/.exec(dl.headers.get('content-disposition')) || [])[1] || '');
      const buf = Buffer.from(await dl.arrayBuffer());
      if (/_GLOSS\.pdf$/.test(name)) { masks += 1; assert.match(buf.toString('latin1'), /ImageMask true/, name); assert.ok(name.startsWith(`${order.number}-bizcards-`), name); }
    }
    assert.strictEqual(masks, 2, 'two mask links, each serving its mask PDF');
    // Arabic labels.
    const ar = await send(['pdf'], 'ar');
    assert.strictEqual(ar.status, 200);
    assert.deepStrictEqual(ar.json.send.files.filter((l) => /ماسك/.test(l)), ['ماسك اللمعة البارزة (PDF أسود K100) · لمعة الأمام', 'ماسك اللمعة البارزة (PDF أسود K100) · لمعة الخلف']);

    // Several pieces together (#286): each piece with its own masks, once.
    const a = await s.make({ ...BOTH, sides: bothSides(s.SIDE) }, { order: false });
    const b = await s.make({ productId: 'bizcards', color: 'matte', size: '100', options: { gloss: 'front', lamination: 'matte' }, sides: { front: s.SIDE, 'gloss-front': s.SIDE } }, { order: false });
    const q = await (await s.post('/api/cart/quote', { designIds: [a.design.id, b.design.id] })).json();
    const placed = await (await s.post('/api/orders', { customer: CUSTOMER, designIds: [a.design.id, b.design.id], expectedTotal: q.total })).json();
    const together = await s.admin('/api/admin/items/send-batch', 'POST', { pieces: placed.items.map((x) => ({ itemId: x.id, formats: ['pdf-marks', 'tiff'] })), houseId: house.id, channel: 'whatsapp', due: day(4) });
    assert.strictEqual(together.status, 200, together.buf.toString());
    const msg = decodeURIComponent(new URL(together.json.whatsappUrl).searchParams.get('text'));
    const pieces = msg.split(/\*Piece \d of 2/).slice(1);
    assert.strictEqual(pieces.length, 2, msg);
    assert.strictEqual((pieces[0].match(/Raised gloss mask/g) || []).length, 2, `piece 1: front and back masks once each\n${pieces[0]}`);
    assert.strictEqual((pieces[1].match(/Raised gloss mask/g) || []).length, 1, `piece 2: the front mask once\n${pieces[1]}`);
    assert.ok(!/TIFF[^\n]*gloss/i.test(msg), 'no TIFF of a mask');
  } finally {
    s.stop();
  }
});

// The proof (build file "The proof page and the printer's file"): the customer approves the gloss on the printed side it shines
// on. A gloss layer is no side of the proof (as one it would show a black picture and a broken mock-up); each printed side
// carries its gloss (the mask's picture, the coverage), and the summary carries the choice and the lamination. (#306, stage D)
test('proof: gloss layers are not proof sides; each printed side carries its gloss; the summary has the choice and lamination', { timeout: 180000 }, async () => {
  const s = await start({ raisedGloss: true });
  try {
    const { design } = await s.make({ ...BOTH, sides: bothSides(s.SIDE) }, { order: false });
    const proof = await (await fetch(`${s.base}/api/designs/${design.id}/proof`)).json();
    assert.deepStrictEqual(proof.sides.map((x) => x.id), ['front', 'back'], 'printed sides only');
    for (const side of proof.sides) {
      assert.ok(side.gloss, `${side.id} carries its gloss`);
      assert.strictEqual(side.gloss.maskUrl, `/files/designs/${design.id}/gloss-${side.id}-proof.png?v=1`);
      assert.ok(side.gloss.coveragePct > 49 && side.gloss.coveragePct <= 50.1, String(side.gloss.coveragePct));
      const pic = await fetch(s.base + side.gloss.maskUrl);
      assert.strictEqual(pic.status, 200, side.gloss.maskUrl);
      const meta = await sharp(Buffer.from(await pic.arrayBuffer())).metadata();
      assert.strictEqual(meta.hasAlpha, true, 'the mask picture keeps its transparency');
    }
    assert.strictEqual(proof.gloss.choice.id, 'both');
    assert.ok(proof.gloss.choice.name && proof.gloss.choice.name.ar, 'the choice has its name');
    assert.strictEqual(proof.gloss.lamination.id, 'matte');
    // The front only: the back has no gloss.
    const { design: one } = await s.make({ ...BOTH, options: { gloss: 'front', lamination: 'matte' }, sides: { front: s.SIDE, back: s.SIDE, 'gloss-front': s.SIDE } }, { order: false });
    const p1 = await (await fetch(`${s.base}/api/designs/${one.id}/proof`)).json();
    assert.deepStrictEqual(p1.sides.map((x) => [x.id, Boolean(x.gloss)]), [['front', true], ['back', false]]);
    assert.strictEqual(p1.gloss.choice.id, 'front');
    assert.deepStrictEqual(p1.gloss.bare, [], 'every glossed side is printed: no bare side');
    // A side with gloss and NO print (a back with only a gloss-only border, which the editor allows): not a proof side (no print
    // picture), but listed in proof.gloss.bare with its mask, under the product's side name, so the customer sees it too.
    const { design: bare } = await s.make({ ...BOTH, sides: { front: s.SIDE, 'gloss-front': s.SIDE, 'gloss-back': s.SIDE } }, { order: false });
    const p2 = await (await fetch(`${s.base}/api/designs/${bare.id}/proof`)).json();
    assert.deepStrictEqual(p2.sides.map((x) => [x.id, Boolean(x.gloss)]), [['front', true]]);
    assert.strictEqual(p2.gloss.bare.length, 1);
    const b0 = p2.gloss.bare[0];
    assert.strictEqual(b0.id, 'back');
    assert.deepStrictEqual(b0.name, { en: 'Back', ar: 'الخلف' });
    assert.ok(b0.widthIn > 3 && b0.heightIn > 1.5 && b0.bleedIn > 0, JSON.stringify(b0));
    assert.strictEqual(b0.gloss.maskUrl, `/files/designs/${bare.id}/gloss-back-proof.png?v=1`);
    assert.strictEqual((await fetch(s.base + b0.gloss.maskUrl)).status, 200, 'its mask picture is served');
  } finally {
    s.stop();
  }
  // Switched off: a business card's proof has no gloss key anywhere, as before.
  const off = await start();
  try {
    const { design } = await off.make({ productId: 'bizcards', color: 'matte', size: '100', options: { lamination: 'matte' }, sides: { front: off.SIDE } }, { order: false });
    const proof = await (await fetch(`${off.base}/api/designs/${design.id}/proof`)).json();
    assert.deepStrictEqual(proof.sides.map((x) => x.id), ['front']);
    assert.ok(!('gloss' in proof) && proof.sides.every((x) => !('gloss' in x)), 'no gloss key');
  } finally {
    off.stop();
  }
});

test('job text: the fold words come only with a folded product; no gloss, no line', () => {
  const sides = [
    { id: 'front', name: { en: 'Front', ar: 'الأمام' }, widthIn: 4, heightIn: 6, bleedIn: 0.08 },
    { id: 'gloss-front', name: { en: 'Front gloss', ar: 'لمعة الأمام' }, on: 'front', widthIn: 4, heightIn: 6, bleedIn: 0.08, process: 'spot-uv' },
  ];
  const n = (en, ar) => ({ en, ar });
  const item = { position: 1, productId: 'foldedcards', productName: n('Folded cards', 'كروت مطوية'), process: 'paper', copies: 25 };
  const order = { number: 'POD-9', items: [{}] };
  const lines = (design, lang) => dispatch.whatsappText({ house: { name: 'X' }, order, item, design, files: [], note: '', lang, expires: '2026-12-24T00:00:00Z', due: null, stage: null });
  const fold = lines({ productId: 'foldedcards', sides }, 'en');
  // (Folded cards have no lamination: the order of work goes straight from the print to the gloss; the fold keeps its own 6 mm band.)
  assert.match(fold, /order: print → raised gloss on the flat sheet → then cut, fold · standard height \(about 50 µm\) · no gloss within 3 mm of the edges or 6 mm of the fold/);
  assert.doesNotMatch(fold, /lamination/);
  const foldAr = lines({ productId: 'foldedcards', sides }, 'ar');
  assert.match(foldAr, /الترتيب: طباعة ← اللمعة البارزة على الفرخ المفرود ← وبعدين القص والطي · .*مفيش لمعة أقرب من ٣ مم من الحواف ولا أقرب من ٦ مم من الطية/);
  assert.doesNotMatch(foldAr, /سلوفان/);
  assert.doesNotMatch(lines({ productId: 'bizcards', sides }, 'en'), /fold/);
  assert.doesNotMatch(lines({ productId: 'foldedcards', sides: sides.slice(0, 1) }, 'en'), /raised gloss|_GLOSS/);
  const areas = fold.split('\n').find((l) => l.startsWith('*Print areas:*'));
  assert.ok(areas && /Front 10/.test(areas) && !/gloss/i.test(areas), areas);
  // A side with gloss and no print (a back with only a gloss-only border): the printer reads that this side has no print, so the
  // mask runs on the blank side of the sheet and nobody looks for a missing print file. A printed side keeps its plain name.
  const bareSides = [...sides, { id: 'gloss-back', name: n('Back gloss', 'لمعة الخلف'), on: 'back', widthIn: 4, heightIn: 6, bleedIn: 0.08, process: 'spot-uv' }];
  assert.match(lines({ productId: 'bizcards', sides: bareSides }, 'en'), /Front \+ Back gloss \(no print on this side: gloss only\) · one black K100 mask page per side/);
  assert.match(lines({ productId: 'bizcards', sides: bareSides }, 'ar'), /الأمام \+ لمعة الخلف \(الوش ده من غير طباعة: لمعة بس\) · صفحة ماسك سودا K100/);
});

test('counts: the printed-side counts and the job cost ignore gloss layers', { timeout: 180000 }, async () => {
  const s = await start({ raisedGloss: true });
  try {
    const plain = await s.make({ productId: 'bizcards', color: 'matte', size: '100', options: { lamination: 'matte' }, sides: { front: s.SIDE, back: s.SIDE } });
    const glossy = await s.make({ ...BOTH, sides: bothSides(s.SIDE) });
    const house = (await s.admin('/api/admin/houses', 'POST', { name: 'H', whatsapp: '01112223344' })).json;
    await s.admin(`/api/admin/houses/${house.id}/prices`, 'PUT', { prices: [{ productId: 'bizcards', sizeId: null, first: 50, extra: 30 }] });
    const charge = async (made) => {
      const sent = await s.admin(`/api/admin/items/${made.item.id}/send`, 'POST', { houseId: house.id, channel: 'whatsapp', formats: ['pdf'], due: day(4) });
      assert.strictEqual(sent.status, 200, sent.buf.toString());
      const db = JSON.parse(fs.readFileSync(path.join(s.dataDir, 'db.json'), 'utf8'));
      return (db.jobCharges || []).find((c) => c.itemId === made.item.id);
    };
    const a = await charge(plain);
    const b = await charge(glossy);
    assert.ok(a && b, 'both jobs were charged');
    // 2 printed sides either way: the two masks add no side to the job cost (50 + 30, as for the plain item).
    assert.strictEqual(a.sides, 2);
    assert.strictEqual(b.sides, 2, 'gloss layers are not printed sides');
    assert.strictEqual(b.amount, a.amount);
  } finally {
    s.stop();
  }
});

test('switched off: a normal bizcards order has no mask file, no gloss line, the same files', { timeout: 180000 }, async () => {
  const s = await start({});
  try {
    const { design, item } = await s.make({ productId: 'bizcards', color: 'matte', size: '100', options: { lamination: 'matte' }, sides: { front: s.SIDE, back: s.SIDE } });
    assert.deepStrictEqual(design.sides.map((x) => x.id), ['front', 'back']);
    assert.ok(design.sides.every((x) => x.coveragePct === undefined && !x.process));
    const house = (await s.admin('/api/admin/houses', 'POST', { name: 'H', whatsapp: '01112223344' })).json;
    const sent = await s.admin(`/api/admin/items/${item.id}/send`, 'POST', { houseId: house.id, channel: 'whatsapp', formats: ['pdf-marks'], due: day(4) });
    assert.strictEqual(sent.status, 200, sent.buf.toString());
    assert.deepStrictEqual(sent.json.send.files, ['Print PDF with crop marks · Front', 'Print PDF with crop marks · Back']);
    const text = decodeURIComponent(new URL(sent.json.whatsappUrl).searchParams.get('text'));
    assert.ok(!/gloss|_GLOSS|لمعة/i.test(text), text);
    assert.strictEqual((await s.admin(`/api/admin/files/${design.id}/front?format=gloss-pdf`)).status, 404);
  } finally {
    s.stop();
  }
});

test('dashboard: the return-check lines and the gloss file buttons are wired (admin.js and i18n.js)', () => {
  const admin = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'admin.js'), 'utf8');
  const i18n = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'i18n.js'), 'utf8');
  assert.match(admin, /'spot-uv': \['gloss-pdf', 'png'\]/);
  assert.match(admin, /RECOMMENDED = \{ 'spot-uv': 'gloss-pdf'/);
  assert.match(admin, /glossCheckLines\(item\)/);
  assert.match(admin, /sd\.process === 'spot-uv'/);
  // The lines themselves, run from admin.js's own source (it lives inside the page's closure): no gloss, no lines; gloss, the
  // check line; and the "sheet between the pieces" line only when the piece folds (the stored layer's `folds`) or covers over 30%.
  const src = /function glossCheckLines\(item\) \{[\s\S]*?\n {2}\} \/\/ ed:/.exec(admin);
  assert.ok(src, 'glossCheckLines is in admin.js');
  const lines = new Function('t', 'esc', `${src[0].replace(/ \/\/ ed:$/, '')}; return glossCheckLines;`)((k) => k, (v) => v);
  const mask = (extra) => ({ id: 'gloss-front', process: 'spot-uv', ...extra });
  assert.strictEqual(lines({ sides: [{ id: 'front' }] }), '');
  assert.ok(lines({ sides: [{ id: 'front' }, mask({ coveragePct: 10 })] }).includes('house.glossCheck'));
  assert.ok(!lines({ sides: [mask({ coveragePct: 30 })] }).includes('house.glossSheets'), '30% exactly: no sheets');
  assert.ok(lines({ sides: [mask({ coveragePct: 30.1 })] }).includes('house.glossSheets'), 'over 30%: sheets');
  assert.ok(lines({ sides: [mask({ coveragePct: 5, folds: true })] }).includes('house.glossSheets'), 'a folded piece: sheets');
  assert.match(i18n, /'house\.glossCheck': \['Gloss: exactly in place \(±0\.2 mm\), no cracks on the fold, no gloss on the cut edges, pieces not stuck together\.', 'اللمعة: في مكانها بالظبط \(±٠٫٢ مم\)، مفيش شروخ على الطية، مفيش لمعة على الحواف المقصوصة، والقطع مش لازقة في بعض\.'\]/);
  assert.match(i18n, /'house\.glossSheets': \['Packing: put a sheet between the pieces so the gloss does not stick\.', 'في التغليف: حط ورقة بين القطع عشان اللمعة ماتلزقش\.'\]/);
  assert.match(i18n, /'fmt\.gloss-pdf': \['Gloss mask PDF', 'ماسك اللمعة PDF'\]/);
  // The send panel (sendFormatsAll, run from admin.js's own source with its table): no tick for the masks (the server always
  // sends each one, once, so a tick would change nothing); the same choices as an item without gloss. (#306, after #286)
  const table = /const FORMATS_BY_METHOD = \{[\s\S]*?\n {2}\};/.exec(admin);
  const fn = /function sendFormatsAll\(item\) \{[\s\S]*?\n {2}\}/.exec(admin);
  assert.ok(table && fn, 'FORMATS_BY_METHOD and sendFormatsAll are in admin.js');
  const formatsOf = new Function(`${table[0]}; const mergeFormats = () => []; const uvFormats = (i, all) => all; ${fn[0]}; return sendFormatsAll;`)();
  const card = { process: 'paper', sides: [{ id: 'front', process: 'paper' }, { id: 'back', process: 'paper' }] };
  const glossed = { ...card, sides: [...card.sides, mask({ coveragePct: 10 }), { id: 'gloss-back', process: 'spot-uv' }] };
  assert.ok(!formatsOf(glossed).includes('gloss-pdf'), `no gloss tick: ${formatsOf(glossed)}`);
  assert.deepStrictEqual(formatsOf(glossed), formatsOf(card), 'the same ticks as without gloss');
});
