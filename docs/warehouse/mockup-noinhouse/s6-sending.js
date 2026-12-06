'use strict';
// Picture 6: «مكان التسليم» / "the sending place" (plan §3.2 point 7).
//  6a: «الأماكن» (the places pictures' pl-2, drawn by its own code) with the new words: «مكان الإنتاج» → «مكان التسليم»
//      on the ⭐, the place card and its rules (orders are reserved from it, our blanks go to printers & workshops from
//      it), a key for ⭐ under the switcher, and the strip's «المطابع والورش».
//  6b: our pieces already at the printer or workshop the job goes to count first. POD-1417 (classic T-shirt white L ×4,
//      embroidered at Al Fan, paid today 12:40): Al Fan already holds 6 white L of ours, free since POD-1398 was cancelled
//      on 15 Dec (they went on WS-0021). Main has no white L left (its 2 went on WS-0024 at 11:30). So POD-1417 is not
//      «مستني الخامة», nothing leaves Main, and Main's «قرب يخلص» and refill are as they were.
//      The T-shirt's page shows what is at each printer or workshop, and for which order.
const b = require('./base');
const placesPic = require('../mockup-places/s2-places');

const { T, n, tag, noteNo, code, ico, btn, row, rule, card, table, sep, prop, isNew, field, selv, NM, SKU, PLACES, star } = b;
const r = (icon, html, cls = '') => rule(icon, html, `ni-r ${cls}`.trim());

// ---------------------------------------------------------------- 6a
/** The places picture with the new words (its own code draws it; only the words this decision changes are swapped). */
function places() {
  let h = placesPic.SCREENS[0].html();
  const swaps = [
    // Arabic
    ['الطلبات بتتحجز وتتصرف منه', 'الطلبات بتتحجز منه، وخاماتنا بتروح منه للمطابع والورش'],
    ['بيفضل محجوز في مكانه</b> ويتصرف منه', 'بيفضل محجوز في مكانه</b> ويتسلّم منه للمطبعة/الورشة'],
    ['من التشغيل: بيصرف بس، والإذن بيتسجل باسمه', 'من التشغيل: بيصرف للتغليف ويسلّم للمطابع والورش، باسمه'],
    ['مكان الإنتاج', 'مكان التسليم'],
    // English
    ['orders are reserved and issued from it', 'orders are reserved from it, and our blanks go to printers &amp; workshops from it'],
    ['and are issued from there', 'and are handed over from there'],
    ['Operations: issues only, signed in his name', 'Operations: issues for packing and hands over to printers &amp; workshops, in his name'],
    ['production place', 'sending place'],
    ['Production place', 'Sending place'],
  ];
  for (const [a, z] of swaps) h = h.split(a).join(z);
  // (The places picture's count of pieces reserved at Main is from before this story's 11:30 send: left out here.)
  h = h.replace(/ النهارده فيه [^]*?POD-1409[^]*?\./, '').replace(/ Today [^]*?POD-1409[^]*?\./, '');
  // This decision's note on top, and the renamed place's rule in place of the places picture's first one.
  h = h.replace(/<p class="proto">[^]*?<\/p>/, b.proto());
  h = h.replace(/<div class="rule ok"><span aria-hidden="true">🏷️<\/span>[^]*?<\/span><\/div>/, rule('⭐', `${T('<b>«مكان الإنتاج» بقى اسمه «مكان التسليم»</b>: مفيش إنتاج عندنا. الطلبات بتتحجز منه، وخاماتنا بتروح منه للمطابع والورش على إيصال التسليم مع الإرسال (صورة ١). نفس المكان ونفس الأرقام: الاسم ومعناه بس اللي اتغيّروا.', '<b>“Production place” is now “the sending place”</b>: nothing is made in house. Orders are reserved from it, and our blanks go from it to printers &amp; workshops on the hand-over slip made with the send (picture 1). The same place and the same numbers: only the name and what it means changed.')}${isNew()}${prop(12)}`, 'ok ni-r'));
  h = h.replace(/<b>(مكان التسليم|The sending place)<\/b>:/, (m, w) => `<b>${w}</b>${isNew()}:`);
  // A key for ⭐ under the switcher, and the strip with «المطابع والورش».
  const key = `<p class="ni-starkey">⭐ = ${T('مكان التسليم: الطلبات بتتحجز منه، وخاماتنا بتروح منه للمطابع والورش', 'the sending place: orders are reserved from it, and our blanks go from it to printers &amp; workshops')}${isNew()}</p>`;
  h = h.replace(/<div class="wh-strip-wrap">[^]*?<button type="button" class="wh-arr" data-wh-arr="right" dir="ltr" hidden>›<\/button><\/div>/, `${key}${b.parts('places', 'mgmt')}`);
  return h;
}

// ---------------------------------------------------------------- 6b
const fanTag = () => `<span class="pl-tag ni-house">🏭 ${NM.fan()}</span>`;
const nourTag = () => `<span class="pl-tag ni-house">🏭 ${NM.nour()}</span>`;
const wl = (html) => `<div class="whm wh-oline"><div class="wline">${html}</div></div>`;

/** The job's warehouse line, counted two ways: Main only (today's rule) and with our pieces at Al Fan. */
function theJob() {
  const tbl = table([[T('الطلب', 'Order')], [T('الخامة', 'Blank')], [T('محتاجين', 'Needed'), 'n'], [T('عند ورشة الفن', 'At Al Fan')], [T('هتتخصص', 'Set aside'), 'n']], [
    { cells: [code('POD-1417'), `${T('تيشيرت قطن أبيض L', 'White cotton T-shirt L')}<small>${code(SKU.whiteL)}</small>`, n(4), `<span class="ni-cell">${T('٦ بتوعنا فاضيين', '6 of ours, free')}<small>${T(`من ${code('POD-1398')} اللي اتلغى`, `from ${code('POD-1398')}, cancelled`)}</small></span>`, `<span class="ni-qcell"><b>${n(4)}</b> ${tag('✓', 'green')}</span>`] },
  ], null, 'stack ni-bt');
  return card(`${code('POD-1417')}${sep()}${T('تيشيرت كلاسيك أبيض L × ٤، تطريز', 'Classic T-shirt white L × 4, embroidered')}`, `
    <p class="muted small ni-p0">${T(`رايحة لـ${NM.fan()}${sep()}اتدفعت النهارده ١٢:٤٠${sep()}الرئيسي ⭐ مفيهوش أبيض L (الـ ٢ اللي كانوا راحوا على ${noteNo('WS-0024')})`, `Going to ${NM.fan()}${sep()}paid today 12:40${sep()}Main ⭐ has no white L (its 2 went on ${noteNo('WS-0024')})`)}</p>
    <div class="choice ni-cmp">
      <div class="ni-off"><b>${T('لو بنعدّ الرئيسي بس (النهارده)', 'Counting Main only (today)')}</b>${wl(`<span>📦 ${T('الرئيسي ⭐: أبيض L صفر', 'Main ⭐: white L none')}</span> ${tag(T('مستني الخامة', 'Waiting for blanks'), 'red')}`)}<span class="ni-why">${T('واقتراح تحويل ٤ من مدينة نصر، وهما أصلًا عند الورشة.', 'And a suggested transfer of 4 from Nasr City, while 4 are already at the workshop.')}</span></div>
      <div class="on"><b>${T('بنعدّ اللي بتوعنا عند الورشة الأول', 'Counting ours at the workshop first')}${isNew()}</b>${wl(`<span>📦 ${T('٤ من بتوعنا عند ورشة الفن أصلًا', '4 of ours already at Al Fan')}</span> ${tag(T('الخامة هناك', 'Blanks are there'), 'green')}`)}<span class="ni-why">${T('مفيش حاجة تخرج من الرئيسي، ومفيش تحويل.', 'Nothing leaves Main, and no transfer.')}</span></div>
    </div>
    <p class="f ni-lbl2">📦 ${T('في لوحة الإرسال: الخامة اللي رايحة معاها', 'In the send panel: the blanks going with it')}</p>
    <div class="fg two ni-fg">${field(T('من', 'From'), selv(`🏭 ${NM.fan()} · ${T('عندهم ٦ فاضيين', '6 free there')}`))}${field(T('الإيصال', 'Slip'), T('مفيش: القطع عندهم أصلًا', 'None: the pieces are there already'), 'dim')}</div>
    ${tbl}
    ${r('📝', `${T(`بيتسجل في حركات الصنف «اتخصص لـ ${code('POD-1417')} عند ${NM.fan()}»، ومفيش قطعة بتتحرك.`, `Recorded in the item’s moves as “set aside for ${code('POD-1417')} at ${NM.fan()}”; no piece moves.`)}${prop(13)}`)}`,
  { sub: T('الطلب ده خامته عند الورشة أصلًا', 'This order’s blanks are at the workshop already') });
}

/** What «قرب يخلص» and the refill say for Main's white L, the two ways. */
function low() {
  const t = table([[T('أبيض L في الرئيسي ⭐', 'White L at Main ⭐')], [T('لو بنعدّ الرئيسي بس', 'Counting Main only'), 'n'], [T('باقتراحنا', 'As proposed'), 'n']], [
    { cells: [T('على الرف', 'On the shelf'), n(0), n(0)] },
    { cells: [T(`محجوز لـ ${code('POD-1417')}`, `Reserved for ${code('POD-1417')}`), n(4), `<span class="muted">—</span>`] },
    { cells: [T('المتاح', 'Available'), `<span class="ni-bad"><bdi class="l">−${n(4)}</bdi></span>`, `<b>${n(0)}</b>`] },
    { cells: [T('محتاج تعبئة لحد ١٠', 'Refill to the level of 10'), n(14), `<b>${n(10)}</b>`] },
  ], null, 'stack ni-lt');
  return card(`${T('«قرب يخلص» والتعبئة', '“Running low” and refill')}${isNew()}`, `${t}
    ${r('✓', T('الرئيسي كان «قرب يخلص» في أبيض L قبل الطلب ده، وفضل زي ما هو: الطلب مش بيزوّد التعبئة ولا قائمة الشراء.', 'Main was already “running low” on white L before this order, and stays as it was: the order adds nothing to the refill or to “to buy”.'), 'ok')}
    ${r('ⓘ', T('القطع الفاضية عند مطبعة/ورشة بتتحسب لأول شغلانة رايحة لنفس المطبعة/الورشة بس. مش بتتحسب في حد التنبيه بتاع أي مكان من أماكننا، ولا بتروح لمطبعة/ورشة تانية من غير ما ترجع.', 'Free pieces at a printer or workshop count only for the next job going to that same printer or workshop. They don’t count toward any of our places’ warning levels, and don’t go to another printer or workshop without coming back first.'))}`,
  { sub: T('على صفحة الصنف وفي «مطلوب النهارده»', 'On the item’s page and under “To do today”') });
}

/** The T-shirt's page: what is at each printer or workshop, and for which order. */
function atHouses() {
  const rows = [
    { cells: [nourTag(), `${T('أسود M', 'Black M')}<small>${code(SKU.blackM)}</small>`, code('POD-1409'), noteNo('WS-0024'), n(5)] },
    { cells: [nourTag(), `${T('أبيض L', 'White L')}<small>${code(SKU.whiteL)}</small>`, `${code('POD-1412')}<small>${T(`والـ ٦ الباقيين جايين من مدينة نصر على ${noteNo('WS-0025')}`, `the other 6 come from Nasr City on ${noteNo('WS-0025')}`)}</small>`, noteNo('WS-0024'), n(2)] },
    { cls: 'ni-rowhl', cells: [fanTag(), `${T('أبيض L', 'White L')}<small>${code(SKU.whiteL)}</small>`, `${code('POD-1417')} ${isNew()}<small>${T('اتخصصوا النهارده ١٣:١٠', 'set aside today 13:10')}</small>`, noteNo('WS-0021'), n(4)] },
    { cls: 'ni-rowfree', cells: [fanTag(), `${T('أبيض L', 'White L')}<small>${code(SKU.whiteL)}</small>`, `${tag(T('فاضيين', 'Free'), 'amber')}<small>${T(`من ${code('POD-1398')} اللي اتلغى ١٥ ديسمبر`, `from ${code('POD-1398')}, cancelled 15 Dec`)}</small>`, noteNo('WS-0021'), `${n(2)} ${btn(T('اطلب رجوعهم', 'Ask for them back'))}`] },
  ];
  return card(`🏭 ${T('عند المطابع والورش', 'At printers & workshops')}`, table([[T('المطبعة/الورشة', 'Printer or workshop')], [T('المقاس واللون', 'Size & colour')], [T('لـ', 'For')], [T('الإيصال', 'Slip')], [T('العدد', 'Qty'), 'n']], rows, [T('المجموع', 'Total'), '', '', '', `<b>${n(13)}</b>`], 'stack ni-ht'),
  { sub: `${NM.tee()}${sep()}${T('بتوعنا لحد ما يرجعوا', 'ours until they come back')}`, cls: 'ni-mt' });
}

function sending() {
  return b.page({
    on: 'items', at: 'all', who: 'mgmt',
    lead: T('كل صنف بنوعه (خامة سادة، خامات بنبعتها للمطابع والورش، تغليف، جاهز)، وطريقة توفيره، وفين هو: في كل مكان من أماكننا، وفي الطريق بينهم، وعند المطابع والورش.', 'Each stock item with its kind (blank, materials we send to printers & workshops, packaging, ready-made), how we get it, and where it is: in each of our places, on the way between them, and at printers & workshops.'),
    body: `<div class="wh-it-top"><button type="button" class="btn btn-sm wh-it-back">${T('→', '←')} ${T('كل الأصناف', 'All items')}</button></div>
      <p class="ni-ihead"><b>${NM.tee()}</b> ${tag(T('خامة سادة', 'Blank'), 'blue')} <small class="muted">${T(`مربوط بالمنتج «تيشيرت كلاسيك»${sep()}كود`, `Linked to the product “Classic T-Shirt”${sep()}code`)} ${code('1001')}</small></p>
      <div class="g2">${theJob()}${low()}</div>${atHouses()}`,
  });
}

const CSS = `${placesPic.CSS}
.whm .ni-starkey{margin:-4px 0 10px;font-size:13px;color:var(--ink2);line-height:1.6}
.whm .pl-tag.ni-house{background:#eef0fb;color:#2a3a8f}
.whm .ni-p0{margin:0 0 4px;line-height:1.7}
.whm .ni-cmp{margin:6px 0 14px}
.whm .ni-cmp>div{display:flex;flex-direction:column;gap:6px}
.whm .ni-cmp>div div{border:0;padding:0;border-radius:0;background:transparent}
.whm .ni-cmp .wh-oline .wline{flex-wrap:wrap}
.whm .ni-why{font-size:13px;color:var(--ink2)}
.whm .ni-lbl2{margin:4px 0 6px}
.whm .ni-fg{margin-bottom:10px}
.whm table.ni-bt{margin-bottom:10px}
.whm .ni-cell small{display:block;color:var(--ink2);font-size:12px}
.whm .ni-qcell{display:inline-flex;align-items:center;gap:6px}
.whm .ni-bad{color:#b42318;font-weight:800}
.whm table.ni-lt{margin-bottom:10px}
.whm table.ni-ht td small{display:block;color:var(--ink2);font-size:12px}
.whm table.ni-ht tr.ni-rowhl td{background:#f3f6ff}
.whm table.ni-ht tr.ni-rowfree td{background:#fffaf0}
.whm table.ni-ht td .btn{margin-inline-start:8px}
.whm .ni-ihead{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin:0 0 12px;font-size:17px}
.whm .ni-ihead small{font-size:13px;flex-basis:100%}
@media (max-width:700px){
 .whm table.wt.stack td .ni-cell{text-align:end}
 .whm .ni-ihead{font-size:15.5px}
}`;

module.exports = {
  SCREENS: [
    { n: '6a', id: 'places', html: () => places() },
    { n: '6b', id: 'at-house', html: () => sending() },
  ],
  CSS,
};
