'use strict';

// Print production, 28 Nov 2026: the dashboard offers the white-ink layer for a white-backed UV piece, and only
// mirrored files (the mirrored PDF recommended) for a clear sticker stuck inside the glass.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

test('dashboard: UV white layer and mirrored files where the item needs them', { timeout: 120000 }, async () => {
  const srv = await startServer({ requireApproval: false });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();
    const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const make = async (body) => {
      const res = await post('/api/designs', { sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } }, ...body });
      const r = await res.json();
      assert.strictEqual(res.status, 201, JSON.stringify(r));
      for (const name of r.files) {
        const data = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(1200, 420) : await png(60, 72);
        await fetch(`${srv.base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: data });
      }
      const done = await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
      assert.strictEqual(done.status, 200, await done.clone().text());
      return done.json();
    };
    const { products } = await (await fetch(`${srv.base}/api/products`)).json();
    const size = (id) => products.find((p) => p.id === id).sizes[0].id;
    const plate = await make({ productId: 'acrylicnameplate', color: 'clear', size: size('acrylicnameplate'), options: { backing: 'white' } });
    const sticker = await make({ productId: 'windowstickers', color: 'clearin', size: size('windowstickers') });
    // A folded card (its flat sheet) and a sticker sheet (its cut lines).
    const card = await make({ productId: 'foldedcards', color: products.find((p) => p.id === 'foldedcards').colors[0].id, size: size('foldedcards') });
    const stickers = await make({ productId: 'stickersheet', color: products.find((p) => p.id === 'stickersheet').colors[0].id, size: size('stickersheet') });
    const customer = { name: 'Mona', phone: '01011112222', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' };
    for (const d of [plate, sticker, card, stickers]) {
      const q = await (await post('/api/cart/quote', { designIds: [d.id] })).json();
      const o = await post('/api/orders', { customer, designIds: [d.id], expectedTotal: q.total });
      assert.strictEqual(o.status, 201, await o.clone().text());
    }
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'en'); } catch (e) { /* ignore */ } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(`${srv.base}/admin`);
    await page.fill('#password', 'secret');
    await page.click('#login button[type=submit]');
    await page.waitForSelector('#dash:not([hidden])');
    await goTab(page, 'queue'); // (everyone lands on Today: the work queue is one click away, QA #67)
    await page.waitForSelector('.queue-row', { timeout: 20000 });
    // (A job's print files are in its card beside the list, QA #67: the cards opened one at a time until the design's.)
    const formatsOf = async (d) => {
      const sel = `#na-panel [data-download*="/${d.id}/front?format="]`;
      if (!(await page.$(sel))) {
        const ids = await page.$$eval('#tab-queue [data-toggle-item]', (bs) => bs.map((b) => b.dataset.toggleItem));
        for (const id of ids) {
          if (await page.$('#na-panel')) {
            await page.click('#na-panel [data-panel-close]');
            await page.waitForSelector('#na-panel', { state: 'detached' });
          }
          await page.click(`#tab-queue [data-toggle-item="${id}"]`);
          await page.waitForSelector('#na-panel.na-panel-job');
          if (await page.$(sel)) break;
        }
        await page.waitForSelector(sel, { timeout: 15000 });
      }
      return page.$$eval(sel, (els) => els.map((e) => [/format=([\w-]+)/.exec(e.getAttribute('data-download'))[1], e.classList.contains('btn-primary')]));
    };
    const st = await formatsOf(sticker);
    const names = st.map((x) => x[0]);
    assert.ok(names.includes('pdf-mirror') && names.includes('png-mirror'), names.join(' '));
    assert.ok(!names.includes('pdf') && !names.includes('pdf-marks') && !names.includes('png'), `no unmirrored print file: ${names.join(' ')}`);
    assert.deepStrictEqual(st.filter((x) => x[1]).map((x) => x[0]), ['pdf-mirror'], 'the mirrored PDF is the recommended one');
    assert.ok(!names.includes('uv-white'));
    const pl = (await formatsOf(plate)).map((x) => x[0]);
    assert.ok(pl.includes('uv-white') && pl.includes('pdf'), pl.join(' '));
    assert.match(await page.textContent(`[data-download*="/${plate.id}/front?format=uv-white"]`), /UV white layer/);
    const cd = await formatsOf(card);
    assert.deepStrictEqual(cd.filter((x) => x[1]).map((x) => x[0]), ['fold-pdf'], `the flat sheet is the recommended file: ${JSON.stringify(cd)}`);
    assert.match(await page.textContent(`[data-download*="/${card.id}/front?format=fold-pdf"]`), /Flat sheet with fold marks/);
    const ss = (await formatsOf(stickers)).map((x) => x[0]);
    assert.ok(ss.includes('cut-shape-svg') && ss.includes('cut-contour-svg'), ss.join(' '));
    assert.ok(!pl.includes('cut-shape-svg') && !pl.includes('fold-pdf'), 'not on the nameplate');
    assert.doesNotMatch(await page.textContent('#dash') + await page.textContent('#na-panel'), /fmt\.|admin\.foldFiles/, 'every label has its words');
    assert.deepStrictEqual(errors, []);
    await ctx.close();
  } finally {
    await browser.close();
    await srv.close();
  }
});
