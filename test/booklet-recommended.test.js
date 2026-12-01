'use strict';

// Booklets (Management, 1 Dec 2026): the printer's machine arranges the pages for stapling itself, so the file with
// all pages in order is first and recommended, on the job card and in the send panel; the arranged file stays second.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

test('a booklet: «all pages in order» first and recommended, the stapling file second', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'admin.js'), 'utf8');
  assert.ok(src.includes("${['booklet-pdf', 'booklet-imposed', ...(item.pdfSource"), 'job card: in order first (marked recommended)');
  assert.ok(src.includes("if (item.paged) return ['booklet-pdf', 'booklet-imposed',"), 'send panel: in order first');
  assert.ok(src.includes("item.paged ? ['booklet-pdf'] :"), 'send panel: in order ticked');
  assert.ok(!src.includes("['booklet-imposed', 'booklet-pdf'"));
});
