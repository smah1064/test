'use strict';

// Times in the small dashboard files are shown in Cairo time, whatever the browser's own time zone (QA #64).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const FILES = ['admin-uploads.js', 'admin-products.js', 'admin-preview.js', 'admin-photo-product.js'];

test('every date shown in the small dashboard files names its time zone (Cairo, or UTC for a plain day)', () => {
  for (const f of FILES) {
    const src = fs.readFileSync(path.join(__dirname, '../public/js', f), 'utf8');
    // Each call's arguments, up to its closing parenthesis.
    const calls = [...src.matchAll(/\.toLocale(?:Date|Time)?String\(/g)].map((m) => {
      let depth = 1;
      let i = m.index + m[0].length;
      for (; i < src.length && depth; i++) depth += src[i] === '(' ? 1 : src[i] === ')' ? -1 : 0;
      return src.slice(m.index, i);
    }).filter((call) => call.includes('{'));
    assert.ok(calls.length, `${f}: has dates`);
    for (const call of calls) assert.match(call, /timeZone: '(Africa\/Cairo|UTC)'/, `${f}: ${call.slice(0, 160)}`);
  }
});
