'use strict';

// «المخزن» → «صرف» and the production card, QA #215: a piece of several sizes × colours (a team's T-shirts) was shown as
// its first line only («أبيض · S × ٤», the shelf of white S alone) while its state came from all of them. Now its card
// says «POD-… · تيشيرت كلاسيك · ٥ مقاسات وألوان × ١٥», «مستني الخامة السادة» names the lines short («أبيض S ناقص ٢، …»), the
// shelf and «اصرف ١٥» count every line, and the lines open with one tap with their quantities and codes; a piece of one
// line stays as it was. The production card's warehouse line says the same (the card lists the lines itself). Arabic and English, computer and phone
// (360 px: nothing sideways, 44 px to tap), no page errors.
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
const lineCode = (vid) => tee.lines.find((l) => l.id === vid).code;

for (const [lang, width] of [['ar', 1366], ['ar', 360], ['en', 360]]) {
  test(`#215 a piece of several sizes × colours on «صرف» and the production card: ${lang} ${width}`, async () => {
    const A = lang === 'ar';
    const { ctx, page } = await open({ lang, width });
    try {
      await goTab(page, 'warehouse');
      await page.waitForSelector('#wh-root .parts [data-wh-view="out"]');
      await page.click('#wh-root .parts [data-wh-view="out"]');
      await page.waitForSelector('#wh-root .wh-o-cards');
      const team = card(page, I.team);
      const said = await team.textContent();
      // The title counts its lines and all its pieces, not the first line's.
      assert.match(said, A ? new RegExp(`${I.team.no} · تيشيرت كلاسيك، ٥ مقاسات وألوان × ١٥`) : new RegExp(`${I.team.no} · Classic T-Shirt · 5 sizes & colours × 15`));
      assert.doesNotMatch(said, A ? /أبيض · S × ٤/ : /White · S × 4/);
      // «مستني الخامة السادة» names the lines short, each by how many.
      assert.match(said, A ? /مستني الخامة السادة\s*أبيض S ناقص ٢، أسود M ناقص ٢، أحمر XL ناقص ٥/ : /Waiting for its blank\s*White S 2 short, Black M 2 short, Red XL 5 short/);
      assert.match(await team.locator('[data-wh-out-issue]').textContent(), A ? /اصرف برضه/ : /Issue anyway/);
      // The lines, one tap away, with their quantities and codes.
      const box = team.locator('.wh-o-lines');
      assert.strictEqual(await box.locator('.wh-o-li').first().isVisible(), false, 'closed until tapped');
      await box.locator('summary').click();
      const lis = box.locator('.wh-o-li');
      assert.strictEqual(await lis.first().isVisible(), true, 'open with one tap');
      assert.strictEqual(await lis.count(), 5);
      const first = await lis.nth(0).textContent();
      assert.match(first, A ? /أبيض S/ : /White S/);
      assert.match(first, new RegExp(lineCode('white|S')));
      assert.match(first, A ? /× ٤/ : /× 4/);
      assert.match(await lis.nth(4).textContent(), new RegExp(lineCode('red|XL')));
      assert.match(await box.textContent(), A ? /ناقص ٥/ : /5 short/, 'a short line marked');
      // A piece of one line stays as it was.
      const one = await card(page, I.one).textContent();
      assert.match(one, A ? new RegExp(`${I.one.no} · تيشيرت كلاسيك · أسود · S × ٢`) : new RegExp(`${I.one.no} · Classic T-Shirt · Black · S × 2`));
      assert.match(one, A ? /على الرف ٩، محجوزين ليه ٢\s*جاهز للصرف/ : /Shelf 9 · 2 reserved for it\s*Ready to issue/);
      assert.strictEqual(await card(page, I.one).locator('.wh-o-lines').count(), 0, 'one line: no list');
      if (A) assert.doesNotMatch(await page.textContent('#wh-root .wh-o-cards'), /[٠-٩] ·|· [٠-٩]/, 'no «·» by an Arabic number');
      assert.ok(await sideways(page) <= 1, 'nothing sideways');
      if (width < 1000) for (const h of await heights(team.locator('summary, [data-wh-out-issue]'))) assert.ok(h >= 44, `${h}px to tap`);
      if (SHOTS) await wholePage(page, path.join(SHOTS, `fix-out-lines-${lang}-${width}.png`));

      // The production card's warehouse line: the same words, and its lines.
      await goTab(page, 'queue');
      await page.waitForSelector(`[data-job-row="${I.team.id}"] .wh-oline`);
      const line = page.locator(`[data-job-row="${I.team.id}"] .wh-oline`);
      assert.match(await line.textContent(), A ? /مستني الخامة السادة\s*أبيض S ناقص ٢، أسود M ناقص ٢، أحمر XL ناقص ٥/ : /Waiting for its blank\s*White S 2 short, Black M 2 short, Red XL 5 short/);
      assert.strictEqual(await line.locator('.wh-o-lines').count(), 0, 'the production card lists the sizes × colours itself');
      assert.match(await page.locator(`[data-job-row="${I.one.id}"] .wh-oline`).textContent(), A ? /على الرف ٩، محجوزين ليه ٢/ : /Shelf 9 · 2 reserved for it/);
      assert.ok(await sideways(page) <= 1, 'the production card: nothing sideways');
      if (SHOTS) await wholePage(page, path.join(SHOTS, `fix-out-card-${lang}-${width}.png`));
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  });
}
