'use strict';

// Admin → Approvals / My requests after the approved redesign (QA #67, stage 5): the screen's own files as the
// page loads them. No server, no browser: the wording file is read in a sandbox and the module as text.
// (The screen itself is driven in test/e2e/admin-approvals-s5.e2e.js.)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
const JS = read('js/admin-approvals.js');
const CSS = read('css/admin-approvals.css');
const HTML = read('admin.html');
const S = (() => {
  const window = { POD_STRINGS: {} };
  vm.runInNewContext(read('js/i18n-admin-approvals.js'), { window });
  return JSON.parse(JSON.stringify(window.POD_STRINGS)); // (plain arrays: the sandbox has its own Array)
})();

test('the page loads the screen’s wording before common.js and its styles after the shared ones', () => {
  const at = (s) => HTML.indexOf(s);
  assert.ok(at('<script src="/js/i18n-admin-approvals.js"></script>') > 0);
  assert.ok(at('<script src="/js/i18n-admin-approvals.js"></script>') < at('<script src="/js/common.js"></script>'));
  for (const f of ['admin-roles.css', 'admin-shell.css', 'admin-orders.css', 'admin-coupons-customers.css']) {
    assert.ok(at(`href="/css/${f}"`) > 0 && at('href="/css/admin-approvals.css"') > at(`href="/css/${f}"`), f);
  }
  // (The question's dialog is the dashboard's own: js/admin-coupons.js, there when a button is pressed.)
  assert.ok(at('<script src="/js/admin-coupons.js"></script>') > 0 && at('<script src="/js/admin-approvals.js"></script>') > 0);
  assert.match(HTML, /<section id="tab-approvals" hidden><\/section>/);
  assert.match(HTML, /id="ap-tab-label"/);
  assert.match(HTML, /id="ap-count"/);
});

test('every text the screen asks for is there in both languages', () => {
  // (A key ending in a dot is the start of one made below.)
  const direct = [...JS.matchAll(/'(apv\.[A-Za-z.]+)'/g)].map((m) => m[1]).filter((k) => !k.endsWith('.'));
  assert.ok(direct.length > 25, String(direct.length));
  // (Keys made from a state, a chip or an empty state.)
  const made = [
    ...['pending', 'approved', 'rejected', 'cancelled', 'failed'].map((s) => `apv.st.${s}`),
    ...['pending', 'done', 'all', 'team', 'returns', 'stock'].map((v) => `apv.f.${v}`),
    ...['pending', 'all', 'mine', 'filter'].flatMap((k) => [`apv.none.${k}`, `apv.none.${k}Sub`]),
    'apv.rejectText', 'apv.rejectTextNote', 'apv.lead', 'apv.leadMine',
  ];
  for (const k of new Set([...direct, ...made])) {
    assert.ok(Array.isArray(S[k]) && S[k].length === 2 && S[k][0].trim() && S[k][1].trim(), k);
    // (Two have no words of their own: the arrow between an old value and a new one, a state with its time.)
    if (!['apv.fromTo', 'apv.decidedAt'].includes(k)) assert.match(S[k][1], /\p{Script=Arabic}/u, `${k}: Arabic`);
  }
  // (Nothing left over in the file.)
  const used = new Set([...direct, ...made]);
  assert.deepStrictEqual(Object.keys(S).filter((k) => !used.has(k)), []);
  // (The shared words it borrows exist where it expects them.)
  const roles = (() => { const window = { POD_STRINGS: {} }; vm.runInNewContext(read('js/i18n-admin-roles.js'), { window }); return JSON.parse(JSON.stringify(window.POD_STRINGS)); })();
  for (const k of ['role.owner', 'role.finance', 'role.operations', 'role.catalogue']) assert.ok(roles[k], k);
  assert.deepStrictEqual(roles['role.owner'], ['Management', 'الإدارة']);
});

test('the wording keeps the house rules', () => {
  for (const [k, [en, ar]] of Object.entries(S)) {
    assert.doesNotMatch(ar, /محل|المتجر|صاحب الموقع/, k);
    assert.doesNotMatch(en, /\bowner\b|\bshop\b|\bstore\b/i, k);
    // (No raised dot on the Arabic page: next to a number it reads as a zero. English may keep it.)
    assert.doesNotMatch(ar, /[·—]/, k);
    assert.doesNotMatch(ar, /[0-9]/, `${k}: the page's digits`);
    assert.doesNotMatch(`${en} ${ar}`, /VAT|ضريبة|cash on delivery|الدفع عند الاستلام/i, k);
    // (The same placeholders in both languages.)
    const holes = (s) => (s.match(/\{[a-z]+\}/g) || []).sort().join();
    assert.strictEqual(holes(en), holes(ar), k);
  }
  assert.deepStrictEqual(S['apv.f.pending'], ['Waiting', 'مستنية']);
  assert.deepStrictEqual(S['apv.f.done'], ['Answered', 'اتردّ عليها']);
  assert.deepStrictEqual(S['apv.f.all'], ['All', 'الكل']);
  // (#284: Management's four chips and the page's parts, word for word as approved; no «({n})» on a chip.)
  assert.deepStrictEqual(S['apv.f.team'], ['Team requests', 'طلبات الفريق']);
  assert.deepStrictEqual(S['apv.f.returns'], ['Returns', 'مرتجعات']);
  assert.deepStrictEqual(S['apv.f.stock'], ['Warehouse', 'المخزن']);
  assert.deepStrictEqual(S['apv.h.team'], ['Team requests', 'طلبات الفريق']);
  assert.deepStrictEqual(S['apv.fyi'], ['For the record only ({n})', 'للعلم بس ({n})']);
  assert.deepStrictEqual(S['apv.decided'], ['Decided', 'اللي اتقرر']);
  assert.deepStrictEqual(S['apv.none.team'], ['No team requests waiting. Requests the team sends show here.', 'مفيش طلبات من الفريق مستنية. أي طلب من الفريق هيظهر هنا.']);
  assert.deepStrictEqual(S['apv.none.returns'], ['No returns waiting for your decision.', 'مفيش مرتجعات مستنية قرارك.']);
  assert.deepStrictEqual(S['apv.none.stock'], ['Nothing from the warehouse is waiting for you.', 'مفيش حاجة من المخزن مستنياك.']);
  assert.deepStrictEqual([S['apv.st.pending'][1], S['apv.st.approved'][1], S['apv.st.rejected'][1]], ['مستني', 'اتوافق عليه', 'اترفض']);
  assert.deepStrictEqual([S['apv.approve'][1], S['apv.reject'][1], S['apv.withdraw'][1]], ['وافق', 'ارفض', 'اسحب الطلب']);
  assert.deepStrictEqual(S['apv.withdraw'], ['Withdraw', 'اسحب الطلب'], '«الغي الطلب» read like cancelling an order');
});

test('the screen asks in the page, never in a browser box, and keeps what admin.js calls', () => {
  const code = JS.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  assert.doesNotMatch(code, /\b(confirm|prompt|alert)\s*\(/);
  assert.match(code, /AdminCoupons\.ask\(/);
  // (Refusing and withdrawing ask first; approving does not.)
  assert.match(code, /if \(what === 'approve'\) return true;/);
  assert.match(code, /if \(!\(await sure\(a, what\)\)\) return;/);
  // The note is one line.
  assert.doesNotMatch(code, /<textarea/);
  assert.match(code, /<input type="text" id="ap-note-\$\{id\}" data-ap-note="\$\{id\}" maxlength="500"/);
  // The same server calls as before.
  assert.match(code, /`\/api\/admin\/approvals\?status=\$\{status\}`/);
  assert.match(code, /`\/api\/admin\/approvals\/\$\{encodeURIComponent\(id\)\}`, \{ method: 'DELETE' \}/);
  assert.match(code, /`\/api\/admin\/approvals\/\$\{encodeURIComponent\(id\)\}\/\$\{what\}`, \{ method: 'POST'/);
  // What admin.js calls: init({ api, access, counted }), show({ auto }), onLang(), reset().
  for (const name of ['init(c)', 'async show({ auto = false } = {})', 'onLang()', 'reset()']) assert.ok(code.includes(name), name);
  assert.match(code, /cfg\.counted\(waitingCount\(\)\)/);
  const admin = read('js/admin.js');
  assert.match(admin, /AdminApprovals\.init\(\{/);
  assert.match(admin, /AdminApprovals\.show\(\{ auto \}\)/);
  assert.match(admin, /AdminApprovals\.onLang\(\)/);
});

test('Management’s page (#284): one chip row on top, the team’s requests oldest first, then returns, the warehouse, two folds', () => {
  const code = JS.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  // The four chips, «الكل» first and pressed on opening; they show and hide the page's parts, nothing is asked again.
  assert.match(code, /const GROUPS = \['all', 'team', 'returns', 'stock'\];/);
  assert.match(code, /group: 'all',/);
  assert.match(code, /data-ap-group="\$\{g\}"/);
  // The order on the page: chips, the team's requests, «مفيش حاجة مستنية موافقتك», then the warehouse's three boxes
  // (returns, the warehouse block, «للعلم بس» folded), and «اللي اتقرر» folded at the very bottom.
  const owner = code.slice(code.indexOf('function ownerHtml()'), code.indexOf('function sync()'));
  const inOrder = (part, list) => {
    const at = list.map((s) => { const i = part.indexOf(s); assert.ok(i >= 0, s); return i; });
    assert.deepStrictEqual(at, [...at].sort((a, b) => a - b), list.join(' < '));
  };
  const page = owner.slice(owner.indexOf('return `'));
  inOrder(page, ['apv.lead', 'groupChipsHtml()', 'data-apv-sec="team"', 'data-ap-empty="pending"', '${wh}', 'data-apv-fold="done"']);
  inOrder(owner.slice(owner.indexOf('const wh ='), owner.indexOf('return `')), ['id="apv-wh"', 'id="apv-wh-r"', 'id="apv-wh-s"', 'data-apv-fold="fyi"', 'id="apv-wh-c"']);
  // The warehouse's cards are drawn apart: returns, the ones waiting, the ones booked to their printer or workshop.
  assert.match(code, /\['apv-wh-r', \{ kinds: \['returns'\], head: false \}\]/);
  assert.match(code, /\['apv-wh-s', \{ kinds: \['counts', 'gaps', 'transfers', 'waste'\] \}\]/);
  assert.match(code, /\['apv-wh-c', \{ kinds: \['charged'\], head: false \}\]/);
  assert.match(code, /draw\(b, host, \{ where: 'approvals', \.\.\.opts \}\)/);
  // Oldest first on Management's page; the others' list keeps waiting first, newest first.
  assert.match(code, /return list\.sort\(owner\(\) \? oldest : order\);/);
  // Management asks for what waits; the decided ones only when «اللي اتقرر» is opened.
  assert.match(code, /S\.list = await fetchList\(owner\(\) \? 'pending' : 'all'\);/);
  assert.match(code, /S\.done = await fetchList\('all'\);/);
  // No «مستني» on Management's cards; other states keep their tag.
  assert.match(code, /const tag = owner\(\) && st === 'pending' \? '' :/);
  // «الكل» is the badge: the team's open requests + the warehouse's cards that wait.
  assert.match(code, /all: team == null \? null : team \+ \(wh \|\| 0\)/);
  assert.match(code, /const waitingCount = \(\) => all\(\)\.filter\(open\)\.length \+ whWaiting\(\);/);
  // The folds: the shell's, closed unless opened, with the arrow after the title.
  assert.match(CSS, /\.apv-fold > summary::after \{ content: "▾";/);
  assert.match(CSS, /\.apv-fold\[open\] > summary::after \{ content: "▴"; \}/);
});

test('the styles are the screen’s own and leave the old Team styles alone', () => {
  const rules = [...CSS.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(^|[\s,{}>+~(])\.([a-zA-Z][\w-]*)/g)].map((m) => m[2]);
  const foreign = [...new Set(rules)].filter((c) => !/^apv-/.test(c) && !['na-tag', 'na-note', 'btn', 'big'].includes(c));
  assert.deepStrictEqual(foreign, []);
  // (The note box and the two answers are finger-size on every screen.)
  assert.match(CSS, /\.apv-decide input \{[^}]*min-height: 44px/);
  assert.match(CSS, /\.apv-decide \.btn \{[^}]*min-height: 44px/);
  assert.match(CSS, /@media \(max-width: 999px\) \{[\s\S]*\.apv-acts \.btn \{ min-height: 44px; \}/);
});
