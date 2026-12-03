'use strict';

// «المخزن» → «الأصناف» with several places of ours (public/js/admin-warehouse-items.js; pictures pl-3a and pl-3b,
// W-86 and W-90 points 6, 7 and 12; stage 5: the shelf per place). With one place the item's page and its form are as
// before. With two: the five numbers, a row per place (on the shelf big, the place's minimum and what is reserved there
// small, marked at or under it), on the way between our places, at printers & workshops, the total; each place's shelf
// on its row; the lines under their place's minimum with «اقتراحات التحويل»; its value per place; its moves with a place
// column. «حدود الأماكن»: the request as typed (one cell, «نفس الرقم للكل», a level by hand ✎ and back to automatic),
// who may open it; the form with a shelf per place and no warning levels; every word in both languages.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const PUB = path.join(__dirname, '../public/js');
const SRC = read('public/js/admin-warehouse-items.js');
const WORDS = (() => {
  const w = { POD_STRINGS: {} };
  for (const f of ['i18n-admin-finance.js', ...fs.readdirSync(PUB).filter((x) => /^i18n-admin-(warehouse(-[a-z0-9-]+)?|roles)\.js$/.test(x))]) vm.runInNewContext(read(`public/js/${f}`), { window: w });
  return w.POD_STRINGS;
})();
const MINE = (() => { const w = { POD_STRINGS: {} }; vm.runInNewContext(read('public/js/i18n-admin-warehouse-items.js'), { window: w }); return w.POD_STRINGS; })();

// ---------- A window with no page (the dashboard's POD, enough of a document) ----------
const AR = '٠١٢٣٤٥٦٧٨٩';
const arDigits = (s) => String(s).replace(/[0-9]/g, (d) => AR[d]);
const POD = {
  lang: 'ar',
  t(key, p) {
    const pair = WORDS[key];
    if (!pair) throw new Error(`no words: ${key}`);
    const s = POD.lang === 'ar' ? arDigits(pair[1]) : pair[0];
    return p ? s.replace(/\{(\w+)\}/g, (_, k) => (p[k] == null ? '' : p[k])) : s;
  },
  esc: (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
  money: (n) => new Intl.NumberFormat(POD.lang === 'ar' ? 'ar-EG' : 'en-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 2 }).format(Number(n) || 0),
};
let PHONE = false;
const window = { POD, matchMedia: (q) => ({ matches: PHONE && /max-width/.test(q) }), scrollTo() {} };
const document = {
  getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], activeElement: null,
  createElement: () => ({ setAttribute() {}, style: {} }), body: { appendChild() {} },
};
const ctx = { window, document, Intl, Date, Math, JSON, Number, String, Object, Array, Set, Map, Promise, Error, encodeURIComponent, decodeURIComponent, setTimeout, clearTimeout };
vm.runInNewContext(read('public/vendor/qrcode-generator-1.4.4.js'), ctx);
window.qrcode = ctx.qrcode;
vm.runInNewContext(read('public/js/admin-warehouse.js'), ctx);
const W = window.AdminWarehouse;
const PARTS = {};
const register = W.register;
W.register = (id, p) => { PARTS[id] = p; register(id, p); };
vm.runInNewContext(SRC, ctx);
const H = window.AdminWarehouseItems.helpers;
const qtyOf = W.helpers.qtyOf;
const plain = (x) => JSON.parse(JSON.stringify(x));

// ---------- The picture's story: the plain T-shirt, white and black, S to XL, at Main ⭐ and Nasr City ----------
const MAIN = { id: 'main', name: { en: 'Main warehouse', ar: 'المخزن الرئيسي' }, production: true };
const NASR = { id: 'nasr', name: { en: 'Nasr City', ar: 'مدينة نصر' } };
const SIZES = ['S', 'M', 'L', 'XL'];
const COLOURS = { white: ['White', 'أبيض', '#ffffff'], black: ['Black', 'أسود', '#20232b'] };
// [main shelf, main reserved, nasr shelf, on the way to Nasr City, at Al Nour]; minimums Main 10, Nasr City 5 (black M 15).
const STORY = {
  white: { S: [20, 0, 8, 6, 0], M: [30, 4, 12, 0, 10], L: [4, 10, 20, 0, 10], XL: [15, 0, 6, 0, 0] },
  black: { S: [12, 0, 7, 0, 0], M: [35, 2, 3, 0, 0], L: [4, 0, 9, 0, 0], XL: [11, 0, 7, 0, 0] },
};
const minOf = (p, c, z) => (p === 'main' ? 10 : c === 'black' && z === 'M' ? 15 : 5);
/** A line as the server's itemRow sends it with every place shown (src/warehouse.js). */
function line(c, z, { at = ['main', 'nasr'], hand = null } = {}) {
  const [ms, mr, ns, way, nour] = STORY[c][z];
  const pp = {
    main: { shelf: ms, reserved: mr, wasteHeld: 0, available: ms - mr, min: minOf('main', c, z), low: ms - mr <= minOf('main', c, z) },
    nasr: { shelf: ns, reserved: 0, wasteHeld: 0, available: ns, min: minOf('nasr', c, z), low: ns <= minOf('nasr', c, z) },
  };
  const perPlace = Object.fromEntries(at.map((p) => [p, pp[p]]));
  const shelf = at.reduce((n, p) => n + pp[p].shelf, 0);
  const reserved = at.includes('main') ? mr : 0;
  const lowAt = hand != null ? hand : minOf('main', c, z) + minOf('nasr', c, z);
  return {
    id: `${c}|${z}`, colorId: c, sizeId: z, code: `1001-0${c === 'white' ? 1 : 2}-0${SIZES.indexOf(z) + 1}`,
    color: { en: COLOURS[c][0], ar: COLOURS[c][1] }, hex: COLOURS[c][2], size: { en: z, ar: z }, mode: 'stock',
    lowAt, minAt: { main: minOf('main', c, z), nasr: minOf('nasr', c, z) }, ...(hand != null ? { lowHand: true } : {}),
    shelf, reserved, wasteHeld: 0, available: shelf - reserved, atWorkshops: nour, onTheWay: 0, between: way,
    atPlaces: { main: ms, nasr: ns }, byPlace: nour ? { nour } : {}, value: (ms + ns + way + nour) * 95, minShown: lowAt, perPlace,
    low: at.some((p) => pp[p].low),
  };
}
function tee(o = {}) {
  const lines = [];
  for (const c of Object.keys(COLOURS)) for (const z of SIZES) lines.push(line(c, z, o));
  return {
    id: 'm-tee', name: 'تيشيرت قطن سادة', unit: 'piece', kind: 'blank', mode: 'stock', lowAt: null, productId: 'tshirt',
    productName: { en: 'Classic T-Shirt', ar: 'تيشيرت كلاسيك' }, productCode: 1001, byVariant: true, lines, opened: true,
    location: 'A3', locationAt: { nasr: '2-B' }, suppliers: [],
  };
}
const TR7 = { id: 'n7', no: 'TR-0007', type: 'transfer', status: 'sent', from: 'main', to: 'nasr', at: '2026-12-03T08:40:00Z', date: '2026-12-03', by: 'محمود حسن', lines: [{ materialId: 'm-tee', variantId: 'white|S', qty: 6 }] };
const OUT = { id: 'n8', no: 'OUT-0231', type: 'issue', placeId: 'main', at: '2026-12-02T14:20:00Z', date: '2026-12-02', by: 'محمود حسن', orderNo: 'POD-1405', lines: [{ materialId: 'm-tee', variantId: 'black|M', qty: 2 }] };
const WS = { id: 'n9', no: 'WS-0019', type: 'handover', partyId: 'nour', at: '2026-11-14T10:00:00Z', date: '2026-11-14', by: 'محمود حسن', lines: [{ materialId: 'm-tee', variantId: 'white|M', qty: 10 }, { materialId: 'm-tee', variantId: 'white|L', qty: 10 }] };
const TR5 = { ...TR7, id: 'n5', no: 'TR-0005', status: 'received', at: '2026-11-14T09:00:00Z', date: '2026-11-14', lines: [{ materialId: 'm-tee', variantId: 'black|L', qty: 10 }] };
const LOTS = [
  { id: 'l1', qty: 200, left: 129, unitCost: 95, placeId: 'main', variantId: 'white|S' },
  { id: 'l2', qty: 77, left: 72, unitCost: 95, placeId: 'nasr', variantId: 'white|S' },
  { id: 'l3', qty: 6, left: 6, unitCost: 95, placeId: 't-n7', variantId: 'white|S' },
  { id: 'l4', qty: 20, left: 20, unitCost: 95, placeId: 'nour', variantId: 'white|M' },
  { id: 'l5', qty: 9, left: 0, unitCost: 95, placeId: 'main', variantId: 'black|S' },
];
const page = (o = {}) => ({ item: tee(o), grid: [], moves: [], lots: LOTS, notes: [TR7, OUT, WS, TR5], counts: [] });
// The refills over both places (src/wh-minimums.js refills): Nasr City sends Main 15 white L and 4 black L, Main sends
// Nasr City 12 black M; 1 white L and 2 black L still to buy.
const REFILLS = {
  routes: [
    { from: 'nasr', to: 'main', lines: [{ materialId: 'm-tee', variantId: 'white|L', qty: 15 }, { materialId: 'm-tee', variantId: 'black|L', qty: 4 }] },
    { from: 'main', to: 'nasr', lines: [{ materialId: 'm-tee', variantId: 'black|M', qty: 12 }, { materialId: 'other', variantId: '', qty: 3 }] },
  ],
  short: [{ materialId: 'm-tee', variantId: 'white|L', placeId: 'main', qty: 1 }, { materialId: 'm-tee', variantId: 'black|L', placeId: 'main', qty: 2 }],
};
/** Without «يشوف الأسعار» the server leaves out every money key; without «يشوف الكميات» every quantity. */
const noMoney = (x) => JSON.parse(JSON.stringify(x, (k, v) => (['value', 'unitCost', 'cost'].includes(k) ? undefined : v)));

// ---------- The dashboard around the screen: the real core, its kit, a host ----------
const CALLS = [];
const TOASTS = [];
const MGMT = ['wh', 'wh.qty', 'wh.prices', 'wh.items', 'wh.mode', 'wh.labels', 'wh.count', 'wh.issue', 'wh.receive'];
async function as({ lang = 'ar', perms = MGMT, owner = true, places = [MAIN, NASR], at = ['main', 'nasr'], answers = {} } = {}) {
  POD.lang = lang;
  W.reset();
  CALLS.length = 0;
  TOASTS.length = 0;
  const several = places.length > 1;
  const host = {
    can: (p) => perms.includes(p),
    access: () => ({ owner }),
    async api(url, o = {}) {
      CALLS.push({ url, method: o.method || 'GET', body: o.body ? JSON.parse(o.body) : undefined });
      for (const [re, v] of Object.entries(answers)) if (new RegExp(re).test(url)) return typeof v === 'function' ? v(url, o) : JSON.parse(JSON.stringify(v));
      if (url.startsWith('/api/admin/warehouse?') || url === '/api/admin/warehouse') {
        return { items: [], me: { perms }, places: [{ id: 'nour', name: { en: 'Al Nour Printing', ar: 'مطبعة النور' } }], parties: [], products: [], where: { list: places, production: 'main', several, place: several ? 'all' : 'main', at, mine: null } };
      }
      throw Object.assign(new Error(`no answer for ${url}`), { status: 404 });
    },
    toast(m) { TOASTS.push(m); },
  };
  W.init(host);
  const kit = W.kit();
  await kit.reloadHome();
  return kit;
}
const strip = (html) => html.replace(/<[^>]*>/g, ' ').replace(/&#39;/g, '\'').replace(/&amp;/g, '&').replace(/[\u200e\u200f\u2066-\u2069]/g, '').replace(/\s+/g, ' ');
/** A tap on an element carrying these attributes (data-… → dataset), as the core hands it to the part. */
function el(attrs = {}, more = {}) {
  const dataset = {};
  for (const [k, v] of Object.entries(attrs)) dataset[k.replace(/^data-/, '').replace(/-([a-z])/g, (_, x) => x.toUpperCase())] = v;
  const has = (sel) => sel.split(',').some((one) => { const need = [...one.matchAll(/\[([a-z-]+)\]/g)].map((m) => m[1]); return need.length > 0 && !/^[#.a-z]/i.test(one.trim()) && need.every((a) => a in attrs); });
  const node = { dataset, value: '', closest: (sel) => (has(sel) || (more.inside || []).some((x) => sel === x) ? node : null), matches: (sel) => has(sel), ...more };
  return node;
}
const tap = (attrs, more) => ({ target: el(attrs, more) });
const cellOf = (html, row, id) => {
  const r = html.split(`data-wh-pl-row="${row}"`)[1].split('</tr>')[0];
  const m = r.match(new RegExp(`<td class="([^"]*)" data-wh-cell="${id.replace('|', '\\|')}"[^>]*>(.*?)</td>`));
  return m ? { cls: m[1], text: strip(m[2]).trim() } : null;
};

test('one place: the item\'s page and its form exactly as before (no place rows, no minimums sheet, one shelf, its warning level)', async () => {
  const kit = await as({ places: [MAIN], at: ['main'] });
  const p = page({ at: ['main'] });
  for (const l of p.item.lines) { delete l.minAt; delete l.perPlace; delete l.minShown; l.lowAt = 10; }
  delete p.item.locationAt;
  p.item.lowAt = 10;
  const st = kit.state('items');
  st.itemId = 'm-tee';
  const html = PARTS.items.html(kit, { id: 'm-tee', page: p });
  assert.doesNotMatch(html, /itp-|data-wh-pl-row|data-wh-items-mins|data-wh-at=/, 'nothing of the places');
  assert.match(html, /class="wnums four"/, 'the four numbers');
  assert.match(strip(html), /رف A3/, 'the shelf in the head line');
  assert.match(strip(html), /التنبيه عند ١٠|١٠/, 'its warning level');
  assert.match(html, /<table class="vg">/, 'the one grid');
  assert.match(html, /data-wh-moves/, 'its moves as before');
  assert.doesNotMatch(html, /data-wh-value/, 'no value card');
  // The form: one shelf, the warning level and each size × colour's own; nothing per place.
  await PARTS.items.click(tap({ 'data-wh-items-edit': '' }), kit, { id: 'm-tee', page: p });
  const form = PARTS.items.html(kit, { id: 'm-tee', page: p });
  assert.match(form, /id="wh-f-loc" class="wh-in" name="location"/);
  assert.match(form, /name="lowAt"/);
  assert.match(form, /data-wh-low="white\|S"/);
  assert.doesNotMatch(form, /data-wh-locat|data-wh-f-mins|data-wh-f-locs/);
  const r = H.itemBody(st.form.v, { cur: p.item, can: { qty: true, mode: true }, lines: p.item.lines, qtyOf });
  assert.ok(!('locationAt' in r.body), 'no other place\'s shelf sent');
  assert.strictEqual(r.body.location, 'A3');
  assert.strictEqual(r.body.lowAt, 10);
});

test('two places: the five numbers, a row per place with its minimum, its reserved and its shelf, on the way, out, the total', async () => {
  const kit = await as();
  const st = kit.state('items');
  st.itemId = 'm-tee';
  const data = { id: 'm-tee', page: page(), refills: REFILLS };
  const html = PARTS.items.html(kit, data);
  const text = strip(html);
  // The head: the levels said per place; the shelf no longer in it (it is per place, on each row).
  assert.match(text, /الحد لكل مكان، وحد الشركة كلها مجموعهم/);
  assert.doesNotMatch(html.split('</h2>')[0], /رف/);
  // The five numbers: on the shelf in each place, reserved at Main ⭐, available, between our places, out.
  assert.match(html, /class="wnums itp-nums"/);
  assert.match(text, /٢٠٣ على الرف في مكانين: المخزن الرئيسي ١٣١، مدينة نصر ٧٢/);
  assert.match(text, /١٦ محجوز في المخزن الرئيسي ⭐/);
  assert.match(text, /١٨٧ متاح/);
  assert.match(text, /٦ في الطريق بين أماكننا TR-0007 من المخزن الرئيسي لمدينة نصر/);
  assert.match(text, /٢٠ عند المطابع والورش مطبعة النور/);
  // The grid: Main, Nasr City, on the way, at printers & workshops, the total; each place's shelf on its row.
  assert.match(text, /في كل مكان، بالمقاس واللون/);
  for (const r of ['main', 'nasr', 'between', 'houses', 'total']) assert.match(html, new RegExp(`data-wh-pl-row="${r}"`), r);
  assert.match(strip(html.split('data-wh-pl-row="main"')[1].split('</th>')[0]), /المخزن الرئيسي ⭐ رف A3/);
  assert.match(strip(html.split('data-wh-pl-row="nasr"')[1].split('</th>')[0]), /مدينة نصر رف 2-B/);
  assert.deepStrictEqual(cellOf(html, 'main', 'white|S'), { cls: ' wh-tap', text: '٢٠ الحد ١٠' });
  assert.deepStrictEqual(cellOf(html, 'main', 'white|M'), { cls: ' wh-tap', text: '٣٠ الحد ١٠ محجوز ٤' });
  assert.deepStrictEqual(cellOf(html, 'main', 'white|L'), { cls: 'out wh-tap', text: '٤ الحد ١٠ محجوز ١٠' }, 'more reserved than on the shelf');
  assert.deepStrictEqual(cellOf(html, 'main', 'black|L'), { cls: 'low wh-tap', text: '٤ الحد ١٠' }, 'at or under its place\'s minimum');
  assert.deepStrictEqual(cellOf(html, 'nasr', 'black|M'), { cls: 'low wh-tap', text: '٣ الحد ١٥' });
  assert.match(html.split('data-wh-pl-row="between"')[1].split('</tr>')[0], /<b>٦<\/b><small>لمدينة نصر<\/small>/, 'where it goes');
  assert.match(html.split('data-wh-pl-row="total"')[1].split('</tr>')[0], /<td class="itp-tot"><b>٢٢٩<\/b>/, '131 + 72 on the shelves, 6 on the way, 20 at Al Nour');
  // The key, and the lines under their place's minimum with «اقتراحات التحويل» (to «التحويلات»).
  assert.match(text, /الرف لكل مكان لوحده · ملصق الـ QR هو هو في كل مكان/);
  assert.match(text, /الطلبات بتتحجز وتتصرف من المخزن الرئيسي \(مكان الإنتاج\)/);
  const rule = html.split('data-wh-refill')[1].split('</div>')[0];
  assert.match(strip(rule), /٣ سطور تحت حد مكانها : المخزن الرئيسي أبيض L وأسود L، ومدينة نصر أسود M\. ٣١ قطعة تيجي بتحويل من مكان فيه زيادة، و٣ قطع بس في قائمة الشراء\./);
  assert.match(rule, /data-wh-view="tr"/);
  // Its value per place (Management & Finance), at cost; its moves with a place column and ⇄ for a move.
  const value = strip(html.split('data-wh-value')[1].split('</table>')[0]);
  assert.match(value, /قيمته بتكلفته: .*للقطعة/);
  assert.match(value, /المخزن الرئيسي ⭐ ١٢٩/);
  assert.match(value, /في الطريق TR-0007 ٦/);
  assert.match(value, /مطبعة النور ٢٠/);
  assert.match(value, /الإجمالي ٢٢٧ قطعة/);
  const moves = html.split('data-wh-moves')[1];
  assert.match(strip(moves), /الإذن إيه المكان مين إمتى الكمية/);
  assert.match(strip(moves), /TR-0007 تحويل .*أبيض S.*في الطريق: بيتعدّ لما يوصل.*المخزن الرئيسي ← .*مدينة نصر.*⇄ ٦/);
  assert.match(strip(moves), /WS-0019 .*أبيض M ×١٠ وأبيض L ×١٠.*المخزن الرئيسي ← .*مطبعة النور.*⇄ ٢٠/);
  assert.match(strip(moves), /OUT-0231 .*المخزن الرئيسي.*−٢/);
  assert.match(strip(html), /⇄ = اتنقل من مكان لمكان/);
  assert.match(html, /data-wh-items-mins/, 'Management: «حدود الأماكن»');
  // A cell tapped: that place's numbers.
  await PARTS.items.click(tap({ 'data-wh-cell': 'white|M', 'data-wh-at': 'nasr' }), kit, data);
  assert.deepStrictEqual([st.cell, st.cellAt], ['white|M', 'nasr']);
  assert.match(strip(PARTS.items.html(kit, data)), /🔎 مدينة نصر: أبيض M/);
  assert.match(PARTS.items.html(kit, data), /class="[^"]* sel" data-wh-cell="white\|M" data-wh-at="nasr"/);
  await PARTS.items.click(tap({ 'data-wh-cell': 'white|M', 'data-wh-at': 'nasr' }), kit, data);
  assert.deepStrictEqual([st.cell, st.cellAt], ['', '']);
});

test('two places on a phone, and without the money or the quantities: a card per place; no value, no numbers, no sheet', async () => {
  PHONE = true;
  try {
    let kit = await as();
    kit.state('items').itemId = 'm-tee';
    let html = PARTS.items.html(kit, { id: 'm-tee', page: page(), refills: REFILLS });
    assert.match(html, /class="itp-pcards"/);
    for (const r of ['main', 'nasr', 'between', 'houses', 'total']) assert.match(html, new RegExp(`class="itp-pcard[^"]*" data-wh-pl-row="${r}"`), r);
    assert.match(strip(html.split('data-wh-pl-row="houses"')[1].split('</p>')[0]), /مطبعة النور ٢٠ قطعة أبيض M ×١٠ وأبيض L ×١٠/);
    // A storekeeper: no money (no value card); with no «يضيف ويعدّل الأصناف», no sheet.
    kit = await as({ owner: false, perms: ['wh', 'wh.qty', 'wh.count', 'wh.issue'] });
    kit.state('items').itemId = 'm-tee';
    html = PARTS.items.html(kit, { id: 'm-tee', page: noMoney(page()), refills: REFILLS });
    assert.doesNotMatch(html, /data-wh-value|data-wh-items-mins/);
    assert.match(html, /data-wh-pl-row="nasr"/);
    // Opened anyway (an old link): the page, not the sheet.
    kit.state('items').mins = { itemId: 'm-tee', ...H.sheetStart(page().item.lines, ['main', 'nasr']) };
    assert.doesNotMatch(PARTS.items.html(kit, { id: 'm-tee', page: page() }), /data-wh-mins=/);
    // «يضيف ويعدّل الأصناف» without the quantities: nothing to set.
    kit = await as({ owner: false, perms: ['wh', 'wh.items'] });
    kit.state('items').itemId = 'm-tee';
    const blind = JSON.parse(JSON.stringify(page(), (k, v) => (['shelf', 'reserved', 'available', 'atPlaces', 'perPlace', 'minAt', 'lowAt', 'between', 'byPlace', 'atWorkshops', 'onTheWay', 'wasteHeld', 'left', 'qty'].includes(k) ? undefined : v)));
    html = PARTS.items.html(kit, { id: 'm-tee', page: blind });
    assert.doesNotMatch(html, /data-wh-items-mins|itp-nums|data-wh-pl-row/);
  } finally { PHONE = false; }
});

test('«حدود الأماكن»: as it opens, one cell typed, «نفس الرقم للكل», a level by hand ✎ and back to automatic', () => {
  const ids = ['main', 'nasr'];
  const ls = tee().lines;
  let ed = H.sheetStart(ls, ids);
  assert.deepStrictEqual(plain(ed.same), { main: '10', nasr: '5' }, 'each row\'s most common number');
  assert.strictEqual(ed.v['black|M'].nasr, '15');
  assert.strictEqual(ed.lvl['white|S'], null, 'automatic');
  assert.deepStrictEqual(plain(H.sheetLevel(ed, 'white|S', ids, qtyOf)), { hand: false, level: 15, auto: 15, parts: [10, 5] });
  assert.deepStrictEqual(plain(H.sheetBody(ed, ls, ids, qtyOf)), { none: true }, 'nothing changed: nothing sent');
  // One cell typed (in Arabic digits): only its line, with every place and its level automatic ('').
  ed.v['white|L'].nasr = '٨';
  assert.deepStrictEqual(plain(H.sheetBody(ed, ls, ids, qtyOf)), { body: { lines: [{ variantId: 'white|L', minAt: { main: 10, nasr: 8 }, level: '' }] } });
  // Emptied: no minimum there ('').
  ed.v['white|L'].nasr = '';
  assert.deepStrictEqual(plain(H.sheetBody(ed, ls, ids, qtyOf)).body.lines[0].minAt, { main: 10, nasr: '' });
  // «نفس الرقم للكل» for Nasr City: every line of its row.
  ed = H.sheetStart(ls, ids);
  H.setSame(ed, 'nasr', '6');
  const all = H.sheetBody(ed, ls, ids, qtyOf).body.lines;
  assert.strictEqual(all.length, 8);
  assert.ok(all.every((l) => l.minAt.nasr === 6 && l.minAt.main === 10 && l.level === ''));
  // A level by hand (✎): sent as a number; back to automatic: ''.
  ed = H.sheetStart(ls, ids);
  ed.lvl['black|M'] = '40';
  assert.deepStrictEqual(plain(H.sheetLevel(ed, 'black|M', ids, qtyOf)), { hand: true, level: 40, auto: 25, parts: [10, 15] });
  assert.deepStrictEqual(plain(H.sheetBody(ed, ls, ids, qtyOf)), { body: { lines: [{ variantId: 'black|M', minAt: { main: 10, nasr: 15 }, level: 40 }] } });
  const handed = tee({ hand: 40 }).lines;
  ed = H.sheetStart(handed, ids);
  assert.strictEqual(ed.lvl['white|S'], '40', 'typed by hand: in its cell');
  ed.lvl['white|S'] = null;
  assert.deepStrictEqual(plain(H.sheetBody(ed, handed, ids, qtyOf)).body.lines[0], { variantId: 'white|S', minAt: { main: 10, nasr: 5 }, level: '' });
  // A number that isn't one: named, nothing sent.
  ed = H.sheetStart(ls, ids);
  ed.v['black|XL'].main = 'x';
  assert.deepStrictEqual(plain(H.sheetBody(ed, ls, ids, qtyOf)), { error: 'wh.items.pl.errCell', line: 'black|XL', place: 'main' });
  ed.v['black|XL'].main = '10';
  ed.lvl['black|XL'] = '-3';
  assert.deepStrictEqual(plain(H.sheetBody(ed, ls, ids, qtyOf)), { error: 'wh.items.pl.errCell', line: 'black|XL', place: 'level' });
  // The other helpers: a line at a place, the low pairs, the refills, the value per place.
  assert.deepStrictEqual(plain(H.atPlace(ls[2], 'main')), { shelf: 4, reserved: 10, available: -6, min: 10, low: true });
  assert.deepStrictEqual(plain(H.atPlace({ mode: 'stock', atPlaces: { nasr: 3 }, minAt: { nasr: 5 } }, 'nasr')), { shelf: 3, reserved: 0, available: 3, min: 5, low: true });
  assert.deepStrictEqual(plain(H.lowPairs(ls, ['main', 'nasr']).map((x) => `${x.placeId}:${x.line.id}`)), ['main:white|L', 'main:black|L', 'nasr:black|M']);
  const rf = H.refillOf(REFILLS, 'm-tee');
  assert.deepStrictEqual([rf.transfer, rf.buy], [31, 3]);
  assert.deepStrictEqual(plain(rf.lines['white|L']), { transfers: [{ from: 'nasr', to: 'main', qty: 15 }], buy: 1 });
  assert.deepStrictEqual(plain(H.valueRows(LOTS, ['main', 'nasr'])).map((x) => [x.id, x.kind, x.qty, x.value]), [['main', 'ours', 129, 12255], ['nasr', 'ours', 72, 6840], ['t-n7', 'between', 6, 570], ['nour', 'house', 20, 1900]]);
});

test('«حدود الأماكن» on the page: Management opens it, types, saves (PUT …/minimums); the numbers with today\'s refills', async () => {
  let kit = await as({
    answers: {
      '/items/m-tee/minimums$': (url, o) => ({ item: tee() }),
      '/items/m-tee\\?place=all$': () => page(),
      '/refills\\?place=all$': () => REFILLS,
      '/items/m-tee$': () => page(),
      '/refills$': () => REFILLS,
    },
  });
  const st = kit.state('items');
  st.itemId = 'm-tee';
  let data = await PARTS.items.load(kit);
  assert.ok(data.refills, 'lines under their place\'s minimum: the refills asked');
  assert.ok(!data.all, 'the sheet closed: not the numbers over every place');
  await PARTS.items.click(tap({ 'data-wh-items-mins': '' }), kit, data);
  assert.strictEqual(st.mins.itemId, 'm-tee');
  assert.ok(PARTS.items.busy(kit), 'the dashboard\'s own refresh waits');
  data = await PARTS.items.load(kit);
  assert.ok(data.all && data.all.page && data.all.refills, 'the sheet open: today\'s numbers over every place');
  let html = PARTS.items.html(kit, data);
  const text = strip(html);
  assert.match(text, /حدود الأماكن تيشيرت قطن سادة أقل عدد يفضل في كل مكان من كل مقاس ولون/);
  assert.match(html, /data-wh-min="white\|S" data-wh-at="main"[^>]*value="١٠"/, 'in Arabic digits');
  assert.match(html, /data-wh-min="black\|M" data-wh-at="nasr"[^>]*value="١٥"/);
  assert.match(html, /<td class="inp itp-diff"><input class="itp-in" data-wh-min="black\|M" data-wh-at="nasr"/, 'a number that differs from its row');
  assert.match(html, /data-wh-min-same="nasr"[^>]*value="٥"/);
  assert.match(html, /<td class="inp itp-lvl itp-auto"><input class="itp-in" data-wh-min-lvl="black\|M"[^>]*placeholder="٢٥"[^>]*><small>١٠ \+ ١٥<\/small>/, 'automatic: the sum');
  assert.match(text, /حد الشركة كلها لقائمة الشراء تلقائي/);
  assert.match(text, /قائمة الشراء بتبص على كل أماكننا مع بعض/);
  assert.match(text, /تغيير الحدود: الإدارة، أو اللي معاه صلاحية «يضيف ويعدّل الأصناف»/);
  // Today's numbers: each line under its place's minimum, the transfer suggested, what is left to buy.
  const today = strip(html.split('data-wh-today')[1]);
  assert.match(today, /بأرقام النهارده/);
  assert.match(today, /أبيض L −٦ الحد ١٠ ٢٠ الحد ٥ ١٤ ١٥ ١٥ من مدينة نصر للمخزن الرئيسي ١/);
  assert.match(today, /أسود M ٣٣ الحد ١٠ ٣ الحد ١٥ ٣٦ ٢٥ ١٢ من المخزن الرئيسي لمدينة نصر —/);
  // Typed: a cell, a level by hand; saved: what changed only.
  const input = (attrs, value) => PARTS.items.input({ target: { ...el(attrs, { inside: ['[data-wh-mins]'] }), value } }, kit, data);
  input({ 'data-wh-min': 'white|L', 'data-wh-at': 'nasr' }, '٨');
  input({ 'data-wh-min-lvl': 'black|M' }, '40');
  html = PARTS.items.html(kit, data);
  assert.match(strip(html), /بعضه بالإيد/);
  assert.match(html, /<td class="inp itp-lvl itp-hand"><input class="itp-in" data-wh-min-lvl="black\|M"[^>]*value="40"[^>]*><small>✎ بالإيد<\/small>/);
  assert.match(html, /data-wh-min-autoall>/, '«رجّعه تلقائي» shown');
  await PARTS.items.click(tap({ 'data-wh-min-save': '' }), kit, data);
  const put = CALLS.find((c) => c.method === 'PUT');
  assert.strictEqual(put.url, '/api/admin/warehouse/items/m-tee/minimums');
  assert.deepStrictEqual(put.body, { lines: [{ variantId: 'white|L', minAt: { main: 10, nasr: 8 }, level: '' }, { variantId: 'black|M', minAt: { main: 10, nasr: 15 }, level: 40 }] });
  assert.strictEqual(st.mins, null, 'saved: back to the item');
  assert.deepStrictEqual(TOASTS, ['الحدود اتحفظت']);
  // «نفس الرقم للكل», then «رجّعه تلقائي» for every level typed; a refusal said in the sheet.
  await PARTS.items.click(tap({ 'data-wh-items-mins': '' }), kit, data);
  input({ 'data-wh-min-same': 'main' }, '12');
  input({ 'data-wh-min-lvl': 'white|S' }, '50');
  await PARTS.items.click(tap({ 'data-wh-min-autoall': '' }), kit, data);
  assert.ok(Object.values(st.mins.lvl).every((x) => x == null));
  kit = await as({ answers: { '/minimums$': () => { throw Object.assign(new Error('لازم يكون رقم'), { status: 400 }); } } });
  kit.state('items').itemId = 'm-tee';
  data = { id: 'm-tee', page: page() };
  await PARTS.items.click(tap({ 'data-wh-items-mins': '' }), kit, data);
  input({ 'data-wh-min': 'white|S', 'data-wh-at': 'main' }, 'x');
  await PARTS.items.click(tap({ 'data-wh-min-save': '' }), kit, data);
  assert.ok(!CALLS.some((c) => c.method === 'PUT'), 'a bad number: nothing sent');
  assert.match(strip(PARTS.items.html(kit, data)), /راجع الرقم في المخزن الرئيسي، أبيض S/);
  input({ 'data-wh-min': 'white|S', 'data-wh-at': 'main' }, '9');
  await PARTS.items.click(tap({ 'data-wh-min-save': '' }), kit, data);
  assert.match(strip(PARTS.items.html(kit, data)), /لازم يكون رقم/, 'the server\'s refusal, in the sheet');
  await PARTS.items.click(tap({ 'data-wh-min-cancel': '' }), kit, data);
  assert.strictEqual(kit.state('items').mins, null);
});

test('the item\'s form with two places: a shelf per place (the main warehouse\'s is «location»), no warning levels, the levels sent back as they came', async () => {
  const kit = await as();
  const st = kit.state('items');
  st.itemId = 'm-tee';
  const p = page({ hand: 40 });
  p.item.lowAt = 7;
  const data = { id: 'm-tee', page: p };
  await PARTS.items.click(tap({ 'data-wh-items-edit': '' }), kit, data);
  const form = PARTS.items.html(kit, data);
  assert.doesNotMatch(form, /name="lowAt"|data-wh-low=/, 'no warning level inputs');
  assert.match(strip(form.split('data-wh-f-mins')[1].split('</div>')[0]), /حد التنبيه 📏 لكل مكان حده: بيتظبط من «حدود الأماكن» في صفحة الصنف\./);
  const locs = form.split('data-wh-f-locs')[1].split('</fieldset>')[0];
  assert.match(strip(locs), /رفّه في كل مكان \(اختياري\)/);
  assert.match(locs, /<label class="f itp-floc" for="wh-f-loc">📍 <bdi>المخزن الرئيسي<\/bdi><\/label><input id="wh-f-loc" class="wh-in" name="location"[^>]*value="A3"/);
  assert.match(locs, /<label class="f itp-floc" for="wh-f-loc-1">📍 <bdi>مدينة نصر<\/bdi><\/label><input id="wh-f-loc-1" class="wh-in" data-wh-locat="nasr"[^>]*value="2-B"/);
  // As sent: each other place's shelf (a new one typed, '' deletes), the levels as received (the sheet's stay).
  st.form.v.locationAt = { nasr: '  3-C ' };
  const r = H.itemBody(st.form.v, { cur: p.item, can: { qty: true, mode: true }, lines: p.item.lines, qtyOf });
  assert.deepStrictEqual(r.body.locationAt, { nasr: '3-C' });
  assert.strictEqual(r.body.location, 'A3');
  assert.strictEqual(r.body.lowAt, 7, 'the item\'s level as it came');
  assert.ok(r.body.variants.every((v) => v.lowAt === 40), 'each line\'s level typed by hand, as it came');
  assert.deepStrictEqual(H.shelvesBody({ main: 'X', nasr: '' }), { nasr: '' }, 'main\'s is «location»; empty deletes');
  assert.strictEqual(H.shelvesBody(undefined), undefined);
  // A new item: the shelves empty, the minimums once it is added.
  await PARTS.items.click(tap({ 'data-wh-items-new': '' }), kit, data);
  const fresh = PARTS.items.html(kit, data);
  assert.match(fresh, /data-wh-locat="nasr"[^>]*value=""/);
  assert.match(strip(fresh), /بعد ما الصنف يتضاف، بيتظبط من «حدود الأماكن» في صفحته/);
  assert.strictEqual(H.itemBody({ ...st.form.v, name: 'تيشيرت أوفرسايز' }, { can: { qty: true }, qtyOf }).body.lowAt, null);
});

test('in English: the place rows, the sheet and the form say it in English; the words in both languages, by the site\'s rules', async () => {
  const kit = await as({ lang: 'en' });
  const st = kit.state('items');
  st.itemId = 'm-tee';
  const data = { id: 'm-tee', page: page(), refills: REFILLS };
  let text = strip(PARTS.items.html(kit, data));
  for (const s of ['203 On the shelf In 2 places: Main warehouse 131 · Nasr City 72', 'On the way between our places', 'At printers & workshops', 'In each place, by size × colour', 'Main warehouse ⭐ shelf A3', 'Nasr City shelf 2-B', 'min 10', 'res. 4', '3 lines under their place’s minimum', 'Main warehouse White L and Black L, Nasr City Black M.', '31 pieces can come by transfer from a place with spare; only 3 pieces are on the “to buy” list.', 'Refill suggestions', 'Its value', 'Place minimums', '⇄ = moved from one place to another']) assert.ok(text.includes(s), s);
  await PARTS.items.click(tap({ 'data-wh-items-mins': '' }), kit, data);
  text = strip(PARTS.items.html(kit, { ...data, all: { page: page(), refills: REFILLS } }));
  for (const s of ['Place minimums', 'Same for all', 'Company-wide level', 'For “to buy”', 'Automatic', '“To buy” looks at all our places together', 'With today’s numbers', '15 from Nasr City to Main warehouse']) assert.ok(text.includes(s), s);
  // Every word used, the counted forms included, in both; no «» in English; no «·» by a number in Arabic.
  const used = new Set([...SRC.matchAll(/'(wh\.[a-zA-Z0-9.]+)'/g)].map((m) => m[1]).filter((k) => !/^wh\.(items|mode|qty|prices|labels|count|receive|issue)$/.test(k)));
  for (const f of ['1', '2', 'few', 'many']) for (const w of ['under', 'pcs', 'shelfIn']) used.add(`wh.items.pl.${w}.${f}`);
  for (const k of used) assert.ok(WORDS[k], `${k} has words`);
  for (const [k, [en, ar]] of Object.entries(MINE).filter(([k2]) => /^wh\.items\.(pl\.|f\.locAt)/.test(k2))) {
    assert.ok(en && ar, k);
    assert.ok(!/[«»]/.test(en), `${k}: English quotes with “…”`);
    assert.ok(!/· ?[0-9٠-٩{]|[0-9٠-٩}] ?·/.test(ar), `${k}: no «·» by a number in Arabic`);
    // («المورد» / "supplier" only for the seller of blanks: the pieces on the way from one.)
    if (k !== 'wh.items.pl.onWaySup') assert.doesNotMatch(`${en} ${ar}`, /supplier|مورد/i, `${k}: printers & workshops are not suppliers`);
  }
});
