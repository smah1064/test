'use strict';

// The customer's order page and the production job card on a phone (QA #165, #169, #171, #173):
// - #165: a 32-page booklet, 2 copies, bound on the left: its quantity line «٣٢ صفحة × نسخة واحدة · من الشمال (إنجليزي) ×٢»
//   could not wrap and the order page scrolled sideways (402 px at 360). Now it wraps in its column, the «×٢» with it.
// - #169: the job card's «القطع المطلوبة» table was 511 px in a 298 px box (the «×٢», «العدد» and the total cut off);
//   an English names list's «100 cards ×100» 330 px. Now the table fits its box.
// - #171: «انسخ» / "Copy" beside the amount (a plain number), the Vodafone Cash number and the InstaPay address; «اتنسخ ✓»
//   for two seconds; refused copying selects the value; 44 px buttons; after a part payment, the amount left.
// - #173: the transfer's screenshot, once chosen, survives a language switch (its name shown, «بعتّ التحويل» ready).
// ORDER_SHOTS=<dir> saves screenshots there.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { getProduct } = require('../../src/products');

const SHOTS = process.env.ORDER_SHOTS;
let srv;
let browser;
let token;
const S = { designs: {} };
const post = (u, b, h = {}) => fetch(srv.base + u, { method: 'POST', headers: { 'Content-Type': 'application/json', ...h }, body: JSON.stringify(b) });
const asOwner = async (u, method, body) => {
  const r = await fetch(srv.base + u, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
  assert.ok(r.ok, `${method} ${u}: ${r.status} ${await r.clone().text()}`);
  return r.json();
};
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 40, g: 90, b: 160, alpha: 1 } } }).png().toBuffer();

async function design(body, merge) {
  const r = await (await post('/api/designs', body)).json();
  assert.ok(r.files, JSON.stringify(r));
  const pic = merge ? await art(merge.box.w, merge.box.h) : null;
  for (const name of r.files) {
    let file;
    if (name.endsWith('.svg')) file = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>');
    else if (name.endsWith('-merge.bin')) file = Buffer.concat(merge.rows.map(() => pic));
    else if (name.includes('print') || name.includes('merge-base')) file = await art(body.productId === 'mug' ? 2590 : body.productId === 'bizcards' ? 1098 : body.productId === 'tshirt' ? 3600 : 1520, body.productId === 'mug' ? 1049 : body.productId === 'bizcards' ? 648 : body.productId === 'tshirt' ? 4200 : 2140);
    else file = await art(60, 72);
    await fetch(`${srv.base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: file });
  }
  const done = await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  assert.strictEqual(done.status, 200, await done.clone().text());
  S.designs[r.id] = await done.json();
  return r.id;
}
async function order(ids, extra = {}) {
  const q = await (await post('/api/cart/quote', { designIds: ids })).json();
  const approvals = {};
  for (const id of ids) approvals[id] = { proofHash: (await (await fetch(`${srv.base}/api/designs/${id}/proof`)).json()).proofHash };
  const r = await post('/api/orders', { customer: { name: 'منى علي', phone: '01012345678', governorate: 'cairo', city: 'مدينة نصر', address: '3 شارع 9' }, designIds: ids, expectedTotal: q.total, approvals, ...extra });
  assert.strictEqual(r.status, 201, await r.clone().text());
  return r.json();
}
const bookletBody = () => {
  const p = getProduct('booklets');
  const sides = Object.fromEntries(p.sides.map((s) => [s.id, { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } }]));
  return { productId: 'booklets', color: 'matte', size: '32-1', sides, options: { binding: 'left' }, quantities: [{ color: 'matte', size: '32-1', qty: 2 }] };
};
const mugBody = () => ({ productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } });

test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  // Paid by transfer, waiting for it: the booklet of #165 and a mug.
  S.booklet = await design(bookletBody());
  S.pay = await order([S.booklet, await design(mugBody())], { payWith: 'transfer' });
  // A mug, part paid: "send the rest".
  S.part = await order([await design(mugBody())], { payWith: 'transfer' });
  S.partPaid = 50;
  await asOwner(`/api/admin/orders/${S.part.id}/payments`, 'POST', { amount: S.partPaid });
  // In production (paid): the booklet's job card (#169) ...
  S.job = await order([await design(bookletBody())]);
  await asOwner(`/api/admin/items/${S.job.items[0].id}`, 'PATCH', { status: 'queued' });
  // ... and a names list of 100 business cards (#169's comment): «100 cards ×100».
  const rows = Array.from({ length: 100 }, (_, k) => [`Name ${k + 1}`]);
  const box = { x: 100, y: 200, w: 70, h: 15 };
  const names = await design({ productId: 'bizcards', color: 'matte', size: '100', sides: { front: { editor: { objects: [{ type: 'i-text', text: '{Name}' }] } } }, merge: { columns: ['Name'], rows, sides: { front: { box } } } }, { rows, box });
  S.names = await order([names]);
  await asOwner(`/api/admin/items/${S.names.items[0].id}/review`, 'POST', { action: 'approve' });
  // ... and a T-shirt in black and white, 10 size lines (#177: «Blac/k», «Colou/r» on a phone).
  const tee = getProduct('tshirt');
  const teeSizes = tee.sizes.map((z) => z.id).slice(0, 5);
  const teeLines = ['black', 'white'].flatMap((c) => teeSizes.map((z, k) => ({ color: c, size: z, qty: k + 3 })));
  S.tee = await order([await design({ productId: 'tshirt', color: 'black', size: teeSizes[0], sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } }, quantities: teeLines })]);
  await asOwner(`/api/admin/items/${S.tee.items[0].id}/review`, 'POST', { action: 'approve' });
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function phone(lang, width, { clipboard = true, refuse = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 800 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  if (clipboard) await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: srv.base });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  // Copying refused (an old browser, a page without permission).
  if (refuse) await ctx.addInitScript(() => { if (navigator.clipboard) navigator.clipboard.writeText = () => Promise.reject(new DOMException('refused', 'NotAllowedError')); });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('dialog', (d) => { page.errors.push(`a browser box: ${d.message()}`); d.dismiss().catch(() => {}); });
  return { ctx, page };
}
async function shot(page, name) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true });
}
async function openOrder(page, o) {
  await page.goto(`${srv.base}/order?id=${o.id}&k=${o.key}`);
  await page.waitForSelector('.pay-state .pm-to');
}

for (const lang of ['ar', 'en']) {
  for (const width of [360, 390]) {
    test(`the order page, ${lang} ${width} px: a booklet's long quantity line wraps in its card, no sideways scroll (#165)`, { timeout: 90000 }, async () => {
      const { ctx, page } = await phone(lang, width);
      try {
        await openOrder(page, S.pay);
        await page.waitForSelector('.cart-item .qty-break .qty-size');
        await shot(page, `order-${lang}-${width}`);
        const seen = await page.evaluate(() => {
          const out = [];
          for (const el of document.querySelectorAll('.qty-break .qty-size, .qty-break .qty-x, .pm-to-line, .pm-to-line > *')) {
            const card = el.closest('.cart-item, .pay-state').getBoundingClientRect();
            const r = el.getBoundingClientRect();
            if (r.left < card.left - 1 || r.right > card.right + 1) out.push(`${el.className}: ${Math.round(r.left)}–${Math.round(r.right)} in ${Math.round(card.left)}–${Math.round(card.right)}`);
          }
          const size = [...document.querySelectorAll('.qty-break .qty-size')].find((s) => /32|٣٢/.test(s.textContent));
          const label = size && size.querySelector('bdi').getClientRects();
          const x = size && size.querySelector('.qty-x').getBoundingClientRect();
          const lastLine = label && label[label.length - 1];
          return {
            out,
            sideways: document.documentElement.scrollWidth - innerWidth,
            text: size ? size.textContent : '',
            // The «×٢» on the line of the label's last word.
            xWithLast: Boolean(lastLine && Math.abs((x.top + x.bottom) / 2 - (lastLine.top + lastLine.bottom) / 2) < 6),
          };
        });
        const where = `${lang} ${width}: ${JSON.stringify(seen)}`;
        assert.deepStrictEqual(seen.out, [], where);
        assert.ok(seen.sideways <= 0, `no sideways scroll, ${where}`);
        // (#276: a pack's count in words after its label, never glued on as «…(إنجليزي)×٢».)
        assert.match(seen.text, lang === 'ar' ? /من الشمال \(إنجليزي\)، نسختين$/ : /On the left \(English\) · 2 copies$/, where);
        assert.ok(seen.xWithLast, `«×٢» stays with the last word, ${where}`);
        assert.deepStrictEqual(page.errors, []);
      } finally {
        await ctx.close();
      }
    });
  }
}

for (const lang of ['ar', 'en']) {
  test(`the cart, ${lang} 360 px: the booklet's long size chip wraps in its card (#165)`, { timeout: 90000 }, async () => {
    const { ctx, page } = await phone(lang, 360);
    try {
      // (The cart lists the sizes once there are two lines: a matte and a glossy cover.)
      const d = S.designs[await design({ ...bookletBody(), quantities: [{ color: 'matte', size: '32-1', qty: 2 }, { color: 'gloss', size: '32-1', qty: 1 }] })];
      const entry = { designId: d.id, productId: d.productId, productName: d.productName, colorName: d.color.name, sizeLabel: d.size.label, sides: d.sides.map((x) => x.name), price: d.price, quantities: d.quantities, options: d.options, previewUrl: d.previewUrl, addedAt: new Date().toISOString() };
      await page.goto(`${srv.base}/cart`);
      await page.evaluate((list) => POD.setCart(list), [entry]);
      await page.reload();
      await page.waitForSelector('.cart-item .qty-line .qty-chip');
      await shot(page, `cart-${lang}`);
      const seen = await page.evaluate(() => {
        const chip = [...document.querySelectorAll('.cart-item .qty-line .qty-chip')].find((c) => /32|٣٢/.test(c.textContent));
        const card = chip.closest('.cart-item').getBoundingClientRect();
        const r = chip.getBoundingClientRect();
        return { chip: [Math.round(r.left), Math.round(r.right)], card: [Math.round(card.left), Math.round(card.right)], text: chip.textContent, sideways: document.documentElement.scrollWidth - innerWidth };
      });
      const where = `${lang}: ${JSON.stringify(seen)}`;
      assert.ok(seen.chip[0] >= seen.card[0] - 1 && seen.chip[1] <= seen.card[1] + 1, where);
      assert.ok(seen.sideways <= 0, where);
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  });
}

for (const [lang, width] of [['ar', 360], ['en', 360], ['ar', 1366], ['en', 1366], ['en', 1024]]) {
  test(`the job card, ${lang} ${width} px: «القطع المطلوبة» fits its box, words whole, «×٢», the count column and the total in view (#169, #177)`, { timeout: 150000 }, async () => {
    const { ctx, page } = width < 800 ? await phone(lang, width) : await (async () => {
      const c = await browser.newContext({ viewport: { width, height: 900 } });
      await c.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
      const pg = await c.newPage();
      pg.errors = [];
      pg.on('pageerror', (e) => pg.errors.push(String(e)));
      return { ctx: c, page: pg };
    })();
    try {
      await page.goto(`${srv.base}/admin`);
      await page.fill('#password', 'secret');
      await page.click('#login button[type=submit]');
      await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
      await goTab(page, 'queue');
      const N = (n) => (lang === 'ar' ? String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]) : String(n));
      for (const [o, name, count, chips] of [[S.job, 'booklet', N(2), [`×${N(2)}`]], [S.names, 'names', N(100), [`×${N(100)}`]], [S.tee, 'tee', N(50), [3, 4, 5, 6, 7, 3, 4, 5, 6, 7].map((n) => `×${N(n)}`)]]) {
        const item = o.items[0].id;
        await page.click(`[data-job-row="${item}"] [data-toggle-item]`);
        await page.waitForSelector(`[data-job-row="${item}"].is-open`, { state: 'attached' });
        await page.waitForSelector('#na-panel .qty-prod table');
        await shot(page, `job-${name}-${lang}`);
        if (SHOTS) await page.locator('#na-panel .qty-prod').screenshot({ path: path.join(SHOTS, `job-${name}-${lang}-table.png`) });
        const seen = await page.evaluate(() => {
          const box = document.querySelector('#na-panel .qty-prod');
          const b = box.getBoundingClientRect();
          const out = [];
          for (const el of box.querySelectorAll('th, td, .qty-size, .qty-size > *')) {
            const r = el.getBoundingClientRect();
            if (r.width && (r.left < b.left - 1 || r.right > b.right + 1)) out.push(`${el.tagName.toLowerCase()}.${el.className}«${el.textContent.trim().slice(0, 20)}»: ${Math.round(r.left)}–${Math.round(r.right)} in ${Math.round(b.left)}–${Math.round(b.right)}`);
          }
          // A word broken over two lines («Blac / k», «(إنجلي / زي)»): its own range has more than one line box (#177).
          const broken = [];
          const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
          for (let n = walk.nextNode(); n; n = walk.nextNode()) {
            const re = /\S+/g;
            for (let m = re.exec(n.data); m; m = re.exec(n.data)) {
              const r = document.createRange();
              r.setStart(n, m.index);
              r.setEnd(n, m.index + m[0].length);
              const tops = new Set([...r.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top)));
              if (tops.size > 1) broken.push(m[0]);
            }
          }
          return { out, broken, table: Math.round(box.querySelector('table').getBoundingClientRect().width), box: Math.round(b.width), chips: [...box.querySelectorAll('.qty-size b')].map((x) => x.textContent), total: box.querySelector('tfoot .qty-n').textContent.trim(), sideways: document.documentElement.scrollWidth - innerWidth };
        });
        const where = `${name} ${lang}: ${JSON.stringify(seen)}`;
        assert.deepStrictEqual(seen.out, [], where);
        assert.ok(seen.table <= seen.box, where);
        assert.deepStrictEqual(seen.broken, [], `words broken in half, ${where}`);
        assert.deepStrictEqual(seen.chips, chips, where);
        assert.strictEqual(seen.total, count, where);
        assert.ok(seen.sideways <= 0, where);
        await page.keyboard.press('Escape');
        await page.waitForSelector(`[data-job-row="${item}"].is-open`, { state: 'detached' });
      }
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  });
}

for (const [lang, width] of [['ar', 360], ['en', 360], ['en', 1366]]) {
  test(`«انسخ» in the payment box, ${lang} ${width} px: the plain amount, the number and the address are copied, «اتنسخ ✓» (#171)`, { timeout: 90000 }, async () => {
    const { ctx, page } = await phone(lang, width);
    try {
      await openOrder(page, S.pay);
      const lines = await page.$$eval('.pay-state .pm-to-line', (ls) => ls.map((l) => {
        const b = l.querySelector('[data-pay-copy]').getBoundingClientRect();
        return { k: l.querySelector('.pm-to-k').textContent, v: l.querySelector('.pm-to-v').textContent, h: Math.round(b.height), btn: l.querySelector('[data-pay-copy]').textContent };
      }));
      const amount = String(S.pay.payment ? S.pay.payment.amount : S.pay.total);
      assert.deepStrictEqual(lines.map((l) => l.v), [String(S.pay.total), '01012345678', 'shop@instapay'], JSON.stringify(lines));
      assert.deepStrictEqual(lines.map((l) => l.k), lang === 'ar' ? ['المبلغ', 'فودافون كاش', 'إنستاباي'] : ['Amount', 'Vodafone Cash', 'InstaPay']);
      assert.ok(lines.every((l) => l.h >= 44 && l.btn === (lang === 'ar' ? 'انسخ' : 'Copy')), JSON.stringify(lines));
      // (#301: the InstaPay address on one line, never cut inside a word; on a phone it has the whole width.)
      const vh = await page.$$eval('.pay-state .pm-to-v', (vs) => vs.map((v) => { const r = v.getBoundingClientRect(); return { h: r.height, lh: parseFloat(getComputedStyle(v).lineHeight) }; }));
      assert.ok(vh.every((x) => x.h < x.lh * 1.5), JSON.stringify(vh));
      assert.strictEqual(await page.$$eval('.pay-state .pm-to-line .pm-to-v', (vs) => getComputedStyle(vs[vs.length - 1]).overflowWrap), 'break-word');
      assert.ok(/^\d+(\.\d+)?$/.test(amount), amount);
      for (const [k, want] of [[0, String(S.pay.total)], [1, '01012345678'], [2, 'shop@instapay']]) {
        const btn = page.locator('.pay-state [data-pay-copy]').nth(k);
        await btn.click();
        await page.waitForFunction((i) => document.querySelectorAll('.pay-state [data-pay-copy]')[i].classList.contains('is-copied'), k);
        assert.strictEqual(await page.evaluate(() => navigator.clipboard.readText()), want);
        assert.strictEqual((await btn.textContent()).trim(), lang === 'ar' ? 'اتنسخ ✓' : 'Copied ✓');
        await page.waitForFunction(() => (document.querySelector('.pay-state [data-pay-copied][role="status"]') || {}).textContent === (document.documentElement.lang === 'ar' ? 'اتنسخ ✓' : 'Copied ✓'));
        // Green (after the button's .15 s transition).
        await page.waitForFunction((i) => getComputedStyle(document.querySelectorAll('.pay-state [data-pay-copy]')[i]).backgroundColor === 'rgb(21, 128, 61)', k, { timeout: 1500 });
      }
      await shot(page, `copy-${lang}-${width}`);
      // About two seconds later: back to «انسخ».
      await page.waitForFunction(() => [...document.querySelectorAll('.pay-state [data-pay-copy]')].every((b) => !b.classList.contains('is-copied')), null, { timeout: 4000 });
      assert.strictEqual((await page.locator('.pay-state [data-pay-copy]').nth(2).textContent()).trim(), lang === 'ar' ? 'انسخ' : 'Copy');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, 'no sideways scroll');
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  });
}

test('«انسخ» after a part payment copies the amount left; copying refused selects the value, no error (#171)', { timeout: 90000 }, async () => {
  const { ctx, page } = await phone('ar', 360);
  try {
    await openOrder(page, S.part);
    const left = String(Math.round((S.part.total - S.partPaid) * 100) / 100);
    assert.strictEqual((await page.textContent('.pay-state .pm-to-line .pm-to-k')).trim(), 'المبلغ الباقي');
    await page.locator('.pay-state [data-pay-copy]').first().click();
    await page.waitForFunction(() => document.querySelector('.pay-state [data-pay-copy]').classList.contains('is-copied'));
    assert.strictEqual(await page.evaluate(() => navigator.clipboard.readText()), left);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
  const refused = await phone('en', 360, { refuse: true });
  try {
    await openOrder(refused.page, S.pay);
    const btn = refused.page.locator('.pay-state [data-pay-copy]').nth(1);
    await btn.click();
    await refused.page.waitForFunction(() => String(getSelection()) === '01012345678', null, { timeout: 4000 });
    assert.strictEqual((await btn.textContent()).trim(), 'Copy');
    assert.strictEqual(await btn.evaluate((b) => b.classList.contains('is-copied')), false);
    assert.strictEqual(await refused.page.locator('.toast, [role="alert"]:visible').count(), 0, 'no error shows');
    assert.deepStrictEqual(refused.page.errors, []);
  } finally {
    await refused.ctx.close();
  }
});

test('the transfer\'s screenshot, once chosen, survives a language switch: its name shows, «بعتّ التحويل» stays ready, and it sends (#173)', { timeout: 90000 }, async () => {
  const o = await order([await design(mugBody())], { payWith: 'transfer' });
  const { ctx, page } = await phone('ar', 360);
  try {
    await openOrder(page, o);
    assert.strictEqual(await page.isDisabled('[data-pay-send]'), true);
    await page.setInputFiles('#pay-shot', { name: 'transfer.png', mimeType: 'image/png', buffer: await art(300, 500) });
    assert.strictEqual((await page.textContent('#pay-picked')).trim(), 'transfer.png');
    assert.strictEqual(await page.isDisabled('[data-pay-send]'), false);
    for (const [want, sent] of [['en', 'I have sent it'], ['ar', 'بعتّ التحويل']]) {
      await page.click('[data-lang-toggle]');
      await page.waitForFunction((l) => document.documentElement.lang === l, want);
      await page.waitForFunction((s) => (document.querySelector('[data-pay-send]') || {}).textContent === s, sent);
      assert.strictEqual((await page.textContent('#pay-picked')).trim(), 'transfer.png', `${want}: the name still shows`);
      assert.strictEqual(await page.isDisabled('[data-pay-send]'), false, `${want}: «بعتّ التحويل» ready`);
    }
    await page.click('[data-pay-send]');
    await page.waitForFunction(() => /بنراجع الدفع بتاعك/.test((document.querySelector('.pay-state h3') || {}).textContent || ''));
    const now = await (await fetch(`${srv.base}/api/orders/${o.id}`, { headers: { 'x-order-key': o.key } })).json();
    assert.strictEqual(now.payment.status, 'checking', JSON.stringify(now.payment));
    assert.strictEqual(now.payment.proofs, 1);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('#156: in the real dashboard, the send panel for a black-and-white DTG T-shirt ticks the card\'s transparent PNG and the white underbase', { timeout: 120000 }, async () => {
  // (The send panel lists the files once there is a printer to send to.)
  await asOwner('/api/admin/houses', 'POST', { name: 'مطبعة الشمس', whatsapp: '010 2345 6789', prefer: 'whatsapp' });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  try {
    await page.goto(`${srv.base}/admin`);
    await page.fill('#password', 'secret');
    await page.click('#login button[type=submit]');
    await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
    await goTab(page, 'queue');
    const item = S.tee.items[0].id;
    await page.click(`[data-job-row="${item}"] [data-toggle-item]`);
    await page.waitForSelector('#na-panel [data-send-toggle]');
    await page.click('#na-panel [data-send-toggle]');
    await page.waitForSelector('#na-panel [data-send-format]', { state: 'attached' });
    const ticked = await page.$$eval('#na-panel [data-send-format]', (els) => els.filter((e) => e.checked).map((e) => e.value).sort());
    assert.deepStrictEqual(ticked, ['dtg-white', 'png', 'preview-pdf'], JSON.stringify(ticked));
    assert.deepStrictEqual(errors, []);
  } finally {
    await ctx.close();
  }
});
