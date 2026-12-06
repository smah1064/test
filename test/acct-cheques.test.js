'use strict';

// «الدفاتر» stage 3: cheques (src/acct-cheques.js and its routes; docs/accounting/how-it-works.md; decisions D-34 to
// D-39). Every posting rule of §4 (received, cleared, bounced; issued, cashed, bounced, cancelled); the supplier's
// statement and the cash book follow the cheques (so the books still equal the screens); the statuses' order; the
// reminders 3 days before (and late ones); through the real app: Finance records and moves cheques (one we pay over the
// limit waits for Management), Operations can't, the receipt made when it is recorded, the photos (Management and
// Finance only), the home's reminder and tile, the morning message marks what it listed.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const ledger = require('../src/ledger');
const finance = require('../src/finance');
const cheques = require('../src/acct-cheques');
const { createApp } = require('../src/app');

const START = '2026-12-01';
const at = (day, h = 10) => `${day}T${String(h).padStart(2, '0')}:00:00.000Z`;
const linesOf = (b, id) => {
  const e = b.entries.find((x) => x.id === id);
  assert.ok(e, `${id} in ${b.entries.map((x) => x.id).join(', ')}`);
  return e.lines.map((l) => `${l.account}:${l.debit}/${l.credit}${l.party ? `#${l.party}` : ''}`);
};
const chq = (o) => ({ id: 'c1', dir: 'in', no: '00045127', bank: 'البنك الأهلي', name: 'شركة الندى للهدايا', account: '1350', amount: 15000, date: '2026-12-24', dueDate: '2026-12-30', status: 'held', history: [{ status: 'held', date: '2026-12-24', at: at('2026-12-24') }], createdAt: at('2026-12-24'), ...o });

test('§4 a cheque received: Dr 1200 / Cr the account; deposited moves nothing; cleared Dr the bank / Cr 1200; bounced back on their account', () => {
  const db = { books: { startDate: START }, orders: [], cheques: [
    chq({ status: 'cleared', placeId: 'bank', history: [{ status: 'held', date: '2026-12-24' }, { status: 'deposited', date: '2026-12-26', placeId: 'bank', at: at('2026-12-26') }, { status: 'cleared', date: '2026-12-30', placeId: 'bank', at: at('2026-12-30') }] }),
    chq({ id: 'c2', no: '67714', amount: 4000, status: 'bounced', name: 'مكتب رواد', history: [{ status: 'held', date: '2026-12-22' }, { status: 'deposited', date: '2026-12-23', placeId: 'bank' }, { status: 'bounced', date: '2026-12-24', at: at('2026-12-24') }] }),
  ] };
  const b = ledger.build(db);
  assert.deepStrictEqual(linesOf(b, 'chq-c1'), ['1200:15000/0', '1350:0/15000']);
  assert.ok(!b.entries.some((e) => e.id === 'chq-c1-1'), 'deposited: a status only');
  assert.deepStrictEqual(linesOf(b, 'chq-c1-2'), ['1102:15000/0', '1200:0/15000']);
  assert.strictEqual(b.entries.find((e) => e.id === 'chq-c1-2').date, '2026-12-30');
  assert.deepStrictEqual(linesOf(b, 'chq-c2-2'), ['1350:4000/0', '1200:0/4000'], 'bounced: owed again');
  const t = ledger.totals(b);
  assert.strictEqual(t.get('1200').after, 0);
  assert.strictEqual(t.get('1350').after, -15000, 'the cleared one paid what they owed; the bounced one is owed again');
});

test('§4 a cheque paid to a supplier: Dr the party / Cr 2200; cashed Dr 2200 / Cr the bank; cancelled back to the party; the statement and the cash book follow', () => {
  const db = { books: { startDate: START }, orders: [], parties: [{ id: 's1', kind: 'supplier', name: 'مصنع الأمل للتيشرتات' }],
    bills: [{ id: 'b1', partyId: 's1', date: '2026-12-01', total: 20000, lines: [{ text: 'تيشرتات', qty: 1, price: 20000, total: 20000 }] }],
    cheques: [
      { id: 'o1', dir: 'out', no: '211', bank: 'CIB', name: 'مصنع الأمل', partyId: 's1', account: '2100', amount: 5000, date: '2026-12-05', dueDate: '2026-12-10', status: 'cashed', placeId: 'bank', history: [{ status: 'issued', date: '2026-12-05' }, { status: 'cashed', date: '2026-12-10', placeId: 'bank', at: at('2026-12-10') }], createdAt: at('2026-12-05') },
      { id: 'o2', dir: 'out', no: '214', bank: 'CIB', name: 'مصنع الأمل', partyId: 's1', account: '2100', amount: 12000, date: '2026-12-20', dueDate: '2026-12-31', status: 'issued', history: [{ status: 'issued', date: '2026-12-20' }], createdAt: at('2026-12-20') },
      { id: 'o3', dir: 'out', no: '213', bank: 'CIB', name: 'مصنع الأمل', partyId: 's1', account: '2100', amount: 700, date: '2026-12-21', dueDate: '2026-12-22', status: 'cancelled', history: [{ status: 'issued', date: '2026-12-21' }, { status: 'cancelled', date: '2026-12-22', at: at('2026-12-22') }], createdAt: at('2026-12-21') },
    ] };
  const b = ledger.build(db);
  assert.deepStrictEqual(linesOf(b, 'chq-o1'), ['2100:5000/0#s1', '2200:0/5000']);
  assert.deepStrictEqual(linesOf(b, 'chq-o1-1'), ['2200:5000/0', '1102:0/5000']);
  assert.deepStrictEqual(linesOf(b, 'chq-o3-1'), ['2200:700/0', '2100:0/700#s1']);
  const t = ledger.totals(b);
  assert.strictEqual(-t.get('2200').after, 12000, 'what we wrote and was not cashed');
  // The supplier's statement (the finance screen) = the books for that party.
  const own = finance.balanceOf(finance.entriesOf(db, 's1'));
  const inBooks = -b.entries.reduce((n, e) => n + e.lines.filter((l) => l.party === 's1').reduce((m, l) => m + l.debit - l.credit, 0), 0);
  assert.strictEqual(own, 3000);
  assert.strictEqual(inBooks, own);
  // The bank in the cash book = the bank in the books.
  const bank = finance.placeBalances(db, finance.cashMoves(db, START)).find((p) => p.id === 'bank').balance;
  assert.strictEqual(bank, -5000);
  assert.strictEqual(t.get('1102').after, -5000);
});

test('D-36 the statuses\' order: held → deposited → cleared or bounced; issued → cashed, bounced or cancelled; nothing after the end', () => {
  const db = { cheques: [], cashPlaces: undefined };
  const c = chq();
  assert.strictEqual(cheques.cleanMove(db, c, { status: 'deposited', date: '2026-12-25', placeId: 'bank' }).move.placeId, 'bank');
  assert.strictEqual(cheques.cleanMove(db, c, { status: 'deposited', date: '2026-12-25' }).error, 'badPlace', 'a bank is needed');
  assert.strictEqual(cheques.cleanMove(db, c, { status: 'cashed', date: '2026-12-25' }).error, 'chequeStatus');
  assert.strictEqual(cheques.cleanMove(db, c, { status: 'bounced', date: '2026-12-20' }).error, 'badDate', 'not before it was received');
  assert.strictEqual(cheques.cleanMove(db, { ...c, status: 'cleared' }, { status: 'bounced', date: '2026-12-30' }).error, 'chequeStatus', 'final');
  assert.deepStrictEqual(cheques.NEXT.out.issued, ['cashed', 'bounced', 'cancelled']);
});

test('decision 5: the reminders are the open cheques due within 3 days, late ones too, soonest first', () => {
  const db = { cheques: [chq({ id: 'a', dueDate: '2026-12-31' }), chq({ id: 'b', dueDate: '2027-01-10' }), chq({ id: 'c', dueDate: '2026-12-26' }), chq({ id: 'd', dueDate: '2026-12-29', status: 'cleared' }), chq({ id: 'e', dir: 'out', status: 'issued', dueDate: '2026-12-28' })] };
  assert.deepStrictEqual(cheques.dueSoon(db, '2026-12-28').map((c) => c.id), ['c', 'e', 'a']);
  assert.strictEqual(cheques.daysTo('2026-12-30', '2026-12-28'), 2);
});

test('a cheque as sent: a party gives its account; the cheques\' own accounts and places are refused', () => {
  const db = { parties: [{ id: 's1', kind: 'supplier', name: 'X' }] };
  const ok = cheques.cleanCheque(db, { dir: 'out', no: '214', bank: 'CIB', partyId: 's1', amount: '12,000', date: '2026-12-20', dueDate: '2026-12-31' });
  assert.deepStrictEqual([ok.cheque.account, ok.cheque.name, ok.cheque.status, ok.cheque.amount], ['2100', 'X', 'issued', 12000]);
  assert.strictEqual(cheques.cleanCheque(db, { dir: 'in', no: '1', bank: 'x', name: 'y', account: '1200', amount: 5, date: '2026-12-20', dueDate: '2026-12-31' }).error, 'badAccount');
  assert.strictEqual(cheques.cleanCheque(db, { dir: 'in', no: '1', bank: 'x', name: 'y', account: '1101', amount: 5, date: '2026-12-20', dueDate: '2026-12-31' }).error, 'badAccount');
  assert.strictEqual(cheques.cleanCheque(db, { dir: 'in', no: '', bank: 'x', name: 'y', amount: 5, date: '2026-12-20', dueDate: '2026-12-31' }).error, 'chequeNo');
  assert.strictEqual(cheques.cleanCheque(db, { dir: 'in', no: '1', bank: 'x', name: 'y', amount: 5, date: '2026-12-20', dueDate: '2026-13-31' }).error, 'badDate');
});

// ---------- Through the real app ----------
let server;
let base;
let dataDir;
let owner;
let fin;
let ops;
let shop;
const today = finance.dayOf(new Date().toISOString());
const call = async (url, method = 'GET', body, token, raw) => {
  const r = await fetch(base + url, { method, headers: { ...(body !== undefined && !raw ? { 'Content-Type': 'application/json' } : {}), ...(raw ? { 'Content-Type': 'image/jpeg' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: raw || (body === undefined ? undefined : JSON.stringify(body)) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
};
const member = async (username, roles) => {
  const r = await call('/api/admin/staff', 'POST', { name: username, username, roles }, owner);
  await call('/api/admin/setup', 'POST', { token: new URL(r.json.setupLink).searchParams.get('setup'), password: `${username}-long-password` });
  return (await call('/api/admin/login', 'POST', { username, password: `${username}-long-password` })).json.token;
};

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-cheques-'));
  shop = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = shop.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json.token;
  fin = await member('hoda', ['finance']);
  ops = await member('omar', ['operations']);
  await call('/api/admin/books/opening', 'PUT', { startDate: `${today.slice(0, 7)}-01`, places: { bank: 40000 }, capital: { ezzat: 20000, sherif: 20000 } }, owner);
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('Finance records a cheque received and moves it to cleared; the receipt is made when recorded; the bank gets the money', async () => {
  const due = finance.addDays(today, 2);
  assert.strictEqual((await call('/api/admin/books/cheques', 'POST', { dir: 'in', no: '45127', bank: 'الأهلي', name: 'الندى', account: '1350', amount: 15000, date: today, dueDate: due }, ops)).status, 403, 'Operations can\'t');
  const c = await call('/api/admin/books/cheques', 'POST', { dir: 'in', no: '45127', bank: 'الأهلي', name: 'شركة الندى للهدايا', account: '4500', amount: 15000, date: today, dueDate: due, note: 'طلبات الشركة' }, fin);
  assert.ok([200, 201].includes(c.status), c.text);
  assert.match(c.json.receiptNo, /^س-/, 'its receipt at once');
  const home = await call('/api/admin/books/home', 'GET', undefined, fin);
  assert.strictEqual(home.json.cheques.n, 1, 'due within 3 days');
  assert.ok(home.json.waiting.some((w) => w.kind === 'cheque' && w.id === c.json.id));
  assert.strictEqual((await call(`/api/admin/books/cheques/${c.json.id}/status`, 'POST', { status: 'cleared', date: today }, fin)).json.code, 'badPlace');
  assert.strictEqual((await call(`/api/admin/books/cheques/${c.json.id}/status`, 'POST', { status: 'deposited', date: today, placeId: 'bank' }, fin)).status, 200);
  assert.strictEqual((await call(`/api/admin/books/cheques/${c.json.id}/status`, 'POST', { status: 'cleared', date: today }, fin)).status, 200);
  assert.strictEqual((await call(`/api/admin/books/cheques/${c.json.id}/status`, 'POST', { status: 'bounced', date: today }, fin)).json.code, 'chequeStatus');
  const h2 = await call('/api/admin/books/home', 'GET', undefined, fin);
  assert.strictEqual(h2.json.money.places.find((p) => p.id === 'bank').balance, 55000);
  const cash = await call('/api/admin/cash', 'GET', undefined, fin);
  assert.ok(cash.json.moves.some((m) => m.kind === 'cheque' && m.amount === 15000), 'in the cash book too');
  const list = await call('/api/admin/books/receipts?period=all', 'GET', undefined, fin);
  assert.ok(list.json.receipts.some((r) => r.no === c.json.receiptNo && r.chequeAccount === '1200'));
});

test('a cheque we pay: over the limit, Finance\'s waits for Management; a supplier\'s statement shows it; photos for Management and Finance only', async () => {
  const p = await call('/api/admin/parties', 'POST', { name: 'مصنع الأمل للتيشرتات' }, owner);
  const pid = (p.json.party || p.json).id;
  assert.strictEqual((await call('/api/admin/books/cheques', 'POST', { dir: 'out', no: '214', bank: 'CIB', partyId: pid, amount: 12000, date: today, dueDate: finance.addDays(today, 30) }, fin)).status, 202);
  const c = await call('/api/admin/books/cheques', 'POST', { dir: 'out', no: '215', bank: 'CIB', partyId: pid, amount: 3000, date: today, dueDate: finance.addDays(today, 30) }, fin);
  assert.ok([200, 201].includes(c.status), c.text);
  assert.match(c.json.receiptNo, /^ص-/);
  const st = await call(`/api/admin/parties/${pid}`, 'GET', undefined, fin);
  assert.ok(JSON.stringify(st.json).includes('"kind":"cheque"'), 'on the statement');
  const img = await sharp({ create: { width: 900, height: 400, channels: 3, background: { r: 230, g: 245, b: 235 } } }).jpeg().toBuffer();
  assert.strictEqual((await call(`/api/admin/books/receipts/c-${c.json.id}/photos`, 'POST', undefined, fin, img)).status, 201);
  assert.strictEqual((await call(`/api/admin/books/receipts/c-${c.json.id}/photos/1`, 'GET', undefined, ops)).status, 403);
  assert.strictEqual((await call(`/api/admin/books/receipts/c-${c.json.id}/photos/1`, 'GET', undefined, owner)).status, 200);
  const one = await call(`/api/admin/books/cheques?dir=out&id=${c.json.id}`, 'GET', undefined, fin);
  assert.deepStrictEqual(one.json.one.photos, [1]);
  assert.strictEqual((await call(`/api/admin/books/cheques/${c.json.id}/status`, 'POST', { status: 'cancelled', date: today }, fin)).status, 200);
  const tb = await call('/api/admin/books/report?kind=trial&period=all', 'GET', undefined, owner);
  assert.ok(tb.json.report.balanced);
});

test('the month lock refuses a cheque dated in a closed month', async () => {
  const last = finance.addDays(`${today.slice(0, 7)}-01`, -1);
  await call('/api/admin/books/lock', 'PUT', { closedThrough: last.slice(0, 7) }, owner);
  assert.strictEqual((await call('/api/admin/books/cheques', 'POST', { dir: 'in', no: '9', bank: 'x', name: 'y', amount: 10, date: last, dueDate: today }, fin)).json.code, 'monthClosed');
  await call('/api/admin/books/lock', 'PUT', { closedThrough: null }, owner);
});

test('D-38 the morning message: once a day, listing the cheques due within 3 days, each marked as reminded; never twice', async () => {
  const express = require('express');
  const { Store } = require('../src/store');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-morning-'));
  const store = new Store(dir);
  store.mutate((db) => {
    db.books = { startDate: START };
    db.cheques = [chq({ id: 'm1', dueDate: finance.addDays(today, 1), date: today }), chq({ id: 'm2', dueDate: finance.addDays(today, 20), date: today })];
  });
  const HttpError = class extends Error {};
  const acct = require('../src/acct-routes').mount(express(), { store, guard: (q, s, n) => n(), HttpError, express, dataDir: dir, notify: { emailReady: () => false } });
  const first = await acct.morning({ force: true });
  assert.deepStrictEqual([first.sent, first.n], [true, 1]);
  assert.match(first.text, /شيك|Cheque/);
  assert.strictEqual(store.db.cheques.find((c) => c.id === 'm1').remindedAt, today);
  assert.ok(!store.db.cheques.find((c) => c.id === 'm2').remindedAt, 'not due yet: not listed');
  assert.strictEqual(store.db.books.morningSent, today);
  assert.strictEqual(await acct.morning(), null, 'already sent today');
  fs.rmSync(dir, { recursive: true, force: true });
});
