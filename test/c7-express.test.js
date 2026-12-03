'use strict';

// Code check (#210), batch 3: Express used as its documentation says.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApp } = require('../src/app');

let dataDir;
let app;
test.before(() => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'c7-express-'));
  app = createApp({ dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, requireApproval: false });
});
test.after(() => fs.rmSync(dataDir, { recursive: true, force: true }));

/** The app's own error handler: the last middleware with four arguments (err, req, res, next). */
function errorHandler() {
  const stack = (app._router || app.router).stack; // (Express 4 keeps it in _router; reading app.router there throws.)
  const layers = stack.filter((l) => l.handle && l.handle.length === 4);
  assert.ok(layers.length, 'the app has an error handler');
  return layers[layers.length - 1].handle;
}
const fakeReq = () => ({ headers: {}, get: () => '', query: {}, cookies: {}, acceptsLanguages: () => false, path: '/x', url: '/x' });

test('error handler: an error after the response started goes to Express\'s own handler (docs: "if (res.headersSent) return next(err)")', () => {
  const handle = errorHandler();
  let wrote = false;
  const res = { headersSent: true, status() { wrote = true; return this; }, json() { wrote = true; return this; }, set() { return this; } };
  let passed = null;
  const err = Object.assign(new Error('the disk went away half way through a download'), { status: 500 });
  const errBefore = console.error;
  console.error = () => {};
  try {
    handle(err, fakeReq(), res, (e) => { passed = e; });
  } finally {
    console.error = errBefore;
  }
  assert.strictEqual(passed, err, 'handed to next(err), which closes the connection');
  assert.strictEqual(wrote, false, 'no second answer written');
});

test('error handler: an error before anything was sent still gets our translated JSON answer', () => {
  const handle = errorHandler();
  let status = 0;
  let body = null;
  const res = { headersSent: false, status(s) { status = s; return this; }, json(b) { body = b; return this; }, set() { return this; } };
  handle(Object.assign(new Error('x'), { status: 404 }), fakeReq(), res, () => assert.fail('not passed on'));
  assert.strictEqual(status, 404);
  assert.ok(body && typeof body.error === 'string' && body.error.length);
});

test('error handler: a "status" that is not an HTTP error code is answered as a server error (Express 5 throws on it)', () => {
  const handle = errorHandler();
  const errBefore = console.error;
  console.error = () => {};
  try {
    for (const odd of [1000, 'ENOENT', 0, 302, 42.5]) {
      let status = 0;
      let body = null;
      const res = { headersSent: false, status(s) { status = s; return this; }, json(b) { body = b; return this; }, set() { return this; } };
      handle(Object.assign(new Error('x'), { status: odd }), fakeReq(), res, () => assert.fail('not passed on'));
      assert.strictEqual(status, 500, `status ${JSON.stringify(odd)} answered as 500`);
      assert.ok(body && body.error);
    }
  } finally {
    console.error = errBefore;
  }
});
