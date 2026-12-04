'use strict';

// #228 (QA, 3 Dec): the editor's design library said "1 results" / «١ نتيجة». The count now has the one / two / few /
// many forms every other count has, and the editor picks them with POD.plural.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public/js', f), 'utf8');

test('the library search count reads "1 result", «نتيجة واحدة», «نتيجتين», «٣ نتايج», «١١ نتيجة»', () => {
  const src = read('i18n.js');
  const pick = (key) => { const m = new RegExp(`'${key.replace(/\./g, '\\.')}': \\['([^']*)', '([^']*)'\\]`).exec(src); assert.ok(m, key); return { en: m[1], ar: m[2] }; };
  assert.deepStrictEqual(pick('lib.count.one'), { en: '1 result', ar: 'نتيجة واحدة' });
  assert.deepStrictEqual(pick('lib.count.two'), { en: '2 results', ar: 'نتيجتين' });
  assert.deepStrictEqual(pick('lib.count.few'), { en: '{n} results', ar: '{n} نتايج' });
  assert.deepStrictEqual(pick('lib.count.many'), { en: '{n} results', ar: '{n} نتيجة' });
  assert.doesNotMatch(src, /'lib\.count': \[/, 'no single form left');
  assert.match(read('editor.js'), /POD\.plural\('lib\.count', r\.total\)/, 'the editor picks the form by the count');
});
