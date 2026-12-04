'use strict';

// No printing in house (Management, 3 Dec 2026): approval pictures of what customers read. Nothing on the site changes:
// a real shop is started (as the browser tests do), a real paid order with two items is placed, both are sent to a
// printing house from the dashboard's API, one comes back and is checked good, and the customer's order page is opened.
// Then only the words that change are rewritten in the page (the proposed texts below), and the page is photographed.
//   C1  ni-5-order-<ar|en>-<1366|360>.png   (+ ni-5-before-order-ar-360.png, today's words)
//   C2  ni-6-home-step-<ar|en>-<1366|360>.png (+ ni-6-before-home-step-ar-360.png, today's words)
// Run from the repository: node docs/no-inhouse/mockup/customer/shoot.js
process.env.PREVIEW_LOCK = 'off';
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('../../../../test/e2e/helpers');

const ROOT = path.resolve(__dirname, '../../../..');
const OUT = path.resolve(__dirname, '../../pictures');

// The proposed words ([English, Arabic]).
const NEW = {
  // Item steps (order page, account, emails). The .make versions read the same: nothing is made at our place.
  'item.queued': ['Starting soon', 'هنبدأ فيه قريب'],
  'item.printing': ['Being made', 'بنجهّزه'],
  'item.printed': ['Ready, packing', 'جاهز، وبنغلّفه'],
  'item.shipped': ['Shipped', 'اتشحن'],
  'item.delivered': ['Delivered', 'وصل'],
  // The order's stage under its number.
  'order.in_production': ['In production', 'في التنفيذ'],
  // The tracking steps.
  'track.placed': ['Order received', 'استلمنا الطلب'],
  'track.production': ['Being made', 'بنجهّزه'],
  'track.printed': ['Ready', 'جاهز'],
  'track.shipped': ['Shipped', 'اتشحن'],
  'track.delivered': ['Delivered', 'وصل'],
  // The "Now:" line while things are being made, and once all is back.
  'track.production.hint': ['Your items are being made just for you.', 'منتجاتك بتتعمل مخصوص ليك.'],
  'track.printed.hint': ["Everything is ready. We're packing it for the courier.", 'كل حاجة جاهزة، وبنغلّفها للمندوب.'],
  // The line under the order number (its "one by one" part), the paid box once the order is being made, the footer.
  'order.meta.tail': ['each made just for you', 'وكل واحد بيتعمل مخصوص ليك'],
  'pay.started': ["We've started on your order.", 'بدأنا نجهّز طلبك.'],
  'footer': ['ebda3: print on demand, made just for you.', 'إبداع: طباعة حسب الطلب، معمولة مخصوص ليك.'],
  // The home page's "How it works".
  'home.step2.title': ['Made just for you', 'يتعمل مخصوص ليك'],
  'home.step2.text': ['Your item gets its own print-ready file and is made to your design.', 'كل قطعة ليها ملف طباعة خاص بيها، وبتتعمل على تصميمك أنت.'],
  'home.step3.text': ['Delivered anywhere in Egypt. Follow each item until it reaches your door.', 'بنوصّل لأي مكان في مصر، وتابع كل قطعة لحد ما توصلك.'],
};

let srv;
let owner;
const api = async (url, method = 'GET', body, headers = {}) => {
  const r = await fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', ...(owner ? { Authorization: `Bearer ${owner}` } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  if (!r.ok) throw new Error(`${method} ${url}: ${r.status} ${text}`);
  return text ? JSON.parse(text) : null;
};
/** The product's own shop photo as the design's small picture (the real order shows the design on the product). */
const photo = (id, w, h) => sharp(path.join(ROOT, 'public/img/lifestyle', `${id}.webp`)).resize(w, h, { fit: 'cover' }).png().toBuffer();
const flat = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 30, g: 90, b: 160, alpha: 1 } } }).png().toBuffer();

async function design(productId, color, size, pic) {
  const created = await api('/api/designs', 'POST', { productId, color, size, sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Mona' }] } } } });
  for (const f of created.files) {
    const body = f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')
      : f.endsWith('-print.png') ? await flat(productId === 'mug' ? 2590 : 3600, productId === 'mug' ? 1049 : 4800)
        : await photo(pic, 240, 300);
    const r = await fetch(`${srv.base}/api/designs/${created.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': created.uploadToken }, body });
    if (!r.ok) throw new Error(`upload ${f}: ${r.status}`);
  }
  await fetch(`${srv.base}/api/designs/${created.id}/complete`, { method: 'POST', headers: { 'x-upload-token': created.uploadToken } });
  return created.id;
}

async function placeOrder() {
  const ids = [await design('tshirt', 'white', 'M', 'tshirt'), await design('mug', 'white', '11oz', 'mug')];
  const approvals = {};
  for (const id of ids) approvals[id] = { proofHash: (await api(`/api/designs/${id}/proof`)).proofHash };
  const q = await api('/api/cart/quote', 'POST', { designIds: ids });
  const saved = owner;
  owner = null;
  const order = await api('/api/orders', 'POST', { customer: { name: 'منى علي', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '12 Abbas El Akkad St' }, designIds: ids, expectedTotal: q.total, approvals });
  owner = saved;
  return order;
}

/** Rewrites only the words that change, in the language on screen (the server and the page are untouched). */
function rewrite(NEWW) {
  const ar = document.documentElement.lang === 'ar';
  const w = (k) => NEWW[k][ar ? 1 : 0];
  const set = (el, txt) => { if (el) el.textContent = txt; };
  // The tracking steps, in their order, and the "Now:" line.
  const steps = ['placed', 'production', 'printed', 'shipped', 'delivered'];
  document.querySelectorAll('.track li').forEach((li, i) => set(li.querySelector('.track-lbl'), w('track.' + steps[i])));
  const cur = [...document.querySelectorAll('.track li')].findIndex((li) => li.classList.contains('current'));
  const hint = document.querySelector('.track-hint');
  if (hint && ['production', 'printed'].includes(steps[cur])) {
    const strong = hint.querySelector('strong');
    hint.textContent = '';
    hint.append(strong, ' ' + w(`track.${steps[cur]}.hint`));
  }
  // The order's stage under its number: its first words, up to the separator.
  const meta = document.querySelector('.page-head > p.muted');
  const oldStage = ar ? 'قيد التنفيذ' : 'In production';
  if (meta && meta.textContent.startsWith(oldStage)) meta.textContent = w('order.in_production') + meta.textContent.slice(oldStage.length);
  if (meta) meta.textContent = ar ? meta.textContent.replace(/ وكل واحد بيتطبع لوحده$/, '، ' + w('order.meta.tail')) : meta.textContent.replace(/each printed individually$/, w('order.meta.tail'));
  // The paid box: no "Printing starts soon" once things are being made.
  const soon = document.querySelector('[data-prepay-box].paid p:last-child');
  if (soon && cur >= 1 && /قريب|soon/.test(soon.textContent)) soon.textContent = w('pay.started');
  // The footer's line ("one item at a time" goes): its first words, before the links.
  { const tw = document.createTreeWalker(document.querySelector('footer') || document.body, NodeFilter.SHOW_TEXT); let tn; while ((tn = tw.nextNode()) && !/قطعة واحدة في كل مرة|one item at a time/.test(tn.textContent)); if (tn) tn.textContent = tn.textContent.replace(/إبداع: طباعة حسب الطلب، قطعة واحدة في كل مرة\.|ebda3: print on demand, one item at a time\./, NEWW.footer[ar ? 1 : 0]); }
  // Each item's step (its words, and the little bar's hover words).
  const OLD = {
    'item.queued': ['In the print queue', 'في قائمة الطباعة'], 'item.printing': ['On the press now', 'بيتطبع دلوقتي'], 'item.printed': ['Printed, packing', 'اتطبع، وبنغلّفه'],
    'item.shipped': ['Shipped', 'تم الشحن'], 'item.delivered': ['Delivered', 'تم التوصيل'],
  };
  const byOld = Object.fromEntries(Object.entries(OLD).map(([k, v]) => [v[ar ? 1 : 0], w(k)]));
  document.querySelectorAll('.order-items .status-label').forEach((el) => { if (byOld[el.textContent.trim()]) set(el, byOld[el.textContent.trim()]); });
  document.querySelectorAll('.order-items .status-steps > div[title]').forEach((el) => { if (byOld[el.title]) el.title = byOld[el.title]; });
}

function rewriteHome(NEWW) {
  const ar = document.documentElement.lang === 'ar';
  // The footer's line ("one item at a time" goes): its first words, before the links.
  { const tw = document.createTreeWalker(document.querySelector('footer') || document.body, NodeFilter.SHOW_TEXT); let tn; while ((tn = tw.nextNode()) && !/قطعة واحدة في كل مرة|one item at a time/.test(tn.textContent)); if (tn) tn.textContent = tn.textContent.replace(/إبداع: طباعة حسب الطلب، قطعة واحدة في كل مرة\.|ebda3: print on demand, one item at a time\./, NEWW.footer[ar ? 1 : 0]); }
  for (const k of ['home.step2.title', 'home.step2.text', 'home.step3.text']) {
    const el = document.querySelector(`[data-i18n="${k}"]`);
    if (el) el.textContent = NEWW[k][ar ? 1 : 0];
  }
}

async function context(browser, lang, width) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, deviceScaleFactor: phone ? 2 : 1.25, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* none */ } }, lang);
  await ctx.route(/^https:\/\/(api\.)?wa\.me\//, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<p>wa</p>' }));
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  return { ctx, page };
}

const report = [];
async function check(page, name) {
  const r = await page.evaluate(() => {
    const over = [...document.querySelectorAll('body *')].filter((el) => {
      const b = el.getBoundingClientRect();
      return b.width && (b.right > innerWidth + 1 || b.left < -1) && getComputedStyle(el).position !== 'fixed' && !el.closest('[hidden], .sr-only, .visually-hidden');
    }).slice(0, 5).map((el) => `${el.tagName}.${el.className}`);
    return { side: document.documentElement.scrollWidth > innerWidth, over, dir: document.documentElement.dir };
  });
  report.push(`${name}: dir=${r.dir} sideScroll=${r.side} over=${JSON.stringify(r.over)} errors=${JSON.stringify(page.errors)}`);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  srv = await startServer();
  owner = (await api('/api/admin/login', 'POST', { password: 'secret' })).token;
  const house = await api('/api/admin/houses', 'POST', { name: 'مطبعة الاختبار', whatsapp: '01112223344' });
  const houseId = (house.house || house).id;
  const order = await placeOrder();
  const [shirt, mug] = order.items;
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
  // Both sent to the printer (the first send puts the order «في التنفيذ»); the T-shirt comes back and is checked good.
  for (const it of [shirt, mug]) await api(`/api/admin/items/${it.id}/send`, 'POST', { houseId, channel: 'whatsapp', due: today, formats: ['pdf'] });
  await api(`/api/admin/items/${mug.id}`, 'PATCH', { status: 'printing' });
  await api(`/api/admin/items/${shirt.id}`, 'PATCH', { status: 'printing' });
  await api(`/api/admin/items/${shirt.id}/house-back`, 'POST', {});
  await api(`/api/admin/items/${shirt.id}`, 'PATCH', { status: 'printed' });
  const url = `${srv.base}/order?id=${order.id}&k=${order.key}`;

  const pw = loadPlaywright();
  const browser = await pw.chromium.launch();
  // (NO_BEFORE=1 keeps the "before" pictures as they are.)
  const shots = [['ar', 360, !process.env.NO_BEFORE], ['ar', 1366], ['en', 1366], ['en', 360]];
  for (const [lang, width, before] of shots) {
    const { ctx, page } = await context(browser, lang, width);
    await page.goto(url);
    await page.waitForSelector('.track li');
    await page.evaluate(() => document.fonts && document.fonts.ready);
    await page.waitForTimeout(300);
    if (before) {
      await page.screenshot({ path: path.join(OUT, `ni-5-before-order-${lang}-${width}.png`), fullPage: true });
      await check(page, `ni-5-before-order-${lang}-${width}`);
    }
    await page.evaluate(rewrite, NEW);
    await page.waitForTimeout(100);
    await page.screenshot({ path: path.join(OUT, `ni-5-order-${lang}-${width}.png`), fullPage: true });
    await check(page, `ni-5-order-${lang}-${width}`);
    report.push(`  text: ${JSON.stringify(await page.evaluate(() => document.getElementById('content').innerText.match(/[^\n]*(طباع|بيتطبع|اتطبع|press|print)[^\n]*/gi)))}`);

    // C2: the home page's "How it works".
    await page.goto(`${srv.base}/`);
    await page.waitForSelector('.hm-how [data-i18n="home.step2.text"]:not(:empty)');
    await page.evaluate(() => document.fonts && document.fonts.ready);
    const how = page.locator('.hm-how');
    // (The section with a little of the page around it.)
    const shotHow = async (file) => {
      const b = await how.boundingBox();
      const pad = 16;
      const x = Math.max(0, b.x - pad);
      await page.screenshot({ path: file, clip: { x, y: Math.max(0, b.y - pad), width: Math.min(width - x, b.width + 2 * pad), height: b.height + 2 * pad } });
    };
    await page.evaluate(() => document.querySelector('.hm-how').scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(400);
    if (before) {
      await shotHow(path.join(OUT, `ni-6-before-home-step-${lang}-${width}.png`));
      await check(page, `ni-6-before-home-step-${lang}-${width}`);
    }
    await page.evaluate(rewriteHome, NEW);
    await page.waitForTimeout(100);
    await shotHow(path.join(OUT, `ni-6-home-step-${lang}-${width}.png`));
    await check(page, `ni-6-home-step-${lang}-${width}`);
    await ctx.close();
  }
  await browser.close();
  await srv.close();
  console.log(report.join('\n'));
})().catch(async (e) => {
  console.error(e);
  if (srv) await srv.close();
  process.exit(1);
});
