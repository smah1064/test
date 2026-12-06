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

// #340 F3 (the dashboard's build file, part c; Management's answer 32): an order with finishes waits in «المراجعة»: the list row has
// the job card's pill, the reason «فيه تشطيبات…»; the open card has the facts line, the passes box (a numbered line per pass, its
// coverage) before the buttons, and in the proof column what the customer saw on her proof. Arabic at 360 and 1366.
const { goTab } = require('./helpers');

for (const w of [360, 1366]) {
  test(`#340 F3 the Review card of a letterhead with finishes (ar ${w})`, { timeout: 300000 }, async () => {
    const env = await boot({ finishes: true, requireApproval: true });
    const browser = await loadPlaywright().chromium.launch();
    try {
      const d = await makeDesign(env.srv.base, { ...FIN, sides: { front: EDITOR, 'fin-hotfoil-gold-front': { parts: 1 }, 'fin-spotuv-front': { parts: 1 } } });
      const proof = await (await fetch(`${env.srv.base}/api/designs/${d.id}/proof`)).json();
      const q = await (await env.json('/api/cart/quote', 'POST', { designIds: [d.id] })).json();
      const placed = await env.json('/api/orders', 'POST', { customer: CUSTOMER, designIds: [d.id], expectedTotal: q.total, approvals: { [d.id]: { proofHash: proof.proofHash, finishes: true } } });
      assert.strictEqual(placed.status, 201, await placed.clone().text());
      const item = (await placed.json()).items[0];
      assert.strictEqual(item.status, 'review');
      const ctx = await browser.newContext({ viewport: { width: w, height: 860 }, ...(w < 500 ? { isMobile: true, hasTouch: true } : {}) });
      await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(`${env.srv.base}/admin`);
      await page.fill('#password', 'secret');
      await page.click('#login button[type=submit]');
      await page.waitForSelector('#dash:not([hidden])');
      await goTab(page, 'review');
      const row = `#rv-${item.id}`;
      await page.waitForSelector(`${row} [data-fin-count]`, { timeout: 20000 });
      assert.strictEqual((await page.innerText(`${row} .rv-head [data-fin-count]`)).trim(), 'تشطيبين');
      assert.match(await page.innerText(`${row} .rv-reasons`), /فيه تشطيبات: راجع مكان كل تشطيب ولون الفويل قبل ما يتعمل/);
      await page.click(`${row} [data-rv-toggle]`);
      await page.waitForSelector(`${row} [data-rv-finishes]`);
      assert.match(await page.innerText(`${row} .rv-facts`), /التشطيبات\s*لمعة مسطّحة، بصمة فويل ذهبي/);
      const lines = await page.$$eval(`${row} [data-rv-finishes] li`, (els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
      assert.strictEqual(lines.length, 2);
      assert.match(lines[0], /^١\. لمعة مسطّحة/);
      assert.match(lines[1], /^٢\. بصمة فويل ذهبي/);
      // The passes box comes before the buttons.
      const before = await page.$eval(`${row} [data-rv-finishes]`, (b) => { const a = b.parentElement.querySelector('.rv-decide'); return !a || Boolean(b.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING); });
      assert.ok(before, 'the passes box is before the decision');
      // What the customer saw: the views of her proof, drawn from the side's picture and its masks.
      await page.waitForSelector(`${row} [data-rv-fin-pic] .gloss-proof canvas[data-gp-view="over"]:not([hidden])`, { timeout: 20000 });
      assert.strictEqual(await page.locator(`${row} [data-rv-fin-black]`).count(), 0, 'no black card note on white paper');
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      assert.ok(sw <= w + 1, `no sideways scroll (${sw})`);
      assert.deepStrictEqual(errors, []);
    } finally { await browser.close(); await env.srv.close(); }
  });
}
