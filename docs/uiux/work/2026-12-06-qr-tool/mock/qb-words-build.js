// qb-: the words. New words come from the spec's table (ux-spec.md section 3), today's words from public/js/i18n*.js (same loading as the site's tests).
// node qb-words-build.js  ->  qb-words.json { qr: {key: ar}, site: {key: ar} }
const fs = require('fs'), path = require('path'), vm = require('vm');
const HERE = __dirname, ROOT = path.join(HERE, '../../../../..');
const spec = fs.readFileSync(path.join(HERE, '../ux-spec.md'), 'utf8');
const qr = {};
for (const line of spec.split('\n')) {
  const m = /^\| ((?:`[^`]+`(?: \/ )?)+) \| (.*?) \| (.*) \|$/.exec(line);
  if (!m) continue;
  const keys = [...m[1].matchAll(/`([^`]+)`/g)].map((x) => x[1]);
  const parts = m[3].split(' / ');
  keys.forEach((k, i) => { const full = i === 0 || !k.startsWith('.') ? k : keys[0].replace(/\.[^.]+$/, k); qr[full] = keys.length > 1 ? parts[i] : m[3]; });
}
// pairs whose second key is a full key in the table's cell: «`qr.type.place` / `.placeNote`», split above; «`qr.wifi.show` / `.hide`» etc. work the same.
const window = {}; window.window = window;
const ctx = { window, document: { addEventListener() {} }, localStorage: { getItem: () => null } };
const dir = path.join(ROOT, 'public/js');
for (const f of ['i18n.js', ...fs.readdirSync(dir).filter((f) => /^i18n-.*\.js$/.test(f))]) { try { vm.runInNewContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx); } catch (e) { /* a file that needs the page */ } }
const S = window.POD_STRINGS || {};
const site = {};
for (const k of Object.keys(S)) site[k] = S[k][1];
fs.writeFileSync(path.join(HERE, 'qb-words.json'), JSON.stringify({ qr, site }, null, 1));
console.log('new words', Object.keys(qr).length, 'site words', Object.keys(site).length);
