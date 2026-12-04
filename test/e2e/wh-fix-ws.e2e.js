'use strict';

// «المخزن» → «المطابع والورش» on a phone (#221, QA medium): in «آخر الإيصالات» the row «Note» held the number and two tags
// («From workshop», «Waits for Management»); the tags didn't wrap, the second ran past the card and the screen (405 px
// wide at 390), and «WR-0001» broke into «WR-» and «0001». Now, at 360 and 390 px, in English and Arabic, on the list
// and on the slip opened from it: nothing sideways, every tag inside its card, every note number on one line.
// (No printing in house, picture 4a: the return's gap is charged to the printer as it is saved, so nothing waits for
// Management: the list's row has its kind's tag only; the slip has the return tagged «عليهم» / "Charged to them" and
// the card «في «الموافقات»: فرق عند المطبعة/الورشة» with the longest tag, «اتسجل: المطبعة/الورشة تدفع».)
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
let srv;
let browser;
let token;
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
async function mugOrder() {
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } })).json();
  for (const name of r.files) {
    const data = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.endsWith('-print.png') ? await art(2590, 1049) : await art(60, 52);
    assert.strictEqual((await fetch(`${srv.base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: data })).status, 204);
  }
  assert.strictEqual((await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } })).status, 200);
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const o = await post('/api/orders', { customer: CUSTOMER, designIds: [r.id], expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}

test.before(async () => {
  srv = await startServer({ requireApproval: false });
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  const houseId = (await asOwner('/api/admin/houses', 'POST', { name: 'Cairo Print House', whatsapp: '01012345678' })).id;
  const item = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'White ceramic mug', unit: 'piece', kind: 'blank', productId: 'mug', lowAt: 2 })).item;
  const vid = item.lines.find((l) => l.colorId === 'white').id;
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines: item.lines.map((l) => ({ materialId: item.id, variantId: l.id, counted: l.id === vid ? 20 : 0, unitCost: 36 })) });
  // The QA's case: 10 handed over (WS-0001), back 7 good, 1 spoiled, 1 missing, 1 unused (WR-0001): the gap is charged
  // to Cairo Print House as it is saved.
  const order = await mugOrder();
  const ho = (await asOwner('/api/admin/warehouse/handovers', 'POST', { itemId: order.items[0].id, houseId, lines: [{ materialId: item.id, variantId: vid, qty: 10 }] })).note;
  const back = (await asOwner(`/api/admin/warehouse/handovers/${ho.id}/back`, 'POST', { lines: [{ materialId: item.id, variantId: vid, good: 7, spoiled: 1, missing: 1, unused: 1 }] })).note;
  assert.deepStrictEqual([ho.no, back.no, back.status, back.decision.byDefault, back.decision.lines[0].charged], ['WS-0001', 'WR-0001', 'done', true, 2]);
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open(width, lang) {
  const ctx = await browser.newContext({ viewport: { width, height: 780 }, deviceScaleFactor: 1, hasTouch: true });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'warehouse');
  await page.click('#wh-root [data-wh-view="ws"]');
  await page.waitForSelector('#wh-root .ws-list');
  return { ctx, page };
}
/** Nothing sideways; each tag inside its card; each note number on one line (no taller than one line of its text). */
async function fits(page, where) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 1, `${where}: ${wide}px sideways`);
  const out = await page.$$eval('#wh-root .wcard .tg', (els) => els.filter((e) => e.offsetParent).filter((e) => {
    const r = e.getBoundingClientRect();
    const c = e.closest('.wcard').getBoundingClientRect();
    return r.right > c.right + 1 || r.left < c.left - 1;
  }).map((e) => e.textContent));
  assert.deepStrictEqual(out, [], `${where}: a tag past its card`);
  const broken = await page.$$eval('#wh-root .note-no', (els) => els.filter((e) => e.offsetParent).filter((e) => {
    const fs = parseFloat(getComputedStyle(e).fontSize);
    return e.getBoundingClientRect().height > fs * 1.9;
  }).map((e) => e.textContent));
  assert.deepStrictEqual(broken, [], `${where}: a note number on two lines`);
}

test('#221: «آخر الإيصالات» and the slip on a phone, 360 and 390 px, English and Arabic: nothing sideways, tags inside, WR-0001 on one line', async () => {
  for (const lang of ['en', 'ar']) {
    for (const width of [360, 390]) {
      const { ctx, page } = await open(width, lang);
      const row = page.locator('#wh-root tr.ws-click', { hasText: 'WR-0001' });
      await row.waitFor();
      // (Its kind's tag and «عليهم» beside the number, as on its hand-over; nothing waits for Management any more.)
      assert.strictEqual(await row.locator('.ws-noteid .tg').count(), 2);
      assert.match((await row.textContent()).replace(/\s+/g, ' '), lang === 'en' ? /WR-0001.*From the printer or workshop.*Charged to them/ : /WR-0001.*استلام من المطبعة\/الورشة.*عليهم/);
      assert.doesNotMatch((await row.textContent()).replace(/\s+/g, ' '), /Waits for Management|مستني الإدارة/);
      await fits(page, `the list, ${lang} ${width}`);
      // (Opened: the hand-over with what came back: the return tagged as charged to them, and the charged gap's card.)
      await row.click();
      await page.waitForSelector('#wh-root .ws-slip');
      await page.waitForSelector('#wh-root [data-ws-gap="WR-0001"][data-ws-charged]');
      assert.match((await page.textContent('#wh-root [data-ws-gap="WR-0001"] .whead')).replace(/\s+/g, ' '), lang === 'en' ? /Booked: the printer or workshop pays/ : /اتسجل: المطبعة\/الورشة تدفع/);
      assert.match((await page.textContent('#wh-root .ws-returns')).replace(/\s+/g, ' '), lang === 'en' ? /WR-0001 ?Charged to them/ : /WR-0001 ?عليهم/);
      await fits(page, `the slip, ${lang} ${width}`);
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
  }
});
