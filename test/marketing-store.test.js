'use strict';

// «التسويق» stage 1: our own counter's files (src/analytics-store.js; docs/marketing/README.md §1 and §4).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { AnalyticsStore, summarize, merge, cairoDay } = require('../src/analytics-store');

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'pod-an-'));
const at = (iso) => Date.parse(iso);
const MIN = 60e3;

test('the day is Cairo\'s: 23:30 UTC on 30 Nov is already 1 Dec in Cairo', () => {
  assert.strictEqual(cairoDay(at('2026-11-30T21:59:00Z')), '2026-11-30');
  assert.strictEqual(cairoDay(at('2026-11-30T22:01:00Z')), '2026-12-01');
});

test('a visitor\'s key: the same all day, another the next Cairo day; IP and User-Agent never written', () => {
  const dir = tmp();
  let now = at('2026-12-01T10:00:00Z');
  const A = new AnalyticsStore({ dir, now: () => now, flushMs: 0 });
  const ip = '197.34.12.99';
  const ua = 'Mozilla/5.0 (Linux; Android 13) UniqueBrowser/77';
  const k1 = A.keyOf(ip, ua);
  now += 5 * 3600e3;
  assert.strictEqual(A.keyOf(ip, ua), k1, 'same day');
  assert.notStrictEqual(A.keyOf('197.34.12.98', ua), k1, 'another visitor');
  A.record({ k: k1, e: 'view', p: '/' });
  now = at('2026-12-01T22:30:00Z'); // 00:30 on 2 Dec in Cairo
  const k2 = A.keyOf(ip, ua);
  assert.notStrictEqual(k2, k1, 'a new day, a new key');
  A.record({ k: k2, e: 'view', p: '/' });
  A.flush();
  const all = fs.readdirSync(dir).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  assert.ok(!all.includes(ip) && !all.includes('UniqueBrowser'), 'no IP or User-Agent on disk');
  assert.ok(fs.existsSync(path.join(dir, 'salt-2026-12-01.txt')));
  // The day closes: totals only; its hits and its salt gone.
  A.closeDays({ force: true });
  const files = fs.readdirSync(dir).sort();
  assert.ok(files.includes('2026-12-01.json'));
  assert.ok(!files.includes('hits-2026-12-01.jsonl'), 'hits deleted');
  assert.ok(!files.includes('salt-2026-12-01.txt'), 'salt deleted');
  assert.ok(files.includes('hits-2026-12-02.jsonl') && files.includes('salt-2026-12-02.txt'), 'today stays open');
  const closed = JSON.parse(fs.readFileSync(path.join(dir, '2026-12-01.json'), 'utf8'));
  assert.ok(!JSON.stringify(closed).includes(k1), 'no visitor key in a closed day');
  assert.strictEqual(closed.uniques, 1);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('two copies of the app share the day\'s salt: the same visitor is one visitor', () => {
  const dir = tmp();
  const now = () => at('2026-12-01T10:00:00Z');
  const a = new AnalyticsStore({ dir, now, flushMs: 0 });
  const b = new AnalyticsStore({ dir, now, flushMs: 0 });
  assert.strictEqual(a.keyOf('1.2.3.4', 'x'), b.keyOf('1.2.3.4', 'x'));
  fs.rmSync(dir, { recursive: true, force: true });
});

test('visits vs unique visitors, page views, channels, devices, countries, the path to purchase', () => {
  const t0 = at('2026-12-01T08:00:00Z');
  const hits = [
    // Visitor A: from Instagram (a campaign), product, editor, cart; back 2 hours later with nothing: a second visit (direct).
    { k: 'A', t: t0, e: 'view', p: '/', c: 'instagram', m: 'dec-hoodies', $: 1, d: 'mobile', g: 'EG' },
    { k: 'A', t: t0 + 2 * MIN, e: 'view', p: '/product', i: 'hoodie', d: 'mobile', g: 'EG' },
    { k: 'A', t: t0 + 5 * MIN, e: 'view', p: '/editor', d: 'mobile', g: 'EG' },
    { k: 'A', t: t0 + 9 * MIN, e: 'cart', p: '/editor' },
    { k: 'A', t: t0 + 120 * MIN, e: 'view', p: '/cart', d: 'mobile', g: 'EG' },
    { k: 'A', t: t0 + 121 * MIN, e: 'checkout', p: '/cart' },
    // Visitor B: no referrer (WhatsApp and direct), one page, from Saudi Arabia on a computer.
    { k: 'B', t: t0 + 3 * MIN, e: 'view', p: '/', d: 'desktop', g: 'SA' },
    // Visitor C: Google, two products.
    { k: 'C', t: t0 + 10 * MIN, e: 'view', p: '/product', i: 'mug', c: 'google', d: 'mobile', g: 'EG' },
    { k: 'C', t: t0 + 11 * MIN, e: 'view', p: '/product', i: 'hoodie', d: 'mobile', g: 'EG' },
  ];
  const T = summarize(hits);
  assert.strictEqual(T.uniques, 3);
  assert.strictEqual(T.visits, 4, 'A came twice (2 hours apart)');
  assert.strictEqual(T.views, 7);
  assert.deepStrictEqual(T.channels, { instagram: { visits: 1, uniques: 1, paid: 1 }, direct: { visits: 2, uniques: 1, paid: 0 }, google: { visits: 1, uniques: 1, paid: 0 } });
  assert.deepStrictEqual(T.campaigns, { 'instagram|dec-hoodies': 1 });
  assert.deepStrictEqual(T.devices, { mobile: 2, desktop: 1 });
  assert.deepStrictEqual(T.countries, { EG: 2, SA: 1 });
  assert.deepStrictEqual(T.funnel, { product: 2, editor: 1, cart: 1, checkout: 1 });
  assert.deepStrictEqual(T.products, { hoodie: 2, mug: 1 });
  assert.strictEqual(T.pages['/product:hoodie'], 2);
  assert.strictEqual(T.pages['/'], 2);
  // Durations: A's first visit 9 minutes, its second 1 minute, B and C's first 0 and 1 minute.
  assert.strictEqual(T.duration, (9 + 1 + 0 + 1) * MIN);
});

test('closed days and month summaries add up; the period reads them', () => {
  const dir = tmp();
  let now = at('2026-11-29T10:00:00Z');
  const A = new AnalyticsStore({ dir, now: () => now, flushMs: 0 });
  const day = (k, p = '/') => A.record({ k, e: 'view', p, d: 'mobile', g: 'EG' });
  day('a'); day('b'); day('a', '/product');
  now = at('2026-11-30T10:00:00Z');
  day('a'); day('c');
  now = at('2026-12-01T10:00:00Z');
  day('z');
  A.closeDays({ force: true });
  const files = fs.readdirSync(dir).sort();
  assert.ok(files.includes('2026-11.json'), 'November is over: one summary');
  const nov = JSON.parse(fs.readFileSync(path.join(dir, '2026-11.json'), 'utf8'));
  assert.strictEqual(nov.uniques, 4, 'a month adds the days: a on two days counts twice');
  assert.strictEqual(nov.views, 5);
  assert.strictEqual(A.totals('2026-11-29', '2026-11-29').uniques, 2);
  assert.strictEqual(A.totals('2026-11-01', '2026-11-30').views, 5, 'the whole month from its summary');
  assert.strictEqual(A.totals('2026-11-30', '2026-12-01').uniques, 3, 'a closed day and today, still open');
  assert.strictEqual(A.totals(null, null).uniques, 5, 'since counting began');
  assert.strictEqual(A.firstDay(), '2026-11-29');
  // A hit after another copy closed the day: added to the day's totals.
  fs.appendFileSync(path.join(dir, 'hits-2026-11-30.jsonl'), `${JSON.stringify({ t: at('2026-11-30T20:00:00Z'), k: 'late', e: 'view', p: '/' })}\n`);
  A.closeDays({ force: true });
  assert.strictEqual(A.totals('2026-11-30', '2026-11-30').uniques, 3);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('a flood is capped: one visitor\'s hits in a day are limited', () => {
  const dir = tmp();
  const A = new AnalyticsStore({ dir, now: () => at('2026-12-01T10:00:00Z'), flushMs: 1e9 });
  let kept = 0;
  for (let i = 0; i < 1000; i++) if (A.record({ k: 'x', e: 'view', p: '/' })) kept++;
  assert.strictEqual(kept, 600);
  A.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

test('merge adds numbers at any depth', () => {
  assert.deepStrictEqual(merge({ a: 1, b: { c: 2 } }, { a: 2, b: { c: 3, d: 1 }, e: { f: 4 } }), { a: 3, b: { c: 5, d: 1 }, e: { f: 4 } });
});

// ---------- Review fixes (1 Dec) ----------
test('a salt already there is never replaced: every copy reads the same one', () => {
  const dir = tmp();
  const day = '2026-12-01';
  fs.writeFileSync(path.join(dir, `salt-${day}.txt`), 'a'.repeat(64));
  const A = new AnalyticsStore({ dir, now: () => at('2026-12-01T10:00:00Z'), flushMs: 0 });
  assert.strictEqual(A.saltOf(day), 'a'.repeat(64));
  assert.strictEqual(fs.readFileSync(path.join(dir, `salt-${day}.txt`), 'utf8'), 'a'.repeat(64));
  assert.deepStrictEqual(fs.readdirSync(dir).filter((f) => f.endsWith('.tmp')), [], 'no leftovers');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('two copies closing the same day count it once; a copy that finds it being closed waits', () => {
  const dir = tmp();
  let now = at('2026-11-30T10:00:00Z');
  const A = new AnalyticsStore({ dir, now: () => now, flushMs: 0 });
  const B = new AnalyticsStore({ dir, now: () => now, flushMs: 0 });
  A.record({ k: 'a', e: 'view', p: '/' });
  B.record({ k: 'b', e: 'view', p: '/' });
  now = at('2026-12-01T10:00:00Z');
  // B is closing it (its lock): A leaves it.
  fs.writeFileSync(path.join(dir, '2026-11-30.json.lock'), '');
  A.closeDays({ force: true });
  assert.ok(fs.existsSync(path.join(dir, 'hits-2026-11-30.jsonl')), 'left for the copy that holds the lock');
  fs.unlinkSync(path.join(dir, '2026-11-30.json.lock'));
  A.closeDays({ force: true });
  B.closeDays({ force: true });
  A.closeDay('2026-11-30');
  assert.strictEqual(A.totals('2026-11-30', '2026-11-30').uniques, 2, 'counted once');
  assert.deepStrictEqual(fs.readdirSync(dir).filter((f) => /closing|lock|^hits-2026-11-30/.test(f)), []);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('a step alone never starts a visit; a late hit into a closed day updates the month', () => {
  const t0 = at('2026-11-10T08:00:00Z');
  const T = summarize([{ k: 'A', t: t0, e: 'view', p: '/' }, { k: 'A', t: t0 + 45 * MIN, e: 'cart', p: '/editor' }, { k: 'B', t: t0, e: 'checkout', p: '/cart' }]);
  assert.strictEqual(T.visits, 1, 'the cart 45 minutes later is not a visit');
  assert.strictEqual(T.funnel.cart, 2, 'its step still counts');
  const dir = tmp();
  let now = at('2026-11-10T10:00:00Z');
  const A = new AnalyticsStore({ dir, now: () => now, flushMs: 0 });
  A.record({ k: 'a', e: 'view', p: '/' });
  now = at('2026-12-02T10:00:00Z');
  A.closeDays({ force: true });
  assert.strictEqual(A.totals('2026-11-01', '2026-11-30').views, 1);
  const later = Date.now() + 5000;
  fs.appendFileSync(path.join(dir, 'hits-2026-11-10.jsonl'), `${JSON.stringify({ t: at('2026-11-10T20:00:00Z'), k: 'z', e: 'view', p: '/' })}\n`);
  A.closeDays({ force: true });
  fs.utimesSync(path.join(dir, '2026-11-10.json'), later / 1000, later / 1000);
  A.closeDays({ force: true });
  assert.strictEqual(A.totals('2026-11-01', '2026-11-30').views, 2, 'the month summary follows the day');
  assert.strictEqual(A.totals('2010-01-01', '2026-11-30').views, 2, 'a period from long before counting began');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('today\'s file is read a piece at a time: lines added between two reads are counted', () => {
  const dir = tmp();
  const A = new AnalyticsStore({ dir, now: () => at('2026-12-01T10:00:00Z'), flushMs: 0 });
  A.record({ k: 'a', e: 'view', p: '/' });
  assert.strictEqual(A.totals('2026-12-01', '2026-12-01').views, 1);
  A.record({ k: 'b', e: 'view', p: '/' });
  fs.appendFileSync(path.join(dir, 'hits-2026-12-01.jsonl'), `${JSON.stringify({ t: at('2026-12-01T10:00:00Z'), k: 'c', e: 'view', p: '/' })}\n{"half`);
  assert.strictEqual(A.totals('2026-12-01', '2026-12-01').views, 3);
  fs.appendFileSync(path.join(dir, 'hits-2026-12-01.jsonl'), `":1}\n`);
  assert.strictEqual(A.totals('2026-12-01', '2026-12-01').uniques, 3, 'a broken line is skipped');
  fs.rmSync(dir, { recursive: true, force: true });
});
