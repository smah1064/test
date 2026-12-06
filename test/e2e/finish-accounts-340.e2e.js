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

// #340 F3 (part e): a letterhead with flat gloss and hot foil gold sent to one printer. In «الحسابات» the order's cost box splits
// « + تشطيبات» and folds one line per finish with its maker; in the printer's account the job row says «طباعة + تشطيبين» and its
// dialog sets the printing and each finish, the total live. Arabic at 360.
const { goTab } = require('./helpers');
const day = (d) => new Date(Date.now() + d * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

test('#340 F3 e the cost lines per finish: the order\'s cost box and the printer\'s job dialog (ar 360)', { timeout: 300000 }, async () => {
  const env = await boot({ finishes: true, requireApproval: false });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const login = await (await env.json('/api/admin/login', 'POST', { password: 'secret' })).json();
    const auth = { Authorization: `Bearer ${login.token}` };
    const call = async (url, method, body) => { const r = await env.json(url, method, body, auth); return r.json().catch(() => null); };
    const house = await call('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344', prefer: 'whatsapp' });
    await call(`/api/admin/houses/${house.id}/prices`, 'PUT', { prices: [{ productId: 'letterhead', sizeId: '1000', first: 1.2 }] });
    await call(`/api/admin/houses/${house.id}/finish-prices`, 'PUT', { prices: [{ productId: 'letterhead', sizeId: '1000', kind: 'spotuv', amount: 500 }] });
    await call('/api/admin/product-printers/letterhead', 'PUT', { printers: [{ houseId: house.id, kinds: ['paper', 'spotuv', 'hotfoil'] }] });
    const d = await makeDesign(env.srv.base, { ...FIN, sides: { front: EDITOR, 'fin-spotuv-front': { parts: 1 }, 'fin-hotfoil-gold-front': { parts: 1 } } });
    const q = await (await env.json('/api/cart/quote', 'POST', { designIds: [d.id] })).json();
    const order = await (await env.json('/api/orders', 'POST', { customer: CUSTOMER, designIds: [d.id], expectedTotal: q.total })).json();
    const sent = await env.json(`/api/admin/items/${order.items[0].id}/send`, 'POST', { houseId: house.id, channel: 'whatsapp', formats: ['pdf'], due: day(4) }, auth);
    assert.strictEqual(sent.status, 200, await sent.clone().text());
    const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true });
    await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(`${env.srv.base}/admin`);
    await page.fill('#password', 'secret');
    await page.click('#login button[type=submit]');
    await page.waitForSelector('#dash:not([hidden])');
    // The printer's account: the job row, then its dialog with one amount per line.
    await goTab(page, 'parties');
    await page.waitForSelector(`#tab-parties [data-fin-party="h-${house.id}"] .fin-name`);
    await page.click(`#tab-parties [data-fin-party="h-${house.id}"] .fin-name`);
    await page.waitForSelector('#tab-parties [data-fin-made]');
    assert.strictEqual((await page.innerText('#tab-parties [data-fin-made]')).trim(), 'طباعة + تشطيبين');
    await page.click('#tab-parties [data-fin-job]');
    await page.waitForSelector('dialog.fin-dlg[open] [name="fin_hotfoil-gold"]');
    assert.strictEqual(await page.inputValue('dialog.fin-dlg[open] [name="fin_hotfoil-gold"]'), '', 'no price yet: empty');
    await page.fill('dialog.fin-dlg[open] [name="fin_hotfoil-gold"]', '750');
    await page.waitForFunction(() => /2[,٬]?450|٢٬٤٥٠/.test((document.querySelector('dialog.fin-dlg[open] [data-fin-jtotal]') || {}).textContent || ''));
    await page.click('dialog.fin-dlg[open] [data-ok]');
    await page.waitForSelector('dialog.fin-dlg[open]', { state: 'detached' });
    const job = (await call(`/api/admin/parties/h-${house.id}`, 'GET')).jobs[0];
    assert.deepStrictEqual([job.amount, job.finishes.map((l) => l.amount)], [2450, [500, 750]]);
    // «الحسابات»: the order's cost box, « + تشطيبات» and the fold with one line per finish and its maker.
    await goTab(page, 'accounts');
    await page.waitForSelector(`[data-acc-order="${order.id}"]`);
    await page.click(`[data-acc-order="${order.id}"]`);
    await page.waitForSelector(`[data-acc-fin="${order.items[0].id}"]`);
    assert.match(await page.innerText('.acc-cost-line'), /\+ تشطيبات/);
    await page.click(`[data-acc-fin="${order.items[0].id}"] > summary`);
    const lines = await page.$$eval(`[data-acc-fin="${order.items[0].id}"] li`, (ls) => ls.map((l) => l.innerText.replace(/\s+/g, ' ').trim()));
    assert.strictEqual(lines.length, 2);
    assert.match(lines[0], /لمعة مسطّحة.*مطبعة النور/);
    assert.match(lines[1], /بصمة فويل ذهبي.*مطبعة النور/);
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(sw <= 361, `no sideways scroll (${sw})`);
    assert.deepStrictEqual(errors, []);
  } finally { await browser.close(); await env.srv.close(); }
});
