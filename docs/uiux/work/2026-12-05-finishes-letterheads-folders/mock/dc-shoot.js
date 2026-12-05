// Dashboard Lot C (dc-), #340: shoots the lot's KEY frames (Management's change of plan, 6 Dec 2026: key screens only,
// at most seven): d32, d33, d35, d38, d40, d57, d58. One command:
//
//   cd /home/user/test && S=<the lot's scratch folder> && . $S/env.sh && DA_BASE=http://127.0.0.1:4706 DA_SCRATCH=$S \
//     NODE_PATH=/opt/node-tools/node_modules node docs/uiux/work/2026-12-05-finishes-letterheads-folders/mock/dc-shoot.js
//   (… dc-shoot.js d33 d40   shoots only those frames;  … dc-shoot.js --all   every frame the script can draw: the states
//    and twins of the first plan, d32 … d48, d57, d58, with their extra views. Not asked for now: notes-dc.md.)
//
// Needs the lot's local copy running (bash mock/da-serve.sh <scratch folder> 4706; from nothing: bash mock/da-seed.sh …, then
// node mock/dc-seed.js once: the seller of blanks and the stock item «كارت أسود للفولدرات»).
// Every frame: today's page as the role sees it → the sample's facts put into the page's own answers (da-lib.js `patch`) →
// the shared files and the lot's own (dc.css, dc-data.js, dc-frames.js) → the new parts drawn over the page → the checks →
// the PNG (device scale 2). Nothing is saved on the copy; the live site is never opened.
const L = require('./da-lib.js');
const fs = L.fs, path = L.path, D = L.D;
const C = require('./dc-data.js');
const OWN = ['dc.css', 'dc-data.js', 'dc-frames.js'];
const seed = L.seed();
const ALNOUR = seed.houses.alnour, ALSALAM = seed.houses.alsalam;
const CARD = seed.dc && seed.dc.card;
const O47 = seed.orders['1047'].id, O42 = seed.orders['1042'].id;
const name = (f, extra) => f.id + '-' + f.lang + '-' + f.w + (extra || '');
let NAMES = null;   // today's product names (the site's own), read once from the copy's public answer
let failed = 0;
let ALL = false;   // --all: the frames and extra views beyond the key seven

// ---------- the checks ----------
// What da-lib.js's check reports about TODAY'S OWN parts used as they are (not this lot's to change; listed in notes-dc.md):
const KNOWN = [
  [/^dimmed by opacity \(0\.70\): small /, 'today\'s `.na-chip small` (the count in a chip) is drawn at opacity .7'],
  [/^text under 12 px \(11\.6667\): small /, 'today\'s `.na-chip small` (the count in a chip) is 11.67 px'],
  [/^target under 44 px: (\.check-chip|input) .* \d+x42$/, 'today\'s `.pr-kinds label.check-chip` is 42 px high on a phone (today\'s own tick beside them is the same)'],
  [/^target under 40 px: \.na-chip/, 'today\'s `.na-chip` is 36 px high at desk width'],
  [/^target under 40 px: \.btn\.btn-sm/, 'today\'s `.btn.btn-sm` in a card\'s head at desk width'],
  [/^target under 4[04] px: .*\.fin-link/, 'today\'s `.fin-link` (32 px; 44 px on a phone by d-shared.css)']
];
const seenKnown = new Set();
async function save(page, file, o = {}) {
  await page.waitForTimeout(250);
  let fails = await L.check(page, o);
  fails = fails.filter((x) => { const k = KNOWN.find((k) => k[0].test(x)); if (k) seenKnown.add(k[1]); return !k; });
  // a word that is in no table: D_SHARED.t writes it as [key]
  const raw = await page.evaluate(() => [...document.querySelectorAll('[data-d]')].map((r) => (r.textContent.match(/\[[a-z]+\.[A-Za-z.]+\]/g) || []).join(' ')).filter(Boolean));
  if (raw.length) fails.push('a word with no entry: ' + raw.join(' '));
  if (o.clipTo) o.clip = await clipOf(page, o.clipTo);
  const buf = await page.screenshot(Object.assign({ type: 'png' }, o.clip ? { clip: o.clip } : {}));
  const h = buf.readUInt32BE(20), w = buf.readUInt32BE(16);
  if (h > 7900) fails.push('taller than 7,900 px: ' + h);
  fs.mkdirSync(L.IMG, { recursive: true });
  fs.writeFileSync(path.join(L.IMG, file + '.png'), buf);
  console.log((fails.length ? 'FAIL ' : 'ok   ') + file + '  ' + w + 'x' + h + '  ' + Math.round(buf.length / 1024) + ' KB' + (fails.length ? '\n       ' + fails.join('\n       ') : ''));
  if (fails.length) failed++;
}
/** The whole page in one screen (the viewport grows to the page), so that a part of it can be framed. */
async function whole(page) {
  await page.setViewportSize({ width: page.w, height: page.h });
  await page.waitForTimeout(120);
  const h = await page.evaluate(() => { window.scrollTo(0, 0); return Math.ceil(document.documentElement.scrollHeight); });
  await page.setViewportSize({ width: page.w, height: Math.max(h, page.h) });
  await page.waitForTimeout(200);
}
/** A frame of the page: from the top of `from` (or the page's top) to the bottom of `to`, with a margin. Full width. */
async function clipOf(page, o) {
  const r = await page.evaluate((o) => {
    const a = o.from ? document.querySelector(o.from) : null, b = document.querySelector(o.to);
    if (!b) return null;
    const top = a ? a.getBoundingClientRect().top + scrollY : 0, bottom = b.getBoundingClientRect().bottom + scrollY;
    return { top, bottom };
  }, o);
  if (!r) throw new Error('nothing to frame: ' + o.to);
  const pad = o.pad == null ? 16 : o.pad;
  const vp = page.viewportSize();
  const y = Math.max(0, Math.floor(r.top - (o.from ? pad : 0)));
  return { x: 0, y, width: vp.width, height: Math.min(vp.height - y, Math.ceil(r.bottom + pad - y)) };
}
/** A dialog's own height on the screen: the viewport grows until the dialog does not scroll (never under the true screen). */
async function fitDialog(page) {
  const need = await page.evaluate(() => { const d = document.querySelector('dialog[open]'); return d ? Math.ceil(d.scrollHeight + 34) : 0; });
  await page.setViewportSize({ width: page.w, height: Math.max(need, page.h) });
  await page.waitForTimeout(200);
}
async function ready(page) {
  await L.freeze(page);
  await L.inject(page, OWN);
  await page.evaluate((n) => { Object.assign(window.DC.names, n); }, NAMES);
}

// ---------- the sample's facts in the page's own answers ----------
const packLabel = (design, n) => ({ en: D.num(n, 'en') + ' ' + D[design].unit[0], ar: D.num(n, 'ar') + ' ' + D[design].unit[1] });
/** Today's price table: the copy's packs of 500 / 250 read as the sample's packs (5,000 sheets, 1,000 folders). */
function sizes(json) {
  (json.products || []).forEach((p) => {
    if (p.id === 'letterhead') (p.sizes || []).forEach((z) => { if (z.id === '500') z.label = packLabel('letterhead', 5000); });
    if (p.id === 'folders') (p.sizes || []).forEach((z) => { if (z.id === '250') z.label = packLabel('folder', 1000); });
  });
}
const workA = D.orders[1047].items[0].work, workB = D.orders[1042].items.find((x) => x.key === 'B').work;
const sumPasses = (work, skip) => work.filter((w) => w.pass && !(skip || []).includes(w.pass)).reduce((n, w) => n + w.makerPrice, 0);
const PRINT_A = workA.find((w) => w.step === 'print').makerPrice;          // 4,500
const CUT_B = workB.find((w) => w.step === 'cutfold').makerPrice;           // 6,000
const TOTAL_A = PRINT_A + sumPasses(workA);                                 // 16,200 (finish-data.js's makerTotal)
if (TOTAL_A !== D.orders[1047].items[0].makerTotal) throw new Error('item A: the lines do not add up to the shared total');
// the price list's lines are the amounts item A is charged (one source: finish-data.js)
workA.filter((w) => w.pass && !C.noPrice.includes(w.pass)).forEach((w) => {
  const [finish, colour] = w.pass.split('-');
  const l = C.list.find((x) => x.finish === finish && (x.colour || null) === (colour || null)) || C.list.find((x) => x.finish === finish && x.colour === 'any');
  if (!l || l.price !== w.makerPrice) throw new Error('the price list and the shared data differ on ' + w.pass);
});
const PARTS = {
  A_sent: { blank: 0, print: PRINT_A, other: 0 },
  B_sent: { blank: C.blankCost, print: CUT_B, other: 0 }
};
/** «الحسابات»: the two sample orders' prices and costs. state: { a: 'charged' | 'list' }. */
const accPatch = (state) => (url, json) => {
  if (!Array.isArray(json.orders)) return;
  json.orders.forEach((o) => {
    const no = Number(String(o.number).replace(/\D/g, ''));
    const s = D.orders[no];
    if (!s) return;
    o.items.forEach((i) => {
      const it = s.items.find((x) => (x.design === 'folder' ? 'folders' : x.design) === i.productId);
      if (!it) return;
      i.price = it.total;
      if (no === 1047) {
        const fin = sumPasses(workA, state.a === 'list' ? C.noPrice : []);
        Object.assign(i, { cost: PRINT_A + fin, costSource: state.a === 'list' ? 'current' : 'house', costParts: Object.assign({ embroidery: 0 }, PARTS.A_sent) });
      } else if (it.key === 'B') {
        Object.assign(i, { cost: C.blankCost + CUT_B + sumPasses(workB), costSource: 'real', costParts: Object.assign({ embroidery: 0 }, PARTS.B_sent) });
      }
    });
    o.subtotal = o.items.reduce((n, i) => n + i.price, 0);
    o.total = o.subtotal - (o.discount || 0) + (o.shipping || 0);
    o.itemCost = o.items.reduce((n, i) => n + (i.cost || 0), 0);
    o.profit = o.total - o.itemCost - (o.shippingCost || 0);
  });
};
/** Al Nour's page: item A's two trips (the second remade at our cost, charged again) and what we owe for them. */
const jobsPatch = () => (url, json) => {
  sizes(json);
  if (!json.party || !Array.isArray(json.jobs)) return;
  const base = { partyId: 'h-' + ALNOUR, houseId: ALNOUR, itemId: 'dc-item-a', orderId: O47, orderNo: 'POD-1047', productId: 'letterhead', text: '', priced: true, amount: TOTAL_A, late: 0 };
  json.jobs = [
    Object.assign({}, base, { id: 'dc-job-2', date: C.redoA, createdAt: C.redoA + 'T09:00:00.000Z', redo: true, itemStatus: 'printing', houseState: 'away', due: '2026-12-09' }),
    Object.assign({}, base, { id: 'dc-job-1', date: C.sentA, createdAt: C.sentA + 'T09:00:00.000Z', itemStatus: 'printing', houseState: 'back', due: '2026-12-04' })
  ];
  if (json.summary) json.summary.balance = TOTAL_A * 2;
};
/** «المخزن»: the black card as the sample says. o: { reserved, mode, en }. */
const whPatch = (o) => (url, json) => {
  const fix = (m) => {
    if (!m || m.id !== CARD) return;
    m.opened = true;
    if (o.en) m.name = C.card.name[0];
    m.productId = 'folders'; m.productName = NAMES.folders_; m.byVariant = false;
    delete m.recipeUse;
    (m.lines || []).forEach((l) => {
      l.opened = true;
      if (o.mode) Object.assign(l, { mode: o.mode, shelf: 0, reserved: 0, available: 0, low: false, lowAt: null });
      else Object.assign(l, { reserved: o.reserved, available: l.shelf - o.reserved, low: l.shelf - o.reserved <= C.card.lowAt });
    });
    if (o.mode) Object.assign(m, { mode: o.mode, shelf: 0, reserved: 0, available: 0, low: false, lowAt: null });
    else Object.assign(m, { reserved: o.reserved, available: C.card.shelfQty - o.reserved, low: true });
  };
  if (Array.isArray(json.items)) json.items.forEach(fix);
  if (json.item) fix(json.item);
  if (json.opening && typeof json.opening === 'object') { json.opening.opened = true; if (Array.isArray(json.opening.toCount)) json.opening.toCount = []; }
  if (o.mode && Array.isArray(json.low)) json.low = json.low.filter((x) => (x.id || x.materialId) !== CARD);
};

// ---------- the ways into today's pages ----------
async function openMaker(page, houseId, folds) {
  await L.tab(page, 'parties');
  await page.evaluate((id) => { const b = document.querySelector('[data-fin="open"][data-id="h-' + id + '"], [data-id="h-' + id + '"].fin-name, [data-fin-party="h-' + id + '"] .fin-name'); if (b) b.click(); }, houseId);
  await page.waitForTimeout(400);
  if (!(await page.$('.fin-prices-card, [data-fin-fold]'))) {
    const who = D.makers[houseId === ALNOUR ? 'alnour' : 'alsalam'].name;
    await page.evaluate((who) => { const b = [...document.querySelectorAll('button.fin-name, .fin-name')].find((x) => who.some((n) => x.textContent.includes(n))); if (b) b.click(); }, who);
  }
  await page.waitForSelector('[data-fin-fold="prices"]');
  await page.waitForTimeout(900);
  await page.evaluate((folds) => { document.querySelectorAll('[data-fin-fold]').forEach((d) => { d.open = folds.includes(d.getAttribute('data-fin-fold')); }); }, folds);
  await page.waitForTimeout(200);
}
async function openOrderCosts(page, orderId) {
  await L.tab(page, 'accounts');
  await page.waitForSelector('[data-acc-order="' + orderId + '"]');
  await page.evaluate((id) => document.querySelector('[data-acc-order="' + id + '"]').click(), orderId);
  await page.waitForSelector('.acc-cost-line');
  await page.waitForTimeout(400);
}
const lineIds = (page, orderId) => page.seen['/api/admin/accounts'].orders.find((o) => o.id === orderId).items.reduce((m, i) => { m[i.productId] = 'item:' + i.id; return m; }, {});
async function openItems(page, chip) {
  await L.tab(page, 'warehouse');
  await page.waitForSelector('[data-wh-view="items"]');
  await page.evaluate(() => document.querySelector('[data-wh-view="items"]').click());
  await page.waitForSelector('.wh-it-row[data-wh-item="' + CARD + '"]');
  if (chip) { await page.evaluate((c) => document.querySelector('[data-wh-chip="' + c + '"]').click(), chip); await page.waitForTimeout(400); }
}
async function openCard(page) {
  await openItems(page);
  await page.evaluate((id) => document.querySelector('.wh-it-row[data-wh-item="' + id + '"]').click(), CARD);
  await page.waitForSelector('.wh-it-page');
  await page.waitForTimeout(700);
}

// ---------- the frames ----------
const FRAMES = [
  // (d) the price list per finish
  { id: 'd32', key: true, lang: 'ar', w: 1366, role: 'finance', kind: 'prices', house: 'alnour' },
  { id: 'd33', key: true, lang: 'ar', w: 360, role: 'finance', kind: 'prices', house: 'alnour' },
  { id: 'd34', lang: 'en', w: 1366, role: 'mgmt', kind: 'prices', house: 'alnour' },
  { id: 'd35', key: true, lang: 'ar', w: 360, role: 'finance', kind: 'form', v: C.form },
  { id: 'd36', lang: 'ar', w: 360, role: 'finance', kind: 'form', v: C.formDup, err: 'fin.fp.e.dup', at: 'finish' },
  { id: 'd37', lang: 'en', w: 360, role: 'finance', kind: 'prices', house: 'alsalam', empty: true },
  { id: 'd38', key: true, lang: 'ar', w: 360, role: 'mgmt', kind: 'makers' },
  // (e) the costs
  { id: 'd39', lang: 'ar', w: 1366, role: 'finance', kind: 'cost', order: 1047, a: 'charged' },
  { id: 'd40', key: true, lang: 'ar', w: 360, role: 'finance', kind: 'cost', order: 1047, a: 'charged' },
  { id: 'd41', lang: 'en', w: 1366, role: 'finance', kind: 'cost', order: 1047, a: 'charged' },
  { id: 'd42', lang: 'ar', w: 360, role: 'finance', kind: 'cost', order: 1047, a: 'list' },
  { id: 'd43', lang: 'ar', w: 360, role: 'mgmt', kind: 'cost', order: 1042, a: 'charged' },
  { id: 'd44', lang: 'ar', w: 1366, role: 'finance', kind: 'job' },
  // (f) the warehouse
  { id: 'd45', lang: 'ar', w: 360, role: 'warehouse', kind: 'whList' },
  { id: 'd46', lang: 'ar', w: 1366, role: 'finance', kind: 'whPage', form: true },
  { id: 'd47', lang: 'en', w: 360, role: 'warehouse', kind: 'whPage' },
  { id: 'd48', lang: 'ar', w: 360, role: 'mgmt', kind: 'whPage', mode: 'house' },
  // the 360 Arabic twins (the check's point 12)
  { id: 'd57', key: true, lang: 'ar', w: 360, role: 'finance', kind: 'job' },
  { id: 'd58', key: true, lang: 'ar', w: 360, role: 'finance', kind: 'whPage', form: true }
];

const KINDS = {
  /** Al Nour's (or Al Salam's) page, the fold of the prices open: today's table and under it the finish prices. */
  async prices(browser, f) {
    const page = await L.open(browser, { lang: f.lang, w: f.w, role: f.role, patch: (url, json) => sizes(json) });
    await openMaker(page, f.house === 'alnour' ? ALNOUR : ALSALAM, ['prices']);
    await ready(page);
    await page.evaluate((o) => window.DC.prices(o), { empty: !!f.empty, noKinds: !!f.empty });
    await whole(page);
    await save(page, name(f), { need: ['[data-d="finish-prices"]'], clipTo: { to: '[data-fin-fold="prices"]', pad: 20 } });
    await page.context().close();
  },
  /** The form «سعر تشطيب جديد»: today's price dialog on Al Nour's page. */
  async form(browser, f) {
    const page = await L.open(browser, { lang: f.lang, w: f.w, role: f.role, patch: (url, json) => sizes(json) });
    await openMaker(page, ALNOUR, ['prices']);
    await ready(page);
    await page.evaluate(() => { window.DC.prices({}); document.querySelector('[data-fin-fold="prices"]').scrollIntoView(); });
    await page.evaluate(() => document.querySelector('[data-fin="price-new"]').click());
    await page.waitForSelector('dialog.fin-dlg[open]');
    await page.waitForTimeout(500);
    const said = await page.evaluate((o) => window.DC.form(o), { v: f.v, err: f.err || '', at: f.at || '' });
    await fitDialog(page);
    await save(page, name(f), { need: ['[data-d="finish-price-form"]'] });
    if (process.env.DC_SAY) console.log('       the colour field\'s choices: ' + said.colours.join(' | '));
    await page.context().close();
  },
  /** «المطابع والورش»: the letterhead's row, Al Nour's form open, the finish ticks under today's. */
  async makers(browser, f) {
    const page = await L.open(browser, { lang: f.lang, w: f.w, role: f.role });
    await L.tab(page, 'houses');
    await page.waitForSelector('[data-pr-q]');
    await page.fill('[data-pr-q]', f.lang === 'ar' ? 'ليترهيد' : 'Letterhead');
    await page.waitForTimeout(700);
    await page.evaluate((id) => document.querySelector('[data-pr-edit="letterhead|' + id + '"]').click(), ALNOUR);
    await page.waitForSelector('.pr-form');
    await page.waitForTimeout(400);
    await ready(page);
    await page.evaluate((o) => { window.DC.makers({ on: o.nour }); window.DC.makerChip(o.a, o.nour); window.DC.makerChip(o.b, o.salam, true); if (document.activeElement) document.activeElement.blur(); },
      { a: ALNOUR, b: ALSALAM, nour: D.makers.alnour.does.filter((x) => x !== 'print'), salam: D.makers.alsalam.does.filter((x) => x !== 'print') });
    await whole(page);
    await save(page, name(f), { need: ['[data-d="finish-ticks"]'], clipTo: { from: '[data-pr-q]', to: '.pr-row[data-pr-row="letterhead"]', pad: 24 } });
    await page.context().close();
  },
  /** «الحسابات»: an order's cost box, the fold «تكلفة التشطيبات» open. */
  async cost(browser, f) {
    const page = await L.open(browser, { lang: f.lang, w: f.w, role: f.role, patch: accPatch({ a: f.a }) });
    const orderId = f.order === 1047 ? O47 : O42;
    await openOrderCosts(page, orderId);
    await ready(page);
    const ids = lineIds(page, orderId);
    if (f.order === 1047) {
      await page.evaluate((o) => window.DC.cost(o), { lineId: ids.letterhead, orderNo: 1047, key: 'A', maker: 'alnour', state: f.a, open: true, parts: PARTS.A_sent });
    } else {
      await page.evaluate((o) => { window.DC.cost(o.a); window.DC.cost(o.b); }, {
        a: { lineId: ids.letterhead, orderNo: 1042, key: 'A', state: 'none', open: false },
        b: { lineId: ids.folders, orderNo: 1042, key: 'B', maker: 'alnour', state: 'charged', open: true, black: true, parts: PARTS.B_sent, redo: 'house' }
      });
    }
    await whole(page);
    // framed on the order: the page's own figures above it are the local copy's, not the sample's
    const box = f.w < 500 ? '.acc-oitem.open' : '.acc-costs';
    const from = f.w < 500 ? '.acc-oitem.open' : await page.evaluate((id) => { const b = document.querySelector('[data-acc-order="' + id + '"]'); const tb = b && b.closest('table'); if (tb) { tb.setAttribute('data-dc-table', '1'); return '[data-dc-table]'; } return '.acc-costs'; }, orderId);
    await save(page, name(f), { need: ['[data-d="finish-costs"]', '[data-d="finish-part"]'], clipTo: { from, to: box, pad: 8 } });
    await page.context().close();
  },
  /** Al Nour's jobs: the rows, and item A's job dialog with its lines. */
  async job(browser, f) {
    const page = await L.open(browser, { lang: f.lang, w: f.w, role: f.role, patch: jobsPatch() });
    await openMaker(page, ALNOUR, ['back']);
    await ready(page);
    await page.evaluate((o) => window.DC.jobRows(o), { orderNo: 1047, key: 'A', ids: ['dc-job-1', 'dc-job-2'] });
    // the rows by themselves (on a phone the dialog covers them; at desk width it covers their middle)
    if (ALL) { await whole(page); await save(page, name(f, '-rows'), { need: ['[data-d="job-made"]'], clipTo: { to: '[data-fin-fold="back"]', pad: 20 } }); }
    // the dialog, over the rows
    await page.setViewportSize({ width: page.w, height: page.h });
    await page.evaluate(() => { const j = document.querySelector('[data-fin-jobs]'); if (j) window.scrollTo(0, j.getBoundingClientRect().top + scrollY - 70); });
    await page.evaluate(() => document.querySelector('[data-fin-job="dc-job-1"]').click());
    await page.waitForSelector('dialog.fin-dlg[open]');
    await page.waitForTimeout(500);
    await page.evaluate((o) => window.DC.jobDialog(o), { orderNo: 1047, key: 'A' });
    if (f.w < 500) {
      // the true phone screen: the dialog scrolls inside itself; shown from its top, so that the fixed foot (the total and the
      // two buttons) is seen staying in view while the lines run on under it (16.3 point 18)
      await page.evaluate(() => { const d = document.querySelector('dialog[open]'); d.scrollTop = 0; });
      await save(page, name(f), { need: ['[data-d="job-lines"]', '[data-d="job-total"]'] });
      // and the whole dialog in one picture (the screen grown until it does not scroll)
      if (ALL) {
        await page.evaluate(() => { document.querySelector('dialog[open]').scrollTop = 0; });
        await fitDialog(page);
        await save(page, name(f, '-whole'), { need: ['[data-d="job-lines"]'] });
      }
    } else {
      await fitDialog(page);
      await save(page, name(f), { need: ['[data-d="job-lines"]', '[data-d="job-total"]'] });
    }
    await page.context().close();
  },
  /** «المخزن» → «الأصناف», the chip «خامات سادة»: the black card's row as the storekeeper sees it. */
  async whList(browser, f) {
    const page = await L.open(browser, { lang: f.lang, w: f.w, role: f.role, patch: whPatch({ reserved: C.card.need }) });
    await openItems(page, 'blank');
    await ready(page);
    await page.evaluate((o) => window.DC.whRow(o), { id: CARD, available: C.card.shelfQty - C.card.need });
    await whole(page);
    await save(page, name(f), { need: ['[data-d="card-row"]'] });
    await page.context().close();
  },
  /** The item's page (and, for the roles that have them, today's form where the suppliers' prices are). */
  async whPage(browser, f) {
    const page = await L.open(browser, { lang: f.lang, w: f.w, role: f.role, patch: whPatch({ reserved: Math.min(C.card.need, C.card.shelfQty), mode: f.mode || '', en: f.lang === 'en' }) });   // held = what the shelf can hold (16.3 point 17)
    await openCard(page);
    await ready(page);
    await page.evaluate((o) => window.DC.whPage(o), { shelf: f.mode ? 0 : C.card.shelfQty, product: 'folder', short: f.mode ? 0 : Math.max(0, C.card.need - C.card.shelfQty) });
    await whole(page);
    await save(page, name(f), { need: ['[data-d="card-for"]', '[data-d="card-foil"]'] });
    if (f.form && ALL) {
      await page.setViewportSize({ width: page.w, height: page.h });
      await page.evaluate(() => document.querySelector('[data-wh-items-edit]').click());
      await page.waitForSelector('#wh-item-form');
      await page.waitForTimeout(500);
      await page.evaluate(() => window.DC.whForm());
      await whole(page);
      await save(page, name(f, '-form'), { need: ['[data-d="unit-choice"]'] });
    }
    await page.context().close();
  }
};

(async () => {
  const args = process.argv.slice(2);
  ALL = args.includes('--all');
  const want = args.filter((x) => x !== '--all');
  const list = FRAMES.filter((f) => (want.length ? want.includes(f.id) : ALL || f.key));
  const all = await (await fetch(L.BASE + '/api/products')).json();
  const prod = (id) => (Array.isArray(all) ? all : all.products).find((p) => p.id === id).name;
  NAMES = { letterhead: [prod('letterhead').en, prod('letterhead').ar], folder: [prod('folders').en, prod('folders').ar], folders_: prod('folders') };
  if (!CARD) throw new Error('the black card is not on the copy: run `node mock/dc-seed.js` once');
  const browser = await L.chromium.launch();
  for (const f of list) {
    try { await KINDS[f.kind](browser, f); } catch (e) { failed++; console.log('FAIL ' + name(f) + '\n       ' + String(e && e.stack || e).split('\n').slice(0, 4).join('\n       ')); }
  }
  await browser.close();
  if (seenKnown.size) console.log('\ntoday\'s own parts the checks speak of (left as they are, notes-dc.md):\n  - ' + [...seenKnown].join('\n  - '));
  console.log('\n' + list.length + ' frame(s), ' + (failed ? failed + ' with something to look at' : 'all clean'));
  process.exit(failed ? 1 : 0);
})();
