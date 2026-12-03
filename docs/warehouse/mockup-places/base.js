'use strict';
// «المخزن», phase 2 (several places; docs/warehouse/places-plan.md, Management 3 Dec 2026): what every picture shares.
// The pictures are drawn inside the real dashboard with the real «المخزن» styles (public/css/admin-warehouse*.css), so
// they look as the screens will; only what is new has a few styles of its own (CSS below).
//
// The example story (the same numbers in every picture; "today" is Thursday 17 Dec 2026). Everything adds up; the
// numbers live in STORY below, so every screen computes from the same ones:
//  Places: «المخزن الرئيسي» (main, Maadi, the production place ⭐; storekeeper Mahmoud Hassan, Operations cover Ahmed
//   Fawzy) and «مخزن مدينة نصر» (nasr, Nasr City, since 1 Dec; storekeeper Karim Adel). Finance (Mona Samir) and
//   Management see both.
//  Plain cotton T-shirt (classic, product 1001, EGP 95), white / black × S M L XL:
//   main: white S 12 · M 30 · L 2 · XL 15 | black S 14 · M 40 · L 4 · XL 12  → 129
//   nasr: white S 6 · M 18 · L 20 · XL 8  | black S 7 · M 3 · L 9 · XL 6     → 77
//   on the way main → nasr (TR-0007): white S 6.  At Al Nour print shop: white M 10 + L 10 = 20.
//   Minimums: main 10 on every line; nasr black M 15, every other line 5.
//   Reserved at main (paid orders): white L 8 (POD-1412), black M 5 (POD-1409).
//  White ceramic mug 11oz (EGP 36): main 48, nasr 30, on the way 12 (TR-0007) + 1 (TR-0006's broken one, waiting for
//   Management). Minimums: main 10, nasr 5.
//  DTF film roll 60 cm (EGP 1,450 a roll): main 3 (minimum 4), nasr none. Small carton (EGP 4.50): main 35, nasr 120
//   (minimum 20 in each).
//  Under a place's minimum (4 lines): main white L (2 on the shelf, 8 reserved → −6 available), main black L (4), main
//   DTF film (3 of 4), nasr black M (3 of 15).
//  Refill suggestions (spare = available − that place's minimum; transfer what is spare, buy only the rest):
//   nasr black M needs 12 → main has 40 − 5 reserved − 10 = 25 spare → «حوّل ١٢ من الرئيسي».
//   main white L needs 16 (6 for POD-1412 + 10 to its minimum) → nasr 20 − 5 = 15 spare → transfer 15, buy 1.
//   main black L needs 6 → nasr 9 − 5 = 4 spare → transfer 4, buy 2.
//   main DTF film needs 1 → nowhere else → buy 1.
//  «To buy» (all places together): white L 1, black L 2, DTF film 1 roll = 3 lines.
//  Production (orders reserve and issue at main): 13 paid pieces to issue (white L 8, black M 5); white L is 6 short at
//   main and nasr has 20 → «حوّل ٦ من مدينة نصر».
//  Transfers: TR-0007 main → nasr, sent today 10:40 by Mahmoud: white S 6 + mugs 12 = 18 pieces, EGP 1,002, on the way.
//   TR-0006 nasr → main, sent 16 Dec by Karim: 10 mugs; received today 09:15 by Mahmoud: 9 good, 1 broken → a gap of
//   1 mug = EGP 36 waits for Management (decided as our waste, 5400; until then it stays «في الطريق»).
//   TR-0005 main → nasr, 14 Dec: black L 10, all arrived.
//  Also: IN-0118 (Nasr City, yesterday 12:05 by Karim: 100 small cartons, in the 120) was counted in at the listed price
//   and waits for its bill; this week's spot check is due at both places. (No bill waits for its goods: those would be
//   «في الطريق من المورد» and in 1300 too.)
//  Stock value (account 1300 = EGP 30,363.50): main 18,490.50 (T-shirts 12,255 · mugs 1,728 · film 4,350 · cartons
//   157.50); Nasr City 8,935 (T-shirts 7,315 · mugs 1,080 · cartons 540); on the way between our places 1,038 (TR-0007
//   570 + 432; TR-0006 36); at printers & workshops 1,900 (20 T-shirts at Al Nour).
const LANGS = { ar: 'ar-EG', en: 'en-US' };
let L = 'ar';
const setLang = (l) => { L = l; };
const T = (ar, en) => (L === 'ar' ? ar : en);
const n = (v, d = 0) => Number(v).toLocaleString(LANGS[L], { maximumFractionDigits: d, minimumFractionDigits: d });
const egp = (v, d = 0) => (L === 'ar' ? `${v < 0 ? '−' : ''}${n(Math.abs(v), d)} ج.م.` : `EGP ${v < 0 ? '−' : ''}${n(Math.abs(v), d)}`);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---- The real kit's markup (public/js/admin-warehouse.js), so the real styles apply ----
const tag = (text, cls = '') => `<span class="tg ${cls}">${text}</span>`;
const mgTag = () => `<span class="mg">${T('الإدارة والحسابات بس', 'Management & Finance only')}</span>`;
const noteNo = (no) => `<span class="note-no">${no}</span>`;
const code = (c) => `<bdi class="l">${c}</bdi>`;
const ico = (e, cls = '') => `<span class="ico ${cls}" aria-hidden="true">${e}</span>`;
const btn = (label, cls = '') => `<button type="button" class="btn btn-sm ${cls}">${label}</button>`;
const row = (icon, title, sub = '', side = '') => `<div class="wrow">${icon}<div><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div>${side}</div>`;
const numBox = (v, label, sub = '', cls = '') => `<div class="wnum ${cls}"><b>${v}</b><span>${label}</span>${sub ? `<small>${sub}</small>` : ''}</div>`;
const table = (cols, rows, foot = null, cls = 'stack') => `<table class="wt ${cls}"><thead><tr>${cols.map((c) => `<th class="${c[1] || ''}">${c[0]}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr class="${r.cls || ''}">${r.cells.map((c, i) => `<td class="${(cols[i] && cols[i][1]) || ''}" data-l="${esc(cols[i] ? cols[i][0] : '')}">${c}</td>`).join('')}</tr>`).join('')}</tbody>${foot ? `<tfoot><tr>${foot.map((c, i) => `<td class="${(cols[i] && cols[i][1]) || ''}" data-l="${esc(cols[i] ? cols[i][0] : '')}">${c}</td>`).join('')}</tr></tfoot>` : ''}</table>`;
const rule = (icon, html, cls = '') => `<div class="rule ${cls}"><span aria-hidden="true">${icon}</span><span>${html}</span></div>`;
const card = (title, body, { sub = '', side = '', cls = '' } = {}) => `<div class="wcard ${cls}"><div class="whead"><h2>${title}${sub ? `<small>${sub}</small>` : ''}</h2>${side}</div>${body}</div>`;
/** Parts joined by « · » (by «، » where an Arabic number touches the joint, as the kit's dots()). */
const dots = (xs) => xs.filter(Boolean).reduce((out, x, i) => {
  if (!i) return x;
  const bare = (y) => String(y).replace(/<[^>]*>/g, '').trim();
  return `${out}${L === 'ar' && (/[٠-٩]$/.test(bare(xs[i - 1])) || /^[٠-٩]/.test(bare(x))) ? '، ' : ' · '}${x}`;
}, '');
const proto = () => `<p class="proto">${T('صورة مقترحة للموافقة · الأرقام والأسماء كلها أمثلة', 'A proposed picture for approval · every number and name is an example')}</p>`;

// ---- The story's names ----
const NM = {
  keeper: () => T('محمود حسن', 'Mahmoud Hassan'), karim: () => T('كريم عادل', 'Karim Adel'), ahmed: () => T('أحمد فوزي', 'Ahmed Fawzy'), mona: () => T('منى سمير', 'Mona Samir'),
  tee: () => T('تيشيرت قطن سادة (كلاسيك)', 'Plain cotton T-shirt (classic)'), mug: () => T('مج سيراميك أبيض 11oz', 'White ceramic mug 11oz'),
  film: () => T('فيلم DTF رول ٦٠ سم', 'DTF film roll 60 cm'), carton: () => T('كرتونة صغيرة ٢٠×٢٠', 'Small carton 20×20'),
  white: () => T('أبيض', 'white'), black: () => T('أسود', 'black'), nour: () => T('مطبعة النور', 'Al Nour print shop'),
};
/** Our places. `star`: the production place (orders are reserved and issued from it). */
const PLACES = {
  main: { name: () => T('المخزن الرئيسي', 'Main warehouse'), short: () => T('الرئيسي', 'Main'), address: () => T('المعادي، شارع ٩', 'Maadi, Street 9'), star: true },
  nasr: { name: () => T('مخزن مدينة نصر', 'Nasr City store'), short: () => T('مدينة نصر', 'Nasr City'), address: () => T('مدينة نصر، مكرم عبيد', 'Nasr City, Makram Ebeid'), since: () => T('من ١ ديسمبر', 'since 1 Dec') },
};
/** The story's numbers (see the top). */
const SIZES = ['S', 'M', 'L', 'XL'];
const STORY = {
  tee: {
    price: 95,
    at: { main: { white: { S: 12, M: 30, L: 2, XL: 15 }, black: { S: 14, M: 40, L: 4, XL: 12 } }, nasr: { white: { S: 6, M: 18, L: 20, XL: 8 }, black: { S: 7, M: 3, L: 9, XL: 6 } } },
    min: (place, colour, size) => (place === 'main' ? 10 : colour === 'black' && size === 'M' ? 15 : 5),
    reserved: { main: { white: { L: 8 }, black: { M: 5 } } },
    way: { white: { S: 6 } }, nour: { white: { M: 10, L: 10 } },
  },
  mug: { price: 36, at: { main: 48, nasr: 30 }, way: 13, min: { main: 10, nasr: 5 } },
  film: { price: 1450, at: { main: 3, nasr: 0 }, min: { main: 4 } },
  carton: { price: 4.5, at: { main: 35, nasr: 120 }, min: { main: 20, nasr: 20 } },
  value: { main: 18490.5, nasr: 8935, way: 1038, workshops: 1900, total: 30363.5 },
};
/** A place's small pill (a row says where): «📍 مدينة نصر». */
const placeTag = (k, cls = '') => `<span class="pl-tag ${cls}">📍 ${PLACES[k].short()}</span>`;
const star = () => `<span class="pl-star" title="${T('مكان الإنتاج', 'Production place')}">⭐</span>`;

// ---- The page frame: the lead, the place switcher, the parts (the real strip) ----
const PARTS = [
  ['home', 'الرئيسية', 'Home'], ['items', 'الأصناف', 'Items'], ['in', 'استلام', 'Receive'], ['out', 'صرف', 'Issue'],
  ['tr', 'التحويلات', 'Transfers', 0, true], ['ws', 'الورش', 'Workshops'], ['count', 'جرد', 'Counts'], ['buy', 'قائمة الشراء', 'To buy'],
  ['qr', 'ملصقات QR', 'QR labels'], ['rep', 'التقارير', 'Reports'],
];
/** «الأماكن» (Management only) is not a part of the strip: it opens from the button next to the place switcher. */
const PLACES_PAGE = ['places', 'الأماكن', 'Places'];
/**
 * The place switcher, on top of «المخزن» (for whoever works in more than one place, and for Management and Finance):
 * `at` the place shown ('all' for every place), `who` 'mgmt' | 'keeper2' (a storekeeper of two places) | 'keeper1' (one
 * place: no switcher, a line saying where).
 */
function placeBar(at = 'main', who = 'mgmt', on = '') {
  if (who === 'keeper1') return `<p class="pl-one">📍 ${T('مكانك', 'Your place')}: <b>${PLACES[at].name()}</b></p>`;
  const opts = [...(who === 'mgmt' ? [['all', T('كل الأماكن', 'All places'), '']] : []), ...Object.keys(PLACES).map((k) => [k, PLACES[k].name(), PLACES[k].star ? star() : ''])];
  const manage = who === 'mgmt' ? `<button type="button" class="pl-manage${on === 'places' ? ' on' : ''}">⚙️ ${T('الأماكن', 'Places')}<i class="pl-newdot"></i></button>` : '';
  return `<div class="pl-bar"><span class="pl-lbl">📍 ${T('المكان', 'Place')}</span><div class="pl-chips">${opts.map(([k, label, s]) => `<button type="button" class="pl-chip${k === at && on !== 'places' ? ' on' : ''}">${label}${s ? ` ${s}` : ''}</button>`).join('')}</div>${manage}</div>`;
}
/**
 * The strip's badges, as the real ones count them (to receive, to issue, counts due, lines to buy) plus «التحويلات»: the
 * transfers to receive and the refills to send. Management sees every place's; a storekeeper his place's.
 */
const BADGES = {
  mgmt: { out: 13, tr: 4, count: 2, buy: 3 },
  keeper2: { out: 13, tr: 4, count: 2, buy: 3 },
  keeper1: { tr: 1, count: 1, buy: 3 },
};
/** The parts' strip, as the real one. */
function parts(on, who = 'mgmt') {
  const list = PARTS.map(([k, a, e, , fresh]) => [k, a, e, (BADGES[who] || {})[k] || 0, fresh]);
  return `<div class="wh-strip-wrap"><div class="parts" data-wh-strip role="tablist">${list.map(([k, a, e, badge, isNew]) => `<button type="button" role="tab" class="part${k === on ? ' on' : ''}" data-wh-view="${k}">${T(a, e)}${badge ? ` <span class="n">${n(badge)}</span>` : ''}${isNew ? '<i class="pl-new"></i>' : ''}</button>`).join('')}</div><button type="button" class="wh-arr" data-wh-arr="left" dir="ltr" hidden>‹</button><button type="button" class="wh-arr" data-wh-arr="right" dir="ltr" hidden>›</button></div>`;
}
/** The whole «المخزن» page: `lead` (the part's 2–3 lines), the switcher, the strip, then `body`. */
function page({ on, lead, at = 'main', who = 'mgmt', body }) {
  const tab = on === 'places' ? PLACES_PAGE : PARTS.find((p) => p[0] === on);
  return `<div class="whm">${proto()}<div class="wh-leadbox"><p class="wh-tabname"><b>${T(tab[1], tab[2])}</b><button type="button" class="wh-info">ⓘ</button></p><p class="lead">${lead}</p></div>${placeBar(at, who, on)}${parts(on, who)}<div class="wh-body" data-wh-part="${on}">${body}</div></div>`;
}
/** A to-do's button (as the real home's `go`). */
const go = (label, cls = 'btn-dark') => `<div class="wacts"><button type="button" class="btn btn-sm ${cls}">${label}</button></div>`;
/** «جديد» marks what is new in a picture (only the pictures show it). */
const isNew = () => `<span class="pl-newtag">${T('جديد', 'New')}</span>`;

// ---- Styles for what is new only (everything else is the real «المخزن» CSS) ----
const CSS = `
.whm .proto{margin:0 0 10px;padding:6px 12px;border-radius:8px;background:#fff7e0;color:#8a5a00;font-size:13px;font-weight:600}
.whm .pl-bar{display:flex;align-items:center;gap:10px;margin:0 0 12px;flex-wrap:wrap}
.whm .pl-lbl{font-size:14px;font-weight:700;color:var(--ink2,#5b6170)}
.whm .pl-chips{display:flex;gap:6px;flex-wrap:wrap}
.whm .pl-chip{min-height:40px;padding:6px 14px;border-radius:999px;border:1px solid var(--line,#e3e5ea);background:#fff;font:inherit;font-size:14px;font-weight:600;color:inherit}
.whm .pl-chip.on{background:#171a21;color:#fff;border-color:#171a21}
.whm .pl-manage{min-height:40px;padding:6px 14px;border-radius:999px;border:1px dashed #9aa1ad;background:#fff;font:inherit;font-size:14px;font-weight:700;color:inherit;margin-inline-start:auto}
.whm .pl-manage.on{background:#171a21;color:#fff;border:1px solid #171a21}
.whm .pl-one{margin:0 0 12px;font-size:14px;color:var(--ink2,#5b6170)}
.whm .pl-tag{display:inline-block;padding:1px 8px;border-radius:999px;background:#eef1f6;color:#3d4452;font-size:12.5px;font-weight:600;white-space:nowrap}
.whm .pl-tag.to{background:#e7f3ec;color:#1d6b3c}.whm .pl-tag.from{background:#fdf0e3;color:#8a4b0f}
.whm .pl-star{font-size:13px}
.whm .part .pl-new,.whm .pl-newdot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#e0522d;margin-inline-start:5px;vertical-align:middle}
.whm .pl-newtag{display:inline-block;margin-inline-start:6px;padding:0 7px;border-radius:6px;background:#e0522d;color:#fff;font-size:11.5px;font-weight:700;vertical-align:middle}
.whm .pl-ghead{display:flex;align-items:center;gap:6px;padding:7px 14px;background:#f5f6f9;border-top:1px solid var(--line,#e3e5ea);font-weight:800;font-size:13.5px;color:#3d4452}
.whm .wrows>.pl-ghead:first-child{border-top:0}
.whm .pl-mt{margin-top:14px}
.whm .pl-way{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-weight:700}
.whm .pl-arrow{color:#8a909c}
@media (max-width:700px){
 .whm .pl-bar{gap:6px}.whm .pl-chips{flex-wrap:nowrap;overflow-x:auto;margin-inline:-16px;padding-inline:16px;scrollbar-width:none}
 .whm .pl-chip{white-space:nowrap}
 .whm .pl-bar{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center}
 .whm .pl-lbl{grid-row:1;grid-column:1}.whm .pl-manage{grid-row:1;grid-column:2;margin:0;min-height:34px;padding:4px 12px;font-size:13.5px}
 .whm .pl-chips{grid-row:2;grid-column:1/-1}
}`;

module.exports = {
  setLang, T, n, egp, esc, tag, mgTag, noteNo, code, ico, btn, row, numBox, table, rule, card, dots, proto,
  NM, PLACES, SIZES, STORY, go, placeTag, star, placeBar, parts, page, isNew, CSS,
};
