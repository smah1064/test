'use strict';
// Picture 7: the storekeeper's ticks with «الأماكن» (places-plan.md §4.7). The ticks live in «الفريق والصلاحيات», under
// «كل دور بيشوف إيه وبيعمل إيه» (public/js/admin-staff.js, whTicksHtml; phase 1 picture wh-8), not in «المخزن», so this
// picture draws that part of the team screen in its real markup (.whm.st-wh, .tick, .wh-sw, .st-check, .na-avatar…),
// not page(). (render.js puts it into «المخزن»'s #wh-root, so the page's title and the side menu say «المخزن».)
//  - «مين عنده الدور ده، وفين»: each storekeeper gets a «الأماكن» row. Karim Adel's card is open (Nasr City ticked, Main
//    not), with what he then sees; Mahmoud Hassan is Main only.
//  - The role's ticks, as today (they stay the role's, for every storekeeper), with one line: each one uses them only in
//    his own places.
//  - The cover (W-15) per place: Ahmed Fawzy covers at Main only. Finance and Management: every place.
const b = require('./base');

const { T, rule, placeBar, isNew, NM, PLACES } = b;

/** The role's ticks as the real screen lists them (GET /api/admin/warehouse/ticks; words: i18n-admin-warehouse-items.js), all as saved. */
const TICKS = [
  ['شوف الكميات', 'See quantities', 1],
  ['شوف الأسعار وقيمة المخزون', 'See prices and stock value', 0],
  ['يستلم بضاعة', 'Receive goods', 1],
  ['يستلم قبل ما الفاتورة تتسجل', 'Receive before the bill is entered', 1],
  ['يصرف للإنتاج', 'Issue to production', 1],
  ['يصرف للتشغيل (مستلزمات وتغليف)', 'Bulk issue (supplies and packaging)', 1],
  ['يسلّم للورش ويستلم منها', 'Hand over to and take back from workshops', 1],
  ['يستلم مرتجعات العملاء', 'Take customer returns', 1],
  ['يضيف ويعدّل الأصناف', 'Add and edit stock items', 0],
  ['يحدد طريقة التوفير', 'Set the supply mode', 0],
  ['يطبع ملصقات QR', 'Print QR labels', 1],
  ['فروق الجرد محتاجة موافقة الإدارة', 'Count differences need Management\'s approval', 1],
  ['الهالك محتاج موافقة الإدارة', 'Waste needs Management\'s approval', 1],
];
const sw = (on, lock = false) => `<button type="button" class="wh-sw" role="switch" aria-checked="${on ? 'true' : 'false'}"${lock ? ' aria-disabled="true"' : ''}><span class="sw2${on ? ' on' : ''}${lock ? ' lock' : ''}" aria-hidden="true"></span></button>`;
const tickRow = (name, sub, on, lock = false) => `<div class="tick"><div><b>${name}</b><small>${sub}</small></div>${sw(on, lock)}</div>`;
/** A place as a small tick chip (✔ ticked, empty box not). */
const chip = (k, on) => `<span class="pl-tk-chip${on ? ' on' : ''}" role="checkbox" aria-checked="${on}"><i aria-hidden="true">${on ? '✔' : ''}</i>${PLACES[k].short()}${PLACES[k].star ? ' ⭐' : ''}</span>`;
const chips = (onKeys) => `<div class="pl-tk-chips"><span class="pl-tk-lbl">📍 ${T('الأماكن', 'Places')}</span>${Object.keys(PLACES).map((k) => chip(k, onKeys.includes(k))).join('')}</div>`;
const since = () => T('المخزن · من ١ ديسمبر', 'Warehouse · since 1 Dec');
const who = (initial, name, sub) => `<div class="pl-tk-who"><span class="na-avatar" aria-hidden="true">${initial}</span><div><b dir="auto">${name}</b><small>${sub}</small></div></div>`;

/** Karim's card, open: the places as the team screen's tick boxes, and what he sees in «المخزن». */
function karim() {
  const box = (k, on) => `<label class="st-check"><input type="checkbox"${on ? ' checked' : ''}><span><b>${PLACES[k].name()}${PLACES[k].star ? ` ${b.star()}` : ''}</b><small>${b.dots([PLACES[k].address(), PLACES[k].star ? T('مكان الإنتاج', 'the production place') : ''])}</small></span></label>`;
  return `<div class="pl-tk-person open">
    ${who(T('ك', 'K'), NM.karim(), since())}
    <fieldset class="st-roles-pick pl-tk-pick"><legend>📍 ${T('الأماكن', 'Places')}${isNew()}<small>${T('بيشوف ويحرّك المخزون في اللي متعلّم بس · العلامة بتتحفظ على طول', 'He sees and moves stock only where ticked · a tick is saved at once')}</small></legend>${box('main', false)}${box('nasr', true)}</fieldset>
    <div class="pl-tk-see">
      <p class="pl-tk-h">👁️ ${T('كريم بيشوف إيه في «المخزن»', 'What Karim sees in “Warehouse”')}</p>
      <div class="pl-tk-case"><span class="tg green">${T('دلوقتي: مكان واحد', 'Now: one place')}</span>${placeBar('nasr', 'keeper1')}<small>${T('من غير اختيار مكان: الشاشات زي النهارده بالظبط، لمخزن مدينة نصر بس.', 'No place switcher: the screens look exactly as today, for the Nasr City store only.')}</small></div>
      <div class="pl-tk-case"><span class="tg">${T('لو علّمت المكانين', 'With both places ticked')}</span>${placeBar('nasr', 'keeper2')}<small>${T('بيظهر له اختيار المكان فوق «المخزن»، ويقلب بين مكانينه.', 'He gets the place switcher on top of “Warehouse” and moves between his two places.')}</small></div>
    </div>
    <p class="pl-tk-must">⚠️ ${T('لازم مكان واحد على الأقل لأمين المخزن. «من غير علامة = كل الأماكن» ده للإدارة والحسابات بس.', 'A storekeeper needs at least one place. “No tick = every place” is for Management and Finance only.')}</p>
  </div>`;
}

function ticks() {
  const list = TICKS.map(([a, e, on]) => tickRow(T(a, e), T(`البداية: ${on ? '✔' : '✘'}`, `Starting tick: ${on ? '✔' : '✘'}`), on)).join('');
  const gap = tickRow(T('فرق ورشة (بايظ / ناقص)', 'A workshop gap (spoiled / missing)'), T('قرار الإدارة دايمًا، مش بيتغير', 'Always Management\'s decision; can\'t be changed'), true, true);
  const whoWhere = `<div class="wcard pl-tk-card">
      <div class="whead"><h2>${T('مين عنده الدور ده، وفين', 'Who has this role, and where')}${isNew()}<small>${T('الإدارة بتعلّم لكل أمين مخزن على المكان أو الأماكن اللي بيشتغل فيها.', 'Management ticks the place or places each storekeeper works in.')}</small></h2><span class="mg">${T('الإدارة بس', 'Management only')}</span></div>
      ${karim()}
      <div class="pl-tk-person">${who(T('م', 'M'), NM.keeper(), since())}${chips(['main'])}</div>
    </div>`;
  const role = `<div class="wcard" data-st-wh-ticks>
      <div class="whead"><h2>${T('دور «المخزن» (أمين المخزن)', 'The “Warehouse” role (storekeeper)')}<small>${T('الإدارة بتعلّم وتشيل كل صلاحية. التغيير بيسري على كل اللي عندهم الدور ده من أول ما تحفظ.', 'Management ticks and unticks each one. A change applies to everyone with this role as soon as it is saved.')}</small></h2><span class="mg">${T('الإدارة بس', 'Management only')}</span></div>
      ${rule('📍', `${T('الصلاحيات دي للدور كله زي النهارده، وكل أمين مخزن بيستعملها <b>في أماكنه بس</b>.', 'These stay the role’s, as today, and each storekeeper uses them <b>only in his own places</b>.')}${isNew()}`)}
      <div class="wrows">${list}${gap}</div>
      <div class="wacts" style="justify-content:flex-end;margin-top:12px"><button type="button" class="btn">${T('رجّع زي البداية', 'Back to the starting ticks')}</button><button type="button" class="btn btn-primary" disabled>${T('احفظ', 'Save')}</button></div>
    </div>`;
  const cover = `<div class="wcard">
      <h2>${T('لما أمين المخزن مش موجود', 'When the storekeeper is away')}<small>${T('ناس من التشغيل الإدارة بتعلّم عليهم يقدروا يصرفوا، والإذن بيتسجل باسمهم', 'Operations people Management ticks may issue, signed in their name')}</small></h2>
      <div class="wrows"><div class="tick pl-tk-cov"><div><b dir="auto">${NM.ahmed()}</b><small>${T('التشغيل', 'Operations')}</small></div>${sw(true)}${chips(['main'])}</div></div>
      <p class="muted small pl-tk-note">${isNew()} ${T('كل واحد بيغطي في الأماكن المتعلّمة له بس: أحمد بيغطي في الرئيسي، ومحدش بيغطي كريم في مدينة نصر.', 'Each one covers only in the places ticked for him: Ahmed covers at Main; no one covers for Karim at Nasr City.')}</p>
    </div>`;
  const all = `<span class="tg">🌐 ${T('كل الأماكن', 'Every place')}</span>`;
  const everyPlace = `<div class="wcard">
      <h2>${T('بيشوفوا كل الأماكن', 'See every place')}${isNew()}<small>${T('من غير علامة على أي مكان = كل الأماكن', 'No place ticked = every place')}</small></h2>
      <div class="wrows">
        <div class="wrow"><span class="ico" aria-hidden="true">👤</span><div><b dir="auto">${NM.mona()}</b><small>${T('الحسابات: بتشوف كل الأماكن، ومبتحرّكش حاجة', 'Finance: sees every place, moves nothing')}</small></div><div class="q">${all}</div></div>
        <div class="wrow"><span class="ico" aria-hidden="true">🛡️</span><div><b>${T('الإدارة', 'Management')}</b><small>${T('كل الأماكن، وهي بس اللي بتضيف الأماكن وتعلّم مين بيشتغل فين', 'Every place; the only one who adds places and ticks who works where')}</small></div><div class="q">${all}</div></div>
      </div>
    </div>`;
  const fin = `<div class="wcard dash"><h3>${T('الحسابات', 'Finance')}</h3><p class="muted small" style="margin:0">${T('بتفضل ماسكة الفواتير والأسعار وقيمة المخزون ومطابقة الفاتورة على الاستلام.', 'Keeps the bills, the prices, the stock value and matching each bill to its receipt.')}</p></div>`;
  return `<div class="whm st-wh pl-tk">${b.proto()}
    <p class="pl-tk-crumb">👥 ${T('«الفريق والصلاحيات» ← «كل دور بيشوف إيه وبيعمل إيه» ← دور «المخزن»', '“Team & permissions” → “What each role sees and does” → the “Warehouse” role')}</p>
    <p class="lead">${T('دور «المخزن» الجديد هو أول دور الإدارة بتعلّم صلاحياته بنفسها. ودلوقتي كمان: كل أمين مخزن بيتعلّم له المكان اللي بيشتغل فيه.', 'The new “Warehouse” role is the first role whose permissions Management ticks. Now also: each storekeeper is ticked for the place he works in.')}</p>
    <div class="g2">
      <div class="stack">${whoWhere}${role}</div>
      <div class="stack">${cover}${everyPlace}${fin}</div>
    </div>
  </div>`;
}

const CSS = `
.whm.pl-tk .rule{flex-wrap:nowrap;align-items:flex-start}
.whm.pl-tk .rule>span:last-child{min-width:0}
.whm .pl-tk-crumb{margin:0 0 6px;font-size:13.5px;font-weight:700;color:var(--ink2)}
.whm .pl-tk-card .whead{margin-bottom:12px}
.whm .pl-tk-person{border:1px solid var(--line);border-radius:12px;padding:12px 14px;background:#fff;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 16px}
.whm .pl-tk-person+.pl-tk-person{margin-top:10px}
.whm .pl-tk-person.open{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;border-color:var(--ink);background:#fbfcff}
.whm .pl-tk-who{display:flex;align-items:center;gap:10px;min-width:0}
.whm .pl-tk-who b{font-size:15.5px}.whm .pl-tk-who small{display:block;color:var(--ink2);font-size:13px}
.whm .pl-tk-who .na-tag{font-size:12px;padding:1px 8px;vertical-align:1px}
.whm .pl-tk-pick legend{display:block;width:100%}
.whm .pl-tk-pick legend small{display:block;font-size:13px;font-weight:400;color:var(--ink2);margin-top:2px}
.whm .pl-tk-chips{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:6px}
.whm .pl-tk-lbl{font-size:13px;font-weight:700;color:var(--ink2);margin-inline-end:2px}
.whm .pl-tk-chip{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 12px 0 10px;border:1px solid #cfd4dc;border-radius:999px;background:#fff;font-size:13.5px;font-weight:700;white-space:nowrap}
.whm .pl-tk-chip i{display:inline-grid;place-items:center;width:18px;height:18px;border:1.5px solid #9aa1ad;border-radius:5px;font-style:normal;font-size:12px;line-height:1}
.whm .pl-tk-chip.on{border-color:var(--ink);background:#f2f4f8}
.whm .pl-tk-chip.on i{background:var(--ink);border-color:var(--ink);color:#fff}
.whm .pl-tk-see{border:1px dashed #c3c8d2;border-radius:12px;padding:10px 12px;background:#fff;display:grid;gap:10px}
.whm .pl-tk-h{margin:0;font-weight:800;font-size:14px}
.whm .pl-tk-case{display:grid;gap:6px;justify-items:start}
.whm .pl-tk-case small{color:var(--ink2);font-size:13px;line-height:1.6}
.whm .pl-tk-case .pl-bar,.whm .pl-tk-case .pl-one{margin:0;padding:6px 10px;border-radius:10px;background:#f3f4f7;max-width:100%}
.whm .pl-tk-case .pl-chip{min-height:34px;padding:4px 12px;font-size:13.5px}
.whm .pl-tk-must{margin:0;font-size:13px;color:#8a5a00;line-height:1.6}
.whm .pl-tk-note{margin:10px 0 0;line-height:1.6}
.whm .pl-tk-cov>.pl-tk-chips{grid-column:1/-1;margin-top:-4px}
@media (max-width:700px){
 .whm .pl-tk-person{padding:10px 12px}
 .whm .pl-tk-lbl{flex-basis:100%}
 .whm .pl-tk-case .pl-bar{display:flex;flex-wrap:wrap}
 .whm .pl-tk-case .pl-chips{margin-inline:0;padding-inline:0;flex-wrap:wrap;overflow:visible}
}`;

module.exports = {
  SCREENS: [{ n: '7', id: 'ticks', tab: 'staff', html: () => ticks() }],
  CSS,
};
