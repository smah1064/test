'use strict';

// Admin → roles and approvals (public/js/admin-roles.js and the screens that use it): which tabs each person sees,
// a staff member's change that waits for an owner (HTTP 202 pending) never taken for the saved thing, amounts
// the server leaves out for Operations, the activity log's CSV, and the words in both languages.
// No server, no browser: the page's own files run in a sandbox.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');

/** A tiny document: enough for the toasts (#toast-root and its children). */
function fakeDocument() {
  const byId = {};
  const make = (tag) => {
    const el = {
      tagName: tag.toUpperCase(), children: [], attrs: {}, className: '', textContent: '', id: '', dataset: {}, style: {},
      querySelector: () => null, querySelectorAll: () => [], addEventListener() {},
      setAttribute(k, v) { this.attrs[k] = v; },
      appendChild(c) { this.children.push(c); c.parent = this; if (c.id) byId[c.id] = c; return c; },
      remove() { if (this.parent) this.parent.children = this.parent.children.filter((x) => x !== this); },
    };
    return el;
  };
  const body = make('body');
  return {
    body,
    readyState: 'complete',
    title: '',
    documentElement: { style: {}, dataset: {} },
    createElement: make,
    getElementById: (id) => byId[id] || null,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener() {},
    dispatchEvent() {},
  };
}

/** The admin page's strings and helpers, as the page loads them: i18n, common.js, then admin-roles.js. */
function page(lang = 'en') {
  const document = fakeDocument();
  const window = { addEventListener() {}, scrollTo() {}, scrollY: 0 };
  window.window = window;
  const ctx = {
    window, document, console, Intl, Date, URL,
    localStorage: { getItem: (k) => (k === 'pod-lang' ? lang : null), setItem() {} },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    location: { origin: 'https://ebda3.example', pathname: '/admin', search: '', href: '' },
    navigator: {},
    URLSearchParams,
    matchMedia: () => ({ matches: false }),
    setTimeout: () => 0,
    clearTimeout() {},
    CustomEvent: class { constructor(type, init) { Object.assign(this, { type }, init); } },
  };
  vm.createContext(ctx);
  for (const f of ['js/i18n.js', 'js/i18n-admin-shipping.js', 'js/i18n-admin-roles.js', 'js/common.js', 'js/admin-roles.js']) vm.runInContext(read(f), ctx, { filename: f });
  return { R: window.AdminRoles, POD: window.POD, S: window.POD_STRINGS, document, ctx };
}

const { R } = page('en');
/** A value from the page's sandbox as a plain one of this realm (for deepStrictEqual). */
const plain = (x) => JSON.parse(JSON.stringify(x));
const ROLE_PERMS = R.ROLE_PERMS;
const sess = (roles, extra = {}) => ({ ok: true, roles, perms: [...new Set(roles.flatMap((r) => ROLE_PERMS[r]))], ...extra });

// ---------- Who sees which tab ----------
test('tabs follow the permissions: each role sees its own, everyone Today, Approvals and Activity', () => {
  // (#386: «بلاغاتي» is everyone's; «بلاغات الفريق» Management's.)
  const tabs = (s) => plain(R.tabsFor(R.access(s)));
  // («المخزن», the warehouse: after «المطابع والورش» for those with «wh», Management's pictures of 3 Dec 2026, #202.)
  assert.deepStrictEqual(tabs(sess(['owner'])), ['today', 'queue', 'housejobs', 'review', 'orders', 'film', 'library', 'houses', 'warehouse', 'accounts', 'parties', 'cash', 'materials', 'coupons', 'customers', 'problems', 'stats', 'marketing', 'products', 'preview', 'rights', 'staff', 'approvals', 'activity', 'backup', 'myreports', 'reportsall']);
  assert.deepStrictEqual(tabs(sess(['finance'])), ['today', 'housejobs', 'orders', 'warehouse', 'accounts', 'parties', 'cash', 'materials', 'coupons', 'customers', 'problems', 'stats', 'approvals', 'activity', 'myreports']);
  assert.deepStrictEqual(tabs(sess(['operations'])), ['today', 'queue', 'housejobs', 'review', 'orders', 'film', 'houses', 'warehouse', 'materials', 'customers', 'problems', 'stats', 'approvals', 'activity', 'myreports']);
  // (Catalogue has no Review: customers' proofs are Operations' work, as on the server.)
  // (#297: rights requests are Catalogue's.)
  assert.deepStrictEqual(tabs(sess(['catalogue'])), ['today', 'library', 'products', 'rights', 'approvals', 'activity', 'myreports']);
  // («التسويق», Management's decision 4, 1 Dec 2026: the Marketing tab and coupons; no orders, costs or accounts.)
  assert.deepStrictEqual(tabs(sess(['marketing'])), ['today', 'coupons', 'marketing', 'approvals', 'activity', 'myreports']);
  // Several roles: everything each of them has.
  assert.deepStrictEqual(tabs(sess(['finance', 'catalogue'])), ['today', 'housejobs', 'orders', 'library', 'warehouse', 'accounts', 'parties', 'cash', 'materials', 'coupons', 'customers', 'problems', 'stats', 'products', 'rights', 'approvals', 'activity', 'myreports']);
  // Everyone starts on Today (the new layout, QA #67); a tab that isn't theirs sends them there too.
  for (const r of ['owner', 'finance', 'operations', 'catalogue', 'marketing']) assert.strictEqual(R.pickTab(R.access(sess([r])), 'today'), 'today', r);
  assert.strictEqual(R.pickTab(R.access(sess(['finance'])), 'queue'), 'today');
  assert.strictEqual(R.pickTab(R.access(sess(['catalogue'])), 'queue'), 'today');
  assert.strictEqual(R.pickTab(R.access(sess(['operations'])), 'accounts'), 'today');
  assert.strictEqual(R.pickTab(R.access(sess(['catalogue'])), 'library'), 'library', 'the tab asked for, when theirs');
  assert.strictEqual(R.tabAllowed(null, 'queue'), false, 'nobody signed in: no tab');
});

test('an answer from before roles (no perms): the owner can do everything, a product manager the catalogue', () => {
  const owner = R.access({ ok: true, role: 'owner', weakPassword: true });
  assert.deepStrictEqual(plain([owner.system, owner.owner, owner.roles, owner.perms.size, owner.weakPassword]), [false, true, ['owner'], R.PERMS.length, true]);
  // The old owner's sign-in answer names no role at all.
  assert.strictEqual(R.access({ token: 'x' }).owner, true);
  // Without the new server there is no Today, Staff, Approvals, Activity or finance tab (its routes don't exist yet).
  assert.strictEqual(R.pickTab(owner, 'today'), 'queue', 'an old server: the queue first, as before');
  assert.deepStrictEqual(plain(R.tabsFor(owner)), ['queue', 'review', 'orders', 'film', 'library', 'houses', 'accounts', 'coupons', 'customers', 'products', 'preview', 'rights']);
  const pm = R.access({ ok: true, role: 'products', name: 'mostafa', shown: 'Mostafa مصطفى' }, 'mostafa');
  assert.deepStrictEqual(plain([pm.owner, pm.roles, R.tabsFor(pm)]), [false, ['catalogue'], ['library', 'products']]);
  assert.ok(!R.tabsFor(pm).includes('rights') && !R.tabsFor(pm).includes('review'), 'the old server answers 401 there (it would sign them out)');
  // The person's own name, not the username (as the header showed it before).
  assert.strictEqual(pm.shown, 'Mostafa مصطفى');
  assert.strictEqual(R.access({ role: 'products', name: 'mostafa' }).shown, 'mostafa');
  assert.strictEqual(R.access({ role: 'products' }, 'mostafa').shown, 'mostafa', 'the username typed, when the answer has no name');
  // A role the page doesn't know: nothing.
  assert.deepStrictEqual(plain(R.tabsFor(R.access({ role: 'stranger' }))), []);
});

test('owners get every permission; the emergency login is marked; the badge counts the right thing', () => {
  const o = R.access({ roles: ['owner'], perms: ['orders.view'], emergency: true, pendingApprovals: 3, myPending: 1, name: 'owner' });
  assert.deepStrictEqual([o.system, o.owner, o.emergency, o.perms.size], [true, true, true, R.PERMS.length]);
  assert.strictEqual(R.badgeCount(o), 3, 'owners: everyone\'s changes waiting');
  // "approvals" is the owner's (a session naming no role but able to approve is an owner's).
  assert.strictEqual(R.access({ perms: ['approvals'] }).owner, true);
  const f = R.access(sess(['finance'], { pendingApprovals: 9, myPending: 2 }));
  assert.deepStrictEqual([f.owner, f.emergency, R.badgeCount(f)], [false, false, 2], 'the others: their own requests');
  assert.ok(R.can(f, 'orders.amounts') && R.can(f, 'payments') && !R.can(f, 'orders.work'));
  const ops = R.access(sess(['operations']));
  assert.ok(!R.can(ops, 'orders.amounts') && !R.can(ops, 'accounts.view') && !R.can(ops, 'prices.edit'), 'Operations never sees money');
  const cat = R.access(sess(['catalogue']));
  assert.ok(!R.can(cat, 'review.view') && !R.can(cat, 'review.work') && !R.can(cat, 'prices.edit'), 'Catalogue: no Review, prices read-only');
  // The page's list is the server's (src/roles.js), role by role.
  const server = require('../src/roles').ROLE_PERMS;
  for (const r of R.ROLES) assert.deepStrictEqual([...R.ROLE_PERMS[r]].sort(), [...server[r]].sort(), r);
  assert.strictEqual(R.badgeCount(R.access({ role: 'owner' })), 0, 'no badge without the new server');
  assert.strictEqual(R.access({ perms: [], pendingApprovals: -1, myPending: 'x' }).myPending, 0);
});

// Team and roles (#67 stage 5): «كل دور بيشوف ويعمل إيه», one card per role, drawn from the role list.
test('the role cards say only what src/roles.js gives: each line\'s facts hold on the server, and the words exist', () => {
  const server = require('../src/roles');
  const { S } = page('en');
  assert.deepStrictEqual(Object.keys(R.ROLE_LINES).sort(), [...server.ROLES].sort(), 'a card per role');
  for (const role of server.ROLES) {
    const perms = new Set(server.ROLE_PERMS[role]);
    for (const part of ['does', 'never']) {
      for (const l of R.ROLE_LINES[role][part]) {
        const at = `${role}.${part}.${l.key}`;
        for (const p of l.has || []) assert.ok(perms.has(p), `${at}: holds ${p}`);
        for (const p of l.lacks || []) assert.ok(!perms.has(p), `${at}: does not hold ${p}`);
        // (Waits: a route of theirs that an owner approves first. Management's alone: no role but Management calls it.)
        for (const r of l.waits || []) assert.ok(server.ROUTES[r] && server.ROUTES[r].approve === true && perms.has(server.ROUTES[r].perm), `${at}: ${r} waits`);
        for (const r of l.mgmt || []) assert.strictEqual((server.ROUTES[r] || {}).perm, 'owner-only', `${at}: ${r}`);
        const [en, ar] = plain(S[`role.${at}`] || []);
        assert.ok(en && ar, `${at}: words in both languages`);
      }
    }
    // A card with the server's permissions says the same as one with the page's copy.
    assert.deepStrictEqual(plain(R.roleCard(role, server.ROLE_PERMS[role])), plain(R.roleCard(role)), role);
  }
  const card = (role, list) => plain(R.roleCard(role, list));
  assert.deepStrictEqual([card('owner').everyScreen, card('owner').never], [true, []]);
  assert.deepStrictEqual(card('catalogue').screens, ['library', 'products', 'rights'], '(#297: rights requests are Catalogue\'s)');
  assert.strictEqual(card('finance').amounts, true);
  assert.strictEqual(card('operations').amounts, false);
  assert.ok(!card('operations').screens.includes('accounts') && !card('operations').screens.includes('coupons'));
  assert.deepStrictEqual(card('finance').does, ['transfers', 'wait', 'suppliers']);
  // A line stops showing once the role list no longer bears it out (Finance without payments: no "confirms transfers").
  assert.ok(!card('finance', server.ROLE_PERMS.finance.filter((p) => p !== 'payments')).does.includes('transfers'));
  assert.ok(!card('operations', [...server.ROLE_PERMS.operations, 'orders.amounts']).never.includes('money'));
  // Who confirms transfers: the roles that hold `payments` (Finance, and Management, which holds everything).
  assert.deepStrictEqual(plain(R.payRoles()), ['owner', 'finance']);
  assert.deepStrictEqual(plain(R.payRoles({ owner: ['payments'], finance: [], operations: ['payments'], catalogue: [] })), ['owner', 'operations']);
  // The screen asks in the page: no browser boxes, and every value put into the page goes through esc().
  const src = read('js/admin-staff.js');
  assert.doesNotMatch(src.replace(/^ \*.*$/gm, ''), /\b(confirm|prompt|alert)\(/);
  assert.doesNotMatch(src, /\$\{u\.(name|username|id)\}/, 'names only escaped');
});

// ---------- Amounts left out ----------
test('amounts: only real numbers are shown; a column only when some row has the amount', () => {
  for (const v of [0, 12.5, -3, '450', ' 7 ']) assert.strictEqual(R.isAmount(v), true, String(v));
  for (const v of [undefined, null, '', 'abc', NaN, Infinity, {}, []]) assert.strictEqual(R.isAmount(v), false, String(v));
  assert.strictEqual(R.anyAmount([{ id: 1 }, { id: 2, total: 300 }], 'total'), true);
  assert.strictEqual(R.anyAmount([{ id: 1 }, { id: 2 }], 'total'), false);
  assert.strictEqual(R.anyAmount(null, 'total'), false);
});

/** A function from admin.js, run on its own with the page's helpers. */
function grab(src, re, name, ctx) {
  const m = src.match(re);
  assert.ok(m, name);
  return vm.runInNewContext(`${m[0]}\n${name}`, ctx);
}
test('the print queue\'s payment lines: amounts when the answer has them, never "EGP NaN" without', () => {
  const { POD } = page('en');
  const ADMIN = read('js/admin.js');
  const payLines = grab(ADMIN, / {2}function payLines\(item\) \{[\s\S]*?\n {2}\}\n/, 'payLines', { POD, esc: POD.esc, t: POD.t, money: POD.money, SEP: () => ' · ', AdminRoles: R, PAY_WAY: (m) => POD.t('pay.way.' + m) });
  // (Paid in advance, the only way since 1 Dec 2026: waiting for the transfer, with the amount.)
  const waiting = { payment: { method: 'instapay', status: 'awaiting' }, coupon: { code: 'EID20', discount: 50 }, orderTotal: 450 };
  assert.match(payLines(waiting), /InstaPay/);
  assert.match(payLines(waiting), /EGP\s?450/);
  assert.match(payLines(waiting), /EID20<\/bdi> · -EGP\s?50/);
  // A free-delivery coupon says what it did, not "-EGP 0" (QA #19).
  const free = payLines({ payment: { method: 'transfer', status: 'awaiting' }, coupon: { code: 'FREESHIP', discount: 0, freeShipping: true, shippingWaived: 75 }, orderTotal: 1150 });
  assert.match(free, /FREESHIP<\/bdi> · free delivery \(EGP\s?75\)/);
  assert.doesNotMatch(free, /-EGP\s?0/);
  // Operations: the server leaves the amounts out.
  const none = payLines({ payment: { method: 'transfer', status: 'awaiting' }, coupon: { code: 'EID20' } });
  assert.doesNotMatch(none, /NaN|EGP|undefined/);
  assert.match(none, /EID20<\/bdi><\/dd>/);
  const paid = payLines({ payment: { method: 'transfer', status: 'paid' } });
  assert.match(paid, /pay-paid/);
  assert.doesNotMatch(paid, /NaN|EGP|nothing to collect/);
  // An order from before 1 Dec 2026 (paid on delivery): no payment line, and never a raw key.
  assert.doesNotMatch(payLines({ payment: { method: 'cod', status: 'pending' } }), /pay\.way|Cash on delivery/);
  assert.strictEqual(payLines({}), '');
  // The orders table and the customers list look for the amounts the same way.
  assert.match(ADMIN, /const totals = orders\.length \? AdminRoles\.anyAmount\(orders, 'total'\) : can\('orders\.amounts'\);/);
  assert.match(ADMIN, /\$\('orders-total-col'\)\.hidden = !totals;/);
  // (Customer accounts are drawn by admin-customers.js since the redesign, QA #67 stage 3.)
  const CUST = read('js/admin-customers.js');
  assert.match(CUST, /const isAmount = \(v\) => \(window\.AdminRoles && AdminRoles\.isAmount \? AdminRoles\.isAmount\(v\)/);
  assert.match(CUST, /orders && isAmount\(c\.spent\) \? esc\(P_\.money\(c\.spent\)\) : ''/);
  assert.match(ADMIN, /can\('orders\.amounts'\) \? `<button class="btn btn-sm" type="button" data-team-view="invoice"/, 'the invoice (amounts) only for those who see amounts');
  // The customer page: a 30-minute team link for everyone with the orders tab (never the customer's own link).
  assert.match(ADMIN, /data-team-view="order" data-order="\$\{id\}"/);
  assert.doesNotMatch(ADMIN, /href="\/(order|invoice)\?id=/);
});

// ---------- A change waiting for an owner ----------
test('HTTP 202 pending: an error marked pending, said once in a neutral toast, the badge told; other answers pass', () => {
  const { R: R2, POD, document } = page('en');
  const seen = [];
  R2.onPending((a) => seen.push(a.id));
  const saved = { id: 'mug', name: { en: 'Mug' } };
  assert.strictEqual(R2.settle(saved), saved, 'the usual answer is the saved thing');
  assert.strictEqual(R2.settle(null), null);
  assert.deepStrictEqual(plain(R2.settle({ pending: 'yes', approval: {} })), { pending: 'yes', approval: {} }, 'only pending: true with an approval');
  let err = null;
  try {
    R2.settle({ pending: true, approval: { id: 'ap1', summary: { en: 'Mug: price 250 → 270', ar: 'المج: السعر ٢٥٠ ← ٢٧٠' } } });
  } catch (e) {
    err = e;
  }
  assert.ok(err, 'never returned as the saved thing');
  assert.deepStrictEqual([err.pending, err.status, err.code, err.approval.id], [true, 202, 'pendingApproval', 'ap1']);
  assert.strictEqual(err.message, 'Sent to Management for approval: Mug: price 250 → 270');
  assert.strictEqual(R2.isPendingError(err), true);
  assert.strictEqual(R2.isPendingError(new Error('x')), false);
  assert.deepStrictEqual(seen, ['ap1'], 'the badge hook, once');
  const root = document.getElementById('toast-root');
  assert.strictEqual(root.children.length, 1);
  assert.strictEqual(root.children[0].className, 'toast toast-pending', 'neutral, not red');
  assert.strictEqual(root.children[0].textContent, err.message);
  // A caller that didn't look for `pending` and shows its message as an error: left out (said already).
  POD.toast(err.message, 'error');
  assert.strictEqual(root.children.length, 1);
  // Another message: one at a time, it takes the place of the one before (#124).
  POD.toast('Something else went wrong', 'error');
  assert.strictEqual(root.children.length, 1);
  assert.strictEqual(root.children[0].className, 'toast error');
  // Announced twice (an error passed along): said once.
  R2.announce(err);
  assert.strictEqual(root.children.length, 1);
  assert.strictEqual(root.children[0].className, 'toast error');
  assert.deepStrictEqual(seen, ['ap1']);
});

test('the pending words in Arabic, with the summary in Arabic (no summary: "your change")', () => {
  const { R: R2 } = page('ar');
  assert.strictEqual(R2.pendingText({ summary: { en: 'Coupon EID20', ar: 'كوبون EID20' } }), 'اتبعت للإدارة للموافقة: كوبون EID20');
  assert.strictEqual(R2.pendingText({}), 'اتبعت للإدارة للموافقة: التعديل بتاعك');
  // Arabic digits in the shop's own Arabic texts, as everywhere.
  assert.strictEqual(R2.inLang({ en: 'Price 250', ar: 'السعر 250' }), 'السعر ٢٥٠');
});

test('every admin request goes through settle(): no screen takes a 202 answer for the saved thing', () => {
  const ADMIN = read('js/admin.js');
  assert.match(ADMIN, /return AdminRoles\.settle\(body\);/);
  // The other screens use admin.js's adminApi (ctx.api / cfg.api / api).
  assert.match(ADMIN, /AdminProducts\.init\(\{ api: adminApi,/);
  assert.match(ADMIN, /AdminPreview\.init\(\{ api: adminApi \}\)/);
  assert.match(ADMIN, /AdminUploads\.init\(\{\s*api: adminApi,/);
  // The zip upload's own requests (XHR) look for it too.
  const UP = read('js/admin-uploads.js');
  assert.match(UP, /if \(window\.AdminRoles && AdminRoles\.isPending\(body\)\) \{/);
  assert.match(UP, /if \(err\.pending\) \{[\s\S]{0,400}?const no = err\.skipped \|\| \[\];[\s\S]{0,300}?return say\(\(\) => \[AdminRoles\.pendingText\(err\.approval\)/);
  // Products: a section sent for approval keeps what was typed (it stays unsaved), and a dialog closes.
  const PM = read('js/admin-products.js');
  // (A section sent for approval is no longer "unsaved": Save isn't offered again for the same request, QA admin tester 4.)
  assert.match(PM, /if \(sentForApproval\(e\)\) \{\s*setDirty\(name, false\);\s*if \(btn\) btn\.disabled = true;[\s\S]{0,500}?t\('ap\.waitingHere'\)[\s\S]{0,200}?return;\s*\}\s*secError\(name, e\.message\);/);
  // (The dialog closes; sentNow() adds «طلباتي» to the message and reads the waiting changes again: redesign stage 4, #67.)
  assert.match(PM, /if \(sentForApproval\(ex\)\) \{ sentNow\(ex\); return void d\.close\(\); \}/);
  // The page loads the helpers after common.js and before the screens.
  const html = read('admin.html');
  const at = (f) => html.indexOf(`<script src="/js/${f}"></script>`);
  assert.ok(at('i18n-admin-roles.js') > 0 && at('i18n-admin-roles.js') < at('common.js'));
  assert.ok(at('admin-roles.js') > at('common.js') && at('admin-roles.js') < at('admin-products.js'));
  for (const f of ['admin-staff.js', 'admin-approvals.js', 'admin-activity.js']) assert.ok(at(f) > at('admin-roles.js') && at(f) < at('admin.js'), f);
  assert.match(html, /<link rel="stylesheet" href="\/css\/admin-roles\.css">/);
});

// ---------- Sign-in, header, tabs ----------
test('the sign-in form always has the username box, and says to leave it empty for the emergency owner login', () => {
  const html = read('admin.html');
  assert.match(html, /<div class="field" id="username-field"><label for="username" data-i18n="login\.username"><\/label><input type="text" id="username" autocomplete="username"/);
  assert.match(html, /id="login-hint" data-i18n="login\.hint"/);
  assert.doesNotMatch(html, /staff-toggle/);
  assert.match(html, /<p class="notice me-emergency" id="emergency-bar" role="note" hidden data-i18n="me\.emergency"><\/p>/);
  assert.match(html, /<button class="btn btn-sm btn-block" type="button" id="me-pw" hidden data-i18n="me\.changePw"><\/button>/);
  for (const tab of ['staff', 'approvals', 'activity']) {
    assert.match(html, new RegExp(`data-tab="${tab}" hidden`), tab);
    assert.match(html, new RegExp(`<section id="tab-${tab}" hidden></section>`), tab);
  }
  assert.match(html, /<form class="card login" id="setup" hidden novalidate>/);
  const ADMIN = read('js/admin.js');
  // No username: the shared owner password alone.
  assert.match(ADMIN, /body: JSON\.stringify\(username \? \{ username, password: \$\('password'\)\.value \} : \{ password: \$\('password'\)\.value \}\),/);
  assert.match(ADMIN, /\$\('me-pw'\)\.hidden = !\(access && access\.system && !access\.emergency\);/, 'not for the emergency login');
  assert.match(ADMIN, /\$\('emergency-bar'\)\.hidden = !\(access && access\.emergency\);/);
});

// ---------- Activity log ----------
test('activity: results from the HTTP status, Cairo time in the page\'s digits, CSV safe for spreadsheets', () => {
  assert.deepStrictEqual([200, 201, 204, 202, 400, 403, 409, 500, undefined].map((x) => R.resultOf(x)), ['ok', 'ok', 'ok', 'pending', 'refused', 'refused', 'refused', 'failed', 'failed']);
  // 202 from an approval made is "sent for approval"; a 202 without one (a backup being made) is done (QA #68).
  assert.strictEqual(R.resultOf(202, { approvalId: 'a1' }), 'pending');
  assert.strictEqual(R.resultOf(202, { status: 202 }), 'ok');
  // 25 Nov 2026 at 12:00 UTC is 14:00 in Cairo.
  assert.match(R.cairoTime('2026-11-25T12:00:00Z', 'en'), /25 Nov 2026.*14:00|25 Nov 2026.*2:00\s?pm/i);
  assert.match(R.cairoTime('2026-11-25T12:00:00Z', 'ar'), /٢٥/);
  assert.doesNotMatch(R.cairoTime('2026-11-25T12:00:00Z', 'ar'), /[0-9]/, 'Arabic digits on the Arabic page');
  assert.strictEqual(R.cairoTime('nonsense'), '');
  assert.strictEqual(R.cairoDay(new Date('2026-11-25T23:30:00Z')), '2026-11-26', 'the shop\'s day');
  assert.strictEqual(R.csvCell('plain'), 'plain');
  assert.strictEqual(R.csvCell('a,b'), '"a,b"');
  assert.strictEqual(R.csvCell('say "hi"'), '"say ""hi"""');
  assert.strictEqual(R.csvCell('=HYPERLINK("x")'), '"\'=HYPERLINK(""x"")"', 'never a formula');
  assert.strictEqual(R.csvCell('-5'), "'-5");
  assert.strictEqual(R.csvCell(null), '');
  const entries = [
    { id: 'a1', at: '2026-11-25T10:00:00Z', who: { id: 'u1', name: 'Hala هالة' }, roles: ['finance'], action: 'coupon.update', summary: { en: 'Coupon EID20: 20% → 25%', ar: 'كوبون EID20: ٢٠٪ ← ٢٥٪' }, method: 'PUT', path: '/api/admin/coupons/c1', status: 202, approvalId: 'ap1' },
    { id: 'a2', at: '2026-11-25T09:00:00Z', who: { id: 'owner', name: 'Owner' }, roles: ['owner'], action: 'login', summary: { en: 'Signed in', ar: 'دخل' }, method: 'POST', path: '/api/admin/login', status: 200, emergency: true },
  ];
  const rows = plain(R.activityRows(entries, { lang: 'en', result: (r) => `R:${r}`, role: (r) => `role:${r}` }));
  assert.strictEqual(rows.length, 3);
  assert.deepStrictEqual(rows[1].slice(1), ['2026-11-25T10:00:00Z', 'Hala هالة', 'role:finance', 'Coupon EID20: 20% → 25%', 'R:pending', '202', 'PUT', '/api/admin/coupons/c1', 'ap1', '']);
  assert.deepStrictEqual(rows[2].slice(5), ['R:ok', '200', 'POST', '/api/admin/login', '', 'yes']);
  const csv = R.toCsv(rows);
  assert.ok(csv.startsWith('﻿'), 'a byte-order mark: spreadsheets read the Arabic right');
  assert.strictEqual(csv.trim().split('\r\n').length, 3);
  const ar = R.activityRows(entries, { lang: 'ar' });
  assert.strictEqual(ar[1][4], 'كوبون EID20: ٢٠٪ ← ٢٥٪');
  assert.strictEqual(ar[2][10], 'نعم');
});

// ---------- Words ----------
test('the new words: both languages, the same placeholders, Egyptian Arabic, never "محل", no "·" by a number', () => {
  const { S } = page('ar');
  const src = read('js/i18n-admin-roles.js');
  const keys = [...src.matchAll(/^ {2}'([a-zA-Z.]+)':/gm)].map((m) => m[1]);
  assert.ok(keys.length > 120, String(keys.length));
  for (const k of keys) {
    const [en, ar] = plain(S[k]);
    assert.ok(en && ar, k);
    assert.deepStrictEqual((en.match(/\{\w+\}/g) || []).sort(), (ar.match(/\{\w+\}/g) || []).sort(), `${k}: same placeholders`);
    assert.doesNotMatch(ar, /محل|سيتم|يمكنك|لا يوجد|لا توجد|الآن|حاليًا|تعذر|جاري /, k);
    assert.doesNotMatch(ar, /[0-9٠-٩]\s*·|·\s*[0-9٠-٩]/, k);
    assert.doesNotMatch(en, /\w\(s\)/, k);
  }
  // The words the owner asked for.
  assert.deepStrictEqual(plain(S['ap.sent']), ['Sent to Management for approval: {summary}', 'اتبعت للإدارة للموافقة: {summary}']);
  assert.deepStrictEqual(plain(S['staff.tab']), ['Staff & roles', 'الفريق والصلاحيات']);
  assert.deepStrictEqual(plain(S['ap.tab']), ['Approvals', 'الموافقات']);
  assert.deepStrictEqual(plain(S['ap.mine']), ['My requests', 'طلباتي']);
  assert.deepStrictEqual(plain(S['act.tab']), ['Activity log', 'سجل النشاط']);
  assert.deepStrictEqual(plain(S['login.username']), ['Username', 'اسم المستخدم']);
  assert.strictEqual(S['me.emergency'][0], 'Management emergency login — every action is logged');
  assert.strictEqual(S['setup.done'][0], 'Done — sign in with your username {username}');
  for (const r of R.ROLES) assert.ok(S[`role.${r}`] && S[`role.${r}.help`], r);
  // Every role's description says what it can do (and Operations: no money).
  // (One short line under each tick box in Team and roles; the full words are on the role cards.)
  assert.deepStrictEqual(plain(S['role.operations.help']), ['Review, making and shipping; sees no money.', 'مراجعة وتنفيذ وشحن، من غير أي فلوس.']);
  assert.match(S['role.operations.never.money'][1], /ما بيشوفش أي فلوس: لا أسعار ولا مبالغ ولا أرباح/);
  assert.match(S['role.finance.help'][1], /تأكيد التحويلات/);
  assert.doesNotMatch(S['role.catalogue.help'][0], /Review/);
  // Only what really waits for an owner is said to (not printing houses or settings).
  for (const k of ['role.rule', 'ap.help']) assert.doesNotMatch(S[k][0], /printing houses or settings|houses and settings/, k);
});

// QA #21 (28 Nov): an expense of 0 read "Type 0 or more"; a too-large amount was refused in silence.
test('number boxes: a smallest amount under 1 says "above 0", and a largest amount is checked', () => {
  const { POD } = page('en');
  const ADMIN = read('js/admin.js');
  const numText = grab(ADMIN, / {2}const numText = [^\n]+\n/, 'numText', { POD });
  const numProblem = grab(ADMIN, / {2}function numProblem\(el\) \{[\s\S]*?\n {2}\}\n/, 'numProblem', { POD, t: POD.t, numText });
  const box = (value, min, max) => ({ value, dataset: { ...(min != null ? { min } : {}), ...(max != null ? { max } : {}) }, hasAttribute: () => false });
  assert.strictEqual(numProblem(box('0', '0.01', '10000000')), 'Type an amount above 0');
  assert.match(numProblem(box('99999999999', '0.01', '10000000')), /^Type 10,000,000 or less$/);
  assert.strictEqual(numProblem(box('25', '0.01', '10000000')), '');
  assert.strictEqual(numProblem(box('0', '1')), 'Type 1 or more');
  assert.match(read('admin.html'), /id="exp-amount" data-num data-min="0\.01" data-max="10000000"/);
  // The server's refusal is said, not only written in the small line next to the button.
  // (Accounts: js/admin-accounts.js since stage 3 of the redesign, #67. Sent for approval, the expense shows in the
  // list as waiting for Management and the form is free again; any other refusal is said out loud too.)
  assert.match(read('js/admin-accounts.js'), /\$\('exp-msg'\)\.textContent = err\.message;\n[\s\S]*?if \(H\.sentForApproval\(err\)\) \{[\s\S]*?return;\n\s+\}\n\s+H\.toast\(err\.message, 'error'\);/);
});

// QA #12 (28 Nov): an embroidery job in Review showed no stitch preview, stitch facts or DST until approved.
test('Review: an embroidery job shows its stitch facts, the stitch preview and the DST before the decision', () => {
  const { POD } = page('en');
  const ADMIN = read('js/admin.js');
  const ctx = { POD, esc: POD.esc, t: POD.t, SEP: () => ' · ', listed: (x) => x, hasStr: () => false, threadName: (c) => c.name };
  ctx.embFacts = grab(ADMIN, / {2}function embFacts\(item\) \{[\s\S]*?\n {2}\}\n/, 'embFacts', ctx);
  const rvEmbroidery = grab(ADMIN, / {2}function rvEmbroidery\(item\) \{[\s\S]*?\n {2}\}\n/, 'rvEmbroidery', ctx);
  const item = {
    emb: { stitches: 251, colors: [{ name: 'White', hex: '#ffffff', stitches: 251 }], widthMm: 100, heightMm: 55, warnings: ['soft'] },
    sides: [{ id: 'front', process: 'embroidery', printUrl: '/api/admin/files/d1/front' }],
  };
  const html = rvEmbroidery(item);
  assert.match(html, /data-download="\/api\/admin\/files\/d1\/front\?format=stitches"/);
  assert.match(html, /data-download="\/api\/admin\/files\/d1\/front\?format=dst"/);
  assert.match(html, /251/);
  assert.match(html, /⚠/, 'the "may lose detail" warning');
  assert.strictEqual(rvEmbroidery({ sides: [] }), '', 'nothing for a printed job');
  // It is drawn in the Review card, and an embroidery's artwork sits on the garment's colour.
  assert.match(ADMIN, /<dl class="rv-facts">[^\n]+\n\s+\$\{rvEmbroidery\(item\)\}/);
  assert.match(ADMIN, /rvArtwork\(s, item\.emb \|\| proof\.method === 'embroidery' \? color\.hex : ''\)/);
});
