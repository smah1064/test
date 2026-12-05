// Lot A (prefix fa-), #340: shoots every picture of the lot again (steps 1 and 2) and checks it. One command, from anywhere:
//
//   FA_SHOP=http://localhost:<port> NODE_PATH=/opt/node-tools/node_modules node docs/uiux/work/2026-12-05-finishes-letterheads-folders/mock/fa-shoot.js [filter]
//
// The static sheets (fa-00-parts, fa-f14-key) open straight from this folder. The frames on today's real editor (f02 to f07,
// f09 to f13, f15, f16) need a local copy of the shop: set FA_SHOP (default http://localhost:4677; started as lots-brief.md
// says, never the live site). Without it the real-editor frames are skipped and the script says so. The strips and pairs
// (fa-strips.html) are made from those pictures. Writes PNGs (deviceScaleFactor 2) to ../img.
// Every page is checked: no console error, nothing wider than the screen, no name or price cut inside a card, targets at
// least 44 px, the direction, tokens = script.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const HERE = __dirname;
const IMG = path.join(HERE, '..', 'img');
const SHOP = process.env.FA_SHOP || 'http://localhost:4677';
const filter = process.argv[2] || '';
const file = (name, lang) => 'file://' + path.join(HERE, name) + '?lang=' + lang;
let failed = 0;
const say = (ok, what) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + what); };

async function sheet(browser, { page: name, out, lang, width, height, crops, query }) {
  if (filter && out.indexOf(filter) < 0) return;
  if (!fs.existsSync(path.join(HERE, name))) { console.log(out); say(false, name + ' is not in this folder'); return; }
  const ctx = await browser.newContext({ viewport: { width, height: height || 780 }, deviceScaleFactor: 2, hasTouch: width < 500, isMobile: width < 500 });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(file(name, lang) + (query || ''));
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
    if (norm(cs.getPropertyValue('--foil-holo-shine')) !== norm(FINISH_DRAW.ST.holoShine.join(', '))) tokens.push('--foil-holo-shine');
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
    // (since step 2 the two editor pictures are frame f07 of fa-editor.js without the meter: the corner picture then shows the
    // sheet with its design, and the sheet clears the corner card. fa-f15-editor.js, step 1's own driver, is no longer used.)
    const ed15 = require('./fa-editor.js');
    console.log('f15-editor-' + lang + '-360');
    const r = await ed15.shoot(browser, { shop: SHOP, lang, img: IMG, frame: 'f07', out: 'f15-editor-' + lang + '-360', arg: { noMeter: 1 } });
    if (r.skipped) {
      // without the shop the earlier editor pictures are kept, if they are there, and the page round them is shot again
      const kept = ['', '-300'].every((x) => fs.existsSync(path.join(IMG, 'f15-editor-' + lang + '-360' + x + '.png')));
      say(false, 'the local shop at ' + SHOP + ' did not answer: real-editor pictures not shot again (' + r.skipped + ')' + (kept ? '; the earlier ones are kept' : ''));
      if (!kept) continue;
    } else {
      const r3 = await ed15.shoot(browser, { shop: SHOP, lang, img: IMG, frame: 'f07', out: 'f15-editor-' + lang + '-360-300', arg: { noMeter: 1, zoom: 3 } });
      const errs = r.errors.concat(r3.errors || []);
      say(errs.length === 0, 'no console errors' + (errs.length ? ': ' + errs.join(' | ').slice(0, 300) : ''));
      say(r.report.wide <= 0 && r3.report.wide <= 0, 'nothing wider than the screen');
      console.log('       the sheet on screen: ' + r.report.sheet.w + ' x ' + r.report.sheet.h + ' px (' + r.report.sheet.mm + ' px per mm); tiers: ' + JSON.stringify(r.report.tiers));
      console.log('       at 300%: ' + r3.report.sheet.w + ' x ' + r3.report.sheet.h + ' px (' + r3.report.sheet.mm + ' px per mm); tiers: ' + JSON.stringify(r3.report.tiers) + '; corner card ' + (r3.report.corner ? r3.report.corner.card.slice(2).join(' x ') : 'none'));
    }
    // the phone at fit size beside the same letterhead at 300%, in colour and then in grey scale; under them the key, colour
    // beside grey scale. The picture is 736 wide (two phones of 360); each row and each key column is also saved alone.
    await sheet(browser, { page: 'fa-f15-key-phone.html', out: 'f15-' + lang + '-360', lang, width: 736, height: 780,
      crops: [{ sel: '#f15-colour', out: 'f15-' + lang + '-360-colour' }, { sel: '#f15-grey', out: 'f15-' + lang + '-360-grey' },
        { sel: '#pair-colour', out: 'f15-' + lang + '-360-key-colour' }, { sel: '#pair-grey', out: 'f15-' + lang + '-360-key-grey' }] });
  }
  // step 2: the frames on today's real editor (fa-editor.js), then the strips and pairs made of them
  const ed = require('./fa-editor.js');
  const rows = '#prod-options', check = '#sec-check';
  const twoLayers = (f, lang) => [
    { out: f + '-' + lang + '-360', frame: 'f07' }, { out: f + '-' + lang + '-360-300', frame: 'f07', arg: { zoom: 3 } },
    { out: f + '-' + lang + '-360-a', frame: 'f07q' }, { out: f + '-' + lang + '-360-b', frame: 'f07q', arg: { close: 1 } }];
  const desk = (f, lang) => [
    { out: f + '-' + lang + '-1366', frame: 'f11' },
    { out: f + '-' + lang + '-1366-rows', frame: 'f11', arg: { panel: rows }, cropTo: 'panel' },
    { out: f + '-' + lang + '-1366-check', frame: 'f11', arg: { panel: check }, cropTo: 'panel' }];
  const ED = [
    { out: 'f02-ar-360', frame: 'f02' }, { out: 'f03-ar-360', frame: 'f03' },
    { out: 'f04-ar-360', frame: 'f04' }, { out: 'f04-ar-360-640', frame: 'f04', height: 640, arg: { room: { top: 108, bottom: 12 } } },
    { out: 'f05-ar-360', frame: 'f05' }, { out: 'f06-ar-360', frame: 'f06' }]
    .concat(twoLayers('f07', 'ar'), twoLayers('f09', 'en'), [
      { out: 'f10-en-360-1', frame: 'f10' }, { out: 'f10-en-360-2', frame: 'f10', arg: { colours: 1 } }],
    desk('f11', 'ar'), desk('f12', 'en'), [
      { out: 'f13-ar-360-a', frame: 'f13a' }, { out: 'f13-ar-360-b', frame: 'f13b' },
      { out: 'f16-ar-360', frame: 'f16' },
      { out: 'f16-ar-360-fx', frame: 'f16', arg: { fx: 1 }, cropTo: '#el-strip' },
      { out: 'f16-ar-360-fxoff', frame: 'f16', arg: { fx: 1, foilWord: 1 }, cropTo: '#el-strip' }]);
  let shopDown = '';
  for (const e of ED) {
    if (filter && e.out.indexOf(filter) < 0) continue;
    const lang = /-en-/.test(e.out) ? 'en' : 'ar';
    console.log(e.out);
    if (shopDown) { say(false, 'the local shop did not answer: not shot again'); continue; }
    const r = await ed.shoot(browser, Object.assign({ shop: SHOP, lang, img: IMG }, e));
    if (r.skipped) { shopDown = r.skipped; say(false, 'the local shop at ' + SHOP + ' did not answer: real-editor pictures not shot again (' + r.skipped + ')'); continue; }
    say(r.errors.length === 0, 'no console errors' + (r.errors.length ? ': ' + r.errors.join(' | ').slice(0, 300) : ''));
    say(r.report.wide <= 0, 'nothing wider than the screen');
    say(r.checks.cut.length === 0, 'no name, price or tag cut' + (r.checks.cut.length ? ': ' + r.checks.cut.join(' | ') : ''));
    say(r.checks.small.length === 0, 'targets at least 44 px' + (r.checks.small.length ? ': ' + r.checks.small.join(' | ') : ''));
    say(r.checks.dir === (lang === 'ar' ? 'rtl' : 'ltr'), 'direction ' + r.checks.dir);
    const s = r.report.sheet;
    console.log('       the sheet on screen: ' + s.w + ' x ' + s.h + ' px (' + s.mm + ' px per mm); tiers: ' + JSON.stringify(r.report.tiers) + (r.checks.strip ? '; the row: ' + r.checks.strip + ' px' : '') +
      (r.report.zoom ? '; the editor\'s figure: ' + r.report.zoom.figure + '%' : '') + (r.report.corner ? '; corner card ' + r.report.corner.card.slice(2).join(' x ') + ', its button ' + r.report.corner.button.join(' x ') : ''));
  }
  const cols = (n) => n * 360 + (n - 1) * 16 + 24;
  const STRIPS = [
    { set: 's1', lang: 'ar', out: 's1-ar-360', n: 3 }, { set: 's2', lang: 'ar', out: 's2-ar-360', n: 3 },
    { set: 'f07', lang: 'ar', out: 'f07-ar-360-pair', n: 2 }, { set: 'q13', lang: 'ar', out: 'f07-ar-360-q13', n: 2 },
    { set: 'f07', lang: 'en', out: 'f09-en-360-pair', n: 2 }, { set: 'q13', lang: 'en', out: 'f09-en-360-q13', n: 2 },
    { set: 'f10', lang: 'en', out: 'f10-en-360', n: 2 }, { set: 'f13', lang: 'ar', out: 'f13-ar-360', n: 2 }];
  for (const st of STRIPS) await sheet(browser, { page: 'fa-strips.html', query: '&set=' + st.set, out: st.out, lang: st.lang, width: cols(st.n), height: 900 });
  await browser.close();
  console.log(failed ? failed + ' check(s) failed' : 'all checks passed');
  process.exit(failed ? 1 : 0);
})();
