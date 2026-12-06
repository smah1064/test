'use strict';

// Laser / CNC design files → one vector model in mm (issue #352, approved by Management).
// readVector(buffer, ext) reads SVG, DXF, PDF, AI and EPS as exact vectors (never a traced picture), so the
// workshop file can be rebuilt later with the customer's changes:
//   { format, unitsKnown, width, height, items: [{ id, d, stroke, fill, strokeWidth, layer, closed }],
//     texts: [{ id, text, x, y, size, font, fill, stroke, anchor, rtl, layer, rotate }], warnings: [{ code, … }] }
// d: absolute ['M',x,y] ['L',x,y] ['C',x1,y1,x2,y2,x,y] ['Z'] in mm, y down, origin at the drawing's top-left.
// The readers: src/vector-svg.js, src/vector-dxf.js, src/vector-pdf.js (AI saved with PDF content is a PDF;
// EPS and PostScript-only AI go through Ghostscript to PDF first). Shared pieces: src/vector-geom.js.
// CDR is only kept by the shop, never read here.

const path = require('path');
const { fork } = require('child_process');
const G = require('./vector-geom');
const { readSvg } = require('./vector-svg');
const { readDxf } = require('./vector-dxf');
const { readPdf } = require('./vector-pdf');

// Codes passed on as they are; any other error becomes 'vectorUnreadable'.
const CODES = new Set(['vectorTooBig', 'vectorTimeout', 'vectorUnreadable', 'vectorUnsupported', 'dxfBinary', 'pdfEncrypted', 'epsUnreadable']);

// What may come before "%!PS": a byte-order mark, a Ctrl-D, a PJL header, comment lines (as src/artwork.js).
const JUNK_BEFORE_PS = /^(?:\xef\xbb\xbf|[\x04\s]|\x1b%-12345X|@PJL[^\r\n]*[\r\n]+|%(?!!)[^\r\n]*[\r\n]+)*$/;

/** 'pdf', 'ps' (with the PostScript part) or null, from the first bytes. */
function sniff(buf) {
  const head = buf.subarray(0, 1024).toString('latin1');
  if (head.includes('%PDF-')) return { kind: 'pdf', data: buf };
  if (/^\s*%!/.test(head)) return { kind: 'ps', data: buf };
  const at = head.indexOf('%!PS');
  if (at > 0 && JUNK_BEFORE_PS.test(head.slice(0, at))) return { kind: 'ps', data: buf.subarray(at) };
  // DOS EPS binary header: C5 D0 D3 C6, then the offset and length of the PostScript
  if (buf.length > 30 && buf.readUInt32BE(0) === 0xc5d0d3c6) {
    const start = buf.readUInt32LE(4);
    const len = buf.readUInt32LE(8);
    if (start >= 30 && len > 0 && start + len <= buf.length) return { kind: 'ps', data: buf.subarray(start, start + len) };
  }
  return null;
}

/**
 * EPS / PostScript → PDF with Ghostscript (WebAssembly), in the shop's own converter process
 * (src/artwork-worker.mjs, its "job" mode): a separate small Node process that is killed when it runs too long,
 * so a PostScript loop can never hang the shop. opts.gsJob(job, timeoutMs) may be given instead (e.g. a
 * queued runner); it must answer { code, out, log }.
 */
function gsToPdf(ps, timeoutMs, opts) {
  const job = { inputs: { 'in.eps': ps }, device: 'pdfwrite', args: ['-dEPSCrop', 'in.eps'] };
  if (typeof opts.gsJob === 'function') return opts.gsJob(job, timeoutMs);
  return new Promise((resolve, reject) => {
    let child;
    try {
      child = fork(path.join(__dirname, 'artwork-worker.mjs'), [], {
        // no 10 GB WebAssembly memory reservation (shared hosting limits virtual memory), a small heap
        execArgv: ['--disable-wasm-trap-handler', '--max-old-space-size=192'],
        serialization: 'advanced',
        stdio: ['ignore', 'ignore', 'pipe', 'ipc'],
      });
    } catch (e) {
      reject(e);
      return;
    }
    let stderr = '';
    child.stderr.on('data', (c) => {
      stderr = (stderr + c).slice(-2000);
    });
    let done = false;
    const finish = (fn, v) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (child.exitCode === null) child.kill('SIGKILL');
      fn(v);
    };
    const timer = setTimeout(() => finish(reject, G.vectorError('vectorTimeout', 'converting the EPS took too long')), Math.max(1000, timeoutMs));
    child.once('message', (m) => finish(resolve, m));
    child.once('error', (e) => finish(reject, e));
    child.once('exit', (code) => finish(reject, new Error(`converter stopped (${code}): ${stderr.trim().slice(-300)}`)));
    child.send({ job });
  });
}

async function readEps(ps, ctx, opts) {
  let res;
  try {
    res = await gsToPdf(ps, ctx.timeLeft(), opts);
  } catch (e) {
    if (e && e.code === 'vectorTimeout') throw e;
    throw G.vectorError('epsUnreadable', `Ghostscript could not read the file: ${(e && e.message) || e}`);
  }
  const out = res && res.out;
  const pdf = out ? (ArrayBuffer.isView(out) ? Buffer.from(out.buffer, out.byteOffset, out.byteLength) : Buffer.from(out)) : null;
  if (!pdf || !pdf.length || res.code !== 0) {
    throw G.vectorError('epsUnreadable', `Ghostscript could not read the file${res && res.log ? `: ${String(res.log).slice(-300)}` : ''}`);
  }
  return readPdf(pdf, ctx);
}

/**
 * Reads a vector file. ext: 'svg' | 'dxf' | 'pdf' | 'ai' | 'eps'.
 * opts: { maxBytes (50 MB), maxSegments (300 000), timeoutMs (20 000), gsJob }.
 * Throws an Error with .code: vectorTooBig, vectorTimeout, vectorUnreadable, vectorUnsupported, dxfBinary,
 * pdfEncrypted, epsUnreadable.
 */
async function readVector(buffer, ext, opts = {}) {
  if (!Buffer.isBuffer(buffer)) buffer = Buffer.from(buffer || []);
  const maxBytes = opts.maxBytes ?? 50 * 1024 * 1024;
  if (buffer.length > maxBytes) throw G.vectorError('vectorTooBig', `the file is bigger than ${Math.round(maxBytes / 1048576)} MB`);
  ext = String(ext || '').toLowerCase().replace(/^\./, '');
  const ctx = new G.Ctx(opts);
  let res;
  try {
    if (ext === 'svg') res = readSvg(buffer, ctx);
    else if (ext === 'dxf') res = readDxf(buffer, ctx);
    else if (ext === 'pdf' || ext === 'ai' || ext === 'eps') {
      const kind = sniff(buffer);
      if (!kind) throw G.vectorError('vectorUnreadable', `not a ${ext.toUpperCase()} file`);
      res = kind.kind === 'pdf' ? readPdf(buffer, ctx) : await readEps(kind.data, ctx, opts);
    } else throw G.vectorError('vectorUnsupported', `.${ext} files are not read`);
  } catch (e) {
    if (e && CODES.has(e.code)) throw e;
    throw G.vectorError('vectorUnreadable', (e && e.message) || String(e));
  }
  // ids in reading order, rounded numbers, the text warning
  res.items.forEach((it, i) => {
    it.id = `p${i + 1}`;
    it.d = G.roundPath(it.d);
    if (it.strokeWidth != null) it.strokeWidth = Math.round(it.strokeWidth * 10000) / 10000;
  });
  const r4 = (v) => (v == null ? v : Math.round(v * 10000) / 10000 || 0);
  res.texts.forEach((t, i) => {
    t.id = `t${i + 1}`;
    t.x = r4(t.x);
    t.y = r4(t.y);
    t.size = r4(t.size);
    t.rotate = r4(t.rotate);
  });
  if (res.texts.length) ctx.warn('textNotOutlined', { count: res.texts.length });
  return {
    format: res.format,
    unitsKnown: res.unitsKnown,
    width: r4(res.width),
    height: r4(res.height),
    items: res.items,
    texts: res.texts,
    warnings: ctx.warnings,
  };
}

module.exports = { readVector, bbox: G.bbox, toSvgPath: G.toSvgPath };
