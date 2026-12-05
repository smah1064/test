// Dashboard Lot C (dc-), #340: what the money and stock frames need on the lot's LOCAL copy beyond Lot A's seed (da-seed.sh),
// put in through the site's own APIs so that «المخزن» draws today's real rows and page. Made-up data only; never the live site.
//
//   . <scratch folder>/env.sh && DA_BASE=http://127.0.0.1:4706 DA_SCRATCH=<scratch folder> node dc-seed.js
//
// It adds, once (it stops if they are already there):
//   - one seller of blanks (a «مورد»: it sells the black card; it makes nothing), a made-up name;
//   - the stock item «كارت أسود للفولدرات»: a blank («خامة سادة»), 400 on the shelf (a first count), warning level 500,
//     the seller's price a card (a sample), on the shelf «رف C2».
// Not linked to «فولدرات شركات» on the copy: today a linked blank becomes a line per pack × paper (the spec's 9.3 says that is
// wrong for the card), so the linked-product line, the cards held for order #1042 and the unit word «كارت» are drawn by
// dc-frames.js over the page. Today's units have no «كارت»: the copy holds the item in today's «قطعة».
// It writes the new ids into <scratch folder>/seed.json under `dc` (nothing in the repository).
const fs = require('fs');
const path = require('path');
const B = process.env.DA_BASE || 'http://127.0.0.1:4706';
const SCRATCH = process.env.DA_SCRATCH;
if (!SCRATCH) { console.error('DA_SCRATCH is not set (your scratch folder)'); process.exit(1); }
const OUT = path.join(SCRATCH, 'seed.json');
const seed = JSON.parse(fs.readFileSync(OUT, 'utf8'));
const DC = require('./dc-data.js');

const j = async (r) => { const t = await r.text(); try { return { s: r.status, b: JSON.parse(t) }; } catch (e) { return { s: r.status, b: t }; } };
const call = (m, url, body, h = {}) => fetch(B + url, { method: m, headers: { 'Content-Type': 'application/json', 'x-lang': 'ar', ...h }, body: body === undefined ? undefined : JSON.stringify(body) }).then(j);
const must = (r, what, ok = [200, 201, 204]) => { if (!ok.includes(r.s)) throw new Error(what + ': ' + r.s + ' ' + JSON.stringify(r.b).slice(0, 300)); console.log('  ok  ', what); return r.b; };

(async () => {
  if (seed.dc && seed.dc.card) { console.log('already there: nothing was changed'); return; }
  const lg = must(await call('POST', '/api/admin/login', { password: process.env.ADMIN_PASSWORD }), 'sign in (the local copy\'s own password)');
  const T = { Authorization: 'Bearer ' + lg.token };
  seed.dc = seed.dc || {};
  // the seller of the black card: a «مورد» (blanks), never a printer or workshop. A phone that belongs to nobody.
  if (!seed.dc.seller) seed.dc.seller = must(await call('POST', '/api/admin/parties', { name: DC.seller.name[1], phone: '01000000003', termsDays: 30 }, T), 'seller of blanks (made up)').id;
  const made = must(await call('POST', '/api/admin/warehouse/items', {
    name: DC.card.name[1], unit: 'piece', kind: 'blank', mode: 'stock', lowAt: DC.card.lowAt, location: DC.card.shelf,
    suppliers: [{ partyId: seed.dc.seller, price: DC.card.sellerPrice }]
  }, T), 'stock item: ' + DC.card.name[0] + ' (a blank)');
  seed.dc.card = (made.item || made).id;
  must(await call('POST', '/api/admin/stock/count', { materialId: seed.dc.card, counted: DC.card.shelfQty, note: '' }, T), 'counted: ' + DC.card.shelfQty + ' on the shelf');
  fs.writeFileSync(OUT, JSON.stringify(seed, null, 1));
  console.log('done.');
})().catch((e) => { console.error(String(e.message || e)); process.exit(1); });
