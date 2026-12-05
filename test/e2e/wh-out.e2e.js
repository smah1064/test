'use strict';

// «المخزن» → «صرف» in the browser against a real server (public/js/admin-warehouse-out.js; picture wh-4; W-37 to W-41,
// W-52; #300, picture ni-w3: «صرف» is for packing only): the paid plain pieces on their cards («جاهز للصرف», «مستني
// الخامة» on the «to buy» list) and a returned ready-made piece; made work never there (printed T-shirts and mugs, the
// hoodie whose blank the workshop brings), said under the cards with a link to «المطابع والورش»; pieces of three orders
// chosen into the issue note and saved in the person's name, to our packing table with no «استلم» (one waiting for stock
// issued anyway: the shelf goes below zero); the ready piece used; «اتصرف بدون إذن» confirmed; a bulk issue of more
// cartons than the shelf has (a warning, issued anyway); the errors said (nothing chosen, a piece issued meanwhile); the
// storekeeper (the «المخزن» role) issues in his name, Finance only reads; the production card's helpers
// (window.AdminWarehouseOut: a made job with no button); both languages; on a phone nothing goes sideways; no page or
// console errors. WH_SHOTS=<dir> saves the screenshots (ar 1366, en 1366, ar 360, en 360).
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const { wholePage } = require('./wh-shot'); // (the docs' pictures)

const SHOTS = process.env.WH_SHOTS || '';
let srv;
let browser;
let token;
const M = {}; // the stock items' ids
const I = {}; // the order items' ids by name
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
async function addMember(name, username, roles) {
  const r = await asOwner('/api/admin/staff', 'POST', { name, username, roles });
  await post('/api/admin/setup', { token: new URL(r.setupLink).searchParams.get('setup'), password: `${username}-long-password` });
}
/** A paid order of one design; its item made ready to print (approved when it waits for our review). */
async function order(design, print, name) {
  const r = await (await post('/api/designs', { ...design, sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } })).json();
  assert.ok(r.files, JSON.stringify(r));
  for (const f of r.files) await fetch(`${srv.base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await art(...print) : await art(60, 72) });
  await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const proof = (await (await fetch(`${srv.base}/api/designs/${r.id}/proof`)).json()).proofHash;
  const o = await post('/api/orders', { customer: { name, phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash: proof } } });
  assert.strictEqual(o.status, 201, await o.clone().text());
  const body = await o.json();
  const it = body.items[0];
  if (it.status === 'review') await asOwner(`/api/admin/items/${it.id}/review`, 'POST', { action: 'approve' });
  return { id: it.id, no: body.number, designId: it.designId };
}
const TEE = [3600, 4800];
const MUG = [2590, 1049];
const tee = (color, size, qty, name) => order({ productId: 'tshirt', color, size, quantities: [{ color, size, qty }] }, TEE, name);
const mug = (name) => order({ productId: 'mug', color: 'white', size: '11oz' }, MUG, name);
/** #300: a plain glass sold unprinted (`qty` of them): what «صرف» issues, to our packing table. */
async function plain(product, qty, name) {
  const made = await (await post('/api/blanks', { productId: product.id, qty })).json();
  assert.ok(made.id, JSON.stringify(made));
  const q = await (await post('/api/cart/quote', { designIds: [made.id] })).json();
  const o = await post('/api/orders', { customer: { name, phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [made.id], expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
  const body = await o.json();
  return { id: body.items[0].id, no: body.number };
}
const re = (x) => new RegExp(String(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
let GA; // the plain glass of the picture's three orders
const shelfOf = async (materialId, variantId) => ((await asOwner(`/api/admin/warehouse/items/${materialId}`)).item.lines.find((l) => l.id === variantId) || {}).shelf;

// (W-95, the owner's correction of 3 Dec 2026: a ready-made piece only comes from a customer's return Management kept;
// nobody adds one by hand. Here 4 returned «best dad» mugs kept, as Management's decision leaves them.)
const returnedReady = (srv, { id, name, productId, designId, variantId, qty }) => srv.store.mutate((db) => {
  const at = new Date().toISOString();
  db.materials.push({ id, name, unit: 'piece', lowAt: null, suppliers: [], kind: 'ready', mode: 'stock', productId, designId, gift: true, returned: { noteId: 'rt-0', orderNo: 'POD-0999', itemId: 'it-0' }, variants: require('../../src/warehouse').savedVariants(db, require('../../src/products').getProduct(productId), []), createdAt: at });
  require('../../src/stock').addLot(db, { materialId: id, qty, unitCost: 10, date: at.slice(0, 10), source: 'readyReturn', at, id: `${id}-lot`, variantId });
});

test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  await addMember('محمود حسن', 'mahmoud', ['warehouse']);
  await addMember('منى سمير', 'mona', ['finance']);
  // (A production person: no longer anyone to pick on the note, #300.)
  await addMember('أحمد فوزي', 'ahmed', ['operations']);
  // (W-95: a printer the production supplies go to.)
  await asOwner('/api/admin/houses', 'POST', { name: 'مطبعة القاهرة', whatsapp: '01012345678' });
  const item = async (b) => (await asOwner('/api/admin/warehouse/items', 'POST', { unit: 'piece', ...b })).item;
  const glasses = (await (await fetch(`${srv.base}/api/products`)).json()).products.filter((p) => p.blank);
  assert.ok(glasses.length >= 2, 'two plain glass products');
  const glassProduct = glasses[1];
  GA = glasses[0];
  const items = {
    tee: await item({ name: 'تيشيرت قطن سادة', kind: 'blank', productId: 'tshirt', lowAt: 5 }),
    mug: await item({ name: 'مج سيراميك أبيض', kind: 'blank', productId: 'mug', lowAt: 3 }),
    dad: await (async () => { returnedReady(srv, { id: 'm-dad', name: 'مج مطبوع «أحسن أب في الدنيا»', productId: 'mug', designId: 'lib-dad', variantId: 'white|11oz', qty: 4 }); return (await asOwner('/api/admin/warehouse/items/m-dad')).item; })(),
    hood: await item({ name: 'هودي سادة', kind: 'blank', productId: 'hoodie', mode: 'house' }),
    carton: await item({ name: 'كرتونة صغيرة 20×20', kind: 'packaging', lowAt: 50 }),
    film: await item({ name: 'فيلم DTF رول 60 سم', unit: 'roll', kind: 'supply', lowAt: 4 }),
    // (A plain glass sold unprinted: made by nobody, so done with nothing issued it is «اتصرف بدون إذن»; a job back from
    // a printer with no slip is flagged on its own since W-96, test/e2e/wh-noslip.e2e.js.)
    glass: await item({ name: 'كوباية زجاج سادة', kind: 'blank', productId: glassProduct.id }),
    // (#300: the picture's three plain orders.)
    glassA: await item({ name: 'كانز زجاج سادة', kind: 'blank', productId: GA.id }),
  };
  for (const [k, v] of Object.entries(items)) M[k] = v.id;
  // The first count: black L 4, black 2XL none, white M 30; 10 blank mugs; 4 ready «best dad» mugs; 35 cartons; 3 rolls.
  // (#300: the plain glasses: 5 of the picture's, 10 of the others.)
  const counted = { tee: { 'black|L': 4, 'white|M': 30 }, mug: { 'white|11oz': 10, 'white|15oz': 0 }, carton: { '': 35 }, film: { '': 3 }, glass: Object.fromEntries(items.glass.lines.map((l) => [l.id, 10])), glassA: Object.fromEntries(items.glassA.lines.map((l) => [l.id, 5])) }; // (the returned «best dad» mugs need no first count)
  const lines = [];
  for (const k of Object.keys(counted)) for (const l of items[k].lines) lines.push({ materialId: M[k], variantId: l.id, counted: counted[k][l.id] || 0, unitCost: 10 });
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines });
  for (const [p, m] of [['tshirt', 'tee'], ['mug', 'mug'], ['hoodie', 'hood'], [glassProduct.id, 'glass'], [GA.id, 'glassA']]) await asOwner(`/api/admin/recipes/${p}`, 'PUT', { recipe: [{ materialId: M[m], qty: 1 }] });
  // The orders, oldest first. Printed T-shirts (made at printers & workshops: never on «صرف», #300), then the picture's
  // three plain glasses (2 and 3 on the shelf of 5, the third waiting for its blank).
  I.blackL = await tee('black', 'L', 2, 'ليلى سمير');
  I.black2xl = await tee('black', '2XL', 2, 'كريم عادل');
  I.g1 = await plain(GA, 2, 'نور حسن');
  I.g2 = await plain(GA, 3, 'هبة محمود');
  I.g3 = await plain(GA, 2, 'عادل كمال');
  I.dad = await mug('سارة أحمد');
  srv.store.mutate((db) => { db.designs[I.dad.designId].readyFrom = 'lib-dad'; }); // (a ready design, added unchanged)
  I.hoodie = await order({ productId: 'hoodie', color: 'black', size: 'L' }, [3150, 3150], 'عمر خالد');
  const made = await (await post('/api/blanks', { productId: glassProduct.id, qty: 1 })).json();
  const q = await (await post('/api/cart/quote', { designIds: [made.id] })).json();
  const glassOrder = await (await post('/api/orders', { customer: { name: 'نادية فؤاد', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [made.id], expectedTotal: q.total })).json();
  I.used = { id: glassOrder.items[0].id, no: glassOrder.number };
  await asOwner(`/api/admin/items/${I.used.id}`, 'PATCH', { status: 'printed' }); // (done with nothing issued)
  I.keeper = await plain(glassProduct, 1, 'يوسف علي');
  I.card = await plain(glassProduct, 1, 'رنا حسين');
  I.late = await plain(glassProduct, 1, 'مريم طارق');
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
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
  await page.goto(`${srv.base}/admin`);
  if (who !== 'owner') await page.fill('#username', who);
  await page.fill('#password', who === 'owner' ? 'secret' : `${who}-long-password`);
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'warehouse');
  await page.waitForSelector('#wh-root .parts [data-wh-view="out"]');
  await page.click('#wh-root .parts [data-wh-view="out"]');
  await page.waitForSelector('#wh-root .wh-o-cards');
  return { ctx, page };
}
const card = (page, item) => page.locator(`#wh-root [data-wh-out-card="${item.id}"]`);
const text = (page, sel = '#wh-root') => page.textContent(sel);
// (#233: a note's number in a sentence is wrapped in invisible isolates, U+2066 … U+2069; the words are read without them.)
const toast = async (page, re) => {
  await page.waitForFunction((src) => [...document.querySelectorAll('#toast-root .toast')].some((x) => new RegExp(src).test(x.textContent.replace(/[\u2066-\u2069]/g, ''))), re.source, { timeout: 10000 });
};
async function sideways(page, where) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 1, `${where}: ${wide}px sideways`);
  const over = await page.$$eval('#wh-root .wcard, #wh-root .pcard, #wh-root .btn, #wh-root select, #wh-root input', (els) => els.filter((e) => e.offsetParent && (e.getBoundingClientRect().right > window.innerWidth + 1 || e.getBoundingClientRect().left < -1)).map((e) => e.className));
  assert.deepStrictEqual(over, [], `${where}: past the edge`);
}
/** The picture's state: three orders chosen for the note (one of them waiting for stock), 50 cartons typed for bulk. */
async function asInPicture(page, lang) {
  for (const x of [I.g1, I.g2, I.g3]) await card(page, x).locator('[data-wh-out-issue]').click();
  await page.waitForSelector('#wh-root .wh-o-note table.wt');
  // (W-95: packaging is issued from its own choice, «صرف تغليف».)
  await page.click('#wh-root [data-wh-out-bulkmode="packing"]');
  await page.waitForSelector('#wh-root [data-wh-out-bulkmode="packing"][aria-pressed="true"]');
  await page.selectOption('#wh-root [data-wh-out-bulk="key"]', { label: 'كرتونة صغيرة 20×20' });
  await page.fill('#wh-root [data-wh-out-bulk="qty"]', lang === 'ar' ? '٥٠' : '50');
  await page.waitForSelector('#wh-root [data-wh-out-bulkmsg] .rule.warn');
}

test('the look, as the picture: going to packing, made work not here, one note with three orders to our packing table, «اتصرف بدون إذن», the bulk warning; ar and en, computer and phone', async () => {
  for (const [lang, width] of [['ar', 1366], ['en', 1366], ['ar', 360], ['en', 360]]) {
    const { ctx, page } = await open({ lang, width });
    const all = await text(page);
    const A = lang === 'ar';
    // (#300, picture ni-w3: the plain pieces and the ready-made ones, going to packing.)
    assert.match(await text(page, '#wh-root .wh-o-cards h2'), A ? /رايحين للتغليف\s*القطع السادة والقطع الجاهزة المرتجعة بس: بتتصرف لترابيزة التغليف/ : /Going to packing\s*Plain items and returned ready-made pieces only: issued to the packing table/);
    const g1 = await card(page, I.g1).textContent();
    assert.match(g1, new RegExp(`${I.g1.no} · ${re(A ? GA.name.ar : GA.name.en).source}`));
    assert.match(g1, A ? /× ٢/ : /× 2/);
    assert.match(g1, A ? /مدفوع · سادة: من غير طباعة/ : /Paid · Plain: no printing/);
    assert.match(g1, A ? /على الرف ٥، المحجوز ليه: قطعتين\s*جاهز للصرف/ : /Shelf 5 · reserved for it: 2 pieces\s*Ready to issue/);
    assert.match(await card(page, I.g1).locator('[data-wh-out-issue]').textContent(), A ? /اصرف ٢/ : /Issue 2/);
    assert.match(await card(page, I.g3).textContent(), A ? /مستني الخامة السادة\s*على الرف ٥، في قائمة الشراء/ : /Waiting for its blank\s*Shelf 5 · on the “to buy” list/);
    assert.match(await card(page, I.g3).locator('[data-wh-out-issue]').textContent(), A ? /اصرف برضه/ : /Issue anyway/);
    const dad = await card(page, I.dad).textContent();
    assert.match(dad, A ? /فيه قطعة جاهزة مرتجعة مطابقة ✓\s*استخدمها بدل ما تتبعت لمطبعة أو ورشة: ٤ قطع/ : /A matching returned ready-made piece ✓\s*Use it instead of sending it to a printer or workshop: 4 pieces/);
    assert.match(dad, A ? /مدفوع · قطعة جاهزة مرتجعة/ : /Paid · A returned ready-made piece/);
    assert.match(await card(page, I.dad).locator('[data-wh-out-ready]').textContent(), A ? /استخدم القطعة الجاهزة/ : /Use the ready-made piece/);
    // (#300, F4: made work is not here: printed T-shirts, nor the hoodie whose blank the workshop brings; said under the
    // cards, with the way to «المطابع والورش».)
    for (const x of [I.blackL, I.black2xl, I.hoodie]) assert.strictEqual(await card(page, x).count(), 0, `${x.no}: made at a printer or workshop`);
    assert.strictEqual(await card(page, I.used).count(), 0, 'made already: not a card');
    assert.match(await text(page, '#wh-root .wh-o-made'), A ? /الشغل اللي بيتعمل عند المطابع والورش مش هنا: خامته السادة بتخرج مع «إرسال للمطبعة\/الورشة» على إيصال تسليم، ومفيش «اصرف» على كارته\./ : /Work made at printers & workshops is not here: its blanks leave with “Send to printer or workshop” on a hand-over slip, and its card has no “Issue” button\./);
    assert.match(await page.locator('#wh-root .wh-o-made [data-wh-view="ws"]').textContent(), A ? /رايحة للمطابع والورش ←/ : /Going to printers & workshops →/);
    // (#282 W4: nothing is printed at our place.)
    assert.doesNotMatch(all, /مستني الطباعة|بيتطبع دلوقتي|waiting to print|printing now/i);
    // «اتصرف بدون إذن» and the bulk issue's next number.
    assert.match(await text(page, '#wh-root .wh-o-used'), new RegExp(`${I.used.no} · كوباية زجاج سادة`));
    assert.match(await text(page, '#wh-root .wh-o-used h2'), A ? /للقطع السادة والجاهزة بس/ : /Plain and ready-made pieces only/);
    assert.match(all, /BLK-0001/);
    assert.match(all, /OUT-0001/);
    if (A) assert.doesNotMatch(all, /[٠-٩] ·|· [٠-٩]/, 'no «·» by an Arabic number');
    await asInPicture(page, lang);
    const note = await text(page, '#wh-root .wh-o-note');
    assert.match(note, A ? /٣ طلبات/ : /3 orders/);
    assert.match(note, /OUT-0001/);
    assert.doesNotMatch(note, /OUT-0002|–/, 'one note for the three orders');
    // (#300: to our packing table, with no «استلم» from production people; W-95: no printing room.)
    assert.strictEqual(await page.locator('#wh-root [data-wh-out-taker]').count(), 0, 'no one to pick');
    assert.match(note, A ? /لفين\s*ترابيزة التغليف عندنا/ : /To\s*Our packing table/);
    assert.match(note, A ? /مفيش «استلم» من ناس الإنتاج: الإذن ده للتغليف بس\./ : /No “Taken by” from production people: this note is for packing only\./);
    assert.doesNotMatch(await text(page), /غرفة الطباعة|Printing room|printing room/);
    assert.match(note, A ? /المجموع\s*٧/ : /Total\s*7/, '2 + 3 + 2 pieces');
    assert.match(note, A ? /صرف\s*الإدارة/ : /Issued by\s*Management/, 'in the name of whoever is signed in');
    assert.match(await text(page, '#wh-root [data-wh-out-bulkmsg]'), A ? /على الرف ٣٥ بس: هتتصرف برضه، والرصيد هيبقى −١٥/ : /Only 35 on the shelf: it is issued anyway, and the balance shows −15/);
    assert.match(await text(page, '#wh-root .wh-o-bulk'), A ? /التغليف عندنا/ : /our packing/i, 'packaging goes to our packing');
    if (width < 1000) await sideways(page, `${lang} ${width}`);
    if (SHOTS) {
      await wholePage(page, path.join(SHOTS, `out-${lang}-${width}.png`));
    }
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});

test('Management issues three orders on one note to our packing table (one waiting for stock: below zero), uses the ready piece, confirms one used without a note, and issues 50 cartons in bulk', async () => {
  const { ctx, page } = await open();
  // Nothing chosen: the button waits; a piece chosen twice comes off again.
  assert.ok(await page.locator('#wh-root [data-wh-out-save]').isDisabled());
  await card(page, I.g1).locator('[data-wh-out-issue]').click();
  assert.match(await card(page, I.g1).locator('[data-wh-out-issue]').textContent(), /في الإذن ✓/);
  await card(page, I.g1).locator('[data-wh-out-issue]').click();
  assert.match(await text(page, '#wh-root .wh-o-note'), /اختار القطع من الكروت/);
  // The three of the picture, one taken off with its ✕ and put back.
  for (const x of [I.g1, I.g2, I.g3]) await card(page, x).locator('[data-wh-out-issue]').click();
  await page.click(`#wh-root .wh-o-note [data-wh-out-drop="${I.g2.id}"]`);
  assert.doesNotMatch(await text(page, '#wh-root .wh-o-note'), new RegExp(I.g2.no));
  await card(page, I.g2).locator('[data-wh-out-issue]').click();
  // (#300: nobody to pick: saved at once, to our packing table.)
  await page.click('#wh-root [data-wh-out-save]');
  await toast(page, /اتسجل الصرف: OUT-0001(?![،0-9–-])/);
  assert.ok(await page.evaluate(() => [...document.querySelectorAll('#toast-root .toast')].some((x) => x.textContent.includes('\u2066OUT-0001\u2069'))), '#233: the number kept left to right');
  await page.waitForSelector('#wh-root .wh-o-saved');
  for (const x of [I.g1, I.g2, I.g3]) assert.strictEqual(await card(page, x).count(), 0, `${x.no} issued`);
  const latest = await text(page, '#wh-root .wh-o-latest');
  assert.match(latest, new RegExp(`OUT-0001[\\s\\S]*${I.g1.no}، ${I.g2.no} و١ كمان`), 'its orders: the first two, then how many more');
  assert.doesNotMatch(latest, /استلم/, 'no one took them from production');
  const notes = (await asOwner('/api/admin/warehouse/out')).notes;
  const one = notes.filter((n) => n.type === 'issue');
  assert.strictEqual(one.length, 1, 'one note');
  assert.deepStrictEqual([one[0].no, one[0].by, one[0].takenBy, one[0].to], ['OUT-0001', 'owner', undefined, 'packing']);
  assert.deepStrictEqual(one[0].items.map((x) => x.orderNo), [I.g1.no, I.g2.no, I.g3.no], 'the oldest order first, as the note showed them');
  const gl = one[0].lines[0];
  assert.strictEqual(await shelfOf(gl.materialId, gl.variantId), -2, 'zero stock never stops: issued anyway, the shelf below zero (5 − 7)');
  assert.strictEqual(await shelfOf(M.tee, 'black|L'), 4, 'the printed T-shirts\' blanks wait for their slips');
  // The ready piece: asked first, then issued (an OUT note marked ready).
  await card(page, I.dad).locator('[data-wh-out-ready]').click();
  await page.waitForSelector('dialog.ask-form[open]');
  assert.match(await page.textContent('dialog.ask-form'), new RegExp(`تستخدم القطعة الجاهزة لطلب ${I.dad.no}`));
  await page.click('dialog.ask-form button[value="ok"]');
  await toast(page, /OUT-0002: القطعة الجاهزة اتصرفت/);
  await page.waitForFunction((id) => !document.querySelector(`#wh-root [data-wh-out-card="${id}"]`), I.dad.id);
  assert.strictEqual(await shelfOf(M.dad, 'white|11oz'), 3);
  // «اتصرف بدون إذن» confirmed.
  await page.click(`#wh-root [data-wh-out-confirm="${I.used.id}"]`);
  await toast(page, /اتأكد: OUT-0003/);
  await page.waitForFunction(() => /مفيش حاجة اتصرفت من غير إذن/.test(document.querySelector('#wh-root .wh-o-used').textContent));
  // W-95: production supplies to a printer or workshop by name: nobody chosen is said; the film to مطبعة القاهرة.
  await page.click('#wh-root [data-wh-out-bulk-go]');
  await page.waitForSelector('#wh-root [data-wh-out-err]:not([hidden])');
  assert.match(await text(page, '#wh-root [data-wh-out-err]'), /اختار المطبعة أو الورشة الأول/);
  assert.deepStrictEqual(await page.$$eval('#wh-root [data-wh-out-bulk="key"] option', (os) => os.map((o) => o.textContent).filter((x) => !/اختار/.test(x))), ['فيلم DTF رول 60 سم'], 'production supplies only: never a blank');
  await page.selectOption('#wh-root [data-wh-out-bulk="house"]', { label: 'مطبعة القاهرة' });
  await page.selectOption('#wh-root [data-wh-out-bulk="key"]', { label: 'فيلم DTF رول 60 سم' });
  await page.fill('#wh-root [data-wh-out-bulk="qty"]', '١');
  await page.click('#wh-root [data-wh-out-bulk-go]');
  await toast(page, /BLK-0001: .*لـ\s?مطبعة القاهرة/);
  await page.waitForFunction(() => /BLK-0002/.test(document.querySelector('#wh-root .wh-o-bulk h2').textContent));
  assert.strictEqual(await shelfOf(M.film, ''), 2);
  assert.match(await text(page, '#wh-root .wh-o-latest'), /BLK-0001[\s\S]*مطبعة القاهرة/);
  // What it gives back: from what it holds of ours, back on the shelf.
  await page.click('#wh-root [data-wh-out-bulkmode="back"]');
  await page.selectOption('#wh-root [data-wh-out-bulk="house"]', { label: 'مطبعة القاهرة' });
  await page.selectOption('#wh-root [data-wh-out-bulk="key"]', { label: 'فيلم DTF رول 60 سم' });
  await page.waitForFunction(() => /معاهم ١ منه من عندنا/.test(document.querySelector('#wh-root [data-wh-out-bulkmsg]').textContent));
  await page.fill('#wh-root [data-wh-out-bulk="qty"]', '٠٫٥');
  await page.click('#wh-root [data-wh-out-bulk-go]');
  await toast(page, /BLK-0002: .*رجعت من مطبعة القاهرة/);
  assert.strictEqual(await shelfOf(M.film, ''), 2.5);
  // «صرف تغليف»: nothing chosen is said; then more cartons than the shelf has: issued anyway.
  await page.click('#wh-root [data-wh-out-bulkmode="packing"]');
  await page.waitForSelector('#wh-root [data-wh-out-bulkmode="packing"][aria-pressed="true"]');
  await page.click('#wh-root [data-wh-out-bulk-go]');
  await page.waitForSelector('#wh-root [data-wh-out-err]:not([hidden])');
  assert.match(await text(page, '#wh-root [data-wh-out-err]'), /اختار الصنف الأول/);
  await page.selectOption('#wh-root [data-wh-out-bulk="key"]', { label: 'كرتونة صغيرة 20×20' });
  await page.click('#wh-root [data-wh-out-bulk-go]');
  assert.match(await text(page, '#wh-root [data-wh-out-err]'), /اكتب الكمية/);
  await page.fill('#wh-root [data-wh-out-bulk="qty"]', '٥٠');
  assert.match(await text(page, '#wh-root [data-wh-out-bulkmsg]'), /−١٥/);
  await page.press('#wh-root [data-wh-out-bulk="qty"]', 'Enter');
  await toast(page, /BLK-0003/);
  await page.waitForFunction(() => /BLK-0004/.test(document.querySelector('#wh-root .wh-o-bulk h2').textContent));
  assert.strictEqual(await shelfOf(M.carton, ''), -15);
  const blk = (await asOwner('/api/admin/warehouse/out')).notes.find((n) => n.no === 'BLK-0003');
  assert.deepStrictEqual([blk.to, blk.lines[0].qty], ['packing', 50]);
  const buy = (await asOwner('/api/admin/warehouse/tobuy')).lines;
  assert.ok(buy.some((l) => l.materialId === M.carton), 'the cartons on the «to buy» list');
  // Two pieces on the note, one issued meanwhile (someone else): the server names that order and issues neither; the
  // note keeps the other one.
  for (const x of [I.late, I.card]) await card(page, x).locator('[data-wh-out-issue]').click();
  await asOwner('/api/admin/warehouse/issue', 'POST', { itemId: I.late.id });
  const before = (await asOwner('/api/admin/warehouse/out')).notes.length;
  await page.click('#wh-root [data-wh-out-save]');
  await toast(page, new RegExp(`طلب ${I.late.no}: خاماتها السادة اتصرفت قبل كده`));
  await page.waitForFunction((id) => !document.querySelector(`#wh-root [data-wh-out-card="${id}"]`), I.late.id);
  assert.strictEqual((await asOwner('/api/admin/warehouse/out')).notes.length, before, 'checked before anything changed');
  assert.match(await card(page, I.card).locator('[data-wh-out-issue]').textContent(), /في الإذن ✓/, 'still on the note');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the storekeeper (the «المخزن» role) issues in his own name; Finance sees the list with no buttons, no note and no bulk issue', async () => {
  {
    const { ctx, page } = await open({ who: 'mahmoud' });
    assert.match(await text(page, '#wh-root .wh-o-note'), /صرف\s*محمود حسن/);
    assert.match(await text(page, '#wh-root .wh-o-note'), /لفين\s*ترابيزة التغليف عندنا/);
    assert.strictEqual(await card(page, I.hoodie).count(), 0, '#300: the workshop\'s blank of a made job: on its production card, not here');
    assert.match(await text(page, '#wh-root .wh-o-made'), /الشغل اللي بيتعمل عند المطابع والورش مش هنا/);
    await card(page, I.keeper).locator('[data-wh-out-issue]').click();
    await page.click('#wh-root [data-wh-out-save]');
    await toast(page, /اتسجل الصرف: OUT-/);
    const n = (await asOwner('/api/admin/warehouse/out')).notes.find((x) => x.orderNo === I.keeper.no);
    assert.deepStrictEqual([n.by, n.takenBy, n.to], ['محمود حسن', undefined, 'packing']);
    assert.strictEqual(await page.locator('#wh-root .wh-o-bulk').count(), 1, 'he may issue in bulk (started ticked)');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
  {
    const { ctx, page } = await open({ who: 'mona', lang: 'en' });
    assert.ok(await card(page, I.card).count(), 'she sees the pieces');
    assert.strictEqual(await page.locator('#wh-root [data-wh-out-issue], #wh-root [data-wh-out-ready], #wh-root [data-wh-out-confirm]').count(), 0, 'but issues nothing');
    assert.strictEqual(await page.locator('#wh-root .wh-o-note').count(), 0);
    assert.strictEqual(await page.locator('#wh-root .wh-o-bulk').count(), 0);
    assert.match(await text(page), /Issuing is for the storekeeper/);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});

test('for the production card: window.AdminWarehouseOut names a piece\'s warehouse line and buttons, and issues it; a made job has no button (#300, F4)', async () => {
  const { ctx, page } = await open({ lang: 'en' });
  const r = await page.evaluate(async ([cardId, hoodieId, onShelfId, shortId]) => {
    const W = window.AdminWarehouseOut;
    const d = await W.data();
    const e = W.entryFor({ id: cardId, status: 'queued' }, d);
    const h = W.entryFor({ id: hoodieId, status: 'queued' }, d);
    const m1 = W.entryFor({ id: onShelfId, status: 'queued' }, d);
    const m2 = W.entryFor({ id: shortId, status: 'queued' }, d);
    const out = { line: W.lineHtml(e), acts: W.actionsHtml(e), house: W.lineHtml(h), houseActs: W.actionsHtml(h), none: W.entryFor({ id: 'nope', status: 'printed' }, d),
      made: [W.lineHtml(m1), W.actionsHtml(m1), W.lineHtml(m2), W.actionsHtml(m2)] };
    // (Drawn outside «المخزن», its button issues the piece at once.)
    const box = document.createElement('div');
    box.innerHTML = out.acts;
    document.body.appendChild(box);
    const done = await W.click({ target: box.querySelector('[data-wh-out-issue]') }, d);
    out.note = done && done.no;
    box.remove();
    return out;
  }, [I.card.id, I.hoodie.id, I.blackL.id, I.black2xl.id]);
  assert.match(r.line, /class="whm wh-oline"/);
  assert.match(r.line, /Ready to issue/);
  assert.match(r.acts, new RegExp(`data-wh-out-issue="${I.card.id}"[^>]*>Issue 1<`));
  assert.match(r.house, /The printer or workshop brings the blank/);
  assert.strictEqual(r.houseActs, '');
  // (A printed T-shirt: nothing while its blank is on the shelf; «مستني الخامة السادة» when it isn't; never «اصرف».)
  assert.deepStrictEqual([r.made[0], r.made[1], r.made[3]], ['', '', '']);
  assert.match(r.made[2], /Waiting for its blank/);
  assert.doesNotMatch(r.made[2], /data-wh-out-issue/);
  assert.strictEqual(r.none, null);
  assert.match(r.note, /^OUT-\d{4}$/);
  assert.ok((await asOwner('/api/admin/warehouse/out')).notes.some((n) => n.no === r.note && n.orderNo === I.card.no));
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
