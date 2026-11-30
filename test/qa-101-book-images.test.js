'use strict';

// QA #101, the pictures of the personalised books:
//  1. the colouring book's full-colour cover was sent to the image service with the black-and-white page prompt, and
//     whatever came back was used;
//  2. redrawn colouring pages were not checked: grey pages were printed ("ready to print");
//  3. the colouring book's pasted preview face was thin and grey, smaller than the drawn face, with pieces of the
//     drawn face left round it and a white oval cut into the drawing beside it; the AI's own line drawing was traced
//     a second time (double outlines); the big face on "This book belongs to" printed blurry.
// The image service is a local stand-in (no paid call is ever made by a test); the faces are made here with sharp:
// they are crude, so only what can be measured is judged (black, white and grey shares, line weight, leftovers).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const http = require('http');
const sharp = require('sharp');
const books = require('../src/books');
const cartoon = require('../src/cartoon');

const BOOK = books.BOOKS['dream-jobs'];
const STORY = books.BOOKS['space-hero'];
const ART = path.join(__dirname, '../src/book-assets');
const svg = (w, h, inner) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${inner}</svg>`);
const greyOf = (img) => sharp(img).flatten({ background: '#ffffff' }).greyscale().toColourspace('b-w').raw().toBuffer();

// ---------- Faces ----------
/** A "photo": skin, hair, eyes, a mouth, soft shading and noise (720 x 900, as the book page crops it). */
async function photoFace() {
  const art = svg(720, 900, `
    <defs><radialGradient id="s" cx="45%" cy="42%" r="70%"><stop offset="0" stop-color="#f0c39c"/><stop offset="0.7" stop-color="#d9a27e"/><stop offset="1" stop-color="#a8754f"/></radialGradient></defs>
    <rect width="720" height="900" fill="#7d93a6"/>
    <ellipse cx="360" cy="470" rx="330" ry="440" fill="url(#s)"/>
    <path d="M20 330 Q40 -40 360 -20 Q690 -40 700 330 Q600 120 430 150 Q300 190 200 140 Q80 180 20 330Z" fill="#2b1d16"/>
    <path d="M130 345 Q215 300 295 345 M425 345 Q505 300 590 345" stroke="#2b1d16" stroke-width="20" fill="none" stroke-linecap="round"/>
    <ellipse cx="215" cy="430" rx="62" ry="40" fill="#fbf7f2"/><ellipse cx="505" cy="430" rx="62" ry="40" fill="#fbf7f2"/>
    <circle cx="215" cy="432" r="34" fill="#4a2f1d"/><circle cx="505" cy="432" r="34" fill="#4a2f1d"/>
    <path d="M345 470 Q325 580 300 610 Q360 640 420 610" stroke="#a66e4d" stroke-width="12" fill="none" stroke-linecap="round"/>
    <path d="M230 700 Q360 800 490 700 Q360 740 230 700Z" fill="#a8423c"/>`);
  const noise = await sharp({ create: { width: 720, height: 900, channels: 3, noise: { type: 'gaussian', mean: 128, sigma: 10 } } }).png().toBuffer();
  return sharp(art).composite([{ input: noise, blend: 'soft-light' }]).blur(1.2).jpeg({ quality: 88 }).toBuffer();
}
/** A colouring-book face as the image service draws one: bold black outlines on white, filled pupils (JPEG). */
function lineFace(stroke = 15) {
  return sharp(svg(720, 900, `
    <rect width="720" height="900" fill="#fdfdfb"/>
    <g fill="none" stroke="#141414" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">
      <path d="M60 420 Q50 860 360 872 Q670 860 660 420"/>
      <path d="M40 430 Q10 20 360 28 Q710 20 680 430 Q620 220 470 190 Q400 270 300 200 Q150 230 40 430Z"/>
      <path d="M135 370 Q215 325 295 370"/><path d="M425 370 Q505 325 585 370"/>
      <ellipse cx="215" cy="470" rx="58" ry="66"/><ellipse cx="505" cy="470" rx="58" ry="66"/>
      <path d="M335 585 Q360 610 385 585"/><path d="M235 690 Q360 800 485 690"/>
    </g>
    <circle cx="222" cy="478" r="30" fill="#141414"/><circle cx="512" cy="478" r="30" fill="#141414"/>`)).jpeg({ quality: 92 }).toBuffer();
}
const blankFace = () => sharp({ create: { width: 720, height: 900, channels: 3, background: '#ffffff' } }).png().toBuffer();

/** The weight of the lines in an ink mask: at each ink pixel the shortest run of ink through it; their median, px. */
function lineWeight(ink, w, h) {
  const dirs = [[1, 0, 1], [0, 1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2]];
  const widths = [];
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      if (!ink[y * w + x]) continue;
      let best = Infinity;
      for (const [dx, dy, len] of dirs) {
        let n = 1;
        for (const s of [1, -1]) for (let k = 1; ; k++) { const X = x + dx * k * s; const Y = y + dy * k * s; if (X < 0 || Y < 0 || X >= w || Y >= h || !ink[Y * w + X]) break; n++; }
        best = Math.min(best, n * len);
      }
      widths.push(best);
    }
  }
  widths.sort((a, b) => a - b);
  return widths.length ? widths[Math.floor(widths.length / 2)] : 0;
}

// ---------- 1. The cover ----------
let mock;
let answer; // what the stand-in returns: async (request) => image bytes
const asked = [];
test.before(async () => {
  mock = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', async () => {
      const j = JSON.parse(body || '{}');
      asked.push(j);
      const img = await answer(j);
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ candidates: [{ content: { role: 'model', parts: [{ inlineData: { mimeType: 'image/png', data: img.toString('base64') } }] }, finishReason: 'STOP' }] }));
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
});
/** The cover as the shop sends it: 1024 px, no title, the child's photo roughly placed. */
const coverSent = async (book, gender = 'boy') => (await books.renderPage({ book, answers: { name: 'Yousef', gender }, face: await photoFace() }, 0, 1024, { noText: true })).jpeg({ quality: 90 }).toBuffer();
const sentImage = (j) => Buffer.from(j.contents[0].parts[1].inlineData.data, 'base64');

test('the colouring book\'s cover is asked for in full colour, with a prompt of its own', { timeout: 60e3 }, async () => {
  const sent = await coverSent(BOOK);
  const photo = await photoFace();
  asked.length = 0;
  // The stand-in "repaints" the cover: the picture it was sent, at the size it was asked for.
  answer = (j) => sharp(sentImage(j)).resize(2048, 2048).png().toBuffer();
  const out = await cartoon.redrawCover(sent, photo, 'coloring');
  const meta = await sharp(out).metadata();
  assert.deepStrictEqual([meta.width, meta.height], [2048, 2048]);
  assert.strictEqual(asked.length, 1);
  const req = asked[0];
  assert.strictEqual(req.contents[0].parts.length, 3, 'the prompt, the cover, the photo');
  assert.deepStrictEqual(req.generationConfig.imageConfig, { aspectRatio: '1:1', imageSize: '2K' });
  const prompt = req.contents[0].parts[0].text;
  assert.match(prompt, /front cover/);
  assert.match(prompt, /full[- ]colour/);
  assert.match(prompt, /title/);
  assert.doesNotMatch(prompt, /Image 1 is a black-and-white colouring book page|No shading, no grey, no colour|bottom fifth/, 'not the colouring page\'s prompt');
  // The story book's cover: the same call, its own style words.
  answer = (j) => sharp(sentImage(j)).resize(2048, 2048).png().toBuffer();
  await cartoon.redrawCover(await coverSent(STORY), photo, 'story');
  assert.match(asked[1].contents[0].parts[0].text, /front cover/);
  assert.match(asked[1].contents[0].parts[0].text, /gouache/);
  // The inside pages keep their own prompts (redrawPage is as it was).
  await cartoon.redrawPage(sent, photo, 'coloring');
  assert.match(asked[2].contents[0].parts[0].text, /^Image 1 is a black-and-white colouring book page/);
  await cartoon.redrawPage(sent, photo, 'story');
  assert.match(asked[3].contents[0].parts[0].text, /^Image 1 is a page of a children's picture book/);
});

test('a cover that comes back grey, as line art, too small, not square or not a picture is refused', { timeout: 60e3 }, async () => {
  const photo = await photoFace();
  for (const [book, kind] of [[BOOK, 'coloring'], [STORY, 'story']]) {
    const sent = await coverSent(book);
    const refused = async (make, why) => {
      answer = make;
      await assert.rejects(cartoon.redrawCover(sent, photo, kind), (e) => {
        assert.ok(e instanceof cartoon.CartoonError, String(e));
        assert.strictEqual(e.reason, 'badCover');
        assert.match(e.message, new RegExp(`came back ${why}`), e.message);
        return true;
      }, `${kind}: ${why}`);
    };
    await refused((j) => sharp(sentImage(j)).resize(2048, 2048).greyscale().png().toBuffer(), 'grey');
    await refused(async (j) => books.lineArt(await sharp(sentImage(j)).resize(2048, 2048).toBuffer(), 2048, 2048, { trace: true }), 'grey');
    await refused((j) => sharp(sentImage(j)).resize(640, 640).png().toBuffer(), 'small');
    await refused((j) => sharp(sentImage(j)).resize(2048, 1536, { fit: 'cover' }).png().toBuffer(), 'shape');
    await refused(async () => Buffer.from('this is not a picture'), 'unreadable');
    // Washed out to half its colour or less: refused too; a little paler: kept.
    const good = await sharp(sent).resize(2048, 2048).png().toBuffer();
    assert.strictEqual((await cartoon.coverReport(good, sent)).ok, true);
    assert.strictEqual((await cartoon.coverReport(await sharp(good).modulate({ saturation: 0.85 }).png().toBuffer(), sent)).ok, true, `${kind}: a little paler`);
    assert.strictEqual((await cartoon.coverReport(await sharp(good).modulate({ saturation: 0.2 }).png().toBuffer(), sent)).why, 'grey', `${kind}: washed out`);
  }
  // The numbers the check goes by: the story cover is nearly all strong colour, the colouring book's about a tenth.
  const story = await cartoon.coverReport(await sharp(await coverSent(STORY)).resize(2048, 2048).png().toBuffer(), await coverSent(STORY));
  const dreams = await cartoon.coverReport(await sharp(await coverSent(BOOK)).resize(2048, 2048).png().toBuffer(), await coverSent(BOOK));
  assert.ok(story.colour > 0.7 && story.sent > 0.7, JSON.stringify(story));
  assert.ok(dreams.colour > 0.08 && dreams.colour < 0.2, JSON.stringify(dreams));
});

test('the colouring book\'s own cover (no AI cover) takes the child\'s photo, not the line-art cartoon face', { timeout: 60e3 }, async () => {
  const photo = await photoFace();
  const cartoonFace = await lineFace(); // what `face` is for this book once the AI drew the child: line art
  const answers = { name: 'Yousef', gender: 'boy' };
  const [cx, cy, h] = BOOK.pages[0].face;
  const PX = 1000;
  const P = (v) => Math.round((v / 100) * PX);
  const box = { left: P(cx - 0.4 * h), top: P(cy - 0.45 * h), width: P(0.8 * h), height: P(0.9 * h) }; // the face
  /** How much of the face is near white (a white patch), and the face's pixels. */
  const faceOf = async (data) => {
    const px = await sharp(await (await books.renderPage(data, 0, PX, { noText: true })).png().toBuffer()).extract(box).removeAlpha().raw().toBuffer();
    let white = 0;
    for (let i = 0; i < px.length; i += 3) if (Math.min(px[i], px[i + 1], px[i + 2]) > 225) white++;
    return { white: white / (px.length / 3), px };
  };
  const withPhoto = await faceOf({ book: BOOK, answers, face: photo });
  const asBefore = await faceOf({ book: BOOK, answers, face: cartoonFace });
  const fixed = await faceOf({ book: BOOK, answers, face: cartoonFace, photo });
  // The cartoon pasted on the colour cover: most of the face is a white patch (70%); the photo: skin (2%).
  assert.ok(asBefore.white > 0.5, `the line-art face on the cover is a white patch: ${asBefore.white.toFixed(3)}`);
  assert.ok(fixed.white < 0.05, `skin, not a white patch: ${fixed.white.toFixed(3)}`);
  assert.ok(fixed.px.equals(withPhoto.px), 'the same cover as with the photo alone');
  // The story book's cover keeps the cartoon face (it is a colour cartoon there), photo or not.
  const storyCartoon = await sharp(photo).modulate({ hue: 40 }).jpeg().toBuffer();
  const story = async (data) => (await books.renderPage(data, 0, 600, { noText: true })).png().toBuffer();
  assert.ok((await story({ book: STORY, answers, face: storyCartoon, photo })).equals(await story({ book: STORY, answers, face: storyCartoon })));
  // The colouring pages inside are not touched by it.
  const inside = async (data) => (await books.renderPage(data, 2, 600, { noText: true })).png().toBuffer();
  const faceLine = await books.lineArt(cartoonFace);
  assert.ok((await inside({ book: BOOK, answers, face: cartoonFace, faceLine, photo })).equals(await inside({ book: BOOK, answers, face: cartoonFace, faceLine })));
});

// ---------- 2. Redrawn colouring pages ----------
const pageArt = (name) => fs.readFileSync(path.join(ART, 'dreams', `${name}.png`));
const PICTURES = fs.readdirSync(path.join(ART, 'dreams')).filter((f) => f.endsWith('.png')).map((f) => f.slice(0, -4));

test('the book\'s own colouring pages pass the line-art report: as they are, cleaned, and saved as a redraw', { timeout: 120e3 }, async () => {
  assert.strictEqual(PICTURES.length, 26);
  for (const name of PICTURES) {
    const raw = await books.lineArtReport(pageArt(name));
    const clean = await books.cleanLineArt(pageArt(name));
    const cleaned = await books.lineArtReport(clean);
    // (Saved the way a redraw is: 2048 px JPEG.)
    const saved = await books.lineArtReport(await sharp(clean).resize(2048, 2048, { fit: 'cover' }).jpeg({ quality: 93 }).toBuffer());
    for (const [what, r] of [['as it is', raw], ['cleaned', cleaned], ['saved', saved]]) {
      assert.strictEqual(r.ok, true, `${name}, ${what}: ${JSON.stringify(r)}`);
      assert.strictEqual(r.grey, 0, `${name}, ${what}`);
      assert.strictEqual(r.colour, 0, `${name}, ${what}`);
      assert.ok(r.greyLines < 0.3 && r.white > 0.8 && r.black > 0.07, `${name}, ${what}: ${JSON.stringify(r)}`);
    }
    // Cleaning keeps the lines' weight: as much black as before, within a tenth.
    assert.ok(Math.abs(cleaned.black - raw.black) < raw.black * 0.1, `${name}: black ${raw.black} -> ${cleaned.black}`);
  }
});

test('a grey page is refused; a page with grey lines on off-white paper is cleaned to black on white', { timeout: 120e3 }, async () => {
  const W = 2048;
  const flat = (hex) => sharp({ create: { width: W, height: W, channels: 3, background: hex } }).png().toBuffer();
  const after = async (buf) => books.lineArtReport(await books.cleanLineArt(buf));
  // What the QA stand-in returned: a flat grey page (it printed 94% grey with "ready to print").
  let r = await after(await flat('#808080'));
  assert.deepStrictEqual([r.ok, r.why], [false, 'grey']);
  assert.ok(r.grey > 0.9, JSON.stringify(r));
  r = await after(await flat('#ff8800'));
  assert.deepStrictEqual([r.ok, r.why], [false, 'colour']);
  r = await after(await flat('#ffffff'));
  assert.deepStrictEqual([r.ok, r.why], [false, 'empty']);
  r = await after(await flat('#333333'));
  assert.deepStrictEqual([r.ok, r.why], [false, 'dark']);

  const art = pageArt('astronaut');
  const own = await books.lineArtReport(art);
  // Dark grey lines on light grey paper, soft and noisy (JPEG): not printable as it is, clean black on white after.
  const greyish = await sharp(art).linear(0.55, 110).blur(1.5).jpeg({ quality: 75 }).toBuffer();
  const before = await books.lineArtReport(greyish);
  assert.strictEqual(before.ok, false);
  assert.ok(before.greyLines > 0.9 && before.black < 0.01, `its lines are grey: ${JSON.stringify(before)}`);
  const clean = await books.cleanLineArt(greyish);
  r = await books.lineArtReport(clean);
  assert.strictEqual(r.ok, true, JSON.stringify(r));
  assert.ok(r.greyLines < 0.35 && r.white > 0.85, JSON.stringify(r));
  assert.ok(Math.abs(r.black - own.black) < own.black * 0.15, `the lines kept their weight: black ${own.black} -> ${r.black}`);
  const cm = await sharp(clean).metadata();
  assert.deepStrictEqual([cm.width, cm.height, cm.format], [W, W, 'png']);
  // Nothing but black and white is left, bar the lines' edges.
  const px = await greyOf(clean);
  let mid = 0;
  for (const v of px) if (v > 48 && v < 232) mid++;
  assert.ok(mid / px.length < 0.02, `${(mid / px.length * 100).toFixed(2)}% of the cleaned page is neither black nor white`);

  // A thin faint line is kept (a threshold at one value would have erased it), and a light shadow goes.
  // (Both in the white strip under the picture, where the caption goes.)
  const marks = svg(W, W, `<path d="M200 1760 H1800" stroke="#8c8c8c" stroke-width="3"/><rect x="300" y="1800" width="400" height="200" fill="#e2e2e2"/>`);
  const marked = await sharp(art).composite([{ input: marks, blend: 'multiply' }]).png().toBuffer();
  const was = await greyOf(marked);
  const out = await greyOf(await books.cleanLineArt(marked));
  let line = 0;
  for (let x = 400; x < 1600; x++) if (out[1760 * W + x] < 170) line++;
  assert.ok(line > 1150, `the thin grey line is still there (${line} of 1200 px)`);
  let shadow = 0;
  let shaded = 0;
  for (let y = 1820; y < 1980; y++) {
    for (let x = 320; x < 680; x++) {
      if (was[y * W + x] < 235) shaded++;
      if (out[y * W + x] < 250) shadow++;
    }
  }
  assert.strictEqual(shaded, 160 * 360, 'the shadow was there');
  assert.strictEqual(shadow, 0, 'the light shadow is white');
});

test('grey shading or colour that is more than a line is left in the cleaned page and reported', { timeout: 120e3 }, async () => {
  const W = 2048;
  const art = pageArt('astronaut');
  const face = (fill) => svg(W, W, `<ellipse cx="${W * 0.513}" cy="${W * 0.4}" rx="${W * 0.085}" ry="${W * 0.065}" fill="${fill}"/>`);
  const withFace = (fill) => sharp(art).composite([{ input: face(fill), blend: 'multiply' }]).png().toBuffer();
  const after = async (buf) => books.lineArtReport(await books.cleanLineArt(buf));
  // The redrawn head shaded in grey (about 1.4% of the page).
  let r = await after(await withFace('#a8a8a8'));
  assert.deepStrictEqual([r.ok, r.why], [false, 'grey']);
  assert.ok(r.grey > 0.01 && r.grey < 0.02, JSON.stringify(r));
  // ... or painted in a skin colour, or a suit filled in navy.
  r = await after(await withFace('#f0c39c'));
  assert.deepStrictEqual([r.ok, r.why], [false, 'colour']);
  assert.ok(r.colour > 0.01 && r.colour < 0.02, JSON.stringify(r));
  r = await after(await sharp(art).composite([{ input: svg(W, W, `<rect x="${W * 0.42}" y="${W * 0.5}" width="${W * 0.18}" height="${W * 0.15}" fill="#1c2a55"/>`), blend: 'multiply' }]).png().toBuffer());
  assert.deepStrictEqual([r.ok, r.why], [false, 'colour']);
  // The colour cover itself is not a colouring page.
  r = await after(fs.readFileSync(path.join(ART, 'dreams', 'cover.jpg')));
  assert.deepStrictEqual([r.ok, r.why], [false, 'colour']);
  // A patch smaller than the limit (0.2% of the page) passes: 0.1% of the page in grey.
  const side = Math.round(W * Math.sqrt(0.001));
  r = await after(await sharp(art).composite([{ input: svg(W, W, `<rect x="1700" y="150" width="${side}" height="${side}" fill="#a8a8a8"/>`), blend: 'multiply' }]).png().toBuffer());
  assert.strictEqual(r.ok, true, JSON.stringify(r));
  assert.ok(r.grey > 0.0005 && r.grey <= books.LINE_ART_OK.grey, JSON.stringify(r));
});

// ---------- 3. The pasted preview face ----------
test('a face that is line art already is cleaned, not traced a second time; a photo is traced as before', { timeout: 60e3 }, async () => {
  const photo = await photoFace();
  const bold = await lineFace(30);
  assert.strictEqual((await books.lineArtLike(photo)).lineArt, false);
  assert.strictEqual((await books.lineArtLike(bold)).lineArt, true);
  assert.strictEqual((await books.lineArtLike(await lineFace(12))).lineArt, true);
  // Grey lines on off-white paper, or soft ones, are line art too; a photo is not, whatever is done to it.
  assert.strictEqual((await books.lineArtLike(await sharp(await lineFace()).linear(0.55, 105).jpeg({ quality: 80 }).toBuffer())).lineArt, true, 'grey lines on off-white');
  assert.strictEqual((await books.lineArtLike(await sharp(await lineFace()).blur(2.5).jpeg({ quality: 70 }).toBuffer())).lineArt, true, 'soft lines');
  assert.strictEqual((await books.lineArtLike(await sharp(photo).greyscale().jpeg().toBuffer())).lineArt, false, 'a grey photo');
  assert.strictEqual((await books.lineArtLike(await sharp(photo).greyscale().linear(2.2, -150).jpeg().toBuffer())).lineArt, false, 'a harsh grey photo');
  const onWall = await sharp({ create: { width: 1000, height: 1250, channels: 3, background: '#fbfbfb' } }).composite([{ input: await sharp(photo).resize(560, 700).toBuffer(), left: 220, top: 300 }]).greyscale().jpeg().toBuffer();
  assert.strictEqual((await books.lineArtLike(onWall)).lineArt, false, 'a grey photo on a white wall');
  assert.strictEqual((await books.lineArtLike(fs.readFileSync(path.join(ART, 'dreams', 'cover.jpg')))).lineArt, false, 'a colour picture on light paper');
  // (Flat colours, as other tests' stand-ins return, are not line art.)
  for (const hex of ['#ff8800', '#d9a27e', '#ffffff', '#000000']) assert.strictEqual((await books.lineArtLike(await sharp({ create: { width: 720, height: 900, channels: 3, background: hex } }).jpeg().toBuffer())).lineArt, false, hex);

  const src = await greyOf(bold);
  const cleaned = await greyOf(await books.lineArt(bold));
  const traced = await greyOf(await books.lineArt(bold, 720, 900, { trace: true }));
  const at = (buf, x, y) => buf[y * 720 + x];
  // The cause: traced again, a filled pupil is hollow and a bold line is two thin ones with white between.
  assert.ok(at(src, 222, 478) < 60 && at(src, 360, 28) < 60, 'the drawing: a filled pupil, the top of the head\'s outline');
  assert.ok(at(traced, 222, 478) > 200, 'traced: the pupil is hollow');
  assert.ok(at(traced, 360, 28) > 200, 'traced: white down the middle of the bold outline');
  // Cleaned: the same lines, black where they were black and white where they were white.
  assert.ok(at(cleaned, 222, 478) < 10 && at(cleaned, 360, 28) < 10);
  let same = 0;
  let black = 0;
  let mid = 0;
  for (let i = 0; i < src.length; i++) {
    if ((src[i] < 128) === (cleaned[i] < 128)) same++;
    if (cleaned[i] <= 48) black++;
    else if (cleaned[i] < 232) mid++;
  }
  assert.ok(same / src.length > 0.995, `${(same / src.length * 100).toFixed(2)}% of the picture is as it was drawn`);
  assert.ok(mid / (mid + black) < 0.12, `${(mid / (mid + black) * 100).toFixed(1)}% of its ink is grey (edges)`);
  const meta = await sharp(await books.lineArt(bold)).metadata();
  assert.deepStrictEqual([meta.width, meta.height, meta.channels], [720, 900, 1]);
  // A photo: traced, exactly as before.
  assert.ok((await books.lineArt(photo)).equals(await books.lineArt(photo, 720, 900, { trace: true })));
});

test('every colouring page\'s drawn head is measured: closed round the face spot, its features found, a face fitted', { timeout: 120e3 }, async () => {
  for (const page of BOOK.pages) {
    if (!page.face || page.type === 'cover') continue;
    for (const g of ['', '-girl']) {
      const file = `dreams/${page.img}${g}.png`;
      const head = await books.drawnHead(file, page.face);
      assert.ok(head, `${file}: the head is closed round the face spot`);
      let n = 0;
      for (const v of head.features) n += v;
      assert.ok(n > 3000, `${file}: ${n} px of drawn features`);
      assert.ok(head.fit.k >= 1.1 && head.fit.k <= 1.66, `${file}: the face is drawn ${head.fit.k.toFixed(2)} x the spot`);
    }
  }
});

test('the drawn face is taken off whole and nothing beside it is touched (every picture)', { timeout: 180e3 }, async () => {
  const PX = 1024; // the size the heads are measured at
  const blank = await blankFace();
  for (const page of BOOK.pages) {
    if (!page.face || page.type === 'cover') continue;
    for (const gender of ['boy', 'girl']) {
      const i = BOOK.pages.indexOf(page);
      const file = `dreams/${page.img}${gender === 'girl' ? '-girl' : ''}.png`;
      const answers = { name: 'Laila', gender };
      const bare = await greyOf(await (await books.renderPage({ book: BOOK, answers }, i, PX, { noText: true })).png().toBuffer());
      const empty = await greyOf(await (await books.renderPage({ book: BOOK, answers, faceLine: blank }, i, PX, { noText: true })).png().toBuffer());
      const head = await books.drawnHead(file, page.face);
      let left = 0;
      let drawn = 0;
      let cut = 0;
      for (let y = 0; y < PX; y++) {
        for (let x = 0; x < PX; x++) {
          const j = y * PX + x;
          if (bare[j] >= 128) continue; // not the drawing's ink
          const hx = x - head.x0;
          const hy = y - head.y0;
          if (hx >= 0 && hy >= 0 && hx < head.w && hy < head.h && head.features[hy * head.w + hx]) { drawn++; if (empty[j] < 128) left++; } else if (empty[j] !== bare[j]) cut++;
        }
      }
      assert.ok(drawn > 2000, `${file}: ${drawn} px of drawn face`);
      assert.strictEqual(left, 0, `${file}: ${left} of ${drawn} px of the drawn face are left`);
      assert.strictEqual(cut, 0, `${file}: ${cut} px of the drawing beside the face were changed`);
      // The eyes of the drawn face in particular: white now, where they were black.
      for (const side of [-1, 1]) {
        const ex = Math.round(((page.face[0] + side * page.face[3] / 2) / 100) * PX);
        const ey = Math.round((page.face[1] / 100) * PX);
        let dark = 0;
        for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) if (empty[(ey + dy) * PX + ex + dx] < 128) dark++;
        assert.strictEqual(dark, 0, `${file}: ink left at the drawn ${side < 0 ? 'left' : 'right'} eye`);
      }
    }
  }
});

test('the pasted face prints in bold black lines of the page\'s own weight (was thin and grey)', { timeout: 180e3 }, async () => {
  const PX = books.PRINT_PX;
  const blank = await blankFace();
  const faces = { photo: await books.lineArt(await photoFace()), drawn: await books.lineArt(await lineFace()), bold: await books.lineArt(await lineFace(30)) };
  for (const img of ['astronaut', 'superhero']) {
    const i = BOOK.pages.findIndex((p) => p.img === img);
    const [cx, cy, h, eyes] = BOOK.pages[i].face;
    const answers = { name: 'Yousef', gender: 'boy' };
    const P = (v) => Math.round((v / 100) * PX);
    const box = { left: P(cx - (eyes + 12) / 2), top: P(cy - 0.75 * h), width: P(eyes + 12), height: P(1.5 * h) };
    const crop = async (data) => greyOf(await sharp(await (await books.renderPage(data, i, PX, { noText: true })).png({ compressionLevel: 1 }).toBuffer()).extract(box).png({ compressionLevel: 1 }).toBuffer());
    const bare = await crop({ book: BOOK, answers });
    const empty = await crop({ book: BOOK, answers, faceLine: blank });
    // The page's own lines round the face, by the same measure.
    const pageInk = Uint8Array.from(bare, (v) => (v < 128 ? 1 : 0));
    const pageWeight = lineWeight(pageInk, box.width, box.height);
    for (const [name, faceLine] of Object.entries(faces)) {
      const with_ = await crop({ book: BOOK, answers, faceLine });
      const ink = new Uint8Array(with_.length);
      let black = 0;
      let grey = 0;
      let x0 = Infinity;
      let x1 = -1;
      for (let k = 0; k < with_.length; k++) {
        if (with_[k] >= 232 || empty[k] - with_[k] < 24) continue; // paper, or the drawing itself
        if (with_[k] < 128) { ink[k] = 1; x0 = Math.min(x0, k % box.width); x1 = Math.max(x1, k % box.width); }
        if (with_[k] <= 48) black++; else grey++;
      }
      const label = `${img}, ${name} face`;
      assert.ok(black + grey > 8000, `${label}: ${black + grey} px of face`);
      // Black, not grey: before, 80-99% of the face's pixels were mid-grey at print size.
      assert.ok(grey / (black + grey) < 0.2, `${label}: ${(grey / (black + grey) * 100).toFixed(1)}% of the face's ink is grey`);
      // As bold as the page: before, 3-6 px (0.12-0.25% of the page); the pages' own lines are 0.44-0.61%.
      const weight = lineWeight(ink, box.width, box.height);
      assert.ok(weight >= PX * 0.0045 && weight <= PX * 0.011, `${label}: lines ${weight.toFixed(1)} px, ${(weight / PX * 100).toFixed(2)}% of the page`);
      assert.ok(weight >= pageWeight * 0.5 && weight <= pageWeight * 1.25, `${label}: lines ${weight.toFixed(1)} px, the page's ${pageWeight.toFixed(1)} px`);
      // Not smaller than before (the features alone were 7.7-11.9% of the page wide), and inside the head.
      const wide = ((x1 - x0 + 1) / PX) * 100;
      assert.ok(wide > 9 && wide < eyes + 8, `${label}: ${wide.toFixed(1)}% of the page wide`);
      // It never draws over the head's own outline or hair: where the drawing has ink, the page is as it was.
      for (let k = 0; k < with_.length; k++) if (empty[k] < 100) assert.ok(with_[k] < 128, `${label}: the drawing's own line was changed`);
    }
  }
});

test('"This book belongs to": the big face is sharp, black and whole', { timeout: 120e3 }, async () => {
  const PX = books.PRINT_PX;
  const i = BOOK.pages.findIndex((p) => p.type === 'belongs');
  const answers = { name: 'Yousef', gender: 'boy' };
  const box = { left: Math.round(PX * 0.28), top: Math.round(PX * 0.17), width: Math.round(PX * 0.44), height: Math.round(PX * 0.52) };
  for (const [name, source] of [['photo', await photoFace()], ['drawn', await lineFace()]]) {
    const faceLine = await books.lineArt(source);
    const px = await greyOf(await sharp(await (await books.renderPage({ book: BOOK, answers, faceLine }, i, PX)).png({ compressionLevel: 1 }).toBuffer()).extract(box).png({ compressionLevel: 1 }).toBuffer());
    let black = 0;
    let grey = 0;
    for (const v of px) {
      if (v <= 48) black++;
      else if (v < 232) grey++;
    }
    assert.ok(black > 50000, `${name}: ${black} px of face`);
    // Before: 81-92% of its ink was grey (a blur of 6 px at this size).
    assert.ok(grey / (black + grey) < 0.06, `${name}: ${(grey / (black + grey) * 100).toFixed(1)}% of the face's ink is grey`);
    // Sharp: across a line's edge the page goes from white to black within 3 px.
    let edges = 0;
    let soft = 0;
    for (let y = 10; y < box.height - 10; y += 7) {
      for (let x = 3; x < box.width - 4; x++) {
        const j = y * box.width + x;
        if (px[j] >= 128 && px[j + 1] < 128) { edges++; if (!(px[j - 2] > 200 && px[j + 3] < 60)) soft++; }
      }
    }
    assert.ok(edges > 300, `${name}: ${edges} edges`);
    assert.ok(soft / edges < 0.25, `${name}: ${soft} of ${edges} edges are soft`);
  }
  // The drawn face is there whole: the top of its head's outline, its chin, both sides (the oval mask had cut them).
  const faceLine = await books.lineArt(await lineFace());
  const full = await greyOf(await (await books.renderPage({ book: BOOK, answers, faceLine }, i, PX)).png({ compressionLevel: 1 }).toBuffer());
  const fh = Math.round(PX * 0.5);
  const fw = Math.round(fh * 0.8);
  const left = Math.round(PX / 2 - fw / 2);
  const top = Math.round(PX * 0.18);
  const inkNear = (u, v) => {
    const x = Math.round(left + (u / 720) * fw);
    const y = Math.round(top + (v / 900) * fh);
    for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) if (full[(y + dy) * PX + x + dx] < 60) return true;
    return false;
  };
  assert.ok(inkNear(360, 28), 'the top of the head');
  assert.ok(inkNear(360, 872), 'the chin');
  assert.ok(inkNear(57, 500) && inkNear(663, 500), 'both cheeks');
});
