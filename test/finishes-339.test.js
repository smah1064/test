'use strict';

// Management's decision #339 (5 Dec 2026): no black business cards (black is a real black card, on folders only, built
// later from its picture), and "let our team place it" is removed everywhere. Guards that what was taken out stays out.
// (`paperPrice` stays: a paper may still cost more, as the black folder card will.)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { PRODUCTS, paperPrice } = require('../src/products');

test('no black paper on business cards; no team fee on any product', () => {
  const biz = PRODUCTS.find((p) => p.id === 'bizcards');
  assert.ok(!biz.colors.some((c) => c.id === 'black' || /أسود/.test(c.name.ar)), 'no black business card');
  for (const p of PRODUCTS) assert.ok(!('glossTeamFee' in p), `${p.id} has no team fee`);
  assert.strictEqual(typeof require('../src/products').glossTeamFee, 'undefined');
});

test('paperPrice: a paper with a price adds it per pack; others add nothing', () => {
  const product = { colors: [{ id: 'white' }, { id: 'special', price: { 100: 40 } }, { id: 'flat', price: 5 }] };
  assert.strictEqual(paperPrice(product, 'white', '100'), 0);
  assert.strictEqual(paperPrice(product, 'special', '100'), 40);
  assert.strictEqual(paperPrice(product, 'special', '200'), 0);
  assert.strictEqual(paperPrice(product, 'flat', '100'), 5);
});

test('nothing of "let our team place it" is left in the server, the shop pages or the dashboard', () => {
  const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  const files = ['src/app.js', 'src/notify.js', 'src/roles.js', 'public/cart.html', 'public/order.html', 'public/js/proof-page.js', 'public/js/admin.js', 'public/js/admin-accounts.js', 'public/admin.html', 'public/js/i18n.js', 'public/js/i18n-review.js', 'public/js/i18n-admin-accounts.js'];
  for (const f of files) assert.doesNotMatch(read(f), /glossTeam|gloss-team-fee|gfee|deliveryAfterApproval|gloss\.team\./, f);
});
