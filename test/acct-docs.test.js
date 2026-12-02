'use strict';

// «الدفاتر» documentation check (Management's rule, 1 Dec 2026; docs/handoff/accounting.md «Documentation»):
// every books file opens with a comment saying what it is for, and is described in docs/accounting/how-it-works.md
// with every store.db collection and route it adds. A stage is not finished until its documentation is: this test
// fails as soon as a new file, collection or route is left out.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DOC = fs.readFileSync(path.join(ROOT, 'docs/accounting/how-it-works.md'), 'utf8');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
/** The books' own files: src/ledger.js, src/acct-*.js, public/js/admin-books*.js and its words and styles. */
function bookFiles() {
  const out = ['src/ledger.js'];
  for (const f of fs.readdirSync(path.join(ROOT, 'src'))) if (/^acct-.*\.js$/.test(f)) out.push(`src/${f}`);
  for (const f of fs.readdirSync(path.join(ROOT, 'public/js'))) if (/^(admin-books.*|i18n-admin-books.*|admin-mybox)\.js$/.test(f)) out.push(`public/js/${f}`);
  return out;
}

test('the four documents exist and are not empty', () => {
  for (const f of ['how-it-works.md', 'decisions.md', 'stages.md', 'glossary.md']) {
    const p = path.join(ROOT, 'docs/accounting', f);
    assert.ok(fs.existsSync(p), f);
    assert.ok(fs.readFileSync(p, 'utf8').length > 500, `${f} says something`);
  }
});

test('every books file starts with a comment saying what it is for', () => {
  for (const f of bookFiles()) {
    const body = read(f).replace(/^\s*'use strict';\s*/, '').trimStart();
    assert.ok(/^(\/\*|\/\/)/.test(body), `${f} opens with a comment`);
    const head = body.slice(0, 1500);
    assert.ok(head.length > 120, `${f}: the opening comment says what it is for`);
  }
});

test('every books file is described in how-it-works.md', () => {
  for (const f of bookFiles()) assert.ok(DOC.includes(`\`${f}\``), `${f} is in how-it-works.md`);
});

test('every route a books file adds is described in how-it-works.md and listed with its permission in src/roles.js', () => {
  const { ROUTES } = require('../src/roles');
  const seen = [];
  for (const f of bookFiles().filter((x) => x.startsWith('src/'))) {
    for (const m of read(f).matchAll(/app\.(get|post|put|patch|delete)\(\s*'([^']+)'/g)) {
      const key = `${m[1].toUpperCase()} ${m[2]}`;
      seen.push(key);
      assert.ok(DOC.includes(`\`${key}\``), `${key} (${f}) is in how-it-works.md`);
      assert.ok(ROUTES[key], `${key} is in src/roles.js ROUTES`);
    }
  }
  assert.ok(seen.length >= 10, 'the routes were found');
});

test('every store.db collection the books write is listed in ledger.COLLECTIONS or described, and every listed one is described', () => {
  const { COLLECTIONS } = require('../src/ledger');
  for (const c of COLLECTIONS) assert.ok(DOC.includes(`| \`${c}\` |`), `${c} has its row in how-it-works.md §3`);
  for (const f of bookFiles().filter((x) => x.startsWith('src/'))) {
    for (const m of read(f).matchAll(/\bdb\.([a-zA-Z]+)\s*(?:\|\|=|=(?!=)|\.push\()/g)) {
      const key = m[1];
      assert.ok(COLLECTIONS.includes(key) || DOC.includes(`\`${key}[]\``) || DOC.includes(`\`${key}\``), `db.${key} (written in ${f}) is described in how-it-works.md`);
    }
  }
});

test('decisions are numbered in order and none was erased', () => {
  const ds = read('docs/accounting/decisions.md');
  const nums = [...ds.matchAll(/^### D-(\d+)\./gm)].map((m) => Number(m[1]));
  assert.ok(nums.length >= 10);
  nums.forEach((n, i) => assert.strictEqual(n, i + 1, `D-${i + 1} is there, in order`));
});

test('the glossary names every fixed account of the chart', () => {
  const g = read('docs/accounting/glossary.md');
  const { FIXED, DEFAULT_CATEGORIES } = require('../src/ledger');
  for (const a of [...FIXED, ...DEFAULT_CATEGORIES]) assert.ok(g.includes(`| ${a.code} |`), `${a.code} is in the glossary`);
});

test('every posting rule in src/ledger.js points to its plan section', () => {
  const src = read('src/ledger.js');
  for (const fn of ['postOrders', 'postPayables', 'postCash', 'postManual']) {
    const at = src.indexOf(`function ${fn}(`);
    assert.ok(at > 0, fn);
    const before = src.slice(Math.max(0, at - 600), at);
    assert.ok(/§\d/.test(before), `${fn} has a comment with its plan section`);
  }
});
