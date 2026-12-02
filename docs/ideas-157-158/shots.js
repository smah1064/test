'use strict';

/*
 * Mock-up pictures for two approved ideas (owner, 1 Dec 2026), drawn on the REAL pages before any code is written:
 *   #158 «مين يطبع كل منتج» folded by group, the products that need a printer / workshop first (dashboard).
 *   #157 "same price, more copies": a tip under the − / + when a bigger count costs the same (cart and editor).
 * A real server is started (throwaway data), the real screen opened in Playwright, the DOM changed with
 * page.evaluate to show the new design, then screenshotted. Nothing in public/ or src/ is changed.
 *
 * Run (through the browser lock):
 *   flock -w 3600 <scratchpad>/browser.lock node docs/ideas-157-158/shots.js
 */
const path = require('path');
const sharp = require('sharp');
const { startServer, loadPlaywright, goTab } = require('../../test/e2e/helpers');

const OUT = __dirname;
const out = (name) => path.join(OUT, `${name}.png`);
const facts = {};

// ---------------------------------------------------------------- #158: the dashboard

/** Printers / workshops on most products of some groups, part of others, none on the rest. */
async function seedPrinters(srv, token) {
  const call = (u, method, body) => fetch(srv.base + u, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
    .then(async (r) => { if (!r.ok) throw new Error(`${method} ${u}: ${r.status} ${await r.text()}`); return r.json(); });
  const nour = await call('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01001112223' });
  const amal = await call('/api/admin/houses', 'POST', { name: 'ورشة تطريز الأمل', whatsapp: '01005556667' });
  const laser = await call('/api/admin/houses', 'POST', { name: 'ورشة ليزر المعادي', whatsapp: '01009998887' });
  const d = await call('/api/admin/houses', 'GET');
  const of = (cat) => d.products.filter((p) => p.category === cat).map((p) => p.id);
  const add = (ids, houseId, kinds) => call('/api/admin/product-printers', 'POST', { productIds: ids, add: { houseId, ...(kinds ? { kinds } : {}) } });
  // Apparel: all, at Nour (its own kinds) and Amal for embroidery. Laser: all. Textiles: all.
  await add(of('apparel'), nour.id);
  await add(of('apparel').filter((id) => d.products.find((p) => p.id === id).kinds.includes('embroidery')), amal.id, ['embroidery']);
  await add(of('laser'), laser.id);
  await add(of('textiles'), nour.id);
  // Business: 18 of 23. Home: 20 of 28. Accessories: 4 of 5. Others: none yet.
  await add(of('business').slice(0, 18), nour.id);
  await add(of('home').slice(0, 20), nour.id);
  await add(of('accessories').slice(0, 4), nour.id);
}

async function signIn(browser, srv, { lang, width }) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 844 : 900 }, deviceScaleFactor: 2, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.on('dialog', (dl) => dl.dismiss().catch(() => {}));
  page.on('pageerror', (e) => console.error('pageerror', String(e)));
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'houses');
  await page.waitForSelector('#house-map [data-pr-row="tshirt"]');
  await page.waitForTimeout(400);
  return { ctx, page };
}

/** The new design, drawn on the real list: «محتاجين مطبعة أو ورشة» first (8 rows), then every group folded. */
function foldMap({ catOf, open }) {
  const ar = POD.lang === 'ar';
  const num = (n) => POD.num(n);
  const box = document.getElementById('house-map');
  const list = box.querySelector('.pr-list');
  const rows = [...list.querySelectorAll(':scope > .pr-row')];
  const cats = [];
  const byCat = new Map();
  for (const r of rows) {
    const c = catOf[r.dataset.prRow];
    if (!byCat.has(c.id)) { byCat.set(c.id, []); cats.push(c); }
    byCat.get(c.id).push(r);
  }
  const none = rows.filter((r) => r.classList.contains('none'));
  const SHOW = 8;

  const style = document.createElement('style');
  style.textContent = `
    #house-map .pr-fold-note { margin: -2px 0 12px; font-size: 13.5px; color: #6b7280; display: flex; gap: 6px; align-items: center; }
    #house-map .pr-need { background: #fff8e6; border: 1px solid #f3d9a4; border-radius: 14px; padding: 10px 10px 6px; margin-bottom: 16px; }
    #house-map .pr-need-h { margin: 2px 4px 10px; font-size: 16px; font-weight: 800; color: #8a5a00; display: flex; align-items: center; gap: 8px; }
    #house-map .pr-need .pr-list { border-color: #f0dfb5; }
    #house-map .pr-more { display: flex; align-items: center; justify-content: center; width: 100%; min-height: 44px; border: 0; background: none; font: inherit; font-size: 15px; font-weight: 700; color: var(--accent, #2563eb); cursor: pointer; margin-top: 4px; }
    #house-map .pr-groups-h { margin: 0 4px 8px; font-size: 14px; font-weight: 700; color: #4a5160; }
    #house-map .pr-grp { background: #fff; border: 1px solid var(--line, #e3e6ec); border-radius: 14px; margin-bottom: 8px; overflow: hidden; }
    #house-map .pr-grp > summary { list-style: none; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; min-height: 52px; padding: 8px 14px; font-size: 16px; cursor: pointer; }
    #house-map .pr-grp > summary::-webkit-details-marker { display: none; }
    #house-map .pr-grp .pr-chev { width: 20px; height: 20px; flex: none; color: #6b7280; transition: transform .15s; }
    #house-map [dir=rtl] .pr-grp .pr-chev, html[dir=rtl] #house-map .pr-grp .pr-chev { transform: scaleX(-1); }
    #house-map .pr-grp[open] .pr-chev, html[dir=rtl] #house-map .pr-grp[open] .pr-chev { transform: rotate(90deg); }
    #house-map .pr-grp .pr-g-name { font-weight: 800; }
    #house-map .pr-grp .pr-g-n { color: #6b7280; margin-inline-start: 4px; }
    #house-map .pr-grp .pr-g-st { margin-inline-start: auto; font-size: 14px; font-weight: 700; border-radius: 10px; padding: 4px 10px; }
    #house-map .pr-grp .pr-g-st.ok { background: #e3f6ea; color: #15803d; }
    #house-map .pr-grp .pr-g-st.warn { background: #fff4d6; color: #8a5a00; border: 1px solid #f0d58a; }
    #house-map .pr-grp[open] > summary { border-bottom: 1px solid #f0f1f4; background: #fafbfc; }
    #house-map .pr-grp .pr-list { border: 0; border-radius: 0; }
    @media (max-width: 700px) { #house-map .pr-grp .pr-g-st { margin-inline-start: 28px; flex-basis: auto; } #house-map .pr-grp > summary { row-gap: 4px; } }
  `;
  document.head.appendChild(style);

  const chev = '<svg class="pr-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  const products = (n) => (ar ? `${num(n)} منتج` : `${num(n)} ${n === 1 ? 'product' : 'products'}`);

  // 4. The note under the bar.
  const note = document.createElement('p');
  note.className = 'pr-fold-note';
  note.textContent = ar ? 'بتدوّر أو تختار مجموعة؟ هتظهر كل المنتجات زي دلوقتي.' : 'Searching or picking a group? All the products show, as today.';
  box.querySelector('.pr-bar').after(note);

  // 2. Those that need a printer / workshop, first.
  const need = document.createElement('section');
  need.className = 'pr-need';
  need.innerHTML = `<h3 class="pr-need-h">⚠ ${ar ? `محتاجين مطبعة أو ورشة (${num(none.length)})` : `Need a printer or workshop (${num(none.length)})`}</h3><div class="pr-list"></div>
    ${none.length > SHOW ? `<button type="button" class="pr-more">${ar ? `اعرض الباقي (${num(none.length - SHOW)})` : `Show the rest (${num(none.length - SHOW)})`}</button>` : ''}`;
  for (const r of none.slice(0, SHOW)) need.querySelector('.pr-list').appendChild(r.cloneNode(true));

  // 3. Every group, folded to one line.
  const groups = document.createElement('div');
  groups.className = 'pr-groups';
  groups.innerHTML = `<h3 class="pr-groups-h">${ar ? `كل المنتجات حسب المجموعة (${num(rows.length)})` : `All products by group (${num(rows.length)})`}</h3>`;
  const counts = [];
  for (const c of cats) {
    const rs = byCat.get(c.id);
    const without = rs.filter((r) => r.classList.contains('none')).length;
    const det = document.createElement('details');
    det.className = 'pr-grp';
    if (c.id === open) det.open = true;
    det.innerHTML = `<summary>${chev}<span class="pr-g-name">${c.name}</span><span class="pr-g-n">${products(rs.length)}</span>
      ${without ? `<span class="pr-g-st warn">${ar ? `${num(without)} من غير مطبعة أو ورشة` : `${num(without)} without a printer or workshop`}</span>`
        : `<span class="pr-g-st ok">✓ ${ar ? 'كلهم ليهم مطبعة أو ورشة' : 'all have a printer or workshop'}</span>`}</summary><div class="pr-list"></div>`;
    for (const r of rs) det.querySelector('.pr-list').appendChild(r);
    groups.appendChild(det);
    counts.push({ group: c.name, products: rs.length, without });
  }
  list.replaceWith(need, groups);
  return { none: none.length, counts };
}

async function dashboard(srv, browser, token) {
  await seedPrinters(srv, token);
  const d = await (await fetch(`${srv.base}/api/admin/houses`, { headers: { Authorization: `Bearer ${token}` } })).json();
  const height = (page) => page.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight));
  const mapHeight = (page) => page.evaluate(() => Math.round(document.getElementById('house-map').getBoundingClientRect().height));
  const catOf = (lang) => Object.fromEntries(d.products.map((p) => {
    const c = d.categories.find((x) => x.id === p.category);
    return [p.id, { id: p.category, name: c ? c.name[lang] : p.category }];
  }));

  facts.heights = {};
  for (const [name, lang, width] of [['A1-desktop-ar', 'ar', 1366], ['A2-phone-ar', 'ar', 390], ['A3-desktop-en', 'en', 1366]]) {
    const { ctx, page } = await signIn(browser, srv, { lang, width });
    const before = { page: await height(page), list: await mapHeight(page) };
    if (name === 'A2-phone-ar') {
      // A0: today's page on a phone, the first screen only (scrolled to the list's section).
      await page.evaluate(() => document.getElementById('house-map-sec').scrollIntoView({ block: 'start' }));
      await page.waitForTimeout(300);
      await page.screenshot({ path: out('A0-today-phone-ar') });
    }
    const r = await page.evaluate(foldMap, { catOf: catOf(lang), open: 'accessories' });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(500);
    const after = { page: await height(page), list: await mapHeight(page) };
    facts.heights[name] = { before, after, screens: { before: +(before.page / (width < 1000 ? 844 : 900)).toFixed(1), after: +(after.page / (width < 1000 ? 844 : 900)).toFixed(1) } };
    facts.groups = facts.groups || {};
    facts.groups[lang] = r;
    // (A full-page picture draws the phone's fixed bottom bar in the middle of the page: left out of the picture.)
    await page.addStyleTag({ content: '#na-bottom { display: none !important; }' });
    await page.screenshot({ path: out(name), fullPage: true });
    await ctx.close();
  }
}

// ---------------------------------------------------------------- #157: cart and editor

async function bizDesign(srv) {
  const post = (u, b, h = {}) => fetch(srv.base + u, { method: 'POST', headers: { 'Content-Type': 'application/json', ...h }, body: JSON.stringify(b) });
  const { products } = await (await fetch(`${srv.base}/api/products`)).json();
  const p = products.find((x) => x.id === 'bizcards');
  const sd = p.sides[0];
  const w = Math.round(sd.printWidthIn * 300);
  // (The size the shop expects for a 9 × 5.5 cm card with its bleed: 1,062 × 666 px. Anything else shows a size warning.)
  const h = Math.round((w * 666) / 1062);
  // A real-looking card: name and job on white.
  const card = (W, H) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 350 200">
    <rect width="350" height="200" fill="#ffffff"/><rect x="0" y="0" width="12" height="200" fill="#1f6feb"/>
    <text x="40" y="88" font-family="DejaVu Sans, Arial" font-size="30" font-weight="700" fill="#111">Mona Ali</text>
    <text x="40" y="122" font-family="DejaVu Sans, Arial" font-size="16" fill="#555">Interior designer</text>
    <text x="40" y="160" font-family="DejaVu Sans, Arial" font-size="13" fill="#1f6feb">0100 123 4567 · mona@example.com</text></svg>`);
  // (Full fabric objects, so the editor can open the design again.)
  const a = sd.printArea;
  const txt = (text, dy, size, fill, weight) => ({ type: 'i-text', version: '5.3.0', text, left: a.x + a.w * 0.12, top: a.y + a.h * dy, originX: 'left', originY: 'center', fontSize: size, fontFamily: 'Cairo', fontWeight: weight, fill, styles: [], scaleX: 1, scaleY: 1, angle: 0 });
  const objects = [txt('Mona Ali', 0.4, Math.round(a.h * 0.16), '#111111', 700), txt('Interior designer', 0.58, Math.round(a.h * 0.08), '#555555', 400), txt('0100 123 4567', 0.76, Math.round(a.h * 0.07), '#1f6feb', 400)];
  const r = await (await post('/api/designs', { productId: p.id, color: p.colors[0].id, size: '100', sides: { [sd.id]: { editor: { objects } } } })).json();
  for (const name of r.files) {
    const body = name.endsWith('.svg') ? card(350, 200)
      : name.includes('print') ? await sharp(card(w, h)).png().toBuffer() : await sharp(card(600, 376)).png().toBuffer();
    await fetch(`${srv.base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
  }
  const done = await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  if (done.status !== 200) throw new Error(`complete: ${done.status} ${await done.text()}`);
  // The real prices: 400 and 500 cards (and 300 for scale).
  const at = async (copies) => (await (await post(`/api/designs/${r.id}/quantity`, { copies })).json());
  const q300 = await at(300);
  const q500 = await at(500);
  const q400 = await at(400);
  const quote = await (await post('/api/cart/quote', { designIds: [q400.entry.designId] })).json();
  facts.prices = {
    300: q300.entry.price,
    400: q400.entry.price,
    500: q500.entry.price,
    '400 packs': (q400.entry.quantities || []).map((l) => `${l.qty} × ${l.size.id} @ ${l.unitPrice}`),
    '500 packs': (q500.entry.quantities || [{ qty: 1, size: { id: q500.entry.sizeId || '500' }, unitPrice: q500.entry.price }]).map((l) => `${l.qty} × ${l.size.id} @ ${l.unitPrice}`),
    'cart quote (400) total incl. shipping etc.': quote.total,
    'cheaper hint today for 400': q400.cheaper || null,
  };
  return q400.entry;
}

/** The tip, in the cart's own look (.cart-qty-note with a .link-btn), under the − / +. */
function cartTip() {
  const ar = POD.lang === 'ar';
  const box = document.querySelector('.cart-qty');
  const p = document.createElement('p');
  p.className = 'cart-qty-note';
  p.setAttribute('role', 'status');
  p.innerHTML = `${ar ? `بنفس السعر تاخد ${POD.num(500)} كارت بدل ${POD.num(400)}.` : 'For the same price you get 500 cards instead of 400.'} <button type="button" class="link-btn">${ar ? `خليها ${POD.num(500)} كارت` : 'Make it 500 cards'}</button>`;
  box.appendChild(p);
}

async function cart(srv, browser, entry, { name, lang, width }) {
  const ctx = await browser.newContext({ viewport: { width, height: width < 1000 ? 844 : 900 }, deviceScaleFactor: 2, ...(width < 1000 ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript(([l, e]) => {
    try {
      localStorage.setItem('pod-lang', l);
      if (!sessionStorage.getItem('seeded')) { localStorage.setItem('pod-cart-v2', JSON.stringify([e])); sessionStorage.setItem('seeded', '1'); }
    } catch (err) { /* ignore */ }
  }, [lang, entry]);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.error('pageerror', String(e)));
  await page.goto(`${srv.base}/cart`);
  await page.waitForSelector('.cart-qty .qty-n', { timeout: 30000 });
  await page.waitForTimeout(800);
  facts[`${name} notes today`] = await page.$$eval('.cart-qty-note', (ns) => ns.map((n) => n.textContent.trim()));
  facts[`${name} qty shown`] = await page.inputValue('.cart-qty .qty-n');
  await page.evaluate(cartTip);
  await page.waitForTimeout(200);
  // The item from its top to its buttons, with the list's head above it; a viewport picture (no fixed bars mid-page).
  const vh = width < 1000 ? 844 : 900;
  await page.evaluate(() => { const e = document.querySelector('.cart-entry'); window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 150); });
  await page.waitForTimeout(400);
  const b = await (await page.$('.cart-entry')).boundingBox();
  const btn = await (await page.$('.cart-entry a[href^="/editor?design="]')).boundingBox();
  const top = Math.max(0, b.y - (width < 1000 ? 40 : 90));
  const bottom = Math.min(vh, btn.y + btn.height + 28);
  await page.screenshot({ path: out(name), clip: { x: 0, y: top, width, height: bottom - top } });
  await ctx.close();
}

/** The same tip under the editor's quantity box. */
function editorTip() {
  const ar = POD.lang === 'ar';
  const box = document.getElementById('qty-field');
  const p = document.createElement('p');
  p.className = 'small qty-tip';
  p.setAttribute('role', 'status');
  p.style.cssText = 'margin:8px 0 0;font-size:13px;line-height:1.6;color:var(--ink-2,#444)';
  p.innerHTML = `${ar ? `بنفس السعر تاخد ${POD.num(500)} كارت بدل ${POD.num(400)}.` : 'For the same price you get 500 cards instead of 400.'} <button type="button" class="link-btn" style="border:0;background:none;padding:0;font:inherit;font-weight:700;color:var(--accent);text-decoration:underline;cursor:pointer">${ar ? `خليها ${POD.num(500)} كارت` : 'Make it 500 cards'}</button>`;
  const sum = box.querySelector('.qty-sum');
  if (sum) sum.after(p); else box.appendChild(p);
}

async function editor(srv, browser, entry, { name, lang, width }) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(([l, e]) => {
    try { localStorage.setItem('pod-lang', l); localStorage.setItem('pod-cart-v2', JSON.stringify([e])); } catch (err) { /* ignore */ }
  }, [lang, entry]);
  const page = await ctx.newPage();
  page.on('dialog', (dl) => dl.dismiss().catch(() => {}));
  page.on('pageerror', (e) => console.error('pageerror', String(e)));
  await page.goto(`${srv.base}/editor?design=${encodeURIComponent(entry.designId)}&cart=0`);
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
  await page.waitForTimeout(1500);
  // The product sheet (where the quantity box lives on a phone): the bottom bar's summary opens it.
  if (!(await page.isVisible('#qty-field'))) {
    await page.click('#buy-sum').catch(() => {});
    await page.waitForTimeout(800);
  }
  await page.waitForSelector('#qty-field', { state: 'visible', timeout: 15000 });
  facts[`${name} qty box today`] = (await page.innerText('#qty-field')).replace(/\s+/g, ' ').trim();
  await page.evaluate(editorTip);
  await page.waitForTimeout(200);
  await page.evaluate(() => document.getElementById('qty-field').scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(300);
  const b = await (await page.$('#qty-field')).boundingBox();
  const top = Math.max(0, b.y - 140);
  const bottom = Math.min(844, b.y + b.height + 110);
  await page.screenshot({ path: out(name), clip: { x: 0, y: top, width, height: bottom - top } });
  await ctx.close();
}

(async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  try {
    const login = await fetch(`${srv.base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'secret' }) });
    const { token } = await login.json();
    const only = process.env.ONLY || '';
    if (!only || only === 'A') await dashboard(srv, browser, token);
    if (only === 'A') { console.log(JSON.stringify(facts, null, 2)); return; }
    const entry = await bizDesign(srv);
    await cart(srv, browser, entry, { name: 'B1-cart-phone-ar', lang: 'ar', width: 390 });
    await editor(srv, browser, entry, { name: 'B2-editor-phone-ar', lang: 'ar', width: 390 });
    await cart(srv, browser, entry, { name: 'B3-cart-desktop-en', lang: 'en', width: 1366 });
    console.log(JSON.stringify(facts, null, 2));
  } finally {
    await browser.close();
    await srv.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
