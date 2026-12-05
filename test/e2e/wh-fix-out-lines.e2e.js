'use strict';

// The production card, QA #215: a piece of several sizes × colours (a team's T-shirts) was shown as its first line only
// («أبيض · S × ٤», the shelf of white S alone) while its state came from all of them. Now «مستني الخامة السادة» names the
// lines short («أبيض S ناقص ٢، …»; the card lists the lines itself). #300 (F4): both pieces are made at a printer or
// workshop, so neither is on «المخزن» → «صرف» (for packing only; their blanks leave on the hand-over slip), which says
// so with a link to «المطابع والورش»; on the production card no «اصرف» / «اصرف برضه», and a piece on the shelf has no
// warehouse line at all. Arabic and English, computer and phone (360 px: nothing sideways, 44 px to tap), no page errors.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { wholePage } = require('./wh-shot');

const SHOTS = process.env.WH_SHOTS || ''; // (screenshots, when set)
let srv;
let browser;
let token;
let tee;
const I = {};
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
/** A paid T-shirt order of these sizes × colours; its item ready to print. */
async function teeOrder(quantities, name) {
  const [first] = quantities;
  const r = await (await post('/api/designs', { productId: 'tshirt', color: first.color, size: first.size, quantities, sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } })).json();
  assert.ok(r.files, JSON.stringify(r));
  for (const f of r.files) await fetch(`${srv.base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await art(3600, 4800) : await art(60, 72) });
  await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const proof = (await (await fetch(`${srv.base}/api/designs/${r.id}/proof`)).json()).proofHash;
  const o = await post('/api/orders', { customer: { name, phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash: proof } } });
  assert.strictEqual(o.status, 201, await o.clone().text());
  const body = await o.json();
  const it = body.items[0];
  if (it.status === 'review') await asOwner(`/api/admin/items/${it.id}/review`, 'POST', { action: 'approve' });
  return { id: it.id, no: body.number };
}

test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  // The T-shirt blank (its product's recipe takes it, #214): white S 2, white M 10, black L 5, the rest none.
  tee = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'تيشيرت قطن سادة', unit: 'piece', kind: 'blank', productId: 'tshirt' })).item;
  const counted = { 'white|S': 2, 'white|M': 10, 'black|L': 5, 'black|S': 9 };
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines: tee.lines.map((l) => ({ materialId: tee.id, variantId: l.id, counted: counted[l.id] || 0, unitCost: 95 })) });
  // A team's order: five sizes × colours, 15 pieces; white S, black M and red XL short. Then one of a single line.
  I.team = await teeOrder([{ color: 'white', size: 'S', qty: 4 }, { color: 'white', size: 'M', qty: 3 }, { color: 'black', size: 'M', qty: 2 }, { color: 'black', size: 'L', qty: 1 }, { color: 'red', size: 'XL', qty: 5 }], 'فريق الكورة');
  I.one = await teeOrder([{ color: 'black', size: 'S', qty: 2 }], 'ليلى سمير');
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open({ width = 1366, lang = 'ar' } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, deviceScaleFactor: 1, ...(phone ? { hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  return { ctx, page };
}
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const card = (page, item) => page.locator(`#wh-root [data-wh-out-card="${item.id}"]`);
const heights = (loc) => loc.evaluateAll((els) => els.filter((x) => x.offsetParent).map((x) => Math.round(x.getBoundingClientRect().height)));

for (const [lang, width] of [['ar', 1366], ['ar', 360], ['en', 360]]) {
  test(`#215 a piece of several sizes × colours on «صرف» and the production card: ${lang} ${width}`, async () => {
    const A = lang === 'ar';
    const { ctx, page } = await open({ lang, width });
    try {
      await goTab(page, 'warehouse');
      await page.waitForSelector('#wh-root .parts [data-wh-view="out"]');
      await page.click('#wh-root .parts [data-wh-view="out"]');
      await page.waitForSelector('#wh-root .wh-o-cards');
      // (#300, F4) Made at a printer or workshop: neither piece is on «صرف»; it says where their blanks leave.
      assert.strictEqual(await card(page, I.team).count(), 0, 'a made job is never issued from «صرف»');
      assert.strictEqual(await card(page, I.one).count(), 0);
      const cards = await page.textContent('#wh-root .wh-o-cards');
      assert.match(cards, A ? /مفيش قطع مدفوعة مستنية تتصرف للتغليف/ : /No paid piece is waiting to be issued to packing/);
      assert.match(cards, A ? /الشغل اللي بيتعمل عند المطابع والورش مش هنا:/ : /Work made at printers & workshops is not here:/);
      assert.strictEqual(await page.locator('#wh-root [data-wh-out-issue]').count(), 0);
      const go = page.locator('#wh-root .wh-o-made [data-wh-view="ws"]');
      assert.match(await go.textContent(), A ? /رايحة للمطابع والورش/ : /Going to printers & workshops/);
      if (A) assert.doesNotMatch(cards, /[٠-٩] ·|· [٠-٩]/, 'no «·» by an Arabic number');
      assert.ok(await sideways(page) <= 1, 'nothing sideways');
      if (width < 1000) for (const h of await heights(go)) assert.ok(h >= 44, `${h}px to tap`);
      if (SHOTS) await wholePage(page, path.join(SHOTS, `fix-out-lines-${lang}-${width}.png`));

      // The production card's warehouse line: «مستني الخامة السادة» names the lines short; no «اصرف برضه».
      await goTab(page, 'queue');
      await page.waitForSelector(`[data-job-row="${I.team.id}"] .wh-oline`);
      const line = page.locator(`[data-job-row="${I.team.id}"] .wh-oline`);
      assert.match(await line.textContent(), A ? /مستني الخامة السادة\s*أبيض S ناقص ٢، أسود M ناقص ٢، أحمر XL ناقص ٥/ : /Waiting for its blank\s*White S 2 short, Black M 2 short, Red XL 5 short/);
      assert.doesNotMatch(await line.textContent(), A ? /أبيض · S × ٤/ : /White · S × 4/, 'all its lines, not the first');
      assert.strictEqual(await line.locator('.wh-o-lines').count(), 0, 'the production card lists the sizes × colours itself');
      assert.strictEqual(await page.locator(`[data-job-row="${I.team.id}"] [data-wh-out-issue]`).count(), 0, 'no «اصرف برضه» on a made job');
      // A piece of one line, on the shelf: its blank leaves on the slip, so no warehouse line and no «اصرف».
      assert.strictEqual(await page.locator(`[data-job-row="${I.one.id}"] .wh-oline`).count(), 0);
      assert.strictEqual(await page.locator(`[data-job-row="${I.one.id}"] [data-wh-out-issue]`).count(), 0);
      assert.ok(await sideways(page) <= 1, 'the production card: nothing sideways');
      if (SHOTS) await wholePage(page, path.join(SHOTS, `fix-out-card-${lang}-${width}.png`));
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  });
}
