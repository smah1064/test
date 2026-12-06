// da- lot (#350): writes da-words.js from the tables of ../ux-spec.md (section 5) and, for the REUSED keys, from the site's own
// i18n files (read only, /home/user/test/public/js). Nothing is typed by hand: run after any change of the spec, then re-shoot.
//   node da-words-build.js
const fs = require('fs');
const path = require('path');
const spec = fs.readFileSync(path.join(__dirname, '..', 'ux-spec.md'), 'utf8');
const W = {};
const strip = (s) => s.trim().replace(/^“|”$/g, '').replace(/^«|»$/g, '').trim();
for (const line of spec.split('\n')) {
  const m = /^\|\s*([a-zA-Z][\w.]*(?:\s*\/\s*[\w.]+)*)\s*\|\s*(.+?)\s*\|\s*(.+?)\s*\|\s*$/.exec(line);
  if (!m || !/^da\./.test(m[1])) continue;
  const keys = m[1].split(/\s*\/\s*/); const en = m[2].split(/\s*\/\s*/); const ar = m[3].split(/\s*\/\s*/);
  if (keys.length === 1) { W[keys[0]] = [m[2], m[3]]; continue; }
  // "da.chg.one / two / few / many" and "da.w.yes / da.w.no" (full keys) and "da.b.add / da.b.remove / da.b.cats"
  const full = keys.every((k) => k.includes('.'));
  keys.forEach((k, i) => { const key = full || i === 0 ? k : keys[0].replace(/[^.]*$/, '') + k; W[key] = [en[i] || '', ar[i] || '']; });
}
// da.sum.result: the spec's row writes the «من {a}» / "From {a}" start once; every form takes it
for (const k of Object.keys(W)) if (/^da\.sum\.result\./.test(k)) { if (!/^من/.test(W[k][1])) W[k][1] = 'من {a} ' + W[k][1]; if (!/^From/.test(W[k][0])) W[k][0] = 'From {a} ' + W[k][0]; }
// the sentences the spec gives with the words in prose (5.8 customer words are lot db-'s; only these two are needed here)
// reused keys, read from the site's own files
const need = ['rd.code', 'rd.category', 'rd.st.live', 'rd.st.none', 'rd.loading', 'rd.tagWaitTeam', 'rd.tagWaitMine', 'rd.myRequests', 'rd.askTeam', 'rd.undo', 'rd.none',
  'rd.picCant', 'rd.more', 'rd.n.one', 'rd.n.two', 'rd.n.few', 'rd.n.many', 'rd.p.one', 'rd.p.two', 'rd.p.few', 'rd.p.many', 'rd.f.none', 'rd.close',
  'rd.waitTeam.one', 'rd.waitTeam.two', 'rd.waitTeam.few', 'rd.waitTeam.many', 'ap.waitingHere', 'pm.sendHint', 'up.why.inkClash', 'dp.licensed.draft',
  'pm.proc.cnc', 'sh.close', 'sh.more', 'sh.today', 'sh.approvals', 'sh.orders', 'sh.review', 'sh.queue', 'sh.housejobs', 'sh.film', 'sh.problems', 'sh.rights',
  'sh.customers', 'sh.products', 'sh.library', 'sh.accounts', 'sh.cash', 'sh.parties', 'sh.warehouse', 'sh.group.orders', 'sh.group.customers', 'sh.group.catalogue',
  'sh.group.money', 'sh.dashboard', 'sh.role.owner', 'sh.role.catalogue', 'sh.signOut', 'sh.ordersShort', 'sh.libraryShort', 'rd.f.all', 'rd.f.live', 'rd.f.week'];
const dir = '/home/user/test/public/js';
const src = fs.readdirSync(dir).filter((f) => /^i18n.*\.js$/.test(f)).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
const un = (s) => s.replace(/\\'/g, "'");
for (const k of need) {
  const re = new RegExp("'" + k.replace(/\./g, '\\.') + "':\\s*\\[\\s*'((?:[^'\\\\]|\\\\.)*)',\\s*'((?:[^'\\\\]|\\\\.)*)'");
  const m = re.exec(src);
  if (!m) { console.log('NOT FOUND in the site files:', k); continue; }
  W[k] = [un(m[1]), un(m[2])];
}
// every dashboard menu word (the side menu behind the 1366 picture)
for (const m of src.matchAll(/'(sh\.(?!n\.|g\.)[\w.]+)':\s*\[\s*'((?:[^'\\]|\\.)*)',\s*'((?:[^'\\]|\\.)*)'/g)) W[m[1]] = [un(m[2]), un(m[3])];
// the spec writes «تحفيز» etc. as names (data), not words. Anything else the pictures show comes from products.js / library.js (da-data.js).
fs.writeFileSync(path.join(__dirname, 'da-words.js'), '// Written by da-words-build.js from ../ux-spec.md and the site\'s i18n files: do not edit by hand.\nmodule.exports = ' + JSON.stringify(W, null, 1) + ';\n');
console.log('da-words.js:', Object.keys(W).length, 'keys');
