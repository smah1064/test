'use strict';

// Metal calligraphy (owner, 30 Nov 2026): the ready designs (src/library-packs/metal-calligraphy.js). THE OWNER'S RULE:
// a verse is never changed, not one word fewer or more, not one letter or mark. So each verse must be the saved Tanzil
// text (src/quran/) exactly, pause marks included, compared as stored (no normalising), and locked in the editor.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { designs } = require('../src/library-packs/metal-calligraphy');

const verse = (f) => fs.readFileSync(path.join(__dirname, '../src/quran', f), 'utf8').trim();
const texts = (id) => designs.find((d) => d.id === id).items.filter((i) => i.kind === 'text').map((i) => i.text);

test('six designs, only on the metal product, in Arabic and English, each text within the library\'s 60 characters', () => {
  assert.deepStrictEqual(designs.map((d) => d.id), ['metal-ayat-al-kursi', 'metal-bismillah', 'metal-mashallah', 'metal-alhamdulillah', 'metal-family-ar', 'metal-family-en']);
  for (const d of designs) {
    assert.strictEqual(d.product, 'metalcalligraphy');
    assert.deepStrictEqual(d.products, ['metalcalligraphy']);
    assert.strictEqual(d.aspect, 0.75);
    for (const i of d.items) assert.ok(i.text.length >= 1 && i.text.length <= 60, `${d.id}: ${i.text}`);
  }
});

test('Ayat al-Kursi is al-Baqarah 2:255 complete and exact, «اللَّهُ» on top and the rest in order, locked', () => {
  assert.strictEqual(texts('metal-ayat-al-kursi').join(' '), verse('2-255.txt'));
  assert.strictEqual(verse('2-255.txt').split(/\s+/).length, 58, 'the verse as saved: 50 words and 8 pause marks');
  assert.ok(designs.find((d) => d.id === 'metal-ayat-al-kursi').items.every((i) => i.lock === true), 'the customer can\'t edit it');
  assert.strictEqual(texts('metal-ayat-al-kursi')[0].normalize('NFC'), 'اللَّهُ'.normalize('NFC'));
  assert.strictEqual(texts('metal-ayat-al-kursi').length, 10, '«اللَّهُ» and 9 lines');
});

test('Bismillah is al-Fatiha 1:1 complete, exact and locked; the two phrases are spelled as in the Quran text', () => {
  assert.strictEqual(texts('metal-bismillah').join(' '), verse('1-1.txt'));
  assert.ok(designs.find((d) => d.id === 'metal-bismillah').items.every((i) => i.lock === true));
  assert.ok(verse('1-2.txt').startsWith(texts('metal-alhamdulillah').join(' ')));
  assert.ok(verse('18-39.txt').includes(texts('metal-mashallah').join(' ')));
});

test('the saved verses carry their source and licence', () => {
  const readme = fs.readFileSync(path.join(__dirname, '../src/quran/README.txt'), 'utf8');
  assert.match(readme, /Tanzil/);
  assert.match(readme, /Creative Commons Attribution 3\.0/);
  // (Compared as Unicode does: a shadda and a fatha on one letter may be stored in either order.)
  assert.ok(verse('2-255.txt').normalize('NFC').startsWith('اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ'.normalize('NFC')));
});
