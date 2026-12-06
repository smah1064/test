'use strict';

// #342 (Management, 6 Dec 2026): "build an upload that reads ai/pdf print templates directly". An AI (PDF compatible) or
// PDF template with pictures in it is read like a PSD: its words editable texts in their places, sizes and colours, a
// photo window (the checkerboard template sellers leave) cut out with a photo piece under it, "church" read as
// "location"; and the shop's old wedding designs are paused once for the new templates («اعمل ايقاف»).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const sharp = require('sharp');
const PDFDocument = require('pdfkit');
const T = require('../src/pdf-template');
const { createApp } = require('../src/app');

test('the words: spans read, joined into lines and blocks, never across other words; church is location', () => {
  const xml = `<page>
<span bbox="10 100 40 100" font="ABCDEF+Lora-Bold" size="20"><char bbox="10 100 24 100" c="S"/><char bbox="24 100 40 100" c="AV"/></span>
<span bbox="40 100 52 100" font="ABCDEF+Lora-Bold" size="20"><char bbox="40 100 52 100" c="E"/></span>
<span bbox="56 98 80 98" font="XYZXYZ+Parisienne-Regular" size="18"><char bbox="56 98 80 98" c="the"/></span>
<span bbox="84 100 130 100" font="ABCDEF+Lora-Bold" size="20"><char bbox="84 100 130 100" c="DATE"/></span>
<span bbox="20 140 90 140" font="Colus" size="10"><char bbox="20 140 90 140" c="STREET 12"/></span>
<span bbox="25 153 85 153" font="Colus" size="10"><char bbox="25 153 85 153" c="CITY &amp; CO"/></span>
</page>`;
  const pages = T.parseWords(xml);
  assert.strictEqual(pages.length, 1);
  assert.strictEqual(pages[0][0].font, 'Lora-Bold', 'the subset tag is dropped');
  const lines = T.linesOf(pages[0]);
  assert.deepStrictEqual(lines.map((l) => l.text), ['the', 'SAVE', 'DATE', 'STREET 12', 'CITY & CO'], '"SAVE" and "DATE" stay apart: a word in another font is between them');
  const blocks = T.blocksOf(lines);
  assert.deepStrictEqual(blocks.map((b) => b.text), ['the', 'SAVE', 'DATE', 'STREET 12\nCITY & CO']);
  assert.strictEqual(T.localWords('YOUR CHURCH'), 'YOUR LOCATION');
  assert.strictEqual(T.localWords('Our church, the Church'), 'Our location, the Location');
  assert.strictEqual(T.hasPictures(Buffer.from('<< /Type /XObject /Subtype /Image /Width 4 >>')), true);
  assert.strictEqual(T.hasPictures(Buffer.from('<< /Type /Page >> 0 0 m 10 10 l S')), false);
});

/** A small print template: a coloured picture with a checkerboard photo window at the top, and its words. */
async function template() {
  const W = 360;
  const H = 500;
  const px = 2; // the picture at 144 DPI
  const data = Buffer.alloc(W * px * H * px * 3);
  for (let y = 0; y < H * px; y++) {
    for (let x = 0; x < W * px; x++) {
      const i = (y * W * px + x) * 3;
      const inWin = x >= 120 && x < 600 && y >= 60 && y < 420;
      const sq = Math.floor((x - 120) / 16) + Math.floor((y - 60) / 16);
      const c = inWin ? (sq % 2 ? [204, 204, 204] : [255, 255, 255]) : [16 + (y >> 4), 48, 74];
      data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2];
    }
  }
  const png = await sharp(data, { raw: { width: W * px, height: H * px, channels: 3 } }).png().toBuffer();
  const doc = new PDFDocument({ size: [W, H], margin: 0 });
  const parts = [];
  doc.on('data', (b) => parts.push(b));
  const done = new Promise((r) => doc.on('end', r));
  doc.image(png, 0, 0, { width: W, height: H });
  doc.fillColor('#f5c56b').font('Times-Italic').fontSize(40).text('Sara', 0, 250, { width: W, align: 'center', lineBreak: false });
  doc.fillColor('#ffffff').font('Helvetica').fontSize(14).text('Saturday, December 18, 2021', 0, 330, { width: W, align: 'center', lineBreak: false });
  doc.fillColor('#ffffff').font('Helvetica').fontSize(12).text('YOUR CHURCH', 0, 380, { width: W, align: 'center', lineBreak: false });
  doc.end();
  await done;
  return Buffer.concat(parts);
}

test('an AI / PDF template: words editable in place and colour, the photo window cut out with a photo piece under it', async () => {
  const pdf = await template();
  const out = await T.readPdfTemplate(pdf, { fonts: require('../src/font-match').siteFonts() });
  assert.strictEqual(out.sides.length, 1);
  const s = out.sides[0];
  assert.ok(s.w > 700 && s.h > 1000, `${s.w}x${s.h}`);
  const photo = s.layers.find((l) => l.kind === 'image' && l.field);
  assert.ok(photo, 'a photo piece');
  assert.strictEqual(photo.field.kind, 'photo');
  const k = s.w / 720;
  assert.ok(Math.abs(photo.left - 120 * k) < 30 * k && Math.abs(photo.top - 60 * k) < 30 * k, JSON.stringify(photo));
  assert.ok(Math.abs(photo.width - 480 * k) < 50 * k && Math.abs(photo.height - 360 * k) < 50 * k, JSON.stringify(photo));
  assert.ok(s.layers.indexOf(photo) < s.layers.findIndex((l) => l.name === 'Background'), 'under the background');
  // The window is cut out of the background: no checkerboard left to print.
  const bg = s.files[s.layers.find((l) => l.name === 'Background').file];
  const { data, info } = await sharp(bg).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const alphaAt = (x, y) => data[(Math.round(y * k) * info.width + Math.round(x * k)) * 4 + 3];
  assert.strictEqual(alphaAt(360, 240), 0, 'the middle of the window is clear');
  assert.strictEqual(alphaAt(130 + 8, 70), 0, 'near its corner too');
  assert.strictEqual(alphaAt(40, 900), 255, 'the rest of the picture stays');
  const texts = s.layers.filter((l) => l.kind === 'text');
  assert.deepStrictEqual(texts.map((l) => l.text), ['Sara', 'Saturday, December 18, 2021', 'YOUR LOCATION']);
  const sara = texts[0];
  assert.ok(/^#f[0-9a-f]c[0-9a-f]6[0-9a-f]$/.test(sara.color), sara.color);
  assert.ok(Math.abs(sara.size - 40 * k * 2) < 4 * k, String(sara.size));
  assert.strictEqual(texts[1].color, '#ffffff');
  assert.deepStrictEqual(texts.map((l) => l.field && l.field.kind), [null, 'date', 'place']);
  assert.deepStrictEqual(out.asks.map((a) => a.text), ['Sara']);
  // The side as it looks: the photo piece where the checkerboard was.
  const comp = await sharp(s.composite).raw().toBuffer({ resolveWithObject: true });
  const at = (x, y) => { const i = (Math.round(y * k) * comp.info.width + Math.round(x * k)) * comp.info.channels; return [comp.data[i], comp.data[i + 1], comp.data[i + 2]]; };
  assert.deepStrictEqual(at(200, 100), [228, 225, 220], 'the photo piece’s grey');
});

// (The zip as the admin's upload sends it.)
function makeZip(files) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const f of files) {
    const name = Buffer.from(f.name, 'utf8');
    const packed = zlib.deflateRawSync(f.data);
    const crc = zlib.crc32(f.data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x800, 6); local.writeUInt16LE(8, 8);
    local.writeUInt32LE(crc, 14); local.writeUInt32LE(packed.length, 18); local.writeUInt32LE(f.data.length, 22); local.writeUInt16LE(name.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(0x800, 8); central.writeUInt16LE(8, 10);
    central.writeUInt32LE(crc, 16); central.writeUInt32LE(packed.length, 20); central.writeUInt32LE(f.data.length, 24); central.writeUInt16LE(name.length, 28); central.writeUInt32LE(offset, 42);
    locals.push(local, name, packed);
    centrals.push(central, name);
    offset += 30 + name.length + packed.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}

test('the admin\'s zip with an AI template: read as a print design (not a laser one), published with its photo piece and fields', async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-pdftpl342-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, requireApproval: false });
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = (url, method, body, token, headers = {}) => fetch(base + url, {
    method,
    headers: { ...(Buffer.isBuffer(body) ? { 'Content-Type': 'application/zip' } : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    body: body === undefined ? undefined : Buffer.isBuffer(body) ? body : JSON.stringify(body),
  });
  try {
    const owner = (await (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json()).token;
    const up = await call('/api/admin/library/uploads', 'POST', makeZip([{ name: 'wedding/4551310.ai', data: await template() }]), owner, { 'x-file-name': 'wedding.zip' });
    assert.ok([201, 202].includes(up.status), await up.clone().text());
    let batch = (await up.json()).batch;
    for (let i = 0; batch.status === 'reading' && i < 300; i++) {
      await new Promise((r) => setTimeout(r, 200));
      batch = (await (await call(`/api/admin/library/uploads/${batch.id}`, 'GET', undefined, owner)).json()).batch;
    }
    assert.strictEqual(batch.status, 'ready', JSON.stringify(batch.skipped));
    const it = batch.items[0];
    assert.ok(!it.vector, 'not a laser design');
    assert.strictEqual(it.psd.from, 'pdf');
    assert.ok(it.suggestions.some((x) => x.productId === 'invitations'), JSON.stringify(it.suggestions.map((x) => x.productId)));
    assert.deepStrictEqual(it.psd.asks.map((a) => a.text), ['Sara']);
    const r = await (await call(`/api/admin/library/uploads/${batch.id}/publish`, 'POST', { items: [{ id: it.id, name: { en: 'Gold wedding', ar: 'فرح دهبي' }, category: 'wedding', products: ['invitations'] }] }, owner)).json();
    assert.strictEqual(r.published.length, 1, JSON.stringify(r.skipped));
    const one = await (await fetch(`${base}/api/library/${r.published[0].designId}`)).json();
    const d = one.design || one;
    const photo = d.objects.find((o) => o.type === 'image' && o.field);
    assert.deepStrictEqual(photo && photo.field.kind, 'photo');
    assert.strictEqual(d.objects.indexOf(photo), 0, 'the photo piece first, under the background');
    const texts = d.objects.filter((o) => o.type === 'i-text');
    assert.deepStrictEqual(texts.map((o) => o.text), ['Sara', 'Saturday, December 18, 2021', 'YOUR LOCATION']);
    assert.deepStrictEqual(texts.map((o) => (o.field ? o.field.kind : null)), [null, 'date', 'place']);
    for (const o of d.objects.filter((x) => x.type === 'image')) {
      const pic = await fetch(base + o.src);
      assert.strictEqual(pic.status, 200, o.src);
    }
  } finally {
    if (server.closeAllConnections) server.closeAllConnections();
    server.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test('«اعمل ايقاف»: the shop\'s wedding designs are paused once; one shown again by hand stays shown', async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-wedpause-'));
  try {
    const open = () => createApp({ dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, mainOnce: ['pause-wedding-2026-12-06'] });
    const shown = async (app) => {
      const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
      try {
        const base = `http://127.0.0.1:${server.address().port}`;
        const login = await (await fetch(`${base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'secret-owner-pass' }) })).json();
        const list = await (await fetch(`${base}/api/admin/library`, { headers: { Authorization: `Bearer ${login.token}` } })).json();
        return { list: list.designs || list, base, token: login.token, server };
      } catch (e) { server.close(); throw e; }
    };
    let s = await shown(open());
    const wedding = s.list.filter((d) => d.category === 'wedding');
    assert.ok(wedding.length >= 10, String(wedding.length));
    assert.ok(wedding.every((d) => d.hidden), 'every wedding design paused');
    assert.ok(s.list.some((d) => d.category !== 'wedding' && !d.hidden), 'the others not touched');
    const back = wedding[0].id;
    const r = await fetch(`${s.base}/api/admin/library/${back}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${s.token}` }, body: JSON.stringify({ hidden: false }) });
    assert.strictEqual(r.status, 200);
    if (s.server.closeAllConnections) s.server.closeAllConnections();
    s.server.close();
    // Started again (a deploy): not paused a second time.
    s = await shown(open());
    assert.strictEqual(s.list.find((d) => d.id === back).hidden, false);
    if (s.server.closeAllConnections) s.server.closeAllConnections();
    s.server.close();
    assert.deepStrictEqual(JSON.parse(fs.readFileSync(path.join(dataDir, 'main-once.json'), 'utf8')).done, ['pause-wedding-2026-12-06']);
  } finally {
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});
