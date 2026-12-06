'use strict';

/*
 * #340 (#306's raised gloss moved onto the finishes of letterheads and folders): what the TEAM sees of an order with a finish in the
 * dashboard, in a real browser (Arabic computer 1366 x 900, English phone 360 x 780). The server side (the mask PDF, the downloads, the
 * send, the job text) is tested in test/finish-printer.test.js; this guards the job panel drawn from it.
 *
 * What this guards ("The printer's files"; build file "the dashboard"):
 *  - a letterhead of 1,000 with a finished name (spot UV) and a finish-only bar, made in the editor and ordered: the job panel lists the
 *    front's print files as before (the PDF with crop marks first and recommended) and, for the finish layer `fin-spotuv-front`, exactly
 *    «ماسك التشطيب PDF» (first, recommended) and PNG;
 *  - the mask PDF downloads as a PDF named `..._SPOTUV.pdf`;
 *  - the specs say the print side's colour (sRGB) but not a mask's: a mask is black K100 for the printer, not a colour picture;
 *  - no page errors, nothing scrolls sideways on the phone.
 * Run: PREVIEW_LOCK=off node --test test/e2e/finish-dashboard.e2e.js
 */
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, goTab } = require('./helpers');

/** The editor for a letterhead (1,000 copies), answering today's "please check" sheet with «أضف للسلة برضه»; errors on `page.errors`. */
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
  await page.goto(`${srv.base}/editor?product=letterhead`);
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
  await page.waitForTimeout(500);
  await page.evaluate(() => { const b = document.querySelector('#sizes [data-size="1000"]'); if (b) b.click(); }); // (#340: finishes start at 1,000 copies)
  await page.waitForFunction(() => window.__editor.st.sizeId === '1000');
  await page.waitForTimeout(300);
  return { ctx, page };
}

/** The letterhead: a name with spot UV and a finish-only bar well inside the no-finish band. */
async function glossCard(page) {
  await page.evaluate(() => {
    const E = window.__editor; const r = E.rects().trim;
    const ar = localStorage.getItem('pod-lang') === 'ar';
    const o = new fabric.IText(ar ? 'منة حسن' : 'Menna Hassan', { left: r.x + r.w * 0.38, top: r.y + r.h * 0.12, fontSize: r.w * 0.07, fontWeight: 'bold', fontFamily: ar ? 'Cairo' : 'Montserrat', fill: '#1b2230', originX: 'left', originY: 'top', name: 'name' });
    E.canvas.add(o); E.canvas.discardActiveObject(); E.canvas.requestRenderAll();
  });
  await page.click('#method-chips [data-method="gloss"]');
  await page.waitForTimeout(300);
  await page.evaluate(() => { const c = window.__editor.canvas; const o = c.getObjects().find((x) => x.name === 'name'); o.finish = 'spotuv'; o.dirty = true; c.requestRenderAll(); c.fire('object:modified', { target: o }); });
  await page.evaluate(() => {
    const E = window.__editor; const r = E.rects().trim; const mm = E.rects().u / 25.4;
    const o = new fabric.Rect({ left: r.x + 20 * mm, top: r.y + 250 * mm, width: r.w - 40 * mm, height: 12 * mm, fill: '#000', originX: 'left', originY: 'top', name: 'Bar' });
    o.finish = 'spotuv'; o.finishOnly = true; E.canvas.add(o); E.canvas.discardActiveObject(); E.canvas.requestRenderAll(); E.canvas.fire('object:modified', { target: o });
  });
  await page.waitForTimeout(300);
}

for (const [lang, phone] of [['ar', false], ['en', true]]) {
  test(`#340 the dashboard's job panel for a finish order: the mask file, its download, no sRGB on a mask (${lang === 'ar' ? 'Arabic computer 1366' : 'English phone 360'})`, { timeout: 360000 }, async () => {
    const srv = await startServer({ finishes: true });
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
      assert.deepStrictEqual(proof.sides.map((s) => s.id), ['front'], 'the finish layer is no printed side');
      assert.deepStrictEqual(proof.sides[0].finishes.map((f) => f.pass), ['spotuv'], 'it is on the printed side, as its finishes');
      const o = await post('/api/orders', { customer: { name: 'Mona Adel', phone: '01011112222', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [entry.designId], expectedTotal: q.total, approvals: { [entry.designId]: { proofHash: proof.proofHash, finishes: true } } });
      assert.strictEqual(o.status, 201, await o.clone().text());
      // (#340 F3 c, Management's answer 32: an order with finishes waits in «المراجعة» first; the team approves it there.)
      const placed = await o.json();
      assert.strictEqual(placed.items[0].status, 'review');
      const tok = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
      const ok = await fetch(`${srv.base}/api/admin/items/${placed.items[0].id}/review`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` }, body: JSON.stringify({ action: 'approve' }) });
      assert.strictEqual(ok.status, 200, await ok.clone().text());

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
      for (const side of ['fin-spotuv-front']) {
        assert.deepStrictEqual(of(side).map((f) => [f.fmt, f.primary]), [['gloss-pdf', true], ['png', false]], `${side}: the mask PDF (recommended), then PNG, nothing else`);
        // (The dashboard downloads with its own sign-in header: click the button, as the team does.)
        const [dl] = await Promise.all([ap.waitForEvent('download', { timeout: 60000 }), ap.click(`#na-panel [data-download="${of(side)[0].url}"]`)]);
        assert.match(dl.suggestedFilename(), /-letterhead-front_02_SPOTUV\.pdf$/, `${side}: the mask PDF downloads with its name`);
        const head = require('fs').readFileSync(await dl.path()).subarray(0, 5).toString();
        assert.strictEqual(head, '%PDF-', `${side}: it is a PDF`);
      }
      // The specs: the print side says sRGB, a mask does not (it is black K100 for the printer).
      const specs = await ap.$$eval('#na-panel dt', (dts) => dts.map((dt) => [dt.textContent.trim(), (dt.nextElementSibling && dt.nextElementSibling.textContent || '').replace(/\s+/g, ' ').trim()]));
      const glossWord = lang === 'ar' ? 'لمعة' : 'gloss'; // (the pass's name: «لمعة مسطّحة» / "Flat gloss")
      const maskSpecs = specs.filter(([k, v]) => k.toLowerCase().includes(glossWord) && /DPI/.test(v));
      const printSpecs = specs.filter(([k, v]) => !k.toLowerCase().includes(glossWord) && /DPI/.test(v));
      assert.strictEqual(maskSpecs.length, 1, `a spec line per mask: ${JSON.stringify(specs)}`);
      // (A letterhead's mask is made at 600 ppi lowered to the phone canvas limit of 16 million pixels: about 407 ppi on A4, so a range, not a fixed 600.)
      const maskDpi = (v) => Number((/(\d+) DPI/.exec(v) || [])[1]);
      assert.ok(maskSpecs.every(([, v]) => !/sRGB/.test(v) && maskDpi(v) >= 400 && maskDpi(v) <= 600), `no sRGB on a mask: ${JSON.stringify(maskSpecs)}`);
      assert.ok(printSpecs.length >= 1 && printSpecs.every(([, v]) => /sRGB/.test(v)), `the print side keeps sRGB: ${JSON.stringify(printSpecs)}`);
      if (phone) assert.ok(await ap.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'nothing scrolls sideways');
      assert.deepStrictEqual(ap.errors, []);
      await a.close();
    } finally { await browser.close(); await srv.close(); }
  });
}
