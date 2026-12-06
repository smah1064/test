'use strict';
/**
 * Code check (#210), batch 4c: big print PDFs are built on a worker thread, not on the web process's event loop.
 *
 * pdfkit 0.21 embeds a PNG that has transparency by splitting its alpha channel itself, synchronously
 * (PNGImage.splitAlphaChannel: decodePixelsSync + zlib.deflateSync over the whole raster). For a DTF film or a
 * 300-dpi print that is seconds of blocked event loop (every visitor waits) and about twice the raw pixels in memory.
 * Opaque PNGs are passed through without decoding, so they stay on the main thread.
 *
 *   inWorker(file, fn, args)   runs require(file)[fn](...args) on a worker thread; resolves with its result
 *                              (PDF_IN_WORKER=off: in this process, as before)
 *   pngHasAlpha(buf)           true for a PNG pdfkit would decode (colour type with alpha, or a tRNS chunk)
 */
const path = require('path');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');

const MAX_AT_ONCE = Math.max(1, Number(process.env.PDF_WORKERS) || 2);
const MAX_MB = Number(process.env.PDF_WORKER_MB) || 1024; // a worker's own JS heap; pixels live in Buffers outside it

let running = 0;
const waiting = [];
const take = () => new Promise((resolve) => (running < MAX_AT_ONCE ? (running++, resolve()) : waiting.push(resolve)));
const give = () => { const next = waiting.shift(); if (next) next(); else running--; };

/** True when the code is already running on one of these workers (it then builds the PDF itself). */
const onWorker = !isMainThread && workerData && workerData.ebda3PdfJob === true;

function pngHasAlpha(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 33 || buf.readUInt32BE(0) !== 0x89504e47) return false;
  const colourType = buf[25];
  if (colourType === 4 || colourType === 6) return true;
  // Palette or grey PNGs with a tRNS chunk are given a soft mask too.
  for (let at = 8; at + 8 <= buf.length;) {
    const len = buf.readUInt32BE(at);
    const type = buf.toString('latin1', at + 4, at + 8);
    if (type === 'tRNS') return true;
    if (type === 'IDAT' || type === 'IEND') return false;
    at += 12 + len;
  }
  return false;
}

async function inWorker(file, fn, args) {
  // PDF_IN_WORKER=off builds in this process as before (a way back on the server; tests that watch pdfkit's calls).
  if (process.env.PDF_IN_WORKER === 'off') return require(path.resolve(file))[fn](...args);
  await take();
  try {
    return await new Promise((resolve, reject) => {
      const w = new Worker(__filename, {
        workerData: { ebda3PdfJob: true, file: path.resolve(file), fn, args },
        resourceLimits: { maxOldGenerationSizeMb: MAX_MB },
      });
      let done = false;
      w.once('message', (m) => {
        done = true;
        if (m && m.ok) resolve(asBuffers(m.result));
        else reject(Object.assign(new Error((m && m.message) || 'pdfFailed'), m && m.status ? { status: m.status } : {}));
      });
      w.once('error', (e) => { done = true; reject(e); });
      w.once('exit', (code) => { if (!done) reject(new Error(`PDF worker stopped (${code})`)); });
    });
  } finally {
    give();
  }
}

/** A Buffer arrives as a plain Uint8Array: made a Buffer again (no copy), at the top level or one level in. */
function asBuffers(v) {
  const one = (x) => (x instanceof Uint8Array && !Buffer.isBuffer(x) ? Buffer.from(x.buffer, x.byteOffset, x.byteLength) : x);
  if (v instanceof Uint8Array) return one(v);
  if (v && typeof v === 'object' && !Array.isArray(v)) for (const k of Object.keys(v)) v[k] = one(v[k]);
  return v;
}

/** Buffers in the answer are sent back without a copy. */
function transferList(v) {
  if (Buffer.isBuffer(v) || v instanceof Uint8Array) return v.byteOffset === 0 && v.byteLength === v.buffer.byteLength ? [v.buffer] : [];
  if (v && typeof v === 'object') return Object.values(v).flatMap((x) => (x instanceof Uint8Array ? transferList(x) : []));
  return [];
}

// Exported before the job runs: the module the job loads requires this one again.
module.exports = { inWorker, pngHasAlpha, onWorker };

if (onWorker) {
  (async () => {
    try {
      const result = await require(workerData.file)[workerData.fn](...workerData.args);
      parentPort.postMessage({ ok: true, result }, transferList(result));
    } catch (e) {
      parentPort.postMessage({ ok: false, message: e && e.message, status: e && e.status });
    }
  })();
}

