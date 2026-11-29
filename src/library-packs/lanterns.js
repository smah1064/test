'use strict';

// The Ramadan lanterns (owner's request, 28 Nov 2026; drafts until priced): ready names for the engraved plaques,
// offered only on their own lantern (`products`). Everything is one engraved tone (no colours). The crescent and
// star (Family Fanous) and the two small ornaments (Arabesque Arch) are part of the lantern, so the designs hold
// only the name. Names are samples the customer replaces (sampleName).
//   Family Fanous: the family name on one or two lines (preview example «عائلة حسن»).
//   Arabesque Arch: one first name, kept compact so the arabesque shows round the plaque (example «لارا»).
const { T, D } = require('../library-dsl');

const categories = [];
const forProduct = (product, aspect, color = 'wood') => (id, category, en, ar, items) => D(id, category, en, ar, items, color, { product, aspect, products: [product] });
// Print areas (src/products.js): width / height.
const fanous = forProduct('familyfanous', 110 / 76);
const arch = forProduct('arabesquelantern', 84 / 25);
// Mashrabiya Lantern (a draft, 29 Nov): the round plaque's name area, 44 × 30 mm; offered only on this lantern.
const mashrabiya = forProduct('mashrabiyalantern', 44 / 30, 'sage'); // (its one colour: painted sage green)
// Mihrab Lantern (a draft, 29 Nov): the long plaque's name area, 70 × 16 mm, one line; offered only on this lantern.
const mihrab = forProduct('mihrablantern', 70 / 16, 'white'); // (its one colour: warm white)

const designs = [
  // ---------- Family Fanous: the family name under the crescent and star ----------
  fanous('lan-fanous-family-ar', 'ramadan', 'Family Fanous: عائلة حسن on two lines', 'فانوس العيلة: عائلة حسن على سطرين', [
    T('عائلة', 'El Messiri', 0.2, 0.5, 0.28, { weight: 'bold' }),
    T('حسن', 'Aref Ruqaa', 0.3, 0.5, 0.68, { weight: 'bold', sampleName: 'family' }),
  ]),
  fanous('lan-fanous-family-ar-line', 'ramadan', 'Family Fanous: عائلة حسن on one line', 'فانوس العيلة: عائلة حسن على سطر واحد', [
    T('عائلة حسن', 'Aref Ruqaa', 0.2, 0.5, 0.5, { weight: 'bold', sampleName: 'family', samplePart: 'حسن' }),
  ]),
  fanous('lan-fanous-beit-ar', 'ramadan', 'Family Fanous: بيت عائلة حسن', 'فانوس العيلة: بيت عائلة حسن', [
    T('بيت عائلة', 'El Messiri', 0.15, 0.5, 0.3, { weight: 'bold' }),
    T('حسن', 'Aref Ruqaa', 0.28, 0.5, 0.7, { weight: 'bold', sampleName: 'family' }),
  ]),
  fanous('lan-fanous-family-en', 'ramadan', 'Family Fanous: Hassan Family', 'فانوس العيلة: اسم العيلة إنجليزي', [
    T('Hassan', 'Playfair Display', 0.22, 0.5, 0.34, { weight: 'bold', sampleName: 'family' }),
    T('Family', 'Playfair Display', 0.15, 0.5, 0.72),
  ]),
  fanous('lan-fanous-the-en', 'ramadan', 'Family Fanous: The Hassans', 'فانوس العيلة: The Hassans', [
    T('The Hassans', 'Playfair Display', 0.16, 0.5, 0.5, { weight: 'bold', sampleName: 'family', samplePart: 'Hassans' }),
  ]),

  // ---------- Arabesque Arch: one first name on the small plaque ----------
  arch('lan-arch-name-ruqaa', 'ramadan', 'Arabesque lantern: لارا', 'فانوس الأرابيسك: لارا', [
    T('لارا', 'Aref Ruqaa', 0.32, 0.5, 0.5, { weight: 'bold', sampleName: 'name' }),
  ]),
  arch('lan-arch-name-messiri', 'ramadan', 'Arabesque lantern: لارا in El Messiri', 'فانوس الأرابيسك: لارا خط المسيري', [
    T('لارا', 'El Messiri', 0.27, 0.5, 0.5, { weight: 'bold', sampleName: 'name' }),
  ]),
  arch('lan-arch-name-en', 'ramadan', 'Arabesque lantern: Lara', 'فانوس الأرابيسك: Lara', [
    T('Lara', 'Playfair Display', 0.26, 0.5, 0.5, { weight: 'bold', sampleName: 'name' }),
  ]),
  arch('lan-arch-name-script', 'ramadan', 'Arabesque lantern: Lara in script', 'فانوس الأرابيسك: Lara خط يد', [
    T('Lara', 'Pacifico', 0.22, 0.5, 0.5, { sampleName: 'name' }),
  ]),

  // ---------- Mashrabiya Lantern: a name, a couple or a family name on the round plaque ----------
  mashrabiya('lan-mash-name-ar', 'ramadan', 'Mashrabiya lantern: سارة', 'فانوس المشربية: سارة', [
    T('سارة', 'Aref Ruqaa', 0.34, 0.5, 0.5, { weight: 'bold', sampleName: 'name' }),
  ]),
  mashrabiya('lan-mash-name-en', 'ramadan', 'Mashrabiya lantern: Sara', 'فانوس المشربية: Sara', [
    T('Sara', 'Playfair Display', 0.3, 0.5, 0.5, { weight: 'bold', sampleName: 'name' }),
  ]),
  mashrabiya('lan-mash-name-script', 'ramadan', 'Mashrabiya lantern: Sara in script', 'فانوس المشربية: Sara خط يد', [
    T('Sara', 'Pacifico', 0.28, 0.5, 0.5, { sampleName: 'name' }),
  ]),
  mashrabiya('lan-mash-couple-ar', 'ramadan', 'Mashrabiya lantern: سارة ويوسف', 'فانوس المشربية: سارة ويوسف', [
    T('سارة ويوسف', 'El Messiri', 0.2, 0.5, 0.5, { weight: 'bold', sampleName: 'names' }),
  ]),
  mashrabiya('lan-mash-family-ar', 'ramadan', 'Mashrabiya lantern: عيلة منصور on two lines', 'فانوس المشربية: عيلة منصور على سطرين', [
    T('عيلة', 'El Messiri', 0.2, 0.5, 0.3, { weight: 'bold' }),
    T('منصور', 'Aref Ruqaa', 0.3, 0.5, 0.66, { weight: 'bold', sampleName: 'family' }),
  ]),
  mashrabiya('lan-mash-the-en', 'ramadan', 'Mashrabiya lantern: The Mansours', 'فانوس المشربية: The Mansours', [
    T('The Mansours', 'Playfair Display', 0.15, 0.5, 0.5, { weight: 'bold', sampleName: 'family', samplePart: 'Mansours' }),
  ]),

  // ---------- Mihrab Lantern: a name, a couple or a family name on one line of the long plaque ----------
  mihrab('lan-mihrab-family-ar', 'ramadan', 'Mihrab lantern: عيلة منصور', 'فانوس المحراب: عيلة منصور', [
    T('عيلة منصور', 'Aref Ruqaa', 0.16, 0.5, 0.5, { weight: 'bold', sampleName: 'family', samplePart: 'منصور' }),
  ]),
  mihrab('lan-mihrab-couple-ar', 'ramadan', 'Mihrab lantern: يوسف ونور', 'فانوس المحراب: يوسف ونور', [
    T('يوسف ونور', 'El Messiri', 0.16, 0.5, 0.5, { weight: 'bold', sampleName: 'names' }),
  ]),
  mihrab('lan-mihrab-beit-ar', 'ramadan', 'Mihrab lantern: بيت منصور', 'فانوس المحراب: بيت منصور', [
    T('بيت منصور', 'Aref Ruqaa', 0.16, 0.5, 0.5, { weight: 'bold', sampleName: 'family', samplePart: 'منصور' }),
  ]),
  mihrab('lan-mihrab-name-ar', 'ramadan', 'Mihrab lantern: سارة', 'فانوس المحراب: سارة', [
    T('سارة', 'El Messiri', 0.2, 0.5, 0.5, { weight: 'bold', sampleName: 'name' }),
  ]),
  mihrab('lan-mihrab-the-en', 'ramadan', 'Mihrab lantern: The Mansours', 'فانوس المحراب: The Mansours', [
    T('The Mansours', 'Playfair Display', 0.12, 0.5, 0.5, { weight: 'bold', sampleName: 'family', samplePart: 'Mansours' }),
  ]),
  mihrab('lan-mihrab-couple-en', 'ramadan', 'Mihrab lantern: Yousef & Nour', 'فانوس المحراب: Yousef & Nour', [
    T('Yousef & Nour', 'Playfair Display', 0.11, 0.5, 0.5, { weight: 'bold', sampleName: 'names' }),
  ]),
];

module.exports = { categories, designs };
