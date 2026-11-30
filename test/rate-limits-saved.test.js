'use strict';

// Security review 28 Nov: the host stops the app after 5 quiet minutes and the per-visitor limits started again
// from zero. They are now kept in a file (hashed keys, no IP addresses) and read back when the app starts.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { PersistentRateLimiter } = require('../src/security');

test('per-visitor limits survive a restart; the file holds no addresses', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-rl-'));
  const file = path.join(dir, '.rate-limits.json');
  const rules = [{ max: 3, ms: 3600e3 }];
  const a = new PersistentRateLimiter(file);
  for (let i = 0; i < 3; i++) assert.strictEqual(a.hit('coupon:203.0.113.9', rules), 0);
  assert.ok(a.hit('coupon:203.0.113.9', rules) > 0, 'over the limit');
  a.save();
  const text = fs.readFileSync(file, 'utf8');
  assert.ok(!text.includes('203.0.113.9') && !text.includes('coupon'), 'hashed keys only');
  // "Restarted": a new limiter on the same file still counts the earlier tries.
  const b = new PersistentRateLimiter(file);
  assert.ok(b.hit('coupon:203.0.113.9', rules) > 0, 'still over the limit after a restart');
  assert.strictEqual(b.hit('coupon:198.51.100.7', rules), 0, 'another visitor is not');
  // Another copy's counts are merged, not overwritten.
  const c = new PersistentRateLimiter(file);
  c.hit('orders:192.0.2.1', rules);
  c.save();
  b.save();
  const d = new PersistentRateLimiter(file);
  assert.ok(d.check('orders:192.0.2.1', rules).list.length === 1);
  assert.ok(typeof d.check('coupon:203.0.113.9', rules) === 'number');
  // A broken file is ignored.
  fs.writeFileSync(file, '{not json');
  assert.strictEqual(new PersistentRateLimiter(file).hit('x:1', rules), 0);
  fs.rmSync(dir, { recursive: true, force: true });
});

// Live test, 30 Nov 2026 (#96): the host runs more than one copy of the app at once. Each copy counted on its own, so
// 16 wrong coupon codes from one visitor (8 and 8) never reached the limit of 15. The copies now share their counts.
test('two copies running together share a visitor\'s counts: the limit is reached once, not once per copy', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-rl2-'));
  const file = path.join(dir, '.rate-limits.json');
  const rules = [{ max: 15, ms: 10 * 60e3 }];
  const a = new PersistentRateLimiter(file, { delayMs: 20 });
  const b = new PersistentRateLimiter(file, { delayMs: 20 });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let refusedAt = 0;
  // One visitor, a try every 60 ms, the copies taking turns (as the host hands requests out).
  for (let i = 1; i <= 20 && !refusedAt; i += 1) {
    if ((i % 2 ? a : b).hit('couponTry:203.0.113.5', rules)) refusedAt = i;
    await wait(60);
  }
  assert.ok(refusedAt >= 16 && refusedAt <= 17, `refused at try ${refusedAt} (each copy alone would allow 30)`);
  // Both copies now refuse; another visitor is not affected; a copy started later knows too.
  assert.ok(a.hit('couponTry:203.0.113.5', rules) > 0 && b.hit('couponTry:203.0.113.5', rules) > 0);
  assert.strictEqual(a.hit('couponTry:198.51.100.7', rules), 0);
  await wait(60);
  assert.ok(new PersistentRateLimiter(file).hit('couponTry:203.0.113.5', rules) > 0);
  // Tries in the same millisecond on two copies are both counted once each side wrote (never fewer than either saw).
  const c = new PersistentRateLimiter(file, { delayMs: 5 });
  const d = new PersistentRateLimiter(file, { delayMs: 5 });
  for (let i = 0; i < 3; i += 1) { c.hit('orders:192.0.2.9', [{ max: 100, ms: 3600e3 }]); d.hit('orders:192.0.2.9', [{ max: 100, ms: 3600e3 }]); }
  await wait(80);
  c.save(); d.save(); c.save();
  assert.ok(c.check('orders:192.0.2.9', [{ max: 100, ms: 3600e3 }]).list.length >= 3);
  fs.rmSync(dir, { recursive: true, force: true });
});
