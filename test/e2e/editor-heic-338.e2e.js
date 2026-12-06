'use strict';

// #338 (the owner, 5 Dec 2026: "yes mark it urgent for the editor chat"): the editor's photo box didn't list .heic, so the
// iPhone's Files app greyed its photos out, and a .heic that got in (dropped from a computer) was refused as the wrong
// type. Now the box lists .heic/.heif, and the editor sends such a photo to the server's converter (POD.heicToJpeg,
// POST /api/images/heic-to-jpeg) with "Opening the iPhone photo…" showing, then places the JPEG like any photo.
// Run:  PREVIEW_LOCK=off node --test test/e2e/editor-heic-338.e2e.js   (SHOTS=1 for screenshots in the scratch folder)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { loadPlaywright, startServer, installPageHelpers } = require('./helpers');

const HEIC = fs.readFileSync(path.join(__dirname, '../fixtures/iphone-sample.heic')); // 1280 × 854 once converted
const SHOT_DIR = process.env.SHOT_DIR || os.tmpdir();
const WORDS = {
  ar: { opening: 'بنفتح صورة الآيفون…', bad: /صورة الآيفون دي مفتحتش/, network: /مفيش اتصال بالإنترنت/, tooBig: /الصورة دي أكبر من ٢٥ ميجا/, logos: /المنتج ده بياخد ملفات لوجو بس/, placed: /اتحطت الصور \(عددها ٢\)/ },
  en: { opening: 'Opening the iPhone photo…', bad: /This iPhone photo couldn't be opened/, network: /No internet connection/, tooBig: /larger than 25 MB/, logos: /takes logo files only/, placed: /2 photos placed/ },
};
const VIEWS = [
  { lang: 'ar', name: 'phone 360', viewport: { width: 360, height: 740 }, hasTouch: true },
  { lang: 'en', name: 'computer 1366', viewport: { width: 1366, height: 768 } },
];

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

async function open(view, productId) {
  const ctx = await browser.newContext({ viewport: view.viewport, hasTouch: Boolean(view.hasTouch), deviceScaleFactor: 1 });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, view.lang);
  const page = await ctx.newPage();
  page.on('dialog', (d) => d.accept().catch(() => {}));
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/editor?product=${productId}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
  await page.evaluate(installPageHelpers);
  // Every call to the converter, counted; held back a little when asked, so "Opening the iPhone photo…" can be seen.
  page.converter = { calls: 0, delay: 0, abort: false };
  await page.route('**/api/images/heic-to-jpeg', async (route) => {
    page.converter.calls++;
    if (page.converter.delay) await new Promise((r) => setTimeout(r, page.converter.delay));
    if (page.converter.abort) return route.abort('internetdisconnected');
    return route.continue();
  });
  return { ctx, page };
}
const objects = (page) => page.evaluate(() => window.__editor.canvas.getObjects().map((o) => ({ type: o.type, name: o.name, w: o.width, h: o.height })));
const clearToasts = (page) => page.evaluate(() => document.querySelectorAll('#toast-root .toast').forEach((t) => t.remove()));
const toastText = (page) => page.evaluate(() => [...document.querySelectorAll('#toast-root .toast')].map((t) => t.textContent).join(' | '));
/** An error toast (with the busy cover gone) matching `re`. */
const waitError = (page, re) => page.waitForFunction((src) => {
  const e = [...document.querySelectorAll('#toast-root .toast.error')].find((t) => new RegExp(src).test(t.textContent));
  return Boolean(e) && document.getElementById('busy').hidden;
}, re.source, { timeout: 30000 });
/** Drops a file on the design (a computer: dragged from the desktop), as the browser hands it over. */
const dropOnStage = (page, name, type, buf) => page.evaluate(({ name, type, b64 }) => {
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const dt = new DataTransfer();
  dt.items.add(new File([bytes], name, { type }));
  document.getElementById('stage').dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
}, { name, type, b64: buf.toString('base64') });

for (const view of VIEWS) {
  const W = WORDS[view.lang];
  test(`#338 editor, ${view.lang.toUpperCase()} ${view.name}: an iPhone photo (.heic) is offered, opened and placed as a JPEG that prints`, { timeout: 180000 }, async () => {
    const { ctx, page } = await open(view, 'tshirt');
    try {
      const accept = await page.getAttribute('#file-input', 'accept');
      for (const x of ['image/heic', 'image/heif', '.heic', '.heif']) assert.ok(accept.split(',').includes(x), `the photo box lists ${x}: ${accept}`);
      for (const x of ['image/png', 'image/jpeg', '.svg', '.pdf', '.ai', '.eps']) assert.ok(accept.split(',').includes(x), `still lists ${x}`);

      const before = (await objects(page)).length;
      page.converter.delay = 1200;
      // The phone picks it in the photo box (Files app: type image/heic); the computer drags it in (some browsers give a
      // .heic no type at all: found by its name).
      if (view.hasTouch) await page.setInputFiles('#file-input', { name: 'IMG_0420.HEIC', mimeType: 'image/heic', buffer: HEIC });
      else await dropOnStage(page, 'IMG_0420.HEIC', '', HEIC);
      await page.waitForFunction((txt) => !document.getElementById('busy').hidden && document.getElementById('busy-text').textContent === txt, W.opening, { timeout: 15000 });
      if (process.env.SHOTS) await page.screenshot({ path: path.join(SHOT_DIR, `heic-338-opening-${view.lang}-${view.viewport.width}.png`) });
      await page.waitForFunction((n) => window.__editor.canvas.getObjects().length > n && document.getElementById('busy').hidden, before, { timeout: 60000 });
      const list = await objects(page);
      const img = list[list.length - 1];
      assert.strictEqual(img.type, 'image');
      assert.strictEqual(img.name, 'IMG_0420', 'named after the photo');
      assert.deepStrictEqual([img.w, img.h], [1280, 854], 'the converted JPEG, at its full size');
      assert.strictEqual(page.converter.calls, 1, 'one call to the converter');
      assert.doesNotMatch(await toastText(page), new RegExp(`${W.bad.source}|${W.network.source}|JPG, PNG`), 'no refusal');
      // The photo reaches the print file.
      const ink = await page.evaluate(async () => window.__t.ink(await window.__t.decode(await window.__editor.exportPrint({ id: 'front' }))).ink);
      assert.ok(ink > 1000, `the print file has the photo (${ink} px)`);
      if (process.env.SHOTS) await page.screenshot({ path: path.join(SHOT_DIR, `heic-338-placed-${view.lang}-${view.viewport.width}.png`) });
      assert.deepStrictEqual(page.errors, []);
    } finally { await ctx.close(); }
  });

  test(`#338 editor, ${view.lang.toUpperCase()} ${view.name}: a broken iPhone photo, no connection, or one over 25 MB: said in words, nothing placed`, { timeout: 180000 }, async () => {
    const { ctx, page } = await open(view, 'tshirt');
    try {
      const before = (await objects(page)).length;
      // A .heic the server can't read: its own words (server heicBad), in the page's language.
      const broken = Buffer.concat([HEIC.subarray(0, 32), Buffer.alloc(4000, 7)]);
      await page.setInputFiles('#file-input', { name: 'IMG_0001.heic', mimeType: 'image/heic', buffer: broken });
      await waitError(page, W.bad);
      if (process.env.SHOTS) await page.screenshot({ path: path.join(SHOT_DIR, `heic-338-bad-${view.lang}-${view.viewport.width}.png`) });
      assert.strictEqual((await objects(page)).length, before, 'nothing placed');
      assert.strictEqual(page.converter.calls, 1);
      // The line drops: the shop's "no internet" words, not the browser's "Failed to fetch".
      await clearToasts(page);
      page.converter.abort = true;
      await page.setInputFiles('#file-input', { name: 'IMG_0002.heic', mimeType: 'image/heic', buffer: HEIC });
      await waitError(page, W.network);
      assert.doesNotMatch(await toastText(page), /Failed to fetch|NetworkError/);
      assert.strictEqual((await objects(page)).length, before, 'nothing placed');
      assert.strictEqual(page.converter.calls, 2);
      // Over 25 MB: refused here, before anything is sent.
      await clearToasts(page);
      page.converter.abort = false;
      await page.setInputFiles('#file-input', { name: 'IMG_0003.heic', mimeType: 'image/heic', buffer: Buffer.concat([HEIC, Buffer.alloc(26 * 1024 * 1024)]) });
      await waitError(page, W.tooBig);
      assert.strictEqual(page.converter.calls, 2, 'not sent to the converter');
      assert.strictEqual((await objects(page)).length, before, 'nothing placed');
      // And a good one after all that is still placed (the box isn't stuck).
      await clearToasts(page);
      await page.setInputFiles('#file-input', { name: 'IMG_0420.heic', mimeType: 'image/heic', buffer: HEIC });
      await page.waitForFunction((n) => window.__editor.canvas.getObjects().length > n && document.getElementById('busy').hidden, before, { timeout: 60000 });
      assert.deepStrictEqual(page.errors, []);
    } finally { await ctx.close(); }
  });
}

test('#338 editor: a lantern (logo files only) still refuses an iPhone photo, without sending it, and its box still lists logo files only', { timeout: 120000 }, async () => {
  for (const view of VIEWS) {
    const { ctx, page } = await open(view, 'familyfanous');
    try {
      assert.match(await page.getAttribute('#file-input', 'accept'), /^\.svg,\.pdf,\.ai,\.eps,/);
      assert.doesNotMatch(await page.getAttribute('#file-input', 'accept'), /heic/);
      const before = (await objects(page)).length;
      await page.setInputFiles('#file-input', { name: 'IMG_0420.HEIC', mimeType: 'image/heic', buffer: HEIC });
      await waitError(page, WORDS[view.lang].logos);
      assert.strictEqual(page.converter.calls, 0, 'not sent to the converter');
      assert.strictEqual((await objects(page)).length, before);
      assert.deepStrictEqual(page.errors, []);
    } finally { await ctx.close(); }
  }
});

test('#338 editor: a booklet takes iPhone photos among others, one on each page', { timeout: 180000 }, async () => {
  for (const view of VIEWS) {
    const { ctx, page } = await open(view, 'booklets');
    try {
      const png = await page.evaluate(() => new Promise((resolve) => {
        const c = document.createElement('canvas');
        c.width = 1200; c.height = 1600;
        const g = c.getContext('2d');
        g.fillStyle = '#3a6'; g.fillRect(0, 0, c.width, c.height);
        c.toBlob(async (b) => resolve(Array.from(new Uint8Array(await b.arrayBuffer()))), 'image/png');
      }));
      const first = await page.evaluate(() => window.__editor.st.side);
      await page.setInputFiles('#file-input', [
        { name: 'cover.png', mimeType: 'image/png', buffer: Buffer.from(png) },
        { name: 'IMG_0420.HEIC', mimeType: 'image/heic', buffer: HEIC },
      ]);
      await page.waitForFunction((src) => [...document.querySelectorAll('#toast-root .toast')].some((t) => new RegExp(src).test(t.textContent)) && document.getElementById('busy').hidden, WORDS[view.lang].placed.source, { timeout: 60000 });
      assert.strictEqual(page.converter.calls, 1);
      // The PNG on the first page, the iPhone photo (as a JPEG) on the next.
      const pages = await page.evaluate((firstId) => {
        const ed = window.__editor;
        ed.commit && ed.commit();
        const sides = ed.st.product.sides.map((s) => s.id);
        const i = sides.indexOf(firstId);
        const imgs = (id) => (id === ed.st.side ? ed.canvas.getObjects().map((o) => o.toObject(['name'])) : ed.st.designs[id] || []).filter((o) => o && o.type === 'image').map((o) => [o.name, o.width, o.height]);
        return [imgs(sides[i]), imgs(sides[i + 1])];
      }, first);
      assert.deepStrictEqual(pages, [[['cover', 1200, 1600]], [['IMG_0420', 1280, 854]]]);
      assert.deepStrictEqual(page.errors, []);
    } finally { await ctx.close(); }
  }
});
