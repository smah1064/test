// Lot D (fd-), #340: what the pictures after the editor stand on, made ONCE in the local copy of the shop (never the live site):
// real designs saved by today's real editor, real carts, and real local orders placed by today's real checkout (transfer in
// advance: the only way to pay) and marked paid through the local copy's own dashboard API. Made-up names only (the spec's
// «منى السيد» / "Mona El Sayed", a made-up number). The state (ids, the pages' own answers) goes to FD_SCRATCH/state.json,
// never into the repository. Run by fd-shoot.js when state.json is missing, or by hand:
//
//   NODE_PATH=/opt/node-tools/node_modules node docs/uiux/work/2026-12-05-finishes-letterheads-folders/mock/fd-setup.js
//
// Each design is ONE picture given to the editor through its own file input: the sample design in the preview look
// (FINISH_ART view 'still', drawn by the shared files). The real pages then carry it by themselves (thumbnails, proofs).
const L = require('./fd-lib.js');
const { fs, path } = L;

const WHO = { ar: 'منى السيد', en: 'Mona El Sayed' };
const SETS = [
  // key, language, the letterhead's case, what it is for
  { key: 'ar-cart', lang: 'ar', lh: 'main', order: false },   // f44, f46
  { key: 'ar-order', lang: 'ar', lh: 'main', order: true },   // f50, f52 (and the proof pages' base, f47, f48)
  { key: 'en-cart', lang: 'en', lh: 'biggest', order: false }, // f45
  { key: 'en-order', lang: 'en', lh: 'main', order: true },   // f51 (and f49's base)
  { key: 'en-big', lang: 'en', lh: 'biggest', order: true }   // f53
];

(async () => {
  if (!(await L.shopUp())) { console.log('The local copy at ' + L.SHOP + ' does not answer. Start it as lots-brief.md says.'); process.exit(1); }
  const word = fs.readFileSync(path.join(L.SCRATCH, 'admin-word.txt'), 'utf8').trim();
  const signIn = await fetch(L.SHOP + '/api/admin/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: word }) });
  const tok = (await signIn.json()).token;
  if (!tok) { console.log('Could not sign in to the local copy\'s dashboard (' + signIn.status + ').'); process.exit(1); }
  const admin = (method, url, body) => fetch(L.SHOP + url, { method, headers: { Authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  // where a transfer goes: the local copy needs it before any order can be placed (made-up details, this copy only)
  const pay = await admin('PUT', '/api/admin/pay-settings', { wallet: '01000000000', instapay: 'ebda3@instapay', holdHours: 24 });
  console.log('pay settings', pay.status);

  const browser = await L.chromium.launch();
  const state = L.state() || {};
  for (const set of SETS) {
    if (state[set.key]) { console.log(set.key + ': kept'); continue; }
    const ctx = await L.context(browser, { lang: set.lang, width: 360 });
    const page = await L.newPage(ctx);
    const got = {};
    page.on('response', async (r) => {
      const u = r.url();
      try {
        if (/\/api\/cart\/quote/.test(u) && r.request().postData() && /delivery/.test(r.request().postData())) got.quote = await r.json();
        const m = /\/api\/designs\/([0-9a-f-]+)\/proof/.exec(u);
        if (m && r.ok()) { got.proofs = got.proofs || {}; got.proofs[m[1]] = await r.json(); }
      } catch (e) { /* not JSON */ }
    });
    const designs = {};
    for (const [product, design, caseId, w, k] of [['letterhead', 'letterhead', set.lh, 620, 3], ['folders', 'folder', 'black', 880, 4]]) {
      const file = await L.artFile(browser, `${design}-${caseId}-${set.lang}-still`, { design, caseId, lang: set.lang, view: 'still', w, k });
      await L.openEditor(page, product, set.lang);
      await L.giveDesign(page, file);
      // the black folder's thumbnail is made with the black card's colour (the pocket under the front is the card's colour, as the editor
      // draws it): the editor makes the picture while it holds black, then goes back to the product's own colour and the saved design
      // keeps that colour; only the cart picture (front-preview.png) is the dark one.
      if (product === 'folders') {
        const dark = await page.evaluate(async (hex) => {
          const st = window.__editor.st, wait = (ms) => new Promise((r) => setTimeout(r, ms));
          if (!st.product.colors.some((c) => c.id === 'black')) st.product.colors.push({ id: 'black', name: { en: 'Black card', ar: 'كارت أسود' }, hex });
          const tap = async (id) => { const b = document.querySelector('#swatches [data-color="' + id + '"]'); b.classList.remove('gloss-off'); b.click(); await wait(900); };
          const first = st.colorId, other = st.product.colors.find((c) => c.id !== first && c.id !== 'black').id;
          await tap(other); await tap(first); await tap('black');
          const blob = await window.__editor.exportPreview();
          const url = await new Promise((done) => { const r = new FileReader(); r.onload = () => done(r.result); r.readAsDataURL(blob); });
          await tap(first);
          return url;
        }, '#1d1d1d');
        const buf = Buffer.from(dark.split(',')[1], 'base64');
        await page.route('**/api/designs/*/files/front-preview.png', (r) => r.continue({ postData: buf }));
      }
      await page.click('#add-to-cart');
      await page.waitForTimeout(2500);
      // warnings only (a picture's resolution): today's "please check" dialog, accepted
      const add = await page.$('#check-ask:not([hidden]) #check-ask-add, #check-ask:not([hidden]) [data-check-add]');
      if (add) await add.click();
      else await page.evaluate(() => { const d = document.querySelector('#check-ask:not([hidden])'); if (d) { const b = [...d.querySelectorAll('button')].find((x) => /برضه|anyway/i.test(x.textContent)); if (b) b.click(); } });
      await page.screenshot({ path: path.join(L.SCRATCH, 'dbg-' + product + '.png') });
      await page.waitForURL(/\/cart/, { timeout: 30000 });
      await page.waitForTimeout(1500);
      const cart = await page.evaluate(() => JSON.parse(localStorage.getItem('pod-cart-v2') || '[]'));
      designs[product] = cart.find((it) => it.productId === product).designId;
    }
    await page.goto(L.SHOP + '/cart', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2500);
    const entry = { lang: set.lang, lh: set.lh, designs };
    if (!set.order) {
      await ctx.storageState({ path: path.join(L.SCRATCH, 'jar-' + set.key + '.json') });
      entry.jar = 'jar-' + set.key + '.json';
    } else {
      await page.fill('#name', WHO[set.lang]);
      await page.fill('#phone', '01000000000');
      await page.fill('#city', set.lang === 'ar' ? 'المعادي' : 'Maadi');
      await page.fill('#address', set.lang === 'ar' ? 'شارع ٩، عمارة ١٢' : '12, Road 9');
      await page.selectOption('#governorate', { index: 1 });
      await page.waitForTimeout(1200);
      // every item's proof is approved first (today's ticks), then the order's own tick
      await page.evaluate(() => { document.querySelectorAll('.cart-item input[type="checkbox"][data-proof-ok], .proof-ok input[type="checkbox"]').forEach((b) => { if (!b.checked) b.click(); }); });
      await page.waitForTimeout(600);
      const tick = await page.$('#proof-ok-box');
      if (tick && !(await tick.isChecked())) await tick.check().catch(() => {});
      await page.waitForTimeout(500);
      await page.click('#place-order');
      try { await page.waitForURL(/order\?id=/, { timeout: 25000 }); } catch (e) {
        await page.screenshot({ path: path.join(L.SCRATCH, 'setup-fail-' + set.key + '.png'), fullPage: true });
        console.log(set.key + ': the order was not placed; see setup-fail-' + set.key + '.png', page.errors);
        await ctx.close();
        continue;
      }
      const u = new URL(page.url());
      entry.order = { id: u.searchParams.get('id'), k: u.searchParams.get('k') };
      await ctx.storageState({ path: path.join(L.SCRATCH, 'jar-' + set.key + '.json') });
      entry.jar = 'jar-' + set.key + '.json';
      // paid by transfer: the amount that arrived is typed in the local copy's dashboard (its own route), the whole total
      const o = await (await fetch(L.SHOP + '/api/orders/' + entry.order.id, { headers: { 'x-order-key': entry.order.k } })).json().catch(() => null);
      const total = got.quote && got.quote.total;
      const paid = await admin('POST', '/api/admin/orders/' + entry.order.id + '/payments', { amount: (o && o.total) || total });
      console.log(set.key + ': payment recorded', paid.status, (o && o.total) || total);
    }
    entry.quote = got.quote || null;
    entry.proofs = got.proofs || {};
    state[set.key] = entry;
    fs.writeFileSync(path.join(L.SCRATCH, 'state.json'), JSON.stringify(state, null, 1));
    console.log(set.key, JSON.stringify(entry.designs), entry.order ? 'order ' + entry.order.id : 'cart');
    await ctx.close();
  }
  state.adminRoutes = 'see fd-after.js';
  fs.writeFileSync(path.join(L.SCRATCH, 'state.json'), JSON.stringify(state, null, 1));
  await browser.close();
})();
