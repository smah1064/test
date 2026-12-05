'use strict';

// Code check (#210), batch 2: sharp used as its 0.35 documentation says, and the data store's lock.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');

test('enhancePhoto keeps a phone photo\'s shape: the size is read after the EXIF turn (portrait stays portrait)', async () => {
  const { enhancePhoto } = require('../src/printfiles');
  // Stored 400 x 300 with EXIF orientation 6: shown upright it is 300 wide and 400 high, like an iPhone portrait.
  const photo = await sharp({ create: { width: 400, height: 300, channels: 3, background: '#4477aa' } }).jpeg().withMetadata({ orientation: 6 }).toBuffer();
  const out = await enhancePhoto(photo, 2);
  const meta = await sharp(out.data).metadata();
  assert.ok(meta.height > meta.width, `portrait out, got ${meta.width} x ${meta.height}`);
  assert.deepStrictEqual([out.width, out.height], [meta.width, meta.height], 'the reported size is the real one');
  assert.strictEqual(Math.round((meta.height / meta.width) * 100) / 100, Math.round((400 / 300) * 100) / 100, 'the same proportions, nothing cut off');
});

test('enhancePhoto: a photo with no EXIF turn is as before', async () => {
  const { enhancePhoto } = require('../src/printfiles');
  const photo = await sharp({ create: { width: 400, height: 300, channels: 3, background: '#aa7744' } }).jpeg().toBuffer();
  const out = await enhancePhoto(photo, 2);
  assert.deepStrictEqual([out.width, out.height], [800, 600]);
});

test('importer: a picture cut off half way (from a visitor\'s link) is refused, not decoded as best it can', async () => {
  const { fetchImage, ImportError } = require('../src/importer');
  const noisy = Buffer.alloc(300 * 300 * 3);
  for (let i = 0; i < noisy.length; i++) noisy[i] = (i * 7919) % 251;
  const whole = await sharp(noisy, { raw: { width: 300, height: 300, channels: 3 } }).jpeg({ quality: 90 }).toBuffer();
  const cut = whole.subarray(0, Math.floor(whole.length / 2));
  const get = async (url) => ({ body: cut, url });
  await assert.rejects(fetchImage('https://example.com/a.jpg', {}, get), (e) => e instanceof ImportError && e.code === 'importNotImage');
  // A whole picture still comes through.
  const ok = await fetchImage('https://example.com/a.jpg', {}, async (url) => ({ body: whole, url }));
  assert.deepStrictEqual([ok.width, ok.height], [300, 300]);
});

test('store: while another copy holds the lock, a save is refused (busy, try again), never written without the lock', { timeout: 20e3 }, () => {
  const { Store } = require('../src/store');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'c7-store-'));
  try {
    const store = new Store(dir);
    store.mutate((db) => { db.nextOrderNumber = 2000; });
    const before = fs.readFileSync(store.dbPath, 'utf8');
    // Another copy of the app is saving: its lock file is fresh (not one left by a crash).
    fs.writeFileSync(store.lockPath, '99999');
    assert.throws(() => store.mutate((db) => { db.nextOrderNumber = 3000; }), (e) => e.status === 503 && e.key === 'savingBusy');
    assert.strictEqual(fs.readFileSync(store.dbPath, 'utf8'), before, 'nothing written');
    assert.ok(fs.existsSync(store.lockPath), 'the other copy\'s lock is left alone');
    // Once the other copy is done, saving works again.
    fs.rmSync(store.lockPath);
    store.mutate((db) => { db.nextOrderNumber = 3000; });
    assert.strictEqual(JSON.parse(fs.readFileSync(store.dbPath, 'utf8')).nextOrderNumber, 3000);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('store: the message for a refused save exists in both languages', () => {
  const i18n = require('../src/i18n');
  const msgs = i18n.MESSAGES || i18n.messages || {};
  const m = msgs.savingBusy || (i18n.format && { en: i18n.format('savingBusy', {}, 'en'), ar: i18n.format('savingBusy', {}, 'ar') });
  assert.ok(m && m.en && m.ar && m.en !== 'savingBusy' && m.ar !== 'savingBusy');
});
