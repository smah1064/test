#!/usr/bin/env node
'use strict';
/*
 * Seed 2, the direct edits (task 2026-12-04-admin-panel). Run with the server STOPPED, on the data folder:
 *
 *   node seed-2-dates.js <data folder> [--dry]
 *
 * The site stamps every record it makes with "now", and it keeps a few things it never lets the dashboard date. This
 * script moves only DATES (never an amount, a status, a name or a row) and adds the past days' visit hits:
 *   1. db.json finSettings.startDate  -> 5 Oct 2026 (the cash book's first day; the site sets it to the first day anyone opens
 *      «الخزنة والبنوك», which would hide every move before it).
 *   2. the warehouse's notes, and the stock lots and moves that belong to each, moved back to the story's days.
 *   3. the abandoned carts' designs (saved today, never ordered): created 3 to 14 days ago, so they count as abandoned.
 *   4. analytics/hits-<day>.jsonl for the 59 days before today: made-up visits from several sources with a weekly shape and a
 *      bump around the Black Friday week; the site's own code sums them into day files when it starts.
 * Running it twice changes nothing more (notes already moved are left; hits files already there are left).
 */
const fs = require('fs');
const path = require('path');
const dir = path.resolve(process.argv[2] || '');
if (!fs.existsSync(path.join(dir, 'db.json'))) { console.error('usage: node seed-2-dates.js <data folder> [--dry]'); process.exit(2); }
const DRY = process.argv.includes('--dry');
const TODAY = '2026-12-04';
const ago = (n) => new Date(Date.parse(TODAY + 'T12:00:00Z') - n * 864e5).toISOString().slice(0, 10);
const db = JSON.parse(fs.readFileSync(path.join(dir, 'db.json'), 'utf8'));
const report = {};
const count = (k) => { report[k] = (report[k] || 0) + 1; };

// 1. the cash book's start
db.finSettings = { ...(db.finSettings || {}), startDate: ago(60) };
count('finSettings.startDate');

// 2. warehouse notes and what belongs to them
const WHEN = { opening: 45, receipt: [14, 9, 8, 7], bulk: [6, 5, 4], waste: [6, 3], handover: [4, 3], back: [2], count: [3], issue: [1, 0], return: [0] };
const seen = {};
const dayFor = (n) => { const t = n.opening ? WHEN.opening : WHEN[n.type]; if (t == null) return null; if (!Array.isArray(t)) return t; seen[n.type] = seen[n.type] || 0; const v = t[seen[n.type] % t.length]; seen[n.type] += 1; return v; };
const stamp = (o, day) => { if (o.date) o.date = day; if (o.at) o.at = `${day}T${String(o.at).slice(11)}`; if (o.createdAt) o.createdAt = `${day}T${String(o.createdAt).slice(11)}`; };
for (const n of db.stockNotes || []) {
  if (n.date !== TODAY) continue;   // already moved (or made on another day)
  const k = dayFor(n);
  if (k == null || k === 0) continue;
  const day = ago(k);
  const mine = (x) => x.noteId === n.id || x.opening === n.id || String(x.id || '').startsWith(n.id);
  stamp(n, day);
  for (const l of db.stockLots || []) if (mine(l)) { stamp(l, day); count('stockLots'); }
  for (const m of db.stockMoves || []) if (mine(m)) { stamp(m, day); count('stockMoves'); }
  count('stockNotes');
}

// 3. abandoned carts
let a = 0;
let open2 = 0;
for (const d of Object.values(db.designs || {})) {
  if (d.orderId || !String(d.createdAt || '').startsWith(TODAY)) continue;
  if ((open2 += 1) <= 2) continue;   // two stay made today: «open» carts   // (seed 2's saved-and-never-ordered designs, all made today)
  const day = ago(3 + ((a * 2) % 12)); a += 1;
  d.createdAt = `${day}T${String(d.createdAt || '').slice(11) || '10:00:00.000Z'}`;
  count('designs.createdAt');
}

// 4. past visits
let seed = 20261204;
const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const pick = (list) => list[Math.floor(rnd() * list.length)];
const CH = [
  [{ c: 'instagram', m: 'friday', $: 0 }, 5], [{ c: 'instagram', m: 'friday', $: 1 }, 3], [{ c: 'facebook', m: 'school', $: 1 }, 3], [{ c: 'tiktok', m: 'design-video' }, 3],
  [{ c: 'google', m: 'mugs', $: 1 }, 2], [{ c: 'influencer', m: 'nour_test', r: 'nour_test' }, 2], [{ c: 'direct' }, 6], [{ c: 'search' }, 4],
];
const wheel = CH.flatMap(([x, w]) => Array(w).fill(x));
const PRODUCTS = ['mug', 'tshirt', 'hoodie', 'cap', 'poster', 'tote', 'couplemugs'];
const WORDS = ['مج', 'تيشيرت', 'هدية تخرج', 'كوزمتيك', 'بوستر', 'ماوس باد'];
const adir = path.join(dir, 'analytics');
fs.mkdirSync(adir, { recursive: true });
for (let n = 59; n >= 1; n -= 1) {
  const day = ago(n);
  const file = path.join(adir, `hits-${day}.jsonl`);
  if (fs.existsSync(file) || fs.existsSync(path.join(adir, `${day}.json`))) continue;
  const dow = new Date(day + 'T12:00:00Z').getUTCDay();
  const week = [0.8, 0.9, 1, 1, 1.1, 1.3, 1.2][dow];
  const bump = n >= 5 && n <= 9 ? 2.2 : n >= 10 && n <= 12 ? 1.4 : 1;
  const visits = Math.round((12 + (60 - n) * 0.35) * week * bump + rnd() * 6);
  const lines = [];
  for (let v = 0; v < visits; v += 1) {
    const k = `s2-${day}-${v}`;
    const ch = pick(wheel);
    let t = Date.parse(`${day}T${String(8 + Math.floor(rnd() * 14)).padStart(2, '0')}:${String(Math.floor(rnd() * 60)).padStart(2, '0')}:00Z`);
    const base = { k, d: rnd() < 0.72 ? 'mobile' : rnd() < 0.8 ? 'desktop' : 'tablet', g: rnd() < 0.93 ? 'EG' : 'XX' };
    const hit = (o) => { lines.push(JSON.stringify({ t, ...o })); t += 20000 + Math.floor(rnd() * 90000); };
    hit({ ...base, e: 'view', p: '/', ...(ch.c !== 'direct' ? { c: ch.c } : {}), ...(ch.m ? { m: ch.m } : {}), ...(ch.r ? { r: ch.r } : {}), ...(ch.$ ? { $: 1 } : {}) });
    const deep = rnd();
    if (deep < 0.7) { const p = pick(PRODUCTS); hit({ k, e: 'view', p: '/product', i: p }); }
    if (deep < 0.45) hit({ k, e: 'view', p: '/editor' });
    if (deep < 0.3) hit({ k, e: 'cart', p: '/cart' });
    if (deep < 0.14) hit({ k, e: 'checkout', p: '/checkout' });
    if (rnd() < 0.12) hit({ k, e: 'search', p: '/', s: pick(WORDS), n: rnd() < 0.3 ? 0 : 5 });
    if (rnd() < 0.07) hit({ k, e: 'wa', p: '/' });
  }
  if (!DRY) fs.writeFileSync(file, lines.join('\n') + '\n');
  count('analytics hits files');
}
if (!DRY) fs.writeFileSync(path.join(dir, 'db.json'), JSON.stringify(db, null, 2));
console.log((DRY ? 'DRY RUN, nothing written. ' : '') + 'Moved: ' + JSON.stringify(report));
