'use strict';

// The metal rules (public/js/metal-rules.js): one piece, no thin parts, no narrow gaps, small holes filled.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const R = require('../public/js/metal-rules');
const F = require('../public/js/metal-frame');

const PPM = 4;
const mk = (w, h) => new Uint8Array(w * h);
const rect = (m, w, x0, y0, x1, y1, v = 1) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) m[y * w + x] = v; };
const disc = (m, w, h, cx, cy, r, v = 1) => { for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(h - 1, cy + r); y++) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(w - 1, cx + r); x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) m[y * w + x] = v; };
const ring = (m, w, h, cx, cy, ro, ri) => { disc(m, w, h, cx, cy, ro); disc(m, w, h, cx, cy, ri, 0); };
const pieces = (m, w, h) => R.components(m, w, h).list.length;
const frameRect = (m, w, h) => { rect(m, w, 0, 0, w, 20); rect(m, w, 0, h - 20, w, h); rect(m, w, 0, 0, 20, h); rect(m, w, w - 20, 0, w, h); };

test('components: 4-connected, corner-touching pixels are separate', () => {
  const m = mk(6, 6);
  m[0] = 1; m[7] = 1; // diagonal
  const c = R.components(m, 6, 6);
  assert.strictEqual(c.list.length, 2);
  assert.strictEqual(c.labels[1], -1);
  assert.deepStrictEqual(c.list[0].box, { x0: 0, y0: 0, x1: 0, y1: 0 });
  rect(m, 6, 3, 3, 5, 5);
  assert.strictEqual(R.components(m, 6, 6).list[2].area, 4);
});

test('a ring with a separate dot: 2 pieces, the link joins them into 1', () => {
  const w = 400;
  const h = 300;
  const m = mk(w, h);
  ring(m, w, h, 150, 150, 100, 70);
  disc(m, w, h, 150, 150, 20); // a dot inside the ring
  assert.strictEqual(pieces(m, w, h), 2);
  const l = R.links(m, w, h, { ppm: PPM, linkMm: 2.5 });
  assert.strictEqual(l.length, 1);
  assert.ok(l[0].lenPx > 20 && l[0].lenPx < 60, `short link, ${l[0].lenPx}`);
  assert.strictEqual(pieces(R.drawLinks(m, w, h, l, 2.5 * PPM), w, h), 1);
  assert.strictEqual(R.links(R.drawLinks(m, w, h, l, 10), w, h, { ppm: PPM }).length, 0);
});

test('dots join their own letter, the letters join each other, and only then the frame', () => {
  const w = 700;
  const h = 500;
  const m = mk(w, h);
  frameRect(m, w, h);
  rect(m, w, 200, 200, 320, 260); // letter A (piece 1)
  disc(m, w, h, 260, 160, 8); // its dot, 32 px above it
  rect(m, w, 360, 200, 480, 260); // letter B, 40 px from A
  const l = R.links(m, w, h, { ppm: PPM });
  assert.strictEqual(l.length, 3); // dot-A, A-B, and one to the frame
  const sorted = l.map((k) => k.lenPx).sort((a, b) => a - b);
  assert.ok(sorted[0] < 40 && sorted[1] <= 45, `dot and letters first: ${sorted}`);
  const dotLink = l.find((k) => k.a === 3 || k.b === 3 || k.a === 2 || k.b === 2);
  assert.ok(dotLink.lenPx < 40);
  assert.strictEqual(pieces(R.drawLinks(m, w, h, l, 10), w, h), 1);
});

test('a big piece is held by two links at least 30 mm apart', () => {
  const w = 900;
  const h = 700;
  const m = mk(w, h);
  frameRect(m, w, h);
  rect(m, w, 100, 250, 800, 450); // a word 175 × 50 mm at 4 px/mm (piece 1)
  const l = R.links(m, w, h, { ppm: PPM });
  assert.ok(l.length >= 2, `links ${l.length}`);
  const onWord = l.filter((k) => k.a === 1 || k.b === 1).map((k) => (k.a === 1 ? [k.x1, k.y1] : [k.x2, k.y2]));
  assert.ok(onWord.length >= 2);
  let far = false;
  for (const p of onWord) for (const q of onWord) if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= 30 * PPM) far = true;
  assert.ok(far, 'two ends at least 30 mm apart');
  assert.strictEqual(pieces(R.drawLinks(m, w, h, l, 10), w, h), 1);
  // A small word keeps just one link.
  const s = mk(w, h);
  frameRect(s, w, h);
  rect(s, w, 400, 300, 500, 360);
  assert.strictEqual(R.links(s, w, h, { ppm: PPM }).length, 1);
});

test('dust is ignored by links and one piece needs no links', () => {
  const m = mk(100, 100);
  rect(m, 100, 10, 10, 60, 60);
  m[90 * 100 + 90] = 1;
  assert.deepStrictEqual(R.links(m, 100, 100, { ppm: PPM, minAreaPx: 4 }), []);
});

test('thin spots: a 1 mm bar is thin, a 3 mm bar is not', () => {
  const w = 600;
  const h = 300;
  const m = mk(w, h);
  rect(m, w, 20, 50, 580, 50 + 3 * PPM); // 3 mm
  rect(m, w, 20, 200, 580, 200 + 1 * PPM); // 1 mm
  const t = R.thinSpots(m, w, h, { ppm: PPM, minLineMm: 2 });
  assert.ok(t.length >= 1);
  assert.ok(t.every((s) => s.y > 150), 'only the 1 mm bar');
  const ok = mk(w, h);
  rect(ok, w, 20, 50, 580, 50 + 3 * PPM);
  assert.deepStrictEqual(R.thinSpots(ok, w, h, { ppm: PPM, minLineMm: 2 }), []);
});

test('thin spots: curves and square blocks are not flagged', () => {
  const w = 400;
  const h = 400;
  const m = mk(w, h);
  ring(m, w, h, 200, 200, 150, 100); // 12.5 mm band
  rect(m, w, 190, 190, 215, 215); // a block
  disc(m, w, h, 200, 200, 8);
  assert.deepStrictEqual(R.thinSpots(m, w, h, { ppm: PPM, minLineMm: 2 }), []);
});

test('narrow gaps: a 1 mm slit between two blocks is a gap, a 3 mm one is not; the outside is not', () => {
  const w = 500;
  const h = 300;
  const mkPair = (gapMm) => {
    const m = mk(w, h);
    rect(m, w, 50, 50, 240, 250);
    rect(m, w, 240 + gapMm * PPM, 50, 450, 250);
    return m;
  };
  const bad = R.narrowGaps(mkPair(1), w, h, { ppm: PPM, minGapMm: 2 });
  assert.ok(bad.length >= 1);
  assert.ok(bad.every((g) => g.x > 230 && g.x < 250), 'the slit, not the outside');
  assert.deepStrictEqual(R.narrowGaps(mkPair(3), w, h, { ppm: PPM, minGapMm: 2 }), []);
  assert.deepStrictEqual(R.narrowGaps(mkPair(10), w, h, { ppm: PPM, minGapMm: 2 }), []);
  const one = mk(w, h);
  rect(one, w, 50, 50, 450, 250);
  assert.deepStrictEqual(R.narrowGaps(one, w, h, { ppm: PPM, minGapMm: 2 }), []);
});

test('small holes: a 1 mm enclosed hole is small and fillHoles closes it; a big hole and the outside are not', () => {
  const w = 300;
  const h = 300;
  const m = mk(w, h);
  rect(m, w, 20, 20, 280, 280);
  rect(m, w, 60, 60, 60 + PPM, 60 + PPM, 0); // 1 mm
  rect(m, w, 150, 150, 150 + 5 * PPM, 150 + 5 * PPM, 0); // 5 mm
  const s = R.smallHoles(m, w, h, { ppm: PPM, minHoleMm: 2 });
  assert.strictEqual(s.length, 1);
  assert.ok(Math.abs(s[0].x - 62) < 3 && Math.abs(s[0].y - 62) < 3);
  assert.strictEqual(s[0].area, 16);
  const f = R.fillHoles(m, w, h, s);
  assert.strictEqual(f[62 * w + 62], 1);
  assert.strictEqual(f[160 * w + 160], 0);
  assert.strictEqual(f[5 * w + 5], 0);
  assert.strictEqual(R.smallHoles(f, w, h, { ppm: PPM, minHoleMm: 2 }).length, 0);
  // A long thin enclosed slot is small too (width under the limit).
  const slot = mk(w, h);
  rect(slot, w, 20, 20, 280, 280);
  rect(slot, w, 60, 100, 200, 100 + PPM, 0);
  assert.strictEqual(R.smallHoles(slot, w, h, { ppm: PPM, minHoleMm: 2 }).length, 1);
});

test('analyse: a clean design is ok; loose pieces, thin bars and narrow gaps are reported; small holes do not block', () => {
  const w = 500;
  const h = 400;
  const base = mk(w, h);
  ring(base, w, h, 250, 200, 180, 150);
  rect(base, w, 230, 40, 270, 360);
  assert.strictEqual(R.analyse(base, w, h, { ppm: PPM }).ok, true);
  const loose = Uint8Array.from(base);
  disc(loose, w, h, 150, 200, 6);
  const a = R.analyse(loose, w, h, { ppm: PPM });
  assert.deepStrictEqual([a.pieces, a.loose, a.ok], [2, 1, false]);
  const thin = Uint8Array.from(base);
  rect(thin, w, 150, 200, 230, 200 + PPM);
  const b = R.analyse(thin, w, h, { ppm: PPM });
  assert.ok(b.thin.length >= 1 && !b.ok);
  const holey = Uint8Array.from(base);
  rect(holey, w, 240, 150, 240 + PPM, 150 + PPM, 0);
  const c = R.analyse(holey, w, h, { ppm: PPM });
  assert.strictEqual(c.smallHoles.length, 1);
  assert.strictEqual(c.ok, true);
});

test('a real frame from metal-frame.js with many bars and dots: analysed and linked in under 1.5 s', async () => {
  const W = 1200;
  const H = 1600; // 600 × 800 mm at 2 px/mm
  const ppm = 2;
  const frame = F.framePath('round', 600, 800, F.DEFAULTS, { s: ppm });
  let body = '';
  // Word-like bars (each a loose piece) with a row of dots above each.
  for (let row = 0; row < 8; row++) {
    const y = 660 + row * 90;
    body += `<rect x="300" y="${y}" width="600" height="20" rx="8"/>`;
    for (let k = 0; k < 14; k++) body += `<circle cx="${320 + k * 42}" cy="${y - 30}" r="${6 + (k % 3)}"/>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><path fill-rule="evenodd" d="${frame}"/>${body}</svg>`;
  const { data } = await sharp(Buffer.from(svg)).ensureAlpha().extractChannel(3).raw().toBuffer({ resolveWithObject: true });
  const mask = new Uint8Array(W * H);
  for (let i = 0; i < mask.length; i++) mask[i] = data[i] >= 128 ? 1 : 0;
  let ms = Infinity; // (the best of two runs: the suite runs files side by side)
  let a;
  let l;
  for (let k = 0; k < 2; k++) {
    const t0 = process.cpuUsage();
    a = R.analyse(mask, W, H, { ppm });
    l = R.links(mask, W, H, { ppm, linkMm: 2.5 });
    const u = process.cpuUsage(t0);
    ms = Math.min(ms, (u.user + u.system) / 1000); // CPU time, so other test files running side by side do not count
  }
  console.log(`analyse + links on ${W}x${H}: ${ms} ms, ${a.pieces} pieces, ${l.length} links`);
  assert.ok(a.pieces > 100, `pieces ${a.pieces}`);
  assert.ok(l.length >= a.pieces - 1);
  assert.strictEqual(R.components(R.drawLinks(mask, W, H, l, 2.5 * ppm), W, H).list.length, 1);
  assert.ok(ms < 1500, `${ms} ms`);
});
