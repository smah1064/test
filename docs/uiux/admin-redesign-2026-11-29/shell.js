// Mock-up only: a new shell for the dashboard, laid over the real page after sign-in. Nothing is saved or sent.
// window.__na({ role, name, counts, latest, money }) builds it; window.__naOrder(data) opens "one place for an order".
(function () {
  const ar = (document.documentElement.lang || 'ar') !== 'en';
  const T = (a, e) => (ar ? a : e);
  const N = (n) => (ar ? String(n).replace(/\d/g, (c) => '٠١٢٣٤٥٦٧٨٩'[c]) : String(n));
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const P = {
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    printer: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/>',
    users: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6"/><path d="M16 4a4 4 0 010 8"/><path d="M19 15c2 1 3 3 3 6"/>',
    box: '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/>',
    film: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 3v18M17 3v18M3 8h4M3 16h4M17 8h4M17 16h4"/>',
    building: '<path d="M4 21V5l8-2v18"/><path d="M12 9l8 2v10"/><path d="M2 21h20"/><path d="M8 9v.01M8 13v.01M8 17v.01M16 13v.01M16 17v.01"/>',
    wallet: '<rect x="2" y="6" width="20" height="14" rx="2"/><path d="M2 10h20"/><path d="M16 15h2"/>',
    tag: '<path d="M20.6 13.4l-7.2 7.2a2 2 0 01-2.8 0L2 12V2h10l8.6 8.6a2 2 0 010 2.8z"/><path d="M7 7h.01"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
    team: '<circle cx="12" cy="7" r="4"/><path d="M5 21v-2a7 7 0 0114 0v2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',
    flag: '<path d="M4 22V4"/><path d="M4 4h13l-2 4 2 4H4"/>',
    db: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    more: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', truck: '<path d="M1 6h13v10H1z"/><path d="M14 9h4l4 4v3h-8"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/>',
    wa: '<path d="M3 21l1.6-5A8.5 8.5 0 1112 20.5a8.6 8.6 0 01-4-1L3 21z"/>',
  };
  const I = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;
  const ALL = ['owner', 'operations', 'finance', 'catalogue'];
  const ROLE = { owner: T('الإدارة', 'Management'), operations: T('التشغيل', 'Operations'), finance: T('الحسابات', 'Finance'), catalogue: T('المنتجات والتصميمات', 'Catalogue') };

  window.__na = function (o) {
    const role = o.role || 'owner'; const c = o.counts || {};
    document.querySelectorAll('.na-side, .na-top, .na-bottom, .na-sheet, .na-scrim, .na-order, #tab-today').forEach((e) => e.remove());
    document.body.classList.add('na');
    const dash = document.getElementById('dash');
    const MENU = [
      { id: 'today', label: T('اليوم', 'Today'), icon: 'home', roles: ALL },
      { group: T('الطلبات', 'Orders'), roles: ['owner', 'operations', 'finance'] },
      { id: 'queue', label: T('الإنتاج', 'Production'), icon: 'printer', roles: ['owner', 'operations'] },
      { id: 'review', label: T('المراجعة', 'Review'), icon: 'eye', roles: ['owner', 'operations'], badge: c.review },
      { id: 'orders', label: T('كل الطلبات', 'All orders'), icon: 'list', roles: ['owner', 'operations', 'finance'] },
      { id: 'customers', label: T('حسابات العملاء', 'Customer accounts'), icon: 'users', roles: ['owner', 'operations'] },
      { group: T('أدوات الإنتاج', 'Production tools'), roles: ['owner', 'operations'] },
      { id: 'film', label: T('فيلم DTF', 'DTF film'), icon: 'film', roles: ['owner', 'operations'] },
      { id: 'houses', label: T('المطابع', 'Printing houses'), icon: 'building', roles: ['owner', 'operations'] },
      { group: T('الكتالوج', 'Catalogue'), roles: ['owner', 'catalogue'] },
      { id: 'products', label: T('المنتجات', 'Products'), icon: 'box', roles: ['owner', 'catalogue'] },
      { id: 'library', label: T('تصميمات جاهزة', 'Ready designs'), icon: 'image', roles: ['owner', 'catalogue'] },
      { group: T('الفلوس', 'Money'), roles: ['owner', 'finance'] },
      { id: 'accounts', label: T('الحسابات', 'Accounts'), icon: 'wallet', roles: ['owner', 'finance'] },
      { id: 'coupons', label: T('الكوبونات', 'Coupons'), icon: 'tag', roles: ['owner', 'finance'] },
      { group: T('الإدارة والإعدادات', 'Management and settings'), roles: ALL },
      { id: 'approvals', label: role === 'owner' ? T('الموافقات', 'Approvals') : T('طلباتي للموافقة', 'My requests'), icon: 'shield', roles: ['owner', 'finance', 'catalogue'], badge: role === 'owner' ? c.approvals : 0 },
      { id: 'staff', label: T('الفريق والصلاحيات', 'Team and roles'), icon: 'team', roles: ['owner'] },
      { id: 'activity', label: T('سجل النشاط', 'Activity log'), icon: 'clock', roles: ALL },
      { id: 'rights', label: T('طلبات الحقوق', 'Rights requests'), icon: 'flag', roles: ['owner', 'operations'] },
      { id: 'preview', label: T('الافتتاح الخاص', 'Private preview'), icon: 'lock', roles: ['owner'] },
      { id: 'backup', label: T('النسخ الاحتياطي', 'Backups'), icon: 'db', roles: ['owner'] },
    ].filter((m) => m.roles.includes(role));
    const link = (m, extra) => `<button type="button" class="na-link${extra || ''}" data-go="${m.id}">${I(m.icon)}<span>${esc(m.label)}</span>${m.badge ? `<span class="na-badge">${N(m.badge)}</span>` : ''}</button>`;
    const logo = document.querySelector('.site-header .brand img:not([hidden])') || document.querySelector('.site-header .brand img');
    const logoSrc = logo ? (logo.getAttribute('src') || logo.dataset.logoSrc) : '/img/logo-ar-header.svg';

    // side menu
    const side = document.createElement('aside'); side.className = 'na-side';
    side.innerHTML = `<div class="na-brand"><img src="${logoSrc}" alt=""><span>${T('لوحة التحكم', 'Dashboard')}</span></div><nav class="na-nav">${MENU.map((m) => (m.group ? `<div class="na-group">${esc(m.group)}</div>` : link(m))).join('')}</nav>
      <div class="na-me"><span class="na-avatar">${esc((o.name || 'م').slice(0, 1))}</span><span><b>${esc(o.name || ROLE[role])}</b><small>${esc(ROLE[role])}</small></span></div>`;
    document.body.appendChild(side);

    // top bar
    const top = document.createElement('div'); top.className = 'na-top';
    top.innerHTML = `<img class="na-logo" src="${logoSrc}" alt=""><label class="na-search">${I('search')}<input type="search" placeholder="${T('دوّر برقم الطلب، الموبايل، اسم العميل أو المنتج', 'Search by order number, mobile, customer or product')}" value="${esc(o.search || '')}">${o.search ? results(o) : ''}</label><span class="na-spacer"></span>
      <button type="button" class="btn btn-sm na-lang">${ar ? 'English' : 'العربية'}</button><button type="button" class="btn btn-sm na-out">${T('خروج', 'Sign out')}</button>`;
    dash.insertBefore(top, dash.firstChild);

    // Today
    const today = document.createElement('section'); today.id = 'tab-today'; today.innerHTML = todayHtml(role, o);
    top.insertAdjacentElement('afterend', today);

    // phone: bottom bar and the "more" sheet
    const BAR = { owner: ['today', 'queue', 'review', 'orders'], operations: ['today', 'queue', 'review', 'orders'], finance: ['today', 'orders', 'accounts', 'coupons'], catalogue: ['today', 'products', 'library'] }[role];
    const bar = document.createElement('nav'); bar.className = 'na-bottom'; bar.style.gridTemplateColumns = `repeat(${BAR.length + 1}, 1fr)`;
    bar.innerHTML = BAR.map((id) => { const m = MENU.find((x) => x.id === id); return `<button type="button" data-go="${id}">${I(m.icon)}<span>${esc(id === 'orders' ? T('الطلبات', 'Orders') : id === 'library' ? T('التصميمات', 'Designs') : m.label)}</span>${m.badge ? `<span class="na-badge">${N(m.badge)}</span>` : ''}</button>`; }).join('') + `<button type="button" data-more>${I('more')}<span>${T('المزيد', 'More')}</span></button>`;
    document.body.appendChild(bar);
    const openSheet = () => {
      closeSheet();
      const sc = document.createElement('div'); sc.className = 'na-scrim'; sc.addEventListener('click', closeSheet);
      const sh = document.createElement('div'); sh.className = 'na-sheet';
      const rest = MENU.filter((m) => m.group || !BAR.includes(m.id)); const clean = rest.filter((m, i) => !m.group || (rest[i + 1] && !rest[i + 1].group));
      sh.innerHTML = '<div class="grab"></div>' + clean.map((m) => (m.group ? `<div class="na-group">${esc(m.group)}</div>` : link(m))).join('') + `<div class="na-group">${esc(o.name || ROLE[role])} · ${esc(ROLE[role])}</div><button type="button" class="na-link">${I('lock')}<span>${T('خروج', 'Sign out')}</span></button>`;
      document.body.append(sc, sh); sh.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) { closeSheet(); go(b.dataset.go); } });
    };
    const closeSheet = () => document.querySelectorAll('.na-sheet, .na-scrim').forEach((e) => e.remove());
    window.__naSheet = openSheet;

    function go(id) {
      if (id === 'today') dash.classList.add('na-today');
      else { dash.classList.remove('na-today'); const b = document.querySelector(`.tabs [data-tab="${id}"]`); if (b) b.click(); }
      document.querySelectorAll('[data-go]').forEach((b) => b.classList.toggle('on', b.dataset.go === id));
      scrollTo(0, 0);
    }
    window.__naGo = go;
    document.addEventListener('click', (e) => {
      const g = e.target.closest('.na-side [data-go], .na-bottom [data-go], #tab-today [data-go]'); if (g) { go(g.dataset.go); return; }
      if (e.target.closest('.na-bottom [data-more]')) openSheet();
    });
    go(o.start || 'today');
  };

  function results(o) {
    const r = o.results || [];
    return `<div class="na-results"><h5>${T('طلبات', 'Orders')}</h5>${r.map((x) => `<div class="na-res"><b>${esc(x.number)}</b><span>${esc(x.name)} <small dir="ltr">${esc(x.phone)}</small></span>${x.pill}</div>`).join('')}<h5>${T('عملاء', 'Customers')}</h5>${r.slice(0, 1).map((x) => `<div class="na-res"><span>${esc(x.name)} <small dir="ltr">${esc(x.phone)}</small></span><small style="margin-inline-start:auto">${T('طلب واحد', '1 order')}</small></div>`).join('')}</div>`;
  }

  function todayHtml(role, o) {
    const c = o.counts || {}; const m = o.money || {};
    const need = (n, title, hint, go, cls) => `<button type="button" class="na-need ${n ? cls || '' : 'zero'}" ${n ? `data-go="${go}"` : ''}><span class="n">${n ? N(n) : '✓'}</span><b>${esc(title)}</b><small>${esc(n ? hint : T('مفيش حاجة دلوقتي', 'Nothing right now'))}</small></button>`;
    const num = (v, label) => `<div class="na-num"><b>${esc(v)}</b><span>${esc(label)}</span></div>`;
    const quick = (icon, label, go) => `<button type="button" class="btn" data-go="${go}">${I(icon)}<span>${esc(label)}</span></button>`;
    const pay = need(0, T('تحويلات مستنية مراجعة', 'Transfers to check'), '', 'orders');
    const SETS = {
      owner: {
        needs: [need(c.review, T('تصميمات مستنية مراجعتك', 'Designs waiting for your review'), T('العميل مستني ردّك قبل التنفيذ', 'The customer is waiting before work starts'), 'review', 'urgent'), need(c.late, T('طلبات متأخرة', 'Late orders'), T('عدّت ميعاد الاستلام المتوقع', 'Past their expected day'), 'orders', 'warn'), need(c.fresh, T('طلبات جديدة', 'New orders'), T('لسه ما بدأش فيها شغل', 'No work started yet'), 'orders'), need(c.toPrint, T('قطع مستنية التنفيذ', 'Items waiting to be made'), T('في قائمة الشغل', 'In the work queue'), 'queue'), need(c.ready, T('طلبات جاهزة للشحن', 'Orders ready to ship'), T('كل قطعها خلصت', 'Every item is finished'), 'queue'), need(c.approvals, T('موافقات مستنياك', 'Approvals waiting for you'), T('تعديلات الفريق على المنتجات والفلوس', 'Team changes to products and money'), 'approvals'), pay],
        nums: [num(N(c.last24 || 0), T('طلبات آخر ٢٤ ساعة', 'Orders in the last 24 hours')), num(m.paid || '', T('اتدفع الشهر ده', 'Paid this month')), num(m.unpaid || '', T('لسه ما اتدفعش', 'Not paid yet')), num(N(c.printing || 0), T('بيتعمل دلوقتي', 'Being made now'))],
        quick: [quick('plus', T('ضيف كوبون', 'Add a coupon'), 'coupons'), quick('wallet', T('غيّر سعر منتج', 'Change a price'), 'accounts'), quick('box', T('ضيف منتج', 'Add a product'), 'products'), quick('team', T('ضيف حد للفريق', 'Add a team member'), 'staff')],
      },
      operations: {
        needs: [need(c.toPrint, T('قطع مستنية التنفيذ', 'Items waiting to be made'), T('ابدأ بالسريع الأول', 'Express first'), 'queue', 'urgent'), need(c.review, T('تصميمات مستنية مراجعتك', 'Designs waiting for your review'), T('العميل مستني ردّك قبل التنفيذ', 'The customer is waiting before work starts'), 'review', 'urgent'), need(c.late, T('طلبات متأخرة', 'Late orders'), T('عدّت ميعاد الاستلام المتوقع', 'Past their expected day'), 'orders', 'warn'), need(c.ready, T('طلبات جاهزة للشحن', 'Orders ready to ship'), T('كل قطعها خلصت وعلى الرف', 'Every item is finished and on its shelf'), 'queue'), need(0, T('راجعة من المطبعة: محتاجة فحص', 'Back from a printing house: to check'), '', 'queue'), need(c.stuck || 0, T('طلبات مستنية قطعة', 'Orders waiting for an item'), T('باقي قطعة واحدة عشان تتشحن', 'One item left before shipping'), 'queue', 'warn')],
        nums: [num(N(c.printing || 0), T('بيتعمل دلوقتي', 'Being made now')), num(N(c.waitingCustomer || 0), T('مستنية ردّ العميل', 'Waiting for the customer')), num(N(c.shippedToday || 0), T('اتشحنت النهارده', 'Shipped today')), num(T('٦ من ٢٠', '6 of 20'), T('رفوف مشغولة', 'Shelves in use'))],
        quick: [quick('film', T('جهّز فيلم DTF', 'Prepare a DTF film'), 'film'), quick('building', T('ابعت شغل لمطبعة', 'Send work to a printing house'), 'houses'), quick('list', T('دوّر على طلب', 'Find an order'), 'orders')],
      },
      finance: {
        needs: [pay, need(c.unpaidOrders, T('طلبات لسه ما اتدفعتش', 'Orders not paid yet'), T('مش هتدخل الشغل غير لما تتدفع', 'They will not be made until paid'), 'orders', 'warn'), need(c.noCost, T('منتجات من غير تكاليف', 'Products with no costs'), T('الربح تقريبي لحد ما تتسجل', 'Profit is approximate until they are filled in'), 'accounts', 'warn'), need(0, T('تعديلاتك مستنية الإدارة', 'Your changes waiting for Management'), '', 'approvals')],
        nums: [num(m.paid || '', T('اتدفع الشهر ده', 'Paid this month')), num(m.unpaid || '', T('لسه ما اتدفعش', 'Not paid yet')), num(m.expenses || '', T('مصروفات الشهر', 'Expenses this month')), num(m.net || '', T('صافي الربح (تقريبي)', 'Net profit (approximate)'))],
        quick: [quick('plus', T('سجّل مصروف', 'Record an expense'), 'accounts'), quick('tag', T('ضيف كوبون', 'Add a coupon'), 'coupons'), quick('list', T('دوّر على طلب', 'Find an order'), 'orders')],
      },
      catalogue: {
        needs: [need(0, T('تعديلاتك مستنية الإدارة', 'Your changes waiting for Management'), '', 'approvals'), need(c.noPhoto || 0, T('منتجات من غير صورة', 'Products with no photo'), T('مش هتظهر كويس للعميل', 'They will not look right to customers'), 'products', 'warn'), need(c.pausedDesigns || 0, T('تصميمات موقوفة مؤقتًا', 'Paused ready designs'), T('راجعها ورجّعها أو امسحها', 'Review them: bring back or remove'), 'library')],
        nums: [num(N(119), T('منتج معروض', 'Products on sale')), num(N(717), T('تصميم جاهز', 'Ready designs'))],
        quick: [quick('plus', T('منتج جديد', 'New product'), 'products'), quick('image', T('تصميم جاهز جديد', 'New ready design'), 'library'), quick('image', T('ارفع تصميمات (ملف مضغوط)', 'Upload designs (zip)'), 'library')],
      },
    };
    const S = SETS[role];
    { const live = S.needs.filter((x) => !/na-need zero/.test(x)); const zero = S.needs.filter((x) => /na-need zero/.test(x)); if (live.length % 2) live[live.length - 1] = live[live.length - 1].replace('class="na-need ', 'class="na-need odd '); S.needs = live.concat(zero); }
    const money = role === 'owner' || role === 'finance'; const showOrders = role !== 'catalogue';
    const latest = (o.latest || []).slice(0, 6).map((r) => `<div class="row"><b>${esc(r.number)}</b><small>${esc(r.name)}</small>${money ? `<span class="amt">${esc(r.total)}</span>` : '<span class="amt"></span>'}${r.pill}</div>`).join('');
    return `<div class="na-hello"><h1>${T('أهلًا، ', 'Hello, ')}${esc(o.name || '')}</h1><span>${esc(o.date || '')}</span></div>
      <div><h2 class="na-h2">${T('محتاج منك دلوقتي', 'Needs you now')}</h2><div class="na-needs">${S.needs.join('')}</div></div>
      <div><h2 class="na-h2">${T('نظرة سريعة', 'At a glance')}</h2><div class="na-nums">${S.nums.join('')}</div></div>
      <div class="na-cols">${showOrders ? `<div class="na-card"><h2 class="na-h2">${T('آخر الطلبات', 'Latest orders')}</h2><div class="na-latest">${latest}</div></div>` : `<div class="na-card"><h2 class="na-h2">${T('آخر تعديلاتك', 'Your latest changes')}</h2><p class="muted" style="margin:0">${T('مفيش تعديلات مستنية. كل تعديل بتعمله بيظهر هنا مع حالته.', 'No changes are waiting. Each change you make shows here with its state.')}</p></div>`}
      <div class="na-card"><h2 class="na-h2">${T('اختصارات', 'Shortcuts')}</h2><div class="na-quick">${S.quick.join('')}</div></div></div>`;
  }

  window.__naOrder = function (d) {
    document.querySelectorAll('.na-order, .na-scrim').forEach((e) => e.remove());
    const sc = document.createElement('div'); sc.className = 'na-scrim'; const p = document.createElement('aside'); p.className = 'na-order';
    const it = (img, name, spec, st) => `<div class="na-it"><img src="${img}" alt=""><span><b>${esc(name)}</b><small>${esc(spec)}</small></span><span class="st na-ok">${esc(st)}</span></div>`;
    p.innerHTML = `<header><h2>${esc(d.number)}</h2><span class="pill printed">${T('جاهز للشحن', 'Ready to ship')}</span><span class="pill pay-pending">${T('لسه ما اتدفعش', 'Not paid yet')}</span><button type="button" class="btn btn-sm x" aria-label="${T('إغلاق', 'Close')}">✕</button></header>
      <div class="na-card"><h3>${T('العميل والتوصيل', 'Customer and delivery')}</h3><div class="na-facts"><span><b>${esc(d.name)}</b> · <a dir="ltr" href="tel:${esc(d.phone)}">${esc(d.phone)}</a></span><span>${T('٤٥ شارع التسعين، التجمع الخامس، القاهرة', '45 El Teseen St, Fifth Settlement, Cairo')}</span><span class="muted">${T('ملاحظة العميل: الاتصال قبل التوصيل بساعة.', 'Customer\'s note: call an hour before delivery.')}</span><span>${T('توصيل عادي · الاستلام المتوقع: ', 'Standard · expected by ')}${esc(d.eta)}</span></div>
        <div class="na-contact"><button type="button" class="btn btn-sm">${I('phone')} ${T('اتصل', 'Call')}</button><button type="button" class="btn btn-sm">${I('wa')} ${T('واتساب', 'WhatsApp')}</button><button type="button" class="btn btn-sm">${T('انسخ العنوان', 'Copy the address')}</button></div></div>
      <div class="na-card"><h3>${T('القطع · ٢ من ٢ خلصوا · رف ٣', 'Items · 2 of 2 finished · Shelf 3')}</h3>${it(d.imgs[0], T('تيشيرت كلاسيك', 'Classic T-Shirt'), T('أسود، M، الأمام', 'Black, M, Front'), T('✓ على الرف', '✓ On the shelf'))}${it(d.imgs[1] || d.imgs[0], T('مج سيراميك', 'Ceramic Mug'), T('أبيض، ٣٢٥ مل', 'White, 11 oz'), T('✓ على الرف', '✓ On the shelf'))}</div>
      <div class="na-card"><h3>${T('مراحل الطلب', 'Order steps')}</h3><div class="na-steps"><span class="done">${T('اتطلب', 'Placed')}</span><span class="done">${T('بدأ التنفيذ', 'Started')}</span><span class="done">${T('اتطبع', 'Printed')}</span><span class="now">${T('الشحن', 'Shipping')}</span><span>${T('اتسلّم', 'Delivered')}</span></div></div>
      <div class="na-card"><h3>${T('الفلوس', 'Money')}</h3><div class="na-sum"><div><span>${T('المنتجات', 'Items')}</span><span>${T('٧٠٠ ج.م.', 'EGP 700')}</span></div><div><span>${T('الشحن', 'Shipping')}</span><span>${T('٧٥ ج.م.', 'EGP 75')}</span></div><div class="t"><span>${T('الإجمالي', 'Total')}</span><span>${esc(d.total)}</span></div></div><div class="na-contact"><button type="button" class="btn btn-sm">${T('سجّل الدفع', 'Record the payment')}</button><button type="button" class="btn btn-sm">${T('الفاتورة', 'Invoice')}</button></div></div>
      <div class="na-card"><h3>${T('ملاحظات الفريق', 'Team notes')}</h3><p class="muted small" style="margin:0 0 8px">${T('الفريق بس اللي بيشوفها.', 'Only the team sees these.')}</p><div class="na-contact" style="margin:0"><input type="text" placeholder="${T('اكتب ملاحظة…', 'Write a note…')}" style="flex:1 1 200px;min-height:44px"><button type="button" class="btn btn-sm">${T('ضيف', 'Add')}</button></div></div>
      <div class="na-actions"><button type="button" class="btn btn-primary">${I('truck')} ${T('سجّل الشحن (شركة ورقم التتبع)', 'Record shipping (courier and tracking)')}</button><button type="button" class="btn">${T('قائمة التعبئة', 'Packing list')}</button><button type="button" class="btn">${T('صفحة العميل', 'Customer page')}</button></div>`;
    document.body.append(sc, p);
    const close = () => { sc.remove(); p.remove(); }; sc.addEventListener('click', close); p.querySelector('.x').addEventListener('click', close);
  };
})();
