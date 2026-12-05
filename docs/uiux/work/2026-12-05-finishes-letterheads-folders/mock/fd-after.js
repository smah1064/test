// Lot D (fd-), #340: after the editor: the cart (f44, f45, f46), the proof (f47, f48, f49), the order page (f50, f51) and the
// invoice (f52, f53), on TODAY'S REAL PAGES of the local copy.
//
// What is today's (untouched): every page, its head, its cards, the item's picture (the real thumbnail of the design the real
//   editor saved), the quantity box, the buttons, the proof's two pictures, checks and decision card, the payment box, the
//   tracking, the invoice's head, table, totals and foot.
// What is the mock's (nothing saved):
//   - the SAMPLE NUMBERS: the local copy sells 100 sheets and one folder today, so the pages' own answers are changed on the way
//     to the page (the cart's stored items and its quote, the order's answer, the proof's answer) to the shared file's samples:
//     1,000 and 5,000 sheets, 1,000 folders, the black card, the prices, the order's number. The pages then draw them themselves.
//   - the finishes: the block under an item (FINISH_PARTS.lines), the proof's row «التشطيبات», its three views drawn by the
//     shared files (FINISH_ART), the filter chips, the second tick's words, black.proof.note, and the invoice's sub-rows.
const L = require('./fd-lib.js');
const { path } = L;
require('./finish-data.js');
const D = globalThis.FINISH_DATA;

// the lot's own parts on these pages (what the checks measure)
const OWN = '.finish-lines, .finish-line, .fl-head, .fl-name, .fl-price, .finish-more, .fd-spec-wide dt, .fd-pv-chips .chip, .fd-pv-chips .chip span, .fd-proof-note, ' +
  '.gloss-proof-title, .gloss-proof-note, label.gloss-tick, label.gloss-tick span, #form-err, tr.inv-sub td, tr.inv-sub .qty-sub-item span';

// ---------- the samples (the shared file's, never typed here) ----------
/** Where an item's numbers are in the shared file: the letterhead's main case and the black folder are order 1042's, the
 * biggest letterhead is order 1047's. */
const WHERE = { 'letterhead-main': [1042, 'A'], 'letterhead-biggest': [1047, 'A'], 'folders-black': [1042, 'B'] };
function sampleOf(productId, lhCase) {
  const [orderNo, key] = WHERE[productId === 'letterhead' ? 'letterhead-' + lhCase : 'folders-black'];
  const it = D.orders[orderNo].items.find((x) => x.key === key);
  const design = D[it.design], paper = D.papers[it.paper];
  return {
    orderNo, key, qty: it.qty, total: it.total, base: it.pack + (it.paperPrice || 0), black: paper.draw === 'black', hex: paper.hex, paperId: it.paper,
    paperName: { en: paper.name[0], ar: paper.name[1] },
    pack: { en: D.num(it.qty, 'en') + ' ' + design.unit[0], ar: D.num(it.qty, 'ar') + ' ' + design.unit[1] },
    design: it.design, caseId: it.case, lines: it.lines
  };
}
/** A set of the scratch state as the pages need it. o: { key (state.json's), only: ['letterhead'] to leave the folder out, number }. */
function setOf(o) {
  const st = (L.state() || {})[o.key];
  if (!st) throw new Error('no "' + o.key + '" in state.json: run fd-setup.js');
  const order = (o.only || ['letterhead', 'folders']);
  const items = {}, byDesign = {};
  order.forEach((pid) => { items[pid] = sampleOf(pid, st.lh); byDesign[st.designs[pid]] = Object.assign({ productId: pid }, items[pid]); });
  const sum = order.reduce((n, pid) => n + items[pid].total, 0);
  return { st, lang: st.lang, order, items, byDesign, sum, number: o.number, jar: path.join(L.SCRATCH, st.jar) };
}

// ---------- the pages' own answers, with the sample numbers ----------
/** The cart: its stored items (before the page reads them) and the shop's quote. */
async function cartSamples(ctx, page, S) {
  await ctx.addInitScript((S) => {
    try {
      const c = JSON.parse(localStorage.getItem('pod-cart-v2') || '[]');
      const out = [];
      S.order.forEach((pid) => { const it = c.find((x) => x.productId === pid); if (!it) return; const s = S.items[pid]; it.price = s.total; it.colorName = s.paperName; it.sizeLabel = s.pack; out.push(it); });
      localStorage.setItem('pod-cart-v2', JSON.stringify(out));
    } catch (e) { /* the page shows an empty cart */ }
  }, { order: S.order, items: S.items });
  await page.route('**/api/cart/quote', async (route) => {
    const r = await route.fetch();
    const j = await r.json();
    j.items = (j.items || []).filter((i) => S.byDesign[i.designId]);
    j.items.forEach((i) => { const s = S.byDesign[i.designId]; i.price = s.total; if (i.count) i.count.n = s.qty; });
    const sum = j.items.reduce((n, i) => n + i.price, 0);
    j.subtotal = sum;
    j.shipping = 0; // over the free-shipping line, as the shop's own rule gives today
    j.total = sum + ((j.delivery && j.delivery.fee) || 0);
    await route.fulfill({ response: r, json: j });
  });
}
/** The order's answer (the order page and the invoice read the same one). */
async function orderSamples(page, S) {
  await page.route('**/api/orders/' + S.st.order.id + '*', async (route) => {
    if (route.request().method() !== 'GET') return route.continue();
    const r = await route.fetch();
    const j = await r.json();
    if (!j || !Array.isArray(j.items)) return route.fulfill({ response: r });
    j.number = 'POD-' + S.number;
    if (j.invoice) j.invoice.number = 'INV-POD-' + S.number;
    j.items = j.items.filter((i) => S.items[i.productId]).sort((a, b) => S.order.indexOf(a.productId) - S.order.indexOf(b.productId));
    j.items.forEach((i) => {
      const s = S.items[i.productId];
      i.color = Object.assign({}, i.color, { id: s.paperId, name: s.paperName, hex: s.hex });
      i.size = Object.assign({}, i.size, { label: s.pack, copies: s.qty });
      i.price = s.total; i.unitPrice = s.total;
    });
    j.subtotal = S.sum; j.shipping = 0; j.total = S.sum;
    if (j.payment) Object.assign(j.payment, { amount: S.sum, received: S.sum, left: 0, extra: 0 });
    await route.fulfill({ response: r, json: j });
  });
}
/** The proof's answer for /proof (the page's own route answers only a real token): the design's real proof, with the samples. */
const DOT = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
async function proofSamples(page, S, pid, position) {
  const s = S.items[pid];
  const proof = JSON.parse(JSON.stringify(S.st.proofs[S.st.designs[pid]]));
  proof.color = Object.assign({}, proof.color, { id: s.paperId, name: s.paperName, hex: s.hex });
  proof.size = Object.assign({}, proof.size, { label: s.pack });
  // today's page draws its group of three views, its two rows and its second tick for a proof that carries these
  proof.gloss = { choice: { name: { en: '-', ar: '-' } }, lamination: pid === 'folders' };
  proof.sides[0].gloss = { maskUrl: DOT };
  await page.route('**/api/proofs/**', (route) => (route.request().method() === 'POST'
    ? route.fulfill({ json: { ok: true, status: 'approved' } })
    : route.fulfill({ json: { proof, order: { id: S.st.order.id, number: 'POD-' + S.number }, item: { position, productName: proof.product.name }, status: 'awaiting_approval', note: null } })));
}

// ---------- what the mock puts on the pages ----------
/** The finishes block under each item's meta line (cart: with prices; order page: names only). */
const blocks = (page, S, o) => page.evaluate(([S, o]) => {
  const F = window.FD;
  const found = [];
  document.querySelectorAll(o.items).forEach((e) => {
    const id = Object.keys(S.byDesign).find((d) => (e.dataset.entryFor || '') === d || e.querySelector('img[src*="' + d + '"]'));
    if (!id || e.querySelector('.finish-lines')) return;
    const s = S.byDesign[id];
    const it = F.item(s.orderNo, s.key);
    const meta = e.querySelector('.meta');
    const before = meta.textContent.replace(/\s+/g, ' ').trim();
    // the black card: nothing is printed on it, so the line says the paper and the pack only
    if (it.black) meta.textContent = it.meta;
    // (and its proof line in the cart takes the site's own "made" wording, as the proof's head does: «جاهز للتنفيذ»)
    const st = it.black && e.querySelector('.proof-line-st');
    if (st && st.textContent.indexOf(window.POD.t('proof.st.pass')) >= 0) st.textContent = st.textContent.replace(window.POD.t('proof.st.pass'), window.POD.tMade('proof.st.pass', null, true));
    meta.after(F.block({ lines: it.lines, fold: true, prices: o.prices }));
    found.push({ product: s.productId, metaToday: before, metaShown: meta.textContent.replace(/\s+/g, ' ').trim(), starts: before.indexOf(it.meta) === 0, lines: it.lines.length });
  });
  return found;
}, [{ byDesign: S.byDesign }, o]);

async function openPage(browser, S, o) {
  const ctx = await L.context(browser, { lang: S.lang, width: o.width, height: o.height, state: S.jar });
  const page = await L.newPage(ctx);
  return { ctx, page };
}
/** A plain shot of the screen made tall enough to hold everything down to `sel`'s end (a sticky bar stays at the foot). */
async function tallShot(page, name, sel, width, extra) {
  const end = await page.evaluate((sel) => { const e = document.querySelector(sel); return e ? e.getBoundingClientRect().bottom + window.scrollY : document.documentElement.scrollHeight; }, sel);
  await page.setViewportSize({ width, height: Math.ceil(end + (extra || 0)) });
  await page.waitForTimeout(400);
  await L.shot(page, name);
}
const tops = (total) => { const out = []; for (let y = 0; y < total; y += 780) out.push(y); return out; };

// ---------- the cart ----------
async function cart(browser, o) {
  const S = setOf(o);
  const { ctx, page } = await openPage(browser, S, o);
  await cartSamples(ctx, page, S);
  await page.goto(L.SHOP + '/cart', { waitUntil: 'networkidle' });
  await page.waitForSelector('.cart-entry', { timeout: 20000 });
  await page.waitForTimeout(2500);
  await L.inject(page);
  const found = await blocks(page, S, { items: '.cart-entry', prices: true });
  await page.waitForTimeout(300);
  return { S, ctx, page, found };
}
function sayBlocks(found, S) {
  L.say(found.length === S.order.length, 'every item has its finishes block (' + found.map((f) => f.product + ': ' + f.lines + ' lines').join(', ') + ')');
  found.forEach((f) => L.say(f.starts, f.product + ': today\'s meta line starts with the paper and the pack («' + f.metaToday + '»)' + (f.metaShown !== f.metaToday ? '; shown: «' + f.metaShown + '»' : '')));
}
/** The fold: three lines and the button; open: all lines, the button's word changes, nothing above it moves. */
async function foldCheck(page, scope) {
  const r = await page.evaluate((scope) => {
    const b = [...document.querySelectorAll(scope + ' .finish-lines')].find((x) => x.querySelector('.finish-more'));
    if (!b) return null;
    const vis = () => [...b.querySelectorAll('.finish-line')].filter((l) => l.getBoundingClientRect().height > 0).length;
    const btn = b.querySelector('.finish-more');
    const top = () => b.querySelector('.fl-head').getBoundingClientRect().top + window.scrollY;
    const head = top();
    const closed = { n: vis(), word: btn.textContent, exp: btn.getAttribute('aria-expanded'), h: Math.round(btn.getBoundingClientRect().height) };
    btn.focus(); btn.click();
    const open = { n: vis(), word: btn.textContent, exp: btn.getAttribute('aria-expanded'), focus: document.activeElement === btn, moved: Math.abs(top() - head) };
    return { closed, open, all: b.querySelectorAll('.finish-line').length };
  }, scope);
  if (!r) { L.say(false, 'no folded block found'); return; }
  L.say(r.closed.n === 3 && r.closed.exp === 'false' && r.closed.h >= 44, 'folded: 3 lines and the button «' + r.closed.word + '» (' + r.closed.h + ' px, aria-expanded ' + r.closed.exp + ')');
  L.say(r.open.n === r.all && r.open.exp === 'true' && r.open.focus && r.open.moved < 1, 'open: all ' + r.all + ' lines, the button reads «' + r.open.word + '», focus stays on it, nothing above it moved');
}

// ---------- the proof ----------
async function proof(browser, o) {
  const S = setOf(o);
  const { ctx, page } = await openPage(browser, S, o);
  const pid = o.product;
  await proofSamples(page, S, pid, S.order.indexOf(pid) + 1);
  await page.goto(L.SHOP + '/proof?t=fd-sample-proof-0000000000', { waitUntil: 'networkidle' });
  await page.waitForSelector('.gloss-proof canvas', { timeout: 20000 });
  await page.waitForTimeout(1200);
  // what she does on the page comes first (after a refusal the page draws itself again), the mock's parts after it
  const did = o.first ? await o.first(page) : null;
  await L.inject(page);
  const res = await page.evaluate(([s, o]) => {
    const F = window.FD, P = window.FINISH_PARTS, D = window.FINISH_DATA;
    const it = F.item(s.orderNo, s.key);
    const passes = F.passesOf(s.design, s.caseId);
    const out = {};
    // 1. the summary: the row «التشطيبات» across the full width, every finish, never folded (the page's own lamination row stays)
    const dl = document.querySelector('dl.proof-spec');
    const row = [...dl.children].find((d) => d.querySelector('dd') && d.querySelector('dd').textContent.trim() === '-');
    out.rowFound = !!row;
    const wide = F.el('<div class="fd-spec-wide"><dt>' + F.esc(F.t('finish.words')) + '</dt><dd>' + P.lines({ lang: F.lang, lines: it.lines, prices: false }) + '</dd></div>');
    if (row) row.replaceWith(wide); else dl.appendChild(wide);
    out.lam = [...dl.children].some((d) => d.textContent.indexOf(window.POD.t('gloss.proof.lamValue')) >= 0);
    // 2. the black card: its note under the summary; the status head in the "made" wording the site already has
    if (it.black) {
      document.querySelector('.proof-top').after(F.el('<p class="fd-proof-note">' + F.esc(F.t('black.proof.note')) + '</p>'));
      const head = document.querySelector('.pf-box .pf-head');
      out.headToday = head.textContent;
      head.textContent = window.POD.tMade('proof.st.pass', null, true);
      out.head = head.textContent;
    }
    // 3. the letterhead's print file: the print alone (the finishes are not ink; they are in the three views under it).
    //    The black folder has no print: its two pictures are left as the page drew them (the folder with its foils).
    if (!it.black) { const img = document.querySelector('.proof-art img'); if (img) img.src = F.picture({ design: s.design, caseId: s.caseId, view: 'art', w: 420, marks: false }).toDataURL('image/png'); }
    // 4. the group of three views: its title, the captions, the chips, the pictures drawn by the shared files, the guide line
    const g = document.querySelector('.gloss-proof');
    g.setAttribute('aria-label', F.t('finish.proof.title'));
    g.querySelector('.gloss-proof-title').textContent = F.t('finish.proof.title');
    const caps = { art: F.t('gloss.view.art'), only: F.t('finish.view.only'), over: F.t('finish.view.over') };
    const chips = F.el('<div class="chips fd-pv-chips" role="group" aria-label="' + F.esc(F.t('finish.pv.tab')) + '"></div>');
    chips.appendChild(F.el('<button type="button" class="chip' + (o.chosen ? '' : ' active') + '" aria-pressed="' + !o.chosen + '">' + F.esc(F.t('finish.view.all')) + '</button>'));
    passes.forEach((p) => chips.appendChild(F.el('<button type="button" class="chip' + (o.chosen === p ? ' active' : '') + '" aria-pressed="' + (o.chosen === p) + '" data-pass-chip="' + p + '">' + P.mark(p) + '<span>' + F.esc(F.chipName(p)) + '</span></button>')));
    g.querySelector('.gloss-views').before(chips);
    out.views = [];
    g.querySelectorAll('.gloss-view').forEach((v) => {
      const old = v.querySelector('canvas');
      const view = old.dataset.gpView;
      v.querySelector('.proof-cap').textContent = caps[view];
      const box = v.querySelector('.gloss-box');
      const w = Math.max(40, Math.floor(Math.min(box.clientWidth - 12, (box.clientHeight - 12) * (old.width / old.height))));
      // "Artwork": the print alone; on the black card (no print) the card with its foils. "Finishes only": the shapes on white.
      // "Finishes over the artwork": the Print layer's picture, every finish in its look.
      let cv;
      if (view === 'art') cv = it.black ? F.picture({ design: s.design, caseId: s.caseId, view: 'print', w, foilsOnly: true, marks: false }) : F.picture({ design: s.design, caseId: s.caseId, view: 'art', w, marks: false });
      else if (view === 'only') cv = F.picture({ design: s.design, caseId: s.caseId, view: 'only', w, paper: 'white', only: o.chosen || undefined });
      else cv = F.picture({ design: s.design, caseId: s.caseId, view: 'print', w, only: o.chosen || undefined });
      cv.setAttribute('role', 'img');
      cv.setAttribute('aria-label', caps[view]);
      old.replaceWith(cv);
      out.views.push({ view, w, boxW: box.clientWidth });
    });
    g.querySelector('.gloss-proof-note').textContent = F.t('finish.pv.note');
    // 5. the second tick's words
    document.querySelector('label.gloss-tick span').textContent = F.t('finish.proof.ok');
    return out;
  }, [S.items[pid], { chosen: o.chosen || null }]);
  L.out(o.name);
  L.say(res.rowFound, 'the summary\'s finishes row takes the place of today\'s gloss row');
  if (pid === 'folders') { L.say(res.lam, 'the lamination row («السلوفان: مط (داخل في السعر)») is the page\'s own'); L.say(/تنفيذ|make/i.test(res.head || ''), 'the status head reads «' + res.head + '» (today: «' + res.headToday + '»)'); }
  return { S, ctx, page, did };
}
async function proofShots(page, o, lang) {
  await page.waitForTimeout(500);
  await L.check(page, o.name, { lang, sel: OWN });
  await L.words(page);
  const n = await page.evaluate(() => document.querySelectorAll('dl.proof-spec .finish-line').length);
  const hidden = await page.evaluate(() => [...document.querySelectorAll('dl.proof-spec .finish-line')].filter((l) => l.getBoundingClientRect().height === 0).length + document.querySelectorAll('dl.proof-spec .finish-more').length);
  L.say(n > 0 && hidden === 0, 'the proof lists every finish (' + n + '), none folded');
  const cap = await page.evaluate(() => getComputedStyle(document.querySelector('.gloss-proof .proof-cap')).fontSize);
  L.out('       today\'s captions over the pictures (.proof-cap, the site\'s own, carrying the three views\' names) are ' + cap + ': not this lot\'s part, so not counted above');
  await L.shot(page, o.name, { fullPage: true });
}

// ---------- the order page ----------
async function orderPage(browser, o) {
  const S = setOf(o);
  const { ctx, page } = await openPage(browser, S, o);
  await orderSamples(page, S);
  await page.goto(L.SHOP + '/order?id=' + S.st.order.id + '&k=' + S.st.order.k, { waitUntil: 'networkidle' });
  await page.waitForSelector('.order-items .cart-item', { timeout: 20000 });
  await page.waitForTimeout(1500);
  await L.inject(page);
  const found = await blocks(page, S, { items: '.order-items .cart-item', prices: false });
  return { S, ctx, page, found };
}

// ---------- the invoice ----------
async function invoice(browser, o) {
  const S = setOf(o);
  const { ctx, page } = await openPage(browser, S, o);
  await orderSamples(page, S);
  await page.goto(L.SHOP + '/invoice?id=' + S.st.order.id + '&k=' + S.st.order.k, { waitUntil: 'networkidle' });
  await page.waitForSelector('.inv-table tbody tr', { timeout: 20000 });
  await page.waitForTimeout(1200);
  await L.inject(page);
  const res = await page.evaluate((S) => {
    const F = window.FD, P = window.FINISH_PARTS, D = window.FINISH_DATA, POD = window.POD;
    const money = (n) => POD.money(n);
    const rows = [...document.querySelectorAll('.inv-table tbody > tr')];
    const out = [];
    S.order.forEach((pid, i) => {
      const s = S.items[pid];
      const it = F.item(s.orderNo, s.key);
      const tr = rows[i];
      const cells = tr.querySelectorAll('td');
      // the head row: the product and the item's total in bold; the paper and the pack move to the first sub-row
      tr.classList.add('qty-has-sub');
      const desc = tr.querySelector('.desc');
      const today = desc ? desc.textContent.trim() : '';
      if (desc) { const rest = today.indexOf(it.meta) === 0 ? today.slice(it.meta.length).replace(/^[\s،,·]+/, '') : today; if (it.black || !rest) desc.remove(); else desc.textContent = rest; }
      cells[3].textContent = '';
      cells[4].innerHTML = '<strong>' + cells[4].innerHTML + '</strong>';
      const sub = (label, qty, unit, amount, last) => '<tr class="inv-sub' + (last ? ' last' : '') + '"><td class="n"></td><td><div class="qty-sub-item">' + label + '</div></td><td class="num opt">' + qty + '</td><td class="num opt">' + unit + '</td><td class="num">' + amount + '</td></tr>';
      let html = sub('<span>' + F.esc(it.meta) + '</span>', F.esc(cells[2].textContent), money(it.base), money(it.base), false);
      it.lines.forEach((l, k) => { html += sub('<span class="fd-inv-finish">' + P.mark(l.pass) + '<span>' + F.esc(D.passName(l.pass, F.lang)) + '</span></span>', '', '', money(l.price), k === it.lines.length - 1); });
      tr.insertAdjacentHTML('afterend', html);
      out.push({ product: pid, descToday: today, sum: it.base + it.lines.reduce((n, l) => n + l.price, 0), total: it.total, finishes: it.lines.length });
    });
    return out;
  }, { order: S.order, items: S.items });
  L.out(o.name);
  res.forEach((r) => L.say(r.sum === r.total, r.product + ': the sub-rows add up to the head row (' + r.sum + ' = ' + r.total + '), ' + r.finishes + ' finishes each on its own line; today\'s line was «' + r.descToday + '»'));
  return { S, ctx, page };
}
/** At 360 the name and the amount stay on one line each; the name wraps under itself, never under the amount. */
async function invoiceLines(page) {
  const bad = await page.evaluate(() => [...document.querySelectorAll('tr.inv-sub')].filter((tr) => {
    const name = tr.querySelector('.qty-sub-item').getBoundingClientRect(), amount = tr.querySelector('td.num:last-child');
    const a = amount.getBoundingClientRect();
    const range = document.createRange(); range.selectNodeContents(amount);
    const oneLine = range.getBoundingClientRect().height < 28;
    const apart = document.documentElement.dir === 'rtl' ? a.right <= name.left + 1 : a.left >= name.right - 1;
    return !oneLine || !apart;
  }).map((tr) => tr.textContent.replace(/\s+/g, ' ').trim().slice(0, 40)));
  L.say(bad.length === 0, 'every sub-row: the amount on one line, beside the name, never under it' + (bad.length ? ': ' + bad.join(' | ') : ''));
}

exports.frames = {
  // f44: Cart: the letterhead with four finishes, the block with marks: closed (three + «وواحد كمان») and open (with prices)
  async f44(browser) {
    const { S, ctx, page, found } = await cart(browser, { key: 'ar-cart', only: ['letterhead'], width: 360 });
    await L.check(page, 'f44-ar-360-1-closed', { lang: 'ar', sel: OWN, root: '#items' });
    await L.words(page);
    sayBlocks(found, S);
    await L.shot(page, 'f44-ar-360-1-closed');
    await foldCheck(page, '.cart-entry');
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await page.waitForTimeout(200);
    await L.check(page, 'f44-ar-360-2-open', { lang: 'ar', sel: OWN, root: '#items' });
    await L.shot(page, 'f44-ar-360-2-open');
    await ctx.close();
  },
  // f45: Cart, English, the biggest case (five finishes on 5,000 sheets) and the black folder under it
  async f45(browser) {
    const { S, ctx, page, found } = await cart(browser, { key: 'en-cart', width: 360 });
    await L.check(page, 'f45-en-360', { lang: 'en', sel: OWN, root: '#items' });
    await L.words(page);
    sayBlocks(found, S);
    await tallShot(page, 'f45-en-360', '#items', 360, 96);
    await foldCheck(page, '.cart-entry');
    await ctx.close();
  },
  // f46: Cart, Arabic, computer, both items
  async f46(browser) {
    const { S, ctx, page, found } = await cart(browser, { key: 'ar-cart', width: 1366, height: 900 });
    await L.check(page, 'f46-ar-1366', { lang: 'ar', sel: OWN, root: '#items' });
    await L.words(page);
    sayBlocks(found, S);
    await tallShot(page, 'f46-ar-1366', '#items', 1366, 60);
    await foldCheck(page, '.cart-entry');
    await ctx.close();
  },
  // f47: Proof, letterhead: the summary with all four finishes, the three views with the chips, the two ticks
  async f47(browser) {
    const o = { name: 'f47-ar-360', key: 'ar-order', number: 1042, product: 'letterhead', width: 360 };
    o.first = (page) => page.evaluate(() => { document.getElementById('ok').click(); document.getElementById('ok2').click(); });
    const { ctx, page } = await proof(browser, o);
    await proofShots(page, o, 'ar');
    await L.crops(page, 'f47-ar-360', tops(await page.evaluate(() => document.documentElement.scrollHeight)), 360);
    await ctx.close();
  },
  // f48: Proof, black folder: the paper row, black.proof.note, the views
  async f48(browser) {
    const o = { name: 'f48-ar-360', key: 'ar-order', number: 1042, product: 'folders', width: 360 };
    const { ctx, page } = await proof(browser, o);
    await proofShots(page, o, 'ar');
    await L.crops(page, 'f48-ar-360', tops(await page.evaluate(() => document.documentElement.scrollHeight)), 360);
    await ctx.close();
  },
  // f49: Proof, letterhead, English, computer; the second tick left empty (finish.proof.needOk, focus on the box)
  async f49(browser) {
    const o = { name: 'f49-en-1366', key: 'en-order', number: 1042, product: 'letterhead', width: 1366, height: 900 };
    // she ticks the first box and presses the page's own button: the page refuses and puts the focus on the second box
    o.first = async (page) => {
      await page.evaluate(() => document.getElementById('ok').click());
      await page.click('[data-act="approve"]');
      await page.waitForTimeout(500);
      return page.evaluate(() => ({ today: document.getElementById('form-err').textContent, focus: document.activeElement && document.activeElement.id }));
    };
    const { ctx, page, did: r } = await proof(browser, o);
    await page.evaluate(() => { document.getElementById('form-err').textContent = window.FD.t('finish.proof.needOk'); });
    await proofShots(page, o, 'en');
    L.say(!!r.today && r.focus === 'ok2', 'the second tick left empty: the page\'s own refusal («' + r.today + '») with the focus on the second box; its words here are finish.proof.needOk');
    // crops: the summary, the three views, the decision card
    let i = 1;
    for (const sel of ['.proof-top', '.gloss-proof', '.proof-card:last-of-type']) {
      const c = await page.evaluate((sel) => { const e = document.querySelector(sel); const b = e.getBoundingClientRect(); return { x: Math.max(0, Math.floor(b.left) - 12), y: Math.max(0, Math.floor(b.top + window.scrollY) - 12), width: Math.ceil(b.width) + 24, height: Math.min(780, Math.ceil(b.height) + 24) }; }, sel);
      await L.shot(page, 'f49-en-1366-' + i++, { clip: c });
    }
    await ctx.close();
  },
  // f50: Order page: both items with their blocks (mark + name), folded past three; and one open
  async f50(browser) {
    const { S, ctx, page, found } = await orderPage(browser, { key: 'ar-order', number: 1042, width: 360 });
    await L.check(page, 'f50-ar-360-1-closed', { lang: 'ar', sel: OWN, root: '.order-items' });
    await L.words(page);
    sayBlocks(found, S);
    await L.shot(page, 'f50-ar-360-1-closed', { fullPage: true });
    const clip = () => page.evaluate(() => { const b = document.querySelector('.order-items').getBoundingClientRect(); return { x: 0, y: Math.max(0, Math.floor(b.top + window.scrollY) - 12), width: 360, height: Math.ceil(b.height) + 24 }; });
    await L.shot(page, 'f50-ar-360-2-items-closed', { clip: await clip() });
    await foldCheck(page, '.order-items');
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await L.check(page, 'f50-ar-360-3-items-open', { lang: 'ar', sel: OWN, root: '.order-items' });
    await L.shot(page, 'f50-ar-360-3-items-open', { clip: await clip() });
    await ctx.close();
  },
  // f51: Order page, English, computer, both items
  async f51(browser) {
    const { S, ctx, page, found } = await orderPage(browser, { key: 'en-order', number: 1042, width: 1366, height: 900 });
    await L.check(page, 'f51-en-1366', { lang: 'en', sel: OWN, root: '.order-items' });
    await L.words(page);
    sayBlocks(found, S);
    await L.shot(page, 'f51-en-1366', { fullPage: true });
    await foldCheck(page, '.order-items');
    await ctx.close();
  },
  // f52: Invoice: the head row and the sub-rows for both items; every finish its own line, none folded
  async f52(browser) {
    const o = { name: 'f52-ar-360', key: 'ar-order', number: 1042, width: 360 };
    const { ctx, page } = await invoice(browser, o);
    await L.check(page, o.name, { lang: 'ar', sel: OWN });
    await L.words(page);
    await invoiceLines(page);
    await L.shot(page, o.name, { fullPage: true });
    await L.crops(page, o.name, tops(await page.evaluate(() => document.documentElement.scrollHeight)), 360);
    await ctx.close();
  },
  // f53: Invoice, English, computer: the letterhead as the biggest case (all five finishes) and the black folder
  async f53(browser) {
    const o = { name: 'f53-en-1366', key: 'en-big', number: 1051, width: 1366, height: 900 };
    const { ctx, page } = await invoice(browser, o);
    await L.check(page, o.name, { lang: 'en', sel: OWN });
    await L.words(page);
    await invoiceLines(page);
    await L.shot(page, o.name, { fullPage: true });
    const c = await page.evaluate(() => { const b = document.querySelector('.inv-table').getBoundingClientRect(); return { x: Math.max(0, Math.floor(b.left) - 12), y: Math.max(0, Math.floor(b.top + window.scrollY) - 12), width: Math.ceil(b.width) + 24, height: Math.min(780, Math.ceil(b.height) + 24) }; });
    await L.shot(page, 'f53-en-1366-1', { clip: c });
    await ctx.close();
  }
};
