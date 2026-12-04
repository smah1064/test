'use strict';
// «المخزن» and Management's decision «No printing in house» (3 Dec 2026, docs/no-inhouse/plan.md §3.2 and §3.5): what
// every picture shares. Built on the places pictures' kit (../mockup-places/base.js: the real «المخزن» markup and
// styles, the same story), so these pictures continue them; only what is new has a few styles of its own (CSS below).
//
// The story: the places pictures' (Thursday 17 Dec 2026; base.js of mockup-places), carried on. Added here:
//  - «مكان الإنتاج» is now «مكان التسليم» (the sending place): Main ⭐. Orders are reserved from it, and our blanks go
//    to printers & workshops from it.
//  - Printers & workshops: Al Nour print shop (DTF; the places story's), Al Shorouk print shop (DTF; only as the other
//    choice on the send panel) and Al Fan embroidery workshop (the phase 1 pictures').
//  - Orders: POD-1409 classic T-shirt black M ×5 and POD-1412 white L ×8 (both reserved at Main in the places story)
//    are sent to Al Nour today 11:30 by Ahmed Fawzy (Operations, the storekeeper's cover at Main), on one slip WS-0024
//    from Main: black M ×5 + white L ×2 (all Main has). The other 6 white L: Nasr City has 20 → Karim Adel hands them
//    to Al Nour on his own slip WS-0025 (a to-do on his home).
//    POD-1414: an embroidered cap ×2 at Al Fan, a product set "the printer or workshop brings the blank" (N-2).
//    POD-1316: WS-0019 (14 Dec, Main → Al Nour, white M 10 + L 10; the places story's) comes back today 12:05: WR-0019,
//    17 good, 2 spoiled (misprint), 1 missing = 3 × EGP 95 = EGP 285, the printer pays by default (N-3).
//    POD-1401 (black S ×2) and POD-1404 (white mug ×1) came back good and were marked done with no slip (screen 2).
//    POD-1410 (plain white M T-shirt ×3, sold plain) and POD-1413 (a ready-made mug "Best dad ever" ×1) go to packing
//    (OUT-0232, screen 3); packaging: BLK-0012, small carton ×10.
//    A stock job (screen 5): 24 mugs "Best dad ever" at Al Nour (EGP 22 a print), slip WS-0026 not tied to an order.
//    POD-1417: classic T-shirt white L ×4, embroidered at Al Fan (paid today 12:40). Main has no white L left (its 2 went
//    on WS-0024), but Al Fan already holds 6 white L of ours, free since POD-1398 was cancelled on 15 Dec (WS-0021): its
//    blanks are set aside there, and nothing leaves Main (screen 6).
const b = require('../mockup-places/base');

const { T, n } = b;

/** A Latin code inside text, kept left to right and on one line (W-91). */
const code = (c) => `<bdi class="l ni-nw">${c}</bdi>`;
/** «قطعة واحدة، قطعتين، ٣–١٠ قطع، ١١+ قطعة». */
const pcs = (k) => T(k === 1 ? 'قطعة واحدة' : k === 2 ? 'قطعتين' : k <= 10 ? `${n(k)} قطع` : `${n(k)} قطعة`, k === 1 ? '1 piece' : `${n(k)} pieces`);
/** Between the parts of a line: «، » in Arabic, « · » in English. */
const sep = () => T('، ', ' · ');
const arrow = () => `<span class="pl-arrow" aria-hidden="true">${T('←', '→')}</span>`;
/** A proposal waiting for Management's yes: its number in noinhouse-pictures.md's list. */
const prop = (k) => `<span class="ni-prop">${T(`اقتراح ${n(k)}`, `Proposal ${k}`)}</span>`;
/** «جديد» (what this decision adds or changes). */
const isNew = () => `<span class="pl-newtag">${T('جديد', 'New')}</span>`;
/** A field as the forms show it (a select drawn closed, with its value). */
const field = (label, value, cls = '') => `<div><span class="f">${label}</span><span class="win ${cls}">${value}</span></div>`;
const selv = (v) => `<span class="pl-selv">${v}</span><span class="pl-caret" aria-hidden="true">▾</span>`;
/**
 * The kit's table, each cell's content kept in one span: a phone's stacked table lays a cell's children side by side
 * (as the places pictures' `flow`), so a name with its code under it stays one block.
 */
const wrapCell = (c) => (c === '' || c == null ? '' : `<span class="ni-tc">${c}</span>`);
const table = (cols, rows, foot = null, cls = undefined) => b.table(cols, rows.map((r) => ({ ...r, cells: r.cells.map(wrapCell) })), foot ? foot.map(wrapCell) : foot, cls);

// ---- Names this story adds ----
const NM = {
  ...b.NM,
  shorouk: () => T('مطبعة الشروق', 'Al Shorouk print shop'),
  fan: () => T('ورشة الفن للتطريز', 'Al Fan embroidery'),
  houses: () => T('المطابع والورش', 'printers & workshops'),
  house: () => T('المطبعة/الورشة', 'the printer or workshop'),
  cap: () => T('كاب سادة أسود', 'Plain black cap'),
  ready: () => T('مج «أحسن أب في الدنيا» (جاهز)', 'Mug “Best dad ever” (ready-made)'),
};
/** The product codes (src/sku.js: product-colour-size). */
const SKU = { whiteS: '1001-01-01', whiteM: '1001-01-02', whiteL: '1001-01-03', blackS: '1001-02-01', blackM: '1001-02-02', mug: '1006-01-01' };

/** «⭐»: the sending place (orders are reserved from it; blanks go to printers & workshops from it). */
const star = () => `<span class="pl-star" title="${T('مكان التسليم', 'The sending place')}">⭐</span>`;

// ---- The page frame: the places kit's, with this decision's words ----
// («الورش» → «المطابع والورش»: the wording rule, a printer is not a workshop; «صرف» counts only what goes to packing.)
const PARTS = [
  ['home', 'الرئيسية', 'Home'], ['items', 'الأصناف', 'Items'], ['in', 'استلام', 'Receive'], ['out', 'صرف', 'Issue'],
  ['tr', 'التحويلات', 'Transfers'], ['ws', 'المطابع والورش', 'Printers & workshops', true], ['count', 'جرد', 'Counts'], ['buy', 'قائمة الشراء', 'To buy'],
  ['qr', 'ملصقات QR', 'QR labels'], ['rep', 'التقارير', 'Reports'],
];
/** The strip's badges in this story: to pack (out), slips to hand over and pieces due back (ws), and the places' own. */
const BADGES = {
  mgmt: { out: 4, ws: 2, tr: 4, count: 2, buy: 3 },
  keeper2: { out: 4, ws: 2, tr: 4, count: 2, buy: 3 },
  keeper1: { ws: 1, tr: 1, count: 1, buy: 3 },
};
function placeBar(at = 'main', who = 'mgmt', on = '') {
  if (who === 'keeper1') return `<p class="pl-one">📍 ${T('مكانك', 'Your place')}: <b>${b.PLACES[at].name()}</b></p>`;
  const opts = [...(who === 'mgmt' ? [['all', T('كل الأماكن', 'All places'), '']] : []), ...Object.keys(b.PLACES).map((k) => [k, b.PLACES[k].name(), b.PLACES[k].star ? star() : ''])];
  const manage = who === 'mgmt' ? `<button type="button" class="pl-manage${on === 'places' ? ' on' : ''}">⚙️ ${T('الأماكن', 'Places')}</button>` : '';
  return `<div class="pl-bar"><span class="pl-lbl">📍 ${T('المكان', 'Place')}</span><div class="pl-chips">${opts.map(([k, label, s]) => `<button type="button" class="pl-chip${k === at && on !== 'places' ? ' on' : ''}">${label}${s ? ` ${s}` : ''}</button>`).join('')}</div>${manage}</div>`;
}
function parts(on, who = 'mgmt', badges = null) {
  const bd = badges || BADGES[who] || {};
  return `<div class="wh-strip-wrap"><div class="parts" data-wh-strip role="tablist">${PARTS.map(([k, a, e, fresh]) => `<button type="button" role="tab" class="part${k === on ? ' on' : ''}" data-wh-view="${k}">${T(a, e)}${bd[k] ? ` <span class="n">${n(bd[k])}</span>` : ''}${fresh ? '<i class="pl-new"></i>' : ''}</button>`).join('')}</div><button type="button" class="wh-arr" data-wh-arr="left" dir="ltr" hidden>‹</button><button type="button" class="wh-arr" data-wh-arr="right" dir="ltr" hidden>›</button></div>`;
}
const PLACES_PAGE = ['places', 'الأماكن', 'Places'];
/** The proposal's note on top (as the places pictures'), and a second line naming the decision. */
const proto = () => `<p class="proto">${T('صورة مقترحة للموافقة · مفيش طباعة عندنا: كل الشغل عند المطابع والورش · الأرقام والأسماء كلها أمثلة', 'A proposed picture for approval · no printing in house: every job is made at printers & workshops · every number and name is an example')}</p>`;
/** The whole «المخزن» page: `lead` (the part's 2–3 lines), the switcher, the strip, then `body`. */
function page({ on, lead, at = 'main', who = 'mgmt', body, badges = null, extraBar = '' }) {
  const tab = on === 'places' ? PLACES_PAGE : PARTS.find((p) => p[0] === on);
  return `<div class="whm">${proto()}<div class="wh-leadbox"><p class="wh-tabname"><b>${T(tab[1], tab[2])}</b><button type="button" class="wh-info">ⓘ</button></p><p class="lead">${lead}</p></div>${placeBar(at, who, on)}${extraBar}${parts(on, who, badges)}<div class="wh-body" data-wh-part="${on}">${body}</div></div>`;
}

/** A QR drawn from a seed (copied from docs/warehouse/mockup/pages.js; the real slip carries the note's own code). */
function qr(seed, size = 64) {
  const N = 21;
  let s = 0;
  for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => { s = (s * 1103515245 + 12345) >>> 0; return (s >>> 16) & 1; };
  const finder = (x, y) => (x < 7 && y < 7) || (x >= N - 7 && y < 7) || (x < 7 && y >= N - 7);
  const fin = (x, y) => {
    const fx = x < 7 ? x : x - (N - 7);
    const fy = y < 7 ? y : y - (N - 7);
    return fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4);
  };
  let r = '';
  for (let y = 0; y < N; y += 1) {
    for (let x = 0; x < N; x += 1) {
      const on = finder(x, y) ? fin(x, y) : ((x === 7 || y === 7 || x === N - 8 || y === N - 8) && (x < 8 || y < 8 || x >= N - 8) ? 0 : rnd());
      if (on) r += `M${x} ${y}h1v1h-1z`;
    }
  }
  return `<svg class="qr" viewBox="-1 -1 ${N + 2} ${N + 2}" width="${size}" height="${size}" aria-hidden="true"><rect x="-1" y="-1" width="${N + 2}" height="${N + 2}" fill="#fff"/><path d="${r}" fill="#000"/></svg>`;
}

/**
 * A hand-over slip as it prints (no prices; W-90 point 11's way for a transfer): `no`, `when`, `from` (one of our places),
 * `to` (the printer or workshop's name), `lines` [{ order, item, code, qty, note? }], `foot` (the lines under the table),
 * `by` (who handed over), `forStock` (a stock job: no order).
 */
function slipPaper({ no, when, from, to, lines, foot = '', by, forStock = false }) {
  const total = lines.reduce((s, l) => s + l.qty, 0);
  // (On a phone the code goes under the item's name, so the name keeps the room.)
  const cols = [...(forStock ? [] : [[T('الطلب', 'Order')]]), [T('الصنف', 'Item')], [T('الكود', 'Code'), 'ni-cc'], [T('العدد', 'Qty'), 'n']];
  const rows = lines.map((l) => ({ cells: [...(forStock ? [] : [code(l.order)]), `${l.item}<small class="ni-pc">${code(l.code)}</small>${l.note ? `<small>${l.note}</small>` : ''}`, code(l.code), n(l.qty)] }));
  const foot2 = [...(forStock ? [] : [T('المجموع', 'Total')]), forStock ? T('المجموع', 'Total') : '', '', n(total)];
  return `<div class="paper pl-paper ni-paper">
      <div class="ph"><div><b>${T('إيصال تسليم خامات للمطبعة/الورشة', 'Materials hand-over slip')}</b><span class="muted small">${b.noteNo(no)}${sep()}${when}</span></div><div class="pl-qr">${qr(no, 72)}<span class="logo">${T('إبداع', 'ebda3')}</span></div></div>
      <div class="pl-route"><div><span class="muted small">${T('من', 'From')}</span><b>${b.PLACES[from].name()}</b><small>${b.PLACES[from].address()}</small></div>${arrow()}<div><span class="muted small">${T('لـ', 'To')}</span><b>${to}</b><small>${forStock ? T('شغلانة للمخزون، مش لطلب', 'A stock job, not for an order') : T('للطلبات اللي تحت', 'For the orders below')}</small></div></div>
      ${table(cols, rows, foot2, 'pl-st')}
      ${foot}
      <div class="sig"><div class="signed">${by}</div><div>${T('توقيع المستلم من المطبعة/الورشة', 'Signed for the printer or workshop')}</div></div>
    </div>`;
}

// ---- The job card (the side panel of «الإنتاج», drawn in its real markup: docs/no-inhouse pictures ni-2a / ni-2b) ----
const X_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
/** A design's small picture: a coloured garment shape with a word (a drawing, for the pictures only). */
function art(word, { bg = '#f1f3f6', shirt = '#20232b', ink = '#f6cf4b', size = 300 } = {}) {
  return `<svg viewBox="0 0 300 300" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="300" height="300" fill="${bg}"/><path d="M95 52l-55 30 22 48 28-12v135h120V118l28 12 22-48-55-30c-8 16-24 24-55 24s-47-8-55-24z" fill="${shirt}" stroke="#c3c8d2" stroke-width="2"/><text x="150" y="168" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-weight="700" font-size="34" fill="${ink}">${word}</text></svg>`;
}
const dataUri = (svg) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
/**
 * The job card: `head` (title, pills, sub line, the warehouse line), `body` (the cards inside), `acts` (the bottom bar).
 * render.js puts it into the page as the real panel (#na-panel, its scrim, body.na-panel-open).
 */
function jobCard({ title, pills = '', sub, lines = '', body, acts, note = null }) {
  return `<header class="na-panel-head na-job-head">
      <div class="na-job-h"><h2 id="na-panel-h">${title}</h2> ${pills}</div>
      <button type="button" class="btn na-x" data-panel-close aria-label="${T('اقفل', 'Close')}">${X_ICON}</button>
      <div class="na-job-sub">${sub}</div>
      ${lines}
    </header>
    <div class="na-panel-body">
      <p class="ni-proto" style="margin:0">${note || T('صورة مقترحة للموافقة · الأرقام والأسماء أمثلة', 'A proposed picture for approval · the numbers and names are examples')}</p>
      ${body}
    </div>
    <div class="na-actions">${acts}</div>`;
}

// ---- Styles for what is new only (everything else is the real «المخزن» and dashboard CSS) ----
const CSS = `
.ni-proto{margin:0 0 12px;padding:6px 12px;border-radius:8px;background:#fff7e0;color:#8a5a00;font-size:13px;font-weight:600}
.ni-prop{display:inline-block;margin-inline-start:6px;padding:0 8px;border-radius:6px;background:#2a44b8;color:#fff;font-size:11.5px;font-weight:700;vertical-align:middle;white-space:nowrap;line-height:1.7}
.whm bdi.ni-nw,bdi.ni-nw{white-space:nowrap}
.whm .pl-paper{max-width:none}
.whm .pl-qr{display:flex;align-items:center;gap:10px;flex:none}
.whm .pl-route{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:10px;align-items:center;margin:0 0 12px}
.whm .pl-route>div{border:1px solid var(--line);border-radius:10px;padding:8px 10px;min-width:0}
.whm .pl-route b{display:block;font-size:14.5px}
.whm .pl-route small{display:block;color:var(--ink2);font-size:12px}
.whm .pl-route .pl-arrow{font-size:18px;font-weight:800}
.whm .ni-paper .ni-pnote{margin:10px 0 0;font-size:13px;color:var(--ink2);line-height:1.7}
.whm .ni-paper table.wt td small{display:block;color:var(--ink2);font-size:12px}
.whm .pl-selv{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.whm .pl-caret{color:var(--ink2);font-size:12px;flex:none}
.whm .rule.ni-r{flex-wrap:nowrap;align-items:flex-start}
.whm .rule.ni-r>span:last-child{min-width:0}
.whm .ni-mt{margin-top:14px}
.whm .ni-p{margin:10px 0 0;line-height:1.7}
.whm .ni-was{display:inline-block;color:#9aa1ad;text-decoration:line-through;font-weight:600;margin-inline-end:6px}
.whm .ni-steps li span{line-height:1.7}
.whm .ni-hl{outline:2px solid #2a44b8;outline-offset:2px;border-radius:12px}
.whm .ni-off{opacity:.55}
.whm .note-no{white-space:nowrap}
.whm .ni-paper table.wt td small.ni-pc{display:none}
@media (max-width:700px){
 .whm table.wt.stack td>.ni-tc{text-align:end;min-width:0}
 .whm table.wt.stack tfoot tr{flex-wrap:wrap;column-gap:12px}
 .whm table.wt.stack tfoot td{width:auto;flex:1 1 100%}
 .whm table.wt.stack tfoot td:empty{display:none}
 .whm table.wt.stack tfoot td:first-child::before{display:none}
 .whm .pl-selv{white-space:normal}
 .whm .ni-paper .ni-cc{display:none}
 .whm .ni-paper table.wt td small.ni-pc{display:block}
 .whm .pl-paper{padding:16px 14px}
 .whm .pl-paper .ph{flex-wrap:wrap}
 .whm .pl-route{grid-template-columns:minmax(0,1fr)}
 .whm .pl-route .pl-arrow{display:none}
}`;

module.exports = {
  ...b,
  code, pcs, sep, arrow, prop, isNew, field, selv, table, NM, SKU, star, placeBar, parts, page, proto, qr, slipPaper, art, dataUri, jobCard, CSS,
  BASE_CSS: b.CSS,
};
