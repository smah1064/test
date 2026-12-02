'use strict';

/**
 * «التسويق» stage 3: a small QR code maker for campaign links (docs/marketing/README.md §8: "a small QR encoder in our
 * own code or an npm package; no outside service"). ISO/IEC 18004: byte mode, error correction level M (about 15% of
 * the code can be damaged and still read), versions 1–10 (up to 213 bytes: enough for any link the shop makes). The
 * best of the eight masks is chosen by the standard's penalty rules. Pure: no store, no request.
 *
 *   matrix(text) → { size, version, mask, dark(x, y) → bool, isFunction(x, y) → bool }
 *   svg(text, { scale, margin }) → an SVG string (black on white, a quiet zone of 4 modules)
 *
 * Checked in test/marketing-qr.test.js: the error-correction bytes against the standard's worked example, the format
 * and version bits against its tables, and the drawn code read back to the same text with every block's check bytes
 * right.
 */

// Error correction level M: check bytes per block, and blocks, for versions 1–10 (index = version).
const ECC_PER_BLOCK = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
const BLOCKS = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
const MAX_VERSION = 10;
/** Level M in the format bits. */
const ECL_M = 0;

// ---------- Reed–Solomon over GF(256), polynomial 0x11D ----------
function gfMul(x, y) {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z & 0xff;
}
/** The generator polynomial's coefficients for `degree` check bytes (highest power first, leading 1 left out). */
function rsDivisor(degree) {
  const result = new Array(degree).fill(0);
  result[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < result.length; j++) {
      result[j] = gfMul(result[j], root);
      if (j + 1 < result.length) result[j] ^= result[j + 1];
    }
    root = gfMul(root, 0x02);
  }
  return result;
}
/** The check bytes of `data` for a divisor. */
function rsRemainder(data, divisor) {
  const result = new Array(divisor.length).fill(0);
  for (const b of data) {
    const factor = b ^ result.shift();
    result.push(0);
    divisor.forEach((coef, i) => { result[i] ^= gfMul(coef, factor); });
  }
  return result;
}

// ---------- Sizes ----------
/** Modules that carry data and check bytes in a version (everything but the function patterns). */
function rawDataModules(ver) {
  let result = (16 * ver + 128) * ver + 64;
  if (ver >= 2) {
    const numAlign = Math.floor(ver / 7) + 2;
    result -= (25 * numAlign - 10) * numAlign - 55;
    if (ver >= 7) result -= 36;
  }
  return result;
}
const dataCodewords = (ver) => Math.floor(rawDataModules(ver) / 8) - ECC_PER_BLOCK[ver] * BLOCKS[ver];
/** The centres of the alignment patterns along one side. */
function alignmentPositions(ver) {
  if (ver === 1) return [];
  const size = ver * 4 + 17;
  const numAlign = Math.floor(ver / 7) + 2;
  const step = Math.ceil((ver * 4 + 4) / (numAlign * 2 - 2)) * 2;
  const result = [6];
  for (let pos = size - 7; result.length < numAlign; pos -= step) result.splice(1, 0, pos);
  return result;
}

// ---------- Format and version bits ----------
/** The 15 format bits for level M and a mask (BCH code, then XOR 0x5412). */
function formatBits(mask) {
  const data = (ECL_M << 3) | mask;
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  return ((data << 10) | rem) ^ 0x5412;
}
/** The 18 version bits (versions 7 and up). */
function versionBits(ver) {
  let rem = ver;
  for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
  return (ver << 12) | rem;
}
const bit = (x, i) => ((x >>> i) & 1) !== 0;

// ---------- Masks ----------
const MASKS = [
  (x, y) => (x + y) % 2 === 0,
  (x, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

/** The data bytes with their check bytes, split in blocks and interleaved, as the code carries them. */
function codewords(bytes, ver) {
  // Byte mode: 0100, the length (8 bits up to version 9, 16 from 10), the bytes; then the end and the padding.
  const bits = [];
  const put = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
  put(0b0100, 4);
  put(bytes.length, ver < 10 ? 8 : 16);
  for (const b of bytes) put(b, 8);
  const capacity = dataCodewords(ver) * 8;
  put(0, Math.min(4, capacity - bits.length));
  put(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < capacity; pad ^= 0xec ^ 0x11) put(pad, 8);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((n, b) => (n << 1) | b, 0));
  // Blocks: the short ones first; each with its check bytes; then read across the blocks.
  const numBlocks = BLOCKS[ver];
  const eccLen = ECC_PER_BLOCK[ver];
  const raw = Math.floor(rawDataModules(ver) / 8);
  const numShort = numBlocks - (raw % numBlocks);
  const shortLen = Math.floor(raw / numBlocks);
  const divisor = rsDivisor(eccLen);
  const blocks = [];
  for (let i = 0, k = 0; i < numBlocks; i++) {
    const dat = data.slice(k, k + shortLen - eccLen + (i < numShort ? 0 : 1));
    k += dat.length;
    const ecc = rsRemainder(dat, divisor);
    if (i < numShort) dat.push(0);
    blocks.push(dat.concat(ecc));
  }
  const out = [];
  for (let i = 0; i < blocks[0].length; i++) {
    blocks.forEach((b, j) => { if (i !== shortLen - eccLen || j >= numShort) out.push(b[i]); });
  }
  return out;
}

/** The QR code of `text` (UTF-8): its modules. Throws when the text is too long for version 10. */
function matrix(text) {
  const bytes = [...Buffer.from(String(text), 'utf8')];
  let ver = 1;
  while (ver <= MAX_VERSION && 4 + (ver < 10 ? 8 : 16) + bytes.length * 8 > dataCodewords(ver) * 8) ver++;
  if (ver > MAX_VERSION) throw new Error('qrTooLong');
  const size = ver * 4 + 17;
  const mods = Array.from({ length: size }, () => new Array(size).fill(false));
  const fn = Array.from({ length: size }, () => new Array(size).fill(false));
  const set = (x, y, dark) => { mods[y][x] = dark; fn[y][x] = true; };
  // Timing patterns, finders (with their white edge), alignment patterns.
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const finder = (cx, cy) => {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (x >= 0 && x < size && y >= 0 && y < size) { const d = Math.max(Math.abs(dx), Math.abs(dy)); set(x, y, d !== 2 && d !== 4); }
      }
    }
  };
  finder(3, 3);
  finder(size - 4, 3);
  finder(3, size - 4);
  const pos = alignmentPositions(ver);
  const last = pos.length - 1;
  for (let i = 0; i < pos.length; i++) {
    for (let j = 0; j < pos.length; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(pos[i] + dx, pos[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
  }
  const drawFormat = (mask) => {
    const bits = formatBits(mask);
    for (let i = 0; i <= 5; i++) set(8, i, bit(bits, i));
    set(8, 7, bit(bits, 6));
    set(8, 8, bit(bits, 7));
    set(7, 8, bit(bits, 8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(bits, i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(bits, i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(bits, i));
    set(8, size - 8, true); // (the dark module)
  };
  drawFormat(0); // (reserves the format modules; drawn again with the chosen mask)
  if (ver >= 7) {
    const bits = versionBits(ver);
    for (let i = 0; i < 18; i++) {
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      set(a, b, bit(bits, i));
      set(b, a, bit(bits, i));
    }
  }
  // The data, two columns at a time from the right, up and down in turn (column 6 is the timing pattern).
  const data = codewords(bytes, ver);
  let k = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vert : vert;
        if (!fn[y][x] && k < data.length * 8) {
          mods[y][x] = bit(data[k >>> 3], 7 - (k & 7));
          k += 1;
        }
      }
    }
  }
  // The mask with the lowest penalty.
  const masked = (m) => mods.map((row, y) => row.map((v, x) => (fn[y][x] ? v : v !== MASKS[m](x, y))));
  let best = null;
  for (let m = 0; m < 8; m++) {
    drawFormat(m);
    const grid = masked(m);
    const score = penalty(grid);
    if (!best || score < best.score) best = { m, score, grid };
  }
  drawFormat(best.m);
  const grid = masked(best.m);
  return { size, version: ver, mask: best.m, dark: (x, y) => grid[y][x], isFunction: (x, y) => fn[y][x], rows: grid };
}

/** The standard's penalty for a drawn code (lower reads better): runs, 2×2 blocks, finder-like rows, balance. */
function penalty(grid) {
  const n = grid.length;
  let score = 0;
  const line = (get) => {
    let s = 0;
    let run = 1;
    for (let i = 1; i <= n; i++) {
      if (i < n && get(i) === get(i - 1)) run += 1;
      else { if (run >= 5) s += 3 + (run - 5); run = 1; }
    }
    // (1:1:3:1:1 dark-light pattern with four light modules on one side.)
    const seq = Array.from({ length: n }, (_, i) => get(i));
    for (let i = 0; i + 11 <= n; i++) {
      const a = [true, false, true, true, true, false, true, false, false, false, false];
      const b = [false, false, false, false, true, false, true, true, true, false, true];
      if (a.every((v, j) => seq[i + j] === v) || b.every((v, j) => seq[i + j] === v)) s += 40;
    }
    return s;
  };
  for (let y = 0; y < n; y++) score += line((x) => grid[y][x]);
  for (let x = 0; x < n; x++) score += line((y) => grid[y][x]);
  for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) { const c = grid[y][x]; if (c === grid[y][x + 1] && c === grid[y + 1][x] && c === grid[y + 1][x + 1]) score += 3; }
  const dark = grid.reduce((t, row) => t + row.filter(Boolean).length, 0);
  score += Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
  return score;
}

/** The code as an SVG: black modules on white, `margin` modules of quiet zone (4, as the standard asks). */
function svg(text, { scale = 8, margin = 4 } = {}) {
  const q = matrix(text);
  const full = q.size + margin * 2;
  let d = '';
  for (let y = 0; y < q.size; y++) for (let x = 0; x < q.size; x++) if (q.dark(x, y)) d += `M${x + margin} ${y + margin}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${full * scale}" height="${full * scale}" viewBox="0 0 ${full} ${full}" shape-rendering="crispEdges"><rect width="${full}" height="${full}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}

module.exports = { matrix, svg, codewords, rsDivisor, rsRemainder, formatBits, versionBits, dataCodewords, alignmentPositions, MASKS };
