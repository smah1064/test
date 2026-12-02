// The new accounting screens (owner's answers of 1 Dec 2026, issue #142), drawn inside the real dashboard for approval.
// Example numbers, the same in every picture. "Today" in the pictures: Monday 28 Dec 2026; the books started 1 Dec 2026.
//
// Checks (all add up):
//  Sub-boxes: Mona given 10,000 spent 6,750 (approved 5,300 + waiting 1,450) left 3,250; Ahmed 8,000 / 6,700 (5,480 + 870
//   + rejected 350) / 1,300; Karim 3,000 / 1,550 (1,110 + 440) / 1,450. Total left 6,000, waiting 2,760.
//  Cash: main 18,450 + bank 38,940 + Vodafone Cash 6,300 + InstaPay 4,850 + boxes 6,000 = 74,540.
//  Payroll: gross 55,700; advances back 2,100; deductions 350; net 53,250 = paid 34,950 (6) + unpaid 18,300 (4).
//  Income statement Dec: sales 200,000 − cost 80,000 = 120,000 − expenses 99,000 (incl. salaries 55,700, ads 9,500,
//   depreciation 2,000) = 21,000 → 10,500 each.
//  Balance sheet 28 Dec: 74,540 + cheques 33,000 + owed to us 6,000 + advances 1,000 + waiting review 2,760 + stock 18,000
//   + machines 98,000 = 233,300 = owed 14,500 + cheques we wrote 19,500 + salaries due 18,300 + partners 181,000.
//  Partners: 84,000 each at the start; Ezzat −3,000, Sherif −5,000; +10,500 each → 91,500 + 89,500 = 181,000.
//  Opening (1 Dec): cash 62,000 + machines 100,000 + stock 15,000 + owed to us 3,000 = 180,000 − owed 12,000 = 168,000.
const n = (v) => Number(v).toLocaleString('ar-EG', { maximumFractionDigits: 0 });
const egp = (v) => `${v < 0 ? '−' : ''}${n(Math.abs(v))}\u00a0ج.م.`;
const neg = (v) => `(${n(v)})`;
const tag = (t, c = '') => `<span class="na-tag ${c}">${t}</span>`;
const ph = (k = 1, cls = '') => `<span class="ac-th">${Array.from({ length: k }, () => `<i class="ph ${cls}"></i>`).join('')}</span>`;
const num = (v, label, sub = '', cls = '') => `<div class="na-num ${cls}"><b>${v}</b><span>${label}</span>${sub ? `<small>${sub}</small>` : ''}</div>`;
// «الحسابات» is one menu item: its four parts of today (first row) and the new books (second row).
const OLD = [['الأرباح والطلبات'], ['الأسعار والتكاليف'], ['المصروفات'], ['إعدادات التوصيل والدفع']];
const TABS = [['خلاصة الفلوس'], ['الصناديق الفرعية', '٦'], ['الإيصالات'], ['الشيكات', '٢'], ['المرتبات', '', 1], ['الشركاء والأصول', '', 1], ['التقارير'], ['إعداد الدفاتر', '', 1]];
const pill = ([x, b, m], on) => `<button type="button" class="acc-part${on ? ' on' : ''}">${x}${b ? ` <span class="na-tag amber">${b}</span>` : ''}${m ? ' <span class="ac-mgmt">الإدارة بس</span>' : ''}</button>`;
const tabs = (on) => `<div class="ac-rows">
 <div class="ac-prow"><span class="ac-plabel">البيع والمصاريف</span><div class="acc-parts">${OLD.map((x) => pill(x, false)).join('')}</div></div>
 <div class="ac-prow"><span class="ac-plabel">الدفاتر ${tag('جديد', 'blue')}</span><div class="acc-parts">${TABS.map((x, i) => pill(x, i === on)).join('')}</div></div>
</div>`;
const head = (on, lead) => `<p class="ac-proto">صورة مقترحة للموافقة · الأرقام كلها أمثلة</p><p class="fin-lead">${lead}</p>${tabs(on)}`;
const table = (cols, rows, foot, cls = '') => `<table class="fin-table ${cls}"><thead><tr>${cols.map((c) => `<th class="${c[1] || ''}">${c[0]}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody>${foot ? `<tfoot><tr>${foot.map((c, i) => `<td class="${(cols[i] && cols[i][1]) || ''}">${c}</td>`).join('')}</tr></tfoot>` : ''}</table>`;
const tr = (cells, cls = '', cols) => `<tr class="${cls}">${cells.map((c, i) => `<td class="${(cols && cols[i] && cols[i][1]) || ''}">${c}</td>`).join('')}</tr>`;
const chips = (list, on = 0) => `<div class="na-chips">${list.map((x, i) => `<button type="button" class="na-chip${i === on ? ' on' : ''}">${x}</button>`).join('')}</div>`;
const L = (t) => `<bdi class="l">${t}</bdi>`;

// ---------------------------------------------------------------- 1. the overview
const home = () => `${head(0, 'كل الفلوس والدفاتر في مكان واحد. الفريق بيسجّل زي ما بيعمل دلوقتي (مصروف، دفعة لمورد أو مطبعة، فلوس عميل)، والقيود والإيصالات بتتعمل لوحدها.')}
<div class="na-nums">
${num(egp(72540), 'الفلوس كلها النهارده', 'في ٤ أماكن + ٣ صناديق فرعية')}
${num(egp(21000), 'مكسب ديسمبر لحد النهارده', 'مبيعات ٢٠٠٬٠٠٠ · عزت وشريف ١٠٬٥٠٠ لكل واحد', 'good')}
${num(egp(2760), 'مستني مراجعتك', '٦ مصروفات من الصناديق · + طلب قبل الدفع ٥٬٨٠٠', 'warn')}
${num('٢ شيك', 'ميعادهم خلال ٣ أيام', 'استلمنا ١٥٬٠٠٠ · دفعنا ١٢٬٠٠٠', 'warn')}
</div>
<div class="na-card">
 <div class="ac-head"><h2 class="na-h2">الفلوس فين؟</h2><span class="muted small">من «الخزنة والبنوك»، ومعاها الصناديق الفرعية اللي مع الفريق</span></div>
 <div class="na-nums ac-places" style="margin-bottom:0">
 ${num(egp(16450), 'الخزنة الرئيسية', 'مع الإدارة')}
 ${num(egp(38940), 'البنك', 'مع الإدارة')}
 ${num(egp(6300), 'فودافون كاش')}
 ${num(egp(4850), 'إنستاباي')}
 <div class="na-num box">${tag('صندوق فرعي', 'blue')}<b>${egp(3250)}</b><span>منى سمير</span><small>مستني مراجعة: ١٬٤٥٠ (٣)</small></div>
 <div class="na-num box warn">${tag('صندوق فرعي', 'blue')} ${tag('قرب يخلص', 'amber')}<b>${egp(1300)}</b><span>أحمد فوزي</span><small>مستني مراجعة: ٨٧٠ (٢)</small></div>
 <div class="na-num box">${tag('صندوق فرعي', 'blue')}<b>${egp(1450)}</b><span>كريم عادل</span><small>مستني مراجعة: ٤٤٠ (١)</small></div>
 <div class="na-num" style="background:#f6f7f9"><b>${egp(72540)}</b><span>المجموع</span><small>الصناديق الفرعية: ٦٬٠٠٠ ج.م.</small></div>
 </div>
</div>
<div class="ac-grid2 wide">
 <div class="na-card">
  <h2 class="na-h2">مستني منك</h2>
  <div class="na-list ac-list">
   <div class="na-row"><span class="ac-ico amber">✋</span><div><b>أحمد فوزي عايز توافق قبل ما يدفع: ${egp(5800)}</b><small>رول فينيل حراري من المورد · فوق حد الـ ٥٬٠٠٠ ج.م.، وصندوقه فيه ١٬٣٠٠ بس</small></div><div class="na-acts"><button class="btn btn-sm btn-dark">راجع واختار</button></div></div>
   <div class="na-row"><span class="ac-ico amber">🧾</span><div><b>٦ مصروفات اتصرفت من الصناديق ومستنية مراجعتك: ${egp(2760)}</b><small>منى سمير ٣ · أحمد فوزي ٢ · كريم عادل ١ · كل واحد معاه صورة الإيصال</small></div><div class="na-acts"><button class="btn btn-sm btn-dark">راجعهم</button></div></div>
   <div class="na-row"><span class="ac-ico blue">🏦</span><div><b>شيك شركة الندى للهدايا ${egp(15000)} ميعاده الأربع ٣٠ ديسمبر</b><small>بعد يومين · لسه في إيدنا: وديه البنك</small></div><div class="na-acts"><button class="btn btn-sm">اتودع</button></div></div>
   <div class="na-row"><span class="ac-ico green">🏦</span><div><b>شيك دفعناه لمصنع الأمل للتيشرتات ${egp(12000)} هيتصرف الخميس ٣١ ديسمبر</b><small>البنك فيه ٣٨٬٩٤٠ ج.م.: كفاية ✓</small></div><div class="na-acts"></div></div>
   <div class="na-row"><span class="ac-ico">👥</span><div><b>مرتبات ديسمبر: اتدفع لـ ٦ من ١٠</b><small>فاضل ٤ (اليومية والقطعة): ١٨٬٣٠٠ ج.م. · السطر ده بيظهر للإدارة بس</small></div><div class="na-acts"><button class="btn btn-sm">ادفع</button></div></div>
   <div class="na-row"><span class="ac-ico">↻</span><div><b>إيجار يناير ${egp(12000)} هيتسجل لوحده يوم ١ يناير</b><small>مصروف متكرر: هيستنى تأكيدك قبل ما يتحسب</small></div><div class="na-acts"></div></div>
  </div>
 </div>
 <div class="na-card">
  <div class="ac-head"><h2 class="na-h2">ديسمبر في سطور<small>من ١ لـ ٢٨ ديسمبر</small></h2><a class="ac-link small">التقارير كاملة ←</a></div>
  <table class="ac-st">
   <tr><td>المبيعات</td><td>${n(200000)}</td></tr>
   <tr><td>تكلفة المنتجات (خامات + المطابع والورش)</td><td class="neg">${neg(80000)}</td></tr>
   <tr class="t"><td>مجمل الربح</td><td>${n(120000)}</td></tr>
   <tr><td>المصروفات (منها المرتبات ٥٥٬٧٠٠)</td><td class="neg">${neg(99000)}</td></tr>
   <tr class="big g"><td>صافي المكسب</td><td>${n(21000)}</td></tr>
   <tr><td class="in">عزت (٥٠٪)</td><td>${n(10500)}</td></tr>
   <tr><td class="in">شريف (٥٠٪)</td><td>${n(10500)}</td></tr>
  </table>
  <p class="muted small" style="margin:10px 0 0">كل رقم بيفتح لحد الإيصال بتاعه.</p>
 </div>
</div>
<h2 class="na-h2">الدفاتر الجديدة جوه «الحسابات»</h2>
<div class="ac-menu">
 <a><b>🧰 الصناديق الفرعية</b><span>فلوس مع الفريق يصرفوا منها، والإدارة تراجع بعدها</span><em>٣ صناديق · ٦ مستنيين مراجعة</em></a>
 <a><b>🧾 الإيصالات</b><span>إيصال استلام أو صرف برقم مع كل حركة فلوس، أو بإيدك</span><em>ديسمبر: ٢١٤ استلام · ١٣٢ صرف</em></a>
 <a><b>🏦 الشيكات</b><span>اللي استلمناها واللي دفعناها، وتنبيه قبل الميعاد بـ ٣ أيام</span><em>٥ استلمناها · ٣ دفعناها</em></a>
 <a><b>👥 المرتبات</b><span>شهري ويومية وبالقطعة، سلف وخصومات، والقسيمة في حسابه أو على الواتساب</span><em><span class="ac-mgmt">الإدارة بس</span></em></a>
 <a><b>🤝 الشركاء والأصول</b><span>عزت وشريف ٥٠ / ٥٠، والماكينات وإهلاكها كل شهر</span><em><span class="ac-mgmt">الإدارة بس</span></em></a>
 <a><b>📊 التقارير</b><span>قائمة الدخل، الميزانية، دفتر الأستاذ، ميزان المراجعة · Excel للمحاسب</span><em>ميزان المراجعة متوازن ✓</em></a>
 <a><b>⚙️ إعداد الدفاتر</b><span>أرصدة البداية، بنود المصروفات، حد الموافقة، والبدء من جديد</span><em><span class="ac-mgmt">الإدارة بس</span></em></a>
 <a class="dash"><b>💸 المصروفات</b><span>زي ما هي في الصف الأول. المعتمد من الصناديق بيتسجل فيها لوحده</span><em>مفيش حاجة بتتكتب مرتين</em></a>
</div>`;

// ---------------------------------------------------------------- 2. sub-boxes
const AH = [
  ['٢٧ ديسمبر', 'بنزين ومواصلات توصيل طلبات', 'مواصلات', 1, 320, 'wait', 'ص-٠٠١٣٠'],
  ['٢٦ ديسمبر', 'كراتين وشريط لاصق', 'تغليف', 2, 550, 'wait', 'ص-٠٠١٢٩'],
  ['٢٤ ديسمبر', 'غدا للفريق', 'ضيافة', 1, 350, 'rej', 'ص-٠٠١٢٥'],
  ['٢٢ ديسمبر', 'شحن طرد لأسوان (طلب POD-1270)', 'شحن', 2, 1180, 'ok', 'ص-٠٠١٢١'],
  ['٢٠ ديسمبر', 'حبر طابعة المكتب', 'أجهزة وصيانة', 1, 900, 'ok', 'ص-٠٠١١٧'],
  ['١٨ ديسمبر', 'مواصلات مشاوير مطبعة النور', 'مواصلات', 1, 400, 'ok', 'ص-٠٠١١٢'],
  ['١٢ ديسمبر', 'أكياس هدايا وورق تغليف', 'تغليف', 3, 2000, 'ok', 'ص-٠٠٠٩٣'],
  ['٥ ديسمبر', 'تصليح موتوسيكل التوصيل', 'أجهزة وصيانة', 2, 1000, 'ok', 'ص-٠٠٠٤١'],
];
const C2 = [['اليوم'], ['اتصرف في إيه'], ['البند'], ['الصور'], ['المبلغ', 'n'], ['الحالة', 'n']];
const subboxes = () => `${head(1, 'الإدارة بتدّي أي حد من الفريق تختاره صندوق فيه مبلغ. بيصرف من غير ما يستأذن، وبيسجّل كل مصروف بصورة إيصاله، والإدارة بتعتمد أو ترفض بعدها.')}
<div class="ac-rule"><span>ⓘ</span><span>أي مصروف لوحده <b>فوق ٥٬٠٠٠ ج.م.</b> لازم موافقة الإدارة <b>قبل</b> ما يتدفع (من الصندوق أو الخزنة أو البنك).</span><a class="ac-link">غيّر الحد</a><span style="margin-inline-start:auto"></span><button class="btn btn-sm btn-dark" style="min-height:40px">+ صندوق جديد</button></div>
<div class="na-card">
 <h2 class="na-h2">الصناديق</h2>
 ${table([['الشخص'], ['اتسلّم', 'n'], ['اتصرف', 'n'], ['فاضل معاه', 'n'], ['مستني مراجعة', 'n'], ['اتعتمد ولسه متزوّدش', 'n'], ['', 'n']], [
   tr([`<b>منى سمير</b><small>الحسابات · من ١ ديسمبر</small>`, egp(10000), egp(6750), egp(3250), `${egp(1450)} <small>٣ مصروفات</small>`, egp(2300), '<button class="btn btn-sm">افتح</button>'], '', [[], ['', 'n'], ['', 'n'], ['', 'n'], ['', 'n'], ['', 'n'], ['', 'n']]),
   tr([`<b>أحمد فوزي</b><small>التوصيل والمشتريات · من ١ ديسمبر</small>`, egp(8000), egp(6700), `<b style="color:#8a5a00">${egp(1300)}</b><small>${tag('قرب يخلص', 'amber')}</small>`, `${egp(870)} <small>مصروفين</small><small>${tag('+ طلب قبل الدفع: ٥٬٨٠٠', 'amber')}</small>`, egp(2480), '<button class="btn btn-sm btn-dark">مفتوح ↓</button>'], 'on', [[], ['', 'n'], ['', 'n'], ['', 'n'], ['', 'n'], ['', 'n'], ['', 'n']]),
   tr([`<b>كريم عادل</b><small>التشغيل · من ٨ ديسمبر</small>`, egp(3000), egp(1550), egp(1450), `${egp(440)} <small>مصروف واحد</small>`, egp(1110), '<button class="btn btn-sm">افتح</button>'], '', [[], ['', 'n'], ['', 'n'], ['', 'n'], ['', 'n'], ['', 'n'], ['', 'n']]),
 ], ['المجموع', egp(21000), egp(15000), egp(6000), egp(2760), egp(5890), ''])}
</div>
<div class="na-card">
 <div class="ac-boxhead"><h2>صندوق أحمد فوزي ${tag('التوصيل والمشتريات', 'blue')}</h2><div class="ac-acts"><button class="btn btn-sm">كشف الصندوق (PDF)</button><button class="btn btn-sm">اقفل الصندوق</button></div></div>
 <div class="ac-mini">
  <div><b>${egp(8000)}</b><span>اتسلّم: ٥٬٠٠٠ يوم ١ ديسمبر + تزويد ٣٬٠٠٠ يوم ١٦</span></div>
  <div><b>${egp(6700)}</b><span>اتصرف (٨ مصروفات)</span></div>
  <div class="warn"><b>${egp(1300)}</b><span>فاضل معاه دلوقتي</span></div>
  <div class="warn"><b>${egp(870)}</b><span>مستني مراجعتك (٢)</span></div>
  <div class="bad"><b>${egp(350)}</b><span>عليه: مصروف اترفض، هيتخصم من مرتب ديسمبر</span></div>
 </div>
 <div class="ac-req">
  <div class="ac-head" style="margin-bottom:6px"><h3 style="margin:0;font-size:16px">✋ طلب قبل الدفع: ${egp(5800)} ${tag('فوق حد الـ ٥٬٠٠٠', 'amber')}</h3><span class="muted small">٢٨ ديسمبر · عرض سعر المورد ${ph(1)}</span></div>
  <p class="small" style="margin:0 0 8px">رول فينيل حراري من المورد (٥٠ متر). الصندوق فيه <b>١٬٣٠٠ ج.م.</b> بس، فاختار هيتدفع إزاي:</p>
  <div class="ac-choice">
   <label class="on"><i></i><span><b>ادفع من الخزنة الرئيسية</b><small>الـ ٥٬٨٠٠ بتطلع من الخزنة على طول، والصندوق يفضل زي ما هو. الإيصال: «من: صندوق أحمد فوزي · اتدفع من الخزنة الرئيسية».</small></span></label>
   <label><i></i><span><b>زوّد الصندوق الأول</b><small>بيتحول ٤٬٥٠٠ ج.م. من الخزنة للصندوق (إيصال تزويد)، وبعدين يدفع الـ ٥٬٨٠٠ منه. الإيصال: «من: صندوق أحمد فوزي».</small></span></label>
  </div>
  <div class="ac-acts" style="margin-top:10px"><button class="btn btn-sm ok-btn" style="min-height:40px">✓ وافق</button><button class="btn btn-sm no-btn" style="min-height:40px">✗ ارفض</button></div>
 </div>
 <div class="ac-refill"><button class="btn btn-primary">زوّد الصندوق بـ ${egp(2480)}</button><span>ده اللي اتعتمد من آخر تزويد (١٦ ديسمبر). هيبقى معاه ٣٬٧٨٠ ج.م. · من الخزنة الرئيسية · بيطلعله إيصال صرف لوحده.</span></div>
 <div class="ac-head">${chips(['الكل <small>٨</small>', 'مستني <small>٢</small>', 'اتعتمد <small>٥</small>', 'اترفض <small>١</small>'])}<span class="muted small">الصور بيشوفها الإدارة وفريق الحسابات بس · دوس على الصورة تكبر</span></div>
 ${table(C2, AH.map(([d, w, c, k, a, s, r]) => tr([
   `${d}<small>${r}</small>`, `<b>${w}</b>${s === 'rej' ? '<small style="color:#9b1c12">اترفض ٢٥ ديسمبر: «مش مصروف شغل» · هيتخصم من مرتبه</small>' : ''}`, tag(c), ph(k), `<b>${egp(a)}</b>`,
   s === 'wait' ? '<div class="ac-row-acts"><button class="btn btn-sm ok-btn">✓ اعتمد</button><button class="btn btn-sm no-btn">✗ ارفض</button></div>' : s === 'rej' ? tag('اترفض ✗', 'red') : tag('اتعتمد ✓', 'green'),
 ], s === 'wait' ? 'on' : s === 'rej' ? 'rej' : '', C2)), ['', 'المجموع: اتعتمد ٥٬٤٨٠ · مستني ٨٧٠ · اترفض ٣٥٠', '', '', egp(6700), ''])}
 <p class="na-note" style="margin-top:12px">لما ترفض مصروف بتكتب السبب، والمبلغ بيبقى على الشخص ويتخصم من مرتبه لوحده (بيظهر في «المرتبات» وفي قسيمته). الخزنة الرئيسية والبنك فاضلين مع الإدارة بنفس القاعدة: فوق ٥٬٠٠٠ ج.م. موافقة قبل الدفع.</p>
</div>`;

// phone: the staff member adds an expense to his own box
const subboxPhone = () => `<div class="ac-phone"><p class="ac-proto">صورة مقترحة للموافقة · الأرقام كلها أمثلة</p>
<p class="fin-lead" style="font-size:14px">ده اللي أحمد فوزي بيشوفه على موبايله (حسابه في لوحة التحكم).</p>
<div class="na-nums" style="margin-bottom:12px">
 ${num(egp(1300), 'معاك في الصندوق', '', 'warn')}
 ${num(egp(870), 'مستني الإدارة', 'مصروفين')}
</div>
<p class="na-note bad" style="margin-bottom:12px;font-size:13.5px">عليك ٣٥٠ ج.م. لأن «غدا للفريق» اترفض (مش مصروف شغل)، وهيتخصم من مرتب ديسمبر.</p>
<div class="na-card" style="display:grid;gap:12px">
 <h2 class="na-h2" style="margin:0">مصروف جديد</h2>
 <label class="ac-f">المبلغ<span class="ac-in focus">٤٥٠<span class="u">ج.م.</span></span></label>
 <label class="ac-f">اتصرف في إيه؟<span class="ac-in area">تاكسي لمطبعة النور واستلام كروت طلب ${L('POD-1291')}</span></label>
 <div class="ac-f">البند
  <div class="na-chips">${['مواصلات', 'شحن', 'تغليف', 'أجهزة وصيانة', 'ضيافة', 'أخرى'].map((x, i) => `<button class="na-chip${i === 0 ? ' on' : ''}">${x}</button>`).join('')}</div></div>
 <div class="ac-f">صورة الإيصال <span class="hint">لازم صورة واحدة على الأقل، ولحد ٥ صور</span>
  <div style="display:flex;gap:8px;align-items:center"><i class="ph" style="width:56px;height:70px"></i><span class="ac-cam" style="flex:1">📷 صوّر كمان</span></div></div>
 <p class="muted small" style="margin:0">أي مصروف لوحده فوق ٥٬٠٠٠ ج.م. بيروح للإدارة توافق الأول، وماتدفعوش قبل الموافقة.</p>
 <button class="btn btn-primary btn-block">سجّل المصروف</button>
</div>
<div class="na-card" style="margin-top:12px">
 <h2 class="na-h2">آخر مصروفاتي</h2>
 <div class="na-list ac-list" style="border:0">
  <div class="na-row" style="padding:10px 0"><i class="ph"></i><div><b>بنزين ومواصلات</b><small>٢٧ ديسمبر · ${egp(320)}</small></div>${tag('مستني', 'amber')}</div>
  <div class="na-row" style="padding:10px 0"><i class="ph"></i><div><b>كراتين وشريط لاصق</b><small>٢٦ ديسمبر · ${egp(550)}</small></div>${tag('مستني', 'amber')}</div>
  <div class="na-row" style="padding:10px 0"><i class="ph"></i><div><b>غدا للفريق</b><small>٢٤ ديسمبر · ${egp(350)}</small></div>${tag('اترفض', 'red')}</div>
  <div class="na-row" style="padding:10px 0"><i class="ph"></i><div><b>شحن طرد لأسوان</b><small>٢٢ ديسمبر · ${egp(1180)}</small></div>${tag('اتعتمد ✓', 'green')}</div>
 </div>
</div></div>`;

// ---------------------------------------------------------------- 3. receipts
const RC = [
  ['س-٠٠٢١٤', '٢٨ ديسمبر', 'in', 'ياسمين علي (عميلة)', `طلب ${L('POD-1291')}`, 1250, 'إنستاباي', 0, 1],
  ['ص-٠٠١٣٢', '٢٨ ديسمبر', 'out', 'سلمى حسن', 'سلفة (تتخصم من مرتب يناير)', 1000, 'الخزنة الرئيسية', 1, 1],
  ['ص-٠٠١٣١', '٢٨ ديسمبر', 'out', 'أحمد فوزي', 'مرتب ديسمبر', 4150, 'الخزنة الرئيسية', 1, 1],
  ['ص-٠٠١٣٠', '٢٧ ديسمبر', 'out', 'أحمد فوزي', 'بنزين ومواصلات توصيل', 320, 'صندوق أحمد فوزي', 1, 1, 'wait'],
  ['ص-٠٠١٢٩', '٢٦ ديسمبر', 'out', 'أحمد فوزي', 'كراتين وشريط لاصق', 550, 'صندوق أحمد فوزي', 2, 1, 'wait'],
  ['س-٠٠٢١٣', '٢٦ ديسمبر', 'in', 'شركة سما للتسويق', 'شيك ٠٠١٢٢٩٠', 10000, 'شيكات تحت التحصيل', 2, 1],
  ['ص-٠٠١٢٨', '٢٦ ديسمبر', 'out', 'مطبعة النور', 'دفعة من حسابها', 4500, 'الخزنة الرئيسية', 2, 1],
  ['ص-٠٠١٢٧', '٢٥ ديسمبر', 'out', 'شريف (شريك)', 'سحب شريك', 5000, 'البنك', 0, 1],
  ['س-٠٠٢١٢', '٢٤ ديسمبر', 'in', 'ورشة الفن للتطريز', 'بيع كرتونة تيشرتات سادة زيادة', 1800, 'الخزنة الرئيسية', 1, 0],
  ['س-٠٠٢١١', '٢٤ ديسمبر', 'in', 'شركة الندى للهدايا', 'شيك ٠٠٤٥١٢٧', 15000, 'شيكات تحت التحصيل', 2, 1],
  ['ص-٠٠١٢١', '٢٢ ديسمبر', 'out', 'شركة النجم للشحن', 'شحن طرد لأسوان · صرفه أحمد فوزي', 1180, 'صندوق أحمد فوزي', 2, 1, 'sel'],
];
const C3 = [['الرقم'], ['اليوم'], ['النوع'], ['مين · عن إيه'], ['المكان'], ['الصور', 'n'], ['المبلغ', 'n'], ['اتعمل', 'n']];
const receipts = () => `${head(2, 'كل حركة فلوس بيطلعلها إيصال برقم مسلسل لوحده: «إيصال استلام نقدية» لما فلوس تدخل و«إيصال صرف نقدية» لما تطلع. وتقدر تكتب إيصال بإيدك لأي حاجة تانية.')}
<div class="na-toolbar">${chips(['الكل', 'استلام', 'صرف', 'بإيدك', 'مستني مراجعة'])}${chips(['الشهر ده', 'الشهر اللي فات', 'من … لـ …'])}<div class="ac-acts" style="margin-inline-start:auto"><button class="btn">⬇ Excel</button><button class="btn btn-dark">+ إيصال بإيدك</button></div></div>
<div class="na-card" style="padding:6px 16px">
${table(C3, RC.map(([no, d, io, who, what, a, place, k, auto, st]) => tr([
  `<b>${no}</b>`, d, io === 'in' ? tag('استلام ↓', 'green') : tag('صرف ↑', 'red'), `<b>${who}</b><small>${what}${st === 'wait' ? ' · ' + tag('مستني مراجعة', 'amber') : ''}</small>`, place, k ? ph(Math.min(k, 2), /شيك/.test(what) ? 'chq' : '') : '<span class="muted">—</span>', `<b class="${io === 'in' ? 'fin-in-amt' : 'fin-out-amt'}">${io === 'in' ? '+' : '−'} ${n(a)} ج.م.</b>`, auto ? '<span class="muted small">لوحده</span>' : tag('بإيدك', 'blue'),
], st === 'sel' ? 'on' : '', C3)))}
</div>
<div class="ac-grid2">
 <div>
  <div class="voucher">
   <div class="vb"><b>إبداع</b><span>${L('ebda3.me')}</span></div>
   <div class="vh"><b class="t">إيصال صرف نقدية</b><span>رقم <b>ص-٠٠١٢١</b> · ٢٢ ديسمبر ٢٠٢٦</span></div>
   <div>صرفنا لـ: <b>شركة النجم للشحن</b></div>
   <div>مبلغ: <span class="amt">١٬١٨٠ ج.م.</span> (ألف ومية وتمانين جنيه بس)</div>
   <div>عن: شحن طرد لأسوان، طلب ${L('POD-1270')} · البند: شحن</div>
   <div>من: <b>صندوق أحمد فوزي</b> · طريقة الدفع: كاش</div>
   <div style="margin-top:6px">${ph(2)} <span class="muted small">إيصال الشحن · البوليصة</span></div>
   <div class="sig"><span>المستلم<br>&nbsp;</span><span>صرف<br>أحمد فوزي</span><span>اعتمد: الإدارة<br>٢٣ ديسمبر</span></div>
  </div>
  <p class="muted small">ده الإيصال زي ما بيطلع مطبوع أو PDF. «إيصال استلام نقدية» بنفس الشكل بالظبط. ولو مصروف فوق ٥٬٠٠٠ الإدارة دفعته من الخزنة، بيتكتب: «من: صندوق أحمد فوزي · اتدفع من الخزنة الرئيسية».</p>
 </div>
 <div class="na-card">
  <div class="ac-head"><h2 class="na-h2">ص-٠٠١٢١ · صندوق أحمد فوزي ${tag('اتعتمد ✓', 'green')}</h2><div class="ac-acts"><button class="btn btn-sm">🖨 اطبع</button><button class="btn btn-sm">PDF</button><button class="btn btn-sm btn-whatsapp">واتساب</button></div></div>
  <p class="small muted" style="margin:0 0 8px">اتعمل لوحده لما أحمد سجّل المصروف من موبايله، واتحسب مصروف لما الإدارة اعتمدته (٢٣ ديسمبر).</p>
  <div class="ac-sec" style="border:0;margin-top:0;padding-top:0"><h3>الصور (٢ من ٥) <small>بيشوفها الإدارة وفريق الحسابات بس</small></h3>
   <div style="display:flex;gap:10px;flex-wrap:wrap"><div><i class="ph big"></i><span class="ph-cap">إيصال الشحن</span></div><div><i class="ph big"></i><span class="ph-cap">البوليصة</span></div><span class="ph-add">+ صورة<br><small class="muted">شيك، إيصال، فاتورة</small></span></div></div>
  <div class="ac-sec"><h3>القيد اللي اتعمل لوحده <small>(للمحاسب)</small></h3>
   <table class="entry"><thead><tr><th>الحساب</th><th class="n">مدين</th><th class="n">دائن</th></tr></thead><tbody>
   <tr><td>مصروفات: شحن</td><td class="n">١٬١٨٠</td><td class="n"></td></tr>
   <tr><td>صندوق أحمد فوزي</td><td class="n"></td><td class="n">١٬١٨٠</td></tr></tbody></table></div>
 </div>
</div>`;

// ---------------------------------------------------------------- 4. cheques
const CQ = [
  ['٠٠٤٥١٢٧', 'شركة الندى للهدايا', 'البنك الأهلي', 15000, '٣٠ ديسمبر ٢٠٢٦', tag('بعد يومين ⏰', 'amber'), tag('في إيدنا', 'amber'), '<button class="btn btn-sm btn-dark">اتودع</button>', 'on'],
  ['٠٠٨٣٣٠٢', 'مدرسة المستقبل', 'بنك مصر', 8000, '١٠ يناير ٢٠٢٧', tag('بتاريخ مؤجل', 'blue'), tag('في إيدنا', 'amber'), '<button class="btn btn-sm">اتودع</button>'],
  ['٠٠١٢٢٩٠', 'شركة سما للتسويق', 'بنك القاهرة', 10000, '٢٦ ديسمبر ٢٠٢٦', '', `${tag('اتودع ٢٦ ديسمبر', 'blue')}`, '<div class="ac-row-acts"><button class="btn btn-sm ok-btn">✓ اتصرف</button><button class="btn btn-sm no-btn">✗ رجع</button></div>'],
  ['٠٠٤٥٠٩٨', 'شركة الندى للهدايا', 'البنك الأهلي', 6000, '٢٠ ديسمبر ٢٠٢٦', '', tag('اتصرف ✓ ٢٢ ديسمبر', 'green'), ''],
  ['٠٠٦٧٧١٤', 'مكتب رواد', 'بنك القاهرة', 4000, '٢٢ ديسمبر ٢٠٢٦', '<small style="color:#9b1c12">رجع على حسابهم: عليهم ٤٬٠٠٠</small>', tag('مرتجع ✗ ٢٤ ديسمبر', 'red'), '<button class="btn btn-sm">كلّمهم</button>', 'rej'],
];
const C4 = [['رقم الشيك'], ['من'], ['المبلغ', 'n'], ['ميعاد الصرف'], ['الحالة'], ['الصور'], ['', 'n']];
const C4b = [['رقم الشيك'], ['لمين'], ['المبلغ', 'n'], ['ميعاد الصرف'], ['الحالة'], ['', 'n']];
const cheques = () => `${head(3, 'الشيكات اللي استلمناها واللي دفعناها، حتى اللي بتاريخ مؤجل. وقبل ميعاد أي شيك بـ ٣ أيام بيوصلك تنبيه.')}
<p class="na-note" style="margin-bottom:12px">الشيكات بيسجّلها فريق الحسابات (وهو اللي بيغيّر حالتها: اتودع، اتصرف، رجع). الإدارة بتشوف كل حاجة وبيوصلها نفس التنبيهات.</p>
<div class="na-toolbar">${chips(['اللي استلمناها <small>٥</small>', 'اللي دفعناها <small>٣</small>'])}<div class="ac-acts" style="margin-inline-start:auto"><button class="btn">⬇ Excel</button><button class="btn btn-dark">+ شيك جديد</button></div></div>
<div class="na-nums">
 ${num(egp(23000), 'في إيدنا (٢)', 'واحد منهم بتاريخ مؤجل', 'warn')}
 ${num(egp(10000), 'اتودع ومستني يتصرف (١)')}
 ${num(egp(4000), 'مرتجع (١)', 'مكتب رواد', 'bad')}
 ${num(egp(19500), 'دفعناها ولسه متصرفتش (٢)', 'في تبويب «اللي دفعناها»')}
</div>
<p class="na-note warn" style="margin-bottom:8px">⏰ شيك <b>شركة الندى للهدايا ${egp(15000)}</b> ميعاده الأربع ٣٠ ديسمبر (بعد يومين) ولسه في إيدنا: وديه البنك.</p>
<p class="na-note ok" style="margin-bottom:14px">⏰ شيك دفعناه لـ <b>مصنع الأمل للتيشرتات ${egp(12000)}</b> هيتصرف الخميس ٣١ ديسمبر. البنك فيه ٣٨٬٩٤٠ ج.م.: كفاية ✓</p>
<div class="na-card" style="padding:6px 16px">
${table(C4, CQ.map(([no, from, bank, a, due, dueTag, st, act, cls]) => tr([`<b>${no}</b><small>${bank}</small>`, `<b>${from}</b>`, `<b>${egp(a)}</b>`, `${due}${dueTag ? `<small>${dueTag}</small>` : ''}`, st, ph(2, 'chq'), act], cls || '', C4)))}
</div>
<div class="ac-grid2 wide">
 <div class="na-card">
  <div class="ac-head"><h2 class="na-h2">شيك ٠٠٤٥١٢٧ · شركة الندى للهدايا</h2><div class="ac-acts"><button class="btn btn-sm btn-dark">اتودع في البنك</button><button class="btn btn-sm">🖨 اطبع</button></div></div>
  <div class="ac-flow">${tag('في إيدنا · ٢٤ ديسمبر', 'amber cur')}<span class="arrow">←</span>${tag('اتودع في البنك', 'off')}<span class="arrow">←</span>${tag('اتصرف ✓', 'off')}<span class="muted small">أو</span>${tag('مرتجع ✗', 'off')}</div>
  <div class="ac-grid2" style="margin:0">
   <div><div class="cheque"><div class="l1"><span>البنك الأهلي</span><span>${L('30/12/2026')}</span></div><div class="amtbox">${L('15,000 EGP')}</div><div class="line" style="margin-inline-end:120px">ادفعوا لأمر: إبداع</div><div class="line">مبلغ: خمستاشر ألف جنيه فقط لا غير</div><div class="sgn">N. Hassan</div><div class="mic">⑈004512⑈ 0030⑆ 1104</div></div><div class="ac-cap">وش الشيك</div></div>
   <div><div class="cheque back"><div class="stamp">للإيداع في حساب<br>إبداع فقط</div><div class="line" style="margin-top:86px">التظهير</div></div><div class="ac-cap">ضهر الشيك</div></div>
  </div>
 </div>
 <div class="na-card">
  <h2 class="na-h2">التفاصيل</h2>
  <table class="ac-st">
   <tr><td>المبلغ</td><td><b>${egp(15000)}</b></td></tr>
   <tr><td>عن</td><td>طلبات الشركة لشهر ديسمبر</td></tr>
   <tr><td>استلمناه</td><td>٢٤ ديسمبر · منى سمير</td></tr>
   <tr><td>ميعاد الصرف</td><td>الأربع ٣٠ ديسمبر ٢٠٢٦</td></tr>
   <tr><td>التنبيه</td><td>اتبعت ٢٧ ديسمبر ✓</td></tr>
   <tr><td>الإيصال</td><td><span class="ac-link">س-٠٠٢١١</span> (اتعمل لوحده)</td></tr>
  </table>
  <p class="muted small" style="margin:10px 0 0">لو رجع: الفلوس بترجع على حساب الشركة لوحدها، ويطلعلك تنبيه تكلّمهم.</p>
 </div>
</div>
<div class="na-card">
 <div class="ac-head"><h2 class="na-h2">تبويب «اللي دفعناها»<small>من دفتر شيكات البنك</small></h2>${chips(['اللي استلمناها', 'اللي دفعناها'], 1)}</div>
 ${table(C4b, [
   tr(['<b>٠٠٠٢١٤</b>', '<b>مصنع الأمل للتيشرتات</b><small>مورد تيشرتات سادة</small>', `<b>${egp(12000)}</b>`, `٣١ ديسمبر ٢٠٢٦<small>${tag('بعد ٣ أيام ⏰', 'amber')}</small>`, tag('اتصدر', 'amber'), '<button class="btn btn-sm ok-btn">✓ اتصرف</button>'], '', C4b),
   tr(['<b>٠٠٠٢١٥</b>', '<b>مطبعة النور</b><small>المطابع والورش</small>', `<b>${egp(7500)}</b>`, `١٥ يناير ٢٠٢٧<small>${tag('بتاريخ مؤجل', 'blue')}</small>`, tag('اتصدر', 'amber'), '<button class="btn btn-sm ok-btn">✓ اتصرف</button>'], '', C4b),
   tr(['<b>٠٠٠٢١١</b>', '<b>مصنع الأمل للتيشرتات</b><small>مورد تيشرتات سادة</small>', `<b>${egp(5000)}</b>`, '١٠ ديسمبر ٢٠٢٦', tag('اتصرف ✓ ١٠ ديسمبر', 'green'), ''], '', C4b),
 ])}
</div>`;

// ---------------------------------------------------------------- 5. salaries
const PAY = [
  ['كريم عادل', 'التشغيل', 'شهري', '', 6000, 500, 1000, 0, 'فودافون كاش', true, 'سلفة ٣٬٠٠٠ على ٣ شهور: ١٬٠٠٠ الشهر ده'],
  ['منى سمير', 'الحسابات', 'شهري', '', 8000, 0, 0, 0, 'البنك', true],
  ['أحمد فوزي', 'التوصيل والمشتريات', 'شهري', '', 5000, 0, 500, 350, 'كاش', true, 'سلفة ٥٠٠: كلها الشهر ده'],
  ['هبة ناصر', 'التصميم', 'شهري', '', 7000, 0, 0, 0, 'إنستاباي', true],
  ['سلمى حسن', 'خدمة العملاء', 'شهري', '', 5500, 0, 0, 0, 'إنستاباي', true],
  ['إسلام صبري', 'التصوير والمحتوى', 'شهري', '', 4500, 300, 0, 0, 'فودافون كاش', true],
  ['محمود رجب', 'التشطيب', 'يومية', '٢٥٠ × ٢٤ يوم', 6000, 0, 0, 0, 'كاش', false],
  ['عمر خالد', 'الليزر والـ CNC', 'يومية', '٣٠٠ × ٢٢ يوم', 6600, 0, 600, 0, 'كاش', false, 'سلفة ٦٠٠: كلها الشهر ده'],
  ['يوسف طارق', 'التطريز', 'بالقطعة', '١٢ × ٣٠٠ قطعة', 3600, 0, 0, 0, 'فودافون كاش', false],
  ['نادية فتحي', 'التغليف', 'بالقطعة', '٣ × ٩٠٠ قطعة', 2700, 0, 0, 0, 'كاش', false],
];
const NOLOGIN = ['محمود رجب', 'عمر خالد', 'يوسف طارق', 'نادية فتحي'];
const C5 = [['الموظف'], ['النوع'], ['الأساسي', 'n'], ['زيادة', 'n'], ['سلفة اتخصمت', 'n'], ['خصومات', 'n'], ['الصافي', 'n'], ['الدفع'], ['القسيمة']];
const dash = (v, s = '−') => (v ? `${s} ${n(v)}` : '<span class="muted">—</span>');
const salaries = () => `${head(4, 'شهري ثابت، أو باليومية، أو بالقطعة. السلف والخصومات بتتخصم لوحدها، ومفيش تأمينات. كل دفعة بيطلعلها إيصال صرف، وكل موظف بيشوف قسيمته في حسابه.')}
<div class="na-toolbar">${chips(['ديسمبر ٢٠٢٦', 'الشهور اللي فاتت ▾'])}<div class="ac-acts" style="margin-inline-start:auto"><button class="btn">+ سلفة</button><button class="btn">+ موظف</button><button class="btn">⬇ Excel</button></div></div>
<div class="na-nums">
 ${num(egp(55700), 'مرتبات ديسمبر', '١٠ موظفين · الأساسي + الزيادة')}
 ${num(egp(2450), 'اتخصم', 'سلف ٢٬١٠٠ · خصومات ٣٥٠')}
 ${num(egp(34950), 'اتدفع (٦)', '', 'good')}
 ${num(egp(18300), 'فاضل يتدفع (٤)', 'اليومية والقطعة', 'warn')}
</div>
<div class="na-card" style="padding:6px 16px 12px">
${table(C5, PAY.map(([nm, job, type, how, base, ex, adv, ded, pay, paid, advWhy]) => {
  const net = base + ex - adv - ded;
  const nol = NOLOGIN.includes(nm);
  return tr([`<b>${nm}</b><small>${job}</small>${nol ? `<small>${tag('من غير حساب', 'amber')}</small>` : ''}`, `${tag(type, type === 'شهري' ? '' : type === 'يومية' ? 'blue' : 'amber')}${how ? `<small>${how}</small>` : ''}`, n(base), dash(ex, '+'), adv ? `− ${n(adv)}<small>${advWhy}</small>` : dash(0), ded ? `− ${n(ded)}<small style="color:#9b1c12">مصروف اترفض من صندوقه</small>` : dash(0), `<b>${egp(net)}</b>`, paid ? `${tag('اتدفع ✓ ٢٨ ديسمبر', 'green')}<small>${pay}</small>` : `<button class="btn btn-sm btn-dark">ادفع</button><small>${pay}</small>`, nol ? '<button class="btn btn-sm btn-whatsapp ac-wa">ابعت القسيمة واتساب (PDF)</button>' : '<small>في حسابه ✓</small><button class="btn btn-sm ac-wa2">واتساب (PDF)</button>'], ded ? 'rej' : '', C5);
}), ['المجموع (١٠)', '', n(54900), '+ ٨٠٠', '− ٢٬١٠٠', '− ٣٥٠', egp(53250), '<button class="btn btn-sm btn-primary">ادفع الـ ٤ الباقيين · ١٨٬٣٠٠</button>', ''], 'ac-pay')}
</div>
<div class="ac-grid2">
 <div class="na-card">
  <h2 class="na-h2">+ سلفة<small>سلمى حسن · ١ يناير هتبدأ تتخصم</small></h2>
  <div class="ac-fgrid two" style="margin-bottom:10px"><label class="ac-f">المبلغ<span class="ac-in">١٬٠٠٠<span class="u">ج.م.</span></span></label><label class="ac-f">من<span class="ac-in">الخزنة الرئيسية</span></label></div>
  <div class="ac-choice">
   <label class="on"><i></i><span><b>كلها من المرتب الجاي</b><small>يناير: − ١٬٠٠٠</small></span></label>
   <label><i></i><span><b>على كام شهر</b> <span class="ac-in" style="display:inline-flex;min-height:36px;padding:0 10px;margin:0 4px">٣</span> شهور<small>يناير وفبراير ومارس: − ٣٣٤ ، − ٣٣٣ ، − ٣٣٣</small></span></label>
  </div>
 </div>
 <div style="display:grid;gap:12px">
  <p class="na-note warn">المرتبات للإدارة بس: فريق الحسابات مش بيشوف الصفحة دي ولا قسيمة حد. في التقارير بيظهر إجمالي المرتبات بس.</p>
  <p class="na-note">القسيمة: اللي ليه حساب في لوحة التحكم بيشوفها في «مرتبي». اللي «من غير حساب» بتوصله PDF على الواتساب من الزرار.</p>
  <p class="na-note">الأساسي لليومية والقطعة من الأيام أو القطع اللي اتسجلت في الشهر. المصروف اللي اترفض من صندوق فرعي بييجي هنا خصم لوحده.</p>
 </div>
</div>`;

// phone: the payslip in the employee's own account
const slipPhone = () => `<div class="ac-phone"><p class="ac-proto">صورة مقترحة للموافقة · الأرقام كلها أمثلة</p>
<p class="fin-lead" style="font-size:14px">ده اللي أحمد فوزي بيشوفه في حسابه: قسيمته هو بس.</p>
${chips(['ديسمبر ٢٠٢٦', 'الشهور اللي فاتت ▾'])}
<div class="na-card" style="margin-top:12px">
 <div class="ac-head" style="margin-bottom:4px"><h2 class="na-h2">قسيمة مرتب ديسمبر</h2>${tag('اتدفع ✓', 'green')}</div>
 <p class="muted small" style="margin:0 0 6px">أحمد فوزي · التوصيل والمشتريات · شهري</p>
 <table class="ac-st ac-slip">
  <tr><td>المرتب الأساسي</td><td>${egp(5000)}</td></tr>
  <tr><td>زيادة</td><td>—</td></tr>
  <tr><td>سلفة اتخصمت<br><small class="muted">سلفة ٥٠٠ يوم ٨ ديسمبر</small></td><td class="neg">− ٥٠٠</td></tr>
  <tr><td>خصم: مصروف اترفض<br><small class="muted">«غدا للفريق» ٢٤ ديسمبر: مش مصروف شغل</small></td><td class="neg">− ٣٥٠</td></tr>
  <tr class="big"><td>الصافي</td><td>${egp(4150)}</td></tr>
 </table>
 <p class="small" style="margin:12px 0 0">اتدفع كاش يوم الإتنين ٢٨ ديسمبر · إيصال <b>ص-٠٠١٣١</b></p>
 <p class="na-note ok" style="margin:10px 0 0;font-size:13.5px">مفيش سلف عليك دلوقتي ✓</p>
 <button class="btn btn-block" style="margin-top:12px">⬇ نزّل القسيمة PDF</button>
</div>
<p class="muted small">القسايم اللي فاتت بتفضل هنا. محدش من الفريق بيشوف قسيمة حد تاني؛ الإدارة بس اللي بتشوف الكل.</p></div>`;

// ---------------------------------------------------------------- 6. partners and fixed assets
const partner = (nm, ch, wd, wdDay, bal) => `<div class="na-card ac-partner">
 <div class="top"><span class="av">${ch}</span><div><b>${nm}</b><small class="muted" style="display:block">شريك · ٥٠٪</small></div><span style="margin-inline-start:auto" class="ac-acts"><button class="btn btn-sm">+ سحب</button><button class="btn btn-sm">+ رأس مال</button></span></div>
 <table class="ac-st">
  <tr><td>رأس المال (يوم البداية ١ ديسمبر)</td><td>${n(84000)}</td></tr>
  <tr><td>سحب منه <small class="muted">(${wdDay})</small></td><td class="neg">${neg(wd)}</td></tr>
  <tr class="g"><td>نصيبه من مكسب ديسمبر (٥٠٪ من ٢١٬٠٠٠)</td><td>+ ${n(10500)}</td></tr>
  <tr class="big"><td>رصيده النهارده</td><td>${egp(bal)}</td></tr>
 </table>
</div>`;
const FA = [['ماكينة طباعة DTF', 'نوفمبر ٢٠٢٦', 60000, '٥ سنين', 1000, 2000], ['مكبس حراري', 'نوفمبر ٢٠٢٦', 18000, '٣ سنين', 500, 1000], ['لابتوب وطابعة المكتب', 'نوفمبر ٢٠٢٦', 24000, '٤ سنين', 500, 1000]];
const C6 = [['الأصل'], ['اتشرى'], ['تمنه', 'n'], ['عمره'], ['بيتحسب كل شهر', 'n'], ['اتحسب لحد دلوقتي', 'n'], ['قيمته النهارده', 'n']];
const partners = () => `${head(5, 'عزت وشريف كل واحد لوحده: رأس ماله، اللي سحبه، ونصيبه من المكسب (٥٠ / ٥٠). وتحت: الماكينات والأجهزة، وكل واحدة بتتوزع على عمرها.')}
<p class="na-note warn" style="margin-bottom:14px">الصفحة دي للإدارة بس.</p>
<div class="ac-grid2">${partner('عزت', 'ع', 3000, '١٠ ديسمبر', 91500)}${partner('شريف', 'ش', 5000, '٢٥ ديسمبر', 89500)}</div>
<p class="muted small" style="margin:-4px 0 14px">مجموع الرصيدين ١٨١٬٠٠٠ ج.م. = «حق الشركاء» في الميزانية. كل سحب بيطلعله إيصال صرف لوحده. نصيب المكسب بيتحسب لوحده آخر كل شهر.</p>
<div class="na-card">
 <div class="ac-head"><h2 class="na-h2">الماكينات والأجهزة<small>الأصول الثابتة · بتظهر في الميزانية بقيمتها النهارده</small></h2><button class="btn btn-sm btn-dark" style="min-height:40px">+ أصل جديد</button></div>
 ${table(C6, FA.map(([nm, d, c, life, m, acc]) => tr([`<b>${nm}</b>`, d, n(c), life, n(m), `(${n(acc)})`, `<b>${n(c - acc)}</b>`], '', C6)), ['المجموع', '', n(102000), '', egp(2000), `(${n(4000)})`, egp(98000)])}
 <p class="na-note" style="margin-top:12px">مثال: الماكينة بـ ٦٠٬٠٠٠ على ٥ سنين = ١٬٠٠٠ ج.م. كل شهر. آخر كل شهر بيتسجل لوحده ${egp(2000)} في بند «إهلاك الماكينات والأجهزة»، فمكسب كل شهر يبان طبيعي. لما تسجّل فاتورة شرا ماكينة، بتختار «أصل» وتكتب عمرها.</p>
</div>`;

// ---------------------------------------------------------------- 7. reports
const reports = () => `${head(6, 'التقارير الأربعة بتتعمل لوحدها من اللي الفريق بيسجّله. وأي سطر بيفتح: الرقم ← الحركات ← الإيصال وصوره.')}
<div class="na-toolbar">${chips(['قائمة الدخل', 'الميزانية', 'دفتر الأستاذ', 'ميزان المراجعة'])}<div class="ac-acts" style="margin-inline-start:auto"><button class="btn">🖨 اطبع / PDF</button><button class="btn btn-dark">⬇ Excel للمحاسب</button></div></div>
<div class="na-toolbar">${chips(['الشهر ده', 'الشهر اللي فات', 'السنة دي', 'من … لـ …'], 0)}<span class="muted small">(هنا قائمة الدخل والميزانية جنب بعض عشان الصورة بس؛ كل تقرير في تبويبه. السطر اللي تحته خط بيفتح.)</span></div>
<div class="ac-grid2">
 <div class="na-card">
  <h2 class="na-h2">قائمة الدخل<small>من ١ لـ ٢٨ ديسمبر ٢٠٢٦ · بالجنيه</small></h2>
  <table class="ac-st">
   <tr><td class="lnk">المبيعات</td><td>${n(200000)}</td></tr>
   <tr class="h"><td>تكلفة المبيعات</td><td></td></tr>
   <tr><td class="in lnk">خامات اتستخدمت</td><td class="neg">${neg(45000)}</td></tr>
   <tr><td class="in lnk">المطابع والورش</td><td class="neg">${neg(35000)}</td></tr>
   <tr class="t"><td>مجمل الربح</td><td>${n(120000)}</td></tr>
   <tr class="h"><td>المصروفات</td><td></td></tr>
   ${[['مرتبات', 55700], ['إيجار', 12000], ['إعلانات', 9500, 1], ['شحن', 8000], ['كهربا ومية ونت', 3500], ['تغليف', 2400], ['مصاريف بنك ودفع', 2300], ['إهلاك الماكينات والأجهزة', 2000], ['مواصلات', 1450], ['أجهزة وصيانة', 1200], ['ضيافة', 650], ['أخرى', 300]].map(([a, v, s]) => `<tr${s ? ' style="background:#fff8e6"' : ''}><td class="in lnk">${a}</td><td class="neg">${neg(v)}</td></tr>`).join('')}
   <tr class="t"><td>مجموع المصروفات</td><td class="neg">${neg(99000)}</td></tr>
   <tr class="big g"><td>صافي المكسب</td><td>${n(21000)}</td></tr>
   <tr><td class="in">نصيب عزت (٥٠٪)</td><td>${n(10500)}</td></tr>
   <tr><td class="in">نصيب شريف (٥٠٪)</td><td>${n(10500)}</td></tr>
  </table>
 </div>
 <div>
 <div class="na-card">
  <h2 class="na-h2">الميزانية<small>يوم ٢٨ ديسمبر ٢٠٢٦ · بالجنيه</small></h2>
  <table class="ac-st">
   <tr class="h"><td>اللي عندنا</td><td></td></tr>
   <tr><td class="in lnk">الفلوس: الخزنة والبنك والمحافظ والصناديق الفرعية</td><td>${n(72540)}</td></tr>
   <tr><td class="in lnk">شيكات تحت التحصيل</td><td>${n(33000)}</td></tr>
   <tr><td class="in lnk">لينا عند عملاء وشركات</td><td>${n(6000)}</td></tr>
   <tr><td class="in lnk">سلف على الموظفين</td><td>${n(3000)}</td></tr>
   <tr><td class="in lnk">مصروفات صناديق مستنية المراجعة</td><td>${n(2760)}</td></tr>
   <tr><td class="in lnk">الخامات في المخزن</td><td>${n(18000)}</td></tr>
   <tr><td class="in lnk">الماكينات والأجهزة (١٠٢٬٠٠٠ ناقص إهلاك ٤٬٠٠٠)</td><td>${n(98000)}</td></tr>
   <tr class="t"><td>المجموع</td><td>${n(233300)}</td></tr>
   <tr class="h"><td>اللي علينا</td><td></td></tr>
   <tr><td class="in lnk">للموردين والمطابع والورش</td><td>${n(14500)}</td></tr>
   <tr><td class="in lnk">شيكات دفعناها ولسه متصرفتش</td><td>${n(19500)}</td></tr>
   <tr><td class="in lnk">مرتبات ديسمبر لسه متدفعتش</td><td>${n(18300)}</td></tr>
   <tr class="t"><td>المجموع</td><td>${n(52300)}</td></tr>
   <tr class="h"><td>حق الشركاء</td><td></td></tr>
   <tr><td class="in lnk">عزت</td><td>${n(91500)}</td></tr>
   <tr><td class="in lnk">شريف</td><td>${n(89500)}</td></tr>
   <tr class="big"><td>اللي علينا + حق الشركاء</td><td>${n(233300)} ✓</td></tr>
  </table>
 </div>
 <div class="na-card">
  <h2 class="na-h2">لما تدوس على «إعلانات ٩٬٥٠٠»</h2>
  <div class="ac-drill" style="margin-bottom:8px"><span class="s">قائمة الدخل</span><span class="arrow">←</span><span class="s">إعلانات</span><span class="arrow">←</span><span class="s">٤ حركات</span><span class="arrow">←</span><span class="s">الإيصال وصوره</span></div>
  <table class="entry"><tbody>
   <tr><td>٣ ديسمبر · إعلان إنستجرام</td><td><span class="ac-link">ص-٠٠٠١٨</span></td><td class="n">٣٬٨٠٠</td></tr>
   <tr><td>٥ ديسمبر · إعلان فيسبوك</td><td><span class="ac-link">ص-٠٠٠٢٦</span></td><td class="n">٣٬٢٠٠</td></tr>
   <tr><td>٩ ديسمبر · إعلان تيك توك</td><td><span class="ac-link">ص-٠٠٠٥٢</span></td><td class="n">١٬٥٠٠</td></tr>
   <tr><td>١١ ديسمبر · مؤثرين (سارة ومينا)</td><td><span class="ac-link">ص-٠٠٠٧٧</span></td><td class="n">١٬٠٠٠</td></tr>
  </tbody></table>
 </div>
 </div>
</div>
<p class="ac-balance">✓ ميزان المراجعة متوازن: المدين = الدائن = ٤٢٤٬٣٠٠ ج.م. · دفتر الأستاذ فيه كل حساب بحركاته ورصيده · ملف Excel فيه التقارير الأربعة في ٤ صفحات</p>`;

// ---------------------------------------------------------------- 8. setup
const inp = (label, v, hint = '', ro = false) => `<label class="ac-f">${label}<span class="ac-in${ro ? ' ro' : ''}">${v}<span class="u">ج.م.</span></span>${hint ? `<span class="hint">${hint}</span>` : ''}</label>`;
const setup = () => `${head(7, 'بيتعمل مرة واحدة: أرصدة البداية يوم البدء، وبنود المصروفات، وحد الموافقة. للإدارة بس.')}
<div class="ac-grid2 wide">
 <div class="na-card">
  <div class="ac-head"><h2 class="na-h2">أرصدة البداية<small>اللي كان عندنا واللي علينا يوم ما الدفاتر بدأت. الطلبات اللي قبل اليوم ده مش بتتحسب مبيعات.</small></h2><label class="ac-f" style="font-size:13px">يوم البداية<span class="ac-in" style="min-width:170px">١ ديسمبر ٢٠٢٦ 📅</span></label></div>
  <div class="ac-sec" style="border:0;margin:0;padding:0"><h3>الفلوس <small>كل مكان من «الخزنة والبنوك»</small></h3>
   <div class="ac-fgrid">${inp('الخزنة الرئيسية', '٢٠٬٠٠٠')}${inp('البنك', '٣٥٬٠٠٠')}${inp('فودافون كاش', '٤٬٠٠٠')}${inp('إنستاباي', '٣٬٠٠٠')}</div></div>
  <div class="ac-sec"><h3>الماكينات والأجهزة <small>تمنها، واللي اتحسب منها لحد يوم البداية</small></h3>
   <table class="entry"><thead><tr><th>الأصل</th><th class="n">تمنه</th><th>عمره</th><th class="n">اتحسب لحد يوم البداية</th><th class="n">قيمته يوم البداية</th></tr></thead><tbody>
   <tr><td>ماكينة طباعة DTF</td><td class="n">٦٠٬٠٠٠</td><td>٥ سنين</td><td class="n">(١٬٠٠٠)</td><td class="n">٥٩٬٠٠٠</td></tr>
   <tr><td>مكبس حراري</td><td class="n">١٨٬٠٠٠</td><td>٣ سنين</td><td class="n">(٥٠٠)</td><td class="n">١٧٬٥٠٠</td></tr>
   <tr><td>لابتوب وطابعة المكتب</td><td class="n">٢٤٬٠٠٠</td><td>٤ سنين</td><td class="n">(٥٠٠)</td><td class="n">٢٣٬٥٠٠</td></tr>
   <tr><td><span class="ac-link">+ أصل</span></td><td class="n"><b>١٠٢٬٠٠٠</b></td><td></td><td class="n"><b>(٢٬٠٠٠)</b></td><td class="n"><b>١٠٠٬٠٠٠</b></td></tr></tbody></table></div>
  <div class="ac-sec"><h3>الباقي</h3>
   <div class="ac-fgrid two">${inp('الخامات في المخزن', '١٥٬٠٠٠', 'من آخر جرد في «الخامات والمخزون»', true)}${inp('لينا عند عملاء وشركات', '٣٬٠٠٠', 'شركة الندى للهدايا')}${inp('علينا للموردين والمطابع والورش', '١٢٬٠٠٠', 'مطبعة النور ٧٬٠٠٠ · مصنع الأمل ٥٬٠٠٠')}</div></div>
  <div class="ac-sec"><h3>رأس مال الشركاء <small>٥٠ / ٥٠</small></h3>
   <div class="ac-fgrid two">${inp('عزت', '٨٤٬٠٠٠')}${inp('شريف', '٨٤٬٠٠٠')}</div></div>
  <p class="ac-balance">✓ متوازن: اللي عندنا ١٨٠٬٠٠٠ − اللي علينا ١٢٬٠٠٠ = ١٦٨٬٠٠٠ = رأس مال الشريكين</p>
  <div class="ac-acts" style="justify-content:flex-end;margin-top:12px"><button class="btn">إلغاء</button><button class="btn btn-primary" style="min-height:44px">احفظ أرصدة البداية</button></div>
 </div>
 <div>
  <div class="na-card">
   <h2 class="na-h2">حد الموافقة قبل الدفع</h2>
   ${inp('أي مصروف لوحده فوق', '٥٬٠٠٠', 'على الصناديق الفرعية والخزنة والبنك')}
  </div>
  <div class="na-card">
   <div class="ac-head"><h2 class="na-h2">بنود المصروفات</h2><span class="muted small">✎ غيّر الاسم</span></div>
   <div class="ac-cats">${['إيجار ↻', 'كهربا ومية ونت ↻', 'مرتبات ↻', 'إعلانات', 'شحن', 'تغليف', 'أجهزة وصيانة', 'مصاريف بنك ودفع', 'حكومة', 'مواصلات', 'ضيافة', 'أخرى'].map((x) => `<span class="ac-cat${/↻/.test(x) ? ' rep' : ''}">${x}<i>✎</i></span>`).join('')}<span class="ac-cat add">+ بند جديد</span></div>
   <div class="ac-sec"><h3>بتتكرر كل شهر <small>بتتسجل لوحدها، وإنت بتأكدها</small></h3>
    <table class="entry"><tbody>
     <tr><td>إيجار</td><td>يوم ١</td><td class="n">١٢٬٠٠٠</td></tr>
     <tr><td>كهربا ومية ونت</td><td>يوم ٢٥</td><td class="n">حوالي ٣٬٥٠٠<br><small class="muted">المبلغ بيتأكد كل شهر</small></td></tr>
     <tr><td><span class="ac-link">+ مصروف متكرر</span></td><td></td><td></td></tr>
    </tbody></table></div>
  </div>
 </div>
</div>
<div class="na-card ac-danger">
 <div class="ac-head"><h2 class="na-h2" style="margin:0">⚠ ابدأ الدفاتر من جديد <span class="ac-mgmt">الإدارة بس</span></h2><span class="muted small">بعد التجربة، وقبل الافتتاح: تمسح التجربة وتدخل أرصدة البداية الحقيقية</span></div>
 <div class="ac-grid3" style="margin:8px 0 12px">
  <div class="ac-wipe bad"><h3>أ) الدفاتر الجديدة: بتتمسح</h3><ul><li>الإيصالات</li><li>الشيكات</li><li>الصناديق الفرعية ومصروفاتها</li><li>المرتبات والقسايم والسلف</li><li>حركات الشركاء</li><li>القيود وأرصدة البداية</li></ul></div>
  <div class="ac-wipe bad"><h3>ب) تجربة شاشات الفلوس الموجودة: بتتمسح</h3><ul><li>حركات وجرد الخزنة والبنك والمحافظ</li><li>فواتير ودفعات الموردين والمطابع والورش</li><li>حركات وجرد الخامات والمخزون</li><li>المصروفات اللي اتكتبت في «الحسابات»</li></ul></div>
  <div class="ac-wipe ok"><h3>مش بيتمسح أبدًا ✓</h3><ul><li>الطلبات والعملاء</li><li>المنتجات والتصميمات</li><li>الكوبونات</li><li>الفريق والصلاحيات</li><li>الإعدادات</li></ul></div>
 </div>
 <div class="ac-grid3" style="margin:0;align-items:start">
  <div><span class="ac-f" style="margin-bottom:6px">الدفاتر هتبدأ من</span><span class="ac-in">١ يناير ٢٠٢٧ 📅</span><small class="muted" style="display:block;margin-top:4px">الطلبات اللي قبله مش بتتحسب مبيعات</small></div>
  <ol class="ac-steps" style="margin:0">
   <li><i class="ok">✓</i><span>نسخة احتياطية بتتعمل الأول لوحدها<br><small class="muted">${L('books-backup-2026-12-28.zip')} · تقدر ترجعها من «النسخ الاحتياطي»</small></span></li>
   <li><i>٢</i><span>اكتب <b>«ابدأ من جديد»</b> عشان تأكد</span></li>
  </ol>
  <div><span class="ac-in" style="margin-bottom:8px">ابدأ من جد<span style="border-inline-start:2px solid #171a21;height:20px;margin-inline-start:1px"></span></span><button class="btn btn-red btn-block" disabled style="min-height:44px">ابدأ الدفاتر من جديد</button></div>
 </div>
 <p class="muted small" style="margin:10px 0 0">بيتسجل في «سجل النشاط» باسم اللي عمله ووقته. بعدها «أرصدة البداية» بتتفتح فاضية ليوم البداية الجديد.</p>
</div>`;

module.exports = { home, subboxes, subboxPhone, receipts, cheques, salaries, slipPhone, partners, reports, setup };
