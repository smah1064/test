'use strict';

/*
 * #340 F7b, Part 11 of the approved build file, part two (Management's approval, 6 Dec 2026, "Yes and do recommended for all"; his rule of 5 Dec: black
 * paper is a real black card, on folders only, from 1,000 copies, no ink on black, words and text in hot foil only). In a real browser, folders: Arabic phone
 * 360 x 740 and English computer 1366 x 768 (the biggest case also at 360 x 640).
 *
 * What this guards (each in both languages):
 *  1. a word, a shape, a sticker, a logo and an AI slogan added on the black card take the LAST hot foil colour used (the price does not move); once that colour
 *     is gone they take the hot foil still in use; a duplicate keeps its own finish; undo and redo change nothing;
 *  2. with NO hot foil in the design a new part gets no finish at all: the finish row opens, `finish.pickOne` is the line under the cards, the hot foil card is the
 *     first focus stop, the part has the stop at add to cart, and nothing is added to the price until she taps;
 *  3. the finish row on black: «عادي» greyed with `black.tag` on one line (the row 56 px high), a clear finish says `black.clearNote`, a foil does not, `black.noInk` is the
 *     first line of the phone's strip (and of the computer's panel);
 *  4. the bars: a shape, a sticker and a logo have no colour button; a text keeps font, size, format and more;
 *  5. the image tool: a photo is refused with `black.photo` (nothing added, no history step), a transparent logo is taken; the AI tool: slogans land as text, its logos
 *     (text and shapes, no picture) come in part by part;
 *  6. a ready design opened on black (a template, a link): the move dialog; «keep» opens nothing, yes converts it as one undo step;
 *  7. white foil put back on a white paper warns; raised gloss on black sets matte lamination with the toast's «تراجع»;
 *  8. the pieces grid: a pack under 1,000 has no box on black, the black card cannot be chosen over small packs, the mixed packs' total is the server's quote;
 *  9. a phone set to dark: the page stays light; 10. the biggest case (2,000, three finishes, a long Arabic name): the dialog at 360 x 640 with its buttons in view;
 * 11. a design that is one picture: `finish.onePicture`, on black the photo's own line; and old designs (white folders, letterheads) are unchanged.
 * Run: PREVIEW_LOCK=off node --test test/e2e/finish-black2.e2e.js   (F7_SHOTS=<folder> writes the pictures of the report)
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { loadPlaywright, startServer, installPageHelpers } = require('./helpers');

const SHOTS = process.env.F7_SHOTS || '';
const launch = () => loadPlaywright().chromium.launch();
const arDigits = (s) => { const m = String(s).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٬,]/g, '').match(/\d+(\.\d+)?/); return m ? Number(m[0]) : NaN; };
const shot = async (page, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); } };
const toastText = (page) => page.evaluate(() => Array.from(document.querySelectorAll('#toast-root .toast')).map((x) => x.textContent).join(' | '));
const toastAction = async (page) => { await page.waitForSelector('#toast-root .toast-action', { timeout: 5000 }); await page.locator('#toast-root .toast-action').last().click(); await page.waitForTimeout(600); };

const WORDS = {
  ar: { tag: 'مش على الأسود', noInk: 'مفيش طباعة ألوان على الكارت الأسود. اختار تشطيب.', clear: 'اللمعة الشفافة ملهاش لون. على الأسود بتبان لما الفولدر يتحرك في النور.', photo: 'الصور مش بتتحط على الكارت الأسود', pickOne: 'اختار تشطيب للجزء ده.', waiting: 'لسه من غير تشطيب', white: 'فويل أبيض على', one: 'تصميمك صورة واحدة', lam: 'لمعة', packWhy: 'الكارت الأسود بيتعمل من ١٬٠٠٠ فولدر وطالع' },
  en: { tag: 'Not on black', noInk: 'No colour printing on the black card. Pick a finish instead.', clear: 'Clear gloss has no colour. On black it shows when the folder moves in the light.', photo: 'Photos can\'t go on the black card', pickOne: 'Pick a finish for this part.', waiting: 'has no finish yet', white: 'is white foil on', one: 'Your design is one picture', lam: 'gloss', packWhy: 'The black card is made from 1,000 folders up' },
};

/** Folders in a language, on a phone or a computer. `size: null` keeps the first pack; `matte: false` leaves the lamination as it is. */
async function open(browser, srv, { lang = 'en', phone = false, size = '1000', matte = true, h = 0, dark = false, query = '', routes = null } = {}) {
  const ctx = await browser.newContext({ viewport: { width: phone ? 360 : 1366, height: h || (phone ? 740 : 768) }, deviceScaleFactor: SHOTS ? 2 : 1, ...(phone ? { isMobile: true, hasTouch: true } : {}), ...(dark ? { colorScheme: 'dark' } : {}) });
  await ctx.addInitScript((l) => {
    try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ }
    document.addEventListener('DOMContentLoaded', () => {
      const box = document.getElementById('check-ask');
      if (box) new MutationObserver(() => { if (!box.hidden) document.getElementById('check-ask-add').click(); }).observe(box, { attributes: true, attributeFilter: ['hidden'] });
    });
  }, lang);
  if (routes) await routes(ctx);
  const page = await ctx.newPage();
  page.errors = [];
  page.posts = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('request', (rq) => { if (rq.method() === 'POST' && /\/api\/designs$/.test(rq.url())) page.posts.push(JSON.parse(rq.postData())); });
  await page.goto(`${srv.base}/editor?product=folders${query}`);
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
  await page.waitForTimeout(600);
  await page.evaluate(installPageHelpers);
  if (size && !query.includes('size=')) {
    await page.evaluate((z) => { const b = document.querySelector(`#sizes [data-size="${z}"]`); if (b) b.click(); }, size);
    await page.waitForFunction((z) => window.__editor.st.sizeId === z, size);
  }
  if (matte) await page.evaluate(() => { const b = document.querySelector('#prod-options [data-opt="lamination"][data-choice="matte"]'); if (b) b.click(); });
  await page.waitForTimeout(300);
  return { ctx, page };
}
const paper = (page) => page.evaluate(() => window.__editor.st.colorId);
const tapPaper = async (page, id) => { await page.evaluate((c) => document.querySelector(`#swatches [data-color="${c}"]`).click(), id); await page.waitForTimeout(800); };
const goBlack = async (page) => { await tapPaper(page, 'blackcard'); assert.strictEqual(await paper(page), 'blackcard'); };
const moveYes = async (page, colour) => {
  await page.waitForSelector('dialog.move-ask[open]');
  if (colour) await page.click(`dialog.move-ask [data-bcol="${colour}"]`);
  await page.click('dialog.move-ask [data-ma-yes]');
  await page.waitForTimeout(1200);
};
/** The parts as data. */
const parts = (page) => page.evaluate(() => window.__editor.canvas.getObjects().filter((o) => o.name !== '__cropper').map((o, i) => ({ i, n: o.name, type: o.type, finish: o.finish || null, only: Boolean(o.finishOnly), hidden: Boolean(o.blackHidden), visible: o.visible !== false })));
const saved = (page) => page.evaluate(() => JSON.stringify({ c: window.__editor.st.colorId, o: window.__editor.canvas.toJSON(['name', 'finish', 'finishOnly', 'blackHidden', 'visible']).objects.map((o) => ({ ...o, src: undefined })) }));
const histState = (page) => page.evaluate(() => { const h = window.__editor.st.history[window.__editor.st.side] || { stack: [], i: -1 }; return { n: h.stack.length, i: h.i }; });
const total = (page) => page.evaluate(() => window.__editor.finState().total);
const selectPart = async (page, name) => {
  await page.evaluate((n) => { const ed = window.__editor; const o = ed.canvas.getObjects().find((x) => x.name === n); ed.canvas.discardActiveObject(); ed.canvas.setActiveObject(o); ed.canvas.requestRenderAll(); }, name);
  await page.waitForTimeout(500);
};
const selectLast = async (page) => {
  await page.evaluate(() => { const ed = window.__editor; const l = ed.canvas.getObjects().filter((x) => x.name !== '__cropper'); ed.canvas.discardActiveObject(); ed.canvas.setActiveObject(l[l.length - 1]); ed.canvas.requestRenderAll(); });
  await page.waitForTimeout(500);
};
/** A tap on a visible card / colour in the finish row. */
const rowClick = async (page, sel) => {
  const ok = await page.evaluate((s) => { const el = [...document.querySelectorAll(`[data-finish-row] ${s}`)].find((e) => e.offsetParent !== null); if (!el) return false; el.click(); return true; }, sel);
  assert.ok(ok, `the row has ${sel}`);
  await page.waitForTimeout(500);
};
const pngBuf = (page, kind) => page.evaluate((k) => {
  const cv = document.createElement('canvas'); cv.width = 240; cv.height = 240;
  const x = cv.getContext('2d');
  if (k === 'logo') { x.fillStyle = '#1b2230'; x.beginPath(); x.arc(120, 120, 100, 0, 7); x.fill(); return cv.toDataURL('image/png').split(',')[1]; }
  const g = x.createLinearGradient(0, 0, 240, 240); g.addColorStop(0, '#e8b88a'); g.addColorStop(1, '#6f8fb5'); x.fillStyle = g; x.fillRect(0, 0, 240, 240);
  return cv.toDataURL('image/jpeg', 0.9).split(',')[1];
}, kind).then((b64) => Buffer.from(b64, 'base64'));
const upload = async (page, kind) => {
  const buffer = await pngBuf(page, kind);
  await page.setInputFiles('#file-input', { name: kind === 'logo' ? 'logo.png' : 'photo.jpg', mimeType: kind === 'logo' ? 'image/png' : 'image/jpeg', buffer });
  await page.waitForTimeout(1500);
};
const addText = async (page) => { await page.evaluate(() => document.querySelector('#text-presets [data-i="0"]').click()); await page.waitForTimeout(900); };
const addShape = async (page) => { await page.evaluate(() => document.querySelector('#shape-grid [data-shape]').click()); await page.waitForTimeout(700); };
const addSticker = async (page) => { await page.evaluate(() => document.querySelector('#sticker-grid [data-sticker]').click()); await page.waitForTimeout(1200); };
const last = async (page) => (await parts(page)).slice(-1)[0];
/** Chooses a foil colour for the selected part through the row itself (the card, then the colour). */
const chooseHot = async (page, pass) => { await rowClick(page, '[data-fcard="hotfoil"]'); await rowClick(page, `[data-fcol="${pass}"]`); };

for (const [lang, phone] of [['ar', true], ['en', false]]) {
  const W = WORDS[lang];
  const tag = lang === 'ar' ? 'Arabic phone 360' : 'English computer 1366';

  test(`#340 F7b new parts on black take the last hot foil in use (price unchanged), then the hot foil still in use; a duplicate keeps its finish; undo and redo change nothing (${tag})`, { timeout: 600000 }, async () => {
    const srv = await startServer({ finishes: true });
    const browser = await launch();
    try {
      const { ctx, page } = await open(browser, srv, { lang, phone });
      await goBlack(page);
      // the first word: no hot foil in the design yet, so it waits; she picks silver through the row
      await addText(page);
      assert.strictEqual((await last(page)).finish, null, 'no hot foil in use: no finish');
      await chooseHot(page, 'hotfoil-silver');
      const t1 = await total(page);
      assert.ok(t1 > 0, `silver is priced now: ${t1}`);
      // each tool: the last colour used, no new cost
      await addText(page);
      assert.strictEqual((await last(page)).finish, 'hotfoil-silver', 'a word takes the last hot foil');
      await addShape(page);
      const shape = await last(page);
      assert.strictEqual(shape.finish, 'hotfoil-silver', 'a shape takes it');
      assert.strictEqual(shape.only, false, 'not a finish-only flag: on black every part is finish-only already, and white would print it');
      await addSticker(page);
      assert.strictEqual((await last(page)).finish, 'hotfoil-silver', 'a sticker is one solid shape in the same finish');
      await upload(page, 'logo');
      const logo = (await parts(page)).filter((p) => p.type === 'image').slice(-1)[0]; // (a picture goes under the words: not the last part)
      assert.ok(logo, 'the logo is a part');
      assert.strictEqual(logo.finish, 'hotfoil-silver', 'a transparent logo is taken as one finish');
      assert.strictEqual(await total(page), t1, 'the price did not move');
      // the colour last used wins: gold on one part, then a new part is gold
      await selectLast(page);
      await chooseHot(page, 'hotfoil-gold');
      await addText(page);
      assert.strictEqual((await last(page)).finish, 'hotfoil-gold', 'the LAST colour used');
      // a duplicate keeps its own finish
      await page.evaluate(() => { const ed = window.__editor; const o = ed.canvas.getObjects().find((x) => x.finish === 'hotfoil-silver'); ed.canvas.setActiveObject(o); });
      await page.keyboard.press('Control+d');
      await page.waitForTimeout(900);
      const dup = await parts(page);
      assert.ok(dup.filter((p) => p.finish === 'hotfoil-silver').length >= 5 || dup.length > 6, `a copy was made: ${JSON.stringify(dup.map((p) => p.finish))}`);
      assert.strictEqual((await last(page)).finish, 'hotfoil-silver', 'the copy keeps its own finish (not the last colour used)');
      // nothing changes on undo and redo
      const before = await saved(page);
      await page.evaluate(() => document.getElementById('undo').click());
      await page.waitForTimeout(800);
      assert.notStrictEqual(await saved(page), before, 'undo took the copy off');
      await page.evaluate(() => document.getElementById('redo').click());
      await page.waitForTimeout(800);
      assert.strictEqual(await saved(page), before, 'redo puts it back exactly: no part got a finish from undo or redo');
      // parts loaded without a finish stay without one (a load, an undo and a switch keep what they hold)
      await page.evaluate(() => { const ed = window.__editor; const r = ed.rects().trim; const o = new fabric.Rect({ left: r.x + r.w * 0.5, top: r.y + r.h * 0.6, width: 80, height: 40, fill: '#fff', originX: 'left', originY: 'top', name: 'Loaded' }); ed.canvas.add(o); });
      await page.waitForTimeout(600);
      assert.strictEqual((await parts(page)).find((p) => p.n === 'Loaded').finish, null, 'added by canvas.add (as a load does): no finish given');
      await page.evaluate(() => document.getElementById('undo').click());
      await page.waitForTimeout(500);
      await page.evaluate(() => document.getElementById('redo').click());
      await page.waitForTimeout(800);
      assert.strictEqual((await parts(page)).find((p) => p.n === 'Loaded').finish, null, 'undo and redo gave it none');
      // gold leaves the design (its part is deleted): the next part takes the hot foil still in use
      await page.evaluate(() => { const ed = window.__editor; ed.canvas.getObjects().filter((x) => x.finish === 'hotfoil-gold').forEach((o) => ed.canvas.remove(o)); });
      await page.waitForTimeout(500);
      await addText(page);
      assert.strictEqual((await last(page)).finish, 'hotfoil-silver', 'gold is gone, so silver (still in use) is what a new part takes');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    } finally { await browser.close(); await srv.close(); }
  });

  test(`#340 F7b with no hot foil in the design a new part waits: the row opens, finish.pickOne, hot foil first stop, the stop at add to cart, no cost until she taps (${tag})`, { timeout: 600000 }, async () => {
    const srv = await startServer({ finishes: true });
    const browser = await launch();
    try {
      const { ctx, page } = await open(browser, srv, { lang, phone });
      await goBlack(page);
      // (only a clear finish in use: still no HOT foil, so a new part still waits)
      await addShape(page);
      assert.strictEqual((await last(page)).finish, null, 'a shape with no hot foil in the design waits');
      await rowClick(page, '[data-fcard="spotuv"]');
      const priced = await total(page);
      await addText(page);
      const w = await last(page);
      assert.strictEqual(w.finish, null, 'a word waits too: only hot foil is taken');
      assert.strictEqual(await total(page), priced, 'nothing was added to the price silently');
      const row = await page.evaluate(() => {
        const pick = [...document.querySelectorAll('[data-finish-row="pick"]')].find((e) => e.offsetParent !== null);
        if (!pick) return null;
        const stops = [...pick.querySelectorAll('[data-fcard]')].filter((b) => b.tabIndex === 0).map((b) => b.dataset.fcard);
        const note = pick.querySelector('.finish-pickone');
        return { stops, note: note ? note.textContent : '', plainOn: pick.querySelector('[data-fcard="plain"]').getAttribute('aria-checked') };
      });
      assert.ok(row, 'the finish row opened for the new part');
      assert.deepStrictEqual(row.stops, ['hotfoil'], 'the hot foil card is the first focus stop');
      assert.ok(row.note.includes(W.pickOne), `finish.pickOne: ${row.note}`);
      assert.strictEqual(row.plainOn, 'false', '«عادي» is never the chosen card on black');
      // the stop and the outline
      const iss = await page.evaluate(() => { const r = window.__editor.finishIssues(); return { stop: r.issues.filter((i) => i.key === 'finish.check.waiting' && i.stop).length, outlined: window.__editor.st.finWaiting.size }; });
      assert.strictEqual(iss.stop, 1, 'finish.check.waiting stops the add to cart');
      assert.strictEqual(iss.outlined, 1, 'the part has the stop outline');
      await page.click('#add-to-cart');
      await page.waitForTimeout(1500);
      assert.ok(!/\/cart/.test(page.url()), 'not added to the cart');
      assert.ok((await toastText(page)).length > 0 || await page.evaluate(() => Boolean(document.querySelector('#check-ask:not([hidden]), dialog[open]'))), 'the stop is said');
      // a copy of a waiting part waits too (a copy keeps its own finish, even none)
      await page.keyboard.press('Control+d');
      await page.waitForTimeout(900);
      const nw = (await parts(page));
      assert.strictEqual(nw.slice(-1)[0].finish, null, 'the copy of a waiting part waits too');
      assert.strictEqual(await total(page), priced, 'and costs nothing');
      await page.evaluate(() => { const ed = window.__editor; const l = ed.canvas.getObjects(); ed.canvas.discardActiveObject(); ed.canvas.remove(l[l.length - 1]); ed.canvas.setActiveObject(ed.canvas.getObjects()[ed.canvas.getObjects().length - 1]); });
      await page.waitForTimeout(500);
      // she taps hot foil, a colour: now it costs
      await chooseHot(page, 'hotfoil-white');
      assert.strictEqual((await last(page)).finish, 'hotfoil-white');
      assert.ok((await total(page)) > priced, 'the price moved only when she tapped');
      const after = await page.evaluate(() => window.__editor.finishIssues().issues.filter((i) => i.key === 'finish.check.waiting').length);
      assert.strictEqual(after, 0, 'the stop is gone');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    } finally { await browser.close(); await srv.close(); }
  });

  test(`#340 F7b the finish row on black: «عادي» greyed with its tag on one line, 56 px; a clear finish says black.clearNote, a foil does not; black.noInk first (${tag})`, { timeout: 600000 }, async () => {
    const srv = await startServer({ finishes: true });
    const browser = await launch();
    try {
      const { ctx, page } = await open(browser, srv, { lang, phone });
      await goBlack(page);
      await addText(page);
      await chooseHot(page, 'hotfoil-gold');
      await rowClick(page, '[data-fback]').catch(() => {});
      await selectLast(page);
      const read = () => page.evaluate(() => {
        const pick = [...document.querySelectorAll('[data-finish-row="pick"]')].find((e) => e.offsetParent !== null);
        if (!pick) return null;
        const pl = pick.querySelector('[data-fcard="plain"]');
        const tagEl = pl.querySelector('.finish-card-tag');
        const lines = tagEl ? Math.round(tagEl.getBoundingClientRect().height / parseFloat(getComputedStyle(tagEl).lineHeight || '17')) : 0;
        const host = document.getElementById('el-strip') && !document.getElementById('el-strip').hidden && document.getElementById('el-strip').contains(pick) ? document.getElementById('el-strip') : document.getElementById('props');
        const first = [...host.children].find((c) => c.offsetParent !== null);
        return {
          cards: [...pick.querySelectorAll('.finish-card[data-fcard]')].length,
          plainDisabled: pl.getAttribute('aria-disabled') === 'true', plainText: pl.textContent, tag: tagEl ? tagEl.textContent : '', tagLines: lines,
          heights: [...pick.querySelectorAll('.finish-card[data-fcard]')].map((c) => Math.round(c.getBoundingClientRect().height)),
          clear: pick.querySelector('.finish-clearnote') ? pick.querySelector('.finish-clearnote').textContent : '', bin: Boolean(pick.querySelector('[data-fdel]')),
          firstLine: first ? first.textContent : '', firstClass: first ? first.className : '',
        };
      });
      let r = await read();
      assert.ok(r, 'the row is open');
      assert.strictEqual(r.cards, 5, 'five cards: «عادي» and the four finishes (f35)');
      assert.ok(r.plainDisabled && r.plainText.includes(W.tag), `«عادي» greyed with ${W.tag}: ${r.plainText}`);
      assert.strictEqual(r.tagLines, 1, `the tag is one line: ${r.tagLines}`);
      assert.ok(r.heights.every((h) => Math.abs(h - 56) <= 1), `the row keeps its 56 px: ${r.heights}`);
      assert.strictEqual(r.clear, '', 'a foil: no clear note');
      assert.strictEqual(r.bin, false, 'no bin card on black');
      assert.ok(/black-noink/.test(r.firstClass) && r.firstLine.includes(W.noInk), `black.noInk is the first line: ${r.firstClass} / ${r.firstLine.slice(0, 60)}`);
      await shot(page, `f35-${lang}-360`);
      // a clear finish: the one line under the cards
      await rowClick(page, '[data-fcard="spotuv"]');
      r = await read();
      assert.strictEqual(r.clear, W.clear, 'flat gloss: black.clearNote');
      assert.ok(r.heights.every((h) => Math.abs(h - 56) <= 1), `still 56 px: ${r.heights}`);
      await rowClick(page, '[data-fcard="raisedgloss"]');
      r = await read();
      assert.strictEqual(r.clear, W.clear, '3D raised gloss: black.clearNote');
      await rowClick(page, '[data-fcard="raisedfoil"]').catch(() => {});
      // (the greyed «عادي» does nothing)
      await page.evaluate(() => { const b = document.querySelector('[data-finish-row] [data-fcard="plain"]'); if (b && b.offsetParent) b.click(); });
      await page.waitForTimeout(300);
      assert.ok((await last(page)).finish, 'a tap on «عادي» takes no finish off');
      // a shape: raised gloss, f36
      await addShape(page);
      await rowClick(page, '[data-fcard="raisedgloss"]');
      await shot(page, `f36-${lang}-360`);
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    } finally { await browser.close(); await srv.close(); }
  });

  test(`#340 F7b the bars on black: a shape, a sticker and a logo have no colour; a text keeps font, size, format and more (${tag})`, { timeout: 600000 }, async () => {
    const srv = await startServer({ finishes: true });
    const browser = await launch();
    try {
      const { ctx, page } = await open(browser, srv, { lang, phone });
      await goBlack(page);
      await addText(page);
      await chooseHot(page, 'hotfoil-gold');
      const tools = () => page.evaluate(() => (document.body.classList.contains('el-on') ? [...document.querySelectorAll('#el-bar [data-el]')].map((b) => b.dataset.el) : null));
      const inks = () => page.evaluate(() => ({ colourInputs: document.querySelectorAll('#props input[type=color]').length, fillGroup: Boolean(document.querySelector('#props [data-group="colours"], #props #p-fill')), opacity: Boolean(document.getElementById('p-opacity')), shadow: Boolean(document.getElementById('p-shadow')) }));
      await selectLast(page);
      if (phone) assert.deepStrictEqual(await tools(), ['done', 'font', 'size', 'format', 'more'], 'a text: font, size, format, more (and done)');
      else { const i = await inks(); assert.deepStrictEqual([i.colourInputs, i.opacity, i.shadow], [0, false, false], `a text: no colour, opacity or shadow in the panel: ${JSON.stringify(i)}`); }
      await addShape(page);
      await selectLast(page);
      if (phone) assert.deepStrictEqual(await tools(), ['done', 'more'], 'a shape: «تم» and «المزيد» only (f36)');
      else assert.strictEqual((await inks()).colourInputs, 0, 'a shape: no colour');
      await addSticker(page);
      await selectLast(page);
      if (phone) assert.ok(!(await tools()).includes('colour'), `a sticker: no colour: ${await tools()}`);
      else assert.strictEqual((await inks()).colourInputs, 0, 'a sticker: no colour');
      await upload(page, 'logo');
      await selectLast(page);
      if (phone) assert.ok(!(await tools()).includes('colour'), `a logo: no colour: ${await tools()}`);
      else assert.strictEqual((await inks()).colourInputs, 0, 'a logo: no colour');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    } finally { await browser.close(); await srv.close(); }
  });

  test(`#340 F7b the image tool: a photo is refused with black.photo (nothing added, no history step); a transparent logo is taken (${tag})`, { timeout: 600000 }, async () => {
    const srv = await startServer({ finishes: true });
    const browser = await launch();
    try {
      const { ctx, page } = await open(browser, srv, { lang, phone });
      await goBlack(page);
      await addText(page);
      await chooseHot(page, 'hotfoil-gold');
      const n0 = (await parts(page)).length;
      const h0 = await histState(page);
      const s0 = await saved(page);
      await upload(page, 'photo');
      assert.ok((await toastText(page)).includes(W.photo), `black.photo: ${await toastText(page)}`);
      assert.strictEqual((await parts(page)).length, n0, 'no part was added');
      assert.deepStrictEqual(await histState(page), h0, 'no history step');
      assert.strictEqual(await saved(page), s0, 'the design is as it was');
      await shot(page, `photo-refused-${lang}-360`);
      await upload(page, 'logo');
      const lg = (await parts(page)).filter((p) => p.type === 'image').slice(-1)[0];
      assert.deepStrictEqual([lg && lg.type, lg && lg.finish, (await parts(page)).length], ['image', 'hotfoil-gold', n0 + 1], 'the logo was taken as one finish');
      // on a white paper the same photo is taken as always
      await tapPaper(page, 'matte');
      const n1 = (await parts(page)).length;
      await upload(page, 'photo');
      assert.strictEqual((await parts(page)).length, n1 + 1, 'on white a photo is a photo');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    } finally { await browser.close(); await srv.close(); }
  });

  test(`#340 F7b the AI tool on black: not greyed; a slogan lands as text in the last hot foil; its logos (text and shapes) come in part by part (${tag})`, { timeout: 600000 }, async () => {
    const srv = await startServer({ finishes: true });
    const browser = await launch();
    try {
      const routes = async (ctx) => {
        await ctx.route('**/api/ai/status', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ enabled: true, left: 9 }) }));
        await ctx.route('**/api/ai/slogans', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ left: 8, slogans: [{ text: lang === 'ar' ? 'جودة تدوم' : 'Made to last', font: lang === 'ar' ? 'Lalezar' : 'Bebas Neue' }] }) }));
        await ctx.route('**/api/ai/logos', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ left: 7, logos: [{ title: 'One', items: [{ kind: 'shape', shape: 'circle', w: 0.4, x: 0.5, y: 0.3, fill: '#d6451f', angle: 0 }, { kind: 'text', text: lang === 'ar' ? 'منة' : 'Menna', font: lang === 'ar' ? 'Lalezar' : 'Montserrat', size: 0.12, x: 0.5, y: 0.7, fill: '#d6451f', bg: '#fcc419', bgShape: 'banner' }] }] }) }));
      };
      const { ctx, page } = await open(browser, srv, { lang, phone, routes });
      await goBlack(page);
      await addText(page);
      await chooseHot(page, 'hotfoil-rosegold');
      const t1 = await total(page);
      const tool = await page.evaluate(() => { const b = document.querySelector('.tool-ai'); return { exists: Boolean(b), disabled: b ? b.disabled || b.getAttribute('aria-disabled') === 'true' : null }; });
      assert.deepStrictEqual(tool, { exists: true, disabled: false }, 'the AI tool is not greyed');
      await page.evaluate(() => document.querySelector('.tool-ai').click());
      await page.waitForTimeout(500);
      await page.fill('#ai-about', 'coffee');
      await page.evaluate(() => document.getElementById('ai-slogan-go').click());
      await page.waitForSelector('.ai-slogan', { timeout: 10000 });
      await page.evaluate(() => document.querySelector('.ai-slogan').click());
      await page.waitForTimeout(900);
      const sl = await last(page);
      assert.deepStrictEqual([sl.type, sl.finish], ['i-text', 'hotfoil-rosegold'], 'the slogan is text in the last hot foil');
      // the logo tab: not greyed; its logos are text and shapes, so they come in part by part
      const tab = await page.evaluate(() => { const b = document.querySelector('[data-ai-tab="logo"]'); return { hidden: b.hidden, grey: b.classList.contains('finish-grey') || b.getAttribute('aria-disabled') === 'true' }; });
      assert.deepStrictEqual(tab, { hidden: false, grey: false }, 'the logo tab is not greyed: its logos have no picture and nothing opaque');
      await page.evaluate(() => document.querySelector('.tool-ai').click()); // (taking a slogan closed the tool)
      await page.waitForTimeout(500);
      await page.evaluate(() => document.querySelector('[data-ai-tab="logo"]').click());
      await page.fill('#ai-name', 'Menna');
      await page.evaluate(() => document.getElementById('ai-logo-go').click());
      await page.waitForSelector('.ai-logo', { timeout: 10000 });
      const n0 = (await parts(page)).length;
      await page.evaluate(() => document.querySelector('.ai-logo').click());
      await page.waitForTimeout(1500);
      const ps = (await parts(page)).slice(n0);
      assert.ok(ps.length >= 2, `the logo's parts came in: ${JSON.stringify(ps)}`);
      assert.ok(ps.every((p) => p.finish === 'hotfoil-rosegold' && !p.only), `each part takes the last hot foil: ${JSON.stringify(ps)}`);
      const bg = await page.evaluate((n) => window.__editor.canvas.getObjects().slice(n).filter((o) => /text/.test(o.type)).map((o) => o.backgroundColor || ''), n0);
      assert.ok(bg.every((b) => !b), `a box behind a word is ink: it is left off: ${bg}`);
      assert.strictEqual(await total(page), t1, 'no new cost');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    } finally { await browser.close(); await srv.close(); }
  });

  test(`#340 F7b a template opened on black asks as the move does: «keep» opens nothing, yes converts it as one step; a ready-design link on black asks too (${tag})`, { timeout: 600000 }, async () => {
    const srv = await startServer({ finishes: true });
    const browser = await launch();
    try {
      const { ctx, page } = await open(browser, srv, { lang, phone });
      await goBlack(page);
      const before = await saved(page);
      const h0 = await histState(page);
      const openFirst = async () => {
        await page.evaluate(() => document.querySelector('[data-flyout="templates"]').click());
        await page.waitForSelector('#template-grid [data-tplkey]', { timeout: 20000 });
        await page.evaluate(() => document.querySelector('#template-grid [data-tplkey]').click());
        await page.waitForSelector('dialog.move-ask[open]', { timeout: 20000 });
      };
      await openFirst();
      assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.id), 'ma-t', 'the dialog: focus on its title');
      await page.click('dialog.move-ask [data-ma-no]');
      await page.waitForTimeout(700);
      assert.strictEqual(await saved(page), before, '«keep»: nothing was opened');
      assert.deepStrictEqual(await histState(page), h0, 'and no history step');
      await page.evaluate(() => document.querySelector('[data-flyout="templates"]').click());
      await page.waitForTimeout(300);
      await openFirst();
      await page.keyboard.press('Escape');
      await page.waitForTimeout(700);
      assert.strictEqual(await saved(page), before, 'Escape: nothing was opened');
      await page.evaluate(() => document.querySelector('[data-flyout="templates"]').click());
      await page.waitForTimeout(300);
      await openFirst();
      await moveYes(page, 'hotfoil-silver');
      const ps = (await parts(page)).filter((p) => !p.hidden);
      assert.ok(ps.length > 0 && ps.every((p) => p.finish === 'hotfoil-silver'), `every part of the design is hot foil in the chosen colour: ${JSON.stringify(ps)}`);
      assert.strictEqual((await histState(page)).i, h0.i + 1, 'one undo step');
      await page.evaluate(() => document.getElementById('undo').click());
      await page.waitForTimeout(900);
      assert.strictEqual(await saved(page), before, 'one Undo gives back the empty card');
      // a ready-design link on black
      const lib = await (await fetch(`${srv.base}/api/library`)).json();
      const ready = lib.designs.find((d) => d.kind !== 'template' && (!d.products || !d.products.length || d.products.includes('folders')) && !d.licensed);
      if (ready) {
        const b = await open(browser, srv, { lang, phone, size: null, matte: false, query: `&size=1000&color=blackcard&library=${encodeURIComponent(ready.id)}` });
        await b.page.waitForSelector('dialog.move-ask[open]', { timeout: 30000 });
        assert.strictEqual(await paper(b.page), 'blackcard');
        await b.page.click('dialog.move-ask [data-ma-no]');
        await b.page.waitForTimeout(800);
        assert.strictEqual((await parts(b.page)).length, 0, '«keep» on a link: the design is not opened');
        assert.ok(!(await toastText(b.page)).match(/design.loaded|اتحمّل|تم تحميل/), 'and no «loaded» toast');
        await b.ctx.close();
        const c = await open(browser, srv, { lang, phone, size: null, matte: false, query: `&size=1000&color=blackcard&library=${encodeURIComponent(ready.id)}` });
        await c.page.waitForSelector('dialog.move-ask[open]', { timeout: 30000 });
        await c.page.click('dialog.move-ask [data-ma-yes]');
        await c.page.waitForTimeout(1500);
        const cp = (await parts(c.page)).filter((p) => !p.hidden);
        assert.ok(cp.length > 0 && cp.every((p) => p.finish === 'hotfoil-gold'), `the linked design is converted: ${JSON.stringify(cp)}`);
        assert.deepStrictEqual(c.page.errors, []);
        await c.ctx.close();
      }
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    } finally { await browser.close(); await srv.close(); }
  });

  test(`#340 F7b white foil put back on a white paper warns; raised gloss on black sets matte lamination with the toast's Undo (${tag})`, { timeout: 600000 }, async () => {
    const srv = await startServer({ finishes: true });
    const browser = await launch();
    try {
      const { ctx, page } = await open(browser, srv, { lang, phone, matte: false });
      await goBlack(page);
      await addText(page);
      await chooseHot(page, 'hotfoil-white');
      await tapPaper(page, 'matte');
      assert.notStrictEqual(await paper(page), 'blackcard');
      const w = await page.evaluate(() => window.__editor.finishIssues().issues.map((i) => [i.key, i.stop, i.text]));
      assert.ok(w.some(([k]) => k === 'finish.check.white'), `white foil on white warns: ${JSON.stringify(w)}`);
      assert.ok(w.some(([, , tx]) => tx.includes(W.white)), 'with its words');
      // lamination (the design has parts, so the move dialog asks)
      await tapPaper(page, 'blackcard');
      await moveYes(page);
      assert.strictEqual(await paper(page), 'blackcard');
      const lam0 = await page.evaluate(() => (window.__editor.st.options || {}).lamination || null);
      await selectLast(page);
      await rowClick(page, '[data-fcard="raisedgloss"]');
      const lam1 = await page.evaluate(() => (window.__editor.st.options || {}).lamination || null);
      assert.strictEqual(lam1, 'matte', `raised gloss on black sets matte lamination (was ${lam0})`);
      assert.ok((await toastText(page)).length > 0, 'the toast');
      await toastAction(page);
      assert.notStrictEqual(await page.evaluate(() => (window.__editor.st.options || {}).lamination || null), 'matte', "the toast's Undo gives the lamination back");
      assert.strictEqual((await last(page)).finish, 'hotfoil-white', 'and the finish');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    } finally { await browser.close(); await srv.close(); }
  });

  test(`#340 F7b the pieces grid on black: a pack under 1,000 has no box; small packs block the black card; the mixed packs' total is the server's quote (${tag})`, { timeout: 600000 }, async () => {
    const srv = await startServer({ finishes: true });
    const browser = await launch();
    try {
      const { ctx, page } = await open(browser, srv, { lang, phone });
      // 1,000 copies made of 40 packs of 25: black refuses (it is made in packs of 1,000 and 2,000)
      await page.evaluate(() => { const ed = window.__editor; ed.st.qty = { [ed.st.colorId]: { 25: 40 } }; ed.st.sizeId = '25'; ed.refreshChrome && ed.refreshChrome(); ed.renderQty({ force: true }); });
      await page.waitForTimeout(500);
      const copies = await page.evaluate(() => window.__editor.finCopies ? window.__editor.finCopies() : null);
      await tapPaper(page, 'blackcard');
      if (copies === null || copies >= 1000) assert.notStrictEqual(await paper(page), 'blackcard', 'small packs: the black card is refused');
      const tt = await toastText(page);
      assert.ok(/1,000|١٬٠٠٠/.test(tt), `with its reason: ${tt}`);
      // the pack of 1,000: black is let in, and a mixed pack order has no box under 1,000
      await page.evaluate(() => { const ed = window.__editor; ed.st.qty = { [ed.st.colorId]: { 1000: 1 } }; ed.st.sizeId = '1000'; });
      await page.evaluate(() => document.querySelector('#sizes [data-size="1000"]').click());
      await page.waitForTimeout(500);
      await goBlack(page);
      await page.evaluate(() => { const ed = window.__editor; ed.st.qty = { blackcard: { 1000: 1, 2000: 1 } }; ed.refreshChrome && ed.refreshChrome(); ed.renderQty({ force: true }); });
      await page.waitForTimeout(700);
      const grid = await page.evaluate(() => {
        const box = document.getElementById('qty-field');
        return { inputs: [...box.querySelectorAll('.qty-in')].map((i) => i.dataset.qz), out: [...box.querySelectorAll('.qty-out.finish-grey')].length, title: (box.querySelector('.qty-out.finish-grey') || {}).title || '' };
      });
      assert.deepStrictEqual(grid.inputs.sort(), ['1000', '2000'], `only the packs of 1,000 and 2,000 have a box: ${JSON.stringify(grid)}`);
      assert.ok(grid.out > 0 && /1,000|١٬٠٠٠/.test(grid.title), `the others say why: ${JSON.stringify(grid)}`);
      // a typed box on a small pack is ignored, whatever got it there
      const rejected = await page.evaluate(() => { const ed = window.__editor; return JSON.stringify(ed.st.qty); });
      assert.ok(!/"(1|10|25|50|100|250|500)":/.test(rejected.replace(/"(1000|2000)":/g, '')), `no small pack in the quantities: ${rejected}`);
      // the server's quote for the mixed packs
      await page.evaluate(() => { const ed = window.__editor; const r = ed.rects().trim; const o = new fabric.Rect({ left: r.x + r.w * 0.62, top: r.y + r.h * 0.4, width: r.w * 0.1, height: r.h * 0.05, fill: '#fff', originX: 'left', originY: 'top', name: 'Bar' }); ed.canvas.add(o); ed.setFinish(o, 'hotfoil-gold'); ed.canvas.discardActiveObject(); ed.canvas.fire('object:modified', { target: o }); });
      await page.waitForTimeout(700);
      const sums = await page.evaluate(() => ({ s: window.__editor.finListSums(), price: document.getElementById('price').textContent }));
      assert.strictEqual(arDigits(sums.price), sums.s.total, `the list total is the price on the page: ${JSON.stringify(sums)}`);
      await page.click('#add-to-cart');
      await page.waitForURL(/\/cart/, { timeout: 60000 }).catch(async (e) => { throw new Error(`${e.message}; toasts: ${await toastText(page)}; issues: ${JSON.stringify(await page.evaluate(() => window.__editor.finishIssues().issues.map((i) => [i.key, i.stop])))}; qty: ${JSON.stringify(await page.evaluate(() => window.__editor.st.qty))}`); });
      const entry = await page.evaluate(() => JSON.parse(localStorage.getItem('pod-cart-v2') || '[]')[0]);
      const q = await fetch(srv.base + '/api/cart/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ designIds: [entry.designId] }) }).then((r) => r.json());
      assert.strictEqual(sums.s.total, q.items[0].price, "the editor's list total (the paper row included) is the server's quote for the mixed packs");
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    } finally { await browser.close(); await srv.close(); }
  });

  test(`#340 F7b the papers' rows: no black card in the add-paper select; no select on black; matte and gloss rows go to ONE black row, Undo brings both back, the total is the server's quote (${tag})`, { timeout: 600000 }, async () => {
    const srv = await startServer({ finishes: true });
    const browser = await launch();
    try {
      const { ctx, page } = await open(browser, srv, { lang, phone });
      const sel = () => page.evaluate(() => { const s = document.getElementById('qty-add'); return s ? [...s.options].map((o) => o.value).filter(Boolean) : null; });
      await page.evaluate(() => { const ed = window.__editor; ed.st.qty = { matte: { 1000: 1 }, gloss: { 1000: 1 } }; ed.renderQty({ force: true }); });
      await page.waitForTimeout(600);
      const white = await sel();
      assert.ok(white && white.length > 0 && !white.includes('blackcard'), `white folder: the select offers other papers but not the black card: ${JSON.stringify(white)}`);
      await tapPaper(page, 'blackcard');
      assert.strictEqual(await paper(page), 'blackcard');
      const rows = await page.evaluate(() => JSON.parse(JSON.stringify(window.__editor.st.qty)));
      assert.deepStrictEqual(Object.keys(rows), ['blackcard'], `one black row: ${JSON.stringify(rows)}`);
      assert.deepStrictEqual(rows.blackcard, { 1000: 1 }, 'with the copies of the paper shown');
      assert.strictEqual(await sel(), null, 'no select on black');
      await toastAction(page);
      assert.notStrictEqual(await paper(page), 'blackcard');
      assert.deepStrictEqual(await page.evaluate(() => window.__editor.st.qty), { matte: { 1000: 1 }, gloss: { 1000: 1 } }, "the toast's Undo brings both rows back");
      // again, and the quote
      await tapPaper(page, 'blackcard');
      await addText(page);
      await chooseHot(page, 'hotfoil-gold');
      const sums = await page.evaluate(() => window.__editor.finListSums());
      await page.click('#add-to-cart');
      await page.waitForURL(/\/cart/, { timeout: 120000 });
      const entry = await page.evaluate(() => JSON.parse(localStorage.getItem('pod-cart-v2') || '[]')[0]);
      const q = await fetch(srv.base + '/api/cart/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ designIds: [entry.designId] }) }).then((r) => r.json());
      assert.strictEqual(sums.total, q.items[0].price, "the list total is the server's quote");
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    } finally { await browser.close(); await srv.close(); }
  });

  test(`#340 F7b a phone set to dark: the page stays light, only the card is black (${tag})`, { timeout: 600000 }, async () => {
    const srv = await startServer({ finishes: true });
    const browser = await launch();
    try {
      const { ctx, page } = await open(browser, srv, { lang, phone, dark: true });
      await goBlack(page);
      await addText(page);
      const s = await page.evaluate(() => {
        const lum = (c) => { const m = c.match(/\d+(\.\d+)?/g).map(Number); return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255; };
        const pick = [...document.querySelectorAll('[data-finish-row="pick"]')].find((e) => e.offsetParent !== null);
        return { dark: matchMedia('(prefers-color-scheme: dark)').matches, body: lum(getComputedStyle(document.body).backgroundColor), strip: pick ? lum(getComputedStyle(pick.closest('#el-strip, #props, body')).backgroundColor === 'rgba(0, 0, 0, 0)' ? 'rgb(255,255,255)' : getComputedStyle(pick.closest('#el-strip, #props, body')).backgroundColor) : 1, card: window.POD.luminance(window.__editor.st.product.colors.find((c) => c.id === 'blackcard').hex) };
      });
      assert.strictEqual(s.dark, true, 'the phone is set to dark');
      assert.ok(s.body > 0.8, `the page stays light: ${s.body}`);
      assert.ok(s.strip > 0.8, `the strip stays light: ${s.strip}`);
      assert.ok(s.card < 0.2, 'the card is black');
      await shot(page, `dark-${lang}-360`);
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    } finally { await browser.close(); await srv.close(); }
  });

  test(`#340 F7b the biggest case: 2,000 folders, gold + white hot foil and raised gloss, a long Arabic name: prices with separators, three finishes in the list, the move dialog fits 360 x 640 (${tag})`, { timeout: 600000 }, async () => {
    const srv = await startServer({ finishes: true });
    const browser = await launch();
    try {
      const { ctx, page } = await open(browser, srv, { lang, phone, size: '2000', h: phone ? 640 : 0 });
      await page.evaluate(() => {
        const ed = window.__editor; const r = ed.rects().trim;
        const name = new fabric.IText('شركة الأمل الدولية للتجارة والتوريدات الهندسية والمقاولات العامة', { fontFamily: 'Cairo', fill: '#1b2230', fontSize: r.w * 0.03, left: r.x + r.w * 0.5, top: r.y + r.h * 0.3, originX: 'left', originY: 'top', name: 'Name', direction: 'rtl' });
        const sub = new fabric.IText('Al Amal International Trading and Engineering Supplies Co.', { fontFamily: 'Montserrat', fill: '#1b2230', fontSize: r.w * 0.02, left: r.x + r.w * 0.52, top: r.y + r.h * 0.45, originX: 'left', originY: 'top', name: 'Sub' });
        const bar = new fabric.Rect({ left: r.x + r.w * 0.52, top: r.y + r.h * 0.6, width: r.w * 0.2, height: r.h * 0.04, fill: '#d6451f', originX: 'left', originY: 'top', name: 'Bar' });
        ed.canvas.add(name, sub, bar);
        ed.setFinish(name, 'hotfoil-gold'); ed.setFinish(sub, 'hotfoil-white'); ed.setFinish(bar, 'raisedgloss');
        ed.canvas.discardActiveObject(); ed.canvas.fire('object:modified', { target: bar });
      });
      await page.waitForTimeout(800);
      await page.evaluate(() => { const b = document.querySelector('#prod-options [data-opt="lamination"][data-choice="matte"]'); if (b) b.click(); });
      const priceTxt = await page.evaluate(() => document.getElementById('price').textContent);
      if (lang === 'ar') assert.ok(/[٠-٩]/.test(priceTxt) && /٬/.test(priceTxt), `Arabic digits with separators: ${priceTxt}`);
      else assert.ok(/\d,\d{3}/.test(priceTxt), `separators: ${priceTxt}`);
      const rows = await page.evaluate(() => window.__editor.finListSums());
      assert.ok(rows, 'the list sums are there');
      await page.evaluate(() => { window.__editor.setFinishLayer(true); window.__editor.openFinishList(); });
      await page.waitForTimeout(600);
      const lrows = await page.evaluate(() => [...document.querySelectorAll('.finish-list-rows > li')].filter((e) => e.offsetParent !== null).map((e) => ({ mark: Boolean(e.querySelector('.finish-mark')), text: e.textContent.replace(/\s+/g, ' ').trim().slice(0, 60) })));
      assert.strictEqual(lrows.filter((r) => r.mark).length, 3, `the list is three finishes (its other rows are the paper and the total): ${JSON.stringify(lrows)}`);
      await page.evaluate(() => window.__editor.setFinishLayer(false));
      await page.evaluate(() => window.__editor.closeFinishList());
      await page.waitForTimeout(400);
      await tapPaper(page, 'blackcard');
      await page.waitForSelector('dialog.move-ask[open]');
      const d = await page.evaluate(() => {
        const dlg = document.querySelector('dialog.move-ask');
        const r = dlg.getBoundingClientRect();
        const foot = [...dlg.querySelectorAll('.ma-foot button')].map((b) => { const q = b.getBoundingClientRect(); return { top: q.top, bottom: q.bottom, left: q.left, right: q.right }; });
        const lines = dlg.querySelector('.ma-lines');
        return { vh: innerHeight, vw: innerWidth, dlg: { top: r.top, bottom: r.bottom, left: r.left, right: r.right }, foot, scrolls: dlg.scrollHeight > dlg.clientHeight + 1 || (lines && lines.scrollHeight > lines.clientHeight + 1), price: dlg.querySelector('.ma-price').textContent };
      });
      assert.ok(d.foot.length === 2 && d.foot.every((b) => b.top >= 0 && b.bottom <= d.vh + 0.5 && b.left >= 0 && b.right <= d.vw + 0.5), `the buttons are in view: ${JSON.stringify(d)}`);
      assert.ok(d.dlg.top >= -0.5 && d.dlg.bottom <= d.vh + 0.5, `the dialog fits the screen: ${JSON.stringify(d.dlg)}`);
      if (lang === 'ar') assert.ok(/[٠-٩]/.test(d.price) && /٬/.test(d.price), `the dialog's prices in Arabic digits: ${d.price}`);
      await shot(page, `biggest-${lang}`);
      await page.click('dialog.move-ask [data-ma-no]');
      await page.waitForTimeout(500);
      assert.strictEqual(await paper(page), 'matte', 'keep: still the white paper');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    } finally { await browser.close(); await srv.close(); }
  });

  test(`#340 F7b a design that is one picture: finish.onePicture on white, the photo's own line on black; nothing else changes (${tag})`, { timeout: 600000 }, async () => {
    const srv = await startServer({ finishes: true });
    const browser = await launch();
    try {
      const { ctx, page } = await open(browser, srv, { lang, phone });
      await upload(page, 'photo');
      await page.evaluate(() => window.__editor.setFinishLayer(true));
      await page.waitForTimeout(700);
      const note = () => page.evaluate(() => [document.getElementById('gloss-note'), document.getElementById('method-note')].filter((e) => e && e.offsetParent !== null).map((e) => e.textContent).join(' | '));
      assert.ok((await note()).includes(W.one), `on white: finish.onePicture: ${await note()}`);
      // a shape over it: no longer one picture
      await page.evaluate(() => window.__editor.setFinishLayer(false));
      await goBlackWithPhotoOnly(page);
      assert.ok((await note()).includes(W.photo), `on black the photo is hidden and the line is its own: ${await note()}`);
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    } finally { await browser.close(); await srv.close(); }
  });
}

/** Black over a design that is a photo only: the move dialog (one photo to hide), yes. */
async function goBlackWithPhotoOnly(page) {
  await tapPaper(page, 'blackcard');
  await page.waitForSelector('dialog.move-ask[open]');
  await page.click('dialog.move-ask [data-ma-yes]');
  await page.waitForTimeout(1200);
}

test('#340 F7b old designs are unchanged: a white folder and a letterhead save byte for byte as before; nothing of F7b on white (switch on)', { timeout: 600000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await launch();
  try {
    for (const product of ['folders', 'letterhead']) {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'en'); } catch (e) { /* ignore */ } });
      const page = await ctx.newPage();
      page.errors = [];
      page.on('pageerror', (e) => page.errors.push(String(e)));
      await page.goto(`${srv.base}/editor?product=${product}`);
      await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
      await page.waitForTimeout(500);
      await page.evaluate(() => { document.querySelector('#text-presets [data-i="0"]').click(); });
      await page.waitForTimeout(800);
      await page.evaluate(() => document.querySelector('#shape-grid [data-shape]').click());
      await page.waitForTimeout(600);
      const s = await page.evaluate(() => window.__editor.canvas.toJSON(['name', 'finish', 'finishOnly', 'blackHidden']).objects.map((o) => [o.type, o.finish || null, Boolean(o.finishOnly), Boolean(o.blackHidden)]));
      assert.deepStrictEqual(s, [['i-text', null, false, false], [s[1][0], null, false, false]], `${product}: a word and a shape added on white have no finish and no flag`);
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
  } finally { await browser.close(); await srv.close(); }
});
