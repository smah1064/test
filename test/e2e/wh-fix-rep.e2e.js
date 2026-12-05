'use strict';

// «المخزن» → «التقارير»: QA fixes in a real browser (public/js/admin-warehouse-rep.js, css/admin-warehouse-qr.css,
// src/wh-reports.js). With QA's shop (a T-shirt blank of 42 sizes × colours, a mug, a DTG ink in litres with a very long
// name, a canvas blank in metres; quantities with parts):
//  - #211: on a phone the stock value's «الإجمالي» / Total is a card like the rows above it, each number under its
//    label, and nothing goes past the screen at 360 or 390 px (the bottom bar's «المزيد» too), Arabic and English;
//  - #212: the item's kind tag stays a small pill on a phone (Stock value, Count sheet), next to the name;
//  - #218: the quantities are per unit («قطعة»، «لتر»، «متر»), never pieces, litres and metres added into one number:
//    the whole, each place, each kind; the workshops' losses a row per unit;
//  - #213: «مين» / By on every line of an item's moves, incoming ones too.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const path = require('path');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { wholePage } = require('./wh-shot'); // (WH_SHOTS=<dir>: the pictures)

const SHOTS = process.env.WH_SHOTS || '';

const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
const LONG_INK = 'حبر DTG أبيض — عبوة طويلة الاسم جدًا للتجربة على شاشة الموبايل الصغيرة';
let srv;
let browser;
let token;
const ids = {};
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
/** A paid mug order (as test/e2e/wh-rep.e2e.js). */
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
  const sup = (await asOwner('/api/admin/parties', 'POST', { name: 'مصنع الأمل للتيشرتات' })).id;
  const house = await asOwner('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01012345678' });
  const item = async (b) => (await asOwner('/api/admin/warehouse/items', 'POST', { suppliers: [{ partyId: sup, price: 50 }], ...b })).item;
  const tee = await item({ name: 'تيشيرت قطن سادة', unit: 'piece', kind: 'blank', productId: 'tshirt' });
  const mug = await item({ name: 'مج سيراميك', unit: 'piece', kind: 'blank', productId: 'mug' });
  const ink = await item({ name: LONG_INK, unit: 'liter', kind: 'supply' });
  // (A blank counted in metres: canvas for the totes a workshop makes. Vinyl, a production supply, no longer goes on a
  // hand-over slip: it is issued to the house and spent that day, W-95.)
  const vinyl = await item({ name: 'قماش كانفاس', unit: 'meter', kind: 'blank' });
  Object.assign(ids, { tee, mug, ink, vinyl, sup, house: house.id });
  assert.ok(tee.lines.length >= 40, `${tee.lines.length} T-shirt lines`);
  const lines = [];
  tee.lines.forEach((l, i) => lines.push({ materialId: tee.id, variantId: l.id, counted: i === 0 ? 1500 : 45 }));
  for (const l of mug.lines) lines.push({ materialId: mug.id, variantId: l.id, counted: 12 });
  lines.push({ materialId: ink.id, variantId: '', counted: 6.401 }, { materialId: vinyl.id, variantId: '', counted: 27 });
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines });
  await asOwner('/api/admin/warehouse/receipts', 'POST', { partyId: sup, lines: [{ materialId: tee.id, variantId: tee.lines[1].id, qty: 24 }] });
  // A mug and 4 metres of canvas handed to Al Nour for a mug order; back: the mug good, 3 metres good, half a metre spoiled
  // (charged to Al Nour as the return is saved: no printing in house, picture 4a); half a metre still out.
  await asOwner('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: mug.id, qty: 1 }] });
  const order = await mugOrder();
  const mv = mug.lines.find((l) => l.colorId === 'white').id;
  const ho = (await asOwner('/api/admin/warehouse/handovers', 'POST', { itemId: order.items[0].id, houseId: house.id, lines: [{ materialId: mug.id, variantId: mv, qty: 1 }, { materialId: vinyl.id, variantId: '', qty: 4 }] })).note;
  await asOwner(`/api/admin/warehouse/handovers/${ho.id}/back`, 'POST', { lines: [{ materialId: mug.id, variantId: mv, good: 1 }, { materialId: vinyl.id, variantId: '', good: 3, spoiled: 0.5 }] });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open({ width = 360, lang = 'ar' } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, deviceScaleFactor: 1, ...(phone ? { hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'warehouse');
  await page.waitForSelector('#wh-root .parts');
  await page.click('#wh-root [data-wh-view="rep"]');
  await page.waitForSelector('#wh-root .wh-rep .wh-rep-body');
  return { ctx, page };
}
async function report(page, id) {
  await page.click(`#wh-root [data-wh-rep="${id}"]`);
  await page.waitForSelector(`#wh-root [data-wh-rep-card="${id}"] .wh-rep-body :is(table, .wh-empty, .rule)`);
}
/** Nothing sideways: the page as wide as the screen, nothing of the report past an edge, «المزيد» whole on the screen. */
async function inside(page, where) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 1, `${where}: the page is ${wide}px wider than the screen`);
  const over = await page.$$eval('#wh-root .wh-rep *', (els) => els.filter((e) => {
    const r = e.getBoundingClientRect();
    return r.width && r.height && (r.right > window.innerWidth + 1 || r.left < -1);
  }).map((e) => `${e.tagName}.${e.className} «${e.textContent.trim().slice(0, 30)}» ${Math.round(e.getBoundingClientRect().left)}–${Math.round(e.getBoundingClientRect().right)}`));
  assert.deepStrictEqual(over, [], `${where}: past the edge`);
  const more = await page.$eval('#na-bottom [data-more]', (e) => { const r = e.getBoundingClientRect(); return [r.left, r.right, window.innerWidth]; });
  assert.ok(more[0] >= -1 && more[1] <= more[2] + 1, `${where}: «المزيد» at ${more}`);
}
/**
 * The total's cells read cleanly: nothing in a cell drawn over something else (the quantities over the money), nothing
 * wider than its box, and a separator («·», «،») never alone at the start of a line, away from the unit before it.
 */
const footClashes = (page) => page.$$eval('#wh-root .wh-rep-body table.wt tfoot td', (tds) => {
  const bad = [];
  // (Two lines' boxes may touch by a few pixels, an Arabic font's tall letters: over means half a line or more.)
  const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > Math.min(a.height, b.height) / 2;
  for (const td of tds) {
    const parts = [...td.querySelectorAll('.wh-rep-uq, small, b')].filter((e) => !e.querySelector('.wh-rep-uq, small, b'));
    const rects = parts.map((e) => [...e.getClientRects()].map((r) => [e.textContent.trim(), r])).flat();
    for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) if (hit(rects[i][1], rects[j][1])) bad.push(`«${rects[i][0]}» over «${rects[j][0]}» ${[rects[i][1], rects[j][1]].map((r) => [r.left, r.top, r.right, r.bottom].map(Math.round).join(',')).join(' / ')}`);
    for (const e of td.children) if (e.scrollWidth - e.clientWidth > 1) bad.push(`«${e.textContent.trim()}» ${e.scrollWidth - e.clientWidth}px wider than its box`);
    const chars = [];
    const walk = document.createTreeWalker(td, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) for (let k = 0; k < n.data.length; k++) if (n.data[k].trim()) chars.push([n, k]);
    const top = ([n, k]) => { const r = document.createRange(); r.setStart(n, k); r.setEnd(n, k + 1); return r.getBoundingClientRect().top; };
    chars.forEach((c, i) => { if (i && /[·،]/.test(c[0].data[c[1]]) && Math.abs(top(c) - top(chars[i - 1])) > 2) bad.push(`a lone «${c[0].data[c[1]]}» in «${td.textContent.trim()}»`); });
  }
  return bad;
});
/** The kind tags in the report's table: [text, height]. */
const tags = (page) => page.$$eval('#wh-root .wh-rep-body table.wt .tg', (els) => els.map((e) => [e.textContent.trim(), Math.round(e.getBoundingClientRect().height)]));

for (const lang of ['ar', 'en']) {
  for (const width of [360, 390]) {
    test(`#211 #212 #218 stock value on a phone (${lang}, ${width} px): the total a card with its labels, small tags, quantities per unit, nothing sideways`, async () => {
      const { ctx, page } = await open({ width, lang });
      await page.waitForSelector('#wh-root [data-wh-rep-card="value"] table.wt tfoot');
      // Every size × colour open too (the longest page).
      for (const id of await page.$$eval('#wh-root [data-wh-rep-open]', (bs) => bs.map((b) => b.dataset.whRepOpen))) {
        await page.click(`#wh-root [data-wh-rep-open="${id}"]`);
        await page.waitForSelector(`#wh-root [data-wh-rep-open="${id}"][aria-expanded="true"]`);
      }
      await page.waitForSelector('#wh-root tr.wh-rep-sub');
      await inside(page, `value ${lang} ${width}`);
      // #211: the total stacks like a row: one cell under the other, each number under its column's label.
      const foot = await page.$$eval('#wh-root .wh-rep-body table.wt tfoot td', (tds) => tds.map((td) => ({
        top: Math.round(td.getBoundingClientRect().top),
        label: getComputedStyle(td, '::before').content,
        text: td.textContent.trim(),
        shown: td.getBoundingClientRect().height > 0,
      })));
      const head = await page.$$eval('#wh-root .wh-rep-body table.wt thead th', (ths) => ths.map((th) => th.textContent.trim()));
      assert.match(foot[0].text, lang === 'ar' ? /الإجمالي/ : /Total/);
      for (let i = 1; i < foot.length; i++) {
        if (!foot[i].shown) continue;
        assert.strictEqual(foot[i].label, JSON.stringify(head[i]), `the total's «${foot[i].text}» under its label «${head[i]}»`);
        assert.ok(foot[i].top > foot[i - 1].top, `the total's cells one under the other: ${JSON.stringify(foot)}`);
      }
      // (The quantities per unit never drawn over the money under them, no separator left alone on a line.)
      assert.deepStrictEqual(await footClashes(page), [], 'the total reads cleanly');
      // #212: every tag a small pill.
      const big = (await tags(page)).filter(([, h]) => h > 26);
      assert.deepStrictEqual(big, [], 'tags stay small');
      if (SHOTS) await wholePage(page, path.join(SHOTS, `rep-value-fix-${width}-${lang}.png`));
      // #218: the whole's quantity per unit; the supplies' chip too. The vinyl: 27 m counted, 4 m handed to Al Nour;
      // 3 m came back good (used on the order) and half a metre spoiled, charged to Al Nour as the return was saved (no
      // printing in house, picture 4a: it left Al Nour's place, no longer ours); half a metre is still out there. So
      // 23.5 m are ours (23 on our shelf, 0.5 at Al Nour), as the server's whole says.
      const metres = (await asOwner('/api/admin/warehouse/reports/value')).total.all.units.find((u) => u.unit === 'meter').qty;
      assert.strictEqual(metres, 23.5);
      const all = await page.textContent('#wh-root [data-wh-rep-card="value"] .wnums .wnum.lock');
      const qtyCell = foot[4].text;
      if (lang === 'ar') {
        assert.match(qtyCell, /^[٠-٩٬٫]+ قطعة، [٠-٩٫]+ متر، ٦٫٤٠١ لتر$/, qtyCell);
        assert.match(all, /قطعة، [٠-٩٫]+ متر، ٦٫٤٠١ لتر/);
        assert.match(await page.textContent('#wh-root .wh-rep-kinds'), /خامة سادة.*قطعة، [٠-٩٫]+ متر.*مستلزمات إنتاج.*٦٫٤٠١ لتر/); // (by kind: the canvas with the blanks, the ink a supply)
      } else {
        assert.match(qtyCell, /^[0-9,.]+ pieces · [\d.]+ metres · 6\.401 litres$/, qtyCell);
        assert.match(all, /pieces · [\d.]+ metres · 6\.401 litres/);
        assert.match(await page.textContent('#wh-root .wh-rep-kinds'), /pieces · [\d.]+ metres.*6\.401 litres/);
      }
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    });
  }
}

test('#212 the count sheet on a phone: small tags next to the name; nothing sideways (Arabic and English)', async () => {
  for (const lang of ['ar', 'en']) {
    const { ctx, page } = await open({ width: 360, lang });
    await report(page, 'sheet');
    await inside(page, `sheet ${lang}`);
    const t = await tags(page);
    assert.ok(t.length >= 40, `${t.length} tags`);
    assert.deepStrictEqual(t.filter(([, h]) => h > 26), [], 'tags stay small');
    // (Next to the name: the tag's middle within the name's lines.)
    const ink = await page.$$eval('#wh-root .wh-rep-body table.wt tbody tr', (trs, name) => {
      const tr = trs.find((x) => x.textContent.includes(name));
      const b = tr.querySelector('b').getBoundingClientRect();
      const tg = tr.querySelector('.tg').getBoundingClientRect();
      return [b.top, b.bottom, (tg.top + tg.bottom) / 2];
    }, LONG_INK);
    assert.ok(ink[2] >= ink[0] && ink[2] <= ink[1] + 20, `the tag by the long name: ${ink}`);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});

test('#218 the workshops\' losses: pieces and metres in rows of their own; #213 who on every line of an item\'s moves', async () => {
  for (const lang of ['ar', 'en']) {
    const { ctx, page } = await open({ width: 1366, lang });
    await report(page, 'ws');
    const rows = await page.$$eval('#wh-root .wh-rep-body table.wt tbody tr', (trs) => trs.map((tr) => [...tr.children].map((td) => td.textContent.trim())));
    assert.strictEqual(rows.length, 2, JSON.stringify(rows));
    const metres = rows.find((r) => (lang === 'ar' ? /متر/ : /Metre/).test(r[0]));
    const pieces = rows.find((r) => r !== metres);
    assert.ok(metres && pieces, JSON.stringify(rows));
    assert.deepStrictEqual(pieces.slice(1, 6), lang === 'ar' ? ['١', '١', '٠', '٠', '٠'] : ['1', '1', '0', '0', '0']);
    assert.deepStrictEqual(metres.slice(1, 6), lang === 'ar' ? ['٤', '٣', '٠', '٠٫٥', '٠'] : ['4', '3', '0', '0.5', '0']);
    // #213: the T-shirt's moves: who on every line (the first count's 42, the receipt), Management here.
    await report(page, 'moves');
    await page.selectOption('#wh-root [data-wh-rep-mid]', ids.tee.id);
    await page.waitForFunction((id) => document.querySelector('#wh-root [data-wh-rep-mid]').value === id && document.querySelector('#wh-root [data-wh-rep-card="moves"] table.wt'), ids.tee.id);
    const moves = await page.$$eval('#wh-root .wh-rep-body table.wt tbody tr', (trs) => trs.map((tr) => [...tr.children].map((td) => td.textContent.trim())));
    assert.ok(moves.length >= ids.tee.lines.length + 1, `${moves.length} moves`);
    const noWho = moves.filter((r) => r[3] === '—');
    assert.deepStrictEqual(noWho, [], 'who on every line');
    assert.ok(moves.every((r) => r[3] === (lang === 'ar' ? 'الإدارة' : 'Management')), JSON.stringify(moves.map((r) => r[3])));
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});
