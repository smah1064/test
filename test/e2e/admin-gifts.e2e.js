'use strict';

// «أضف هدية» / "Add a gift" (Gifts release 1, owner's design of 29 Nov 2026, screen "1b. Adding a gift") in the browser
// against a real server, with real team members (made through the Team API with their one-time links). Management:
// with nothing ticked yet the dialog points to «الخامات والمخزون» (its button goes there); a material ticked «ينفع هدية»
// in Materials (the list tags it «هدية»); on an order, the dialog adds a copy of its mug (the cost line from the server,
// a double click sends once, the keyboard back on «أضف هدية») and a sticker pack from stock (what is left said; stock
// goes down); a material unticked meanwhile: the server's words in the dialog. English on a phone (360 px): one column,
// no sideways scroll, 44 px buttons, a copy and half a metre of ribbon. Operations and Finance never see «أضف هدية».
// GIFT_SHOTS=<dir> saves screenshots there.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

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
/** A mug ordered at checkout (not made, not shipped): its order. */
async function mugOrder() {
  const created = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } })).json();
  for (const name of created.files) {
    const body = name.endsWith('-print.png') ? await art(MUG.w, MUG.h) : name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : await art(60, 52);
    await fetch(`${srv.base}/api/designs/${created.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': created.uploadToken }, body });
  }
  const d = await (await fetch(`${srv.base}/api/designs/${created.id}/complete`, { method: 'POST', headers: { 'x-upload-token': created.uploadToken } })).json();
  const proof = await (await fetch(`${srv.base}/api/designs/${d.id}/proof`)).json();
  const q = await (await post('/api/cart/quote', { designIds: [d.id] })).json();
  const r = await post('/api/orders', { customer: CUSTOMER, designIds: [d.id], expectedTotal: q.total, approvals: { [d.id]: { proofHash: proof.proofHash } } });
  assert.strictEqual(r.status, 201, await r.clone().text());
  return r.json();
}
const S = { a: null, b: null, sup: null, mugMat: null, stickers: null, ribbon: null, kraft: null };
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
  const wired = await page.evaluate(() => Boolean(window.AdminGifts) && Boolean(document.querySelector('link[href="/css/admin-gifts.css"]')));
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
  // Materials: the blank mug (what one mug uses, so a copy has a cost), stickers (bought: 200 in stock), ribbon by the
  // metre, kraft paper never given. None ticked «ينفع هدية» yet.
  S.sup = (await asOwner('/api/admin/parties', 'POST', { name: 'شركة الأمل للأدوات' })).id;
  const mat = (name, unit, price) => asOwner('/api/admin/materials', 'POST', { name, unit, suppliers: [{ partyId: S.sup, price }] }).then((m) => m.id);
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

  // Nothing ticked yet: the extras point to «الخامات والمخزون», and its button goes there.
  await openGiftDialog(page, S.a.id);
  await page.click(`${DLG} [data-gift-kind="extra"]`);
  await page.waitForSelector(`${DLG} [data-gift-nomats]`);
  assert.match(await page.textContent(`${DLG} [data-gift-nomats]`), /لسه مفيش حاجة من المخزون تنفع هدية[\s\S]*«الخامات والمخزون» علّم على «ينفع هدية»/);
  await page.click(`${DLG} [data-gift-gomats]`);
  await page.waitForSelector('dialog.gift-dlg', { state: 'detached' });
  await page.waitForSelector('#tab-materials:not([hidden]) [data-fin-screen="materials"]');

  // A new material's form has the tick (not ticked); stickers ticked from its details.
  await page.click('#tab-materials [data-fin="m-new"]');
  await page.waitForSelector('dialog.fin-dlg[open]');
  assert.strictEqual(await page.isChecked('dialog.fin-dlg [name="gift"]'), false);
  assert.match(await page.textContent('dialog.fin-dlg label:has([name="gift"])'), /ينفع هدية/);
  assert.strictEqual((await page.textContent('dialog.fin-dlg [data-fin-gifthint]')).trim(), 'يظهر في «أضف هدية» على الطلبات');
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
  await waitToast(page, /الخامة اتحفظت/);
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
  assert.strictEqual((await page.textContent(`${DLG} [data-err]`)).trim(), 'الخامة دي مش متعلّم عليها «ينفع هدية» في الخامات.');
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
