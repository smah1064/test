'use strict';

// QA #34: the dashboard's lists are compressed, and a refresh of an unchanged list is answered 304 (no body).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const zlib = require('zlib');
const { createApp } = require('../src/app');

let server;
let base;
let dataDir;
let token;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-list-refresh-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', cleanupEvery: 0, requireApproval: false });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  token = (await (await fetch(base + '/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'secret' }) })).json()).token;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

// (node's fetch always decompresses: a plain request shows the bytes as sent.)
const raw = (url, headers = {}) => new Promise((resolve, reject) => {
  http.get(base + url, { headers: { Authorization: `Bearer ${token}`, ...headers } }, (res) => {
    const chunks = [];
    res.on('data', (c) => chunks.push(c));
    res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
  }).on('error', reject);
});

test('a big list comes compressed when the browser accepts it, with an ETag', async () => {
  const r = await raw('/api/admin/library', { 'Accept-Encoding': 'gzip' });
  assert.strictEqual(r.status, 200);
  assert.ok(r.headers.etag, 'an ETag');
  if (r.headers['content-encoding']) {
    assert.strictEqual(r.headers['content-encoding'], 'gzip');
    assert.ok(JSON.parse(zlib.gunzipSync(r.body).toString('utf8')));
  } else {
    assert.ok(r.body.length <= 4096, 'only small answers go uncompressed');
  }
  const plain = await raw('/api/admin/library');
  assert.strictEqual(plain.headers['content-encoding'], undefined);
  assert.ok(JSON.parse(plain.body.toString('utf8')));
});

test('the same list asked again with its ETag: 304, no body; a changed list: 200', async () => {
  const first = await raw('/api/admin/orders');
  assert.strictEqual(first.status, 200);
  const again = await raw('/api/admin/orders', { 'If-None-Match': first.headers.etag });
  assert.strictEqual(again.status, 304);
  assert.strictEqual(again.body.length, 0);
  const stale = await raw('/api/admin/orders', { 'If-None-Match': 'W/"old"' });
  assert.strictEqual(stale.status, 200);
});

test('signed out: still 401, never a cached list', async () => {
  const r = await new Promise((resolve) => http.get(base + '/api/admin/orders', (res) => { res.resume(); resolve(res.statusCode); }));
  assert.strictEqual(r, 401);
});
