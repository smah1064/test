'use strict';
// Picture 5: refill suggestions and «قائمة الشراء» over all places (docs/warehouse/places-plan.md §4.5; Management's
// answer 5: each place may have its own minimum; a place under it gets a refill that suggests a transfer from a place
// with spare; «to buy» looks at all places together, so we never buy what another place holds).
//  5a The suggestions, on top of «التحويلات» (Management on «كل الأماكن»): spare = a place's available − its own
//     minimum; transfer what is spare, buy only the rest. Grouped by route, so one tap makes one transfer (picture 4a,
//     filled) with every line of that route; each group says who sends (the sending place's storekeeper; Management may
//     too) and that the receiving place sees it as information only (picture 1b).
//  5b «قائمة الشراء» over all places: white L ×1, black L ×2, DTF film 1 roll (3 lines), each saying what comes by
//     transfer and for which place; and what is not on it because another place has spare (black M).
// Nothing copied from base.js; the small helpers below are this file's own.
const b = require('./base');

const { T, n, tag, ico, row, numBox, egp, mgTag, card, NM, PLACES, STORY, placeTag, star, isNew } = b;

/** base's `rule()`, with the icon kept beside a long text (as the real «جرد» and «التقارير» rules). */
const rule = (icon, html, cls = '') => b.rule(icon, html, `pl-r ${cls}`.trim());
/** base's `page()`, with the «قائمة الشراء» badge at the story's 3 lines (base.js PARTS still says 2; s1-home says 3). */
const page = (o) => b.page(o).replace(/(data-wh-view="buy">[^<]*<span class="n">)[^<]*/, `$1${n(3)}`);

/** A Latin code inside text (base's `code()`), kept on one line. */
const code = (c) => `<bdi class="l pl-nw">${c}</bdi>`;
const pcs = (k) => T(k === 1 ? 'قطعة واحدة' : k === 2 ? 'قطعتين' : k <= 10 ? `${n(k)} قطع` : `${n(k)} قطعة`, k === 1 ? '1 piece' : `${n(k)} pieces`);
const arrow = () => `<span class="pl-arrow" aria-hidden="true">${T('←', '→')}</span>`;
const wayI = (from, to) => `<span class="pl-way pl-wayi">${placeTag(from, 'from')}${arrow()}${placeTag(to, 'to')}</span>`;
/** «التحويلات»'s lead (the same as picture 4's). */
const LEAD = () => T(
  'النقل بين أماكننا: المكان اللي بيبعت بيعمل «إذن تحويل» بيمشي مع البضاعة، والمكان اللي بيستلم بيعِد اللي وصل. أي فرق بيروح للإدارة. اللي في الطريق لسه بتاعنا.',
  'Moving stock between our places: the place that sends makes a transfer slip that travels with the goods, and the place that receives counts what arrived. Any gap goes to Management. What is on the way is still ours.',
);

// ---- The story's numbers (base.js STORY) ----
const TEE = STORY.tee;
const avail = (p, c, s) => TEE.at[p][c][s] - ((((TEE.reserved[p] || {})[c]) || {})[s] || 0);
const need = (p, c, s) => Math.max(0, TEE.min(p, c, s) - avail(p, c, s));
const spare = (p, c, s) => Math.max(0, avail(p, c, s) - TEE.min(p, c, s));
// nasr black M needs 12, main spare 25 → 12; main white L needs 16, nasr spare 15 → 15 + buy 1; main black L 6, 4 → 4 + 2.
const S = {
  bM: { need: need('nasr', 'black', 'M'), spare: spare('main', 'black', 'M') },
  wL: { need: need('main', 'white', 'L'), spare: spare('nasr', 'white', 'L') },
  bL: { need: need('main', 'black', 'L'), spare: spare('nasr', 'black', 'L') },
  film: { need: STORY.film.min.main - STORY.film.at.main },
};
for (const k of ['bM', 'wL', 'bL']) { S[k].move = Math.min(S[k].need, S[k].spare); S[k].buy = S[k].need - S[k].move; }

// ==================== 5a: the suggestions, on top of «التحويلات» ====================
/** A suggestion's two lines: the place that needs it, and the place that has spare. */
const two = (a, c) => `${a}<br>${c}`;
const side = (move, buy, unit = null) => `<div class="q pl-rq">${move ? `<b>${n(move)}</b><small>${T('تحويل', 'transfer')}</small>` : `<b>${n(buy)}</b><small>${unit || T('شراء', 'to buy')}</small>`}${move && buy ? `<small class="pl-buy">${T(`+ شراء ${n(buy)}`, `+ buy ${n(buy)}`)}</small>` : ''}</div>`;
function suggestions() {
  const teeT = (c, s) => T(`تيشيرت ${c === 'white' ? 'أبيض' : 'أسود'} ${s}`, `${c === 'white' ? 'White' : 'Black'} ${s} T-shirt`);
  const head = (from, to, who) => `<div class="pl-ghead pl-gw">🔁 ${wayI(from, to)}<span class="pl-gsub">${T('بيبعت', 'Sent by')}: ${who}</span></div>`;
  const foot = (said, label) => `<div class="pl-gfoot"><span class="muted small">${said}</span><button type="button" class="btn btn-sm btn-dark">${label}</button></div>`;
  const rows = [
    head('main', 'nasr', `${NM.keeper()} (${PLACES.main.short()})`),
    row(ico('👕'), teeT('black', 'M'), two(
      T(`مدينة نصر: متاح ٣ والحد ١٥، يعني محتاج ${n(S.bM.need)}`, `Nasr City: 3 available, minimum 15 → needs ${n(S.bM.need)}`),
      T(`الرئيسي: متاح ٣٥ (على الرف ٤٠، محجوز ٥ لـ ${code('POD-1409')}) والحد ١٠، يعني زيادة ${n(S.bM.spare)}`, `Main: 35 available (40 on the shelf, 5 reserved for ${code('POD-1409')}), minimum 10 → ${n(S.bM.spare)} spare`),
    ), side(S.bM.move, S.bM.buy)),
    foot(T(`على قايمة ${NM.keeper()} في الرئيسي؛ ${NM.karim()} بيشوفه معلومة بس.`, `On ${NM.keeper()}’s list at Main; ${NM.karim()} sees it as information only.`), T(`حوّل ${n(12)} من الرئيسي`, `Transfer ${n(12)} from Main`)),
    head('nasr', 'main', `${NM.karim()} (${PLACES.nasr.short()})`),
    row(ico('👕'), teeT('white', 'L'), two(
      T(`الرئيسي: متاح −٦ (على الرف ٢، محجوز ٨ لـ ${code('POD-1412')}) والحد ١٠، يعني محتاج ${n(S.wL.need)}`, `Main: −6 available (2 on the shelf, 8 reserved for ${code('POD-1412')}), minimum 10 → needs ${n(S.wL.need)}`),
      T(`مدينة نصر: متاح ٢٠ والحد ٥، يعني زيادة ${n(S.wL.spare)}`, `Nasr City: 20 available, minimum 5 → ${n(S.wL.spare)} spare`),
    ), side(S.wL.move, S.wL.buy)),
    row(ico('👕'), teeT('black', 'L'), two(
      T(`الرئيسي: متاح ٤ والحد ١٠، يعني محتاج ${n(S.bL.need)}`, `Main: 4 available, minimum 10 → needs ${n(S.bL.need)}`),
      T(`مدينة نصر: متاح ٩ والحد ٥، يعني زيادة ${n(S.bL.spare)}`, `Nasr City: 9 available, minimum 5 → ${n(S.bL.spare)} spare`),
    ), side(S.bL.move, S.bL.buy)),
    foot(T(`على قايمة ${NM.karim()} في مدينة نصر؛ ${NM.keeper()} بيشوفه معلومة بس.`, `On ${NM.karim()}’s list in Nasr City; ${NM.keeper()} sees it as information only.`), T(`حوّل ${n(S.wL.move + S.bL.move)} من مدينة نصر`, `Transfer ${n(S.wL.move + S.bL.move)} from Nasr City`)),
    `<div class="pl-ghead pl-gw">🛒 ${T('مفيش زيادة في أي مكان: للشراء', 'No place has spare: to buy')}</div>`,
    row(ico('🎞️'), `${NM.film()} ${placeTag('main')}`, two(
      T('الرئيسي: ٣ رول والحد ٤، يعني محتاج رول واحد', 'Main: 3 rolls, minimum 4 → needs 1 roll'),
      T('مفيش منه في مدينة نصر', 'None in Nasr City'),
    ), side(0, S.film.need, T('رول، شراء', 'roll to buy'))),
    `<div class="pl-gfoot"><span class="muted small">${T(`الباقي بعد التحويل كمان في قائمة الشراء: تيشيرت أبيض L ${n(S.wL.buy)}، وتيشيرت أسود L ${n(S.bL.buy)}.`, `What transfers can’t cover is on the “to buy” list too: white L ${n(S.wL.buy)}, black L ${n(S.bL.buy)}.`)}</span><button type="button" class="btn btn-sm">${T('قائمة الشراء (٣ سطور)', 'To buy (3 lines)')} ${T('←', '→')}</button></div>`,
  ].join('');
  return card(`${T('اقتراحات التحويل', 'Refill suggestions')}${isNew()}`, `<div class="wrows">${rows}</div>`, {
    sub: T('الزيادة = المتاح في المكان − حده. بنحوّل الزيادة الأول، ونشتري الباقي بس.', 'Spare = what a place has available − its own minimum. We transfer what is spare first, and buy only the rest.'),
    side: `<button type="button" class="btn btn-sm">${T('اقفل', 'Fold')} ▴</button>`,
  });
}
function tapCard() {
  const field = (label, value, cls = '') => `<div><span class="f">${label}</span><span class="win ${cls}">${value}</span></div>`;
  const body = `<div class="fg pl-fg3">${field(T('من', 'From'), PLACES.nasr.short())}${field(T('إلى', 'To'), `${PLACES.main.short()} ${star()}`)}${field(T('بيبعت', 'Sent by'), NM.karim(), 'dim')}</div>
    ${b.table([[T('الصنف', 'Item')], [T('هيتبعت', 'To send'), 'n']], [
    { cells: [`${T('تيشيرت أبيض L', 'White L T-shirt')}<small>${code('1001-01-03')}</small>`, n(S.wL.move)] },
    { cells: [`${T('تيشيرت أسود L', 'Black L T-shirt')}<small>${code('1001-02-03')}</small>`, n(S.bL.move)] },
  ], [T('المجموع', 'Total'), n(S.wL.move + S.bL.move)], 'pl-tt')}
    <p class="muted small pl-p">${T('الأرقام متكتبة من الاقتراح، وتقدر تغيّرها قبل ما تبعت. بعدها زي صورة ٤-أ بالظبط: الإذن بيتطبع بالـ QR.', 'The numbers come from the suggestion and can be changed before sending. Then exactly as picture 4a: the slip prints with its QR.')}</p>`;
  return card(T('الدوسة بتفتح «تحويل جديد» متعبّي', 'One tap opens “New transfer”, filled'), body, { sub: T(`مثال: «حوّل ${n(19)} من مدينة نصر»`, `For example: “Transfer ${n(19)} from Nasr City”`) });
}
function whoCard() {
  return card(T('مين بيدوس', 'Who taps'), `<div class="wrows">
      ${row(ico('📤', 'green'), T('أمين مخزن المكان اللي بيبعت', 'The storekeeper of the place that sends'), T('الاقتراح على قايمته هنا وفي «الرئيسية» بتاعته، بزرار «حوّل».', 'The suggestion is on his list here and on his home, with the “Transfer” button.'))}
      ${row(ico('🌐', 'blue'), T('الإدارة', 'Management'), T('بتشوف كل الاقتراحات، وتقدر تدوس على أي واحد.', 'Sees every suggestion and can tap any of them.'))}
      ${row(ico('👁️'), T('أمين مخزن المكان اللي بيستلم', 'The storekeeper of the place that receives'), T('بيشوفه معلومة بس: «الاقتراح عند الرئيسي: هو اللي بيبعت» (صورة ١-ب).', 'Sees it as information only: “The suggestion is on Main’s list: Main sends” (picture 1b).'))}
    </div>`);
}
function refill() {
  const nums = `<div class="wnums pl-three">
    ${numBox(pcs(18), T('في الطريق', 'On the way'), `${code('TR-0007')}${T('، ', ' · ')}${T('من الرئيسي لمدينة نصر', 'Main to Nasr City')}`)}
    ${numBox(n(1), T('مستني الإدارة', 'Waiting for Management'), `${T('فرق', 'The gap on')} ${code('TR-0006')}: ${T('مج واحد مكسور', '1 broken mug')}`, 'warn')}
    <div class="wnum lock"><b>${egp(STORY.value.way)}</b><span>${T('قيمة اللي في الطريق', 'Value on the way')}</span><small>${mgTag()}</small></div>
  </div>`;
  const why = rule('ⓘ', T('<b>ليه هنا مش في «قائمة الشراء»:</b> اللي بيدوس هو أمين مخزن المكان اللي بيبعت، والدوسة بتعمل تحويل، ده شغل «التحويلات». «قائمة الشراء» بتورّي الباقي بس، وفيها لينك لهنا.', '<b>Why here and not in “To buy”:</b> whoever taps is the storekeeper of the place that sends, and a tap makes a transfer, which is the work of “Transfers”. “To buy” shows only the rest, with a link here.'));
  return page({
    on: 'tr', at: 'all', who: 'mgmt', lead: LEAD(),
    body: `${nums}<div class="g2">${suggestions()}<div class="stack">${tapCard()}${whoCard()}${why}</div></div>
      <p class="muted small pl-below">${T('وتحت الاقتراحات: قايمة التحويلات نفسها (صورة ٤-ب).', 'Below the suggestions: the transfers themselves (picture 4b).')}</p>`,
  });
}

// ==================== 5b: «قائمة الشراء» over all places ====================
function toBuy() {
  const chip = (ar, en, k, on = false) => `<button type="button" class="wchip${on ? ' on' : ''}">${T(ar, en)} <small>${n(k)}</small></button>`;
  const tool = `<div class="wtool buy-tool"><div class="wchips">${chip('كله', 'All', 3, true)}${chip('لطلبات مدفوعة', 'For paid orders', 0)}${chip('قرب يخلص', 'Running low', 3)}</div><span class="buy-sp"></span><button type="button" class="btn">🖨️ ${T('اطبع', 'Print')}</button></div>`;
  const all = rule('🔁', `${T('<b>كل الأماكن مع بعض:</b> عمرنا ما بنشتري حاجة فيه منها زيادة في مكان تاني. الزيادة بتتحوّل الأول، واللي هنا هو الباقي بس. القايمة واحدة للشركة كلها، أي مكان تختاره من فوق.', '<b>All places together:</b> we never buy what another place holds spare. The spare is transferred first; what is here is only the rest. It is one list for the whole company, whichever place is chosen at the top.')}${isNew()} <button type="button" class="link small btn-link pl-link">${T('اقتراحات التحويل ←', 'Refill suggestions →')}</button>`, 'pl-all');
  const qty = (v, unit = '') => `<span class="buy-qcell"><input class="win buy-q" inputmode="decimal" autocomplete="off" value="${n(v)}" aria-label="${T('هنشتري كام', 'How many to buy')}">${unit ? `<span class="muted small">${unit}</span>` : ''}</span>`;
  const why = (sub, more) => `${tag(T('قرب يخلص', 'Low'), 'amber')}<span class="pl-why"><small>${sub}</small><small class="pl-tr">${more}</small></span>`;
  const cols = [[T('الصنف', 'Item')], [T('ليه', 'Why')], [T('الكمية', 'Qty'), 'n'], [`${T('لمين', 'For')}${isNew()}`]];
  const group = (name, rows) => `<div class="wcard buy-group">
      <div class="whead"><h2>${name}<small>${T('المورد المعتاد، وآخر سعر وآخر شراء عند الحسابات', 'The usual supplier · last price and last purchase with Finance')}</small></h2><div class="wacts"><button type="button" class="btn btn-sm btn-whatsapp">💬 ${T('ابعت القايمة واتساب', 'Send the list on WhatsApp')}</button></div></div>
      ${b.table(cols, rows).replace(/data-l="[^"]*newtag[^"]*"/g, `data-l="${T('لمين', 'For')}"`)}
    </div>`;
  const textile = group(T('شركة النسيج المصري', 'Egyptian Textile Co.'), [
    { cells: [`${T('تيشيرت أبيض L', 'White L T-shirt')}<small>${code('1001-01-03')}</small>`, why(T('كل الأماكن: متاح ١٤ (على الرف ٢٢، محجوز ٨)، والحدود ١٥', 'All places: 14 available (22 on the shelf, 8 reserved), minimums 15'), T(`🔁 ${n(S.wL.move)} جايين بتحويل من مدينة نصر، منهم ٦ لـ ${code('POD-1412')}`, `🔁 ${n(S.wL.move)} come by transfer from Nasr City, 6 of them for ${code('POD-1412')}`)), qty(S.wL.buy), placeTag('main')] },
    { cells: [`${T('تيشيرت أسود L', 'Black L T-shirt')}<small>${code('1001-02-03')}</small>`, why(T('كل الأماكن: متاح ١٣، والحدود ١٥', 'All places: 13 available, minimums 15'), T(`🔁 ${n(S.bL.move)} جايين بتحويل من مدينة نصر`, `🔁 ${n(S.bL.move)} come by transfer from Nasr City`)), qty(S.bL.buy), placeTag('main')] },
  ]);
  const nile = group(T('شركة النيل للخامات', 'Nile Supplies Co.'), [
    { cells: [`${NM.film()}<small>${code('S-DTF-60')}</small>`, why(T('كل الأماكن: ٣ رول، كلهم في الرئيسي، والحد ٤', 'All places: 3 rolls, all at Main, minimum 4'), T('مفيش زيادة في أي مكان', 'No place has spare')), qty(S.film.need, T('رول', 'roll')), placeTag('main')] },
  ]);
  const notOn = card(`${T('مش في القايمة: فيه زيادة في مكان تاني', 'Not on the list: another place has spare')}${isNew()}`, `<div class="wrows">
      ${row(ico('👕'), `${T('تيشيرت أسود M', 'Black M T-shirt')} ${placeTag('nasr')}`, T(`مدينة نصر تحت حده (٣ من ١٥)، بس الرئيسي فيه ${n(S.bM.spare)} زيادة: بيتحوّل ${n(S.bM.move)}، مش بيتشترى. كل الأماكن: متاح ٣٨، والحدود ٢٥.`, `Nasr City is under its minimum (3 of 15), but Main has ${n(S.bM.spare)} spare: ${n(S.bM.move)} are transferred, not bought. All places: 38 available, minimums 25.`), `<div class="wacts">${tag(T('تحويل', 'Transfer'), 'violet')}</div>`)}
    </div>`);
  const howQty = rule('ⓘ', T('الكمية بتبدأ باللي كل الأماكن مع بعض ناقصاه بعد التحويلات، وتقدر تغيّرها قبل ما تبعت. «لمين»: المكان اللي محتاجها، وهناك تتستلم وتتعِد في «استلام»؛ ساعتها السطر بيختفي لوحده.', 'The quantity starts as what all places together still lack after the transfers, and you can change it before sending. “For”: the place that needs it, where it is received and counted in “Receive”; the line then goes away by itself.'), 'buy-rule');
  return page({
    on: 'buy', at: 'all', who: 'mgmt',
    lead: T('اللي محتاجين نشتريه للشركة كلها، من كل الأماكن مع بعض: كل حاجة بتتشترى مع الطلب لطلب مدفوع، وكل صنف المتاح بتاعه في كل الأماكن أقل من حدوده. الطلب من المورد بيحصل برّه السيستم؛ دي قايمة تبعتها أو تطبعها.', 'What we need to buy for the whole company, all places together: everything bought per order for a paid order, and every stocked item whose available stock across all places is under their minimums. Ordering from the supplier happens outside the system; this is a list to send or print.'),
    body: `${tool}${all}${textile}${nile}${notOn}${howQty}`,
  });
}

const CSS = `
.whm .rule.pl-r{flex-wrap:nowrap;align-items:flex-start}
.whm bdi.pl-nw{white-space:nowrap}
.whm .pl-way.pl-wayi{display:inline-flex;gap:6px;vertical-align:middle;font-weight:600}
.whm .pl-ghead.pl-gw{flex-wrap:wrap;row-gap:4px}
.whm .pl-gsub{margin-inline-start:auto;font-weight:600;font-size:12.5px;color:var(--ink2)}
.whm .pl-gfoot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 12px;padding:10px 14px;border-top:1px solid var(--line);background:#fbfcff}
.whm .pl-gfoot .muted{flex:1 1 220px;line-height:1.6}
.whm .pl-rq small{display:block}
.whm .pl-buy{color:#8a5a00;font-weight:700}
.whm .wnums.pl-three{grid-template-columns:repeat(3,minmax(0,1fr))}
.whm .pl-fg3{grid-template-columns:repeat(3,minmax(0,1fr))}
.whm .pl-fg3 .win{font-size:13.5px;padding:0 10px}
.whm .pl-p{margin:10px 0 0;line-height:1.7}
.whm .pl-below{margin:4px 0 0}
.whm .pl-link{background:none;border:0;padding:0;font:inherit;font-size:13px;cursor:pointer}
.whm .buy-group table.wt td small.pl-tr{color:#5b2ab8;font-weight:600}
.whm .buy-group .pl-why{display:block;min-width:0}
@media (max-width:700px){
 .whm .wnums.pl-three{grid-template-columns:repeat(2,minmax(0,1fr))}
 .whm .wnums.pl-three>.wnum:last-child{grid-column:1/-1}
 .whm .pl-fg3{grid-template-columns:minmax(0,1fr)}
 .whm .pl-gsub{margin-inline-start:0;flex-basis:100%}
 .whm .pl-gfoot .btn{flex:1 1 100%}
}`;

module.exports = {
  SCREENS: [
    { n: '5a', id: 'refill', html: () => refill() },
    { n: '5b', id: 'buy', html: () => toBuy() },
  ],
  CSS,
};
