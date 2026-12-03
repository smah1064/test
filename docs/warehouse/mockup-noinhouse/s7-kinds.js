'use strict';
// Picture 7: kinds and ticks (plan §3.2 point 4 and §3.5).
//  7a: «الأصناف»: the item form (its real markup: .wh-form, .wh-fs, .wchips…) for the DTF film roll, with the kind
//      «خامات بنبعتها للمطابع والورش» (was «مستلزمات طباعة»), the supply mode «المطبعة/الورشة بتجيبه» (was «الورشة
//      بتوفّره») and the note's example; a new unlinked material's default kind «خامة» (asked: is it «خامة سادة»?); what
//      changed; and the part «الورش» renamed «المطابع والورش».
//  7b: «الفريق والصلاحيات» → the «المخزن» role's ticks (the places pictures' pl-7 markup): «يصرف للإنتاج» merges into
//      «يسلّم للمطابع والورش ويستلم منهم» (whoever had either keeps it), «يصرف للتشغيل» becomes «يصرف للتغليف», and the
//      cover's tick at Main (Ahmed Fawzy) with the new words.
const b = require('./base');
const ticksPic = require('../mockup-places/s7-ticks');

const { T, n, tag, noteNo, code, ico, row, rule, card, sep, prop, isNew, NM, PLACES } = b;
const r = (icon, html, cls = '') => rule(icon, html, `ni-r ${cls}`.trim());
const was = (x) => `<span class="ni-was">${x}</span>`;

// ---------------------------------------------------------------- 7a
const chips = (name, list, on) => `<div class="wchips wh-f-radios">${list.map(([k, label, fresh]) => `<label class="wchip${k === on ? ' on' : ''}"><input type="radio" class="wh-sr" name="${name}" value="${k}"${k === on ? ' checked' : ''}>${label}${fresh ? isNew() : ''}</label>`).join('')}</div>`;
const KINDS = () => [['blank', T('خامة سادة', 'Blank')], ['supply', T('خامات بنبعتها للمطابع والورش', 'Materials we send to printers & workshops'), true], ['packaging', T('تغليف', 'Packaging')], ['ready', T('جاهز', 'Ready-made')]];
const MODES = () => [['stock', T('بنخزّنه', 'We stock it')], ['perOrder', T('بيتشترى مع الطلب', 'Bought per order')], ['house', T('المطبعة/الورشة بتجيبه', 'The printer or workshop brings it'), true]];
const inp = (label, value, { dir = 'auto', help = '', ph = false } = {}) => `<div class="wh-f"><label class="f">${label}</label><input class="wh-in${ph ? ' ni-ph' : ''}" dir="${dir}" value="${value}" readonly>${help ? `<small class="muted small wh-f-help">${help}</small>` : ''}</div>`;

function filmForm() {
  return `<form class="wcard wh-form" onsubmit="return false">
      <div class="whead"><h2>${T(`عدّل: ${NM.film()}`, `Edit: ${NM.film()}`)}</h2></div>
      <div class="fg two">${inp(T('الاسم', 'Name'), NM.film())}${inp(T('الوحدة', 'Unit'), T('رول', 'roll'))}</div>
      <fieldset class="wh-fs"><legend class="f">${T('النوع', 'Kind')}${prop(14)}</legend>${chips('kind', KINDS(), 'supply')}</fieldset>
      <div class="fg two">${inp(T('كود الصنف (اختياري)', 'Item code (optional)'), 'S-DTF-60', { dir: 'ltr' })}<div class="wh-f"><p class="f">${T('حد التنبيه', 'Warning level')}</p><p class="muted small wh-f-help">📏 ${T('لكل مكان: من «حدود الأماكن» في صفحة الصنف', 'Per place: from “Place minimums” on the item’s page')}</p></div></div>
      <fieldset class="wh-fs"><legend class="f">${T('طريقة التوفير', 'Supply mode')}</legend>${chips('mode', MODES(), 'stock')}</fieldset>
      ${inp(T('ملاحظة', 'Note'), T('مثلًا بيتسلّم بالرول للمطبعة/الورشة مع الشغل', 'e.g. Handed to the printer or workshop by the roll, with the work'), { ph: true })}
      ${r('🧾', T('الصنف ده بيخرج على إيصال التسليم مع الشغل (صورة ١)، مش من «صرف» (صورة ٣). وبيفضل بتاعنا عند المطبعة/الورشة لحد ما يتستعمل.', 'This item leaves on the hand-over slip with the work (picture 1), not from “Issue” (picture 3). It stays ours at the printer or workshop until it is used.'))}
      <div class="wacts" style="justify-content:flex-end;margin-top:12px"><button type="button" class="btn">${T('إلغاء', 'Cancel')}</button><button type="button" class="btn btn-primary">${T('احفظ', 'Save')}</button></div>
    </form>`;
}

/** A new material not linked to a product: its kind starts at «خامة» (today «مستلزمات طباعة»). */
function newOne() {
  return `<div class="wcard dash ni-mt">
      <div class="whead"><h2>${T('صنف جديد مش مربوط بمنتج', 'A new item not linked to a product')}<small>${T('مثلًا خيط تطريز ذهبي بنشتريه ونسلّمه لورشة التطريز', 'e.g. gold embroidery thread we buy and hand to the embroidery workshop')}</small></h2></div>
      <fieldset class="wh-fs"><legend class="f">${T('النوع', 'Kind')} <span class="muted small">${T('(بيبدأ بـ)', '(starts at)')}</span></legend>${chips('kind2', KINDS(), 'blank')}</fieldset>
      ${r('❓', `${tag(T('سؤال', 'Question'), 'amber')} ${T('الخطة بتقول النوع اللي بيبدأ بيه يبقى «خامة» بدل «مستلزمات طباعة». بنقترح إنه «خامة سادة» نفسه (النوع اللي موجود)، مش نوع جديد. ولا تحب نوع لوحده اسمه «خامة»؟', 'The plan says the kind it starts at becomes “Material” instead of “Printing supply”. We propose it is “Blank” itself (the kind we have), not a new kind. Or would you like a kind of its own named “Material”?')}`, 'warn')}
    </div>`;
}

function changed() {
  const ch = (from, to, why) => row(ico('✏️', 'blue'), `${was(from)} ${T('←', '→')} ${to}`, why);
  return card(`${T('اللي اتغيّر في الأصناف', 'What changed in items')}${isNew()}`, `<div class="wrows">
      ${ch(T('مستلزمات طباعة', 'Printing supply'), T('خامات بنبعتها للمطابع والورش', 'Materials we send to printers & workshops'), T('للحاجات اللي بنشتريها ونسلّمها للمطبعة/الورشة مع الشغل. بيفضل بس طول ما فيه صنف منه (عندنا واحد: فيلم DTF).', 'For what we buy and hand to the printer or workshop with the work. Kept only while an item has it (we have one: the DTF film).'))}
      ${ch(T('مستلزمات طباعة', 'Printing supply'), T('خامة', 'Material'), T('النوع اللي بيبدأ بيه صنف جديد مش مربوط بمنتج (اسأل تحت).', 'The kind a new item not linked to a product starts at (see the question below).'))}
      ${ch(T('الورشة بتوفّره', 'The workshop brings it'), T('المطبعة/الورشة بتجيبه', 'The printer or workshop brings it'), T('زي المنتج المتظبط «المطبعة/الورشة بتجيب الخامة» (صورة ١ب): مفيش إيصال.', 'Like a product set “the printer or workshop brings the blank” (picture 1b): no slip.'))}
      ${ch(T('بيتصرف بالرول لغرفة الطباعة', 'Issued by the roll to the printing room'), T('بيتسلّم بالرول للمطبعة/الورشة', 'Handed to the printer or workshop by the roll'), T('مثال الملاحظة: مفيش «غرفة الطباعة».', 'The note’s example: there is no “printing room”.'))}
      ${ch(T('خامة سادة أو مستلزمات طباعة أو تغليف أو قطعة جاهزة', 'A blank, a printing supply, packaging or a ready-made piece'), T('… أو خامات بنبعتها للمطابع والورش …', '… or materials we send to printers & workshops …'), T('السطر اللي تحت «صنف جديد».', 'The line under “New stock item”.'))}
    </div>`);
}

function partName() {
  const strip = (label, on) => `<span class="part${on ? ' on' : ''} ni-part">${label}</span>`;
  return card(`${T('اسم الجزء في «المخزن»', 'The part’s name in “Warehouse”')}${isNew()}${prop(16)}`, `
    <div class="ni-parts">${strip(was(T('الورش', 'Workshops')), false)}<span aria-hidden="true">${T('←', '→')}</span>${strip(T('المطابع والورش', 'Printers & workshops'), true)}</div>
    ${r('ⓘ', T('كل كلام «المخزن» بيمشي على قاعدة الكلام: «تسليم لورشة» ← «تسليم للمطبعة/الورشة»، و«يسلّم للورش» ← «يسلّم للمطابع والورش». «مورد» بس لبياع الخامات.', 'All of “Warehouse” follows the wording rule: “To workshop” → “To printer or workshop”, and “Hand over to workshops” → “Hand over to printers & workshops”. “Supplier” only for whoever sells us blanks and materials.'))}`);
}

function kinds() {
  return b.page({
    on: 'items', at: 'all', who: 'mgmt',
    lead: T('كل صنف بنوعه (خامة سادة، خامات بنبعتها للمطابع والورش، تغليف، جاهز)، وطريقة توفيره، وفين هو: في كل مكان من أماكننا، وفي الطريق بينهم، وعند المطابع والورش.', 'Each stock item with its kind (blank, materials we send to printers & workshops, packaging, ready-made), how we get it, and where it is: in each of our places, on the way between them, and at printers & workshops.'),
    body: `<div class="wh-it-top"><button type="button" class="btn btn-sm wh-it-back">${T('→', '←')} ${T('كل الأصناف', 'All items')}</button></div>
      <div class="g2"><div class="stack">${filmForm()}${newOne()}</div><div class="stack">${changed()}${partName()}</div></div>`,
  });
}

// ---------------------------------------------------------------- 7c
// Management's answer to open question 1 (3 Dec 2026): "B", a kind of its own named «خامة». With no printing in house
// every material we buy goes to a printer or workshop, so «خامات بنبعتها للمطابع والورش» (7a) would say the same thing:
// proposed, one kind «خامة» for both (the DTF film too), so the list keeps 4 kinds.
const KINDS_C = () => [['blank', T('خامة سادة', 'Blank')], ['material', T('خامة', 'Material'), true], ['packaging', T('تغليف', 'Packaging')], ['ready', T('جاهز', 'Ready-made')]];

function material() {
  const form = `<div class="wcard">
      <div class="whead"><h2>${T('صنف جديد مش مربوط بمنتج', 'A new item not linked to a product')}<small>${T('مثلًا خيط تطريز ذهبي بنشتريه ونسلّمه لورشة التطريز', 'e.g. gold embroidery thread we buy and hand to the embroidery workshop')}</small></h2></div>
      <fieldset class="wh-fs"><legend class="f">${T('النوع', 'Kind')} <span class="muted small">${T('(بيبدأ بـ)', '(starts at)')}</span></legend>${chips('kind3', KINDS_C(), 'material')}</fieldset>
      ${r('✅', T('إجابة الإدارة (٣ ديسمبر): نوع لوحده اسمه «خامة».', 'Management’s answer (3 Dec): a kind of its own named “Material”.'))}
    </div>`;
  const each = card(T('كل نوع لإيه', 'What each kind is for'), `<div class="wrows">
      ${row(ico('👕', 'blue'), T('خامة سادة', 'Blank'), T('القطعة السادة بتاعة منتج عندنا (تيشيرت، مج، كاب)، مربوطة بالمنتج.', 'The plain piece of one of our products (T-shirt, mug, cap), linked to the product.'))}
      ${row(ico('🧵', 'violet'), `${T('خامة', 'Material')} ${isNew()}`, T('أي حاجة تانية بنشتريها ونسلّمها للمطابع والورش مع الشغل: خيط تطريز، فيلم DTF، فينيل، ألواح أكريليك.', 'Anything else we buy and hand to printers & workshops with the work: embroidery thread, DTF film, vinyl, acrylic sheets.'))}
      ${row(ico('📦', ''), T('تغليف', 'Packaging'), T('زي ما هو: كراتين، أكياس، ورق تغليف.', 'As today: cartons, bags, wrapping.'))}
      ${row(ico('☕', 'green'), T('جاهز', 'Ready-made'), T('زي ما هو: قطع جاهزة بنبيعها زي ما هي.', 'As today: ready-made pieces we sell as they are.'))}
    </div>`);
  const ch = (from, to, why) => row(ico('✏️', 'blue'), `${was(from)} ${T('←', '→')} ${to}`, why);
  const changes = card(`${T('اللي اتغيّر عن صورة ٧أ', 'What changed from picture 7a')} ${tag(T('اقتراح جديد', 'New proposal'), 'amber')}`, `<div class="wrows">
      ${ch(T('مستلزمات طباعة', 'Printing supply'), T('خامة', 'Material'), T('النوع اللي بيبدأ بيه أي صنف جديد مش مربوط بمنتج.', 'The kind any new item not linked to a product starts at.'))}
      ${ch(T('خامات بنبعتها للمطابع والورش', 'Materials we send to printers & workshops'), T('خامة', 'Material'), T('مفيش طباعة عندنا، فكل خامة بنشتريها بتروح للمطابع والورش: الاتنين نفس المعنى. فيلم DTF بقى «خامة» كمان.', 'With no printing in house every material we buy goes to printers & workshops: the two mean the same. The DTF film becomes “Material” too.'))}
    </div>
    ${r('📊', T('في فلتر «الأصناف» و«قيمة المخزون»: ٤ أنواع، و«خامة» مجموعة لوحدها. الحسابات زي ما هي (كله في ١٣٠٠).', 'In the “Items” filter and “Stock value”: 4 kinds, “Material” a group of its own. The books are unchanged (all in 1300).'))}
    ${r('❓', T('لو تحب تفضل «خامات بنبعتها للمطابع والورش» نوع لوحده جنب «خامة» (٥ أنواع) قول، ونرسمها كده.', 'If you would rather keep “Materials we send to printers & workshops” as a kind of its own next to “Material” (5 kinds), say so and we draw it that way.'), 'warn')}`);
  return b.page({
    on: 'items', at: 'all', who: 'mgmt',
    lead: T('كل صنف بنوعه (خامة سادة، خامة، تغليف، جاهز)، وطريقة توفيره، وفين هو.', 'Each stock item with its kind (blank, material, packaging, ready-made), how we get it, and where it is.'),
    body: `<div class="g2"><div class="stack">${form}${each}</div><div class="stack">${changes}</div></div>`,
  });
}

// ---------------------------------------------------------------- 7b
/** The role's ticks (GET /api/admin/warehouse/ticks's list, i18n-admin-warehouse-items.js), with this decision's two changes. */
const TICKS = () => [
  ['شوف الكميات', 'See quantities', 1],
  ['شوف الأسعار وقيمة المخزون', 'See prices and stock value', 0],
  ['يستلم بضاعة', 'Receive goods', 1],
  ['يستلم قبل ما الفاتورة تتسجل', 'Receive before the bill is entered', 1],
  ['يسلّم للمطابع والورش ويستلم منهم', 'Hand over to and take back from printers & workshops', 1, 'merge'],
  ['يصرف للتغليف', 'Issue to packing', 1, 'pack'],
  ['يستلم مرتجعات العملاء', 'Take customer returns', 1],
  ['يضيف ويعدّل الأصناف', 'Add and edit stock items', 0],
  ['يحدد طريقة التوفير', 'Set the supply mode', 0],
  ['يطبع ملصقات QR', 'Print QR labels', 1],
  ['فروق الجرد محتاجة موافقة الإدارة', 'Count differences need Management\'s approval', 1],
  ['الهالك محتاج موافقة الإدارة', 'Waste needs Management\'s approval', 1],
];
const sw = (on, lock = false) => `<button type="button" class="wh-sw" role="switch" aria-checked="${on ? 'true' : 'false'}"${lock ? ' aria-disabled="true"' : ''}><span class="sw2${on ? ' on' : ''}${lock ? ' lock' : ''}" aria-hidden="true"></span></button>`;
const tickRow = (name, sub, on, { lock = false, cls = '' } = {}) => `<div class="tick ${cls}"><div><b>${name}</b><small>${sub}</small></div>${sw(on, lock)}</div>`;
const placeChip = (k, on) => `<span class="pl-tk-chip${on ? ' on' : ''}" role="checkbox" aria-checked="${on}"><i aria-hidden="true">${on ? '✔' : ''}</i>${PLACES[k].short()}${PLACES[k].star ? ' ⭐' : ''}</span>`;
const placeChips = (onKeys) => `<div class="pl-tk-chips"><span class="pl-tk-lbl">📍 ${T('الأماكن', 'Places')}</span>${Object.keys(PLACES).map((k) => placeChip(k, onKeys.includes(k))).join('')}</div>`;

function ticks() {
  const SUB = {
    merge: `${T('كانوا اتنين: ', 'Was two: ')}${was(T('يصرف للإنتاج', 'Issue to production'))}${T(' و', ' and ')}${was(T('يسلّم للورش ويستلم منها', 'Hand over to and take back from workshops'))}${T('. اللي كان معاه واحدة منهم بيفضل معاه.', '. Whoever had either keeps it.')}`,
    pack: `${T('كان ', 'Was ')}${was(T('يصرف للتشغيل (مستلزمات وتغليف)', 'Bulk issue (supplies and packaging)'))}${T('. القطع السادة والجاهزة والتغليف لترابيزة التغليف (صورة ٣).', '. Plain and ready-made pieces and packaging to the packing table (picture 3).')}`,
  };
  const list = TICKS().map(([a, e, on, k]) => tickRow(`${T(a, e)}${k ? isNew() : ''}`, k ? SUB[k] : T(`البداية: ${on ? '✔' : '✘'}`, `Starting tick: ${on ? '✔' : '✘'}`), on, { cls: k ? 'ni-tk-new' : '' })).join('');
  const gap = tickRow(T('فرق المطبعة/الورشة (بايظ / ناقص)', 'A printer or workshop gap (spoiled / missing)'), T('بيتسجل على المطبعة/الورشة على طول. «علينا» قرار الإدارة بس (صورة ٤)، مش بيتغير.', 'Charged to the printer or workshop at once. “On us” is Management’s decision only (picture 4); can’t be changed.'), true, { lock: true });
  const role = `<div class="wcard" data-st-wh-ticks>
      <div class="whead"><h2>${T('دور «المخزن» (أمين المخزن)', 'The “Warehouse” role (storekeeper)')}<small>${T('الإدارة بتعلّم وتشيل كل صلاحية. التغيير بيسري على كل اللي عندهم الدور ده من أول ما تحفظ.', 'Management ticks and unticks each one. A change applies to everyone with this role as soon as it is saved.')}</small></h2><span class="mg">${T('الإدارة بس', 'Management only')}</span></div>
      ${r('📍', T('الصلاحيات دي للدور كله، وكل أمين مخزن بيستعملها في أماكنه بس.', 'These are the role’s, and each storekeeper uses them only in his own places.'))}
      <div class="wrows">${list}${gap}</div>
      <div class="wacts" style="justify-content:flex-end;margin-top:12px"><button type="button" class="btn">${T('رجّع زي البداية', 'Back to the starting ticks')}</button><button type="button" class="btn btn-primary" disabled>${T('احفظ', 'Save')}</button></div>
    </div>`;
  const map = (from, to, why) => `<div class="ni-map"><p>${from.map(was).join(` <span class="muted">${T('+', '+')}</span> `)} <span aria-hidden="true">${T('←', '→')}</span> <b>${to}</b></p><small>${why}</small></div>`;
  const changes = `<div class="wcard">
      <div class="whead"><h2>${T('اللي اتغيّر في الصلاحيات', 'What changed in the ticks')}${isNew()}${prop(15)}<small>${T('مفيش طباعة عندنا: مفيش صرف للإنتاج', 'No printing in house: no issue to production')}</small></h2></div>
      ${map([T('يصرف للإنتاج', 'Issue to production'), T('يسلّم للورش ويستلم منها', 'Hand over to and take back from workshops')], T('يسلّم للمطابع والورش ويستلم منهم', 'Hand over to and take back from printers & workshops'), T('خامة الشغل بتخرج على إيصال التسليم مع الإرسال (صورة ١)، مش بإذن صرف.', 'A job’s blanks leave on the hand-over slip with the send (picture 1), not on an issue note.'))}
      ${map([T('يصرف للتشغيل (مستلزمات وتغليف)', 'Bulk issue (supplies and packaging)')], T('يصرف للتغليف', 'Issue to packing'), T('«صرف» بقى للتغليف بس: مفيش ناس إنتاج بتستلم، ومفيش «غرفة الطباعة».', '“Issue” is for packing only: no production takers, no “printing room”.'))}
      ${r('🙋', T(`لو اللي بيبعت الشغلانة ملوش «يسلّم للمطابع والورش» في مكان التسليم: الإرسال مش بيقف، والإيصال بيروح «مطلوب النهارده» عند أمين المخزن هناك يسلّمه.`, 'If whoever sends the job lacks “Hand over to printers & workshops” at the sending place: the send doesn’t stop, and the slip goes under “To do today” for that place’s storekeeper to hand over.'))}
    </div>`;
  const cover = `<div class="wcard">
      <h2>${T('لما أمين المخزن مش موجود', 'When the storekeeper is away')}<small>${T('ناس من التشغيل الإدارة بتعلّم عليهم يقدروا يسلّموا للمطابع والورش ويصرفوا للتغليف، والإيصال أو الإذن بيتسجل باسمهم', 'Operations people Management ticks may hand over to printers & workshops and issue to packing, signed in their name')}${isNew()}</small></h2>
      <div class="wrows"><div class="tick pl-tk-cov"><div><b dir="auto">${NM.ahmed()}</b><small>${T(`التشغيل${sep()}سلّم ${noteNo('WS-0024')} النهارده`, `Operations${sep()}handed over ${noteNo('WS-0024')} today`)}</small></div>${sw(true)}${placeChips(['main'])}</div></div>
    </div>`;
  return `<div class="whm st-wh pl-tk">${b.proto()}
    <p class="pl-tk-crumb">👥 ${T('«الفريق والصلاحيات» ← «كل دور بيشوف إيه وبيعمل إيه» ← دور «المخزن»', '“Team & permissions” → “What each role sees and does” → the “Warehouse” role')}</p>
    <p class="lead">${T('صلاحيات دور «المخزن» من غير طباعة عندنا: الخامة بتروح للمطابع والورش على إيصال، و«صرف» للتغليف بس.', 'The “Warehouse” role’s ticks with no printing in house: blanks go to printers & workshops on a slip, and “Issue” is for packing only.')}</p>
    <div class="g2">
      <div class="stack">${role}</div>
      <div class="stack">${changes}${cover}</div>
    </div>
  </div>`;
}

const CSS = `${ticksPic.CSS}
.whm .wh-form .wh-fs legend{display:flex;align-items:center;gap:2px}
.whm .wchip .pl-newtag{margin-inline-start:2px}
.whm .wh-in.ni-ph{color:#8a909c}
.whm .ni-parts{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:0 0 12px}
.whm .ni-part{display:inline-flex;align-items:center;min-height:40px;padding:0 16px;border:1px solid var(--line);border-radius:999px;background:#fff;font-weight:700;font-size:14px}
.whm .ni-part.on{background:var(--ink);color:#fff;border-color:var(--ink)}
.whm .ni-part .ni-was{margin:0}
.whm .wrows .wrow .ni-was{font-weight:700}
.whm .tick.ni-tk-new{background:#f3f6ff;border-radius:10px;padding-inline:10px}
.whm .tick small .ni-was{display:inline;font-weight:600;margin:0}
.whm .ni-map{border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-bottom:10px;background:#fff}
.whm .ni-map p{margin:0 0 4px;line-height:1.8}
.whm .ni-map small{display:block;color:var(--ink2);font-size:13px;line-height:1.6}
@media (max-width:700px){
 .whm .wh-form .wchips{flex-wrap:wrap}
}`;

module.exports = {
  SCREENS: [
    { n: '7a', id: 'kinds', html: () => kinds() },
    { n: '7b', id: 'ticks', tab: 'staff', html: () => ticks() },
    { n: '7c', id: 'material', html: () => material() },
  ],
  CSS,
};
