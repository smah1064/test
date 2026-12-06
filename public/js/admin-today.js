/*
 * The dashboard's "Today" screen (owner's approved redesign, 29 Nov 2026: QA #67, stage 1): what needs this person
 * now, a few numbers at a glance, the latest orders (or a team member's own latest changes) and shortcuts. Each role
 * has its own set (docs/uiux/admin-redesign-2026-11-29/shell.js); a person with several roles gets them together.
 * The numbers come from GET /api/admin/today, which only sends what the person's roles open: a card whose number did
 * not come is not drawn, so nobody sees a screen they can't open. admin.js loads it and says where a card goes.
 *
 * "Needs you now" shows only the cards with something (owner, 30 Nov 2026: issue #90). The ones with nothing right now
 * fold into one dashed line under them, «✓ كل ده تمام دلوقتي (N)» with their names; tapping it shows them as the zero
 * cards and folds them again; a card comes back among the others on its own as soon as it has something.
 */
(function () {
  const P = () => window.POD;
  const esc = (s) => P().esc(s == null ? '' : String(s));
  const t = (k, p) => P().t(k, p);
  const num = (n) => P().num(n);
  const PATHS = {
    plus: '<path d="M12 5v14M5 12h14"/>',
    wallet: '<rect x="2" y="6" width="20" height="14" rx="2"/><path d="M2 10h20"/><path d="M16 15h2"/>',
    box: '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
    team: '<circle cx="12" cy="7" r="4"/><path d="M5 21v-2a7 7 0 0114 0v2"/>',
    film: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 3v18M17 3v18M3 8h4M3 16h4M17 8h4M17 16h4"/>',
    building: '<path d="M4 21V5l8-2v18"/><path d="M12 9l8 2v10"/><path d="M2 21h20"/><path d="M8 9v.01M8 13v.01M8 17v.01M16 13v.01M16 17v.01"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/>',
    tag: '<path d="M20.6 13.4l-7.2 7.2a2 2 0 01-2.8 0L2 12V2h10l8.6 8.6a2 2 0 010 2.8z"/><path d="M7 7h.01"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
  };
  const icon = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[n] || ''}</svg>`;

  // ---------- Each role's set (as approved) ----------
  // A card: the count's key, its words, where it goes ({ tab, chip, pay }), and how it looks when there is something.
  const NEED = {
    review: { key: 'review', title: 'sh.n.review', hint: 'sh.n.reviewHint', go: { tab: 'review' }, look: 'urgent' },
    late: { key: 'late', title: 'sh.n.late', hint: 'sh.n.lateHint', go: { tab: 'orders', chip: 'late' }, look: 'warn' },
    fresh: { key: 'fresh', title: 'sh.n.fresh', hint: 'sh.n.freshHint', go: { tab: 'orders', chip: 'received' } },
    toMake: { key: 'toMake', title: 'sh.n.toMake', hint: 'sh.n.toMakeHint', go: { tab: 'queue' } },
    toMakeOps: { key: 'toMake', title: 'sh.n.toMake', hint: 'sh.n.toMakeHintOps', go: { tab: 'queue' }, look: 'urgent' },
    ready: { key: 'ready', title: 'sh.n.ready', hint: 'sh.n.readyHint', go: { tab: 'queue', at: 'gather' } },
    readyOps: { key: 'ready', title: 'sh.n.ready', hint: 'sh.n.readyHintOps', go: { tab: 'queue', at: 'gather' } },
    approvals: { key: 'approvals', title: 'sh.n.approvals', hint: 'sh.n.approvalsHint', go: { tab: 'approvals' } },
    transfers: { key: 'transfers', title: 'sh.n.transfers', hint: 'sh.n.transfersHint', go: { tab: 'orders', pay: 'check' }, look: 'urgent' },
    // (Opens «الإنتاج» with its filter «رجعت ومستنية الفحص» pressed and the first item in view: #283, Management 4 Dec.)
    houseBack: { key: 'houseBack', title: 'sh.n.houseBack', hint: 'sh.n.houseBackHint', go: { tab: 'queue', qf: 'back' }, look: 'warn' },
    houseLate: { key: 'houseLate', title: 'sh.n.houseLate', hint: 'sh.n.houseLateHint', go: { tab: 'housejobs', chip: 'late' }, look: 'urgent' },
    // (#123: a printer's day after the customer's; a sample photo waiting for our check. Shown only when there is one.)
    houseAfterCustomer: { key: 'houseAfterCustomer', title: 'sh.n.houseAfterCustomer', hint: 'sh.n.houseAfterCustomerHint', go: { tab: 'housejobs', chip: 'all' }, look: 'urgent', hideZero: true },
    sampleArrived: { key: 'sampleArrived', title: 'sh.n.sampleArrived', hint: 'sh.n.sampleArrivedHint', go: { tab: 'housejobs', chip: 'sampleIn' }, hideZero: true },
    waitingItem: { key: 'waitingItem', title: 'sh.n.waitingItem', hint: 'sh.n.waitingItemHint', go: { tab: 'queue', at: 'gather' }, look: 'warn' },
    unpaid: { key: 'unpaidOrders', title: 'sh.n.unpaid', hint: 'sh.n.unpaidHint', go: { tab: 'orders', pay: 'unpaid' }, look: 'warn' },
    noCosts: { key: 'noCosts', title: 'sh.n.noCosts', hint: 'sh.n.noCostsHint', go: { tab: 'accounts' }, look: 'warn' },
    myPending: { key: 'myPending', title: 'sh.n.myPending', hint: 'sh.n.myPendingHint', go: { tab: 'approvals' } },
    noPhoto: { key: 'noPhoto', title: 'sh.n.noPhoto', hint: 'sh.n.noPhotoHint', go: { tab: 'products' }, look: 'warn' },
    paused: { key: 'pausedDesigns', title: 'sh.n.paused', hint: 'sh.n.pausedHint', go: { tab: 'library', at: 'paused' } },
    // The finance panel (part 4): suppliers or printing houses with bills past due, jobs at a house with no price yet,
    // materials running low (a warning only: printing never stops for it). Each opens its list already filtered
    // (AdminFinance reads the chip: «متأخر», the houses with jobs without a price, «قرّبت تخلص»).
    billsOverdue: { key: 'billsOverdue', title: 'sh.n.billsOverdue', hint: 'sh.n.billsOverdueHint', go: { tab: 'parties', chip: 'late' }, look: 'warn' },
    jobsUnpriced: { key: 'jobsUnpriced', title: 'sh.n.jobsUnpriced', hint: 'sh.n.jobsUnpricedHint', go: { tab: 'parties', chip: 'unpriced' }, look: 'warn' },
    // Running low, one card per kind (blanks vs production supplies, owner 3 Dec, #202); packaging only while some is low.
    // Returned made pieces waiting for Management's decision: kept as ready-made, or waste (owner, 3 Dec, picture
    // docs/blanks-supplies/returns.html step 2). The cards themselves are in «الموافقات» (AdminWarehouseDecide).
    returnsWaiting: { key: 'returnsWaiting', title: 'sh.n.returnsWaiting', hint: 'sh.n.returnsWaitingHint', go: { tab: 'approvals' }, look: 'urgent', hideZero: true },
    // (Who can open «المخزن» goes there, not to the older «المخزون» with the three kinds mixed: #282 F17.)
    lowBlanks: { key: 'lowBlanks', title: 'sh.n.lowBlanks', hint: 'sh.n.lowStockHint', go: { tab: 'materials', chip: 'low' }, whGo: { tab: 'warehouse' }, look: 'warn' },
    lowSupplies: { key: 'lowSupplies', title: 'sh.n.lowSupplies', hint: 'sh.n.lowStockHint', go: { tab: 'materials', chip: 'low' }, whGo: { tab: 'warehouse' }, look: 'warn' },
    lowPackaging: { key: 'lowPackaging', title: 'sh.n.lowPackaging', hint: 'sh.n.lowStockHint', go: { tab: 'materials', chip: 'low' }, whGo: { tab: 'warehouse' }, look: 'warn', hideZero: true },
    // Customers' problem reports about a delivered order (Get help, 29 Nov), for whoever sees the orders: every open one
    // (new and being looked at: issue #90), the line under it saying how many have waited more than a working day with
    // no reply («٢، واحدة فاتها يوم»). Shown only while there are some (`hideZero`); it opens «مشاكل العملاء»
    // (public/js/admin-problems.js), whose menu item carries the same number.
    problems: { key: 'problemsOpen', title: 'prb.today.title', hint: (d) => problemsHint(d), go: { tab: 'problems' }, look: 'urgent', hideZero: true },
    // «بلاغات الفريق» (#386, rule 35): a card only while a report stops someone's work (the open count, and how many stop
    // work under it); otherwise the open count is a quiet number in «نظرة سريعة».
    teamReports: { key: 'reportsUrgent', title: 'rpl.today.title', hint: (d) => `${P().plural('rpl.today.open', d.counts.reportsOpen || 0)}${P().lang === 'ar' ? '، ' : ', '}${P().plural('rpl.today.stop', (d.reports && d.reports.stop) || 0)}`, go: { tab: 'reportsall' }, look: 'urgent', hideZero: true },
  };
  /** The line under «مشاكل من العملاء»: how many of the open reports have waited more than a working day, if any. */
  function problemsHint(d) {
    const open = d.counts.problemsOpen;
    const late = Number.isInteger(d.counts.problemsLate) ? Math.min(d.counts.problemsLate, open) : 0;
    if (!(late > 0)) return t('prb.today.hint');
    if (open === 1) return t('prb.today.lateOnly');
    // (Counted as the rest of the site counts in Arabic: one, two, 3 to 10, more.)
    const form = late === 1 ? 'one' : late === 2 ? 'two' : late % 100 >= 3 && late % 100 <= 10 ? 'few' : 'many';
    return t('prb.today.late', { n: num(open), late: t(`prb.today.late.${form}`, { n: num(late) }) });
  }
  // A number: where it comes from, its words, and (`go`) the screen it opens for whoever can open that screen.
  const NUM = {
    last24: { from: (d) => count(d, 'last24'), label: 'sh.g.last24' },
    paid: { from: (d) => money(d, 'paid'), label: 'sh.g.paidMonth' },
    unpaid: { from: (d) => money(d, 'unpaid'), label: 'sh.g.unpaid' },
    printing: { from: (d) => count(d, 'printing'), label: 'sh.g.printing' },
    waitingCustomer: { from: (d) => count(d, 'waitingCustomer'), label: 'sh.g.waitingCustomer' },
    shippedToday: { from: (d) => count(d, 'shippedToday'), label: 'sh.g.shippedToday' },
    shelves: { from: (d) => (d.counts && d.counts.shelves ? t('sh.g.shelvesOf', { used: num(d.counts.shelves.used), count: num(d.counts.shelves.count) }) : null), label: 'sh.g.shelves' },
    expenses: { from: (d) => money(d, 'expenses'), label: 'sh.g.expensesMonth' },
    net: { from: (d) => money(d, 'net'), label: (d) => (d.money && d.money.rough ? 'sh.g.netMonthRough' : 'sh.g.netMonth') },
    productsLive: { from: (d) => count(d, 'productsLive'), label: 'sh.g.productsLive' },
    designs: { from: (d) => count(d, 'designs'), label: 'sh.g.designs' },
    // (The cash book's places together, once it has started.)
    cashNow: { from: (d) => (typeof d.cashNow === 'number' ? P().money(d.cashNow) : null), label: 'sh.g.cashNow', go: { tab: 'cash' } },
    // (#386: the team's open reports, while none stops work: the card above says it otherwise.)
    reportsOpen: { from: (d) => (d.counts && d.counts.reportsOpen > 0 && !(d.counts.reportsUrgent > 0) ? num(d.counts.reportsOpen) : null), label: 'rpl.today.title', go: { tab: 'reportsall' } },
  };
  // A shortcut: its icon, words and where it goes (only drawn when this person can open that screen).
  const QUICK = {
    coupon: { icon: 'plus', label: 'sh.q.coupon', go: { tab: 'coupons', at: 'new' } },
    price: { icon: 'wallet', label: 'sh.q.price', go: { tab: 'accounts', at: 'prices' } },
    product: { icon: 'box', label: 'sh.q.product', go: { tab: 'products', at: 'new' } },
    member: { icon: 'team', label: 'sh.q.member', go: { tab: 'staff', at: 'add' } },
    film: { icon: 'film', label: 'sh.q.film', go: { tab: 'film' } },
    // («ابعت شغل لمطبعة أو ورشة»: sending is done from «الإنتاج», not from the list of printers and workshops: #282 F21.)
    house: { icon: 'building', label: 'sh.q.house', go: { tab: 'queue' } },
    find: { icon: 'list', label: 'sh.q.find', go: { tab: 'orders', at: 'search' } },
    expense: { icon: 'plus', label: 'sh.q.expense', go: { tab: 'accounts', at: 'expense' } },
    couponTag: { icon: 'tag', label: 'sh.q.coupon', go: { tab: 'coupons', at: 'new' } },
    newProduct: { icon: 'plus', label: 'sh.q.newProduct', go: { tab: 'products', at: 'new' } },
    newDesign: { icon: 'image', label: 'sh.q.newDesign', go: { tab: 'library', at: 'new' } },
    zip: { icon: 'image', label: 'sh.q.zip', go: { tab: 'library', at: 'zip' } },
  };
  const SETS = {
    // (Management also sees the finance warnings Finance sees: jobs without a price and materials running low.)
    // (#289, approved design card 7: Management's «اليوم» has his decisions first as cards; the team's queues and the
    // stock and money as one line each, in the order of the work. `needs` is the three together, in that order.)
    owner: { decide: ['approvals', 'returnsWaiting', 'teamReports'], team: ['fresh', 'transfers', 'review', 'toMake', 'sampleArrived', 'houseLate', 'houseAfterCustomer', 'houseBack', 'ready', 'late', 'problems'], stockMoney: ['lowBlanks', 'lowSupplies', 'lowPackaging', 'billsOverdue', 'jobsUnpriced'], needs: [], nums: ['last24', 'paid', 'unpaid', 'printing', 'cashNow', 'reportsOpen'], quick: ['coupon', 'price', 'product', 'member'] },
    operations: { needs: ['toMakeOps', 'review', 'problems', 'late', 'houseLate', 'houseAfterCustomer', 'sampleArrived', 'readyOps', 'houseBack', 'waitingItem', 'lowBlanks', 'lowSupplies', 'lowPackaging'], nums: ['printing', 'waitingCustomer', 'shippedToday', 'shelves'], quick: ['film', 'house', 'find'] },
    finance: { needs: ['transfers', 'problems', 'unpaid', 'billsOverdue', 'jobsUnpriced', 'lowBlanks', 'lowSupplies', 'lowPackaging', 'noCosts', 'myPending'], nums: ['paid', 'unpaid', 'expenses', 'net', 'cashNow'], quick: ['expense', 'couponTag', 'find'] },
    catalogue: { needs: ['myPending', 'noPhoto', 'paused'], nums: ['productsLive', 'designs'], quick: ['newProduct', 'newDesign', 'zip'] },
  };
  SETS.owner.needs = [...SETS.owner.decide, ...SETS.owner.team, ...SETS.owner.stockMoney];
  // A queue line's count is red when something is late or a problem (#289); the others neutral.
  const RED_LINE = new Set(['houseLate', 'houseAfterCustomer', 'late', 'problems', 'billsOverdue'].map((k) => NEED[k].key));
  const count = (d, k) => (d.counts && Number.isInteger(d.counts[k]) ? num(d.counts[k]) : null);
  const money = (d, k) => (d.money && typeof d.money[k] === 'number' ? P().money(d.money[k]) : null);

  /** The set for these roles: an owner's own; anyone else gets each of their roles' cards, once each. */
  function setFor(roles) {
    const list = roles && roles.includes('owner') ? ['owner'] : ['operations', 'finance', 'catalogue'].filter((r) => roles && roles.includes(r));
    const out = { needs: [], nums: [], quick: [] };
    for (const r of list) for (const k of Object.keys(out)) for (const x of SETS[r][k]) if (!out[k].includes(x)) out[k].push(x);
    if (list[0] === 'owner') Object.assign(out, { decide: [...SETS.owner.decide], team: [...SETS.owner.team], stockMoney: [...SETS.owner.stockMoney] });
    return out;
  }
  // The quiet cards' fold: open or not, for this person (kept while Today is drawn again with new numbers).
  const fold = { open: false, who: '' };
  // «الأرقام»: the period chosen on the card (kept while Today is drawn again). On a phone the card is folded into one
  // line (owner, 1 Dec 2026: issue #129; Catalogue's card too, issue #134); `open` is the last choice, kept on the phone
  // (folded until opened). Both cards share the choice and its key: a person sees one of them, never both.
  const tn = { period: 'month', open: null };
  const TN_OPEN = 'pod-today-numbers-open';
  function tnSaved() {
    try { return !!(window.localStorage && window.localStorage.getItem(TN_OPEN) === '1'); } catch (e) { return false; }
  }
  function tnSave(open) {
    try { if (window.localStorage) window.localStorage.setItem(TN_OPEN, open ? '1' : '0'); } catch (e) { /* not kept */ }
  }
  const TN_PERIODS = ['today', 'week', 'month', 'year'];
  /**
   * The line «الأرقام» folds into on a phone (600 px and narrower; hidden on wider screens): the title, the numbers and
   * the arrow, one button that opens `<id>-body`. Each number stays with its words and the separator after it, so the
   * line breaks only between them and never starts with «·» (issue #134); in English, where the numbers would take
   * more than two lines beside the title, the title goes above them (admin-stats.css).
   * (The shared separator: «·» next to Arabic digits reads as «٠».)
   */
  function foldLine(id, items) {
    if (tn.open == null) tn.open = tnSaved();
    const sep = (P().sep ? P().sep() : ' · ').replace(/\s+$/, '');
    const brief = items.map(([v, label], i) => `<span class="tn-fold-i"><b>${esc(num(v || 0))}</b> ${esc(t(label))}${i < items.length - 1 ? `<span class="tn-fold-sep">${esc(sep)}</span>` : ''}</span>`).join(' ');
    return `<h2 class="na-h2 tn-fold-h"><button type="button" class="tn-fold" data-tn-fold aria-expanded="${tn.open}" aria-controls="${id}-body" aria-labelledby="${id}-fold-t" aria-describedby="${id}-fold-n"><span class="tn-fold-t" id="${id}-fold-t">${esc(t('tn.title'))}</span><span class="tn-fold-n" id="${id}-fold-n">${brief}</span><span class="tn-fold-chev" aria-hidden="true">${icon('down')}</span></button></h2>`;
  }
  const wired = typeof WeakSet === 'function' ? new WeakSet() : null;
  /** One tap on the line shows the quiet cards or folds them again (the line stays where it is). */
  function wire(box) {
    if (!wired || !box || typeof box.addEventListener !== 'function' || wired.has(box)) return;
    wired.add(box);
    box.addEventListener('click', (e) => {
      // «الأرقام»: a period chip shows its row (no new request: all four came with Today).
      const chip = e.target && e.target.closest ? e.target.closest('[data-tn-period]') : null;
      if (chip && box.contains(chip)) {
        tn.period = chip.dataset.tnPeriod;
        for (const c of box.querySelectorAll('[data-tn-period]')) { const on = c === chip; c.classList.toggle('on', on); c.setAttribute('aria-pressed', String(on)); }
        for (const r of box.querySelectorAll('[data-tn-row]')) r.hidden = r.dataset.tnRow !== tn.period;
        return;
      }
      // «الأرقام» folded into one line on a phone: one tap opens the card, another folds it (and the phone keeps it).
      const f = e.target && e.target.closest ? e.target.closest('[data-tn-fold]') : null;
      if (f && box.contains(f)) {
        tn.open = !tn.open;
        tnSave(tn.open);
        f.setAttribute('aria-expanded', String(tn.open));
        const card = f.closest('.tn-foldable');
        if (card) card.classList.toggle('tn-shut', !tn.open);
        return;
      }
      const b = e.target && e.target.closest ? e.target.closest('[data-quiet-toggle]') : null;
      if (!b || !box.contains(b)) return;
      fold.open = !fold.open;
      b.setAttribute('aria-expanded', String(fold.open));
      const list = box.querySelector('[data-quiet]');
      if (list) list.hidden = !fold.open;
    });
  }
  // «الأرقام» for Catalogue: a number or a product's name opens the Products screen at its list or at the product. The
  // list or product is handed to the Products screen (AdminProducts.preset) before admin.js opens the screen from
  // data-go: on the page itself, in the capture phase, so it is there before Today's own click handler runs.
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('click', (e) => {
      const b = e.target && e.target.closest ? e.target.closest('[data-today-catalogue] [data-tc-pick]') : null;
      if (!b || !window.AdminProducts || typeof window.AdminProducts.preset !== 'function') return;
      const at = String(b.dataset.tcPick).indexOf(':');
      const kind = b.dataset.tcPick.slice(0, at);
      const value = b.dataset.tcPick.slice(at + 1);
      window.AdminProducts.preset(kind === 'product' ? { id: value } : kind === 'need' ? { need: value } : { filter: value });
    }, true);
  }
  const goAttrs = (go) => `data-go="${esc(go.tab)}"${go.chip ? ` data-go-chip="${esc(go.chip)}"` : ''}${go.pay ? ` data-go-pay="${esc(go.pay)}"` : ''}${go.at ? ` data-go-at="${esc(go.at)}"` : ''}${go.qf ? ` data-go-qf="${esc(go.qf)}"` : ''}${go.wh ? ` data-go-wh="${esc(go.wh)}"` : ''}${go.whOpts ? ` data-go-wh-opts="${esc(JSON.stringify(go.whOpts))}"` : ''}`;
  /**
   * wh: the storekeeper's «محتاج منك دلوقتي» (#288, card 6): a card only when something waits, in the order of their day,
   * each opening its item in «المخزن»; under them the quiet line «ناقصين…» (it opens «قائمة الشراء»).
   */
  function whCards(w) {
    if (!w) return { cards: [], short: '' };
    const tr = (x) => (x && typeof x === 'object' ? x[P().lang] || x.en || '' : x || '');
    const slipGo = (c) => ({ tab: 'warehouse', wh: 'ws', whOpts: c.n === 1 && c.oldest ? { open: c.oldest.id, slip: null } : { open: null, slip: null, ...(c.oldest ? { focus: c.oldest.id } : {}) } });
    const list = [
      ['whSlips', 'sh.n.whSlips', () => t('wh.todo.toHandSub'), slipGo(w.whSlips || {}), ''],
      ['whBack', 'sh.n.whBack', (c) => (c.oldest ? t('sh.n.whBackHint', { slip: c.oldest.no, order: c.oldest.orderNo, house: tr(c.oldest.house) }) : ''), slipGo(w.whBack || {}), 'urgent'],
      ['whReceive', 'sh.n.whReceive', () => t('wh.todo.toReceiveSub'), { tab: 'warehouse', wh: 'in' }, ''],
      ['whTransfers', 'sh.n.whTransfers', (c) => (c.oldest ? t('wh.tr.box.wayOne', { no: c.oldest.no, from: tr(c.oldest.from), to: tr(c.oldest.to) }) : ''), { tab: 'warehouse', wh: 'tr', ...(w.whTransfers && w.whTransfers.oldest ? { whOpts: { open: w.whTransfers.oldest.id } } : {}) }, ''],
      ['whCount', 'sh.n.whCount', () => t('wh.todo.spotSub'), { tab: 'warehouse', wh: 'count' }, ''],
    ].filter(([k]) => w[k] && w[k].n > 0);
    const cards = list.map(([k, title, hint, go, look], i) => `<button type="button" class="na-need ${look}${list.length % 2 === 1 && i === list.length - 1 ? ' odd' : ''}" data-need="${k}" ${goAttrs(go)}><span class="n">${esc(num(w[k].n))}</span><b>${esc(t(title))}</b><small>${esc(hint(w[k]))}</small></button>`);
    const n = w.whShort && w.whShort.n;
    const short = n > 0 ? `<div class="na-list na-qlines"><button type="button" class="na-qline" data-need="whShort" ${goAttrs({ tab: 'warehouse', wh: 'buy' })} aria-label="${esc(`${t('sh.n.whShort')}${P().lang === 'ar' ? '، ' : ', '}${num(n)}`)}"><b>${esc(t('sh.n.whShort'))}</b><span class="na-tag" aria-hidden="true">${esc(num(n))}</span><span class="chev" aria-hidden="true">${P().lang === 'ar' ? '‹' : '›'}</span></button></div>` : '';
    return { cards, short };
  }

  /** The day as people say it, in Cairo: «الأحد، ٢٩ نوفمبر ٢٠٢٦» / "Sunday 29 November 2026". */
  function dayText() {
    const ar = P().lang === 'ar';
    try {
      return new Intl.DateTimeFormat(ar ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Cairo' }).format(new Date());
    } catch (e) { return ''; }
  }

  /**
   * «الأرقام» for Catalogue (Management's approved picture and refinements, 1 Dec 2026): products and ready designs now
   * (each number opens its list), then for the period chosen the best and least sold products, the ones customers
   * complain about most (with the main reason) and the ready designs used most in orders; a period with no orders
   * says so in one quiet line. Counts only, never money. The period chips are the orders card's own (`tn`).
   */
  function catalogueHtml(c, can) {
    const n = c.now || {};
    const prod = can('products');
    const tile = (k, v, label, pick, look) => {
      const cls = `tn-n tc-n${look ? ' ' + look : ''}`;
      const inner = `<b>${esc(num(v || 0))}</b><span>${esc(t(label))}</span>`;
      const go = k === 'designs' ? (can('library') ? 'data-go="library"' : '') : prod ? `data-go="products" data-tc-pick="${esc(pick)}"` : '';
      return go ? `<button type="button" class="${cls}" data-tc="${k}" ${go}>${inner}</button>` : `<div class="${cls}" data-tc="${k}">${inner}</div>`;
    };
    const hasDesigns = Number.isInteger(n.designs);
    const tiles = tile('live', n.live, 'tc.live', 'filter:live') + tile('off', n.off, 'tc.off', 'filter:paused')
      + tile('noPhoto', n.noPhoto, 'tc.noPhoto', 'need:photo', n.noPhoto > 0 ? 'warn' : '') + (hasDesigns ? tile('designs', n.designs, 'tc.designs') : '');
    const chips = TN_PERIODS.map((p) => `<button type="button" class="na-chip${tn.period === p ? ' on' : ''}" aria-pressed="${tn.period === p}" data-tn-period="${p}">${esc(t('st.period.' + p))}</button>`).join('');
    // A row: a product's name (it opens the product) and its number.
    const row = (x, label, value, look) => {
      const inner = `<span><bdi>${esc(label)}</bdi></span><b${look ? ` class="${look}"` : ''}>${esc(value)}</b>`;
      return prod && x && x.id ? `<button type="button" class="tc-li" data-tc-product="${esc(x.id)}" data-go="products" data-tc-pick="product:${esc(x.id)}">${inner}</button>` : `<div class="tc-li">${inner}</div>`;
    };
    const box = (k, title, sub, rows, none) => `<div class="tc-box" data-tc-list="${k}"><h3>${esc(title)}<small>${esc(sub)}</small></h3>${rows || `<p class="tc-none">${esc(none)}</p>`}</div>`;
    const ar = P().lang === 'ar';
    const kind = (k) => t(`prb.kind.${['print', 'damaged', 'wrong', 'missing', 'other'].includes(k) ? k : 'other'}`);
    const periods = TN_PERIODS.map((p) => {
      const d = (c.periods || {})[p] || {};
      let body;
      if (!(d.orders > 0)) body = `<p class="tc-quiet" data-tc-quiet>${esc(t('tc.quiet'))}</p>`;
      else {
        // (Only the first row says the word: «٦٤٠ قطعة», «٣ شكاوي»; the rest just the number.)
        const top = (d.top || []).map((x, i) => row(x, `${num(i + 1)}. ${P().tr(x.name)}`, i ? num(x.pieces) : P().plural('st.pieces', x.pieces))).join('');
        const least = (d.least || []).map((x) => row(x, P().tr(x.name), num(x.pieces), x.pieces === 0 ? 'red' : '')).join('');
        const said = d.complaints || [];
        const complaints = said.map((x, i) => row(x, P().tr(x.name), i ? num(x.n) : P().plural('tc.complaints', x.n), i ? '' : 'red')).join('')
          + (said.length && d.reason ? `<div class="tc-li tc-reason" data-tc-reason><span>${esc(t('st.topReason'))}</span><b>${esc(kind(d.reason))}</b></div>` : '');
        const list = (d.designs || []).map((x) => `${ar ? '«' : '“'}${P().tr(x.name)}${ar ? '»' : '”'} (${num(x.n)})`).join(ar ? '، ' : ', ');
        const designs = hasDesigns && list ? `<p class="tn-sub tc-designs" data-tc-designs>${esc(t('tc.designsLine', { when: t('tc.when.' + p), list }))}</p>` : '';
        body = `<div class="tc-three">${box('top', t('st.list.best'), t('st.list.best.sub'), top, t('st.none.best'))}${box('least', t('st.list.least'), t('tc.least.sub'), least, t('tc.none.least'))}${box('complaints', t('tc.complaints'), t('tc.complaints.sub'), complaints, t('tc.none.complaints'))}</div>${designs}`;
      }
      return `<div class="tc-period" data-tn-row="${p}"${tn.period === p ? '' : ' hidden'}>${body}</div>`;
    }).join('');
    // On a phone: one line «الأرقام  ١٢١ منتج على الموقع، ٠ من غير صورة، ٦٧٤ تصميم جاهز  ⌄» (issue #134), like the
    // orders' card; the computer as it was.
    const fold = foldLine('tc', [[n.live, 'tc.fold.live'], [n.noPhoto, 'tc.fold.noPhoto']].concat(hasDesigns ? [[n.designs, 'tc.fold.designs']] : []));
    return `<div class="na-card tn-card tc-card tn-foldable${tn.open ? '' : ' tn-shut'}" data-today-catalogue>${fold}<div class="tn-body" id="tc-body"><h2 class="na-h2 tn-h tn-h-bare"><span>${esc(t('tn.title'))}</span></h2>
        <p class="tn-sub">${esc(t('tc.now'))}</p>
        <div class="tn-row tc-tiles${hasDesigns ? '' : ' tc-three-tiles'}">${tiles}</div>
        <div class="na-chips tn-chips" role="group" aria-label="${esc(t('st.periodAria'))}">${chips}</div>${periods}</div></div>`;
  }

  /** One order's stage as a pill (the Orders chips' own words), "late" next to it. */
  function stagePill(o) {
    const look = `na-stage ${o.stage || ''}`;
    const words = t(`of.chip.${o.stage}`);
    const late = o.late ? ` <span class="na-tag amber">${esc(t('of.chip.late'))}</span>` : '';
    return `<span class="pill ${esc(look)}">${esc(words === `of.chip.${o.stage}` ? o.stage : words)}</span>${late}`;
  }

  /**
   * Draw Today in `box`. ctx: { roles: [..], can(tab) → may this person open that screen }.
   * The cards and rows carry data-go (and data-go-chip / data-go-pay / data-go-at / data-go-order): admin.js opens them.
   */
  function render(box, data, ctx) {
    if (!box) return;
    const d = data || {};
    const S = setFor(ctx.roles || []);
    const can = (tab) => !ctx.can || ctx.can(tab);
    const name = d.name || (ctx.name || '');
    // Needs: the cards with something (in the set's order); the ones at 0 folded into one line under them.
    // (A card that is only for when there is something, e.g. customers' open problems, isn't drawn at 0.)
    const cards = S.needs.map((k) => NEED[k]).map((n) => (n.whGo && can(n.whGo.tab) ? { ...n, go: n.whGo } : n)).filter((n) => d.counts && Number.isInteger(d.counts[n.key]) && can(n.go.tab) && !(n.hideZero && !(d.counts[n.key] > 0)));
    const live = cards.filter((n) => d.counts[n.key] > 0);
    const zero = cards.filter((n) => !(d.counts[n.key] > 0));
    const needHtml = (n, odd) => {
      const v = d.counts[n.key];
      if (!(v > 0)) return `<div class="na-need zero" data-need="${esc(n.key)}"><span class="n" aria-hidden="true">✓</span><b>${esc(t(n.title))}</b><small>${esc(t('sh.nothingNow'))}</small></div>`;
      return `<button type="button" class="na-need ${n.look || ''}${odd ? ' odd' : ''}" data-need="${esc(n.key)}" ${goAttrs(n.go)}><span class="n">${esc(num(v))}</span><b>${esc(t(n.title))}</b><small>${esc(typeof n.hint === 'function' ? n.hint(d) : t(n.hint))}</small></button>`;
    };
    // Management (#289): only his decisions are cards; each queue with something is one line (title, count, ‹) in its
    // block, opening what its card opened; the hint lines are not shown on a line.
    const lined = S.team ? new Set([...S.team, ...S.stockMoney].map((k) => NEED[k].key)) : new Set();
    const lineHtml = (n) => {
      const v = num(d.counts[n.key]);
      const red = RED_LINE.has(n.key);
      return `<button type="button" class="na-qline" data-need="${esc(n.key)}" ${goAttrs(n.go)} aria-label="${esc(`${t(n.title)}${P().lang === 'ar' ? '، ' : ', '}${v}`)}"><b>${esc(t(n.title))}</b><span class="na-tag${red ? ' red' : ''}" aria-hidden="true">${esc(v)}</span><span class="chev" aria-hidden="true">${P().lang === 'ar' ? '‹' : '›'}</span></button>`;
    };
    const block = (keys, title) => {
      const rows = live.filter((n) => keys.some((k) => NEED[k].key === n.key)).sort((a, b) => keys.findIndex((k) => NEED[k].key === a.key) - keys.findIndex((k) => NEED[k].key === b.key));
      return rows.length ? `<div class="na-qblock"><h2 class="na-h2">${esc(t(title))}</h2><div class="na-list na-qlines">${rows.map(lineHtml).join('')}</div></div>` : '';
    };
    const cardsLive = live.filter((n) => !lined.has(n.key));
    const liveCards = cardsLive.map((n, i) => needHtml(n, cardsLive.length % 2 === 1 && i === cardsLive.length - 1)).join('');
    // The quiet ones: one line (a button) with their names; under it the cards themselves, shown while it is open.
    const who = (ctx.roles || []).join();
    if (fold.who !== who) Object.assign(fold, { open: false, who });
    const quiet = zero.length ? `<button type="button" class="na-allgood" data-quiet-toggle aria-expanded="${fold.open}" aria-controls="na-quiet"><span class="ok" aria-hidden="true">✓</span><span class="txt"><b>${esc(t('sh.allClear', { n: num(zero.length) }))}</b><small>${zero.map((n) => esc(t(n.title))).join(' · ')}</small></span><span class="chev" aria-hidden="true">${icon('down')}</span></button><div class="na-needs na-quiet" id="na-quiet" data-quiet${fold.open ? '' : ' hidden'}>${zero.map((n) => needHtml(n)).join('')}</div>` : '';
    const W = whCards(d.wh);
    const whOnly = (ctx.roles || []).length > 0 && (ctx.roles || []).every((r) => r === 'warehouse');
    const whBlock = W.cards.length || W.short ? `<div class="na-needs">${W.cards.join('')}</div>${W.short}` : '';
    const needs = !whOnly && whBlock ? `${liveCards ? `<div class="na-needs">${liveCards}</div>` : ''}${whBlock}${quiet}` : S.team ? `${liveCards ? `<div class="na-needs">${liveCards}</div>` : `<div class="na-needs"><div class="na-need zero" data-need-none><span class="n" aria-hidden="true">✓</span><b>${esc(t('sh.needsNone'))}</b></div></div>`}${quiet}`
      : `${liveCards ? `<div class="na-needs">${liveCards}</div>` : ''}${quiet}`;
    const lines = S.team ? `${block(S.team, 'sh.blk.team')}${block(S.stockMoney, 'sh.blk.stockMoney')}` : '';
    // (Catalogue's «الأرقام» card has the products and designs: «نظرة سريعة» doesn't say them again. 1 Dec.)
    const nums = S.nums.filter((k) => !(d.catalogue && (k === 'productsLive' || k === 'designs'))).map((k) => {
      const v = NUM[k].from(d);
      if (v == null) return '';
      const label = typeof NUM[k].label === 'function' ? NUM[k].label(d) : NUM[k].label;
      // (A number with a screen behind it opens it, like the cards: the cash book's total opens «الخزنة والبنوك».)
      const go = NUM[k].go && can(NUM[k].go.tab) ? NUM[k].go : null;
      if (go) return `<button type="button" class="na-num fin-num-go" data-num="${esc(k)}" ${goAttrs(go)}><b>${esc(v)}</b><span>${esc(t(label))}</span></button>`;
      return `<div class="na-num" data-num="${esc(k)}"><b>${esc(v)}</b><span>${esc(t(label))}</span></div>`;
    }).join('');
    const quick = S.quick.map((k) => QUICK[k]).filter((q) => can(q.go.tab)).map((q) => `<button type="button" class="btn" ${goAttrs(q.go)}>${icon(q.icon)}<span>${esc(t(q.label))}</span></button>`).join('');
    let left = '';
    if (Array.isArray(d.latest)) {
      const amounts = d.latest.some((o) => typeof o.total === 'number');
      const rows = d.latest.map((o) => `<button type="button" class="row" data-go="orders" data-go-order="${esc(o.number)}" data-go-id="${esc(o.id)}"><b><bdi>${esc(o.number)}</bdi></b><small><bdi>${esc(o.name)}</bdi></small><span class="amt">${amounts && typeof o.total === 'number' ? esc(P().money(o.total)) : ''}</span><span>${stagePill(o)}</span></button>`).join('');
      left = `<div class="na-card"><h2 class="na-h2">${esc(t('sh.latest'))}</h2>${rows ? `<div class="na-latest">${rows}</div>` : `<p class="muted" style="margin:0">${esc(t('sh.noOrdersYet'))}</p>`}</div>`;
    } else if (Array.isArray(d.mine)) {
      // (The Approvals screen's own words for each state.)
      const state = { pending: ['amber', 'ap.st.pending'], applying: ['amber', 'ap.st.pending'], approved: ['green', 'ap.st.approved'], rejected: ['red', 'ap.st.rejected'], withdrawn: ['', 'ap.st.cancelled'], cancelled: ['', 'ap.st.cancelled'], failed: ['red', 'ap.st.failed'] };
      const words = (a) => { const s = state[a.status] || ['', '']; const w = s[1] ? t(s[1]) : a.status; return [s[0], w === s[1] ? a.status : w]; };
      const rows = d.mine.map((a) => { const [look, w] = words(a); return `<li><span><bdi>${esc(P().tr(a.summary) || '')}</bdi></span><span class="na-tag ${look}">${esc(w)}</span></li>`; }).join('');
      left = `<div class="na-card"><h2 class="na-h2">${esc(t('sh.myLatest'))}</h2>${rows ? `<ul class="na-mine">${rows}</ul>` : `<p class="muted" style="margin:0">${esc(t('sh.myLatestNone'))}</p>`}</div>`;
    }
    // «الأرقام» (Management's approved picture, 30 Nov): in the works now, and the counts of a period; the full
    // statistics one tap away.
    let numbers = '';
    if (d.numbers && d.numbers.now) {
      const cell = (k, v, label) => `<div class="tn-n" data-tn="${esc(k)}"><b>${esc(num(v))}</b><span>${esc(t(label))}</span></div>`;
      const n = d.numbers.now;
      const chips = TN_PERIODS.map((p) => `<button type="button" class="na-chip${tn.period === p ? ' on' : ''}" aria-pressed="${tn.period === p}" data-tn-period="${p}">${esc(t('st.period.' + (p === 'year' ? 'year' : p)))}</button>`).join('');
      const rows = TN_PERIODS.map((p) => { const c = d.numbers.periods[p] || {}; return `<div class="tn-row" data-tn-row="${p}"${tn.period === p ? '' : ' hidden'}>${cell('orders', c.orders || 0, 'st.tile.orders')}${cell('jobs', c.jobs || 0, 'tn.jobs')}${cell('products', c.products || 0, 'tn.products')}${cell('pieces', c.pieces || 0, 'st.tile.pieces')}</div>`; }).join('');
      const more = can('stats') ? `<button type="button" class="tl-linkish tn-more" data-go="stats">${esc(t('tn.more'))}</button>` : '';
      // On a phone (600 px and narrower) the card starts as one line, a button: «الأرقام  ٩ طلب مفتوح، ١٩ قطعة في
      // الشغل، ٨ عند المطابع والورش  ⌄» (issue #129); the line is hidden on wider screens, where the card is as it was.
      // (No printing in house, #240: not sent yet · at printers & workshops · back to check.)
      const fold = foldLine('tn', [[n.toSend || 0, 'tn.fold.toSend'], [n.atHouses, 'tn.fold.atHouses'], [n.back || 0, 'tn.fold.back']]);
      numbers = `<div class="na-card tn-card tn-foldable${tn.open ? '' : ' tn-shut'}" data-today-numbers>${fold}<div class="tn-body" id="tn-body"><h2 class="na-h2 tn-h${more ? '' : ' tn-h-bare'}"><span>${esc(t('tn.title'))}</span>${more}</h2>
        <p class="tn-sub">${esc(t('tn.now'))}</p>
        <div class="tn-row">${cell('openOrders', n.orders, 'tn.openOrders')}${cell('toSend', n.toSend || 0, 'tn.toSend')}${cell('atHouses', n.atHouses, 'tn.atHouses')}${cell('back', n.back || 0, 'tn.back')}</div>
        <div class="na-chips tn-chips" role="group" aria-label="${esc(t('st.periodAria'))}">${chips}</div>${rows}</div></div>`;
    } else if (d.catalogue && d.catalogue.now) numbers = catalogueHtml(d.catalogue, can);
    box.innerHTML = `<div class="na-hello"><h1>${esc(name ? t('sh.hello', { name }) : t('sh.today'))}</h1><span>${esc(dayText())}</span></div>
      ${whOnly && whBlock ? `<div data-wh-today><h2 class="na-h2">${esc(t('sh.needs'))}</h2>${whBlock}</div>` : ''}
      <div class="bk-today" data-bk-today><div data-bk-today-box hidden></div><div data-bk-today-slips hidden></div></div>
      ${numbers}
      ${needs ? `<div><h2 class="na-h2">${esc(t('sh.needs'))}</h2>${needs}</div>` : ''}
      ${lines}
      ${nums ? `<div><h2 class="na-h2">${esc(t('sh.glance'))}</h2><div class="na-nums">${nums}</div></div>` : ''}
      ${left || quick ? `<div class="na-cols">${left || '<div></div>'}${quick ? `<div class="na-card"><h2 class="na-h2">${esc(t('sh.shortcuts'))}</h2><div class="na-quick">${quick}</div></div>` : ''}</div>` : ''}`;
    wire(box);
    // (acct: «صندوقي» for a staff member who holds a sub-box (Management, #142: a card on «اليوم», no new menu item);
    // nothing for anyone else. Drawn by js/admin-books-boxes.js, which asks the server for the person's own box.)
    if (window.AdminBooksBoxes && AdminBooksBoxes.todayCard) AdminBooksBoxes.todayCard(box.querySelector('[data-bk-today-box]'));
    // (acct: «مرتبي», the person's own payslips when their login is linked to an employee: js/admin-books-payroll.js.)
    if (window.AdminBooksPayroll && AdminBooksPayroll.todayCard) AdminBooksPayroll.todayCard(box.querySelector('[data-bk-today-slips]'));
  }

  window.AdminToday = { render, setFor, SETS, NEED };
})();
