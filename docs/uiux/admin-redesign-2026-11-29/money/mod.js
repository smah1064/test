// Mock-up only: the money and management screens inside the new layout. Nothing is saved or sent.
// Accounts, Coupons, Customers, Approvals / My requests, Team and roles, Activity log, Rights requests, Private preview, Backups.
// Reads the real lists from the dashboard's own API (the page's sign-in) and draws each screen again with the shell's shared
// parts next to the real one (the real section stays in the page, hidden). Every row is the copy's own. Two things are
// pretend: one flagged row in Approvals (a transfer more than 5% over the amount due) and the "backup being made" card.
//   window.__nm = { role, state }  (optional, before this file runs)     window.__nmSet(patch)  changes the state and redraws
(function () {
  if (window.__nmSet) { window.__nmSet({}); return; }
  const ar = (document.documentElement.lang || 'ar') !== 'en';
  const T = (a, e) => (ar ? a : e);
  const POD = window.POD || {};
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const N = (n) => (ar ? String(n).replace(/\d/g, (c) => '٠١٢٣٤٥٦٧٨٩'[c]) : String(n));
  const NUM = (n) => (POD.num ? POD.num(n) : N(n));
  const M = (n) => (POD.money ? POD.money(Number(n) || 0) : N(n));
  const tr = (v) => (v && typeof v === 'object' ? (ar ? v.ar || v.en : v.en || v.ar) || '' : v == null ? '' : String(v));
  const SEP = ar ? '، ' : ' · ';
  const latin = (s) => (POD.latinDigits ? POD.latinDigits(s) : String(s));
  const ltr = (s) => `<bdi dir="ltr">${esc(s)}</bdi>`;
  const set = (patch) => `data-set="${esc(JSON.stringify(patch))}"`;
  // Arabic counts: one, two, 3 to 10, 11 and up.
  const cnt = (n, f) => { const k = n === 1 ? 0 : n === 2 ? 1 : n % 100 >= 3 && n % 100 <= 10 ? 2 : 3; return (ar ? f.ar[k] : n === 1 ? f.en[0] : f.en[1]).replace('{n}', NUM(n)); };
  const C = {
    order: { ar: ['طلب واحد', 'طلبين', '{n} طلبات', '{n} طلب'], en: ['1 order', '{n} orders'] },
    item: { ar: ['قطعة واحدة', 'قطعتين', '{n} قطع', '{n} قطعة'], en: ['1 item', '{n} items'] },
    product: { ar: ['منتج واحد', 'منتجين', '{n} منتجات', '{n} منتج'], en: ['1 product', '{n} products'] },
    time: { ar: ['مرة واحدة', 'مرتين', '{n} مرات', '{n} مرة'], en: ['once', '{n} times'] },
    visit: { ar: ['زيارة واحدة', 'زيارتين', '{n} زيارات', '{n} زيارة'], en: ['1 visit', '{n} visits'] },
    line: { ar: ['سطر واحد', 'سطرين', '{n} سطور', '{n} سطر'], en: ['1 entry', '{n} entries'] },
  };
  const P = {
    plus: '<path d="M12 5v14M5 12h14"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    down: '<path d="M12 4v12"/><path d="M6 11l6 6 6-6"/><path d="M5 20h14"/>', lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',
    chev: '<path d="M6 9l6 6 6-6"/>', copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 012-2h9"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>', phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/>',
    check: '<path d="M5 12l5 5 9-10"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  };
  const I = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;

  const O = window.__nm || {};
  const role = O.role || (document.querySelector('.na-side [data-go="staff"]') ? 'owner' : document.querySelector('.na-side [data-go="accounts"]') ? 'finance' : document.querySelector('.na-side [data-go="queue"]') ? 'operations' : 'catalogue');
  const owner = role === 'owner';
  const myName = ((document.querySelector('.na-me b') || {}).textContent || '').trim() || T('شريف', 'Sherif');
  const phone = () => window.matchMedia('(max-width: 999px)').matches;
  const S = Object.assign({
    part: 'overview', period: 'month', accOpen: '', accGone: false, priceQ: '', priceCat: 'all', priceShown: 50, priceOpen: '', edits: {}, expForm: false,
    cpFilter: 'all', cpForm: false, cpLimits: false, cuQ: '', cuCredit: '', cuDir: 'add', cuAmount: '', cuWhy: '', apView: 'pending', stOpen: '', stAdd: false, stLink: false, acWho: '', acDays: 'all', rtView: 'open', pvCode: false, bkMaking: false,
    dialog: null, toast: null,
    sample: { overLimit: true },
  }, O.state || {});
  S.sample = Object.assign({ overLimit: true }, (O.state || {}).sample || {});
  const D = { acc: null, pricing: null, coupons: null, customers: null, staff: null, activity: null, approvals: null, rights: null, preview: null, backups: null, dlv: null, pay: null };

  // ---------- the views: one next to each real section ----------
  const TABS = ['accounts', 'coupons', 'customers', 'approvals', 'staff', 'activity', 'rights', 'preview', 'backup'];
  const views = {};
  for (const id of TABS) {
    const real = document.getElementById('tab-' + id); if (!real) continue;
    real.classList.add('nm-src');
    const v = document.createElement('section'); v.className = 'nm-view'; v.id = 'nm-' + id; real.insertAdjacentElement('afterend', v); views[id] = v;
  }
  let layer = document.getElementById('nm-layer'); if (!layer) { layer = document.createElement('div'); layer.id = 'nm-layer'; document.body.appendChild(layer); }

  // ---------- shared pieces ----------
  const head = (title, purpose) => `<header class="na-head"><h1>${esc(title)}</h1><p>${purpose}</p></header>`;
  const tag = (cls, text) => `<span class="na-tag ${cls}">${esc(text)}</span>`;
  const chip = (label, patch, on, n) => `<button type="button" class="na-chip${on ? ' on' : ''}" aria-pressed="${on ? 'true' : 'false'}" ${set(patch)}>${esc(label)}${n === undefined ? '' : `<small>${NUM(n)}</small>`}</button>`;
  const empty = (title, text, action) => `<div class="na-empty"><b>${esc(title)}</b><span>${text}</span>${action ? `<div class="nm-empty-act">${action}</div>` : ''}</div>`;
  const find = (ph, value, key) => `<label class="na-find">${I('search')}<input type="search" placeholder="${esc(ph)}" value="${esc(value || '')}" data-q="${key}" autocomplete="off"></label>`;
  const dlg = (d) => ({ dialog: d });
  const wait = () => tag('amber', T('مستني موافقة الإدارة', 'Waiting for Management'));
  const timeOf = (iso) => { try { return new Date(iso).toLocaleTimeString(ar ? 'ar-EG' : 'en-GB', { timeZone: 'Africa/Cairo', hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } };
  const dayOf = (iso) => { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso)); } catch (e) { return String(iso).slice(0, 10); } };
  const dayName = (ymd, year) => { try { return new Date(ymd + 'T12:00:00Z').toLocaleDateString(ar ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC', ...(year ? { year: 'numeric' } : {}) }); } catch (e) { return ymd; } };
  const shortDay = (iso) => { try { return new Date(iso).toLocaleDateString(ar ? 'ar-EG' : 'en-GB', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'long' }); } catch (e) { return ''; } };
  const when = (iso) => `${shortDay(iso)}${SEP}${timeOf(iso)}`;
  const today = () => dayOf(new Date().toISOString());
  const dateBox = (d) => d.toLocaleDateString(ar ? 'ar-EG' : 'en-GB', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'numeric', year: 'numeric' });
  const ago = (days, h, m) => { const d = new Date(); d.setUTCDate(d.getUTCDate() - days); d.setUTCHours(h, m, 0, 0); return d.toISOString(); };
  // today's own words where the live dashboard already has them (the text given here is used if the key is not there)
  const tt = (key, fb, params) => { let s = ''; try { s = POD.t ? POD.t(key, params) : ''; } catch (e) { s = ''; } return s && s !== key ? s : (fb === undefined ? '' : fb); };
  const plural = (base, n) => { try { const s = POD.plural ? POD.plural(base, n) : ''; return s && s.indexOf(base) !== 0 ? s : ''; } catch (e) { return ''; } };
  // a line the server wrote (activity, approvals): its isolates kept, no "#" before an order number and the number left to
  // right; in Arabic no "·" and no long dash between parts (a raised dot next to a number reads as a zero: finding A20)
  const said = (s) => esc(ar ? String(s).replace(/ [·—] /g, '، ') : String(s)).replace(/#?(POD-\d+)/g, '<bdi dir="ltr" class="nm-ord">$1</bdi>');
  // what someone typed (a note, a reason)
  const text = (s) => esc(String(s == null ? '' : s)).replace(/#?(POD-\d+)/g, '<bdi dir="ltr" class="nm-ord">$1</bdi>');
  // a person as the server names them ("owner" is the shared emergency sign-in)
  const who = (x) => (!x ? '' : typeof x === 'string' ? (x === 'owner' ? ROLE.owner : x) : x.id === 'owner' || x.name === 'owner' ? ROLE.owner : x.name || '');
  const team = () => (D.staff && D.staff.staff) || [];
  // a team member's own changes that still wait for Management (drawn for the role this page shows)
  const waitingOf = (action) => (owner ? [] : ((D.approvals && D.approvals.approvals) || []).filter((a) => a.status === 'pending' && a.action === action && (a.roles || []).includes(role)));
  const withdrawD = (what) => dlg({ title: T('تسحب الطلب ده؟', 'Withdraw this request?'), text: `${what} ${T('التعديل مش هيتعمل، والإدارة مش هتشوفه.', 'The change will not be made, and Management will not see it.')}`, ok: T('اسحب الطلب', 'Withdraw the request'), toast: T('الطلب اتسحب.', 'The request is withdrawn.') });

  // =====================================================================================================
  // 1. Accounts
  // =====================================================================================================
  const PERIODS = [['month', T('الشهر ده', 'This month')], ['lastMonth', T('الشهر اللي فات', 'Last month')], ['year', T('السنة دي', 'This year')], ['all', T('كل الوقت', 'All time')], ['custom', T('اختار تواريخ', 'Choose dates')]];
  function range(p) {
    const t = today(); const [Y, Mo] = t.split('-').map(Number); const p2 = (n) => String(n).padStart(2, '0');
    if (p === 'month') return [`${Y}-${p2(Mo)}-01`, t];
    if (p === 'lastMonth') { const [ly, lm] = Mo === 1 ? [Y - 1, 12] : [Y, Mo - 1]; return [`${ly}-${p2(lm)}-01`, `${ly}-${p2(lm)}-${p2(new Date(Date.UTC(ly, lm, 0)).getUTCDate())}`]; }
    if (p === 'year') return [`${Y}-01-01`, t];
    return ['', ''];
  }
  const periodChips = () => `<div class="na-chips">${PERIODS.map(([id, label]) => chip(label, { period: id }, S.period === id)).join('')}</div>`;
  const paidLabel = () => ({ month: T('اتدفع الشهر ده', 'Paid this month'), lastMonth: T('اتدفع الشهر اللي فات', 'Paid last month'), year: T('اتدفع السنة دي', 'Paid this year'), all: T('اتدفع لحد دلوقتي', 'Paid so far'), custom: T('اتدفع في الأيام دي', 'Paid in these days') }[S.period]);

  function vAccounts() {
    const parts = [['overview', T('الأرباح والطلبات', 'Profit and orders'), T('الأرباح', 'Profit')], ['prices', T('الأسعار والتكاليف', 'Prices and costs'), T('الأسعار', 'Prices')], ['expenses', T('المصروفات', 'Expenses'), T('المصروفات', 'Expenses')]];
    if (owner) parts.push(['settings', T('إعدادات التوصيل والدفع', 'Delivery and payment settings'), T('الإعدادات', 'Settings')]);
    const nav = `<div class="na-parts" role="tablist" style="--n:${parts.length}">${parts.map(([id, label, short]) => `<button type="button" role="tab" class="na-part${S.part === id ? ' on' : ''}" aria-selected="${S.part === id}" ${set({ part: id })}><span class="full">${esc(label)}</span><span class="short">${esc(short)}</span></button>`).join('')}</div>`;
    const sent = !owner ? `<p class="na-note">${T('أي تعديل منك على التكاليف أو المصروفات بيتبعت للإدارة للموافقة، وبتتابعه من «طلباتي للموافقة». أسعار البيع للإدارة بس.', 'Your changes to costs and expenses go to Management for approval; follow them under "My requests". Selling prices are Management\'s alone.')}</p>` : '';
    const body = S.part === 'prices' ? accPrices() : S.part === 'expenses' ? accExpenses() : S.part === 'settings' && owner ? accSettings() : accOverview();
    return head(T('الحسابات', 'Accounts'), T('اللي اتدفع واللي لسه، وبعدها المبيعات والتكاليف والربح.', 'What was paid and what is still unpaid, then sales, costs and profit.')) + nav + sent + body;
  }

  function accOverview() {
    const r = D.acc; if (!r) return `<p class="na-note">${T('ثانية واحدة…', 'One moment…')}</p>`;
    const t = r.totals; const rough = t.missingCosts > 0;
    const approx = rough ? ` ${tag('', T('تقريبي', 'approximate'))}` : '';
    const line = (label, subs, value, cls) => `<div class="${cls || ''}"><span>${label}${[].concat(subs || []).filter(Boolean).map((s) => `<small>${s}</small>`).join('')}</span><span class="v">${value}</span></div>`;
    // (today's own words for refunds, cancelled orders and money to give back: acc.refundsOff, acc.cancelledCount, acc.refundDue)
    const toRefund = t.refundDue > 0 ? `<p class="na-note warn nm-refund"><b>${esc(tt('acc.refundDue', T('لازم يرجع', 'To refund')))}: ${M(t.refundDue)}</b><span>${esc(tt('acc.refundDueSub', T('طلبات مدفوعة واتلغت، لسه فلوسها مارجعتش', 'Paid orders that were cancelled, not refunded yet')))}</span></p>` : '';
    const kpis = `<div class="nm-kwrap"><div class="na-kpis">
      <div class="na-kpi"><span>${esc(paidLabel())}</span><b>${M(t.paid || 0)}</b><small>${T('فلوس دخلت فعلًا', 'Money that actually came in')}</small></div>
      <div class="na-kpi"><span>${T('لسه ما اتدفعش', 'Not paid yet')}</span><b>${M(t.unpaid || 0)}</b><small>${t.unpaid ? `<button type="button" class="link-btn" data-nmgo="orders">${T('شوف الطلبات دي', 'See these orders')}</button>` : T('مفيش طلبات مستنية دفع', 'No orders are waiting for payment')}</small></div>
    </div>${toRefund}</div>`;
    const statement = `<div class="na-card nm-st"><h2 class="na-h2">${T('المبيعات والربح', 'Sales and profit')}</h2><div class="na-sum nm-sum">
      ${line(T('المبيعات (شامل الشحن)', 'Sales (including shipping)'), [`${cnt(t.orders, C.order)}${SEP}${cnt(t.items, C.item)}`, t.refunds > 0 ? esc(tt('acc.refundsOff', '', { v: M(t.refunds) })) : '', t.cancelled > 0 ? esc(plural('acc.cancelledCount', t.cancelled)) : ''], M(t.revenue))}
      ${line(T('تكلفة المنتجات والتنفيذ', 'Product and making costs'), T('الخام + الطباعة أو الحفر + التغليف', 'blank + printing or engraving + packaging'), M(t.itemCost))}
      ${line(T('تكلفة الشحن (المندوب)', 'Shipping cost (courier)'), T('العملاء دفعوا ', 'Customers paid ') + M(t.shippingCharged) + T(' شحن', ' for shipping'), M(t.shippingCost))}
      ${line(T('إجمالي الربح', 'Gross profit') + approx, '', M(t.grossProfit), 't' + (rough ? ' rough' : ''))}
      ${line(T('المصروفات', 'Expenses'), '', M(t.expenses))}
      ${line(T('صافي الربح', 'Net profit') + approx, '', M(t.netProfit), 't net' + (rough ? ' rough' : ''))}
    </div>${rough ? `<p class="na-note">${T('الربح تقريبي: ', 'Profit is approximate: ')}${cnt(t.missingCosts, C.item)}${T(' اتباعت من غير تكاليف متسجلة، فتكلفتها محسوبة صفر. ', ' sold with no costs filled in, so their cost counts as 0. ')}<button type="button" class="link-btn" ${set({ part: 'prices', priceCat: 'nocost' })}>${T('سجّل التكاليف', 'Fill in the costs')}</button></p>` : ''}</div>`;
    const prodRows = r.products.map((p) => [tr(p.productName), NUM(p.units), M(p.sales), M(p.cost), M(p.profit)]);
    const PH = [T('المنتج', 'Product'), T('المباع', 'Sold'), T('المبيعات', 'Sales'), T('التكلفة', 'Cost'), T('الربح', 'Profit')];
    const byProduct = `<div class="na-card nm-bp"><h2 class="na-h2">${T('حسب المنتج', 'By product')}</h2>${!r.products.length ? `<p class="muted" style="margin:0">${T('مفيش طلبات في الفترة دي.', 'No orders in this period.')}</p>` : phone()
      ? `<div class="nm-rows">${prodRows.map((c) => `<div class="nm-prow"><b>${esc(c[0])}</b><b class="${rough ? 'rough' : ''}">${c[4]}</b><span>${PH[1]}: ${c[1]}${SEP}${PH[2]}: ${c[2]}</span><span>${PH[4]}</span><span>${PH[3]}: ${c[3]}</span></div>`).join('')}</div>`
      : `<table class="nm-table"><thead><tr>${PH.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${prodRows.map((c) => `<tr><td><b>${esc(c[0])}</b></td><td>${c[1]}</td><td>${c[2]}</td><td>${c[3]}</td><td class="${rough ? 'rough' : ''}">${c[4]}</td></tr>`).join('')}</tbody></table>`}</div>`;
    const costBox = (o) => `<div class="nm-costs">${o.items.map((i) => `<label><span>${esc(tr(i.productName))}${SEP}${esc(tr(i.size && i.size.label))}${SEP}${M(i.price)}<small>${T('التكلفة الحقيقية للقطعة', 'Real cost of this item')}</small></span><input type="text" inputmode="decimal" dir="ltr" placeholder="${N(i.cost)}"></label>`).join('')}
      <label><span>${T('الشحن', 'Shipping')}<small>${T('اللي المندوب أخده فعلًا', 'What the courier really charged')}</small></span><input type="text" inputmode="decimal" dir="ltr" placeholder="${N(o.shippingCost)}"></label>
      <p class="nm-hint">${T('سيبها فاضية عشان تتحسب من «الأسعار والتكاليف». بتتحفظ أول ما تخرج من الخانة', 'Leave a box empty to use "Prices and costs". Saved when you leave the box')}${owner ? '.' : T('، وبتتبعت للإدارة للموافقة.', ', then sent to Management for approval.')}</p></div>`;
    const orders = r.orders.slice(0, 50);
    const names = (o) => { const m = new Map(); o.items.forEach((i) => { const n = tr(i.productName); m.set(n, (m.get(n) || 0) + 1); }); return [...m].map(([n, k]) => esc(n) + (k > 1 ? ` × ${NUM(k)}` : '')); };
    const OH = [T('الطلب', 'Order'), T('المنتجات', 'Items'), T('قيمة الطلب', 'Order value'), T('التكلفة', 'Cost'), T('تكلفة الشحن', 'Shipping cost'), T('الربح', 'Profit')];
    const st = (o) => (o.status === 'shipped' ? T('اتشحن', 'shipped') : T('لسه ما اتشحنش', 'not shipped yet'));
    const back = (o) => (o.refunded > 0 ? `<small class="nm-back">${esc(tt('acc.refundedRow', '', { v: M(o.refunded) }))}</small>` : '');
    const btn = (o) => `<button type="button" class="btn btn-sm" ${set({ accOpen: S.accOpen === o.id ? '' : o.id })}>${S.accOpen === o.id ? T('إغلاق', 'Close') : T('التكاليف', 'Costs')}</button>`;
    const orderList = !orders.length ? empty(T('مفيش طلبات في الفترة دي', 'No orders in this period'), T('غيّر الفترة من فوق.', 'Change the period above.')) : phone()
      ? `<div class="na-list">${orders.map((o) => `<div class="nm-pitem${S.accOpen === o.id ? ' open' : ''}"><button type="button" class="nm-phead" aria-expanded="${S.accOpen === o.id}" ${set({ accOpen: S.accOpen === o.id ? '' : o.id })}><span><b>${ltr(o.number)} <i>${esc(shortDay(o.createdAt))}${SEP}${st(o)}</i></b><small>${names(o).join(SEP)}</small><small>${OH[2]} ${M(o.total)}${SEP}${OH[5]} <b class="${rough ? 'rough' : ''}">${M(o.profit)}</b></small>${back(o)}</span>${I('chev')}</button>${S.accOpen === o.id ? `<div class="nm-pform">${costBox(o)}</div>` : ''}</div>`).join('')}</div>`
      : `<div class="na-list"><table class="nm-table nm-orders"><thead><tr>${OH.map((h) => `<th>${h}</th>`).join('')}<th></th></tr></thead><tbody>${orders.map((o) => `<tr><td><b>${ltr(o.number)}</b><small>${esc(shortDay(o.createdAt))}${SEP}${st(o)}</small></td><td>${names(o).join('<br>')}</td><td>${M(o.total)}<small>${T('شامل ', 'incl. ')}${M(o.shipping)}${T(' شحن', ' shipping')}</small>${back(o)}</td><td>${M(o.itemCost)}</td><td>${M(o.shippingCost)}</td><td class="${rough ? 'rough' : ''}"><b>${M(o.profit)}</b></td><td class="end">${btn(o)}</td></tr>${S.accOpen === o.id ? `<tr class="open"><td colspan="7">${costBox(o)}</td></tr>` : ''}`).join('')}</tbody></table></div>`;
    // the period's cancelled orders: not in the figures, listed apart with what happened to their money
    const gone = r.cancelled || [];
    const goneTag = (c) => (c.paid ? (c.refunded >= c.total ? tag('', T('اترجعت فلوسه', 'Refunded')) : tag('amber', T('مدفوع ولسه ما رجعش', 'Paid, not refunded yet'))) : tag('', T('ما كانش مدفوع', 'Was not paid')));
    const cancelled = !gone.length ? '' : `<details class="na-fold nm-gone"${S.accGone ? ' open' : ''}><summary><span class="nm-gt">${T('الطلبات اللي اتلغت في الفترة دي', 'Orders cancelled in this period')}<small>${cnt(gone.length, C.order)}${SEP}${T('مش محسوبة في الأرقام اللي فوق', 'not counted in the figures above')}</small></span>${I('chev')}</summary><div class="in">${gone.map((c) => `<div class="nm-grow"><span><b>${ltr(c.number)}</b> <bdi>${esc(c.customer || '')}</bdi><small>${esc(shortDay(c.createdAt))}${c.reason ? `${SEP}<bdi>${esc(c.reason)}</bdi>` : ''}</small></span><span class="e">${M(c.total)} ${goneTag(c)}</span></div>`).join('')}</div></details>`;
    const excel = `<button type="button" class="btn na-main nm-quiet" ${set({ toast: { text: T('الملف بينزل: شوف التحميلات في المتصفح.', 'The file is downloading: see your browser\'s downloads.') } })}>${I('down')}<span>${T('نزّل ملف إكسل', 'Download for Excel')}</span></button>`;
    return `<div class="na-toolbar">${periodChips()}${phone() ? '' : excel}</div>
      ${S.period === 'custom' ? `<div class="nm-dates"><label>${T('من', 'From')}<input type="text" placeholder="${T('يوم/شهر/سنة', 'dd/mm/yyyy')}" dir="${ar ? 'rtl' : 'ltr'}"></label><label>${T('لحد', 'To')}<input type="text" placeholder="${T('يوم/شهر/سنة', 'dd/mm/yyyy')}" dir="${ar ? 'rtl' : 'ltr'}"></label></div>` : ''}
      <div class="nm-over">${kpis}${statement}${byProduct}</div>
      <div><h2 class="na-h2">${T('الطلبات', 'Orders')} <small class="nm-h2s">${T('الربح = قيمة الطلب − تكلفة المنتج والتنفيذ − تكلفة الشحن', 'Profit = order value − product and making cost − shipping cost')}</small></h2>${orderList}</div>${cancelled}${phone() ? `<div class="na-toolbar">${excel}</div>` : ''}`;
  }

  // ---- prices and costs ----
  const KEYS = [['basePrice', T('السعر', 'Price'), T('سعر البيع', 'Selling price')], ['extraSidePrice', T('+ كل وجه إضافي', '+ each extra side'), T('+ كل وجه إضافي', '+ each extra side')], ['blank', T('المنتج الخام', 'Blank product'), T('المنتج الخام', 'Blank product')], ['printFirst', T('تنفيذ أول وجه', 'Making, 1st side'), T('التنفيذ (أول وجه)', 'Making (1st side)')], ['printExtra', T('تنفيذ وجه إضافي', 'Making, extra side'), T('التنفيذ (كل وجه إضافي)', 'Making (each extra side)')], ['embroidery', T('تطريز', 'Embroidery'), T('تطريز', 'Embroidery')], ['other', T('تغليف وأخرى', 'Packaging, other'), T('تغليف وأخرى', 'Packaging and other')]];
  const SELL = new Set(['basePrice', 'extraSidePrice']);
  const saved = (p, k) => (k === 'basePrice' ? p.basePrice : k === 'extraSidePrice' ? p.extraSidePrice : (p.costs || {})[k] || 0);
  const has = (p, k) => (k === 'extraSidePrice' || k === 'printExtra' ? p.sideCount > 1 : k === 'embroidery' ? Boolean(p.embroidered) : true);
  const typed = (p, k) => (S.edits[p.id] && S.edits[p.id][k] !== undefined ? S.edits[p.id][k] : null);
  const val = (p, k) => { const v = typed(p, k); return v === null ? Number(saved(p, k)) : Number(latin(v).replace(/[^\d.\-]/g, '')); };
  const edited = (p) => Boolean(S.edits[p.id] && Object.keys(S.edits[p.id]).length);
  const unsaved = () => Object.keys(S.edits).filter((id) => S.edits[id] && Object.keys(S.edits[id]).length).length;
  function profitOf(p) {
    if (!p.costsSet && !edited(p)) return null;
    const ref = (p.sizes || []).find((z) => z.id === p.refSize) || (p.sizes || [])[0] || {};
    const price = val(p, 'basePrice') + (ref.surcharge || 0); const cost = val(p, 'blank') + (ref.costExtra || 0) + val(p, 'printFirst') + val(p, 'other');
    if (![price, cost].every(Number.isFinite)) return null;
    return { profit: price - cost, margin: price ? Math.round(((price - cost) / price) * 100) : 0 };
  }
  const priceBox = (p, k, id) => {
    if (!has(p, k)) return '<span class="nm-none">—</span>';
    const locked = SELL.has(k) && !owner; const t = typed(p, k);
    return `<input type="text" inputmode="decimal" autocomplete="off" dir="ltr" ${id ? `id="${id}"` : ''} value="${esc(N(t === null ? saved(p, k) : latin(t)))}" data-price="${esc(p.id)}" data-k="${k}"${locked ? ' disabled' : ''}${t !== null ? ' class="ed"' : ''}>`;
  };
  function priceList() {
    const d = D.pricing; if (!d) return '';
    const q = (S.priceQ || '').trim().toLowerCase();
    const cats = d.categories; const idx = Object.fromEntries(cats.map((c, i) => [c.id, i]));
    const hit = (p) => (S.priceCat === 'all' || (S.priceCat === 'nocost' ? !p.costsSet : p.category === S.priceCat)) && (!q || [p.name && p.name.ar, p.name && p.name.en, p.id].some((x) => String(x || '').toLowerCase().includes(q)));
    const all = d.products.filter((p) => hit(p) || edited(p)).sort((a, b) => (idx[a.category] ?? 99) - (idx[b.category] ?? 99));
    const list = all.slice(0, S.priceShown);
    if (!all.length) return empty(T('مفيش منتج بالاسم ده', 'No product by that name'), T('جرّب اسم تاني، أو شيل الفلتر.', 'Try another name, or clear the filter.'), `<button type="button" class="btn" ${set({ priceQ: '', priceCat: 'all' })}>${T('اعرض كل المنتجات', 'Show all products')}</button>`);
    const name = (p) => `<b>${esc(tr(p.name))}</b>`;
    const marks = (p) => `${edited(p) ? tag('amber', T('لسه ما اتحفظش', 'Not saved yet')) : !p.costsSet ? tag('', T('من غير تكاليف', 'No costs yet')) : ''}`;
    const prof = (p) => { const x = profitOf(p); return x ? `<b>${M(x.profit)}</b><small>${NUM(x.margin)}${ar ? '٪' : '%'}</small>` : '<span class="nm-none">—</span>'; };
    const sizes = (p) => ((p.sizes || []).length > 1 ? `<button type="button" class="link-btn nm-sizes">${T('حسب المقاس', 'By size')} (${NUM(p.sizes.length)})</button>` : '');
    let out = ''; let cat = '';
    if (phone()) {
      for (const p of list) {
        if (p.category !== cat) { out += `${cat ? '</div>' : ''}<h3 class="nm-cat">${esc(tr((cats[idx[p.category]] || {}).name))}</h3><div class="na-list">`; cat = p.category; }
        const open = S.priceOpen === p.id; const x = profitOf(p);
        out += `<div class="nm-pitem${open ? ' open' : ''}${edited(p) ? ' ed' : ''}"><button type="button" class="nm-phead" aria-expanded="${open}" ${set({ priceOpen: open ? '' : p.id })}><span>${name(p)}<small>${T('سعر البيع ', 'Selling price ')}${M(val(p, 'basePrice'))}${x ? `${SEP}${T('ربح القطعة ', 'profit per piece ')}${M(x.profit)}` : ''}</small></span>${marks(p)}${I('chev')}</button>${open ? `<div class="nm-pform">
          <div class="nm-pair">${KEYS.filter(([k]) => SELL.has(k) && has(p, k)).map(([k, , long]) => `<label>${long}${priceBox(p, k)}</label>`).join('')}</div>${!owner ? `<p class="nm-hint">${I('lock')} ${T('أسعار البيع للإدارة بس.', 'Selling prices are Management\'s alone.')}</p>` : ''}
          <h4>${T('التكاليف على القطعة (ج.م)', 'Costs per piece (EGP)')}</h4>
          <div class="nm-pair">${KEYS.filter(([k]) => !SELL.has(k) && has(p, k)).map(([k, , long]) => `<label>${long}${priceBox(p, k)}</label>`).join('')}</div>
          <p class="nm-profit">${T('الربح في القطعة: ', 'Profit per piece: ')}${x ? `<b>${M(x.profit)}</b> (${NUM(x.margin)}${ar ? '٪' : '%'})` : T('هيتحسب لما تكتب التكاليف', 'shows once the costs are typed')}</p>${sizes(p)}</div>` : ''}</div>`;
      }
      out = `<div class="nm-plist">${out}${cat ? '</div>' : ''}</div>`;
    } else {
      for (const p of list) {
        if (p.category !== cat) { cat = p.category; out += `<tr class="cat"><td colspan="9">${esc(tr((cats[idx[cat]] || {}).name))}</td></tr>`; }
        out += `<tr class="${edited(p) ? 'ed' : ''}" data-row="${esc(p.id)}"><td class="n">${name(p)}<span class="m">${marks(p)}${sizes(p)}</span></td>${KEYS.map(([k], i) => `<td class="${i === 2 ? 'sepc' : ''}">${priceBox(p, k)}</td>`).join('')}<td class="pf">${prof(p)}</td></tr>`;
      }
      out = `<div class="na-list"><table class="nm-table nm-prices"><thead><tr class="g"><th rowspan="2">${T('المنتج', 'Product')}</th><th colspan="2">${T('سعر البيع (ج.م)', 'Selling price (EGP)')}${!owner ? ` <small>${I('lock')} ${T('للإدارة بس', 'Management only')}</small>` : ''}</th><th colspan="5" class="sepc">${T('التكاليف على القطعة (ج.م)', 'Costs per piece (EGP)')}</th><th rowspan="2">${T('الربح في القطعة', 'Profit per piece')}</th></tr><tr>${KEYS.map(([, short], i) => `<th class="${i === 2 ? 'sepc' : ''}">${short}</th>`).join('')}</tr></thead><tbody>${out}</tbody></table></div>`;
    }
    const more = all.length > list.length ? `<div class="nm-more"><span>${T('معروض ', 'Showing ')}${NUM(list.length)}${T(' من ', ' of ')}${NUM(all.length)}</span><button type="button" class="btn" ${set({ priceShown: S.priceShown + 50 })}>${T('اعرض كمان', 'Show more')}</button></div>` : '';
    return out + more;
  }
  function saveBar() {
    const n = unsaved();
    const label = n ? cnt(n, C.product) + T(n === 1 ? ' لسه ما اتحفظش' : ' لسه ما اتحفظوش', n === 1 ? ' not saved yet' : ' not saved yet') : T('كل الأسعار والتكاليف محفوظة', 'Every price and cost is saved');
    const ok = owner ? T('حفظ', 'Save') : T('ابعت للموافقة', 'Send for approval');
    const done = owner ? T('اتحفظ. الأسعار الجديدة ظاهرة في الموقع دلوقتي.', 'Saved. The new prices show on the site now.') : T('اتبعت للإدارة للموافقة.', 'Sent to Management for approval.');
    if (!n && phone()) return `<span class="nm-save-n">${esc(label)}</span>`;
    return `<span class="nm-save-n${n ? ' on' : ''}">${esc(label)}</span>${n ? `<button type="button" class="btn" ${set({ edits: {}, toast: { text: T('رجعنا للأسعار المحفوظة.', 'Back to the saved prices.') } })}>${T('تراجع', 'Undo')}</button>` : ''}<button type="button" class="btn btn-primary" ${n ? set({ edits: {}, toast: { text: done } }) : 'disabled'}>${ok}${n ? ` (${NUM(n)})` : ''}</button>`;
  }
  function accPrices() {
    const d = D.pricing; if (!d) return `<p class="na-note">${T('ثانية واحدة…', 'One moment…')}</p>`;
    const by = {}; d.products.forEach((p) => { by[p.category] = (by[p.category] || 0) + 1; });
    const chips = [chip(T('الكل', 'All'), { priceCat: 'all', priceShown: 50 }, S.priceCat === 'all', d.products.length), chip(T('من غير تكاليف', 'No costs yet'), { priceCat: 'nocost', priceShown: 50 }, S.priceCat === 'nocost', d.products.filter((p) => !p.costsSet).length)]
      .concat(d.categories.filter((c) => by[c.id]).map((c) => chip(tr(c.name), { priceCat: c.id, priceShown: 50 }, S.priceCat === c.id, by[c.id]))).join('');
    const courier = `<label class="nm-courier"><span>${T('تكلفة المندوب المعتادة للطلب', 'Usual courier cost per order')}</span><input type="text" inputmode="decimal" dir="ltr" value="${N((d.settings || {}).shippingCost || 0)}"><i>${T('ج.م', 'EGP')}</i></label>`;
    const help = `<p class="nm-lead">${owner ? T('سعر البيع بيتغير في الموقع أول ما تحفظ. التكاليف هي اللي القطعة بتكلفهولك، وكل طلب بيحتفظ بتكاليف يومه. «التنفيذ» هو الطباعة أو الحفر أو القص، حسب المنتج.', 'A selling price changes on the site as soon as you save. Costs are what a piece costs you; each order keeps the costs of its day. "Making" is the printing, engraving or cutting, as the product needs.') : T('التكاليف هي اللي القطعة بتكلفها، وكل طلب بيحتفظ بتكاليف يومه. «التنفيذ» هو الطباعة أو الحفر أو القص، حسب المنتج. أسعار البيع هنا للعلم بس.', 'Costs are what a piece costs; each order keeps the costs of its day. "Making" is the printing, engraving or cutting, as the product needs. Selling prices are here for reference only.')}</p>`;
    const ph = phone();
    return `<div class="na-toolbar nm-ptools">${find(T('دوّر على منتج…', 'Find a product…'), S.priceQ, 'priceQ')}${ph ? '' : courier}<div class="na-chips">${chips}</div></div>
      ${ph ? '' : help}
      <div id="nm-plist">${priceList()}</div>
      ${ph ? `<div class="nm-pfoot">${courier}${help}</div>` : ''}
      <div class="na-savebar nm-save" id="nm-save">${saveBar()}</div>`;
  }

  // ---- expenses ----
  const CATS = { materials: T('خامات ومنتجات', 'Materials and blanks'), printing: T('طباعة', 'Printing'), shipping: T('شحن', 'Shipping'), marketing: T('تسويق وإعلانات', 'Marketing and ads'), rent: T('إيجار وفواتير', 'Rent and bills'), salaries: T('مرتبات', 'Salaries'), equipment: T('معدات', 'Equipment'), other: T('أخرى', 'Other') };
  function accExpenses() {
    const r = D.acc; if (!r) return '';
    const todayText = dateBox(new Date());
    const add = owner ? T('ضيف المصروف', 'Add the expense') : T('ابعته للموافقة', 'Send for approval');
    const form = `<form class="na-card nm-exp-form" onsubmit="return false"><h2 class="na-h2">${T('سجّل مصروف', 'Record an expense')}</h2><div class="nm-exp-grid nm-f">
      <label>${T('التاريخ', 'Date')}<input type="text" dir="${ar ? 'rtl' : 'ltr'}" value="${todayText}"></label>
      <label>${T('النوع', 'Type')}<select>${(r.categories || Object.keys(CATS)).map((c) => `<option>${esc(CATS[c] || c)}</option>`).join('')}</select></label>
      <label class="w">${T('الوصف', 'Description')}<input type="text" placeholder="${T('مثلًا: إعلان فيسبوك', 'e.g. Facebook ad')}"></label>
      <label>${T('المبلغ (ج.م)', 'Amount (EGP)')}<input type="text" inputmode="decimal" dir="ltr"></label>
      <button type="button" class="btn btn-primary" ${set({ expForm: false, toast: { text: owner ? T('المصروف اتسجل.', 'The expense is recorded.') : T('اتبعت للإدارة للموافقة.', 'Sent to Management for approval.') } })}>${add}</button>${phone() ? `<button type="button" class="btn nm-exp-cancel" ${set({ expForm: false })}>${T('إلغاء', 'Cancel')}</button>` : ''}</div></form>`;
    const list = r.expenses.slice();
    const pending = waitingOf('POST /api/admin/expenses').map((a) => Object.assign({ wait: true }, a.details || {}, { id: a.id }));
    const rows = pending.concat(list).map((e) => `<div class="na-row nm-exp${e.wait ? ' wait' : ''}"><span class="nm-date">${esc(dayName(e.date))}</span><div><b dir="auto">${esc(e.description || CATS[e.category] || '')}</b><small>${esc(CATS[e.category] || e.category)}${e.wait ? ` ${wait()}` : ''}</small></div><div class="na-acts"><b class="nm-amt">${M(e.amount)}</b>${e.wait ? `<button type="button" class="btn btn-sm" ${set(withdrawD(`${T('المصروف «', 'The expense "')}${e.description || CATS[e.category] || ''}${T('»', '"')} (${M(e.amount)}).`))}>${T('اسحب الطلب', 'Withdraw')}</button>` : `<button type="button" class="btn btn-sm na-danger" ${set(dlg({ title: T('تحذف المصروف ده؟', 'Delete this expense?'), text: `«${e.description || CATS[e.category]}»${SEP}${M(e.amount)}${SEP}${dayName(e.date)}. ${T('صافي الربح هيزيد ', 'Net profit goes up by ')}${M(e.amount)}${owner ? T('، ومش هيرجع.', ', and it cannot be brought back.') : T('. الحذف بيستنى موافقة الإدارة.', '. Deleting waits for Management\'s approval.')}`, ok: T('احذف المصروف', 'Delete the expense'), danger: true, toast: owner ? T('المصروف اتحذف.', 'The expense is deleted.') : T('طلب الحذف اتبعت للإدارة.', 'The delete request went to Management.') }))}>${T('حذف', 'Delete')}</button>`}</div></div>`).join('');
    const total = `<p class="nm-total">${T('مصروفات ', 'Expenses, ')}${esc(PERIODS.find((p) => p[0] === S.period)[1].toLowerCase())}: <b>${M(r.totals.expenses)}</b></p>`;
    return `<div class="na-toolbar">${periodChips()}${S.expForm ? '' : `<button type="button" class="btn btn-primary na-main nm-exp-open" ${set({ expForm: true })}>${I('plus')}<span>${T('سجّل مصروف', 'Record an expense')}</span></button>`}</div>
      ${!phone() || S.expForm ? form : ''}${total}
      ${rows ? `<div class="na-list">${rows}</div>` : empty(T('مفيش مصروفات في الفترة دي', 'No expenses in this period'), T('سجّل الإيجار والإعلانات والمرتبات عشان صافي الربح يبقى مظبوط.', 'Record rent, ads and salaries so that net profit is right.'))}`;
  }

  // ---- settings (Management only): delivery prices and paying by transfer ----
  function accSettings() {
    const p = (D.dlv && D.dlv.prices) || {}; const pay = D.pay || {};
    const noWay = !String(pay.wallet || '').trim() && !String(pay.instapay || '').trim();
    return `<div class="nm-two nm-settings">
      <form class="na-card na-form" onsubmit="return false"><div><h2 class="na-h2">${T('أسعار التوصيل للعملاء', 'Delivery prices for customers')}</h2><p class="nm-lead">${T('اللي العميل بيدفعه في الطلب، لكل المحافظات.', 'What the customer pays at checkout, for every governorate.')}</p></div>
        <label>${T('التوصيل (ج.م)', 'Delivery (EGP)')}<input type="text" inputmode="decimal" dir="ltr" value="${N(p.flat ?? '')}"></label>
        <label>${T('مجاني من طلب بـ (ج.م)', 'Free from an order of (EGP)')}<input type="text" inputmode="decimal" dir="ltr" id="nm-dlv-free" value="${esc(S.dlvFree === undefined ? N(p.freeOver ?? '') : S.dlvFree)}"><span class="hint">${T('لو كتبت صفر: التوصيل يبقى مجاني لكل الطلبات.', 'Type 0 and delivery is free on every order.')}</span></label>
        <label>${T('رسوم التوصيل السريع (ج.م)', 'Express fee (EGP)')}<input type="text" inputmode="decimal" dir="ltr" value="${N(p.express ?? '')}"></label>
        <div class="nm-form-end"><button type="button" class="btn btn-primary" data-nm-dlv>${T('حفظ', 'Save')}</button></div></form>
      <form class="na-card na-form" onsubmit="return false"><div><h2 class="na-h2">${T('إعدادات الدفع بالتحويل', 'Settings for paying by transfer')}</h2><p class="nm-lead">${T('البيانات اللي العميل بيحوّل عليها. الإدارة بس اللي بتشوفها وتغيّرها.', 'Where customers send their transfer. Only Management sees and changes this.')}</p></div>
        ${noWay ? `<p class="na-note warn">${T('لسه مفيش رقم فودافون كاش ولا عنوان إنستاباي: من غير واحد منهم العملاء مش هيقدروا يطلبوا بالدفع المقدّم.', 'No Vodafone Cash number or InstaPay address yet: without one of them customers cannot order with payment in advance.')}</p>` : ''}
        <label>${T('رقم فودافون كاش اللي بيظهر للعميل', 'Vodafone Cash number shown to the customer')}<input type="text" inputmode="tel" dir="ltr" placeholder="01xxxxxxxxx" value="${esc(pay.wallet || '')}"></label>
        <label>${T('عنوان أو رقم إنستاباي اللي بيظهر للعميل', 'InstaPay address or number shown to the customer')}<input type="text" dir="ltr" placeholder="name@instapay" value="${esc(pay.instapay || '')}"></label>
        <label>${T('الطلب اللي ما اتدفعش يتلغى بعد (ساعة)', 'An unpaid order is cancelled after (hours)')}<input type="text" inputmode="numeric" dir="ltr" value="${N(pay.holdHours || 24)}" class="nm-narrow"></label>
        <p class="na-note">${T('العميل بيشوف: «بنراجع التحويلات خلال ساعات قليلة».', 'The customer sees: "We check transfers within a few hours".')}</p>
        <div class="nm-form-end"><button type="button" class="btn btn-primary" ${set({ toast: { text: tt('paySet.saved', T('بيانات الدفع اتحفظت.', 'Payment details saved.')) } })}>${T('حفظ', 'Save')}</button></div>
        <div class="nm-rules"><h3>${T('مين بيأكّد وصول التحويلات؟', 'Who confirms that a transfer arrived?')}</h3><p>${T('الإدارة، وأي حد دوره «الحسابات». اسم اللي أكّد بيتسجل جنب المبلغ، والمبلغ مش بيتغيّر بعد التأكيد.', 'Management, and anyone with the Finance role. The name of whoever confirmed is recorded next to the amount, and the amount cannot be changed afterwards.')}</p><p>${T('مبلغ أكتر من المطلوب بأكتر من ٥٪ من حد في الفريق بيستنى موافقة الإدارة من «الموافقات».', 'An amount more than 5% over the amount due, entered by a team member, waits for Management under "Approvals".')}</p><button type="button" class="btn" data-nmgo="staff">${T('شوف مين دوره «الحسابات»', 'See who has the Finance role')}</button></div></form>
    </div>`;
  }

  // =====================================================================================================
  // 2. Coupons
  // =====================================================================================================
  function cpState(c) { const t = today(); return !c.active ? 'paused' : c.endsOn && c.endsOn < t ? 'ended' : c.maxUses && c.uses >= c.maxUses ? 'used' : 'live'; }
  const CPS = { live: ['green', T('شغال', 'Active')], paused: ['', T('متوقف مؤقتًا', 'Paused')], ended: ['', T('انتهى', 'Ended')], used: ['', T('خلصت مراته', 'Used up')] };
  function cpSummary(c) {
    const parts = [c.type === 'percent' ? T('خصم ', '') + NUM(c.value) + (ar ? '٪' : '% off') : c.type === 'fixed' ? T('خصم ', '') + M(c.value) + T('', ' off') : T('شحن مجاني', 'Free shipping')];
    if (c.maxDiscount) parts.push(T('لحد ', 'up to ') + M(c.maxDiscount));
    if (c.minOrder) parts.push(T('للطلبات من ', 'orders from ') + M(c.minOrder));
    if (c.perCustomer) parts.push(ar ? (c.perCustomer === 1 ? 'مرة واحدة لكل عميل' : cnt(c.perCustomer, C.time) + ' لكل عميل') : (c.perCustomer === 1 ? 'once per customer' : c.perCustomer + ' times per customer'));
    if (c.startsOn || c.endsOn) parts.push(`${c.startsOn ? dayName(c.startsOn) : '…'} ${ar ? '←' : '→'} ${c.endsOn ? dayName(c.endsOn) : '…'}`);
    if (c.auto) parts.push(T('بيتطبّق لوحده', 'automatic'));
    return parts.join(SEP);
  }
  function vCoupons() {
    const d = D.coupons; const can = owner || role === 'finance';
    const list = d ? d.coupons.slice().reverse() : [];
    const count = (s) => list.filter((c) => (s === 'all' ? true : s === 'off' ? cpState(c) !== 'live' : cpState(c) === s)).length;
    const shown = list.filter((c) => (S.cpFilter === 'all' ? true : S.cpFilter === 'off' ? cpState(c) !== 'live' : cpState(c) === 'live'));
    const ok = owner ? T('حفظ', 'Save') : T('ابعته للموافقة', 'Send for approval');
    const cats = (d && d.categories) || [];
    const form = !S.cpForm ? '' : `<form class="na-card nm-cp-form" onsubmit="return false"><h2 class="na-h2">${T('كوبون جديد', 'New coupon')}</h2>
      <div class="nm-cp-grid nm-f"><label>${T('الكود', 'Code')}<input type="text" dir="ltr" placeholder="EID20" style="text-transform:uppercase"></label>
        <label>${T('نوع الخصم', 'Discount')}<select><option>${T('نسبة خصم (٪)', 'Percentage off (%)')}</option><option>${T('مبلغ خصم (ج.م)', 'Amount off (EGP)')}</option><option>${T('شحن مجاني', 'Free shipping')}</option></select></label>
        <label>${T('نسبة الخصم (٪)', 'Percent off (%)')}<input type="text" inputmode="decimal" dir="ltr"></label>
        <div class="nm-cp-btns"><button type="button" class="btn btn-primary" ${set({ cpForm: false, cpLimits: false, toast: { text: owner ? T('الكوبون اتحفظ وشغال دلوقتي.', 'The coupon is saved and active now.') : T('اتبعت للإدارة للموافقة.', 'Sent to Management for approval.') } })}>${ok}</button><button type="button" class="btn" ${set({ cpForm: false, cpLimits: false })}>${T('إلغاء', 'Cancel')}</button></div></div>
      <details class="na-fold nm-cp-fold"${S.cpLimits ? ' open' : ''}><summary>${T('حدود وشروط', 'Limits and conditions')} <small>${T('لو حابب: أقصى خصم، أقل طلب، عدد المرات، التواريخ، الأقسام', 'optional: maximum discount, minimum order, uses, dates, categories')}</small>${I('chev')}</summary><div class="in">
        <p class="nm-hint">${T('سيب أي خانة فاضية لو مش عايز حد.', 'Leave a box empty for no limit.')}</p>
        <div class="nm-cp-lim nm-f"><label>${T('أقصى خصم (ج.م)', 'Maximum discount (EGP)')}<input type="text" inputmode="decimal" dir="ltr"></label><label>${T('أقل قيمة طلب (ج.م)', 'Minimum order (EGP)')}<input type="text" inputmode="decimal" dir="ltr"></label><label>${T('عدد مرات الاستخدام كلها', 'Total uses allowed')}<input type="text" inputmode="numeric" dir="ltr"></label><label>${T('مرات لكل عميل', 'Uses per customer')}<input type="text" inputmode="numeric" dir="ltr"></label><label>${T('يبدأ يوم', 'Starts on')}<input type="text" dir="${ar ? 'rtl' : 'ltr'}" placeholder="${T('يوم/شهر/سنة', 'dd/mm/yyyy')}"></label><label>${T('ينتهي يوم', 'Ends on')}<input type="text" dir="${ar ? 'rtl' : 'ltr'}" placeholder="${T('يوم/شهر/سنة', 'dd/mm/yyyy')}"></label></div>
        <div class="nm-cp-cats"><b>${T('لأقسام معينة بس', 'Only for these categories')}</b><div class="na-chips">${cats.map((c) => `<button type="button" class="na-chip">${esc(tr(c.name))}</button>`).join('')}</div><span class="nm-hint">${T('لو ما اخترتش حاجة: كل المنتجات.', 'None picked: all products.')}</span></div>
        <label class="nm-check"><input type="checkbox"> <span>${T('يتطبّق لوحده من غير كود', 'Apply automatically, no code needed')}<small>${T('وقت الطلب الموقع بيطبّق الكوبون الأوفر للعميل. خصم واحد لكل طلب.', 'At checkout the site applies whichever coupon saves the customer most. One discount per order.')}</small></span></label>
        <label class="nm-check"><input type="checkbox" checked> <span>${T('يشتغل أول ما يتحفظ', 'Active as soon as it is saved')}</span></label>
        <label class="nm-note-l">${T('ملاحظة (الفريق بس اللي بيشوفها)', 'Note (only the team sees it)')}<input type="text"></label>
      </div></details></form>`;
    const usage = (c) => (ar ? (c.uses ? `اتستخدم ${cnt(c.uses, C.time)}${c.maxUses ? ` من ${NUM(c.maxUses)}` : ''}${SEP}خصم ${M(c.discountGiven)}` : 'لسه ما اتستخدمش') : (c.uses ? `Used ${cnt(c.uses, C.time)}${c.maxUses ? ` of ${c.maxUses}` : ''}${SEP}${M(c.discountGiven)} discount given` : 'Not used yet'));
    const usedText = (c) => (c.uses ? T(`اتستخدم ${cnt(c.uses, C.time)}، والطلبات اللي استخدمته هتفضل بخصمها.`, `It was used ${cnt(c.uses, C.time)}; orders that used it keep their discount.`) : T('لسه ما اتستخدمش.', 'It has not been used yet.'));
    const pauseD = (c) => dlg({ title: T(`توقّف الكوبون ${c.code} مؤقتًا؟`, `Pause the coupon ${c.code}?`), text: T('العملاء مش هيقدروا يستخدموه لحد ما تشغّله تاني. ', 'Customers cannot use it until you turn it on again. ') + usedText(c), ok: T('وقّفه مؤقتًا', 'Pause it'), toast: owner ? T(`الكوبون ${c.code} اتوقف مؤقتًا.`, `The coupon ${c.code} is paused.`) : T('اتبعت للإدارة للموافقة.', 'Sent to Management for approval.'), undo: owner });
    const delD = (c) => dlg({ title: T(`تحذف الكوبون ${c.code}؟`, `Delete the coupon ${c.code}?`), text: T('الكوبون هيتشال ومش هيرجع، والعملاء مش هيقدروا يستخدموه. ', 'The coupon is removed for good and customers cannot use it. ') + usedText(c), ok: T('احذف الكوبون', 'Delete the coupon'), danger: true, alt: cpState(c) === 'live' ? T('وقّفه مؤقتًا بدل كده', 'Pause it instead') : '', toast: owner ? T(`الكوبون ${c.code} اتحذف.`, `The coupon ${c.code} is deleted.`) : T('طلب الحذف اتبعت للإدارة.', 'The delete request went to Management.') });
    const waiting = S.cpFilter !== 'all' ? '' : waitingOf('POST /api/admin/coupons').map((a) => { const c = a.details || {}; return `<div class="na-row nm-2 nm-cp wait"><div><b class="nm-code" dir="ltr">${esc(c.code || '')}</b> ${wait()}<small>${esc(cpSummary(c))}</small><small>${T('مش هيشتغل غير لما الإدارة توافق.', 'It works only after Management approves.')}</small></div><div class="na-acts"><button type="button" class="btn btn-sm" ${set(withdrawD(`${T('الكوبون ', 'The coupon ')}${c.code || ''}.`))}>${T('اسحب الطلب', 'Withdraw')}</button></div></div>`; }).join('');
    const rows = shown.map((c) => { const s = cpState(c); return `<div class="na-row nm-2 nm-cp${s === 'live' ? '' : ' off'}"><div><b class="nm-code" dir="ltr">${esc(c.code)}</b> ${tag(CPS[s][0], CPS[s][1])}${c.waiting ? ` ${wait()}` : ''}<small>${esc(cpSummary(c))}</small><small>${esc(usage(c))}${c.note ? `${SEP}<bdi>${esc(c.note)}</bdi>` : ''}</small></div>${can ? `<div class="na-acts"><button type="button" class="btn btn-sm" ${set(c.active ? pauseD(c) : { toast: { text: T(`الكوبون ${c.code} شغال تاني.`, `The coupon ${c.code} is active again.`) } })}>${c.active ? T('إيقاف مؤقت', 'Pause') : T('شغّله', 'Turn on')}</button><button type="button" class="btn btn-sm" ${set({ cpForm: true, cpLimits: true })}>${T('تعديل', 'Edit')}</button><button type="button" class="btn btn-sm na-danger" ${set(delD(c))}>${T('حذف', 'Delete')}</button></div>` : ''}</div>`; }).join('');
    return head(T('الكوبونات', 'Coupons'), T('أكواد خصم العميل بيكتبها وقت الطلب.', 'Discount codes the customer types at checkout.') + (owner ? '' : T(' أي كوبون جديد أو تعديل بيستنى موافقة الإدارة.', ' A new coupon or a change waits for Management\'s approval.')))
      + `<div class="na-toolbar"><div class="na-chips">${chip(T('الكل', 'All'), { cpFilter: 'all' }, S.cpFilter === 'all', count('all'))}${chip(T('شغالة', 'Active'), { cpFilter: 'live' }, S.cpFilter === 'live', count('live'))}${chip(T('متوقفة أو منتهية', 'Paused or ended'), { cpFilter: 'off' }, S.cpFilter === 'off', count('off'))}</div>${can && !S.cpForm ? `<button type="button" class="btn btn-primary na-main" ${set({ cpForm: true })}>${I('plus')}<span>${T('كوبون', 'Coupon')}</span></button>` : ''}</div>`
      + form
      + (rows || waiting ? `<div class="na-list">${waiting}${rows}</div>` : list.length ? empty(T('مفيش كوبونات بالحالة دي', 'No coupons in this state'), T('جرّب «الكل».', 'Try "All".')) : empty(T('لسه مفيش كوبونات', 'No coupons yet'), T('اعمل أول كوبون من «+ كوبون»: كود، ونوع الخصم، وقيمته.', 'Make the first one with "+ Coupon": a code, the kind of discount and its value.')));
  }

  // =====================================================================================================
  // 3. Customers (people with an account)
  // =====================================================================================================
  function creditAfter(bal) {
    const n = Number(latin(String(S.cuAmount || '')).replace(/[^\d.]/g, '')) || 0; const after = Math.round((bal + (S.cuDir === 'off' ? -n : n)) * 100) / 100;
    if (n && after < 0) return `<p class="na-note bad">${T('ما ينفعش: الرصيد مش بينزل تحت الصفر. أقصى مبلغ تنقّصه ', 'Not possible: the balance cannot go under zero. The most you can take off is ')}${M(bal)}${ar ? '' : '.'}</p>`;
    return `<p class="nm-cu-after">${n ? `${T('الرصيد بعد الحفظ: ', 'Balance after saving: ')}<b>${M(after)}</b>${SEP}` : ''}${T('بيتسجل باسمك ومعاه السبب.', 'Kept with your name and the reason.')}</p>`;
  }
  function vCustomers() {
    const all = (D.customers && D.customers.customers) || [];
    const q = (S.cuQ || '').trim().toLowerCase();
    const list = all.filter((c) => !q || [c.name, c.phone, c.email].some((x) => latin(String(x || '')).toLowerCase().includes(latin(q))));
    const money = role !== 'operations';
    // the wallet as the shop keeps it: each amount, where it came from (today's own words: wallet.why.*), the note typed with it, the day
    const why = (e) => { const base = tt('wallet.why.' + (e.why || 'manual'), '', { n: e.orderNo ? (POD.orderNo ? POD.orderNo(e.orderNo) : e.orderNo) : '' }); return `${esc(base)}${e.note ? `: <bdi>${text(e.note)}</bdi>` : ''}`; };
    const row = (c) => {
      const w = money && c.wallet && Array.isArray(c.wallet.entries) ? c.wallet : null;
      const facts = [c.orders ? cnt(c.orders, C.order) : T('لسه ما طلبش', 'No orders yet'), money && c.orders && Number.isFinite(Number(c.spent)) ? M(c.spent) : '', c.lastOrder ? T('آخر طلب ', 'last order ') + shortDay(c.lastOrder) : ''].filter(Boolean).join(SEP);
      const wallet = !w ? '' : `<div class="nm-wallet"><b>${esc(tt('cu.wallet', '', { amount: M(w.balance) }))}</b>${w.entries.map((e) => `<span class="nm-wl"><b>${e.amount < 0 ? '−' : '+'} ${M(Math.abs(e.amount))}</b><span>${why(e)}</span><i>${esc(shortDay(e.at))}</i></span>`).join('')}</div>`;
      return `<div class="na-row nm-cu"><span class="na-avatar">${esc((c.name || '?').slice(0, 1))}</span><div><b dir="auto">${esc(c.name)}</b>${c.linked && c.linked.google ? ` ${tag('', T('دخول بجوجل', 'Signs in with Google'))}` : ''}<small>${ltr(c.phone || '—')}${c.email ? `${SEP}${ltr(c.email)}` : ''}</small><small>${esc(facts)}<span class="nm-sepd">${SEP}</span><span class="nm-brk">${T('عنده حساب من ', 'account since ')}${esc(shortDay(c.createdAt))}</span></small>${wallet}</div><div class="na-acts">${c.orders ? `<button type="button" class="btn btn-sm" data-nmgo="orders">${T('طلباته', 'Their orders')}</button>` : ''}${owner && c.phone ? `<button type="button" class="btn btn-sm" ${set({ cuCredit: c.id, cuDir: 'add', cuAmount: '', cuWhy: '' })}>${esc(tt('cu.creditBtn', T('ضيف أو صحّح الرصيد', 'Add or correct credit')))}</button>` : ''}${owner ? `<button type="button" class="btn btn-sm" ${set({ toast: { text: T('رابط تغيير كلمة المرور جاهز: شغال ٢٤ ساعة ومرة واحدة.', 'The password link is ready: it works once, for 24 hours.') } })}>${esc(tt('cu.resetBtn', T('رابط تغيير كلمة المرور', 'Password reset link')))}</button>` : ''}</div></div>`;
    };
    const notFound = empty(/\d{5,}/.test(latin(q)) ? T('مفيش حساب بالرقم ده', 'No account with this number') : T('مفيش حساب بالاسم ده', 'No account by that name'), T('هنا العملاء اللي عملوا حساب بس. اللي طلب من غير حساب تلاقيه في «كل الطلبات».', 'This screen lists only customers who made an account. Someone who ordered without one is in "All orders".'), `<button type="button" class="btn btn-primary" data-nmgo="orders">${I('search')} ${esc(tt('cu.searchOrders', T('دوّر عليه في كل الطلبات', 'Look for it in All orders')))}</button>`);
    // "add or correct credit": today's form (an amount and why, Management only) in the shell's dialog. Today a minus sign typed
    // before the amount takes credit off; a phone's number keys have no minus, so here the two are picked: add or take off.
    layerExtra = !S.cuCredit ? '' : (() => {
      const c = all.find((x) => x.id === S.cuCredit) || {}; const bal = (c.wallet && c.wallet.balance) || 0; const off = S.cuDir === 'off';
      return `<div class="na-scrim" ${set({ cuCredit: '' })}></div><div class="na-dialog nm-credit" role="dialog" aria-modal="true" data-bal="${bal}"><h3>${esc(tt('cu.creditTitle', T('ضيف أو صحّح رصيد العميل ده', 'Add or correct this customer\'s credit')))}</h3><p><bdi>${esc(c.name || '')}</bdi>${SEP}${T('الرصيد دلوقتي ', 'balance now ')}<b>${M(bal)}</b></p>
        <div class="na-chips" role="group" aria-label="${T('هتعمل إيه؟', 'What to do')}">${chip(T('زوّد الرصيد', 'Add credit'), { cuDir: 'add' }, !off)}${chip(T('نقّص الرصيد', 'Take credit off'), { cuDir: 'off' }, off)}</div>
        <div class="na-form"><label>${esc(tt('cu.creditAmount', T('المبلغ (ج.م.)', 'Amount (EGP)')))}<input type="text" inputmode="decimal" dir="ltr" data-cu="cuAmount" value="${esc(S.cuAmount || '')}"></label><label>${esc(tt('dpay.creditNote', T('السبب (بيتحفظ مع الرصيد)', 'Why (kept with the credit)')))}<input type="text" data-cu="cuWhy" value="${esc(S.cuWhy || '')}"></label></div>
        <div id="nm-cu-after">${creditAfter(bal)}</div>
        <div class="acts"><button type="button" class="btn" ${set({ cuCredit: '' })}>${T('إلغاء', 'Cancel')}</button><button type="button" class="btn btn-primary" data-cu-save${creditAfter(bal).includes('na-note bad') ? ' disabled' : ''} ${set({ cuCredit: '', toast: { text: tt('dpay.creditSaved', T('اتحفظ في محفظة العميل.', 'Saved in the customer\'s wallet.')) } })}>${esc(tt('cu.creditSave', T('احفظ الرصيد', 'Save the credit')))}</button></div></div>`;
    })();
    return head(T('حسابات العملاء', 'Customer accounts'), T('العملاء اللي عملوا حساب على الموقع بس. اللي طلب من غير حساب تلاقيه في «كل الطلبات».', 'Only customers who made an account on the site. Someone who ordered without one is in "All orders".') + (owner ? '' : T(' لو عميل نسي كلمة المرور: الإدارة هي اللي بتعمله رابط تغيير.', ' A customer who forgot their password: Management makes them a reset link.')))
      + `<div class="na-toolbar">${find(tt('cu.search', T('الاسم أو الموبايل أو الإيميل', 'Name, mobile or email')), S.cuQ, 'cuQ')}<span class="nm-count" id="nm-cu-count">${T('معروض ', 'Showing ')}${NUM(list.length)}${T(' من ', ' of ')}${NUM(all.length)}</span></div>`
      + `<div id="nm-cu-list">${list.length ? `<div class="na-list">${list.map(row).join('')}</div>` : q ? notFound : empty(T('لسه مفيش عملاء عملوا حساب', 'No customer has made an account yet'), T('أول ما عميل يعمل حساب على الموقع هيظهر هنا. اللي طلبوا من غير حساب في «كل الطلبات».', 'A customer shows here once they make an account on the site. Those who ordered without one are in "All orders".'), `<button type="button" class="btn" data-nmgo="orders">${T('افتح كل الطلبات', 'Open All orders')}</button>`)}</div>`;
  }

  // =====================================================================================================
  // 4. Management and settings
  // =====================================================================================================
  const ROLE = { owner: T('الإدارة', 'Management'), finance: T('الحسابات', 'Finance'), operations: T('التشغيل', 'Operations'), catalogue: T('المنتجات والتصميمات', 'Catalogue') };

  // ---- approvals (Management) / my requests (everyone else) ----
  // One row the copy cannot hold (it takes an order paid by transfer): a team member typed more than 5% over the amount due.
  function overLimitSample() {
    const fin = team().find((u) => (u.roles || []).includes('finance'));
    return { id: 'over', status: 'pending', by: (fin && fin.name) || T('سارة', 'Sara'), role: 'finance', at: new Date(Date.now() - 4000).toISOString(), summary: T('سجّل ٣٥٠ ج.م. للطلب POD-1015', 'Recorded EGP 350 for order POD-1015'), pay: true, changes: [[T('المطلوب', 'Due'), M(325)], [T('المبلغ اللي وصل', 'Amount received'), M(350)]], note: T('٣٥٠ ج.م. أكتر من المطلوب بأكتر من ٥٪: مش هيتحسب غير لما توافق. لو وافقت، الطلب يبقى مدفوع والـ٢٥ ج.م. الزيادة تتحفظ رصيد في محفظة العميل.', 'EGP 350 is more than 5% over the amount due: it counts only after you approve. If you do, the order becomes paid and the extra EGP 25 is saved as credit in the customer\'s wallet.'), sample: true };
  }
  function vApprovals() {
    const real = (D.approvals && D.approvals.approvals) || [];
    // (a field the server did not name in Arabic is left out: the summary already says it)
    const mapped = real.map((a) => ({ id: a.id, status: a.status === 'approved' ? 'approved' : a.status === 'rejected' ? 'rejected' : a.status === 'cancelled' ? 'cancelled' : a.status === 'failed' ? 'failed' : 'pending', by: (a.by && a.by.name) || '', byId: (a.by && a.by.id) || '', role: (a.roles || [])[0] || 'finance', at: a.at, summary: tr(a.summary) || tr(a.label) || '', changes: (a.changes || []).map((c) => [tr(c.field), tr(c.value)]).filter((c) => !ar || /[؀-ۿ]/.test(c[0])), decided: a.decidedBy ? [who(a.decidedBy), a.decidedAt] : null, reply: tr(a.note) }));
    let list = mapped.concat(S.sample.overLimit && real.length ? [overLimitSample()] : []).sort((a, b) => String(b.at).localeCompare(String(a.at)));
    if (!owner) list = list.filter((a) => a.role === role && !a.pay);
    const waiting = list.filter((a) => a.status === 'pending');
    const view = S.apView;
    const shown = view === 'pending' ? waiting : view === 'done' ? list.filter((a) => a.status !== 'pending') : list;
    const ST = { pending: ['amber', T('مستني', 'Waiting')], approved: ['green', T('اتوافق عليه', 'Approved')], rejected: ['red', T('اترفض', 'Rejected')], cancelled: ['', T('اتسحب', 'Withdrawn')], failed: ['red', T('اتوافق عليه وما اتنفذش', 'Approved, not applied')] };
    const item = (a) => {
      const details = a.changes.length ? `<dl class="nm-dl">${a.changes.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd><bdi>${text(v)}</bdi></dd></div>`).join('')}</dl>` : '';
      const decided = a.decided ? `<p class="nm-decided">${esc(ST[a.status][1])}${T(' من ', ' by ')}${esc(a.decided[0])}${SEP}${esc(when(a.decided[1]))}</p>${a.reply ? `<p class="na-note">${T('رد الإدارة: ', 'Management\'s note: ')}<bdi>${esc(a.reply)}</bdi></p>` : ''}` : '';
      const plain = String(a.summary).replace(/[⁦-⁩‎‏]/g, '').replace(/#(POD-\d+)/g, '$1');
      const acts = a.status !== 'pending' ? '' : owner
        ? `<div class="nm-decide"><input type="text" aria-label="${T('ملاحظة', 'Note')}" placeholder="${T('ملاحظة لـ', 'A note for ')}${esc(a.by)}${T(' (لو حابب)', ' (optional)')}"><button type="button" class="btn btn-primary" ${set({ toast: { text: a.pay ? T('تمام: الطلب POD-1015 بقى مدفوع، والزيادة اتحفظت في محفظة العميل.', 'Done: order POD-1015 is paid and the extra is saved in the customer\'s wallet.') : T('تمام: التعديل اتنفذ وظاهر دلوقتي.', 'Approved: the change is live now.') } })}>${I('check')} ${T('وافق', 'Approve')}</button><button type="button" class="btn" ${set(dlg({ title: T('ترفض الطلب ده؟', 'Reject this request?'), text: `«${plain}» ${T('من ', 'from ')}${a.by}. ${T('مفيش حاجة هتتغير في الموقع، وهو هيشوف إنه اترفض مع ملاحظتك.', 'Nothing changes on the site, and they will see it was rejected, with your note.')}`, ok: T('ارفض الطلب', 'Reject the request'), danger: true, toast: T('اترفض، ومفيش حاجة اتغيرت.', 'Rejected: nothing was changed.') }))}>${I('x')} ${T('ارفض', 'Reject')}</button></div>`
        : `<div class="na-acts"><button type="button" class="btn btn-sm" ${set(dlg({ title: T('تسحب الطلب ده؟', 'Withdraw this request?'), text: `«${plain}». ${T('التعديل مش هيتعمل، والإدارة مش هتشوفه.', 'The change will not be made, and Management will not see it.')}`, ok: T('اسحب الطلب', 'Withdraw the request'), toast: T('الطلب اتسحب.', 'The request is withdrawn.') }))}>${T('اسحب الطلب', 'Withdraw')}</button></div>`;
      return `<article class="na-card nm-ap ${a.status}"><div class="nm-ap-head">${tag(ST[a.status][0], ST[a.status][1])}${owner ? `<b>${esc(a.by)}</b><span class="nm-role">${esc(ROLE[a.role] || '')}</span>` : ''}<span class="nm-when">${T('اتبعت ', 'Sent ')}${esc(when(a.at))}</span></div>
        <div class="nm-ap-body"><div><p class="nm-ap-sum">${said(a.summary)}</p>${details}${a.note ? `<p class="na-note warn">${esc(a.note)}</p>` : ''}${decided}</div></div>${acts}</article>`;
    };
    const chips = owner
      ? chip(T('مستنية', 'Waiting'), { apView: 'pending' }, view === 'pending', waiting.length) + chip(T('الكل', 'All'), { apView: 'all' }, view === 'all')
      : chip(T('مستنية', 'Waiting'), { apView: 'pending' }, view === 'pending', waiting.length) + chip(T('اتردّ عليها', 'Answered'), { apView: 'done' }, view === 'done', list.length - waiting.length) + chip(T('الكل', 'All'), { apView: 'all' }, view === 'all');
    const none = owner
      ? (view === 'pending' ? empty(T('مفيش حاجة مستنية موافقتك', 'Nothing is waiting for your approval'), T('أي تعديل من الفريق على المنتجات أو الفلوس هيظهر هنا، ومش هيتنفذ غير لما توافق.', 'Any change the team makes to products or money shows here, and happens only after you approve.')) : empty(T('لسه مفيش طلبات', 'No requests yet'), T('طلبات الفريق اللي وافقت عليها أو رفضتها هتفضل هنا.', 'Requests you approved or rejected stay here.')))
      : (list.length ? empty(T('مفيش طلبات بالحالة دي', 'No requests in this state'), T('جرّب «الكل».', 'Try "All".')) : empty(T('لسه ما بعتش أي تعديل للموافقة', 'You have not sent any change for approval'), T('لما تغيّر حاجة محتاجة موافقة الإدارة هتلاقيها هنا، وهتعرف اتوافق عليها ولا لأ.', 'When you change something that needs Management\'s approval you will find it here, with what was decided.')));
    return head(owner ? T('الموافقات', 'Approvals') : T('طلباتي للموافقة', 'My requests'), owner ? T('تعديلات الفريق على المنتجات والفلوس بتستنى هنا. مفيش حاجة بتتغير في الموقع غير لما الإدارة توافق.', 'The team\'s changes to products and money wait here. Nothing changes on the site until Management approves.') : T('تعديلاتك اللي محتاجة موافقة الإدارة: كل طلب وحصل فيه إيه.', 'Your changes that need Management\'s approval: each one and what happened to it.'))
      + `<div class="na-toolbar"><div class="na-chips">${chips}</div></div>` + (shown.length ? `<div class="nm-stack">${shown.map(item).join('')}</div>` : none);
  }

  // ---- team and roles ----
  // What each role sees and does, as src/roles.js gives it (ROLE_PERMS). Finance holds "payments": it confirms transfers.
  // [role, sees, does, never, the short line under its tick box]
  const ROLE_CARDS = () => [
    ['owner', T('كل الشاشات', 'Every screen'), T('بتوافق على تعديلات الفريق، وبتغيّر أسعار البيع والفريق والإعدادات وبيانات الدفع، وبتضيف أو تصحّح رصيد عميل.', 'Approves the team\'s changes; changes selling prices, the team, the settings and the payment details; adds or corrects a customer\'s credit.'), '', T('كل الشاشات، والموافقة على تعديلات الفريق.', 'Every screen, and approving the team\'s changes.')],
    ['operations', T('الإنتاج، المراجعة، كل الطلبات، حسابات العملاء، فيلم DTF، المطابع، طلبات الحقوق', 'Production, Review, All orders, Customer accounts, DTF film, Printing houses, Rights requests'), T('بيراجع التصميمات وينفّذ الشغل ويشحن على طول. إلغاء طلب بيستنى موافقة الإدارة.', 'Reviews designs, makes the jobs and ships at once. Cancelling an order waits for Management\'s approval.'), T('ما بيشوفش أي فلوس: لا أسعار ولا مبالغ ولا أرباح.', 'Sees money: prices, amounts or profit.'), T('مراجعة وتنفيذ وشحن، من غير أي فلوس.', 'Review, making and shipping; sees no money.')],
    ['finance', T('كل الطلبات بمبالغها، الحسابات، الكوبونات', 'All orders with their amounts, Accounts, Coupons'), T('بيأكّد وصول التحويلات، واسمه بيتسجل جنب المبلغ. التكاليف والمصروفات والكوبونات واسترجاع الفلوس بتستنى موافقة الإدارة، وكمان تحويل أكتر من المطلوب بأكتر من ٥٪.', 'Confirms that a transfer arrived, with their name next to the amount. Costs, expenses, coupons and refunds wait for Management\'s approval, and so does a transfer more than 5% over the amount due.'), T('ما بيغيّرش أسعار البيع ولا بيانات الدفع، ولا شغل الطلبات (تنفيذ وشحن).', 'Changes selling prices or the payment details, or works on orders (making, shipping).'), T('تأكيد التحويلات، والتكاليف والمصروفات والكوبونات.', 'Confirming transfers; costs, expenses and coupons.')],
    ['catalogue', T('المنتجات، التصميمات الجاهزة', 'Products, Ready designs'), T('بيضيف ويعدّل منتجات وتصميمات، وبتستنى موافقة الإدارة.', 'Adds and edits products and designs; they wait for Management\'s approval.'), T('ما بيشوفش الطلبات ولا العملاء ولا الحسابات.', 'Sees orders, customers or accounts.'), T('المنتجات والتصميمات الجاهزة.', 'Products and ready designs.')],
  ];
  function vStaff() {
    if (!owner) return head(T('الفريق والصلاحيات', 'Team and roles'), '') + empty(T('الشاشة دي للإدارة بس', 'This screen is for Management only'), '');
    const list = team().map((u) => ({ id: u.id, name: u.name, user: u.username, roles: u.roles || [], setup: Boolean(u.setupPending), off: u.active === false, last: u.lastSignIn || '', me: u.name === myName && (u.roles || []).includes('owner') }));
    const checks = (picked) => ROLE_CARDS().map(([r, , , , short]) => `<label class="nm-check box"><input type="checkbox"${picked.includes(r) ? ' checked' : ''}> <span><b>${esc(ROLE[r])}</b><small>${esc(short)}</small></span></label>`).join('');
    const addForm = !S.stAdd ? '' : `<form class="na-card na-form nm-st-add" onsubmit="return false"><div><h2 class="na-h2">${T('ضيف حد للفريق', 'Add a team member')}</h2><p class="nm-lead">${T('هو اللي بيعمل كلمة السر بتاعته من لينك بيشتغل مرة واحدة بتبعتهوله (صالح ٤٨ ساعة). محدش غيره بيشوفها.', 'They set their own password from a one-time link you send them (it works for 48 hours). Nobody else sees it.')}</p></div>
      <div class="two"><label>${T('الاسم', 'Name')}<input type="text"></label><label>${T('اسم الدخول', 'Sign-in name')}<input type="text" dir="ltr" placeholder="mostafa"><span class="hint">${T('حروف إنجليزي صغيرة وأرقام، من ٣ لـ ٣٠.', 'Small English letters and numbers, 3 to 30.')}</span></label></div>
      <div class="nm-roles-pick"><b>${T('الدور (ممكن أكتر من واحد)', 'Role (more than one is fine)')}</b>${checks([])}</div>
      <div class="nm-form-end"><button type="button" class="btn" ${set({ stAdd: false })}>${T('إلغاء', 'Cancel')}</button><button type="button" class="btn btn-primary" ${set({ stAdd: false, stLink: true })}>${T('ضيفه واعمل لينك التفعيل', 'Add and make the set-up link')}</button></div></form>`;
    const lp = !S.stLink ? null : list.find((u) => u.id === S.stLink) || list.find((u) => u.setup) || list.find((u) => !u.me);
    const link = !lp ? '' : `<div class="na-card nm-st-link"><h2 class="na-h2">${T('لينك التفعيل لـ', 'Set-up link for ')}<bdi>${esc(lp.name)}</bdi></h2><p class="nm-lead">${T('بيشتغل مرة واحدة خلال ٤٨ ساعة. ابعته لصاحبه بس: اللي يفتحه هو اللي بيعمل كلمة السر.', 'It works once, within 48 hours. Send it only to them: whoever opens it sets the password.')}</p><div class="nm-link-row"><input type="text" readonly dir="ltr" value="https://ebda3.me/admin?setup=…"><a class="btn btn-whatsapp" href="https://wa.me/?text=" onclick="return false">${T('ابعته على واتساب', 'Send on WhatsApp')}</a><button type="button" class="btn">${T('انسخ', 'Copy')}</button><button type="button" class="btn" ${set({ stLink: false })}>${T('تمام', 'Done')}</button></div></div>`;
    const row = (u) => {
      const st = u.off ? tag('', T('متوقف', 'Turned off')) : u.setup ? tag('amber', T('لسه ما عملش كلمة السر', 'Has not set a password yet')) : tag('green', T('شغال', 'Active'));
      const open = S.stOpen === u.id;
      const offD = dlg({ title: T(`توقّف ${u.name}؟`, `Turn off ${u.name}?`), text: T('هيخرج من كل الأجهزة ومش هيقدر يدخل غير لما تشغّله تاني.', 'They are signed out everywhere and cannot sign in until you turn them on again.'), ok: T('وقّفه', 'Turn off'), toast: T(`${u.name} اتوقف وخرج من كل الأجهزة.`, `${u.name} is turned off and signed out everywhere.`), undo: true });
      const rmD = dlg({ title: T(`تشيل ${u.name} من الفريق؟`, `Remove ${u.name} from the team?`), text: T('الدخول بتاعه هيقف ومش هيرجع، وسجل النشاط هيفضل محتفظ باللي عمله.', 'Their sign-in stops for good. The activity log keeps what they did.'), ok: T('شيله من الفريق', 'Remove from the team'), danger: true, alt: T('وقّفه بدل كده', 'Turn off instead'), toast: T(`اتشال ${u.name}.`, `${u.name} is removed.`) });
      const linkD = dlg({ title: T(`تعمل لينك تفعيل جديد لـ${u.name}؟`, `Make a new set-up link for ${u.name}?`), text: T('أي لينك قديم هيقف. ينفع كمان لو نسي كلمة السر: بيعمل واحدة جديدة من اللينك.', 'Any earlier link stops working. Also for a forgotten password: they set a new one from the link.'), ok: T('اعمل لينك جديد', 'Make a new link'), patch: { stLink: u.id, stOpen: '' } });
      const pays = u.roles.includes('finance') || u.roles.includes('owner');
      const panel = !open ? '' : `<form class="nm-st-edit na-form" onsubmit="return false"><label>${T('الاسم', 'Name')}<input type="text" value="${esc(u.name)}"></label><div class="nm-roles-pick"><b>${T('الدور (ممكن أكتر من واحد)', 'Role (more than one is fine)')}</b>${checks(u.roles)}</div>${u.me ? `<p class="nm-hint">${T('ما ينفعش تشيل دور الإدارة من نفسك أو توقّف نفسك.', 'You cannot remove your own Management role or turn yourself off.')}</p>` : `<p class="nm-hint">${pays ? T('بيأكّد وصول التحويلات: ده جزء من دور «الحسابات».', 'Confirms that transfers arrived: that is part of the Finance role.') : T('عشان يأكّد وصول التحويلات: اديله دور «الحسابات».', 'To let them confirm transfers: give them the Finance role.')}</p>`}
        <div class="nm-st-foot">${u.me ? '<span></span>' : `<div class="nm-st-more"><button type="button" class="btn btn-sm" ${set(linkD)}>${T('لينك تفعيل جديد', 'New set-up link')}</button><button type="button" class="btn btn-sm na-danger" ${set(rmD)}>${T('شيله من الفريق', 'Remove from the team')}</button></div>`}<div class="nm-form-end"><button type="button" class="btn" ${set({ stOpen: '' })}>${T('إلغاء', 'Cancel')}</button><button type="button" class="btn btn-primary" ${set({ stOpen: '', toast: { text: T('اتحفظ.', 'Saved.') } })}>${T('حفظ', 'Save')}</button></div></div></form>`;
      return `<div class="na-row nm-st${open ? ' open' : ''}${u.off ? ' off' : ''}"><span class="na-avatar">${esc(u.name.slice(0, 1))}</span><div><b>${esc(u.name)}</b>${u.me ? ` ${tag('', T('إنت', 'You'))}` : ''} ${u.roles.map((r) => tag('blue', ROLE[r])).join(' ')} ${st}<small>${T('اسم الدخول: ', 'Sign-in name: ')}${ltr(u.user)}<span class="nm-sepd">${SEP}</span><span class="nm-brk">${u.last ? T('آخر دخول ', 'last signed in ') + esc(when(u.last)) : T('لسه ما دخلش', 'never signed in')}</span></small></div><div class="na-acts">${open ? '' : `${u.me ? '' : u.off ? `<button type="button" class="btn btn-sm" ${set({ toast: { text: T(`${u.name} يقدر يدخل تاني.`, `${u.name} can sign in again.`) } })}>${T('شغّله', 'Turn on')}</button>` : `<button type="button" class="btn btn-sm" ${set(offD)}>${T('وقّفه', 'Turn off')}</button>`}<button type="button" class="btn btn-sm" ${set({ stOpen: u.id })}>${T('تعديل', 'Edit')}</button>`}</div>${panel}</div>`;
    };
    const roles = `<div><h2 class="na-h2">${T('كل دور بيشوف ويعمل إيه', 'What each role sees and does')}</h2><div class="nm-rolegrid">${ROLE_CARDS().map(([r, sees, does, not]) => `<div class="na-card nm-rolecard"><h3>${esc(ROLE[r])}</h3><dl><dt>${T('بيشوف', 'Sees')}</dt><dd>${esc(sees)}</dd><dt>${T('بيعمل', 'Does')}</dt><dd>${esc(does)}</dd>${not ? `<dt class="no">${T('ممنوع', 'Never')}</dt><dd>${esc(not)}</dd>` : ''}</dl></div>`).join('')}</div><p class="nm-hint nm-roles-foot">${T('كل اللي بيتعمل بيتسجل في «سجل النشاط» باسم صاحبه.', 'Everything done is recorded in the activity log under the person\'s name.')}</p></div>`;
    return head(T('الفريق والصلاحيات', 'Team and roles'), T('مين بيدخل لوحة التحكم، وكل واحد بيشوف ويعمل إيه.', 'Who signs in to the dashboard, and what each person sees and does.'))
      + `<div class="na-toolbar"><span class="nm-count">${list.length ? cnt(list.length, { ar: ['شخص واحد', 'شخصين', '{n} أشخاص', '{n} شخص'], en: ['1 person', '{n} people'] }) + T(' في الفريق', ' on the team') : ''}</span>${S.stAdd ? '' : `<button type="button" class="btn btn-primary na-main" ${set({ stAdd: true })}>${I('plus')}<span>${T('ضيف حد للفريق', 'Add a team member')}</span></button>`}</div>`
      + link + addForm
      + (list.length ? `<div class="na-list">${list.map(row).join('')}</div>` : empty(T('لسه مفيش حد في الفريق', 'Nobody is on the team yet'), T('ضيف أول واحد واختار له دور. هو اللي بيعمل كلمة السر بتاعته من لينك بتبعتهوله.', 'Add the first person and pick a role. They set their own password from a link you send.')))
      + roles;
  }

  // ---- activity log ----
  function vActivity() {
    const all = ((D.activity && D.activity.entries) || []).map((e) => ({ at: e.at, who: who(e.who) || '—', whoId: e.whoId || (e.who && e.who.id) || 'owner', role: (e.roles || [])[0], emergency: Boolean(e.emergency), what: tr(e.summary) || tr(e.label) || '', res: e.outcome === 'failed' || e.status >= 500 ? 'failed' : e.status === 202 && e.approvalId ? 'pending' : e.status >= 400 ? 'refused' : 'ok' }));
    // (202 is "sent for approval" only when the line carries an approval: a backup Management starts also answers 202)
    // (a team member sees their own lines only: here, the lines of the people who hold this role)
    const mine = owner ? all : all.filter((e) => !e.emergency && e.role === role);
    let list = mine.filter((e) => !S.acWho || e.whoId === S.acWho);
    const t = today();
    if (S.acDays === 'today') list = list.filter((e) => dayOf(e.at) === t);
    if (S.acDays === 'week') { const d = new Date(); d.setUTCDate(d.getUTCDate() - 6); const from = dayOf(d.toISOString()); list = list.filter((e) => dayOf(e.at) >= from); }
    if (S.acDays === 'none') list = [];
    const RES = { ok: ['green', T('اتعمل', 'Done')], pending: ['amber', T('اتبعت للموافقة', 'Sent for approval')], refused: ['red', T('اترفض', 'Refused')], failed: ['red', T('حصلت مشكلة', 'Failed')] };
    const groups = []; const ph = phone();
    for (const e of list) { const d = dayOf(e.at); if (!groups.length || groups[groups.length - 1].day !== d) groups.push({ day: d, rows: [] }); groups[groups.length - 1].rows.push(e); }
    const out = groups.map((g) => `<h3 class="nm-day">${g.day === t ? T('النهارده، ', 'Today, ') : ''}${esc(dayName(g.day))}</h3><div class="na-list">${g.rows.map((e) => `<div class="na-row nm-act"><span class="nm-time">${esc(timeOf(e.at))}</span><div><span class="nm-what">${said(e.what)}</span>${owner ? `<small><b>${esc(e.who)}</b>${e.role && e.who !== ROLE[e.role] ? `${SEP}${esc(ROLE[e.role] || '')}` : ''}${e.emergency ? ` ${tag('', T('دخول طوارئ', 'Emergency sign-in'))}` : ''}${ph ? ` ${tag(RES[e.res][0], RES[e.res][1])}` : ''}</small>` : ph ? `<small>${tag(RES[e.res][0], RES[e.res][1])}</small>` : ''}</div>${ph ? '' : `<div class="na-acts">${tag(RES[e.res][0], RES[e.res][1])}</div>`}</div>`).join('')}</div>`).join('');
    const seen = new Map(); all.forEach((e) => { if (!seen.has(e.whoId)) seen.set(e.whoId, e.emergency ? ROLE.owner + T(' (دخول الطوارئ)', ' (emergency sign-in)') : e.who); });
    const people = owner ? [['', T('كل الفريق', 'Everyone')]].concat([...seen]) : [];
    const DAYS = [['all', T('الكل', 'All')], ['today', T('النهارده', 'Today')], ['week', T('آخر ٧ أيام', 'Last 7 days')], ['custom', T('اختار أيام', 'Choose days')]];
    return head(T('سجل النشاط', 'Activity log'), owner ? T('كل حاجة اتعملت في لوحة التحكم: مين، وإمتى، وإيه، وحصل إيه. الأحدث الأول.', 'Everything done in the dashboard: who, when, what and how it ended. Newest first.') : T('اللي عملته في لوحة التحكم. الأحدث الأول.', 'What you did in the dashboard. Newest first.'))
      + `<div class="na-toolbar nm-ac-tools">${owner ? `<select class="nm-select" aria-label="${T('الشخص', 'Person')}" data-sel="acWho">${people.map(([id, n]) => `<option value="${esc(id)}"${S.acWho === id ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>` : ''}<div class="na-chips">${DAYS.map(([id, l]) => chip(l, { acDays: id }, S.acDays === id || (S.acDays === 'none' && id === 'custom'))).join('')}</div>${phone() ? '' : `<button type="button" class="btn na-main nm-quiet"${list.length ? '' : ' disabled'}>${I('down')}<span>${T('نزّل ملف إكسل', 'Download for Excel')}</span></button>`}</div>`
      + (S.acDays === 'custom' || S.acDays === 'none' ? `<div class="nm-dates"><label>${T('من', 'From')}<input type="text" dir="${ar ? 'rtl' : 'ltr'}" placeholder="${T('يوم/شهر/سنة', 'dd/mm/yyyy')}" value="${S.acDays === 'none' ? dateBox(new Date(Date.UTC(2026, 9, 1, 12))) : ''}"></label><label>${T('لحد', 'To')}<input type="text" dir="${ar ? 'rtl' : 'ltr'}" placeholder="${T('يوم/شهر/سنة', 'dd/mm/yyyy')}" value="${S.acDays === 'none' ? dateBox(new Date(Date.UTC(2026, 9, 7, 12))) : ''}"></label></div>` : '')
      + (list.length ? `<p class="nm-total">${cnt(list.length, C.line)}${T('، بتوقيت القاهرة', ', Cairo time')}</p>${out}${phone() ? `<div class="na-toolbar nm-after"><button type="button" class="btn na-main nm-quiet">${I('down')}<span>${T('نزّل ملف إكسل', 'Download for Excel')}</span></button></div>` : ''}` : mine.length ? empty(T('مفيش حاجة متسجلة في الأيام دي', 'Nothing is recorded for these days'), T('غيّر الأيام أو الشخص.', 'Change the days or the person.'), `<button type="button" class="btn" ${set({ acDays: 'all', acWho: '' })}>${T('اعرض الكل', 'Show everything')}</button>`) : empty(T('لسه مفيش حاجة متسجلة', 'Nothing is recorded yet'), owner ? T('أي حاجة تتعمل في لوحة التحكم هتتسجل هنا باسم صاحبها.', 'Anything done in the dashboard is recorded here under the person\'s name.') : T('أي حاجة تعملها في لوحة التحكم هتتسجل هنا.', 'Anything you do in the dashboard is recorded here.')));
  }

  // ---- rights requests ----
  function vRights() {
    const lib = owner; // Operations cannot open Ready designs
    // (the sender types one contact line: an email, a mobile, or both)
    const all = ((D.rights && D.rights.takedowns) || []).map((r) => { const c = String(r.contact || ''); const email = (/[^\s/،,;]+@[^\s/،,;]+\.[a-z]{2,}/i.exec(c) || [''])[0]; const tel = (/(?:\+?2)?01\d{9}/.exec(latin(c).replace(/[\s-]/g, '')) || [''])[0]; return { id: r.id, open: r.status !== 'done', at: r.at, doneAt: r.doneAt, name: r.name, email, tel, contact: email || tel ? '' : c, holder: r.owner || '', link: r.link || '', design: /[?&]id=/.test(r.link || ''), details: r.details || '', note: r.note || '' }; });
    const open = all.filter((r) => r.open); const done = all.filter((r) => !r.open);
    const shown = S.rtView === 'open' ? open : S.rtView === 'done' ? done : all;
    const item = (r) => `<article class="na-card nm-rt${r.open ? '' : ' done'}"><div class="nm-ap-head">${r.open ? tag('amber', T('مفتوح', 'Open')) : tag('green', T('خلص', 'Handled'))}<b><bdi>${esc(r.name)}</bdi></b><span class="nm-when">${T('اتبعت ', 'Sent ')}${esc(when(r.at))}${r.doneAt ? `${SEP}${T('خلص ', 'handled ')}${esc(shortDay(r.doneAt))}` : ''}</span></div>
      <p class="nm-rt-text" dir="auto">${esc(r.details)}</p>
      <dl class="nm-dl wide"><div><dt>${T('صاحب الحق', 'Rights holder')}</dt><dd><bdi>${esc(r.holder)}</bdi></dd></div>${r.link ? `<div><dt>${T('الرابط', 'Link')}</dt><dd><a href="#" onclick="return false" dir="ltr">${esc(r.link)}</a></dd></div>` : ''}<div><dt>${T('التواصل', 'Contact')}</dt><dd>${r.contact ? `<bdi>${esc(r.contact)}</bdi>` : `${r.email ? ltr(r.email) : ''}${r.email && r.tel ? (phone() ? '<br>' : SEP) : ''}${r.tel ? ltr(r.tel) : ''}`}</dd></div></dl>
      <div class="nm-rt-acts">${r.email ? `<a class="btn btn-sm" href="#" onclick="return false">${I('mail')} ${T('إيميل', 'Email')}</a>` : ''}${r.tel ? `<a class="btn btn-sm" href="#" onclick="return false">${I('phone')} ${T('اتصال', 'Call')}</a><a class="btn btn-sm" href="https://wa.me/" onclick="return false">${T('واتساب', 'WhatsApp')}</a>` : ''}${r.design && lib ? `<button type="button" class="btn btn-sm" data-nmgo="library">${T('افتح التصميم في «تصميمات جاهزة»', 'Open the design in Ready designs')}</button>` : ''}</div>
      ${r.design && !lib && r.open ? `<p class="na-note">${T('لو معاه حق: اطلب من الإدارة توقّف التصميم أو تمسحه قبل ما تعلّم الطلب إنه خلص.', 'If they are right: ask Management to pause or delete the design before you mark the request handled.')}</p>` : ''}
      <div class="nm-decide"><input type="text" aria-label="${T('ملاحظتك', 'Your note')}" placeholder="${T('ملاحظتك (الفريق بس اللي بيشوفها)', 'Your note (only the team sees it)')}" value="${esc(r.note)}">${r.open ? `<button type="button" class="btn btn-primary" ${set({ toast: { text: T('اتعلّم إنه خلص.', 'Marked handled.'), undo: true } })}>${I('check')} ${T('علّم إنه خلص', 'Mark handled')}</button>` : `<button type="button" class="btn" ${set({ toast: { text: T('الطلب اتفتح تاني.', 'The request is open again.') } })}>${T('افتحه تاني', 'Open again')}</button>`}</div></article>`;
    return head(T('طلبات الحقوق', 'Rights requests'), lib ? T('حد بيقول إن تصميم بيستخدم شغله أو اللوجو بتاعه من غير إذن. راجع التصميم ورد عليه، وبعدين علّم الطلب إنه خلص.', 'Someone says a design uses their work or logo without permission. Check the design and reply, then mark the request handled.') : T('حد بيقول إن تصميم بيستخدم شغله أو اللوجو بتاعه من غير إذن. راجع الرابط ورد عليه؛ الإدارة هي اللي بتوقّف التصميم.', 'Someone says a design uses their work or logo without permission. Check the link and reply; Management pauses the design.'))
      + `<div class="na-toolbar"><div class="na-chips">${chip(T('مفتوحة', 'Open'), { rtView: 'open' }, S.rtView === 'open', open.length)}${chip(T('خلصت', 'Handled'), { rtView: 'done' }, S.rtView === 'done', done.length)}${chip(T('الكل', 'All'), { rtView: 'all' }, S.rtView === 'all')}</div></div>`
      + (shown.length ? `<div class="nm-stack">${shown.map(item).join('')}</div>` : all.length ? empty(S.rtView === 'open' ? T('مفيش طلبات مفتوحة', 'No open requests') : T('مفيش طلبات هنا', 'No requests here'), S.rtView === 'open' ? T('كل الطلبات اتردّ عليها.', 'Every request has been handled.') : '') : empty(T('مفيش طلبات حقوق', 'No rights requests'), T('لما حد يبعت طلب من صفحة «الحقوق وطلبات الإزالة» في الموقع هيظهر هنا.', 'When someone sends a request from the site\'s "Rights and takedown requests" page it shows here.')));
  }

  // ---- private preview ----
  function vPreview() {
    if (!owner) return '';
    const real = D.preview || { on: false, people: [] };
    const on = Boolean(real.on);
    const people = (real.people || []).map((p) => ({ id: p.id, name: p.name, code: p.code, visits: p.visits || 0, last: p.lastSeen, off: p.off }));
    const sw = on
      ? dlg({ title: T('تفتح الموقع للكل دلوقتي؟', 'Open the site to everyone now?'), text: T('أي حد معاه العنوان هيقدر يشوف الموقع ويطلب، وجوجل يقدر يظهّره في البحث.', 'Anyone with the address will be able to see the site and order, and Google can list it.'), ok: T('افتح الموقع للكل', 'Open the site to everyone'), toast: T('الموقع بقى مفتوح للكل.', 'The site is open to everyone.') })
      : dlg({ title: T('ترجّع الموقع خاص؟', 'Make the site private again?'), text: T('المدعوين اللي في القائمة (الشغالين) وإنت والفريق بس هتقدروا تدخلوا. أي حد تاني هيشوف صفحة «قريبًا».', 'Only the invited people on the list (those turned on), you and the team will get in. Everyone else sees an "Opening soon" page.'), ok: T('رجّع الموقع خاص', 'Make the site private'), toast: T('الموقع بقى خاص.', 'The site is private.') });
    const state = `<div class="na-card nm-pv-state"><div><span class="nm-pv-l">${T('الموقع دلوقتي', 'The site is now')}</span><b>${on ? T('خاص: للمدعوين بس', 'Private: invited people only') : T('مفتوح للكل', 'Open to everyone')}</b><small>${on ? T('المدعوين (وإنت والفريق) بس يقدروا يفتحوه. أي حد تاني بيشوف صفحة «قريبًا»، وجوجل مش بيظهّره في البحث.', 'Only invited people (and you and the team) can open it. Everyone else sees an "Opening soon" page, and Google does not list it.') : T('أي حد يقدر يشوف الموقع ويطلب. لينكات الدعوة مش محتاجة دلوقتي.', 'Anyone can see the site and order. Invitation links are not needed now.')}</small></div><button type="button" class="btn" ${set(sw)}>${on ? T('افتح الموقع للكل', 'Open the site to everyone') : T('رجّع الموقع خاص', 'Make the site private again')}</button></div>`;
    const invite = `<form class="na-toolbar nm-pv-add" onsubmit="return false"><label class="na-find nm-noicon"><input type="text" aria-label="${T('اسم المدعو', 'Their name')}" placeholder="${T('اسم المدعو، مثلًا: منى', 'Their name, e.g. Mona')}"></label>${S.pvCode ? `<label class="na-find nm-noicon nm-pv-code"><input type="text" dir="ltr" aria-label="${T('كود من اختيارك', 'Your own code')}" placeholder="${T('كود من ٦ لـ ٢٤ حرف إنجليزي أو رقم', '6 to 24 English letters or digits')}"></label>` : `<button type="button" class="link-btn nm-pv-own" ${set({ pvCode: true })}>${T('كود من اختيارك', 'Choose the code yourself')}</button>`}<button type="button" class="btn btn-primary na-main" ${set({ toast: { text: T('الدعوة جاهزة واللينك اتنسخ. ابعته على واتساب.', 'The invitation is ready and the link is copied. Send it on WhatsApp.') } })}>${I('plus')}<span>${T('اعمل لينك دعوة', 'Make an invitation link')}</span></button></form>`;
    const row = (p) => {
      const st = p.off ? tag('', T('متوقف', 'Turned off')) : p.visits ? tag('green', T('فتح اللينك', 'Opened the link')) : tag('amber', T('لسه ما فتحش اللينك', 'Has not opened it yet'));
      const offD = dlg({ title: T(`توقّف دخول ${p.name}؟`, `Turn off ${p.name}'s access?`), text: T('اللينك بتاعه هيبطل يشتغل على طول، وتقدر ترجّعه بعدين.', 'Their link stops working at once; you can let them in again later.'), ok: T('وقّف الدخول', 'Turn off'), toast: T(`دخول ${p.name} اتوقف.`, `${p.name}'s access is turned off.`), undo: true });
      const rmD = dlg({ title: T(`تشيل دعوة ${p.name}؟`, `Remove ${p.name}'s invitation?`), text: T('اللينك بتاعه هيبطل يشتغل على طول ومش هيرجع. لو عايز تدخّله تاني هتعمل له دعوة جديدة.', 'Their link stops working at once, for good. To let them in again you make a new invitation.'), ok: T('شيل الدعوة', 'Remove the invitation'), danger: true, alt: p.off ? '' : T('وقّف الدخول بدل كده', 'Turn off instead'), toast: T(`دعوة ${p.name} اتشالت.`, `${p.name}'s invitation is removed.`) });
      return `<div class="na-row nm-pv${p.off ? ' off' : ''}"><span class="na-avatar">${esc(p.name.slice(0, 1))}</span><div><b dir="auto">${esc(p.name)}</b> ${st}<small>${T('الكود: ', 'Code: ')}${ltr(p.code)}${p.visits ? `${SEP}${cnt(p.visits, C.visit)}${SEP}${T('آخر زيارة ', 'last visit ')}${esc(shortDay(p.last))}` : ''}</small></div><div class="na-acts">${p.off ? `<button type="button" class="btn btn-sm" ${set({ toast: { text: T(`${p.name} يقدر يدخل تاني.`, `${p.name} can get in again.`) } })}>${T('رجّع الدخول', 'Let in again')}</button>` : `<a class="btn btn-sm" href="https://wa.me/" onclick="return false">${T('واتساب', 'WhatsApp')}</a><button type="button" class="btn btn-sm" ${set({ toast: { text: T('اللينك اتنسخ.', 'Link copied.') } })}>${T('انسخ اللينك', 'Copy the link')}</button><button type="button" class="btn btn-sm" ${set(offD)}>${T('وقّف الدخول', 'Turn off')}</button>`}<button type="button" class="btn btn-sm na-danger" ${set(rmD)}>${T('شيل', 'Remove')}</button></div></div>`;
    };
    return head(T('الافتتاح الخاص', 'Private preview'), T('الموقع خاص ولا مفتوح للكل، ومين المدعوين قبل الافتتاح. كل مدعو له لينك باسمه.', 'Whether the site is private or open to everyone, and who is invited before it opens. Each person has a link of their own.'))
      + state + `<div><h2 class="na-h2">${T('المدعوين', 'Invited people')}${people.length ? ` <small class="nm-h2n">${NUM(people.length)}</small>` : ''}</h2>${invite}${people.length ? `<div class="na-list">${people.map(row).join('')}</div>` : empty(T('لسه مفيش حد مدعو', 'Nobody is invited yet'), on ? T('اكتب اسم واعمل له لينك دعوة، وابعته على واتساب.', 'Type a name, make an invitation link and send it on WhatsApp.') : T('الدعوات بتتستخدم لما الموقع يبقى خاص. تقدر تجهّزها من دلوقتي.', 'Invitations are used while the site is private. You can prepare them now.'))}</div>`;
  }

  // ---- backups ----
  function vBackup() {
    if (!owner) return '';
    const size = (n) => { const u = ar ? ['بايت', 'كيلوبايت', 'ميجابايت', 'جيجابايت'] : ['B', 'KB', 'MB', 'GB']; let i = 0; let v = Number(n) || 0; while (v >= 1024 && i < 3) { v /= 1024; i++; } return `${NUM(Math.round(v * 10) / 10)} ${u[i]}`; };
    const list = ((D.backups && D.backups.backups) || []).map((b) => ({ name: b.name, at: b.at, size: size(b.bytes) }));
    const delD = (b) => dlg({ title: T('تمسح النسخة دي من السيرفر؟', 'Delete this backup from the server?'), text: `${T('نسخة ', 'The backup of ')}${when(b.at)} (${b.size}). ${T('النسخ اللي نزّلتها على جهازك بتفضل عندك.', 'Copies you downloaded to your device stay with you.')}`, ok: T('امسح النسخة', 'Delete the backup'), danger: true, toast: T('النسخة اتمسحت من السيرفر.', 'The backup is deleted from the server.') });
    // (a backup being made: the page asks the server every second and shows how far it is; drawn here at 42%, with the
    // number of files the activity log recorded for the last backup and the size of the newest one)
    const files = (() => { const e = ((D.activity && D.activity.entries) || []).find((x) => /backups$/.test(x.path || '') && x.method === 'POST'); const m = e && /\((\d+)/.exec(latin(tr(e.summary))); return m ? Number(m[1]) : 0; })();
    const making = S.bkMaking ? `<div class="na-card nm-bk-making"><b>${T('بنعمل النسخة الاحتياطية: ', 'Making the backup: ')}${NUM(42)}${ar ? '٪' : '%'}</b><small>${[files ? cnt(files, { ar: ['ملف واحد', 'ملفين', '{n} ملفات', '{n} ملف'], en: ['1 file', '{n} files'] }) : '', list[0] ? list[0].size : ''].filter(Boolean).join(SEP)}${files || list[0] ? '. ' : ''}${T('تقدر تكمّل شغلك، وهتظهر هنا أول ما تخلص.', 'You can carry on working; it shows here when it is ready.')}</small><div class="nm-bar"><span style="width:42%"></span></div></div>` : '';
    return head(T('النسخ الاحتياطي', 'Backups'), T('ملف واحد فيه كل اللي الموقع حافظه: الطلبات، العملاء، الكوبونات، الفريق، التصميمات وملفات الطباعة، صور المنتجات وسجل النشاط.', 'One file with everything the site has saved: orders, customers, coupons, the team, designs and print files, product photos and the activity log.'))
      + `<div class="na-toolbar"><span class="nm-count">${list.length ? T('على السيرفر: ', 'On the server: ') + cnt(list.length, { ar: ['نسخة واحدة', 'نسختين', '{n} نسخ', '{n} نسخة'], en: ['1 backup', '{n} backups'] }) : ''}</span><button type="button" class="btn btn-primary na-main" ${S.bkMaking ? 'disabled' : set({ bkMaking: true })}>${I('plus')}<span>${T('اعمل نسخة احتياطية دلوقتي', 'Make a backup now')}</span></button></div>`
      + `<p class="na-note warn nm-icon">${I('lock')}<span>${T('الملف فيه أسامي العملاء وأرقامهم وعناوينهم: احفظه في مكان خاص (مش لينك متشارك)، وامسح النسخ القديمة.', 'The file holds customers\' names, phone numbers and addresses: keep it somewhere private (not a shared link), and delete old copies.')}</span></p>`
      + making
      + (list.length ? `<div class="na-list">${list.map((b) => `<div class="na-row nm-2 nm-bk"><div><b>${esc(when(b.at))}</b><small>${esc(b.size)}${SEP}${ltr(b.name)}</small></div><div class="na-acts"><button type="button" class="btn btn-sm btn-primary" ${set({ toast: { text: T('التحميل بدأ: شوف التحميلات في المتصفح.', 'The download started: see your browser\'s downloads.') } })}>${I('down')} ${T('نزّل', 'Download')}</button><button type="button" class="btn btn-sm na-danger" ${set(delD(b))}>${T('حذف', 'Delete')}</button></div></div>`).join('')}</div>` : S.bkMaking ? '' : empty(T('مفيش نسخة احتياطية على السيرفر', 'No backup on the server'), T('اعمل واحدة، وبعدين نزّلها واحفظها في مكان آمن.', 'Make one, then download it and keep it somewhere safe.')))
      + `<p class="nm-hint">${T('النسخ بتفضل على السيرفر ٣ أيام (آخر نسختين) وبعدين بتتمسح: نزّلها واحفظها في مكان آمن، زي فولدر خاص على السحابة وعلى الكمبيوتر بتاعك.', 'Backups stay on the server for 3 days (the newest 2), then they are deleted: download them and keep them somewhere safe, for example a private cloud folder and your computer.')}</p>
      <details class="na-fold nm-tech"><summary>${T('الملف مافيهوش إيه؟', 'What is not in the file?')}${I('chev')}</summary><div class="in"><p>${T('كود الموقع وكلمات السر مش جوه الملف: دول محفوظين عند اللي بيدير الاستضافة.', 'The site\'s code and its passwords are not in the file: whoever runs the hosting keeps them.')}</p><p class="nm-hint">${T('للمبرمج: الكود على GitHub، وكلمات السر والمفاتيح في إعدادات Hostinger.', 'For the developer: the code is on GitHub; passwords and keys are in Hostinger\'s settings.')}</p></div></details>`;
  }

  // ---------- dialog and toast (the shell's parts) ----------
  let layerExtra = '';
  function drawLayer() {
    const d = S.dialog; const t = S.toast;
    layer.innerHTML = layerExtra + (d ? `<div class="na-scrim" ${set({ dialog: null })}></div><div class="na-dialog" role="alertdialog" aria-modal="true"><h3>${esc(d.title)}</h3><p>${esc(d.text)}</p><div class="acts">${d.alt ? `<button type="button" class="btn nm-alt" ${set({ dialog: null })}>${esc(d.alt)}</button>` : ''}<button type="button" class="btn" ${set({ dialog: null })}>${T('إلغاء', 'Cancel')}</button><button type="button" class="btn ${d.danger ? 'na-danger nm-danger' : 'btn-primary'}" ${set(Object.assign({ dialog: null, toast: d.toast ? { text: d.toast, undo: d.undo } : null }, d.patch || {}))}>${esc(d.ok)}</button></div></div>` : '')
      + (t ? `<div class="na-toast" role="status"><span>${esc(t.text)}</span>${t.undo ? `<button type="button" ${set({ toast: null })}>${T('تراجع', 'Undo')}</button>` : ''}</div>` : '');
  }

  // ---------- drawing and events ----------
  const DRAW = { accounts: vAccounts, coupons: vCoupons, customers: vCustomers, approvals: vApprovals, staff: vStaff, activity: vActivity, rights: vRights, preview: vPreview, backup: vBackup };
  function draw(only) {
    for (const id of Object.keys(views)) { if (only && only !== id) continue; try { views[id].innerHTML = DRAW[id](); } catch (e) { console.log('nm draw', id, String(e)); } }
    drawLayer();
    document.querySelectorAll('.nm-view .na-chips').forEach((c) => { const on = c.querySelector('.na-chip.on'); if (!on || c.scrollWidth <= c.clientWidth) return; const r = on.getBoundingClientRect(); const b = c.getBoundingClientRect(); if (r.left < b.left || r.right > b.right) c.scrollLeft += (r.left + r.width / 2) - (b.left + b.width / 2); });
  }
  let toastTimer = 0;
  async function apply(patch) {
    const periodChanged = 'period' in patch && patch.period !== S.period;
    if (patch.sample) patch = Object.assign({}, patch, { sample: Object.assign({}, S.sample, patch.sample) });
    Object.assign(S, patch);
    if (periodChanged && S.period !== 'custom') { const [f, t] = range(S.period); D.acc = (await api(`/api/admin/accounts?from=${f}&to=${t}`)) || D.acc; }
    draw();
    clearTimeout(toastTimer); if (S.toast && !O.still) toastTimer = setTimeout(() => { S.toast = null; drawLayer(); }, 5000);
  }
  window.__nmSet = apply; window.__nmState = S;
  document.addEventListener('click', (e) => {
    const s = e.target.closest('[data-set]');
    if (s && (s.closest('.nm-view') || s.closest('#nm-layer'))) { e.preventDefault(); try { apply(JSON.parse(s.dataset.set)); } catch (err) { console.log('nm set', String(err)); } return; }
    // delivery prices: "free from 0" makes delivery free on every order, so it asks first (today: the browser's own box)
    const dv = e.target.closest('[data-nm-dlv]');
    if (dv && dv.closest('.nm-view')) {
      const box = document.getElementById('nm-dlv-free'); const raw = box ? latin(box.value).trim() : ''; if (box) S.dlvFree = box.value;
      const done = tt('dlvp.saved', T('اتحفظت أسعار التوصيل، والموقع بيستخدمها دلوقتي.', 'Delivery prices saved: the site uses them now.'));
      apply(raw !== '' && Number(raw) === 0 ? dlg({ title: T('التوصيل يبقى مجاني لكل الطلبات؟', 'Make delivery free on every order?'), text: T('«مجاني من» مكتوب فيها صفر: أي طلب، مهما كان صغير، هيتشحن من غير ما العميل يدفع توصيل.', '"Free from" is 0: every order, however small, ships with no delivery charge to the customer.'), ok: T('احفظ والتوصيل مجاني', 'Save: delivery is free'), toast: done }) : { toast: { text: done } });
      return;
    }
    const g = e.target.closest('[data-nmgo]'); if (g && window.__naGo) window.__naGo(g.dataset.nmgo);
  });
  document.addEventListener('input', (e) => {
    const el = e.target; if (!el.closest || !el.closest('.nm-view')) return;
    if (el.dataset.price) {
      const id = el.dataset.price; const p = D.pricing.products.find((x) => x.id === id); const k = el.dataset.k;
      S.edits[id] = S.edits[id] || {};
      if (latin(el.value).trim() === String(saved(p, k))) delete S.edits[id][k]; else S.edits[id][k] = el.value;
      el.classList.toggle('ed', S.edits[id][k] !== undefined);
      const bar = document.getElementById('nm-save'); if (bar) bar.innerHTML = saveBar();
      const row = el.closest('tr[data-row]'); if (row) { row.classList.toggle('ed', edited(p)); const x = profitOf(p); row.querySelector('.pf').innerHTML = x ? `<b>${M(x.profit)}</b><small>${NUM(x.margin)}${ar ? '٪' : '%'}</small>` : '<span class="nm-none">—</span>'; }
    } else if (el.dataset.q === 'priceQ') { S.priceQ = el.value; S.priceShown = 50; const box = document.getElementById('nm-plist'); if (box) box.innerHTML = priceList(); } else if (el.dataset.q === 'cuQ') { S.cuQ = el.value; const pos = el.selectionStart; draw('customers'); const again = views.customers.querySelector('[data-q="cuQ"]'); if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (err) { /* no cursor */ } } }
  });
  // the credit form's boxes (in the dialog): kept in the state, and the "balance after saving" line follows what is typed
  document.addEventListener('input', (e) => { const el = e.target; if (!el.dataset || !el.dataset.cu || !el.closest('#nm-layer')) return; S[el.dataset.cu] = el.value; const box = document.getElementById('nm-cu-after'); const d = el.closest('.nm-credit'); if (box && d) { box.innerHTML = creditAfter(Number(d.dataset.bal) || 0); const ok = d.querySelector('[data-cu-save]'); if (ok) ok.disabled = Boolean(box.querySelector('.bad')); } });
  document.addEventListener('change', (e) => { const el = e.target; if (el.dataset && el.dataset.sel && el.closest('.nm-view')) apply({ [el.dataset.sel]: el.value }); });
  let wasPhone = phone(); window.addEventListener('resize', () => { if (phone() !== wasPhone) { wasPhone = phone(); draw(); } });

  // ---------- the real lists, read with the page's own sign-in ----------
  const token = (() => { try { return sessionStorage.getItem('pod-admin-token') || ''; } catch (e) { return ''; } })();
  function api(p) { return fetch(p, { headers: { Authorization: 'Bearer ' + token, 'x-lang': ar ? 'ar' : 'en' } }).then((r) => (r.ok ? r.json() : null)).catch(() => null); }
  draw();
  const [f0, t0] = range('month');
  window.__nmReady = Promise.all([
    api(`/api/admin/accounts?from=${f0}&to=${t0}`), api('/api/admin/pricing'), api('/api/admin/coupons'), api('/api/admin/customers?q='), api('/api/admin/staff'), api('/api/admin/activity?limit=200'),
    api('/api/admin/approvals?status=all'), api('/api/admin/takedowns'), api('/api/admin/preview'), api('/api/admin/backups'), api('/api/admin/delivery-prices'), api('/api/admin/pay-settings'),
  ]).then((r) => {
    [D.acc, D.pricing, D.coupons, D.customers, D.staff, D.activity, D.approvals, D.rights, D.preview, D.backups, D.dlv, D.pay] = r; draw();
    // the menu's count next to "Approvals" follows the list (the shell is given a fixed count)
    if (owner) { const n = ((D.approvals && D.approvals.approvals) || []).filter((a) => a.status === 'pending').length; const real = n; const all = real + (S.sample.overLimit && ((D.approvals && D.approvals.approvals) || []).length ? 1 : 0); document.querySelectorAll('.na-side [data-go="approvals"]').forEach((b) => { let s = b.querySelector('.na-badge'); if (!all) { if (s) s.remove(); return; } if (!s) { s = document.createElement('span'); s.className = 'na-badge'; b.appendChild(s); } s.textContent = NUM(all); }); }
    return true;
  });
})();
