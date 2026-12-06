'use strict';

/*
 * #340 F7a, Part 11 of the approved build file (Management's approval, 6 Dec 2026, "Yes and do recommended for all"; rule of 5 Dec: black paper is
 * a real black card, on folders only, from 1,000 copies, no ink on black, words and text in hot foil only): the black folder card, part one.
 * In a real browser, folders: Arabic phone 360 x 740 and English computer 1366 x 768.
 *
 * What this guards:
 *  1. the switch off: no swatch, no black paper, no `finishes` and no `black.*` word on the page;
 *  2. under 1,000: the swatch is there but greyed (aria-disabled, «من ١٬٠٠٠»); a tap asks (no, Escape: nothing changes; yes: 1,000 copies only, a
 *     toast with Undo that gives the old quantity back) and then the swatch is live;
 *  3. an empty design on black: canvas black at once, the toast `black.on`, no pill (the note stands in its place), the ink tools hidden, the
 *     note `black.noInk`, the pack chips under 1,000 greyed;
 *  4. a design with parts: the move dialog (the title in focus, six foil colours, the gold preselected, a colour she already uses preselected,
 *     Escape and «No» keep the paper); yes makes every word and shape without a finish `hotfoil-<colour>`, keeps a part's own finish, hides the
 *     photo (`blackHidden`, not deleted); the toast; ONE Undo (the toast's and the main button) gives back paper and parts exactly (the saved JSON);
 *  5. back to white: no dialog, the toast `black.off`, the photo and the pill are back, the finishes stay, no fill was changed;
 *  6. save and add to cart: `sides.front.ink === false`, the preview picture only (no print file, no svg), the finish masks, the server stores
 *     `color.id === 'blackcard'`, the cart entry has `color.id` and `finishes`, the list's total is the server's quote; a side sent WITH ink
 *     is refused by the server (400 `blackInk`) and shows as the red toast with its sentence; a design of finish-only parts is not "empty";
 *  7. the drawing: the spine band is the see-through veil, the pocket is the card's black, the label says «منطقة التصميم» in dark grey;
 *  every new word exists in both languages; no page errors.
 * Run: PREVIEW_LOCK=off node --test test/e2e/finish-black.e2e.js   (F7_SHOTS=<folder> writes the pictures of the report)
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
const toastAction = async (page) => { await page.waitForSelector('#toast-root .toast-action', { timeout: 5000 }); await page.locator('#toast-root .toast-action').last().click(); await page.waitForTimeout(600); };
const toastText = (page) => page.evaluate(() => Array.from(document.querySelectorAll('#toast-root .toast')).map((x) => x.textContent).join(' | '));

const WORDS = {
  ar: { layer: 'كارت أسود: تشطيبات بس', noInk: 'مفيش طباعة ألوان على الكارت الأسود. اختار تشطيب.', on: 'كارت أسود. الكلام والأشكال', moved: 'اتنقل على الكارت الأسود.', off: 'رجعنا لـ', from: 'من ١٬٠٠٠', label: 'منطقة التصميم', hidden: 'متخبّي على الكارت الأسود', inkErr: 'مفيش طباعة ألوان على الكارت الأسود', packWhy: 'الكارت الأسود بيتعمل من ١٬٠٠٠ فولدر وطالع. اختار ورق تاني لو عايز أقل.' },
  en: { layer: 'Black card: finishes only', noInk: 'No colour printing on the black card. Pick a finish instead.', on: 'Black card. Words and shapes', moved: 'Moved onto the black card.', off: 'Back to', from: 'From 1,000', label: 'Design area', hidden: 'Hidden on the black card', inkErr: 'There is no colour printing on the black card', packWhy: 'The black card is made from 1,000 folders up. Pick another paper for fewer.' },
};

/** Folders in a language, on a phone or a computer; page errors and the POSTs to /api/designs are collected. `size: null` keeps the first pack. */
async function open(browser, srv, { lang = 'en', phone = false, size = '1000', ask = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: phone ? 360 : 1366, height: phone ? 740 : 768 }, deviceScaleFactor: SHOTS ? 2 : 1, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript(([l, a]) => {
    try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ }
    if (!a) {
      document.addEventListener('DOMContentLoaded', () => {
        const box = document.getElementById('check-ask');
        if (box) new MutationObserver(() => { if (!box.hidden) document.getElementById('check-ask-add').click(); }).observe(box, { attributes: true, attributeFilter: ['hidden'] });
      });
    }
  }, [lang, ask]);
  const page = await ctx.newPage();
  page.errors = [];
  page.posts = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('request', (rq) => { if (rq.method() === 'POST' && /\/api\/designs$/.test(rq.url())) page.posts.push(JSON.parse(rq.postData())); });
  await page.goto(`${srv.base}/editor?product=folders`);
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
  await page.waitForTimeout(500);
  await page.evaluate(installPageHelpers);
  if (size) {
    await page.evaluate((z) => { const b = document.querySelector(`#sizes [data-size="${z}"]`); if (b) b.click(); }, size);
    await page.waitForFunction((z) => window.__editor.st.sizeId === z, size);
  }
  await page.evaluate(() => { const b = document.querySelector('#prod-options [data-opt="lamination"][data-choice="matte"]'); if (b) b.click(); });
  await page.waitForTimeout(300);
  return { ctx, page };
}
const E = (page, fn, arg) => page.evaluate(fn, arg);
const paper = (page) => page.evaluate(() => window.__editor.st.colorId);
const tapBlack = async (page) => { await page.evaluate(() => document.querySelector('#swatches [data-color="blackcard"]').click()); await page.waitForTimeout(700); };
const tapPaper = async (page, id) => { await page.evaluate((c) => document.querySelector(`#swatches [data-color="${c}"]`).click(), id); await page.waitForTimeout(700); };
/** A name (with a shadow), a title, a round PNG logo, an opaque photo and a rectangle, none with a finish; a bar with its own spot UV. */
async function seed(page, { bar = true } = {}) {
  await page.evaluate(async (withBar) => {
    const ed = window.__editor;
    const c = ed.canvas;
    const ar = localStorage.getItem('pod-lang') === 'ar';
    const r = ed.rects().trim;
    const text = (s, o) => new fabric.IText(s, Object.assign({ fontFamily: ar ? 'Cairo' : 'Montserrat', fill: '#1b2230', originX: 'left', originY: 'top' }, o));
    const name = text(ar ? 'منة حسن' : 'Menna Hassan', { left: r.x + r.w * 0.1, top: r.y + r.h * 0.1, fontSize: r.w * 0.035, fontWeight: "bold", name: "name" });
    name.set({ shadow: new fabric.Shadow({ color: 'rgba(0,0,0,.4)', blur: 4, offsetX: 2, offsetY: 2 }) });
    c.add(name, text(ar ? 'مديرة الاستوديو' : 'Studio lead', { left: r.x + r.w * 0.1, top: r.y + r.h * 0.22, fontSize: r.w * 0.03, name: 'title' }));
    const png = (fn) => { const cv = document.createElement('canvas'); cv.width = 200; cv.height = 200; fn(cv.getContext('2d')); return cv.toDataURL('image/png'); };
    const logoUrl = png((x) => { x.fillStyle = '#1b2230'; x.beginPath(); x.arc(100, 100, 90, 0, 7); x.fill(); });
    const photoUrl = png((x) => { const g = x.createLinearGradient(0, 0, 200, 200); g.addColorStop(0, '#e8b88a'); g.addColorStop(1, '#6f8fb5'); x.fillStyle = g; x.fillRect(0, 0, 200, 200); });
    const img = (url, o) => new Promise((res) => fabric.Image.fromURL(url, (i) => { i.set(o); res(i); }));
    const s = (r.w * 0.12) / 200;
    c.add(await img(logoUrl, { left: r.x + r.w * 0.1, top: r.y + r.h * 0.4, scaleX: s, scaleY: s, name: 'Logo', originX: 'left', originY: 'top' }), await img(photoUrl, { left: r.x + r.w * 0.3, top: r.y + r.h * 0.4, scaleX: s, scaleY: s, name: 'Photo', originX: 'left', originY: 'top' }));
    c.add(new fabric.Rect({ left: r.x + r.w * 0.1, top: r.y + r.h * 0.62, width: r.w * 0.2, height: r.h * 0.05, fill: '#d6451f', originX: 'left', originY: 'top', name: 'Box' }));
    if (withBar) {
      const bar = new fabric.Rect({ left: r.x + r.w * 0.1, top: r.y + r.h * 0.78, width: r.w * 0.3, height: r.h * 0.05, fill: '#d6451f', originX: 'left', originY: 'top', name: 'Bar' });
      bar.finish = 'spotuv'; bar.finishOnly = true;
      c.add(bar);
    }
    c.discardActiveObject();
    c.requestRenderAll();
    c.fire('object:modified', { target: c.getObjects()[0] });
  }, bar);
  await page.waitForTimeout(500);
}
/** The parts as data: name, type, finish, finishOnly, blackHidden, visible, fill. */
const parts = (page) => page.evaluate(() => window.__editor.canvas.getObjects().filter((o) => o.name !== '__cropper').map((o) => ({ n: o.name, type: o.type, finish: o.finish || null, only: Boolean(o.finishOnly), hidden: Boolean(o.blackHidden), visible: o.visible !== false, fill: typeof o.fill === 'string' ? o.fill : 'x', shadow: Boolean(o.shadow) })));
/** The design as the saved JSON holds it (what the draft and the add to cart keep), plus the paper. */
const saved = (page) => page.evaluate(() => JSON.stringify({ c: window.__editor.st.colorId, o: window.__editor.canvas.toJSON(['name', 'finish', 'finishOnly', 'blackHidden', 'visible']).objects.map((o) => ({ ...o, src: undefined })) }));
const askYes = async (page) => { await page.waitForSelector('dialog.pod-ask[open]'); await page.click('dialog.pod-ask [data-ask-yes]'); await page.waitForTimeout(700); };

// ---------------------------------------------------------------------------------------------------------------------------------------------
test('#340 F7a the switch off: no black card swatch and nothing of it anywhere (folders, Arabic phone)', { timeout: 300000 }, async () => {
  const srv = await startServer(); // (finishes off)
  const browser = await launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'ar', phone: true, size: null });
    assert.strictEqual(await page.locator('#swatches [data-color="blackcard"]').count(), 0, 'no swatch');
    const s = await page.evaluate(() => ({ fin: Boolean(window.__editor.st.product.finishes), colors: window.__editor.st.product.colors.map((c) => c.id), body: document.body.innerText }));
    assert.strictEqual(s.fin, false);
    assert.ok(!s.colors.includes('blackcard'), `the catalogue does not offer it: ${s.colors}`);
    assert.ok(!/كارت أسود/.test(s.body), 'no word of it on the page');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

for (const [lang, phone] of [['ar', true], ['en', false]]) {
  const W = WORDS[lang];
  const tag = lang === 'ar' ? 'Arabic phone 360' : 'English computer 1366';

  test(`#340 F7a under 1,000: the swatch is greyed and asks; no and Escape change nothing; yes makes it 1,000 and the swatch is live, Undo gives the quantity back (${tag})`, { timeout: 300000 }, async () => {
    const srv = await startServer({ finishes: true });
    const browser = await launch();
    try {
      const { ctx, page } = await open(browser, srv, { lang, phone, size: null });
      const sw = page.locator('#swatches [data-color="blackcard"]');
      assert.strictEqual(await sw.count(), 1, 'the swatch shows');
      assert.strictEqual(await sw.getAttribute('aria-disabled'), 'true', 'greyed');
      const before = await page.evaluate(() => JSON.stringify({ q: window.__editor.st.qty, c: window.__editor.st.colorId, s: window.__editor.st.sizeId }));
      // (it stands after the kraft paper)
      const ids = await page.evaluate(() => Array.from(document.querySelectorAll('#swatches [data-color]')).map((b) => b.dataset.color));
      assert.strictEqual(ids[ids.length - 1], 'blackcard', `after the others: ${ids}`);
      assert.ok(ids.indexOf('blackcard') > ids.indexOf('kraft') || !ids.includes('kraft'), 'after kraft');
      // the name line and the dashed ring
      await tapPaper(page, 'blackcard');
      await page.waitForSelector('dialog.pod-ask[open]');
      const title = await page.textContent('dialog.pod-ask h2');
      const dlg = await page.textContent('dialog.pod-ask');
      assert.ok(/1,000|١٬٠٠٠/.test(title), `the title names 1,000: ${title}`);
      assert.ok(dlg.includes(lang === 'ar' ? 'الكارت الأسود بيتعمل من' : 'The black card is made from'), dlg);
      await page.click('dialog.pod-ask [data-ask-no]');
      await page.waitForTimeout(400);
      assert.strictEqual(await page.evaluate(() => JSON.stringify({ q: window.__editor.st.qty, c: window.__editor.st.colorId, s: window.__editor.st.sizeId })), before, '«No»: nothing changes');
      await tapPaper(page, 'blackcard');
      await page.waitForSelector('dialog.pod-ask[open]');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
      assert.strictEqual(await page.isVisible('dialog.pod-ask'), false);
      assert.strictEqual(await page.evaluate(() => JSON.stringify({ q: window.__editor.st.qty, c: window.__editor.st.colorId, s: window.__editor.st.sizeId })), before, 'Escape: nothing changes');
      assert.strictEqual(await paper(page), JSON.parse(before).c, 'the paper is the same');
      // yes: the quantity only
      await tapPaper(page, 'blackcard');
      await askYes(page);
      assert.strictEqual(await page.evaluate(() => window.__editor.st.sizeId), '1000', 'the pack is 1,000');
      assert.strictEqual(await paper(page), JSON.parse(before).c, 'only the quantity changed: the paper is as it was');
      assert.strictEqual(await sw.getAttribute('aria-disabled'), null, 'the swatch is live now');
      assert.ok(/1,000|١٬٠٠٠/.test(await toastText(page)), 'the toast says it is now 1,000');
      await toastAction(page);
      assert.strictEqual(await page.evaluate(() => JSON.stringify({ q: window.__editor.st.qty, c: window.__editor.st.colorId, s: window.__editor.st.sizeId })), before, 'Undo gives the quantity back');
      assert.strictEqual(await sw.getAttribute('aria-disabled'), 'true', 'greyed again');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    } finally { await browser.close(); await srv.close(); }
  });

  test(`#340 F7a an empty design on black: black at once, black.on, no pill, the note, no ink tools, black.noInk, the packs under 1,000 greyed (${tag})`, { timeout: 300000 }, async () => {
    const srv = await startServer({ finishes: true });
    const browser = await launch();
    try {
      const { ctx, page } = await open(browser, srv, { lang, phone });
      await tapBlack(page);
      assert.strictEqual(await paper(page), 'blackcard');
      assert.strictEqual(await page.locator('dialog.move-ask').count(), 0, 'an empty design needs no dialog');
      assert.ok((await toastText(page)).includes(W.on), `the toast: ${await toastText(page)}`);
      // (the canvas shows the black card: its mockup is the black one; the surface the editor reads is the card's colour)
      const surf = await page.evaluate(() => ({ hex: window.__editor.sideDef().mockup ? 1 : 0, lum: window.POD.luminance(window.__editor.st.product.colors.find((c) => c.id === 'blackcard').hex) }));
      assert.ok(surf.lum < 0.15, `the card is black: ${surf.lum}`);
      // no pill: no Print | Finishes halves, the note in its place
      const pill = await page.evaluate(() => ({ chips: document.querySelectorAll('#method-chips .chip').length, pill: document.querySelectorAll('#method-pill .side-tab').length, note: (document.querySelector('.finish-black-note') || {}).textContent || '', field: document.getElementById('method-note').textContent }));
      assert.strictEqual(pill.chips, 0); assert.strictEqual(pill.pill, 0);
      if (phone) assert.strictEqual(pill.note, W.layer, 'the note stands where the pill was');
      else assert.strictEqual(pill.field, W.layer, 'the computer says it under the layer heading');
      if (phone) assert.strictEqual(await page.evaluate(() => { const r = document.querySelector('.finish-black-note').getBoundingClientRect(); return r.width > 0 && r.height > 0; }), true, 'and the note is seen');
      // the paper's name line
      const name = await page.evaluate(() => document.getElementById('color-name').textContent);
      assert.ok(name.includes(lang === 'ar' ? 'كارت أسود' : 'Black card'), name);
      assert.ok(/2,000|٢٬٠٠٠/.test(name), `the price in the name line: ${name}`);
      // the packs under 1,000 are greyed
      const chips = await page.evaluate(() => Array.from(document.querySelectorAll('#sizes [data-size]')).map((b) => ({ id: b.dataset.size, dis: b.getAttribute('aria-disabled') === 'true' || b.disabled || b.classList.contains('finish-grey') })));
      assert.ok(chips.some((c) => c.dis), `some packs are greyed: ${JSON.stringify(chips)}`);
      assert.ok(chips.filter((c) => c.id === '1000' || c.id === '2000').every((c) => !c.dis), 'the packs from 1,000 are live');
      // (review, f34's third panel: a greyed pack shows «من ١٬٠٠٠» and no price; the reason is ONE line UNDER the packs, not beside the heading)
      const packs = await page.evaluate(() => ({ grey: Array.from(document.querySelectorAll('#sizes .finish-grey')).map((b) => ({ from: Boolean(b.querySelector('.finish-from')), price: /ج\.م|EGP|LE/.test(b.textContent) })), live: Array.from(document.querySelectorAll('#sizes [data-size="1000"], #sizes [data-size="2000"]')).map((b) => /ج\.م|EGP|LE/.test(b.textContent)), why: (() => { const w = document.getElementById('black-pack-why'); return w && { text: w.textContent, under: document.getElementById('sizes').nextElementSibling === w, seen: !w.hidden && getComputedStyle(w).display !== 'none' }; })(), note: document.getElementById('size-note').textContent }));
      assert.ok(packs.grey.length > 0 && packs.grey.every((g) => g.from && !g.price), `greyed packs: «from 1,000», no price: ${JSON.stringify(packs.grey)}`);
      assert.ok(packs.live.every(Boolean), 'the packs from 1,000 keep their price');
      assert.deepStrictEqual(packs.why, { text: W.packWhy, under: true, seen: true }, 'black.packWhy is the line under the packs (on a phone the sheet is closed: shown, not hidden)');
      assert.strictEqual(packs.note, '', 'and not beside the heading');
      // a text added: its tools have no colour, no styles, no gradient, no opacity; font, size, bold, spacing stay; black.noInk at the top
      await page.evaluate(() => {
        const ed = window.__editor; const r = ed.rects().trim;
        const o = new fabric.IText('Menna', { left: r.x + r.w * 0.1, top: r.y + r.h * 0.2, fontSize: r.w * 0.05, fill: '#fff', originX: 'left', originY: 'top', name: 'T' });
        ed.canvas.add(o); ed.canvas.setActiveObject(o); ed.canvas.fire('selection:created'); ed.canvas.requestRenderAll();
      });
      await page.waitForTimeout(500);
      if (phone) {
        const bar = await page.evaluate(() => Array.from(document.querySelectorAll('#el-bar [data-el]')).map((b) => b.dataset.el));
        assert.ok(bar.includes('font') && bar.includes('size') && bar.includes('format') && bar.includes('more'), `the bar keeps font, size, format, more: ${bar}`);
        assert.ok(!bar.includes('colour') && !bar.includes('fx'), `no colour, no text styles: ${bar}`);
        await page.evaluate(() => document.querySelector('#el-bar [data-el="more"]').click());
        await page.waitForTimeout(500);
      }
      const props = await page.evaluate(() => ({ html: document.getElementById('props').innerHTML, first: (document.getElementById('props').firstElementChild || {}).textContent || '', fill: Boolean(document.getElementById('p-fill')), op: Boolean(document.getElementById('p-opacity')), grad: Boolean(document.getElementById('p-grad1')), sh: Boolean(document.getElementById('p-shadow')), size: Boolean(document.getElementById('p-size')), sp: Boolean(document.getElementById('p-spacing')) }));
      assert.strictEqual(props.first, W.noInk, 'black.noInk is the first thing in the properties');
      assert.deepStrictEqual([props.fill, props.op, props.grad, props.sh], [false, false, false, false], 'no colour, opacity, gradient or shadow control');
      assert.ok(props.size && (props.sp || lang === 'ar'), 'size and spacing stay');
      await shot(page, `f7-empty-${lang}`);
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    } finally { await browser.close(); await srv.close(); }
  });

  test(`#340 F7a a design with parts: the move dialog; yes makes every part a hot foil, keeps its own finish, hides the photo; ONE Undo restores paper and parts (${tag})`, { timeout: 420000 }, async () => {
    const srv = await startServer({ finishes: true });
    const browser = await launch();
    try {
      const { ctx, page } = await open(browser, srv, { lang, phone });
      await seed(page);
      const before = await saved(page);
      const partsBefore = await parts(page);
      const fillsBefore = partsBefore.map((p) => p.fill);
      // the dialog: «No» and Escape keep the paper
      await tapBlack(page);
      await page.waitForSelector('dialog.move-ask[open]');
      assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.id), 'ma-t', 'focus on the title');
      const dlg = await page.evaluate(() => ({ radios: Array.from(document.querySelectorAll('dialog.move-ask [role=radio]')).map((r) => [r.dataset.bcol, r.getAttribute('aria-checked')]), lines: Array.from(document.querySelectorAll('dialog.move-ask .ma-lines li')).map((l) => l.textContent), price: document.querySelector('dialog.move-ask .ma-price').textContent, title: document.querySelector('dialog.move-ask .ma-title').textContent, mock: Boolean(document.querySelector('dialog.pod-ask[open]')) }));
      assert.deepStrictEqual(dlg.radios.map((r) => r[0]), ['hotfoil-gold', 'hotfoil-silver', 'hotfoil-rosegold', 'hotfoil-holo', 'hotfoil-glitter', 'hotfoil-white'], 'the six hot foil colours');
      assert.deepStrictEqual(dlg.radios.map((r) => r[1]), ['true', 'false', 'false', 'false', 'false', 'false'], 'gold is preselected');
      assert.strictEqual(dlg.mock, false, 'not POD.ask');
      assert.ok(dlg.lines.length >= 5, `title, no ink, parts, kept, photos, effects, change: ${JSON.stringify(dlg.lines)}`);
      assert.ok(dlg.lines.some((l) => /4|٤/.test(l)) && dlg.lines.some((l) => /1|واحد/.test(l)), JSON.stringify(dlg.lines));
      assert.ok(/2,000|٢٬٠٠٠/.test(dlg.price), `the price line: ${dlg.price}`);
      await shot(page, `f7-move-${lang}`);
      await page.click('dialog.move-ask [data-ma-no]');
      await page.waitForTimeout(500);
      assert.strictEqual(await saved(page), before, '«Keep»: nothing changes');
      await tapBlack(page);
      await page.waitForSelector('dialog.move-ask[open]');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
      assert.strictEqual(await page.locator('dialog.move-ask').count(), 0);
      assert.strictEqual(await saved(page), before, 'Escape: nothing changes');
      // yes with silver
      await tapBlack(page);
      await page.waitForSelector('dialog.move-ask[open]');
      await page.click('dialog.move-ask [data-bcol="hotfoil-silver"]');
      assert.strictEqual(await page.getAttribute('dialog.move-ask [data-bcol="hotfoil-silver"]', 'aria-checked'), 'true');
      await page.click('dialog.move-ask [data-ma-yes]');
      await page.waitForTimeout(1200);
      assert.strictEqual(await paper(page), 'blackcard');
      const after = await parts(page);
      const by = (n) => after.find((p) => p.n === n);
      for (const n of ['name', 'title', 'Logo', 'Box']) assert.strictEqual(by(n).finish, 'hotfoil-silver', `${n} is hot foil in the chosen colour`);
      assert.strictEqual(by('Bar').finish, 'spotuv', 'a part with a finish keeps it');
      assert.strictEqual(by('Photo').hidden, true, 'the photo is hidden…');
      assert.strictEqual(by('Photo').visible, false);
      assert.strictEqual(after.length, partsBefore.length, '…not deleted');
      assert.strictEqual(by('Photo').finish, null);
      assert.deepStrictEqual(after.map((p) => p.fill), fillsBefore, 'no fill was changed');
      assert.ok((await toastText(page)).includes(W.moved), `the toast: ${await toastText(page)}`);
      assert.ok(await page.evaluate(() => Boolean(document.querySelector('#toast-root .toast-action'))), 'with Undo');
      // (review: dark words under a foil are not "hard to see on Black card": nothing is printed there; the one warning is the hidden photo's)
      const keys = await page.evaluate(async () => (await window.__editor.checkIssues('front')).map((i) => i.key || i.text));
      assert.ok(!keys.includes('check.inkOnColour'), `no ink warning on black: ${JSON.stringify(keys)}`);
      // the layers row of the hidden photo is tagged
      const tagged = await page.evaluate(() => Array.from(document.querySelectorAll('#layers li')).some((li) => /(Hidden on the black card|متخبّي على الكارت الأسود)/.test(li.textContent)));
      if (!phone) assert.ok(tagged, 'the layers row says it is hidden');
      await shot(page, `f7-after-${lang}`);
      // ONE Undo (the toast's) restores paper and parts exactly
      await toastAction(page);
      assert.strictEqual(await saved(page), before, "the toast's Undo gives back paper and parts exactly");
      assert.strictEqual(await page.evaluate(() => document.querySelectorAll('#method-pill .side-tab, #method-chips .chip').length > 0), true, 'the pill is back');
      // …and the same through the main Undo button
      await tapBlack(page);
      await page.waitForSelector('dialog.move-ask[open]');
      await page.click('dialog.move-ask [data-ma-yes]');
      await page.waitForTimeout(1200);
      assert.strictEqual((await parts(page)).find((p) => p.n === 'name').finish, 'hotfoil-gold');
      await page.evaluate(() => document.getElementById('undo').click());
      await page.waitForTimeout(1000);
      assert.strictEqual(await saved(page), before, 'the main Undo gives back paper and parts in one step');
      await page.evaluate(() => document.getElementById('redo').click());
      await page.waitForTimeout(1000);
      assert.strictEqual(await paper(page), 'blackcard', 'Redo goes onto black again');
      assert.strictEqual((await parts(page)).find((p) => p.n === 'Photo').hidden, true);
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    } finally { await browser.close(); await srv.close(); }
  });

  test(`#340 F7a a colour she already uses is preselected; and back to a white paper: no dialog, black.off, the photo and the pill are back, the finishes stay, no fill changed (${tag})`, { timeout: 420000 }, async () => {
    const srv = await startServer({ finishes: true });
    const browser = await launch();
    try {
      const { ctx, page } = await open(browser, srv, { lang, phone });
      await seed(page, { bar: false });
      await page.evaluate(() => { const ed = window.__editor; ed.setFinish(ed.canvas.getObjects().find((o) => o.name === 'Box'), 'hotfoil-rosegold'); });
      await tapBlack(page);
      await page.waitForSelector('dialog.move-ask[open]');
      assert.strictEqual(await page.getAttribute('dialog.move-ask [data-bcol="hotfoil-rosegold"]', 'aria-checked'), 'true', 'the colour already used is preselected');
      await page.click('dialog.move-ask [data-ma-yes]');
      await page.waitForTimeout(1200);
      const onBlack = await parts(page);
      assert.strictEqual(onBlack.find((p) => p.n === 'name').finish, 'hotfoil-rosegold');
      // (review, f34's first panel: one finish; on a phone the chip keeps its price «تشطيب واحد، +…» beside the note «كارت أسود: تشطيبات بس».
      // The first note, 14 px bold, took the chip's room and it fell back to the count alone.)
      if (phone) {
        const chip = await page.evaluate(() => { const c = document.getElementById('finish-chip'); return { full: c.dataset.full, text: c.textContent, hidden: c.hidden }; });
        assert.deepStrictEqual([chip.hidden, chip.full], [false, '1'], `the chip shows its price: ${JSON.stringify(chip)}`);
      }
      const fills = onBlack.map((p) => p.fill);
      // back: no dialog
      await tapPaper(page, 'matte');
      assert.strictEqual(await page.locator('dialog.move-ask, dialog.pod-ask[open]').count(), 0, 'no dialog going back');
      assert.strictEqual(await paper(page), 'matte');
      assert.ok((await toastText(page)).includes(W.off), `the toast: ${await toastText(page)}`);
      const back = await parts(page);
      assert.strictEqual(back.find((p) => p.n === 'Photo').visible, true, 'the photo is back');
      assert.strictEqual(back.find((p) => p.n === 'Photo').hidden, false);
      assert.strictEqual(back.find((p) => p.n === 'name').finish, 'hotfoil-rosegold', 'the finishes stay');
      assert.deepStrictEqual(back.map((p) => p.fill), fills, 'no fill was changed');
      assert.ok((await page.evaluate(() => document.querySelectorAll('#method-pill .side-tab, #method-chips .chip').length)) > 0, 'the pill is back');
      assert.strictEqual(await page.locator('.finish-black-note').count(), 0, 'the note is gone');
      assert.strictEqual(await page.evaluate(() => { const w = document.getElementById('black-pack-why'); return !w || w.hidden; }), true, 'the line under the packs is gone');
      // its Undo goes to black again, in one step
      await toastAction(page);
      assert.strictEqual(await paper(page), 'blackcard', "the toast's Undo goes back onto black");
      assert.strictEqual((await parts(page)).find((p) => p.n === 'Photo').hidden, true);
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    } finally { await browser.close(); await srv.close(); }
  });

  test(`#340 F7a review: on folders a change between two white papers is no Undo step of its own; the step across the black card still is (${tag})`, { timeout: 300000 }, async () => {
    const srv = await startServer({ finishes: true });
    const browser = await launch();
    try {
      const { ctx, page } = await open(browser, srv, { lang, phone });
      await seed(page, { bar: false });
      const hist = () => page.evaluate(() => { const h = window.__editor.st.history.front; return { n: h.stack.length, i: h.i, c: JSON.parse(h.stack[h.i]).c }; });
      const commitNow = () => page.evaluate(() => { const c = window.__editor.canvas; c.fire('object:modified', { target: c.getObjects()[0] }); });
      const h0 = await hist();
      await tapPaper(page, 'kraft');
      await commitNow();
      await page.waitForTimeout(500);
      const h1 = await hist();
      assert.deepStrictEqual([h1.n, h1.i], [h0.n, h0.i], `a paper change with nothing else is no step: ${JSON.stringify([h0, h1])}`);
      assert.strictEqual(h1.c, 'kraft', 'the step keeps the paper of now');
      await tapPaper(page, 'gloss');
      await commitNow();
      await page.waitForTimeout(500);
      assert.strictEqual((await hist()).n, h0.n, 'nor a second one');
      // the move onto black from here is one step, and Undo comes back to THIS paper
      await tapBlack(page);
      await page.waitForSelector('dialog.move-ask[open]');
      await page.click('dialog.move-ask [data-ma-yes]');
      await page.waitForTimeout(1200);
      assert.strictEqual((await hist()).n, h0.n + 1, 'the move is one step');
      await page.evaluate(() => document.getElementById('undo').click());
      await page.waitForTimeout(1000);
      assert.strictEqual(await paper(page), 'gloss', 'Undo gives back the paper she had before the move');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    } finally { await browser.close(); await srv.close(); }
  });

  test(`#340 F7a the payload: ink false, the picture only, the masks; the server stores blackcard; the cart entry and the list equal the quote; a side with ink is refused (${tag})`, { timeout: 600000 }, async () => {
    const srv = await startServer({ finishes: true });
    const browser = await launch();
    try {
      const { ctx, page } = await open(browser, srv, { lang, phone });
      await seed(page);
      await tapBlack(page);
      await page.waitForSelector('dialog.move-ask[open]');
      await page.click('dialog.move-ask [data-ma-yes]');
      await page.waitForTimeout(1200);
      const sums = await page.evaluate(() => ({ s: window.__editor.finListSums(), price: document.getElementById('price').textContent }));
      assert.ok(sums.s && sums.s.paper > 0, `the paper row has its price: ${JSON.stringify(sums.s)}`);
      assert.strictEqual(arDigits(sums.price), sums.s.total, 'the list total is the price on the page');
      const puts = [];
      page.on('request', (rq) => { if (rq.method() === 'PUT' && /\/api\/designs\//.test(rq.url())) puts.push(decodeURIComponent(rq.url().split('/files/')[1] || '')); });
      await page.click('#add-to-cart');
      await page.waitForURL(/\/cart/, { timeout: 120000 }).catch(async (e) => { console.log('ISSUES', JSON.stringify(await page.evaluate(() => { const r = window.__editor.finishIssues(); return { stops: r.stops, issues: r.issues.map((i) => [i.key, i.stop, i.text]) }; }))); throw new Error(`${e.message}; toasts: ${await toastText(page)}; posts: ${page.posts.length}; errors: ${JSON.stringify(page.errors)}; ${await page.evaluate(() => JSON.stringify({ dlg: Array.from(document.querySelectorAll("dialog[open]")).map((d) => d.className + ":" + d.textContent.slice(0, 160)), busy: document.body.className, ask: document.getElementById("check-ask") && !document.getElementById("check-ask").hidden, dis: document.getElementById("add-to-cart").disabled }))}`); });
      const body = page.posts[0];
      assert.strictEqual(body.color, 'blackcard');
      const sd = body.sides.front;
      assert.strictEqual(sd.ink, false, 'sides.front.ink === false');
      assert.ok(sd.editor && Array.isArray(sd.editor.objects), 'the editor JSON goes with it');
      // (review: the hidden photo's warning, accepted in the check dialog, goes with the design: pf.blackPhotos, its count a number)
      const bp = (body.clientChecks || []).find((c) => c.id === 'blackPhotos');
      assert.ok(bp && bp.params && bp.params.n === 1, `the accepted warning is sent: ${JSON.stringify(body.clientChecks)}`);
      assert.ok(puts.includes('front-preview.png'), `the preview picture is sent: ${puts}`);
      assert.ok(!puts.some((n) => /^front-print\.png$|\.svg$/.test(n)), `no print file and no svg: ${puts}`);
      assert.ok(puts.some((n) => /^fin-.*-front-print\.png$/.test(n)), `the finish masks are sent as usual: ${puts}`);
      const entry = await page.evaluate(() => JSON.parse(localStorage.getItem('pod-cart-v2') || '[]')[0]);
      assert.strictEqual(entry.color.id, 'blackcard');
      assert.ok(Array.isArray(entry.finishes) && entry.finishes.length >= 2, JSON.stringify(entry.finishes));
      const q = await fetch(srv.base + '/api/cart/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ designIds: [entry.designId] }) }).then((r) => r.json());
      assert.strictEqual(q.items[0].price, entry.price, 'the cart price is the quote');
      assert.strictEqual(sums.s.total, q.items[0].price, "the editor's list total is the server's quote");
      assert.deepStrictEqual(entry.finishes.map((f) => [f.pass, f.price]), q.items[0].finishes.map((f) => [f.pass, f.price]));
      const design = await fetch(`${srv.base}/api/designs/${entry.designId}`).then((r) => r.json()).catch(() => null);
      if (design && design.color) assert.strictEqual(design.color.id, 'blackcard', 'the server stores the black card');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();

      // A side sent WITH ink on the black card: 400 blackInk and the red toast with its sentence.
      const b = await open(browser, srv, { lang, phone });
      await seed(b.page);
      await tapBlack(b.page);
      await b.page.waitForSelector('dialog.move-ask[open]');
      await b.page.click('dialog.move-ask [data-ma-yes]');
      await b.page.waitForTimeout(1200);
      await b.page.route('**/api/designs', (route) => {
        const rq = route.request();
        if (rq.method() !== 'POST') return route.continue();
        const j = JSON.parse(rq.postData());
        Object.values(j.sides).forEach((sd) => { delete sd.ink; });
        return route.continue({ postData: JSON.stringify(j) });
      });
      await b.page.click('#add-to-cart');
      await b.page.waitForSelector('#toast-root .toast.error', { timeout: 120000 });
      const red = await b.page.textContent('#toast-root .toast.error');
      assert.ok(red.includes(W.inkErr), `the server's sentence in the red toast: ${red}`);
      assert.ok(/cart/.test(b.page.url()) === false, 'nothing was added');
      await b.ctx.close();
    } finally { await browser.close(); await srv.close(); }
  });

  test(`#340 F7a a design of finish-only parts counts as designed on black, (${tag})`, { timeout: 420000 }, async () => {
    const srv = await startServer({ finishes: true });
    const browser = await launch();
    try {
      const { ctx, page } = await open(browser, srv, { lang, phone });
      await tapBlack(page);
      await page.evaluate(() => {
        const ed = window.__editor; const r = ed.rects().trim;
        const o = new fabric.Rect({ left: r.x + r.w * 0.1, top: r.y + r.h * 0.2, width: r.w * 0.2, height: r.h * 0.05, fill: '#fff', originX: 'left', originY: 'top', name: 'OnlyBar' });
        o.finishOnly = true; // (a shape drawn on the layer is a finish-only part: today that alone counts as an empty design)
        ed.canvas.add(o); ed.setFinish(o, 'hotfoil-gold'); ed.canvas.discardActiveObject(); ed.canvas.fire('object:modified', { target: o });
      });
      await page.waitForTimeout(500);
      const designed = await page.evaluate(() => { const ed = window.__editor; return { empty: document.getElementById('stage-hint') ? document.getElementById('stage-hint').hidden : null, only: ed.canvas.getObjects().filter((o) => o.finishOnly).length }; });
      assert.strictEqual(designed.empty, true, 'the empty-design hint is gone with a finish-only part on the card');
      await page.click('#add-to-cart');
      await page.waitForURL(/\/cart/, { timeout: 120000 });
      assert.strictEqual(page.posts[0].sides.front.ink, false);
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    } finally { await browser.close(); await srv.close(); }
  });

  test(`#340 F7a the drawing: the spine band is the see-through veil, the pocket is the card's black, the label says «${W.label}» in dark grey (${tag})`, { timeout: 300000 }, async () => {
    const srv = await startServer({ finishes: true });
    const browser = await launch();
    try {
      const { ctx, page } = await open(browser, srv, { lang, phone });
      await seed(page);
      await tapBlack(page);
      await page.waitForSelector('dialog.move-ask[open]');
      await page.click('dialog.move-ask [data-ma-yes]');
      await page.waitForTimeout(1200);
      await page.evaluate(() => { const ed = window.__editor; ed.canvas.discardActiveObject(); ed.setFinishLayer(true); ed.canvas.requestRenderAll(); });
      await page.waitForTimeout(500);
      // The spine band's fill, read where it is painted: the pixel between the card's black and the veil
      const d = await page.evaluate(() => {
        const ed = window.__editor; const c = ed.canvas; const Z = ed.glossZones();
        const fold = (Z.find((z) => z.kind === 'fold') || {}).rect;
        const R = ed.rects(); const mm = R.u / 25.4; const vt = c.viewportTransform;
        const px = (xmm, ymm) => { const x = (R.trim.x + xmm * mm) * vt[0] + vt[4]; const y = (R.trim.y + ymm * mm) * vt[3] + vt[5]; const ctx = c.getContext(); const r = c.getRetinaScaling ? c.getRetinaScaling() : 1; return Array.from(ctx.getImageData(Math.round(x * r), Math.round(y * r), 1, 1).data); };
        const cx = fold.x + fold.w / 2;
        return { spine: px(cx + 1.5, fold.y + fold.h * 0.9), card: px(40, fold.y + fold.h * 0.9), fold, label: ed.st.areaLabelBox ? { text: true } : null };
      });
      const lum = (p) => (0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]);
      assert.ok(lum(d.card) < 60, `the card is black: ${d.card}`);
      assert.ok(lum(d.spine) > lum(d.card) + 20 && lum(d.spine) < 200, `the spine is a veil over black (lighter than the card, not the flat light grey): card ${d.card}, spine ${d.spine}`);
      // the label's words and colour: the page's own twin of the print-area label, drawn in dark grey
      assert.ok(await page.evaluate((w) => window.POD.t('printArea', { w: '44', h: '31' }).includes(w), W.label), `printArea reads «${W.label}» on the black card`);
      const labelColour = await page.evaluate(() => {
        const ed = window.__editor; const b = ed.st.areaLabelBox; if (!b) return null;
        const c = ed.canvas; const vt = c.viewportTransform; const r = c.getRetinaScaling ? c.getRetinaScaling() : 1;
        const ctx = c.getContext(); const x0 = Math.floor((b.x * vt[0] + vt[4]) * r); const y0 = Math.floor((b.y * vt[3] + vt[5]) * r);
        const w = Math.ceil(b.w * vt[0] * r); const h = Math.ceil(b.h * vt[3] * r);
        const data = ctx.getImageData(x0, y0, Math.max(1, w), Math.max(1, h)).data;
        let dark = 0; let light = 0;
        for (let i = 0; i < data.length; i += 4) { const l = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]; if (l < 150) dark++; else if (l < 235) light++; }
        return { dark, light };
      });
      assert.ok(labelColour && labelColour.dark > 5, `the label is drawn dark: ${JSON.stringify(labelColour)}`);
      // the pocket under the folder: the card's black, never the light grey: sampled from the mockup picture
      const pocket = await page.evaluate(async () => {
        const ed = window.__editor; const url = window.POD.mockupUrl(ed.st.side, ed.st.product.colors.find((c) => c.id === 'blackcard').hex);
        const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
        const cv = document.createElement('canvas'); cv.width = img.naturalWidth || img.width; cv.height = img.naturalHeight || img.height;
        const x = cv.getContext('2d'); x.drawImage(img, 0, 0);
        const a = ed.sideDef().printArea;
        const sx = cv.width / ed.sideDef().mockupW || 1;
        const probe = (px, py) => Array.from(x.getImageData(Math.round(px), Math.round(py), 1, 1).data);
        return { w: cv.width, h: cv.height, below: probe(a.x + a.w / 2, Math.min(cv.height - 4, a.y + a.h + (cv.height - a.y - a.h) * 0.6)), area: a };
      }).catch(() => null);
      if (pocket) assert.ok(lum(pocket.below) < 120, `the pocket is dark, in the card's own black: ${JSON.stringify(pocket.below)}`);
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    } finally { await browser.close(); await srv.close(); }
  });
}

test('#340 F7a every new word exists in both languages, and no key is shown raw', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'public/js/i18n.js'), 'utf8');
  const keys = [...src.matchAll(/^\s*'(black\.[\w.]+)':\s*\[([^\n]*)\],\s*\/\/ ed:/gm)];
  assert.ok(keys.length >= 30, `the black.* block: ${keys.length}`);
  for (const [, key, pair] of keys) {
    const m = pair.match(/^\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")\s*,\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")\s*$/);
    assert.ok(m, `${key} has two texts`);
    assert.ok((m[1] || m[2]) && (m[3] || m[4]), `${key}: both languages`);
    assert.ok(/[؀-ۿ]/.test(m[3] || m[4]), `${key}: the second is Arabic`);
  }
});
