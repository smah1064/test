'use strict';

// QA #31: a calendar sent to a printing house gives the printed sheet and the number of sheets, not the art area.
const test = require('node:test');
const assert = require('node:assert');
const dispatch = require('../src/dispatch');

const desk = { widthIn: 10.5 / 2.54, heightIn: 14.8 / 2.54, bleedIn: 2 / 25.4 };
const wall = { widthIn: 29.7 / 2.54, heightIn: 42 / 2.54, bleedIn: 2 / 25.4 };

test('desk calendar: each sheet twice the art width, 13 sheets (cover + 12 months)', () => {
  assert.strictEqual(dispatch.calendarSheetsText('deskcalendar', desk, 'ar'), 'كل ورقة ٢١ × ١٤٫٨ سم، ١٣ ورقة (غلاف + ١٢ شهر)');
  assert.strictEqual(dispatch.calendarSheetsText('deskcalendar', desk, 'en'), 'each sheet 21 × 14.8 cm, 13 sheets (cover + 12 months)');
});

test('wall calendar: the picture card and the 12 month sheets, 13 pages', () => {
  const en = dispatch.calendarSheetsText('calendar', wall, 'en');
  assert.match(en, /^picture card 29\.7 × 42 cm \+ 12 month sheets [\d.]+ × [\d.]+ cm \(13 pages\)$/);
  assert.match(dispatch.calendarSheetsText('calendar', wall, 'ar'), /^كارت الصورة ٢٩٫٧ × ٤٢ سم \+ ١٢ ورقة شهور .+ \(١٣ صفحة\)$/);
});

test('other products: nothing (their print areas stay as they are)', () => {
  assert.strictEqual(dispatch.calendarSheetsText('tshirt', { widthIn: 12, heightIn: 16 }, 'en'), '');
});

test('the WhatsApp message for a desk calendar says the sheet, not "each sheet 10.5 × 14.8"', () => {
  const order = { number: 'POD-1014', items: [{}], customer: {} };
  const item = { position: 1, productId: 'deskcalendar', productName: { en: 'Desk calendar', ar: 'نتيجة مكتب' }, color: { name: { en: 'White', ar: 'أبيض' } }, size: { label: { en: 'One', ar: 'واحدة' } }, quantity: 1, sides: [] };
  const design = { productId: 'deskcalendar', sides: [{ id: 'front', name: { en: 'Each sheet', ar: 'كل ورقة' }, ...desk }] };
  const text = dispatch.whatsappText({ house: { name: 'X' }, order, item, design, files: [], note: '', lang: 'ar', expires: '2026-12-05' });
  assert.match(text, /كل ورقة ٢١ × ١٤٫٨ سم، ١٣ ورقة/);
  assert.ok(!/١٠٫٥ × ١٤٫٨/.test(text), text);
});
