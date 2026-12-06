'use strict';

// "Get help" in the browser (owner's option B, 29 Nov), on a phone (360 px) and a computer (1366 px), in Arabic and
// English, against a real server with real orders: once delivered, the order page has its help box ("I have a problem
// with an item", "I have another problem with the order" on WhatsApp, the 7-day line) and a link under each item; the
// form (a sheet from the bottom on a phone, a dialog on a computer) opens with the item chosen, keeps the keyboard
// inside and gives it back on Esc, says what is missing, sends the report and its photo, and the report's card shows
// it with its steps; more is added from the card. After the 7 days only "Talk to us" is left (the report stays).
// My orders: «مساعدة» opens the order page at its help box.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../../src/app');
const { loadPlaywright, startServer } = require('./helpers');
const { madeOutside } = require('../made-outside');

const SIZES = { phone: { width: 360, height: 780 }, computer: { width: 1366, height: 900 } };
const OPEN_LIMITS = Object.fromEntries(['designs', 'designsAll', 'orders', 'shares', 'artwork', 'draftSave'].map((k) => [k, [{ max: 1e6, ms: 1000 }]]));
let srv;
let browser;
let ownerToken;

const pngs = {};
const png = (w, h) => (pngs[`${w}x${h}`] ||= sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer());
const photo = (r) => sharp({ create: { width: 800, height: 600, channels: 3, background: { r, g: 120, b: 200 } } }).jpeg().toBuffer();
/** A request as a customer (`api`: a page's request context, so an account's cookie goes with it) or plain fetch. */
async function call(api, method, url, body, headers = {}) {
  if (api) {
    const r = await api.fetch(srv.base + url, { method, headers: { ...(Buffer.isBuffer(body) ? {} : { 'Content-Type': 'application/json' }), ...headers }, data: Buffer.isBuffer(body) ? body : body === undefined ? undefined : JSON.stringify(body) });
    return { status: r.status(), json: await r.json().catch(() => null) };
  }
  const r = await fetch(srv.base + url, { method, headers: { ...(Buffer.isBuffer(body) ? {} : { 'Content-Type': 'application/json' }), ...headers }, body: Buffer.isBuffer(body) || body === undefined ? body : JSON.stringify(body) });
  return { status: r.status, json: await r.json().catch(() => null) };
}
async function asOwner(method, url, body) {
  const r = await fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` }, body: body ? JSON.stringify(body) : undefined });
  assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`);
  return r.json();
}
/** A finished mug design (a sharp print file: nothing for the shop to check first). */
async function design(api) {
  const r = (await call(api, 'POST', '/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json;
  for (const name of r.files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(2590, 1049) : await png(60, 52);
    assert.strictEqual((await call(api, 'PUT', `/api/designs/${r.id}/files/${name}`, body, { 'x-upload-token': r.uploadToken })).status, 204);
  }
  assert.strictEqual((await call(api, 'POST', `/api/designs/${r.id}/complete`, undefined, { 'x-upload-token': r.uploadToken })).status, 200);
  return r.id;
}
/** An order of `n` mugs, approved at checkout; delivered unless `deliver` is false. */
async function placeOrder({ api = null, n = 2, deliver = true } = {}) {
  const ids = [];
  for (let i = 0; i < n; i++) ids.push(await design(api));
  const q = (await call(api, 'POST', '/api/cart/quote', { designIds: ids })).json;
  const approvals = {};
  for (const id of ids) approvals[id] = { proofHash: (await call(api, 'GET', `/api/designs/${id}/proof`)).json.proofHash };
  const o = await call(api, 'POST', '/api/orders', { customer: { name: 'Mona Adel', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: ids, expectedTotal: q.total, approvals });
  assert.strictEqual(o.status, 201, JSON.stringify(o.json));
  if (deliver) {
    // (Made at a printer, back and checked before it ships: #240, #245.)
    for (const it of o.json.items) await madeOutside((u, m, b) => asOwner(m, u, b), it.id);
    await asOwner('PATCH', `/api/admin/orders/${o.json.id}/shipment`, { courier: 'Aramex', trackingNumber: '5566', delivered: true });
  }
  return o.json;
}
async function newPage(lang, size) {
  const ctx = await browser.newContext({ viewport: SIZES[size], deviceScaleFactor: 1, reducedMotion: 'reduce', ...(size === 'phone' ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  return { ctx, page };
}
const tx = (page, key, params) => page.evaluate(([k, p]) => POD.t(k, p), [key, params || null]);
const active = (page) => page.evaluate(() => {
  const a = document.activeElement;
  return { id: a.id, inDialog: Boolean(a.closest('dialog.help-sheet')), item: a.dataset.item || null, help: a.hasAttribute('data-help-new') };
});
/** Every touch target of the help parts on screen: at least 44 px tall (and wide for the round ones). */
async function smallTargets(page) {
  return page.$$eval('.help-row, .help-item-link, .help-chip, .help-x, .help-prev-x, .help-add-photo, #help-send, .help-report-actions .btn, .help-pick-item', (els) => els
    .filter((el) => el.offsetParent !== null || el.closest('dialog[open]'))
    .map((el) => ({ c: el.className, h: el.getBoundingClientRect().height, w: el.getBoundingClientRect().width }))
    .filter((r) => r.h > 0 && (r.h < 43.5 || r.w < 43.5)));
}

test.before(async () => {
  srv = await startServer();
  ownerToken = (await (await fetch(`${srv.base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'secret' }) })).json()).token;
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

for (const lang of ['ar', 'en']) {
  for (const size of Object.keys(SIZES)) {
    test(`${lang}, ${size}: after delivery the help box; the form sends a report with a photo; its card shows it`, { timeout: 180000 }, async () => {
      // Not shipped yet: no help.
      const early = await placeOrder({ n: 1, deliver: false });
      const o = await placeOrder();
      const { ctx, page } = await newPage(lang, size);
      try {
        await page.goto(`${srv.base}/order?id=${early.id}&k=${early.key}`);
        await page.waitForSelector('.track-card', { timeout: 30000 });
        assert.strictEqual(await page.locator('.help-card, [data-help-new]').count(), 0, 'nothing before it ships');

        await page.goto(`${srv.base}/order?id=${o.id}&k=${o.key}`);
        await page.waitForSelector('.help-card', { timeout: 30000 });
        assert.strictEqual((await page.textContent('#help-h')).trim(), await tx(page, 'help.title'));
        const rows = await page.$$eval('.help-card .help-row', (els) => els.map((e) => ({ tag: e.tagName, text: e.innerText, href: e.getAttribute('href') })));
        assert.strictEqual(rows.length, 2);
        assert.ok(rows[0].text.includes(await tx(page, 'help.itemRow')) && rows[0].text.includes(await tx(page, 'help.itemRowSub')), rows[0].text);
        assert.strictEqual(rows[0].tag, 'BUTTON');
        assert.ok(rows[1].text.includes(await tx(page, 'help.otherRow')) && rows[1].text.includes(await tx(page, 'help.otherRowSub')), rows[1].text);
        assert.match(rows[1].href, /^https:\/\/wa\.me\/\d*\?text=/);
        const orderNo = await page.evaluate((n) => POD.orderNo(n), o.number);
        assert.ok(decodeURIComponent(rows[1].href.split('?text=')[1]).includes(orderNo), 'the order number in the WhatsApp message');
        assert.strictEqual((await page.textContent('.help-within')).trim(), await tx(page, 'help.within'));
        assert.strictEqual(await page.locator('.cart-item [data-help-new]').count(), 2, 'a link under each item');

        // From the second item's link: the form with that item chosen, the keyboard inside; Esc gives it back.
        const second = `[data-help-new][data-item="${o.items[1].id}"]`;
        await page.click(second);
        await page.waitForSelector('dialog.help-sheet[open]');
        assert.strictEqual(await page.$eval('input[name="help-item"]:checked', (i) => i.value), o.items[1].id);
        assert.strictEqual((await active(page)).inDialog, true, 'focus goes into the form');
        const box = await page.$eval('dialog.help-sheet', (d) => { const b = d.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, width: b.width, vw: innerWidth, vh: innerHeight }; });
        if (size === 'phone') {
          assert.ok(Math.abs(box.bottom - box.vh) <= 1 && Math.abs(box.width - box.vw) <= 1, `a sheet from the bottom: ${JSON.stringify(box)}`);
        } else {
          assert.ok(Math.abs(box.width - 560) <= 1 && Math.abs(box.left - (box.vw - 560) / 2) <= 2 && box.top > 0 && box.bottom < box.vh, `a dialog in the middle: ${JSON.stringify(box)}`);
        }
        assert.deepStrictEqual(await smallTargets(page), []);
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => !document.querySelector('dialog.help-sheet[open]'), null, { timeout: 5000 });
        // (Given back in the dialog's close event.)
        await page.waitForFunction((id) => document.activeElement && document.activeElement.dataset.item === id, o.items[1].id, { timeout: 5000 }).catch(() => {});
        const back = await active(page);
        assert.ok(back.help && back.item === o.items[1].id, `focus back on the link that opened it: ${JSON.stringify(back)}`);

        // From "I have a problem with an item": nothing chosen yet; it says what is missing.
        await page.click('.help-card [data-help-new]');
        await page.waitForSelector('dialog.help-sheet[open]');
        assert.strictEqual(await page.locator('input[name="help-item"]:checked').count(), 0);
        await page.click('#help-send');
        assert.strictEqual((await page.textContent('#help-err')).trim(), await tx(page, 'help.pickItem'));
        await page.click('label.help-pick-item:has(input[value="' + o.items[0].id + '"])');
        await page.click('#help-send');
        assert.strictEqual((await page.textContent('#help-err')).trim(), await tx(page, 'help.pickKind'));
        assert.strictEqual(await page.evaluate(() => document.activeElement.name), 'help-kind', 'the keyboard goes to what is missing');
        // "Something else" needs a note.
        await page.click('label.help-chip:has(#help-kind-other)');
        assert.strictEqual((await page.textContent('#help-note-lbl')).trim(), await tx(page, 'help.noteOther'));
        await page.click('#help-send');
        assert.strictEqual((await page.textContent('#help-err')).trim(), await tx(page, 'help.noteNeeded'));
        await page.click('label.help-chip:has(#help-kind-damaged)');
        // Two photos picked, one removed before sending.
        await page.setInputFiles('#help-file', [{ name: 'crack.jpg', mimeType: 'image/jpeg', buffer: await photo(20) }, { name: 'box.jpg', mimeType: 'image/jpeg', buffer: await photo(220) }]);
        await page.waitForFunction(() => document.querySelectorAll('.help-prev').length === 2);
        await page.click('#help-rm-1');
        await page.waitForFunction(() => document.querySelectorAll('.help-prev').length === 1);
        assert.deepStrictEqual(await smallTargets(page), []);
        const note = lang === 'ar' ? 'المج وصل مشروخ من الجنب' : 'The mug arrived cracked on the side';
        await page.fill('#help-note', note);
        await page.click('#help-send');
        await page.waitForSelector('.help-report', { timeout: 30000 });
        await page.waitForFunction(() => !document.querySelector('dialog.help-sheet[open]'), null, { timeout: 30000 });

        // The card: the green note, the item, what happened, the photo, the note, Sent with its time; the keyboard on it.
        const card = page.locator('.help-report').first();
        assert.strictEqual((await card.locator('.help-ok').textContent()).trim(), await tx(page, 'help.sent'));
        assert.ok((await card.textContent()).includes(await tx(page, 'help.kind.damaged')));
        assert.ok((await card.textContent()).includes(note));
        await page.waitForFunction(() => { const i = document.querySelector('.help-report .help-thumbs img'); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 15000 });
        assert.strictEqual(await card.locator('.help-thumbs img').count(), 1, 'the one photo kept');
        const steps = await card.locator('.help-steps li').evaluateAll((els) => els.map((e) => ({ done: e.classList.contains('done'), text: e.innerText })));
        assert.deepStrictEqual(steps.map((s) => s.done), [true, false, false]);
        assert.ok(steps[0].text.includes(await tx(page, 'help.step.sent')) && /\d|[٠-٩]/.test(steps[0].text), `Sent, with its time: ${steps[0].text}`);
        assert.ok(steps[1].text.includes(await tx(page, 'help.step.looking')) && steps[2].text.includes(await tx(page, 'help.step.solved')));
        await page.waitForFunction(() => /^help-report-h-/.test(document.activeElement.id), null, { timeout: 5000 }).catch(() => {});
        assert.match((await active(page)).id, /^help-report-h-/, 'the keyboard on the report just sent');

        // More from the card: a note.
        await card.locator('[data-help-add]').click();
        await page.waitForSelector('dialog.help-sheet[open]');
        assert.strictEqual((await page.textContent('#help-sheet-h')).trim(), await tx(page, 'help.addTitle'));
        await page.fill('#help-note', lang === 'ar' ? 'والعلبة كمان' : 'And the box too');
        await page.click('#help-send');
        await page.waitForFunction(() => !document.querySelector('dialog.help-sheet[open]'), null, { timeout: 30000 });
        assert.ok((await page.locator('.help-report').first().textContent()).includes(lang === 'ar' ? 'والعلبة كمان' : 'And the box too'));
        assert.strictEqual((await page.locator('.help-report .help-ok').first().textContent()).trim(), await tx(page, 'help.added'));

        // The first item has its report: its link opens the form that offers to add to it instead.
        await page.click(`[data-help-new][data-item="${o.items[0].id}"]`);
        await page.waitForSelector('#help-switch');
        await page.click('#help-switch');
        assert.strictEqual((await page.textContent('#help-sheet-h')).trim(), await tx(page, 'help.addTitle'));
        await page.keyboard.press('Escape');

        assert.strictEqual(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0, 'no sideways scrolling');
        assert.deepStrictEqual(page.errors, []);
      } finally {
        await ctx.close();
      }
    });
  }
}

test('after the 7 days: only "Talk to us" (phone and computer, Arabic and English); the report stays', { timeout: 180000 }, async () => {
  const o = await placeOrder({ n: 1 });
  const made = await call(null, 'POST', `/api/orders/${o.id}/problems`, { itemId: o.items[0].id, kind: 'print', note: '' }, { 'x-order-key': o.key });
  assert.strictEqual(made.status, 201, JSON.stringify(made.json));
  // The server's data as it is now, delivered 8 days ago (edited with no server running on it), served again.
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-e2e-help-'));
  fs.cpSync(srv.dataDir, dataDir, { recursive: true });
  const file = path.join(dataDir, 'db.json');
  const db = JSON.parse(fs.readFileSync(file, 'utf8'));
  const saved = db.orders.find((x) => x.id === o.id);
  const ago = (d) => new Date(Date.now() - d * 864e5).toISOString();
  saved.shipment = { ...saved.shipment, shippedAt: ago(9), deliveredAt: ago(8) };
  fs.writeFileSync(file, JSON.stringify(db));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', limits: OPEN_LIMITS, cleanupEvery: 0 });
  const server = await new Promise((resolve) => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    for (const lang of ['ar', 'en']) {
      for (const size of Object.keys(SIZES)) {
        const { ctx, page } = await newPage(lang, size);
        try {
          await page.goto(`${base}/order?id=${o.id}&k=${o.key}`);
          await page.waitForSelector('.help-card', { timeout: 30000 });
          const rows = await page.$$eval('.help-card .help-row', (els) => els.map((e) => e.innerText));
          assert.strictEqual(rows.length, 1, `${lang} ${size}: one row`);
          assert.ok(rows[0].includes(await tx(page, 'help.otherRow')) && rows[0].includes(await tx(page, 'help.otherRowSub')), rows[0]);
          assert.strictEqual(await page.locator('[data-help-new], .help-within').count(), 0, `${lang} ${size}: no new report, no 7-day line`);
          // The report sent before stays, and more can still be added to it while it isn't solved.
          assert.strictEqual(await page.locator('.help-report').count(), 1);
          assert.strictEqual(await page.locator('.help-report [data-help-add]').count(), 1);
          assert.strictEqual(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0);
          assert.deepStrictEqual(page.errors, []);
        } finally {
          await ctx.close();
        }
      }
    }
  } finally {
    if (server.closeAllConnections) server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test('My orders (Arabic, phone): «مساعدة» on the delivered order only, to its help box', { timeout: 180000 }, async () => {
  const { ctx, page } = await newPage('ar', 'phone');
  try {
    const signup = await page.request.post(`${srv.base}/api/account/signup`, { data: { name: 'منى عادل', phone: '01099988877', email: 'mona.help@example.com', password: 'longenough1' } });
    assert.strictEqual(signup.status(), 201, await signup.text());
    const delivered = await placeOrder({ api: page.request, n: 1 });
    await placeOrder({ api: page.request, n: 1, deliver: false });
    await page.goto(`${srv.base}/account`);
    await page.waitForSelector('.acct-order', { timeout: 30000 });
    const links = page.locator('[data-help-link]');
    assert.strictEqual(await links.count(), 1, 'only the delivered order');
    assert.strictEqual((await links.textContent()).trim(), 'مساعدة');
    assert.match(await links.getAttribute('href'), new RegExp(`^/order\\?id=${delivered.id}&k=[\\w-]+#help$`));
    const h = await links.boundingBox();
    assert.ok(h.height >= 43.5, `44 px tall: ${h.height}`);
    await links.click();
    await page.waitForSelector('.help-card', { timeout: 30000 });
    await page.waitForFunction(() => document.activeElement && document.activeElement.id === 'help-h', null, { timeout: 5000 });
    assert.strictEqual(await page.evaluate(() => location.hash), '#help');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});
