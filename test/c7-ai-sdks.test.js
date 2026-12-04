'use strict';

// Code check (#210), batch 1: the AI SDKs used as their current documentation says.
// Stand-in servers only: no request reaches Anthropic or Google, no credits are spent.
const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const sharp = require('sharp');

const json = (res, status, body) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
const readBody = (req) => new Promise((resolve) => { let s = ''; req.on('data', (c) => { s += c; }); req.on('end', () => resolve(s ? JSON.parse(s) : {})); });

// ---------- Google Gemini (@google/genai) ----------
const gemini = { asked: [], answer: null };
const geminiMock = http.createServer(async (req, res) => {
  const body = await readBody(req);
  gemini.asked.push({ url: req.url, body });
  gemini.answer(res, body, gemini.asked.length);
});
// ---------- Claude (@anthropic-ai/sdk) ----------
const claude = { asked: [], answer: null };
const claudeMock = http.createServer(async (req, res) => {
  const body = await readBody(req);
  claude.asked.push(body);
  claude.answer(res, body);
});

test.before(async () => {
  await new Promise((r) => geminiMock.listen(0, '127.0.0.1', r));
  await new Promise((r) => claudeMock.listen(0, '127.0.0.1', r));
  process.env.GEMINI_API_KEY = 'test-key';
  process.env.GEMINI_VERTEX = '0';
  process.env.GEMINI_API_BASE = `http://127.0.0.1:${geminiMock.address().port}`;
  process.env.ANTHROPIC_API_KEY = 'test-key';
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${claudeMock.address().port}`;
});
test.after(() => {
  for (const k of ['GEMINI_API_KEY', 'GEMINI_VERTEX', 'GEMINI_API_BASE', 'ANTHROPIC_API_KEY', 'ANTHROPIC_BASE_URL']) delete process.env[k];
  geminiMock.close();
  claudeMock.close();
});

const picture = () => sharp({ create: { width: 64, height: 64, channels: 3, background: '#88aacc' } }).jpeg().toBuffer();

test('Gemini: an answer asking to be continued is not sent again (one call, one paid request)', async () => {
  const cartoon = require('../src/cartoon');
  const png = (await sharp({ create: { width: 32, height: 32, channels: 3, background: '#ffffff' } }).png().toBuffer()).toString('base64');
  gemini.asked.length = 0;
  // The first answer ends with CONTINUATION and a token (the SDK's automatic continuation would send the request
  // again with it); a second request would get a picture.
  gemini.answer = (res, body, n) => json(res, 200, n === 1
    ? { candidates: [{ content: { role: 'model', parts: [{ text: 'part one' }] }, finishReason: 'CONTINUATION', continuationToken: 'dG9rZW4=' }] }
    : { candidates: [{ content: { role: 'model', parts: [{ inlineData: { mimeType: 'image/png', data: png } }] }, finishReason: 'STOP' }] });
  const page = await picture();
  await assert.rejects(cartoon.redrawPage(page, page, 'story'), (e) => e instanceof cartoon.CartoonError && e.reason === 'CONTINUATION');
  assert.strictEqual(gemini.asked.length, 1, 'exactly one request reached the model');
  // (automaticContinuation is the SDK's own setting: it is not sent to Google.)
  assert.ok(!JSON.stringify(gemini.asked[0].body).includes('automaticContinuation'));
});

test('Gemini: words.js calls go through the same single-request path', async () => {
  const cartoon = require('../src/cartoon');
  gemini.asked.length = 0;
  // (Answered CONTINUATION every time, the SDK as it ships keeps asking again with no end: found while writing this.)
  gemini.answer = (res, body, n) => json(res, 200, n === 1
    ? { candidates: [{ content: { role: 'model', parts: [{ text: '{"lines": [' }] }, finishReason: 'CONTINUATION', continuationToken: 'dG9rZW4=' }] }
    : { candidates: [{ content: { role: 'model', parts: [{ text: ']}' }] }, finishReason: 'STOP' }] });
  await cartoon.callGemini({ model: 'gemini-test', contents: [{ role: 'user', parts: [{ text: 'hi' }] }], config: { responseMimeType: 'application/json' } });
  assert.strictEqual(gemini.asked.length, 1);
});

test('Claude (ai.js): an answer cut short by max_tokens is told apart from a bad answer', async () => {
  const ai = require('../src/ai');
  claude.answer = (res, body) => json(res, 200, {
    id: 'msg_test', type: 'message', role: 'assistant', model: body.model,
    content: [{ type: 'text', text: '{"slogans": [{"text": "half' }],
    stop_reason: 'max_tokens', stop_sequence: null, usage: { input_tokens: 10, output_tokens: 2000 },
  });
  await assert.rejects(ai.slogans({ about: 'a birthday', tone: 'funny', lang: 'en' }), (e) => e instanceof ai.AiError && e.key === 'aiFailed' && e.reason === 'cut-short');
});

test('Claude (ai.js): a whole answer still works, sent as the docs say', async () => {
  const ai = require('../src/ai');
  claude.asked.length = 0;
  claude.answer = (res, body) => json(res, 200, {
    id: 'msg_test', type: 'message', role: 'assistant', model: body.model,
    content: [{ type: 'text', text: JSON.stringify({ slogans: [{ text: 'Best day ever', font: 'Bebas Neue' }] }) }],
    stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 10, output_tokens: 20 },
  });
  const out = await ai.slogans({ about: 'a birthday', tone: 'funny', lang: 'en' });
  assert.deepStrictEqual(out, [{ text: 'Best day ever', font: 'Bebas Neue' }]);
  const sent = claude.asked[0];
  assert.deepStrictEqual(sent.output_config.format.type, 'json_schema');
  for (const k of ['temperature', 'top_p', 'top_k', 'thinking', 'output_format']) assert.ok(!(k in sent), `${k} is not sent`);
});
