'use strict';

/**
 * #360: iPhone photos (HEIC) are decoded in a worker thread (src/heic-thread.js), one at a time, so the shop keeps
 * answering everyone else meanwhile. A decode that runs past `timeoutMs` (30 s) ends the thread (a new one starts for the next
 * photo). `heicSize` reads the photo's size from the file before decoding, so a photo far bigger than any iPhone's is
 * refused without decoding it. The thread ends after each photo, so the decoder's memory is given back (#365).
 */
const path = require('path');
const { Worker } = require('worker_threads');

let worker = null;
let nextId = 1;
const waiting = new Map(); // id -> { resolve, reject, timer }

function start() {
  const me = new Worker(path.join(__dirname, 'heic-thread.js'));
  worker = me;
  me.unref();
  me.on('message', ({ id, ok, jpeg, error }) => {
    const w = waiting.get(id);
    if (!w) return;
    waiting.delete(id);
    clearTimeout(w.timer);
    if (ok) w.resolve(Buffer.from(jpeg));
    else w.reject(new Error(error || 'heic'));
    // (#365, Management 6 Dec: the decoder's memory (WebAssembly) never shrinks while its thread lives, so the thread is
    // thrown away after each photo and all of it is given back; the next photo starts a new one, about 0.2 s.)
    if (!waiting.size) stop();
  });
  // (A thread that crashed fails the photos waiting on it; one that was ended on purpose, after its photo, says nothing:
  // the next photo's thread may already be running.)
  const fail = (e) => {
    if (worker !== me) return;
    for (const [, w] of waiting) { clearTimeout(w.timer); w.reject(e instanceof Error ? e : new Error('heic worker stopped')); }
    waiting.clear();
    worker = null;
  };
  me.on('error', fail);
  me.on('exit', () => fail(new Error('heic worker stopped')));
}

/** The JPEG of a HEIC photo, decoded off the shop's thread. */
function convert(buffer, { timeoutMs = 30000 } = {}) {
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
 * The boxes inside buf[from, to): [{ type, start, end }] (start: where the box's own contents begin). Stops at a broken box.
 */
function boxes(buf, from, to) {
  const out = [];
  let i = from;
  while (i + 8 <= to) {
    let size = buf.readUInt32BE(i);
    const type = buf.toString('latin1', i + 4, i + 8);
    let head = 8;
    if (size === 1) {
      if (i + 16 > to) break;
      size = Number(buf.readBigUInt64BE(i + 8));
      head = 16;
    } else if (size === 0) size = to - i;
    if (size < head || i + size > to) break;
    out.push({ type, start: i + head, end: i + size });
    i += size;
  }
  return out;
}

/**
 * The largest image size the file declares, { w, h }, or null when it declares none (then it is no photo the decoder
 * could open). Read the way the format is built (#365): meta → iprp → ipco → every `ispe` (the whole picture, its tiles,
 * its small preview). The decoder never decodes more than what is declared there (it refuses a bigger picture), so this
 * is the size a decode can cost.
 */
function heicSize(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 16) return null;
  let best = null;
  const meta = boxes(buf, 0, buf.length).find((b) => b.type === 'meta');
  if (!meta) return null;
  for (const iprp of boxes(buf, meta.start + 4, meta.end).filter((b) => b.type === 'iprp')) { // (meta is a full box: 4 bytes of version and flags)
    for (const ipco of boxes(buf, iprp.start, iprp.end).filter((b) => b.type === 'ipco')) {
      for (const ispe of boxes(buf, ipco.start, ipco.end).filter((b) => b.type === 'ispe')) {
        if (ispe.end - ispe.start < 12) continue;
        const w = buf.readUInt32BE(ispe.start + 4);
        const h = buf.readUInt32BE(ispe.start + 8);
        if (w > 0 && h > 0 && (!best || w * h > best.w * best.h)) best = { w, h };
      }
    }
  }
  return best;
}

function stop() {
  if (worker) { const w = worker; worker = null; return w.terminate(); }
  return Promise.resolve();
}

module.exports = { convert, heicSize, stop };
