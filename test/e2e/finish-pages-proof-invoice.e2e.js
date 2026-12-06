'use strict';

// #340 (the approved build file, parts 6, 7 and 8): the proof's text and the invoice for designs with finishes, in the browser.
// The server starts with `finishes: true` (off in production). Guards:
//  - /proof of a letterhead of 1,000 with five finishes (Arabic on a 360 px touch phone, English at 390 px): the row «التشطيبات»
//    lists all five, none folded, no button; the guide line; no lamination row; «موافق، اطبعوه» with no tick says
//    `proofPage.needOk` (focus on the first box), with the first tick only `fin.p.needOk` (focus on the second); with both the page
//    sends `finishes: true` and the server records the approval; the server refuses an approval without it (`finishApprove`);
//    nothing sideways, no page errors;
//  - /proof of a folder on the black card (3D raised gloss, matte lamination): «تشطيبات على كارت أسود», its note, «السلوفان: مط (داخل
//    في السعر)», the made words («اللي هيتنفذ», «موافق، نفّذوه»);
//  - the invoice of an order with a letterhead (five finishes, 5,700), a black folder (21,400) and a letterhead of 500 + 500 with flat
//    gloss: each item's sub-rows add up to its bold total; every finish has its own row, none folded; the several-packs item has its
//    pack rows, then «التشطيبات», then the finish; the black folder has no sides text; at 360 px (Arabic) and 390 px (English) each
//    finish's name and amount are on one line, the name never under the amount, and nothing scrolls sideways.
// Sample prices (src/finishes.js, src/products.js): letterhead 1,000 = 1,500; flat gloss 600, 3D raised gloss 900, raised foil 1,100,
// hot foil 800 each colour; folder 1,000 = 12,000, black card + 2,000, hot foil 2,400 each colour, 3D raised gloss 2,600.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');

const CUSTOMER = { name: 'Laila Samir', phone: '01055556666', governorate: 'cairo', city: 'Maadi', address: '3 Street 9' };
const SIDE = { editor: { objects: [{ type: 'i-text', text: 'Sara' }] } };
const BLACK_SIDE = { ink: false, editor: { objects: [{ type: 'i-text', text: 'Sara', finish: 'hotfoil-gold', finishOnly: true }] } };
const layers = (passes) => Object.fromEntries(passes.map((p) => [`fin-${p}-front`, { parts: 1 }]));
const FIVE = ['spotuv', 'raisedgloss', 'raisedfoil-gold', 'hotfoil-gold', 'hotfoil-white'];
const LETTERHEAD = { productId: 'letterhead', color: 'white', size: '1000', sides: { front: SIDE, ...layers(FIVE) } };
const BLACK = ['hotfoil-gold', 'hotfoil-white', 'raisedgloss'];
const BLACK_FOLDER = { productId: 'folders', color: 'blackcard', size: '1000', options: { lamination: 'matte' }, sides: { front: BLACK_SIDE, ...layers(BLACK) } };
const TWO_PACKS = { productId: 'letterhead', color: 'white', size: '500', quantities: [{ color: 'white', size: '500', qty: 1 }, { color: 'cream', size: '500', qty: 1 }], sides: { front: SIDE, ...layers(['spotuv']) } };
const block = (w, h, c) => sharp({ create: { width: w, height: h, channels: 4, background: c } }).png().toBuffer();

async function boot(extra) {
  const srv = await startServer(extra);
  const json = (url, method, body, headers = {}) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  const login = await (await json('/api/admin/login', 'POST', { password: 'secret' })).json();
  const admin = (url, body) => json(url, 'POST', body, { Authorization: `Bearer ${login.token}` });
  return { srv, json, admin };
}

/** A finished design through the API (each finish mask: the top half of the print page black). */
async function makeDesign(base, body) {
  const post = (url, b) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  const r = await post('/api/designs', body);
  assert.strictEqual(r.status, 201, await r.clone().text());
  const created = await r.json();
  const prod = (await (await fetch(`${base}/api/products`)).json()).products.find((p) => p.id === body.productId);
  for (const name of created.files) {
    let data;
    if (name.startsWith('fin-')) {
      const sd = prod.sides.find((s) => s.id === /^fin-.+-([a-z0-9]+)-print\.png$/.exec(name)[1]);
      const bleed = sd.bleedIn || 0;
      const wIn = sd.printWidthIn || sd.printWidthCm / 2.54;
      const w = Math.round((wIn + 2 * bleed) * 100);
      const h = Math.round(((wIn * sd.printArea.h) / sd.printArea.w + 2 * bleed) * 100);
      data = await sharp({ create: { width: w, height: h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
        .composite([{ input: await block(w, Math.round(h / 2), { r: 0, g: 0, b: 0, alpha: 1 }), left: 0, top: 0 }]).png().toBuffer();
    } else if (name.endsWith('.svg')) data = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>');
    else data = await block(name.includes('print') ? 1200 : 60, name.includes('print') ? 800 : 40, '#cc3333');
    const put = await fetch(`${base}/api/designs/${created.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': created.uploadToken }, body: data });
    assert.strictEqual(put.status, 204, name);
  }
  const done = await fetch(`${base}/api/designs/${created.id}/complete`, { method: 'POST', headers: { 'x-upload-token': created.uploadToken } });
  assert.strictEqual(done.status, 200, await done.clone().text());
  return done.json();
}

/** An order of these designs. Returns the placed order ({ id, key, items }). */
async function placeOrder(env, designs) {
  const ids = designs.map((d) => d.id);
  const q = await (await env.json('/api/cart/quote', 'POST', { designIds: ids })).json();
  const placed = await env.json('/api/orders', 'POST', { customer: CUSTOMER, designIds: ids, expectedTotal: q.total });
  assert.strictEqual(placed.status, 201, await placed.clone().text());
  return placed.json();
}

/** An ordered design whose proof the shop has sent (reopened, then approved from Review): { token, order }. */
async function sentProof(env, body) {
  const design = await makeDesign(env.srv.base, body);
  const order = await placeOrder(env, [design]);
  const item = order.items[0];
  const status = async () => (await (await env.json(`/api/orders/${order.id}`, 'GET', undefined, { 'x-order-key': order.key })).json()).items[0];
  if ((await status()).status === 'queued') {
    const re = await env.admin(`/api/admin/items/${item.id}/review`, { action: 'reopen', note: 'check the finishes' });
    assert.strictEqual(re.status, 200, await re.clone().text());
  }
  const ap = await env.admin(`/api/admin/items/${item.id}/review`, { action: 'approve' });
  assert.strictEqual(ap.status, 200, await ap.clone().text());
  const now = await status();
  assert.strictEqual(now.status, 'awaiting_approval');
  return { token: new URL(now.proofUrl, env.srv.base).searchParams.get('t'), order };
}

/** Arabic on a 360 px touch phone, or English on a 390 px phone. */
async function context(browser, lang) {
  const { devices } = loadPlaywright();
  const ctx = lang === 'ar'
    ? await browser.newContext({ ...devices['Pixel 7'], viewport: { width: 360, height: 780 }, deviceScaleFactor: 1 })
    : await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  return ctx;
}
async function newPage(ctx) {
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  return page;
}
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const specRows = (page) => page.locator('.proof-spec > div').evaluateAll((els) => els.map((e) => [e.querySelector('dt').textContent, e.querySelector('dd').textContent.trim()]));

const WORDS = {
  ar: { fin: 'التشطيبات', names: ['لمعة مسطّحة', 'لمعة بارزة 3D', 'فويل بارز ذهبي', 'بصمة فويل ذهبي', 'بصمة فويل أبيض'], note: /^المعاينة للتوضيح، مش نسخة طبق الأصل/, lam: 'السلوفان' },
  en: { fin: 'Finishes', names: ['Flat gloss', '3D raised gloss', 'Raised foil, gold', 'Hot foil, gold', 'Hot foil, white'], note: /^The preview is a guide, not an exact replica/, lam: 'Lamination' },
};

for (const lang of ['ar', 'en']) {
  test(`/proof (${lang === 'ar' ? 'Arabic, 360 px touch' : 'English, 390 px'}): five finishes listed unfolded, the guide line, the second tick sends finishes: true`, { timeout: 240000 }, async () => {
    const { chromium } = loadPlaywright();
    const env = await boot({ finishes: true, requireApproval: false });
    const browser = await chromium.launch();
    const w = WORDS[lang];
    try {
      const sent = await sentProof(env, LETTERHEAD);
      // The server refuses an approval without the second tick (the proof link's own route).
      const proofData = await (await env.json(`/api/proofs/${sent.token}`, 'GET', undefined, { 'x-order-key': sent.order.key })).json();
      const bare = await env.json(`/api/proofs/${sent.token}`, 'POST', { decision: 'approve', proofHash: proofData.proof.proofHash }, { 'x-order-key': sent.order.key });
      assert.strictEqual(bare.status, 400);
      assert.strictEqual((await bare.json()).code, 'finishApprove');

      const ctx = await context(browser, lang);
      const page = await newPage(ctx);
      await page.goto(`${env.srv.base}/proof?t=${sent.token}`);
      await page.waitForSelector('[data-proof-finishes]');
      // The row: across the full width of the summary, all five, one line each, none hidden, no fold button.
      assert.strictEqual(await page.locator('[data-proof-finishes] dt').textContent(), w.fin);
      assert.deepStrictEqual(await page.locator('[data-proof-finishes] .fin-name').allTextContents(), w.names);
      assert.strictEqual(await page.locator('[data-proof-finishes] .fin-line:visible').count(), 5);
      assert.strictEqual(await page.locator('[data-fin-more], [data-fin-extra]').count(), 0, 'never folded');
      const wide = await page.evaluate(() => { const r = document.querySelector('[data-proof-finishes]').getBoundingClientRect(); const s = document.querySelector('.proof-spec').getBoundingClientRect(); return Math.abs(r.width - s.width) < 2; });
      assert.ok(wide, 'the row spans the summary');
      assert.match(await page.locator('[data-proof-fin-note]').textContent(), w.note);
      assert.ok(!(await specRows(page)).some(([k]) => k === w.lam), 'no lamination row on a letterhead');

      // The two ticks: none, then the first only, then both.
      await page.click('[data-act="approve"]');
      assert.strictEqual(await page.textContent('#form-err'), await page.evaluate(() => POD.t('proofPage.needOk')));
      assert.strictEqual(await page.evaluate(() => document.activeElement.id), 'ok');
      await page.check('#ok');
      await page.click('[data-act="approve"]');
      assert.strictEqual(await page.textContent('#form-err'), await page.evaluate(() => POD.t('fin.p.needOk')));
      assert.strictEqual(await page.evaluate(() => document.activeElement.id), 'ok2', 'focus on the second box');
      await page.check('#ok2');
      assert.strictEqual(await page.textContent('#form-err'), '');
      assert.ok((await sideways(page)) <= 0, 'no sideways scroll');
      const req = page.waitForRequest((r) => r.url().includes('/api/proofs/') && r.method() === 'POST');
      await page.click('[data-act="approve"]');
      const body = JSON.parse((await req).postData());
      assert.strictEqual(body.finishes, true, 'the second tick is sent');
      assert.strictEqual(body.decision, 'approve');
      await page.waitForSelector('.proof-done.approved');
      const after = await (await env.json(`/api/orders/${sent.order.id}`, 'GET', undefined, { 'x-order-key': sent.order.key })).json();
      assert.ok(after.items[0].approval, 'the server recorded the approval');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    } finally {
      await browser.close();
      await env.srv.close();
    }
  });
}

test('/proof of a black folder (Arabic, 360 px): «تشطيبات على كارت أسود», its note, the lamination included, the made words', { timeout: 240000 }, async () => {
  const { chromium } = loadPlaywright();
  const env = await boot({ finishes: true, requireApproval: false });
  const browser = await chromium.launch();
  try {
    const sent = await sentProof(env, BLACK_FOLDER);
    const ctx = await context(browser, 'ar');
    const page = await newPage(ctx);
    await page.goto(`${env.srv.base}/proof?t=${sent.token}`);
    await page.waitForSelector('[data-proof-finishes]');
    const rows = await specRows(page);
    assert.ok(rows.some(([k, v]) => k === 'طريقة التنفيذ' && v === 'تشطيبات على كارت أسود'), JSON.stringify(rows));
    assert.ok(!rows.some(([k]) => k === 'طريقة الطباعة'), 'no printing row');
    assert.ok(rows.some(([k, v]) => k === 'السلوفان' && v === 'مط (داخل في السعر)'), JSON.stringify(rows));
    assert.deepStrictEqual(await page.locator('[data-proof-finishes] .fin-name').allTextContents(), ['لمعة بارزة 3D', 'بصمة فويل ذهبي', 'بصمة فويل أبيض']);
    assert.strictEqual(await page.locator('[data-proof-black-note]').textContent(), 'كارت أسود حقيقي. مفيش طباعة ألوان عليه: اللي شايفه فويل ولمعة.');
    const text = await page.locator('#content').innerText();
    assert.match(text, /اللي هيتنفذ/);
    assert.match(text, /موافق، نفّذوه/);
    assert.match(text, /القطعة بتتنفّذ من الملف ده بالظبط/);
    assert.doesNotMatch(text, /اللي هيتطبع|موافق، اطبعوه|ملف الطباعة|جاهز للطباعة/);
    assert.ok((await sideways(page)) <= 0, 'no sideways scroll');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally {
    await browser.close();
    await env.srv.close();
  }
});

/** Money on the page as a number (Arabic digits and separators too). */
const amountOf = (s) => {
  const m = /(-?)(\d[\d,]*(?:\.\d+)?)/.exec(String(s).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g, '.').replace(/[٬،]/g, ',').replace(/−/g, '-'));
  return m ? Number(m[1] + m[2].replace(/,/g, '')) : NaN;
};

for (const lang of ['ar', 'en']) {
  test(`invoice (${lang === 'ar' ? 'Arabic, 360 px touch' : 'English, 390 px'}): the item's sub-rows add up, every finish its own row, the black folder made`, { timeout: 240000 }, async () => {
    const { chromium } = loadPlaywright();
    const env = await boot({ finishes: true, requireApproval: false });
    const browser = await chromium.launch();
    const w = WORDS[lang];
    try {
      const designs = [];
      for (const body of [LETTERHEAD, BLACK_FOLDER, TWO_PACKS]) designs.push(await makeDesign(env.srv.base, body));
      const order = await placeOrder(env, designs);
      const ctx = await context(browser, lang);
      const page = await newPage(ctx);
      await page.goto(`${env.srv.base}/invoice?id=${order.id}&k=${order.key}`);
      await page.waitForSelector('#invoice');
      // Every row of the table, grouped by item: [head, ...sub-rows].
      const groups = await page.evaluate(() => {
        const out = [];
        for (const tr of document.querySelectorAll('.inv-table tbody tr')) {
          const cells = tr.querySelectorAll('td');
          const row = { sub: tr.classList.contains('inv-sub'), head: tr.hasAttribute('data-inv-finish-head'), finish: tr.getAttribute('data-inv-finish'), saving: tr.hasAttribute('data-inv-pack-saving'), text: cells[1].innerText.trim(), amount: cells[cells.length - 1].innerText.trim(), desc: tr.querySelector('.desc') ? tr.querySelector('.desc').innerText : null };
          if (!row.sub) out.push([row]); else out[out.length - 1].push(row);
        }
        return out;
      });
      assert.strictEqual(groups.length, 3, 'three items');
      const sum = (g) => g.slice(1).filter((r) => !r.head).reduce((n, r) => n + amountOf(r.amount), 0);
      const totals = groups.map((g) => amountOf(g[0].amount));
      assert.deepStrictEqual(totals.slice(0, 2), [5700, 21400], 'letterhead 1,500 + 4,200; black folder 12,000 + 2,000 + 7,400');
      for (const g of groups) assert.ok(Math.abs(sum(g) - amountOf(g[0].amount)) < 0.01, `the sub-rows add up: ${JSON.stringify(g)}`);
      // The letterhead: its head row in bold, then paper and pack (1,500), then the five finishes, none folded.
      assert.strictEqual(await page.locator('[data-inv-fin-item] .num strong').first().textContent(), groups[0][0].amount);
      assert.strictEqual(amountOf(groups[0][1].amount), 1500);
      assert.deepStrictEqual(groups[0].slice(2).map((r) => r.finish), FIVE);
      assert.deepStrictEqual(groups[0].slice(2).map((r) => r.text), w.names);
      assert.deepStrictEqual(groups[0].slice(2).map((r) => amountOf(r.amount)), [600, 900, 1100, 800, 800]);
      // The black folder: «كارت أسود، ١٠٠٠ فولدر…» with 14,000, then its three finishes; no sides text.
      assert.match(groups[1][1].text, lang === 'ar' ? /^كارت أسود، ١٠٠٠ فولدر/ : /^Black card · 1000 folders/);
      assert.strictEqual(amountOf(groups[1][1].amount), 14000);
      assert.deepStrictEqual(groups[1].slice(2).map((r) => r.finish), ['raisedgloss', 'hotfoil-gold', 'hotfoil-white']);
      assert.strictEqual(groups[1][0].desc, null, 'no sides text on the black card');
      assert.ok(groups[0][0].desc, 'the printed letterhead keeps its side');
      // 500 + 500: the pack rows first, then «التشطيبات», then flat gloss for 1,000 (600).
      const packs = groups[2];
      const headAt = packs.findIndex((r) => r.head);
      assert.ok(headAt > 1, 'the heading after the pack rows');
      assert.strictEqual(packs[headAt].text, w.fin);
      assert.deepStrictEqual(packs.slice(headAt + 1).map((r) => [r.finish, amountOf(r.amount)]), [['spotuv', 600]]);
      assert.ok(packs.slice(1, headAt).every((r) => !r.finish), 'the pack rows come first');
      // Phone: name and amount on one line (the same top), the name never under the amount, nothing sideways.
      const lines = await page.locator('[data-inv-finish]').evaluateAll((trs) => trs.map((tr) => {
        const name = tr.querySelector('.fin-name').getBoundingClientRect();
        const amount = tr.querySelector('td:last-child').getBoundingClientRect();
        const rtl = document.documentElement.dir === 'rtl';
        return { sameTop: Math.abs(name.top - amount.top) < 8, clear: rtl ? name.left >= amount.right - 1 : name.right <= amount.left + 1 };
      }));
      assert.ok(lines.length === 9 && lines.every((l) => l.sameTop && l.clear), JSON.stringify(lines));
      assert.ok((await sideways(page)) <= 0, 'no sideways scroll');
      assert.ok(await page.locator('.inv-table-wrap').evaluate((e) => e.scrollWidth <= e.clientWidth + 1), 'the table fits');
      // The order has a made item: the made «شكرًا» line.
      assert.strictEqual(await page.locator('.inv-thanks').textContent(), await page.evaluate(() => POD.tMade('invoice.thanks', {}, true)));
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    } finally {
      await browser.close();
      await env.srv.close();
    }
  });
}
