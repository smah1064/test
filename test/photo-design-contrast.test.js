'use strict';

// The ready designs shown in the product photos (src/library-packs/photo-badges.js, photo-names.js) open in the
// editor on the colour their photo shows, and must open clean: none of their pictures or texts may trip the
// editor's "will hardly show on the … pieces" check (public/js/editor.js, check.inkOnColour) on that colour.
// Issue #6: the white leaf of `ph-windowstickers` on clear window vinyl was flagged, because clear vinyl counted as
// a near-white #e4eef3. Clear vinyl now counts as glass seen from the street (#b5c9cf, the shop's clear acrylic),
// on which white ink shows, as it does on a real shop window.
//
// The rule below is the editor's: linear-light contrast ratio under 1.6 against the piece colour; a drawing is lost
// when every colour in it is lost, a text when its own colour is. Products where the editor does not run the check
// (a fixed print surface, laser engraving, embroidery) are left out.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { PRODUCTS } = require('../src/products');

const lin = (hex) => {
  const m = /^#?([0-9a-f]{6})/i.exec(String(hex || ''));
  const c = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const x = lin(a); const y = lin(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const gammaLum = (hex) => {
  const n = parseInt(hex.slice(1, 7), 16);
  return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
};
const long = (h) => (h.length === 4 ? '#' + [...h.slice(1)].map((x) => x + x).join('') : h).toLowerCase();

/** The fill and stroke colours drawn in an SVG of public/. */
function svgColours(src) {
  const svg = fs.readFileSync(path.join(__dirname, '..', 'public', src), 'utf8');
  const found = [...svg.matchAll(/(?:fill|stroke)\s*[:=]\s*"?\s*(#[0-9a-f]{6}|#[0-9a-f]{3})\b/gi)].map((m) => long(m[1]));
  return [...new Set(found)];
}

const packs = ['photo-badges', 'photo-names'].flatMap((f) => require(`../src/library-packs/${f}`).designs);
const checked = (p) => p && !p.surface && !p.laser && !p.embroidery && !(p.methods || []).includes('embroidery');

test('every photo design opens without a "will hardly show" warning on the colour its photo shows', () => {
  const lost = [];
  let n = 0;
  for (const d of packs) {
    const p = PRODUCTS.find((x) => x.id === d.product);
    if (!checked(p)) continue;
    const g = p.colors.find((c) => c.id === d.color);
    assert.ok(g, `${d.id}: its colour ${d.color} is one of ${p.id}'s`);
    for (const i of d.items) {
      if (i.kind === 'image' && /\.svg$/.test(i.src)) {
        const cs = svgColours(i.src);
        n++;
        if (cs.length && cs.every((h) => ratio(h, g.hex) < 1.6)) lost.push(`${d.id}: ${i.src} (${cs.join(' ')}) on ${g.id} ${g.hex}`);
      } else if (i.kind === 'text' && /^#[0-9a-f]{6}$/i.test(i.fill || '') && !i.bg) {
        n++;
        if (ratio(i.fill, g.hex) < 1.6) lost.push(`${d.id}: text "${i.text}" ${i.fill} on ${g.id} ${g.hex}`);
      }
    }
  }
  assert.ok(n > 10, `checked ${n} pictures and texts`);
  assert.deepStrictEqual(lost, []);
});

test('window stickers: white ink shows on clear vinyl, dark ink still does, and white vinyl still warns for white art', () => {
  const p = PRODUCTS.find((x) => x.id === 'windowstickers');
  const by = (id) => p.colors.find((c) => c.id === id);
  for (const id of ['clear', 'clearin']) {
    const hex = by(id).hex;
    assert.ok(ratio('#ffffff', hex) >= 1.6, `white on ${id} ${hex}`);
    assert.ok(ratio('#16181d', hex) >= 1.6, `dark ink on ${id} ${hex}`);
    // Still a light colour for the catalogue (src/library.js isDark) and the editor's default ink (inkFor): the
    // same designs as before are offered on window stickers, and new text is dark.
    assert.ok(gammaLum(hex) >= 0.45, `${id} still counts as light`);
  }
  assert.strictEqual(by('clear').hex, by('clearin').hex);
  assert.ok(ratio('#ffffff', by('white').hex) < 1.6, 'white art on white vinyl is still flagged');
});
