'use strict';

// Metal calligraphy wall art (owner, 30 Nov 2026, via the CNC & Laser chat; docs/metal-calligraphy-plan.md): the ready
// designs, offered only on that product. PLACEHOLDERS until licensed calligraphy is bought or commissioned (never
// another seller's drawing): set in the shop's free fonts (Amiri, Aref Ruqaa, El Messiri, Playfair Display, all SIL
// OFL). THE OWNER'S RULE (30 Nov): a verse is never changed, not one word fewer or more, not one letter or mark.
// So every verse is complete and is the Tanzil text exactly, its pause marks (ۚ ۗ ۖ) included, read from
// src/quran/ and never typed here; only its line breaks are ours. The customer can't edit a verse (`lock`).
// test/metal-designs.test.js checks it letter for letter; someone who reads the Quran checks the designs too.
// «ما شاء الله» and «الحمد لله» are phrases of remembrance, offered as phrases, not as verses.
// Laid out for the round frame, the smallest of the three (a ring of the panel's width at the bottom, the space above
// it open): the lettering sits inside the ring, so it fits the arch and the rectangle too. Lines reach out to the ring
// where they can, so they join it; the editor bridges the rest (public/js/metal.js).
// Positions: fractions of the 3 : 4 panel (x of the width, y of the height); sizes: the letters' font size as a
// fraction of the width.
const fs = require('fs');
const path = require('path');
const { T, D } = require('../library-dsl');

const categories = [];
const metal = (id, category, en, ar, items) => D(id, category, en, ar, items, 'black', { product: 'metalcalligraphy', aspect: 0.75, products: ['metalcalligraphy'] });

// The Quran text is never typed here: it is read from the saved Tanzil text (src/quran/<surah>-<ayah>.txt), so every
// letter and mark is exactly the source's, in its own order, the pause marks (ۚ ۗ ۖ) included.
const words = (file) => fs.readFileSync(path.join(__dirname, '..', 'quran', file), 'utf8').trim().split(/\s+/);
const KURSI = words('2-255.txt');
const BISMILLAH = words('1-1.txt');
const HAMD = words('1-2.txt');
const KAHF = words('18-39.txt');
const at = (list, first, n) => list.slice(first, first + n).join(' ');
// (The phrases, spelled as in the Quran text.)
const MASHALLAH = (() => { const i = KAHF.findIndex((w, k) => w === 'مَا' && KAHF[k + 1] === 'شَاءَ'); return at(KAHF, i, 3); })();

// Ayat al-Kursi (al-Baqarah 2:255), complete: «اللَّهُ» rising above the ring, the rest of the verse inside it in 9
// lines (y, how many words and marks; fitted to the ring with Amiri at 0.0692 = 41.5 mm, each line within the library's
// 60 characters, a pause mark kept with the word before it).
const KURSI_LINES = [[0.3167, 4], [0.3919, 6], [0.4671, 9], [0.5423, 8], [0.6176, 7], [0.6928, 8], [0.7680, 6], [0.8432, 6], [0.9184, 3]];
const kursiLines = (() => {
  let k = 1;
  return KURSI_LINES.map(([y, n]) => { const line = at(KURSI, k, n); k += n; return [y, line]; });
})();

const designs = [
  metal('metal-ayat-al-kursi', 'islamic', 'Ayat al-Kursi', 'آية الكرسي', [
    T(KURSI[0], 'Amiri', 0.3, 0.5, 0.15, { weight: 'bold', lock: true }),
    ...kursiLines.map(([y, line]) => T(line, 'Amiri', 0.0692, 0.5, y, { weight: 'bold', lock: true })),
  ]),
  metal('metal-bismillah', 'islamic', 'Bismillah', 'بسم الله الرحمن الرحيم', [
    T(at(BISMILLAH, 0, 2), 'Amiri', 0.17, 0.5, 0.53, { weight: 'bold', lock: true }),
    T(at(BISMILLAH, 2, 2), 'Amiri', 0.17, 0.5, 0.72, { weight: 'bold', lock: true }),
  ]),
  metal('metal-mashallah', 'islamic', 'Mashallah', 'ما شاء الله', [
    T(MASHALLAH, 'Aref Ruqaa', 0.26, 0.5, 0.62, { weight: 'bold' }),
  ]),
  metal('metal-alhamdulillah', 'islamic', 'Alhamdulillah', 'الحمد لله', [
    T(at(HAMD, 0, 2), 'Aref Ruqaa', 0.3, 0.5, 0.62, { weight: 'bold' }),
  ]),
  metal('metal-family-ar', 'family', 'Family name in Arabic: عائلة حسن', 'اسم العيلة: عائلة حسن', [
    T('عائلة', 'El Messiri', 0.13, 0.5, 0.5, { weight: 'bold' }),
    T('حسن', 'Aref Ruqaa', 0.32, 0.5, 0.68, { weight: 'bold', sampleName: 'family' }),
  ]),
  metal('metal-family-en', 'family', 'Family name in English: The Hassans', 'اسم العيلة إنجليزي: The Hassans', [
    T('The Hassans', 'Playfair Display', 0.13, 0.5, 0.62, { weight: 'bold', sampleName: 'family', samplePart: 'Hassans' }),
  ]),
];

module.exports = { categories, designs };
