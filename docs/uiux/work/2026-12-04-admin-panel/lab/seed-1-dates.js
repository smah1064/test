#!/usr/bin/env node
'use strict';
/*
 * Seed 1, the dates: the ONLY direct edit of the local data folder (task 2026-12-04-admin-panel).
 *
 *   node seed-1-dates.js <data folder> <marks-file> [--dry] [--server-stopped]
 *
 * Run it with the server STOPPED, once, right after seed-1.js. The API stamps every row with the moment it was called,
 * so after seed-1.js every order, payment, job and log line is dated "today, within the same half minute". This
 * script moves each of those dates back to the day and Cairo time of the story step that made it (the marks file
 * seed-1.js wrote says which step ran when). It changes dates only: never a status, an amount, a name or a row.
 *
 * What it edits, in <data folder>/db.json and <data folder>/activity.jsonl (it prints the exact count of each):
 *   1. Every time stamp (…T…Z) written while seed-1.js ran: moved to its step's day and time.
 *   2. payment.dueAt of every order (the end of the hold): moved with the step that started the hold.
 *   3. The days that were given to the API as "today or later" and belong to a step in the past, moved back by the
 *      same number of days as their step: a job's agreed day (`due`, in house / houseDone / houseTrips / plan jobs
 *      and their log lines), a shipment's expected day (`eta`), a job charge's day (`date` in jobCharges), and the
 *      customer's promised day (`delivery.by`).
 * Nothing else is touched: no files are added or removed, the steps left for "today" keep their real time, and a second
 * run finds nothing to move.
 */
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const DRY = process.argv.includes('--dry');
const [dataDir, marksFile] = args;
if (!dataDir || !marksFile) { console.error('usage: node seed-1-dates.js <data folder> <marks-file> [--dry] [--server-stopped]'); process.exit(2); }
const dbFile = path.join(dataDir, 'db.json');
const logFile = path.join(dataDir, 'activity.jsonl');
const seed = JSON.parse(fs.readFileSync(marksFile, 'utf8'));
const M = seed.marks.map((m) => ({ ...m, target: m.target ? Date.parse(m.target) : null }));
const lo = M[0].real;
const hi = M[M.length - 1].real;

const CAIRO = 'Africa/Cairo';
const cairoDay = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: CAIRO, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
const dayNumber = (d) => Math.round(Date.parse(d + 'T00:00:00Z') / 864e5);
const shiftDay = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);

/** The story step a real moment belongs to (-1: before or after the run). */
function stepOf(ms) {
  if (!(ms >= lo && ms < hi)) return -1;
  let a = 0;
  let b = M.length - 1;
  while (a < b) { const mid = (a + b + 1) >> 1; if (M[mid].real <= ms) a = mid; else b = mid - 1; }
  return a;
}
/** A real moment moved to its step's day and time (null: it stays). */
function moved(ms) {
  const i = stepOf(ms);
  if (i < 0 || M[i].target === null) return null;
  const next = M.slice(i + 1).find((m) => m.target !== null);
  const room = next ? Math.max(0, next.target - M[i].target - 1000) : Infinity;
  return M[i].target + Math.min(ms - M[i].real, room);
}
/** How many days back a step was moved (0: it stays). */
function daysBack(ms) {
  const i = stepOf(ms);
  if (i < 0 || M[i].target === null) return 0;
  return dayNumber(cairoDay(M[i].real)) - dayNumber(cairoDay(M[i].target));
}

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const counts = {};
const count = (what) => { counts[what] = (counts[what] || 0) + 1; };
const generic = (p) => p.replace(/\.(?:[0-9a-f]{8}-[0-9a-f-]{27}|01\d{9})(?=\.|$)/g, '.*');

function walk(v, p) {
  if (Array.isArray(v)) { v.forEach((x, i) => { if (x && typeof x === 'object') walk(x, p + '[]'); else if (typeof x === 'string' && ISO.test(x)) { const t = moved(Date.parse(x)); if (t !== null) { v[i] = new Date(t).toISOString(); count(`time  ${generic(p)}[]`); } } }); return; }
  if (!v || typeof v !== 'object') return;
  // 3. The days that belong to this row's own step (read before the row's time stamps are moved).
  const own = (k) => (typeof v[k] === 'string' && ISO.test(v[k]) ? Date.parse(v[k]) : NaN);
  const shift = (key, by) => { if (typeof v[key] === 'string' && DAY.test(v[key]) && by) { v[key] = shiftDay(v[key], -by); count(`day   ${generic(p)}.${key}`); } };
  if ('due' in v) shift('due', daysBack(own('at')));
  if ('eta' in v && 'shippedAt' in v) shift('eta', daysBack(own('shippedAt')));
  if (/^db\.jobCharges\[\]$/.test(p)) shift('date', daysBack(own('createdAt')));
  if (/^db\.orders\[\]$/.test(p)) {
    const pay = v.payment || {};
    const del = v.delivery || {};
    if (typeof del.by === 'string' && DAY.test(del.by)) {
      const from = del.fromPayment && pay.paidAt ? Date.parse(pay.paidAt) : Date.parse(v.createdAt);
      const by = daysBack(from);
      if (by) { del.by = shiftDay(del.by, -by); count('day   db.orders[].delivery.by'); }
    }
    // 2. The end of the hold: with the step that started it (the order, or a part payment's fresh hold).
    if (typeof pay.dueAt === 'string' && ISO.test(pay.dueAt) && Number(pay.holdHours) > 0) {
      const hold = Number(pay.holdHours) * 3600e3;
      const t = moved(Date.parse(pay.dueAt) - hold);
      if (t !== null) { pay.dueAt = new Date(t + hold).toISOString(); count('time  db.orders[].payment.dueAt'); }
    }
  }
  // 1. The row's own time stamps, then its children.
  for (const [k, x] of Object.entries(v)) {
    if (typeof x === 'string') {
      if (ISO.test(x)) { const t = moved(Date.parse(x)); if (t !== null) { v[k] = new Date(t).toISOString(); count(`time  ${generic(p)}.${k}`); } }
    } else if (x && typeof x === 'object') walk(x, `${p}.${k}`);
  }
}

(async () => {
  if (!process.argv.includes('--server-stopped') && seed.port) {
    const up = await fetch(`http://127.0.0.1:${seed.port}/api/products`).then((r) => r.status === 200, () => false);
    if (up) { console.error(`A server still answers on port ${seed.port}. Stop it first (it keeps the data in memory and would write over this edit). If that server runs on another folder, add --server-stopped.`); process.exit(2); }
  }
  const db = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
  walk(db, 'db');
  const lines = fs.readFileSync(logFile, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  let logMoved = 0;
  for (const l of lines) {
    if (typeof l.at === 'string' && ISO.test(l.at)) { const t = moved(Date.parse(l.at)); if (t !== null) { l.at = new Date(t).toISOString(); logMoved += 1; } }
  }
  // (The log is read newest-first by its place in the file: it must stay in time order. It does: the story ran in order.)
  const inOrder = lines.every((l, i) => i === 0 || String(lines[i - 1].at) <= String(l.at));
  if (!inOrder) lines.sort((a, b) => String(a.at).localeCompare(String(b.at)));

  // A check on the result: within every order, things still happen in order.
  const odd = [];
  for (const o of db.orders || []) {
    for (const it of o.items || []) {
      const h = (it.history || []).map((x) => x.at);
      if (h.some((x, i) => i && h[i - 1] > x)) odd.push(`${o.number}: an item's history is out of order`);
      if (h[0] && h[0] < o.createdAt) odd.push(`${o.number}: an item is older than its order`);
    }
    if (o.shipment && o.shipment.deliveredAt && o.shipment.deliveredAt < o.shipment.shippedAt) odd.push(`${o.number}: delivered before shipped`);
    if (o.payment && o.payment.paidAt && o.payment.paidAt < o.createdAt) odd.push(`${o.number}: paid before ordered`);
  }

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  console.log(`${DRY ? 'Would edit' : 'Edited'} ${dbFile}: ${total} dates`);
  for (const [k, n] of Object.entries(counts).sort()) console.log(`  ${String(n).padStart(4)}  ${k}`);
  console.log(`${DRY ? 'Would edit' : 'Edited'} ${logFile}: ${logMoved} of ${lines.length} lines (the "at" of each)${inOrder ? '' : '; lines put back in time order'}`);
  const span = (db.orders || []).map((o) => o.createdAt).sort();
  if (span.length) console.log(`Orders now run from ${cairoDay(Date.parse(span[0]))} to ${cairoDay(Date.parse(span[span.length - 1]))} (Cairo days).`);
  if (odd.length) { console.error('Something is out of order, nothing written:\n- ' + odd.join('\n- ')); process.exit(1); }
  if (!total && !logMoved) { console.log('Nothing to move (already done, or not the marks of this data).'); return; }
  if (DRY) return;
  fs.writeFileSync(dbFile + '.tmp', JSON.stringify(db, null, 2));
  fs.renameSync(dbFile + '.tmp', dbFile);
  fs.writeFileSync(logFile + '.tmp', lines.map((l) => JSON.stringify(l)).join('\n') + '\n');
  fs.renameSync(logFile + '.tmp', logFile);
  console.log('Written. Start the server again on this folder.');
})().catch((e) => { console.error(e); process.exit(1); });
