// Dashboard Lot A (da-), #340: the dashboard's seed. It puts the two sample orders of mock/finish-data.js (#1042 and #1047)
// into a LOCAL copy of the site through the site's own APIs, so every dashboard frame is drawn on today's real pages.
// Made-up data only; never the live site. The names, the makers and the designs are finish-data.js's and finish-art.js's:
// nothing about the orders is typed here a second time.
//
//   node da-seed.js setup | 1042 | 1047          (da-seed.sh runs the three in order on a fresh data folder)
//
// Reads from the environment (the sign-in words live only in the caller's scratch folder, never in the repository):
//   DA_BASE (default http://127.0.0.1:4704), DA_OUT (where seed.json goes: a scratch folder), ADMIN_PASSWORD,
//   MOCK_MGMT_PW, MOCK_OPS_PW, MOCK_FIN_PW, MOCK_WH_PW (the four made-up accounts, named after their roles).
//
// What today's site cannot hold is NOT seeded and is drawn by the mock scripts over the page instead: packs of 1,000 and more,
// the black card, the finishes themselves (passes, masks, finish files), finish kinds for makers and finish prices.
// So on the local copy: #1042's letterhead is a pack of 500, its folder 250 on matte white, #1047's letterhead 500.
const fs = require('fs');
const path = require('path');
const B = process.env.DA_BASE || 'http://127.0.0.1:4704';
const OUT = process.env.DA_OUT;
if (!OUT) { console.error('DA_OUT is not set (a file in your scratch folder)'); process.exit(1); }
const HERE = __dirname;
globalThis.window = globalThis;
require('./finish-data.js');
const D = globalThis.FINISH_DATA;
const phase = process.argv[2];
const seed = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const save = () => fs.writeFileSync(OUT, JSON.stringify(seed, null, 1));

const j = async (r) => { const t = await r.text(); try { return { s: r.status, b: JSON.parse(t) }; } catch (e) { return { s: r.status, b: t }; } };
const call = (m, url, body, h = {}) => fetch(B + url, { method: m, headers: { 'Content-Type': 'application/json', 'x-lang': 'ar', ...h }, body: body === undefined ? undefined : JSON.stringify(body) }).then(j);
const must = (r, what, ok = [200, 201, 204]) => { if (!ok.includes(r.s)) throw new Error(what + ': ' + r.s + ' ' + JSON.stringify(r.b).slice(0, 300)); console.log('  ok  ', what); return r.b; };
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#ffffff"/></svg>');

async function admin() {
  const lg = must(await call('POST', '/api/admin/login', { password: process.env.ADMIN_PASSWORD }), 'sign in (the local copy\'s own password)');
  return { Authorization: 'Bearer ' + lg.token };
}

/** The sample designs as pictures, drawn by the customer's side's own scripts (da-art.html links them). */
async function pictures(list) {
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('file://' + path.join(HERE, 'da-art.html'));
  await page.evaluate(() => window.DA_ART.fonts());
  const out = {};
  for (const p of list) out[p.as] = Buffer.from((await page.evaluate((o) => window.DA_ART.picture(o), p)).split(',')[1], 'base64');
  await browser.close();
  return out;
}

async function design(body, files) {
  const r = must(await call('POST', '/api/designs', { sides: { front: { editor: { objects: [{ type: 'i-text', text: 'ebda3' }] } } }, ...body }), 'design ' + body.productId);
  for (const name of r.files) {
    const up = await fetch(`${B}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken, 'Content-Type': 'application/octet-stream' }, body: name.endsWith('.svg') ? SVG : name.includes('print') ? files.print : files.preview });
    if (up.status !== 204) throw new Error('file ' + name + ' ' + up.status + ' ' + (await up.text()).slice(0, 200));
  }
  must(await call('POST', `/api/designs/${r.id}/complete`, undefined, { 'x-upload-token': r.uploadToken }), 'design complete');
  return r.id;
}

async function order(T, designIds, wanted) {
  const approvals = {};
  for (const id of designIds) { const pr = must(await call('GET', `/api/designs/${id}/proof`), 'proof'); approvals[id] = { proofHash: pr.proofHash }; }
  // the customer of finish-data.js; a phone, an email and an address that belong to nobody (example.com, 0100 000 0000)
  const o = must(await call('POST', '/api/orders', { approvals, payWith: D.orders[wanted].paid, designIds,
    customer: { name: D.customer.name[1], phone: '01000000000', email: 'customer@example.com', governorate: 'cairo', city: 'مدينة نصر', address: '١٢ شارع النهضة' } }), 'order');
  if (String(o.number) !== 'POD-' + wanted) throw new Error('the order got the number ' + o.number + ', not POD-' + wanted + ': start from a fresh data folder (da-seed.sh)');
  const paid = must(await call('POST', `/api/admin/orders/${o.id}/payments`, { amount: o.total || (o.payment && o.payment.amount) }, T), 'paid in advance (' + D.orders[wanted].paid + ')');
  console.log('       ' + o.number + ' · ' + (paid.status || ''));
  return o;
}

/** Every item of the order approved in «المراجعة» if it stopped there, so it stands in «الإنتاج», not sent yet. */
async function approveAll(T, orderId) {
  const q = must(await call('GET', '/api/admin/review', undefined, T), 'review list');
  const items = (q.items || q.review || q || []).filter ? (q.items || q.review || q).filter((x) => x.orderId === orderId) : [];
  for (const it of items) must(await call('POST', `/api/admin/items/${it.id}/review`, { action: 'approve' }, T), 'approved in review: ' + it.id);
}

(async () => {
  if (phase === 'setup') {
    const T = await admin();
    must(await call('PUT', '/api/admin/pay-settings', { wallet: '01000000000', instapay: 'ebda3@instapay', holdHours: 24 }, T), 'payment details (made up)');
    // four made-up accounts, named after their roles (no person's name anywhere)
    const staff = [['ops', 'التشغيل', ['operations'], process.env.MOCK_OPS_PW], ['finance', 'الحسابات', ['finance'], process.env.MOCK_FIN_PW], ['warehouse', 'المخزن', ['warehouse'], process.env.MOCK_WH_PW]];
    for (const [username, name, roles, password] of staff) must(await call('POST', '/api/admin/staff', { name, username, roles, password }, T), 'account ' + username);
    const mg = must(await call('POST', '/api/admin/staff', { name: 'الإدارة', username: 'mgmt', roles: ['owner'] }, T), 'account mgmt');
    const tok = mg.setupLink.split(/[=#/]/).pop();
    must(await call('POST', '/api/admin/setup', { token: tok, password: process.env.MOCK_MGMT_PW }), 'mgmt chose its sign-in word');
    // the two makers of finish-data.js (printers and workshops, never "suppliers"); contacts that belong to nobody
    seed.houses = {};
    const contacts = { alnour: { email: 'alnour@example.com', whatsapp: '01000000001', prefer: 'whatsapp' }, alsalam: { email: 'alsalam@example.com', whatsapp: '01000000002', prefer: 'whatsapp' } };
    for (const id of Object.keys(D.makers)) seed.houses[id] = must(await call('POST', '/api/admin/houses', { name: D.makers[id].name[1], ...contacts[id] }, T), 'maker ' + D.makers[id].name[0]).id;
    // both make the two products (today's only kind for them: paper printing); the finish kinds are the mock's
    for (const productId of ['letterhead', 'folders']) must(await call('PUT', '/api/admin/product-printers/' + productId, { printers: Object.values(seed.houses).map((houseId) => ({ houseId, kinds: ['paper'] })) }, T), 'makers of ' + productId);
    // Al Nour's printing prices as today's list holds them (one piece = one pack): the samples of ux-spec-dashboard section 2
    const print1047 = D.orders[1047].items[0].work.find((w) => w.step === 'print').makerPrice;
    const make1042 = D.orders[1042].items[1].work.find((w) => w.step === 'cutfold').makerPrice;
    must(await call('PUT', `/api/admin/houses/${seed.houses.alnour}/prices`, { prices: [{ productId: 'letterhead', sizeId: '500', first: print1047, extra: 0 }, { productId: 'folders', sizeId: '250', first: make1042, extra: 0 }] }, T), 'Al Nour\'s printing prices (samples)');
    save();
  } else if (phase === '1042' || phase === '1047') {
    const T = await admin();
    const n = Number(phase);
    const pics = await pictures(n === 1042 ? [
      { as: 'lhPrint', design: 'letterhead', caseId: 'main', lang: 'ar', view: 'art', w: 1240, k: 1 },
      { as: 'lhPreview', design: 'letterhead', caseId: 'main', lang: 'ar', view: 'print', w: 300, scale: 2.5, k: 3, frame: { w: 400, h: 480 } },
      // the black folder: no ink, so its "print" picture is the black card with its finishes (what the proof showed her)
      // (the folder's page is 17.32 in wide: 2,598 px at the site's 150 DPI)
      { as: 'foPrint', design: 'folder', caseId: 'black', lang: 'ar', view: 'print', paper: 'black', w: 433, scale: 6, k: 6 },
      { as: 'foPreview', design: 'folder', caseId: 'black', lang: 'ar', view: 'print', paper: 'black', w: 420, scale: 2.5, k: 3, frame: { w: 480, h: 576 } }   // (5 : 6 as the letterhead's: the job card's desk picture crops to that)
    ] : [
      { as: 'lhPrint', design: 'letterhead', caseId: 'biggest', lang: 'ar', view: 'art', w: 1240, k: 1 },
      { as: 'lhPreview', design: 'letterhead', caseId: 'biggest', lang: 'ar', view: 'print', w: 300, scale: 2.5, k: 3, frame: { w: 400, h: 480 } }
    ]);
    const ids = [await design({ productId: 'letterhead', color: 'white', size: '500' }, { print: pics.lhPrint, preview: pics.lhPreview })];
    if (n === 1042) ids.push(await design({ productId: 'folders', color: 'matte', size: '250' }, { print: pics.foPrint, preview: pics.foPreview }));
    const o = await order(T, ids, n);
    await approveAll(T, o.id);
    seed.orders = seed.orders || {};
    seed.orders[n] = { id: o.id, number: o.number, designs: ids };
    save();
  } else {
    console.error('say which part: setup | 1042 | 1047');
    process.exit(1);
  }
})().catch((e) => { console.error(String(e.message || e)); process.exit(1); });
