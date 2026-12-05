'use strict';

// No printing in house (Management, 3 Dec 2026; picture ni-w4a «٤أ», docs/warehouse/noinhouse-pictures.md, W-93): a
// gap (spoiled + missing pieces) on a return from a printer or workshop (WR-…) is charged to that printer or workshop
// as the return is saved, off what we owe it; nothing waits for Management. In the browser against a real server:
//  1. The storekeeper (no prices) types a return with a gap: the rule under the form says it is charged to the printer
//     as soon as it is saved (no money); the toast; the hand-over's card «في «الموافقات»: فرق مطبعة/ورشة»; the
//     return tagged «عليهم». Arabic on a phone (360 px, nothing sideways), English on a computer. The books: Dr 2150 its
//     account, its statement shows it.
//  2. Management types one (English): the same rule with what it is worth, the toast, the card with the way there.
//  3. Management in «الموافقات»: the charged cards (Arabic and English, 1366 and 360 px, nothing sideways, finger-size
//     controls), not on the tab's badge; «المخزن: مفيش حاجة مستنياك» on top while only they show, «مستني قرارك» once
//     something waits (a waste).
//  4. Someone who is not Management (the storekeeper, Finance who sees prices) never sees the cards and gets 403 on
//     POST /gaps/:id/change.
//  5. Management changes them: «خليها علينا» (the flash, the card gone, the books and the printer's statement, photos
//     closed), and on the second gap «كل قطعة لوحدها» → «اعتمد التقسيمة دي» (the flash, the card gone, the books, the
//     workshop's statement). The badge counts only the waste throughout.
// Screenshots: WH_SHOTS=<dir>.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { wholePage } = require('./wh-shot'); // (the docs' pictures)
const ledger = require('../../src/ledger');

const SHOTS = process.env.WH_SHOTS || '';
const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
const NOUR = 'مطبعة النور';
const SALAM = 'ورشة السلام للحفر';
let srv;
let browser;
let token;
let keeper;
let photoFile;
const ids = {};
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const call = (url, method = 'GET', body, tk = token) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tk}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) }));
const asOwner = async (url, method = 'GET', body) => { const r = await call(url, method, body); assert.ok(r.status < 300, `${method} ${url}: ${r.status} ${JSON.stringify(r.json)}`); return r.json; };
const asKeeper = async (url, method = 'GET', body) => { const r = await call(url, method, body, keeper); assert.ok(r.status < 300, `${method} ${url}: ${r.status} ${JSON.stringify(r.json)}`); return r.json; };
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
async function addMember(name, username, roles) {
  const r = await asOwner('/api/admin/staff', 'POST', { name, username, roles });
  assert.strictEqual((await post('/api/admin/setup', { token: new URL(r.setupLink).searchParams.get('setup'), password: `${username}-long-password` })).status, 200);
  return (await (await post('/api/admin/login', { username, password: `${username}-long-password` })).json()).token;
}
/** The books now (src/ledger.js): 1300 the stock, 2150 printers & workshops (what we owe them), 5400 our waste. */
function books() {
  ledger._clearCache();
  const t = ledger.totals(ledger.build(srv.store.db));
  const v = (a) => Math.round((((t.get(a) || {}).after) || 0) * 100) / 100;
  return { b1300: v('1300'), b2150: v('2150'), b5400: v('5400') };
}
const less = (a, b) => Math.round((a - b) * 100) / 100;
/** What the stock holds by the warehouse's own count (the stock value report's whole). */
const stockValue = async () => (await asOwner('/api/admin/warehouse/reports/value')).total.all.value;
/** A printer's or workshop's statement: its gap lines (what came off what we owe it). */
const gapLines = async (houseId) => (await asOwner(`/api/admin/parties/h-${houseId}`)).statement.lines.filter((l) => l.kind === 'gap');

test.before(async () => {
  srv = await startServer({ requireApproval: false });
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  ids.nour = (await asOwner('/api/admin/houses', 'POST', { name: NOUR, whatsapp: '01012345678' })).id;
  ids.salam = (await asOwner('/api/admin/houses', 'POST', { name: SALAM, whatsapp: '01098765432' })).id;
  const sup = (await asOwner('/api/admin/parties', 'POST', { name: 'شركة النيل للخامات' })).id;
  const mug = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'مج سيراميك أبيض', unit: 'piece', kind: 'blank', productId: 'mug', lowAt: 2, suppliers: [{ partyId: sup, price: 36 }] })).item;
  const carton = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'كرتونة صغيرة 20×20', unit: 'piece', kind: 'packaging', lowAt: 10, suppliers: [{ partyId: sup, price: 4 }] })).item;
  const vid = mug.lines.find((l) => l.colorId === 'white').id;
  Object.assign(ids, { mug: mug.id, vid, carton: carton.id });
  await asOwner('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: mug.id, qty: 1 }] });
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines: [
    ...mug.lines.map((l) => ({ materialId: mug.id, variantId: l.id, counted: l.id === vid ? 30 : 0, unitCost: 36 })),
    { materialId: carton.id, variantId: '', counted: 40, unitCost: 4 },
  ] });
  keeper = await addMember('محمود حسن', 'mahmoud', ['warehouse']);
  ids.finance = await addMember('سارة نبيل', 'sara', ['finance']);
  // Two hand-overs, by Management: 3 mugs to Al Nour (WS-0001); 4 mugs and 6 cartons to Al Salam (WS-0002).
  const o1 = await mugOrder();
  const o2 = await mugOrder();
  ids.ho1 = (await asOwner('/api/admin/warehouse/handovers', 'POST', { itemId: o1.items[0].id, houseId: ids.nour, lines: [{ materialId: mug.id, variantId: vid, qty: 3 }] })).note;
  ids.ho2 = (await asOwner('/api/admin/warehouse/handovers', 'POST', { itemId: o2.items[0].id, houseId: ids.salam, lines: [{ materialId: mug.id, variantId: vid, qty: 4 }, { materialId: carton.id, variantId: '', qty: 6 }] })).note;
  assert.deepStrictEqual([ids.ho1.no, ids.ho2.no], ['WS-0001', 'WS-0002']);
  ids.books0 = books();
  photoFile = path.join(os.tmpdir(), `wh-gap-charged-${process.pid}.jpg`);
  await sharp({ create: { width: 800, height: 600, channels: 3, background: { r: 230, g: 236, b: 245 } } }).jpeg().toFile(photoFile);
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
  if (photoFile) fs.rmSync(photoFile, { force: true });
});

/** Signed in as `who` ('owner', or a member's username), in `lang`, at `width`; on «المخزن» → «المطابع والورش» or «الموافقات». */
async function open({ who = 'owner', width = 1366, lang = 'ar', tab = 'ws' } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, deviceScaleFactor: 1, ...(phone ? { hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.boxes = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
  page.on('dialog', (d) => { page.boxes.push(d.message()); d.dismiss().catch(() => {}); });
  await page.goto(`${srv.base}/admin`);
  if (who !== 'owner') await page.fill('#username', who);
  await page.fill('#password', who === 'owner' ? 'secret' : `${who}-long-password`);
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  if (tab === 'approvals') await goTab(page, 'approvals');
  else {
    await goTab(page, 'warehouse');
    await page.click('#wh-root [data-wh-view="ws"]');
    await page.waitForSelector('#wh-root .ws-list');
  }
  return { ctx, page };
}
const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(250); await wholePage(page, path.join(SHOTS, `${name}.png`)); } };
// (Names in another language's sentence come in isolates, money with direction marks: read without them.)
const plain = (s) => String(s == null ? '' : s).replace(/[‎‏⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();
const text = async (page, sel) => plain(await page.textContent(sel));
const toast = (page, re) => page.waitForFunction((src) => [...document.querySelectorAll('#toast-root .toast')].some((x) => new RegExp(src).test(x.textContent.replace(/[‎‏⁦-⁩]/g, ''))), re.source);
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
/** «المطابع والورش»: nothing sideways, every control big enough to tap (as test/e2e/wh-ws.e2e.js). */
async function wsFits(page, where) {
  const wide = await sideways(page);
  assert.ok(wide <= 1, `${where}: ${wide}px sideways`);
  const small = await page.$$eval('#wh-root .wh-body button, #wh-root .wh-body input:not([type=file]), #wh-root .wh-body select', (els) => els.filter((e) => e.offsetParent && !e.classList.contains('ws-x') && e.getBoundingClientRect().height < 39.5).map((e) => `${e.tagName}.${e.className} ${Math.round(e.getBoundingClientRect().height)}`));
  assert.deepStrictEqual(small, [], `${where}: too small to tap`);
  const out = await page.$$eval('#wh-root .wcard .tg', (els) => els.filter((e) => e.offsetParent).filter((e) => {
    const r = e.getBoundingClientRect();
    const c = e.closest('.wcard').getBoundingClientRect();
    return r.right > c.right + 1 || r.left < c.left - 1;
  }).map((e) => e.textContent));
  assert.deepStrictEqual(out, [], `${where}: a tag past its card`);
}
/** «الموافقات»: the warehouse's cards on the tab, and controls shorter than 44 px (as test/e2e/wh-decide.e2e.js). */
const cards = (page, n) => page.waitForFunction((k) => document.querySelectorAll('#apv-wh .whd-card').length === k, n);
const small = (page) => page.evaluate(() => [...document.querySelectorAll('#apv-wh :is(button, a.btn, input:not([type=hidden]), select)')]
  .filter((el) => { const r = el.getBoundingClientRect(); return r.width && r.height && r.height < 44; }).map((el) => `${el.tagName}.${el.className} ${Math.round(el.getBoundingClientRect().height)}`));
async function apFits(page, where) {
  const wide = await sideways(page);
  assert.ok(wide <= 1, `${where}: ${wide}px sideways`);
  assert.deepStrictEqual(await small(page), [], `${where}: under 44 px`);
  const out = await page.$$eval('#apv-wh *', (els) => els.filter((e) => {
    const r = e.getBoundingClientRect();
    return r.width && r.height && (r.right > window.innerWidth + 1 || r.left < -1);
  }).map((e) => `${e.tagName}.${e.className} «${e.textContent.trim().slice(0, 30)}»`));
  assert.deepStrictEqual(out, [], `${where}: past the edge`);
}
const photosIn = (page, sel) => page.waitForFunction((s) => { const imgs = [...document.querySelectorAll(`${s} img[data-whd-photo]`)]; return imgs.length && imgs.every((i) => i.src.startsWith('blob:') && i.naturalWidth > 0); }, sel);
/** The tab's badge: '' while nothing waits (hidden), else its number. Read once the warehouse's cards are counted. */
async function badge(page, want) {
  await page.waitForFunction((w) => {
    const n = window.AdminWarehouseDecide && window.AdminWarehouseDecide.waiting();
    const el = document.querySelector('#ap-count');
    return n != null && el && el.textContent === w && el.hidden === !w;
  }, want);
}
/** The flashes over the cards, newest first (their words, without the ✓). */
const flashes = async (page) => plain(await page.$$eval('#apv-wh .whd-flash', (els) => els.map((x) => x.lastElementChild.textContent).join(' | ')));

test('1. the storekeeper types a return with a gap (Arabic, 360 px): charged to the printer as soon as it is saved, no money; the toast, the hand-over\'s card, «عليهم»', async () => {
  let { ctx, page } = await open({ who: 'mahmoud', width: 360 });
  await page.click('#wh-root [data-ws-ho="WS-0001"]');
  await page.waitForSelector('#wh-root .ws-back [data-ws-save]');
  assert.match(await text(page, '#wh-root .ws-back h2'), /^استلام من مطبعة أو ورشة/);
  // The slip says it to the printer too.
  assert.match(await text(page, '#wh-root .ws-slip .paper'), /أي قطعة بايظة أو ناقصة بتتحسب على المطبعة\/الورشة، إلا لو الإدارة قررت غير كده\./);
  await page.fill('#wh-root [data-ws-q="0:good"]', '١');
  await page.fill('#wh-root [data-ws-q="0:spoiled"]', '1');
  await page.fill('#wh-root [data-ws-q="0:missing"]', '١');
  const rule = await text(page, '#wh-root [data-ws-rule]');
  assert.match(rule, new RegExp(`فرق قطعتين \\(١ بايظ و١ ناقص\\): على ${NOUR}، بيتخصم من اللي علينا ليها أول ما تسجّل\\. الإدارة تقدر تخليه علينا من «الموافقات»\\. القطعة السليمة بتكمل على الطلب\\.`));
  assert.doesNotMatch(rule, /ج\.م\.|حوالي/, 'no money without «يشوف الأسعار»');
  assert.doesNotMatch(rule, /بيروح للإدارة|مستني/, 'nothing waits for Management');
  await page.setInputFiles('#wh-root [data-ws-file]', photoFile);
  await page.waitForSelector('#wh-root .ws-ph img');
  await wsFits(page, 'the return typed, 360');
  await shot(page, 'gap-charged-keeper-ar-360-typed');
  await page.click('#wh-root [data-ws-save]');
  await toast(page, new RegExp(`اتسجّل WR-0001: الفرق على ${NOUR}\\.`));
  // The hand-over's page: the gap's card (charged, not waiting; no money, no way to change it), the return «عليهم».
  await page.waitForSelector('#wh-root [data-ws-gap="WR-0001"][data-ws-charged]');
  const card = await text(page, '#wh-root [data-ws-gap="WR-0001"]');
  for (const re of [/^في «الموافقات»: فرق مطبعة\/ورشة ?الإدارة بس ?مش مستني قرار: اتسجل على المطبعة\/الورشة، والإدارة تقدر تغيّره ?اتسجل: المطبعة\/الورشة تدفع/,
    new RegExp(`${NOUR}، WR-0001، POD-`), /اتسلم ٣، رجع ١ سليم، و١ بايظ، و١ ناقص\./, new RegExp(`على ${NOUR}، اتخصم من اللي علينا ليها\\. الإدارة تقدر تخليه علينا من «الموافقات»\\.$`)]) assert.match(card, re);
  assert.doesNotMatch(card, /ج\.م\./);
  assert.strictEqual(await page.locator('#wh-root [data-wh-approvals]').count(), 0, 'no way to «الموافقات» for him');
  assert.match(await text(page, '#wh-root .ws-returns'), /WR-0001 ?عليهم/);
  assert.match(await text(page, '#wh-root .ws-slip h2'), /رجع كله/);
  await wsFits(page, 'the hand-over with its charged gap, 360');
  await shot(page, 'gap-charged-keeper-ar-360-saved');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();

  // The server: done, charged to Al Nour by default (2 × EGP 36), the photo on the return, nothing waiting.
  const wr = (await asOwner('/api/admin/warehouse/workshops')).notes.find((n) => n.no === 'WR-0001');
  ids.wr1 = wr;
  assert.deepStrictEqual([wr.status, wr.gap.pieces, wr.gap.cost, (wr.photos || []).length], ['done', 2, 72, 1]);
  assert.deepStrictEqual([wr.decision.byDefault, wr.decision.chargedCost, wr.decision.wastedCost, wr.decision.lines.map((l) => l.charged)], [true, 72, 0, [2]]);
  assert.strictEqual((await asOwner('/api/admin/warehouse')).todo.gapsWaiting, 0);
  // The books: Dr 2150 Al Nour's account 72 (what we owe it goes down), Cr 1300 72; nothing to our waste; and on its
  // statement: 72 off what we owe it.
  const b = books();
  assert.deepStrictEqual([less(b.b2150, ids.books0.b2150), less(b.b5400, ids.books0.b5400), b.b1300], [72, 0, await stockValue()]);
  assert.deepStrictEqual((await gapLines(ids.nour)).map((l) => [l.debit, l.credit]), [[0, 72]]);

  // The same hand-over in English on a computer, for the storekeeper: the card and the return's tag; no money.
  ({ ctx, page } = await open({ who: 'mahmoud', lang: 'en' }));
  await page.click('#wh-root tr.ws-click:has-text("WR-0001")');
  await page.waitForSelector('#wh-root [data-ws-gap="WR-0001"][data-ws-charged]');
  const en = await text(page, '#wh-root [data-ws-gap="WR-0001"]');
  for (const re of [/^In “Approvals”: a printer’s or workshop’s gap ?Management only ?Not waiting for a decision: charged to the printer or workshop, and Management can change it ?Booked: the printer or workshop pays/,
    /Sent 3; 1 good back, 1 spoiled, 1 missing\./, new RegExp(`Charged to ${NOUR}, off what we owe it\\. Management can make it ours in “Approvals”\\.$`)]) assert.match(en, re);
  assert.doesNotMatch(en, /EGP|[«»]/);
  assert.match(await text(page, '#wh-root .ws-returns'), /WR-0001 ?Charged to them/);
  await wsFits(page, 'the hand-over in English, 1366');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('2. Management types a return with a gap (English): what it is worth, charged to the workshop as it is saved; the toast; the card with the way to “Approvals”', async () => {
  const { ctx, page } = await open({ lang: 'en' });
  await page.click('#wh-root [data-ws-ho="WS-0002"] .btn-dark');
  await page.waitForSelector('#wh-root .ws-back [data-ws-save]');
  assert.match(await text(page, '#wh-root .ws-back h2'), /^Back from a printer or workshop/);
  // The mugs: 2 good, 1 spoiled, 1 missing; the cartons: 3 good, 2 spoiled, 1 missing. The gap: 5 pieces, about
  // 2 × EGP 36 + 3 × EGP 4 = EGP 84.
  await page.fill('#wh-root [data-ws-q="0:good"]', '2');
  await page.fill('#wh-root [data-ws-q="0:spoiled"]', '1');
  await page.fill('#wh-root [data-ws-q="0:missing"]', '1');
  await page.fill('#wh-root [data-ws-q="1:good"]', '3');
  await page.fill('#wh-root [data-ws-q="1:spoiled"]', '2');
  await page.fill('#wh-root [data-ws-q="1:missing"]', '1');
  const rule = await text(page, '#wh-root [data-ws-rule]');
  assert.match(rule, new RegExp(`A gap of 5 pieces \\(3 spoiled, 2 missing\\): charged to ${SALAM}, about EGP\\s?84, off what we owe it as soon as you save\\. Management can make it ours in “Approvals”\\.`));
  assert.doesNotMatch(rule, /[«»]|goes to Management/);
  await shot(page, 'gap-charged-mg-en-1366-typed');
  await page.click('#wh-root [data-ws-save]');
  await toast(page, new RegExp(`WR-0002 saved: the gap is charged to ${SALAM}\\.`));
  await page.waitForSelector('#wh-root [data-ws-gap="WR-0002"][data-ws-charged]');
  const card = await text(page, '#wh-root [data-ws-gap="WR-0002"]');
  assert.match(card, /Sent 10; 5 good back, 3 spoiled, 2 missing\./);
  assert.match(card, new RegExp(`Charged to ${SALAM}: EGP\\s?84, off what we owe it\\. Management can make it ours in “Approvals”\\.`));
  assert.strictEqual(await page.locator('#wh-root [data-ws-gap="WR-0002"] [data-wh-approvals]').count(), 1, 'Management\'s way to “Approvals”');
  assert.match(await text(page, '#wh-root .ws-returns'), /WR-0002 ?Charged to them/);
  await wsFits(page, 'Management\'s hand-over, 1366');
  await shot(page, 'gap-charged-mg-en-1366-saved');
  const wr = (await asOwner('/api/admin/warehouse/workshops')).notes.find((n) => n.no === 'WR-0002');
  ids.wr2 = wr;
  assert.deepStrictEqual([wr.status, wr.gap.pieces, wr.gap.cost, wr.decision.byDefault, wr.decision.chargedCost, wr.decision.lines.map((l) => [l.charged, l.chargedCost])], ['done', 5, 84, true, 84, [[2, 72], [3, 12]]]);
  const b = books();
  assert.deepStrictEqual([less(b.b2150, ids.books0.b2150), less(b.b5400, ids.books0.b5400), b.b1300], [72 + 84, 0, await stockValue()]);
  assert.deepStrictEqual((await gapLines(ids.salam)).map((l) => l.credit).sort((x, y) => x - y), [12, 72]);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('3. Management in «الموافقات»: the charged cards in Arabic and English, 1366 and 360 px, nothing sideways; not on the badge; «مفيش حاجة مستنياك» until something waits', async () => {
  // Arabic, 1366: only the two charged gaps: nothing waits, said on top; the badge has nothing.
  let { ctx, page } = await open({ tab: 'approvals' });
  await cards(page, 2);
  await page.evaluate(() => { const d = document.querySelector('#tab-approvals [data-apv-fold="fyi"]'); if (d && !d.open) d.open = true; }); // («للعلم بس» is a fold now: #284)
  assert.strictEqual(await page.locator('#apv-wh [data-whd-charged]').count(), 2);
  assert.strictEqual(await page.locator('#apv-wh [data-whd-gap]').count(), 0, 'no gap waiting for a decision');
  assert.match(await text(page, '#tab-approvals [data-ap-empty="pending"]'), /مفيش حاجة مستنية موافقتك/); // (#284: the charged ones in the fold «للعلم بس (٢)»)
  assert.match(await text(page, '#tab-approvals [data-apv-fold="fyi"] > summary'), /للعلم بس \(٢\)/);
  await badge(page, '');
  const c1 = await text(page, `#apv-wh [data-whd-charged="${ids.wr1.id}"]`);
  for (const re of [/^فرق مطبعة\/ورشة ?الإدارة بس ?مش مستني قرار: اتسجل على المطبعة\/الورشة، والإدارة تقدر تغيّره ?اتسجل: المطبعة\/الورشة تدفع/,
    new RegExp(`${NOUR}، WR-0001، POD-`), /اتسلم ٣ قطعة، رجع ١ سليم، ١ بايظ \(بالصور\)، ١ ناقص\. ٢ × ٣٦ ج\.م\. = ٧٢ ج\.م\./,
    new RegExp(`✓ المطبعة/الورشة تدفع ?من الأول ?٧٢ ج\\.م\\. اتخصمت من اللي علينا لـ ${NOUR}، في كشف حسابها في «الموردين والمطابع والورش»\\.`),
    /علينا ?لو الغلط مش منهم \(مثلًا الملف اللي بعتناه كان غلط\): ٧٢ ج\.م\. بتتسجل هالك \(٥٤٠٠\)، وبترجع لحسابها\./, /كل قطعة لوحدها ?خليها علينا$/]) assert.match(c1, re);
  const c2 = await text(page, `#apv-wh [data-whd-charged="${ids.wr2.id}"]`);
  for (const re of [new RegExp(`${SALAM}، WR-0002، POD-`), /اتسلم ١٠ قطعة، رجع ٥ سليم، ٣ بايظ، ٢ ناقص\./, /٥ قطعة = ٨٤ ج\.م\./,
    new RegExp(`٨٤ ج\\.م\\. اتخصمت من اللي علينا لـ ${SALAM}`)]) assert.match(c2, re);
  await photosIn(page, `#apv-wh [data-whd-charged="${ids.wr1.id}"]`);
  assert.doesNotMatch(await text(page, '#tab-approvals'), /·/);
  await apFits(page, 'ar 1366');
  await shot(page, 'gap-charged-approvals-ar-1366');
  assert.deepStrictEqual([page.errors, page.boxes], [[], []]);
  await ctx.close();

  // Arabic, 360: nothing sideways, the cards and «كل قطعة لوحدها» (starting from what is charged now, in the page's
  // digits: the mugs 2, the cartons 3; none ours yet).
  ({ ctx, page } = await open({ tab: 'approvals', width: 360 }));
  await cards(page, 2);
  await photosIn(page, `#apv-wh [data-whd-charged="${ids.wr1.id}"]`);
  await apFits(page, 'ar 360');
  await shot(page, 'gap-charged-approvals-ar-360');
  await page.evaluate(() => { const d = document.querySelector('#tab-approvals [data-apv-fold="fyi"]'); if (d && !d.open) d.open = true; }); // («للعلم بس» is a fold now: #284)
  await page.click(`#apv-wh [data-whd-charged="${ids.wr2.id}"] [data-whd-ch-per="1"]`);
  await page.waitForSelector(`#apv-wh [data-whd-charged="${ids.wr2.id}"] .whd-split`);
  assert.deepStrictEqual(await page.$$eval(`#apv-wh [data-whd-charged="${ids.wr2.id}"] .whd-split [data-whd-key]`, (els) => els.map((e) => e.value)), ['٢', '٣']);
  assert.deepStrictEqual(await page.$$eval(`#apv-wh [data-whd-charged="${ids.wr2.id}"] .whd-split [data-whd-waste]`, (els) => els.map((e) => e.textContent.trim())), ['٠', '٠']);
  await apFits(page, 'ar 360, piece by piece');
  await shot(page, 'gap-charged-approvals-ar-360-split');
  // («الفرق كله مرة واحدة» goes back to the two choices.)
  await page.click(`#apv-wh [data-whd-charged="${ids.wr2.id}"] [data-whd-ch-per="0"]`);
  await page.waitForSelector(`#apv-wh [data-whd-charged="${ids.wr2.id}"] [data-whd-ch-ours]`);
  // (#282 F11: both buttons outlined, as on the approved picture ni-w4a: «خليها علينا» is not the dark, main one.)
  assert.strictEqual(await page.getAttribute(`#apv-wh [data-whd-charged="${ids.wr2.id}"] [data-whd-ch-ours]`, 'class'), 'btn');
  assert.deepStrictEqual([page.errors, page.boxes], [[], []]);
  await ctx.close();

  // English, 1366 and 360.
  for (const width of [1366, 360]) {
    ({ ctx, page } = await open({ tab: 'approvals', lang: 'en', width }));
    await cards(page, 2);
    const all = await text(page, '#apv-wh');
    // (#284: no «Warehouse: …» head over them; they sit in the fold “For the record only (2)”.)
    await page.evaluate(() => { const d = document.querySelector('#tab-approvals [data-apv-fold="fyi"]'); if (d && !d.open) d.open = true; }); // («للعلم بس» is a fold now: #284)
    for (const re of [/For the record only \(2\)/,
      /A printer’s or workshop’s gap ?Management only ?Not waiting for a decision: charged to the printer or workshop, and Management can change it ?Booked: the printer or workshop pays/,
      new RegExp(`${NOUR} · WR-0001 · POD-|${NOUR}, WR-0001, POD-`), /Sent 3 pieces; 1 good back, 1 spoiled \(with photos\), 1 missing\./,
      new RegExp(`✓ The printer or workshop pays ?By default ?EGP\\s?72 came off what we owe ${NOUR}, on its statement in “Suppliers, printers & workshops”\\.`),
      /Ours ?When it was not their mistake \(e\.g\. the file we sent was wrong\): EGP\s?72 goes to waste \(5400\) and back to its account\./, /Decide per piece ?Make it ours/]) assert.match(all, re);
    assert.doesNotMatch(all, /[«»]/);
    await badge(page, '');
    await photosIn(page, `#apv-wh [data-whd-charged="${ids.wr1.id}"]`);
    await apFits(page, `en ${width}`);
    await shot(page, `gap-charged-approvals-en-${width}`);
    assert.deepStrictEqual([page.errors, page.boxes], [[], []]);
    await ctx.close();
  }

  // Something waits (the storekeeper's waste): «مستني قرارك» on top, and the badge counts it alone.
  ids.waste = (await asKeeper('/api/admin/warehouse/waste', 'POST', { lines: [{ materialId: ids.mug, variantId: ids.vid, qty: 1 }], reason: 'اتكسر وهو بيتشال' })).note;
  assert.strictEqual(ids.waste.status, 'waiting');
  ({ ctx, page } = await open({ tab: 'approvals' }));
  await cards(page, 3);
  assert.match(await text(page, '#apv-wh .whd-head'), /^المخزن: مستني قرارك/);
  await badge(page, '١');
  assert.deepStrictEqual([page.errors, page.boxes], [[], []]);
  await ctx.close();
});

test('4. not Management: the storekeeper and Finance (who sees prices) never see the cards, and changing a gap is refused (403)', async () => {
  assert.strictEqual((await asOwner('/api/admin/warehouse/approvals')).charged.length, 2, 'Management has two cards meanwhile');
  for (const [who, tk] of [['mahmoud', keeper], ['sara', ids.finance]]) {
    const { ctx, page } = await open({ who, tab: 'approvals' });
    await page.waitForSelector('#tab-approvals .apv-lead');
    assert.strictEqual(await page.locator('#apv-wh, [data-whd-charged]').count(), 0, `${who}: no warehouse cards`);
    for (const wr of [ids.wr1, ids.wr2]) {
      for (const body of [{ pays: 'waste' }, { lines: [{ materialId: ids.mug, variantId: ids.vid, house: 0, waste: 2 }] }]) {
        const r = await call(`/api/admin/warehouse/gaps/${wr.id}/change`, 'POST', body, tk);
        assert.strictEqual(r.status, 403, `${who} ${wr.no} ${JSON.stringify(body)}`);
      }
    }
    for (const url of ['/api/admin/warehouse/approvals', '/api/admin/warehouse/gaps']) assert.strictEqual((await call(url, 'GET', undefined, tk)).status, 403, `${who} ${url}`);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
  // Finance sees what the gap cost on the hand-over's card, but has no way to «الموافقات».
  const { ctx, page } = await open({ who: 'sara' });
  await page.click('#wh-root tr.ws-click:has-text("WR-0002")');
  await page.waitForSelector('#wh-root [data-ws-gap="WR-0002"][data-ws-charged]');
  assert.match(await text(page, '#wh-root [data-ws-gap="WR-0002"]'), new RegExp(`على ${SALAM}: ٨٤ ج\\.م\\.، اتخصم من اللي علينا ليها\\.`));
  assert.strictEqual(await page.locator('#wh-root [data-wh-approvals]').count(), 0);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
  // Nothing changed.
  const g = await asOwner('/api/admin/warehouse/gaps');
  assert.deepStrictEqual(g.charged.map((x) => [x.no, x.decision.chargedCost, x.decision.wastedCost]).sort(), [['WR-0001', 72, 0], ['WR-0002', 84, 0]]);
});

test('5. Management changes them: «خليها علينا» (the books, the printer\'s statement), then «كل قطعة لوحدها» on the other; the flash, the card gone, the badge only the waste', async () => {
  const { ctx, page } = await open({ tab: 'approvals' });
  await cards(page, 3);
  await badge(page, '١');
  // The old decision is for gaps saved before only: on a charged one it is refused.
  const old = await call(`/api/admin/warehouse/gaps/${ids.wr2.id}`, 'POST', { pays: 'house' });
  assert.deepStrictEqual([old.status, old.json.code], [409, 'whGapDecided']);
  assert.strictEqual((await call(`/api/admin/warehouse/gaps/${ids.wr1.id}/change`, 'POST', { pays: 'house' })).json.code, 'whGapSame', 'it is Al Nour\'s already');

  // «خليها علينا» on Al Nour's: the whole EGP 72 is our waste.
  await page.evaluate(() => { const d = document.querySelector('#tab-approvals [data-apv-fold="fyi"]'); if (d && !d.open) d.open = true; }); // («للعلم بس» is a fold now: #284)
  await page.click(`#apv-wh [data-whd-charged="${ids.wr1.id}"] [data-whd-ch-ours]`);
  await page.waitForFunction(() => document.querySelector('#apv-wh .whd-flash'));
  assert.strictEqual(await flashes(page), 'WR-0001: ٧٢ ج.م. هالك علينا.');
  await cards(page, 2);
  assert.strictEqual(await page.locator(`#apv-wh [data-whd-charged="${ids.wr1.id}"]`).count(), 0, 'the card leaves');
  await badge(page, '١');
  let g = await asOwner('/api/admin/warehouse/gaps');
  assert.deepStrictEqual(g.charged.map((x) => x.no), ['WR-0002']);
  let d = g.decided.find((x) => x.id === ids.wr1.id).decision;
  assert.deepStrictEqual([d.chargedCost, d.wastedCost, d.byDefault, d.changes.length, d.lines.map((l) => [l.charged, l.wasted])], [0, 72, true, 1, [[0, 2]]]);
  // The books: 72 back off Al Nour's account into our waste (5400); its statement has nothing any more.
  let b = books();
  assert.deepStrictEqual([less(b.b2150, ids.books0.b2150), less(b.b5400, ids.books0.b5400), b.b1300], [84, 72, await stockValue()]);
  assert.deepStrictEqual(await gapLines(ids.nour), []);
  // His decision now: a photo on it is refused; the same change again is refused.
  const ph = await fetch(`${srv.base}/api/admin/warehouse/notes/${ids.wr1.id}/photos`, { method: 'POST', headers: { 'Content-Type': 'image/jpeg', Authorization: `Bearer ${keeper}` }, body: fs.readFileSync(photoFile) });
  assert.strictEqual(ph.status, 409);
  assert.strictEqual((await ph.json()).code, 'whPhotoDecided');
  assert.strictEqual((await call(`/api/admin/warehouse/gaps/${ids.wr1.id}/change`, 'POST', { pays: 'waste' })).json.code, 'whGapSame');

  // «كل قطعة لوحدها» on Al Salam's: the mugs 1 theirs and 1 ours, the cartons all 3 theirs.
  await page.evaluate(() => { const d = document.querySelector('#tab-approvals [data-apv-fold="fyi"]'); if (d && !d.open) d.open = true; }); // («للعلم بس» is a fold now: #284)
  const card = `#apv-wh [data-whd-charged="${ids.wr2.id}"]`;
  await page.click(`${card} [data-whd-ch-per="1"]`);
  await page.waitForSelector(`${card} .whd-split [data-whd-key]`);
  assert.deepStrictEqual(await page.$$eval(`${card} .whd-split tbody tr`, (trs) => trs.map((tr) => [tr.querySelector('td').textContent.trim().split(' ')[0], tr.querySelector('[data-whd-key]').value])), [['مج', '٢'], ['كرتونة', '٣']]);
  await page.locator(`${card} .whd-split tbody tr`, { hasText: 'مج سيراميك' }).locator('[data-whd-key]').fill('١');
  assert.deepStrictEqual(await page.$$eval(`${card} .whd-split [data-whd-waste]`, (els) => els.map((e) => e.textContent.trim())), ['١', '٠']);
  await shot(page, 'gap-charged-approvals-ar-1366-split');
  await page.click(`${card} [data-whd-ch-split]`);
  await page.waitForFunction(() => document.querySelectorAll('#apv-wh .whd-flash').length === 2);
  assert.strictEqual(await flashes(page), `WR-0002: ${SALAM} تتحمّل ٤٨ ج.م.، و٣٦ ج.م. هالك علينا. | WR-0001: ٧٢ ج.م. هالك علينا.`);
  await cards(page, 1);
  assert.strictEqual(await page.locator('#apv-wh [data-whd-charged]').count(), 0);
  // Only the waste waits: «مستني قرارك», the badge still 1.
  assert.match(await text(page, '#apv-wh .whd-head'), /^المخزن: مستني قرارك/);
  await badge(page, '١');
  await shot(page, 'gap-charged-approvals-ar-1366-done');
  g = await asOwner('/api/admin/warehouse/gaps');
  assert.deepStrictEqual([g.waiting, g.charged], [[], []]);
  d = g.decided.find((x) => x.id === ids.wr2.id).decision;
  assert.deepStrictEqual([d.chargedCost, d.wastedCost, d.changes.length, d.lines.map((l) => [l.charged, l.wasted, l.chargedCost, l.wastedCost])], [48, 36, 1, [[1, 1, 36, 36], [3, 0, 12, 0]]]);
  // The books: Al Salam pays 48 (2150), 36 more our waste (5400: 72 + 36); its statement: 36 for a mug, 12 for the cartons.
  b = books();
  assert.deepStrictEqual([less(b.b2150, ids.books0.b2150), less(b.b5400, ids.books0.b5400), b.b1300], [48, 108, await stockValue()]);
  assert.deepStrictEqual((await gapLines(ids.salam)).map((l) => l.credit).sort((x, y) => x - y), [12, 36]);
  assert.strictEqual((await asOwner('/api/admin/warehouse')).todo.gapsWaiting, 0);
  // The returns on the hand-overs are Management's decisions now: «اتقرر», no charged card.
  await goTab(page, 'warehouse');
  await page.click('#wh-root [data-wh-view="ws"]');
  await page.waitForSelector('#wh-root .ws-list');
  await page.click('#wh-root tr.ws-click:has-text("WR-0001")');
  await page.waitForSelector('#wh-root .ws-returns');
  assert.match(await text(page, '#wh-root .ws-returns'), /WR-0001 ?اتقرر/);
  assert.strictEqual(await page.locator('#wh-root [data-ws-charged]').count(), 0);
  assert.deepStrictEqual([page.errors, page.boxes], [[], []]);
  await ctx.close();
});
