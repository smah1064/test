'use strict';

// #337 card R2 (Management, 5 Dec 2026): names lists and photo sets, the customer's side in the browser against a real
// server (approved build note, card R2, part 2 and part 3, "Her side" tests 1–8). Her sheet «مشكلة في قطعة»: a names list
// of 60 opens «أنهي أسماء فيها المشكلة؟» (the shared tick list, js/ask-pieces.js) under the chosen item: the search above 10
// rows, 50 rows then «اعرض ١٠ كمان», «اخترت اسمين من ٦٠: …», «كلهم فيهم المشكلة», «شيل الكل»; her ticks survive the search
// and the paging; nothing ticked → «اختار اسم واحد على الأقل.», the keyboard on the search box. A list that can't be read:
// «معرفناش نفتح قائمة الأسماء. حاول تاني.», asked again when she picks the item again. A photo set: «أنهي صور فيها المشكلة؟»,
// a photo of one copy has no stepper, a ticked photo of several starts at 1, a failed thumbnail is still tickable, the
// search takes «٧» and 7. Sent as `rows` / `prints`; her card says «الأسماء: …» / «الصور: …»; after Management's remake the
// item's line, the card and the "Now:" line count names (passive words). Arabic at 360 px, English at 1366 px with 1,000
// names. Screenshots (1×) go to $R2_SHOTS when it is set.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');
const { madeOutside } = require('../made-outside');

let srv;
let browser;
let ownerToken;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const CUSTOMER = { name: 'Mona Ali منى', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '12 Abbas El Akkad St' };
const solid = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 230, g: 230, b: 220, alpha: 1 } } }).png().toBuffer();
const jpeg = (w, h) => sharp({ create: { width: w, height: h, channels: 3, background: '#3a7bd5' } }).jpeg({ quality: 60 }).toBuffer();
const px = (cm) => Math.round((cm / 2.54) * 300);
const SHOTS = process.env.R2_SHOTS || '';
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: false }); };

// The build note's sample story: 60 names («منى سامي» #٣, «يوسف عادل» #١٨, «أحمد علي» twice at #١٢ and #٤٠, a long name at #٢٦).
const LONG = 'عبد الرحمن محمد عبد العزيز إبراهيم السيد الشربيني المنصوري';
const SIXTY = Array.from({ length: 60 }, (_, i) => `Guest ${i + 1}`);
Object.assign(SIXTY, { 0: 'سلمى فؤاد', 2: 'منى سامي', 4: 'كريم حسن', 11: 'أحمد علي', 17: 'يوسف عادل', 25: LONG, 39: 'أحمد علي' });
const THOUSAND = Array.from({ length: 1000 }, (_, i) => `Person ${i + 1}`);
// 12 photos (the search shows above 10): photo 7 one copy, photo 12 three, photo 3 fifty (the most), photo 9 two.
const PHOTOS = Array.from({ length: 12 }, (_, i) => ({ size: i === 11 ? '13x18' : '10x15', copies: { 2: 50, 8: 2, 11: 3 }[i] || 1, orientation: 'portrait', dpi: 300 }));

async function namesDesign(names) {
  const BOX = { x: 100, y: 200, w: 700, h: 150 };
  const r = await (await post('/api/designs', { productId: 'bizcards', color: 'matte', size: '100', sides: { front: { editor: { objects: [{ type: 'i-text', text: '{Name}' }] } } }, merge: { columns: ['Name'], rows: names.map((n) => [n]), sides: { front: { box: BOX } } } })).json();
  const pic = await solid(BOX.w, BOX.h);
  for (const name of r.files) {
    let body = await solid(60, 36);
    if (name === 'front-print.png' || name === 'front-merge-base.png') body = await solid(1098, 648);
    if (name === 'front-merge.bin') body = Buffer.concat(names.map(() => pic));
    if (name.endsWith('.svg')) body = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>');
    await fetch(`${srv.base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
  }
  const d = await (await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } })).json();
  return d.id;
}
async function photosDesign() {
  const c = await (await post('/api/photosets', { color: 'gloss', options: { border: 'white' }, photos: PHOTOS })).json();
  const cm = { '10x15': [10, 15], '13x18': [13, 18] };
  for (const name of c.files) {
    const i = Number(name.match(/(\d{3})/)[1]) - 1;
    await fetch(`${srv.base}/api/designs/${c.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': c.uploadToken }, body: name.startsWith('photo-') ? await jpeg(...cm[PHOTOS[i].size].map(px)) : await jpeg(200, 300) });
  }
  const d = await (await fetch(`${srv.base}/api/designs/${c.id}/complete`, { method: 'POST', headers: { 'x-upload-token': c.uploadToken } })).json();
  return d.id;
}
/** An order of these designs, made at a printer, shipped and delivered. */
async function order(designIds) {
  const q = await (await post('/api/cart/quote', { designIds })).json();
  const r = await post('/api/orders', { customer: CUSTOMER, designIds, expectedTotal: q.total });
  assert.strictEqual(r.status, 201, await r.clone().text());
  const o = await r.json();
  // (A names list goes as its PDF, a photo set as its ZIP.)
  for (const it of o.items) await madeOutside(asOwner, it.id, { formats: [it.kind === 'photoset' ? 'photos-zip' : 'merge-pdf'] });
  await asOwner(`/api/admin/orders/${o.id}/shipment`, 'PATCH', { courier: 'Bosta', trackingNumber: 'T1', shipped: true, delivered: true });
  return o;
}
async function customerPage(o, lang, width) {
  const ctx = await browser.newContext(width < 800 ? { viewport: { width, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : { viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('dialog', (d) => { page.errors.push(`a browser box: ${d.message()}`); d.dismiss().catch(() => {}); });
  await page.goto(`${srv.base}/order?id=${o.id}&k=${encodeURIComponent(o.key)}`);
  await page.waitForSelector('.order-items .cart-item');
  return { ctx, page };
}
const field = (page) => page.locator('dialog.help-sheet [data-ask-pieces]');
const tick = (page, key) => page.locator(`dialog.help-sheet .ap-tick[data-ap-key="${key}"] > label`);
const shownKeys = (page) => page.$$eval('dialog.help-sheet .ap-tick', (rs) => rs.map((r) => Number(r.dataset.apKey)));
const chosen = (page) => page.evaluate(() => { const n = document.querySelector('dialog.help-sheet .ap-chosen'); return n && !n.hidden ? n.querySelector('.ap-chosen-t').textContent.replace(/[⁦-⁩]/g, '') : null; });
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.help-sheet-body, dialog.help-sheet .ap-rows')].every((b) => b.scrollWidth <= b.clientWidth + 1));
/** Every target in the field (the rows, the search box, «كلهم», «شيل الكل», «اعرض كمان», the steppers) and Send: at least 44 × 44 px. */
const smallTargets = (page) => page.evaluate(() => [...document.querySelectorAll('dialog.help-sheet .ap-tick > label, dialog.help-sheet .ap-search input, dialog.help-sheet .ap-all, dialog.help-sheet .ap-clear, dialog.help-sheet .ap-more, dialog.help-sheet [data-ap-less], dialog.help-sheet [data-ap-more], dialog.help-sheet #help-send')]
  .map((el) => [el.className || el.tagName, el.getBoundingClientRect()]).filter(([, r]) => r.width && r.height && (r.height < 43.5 || r.width < 43.5)).map(([c, r]) => `${c} ${Math.round(r.width)}×${Math.round(r.height)}`));
const sendInView = (page) => page.evaluate(() => { const r = document.querySelector('#help-send').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
const searchFor = async (page, q) => { await page.fill('dialog.help-sheet .ap-search input', q); };
const serverOrder = async (o) => (await fetch(`${srv.base}/api/orders/${o.id}`, { headers: { 'x-order-key': o.key } })).json();
const S = {};

test.before(async () => {
  srv = await startServer({ requireApproval: false });
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  S.a = await order([await namesDesign(SIXTY), await photosDesign()]);
  S.b = await order([await namesDesign(THOUSAND)]);
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('her names (Arabic, 360 px): the search, «اعرض ١٠ كمان», «كلهم», «شيل الكل»; ticks kept; nothing ticked → the error on the search box; sent as rows', { timeout: 180000 }, async () => {
  const { ctx, page } = await customerPage(S.a, 'ar', 360);
  const itemId = S.a.items[0].id;
  await page.click(`[data-help-new][data-item="${itemId}"]`);
  await page.waitForSelector('dialog.help-sheet[open] [data-ap-kind="names"] .ap-tick');
  // (#382: the item's line counts names, «٦٠ اسم», as the order page says it, never «٦٠ قطعة».)
  const pickLine = await page.innerText('dialog.help-sheet[open] .help-pick-item');
  assert.match(pickLine, /٦٠ اسم/);
  assert.doesNotMatch(pickLine, /قطعة/);
  const f = field(page);
  assert.strictEqual(await f.locator('legend').textContent(), 'أنهي أسماء فيها المشكلة؟');
  assert.strictEqual(await f.locator('.ap-hint').count(), 0, 'no hint line on her form');
  // Under the chosen item, before «حصل إيه؟»; the counters are not there.
  assert.ok(await page.evaluate(() => { const s = document.querySelector('#help-pieces-slot'); const k = document.querySelector('.help-kinds'); return s.previousElementSibling.matches('.help-pick-item') && Boolean(s.compareDocumentPosition(k) & Node.DOCUMENT_POSITION_FOLLOWING); }));
  assert.strictEqual(await page.locator('dialog.help-sheet [data-ap-less]').count(), 0);
  // The search (60 > 10 rows) with its visible label, 16 px text; 50 rows, then «اعرض ١٠ كمان»; nothing chosen yet.
  assert.strictEqual(await f.locator('.ap-search label').textContent(), 'دوّر على اسم');
  assert.strictEqual(await f.locator('.ap-search input').evaluate((i) => getComputedStyle(i).fontSize), '16px');
  assert.strictEqual(await f.locator('.ap-tick').count(), 50);
  assert.strictEqual((await f.locator('.ap-more').textContent()).trim(), 'اعرض ١٠ كمان');
  assert.strictEqual(await chosen(page), null, 'the chosen line hidden while nothing is ticked');
  // A row: the name, its number «#٣» (not «٣#»), in Arabic digits.
  assert.match(await tick(page, 2).textContent(), /منى سامي[\s\S]*#٣/);
  assert.strictEqual(await page.locator('dialog.help-sheet .ap-tick[data-ap-key="2"] .ap-no').getAttribute('dir'), 'ltr');
  // The long name: two lines then «…» until ticked.
  const longH = () => page.locator('dialog.help-sheet .ap-tick[data-ap-key="25"] .ap-name').evaluate((b) => b.getBoundingClientRect().height);
  const before = await longH();
  // Tick #٣ and #١٨.
  await tick(page, 2).click();
  await tick(page, 17).click();
  assert.strictEqual(await chosen(page), 'اخترت اسمين من ٦٠: منى سامي، يوسف عادل');
  assert.strictEqual(await page.locator('dialog.help-sheet .ap-tick.is-on').count(), 2);
  assert.ok(await page.evaluate(() => document.querySelector('dialog.help-sheet .ap-chosen').classList.contains('help-about')), 'her sheet\'s own box');
  await tick(page, 25).click();
  assert.ok((await longH()) >= before, 'in full once ticked');
  await tick(page, 25).click();
  await shot(page, 'r20-ar-360');
  // The search keeps her ticks; «كلهم فيهم المشكلة» is off while it has text; hamza folded («احمد» finds «أحمد علي» twice).
  await searchFor(page, 'احمد');
  assert.deepStrictEqual(await shownKeys(page), [11, 39]);
  assert.match(await page.locator('dialog.help-sheet .ap-tick[data-ap-key="39"]').textContent(), /أحمد علي[\s\S]*#٤٠/, 'the same name twice: told apart by their numbers');
  assert.ok(await f.locator('.ap-all').isDisabled());
  await tick(page, 39).click();
  assert.strictEqual(await chosen(page), 'اخترت ٣ أسماء من ٦٠: منى سامي، يوسف عادل، أحمد علي #٤٠');
  await searchFor(page, 'مفيش حد بالاسم ده');
  assert.strictEqual((await f.locator('.ap-rows').textContent()).trim(), 'مفيش اسم بالكلام ده.');
  await searchFor(page, '');
  assert.strictEqual(await page.locator('dialog.help-sheet .ap-tick.is-on').count(), 3, 'ticks kept across the search');
  // The paging: the last 10, the keyboard on the first new row; ticks kept.
  await f.locator('.ap-more').click();
  assert.strictEqual(await f.locator('.ap-tick').count(), 60);
  assert.strictEqual(await f.locator('.ap-more').count(), 0);
  assert.ok(await page.evaluate(() => document.activeElement && document.activeElement.closest('.ap-tick') && document.activeElement.closest('.ap-tick').dataset.apKey === '50'));
  await tick(page, 39).click();
  assert.strictEqual(await chosen(page), 'اخترت اسمين من ٦٠: منى سامي، يوسف عادل');
  // «كلهم فيهم المشكلة» then «شيل الكل».
  await f.locator('.ap-all').click();
  assert.strictEqual(await chosen(page), 'اخترت الـ٦٠ كلهم');
  await f.locator('.ap-clear').click();
  assert.strictEqual(await chosen(page), null);
  // Sizes: 44 px targets, no sideways scroll, the rows box at most half the screen, Send in view.
  assert.deepStrictEqual(await smallTargets(page), []);
  assert.ok(await noSideScroll(page));
  assert.ok((await f.locator('.ap-rows').evaluate((r) => r.getBoundingClientRect().height)) <= 760 * 0.5 + 1);
  assert.ok(await sendInView(page));
  // Nothing ticked: the error in the field, the keyboard on the search box; what she typed is kept.
  await page.click('#help-kind-print');
  await page.fill('#help-note', 'الاسم باهت');
  await page.click('#help-send');
  await f.locator('.ap-err:not([hidden])').waitFor();
  assert.strictEqual(await f.locator('.ap-err').textContent(), 'اختار اسم واحد على الأقل.');
  assert.strictEqual(await f.locator('.ap-err').getAttribute('role'), 'alert');
  assert.ok(await page.evaluate(() => document.activeElement === document.querySelector('dialog.help-sheet .ap-search input')));
  assert.strictEqual(await page.inputValue('#help-note'), 'الاسم باهت');
  // Another item (the photos) and back: the ticks clear.
  await tick(page, 2).click();
  await page.click('dialog.help-sheet #help-item-1');
  await page.waitForSelector('dialog.help-sheet [data-ap-kind="photos"]');
  await page.click('dialog.help-sheet #help-item-0');
  await page.waitForSelector('dialog.help-sheet [data-ap-kind="names"] .ap-tick');
  assert.strictEqual(await page.locator('dialog.help-sheet .ap-tick.is-on').count(), 0, 'another item clears the ticks');
  // Sent: #٣ and #١٨.
  await tick(page, 2).click();
  await tick(page, 17).click();
  await page.click('#help-send');
  await page.waitForFunction(() => !document.querySelector('dialog.help-sheet[open]'));
  const card = page.locator('.help-report [data-help-ticks="names"]');
  await card.waitFor();
  assert.strictEqual((await card.textContent()).trim(), 'الأسماء: منى سامي، يوسف عادل');
  const o = await serverOrder(S.a);
  assert.deepStrictEqual(o.problems.find((p) => p.itemId === itemId).rows, [{ i: 2, name: 'منى سامي' }, { i: 17, name: 'يوسف عادل' }]);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('her photos (Arabic, 360 px): one copy no stepper, several start at 1 and stop at the photo\'s copies; a failed thumbnail is tickable; «٧» and 7; sent as prints', { timeout: 180000 }, async () => {
  const { ctx, page } = await customerPage(S.a, 'ar', 360);
  const itemId = S.a.items[1].id;
  await page.route('**/photos/5.jpg', (r) => r.fulfill({ status: 404, body: '' }));
  await page.click(`[data-help-new][data-item="${itemId}"]`);
  await page.waitForSelector('dialog.help-sheet[open] [data-ap-kind="photos"] .ap-tick');
  const f = field(page);
  assert.strictEqual(await f.locator('legend').textContent(), 'أنهي صور فيها المشكلة؟');
  assert.strictEqual(await f.locator('.ap-search label').textContent(), 'دوّر برقم الصورة');
  assert.strictEqual(await f.locator('.ap-search input').getAttribute('inputmode'), 'numeric');
  assert.strictEqual(await f.locator('.ap-tick').count(), 12);
  assert.match(await tick(page, 12).textContent(), /الصورة ١٢[\s\S]*١٣ × ١٨ سم، [\s\S]*٣ نسخ/);
  // Photo 7, one copy: ticked, no stepper.
  await tick(page, 7).click();
  assert.strictEqual(await page.locator('dialog.help-sheet .ap-tick[data-ap-key="7"] .ap-copies').count(), 0);
  // Photo 12, three copies: «كام نسخة فيها المشكلة؟», the stepper at 1, «من ٣».
  await tick(page, 12).click();
  const row12 = page.locator('dialog.help-sheet .ap-tick[data-ap-key="12"]');
  assert.ok(await row12.locator('.ap-copies').isVisible());
  assert.strictEqual(await row12.locator('.ap-copies-t').textContent(), 'كام نسخة فيها المشكلة؟');
  assert.strictEqual(await row12.locator('output').textContent(), '١');
  assert.match(await row12.locator('.ap-copies .ap-of').textContent(), /من ٣/);
  assert.ok(await row12.locator('[data-ap-less]').isDisabled(), 'starts at 1, cannot go under');
  assert.strictEqual(await row12.locator('[data-ap-more]').getAttribute('aria-label'), 'واحدة كمان: الصورة ١٢');
  assert.strictEqual(await chosen(page), 'اخترت صورتين من ١٢: ٧، ١٢');
  await shot(page, 'r22-ar-360');
  // Photo 3, fifty copies: up to 50, then stops.
  await tick(page, 3).click();
  for (let i = 0; i < 49; i++) await page.locator('dialog.help-sheet .ap-tick[data-ap-key="3"] [data-ap-more]').click();
  assert.strictEqual(await page.locator('dialog.help-sheet .ap-tick[data-ap-key="3"] output').textContent(), '٥٠');
  assert.ok(await page.locator('dialog.help-sheet .ap-tick[data-ap-key="3"] [data-ap-more]').isDisabled(), 'stops at 50');
  assert.match(await chosen(page), /اخترت ٣ صور من ١٢: ٣ \(٥٠ نسخة\)، ٧، ١٢/);
  await tick(page, 3).click();
  // The failed thumbnail: the same 52 px box, empty, still tickable.
  await page.waitForFunction(() => document.querySelector('dialog.help-sheet .ap-tick[data-ap-key="5"] .ap-thumb.is-none'));
  const box = await page.locator('dialog.help-sheet .ap-tick[data-ap-key="5"] .ap-thumb').boundingBox();
  assert.deepStrictEqual([Math.round(box.width), Math.round(box.height)], [52, 52]);
  await tick(page, 5).click();
  assert.strictEqual(await chosen(page), 'اخترت ٣ صور من ١٢: ٥، ٧، ١٢');
  // The search: «٧» and 7 find photo 7; «١» photos 1, 10, 11, 12; ticks kept.
  await searchFor(page, '٧');
  assert.deepStrictEqual(await shownKeys(page), [7]);
  await searchFor(page, '7');
  assert.deepStrictEqual(await shownKeys(page), [7]);
  await searchFor(page, '١');
  assert.deepStrictEqual(await shownKeys(page), [1, 10, 11, 12]);
  await searchFor(page, '99');
  assert.strictEqual((await field(page).locator('.ap-rows').textContent()).trim(), 'مفيش صورة بالرقم ده.');
  await searchFor(page, '');
  assert.strictEqual(await page.locator('dialog.help-sheet .ap-tick.is-on').count(), 3);
  // Two copies of 12.
  await row12.locator('[data-ap-more]').click();
  assert.strictEqual(await page.locator('dialog.help-sheet .ap-tick[data-ap-key="12"] output').textContent(), '٢');
  assert.deepStrictEqual(await smallTargets(page), []);
  assert.ok(await noSideScroll(page));
  assert.ok(await sendInView(page));
  await page.click('#help-kind-damaged');
  await page.click('#help-send');
  await page.waitForFunction(() => !document.querySelector('dialog.help-sheet[open]'));
  const card = page.locator('.help-report [data-help-ticks="photos"]');
  await card.waitFor();
  assert.strictEqual((await card.textContent()).trim(), 'الصور: ٥، ٧، ١٢ (نسختين)');
  const o = await serverOrder(S.a);
  assert.deepStrictEqual(o.problems.find((p) => p.itemId === itemId).prints.map(({ n, copies }) => [n, copies]), [[5, 1], [7, 1], [12, 2]]);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the names list cannot be read: «معرفناش نفتح قائمة الأسماء. حاول تاني.», nothing sent; picking the item again asks again (English 1366 px, 1,000 names)', { timeout: 180000 }, async () => {
  const { ctx, page } = await customerPage(S.b, 'en', 1366);
  const itemId = S.b.items[0].id;
  await page.route('**/items/*/names', (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"x"}' }));
  let posts = 0;
  page.on('request', (r) => { if (r.method() === 'POST' && /\/problems$/.test(r.url())) posts++; });
  await page.click(`[data-help-new][data-item="${itemId}"]`);
  const gone = page.locator('dialog.help-sheet [data-names-gone] .ap-gone');
  await gone.waitFor();
  assert.strictEqual(await gone.textContent(), "We couldn't open the names list. Try again.");
  assert.strictEqual(await gone.getAttribute('role'), 'alert');
  assert.ok(await page.isVisible('dialog.help-sheet .help-kinds'), 'the rest of the form stays');
  await page.click('#help-kind-print');
  await page.click('#help-send');
  await gone.waitFor();
  assert.strictEqual(posts, 0, 'nothing sent without the list');
  // Back: picking the item again asks again.
  await page.unroute('**/items/*/names');
  await page.click('dialog.help-sheet #help-item-0');
  await page.waitForSelector('dialog.help-sheet [data-ap-kind="names"] .ap-tick');
  const f = field(page);
  assert.strictEqual(await f.locator('legend').textContent(), 'Which names have the problem?');
  // 1,000 names: 50 rows, «Show 50 more», the search over every row; the rows box at most half the screen; Send in view.
  assert.strictEqual(await f.locator('.ap-tick').count(), 50);
  assert.strictEqual((await f.locator('.ap-more').textContent()).trim(), 'Show 50 more');
  await f.locator('.ap-more').click();
  assert.strictEqual(await f.locator('.ap-tick').count(), 100);
  assert.ok(await page.evaluate(() => document.activeElement && document.activeElement.matches('dialog.help-sheet .ap-more')), 'the keyboard stays on the button');
  await searchFor(page, 'person 999');
  assert.deepStrictEqual(await shownKeys(page), [998]);
  await tick(page, 998).click();
  await searchFor(page, 'Person 3');
  await tick(page, 2).click();
  await searchFor(page, '');
  assert.strictEqual(await chosen(page), 'You chose 2 names of 1,000: Person 3, Person 999');
  // On a computer «They all have the problem» sits beside the search box.
  assert.ok(await page.evaluate(() => { const i = document.querySelector('dialog.help-sheet .ap-search input').getBoundingClientRect(); const b = document.querySelector('dialog.help-sheet .ap-all').getBoundingClientRect(); return Math.abs(i.top - b.top) < 4; }));
  assert.ok((await f.locator('.ap-rows').evaluate((r) => r.getBoundingClientRect().height)) <= 900 * 0.5 + 1);
  assert.deepStrictEqual(await smallTargets(page), []);
  assert.ok(await noSideScroll(page));
  assert.ok(await sendInView(page));
  await shot(page, 'r21-en-1366');
  await page.click('#help-send');
  await page.waitForFunction(() => !document.querySelector('dialog.help-sheet[open]'));
  await page.locator('.help-report [data-help-ticks="names"]').waitFor();
  assert.strictEqual((await page.textContent('.help-report [data-help-ticks="names"]')).trim(), 'Names: Person 3, Person 999');
  assert.strictEqual(posts, 1);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('two names made again: her page says «بتتعمل تاني: منى سامي، يوسف عادل», «القطع الجديدة بتتعمل (اسمين)», the card; English too', { timeout: 180000 }, async () => {
  const itemId = S.a.items[0].id;
  const pid = (await serverOrder(S.a)).problems.find((p) => p.itemId === itemId).id;
  await asOwner(`/api/admin/items/${itemId}`, 'PATCH', { status: 'queued', redoReason: 'الطباعة مش زي التصميم', redoKind: 'print', redoNote: '', redoPays: 'house', redoRows: [2, 17] });
  await asOwner(`/api/admin/orders/${S.a.id}/problems/${pid}`, 'PATCH', { status: 'solved', resolution: 'remade' });
  let { ctx, page } = await customerPage(S.a, 'ar', 360);
  const strip = (s) => String(s).replace(/[⁦-⁩؜]/g, '').trim();
  await page.locator('[data-help-again]').waitFor();
  assert.strictEqual(strip(await page.textContent('[data-item-again]')), 'بتتعمل تاني: منى سامي، يوسف عادل');
  assert.match(strip(await page.textContent('[data-help-again]')), /القطع الجديدة[\s\S]*كروت شخصية \(منى سامي، يوسف عادل\): بيتعملوا تاني دلوقتي/);
  assert.match(await page.textContent('.track-hint'), /القطع الجديدة بتتعمل \(اسمين\)/);
  const report = page.locator(`#help-report-${pid}`);
  assert.match(await report.textContent(), /الأسماء: منى سامي، يوسف عادل/);
  assert.match(await report.textContent(), /بيتعملوا تاني دلوقتي/);
  assert.doesNotMatch(await page.textContent('#content'), /بنعمل|بنعملهم/);
  assert.ok(await noSideScroll(page));
  await page.locator('[data-help-again]').scrollIntoViewIfNeeded();
  await shot(page, 'r23-ar-360');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
  ({ ctx, page } = await customerPage(S.a, 'en', 1366));
  assert.strictEqual(strip(await page.textContent('[data-item-again]')), 'Being made again: منى سامي، يوسف عادل');
  assert.match(await page.textContent('.track-hint'), /Your new pieces are being made \(2 names\)/);
  assert.ok(await noSideScroll(page));
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
