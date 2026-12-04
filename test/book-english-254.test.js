'use strict';

// #254 A (owner, 4 Dec 2026): the kids' book page says the book is printed in English before the form,
// right under the blurb; the names hint then only says how to type them (no sentence said twice).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('the English line sits under the blurb, before the photo field, in both languages', () => {
  const html = read('public/book.html');
  const blurb = html.indexOf('id="bk-blurb"');
  const line = html.indexOf('id="bk-en-only"');
  const photo = html.indexOf('data-i18n="book.photo"');
  assert.ok(blurb > 0 && line > blurb && photo > line, 'blurb, then the line, then the photo field');
  assert.match(html, /<p class="small bk-en-only" id="bk-en-only" data-i18n="book.englishOnly"><\/p>/);
  const window = {};
  vm.runInNewContext(read('public/js/i18n.js'), { window });
  const S = window.POD_STRINGS;
  assert.deepStrictEqual([...S['book.englishOnly']], ['The book is printed in English.', 'الكتاب مطبوع بالإنجليزي.']);
  assert.doesNotMatch(S['book.englishHint'][0], /printed in English/);
  assert.doesNotMatch(S['book.englishHint'][1], /مطبوع بالإنجليزي/);
  assert.match(read('public/css/styles.css'), /\.bk-en-only \{/);
});
