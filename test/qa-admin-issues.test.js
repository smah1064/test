'use strict';

// QA issues found in the dashboard on 28 Nov, fixed in the screens' own files (no browser, no server):
//  #13 Products → New product: a code like "QA Tee!" was turned into "qa-tee-" as it was typed and saved that way;
//  #14 Products → Photos: a file that isn't really a picture was refused by the server and the page said nothing;
//  #17 Ready designs → zip upload: the files that were left out (and why) were not listed.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
/** A piece of a screen's code (written at two spaces), to run on its own. */
function grab(src, re, what) {
  const m = src.match(re);
  assert.ok(m, `${what} in the code`);
  return m[0];
}
/** The strings a file adds to POD_STRINGS: { key: [en, ar] }. */
function strings(file) {
  const window = { POD_STRINGS: {} };
  const ctx = { window, Object, console };
  ctx.POD = { addStrings: (o) => Object.assign(window.POD_STRINGS, o) };
  vm.runInNewContext(read(file), ctx);
  return window.POD_STRINGS;
}

// ---------- #13: a new product's code ----------
const PM = read('js/admin-products.js');

test('#13 New product: a code that is not small letters, numbers and dashes (or starts or ends with a dash) is refused', () => {
  const ctx = {};
  vm.runInNewContext(`${grab(PM, / {2}const CODE_RE = [^\n]*\n/, 'CODE_RE')}${grab(PM, / {2}const codeOk = [^\n]*\n/, 'codeOk')}this.codeOk = codeOk;`, ctx);
  const { codeOk } = ctx;
  for (const ok of ['kids-cap', 'mug', 'a', 'x1', 'tee-2026', 'a-b-c', 'a'.repeat(40)]) assert.strictEqual(codeOk(ok), true, ok);
  for (const bad of ['', 'qa-tee-', '-qa-tee', '-', 'qa tee', 'qa-tee!', 'QA-Tee', 'كوب', 'a_b', 'a'.repeat(41), null, undefined]) assert.strictEqual(codeOk(bad), false, String(bad));
});

test('#13 New product: the code box only lowers capitals as typed (no character turned into a dash) and Create checks it', () => {
  const dlg = grab(PM, / {2}function newDialog\(from\) \{[\s\S]*?\n {2}\}\n/, 'newDialog');
  assert.doesNotMatch(dlg, /replace\(\/\[\^a-z0-9-\]\/g, '-'\)/, 'what is typed is not changed into dashes');
  assert.match(dlg, /if \(!codeOk\(id\)\)[\s\S]{0,200}t\('pm\.badCode'\)/, 'Create refuses a bad code with pm.badCode');
  // The box's own pattern agrees (no dash at the end).
  const pattern = dlg.match(/name="code"[^>]*pattern="([^"]+)"/)[1].replace(/\\\\/g, '\\');
  const re = new RegExp(`^(?:${pattern})$`, 'v');
  assert.strictEqual(re.test('qa-tee-'), false);
  assert.strictEqual(re.test('qa-tee'), true);
  const S = strings('js/i18n-admin-products.js');
  assert.match(S['pm.badCode'][0], /small English letters, numbers and dashes only \(for example: kids-cap\)/);
});
