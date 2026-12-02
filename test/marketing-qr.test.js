'use strict';

// «التسويق» stage 3: the QR maker (src/qr.js) checked against ISO/IEC 18004 without a camera: the error-correction
// bytes of the standard's worked example, the format and version bits of its tables, the fixed patterns, and every
// code read back (unmasked, in the standard's reading order, de-interleaved, each block's check bytes verified) to the
// exact text it was made from. (A phone scan by Management is the last check before printing.)
const test = require('node:test');
const assert = require('node:assert');
const Q = require('../src/qr');

test('error correction: the standard\'s worked example ("HELLO WORLD", version 1-M)', () => {
  const data = [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17];
  assert.deepStrictEqual(Q.rsRemainder(data, Q.rsDivisor(10)), [196, 35, 39, 119, 235, 215, 231, 226, 93, 23]);
});

test('format bits for level M and every mask, and version 7\'s bits, as the standard\'s tables', () => {
  const M = ['101010000010010', '101000100100101', '101111001111100', '101101101001011', '100010111111001', '100000011001110', '100111110010111', '100101010100000'];
  M.forEach((bits, mask) => assert.strictEqual(Q.formatBits(mask).toString(2).padStart(15, '0'), bits, `mask ${mask}`));
  assert.strictEqual(Q.versionBits(7).toString(2).padStart(18, '0'), '000111110010010100');
  assert.strictEqual(Q.versionBits(10).toString(2).padStart(18, '0'), '001010010011010011');
  assert.deepStrictEqual([1, 2, 7, 10].map(Q.dataCodewords), [16, 28, 124, 216], 'data bytes, level M');
  assert.deepStrictEqual(Q.alignmentPositions(7), [6, 22, 38]);
});

/** Reads a drawn code back to its text, as a reader does once it has the grid. */
function readBack(q) {
  const { size, version: ver } = q;
  // The format bits (first copy) say the level and the mask.
  const get = (x, y) => (q.dark(x, y) ? 1 : 0);
  let fmt = 0;
  for (let i = 0; i <= 5; i++) fmt |= get(8, i) << i;
  fmt |= get(8, 7) << 6;
  fmt |= get(8, 8) << 7;
  fmt |= get(7, 8) << 8;
  for (let i = 9; i < 15; i++) fmt |= get(14 - i, 8) << i;
  const mask = ((fmt ^ 0x5412) >>> 10) & 7;
  assert.strictEqual((fmt ^ 0x5412) >>> 13, 0, 'level M');
  // The second copy says the same.
  let fmt2 = 0;
  for (let i = 0; i < 8; i++) fmt2 |= get(size - 1 - i, 8) << i;
  for (let i = 8; i < 15; i++) fmt2 |= get(8, size - 15 + i) << i;
  assert.strictEqual(fmt2, fmt, 'both format copies');
  assert.strictEqual(get(8, size - 8), 1, 'the dark module');
  // The bits in reading order, unmasked.
  const bits = [];
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
        if (!q.isFunction(x, y)) bits.push(get(x, y) ^ (Q.MASKS[mask](x, y) ? 1 : 0));
      }
    }
  }
  const raw = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) raw.push(bits.slice(i, i + 8).reduce((n, b) => (n << 1) | b, 0));
  // De-interleave: level M's blocks for this version; short blocks first.
  const ECC = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26][ver];
  const NB = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5][ver];
  const numShort = NB - (raw.length % NB);
  const shortLen = Math.floor(raw.length / NB);
  const blocks = Array.from({ length: NB }, (_, i) => ({ data: [], ecc: [], len: shortLen - ECC + (i < numShort ? 0 : 1) }));
  let k = 0;
  for (let i = 0; i < shortLen - ECC + 1; i++) for (const b of blocks) if (i < b.len) b.data.push(raw[k++]);
  for (let i = 0; i < ECC; i++) for (const b of blocks) b.ecc.push(raw[k++]);
  for (const b of blocks) assert.deepStrictEqual(Q.rsRemainder(b.data, Q.rsDivisor(ECC)), b.ecc, 'each block\'s check bytes');
  const data = blocks.flatMap((b) => b.data);
  const dbits = data.flatMap((v) => Array.from({ length: 8 }, (_, i) => (v >>> (7 - i)) & 1));
  const take = (n) => dbits.splice(0, n).reduce((x, b) => (x << 1) | b, 0);
  assert.strictEqual(take(4), 0b0100, 'byte mode');
  const len = take(ver < 10 ? 8 : 16);
  const out = Buffer.from(Array.from({ length: len }, () => take(8)));
  return out.toString('utf8');
}

test('every code reads back to its own text: short and long links, every version up to 10, Arabic too', () => {
  const texts = ['https://ebda3.me/go/love-mugs', 'https://ebda3.me/go/sara', 'HELLO WORLD', 'https://ebda3.me/go/ابداع-رمضان', `https://ebda3.me/product?id=mug&utm_source=instagram&utm_medium=cpc&utm_campaign=${'x'.repeat(120)}`];
  const versions = new Set();
  for (const t of texts) {
    const q = Q.matrix(t);
    versions.add(q.version);
    assert.strictEqual(q.size, q.version * 4 + 17);
    assert.strictEqual(readBack(q), t, t);
  }
  for (let n = 1; n <= 210; n += 11) {
    const t = 'a'.repeat(n);
    const q = Q.matrix(t);
    versions.add(q.version);
    assert.strictEqual(readBack(q), t, `${n} characters, version ${q.version}`);
  }
  assert.ok(versions.has(1) && versions.has(10), [...versions].join(','));
  assert.throws(() => Q.matrix('a'.repeat(300)), /qrTooLong/);
});

test('the fixed patterns: the three finders, the timing lines, an alignment pattern', () => {
  const q = Q.matrix('https://ebda3.me/go/love-mugs');
  const n = q.size;
  const finder = (x0, y0) => {
    for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) {
      const ring = Math.max(Math.abs(x - 3), Math.abs(y - 3));
      assert.strictEqual(q.dark(x0 + x, y0 + y), ring !== 2, `finder at ${x0},${y0}`);
    }
  };
  finder(0, 0);
  finder(n - 7, 0);
  finder(0, n - 7);
  for (let i = 8; i < n - 8; i++) { assert.strictEqual(q.dark(i, 6), i % 2 === 0); assert.strictEqual(q.dark(6, i), i % 2 === 0); }
  if (q.version >= 2) assert.strictEqual(q.dark(n - 7, n - 7), true, 'the alignment pattern\'s centre');
  const svg = Q.svg('https://ebda3.me/go/x', { scale: 4 });
  assert.match(svg, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="\d+" height="\d+" viewBox="0 0 \d+ \d+"/);
});
