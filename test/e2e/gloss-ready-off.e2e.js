'use strict';

/*
 * #306 second sheet, E9 and E10 (cards C1 and C2; owner's yes 5 Dec 2026, "Build as drawn"), in a real browser:
 *
 *  E9, a ready design with gloss (C1)
 *   - the Templates grid tags a ready design that carries gloss «لمعة بارزة» under its name, in the flow (never over the picture), and only while
 *     the shop's gloss switch is on; a plain design has no tag; with the switch off there is no tag and no banner and the design opens as plain print;
 *   - opening it asks (a white card on the stage: the line with the price gloss would add, «شغّلها» and «لأ، من غير لمعة», two stacked 44 px buttons);
 *     the stage makes room so the banner covers nothing of the card; the total stays WITHOUT gloss until «شغّلها»;
 *   - «شغّلها» does what the gloss chip does (the choice, matte lamination, the toast, the same price); «لأ» opens it as plain print, the flags kept on
 *     the objects, and turning gloss on later brings them back; either way the banner does not come back for that design in this session.
 *  E10, turning gloss off and «الوجهين» to «الأمام» (C2)
 *   - turning gloss off with parts glossed asks (title, the body by the number of parts, «اقفل اللمعة» / «سيبها»); keep and Escape change nothing; confirm
 *     turns it off, the price drops by the gloss price (the matte lamination stays and keeps its own), the toast `gloss.off.done` with «تراجع», and undo
 *     brings gloss back as it was; nothing glossed turns off at once, no question;
 *   - «الوجهين» to «الأمام» with parts glossed on the back asks (the body ends with the new price, no double full stop); confirm hides the back's gloss
 *     (kept), choosing «الوجهين» again brings it back; no toast after it; the dialog's buttons are 44 px, stacked at 360.
 *  Every sum is read from the served prices, never a literal. Nothing scrolls sideways on the phone; no page errors.
 *
 * Run: PREVIEW_LOCK=off node --test test/e2e/gloss-ready-off.e2e.js    (SHOTS=<dir> also saves the pictures' twins: c01a, c01b, c02a, c02b, c02c)
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { loadPlaywright, startServer } = require('./helpers');

const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

async function open(browser, srv, { lang = 'en', phone = false, url = '/editor?product=bizcards' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: phone ? 360 : 1366, height: phone ? 780 : 900 }, deviceScaleFactor: phone ? 2 : 1, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript((l) => {
    try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ }
    document.addEventListener('DOMContentLoaded', () => {
      const box = document.getElementById('check-ask');
      if (box) new MutationObserver(() => { if (!box.hidden) document.getElementById('check-ask-add').click(); }).observe(box, { attributes: true, attributeFilter: ['hidden'] });
    });
  }, lang);
  const page = await ctx.newPage();
  page.on('dialog', (d) => d.accept().catch(() => {}));
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}${url}`);
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
  await page.waitForTimeout(600);
  return { ctx, page };
}
const shot = async (page, name, lang, w) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}-${lang}-${w}.png`) }); };

/** Text objects on the card (and a gloss-only border), the way the editor makes them. */
async function seed(page) {
  await page.evaluate(() => {
    const E = window.__editor;
    const c = E.canvas;
    const ar = localStorage.getItem('pod-lang') === 'ar';
    const r = E.rects().trim;
    const text = (s, o) => new fabric.IText(s, Object.assign({ fontFamily: ar ? 'Cairo' : 'Montserrat', fill: '#1b2230', originX: 'left', originY: 'top' }, o));
    c.add(
      text(ar ? 'منة حسن' : 'Menna Hassan', { left: r.x + r.w * 0.38, top: r.y + r.h * 0.12, fontSize: r.w * 0.06, fontWeight: 'bold', name: 'name' }),
      text(ar ? 'مديرة الاستوديو' : 'Studio lead', { left: r.x + r.w * 0.38, top: r.y + r.h * 0.42, fontSize: r.w * 0.04, name: 'title' }),
      text('0100 000 0000', { left: r.x + r.w * 0.38, top: r.y + r.h * 0.62, fontSize: r.w * 0.04, name: 'phone' }),
    );
    c.discardActiveObject();
    c.requestRenderAll();
    c.fire('object:modified', { target: c.getObjects()[0] });
  });
}
/** Sets `gloss` on the named objects of the side shown (the flags the Gloss layer's tap sets). */
const glossOnNames = (page, names) => page.evaluate((ns) => {
  const c = window.__editor.canvas;
  for (const o of c.getObjects()) if (ns.includes(o.name)) { o.gloss = true; o.dirty = true; }
  c.requestRenderAll();
  c.fire('object:modified', { target: c.getObjects()[0] });
}, names);
/** A gloss-only rectangle: `f` is { x, y, w, h } as fractions of the trim. */
const glossRect = (page, f, name) => page.evaluate(([f, name]) => {
  const E = window.__editor; const r = E.rects().trim;
  const o = new fabric.Rect({ left: r.x + r.w * f.x, top: r.y + r.h * f.y, width: r.w * f.w, height: r.h * f.h, fill: '#000', originX: 'left', originY: 'top', name });
  o.gloss = true; o.glossOnly = true; E.canvas.add(o); E.canvas.discardActiveObject(); E.canvas.requestRenderAll(); E.canvas.fire('object:modified', { target: o });
}, [f, name]);
const openSheet = async (page) => { if (!(await page.isVisible('#prod-options'))) await page.click('[data-sheet="product"]'); await page.waitForSelector('#prod-options', { state: 'visible' }); await page.waitForTimeout(250); };
const closeSheet = async (page) => { if (await page.isVisible('#sheet-close')) await page.click('#sheet-close'); await page.waitForTimeout(400); };
const sideTab = (page, id) => page.click(`#side-tabs [data-side="${id}"]`).then(() => page.waitForTimeout(500));
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 && document.body.scrollWidth <= window.innerWidth + 1);
const dropToasts = (page) => page.evaluate(() => document.querySelectorAll('#toast-root .toast').forEach((x) => x.remove()));
/** Clicks a gloss chip (opening the product sheet on a phone first). `keepOpen`: leave the sheet as it is after. */
async function chip(page, phone, choice, { keepOpen = false } = {}) {
  if (phone) await openSheet(page);
  await page.click(`.gloss-chip[data-choice="${choice}"]`);
  await page.waitForTimeout(450);
  if (phone && !keepOpen && !(await page.isVisible('dialog.pod-ask'))) await closeSheet(page);
}
const priceNow = (page) => page.evaluate(() => {
  const E = window.__editor;
  return Number((String(document.getElementById('price').textContent).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).match(/\d+(\.\d+)?/) || [])[0]);
});
/** The served prices of this product at the size shown: { front, both, lam: { matte }, } : never typed in here. */
const served = (page) => page.evaluate(() => {
  const E = window.__editor; const p = E.st.product; const z = E.st.sizeId;
  const price = (c) => (typeof c.price === 'number' ? c.price : (c.price && c.price[z]) || 0);
  const g = p.options.find((o) => o.id === 'gloss'); const l = p.options.find((o) => o.id === 'lamination');
  return { front: price(g.choices.find((c) => c.id === 'front')), both: price(g.choices.find((c) => c.id === 'both')), matte: price(l.choices.find((c) => c.id === 'matte')) };
});
const money = (page, n) => page.evaluate((v) => window.POD.money(v), n);
const dialogInfo = (page) => page.evaluate(() => {
  const d = document.querySelector('dialog.pod-ask[open]');
  if (!d) return null;
  const b = [...d.querySelectorAll('.pod-ask-btns .btn')].map((x) => { const r = x.getBoundingClientRect(); return { text: x.textContent.trim(), h: r.height, top: r.top, left: r.left, w: r.width }; });
  return { title: d.querySelector('h2') ? d.querySelector('h2').textContent.trim() : '', text: d.querySelector('p').textContent.trim(), buttons: b, focus: document.activeElement && document.activeElement.textContent.trim() };
});

// ---------------------------------------------------------------------------------------------------------------------------------------------
// The ready designs, made the way Management makes them: a design is saved as a share, and the admin's «تصميم جاهز جديد» copies its objects.
// ---------------------------------------------------------------------------------------------------------------------------------------------------
function tinyPng() {
  const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  const crc = (b) => { let r = 0xffffffff; for (const x of b) r = crcT[(r ^ x) & 255] ^ (r >>> 8); return (r ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(4, 0); ihdr.writeUInt32BE(4, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc(4 * 13, 255); for (let y = 0; y < 4; y++) raw[y * 13] = 0;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const post = async (srv, url, body, token) => {
  const r = await fetch(`${srv.base}${url}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  assert.ok(r.status < 300, `${url}: ${r.status} ${JSON.stringify(j)}`);
  return j;
};
/** `objects` as the editor serialises them (with `gloss` / `glossOnly` where they are); returns the library design's id. */
async function publish(srv, objects, nameEn, nameAr) {
  const share = await post(srv, '/api/shares', {
    productId: 'bizcards', color: 'white', size: '100',
    sides: { front: { objects, area: { x: 70, y: 220, w: 360, h: 220 } } },
    previews: { front: `data:image/png;base64,${tinyPng().toString('base64')}` },
  });
  const { token } = await post(srv, '/api/admin/login', { password: 'secret' });
  const card = await post(srv, '/api/admin/library', { share: share.id, nameEn, nameAr, category: 'business' }, token);
  return card.id;
}
/** The objects of a card with a glossed name, a glossed title and a gloss-only border (3 parts) and a plain number: read from the editor itself. */
async function glossObjects(browser, srv) {
  const { ctx, page } = await open(browser, srv, { lang: 'en', phone: false });
  await seed(page);
  await glossOnNames(page, ['name', 'title']);
  await glossRect(page, { x: 0.06, y: 0.06, w: 0.2, h: 0.5 }, 'border');
  const objects = await page.evaluate(() => window.__editor.canvas.toObject(['name', 'gloss', 'glossOnly']).objects);
  await ctx.close();
  assert.strictEqual(objects.filter((o) => o.gloss || o.glossOnly).length, 3);
  return objects;
}
const plainOf = (objects) => objects.map((o) => { const { gloss, glossOnly, ...rest } = o; return rest; }); // eslint-disable-line no-unused-vars

const openTemplates = async (page) => {
  await page.click('.tool[data-flyout="templates"]');
  await page.waitForSelector('#template-grid .template-btn', { timeout: 20000 });
  await page.waitForTimeout(400);
};
const useDesign = async (page, nameEn) => {
  const btn = page.locator('#template-grid .template-btn', { has: page.locator(`span:text-is("${nameEn}")`) });
  const btnAr = page.locator('#template-grid .template-btn').filter({ hasText: nameEn });
  await ((await btn.count()) ? btn : btnAr).first().click();
  await page.waitForTimeout(900);
};

// (English on a phone too, only when pictures are asked for: SHOTS makes the English 360 twins of the approved pictures.)
// (Arabic on a computer too: there the docked panel lies over the stage's right side, and the banner must stay clear of it.)
for (const [lang, phone] of [['ar', true], ['en', false], ['ar', false], ...(SHOTS ? [['en', true]] : [])]) {
  const W = phone ? 360 : 1366;
  const where = `${lang === 'ar' ? 'Arabic' : 'English'} ${phone ? 'phone 360' : 'computer 1366'}`;

  test(`#306 E9 a ready design with gloss (${where}): the tag, the banner, «شغّلها», «لأ», and the shop's switch off`, { timeout: 420000 }, async () => {
    const on = await startServer({ raisedGloss: true });
    const off = await startServer(); // (the shop's default: gloss switched off)
    const browser = await loadPlaywright().chromium.launch();
    try {
      const objects = await glossObjects(browser, on);
      const names = { g: ['Glossy card', 'كارت لامع'], p: ['Plain card', 'كارت عادي'] };
      const nm = (k) => names[k][lang === 'ar' ? 1 : 0];
      for (const srv of [on, off]) {
        await publish(srv, objects, names.g[0], names.g[1]);
        await publish(srv, plainOf(objects), names.p[0], names.p[1]);
      }

      // ---- the shop's switch is OFF: no tag, no banner, plain print with its flags ignored ----
      {
        const { ctx, page } = await open(browser, off, { lang, phone });
        await openTemplates(page);
        assert.ok(await page.locator('#template-grid .template-btn').filter({ hasText: nm('g') }).count(), 'the glossy design is listed');
        assert.strictEqual(await page.locator('.tpl-gloss-tag').count(), 0, 'switch off: no tag');
        await useDesign(page, nm('g'));
        assert.strictEqual(await page.locator('#gloss-ready').count() ? await page.isVisible('#gloss-ready') : false, false, 'switch off: no banner');
        const n = await page.evaluate(() => window.__editor.canvas.getObjects().filter((o) => o.gloss || o.glossOnly).length);
        assert.strictEqual(n, 0, 'switch off: its flags are ignored');
        assert.ok(await page.evaluate(() => window.__editor.canvas.getObjects().some((o) => o.name === 'name')), 'and it is on the card as plain print');
        assert.deepStrictEqual(page.errors, []);
        await ctx.close();
      }

      // ---- the switch ON ----
      const { ctx, page } = await open(browser, on, { lang, phone });
      const base = await priceNow(page);
      const S = await served(page);
      await openTemplates(page);
      // The tag: only the glossy design, under its name, in the flow, not over the picture.
      const tags = await page.evaluate(() => [...document.querySelectorAll('#template-grid .template-btn')].map((b) => {
        const tag = b.querySelector('.tpl-gloss-tag'); const img = b.querySelector('img'); const sp = b.querySelector('span'); const cs = tag && getComputedStyle(tag);
        return { name: sp.textContent.trim(), tag: tag ? tag.textContent.trim() : null, tagTop: tag ? tag.getBoundingClientRect().top : 0, spanBottom: sp.getBoundingClientRect().bottom, imgBottom: img.getBoundingClientRect().bottom, pos: cs ? cs.position : '', size: cs ? cs.fontSize : '', weight: cs ? cs.fontWeight : '', bg: cs ? cs.backgroundColor : '', fg: cs ? cs.color : '', insideBtn: tag ? b.contains(tag) : false, btnH: b.getBoundingClientRect().height, tagBottom: tag ? tag.getBoundingClientRect().bottom : 0, btnBottom: b.getBoundingClientRect().bottom };
      }));
      const g = tags.find((x) => x.name === nm('g'));
      const p = tags.find((x) => x.name === nm('p'));
      assert.ok(g && p, `both designs listed: ${JSON.stringify(tags.map((x) => x.name))}`);
      assert.strictEqual(g.tag, lang === 'ar' ? 'لمعة بارزة' : 'Raised gloss');
      assert.strictEqual(p.tag, null, 'a plain design has no tag');
      assert.ok(g.tagTop >= g.spanBottom - 1 && g.tagTop >= g.imgBottom, `the tag is under the name, not over the picture: ${JSON.stringify(g)}`);
      assert.ok(g.insideBtn && g.pos !== 'absolute' && g.pos !== 'fixed', 'in the flow');
      assert.ok(g.tagBottom <= g.btnBottom + 0.5, 'inside its button');
      assert.deepStrictEqual([g.size, g.weight, g.bg, g.fg], ['12px', '700', 'rgb(243, 232, 255)', 'rgb(107, 47, 179)']);
      await shot(page, 'c01a-library-tag', lang, W);

      // A plain ready design: no banner.
      await useDesign(page, nm('p'));
      assert.strictEqual(await page.isVisible('#gloss-ready').catch(() => false), false, 'a plain design opens with no banner');
      await page.evaluate(() => window.__editor.canvas.getObjects().slice().forEach((o) => window.__editor.canvas.remove(o)));

      // The glossy one: the banner.
      await openTemplates(page);
      await useDesign(page, nm('g'));
      await page.waitForSelector('#gloss-ready', { state: 'visible' });
      await page.waitForTimeout(400);
      const bn = await page.evaluate(() => {
        const el = document.getElementById('gloss-ready'); const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
        const E = window.__editor; const c = E.canvas; const v = c.viewportTransform; const cr = c.upperCanvasEl.getBoundingClientRect(); const trim = E.rects().trim;
        const btns = [...el.querySelectorAll('.btn')].map((b) => { const q = b.getBoundingClientRect(); return { text: b.textContent.trim(), h: q.height, top: q.top, left: q.left, w: q.width, primary: b.classList.contains('btn-primary') }; });
        return { text: el.querySelector('.gr-line').textContent.trim(), top: r.top, bottom: r.bottom, left: r.left, right: r.right, border: cs.borderTopColor + ' ' + cs.borderTopWidth, radius: cs.borderTopLeftRadius, bg: cs.backgroundColor, btns,
          // (what the banner must not cover besides the card: the buttons over the top of the stage, and on a computer the docked panel)
          hits: [...document.querySelectorAll('.stage-bar > *, .flyout')].filter((x) => x.offsetParent && x.getBoundingClientRect().width).filter((x) => { const q = x.getBoundingClientRect(); return q.left < r.right - 0.5 && q.right > r.left + 0.5 && q.top < r.bottom - 0.5 && q.bottom > r.top + 0.5; }).map((x) => x.className),
          cardTop: cr.top + trim.y * v[3] + v[5], cardBottom: cr.top + (trim.y + trim.h) * v[3] + v[5], cardLeft: cr.left + trim.x * v[0] + v[4], cardRight: cr.left + (trim.x + trim.w) * v[0] + v[4], vw: window.innerWidth, opts: E.st.options, glossFlags: c.getObjects().filter((o) => o.gloss || o.glossOnly).length };
      });
      const priceText = await money(page, S.front);
      assert.ok(bn.text.includes(priceText), `the banner names what gloss adds (${priceText}): ${bn.text}`);
      if (lang === 'ar') {
        assert.strictEqual(bn.text, `التصميم ده معمول فيه لمعة بارزة (${priceText} زيادة). تشغّلها؟`);
        assert.deepStrictEqual(bn.btns.map((b) => b.text), ['شغّلها', 'لأ، من غير لمعة']);
      } else {
        assert.strictEqual(bn.text, `This design has raised gloss (${priceText} extra). Turn it on?`);
        assert.deepStrictEqual(bn.btns.map((b) => b.text), ['Turn it on', 'No, without gloss']);
      }
      assert.ok(!/يوم|day/i.test(bn.text), 'no days in the banner');
      assert.strictEqual(bn.bg, 'rgb(255, 255, 255)');
      assert.strictEqual(bn.radius, '12px');
      assert.ok(bn.border.includes('1px'), bn.border);
      assert.ok(bn.btns.every((b) => b.h >= 44), `44 px buttons: ${JSON.stringify(bn.btns)}`);
      assert.ok(bn.btns[0].primary && !bn.btns[1].primary);
      assert.ok(bn.btns[1].top >= bn.btns[0].top + bn.btns[0].h - 1, 'stacked');
      assert.ok(bn.bottom <= bn.cardTop + 0.5, `the banner covers nothing of the card: banner bottom ${bn.bottom}, card top ${bn.cardTop}`);
      assert.deepStrictEqual(bn.hits, [], 'nor the buttons over the stage, nor the docked panel on a computer');
      assert.ok(bn.cardLeft >= 0 && bn.cardRight <= bn.vw && bn.cardBottom > bn.cardTop + 30, 'the card is whole and on screen');
      assert.strictEqual(bn.glossFlags, 3, 'the flags came with the design');
      assert.strictEqual(bn.opts.gloss, undefined, 'no gloss chosen');
      assert.strictEqual(await priceNow(page), base, 'the total stays without gloss until she says yes');
      if (phone) assert.ok(await noSideways(page), 'nothing scrolls sideways');
      // Keyboard: both buttons reachable, focus visible.
      await page.focus('#gloss-ready [data-gr="on"]');
      await page.keyboard.press('Tab');
      assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.dataset.gr), 'skip');
      assert.ok(await page.evaluate(() => document.activeElement.matches(':focus-visible')), 'focus is visible');
      await shot(page, 'c01b-ready-banner', lang, W);
      const goneLater = await page.evaluate(() => window.__editor.canvas.getObjects().map((o) => o.name));
      assert.ok(goneLater.includes('name'));

      // «لأ، من غير لمعة»: plain print, flags kept, the banner gone, gloss later brings them back.
      await page.click('#gloss-ready [data-gr="skip"]');
      await page.waitForTimeout(400);
      assert.strictEqual(await page.isVisible('#gloss-ready'), false, 'the banner goes');
      let st = await page.evaluate(() => ({ opts: window.__editor.st.options, flags: window.__editor.canvas.getObjects().filter((o) => o.gloss || o.glossOnly).length, hidden: window.__editor.glossObjects().length }));
      assert.strictEqual(st.opts.gloss, undefined);
      assert.strictEqual(st.flags, 3, 'the flags stay on the objects');
      assert.strictEqual(st.hidden, 0, 'and gloss is hidden while it is off');
      assert.strictEqual(await priceNow(page), base);
      await chip(page, phone, 'front');
      st = await page.evaluate(() => ({ flags: window.__editor.canvas.getObjects().filter((o) => o.gloss || o.glossOnly).length, shown: window.__editor.glossObjects().length }));
      assert.strictEqual(st.shown, 3, 'turning gloss on later brings them back');
      await chip(page, phone, 'none'); // (3 glossed parts: it asks; answered below only to leave the page tidy)
      if (await page.isVisible('dialog.pod-ask')) await page.click('dialog.pod-ask [data-ask-yes]');
      await page.waitForTimeout(400);
      await dropToasts(page);
      // It does not come back for that design in this session, however it is opened again.
      await openTemplates(page);
      await useDesign(page, nm('g'));
      assert.strictEqual(await page.isVisible('#gloss-ready'), false, 'not asked again for that design');

      // «شغّلها»: the same result as the chip (a fresh page for each path, the same design).
      const viaBanner = await (async () => {
        const o = await open(browser, on, { lang, phone, url: `/editor?product=bizcards&library=${encodeURIComponent(await libraryIdOf(on, names.g[0]))}` });
        await o.page.waitForSelector('#gloss-ready', { state: 'visible', timeout: 20000 });
        await o.page.waitForTimeout(500);
        assert.strictEqual(await priceNow(o.page), base, 'opened by its own link: the total is still without gloss');
        await o.page.click('#gloss-ready [data-gr="on"]');
        await o.page.waitForTimeout(900);
        const r = await result(o.page);
        r.toast = await o.page.evaluate(() => [...document.querySelectorAll('#toast-root .toast')].map((x) => x.textContent.trim().replace(/\s+/g, ' ')));
        assert.strictEqual(await o.page.isVisible('#gloss-ready'), false);
        assert.deepStrictEqual(o.page.errors, []);
        await o.ctx.close();
        return r;
      })();
      const viaChip = await (async () => {
        const o = await open(browser, on, { lang, phone, url: `/editor?product=bizcards&library=${encodeURIComponent(await libraryIdOf(on, names.g[0]))}` });
        await o.page.waitForSelector('#gloss-ready', { state: 'visible', timeout: 20000 });
        await o.page.waitForTimeout(500);
        await chip(o.page, phone, 'front', { keepOpen: true });
        const r = await result(o.page);
        r.toast = await o.page.evaluate(() => [...document.querySelectorAll('#toast-root .toast')].map((x) => x.textContent.trim().replace(/\s+/g, ' ')));
        assert.strictEqual(await o.page.isVisible('#gloss-ready'), false, 'gloss turned on with the chip answers the question too');
        await o.ctx.close();
        return r;
      })();
      assert.deepStrictEqual(viaBanner, viaChip, '«شغّلها» is exactly what the chip does');
      assert.strictEqual(viaBanner.opts.gloss, 'front');
      assert.strictEqual(viaBanner.opts.lamination, 'matte', 'matte lamination set');
      assert.ok(viaBanner.toast.some((x) => /matte|مط/.test(x)), `the toast says what changed: ${JSON.stringify(viaBanner.toast)}`);
      assert.strictEqual(viaBanner.price, base + S.front, 'the price is the base plus what gloss adds (the lamination is inside it)');
      assert.strictEqual(viaBanner.shown, 3);
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    } finally {
      await browser.close();
      await on.close();
      await off.close();
    }
  });

  test(`#306 E10 turning gloss off, and both sides to front (${where})`, { timeout: 420000 }, async () => {
    const srv = await startServer({ raisedGloss: true });
    const browser = await loadPlaywright().chromium.launch();
    try {
      const { ctx, page } = await open(browser, srv, { lang, phone });
      const S = await served(page);
      await seed(page);
      // ---- nothing glossed: gloss turns off at once, no question, no toast ----
      await chip(page, phone, 'front');
      await dropToasts(page);
      await chip(page, phone, 'none');
      assert.strictEqual(await page.isVisible('dialog.pod-ask'), false, 'nothing glossed: no question');
      assert.strictEqual(await page.evaluate(() => window.__editor.st.options.gloss), undefined, 'off at once');
      assert.strictEqual(await page.evaluate(() => [...document.querySelectorAll('#toast-root .toast')].some((x) => /gloss is off|اللمعة اتقفلت/.test(x.textContent))), false, 'and no «gloss off» toast');

      // ---- both sides: 3 glossed on the front, 2 on the back ----
      await chip(page, phone, 'both');
      await dropToasts(page);
      await glossOnNames(page, ['name', 'title']);
      await glossRect(page, { x: 0.06, y: 0.06, w: 0.2, h: 0.5 }, 'border');
      await sideTab(page, 'back');
      await seedBack(page);
      await sideTab(page, 'front');
      const counts = await page.evaluate(() => ({ f: window.__editor.glossObjects('front').length, b: window.__editor.glossObjects('back').length }));
      assert.deepStrictEqual(counts, { f: 3, b: 2 });
      const withBoth = await priceNow(page);
      const wordsFront = lang === 'ar'
        ? { title: 'نشيل لمعة الوش الخلفي؟', confirm: 'شيل لمعة الوش الخلفي', keep: 'سيبها', bodyHead: 'اللمعة على الوش الخلفي (حاجتين) هتتشال من طلبك بس هنحتفظ بيها. لو رجّعت «الوجهين» هترجع زي ما كانت. لمعة الوش الأمامي والورق والسلوفان المط هيفضلوا زي ما هم. السعر هيبقى ' }
        : { title: "Remove the back's gloss?", confirm: "Remove the back's gloss", keep: 'Keep it', bodyHead: "The gloss on the back (2 parts) leaves your order but is kept. Choose “Both sides” again and it comes back as it was. The front's gloss and the matte paper and lamination stay. The price becomes " };

      // ---- «الوجهين» to «الأمام» with gloss on the back ----
      await chip(page, phone, 'front', { keepOpen: true });
      await page.waitForSelector('dialog.pod-ask[open]');
      let d = await dialogInfo(page);
      const newTotal = withBoth - S.both + S.front; // (the same card: the gloss price of both sides becomes the front's)
      const newPrice = await money(page, newTotal);
      assert.strictEqual(d.title, wordsFront.title);
      // (Arabic ends on the price, which already ends in «ج.م.»; English "EGP 380" has no stop, so the sentence keeps its own: the build
      // file's Wording table and the picture c02c.)
      assert.strictEqual(d.text, `${wordsFront.bodyHead}${newPrice}${lang === 'ar' ? '' : '.'}`, 'the words end with the new price');
      assert.ok(!/\.\./.test(d.text.replace(/\.\s/g, '. ')) && !/\.{2}$/.test(d.text), `no double full stop: ${d.text}`);
      assert.deepStrictEqual(d.buttons.map((b) => b.text), [wordsFront.confirm, wordsFront.keep]);
      assert.ok(d.buttons.every((b) => b.h >= 44), `44 px buttons: ${JSON.stringify(d.buttons)}`);
      if (phone) assert.ok(d.buttons[1].top >= d.buttons[0].top + d.buttons[0].h - 1, `stacked at 360: ${JSON.stringify(d.buttons)}`);
      else assert.ok(Math.abs(d.buttons[1].top - d.buttons[0].top) < 2, `side by side on a computer: ${JSON.stringify(d.buttons)}`);
      assert.strictEqual(d.focus, wordsFront.keep, 'the safe button has the focus');
      await shot(page, 'c02c-both-to-front', lang, W);
      // Escape = «سيبها»: nothing changes.
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
      assert.strictEqual(await page.isVisible('dialog.pod-ask'), false);
      assert.strictEqual(await page.evaluate(() => window.__editor.st.options.gloss), 'both');
      assert.strictEqual(await priceNow(page), withBoth);
      assert.strictEqual(await page.evaluate(() => window.__editor.glossObjects('back').length), 2);
      // «سيبها» and the backdrop: the same.
      await chip(page, phone, 'front', { keepOpen: true });
      await page.waitForSelector('dialog.pod-ask[open]');
      await page.click('dialog.pod-ask [data-ask-no]');
      await page.waitForTimeout(300);
      assert.strictEqual(await page.evaluate(() => window.__editor.st.options.gloss), 'both', 'keep: nothing changes');
      await chip(page, phone, 'front', { keepOpen: true });
      await page.waitForSelector('dialog.pod-ask[open]');
      await page.mouse.click(3, 3); // the backdrop
      await page.waitForTimeout(300);
      assert.strictEqual(await page.isVisible('dialog.pod-ask'), false);
      assert.strictEqual(await page.evaluate(() => window.__editor.st.options.gloss), 'both', 'the backdrop keeps it');
      // Confirm.
      await dropToasts(page);
      await chip(page, phone, 'front', { keepOpen: true });
      await page.waitForSelector('dialog.pod-ask[open]');
      await page.click('dialog.pod-ask [data-ask-yes]');
      await page.waitForTimeout(600);
      if (phone) await closeSheet(page);
      assert.strictEqual(await page.evaluate(() => window.__editor.st.options.gloss), 'front');
      assert.strictEqual(await priceNow(page), newTotal, 'the price is the one the question named');
      assert.deepStrictEqual(await page.evaluate(() => ({ f: window.__editor.glossObjects('front').length, b: window.__editor.glossObjects('back').length, kept: window.__editor.st.designs.back.filter((o) => o.gloss || o.glossOnly).length })), { f: 3, b: 0, kept: 2 }, "the back's gloss is hidden, never deleted");
      assert.strictEqual(await page.evaluate(() => [...document.querySelectorAll('#toast-root .toast')].some((x) => /gloss is off|اللمعة اتقفلت/.test(x.textContent))), false, 'no toast after it (not drawn)');
      // «الوجهين» again: nothing leaves, so no question; the back's gloss is back as it was.
      await chip(page, phone, 'both');
      assert.strictEqual(await page.isVisible('dialog.pod-ask'), false);
      assert.deepStrictEqual(await page.evaluate(() => [window.__editor.glossObjects('front').length, window.__editor.glossObjects('back').length]), [3, 2]);
      assert.strictEqual(await priceNow(page), withBoth);
      await dropToasts(page);

      // ---- gloss off with 5 glossed parts (3 + 2, all sides) ----
      const wordsOff = (n) => (lang === 'ar'
        ? { title: 'نقفل اللمعة؟', confirm: 'اقفل اللمعة', keep: 'سيبها', body: `اللمعة على ${n} هتتشال من طلبك بس هنحتفظ بيها. لو شغّلتها تاني هترجع زي ما كانت. الورق والسلوفان المط هيفضلوا زي ما هم.`, done: 'اللمعة اتقفلت. هنفتكر اختياراتك لو شغّلتها تاني.' }
        : { title: 'Turn gloss off?', confirm: 'Turn gloss off', keep: 'Keep it', body: `The gloss on ${n} leaves your order but is kept. Turn it on again and it comes back as it was. The matte paper and lamination stay.`, done: 'Gloss is off. We keep your choices if you turn it on again.' });
      const five = lang === 'ar' ? '٥ حاجات' : '5 parts';
      await chip(page, phone, 'none', { keepOpen: true });
      await page.waitForSelector('dialog.pod-ask[open]');
      d = await dialogInfo(page);
      assert.strictEqual(d.title, wordsOff().title);
      assert.strictEqual(d.text, wordsOff(five).body);
      assert.deepStrictEqual(d.buttons.map((b) => b.text), [wordsOff().confirm, wordsOff().keep]);
      assert.ok(d.buttons.every((b) => b.h >= 44));
      if (phone) assert.ok(d.buttons[1].top >= d.buttons[0].top + d.buttons[0].h - 1, 'stacked at 360');
      await shot(page, 'c02a-turn-off-confirm', lang, W);
      if (!phone) await shot(page, 'c02a-turn-off-confirm', lang, 1366);
      // keep: nothing changes
      await page.click('dialog.pod-ask [data-ask-no]');
      await page.waitForTimeout(300);
      assert.strictEqual(await page.evaluate(() => window.__editor.st.options.gloss), 'both');
      assert.strictEqual(await priceNow(page), withBoth);
      // confirm: off, the price drops by the gloss price, the matte lamination stays and keeps its own price
      await chip(page, phone, 'none', { keepOpen: true });
      await page.waitForSelector('dialog.pod-ask[open]');
      await page.click('dialog.pod-ask [data-ask-yes]');
      await page.waitForTimeout(700);
      assert.strictEqual(await page.evaluate(() => window.__editor.st.options.gloss), undefined, 'off');
      assert.strictEqual(await page.evaluate(() => window.__editor.st.options.lamination), 'matte', 'the matte lamination stays');
      assert.strictEqual(await priceNow(page), withBoth - S.both + S.matte, 'the price drops by the gloss price and keeps the lamination its own');
      assert.ok(S.matte > 0 && S.both > S.matte);
      assert.deepStrictEqual(await page.evaluate(() => [window.__editor.canvas.getObjects().filter((o) => o.gloss || o.glossOnly).length, window.__editor.st.designs.back.filter((o) => o.gloss || o.glossOnly).length]), [3, 2], 'nothing is deleted');
      const toast = await page.evaluate(() => { const x = [...document.querySelectorAll('#toast-root .toast')].find((q) => q.dataset.glossChanged); return x ? { text: x.querySelector('span, .toast-text') ? x.textContent.trim().replace(/\s+/g, ' ') : x.textContent.trim(), buttons: [...x.querySelectorAll('button')].map((b) => b.textContent.trim()) } : null; });
      assert.ok(toast, 'the toast');
      assert.ok(toast.text.includes(wordsOff().done), `the toast words: ${toast.text}`);
      assert.ok(toast.buttons.includes(lang === 'ar' ? 'تراجع' : 'Undo'), JSON.stringify(toast));
      await shot(page, 'c02b-turn-off-toast', lang, W);
      // undo = gloss back on, as it was
      await page.evaluate(() => [...document.querySelectorAll('#toast-root .toast button')].find((b) => /Undo|تراجع/.test(b.textContent)).click());
      await page.waitForTimeout(500);
      assert.strictEqual(await page.evaluate(() => window.__editor.st.options.gloss), 'both');
      assert.strictEqual(await priceNow(page), withBoth);
      assert.deepStrictEqual(await page.evaluate(() => [window.__editor.glossObjects('front').length, window.__editor.glossObjects('back').length]), [3, 2]);

      // ---- one glossed part: the singular words ----
      await page.evaluate(() => { const E = window.__editor; for (const o of E.canvas.getObjects()) { delete o.gloss; delete o.glossOnly; o.dirty = true; } E.canvas.getObjects().filter((o) => o.name === 'border').forEach((o) => E.canvas.remove(o)); E.st.designs.back.forEach((o) => { delete o.gloss; delete o.glossOnly; }); });
      await glossOnNames(page, ['name']);
      await dropToasts(page);
      await chip(page, phone, 'none', { keepOpen: true });
      await page.waitForSelector('dialog.pod-ask[open]');
      d = await dialogInfo(page);
      assert.strictEqual(d.text, wordsOff(lang === 'ar' ? 'حاجة واحدة' : 'one part').body, d.text);
      await page.click('dialog.pod-ask [data-ask-no]');
      assert.ok(await noSideways(page) || !phone === true);
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    } finally {
      await browser.close();
      await srv.close();
    }
  });
}

/** The Arabic plural forms of the question's words, from the strings themselves: 1, 2, 3 to 10 and 11 and over. */
test('#306 E10 the question\'s words: one / two / few / many forms in Arabic, one wording for English, the price kept last', async () => {
  global.window = {};
  require('../../public/js/i18n-gloss.js');
  const S = global.window.POD_STRINGS;
  for (const base of ['gloss.off.body', 'gloss.front.body']) {
    for (const f of ['one', 'two', 'few', 'many']) assert.ok(S[`${base}.${f}`], `${base}.${f}`);
    assert.ok(S[`${base}.few`][1].includes('{n} حاجات') && S[`${base}.many`][1].includes('{n} حاجة') && S[`${base}.two`][1].includes('حاجتين') && S[`${base}.one`][1].includes('حاجة واحدة'), base);
  }
  for (const f of ['one', 'two', 'few', 'many']) {
    assert.ok(S[`gloss.front.body.${f}`][1].endsWith('{price}'), 'Arabic: the new price ends the sentence, with no full stop after it («ج.م.» has one)');
    assert.ok(S[`gloss.front.body.${f}`][0].endsWith('{price}.'), 'English: the sentence keeps its full stop after the price ("EGP 380" has none)');
  }
  delete global.window;
});

// ---------------------------------------------------------------------------------------------------------------------------------------------
async function libraryIdOf(srv, nameEn) {
  const r = await (await fetch(`${srv.base}/api/library?for=editor`)).json();
  const d = r.designs.find((x) => x.name.en === nameEn);
  assert.ok(d, `${nameEn} is listed`);
  return d.id;
}
/** What the screen shows after gloss is turned on: the options, the price, the glossed parts shown. */
const result = (page) => page.evaluate(() => {
  const E = window.__editor;
  return { opts: E.st.options, price: Number((String(document.getElementById('price').textContent).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).match(/\d+(\.\d+)?/) || [])[0]), shown: E.glossObjects().length, color: E.st.colorId };
});
/** A glossed text and a gloss-only border on the back (2 parts). */
async function seedBack(page) {
  await page.evaluate(() => {
    const E = window.__editor; const c = E.canvas; const r = E.rects().trim;
    const ar = localStorage.getItem('pod-lang') === 'ar';
    const t = new fabric.IText(ar ? 'ابدع' : 'Ebda3', { left: r.x + r.w * 0.4, top: r.y + r.h * 0.4, fontSize: r.w * 0.07, fontFamily: ar ? 'Cairo' : 'Montserrat', fill: '#1b2230', originX: 'left', originY: 'top', name: 'backname' });
    t.gloss = true; c.add(t);
    const b = new fabric.Rect({ left: r.x + r.w * 0.06, top: r.y + r.h * 0.7, width: r.w * 0.3, height: r.h * 0.2, fill: '#000', originX: 'left', originY: 'top', name: 'backborder' });
    b.gloss = true; b.glossOnly = true; c.add(b);
    c.discardActiveObject(); c.requestRenderAll(); c.fire('object:modified', { target: t });
  });
}
