'use strict';

// PDF (and Illustrator .ai saved with PDF content) → vector model (src/vector-read.js, issue #352).
// A small PDF reader of our own (no package): classic xref tables, xref streams, object streams, incremental
// updates, and a scan of the whole file when the xref is broken. Page 1 only. The page's content is played
// (paths, colours, forms, text positions); pictures are counted, never decoded. Points → mm, y flipped down.

const zlib = require('zlib');
const G = require('./vector-geom');

// ---- objects ----

class Name {
  constructor(name) {
    this.name = name;
  }
}
class Ref {
  constructor(num, gen) {
    this.num = num;
    this.gen = gen;
  }
}
class Str {
  constructor(bytes) {
    this.bytes = bytes;
  }
}
class Kw {
  constructor(s) {
    this.s = s;
  }
}
class Dict {
  constructor() {
    this.map = new Map();
  }
  get(k) {
    return this.map.get(k);
  }
}
class Stream {
  constructor(dict, bytes) {
    this.dict = dict;
    this.bytes = bytes;
  }
}
const KW = new Map();
const kw = (s) => {
  let k = KW.get(s);
  if (!k) {
    k = new Kw(s);
    if (KW.size < 2000) KW.set(s, k);
  }
  return k;
};
const isName = (v, n) => v instanceof Name && (n === undefined || v.name === n);

// ---- the lexer ----

const WS = new Uint8Array(256);
for (const c of [0, 9, 10, 12, 13, 32]) WS[c] = 1;
const DELIM = new Uint8Array(256);
for (const c of '()<>[]{}/%') DELIM[c.charCodeAt(0)] = 1;
const NUMBER_RE = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;

class Lexer {
  constructor(buf, pos = 0, end = buf.length) {
    this.buf = buf;
    this.pos = pos;
    this.end = end;
    this.refs = true; // "n g R" read as references (not in page content)
  }
  skipWs() {
    const b = this.buf;
    while (this.pos < this.end) {
      const c = b[this.pos];
      if (WS[c]) this.pos++;
      else if (c === 37) {
        // % comment, to the end of the line
        while (this.pos < this.end && b[this.pos] !== 10 && b[this.pos] !== 13) this.pos++;
      } else break;
    }
  }
  /** The next token: a number, Name, Str, Kw, or undefined at the end. */
  next() {
    this.skipWs();
    const b = this.buf;
    if (this.pos >= this.end) return undefined;
    const c = b[this.pos];
    if (c === 47) return this.name();
    if (c === 40) return this.literal();
    if (c === 60) {
      if (b[this.pos + 1] === 60) {
        this.pos += 2;
        return kw('<<');
      }
      return this.hex();
    }
    if (c === 62 && b[this.pos + 1] === 62) {
      this.pos += 2;
      return kw('>>');
    }
    if (c === 91 || c === 93 || c === 123 || c === 125 || c === 41 || c === 62) {
      this.pos++;
      return kw(String.fromCharCode(c));
    }
    const st = this.pos;
    while (this.pos < this.end && !WS[b[this.pos]] && !DELIM[b[this.pos]]) this.pos++;
    if (this.pos === st) {
      this.pos++;
      return kw(String.fromCharCode(c));
    }
    const s = b.latin1Slice ? b.latin1Slice(st, this.pos) : b.toString('latin1', st, this.pos);
    const ch = s.charCodeAt(0);
    if ((ch >= 48 && ch <= 57) || ch === 43 || ch === 45 || ch === 46) {
      if (NUMBER_RE.test(s)) return Number(s);
      const n = parseFloat(s.replace(/^([+-])+/, '$1'));
      if (Number.isFinite(n)) return n; // "--5", "4.5.6": best effort, as readers do
    }
    return kw(s);
  }
  name() {
    const b = this.buf;
    this.pos++;
    const st = this.pos;
    while (this.pos < this.end && !WS[b[this.pos]] && !DELIM[b[this.pos]]) this.pos++;
    let s = b.toString('latin1', st, this.pos);
    if (s.includes('#')) s = s.replace(/#([0-9a-fA-F]{2})/g, (m, h) => String.fromCharCode(parseInt(h, 16)));
    return new Name(s);
  }
  literal() {
    const b = this.buf;
    this.pos++;
    const out = [];
    let depth = 1;
    while (this.pos < this.end) {
      const c = b[this.pos++];
      if (c === 40) {
        depth++;
        out.push(c);
      } else if (c === 41) {
        if (--depth === 0) break;
        out.push(c);
      } else if (c === 92) {
        const e = b[this.pos++];
        if (e === 110) out.push(10);
        else if (e === 114) out.push(13);
        else if (e === 116) out.push(9);
        else if (e === 98) out.push(8);
        else if (e === 102) out.push(12);
        else if (e >= 48 && e <= 55) {
          let v = e - 48;
          for (let k = 0; k < 2 && b[this.pos] >= 48 && b[this.pos] <= 55; k++) v = v * 8 + (b[this.pos++] - 48);
          out.push(v & 255);
        } else if (e === 13) {
          if (b[this.pos] === 10) this.pos++; // a line continuation
        } else if (e === 10) {
          // a line continuation
        } else if (e !== undefined) out.push(e);
      } else out.push(c);
    }
    return new Str(Buffer.from(out));
  }
  hex() {
    const b = this.buf;
    this.pos++;
    const out = [];
    let hi = -1;
    while (this.pos < this.end) {
      const c = b[this.pos++];
      if (c === 62) break;
      const v = c >= 48 && c <= 57 ? c - 48 : c >= 65 && c <= 70 ? c - 55 : c >= 97 && c <= 102 ? c - 87 : -1;
      if (v < 0) continue;
      if (hi < 0) hi = v;
      else {
        out.push(hi * 16 + v);
        hi = -1;
      }
    }
    if (hi >= 0) out.push(hi * 16);
    return new Str(Buffer.from(out));
  }
}

/** An object starting with token t (arrays and dictionaries read whole; "n g R" as a Ref). */
function parseFrom(lx, t, depth = 0) {
  if (depth > 100) throw G.vectorError('vectorUnreadable', 'PDF objects nested too deeply');
  if (typeof t === 'number') {
    if (lx.refs && Number.isInteger(t) && t >= 0) {
      const save = lx.pos;
      const t2 = lx.next();
      if (typeof t2 === 'number' && Number.isInteger(t2)) {
        const t3 = lx.next();
        if (t3 instanceof Kw && t3.s === 'R') return new Ref(t, t2);
      }
      lx.pos = save;
    }
    return t;
  }
  if (t instanceof Kw) {
    if (t.s === '[') {
      const arr = [];
      for (;;) {
        const u = lx.next();
        if (u === undefined || (u instanceof Kw && u.s === ']')) break;
        arr.push(parseFrom(lx, u, depth + 1));
      }
      return arr;
    }
    if (t.s === '<<') {
      const d = new Dict();
      for (;;) {
        const k = lx.next();
        if (k === undefined || (k instanceof Kw && k.s === '>>')) break;
        if (!(k instanceof Name)) continue;
        const v = lx.next();
        if (v === undefined) break;
        if (v instanceof Kw && v.s === '>>') {
          d.map.set(k.name, null);
          break;
        }
        d.map.set(k.name, parseFrom(lx, v, depth + 1));
      }
      return d;
    }
    if (t.s === 'true') return true;
    if (t.s === 'false') return false;
    if (t.s === 'null') return null;
  }
  return t;
}

// ---- filters ----

function inflate(data, ctx) {
  const opts = { maxOutputLength: 256 * 1024 * 1024 };
  let out;
  try {
    out = zlib.inflateSync(data, opts);
  } catch (e) {
    try {
      // a stream cut short: keep what can be read
      out = zlib.inflateSync(data, { ...opts, finishFlush: zlib.constants.Z_SYNC_FLUSH });
    } catch (e2) {
      try {
        out = zlib.inflateRawSync(data, { ...opts, finishFlush: zlib.constants.Z_SYNC_FLUSH });
      } catch (e3) {
        return null;
      }
    }
  }
  ctx.addDecoded(out.length);
  return out;
}

/** PNG (10–15) and TIFF (2) predictors. */
function unpredict(data, p) {
  const pred = numOf(p && p.get('Predictor'), 1);
  if (pred < 2) return data;
  const colors = numOf(p.get('Colors'), 1);
  const bpc = numOf(p.get('BitsPerComponent'), 8);
  const cols = numOf(p.get('Columns'), 1);
  const bpp = Math.max(1, Math.ceil((colors * bpc) / 8));
  const rowLen = Math.ceil((colors * bpc * cols) / 8);
  if (!(rowLen > 0)) return data;
  if (pred === 2) {
    if (bpc !== 8) return data;
    const out = Buffer.from(data);
    for (let r = 0; r + rowLen <= out.length; r += rowLen) for (let i = bpp; i < rowLen; i++) out[r + i] = (out[r + i] + out[r + i - bpp]) & 255;
    return out;
  }
  const rows = Math.floor(data.length / (rowLen + 1));
  const out = Buffer.alloc(rows * rowLen);
  let prev = Buffer.alloc(rowLen);
  for (let r = 0; r < rows; r++) {
    const type = data[r * (rowLen + 1)];
    const src = data.subarray(r * (rowLen + 1) + 1, (r + 1) * (rowLen + 1));
    const row = out.subarray(r * rowLen, (r + 1) * rowLen);
    for (let i = 0; i < rowLen; i++) {
      const a = i >= bpp ? row[i - bpp] : 0;
      const up = prev[i];
      const c = i >= bpp ? prev[i - bpp] : 0;
      let v = src[i];
      if (type === 1) v += a;
      else if (type === 2) v += up;
      else if (type === 3) v += (a + up) >> 1;
      else if (type === 4) {
        const pp = a + up - c;
        const pa = Math.abs(pp - a);
        const pb = Math.abs(pp - up);
        const pc = Math.abs(pp - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c;
      }
      row[i] = v & 255;
    }
    prev = row;
  }
  return out;
}

function lzw(data, early, ctx) {
  const prefix = new Int32Array(4096);
  const suffix = new Uint8Array(4096);
  const len = new Uint16Array(4096);
  for (let i = 0; i < 256; i++) {
    prefix[i] = -1;
    suffix[i] = i;
    len[i] = 1;
  }
  let out = Buffer.alloc(Math.max(1024, data.length * 3));
  let o = 0;
  const ensure = (n) => {
    if (o + n <= out.length) return;
    const bigger = Buffer.alloc(Math.max(out.length * 2, o + n));
    out.copy(bigger, 0, 0, o);
    out = bigger;
    ctx.addDecoded(out.length - o);
  };
  const emit = (code) => {
    const n = len[code];
    ensure(n);
    let c = code;
    for (let k = n - 1; k >= 0; k--) {
      out[o + k] = suffix[c];
      c = prefix[c];
    }
    o += n;
  };
  const first = (code) => {
    while (prefix[code] >= 0) code = prefix[code];
    return code;
  };
  let bitBuf = 0;
  let bits = 0;
  let pos = 0;
  let width = 9;
  let next = 258;
  let prev = -1;
  for (;;) {
    while (bits < width) {
      if (pos >= data.length) return out.subarray(0, o);
      bitBuf = ((bitBuf << 8) | data[pos++]) >>> 0;
      bits += 8;
    }
    bits -= width;
    const code = (bitBuf >>> bits) & ((1 << width) - 1);
    bitBuf &= (1 << bits) - 1;
    if (code === 257) break;
    if (code === 256) {
      width = 9;
      next = 258;
      prev = -1;
      continue;
    }
    if (prev < 0) {
      if (code > 255) break;
      emit(code);
      prev = code;
      continue;
    }
    let f;
    if (code < next) {
      emit(code);
      f = first(code);
    } else if (code === next) {
      f = first(prev);
      emit(prev);
      ensure(1);
      out[o++] = f;
    } else break;
    if (next < 4096) {
      prefix[next] = prev;
      suffix[next] = f;
      len[next] = Math.min(65535, len[prev] + 1);
      next++;
    }
    if (next + early >= 1 << width && width < 12) width++;
    prev = code;
  }
  return out.subarray(0, o);
}

function asciiHex(data) {
  return new Lexer(Buffer.concat([Buffer.from('<'), data])).hex().bytes;
}
function ascii85(data) {
  const out = [];
  let group = [];
  let i = 0;
  if (data[0] === 60 && data[1] === 126) i = 2; // "<~"
  for (; i < data.length; i++) {
    const c = data[i];
    if (c === 126) break; // "~>"
    if (WS[c]) continue;
    if (c === 122 && group.length === 0) {
      out.push(0, 0, 0, 0);
      continue;
    }
    if (c < 33 || c > 117) continue;
    group.push(c - 33);
    if (group.length === 5) {
      let v = 0;
      for (const g of group) v = v * 85 + g;
      out.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255);
      group = [];
    }
  }
  if (group.length > 1) {
    const n = group.length;
    while (group.length < 5) group.push(84);
    let v = 0;
    for (const g of group) v = v * 85 + g;
    const bytes = [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255];
    out.push(...bytes.slice(0, n - 1));
  }
  return Buffer.from(out);
}
function runLength(data) {
  const out = [];
  for (let i = 0; i < data.length;) {
    const n = data[i++];
    if (n === 128) break;
    if (n < 128) {
      for (let k = 0; k <= n && i < data.length; k++) out.push(data[i++]);
    } else {
      const v = data[i++];
      for (let k = 0; k < 257 - n; k++) out.push(v);
    }
  }
  return Buffer.from(out);
}

const numOf = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

// ---- the document ----

class PdfDoc {
  constructor(buf, ctx) {
    this.buf = buf;
    this.ctx = ctx;
    this.xref = new Map(); // num → { type: 0 | 1 | 2, offset, gen, stm, idx }
    this.cache = new Map();
    this.objStms = new Map();
    this.trailer = null;
    this.scanned = false;
  }

  load() {
    try {
      this.readXrefChain();
    } catch (e) {
      if (e.code === 'vectorTimeout' || e.code === 'vectorTooBig') throw e;
      this.xref.clear();
      this.trailer = null;
    }
    if (!this.trailer || !(this.resolve(this.trailer.get('Root')) instanceof Dict)) this.scan();
    if (!this.trailer) throw G.vectorError('vectorUnreadable', 'no PDF document found');
    if (this.trailer.get('Encrypt') != null) throw G.vectorError('pdfEncrypted', 'the PDF is password protected or encrypted');
  }

  readXrefChain() {
    const tail = this.buf.toString('latin1', Math.max(0, this.buf.length - 4096));
    const at = tail.lastIndexOf('startxref');
    if (at < 0) throw new Error('no startxref');
    const m = /^startxref\s+(\d+)/.exec(tail.slice(at, at + 40));
    if (!m) throw new Error('bad startxref');
    let offset = Number(m[1]);
    const seen = new Set();
    while (offset != null && offset >= 0 && offset < this.buf.length && !seen.has(offset) && seen.size < 100) {
      this.ctx.tick();
      seen.add(offset);
      const trailer = this.readXrefAt(offset);
      if (!trailer) throw new Error('bad xref');
      this.mergeTrailer(trailer);
      const stm = trailer.get('XRefStm');
      if (typeof stm === 'number' && !seen.has(stm)) {
        seen.add(stm);
        this.readXrefAt(stm);
      }
      const prev = trailer.get('Prev');
      offset = typeof prev === 'number' ? prev : null;
    }
  }

  mergeTrailer(t) {
    if (!this.trailer) this.trailer = new Dict();
    for (const [k, v] of t.map) if (!this.trailer.map.has(k)) this.trailer.map.set(k, v);
  }

  /** A classic xref table or an xref stream at offset; returns its trailer dictionary. */
  readXrefAt(offset) {
    const lx = new Lexer(this.buf, offset);
    lx.skipWs();
    if (this.buf.toString('latin1', lx.pos, lx.pos + 4) === 'xref') {
      lx.pos += 4;
      for (;;) {
        this.ctx.tick();
        const t = lx.next();
        if (t instanceof Kw && t.s === 'trailer') {
          const d = parseFrom(lx, lx.next());
          return d instanceof Dict ? d : null;
        }
        if (typeof t !== 'number') return null;
        const count = lx.next();
        if (typeof count !== 'number' || count < 0 || count > 10000000) return null;
        for (let i = 0; i < count; i++) {
          if ((i & 1023) === 0) this.ctx.tick();
          const off = lx.next();
          const gen = lx.next();
          const type = lx.next();
          if (typeof off !== 'number' || !(type instanceof Kw)) return null;
          const num = t + i;
          if (this.xref.has(num)) continue;
          this.xref.set(num, type.s === 'n' ? { type: 1, offset: off, gen } : { type: 0 });
        }
      }
    }
    // an xref stream
    const obj = this.readObjectAt(offset, null);
    if (!(obj instanceof Stream) || !isName(obj.dict.get('Type'), 'XRef')) return null;
    const data = this.decode(obj);
    if (!data) return null;
    const W = this.resolve(obj.dict.get('W'));
    if (!Array.isArray(W) || W.length < 3) return null;
    const w = W.map((x) => numOf(x));
    const size = numOf(this.resolve(obj.dict.get('Size')));
    let index = this.resolve(obj.dict.get('Index'));
    if (!Array.isArray(index)) index = [0, size];
    const rowLen = w[0] + w[1] + w[2];
    if (!(rowLen > 0)) return null;
    const read = (p, n) => {
      let v = 0;
      for (let k = 0; k < n; k++) v = v * 256 + data[p + k];
      return v;
    };
    let p = 0;
    for (let s = 0; s + 1 < index.length; s += 2) {
      const start = numOf(index[s]);
      const count = numOf(index[s + 1]);
      for (let i = 0; i < count && p + rowLen <= data.length; i++, p += rowLen) {
        if ((i & 1023) === 0) this.ctx.tick();
        const type = w[0] ? read(p, w[0]) : 1;
        const f2 = read(p + w[0], w[1]);
        const f3 = read(p + w[0] + w[1], w[2]);
        const num = start + i;
        if (this.xref.has(num)) continue;
        if (type === 1) this.xref.set(num, { type: 1, offset: f2, gen: f3 });
        else if (type === 2) this.xref.set(num, { type: 2, stm: f2, idx: f3 });
        else this.xref.set(num, { type: 0 });
      }
    }
    return obj.dict;
  }

  /** The broken-xref fallback: every "n g obj" in the file (the last one of a number wins). */
  scan() {
    this.scanned = true;
    this.xref.clear();
    this.cache.clear();
    const text = this.buf.toString('latin1');
    const re = /(\d{1,10})[ \t\r\n\f\0]+(\d{1,5})[ \t\r\n\f\0]+obj\b/g;
    const stms = [];
    let m;
    let lastCatalog = null;
    while ((m = re.exec(text))) {
      this.ctx.tick();
      const prevC = m.index > 0 ? text.charCodeAt(m.index - 1) : 32;
      if (prevC >= 48 && prevC <= 57) continue;
      const num = Number(m[1]);
      this.xref.set(num, { type: 1, offset: m.index, gen: Number(m[2]) });
      const head = text.slice(m.index, m.index + 300);
      if (/\/Type\s*\/ObjStm\b/.test(head)) stms.push(num);
      if (/\/Type\s*\/Catalog\b/.test(head)) lastCatalog = num;
    }
    // objects inside object streams, unless written plainly too
    for (const s of stms) {
      const list = this.objStmIndex(s);
      if (!list) continue;
      list.forEach((n, idx) => {
        if (!this.xref.has(n)) this.xref.set(n, { type: 2, stm: s, idx });
      });
    }
    // the trailer: the last "trailer" dictionary, else one made around the catalogue
    let trailer = null;
    const at = text.lastIndexOf('trailer');
    if (at >= 0) {
      const lx = new Lexer(this.buf, at + 7);
      const d = parseFrom(lx, lx.next());
      if (d instanceof Dict && d.get('Root')) trailer = d;
    }
    if (!trailer && lastCatalog == null) {
      // a catalogue inside an object stream
      for (const [num, e] of this.xref) {
        if (e.type !== 2) continue;
        const o = this.get(num);
        if (o instanceof Dict && isName(o.get('Type'), 'Catalog')) lastCatalog = num;
      }
    }
    if (!trailer && lastCatalog != null) {
      trailer = new Dict();
      trailer.map.set('Root', new Ref(lastCatalog, 0));
    }
    if (trailer && this.trailer && this.trailer.get('Encrypt') != null) trailer.map.set('Encrypt', this.trailer.get('Encrypt'));
    this.trailer = trailer;
  }

  /** "n g obj …" at offset (num checked when given); undefined when it is not there. */
  readObjectAt(offset, num) {
    const lx = new Lexer(this.buf, offset);
    const a = lx.next();
    const b = lx.next();
    const c = lx.next();
    if (typeof a !== 'number' || typeof b !== 'number' || !(c instanceof Kw && c.s === 'obj')) return undefined;
    if (num != null && a !== num) return undefined;
    const obj = parseFrom(lx, lx.next());
    if (obj instanceof Dict) {
      const save = lx.pos;
      const t = lx.next();
      if (t instanceof Kw && t.s === 'stream') return this.readStream(obj, lx.pos);
      lx.pos = save;
    }
    return obj;
  }

  readStream(dict, pos) {
    const b = this.buf;
    if (b[pos] === 13 && b[pos + 1] === 10) pos += 2;
    else if (b[pos] === 10 || b[pos] === 13) pos += 1;
    const len = this.resolve(dict.get('Length'));
    let end = -1;
    if (typeof len === 'number' && len >= 0 && pos + len <= b.length) {
      const after = b.toString('latin1', pos + len, Math.min(b.length, pos + len + 30));
      if (/^\s*endstream/.test(after)) end = pos + len;
    }
    if (end < 0) {
      const e = b.indexOf('endstream', pos, 'latin1');
      end = e < 0 ? b.length : e;
      if (b[end - 1] === 10) end--;
      if (b[end - 1] === 13) end--;
    }
    return new Stream(dict, b.subarray(pos, Math.max(pos, end)));
  }

  /** Object `num` (cached). */
  get(num) {
    if (this.cache.has(num)) return this.cache.get(num);
    this.cache.set(num, null); // a loop (an object that needs itself) reads as null
    this.ctx.tick();
    let e = this.xref.get(num);
    let obj;
    if (e && e.type === 1) obj = this.readObjectAt(e.offset, num);
    else if (e && e.type === 2) obj = this.fromObjStm(e.stm, e.idx, num);
    if (obj === undefined && !this.scanned && e) {
      // a wrong offset: read the file the slow way, once
      this.scan();
      this.cache.set(num, null);
      e = this.xref.get(num);
      if (e && e.type === 1) obj = this.readObjectAt(e.offset, num);
      else if (e && e.type === 2) obj = this.fromObjStm(e.stm, e.idx, num);
    }
    obj = obj === undefined ? null : obj;
    this.cache.set(num, obj);
    return obj;
  }

  resolve(v, depth = 0) {
    while (v instanceof Ref && depth++ < 32) v = this.get(v.num);
    return v instanceof Ref ? null : v;
  }

  /** An object stream's parsed contents: { nums, offsets, data, first }. */
  objStm(num) {
    if (this.objStms.has(num)) return this.objStms.get(num);
    this.objStms.set(num, null);
    const s = this.get(num);
    let res = null;
    if (s instanceof Stream) {
      const data = this.decode(s);
      const n = numOf(this.resolve(s.dict.get('N')));
      const first = numOf(this.resolve(s.dict.get('First')));
      if (data && n > 0 && n < 1000000) {
        const lx = new Lexer(data, 0, Math.min(first, data.length));
        lx.refs = false;
        const nums = [];
        const offsets = [];
        for (let i = 0; i < n; i++) {
          const a = lx.next();
          const b = lx.next();
          if (typeof a !== 'number' || typeof b !== 'number') break;
          nums.push(a);
          offsets.push(b);
        }
        res = { nums, offsets, data, first };
      }
    }
    this.objStms.set(num, res);
    return res;
  }
  objStmIndex(num) {
    const s = this.objStm(num);
    return s ? s.nums : null;
  }
  fromObjStm(stm, idx, num) {
    const s = this.objStm(stm);
    if (!s) return undefined;
    let i = idx;
    if (s.nums[i] !== num) i = s.nums.indexOf(num);
    if (i < 0) return undefined;
    const lx = new Lexer(s.data, s.first + s.offsets[i]);
    return parseFrom(lx, lx.next());
  }

  /** A stream's decoded bytes, or null (with a warning) when a filter is not supported. */
  decode(s) {
    let filters = this.resolve(s.dict.get('Filter') ?? s.dict.get('F'));
    let params = this.resolve(s.dict.get('DecodeParms') ?? s.dict.get('DP'));
    if (filters == null) return s.bytes;
    if (!Array.isArray(filters)) filters = [filters];
    if (!Array.isArray(params)) params = [params];
    let data = s.bytes;
    for (let i = 0; i < filters.length; i++) {
      const f = this.resolve(filters[i]);
      const p = this.resolve(params[i]);
      const pd = p instanceof Dict ? p : null;
      const name = f instanceof Name ? f.name : '';
      if (name === 'FlateDecode' || name === 'Fl') {
        data = inflate(data, this.ctx);
        if (!data) {
          this.ctx.warn('badStream');
          return null;
        }
        data = unpredict(data, pd);
      } else if (name === 'LZWDecode' || name === 'LZW') {
        data = unpredict(lzw(data, pd ? numOf(pd.get('EarlyChange'), 1) : 1, this.ctx), pd);
      } else if (name === 'ASCIIHexDecode' || name === 'AHx') data = asciiHex(data);
      else if (name === 'ASCII85Decode' || name === 'A85') data = ascii85(data);
      else if (name === 'RunLengthDecode' || name === 'RL') data = runLength(data);
      else {
        this.ctx.count('unsupportedFilter', { filter: name || '?' });
        return null;
      }
    }
    return data;
  }

  /** The first page with its inherited Resources / boxes / Rotate, and the number of pages. */
  firstPage() {
    const root = this.resolve(this.trailer.get('Root'));
    if (!(root instanceof Dict)) throw G.vectorError('vectorUnreadable', 'the PDF has no catalogue');
    let node = this.resolve(root.get('Pages'));
    const count = node instanceof Dict ? numOf(this.resolve(node.get('Count')), 1) : 1;
    const inherited = new Map();
    const seen = new Set();
    for (let depth = 0; depth < 64 && node instanceof Dict; depth++) {
      if (seen.has(node)) break;
      seen.add(node);
      for (const k of ['Resources', 'MediaBox', 'CropBox', 'Rotate']) if (node.get(k) != null) inherited.set(k, node.get(k));
      const kids = this.resolve(node.get('Kids'));
      if (!Array.isArray(kids)) {
        for (const [k, v] of inherited) if (node.get(k) == null) node.map.set(k, v);
        return { page: node, count, root };
      }
      node = kids.map((k) => this.resolve(k)).find((k) => k instanceof Dict);
    }
    throw G.vectorError('vectorUnreadable', 'the PDF has no page');
  }
}

// ---- colours ----

/** A PDF function (types 2, 4, 0 with one input) at the inputs, or null when it can't be worked out. */
function evalFunction(doc, fn, inputs, depth = 0) {
  fn = doc.resolve(fn);
  if (Array.isArray(fn)) {
    const outs = [];
    for (const f of fn) {
      const r = evalFunction(doc, f, inputs, depth + 1);
      if (!r) return null;
      outs.push(r[0]);
    }
    return outs;
  }
  const d = fn instanceof Stream ? fn.dict : fn instanceof Dict ? fn : null;
  if (!d || depth > 5) return null;
  const type = numOf(doc.resolve(d.get('FunctionType')), -1);
  const arr = (k, def) => {
    const v = doc.resolve(d.get(k));
    return Array.isArray(v) ? v.map((x) => numOf(doc.resolve(x))) : def;
  };
  const range = arr('Range', null);
  const clip = (out) => out.map((v, i) => (range && range.length >= 2 * i + 2 ? Math.min(range[2 * i + 1], Math.max(range[2 * i], v)) : v));
  if (type === 2) {
    const c0 = arr('C0', [0]);
    const c1 = arr('C1', [1]);
    const n = numOf(doc.resolve(d.get('N')), 1);
    const t = Math.pow(Math.max(0, inputs[0] || 0), n);
    return clip(c0.map((v, i) => v + t * ((c1[i] ?? 1) - v)));
  }
  if (type === 4 && fn instanceof Stream) {
    const code = doc.decode(fn);
    return code ? clip(psCalc(code, inputs) || []) : null;
  }
  if (type === 0 && fn instanceof Stream && inputs.length === 1) {
    const size = arr('Size', [2]);
    const bps = numOf(doc.resolve(d.get('BitsPerSample')), 8);
    const domain = arr('Domain', [0, 1]);
    const encode = arr('Encode', [0, size[0] - 1]);
    const outN = range ? range.length / 2 : 1;
    const decode = arr('Decode', range || [0, 1]);
    const data = doc.decode(fn);
    if (!data || ![8, 16].includes(bps)) return null;
    const x = Math.min(domain[1], Math.max(domain[0], inputs[0]));
    const e = encode[0] + ((x - domain[0]) * (encode[1] - encode[0])) / (domain[1] - domain[0] || 1);
    const idx = Math.max(0, Math.min(size[0] - 1, Math.round(e)));
    const out = [];
    const max = 2 ** bps - 1;
    for (let k = 0; k < outN; k++) {
      const p = (idx * outN + k) * (bps / 8);
      const raw = bps === 8 ? data[p] : (data[p] << 8) | data[p + 1];
      out.push(decode[2 * k] + ((raw || 0) / max) * (decode[2 * k + 1] - decode[2 * k]));
    }
    return out;
  }
  return null;
}

/** A PostScript calculator function (Type 4), small and safe: arithmetic, stack and if/ifelse only. */
function psCalc(code, inputs) {
  const lx = new Lexer(code);
  lx.refs = false;
  const parse = (depth) => {
    const list = [];
    for (;;) {
      const t = lx.next();
      if (t === undefined || (t instanceof Kw && t.s === '}')) return list;
      if (t instanceof Kw && t.s === '{') {
        if (depth > 20) return list;
        list.push(parse(depth + 1));
      } else list.push(t);
    }
  };
  const first = lx.next();
  if (!(first instanceof Kw && first.s === '{')) return null;
  const prog = parse(0);
  const st = [...inputs];
  let steps = 0;
  const run = (p) => {
    for (let i = 0; i < p.length; i++) {
      if (++steps > 10000 || st.length > 1000) throw new Error('too long');
      const t = p[i];
      if (typeof t === 'number' || Array.isArray(t)) {
        st.push(t);
        continue;
      }
      if (!(t instanceof Kw)) continue;
      const b = () => st.pop();
      switch (t.s) {
        case 'add': { const y = b(); st.push(b() + y); break; }
        case 'sub': { const y = b(); st.push(b() - y); break; }
        case 'mul': { const y = b(); st.push(b() * y); break; }
        case 'div': { const y = b(); st.push(y ? b() / y : (b(), 0)); break; }
        case 'idiv': { const y = b(); st.push(y ? Math.trunc(b() / y) : (b(), 0)); break; }
        case 'mod': { const y = b(); st.push(y ? b() % y : (b(), 0)); break; }
        case 'neg': st.push(-b()); break;
        case 'abs': st.push(Math.abs(b())); break;
        case 'ceiling': st.push(Math.ceil(b())); break;
        case 'floor': st.push(Math.floor(b())); break;
        case 'round': st.push(Math.round(b())); break;
        case 'truncate': st.push(Math.trunc(b())); break;
        case 'sqrt': st.push(Math.sqrt(Math.max(0, b()))); break;
        case 'exp': { const y = b(); st.push(Math.pow(b(), y)); break; }
        case 'ln': st.push(Math.log(b())); break;
        case 'log': st.push(Math.log10(b())); break;
        case 'sin': st.push(Math.sin((b() * Math.PI) / 180)); break;
        case 'cos': st.push(Math.cos((b() * Math.PI) / 180)); break;
        case 'cvi': st.push(Math.trunc(b())); break;
        case 'cvr': break;
        case 'dup': st.push(st[st.length - 1]); break;
        case 'pop': b(); break;
        case 'exch': { const y = b(); const x = b(); st.push(y, x); break; }
        case 'copy': { const n = b(); st.push(...st.slice(st.length - n)); break; }
        case 'index': { const n = b(); st.push(st[st.length - 1 - n]); break; }
        case 'roll': {
          const j = b();
          const n = b();
          if (n > 0 && n <= st.length) {
            const part = st.splice(st.length - n, n);
            const k = ((j % n) + n) % n;
            st.push(...part.slice(n - k), ...part.slice(0, n - k));
          }
          break;
        }
        case 'eq': { const y = b(); st.push(b() === y); break; }
        case 'ne': { const y = b(); st.push(b() !== y); break; }
        case 'gt': { const y = b(); st.push(b() > y); break; }
        case 'ge': { const y = b(); st.push(b() >= y); break; }
        case 'lt': { const y = b(); st.push(b() < y); break; }
        case 'le': { const y = b(); st.push(b() <= y); break; }
        case 'and': { const y = b(); const x = b(); st.push(typeof x === 'boolean' ? x && y : x & y); break; }
        case 'or': { const y = b(); const x = b(); st.push(typeof x === 'boolean' ? x || y : x | y); break; }
        case 'not': { const x = b(); st.push(typeof x === 'boolean' ? !x : ~x); break; }
        case 'true': st.push(true); break;
        case 'false': st.push(false); break;
        case 'if': { const p1 = b(); if (b()) run(p1); break; }
        case 'ifelse': { const p2 = b(); const p1 = b(); run(b() ? p1 : p2); break; }
        default: throw new Error(`unknown ${t.s}`);
      }
    }
  };
  try {
    run(prog);
  } catch (e) {
    return null;
  }
  return st.map(Number).filter(Number.isFinite);
}

/** sRGB from CIE Lab (D50 white is close enough here). */
function labHex(L, a, b) {
  const fy = (L + 16) / 116;
  const fx = fy + a / 500;
  const fz = fy - b / 200;
  const f = (t) => (t > 6 / 29 ? t * t * t : 3 * (6 / 29) ** 2 * (t - 4 / 29));
  const X = 0.9642 * f(fx);
  const Y = f(fy);
  const Z = 0.8249 * f(fz);
  const lin = [3.1339 * X - 1.6169 * Y - 0.4906 * Z, -0.9785 * X + 1.9163 * Y + 0.0334 * Z, 0.072 * X - 0.229 * Y + 1.4057 * Z];
  const g = lin.map((v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(Math.max(0, v), 1 / 2.4) - 0.055));
  return G.rgbHex(g[0], g[1], g[2]);
}

// ---- the page's content ----

const MAX_FORM_DEPTH = 10;
const pdfText = (bytes) => {
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return utf16be(bytes.subarray(2));
  return bytes.toString('latin1');
};
function utf16be(b) {
  const sw = Buffer.alloc(b.length - (b.length % 2));
  for (let i = 0; i + 1 < b.length; i += 2) {
    sw[i] = b[i + 1];
    sw[i + 1] = b[i];
  }
  return sw.toString('utf16le');
}

class Painter {
  constructor(doc, ctx, out, pageM, offRefs) {
    this.doc = doc;
    this.ctx = ctx;
    this.out = out;
    this.pageM = pageM;
    this.offRefs = offRefs; // optional content groups that are off (hidden layers)
    this.fonts = new Map();
    this.hidden = new Set();
    this.unreadableText = 0;
  }

  // a colour space (Name or array) → { kind, n, … }
  colorSpace(cs, res, depth = 0) {
    const doc = this.doc;
    cs = doc.resolve(cs);
    if (cs instanceof Name) {
      const n = cs.name;
      if (n === 'DeviceGray' || n === 'G' || n === 'CalGray') return { kind: 'gray', n: 1 };
      if (n === 'DeviceRGB' || n === 'RGB' || n === 'CalRGB') return { kind: 'rgb', n: 3 };
      if (n === 'DeviceCMYK' || n === 'CMYK') return { kind: 'cmyk', n: 4 };
      if (n === 'Pattern') return { kind: 'pattern', n: 0 };
      const dict = res && doc.resolve(res.get('ColorSpace'));
      if (dict instanceof Dict && dict.get(n) != null && depth < 5) return this.colorSpace(dict.get(n), null, depth + 1);
      return { kind: 'gray', n: 1 };
    }
    if (Array.isArray(cs) && cs.length && depth < 5) {
      const t = doc.resolve(cs[0]);
      const type = t instanceof Name ? t.name : '';
      if (type === 'ICCBased') {
        const s = doc.resolve(cs[1]);
        const n = s instanceof Stream ? numOf(doc.resolve(s.dict.get('N')), 3) : 3;
        return n === 1 ? { kind: 'gray', n: 1 } : n === 4 ? { kind: 'cmyk', n: 4 } : { kind: 'rgb', n: 3 };
      }
      if (type === 'CalRGB') return { kind: 'rgb', n: 3 };
      if (type === 'CalGray') return { kind: 'gray', n: 1 };
      if (type === 'Lab') return { kind: 'lab', n: 3 };
      if (type === 'Separation' || type === 'DeviceN') {
        const names = doc.resolve(cs[1]);
        const n = type === 'Separation' ? 1 : Array.isArray(names) ? names.length : 1;
        const label = names instanceof Name ? names.name : Array.isArray(names) ? names.map((x) => (doc.resolve(x) || {}).name).join('+') : '';
        if (label === 'All') return { kind: 'gray-inv', n: 1 }; // registration: every plate
        return { kind: 'sep', n, label, alt: this.colorSpace(cs[2], res, depth + 1), fn: cs[3] };
      }
      if (type === 'Indexed' || type === 'I') {
        const base = this.colorSpace(cs[1], res, depth + 1);
        const hival = numOf(doc.resolve(cs[2]), 0);
        let look = doc.resolve(cs[3]);
        look = look instanceof Str ? look.bytes : look instanceof Stream ? doc.decode(look) : null;
        return { kind: 'indexed', n: 1, base, hival, look };
      }
      if (type === 'Pattern') return { kind: 'pattern', n: 0 };
    }
    return { kind: 'gray', n: 1 };
  }

  colorOf(cs, v) {
    const c = (i, d = 0) => Math.max(0, Math.min(1, numOf(v[i], d)));
    switch (cs.kind) {
      case 'gray':
        return G.grayHex(c(0));
      case 'gray-inv':
        return G.grayHex(1 - c(0, 1));
      case 'rgb':
        return G.rgbHex(c(0), c(1), c(2));
      case 'cmyk':
        return G.cmykHex(c(0), c(1), c(2), c(3, 1));
      case 'lab':
        return labHex(numOf(v[0]), numOf(v[1]), numOf(v[2]));
      case 'sep': {
        const alt = evalFunction(this.doc, cs.fn, v.slice(0, cs.n).map((x) => numOf(x, 1)));
        if (alt && alt.length >= cs.alt.n && cs.alt.kind !== 'sep') return this.colorOf(cs.alt, alt);
        this.ctx.count('spotColor', { name: cs.label || '?' });
        return '#000000';
      }
      case 'indexed': {
        const i = Math.max(0, Math.min(cs.hival, Math.round(numOf(v[0]))));
        const n = cs.base.n;
        if (!cs.look || (i + 1) * n > cs.look.length) return '#000000';
        const comps = [];
        for (let k = 0; k < n; k++) comps.push(cs.look[i * n + k] / 255);
        return this.colorOf(cs.base, comps);
      }
      case 'pattern':
        this.ctx.warn('gradientFill');
        return '#000000';
    }
    return '#000000';
  }

  fontOf(ref, res) {
    const doc = this.doc;
    const fonts = res && doc.resolve(res.get('Font'));
    const raw = fonts instanceof Dict ? fonts.get(ref) : null;
    const key = raw instanceof Ref ? `r${raw.num}` : raw;
    if (key && this.fonts.has(key)) return this.fonts.get(key);
    const f = doc.resolve(raw);
    const info = { name: null, twoByte: false, map: null, widths: null, first: 0, dw: 500 };
    if (f instanceof Dict) {
      const base = doc.resolve(f.get('BaseFont'));
      if (base instanceof Name) info.name = base.name.replace(/^[A-Z]{6}\+/, '');
      const sub = doc.resolve(f.get('Subtype'));
      info.twoByte = isName(sub, 'Type0');
      if (info.twoByte) {
        const desc = doc.resolve(f.get('DescendantFonts'));
        const d0 = Array.isArray(desc) ? doc.resolve(desc[0]) : null;
        if (d0 instanceof Dict) {
          info.dw = numOf(doc.resolve(d0.get('DW')), 1000);
          const w = doc.resolve(d0.get('W'));
          if (Array.isArray(w)) {
            info.widths = new Map();
            for (let i = 0; i < w.length && info.widths.size < 65536;) {
              const c0 = numOf(doc.resolve(w[i]));
              const nx = doc.resolve(w[i + 1]);
              if (Array.isArray(nx)) {
                nx.forEach((x, k) => info.widths.set(c0 + k, numOf(doc.resolve(x))));
                i += 2;
              } else {
                const c1 = numOf(nx);
                const ww = numOf(doc.resolve(w[i + 2]));
                for (let c = c0; c <= c1 && c - c0 < 65536; c++) info.widths.set(c, ww);
                i += 3;
              }
            }
          }
        }
      } else {
        const w = doc.resolve(f.get('Widths'));
        if (Array.isArray(w)) {
          info.first = numOf(doc.resolve(f.get('FirstChar')));
          info.widths = new Map(w.map((x, k) => [info.first + k, numOf(doc.resolve(x))]));
        }
        const fd = doc.resolve(f.get('FontDescriptor'));
        if (fd instanceof Dict) info.dw = numOf(doc.resolve(fd.get('MissingWidth')), 500) || 500;
      }
      const tu = doc.resolve(f.get('ToUnicode'));
      if (tu instanceof Stream) {
        const data = doc.decode(tu);
        if (data) info.map = parseToUnicode(data, this.ctx);
      }
    }
    if (key) this.fonts.set(key, info);
    return info;
  }

  /** The page (or a form) played: q Q cm, paths, colours, Do, marked content, text. */
  run(bytes, res, gs, depth, stackForms) {
    const doc = this.doc;
    const ctx = this.ctx;
    const lx = new Lexer(bytes);
    lx.refs = false;
    const stack = [];
    let path = [];
    let cx = 0;
    let cy = 0;
    let sx = 0;
    let sy = 0;
    let M = G.mul(this.pageM, gs.ctm);
    const P = (x, y) => G.apply(M, x, y);
    let clip = false;
    const marked = [];
    let tm = G.IDENT;
    let tlm = G.IDENT;
    let lastText = null;
    const ops = [];
    const currentLayer = () => {
      for (let i = marked.length - 1; i >= 0; i--) if (marked[i].layer) return marked[i].layer;
      return gs.layer || null;
    };
    const isHidden = () => gs.hiddenLayer || marked.some((m) => m.hidden);
    const paint = (fill, stroke, close) => {
      if (close && path.length) path.push(['Z']);
      if (clip) {
        ctx.warn('clipIgnored');
        clip = false;
      }
      if (path.length && (fill || stroke)) {
        if (isHidden()) this.hidden.add(currentLayer() || '?');
        else {
          const f = fill && gs.fillAlpha !== 0 ? gs.fill : null;
          const s = stroke && gs.strokeAlpha !== 0 ? gs.stroke : null;
          this.out.addItem(path, {
            fill: f, stroke: s, strokeWidth: s && gs.lw > 0 ? gs.lw * G.scaleOf(M) : null, layer: currentLayer(),
          });
        }
      }
      path = [];
    };
    const n = (i) => numOf(ops[i]);
    const last = (k) => ops.slice(Math.max(0, ops.length - k));
    const setFill = (cs, vals) => {
      gs.fillCS = cs;
      gs.fill = this.colorOf(cs, vals);
    };
    const setStroke = (cs, vals) => {
      gs.strokeCS = cs;
      gs.stroke = this.colorOf(cs, vals);
    };
    const show = (strs) => {
      const font = gs.font;
      const fs = gs.fontSize;
      let text = '';
      let adv = 0;
      for (const s of strs) {
        if (typeof s === 'number') {
          adv -= (s / 1000) * fs * gs.hscale;
          if (s < -250 && text && !text.endsWith(' ')) text += ' ';
          continue;
        }
        const bytes = s.bytes;
        const step = font && font.twoByte ? 2 : 1;
        for (let i = 0; i + step <= bytes.length; i += step) {
          const code = step === 2 ? (bytes[i] << 8) | bytes[i + 1] : bytes[i];
          let ch;
          if (font && font.map && font.map.has(code)) ch = font.map.get(code);
          else if (step === 1) ch = String.fromCharCode(code);
          else ch = '�';
          text += ch;
          const w = font && font.widths && font.widths.has(code) ? font.widths.get(code) : font ? font.dw : 500;
          adv += ((w / 1000) * fs + gs.tc + (step === 1 && code === 32 ? gs.tw : 0)) * gs.hscale;
        }
      }
      const TM = G.mul(M, tm);
      const [x, y] = G.apply(TM, 0, gs.rise);
      const visible = gs.tr !== 3 && gs.tr !== 7 && !isHidden();
      if (visible && text.replace(/�/g, '').trim()) {
        const size = fs * Math.sqrt(Math.abs(TM[0] * TM[3] - TM[1] * TM[2]));
        const rotate = (Math.atan2(TM[1], TM[0]) * 180) / Math.PI;
        const fill = gs.tr === 1 || gs.tr === 5 ? null : gs.fill;
        const stroke = [1, 2, 5, 6].includes(gs.tr) ? gs.stroke : null;
        // the same line, straight on from the last piece: one text
        if (lastText && lastText.font === (font && font.name) && Math.abs(lastText.endX - x) < size * 0.6 &&
            Math.abs(lastText.endY - y) < size * 0.2 && Math.abs(lastText.t.size - size) < 0.01) {
          const gap = Math.hypot(lastText.endX - x, lastText.endY - y);
          lastText.t.text += (gap > size * 0.15 && !lastText.t.text.endsWith(' ') && !text.startsWith(' ') ? ' ' : '') + text;
        } else {
          const before = this.out.texts.length;
          this.out.addText({ text, x, y, size, font: font && font.name, fill, stroke, anchor: 'start', layer: currentLayer(), rotate });
          lastText = this.out.texts.length > before ? { t: this.out.texts[this.out.texts.length - 1], font: font && font.name } : null;
        }
        if (lastText) {
          const e = G.apply(G.mul(M, G.mul(tm, G.translate(adv, 0))), 0, gs.rise);
          lastText.endX = e[0];
          lastText.endY = e[1];
        }
      } else if (visible && text) this.unreadableText++;
      tm = G.mul(tm, G.translate(adv, 0));
    };
    const nextLine = (tx, ty) => {
      tlm = G.mul(tlm, G.translate(tx, ty));
      tm = tlm;
    };

    for (;;) {
      ctx.tick();
      if (ctx.full) return;
      const t = lx.next();
      if (t === undefined) break;
      const v = parseFrom(lx, t, 0);
      if (!(v instanceof Kw)) {
        if (ops.length < 10000) ops.push(v);
        continue;
      }
      const op = v.s;
      switch (op) {
        // graphics state
        case 'q':
          if (stack.length < 256) stack.push({ ...gs });
          break;
        case 'Q':
          if (stack.length) gs = stack.pop();
          M = G.mul(this.pageM, gs.ctm);
          break;
        case 'cm':
          if (ops.length >= 6) {
            gs.ctm = G.mul(gs.ctm, last(6).map((x) => numOf(x)));
            M = G.mul(this.pageM, gs.ctm);
          }
          break;
        case 'w':
          gs.lw = Math.abs(n(ops.length - 1));
          break;
        case 'gs': {
          const all = res && doc.resolve(res.get('ExtGState'));
          const nm = ops[ops.length - 1];
          const egs = all instanceof Dict && nm instanceof Name ? doc.resolve(all.get(nm.name)) : null;
          if (egs instanceof Dict) {
            const lw = doc.resolve(egs.get('LW'));
            if (typeof lw === 'number') gs.lw = Math.abs(lw);
            const ca = doc.resolve(egs.get('ca'));
            const CA = doc.resolve(egs.get('CA'));
            if (typeof ca === 'number') gs.fillAlpha = ca;
            if (typeof CA === 'number') gs.strokeAlpha = CA;
          }
          break;
        }
        // paths
        case 'm': {
          cx = sx = n(ops.length - 2);
          cy = sy = n(ops.length - 1);
          path.push(['M', ...P(cx, cy)]);
          break;
        }
        case 'l': {
          cx = n(ops.length - 2);
          cy = n(ops.length - 1);
          if (!path.length) path.push(['M', ...P(cx, cy)]);
          else path.push(['L', ...P(cx, cy)]);
          break;
        }
        case 'c':
        case 'v':
        case 'y': {
          const a = last(op === 'c' ? 6 : 4).map((x) => numOf(x));
          let x1;
          let y1;
          let x2;
          let y2;
          let x;
          let y;
          if (op === 'c') [x1, y1, x2, y2, x, y] = a;
          else if (op === 'v') {
            [x2, y2, x, y] = a;
            x1 = cx;
            y1 = cy;
          } else {
            [x1, y1, x, y] = a;
            x2 = x;
            y2 = y;
          }
          if (!path.length) path.push(['M', ...P(cx, cy)]);
          path.push(['C', ...P(x1, y1), ...P(x2, y2), ...P(x, y)]);
          cx = x;
          cy = y;
          break;
        }
        case 'h':
          if (path.length) path.push(['Z']);
          cx = sx;
          cy = sy;
          break;
        case 're': {
          const [x, y, w, h] = last(4).map((z) => numOf(z));
          path.push(['M', ...P(x, y)], ['L', ...P(x + w, y)], ['L', ...P(x + w, y + h)], ['L', ...P(x, y + h)], ['Z']);
          cx = sx = x;
          cy = sy = y;
          break;
        }
        case 'S': paint(false, true, false); break;
        case 's': paint(false, true, true); break;
        case 'f': case 'F': case 'f*': paint(true, false, false); break;
        case 'B': case 'B*': paint(true, true, false); break;
        case 'b': case 'b*': paint(true, true, true); break;
        case 'n':
          if (clip) {
            ctx.warn('clipIgnored');
            clip = false;
          }
          path = [];
          break;
        case 'W': case 'W*': clip = true; break;
        // colours
        case 'g': setFill({ kind: 'gray', n: 1 }, [n(ops.length - 1)]); break;
        case 'G': setStroke({ kind: 'gray', n: 1 }, [n(ops.length - 1)]); break;
        case 'rg': setFill({ kind: 'rgb', n: 3 }, last(3)); break;
        case 'RG': setStroke({ kind: 'rgb', n: 3 }, last(3)); break;
        case 'k': setFill({ kind: 'cmyk', n: 4 }, last(4)); break;
        case 'K': setStroke({ kind: 'cmyk', n: 4 }, last(4)); break;
        case 'cs':
        case 'CS': {
          const cs = this.colorSpace(ops[ops.length - 1], res);
          const init = cs.kind === 'cmyk' ? [0, 0, 0, 1] : cs.kind === 'sep' ? Array(cs.n).fill(1) : cs.kind === 'lab' ? [0, 0, 0] : [0, 0, 0];
          if (cs.kind === 'pattern') {
            if (op === 'cs') gs.fillCS = cs;
            else gs.strokeCS = cs;
          } else if (op === 'cs') setFill(cs, init);
          else setStroke(cs, init);
          break;
        }
        case 'sc':
        case 'scn':
        case 'SC':
        case 'SCN': {
          const fill = op[0] === 's';
          const cs = (fill ? gs.fillCS : gs.strokeCS) || { kind: 'gray', n: 1 };
          let col;
          if (cs.kind === 'pattern' || ops[ops.length - 1] instanceof Name) col = this.colorOf({ kind: 'pattern' }, []);
          else col = this.colorOf(cs, last(cs.n || 1));
          if (fill) gs.fill = col;
          else gs.stroke = col;
          break;
        }
        case 'sh':
          ctx.warn('gradientFill');
          break;
        // forms and pictures
        case 'Do': {
          const nm = ops[ops.length - 1];
          const xo = res && doc.resolve(res.get('XObject'));
          const raw = xo instanceof Dict && nm instanceof Name ? xo.get(nm.name) : null;
          const x = doc.resolve(raw);
          if (!(x instanceof Stream)) break;
          const sub = doc.resolve(x.dict.get('Subtype'));
          if (isName(sub, 'Image')) {
            ctx.count('images');
          } else if (isName(sub, 'Form')) {
            if (depth >= MAX_FORM_DEPTH || stackForms.includes(x)) {
              ctx.warn('formsTooDeep');
              break;
            }
            const data = doc.decode(x);
            if (!data) break;
            const fm = doc.resolve(x.dict.get('Matrix'));
            const g2 = { ...gs };
            if (Array.isArray(fm) && fm.length >= 6) g2.ctm = G.mul(gs.ctm, fm.slice(0, 6).map((z) => numOf(doc.resolve(z))));
            const oc = this.ocInfo(x.dict.get('OC'));
            if (oc) {
              if (oc.layer) g2.layer = oc.layer;
              if (oc.hidden) g2.hiddenLayer = true;
            }
            const fres = doc.resolve(x.dict.get('Resources'));
            this.run(data, fres instanceof Dict ? fres : res, g2, depth + 1, [...stackForms, x]);
          }
          break;
        }
        case 'BI': {
          // an inline picture: skipped (to its "EI")
          const b = lx.buf;
          const id = b.indexOf('ID', lx.pos, 'latin1');
          let p = id < 0 ? lx.end : id + 3;
          for (;;) {
            const e = b.indexOf('EI', p, 'latin1');
            if (e < 0) {
              p = lx.end;
              break;
            }
            if (WS[b[e - 1]] && (e + 2 >= lx.end || WS[b[e + 2]])) {
              p = e + 2;
              break;
            }
            p = e + 2;
          }
          lx.pos = p;
          ctx.count('images');
          break;
        }
        // marked content: optional content (layers)
        case 'BMC':
          marked.push({});
          break;
        case 'BDC': {
          const tag = ops[0];
          let props = ops[1];
          if (props instanceof Name) {
            const pr = res && doc.resolve(res.get('Properties'));
            props = pr instanceof Dict ? pr.get(props.name) : null;
          }
          marked.push(isName(tag, 'OC') ? this.ocInfo(props) || {} : {});
          break;
        }
        case 'EMC':
          marked.pop();
          break;
        // text
        case 'BT':
          tm = tlm = G.IDENT;
          lastText = null;
          break;
        case 'ET':
          break;
        case 'Tf':
          gs.font = ops[0] instanceof Name ? this.fontOf(ops[0].name, res) : null;
          gs.fontSize = n(1);
          break;
        case 'Tc': gs.tc = n(0); break;
        case 'Tw': gs.tw = n(0); break;
        case 'Tz': gs.hscale = n(0) / 100; break;
        case 'TL': gs.tl = n(0); break;
        case 'Ts': gs.rise = n(0); break;
        case 'Tr': gs.tr = n(0); break;
        case 'Td': nextLine(n(0), n(1)); break;
        case 'TD':
          gs.tl = -n(1);
          nextLine(n(0), n(1));
          break;
        case 'Tm':
          if (ops.length >= 6) tm = tlm = last(6).map((z) => numOf(z));
          break;
        case 'T*': nextLine(0, -gs.tl); break;
        case 'Tj':
          if (ops[0] instanceof Str) show([ops[0]]);
          break;
        case "'":
          nextLine(0, -gs.tl);
          if (ops[0] instanceof Str) show([ops[0]]);
          break;
        case '"':
          gs.tw = n(0);
          gs.tc = n(1);
          nextLine(0, -gs.tl);
          if (ops[2] instanceof Str) show([ops[2]]);
          break;
        case 'TJ':
          if (Array.isArray(ops[0])) show(ops[0].filter((z) => z instanceof Str || typeof z === 'number'));
          break;
        default:
          break; // d, j, J, M, i, ri, d0, d1, BX, EX, MP, DP …: nothing to read
      }
      ops.length = 0;
    }
  }

  /** An optional content group / membership dictionary → { layer, hidden }. */
  ocInfo(raw) {
    const doc = this.doc;
    const num = raw instanceof Ref ? raw.num : null;
    const d = doc.resolve(raw);
    if (!(d instanceof Dict)) return null;
    let name = doc.resolve(d.get('Name'));
    let hidden = num != null && this.offRefs.has(num);
    if (isName(d.get('Type'), 'OCMD')) {
      // membership: named after its first group, hidden when all its groups are off (the default policy AnyOn)
      let ocgs = d.get('OCGs');
      const list = Array.isArray(doc.resolve(ocgs)) ? doc.resolve(ocgs) : [ocgs];
      const refs = list.filter((x) => x instanceof Ref);
      hidden = refs.length > 0 && refs.every((r) => this.offRefs.has(r.num));
      const first = doc.resolve(refs[0]);
      name = first instanceof Dict ? doc.resolve(first.get('Name')) : null;
    }
    return { layer: name instanceof Str ? pdfText(name.bytes) : null, hidden };
  }
}

/** A ToUnicode CMap: bfchar and bfrange → Map(code → text). */
function parseToUnicode(data, ctx) {
  const map = new Map();
  const lx = new Lexer(data);
  lx.refs = false;
  const code = (s) => {
    let v = 0;
    for (const b of s.bytes) v = v * 256 + b;
    return v;
  };
  const str = (s) => utf16be(s.bytes);
  let mode = null;
  for (;;) {
    ctx.tick();
    const t = lx.next();
    if (t === undefined || map.size > 65536) break;
    if (t instanceof Kw) {
      if (t.s === 'beginbfchar') mode = 'char';
      else if (t.s === 'beginbfrange') mode = 'range';
      else if (t.s === 'endbfchar' || t.s === 'endbfrange') mode = null;
      continue;
    }
    if (mode === 'char' && t instanceof Str) {
      const dst = lx.next();
      if (dst instanceof Str) map.set(code(t), str(dst));
    } else if (mode === 'range' && t instanceof Str) {
      const hi = lx.next();
      const dstTok = lx.next();
      if (!(hi instanceof Str)) continue;
      const lo = code(t);
      const top = Math.min(code(hi), lo + 65535);
      if (dstTok instanceof Str) {
        const base = Buffer.from(dstTok.bytes);
        for (let c = lo; c <= top; c++) {
          const b = Buffer.from(base);
          let add = c - lo;
          for (let k = b.length - 1; k >= 0 && add; k--) {
            const s = b[k] + add;
            b[k] = s & 255;
            add = s >> 8;
          }
          map.set(c, utf16be(b));
        }
      } else if (dstTok instanceof Kw && dstTok.s === '[') {
        const arr = parseFrom(lx, dstTok);
        arr.forEach((s, k) => {
          if (s instanceof Str && lo + k <= top) map.set(lo + k, str(s));
        });
      }
    }
  }
  return map;
}

/** The PDF's page 1 → { format: 'pdf', unitsKnown, width, height, items, texts }. */
function readPdf(buf, ctx) {
  const start = buf.indexOf('%PDF', 0, 'latin1');
  if (start < 0 || start > 1024) throw G.vectorError('vectorUnreadable', 'not a PDF file');
  const doc = new PdfDoc(start > 0 ? buf.subarray(start) : buf, ctx);
  doc.load();
  const { page, count, root } = doc.firstPage();
  if (count > 1) ctx.warn('morePages', { count });

  // the page's box: ArtBox → TrimBox → CropBox → MediaBox
  let box = null;
  for (const k of ['ArtBox', 'TrimBox', 'CropBox', 'MediaBox']) {
    const b = doc.resolve(page.get(k));
    if (Array.isArray(b) && b.length >= 4) {
      const v = b.slice(0, 4).map((x) => numOf(doc.resolve(x)));
      const bx = [Math.min(v[0], v[2]), Math.min(v[1], v[3]), Math.max(v[0], v[2]), Math.max(v[1], v[3])];
      if (bx[2] > bx[0] && bx[3] > bx[1]) {
        box = bx;
        break;
      }
    }
  }
  if (!box) box = [0, 0, 612, 792];
  const k = G.MM_PER_PT;
  const rot = ((Math.round(numOf(doc.resolve(page.get('Rotate'))) / 90) % 4) + 4) % 4;
  const [x0, y0, x1, y1] = box;
  const pageM = [
    [k, 0, 0, -k, -k * x0, k * y1],
    [0, k, k, 0, -k * y0, -k * x0],
    [-k, 0, 0, k, k * x1, -k * y0],
    [0, -k, -k, 0, k * y1, k * x1],
  ][rot];
  let width = (x1 - x0) * k;
  let height = (y1 - y0) * k;
  if (rot % 2) [width, height] = [height, width];

  // optional content groups that are off
  const off = new Set();
  const ocp = doc.resolve(root.get('OCProperties'));
  const dflt = ocp instanceof Dict ? doc.resolve(ocp.get('D')) : null;
  const offList = dflt instanceof Dict ? doc.resolve(dflt.get('OFF')) : null;
  if (Array.isArray(offList)) for (const r of offList) if (r instanceof Ref) off.add(r.num);

  const out = new G.Out(ctx);
  const painter = new Painter(doc, ctx, out, pageM, off);
  let contents = doc.resolve(page.get('Contents'));
  if (!Array.isArray(contents)) contents = contents ? [contents] : [];
  const parts = [];
  for (const c of contents) {
    const s = doc.resolve(c);
    if (!(s instanceof Stream)) continue;
    const data = doc.decode(s);
    if (data) parts.push(data, Buffer.from('\n'));
  }
  const res = doc.resolve(page.get('Resources'));
  const gs = {
    ctm: G.IDENT, fill: '#000000', stroke: '#000000', fillCS: { kind: 'gray', n: 1 }, strokeCS: { kind: 'gray', n: 1 },
    lw: 1, fillAlpha: 1, strokeAlpha: 1, font: null, fontSize: 0, tc: 0, tw: 0, hscale: 1, tl: 0, rise: 0, tr: 0,
    layer: null, hiddenLayer: false,
  };
  painter.run(Buffer.concat(parts), res instanceof Dict ? res : null, gs, 0, []);
  if (painter.hidden.size) ctx.warn('hiddenLayers', { names: [...painter.hidden].slice(0, 50) });
  if (painter.unreadableText) ctx.warn('textUnreadable', { count: painter.unreadableText });
  return { format: 'pdf', unitsKnown: true, width, height, items: out.items, texts: out.texts };
}

module.exports = { readPdf, Lexer, parseFrom, lzw, ascii85, psCalc };
