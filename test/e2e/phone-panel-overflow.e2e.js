'use strict';

// An order's panel on a phone, with everything long (QA #151, #163), and the Today list's names (QA #152):
// - #151: a long work email in the shipping note («Email sending is not set up, so very.long…@… will not get…») made
//   the order's cards 414 px wide on a 360 px phone: the items and the delivery address were cut off (on the right in
//   English, on the left in Arabic, where «مراحل الطلب» and the steps ran past the card too).
// - #163: a booklet's quantity chip («٣٢ صفحة × نسخة واحدة · من الشمال (إنجليزي) ×٢») could not wrap: the products
//   ran past the card, with the «×٢», the status tags and «شيل الهدية».
// Arabic and English, 360 and 390 px: no text and no box of the panel outside its card, no sideways scroll.
// - #152: a name in the other script (an Arabic name on the English page, an English one on the Arabic page) was
//   shortened from its beginning («…العلا الشرقاوي المنياوي الكبير»): its first word is the one that shows now.
// PANEL_SHOTS=<dir> saves screenshots there.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { getProduct } = require('../../src/products');

const SHOTS = process.env.PANEL_SHOTS;
const AR_NAME = 'عبد الرحمن محمد عبد الله السيد إبراهيم أبو العلا الشرقاوي المنياوي الكبير';
const EN_NAME = 'Mohamed Abdel-Rahman El-Sayed Ibrahim Abu El-Ela Al-Sharqawi Al-Minyawi';
const EMAIL = 'very.long.customer.name.for.testing.purposes@example-company-domain.com';
const ADDRESS = 'عمارة ١٢٣ب، شارع الدكتور عبد الحميد بدوي المتفرع من شارع الثورة، الدور السابع عشر، شقة ١٧٠٤';
const NOTES = 'اتصلوا قبل التوصيل بساعة، والبواب اسمه عم حسن، ولو مفيش حد سيبوها عند محل البقالة اللي جنب العمارة';

let srv;
let browser;
let token;
const S = {};
const post = (u, b, h = {}) => fetch(srv.base + u, { method: 'POST', headers: { 'Content-Type': 'application/json', ...h }, body: JSON.stringify(b) });
const asOwner = async (u, method, body) => {
  const r = await fetch(srv.base + u, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
  assert.ok(r.ok, `${method} ${u}: ${r.status} ${await r.clone().text()}`);
  return r.json();
};
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 40, g: 90, b: 160, alpha: 1 } } }).png().toBuffer();

async function design(body) {
  const r = await (await post('/api/designs', body)).json();
  assert.ok(r.files, JSON.stringify(r));
  for (const name of r.files) {
    const file = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>') : name.includes('print') ? await art(body.productId === 'mug' ? 2590 : 1520, body.productId === 'mug' ? 1049 : 2140) : await art(60, 72);
    await fetch(`${srv.base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: file });
  }
  const done = await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  assert.strictEqual(done.status, 200, await done.clone().text());
  return r.id;
}
async function order(customer, ids) {
  const q = await (await post('/api/cart/quote', { designIds: ids })).json();
  const approvals = {};
  for (const id of ids) approvals[id] = { proofHash: (await (await fetch(`${srv.base}/api/designs/${id}/proof`)).json()).proofHash };
  const r = await post('/api/orders', { customer: { phone: '01012345678', governorate: 'cairo', city: 'مدينة نصر', ...customer }, designIds: ids, expectedTotal: q.total, approvals });
  assert.strictEqual(r.status, 201, await r.clone().text());
  return r.json();
}

test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  // A 32-page booklet, one copy each, 2 copies, bound on the left: the long chip of #163.
  const p = getProduct('booklets');
  const sides = Object.fromEntries(p.sides.map((s) => [s.id, { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } }]));
  const booklet = await design({ productId: 'booklets', color: 'matte', size: '32-1', sides, options: { binding: 'left' }, quantities: [{ color: 'matte', size: '32-1', qty: 2 }] });
  const mug = await design({ productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } });
  S.long = await order({ name: AR_NAME, email: EMAIL, address: ADDRESS, notes: NOTES }, [booklet, mug]);
  for (const it of S.long.items) await asOwner(`/api/admin/items/${it.id}`, 'PATCH', { status: 'queued' });
  // A surprise gift with words on its card: «شيل الهدية» on the item's line.
  await asOwner(`/api/admin/orders/${S.long.id}/gifts`, 'POST', { kind: 'copy', itemId: S.long.items.find((i) => i.productId === 'mug').id, qty: 1, message: 'شكرًا على طلبك الخامس، ونتمنى تعجبك الهدية الصغيرة دي', surprise: true });
  // A long English name, for the Arabic Today list.
  S.en = await order({ name: EN_NAME, address: '3 Street 9, Nasr City' }, [await design({ productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Yo' }] } } } })]);
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function signIn(lang, width) {
  const ctx = await browser.newContext({ viewport: { width, height: 800 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('dialog', (d) => { page.errors.push(`a browser box: ${d.message()}`); d.dismiss().catch(() => {}); });
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  return { ctx, page };
}
async function shot(page, name) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
}

/** Every box and every line of text in the panel that runs past its card (or the card past the panel). */
function outside() {
  const body = document.querySelector('#na-panel .na-panel-body');
  const bb = body.getBoundingClientRect();
  const cards = [...body.children, ...body.querySelectorAll('.ship-box > *')].filter((c) => !c.classList.contains('ship-box'));
  const out = [];
  const name = (el) => `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? `.${el.className.trim().split(/\s+/).join('.')}` : ''}`;
  const check = (r, card, cb, what) => {
    if (r.width < 1 || r.height < 1) return;
    const l = Math.round(r.left - cb.left);
    const rt = Math.round(cb.right - r.right);
    if (l < -1 || rt < -1) out.push(`${what} in ${name(card)}: ${l < -1 ? `${l}px left` : `${rt}px right`}`);
  };
  for (const card of cards) {
    const cb = card.getBoundingClientRect();
    check(cb, { tagName: 'panel', className: '' }, { left: bb.left + 8, right: bb.right - 8 }, name(card));
    for (const el of card.querySelectorAll('*')) check(el.getBoundingClientRect(), card, cb, name(el));
    const walk = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      if (!n.textContent.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      for (const r of range.getClientRects()) check(r, card, cb, `«${n.textContent.trim().slice(0, 40)}»`);
    }
  }
  return {
    out: [...new Set(out)].slice(0, 25),
    sideways: document.documentElement.scrollWidth - innerWidth,
    bodyScroll: body.scrollWidth - body.clientWidth,
    text: body.innerText,
  };
}

for (const lang of ['ar', 'en']) {
  for (const width of [360, 390]) {
    test(`an order's panel, ${lang} ${width} px: a long email, name, address and a booklet's chip stay inside the card (#151, #163)`, { timeout: 120000 }, async () => {
      const { ctx, page } = await signIn(lang, width);
      try {
        await goTab(page, 'orders');
        await page.click(`[data-ship-toggle="${S.long.id}"]`);
        await page.waitForSelector(`#na-panel.na-panel-order [data-ship-box="${S.long.id}"] .ord-facts`);
        await page.waitForSelector('#na-panel .ord-items .qty-chip');
        await shot(page, `panel-${lang}-${width}`);
        const seen = await page.evaluate(outside);
        const where = `${lang} ${width}: ${JSON.stringify({ ...seen, text: undefined })}`;
        assert.deepStrictEqual(seen.out, [], where);
        assert.ok(seen.sideways <= 0, `no sideways page scroll, ${where}`);
        assert.ok(seen.bodyScroll <= 0, `nothing wider than the panel, ${where}`);
        // What was cut off is there: the email, the copies, the gift's «remove».
        // (A paid order with pieces not checked folds its shipping part, the e-mail note with it: #290.)
        if (!(await page.locator(`[data-ship-wait="${S.long.id}"]`).count())) assert.ok(seen.text.replace(/\s+/g, '').includes(EMAIL), 'the email in the note');
        assert.match(seen.text, lang === 'ar' ? /×\s*٢/ : /×\s*2/, 'the booklet\'s copies');
        assert.strictEqual(await page.isVisible('#na-panel .gift-off'), true, '«شيل الهدية» shows');
        // On a narrow phone the products sit under their label, the whole card wide.
        const cols = await page.evaluate(() => {
          const dd = document.querySelector('#na-panel .ord-facts > dd');
          const dl = dd.parentElement;
          const cs = getComputedStyle(dl);
          return Math.round(dd.getBoundingClientRect().width - (dl.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)));
        });
        assert.ok(cols >= -1, `the products take the card's width (${cols})`);
        // No button squeezed to a letter a line («ضيف ملاحظة» was, on the owner's phone, 2 Dec 2026): each is at most
        // two lines tall and at least as wide as its longest word.
        const squeezed = await page.evaluate(() => [...document.querySelectorAll('#na-panel button, #na-panel .btn')].filter((b) => b.offsetParent).map((b) => {
          const r = b.getBoundingClientRect();
          const lh = parseFloat(getComputedStyle(b).lineHeight) || 20;
          return { text: b.textContent.trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height), lines: Math.round((b.scrollHeight - parseFloat(getComputedStyle(b).paddingTop) - parseFloat(getComputedStyle(b).paddingBottom)) / lh) };
        }).filter((b) => b.text && (b.lines > 2 || b.w < 40)));
        assert.deepStrictEqual(squeezed, [], `${lang} ${width}`);
        assert.deepStrictEqual(page.errors, []);
      } finally {
        await ctx.close();
      }
    });
  }
}

for (const [lang, name] of [['en', AR_NAME], ['ar', EN_NAME]]) {
  for (const width of [360, 390]) {
    test(`Today, ${lang} ${width} px: a long name in the other script is cut at its end, its first word shows (#152)`, { timeout: 90000 }, async () => {
      const { ctx, page } = await signIn(lang, width);
      try {
        await page.waitForSelector('.na-latest .row small bdi');
        await page.locator('.na-latest').scrollIntoViewIfNeeded();
        await shot(page, `today-${lang}-${width}`);
        const seen = await page.evaluate((nm) => {
          const bdi = [...document.querySelectorAll('.na-latest .row small bdi')].find((b) => b.textContent === nm);
          if (!bdi) return null;
          const box = bdi.closest('small').getBoundingClientRect();
          const own = bdi.getBoundingClientRect();
          const first = nm.split(' ')[0];
          const range = document.createRange();
          range.setStart(bdi.firstChild, 0);
          range.setEnd(bdi.firstChild, first.length);
          const r = range.getBoundingClientRect();
          const lastR = document.createRange();
          lastR.setStart(bdi.firstChild, nm.length - 3);
          lastR.setEnd(bdi.firstChild, nm.length);
          const e = lastR.getBoundingClientRect();
          const inside = (x) => x.left >= Math.max(box.left, own.left) - 1 && x.right <= Math.min(box.right, own.right) + 1;
          const all = document.createRange();
          all.selectNodeContents(bdi);
          return { first: inside(r), last: inside(e), cut: all.getBoundingClientRect().width > box.width + 1, row: document.documentElement.scrollWidth - innerWidth };
        }, name);
        assert.ok(seen, 'the order is in the list');
        assert.ok(seen.cut, `the name is long enough to be shortened: ${JSON.stringify(seen)}`);
        assert.strictEqual(seen.first, true, `its first word shows: ${JSON.stringify(seen)}`);
        assert.strictEqual(seen.last, false, `its end is the part cut off: ${JSON.stringify(seen)}`);
        assert.ok(seen.row <= 0, 'no sideways scroll');
        assert.deepStrictEqual(page.errors, []);
      } finally {
        await ctx.close();
      }
    });
  }
}
