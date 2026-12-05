// G's one data patch for r30-r38 (scratch data copies only, server stopped): the seed ran on 5 Dec evening; the story is the
// first check on Thu 3 Dec (ux-spec §12.5). Every timestamp of 5 Dec moves to 3 Dec in the morning (same order kept), due
// dates two days earlier. Nothing else changes. Run: node g-r30-patch.js <data folder>
const fs = require('fs'); const f = require('path').join(process.argv[2], 'db.json');
let s = fs.readFileSync(f, 'utf8');
const ts = [...s.matchAll(/"(2026-12-05T\d\d:\d\d:\d\d(?:\.\d+)?Z)"/g)].map((m) => Date.parse(m[1]));
const first = Math.min(...ts); const shift = first - Date.parse('2026-12-03T07:30:00Z');
s = s.replace(/"(2026-12-05T\d\d:\d\d:\d\d(?:\.\d+)?Z)"/g, (_, t) => JSON.stringify(new Date(Date.parse(t) - shift).toISOString()));
s = s.replace(/"2026-12-07"/g, '"2026-12-05"');
fs.writeFileSync(f, s); console.log('patched', f, 'shift h', (shift / 3600e3).toFixed(2));
