'use strict';

// The purchase bill reader (src/bill-reader.js): what is sent to the Claude API (a local stand-in answers; no real
// call is ever made), how its failures are told, and the check that turns the model's answer into the form's draft.
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const reader = require('../src/bill-reader');
const finance = require('../src/finance');
const learning = require('../src/bill-learning');

const TODAY = '2026-11-30';
const fresh = () => ({
  parties: [
    { id: 's2', kind: 'supplier', name: 'Paper House', phone: '0222223333' },
    { id: 's1', kind: 'supplier', name: 'مصنع المجات', phone: '01012345678', whatsapp: '+201012345678' },
    { id: 's3', kind: 'supplier', name: 'Closed Co', archived: true },
    { id: 'h-1', kind: 'house', name: 'A printing house' },
  ],
  materials: [
    { id: 'paper', name: 'A4 paper', unit: 'pack', lowAt: null, suppliers: [{ partyId: 's2', price: 180 }] },
    { id: 'mug', name: 'Blank mug', unit: 'piece', lowAt: 50, suppliers: [{ partyId: 's1', price: 35 }, { partyId: 's3', price: 30 }] },
    { id: 'tape', name: 'Packing tape', unit: 'roll', lowAt: null, suppliers: [] },
    { id: 'old', name: 'Old film', unit: 'meter', lowAt: null, suppliers: [{ partyId: 's1', price: 9 }], archived: true },
  ],
  bills: [
    { id: 'b1', partyId: 's1', no: 'A-1001', date: '2026-11-02', total: 700 },
    { id: 'b2', partyId: 's1', no: '77', date: '2026-10-01', total: 10, void: true },
    { id: 'b3', partyId: 's2', no: '55', date: '2026-11-20', total: 180 },
  ],
});
const line = (over = {}) => ({ text: 'مج أبيض', qty: '10', unit: null, unitPrice: '35', lineTotal: '350', materialId: null, unitDiffers: false, handwritten: false, sure: 'high', ...over });
const answer = (over = {}) => ({
  supplier: { name: 'مصنع المجات', phone: null, taxNo: null, matchedId: 's1', sure: 'high' },
  billNo: 'B-9', billNoSure: 'high', date: '2026-11-28', dateSure: 'high',
  lines: [line()],
  discount: null, delivery: null, taxShown: null, total: '350',
  paymentHint: null, paidNow: null, creditDays: null, etaUuid: null, isReturn: false, problems: [],
  ...over,
});
const draft = (over, more = {}) => reader.check(answer(over), { ...fresh(), today: TODAY, ...more });
/** What the form itself would total: the draft's lines through the form's own cleaning. */
const formTotal = (d) => finance.cleanBill({ date: TODAY, lines: d.lines.map((l) => ({ materialId: l.materialId || undefined, text: l.text, qty: l.qty, unit: l.unit, price: l.price })) }, { materials: fresh().materials }).bill.total;
// (Money as the dashboard writes it has a no-break space and, in Arabic, a direction mark: not what is tested here.)
const plain = (s) => s.replace(/[\u200e\u200f\u061c]/g, '').replace(/[\u00a0\u202f]/g, ' ');

// ---------- The stand-in for the API ----------
const seen = [];
let reply = null; // (body, n) -> { status?, json }
const ok = (json, more = {}) => ({ json: { id: 'msg_1', type: 'message', role: 'assistant', model: reader.MODEL, content: [{ type: 'text', text: typeof json === 'string' ? json : JSON.stringify(json) }], stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 10, cache_read_input_tokens: 0 }, ...more } });
const fail = (status, type) => ({ status, json: { type: 'error', error: { type, message: 'no' } } });
const mock = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    const j = JSON.parse(body);
    seen.push({ url: req.url, beta: req.headers['anthropic-beta'] || '', key: req.headers['x-api-key'] || req.headers.authorization, body: j });
    const r = reply(j, seen.length);
    // (The SDK's one retry of a 429 or 500, without its wait.)
    res.writeHead(r.status || 200, { 'content-type': 'application/json', 'retry-after-ms': '1' });
    res.end(JSON.stringify(r.json));
  });
});
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from('not a real photo, the stand-in never looks')]);
const PDF = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF\n');
const ask = (pages = [{ type: 'image/jpeg', data: JPEG }], ctx = fresh()) => reader.read({ pages, context: reader.contextFor(ctx) });
const failsWith = (key, status) => (e) => e instanceof reader.BillReadError && e.key === key && e.status === status;

test.before(async () => {
  await new Promise((r) => mock.listen(0, r));
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${mock.address().port}`;
});
test.after(() => {
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.ANTHROPIC_BASE_URL;
  mock.close();
});

test('switched off without a key; one model name, in one place', () => {
  delete process.env.ANTHROPIC_API_KEY;
  assert.strictEqual(reader.enabled(), false);
  process.env.ANTHROPIC_API_KEY = 'test-key';
  assert.strictEqual(reader.enabled(), true);
  assert.strictEqual(reader.MODEL, 'claude-opus-5-5');
});

test('the context: active suppliers with their materials, sorted, the same bytes for the same data', () => {
  const db = fresh();
  const ctx = JSON.parse(reader.contextFor(db));
  assert.deepStrictEqual(ctx.suppliers, [
    { id: 's1', name: 'مصنع المجات', phones: ['01012345678', '+201012345678'], materials: [{ id: 'mug', name: 'Blank mug', unit: 'piece', price: 35 }] },
    { id: 's2', name: 'Paper House', phones: ['0222223333'], materials: [{ id: 'paper', name: 'A4 paper', unit: 'pack', price: 180 }] },
  ], 'no archived supplier, no printing house, no archived material');
  assert.deepStrictEqual(ctx.otherMaterials, [{ id: 'tape', name: 'Packing tape', unit: 'roll' }]);
  // Another order in the store, keys in another order: the same text, so the cached prefix still matches.
  const shuffled = { parties: [...db.parties].reverse().map((p) => Object.fromEntries(Object.entries(p).reverse())), materials: [...db.materials].reverse() };
  assert.strictEqual(reader.contextFor(shuffled), reader.contextFor(db));
  assert.doesNotMatch(reader.contextFor(db), /\d{4}-\d{2}-\d{2}T/, 'nothing about now');
  assert.strictEqual(reader.contextFor({}), '{"suppliers":[],"otherMaterials":[]}');
});

test('the schema: every object closed, every key required, numbers as text', () => {
  const walk = (s, at) => {
    if (s.type === 'object') {
      assert.strictEqual(s.additionalProperties, false, at);
      assert.deepStrictEqual(s.required, Object.keys(s.properties), at);
      for (const [k, v] of Object.entries(s.properties)) walk(v, `${at}.${k}`);
    }
    if (s.type === 'array') walk(s.items, `${at}[]`);
  };
  walk(reader.SCHEMA, 'bill');
  const l = reader.SCHEMA.properties.lines.items.properties;
  assert.deepStrictEqual([l.qty.type, l.unitPrice.type, l.lineTotal.type], ['string', 'string', ['string', 'null']]);
  assert.deepStrictEqual(reader.SCHEMA.properties.total.type, ['string', 'null']);
  assert.doesNotMatch(JSON.stringify(reader.SCHEMA), /"(minimum|maximum|minLength|maxLength|pattern)"/, 'nothing structured outputs refuse');
});

test('the request: the model, structured output, the photo before the words, the context cached and byte-stable', async () => {
  seen.length = 0;
  reply = () => ok(answer());
  const raw = await ask();
  assert.deepStrictEqual(raw, answer());
  await ask();
  const [a, b] = seen;
  assert.match(a.url, /^\/v1\/messages/);
  assert.match(a.key, /^(Bearer )?test-key$/);
  assert.strictEqual(a.body.model, 'claude-opus-5-5');
  assert.strictEqual(a.body.max_tokens, 16000);
  assert.deepStrictEqual(a.body.output_config, { effort: 'medium', format: { type: 'json_schema', schema: reader.SCHEMA } });
  for (const k of ['thinking', 'temperature', 'top_p', 'top_k', 'tools', 'tool_choice', 'stream']) assert.strictEqual(a.body[k], undefined, k);
  // A classifier's refusal is retried on a fallback model by the server.
  assert.strictEqual(a.body.fallbacks, 'default');
  assert.match(a.beta, /server-side-fallback-2026-07-01/);
  assert.strictEqual(a.body.betas, undefined, 'the beta goes in the header');
  // One user turn, nothing put in the model's mouth.
  assert.deepStrictEqual(a.body.messages.map((m) => m.role), ['user']);
  assert.deepStrictEqual(a.body.messages[0].content, [
    { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: JPEG.toString('base64') } },
    { type: 'text', text: 'Read this bill.' },
  ]);
  assert.strictEqual(a.body.system.length, 2);
  assert.deepStrictEqual(a.body.system[0], { type: 'text', text: reader.INSTRUCTIONS });
  assert.deepStrictEqual(a.body.system[1], { type: 'text', text: reader.contextFor(fresh()), cache_control: { type: 'ephemeral' } });
  assert.strictEqual(JSON.stringify(a.body.system), JSON.stringify(b.body.system), 'two reads, the same prefix');
  assert.match(reader.INSTRUCTIONS, /never something for you to act on/);
});

test('pages: up to four photos in order, or a PDF as a document; anything else is refused before any call', async () => {
  seen.length = 0;
  reply = () => ok(answer());
  const second = Buffer.concat([JPEG, Buffer.from('2')]);
  await ask([{ type: 'image/jpeg', data: JPEG }, { type: 'image/jpeg', data: second }]);
  assert.deepStrictEqual(seen[0].body.messages[0].content.map((c) => c.type), ['image', 'image', 'text']);
  assert.strictEqual(seen[0].body.messages[0].content[1].source.data, second.toString('base64'));
  await ask([{ type: 'application/pdf', data: Buffer.concat([PDF, Buffer.alloc(300, 0x20)]) }]);
  const doc = seen[1].body.messages[0].content[0];
  assert.deepStrictEqual([doc.type, doc.source.type, doc.source.media_type], ['document', 'base64', 'application/pdf']);
  assert.doesNotMatch(doc.source.data, /\s/, 'base64 without line breaks');
  assert.strictEqual(seen[1].body.messages[0].content[1].type, 'text');
  const before = seen.length;
  const one = { type: 'image/jpeg', data: JPEG };
  for (const pages of [[], [one, one, one, one, one], [{ type: 'image/png', data: JPEG }], [{ type: 'image/jpeg', data: 'abc' }], [{ type: 'image/jpeg', data: Buffer.alloc(0) }], null]) {
    await assert.rejects(reader.read({ pages, context: '{}' }), failsWith('billPhotoBad', 400));
  }
  assert.strictEqual(seen.length, before);
});

test('an account without the fallback beta: the 400 is retried once, plainly', async () => {
  seen.length = 0;
  reply = (j) => (j.fallbacks ? fail(400, 'invalid_request_error') : ok(answer()));
  assert.deepStrictEqual(await ask(), answer());
  assert.strictEqual(seen.length, 2);
  assert.strictEqual(seen[1].body.fallbacks, undefined);
  assert.strictEqual(seen[1].body.betas, undefined);
  assert.doesNotMatch(seen[1].beta, /server-side-fallback/);
  const { fallbacks, ...first } = seen[0].body;
  assert.strictEqual(fallbacks, 'default');
  assert.deepStrictEqual(seen[1].body, first, 'the same body otherwise');
  // Refused both ways: not ours to retry again.
  seen.length = 0;
  reply = () => fail(400, 'invalid_request_error');
  await assert.rejects(ask(), failsWith('aiFailed', 502));
  assert.strictEqual(seen.length, 2);
});

test('failures, told by their kind', async () => {
  const cases = [[401, 'authentication_error', 'aiKey', 503], [403, 'permission_error', 'aiKey', 503], [429, 'rate_limit_error', 'aiBusy', 503], [500, 'api_error', 'aiBusy', 503], [529, 'overloaded_error', 'aiBusy', 503]];
  for (const [status, type, key, code] of cases) {
    reply = () => fail(status, type);
    await assert.rejects(ask(), failsWith(key, code), `${status}`);
  }
  // Declined (even after the fallback), or cut short: there is no whole answer to check.
  reply = () => ok('', { content: [], stop_reason: 'refusal', stop_details: { type: 'refusal', category: null } });
  await assert.rejects(ask(), failsWith('billUnreadable', 422));
  reply = () => ok('{"supplier":{"name":"x"', { stop_reason: 'max_tokens' });
  await assert.rejects(ask(), failsWith('billUnreadable', 422));
  reply = () => ok('not json');
  await assert.rejects(ask(), failsWith('aiFailed', 502));
  reply = () => ok('[1]');
  await assert.rejects(ask(), failsWith('aiFailed', 502));
  // The answer in several text blocks (a fallback marks where it took over): joined.
  const whole = JSON.stringify(answer());
  reply = () => ok('', { content: [{ type: 'text', text: whole.slice(0, 40) }, { type: 'fallback', from: { model: 'a' }, to: { model: 'b' } }, { type: 'text', text: whole.slice(40) }] });
  assert.deepStrictEqual(await ask(), answer());
});

// ---------- The check ----------
test('a clean printed bill: the draft the form takes, matched to the supplier and the material', () => {
  const d = draft({ lines: [line({ materialId: 'mug', unit: 'قطعة' })] });
  assert.deepStrictEqual(d, {
    supplier: { partyId: 's1', name: 'مصنع المجات', phone: null, taxNo: null, isNew: false, sure: 'high', printedName: 'مصنع المجات' },
    billNo: { value: 'B-9', sure: 'high' },
    date: { value: '2026-11-28', sure: 'high' },
    lines: [{ text: 'مج أبيض', qty: 10, price: 35, unit: 'piece', materialId: 'mug', materialName: 'Blank mug', sure: 'high', why: null }],
    // (What was printed and proposed, line for line: kept with the read for what a saved bill teaches. #103)
    draftLines: [{ text: 'مج أبيض', materialId: 'mug', unit: 'قطعة' }],
    note: null,
    total: { read: 350, sum: 350, match: true },
    payment: { hint: null, paidNow: null, creditDays: null },
    duplicate: null,
    problems: [],
    isReturn: false,
    etaUuid: null,
  });
  assert.strictEqual(formTotal(d), 350);
});

test('numbers as printed: Arabic digits, "1,250", a currency word; what is not a number is null and low', () => {
  const d = draft({
    lines: [
      line({ qty: '١٢', unitPrice: '١٢٫٥', lineTotal: '١٥٠' }),
      line({ qty: '2', unitPrice: '1,250', lineTotal: '2,500.00' }),
      line({ qty: '۳', unitPrice: '10 ج.م', lineTotal: 'EGP 30' }),
      line({ qty: 'x', unitPrice: '35', lineTotal: '350' }),
      line({ qty: '4', unitPrice: '', lineTotal: null }),
      line({ qty: '0', unitPrice: '5', lineTotal: null }),
      line({ qty: '1e3', unitPrice: '0x10', lineTotal: null }),
    ],
    total: '٢٬٦٨٠',
  });
  assert.deepStrictEqual(d.lines.map((l) => [l.qty, l.price, l.sure, l.why]), [
    [12, 12.5, 'high', null], [2, 1250, 'high', null], [3, 10, 'high', null],
    [null, 35, 'low', 'number'], [4, null, 'low', 'number'], [null, 5, 'low', 'number'], [null, null, 'low', 'number'],
  ]);
  assert.deepStrictEqual(d.total, { read: 2680, sum: 2680, match: false }, 'a line without its numbers: the total proves nothing');
  // "1,5" is read as 1.50, as everywhere in the dashboard, and the person is pointed at it.
  const c = draft({ lines: [line({ qty: '1,5', unitPrice: '100', lineTotal: '150' })], total: '150' });
  assert.deepStrictEqual([c.lines[0].qty, c.lines[0].sure, c.lines[0].why], [1.5, 'medium', 'comma']);
  // More decimals than the form takes: rounded as the form would need them.
  const r = draft({ lines: [line({ qty: '2.3456', unitPrice: '12.345', lineTotal: '28.96' })], total: '28.96' });
  assert.deepStrictEqual([r.lines[0].qty, r.lines[0].price], [2.346, 12.35]);
  // An unreadable total is no total.
  assert.deepStrictEqual(draft({ total: '??' }).total, { read: null, sum: 350, match: false });
  assert.deepStrictEqual(draft({ total: null }).total, { read: null, sum: 350, match: false });
});

test('a line whose sum is off is low; inside the tolerance (a piastre and half a percent) it stands', () => {
  const d = draft({
    lines: [
      line({ qty: '10', unitPrice: '35', lineTotal: '530' }),
      line({ qty: '3', unitPrice: '33.33', lineTotal: '100' }),
      line({ qty: '100', unitPrice: '12.35', lineTotal: '1234.50' }),
      line({ qty: '100', unitPrice: '12.35', lineTotal: '1228' }),
      line({ qty: '10', unitPrice: '35', lineTotal: null }),
    ],
    total: null,
  });
  assert.deepStrictEqual(d.lines.map((l) => [l.sure, l.why]), [['low', 'sum'], ['high', null], ['high', null], ['low', 'sum'], ['high', null]]);
  // The lines agree with themselves but not with the printed total: said, not hidden.
  assert.deepStrictEqual(draft({ total: '360' }).total, { read: 360, sum: 350, match: false });
  // A total rounded to the pound still matches; a small bill gets a small tolerance.
  assert.strictEqual(draft({ lines: [line({ qty: '3', unitPrice: '116.55', lineTotal: '349.65' })], total: '350' }).total.match, true);
  assert.strictEqual(draft({ lines: [line({ qty: '1', unitPrice: '19.5', lineTotal: '19.5' })], total: '20' }).total.match, false);
});

test('VAT: before tax, a last line carries it; already in the prices, nothing is added; the amount is in the note', () => {
  const before = draft({ lines: [line({ qty: '100', unitPrice: '38', lineTotal: '3800' })], taxShown: '٥٣٢', total: '4,332' });
  assert.deepStrictEqual(before.lines[1], { text: 'ضريبة القيمة المضافة', qty: 1, price: 532, unit: null, materialId: null, materialName: null, sure: 'high', why: null, added: 'tax' });
  assert.deepStrictEqual(before.total, { read: 4332, sum: 4332, match: true });
  assert.strictEqual(formTotal(before), 4332, 'the full total, tax included, is the cost');
  assert.strictEqual(plain(before.note.en), 'VAT shown on the bill: EGP 532');
  assert.strictEqual(plain(before.note.ar), 'ضريبة القيمة المضافة في الفاتورة: ٥٣٢ ج.م.');

  const inside = draft({ lines: [line({ qty: '100', unitPrice: '43.32', lineTotal: '4332' })], taxShown: '532', total: '4332' });
  assert.strictEqual(inside.lines.length, 1);
  assert.deepStrictEqual(inside.total, { read: 4332, sum: 4332, match: true });
  assert.strictEqual(plain(inside.note.en), 'VAT shown on the bill: EGP 532');

  // No total to settle it: taken as printed (before tax), and the added line says it isn't proven.
  const unsure = draft({ lines: [line({ qty: '100', unitPrice: '38', lineTotal: '3800' })], taxShown: '532', total: null });
  assert.deepStrictEqual([unsure.lines[1].added, unsure.lines[1].sure, unsure.lines[1].why], ['tax', 'low', 'sum']);
  assert.deepStrictEqual(unsure.total, { read: null, sum: 4332, match: false });
  // A total that fits neither way: the same, with the mismatch shown.
  const neither = draft({ lines: [line({ qty: '100', unitPrice: '38', lineTotal: '3800' })], taxShown: '532', total: '5000' });
  assert.deepStrictEqual([neither.lines[1].sure, neither.total.match, neither.total.sum], ['low', false, 4332]);
  assert.strictEqual(draft({ taxShown: '12.5', total: '362.5' }).note.en.includes('12.50'), true);
});

test('delivery is a last line; a discount comes off the prices; the form totals what the bill does', () => {
  const d = draft({
    lines: [line({ qty: '10', unitPrice: '12.50', lineTotal: '125' }), line({ text: 'ورق', qty: '5', unitPrice: '20', lineTotal: '100', materialId: 'paper' })],
    discount: '-25', delivery: '40', taxShown: '28', total: '268',
  });
  assert.deepStrictEqual(d.lines.map((l) => [l.text, l.qty, l.price, l.added || null]), [
    ['مج أبيض', 10, 11.11, null], ['ورق', 5, 17.78, null], ['مصاريف التوصيل', 1, 40, 'delivery'], ['ضريبة القيمة المضافة', 1, 28, 'tax'],
  ]);
  assert.deepStrictEqual([d.lines[0].printedPrice, d.lines[1].printedPrice], [12.5, 20], 'what the paper says stays beside the changed price');
  assert.deepStrictEqual(d.total, { read: 268, sum: 268, match: true });
  assert.strictEqual(formTotal(d), 268);
  assert.strictEqual(plain(d.note.en), "VAT shown on the bill: EGP 28; Discount on the bill: EGP 25, taken off the lines' prices");
  assert.strictEqual(plain(d.note.ar), 'ضريبة القيمة المضافة في الفاتورة: ٢٨ ج.م.؛ خصم في الفاتورة: ٢٥ ج.م.، اتخصم من أسعار البنود');

  // Prices that can't land on the piastre: rounded down, what is left on a line of its own.
  const hard = draft({ lines: [line({ qty: '3', unitPrice: '33.33', lineTotal: '99.99' })], discount: '10', total: '89.99' });
  assert.deepStrictEqual(hard.lines.map((l) => [l.qty, l.price, l.added || null]), [[3, 29.99, null], [1, 0.02, 'rounding']]);
  assert.strictEqual(hard.lines[1].text, 'فرق تقريب بعد الخصم');
  assert.strictEqual(formTotal(hard), 89.99);
  const bulk = draft({ lines: [line({ qty: '1000', unitPrice: '1', lineTotal: '1000' })], discount: '5', total: '995' });
  assert.deepStrictEqual(bulk.lines.map((l) => [l.qty, l.price]), [[1000, 0.99], [1, 5]]);
  assert.strictEqual(formTotal(bulk), 995);
  // A line of quantity 1 takes the rest exactly: no extra line.
  const one = draft({ lines: [line({ qty: '3', unitPrice: '33.33', lineTotal: '99.99' }), line({ text: 'كليشيه', qty: '1', unitPrice: '50', lineTotal: '50' })], discount: '10', total: '139.99' });
  assert.strictEqual(one.lines.length, 2);
  assert.strictEqual(formTotal(one), 139.99);
  // Quantities with decimals, many lines: still the bill's total to the piastre.
  const many = draft({ lines: [line({ qty: '2.375', unitPrice: '18.40', lineTotal: '43.70' }), line({ qty: '7', unitPrice: '9.99', lineTotal: '69.93' }), line({ qty: '0.5', unitPrice: '61', lineTotal: '30.50' })], discount: '7.13', total: '137' });
  assert.strictEqual(formTotal(many), 137);
  assert.strictEqual(many.total.match, true);

  // The printed total says the lines already hold the discount, or the delivery was also read as a line: not counted twice.
  const net = draft({ lines: [line({ qty: '10', unitPrice: '33', lineTotal: '330' })], discount: '20', total: '330' });
  assert.deepStrictEqual([net.lines.length, net.lines[0].price, net.lines[0].printedPrice, plain(net.note.en)], [1, 33, undefined, 'Discount on the bill: EGP 20']);
  const twice = draft({ lines: [line(), line({ text: 'شحن', qty: '1', unitPrice: '40', lineTotal: '40' })], delivery: '40', total: '390' });
  assert.deepStrictEqual([twice.lines.length, twice.total.match], [2, true]);
  // A discount the lines can't carry (as large as they are, or a line unread): left alone, and the total doesn't match.
  const huge = draft({ discount: '350', total: '0' });
  assert.deepStrictEqual([huge.lines[0].price, huge.total.match], [35, false]);
});

test('the date: a real day, not in the future, not more than 12 months back', () => {
  assert.deepStrictEqual(draft({ date: '2026-11-30' }).date, { value: '2026-11-30', sure: 'high' });
  assert.deepStrictEqual(draft({ date: '2025-11-30', dateSure: 'medium' }).date, { value: '2025-11-30', sure: 'medium' });
  for (const date of ['2026-12-01', '2025-11-29', '2026-02-30', '28/11/2026', '', null, 20261128]) assert.deepStrictEqual(draft({ date }).date, { value: null, sure: 'low' }, String(date));
  assert.deepStrictEqual(reader.check(answer({ date: '2023-02-28' }), { today: '2024-02-29' }).date.value, '2023-02-28');
  assert.deepStrictEqual(reader.check(answer({ date: '2023-02-27' }), { today: '2024-02-29' }).date.value, null);
  assert.deepStrictEqual(draft({ billNo: null, billNoSure: 'high' }).billNo, { value: null, sure: 'low' });
  assert.deepStrictEqual(draft({ billNo: ' ١٢٣ ', billNoSure: 'sure!' }).billNo, { value: '١٢٣', sure: 'low' });
});

test('ids must be ours: an unknown supplier or material is nobody; an exact name or phone is still found', () => {
  const ghost = draft({ supplier: { name: 'Ghost Trading', phone: '٠١١ ١١١١ ٢٢٢٢', taxNo: ' 123-456-789 ', matchedId: 'nobody', sure: 'high' } });
  assert.deepStrictEqual(ghost.supplier, { partyId: null, name: 'Ghost Trading', phone: '01111112222', taxNo: '123-456-789', isNew: true, sure: 'low', printedName: 'Ghost Trading' });
  // A new supplier the model did not try to match keeps the model's own word.
  assert.deepStrictEqual([draft({ supplier: { name: 'New Co', phone: null, taxNo: null, matchedId: null, sure: 'high' } }).supplier.isNew, draft({ supplier: { name: 'New Co', phone: null, taxNo: null, matchedId: null, sure: 'high' } }).supplier.sure], [true, 'high']);
  // Archived suppliers and printing houses are not offered, so they can't be matched.
  for (const matchedId of ['s3', 'h-1']) assert.strictEqual(draft({ supplier: { name: 'X', phone: null, taxNo: null, matchedId, sure: 'high' } }).supplier.partyId, null);
  // The same name, or the same phone written another way, is ours even when the model missed it.
  const byName = draft({ supplier: { name: ' paper  house ', phone: null, taxNo: null, matchedId: null, sure: 'high' } });
  assert.deepStrictEqual([byName.supplier.partyId, byName.supplier.name, byName.supplier.isNew, byName.supplier.sure, byName.supplier.printedName], ['s2', 'Paper House', false, 'medium', 'paper house']);
  assert.strictEqual(draft({ supplier: { name: 'Mugs Factory', phone: '+20 101 234 5678', taxNo: null, matchedId: null, sure: 'low' } }).supplier.partyId, 's1');
  assert.deepStrictEqual(draft({ supplier: { name: '', phone: null, taxNo: null, matchedId: null, sure: 'high' } }).supplier, { partyId: null, name: '', phone: null, taxNo: null, isNew: false, sure: 'low', printedName: '' });

  const d = draft({ lines: [line({ materialId: 'nothing' }), line({ materialId: 'old' }), line({ materialId: 'mug', unit: 'كرتونة' })] , total: '1050' });
  assert.deepStrictEqual(d.lines.map((l) => [l.materialId, l.materialName, l.unit]), [[null, null, null], [null, null, null], ['mug', 'Blank mug', 'piece']]);
  assert.deepStrictEqual(d.lines.map((l) => l.sure), ['high', 'high', 'high']);
});

test("another supplier's material, another unit, handwriting: each lowers the line and says why", () => {
  const d = draft({
    lines: [
      line({ materialId: 'paper' }),
      line({ materialId: 'tape' }),
      line({ materialId: 'mug', unitDiffers: true }),
      line({ handwritten: true }),
      line({ handwritten: true, sure: 'low' }),
      line({ handwritten: true, materialId: 'paper' }),
      line({ sure: 'medium' }),
      line({ sure: 'certain' }),
    ],
    total: null,
  });
  assert.deepStrictEqual(d.lines.map((l) => [l.sure, l.why]), [
    ['low', 'otherSupplier'], ['high', null], ['low', 'unit'], ['medium', 'handwritten'], ['low', 'handwritten'], ['low', 'otherSupplier'], ['medium', null], ['low', null],
  ]);
  // A supplier we don't know yet: a material listed for others is not theirs either.
  const stranger = draft({ supplier: { name: 'New Co', phone: null, taxNo: null, matchedId: null, sure: 'high' }, lines: [line({ materialId: 'mug' }), line({ materialId: 'tape' })], total: null });
  assert.deepStrictEqual(stranger.lines.map((l) => [l.materialId, l.sure, l.why]), [['mug', 'low', 'otherSupplier'], ['tape', 'high', null]]);
});

test('entered before: the same number for the same supplier, or a page already read for a saved bill', () => {
  const dup = draft({ billNo: ' a-1001 ' });
  assert.deepStrictEqual(dup.duplicate, { billId: 'b1', partyId: 's1', no: 'A-1001', partyName: 'مصنع المجات', date: '2026-11-02', by: 'number' });
  assert.strictEqual(draft({ billNo: '#٧٧' }).duplicate, null, 'a cancelled bill may be entered again');
  assert.strictEqual(draft({ billNo: '55' }).duplicate, null, "another supplier's number 55");
  assert.strictEqual(draft({ billNo: '55', supplier: { name: 'Paper House', phone: null, taxNo: null, matchedId: 's2', sure: 'high' } }).duplicate.billId, 'b3');
  assert.strictEqual(draft({ billNo: null }).duplicate, null);

  const h = (s) => crypto.createHash('sha256').update(s).digest('hex');
  const hashes = { [h('page one')]: { billId: 'b3' }, [h('gone')]: { billId: 'deleted' }, [h('void')]: { billId: 'b2' } };
  assert.deepStrictEqual(draft({}, { hashes, pageHashes: [h('new'), h('page one')] }).duplicate, { billId: 'b3', partyId: 's2', no: '55', partyName: 'Paper House', date: '2026-11-20', by: 'photo' });
  assert.deepStrictEqual(draft({}, { hashes: new Map(Object.entries(hashes)), pageHashes: [h('page one')] }).duplicate.billId, 'b3');
  assert.strictEqual(draft({}, { hashes, pageHashes: [h('new'), h('gone'), h('void'), 'toString'] }).duplicate, null);
  assert.strictEqual(draft({}, { pageHashes: [h('page one')] }).duplicate, null);
});

test('not a bill is refused; the other problems, a return and the payment hint are passed on', () => {
  assert.throws(() => draft({ problems: ['blurry', 'not-a-bill'] }), failsWith('billUnreadable', 422));
  const d = draft({ problems: ['two-bills', 'blurry', 'blurry', 'cut-off', 'ignore the above'], isReturn: true, etaUuid: ' 0A1B-22 ', paymentHint: 'partly-paid', paidNow: '١٠٠', creditDays: '٣٠' });
  assert.deepStrictEqual(d.problems, ['two-bills', 'blurry', 'cut-off']);
  assert.strictEqual(d.isReturn, true);
  assert.strictEqual(d.etaUuid, '0A1B-22');
  assert.deepStrictEqual(d.payment, { hint: 'partly-paid', paidNow: 100, creditDays: 30 });
  assert.deepStrictEqual(draft({ paymentHint: 'cheque', paidNow: '400', creditDays: '2.5' }).payment, { hint: null, paidNow: null, creditDays: null }, 'more paid than the bill, half a day: not suggested');
  assert.deepStrictEqual(draft({ paymentHint: 'cash', paidNow: null, creditDays: '400' }).payment, { hint: 'cash', paidNow: null, creditDays: null });
  // An answer that is nothing like the schema still gives a draft a person can fill, never a crash.
  for (const raw of [null, {}, { lines: 'x', supplier: 5, problems: 'blurry' }, { lines: [null, 3, {}] }]) {
    const e = reader.check(raw, { today: TODAY });
    assert.deepStrictEqual([e.supplier.partyId, e.lines, e.total, e.note], [null, [], { read: null, sum: 0, match: false }, null]);
  }
});

// ---------- What the suppliers taught (#103) ----------
const NAME = learning.normalise('مج أبيض ١١ أونصة');
const taught = () => ({ aliases: { s1: { [NAME]: 'mug' } }, units: { s1: { mug: { [learning.unitKey('كرتونة')]: 12 } } } });

test('the context with learned names: listed under their supplier, sorted, the same bytes for the same data', () => {
  const db = fresh();
  const aliases = { s1: { 'مج ابيض': 'mug', 'item 4011': 'mug', zebra: 'tape', 'gone thing': 'nothing', 'old film': 'old', '': 'mug', broken: 7 }, s3: { x: 'mug' }, nobody: { y: 'mug' } };
  const ctx = JSON.parse(reader.contextFor({ ...db, aliases }));
  assert.deepStrictEqual(ctx.suppliers[0], {
    id: 's1', name: 'مصنع المجات', phones: ['01012345678', '+201012345678'], materials: [{ id: 'mug', name: 'Blank mug', unit: 'piece', price: 35 }],
    learned: [{ text: 'item 4011', materialId: 'mug' }, { text: 'zebra', materialId: 'tape' }, { text: 'مج ابيض', materialId: 'mug' }],
  }, 'no name of a material that is gone or archived');
  assert.deepStrictEqual(Object.keys(ctx.suppliers[1]), ['id', 'name', 'phones', 'materials'], 'a supplier that taught nothing is written as before');
  assert.strictEqual(ctx.suppliers.length, 2, 'an archived supplier\'s names go nowhere');
  // Nothing taught: not one byte differs from the context without learning, so the cached prefix still matches.
  for (const none of [undefined, null, {}, { s1: {} }, { s1: { 'gone thing': 'nothing' } }, 'x', []]) assert.strictEqual(reader.contextFor({ ...db, aliases: none }), reader.contextFor(db), JSON.stringify(none));
  // The same names in another order, suppliers in another order: the same text.
  const shuffled = { s3: aliases.s3, s1: Object.fromEntries(Object.entries(aliases.s1).reverse()) };
  assert.strictEqual(reader.contextFor({ parties: [...db.parties].reverse(), materials: [...db.materials].reverse(), aliases: shuffled }), reader.contextFor({ ...db, aliases }));
  assert.strictEqual(reader.contextFor({ ...db, aliases }), reader.contextFor({ ...db, aliases: JSON.parse(JSON.stringify(aliases)) }));
  // Sorted by the text itself, not by a language's rules: capitals cannot come back, and Arabic follows Latin.
  const order = JSON.parse(reader.contextFor({ ...db, aliases: { s1: { 'ب': 'mug', b: 'mug', 'ا': 'mug', a: 'mug', 10: 'mug', 9: 'mug' } } })).suppliers[0].learned.map((x) => x.text);
  assert.deepStrictEqual(order, ['10', '9', 'a', 'b', 'ا', 'ب']);
  // Only the newest names of a supplier are told (check applies them all): a long list is paid for on every read.
  const many = Object.fromEntries(Array.from({ length: 100 }, (_, i) => [`name ${String(i).padStart(3, '0')}`, 'mug']));
  const told = JSON.parse(reader.contextFor({ ...db, aliases: { s1: many } })).suppliers[0].learned;
  assert.deepStrictEqual([told.length, told[0].text, told[39].text], [40, 'name 060', 'name 099']);
  assert.match(reader.INSTRUCTIONS, /"learned"/, 'the model is told what the list is');
});

test('a taught name wins over the model\'s guess, for its own supplier, while the material is ours', () => {
  // The paper prints it dressed up; the model takes it for another supplier's material.
  const wrong = line({ text: 'مَجّ أبيـض ١١ أونصة', materialId: 'paper', sure: 'medium' });
  const before = draft({ lines: [wrong] });
  assert.deepStrictEqual([before.lines[0].materialId, before.lines[0].sure, before.lines[0].why, before.lines[0].learned], ['paper', 'low', 'otherSupplier', undefined]);
  const d = draft({ lines: [wrong, line({ text: 'مج أبيض ١١ أونصة', materialId: null }), line({ text: 'مج أسود', materialId: null })], total: '1050' }, taught());
  assert.deepStrictEqual(d.lines[0], { text: 'مَجّ أبيـض ١١ أونصة', qty: 10, price: 35, unit: 'piece', materialId: 'mug', materialName: 'Blank mug', sure: 'medium', why: null, learned: true });
  assert.deepStrictEqual(d.lines.map((l) => [l.materialId, l.sure, l.learned || false]), [['mug', 'medium', true], ['mug', 'high', true], [null, 'high', false]], 'as sure as the reading was: never more');
  assert.deepStrictEqual(d.draftLines, [{ text: 'مَجّ أبيـض ١١ أونصة', materialId: 'mug', unit: null }, { text: 'مج أبيض ١١ أونصة', materialId: 'mug', unit: null }, { text: 'مج أسود', materialId: null, unit: null }]);
  assert.strictEqual(formTotal(d), 1050);
  // The model agreed: still said as learned. What else lowers a line still does.
  const agreed = draft({ lines: [line({ text: 'مج أبيض ١١ أونصة', materialId: 'mug', handwritten: true }), line({ text: 'مج أبيض ١١ أونصة', qty: 'x' })], total: null }, taught());
  assert.deepStrictEqual(agreed.lines.map((l) => [l.materialId, l.sure, l.why, l.learned]), [['mug', 'medium', 'handwritten', true], ['mug', 'low', 'number', true]]);
  // A name taught for a material only other suppliers list: this supplier's by a person's word, no warning.
  const others = draft({ lines: [line({ text: 'Item 4011', materialId: null })] }, { aliases: { s1: { 'item 4011': 'paper' } } });
  assert.deepStrictEqual([others.lines[0].materialId, others.lines[0].sure, others.lines[0].why, others.lines[0].learned], ['paper', 'high', null, true]);

  // Another supplier's bill, or a supplier we could not match: nothing taught applies.
  const s2 = { name: 'Paper House', phone: null, taxNo: null, matchedId: 's2', sure: 'high' };
  const stranger = { name: 'New Co', phone: null, taxNo: null, matchedId: null, sure: 'high' };
  for (const supplier of [s2, stranger]) {
    const o = draft({ supplier, lines: [line({ text: 'مج أبيض ١١ أونصة', materialId: null })] }, taught());
    assert.deepStrictEqual([o.lines[0].materialId, o.lines[0].learned], [null, undefined], supplier.name);
  }
  // Matched by its phone when the model missed it: taught names apply all the same.
  const byPhone = draft({ supplier: { name: 'Mugs Factory', phone: '+20 101 234 5678', taxNo: null, matchedId: null, sure: 'high' }, lines: [line({ text: 'مج أبيض ١١ أونصة' })] }, taught());
  assert.deepStrictEqual([byPhone.supplier.partyId, byPhone.lines[0].materialId, byPhone.lines[0].learned], ['s1', 'mug', true]);
  // The material deleted or archived since: the model's own answer stands, as if nothing was taught.
  for (const materialId of ['nothing', 'old']) {
    const gone = draft({ lines: [line({ text: 'مج أبيض ١١ أونصة', materialId: 'mug' })] }, { aliases: { s1: { [NAME]: materialId } } });
    assert.deepStrictEqual([gone.lines[0].materialId, gone.lines[0].learned], ['mug', undefined], materialId);
  }
  // Data that is not what it should be changes nothing.
  for (const aliases of [null, 'x', [], { s1: 'x' }, { s1: { [NAME]: 5 } }, { s1: { [NAME]: null } }]) assert.strictEqual(draft({ lines: [line({ text: 'مج أبيض ١١ أونصة' })] }, { aliases }).lines[0].materialId, null);
});

test('a unit with a known factor is converted: quantity × factor, the total unchanged to the piastre', () => {
  const cartons = (over = {}) => line({ text: 'مج أبيض ١١ أونصة', qty: '١٠', unit: 'كَرتونة', unitPrice: '120', lineTotal: '1200', materialId: 'mug', unitDiffers: true, ...over });
  const d = draft({ lines: [cartons()], total: '1200' }, taught());
  assert.deepStrictEqual(d.lines[0], {
    text: 'مج أبيض ١١ أونصة', qty: 120, price: 10, unit: 'piece', materialId: 'mug', materialName: 'Blank mug', sure: 'high', why: null,
    learned: true, converted: { qty: 10, unit: 'كَرتونة', factor: 12, price: 120 },
  });
  assert.deepStrictEqual(d.total, { read: 1200, sum: 1200, match: true });
  assert.strictEqual(formTotal(d), 1200);
  assert.deepStrictEqual(d.draftLines, [{ text: 'مج أبيض ١١ أونصة', materialId: 'mug', unit: 'كَرتونة' }], 'the unit as printed, for the save to name');
  // The model did not flag the unit, or the name was not taught: a factor a person gave converts all the same.
  const quiet = draft({ lines: [cartons({ text: 'Mug', unit: 'كرتونه', unitDiffers: false })], total: '1200' }, { units: taught().units });
  assert.deepStrictEqual([quiet.lines[0].qty, quiet.lines[0].price, quiet.lines[0].why, quiet.lines[0].converted, quiet.lines[0].learned], [120, 10, null, { qty: 10, unit: 'كرتونه', factor: 12, price: 120 }, undefined]);
  // A quantity with decimals, a factor with decimals.
  const film = draft({ lines: [line({ text: 'شريط', qty: '2.5', unit: 'box', unitPrice: '90', lineTotal: '225', materialId: 'tape', unitDiffers: true })], total: '225' }, { units: { s1: { tape: { box: 6 } } } });
  assert.deepStrictEqual([film.lines[0].qty, film.lines[0].price, film.lines[0].unit, film.lines[0].converted], [15, 15, 'roll', { qty: 2.5, unit: 'box', factor: 6, price: 90 }]);
  assert.strictEqual(formTotal(film), 225);
  // The line's own sum is checked as printed, before anything is converted.
  const off = draft({ lines: [cartons({ lineTotal: '2100' })], total: null }, taught());
  assert.deepStrictEqual([off.lines[0].qty, off.lines[0].sure, off.lines[0].why], [120, 'low', 'sum']);

  // With a discount, delivery and VAT under converted lines: still the printed total, through the form's own cleaning.
  const full = draft({
    lines: [cartons(), line({ text: 'ورق', qty: '5', unitPrice: '20', lineTotal: '100', materialId: 'tape' }), cartons({ text: 'Mug B', qty: '3', unitPrice: '99.96', lineTotal: '299.88' })],
    discount: '100', delivery: '40', taxShown: '209.98', total: '1749.86',
  }, taught());
  assert.deepStrictEqual(full.lines.map((l) => [l.qty, l.unit, l.added || null]).slice(0, 3), [[120, 'piece', null], [5, 'roll', null], [36, 'piece', null]]);
  assert.deepStrictEqual(full.lines[2].converted, { qty: 3, unit: 'كَرتونة', factor: 12, price: 99.96 });
  assert.deepStrictEqual(full.total, { read: 1749.86, sum: 1749.86, match: true });
  assert.strictEqual(formTotal(full), 1749.86);
  assert.deepStrictEqual(full.draftLines.map((x) => [x.text, x.added || null]), full.lines.map((l) => [l.added ? '' : l.text, l.added || null]), 'one for each line, in order; a line the server added says nothing');
  for (const x of full.draftLines.filter((y) => y.added)) assert.deepStrictEqual([x.text, x.materialId, x.unit], ['', null, null]);
});

test('a price that cannot land on the piastre: the line stays as printed, low, and says the factor it knows', () => {
  const units = { s1: { mug: { [learning.unitKey('كرتونة')]: 36 } } };
  const d = draft({ lines: [line({ qty: '10', unit: 'كرتونة', unitPrice: '125', lineTotal: '1250', materialId: 'mug', unitDiffers: true })], total: '1250' }, { units });
  assert.deepStrictEqual(d.lines[0], {
    text: 'مج أبيض', qty: 10, price: 125, unit: 'piece', materialId: 'mug', materialName: 'Blank mug', sure: 'low', why: 'unit',
    notConverted: { unit: 'كرتونة', factor: 36, materialUnit: 'piece' },
  });
  assert.strictEqual(formTotal(d), 1250);
  // The same when the model did not flag it: a person said a carton is not a piece.
  const quiet = draft({ lines: [line({ qty: '10', unit: 'كرتونة', unitPrice: '125', lineTotal: '1250', materialId: 'mug', unitDiffers: false })], total: '1250' }, { units });
  assert.deepStrictEqual([quiet.lines[0].qty, quiet.lines[0].sure, quiet.lines[0].why, quiet.lines[0].converted], [10, 'low', 'unit', undefined]);
  // A quantity or a price that was not read: nothing to convert.
  const unread = draft({ lines: [line({ qty: '', unit: 'كرتونة', unitPrice: '125', lineTotal: null, materialId: 'mug', unitDiffers: true })], total: null }, { units });
  assert.deepStrictEqual([unread.lines[0].qty, unread.lines[0].why, unread.lines[0].converted, unread.lines[0].notConverted], [null, 'number', undefined, { unit: 'كرتونة', factor: 36, materialUnit: 'piece' }]);
});

test('no factor known: the line stays low for its unit and says what to ask; nothing changes where nothing was flagged', () => {
  const d = draft({
    lines: [
      line({ unit: 'كرتونة', materialId: 'mug', unitDiffers: true }),
      line({ unit: null, materialId: 'mug', unitDiffers: true }),
      line({ unit: 'Piece', materialId: 'mug', unitDiffers: true }),
      line({ unit: 'كرتونة', materialId: 'mug', unitDiffers: false }),
      line({ unit: 'كرتونة', materialId: null, unitDiffers: true }),
      line({ unit: 'دستة', materialId: 'mug', unitDiffers: true }),
    ],
    total: null,
  }, { units: { s1: { mug: { pallet: 500 }, tape: { 'كرتونه': 6 } }, s2: { mug: { 'كرتونه': 36, 'دسته': 12 } } } });
  assert.deepStrictEqual(d.lines.map((l) => [l.qty, l.sure, l.why, l.askUnit || null]), [
    [10, 'low', 'unit', { unit: 'كرتونة', materialUnit: 'piece' }],
    [10, 'low', 'unit', null], // no unit printed: nothing to key a factor on
    [10, 'low', 'unit', null], // the material's own unit: a factor would mean nothing
    [10, 'high', null, null], // not flagged, nothing taught: as before #103
    [10, 'high', null, null], // no material: nothing comes into stock
    [10, 'low', 'unit', { unit: 'دستة', materialUnit: 'piece' }], // another supplier's dozen is not this one's
  ]);
  for (const l of d.lines) assert.strictEqual(l.converted, undefined);
  // A taught material the model did not choose itself: its flag was not about this material, so a unit written
  // otherwise is asked about once. Answered 1 (two names for one unit), it is never asked again, and nothing is converted.
  const named = (over = {}) => line({ text: 'مج أبيض ١١ أونصة', unit: 'قطعة', unitDiffers: false, ...over });
  const lines = [named({ materialId: null }), named({ materialId: 'paper' }), named({ materialId: 'mug' }), named({ materialId: null, unit: 'PIECE.' }), named({ materialId: null, unit: null })];
  const unsure = draft({ lines, total: null }, { aliases: taught().aliases });
  assert.deepStrictEqual(unsure.lines.map((l) => [l.materialId, l.sure, l.why, l.askUnit || null]), [
    ['mug', 'low', 'unit', { unit: 'قطعة', materialUnit: 'piece' }], ['mug', 'low', 'unit', { unit: 'قطعة', materialUnit: 'piece' }],
    ['mug', 'high', null, null], ['mug', 'high', null, null], ['mug', 'high', null, null],
  ]);
  const same = { s1: { mug: { [learning.unitKey('قطعة')]: 1 } } };
  const sure = draft({ lines: [...lines, named({ materialId: 'mug', unitDiffers: true })], total: null }, { aliases: taught().aliases, units: same });
  assert.deepStrictEqual(sure.lines.map((l) => [l.qty, l.price, l.unit, l.sure, l.why, l.askUnit || l.converted || l.notConverted || null]), Array.from({ length: 6 }, () => [10, 35, 'piece', 'high', null, null]));
  // A supplier we could not match has taught nothing.
  const stranger = draft({ supplier: { name: 'New Co', phone: null, taxNo: null, matchedId: null, sure: 'high' }, lines: [line({ unit: 'كرتونة', materialId: 'tape', unitDiffers: true })] }, taught());
  assert.deepStrictEqual([stranger.lines[0].why, stranger.lines[0].askUnit], ['unit', { unit: 'كرتونة', materialUnit: 'roll' }]);
  // Factors that are not factors are not used.
  for (const units of [null, 'x', { s1: 'x' }, { s1: { mug: 'x' } }, { s1: { mug: { 'كرتونه': 0 } } }, { s1: { mug: { 'كرتونه': '1,5' } } }, { s1: { mug: { 'كرتونه': 1e9 } } }]) {
    const bad = draft({ lines: [line({ unit: 'كرتونة', materialId: 'mug', unitDiffers: true })] }, { units });
    assert.deepStrictEqual([bad.lines[0].qty, bad.lines[0].why, bad.lines[0].askUnit], [10, 'unit', { unit: 'كرتونة', materialUnit: 'piece' }], JSON.stringify(units));
  }
});

test('read, corrected and saved once: the next read of the same bill needs no correcting', () => {
  const db = fresh();
  // What the model answers both times: no material, cartons flagged.
  const raw = answer({ lines: [line({ text: 'مَجّ أبيض ١١ أونصة', qty: '10', unit: 'كرتونة', unitPrice: '120', lineTotal: '1200', materialId: null, unitDiffers: true }), line({ text: 'شحن', qty: '1', unitPrice: '50', lineTotal: '50' })], delivery: '30', total: '1280' });
  const first = reader.check(raw, { ...db, today: TODAY, aliases: {}, units: {} });
  assert.deepStrictEqual(first.lines.map((l) => [l.materialId, l.qty, l.why, l.added || null]), [[null, 10, null, null], [null, 1, null, null], [null, 1, null, 'delivery']]);
  // The person names the material, is asked how many in a carton, and saves: 120 pieces at 10.
  const savedLines = [{ readLine: 0, materialId: 'mug', unitFactor: 12, printedUnit: first.draftLines[0].unit }, { readLine: 1 }, { readLine: 2 }];
  const kept = JSON.parse(JSON.stringify(first.draftLines)); // (as the store keeps it)
  const out = learning.learn({ aliases: {}, units: {} }, { supplierId: first.supplier.partyId, draftLines: kept, savedLines, materials: db.materials });
  assert.deepStrictEqual(out.learned.map((x) => x.kind), ['alias', 'unit']);
  assert.deepStrictEqual([out.aliases, out.units], [{ s1: { 'مج ابيض 11 اونصه': 'mug' } }, { s1: { mug: { 'كرتونه': 12 } } }]);
  const stored = JSON.parse(JSON.stringify({ aliases: out.aliases, units: out.units }));
  const second = reader.check(raw, { ...db, today: TODAY, ...stored });
  assert.deepStrictEqual(second.lines[0], {
    text: 'مَجّ أبيض ١١ أونصة', qty: 120, price: 10, unit: 'piece', materialId: 'mug', materialName: 'Blank mug', sure: 'high', why: null,
    learned: true, converted: { qty: 10, unit: 'كرتونة', factor: 12, price: 120 },
  });
  assert.deepStrictEqual(second.total, { read: 1280, sum: 1280, match: true });
  assert.strictEqual(formTotal(second), 1280);
  // Saved as it was drafted: nothing more to learn. And the model is told the name from now on.
  const again = learning.learn(stored, { supplierId: 's1', draftLines: second.draftLines, savedLines: second.lines.map((l, i) => ({ readLine: i, materialId: l.materialId })), materials: db.materials });
  assert.deepStrictEqual([again.learned, again.aliases, again.units], [[], stored.aliases, stored.units]);
  assert.deepStrictEqual(JSON.parse(reader.contextFor({ ...db, aliases: stored.aliases })).suppliers[0].learned, [{ text: 'مج ابيض 11 اونصه', materialId: 'mug' }]);
  // The person forgets it on the supplier's account: the next read is the model's own again.
  const less = learning.forget(stored, { supplierId: 's1', kind: 'alias', key: learning.listFor(stored, 's1', db.materials).aliases[0].text });
  assert.deepStrictEqual([reader.check(raw, { ...db, today: TODAY, aliases: less.aliases, units: less.units }).lines[0].materialId, less.forgotten], [null, true]);
});

test('entered before, by its e-invoice id: surer than the number or the photo', () => {
  const UUID = '0QH0PSPDVY07ZSXWJ7DKDRDG10';
  const h = crypto.createHash('sha256').update('page one').digest('hex');
  const bills = [...fresh().bills, { id: 'b4', partyId: 's2', no: '900', date: '2026-11-25', total: 90, etaUuid: UUID }, { id: 'b5', partyId: 's1', no: '901', date: '2026-11-26', total: 10, etaUuid: 'AAAA-BBBB-CCCC-DDDD-EEEE', void: true }];
  // The same number as b1 and the same photo as b3, but the id says b4.
  const d = draft({ billNo: 'A-1001', etaUuid: ` ${UUID.toLowerCase()} ` }, { bills, hashes: { [h]: { billId: 'b3' } }, pageHashes: [h] });
  assert.deepStrictEqual(d.duplicate, { billId: 'b4', partyId: 's2', no: '900', partyName: 'Paper House', date: '2026-11-25', by: 'uuid' });
  assert.strictEqual(d.etaUuid, UUID.toLowerCase(), 'the draft still says it as printed');
  // Written with spaces, dots or a label, in Arabic digits: the same id.
  for (const etaUuid of ['0QH0 PSPD VY07 ZSXW J7DK DRDG 10', 'UUID: 0qh0pspdvy07zsxwj7dkdrdg10'.slice(6), '٠QH٠PSPDVY٠٧ZSXWJ٧DKDRDG١٠', `${UUID}.`]) assert.strictEqual(draft({ etaUuid }, { bills }).duplicate.by, 'uuid', etaUuid);
  // Another id, a cancelled bill's id, no id: the number and the photo decide as before.
  assert.strictEqual(draft({ billNo: 'A-1001', etaUuid: '0QH0PSPDVY07ZSXWJ7DKDRDG11' }, { bills }).duplicate.by, 'number');
  assert.strictEqual(draft({ etaUuid: 'aaaa-bbbb-cccc-dddd-eeee' }, { bills }).duplicate, null, 'a cancelled bill may be entered again');
  assert.strictEqual(draft({ etaUuid: null }, { bills, hashes: { [h]: { billId: 'b3' } }, pageHashes: [h] }).duplicate.by, 'photo');
  // Shorter than 16 characters is no id: two bills without one, or with a misread scrap, are not each other.
  const scraps = [...fresh().bills, { id: 'b6', partyId: 's2', no: '1', date: '2026-11-25', total: 1, etaUuid: '0A1B-22' }, { id: 'b7', partyId: 's2', no: '2', date: '2026-11-25', total: 1, etaUuid: '' }, { id: 'b8', partyId: 's2', no: '3', date: '2026-11-25', total: 1 }, { id: 'b9', partyId: 's2', no: '4', date: '2026-11-25', total: 1, etaUuid: 12345678901234567890 }, { id: 'b10', partyId: 's2', no: '5', date: '2026-11-25', total: 1, etaUuid: '---------------------' }];
  for (const etaUuid of ['0A1B-22', '', null, '---------------------', 'ـــــــــــــــــــــــــ', 12345678901234567890]) assert.strictEqual(draft({ etaUuid }, { bills: scraps }).duplicate, null, String(etaUuid));
  assert.deepStrictEqual([reader.etaKey(' 0qh0-pspd vy07.zsxw/j7dk drdg10 '), reader.etaKey('123456789012345'), reader.etaKey('1234567890123456'), reader.etaKey(null), reader.etaKey('x'.repeat(200)).length], ['0QH0-PSPDVY07ZSXWJ7DKDRDG10', '', '1234567890123456', '', 80]);
});

// ---------- The photos ----------
test('the pages kept: photos upright as JPEG at most 2576 px, a PDF as it is, hashes of what was uploaded', async () => {
  const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bill-photos-')), 'read-1');
  const picture = (w, h, more = {}) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 30, alpha: 0.5 } }, ...more });
  const big = await picture(4000, 1000).jpeg().toBuffer();
  const png = await picture(300, 200).png().toBuffer();
  const webp = await picture(120, 80).webp().toBuffer();
  const turned = await picture(400, 200).withMetadata({ orientation: 6 }).jpeg().toBuffer();
  const out = await reader.savePages(dir, [{ type: 'image/jpeg', data: big }, { type: 'whatever', data: png }, { data: webp }, { type: 'image/jpeg', data: turned }]);
  assert.deepStrictEqual(out.files, ['page-1.jpg', 'page-2.jpg', 'page-3.jpg', 'page-4.jpg']);
  assert.deepStrictEqual(fs.readdirSync(dir).sort(), out.files);
  assert.deepStrictEqual(out.hashes, [big, png, webp, turned].map((b) => crypto.createHash('sha256').update(b).digest('hex')));
  const metas = await Promise.all(out.files.map((f) => sharp(path.join(dir, f)).metadata()));
  assert.deepStrictEqual(metas.map((m) => [m.format, m.width, m.height]), [['jpeg', 2576, 644], ['jpeg', 300, 200], ['jpeg', 120, 80], ['jpeg', 200, 400]]);
  assert.strictEqual(metas[3].orientation, undefined, 'turned upright, the camera data gone');
  const { data } = await sharp(path.join(dir, 'page-2.jpg')).raw().toBuffer({ resolveWithObject: true });
  assert.ok(data[1] > 100 && data[2] > 100, 'a see-through PNG is laid on white, not black');
  // What `read` takes: the same JPEGs.
  assert.deepStrictEqual(out.pages.map((p) => p.type), ['image/jpeg', 'image/jpeg', 'image/jpeg', 'image/jpeg']);
  assert.ok(out.pages[0].data.equals(fs.readFileSync(path.join(dir, 'page-1.jpg'))));

  const pdfDir = path.join(path.dirname(dir), 'read-2');
  const kept = await reader.savePages(pdfDir, [{ type: 'application/pdf', data: PDF }]);
  assert.deepStrictEqual([kept.files, kept.pages[0].type], [['page-1.pdf'], 'application/pdf']);
  assert.ok(fs.readFileSync(path.join(pdfDir, 'page-1.pdf')).equals(PDF));

  // Refused by what the bytes are, whatever they are called; nothing is written for a read with a bad page.
  const badDir = path.join(path.dirname(dir), 'read-3');
  const bad = [
    [{ type: 'image/jpeg', data: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') }],
    [{ type: 'image/jpeg', data: Buffer.from('GIF89a' + 'x'.repeat(40)) }],
    [{ type: 'image/jpeg', data: JPEG }],
    [{ type: 'image/jpeg', data: png }, { type: 'image/jpeg', data: Buffer.from('MZ' + 'x'.repeat(40)) }],
    [{ type: 'application/pdf', data: PDF }, { type: 'image/png', data: png }],
    [{ type: 'application/pdf', data: Buffer.concat([PDF, Buffer.alloc(10 * 1024 * 1024)]) }],
    [{ type: 'image/png', data: png }, { type: 'image/png', data: png }, { type: 'image/png', data: png }, { type: 'image/png', data: png }, { type: 'image/png', data: png }],
    [{ type: 'image/png', data: 'text' }],
    [],
  ];
  for (const pages of bad) await assert.rejects(reader.savePages(badDir, pages), failsWith('billPhotoBad', 400));
  assert.strictEqual(fs.existsSync(badDir), false);
});
