'use strict';

/*
 * #306 (3D raised gloss, «لمعة بارزة 3D»): what the TEAM sees of a gloss order in the dashboard, in a real browser (Arabic
 * computer 1366 x 900, English phone 360 x 780). The server side (the mask PDF, the downloads, the send, the job text) is
 * tested in test/gloss-printer.test.js; this guards the job panel drawn from it.
 *
 * What this guards (stage C, "The printer's files"; build file "the dashboard"):
 *  - a business card with gloss on both sides (a glossed name on the front, a gloss-only border on a back with no print),
 *    made in the editor and ordered: the job panel lists the front's print files as before (the PDF with crop marks first and
 *    recommended) and, for each gloss layer, exactly «ماسك اللمعة PDF» (first, recommended) and PNG;
 *  - each mask PDF downloads as a PDF;
 *  - the specs say the print side's colour (sRGB) but not a mask's: a mask is black K100 for the printer, not a colour
 *    picture (fixed 5 Dec 2026);
 *  - no page errors, nothing scrolls sideways on the phone.
 * Run: PREVIEW_LOCK=off node --test test/e2e/gloss-dashboard.e2e.js
 */
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, goTab } = require('./helpers');

/** The editor for a business card, answering today's "please check" sheet with «أضف للسلة برضه»; errors on `page.errors`. */
async function openEditor(browser, srv, lang) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, deviceScaleFactor: 1 });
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
  await page.goto(`${srv.base}/editor?product=bizcards`);
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
  await page.waitForTimeout(500);
  return { ctx, page };
}

/** The card: a glossed name on the front; on the back, no print, only a gloss-only border well inside the no-gloss band. */
async function glossCard(page) {
  await page.evaluate(() => {
    const E = window.__editor; const r = E.rects().trim;
    const ar = localStorage.getItem('pod-lang') === 'ar';
    const o = new fabric.IText(ar ? 'منة حسن' : 'Menna Hassan', { left: r.x + r.w * 0.38, top: r.y + r.h * 0.12, fontSize: r.w * 0.07, fontWeight: 'bold', fontFamily: ar ? 'Cairo' : 'Montserrat', fill: '#1b2230', originX: 'left', originY: 'top', name: 'name' });
    E.canvas.add(o); E.canvas.discardActiveObject(); E.canvas.requestRenderAll();
  });
  await page.click('.gloss-chip[data-choice="both"]');
  await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelectorAll('#toast-root .toast').forEach((x) => x.remove()));
  await page.click('#method-chips [data-method="gloss"]');
  await page.waitForTimeout(300);
  await page.evaluate(() => { const c = window.__editor.canvas; const o = c.getObjects().find((x) => x.name === 'name'); o.gloss = true; o.dirty = true; c.requestRenderAll(); c.fire('object:modified', { target: o }); });
  await page.click('#side-tabs [data-side="back"]');
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    const E = window.__editor; const r = E.rects().trim; const mm = E.rects().u / 25.4;
    const o = new fabric.Rect({ left: r.x + 6 * mm, top: r.y + 6 * mm, width: r.w - 12 * mm, height: r.h - 12 * mm, fill: '', stroke: '#000', strokeWidth: 1.2 * mm, originX: 'left', originY: 'top', name: 'Border' });
    o.gloss = true; o.glossOnly = true; E.canvas.add(o); E.canvas.discardActiveObject(); E.canvas.requestRenderAll(); E.canvas.fire('object:modified', { target: o });
  });
  await page.click('#side-tabs [data-side="front"]');
  await page.waitForTimeout(400);
}

for (const [lang, phone] of [['ar', false], ['en', true]]) {
  test(`#306 the dashboard's job panel for a gloss order: the mask files, their downloads, no sRGB on a mask (${lang === 'ar' ? 'Arabic computer 1366' : 'English phone 360'})`, { timeout: 360000 }, async () => {
    const srv = await startServer({ raisedGloss: true });
    const browser = await loadPlaywright().chromium.launch();
    try {
      // The customer: design, add to cart (the real masks are made and uploaded by the editor), order.
      const { ctx, page } = await openEditor(browser, srv, lang);
      await glossCard(page);
      await page.click('#add-to-cart');
      await page.waitForURL(/\/cart/, { timeout: 120000 });
      const entry = await page.evaluate(() => JSON.parse(localStorage.getItem('pod-cart-v2') || '[]')[0]);
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
      const post = (u, b) => fetch(srv.base + u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
      const q = await (await post('/api/cart/quote', { designIds: [entry.designId] })).json();
      const proof = await (await fetch(`${srv.base}/api/designs/${entry.designId}/proof`)).json();
      assert.deepStrictEqual(proof.sides.map((s) => s.id), ['front'], 'the back has no print, so it is not a printed side');
      assert.deepStrictEqual((proof.gloss.bare || []).map((s) => s.id), ['back'], 'it is the proof\'s side with gloss and no print');
      const o = await post('/api/orders', { customer: { name: 'Mona Adel', phone: '01011112222', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [entry.designId], expectedTotal: q.total, approvals: { [entry.designId]: { proofHash: proof.proofHash } } });
      assert.strictEqual(o.status, 201, await o.clone().text());

      // The team: the job panel.
      const a = await browser.newContext({ viewport: { width: phone ? 360 : 1366, height: phone ? 780 : 900 }, acceptDownloads: true, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
      await a.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
      const ap = await a.newPage();
      ap.errors = [];
      ap.on('pageerror', (e) => ap.errors.push(String(e)));
      await ap.goto(`${srv.base}/admin`);
      await ap.fill('#password', 'secret');
      await ap.click('#login button[type=submit]');
      await ap.waitForSelector('#dash:not([hidden])');
      await goTab(ap, 'queue');
      await ap.waitForSelector('#tab-queue [data-toggle-item]', { timeout: 20000 });
      await ap.click('#tab-queue [data-toggle-item]');
      await ap.waitForSelector('#na-panel.na-panel-job', { timeout: 20000 });
      await ap.waitForTimeout(500);
      const files = await ap.$$eval('#na-panel [data-download]', (els) => els.map((e) => {
        const m = /\/([\w-]+)\?format=([\w-]+)/.exec(e.getAttribute('data-download')) || [];
        return { side: m[1], fmt: m[2], primary: e.classList.contains('btn-primary'), url: e.getAttribute('data-download') };
      }));
      const of = (side) => files.filter((f) => f.side === side);
      assert.strictEqual(of('front')[0].fmt, 'pdf-marks', 'the print side as before: the PDF with crop marks first');
      assert.ok(of('front')[0].primary);
      for (const side of ['gloss-front', 'gloss-back']) {
        assert.deepStrictEqual(of(side).map((f) => [f.fmt, f.primary]), [['gloss-pdf', true], ['png', false]], `${side}: the mask PDF (recommended), then PNG, nothing else`);
        // (The dashboard downloads with its own sign-in header: click the button, as the team does.)
        const [dl] = await Promise.all([ap.waitForEvent('download', { timeout: 60000 }), ap.click(`#na-panel [data-download="${of(side)[0].url}"]`)]);
        assert.match(dl.suggestedFilename(), /_GLOSS\.pdf$/, `${side}: the mask PDF downloads with its name`);
        const head = require('fs').readFileSync(await dl.path()).subarray(0, 5).toString();
        assert.strictEqual(head, '%PDF-', `${side}: it is a PDF`);
      }
      // The specs: the print side says sRGB, a mask does not (it is black K100 for the printer).
      const specs = await ap.$$eval('#na-panel dt', (dts) => dts.map((dt) => [dt.textContent.trim(), (dt.nextElementSibling && dt.nextElementSibling.textContent || '').replace(/\s+/g, ' ').trim()]));
      const glossWord = lang === 'ar' ? 'لمعة' : 'gloss';
      const maskSpecs = specs.filter(([k, v]) => k.toLowerCase().includes(glossWord) && /DPI/.test(v));
      const printSpecs = specs.filter(([k, v]) => !k.toLowerCase().includes(glossWord) && /DPI/.test(v));
      assert.strictEqual(maskSpecs.length, 2, `a spec line per mask: ${JSON.stringify(specs)}`);
      assert.ok(maskSpecs.every(([, v]) => !/sRGB/.test(v) && /600 DPI/.test(v)), `no sRGB on a mask: ${JSON.stringify(maskSpecs)}`);
      assert.ok(printSpecs.length >= 1 && printSpecs.every(([, v]) => /sRGB/.test(v)), `the print side keeps sRGB: ${JSON.stringify(printSpecs)}`);
      if (phone) assert.ok(await ap.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'nothing scrolls sideways');
      assert.deepStrictEqual(ap.errors, []);
      await a.close();
    } finally { await browser.close(); await srv.close(); }
  });
}
