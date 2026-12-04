// The warehouse screens (plan §5; Management's answers of 2 Dec 2026, issue #202), drawn inside the real dashboard for
// his approval (stage 0). Example numbers, the same in every picture. "Today" in the pictures: Wednesday 16 Dec 2026.
//
// Checks (all add up):
//  Classic T-shirt blank (product 1001), main warehouse, on the shelf / reserved:
//   white  S 12/0  M 30/4  L 28/6  XL 15/2  2XL 6/0  → 91 / 12 → 79 available
//   black  S 10/1  M 26/5  L 4/3   XL 12/0  2XL 0/2  → 52 / 11 → 41
//   navy   S 8/0   M 14/2  L 12/0  XL 9/1   2XL 3/0  → 46 / 3  → 43
//   3XL and every red: bought per order. Shelf 189, reserved 26, available 163; at Al Nour 20 (white M 10, L 10). Ours 209.
//  Low (available ≤ warning level 5): black L (1), black 2XL (−2), navy 2XL (3), DTF film (3 rolls ≤ 4), small carton (35 ≤ 50) = 5.
//  To buy: those 5 + 3 bought per order (red M for POD-1326, white 3XL for POD-1327, black hoodie L ×2 for POD-1323) = 8 lines.
//  At workshops: Al Nour 20 T-shirts + Al Fan embroidery 12 polo + Maadi laser 14 acrylic blanks = 46 pieces.
//  Receipt IN-0042 (Al Amal, bill F-0214): black S10 M20 L20 XL10 2XL5 = 65 (bill says 70: 5 short), white M20 L15 = 35 (bill 35 ✓);
//   the bill's navy line (20) has no receipt. 65 + 35 = 100 pieces counted.
//  Hand-over WS-0019 to Al Nour: white M 10 + L 10 = 20. Back WR-0019: good 17, spoiled 2, missing 1 → gap 3 × 95 = 285.
//  Spot count CNT-0008: black L expected 4 (never shown), counted 2 → 2 short × 95 = 190 waits for Management.
const LANGS = { ar: 'ar-EG', en: 'en-US' };
let L = 'ar';
const T = (ar, en) => (L === 'ar' ? ar : en);
const n = (v, d = 0) => Number(v).toLocaleString(LANGS[L], { maximumFractionDigits: d, minimumFractionDigits: d });
const egp = (v, d = 0) => (L === 'ar' ? `${v < 0 ? '−' : ''}${n(Math.abs(v), d)} ج.م.` : `EGP ${v < 0 ? '−' : ''}${n(Math.abs(v), d)}`);
const tg = (t, c = '') => `<span class="tg ${c}">${t}</span>`;
const mg = () => `<span class="mg">${T('الإدارة والحسابات بس', 'Management & Finance only')}</span>`;
const code = (c) => `<bdi class="l">${c}</bdi>`;
const no = (c) => `<span class="note-no">${c}</span>`;
const ord = (c) => `<bdi class="l">${c}</bdi>`;
const day = (d) => T(`${n(d)} ديسمبر`, `${d} Dec`);
const ico = (e, c = '') => `<span class="ico ${c}">${e}</span>`;
const btn = (t, c = '') => `<button type="button" class="btn btn-sm ${c}">${t}</button>`;
const num = (v, label, sub = '', cls = '') => `<div class="wnum ${cls}"><b>${v}</b><span>${label}</span>${sub ? `<small>${sub}</small>` : ''}</div>`;
const proto = () => `<p class="proto">${T('صورة مقترحة للموافقة · الأرقام والأسماء كلها أمثلة', 'A proposed picture for approval · every number and name is an example')}</p>`;
const PARTS = [
  ['home', 'الرئيسية', 'Home'], ['items', 'الأصناف', 'Items'], ['in', 'استلام', 'Receive', '١', '1'], ['out', 'صرف', 'Issue', '١١', '11'],
  ['ws', 'الورش', 'Workshops', '١', '1'], ['count', 'جرد', 'Counts', '٥', '5'], ['buy', 'قائمة الشراء', 'To buy', '٨', '8'], ['qr', 'ملصقات QR', 'QR labels'],
  ['rep', 'التقارير', 'Reports'],
];
const parts = (on) => `<div class="parts">${PARTS.map(([k, a, e, na, ne]) => `<button type="button" class="part${k === on ? ' on' : ''}">${T(a, e)}${na ? ` <span class="n">${T(na, ne)}</span>` : ''}</button>`).join('')}</div>`;
const head = (on, lead) => `${proto()}<p class="lead">${lead}</p>${parts(on)}`;
const table = (cols, rows, foot, cls = 'stack') => `<table class="wt ${cls}"><thead><tr>${cols.map((c) => `<th class="${c[1] || ''}">${c[0]}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr class="${r.cls || ''}">${r.cells.map((c, i) => `<td class="${(cols[i] && cols[i][1]) || ''}" data-l="${cols[i] ? cols[i][0] : ''}">${c}</td>`).join('')}</tr>`).join('')}</tbody>${foot ? `<tfoot><tr>${foot.map((c, i) => `<td class="${(cols[i] && cols[i][1]) || ''}">${c}</td>`).join('')}</tr></tfoot>` : ''}</table>`;
const sz = (list) => list.map(([z, q]) => `${z} ${n(q)}`).join(' · ');
const row = (icon, title, sub, right = '') => `<div class="wrow">${icon}<div><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div>${right}</div>`;

// Names, in both languages.
const NM = {
  keeper: () => T('محمود حسن', 'Mahmoud Hassan'), karim: () => T('كريم عادل', 'Karim Adel'), ahmed: () => T('أحمد فوزي', 'Ahmed Fawzy'), mona: () => T('منى سمير', 'Mona Samir'),
  amal: () => T('مصنع الأمل للتيشرتات', 'Al Amal T-shirt factory'), nile: () => T('شركة النيل للخامات', 'Nile Supplies Co.'), haram: () => T('شركة الهرم للتغليف', 'Al Haram Packaging'), nasig: () => T('شركة النسيج المصري', 'Egyptian Textile Co.'),
  nour: () => T('مطبعة النور', 'Al Nour print shop'), fan: () => T('ورشة الفن للتطريز', 'Al Fan embroidery'), laser: () => T('ورشة ليزر المعادي', 'Maadi laser workshop'),
  tee: () => T('تيشيرت قطن سادة (كلاسيك)', 'Plain cotton T-shirt (classic)'), mug: () => T('مج سيراميك أبيض 11oz', 'White ceramic mug 11oz'), hoodie: () => T('هودي سادة', 'Plain hoodie'), cap: () => T('كاب', 'Cap'),
  film: () => T('فيلم DTF رول ٦٠ سم', 'DTF film roll 60 cm'), ink: () => T('حبر DTF أبيض', 'DTF white ink'), carton: () => T('كرتونة صغيرة ٢٠×٢٠', 'Small carton 20×20'), bag: () => T('كيس هدايا كرافت', 'Kraft gift bag'),
  ready: () => T('مج مطبوع «أحسن أب في الدنيا»', 'Printed mug "Best dad ever"'), polo: () => T('بولو سادة', 'Plain polo'), acr: () => T('أكريليك سادة للميداليات', 'Plain acrylic keychain blanks'),
  white: () => T('أبيض', 'white'), black: () => T('أسود', 'black'), navy: () => T('كحلي', 'navy'), red: () => T('أحمر', 'red'),
};
const KIND = { blank: ['خامة سادة', 'Blank', 'blue'], supply: ['مستلزمات طباعة', 'Printing supply', 'violet'], pack: ['تغليف', 'Packaging', ''], ready: ['جاهز', 'Ready-made', 'green'] };
const kind = (k) => tg(T(KIND[k][0], KIND[k][1]), KIND[k][2]);
const MODE = { stock: ['بنخزّنه', 'We stock it', 'green'], per: ['بيتشترى مع الطلب', 'Bought per order', 'violet'], house: ['الورشة بتوفّره', 'The workshop brings it', 'blue'] };
const mode = (k) => tg(T(MODE[k][0], MODE[k][1]), MODE[k][2]);

// A QR code drawn from a seed (the pictures only: real labels carry the item and variant code).
function qr(seed, size = 64) {
  const N = 21;
  let s = 0;
  for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => { s = (s * 1103515245 + 12345) >>> 0; return (s >>> 16) & 1; };
  const finder = (x, y) => [[0, 6], [0, 6]].length && ((x < 7 && y < 7) || (x >= N - 7 && y < 7) || (x < 7 && y >= N - 7));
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

// The T-shirt grid: [shelf, reserved] per size; null = bought per order.
const SIZES = ['S', 'M', 'L', 'XL', '2XL', '3XL'];
const TEE = {
  white: { hex: '#ffffff', c: '01', v: [[12, 0], [30, 4], [28, 6], [15, 2], [6, 0], null] },
  black: { hex: '#20232b', c: '02', v: [[10, 1], [26, 5], [4, 3], [12, 0], [0, 2], null] },
  navy: { hex: '#1f2f5c', c: '04', v: [[8, 0], [14, 2], [12, 0], [9, 1], [3, 0], null] },
  red: { hex: '#c8282d', c: '05', v: [null, null, null, null, null, null] },
};
function teeGrid({ phone }) {
  const head = `<tr><th class="c"></th>${SIZES.map((z) => `<th>${z}</th>`).join('')}</tr>`;
  const body = Object.entries(TEE).map(([k, c]) => `<tr><th class="c"><span class="sw" style="background:${c.hex}"></span>${phone ? '' : NM[k]()}</th>${c.v.map((v, i) => {
    if (!v) return `<td class="po"><b>${phone ? T('بالطلب', 'order') : T('مع الطلب', 'per order')}</b><small>${code(`1001-${c.c}-0${i + 1}`)}</small></td>`;
    const av = v[0] - v[1];
    const cls = av < 0 ? 'out' : av <= 5 ? 'low' : '';
    return `<td class="${cls}"><b>${n(av)}</b><small>${T(`${n(v[0])} رف · ${n(v[1])} محجوز`, `${v[0]} shelf · ${v[1]} res.`)}</small></td>`;
  }).join('')}</tr>`).join('');
  return `<div class="grid-wrap"><table class="vg">${head}${body}</table></div>
  <p class="tap-note">${T('على الموبايل: اضغط على أي خانة تشوف اللي على الرف والمحجوز والكود.', 'On a phone: tap a cell to see its shelf, reserved and code.')}</p>
  <div class="legend"><span>${T('الرقم الكبير = المتاح (اللي على الرف − المحجوز لطلبات مدفوعة)', 'Big number = available (on the shelf − reserved for paid orders)')}</span><span><i style="background:#fff8e6;border-color:#f3d48a"></i>${T('قرب يخلص (الحد ٥)', 'Low (warning at 5)')}</span><span><i style="background:#fdf3f2;border-color:#f0b8b1"></i>${T('أقل من الصفر: محجوز أكتر من اللي موجود', 'Below zero: more reserved than there is')}</span><span><i style="background:repeating-linear-gradient(135deg,#f6f7f9 0 4px,#fff 4px 8px)"></i>${T('بيتشترى مع الطلب', 'Bought per order')}</span></div>`;
}

// ---------------------------------------------------------------- 1. «المخزن» home
const home = (phone) => `${head('home', T('كل اللي عندنا من خامات سادة ومستلزمات طباعة وتغليف وقطع جاهزة: إيه اللي دخل، إيه اللي خرج ولمين، وإيه اللي عند المطابع والورش. صفر مخزون عمره ما بيوقّف الطباعة: بيطلع تنبيه والصنف يدخل قائمة الشراء.', 'Everything we keep: blanks, printing supplies, packaging and ready pieces: what came in, what went out and to whom, and what is at printers & workshops. Zero stock never stops printing: a warning, and the item goes on the «to buy» list.'))}
<div class="wnums">
 ${num(T('٣٨ صنف', '38 items'), T('في المخزن', 'In the warehouse'), T('٢١٤ مقاس ولون · ٣ بيتشتروا مع الطلب', '214 sizes & colours · 3 bought per order'))}
 ${num(n(5), T('قرب يخلص', 'Running low'), T('المتاح وصل لحد التنبيه أو أقل', 'Available at or under its warning level'), 'warn')}
 ${num(n(8), T('سطر في قائمة الشراء', 'Lines to buy'), T('٥ قربوا يخلصوا + ٣ لطلبات مدفوعة', '5 running low + 3 for paid orders'), 'warn')}
 ${num(T('٤٦ قطعة', '46 pieces'), T('بتوعنا عند المطابع والورش', 'Ours at printers & workshops'), T('عند ٣ ورش · واحدة ميعادها النهارده', 'At 3 workshops · one due back today'))}
 <div class="wnum lock"><b>${egp(48350)}</b><span>${T('قيمة المخزون', 'Stock value')}</span><small>${mg()}</small></div>
</div>
<div class="g2">
 <div class="wcard">
  <h2>${T('مطلوب النهارده', 'To do today')}<small>${T('الأربع ١٦ ديسمبر · كل إذن برقم واسم ووقت', 'Wednesday 16 Dec · every note has a number, a name and a time')}</small></h2>
  <div class="wrows">
   ${row(ico('📦', 'blue'), T(`شحنة ${NM.amal()} وصلت؟`, `Has the ${NM.amal()} delivery arrived?`), T('الحسابات سجّلت فاتورة F-0214 امبارح (١٢٥ تيشيرت) ولسه مفيش إذن استلام: عِدّ اللي وصل', 'Finance entered bill F-0214 yesterday (125 T-shirts) and nothing was received yet: count what arrived'), `<div class="wacts">${btn(T('استلم وعِدّ', 'Receive & count'), 'btn-dark')}</div>`)}
   ${row(ico('🧵', 'amber'), T('١١ قطعة مدفوعة مستنية صرف للإنتاج', '11 paid pieces waiting to be issued'), T('٧ طلبات · أقدمها POD-1317 من امبارح · ٢ منهم مش موجودين (هيتصرفوا برضه ويدخلوا قائمة الشراء)', '7 orders · the oldest POD-1317 since yesterday · 2 are not in stock (issued anyway, and on the «to buy» list)'), `<div class="wacts">${btn(T('اصرف', 'Issue'), 'btn-dark')}</div>`)}
   ${row(ico('⚠️', 'red'), T('٢ «اتصرف بدون إذن»', '2 «used without a note»'), T(`القطعة خلصت في الإنتاج قبل ما تتصرف: POD-1318 (مج)، POD-1320 (تيشيرت أبيض M). اتخصموا من المخزن؛ أكّد إنك سلّمتهم`, 'Marked done before anything was issued: POD-1318 (mug), POD-1320 (white T-shirt M). Already taken from stock; confirm you handed them over'), `<div class="wacts">${btn(T('أكّد', 'Confirm'))}</div>`)}
   ${row(ico('🏭', 'violet'), T(`${NM.nour()}: ٢٠ تيشيرت أبيض ميعادهم يرجعوا النهارده`, `${NM.nour()}: 20 white T-shirts due back today`), T('اتسلموا يوم ١٤ ديسمبر (WS-0019، الطلب POD-1316) · عِدّهم: سليم / بايظ / ناقص', 'Handed over on 14 Dec (WS-0019, order POD-1316) · count them: good / spoiled / missing'), `<div class="wacts">${btn(T('استلم منهم', 'Receive back'))}</div>`)}
   ${row(ico('🔍', 'green'), T('جرد الأسبوع: ٥ أصناف اختارهم النظام', "This week's spot check: 5 items picked by the system"), T('جرد أعمى: مش هتشوف الرقم المتوقع · ياخد حوالي ١٠ دقايق', "Blind: you won't see the expected number · about 10 minutes"), `<div class="wacts">${btn(T('ابدأ الجرد', 'Start counting'))}</div>`)}
   ${row(ico('✋', 'amber'), T('فرق جرد مستني الإدارة', 'A count difference waits for Management'), T('CNT-0008: تيشيرت أسود L ناقص ٢ · لحد ما الإدارة توافق، الرقم القديم هو اللي ماشي', 'CNT-0008: black T-shirt L, 2 short · until Management decides, the old number stands'))}
  </div>
 </div>
 <div class="stack">
  <div class="wcard">
   <div class="whead"><h2>${T('قرب يخلص', 'Running low')}</h2><a class="link small">${T('قائمة الشراء كاملة ←', 'Full «to buy» list →')}</a></div>
   <div class="wrows">
    ${row(`<span class="sw" style="background:#20232b;width:18px;height:18px"></span>`, `${NM.tee()} · ${NM.black()} 2XL`, T('على الرف ٠ · محجوز ٢ لـ POD-1324', 'Shelf 0 · 2 reserved for POD-1324'), `<div class="q"><b style="color:#b42318">${n(-2)}</b><small>${T('متاح', 'available')}</small></div>`)}
    ${row(`<span class="sw" style="background:#20232b;width:18px;height:18px"></span>`, `${NM.tee()} · ${NM.black()} L`, T('على الرف ٤ · محجوز ٣ · الحد ٥', 'Shelf 4 · reserved 3 · warn at 5'), `<div class="q"><b style="color:#8a5a00">${n(1)}</b><small>${T('متاح', 'available')}</small></div>`)}
    ${row(`<span class="sw" style="background:#1f2f5c;width:18px;height:18px"></span>`, `${NM.tee()} · ${NM.navy()} 2XL`, T('الحد ٥', 'Warn at 5'), `<div class="q"><b style="color:#8a5a00">${n(3)}</b><small>${T('متاح', 'available')}</small></div>`)}
    ${row('🎞️', NM.film(), T('الحد ٤ رول', 'Warn at 4 rolls'), `<div class="q"><b style="color:#8a5a00">${T('٣ رول', '3 rolls')}</b></div>`)}
    ${row('📦', NM.carton(), T('الحد ٥٠', 'Warn at 50'), `<div class="q"><b style="color:#8a5a00">${n(35)}</b></div>`)}
   </div>
  </div>
  <div class="wcard">
   <div class="whead"><h2>${T('بتوعنا عند المطابع والورش', 'Ours at printers & workshops')}</h2><span class="muted small">${T('لسه بتوعنا لحد ما يرجعوا', 'Still ours until they come back')}</span></div>
   <div class="wrows">
    ${row(ico('🖨️'), NM.nour(), T('٢٠ تيشيرت أبيض (M ١٠، L ١٠) · من ١٤ ديسمبر', '20 white T-shirts (M 10, L 10) · since 14 Dec'), `<div class="q">${tg(T('النهارده', 'Today'), 'amber')}</div>`)}
    ${row(ico('🪡'), NM.fan(), T('١٢ بولو سادة · من ١٥ ديسمبر', '12 plain polos · since 15 Dec'), `<div class="q">${tg(T('١٨ ديسمبر', '18 Dec'))}</div>`)}
    ${row(ico('🔦'), NM.laser(), T('١٤ أكريليك سادة · من ١٦ ديسمبر', '14 acrylic blanks · since 16 Dec'), `<div class="q">${tg(T('٢٠ ديسمبر', '20 Dec'))}</div>`)}
   </div>
  </div>
 </div>
</div>
<div class="wcard" style="margin-top:14px">
 <div class="whead"><h2>${T('آخر الأذونات', 'Latest notes')}</h2><span class="muted small">${T('كل حركة دخول أو خروج = إذن برقم، اسم اللي عمله، ووقته', 'Every move in or out = a note with a number, who made it, and when')}</span></div>
 ${table([[T('الإذن', 'Note')], [T('إيه', 'What')], [T('مين', 'By')], [T('إمتى', 'When')], [T('الكمية', 'Qty'), 'n']], [
   { cells: [`${no('OUT-0187')} ${tg(T('صرف للإنتاج', 'Issue'), 'amber')}`, T('POD-1319 · تيشيرت أسود M ×٢', 'POD-1319 · black T-shirt M ×2'), NM.keeper(), T('النهارده ١٠:٤٠ ص', 'Today 10:40'), `−${n(2)}`] },
   { cells: [`${no('BLK-0031')} ${tg(T('صرف للتشغيل', 'Bulk issue'), 'violet')}`, T('فيلم DTF رول ٦٠ سم ← غرفة الطباعة', 'DTF film roll 60 cm → printing room'), NM.keeper(), T('النهارده ٩:١٥ ص', 'Today 9:15'), T('−١ رول', '−1 roll')] },
   { cells: [`${no('WS-0021')} ${tg(T('تسليم لورشة', 'To workshop'), 'blue')}`, T(`${NM.laser()} · ١٤ أكريليك سادة`, `${NM.laser()} · 14 acrylic blanks`), NM.karim(), T('النهارده ٨:٥٠ ص', 'Today 8:50'), `−${n(14)}`] },
   { cells: [`${no('RT-0004')} ${tg(T('مرتجع', 'Return'), 'green')}`, T('POD-1290 · مج سادة مرجعش مطبوع ← المخزن', 'POD-1290 · unprinted mug → back to stock'), NM.keeper(), T('امبارح ٤:٢٠ م', 'Yesterday 16:20'), `+${n(1)}`] },
   { cells: [`${no('IN-0041')} ${tg(T('استلام', 'Receipt'), 'green')}`, T(`${NM.haram()} · ٣٠٠ كرتونة صغيرة · قبل الفاتورة`, `${NM.haram()} · 300 small cartons · before the bill`), NM.keeper(), T('١٢ ديسمبر', '12 Dec'), `+${n(300)}`] },
 ])}
</div>`;

// ---------------------------------------------------------------- 2. items and one item
const items = (phone) => `${head('items', T('كل صنف بنوعه (خامة سادة، مستلزمات طباعة، تغليف، جاهز)، وطريقة توفيره. الخامة السادة بتتعد بالمقاس واللون، وكل مقاس ولون ليه كود المنتج بتاعه.', 'Each stock item with its kind (blank, printing supply, packaging, ready-made) and how we get it. Blanks are counted per size × colour, each with its product code.'))}
<div class="wtool"><div class="wfind">🔍 ${T('دوّر بالاسم أو الكود، أو امسح الـ QR', 'Search by name or code, or scan the QR')}</div><button class="btn">📷 ${T('امسح', 'Scan')}</button><button class="btn btn-primary">+ ${T('صنف جديد', 'New item')}</button></div>
<div class="wchips">${[[T('الكل', 'All'), 38], [T('خامات سادة', 'Blanks'), 21], [T('مستلزمات طباعة', 'Printing supplies'), 7], [T('تغليف', 'Packaging'), 6], [T('جاهز', 'Ready-made'), 4], [T('قرب يخلص', 'Running low'), 5], [T('بيتشترى مع الطلب', 'Bought per order'), 3]].map(([x, c], i) => `<button class="wchip${i === 0 ? ' on' : ''}">${x} <small>${n(c)}</small></button>`).join('')}</div>
<div class="wcard" style="padding:0">
 <div class="wrows" style="border:0">
  ${row('👕', `${NM.tee()} ${kind('blank')} ${mode('stock')}`, T('٤ ألوان × ٦ مقاسات · كود 1001 · المقاس 3XL واللون الأحمر بيتشتروا مع الطلب · ٢ قربوا يخلصوا', '4 colours × 6 sizes · code 1001 · 3XL and red bought per order · 2 running low'), `<div class="q"><b>${n(163)}</b><small>${T('متاح · ١٨٩ رف · ٢٦ محجوز · ٢٠ عند الورش', 'available · 189 shelf · 26 reserved · 20 at workshops')}</small></div>`)}
  ${row('☕', `${NM.mug()} ${kind('blank')} ${mode('stock')}`, T(`مقاس ولون واحد · ${'1006-01-01'}`, 'One variant · 1006-01-01'), `<div class="q"><b>${n(55)}</b><small>${T('متاح · ٦٤ رف · ٩ محجوز', 'available · 64 shelf · 9 reserved')}</small></div>`)}
  ${row('🧥', `${NM.hoodie()} ${kind('blank')} ${mode('per')}`, T('مبيتخزنش: كل طلب مدفوع بيضيف سطر في قائمة الشراء', 'Never on the shelf: each paid order adds a «to buy» line'), `<div class="q"><b>${n(2)}</b><small>${T('مطلوبين للشراء', 'to buy')}</small></div>`)}
  ${row('🧢', `${NM.cap()} ${kind('blank')} ${mode('house')}`, T(`${NM.fan()} بتجيبه مع الشغل · مفيش حركة مخزن`, `${NM.fan()} brings it with the job · no stock moves`), `<div class="q"><b>—</b></div>`)}
  ${row('🎞️', `${NM.film()} ${kind('supply')} ${tg(T('قرب يخلص', 'Low'), 'amber')}`, T('بيتصرف بالرول لغرفة الطباعة', 'Issued by the roll to the printing room'), `<div class="q"><b style="color:#8a5a00">${T('٣ رول', '3 rolls')}</b></div>`)}
  ${row('🧴', `${NM.ink()} ${kind('supply')}`, T('بيتصرف بالعبوة', 'Issued by the bottle'), `<div class="q"><b>${T('٤ لتر', '4 L')}</b></div>`)}
  ${row('📦', `${NM.carton()} ${kind('pack')} ${tg(T('قرب يخلص', 'Low'), 'amber')}`, T('بتتصرف لترابيزة التغليف بالربطة (٥٠)', 'Issued to the packing table by the bundle (50)'), `<div class="q"><b style="color:#8a5a00">${n(35)}</b></div>`)}
  ${row('🛍️', `${NM.bag()} ${kind('pack')}`, '', `<div class="q"><b>${n(180)}</b></div>`)}
  ${row('🎁', `${NM.ready()} ${kind('ready')}`, T('قطع اتطبعت زيادة: بتملا أي طلب بنفس التصميم والمقاس · العميل مش بيشوف فرق', 'Extra pieces printed earlier: fill any order with the same design and size · the customer sees no difference'), `<div class="q"><b>${n(4)}</b></div>`)}
 </div>
</div>
<div class="wcard">
 <div class="whead"><h2>${NM.tee()} ${kind('blank')}<small>${T('مربوط بالمنتج «تيشيرت كلاسيك» · كود 1001 · الوحدة: قطعة', 'Linked to the product "Classic T-Shirt" · code 1001 · unit: piece')}</small></h2><div class="wacts">${btn(`📷 ${T('امسح', 'Scan')}`)}${btn(T('اطبع ملصقات', 'Print labels'))}${btn(T('عدّل', 'Edit'))}</div></div>
 <div class="wnums four" style="margin-bottom:12px">
  ${num(n(189), T('على الرف', 'On the shelf'), T('المخزن الرئيسي', 'Main warehouse'))}
  ${num(n(26), T('محجوز', 'Reserved'), T('لطلبات مدفوعة لسه متصرفتش', 'For paid orders not issued yet'))}
  ${num(n(163), T('متاح', 'Available'), T('الرف − المحجوز', 'Shelf − reserved'), 'good')}
  ${num(n(20), T('عند المطابع والورش', 'At workshops'), T(`${NM.nour()}`, `${NM.nour()}`))}
 </div>
 ${teeGrid({ phone })}
</div>
<div class="g2 even">
 <div class="wcard">
  <div class="whead"><h2>${T('طريقة التوفير', 'Supply mode')}<small>${T('على الصنف، وممكن تختلف لكل مقاس ولون · كل المنتجات اللي بتستخدمه بتمشي عليها', 'Set on the item, may differ per size × colour · every product using it follows')}</small></h2></div>
  <div class="wrows">
   ${row(mode('stock'), T('الأبيض والأسود والكحلي، من S لـ 2XL', 'White, black and navy, S to 2XL'), T('على الرف · بيتحجز للطلبات المدفوعة · تنبيه عند ٥', 'On the shelf · reserved for paid orders · warning at 5'))}
   ${row(mode('per'), T('3XL كل الألوان · الأحمر كل المقاسات', '3XL in every colour · red in every size'), T('بيتشترى لما ييجي طلب مدفوع: سطر في قائمة الشراء، ولما يوصل بيروح للطلب على طول', 'Bought when a paid order comes: a «to buy» line, and on arrival it goes straight to that order'))}
  </div>
  <p class="muted small" style="margin:10px 0 0">${T('تغيير طريقة التوفير: الإدارة، أو اللي معاه صلاحية «يحدد طريقة التوفير».', 'Changing the supply mode: Management, or whoever has the «set the supply mode» tick.')}</p>
 </div>
 <div class="wcard">
  <div class="whead"><h2>${T('حركاته', 'Its moves')}</h2><span class="muted small">${T('آخر ٥ · الكل في «التقارير»', 'Latest 5 · all in «Reports»')}</span></div>
  <div class="wrows">
   ${row(tg('−2', 'red'), `${no('OUT-0187')} · POD-1319`, T('أسود M · محمود حسن · النهارده ١٠:٤٠ ص', 'Black M · Mahmoud Hassan · today 10:40'))}
   ${row(tg('−20', 'blue'), `${no('WS-0019')} · ${NM.nour()}`, T('أبيض M ١٠، L ١٠ · كريم عادل · ١٤ ديسمبر', 'White M 10, L 10 · Karim Adel · 14 Dec'))}
   ${row(tg('+1', 'green'), `${no('RT-0003')} · POD-1277`, T('أسود L مرجعش مطبوع · محمود حسن · ١٣ ديسمبر', 'Black L, unprinted return · Mahmoud Hassan · 13 Dec'))}
   ${row(tg('+120', 'green'), `${no('IN-0038')} · ${NM.amal()}`, T('٣ ألوان · محمود حسن · ١٠ ديسمبر', '3 colours · Mahmoud Hassan · 10 Dec'))}
   ${row(tg('±0'), `${no('CNT-0006')} · ${T('جرد أول الشهر', 'Opening count')}`, T('كل المقاسات · ١ ديسمبر · بداية الأرقام الحقيقية', 'Every size · 1 Dec · the real numbers start'))}
  </div>
 </div>
</div>`;

// ---------------------------------------------------------------- 3. receipt note and the bill match
const recGrid = (k, vals) => {
  const c = TEE[k];
  return `<div class="grid-wrap"><table class="vg"><tr><th class="c"></th>${SIZES.slice(0, 5).map((z) => `<th>${z}</th>`).join('')}<th>${T('المجموع', 'Total')}</th></tr><tr><th class="c"><span class="sw" style="background:${c.hex}"></span>${NM[k]()}</th>${vals.map((v) => `<td class="inp"><span class="${v ? '' : 'e'}">${v ? n(v) : '0'}</span></td>`).join('')}<td><b>${n(vals.reduce((a, b) => a + b, 0))}</b></td></tr></table></div>`;
};
const receive = (phone) => `${head('in', T('أمين المخزن بيعِد اللي وصل فعلًا ويعمل «إذن استلام». الحسابات بتطابق فاتورة المورد عليه سطر بسطر، وأي فرق بيتعلّم للحسابات والإدارة. ينفع نستلم قبل ما الفاتورة تتسجل.', 'The storekeeper counts what actually arrived and makes a receipt note. Finance matches the supplier\'s bill to it line by line; any difference is flagged to Finance and Management. Goods may be received before the bill is entered.'))}
<div class="g2">
 <div class="wcard">
  <div class="whead"><h2>${T('إذن استلام', 'Receipt note')} ${no('IN-0042')}<small>${T('الأربع ١٦ ديسمبر · ١١:٢٠ ص', 'Wednesday 16 Dec · 11:20')}</small></h2>${tg(T('مسودة', 'Draft'))}</div>
  <div class="fg">
   <div><span class="f">${T('المورد', 'Supplier')}</span><span class="win">${NM.amal()} <span>▾</span></span></div>
   <div><span class="f">${T('الفاتورة', 'Bill')}</span><span class="win">F-0214 · ${T('١٥ ديسمبر', '15 Dec')} <span>▾</span></span></div>
   <div><span class="f">${T('استلم', 'Received by')}</span><span class="win dim">${NM.keeper()}</span></div>
  </div>
  <div class="rule"><span>ⓘ</span><span>${T('<b>عِد اللي قدامك</b>، مش اللي في الفاتورة. أرقام الفاتورة مش بتظهر هنا.', '<b>Count what is in front of you</b>, not the bill. The bill\'s numbers are not shown here.')}</span></div>
  <h3>${NM.tee()} <span class="muted small">${code('1001')}</span></h3>
  ${recGrid('black', [10, 20, 20, 10, 5])}
  <div style="height:8px"></div>
  ${recGrid('white', [0, 20, 15, 0, 0])}
  <div class="wtool" style="margin-top:12px"><div class="wfind">🔍 ${T('ضيف صنف تاني: اسم أو كود', 'Add another item: name or code')}</div><button class="btn">📷 ${T('امسح', 'Scan')}</button></div>
  <span class="f">${T('صورة إذن المورد أو الشحنة (اختياري)', "Photo of the supplier's delivery note or the goods (optional)")}</span>
  <div class="wacts" style="margin-bottom:14px"><span class="phot">🧾</span><span class="phot">📦</span><span class="phot add">+ ${T('صورة', 'photo')}</span></div>
  <div class="wacts" style="justify-content:space-between;border-top:1px solid #e3e6ec;padding-top:12px"><span class="muted"><b style="color:#171a21">${T('١٠٠ قطعة', '100 pieces')}</b> · ${T('سطرين', '2 lines')}</span><div class="wacts"><button class="btn">${T('احفظ مسودة', 'Save draft')}</button><button class="btn btn-primary">${T('سجّل الاستلام', 'Save the receipt')}</button></div></div>
 </div>
 <div class="stack">
  <div class="wcard">
   <h2>${T('بعد ما يتسجل', 'Once saved')}</h2>
   <ol class="wsteps">
    <li><i class="ok">١</i><span>${T('الـ ١٠٠ قطعة بتدخل الرف بالمقاس واللون، وبتسد الأول أي حاجة كانت اتصرفت وهي مش موجودة.', 'The 100 pieces go on the shelf by size and colour, first covering anything used while there was none.')}</span></li>
    <li><i class="ok">٢</i><span>${T('الحسابات بتشوف الإذن جنب الفاتورة F-0214 وبتطابقهم.', 'Finance sees the note next to bill F-0214 and matches them.')}</span></li>
    <li><i class="ok">٣</i><span>${T('لو مفيش فاتورة لسه: القطع بتدخل بسعر القائمة مؤقتًا، وبتتصلح لسعر الفاتورة لما تتطابق.', 'With no bill yet: the pieces come in at the listed price for now, and are put right to the bill\'s price when matched.')}</span></li>
   </ol>
  </div>
  <div class="wcard dash">
   <h3>${T('أمين المخزن مش بيشوف أسعار', 'The storekeeper sees no prices')}</h3>
   <p class="muted small" style="margin:0">${T('كمية بس، زي ما الإدارة اختارت. الأسعار والمطابقة عند الحسابات والإدارة.', 'Quantities only, as Management chose. Prices and the match stay with Finance and Management.')}</p>
  </div>
 </div>
</div>
<div class="wcard">
 <div class="whead"><h2>${T('مطابقة الفاتورة على الاستلام', 'The bill matched to the receipt')} ${mg()}<small>${T(`زي ما الحسابات بتشوفها جوه فاتورة F-0214 من ${NM.amal()}`, `As Finance sees it inside bill F-0214 from ${NM.amal()}`)}</small></h2><div class="wacts">${btn(T('كلّم المورد على الناقص', 'Ask the supplier about the shortage'))}${btn(T('عدّل الفاتورة', 'Edit the bill'))}</div></div>
 ${table([[T('سطر الفاتورة', 'Bill line')], [T('في الفاتورة', 'On the bill'), 'n'], [T('اتعدّ (IN-0042)', 'Counted (IN-0042)'), 'n'], [T('الفرق', 'Difference'), 'n'], [T('السعر', 'Price'), 'n'], [T('قيمة الفرق', 'Gap value'), 'n'], ['', 'n']], [
   { cls: 'flag', cells: [`${T('تيشيرت أسود', 'Black T-shirt')}<small>${sz([['S', 10], ['M', 20], ['L', 20], ['XL', 10], ['2XL', 10]])}</small>`, n(70), n(65), `${tg(T('ناقص ٥', '5 short'), 'red')}<small>2XL: ${T('١٠ في الفاتورة، ٥ وصلوا', '10 billed, 5 arrived')}</small>`, egp(95), egp(475), btn(T('سجّل', 'Decide'))] },
   { cls: 'ok', cells: [`${T('تيشيرت أبيض', 'White T-shirt')}<small>${sz([['M', 20], ['L', 15]])}</small>`, n(35), n(35), tg(T('مظبوط ✓', 'Matches ✓'), 'green'), egp(95), '—', ''] },
   { cls: 'bad', cells: [`${T('تيشيرت كحلي', 'Navy T-shirt')}<small>${sz([['M', 10], ['L', 10]])}</small>`, n(20), '—', `${tg(T('مفيش استلام', 'Not received'), 'red')}`, egp(95), egp(1900), btn(T('سجّل', 'Decide'))] },
 ], [T('المجموع', 'Total'), n(125), n(100), T('٢٥ ناقصين', '25 short'), '', egp(2375), ''])}
 <div class="rule warn" style="margin:12px 0 0"><span>⚑</span><span>${T('الفرق بيوصل للحسابات والإدارة في «مستني منك». القرار: المورد يبعت الناقص، أو الفاتورة تتعدل للي وصل. لحد ما يتقرر، المخزن ماشي على اللي اتعد (١٠٠).', 'The difference reaches Finance and Management in «Waiting for you». The choice: the supplier sends the rest, or the bill is changed to what arrived. Until then, the warehouse follows what was counted (100).')}</span></div>
</div>
<div class="wcard">
 <div class="whead"><h2>${T('وصلت ومستنية فاتورة', 'Received, bill not entered yet')} ${mg()}</h2></div>
 <div class="wrows">
  ${row(ico('📦', 'amber'), `${no('IN-0041')} · ${NM.haram()} · ${T('٣٠٠ كرتونة صغيرة', '300 small cartons')}`, T('اتعدّت ١٢ ديسمبر · محسوبة بسعر القائمة ٤٫٥٠ ج.م. لحد ما الفاتورة تتسجل وتتطابق · في الدفاتر: «بضاعة وصلت ولسه فاتورتها ماتسجلتش»', 'Counted 12 Dec · at the listed price EGP 4.50 until the bill is entered and matched · in the books: "goods received, bill not entered"'), `<div class="wacts">${btn(T('سجّل الفاتورة', 'Enter the bill'), 'btn-dark')}</div>`)}
 </div>
</div>`;

// ---------------------------------------------------------------- 4. issue to production, and bulk issue
const pcard = (thumb, white, title, sub, line, acts) => `<div class="pcard"><span class="wthumb${white ? ' white' : ''}">${thumb}</span><div><b>${title}</b><small class="muted" style="display:block">${sub}</small><div class="wline">${line}</div></div><div class="wacts">${acts}</div></div>`;
const issue = (phone) => `${head('out', T('مفيش قطعة بتطلع من المخزن من غير «إذن صرف» عليه اسم. الصرف بيتعمل من كارت الإنتاج أو من هنا، والمقاس واللون والكمية جايين من الطلب. صفر مخزون مش بيوقّف حاجة.', 'No piece leaves the warehouse without an issue note with a name on it. Issue from the production card or from here; the size, colour and quantity come from the order. Zero stock stops nothing.'))}
<div class="g2">
 <div class="wcard">
  <div class="whead"><h2>${T('على كارت الإنتاج', 'On the production card')}<small>${T('سطر المخزن تحت كل قطعة في «الإنتاج»', 'The warehouse line under each piece in «Production»')}</small></h2></div>
  ${pcard('👕', false, T('POD-1321 · تيشيرت كلاسيك · أسود · L × ٢', 'POD-1321 · Classic T-shirt · black · L × 2'), `${code('1001-02-03')} · ${T('مدفوع · مستني الطباعة', 'Paid · waiting to print')}`, `📦 ${T('على الرف ٤ · محجوزين ليه ٢', 'Shelf 4 · 2 reserved for it')} ${tg(T('جاهز للصرف', 'Ready to issue'), 'green')}`, btn(T('اصرف ٢', 'Issue 2'), 'btn-dark'))}
  ${pcard('👕', false, T('POD-1324 · تيشيرت كلاسيك · أسود · 2XL × ٢', 'POD-1324 · Classic T-shirt · black · 2XL × 2'), `${code('1001-02-05')} · ${T('مدفوع', 'Paid')}`, `${tg(T('مستني الخامة', 'Waiting for stock'), 'amber')} ${T('على الرف ٠ · في قائمة الشراء', 'Shelf 0 · on the «to buy» list')}`, btn(T('اصرف برضه', 'Issue anyway')))}
  ${pcard('☕', true, T('POD-1325 · مج سيراميك · «أحسن أب في الدنيا»', 'POD-1325 · Ceramic mug · "Best dad ever"'), `${code('1006-01-01')} · ${T('مدفوع', 'Paid')}`, `${tg(T('فيه قطعة جاهزة على الرف', 'A ready piece is on the shelf'), 'green')} ${T('نفس التصميم والمقاس: ٤ قطع', 'Same design and size: 4 pieces')}`, btn(T('استخدم الجاهزة', 'Use the ready one'), 'btn-dark'))}
  ${pcard('🧢', true, T('POD-1322 · كاب مطرّز · أسود', 'POD-1322 · Embroidered cap · black'), `${T('عند', 'At')} ${NM.fan()}`, `${tg(T('الورشة توفّر الخامة', 'The workshop brings the blank'), 'blue')} ${T('مفيش صرف', 'Nothing to issue')}`, '')}
  <p class="muted small" style="margin:6px 0 0">${T('«اصرف برضه»: القطعة بتتصرف وبتتحسب علينا، والمخزن بيبقى بالسالب لحد ما الشحنة توصل. «استخدم الجاهزة»: القطعة الجاهزة بتتصرف والطلب بيعدّي على التجهيز على طول.', '«Issue anyway»: the piece is issued and counted, and the shelf goes below zero until the delivery comes. «Use the ready one»: the ready piece is issued and the order goes straight to packing.')}</p>
 </div>
 <div class="stack">
  <div class="wcard">
   <div class="whead"><h2>${T('إذن صرف', 'Issue note')} ${no('OUT-0188')}</h2>${tg(T('٣ طلبات', '3 orders'))}</div>
   ${table([[T('الطلب', 'Order')], [T('الصنف', 'Item')], [T('الكمية', 'Qty'), 'n']], [
     { cells: [ord('POD-1321'), `${T('تيشيرت أسود L', 'Black T-shirt L')}<small>${code('1001-02-03')}</small>`, n(2)] },
     { cells: [ord('POD-1317'), `${T('تيشيرت أبيض M', 'White T-shirt M')}<small>${code('1001-01-02')}</small>`, n(3)] },
     { cells: [ord('POD-1328'), `${T('مج أبيض', 'White mug')}<small>${code('1006-01-01')}</small>`, n(1)] },
   ], [T('المجموع', 'Total'), '', n(6)])}
   <div class="fg two" style="margin-top:12px">
    <div><span class="f">${T('صرف', 'Issued by')}</span><span class="win dim">${NM.keeper()}</span></div>
    <div><span class="f">${T('استلم', 'Taken by')}</span><span class="win">${NM.ahmed()} · ${T('الطباعة', 'printing')} <span>▾</span></span></div>
   </div>
   <button class="btn btn-primary btn-block">${T('سجّل الصرف', 'Save the issue')}</button>
   <p class="muted small" style="margin:8px 0 0">${T('لما أمين المخزن مش موجود: اللي الإدارة علّمتلهم من التشغيل يقدروا يصرفوا، والإذن بيتسجل باسمهم.', 'When the storekeeper is away: the Operations people Management ticked may issue, signed in their name.')}</p>
  </div>
  <div class="wcard">
   <h2>${T('«اتصرف بدون إذن»', '«Used without a note»')}<small>${T('القطعة اتعلّم عليها «خلصت» قبل ما تتصرف: اتخصمت لوحدها عشان الطباعة متقفش', 'Marked done before it was issued: taken by itself so printing never stops')}</small></h2>
   <div class="wrows">
    ${row(ico('⚠️', 'red'), `POD-1318 · ${T('مج أبيض × ١', 'White mug × 1')}`, T('خلصت النهارده ٩:٥٠ ص · علّمها كريم عادل', 'Done today 9:50 · marked by Karim Adel'), `<div class="wacts">${btn(T('أكّد', 'Confirm'))}</div>`)}
    ${row(ico('⚠️', 'red'), `POD-1320 · ${T('تيشيرت أبيض M × ١', 'White T-shirt M × 1')}`, T('خلصت امبارح ٦:١٠ م', 'Done yesterday 18:10'), `<div class="wacts">${btn(T('أكّد', 'Confirm'))}</div>`)}
   </div>
  </div>
 </div>
</div>
<div class="wcard">
 <div class="whead"><h2>${T('صرف للتشغيل', 'Bulk issue')} ${no('BLK-0032')}<small>${T('مستلزمات الطباعة والتغليف بتتصرف بالجملة: رول، علبة، ربطة لغرفة الطباعة أو ترابيزة التغليف = اتستخدمت', 'Printing supplies and packaging go out in bulk: a roll, a box, a bundle to the printing room or the packing table = used')}</small></h2></div>
 <div class="fg">
  <div><span class="f">${T('الصنف', 'Item')}</span><span class="win">${NM.carton()} <span>📷</span></span></div>
  <div><span class="f">${T('الكمية', 'Quantity')}</span><span class="win">${T('ربطة (٥٠ كرتونة)', '1 bundle (50 cartons)')} <span>▾</span></span></div>
  <div><span class="f">${T('لفين', 'To')}</span><span class="win">${T('ترابيزة التغليف', 'Packing table')} <span>▾</span></span></div>
 </div>
 <div class="rule warn" style="margin-bottom:12px"><span>⚠</span><span>${T('على الرف ٣٥ بس: الربطة هتتصرف برضه، والرصيد هيبقى −١٥ لحد ما شحنة الكراتين توصل. الصنف في قائمة الشراء.', 'Only 35 on the shelf: the bundle is issued anyway, and the balance shows −15 until cartons arrive. The item is on the «to buy» list.')}</span></div>
 <div class="wacts" style="justify-content:space-between"><span class="muted small">${T('تكلفة كل طلب بتتحسب تقديري من وصفة المنتج، وجرد آخر الشهر بيظبط المجموع.', "Each order's cost is estimated from the product's recipe; the month-end count corrects the total.")}</span><button class="btn btn-primary">${T('اصرف', 'Issue')}</button></div>
</div>`;

// ---------------------------------------------------------------- 5. workshop hand-over slip and its return
const workshop = (phone) => `${head('ws', T('خاماتنا اللي بتروح للمطابع والورش بتفضل بتاعتنا ومتسجلة عندهم لحد ما ترجع. التسليم من لوحة «ابعت للورشة» في الإنتاج، والإيصال بيتطبع أو يتبعت واتساب.', 'Our blanks sent to printers & workshops stay ours and are shown at their place until they come back. The hand-over is made from the job\'s «send to workshop» panel; the slip is printed or sent on WhatsApp.'))}
<div class="g2 even">
 <div class="wcard">
  <div class="whead"><h2>${T('إيصال تسليم لورشة', 'Workshop hand-over slip')}</h2><div class="wacts">${btn(`🖨️ ${T('اطبع', 'Print')}`)}${btn(`💬 ${T('واتساب', 'WhatsApp')}`, 'btn-whatsapp')}</div></div>
  <div class="paper">
   <div class="ph"><div><b>${T('إيصال تسليم خامات', 'Materials hand-over slip')}</b><span class="muted small">${no('WS-0019')} · ${T('الاتنين ١٤ ديسمبر ٢٠٢٦ · ٣:٣٠ م', 'Monday 14 Dec 2026 · 15:30')}</span></div><span class="logo">${T('إبداع', 'ebda3')}</span></div>
   <p style="margin:0 0 8px"><b>${T('لـ', 'To')}:</b> ${NM.nour()} · <b>${T('الشغل', 'Job')}:</b> ${T('طباعة وش · POD-1316', 'Front print · POD-1316')}</p>
   ${table([[T('الصنف', 'Item')], [T('الكود', 'Code')], [T('العدد', 'Qty'), 'n']], [
     { cells: [T('تيشيرت قطن أبيض M', 'White cotton T-shirt M'), code('1001-01-02'), n(10)] },
     { cells: [T('تيشيرت قطن أبيض L', 'White cotton T-shirt L'), code('1001-01-03'), n(10)] },
   ], [T('المجموع', 'Total'), '', n(20)], '')}
   <p class="small muted" style="margin:10px 0 0">${T('ميعاد الرجوع: الأربع ١٦ ديسمبر. أي قطعة بايظة أو ناقصة بتتحسب حسب قرار الإدارة.', 'Due back: Wednesday 16 Dec. Any spoiled or missing piece is settled as Management decides.')}</p>
   <div class="sig"><div class="signed">${NM.karim()}</div><div>${T('توقيع المستلم من الورشة', "Workshop's signature")}</div></div>
   <p class="small muted" style="margin:6px 0 0">${T('سلّم: كريم عادل (التشغيل)', 'Handed over by: Karim Adel (Operations)')}</p>
  </div>
 </div>
 <div class="wcard">
  <div class="whead"><h2>${T('استلام من ورشة', 'Back from a workshop')} ${no('WR-0019')}<small>${T(`${NM.nour()} · رجّعت النهارده ١٢:٠٥ م`, `${NM.nour()} · back today 12:05`)}</small></h2></div>
  <div class="gap" style="margin-bottom:12px">
   <div><b>${n(20)}</b><span class="small muted">${T('اتسلموا', 'Sent')}</span></div>
   <div class="good"><b>${n(17)}</b><span class="small muted">${T('سليم', 'Good')}</span></div>
   <div class="spoil"><b>${n(2)}</b><span class="small muted">${T('بايظ', 'Spoiled')}</span></div>
   <div class="miss"><b>${n(1)}</b><span class="small muted">${T('ناقص', 'Missing')}</span></div>
  </div>
  ${table([[T('الصنف', 'Item')], [T('اتسلم', 'Sent'), 'n'], [T('سليم', 'Good'), 'n'], [T('بايظ', 'Spoiled'), 'n'], [T('ناقص', 'Missing'), 'n']], [
    { cells: [T('أبيض M', 'White M'), n(10), `<span class="win" style="min-height:40px;justify-content:center">${n(9)}</span>`, `<span class="win" style="min-height:40px;justify-content:center">${n(1)}</span>`, `<span class="win" style="min-height:40px;justify-content:center">${n(0)}</span>`] },
    { cls: 'flag', cells: [T('أبيض L', 'White L'), n(10), `<span class="win" style="min-height:40px;justify-content:center">${n(8)}</span>`, `<span class="win" style="min-height:40px;justify-content:center">${n(1)}</span>`, `<span class="win bad" style="min-height:40px;justify-content:center">${n(1)}</span>`] },
  ])}
  <span class="f" style="margin-top:12px">${T('صور البايظ', 'Photos of the spoiled pieces')}</span>
  <div class="wacts" style="margin-bottom:12px"><span class="phot">👕</span><span class="phot">👕</span><span class="phot add">+ ${T('صورة', 'photo')}</span></div>
  <div class="rule warn"><span>⚑</span><span>${T('فيه فرق ٣ قطع (٢ بايظين و١ ناقص): بيروح للإدارة تقرر. الـ ١٧ السليمين بيكملوا على الطلب.', 'A gap of 3 pieces (2 spoiled, 1 missing) goes to Management to decide. The 17 good pieces carry on with the order.')}</span></div>
  <button class="btn btn-primary btn-block">${T('سجّل الاستلام', 'Save the return')}</button>
 </div>
</div>
<div class="wcard">
 <div class="whead"><h2>${T('في «الموافقات»: فرق ورشة', 'In «Approvals»: a workshop gap')} <span class="mg">${T('الإدارة بس', 'Management only')}</span><small>${T('قرار كل فرق للإدارة دايمًا', 'Each gap is always Management\'s decision')}</small></h2></div>
 <p style="margin:0 0 4px"><b>${NM.nour()} · WR-0019 · POD-1316</b></p>
 <p class="muted small" style="margin:0">${T('اتسلم ٢٠ تيشيرت أبيض، رجع ١٧ سليم، ٢ بايظين (طباعة مايلة، بالصور)، ١ ناقص. ٣ × ٩٥ ج.م. = ٢٨٥ ج.م.', 'Sent 20 white T-shirts; 17 good back, 2 spoiled (crooked print, with photos), 1 missing. 3 × EGP 95 = EGP 285.')}</p>
 <div class="choice">
  <div class="on"><b>${T('الورشة تتحمّل', 'The workshop pays')}</b>${T(`٢٨٥ ج.م. بتتخصم من اللي علينا لـ ${NM.nour()} في «الموردين والمطابع والورش»`, `EGP 285 comes off what we owe ${NM.nour()} in «Suppliers, printers & workshops»`)}</div>
  <div><b>${T('هالك علينا', 'Our waste')}</b>${T('٢٨٥ ج.م. بتتسجل هالك (٥٤٠٠)', 'EGP 285 goes to waste (5400)')}</div>
 </div>
 <div class="wacts" style="margin-top:12px;justify-content:flex-end"><button class="btn">${T('كل قطعة لوحدها', 'Decide per piece')}</button><button class="btn btn-dark">${T('اعتمد: الورشة تتحمّل', 'Approve: the workshop pays')}</button></div>
</div>`;

// ---------------------------------------------------------------- 6. blind count and the approval of a difference
const cnt = (name, sub, val, focus) => `<div class="wrow"><span class="ico">${name[0]}</span><div><b>${name[1]}</b><small>${sub}</small></div><div style="width:${phone6 ? '100%' : '140px'}"><span class="win big${focus ? ' focus' : ''}">${val}</span></div></div>`;
let phone6 = false;
const count = (phone) => {
  phone6 = phone;
  return `${head('count', T('جرد أعمى: اللي بيعِد مش بيشوف الرقم المتوقع. جرد كامل آخر كل شهر قبل قفل الشهر، و٥ أصناف كل أسبوع النظام بيختارهم (أكتر للي بيتحرك كتير أو كان فيه فرق قبل كده).', "Blind counts: whoever counts never sees the expected number. A full count at each month end before the month is locked, and 5 items a week picked by the system (more often those that move a lot or had a difference before)."))}
<div class="wnums four">
 ${num(T('٥ أصناف', '5 items'), T('جرد الأسبوع', "This week's spot check"), T('اتختاروا الاتنين ١٤ ديسمبر', 'Picked Monday 14 Dec'), 'warn')}
 ${num(T('٣١ ديسمبر', '31 Dec'), T('الجرد الكامل الجاي', 'Next full count'), T('قبل قفل شهر ديسمبر', "Before December's lock"))}
 ${num(n(1), T('فرق مستني الإدارة', 'Difference waiting for Management'), 'CNT-0008', 'bad')}
 ${num(T('١ ديسمبر', '1 Dec'), T('أول جرد كامل', 'First full count'), T('أرقام البداية الحقيقية', 'The real starting numbers'), 'good')}
</div>
<div class="g2">
 <div class="wcard">
  <div class="whead"><h2>${T('جرد الأسبوع', "This week's spot check")} ${no('CNT-0008')}<small>${T(`${NM.keeper()} · بدأ النهارده ١:١٠ م`, `${NM.keeper()} · started today 13:10`)}</small></h2><button class="btn btn-sm">📷 ${T('امسح', 'Scan')}</button></div>
  <div class="rule"><span>🙈</span><span>${T('<b>عِد اللي على الرف بس.</b> الرقم اللي في السيستم مش هيظهر لحد ما تسجّل.', '<b>Count only what is on the shelf.</b> The system\'s number stays hidden until you save.')}</span></div>
  <div class="wrows">
   ${cnt(['👕', `${NM.tee()} · ${NM.black()} L`], `${code('1001-02-03')} · ${T('رف A3', 'shelf A3')}`, n(2), false)}
   ${cnt(['👕', `${NM.tee()} · ${NM.navy()} M`], `${code('1001-04-02')} · ${T('رف A4', 'shelf A4')}`, n(14), false)}
   ${cnt(['☕', NM.mug()], `${code('1006-01-01')} · ${T('رف C1', 'shelf C1')}`, n(64), false)}
   ${cnt(['🎞️', NM.film()], T('رف D2 · بالرول', 'shelf D2 · in rolls'), n(3), false)}
   ${cnt(['📦', NM.carton()], T('رف E1 · بالقطعة', 'shelf E1 · by the piece'), `<span style="color:#b9bfca;font-weight:400">${T('اكتب العدد', 'type the count')}</span>`, true)}
  </div>
  <div class="wacts" style="justify-content:space-between;margin-top:12px"><span class="muted small">${T('٤ من ٥', '4 of 5')}</span><button class="btn btn-primary">${T('سجّل الجرد', 'Save the count')}</button></div>
 </div>
 <div class="stack">
  <div class="wcard">
   <h2>${T('بعد ما يتسجل', 'After saving')}</h2>
   <ol class="wsteps">
    <li><i class="ok">✓</i><span>${T('٤ أصناف مظبوطين: مفيش حاجة تتعمل.', '4 items match: nothing to do.')}</span></li>
    <li><i style="background:#fde4e1;color:#9b1c12">!</i><span>${T('تيشيرت أسود L: السيستم ٤، اتعدّ ٢ → ناقص ٢. بيروح للإدارة توافق (زي ما هي اختارت).', 'Black T-shirt L: system 4, counted 2 → 2 short. It goes to Management to approve (as Management chose).')}</span></li>
   </ol>
  </div>
  <div class="wcard">
   <div class="whead"><h2>${T('في «الموافقات»: فرق جرد', 'In «Approvals»: a count difference')}</h2>${tg(T('مستني', 'Waiting'), 'amber')}</div>
   <p style="margin:0 0 6px"><b>CNT-0008 · ${NM.tee()} · ${NM.black()} L</b></p>
   <div class="gap" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-bottom:10px">
    <div><b>${n(4)}</b><span class="small muted">${T('السيستم', 'System')}</span></div>
    <div><b>${n(2)}</b><span class="small muted">${T('اتعدّ', 'Counted')}</span></div>
    <div class="miss"><b>${n(-2)}</b><span class="small muted">${egp(190)}</span></div>
   </div>
   <p class="muted small" style="margin:0 0 10px">${T('عدّه محمود حسن النهارده ١:٢٥ م · آخر حركة: OUT-0186 امبارح · آخر جرد للصنف ده: مظبوط (١ ديسمبر)', 'Counted by Mahmoud Hassan today 13:25 · last move: OUT-0186 yesterday · last count of this item: matched (1 Dec)')}</p>
   <div class="wacts"><button class="btn ok-btn">${T('اعتمد الفرق', 'Approve the difference')}</button><button class="btn">${T('عِدّه تاني', 'Count it again')}</button><button class="btn no-btn">${T('ارفض', 'Reject')}</button></div>
  </div>
 </div>
</div>`;
};

// ---------------------------------------------------------------- 7. the «to buy» list
const buyRow = (item, why, qty, orders = '') => ({ cells: [item, why, `<span class="win" style="min-height:40px;justify-content:center;min-width:64px">${qty}</span>`, orders] });
const buy = (phone) => `${head('buy', T('اللي محتاجين نشتريه: كل حاجة بتتشترى مع الطلب لطلب مدفوع، وكل صنف المتاح بتاعه وصل لحد التنبيه. الطلب من المورد بيحصل برّه السيستم؛ دي قايمة تبعتها أو تطبعها.', 'What we need to buy: everything bought per order for a paid order, and every stocked item at or under its warning level. Ordering from the supplier happens outside the system; this is a list to send or print.'))}
<div class="wtool"><div class="wchips" style="margin:0">${[[T('كله', 'All'), 8], [T('لطلبات مدفوعة', 'For paid orders'), 3], [T('قرب يخلص', 'Running low'), 5]].map(([x, c], i) => `<button class="wchip${i === 0 ? ' on' : ''}">${x} <small>${n(c)}</small></button>`).join('')}</div><span style="flex:1"></span><button class="btn">🖨️ ${T('اطبع', 'Print')}</button></div>
${[
  [NM.amal(), '01012345678', [
    buyRow(`${T('تيشيرت أسود 2XL', 'Black T-shirt 2XL')}<small>${code('1001-02-05')}</small>`, `${tg(T('محجوز أكتر من الموجود', 'Reserved beyond stock'), 'red')}<small>${T('على الرف ٠ · محجوز ٢ · الحد ٥', 'Shelf 0 · reserved 2 · warn at 5')}</small>`, n(7), ord('POD-1324')),
    buyRow(`${T('تيشيرت أسود L', 'Black T-shirt L')}<small>${code('1001-02-03')}</small>`, `${tg(T('قرب يخلص', 'Low'), 'amber')}<small>${T('متاح ١ · الحد ٥', 'Available 1 · warn at 5')}</small>`, n(10), ''),
    buyRow(`${T('تيشيرت كحلي 2XL', 'Navy T-shirt 2XL')}<small>${code('1001-04-05')}</small>`, `${tg(T('قرب يخلص', 'Low'), 'amber')}<small>${T('متاح ٣ · الحد ٥', 'Available 3 · warn at 5')}</small>`, n(5), ''),
    buyRow(`${T('تيشيرت أحمر M', 'Red T-shirt M')}<small>${code('1001-05-02')}</small>`, tg(T('بيتشترى مع الطلب', 'Bought per order'), 'violet'), n(1), ord('POD-1326')),
    buyRow(`${T('تيشيرت أبيض 3XL', 'White T-shirt 3XL')}<small>${code('1001-01-06')}</small>`, tg(T('بيتشترى مع الطلب', 'Bought per order'), 'violet'), n(1), ord('POD-1327')),
  ]],
  [NM.nasig(), '01198765432', [buyRow(`${T('هودي أسود L', 'Black hoodie L')}<small>${code('1003-01-03')}</small>`, tg(T('بيتشترى مع الطلب', 'Bought per order'), 'violet'), n(2), ord('POD-1323'))]],
  [NM.nile(), '01223344556', [buyRow(NM.film(), `${tg(T('قرب يخلص', 'Low'), 'amber')}<small>${T('٣ رول · الحد ٤', '3 rolls · warn at 4')}</small>`, T('٥ رول', '5 rolls'), '')]],
  [NM.haram(), '01555667788', [buyRow(NM.carton(), `${tg(T('قرب يخلص', 'Low'), 'amber')}<small>${T('٣٥ · الحد ٥٠', '35 · warn at 50')}</small>`, n(300), '')]],
].map(([sup, , rows]) => `<div class="wcard">
 <div class="whead"><h2>${sup}<small>${T('المورد المعتاد · آخر سعر وآخر شراء عند الحسابات', 'The usual supplier · last price and last purchase with Finance')}</small></h2><div class="wacts">${btn(`💬 ${T('ابعت القايمة واتساب', 'Send the list on WhatsApp')}`, 'btn-whatsapp')}</div></div>
 ${table([[T('الصنف', 'Item')], [T('ليه', 'Why')], [T('الكمية', 'Qty'), 'n'], [T('الطلب', 'Order')]], rows)}
</div>`).join('')}
<div class="rule"><span>ⓘ</span><span>${T('الكمية بتتكتب أول مرة = اللي ناقص للطلبات + لحد ما يعدّي حد التنبيه بشوية، وتقدر تغيّرها قبل ما تبعت. لما الحاجة توصل وتتعِد في «استلام»، السطر بيختفي لوحده، واللي اتشترى لطلب بيروح للطلب ده على طول.', 'The quantity starts as what the orders need + enough to pass the warning level, and you can change it before sending. Once it arrives and is counted in «Receive», the line goes away by itself, and what was bought for an order goes straight to that order.')}</span></div>`;

// ---------------------------------------------------------------- 8. the storekeeper's ticks in «الفريق والصلاحيات»
const TICKS = [
  ['شوف الكميات', 'See quantities', 1, 1, '', ''],
  ['شوف الأسعار وقيمة المخزون', 'See prices and stock value', 0, 0, '', ''],
  ['يستلم بضاعة', 'Receive goods', 1, 1, '', ''],
  ['يستلم قبل ما الفاتورة تتسجل', 'Receive before the bill is entered', 1, 1, '', ''],
  ['يصرف للإنتاج', 'Issue to production', 1, 1, '', ''],
  ['يصرف للتشغيل (مستلزمات وتغليف)', 'Bulk issue (supplies and packaging)', 1, 1, '', ''],
  ['يسلّم للورش ويستلم منها', 'Hand over to and take back from workshops', 1, 1, '', ''],
  ['يستلم مرتجعات العملاء', 'Take customer returns', 1, 1, '', ''],
  ['يضيف ويعدّل الأصناف', 'Add and edit stock items', 0, 0, '', ''],
  ['يحدد طريقة التوفير', 'Set the supply mode', 0, 1, 'اتغيّر', 'changed'],
  ['يطبع ملصقات QR', 'Print QR labels', 1, 1, '', ''],
  ['فروق الجرد محتاجة موافقة الإدارة', 'Count differences need Management\'s approval', 1, 1, '', ''],
  ['الهالك محتاج موافقة الإدارة', 'Waste needs Management\'s approval', 1, 1, '', ''],
];
const ticks = (phone) => `${proto()}
<p class="lead">${T('في «الفريق والصلاحيات»، تحت «كل دور بيشوف إيه وبيعمل إيه»: دور «المخزن» الجديد هو أول دور الإدارة بتعلّم صلاحياته بنفسها.', 'In «Team & permissions», under «What each role sees and does»: the new «Warehouse» role is the first role whose permissions Management ticks.')}</p>
<div class="g2">
 <div class="wcard">
  <div class="whead"><h2>${T('دور «المخزن» (أمين المخزن)', 'The «Warehouse» role (storekeeper)')}<small>${T('الإدارة بتعلّم وتشيل كل صلاحية. التغيير بيسري على كل اللي عندهم الدور ده من أول ما تحفظ.', 'Management ticks and unticks each one. A change applies to everyone with this role as soon as it is saved.')}</small></h2><span class="mg">${T('الإدارة بس', 'Management only')}</span></div>
  <div class="wrows">
   ${TICKS.map(([a, e, start, on, ca]) => `<div class="tick${ca ? ' changed' : ''}"><div><b>${T(a, e)}</b><small>${T(`البداية: ${start ? '✔' : '✘'}`, `Starting tick: ${start ? '✔' : '✘'}`)}${ca ? ` · ${tg(T('اتغيّر ولسه متحفظش', 'Changed, not saved'), 'amber')}` : ''}</small></div><span class="sw2${on ? ' on' : ''}" role="switch" aria-checked="${on ? 'true' : 'false'}"></span></div>`).join('')}
   <div class="tick"><div><b>${T('فرق ورشة (بايظ / ناقص)', 'A workshop gap (spoiled / missing)')}</b><small>${T('قرار الإدارة دايمًا، مش بيتغير', "Always Management's decision; can't be changed")}</small></div><span class="sw2 on lock"></span></div>
  </div>
  <div class="wacts" style="justify-content:flex-end;margin-top:12px"><button class="btn">${T('رجّع زي البداية', 'Back to the starting ticks')}</button><button class="btn btn-primary">${T('احفظ', 'Save')}</button></div>
 </div>
 <div class="stack">
  <div class="wcard">
   <h2>${T('لما أمين المخزن مش موجود', 'When the storekeeper is away')}<small>${T('ناس من التشغيل الإدارة بتعلّم عليهم يقدروا يصرفوا، والإذن بيتسجل باسمهم', 'Operations people Management ticks may issue, signed in their name')}</small></h2>
   <div class="wrows">
    <div class="tick"><div><b>${NM.karim()}</b><small>${T('التشغيل', 'Operations')}</small></div><span class="sw2 on"></span></div>
    <div class="tick"><div><b>${NM.ahmed()}</b><small>${T('التشغيل · التوصيل', 'Operations · delivery')}</small></div><span class="sw2"></span></div>
   </div>
  </div>
  <div class="wcard">
   <h2>${T('مين عنده الدور ده', 'Who has this role')}</h2>
   <div class="wrows">${row(`<span class="ico">👤</span>`, NM.keeper(), T('المخزن · من ١ ديسمبر', 'Warehouse · since 1 Dec'))}</div>
  </div>
  <div class="wcard dash">
   <h3>${T('الحسابات', 'Finance')}</h3>
   <p class="muted small" style="margin:0">${T('بتفضل ماسكة الفواتير والأسعار وقيمة المخزون ومطابقة الفاتورة على الاستلام.', 'Keeps the bills, the prices, the stock value and matching each bill to its receipt.')}</p>
  </div>
 </div>
</div>`;

// ---------------------------------------------------------------- 9. QR labels and the phone scan
const LABELS = [
  ['tee-w-m', T('تيشيرت أبيض M', 'White T-shirt M'), '1001-01-02', T('رف A1', 'Shelf A1')],
  ['tee-w-l', T('تيشيرت أبيض L', 'White T-shirt L'), '1001-01-03', T('رف A1', 'Shelf A1')],
  ['tee-b-m', T('تيشيرت أسود M', 'Black T-shirt M'), '1001-02-02', T('رف A3', 'Shelf A3')],
  ['tee-b-l', T('تيشيرت أسود L', 'Black T-shirt L'), '1001-02-03', T('رف A3', 'Shelf A3')],
  ['tee-n-m', T('تيشيرت كحلي M', 'Navy T-shirt M'), '1001-04-02', T('رف A4', 'Shelf A4')],
  ['mug', T('مج سيراميك أبيض 11oz', 'White ceramic mug 11oz'), '1006-01-01', T('رف C1', 'Shelf C1')],
  ['film', NM.film(), 'S-DTF-60', T('رف D2', 'Shelf D2')],
  ['carton', NM.carton(), 'P-CTN-20', T('رف E1', 'Shelf E1')],
  ['ready', NM.ready(), 'R-1006-0042', T('رف F1 · جاهز', 'Shelf F1 · ready')],
];
const labels = (phone) => `${head('qr', T('ملصق على كل رف وكل كرتونة: اسم الصنف، المقاس واللون، الكود والـ QR. أي شاشة استلام أو صرف أو جرد بتفتح كاميرا الموبايل، والمسح بيختار الصنف والمقاس واللون.', 'A label on every shelf and box: the item, size and colour, the code and a QR. The receive, issue, return and count screens open the phone camera; a scan picks the item, size and colour.'))}
<div class="g2">
 <div class="wcard">
  <div class="whead"><h2>${T('ورقة ملصقات', 'Label sheet')}<small>${T('A4 · ٢١ ملصق (٣ × ٧) · أو طابعة ملصقات ٥٠×٣٠ مم', 'A4 · 21 labels (3 × 7) · or a 50×30 mm label printer')}</small></h2><div class="wacts">${btn(T('اختار الأصناف', 'Choose items'))}${btn(`🖨️ ${T('اطبع', 'Print')}`, 'btn-dark')}</div></div>
  <div class="wchips">${[T('ورق A4', 'A4 sheet'), T('طابعة ملصقات', 'Label printer')].map((x, i) => `<button class="wchip${i === 0 ? ' on' : ''}">${x}</button>`).join('')}</div>
  <div class="sheet">${LABELS.map(([k, name, c, shelf]) => `<div class="lab">${qr(k)}<div><b>${name}</b><code>${c}</code><small>${shelf}</small></div></div>`).join('')}</div>
  <p class="wcap">${T('٩ من ٢١ · الباقي فاضي للطبعة الجاية', '9 of 21 · the rest stay blank for next time')}</p>
 </div>
 <div class="wcard">
  <h2>${T('المسح من الموبايل', 'Scanning with a phone')}<small>${T('من شاشة الجرد مثلًا', 'From the count screen, for example')}</small></h2>
  <div style="display:flex;justify-content:center">
   <div class="phone">
    <div class="cam"><div class="wbar"><span>✕</span><span>${T('امسح الملصق', 'Scan the label')}</span><span>🔦</span></div><div class="frame"><div class="lbl">${qr('tee-b-l', 92)}</div></div></div>
    <div class="res">
     <span class="tg green">✓ ${T('اتقرى', 'Read')}</span>
     <p style="margin:8px 0 2px"><b>${T('تيشيرت قطن سادة · أسود · L', 'Plain cotton T-shirt · black · L')}</b></p>
     <p class="muted small" style="margin:0 0 10px">${code('1001-02-03')} · ${T('رف A3', 'shelf A3')}</p>
     <span class="f">${T('العدد على الرف', 'Count on the shelf')}</span>
     <span class="win big focus" style="margin-bottom:10px">|</span>
     <div class="wacts"><button class="btn" style="flex:1">${T('امسح التاني', 'Scan next')}</button><button class="btn btn-primary" style="flex:1">${T('تمام', 'Done')}</button></div>
    </div>
   </div>
  </div>
  <ul class="wsteps" style="margin-top:14px">
   <li><i>📷</i><span>${T('الكاميرا بتفتح من زرار «امسح» في الاستلام والصرف والمرتجع والجرد.', 'The camera opens from the «Scan» button in receive, issue, return and count.')}</span></li>
   <li><i>🔤</i><span>${T('من غير كاميرا: الدور بالاسم أو الكود شغال في كل مكان.', 'Without a camera: searching by name or code works everywhere.')}</span></li>
  </ul>
 </div>
</div>`;

const SCREENS = [
  { n: 1, id: 'home', title: { ar: 'المخزن', en: 'Warehouse' }, html: (l, p) => { L = l; return `<div class="whm">${home(p)}</div>`; } },
  { n: 2, id: 'items', title: { ar: 'المخزن', en: 'Warehouse' }, html: (l, p) => { L = l; return `<div class="whm">${items(p)}</div>`; } },
  { n: 3, id: 'receive', title: { ar: 'المخزن', en: 'Warehouse' }, html: (l, p) => { L = l; return `<div class="whm">${receive(p)}</div>`; } },
  { n: 4, id: 'issue', title: { ar: 'المخزن', en: 'Warehouse' }, html: (l, p) => { L = l; return `<div class="whm">${issue(p)}</div>`; } },
  { n: 5, id: 'workshop', title: { ar: 'المخزن', en: 'Warehouse' }, html: (l, p) => { L = l; return `<div class="whm">${workshop(p)}</div>`; } },
  { n: 6, id: 'count', title: { ar: 'المخزن', en: 'Warehouse' }, html: (l, p) => { L = l; return `<div class="whm">${count(p)}</div>`; } },
  { n: 7, id: 'tobuy', title: { ar: 'المخزن', en: 'Warehouse' }, html: (l, p) => { L = l; return `<div class="whm">${buy(p)}</div>`; } },
  { n: 8, id: 'ticks', tab: 'staff', title: { ar: 'الفريق والصلاحيات', en: 'Team & permissions' }, html: (l, p) => { L = l; return `<div class="whm">${ticks(p)}</div>`; } },
  { n: 9, id: 'qr', title: { ar: 'المخزن', en: 'Warehouse' }, html: (l, p) => { L = l; return `<div class="whm">${labels(p)}</div>`; } },
];
module.exports = { SCREENS };
