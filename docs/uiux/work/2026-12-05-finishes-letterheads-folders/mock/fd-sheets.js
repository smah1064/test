// Lot D (fd-), #340: shoots the lot's sheets (fd-fNN-*.html: several shots of one frame side by side, with captions) into
// ../img/<frame id>-<lang>-<width>.png. Run by fd-shoot.js after the frames' own shots; a sheet only lays those shots out.
const L = require('./fd-lib.js');
const { path } = L;
const SHEETS = [
  { id: 'f18', page: 'fd-f18-preview-3d.html', out: 'f18-ar-360', lang: 'ar' },
  { id: 'f19', page: 'fd-f19-preview-3d-biggest.html', out: 'f19-en-1366', lang: 'en' },
  { id: 'f21', page: 'fd-f21-preview-states.html', out: 'f21-ar-360', lang: 'ar' },
  { id: 'f42', page: 'fd-f42-black-folder-preview.html', out: 'f42-ar-360', lang: 'ar' },
  { id: 'f44', page: 'fd-f44-cart-letterhead.html', out: 'f44-ar-360', lang: 'ar' },
  { id: 'f50', page: 'fd-f50-order-page.html', out: 'f50-ar-360', lang: 'ar' }
];
exports.shoot = async (browser, filter) => {
  for (const s of SHEETS) {
    if (filter && s.id.indexOf(filter) < 0) continue;
    const ctx = await browser.newContext({ viewport: { width: 1500, height: 900 }, deviceScaleFactor: 2 });
    const page = await L.newPage(ctx);
    await page.goto('file://' + path.join(L.HERE, s.page));
    await page.waitForFunction(() => window.FD_SHEET && window.FD_SHEET.width);
    const w = await page.evaluate(() => window.FD_SHEET.width);
    await page.setViewportSize({ width: w, height: 900 });
    const imgs = await page.evaluate(async () => { try { await document.fonts.ready; } catch (e) { /* fallback font */ } return Promise.all([...document.images].map((i) => i.decode().then(() => i.naturalWidth > 0, () => false))); });
    await page.waitForTimeout(300);
    L.out(s.out + ' (sheet: ' + s.page + ')');
    L.say(imgs.length > 0 && imgs.every(Boolean), 'every shot of the sheet is there (' + imgs.length + ')');
    const m = await L.check(page, s.out, { lang: s.lang, sel: '.fd-title, .fd-note, .fd-fig figcaption, .fd-fig figcaption b, .fd-key-h, .fd-key-n' });
    await L.shot(page, s.out, { fullPage: true });
    await ctx.close();
  }
};
