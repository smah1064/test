'use strict';

/*
 * #340 F7b (the black folder card, part two): the places the editor's source must keep to, checked without a browser (the behaviour itself is in
 * test/e2e/finish-black2.e2e.js). Management's approval, 6 Dec 2026; his rule of 5 Dec: no ink on black, words and text in hot foil only.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const editor = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'editor.js'), 'utf8');
const i18n = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'i18n.js'), 'utf8');

test('the tools add a part through addObject, which refuses a photo and gives a new part its starting finish on black (and nowhere else)', () => {
  const add = editor.slice(editor.indexOf('function addObject('), editor.indexOf('function blackPhotoRefused('));
  assert.ok(/finBlackCard\(\) && glossCfg\(\) && blackPhotoRefused\(obj\)\) return false/.test(add), 'a photo is refused before the part is added');
  assert.ok(add.indexOf('blackPhotoRefused(obj)') < add.indexOf('canvas.add(obj)'), 'before anything is added: no history step');
  assert.ok(add.indexOf('blackNewPart(obj)') > -1 && add.indexOf('blackNewPart(obj)') < add.indexOf('canvas.add(obj)'), 'the finish is set before the part is added (one history step holds it)');
  const part = editor.slice(editor.indexOf('function blackNewPart('), editor.indexOf('async function blackReadyAsk('));
  assert.ok(/!finBlackCard\(\)/.test(part) && /obj\.finish/.test(part), 'only on black, and a copy keeps its own finish');
  // the loads, undo, redo and switches never go through addObject / blackNewPart
  for (const fn of ['async function loadObjects(', 'async function stepHistory(']) {
    const i = editor.indexOf(fn);
    assert.ok(i > 0, fn);
    assert.ok(!editor.slice(i, i + 3000).includes('blackNewPart'), `${fn} gives no part a finish`);
  }
});

test('the Shapes tool on black does not make a finish-only spot UV shape; the upload stops when a photo is refused', () => {
  assert.ok(/st\.glossLayer && glossHere\(\) && !finBlackCard\(\)\) \{ obj\.finishOnly = true/.test(editor));
  assert.ok(/addObject\(fimg, \{ behindText: true \}\) === false\) return;/.test(editor));
});

test('the new word of F7b is in both languages and marked // ed:', () => {
  const line = i18n.split('\n').find((l) => l.includes("'finish.onePicture'"));
  assert.ok(line, 'finish.onePicture exists');
  assert.ok(/\/\/ ed:/.test(line), 'marked // ed:');
  assert.ok(line.includes('Your design is one picture') && line.includes('تصميمك صورة واحدة'));
});

test('the finish row on black: greyed «عادي» with black.tag, the clear note, no bin, the pickOne line follows finOnly', () => {
  const cards = editor.slice(editor.indexOf('function finishCardsHtml('), editor.indexOf('// ---- Choosing (B4)'));
  assert.ok(cards.includes("t('black.tag')") && cards.includes("t('black.clearNote')"));
  assert.ok(/finOnly\(o\) && !o\.finish\) notes\.push/.test(cards), 'waiting is finOnly, not only the flag');
  assert.ok(/o\.finishOnly && !onBlack/.test(cards), 'no bin card on black');
});

test('the pack-saving hints price the paper of each line and never pick a pack the black card does not take', () => {
  assert.ok(/function cheapestPacks\(total, sizes, colorId = st\.colorId\)/.test(editor));
  assert.ok(/const blackOff = /.test(editor) && /const packOk = /.test(editor));
  assert.ok(!/unitPrice\(l\.size\) \* l\.qty/.test(editor), 'a line is priced at its own paper');
});
