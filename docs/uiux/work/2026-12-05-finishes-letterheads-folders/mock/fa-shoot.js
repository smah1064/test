// Lot A (prefix fa-), #340: shoots every picture of step 1 again and checks it. One command, from anywhere:
//
//   NODE_PATH=/opt/node-tools/node_modules node docs/uiux/work/2026-12-05-finishes-letterheads-folders/mock/fa-shoot.js [filter]
//
// The static sheets (fa-00-parts, fa-f14-key) open straight from this folder. The frame on today's real editor (f15) needs a
// local copy of the shop: set FA_SHOP (default http://localhost:4671; started as the brief says, never the live site). Without
// it the real-editor frames are skipped and the script says so. Writes PNGs (deviceScaleFactor 2) to ../img.
// Every page is checked: no console error, nothing wider than the screen, no name or price cut inside a card, tokens = script.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const HERE = __dirname;
const IMG = path.join(HERE, '..', 'img');
const SHOP = process.env.FA_SHOP || 'http://localhost:4671';
const filter = process.argv[2] || '';
const file = (name, lang) => 'file://' + path.join(HERE, name) + '?lang=' + lang;
let failed = 0;
const say = (ok, what) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + what); };

async function sheet(browser, { page: name, out, lang, width, height, crops }) {
  if (filter && out.indexOf(filter) < 0) return;
  if (!fs.existsSync(path.join(HERE, name))) { console.log(out); say(false, name + ' is not in this folder'); return; }
  const ctx = await browser.newContext({ viewport: { width, height: height || 780 }, deviceScaleFactor: 2, hasTouch: width < 500, isMobile: width < 500 });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(file(name, lang));
  await page.waitForSelector('body[data-drawn]', { timeout: 30000 });
  await page.waitForTimeout(300);
  console.log(out);
  say(errs.length === 0, 'no console errors' + (errs.length ? ': ' + errs.join(' | ').slice(0, 300) : ''));
  const m = await page.evaluate(() => {
    const cut = [];
    document.querySelectorAll('.fo-name, .fo-state, .fs-name, .fr-price, .fl-price, .finish-chip, .fh-title, .gloss-tag').forEach((e) => { if (e.scrollWidth > e.clientWidth + 1 || (e.parentElement && e.getBoundingClientRect().width > e.parentElement.getBoundingClientRect().width + 1)) cut.push(e.className + ': ' + e.textContent.trim().slice(0, 40)); });
    const small = [];
    document.querySelectorAll('.finish-opt, .foil-sw, .finish-back, .finish-more, .finish-bin, .finish-chip, .method-pill .side-tab, .move-ask .btn').forEach((e) => { const r = e.getBoundingClientRect(); const h = Math.max(r.height, parseFloat(getComputedStyle(e).minHeight) || 0); if (r.width && (h < 44 || r.width < 44)) small.push(e.className + ' ' + Math.round(r.width) + 'x' + Math.round(h)); });
    const cs = getComputedStyle(document.documentElement);
    const norm = (s) => s.replace(/\s+/g, '').replace(/"/g, "'").toLowerCase();
    const tokens = Object.keys(FINISH_DRAW.FOILS).filter((c) => norm(cs.getPropertyValue(FINISH_DRAW.FOILS[c].token)) !== norm(FINISH_DRAW.cssFill(c)));
    // the lift and the gloss violet: the mark's CSS against the canvas's numbers
    const probe = (cls) => { const i = document.createElement('i'); i.className = cls; i.setAttribute('data-pass', 'raisedgloss'); document.body.appendChild(i); const v = norm(getComputedStyle(i).getPropertyValue('--finish-lift')); i.remove(); return v; };
    if (probe('finish-mark') !== norm(FINISH_DRAW.LOOK.lift)) tokens.push('--finish-lift');
    if (probe('finish-mark on-black') !== norm(FINISH_DRAW.LOOK.liftDark)) tokens.push('--finish-lift on black');
    if (norm(cs.getPropertyValue('--finish-gloss')) !== norm(FINISH_DRAW.LOOK.violet)) tokens.push('--finish-gloss');
    return { wide: document.documentElement.scrollWidth - window.innerWidth, cut, small, tokens, dir: document.documentElement.dir, h: document.documentElement.scrollHeight };
  });
  say(m.wide <= 0, 'nothing wider than the screen' + (m.wide > 0 ? ' (' + m.wide + ' px over)' : ''));
  say(m.cut.length === 0, 'no name, price or tag cut' + (m.cut.length ? ': ' + m.cut.join(' | ') : ''));
  say(m.small.length === 0, 'targets at least 44 px' + (m.small.length ? ': ' + m.small.join(' | ') : ''));
  say(m.tokens.length === 0, 'the CSS tokens (foils, lift, gloss violet) are the script\'s values' + (m.tokens.length ? ': ' + m.tokens.join(', ') : ''));
  say(m.dir === (lang === 'ar' ? 'rtl' : 'ltr'), 'direction ' + m.dir);
  await page.screenshot({ path: path.join(IMG, out + '.png'), fullPage: true });
  for (const c of crops || []) {
    const box = await page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.max(0, r.left), y: Math.max(0, r.top + window.scrollY), width: r.width, height: r.height }; }, c.sel);
    if (box) await page.screenshot({ path: path.join(IMG, c.out + '.png'), fullPage: true, clip: box });
    else say(false, 'crop ' + c.out + ': ' + c.sel + ' not found');
  }
  await ctx.close();
}

(async () => {
  fs.mkdirSync(IMG, { recursive: true });
  const browser = await chromium.launch();
  for (const lang of ['ar', 'en']) await sheet(browser, { page: 'fa-00-parts.html', out: 'fa-00-parts-' + lang + '-360', lang, width: 360 });
  for (const lang of ['ar', 'en']) {
    await sheet(browser, { page: 'fa-f14-key.html', out: 'f14-' + lang + '-360', lang, width: 360,
      crops: [{ sel: '#key-four', out: 'f14-' + lang + '-360-1-four' }, { sel: '#key-colours', out: 'f14-' + lang + '-360-2-colours' }, { sel: '#key-sizes', out: 'f14-' + lang + '-360-3-sizes' }, { sel: '#key-legend', out: 'f14-' + lang + '-360-4-legend' }] });
  }
  await sheet(browser, { page: 'fa-f14-key.html', out: 'f14-ar-1366', lang: 'ar', width: 1366, height: 768 });
  // f15: the real editor (today's code, a local copy), then the pair "colour | grey scale"
  for (const lang of ['ar', 'en']) {
    if (filter && ('f15-' + lang + '-360').indexOf(filter) < 0) continue;
    const f15 = require('./fa-f15-editor.js');
    const r = await f15.shoot(browser, { shop: SHOP, lang, img: IMG });
    console.log('f15-editor-' + lang + '-360');
    if (r.skipped) {
      // without the shop the earlier editor pictures are kept, if they are there, and the page round them is shot again
      const kept = ['', '-300'].every((x) => fs.existsSync(path.join(IMG, 'f15-editor-' + lang + '-360' + x + '.png')));
      say(false, 'the local shop at ' + SHOP + ' did not answer: real-editor pictures not shot again (' + r.skipped + ')' + (kept ? '; the earlier ones are kept' : ''));
      if (!kept) continue;
    } else {
      say(r.errors.length === 0, 'no console errors' + (r.errors.length ? ': ' + r.errors.join(' | ').slice(0, 300) : ''));
      say(r.wide <= 0, 'nothing wider than the screen');
      console.log('       the sheet on screen: ' + r.sheet.w + ' x ' + r.sheet.h + ' px (' + r.sheet.mm + ' px per mm); tiers: ' + JSON.stringify(r.tiers) + '; moved down ' + r.shift + ' px to the middle of the room');
      console.log('       at ' + r.close.zoom + '%: ' + r.close.sheet.w + ' x ' + r.close.sheet.h + ' px (' + r.close.sheet.mm + ' px per mm); tiers: ' + JSON.stringify(r.close.tiers));
    }
    // the phone at fit size beside the same letterhead at 300%, in colour and then in grey scale; under them the key, colour
    // beside grey scale. The picture is 736 wide (two phones of 360); each row and each key column is also saved alone.
    await sheet(browser, { page: 'fa-f15-key-phone.html', out: 'f15-' + lang + '-360', lang, width: 736, height: 780,
      crops: [{ sel: '#f15-colour', out: 'f15-' + lang + '-360-colour' }, { sel: '#f15-grey', out: 'f15-' + lang + '-360-grey' },
        { sel: '#pair-colour', out: 'f15-' + lang + '-360-key-colour' }, { sel: '#pair-grey', out: 'f15-' + lang + '-360-key-grey' }] });
  }
  await browser.close();
  console.log(failed ? failed + ' check(s) failed' : 'all checks passed');
  process.exit(failed ? 1 : 0);
})();
