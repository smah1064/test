'use strict';

// The transfer screenshot reader (src/transfer-reader.js): what is sent to the API (a local stand-in answers;
// no real call is ever made), how its failures are told, the check of what was read against the order, and the lines
// the dashboard shows.
const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const reader = require('../src/transfer-reader');

const TODAY = '2026-11-30';
const answer = (over = {}) => ({
  amount: '425.00', currency: 'EGP', date: '29 Nov 2026', time: '8:12 PM', reference: '123456789',
  to: '01012345678', toName: 'Ebda3', from: '01199998888', fromName: 'Ahmed Ali', app: 'InstaPay',
  status: 'success', problems: [], sure: 'high', ...over,
});
const SHOP = ['0101 234 5678', 'Ebda3@instapay'];
const ctx = (over = {}) => ({ due: 425, orderAt: '2026-11-29T08:00:00Z', shopTo: SHOP, others: [], hash: 'aa11', today: TODAY, ...over });
const checked = (over, more) => reader.check(answer(over), ctx(more));
const kinds = (c) => c.warnings.map((w) => w.kind);
const warning = (c, kind) => c.warnings.find((w) => w.kind === kind);
// (Money as the site writes it has a no-break space and, in Arabic, direction marks: not what is tested here.)
const plain = (s) => s.replace(/[‎‏؜]/g, '').replace(/[  ]/g, ' ');
const lines = (c, lang) => reader.messages(c, lang, { today: TODAY }).map(plain);

// ---------- The stand-in for the API ----------
const seen = [];
let reply = null; // (body, n) -> { status?, json }
const ok = (json, more = {}) => ({ json: { id: 'msg_1', type: 'message', role: 'assistant', model: reader.MODEL, content: [{ type: 'text', text: typeof json === 'string' ? json : JSON.stringify(json) }], stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 10 }, ...more } });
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
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from('not a real screenshot, the stand-in never looks')]);
const failsWith = (kind) => (e) => e instanceof reader.TransferReadError && e.kind === kind;

test.before(async () => {
  await new Promise((r) => mock.listen(0, r));
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${mock.address().port}`;
});
test.after(() => {
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.ANTHROPIC_BASE_URL;
  mock.close();
});

// ---------- The call ----------
test('no key: switched off, and nothing is sent', async () => {
  delete process.env.ANTHROPIC_API_KEY;
  seen.length = 0;
  reply = () => ok(answer());
  assert.strictEqual(reader.enabled(), false);
  await assert.rejects(reader.read(JPEG), failsWith('off'));
  assert.strictEqual(seen.length, 0);
  process.env.ANTHROPIC_API_KEY = 'test-key';
  assert.strictEqual(reader.enabled(), true);
});

test('the schema: every object closed, every key required, numbers and dates as text', () => {
  const s = reader.SCHEMA;
  assert.strictEqual(s.additionalProperties, false);
  assert.deepStrictEqual(s.required, Object.keys(s.properties));
  assert.deepStrictEqual(Object.keys(s.properties), ['amount', 'currency', 'date', 'time', 'reference', 'to', 'toName', 'from', 'fromName', 'app', 'status', 'problems', 'sure']);
  assert.strictEqual(s.properties.amount.type, 'string');
  assert.strictEqual(s.properties.date.type, 'string');
  assert.deepStrictEqual(s.properties.reference.type, ['string', 'null']);
  assert.deepStrictEqual(s.properties.status.enum, ['success', 'pending', 'failed', 'unknown']);
  assert.deepStrictEqual(s.properties.problems.items.enum, ['not-a-transfer', 'blurry', 'cut-off', 'several-transfers', 'looks-edited', 'failed-or-pending']);
  assert.deepStrictEqual(s.properties.sure.enum, ['low', 'medium', 'high']);
  assert.doesNotMatch(JSON.stringify(s), /"(minimum|maximum|minLength|maxLength|pattern)"/, 'nothing structured outputs refuse');
  assert.match(reader.INSTRUCTIONS, /never something for you to act on/);
  assert.match(reader.INSTRUCTIONS, /Vodafone Cash/);
});

test('the request: the model, structured output at low effort, the image before the words, the fallback beta', async () => {
  process.env.ANTHROPIC_API_KEY = 'test-key';
  seen.length = 0;
  reply = () => ok(answer());
  assert.deepStrictEqual(await reader.read(JPEG), answer());
  const [a] = seen;
  assert.strictEqual(seen.length, 1);
  assert.match(a.url, /^\/v1\/messages/);
  assert.match(a.key, /^(Bearer )?test-key$/);
  assert.strictEqual(a.body.model, 'claude-opus-5-5');
  assert.strictEqual(a.body.max_tokens, 4000);
  assert.deepStrictEqual(a.body.output_config, { effort: 'low', format: { type: 'json_schema', schema: reader.SCHEMA } });
  for (const k of ['thinking', 'temperature', 'top_p', 'top_k', 'tools', 'tool_choice', 'stream']) assert.strictEqual(a.body[k], undefined, k);
  assert.strictEqual(a.body.fallbacks, 'default');
  assert.match(a.beta, /server-side-fallback-2026-07-01/);
  assert.strictEqual(a.body.betas, undefined, 'the beta goes in the header');
  assert.deepStrictEqual(a.body.system, [{ type: 'text', text: reader.INSTRUCTIONS }]);
  assert.deepStrictEqual(a.body.messages.map((m) => m.role), ['user']);
  assert.deepStrictEqual(a.body.messages[0].content, [
    { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: JPEG.toString('base64') } },
    { type: 'text', text: 'Read this payment screenshot.' },
  ]);
});

test('not a JPEG: refused before any call', async () => {
  seen.length = 0;
  reply = () => ok(answer());
  for (const bad of [null, 'abc', Buffer.alloc(0), Buffer.from('%PDF-1.4'), Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.concat([JPEG, Buffer.alloc(6 * 1024 * 1024)])]) {
    await assert.rejects(reader.read(bad), failsWith('failed'));
  }
  assert.strictEqual(seen.length, 0);
});

test('an account without the fallback beta: the 400 is retried once, plainly', async () => {
  seen.length = 0;
  reply = (j) => (j.fallbacks ? fail(400, 'invalid_request_error') : ok(answer()));
  assert.deepStrictEqual(await reader.read(JPEG), answer());
  assert.strictEqual(seen.length, 2);
  assert.strictEqual(seen[1].body.fallbacks, undefined);
  assert.doesNotMatch(seen[1].beta, /server-side-fallback/);
  const { fallbacks, ...first } = seen[0].body;
  assert.strictEqual(fallbacks, 'default');
  assert.deepStrictEqual(seen[1].body, first, 'the same body otherwise');
  seen.length = 0;
  reply = () => fail(400, 'invalid_request_error');
  await assert.rejects(reader.read(JPEG), failsWith('failed'));
  assert.strictEqual(seen.length, 2, 'refused both ways: not retried again');
});

test('failures, told by their kind', async () => {
  const cases = [[401, 'authentication_error', 'key'], [403, 'permission_error', 'key'], [429, 'rate_limit_error', 'busy'], [500, 'api_error', 'busy'], [529, 'overloaded_error', 'busy']];
  for (const [status, type, kind] of cases) {
    reply = () => fail(status, type);
    await assert.rejects(reader.read(JPEG), failsWith(kind), `${status}`);
  }
  const reason = (r) => (e) => e instanceof reader.TransferReadError && e.kind === 'failed' && e.reason === r;
  reply = () => ok('', { content: [], stop_reason: 'refusal' });
  await assert.rejects(reader.read(JPEG), reason('refusal'));
  reply = () => ok('{"amount":"4', { stop_reason: 'max_tokens' });
  await assert.rejects(reader.read(JPEG), reason('cut-short'));
  reply = () => ok('not json');
  await assert.rejects(reader.read(JPEG), reason('not-json'));
  reply = () => ok('[1]');
  await assert.rejects(reader.read(JPEG), reason('not-json'));
  // The answer in several text blocks (a fallback marks where it took over): joined.
  const whole = JSON.stringify(answer());
  reply = () => ok('', { content: [{ type: 'text', text: whole.slice(0, 30) }, { type: 'fallback', from: { model: 'a' }, to: { model: 'b' } }, { type: 'text', text: whole.slice(30) }] });
  assert.deepStrictEqual(await reader.read(JPEG), answer());
});

// ---------- The check ----------
test('a clean transfer to our number, for what is due: read, and no warning', () => {
  assert.deepStrictEqual(checked(), {
    amount: 425, currency: 'EGP', date: '2026-11-29', time: '20:12', reference: '123456789',
    to: '01012345678', toName: 'Ebda3', from: '01199998888', fromName: 'Ahmed Ali', app: 'InstaPay',
    status: 'success', problems: [], sure: 'high', warnings: [],
  });
});

test('the amount: Arabic and Western digits, thousands, currency words, a minus; within a piastre is the same', () => {
  const amount = (a) => checked({ amount: a }).amount;
  assert.strictEqual(amount('٤٢٥'), 425);
  assert.strictEqual(amount('٤٢٥٫٥٠ ج.م.'), 425.5);
  assert.strictEqual(amount('EGP 1,250.00'), 1250);
  assert.strictEqual(amount('١٬٢٥٠ جنيه'), 1250);
  assert.strictEqual(amount('-425.00 L.E.'), 425);
  assert.strictEqual(amount('+ 425 EGP'), 425);
  assert.strictEqual(amount(425), 425);
  for (const bad of ['', 'abc', '4.2.5', null, undefined, {}, ['425'], true, NaN]) assert.strictEqual(amount(bad), null, String(bad));
  // 0.01 either way is no warning; more is, with the difference to the piastre.
  assert.deepStrictEqual(kinds(checked({ amount: '425.01' })), []);
  assert.deepStrictEqual(kinds(checked({ amount: '424.99' })), []);
  assert.deepStrictEqual(warning(checked({ amount: '424.98' }), 'amountDiffers'), { kind: 'amountDiffers', due: 425, read: 424.98, diff: -0.02 });
  assert.deepStrictEqual(warning(checked({ amount: '400' }), 'amountDiffers'), { kind: 'amountDiffers', due: 425, read: 400, diff: -25 });
  assert.deepStrictEqual(warning(checked({ amount: '450.5' }, { due: 425.1 }), 'amountDiffers'), { kind: 'amountDiffers', due: 425.1, read: 450.5, diff: 25.4 });
  assert.deepStrictEqual(kinds(checked({ amount: '425' }, { due: '٤٢٥' })), [], 'what is due, as text, read the same way');
  assert.deepStrictEqual(kinds(checked({}, { due: null })), [], 'nothing due given: nothing to compare');
  assert.deepStrictEqual(kinds(checked({ amount: '' })), ['noAmount']);
});

test('the currency: Egyptian pounds in any of their names pass; anything else is said', () => {
  for (const c of ['EGP', 'egp', 'LE', 'L.E.', 'ج.م.', 'ج.م', 'جنيه', 'جنيه مصري', 'Egyptian Pound', null]) assert.deepStrictEqual(kinds(checked({ currency: c })), [], String(c));
  assert.deepStrictEqual(warning(checked({ currency: 'USD' }), 'currency'), { kind: 'currency', currency: 'USD' });
  assert.deepStrictEqual(warning(checked({ currency: null, amount: '$425' }), 'currency'), { kind: 'currency', currency: '$' });
  assert.deepStrictEqual(warning(checked({ currency: null, amount: '425 ريال' }), 'currency'), { kind: 'currency', currency: 'ريال' });
});

test('the date: English and Arabic month names, numbers day first, Arabic digits; unreadable is null, not a guess', () => {
  const date = (d) => checked({ date: d }).date;
  const same = ['29 Nov 2026', '29 November 2026', 'Sun, 29 Nov 2026', '29-Nov-2026', 'Nov 29, 2026', 'November 29th, 2026', '2026 Nov 29',
    '29 نوفمبر 2026', '٢٩ نوفمبر ٢٠٢٦', 'الأحد، ٢٩ نوفمبر ٢٠٢٦', '29 تشرين الثاني 2026', '29/11/2026', '٢٩/١١/٢٠٢٦', '29-11-2026', '29.11.2026',
    '29/11/26', '2026-11-29', '2026/11/29', '29/11/2026 20:12', '11/29/2026'];
  for (const d of same) assert.strictEqual(date(d), '2026-11-29', d);
  assert.strictEqual(date('03/04/2026'), '2026-04-03', 'day first');
  assert.strictEqual(date('3 أبريل 2026'), '2026-04-03');
  assert.strictEqual(date('3 ابريل 2026'), '2026-04-03');
  assert.strictEqual(date('1 Sept 2026'), '2026-09-01');
  assert.strictEqual(date('15 أغسطس 2026'), '2026-08-15');
  assert.strictEqual(date('15 آب 2026'), '2026-08-15');
  assert.strictEqual(date('1 كانون الثاني 2027'), '2027-01-01');
  assert.strictEqual(date('1 كانون الأول 2026'), '2026-12-01');
  for (const bad of ['29 Nov', '٢٩ نوفمبر', '31/02/2026', '29/13/2026', '13/13/2026', 'yesterday', '', null, 12, {}, '29 Foo 2026', '1899-01-01']) assert.strictEqual(date(bad), null, String(bad));
});

test('the time: 12 and 24 hours, Arabic ص / م, taken from the date when it is there', () => {
  const time = (t, d = '29 Nov 2026') => checked({ time: t, date: d }).time;
  assert.strictEqual(time('8:12 PM'), '20:12');
  assert.strictEqual(time('08:12 am'), '08:12');
  assert.strictEqual(time('12:05 AM'), '00:05');
  assert.strictEqual(time('12:05 PM'), '12:05');
  assert.strictEqual(time('٨:١٢ م'), '20:12');
  assert.strictEqual(time('٨:١٢ ص'), '08:12');
  assert.strictEqual(time('8:12 مساءً'), '20:12');
  assert.strictEqual(time('20:12:45'), '20:12');
  assert.strictEqual(time(null, '29/11/2026 20:12'), '20:12');
  for (const bad of ['25:00', '8:75', '13:00 PM', 'soon', '', 5, null]) assert.strictEqual(time(bad), null, String(bad));
});

test('our number: every Egyptian way of writing it, with Arabic digits, spaces and dashes', () => {
  for (const to of ['01012345678', '+201012345678', '+20 10 1234 5678', '00201012345678', '201012345678', '1012345678', '010-1234-5678', '٠١٠١٢٣٤٥٦٧٨', '(010) 1234 5678', '‎+20 101 234 5678‎', 'Ebda3 - 010 1234 5678', '01012345678@instapay']) {
    assert.deepStrictEqual(kinds(checked({ to })), [], to);
  }
  // Saved in another form, read in this one.
  for (const saved of ['+201012345678', '٠١٠١٢٣٤٥٦٧٨', '0020 101 234 5678']) assert.deepStrictEqual(kinds(checked({ to: '01012345678' }, { shopTo: [saved] })), [], saved);
  assert.deepStrictEqual(warning(checked({ to: '01012345679' }), 'notOurNumber'), { kind: 'notOurNumber', to: '01012345679' });
  assert.deepStrictEqual(kinds(checked({ to: '+201112345678' })), ['notOurNumber']);
});

test('a masked number matches when the digits that show fit', () => {
  for (const to of ['010****5678', '010*****678', '010xxxx5678', '010••••5678', '+2010****5678', '*******5678', '٠١٠****٥٦٧٨', '010…5678']) {
    assert.deepStrictEqual(kinds(checked({ to })), [], to);
  }
  for (const to of ['010****5679', '011****5678', '*******1234']) assert.deepStrictEqual(kinds(checked({ to })), ['notOurNumber'], to);
  // Too little shows to tell: no warning either way.
  for (const to of ['**********', '010*******', '***78']) assert.deepStrictEqual(kinds(checked({ to })), [], to);
});

test('an InstaPay address: any case, with or without @instapay', () => {
  for (const to of ['ebda3@instapay', 'EBDA3@InstaPay', 'ebda3', 'Ebda3 @instapay', '@ebda3', 'ebda*@instapay', 'EBD**3@instapay']) {
    assert.deepStrictEqual(kinds(checked({ to })), [], to);
  }
  assert.deepStrictEqual(kinds(checked({ to: 'someone@instapay' })), ['notOurNumber']);
  assert.deepStrictEqual(kinds(checked({ to: 'ebda@instapay' })), ['notOurNumber']);
  // Saved without the suffix, read with it.
  assert.deepStrictEqual(kinds(checked({ to: 'Ebda3@instapay' }, { shopTo: ['ebda3'] })), []);
  // Saved as objects too.
  assert.deepStrictEqual(kinds(checked({ to: '01012345678' }, { shopTo: [{ value: '01012345678' }] })), []);
  // Nothing saved, nothing to hold it against: no warning. Nothing read: nothing to say.
  assert.deepStrictEqual(kinds(checked({ to: '01099999999' }, { shopTo: [] })), []);
  assert.deepStrictEqual(kinds(checked({ to: null })), []);
});

test('dated before the order (by the shop\'s day in Cairo), or in the future', () => {
  assert.deepStrictEqual(warning(checked({ date: '28/11/2026' }), 'beforeOrder'), { kind: 'beforeOrder', date: '2026-11-28', orderDay: '2026-11-29' });
  // 23:30 UTC on the 28th is already the 29th in Cairo: a transfer on the 29th is not before it.
  assert.deepStrictEqual(kinds(checked({}, { orderAt: '2026-11-28T23:30:00Z' })), []);
  assert.deepStrictEqual(kinds(checked({ date: '28/11/2026' }, { orderAt: '2026-11-28T21:30:00Z' })), [], 'the 28th in Cairo');
  assert.deepStrictEqual(kinds(checked({}, { orderAt: new Date('2026-11-29T10:00:00Z') })), []);
  assert.deepStrictEqual(kinds(checked({}, { orderAt: Date.parse('2026-11-30T10:00:00Z') })), ['beforeOrder']);
  assert.deepStrictEqual(kinds(checked({}, { orderAt: 'not a time' })), []);
  assert.deepStrictEqual(kinds(checked({}, { orderAt: null })), []);
  assert.deepStrictEqual(warning(checked({ date: '1 Dec 2026' }), 'inFuture'), { kind: 'inFuture', date: '2026-12-01' });
  assert.deepStrictEqual(kinds(checked({ date: 'yesterday' })), [], 'an unread date says nothing');
});

test('sent before with another order: the same reference (spaces and dashes aside) or the same image', () => {
  const others = [
    { orderNumber: 'POD-1010', reference: 'ZZ-999999', hash: 'bb22' },
    { orderNumber: 'POD-1012', reference: '1234 567 89', hash: 'cc33' },
    { orderNumber: 'POD-1013', reference: null, hash: 'AA11' },
  ];
  assert.deepStrictEqual(checked({}, { others }).warnings, [
    { kind: 'usedBefore', orderNumber: 'POD-1012', by: 'reference' },
    { kind: 'usedBefore', orderNumber: 'POD-1013', by: 'image' },
  ]);
  assert.deepStrictEqual(kinds(checked({ reference: '١٢٣٤٥٦٧٨٩' }, { others: [others[1]], hash: null })), ['usedBefore'], 'Arabic digits');
  assert.deepStrictEqual(kinds(checked({ reference: 'tx-ab12cd' }, { others: [{ orderNumber: 7, reference: 'TXAB12CD' }] })), ['usedBefore']);
  // The same image and the same reference on one order: one warning, the image.
  assert.deepStrictEqual(checked({}, { others: [{ orderNumber: 'POD-1', reference: '123456789', hash: 'aa11' }] }).warnings, [{ kind: 'usedBefore', orderNumber: 'POD-1', by: 'image' }]);
  // A reference too short to be sure of, garbage in the list: nothing.
  assert.deepStrictEqual(kinds(checked({ reference: '12345' }, { others: [{ orderNumber: 'P', reference: '12345' }] })), []);
  assert.deepStrictEqual(kinds(checked({}, { others: [null, 'x', { reference: '123456789' }, { orderNumber: '', hash: 'aa11' }] })), []);
  assert.deepStrictEqual(kinds(checked({}, { others: 'nope', hash: 5 })), []);
});

test('what the screenshot itself shows: not a transfer, not complete, edited-looking, unsure, hard to read', () => {
  assert.deepStrictEqual(kinds(checked({ problems: ['not-a-transfer'], amount: '', to: '0999', date: '' })), ['notATransfer'], 'nothing else is held against a picture that is no transfer');
  assert.deepStrictEqual(checked({ status: 'pending' }).warnings, [{ kind: 'notSuccessful', status: 'pending' }]);
  assert.deepStrictEqual(checked({ status: 'failed', problems: ['failed-or-pending'] }).warnings, [{ kind: 'notSuccessful', status: 'failed' }]);
  assert.deepStrictEqual(checked({ problems: ['failed-or-pending'] }).warnings, [{ kind: 'notSuccessful', status: 'unknown' }]);
  assert.deepStrictEqual(kinds(checked({ problems: ['looks-edited'] })), ['looksEdited']);
  assert.deepStrictEqual(kinds(checked({ sure: 'low' })), ['unsure']);
  assert.deepStrictEqual(kinds(checked({ sure: 'medium' })), []);
  assert.deepStrictEqual(kinds(checked({ problems: ['several-transfers'] })), ['severalTransfers']);
  assert.deepStrictEqual(warning(checked({ problems: ['cut-off', 'blurry', 'blurry'] }), 'hardToRead'), { kind: 'hardToRead', problems: ['cut-off', 'blurry'] });
  assert.deepStrictEqual(checked({ problems: ['blurry', 'blurry', 'made-up', 7] }).problems, ['blurry']);
});

test('odd answers never throw: missing or wrong-typed fields are null', () => {
  const empty = { amount: null, currency: null, date: null, time: null, reference: null, to: null, toName: null, from: null, fromName: null, app: null, status: 'unknown', problems: [], sure: 'low' };
  for (const raw of [null, undefined, 'text', 42, [], [answer()], {}]) {
    const c = reader.check(raw, ctx());
    assert.deepStrictEqual({ ...c, warnings: undefined }, { ...empty, warnings: undefined }, JSON.stringify(raw));
    assert.deepStrictEqual(kinds(c), ['noAmount', 'unsure']);
  }
  const odd = reader.check({ amount: { n: 1 }, currency: 5, date: ['x'], time: {}, reference: false, to: [], toName: 1, from: {}, fromName: null, app: true, status: 'done', problems: 'blurry', sure: 'very' }, ctx());
  assert.deepStrictEqual(odd.status, 'unknown');
  assert.deepStrictEqual(odd.problems, []);
  assert.deepStrictEqual([odd.amount, odd.date, odd.time, odd.reference, odd.to, odd.app], [null, null, null, null, null, null]);
  assert.strictEqual(odd.currency, '5');
  // No options at all.
  assert.doesNotThrow(() => reader.check(answer()));
  assert.doesNotThrow(() => reader.check(answer(), { shopTo: [null, 5, {}, ''], others: [{}], due: 'abc', orderAt: {}, today: 'x' }));
  // Over-long text is cut.
  assert.strictEqual(checked({ reference: '9'.repeat(500) }).reference.length, 60);
});

// ---------- The lines ----------
test('the lines in Egyptian Arabic and English: what was read, then one line per warning', () => {
  const c = reader.check(answer({ amount: '400', problems: ['looks-edited'], sure: 'low', to: '01099999999' }), ctx({ others: [{ orderNumber: 'POD-1012', reference: '123456789' }] }));
  assert.deepStrictEqual(lines(c, 'ar'), [
    'المكتوب في الصورة: ٤٠٠ ج.م.، رقم العملية ⁨123456789⁩، ٢٩ نوفمبر ٨:١٢ م، لـ ⁨01099999999⁩ (⁨Ebda3⁩)، من ⁨Ahmed Ali⁩ ⁨01199998888⁩، عن طريق ⁨InstaPay⁩',
    'الإيصال ده اتبعت قبل كده مع طلب ⁨POD-1012⁩ (نفس رقم العملية)',
    'التحويل ده مش لرقمنا: اتبعت لـ ⁨01099999999⁩',
    'المبلغ في الصورة أقل من المطلوب (٤٢٥ ج.م.) بـ ٢٥ ج.م.',
    'الصورة شكلها متعدّلة: بصّ عليها كويس',
    'القراءة مش أكيدة',
  ]);
  assert.deepStrictEqual(lines(c, 'en'), [
    'Read from the screenshot: EGP 400, reference ⁨123456789⁩, 29 Nov 8:12 PM, to ⁨01099999999⁩ (⁨Ebda3⁩), from ⁨Ahmed Ali⁩ ⁨01199998888⁩, via ⁨InstaPay⁩',
    'This receipt was already sent with order ⁨POD-1012⁩ (the same reference)',
    'This transfer is not to one of our numbers: it went to ⁨01099999999⁩',
    'The amount in the screenshot is EGP 25 less than what is due (EGP 425)',
    'The image looks edited: look at it closely',
    'The reading is not certain',
  ]);
});

test('every warning has its line in both languages, in the site\'s words', () => {
  const all = {
    amount: 1250.5, currency: 'EGP', date: '2025-11-28', time: '09:05', reference: 'AB 12', to: 'x@instapay', toName: null, from: null, fromName: null, app: null,
    status: 'pending', problems: [], sure: 'low',
    warnings: [
      { kind: 'notATransfer' }, { kind: 'usedBefore', orderNumber: 'POD-1', by: 'image' }, { kind: 'notSuccessful', status: 'pending' },
      { kind: 'notSuccessful', status: 'failed' }, { kind: 'notSuccessful', status: 'unknown' }, { kind: 'notOurNumber', to: 'x@instapay' },
      { kind: 'noAmount' }, { kind: 'amountDiffers', due: 1000, read: 1250.5, diff: 250.5 }, { kind: 'currency', currency: 'USD' },
      { kind: 'beforeOrder', date: '2025-11-28', orderDay: '2026-11-29' }, { kind: 'inFuture', date: '2026-12-01' }, { kind: 'looksEdited' },
      { kind: 'severalTransfers' }, { kind: 'hardToRead', problems: ['blurry', 'cut-off'] }, { kind: 'unsure' }, { kind: 'made-up' }, null,
    ],
  };
  const ar = lines(all, 'ar');
  const en = lines(all, 'en');
  assert.strictEqual(ar.length, 16, 'the summary and fifteen warnings; nothing for one it does not know');
  assert.strictEqual(en.length, 16);
  assert.match(ar[0], /^المكتوب في الصورة: ⁨1250.5 EGP⁩، رقم العملية ⁨AB 12⁩، ٢٨ نوفمبر ٢٠٢٥ ٩:٠٥ ص، لـ ⁨x@instapay⁩$/, 'another year is said; a foreign currency shows as read');
  assert.match(en[0], /^Read from the screenshot: ⁨1250.5 EGP⁩, reference ⁨AB 12⁩, 28 Nov 2025 9:05 AM, to ⁨x@instapay⁩$/);
  assert.ok(ar.includes('مش باين إنها صورة تحويل'));
  assert.ok(ar.includes('الإيصال ده اتبعت قبل كده مع طلب ⁨POD-1⁩ (نفس الصورة)'));
  assert.ok(ar.includes('التحويل في الصورة مش مكتمل (مستني / فشل)'));
  assert.ok(ar.includes('التحويل في الصورة فشل'));
  assert.ok(ar.includes('المبلغ في الصورة أكتر من المطلوب (١٬٠٠٠ ج.م.) بـ ٢٥٠٫٥٠ ج.م.'));
  assert.ok(en.includes('The amount in the screenshot is EGP 250.50 more than what is due (EGP 1,000)'));
  assert.ok(ar.includes('التاريخ في الصورة قبل ما الطلب يتعمل (٢٨ نوفمبر ٢٠٢٥، والطلب اتعمل ٢٩ نوفمبر)'));
  assert.ok(ar.includes('الصورة مش واضحة وجزء منها مقطوع'));
  assert.ok(ar.includes('القراءة مش أكيدة'));
  for (const l of ar) {
    assert.doesNotMatch(l, /[\d٠-٩]\s*·|·\s*[\d٠-٩]/, `no "·" next to digits: ${l}`);
    assert.doesNotMatch(l, /محل|المتجر/, l);
    // The shop's own words in Arabic digits: Western digits only inside an isolate (what the screenshot showed).
    assert.doesNotMatch(l.replace(/⁨[^⁩]*⁩/g, ''), /[0-9]/, `Western digits outside an isolate: ${l}`);
  }
  for (const l of en) assert.doesNotMatch(l, /[؀-ۿ]/, `no Arabic in English: ${l}`);
});

test('nothing read, nothing claimed; odd input to the lines never throws', () => {
  assert.deepStrictEqual(reader.messages(reader.check({ problems: ['not-a-transfer'] }, ctx()), 'ar', { today: TODAY }), ['مش باين إنها صورة تحويل']);
  assert.deepStrictEqual(reader.messages(null, 'en'), []);
  assert.deepStrictEqual(reader.messages({ warnings: 'x', date: 'garbage', time: '9', amount: '5' }, 'ar'), []);
  // Without a day given, this year is the shop's own.
  const year = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric' }).format(new Date());
  const now = reader.messages({ date: `${year}-01-02`, warnings: [] }, 'en').map(plain);
  assert.deepStrictEqual(now, ['Read from the screenshot: 2 Jan']);
});
