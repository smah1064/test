'use strict';

// QA #101, through the shop itself: an ordered colouring book against a stand-in for the image service (no paid call
// is ever made by a test). Its cover is asked for as a colour cover, its pages are cleaned to black on white, and a
// page (or cover) that comes back grey is not used: the preview page stays and the dashboard lists it as failed.
// These run once src/app.js calls cartoon.redrawCover and books.cleanLineArt + books.lineArtReport (the call sites
// are the main session's); until then they are skipped, not failed.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const sharp = require('sharp');
const books = require('../src/books');
const { createApp } = require('../src/app');

const appSource = fs.readFileSync(path.join(__dirname, '../src/app.js'), 'utf8');
const wired = /cartoon\.redrawCover\(/.test(appSource) && /books\.cleanLineArt\(/.test(appSource) && /books\.lineArtReport\(/.test(appSource);
const skip = wired ? false : 'src/app.js does not call cartoon.redrawCover / books.cleanLineArt / books.lineArtReport yet';
// (And the photo handed to the renderer for the colouring book's own cover: bookData's `photo`.)
const skipPhoto = /\bphoto: readIf\(/.test(appSource) ? false : 'src/app.js (bookData) does not pass `photo` to the renderer yet';

const OPEN = { max: 1e6, ms: 1000 };
const DAY = 24 * 3600e3;
const CUSTOMER = { name: 'Salma Adel', phone: '01055556666', governorate: 'cairo', city: 'Maadi', address: '3 Street 9' };
const BOOK = books.BOOKS['dream-jobs'];
const INSIDE = BOOK.pages.map((p, i) => (p.face && p.type !== 'cover' ? i : -1)).filter((i) => i >= 0);
const svg = (w, h, inner) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${inner}</svg>`);

let mock;
let mode = {}; // { cover: 'good' | 'grey', page: 'good' | 'grey' }
const asked = [];
const dirs = [];
const servers = [];
const sentImage = (j) => Buffer.from(j.contents[0].parts[1].inlineData.data, 'base64');
test.before(async () => {
  mock = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', async () => {
      const j = JSON.parse(body || '{}');
      const prompt = j.contents[0].parts[0].text;
      const kind = /front cover/.test(prompt) ? 'cover' : /colouring book page/.test(prompt) ? 'page' : /photo of a child/.test(prompt) ? 'face' : 'other';
      asked.push(kind);
      let img;
      if (kind === 'face') {
        // A colouring-book face: bold black outlines on white.
        img = sharp(svg(768, 1024, '<rect width="768" height="1024" fill="#fff"/><g fill="none" stroke="#111" stroke-width="18" stroke-linecap="round"><ellipse cx="384" cy="512" rx="330" ry="450"/><path d="M150 420 Q230 380 310 420 M460 420 Q540 380 620 420"/><circle cx="230" cy="520" r="50"/><circle cx="540" cy="520" r="50"/><path d="M260 760 Q384 860 510 760"/></g>'));
      } else if (kind === 'cover') {
        img = sharp(sentImage(j)).resize(2048, 2048);
        if (mode.cover === 'grey') img = img.greyscale();
      } else if (mode.page === 'grey') {
        // What the QA stand-in returned: a grey page.
        img = sharp({ create: { width: 2048, height: 2048, channels: 3, background: '#808080' } });
      } else {
        // The page it was sent, as an image service may hand it back: dark grey lines on off-white.
        img = sharp(sentImage(j)).resize(2048, 2048).greyscale().linear(0.7, 60);
      }
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ candidates: [{ content: { role: 'model', parts: [{ inlineData: { mimeType: 'image/png', data: (await img.png().toBuffer()).toString('base64') } }] }, finishReason: 'STOP' }] }));
    });
  });
  await new Promise((r) => mock.listen(0, r));
  process.env.GEMINI_API_KEY = 'test-key';
  process.env.GEMINI_API_BASE = `http://127.0.0.1:${mock.address().port}`;
});
test.after(() => {
  delete process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_BASE;
  mock.close();
  for (const s of servers) { if (s.closeAllConnections) s.closeAllConnections(); s.close(); }
  for (const d of dirs) fs.rmSync(d, { recursive: true, force: true });
});
async function shop() {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-book-101-'));
  dirs.push(dataDir);
  const limits = { designs: [OPEN], designsAll: [OPEN], bookSaves: [OPEN], books: [OPEN], orders: [OPEN], cartoon: [OPEN], cover: [OPEN], cartoonAll: [{ max: 1e6, ms: DAY }], redrawAll: [{ max: 1e6, ms: DAY }] };
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', limits, cleanupEvery: 0, requireApproval: false, captcha: null });
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  servers.push(server);
  const base = `http://127.0.0.1:${server.address().port}`;
  const send = (method, url, body, headers = {}) => fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  const token = (await (await send('POST', '/api/admin/login', { password: 'secret' })).json()).token;
  return { base, dataDir, send, token, file: (id, name) => path.join(dataDir, 'files', id, name) };
}
/** A colouring book with the AI's consent, ordered; waits until its pages were tried. */
async function orderedBook(s) {
  const face = await sharp(svg(400, 500, '<rect width="400" height="500" fill="#7d93a6"/><ellipse cx="200" cy="260" rx="170" ry="230" fill="#d9a27e"/><circle cx="130" cy="230" r="22" fill="#3a2618"/><circle cx="270" cy="230" r="22" fill="#3a2618"/><path d="M130 380 Q200 430 270 380" stroke="#8a3a34" stroke-width="14" fill="none"/>')).jpeg().toBuffer();
  const r = await s.send('POST', '/api/books/dream-jobs/designs', { answers: { name: 'Laila', gender: 'girl' }, face: `data:image/jpeg;base64,${face.toString('base64')}`, aiConsent: true });
  assert.strictEqual(r.status, 201, await r.clone().text());
  const d = await r.json();
  assert.strictEqual(d.cartoon, 'ready');
  const coverAtPreview = fs.existsSync(s.file(d.id, 'redraw-0.jpg'));
  const o = await s.send('POST', '/api/orders', { customer: CUSTOMER, designIds: [d.id] });
  assert.strictEqual(o.status, 201, await o.clone().text());
  const itemId = (await o.json()).items[0].id;
  let item;
  for (let i = 0; i < 600; i++) {
    await new Promise((res) => setTimeout(res, 150));
    const q = await (await s.send('GET', '/api/admin/orders', undefined, { Authorization: `Bearer ${s.token}` })).json();
    item = q.orders.flatMap((x) => x.items).find((it) => it.id === itemId);
    if (item.redraw && ['done', 'failed'].includes(item.redraw.status)) break;
  }
  return { d, item, coverAtPreview };
}
const greyShare = async (buf) => {
  const px = await sharp(buf).greyscale().toColourspace('b-w').raw().toBuffer();
  let mid = 0;
  for (const v of px) if (v > 48 && v < 232) mid++;
  return mid / px.length;
};

test('a colouring book whose pages come back grey: none is used, every page stays the preview page and is listed', { skip, timeout: 240e3 }, async () => {
  const s = await shop();
  mode = { cover: 'good', page: 'grey' };
  asked.length = 0;
  const { d, item, coverAtPreview } = await orderedBook(s);
  assert.ok(coverAtPreview, 'the colour cover was painted for the preview');
  assert.deepStrictEqual(asked.slice(0, 2).sort(), ['cover', 'face'], 'the preview: the face, and the cover with the cover\'s own prompt');
  assert.ok(asked.slice(2).every((k) => k === 'page'), 'after the order: the inside pages (the cover was done)');
  // (A picture that came back and was refused was paid for: it is not asked for a second time.)
  assert.strictEqual(asked.length, 2 + INSIDE.length, 'each page asked for once');
  assert.deepStrictEqual([...item.redraw.failed].sort((a, b) => a - b), INSIDE, JSON.stringify(item.redraw));
  assert.strictEqual(item.redraw.done, 1, 'only the cover');
  for (const i of INSIDE) assert.ok(!fs.existsSync(s.file(d.id, `redraw-${i}.jpg`)), `page ${i}: no grey page was kept`);
  // The book that would be printed: its pages are the black-and-white preview pages (they were about 94% grey).
  for (const i of [INSIDE[0], INSIDE[6]]) {
    const page = Buffer.from(await (await fetch(`${s.base}/api/books/designs/${d.id}/pages/${i}.jpg?v=qa101`, { headers: { 'x-edit-token': d.editToken } })).arrayBuffer());
    const grey = await greyShare(page);
    assert.ok(grey < 0.06, `page ${i}: ${(grey * 100).toFixed(1)}% grey`);
  }
});

test('a colouring book whose pages come back as greyish line art: cleaned to black on white, all used', { skip, timeout: 240e3 }, async () => {
  const s = await shop();
  mode = { cover: 'good', page: 'good' };
  asked.length = 0;
  const { d, item } = await orderedBook(s);
  assert.deepStrictEqual(item.redraw.failed, [], JSON.stringify(item.redraw));
  assert.deepStrictEqual([item.redraw.status, item.redraw.done, item.redraw.total], ['done', INSIDE.length + 1, INSIDE.length + 1]);
  assert.strictEqual(asked.length, 2 + INSIDE.length, 'each page once');
  for (const i of INSIDE) {
    const report = await books.lineArtReport(fs.readFileSync(s.file(d.id, `redraw-${i}.jpg`)));
    assert.strictEqual(report.ok, true, `page ${i}: ${JSON.stringify(report)}`);
    assert.ok(report.greyLines < 0.35 && report.white > 0.8, `page ${i}: ${JSON.stringify(report)}`);
  }
  // The cover stayed in colour.
  const cover = await sharp(fs.readFileSync(s.file(d.id, 'redraw-0.jpg'))).stats();
  assert.ok(Math.abs(cover.channels[0].mean - cover.channels[2].mean) > 8, 'the cover is a colour picture');
});

test('a colouring book whose cover comes back grey: the preview keeps its own cover, and so does the ordered book', { skip, timeout: 240e3 }, async () => {
  const s = await shop();
  mode = { cover: 'grey', page: 'good' };
  asked.length = 0;
  const { d, item, coverAtPreview } = await orderedBook(s);
  assert.strictEqual(coverAtPreview, false, 'no grey cover in the preview');
  assert.ok(!fs.existsSync(s.file(d.id, 'redraw-0.jpg')), 'nor in the ordered book');
  assert.deepStrictEqual(item.redraw.failed, [0], JSON.stringify(item.redraw));
  assert.strictEqual(asked.filter((k) => k === 'cover').length, 2, 'once for the preview, once after the order');
  assert.strictEqual(item.redraw.done, INSIDE.length);
  // The cover that is shown and printed is the book's own colour cover.
  const page = await sharp(Buffer.from(await (await fetch(`${s.base}/api/books/designs/${d.id}/pages/0.jpg?v=qa101`, { headers: { 'x-edit-token': d.editToken } })).arrayBuffer())).stats();
  assert.ok(Math.abs(page.channels[0].mean - page.channels[2].mean) > 8, 'a colour cover');
});

test('the colouring book\'s own cover, when no AI cover was kept, shows the child\'s photo and not the line-art cartoon', { skip: skip || skipPhoto, timeout: 120e3 }, async () => {
  const s = await shop();
  mode = { cover: 'grey', page: 'good' };
  const face = await sharp(svg(400, 500, '<rect width="400" height="500" fill="#7d93a6"/><ellipse cx="200" cy="260" rx="190" ry="250" fill="#d9a27e"/><circle cx="130" cy="230" r="22" fill="#3a2618"/><circle cx="270" cy="230" r="22" fill="#3a2618"/>')).jpeg().toBuffer();
  const r = await s.send('POST', '/api/books/dream-jobs/designs', { answers: { name: 'Laila', gender: 'girl' }, face: `data:image/jpeg;base64,${face.toString('base64')}`, aiConsent: true });
  assert.strictEqual(r.status, 201, await r.clone().text());
  const d = await r.json();
  assert.strictEqual(d.cartoon, 'ready', 'the cartoon face (line art for this book) is there');
  assert.ok(!fs.existsSync(s.file(d.id, 'redraw-0.jpg')), 'the grey cover was refused');
  // The face on the cover: skin, not a white patch with a drawing on it (70% of it was near white).
  const PX = 720;
  const [cx, cy, h] = BOOK.pages[0].face;
  const P = (v) => Math.round((v / 100) * PX);
  const page = Buffer.from(await (await fetch(`${s.base}/api/books/designs/${d.id}/pages/0.jpg?v=qa101`, { headers: { 'x-edit-token': d.editToken } })).arrayBuffer());
  const px = await sharp(page).resize(PX, PX).extract({ left: P(cx - 0.4 * h), top: P(cy - 0.45 * h), width: P(0.8 * h), height: P(0.9 * h) }).removeAlpha().raw().toBuffer();
  let white = 0;
  for (let i = 0; i < px.length; i += 3) if (Math.min(px[i], px[i + 1], px[i + 2]) > 225) white++;
  assert.ok(white / (px.length / 3) < 0.2, `${(white / (px.length / 3) * 100).toFixed(0)}% of the face on the cover is near white`);
});
