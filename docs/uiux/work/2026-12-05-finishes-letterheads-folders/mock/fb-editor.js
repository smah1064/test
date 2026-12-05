// Lot B (prefix fb-), #340: opens TODAY'S REAL EDITOR from a local, read-only copy of the shop and puts the mock's parts over it.
// Used by fb-shoot.js. Never the live site: the address is the local copy's (FB_SHOP, default http://localhost:4701).
//
// What is today's (the local copy's own code, untouched): the page, its CSS and fonts, the top bar, the tools, the design area,
//   the canvas and its guides, the product sheet (paper swatches, pack chips, quantity table), the check sheet, the docked panel
//   on a computer, POD.ask's dialog, the toast, the "please check" dialog, the buy bar.
// What is the mock's: the sample packs and the black card in the catalogue (fb-catalog.js, in this browser only); finish.css and
//   the finish scripts; everything fb-stage.js writes (see its head).
const path = require('path');
const HERE = __dirname;
const { sample } = require('./fb-catalog.js');
const { late } = require('./fb-words-late.js');
const SHOP = process.env.FB_SHOP || 'http://localhost:4701';
exports.SHOP = SHOP;

/** o: { product: 'letterhead' | 'folders', lang, width, height }. Returns { page, ctx, errors } with window.FB ready, or { skipped }. */
exports.open = async function (browser, o) {
  const phone = o.width < 821;
  const ctx = await browser.newContext({ viewport: { width: o.width, height: o.height }, deviceScaleFactor: 2, hasTouch: phone, isMobile: phone, bypassCSP: true, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.route('**/api/products', async (route) => {
    try { const res = await route.fetch(); const json = sample(await res.json()); await route.fulfill({ response: res, json }); } catch (e) { await route.continue().catch(() => {}); }
  });
  await page.addInitScript((l) => { try { localStorage.setItem('lang', l); } catch (e) { /* private mode */ } }, o.lang);
  try {
    await page.goto(SHOP + '/editor.html?product=' + o.product + '&lang=' + o.lang, { waitUntil: 'networkidle', timeout: 20000 });
    await page.waitForFunction(() => window.__editor && window.__editor.canvas && window.__editor.rects, null, { timeout: 15000 });
  } catch (e) {
    await ctx.close();
    return { skipped: String(e.message || e).split('\n')[0] };
  }
  await page.waitForTimeout(1000);
  await page.addStyleTag({ path: path.join(HERE, 'finish.css') });
  await page.addStyleTag({ path: path.join(HERE, 'fb.css') });
  for (const f of ['finish-draw.js', 'finish-data.js', 'finish-words.js', 'finish-art.js', 'finish-parts.js']) await page.addScriptTag({ path: path.join(HERE, f) });
  // words the spec has and finish-words.js does not have yet (read from the spec's tables, never typed): none once Lot A's file is current
  const more = late();
  if (Object.keys(more).length) await page.evaluate((m) => { Object.keys(m).forEach((k) => { window.FINISH_WORDS[k] = m[k]; }); }, more);
  await page.addScriptTag({ path: path.join(HERE, 'fb-stage.js') });
  await page.evaluate((l) => window.FB.init(l), o.lang);
  return { page, ctx, errors, late: Object.keys(more) };
};
