'use strict';

// Owner's wording rule (issue #41): in words people read, the people who run the shop are «الإدارة» /
// "Management", never «صاحب الموقع» / «أصحاب الموقع», nor "the owner", "an owner", "shop owner" or a
// bare "Owner". Code (the `owner` role id, keys, comments) keeps its names; only the texts are checked.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const JS = path.join(__dirname, '../public/js');
const AR_BAD = /صاحب الموقع|أصحاب الموقع|صاحب موقع|اصحاب الموقع/;
const EN_BAD = [/\b(the|an|shop) owners?\b/i, /^Owner\b/];
const ARABIC = /[؀-ۿ]/;

/** Every public/js/i18n*.js file. */
const files = fs.readdirSync(JS).filter((f) => /^i18n.*\.js$/.test(f)).sort();

/** Each text as [where, english, arabic]. */
function texts() {
  const out = [];
  for (const f of files) {
    // (Each file on its own, so a text a later file replaces is still checked.)
    const window = { POD_STRINGS: {} };
    vm.runInNewContext(fs.readFileSync(path.join(JS, f), 'utf8'), { window, localStorage: { getItem: () => null, setItem() {} } }, { filename: f });
    for (const [k, v] of Object.entries(window.POD_STRINGS)) if (Array.isArray(v)) out.push([`public/js/${f} ${k}`, v[0], v[1]]);
  }
  const { MESSAGES, FIELDS } = require('../src/i18n.js');
  for (const [name, table] of [['MESSAGES', MESSAGES], ['FIELDS', FIELDS]]) {
    for (const [k, v] of Object.entries(table)) out.push([`src/i18n.js ${name}.${k}`, v.en, v.ar]);
  }
  const roles = require('../src/roles.js');
  for (const [k, v] of Object.entries(roles.ROLE_NAMES)) out.push([`src/roles.js ROLE_NAMES.${k}`, v.en, v.ar]);
  for (const [k, v] of Object.entries(roles.ROUTES)) if (v && v.label) out.push([`src/roles.js ROUTES[${k}].label`, v.label.en, v.label.ar]);
  return out;
}

test('the texts are found (every i18n file, the server messages, the role names)', () => {
  const all = texts();
  assert.ok(files.includes('i18n.js') && files.includes('i18n-admin-roles.js') && files.length > 10, files.join(', '));
  assert.ok(all.length > 3000, `found ${all.length} texts`);
  assert.ok(all.some(([w]) => w.startsWith('src/i18n.js MESSAGES.')));
});

test('Arabic texts say «الإدارة», never «صاحب الموقع» / «أصحاب الموقع»', () => {
  const bad = [];
  for (const [where, en, ar] of texts()) {
    for (const s of [en, ar]) if (typeof s === 'string' && AR_BAD.test(s)) bad.push(`${where}: ${s}`);
  }
  assert.deepStrictEqual(bad, []);
});

test('English texts say "Management", never "the owner", "an owner", "shop owner" or "Owner"', () => {
  const bad = [];
  for (const [where, en, ar] of texts()) {
    for (const s of [en, ar]) {
      if (typeof s !== 'string' || (s === ar && ARABIC.test(s))) continue;
      if (EN_BAD.some((re) => re.test(s))) bad.push(`${where}: ${s}`);
    }
  }
  assert.deepStrictEqual(bad, []);
});

test('the role and its approval words read «الإدارة» / "Management"', () => {
  const roles = require('../src/roles.js');
  assert.deepStrictEqual(roles.ROLE_NAMES.owner, { en: 'Management', ar: 'الإدارة' });
  assert.strictEqual(roles.ROLES[0], 'owner', 'the role id itself stays');
  const window = { POD_STRINGS: {} };
  vm.runInNewContext(fs.readFileSync(path.join(JS, 'i18n-admin-roles.js'), 'utf8'), { window });
  const S = JSON.parse(JSON.stringify(window.POD_STRINGS));
  assert.deepStrictEqual(S['role.owner'], ['Management', 'الإدارة']);
  assert.deepStrictEqual(S['ap.sent'], ['Sent to Management for approval: {summary}', 'اتبعت للإدارة للموافقة: {summary}']);
  assert.deepStrictEqual(S['ap.waitingHere'], ['Sent for approval: waiting for Management', 'اتبعت للموافقة: مستني الإدارة']);
});
