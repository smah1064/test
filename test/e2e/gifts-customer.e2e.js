'use strict';

// Gifts from ebda3 in the browser (owner's design, 29 Nov: canvas screens 3a and 3b), on a phone (360 px) and a
// computer (1366 px), in Arabic and English, against a real server: Management adds a surprise copy of an item and a
// plain extra that isn't a surprise. Before delivery the customer sees only the extra (the card «هدية من إبداع» with
// its message, the invoice's line «هدية من إبداع: … × ٢» with «مجانًا»); once delivered the surprise is there too: in
// the card with its message, in the items list tagged «هدية» with «مجانًا» as its price, and on the invoice. The
// totals never change.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');
const { madeOutside } = require('../made-outside');

const SIZES = { phone: { width: 360, height: 780 }, computer: { width: 1366, height: 900 } };
let srv;
let browser;
let ownerToken;
let sticker;

const pngs = {};
const png = (w, h) => (pngs[`${w}x${h}`] ||= sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer());
async function call(method, url, body, headers = {}) {
  const r = await fetch(srv.base + url, { method, headers: { ...(Buffer.isBuffer(body) ? {} : { 'Content-Type': 'application/json' }), ...headers }, body: Buffer.isBuffer(body) || body === undefined ? body : JSON.stringify(body) });
  return { status: r.status, json: await r.json().catch(() => null) };
}
async function asOwner(method, url, body) {
  const r = await fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` }, body: body ? JSON.stringify(body) : undefined });
  assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`);
  return r.json();
}
/** A finished mug design (a sharp print file: nothing for the shop to check first). */
async function design() {
  const r = (await call('POST', '/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json;
  for (const name of r.files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(2590, 1049) : await png(60, 52);
    assert.strictEqual((await call('PUT', `/api/designs/${r.id}/files/${name}`, body, { 'x-upload-token': r.uploadToken })).status, 204);
  }
  assert.strictEqual((await call('POST', `/api/designs/${r.id}/complete`, undefined, { 'x-upload-token': r.uploadToken })).status, 200);
  return r.id;
}
/** An order of one mug, approved at checkout, not shipped yet. */
async function placeOrder() {
  const id = await design();
  const q = (await call('POST', '/api/cart/quote', { designIds: [id] })).json;
  const approvals = { [id]: { proofHash: (await call('GET', `/api/designs/${id}/proof`)).json.proofHash } };
  const o = await call('POST', '/api/orders', { customer: { name: 'Mona Adel', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [id], expectedTotal: q.total, approvals });
  assert.strictEqual(o.status, 201, JSON.stringify(o.json));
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
const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();

/** The order page as the customer sees it: the card (if any), the items, the total. */
async function orderView(page, o) {
  await page.goto(`${srv.base}/order?id=${o.id}&k=${o.key}`);
  await page.waitForSelector('.order-items .cart-item', { timeout: 30000 });
  return page.evaluate(() => {
    const card = document.querySelector('.gift-card');
    const box = (el) => (el ? el.getBoundingClientRect().top + scrollY : null);
    return {
      card: card ? {
        title: card.querySelector('#gift-h').innerText,
        messages: [...card.querySelectorAll('.gift-msg')].map((p) => p.innerText),
        rows: [...card.querySelectorAll('.gift-row')].map((r) => ({ text: r.innerText, img: Boolean(r.querySelector('img.gift-pic')), free: r.querySelector('.gift-free').innerText, freeColor: getComputedStyle(r.querySelector('.gift-free')).color })),
        bg: getComputedStyle(card).backgroundColor, border: getComputedStyle(card).borderTopColor, radius: getComputedStyle(card).borderTopLeftRadius,
        top: box(card),
      } : null,
      itemsTop: box(document.querySelector('.order-items')),
      items: [...document.querySelectorAll('.order-items .cart-item')].map((r) => ({ name: r.querySelector('h3').innerText, tag: r.querySelector('.gift-tag') ? r.querySelector('.gift-tag').innerText : null, price: r.querySelector('.price').innerText })),
      total: document.querySelector('.summary .line.total span:last-child').innerText,
      subtotal: document.querySelector('.summary .line span:last-child').innerText,
      scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
}
/** The invoice: its gift lines and its total. */
async function invoiceView(page, o) {
  await page.goto(`${srv.base}/invoice?id=${o.id}&k=${o.key}`);
  await page.waitForSelector('.inv-table', { timeout: 30000 });
  return page.evaluate(() => ({
    rows: document.querySelectorAll('.inv-table tbody tr').length,
    gifts: [...document.querySelectorAll('.inv-table tr.inv-gift')].map((r) => ({ name: r.querySelector('.prod').innerText, amount: r.querySelector('td.num:last-child').innerText })),
    total: document.querySelector('.inv-totals .total span:last-child').innerText,
    scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }));
}

test.before(async () => {
  srv = await startServer();
  ownerToken = (await (await fetch(`${srv.base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'secret' }) })).json()).token;
  // A plain extra that can be a gift (Finance → Materials, «ممكن تبقى هدية»).
  sticker = await asOwner('POST', '/api/admin/materials', { name: 'Sticker pack', unit: 'piece', kind: 'blank', suppliers: [], gift: true });
  assert.ok(sticker.id, JSON.stringify(sticker));
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

for (const lang of ['ar', 'en']) {
  for (const size of Object.keys(SIZES)) {
    test(`${lang}, ${size}: a surprise shows only after delivery, a gift that isn't one at once; the totals never change`, { timeout: 180000 }, async () => {
      const o = await placeOrder();
      const copy = await asOwner('POST', `/api/admin/orders/${o.id}/gifts`, { kind: 'copy', itemId: o.items[0].id, qty: 1, message: 'Thank you!', surprise: true });
      assert.ok(copy.gift && copy.gift.id, JSON.stringify(copy));
      const extra = lang === 'ar' ? 'هدية صغيرة مننا' : 'A little extra';
      await asOwner('POST', `/api/admin/orders/${o.id}/gifts`, { kind: 'extra', materialId: sticker.id, qty: 2, message: extra, surprise: false });
      const { ctx, page } = await newPage(lang, size);
      try {
        // ---------- Before delivery: the extra only ----------
        let v = await orderView(page, o);
        const money = (n) => page.evaluate((x) => POD.money(x), n);
        const total = await money(o.total);
        assert.strictEqual(norm(v.total), norm(total), 'the total as placed');
        assert.ok(v.card, 'the card: the gift that is no surprise');
        assert.strictEqual(norm(v.card.title), await tx(page, 'gift.title'));
        assert.deepStrictEqual(v.card.messages.map(norm), [norm(lang === 'ar' ? `«${extra}»` : `“${extra}”`)], 'only the extra\'s message');
        assert.strictEqual(v.card.rows.length, 1);
        assert.ok(v.card.rows[0].text.includes('Sticker pack') && v.card.rows[0].text.includes(await tx(page, 'gift.unit.piece.two')), v.card.rows[0].text);
        assert.strictEqual(v.card.rows[0].img, false, 'an extra has an icon');
        assert.strictEqual(norm(v.card.rows[0].free), await tx(page, 'gift.free'));
        assert.strictEqual(v.card.rows[0].freeColor, 'rgb(30, 107, 58)', '«مجانًا» in green');
        assert.deepStrictEqual([v.card.bg, v.card.border, v.card.radius], ['rgb(255, 247, 244)', 'rgb(245, 184, 166)', '16px'], 'the design\'s soft accent card');
        assert.ok(v.card.top < v.itemsTop, 'above the items');
        assert.strictEqual(v.items.length, 1, 'the surprise is not in the items');
        assert.strictEqual(v.items[0].tag, null);
        assert.ok(!(await page.textContent('#content')).includes('Thank you!'), 'nor its message anywhere');
        assert.strictEqual(v.scroll, 0, 'no sideways scrolling');

        let inv = await invoiceView(page, o);
        assert.strictEqual(inv.rows, 2, 'the mug and the extra');
        const num2 = await page.evaluate(() => POD.num(2));
        // (The quantity once: after the name on a phone, in the quantity column on a computer. QA #99, G-8.)
        const extraLine = norm(size === 'phone' ? await tx(page, 'gift.invoiceExtra', { name: 'Sticker pack', qty: num2 }) : await tx(page, 'gift.invoiceLine', { name: 'Sticker pack' }));
        assert.deepStrictEqual(inv.gifts.map((g) => norm(g.name)), [extraLine]);
        assert.strictEqual(norm(inv.gifts[0].amount), await tx(page, 'gift.free'));
        assert.strictEqual(norm(inv.total), norm(total), 'the invoice total as placed');
        assert.strictEqual(inv.scroll, 0);

        // ---------- Delivered: the surprise is there too ----------
        for (const id of [o.items[0].id, copy.gift.id]) await madeOutside((u, m, b) => asOwner(m, u, b), id);
        await asOwner('PATCH', `/api/admin/orders/${o.id}/shipment`, { courier: 'Aramex', trackingNumber: '1', delivered: true });

        v = await orderView(page, o);
        assert.strictEqual(norm(v.total), norm(total), 'the total unchanged');
        assert.deepStrictEqual(v.card.messages.map(norm).sort(), [lang === 'ar' ? '«Thank you!»' : '“Thank you!”', lang === 'ar' ? `«${extra}»` : `“${extra}”`].map(norm).sort(), 'both messages, each once');
        assert.strictEqual(v.card.rows.length, 2);
        const mugName = await page.evaluate((n) => POD.tr(n), o.items[0].productName);
        const giftRow = v.card.rows.find((r) => r.img);
        assert.ok(giftRow && giftRow.text.includes(mugName), `the copy, with its picture: ${JSON.stringify(v.card.rows)}`);
        assert.ok(v.card.rows.every((r) => norm(r.free) === norm(v.card.rows[0].free)));
        assert.strictEqual(v.items.length, 2, 'the gift item in the list');
        assert.strictEqual(v.items[0].tag, null);
        assert.strictEqual(norm(v.items[1].tag), await tx(page, 'gift.tag'));
        assert.ok(v.items[1].name.includes(mugName));
        assert.strictEqual(norm(v.items[1].price), await tx(page, 'gift.free'), '«مجانًا», not 0');
        assert.notStrictEqual(norm(v.items[0].price), await tx(page, 'gift.free'));
        assert.strictEqual(v.scroll, 0, 'no sideways scrolling');

        inv = await invoiceView(page, o);
        assert.strictEqual(inv.rows, 3, 'the mug, the gift copy and the extra');
        assert.deepStrictEqual(inv.gifts.map((g) => norm(g.name)), [norm(await tx(page, 'gift.invoiceLine', { name: mugName })), extraLine]);
        for (const g of inv.gifts) assert.strictEqual(norm(g.amount), await tx(page, 'gift.free'));
        assert.strictEqual(norm(inv.total), norm(total), 'the invoice total unchanged');
        assert.strictEqual(inv.scroll, 0);
        assert.deepStrictEqual(page.errors, []);
      } finally {
        await ctx.close();
      }
    });
  }
}
