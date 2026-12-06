'use strict';

/*
 * #323 («شوفه في مكانك»): the drawn rooms of the tab «في أوضة» (public/js/room-draw.js, public/css/room-draw.css, the words in
 * public/js/i18n-room.js) in a real browser. Management approved the design on 5 Dec 2026 (V3 b: the cream wall).
 * A blank page from the test server loads the site's styles and the three scripts, with the drawing inside a `.pv-modal`
 * (every rule of the drawing's css is inside it). Every pilot product, size and room, in Arabic and English, on a 360 px phone
 * and a 1366 px computer, with the piece's picture and without it.
 *
 * What this guards:
 *  - no label overlaps another label, a ruler number, the piece (and its frame band), or a piece of furniture other than the
 *    one it names (the sofa's «الضهر» sits on the sofa by design);
 *  - nothing is cut off: every label, the piece and the ruler numbers are whole inside the drawing, furniture is not cut at the
 *    top or bottom; on the narrow phone the furniture's sides may be cropped (the notes allow it) but the piece never; no sideways
 *    scroll; no page errors;
 *  - the drawn sizes on screen are cm x k (the real boxes, not the numbers in the markup): the sofa, the bed, the tile, the can,
 *    the slippers and the piece;
 *  - the wall is cream (computed colour of the wall rectangle = --tone-warn-note);
 *  - toCanvas(): a canvas of the asked size (width x scale), not tainted, with the labels as text (dark pixels inside every
 *    pill's place), the piece's picture in it, and the wall's cream;
 *  - SHOTS=1 saves a picture of each room to SHOT_DIR (default: the temp folder) to compare with the approved ones.
 * Run: PREVIEW_LOCK=off node --test test/e2e/room-draw.e2e.js
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer } = require('./helpers');

const SHOT_DIR = process.env.SHOT_DIR || os.tmpdir();
const PAGE = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
  + '<link rel="stylesheet" href="/fonts/fonts.css"><link rel="stylesheet" href="/css/styles.css"><link rel="stylesheet" href="/css/room-draw.css">'
  + '<style>.pv-modal{padding:0;overflow:auto}#box{position:relative;background:#fff}</style></head><body>'
  + '<div class="pv-modal"><div id="box"></div></div>'
  + '<script src="/js/i18n.js"></script><script src="/js/i18n-room.js"></script><script src="/js/common.js"></script><script src="/js/room-draw.js"></script>'
  + '</body></html>';

const VIEWS = [{ name: 'phone', W: 360, H: 420, vw: 360 }, { name: 'computer', W: 1366, H: 560, vw: 1400 }];

let srv;
let browser;
test.before(async () => {
  srv = await startServer();
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function openPage(vw) {
  const ctx = await browser.newContext({ viewport: { width: vw, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text()); });
  await page.route(`${srv.base}/__room`, (route) => route.fulfill({ contentType: 'text/html', body: PAGE }));
  await page.goto(`${srv.base}/__room`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.POD && window.POD_ROOM && window.POD_STRINGS['ar.roomTab'], null, { timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  return { ctx, page };
}

/** Everything measured in the page for one drawing (client px, relative to the drawing's top-left corner). */
function measure() {
  const svg = document.querySelector('#box svg.rd-room');
  const o = svg.getBoundingClientRect();
  const rel = (r) => ({ x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height, r: r.right - o.left, b: r.bottom - o.top });
  const labels = [...svg.querySelectorAll('.rd-lbl')].map((l) => ({ of: l.dataset.for, text: l.textContent, ...rel(l.querySelector('.rd-pill').getBoundingClientRect()) }));
  const nums = [...svg.querySelectorAll('text[data-rd="ruler-num"]')].map((t) => ({ text: t.textContent, ...rel(t.getBoundingClientRect()) }));
  const things = {};
  for (const g of svg.querySelectorAll('g[data-rd], path[data-rd="ruler"], image[data-rd="piece"], rect[data-rd="piece"], rect[data-rd="frame"]')) {
    const id = g.dataset.rd;
    const r = rel(g.getBoundingClientRect());
    things[id] = { ...r, cm: g.dataset.cm || '', tag: g.tagName.toLowerCase() };
  }
  const body = svg.querySelector('path[data-rd="piece"]');
  if (body) things.piece = { ...rel(body.getBoundingClientRect()), cm: body.dataset.cm, tag: 'path' };
  const band = svg.querySelector('rect[data-rd="frame"]');
  const wall = svg.querySelector('rect[data-rd="wall"]');
  return {
    k: Number(svg.dataset.k), W: o.width, H: o.height, room: svg.dataset.room, labels, nums, things, band: band ? rel(band.getBoundingClientRect()) : null,
    wallFill: getComputedStyle(wall).fill, docScroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ariaLabel: svg.getAttribute('aria-label'), dir: document.documentElement.dir,
  };
}

const overlap = (a, b, eps = 0.5) => a.x < b.r - eps && b.x < a.r - eps && a.y < b.b - eps && b.y < a.b - eps;

function pilotCases(PILOT) {
  const out = [];
  for (const [id, def] of Object.entries(PILOT)) for (const sizeId of Object.keys(def.sizes)) for (const room of def.rooms) out.push({ id, sizeId, room });
  return out;
}

for (const view of VIEWS) for (const lang of ['ar', 'en']) {
  test(`the rooms of every pilot product, ${lang === 'ar' ? 'Arabic' : 'English'}, ${view.name} ${view.W} px: nothing overlaps, nothing is cut off, scale holds`, async () => {
    const { ctx, page } = await openPage(view.vw);
    try {
      await page.evaluate((l) => window.POD.setLang(l), lang);
      await page.evaluate(() => document.fonts.ready);
      const cases = pilotCases(await page.evaluate(() => JSON.parse(JSON.stringify(window.POD_ROOM.PILOT))));
      assert.ok(cases.length >= 20, 'every pilot size and room');
      for (const c of cases) for (const withPicture of [true, false]) {
        const tag = `${c.id} ${c.sizeId} ${c.room} ${lang} ${view.W} ${withPicture ? 'picture' : 'outline'}`;
        const k = await page.evaluate(({ c, view, withPicture }) => {
          const box = document.getElementById('box');
          box.style.width = view.W + 'px'; box.style.height = view.H + 'px';
          let piece = null;
          if (withPicture) {
            const mug = c.id === 'mug';
            piece = document.createElement('canvas');
            piece.width = mug ? 876 : 600; piece.height = mug ? 355 : (c.id === 'prayermat' ? 1000 : 800);
            const g = piece.getContext('2d');
            g.fillStyle = '#d6258a'; g.fillRect(0, 0, piece.width, piece.height);
            g.fillStyle = '#ffffff'; g.fillRect(piece.width * 0.4, piece.height * 0.4, piece.width * 0.2, piece.height * 0.2);
          }
          return window.POD_ROOM.draw(box, { productId: c.id, sizeId: c.sizeId, room: c.room, colourHex: c.id === 'poster' ? '#5b3b26' : '#b9895a', piece, width: view.W, height: view.H, productName: 'x' }).k;
        }, { c, view, withPicture });
        const m = await page.evaluate(measure);
        const real = await page.evaluate(({ c }) => { const r = window.POD_ROOM.realSize(c.id, c.sizeId) || window.POD_ROOM.realSize(c.id, '11oz'); return r; }, { c });
        assert.strictEqual(m.k, Math.round(k * 1000) / 1000, tag);
        assert.strictEqual(m.dir, lang === 'ar' ? 'rtl' : 'ltr');
        assert.ok(m.labels.length >= 3, `${tag}: labels`);
        assert.strictEqual(m.docScroll, 0, `${tag}: no sideways scroll`);

        // ---- the cream wall (the computed colour is --tone-warn-note, #fff8e6) ----
        assert.strictEqual(m.wallFill, 'rgb(255, 248, 230)', `${tag}: the wall is cream`);

        // ---- scale: the real boxes are cm x k ----
        const near = (a, b, t, msg) => assert.ok(Math.abs(a - b) <= t, `${tag}: ${msg}: ${a} vs ${b}`);
        const piece = m.things.piece;
        assert.ok(piece, `${tag}: the piece or its outline`);
        const inset = withPicture || c.id === 'mug' ? 0 : 1.5; // (an outline is drawn 0.75 px inside its edge, so its 1.5 px dashes stay in the piece's size)
        near(piece.w + inset, real.w * m.k, 0.8 + real.w * 0.001, 'the piece width');
        near(piece.h + inset, real.h * m.k, 0.8 + real.h * 0.001, 'the piece height');
        const known = { sofa: [200, 85], sideTable: [40, 50], switch: [8, 8], bed: [160, 110], bedside: [40, 55], lamp: [26, 40], can: [6.6, 11.5], pencil: [17.5, 0.8], slippers: [10 + 13, 28] };
        for (const [id, [w, h]] of Object.entries(known)) {
          const t = m.things[id];
          if (!t) continue;
          if (id === 'slippers') { near(t.h, 28 * m.k, 1.2, 'the slippers are 28 cm long'); continue; }
          near(t.w, w * m.k, 1.2 + w * 0.001, `${id} width`);
          near(t.h, h * m.k, 1.2 + h * 0.001, `${id} height`);
        }
        if (m.things.ruler) near(m.things.ruler.h, (m.room === 'desk' ? 25 : 270) * m.k, 2, 'the ruler');

        // ---- nothing is cut off ----
        const inside = (r, what, pad = 0) => assert.ok(r.x >= pad - 0.01 && r.y >= pad - 0.01 && r.r <= m.W - pad + 0.01 && r.b <= m.H - pad + 0.01, `${tag}: ${what} is cut off: ${JSON.stringify([r.x, r.y, r.r, r.b].map(Math.round))} in ${m.W} x ${m.H}`);
        for (const l of m.labels) inside(l, `the label "${l.text}"`, 3);
        for (const n of m.nums) inside(n, `the ruler number "${n.text}"`, 0);
        inside(piece, 'the piece');
        if (m.band) inside(m.band, 'the poster frame');
        for (const [id, t] of Object.entries(m.things)) {
          if (id === 'piece' || id === 'frame' || id === 'ruler') continue;
          assert.ok(t.y >= -0.5 && t.b <= m.H + 0.5, `${tag}: ${id} is cut at the top or the bottom`);
          if (view.W >= 1366) inside(t, id); // on the computer nothing is cropped; on the phone the sides of the furniture may be
        }

        // ---- overlaps ----
        const solid = { ...m.things };
        delete solid.ruler; delete solid.tiles;
        const pieceBox = m.band || piece;
        for (let i = 0; i < m.labels.length; i++) {
          const a = m.labels[i];
          const text = `"${a.text}"`;
          for (let j = i + 1; j < m.labels.length; j++) assert.ok(!overlap(a, m.labels[j]), `${tag}: label ${text} overlaps "${m.labels[j].text}"`);
          for (const n of m.nums) assert.ok(!overlap(a, n), `${tag}: label ${text} overlaps the ruler number ${n.text}`);
          assert.ok(!overlap(a, pieceBox), `${tag}: label ${text} overlaps the piece`);
          for (const [id, t] of Object.entries(solid)) {
            if (id === 'piece' || id === 'frame' || id === a.of) continue;
            assert.ok(!overlap(a, t), `${tag}: label ${text} overlaps the ${id}`);
          }
          if (m.things.ruler && a.of !== 'ruler') assert.ok(!overlap(a, m.things.ruler, 0), `${tag}: label ${text} overlaps the ruler`);
        }
        // the piece does not overlap the furniture either (it hangs 25 cm above it); the mug stands beside the can and the pencil
        for (const [id, t] of Object.entries(solid)) {
          if (id === 'piece' || id === 'frame' || id === 'mug') continue;
          assert.ok(!overlap(pieceBox, t, 1), `${tag}: the piece overlaps the ${id}`);
        }
        if (m.room === 'desk') for (const id of ['can', 'pencil']) assert.ok(!overlap(m.things.mug, m.things[id], 0.5), `${tag}: the mug overlaps the ${id}`);

        if (process.env.SHOTS && withPicture && (c.sizeId === cases.find((x) => x.id === c.id && x.room === c.room).sizeId || c.id === 'poster' || c.id === 'canvaswide' || c.id === 'mug')) {
          fs.mkdirSync(SHOT_DIR, { recursive: true });
          await page.locator('#box').screenshot({ path: path.join(SHOT_DIR, `room-${lang}-${view.W}-${c.id}-${c.sizeId}-${c.room}.png`) });
        }
      }
      assert.deepStrictEqual(page.errors, [], 'no page errors');
    } finally {
      await ctx.close();
    }
  });
}

test('the saved picture: toCanvas() gives the asked size, an untainted canvas, the labels as text, the piece and the cream wall', async () => {
  const { ctx, page } = await openPage(360);
  try {
    for (const lang of ['ar', 'en']) {
      await page.evaluate((l) => window.POD.setLang(l), lang);
      await page.evaluate(() => document.fonts.ready);
      for (const c of [{ id: 'poster', sizeId: '30x40', room: 'living' }, { id: 'calligraphypanel', sizeId: '60x120', room: 'bedroom' }, { id: 'prayermat', sizeId: '65x115', room: 'prayer' }, { id: 'mug', sizeId: '11oz', room: 'desk' }, { id: 'canvaswide', sizeId: '60x90', room: 'living' }]) {
        const tag = `${c.id} ${c.room} ${lang}`;
        const r = await page.evaluate(async ({ c }) => {
          const box = document.getElementById('box');
          box.style.width = '360px'; box.style.height = '420px';
          const piece = document.createElement('canvas');
          piece.width = c.id === 'mug' ? 876 : 600; piece.height = c.id === 'mug' ? 355 : 800;
          const pg = piece.getContext('2d'); pg.fillStyle = '#d6258a'; pg.fillRect(0, 0, piece.width, piece.height);
          const o = { productId: c.id, sizeId: c.sizeId, room: c.room, colourHex: '#5b3b26', piece, width: 360, height: 420, productName: 'x' };
          window.POD_ROOM.draw(box, o);
          const svg = box.querySelector('svg').getBoundingClientRect();
          const labels = [...box.querySelectorAll('.rd-pill')].map((p) => { const r = p.getBoundingClientRect(); return { x: r.left - svg.left, y: r.top - svg.top, w: r.width, h: r.height, text: p.textContent }; });
          const pb = box.querySelector('[data-rd="piece"]').getBoundingClientRect();
          const scale = 2;
          const canvas = await window.POD_ROOM.toCanvas({ ...o, scale });
          const g = canvas.getContext('2d', { willReadFrequently: true });
          let tainted = false;
          try { g.getImageData(0, 0, 1, 1); } catch (e) { tainted = true; }
          const px = (x, y) => Array.from(g.getImageData(Math.round(x * scale), Math.round(y * scale), 1, 1).data);
          // dark text pixels inside each label's place (the text is --ink-2, white pill behind it)
          const dark = labels.map((l) => {
            const d = g.getImageData(Math.floor(l.x * scale), Math.floor(l.y * scale), Math.ceil(l.w * scale), Math.ceil(l.h * scale)).data;
            let n = 0, white = 0;
            for (let i = 0; i < d.length; i += 4) { if (d[i] + d[i + 1] + d[i + 2] < 3 * 140) n++; if (d[i] > 240 && d[i + 1] > 240 && d[i + 2] > 240) white++; }
            return { text: l.text, dark: n, white, area: d.length / 4 };
          });
          return { w: canvas.width, h: canvas.height, tainted, dark, wall: px(3, 3), centre: px(pb.left - svg.left + pb.width * 0.2, pb.top - svg.top + pb.height * 0.2) };
        }, { c });
        assert.deepStrictEqual([r.w, r.h], [720, 840], `${tag}: width x scale by height x scale`);
        assert.strictEqual(r.tainted, false, `${tag}: the canvas is not tainted`);
        assert.ok(r.dark.length >= 3, `${tag}: labels`);
        for (const d of r.dark) {
          assert.ok(d.dark >= 8, `${tag}: the label "${d.text}" has text pixels in the canvas (${d.dark})`);
          assert.ok(d.white >= d.area * 0.3, `${tag}: the label "${d.text}" has its white pill in the canvas`);
        }
        // the piece's picture (magenta) is in the canvas, at the piece's place; the wall's corner is cream (or the floor/ceiling band)
        assert.ok(r.centre[0] > 180 && r.centre[1] < 90 && r.centre[2] > 100 && r.centre[2] < 190, `${tag}: the piece's picture is in the canvas: ${r.centre}`);
        if (c.room !== 'prayer') assert.deepStrictEqual(r.wall.slice(0, 3), c.room === 'desk' ? [255, 248, 230] : [227, 230, 236], `${tag}: corner (wall slab / desk wall)`);
      }
    }
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('a size change redraws the same room at the same scale; the 440 ml mug shows the 325 ml one; without a picture the outline stays', async () => {
  const { ctx, page } = await openPage(360);
  try {
    const r = await page.evaluate(() => {
      const box = document.getElementById('box');
      box.style.width = '360px'; box.style.height = '420px';
      const o = (sizeId, extra = {}) => ({ productId: 'poster', sizeId, room: 'living', colourHex: '#1d1d1f', piece: null, width: 360, height: 420, ...extra });
      const a = window.POD_ROOM.draw(box, o('30x40')); const small = box.querySelector('[data-rd="piece"]').getBoundingClientRect().width;
      const b = window.POD_ROOM.draw(box, o('45x60')); const big = box.querySelector('[data-rd="piece"]').getBoundingClientRect().width;
      const outline = box.querySelector('rect[data-rd="piece"]') !== null;
      const w = (id, sizeId) => { window.POD_ROOM.draw(box, { productId: id, sizeId, room: 'desk', piece: null, width: 360, height: 420 }); return box.querySelector('svg').innerHTML.replace(/rd-sh\d+/g, 'x'); };
      return { ka: a.k, kb: b.k, small, big, outline, mugSame: w('mug', '15oz') === w('mug', '11oz') };
    });
    assert.strictEqual(r.ka, r.kb);
    assert.ok(Math.abs((r.big + 1.5) / (r.small + 1.5) - 1.5) < 0.02, `${r.big} / ${r.small}`);
    assert.strictEqual(r.outline, true, 'the outline of the piece stays while its picture is made');
    assert.strictEqual(r.mugSame, true);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});
