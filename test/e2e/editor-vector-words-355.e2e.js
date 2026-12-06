'use strict';

// #355 / #352 (Management, 6 Dec 2026, relayed on issue #355: "words only, and turn off curved text on laser designs"):
// on a side made from a vector laser design (its pieces carry vecDesign) the customer adds words only, in a straight line.
//  1. the plaque opened from its link: the photo, shapes, library and sticker tools (and the phone's «المزيد» rows) are off, so is
//     the AI picture tab; a picked word has no curve control; on the same product with no design, and on a mug, they all show;
//  2. a word added with a curve lands straight (curve 0), in one Undo step;
//  3. a picture dropped on the stage, or chosen in the (hidden) file input, is refused with the server's sentence (ar and en),
//     and nothing is added; a mug still takes it;
//  4. a normal ready design picked in the Templates panel replaces the vector pieces, «رجّع اللي قبله» brings them back;
//  5. the vector design picked where the customer has a picture, a shape and curved words: the picture and the shape go, the
//     words stay straight, «رجّع اللي قبله» brings it all back;
//  6. the plaque with a typed word added to the cart: the vector details and the straight word are saved.
// Run: PREVIEW_LOCK=off node --test test/e2e/editor-vector-words-355.e2e.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');

const FONT = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'book-fonts', 'cairo-arabic-700-normal.ttf'));
const SENTENCE = {
  en: 'On this laser design you can add words only, in a straight line. Remove the pictures, shapes or curved words.',
  ar: 'على تصميم الليزر ده تقدر تضيف كلام بس، في سطر مستقيم. شيل الصور أو الأشكال أو الكلام المقوّس.',
};

function makeZip(files) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const f of files) {
    const name = Buffer.from(f.name, 'utf8');
    const raw = Buffer.isBuffer(f.data) ? f.data : Buffer.from(f.data);
    const packed = zlib.deflateRawSync(raw);
    const crc = zlib.crc32(raw);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x800, 6); local.writeUInt16LE(8, 8);
    local.writeUInt32LE(crc, 14); local.writeUInt32LE(packed.length, 18); local.writeUInt32LE(raw.length, 22); local.writeUInt16LE(name.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(0x800, 8); central.writeUInt16LE(8, 10);
    central.writeUInt32LE(crc, 16); central.writeUInt32LE(packed.length, 20); central.writeUInt32LE(raw.length, 24); central.writeUInt16LE(name.length, 28); central.writeUInt32LE(offset, 42);
    locals.push(local, name, packed);
    centrals.push(central, name);
    offset += 30 + name.length + packed.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}

// The plaque, drawn at 160 x 220 mm: a red cut frame, a black engraved heart, the name as words.
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="160mm" height="220mm" viewBox="0 0 160 220">
  <rect x="5" y="5" width="120" height="170" rx="4" fill="none" stroke="#ff0000" stroke-width="0.1"/>
  <path d="M65 60 C50 40 25 55 40 75 L65 100 L90 75 C105 55 80 40 65 60 Z" fill="#000000"/>
  <text x="65" y="140" font-size="16" font-family="Montserrat" text-anchor="middle" fill="#000000">Yasmine</text>
</svg>`;

let srv;
let browser;
let token;
let circlePng;
const ids = {};
const call = (url, method = 'GET', body, headers = {}) => fetch(srv.base + url, {
  method,
  headers: { ...(Buffer.isBuffer(body) ? { 'Content-Type': 'application/zip' } : { 'Content-Type': 'application/json' }), Authorization: `Bearer ${token}`, ...headers },
  body: body === undefined ? undefined : Buffer.isBuffer(body) ? body : JSON.stringify(body),
});

test.before(async () => {
  srv = await startServer({ requireApproval: false });
  token = (await (await fetch(`${srv.base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'secret' }) })).json()).token;
  const font = await call(`/api/admin/fonts?nameEn=${encodeURIComponent('Brand Kufi')}&nameAr=${encodeURIComponent('براند كوفي')}&scripts=ar&licence=1`, 'POST', FONT, { 'Content-Type': 'application/octet-stream' });
  assert.strictEqual(font.status, 201, await font.clone().text());
  // A plain ready design too (a picture of a circle), so a normal pick can be made on the plaque.
  circlePng = await sharp({ create: { width: 1600, height: 1600, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1600"><circle cx="800" cy="800" r="600" fill="#1d2a44"/></svg>') }]).png().toBuffer();
  const up = await call('/api/admin/library/uploads', 'POST', makeZip([{ name: 'signs/plaque.svg', data: SVG }, { name: 'signs/circle.png', data: circlePng }]), { 'x-file-name': 'designs.zip' });
  assert.ok([201, 202].includes(up.status), await up.clone().text());
  let batch = (await up.json()).batch;
  for (let i = 0; batch.status === 'reading' && i < 150; i++) {
    await new Promise((r) => setTimeout(r, 200));
    batch = (await (await call(`/api/admin/library/uploads/${batch.id}`)).json()).batch;
  }
  assert.strictEqual(batch.status, 'ready', JSON.stringify(batch.skipped));
  const plaque = batch.items.find((x) => x.vector);
  const circle = batch.items.find((x) => !x.vector && /circle/.test(x.path || x.name || ''));
  assert.ok(plaque && circle, JSON.stringify(batch.items.map((x) => x.path)));
  const pub = await call(`/api/admin/library/uploads/${batch.id}/publish`, 'POST', {
    items: [
      { id: plaque.id, name: { en: 'Heart plaque', ar: 'لوحة قلب' }, products: ['engrplaque'], sizeOk: true },
      { id: circle.id, name: { en: 'Blue circle', ar: 'دايرة زرقا' }, products: ['engrplaque'], sizeOk: true },
    ],
  });
  assert.strictEqual(pub.status, 200, await pub.clone().text());
  const done = await pub.json();
  assert.strictEqual(done.published.length, 2, JSON.stringify(done.skipped));
  ids.plaque = done.published[0].designId;
  ids.circle = done.published[1].designId;
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

const AR_PHONE = { lang: 'ar', width: 360, height: 780, phone: true };
const EN_DESK = { lang: 'en', width: 1366, height: 768 };
async function open(view, query, ready = () => true) {
  const ctx = await browser.newContext({ viewport: { width: view.width, height: view.height }, deviceScaleFactor: 1, ...(view.phone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, view.lang);
  const page = await ctx.newPage();
  page.on('dialog', (d) => d.accept().catch(() => {}));
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/editor?${query}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
  await page.waitForFunction(`(${ready.toString()})(window.__editor.canvas.getObjects().length)`, null, { timeout: 30000 });
  await page.waitForFunction(() => window.__editor.canvas.getObjects().every((o) => o.type !== 'image' || (o.getElement() && o.getElement().naturalWidth > 0)), null, { timeout: 30000 });
  return { ctx, page };
}
const openPlaque = (view) => open(view, `product=engrplaque&library=${ids.plaque}&size=13x18`, (n) => n >= 3);

/** What the customer can reach: the four rail tools, the phone's two «المزيد» rows, the AI picture tab (all as drawn). */
const toolsState = (page) => page.evaluate(() => {
  const shown = (el) => Boolean(el) && !el.hidden && el.getClientRects().length > 0;
  const rail = {};
  for (const k of ['upload', 'shapes', 'library', 'stickers']) {
    const b = document.querySelector(`.tools .tool[data-flyout="${k}"]`);
    rail[k] = Boolean(b) && !b.hidden;
  }
  const rows = {};
  for (const k of ['shapes', 'library']) {
    const r = document.querySelector(`#flyout-more [data-more="${k}"]`);
    rows[k] = Boolean(r) && !r.hidden;
  }
  const logo = document.querySelector('[data-ai-tab="logo"]');
  return { rail, rows, aiLogoTab: Boolean(logo) && !logo.hidden, shownRail: ['upload', 'shapes', 'library', 'stickers'].map((k) => shown(document.querySelector(`.tools .tool[data-flyout="${k}"]`))) };
});
/** Picks the word on the side shown, as a tap does, and gives whether its curve control is in the page. */
async function pickWord(page) {
  await page.evaluate(() => {
    const { canvas } = window.__editor;
    const w = canvas.getObjects().find((o) => o.type === 'i-text');
    canvas.discardActiveObject();
    canvas.setActiveObject(w);
    canvas.fire('selection:created', { selected: [w] });
    canvas.requestRenderAll();
  });
  await page.waitForFunction(() => document.querySelector('#p-text') || document.querySelector('[data-el="font"]'), null, { timeout: 10000 });
  return page.evaluate(() => ({ curve: Boolean(document.querySelector('#p-curve')), straighten: Boolean(document.querySelector('[data-act="straighten"]')) }));
}
const sideState = (page) => page.evaluate(() => window.__editor.canvas.getObjects().map((o) => ({ type: o.type, text: o.text || '', curve: o.curve || 0, vec: Boolean(o.vecDesign), tpl: Boolean(o.tplPiece) })));
const toastText = (page) => page.evaluate(() => [...document.querySelectorAll('.toast.error')].map((x) => x.textContent));
const pngFile = (name) => ({ name, mimeType: 'image/png', buffer: circlePng });

for (const view of [AR_PHONE, EN_DESK]) {
  test(`#355 words only: on the vector plaque the picture tools are off and words have no curve control (${view.lang} ${view.width})`, { timeout: 120000 }, async () => {
    let { ctx, page } = await openPlaque(view);
    try {
      let s = await toolsState(page);
      assert.deepStrictEqual(s.rail, { upload: false, shapes: false, library: false, stickers: false }, 'the four tools are off');
      assert.deepStrictEqual(s.rows, { shapes: false, library: false }, 'and the phone\'s «المزيد» rows');
      assert.strictEqual(s.aiLogoTab, false, 'the AI picture tab is off');
      assert.deepStrictEqual(s.shownRail, [false, false, false, false], 'none is drawn');
      if (view.phone) {
        await page.click('.tool-more');
        await page.waitForSelector('#flyout-more:not([hidden])');
        assert.ok(!(await page.locator('#flyout-more [data-more="shapes"]').isVisible()), 'no «الأشكال» row');
        assert.ok(!(await page.locator('#flyout-more [data-more="library"]').isVisible()), 'no library row');
        assert.ok(await page.locator('#flyout-more [data-more="layers"]').isVisible(), 'the layers row stays');
        await page.locator('.fly-close:visible').first().click();
      }
      const picked = await pickWord(page);
      assert.deepStrictEqual(picked, { curve: false, straighten: false }, 'no curve control, no «اعدله» for the words');
    } finally {
      await ctx.close();
    }
    // The same tools are there on the product with no design, and on a mug.
    for (const q of ['product=engrplaque&size=13x18', 'product=mug']) {
      ({ ctx, page } = await open(view, q));
      try {
        const s = await toolsState(page);
        assert.deepStrictEqual(s.rail, { upload: true, shapes: true, library: true, stickers: true }, `${q}: the tools show`);
        assert.deepStrictEqual(s.rows, { shapes: true, library: true }, `${q}: and the rows`);
        assert.strictEqual(s.aiLogoTab, true, `${q}: and the AI picture tab`);
        await page.evaluate(() => {
          const { canvas } = window.__editor;
          canvas.add(new fabric.IText('Hello', { left: 250, top: 300, fontFamily: 'Cairo', fontSize: 30, curve: 40 }));
        });
        assert.strictEqual((await sideState(page))[0].curve, 40, `${q}: a curved word stays curved on a normal design`);
        const picked = await pickWord(page);
        assert.strictEqual(picked.curve, true, `${q}: the curve control is there`);
      } finally {
        await ctx.close();
      }
    }
  });

  test(`#355 words only: a curved word lands straight, in one step; a picture dropped or chosen is refused (${view.lang} ${view.width})`, { timeout: 120000 }, async () => {
    const { ctx, page } = await openPlaque(view);
    try {
      const before = await sideState(page);
      assert.strictEqual(before.length, 3);
      const steps = () => page.evaluate(() => { const { st } = window.__editor; const h = st.history[st.side]; return h ? h.stack.length : 0; });
      const stepsBefore = await steps();
      await page.evaluate(() => {
        const { canvas } = window.__editor;
        canvas.add(new fabric.IText('Curved', { left: 250, top: 300, fontFamily: 'Cairo', fontSize: 30, curve: 40, name: 'Text' }));
      });
      let s = await sideState(page);
      assert.strictEqual(s.length, 4);
      assert.strictEqual(s[3].curve, 0, 'the added word is straight');
      assert.strictEqual(await steps(), stepsBefore + 1, 'one history step for the word');
      // A copy of a curved word (a paste) is straightened too; Undo takes the word off in one step.
      await page.evaluate(() => {
        const { canvas } = window.__editor;
        const w = canvas.getObjects()[3];
        w.set({ curve: 0 });
        w.clone((c) => { c.set({ curve: 60, left: 300 }); canvas.add(c); }, ['curve', 'name']);
      });
      s = await sideState(page);
      assert.strictEqual(s[4].curve, 0, 'a copy is straight too');
      await page.click('#undo');
      await page.waitForFunction(() => window.__editor.canvas.getObjects().length === 4);
      // The word of the design itself, curved by a saved copy, is straightened when the side loads again (Undo/Redo).
      // A picture dropped on the stage.
      const drop = () => page.evaluate(async (b64) => {
        const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        const dt = new DataTransfer();
        dt.items.add(new File([bin], 'logo.png', { type: 'image/png' }));
        const ev = new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true });
        document.getElementById('stage').dispatchEvent(ev);
      }, circlePng.toString('base64'));
      await drop();
      await page.waitForFunction(() => document.querySelector('.toast.error'), null, { timeout: 10000 });
      assert.deepStrictEqual(await toastText(page), [SENTENCE[view.lang]], 'the sentence, in the page\'s language, as a red toast');
      assert.strictEqual((await sideState(page)).length, 4, 'nothing was added');
      // A file chosen in the (hidden) file input: the same.
      await page.evaluate(() => document.querySelectorAll('.toast').forEach((x) => x.remove()));
      await page.setInputFiles('#file-input', pngFile('logo.png'));
      await page.waitForFunction(() => document.querySelector('.toast.error'), null, { timeout: 10000 });
      assert.deepStrictEqual(await toastText(page), [SENTENCE[view.lang]]);
      assert.strictEqual((await sideState(page)).length, 4, 'nothing was added');
      // A shape or a sticker that arrives anyway (the page's own add path, and a paste).
      await page.evaluate(() => document.querySelectorAll('.toast').forEach((x) => x.remove()));
      const shape = await page.evaluate(() => {
        const { canvas } = window.__editor;
        canvas.add(new fabric.Rect({ left: 200, top: 200, width: 40, height: 40, fill: '#000' }));
        return canvas.getObjects().length;
      });
      assert.strictEqual(shape, 4, 'a shape added by any path is taken off again');
      assert.deepStrictEqual(await toastText(page), [SENTENCE[view.lang]]);
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  });
}

test('#355 words only: a mug still takes the picture dropped on it', { timeout: 120000 }, async () => {
  const { ctx, page } = await open(EN_DESK, 'product=mug');
  try {
    await page.setInputFiles('#file-input', pngFile('logo.png'));
    await page.waitForFunction(() => window.__editor.canvas.getObjects().some((o) => o.type === 'image'), null, { timeout: 20000 });
    assert.deepStrictEqual(await toastText(page), []);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('#355 words only: a normal ready design picked on the plaque replaces the vector pieces; «رجّع اللي قبله» brings them back', { timeout: 120000 }, async () => {
  const { ctx, page } = await openPlaque(EN_DESK);
  try {
    await page.evaluate(() => { const { canvas } = window.__editor; canvas.add(new fabric.IText('mine', { left: 250, top: 300, fontFamily: 'Cairo', fontSize: 30, name: 'Text' })); });
    assert.strictEqual((await sideState(page)).length, 4);
    // Picked in the Templates panel, as a customer does.
    await page.click('.tool[data-flyout="templates"]');
    await page.waitForSelector('#template-grid [data-tplkey]', { timeout: 20000 });
    const key = await page.evaluate((id) => { const b = [...document.querySelectorAll('#template-grid [data-tplkey]')].find((x) => x.dataset.tplkey.includes(id)); return b ? b.dataset.tplkey : null; }, ids.circle);
    assert.ok(key, 'the plain design is in the Templates panel');
    await page.click(`#template-grid [data-tplkey="${key}"]`);
    await page.waitForFunction(() => !window.__editor.canvas.getObjects().some((o) => o.vecDesign), null, { timeout: 20000 });
    let s = await sideState(page);
    assert.ok(s.some((o) => o.text === 'mine') && s.some((o) => o.type === 'image'), JSON.stringify(s));
    assert.ok(!s.some((o) => o.vec), 'the vector pieces are gone');
    assert.deepStrictEqual((await toolsState(page)).rail, { upload: true, shapes: true, library: true, stickers: true }, 'the tools are back');
    const undo = page.locator('.toast button', { hasText: /bring/i }).first();
    await undo.waitFor({ timeout: 10000 });
    await undo.click();
    await page.waitForFunction(() => window.__editor.canvas.getObjects().some((o) => o.vecDesign), null, { timeout: 15000 });
    s = await sideState(page);
    assert.deepStrictEqual(s.map((o) => [o.type, o.vec]), [['path', true], ['path', true], ['i-text', true], ['i-text', false]], 'the vector design and the word, as before');
    assert.deepStrictEqual((await toolsState(page)).rail, { upload: false, shapes: false, library: false, stickers: false }, 'the tools are off again');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('#355 words only: the vector design picked where the customer has a picture, a shape and curved words: they go, the words stay straight; «رجّع اللي قبله» brings them back', { timeout: 120000 }, async () => {
  const { ctx, page } = await open(EN_DESK, 'product=engrplaque&size=13x18');
  try {
    await page.setInputFiles('#file-input', pngFile('mine.png'));
    await page.waitForFunction(() => window.__editor.canvas.getObjects().some((o) => o.type === 'image'), null, { timeout: 20000 });
    await page.evaluate(() => {
      const { canvas } = window.__editor;
      canvas.add(new fabric.Rect({ left: 100, top: 100, width: 40, height: 40, fill: '#000', name: 'Shape' }));
      canvas.add(new fabric.IText('mine', { left: 250, top: 300, fontFamily: 'Cairo', fontSize: 30, curve: 40, name: 'Text' }));
    });
    let s = await sideState(page);
    assert.deepStrictEqual(s.map((o) => [o.type, o.curve]), [['image', 0], ['rect', 0], ['i-text', 40]], 'a normal design keeps the curve');
    await page.evaluate((id) => window.__editor.useTemplateEntry({ design: { id } }), ids.plaque);
    await page.waitForFunction(() => window.__editor.canvas.getObjects().some((o) => o.vecDesign), null, { timeout: 20000 });
    s = await sideState(page);
    assert.deepStrictEqual(s.map((o) => [o.type, o.vec]), [['i-text', false], ['path', true], ['path', true], ['i-text', true]], 'the picture and the shape are off; the word and the design are on');
    assert.strictEqual(s[0].text, 'mine');
    assert.ok(s.every((o) => !o.curve), 'every word is straight');
    assert.deepStrictEqual((await toolsState(page)).rail, { upload: false, shapes: false, library: false, stickers: false });
    const undo = page.locator('.toast button', { hasText: /bring/i }).first();
    await undo.waitFor({ timeout: 10000 });
    await undo.click();
    await page.waitForFunction(() => !window.__editor.canvas.getObjects().some((o) => o.vecDesign), null, { timeout: 15000 });
    s = await sideState(page);
    assert.deepStrictEqual(s.map((o) => [o.type, o.curve]), [['image', 0], ['rect', 0], ['i-text', 40]], 'the picture, the shape and the curved word are back');
    assert.deepStrictEqual((await toolsState(page)).rail, { upload: true, shapes: true, library: true, stickers: true });
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

/** Adds the design open in `page` to the cart; gives the design's id on the server. */
async function toCart(page) {
  await page.waitForSelector('#add-to-cart', { state: 'visible', timeout: 60000 });
  await page.click('#add-to-cart');
  await page.waitForURL(/\/cart/, { timeout: 90000 });
  await page.waitForLoadState('load');
  await page.waitForFunction(() => window.POD && POD.getCart && POD.getCart().length >= 1, null, { timeout: 15000 });
  return page.evaluate(() => POD.getCart()[0].designId);
}

test('#355 words only: the plaque with a typed word still goes to the cart, the word straight and the vector details kept', { timeout: 240000 }, async () => {
  const { ctx, page } = await openPlaque(AR_PHONE);
  try {
    await page.evaluate(() => {
      const { canvas } = window.__editor;
      canvas.add(new fabric.IText('Sami', { left: 250, top: 330, fontFamily: 'Cairo', fontSize: 30, curve: 50, name: 'Text' }));
      canvas.fire('object:modified', { target: canvas.getObjects()[3] });
    });
    await page.waitForTimeout(600);
    const id = await toCart(page);
    const ed = JSON.parse(fs.readFileSync(srv.store.designFile(id, 'editor.json'), 'utf8'));
    const objs = ed.front.objects;
    assert.deepStrictEqual(objs.map((o) => [o.type, o.vecRole || null, Boolean(o.vecId), o.vecDesign || null]), [
      ['path', 'cut', true, ids.plaque], ['path', 'engrave', true, ids.plaque], ['i-text', 'engrave', false, ids.plaque], ['i-text', null, false, null],
    ], 'saved with their vector details');
    const word = objs.find((o) => o.text === 'Sami');
    assert.ok(!Number(word.curve), `the typed word is straight (${word.curve})`);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});
