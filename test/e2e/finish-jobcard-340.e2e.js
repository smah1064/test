'use strict';

const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');

const CUSTOMER = { name: 'Laila Samir', phone: '01055556666', governorate: 'cairo', city: 'Maadi', address: '3 Street 9' };
const FIN = { productId: 'letterhead', color: 'white', size: '1000' };
const EDITOR = { editor: { objects: [{ type: 'i-text', text: 'Sara' }] } };
const block = (w, h, c) => sharp({ create: { width: w, height: h, channels: 4, background: c } }).png().toBuffer();

/** A server, its JSON helpers and an admin token. `extra`: createApp options. */
async function boot(extra) {
  const srv = await startServer(extra);
  const json = (url, method, body, headers = {}) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  const login = await (await json('/api/admin/login', 'POST', { password: 'secret' })).json();
  const admin = (url, body) => json(url, 'POST', body, { Authorization: `Bearer ${login.token}` });
  return { srv, json, admin };
}

/** A finished design through the API (gloss layers get a mask: the top half of the print page black). Returns the finished design. */
async function makeDesign(base, body, maskOf) {
  const post = (url, b) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  const r = await post('/api/designs', body);
  assert.strictEqual(r.status, 201, await r.clone().text());
  const created = await r.json();
  const prod = (await (await fetch(`${base}/api/products`)).json()).products.find((p) => p.id === body.productId);
  for (const name of created.files) {
    let data;
    if (name.startsWith('fin-')) {
      const sd = prod.sides.find((s) => s.id === /^fin-.+-([a-z0-9]+)-print\.png$/.exec(name)[1]);
      const bleed = sd.bleedIn || 0;
      const w = Math.round(((sd.printWidthIn || sd.printWidthCm / 2.54) + 2 * bleed) * 100); // (100 ppi: the server only needs the page's shape, test/finishes-340.test.js does the same)
      const h = Math.round((((sd.printWidthIn || sd.printWidthCm / 2.54) * sd.printArea.h) / sd.printArea.w + 2 * bleed) * 100); // (100 ppi: the server only needs the page's shape, test/finishes-340.test.js does the same)
      data = maskOf ? await maskOf(name, w, h, bleed) : await sharp({ create: { width: w, height: h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
        .composite([{ input: await block(w, Math.round(h / 2), { r: 0, g: 0, b: 0, alpha: 1 }), left: 0, top: 0 }]).png().toBuffer();
    } else if (name.endsWith('.svg')) data = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>');
    else data = await block(name.includes('print') ? 1200 : 60, name.includes('print') ? 800 : 40, '#cc3333');
    const put = await fetch(`${base}/api/designs/${created.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': created.uploadToken }, body: data });
    assert.strictEqual(put.status, 204, name);
  }
  const done = await fetch(`${base}/api/designs/${created.id}/complete`, { method: 'POST', headers: { 'x-upload-token': created.uploadToken } });
  assert.strictEqual(done.status, 200, await done.clone().text());
  return done.json();
}

// #340 F3 (the dashboard's build file, part a): the job card of a letterhead with three finishes: the pass count pill, the order of
// work, one row per finish (its place, its name, the file's whole name, its two downloads); the send panel lists the finish files
// with no tick and counts what will go. Arabic at 1366 and 360, English at 390.
const { goTab } = require('./helpers');

for (const [lang, w] of [['ar', 1366], ['ar', 360], ['en', 390]]) {
  test(`#340 F3 the job card and the send panel of a letterhead with finishes (${lang} ${w})`, { timeout: 300000 }, async () => {
    const env = await boot({ finishes: true, requireApproval: false });
    const browser = await loadPlaywright().chromium.launch();
    try {
      const d = await makeDesign(env.srv.base, { ...FIN, sides: { front: EDITOR, 'fin-hotfoil-gold-front': { parts: 1 }, 'fin-spotuv-front': { parts: 1 }, 'fin-raisedfoil-silver-front': { parts: 1 } } });
      const q = await (await env.json('/api/cart/quote', 'POST', { designIds: [d.id] })).json();
      const placed = await env.json('/api/orders', 'POST', { customer: CUSTOMER, designIds: [d.id], expectedTotal: q.total });
      assert.strictEqual(placed.status, 201, await placed.clone().text());
      const order = await placed.json();
      await env.admin('/api/admin/houses', { name: 'مطبعة النور', whatsapp: '01112223344', prefer: 'whatsapp' });
      const ctx = await browser.newContext({ viewport: { width: w, height: 860 }, ...(w < 500 ? { isMobile: true, hasTouch: true } : {}) });
      await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(`${env.srv.base}/admin`);
      await page.fill('#password', 'secret');
      await page.click('#login button[type=submit]');
      await page.waitForSelector('#dash:not([hidden])');
      await goTab(page, 'queue');
      await page.waitForSelector(`#tab-queue [data-job-row="${order.items[0].id}"] [data-toggle-item]`, { timeout: 20000 });
      await page.click(`#tab-queue [data-job-row="${order.items[0].id}"] [data-toggle-item]`);
      await page.waitForSelector('#na-panel [data-fin-order]', { timeout: 20000 });
      assert.strictEqual((await page.innerText('#na-panel [data-fin-count]')).trim(), lang === 'ar' ? '٣ تشطيبات' : '3 finishes');
      const steps = await page.$$eval('#na-panel [data-fin-order] li', (els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
      assert.deepStrictEqual(steps, lang === 'ar'
        ? ['١. الطباعة', '٢. لمعة مسطّحة', '٣. فويل بارز فضي', '٤. بصمة فويل ذهبي', '٥. القص']
        : ['1. Printing', '2. Flat gloss', '3. Raised foil, silver', '4. Hot foil, gold', '5. Cutting']);
      const rows = await page.$$eval('#na-panel [data-fin-file]', (els) => els.map((e) => ({ id: e.dataset.finFile, file: e.querySelector('.is-file').textContent, dl: [...e.querySelectorAll('[data-download]')].map((b) => b.getAttribute('data-download').split('format=')[1]) })));
      assert.deepStrictEqual(rows.map((r) => r.id), ['fin-spotuv-front', 'fin-raisedfoil-silver-front', 'fin-hotfoil-gold-front'], 'in the order of work');
      assert.deepStrictEqual(rows.map((r) => r.file), [`${order.number}-letterhead-front_02_SPOTUV.pdf`, `${order.number}-letterhead-front_03_RAISEDFOIL-SILVER.pdf`, `${order.number}-letterhead-front_04_HOTFOIL-GOLD.pdf`]);
      for (const r of rows) assert.deepStrictEqual(r.dl, ['gloss-pdf', 'png']);
      // (A mask's buttons are only in its row, not again as a side of its own.)
      assert.strictEqual(await page.locator('#na-panel [data-download*="fin-spotuv-front"]').count(), 2);
      // The send panel: the three finish files, no tick, and the count.
      await page.click('#na-panel [data-send-toggle]');
      await page.waitForSelector('#na-panel [data-send-fin]');
      assert.strictEqual(await page.locator('#na-panel [data-send-fin] input').count(), 0, 'no ticks on the finish files');
      assert.strictEqual(await page.locator('#na-panel [data-send-fin] li').count(), 3);
      const count = await page.innerText('#na-panel [data-send-count]');
      assert.match(count, lang === 'ar' ? /ملفات هتتبعت: .+ \+ ٣ ملفات تشطيب/ : /files will go: .+ \+ 3 finish files/);
      if (w < 500) assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'nothing scrolls sideways');
      assert.deepStrictEqual(errors, []);
      await ctx.close();
    } finally { await browser.close(); await env.srv.close(); }
  });
}
