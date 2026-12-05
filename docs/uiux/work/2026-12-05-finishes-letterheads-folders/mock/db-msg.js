// Dashboard Lot B (db-), #340: TODAY'S REAL WhatsApp messages for the sample orders, made by the site's own send on a
// THROWAWAY copy of the lot's local data (db-msg.sh makes that copy, runs this, and throws the copy's server away).
// A send changes the copy it is made on (the piece is "at the printer or workshop"), so it is never made on the copy the
// other frames are drawn on. The texts go to a scratch folder (DB_OUT), never into the repository: they hold the local copy's
// download links.
//
//   DA_BASE=http://127.0.0.1:<port> DB_OUT=<scratch folder>/msg ADMIN_PASSWORD=… node db-msg.js       (db-msg.sh does it)
//
// What it sends (today's own API, today's own default ticks):
//   A-ar, A-en   #1047's letterhead, whole, to Al Nour (the second is the same job sent again, in English)
//   B-ar, B-en   #1042's folder, whole, to Al Nour
//   S2-ar, S2-en #1042's letterhead in a plan of two steps: step 1 to Al Nour, back, fine; then step 2 to Al Salam.
//                (today's own stage line; the frame puts #1047's facts in, as every dashboard frame does: da-lib.js)
const fs = require('fs');
const path = require('path');
const B = process.env.DA_BASE;
const OUT = process.env.DB_OUT;
if (!B || !OUT) { console.error('DA_BASE and DB_OUT must be set (db-msg.sh does it)'); process.exit(1); }
const seed = JSON.parse(fs.readFileSync(path.join(process.env.DA_SCRATCH, 'seed.json'), 'utf8'));
const j = async (r) => { const t = await r.text(); try { return { s: r.status, b: JSON.parse(t) }; } catch (e) { return { s: r.status, b: t }; } };
let T = {};
const call = (m, url, body, lang) => fetch(B + url, { method: m, headers: { 'Content-Type': 'application/json', 'x-lang': lang || 'ar', ...T }, body: body === undefined ? undefined : JSON.stringify(body) }).then(j);
const must = (r, what) => { if (![200, 201, 204].includes(r.s)) throw new Error(what + ': ' + r.s + ' ' + JSON.stringify(r.b).slice(0, 300)); console.log('  ok  ', what); return r.b; };
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const textOf = (b) => decodeURIComponent(String(b.whatsappUrl).split('?text=')[1]);
const keep = (name, text) => fs.writeFileSync(path.join(OUT, name + '.txt'), text);

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const lg = must(await call('POST', '/api/admin/login', { password: process.env.ADMIN_PASSWORD }), 'sign in (the throwaway copy)');
  T = { Authorization: 'Bearer ' + lg.token };
  const q = must(await call('GET', '/api/admin/queue'), 'the production list');
  const all = ['waiting', 'printing', 'back'].flatMap((k) => q[k] || []);
  const item = (no, productId) => { const it = all.find((x) => String(x.orderNumber).endsWith(String(no)) && x.productId === productId); if (!it) throw new Error('no item ' + no + ' ' + productId); return it; };
  const send = async (it, house, lang, formats, jobId) => textOf(must(await call('POST', `/api/admin/items/${it.id}/send`, { houseId: seed.houses[house], channel: 'whatsapp', formats, due: day(4), ...(jobId ? { jobId } : {}) }, lang), 'sent ' + it.orderNumber + ' ' + it.productId + (jobId ? ' ' + jobId : '') + ' (' + lang + ')'));
  // today's default ticks: the print PDF and the customer's design preview; a folded piece: its flat sheet first
  const A = item(1047, 'letterhead');
  keep('A-ar', await send(A, 'alnour', 'ar', ['pdf', 'preview-pdf']));
  keep('A-en', await send(A, 'alnour', 'en', ['pdf', 'preview-pdf']));
  const Bf = item(1042, 'folders');
  keep('B-ar', await send(Bf, 'alnour', 'ar', ['fold-pdf', 'pdf', 'preview-pdf']));
  keep('B-en', await send(Bf, 'alnour', 'en', ['fold-pdf', 'pdf', 'preview-pdf']));
  // a plan of two steps on #1042's letterhead (today's only kind for it: paper printing, on its one side)
  const L = item(1042, 'letterhead');
  must(await call('PUT', `/api/admin/items/${L.id}/plan`, { parts: [{ lines: [{ key: 0, qty: 1 }] }], steps: [{ process: 'paper', sides: ['front'] }, { process: 'paper', sides: ['front'] }] }), 'plan of two steps');
  await send(L, 'alnour', 'ar', ['pdf', 'preview-pdf'], 's1:A');
  must(await call('POST', `/api/admin/items/${L.id}/house-back`, { jobId: 's1:A' }), 'step 1 back');
  must(await call('POST', `/api/admin/items/${L.id}/jobs/s1:A/check`, { ok: true }), 'step 1 fine');
  keep('S2-ar', await send(L, 'alsalam', 'ar', ['pdf', 'preview-pdf'], 's2:A'));
  keep('S2-en', await send(L, 'alsalam', 'en', ['pdf', 'preview-pdf'], 's2:A'));
  console.log('the messages are in ' + OUT);
})().catch((e) => { console.error(String(e.message || e)); process.exit(1); });
