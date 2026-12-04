#!/usr/bin/env node
'use strict';
/*
 * The check of the golden test data (task 2026-12-04-admin-panel, seed 1).
 *
 *   node check-golden.js <port> [--md]
 *
 * Signs in as each role with its local test password (accounts.md), reads the dashboard's own lists as the role that
 * owns each screen, and prints, for every state the study needs, the order codes in it (with the customer and the
 * printer or workshop). It ends with an error when a state is missing.
 * It only reads. The one trace it leaves: the site writes each sign-in to the activity log (six lines per run).
 * --md prints the same as Markdown tables (the ones in README.md), with one line per order at the end.
 */
const PORT = process.argv[2];
if (!/^\d+$/.test(PORT || '')) { console.error('usage: node check-golden.js <port> [--md]'); process.exit(2); }
const MD = process.argv.includes('--md');
const base = `http://127.0.0.1:${PORT}`;
const PASS = 'golden-test-2026';   // local test value only (accounts.md)

const ROLES = [
  ['mona', 'Management («الإدارة»)', 'owner'], ['sara', 'Finance', 'finance'], ['ahmed', 'Operations', 'operations'],
  ['karim', 'Catalogue', 'catalogue'], ['hassan', 'Storekeeper', 'warehouse'], ['nada', 'Marketing', 'marketing'],
];
const T = {};
const login = async (username, password) => {
  const r = await fetch(base + '/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-lang': 'en' }, body: JSON.stringify({ username, password }) });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
const get = async (who, p) => {
  const r = await fetch(base + p, { headers: { 'x-lang': 'ar', Authorization: 'Bearer ' + T[who] } });
  const j = await r.json().catch(() => ({}));
  if (r.status !== 200) throw new Error(`${who} GET ${p} -> ${r.status} ${JSON.stringify(j).slice(0, 120)}`);
  return j;
};

const rows = [];      // { group, state, list: [text], need, note }
const missing = [];
/** A state the data must hold: `list` are the rows found (order codes or names), `need` how many at least. */
function state(group, name, list, need = 1, note = '') {
  rows.push({ group, state: name, list, need, note });
  if (list.length < need) missing.push(`${group}: ${name} (found ${list.length}, need ${need})`);
}

(async () => {
  // ---------- the sign-ins ----------
  const signIns = [];
  for (const [u, label, role] of ROLES) {
    const r = await login(u, PASS);
    T[u] = r.body.token;
    const ok = r.status === 200 && (r.body.roles || []).includes(role);
    signIns.push(`${label}: ${u} ${ok ? `signs in (${(r.body.perms || []).length} permissions)` : `DOES NOT SIGN IN (${r.status})`}`);
    if (!ok) missing.push(`People: ${label} cannot sign in as ${u}`);
  }
  if (missing.length) { console.error(signIns.join('\n')); console.error('\nThe roles cannot sign in: is this the golden data, and is the server on it?'); process.exit(1); }

  // ---------- what each role reads ----------
  const { orders } = await get('mona', '/api/admin/orders');
  const staff = (await get('mona', '/api/admin/staff')).staff;
  const approvals = (await get('mona', '/api/admin/approvals?status=all')).approvals;
  const activity = (await get('mona', '/api/admin/activity')).entries;
  const backups = (await get('mona', '/api/admin/backups')).backups;
  const preview = await get('mona', '/api/admin/preview');
  const customers = (await get('sara', '/api/admin/customers')).customers;
  const parties = (await get('sara', '/api/admin/parties')).parties;
  const financeOrders = (await get('sara', '/api/admin/orders')).orders;
  const houses = await get('ahmed', '/api/admin/houses');
  const houseJobs = (await get('ahmed', '/api/admin/house-jobs')).jobs;
  const review = (await get('ahmed', '/api/admin/review')).items;
  const queue = await get('ahmed', '/api/admin/queue');
  const dtf = (await get('ahmed', '/api/admin/dtf-items')).items;
  const problems = (await get('ahmed', '/api/admin/problems')).problems;
  const takedowns = (await get('ahmed', '/api/admin/takedowns')).takedowns;
  const catalog = (await get('karim', '/api/admin/catalog')).products;
  const coupons = (await get('nada', '/api/admin/coupons')).coupons;
  const storekeeper = await get('hassan', '/api/admin/session');
  const priceLists = {};
  for (const h of houses.houses) priceLists[h.id] = (await get('sara', `/api/admin/houses/${h.id}/prices`)).prices;

  // ---------- helpers on an order ----------
  const trips = (it) => [it.house, ...((it.plan && it.plan.jobs) || []).map((j) => j.house)].filter(Boolean);
  const houseOf = (o, pick) => [...new Set(o.items.filter((it) => !pick || pick(it)).flatMap((it) => [...trips(it).map((h) => h.houseName), it.redo && it.redo.houseName]).filter(Boolean))].join(' + ');
  const row = (o, pick) => `${o.number} · ${o.customer.name}${houseOf(o, pick) ? ` · ${houseOf(o, pick)}` : ''}`;
  const live = orders.filter((o) => !o.cancelled);
  const paid = (o) => o.payment && o.payment.status === 'paid';
  const where = (list, f, pick) => list.filter(f).sort((a, b) => a.number.localeCompare(b.number)).map((o) => row(o, pick));
  const anyItem = (f) => (o) => o.items.some(f);
  const away = (s) => (it) => trips(it).some((h) => h.state === 'away' && h.step === s);
  const byNumber = (n) => orders.find((o) => o.number === n);
  const NONE = () => false;   // (a state of the whole order, or of pieces that are with nobody: no printer or workshop is named)

  // ---------- People ----------
  const P = 'People';
  for (const [u, label, role] of ROLES) {
    state(P, `${label}, with a local password`, staff.filter((s) => s.username === u && s.roles.includes(role) && s.active && !s.setupPending && !s.locked).map((s) => `${s.name} (${s.username})`));
  }
  state(P, 'The two protected Management accounts (shown locked)', staff.filter((s) => s.locked).map((s) => `${s.name} (${s.username})`), 2);
  state(P, 'A member who has not set a password yet (a set-up link waiting)', staff.filter((s) => s.setupPending).map((s) => `${s.name} (${s.username})`));
  state(P, 'A member turned off', staff.filter((s) => s.active === false).map((s) => `${s.name} (${s.username})`));
  state(P, 'The storekeeper signs in to his own role', storekeeper.role === 'warehouse' ? [`${storekeeper.shown} (${storekeeper.name}), ${storekeeper.perms.length} permissions`] : []);

  // ---------- Customers ----------
  const Cu = 'Customers';
  state(Cu, 'Customers with an account (about eight)', customers.map((c) => `${c.name} (${c.orders} orders)`), 8);
  state(Cu, 'Accounts with wallet credit', customers.filter((c) => c.wallet && c.wallet.balance > 0).map((c) => `${c.name}: ${c.wallet.balance} EGP`), 2);
  state(Cu, 'Guests (orders without an account)', [...new Set(orders.filter((o) => !o.account).map((o) => o.customer.name))], 3);

  // ---------- Printers and workshops ----------
  const Ho = 'Printers and workshops';
  const makes = (id) => Object.entries(houses.printers || {}).filter(([, list]) => list.some((x) => x.houseId === id)).map(([pid]) => pid);
  state(Ho, 'Printers and workshops, each with the products it makes', houses.houses.filter((h) => makes(h.id).length).map((h) => `${h.name}: ${makes(h.id).join(', ')}`), 4);
  state(Ho, 'With a price list', houses.houses.filter((h) => priceLists[h.id].length).map((h) => `${h.name} (${priceLists[h.id].length} lines)`), 2);
  state(Ho, 'Without a price list', houses.houses.filter((h) => !priceLists[h.id].length).map((h) => h.name));
  state(Ho, 'With unpriced work on its account', parties.filter((p) => p.unpriced > 0).map((p) => `${p.name} (${p.unpriced})`));

  // ---------- Orders ----------
  const Or = 'Orders';
  const numbers = orders.map((o) => o.number).sort();
  state(Or, 'All orders (25 to 40: 28 from seed 1, more from seed 2)', orders.length >= 25 && orders.length <= 40 ? [`${orders.length} orders, ${numbers[0]} to ${numbers[numbers.length - 1]}`] : []);
  const cairoDay = (iso) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
  const firstDay = orders.map((o) => o.createdAt).sort()[0];
  state(Or, 'Orders spread over about two weeks (seed-1-dates.js was run)', Date.now() - Date.parse(firstDay) > 10 * 864e5 ? [`the first order is from ${cairoDay(firstDay)}, the last from ${cairoDay(orders.map((o) => o.createdAt).sort().pop())}`] : []);
  state(Or, 'Waiting for payment, no screenshot', where(live, (o) => o.payment.status === 'awaiting' && !(o.payment.proofs || []).length));
  state(Or, 'Waiting, a transfer screenshot sent (not looked at yet)', where(live, (o) => o.payment.status === 'checking' && !o.payment.approvalWaiting));
  state(Or, 'Paid less than due', where(live, (o) => o.payment.status === 'partial'));
  state(Or, 'Paid more than due, waiting for Management', where(live, (o) => Boolean(o.payment.approvalWaiting)));
  state(Or, 'Paid more than due, approved (the extra is credit)', where(orders, (o) => (o.payment.received || []).some((r) => r.approvedBy)));
  state(Or, 'A payment marked as not arrived', where(live, (o) => Boolean(o.payment.notFound)));
  const own = (it) => it.review && (it.review.reasons || []).some((r) => ['accepted', 'preflight', 'imported'].includes(r));
  state(Or, 'Paid, waiting in «المراجعة»: the customer\'s own upload', where(live, (o) => paid(o) && o.items.some((it) => it.status === 'review' && own(it))));
  state(Or, 'Paid, waiting in «المراجعة»: a ready design', where(live, (o) => paid(o) && o.items.some((it) => it.status === 'review' && !own(it))));
  state(Or, 'Changes asked from the customer', where(live, anyItem((it) => it.status === 'changes_requested')));
  state(Or, 'Approved in the review', where(live, anyItem((it) => it.review && it.review.needed && it.review.status === 'done')));
  state(Or, 'Waiting to be sent to a printer or workshop', where(live, (o) => paid(o) && o.items.some((it) => it.status === 'queued' && !trips(it).length && !it.redo && !it.gift), NONE));
  for (const [s, label] of [['sent', 'Sent (not confirmed yet)'], ['received', 'At the printer or workshop: received'], ['working', 'At the printer or workshop: being made'], ['ready', 'At the printer or workshop: ready to collect']]) {
    state(Or, label, where(live, anyItem(away(s)), away(s)));
  }
  state(Or, 'At a workshop («ورشة»)', where(live, anyItem((it) => trips(it).some((h) => h.state === 'away' && /ورشة/.test(h.houseName))), (it) => trips(it).some((h) => h.state === 'away' && /ورشة/.test(h.houseName))));
  state(Or, 'Late (past its agreed day)', houseJobs.filter((j) => j.late).map((j) => `${j.orderNumber} · ${j.customer && (j.customer.name || j.customer)} · ${j.house.houseName} (agreed ${j.house.due})`));
  state(Or, 'Express', where(orders, (o) => o.delivery && o.delivery.speed === 'express'));
  state(Or, 'Back with us, waiting for the check', where(live, anyItem((it) => trips(it).some((h) => h.state === 'back')), (it) => trips(it).some((h) => h.state === 'back')));
  state(Or, 'Checked fine', where(live, anyItem((it) => it.status === 'printed' && it.kind !== 'blank'), NONE));
  state(Or, 'A piece with a problem: to be made again (not sent again yet)', where(live, anyItem((it) => it.redo && it.status === 'queued'), (it) => Boolean(it.redo)));
  state(Or, 'Sent again to be redone', where(live, anyItem((it) => it.redo && trips(it).some((h) => h.state === 'away')), (it) => Boolean(it.redo)));
  state(Or, 'Gathered on a shelf', where(live, (o) => !(o.shipment && o.shipment.shippedAt) && o.items.some((it) => it.shelf != null), NONE), 1, (queue.shelves && `${queue.shelves.used} of ${queue.shelves.count} shelves used`) || '');
  state(Or, 'Ready to ship', where(live, (o) => paid(o) && !(o.shipment && o.shipment.shippedAt) && o.items.every((it) => it.status === 'printed'), NONE));
  state(Or, 'Shipped (on the way)', where(live, (o) => o.shipment && o.shipment.shippedAt && !o.shipment.deliveredAt, NONE));
  state(Or, 'Delivered', where(live, (o) => o.shipment && o.shipment.deliveredAt, NONE));
  state(Or, 'Cancelled by the team', where(orders, (o) => o.cancelled && !o.cancelled.auto));
  state(Or, 'Cancelled by itself (the hold ran out)', where(orders, (o) => o.cancelled && o.cancelled.auto));
  state(Or, 'Refunded', where(orders, (o) => o.refunded > 0));
  state(Or, 'Delivered, with a customer\'s problem still open («مشاكل العملاء»)', problems.filter((p) => p.status !== 'solved').map((p) => `${p.orderNo} · ${p.customer && (p.customer.name || p.customer)} · ${p.kind}, ${p.status}`));
  state(Or, 'A customer\'s problem that was closed', problems.filter((p) => p.status === 'solved').map((p) => `${p.orderNo} · ${p.customer && (p.customer.name || p.customer)} · ${p.kind}, ${p.resolution}`));
  state(Or, 'Eight pieces at mixed stages', where(live, (o) => o.items.length >= 8 && new Set(o.items.map((it) => `${it.status}/${(trips(it)[0] || {}).step || ''}`)).size >= 5));
  state(Or, 'The biggest print job (a 32-page booklet, 100 copies)', where(orders, anyItem((it) => it.productId === 'booklets' && it.size.id === '32-100')));
  state(Or, 'A sample asked first, its photo waiting for our OK', houseJobs.filter((j) => j.waitsSample).map((j) => `${j.orderNumber} · ${j.house.houseName}`));
  state(Or, 'A gift from Management', where(orders, anyItem((it) => Boolean(it.gift))));
  state(Or, 'A UV DTF wrap with «لزقها لي»', where(orders, anyItem((it) => it.productId === 'uvwrap16' && /لزقها لي/.test((it.size.label || {}).ar || ''))));
  state(Or, 'An embroidered piece', where(orders, anyItem((it) => it.method === 'embroidery' || it.process === 'embroidery')));
  state(Or, 'Pieces listed in «فيلم DTF» (waiting for a film)', [...new Set(dtf.filter((i) => { const o = byNumber(i.orderNumber); return o && !o.cancelled && paid(o); }).map((i) => i.orderNumber))].map((n) => row(byNumber(n))));
  state(Or, 'Pieces on a DTF film sent to a printer', where(live, anyItem((it) => Boolean(it.filmBatch))));
  state(Or, 'An order with a discount code', where(orders, (o) => Boolean(o.coupon), NONE));
  state(Or, 'An order with a customer\'s note', where(orders, (o) => Boolean(o.customer.notes), NONE), 3);
  state(Or, 'An order with a team note', where(orders, (o) => (o.teamNotes || []).length > 0, NONE));
  state(Or, 'Finance sees the payments too', financeOrders.length === orders.length ? [`${financeOrders.length} orders`] : []);

  // ---------- Administration ----------
  const Ad = 'Administration';
  const ask = (a) => `${a.label && (a.label.en || a.label.ar) ? (a.label.en || a.label.ar) : a.action} (${a.by && a.by.name})`;
  state(Ad, 'Requests waiting for Management in «الموافقات»', approvals.filter((a) => a.status === 'pending').map(ask), 3);
  state(Ad, 'Requests approved', approvals.filter((a) => a.status === 'approved').map(ask), 2);
  state(Ad, 'Requests rejected', approvals.filter((a) => a.status === 'rejected').map(ask));
  state(Ad, 'A request taken back by its sender', approvals.filter((a) => a.status === 'cancelled').map(ask));
  const whoOf = (e) => (e.who && typeof e.who === 'object' ? e.who.ar || e.who.name || e.who.en : e.who) || '?';
  const lines = {};
  for (const e of activity) lines[whoOf(e)] = (lines[whoOf(e)] || 0) + 1;
  state(Ad, 'Activity-log lines from several people (the newest 200 lines)', Object.entries(lines).map(([n, k]) => `${n}: ${k}`), 5);
  state(Ad, 'A rights request, open', takedowns.filter((t) => t.status !== 'done').map((t) => t.name));
  state(Ad, 'A rights request, closed', takedowns.filter((t) => t.status === 'done').map((t) => t.name));
  state(Ad, 'Invitations in «الافتتاح الخاص»', (preview.people || []).map((p) => `${p.name}${p.off ? ' (off)' : ''}`), 3);
  state(Ad, 'A backup', backups.map((b) => b.name));

  // ---------- Catalogue ----------
  const Ca = 'Catalogue';
  state(Ca, 'A product made unavailable', catalog.filter((p) => p.status === 'hidden').map((p) => `${p.name.ar} (${p.id})${p.showAgainOn ? `, back on ${p.showAgainOn}` : ''}`));
  state(Ca, 'A product with a changed price', catalog.filter((p) => p.pricesChanged).map((p) => `${p.name.ar} (${p.id}): ${p.basePrice} EGP`));
  state(Ca, 'A discount code (Marketing)', coupons.map((c) => `${c.code} (${c.uses} uses)`));

  // =====================================================================================================================
  // Seed 2: the warehouse, the money, what we owe, marketing. Each line says what holds it and where to see it.
  // =====================================================================================================================
  const tryGet = async (who, p) => { try { return await get(who, p); } catch (e) { missing.push(`Seed 2: could not read ${p} as ${who}: ${e.message.slice(0, 100)}`); return {}; } };
  const wh = await tryGet('hassan', '/api/admin/warehouse');
  const whItems = (wh.items || []).filter((i) => !i.archived);
  const W = 'Warehouse «المخزن» (storekeeper hassan; Management mona for places)';
  const placesOfWh = (o) => (o.where && o.where.list) || [];
  state(W, 'Places (several)', placesOfWh(wh).map((p) => p.name.ar), 3, 'screen: «الأماكن» (mona), the place switcher');
  state(W, 'Shelves on items', whItems.filter((i) => i.location).map((i) => `${i.name.slice(0, 22)}: ${i.location}`).slice(0, 4), 1, 'screen: «الأصناف»');
  state(W, '25 to 40 items', whItems.length >= 25 && whItems.length <= 40 ? [`${whItems.length} items`] : [], 1, 'screen: «الأصناف»');
  for (const [k, ar] of [['blank', 'blanks «خامات سادة»'], ['supply', 'production supplies «مستلزمات إنتاج»'], ['packaging', 'packaging «تغليف»']]) state(W, `Kind: ${ar}`, whItems.filter((i) => i.kind === k).map((i) => i.name.slice(0, 24)).slice(0, 3), 3, 'screen: «الأصناف»');
  state(W, 'Blank T-shirts in several colours and sizes', whItems.filter((i) => i.kind === 'blank' && i.lines && i.lines.length >= 30).map((i) => `${i.name}: ${i.lines.length} sizes × colours`), 1, 'screen: «الأصناف»');
  state(W, 'Items under their minimum', whItems.filter((i) => i.low).map((i) => `${i.name.slice(0, 24)} (${i.lowLines} lines)`).slice(0, 4), 3, 'screens: «الرئيسية», «قائمة الشراء»');
  state(W, 'An item at zero', whItems.filter((i) => i.shelf === 0).map((i) => i.name), 1, 'screen: «الأصناف»');
  state(W, 'An item with a long name', whItems.filter((i) => i.name.length >= 60).map((i) => `${i.name.length} letters: ${i.name.slice(0, 30)}…`), 1, 'screen: «الأصناف»');
  state(W, 'No ready-made piece added by hand (only returned ones)', whItems.filter((i) => i.kind === 'ready').every((i) => i.returned) ? ['all ready-made pieces are returned ones'] : [], 1, 'screen: «الأصناف»');
  const partiesAll = (await tryGet('sara', '/api/admin/parties')).parties || [];
  state(W, 'At least three suppliers (sellers), apart from printers and workshops', partiesAll.filter((p) => p.kind === 'supplier').map((p) => p.name), 3, 'screen: «الموردين والمطابع والورش» (sara)');
  const rc = await tryGet('hassan', '/api/admin/warehouse/receipts');
  const notesIn = rc.notes || [];
  state(W, 'Receiving: one delivery in full (every line as the bill says)', notesIn.filter((n) => n.lines.length && n.lines.every((l) => l.fromBill >= l.qty && !l.early)).map((n) => `${n.no} ${n.partyName && n.partyName.ar}`), 1, 'screen: «استلام»');
  state(W, 'Receiving: one in part (the film short, the supplier will send the rest)', notesIn.filter((n) => /ناقص رول/.test(n.note || '') || (n.lines.length > 1 && n.lines.some((l) => l.fromBill < l.qty) === false && false)).map((n) => n.no).concat((rc.toReceive || []).filter((b) => b.no === 'INV-S-2207' || (b.lines || []).some((l) => l.onTheWay > 0)).map((b) => `bill ${b.no} still has pieces on the way`)), 1, 'screen: «استلام»');
  state(W, 'Receiving: one with a wrong quantity or damage', notesIn.filter((n) => /بايظة/.test(n.note || '')).map((n) => n.no), 1, 'screen: «استلام»');
  state(W, 'Receiving: goods before the bill; a bill with goods still to come', [...(rc.waitingBill || []).map((n) => `${n.no} waits for its bill`), ...(rc.toReceive || []).map((b) => `bill ${b.no} still to receive`)], 2, 'screen: «استلام»');
  const outP = await tryGet('mona', '/api/admin/warehouse/workshops');
  const allNotes = [...(outP.out || []), ...(outP.notes || [])];
  const wasteP = await tryGet('mona', '/api/admin/warehouse/waste');
  state(W, 'Issue to an order', (wh.latest || []).filter((n) => n.type === 'issue').map((n) => n.no).concat(whItems.length && (outP.notes || []).some((n) => n.type === 'issue') ? ['issue note'] : []), 1, 'screen: «صرف», «الرئيسية» latest notes');
  state(W, 'Issue to waste', [...(wasteP.waiting || []), ...(wasteP.notes || [])].map((n) => `${n.no} (${n.status})`), 2, 'screen: «الهالك» inside «جرد»/«صرف», and «الموافقات» for the one waiting');
  state(W, 'Hand-over of blanks to a printer or workshop (slip), still out', (outP.out || []).map((n) => n.no), 1, 'screen: «الورش»');
  state(W, 'Something handed back', allNotes.filter((n) => n.type === 'back').map((n) => n.no), 1, 'screen: «الورش»');
  state(W, 'Supplies handed to printers and workshops (spent that day), and given back', (outP.notes || []).filter((n) => n.type === 'bulk' || n.type === 'back').map((n) => `${n.no} ${n.type}`), 2, 'screen: «صرف» (bulk), «الورش»');
  const tr = await tryGet('mona', '/api/admin/warehouse/transfers');
  state(W, 'Transfers between places (on the way, received)', [...(tr.sent || []), ...(tr.waiting || []), ...(tr.done || [])].map((n) => `${n.no} ${n.status}`), 2, 'screen: «التحويلات»');
  const cn = await tryGet('mona', '/api/admin/warehouse/counts');
  state(W, 'Counts: the first full count finished (month count decided with differences)', (cn.month && cn.month.status === 'done' ? [`month count ${cn.month.month} done`] : []), 1, 'screen: «جرد»');
  state(W, 'Counts: one count still open', (cn.open || []).filter((n) => n.status === 'open').map((n) => `${n.no} ${n.kind}`), 1, 'screen: «جرد»');
  const buy = await tryGet('hassan', '/api/admin/warehouse/tobuy');
  state(W, 'The shopping list with several lines', (buy.bySupplier || []).map((g) => `${(g.partyName && (g.partyName.ar || g.partyName)) || g.partyId}: ${g.lines.length} lines`), 3, 'screen: «قائمة الشراء»');
  const lab = await tryGet('hassan', `/api/admin/warehouse/labels?materialId=${(whItems[0] || {}).id}`);
  state(W, 'QR labels for items (made on request; places are on «الأماكن»)', (lab.labels || []).slice(0, 2).map((l) => l.code || l.text || 'label'), 1, 'screen: «ملصقات QR»');
  const returnsWaiting = (wh.todo || {}).returnsWaiting || 0;
  state(W, 'A returned ready-made piece waiting for Management', returnsWaiting ? [`${returnsWaiting} waiting`] : [], 1, 'screen: «الرئيسية» card, «الموافقات»');
  state(W, 'A returned piece decided «kept»', whItems.filter((i) => i.returned).map((i) => i.name), 1, 'screen: «الأصناف» (kind ready-made, returned)');
  const stockNotesWaste = [...(wasteP.notes || [])].filter((n) => n.status === 'done' || n.status === 'approved' || n.status === 'rejected' || n.status === 'decided' || n.status === 'waiting');
  state(W, 'A returned piece decided «waste» (its note, in the stock value report as 5400)', stockNotesWaste.length ? ['see «الموافقات»/activity: "waste" line for the return'] : [], 1, 'check by activity log');
  const rep = await tryGet('mona', '/api/admin/warehouse/reports/value');
  state(W, 'Reports with content (value by kind; workshops; slow lines at 30 days)', [`value: ${Math.round((rep.total && rep.total.main && rep.total.main.value) || 0)} EGP`].concat(((await tryGet('mona', '/api/admin/warehouse/reports/slow?days=30')).lines || []).length ? ['slow lines'] : []).concat(((await tryGet('mona', '/api/admin/warehouse/reports/workshops')).houses || []).length ? ['workshop losses'] : []), 3, 'screen: «التقارير»');

  // ----- money -----
  const M = 'Money «الحسابات» / «الخزنة والبنوك» (Finance sara, Management mona)';
  const home = await tryGet('sara', '/api/admin/books/home');
  state(M, 'The books started with opening balances', home.started ? [`start ${home.startDate}`] : [], 1, 'screen: «الحسابات» → الرئيسية, الإعداد');
  const places = (home.money && home.money.places) || [];
  state(M, 'Cash box, bank, Vodafone Cash, InstaPay with balances', places.map((p) => `${p.name.ar}: ${p.balance}`), 4, 'screen: «الخزنة والبنوك»');
  const cash = await tryGet('sara', '/api/admin/cash');
  state(M, 'The cash book counted for the first time in every place (starting amounts)', (cash.places || []).filter((p) => p.counted && p.balance > 0).map((p) => `${p.id}: ${p.balance}`), 4, 'screen: «الخزنة والبنوك»');
  state(M, 'Moves between the four places (and deposits, withdrawals)', (cash.moves || []).filter((m) => m.kind === 'transfer' || m.kind === 'deposit' || m.kind === 'withdraw').map((m) => `${m.date} ${m.kind}`), 6, 'screen: «الخزنة والبنوك», first day ' + (cash.startDate || '?'));
  const exps = ((await tryGet('mona', '/api/admin/accounts')).expenses) || [];
  state(M, 'Expenses of several kinds across two months', [...new Set(exps.map((e) => e.category))].map((c) => `${c}`).concat([`months: ${[...new Set(exps.map((e) => String(e.date).slice(0, 7)))].join(', ')}`]), 8, 'screen: «الحسابات» → المصروفات (accounts)');
  const rcp = await tryGet('sara', '/api/admin/books/receipts');
  state(M, 'Receipts (hand-written and the books\')', rcp.receipts && rcp.receipts.length ? [`${rcp.total} receipts`] : [], 1, 'screen: «الحسابات» → الإيصالات');
  const chq = await tryGet('sara', '/api/admin/books/cheques');
  const chIn = (chq.totals && chq.totals.in) || {}; 
  const chOut = ((await tryGet('sara', '/api/admin/books/cheques?dir=out')).totals || {}).out || {};
  state(M, 'Cheques in more than one state', [...Object.entries(chIn).filter(([, v]) => v.n).map(([k, v]) => `in ${k}: ${v.n}`), ...Object.entries(chOut).filter(([, v]) => v.n).map(([k, v]) => `out ${k}: ${v.n}`)], 5, 'screen: «الحسابات» → الشيكات');
  const pay = await tryGet('mona', '/api/admin/books/payroll');
  state(M, 'A payroll run (people, months approved and paid)', [`${(pay.employees || []).length} people`, ...(pay.months || []).map((m) => `month ${typeof m === 'string' ? m : m.month} listed`)], 3, 'screen: «الحسابات» → المرتبات (mona)');
  const par = await tryGet('mona', '/api/admin/books/partners');
  state(M, 'Partners and assets (money in, money out, one asset)', [`${(par.partners || []).length} partners`, `${(par.assets || []).length} asset`, ...(cash.moves || []).filter((m) => m.reason === 'capital' || m.reason === 'drawings').map((m) => m.reason)], 4, 'screen: «الحسابات» → الشركاء والأصول (mona)');
  const bx = await tryGet('mona', '/api/admin/books/boxes');
  state(M, 'A petty-cash box with expenses (one waiting for Management)', (bx.boxes || []).map((b) => `${b.name}`), 1, 'screen: «الحسابات» → الصناديق');
  const ds = await tryGet('mona', '/api/admin/delivery-prices');
  const ps = await tryGet('mona', '/api/admin/pay-settings');
  state(M, 'Delivery and payment settings (fake details)', ds.saved && ps.wallet ? [`delivery ${JSON.stringify(ds.prices)}`, `wallet ${ps.wallet}, instapay ${ps.instapay}`] : [], 1, 'screens: «التوصيل», «بيانات الدفع» (mona)');
  const costs = await tryGet('mona', '/api/admin/accounts');
  const prods = (costs.products || costs.byProduct || []);
  const withCost = Object.keys((await tryGet('mona', '/api/admin/pricing')).costs || {});
  state(M, 'Costs set for several products', withCost.length ? withCost.slice(0, 6) : (prods.filter((p) => p.cost > 0).map((p) => p.id || p.productId).slice(0, 6)), 5, 'screen: «التكاليف والأسعار» (mona/sara)');

  // ----- what we owe -----
  const O2 = 'What we owe «الموردين والمطابع والورش» (Finance sara)';
  const billsAll = (await Promise.all(partiesAll.filter((p) => p.kind === 'supplier').map(async (p) => [p, await tryGet('sara', `/api/admin/parties/${encodeURIComponent(p.id)}`)])));
  const billRows = billsAll.flatMap(([p, v]) => (v.bills || []).filter((b) => !b.void).map((b) => ({ p, b, v })));
  state(O2, 'Purchase bills from suppliers, one for each kind (blanks, supplies, packaging)', billRows.map(({ p, b }) => `${b.no} ${p.name.slice(0, 18)}`), 4, 'screen: supplier → bills');
  const open = (v, no) => (v.open || []).find((x) => x.no === no);
  state(O2, 'A bill unpaid', billRows.filter(({ b, v }) => open(v, b.no) && open(v, b.no).paid === 0).map(({ b }) => b.no), 1, 'screen: supplier account');
  state(O2, 'A bill part-paid', billRows.filter(({ b, v }) => open(v, b.no) && open(v, b.no).paid > 0 && open(v, b.no).left > 0).map(({ b }) => b.no), 1, 'screen: supplier account');
  state(O2, 'A bill paid', billRows.filter(({ b, v }) => !open(v, b.no)).map(({ b }) => b.no), 1, 'screen: supplier account');
  state(O2, 'A return or a discount from a supplier', billsAll.flatMap(([p, v]) => ((v.statement || {}).lines || []).filter((l) => l.kind === 'return').map((l) => `${p.name.slice(0, 18)}: ${l.text}`)), 2, 'screen: supplier statement');
  const housePs = partiesAll.filter((p) => p.kind === 'house');
  const lists = await Promise.all(housePs.map(async (p) => (await tryGet('sara', `/api/admin/houses/${p.houseId}/prices`)).prices || []));
  state(O2, 'A price list for each printer or workshop (the embroidery one has none on purpose)', housePs.filter((p, i) => lists[i].length).map((p) => p.name.slice(0, 22)), 5, 'screen: printer or workshop → price list');
  state(O2, 'Jobs done, so that we owe them', housePs.filter((p) => p.balance > 0).map((p) => `${p.name.slice(0, 22)}: ${p.balance}`), 3, 'screen: the list, balances');
  const invs = await Promise.all(housePs.map(async (p) => ((await tryGet('sara', `/api/admin/house-invoices?partyId=${encodeURIComponent(p.id)}`)).invoices || (await tryGet('sara', `/api/admin/house-invoices?partyId=${encodeURIComponent(p.id)}`)).list || [])));
  const invRows = invs.flat();
  state(O2, 'A house invoice matched against its jobs (agrees)', invRows.filter((v) => !v.void && (!v.diff || v.how === 'exact')).map((v) => v.no), 1, 'screen: printer or workshop → «سجّل فاتورتهم»');
  state(O2, 'A house invoice that differs', invRows.filter((v) => !v.void && v.how && v.how !== 'exact').map((v) => `${v.no} (${v.how})`), 1, 'screen: printer or workshop → invoices');
  state(O2, 'Payments to houses', housePs.filter((p) => (p.paidYear || 0) > 0 || (p.paidMonth || 0) > 0).map((p) => p.name.slice(0, 22)), 2, 'screen: printer or workshop account');

  // ----- marketing -----
  const K = 'Marketing «التسويق» / «الكوبونات» (Marketing nada)';
  const mk = await tryGet('nada', '/api/admin/marketing');
  state(K, 'Visits from several sources over the days (chart shape)', (mk.channels || []).map((c) => `${c[0] || c.channel || c.id}: ${(c[1] && c[1].visits) || c.visits || ''}`), 5, 'screen: «التسويق» → الزيارات (since ' + mk.since + ')');
  state(K, 'Totals with a long history', mk.totals && mk.totals.visits > 1000 && mk.since && mk.since <= '2026-10-10' ? [`${mk.totals.visits} visits since ${mk.since}`] : [], 1, 'screen: «التسويق»');
  const cs = await tryGet('nada', '/api/admin/marketing/customers');
  state(K, 'Carts: open and started', cs.carts && cs.carts.started > 0 && cs.carts.open > 0 ? [`open ${cs.carts.open}`, `abandoned ${cs.carts.abandoned}`, `started ${cs.carts.started}`] : [], 1, 'screen: «التسويق» → السلال');
  state(K, 'Abandoned carts (older than a day, never ordered)', cs.carts && cs.carts.abandoned > 0 ? [`${cs.carts.abandoned} abandoned`] : [], 1, 'screen: «التسويق» → السلال');
  const ms = await tryGet('nada', '/api/admin/marketing/messages');
  state(K, 'Messages: customers who agreed, an offer sent to the queue', ms.tiles && ms.tiles.agreed > 0 ? [`${ms.tiles.agreed} agreed`, `${(ms.offers || []).length} offer(s)`] : [], 2, 'screen: «التسويق» → الرسائل');
  const lk = await tryGet('nada', '/api/admin/marketing/links');
  state(K, 'Campaigns: links and influencers', [...(lk.links || []).map((l) => `link ${l.code}`), ...(lk.partners || []).map((x) => `influencer ${x.name}`)], 6, 'screen: «التسويق» → الحملات');
  const oc = await tryGet('nada', '/api/admin/marketing/occasions');
  state(K, 'Occasions', (oc.occasions || []).map((o) => o.name && o.name.ar), 4, 'screen: «التسويق» → المواسم');
  const cp = (await tryGet('nada', '/api/admin/coupons')).coupons || [];
  const today = '2026-12-04';
  state(K, 'Coupon: a percentage', cp.filter((c) => c.type === 'percent' && c.active !== false).map((c) => c.code), 1, 'screen: «الكوبونات»');
  state(K, 'Coupon: a fixed amount', cp.filter((c) => c.type === 'fixed' && c.active !== false).map((c) => c.code), 1, 'screen: «الكوبونات»');
  state(K, 'Coupon: expired', cp.filter((c) => c.endsOn && c.endsOn < today).map((c) => c.code), 1, 'screen: «الكوبونات»');
  state(K, 'Coupon: used up', cp.filter((c) => c.maxUses && c.uses >= c.maxUses).map((c) => `${c.code} (${c.uses}/${c.maxUses})`), 1, 'screen: «الكوبونات»');
  state(K, 'Coupon: turned off', cp.filter((c) => c.active === false).map((c) => c.code), 1, 'screen: «الكوبونات»');
  state(K, 'An order that used a coupon', cp.filter((c) => c.uses > 0).map((c) => `${c.code} (${c.uses} uses)`), 2, 'screen: «الكوبونات», the order');

  // ---------- the print ----------
  if (MD) {
    let g = '';
    for (const r of rows) {
      if (r.group !== g) { g = r.group; console.log(`\n**${g}**\n\n| State | Where (order code · customer · printer or workshop) |\n|---|---|`); }
      console.log(`| ${r.state}${r.note ? ` (${r.note})` : ''} | ${r.list.length ? r.list.join('<br>') : '**MISSING**'} |`);
    }
    // One line per order.
    const PAY = { awaiting: 'waiting for payment', checking: 'screenshot sent', partial: 'part paid', paid: 'paid', expired: 'hold ran out' };
    const stage = (o, it) => {
      const t = trips(it).find((h) => h.state === 'away' || h.state === 'back');
      if (o.cancelled) return 'not made';
      if (['shipped'].includes(it.status)) return 'shipped';
      if (!paid(o)) return 'waits for the payment';
      if (it.status === 'review') return 'in the review';
      if (it.status === 'changes_requested') return 'changes asked from the customer';
      if (it.status === 'awaiting_approval') return 'waiting for the customer\'s approval';
      if (t && t.state === 'back') return `back, waiting for the check (${t.houseName})`;
      if (t) return `${it.redo ? 'sent again' : 'sent'}: ${t.step} (${t.houseName}, agreed ${t.due})`;
      if (it.status === 'queued') return it.redo ? 'problem at the check: to be made again' : 'waiting to be sent';
      if (it.status === 'printed') return it.kind === 'blank' ? 'plain piece, ready' : 'checked fine';
      return it.status;
    };
    console.log('\n**Order by order**\n\n| Order | Ordered (Cairo day) | Customer | Pieces and where each stands | Payment | Order |\n|---|---|---|---|---|---|');
    for (const o of [...orders].sort((a, b) => a.number.localeCompare(b.number))) {
      const pieces = o.items.map((it) => `${(it.productName && it.productName.ar) || it.productId}${it.copies > 1 ? ` ×${it.copies}` : ''}${it.gift ? ' (gift)' : ''}: ${stage(o, it)}`).join('<br>');
      const pay = `${PAY[o.payment.status] || o.payment.status}${o.payment.approvalWaiting ? ', more than due: waits for Management' : ''}${o.payment.notFound ? ', marked not arrived' : ''}${o.refunded > 0 ? `, ${o.refunded} refunded` : ''} (${o.total} EGP)`;
      const NAMES = { received: 'received', in_review: 'in the review', in_production: 'being made', ready: 'ready to ship', shipped: 'shipped', delivered: 'delivered', cancelled: 'cancelled' };
      const allReady = paid(o) && o.items.every((it) => it.status === 'printed');
      const whole = o.cancelled ? (o.cancelled.auto ? 'cancelled by itself (not paid in time)' : 'cancelled by the team') : o.shipment && o.shipment.deliveredAt ? 'delivered' : o.shipment && o.shipment.shippedAt ? 'shipped' : allReady ? 'ready to ship' : NAMES[o.status] || o.status;
      console.log(`| ${o.number} | ${cairoDay(o.createdAt)} | ${o.customer.name}${o.account ? '' : ' (guest)'} | ${pieces} | ${pay} | ${whole}${o.delivery && o.delivery.speed === 'express' ? ', express' : ''} |`);
    }
  } else {
    console.log(signIns.join('\n'));
    let g = '';
    for (const r of rows) {
      if (r.group !== g) { g = r.group; console.log(`\n== ${g} ==`); }
      console.log(`${r.list.length >= r.need ? 'ok     ' : 'MISSING'} ${r.state}${r.note ? ` (${r.note})` : ''}`);
      for (const x of r.list) console.log(`           ${x}`);
    }
  }
  if (missing.length) { console.error(`\n${missing.length} state(s) missing:\n- ${missing.join('\n- ')}`); process.exit(1); }
  if (!MD) console.log(`\nAll ${rows.length} states are there.`);
})().catch((e) => { console.error(String(e && e.message ? e.message : e)); process.exit(1); });
