'use strict';

/**
 * The lanterns' own editor tools (owner, 29 Nov 2026, via the CNC & Laser chat): a lantern is engraved in one tone on a
 * small plaque, so its editor takes logo files but no photos (a photo, a photo renamed .pdf and an SVG with a photo in it
 * are refused; a one-colour SVG logo goes on, marked as a logo file; a logo in several colours goes on with a warning),
 * has no AI help, offers only the one-tone stickers drawn for engraving and none of the general starting designs.
 * A T-shirt keeps everything. (PDF, AI and EPS logos are drawn by the server with Ghostscript, as on any product.)
 *
 * Run:  node --test test/e2e/lantern-tools.e2e.js
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { loadPlaywright, startServer, newContext, openEditor } = require('./helpers');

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

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
function pngFile() {
  const f = path.join(os.tmpdir(), `lantern-tools-${process.pid}.png`);
  fs.writeFileSync(f, PNG);
  return f;
}
function file(name, data) {
  const f = path.join(os.tmpdir(), `lt-${process.pid}-${name}`);
  fs.writeFileSync(f, data);
  return f;
}
const LOGO_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200" viewBox="0 0 400 200"><circle cx="100" cy="100" r="80" fill="#1b2a4a"/><rect x="200" y="40" width="160" height="120" rx="20" fill="#1b2a4a"/></svg>';
const COLOUR_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200" viewBox="0 0 400 200"><circle cx="100" cy="100" r="80" fill="#e03131"/><rect x="200" y="40" width="160" height="120" rx="20" fill="#1c7ed6"/></svg>';
const photoSvg = () => `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="1200"><image width="960" height="1200" href="data:image/webp;base64,${fs.readFileSync(path.join(__dirname, '../../public/img/lifestyle/mug.webp')).toString('base64')}"/></svg>`;
const toasts = (page) => page.evaluate(() => (document.getElementById('toast-root') || { textContent: '' }).textContent);
async function upload(page, f) {
  const before = await page.evaluate(() => window.__editor.canvas.getObjects().filter((o) => o.type === 'image').length);
  await page.setInputFiles('#file-input', f);
  await page.waitForTimeout(2000);
  return (await page.evaluate(() => window.__editor.canvas.getObjects().filter((o) => o.type === 'image').length)) - before;
}
const images = (page) => page.evaluate(() => window.__editor.canvas.getObjects().filter((o) => o.type === 'image').length);
const shown = (page, sel) => page.evaluate((s) => { const el = document.querySelector(s); return Boolean(el) && !el.hidden; }, sel);
async function stickerIds(page) {
  await page.click('.tool[data-flyout="stickers"]');
  await page.waitForSelector('#flyout-stickers:not([hidden]) [data-sticker]');
  return page.$$eval('#sticker-grid [data-sticker]', (bs) => bs.map((b) => b.dataset.sticker));
}
async function templateKeys(page) {
  await page.click('.tool[data-flyout="templates"]');
  await page.waitForSelector('#flyout-templates:not([hidden]) [data-tplkey]', { timeout: 30000 });
  return page.$$eval('#template-grid [data-tplkey]', (bs) => bs.map((b) => b.dataset.tplkey));
}

for (const id of ['familyfanous', 'arabesquelantern', 'mashrabiyalantern', 'mihrablantern']) {
  test(`${id}: logo files but no photos, no AI, only the engraving stickers, only its own ready designs`, { timeout: 120000 }, async () => {
    const ctx = await newContext(browser);
    try {
      const page = await openEditor(ctx, srv.base, id);
      await page.waitForFunction(() => window.__editor.st.product.tools, null, { timeout: 30000 });
      assert.strictEqual(await shown(page, '.tool[data-flyout="upload"]'), true, 'the upload button, for logo files');
      assert.match(await page.getAttribute('#file-input', 'accept'), /^\.svg,\.pdf,\.ai,\.eps,/);
      await page.click('.tool[data-flyout="upload"]');
      assert.match(await page.textContent('#dropzone'), /logo file.*SVG.*PDF.*AI.*EPS/s);
      assert.strictEqual((await page.textContent('#flyout-upload .fly-head h4')).trim(), 'Upload a logo');
      assert.strictEqual((await page.textContent('.tool[data-flyout="upload"] span')).trim(), 'Logo');
      assert.strictEqual(await shown(page, '#flyout-upload p[data-i18n="fly.upload.tip"]'), false, 'no photo tip');
      assert.strictEqual(await shown(page, '#flyout-upload .imp'), false, 'no import from a link');
      assert.strictEqual(await shown(page, '#flyout-upload .auto-bg'), false, 'no background removal');
      await page.keyboard.press('Escape');
      assert.strictEqual(await shown(page, '.tool[data-flyout="ai"]'), false, 'no AI button');
      assert.strictEqual(await shown(page, '#lib-types [data-ltype="sticker"]'), false, 'no colourful stickers in the Library');

      const ids = await stickerIds(page);
      assert.strictEqual(ids.length, 10, 'the ten engraving stickers');
      assert.ok(ids.every((s) => s.startsWith('eng-')), ids.join(', '));
      const cats = await page.$$eval('#sticker-cats [data-scat]', (bs) => bs.map((b) => b.dataset.scat));
      assert.deepStrictEqual(cats, ['all', 'engrave']);

      // A sticker goes on in the engraving tone.
      await page.click('#sticker-grid [data-sticker="eng-crescent-star"]');
      await page.waitForFunction(() => window.__editor.canvas.getObjects().some((o) => o.name === 'sticker:eng-crescent-star'), null, { timeout: 15000 });
      const tone = await page.evaluate(() => {
        const { canvas, st } = window.__editor;
        const ink = st.product.colors.find((c) => c.id === st.colorId).ink.toLowerCase();
        const o = canvas.getObjects().find((x) => x.name === 'sticker:eng-crescent-star');
        return { ink, fills: [...new Set(o._objects.map((x) => String(x.fill).toLowerCase()))] };
      });
      assert.deepStrictEqual(tone.fills, [tone.ink], 'engraved in the plaque\'s one tone');

      const keys = await templateKeys(page);
      assert.ok(keys.length > 0, 'its own ready designs');
      assert.ok(keys.every((k) => k.startsWith('lib:')), `no general starting designs: ${keys.filter((k) => !k.startsWith('lib:')).join(', ')}`);
      await page.keyboard.press('Escape');

      // Photos are refused: a PNG, a PNG renamed .pdf, an SVG with a photo in it.
      assert.strictEqual(await upload(page, pngFile()), 0, 'a PNG photo is refused');
      assert.strictEqual(await upload(page, file('photo.pdf', PNG)), 0, 'a picture renamed .pdf is refused');
      assert.doesNotMatch(await toasts(page), /has a photo in it/);
      assert.strictEqual(await upload(page, file('photo.svg', photoSvg())), 0, 'an SVG with a photo in it is refused');
      assert.match(await toasts(page), /has a photo in it/, 'refused by its colours');
      // A one-colour logo goes on, marked as a logo file, in the plaque's tone.
      assert.strictEqual(await upload(page, file('logo.svg', LOGO_SVG)), 1, 'a one-colour SVG logo goes on');
      assert.strictEqual(await page.evaluate(() => window.__editor.canvas.getObjects().find((o) => o.type === 'image').logoFile), true);
      assert.doesNotMatch(await toasts(page), /several colours/);
      // A logo in two colours goes on too, with a word that its colours merge.
      assert.strictEqual(await upload(page, file('two.svg', COLOUR_SVG)), 1, 'a two-colour logo goes on');
      assert.match(await toasts(page), /several colours/);
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  });
}

test('a T-shirt keeps photos, every sticker and the starting designs', { timeout: 120000 }, async () => {
  const ctx = await newContext(browser);
  try {
    const page = await openEditor(ctx, srv.base, 'tshirt');
    assert.strictEqual(await shown(page, '.tool[data-flyout="upload"]'), true);
    assert.strictEqual(await shown(page, '#lib-types [data-ltype="sticker"]'), true);
    const ids = await stickerIds(page);
    assert.ok(ids.length > 50, `${ids.length} stickers`);
    assert.ok(ids.includes('eng-heart') && ids.includes('cat'));
    const keys = await templateKeys(page);
    assert.ok(keys.some((k) => k.startsWith('tpl:')), 'the starting designs');
    await page.keyboard.press('Escape');
    // The same photo the lanterns refuse goes on a T-shirt, not marked as a logo; the file picker takes photos.
    assert.match(await page.getAttribute('#file-input', 'accept'), /image\/png/);
    assert.strictEqual((await page.textContent('.tool[data-flyout="upload"] span')).trim(), 'Image');
    assert.strictEqual(await upload(page, pngFile()), 1);
    assert.strictEqual(await page.evaluate(() => window.__editor.canvas.getObjects().find((o) => o.type === 'image').logoFile), undefined);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('with AI help switched on: the T-shirt shows it, a lantern does not', { timeout: 120000 }, async () => {
  const ctx = await newContext(browser);
  try {
    await ctx.route('**/api/ai/status', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ enabled: true }) }));
    for (const [id, want] of [['tshirt', true], ['mashrabiyalantern', false]]) {
      const page = await openEditor(ctx, srv.base, id);
      await page.waitForFunction(() => window.__editor.st.aiOn === true, null, { timeout: 15000 });
      assert.strictEqual(await shown(page, '.tool[data-flyout="ai"]'), want, id);
      await page.close();
    }
  } finally {
    await ctx.close();
  }
});
