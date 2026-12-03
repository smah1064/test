'use strict';
// Picture 1: «المخزن»'s home with the place switcher and each place's to-dos (places-plan.md §4.1).
//  1a: Management (or Finance) on «كل الأماكن»: every place's to-dos, grouped by place.
//  1b: Karim, the storekeeper of Nasr City only: no switcher, a line saying where; the screen as today, for his place.
const b = require('./base');

const { T, n, egp, tag, noteNo, code, ico, row, numBox, table, card, go, placeTag, star, isNew, NM, PLACES, mgTag } = b;
const TR = (no) => noteNo(no);
const pcs = (k) => T(k === 1 ? 'قطعة واحدة' : k === 2 ? 'قطعتين' : k <= 10 ? `${n(k)} قطع` : `${n(k)} قطعة`, k === 1 ? '1 piece' : `${n(k)} pieces`);
/** A place's group head inside the to-do list. */
const group = (k, extra = '') => `<div class="pl-ghead">📍 ${PLACES[k].name()}${PLACES[k].star ? ` ${star()}` : ''}${extra}</div>`;

function todoMain() {
  return [
    group('main'),
    row(ico('🧵', 'amber'), T('١٣ قطعة مدفوعة مستنية صرف للإنتاج', '13 paid pieces waiting to be issued'), `${T('٦ تيشيرت أبيض L مش على رف الرئيسي: ', '6 white L T-shirts are not on the Main shelf: ')}<b>${T('فيه ٢٠ في مدينة نصر', '20 in Nasr City')}</b>${isNew()}`, `<div class="wacts">${b.btn(T('حوّل ٦ من مدينة نصر', 'Transfer 6 from Nasr City'), 'btn-dark')}${b.btn(T('اصرف', 'Issue'))}</div>`),
    row(ico('🔁', 'amber'), `${T('٣ أسطر تحت حد الرئيسي', '3 lines under the Main minimum')}${isNew()}`, T('سطرين ممكن ييجوا من مدينة نصر (١٩ قطعة)، والباقي في قائمة الشراء', '2 can come from Nasr City (19 pieces); the rest is on the “to buy” list'), go(T('اقتراحات التحويل', 'Refill suggestions'), '')),
    row(ico('🔍', 'green'), T('جرد الأسبوع: ٥ أصناف اختارهم النظام', "This week's spot check: 5 items picked by the system"), T('جرد أعمى: مش هتشوف الرقم المتوقع · محمود حسن', "Blind: you won't see the expected number · Mahmoud Hassan"), go(T('ابدأ الجرد', 'Start counting'), '')),
  ];
}
function todoNasr(mine = false) {
  return [
    ...(mine ? [] : [group('nasr')]),
    row(ico('🚚', 'blue'), `${T('تحويل جاي من الرئيسي', 'A transfer coming from Main')} ${TR('TR-0007')}${isNew()}`, T(`${'١٨ قطعة'} · اتبعت النهارده ١٠:٤٠ من محمود حسن · عِدّه لما يوصل`, '18 pieces · sent today 10:40 by Mahmoud Hassan · count it when it arrives'), go(T('استلم وعِدّ', 'Receive & count'))),
    row(ico('🔁', 'amber'), `${T('تيشيرت أسود M تحت الحد: ٣ من ١٥', 'Black M T-shirt under its minimum: 3 of 15')}${isNew()}`, T('الرئيسي فيه ٢٥ زيادة عن حده', 'Main has 25 more than its own minimum'), mine ? `<div class="wacts"><span class="muted small">${T('الاقتراح عند الرئيسي: هو اللي بيبعت', 'The suggestion is on Main’s list: Main sends')}</span></div>` : go(T('حوّل ١٢ من الرئيسي', 'Transfer 12 from Main'))),
    row(ico('🔍', 'green'), T('جرد الأسبوع: ٥ أصناف اختارهم النظام', "This week's spot check: 5 items picked by the system"), T('جرد أعمى · كريم عادل', 'Blind · Karim Adel'), go(T('ابدأ الجرد', 'Start counting'), '')),
    // (Management and Finance only, as today: a receipt counted in at the listed price, waiting for its bill.)
    ...(mine ? [] : [row(ico('🧾', 'amber'), `${T('إذن استلام مستني فاتورته', 'A receipt waiting for its bill')} ${noteNo('IN-0118')}`, T('كرتونة صغيرة ×١٠٠ اتعدّت بسعر القائمة لحد ما الحسابات تسجّل الفاتورة وتطابقها', 'Small carton ×100, counted in at the listed price until Finance enters the bill and matches it'), go(T('افتح', 'Open'), ''))]),
  ];
}
const lowRow = (k, name, line, q, bad = false) => row(ico('👕'), `${name} ${placeTag(k)}`, line, `<div class="q"><b style="color:${bad ? '#b42318' : '#8a5a00'}">${n(q)}</b><small>${T('متاح', 'available')}</small></div>`);
const lowLine = (shelf, res, at) => T(`على الرف ${n(shelf)}، محجوز ${n(res)}، الحد ${n(at)}`, `Shelf ${n(shelf)} · reserved ${n(res)} · minimum ${n(at)}`);
const swatch = (hex) => `<span class="sw" style="background:${hex};width:18px;height:18px;border:1px solid #d0d4dc" aria-hidden="true"></span>`;

function latest(all) {
  const rows = [
    { no: 'TR-0007', t: [T('تحويل', 'Transfer'), 'violet'], what: T('تيشيرت أبيض S ×٦، مج سيراميك ×١٢', 'White S T-shirt ×6, ceramic mug ×12'), at: 'way', by: NM.keeper(), when: T('النهارده ١٠:٤٠', 'Today 10:40'), q: 18, sub: T('في الطريق', 'On the way') },
    { no: 'TR-0006', t: [T('تحويل', 'Transfer'), 'violet'], what: T('مج سيراميك ×١٠: ٩ سليم، ١ مكسور', 'Ceramic mug ×10: 9 good, 1 broken'), at: 'back', by: NM.keeper(), when: T('النهارده ٠٩:١٥', 'Today 09:15'), q: 10, sub: T('اتعدّ', 'Counted') },
    { no: 'OUT-0231', t: [T('صرف', 'Issue'), 'amber'], what: T('تيشيرت أسود M ×٢ لطلب POD-1405', 'Black M T-shirt ×2 for POD-1405'), at: 'main', by: NM.keeper(), when: T('أمس ١٦:٢٠', 'Yesterday 16:20'), q: 2 },
    { no: 'IN-0118', t: [T('استلام', 'Receipt'), 'green'], what: T('كرتونة صغيرة ٢٠×٢٠ ×١٠٠', 'Small carton 20×20 ×100'), at: 'nasr', by: NM.karim(), when: T('أمس ١٢:٠٥', 'Yesterday 12:05'), q: 100 },
  ].filter((r) => all || r.at === 'nasr' || r.at === 'way');
  const where = (r) => (r.at === 'way' ? `<span class="pl-way">${placeTag('main', 'from')}<span class="pl-arrow">${T('←', '→')}</span>${placeTag('nasr', 'to')}</span>` : r.at === 'back' ? `<span class="pl-way">${placeTag('nasr', 'from')}<span class="pl-arrow">${T('←', '→')}</span>${placeTag('main', 'to')}</span>` : placeTag(r.at));
  return table([[T('الإذن', 'Note')], [T('إيه', 'What')], [T('المكان', 'Place')], [T('مين', 'By')], [T('إمتى', 'When')], [T('الكمية', 'Qty'), 'n']],
    rows.map((r) => ({ cells: [`${noteNo(r.no)} ${tag(r.t[0], r.t[1])}`, `${r.what}${r.sub ? `<small>${r.sub}</small>` : ''}`, where(r), r.by, r.when, `<span class="n">${n(r.q)}</span>`] })));
}

function mgmt() {
  const nums = `<div class="wnums">
    ${numBox(T('٤ أصناف', '4 items'), T('في مكانين', 'In 2 places'), T('١١ مقاس ولون', '11 sizes & colours'))}
    ${numBox(n(4), T('قرب يخلص', 'Running low'), T('تحت حد مكانه: ٣ في الرئيسي، ١ في مدينة نصر', "Under its place's minimum: 3 Main · 1 Nasr City"), 'warn')}
    ${numBox(n(3), T('سطر في قائمة الشراء', 'Lines to buy'), T('بس اللي مفيش منه زيادة في أي مكان', 'Only what no place has spare'), 'warn')}
    ${numBox(pcs(20), T('بتوعنا عند المطابع والورش', 'Ours at printers & workshops'), T('عند ورشة واحدة', 'At 1 workshop'))}
    <div class="wnum lock"><b>${egp(b.STORY.value.total, 2)}</b><span>${T('قيمة المخزون', 'Stock value')}</span><small>${mgTag()}</small></div>
  </div>`;
  const waits = row(ico('✋', 'amber'), T('١ مستني الإدارة', '1 waiting for Management'), `${T('فرق تحويل', 'Transfer gap')} ${noteNo('TR-0006')}: ${T('مج واحد مكسور', '1 broken mug')} (${egp(36)})`, go(T('الموافقات', 'Approvals'), ''));
  const low = [
    lowRow('main', T('تيشيرت أبيض L', 'White L T-shirt'), lowLine(2, 8, 10), -6, true),
    lowRow('main', T('تيشيرت أسود L', 'Black L T-shirt'), lowLine(4, 0, 10), 4),
    row(ico('🎞️'), `${NM.film()} ${placeTag('main')}`, lowLine(3, 0, 4), `<div class="q"><b style="color:#8a5a00">${n(3)}</b><small>${T('متاح', 'available')}</small></div>`),
    lowRow('nasr', T('تيشيرت أسود M', 'Black M T-shirt'), lowLine(3, 0, 15), 3),
  ].join('');
  const way = row(ico('🚚', 'violet'), `${TR('TR-0007')} <span class="pl-way" style="display:inline-flex">${placeTag('main', 'from')}<span class="pl-arrow">${T('←', '→')}</span>${placeTag('nasr', 'to')}</span>`, T('تيشيرت أبيض S ×٦، مج ×١٢ · اتبعت النهارده ١٠:٤٠', 'White S T-shirt ×6, mug ×12 · sent today 10:40'), `<div class="q"><b>${n(18)}</b><small>${T('قطعة', 'pieces')}</small></div>`);
  return b.page({
    on: 'home', at: 'all', who: 'mgmt',
    lead: T('كل اللي عندنا في كل مكان: اللي دخل واللي خرج ولمين، واللي في الطريق بين أماكننا، واللي عند المطابع والورش.', 'Everything we keep, in every place: what came in, what went out and to whom, what is on the way between our places, and what is at printers & workshops.'),
    body: `${nums}
      <div class="g2">
        ${card(T('مطلوب النهارده', 'To do today'), `<div class="wrows">${todoMain().join('')}${todoNasr().join('')}<div class="pl-ghead">🌐 ${T('الإدارة', 'Management')}</div>${waits}</div>`, { sub: T('الخميس ١٧ ديسمبر: كل مكان لوحده', 'Thursday 17 December: each place on its own') })}
        <div class="stack">
          ${card(T('قرب يخلص', 'Running low'), `<div class="wrows">${low}</div>`, { side: `<button type="button" class="link small btn-link">${T('قائمة الشراء كاملة ←', 'Full “to buy” list →')}</button>` })}
          ${card(`${T('في الطريق بين أماكننا', 'On the way between our places')}${isNew()}`, `<div class="wrows">${way}</div>`, { side: `<span class="muted small">${T('لسه بتوعنا لحد ما توصل', 'Still ours until it arrives')}</span>` })}
          ${card(T('بتوعنا عند المطابع والورش', 'Ours at printers & workshops'), `<div class="wrows">${row(ico('🏭'), NM.nour(), T('تيشيرت أبيض M ×١٠، تيشيرت أبيض L ×١٠ · خرجوا من الرئيسي', 'White M T-shirt ×10, white L T-shirt ×10 · sent from Main'), `<div class="q"><b>${n(20)}</b><small>${T('قطعة', 'pieces')}</small></div>`)}</div>`, { side: `<span class="muted small">${T('لسه بتوعنا لحد ما يرجعوا', 'Still ours until they come back')}</span>` })}
        </div>
      </div>
      ${card(T('آخر الأذونات', 'Latest notes'), latest(true), { sub: '', side: `<span class="muted small">${T('كل إذن باسم مكانه', 'Every note names its place')}</span>`, cls: 'pl-mt' })}`,
  });
}

function keeper() {
  const nums = `<div class="wnums four">
    ${numBox(T('٤ أصناف', '4 items'), T('في مخزن مدينة نصر', 'In the Nasr City store'), T('١٠ مقاس ولون', '10 sizes & colours'))}
    ${numBox(n(1), T('قرب يخلص', 'Running low'), T('المتاح وصل لحد مكانك أو أقل', "Available at or under your place's minimum"), 'warn')}
    ${numBox(n(3), T('سطر في قائمة الشراء', 'Lines to buy'), T('للشركة كلها', 'For the whole company'), 'warn')}
    ${numBox(pcs(18), T('جاي لك في الطريق', 'On the way to you'), `${T('من الرئيسي', 'From Main')} · ${code('TR-0007')}`)}
  </div>`;
  return b.page({
    on: 'home', at: 'nasr', who: 'keeper1',
    lead: T('كل اللي في مخزن مدينة نصر: اللي دخل واللي خرج ولمين، واللي جاي لك من أماكننا التانية.', 'Everything in the Nasr City store: what came in, what went out and to whom, and what is coming to you from our other places.'),
    body: `${nums}
      <div class="g2">
        ${card(T('مطلوب النهارده', 'To do today'), `<div class="wrows">${todoNasr(true).join('')}</div>`, { sub: T('الخميس ١٧ ديسمبر: كل إذن برقم واسم ووقت', 'Thursday 17 December: every note has a number, a name and a time') })}
        <div class="stack">
          ${card(T('قرب يخلص', 'Running low'), `<div class="wrows">${lowRow('nasr', T('تيشيرت أسود M', 'Black M T-shirt'), lowLine(3, 0, 15), 3)}</div>`)}
        </div>
      </div>
      ${card(T('آخر الأذونات', 'Latest notes'), latest(false), { cls: 'pl-mt' })}`,
  });
}

module.exports = {
  SCREENS: [
    { n: '1a', id: 'home', html: () => mgmt() },
    { n: '1b', id: 'home-keeper', html: () => keeper() },
  ],
};
