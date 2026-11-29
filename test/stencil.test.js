'use strict';

// Photo to stencil (public/js/stencil.js; owner, 29 Nov 2026, via the CNC & Laser chat): the engine that turns a photo
// into one tone for an engraved plaque.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const sharp = require('sharp');
const { stencilData, otsu, edgeInk, trim, EDGE_BUSY } = require('../public/js/stencil');
const { logoColours } = require('../public/js/logo-check');

/** A light picture with a dark square, grain, a few dark specks and a pin hole in the square. */
function sample(w = 300, h = 200) {
  const data = new Uint8ClampedArray(w * h * 4);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const k = (y * w + x) * 4;
      const inSquare = x >= 100 && x < 200 && y >= 50 && y < 150;
      const hole = x === 150 && y === 100;
      const speck = (x === 20 && y === 20) || (x === 260 && y === 170);
      const v = (inSquare && !hole) || speck ? 40 : 220;
      const g = Math.round(v + (rnd() - 0.5) * 30);
      data[k] = data[k + 1] = data[k + 2] = g;
      data[k + 3] = 255;
    }
  }
  return { data, width: w, height: h };
}
const inkAt = (st, x, y) => st.data[(y * st.width + x) * 4 + 3] === 255;

test('otsu splits a two-tone histogram between its tones', () => {
  const hist = new Uint32Array(256);
  hist[40] = 500;
  hist[220] = 800;
  const t = otsu(hist);
  assert.ok(t > 40 && t < 220, String(t));
  assert.strictEqual(otsu(new Uint32Array(256)), 128, 'an empty picture');
});

test('the square is engraved, the background not, specks dropped, the pin hole filled; one tone', () => {
  const st = stencilData(sample());
  assert.strictEqual(st.width, 300);
  assert.ok(inkAt(st, 120, 70) && inkAt(st, 180, 130), 'the square');
  assert.ok(inkAt(st, 150, 100), 'its pin hole filled');
  assert.ok(!inkAt(st, 10, 10) && !inkAt(st, 20, 20) && !inkAt(st, 260, 170), 'no background, no specks');
  assert.ok(Math.abs(st.ink - (100 * 100) / (300 * 200)) < 0.01, `engraved share ${st.ink}`);
  // Only black or nothing.
  for (let i = 0; i < st.data.length; i += 4) assert.ok(st.data[i] === 0 && st.data[i + 1] === 0 && st.data[i + 2] === 0 && (st.data[i + 3] === 0 || st.data[i + 3] === 255));
});

test('a removed background (transparent) is never engraved; darker engraves more than lighter', () => {
  const img = sample();
  for (let y = 0; y < img.height; y++) for (let x = 0; x < 60; x++) { img.data[(y * img.width + x) * 4] = 0; img.data[(y * img.width + x) * 4 + 3] = 0; }
  const mid = stencilData(img);
  for (let y = 0; y < img.height; y++) for (let x = 0; x < 60; x++) assert.ok(!inkAt(mid, x, y));
  const photo = { data: new Uint8ClampedArray(256 * 4), width: 256, height: 1 };
  for (let i = 0; i < 256; i++) { photo.data[i * 4] = photo.data[i * 4 + 1] = photo.data[i * 4 + 2] = i; photo.data[i * 4 + 3] = 255; }
  const [light, middle, dark] = [-60, 0, 60].map((shift) => stencilData(photo, { shift }).ink);
  assert.ok(light < middle && middle < dark, `${light} ${middle} ${dark}`);
});

test('a real photo becomes a one-tone picture that passes the logo check, quickly', async () => {
  const { data, info } = await sharp(path.join(__dirname, '../public/img/lifestyle/mug.webp')).resize(900, 900, { fit: 'inside' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.ok(logoColours(data).photo, 'it is a photo before');
  const t0 = Date.now();
  const st = stencilData({ data, width: info.width, height: info.height });
  const ms = Date.now() - t0;
  assert.ok(ms < 3000, `${ms} ms`);
  const r = logoColours(st.data);
  assert.strictEqual(r.photo, false);
  assert.strictEqual(r.colours, 1);
  assert.ok(st.ink > 0.02 && st.ink < 0.98, `engraved share ${st.ink}`);
});

test('a busy background shows at the edge (so the window removes it); a logo on paper does not', async () => {
  assert.ok(edgeInk(stencilData(sample())) < EDGE_BUSY, 'a dark square on a light background');
  const { data, info } = await sharp(path.join(__dirname, '../public/img/lifestyle/mug.webp')).resize(600, 600, { fit: 'inside' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.ok(edgeInk(stencilData({ data, width: info.width, height: info.height })) > EDGE_BUSY, 'a mug on a table');
  assert.strictEqual(edgeInk({ data: new Uint8ClampedArray(0), width: 0, height: 0 }), 0);
});

test('trim keeps only the engraved part, with a small margin', () => {
  const st = stencilData(sample());
  const t = trim(st);
  // The square is 100 × 100 at (100, 50); a 2 % margin each side.
  assert.ok(t.width >= 100 && t.width <= 106 && t.height >= 100 && t.height <= 106, `${t.width} × ${t.height}`);
  const engraved = (x) => x.data.filter((v, i) => i % 4 === 3 && v).length;
  assert.strictEqual(engraved(t), engraved(st), 'nothing engraved is lost');
  const empty = { data: new Uint8ClampedArray(16), width: 2, height: 2, ink: 0 };
  assert.strictEqual(trim(empty), empty);
});
