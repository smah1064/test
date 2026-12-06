'use strict';

// «مشاكل العملاء» on the server, after the owner's review of 30 Nov 2026 (issue #90) and QA #89:
//  - closing a report with nothing done needs why (one of four reasons; a note with "something else"); the reason and
//    the note are kept in the report's history (the team's, never the customer's) and said in the activity log;
//  - a report ends as "refunded" only from someone who handles payments and with a refund recorded on the order, and as
//    "made again" only once its item went back to Production;
//  - Today counts every open report (new and being looked at) and says how many waited more than a working day
//    (Sunday to Thursday, in Cairo) with no reply from us; the menu's badge reads the same number from the list.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const { madeOutside } = require('./made-outside');

const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'Mona Ali', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '12 Abbas St' };
let server;
let base;
let dataDir;
let owner;
let ops;
let finance;
let catalogue;
const call = async (url, method = 'GET', body, headers = {}) => {
  const r = await fetch(base + url, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
};
const as = (token, lang) => ({ Authorization: `Bearer ${token}`, ...(lang ? { 'x-lang': lang } : {}) });
const teamLogin = (username) => ({ username, password: `${username}-long-password-1` });
const login = async (body) => (await call('/api/admin/login', 'POST', body)).json.token;
async function start({ team = false } = {}) {
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', limits: { designs: [OPEN], orders: [OPEN], problems: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = await login({ password: 'secret-owner-pass' });
  // (Started again: the team signs in again.)
  if (team) [ops, finance, catalogue] = [await login(teamLogin('omar')), await login(teamLogin('hala')), await login(teamLogin('sara'))];
}
async function restart(change) {
  server.close();
  const file = path.join(dataDir, 'db.json');
  const db = JSON.parse(fs.readFileSync(file, 'utf8'));
  change(db);
  fs.writeFileSync(file, JSON.stringify(db));
  await start({ team: true });
}
async function staff(name, username, roles) {
  const r = (await call('/api/admin/staff', 'POST', { name, username, roles }, as(owner))).json;
  const token = new URL(r.setupLink, base).searchParams.get('setup');
  assert.strictEqual((await call('/api/admin/setup', 'POST', { token, password: teamLogin(username).password })).status, 200);
  const tok = await login(teamLogin(username));
  assert.ok(tok, `${username} signed in`);
  return tok;
}
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-prb-close-'));
  await start();
  ops = await staff('Omar', 'omar', ['operations']);
  finance = await staff('Hala', 'hala', ['finance']);
  catalogue = await staff('Sara', 'sara', ['catalogue']);
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
async function order() {
  const d = await call('/api/designs', 'POST', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } });
  for (const name of d.json.files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(2590, 1049) : await png(60, 52);
    await fetch(`${base}/api/designs/${d.json.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': d.json.uploadToken }, body });
  }
  await fetch(`${base}/api/designs/${d.json.id}/complete`, { method: 'POST', headers: { 'x-upload-token': d.json.uploadToken } });
  const q = await call('/api/cart/quote', 'POST', { designIds: [d.json.id] });
  const o = await call('/api/orders', 'POST', { customer: CUSTOMER, designIds: [d.json.id], expectedTotal: q.json.total });
  assert.strictEqual(o.status, 201, o.text);
  // Made at a printer, back and checked («سليمة ✓»): ready to ship (an order ships once every piece is done, #245).
  for (const it of o.json.items) assert.strictEqual((await madeOutside((u, m, body) => call(u, m, body, as(owner)), it.id)).status, 200);
  return o.json;
}
const ship = async (o, body) => {
  const r = await call(`/api/admin/orders/${o.id}/shipment`, 'PATCH', { courier: 'Bosta', trackingNumber: 'T1', ...body }, as(owner));
  assert.strictEqual(r.status, 200, r.text);
};
const delivered = (o) => ship(o, { delivered: true });
const mine = (o) => ({ 'x-order-key': o.key });
const report = async (o, body) => {
  const r = await call(`/api/orders/${o.id}/problems`, 'POST', body, mine(o));
  assert.strictEqual(r.status, 201, r.text);
  return r.json.problemId;
};
const row = async (pid, token = owner) => (await call('/api/admin/problems', 'GET', undefined, as(token))).json.problems.find((x) => x.id === pid);
const theirs = async (o, pid) => (await call(`/api/orders/${o.id}`, 'GET', undefined, mine(o))).json.problems.find((x) => x.id === pid);
const activity = async () => JSON.stringify((await call('/api/admin/activity', 'GET', undefined, as(owner))).json);

test('closing without action needs why: one of the four reasons, and a note with "something else"; nothing is closed without it', async () => {
  const o = await order();
  await delivered(o);
  const pid = await report(o, { itemId: o.items[0].id, kind: 'damaged', note: 'A small crack' });
  const url = `/api/admin/orders/${o.id}/problems/${pid}`;
  assert.strictEqual((await call(url, 'PATCH', { status: 'looking' }, as(owner))).status, 200);
  // No reason, an unknown one, one that isn't text: refused, in both languages.
  for (const body of [{ status: 'solved' }, { status: 'solved', resolution: 'none' }, { status: 'solved', resolution: 'none', reason: '' }, { status: 'solved', resolution: 'none', reason: 'because' }, { status: 'solved', reason: 'toString' }, { status: 'solved', reason: ['whatsapp'] }, { status: 'solved', resolution: 'none', note: 'Only a note' }]) {
    const r = await call(url, 'PATCH', body, as(owner, 'en'));
    assert.strictEqual(r.status, 400, JSON.stringify(body));
    assert.strictEqual(r.json.error, 'Choose why it is closed without action.');
  }
  assert.strictEqual((await call(url, 'PATCH', { status: 'solved' }, as(owner, 'ar'))).json.error, 'اختار ليه هتتقفل من غير إجراء.');
  // "Something else" with no note (or only spaces): refused.
  for (const note of [undefined, '', '   ', '\n']) {
    const r = await call(url, 'PATCH', { status: 'solved', resolution: 'none', reason: 'other', note }, as(owner, 'en'));
    assert.strictEqual(r.status, 400, JSON.stringify(note));
    assert.strictEqual(r.json.error, 'Write a note for "Something else".');
  }
  assert.strictEqual((await call(url, 'PATCH', { status: 'solved', reason: 'other' }, as(owner, 'ar'))).json.error, 'اكتب ملاحظة لو اخترت «حاجة تانية».');
  // Still open, nothing added to its history.
  let p = await row(pid);
  assert.deepStrictEqual([p.status, p.resolution, p.history.map((h) => h.status)], ['looking', null, ['new', 'looking']]);
  // With a reason: closed; the reason is on the report's history, with who closed it.
  const done = await call(url, 'PATCH', { status: 'solved', resolution: 'none', reason: 'other', note: '  Spoke to him: the crack is tiny and he keeps it  ' }, as(owner));
  assert.strictEqual(done.status, 200, done.text);
  assert.deepStrictEqual([done.json.status, done.json.resolution], ['solved', 'none']);
  const last = done.json.history[done.json.history.length - 1];
  assert.deepStrictEqual({ ...last, at: '' }, { status: 'solved', at: '', by: 'owner', resolution: 'none', reason: 'other', note: 'Spoke to him: the crack is tiny and he keeps it' });
  p = await row(pid);
  assert.deepStrictEqual(p.history.map((h) => [h.status, h.reason || '', h.note || '']), [['new', '', ''], ['looking', '', ''], ['solved', 'other', 'Spoke to him: the crack is tiny and he keeps it']]);
  // Kept on the order itself (after the app starts again too).
  const saved = JSON.parse(fs.readFileSync(path.join(dataDir, 'db.json'), 'utf8')).orders.find((x) => x.id === o.id).problems[0];
  assert.deepStrictEqual([saved.status, saved.resolution, saved.history[2].reason, saved.history[2].note], ['solved', 'none', 'other', 'Spoke to him: the crack is tiny and he keeps it']);
  // The customer sees it closed; the reason and the note are the team's.
  const page = await theirs(o, pid);
  assert.deepStrictEqual([page.status, page.resolution], ['solved', 'none']);
  assert.deepStrictEqual(page.history.map((h) => Object.keys(h).sort().join()), ['at,status', 'at,status', 'at,status']);
  assert.doesNotMatch(JSON.stringify((await call(`/api/orders/${o.id}`, 'GET', undefined, mine(o))).json), /crack is tiny|"reason"/);
  // The activity log says it was closed without action, why, and the note, in both languages.
  const log = await activity();
  assert.ok(log.includes(`Customer problem #${o.number}: closed without action: Something else (Spoke to him: the crack is tiny and he keeps it)`), log.slice(0, 600));
  assert.ok(log.includes('اتقفلت من غير إجراء: حاجة تانية (Spoke to him: the crack is tiny and he keeps it)'));
});

test('each reason is kept as chosen; Operations can close a report, Finance (who only sees the orders) cannot', async () => {
  const o = await order();
  await delivered(o);
  const words = { whatsapp: ['Sorted out on WhatsApp', 'اتحلت على واتساب'], customerOk: ['The customer said it is fine', 'العميل قال خلاص'], notOurs: ['Not a printing or shop fault', 'مش من الطباعة ولا من عندنا'] };
  for (const [reason, [en, ar]] of Object.entries(words)) {
    const pid = await report(o, { itemId: o.items[0].id, kind: 'print', note: reason });
    const url = `/api/admin/orders/${o.id}/problems/${pid}`;
    assert.strictEqual((await call(url, 'PATCH', { status: 'solved', resolution: 'none', reason: 'whatsapp' }, as(finance))).status, 403, 'Finance reads it only');
    // (Closing a new report straight away, by Operations; a note is welcome with any reason.)
    const r = await call(url, 'PATCH', { status: 'solved', reason, ...(reason === 'notOurs' ? { note: 'The courier dropped it' } : {}) }, as(ops));
    assert.strictEqual(r.status, 200, r.text);
    const last = r.json.history[r.json.history.length - 1];
    assert.deepStrictEqual([r.json.status, r.json.resolution, last.reason, last.note || '', last.by], ['solved', 'none', reason, reason === 'notOurs' ? 'The courier dropped it' : '', 'Omar']);
    const log = await activity();
    assert.ok(log.includes(`closed without action: ${en}${reason === 'notOurs' ? ' (The courier dropped it)' : ''}`), reason);
    assert.ok(log.includes(`اتقفلت من غير إجراء: ${ar}`), reason);
    // Sent again as it is: nothing new in its history.
    const again = await call(url, 'PATCH', { status: 'solved', resolution: 'none', reason }, as(ops));
    assert.strictEqual(again.status, 200);
    assert.strictEqual(again.json.history.length, r.json.history.length);
  }
  // "Looking" and a reply alone need no reason.
  const pid = await report(o, { itemId: o.items[0].id, kind: 'wrong' });
  const url = `/api/admin/orders/${o.id}/problems/${pid}`;
  assert.strictEqual((await call(url, 'PATCH', { status: 'looking' }, as(ops))).status, 200);
  assert.strictEqual((await call(url, 'PATCH', { reply: 'We are checking' }, as(ops))).status, 200);
  assert.ok((await activity()).includes(`Customer problem #${o.number}: looking, replied`));
});

test('"refunded" only from someone who handles payments, and only with a refund recorded on the order (QA #89)', async () => {
  const o = await order();
  await delivered(o);
  const pid = await report(o, { itemId: o.items[0].id, kind: 'damaged' });
  const url = `/api/admin/orders/${o.id}/problems/${pid}`;
  const refunded = { status: 'solved', resolution: 'refunded' };
  // Operations can't refund: it can't say the money went back either.
  const byOps = await call(url, 'PATCH', refunded, as(ops, 'en'));
  assert.strictEqual(byOps.status, 403, byOps.text);
  assert.match(byOps.json.error, /Your role doesn't include this/);
  // Management, with no refund recorded (cash on delivery, nothing paid): refused, in both languages.
  const none = await call(url, 'PATCH', refunded, as(owner, 'en'));
  assert.strictEqual(none.status, 409, none.text);
  assert.strictEqual(none.json.error, 'Record the refund first.');
  assert.strictEqual((await call(url, 'PATCH', refunded, as(owner, 'ar'))).json.error, 'سجّل الفلوس اللي رجعت الأول.');
  // Nothing changed: the customer isn't told their money came back.
  let page = await theirs(o, pid);
  assert.deepStrictEqual([page.status, page.resolution], ['new', null]);
  assert.strictEqual((await row(pid)).history.length, 1);
  // Paid, then a refund recorded: accepted.
  assert.strictEqual((await call(`/api/admin/orders/${o.id}/payment`, 'PATCH', { status: 'paid' }, as(owner))).status, 200);
  assert.strictEqual((await call(url, 'PATCH', refunded, as(owner))).status, 409, 'paid is not refunded');
  const back = await call(`/api/admin/orders/${o.id}/refunds`, 'POST', { amount: 10, note: 'Customer problem: damaged' }, as(owner));
  assert.strictEqual(back.status, 200, back.text);
  assert.strictEqual((await call(url, 'PATCH', refunded, as(ops))).status, 403, 'still not from Operations');
  const ok = await call(url, 'PATCH', refunded, as(owner));
  assert.strictEqual(ok.status, 200, ok.text);
  assert.deepStrictEqual([ok.json.status, ok.json.resolution], ['solved', 'refunded']);
  assert.ok(!('reason' in ok.json.history[ok.json.history.length - 1]), 'no close reason on a refund');
  page = await theirs(o, pid);
  assert.deepStrictEqual([page.status, page.resolution], ['solved', 'refunded']);
  assert.ok((await activity()).includes(`Customer problem #${o.number}: solved (refunded)`));
});

test('"made again" only once the item went back to Production (QA #89): after delivery (a new piece) or before it', async () => {
  const o = await order();
  await delivered(o);
  const it = o.items[0].id;
  const pid = await report(o, { itemId: it, kind: 'print', note: 'Faded' });
  const url = `/api/admin/orders/${o.id}/problems/${pid}`;
  const remade = { status: 'solved', resolution: 'remade' };
  const early = await call(url, 'PATCH', remade, as(owner, 'en'));
  assert.strictEqual(early.status, 409, early.text);
  assert.strictEqual(early.json.error, 'Send the item back to Production first.');
  assert.strictEqual((await call(url, 'PATCH', remade, as(ops, 'ar'))).json.error, 'رجّع القطعة للإنتاج الأول.');
  assert.deepStrictEqual([(await row(pid)).status, (await theirs(o, pid)).resolution], ['new', null]);
  // As «اعملها تاني» does: the item back to Production, then the report solved (Operations may).
  assert.strictEqual((await call(`/api/admin/items/${it}`, 'PATCH', { status: 'queued', redoReason: 'Faded print' }, as(ops))).status, 200);
  const ok = await call(url, 'PATCH', remade, as(ops));
  assert.strictEqual(ok.status, 200, ok.text);
  assert.deepStrictEqual([ok.json.status, ok.json.resolution, ok.json.again.state], ['solved', 'remade', 'making']);
  // A later report on the same item: the earlier remake doesn't count for it.
  // (Made again at a printer, back and checked: no printing in house, #240.)
  assert.strictEqual((await madeOutside((u, m, body) => call(u, m, body, as(owner)), it)).status, 200);
  assert.strictEqual((await call(`/api/admin/items/${it}/again`, 'PATCH', { shipped: true, courier: 'Bosta', trackingNumber: 'B-2' }, as(owner))).status, 200);
  assert.strictEqual((await call(`/api/admin/items/${it}/again`, 'PATCH', { delivered: true }, as(owner))).status, 200);
  await new Promise((r) => setTimeout(r, 5));
  const second = await report(o, { itemId: it, kind: 'damaged' });
  assert.strictEqual((await call(`/api/admin/orders/${o.id}/problems/${second}`, 'PATCH', remade, as(owner))).status, 409, 'not sent back since this report');
  // The whole order's report has no item to make again.
  const whole = await report(o, { kind: 'missing', note: 'The gift bag' });
  assert.strictEqual((await call(`/api/admin/orders/${o.id}/problems/${whole}`, 'PATCH', remade, as(owner))).status, 409);

  // Shipped, not delivered yet (the order is simply made and shipped again: no separate new piece): the same rule.
  const b = await order();
  await ship(b, { shipped: true });
  const bit = b.items[0].id;
  const bp = await report(b, { itemId: bit, kind: 'wrong' });
  const burl = `/api/admin/orders/${b.id}/problems/${bp}`;
  assert.strictEqual((await call(burl, 'PATCH', remade, as(owner))).status, 409);
  assert.strictEqual((await call(`/api/admin/items/${bit}`, 'PATCH', { status: 'queued', redoReason: 'Wrong size' }, as(owner))).status, 200);
  const done = await call(burl, 'PATCH', remade, as(owner));
  assert.strictEqual(done.status, 200, done.text);
  assert.deepStrictEqual([done.json.status, done.json.resolution], ['solved', 'remade']);
});

// ---------- Today's numbers ----------
const DAY = new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Cairo', weekday: 'short' });
/**
 * How long a report has waited in working time, counted the slow way: every minute between `at` and `now` that falls on
 * a Sunday to Thursday in Cairo.
 */
function workingMinutes(at, now) {
  let n = 0;
  for (let t = Date.parse(at); t < now; t += 60e3) if (!['Fri', 'Sat'].includes(DAY.format(new Date(t)))) n += 1;
  return n;
}
test('Today counts every open report and how many waited more than a working day (Sunday to Thursday, Cairo) with no reply; the list counts the same', async () => {
  const o = await order();
  await delivered(o);
  const before = (await call('/api/admin/today', 'GET', undefined, as(owner))).json.counts;
  // Reports sent from an hour ago to eight days ago, straight in the data (as time passing would): new and being looked
  // at, one answered by us, one solved.
  const now = Date.now();
  const hours = [1, 5, 11, 17, 23, 25, 29, 35, 41, 47, 49, 53, 59, 65, 71, 73, 77, 83, 89, 95, 97, 101, 119, 143, 167, 191];
  const made = hours.map((h, i) => {
    const at = new Date(now - h * 3600e3).toISOString();
    return { id: `late-${h}`, at, itemId: null, kind: 'missing', note: `${h} hours ago`, photos: [], notes: [], status: i % 2 ? 'looking' : 'new', resolution: null, history: [{ status: 'new', at }] };
  });
  const old = new Date(now - 200 * 3600e3).toISOString();
  const answered = { id: 'answered', at: old, itemId: null, kind: 'other', note: 'Answered', photos: [], notes: [{ at: old, by: 'customer', text: 'Hello?' }, { at: old, by: 'shop', byName: 'Nour', text: 'On it' }], status: 'looking', resolution: null, history: [{ status: 'new', at: old }] };
  const waiting = { id: 'customer-wrote', at: old, itemId: null, kind: 'other', note: 'Only the customer wrote', photos: [], notes: [{ at: old, by: 'customer', text: 'Hello?' }], status: 'new', resolution: null, history: [{ status: 'new', at: old }] };
  const solved = { id: 'solved-old', at: old, itemId: null, kind: 'other', note: 'Solved', photos: [], notes: [], status: 'solved', resolution: 'none', history: [{ status: 'new', at: old }, { status: 'solved', at: old, by: 'owner', resolution: 'none' }] };
  await restart((db) => { db.orders.find((x) => x.id === o.id).problems = [...made, answered, waiting, solved]; });
  const t = (await call('/api/admin/today', 'GET', undefined, as(owner))).json.counts;
  const after = Date.now();
  assert.strictEqual(t.problemsOpen - before.problemsOpen, made.length + 2, 'new and being looked at, not the solved one');
  assert.strictEqual(t.problemsNew - before.problemsNew, made.filter((p) => p.status === 'new').length + 1);
  // Which of them waited more than a working day: by the slow count (those within a few minutes of the line are left to
  // either side: the two clocks are a moment apart).
  const mins = made.map((p) => workingMinutes(p.at, after));
  const sure = mins.filter((m) => m > 24 * 60 + 5).length;
  const maybe = mins.filter((m) => Math.abs(m - 24 * 60) <= 5).length;
  const late = t.problemsLate - before.problemsLate - 1; // (the one only the customer wrote on: eight days, always late)
  assert.ok(late >= sure && late <= sure + maybe, `late ${late}, by the slow count ${sure} (+${maybe} on the line): ${JSON.stringify(mins)}`);
  // (At least 10 late: run on a Friday or Saturday, no working hours pass, so fewer than on a weekday: 14 at 05:48 on a
  // Saturday, Cairo. The check is that there are some of each, not how many.)
  assert.ok(sure >= 10 && mins.filter((m) => m < 24 * 60 - 5).length >= 4, `some of each: ${JSON.stringify(mins)}`);
  assert.ok(mins[0] < 24 * 60 && mins[mins.length - 1] > 24 * 60, 'an hour ago is never late; eight days ago always is');
  // The list (what the menu's badge reads) counts the same open reports.
  const list = (await call('/api/admin/problems', 'GET', undefined, as(owner))).json;
  assert.strictEqual(list.counts.new + list.counts.looking, t.problemsOpen);
  assert.strictEqual(list.problems.filter((p) => p.status !== 'solved').length, t.problemsOpen);
  // Operations sees the same numbers; the catalogue (no orders) none of them.
  const forOps = (await call('/api/admin/today', 'GET', undefined, as(ops))).json.counts;
  assert.deepStrictEqual([forOps.problemsOpen, forOps.problemsNew], [t.problemsOpen, t.problemsNew]);
  assert.ok(Math.abs(forOps.problemsLate - t.problemsLate) <= maybe);
  const forCat = (await call('/api/admin/today', 'GET', undefined, as(catalogue))).json.counts;
  for (const k of ['problemsOpen', 'problemsNew', 'problemsLate']) assert.ok(!(k in forCat), k);

  // A reply from us on the oldest one: it no longer counts as waiting (it is still open).
  const oldest = `late-${hours[hours.length - 1]}`;
  assert.strictEqual((await call(`/api/admin/orders/${o.id}/problems/${oldest}`, 'PATCH', { reply: 'Sorry for the wait' }, as(ops))).status, 200);
  let t2 = (await call('/api/admin/today', 'GET', undefined, as(owner))).json.counts;
  assert.deepStrictEqual([t2.problemsOpen, t2.problemsLate], [t.problemsOpen, t.problemsLate - 1]);
  // Opening one («بنراجعها») is not a reply: it stays counted, and stays late.
  assert.strictEqual((await call(`/api/admin/orders/${o.id}/problems/customer-wrote`, 'PATCH', { status: 'looking' }, as(owner))).status, 200);
  t2 = (await call('/api/admin/today', 'GET', undefined, as(owner))).json.counts;
  assert.deepStrictEqual([t2.problemsOpen, t2.problemsNew, t2.problemsLate], [t.problemsOpen, t.problemsNew - 1, t.problemsLate - 1]);
  // Closed (with its reason): off both numbers.
  assert.strictEqual((await call(`/api/admin/orders/${o.id}/problems/customer-wrote`, 'PATCH', { status: 'solved', reason: 'customerOk' }, as(owner))).status, 200);
  t2 = (await call('/api/admin/today', 'GET', undefined, as(owner))).json.counts;
  assert.deepStrictEqual([t2.problemsOpen, t2.problemsLate], [t.problemsOpen - 1, t.problemsLate - 2]);
});

test('a working day, by the day the report was sent: the same hour of the next working day; a Friday or Saturday report has until the end of Sunday', async () => {
  const o = await order();
  await delivered(o);
  const base0 = (await call('/api/admin/today', 'GET', undefined, as(owner))).json.counts;
  // One report sent at each of the last 8 days' same hour less ten minutes, and plus ten minutes: for each, the slow
  // count says whether more than 24 working hours have passed; all seven weekdays are among them.
  const now = Date.now();
  const made = [];
  for (let d = 1; d <= 8; d += 1) for (const shift of [-10, 10]) {
    const at = new Date(now - d * 864e5 + shift * 60e3).toISOString();
    made.push({ id: `d${d}${shift < 0 ? 'a' : 'b'}`, at, itemId: null, kind: 'missing', note: '', photos: [], notes: [], status: 'new', resolution: null, history: [{ status: 'new', at }] });
  }
  assert.strictEqual(new Set(made.map((p) => DAY.format(new Date(p.at)))).size, 7);
  await restart((db) => { db.orders.find((x) => x.id === o.id).problems = made; });
  const t = (await call('/api/admin/today', 'GET', undefined, as(owner))).json.counts;
  const mins = made.map((p) => workingMinutes(p.at, Date.now()));
  const sure = mins.filter((m) => m > 24 * 60 + 3).length;
  const maybe = mins.filter((m) => Math.abs(m - 24 * 60) <= 3).length;
  const late = t.problemsLate - base0.problemsLate;
  assert.ok(late >= sure && late <= sure + maybe, `late ${late}, by the slow count ${sure} (+${maybe}): ${JSON.stringify(mins)}`);
  assert.strictEqual(t.problemsOpen - base0.problemsOpen, made.length);
});
