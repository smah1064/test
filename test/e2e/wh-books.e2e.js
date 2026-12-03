'use strict';

// «المخزن» W-76 (Management, 3 Dec 2026, answer «ب» to W-73) in the browser against a real server: a bill whose
// counted pieces differ from it is a line in the books' «مستني منك» (public/js/admin-books.js, the row drawn by
// AdminWarehouseIn.booksRow): the bill, the supplier, how many short or over and their value, the items and the
// receipt note. «سجّل» opens «المخزن» → «استلام» on that bill's «مطابقة الفاتورة على الاستلام»; «المورد هيبعت الباقي»
// takes the line off «مستني منك» and the match says when it was decided. A bill with more counted than billed shows
// «افتح». English on a computer, Arabic on a phone with nothing sideways; no page errors. Screenshots: WH_SHOTS=<dir>.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.WH_SHOTS || '';
let srv;
let browser;
let token;
const B = {};
const call = (url, method = 'GET', body, tk = token) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tk}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) }));
const asOwner = async (url, method = 'GET', body) => { const r = await call(url, method, body); assert.ok(r.status < 300, `${method} ${url}: ${r.status} ${JSON.stringify(r.json)}`); return r.json; };
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

test.before(async () => {
  srv = await startServer({ requireApproval: false });
  token = (await (await fetch(`${srv.base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'secret' }) })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  await asOwner('/api/admin/books/opening', 'PUT', { startDate: `${today().slice(0, 8)}01`, places: { cash: 10000 }, capital: { ezzat: 5000, sherif: 5000 } });
  const amal = (await asOwner('/api/admin/parties', 'POST', { name: 'أمل للملابس', phone: '01012345678' })).id;
  const tee = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'تيشيرت قطن سادة', unit: 'piece', kind: 'blank', productId: 'tshirt', lowAt: 5, suppliers: [{ partyId: amal, price: 95 }] })).item;
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines: tee.lines.map((l) => ({ materialId: tee.id, variantId: l.id, counted: 0, unitCost: 95 })) });
  B.tee = tee.id;
  // F-0214: 125 billed at 95, 100 counted (25 short, 2,375). F-0300: 4 billed, 6 counted (2 over at the listed 95).
  B.short = (await asOwner('/api/admin/bills', 'POST', { partyId: amal, no: 'F-0214', date: today(), lines: [{ materialId: tee.id, text: 'تيشيرتات قطن', qty: 125, price: 95 }] })).bill.id;
  await asOwner('/api/admin/warehouse/receipts', 'POST', { partyId: amal, billId: B.short, lines: tee.lines.slice(0, 4).map((l) => ({ materialId: tee.id, variantId: l.id, qty: 25 })) });
  B.over = (await asOwner('/api/admin/bills', 'POST', { partyId: amal, no: 'F-0300', date: today(), lines: [{ materialId: tee.id, text: 'تيشيرتات قطن', qty: 4, price: 90 }] })).bill.id;
  await asOwner('/api/admin/warehouse/receipts', 'POST', { partyId: amal, billId: B.over, lines: [{ materialId: tee.id, variantId: tee.lines[0].id, qty: 6 }] });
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
async function booksHome(page) {
  await goTab(page, 'accounts');
  await page.click('#bk-parts [data-books-view="home"]');
  await page.waitForSelector('#bk-root .na-card .na-list');
}
const row = (page, billId) => page.locator(`#bk-root [data-bk-bill="${billId}"]`);
// (#233: the bill's and the notes' numbers sit in invisible isolates, U+2066 … U+2069; the words are read without them.)
const bare = (x) => String(x).replace(/[\u2066-\u2069]/g, '');
const shot = async (page, name, loc) => { if (SHOTS) await (loc || page).screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
async function sideways(page, where) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 1, `${where}: ${wide}px sideways`);
  const over = await page.$$eval('#bk-root .na-row, #bk-root .na-row .btn', (els) => els.filter((e) => e.offsetParent && (e.getBoundingClientRect().right > window.innerWidth + 1 || e.getBoundingClientRect().left < -1)).map((e) => e.className));
  assert.deepStrictEqual(over, [], `${where}: past the edge`);
}

test('«مستني منك»: the short bill and the bill with more counted; «سجّل» opens its match; «المورد هيبعت الباقي» takes it off', async () => {
  const { ctx, page } = await open();
  await booksHome(page);
  await row(page, B.short).waitFor();
  const raw = await row(page, B.short).textContent();
  assert.ok(raw.includes('\u2066F-0214\u2069') && /\u2066IN-\d{4}\u2069/.test(raw), '#233: the numbers kept left to right');
  const s = bare(raw);
  assert.match(s, /فاتورة F-0214 من أمل للملابس: .+ قطعة ناقصين/);
  assert.match(s, /تيشيرت قطن سادة: في الفاتورة .+ واتعدّ .+ في IN-\d{4}\./);
  assert.match(s, /المورد يبعت الباقي، ولا الفاتورة تتعدل؟/);
  assert.match(s, /٢٬٣٧٥|2,375/);
  assert.doesNotMatch(s, /\.\./, 'one full stop after «ج.م.»');
  assert.strictEqual((await row(page, B.short).locator('[data-bk-go]').textContent()).trim(), 'سجّل');
  const o = bare(await row(page, B.over).textContent());
  assert.match(o, /فاتورة F-0300 من أمل للملابس: .+ قطعة زيادة عن الفاتورة/);
  assert.match(o, /الزيادة مستنية فاتورة\./);
  assert.strictEqual((await row(page, B.over).locator('[data-bk-go]').textContent()).trim(), 'افتح');
  await shot(page, 'wh-books-wait-ar', page.locator('#bk-root .na-card', { has: page.locator(`[data-bk-bill="${B.short}"]`) }).last());
  // «سجّل»: «المخزن» → «استلام», the bill's match in view.
  await row(page, B.short).locator('[data-bk-go]').click();
  const card = page.locator(`#wh-root [data-in-match="${B.short}"]`);
  await card.waitFor();
  assert.ok(await page.locator('#tab-warehouse:not([hidden])').count());
  await page.waitForFunction((id) => { const c = document.querySelector(`#wh-root [data-in-match="${id}"]`); if (!c) return false; const r = c.getBoundingClientRect(); return r.top >= -2 && r.top < window.innerHeight - 100; }, B.short);
  assert.match(await card.textContent(), /F-0214/);
  await card.locator('[data-in-decide]').click();
  await page.waitForSelector('dialog.ask-form[open]');
  assert.match(await page.textContent('dialog.ask-form'), /المورد هيبعت الباقي/);
  await page.click('dialog.ask-form button[value="ok"]');
  await page.waitForFunction((id) => /اتقرر .+: المورد هيبعت الباقي/.test((document.querySelector(`#wh-root [data-in-match="${id}"]`) || {}).textContent || ''), B.short);
  await shot(page, 'wh-books-decided-ar', card);
  // Back in «مستني منك»: the short bill's line is gone, the other stays.
  await booksHome(page);
  await row(page, B.over).waitFor();
  assert.strictEqual(await row(page, B.short).count(), 0);
  // «افتح» on the bill with more counted: its match.
  await row(page, B.over).locator('[data-bk-go]').click();
  await page.locator(`#wh-root [data-in-match="${B.over}"]`).waitFor();
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('English on a computer; Arabic on a phone with nothing sideways', async () => {
  {
    const { ctx, page } = await open({ lang: 'en' });
    await booksHome(page);
    await row(page, B.over).waitFor();
    const o = bare(await row(page, B.over).textContent());
    assert.match(o, /Bill F-0300 from .+: 2 pieces more than billed/);
    assert.match(o, /The extra waits for a bill\./);
    assert.strictEqual((await row(page, B.over).locator('[data-bk-go]').textContent()).trim(), 'Open');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
  const { ctx, page } = await open({ width: 360 });
  await booksHome(page);
  await row(page, B.over).waitFor();
  await row(page, B.over).scrollIntoViewIfNeeded();
  await sideways(page, 'ar 360, «مستني منك»');
  const h = await row(page, B.over).locator('[data-bk-go]').evaluate((e) => e.getBoundingClientRect().height);
  assert.ok(h >= 32, `the button is ${h}px tall`);
  await shot(page, 'wh-books-wait-ar-360', page.locator('#bk-root .na-card', { has: page.locator(`[data-bk-bill="${B.over}"]`) }).last());
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
