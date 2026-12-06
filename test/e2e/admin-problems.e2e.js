'use strict';

// «مشاكل العملاء» / "Customer problems" (Get help, owner's option B, 29 Nov 2026) in the browser against a real server,
// with real team members (made through the Team API with their one-time links). A customer reports problems with a
// delivered order through the customer API (an item with a photo, then the whole order); Management sees Today's card,
// opens the report (it becomes «بنراجعها»), sees the design beside the customer's photo (opened large), replies (the
// reply is on the customer's page), has WhatsApp ready, makes the item again (back to the queue, the report solved) and
// closes another one without action, saying why (issue #90: test/e2e/problems-90.e2e.js has the dialog's details); on a
// phone the report is full screen in the side panel. Operations sees
// no amounts and no refund (it works on orders: the other actions are there); Finance (orders seen, not worked) reads it
// only, and opening it changes nothing. Arabic and English, 1366 and 360 px, never a sideways scroll.
// PRB_SHOTS=<dir> saves screenshots there.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { madeOutside } = require('../made-outside');

const SHOTS = process.env.PRB_SHOTS || '';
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
const art = (w, h, rgb = { r: 200, g: 40, b: 40 }) => sharp({ create: { width: w, height: h, channels: 4, background: { ...rgb, alpha: 1 } } }).png().toBuffer();
const S = { order: null, itemId: null, first: null, whole: null, third: null, fourth: null };

/** A mug approved at checkout, made, paid and delivered: its order (with the customer's key). */
async function deliveredMug() {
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
  const o = await r.json();
  assert.ok(o.key, 'the customer\'s key');
  await madeOutside(asOwner, o.items[0].id);
  await asOwner(`/api/admin/orders/${o.id}/payment`, 'PATCH', { status: 'paid' });
  await asOwner(`/api/admin/orders/${o.id}/shipment`, 'PATCH', { courier: 'Bosta', delivered: true });
  return o;
}
/** The customer reports a problem (as their order page does): its id. */
async function report(body) {
  const r = await post(`/api/orders/${S.order.id}/problems`, body, { 'x-order-key': S.order.key });
  assert.strictEqual(r.status, 201, await r.clone().text());
  return (await r.json()).problemId;
}
async function photo(pid) {
  const r = await fetch(`${srv.base}/api/orders/${S.order.id}/problems/${pid}/photos`, { method: 'POST', headers: { 'Content-Type': 'image/png', 'x-order-key': S.order.key }, body: await art(400, 300, { r: 230, g: 200, b: 40 }) });
  assert.strictEqual(r.status, 200, await r.clone().text());
}
const problem = async (pid) => (await asOwner('/api/admin/problems')).problems.find((p) => p.id === pid);
const itemStatus = async () => (await asOwner(`/api/admin/orders?ids=${S.order.id}`)).orders[0].items[0].status;

async function signIn(role, { lang = 'ar', width = 1366 } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: width < 1000 ? 780 : 900 }, ...(width < 1000 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  // (WhatsApp is outside: its page is answered here.)
  await ctx.route(/^https:\/\/(api\.)?wa\.me\//, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><p>wa</p>' }));
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('dialog', (d) => { page.errors.push(`a browser box: ${d.message()}`); d.dismiss().catch(() => {}); });
  await page.goto(`${srv.base}/admin`);
  await page.fill('#username', PEOPLE[role].username);
  await page.fill('#password', password(role));
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  return { ctx, page };
}
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
async function waitToast(page, re) {
  await page.waitForFunction((src) => [...document.querySelectorAll('#toast-root .toast')].some((x) => new RegExp(src).test(x.textContent)), re.source, { timeout: 10000 });
}
async function shot(page, name) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
}
const box = (page, sel) => page.locator(sel).first().boundingBox();

test.before(async () => {
  srv = await startServer();
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  for (const role of Object.keys(PEOPLE)) await addMember(role);
  S.order = await deliveredMug();
  S.itemId = S.order.items[0].id;
  S.first = await report({ itemId: S.itemId, kind: 'print', note: 'الألوان باهتة خالص\nومش زي الصورة' });
  await photo(S.first);
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('Management (Arabic, computer): Today\'s card, the report beside the list, opened = «بنراجعها», the photo large, a reply, WhatsApp, make it again', { timeout: 120000 }, async () => {
  const { ctx, page } = await signIn('owner', { lang: 'ar', width: 1366 });
  const no = await page.evaluate((n) => POD.orderNo(n), S.order.number);
  // Today: «مشاكل من العملاء» with the one open report; it opens the tab.
  const card = page.locator('#tab-today [data-need="problemsOpen"]');
  await card.waitFor();
  // (Management's «اليوم»: one line, the title then its count: #289.)
  assert.match(await card.textContent(), /مشاكل من العملاء[\s\S]*١/);
  await card.click();
  await page.waitForSelector(`#tab-problems:not([hidden]) [data-prb-open="${S.first}"]`);
  assert.strictEqual((await page.textContent('#tab-problems [data-prb-chip="open"] small')).trim(), '١');
  const row = page.locator(`#tab-problems [data-prb-open="${S.first}"]`);
  const said = await row.textContent();
  // (The order as the rest of the dashboard writes it, «POD-1001»: QA #77. The customer's WhatsApp text keeps «#١٠٠١».)
  for (const s of [S.order.number, 'Mona Ali منى', 'مج', 'الطباعة مش زي التصميم', 'جديدة']) assert.ok(said.includes(s), `the row says ${s}: ${said}`);
  assert.ok(!said.includes(`#${no}`), said);
  assert.match(await page.textContent('#tab-problems [data-prb-side]'), /اختار مشكلة من القائمة/);
  await shot(page, 'owner-ar-1366-list');

  // Opened: the report beside the list, and «بنراجعها» for the customer.
  await row.click();
  await page.waitForSelector('#tab-problems [data-prb-side] #prb-h');
  assert.match(await page.textContent('#tab-problems [data-prb-side] #prb-h'), new RegExp(`مشكلة في الطلب.*${S.order.number}`));
  await page.waitForSelector('#tab-problems [data-prb-side] [data-prb-status="looking"]');
  assert.strictEqual((await problem(S.first)).status, 'looking');
  await page.waitForSelector(`#tab-problems [data-prb-open="${S.first}"] [data-prb-status="looking"]`);
  const [listBox, sideBox] = [await box(page, '#tab-problems [data-prb-rows]'), await box(page, '#tab-problems [data-prb-side]')];
  assert.ok(Math.abs(listBox.y - sideBox.y) < 4 && Math.abs(listBox.x - sideBox.x) > 200, 'the list and the report side by side');
  // (The report ends at the window's bottom: its buttons are in view without scrolling the page; its cards scroll.)
  const bar = await box(page, '#tab-problems [data-prb-side] .prb-actions');
  assert.ok(bar.y + bar.height <= 900 + 1 && bar.y > sideBox.y, `the buttons in view: ${JSON.stringify(bar)}`);
  const side = await page.textContent('#tab-problems [data-prb-side]');
  for (const s of ['Mona Ali منى', '01012345678', 'لسه جوه الـ٧ أيام', 'الألوان باهتة خالص', 'التصميم اللي وافق عليه', 'صور العميل']) assert.ok(side.includes(s), `the report says ${s}`);
  // The design they approved beside their photo (read with the sign-in), each opening large.
  const [d, c] = [await box(page, '#tab-problems [data-prb-design]'), await box(page, '#tab-problems [data-prb-theirs]')];
  assert.ok(Math.abs(d.y - c.y) < 4 && d.x !== c.x, 'side by side');
  await page.waitForFunction(() => { const i = document.querySelector('#tab-problems [data-prb-theirs] img'); return i && i.src.startsWith('blob:') && i.naturalWidth > 0; });
  await page.click('#tab-problems [data-prb-photo][data-zoom-open]');
  await page.waitForSelector('.na-zoom .view img');
  assert.match(await page.getAttribute('.na-zoom .view img', 'src'), /^blob:/);
  await page.keyboard.press('Escape');
  await page.waitForSelector('.na-zoom', { state: 'detached' });
  await page.click('#tab-problems [data-prb-design] [data-zoom-open]');
  await page.waitForSelector('.na-zoom .view img');
  await page.click('.na-zoom [data-zx]');
  await page.waitForSelector('.na-zoom', { state: 'detached' });
  assert.ok(await page.isVisible('#tab-problems [data-prb-side] #prb-h'), 'the report stays');

  // WhatsApp: the customer's number with the order and the item already typed; Management can refund.
  const wa = await page.getAttribute('#tab-problems [data-prb-wa]', 'href');
  assert.match(wa, /^https:\/\/wa\.me\/201012345678\?text=/);
  const text = decodeURIComponent(wa.split('?text=')[1]);
  assert.ok(text.includes(`#${no}`) && text.includes('مج') && text.startsWith('أهلًا Mona'), text);
  assert.strictEqual(await page.locator('#tab-problems [data-prb="refund"]').count(), 1);
  // (Issue #90: WhatsApp, make it again and refund are the buttons; closing without action is a quiet link after them.)
  assert.strictEqual(await page.locator('#tab-problems [data-prb-side] .prb-actions .btn').count(), 3, 'WhatsApp, make it again, refund');
  assert.strictEqual(await page.locator('#tab-problems [data-prb-side] .prb-actions .link-btn[data-prb="none"]').count(), 1, 'and the close link');

  // A reply: shown in the messages and on the customer's page.
  await page.fill('#tab-problems [data-prb-reply]', 'آسفين جدًا يا منى، هنعملهولك تاني');
  await page.click('#tab-problems [data-prb="reply"]');
  await waitToast(page, /الرد اتبعت/);
  await page.waitForFunction(() => /هنعملهولك تاني/.test((document.querySelector('#tab-problems .prb-msg.shop') || {}).textContent || ''));
  assert.strictEqual(await page.inputValue('#tab-problems [data-prb-reply]'), '', 'the box is empty again');
  const theirs = await (await fetch(`${srv.base}/api/orders/${S.order.id}`, { headers: { 'x-order-key': S.order.key } })).json();
  const notes = theirs.problems.find((p) => p.id === S.first).notes;
  assert.deepStrictEqual(notes.map((n) => [n.by, n.text]), [['shop', 'آسفين جدًا يا منى، هنعملهولك تاني']]);
  await shot(page, 'owner-ar-1366-report');

  // Make it again: asked in the page first; the item goes back to the queue; the report is solved.
  assert.strictEqual(await itemStatus(), 'shipped');
  await page.click('#tab-problems [data-prb="remake"]');
  await page.waitForSelector('dialog.ask-form[open]');
  assert.match(await page.textContent('dialog.ask-form h3'), /نعمل مج سيراميك من الطلب .*تاني؟/);
  // «على حساب مين؟» as in Production (#277): the printer or workshop by default; «علينا إحنا» for Management.
  assert.match(await page.textContent('dialog.ask-form'), /على حساب مين؟/);
  // (#321: choices whose words wrap, read in full on a phone, not a closed list cut mid-name.)
  assert.strictEqual(await page.inputValue('dialog.ask-form input[name="pays"]:checked'), 'house');
  assert.deepStrictEqual(await page.$$eval('dialog.ask-form input[name="pays"]', (os) => os.map((x) => x.value)), ['house', 'us']);
  assert.ok(await page.$$eval('dialog.ask-form .ask-radio span', (ss) => ss.every((x) => x.scrollWidth <= x.clientWidth + 1)), 'each choice read in full');
  await page.click('dialog.ask-form [value="ok"]');
  await waitToast(page, /رجعت للإنتاج/);
  assert.strictEqual(await itemStatus(), 'queued');
  const solved = await problem(S.first);
  assert.deepStrictEqual([solved.status, solved.resolution], ['solved', 'remade']);
  // (Where the new piece is, until it reaches the customer: QA #80.)
  assert.match(await page.textContent('#tab-problems [data-prb-solved]'), /اتحلت: بتتعمل تاني/);
  assert.strictEqual(await page.locator('#tab-problems [data-prb="remake"], #tab-problems [data-prb="none"], #tab-problems [data-prb="refund"]').count(), 0);
  assert.strictEqual((await page.textContent('#tab-problems [data-prb-chip="open"] small')).trim(), '٠');
  await page.waitForSelector('#tab-problems [data-prb-empty]');
  await page.click('#tab-problems [data-prb-chip="solved"]');
  assert.match(await row.textContent(), /اتحلت[\s\S]*بتتعمل تاني/);
  assert.ok(await noSideScroll(page));
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Management (English, phone): the whole order\'s report full screen in the side panel; «Close without action» asks why', { timeout: 120000 }, async () => {
  S.whole = await report({ kind: 'missing', note: 'The gift bag is missing' });
  const { ctx, page } = await signIn('owner', { lang: 'en', width: 360 });
  await goTab(page, 'problems');
  const row = page.locator(`#tab-problems [data-prb-open="${S.whole}"]`);
  await row.waitFor();
  assert.match(await row.textContent(), /The whole order[\s\S]*A piece is missing[\s\S]*New/);
  assert.ok(await noSideScroll(page));
  assert.strictEqual(await page.isVisible('#tab-problems [data-prb-side]'), false, 'no report beside the list on a phone');
  await shot(page, 'owner-en-360-list');
  await row.click();
  await page.waitForSelector('#prb-panel.na-panel [data-prb-status="looking"]');
  const panel = await box(page, '#prb-panel');
  assert.ok(panel.width >= 359 && panel.x <= 1, `full screen: ${JSON.stringify(panel)}`);
  assert.strictEqual((await problem(S.whole)).status, 'looking');
  const text = await page.textContent('#prb-panel');
  for (const s of ['The whole order', 'The gift bag is missing', 'Within the 7 days', 'The customer sent no photos.']) assert.ok(text.includes(s), s);
  assert.strictEqual(await page.locator('#prb-panel [data-prb="remake"]').count(), 0, 'nothing to make again for the whole order');
  assert.ok(await noSideScroll(page));
  await shot(page, 'owner-en-360-report');
  // (Issue #90: closing asks why first, in the dashboard's own dialog; one tap closes nothing.)
  await page.click('#prb-panel [data-prb="none"]');
  await page.waitForSelector('dialog#prb-ask[open]');
  assert.strictEqual((await problem(S.whole)).status, 'looking', 'not closed yet');
  await page.click('dialog#prb-ask .prb-reason:has(input[value="customerOk"])');
  await page.click('dialog#prb-ask [value="ok"]');
  await waitToast(page, /Closed without action/);
  const p = await problem(S.whole);
  assert.deepStrictEqual([p.status, p.resolution, p.history[p.history.length - 1].reason], ['solved', 'none', 'customerOk']);
  assert.match(await page.textContent('#prb-panel [data-prb-solved]'), /Solved: Nothing to do/);
  // ✕ closes it; the keyboard is back on the list.
  await page.click('#prb-panel [data-prb="close"]');
  await page.waitForSelector('#prb-panel', { state: 'detached' });
  assert.strictEqual(await page.evaluate(() => document.body.classList.contains('na-panel-open')), false);
  assert.ok(await noSideScroll(page));
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Operations (English computer, Arabic phone): no amounts and no refund; the work on orders is there; opening marks it «بنراجعها»', { timeout: 120000 }, async () => {
  S.third = await report({ itemId: S.itemId, kind: 'damaged', note: 'Cracked handle' });
  await photo(S.third);
  {
    const { ctx, page } = await signIn('operations', { lang: 'en', width: 1366 });
    // (Today: the card for Operations too.)
    await page.waitForSelector('#tab-today [data-need="problemsOpen"]');
    await goTab(page, 'problems');
    await page.click(`#tab-problems [data-prb-open="${S.third}"]`);
    await page.waitForSelector('#tab-problems [data-prb-side] [data-prb-status="looking"]');
    assert.strictEqual((await problem(S.third)).status, 'looking');
    const text = await page.textContent('#tab-problems [data-prb-side]');
    assert.doesNotMatch(text, /EGP|ج\.م|E£/, 'no amounts');
    assert.strictEqual(await page.locator('#tab-problems [data-prb="refund"]').count(), 0, 'no refund');
    const bar = await box(page, '#tab-problems [data-prb-side] .prb-actions');
    assert.ok(bar.y + bar.height <= 900 + 1, `the buttons in view: ${JSON.stringify(bar)}`);
    for (const sel of ['[data-prb-wa]', '[data-prb="remake"]', '[data-prb="none"]', '[data-prb-reply]']) assert.strictEqual(await page.locator(`#tab-problems ${sel}`).count(), 1, sel);
    assert.ok(await noSideScroll(page));
    assert.deepStrictEqual(page.errors, []);
    await shot(page, 'ops-en-1366-report');
    await ctx.close();
  }
  {
    const { ctx, page } = await signIn('operations', { lang: 'ar', width: 360 });
    await goTab(page, 'problems');
    await page.click(`#tab-problems [data-prb-open="${S.third}"]`);
    await page.waitForSelector('#prb-panel #prb-h');
    await page.waitForFunction(() => { const i = document.querySelector('#prb-panel [data-prb-theirs] img'); return i && i.src.startsWith('blob:'); });
    const text = await page.textContent('#prb-panel');
    assert.match(text, /وصلت مكسورة أو فيها عيب/);
    assert.doesNotMatch(text, /EGP|ج\.م/, 'no amounts');
    assert.strictEqual(await page.locator('#prb-panel [data-prb="refund"]').count(), 0);
    assert.ok(await noSideScroll(page));
    await shot(page, 'ops-ar-360-report');
    // Esc closes the panel.
    await page.keyboard.press('Escape');
    await page.waitForSelector('#prb-panel', { state: 'detached' });
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});

test('Finance (sees orders, doesn\'t work on them): the report read-only; opening a new one leaves it new', { timeout: 120000 }, async () => {
  S.fourth = await report({ kind: 'other', note: 'The box was open' });
  const { ctx, page } = await signIn('finance', { lang: 'ar', width: 1366 });
  await goTab(page, 'problems');
  await page.click(`#tab-problems [data-prb-open="${S.fourth}"]`);
  await page.waitForSelector('#tab-problems [data-prb-side] #prb-h');
  await page.waitForTimeout(600);
  assert.strictEqual((await problem(S.fourth)).status, 'new', 'not marked: read-only');
  assert.strictEqual(await page.locator('#tab-problems [data-prb-side] [data-prb-status="new"]').count(), 1);
  assert.strictEqual(await page.locator('#tab-problems [data-prb-side] .prb-actions .btn, #tab-problems [data-prb-reply], #tab-problems [data-prb-wa]').count(), 0, 'no actions');
  assert.match(await page.textContent('#tab-problems [data-prb-side] .prb-actions'), /تقدر تشوف المشكلة بس/);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
