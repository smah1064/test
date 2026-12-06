'use strict';

// «المخزن» → «ملصقات QR» and «التقارير»: the pure helpers of public/js/admin-warehouse-qr.js and admin-warehouse-rep.js
// (picture wh-9; W-54 to W-60). A label's QR holds the server's text (src/wh-labels.js qrText) and reads back as it: the
// SVG drawn on the screen and the printed sheet is decoded here by a small reader of its own (byte mode, error
// correction M); the labels picked become the server's requests (one number of copies each); the A4 sheet holds 21; the
// reports each person may open; a move's kind of note; a workshop's loss rate. The words are checked by test/wh-ui.test.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const labels = require('../src/wh-labels');
const whReports = require('../src/wh-reports');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const window = {};
const ctx = { window, Intl, Date, Math, JSON, Number, String, Object, Array, Set, Map, encodeURIComponent, decodeURIComponent };
vm.runInNewContext(read('public/vendor/qrcode-generator-1.4.4.js'), ctx);
window.qrcode = ctx.qrcode;
vm.runInNewContext(read('public/js/admin-warehouse-qr.js'), ctx);
vm.runInNewContext(read('public/js/admin-warehouse-rep.js'), ctx);
const Q = window.AdminWarehouseQr.helpers;
const R = window.AdminWarehouseRep.helpers;
const plain = (x) => JSON.parse(JSON.stringify(x));

// ---------- A small QR reader (ISO 18004: byte mode, versions 1–6, any error correction it is told) ----------
const BLOCKS_M = { 1: [1, 16], 2: [1, 28], 3: [1, 44], 4: [2, 32], 5: [2, 43], 6: [4, 27] }; // [blocks, data codewords each]
const ALIGN = { 2: 18, 3: 22, 4: 26, 5: 30, 6: 34 };
const MASKS = [
  (i, j) => (i + j) % 2 === 0, (i) => i % 2 === 0, (i, j) => j % 3 === 0, (i, j) => (i + j) % 3 === 0,
  (i, j) => (Math.floor(i / 2) + Math.floor(j / 3)) % 2 === 0, (i, j) => ((i * j) % 2) + ((i * j) % 3) === 0,
  (i, j) => (((i * j) % 2) + ((i * j) % 3)) % 2 === 0, (i, j) => (((i + j) % 2) + ((i * j) % 3)) % 2 === 0,
];
function decodeQr(rows) {
  const n = rows.length;
  const v = (n - 17) / 4;
  assert.ok(Number.isInteger(v) && v >= 1 && v <= 6, `version ${v}`);
  const dark = (r, c) => rows[r][c] === '1';
  // The finder patterns where they belong.
  for (const [r0, c0] of [[0, 0], [0, n - 7], [n - 7, 0]]) for (let r = 0; r < 7; r += 1) for (let c = 0; c < 7; c += 1) {
    const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3));
    assert.strictEqual(dark(r0 + r, c0 + c), ring !== 2, 'a finder pattern');
  }
  // The format: error correction and mask, read beside the top-left finder.
  let bits = 0;
  for (let i = 0; i < 15; i += 1) {
    const r = i < 6 ? i : i < 8 ? i + 1 : n - 15 + i;
    if (dark(r, 8)) bits |= 1 << i;
  }
  const fmt = (bits ^ 0x5412) >> 10;
  const ecl = fmt >> 3;
  const mask = fmt & 7;
  assert.strictEqual(ecl, 0, 'error correction M');
  // Which modules carry data.
  const used = Array.from({ length: n }, () => Array(n).fill(false));
  const take = (r0, c0, h, w) => { for (let r = Math.max(0, r0); r < Math.min(n, r0 + h); r += 1) for (let c = Math.max(0, c0); c < Math.min(n, c0 + w); c += 1) used[r][c] = true; };
  take(0, 0, 9, 9); take(0, n - 8, 9, 8); take(n - 8, 0, 8, 9);
  take(6, 0, 1, n); take(0, 6, n, 1);
  if (ALIGN[v]) take(ALIGN[v] - 2, ALIGN[v] - 2, 5, 5);
  const stream = [];
  let up = true;
  for (let c = n - 1; c > 0; c -= 2) {
    if (c === 6) c -= 1;
    for (let k = 0; k < n; k += 1) {
      const r = up ? n - 1 - k : k;
      for (const cc of [c, c - 1]) if (!used[r][cc]) stream.push(dark(r, cc) !== MASKS[mask](r, cc) ? 1 : 0);
    }
    up = !up;
  }
  const [nb, per] = BLOCKS_M[v];
  const words = [];
  for (let i = 0; i + 8 <= stream.length; i += 8) words.push(stream.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
  // (The data codewords come interleaved, one from each block in turn.)
  const blocks = Array.from({ length: nb }, () => []);
  for (let k = 0; k < nb * per; k += 1) blocks[k % nb].push(words[k]);
  const data = blocks.flat();
  const bitsOf = data.flatMap((w) => [7, 6, 5, 4, 3, 2, 1, 0].map((s) => (w >> s) & 1));
  let p = 0;
  const readN = (k) => { let x = 0; for (let i = 0; i < k; i += 1) x = (x << 1) | bitsOf[p++]; return x; };
  assert.strictEqual(readN(4), 4, 'byte mode');
  const len = readN(8);
  let out = '';
  for (let i = 0; i < len; i += 1) out += String.fromCharCode(readN(8));
  return out;
}

test('loads without a page: both parts give their helpers', () => {
  assert.strictEqual(typeof Q.qrSvg, 'function');
  assert.strictEqual(typeof R.reportsFor, 'function');
  assert.strictEqual(Q.PER_SHEET, 21, 'A4: 3 × 7 (picture wh-9)');
  assert.strictEqual(typeof window.qrcode, 'function');
});

test('W-54 a label\'s QR: the server\'s text, drawn as an SVG that reads back as it (and as the library made it)', () => {
  const cases = [['m-1', 'white|L'], ['carton 20:20', ''], ['m-ع', 'أسود|XL'], ['3f2b8c9e-1d2a-4b7c-9e0f-123456789abc', 'white|3XL'], ['8d1e4a7b-0c9f-4e3d-a2b1-fedcba987654', 'black|M']];
  for (const [m, vid] of cases) {
    const text = labels.qrText(m, vid);
    assert.strictEqual(Q.qrText(m, vid), text, 'the same text as the server');
    const svg = Q.qrSvg(text);
    assert.match(svg, /^<svg class="qr" aria-hidden="true" focusable="false" /);
    assert.doesNotMatch(svg, /width="\d+px"/, 'scalable: its size is the CSS\'s');
    const rows = plain(Q.svgModules(svg));
    assert.deepStrictEqual(rows, plain(Q.qrModules(text)), 'the SVG draws the library\'s modules');
    assert.strictEqual(decodeQr(rows), text, `${text} reads back`);
    assert.deepStrictEqual(labels.readQr(decodeQr(rows)), { materialId: m, variantId: vid });
  }
  assert.strictEqual(Q.qrSvg(''), '');
  assert.match(Q.qrSvg('WH1:x:', 'qr big'), /^<svg class="qr big"/);
});

test('copies typed in any digits: 1 to 50 (more is cut to 50), anything else refused', () => {
  assert.strictEqual(Q.copiesOf('3'), 3);
  assert.strictEqual(Q.copiesOf('١٢'), 12);
  assert.strictEqual(Q.copiesOf(' ۵ '), 5);
  assert.strictEqual(Q.copiesOf('80'), 50);
  for (const bad of ['', '0', '-1', '1.5', 'abc', null, undefined, '1e3']) assert.strictEqual(Q.copiesOf(bad), undefined, String(bad));
  assert.strictEqual(Q.countOf({ a: { x: 2, y: '٣' }, b: { '': 1 }, c: { z: 'no' } }), 6);
  assert.strictEqual(Q.countOf(null), 0);
});

test('the labels picked become the server\'s requests: one per item and number of copies; a whole item names no lines', () => {
  const all = (m) => ({ tee: ['white|M', 'white|L', 'black|M'], film: [''], mug: ['white|11oz'] })[m] || [];
  const urls = Q.requestsFor({ tee: { 'white|M': 2, 'black|M': 2, 'white|L': 5 }, film: { '': 3 }, mug: { 'white|11oz': 1 } }, { lang: 'en', all });
  assert.deepStrictEqual(plain(urls), [
    '/api/admin/warehouse/labels?materialId=tee&variantId=white%7CM&variantId=black%7CM&copies=2&lang=en',
    '/api/admin/warehouse/labels?materialId=tee&variantId=white%7CL&copies=5&lang=en',
    '/api/admin/warehouse/labels?materialId=film&copies=3&lang=en',
    '/api/admin/warehouse/labels?materialId=mug&copies=1&lang=en',
  ]);
  const whole = Q.requestsFor({ tee: { 'white|M': 1, 'white|L': 1, 'black|M': 1 } }, { all });
  assert.deepStrictEqual(plain(whole), ['/api/admin/warehouse/labels?materialId=tee&copies=1&lang=ar'], 'every line, the same copies');
  assert.deepStrictEqual(plain(Q.requestsFor({ tee: { 'white|M': 'x' } }, { all })), [], 'no number, no request');
  assert.deepStrictEqual(plain(Q.requestsFor({}, {})), []);
});

test('the labels come back in the order picked, each item\'s lines in its product\'s order', () => {
  const lab = (m, v) => ({ materialId: m, variantId: v });
  const got = [lab('tee', 'white|L'), lab('film', ''), lab('tee', 'black|M'), lab('tee', 'white|M'), lab('tee', 'white|M')];
  const out = Q.orderLabels(got, ['tee', 'film'], (m) => (m === 'tee' ? ['white|M', 'white|L', 'black|M'] : ['']));
  assert.deepStrictEqual(plain(out).map((l) => `${l.materialId}:${l.variantId}`), ['tee:white|M', 'tee:white|M', 'tee:white|L', 'tee:black|M', 'film:']);
});

test('the A4 sheet holds 21 (3 × 7); a label printer one sticker each', () => {
  assert.deepStrictEqual(plain(Q.sheetsOf(9)), { pages: 1, per: 21, blank: 12 }, '9 of 21 · the rest stay blank (the picture)');
  assert.deepStrictEqual(plain(Q.sheetsOf(21)), { pages: 1, per: 21, blank: 0 });
  assert.deepStrictEqual(plain(Q.sheetsOf(22)), { pages: 2, per: 21, blank: 20 });
  assert.deepStrictEqual(plain(Q.sheetsOf(0)), { pages: 0, per: 21, blank: 0 });
  assert.deepStrictEqual(plain(Q.sheetsOf(5, 'roll')), { pages: 5, per: 1, blank: 0 });
  const many = Array.from({ length: 45 }, (_, i) => i);
  assert.deepStrictEqual(plain(Q.pagesOf(many).map((p) => p.length)), [21, 21, 3]);
  assert.deepStrictEqual(plain(Q.pagesOf(many.slice(0, 3), 'roll').map((p) => p.length)), [1, 1, 1]);
});

test('searching folds Arabic as the server does', () => {
  for (const s of ['تيشيرت', 'أكريليك', 'كرتونة ٢٠', 'مَج']) assert.strictEqual(Q.fold(s), labels.fold(s), s);
});

test('W-56 the reports each person may open: the stock value with the prices tick, the count sheet with counting', () => {
  const who = (perms) => (p) => perms.includes(p);
  assert.deepStrictEqual(plain(R.reportsFor(who(['wh', 'wh.prices', 'wh.count']))), ['value', 'moves', 'ws', 'slow', 'sheet']);
  assert.deepStrictEqual(plain(R.reportsFor(who(['wh', 'wh.count', 'wh.qty']))), ['moves', 'ws', 'slow', 'sheet'], 'the storekeeper (W-14)');
  assert.deepStrictEqual(plain(R.reportsFor(who(['wh']))), ['moves', 'ws', 'slow']);
  assert.strictEqual(R.reportOf('value', ['moves', 'ws']), 'moves');
  assert.strictEqual(R.reportOf('ws', ['moves', 'ws']), 'ws');
  assert.strictEqual(R.reportOf('x', []), null);
});

test('the reports\' asks: the days of «الراكد» as the server takes them, a period, a month\'s first day', () => {
  assert.deepStrictEqual([R.slowDays(30), R.slowDays(3), R.slowDays(900), R.slowDays('x'), R.slowDays(0)], [30, 7, 365, 60, 60]);
  for (const d of R.SLOW_DAYS) assert.strictEqual(R.slowDays(d), d);
  assert.strictEqual(R.query({ materialId: 'a b', from: '2026-12-01', to: '', kind: null }), 'materialId=a%20b&from=2026-12-01');
  assert.strictEqual(R.monthStart('2026-12-03'), '2026-12-01');
  assert.strictEqual(R.monthStart('nope'), '');
  // (The period the server reads: the same days back.)
  assert.deepStrictEqual(whReports.periodOf({ from: R.monthStart('2026-12-03'), to: '2026-12-03' }), { from: '2026-12-01', to: '2026-12-03' });
});

test('W-57 a move\'s kind of note (the filter) and its words', () => {
  const g = (type, kind) => R.moveGroup({ type, kind });
  assert.deepStrictEqual([g('in', 'bill'), g('in', 'receipt'), g('out', 'use'), g('moved', 'transfer'), g('out', 'waste'), g('in', 'count'), g('out', 'count'), g('in', 'custReturn'), g('out', 'return'), g('out', 'charge'), g('in', 'x')],
    ['receipt', 'receipt', 'issue', 'moved', 'waste', 'count', 'count', 'return', 'return', 'charge', 'other']);
  for (const x of R.GROUPS) assert.notStrictEqual(x, 'other');
  const k = (type, kind) => R.moveKey({ type, kind });
  assert.deepStrictEqual([k('in', 'count'), k('out', 'count'), k('moved', 'transfer'), k('in', 'bill'), k('out', 'nope')], ['countIn', 'countOut', 'transfer', 'bill', 'other']);
  assert.deepStrictEqual(['main', 'h-1', 'w-s1', 'x', ''].map(R.placeKind), ['main', 'house', 'way', 'other', 'main']);
});

test('W-58 a workshop\'s loss: spoiled and missing out of what came back, as the server', () => {
  const r = { good: 17, unused: 0, spoiled: 2, missing: 1 };
  assert.strictEqual(R.lossOf(r), 15);
  assert.strictEqual(R.lossOf({ good: 0 }), null);
  const db = { stockNotes: [
    { id: 'ws', type: 'handover', partyId: 'h-1', date: '2026-12-01', status: 'back', lines: [{ materialId: 'm', qty: 20 }] },
    { id: 'wr', type: 'back', handoverId: 'ws', partyId: 'h-1', date: '2026-12-02', lines: [{ materialId: 'm', good: 17, spoiled: 2, missing: 1 }] },
  ] };
  const [row] = whReports.houseLosses(db, {});
  assert.strictEqual(R.lossOf(row), row.lossRate);
});
