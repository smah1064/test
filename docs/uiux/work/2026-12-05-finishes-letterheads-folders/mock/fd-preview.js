// Lot D (fd-), #340: the preview frames f17, f18, f19, f20, f21 and f42, on TODAY'S REAL EDITOR AND PREVIEW of the local copy.
//
// What is today's (untouched): the editor, the preview's box, head, tabs, view strip element, body, foot, hint element, the
//   "auto-rotate" tick, the save button, the zoom button, the Realistic mock-up (its backdrop, shadow, the folder's flap and
//   fold marks) and the 3D scene (three.js, its light, floor and camera), the loading and "3D isn't supported" states.
// What is the mock's (put in by this script, nothing saved):
//   - the design: ONE picture given to the editor's own file input, drawn by the shared files (FINISH_ART view 'still', so every
//     finish is FINISH_DRAW.still()'s look), at the size the piece has on the screen, so still()'s numbers are screen pixels.
//     A 3D still is the same design drawn with the light band at another place (still()'s `light`), then turned in the real
//     scene by dragging it. The «التشطيبات» tab's picture is FINISH_ART view 'print' with one finish kept (paint()'s look).
//   - the sixth tab's word («التشطيبات»), the legend in the foot (.pv-legend), the link finish.pv.to3d, the hint's words,
//     the view strip's three names and the filter chips, finish.pv.no3d.
const L = require('./fd-lib.js');
const { path } = L;
const OWN = '.pv-legend, .pv-legend li, .fd-to3d, #pv-hint, .pv-tabs .side-tab, #pv-gviews .side-tab, .fd-pv-chips .chip, .fd-pv-chips .chip span, .fd-no3d-more';

async function pvOpen(page) {
  await page.evaluate(() => { const b = [...document.querySelectorAll('#preview-open-m, #preview-open')].find((x) => x.getBoundingClientRect().width > 0); b.click(); });
  await page.waitForSelector('#pv:not([hidden]) #pv-body canvas.pv-canvas', { timeout: 30000 });
  await page.waitForTimeout(500);
}
async function pvClose(page) {
  await page.evaluate(() => document.getElementById('pv-close').click());
  await page.waitForTimeout(300);
}
async function tab(page, name) {
  await page.evaluate((n) => document.querySelector('.pv-tabs [data-pv-tab="' + n + '"]').click(), name);
}
/** The 3D scene, standing still at an angle: the tick is off while it is turned by a drag, then shown on again (a still of a turning piece). */
async function to3d(page, dx, dy, spinShown, zoom) {
  await page.evaluate(() => { document.getElementById('pv-spin').checked = false; });
  await tab(page, '3d');
  await page.waitForSelector('#pv-3d canvas', { timeout: 30000 });
  await page.waitForTimeout(1800);
  const box = await page.evaluate(() => { const r = document.getElementById('pv-3d').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  if (dx || dy) {
    await page.mouse.move(box.x, box.y);
    await page.mouse.down();
    for (let i = 1; i <= 12; i++) await page.mouse.move(box.x + (dx * i) / 12, box.y + ((dy || 0) * i) / 12);
    await page.mouse.up();
  }
  // nearer: the scene's own zoom (a wheel on a computer, a pinch on a phone), in steps
  if (zoom) { await page.mouse.move(box.x, box.y); for (let i = 0; i < zoom; i++) { await page.mouse.wheel(0, -100); await page.waitForTimeout(60); } }
  await page.waitForTimeout(900);
  await page.evaluate((on) => { document.getElementById('pv-spin').checked = on; }, spinShown !== false);
}
/**
 * How much today's 3D scene lights a design's picture (its lamps add up to more than 1, so a design's mid tones come out
 * lighter and a gold turns yellow): measured once per product with a plain grey picture, in linear light.
 */
const gains = {};
async function gainOf(browser, page, o) {
  const key = o.product + (o.width < 500 ? '-phone' : '-computer');
  if (gains[key]) return gains[key];
  const tone = 110;
  await L.swapDesign(page, await L.artCall(browser, 'flat', tone));
  await pvOpen(page);
  await to3d(page, 0, o.turn ? o.turn[1] : 0, false, o.zoom);
  const box = await page.evaluate(() => { const r = document.getElementById('pv-3d').getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2 - 8), y: Math.round(r.top + r.height / 2 - 8), width: 16, height: 16 }; });
  const png = await page.screenshot({ clip: box });
  const got = await L.artCall(browser, 'mean', 'data:image/png;base64,' + png.toString('base64'));
  await pvClose(page);
  const dec = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const g = dec((got[0] + got[1] + got[2]) / 3) / dec(tone);
  gains[key] = g;
  L.out('       today\'s 3D scene lights the ' + o.product + '\'s picture x' + g.toFixed(2) + ' (grey ' + tone + ' came out ' + got.map((v) => Math.round(v)).join(',') + '); the picture is darkened by that much');
  return g;
}
const chrome = (page, o) => page.evaluate((o) => {
  const F = window.FD;
  const hint = (o.hintKeys || []).map((k) => F.t(k)).join(' ');
  return F.preview(Object.assign({}, o, { passes: F.passesOf(o.design, o.caseId), hint: o.hintKeys ? hint : undefined }));
}, o);

/**
 * One preview picture. o: { product, design, caseId, lang, width, height, reduced, tab: 'real' | '3d' | 'finish', light, turn: [dx, dy],
 * piece (the piece's width on screen in 3D, css px: read off the first shots; in Realistic it is measured), hintKeys, to3d,
 * view, chosen, name, spin }. Returns what was measured.
 */
async function one(browser, o, after) {
  const ctx = await L.context(browser, { lang: o.lang, width: o.width, height: o.height, reduced: o.reduced });
  const page = await L.newPage(ctx);
  if (o.block3d) await page.route('**/js/preview3d.js*', (r) => r.abort());
  // ruling 29 b: a close-up is drawn, not scaled. Today's preview hands the 3D scene the design at 3 px per mockup unit, which is the
  // whole-sheet size; for a close-up that is s times too coarse, so in THIS browser only the editor's export is asked for 3 x s
  // (a build gives the scene the picture at the close-up's own size: ds-check-customer 9). Nothing on the site is changed.
  if (o.close) {
    const n = Math.min(8, Math.ceil(3 * o.close.s));
    await page.route('**/js/editor.js*', async (r) => {
      const resp = await r.fetch();
      let body = await resp.text();
      body = body.replace('design: withGhost(exportDesignLayer(3), 3),', 'design: withGhost(exportDesignLayer(' + n + '), ' + n + '),').replace(/designScale: 3,(\s+hasDesign: canvas\.getObjects\(\)\.length > 0 \|\| Boolean\(ghost\.el\),)/, 'designScale: ' + n + ',$1');
      await r.fulfill({ response: resp, body });
    });
  }
  const dark = o.caseId === 'black';
  const pic = (w, extra) => L.art(browser, Object.assign({ design: o.design, caseId: o.caseId, lang: o.lang, view: 'still', w: Math.round(w), k: 6, light: o.light }, extra || {}));
  const file = await L.artFile(browser, 'pv-' + o.design + '-' + o.caseId + '-' + o.lang, { design: o.design, caseId: o.caseId, lang: o.lang, view: 'still', w: o.piece || 230, k: 4 });
  await L.openEditor(page, o.product, o.lang);
  await L.giveDesign(page, file);
  await L.inject(page);
  // the black folder in Realistic: the pocket under the front is the black card's colour, as the editor draws it (f34 to f38): the editor
  // holds the black card (this page's memory only) while the preview draws its mock-up
  if (dark && o.tab === 'real') {
    await page.evaluate(async (hex) => {
      const st = window.__editor.st, wait = (ms) => new Promise((r) => setTimeout(r, ms));
      if (!st.product.colors.some((c) => c.id === 'black')) st.product.colors.push({ id: 'black', name: { en: 'Black card', ar: 'كارت أسود' }, hex });
      const tap = async (id) => { const b = document.querySelector('#swatches [data-color="' + id + '"]'); b.classList.remove('gloss-off'); b.click(); await wait(900); };
      const first = st.colorId, other = st.product.colors.find((c) => c.id !== first && c.id !== 'black').id;
      await tap(other); await tap(first); await tap('black');
    }, '#1d1d1d');
  }
  const base = { design: o.design, caseId: o.caseId };
  // 1. the chrome as it will be, so the picture's room is known; then the piece's width on the screen
  await pvOpen(page);
  let res = await chrome(page, Object.assign({}, base, o.tab === 'finish' ? { tab: 'finish', view: o.view, chosen: o.chosen, legend: false, hintKeys: o.hintKeys } : { tab: 'real', to3d: true }));
  await page.waitForTimeout(300);
  const measured = await page.evaluate((dark) => window.FD.pieceBox(dark), dark);
  const w = o.tab === '3d' ? o.piece : measured.w;
  await pvClose(page);
  const gain = o.tab === '3d' ? await gainOf(browser, page, o) : 1;
  // 2. the design drawn for that width (still()'s and paint()'s numbers are screen pixels), and the preview again
  await L.swapDesign(page, o.tab === 'finish' ? await pic(w, { view: o.view === 'only' ? 'only' : o.view === 'art' ? 'art' : 'print', only: o.chosen === 'all' ? undefined : [o.chosen], marks: true }) : await pic(o.close ? w * o.close.s : w, o.close ? { gain, k: 2 } : { gain }));   // a close-up's picture is drawn at the close-up's own size (ruling 29 b)
  await pvOpen(page);
  if (o.tab === '3d') {
    await to3d(page, o.turn ? o.turn[0] : 0, o.turn ? o.turn[1] : 0, o.spin, o.zoom);
    res = await chrome(page, Object.assign({}, base, { tab: '3d', hintKeys: o.hintKeys, wideHint: true, chosen: o.chosen }));
  } else if (o.tab === 'finish') {
    res = await chrome(page, Object.assign({}, base, { tab: 'finish', view: o.view, chosen: o.chosen, legend: false, hintKeys: o.hintKeys }));
  } else {
    res = await chrome(page, Object.assign({}, base, { tab: 'real', to3d: true, hintKeys: o.hintKeys, chosen: o.chosen }));
  }
  if (o.close) {
    // ux 16.5, ruling 29 b: a finish's chip brings the view close on that finish. Drawn, not scaled: the scene's own box is made s times
    // larger (its ResizeObserver redraws the 3D at that size, at device scale 2) and moved so that the point (x %, y %) stays where it is;
    // the design's picture was drawn s times larger above. (The build moves the camera's target to the finish instead: same picture.)
    await page.evaluate((c) => {
      const el = document.getElementById('pv-3d'), W = el.clientWidth, H = el.clientHeight;
      el.style.inset = 'auto'; el.style.width = W * c.s + 'px'; el.style.height = H * c.s + 'px';
      // c.at = [x %, y %]: where the point is put on the screen (default: where it already is; the band's and the line's close-ups put it in the middle)
      const ax = c.at ? c.at[0] : c.x, ay = c.at ? c.at[1] : c.y;
      el.style.left = (ax / 100) * W - (c.x / 100) * W * c.s + 'px'; el.style.top = (ay / 100) * H - (c.y / 100) * H * c.s + 'px';
    }, o.close);
    await page.waitForTimeout(1200);
  }
  if (after) await after(page);
  await page.waitForTimeout(500);
  // (on a computer today's tabs are 28 px high, a mouse's size: the site's own; the new tab takes the same, so they are not measured there)
  const m = await L.check(page, o.name, { lang: o.lang, sel: o.width >= 500 ? OWN.replace('.pv-tabs .side-tab, ', '') : OWN, root: '#pv', allow: o.block3d ? /ERR_FAILED/ : null });
  await L.words(page, { root: '#pv' });
  const room = await page.evaluate(() => { const b = document.getElementById('pv-body').getBoundingClientRect(); const f = document.querySelector('.pv-foot').getBoundingClientRect(); return { body: Math.round(b.height), foot: Math.round(f.height), fits: f.bottom <= window.innerHeight + 0.5 }; });
  L.say(room.fits && room.body >= 240, 'the picture keeps its room: ' + room.body + ' px high, the foot ' + room.foot + ' px, all on the screen');
  L.out('       the piece on screen: ' + Math.round(w) + ' px wide' + (o.tab === '3d' ? ' (3D: read off the shot, not measured)' : ' (measured in the Realistic picture)') + (res && res.chipLines ? '; chips on ' + res.chipLines + ' line(s), ' + res.hiddenChips + ' behind the last chip' : ''));
  await L.shot(page, o.shotName || o.name, o.dir ? { dir: o.dir } : undefined);
  await ctx.close();
  return { w, room, m };
}

// A 3D still: where the light band is (still()'s `light`: 0..1 across the piece), how far the piece is dragged round
// ([across, down] in px: today's letterhead lies back in its scene, so a drag down brings its face to the eye) and how many
// steps of the scene's own zoom bring it near (a letterhead's finishes are small: 15.4 of the spec).
const LETTER = [{ light: 0.3, turn: [-16, 95], zoom: 4 }, { light: 0.54, turn: [0, 112], zoom: 5 }, { light: 0.9, turn: [16, 128], zoom: 5 }];
const FOLDER = [{ light: 0.2, turn: [-34, 0], zoom: 2 }, { light: 0.58, turn: [0, 8], zoom: 2 }, { light: 0.86, turn: [34, 14], zoom: 2 }];

exports.frames = {
  // f17: Preview, Realistic: the letterhead, four finishes, the legend, finish.pv.to3d (band at rest, as F5 says)
  async f17(browser) {
    await one(browser, { name: 'f17-ar-360', product: 'letterhead', design: 'letterhead', caseId: 'main', lang: 'ar', width: 360, tab: 'real' });
    // the room rule of the check: the same screen at 360 x 640 (checked, and shot for the designer's eye)
    await one(browser, { name: 'f17-ar-360-640', product: 'letterhead', design: 'letterhead', caseId: 'main', lang: 'ar', width: 360, height: 640, tab: 'real' });
  },
  // f18: Preview, 3D: three stills at three angles
  async f18(browser) {
    let i = 1;
    for (const s of LETTER) await one(browser, { name: 'f18-ar-360-' + i++, product: 'letterhead', design: 'letterhead', caseId: 'main', lang: 'ar', width: 360, tab: '3d', light: s.light, turn: s.turn, zoom: s.zoom, piece: 270, hintKeys: ['finish.pv.closer', 'pv.drag'] });
    // ux 16.5: a finish's chip brings the view close on that finish (the second angle; where each finish is on the 360 screen)
    const mid = LETTER[1];
    const closes = [['4-close-name', 'raisedgloss', { x: 60, y: 19, s: 1.9 }], ['5-close-logo', 'raisedfoil-gold', { x: 84, y: 24, s: 2.6 }], ['6-close-band', 'spotuv', { x: 44, y: 76, s: 2.2, at: [50, 50] }], ['7-close-line', 'hotfoil-silver', { x: 46, y: 26, s: 2, at: [50, 50] }]];
    for (const c of closes) await one(browser, { name: 'f18-ar-360-' + c[0], product: 'letterhead', design: 'letterhead', caseId: 'main', lang: 'ar', width: 360, tab: '3d', light: mid.light, turn: mid.turn, zoom: mid.zoom, piece: 270, chosen: c[1], close: c[2], hintKeys: ['finish.pv.turn.sheet', 'pv.drag'] });
  },
  // f19: Preview, 3D, the biggest case (five finishes, with holographic), English, computer: three stills
  async f19(browser) {
    let i = 1;
    // (an English letterhead is the mirror: its logo is on the left. The band leans 30 degrees, so at the head of the sheet it is
    //  about 0.4 of the width further along than `light` says, and at the foot 0.4 less: name, logo, then the foot and the seal)
    const lights = [0.1, -0.3, 1.25];
    for (const s of LETTER) await one(browser, { name: 'f19-en-1366-' + i, product: 'letterhead', design: 'letterhead', caseId: 'biggest', lang: 'en', width: 1366, height: 768, tab: '3d', light: lights[i++ - 1], turn: s.turn, zoom: 1, piece: 310, hintKeys: ['finish.pv.turn.sheet', 'pv.drag'] });
  },
  // f20: Preview, the «التشطيبات» tab: the three views, the chips as the only legend, one finish chosen
  async f20(browser) {
    await one(browser, { name: 'f20-ar-360', product: 'letterhead', design: 'letterhead', caseId: 'main', lang: 'ar', width: 360, tab: 'finish', view: 'over', chosen: 'raisedfoil-gold', hintKeys: ['finish.pv.note'] });
    await one(browser, { name: 'f20-ar-360-640', product: 'letterhead', design: 'letterhead', caseId: 'main', lang: 'ar', width: 360, height: 640, tab: 'finish', view: 'over', chosen: 'raisedfoil-gold', hintKeys: ['finish.pv.note'] });
  },
  // f21: Preview states (crops): loading, 3D not supported, reduce motion
  async f21(browser) {
    const base = { product: 'letterhead', design: 'letterhead', caseId: 'main', lang: 'ar', width: 360, height: 560 };
    // loading: today's own loading block (preview.js writes exactly this while a picture is made); the legend is already there
    await one(browser, Object.assign({}, base, { name: 'f21-ar-360-1-loading', tab: 'real' }), async (page) => {
      await page.evaluate(() => { document.getElementById('pv-body').innerHTML = '<div class="pv-loading"><div class="spinner"></div>' + window.FD.esc(window.FD.t('pv.loading')) + '</div>'; document.querySelector('.fd-to3d').remove(); });
    });
    // 3D not supported: the real state (the page is refused its 3D script), with finish.pv.no3d under today's sentence
    await one(browser, Object.assign({}, base, { name: 'f21-ar-360-2-no3d', tab: 'real', block3d: true }), async (page) => {
      await tab(page, '3d');
      await page.waitForSelector('#pv-body p.muted', { timeout: 20000 });
      await page.evaluate(() => {
        const F = window.FD;
        F.preview({ tab: '3d', passes: F.passesOf('letterhead', 'main'), hint: '' });
        document.querySelector('#pv-body p.muted').appendChild(F.el('<span class="fd-no3d-more">' + F.esc(F.t('finish.pv.no3d')) + '</span>'));
        document.getElementById('pv-spin-wrap').hidden = true; // nothing turns: the tick has nothing to do here
      });
    });
    // reduce motion: 3D does not turn by itself (the tick is off), the hint asks her to drag
    await one(browser, Object.assign({}, base, { name: 'f21-ar-360-3-still', tab: '3d', reduced: true, light: 0.54, turn: [0, 95], zoom: 3, piece: 190, spin: false, hintKeys: ['finish.pv.turn.sheet', 'pv.drag'] }));
  },
  // f42: the black folder's preview: Realistic, and 3D in three stills (the first picture of still() on the black card: ruling 20)
  async f42(browser) {
    await one(browser, { name: 'f42-ar-360-1-real', product: 'folders', design: 'folder', caseId: 'black', lang: 'ar', width: 360, tab: 'real', hintKeys: ['finish.pv.closer', 'black.pv.note'] });
    let i = 2;
    for (const s of FOLDER) await one(browser, { name: 'f42-ar-360-' + i++ + '-3d', product: 'folders', design: 'folder', caseId: 'black', lang: 'ar', width: 360, tab: '3d', light: s.light, turn: s.turn, zoom: s.zoom, piece: 310, hintKeys: ['finish.pv.closer', 'black.pv.note', 'pv.drag'] });
    const mid = FOLDER[1];
    const closes = [['5-close-logo', 'hotfoil-gold', { x: 28, y: 36, s: 2.4 }], ['6-close-band', 'raisedgloss', { x: 30, y: 78, s: 2.4 }]];
    for (const c of closes) await one(browser, { name: 'f42-ar-360-' + c[0], product: 'folders', design: 'folder', caseId: 'black', lang: 'ar', width: 360, tab: '3d', light: mid.light, turn: mid.turn, zoom: mid.zoom, piece: 310, chosen: c[1], close: c[2], hintKeys: ['finish.pv.turn.folder', 'black.pv.note', 'pv.drag'] });
  }
};
exports.one = one;
exports.to3d = to3d;
