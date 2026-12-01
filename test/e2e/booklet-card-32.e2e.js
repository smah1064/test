'use strict';

// A 32-page booklet on the job card (Management, 1 Dec 2026): the 32 pages were squeezed into thin strips side by
// side, the specs said the same print line 32 times, and the files showed 163 buttons with 33 «موصى به». Now: the
// cover large and every page small with its number (readable, each opening the viewer at that page), one print
// line, the booklet's files first with the only «موصى به», and each page's own files folded under one line.
// Desktop and a phone.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { getProduct } = require('../../src/products');

const page = (k, w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 40 + (k * 7) % 200, g: 90, b: 160, alpha: 1 } } }).png().toBuffer();

test('a 32-page booklet\'s job card: cover + numbered pages, one print line, one «موصى به», page files folded', { timeout: 240000 }, async () => {
  const srv = await startServer();
  const post = (u, b) => fetch(srv.base + u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const p = getProduct('booklets');
    assert.strictEqual(p.sides.length, 32);
    const sides = Object.fromEntries(p.sides.map((s) => [s.id, { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } }]));
    const r = await (await post('/api/designs', { productId: 'booklets', color: p.colors[0].id, size: '32-50', sides })).json();
    assert.ok(r.files, JSON.stringify(r));
    for (const name of r.files) {
      const k = p.sides.findIndex((s) => name.startsWith(`${s.id}-`));
      const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>') : name.includes('print') ? await page(k, 1520, 2140) : await page(k, 120, 170);
      await fetch(`${srv.base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
    }
    assert.strictEqual((await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } })).status, 200);
    const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
    const proof = (await (await fetch(`${srv.base}/api/designs/${r.id}/proof`)).json()).proofHash;
    const o = await (await post('/api/orders', { customer: { name: 'منى علي', phone: '01012345678', governorate: 'cairo', city: 'مدينة نصر', address: '3 شارع 9' }, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash: proof } } })).json();
    const item = o.items[0].id;
    const token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
    const st = await fetch(`${srv.base}/api/admin/items/${item}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ status: 'queued' }) });
    assert.strictEqual(st.status, 200, await st.text());

    for (const vp of [{ width: 1366, height: 900 }, { width: 390, height: 844 }]) {
      const ctx = await browser.newContext({ viewport: vp });
      await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
      const pg = await ctx.newPage();
      const errors = [];
      pg.on('pageerror', (e) => errors.push(String(e)));
      await pg.goto(`${srv.base}/admin`);
      await pg.fill('#password', 'secret');
      await pg.click('#login button[type=submit]');
      await pg.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
      await goTab(pg, 'queue');
      // The queue row: the pages counted («٣٢ صفحة»), not 32 names in a row (Management, 1 Dec 2026).
      const row = await pg.textContent(`[data-job-row="${item}"]`);
      assert.match(row, /٣٢ صفحة/, row);
      assert.doesNotMatch(row, /صفحة ٢ \+|صفحة ٣١/, row);
      await pg.click(`[data-job-row="${item}"] [data-toggle-item]`);
      await pg.waitForSelector('#na-panel .na-pages');
      const seen = await pg.evaluate(() => {
        const P = document.getElementById('na-panel');
        const cover = P.querySelector('.na-pages-cover img').getBoundingClientRect();
        const pages = [...P.querySelectorAll('.na-pages-grid button')];
        return {
          shots: P.querySelectorAll('.na-shot').length,
          cover: cover.width,
          pages: pages.length,
          narrowest: Math.min(...pages.map((b) => b.querySelector('img').getBoundingClientRect().width)),
          numbers: pages.map((b) => b.querySelector('span').textContent.trim()),
          at: pages.map((b) => b.dataset.zoomAt),
          printLines: [...P.querySelectorAll('dl.spec dt')].filter((d) => /طباعة/.test(d.textContent) && !/طريقة/.test(d.textContent)).map((d) => d.textContent.trim()),
          rec: P.querySelectorAll('.rec').length,
          recFile: (P.querySelector('.rec') || {}).parentElement ? P.querySelector('.rec').parentElement.dataset.download : '',
          folded: P.querySelector('details.pages-files') ? !P.querySelector('details.pages-files').open : null,
          inFold: P.querySelectorAll('details.pages-files [data-download]').length,
          outside: [...P.querySelectorAll('[data-download]')].filter((b) => !b.closest('details.pages-files')).length,
          sideways: document.documentElement.scrollWidth > window.innerWidth + 1,
        };
      });
      const where = `${vp.width}px: ${JSON.stringify(seen)}`;
      assert.strictEqual(seen.shots, 0, where);
      assert.ok(seen.cover >= 180, where);
      assert.strictEqual(seen.pages, 32, where);
      assert.ok(seen.narrowest >= 56, `every page readable, ${where}`);
      assert.deepStrictEqual(seen.numbers, Array.from({ length: 32 }, (_, k) => (k + 1).toLocaleString('ar-EG')), where);
      assert.deepStrictEqual(seen.at, Array.from({ length: 32 }, (_, k) => String(k)), where);
      assert.deepStrictEqual(seen.printLines, ['طباعة كل الصفحات (٣٢)'], where);
      assert.strictEqual(seen.rec, 1, where);
      assert.match(seen.recFile, /format=booklet-pdf$/, where);
      assert.strictEqual(seen.folded, true, where);
      assert.ok(seen.inFold >= 32 && seen.outside <= 6, where);
      assert.strictEqual(seen.sideways, false, where);
      // A page opens the large viewer at that page.
      await pg.click('#na-panel .na-pages-grid button:nth-child(5)');
      await pg.waitForSelector('.na-zoom .view img');
      assert.match(await pg.textContent('.na-zoom'), /٥/, 'opened at page 5');
      await pg.click('.na-zoom [data-zx]');
      await pg.waitForSelector('.na-zoom', { state: 'detached' });
      assert.deepStrictEqual(errors, [], where);
      await ctx.close();
    }
  } finally {
    await browser.close();
    await srv.close();
  }
});
