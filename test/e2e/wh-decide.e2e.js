'use strict';

// «الموافقات» → the warehouse's own cards (public/js/admin-warehouse-decide.js, drawn into the tab by
// public/js/admin-approvals.js; pictures wh-6 «في «الموافقات»: فرق جرد», wh-5 and ni-w4a; W-46, W-49, W-50, W-53,
// W-93) in the browser against a real server, with «المخزن» never opened: the storekeeper's count differences (what
// the system had, what he counted, the difference and its value, who and when) and his waste (the lines, the reason,
// the photo, the value) wait for Management; a printer's gap (sent, good, spoiled, missing, its photo, its value) is
// charged to the printer as the return is saved (no printing in house, picture 4a) and shows there too, not waiting
// and not on the tab's badge: «✓ المطبعة/الورشة تدفع» «من الأول», «خليها علينا» or «كل قطعة لوحدها». Management acts
// on each card: count again, approve, the gap shared piece by piece, waste rejected with his reason (asked in the page
// first). The storekeeper sees none of it. Arabic and English on a computer, Arabic on a phone; no raised dot on the
// Arabic tab, finger-size controls, no page errors. Screenshots: WH_SHOTS=<dir>.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { wholePage } = require('./wh-shot'); // (the docs' pictures)

const SHOTS = process.env.WH_SHOTS || '';
const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
let srv;
let browser;
let token;
let keeper;
const ids = {};
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const call = (url, method = 'GET', body, tk = token) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tk}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) }));
const asOwner = async (url, method = 'GET', body) => { const r = await call(url, method, body); assert.ok(r.status < 300, `${method} ${url}: ${r.status} ${JSON.stringify(r.json)}`); return r.json; };
const asKeeper = async (url, method = 'GET', body) => { const r = await call(url, method, body, keeper); assert.ok(r.status < 300, `${method} ${url}: ${r.status} ${JSON.stringify(r.json)}`); return r.json; };
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
const photo = () => sharp({ create: { width: 640, height: 480, channels: 3, background: { r: 196, g: 170, b: 140 } } }).jpeg().toBuffer();
async function addPhoto(noteId, tk) {
  const r = await fetch(`${srv.base}/api/admin/warehouse/notes/${noteId}/photos`, { method: 'POST', headers: { 'Content-Type': 'image/jpeg', Authorization: `Bearer ${tk}` }, body: await photo() });
  assert.ok(r.ok, `photo: ${r.status} ${await r.text()}`);
}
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
const shelfOf = async (materialId, variantId = '') => (await asOwner('/api/admin/warehouse')).items.find((x) => x.id === materialId).lines.find((l) => l.id === variantId).shelf;

test.before(async () => {
  srv = await startServer({ requireApproval: false });
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  const houseId = (await asOwner('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01012345678' })).id;
  const sup = (await asOwner('/api/admin/parties', 'POST', { name: 'شركة النيل للخامات' })).id;
  const mug = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'مج سيراميك أبيض', unit: 'piece', kind: 'blank', productId: 'mug', lowAt: 2, suppliers: [{ partyId: sup, price: 36 }] })).item;
  const carton = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'كرتونة صغيرة 20×20', unit: 'piece', kind: 'packaging', lowAt: 10, suppliers: [{ partyId: sup, price: 4 }] })).item;
  const [v11, v15] = mug.lines.map((l) => l.id);
  Object.assign(ids, { mug: mug.id, v11, v15, carton: carton.id });
  await asOwner('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: mug.id, qty: 1 }] });
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines: [
    { materialId: mug.id, variantId: v11, counted: 20, unitCost: 36 }, { materialId: mug.id, variantId: v15, counted: 0, unitCost: 36 },
    { materialId: carton.id, variantId: '', counted: 35, unitCost: 4 },
  ] });
  // The storekeeper, and Management's hand-over to Al Nour: 3 sent, back 1 good, 1 spoiled, 1 missing (a photo). The
  // gap is Al Nour's as the return is saved (no printing in house, picture 4a): nothing waits for Management.
  const r = await asOwner('/api/admin/staff', 'POST', { name: 'محمود حسن', username: 'mahmoud', roles: ['warehouse'] });
  await post('/api/admin/setup', { token: new URL(r.setupLink).searchParams.get('setup'), password: 'mahmoud-long-password' });
  keeper = (await (await post('/api/admin/login', { username: 'mahmoud', password: 'mahmoud-long-password' })).json()).token;
  const order = await mugOrder();
  const ho = (await asOwner('/api/admin/warehouse/handovers', 'POST', { itemId: order.items[0].id, houseId, due: '2027-01-05', lines: [{ materialId: mug.id, variantId: v11, qty: 3 }] })).note;
  const back = (await asKeeper(`/api/admin/warehouse/handovers/${ho.id}/back`, 'POST', { lines: [{ materialId: mug.id, variantId: v11, good: 1, spoiled: 1, missing: 1 }], note: 'الحرف مكسور' })).note;
  // (The storekeeper's answer carries no money; Management's list has it: 2 × EGP 36 on Al Nour, none ours.)
  assert.deepStrictEqual([back.status, back.decision.byDefault, 'chargedCost' in back.decision], ['done', true, false]);
  const charged = (await asOwner('/api/admin/warehouse/gaps')).charged.find((x) => x.id === back.id);
  assert.deepStrictEqual([charged.decision.chargedCost, charged.decision.wastedCost], [72, 0]);
  await addPhoto(back.id, keeper);
  ids.back = back;
  // His count: the carton 2 short, the big mug 2 over; both wait for Management («فرق الجرد محتاج موافقة»).
  const cnt = (await asKeeper('/api/admin/warehouse/counts', 'POST', { kind: 'free', lines: [{ materialId: carton.id, variantId: '' }, { materialId: mug.id, variantId: v15 }] })).note;
  await asKeeper(`/api/admin/warehouse/counts/${cnt.id}/lines`, 'POST', { lines: [{ materialId: carton.id, variantId: '', counted: 30 }, { materialId: mug.id, variantId: v15, counted: 2 }] });
  ids.count = cnt;
  // His waste: a mug broken on the shelf, with its photo.
  const w = (await asKeeper('/api/admin/warehouse/waste', 'POST', { lines: [{ materialId: mug.id, variantId: v11, qty: 1 }], reason: 'اتكسر وهو بيتشال' })).note;
  assert.strictEqual(w.status, 'waiting');
  await addPhoto(w.id, keeper);
  ids.waste = w;
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open({ who = 'owner', width = 1366, lang = 'ar' } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, deviceScaleFactor: 1, ...(phone ? { hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.boxes = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
  page.on('dialog', (d) => { page.boxes.push(d.message()); d.dismiss().catch(() => {}); });
  await page.goto(`${srv.base}/admin`);
  if (who !== 'owner') await page.fill('#username', who);
  await page.fill('#password', who === 'owner' ? 'secret' : `${who}-long-password`);
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  // («المخزن» is never opened: the cards need no warehouse tab.)
  await goTab(page, 'approvals');
  return { ctx, page };
}
const cards = async (page, n) => page.waitForFunction((k) => document.querySelectorAll('#apv-wh .whd-card').length === k, n);
const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(250); await wholePage(page, path.join(SHOTS, `${name}.png`)); } };
const plain = (s) => String(s == null ? '' : s).replace(/[‎‏⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();
const text = async (page, sel) => plain(await page.textContent(sel));
const photosIn = (page, sel) => page.waitForFunction((s) => { const imgs = [...document.querySelectorAll(`${s} img[data-whd-photo]`)]; return imgs.length && imgs.every((i) => i.src.startsWith('blob:') && i.naturalWidth > 0); }, sel);
/** The warehouse's controls on the tab shorter than 44 px (the Approvals tab's own rule for its cards). */
const small = (page) => page.evaluate(() => [...document.querySelectorAll('#apv-wh :is(button, a.btn, input:not([type=hidden]), select), dialog[open] :is(button, input:not([type=hidden]))')]
  .filter((el) => { const r = el.getBoundingClientRect(); return r.width && r.height && r.height < 44; }).map((el) => `${el.tagName}.${el.className} ${Math.round(el.getBoundingClientRect().height)}`));

test('Management, «المخزن» never opened: the count difference and the waste wait in «الموافقات»; the printer\'s gap, charged to it, shows there too, as in the pictures', async () => {
  const { ctx, page } = await open();
  await cards(page, 3);
  assert.match(await text(page, '#apv-wh .whd-head'), /المخزن: مستني قرارك/);
  // On the tab's badge (nothing else waits): the count and the waste, 2. The gap charged to Al Nour waits for nobody
  // (picture 4a), so it is not counted. No «مفيش حاجة مستنية موافقتك» under the cards.
  await page.waitForFunction(() => document.querySelector('#ap-count').textContent === '٢');
  assert.strictEqual(await page.locator('#tab-approvals [data-ap-empty]:visible').count(), 0);
  // #284 (replaces #224's chips under the warehouse's cards): one chip row on top for the whole page, counting the
  // warehouse's cards too: «الكل ٢ · طلبات الفريق ٠ · مرتجعات ٠ · المخزن ٢» (the charged gap counts nowhere).
  await page.waitForFunction(() => document.querySelectorAll('#tab-approvals [data-ap-group] small:not([hidden])').length === 4);
  assert.deepStrictEqual(await page.evaluate(() => {
    const wh = document.querySelector('#apv-wh').getBoundingClientRect();
    const chips = document.querySelector('#tab-approvals .apv-toolbar').getBoundingClientRect();
    return { chipsAbove: chips.bottom <= wh.top + 1, chips: [...document.querySelectorAll('#tab-approvals [data-ap-group]')].map((c) => c.textContent.trim()) };
  }), { chipsAbove: true, chips: ['الكل٢', 'طلبات الفريق٠', 'مرتجعات٠', 'المخزن٢'] });
  // The count: per line what the system had, what was counted, the difference and its value; who counted it.
  const cnt = await text(page, '#apv-wh [data-whd-count]');
  assert.match(cnt, /^فرق جرد/); // (no «مستني» in «الموافقات»: everything there waits, #284)
  assert.match(cnt, new RegExp(`${ids.count.no}، كرتونة صغيرة 20×20.*?٣٥ ?السيستم ?٣٠ ?اتعدّ ?−٥ ?٢٠ ج\\.م\\.`));
  assert.match(cnt, new RegExp(`${ids.count.no}، مج سيراميك أبيض.*?440 مل.*?٠ ?السيستم ?٢ ?اتعدّ ?\\+٢ ?٧٢ ج\\.م\\.`));
  assert.match(cnt, /عدّه محمود حسن النهارده/);
  assert.match(cnt, /آخر جرد للصنف ده: الجرد الأول/);
  assert.match(cnt, /السطور الـ٢ كلها: ?اعتمد الكل ?عِدّهم كلهم تاني ?ارفض الكل/);
  // The gap: sent, back, its value, the photo; charged to Al Nour already («من الأول»), Management can make it ours.
  // (No card of a gap waiting for a decision: a running server books every new gap to its printer or workshop.)
  assert.strictEqual(await page.locator('#apv-wh [data-whd-gap]').count(), 0);
  const gap = await text(page, `#apv-wh [data-whd-charged="${ids.back.id}"]`);
  for (const re of [/^فرق مطبعة\/ورشة ?الإدارة بس ?مش مستني قرار: اتسجل على المطبعة\/الورشة، والإدارة تقدر تغيّره ?اتسجل: المطبعة\/الورشة تدفع/,
    new RegExp(`مطبعة النور، ${ids.back.no}`), /اتسلم ٣ قطعة، رجع ١ سليم، ١ بايظ \(الحرف مكسور، بالصور\)، ١ ناقص\./, /٢ × ٣٦ ج\.م\. = ٧٢ ج\.م\./,
    /✓ المطبعة\/الورشة تدفع ?من الأول ?٧٢ ج\.م\. اتخصمت من اللي علينا لـ مطبعة النور، في كشف حسابها في «الموردين والمطابع والورش»\./,
    /علينا ?لو الغلط مش منهم \(مثلًا الملف اللي بعتناه كان غلط\): ٧٢ ج\.م\. بتتسجل هالك \(٥٤٠٠\)، وبترجع لحسابها\./, /كل قطعة لوحدها ?خليها علينا$/]) assert.match(gap, re);
  assert.match(await text(page, '#apv-wh [data-whd-charged] .whd-ch-now .on'), /^✓ المطبعة\/الورشة تدفع/, 'what is booked now is the one marked');
  // The waste: the lines, the reason, the value, the photo, who reported it.
  const w = await text(page, '#apv-wh [data-whd-waste]');
  for (const re of [new RegExp(`^هالك ?${ids.waste.no}، اتكسر وهو بيتشال`), /مج سيراميك أبيض.*?325 مل ×١، قيمته ٣٦ ج\.م\./, /سجّله محمود حسن النهارده/]) assert.match(w, re);
  await photosIn(page, '#apv-wh [data-whd-charged]');
  await photosIn(page, '#apv-wh [data-whd-waste]');
  // A photo: tap for the big one, tap again.
  await page.click('#apv-wh [data-whd-waste] [data-whd-zoom]');
  assert.strictEqual(await page.getAttribute('#apv-wh [data-whd-waste] [data-whd-zoom]', 'aria-pressed'), 'true');
  await page.click('#apv-wh [data-whd-waste] [data-whd-zoom]');
  // The house rules of the tab: no raised dot on the Arabic page, finger-size controls.
  assert.doesNotMatch(await text(page, '#tab-approvals'), /·/);
  assert.deepStrictEqual(await small(page), []);
  await shot(page, 'approvals-ar-1366');
  {
    const en = await open({ lang: 'en' });
    await cards(en.page, 3);
    const all = await text(en.page, '#apv-wh');
    for (const re of [/Warehouse: waiting for your decision/, /A count difference/, /35 ?System ?30 ?Counted ?−5 ?EGP 20/, /A printer’s or workshop’s gap ?Management only ?Not waiting for a decision/,
      /Booked: the printer or workshop pays/, /Sent 3 pieces; 1 good back, 1 spoiled \(.*with photos\), 1 missing\./, /✓ The printer or workshop pays ?By default ?EGP 72 came off what we owe مطبعة النور, on its statement in “Suppliers, printers & workshops”\./,
      /Ours ?When it was not their mistake/, /Decide per piece ?Make it ours/, /Approve the waste/]) assert.match(all, re);
    assert.doesNotMatch(all, /[«»]/);
    await photosIn(en.page, '#apv-wh [data-whd-charged]');
    await shot(en.page, 'approvals-en-1366');
    assert.deepStrictEqual(en.page.errors, []);
    await en.ctx.close();
  }
  {
    const ph = await open({ width: 360 });
    await cards(ph.page, 3);
    await photosIn(ph.page, '#apv-wh [data-whd-charged]');
    const wide = await ph.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(wide <= 1, `${wide}px sideways`);
    assert.deepStrictEqual(await small(ph.page), []);
    await shot(ph.page, 'approvals-ar-360');
    // Piece by piece fits too (it starts from what is charged now: the 2, in the page's digits).
    await ph.page.evaluate(() => { const d = document.querySelector('#tab-approvals [data-apv-fold="fyi"]'); if (d && !d.open) d.open = true; }); // («للعلم بس» is a fold now: #284)
    await ph.page.click('#apv-wh [data-whd-ch-per="1"]');
    await ph.page.waitForSelector('#apv-wh .whd-split');
    assert.strictEqual(await ph.page.inputValue('#apv-wh .whd-split [data-whd-key]'), '٢');
    assert.ok(await ph.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth) <= 1);
    assert.deepStrictEqual(await small(ph.page), []);
    assert.deepStrictEqual(ph.page.errors, []);
    await ph.ctx.close();
  }
  assert.deepStrictEqual(page.boxes, []);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Management acts on each card: count again, approve, the charged gap shared piece by piece, the waste rejected with his reason', async () => {
  const { ctx, page } = await open();
  await cards(page, 3);
  // The big mug: counted again (blind); the carton: approved, its difference in the stock.
  const k15 = JSON.stringify([ids.mug, ids.v15]);
  const kCarton = JSON.stringify([ids.carton, '']);
  await page.click(`#apv-wh [data-whd-line='${k15}'] [data-whd-cnt="again"]`);
  await page.waitForFunction((no) => [...document.querySelectorAll('#apv-wh .whd-flash')].some((x) => x.textContent.includes(`${no}: رجع يتعدّ تاني، جرد أعمى.`)), ids.count.no);
  let lines = (await asOwner(`/api/admin/warehouse/counts/${ids.count.id}`)).note.lines;
  assert.strictEqual(lines.find((l) => l.variantId === ids.v15).status, 'recount');
  assert.strictEqual(await page.locator('#apv-wh [data-whd-line]').count(), 1, 'one line left on the card');
  await page.click(`#apv-wh [data-whd-line='${kCarton}'] [data-whd-cnt="approve"]`);
  await page.waitForFunction((no) => [...document.querySelectorAll('#apv-wh .whd-flash')].some((x) => x.textContent.includes(`${no}: الفرق اتسجل في المخزن.`)), ids.count.no);
  await cards(page, 2);
  assert.strictEqual(await shelfOf(ids.carton), 30);
  // The gap, charged to Al Nour as it was saved (2 pieces, EGP 72), shared piece by piece: the table starts from what
  // is charged now (2, none ours); more than was lost is refused on the card; one piece Al Nour's, one our waste.
  await page.evaluate(() => { const d = document.querySelector('#tab-approvals [data-apv-fold="fyi"]'); if (d && !d.open) d.open = true; }); // («للعلم بس» is a fold now: #284)
  await page.click('#apv-wh [data-whd-ch-per="1"]');
  await page.waitForSelector('#apv-wh .whd-split [data-whd-key]');
  assert.match(await text(page, '#apv-wh .whd-split'), /بايظ \+ ناقص ?المطبعة\/الورشة تدفع ?هالك علينا.*٢ ?٠$/);
  assert.strictEqual(await page.inputValue('#apv-wh .whd-split [data-whd-key]'), '٢');
  await page.fill('#apv-wh .whd-split [data-whd-key]', '٥');
  assert.strictEqual(await text(page, '#apv-wh .whd-split [data-whd-waste]'), '—');
  await page.click('#apv-wh [data-whd-ch-split]');
  await page.waitForSelector('#apv-wh [data-whd-charged] .whd-msg');
  assert.match(await text(page, '#apv-wh [data-whd-charged] .whd-msg'), /في كل سطر، .*من صفر لحد البايظ والناقص بتوعه/);
  await page.fill('#apv-wh .whd-split [data-whd-key]', '١');
  assert.strictEqual(await text(page, '#apv-wh .whd-split [data-whd-waste]'), '١');
  await page.click('#apv-wh [data-whd-ch-split]');
  await page.waitForFunction((no) => [...document.querySelectorAll('#apv-wh .whd-flash')].some((x) => x.textContent.includes(`${no}:`)), ids.back.no);
  assert.match(plain(await page.$$eval('#apv-wh .whd-flash', (els) => els.map((x) => x.textContent).join(' | '))), new RegExp(`${ids.back.no}: مطبعة النور تتحمّل ٣٦ ج\\.م\\.، و٣٦ ج\\.م\\. هالك علينا\\.`));
  // Changed, it is his decision: the card leaves (only the waste is left), off the charged list, kept with who changed it.
  await cards(page, 1);
  assert.strictEqual(await page.locator('#apv-wh [data-whd-charged]').count(), 0);
  const gaps = await asOwner('/api/admin/warehouse/gaps');
  assert.deepStrictEqual([gaps.waiting, gaps.charged], [[], []]);
  const d = gaps.decided.find((x) => x.id === ids.back.id).decision;
  assert.deepStrictEqual([d.chargedCost, d.wastedCost, d.byDefault, d.changes.length], [36, 36, true, 1]);
  assert.deepStrictEqual(d.changes[0].was.map((l) => [l.charged, l.wasted]), [[2, 0]], 'what it was before he changed it: 2 pieces Al Nour\'s');
  // The waste: rejected, asked in the page first («سيبه» leaves it), with his reason.
  await page.fill('#apv-wh [data-whd-waste] .whd-why', 'الصورة مش باين فيها الكسر');
  await page.click('#apv-wh [data-whd-waste-ok="0"]');
  await page.waitForSelector('dialog.cc-ask[open]');
  assert.match(await text(page, 'dialog.cc-ask'), /ترفض الهالك ده؟.*القطع هتفضل على الرف زي ما هي\./);
  await page.click('dialog.cc-ask [data-cc-ask="no"]');
  await page.waitForSelector('dialog.cc-ask', { state: 'detached' });
  await cards(page, 1);
  await page.click('#apv-wh [data-whd-waste-ok="0"]');
  await page.click('dialog.cc-ask [data-cc-ask="ok"]');
  await page.waitForFunction((no) => [...document.querySelectorAll('#apv-wh .whd-flash')].some((x) => x.textContent.includes(`${no}: اترفض، ومفيش حاجة اتحركت.`)), ids.waste.no);
  await cards(page, 0);
  const w = (await asOwner('/api/admin/warehouse/waste')).notes.find((n) => n.id === ids.waste.id);
  assert.strictEqual(w.status, 'rejected');
  assert.strictEqual(await shelfOf(ids.mug, ids.v11), 17, 'nothing taken off: 20 less the 3 handed over');
  // Nothing waits any more: what was decided stays said, the warehouse's counter says none.
  assert.strictEqual(await page.locator('#apv-wh .whd-flash').count(), 4);
  assert.strictEqual((await asOwner('/api/admin/warehouse')).todo.countsWaiting || 0, 0);
  assert.deepStrictEqual(page.boxes, []);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the storekeeper: «طلباتي» has no warehouse cards, and the decisions are Management\'s alone', async () => {
  const { ctx, page } = await open({ who: 'mahmoud' });
  await page.waitForSelector('#tab-approvals .apv-lead');
  assert.strictEqual(await page.locator('#apv-wh').count(), 0);
  for (const [url, method, body] of [['/api/admin/warehouse/approvals', 'GET'], ['/api/admin/warehouse/gaps', 'GET'], [`/api/admin/warehouse/counts/${ids.count.id}/decide`, 'POST', { all: 'approve' }], [`/api/admin/warehouse/waste/${ids.waste.id}/decide`, 'POST', { approve: true }],
    [`/api/admin/warehouse/gaps/${ids.back.id}/change`, 'POST', { pays: 'house' }]]) {
    assert.strictEqual((await call(url, method, body, keeper)).status, 403, url);
  }
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
