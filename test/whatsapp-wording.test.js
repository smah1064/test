'use strict';

// Owner's rule (28 Nov, QA #37): «واتساب», never «واتسابي», and the WhatsApp mark beside the word on its buttons.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const files = () => {
  const dir = path.join(__dirname, '..', 'public', 'js');
  return [...fs.readdirSync(dir).filter((f) => /^i18n.*\.js$/.test(f)).map((f) => path.join(dir, f)), path.join(__dirname, '..', 'src', 'i18n.js'), path.join(__dirname, '..', 'src', 'notify.js')];
};

test('no text says «واتسابي»', () => {
  for (const f of files()) {
    const lines = fs.readFileSync(f, 'utf8').split('\n');
    lines.forEach((l, i) => assert.ok(!/واتسابي/.test(l), `${path.basename(f)}:${i + 1}`));
  }
});

test('the WhatsApp buttons carry the mark (one rule for every WhatsApp button and link-button)', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'public', 'css', 'styles.css'), 'utf8');
  assert.match(css, /\.btn-whatsapp::before[^{]*\.btn\[href\*="wa\.me\/"\]::before[^{]*\{[^}]*mask/);
});
