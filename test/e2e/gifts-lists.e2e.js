'use strict';

// Gifts from Management in the customer's lists, in a real browser against a real server (QA #91; #99 G-8):
// - «اطلبه تاني» / "Order again": the gift line has the «هدية» tag and starts unticked; while it is ticked the line under
//   it says «الهدية هتتحسب بسعرها»; its details read as on the gift card (the pieces as «قطعتين», never "×2").
// - Get help → «أنهي قطعة؟»: the same tag and words.
// - A surprise stays out of both lists until the order is delivered.
// - The invoice: a plain extra's quantity once: «× 1» after its name on a phone (one piece, on the name's row where it
//   fits, else whole on the next), in the quantity column on a computer.
// Arabic on a 390 px phone and English at 1366 (the invoice also in English at 412); never a sideways scroll, and
// nothing to tap under 44 px in the lists. GFL_SHOTS=<dir> saves screenshots there.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');

const SHOTS = process.env.GFL_SHOTS || '';
const VIEWS = [{ lang: 'ar', width: 390, height: 844 }, { lang: 'en', width: 1366, height: 900 }];
let srv;
let browser;
let ownerToken;
let sticker;

const call = async (method, url, body, headers = {}) => {
  const raw = Buffer.isBuffer(body);
  const r = await fetch(srv.base + url, { method, headers: { ...(body && !raw ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: raw ? body : body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
};
const asOwner = async (method, url, body) => {
  const r = await call(method, url, body, { Authorization: `Bearer ${ownerToken}` });
  assert.ok(r.status >= 200 && r.status < 300, `${method} ${url}: ${r.status} ${r.text}`);
  return r.json;
};
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
/** An order of one mug (a sharp print file: nothing to check first), approved at checkout. */
async function placeOrder() {
  const r = (await call('POST', '/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json;
  for (const name of r.files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(2590, 1049) : await png(60, 52);
    assert.strictEqual((await call('PUT', `/api/designs/${r.id}/files/${name}`, body, { 'x-upload-token': r.uploadToken })).status, 204);
  }
  assert.strictEqual((await call('POST', `/api/designs/${r.id}/complete`, undefined, { 'x-upload-token': r.uploadToken })).status, 200);
  const q = (await call('POST', '/api/cart/quote', { designIds: [r.id] })).json;
  const approvals = { [r.id]: { proofHash: (await call('GET', `/api/designs/${r.id}/proof`)).json.proofHash } };
  const o = await call('POST', '/api/orders', { customer: { name: 'Layla Hassan', phone: '01012345678', governorate: 'cairo', city: 'Maadi', address: '3 Street 9' }, designIds: [r.id], expectedTotal: q.total, approvals });
  assert.strictEqual(o.status, 201, o.text);
  return o.json;
}
/** The order with a surprise copy of the mug (2 pieces) and one sticker pack; `gift`: the copy's item id. */
async function giftedOrder() {
  const o = await placeOrder();
  const copy = await asOwner('POST', `/api/admin/orders/${o.id}/gifts`, { kind: 'copy', itemId: o.items[0].id, qty: 2, message: 'Thank you!', surprise: true });
  await asOwner('POST', `/api/admin/orders/${o.id}/gifts`, { kind: 'extra', materialId: sticker.id, qty: 1, message: '', surprise: false });
  for (const id of [o.items[0].id, copy.gift.id]) await asOwner('PATCH', `/api/admin/items/${id}`, { status: 'printed' });
  return { o, gift: copy.gift.id };
}
const ship = (o, delivered) => asOwner('PATCH', `/api/admin/orders/${o.id}/shipment`, { courier: 'Aramex', trackingNumber: '1', ...(delivered ? { delivered: true } : {}) });
async function newPage({ lang, width, height }) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: 'reduce', ...(width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  return { ctx, page };
}
const tx = (page, key, params) => page.evaluate(([k, p]) => POD.t(k, p), [key, params || null]);
const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const sideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const shot = async (page, name, sel) => {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  if (sel) await page.locator(sel).first().screenshot({ path: path.join(SHOTS, `${name}.png`) });
  else await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true });
};
const openOrder = async (page, o) => {
  await page.goto(`${srv.base}/order?id=${o.id}&k=${o.key}`);
  await page.waitForSelector('.order-items .cart-item', { timeout: 30000 });
};
/** "Order again"'s list as it shows: each line's words, tag, tick, note and height. */
const pickLines = (page) => page.$$eval('.reo-pick li', (lis) => lis.map((li) => {
  const note = li.querySelector('[data-gift-note]');
  const tag = li.querySelector('.gift-tag');
  return {
    text: li.querySelector('label bdi').innerText,
    tag: tag ? tag.innerText : null,
    tagColor: tag ? getComputedStyle(tag).color : null,
    checked: li.querySelector('[data-pick]').checked,
    note: note ? note.innerText : null,
    noteHeight: note ? note.getBoundingClientRect().height : 0,
    described: li.querySelector('[data-pick]').getAttribute('aria-describedby') === (note && note.id),
    tap: li.querySelector('label').getBoundingClientRect().height,
  };
}));
/** Get help's «أنهي قطعة؟» lines: the name (with its tag), the line under it, the tag's colour, the row's height. */
const helpLines = (page) => page.$$eval('dialog.help-sheet[open] .help-pick-item', (rows) => rows.map((r) => {
  const tag = r.querySelector('.gift-tag');
  return { name: r.querySelector('strong').innerText, more: r.querySelector('.help-pick-text > span') ? r.querySelector('.help-pick-text > span').innerText : '', tag: tag ? tag.innerText : null, tagColor: tag ? getComputedStyle(tag).color : null, tap: r.getBoundingClientRect().height };
}));

test.before(async () => {
  srv = await startServer();
  ownerToken = (await (await fetch(`${srv.base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'secret' }) })).json()).token;
  sticker = await asOwner('POST', '/api/admin/materials', { name: 'سلسلة مفاتيح خشب', unit: 'piece', suppliers: [], gift: true });
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

for (const view of VIEWS) {
  const { lang, width } = view;
  test(`${lang}, ${width} px: "Order again" and Get help's item list mark the gift, say its pieces once, and the ticked gift says it is charged`, { timeout: 180000 }, async () => {
    const { o, gift } = await giftedOrder();
    const { ctx, page } = await newPage(view);
    try {
      // ---------- Shipped, not delivered yet: the surprise is in neither list ----------
      await ship(o, false);
      await openOrder(page, o);
      await page.waitForSelector('.help-card [data-help-new]', { timeout: 30000 });
      assert.strictEqual(await page.locator('.order-items .gift-tag').count(), 0, 'the surprise is not in the items yet');
      await page.click('.help-card [data-help-new]');
      await page.waitForSelector('dialog.help-sheet[open] .help-pick-item');
      let help = await helpLines(page);
      assert.strictEqual(help.length, 1, 'only the mug that was bought');
      assert.strictEqual(help[0].tag, null);
      await page.click('#help-x');
      await page.waitForSelector('dialog.help-sheet[open]', { state: 'detached', timeout: 5000 }).catch(() => {});

      // ---------- Delivered ----------
      await ship(o, true);
      await openOrder(page, o);
      const mug = await page.evaluate((n) => POD.tr(n), o.items[0].productName);
      const two = await page.evaluate(() => PODAftercare.piecesText(2));
      const tagWord = await tx(page, 'gift.tag');
      const noteWord = await tx(page, 'gift.reorderNote');
      assert.strictEqual(noteWord, lang === 'ar' ? 'الهدية هتتحسب بسعرها' : 'The gift is charged at its price');
      const cardLine = norm(await page.locator('.gift-card .gift-row-more').first().innerText());
      assert.ok(cardLine.endsWith(two), `the gift card's own line: ${cardLine}`);

      // "Order again": the list to tick.
      await page.locator('[data-act="reorder"]').first().click();
      await page.waitForSelector('.reo-pick [data-pick]');
      let lines = await pickLines(page);
      assert.strictEqual(lines.length, 2);
      assert.deepStrictEqual(lines.map((l) => l.checked), [true, false], 'the gift starts unticked');
      assert.deepStrictEqual(lines.map((l) => (l.tag == null ? null : norm(l.tag))), [null, tagWord], 'the «هدية» tag on the gift only');
      assert.strictEqual(lines[1].tagColor, 'rgb(159, 47, 18)');
      assert.ok(lines[1].text.startsWith(mug) && norm(lines[1].text).endsWith(cardLine), `as on the gift card: ${lines[1].text}`);
      assert.doesNotMatch(lines[1].text, /×/, 'no "×2" after the size');
      assert.strictEqual(lines[0].note, null, 'no note on a bought item');
      assert.deepStrictEqual([norm(lines[1].note), lines[1].noteHeight, lines[1].described], ['', 0, true], 'no note, and no room for it, while unticked');
      for (const l of lines) assert.ok(l.tap >= 44, `a line is ${l.tap} px high`);
      await shot(page, `pick-${lang}-${width}-unticked`, '.reo-pick');

      // Ticked: the note, and the button counts it.
      await page.locator(`[data-pick="${gift}"]`).check();
      lines = await pickLines(page);
      assert.strictEqual(norm(lines[1].note), noteWord);
      assert.ok(lines[1].noteHeight >= 16, 'the note shows');
      assert.strictEqual(lines[0].note, null);
      assert.match(await page.textContent('[data-act="reorder-picked"]'), new RegExp(`\\(${await page.evaluate(() => POD.num(2))}\\)`));
      assert.strictEqual(await sideScroll(page), 0, 'no sideways scrolling');
      const taps = await page.$$eval('.reo-pick label, .reo-pick .row .btn', (els) => els.map((el) => Math.round(el.getBoundingClientRect().height)));
      if (width < 600) assert.ok(taps.every((h) => h >= 44), `nothing to tap under 44 px: ${taps}`);
      await shot(page, `pick-${lang}-${width}-ticked`, '.reo-pick');
      // Unticked again: the note goes.
      await page.locator(`[data-pick="${gift}"]`).uncheck();
      lines = await pickLines(page);
      assert.deepStrictEqual([norm(lines[1].note), lines[1].noteHeight], ['', 0]);
      await page.click('[data-act="reorder-cancel"]');

      // Get help → «أنهي قطعة؟».
      await page.click('.help-card [data-help-new]');
      await page.waitForSelector('dialog.help-sheet[open] .help-pick-item');
      help = await helpLines(page);
      assert.strictEqual(help.length, 2);
      assert.deepStrictEqual(help.map((h) => (h.tag == null ? null : norm(h.tag))), [null, tagWord]);
      assert.strictEqual(help[1].tagColor, 'rgb(159, 47, 18)', 'the tag keeps its own colour in the list');
      assert.ok(help[1].name.includes(mug), help[1].name);
      assert.strictEqual(norm(help[1].more), cardLine, 'as on the gift card');
      assert.doesNotMatch(help[1].more, /×/);
      for (const h of help) assert.ok(h.tap >= 44, `a row is ${h.tap} px high`);
      assert.strictEqual(await sideScroll(page), 0, 'no sideways scrolling');
      await shot(page, `help-${lang}-${width}`, 'dialog.help-sheet[open]');
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  });
}

for (const view of [...VIEWS, { lang: 'en', width: 412, height: 915 }]) {
  const { lang, width } = view;
  test(`${lang}, ${width} px: the invoice says the extra's quantity once, and «× 1» stays in one piece`, { timeout: 120000 }, async () => {
    const { o } = await giftedOrder();
    await ship(o, true);
    const { ctx, page } = await newPage(view);
    try {
      await page.goto(`${srv.base}/invoice?id=${o.id}&k=${o.key}`);
      await page.waitForSelector('.inv-table [data-inv-gift-extra]', { timeout: 30000 });
      const one = await page.evaluate(() => POD.num(1));
      const v = await page.$eval('.inv-table [data-inv-gift-extra]', (row) => {
        const x = row.querySelector('.inv-gift-x');
        const prod = row.querySelector('.prod');
        const qty = row.querySelector('td.opt');
        const lh = parseFloat(getComputedStyle(prod).lineHeight);
        return {
          name: prod.innerText, x: x.innerText, xShown: getComputedStyle(x).display !== 'none', xBoxes: x.getClientRects().length, nowrap: getComputedStyle(x).whiteSpace,
          rows: Math.round(prod.getBoundingClientRect().height / lh), qty: qty.innerText.trim(), qtyShown: getComputedStyle(qty).display !== 'none',
        };
      });
      const phone = width <= 560;
      assert.strictEqual(v.nowrap, 'nowrap');
      assert.deepStrictEqual([v.xShown, v.qtyShown], [phone, !phone], 'the quantity once: after the name, or in its column');
      if (phone) {
        assert.strictEqual(norm(v.name), norm(await tx(page, 'gift.invoiceExtra', { name: 'سلسلة مفاتيح خشب', qty: one })));
        // (One piece: on the name's row where it fits, else whole on the next one, never «×» alone above its number.)
        assert.strictEqual(v.xBoxes, 1, '«× 1» in one piece');
        assert.ok(v.rows <= 2, `${v.rows} rows`);
      } else {
        assert.strictEqual(norm(v.name), norm(await tx(page, 'gift.invoiceLine', { name: 'سلسلة مفاتيح خشب' })));
        assert.strictEqual(v.qty, one);
        assert.strictEqual(v.rows, 1);
      }
      assert.strictEqual(await sideScroll(page), 0, 'no sideways scrolling');
      await shot(page, `invoice-${lang}-${width}`, '.inv-table');
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  });
}
