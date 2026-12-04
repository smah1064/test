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
  state(Or, 'All orders (about 25 to 30)', orders.length >= 25 && orders.length <= 30 ? [`${orders.length} orders, ${numbers[0]} to ${numbers[numbers.length - 1]}`] : []);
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
