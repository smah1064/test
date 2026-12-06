'use strict';

// #355: the editor's part of #351 and #352 (Management's yes to the pictures, 6 Dec 2026, docs/designs/351-352/, board 7).
// Everything is made the way the shop makes it: Management adds a font («Brand Kufi», a TTF) and uploads a zip with a
// two-sided business card PSD (front: a background, a logo and the name in that font; back: a background and a logo) and a
// laser plaque in vectors (a cut frame, an engraved heart, the name as words). Both are published from the upload screen's
// API. Then, in Arabic at 360 x 780 (a phone) and English at 1366 x 768:
//  1. the card opens with its back on the back side, each piece in its place; the name is in the team's font, measured in
//     it; that font is in the font list (the Arabic group) and in the print file's fonts;
//  2. picked in the Templates panel while the back is open: the front and the back each get their side, the customer's
//     own pieces stay, a second pick replaces the first and «رجّعه» brings the first back on both sides;
//  3. the plaque: its cut line can't be picked, unlocked or deleted (a fixed lock in the layers list), the layers have
//     their names in the page's language, «اختار الكل» leaves the cut line out, the pieces aren't grouped;
//  4. saved as it opened, the workshop gets the original files (nothing changed); with the name changed and the heart
//     moved, the workshop's file is rebuilt from what was saved (vecDesign, vecId, vecRole, vecBox, vecText kept);
//  5. on a one-piece cut-out product (the cake topper) the drawing's parts aren't counted as pieces falling apart.
// Run: PREVIEW_LOCK=off node --test test/e2e/editor-layered-355.e2e.js   (SHOTS=1 SHOT_DIR=… for pictures)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const { writePsdBuffer, initializeCanvas } = require('ag-psd');
const { loadPlaywright, startServer } = require('./helpers');

const SHOTS = process.env.SHOTS === '1';
const SHOT_DIR = process.env.SHOT_DIR || os.tmpdir();
const FONT = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'book-fonts', 'cairo-arabic-700-normal.ttf'));
const TEAM_FONT = 'Brand Kufi';

// ---------- The upload (as test/psd-upload-351.test.js and test/vector-laser-352.test.js make theirs) ----------
initializeCanvas(() => { throw new Error('no canvas'); }, (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }));
function img(w, h, rgba) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) data.set(rgba, i * 4);
  return { width: w, height: h, data };
}
const layer = (name, left, top, w, h, rgba) => ({ name, left, top, right: left + w, bottom: top + h, imageData: img(w, h, rgba) });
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
// The card: two artboards «وش» and «ضهر», 1050 x 600 each.
const PSD = () => writePsdBuffer({
  width: 2200, height: 600,
  children: [
    { name: 'ضهر', artboard: { rect: { left: 1150, top: 0, right: 2200, bottom: 600 } }, children: [
      layer('back bg', 1150, 0, 1050, 600, [232, 184, 74, 255]),
      layer('back logo', 1550, 150, 200, 200, [15, 45, 74, 255]),
    ] },
    { name: 'وش', artboard: { rect: { left: 0, top: 0, right: 1050, bottom: 600 } }, children: [
      layer('front bg', 0, 0, 1050, 600, [15, 45, 74, 255]),
      layer('logo', 60, 60, 120, 120, [232, 184, 74, 255]),
      { name: 'name', text: { text: 'محمد سامي', transform: [1, 0, 0, 1, 520, 250], style: { font: { name: 'HelveticaNeue-Bold' }, fontSize: 60, fillColor: { r: 255, g: 255, b: 255 } } } },
    ] },
  ],
});
// The plaque, drawn at 160 x 220 mm: a red cut frame, a black engraved heart, the name as words.
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="160mm" height="220mm" viewBox="0 0 160 220">
  <rect x="5" y="5" width="120" height="170" rx="4" fill="none" stroke="#ff0000" stroke-width="0.1"/>
  <path d="M65 60 C50 40 25 55 40 75 L65 100 L90 75 C105 55 80 40 65 60 Z" fill="#000000"/>
  <text x="65" y="140" font-size="16" font-family="Montserrat" text-anchor="middle" fill="#000000">Yasmine</text>
</svg>`;

let srv;
let browser;
let token;
const ids = {};
const call = (url, method = 'GET', body, headers = {}) => fetch(srv.base + url, {
  method,
  headers: { ...(Buffer.isBuffer(body) ? { 'Content-Type': 'application/zip' } : { 'Content-Type': 'application/json' }), Authorization: `Bearer ${token}`, ...headers },
  body: body === undefined ? undefined : Buffer.isBuffer(body) ? body : JSON.stringify(body),
});

test.before(async () => {
  srv = await startServer({ requireApproval: false });
  token = (await (await fetch(`${srv.base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'secret' }) })).json()).token;
  // Management adds a font (Arabic letters), with the licence ticked.
  const font = await call(`/api/admin/fonts?nameEn=${encodeURIComponent(TEAM_FONT)}&nameAr=${encodeURIComponent('براند كوفي')}&scripts=ar&licence=1`, 'POST', FONT, { 'Content-Type': 'application/octet-stream' });
  assert.strictEqual(font.status, 201, await font.clone().text());
  // The zip, read by the upload screen.
  const up = await call('/api/admin/library/uploads', 'POST', makeZip([{ name: 'cards/sami.psd', data: PSD() }, { name: 'signs/plaque.svg', data: SVG }]), { 'x-file-name': 'designs.zip' });
  assert.ok([201, 202].includes(up.status), await up.clone().text());
  let batch = (await up.json()).batch;
  for (let i = 0; batch.status === 'reading' && i < 150; i++) {
    await new Promise((r) => setTimeout(r, 200));
    batch = (await (await call(`/api/admin/library/uploads/${batch.id}`)).json()).batch;
  }
  assert.strictEqual(batch.status, 'ready', JSON.stringify(batch.skipped));
  const card = batch.items.find((x) => x.psd);
  const plaque = batch.items.find((x) => x.vector);
  assert.ok(card && plaque, JSON.stringify(batch.items.map((x) => x.path)));
  const nameLayer = card.psd.sides[0].layers.findIndex((l) => l.kind === 'text');
  const pub = await call(`/api/admin/library/uploads/${batch.id}/publish`, 'POST', {
    items: [
      { id: card.id, name: { en: 'Sami card', ar: 'كارت سامي' }, products: ['bizcards'], fonts: { [`${card.id}:0:${nameLayer}`]: { family: TEAM_FONT, weight: 700 } } },
      { id: plaque.id, name: { en: 'Heart plaque', ar: 'لوحة قلب' }, products: ['engrplaque', 'caketopper'], sizeOk: true },
    ],
  });
  assert.strictEqual(pub.status, 200, await pub.clone().text());
  const done = await pub.json();
  assert.strictEqual(done.published.length, 2, JSON.stringify(done.skipped));
  ids.card = done.published[0].designId;
  ids.plaque = done.published[1].designId;
  ids.cardJson = await (await fetch(`${srv.base}/api/library/${ids.card}`)).json();
  assert.ok(ids.cardJson.back && ids.cardJson.back.objects.length === 2, 'the card has its back (server side, #351)');
  assert.strictEqual(ids.cardJson.objects.find((o) => o.type === 'i-text').fontFamily, TEAM_FONT, 'the name in the team font (server side)');
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

const AR_PHONE = { lang: 'ar', width: 360, height: 780, phone: true };
const EN_DESK = { lang: 'en', width: 1366, height: 768 };
async function open(view, query, ready = (n) => n > 0) {
  const ctx = await browser.newContext({ viewport: { width: view.width, height: view.height }, deviceScaleFactor: 1, ...(view.phone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, view.lang);
  const page = await ctx.newPage();
  page.on('dialog', (d) => d.accept().catch(() => {}));
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/editor?${query}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
  await page.waitForFunction(`(${ready.toString()})(window.__editor.canvas.getObjects().length)`, null, { timeout: 30000 });
  // (Every picture loaded.)
  await page.waitForFunction(() => window.__editor.canvas.getObjects().every((o) => o.type !== 'image' || (o.getElement() && o.getElement().naturalWidth > 0)), null, { timeout: 30000 });
  return { ctx, page };
}
const shot = (page, name) => (SHOTS ? page.screenshot({ path: path.join(SHOT_DIR, `l355-${name}.png`) }) : null);

for (const view of [AR_PHONE, EN_DESK]) {
  test(`#355 a two-sided ready design opens with its back on the back side (${view.lang} ${view.width})`, { timeout: 120000 }, async () => {
    const { ctx, page } = await open(view, `product=bizcards&library=${ids.card}`, (n) => n >= 3);
    try {
      const lib = ids.cardJson;
      const r = await page.evaluate((lib) => {
        const { canvas, st, area } = window.__editor;
        const map = (o, from, to) => {
          const s = Math.min(to.w / from.w, to.h / from.h);
          return { left: to.x + to.w / 2 + (o.left - (from.x + from.w / 2)) * s, top: to.y + to.h / 2 + (o.top - (from.y + from.h / 2)) * s, scaleX: (o.scaleX || 1) * s };
        };
        const back = st.designs.back || [];
        const want = lib.back.objects.map((o) => map(o, lib.back.area, area('back')));
        return {
          side: st.side,
          front: canvas.getObjects().map((o) => o.type),
          back: back.map((o) => ({ type: o.type, src: o.src, left: o.left, top: o.top, scaleX: o.scaleX })),
          want,
          dot: Boolean(document.querySelector('#side-tabs [data-side="back"] .has')),
          undoable: (st.history.front || {}).i,
        };
      }, lib);
      assert.strictEqual(r.side, 'front', 'it opens on the front');
      assert.deepStrictEqual(r.front, ['image', 'image', 'i-text']);
      assert.strictEqual(r.back.length, 2, 'the back side has the design\'s back');
      r.back.forEach((o, i) => {
        assert.strictEqual(o.type, 'image');
        assert.strictEqual(o.src, lib.back.objects[i].src);
        for (const k of ['left', 'top', 'scaleX']) assert.ok(Math.abs(o[k] - r.want[i][k]) < 1e-6, `back piece ${i} ${k}: ${o[k]} vs ${r.want[i][k]}`);
      });
      assert.ok(r.dot, 'the back tab says it has a design');
      assert.strictEqual(r.undoable, 0, 'opening is the starting point (nothing to undo)');
      await shot(page, `card-front-${view.lang}-${view.width}`);
      // The back side shows its pieces.
      await page.click('#side-tabs [data-side="back"]');
      await page.waitForFunction(() => window.__editor.st.side === 'back' && window.__editor.canvas.getObjects().length === 2 && window.__editor.canvas.getObjects().every((o) => o.getElement().naturalWidth > 0), null, { timeout: 15000 });
      await shot(page, `card-back-${view.lang}-${view.width}`);
      // And back on the front, the front is as it was.
      await page.click('#side-tabs [data-side="front"]');
      await page.waitForFunction(() => window.__editor.st.side === 'front' && window.__editor.canvas.getObjects().length === 3, null, { timeout: 15000 });
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  });

  test(`#355 the team's font: the name measured in it, in the font list, in the print file (${view.lang} ${view.width})`, { timeout: 120000 }, async () => {
    const { ctx, page } = await open(view, `product=bizcards&library=${ids.card}`, (n) => n >= 3);
    try {
      const r = await page.evaluate(async (fam) => {
        const { canvas } = window.__editor;
        const D = window.POD_DESIGN;
        const o = canvas.getObjects().find((x) => x.type === 'i-text');
        const measured = o.width;
        fabric.util.clearFabricFontCache();
        o.initDimensions();
        return {
          family: o.fontFamily,
          loaded: document.fonts.check(`bold 40px "${fam}"`, 'أب'),
          measured, again: o.width,
          arabic: D.FONTS.arabic.includes(fam), english: D.FONTS.english.includes(fam), team: D.TEAM.has(fam),
        };
      }, TEAM_FONT);
      assert.strictEqual(r.family, TEAM_FONT);
      assert.ok(r.loaded, 'the font file is loaded (/fonts/custom.css)');
      assert.ok(Math.abs(r.measured - r.again) < 0.5, `measured in its own font when it opened (${r.measured} vs ${r.again})`);
      assert.ok(r.arabic && !r.english && r.team, 'in the Arabic list');
      // The font list shows it: on a computer in the panel's picker (the Arabic group), on a phone in the font strip.
      await page.evaluate(() => { const { canvas } = window.__editor; canvas.setActiveObject(canvas.getObjects().find((x) => x.type === 'i-text')); canvas.fire('selection:created', {}); canvas.requestRenderAll(); });
      if (view.phone) {
        // (The phone's bar for the picked words: «الخط» opens the strip of fonts, the words' own script first.)
        await page.click('#el-bar [data-el="font"]');
        await page.waitForSelector(`#el-strip .font-card[data-font="${TEAM_FONT}"]`, { timeout: 10000 });
        const order = await page.evaluate((fam) => [...document.querySelectorAll('#el-strip .font-card')].map((b) => b.dataset.font).indexOf(fam), TEAM_FONT);
        const arabicCount = await page.evaluate(() => window.POD_DESIGN.FONTS.arabic.length);
        assert.ok(order >= 0 && order < arabicCount, `with the Arabic fonts, first for Arabic words (${order} of ${arabicCount})`);
        await shot(page, `font-strip-${view.lang}-${view.width}`);
      } else {
        const where = await page.evaluate((fam) => {
          const list = document.querySelector('#p-font-picker .font-list');
          if (!list) return null;
          const kids = [...list.children];
          const at = kids.findIndex((x) => x.dataset && x.dataset.font === fam);
          const groups = kids.map((x, i) => (x.classList.contains('group') ? i : -1)).filter((i) => i >= 0);
          return { at, groups };
        }, TEAM_FONT);
        assert.ok(where && where.at > where.groups[0] && where.at < where.groups[1], `in the Arabic group: ${JSON.stringify(where)}`);
      }
      // The print file (SVG) carries the font, as it does the site's own.
      const svg = await page.evaluate(() => window.__editor.exportSvg(window.__editor.sideDef('front')));
      const face = new RegExp(`@font-face\\{font-family:'${TEAM_FONT}';font-weight:700;src:url\\(data:font/ttf;base64,[A-Za-z0-9+/=]{1000,}\\) format\\('truetype'\\)`);
      assert.match(svg, face, 'the team font is embedded in the print SVG, as TrueType');
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  });
}

test('#355 a two-sided design picked in the Templates panel: each side gets its own, the customer\'s pieces stay, «رجّعه» brings the earlier one back on both', { timeout: 120000 }, async () => {
  const { ctx, page } = await open(EN_DESK, 'product=bizcards', () => true);
  try {
    // On the back, with a word of the customer's own.
    await page.click('#side-tabs [data-side="back"]');
    await page.waitForFunction(() => window.__editor.st.side === 'back');
    await page.evaluate(() => { const { canvas } = window.__editor; canvas.add(new fabric.IText('mine', { left: 250, top: 300, fontFamily: 'Cairo', fontSize: 30 })); });
    await page.evaluate((id) => window.__editor.useTemplateEntry({ design: { id } }), ids.card);
    const first = await page.evaluate(() => {
      const { canvas, st } = window.__editor;
      return { side: st.side, back: canvas.getObjects().map((o) => [o.type, Boolean(o.tplPiece), o.text || '']), front: (st.designs.front || []).map((o) => [o.type, Boolean(o.tplPiece)]) };
    });
    assert.strictEqual(first.side, 'back', 'the side shown stays');
    assert.deepStrictEqual(first.back, [['i-text', false, 'mine'], ['image', true, ''], ['image', true, '']], 'the back: the customer\'s word and the design\'s back');
    assert.deepStrictEqual(first.front, [['image', true], ['image', true], ['i-text', true]], 'the front: the design\'s front');
    // The customer changes the front (one piece left), then picks the design again: the front is the design's again ...
    await page.evaluate(() => { const { st } = window.__editor; st.designs.front = st.designs.front.slice(0, 1); });
    await page.evaluate((id) => window.__editor.useTemplateEntry({ design: { id } }), ids.card);
    const again = await page.evaluate(() => ({ back: window.__editor.canvas.getObjects().length, front: window.__editor.st.designs.front.length }));
    assert.deepStrictEqual(again, { back: 3, front: 3 });
    // ... and «رجّعه» (bring it back) puts the earlier front back too.
    const undo = page.locator('.toast button', { hasText: /bring/i }).first();
    await undo.waitFor({ timeout: 10000 });
    await undo.click();
    await page.waitForFunction(() => window.__editor.st.designs.front.length === 1, null, { timeout: 10000 });
    const after = await page.evaluate(() => window.__editor.canvas.getObjects().map((o) => o.text || o.type));
    assert.deepStrictEqual(after, ['mine', 'image', 'image'], 'the back as it was before the second pick');
    // (On a design that isn't a vector one, several picked pieces can still be grouped: only vector designs hide it.)
    await page.evaluate(() => {
      const { canvas } = window.__editor;
      canvas.setActiveObject(new fabric.ActiveSelection(canvas.getObjects().slice(1), { canvas }));
      canvas.fire('selection:created', {});
    });
    await page.waitForSelector('[data-act="group"]', { state: 'attached', timeout: 10000 });
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

/** The plaque's state: its objects, the layers list, and what «اختار الكل» picks. */
const plaqueState = (page) => page.evaluate(() => {
  const { canvas } = window.__editor;
  const objs = canvas.getObjects();
  return {
    objs: objs.map((o) => ({ type: o.type, role: o.vecRole || null, vecId: o.vecId || null, vecText: o.vecText || null, selectable: o.selectable, evented: o.evented, lockX: o.lockMovementX, hasControls: o.hasControls, originX: o.originX, originY: o.originY })),
    layers: [...document.querySelectorAll('#layers li[data-i]')].map((li) => ({ name: li.querySelector('.lname').textContent, fixed: Boolean(li.querySelector('.l-fixed')), lock: Boolean(li.querySelector('[data-lock]')), del: Boolean(li.querySelector('[data-del]')) })),
  };
});

for (const view of [AR_PHONE, EN_DESK]) {
  test(`#355 a laser design kept as vectors: the cut line stays fixed, the layers named, no grouping (${view.lang} ${view.width})`, { timeout: 120000 }, async () => {
    const { ctx, page } = await open(view, `product=engrplaque&library=${ids.plaque}&size=13x18`, (n) => n >= 3);
    try {
      let s = await plaqueState(page);
      assert.deepStrictEqual(s.objs.map((o) => [o.type, o.role]), [['path', 'cut'], ['path', 'engrave'], ['i-text', 'engrave']]);
      const cut = s.objs[0];
      assert.deepStrictEqual([cut.selectable, cut.evented, cut.lockX, cut.hasControls], [false, false, true, false], 'the cut line: fixed');
      assert.ok(s.objs[1].selectable !== false && s.objs[2].selectable !== false, 'the engraving and the words can be picked');
      assert.deepStrictEqual([s.objs[0].originX, s.objs[0].originY], ['center', 'center']);
      // The layers list (top first): the words, the engraving, the cut line with a lock that can't be opened.
      const names = view.lang === 'ar' ? ['«⁨Yasmine⁩»', 'حفر', 'خط القص'] : ['“⁨Yasmine⁩”', 'Engraving', 'Cut line'];
      assert.deepStrictEqual(s.layers.map((l) => l.name), names);
      assert.deepStrictEqual(s.layers.map((l) => [l.fixed, l.lock, l.del]), [[false, true, true], [false, true, true], [true, false, false]]);
      // The list as the customer opens it (a computer: «الطبقات» in the tools; a phone: «المزيد», then «الطبقات»).
      if (view.phone) {
        await page.click('.tool-more');
        await page.click('[data-more="layers"]');
      } else {
        await page.click('.tool-layers');
      }
      await page.waitForSelector('#layers li[data-i] .l-fixed', { state: 'visible', timeout: 10000 });
      await shot(page, `plaque-layers-${view.lang}-${view.width}`);
      // A press on its row does nothing.
      await page.click('#layers li[data-i]:last-child');
      s = await plaqueState(page);
      assert.deepStrictEqual([s.objs[0].selectable, s.objs[0].evented], [false, false]);
      assert.ok(await page.evaluate(() => !window.__editor.canvas.getActiveObject()), 'nothing picked');
      // (The list closed, as the customer closes it.)
      await page.locator('.fly-close:visible').first().click();
      await page.waitForSelector('#layers li[data-i] .l-fixed', { state: 'hidden', timeout: 10000 });
      // «اختار الكل»: the engraving and the words, not the cut line; and no «جمّعهم».
      await page.evaluate(() => {
        const { canvas } = window.__editor;
        const pick = canvas.getObjects().filter((o) => o.selectable !== false);
        canvas.setActiveObject(new fabric.ActiveSelection(pick, { canvas }));
        canvas.fire('selection:created', {});
        canvas.requestRenderAll();
      });
      const bar = await page.evaluate(() => [...document.querySelectorAll('#float-bar [data-fb]')].map((b) => b.dataset.fb));
      assert.ok(!bar.includes('group'), `no grouping on a vector design: ${bar}`);
      assert.ok(!bar.includes('select-all'), 'everything that can be picked is picked');
      // (A phone: the panel for several picked things is under «المزيد».)
      if (view.phone) await page.click('#el-bar [data-el="more"]');
      await page.waitForSelector('[data-act="delete"]', { state: 'attached', timeout: 10000 });
      assert.ok(!(await page.$('[data-act="group"]')), 'no group button in the panel');
      await shot(page, `plaque-${view.lang}-${view.width}`);
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  });
}

/** Adds the design open in `page` to the cart; gives the design's id on the server. */
async function toCart(page) {
  await page.waitForSelector('#add-to-cart', { state: 'visible', timeout: 60000 });
  await page.click('#add-to-cart');
  await page.waitForURL(/\/cart/, { timeout: 90000 });
  await page.waitForLoadState('load');
  await page.waitForFunction(() => window.POD && POD.getCart && POD.getCart().length >= 1, null, { timeout: 15000 });
  return page.evaluate(() => POD.getCart()[0].designId);
}

test('#355 the two-sided card added to the cart as it opened: both sides saved, each with its print file', { timeout: 240000 }, async () => {
  const { ctx, page } = await open(EN_DESK, `product=bizcards&library=${ids.card}`, (n) => n >= 3);
  try {
    const id = await toCart(page);
    const ed = JSON.parse(fs.readFileSync(srv.store.designFile(id, 'editor.json'), 'utf8'));
    assert.deepStrictEqual(ed.front.objects.map((o) => o.type), ['image', 'image', 'i-text'], 'the front as the design has it');
    assert.deepStrictEqual(ed.back.objects.map((o) => o.type), ['image', 'image'], 'the back as the design has it');
    // The order has the two sides (the server prices the second one), each with its file for the printer.
    const d = srv.store.getDesign(id);
    assert.deepStrictEqual(d.sides.map((s) => s.id), ['front', 'back']);
    for (const s of ['front', 'back']) assert.ok(fs.existsSync(srv.store.designFile(id, `${s}-print.png`)), `${s}-print.png`);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('#355 the plaque saved as it opened: the workshop gets the original files; changed: the file rebuilt from what was saved', { timeout: 240000 }, async () => {
  // As it opened.
  let { ctx, page } = await open(AR_PHONE, `product=engrplaque&library=${ids.plaque}&size=13x18`, (n) => n >= 3);
  try {
    const same = await toCart(page);
    const ed = JSON.parse(fs.readFileSync(srv.store.designFile(same, 'editor.json'), 'utf8'));
    const objs = ed.front.objects;
    assert.deepStrictEqual(objs.map((o) => [o.type, o.vecRole, Boolean(o.vecId), Boolean(o.vecBox), Boolean(o.vecText), o.vecDesign]), [
      ['path', 'cut', true, true, false, ids.plaque], ['path', 'engrave', true, true, false, ids.plaque], ['i-text', 'engrave', false, false, true, ids.plaque],
    ], 'saved with their vector details');
    const orig = await call(`/api/admin/files/${same}/front?format=laser-orig`);
    assert.strictEqual(orig.status, 200, `nothing changed: the original files go to the workshop (${await orig.clone().text()})`);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
  // Changed: the heart moved and made bigger, the name changed.
  ({ ctx, page } = await open(EN_DESK, `product=engrplaque&library=${ids.plaque}&size=13x18`, (n) => n >= 3));
  try {
    await page.evaluate(() => {
      const { canvas } = window.__editor;
      const [, heart, words] = canvas.getObjects();
      heart.set({ left: heart.left + 20, scaleX: heart.scaleX * 1.3, scaleY: heart.scaleY * 1.3 });
      heart.setCoords();
      words.set({ text: 'Yasmine Sami' });
      canvas.fire('object:modified', { target: heart });
      canvas.fire('text:changed', { target: words });
    });
    await page.waitForTimeout(600);
    const changed = await toCart(page);
    const ed = JSON.parse(fs.readFileSync(srv.store.designFile(changed, 'editor.json'), 'utf8'));
    const heart = ed.front.objects.find((o) => o.vecRole === 'engrave' && o.type === 'path');
    assert.ok(heart.vecId && heart.vecBox && heart.vecDesign === ids.plaque, 'the moved piece keeps its vector details');
    assert.strictEqual(ed.front.objects.find((o) => o.vecText).text, 'Yasmine Sami');
    assert.strictEqual((await call(`/api/admin/files/${changed}/front?format=laser-orig`)).status, 404, 'changed: not the original files');
    const svg = await (await call(`/api/admin/files/${changed}/front?format=laser-svg`)).text();
    assert.match(svg, /<g id="cut"/, 'rebuilt from the vectors');
    assert.doesNotMatch(svg, /<image/, 'vectors, not a traced picture');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('#355 on the cake topper (cut out in one piece): the vector design\'s parts aren\'t counted as pieces falling apart', { timeout: 120000 }, async () => {
  const { ctx, page } = await open(EN_DESK, `product=caketopper&library=${ids.plaque}`, (n) => n >= 3);
  try {
    await page.waitForTimeout(900); // (the count runs 350 ms after a change)
    const issues = await page.evaluate(() => window.__editor.checkIssues().map((i) => i.key));
    assert.ok(!issues.includes('check.cutPieces'), `no "falls apart" warning: ${issues}`);
    // The same drawing without its vector details (a plain design) is counted as before: the warning shows.
    await page.evaluate(async () => {
      const { canvas, st } = window.__editor;
      const plain = canvas.getObjects().map((o) => { const j = o.toObject(['name']); return j; });
      canvas.remove(...canvas.getObjects());
      await new Promise((r) => fabric.util.enlivenObjects(plain, (list) => { list.forEach((o) => canvas.add(o)); r(); }));
      st.cutPieces = 0;
      canvas.fire('object:modified', { target: canvas.getObjects()[0] });
    });
    await page.waitForTimeout(900);
    const plainIssues = await page.evaluate(() => window.__editor.checkIssues().map((i) => i.key));
    assert.ok(plainIssues.includes('check.cutPieces'), `the plain drawing is counted (the check still works): ${plainIssues}`);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});
