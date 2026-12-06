/*
 * Admin → roles and approvals: who may see and do what, and what happens to a change that waits for an owner.
 *
 * The server's session (POST /api/admin/login, GET /api/admin/session) says { roles, perms, name, shown,
 * emergency, pendingApprovals, myPending }. Older answers have no perms: the owner's ({ role: 'owner' } or no
 * role) can do everything, a product manager's ({ role: 'products' }) is the catalogue as before.
 * A change a non-owner makes to products or money answers HTTP 202 { pending: true, approval: { id, summary } }:
 * settle() turns that answer into an error marked `pending` (so no caller takes it for the saved thing), says
 * "Sent to an owner for approval" once, in a neutral toast, and tells the page (onPending) to count it.
 *
 * Pure helpers, loaded after common.js and before the admin screens (tested in test/admin-roles.test.js).
 */
window.AdminRoles = (() => {
  'use strict';

  const ROLES = ['owner', 'finance', 'operations', 'catalogue', 'marketing', 'warehouse'];
  const PERMS = [
    'orders.view', 'orders.amounts', 'orders.work', 'review.view', 'review.work', 'production', 'files',
    'houses.view', 'houses.edit', 'customers.view', 'customers.contact', 'rights', 'catalog.view', 'catalog.edit',
    'library.view', 'library.edit', 'uploads', 'accounts.view', 'costs.edit', 'expenses.edit', 'coupons.view',
    'coupons.edit', 'payments', 'prices.edit', 'staff', 'preview', 'settings', 'approvals', 'activity.all', 'backup',
    // (The finance panel, owner's plan 29 Nov: suppliers and printing houses' accounts; the cash book.)
    'payables', 'cash',
    // (Part 3: materials and stock; counts and waste by Operations and Finance.)
    'stock',
    // («التسويق», Management's decision 4, 1 Dec 2026, #139.)
    'marketing.view',
    // (acct: «الدفاتر», Management's plan, 1 Dec 2026, #142 §7.)
    'books.view', 'books.edit', 'boxes.review', 'payroll', 'books.setup',
    // (wh: «المخزن», Management's decisions of 2 Dec 2026, #202: the screen, counting, waste, and the storekeeper's ticks.)
    'wh', 'wh.count', 'wh.waste', 'wh.qty', 'wh.prices', 'wh.receive', 'wh.receiveEarly', 'wh.issue', 'wh.bulk',
    'wh.workshop', 'wh.returns', 'wh.items', 'wh.mode', 'wh.labels',
  ];
  /** What each role is for (the server's list decides; this is for the words on the Staff tab and old sessions). */
  const ROLE_PERMS = {
    owner: PERMS.slice(),
    finance: ['accounts.view', 'costs.edit', 'expenses.edit', 'coupons.view', 'coupons.edit', 'orders.view', 'orders.amounts', 'payments', 'payables', 'cash', 'stock', 'customers.view', 'books.view', 'books.edit',
      'wh', 'wh.qty', 'wh.prices', 'wh.items', 'wh.mode', 'wh.labels', 'wh.count', 'wh.waste'],
    operations: ['production', 'files', 'houses.view', 'houses.edit', 'review.view', 'review.work', 'orders.view', 'orders.work', 'customers.view', 'stock', 'wh', 'wh.qty', 'wh.count', 'wh.waste'], // (rights: Catalogue's, #297)
    catalogue: ['catalog.view', 'catalog.edit', 'library.view', 'library.edit', 'uploads', 'rights'],
    marketing: ['marketing.view', 'coupons.view', 'coupons.edit'],
    // (wh: the storekeeper's starting ticks; Management's own, once saved, come from the server: GET /api/admin/staff.)
    warehouse: ['wh', 'wh.count', 'wh.waste', 'wh.qty', 'wh.receive', 'wh.receiveEarly', 'wh.issue', 'wh.bulk', 'wh.workshop', 'wh.returns', 'wh.labels', 'wh.countNeedsOk', 'wh.wasteNeedsOk'],
  };
  /** A product manager's sign-in from before roles (the old server lets them use the catalogue routes only). */
  const LEGACY_PRODUCTS = ['catalog.view', 'catalog.edit', 'library.view', 'library.edit', 'uploads'];
  /** The tabs, in their order on the page, and the permission each needs. */
  const TAB_PERM = {
    // (Today: everyone's first screen in the new layout, QA #67; the server sends each part only to whom it is for.)
    today: null, queue: 'production', housejobs: 'orders.view', review: 'review.view', orders: 'orders.view', film: 'production', library: 'library.view',
    houses: 'houses.view', warehouse: 'wh', accounts: 'accounts.view', parties: 'payables', cash: 'cash', materials: 'stock', coupons: 'coupons.view', customers: 'customers.view', problems: 'orders.view', stats: 'orders.view', marketing: 'marketing.view',
    products: 'catalog.view', preview: 'preview', rights: 'rights', staff: 'staff', approvals: null, activity: null, backup: 'backup',
    // «بلّغ الفريق التقني» (#386): «بلاغاتي» for every login, «بلاغات الفريق» Management's only.
    myreports: null, reportsall: 'approvals',
  };
  const TABS = Object.keys(TAB_PERM);

  const count = (v) => (Number.isInteger(v) && v > 0 ? v : 0);
  /**
   * Who is signed in, from the server's session or sign-in answer: { system, roles, perms (a Set), owner,
   * emergency, id, name, shown, pendingApprovals, myPending, weakPassword }. `system` is false for an answer
   * from before roles (no perms list): then the owner has every permission and a product manager the catalogue.
   */
  function access(s, fallbackName = '') {
    const a = s && typeof s === 'object' ? s : {};
    const system = Array.isArray(a.perms);
    let roles = Array.isArray(a.roles) ? a.roles.filter((r) => ROLES.includes(r)) : [];
    let perms;
    if (system) perms = new Set(a.perms.filter((p) => typeof p === 'string'));
    else if (a.role === 'products') {
      perms = new Set(LEGACY_PRODUCTS);
      roles = ['catalogue'];
    } else if (!a.role || a.role === 'owner') {
      perms = new Set(PERMS);
      roles = ['owner'];
    } else perms = new Set();
    // Owners can do everything (and only they approve).
    const owner = roles.includes('owner') || perms.has('approvals');
    if (owner) {
      PERMS.forEach((p) => perms.add(p));
      if (!roles.includes('owner')) roles.unshift('owner');
    }
    const name = typeof a.name === 'string' ? a.name : '';
    return {
      system,
      roles,
      perms,
      owner,
      emergency: a.emergency === true,
      id: typeof a.id === 'string' ? a.id : '',
      name: name || fallbackName,
      shown: (typeof a.shown === 'string' && a.shown) || name || fallbackName,
      pendingApprovals: count(a.pendingApprovals),
      myPending: count(a.myPending),
      weakPassword: a.weakPassword === true,
    };
  }
  const can = (acc, perm) => Boolean(acc && acc.perms && acc.perms.has(perm));
  /** May this person see the tab? Staff, Approvals, Activity log and Backups need the server with roles. */
  function tabAllowed(acc, tab) {
    if (!acc || !(tab in TAB_PERM)) return false;
    if (tab === 'approvals' || tab === 'activity' || tab === 'today' || tab === 'myreports') return acc.system;
    if (tab === 'reportsall') return acc.system && acc.owner;
    if (tab === 'staff' || tab === 'backup' || tab === 'parties' || tab === 'cash' || tab === 'materials' || tab === 'warehouse' || tab === 'problems' || tab === 'housejobs' || tab === 'stats' || tab === 'marketing') return acc.system && can(acc, TAB_PERM[tab]); // (routes of the server with roles)
    return can(acc, TAB_PERM[tab]);
  }
  const tabsFor = (acc) => TABS.filter((tab) => tabAllowed(acc, tab));
  /** Where each role starts: Today (QA #67); before roles: the print queue (owners), Products (product managers). */
  const LANDING = ['today', 'queue', 'accounts', 'products', ...TABS];
  /** The tab to show: the one wanted when allowed, else where this person starts. */
  const pickTab = (acc, wanted) => (tabAllowed(acc, wanted) ? wanted : LANDING.find((tab) => tabAllowed(acc, tab)) || null);
  /** The number on the Approvals tab: everyone's waiting changes for an owner, their own for the others. */
  const badgeCount = (acc) => (!acc || !acc.system ? 0 : acc.owner ? acc.pendingApprovals : acc.myPending);

  // ---------- What each role sees and does (the cards and tick boxes of Team and roles) ----------
  /**
   * The lines a role's card may say, each next to the facts of the role list (src/roles.js) it rests on: `has`, the
   * permissions the role holds; `lacks`, the ones it does not; `waits`, routes whose change by the team waits for
   * Management; `mgmt`, routes only Management may call. The page checks has / lacks against the role's permissions
   * and leaves a line out when they stop being true, so a card never promises what the roles no longer give; the
   * routes are checked against the server's list in test/admin-roles-ui.test.js. The words: role.<role>.<part>.<key>.
   */
  const ROLE_LINES = {
    owner: {
      does: [{ key: 'approve', has: ['approvals', 'prices.edit', 'staff', 'settings'], mgmt: ['PUT /api/admin/pay-settings', 'POST /api/admin/wallets/:phone'] }],
      never: [],
    },
    operations: {
      does: [{ key: 'work', has: ['review.work', 'production', 'orders.work'], waits: ['POST /api/admin/orders/:orderId/cancel'] }],
      never: [{ key: 'money', lacks: ['orders.amounts', 'accounts.view', 'prices.edit'] }],
    },
    finance: {
      does: [
        { key: 'transfers', has: ['payments'] },
        {
          key: 'wait',
          has: ['payments', 'costs.edit', 'expenses.edit', 'coupons.edit'],
          waits: ['PUT /api/admin/pricing/:productId', 'POST /api/admin/expenses', 'POST /api/admin/coupons', 'POST /api/admin/orders/:orderId/refunds', 'POST /api/admin/orders/:orderId/payments'],
        },
        { key: 'suppliers', has: ['payables', 'cash'], waits: ['POST /api/admin/bills', 'POST /api/admin/supplier-payments', 'POST /api/admin/cash/moves'], mgmt: ['PUT /api/admin/finance/settings'] },
      ],
      never: [{ key: 'prices', lacks: ['prices.edit', 'settings', 'orders.work', 'production'], mgmt: ['PUT /api/admin/pay-settings'] }],
    },
    catalogue: {
      does: [{ key: 'edit', has: ['catalog.edit', 'library.edit'], waits: ['PUT /api/admin/catalog/:id', 'POST /api/admin/catalog', 'POST /api/admin/library', 'PATCH /api/admin/library/:id'] }],
      never: [{ key: 'see', lacks: ['orders.view', 'customers.view', 'accounts.view'] }],
    },
    // («التسويق», Management's decision 4, 1 Dec 2026, #139: the picture «دور التسويق في الفريق».)
    marketing: {
      does: [{ key: 'see', has: ['marketing.view', 'coupons.view'], waits: ['POST /api/admin/coupons'], mgmt: ['PUT /api/admin/marketing/settings'] }],
      never: [{ key: 'money', lacks: ['accounts.view', 'orders.amounts', 'costs.edit', 'expenses.edit', 'settings'] }],
    },
    // (wh: «المخزن», the storekeeper: Management's decisions 3 and 14, 2 Dec 2026, #202.)
    warehouse: {
      does: [{ key: 'stock', has: ['wh', 'wh.count', 'wh.waste'] }],
      never: [{ key: 'money', lacks: ['orders.amounts', 'accounts.view', 'wh.prices'] }],
    },
  };
  /** The screens a list of permissions opens, in TABS order (Today, own requests and own activity are everyone's: left out). */
  const screensOf = (perms) => TABS.filter((tab) => TAB_PERM[tab] && perms.has(TAB_PERM[tab]));
  /**
   * A role's card: { role, screens (tab ids), everyScreen, amounts (orders with their amounts), does, never (line
   * keys) }. `list`: the role's permissions as the server sent them (GET /api/admin/staff → roles); without it, the
   * page's own copy.
   */
  function roleCard(role, list) {
    const perms = new Set(Array.isArray(list) ? list : ROLE_PERMS[role] || []);
    const lines = ROLE_LINES[role] || { does: [], never: [] };
    const holds = (l) => (l.has || []).every((p) => perms.has(p)) && (l.lacks || []).every((p) => !perms.has(p));
    const screens = screensOf(perms);
    return {
      role,
      screens,
      everyScreen: screens.length === screensOf(new Set(PERMS)).length,
      amounts: perms.has('orders.amounts'),
      does: lines.does.filter(holds).map((l) => l.key),
      never: lines.never.filter(holds).map((l) => l.key),
    };
  }
  /** The roles that confirm customers' transfers: those holding `payments` ({ role: permissions } as the server sent them, or the page's copy). */
  const payRoles = (byRole) => ROLES.filter((r) => ((byRole && byRole[r]) || ROLE_PERMS[r] || []).includes('payments'));

  // ---------- Amounts the server may leave out (Operations never gets prices, totals, costs or profit) ----------
  /** A money value that is really there (a number, or a number as text): never shown as "EGP NaN". */
  const isAmount = (v) => (typeof v === 'number' && Number.isFinite(v)) || (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)));
  /** Does any row of the list carry this amount? (Its column is shown only then.) */
  const anyAmount = (list, field) => Array.isArray(list) && list.some((x) => x && isAmount(x[field]));

  // ---------- A change waiting for an owner's approval ----------
  const isPending = (body) => Boolean(body && typeof body === 'object' && body.pending === true && body.approval && typeof body.approval === 'object');
  const isPendingError = (e) => Boolean(e && e.pending === true);
  /** A { en, ar } text in the page's language (Arabic digits on the Arabic page, as the shop's own texts). */
  function inLang(v, lang) {
    if (v == null) return '';
    if (typeof v !== 'object') return String(v);
    if (window.POD && window.POD.tr && !lang) return window.POD.tr(v);
    const L = lang || (window.POD && window.POD.lang) || 'ar';
    return String(v[L] || v.en || v.ar || '');
  }
  const t = (k, p) => (window.POD && window.POD.t ? window.POD.t(k, p) : k);
  /** "Sent to an owner for approval: {summary}" for this approval ("Already waiting…" when it was pressed again). */
  const pendingText = (approval) => t(approval && approval.already ? 'ap.already' : 'ap.sent', { summary: inLang(approval && approval.summary) || t('ap.aChange') });
  const said = new Map(); // message -> when it was said (a caller's red toast with the same words is left out)
  let hook = null;
  /** The dashboard's messages: one at a time (an older one, with its «تراجع», goes when a new one comes. #124). */
  function clearToasts() {
    const root = typeof document !== 'undefined' && document.getElementById('toast-root');
    if (root) [...root.children].forEach((x) => x.remove());
  }
  /**
   * "Sent to Management for approval: …", the same message on every screen (Products, Ready designs, …): the
   * dashboard's dark message (not red), shown a little longer than the usual one (the summary can be long), with
   * «طلباتي» opening My requests (when this person has that screen). #124.
   */
  function neutralToast(message) {
    let root = document.getElementById('toast-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'toast-root';
      root.setAttribute('role', 'status');
      root.setAttribute('aria-live', 'polite');
      document.body.appendChild(root);
    }
    clearToasts();
    const el = document.createElement('div');
    el.className = 'toast toast-pending';
    el.textContent = message;
    const tab = document.querySelector('[data-tab="approvals"]:not([hidden])');
    if (tab && typeof el.append === 'function') {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'toast-action';
      b.textContent = t('ap.mine');
      b.addEventListener('click', () => { el.remove(); tab.click(); });
      el.append(' ', b);
    }
    root.appendChild(el);
    setTimeout(() => el.remove(), 6000);
  }
  /** The error a waiting change becomes: { pending: true, status: 202, approval }, its message the toast's words. */
  function pendingError(approval) {
    const err = new Error(pendingText(approval));
    err.pending = true;
    err.status = 202;
    err.code = 'pendingApproval';
    err.approval = approval;
    return err;
  }
  /** Say it once (toast, then the page's hook: the "My requests" badge). */
  function announce(err) {
    if (!err || err.announced) return err;
    err.announced = true;
    said.set(err.message, Date.now());
    if (typeof document !== 'undefined') neutralToast(err.message);
    if (hook) {
      try { hook(err.approval); } catch (e) { /* the badge waits for the next refresh */ }
    }
    return err;
  }
  /**
   * Every admin request's answer goes through here: the answer itself, or (HTTP 202 pending) an error
   * marked `pending` after saying it was sent for approval. The form stays as typed: the change isn't live.
   */
  function settle(body) {
    if (!isPending(body)) return body;
    const err = pendingError(body.approval);
    // (What the server already said can't go through, e.g. the zip designs it won't publish.)
    if (Array.isArray(body.skipped)) err.skipped = body.skipped;
    throw announce(err);
  }
  const onPending = (fn) => { hook = typeof fn === 'function' ? fn : null; };
  /** A red toast with words just said as "sent for approval" (a caller that didn't look for `pending`): left out. */
  const wasSaid = (message) => {
    const at = said.get(message);
    return Boolean(at && Date.now() - at < 10000);
  };
  if (window.POD && typeof window.POD.toast === 'function' && !window.POD.toast.rolesAware) {
    const base = window.POD.toast;
    // (Its button too, e.g. "Undo": it was dropped here, so the dashboard's undo never showed. QA #42.)
    // (One message at a time: the one before goes, with its button. #124)
    const toast = (message, type, action) => {
      if (type === 'error' && wasSaid(message)) return undefined;
      clearToasts();
      return base(message, type, action);
    };
    toast.rolesAware = true;
    window.POD.toast = toast;
  }
  // Another screen of the dashboard (admin.js's showTab sets #dash's data-screen): the messages of the one before go.
  if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined') {
    const watchScreen = () => {
      const dash = document.getElementById('dash');
      if (!dash) return;
      // (only a different screen: the same one drawn again keeps its message)
      new MutationObserver((recs) => { if (recs.some((r) => r.oldValue !== dash.dataset.screen)) clearToasts(); })
        .observe(dash, { attributes: true, attributeFilter: ['data-screen'], attributeOldValue: true });
    };
    if (document.getElementById('dash')) watchScreen();
    else document.addEventListener('DOMContentLoaded', watchScreen);
  }

  // ---------- Times and the activity log ----------
  /** A moment in Cairo's time, in the page's language and digits: "25 Nov 2026, 14:05" / «٢٥ نوفمبر ٢٠٢٦، ٢:٠٥ م». */
  function cairoTime(iso, lang = (window.POD && window.POD.lang) || 'ar') {
    const d = new Date(iso);
    if (!iso || Number.isNaN(d.getTime())) return '';
    try {
      return d.toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB', { hourCycle: 'h12', timeZone: 'Africa/Cairo', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
    } catch (e) {
      return d.toISOString();
    }
  }
  /** The day (YYYY-MM-DD) a moment falls on in Cairo. */
  function cairoDay(when = new Date()) {
    const d = when instanceof Date ? when : new Date(when);
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
    } catch (e) {
      return d.toISOString().slice(0, 10);
    }
  }
  /** What a logged request's HTTP status means: done, sent for approval, refused (4xx) or failed. */
  function resultOf(status, entry) {
    const n = Number(status);
    // (202 is "sent for approval" only when an approval was made: a backup Management started answers 202 "being made".
    // QA #68.)
    if (n === 202) return !entry || entry.approvalId ? 'pending' : 'ok';
    if (n >= 200 && n < 300) return 'ok';
    if (n >= 400 && n < 500) return 'refused';
    return 'failed';
  }
  /** One CSV cell: quoted when needed; a leading = + - @ can't start a spreadsheet formula. */
  function csvCell(v) {
    let s = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }
  /** Rows (arrays) as CSV text, with a byte-order mark so a spreadsheet reads the Arabic right. */
  const toCsv = (rows) => `﻿${rows.map((r) => r.map(csvCell).join(',')).join('\r\n')}\r\n`;
  /**
   * The activity log as CSV rows, newest first as shown: a header (labels in the page's language), then one row
   * per entry. `words` gives the labels and the words for a result and a role.
   */
  function activityRows(entries, { lang = 'en', labels, result, role } = {}) {
    const L = labels || ['When (Cairo)', 'Time (UTC)', 'Who', 'Roles', 'What', 'Result', 'HTTP', 'Method', 'Path', 'Approval', 'Emergency login'];
    const rows = [L];
    for (const e of entries || []) {
      rows.push([
        cairoTime(e.at, lang),
        e.at || '',
        !e.who ? '' : e.who.id === 'owner' ? t('me.emergencyName') : [e.who.name, e.who.username && e.who.username !== e.who.name ? `(${e.who.username})` : ''].filter(Boolean).join(' '),
        (e.roles || []).map((r) => (role ? role(r) : r)).join(lang === 'ar' ? '، ' : ', '),
        inLang(e.summary, lang) || e.action || '',
        result ? result(e.outcome === 'failed' ? 'failed' : resultOf(e.status, e)) : e.outcome === 'failed' ? 'failed' : resultOf(e.status, e),
        e.status == null ? '' : String(e.status),
        e.method || '',
        e.path || '',
        e.approvalId || '',
        e.emergency ? (lang === 'ar' ? 'نعم' : 'yes') : '',
      ]);
    }
    return rows;
  }

  return {
    ROLES, PERMS, ROLE_PERMS, LEGACY_PRODUCTS, TAB_PERM, TABS,
    access, can, tabAllowed, tabsFor, pickTab, badgeCount,
    ROLE_LINES, roleCard, payRoles,
    isAmount, anyAmount,
    isPending, isPendingError, pendingText, pendingError, settle, announce, onPending, wasSaid, inLang,
    cairoTime, cairoDay, resultOf, csvCell, toCsv, activityRows,
  };
})();
