'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const { CustomFonts } = require('../src/custom-fonts');

const ROOT = path.join(__dirname, '..');
const CAIRO_AR_700 = fs.readFileSync(path.join(ROOT, 'src/book-fonts/cairo-arabic-700-normal.ttf'));
const CAIRO_LATIN_400 = fs.readFileSync(path.join(ROOT, 'src/book-fonts/cairo-latin-400-normal.ttf'));
const MONTSERRAT_400 = fs.readFileSync(path.join(ROOT, 'public/fonts/files/montserrat-latin-400-normal.woff2'));
// The 8-byte PNG signature plus a little padding.
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32)]);

const dirs = [];
function freshDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'custom-fonts-'));
  dirs.push(dir);
  return dir;
}
test.after(() => { for (const d of dirs) fs.rmSync(d, { recursive: true, force: true }); });

function codeOf(fn) {
  try { fn(); } catch (err) { return err.code; }
  return null;
}

test('a pending upload waits; once approved it shows in the CSS', () => {
  const fonts = new CustomFonts(freshDir());
  const rec = fonts.add({ buffer: CAIRO_AR_700, filename: '../../etc/Cairo-Bold.ttf', nameEn: 'Shop Cairo', nameAr: 'كايرو', scripts: ['ar', 'en'], licence: true, by: 'catalogue1' });
  assert.match(rec.id, /^f-[0-9a-f]{12}$/);
  assert.strictEqual(rec.status, 'pending');
  assert.strictEqual(rec.weight, 700, 'weight read from the file');
  assert.strictEqual(rec.italic, false);
  assert.strictEqual(rec.format, 'truetype');
  assert.strictEqual(rec.file, `${rec.id}.ttf`);
  assert.strictEqual(rec.originalName, 'Cairo-Bold.ttf', 'no path parts kept');
  assert.strictEqual(rec.postscript, 'Cairo-Bold');
  assert.strictEqual(rec.originalFamily, 'Cairo');
  assert.ok(fs.existsSync(fonts.filePath(rec.id)));
  assert.strictEqual(fonts.cssText(), '', 'pending fonts are not served');
  assert.deepStrictEqual(fonts.approved(), []);

  const ok = fonts.approve(rec.id, 'ezzat');
  assert.strictEqual(ok.status, 'approved');
  assert.strictEqual(ok.approvedBy, 'ezzat');
  assert.ok(ok.approvedAt);
  assert.strictEqual(fonts.approve('f-000000000000', 'ezzat'), null);

  const css = fonts.cssText();
  assert.match(css, /font-family: "Shop Cairo";/);
  assert.match(css, /font-weight: 700;/);
  assert.match(css, /font-style: normal;/);
  assert.match(css, /font-display: swap;/);
  assert.ok(css.includes(`url("/fonts/custom/${rec.file}") format("truetype")`));
});

test('cssText lists only approved fonts', () => {
  const fonts = new CustomFonts(freshDir());
  const a = fonts.add({ buffer: CAIRO_AR_700, nameEn: 'Alpha', scripts: ['ar'], licence: true, approved: true, by: 'ezzat' });
  const b = fonts.add({ buffer: MONTSERRAT_400, nameEn: 'Beta', scripts: ['en'], licence: true });
  assert.strictEqual(b.format, 'woff2');
  const css = fonts.cssText('/x/');
  assert.ok(css.includes(`/x/${a.file}`));
  assert.ok(!css.includes(b.file));
  assert.ok(!css.includes('"Beta"'));
});

test('refused uploads carry a code and status 400', () => {
  const fonts = new CustomFonts(freshDir());
  let err;
  try { fonts.add({ buffer: CAIRO_AR_700, nameEn: 'X', licence: false }); } catch (e) { err = e; }
  assert.strictEqual(err.code, 'fontLicenceMissing');
  assert.strictEqual(err.status, 400);

  assert.strictEqual(codeOf(() => fonts.add({ buffer: CAIRO_AR_700, licence: true })), 'fontNameMissing');
  assert.strictEqual(codeOf(() => fonts.add({ buffer: CAIRO_AR_700, nameEn: 'خط', licence: true })), 'fontNameMissing');
  assert.strictEqual(codeOf(() => fonts.add({ buffer: CAIRO_AR_700, nameEn: 'A'.repeat(41), licence: true })), 'fontNameMissing');
  assert.strictEqual(codeOf(() => fonts.add({ buffer: PNG, nameEn: 'Pic', licence: true })), 'fontBadType');
  const ttc = Buffer.concat([Buffer.from('ttcf'), Buffer.alloc(32)]);
  assert.strictEqual(codeOf(() => fonts.add({ buffer: ttc, nameEn: 'Coll', licence: true })), 'fontBadType');
  const broken = Buffer.concat([Buffer.from([0, 1, 0, 0]), Buffer.alloc(64, 0xff)]);
  assert.strictEqual(codeOf(() => fonts.add({ buffer: broken, nameEn: 'Broken', licence: true })), 'fontUnreadable');
  const huge = Buffer.concat([Buffer.from('OTTO'), Buffer.alloc(10 * 1024 * 1024)]);
  assert.strictEqual(codeOf(() => fonts.add({ buffer: huge, nameEn: 'Huge', licence: true })), 'fontTooBig');
  // A Latin-only font offered for Arabic.
  assert.strictEqual(codeOf(() => fonts.add({ buffer: CAIRO_LATIN_400, nameEn: 'Latin Only', scripts: ['ar'], licence: true })), 'fontNoGlyphs');
  assert.deepStrictEqual(fonts.list(), [], 'nothing stored after refusals');
  assert.deepStrictEqual(fs.readdirSync(path.join(fonts.dir, 'files')), []);
});

test('scripts are guessed from the letters when not given', () => {
  const fonts = new CustomFonts(freshDir());
  assert.deepStrictEqual(fonts.add({ buffer: CAIRO_LATIN_400, nameEn: 'Guess Latin', licence: true }).scripts, ['en']);
  assert.deepStrictEqual(fonts.add({ buffer: CAIRO_AR_700, nameEn: 'Guess Both', licence: true }).scripts, ['ar', 'en']);
});

test('the same family, weight and style cannot be added twice', () => {
  const fonts = new CustomFonts(freshDir());
  const first = fonts.add({ buffer: CAIRO_AR_700, nameEn: 'Dup', licence: true });
  assert.strictEqual(codeOf(() => fonts.add({ buffer: CAIRO_AR_700, nameEn: 'dup', licence: true })), 'fontExists');
  // Once removed, it can come back.
  assert.strictEqual(fonts.remove(first.id), true);
  assert.ok(fonts.add({ buffer: CAIRO_AR_700, nameEn: 'Dup', licence: true }));
});

test('remove deletes the record and the file', () => {
  const fonts = new CustomFonts(freshDir());
  const rec = fonts.add({ buffer: MONTSERRAT_400, nameEn: 'Gone', licence: true, approved: true });
  const file = fonts.filePath(rec.id);
  assert.ok(fs.existsSync(file));
  assert.strictEqual(fonts.remove(rec.id), true);
  assert.ok(!fs.existsSync(file));
  assert.strictEqual(fonts.get(rec.id), null);
  assert.strictEqual(fonts.remove(rec.id), false);
  assert.strictEqual(fonts.cssText(), '');
});

test('siteFontEntries groups the weights of one family', () => {
  const fonts = new CustomFonts(freshDir());
  fonts.add({ buffer: CAIRO_AR_700, nameEn: 'House', nameAr: 'البيت', scripts: ['ar'], licence: true, approved: true });
  fonts.add({ buffer: CAIRO_LATIN_400, nameEn: 'House', scripts: ['en'], licence: true, approved: true });
  fonts.add({ buffer: MONTSERRAT_400, nameEn: 'Waiting', licence: true });
  const entries = fonts.siteFontEntries();
  assert.strictEqual(entries.length, 1, 'pending families are left out');
  const [e] = entries;
  assert.strictEqual(e.family, 'House');
  assert.deepStrictEqual(e.weights, [400, 700]);
  assert.strictEqual(e.arabic, true);
  assert.strictEqual(e.latin, true);
  assert.strictEqual(e.italic, false);
  assert.strictEqual(e.custom, true);
  assert.deepStrictEqual(e.postscript.sort(), ['Cairo-Bold', 'Cairo-Regular']);
});

test('fontkitFor opens the closest approved weight', () => {
  const fonts = new CustomFonts(freshDir());
  fonts.add({ buffer: CAIRO_AR_700, nameEn: 'Outline', licence: true, approved: true });
  fonts.add({ buffer: MONTSERRAT_400, nameEn: 'Outline', licence: true, approved: true });
  const bold = fonts.fontkitFor('Outline', 800);
  assert.strictEqual(bold.postscriptName, 'Cairo-Bold');
  const regular = fonts.fontkitFor('outline');
  assert.match(regular.postscriptName, /Montserrat/);
  assert.strictEqual(fonts.fontkitFor('Outline', 800), bold, 'cached');
  const run = regular.layout('Hi');
  assert.strictEqual(run.glyphs.length, 2);
  assert.ok(run.glyphs.every(g => g.id > 0), 'real glyphs, not .notdef');
  assert.ok(run.glyphs[0].path.commands.length > 0, 'the glyph has an outline');
  assert.strictEqual(fonts.fontkitFor('Nobody'), null);
});

test('a new CustomFonts on the same dir keeps the records', () => {
  const dir = freshDir();
  const first = new CustomFonts(dir);
  const rec = first.add({ buffer: CAIRO_AR_700, nameEn: 'Kept', licence: true, by: 'sherif' });
  first.approve(rec.id, 'sherif');
  const again = new CustomFonts(dir);
  assert.deepStrictEqual(again.get(rec.id), first.get(rec.id));
  assert.strictEqual(again.approved().length, 1);
  assert.ok(fs.existsSync(again.filePath(rec.id)));
  assert.ok(again.fontkitFor('Kept', 700));
  assert.deepStrictEqual(fs.readdirSync(dir).filter(n => n.endsWith('.tmp')), [], 'no temp files left');
});
