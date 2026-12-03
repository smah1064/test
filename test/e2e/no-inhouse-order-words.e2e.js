'use strict';

// No printing in house (Management, 3 Dec 2026: the approved pictures ni-5 and ni-6, #240 "yes for all"). Every item
// is made at a printer or workshop, so the customer reads "made just for you": on the order page each item «هنبدأ فيه
// قريب» / «بنجهّزه» / «جاهز، وبنغلّفه», the steps «استلمنا الطلب · بنجهّزه · جاهز · اتشحن · وصل», «في التنفيذ … منتجين،
// وكل واحد بيتعمل مخصوص ليك», and the paid box says «بدأنا نجهّز طلبك.» once the order is being made («الطباعة هتبدأ
// قريب.» before anything is sent). The home page's steps 2 and 3, and the footer, in their new words.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');

const CUSTOMER = { name: 'Mona Ali', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '12 Abbas El Akkad St' };
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();
const call = (base, url, method, body, headers = {}) => fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body ? JSON.stringify(body) : undefined });

const WORDS = {
  ar: {
    steps: ['استلمنا الطلب', 'بنجهّزه', 'جاهز', 'اتشحن', 'وصل'],
    item: { queued: 'هنبدأ فيه قريب', printing: 'بنجهّزه', printed: 'جاهز، وبنغلّفه' },
    bar: ['هنبدأ فيه قريب', 'بنجهّزه', 'جاهز، وبنغلّفه', 'اتشحن', 'وصل'],
    meta: /^في التنفيذ، اتطلب يوم .+، منتجين، وكل واحد بيتعمل مخصوص ليك$/,
    soon: 'الطباعة هتبدأ قريب.',
    started: 'بدأنا نجهّز طلبك.',
    now: 'دلوقتي: منتجاتك بتتعمل مخصوص ليك.',
    footer: 'إبداع: طباعة حسب الطلب، معمولة مخصوص ليك.',
    step2: ['يتعمل مخصوص ليك', 'كل قطعة ليها ملف طباعة خاص بيها، وبتتعمل على تصميمك أنت.'],
    step3: 'بنوصّل لأي مكان في مصر، وتابع كل قطعة لحد ما توصلك.',
  },
  en: {
    steps: ['Order received', 'Being made', 'Ready', 'Shipped', 'Delivered'],
    item: { queued: 'Starting soon', printing: 'Being made', printed: 'Ready, packing' },
    bar: ['Starting soon', 'Being made', 'Ready, packing', 'Shipped', 'Delivered'],
    meta: /^In production · placed on .+ · 2 items, each made just for you$/,
    soon: 'Printing starts soon.',
    started: "We've started on your order.",
    now: 'Now: Your items are being made just for you.',
    footer: 'ebda3: print on demand, made just for you.',
    step2: ['Made just for you', 'Your item gets its own print-ready file and is made to your design.'],
    step3: 'Delivered anywhere in Egypt. Follow each item until it reaches your door.',
  },
};
// Words that said we print on our own press, one by one (and nothing about checking it ourselves).
const OLD = /بيتطبع|اتطبع|قائمة الطباعة|واحدة واحدة|قطعة واحدة في كل مرة|قيد التنفيذ|تم الشحن|تم التوصيل|بنراجع|on the press|print queue|one by one|one item at a time|individually|we check/i;

async function mug(base) {
  const r = await (await call(base, '/api/designs', 'POST', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const name of r.files) await fetch(`${base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(2590, 1049) : await png(60, 52) });
  await fetch(`${base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  return r.id;
}

async function paidOrder(base, admin) {
  const ids = [await mug(base), await mug(base)];
  const q = await (await call(base, '/api/cart/quote', 'POST', { designIds: ids })).json();
  const approvals = {};
  for (const id of ids) approvals[id] = { proofHash: (await (await fetch(`${base}/api/designs/${id}/proof`)).json()).proofHash };
  const o = await call(base, '/api/orders', 'POST', { customer: CUSTOMER, designIds: ids, expectedTotal: q.total, approvals, payWith: 'instapay' });
  assert.strictEqual(o.status, 201, await o.clone().text());
  const order = await o.json();
  const paid = await call(base, `/api/admin/orders/${order.id}/payments`, 'POST', { amount: order.payment.amount }, admin);
  assert.ok(paid.ok, await paid.clone().text());
  return order;
}

async function open(browser, url, lang) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(url);
  return { ctx, page, errors };
}

const orderPage = (page) => page.evaluate(() => ({
  meta: document.querySelector('.page-head > p.muted').textContent.trim(),
  paid: [...document.querySelectorAll('[data-prepay-box].paid p')].map((p) => p.textContent.trim()),
  steps: [...document.querySelectorAll('.track .track-lbl')].map((e) => e.textContent.trim()),
  now: (document.querySelector('.track-hint') || {}).textContent,
  items: [...document.querySelectorAll('.order-items .status-label')].map((e) => e.textContent.trim()),
  bar: [...document.querySelectorAll('.order-items .cart-item')].map((c) => [...c.querySelectorAll('.status-steps > div')].map((d) => d.title)),
  footer: document.querySelector('footer').textContent.trim(),
  content: document.getElementById('content').innerText,
}));

test('the order page in the approved words: the steps, the line under the number, «بدأنا نجهّز طلبك» once being made', { timeout: 180000 }, async () => {
  const srv = await startServer({ prepayOnly: true, requireApproval: false });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const token = (await (await call(srv.base, '/api/admin/login', 'POST', { password: 'secret' })).json()).token;
    const admin = { Authorization: `Bearer ${token}` };
    const order = await paidOrder(srv.base, admin);
    const url = `${srv.base}/order?id=${order.id}&k=${order.key}`;

    // Paid, nothing sent yet: "Printing starts soon", each item "Starting soon".
    for (const lang of ['ar', 'en']) {
      const W = WORDS[lang];
      const { ctx, page, errors } = await open(browser, url, lang);
      await page.waitForSelector('[data-prepay-box].paid');
      const seen = await orderPage(page);
      const where = `${lang} before: ${JSON.stringify(seen)}`;
      assert.strictEqual(seen.paid.at(-1), W.soon, where);
      assert.ok(!seen.paid.includes(W.started), where);
      assert.deepStrictEqual(seen.items, [W.item.queued, W.item.queued], where);
      assert.deepStrictEqual(seen.steps, W.steps, where);
      assert.deepStrictEqual(errors, []);
      await ctx.close();
    }

    // Both sent to a printer; the first is back and checked good.
    const house = await (await call(srv.base, '/api/admin/houses', 'POST', { name: 'مطبعة الاختبار', whatsapp: '01112223344' }, admin)).json();
    const houseId = (house.house || house).id;
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
    const [first, second] = order.items;
    for (const it of [first, second]) {
      const r = await call(srv.base, `/api/admin/items/${it.id}/send`, 'POST', { houseId, channel: 'whatsapp', due: today, formats: ['pdf'] }, admin);
      assert.ok(r.ok, await r.clone().text());
      // (Today a send leaves the job «مستني»; once the send itself moves it on, this changes nothing.)
      const p = await call(srv.base, `/api/admin/items/${it.id}`, 'PATCH', { status: 'printing' }, admin);
      assert.ok(p.ok, await p.clone().text());
    }
    const back = await call(srv.base, `/api/admin/items/${first.id}/house-back`, 'POST', {}, admin);
    assert.ok(back.ok, await back.clone().text());
    const done = await call(srv.base, `/api/admin/items/${first.id}`, 'PATCH', { status: 'printed' }, admin);
    assert.ok(done.ok, await done.clone().text());

    for (const lang of ['ar', 'en']) {
      const W = WORDS[lang];
      const { ctx, page, errors } = await open(browser, url, lang);
      await page.waitForSelector('[data-prepay-box].paid');
      const seen = await orderPage(page);
      const where = `${lang} being made: ${JSON.stringify(seen)}`;
      assert.match(seen.meta, W.meta, where);
      assert.strictEqual(seen.paid.at(-1), W.started, where);
      assert.ok(!seen.paid.includes(W.soon), where);
      assert.deepStrictEqual(seen.steps, W.steps, where);
      assert.strictEqual(seen.now.replace(/\s+/g, ' ').trim(), W.now, where);
      assert.deepStrictEqual(seen.items, [W.item.printed, W.item.printing], where);
      for (const bar of seen.bar) assert.deepStrictEqual(bar, W.bar, where);
      assert.ok(seen.footer.startsWith(W.footer), where);
      assert.doesNotMatch(seen.content, OLD, where);
      assert.deepStrictEqual(errors, []);
      await ctx.close();
    }
  } finally {
    await browser.close();
    await srv.close();
  }
});

test('the home page: step 2 «يتعمل مخصوص ليك» / "Made just for you", step 3 and the footer', { timeout: 120000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  try {
    for (const lang of ['ar', 'en']) {
      const W = WORDS[lang];
      const { ctx, page, errors } = await open(browser, `${srv.base}/`, lang);
      await page.waitForSelector('.hm-how [data-i18n="home.step2.text"]:not(:empty)');
      const seen = await page.evaluate(() => ({
        title: document.querySelector('[data-i18n="home.step2.title"]').textContent,
        text: document.querySelector('[data-i18n="home.step2.text"]').textContent,
        step3: document.querySelector('[data-i18n="home.step3.text"]').textContent,
        footer: document.querySelector('footer').textContent.trim(),
        how: document.querySelector('.hm-how').innerText,
      }));
      const where = `${lang}: ${JSON.stringify(seen)}`;
      assert.deepStrictEqual([seen.title, seen.text], W.step2, where);
      assert.strictEqual(seen.step3, W.step3, where);
      assert.ok(seen.footer.startsWith(W.footer), where);
      assert.doesNotMatch(seen.how, /ماكينة|بالجملة|قطعة قطعة|on the press|batched|one at a time|print queue/i, where);
      assert.deepStrictEqual(errors, []);
      await ctx.close();
    }
  } finally {
    await browser.close();
    await srv.close();
  }
});
