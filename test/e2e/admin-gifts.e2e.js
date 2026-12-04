'use strict';

// «أضف هدية» / "Add a gift" (Gifts release 1, owner's design of 29 Nov 2026, screen "1b. Adding a gift") in the browser
// against a real server, with real team members (made through the Team API with their one-time links). Management:
// with nothing ticked yet the dialog points to «الخامات والمخزون» (its button goes there); a material ticked «ينفع هدية»
// in Materials (the list tags it «هدية»); on an order, the dialog adds a copy of its mug (the cost line from the server,
// a double click sends once, the keyboard back on «أضف هدية») and a sticker pack from stock (what is left said; stock
// goes down); a material unticked meanwhile: the server's words in the dialog. English on a phone (360 px): one column,
// no sideways scroll, 44 px buttons, a copy and half a metre of ribbon. Operations and Finance never see «أضف هدية».
// QA #99, G-10 (Arabic on a computer and a phone, English on a phone): the texts that say when the customer sees the
// gift follow «مفاجأة»; two mugs in one order say their numbers and the first is chosen on both screens; a copy for an
// order whose pieces are all made says the order goes back to waiting (an extra never does); 21 pieces: "20 at most".
// GIFT_SHOTS=<dir> saves screenshots there.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { madeOutside } = require('../made-outside');

const SHOTS = process.env.GIFT_SHOTS || '';
let srv;
let browser;
let ownerToken;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const call = (url, method, body, token) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
const asOwner = (url, method = 'GET', body) => call(url, method, body, ownerToken)
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });

const PEOPLE = {
  owner: { username: 'nour', name: 'Nour نور', roles: ['owner'] },
  operations: { username: 'omar', name: 'Omar عمر', roles: ['operations'] },
  finance: { username: 'hala', name: 'Hala هالة', roles: ['finance'] },
};
const password = (role) => `${PEOPLE[role].username}-long-password`;
async function addMember(role) {
  const p = PEOPLE[role];
  const r = await asOwner('/api/admin/staff', 'POST', { name: p.name, username: p.username, roles: p.roles });
  const token = new URL(r.setupLink, srv.base).searchParams.get('setup');
  const done = await post('/api/admin/setup', { token, password: password(role) });
  assert.strictEqual(done.status, 200, await done.clone().text());
}

const CUSTOMER = { name: 'Mona Ali منى', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '12 Abbas El Akkad St' };
const MUG = { w: 2590, h: 1049 };
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
/** A mug designed and approved: its id and its proof. */
async function mugDesign() {
  const created = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } })).json();
  for (const name of created.files) {
    const body = name.endsWith('-print.png') ? await art(MUG.w, MUG.h) : name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : await art(60, 52);
    await fetch(`${srv.base}/api/designs/${created.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': created.uploadToken }, body });
  }
  const d = await (await fetch(`${srv.base}/api/designs/${created.id}/complete`, { method: 'POST', headers: { 'x-upload-token': created.uploadToken } })).json();
  const proof = await (await fetch(`${srv.base}/api/designs/${d.id}/proof`)).json();
  return { id: d.id, proofHash: proof.proofHash };
}
/** Mugs ordered at checkout (not made, not shipped): their order. `n`: how many mugs, each its own item (QA #99, G-10). */
async function mugOrder(n = 1) {
  const ds = [];
  for (let i = 0; i < n; i += 1) ds.push(await mugDesign());
  const designIds = ds.map((d) => d.id);
  const q = await (await post('/api/cart/quote', { designIds })).json();
  const r = await post('/api/orders', { customer: CUSTOMER, designIds, expectedTotal: q.total, approvals: Object.fromEntries(ds.map((d) => [d.id, { proofHash: d.proofHash }])) });
  assert.strictEqual(r.status, 201, await r.clone().text());
  return r.json();
}
/** Two mugs in one order, both made (printed): nothing left to make. */
async function madeOrder() {
  const o = await mugOrder(2);
  for (const it of o.items) await madeOutside(asOwner, it.id);
  return o;
}
const S = { a: null, b: null, two: null, sup: null, mugMat: null, stickers: null, ribbon: null, kraft: null };
const orderRow = async (id) => (await asOwner(`/api/admin/orders?ids=${id}`)).orders[0];
const material = async (id) => (await asOwner('/api/admin/materials')).materials.find((m) => m.id === id);
const cairoDay = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

async function signIn(role, { lang = 'ar', width = 1366 } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: width < 1000 ? 780 : 900 }, ...(width < 1000 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('dialog', (d) => { page.errors.push(`a browser box: ${d.message()}`); d.dismiss().catch(() => {}); });
  page.giftPosts = 0;
  page.on('request', (r) => { if (r.method() === 'POST' && /^\/api\/admin\/orders\/[^/]+\/gifts$/.test(new URL(r.url()).pathname)) page.giftPosts += 1; });
  await page.goto(`${srv.base}/admin`);
  await page.fill('#username', PEOPLE[role].username);
  await page.fill('#password', password(role));
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await ensureGifts(page, role === 'owner');
  return { ctx, page };
}
/**
 * The dialog's files are wired into admin.html (and AdminGifts.init into admin.js) by the main session. Until they are,
 * the test puts them on the page itself, with the dashboard's own sign-in, so the real «أضف هدية» button opens it.
 */
async function ensureGifts(page, owner) {
  const wired = await page.evaluate(() => Boolean(window.AdminGifts) && Boolean(document.querySelector('link[href^="/css/admin-gifts.css"]'))); // wh: (the link carries ?v=…; the real wiring's go() reaches «الخامات والمخزون» inside «المخزن», W-19)
  if (wired) return;
  await page.addStyleTag({ url: '/css/admin-gifts.css' });
  await page.addScriptTag({ url: '/js/i18n-admin-gifts.js' });
  await page.addScriptTag({ url: '/js/admin-gifts.js' });
  await page.evaluate((isOwner) => {
    const api = (url, opt = {}) => POD.api(url, { ...opt, headers: { ...(opt.headers || {}), Authorization: `Bearer ${sessionStorage.getItem('pod-admin-token')}` } });
    const go = (tab) => {
      const side = document.querySelector(`#na-nav [data-tab="${tab}"]`);
      if (side && side.offsetParent) side.click();
      else { document.querySelector('#na-bottom [data-more]').click(); document.querySelector(`#na-sheet [data-go="${tab}"]`).click(); }
    };
    AdminGifts.init({ api, access: () => ({ owner: isOwner }), go });
  }, owner);
}
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const money = (page, n) => page.evaluate((v) => POD.money(v), n);
async function waitToast(page, re) {
  await page.waitForFunction((src) => [...document.querySelectorAll('#toast-root .toast')].some((x) => new RegExp(src).test(x.textContent)), re.source, { timeout: 10000 });
}
async function shot(page, name) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
}
const DLG = 'dialog.gift-dlg[open]';
/** All orders, with this order open beside the list (or full screen on a phone). */
async function openOrder(page, id, { owner = true } = {}) {
  if (!(await page.isVisible('#tab-orders'))) await goTab(page, 'orders');
  if (owner && await page.isVisible(`#na-panel [data-gift-add="${id}"]`)) return;
  if (!owner && await page.isVisible('#na-panel.na-panel-order')) return;
  const btn = page.locator(`[data-ship-toggle="${id}"]:visible`).first();
  await btn.waitFor({ timeout: 15000 });
  await btn.click();
  await page.waitForSelector('#na-panel.na-panel-order');
}
async function openGiftDialog(page, id) {
  await openOrder(page, id);
  const add = page.locator(`#na-panel [data-gift-add="${id}"]`);
  await add.waitFor();
  await add.click();
  await page.waitForSelector(DLG);
}
/** The cost line once the server answered: its text. */
async function costText(page) {
  await page.waitForFunction(() => { const c = document.querySelector('dialog.gift-dlg [data-gift-cost]'); return c && c.dataset.state !== 'busy'; }, null, { timeout: 10000 });
  return (await page.textContent(`${DLG} [data-gift-cost]`)).trim();
}
async function waitCost(page, text) {
  await page.waitForFunction((want) => { const c = document.querySelector('dialog.gift-dlg [data-gift-cost]'); return c && c.textContent.trim() === want; }, text, { timeout: 10000 });
}
const estimate = async (q) => (await asOwner(`/api/admin/gifts/estimate?${new URLSearchParams(q)}`)).cost;

test.before(async () => {
  srv = await startServer();
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  for (const role of Object.keys(PEOPLE)) await addMember(role);
  S.a = await mugOrder();
  S.b = await mugOrder();
  // (Two mugs in one order, never given a gift here: QA #99, G-10.)
  S.two = await mugOrder(2);
  // Materials: the blank mug (what one mug uses, so a copy has a cost), stickers (bought: 200 in stock), ribbon by the
  // metre, kraft paper never given. None ticked «ينفع هدية» yet.
  S.sup = (await asOwner('/api/admin/parties', 'POST', { name: 'شركة الأمل للأدوات' })).id;
  const mat = (name, unit, price) => asOwner('/api/admin/materials', 'POST', { name, unit, kind: 'blank', suppliers: [{ partyId: S.sup, price }] }).then((m) => m.id);
  S.mugMat = await mat('مج سادة أبيض', 'piece', 32);
  S.stickers = await mat('باكو استيكرز', 'piece', 5);
  S.ribbon = await mat('شريطة ستان', 'meter', 10);
  S.kraft = await mat('ورق كرافت', 'piece', 2);
  await asOwner('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: S.mugMat, qty: 1, per: 'piece' }] });
  await asOwner('/api/admin/bills', 'POST', { partyId: S.sup, no: 'G-1', date: cairoDay(), lines: [{ materialId: S.stickers, text: 'باكو استيكرز', qty: 200, unit: 'piece', price: 5 }], paidNow: 0 });
  assert.strictEqual((await material(S.stickers)).stock, 200);
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('Management (Arabic, computer): Materials\' «ينفع هدية»; a copy of the mug (the cost, one send for a double click) and a sticker pack from stock; the server\'s words in the dialog', { timeout: 180000 }, async () => {
  const { ctx, page } = await signIn('owner', { lang: 'ar', width: 1366 });
  const no = await page.evaluate((n) => POD.orderNo(n), S.a.number);

  // Nothing ticked yet: the extras point to «المخزون» (W-95: the blanks given), and its button goes there.
  await openGiftDialog(page, S.a.id);
  await page.click(`${DLG} [data-gift-kind="extra"]`);
  await page.waitForSelector(`${DLG} [data-gift-nomats]`);
  assert.match(await page.textContent(`${DLG} [data-gift-nomats]`), /لسه مفيش حاجة من المخزون تنفع هدية[\s\S]*«المخزون» علّم على «ينفع هدية» في الخامات السادة/);
  await page.click(`${DLG} [data-gift-gomats]`);
  await page.waitForSelector('dialog.gift-dlg', { state: 'detached' });
  await page.waitForSelector('#tab-materials:not([hidden]) [data-fin-screen="materials"]');

  // A new material's form has the tick (not ticked); stickers ticked from its details.
  await page.click('#tab-materials [data-fin="m-new"]');
  await page.waitForSelector('dialog.fin-dlg[open]');
  assert.strictEqual(await page.isChecked('dialog.fin-dlg [name="gift"]'), false);
  assert.match(await page.textContent('dialog.fin-dlg label:has([name="gift"])'), /ينفع هدية/);
  assert.strictEqual((await page.textContent('dialog.fin-dlg [data-fin-gifthint]')).trim(), 'يظهر في «أضف هدية» على الطلبات (الخامات السادة؛ والمنتجات الجاهزة المرتجعة بتظهر دايمًا)');
  await page.click('dialog.fin-dlg [data-close]');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  assert.strictEqual(await page.$(`#tab-materials [data-fin-mat="${S.stickers}"] [data-fin-gift]`), null, 'no «هدية» tag yet');
  await page.click(`#tab-materials [data-fin="m-open"][data-id="${S.stickers}"]`);
  await page.waitForSelector('dialog.fin-sheet[open] [data-fin="m-edit"]');
  await page.click('dialog.fin-sheet[open] [data-fin="m-edit"]');
  await page.waitForSelector('dialog.fin-dlg:not(.fin-sheet)[open] [name="gift"]');
  await page.check('dialog.fin-dlg:not(.fin-sheet)[open] [name="gift"]');
  await shot(page, 'owner-ar-1366-material');
  await page.click('dialog.fin-dlg:not(.fin-sheet)[open] [data-ok]');
  await waitToast(page, /الصنف اتحفظ/);
  assert.strictEqual((await material(S.stickers)).gift, true, 'saved as gift: true');
  if (await page.isVisible('dialog.fin-sheet[open]')) await page.keyboard.press('Escape');
  await page.waitForSelector(`#tab-materials [data-fin-mat="${S.stickers}"] [data-fin-gift]`);
  assert.strictEqual((await page.textContent(`#tab-materials [data-fin-mat="${S.stickers}"] [data-fin-gift]`)).trim(), 'هدية');
  assert.strictEqual(await page.$(`#tab-materials [data-fin-mat="${S.kraft}"] [data-fin-gift]`), null);
  // (The ribbon ticked through the API: it goes away again below, while the dialog is open.)
  await asOwner(`/api/admin/materials/${S.ribbon}`, 'PUT', { name: 'شريطة ستان', unit: 'meter', lowAt: null, suppliers: [{ partyId: S.sup, price: 10 }], gift: true });

  // The order: «أضف هدية» opens the dialog.
  await openOrder(page, S.a.id);
  const add = page.locator(`#na-panel [data-gift-add="${S.a.id}"]`);
  assert.strictEqual((await add.textContent()).trim(), 'أضف هدية');
  await add.click();
  await page.waitForSelector(DLG);
  const title = await page.textContent(`${DLG} h3`);
  assert.strictEqual(title, `أضف هدية للطلب ⁦#${no}⁩`);
  assert.strictEqual((await page.textContent(`${DLG} .gift-dlg-note`)).trim(), 'مجانًا للعميل، بتتعمل وتتغلف مع طلبه');
  const said = await page.textContent(DLG);
  for (const s of ['نوع الهدية', 'نسخة تانية من قطعة', 'حاجة زيادة من المخزون', 'تصميم العميل على منتج تاني', 'تصميم جاهز', 'قريبًا', 'رسالة للعميل (اختياري)', 'بتظهر على كارت الهدية في العلبة وفي صفحة الطلب بعد الاستلام', 'مفاجأة: العميل يشوفها بعد الاستلام بس']) assert.ok(said.includes(s), s);
  assert.doesNotMatch(said, /·\s*[٠-٩]|[٠-٩]\s*·|محل(?!ي)|ضريب/);
  // Release 2: there and greyed, not a choice.
  for (const k of ['design', 'ready']) assert.strictEqual(await page.isDisabled(`${DLG} [data-gift-kind="${k}"] input`), true, k);
  await page.click(`${DLG} [data-gift-kind="ready"]`, { force: true });
  assert.strictEqual(await page.isChecked(`${DLG} [data-gift-kind="copy"] input`), true, 'a click on «قريبًا» changes nothing');
  // Two columns on a computer.
  const k1 = await page.locator(`${DLG} [data-gift-kind="copy"]`).boundingBox();
  const k2 = await page.locator(`${DLG} [data-gift-kind="extra"]`).boundingBox();
  assert.ok(Math.abs(k1.y - k2.y) < 2 && k2.x < k1.x, 'side by side (the second to the left in Arabic)');
  // The only item chosen; «مفاجأة» ticked; the cost from the server, asked again for 2.
  assert.strictEqual(await page.isChecked(`${DLG} [data-gift-item="${S.a.items[0].id}"] input`), true);
  assert.strictEqual(await page.isChecked(`${DLG} [name="surprise"]`), true);
  const one = await estimate({ orderId: S.a.id, kind: 'copy', itemId: S.a.items[0].id, qty: 1 });
  assert.ok(typeof one === 'number' && one > 0, `a mug has a cost: ${one}`);
  await waitCost(page, `هتكلفك حوالي ${await money(page, one)}، والعميل: مجانًا`);
  await page.click(`${DLG} [data-gift-step="qtyCopy"] [data-step="1"]`);
  assert.strictEqual(await page.inputValue(`${DLG} [name="qtyCopy"]`), '2');
  const two = await estimate({ orderId: S.a.id, kind: 'copy', itemId: S.a.items[0].id, qty: 2 });
  await waitCost(page, `هتكلفك حوالي ${await money(page, two)}، والعميل: مجانًا`);
  // Too many: said in the dialog, nothing sent.
  await page.fill(`${DLG} [name="qtyCopy"]`, '٢٥');
  assert.strictEqual(await costText(page), 'التكلفة لسه مش معروفة');
  await page.click(`${DLG} [data-ok]`);
  // (More than 20 says the most a gift takes, as the server does for 21; the cursor in the box. QA #99, G-10.)
  assert.strictEqual((await page.textContent(`${DLG} [data-err]`)).trim(), 'الهدية الواحدة أقصاها ٢٠ قطعة. لو عايز أكتر، ضيفها مرة تانية.');
  assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.name), 'qtyCopy');
  assert.strictEqual(page.giftPosts, 0);
  // (Not a number at all: still "a whole number from 1 to 20".)
  await page.fill(`${DLG} [name="qtyCopy"]`, '١٫٥');
  await page.click(`${DLG} [data-ok]`);
  assert.strictEqual((await page.textContent(`${DLG} [data-err]`)).trim(), 'العدد رقم صحيح من ١ لـ ٢٠.');
  assert.strictEqual(page.giftPosts, 0);
  await page.fill(`${DLG} [name="qtyCopy"]`, '٢');
  await page.fill(`${DLG} [name="message"]`, 'شكرًا إنك طلبتي مننا للمرة الخامسة ❤');
  assert.match(await page.textContent(`${DLG} [data-gift-count]`), /من ٢٠٠ حرف/);
  await waitCost(page, `هتكلفك حوالي ${await money(page, two)}، والعميل: مجانًا`);
  await shot(page, 'owner-ar-1366-copy');
  // A double click: one gift.
  await page.dblclick(`${DLG} [data-ok]`);
  await page.waitForSelector('dialog.gift-dlg', { state: 'detached' });
  await page.waitForSelector(`#na-panel [data-gift-tag]`);
  assert.strictEqual(page.giftPosts, 1, 'a double click sends once');
  let row = await orderRow(S.a.id);
  const gifts = row.items.filter((i) => i.gift);
  assert.strictEqual(gifts.length, 1);
  assert.deepStrictEqual([gifts[0].gift.message, gifts[0].gift.surprise, gifts[0].price], ['شكرًا إنك طلبتي مننا للمرة الخامسة ❤', true, 0]);
  assert.strictEqual(gifts[0].quantities ? gifts[0].quantities.reduce((n, l) => n + l.qty, 0) : gifts[0].copies, 2, 'two of them');
  // The keyboard is back on «أضف هدية» (drawn again with the order).
  await page.waitForFunction((id) => document.activeElement && document.activeElement.matches(`[data-gift-add="${id}"]`), S.a.id, { timeout: 5000 });

  // A sticker pack from stock: what is left, the cost, stock goes down.
  await openGiftDialog(page, S.a.id);
  await page.click(`${DLG} [data-gift-kind="extra"]`);
  await page.waitForSelector(`${DLG} [data-gift-mat="${S.stickers}"]`);
  const mats = await page.$$eval(`${DLG} [data-gift-mat]`, (els) => els.map((e) => e.dataset.giftMat));
  assert.deepStrictEqual(mats.sort(), [S.stickers, S.ribbon].sort(), 'only what is ticked «ينفع هدية»');
  assert.strictEqual((await page.textContent(`${DLG} [data-gift-mat="${S.stickers}"] [data-gift-left]`)).trim(), 'فاضل ٢٠٠ قطعة');
  await page.click(`${DLG} [data-gift-mat="${S.stickers}"]`);
  assert.strictEqual((await page.textContent(`${DLG} [data-gift-unit]`)).trim(), 'قطعة');
  await waitCost(page, `هتكلفك حوالي ${await money(page, 5)}، والعميل: مجانًا`);
  await page.uncheck(`${DLG} [name="surprise"]`);
  await shot(page, 'owner-ar-1366-extra');
  await page.click(`${DLG} [data-ok]`);
  await page.waitForSelector('dialog.gift-dlg', { state: 'detached' });
  await page.waitForSelector(`#na-panel [data-gift-extra]`);
  assert.strictEqual(page.giftPosts, 2);
  row = await orderRow(S.a.id);
  assert.deepStrictEqual(row.extras.map((x) => [x.materialId, x.qty, x.gift.surprise, x.gift.message]), [[S.stickers, 1, false, '']]);
  assert.strictEqual((await material(S.stickers)).stock, 199, 'taken from stock');

  // The ribbon unticked while the dialog is open: the server's words in the dialog, and the list as it is now.
  await openGiftDialog(page, S.a.id);
  await page.click(`${DLG} [data-gift-kind="extra"]`);
  await page.waitForSelector(`${DLG} [data-gift-mat="${S.ribbon}"]`);
  assert.strictEqual((await page.textContent(`${DLG} [data-gift-mat="${S.stickers}"] [data-gift-left]`)).trim(), 'فاضل ١٩٩ قطعة');
  await asOwner(`/api/admin/materials/${S.ribbon}`, 'PUT', { name: 'شريطة ستان', unit: 'meter', lowAt: null, suppliers: [{ partyId: S.sup, price: 10 }] });
  await page.click(`${DLG} [data-gift-mat="${S.ribbon}"]`);
  await page.fill(`${DLG} [name="qtyExtra"]`, '٠٫٥');
  await page.click(`${DLG} [data-ok]`);
  await page.waitForSelector(`${DLG} [data-err]:not([hidden])`);
  assert.strictEqual((await page.textContent(`${DLG} [data-err]`)).trim(), 'الصنف ده مش متعلّم عليه «ينفع هدية» في «المخزون».');
  await page.waitForFunction((id) => !document.querySelector(`dialog.gift-dlg [data-gift-mat="${id}"]`) && document.querySelector('dialog.gift-dlg [data-gift-mats]'), S.ribbon);
  assert.strictEqual(await page.isVisible(DLG), true, 'the dialog stays open');
  // Escape closes it; nothing more was added.
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog.gift-dlg', { state: 'detached' });
  assert.strictEqual(await page.isVisible('#na-panel.na-panel-order'), true, 'the order stays open');
  assert.strictEqual((await orderRow(S.a.id)).extras.length, 1);
  assert.ok(await noSideScroll(page));
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Management (English, phone 360 px): one column, no sideways scroll, 44 px buttons; a copy and half a metre of ribbon', { timeout: 180000 }, async () => {
  await asOwner(`/api/admin/materials/${S.ribbon}`, 'PUT', { name: 'Satin ribbon', unit: 'meter', lowAt: null, suppliers: [{ partyId: S.sup, price: 10 }], gift: true });
  const { ctx, page } = await signIn('owner', { lang: 'en', width: 360 });
  const no = await page.evaluate((n) => POD.orderNo(n), S.b.number);
  await openGiftDialog(page, S.b.id);
  assert.strictEqual(await page.textContent(`${DLG} h3`), `Add a gift to order ${no}`);
  const said = await page.textContent(DLG);
  for (const s of ['Free for the customer, made and packed with the order', 'What kind of gift?', 'Another copy of an item', 'A plain extra', 'Coming soon', 'A message for the customer (optional)', 'Surprise: the customer sees it only after delivery']) assert.ok(said.includes(s), s);
  // (What is on the screen: the extras' part is hidden, its materials named as the team typed them, here in Arabic.)
  assert.doesNotMatch(await page.innerText(DLG), /[؀-ۿ]/, 'all English');
  // One column; the dialog inside the screen; nothing scrolls sideways.
  const k1 = await page.locator(`${DLG} [data-gift-kind="copy"]`).boundingBox();
  const k2 = await page.locator(`${DLG} [data-gift-kind="extra"]`).boundingBox();
  assert.ok(k2.y >= k1.y + k1.height - 1 && Math.abs(k1.x - k2.x) < 2, 'one under the other');
  const box = await page.locator(DLG).boundingBox();
  assert.ok(box.x >= 0 && box.x + box.width <= 360, JSON.stringify(box));
  assert.ok(await noSideScroll(page));
  assert.strictEqual(await page.evaluate(() => { const d = document.querySelector('dialog.gift-dlg'); return d.scrollWidth <= d.clientWidth; }), true, 'nothing wider than the dialog');
  // 44 px: the choices, the steppers, the boxes, the buttons.
  for (const sel of ['[data-gift-kind="copy"]', `[data-gift-item="${S.b.items[0].id}"]`, '[data-step="1"]', '[data-step="-1"]', '[name="qtyCopy"]', '[data-close]', '[data-ok]', 'label:has([name="surprise"])']) {
    const b = await page.locator(`${DLG} ${sel}`).first().boundingBox();
    assert.ok(b && b.height >= 44 - 0.5, `${sel}: ${b && b.height}`);
  }
  // A copy: 3 with the + button; the cost line.
  await page.tap(`${DLG} [data-gift-step="qtyCopy"] [data-step="1"]`);
  await page.tap(`${DLG} [data-gift-step="qtyCopy"] [data-step="1"]`);
  assert.strictEqual(await page.inputValue(`${DLG} [name="qtyCopy"]`), '3');
  const three = await estimate({ orderId: S.b.id, kind: 'copy', itemId: S.b.items[0].id, qty: 3 });
  await waitCost(page, `It costs you about ${await money(page, three)}; the customer: free`);
  await shot(page, 'owner-en-360-copy');
  // Sent twice in a row (Enter, then a tap meanwhile): one gift.
  await page.evaluate(() => { const f = document.querySelector('dialog.gift-dlg form'); f.requestSubmit(); f.requestSubmit(); });
  await page.waitForSelector('dialog.gift-dlg', { state: 'detached' });
  await page.waitForSelector('#na-panel [data-gift-tag]');
  assert.strictEqual(page.giftPosts, 1, 'one send');
  assert.strictEqual((await orderRow(S.b.id)).items.filter((i) => i.gift).length, 1);

  // Half a metre of ribbon (decimals for metres).
  await openGiftDialog(page, S.b.id);
  await page.tap(`${DLG} [data-gift-kind="extra"]`);
  await page.waitForSelector(`${DLG} [data-gift-mat="${S.ribbon}"]`);
  assert.match(await page.textContent(`${DLG} [data-gift-mat="${S.stickers}"] [data-gift-left]`), /^\s*199 pieces left\s*$/);
  await page.tap(`${DLG} [data-gift-mat="${S.ribbon}"]`);
  assert.strictEqual((await page.textContent(`${DLG} [data-gift-unit]`)).trim(), 'Metre');
  assert.strictEqual((await page.textContent(`${DLG} [data-gift-qtyhint]`)).trim(), 'A number like 1 or 0.5');
  await page.fill(`${DLG} [name="qtyExtra"]`, '0.5');
  await waitCost(page, `It costs you about ${await money(page, 5)}; the customer: free`);
  await page.fill(`${DLG} [name="message"]`, 'Thank you!');
  assert.ok(await noSideScroll(page));
  await shot(page, 'owner-en-360-extra');
  await page.tap(`${DLG} [data-ok]`);
  await page.waitForSelector('dialog.gift-dlg', { state: 'detached' });
  await page.waitForSelector('#na-panel [data-gift-extra]');
  const row = await orderRow(S.b.id);
  assert.deepStrictEqual(row.extras.map((x) => [x.materialId, x.qty, x.gift.message, x.gift.surprise]), [[S.ribbon, 0.5, 'Thank you!', true]]);
  assert.strictEqual(page.giftPosts, 2);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

// ---------- QA #99, G-10 ----------
const SAID = {
  ar: {
    after: /بعد الاستلام|بعد ما يستلم/,
    hintAfter: 'بتظهر على كارت الهدية في العلبة وفي صفحة الطلب بعد الاستلام',
    hintNow: 'بتظهر على كارت الهدية في العلبة وفي صفحة الطلب على طول',
    now: 'مش مفاجأة: العميل هيشوفها في صفحة طلبه على طول',
    label: 'مفاجأة: العميل يشوفها بعد الاستلام بس',
    itemNo: ['القطعة ١ في الطلب', 'القطعة ٢ في الطلب'],
    remake: 'الطلب ده كل قطعه جاهزة. الهدية هتتعمل الأول، فالطلب هيرجع «مستني» لحد ما تخلص.',
  },
  en: {
    after: /after delivery/i,
    hintAfter: 'Shown on the gift card in the box and on the order page after delivery',
    hintNow: 'Shown on the gift card in the box and on the order page straight away',
    now: 'Not a surprise: the customer sees it on their order page straight away',
    label: 'Surprise: the customer sees it only after delivery',
    itemNo: ['Item 1 in the order', 'Item 2 in the order'],
    remake: 'Every piece of this order is ready. The gift has to be made first, so the order goes back to waiting until it is.',
  },
};
const fits = (page) => page.evaluate(() => { const d = document.querySelector('dialog.gift-dlg'); return d.scrollWidth <= d.clientWidth && document.documentElement.scrollWidth <= innerWidth; });
/** Ticking or unticking «مفاجأة» as its user does (a tap on a phone). */
async function setSurprise(page, on) {
  if (on) await page.check(`${DLG} [name="surprise"]`);
  else await page.uncheck(`${DLG} [name="surprise"]`);
}
/**
 * Point 1, in the open dialog, for the kind shown: ticked, the message's hint says "after delivery" and nothing stands
 * under the tick; unticked, both say "on the order page straight away" and nothing but the tick's own label speaks of
 * delivery; ticked again, as before.
 */
async function whenFollowsTheTick(page, lang, kind) {
  const W = SAID[lang];
  const hint = async () => (await page.textContent(`${DLG} [data-gift-msghint]`)).trim();
  const seen = async () => (await page.innerText(DLG)).replace(W.label, '');
  assert.strictEqual(await page.isChecked(`${DLG} [name="surprise"]`), true, `${kind}: ticked`);
  assert.strictEqual(await hint(), W.hintAfter, kind);
  assert.strictEqual(await page.isVisible(`${DLG} [data-gift-when]`), false, `${kind}: nothing under the tick while it is ticked`);
  await setSurprise(page, false);
  assert.strictEqual(await hint(), W.hintNow, kind);
  assert.strictEqual(await page.isVisible(`${DLG} [data-gift-when]`), true, kind);
  assert.strictEqual((await page.textContent(`${DLG} [data-gift-when]`)).trim(), W.now, kind);
  assert.doesNotMatch(await seen(), W.after, `${kind}: unticked, nothing but the tick's label says "after delivery"`);
  assert.ok((await page.innerText(DLG)).includes(W.label), 'the tick keeps its own words');
  assert.ok(await fits(page), `${kind}: nothing wider than the screen`);
  await setSurprise(page, true);
  assert.strictEqual(await hint(), W.hintAfter, `${kind}: ticked again`);
  assert.strictEqual(await page.isVisible(`${DLG} [data-gift-when]`), false, `${kind}: ticked again`);
}
const pickKind = async (page, kind) => {
  await page.locator(`${DLG} [data-gift-kind="${kind}"]`).click();
  await page.waitForSelector(`${DLG} [data-gift-part="${kind}"]:not([hidden])`);
};

for (const width of [1366, 360]) {
  test(`G-10 (Arabic, ${width} px): the hints follow «مفاجأة»; two mugs say their numbers and the first is chosen; a copy for an order all made says it goes back to waiting`, { timeout: 180000 }, async () => {
    const W = SAID.ar;
    const made = await madeOrder();
    let { ctx, page } = await signIn('owner', { lang: 'ar', width });

    // ---- Point 2: two mugs in one order. Each card says its number; the first is chosen on this screen too. ----
    await openGiftDialog(page, S.two.id);
    const [m1, m2] = S.two.items.map((i) => i.id);
    const cards = await page.$$eval(`${DLG} [data-gift-item]`, (els) => els.map((e) => [e.dataset.giftItem, e.querySelector('b').textContent.trim(), (e.querySelector('[data-gift-itemno]') || { textContent: '' }).textContent.trim(), e.querySelector('input').checked]));
    assert.deepStrictEqual(cards, [[m1, cards[0][1], W.itemNo[0], true], [m2, cards[0][1], W.itemNo[1], false]], 'the same name, told apart by their numbers; the first chosen');
    for (const id of [m1, m2]) {
      assert.strictEqual(await page.isVisible(`${DLG} [data-gift-item="${id}"] [data-gift-itemno]`), true);
      const b = await page.locator(`${DLG} [data-gift-item="${id}"]`).boundingBox();
      assert.ok(b.height >= 44 - 0.5 && b.x >= 0 && b.x + b.width <= width, `a card: ${JSON.stringify(b)}`);
    }
    // (Chosen without a touch: the cost line already asks about the first mug, and it can be saved as it opens.)
    const one = await estimate({ orderId: S.two.id, kind: 'copy', itemId: m1, qty: 1 });
    await waitCost(page, `هتكلفك حوالي ${await money(page, one)}، والعميل: مجانًا`);
    // The other one can be chosen; then back.
    await page.locator(`${DLG} [data-gift-item="${m2}"]`).click();
    assert.deepStrictEqual(await page.$$eval(`${DLG} [name="itemId"]`, (els) => els.map((e) => e.checked)), [false, true]);
    await page.locator(`${DLG} [data-gift-item="${m1}"]`).click();
    assert.ok(await fits(page));
    // (Pieces still to make: nothing about going back to waiting.)
    assert.strictEqual(await page.$(`${DLG} [data-gift-remake]`), null);
    await shot(page, `g10-ar-${width}-two-mugs`);

    // ---- Point 1: the hints follow the tick, for a copy and for an extra. ----
    await whenFollowsTheTick(page, 'ar', 'copy');
    await pickKind(page, 'extra');
    await whenFollowsTheTick(page, 'ar', 'extra');
    await setSurprise(page, false);
    await shot(page, `g10-ar-${width}-not-a-surprise`);
    assert.doesNotMatch(await page.innerText(DLG), /·\s*[٠-٩]|[٠-٩]\s*·|محل(?!ي)|المتجر/);
    await page.locator(`${DLG} [data-close]`).click();
    await page.waitForSelector('dialog.gift-dlg', { state: 'detached' });
    assert.strictEqual(page.giftPosts, 0);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();

    // ---- Point 3: every piece made. A copy: the note, before saving. An extra: no note. ----
    ({ ctx, page } = await signIn('owner', { lang: 'ar', width }));
    await openGiftDialog(page, made.id);
    const NOTE = `${DLG} [data-gift-remake]`;
    assert.strictEqual(await page.isChecked(`${DLG} [data-gift-kind="copy"] input`), true);
    assert.strictEqual(await page.isVisible(NOTE), true, 'a copy: said');
    assert.strictEqual((await page.textContent(NOTE)).trim(), W.remake);
    assert.strictEqual(await page.getAttribute(NOTE, 'role'), 'note');
    assert.strictEqual(await page.isVisible(`${NOTE} svg`), true, 'an icon with the words: not colour alone');
    const nb = await page.locator(NOTE).boundingBox();
    assert.ok(nb.x >= 0 && nb.x + nb.width <= width, JSON.stringify(nb));
    const ib = await page.locator(`${DLG} [data-gift-items]`).boundingBox();
    assert.ok(nb.y + nb.height <= ib.y + 1, 'above the items: read before saving');
    assert.ok(await fits(page));
    await shot(page, `g10-ar-${width}-all-made`);
    await pickKind(page, 'extra');
    assert.strictEqual(await page.isVisible(NOTE), false, 'an extra from stock: nothing to make, no note');
    await pickKind(page, 'copy');
    assert.strictEqual(await page.isVisible(NOTE), true, 'a copy again: said again');
    // No other step: one press saves it, and the order waits for the gift (2 of 3 made).
    await page.locator(`${DLG} [data-ok]`).click();
    await page.waitForSelector('dialog.gift-dlg', { state: 'detached' });
    await page.waitForSelector('#na-panel [data-gift-tag]');
    assert.strictEqual(page.giftPosts, 1, 'saved with one press');
    const row = await orderRow(made.id);
    assert.deepStrictEqual(row.items.map((i) => [Boolean(i.gift), i.status]), [[false, 'printed'], [false, 'printed'], [true, 'queued']]);
    // (Now a piece is waiting to be made: the next gift has nothing new to say.)
    await openGiftDialog(page, made.id);
    assert.strictEqual(await page.$(NOTE), null);
    await page.keyboard.press('Escape');
    await page.waitForSelector('dialog.gift-dlg', { state: 'detached' });
    assert.ok(await noSideScroll(page));
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  });
}

test('G-10 (English, phone 360 px): an extra with «مفاجأة» unticked says "straight away", not "after delivery"; the two mugs say "Item 1 / 2 in the order"', { timeout: 120000 }, async () => {
  const { ctx, page } = await signIn('owner', { lang: 'en', width: 360 });
  await openGiftDialog(page, S.two.id);
  const said = await page.$$eval(`${DLG} [data-gift-item]`, (els) => els.map((e) => [(e.querySelector('[data-gift-itemno]') || { textContent: '' }).textContent.trim(), e.querySelector('input').checked]));
  assert.deepStrictEqual(said, [[SAID.en.itemNo[0], true], [SAID.en.itemNo[1], false]]);
  // (The QA picture: English, the extra, the tick off, the hint still "after delivery".)
  await page.tap(`${DLG} [data-gift-kind="extra"]`);
  await page.waitForSelector(`${DLG} [data-gift-part="extra"]:not([hidden])`);
  await whenFollowsTheTick(page, 'en', 'extra');
  await page.tap(`${DLG} [data-gift-kind="copy"]`);
  await whenFollowsTheTick(page, 'en', 'copy');
  await setSurprise(page, false);
  await page.tap(`${DLG} [data-gift-kind="extra"]`);
  await shot(page, 'g10-en-360-not-a-surprise');
  const b = await page.locator(`${DLG} label:has([name="surprise"])`).boundingBox();
  assert.ok(b.height >= 44 - 0.5, `the tick: ${b.height}`);
  await page.tap(`${DLG} [data-close]`);
  await page.waitForSelector('dialog.gift-dlg', { state: 'detached' });
  assert.strictEqual(page.giftPosts, 0);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

for (const role of ['operations', 'finance']) {
  test(`${role === 'operations' ? 'Operations' : 'Finance'} never sees «أضف هدية» (the order open, Arabic and English)`, { timeout: 120000 }, async () => {
    const { ctx, page } = await signIn(role, { lang: 'ar', width: 1366 });
    await openOrder(page, S.a.id, { owner: false });
    const panel = await page.textContent('#na-panel');
    assert.strictEqual(await page.$('#na-panel [data-gift-add]'), null, 'no button');
    assert.doesNotMatch(panel, /أضف هدية/);
    assert.strictEqual(await page.$('#na-panel [data-gift-remove]'), null, 'nor a way to take a gift off');
    // Even if asked straight away (a team member's own dashboard): nothing opens.
    assert.strictEqual(await page.evaluate((o) => window.AdminGifts.open(o), await orderRow(S.a.id)), false);
    assert.strictEqual(await page.$('dialog.gift-dlg'), null);
    await page.evaluate(() => document.querySelector('[data-lang-toggle]') && document.querySelector('.na-top [data-lang-toggle]').click());
    await page.waitForFunction(() => POD.lang === 'en');
    assert.doesNotMatch(await page.textContent('body'), /Add a gift|أضف هدية/);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  });
}
