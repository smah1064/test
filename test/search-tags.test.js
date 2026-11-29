'use strict';

// Search tags (owner's OK, 28 Nov): a season or occasion search lists, after the products named with the words, the
// products MADE FOR it (src/products.js MADE_FOR, in its order), then those that SUIT it, then those that only mention
// it. The safety net: the key searches below, in both languages, must keep their right products on top (the five the
// header shows), whatever products are added later.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { PRODUCTS, CATEGORIES } = require('../src/products');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'site-search.js'), 'utf8');
const block = SRC.slice(SRC.indexOf('// site-search:start'), SRC.indexOf('// site-search:end'));
const finder = vm.runInNewContext(`${block}\nmakeFinder`, { POD: { assetId: (p) => p.base || p.id } })(PRODUCTS.filter((p) => p.status !== 'hidden'), CATEGORIES); // (the shop lists no drafts: the Mashrabiya Lantern, 29 Nov)
const top = (q, n = 5) => finder(q).slice(0, n).map((p) => p.id);
const inTop = (q, want, n = 5) => {
  const got = top(q, n);
  for (const id of want) assert.ok(got.includes(id), `${q}: ${id} in the first ${n} (${got.join(', ')})`);
};

test('Ramadan: the lanterns and the Ramadan decorations in the first five, in Arabic and English', () => {
  for (const q of ['رمضان', 'ramadan', 'رمضان كريم', 'فانوس', 'فوانيس']) inTop(q, ['familyfanous', 'arabesquelantern']);
  for (const q of ['رمضان', 'ramadan']) inTop(q, ['tablecloth', 'ramadandecor', 'ramadanlight']);
  // What only mentions Ramadan (the door hanger, the favour tags) comes after what is made for it.
  const got = finder('رمضان').map((p) => p.id);
  assert.ok(got.indexOf('arabesquelantern') < got.indexOf('doorhanger'));
});

test('Eid, New Year, back to school, Halloween, Sham El-Nessim, companies: their products on top', () => {
  for (const q of ['العيد', 'عيد الفطر', 'eid', 'عيدية']) inTop(q, ['eidenvelopes']);
  for (const q of ['راس السنة', 'رأس السنة', 'new year']) inTop(q, ['calendar', 'deskcalendar']);
  for (const q of ['مدارس', 'مدرسة', 'school', 'back to school', 'دراسة']) inTop(q, ['namelabels', 'pencilcase', 'lunchbag']);
  for (const q of ['هالوين', 'halloween']) assert.ok(top(q).length >= 3, `${q}: ${top(q)}`);
  for (const q of ['شم النسيم', 'sham el nessim']) assert.ok(top(q).length >= 3, `${q}: ${top(q)}`);
  // (Products with «شركات» in their own names, the company envelopes and ID cards, come first: all five are for companies.)
  const byId = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));
  for (const q of ['شركات', 'شركة', 'corporate', 'company']) {
    for (const id of top(q)) assert.ok((byId[id].occasions || []).includes('corporate'), `${q}: ${id} is for companies (${top(q)})`);
  }
  for (const q of ['corporate', 'company']) inTop(q, ['bizcards', 'letterhead']);
  for (const q of ['كريسماس', 'christmas']) assert.ok(top(q).length >= 3, `${q}: ${top(q)}`);
});

test('the occasions people already searched keep their right products on top', () => {
  for (const q of ['عيد ميلاد', 'birthday']) assert.strictEqual(top(q)[0], 'invitations', q);
  inTop('birthday', ['caketopper']);
  for (const q of ['فرح', 'wedding']) assert.strictEqual(top(q)[0], 'weddingsign', q);
  for (const q of ['خطوبة', 'engagement']) inTop(q, ['engrtray']);
  for (const q of ['مولود', 'baby']) inTop(q, ['onesie', 'namepuzzle']);
  for (const q of ['عيد الأم', "mother's day"]) assert.deepStrictEqual(top(q, 3), ['mug', 'tshirt', 'cushion'], q);
});

test('every tag is one of the search\'s own words, and every tagged product exists', () => {
  const kit = SRC.slice(SRC.indexOf('// search-kit:start'), SRC.indexOf('// search-kit:end'));
  const S = vm.runInNewContext(`${kit}\nSEARCH`);
  for (const p of PRODUCTS) {
    for (const w of [...(p.occasions || []), ...(p.madeFor || [])]) assert.ok(S.query(w)[0].concepts.includes(w), `${p.id}: ${w}`);
    for (const w of p.madeFor || []) assert.ok(p.occasions.includes(w), `${p.id}: made for ${w}, so it suits it too`);
  }
  const made = PRODUCTS.filter((p) => p.madeFor && p.madeFor.length);
  assert.ok(made.length >= 40, `${made.length} products made for an occasion`);
});
