// G's one data patch for R2 (scratch data copy only, server stopped): the seed ran at about 7:14 pm Cairo; the story needs
// the order made and delivered in the morning and her two reports at 4:37 pm (ux-spec 11.8). Every timestamp of this run moves
// 11 hours earlier, then the two reports (and their history) are set to 4:37 pm. Nothing else changes.
// Run: node g-r2-patch.js <data folder>
const fs = require('fs'); const f = require('path').join(process.argv[2], 'db.json');
let s = fs.readFileSync(f, 'utf8');
s = s.replace(/"(2026-12-05T1[5-9]:\d\d:\d\d(?:\.\d+)?Z)"/g, (_, t) => JSON.stringify(new Date(Date.parse(t) - 11 * 3600e3).toISOString()));
const d = JSON.parse(s);
d.orders.forEach((o) => (o.problems || []).forEach((p, i) => { const at = `2026-12-05T14:37:${String(i * 20).padStart(2, '0')}.000Z`; p.at = at; (p.history || []).forEach((h) => { h.at = at; }); }));
fs.writeFileSync(f, JSON.stringify(d, null, 2));
console.log('patched', d.orders.map((o) => [o.number, o.createdAt, (o.problems || []).map((p) => p.at)]));
