'use strict';

/**
 * #360: the HEIC decoder's own thread. heic-convert is plain JavaScript: run on the shop's thread, one iPhone photo froze
 * every other visitor for its whole decode (0.3 s for 1 MP, seconds for 12–48 MP). Here it runs beside the shop; the
 * shop's thread only posts the photo and waits (src/heic-convert-worker.js).
 */
const { parentPort } = require('worker_threads');
const convert = require('heic-convert');

parentPort.on('message', async ({ id, buffer }) => {
  try {
    const jpeg = await convert({ buffer: Buffer.from(buffer), format: 'JPEG', quality: 0.92 });
    const out = Buffer.from(jpeg);
    parentPort.postMessage({ id, ok: true, jpeg: out.buffer.slice(out.byteOffset, out.byteOffset + out.length) });
  } catch (e) {
    parentPort.postMessage({ id, ok: false, error: String((e && e.message) || e).slice(0, 300) });
  }
});
