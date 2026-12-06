'use strict';

/*
 * Fonts the shop uploads itself (issue #351).
 *
 * Management uploads a font file (TTF, OTF, WOFF2 or WOFF) and ticks that we
 * have the right to use it; a Catalogue member's upload waits for
 * Management's approval. Approved fonts join the editor's font list for
 * every customer (cssText + siteFontEntries), and the laser workshop files
 * can turn words into outlines with them (fontkitFor).
 *
 * Several files with the same English name are the weights of one family.
 * The index lives in <dir>/index.json and the files in <dir>/files/<id>.<ext>;
 * nothing the user sends is ever used in a file name.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const fontkit = require('fontkit');

const MAX_BYTES = 10 * 1024 * 1024;
const SCRIPTS = ['ar', 'en'];
const ALEF = 0x0627;
const LATIN_A = 0x41;

// The file's format from its first four bytes, or null for anything else.
// A font collection ('ttcf') is refused: one upload must be one font.
const FORMATS = {
  '00010000': { format: 'truetype', ext: 'ttf' },
  '74727565': { format: 'truetype', ext: 'ttf' }, // 'true' (old Mac TrueType)
  '4f54544f': { format: 'opentype', ext: 'otf' }, // 'OTTO'
  '774f4632': { format: 'woff2', ext: 'woff2' }, // 'wOF2'
  '774f4646': { format: 'woff', ext: 'woff' }, // 'wOFF'
};

// An error the route can send back as is (400 with its code).
function fail(code, message) {
  const err = new Error(message || code);
  err.code = code;
  err.status = 400;
  return err;
}

function cleanText(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
}

// Only the last part of the uploaded file's name is kept, for display.
function cleanOriginalName(name) {
  const base = String(name || '').split(/[\\/]/).pop();
  return cleanText(base, 120);
}

// Weight from the OS/2 table, rounded to 100 and kept in 100..900.
function readWeight(font) {
  const os2 = font['OS/2'];
  const w = os2 && Number(os2.usWeightClass);
  if (!w || !Number.isFinite(w)) return 400;
  return Math.min(900, Math.max(100, Math.round(w / 100) * 100));
}

// Italic from fsSelection bit 0 (fontkit gives it as an object of flags) or a slanted italicAngle.
function readItalic(font) {
  const os2 = font['OS/2'];
  const sel = os2 && os2.fsSelection;
  if (sel && typeof sel === 'object' && sel.italic) return true;
  if (typeof sel === 'number' && (sel & 1)) return true;
  const angle = Number(font.italicAngle);
  return Number.isFinite(angle) && angle !== 0;
}

function hasGlyph(font, codePoint) {
  try { return !!font.hasGlyphForCodePoint(codePoint); } catch { return false; }
}

class CustomFonts {
  constructor(dir) {
    this.dir = dir;
    this.filesDir = path.join(dir, 'files');
    this.indexFile = path.join(dir, 'index.json');
    fs.mkdirSync(this.filesDir, { recursive: true });
    this.records = this._load();
    this._fontkitCache = new Map(); // file name -> opened fontkit font
  }

  _load() {
    try {
      const data = JSON.parse(fs.readFileSync(this.indexFile, 'utf8'));
      return Array.isArray(data.fonts) ? data.fonts : [];
    } catch {
      return [];
    }
  }

  // The one place the index is written: to a temp file, then renamed over the old one.
  _save() {
    const tmp = `${this.indexFile}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify({ fonts: this.records }, null, 2));
    fs.renameSync(tmp, this.indexFile);
  }

  _writeFile(name, buffer) {
    const target = path.join(this.filesDir, name);
    const tmp = `${target}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, buffer);
    fs.renameSync(tmp, target);
  }

  /**
   * Check and store an uploaded font. Throws an error with err.code (and
   * err.status 400) when the upload is refused. Returns the new record.
   */
  add({ buffer, filename, nameAr, nameEn, scripts, licence, by, approved } = {}) {
    if (licence !== true) throw fail('fontLicenceMissing', 'Tick that we have the right to use this font');

    const en = cleanText(nameEn, 80);
    if (!en || en.length > 40 || !/^[A-Za-z0-9][A-Za-z0-9 -]*$/.test(en)) {
      throw fail('fontNameMissing', 'English name: Latin letters, digits, spaces or -, up to 40');
    }
    const ar = cleanText(nameAr, 80);
    if (ar.length > 40) throw fail('fontNameMissing', 'Arabic name: up to 40 characters');

    if (!Buffer.isBuffer(buffer) || buffer.length < 12) throw fail('fontBadType', 'Not a font file');
    if (buffer.length > MAX_BYTES) throw fail('fontTooBig', 'Font file over 10 MB');
    const kind = FORMATS[buffer.subarray(0, 4).toString('hex')];
    if (!kind) throw fail('fontBadType', 'Only TTF, OTF, WOFF2 or WOFF files');

    let font;
    try {
      font = fontkit.create(buffer);
    } catch {
      throw fail('fontUnreadable', 'The font file could not be read');
    }
    if (!font || font.fonts || !(font.numGlyphs >= 2)) throw fail('fontUnreadable', 'The font file has no usable letters');

    // Scripts: what Management chose, else guessed from the letters the font has.
    const hasAr = hasGlyph(font, ALEF);
    const hasEn = hasGlyph(font, LATIN_A);
    let list = Array.isArray(scripts) ? SCRIPTS.filter(s => scripts.includes(s)) : [];
    if (!list.length) {
      list = SCRIPTS.filter(s => (s === 'ar' ? hasAr : hasEn));
      if (!list.length) throw fail('fontNoGlyphs', 'The font has neither Arabic nor Latin letters');
    }
    if (list.includes('ar') && !hasAr) throw fail('fontNoGlyphs', 'The font has no Arabic letters');
    if (list.includes('en') && !hasEn) throw fail('fontNoGlyphs', 'The font has no Latin letters');

    const weight = readWeight(font);
    const italic = readItalic(font);
    const family = en;
    const clash = this.records.find(r => r.family.toLowerCase() === family.toLowerCase() && r.weight === weight && r.italic === italic);
    if (clash) throw fail('fontExists', 'This family already has a font of this weight and style');

    const id = 'f-' + crypto.randomBytes(6).toString('hex');
    const file = `${id}.${kind.ext}`;
    this._writeFile(file, buffer);

    const record = {
      id,
      family,
      nameAr: ar,
      nameEn: en,
      weight,
      italic,
      format: kind.format,
      file,
      size: buffer.length,
      originalName: cleanOriginalName(filename),
      scripts: list,
      postscript: font.postscriptName || null,
      originalFamily: font.familyName || null,
      licence: true,
      status: approved ? 'approved' : 'pending',
      by: by || null,
      createdAt: new Date().toISOString(),
      approvedBy: approved ? (by || null) : null,
      approvedAt: approved ? new Date().toISOString() : null,
    };
    this.records.push(record);
    this._save();
    return record;
  }

  /** Management's approval of a pending font; null for an unknown id. */
  approve(id, by) {
    const rec = this.get(id);
    if (!rec) return null;
    if (rec.status !== 'approved') {
      rec.status = 'approved';
      rec.approvedBy = by || null;
      rec.approvedAt = new Date().toISOString();
      this._save();
    }
    return rec;
  }

  /** Removes the record and its file. */
  remove(id) {
    const i = this.records.findIndex(r => r.id === id);
    if (i < 0) return false;
    const [rec] = this.records.splice(i, 1);
    this._save();
    this._fontkitCache.delete(rec.file);
    try { fs.unlinkSync(path.join(this.filesDir, rec.file)); } catch { /* already gone */ }
    return true;
  }

  /** All records, newest first. */
  list() {
    return this.records.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  }

  get(id) {
    return this.records.find(r => r.id === id) || null;
  }

  /** The stored file's path on disk, or null. */
  filePath(id) {
    const rec = this.get(id);
    return rec ? path.join(this.filesDir, rec.file) : null;
  }

  approved() {
    return this.list().filter(r => r.status === 'approved');
  }

  /** @font-face rules for the approved fonts, for the editor and the site. */
  cssText(urlPrefix = '/fonts/custom/') {
    return this.approved().map(r => [
      '@font-face {',
      `  font-family: "${r.family}";`,
      `  font-weight: ${r.weight};`,
      `  font-style: ${r.italic ? 'italic' : 'normal'};`,
      '  font-display: swap;',
      `  src: url("${urlPrefix}${r.file}") format("${r.format}");`,
      '}',
    ].join('\n')).join('\n');
  }

  /** Approved fonts grouped by family, in the shape of the site's font list. */
  siteFontEntries() {
    const byFamily = new Map();
    for (const r of this.approved().slice().reverse()) { // oldest first, so the list keeps its order
      let e = byFamily.get(r.family);
      if (!e) {
        e = { family: r.family, nameAr: r.nameAr, weights: [], arabic: false, latin: false, italic: false, postscript: [], custom: true };
        byFamily.set(r.family, e);
      }
      if (!e.weights.includes(r.weight)) e.weights.push(r.weight);
      if (r.scripts.includes('ar')) e.arabic = true;
      if (r.scripts.includes('en')) e.latin = true;
      if (r.italic) e.italic = true;
      if (r.postscript && !e.postscript.includes(r.postscript)) e.postscript.push(r.postscript);
    }
    for (const e of byFamily.values()) e.weights.sort((a, b) => a - b);
    return [...byFamily.values()];
  }

  /**
   * The opened fontkit font of the approved weight closest to the one asked
   * for (the same style preferred), for turning words into outlines; null if
   * the family has no approved font.
   */
  fontkitFor(family, weight = 400, italic = false) {
    const name = String(family || '').toLowerCase();
    const fonts = this.approved().filter(r => r.family.toLowerCase() === name);
    if (!fonts.length) return null;
    const score = r => (r.italic === !!italic ? 0 : 10000) + Math.abs(r.weight - Number(weight || 400));
    const best = fonts.slice().sort((a, b) => score(a) - score(b))[0];
    if (!this._fontkitCache.has(best.file)) {
      try {
        this._fontkitCache.set(best.file, fontkit.create(fs.readFileSync(path.join(this.filesDir, best.file))));
      } catch {
        return null;
      }
    }
    return this._fontkitCache.get(best.file);
  }
}

module.exports = { CustomFonts };
