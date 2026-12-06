'use strict';
// Picture 4: a misprint is the printer's or workshop's gap, and it pays by default (plan §3.2 point 5, Management's
// answer N-3).
//  4a «المطابع والورش»: WS-0019 (POD-1316, 20 white T-shirts, Al Nour) comes back today 12:05: WR-0019, 17 good,
//     2 spoiled (a crooked print, photos), 1 missing = 3 × EGP 95 = EGP 285. «المطبعة/الورشة تدفع» is booked at once;
//     Management may switch the case to «علينا» from «الموافقات». The 3 pieces are made again free: their job goes back
//     to «مستني يتبعت» and their new blanks go with its next send.
//  4b «جرد»: our waste is storage and transport damage only; the form no longer suggests «طباعة غلط».
const b = require('./base');

const { T, n, egp, tag, noteNo, code, btn, rule, card, table, sep, prop, isNew, NM, SKU } = b;
const r = (icon, html, cls = '') => rule(icon, html, `ni-r ${cls}`.trim());
const box = (v, cls = '') => `<span class="win ni-k ${cls}">${n(v)}</span>`;
/** A drawn photo of a T-shirt with its print crooked (for the pictures only). */
const photo = (tilt) => `<span class="phot ni-ph" role="img" aria-label="${T('صورة قطعة بايظة', 'Photo of a spoiled piece')}"><svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><rect width="64" height="64" fill="#e9edf3"/><path d="M21 12l-12 7 5 10 6-3v28h24V26l6 3 5-10-12-7c-2 4-5 5-11 5s-9-1-11-5z" fill="#fff" stroke="#c3c8d2" stroke-width="1.2"/><rect x="25" y="28" width="14" height="10" rx="2" fill="#c8322f" opacity=".85" transform="rotate(${tilt} 32 33)"/></svg></span>`;

const LEAD = () => T(
  'خاماتنا اللي بتروح للمطابع والورش بتفضل بتاعتنا ومتسجلة عندهم لحد ما الشغل يرجع. اللي بيبوظ أو ينقص عندهم بيتحسب عليهم، إلا لو الإدارة قررت غير كده.',
  'Our blanks sent to printers & workshops stay ours and are shown at their place until the work comes back. What is spoiled or lost with them is charged to them, unless Management decides otherwise.',
);

function back() {
  const rows = [
    { cells: [`${T('أبيض M', 'White M')}<small>${code(SKU.whiteM)}</small>`, n(10), box(9), box(1), box(0, 'ni-ro'), box(0)] },
    { cls: 'flag', cells: [`${T('أبيض L', 'White L')}<small>${code(SKU.whiteL)}</small>`, n(10), box(8), box(1), box(1, 'bad ni-ro'), box(0)] },
  ];
  return `<div class="wcard ws-back">
    <div class="whead"><h2>${T('استلام من المطبعة/الورشة', 'Back from the printer or workshop')} ${noteNo('WR-0019')}<small>${T(`${NM.nour()}: رجّعت النهارده ١٢:٠٥ · ${code('WS-0019')} · ${code('POD-1316')}`, `${NM.nour()}: back today 12:05 · ${code('WS-0019')} · ${code('POD-1316')}`)}</small></h2></div>
    <div class="gap ws-gap"><div><b>${n(20)}</b><span class="small muted">${T('اتسلّموا', 'Sent')}</span></div><div class="good"><b>${n(17)}</b><span class="small muted">${T('سليم', 'Good')}</span></div><div class="spoil"><b>${n(2)}</b><span class="small muted">${T('بايظ', 'Spoiled')}</span></div><div class="miss"><b>${n(1)}</b><span class="small muted">${T('ناقص', 'Missing')}</span></div></div>
    ${table([[T('الصنف', 'Item')], [T('اتسلّم', 'Sent'), 'n'], [T('سليم', 'Good'), 'n'], [T('بايظ', 'Spoiled'), 'n'], [T('ناقص', 'Missing'), 'n'], [T('ما استخدمتش', 'Unused'), 'n']], rows, null, 'stack ws-bt')}
    <span class="f" style="margin-top:12px">${T('صور البايظ', 'Photos of the spoiled pieces')}</span>
    <div class="wacts ws-photos">${photo(-14)}${photo(11)}<span class="phot add">+ ${T('صورة', 'photo')}</span></div>
    ${r('🏭', `${T(`<b>فرق ٣ قطع (٢ بايظين وواحدة ناقصة): على ${NM.nour()}</b>، ${egp(285)}، بيتخصموا من اللي علينا ليها أول ما تسجّل. الإدارة تقدر تخليها علينا من «الموافقات».`, `<b>A gap of 3 pieces (2 spoiled, 1 missing): charged to ${NM.nour()}</b>, ${egp(285)}, off what we owe it as soon as you save. Management can make it ours in “Approvals”.`)}${isNew()}${prop(9)}`, 'warn')}
    ${r('↩️', T(`الـ ١٧ السليمين بيتصرفوا لـ${code('POD-1316')} هناك. الـ ٣ بيتعادوا ببلاش: الشغلانة بترجع «مستني يتبعت» بـ ٣ قطع، وخامتهم الجديدة (أبيض M واحد، أبيض L اتنين) بتتسلّم مع إرسالها (صورة ١).`, `The 17 good ones are used for ${code('POD-1316')} there. The 3 are made again free: the job goes back to “Waiting to be sent” with 3 pieces, and their new blanks (1 white M, 2 white L) go with its send (picture 1).`))}
    <button class="btn btn-primary btn-block" type="button">${T('سجّل الاستلام', 'Save the return')}</button>
  </div>`;
}

function decide() {
  return `<div class="wcard whd-card">
    <div class="whead"><h2>${T('في «الموافقات»: فرق عند المطبعة/الورشة', 'In “Approvals”: a gap at a printer or workshop')} <span class="mg">${T('الإدارة بس', 'Management only')}</span><small>${T('مش مستني قرار: اتسجل على المطبعة/الورشة، والإدارة تقدر تغيّره', 'Not waiting for a decision: charged to the printer or workshop, and Management can change it')}</small></h2>${tag(T('اتسجل: المطبعة/الورشة تدفع', 'Booked: the printer or workshop pays'), 'green')}</div>
    <p class="whd-what" style="margin:0 0 4px"><b>${NM.nour()}${sep()}${noteNo('WR-0019')}${sep()}${code('POD-1316')}</b></p>
    <p class="muted small whd-said" style="margin:0">${T('اتسلّم ٢٠ تيشيرت أبيض، رجع ١٧ سليم، ٢ بايظين (طباعة مايلة، بالصور)، وواحد ناقص. ٣ × ٩٥ ج.م. = ٢٨٥ ج.م.', 'Sent 20 white T-shirts; 17 good back, 2 spoiled (crooked print, with photos), 1 missing. 3 × EGP 95 = EGP 285.')}</p>
    <div class="wacts whd-photos" style="margin-top:8px">${photo(-14)}${photo(11)}</div>
    <div class="choice">
      <div class="on"><b>✓ ${T('المطبعة/الورشة تدفع', 'The printer or workshop pays')} ${tag(T('من الأول', 'By default'), 'dark')}</b>${T(`${egp(285)} اتخصمت من اللي علينا لـ${NM.nour()}: سطر «خامات على المطبعة/الورشة» في كشف حسابها.`, `${egp(285)} came off what we owe ${NM.nour()}: a line “Materials charged to the printer or workshop” on its statement.`)}</div>
      <div><b>${T('علينا', 'Ours')}</b>${T(`لو الغلط مش منهم (مثلًا الملف اللي بعتناه كان غلط): ${egp(285)} بتتسجل هالك (٥٤٠٠)، وبترجع لحسابها.`, `When it was not their mistake (e.g. the file we sent was wrong): ${egp(285)} goes to waste (5400) and back to its account.`)}</div>
    </div>
    <div class="wacts" style="margin-top:12px;justify-content:flex-end"><button class="btn" type="button">${T('كل قطعة لوحدها', 'Decide per piece')}</button><button class="btn" type="button">${T('خليها علينا', 'Make it ours')}</button></div>
    ${r('🔗', `${T('<b>قرار واحد مش اتنين:</b> ده نفس اختيار «على حساب المطبعة/الورشة» اللي في «فيه مشكلة: يتعاد» على كارت الشغلانة (صورة ni-2b). اللي يتسجل الأول بيملا التاني.', '<b>One decision, not two:</b> this is the same choice as “The printer or workshop” under “Problem: redo it” on the job card (picture ni-2b). Whichever is saved first fills the other.')}${prop(9)}`, 'ni-mt0')}
  </div>`;
}

function returns() {
  return b.page({
    on: 'ws', at: 'main', who: 'mgmt', lead: LEAD(),
    body: `<div class="g2 even">${back()}${decide()}</div>`,
  });
}

// ---- 4b: our own waste ----
function waste() {
  const form = `<div class="wcard">
    <div class="whead"><h2>${T('هالك', 'Waste')}${isNew()}${prop(10)}<small>${T('تلف عندنا بس: في التخزين أو النقل. السطور والسبب وصورة.', 'Damage with us only: in storage or on the way. The lines, the reason and a photo.')}</small></h2></div>
    ${r('ℹ️', T('الهالك بيتخصم من الرف على طول.', 'Waste comes off the shelf at once.'))}
    <div class="wrows"><div class="wrow"><span class="ico" aria-hidden="true">📦</span><div><b>${NM.carton()}</b><small>${T('رف الرئيسي', 'Main’s shelf')}</small></div><div class="wacts"><span class="win ni-k">${n(4)}</span>${btn('✕')}</div></div></div>
    <div class="wacts" style="margin:10px 0">${btn(`📷 + ${T('سطر', 'line')}`)}</div>
    <span class="f">${T('سبب الهالك', 'Why is it waste?')}</span>
    <div class="win ni-reason"><span class="muted">${T('مقطوع، متبقّع، اتبلّ، اتكسر في النقل…', 'Torn, stained, got wet, broken on the way…')}</span></div>
    <span class="f" style="margin-top:12px">${T('الصور', 'Photos')}</span>
    <div class="wacts ws-photos"><span class="phot add">+ ${T('صورة', 'photo')}</span></div>
    <div class="wacts" style="margin-top:12px">${btn(T('إلغاء', 'Cancel'))}<button class="btn btn-primary" type="button">${T('سجّل الهالك', 'Save the waste')}</button></div>
  </div>`;
  const why = card(T('اللي اتغيّر', 'What changed'), `
    <div class="wrows">
      <div class="wrow"><span class="ico" aria-hidden="true">✏️</span><div><b>${T('أمثلة السبب', 'The reason’s examples')}</b><small><span class="ni-was">${T('مقطوع، متبقّع، طباعة غلط…', 'Torn, stained, a misprint…')}</span><br>${T('مقطوع، متبقّع، اتبلّ، اتكسر في النقل…', 'Torn, stained, got wet, broken on the way…')}</small></div></div>
      <div class="wrow"><span class="ico" aria-hidden="true">🏭</span><div><b>${T('الطباعة الغلط مش هالك علينا', 'A misprint is not our waste')}</b><small>${T('مفيش طباعة عندنا: القطعة اللي باظت عند المطبعة أو الورشة بتتسجل في استلامها منهم، وبتتحسب عليهم (٤-أ).', 'We print nothing: a piece spoiled at a printer or workshop is recorded on its return from them, and charged to them (4a).')}</small></div></div>
      <div class="wrow"><span class="ico" aria-hidden="true">📊</span><div><b>${T('وفي «التقارير»', 'And in “Reports”')}</b><small>${T('«اللي باظ أو نقص عند المطابع والورش» بيورّي كل مطبعة وورشة: كام قطعة، اتحسبت على مين.', '“Spoiled or lost at printers & workshops” shows each printer and workshop: how many pieces, and who paid.')}</small></div></div>
    </div>`, { sub: T('هالكنا = تلف في التخزين أو النقل بس', 'Our waste = storage and transport damage only') });
  return b.page({
    on: 'count', at: 'main', who: 'keeper1', badges: { out: 4, ws: 2, count: 1, buy: 3 },
    lead: T('جرد أعمى: اللي بيعِد مش بيشوف الرقم المتوقع. والهالك هنا هو اللي باظ عندنا بس، في التخزين أو النقل.', 'Blind counts: whoever counts never sees the expected number. Waste here is only what was damaged with us, in storage or on the way.'),
    body: `<div class="g2">${form}${why}</div>`,
  });
}

const CSS = `
.whm .win.ni-k{min-height:40px;min-width:52px;justify-content:center;font-weight:700}
.whm .win.ni-k.bad{border-color:#f0b8b1;background:#fdf3f2}
.whm .win.ni-k.ni-ro{background:var(--soft)}
.whm .ws-back .rule,.whm .whd-card .rule{margin:12px 0 0}
.whm .ws-back .btn-block{margin-top:12px}
.whm .ni-ph{overflow:hidden;padding:0}
.whm .ni-ph svg{display:block;width:100%;height:100%}
.whm .ni-reason{min-height:48px}
.whm .rule.ni-mt0{margin-top:12px}
@media (max-width:700px){
 .whm .choice{grid-template-columns:minmax(0,1fr)}
 .whm .whd-card .wacts .btn{flex:1 1 auto}
}`;

module.exports = {
  SCREENS: [
    { n: '4a', id: 'misprint', html: () => returns() },
    { n: '4b', id: 'waste', html: () => waste() },
  ],
  CSS,
};
