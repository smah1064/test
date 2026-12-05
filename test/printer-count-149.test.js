'use strict';

// #149 (last place): the printer's WhatsApp message wrote «*الكمية:* ١٠٠٠٠ نسخة (١٠٠ باكو، كل باكو ١٠٠)», five digits
// in a row, where the job card and the emails say «١٠٬٠٠٠». Now the message has the thousands mark too.
const test = require('node:test');
const assert = require('node:assert');
const { whatsappText } = require('../src/dispatch');
const { getProduct } = require('../src/products');

test('#149: the printer\'s message counts 10,000 copies with the thousands mark, Arabic and English', () => {
  const p = getProduct('bizcards');
  const size = p.sizes.find((z) => z.id === '100');
  const color = p.colors[0];
  const item = { id: 'i1', productId: 'bizcards', productName: p.name, color, size, copies: 100, quantities: [{ color, size, qty: 100 }], sides: [{ id: 'front', name: p.sides[0].name, process: 'paper' }] };
  const order = { id: 'o1', number: 1003, createdAt: new Date().toISOString(), items: [item], delivery: {} };
  for (const lang of ['ar', 'en']) {
    const text = whatsappText({ house: { name: 'مطبعة النور' }, order, item, design: { id: 'd1', productId: 'bizcards', sides: [{ id: 'front', name: p.sides[0].name }] }, files: [], note: '', lang, expires: new Date(Date.now() + 864e5).toISOString(), due: null });
    if (lang === 'ar') {
      assert.match(text, /١٠٬٠٠٠ نسخة/, text);
      assert.doesNotMatch(text, /١٠٠٠٠/, text);
    } else {
      assert.match(text, /10,000 copies/, text);
      assert.doesNotMatch(text, /10000/, text);
    }
  }
});
