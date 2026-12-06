'use strict';

/**
 * #360: iPhone photos (HEIC) are decoded in a worker thread (src/heic-thread.js), one at a time, so the shop keeps
 * answering everyone else meanwhile. A decode that runs past `timeoutMs` ends the thread (a new one starts for the next
 * photo). `heicSize` reads the photo's size from the file before decoding, so a photo far bigger than any iPhone's is
 * refused without decoding it.
 */
const path = require('path');
const { Worker } = require('worker_threads');

let worker = null;
let nextId = 1;
const waiting = new Map(); // id -> { resolve, reject, timer }

function start() {
  worker = new Worker(path.join(__dirname, 'heic-thread.js'));
  worker.unref();
  worker.on('message', ({ id, ok, jpeg, error }) => {
    const w = waiting.get(id);
    if (!w) return;
    waiting.delete(id);
    clearTimeout(w.timer);
    if (ok) w.resolve(Buffer.from(jpeg));
    else w.reject(new Error(error || 'heic'));
    if (!waiting.size && worker) worker.unref(); // (idle: it never keeps the shop, or a test, from closing)
  });
  const fail = (e) => {
    for (const [, w] of waiting) { clearTimeout(w.timer); w.reject(e instanceof Error ? e : new Error('heic worker stopped')); }
    waiting.clear();
    worker = null;
  };
  worker.on('error', fail);
  worker.on('exit', () => fail(new Error('heic worker stopped')));
}

/** The JPEG of a HEIC photo, decoded off the shop's thread. */
function convert(buffer, { timeoutMs = 60000 } = {}) {
  if (!worker) start();
  const id = nextId++;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      waiting.delete(id);
      reject(new Error('heic timeout'));
      if (worker) { const w = worker; worker = null; w.terminate().catch(() => {}); }
    }, timeoutMs);
    timer.unref();
    waiting.set(id, { resolve, reject, timer });
    worker.ref();
    const copy = Uint8Array.from(buffer);
    worker.postMessage({ id, buffer: copy.buffer }, [copy.buffer]);
  });
}

/**
 * The largest image size the file declares (its `ispe` boxes: the whole picture, and its tiles), { w, h }, or null.
 * Read from the first 256 KB, where the file's description is.
 */
function heicSize(buf) {
  let best = null;
  const end = Math.min(buf.length - 20, 256 * 1024);
  for (let i = 4; i < end; i++) {
    if (buf[i] !== 0x69 || buf[i + 1] !== 0x73 || buf[i + 2] !== 0x70 || buf[i + 3] !== 0x65) continue; // 'ispe'
    const w = buf.readUInt32BE(i + 8);
    const h = buf.readUInt32BE(i + 12);
    if (w > 0 && h > 0 && (!best || w * h > best.w * best.h)) best = { w, h };
  }
  return best;
}

function stop() {
  if (worker) { const w = worker; worker = null; return w.terminate(); }
  return Promise.resolve();
}

module.exports = { convert, heicSize, stop };
