'use strict';
// Picture 2: «الأماكن» (places-plan.md §4.2), Management only, opened by «⚙️ الأماكن» next to the place switcher.
//  A card per place (its names, address, ⭐ the production place; who works there; what it holds and its value; the
//  transfers on the way to or from it; «غيّر الاسم», «خليه مكان الإنتاج», «أرشف»), the production place's rules (with
//  the proposal for reservations already made when it changes), the «أضف مكان» form, the renamed «المخزن», and a short
//  "who works where" that leads to the ticks (picture 7).
const b = require('./base');

const { T, n, egp, tag, mgTag, noteNo, code, ico, btn, row, rule, card, dots, NM, PLACES, STORY, placeTag, star } = b;
/** «قطعة واحدة، قطعتين، ٣–١٠ قطع، ١١+ قطعة» (a local copy of s1-home.js's). */
const pcs = (k) => T(k === 1 ? 'قطعة واحدة' : k === 2 ? 'قطعتين' : k <= 10 ? `${n(k)} قطع` : `${n(k)} قطعة`, k === 1 ? '1 piece' : `${n(k)} pieces`);
/** The place's name in the other language, kept in its own direction. */
const other = (k) => (T(true, false) ? `<bdi dir="ltr">${EN_NAME[k]}</bdi>` : `<bdi dir="rtl">${AR_NAME[k]}</bdi>`);
const EN_NAME = { main: 'Main warehouse', nasr: 'Nasr City store' };
const AR_NAME = { main: 'المخزن الرئيسي', nasr: 'مخزن مدينة نصر' };
/** The story's T-shirts at a place (every size × colour). */
const teeAt = (k) => Object.values(STORY.tee.at[k]).reduce((s, c) => s + Object.values(c).reduce((x, y) => x + y, 0), 0);
const lines = (k) => Object.values(STORY.tee.at[k]).reduce((s, c) => s + Object.values(c).filter((q) => q > 0).length, 0)
  + ['mug', 'film', 'carton'].filter((m) => STORY[m].at[k] > 0).length;
const qWay = (label, cls = 'violet') => `<div class="q">${tag(label, cls)}</div>`;
const head = (txt) => `<div class="pl-ghead">${txt}</div>`;

/** What a place holds: «١٢٩ تيشيرت، ٤٨ مج، ٣ رولات فيلم DTF، ٣٥ كرتونة». */
function holds(k) {
  const film = STORY.film.at[k];
  return dots([
    T(`${n(teeAt(k))} تيشيرت`, `${n(teeAt(k))} T-shirts`),
    T(`${n(STORY.mug.at[k])} مج`, `${n(STORY.mug.at[k])} mugs`),
    film ? T(`${n(film)} ${film <= 10 ? 'رولات' : 'رول'} فيلم DTF`, `${n(film)} rolls of DTF film`) : '',
    T(`${n(STORY.carton.at[k])} كرتونة`, `${n(STORY.carton.at[k])} cartons`),
  ]);
}

function placeCard(k) {
  const p = PLACES[k];
  const main = k === 'main';
  const people = [
    head(`👥 ${T('مين بيشتغل هنا', 'Who works here')}`),
    row(ico('👤'), `${T('أمين المخزن', 'Storekeeper')}: ${main ? NM.keeper() : NM.karim()}`, T('بيستلم ويصرف ويجرد هنا، وبيشوف المكان ده بس', 'Receives, issues and counts here, and sees only this place')),
    main
      ? row(ico('🙋'), `${T('بيغطي لما يغيب', 'Covers when he is away')}: ${NM.ahmed()}`, T('من التشغيل: بيصرف بس، والإذن بيتسجل باسمه', 'Operations: issues only, signed in his name'))
      : row(ico('🙋'), `${T('بيغطي لما يغيب', 'Covers when he is away')}: <span class="muted">${T('محدش', 'no one')}</span>`, T('تقدر تعلّم حد من التشغيل في «الفريق والصلاحيات»', 'You can tick someone from Operations in “Team & permissions”')),
  ];
  const what = [
    head(`📦 ${T('فيه إيه', 'What it holds')}`),
    row(ico('📦', 'blue'), T(`${n(4)} أصناف، ${n(lines(k))} مقاس ولون`, `4 items · ${n(lines(k))} sizes & colours`), holds(k),
      `<div class="q"><b>${egp(STORY.value[k], 2)}</b><small>${mgTag()}</small></div>`),
  ];
  // The transfers between our two places (TR-0007 main → nasr today; TR-0006 nasr → main, its broken mug still on the way).
  const way = main ? [
    row(ico('🚚', 'violet'), `${T('رايح لمدينة نصر', 'Going to Nasr City')} ${noteNo('TR-0007')}`, dots([pcs(18), T('اتبعت النهارده ١٠:٤٠ من محمود حسن', 'sent today 10:40 by Mahmoud Hassan')]), qWay(T('في الطريق', 'On the way'))),
    row(ico('🚚', 'violet'), `${T('جاي من مدينة نصر', 'Coming from Nasr City')} ${noteNo('TR-0006')}`, T('اتعدّ النهارده ٠٩:١٥: ٩ سليم، ومج واحد مكسور لسه في الطريق لحد ما الإدارة تقرر', 'Counted today 09:15: 9 good; 1 broken mug stays on the way until Management decides'), qWay(T('مستني الإدارة', 'Waiting for Management'), 'amber')),
  ] : [
    row(ico('🚚', 'violet'), `${T('جاي من الرئيسي', 'Coming from Main')} ${noteNo('TR-0007')}`, dots([pcs(18), T('كريم يعدّه لما يوصل', 'Karim counts it when it arrives')]), qWay(T('في الطريق', 'On the way'))),
    row(ico('🚚', 'violet'), `${T('رايح للرئيسي', 'Going to Main')} ${noteNo('TR-0006')}`, T('اتبعت ١٦ ديسمبر من كريم عادل: مج واحد مكسور مستني قرار الإدارة', 'Sent 16 Dec by Karim Adel: 1 broken mug waits for Management’s decision'), qWay(T('مستني الإدارة', 'Waiting for Management'), 'amber')),
  ];
  const why = main
    ? T('مينفعش يتأرشف: فيه بضاعة، وفيه تحويلين في الطريق منه وليه، وهو مكان الإنتاج (خلّي مكان تاني مكان الإنتاج الأول).', 'Can’t be archived: it holds stock, two transfers are on the way to and from it, and it is the production place (make another place the production place first).')
    : T('مينفعش يتأرشف: فيه بضاعة، وفيه تحويلين في الطريق منه وليه.', 'Can’t be archived: it holds stock, and two transfers are on the way to and from it.');
  const acts = `<div class="wacts pl-pc-acts">
      ${btn(`✏️ ${T('غيّر الاسم', 'Rename')}`)}
      ${main ? `<span class="tg amber pl-pc-prod">⭐ ${T('ده مكان الإنتاج', 'This is the production place')}</span>` : btn(`⭐ ${T('خليه مكان الإنتاج', 'Make it the production place')}`)}
      <button type="button" class="btn btn-sm" disabled>🗄️ ${T('أرشف', 'Archive')}</button>
    </div>
    <p class="pl-pc-why">🔒 ${why}</p>`;
  const sub = dots([`${T('بالإنجليزي', 'In Arabic')}: ${other(k)}`, p.address()]);
  const side = main ? `<span class="tg amber">⭐ ${T('مكان الإنتاج', 'Production place')}</span>` : `<span class="muted small">${p.since()}</span>`;
  return card(`📍 ${p.name()}${p.star ? ` ${star()}` : ''}`, `<div class="wrows">${people.join('')}${what.join('')}${head(`🚚 ${T('في الطريق منه وليه', 'On the way to or from it')}`)}${way.join('')}</div>${acts}`, { sub, side, cls: 'pl-pc-card' });
}

function addForm() {
  const field = (label, hint, dir = '') => `<div><span class="f">${label}</span><div class="win dim"${dir ? ` dir="${dir}"` : ''}>${hint}</div></div>`;
  return card(`➕ ${T('أضف مكان', 'Add a place')}`, `
    <div class="fg two">
      ${field(T('الاسم بالعربي', 'Name in Arabic'), T('اسم المكان زي ما الفريق بيقوله', 'As the team says it in Arabic'), 'rtl')}
      ${field(T('الاسم بالإنجليزي', 'Name in English'), T('للشاشات الإنجليزي', 'For the English screens'), 'ltr')}
    </div>
    <div class="pl-pc-addr">${field(T('العنوان (اختياري)', 'Address (optional)'), T('المنطقة والشارع', 'Area and street'))}</div>
    ${rule('📭', T('المكان الجديد بيبدأ <b>فاضي</b>: المخزون بيوصله بتحويل من مكان تاني أو باستلام بضاعة. ولو فيه بضاعة هناك أصلًا، بيتعمل له <b>جرد أول</b> لوحده.', 'A new place starts <b>empty</b>: its stock arrives by a transfer from another place or by receiving goods. If goods are already there, it gets its own <b>first count</b>.'))}
    ${rule('👥', T('بعد ما تضيفه: علّم مين بيشتغل فيه من «الفريق والصلاحيات».', 'Once added: tick who works there in “Team & permissions”.'))}
    <div class="wacts" style="justify-content:flex-end">${btn(T('إلغاء', 'Cancel'))}${btn(T('أضف المكان', 'Add the place'), 'btn-primary')}</div>`, { sub: T('مكان تخزين تاني بتاعنا، بعنوان تاني', 'Another storage place of ours, at another address') });
}

function whoWhere() {
  const all = `<span class="tg">🌐 ${T('كل الأماكن', 'Every place')}</span>`;
  const person = (name, role, side) => row(ico('👤'), name, role, `<div class="q">${side}</div>`);
  return card(`👥 ${T('مين بيشتغل فين', 'Who works where')}`, `<div class="wrows pl-pc-who">
      ${person(NM.keeper(), T('أمين المخزن', 'Storekeeper'), placeTag('main'))}
      ${person(NM.ahmed(), T('التشغيل: بيغطي لما أمين المخزن يغيب', 'Operations: covers when the storekeeper is away'), placeTag('main'))}
      ${person(NM.karim(), T('أمين المخزن', 'Storekeeper'), placeTag('nasr'))}
      ${person(NM.mona(), T('الحسابات: بتشوف كل الأماكن، ومبتحرّكش حاجة', 'Finance: sees every place, moves nothing'), all)}
      ${person(T('الإدارة', 'Management'), T('بتشوف كل الأماكن، وهي بس اللي بتضيف الأماكن وتعلّم مين بيشتغل فين', 'Sees every place; the only one who adds places and ticks who works where'), all)}
    </div>
    <div class="wacts pl-pc-go"><button type="button" class="link small btn-link">${T('علّم الأماكن من «الفريق والصلاحيات» ←', 'Tick the places in “Team & permissions” →')}</button></div>`, { sub: T('أمين المخزن بيشوف ويحرّك المخزون في مكانه بس', 'A storekeeper sees and moves stock only in his place') });
}

function places() {
  return b.page({
    on: 'places', at: 'all', who: 'mgmt',
    lead: T('أماكننا اللي بنخزّن فيها: كل مكان باسمه وعنوانه، مين بيشتغل فيه، فيه إيه، وإيه اللي في الطريق منه وليه. الإدارة بس اللي بتضيف وتغيّر.', 'Our storage places: each with its name and address, who works there, what it holds, and what is on the way to or from it. Only Management adds and changes them.'),
    body: `<div class="pl-pc">
      ${rule('🏷️', T('«المخزن» القديم بقى اسمه <b>«المخزن الرئيسي»</b>: الاسم بس اللي اتغيّر، ولا رقم اتغيّر. كل الأذونات والأرصدة القديمة زي ما هي.', 'The old “Warehouse” is now named <b>“Main warehouse”</b>: only the name changed, no number did. Every old note and balance is as it was.'), 'ok')}
      <div class="g2 even">${placeCard('main')}${placeCard('nasr')}</div>
      <div class="pl-pc-rules">
        ${rule('⭐', T(`<b>مكان الإنتاج</b>: الطلبات بتتحجز وتتصرف منه. لو ناقص فيه حاجة وفيه منها في مكان تاني، النظام بيقترح تحويل، وعمره ما بيوقّف الطلب.`, '<b>The production place</b>: orders are reserved and issued from it. When it is short and another place has the piece, the system suggests a transfer; it never stops the order.'))}
        ${rule('🔀', `${tag(T('اقتراح: مستني قرارك', 'Proposal: your call'), 'amber')} ${T(`لو غيّرت مكان الإنتاج: اللي اتحجز قبل كده <b>بيفضل محجوز في مكانه</b> ويتصرف منه، والحجز الجديد بيروح للمكان الجديد. النهارده فيه ${pcs(13)} محجوزين في الرئيسي لطلبين: ${code('POD-1412')}، ${code('POD-1409')}.`, `If you change the production place: reservations already made <b>stay where they are</b> and are issued from there; new ones go to the new place. Today ${pcs(13)} are reserved at Main for two orders: ${code('POD-1412')}, ${code('POD-1409')}.`)}`, 'warn')}
      </div>
      <div class="g2">${addForm()}${whoWhere()}</div></div>`,
  });
}

const CSS = `
.whm .pl-pc .rule{flex-wrap:nowrap;align-items:flex-start}
.whm .pl-pc .rule>span:last-child{min-width:0}
.whm .pl-pc bdi.l,.whm .pl-pc .note-no{white-space:nowrap}
.whm .pl-pc-card h2{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 6px}
.whm .pl-pc-card h2 small{flex-basis:100%}
.whm .pl-pc-card .wrows .q .tg{white-space:nowrap}
.whm .pl-pc-acts{margin-top:12px}
.whm .pl-pc-prod{min-height:40px;display:inline-flex;align-items:center;padding:0 12px;font-size:13.5px}
.whm .pl-pc-why{margin:8px 0 0;font-size:13px;color:var(--ink2);line-height:1.6}
.whm .pl-pc-rules{margin-top:14px}
.whm .pl-pc-addr{margin-bottom:12px}
.whm .pl-pc-go{justify-content:flex-end;margin-top:10px}
@media (max-width:700px){
 .whm .pl-pc-acts .btn,.whm .pl-pc-prod{flex:1 1 auto;justify-content:center}
 .whm .pl-pc-who .wrow>.q{grid-column:2;margin-top:-4px}
 .whm .pl-pc-go{justify-content:flex-start}
}`;

module.exports = {
  SCREENS: [{ n: '2', id: 'places', html: () => places() }],
  CSS,
};
