// db- lot (#350, screens S8 to S13): shoots the pictures into ../img as db-<screen>-ar-360[-part][-n].png (scale 2), checking each by script.
//   cd /home/user/test && . <scratch>/env.sh && NODE_PATH=/opt/node-tools/node_modules node docs/uiux/work/2026-12-06-design-applies-to/mock/db-shoot.js [s8 s9 s10 s11 s12 s13]
// (the local copy must be running: bash db-serve.sh <scratch> 4821). Measures go to db-measure.json.
const L = require('./db-lib.js');
const { check } = require('./db-check.js');
const { fs, path, IMG, HERE } = L;
const SCRIPTS = ['db.css', 'db-data.js', 'db-words.js', 'db-parts.js'];
const MAXH = 1200;               // a picture taller than 2,400 px at scale 2 is cut into parts
const measures = {};
let failed = 0;

async function prepLibrary(b) {
  const p = await L.open(b, { w: 360 });
  await L.tab(p, 'library');
  await L.freeze(p);
  await L.inject(p, SCRIPTS);
  return p;
}
/** Grabs the real tiles' pictures for some designs (drives the page's own search). */
async function grabPics(p, designs) {
  const out = {};
  for (const d of designs) {
    await p.fill('#lib-q', d.name); await p.waitForTimeout(700);
    for (let i = 0; i < 20; i++) {
      const src = await p.evaluate((id) => { const im = document.querySelector('[data-rd-row="' + id + '"] .rd-thumb img'); return im && im.complete && im.naturalWidth ? im.src : ''; }, d.id);
      if (src) { out[d.id] = src; break; }
      await p.waitForTimeout(500);
    }
  }
  await p.fill('#lib-q', ''); await p.waitForTimeout(500);
  return out;
}
/** Grows the viewport so the panel (or sheet) shows all of its body, then returns the height. */
async function grow(p, sel, bodySel) {
  const need = await p.evaluate(([sel, bodySel]) => { const el = document.querySelector(sel), b = el.querySelector(bodySel); b.scrollTop = 0; const lb = b.lastElementChild.getBoundingClientRect().bottom - b.getBoundingClientRect().top; return Math.ceil(el.getBoundingClientRect().height - b.clientHeight + Math.max(b.scrollHeight, lb + 18)) + 2; }, [sel, bodySel]);
  await p.setViewportSize({ width: 360, height: Math.max(need, 700) }); await p.waitForTimeout(250);
  return Math.max(need, 700);
}
/** Saves one picture (or parts of it, cut at the top of the given elements so no row is cut in two). */
async function save(p, name, o = {}) {
  await p.mouse.move(0, 0); await p.waitForTimeout(250);
  const r = await check(p, o);
  const vp = p.viewportSize(); const H = o.fullPage ? await p.evaluate(() => Math.ceil(document.documentElement.scrollHeight)) : vp.height;
  let cuts = [0, H];
  if (H > MAXH && o.cut) {
    const tops = await p.evaluate((sel) => [...document.querySelectorAll(sel)].map((e) => Math.round(e.getBoundingClientRect().top + window.scrollY)), o.cut);
    cuts = [0]; let last = 0;
    for (const y of tops.sort((a, b) => a - b)) { if (y - last > MAXH) { const prev = [...tops].filter((v) => v > last && v <= last + MAXH).pop(); if (prev && prev > last + 200) { cuts.push(prev); last = prev; } } }
    cuts.push(H);
    // the last part must also fit: split again while too tall
    for (let i = 1; i < cuts.length; i++) if (cuts[i] - cuts[i - 1] > MAXH + 150) { const cand = tops.filter((v) => v > cuts[i - 1] + 300 && v < cuts[i] - 100); const mid = cand.reduce((a, v) => (Math.abs(v - (cuts[i - 1] + cuts[i]) / 2) < Math.abs(a - (cuts[i - 1] + cuts[i]) / 2) ? v : a), cand[0]); if (mid) { cuts.splice(i, 0, mid); i--; } }
  }
  const files = [];
  const ranges = o.ranges || cuts.slice(0, -1).map((c, i) => [c, cuts[i + 1]]);
  for (let i = 0; i < ranges.length; i++) {
    const nm = name + (ranges.length > 1 ? '-' + (i + 1) : '');
    const buf = await p.screenshot({ type: 'png', fullPage: !!o.fullPage, clip: { x: 0, y: ranges[i][0], width: vp.width, height: ranges[i][1] - ranges[i][0] } });
    fs.mkdirSync(IMG, { recursive: true }); fs.writeFileSync(path.join(IMG, nm + '.png'), buf); files.push(nm);
  }
  measures[name] = Object.assign({ files, cssHeight: H, parts: ranges }, r.stats, { fails: r.fails });
  console.log((r.fails.length ? 'FAIL ' : 'ok   ') + name + '  ' + vp.width + 'x' + H + ' parts:' + files.length + '  roots:' + r.stats.roots + ' targets:' + r.stats.targets + ' minTarget:' + r.stats.minTarget + ' minFont:' + r.stats.minFont + ' minRatio:' + r.stats.minRatio + ' scrollWidth:' + r.stats.scrollWidth + (r.fails.length ? '\n       ' + r.fails.join('\n       ') : ''));
  if (r.fails.length) failed++;
}
/** Real tiles of some designs (cloned from the page's own list after it drew them), put first in the unfiltered list. */
async function grabTiles(p, items) {
  for (const [id, cat] of items) {
    await p.evaluate((cat) => { const s = document.getElementById('lib-fcat'); s.value = cat; s.dispatchEvent(new Event('change', { bubbles: true })); }, cat);
    await p.waitForTimeout(1200);
    for (let i = 0; i < 24; i++) { const ok = await p.evaluate((id) => { const im = document.querySelector('[data-rd-row="' + id + '"] .rd-thumb img'); return !!(im && im.complete && im.naturalWidth); }, id); if (ok) break; await p.waitForTimeout(500); }
    await p.evaluate((id) => { window.__tiles = window.__tiles || {}; const t = document.querySelector('[data-rd-row="' + id + '"]'); if (!t) throw new Error('tile not found: ' + id); window.__tiles[id] = t.outerHTML; }, id);
  }
}
const S = {
  async s8(b) {
    const p = await prepLibrary(b);
    await p.evaluate(() => DB.s8a()); await grow(p, '#db-panel', '#db-body');
    await save(p, 'db-s8-ar-360-a', { cut: '.na-qline', need: ['.na-qline'] });
    await p.evaluate(() => DB.s8b()); await grow(p, '#db-panel', '#db-body');
    await save(p, 'db-s8-ar-360-b', { cut: '.na-panel-body > *, .da-group', need: ['.da-group'] });
    await p.context().close();
  },
  async s9(b) {
    const p = await prepLibrary(b);
    const D = await p.evaluate(() => DBD.hand);
    const pics = await grabPics(p, D);
    await p.evaluate((pics) => { DB.state.pics = pics; DB.s9(); }, pics); await grow(p, '#db-panel', '#db-body');
    await save(p, 'db-s9-ar-360', { cut: '.da-sub-row, .da-hand', need: ['.da-sub-row'] });
    await p.context().close();
  },
  async s11(b) {
    const p = await prepLibrary(b);
    await grabTiles(p, [['sq-not-lazy', 'funny'], ['cnc2-panel-alhamdulillah', 'islamic'], ['kora-hayaty', 'football'], ['fa-ram-neon-nights', 'ramadan']]);
    // a: no category chosen: the row «شوف منتجات كل قسم», the new chips (the row slides to them), the tiles with their new line and tags
    await p.evaluate(() => { const s = document.getElementById('lib-fcat'); s.value = ''; s.dispatchEvent(new Event('change', { bubbles: true })); });
    await p.waitForTimeout(1500);
    await p.setViewportSize({ width: 360, height: 1180 });
    await p.evaluate(() => {
      const gal = document.getElementById('lib-list');
      const mk = (id, o) => { const tpl = document.createElement('template'); tpl.innerHTML = window.__tiles[id]; const el = tpl.content.firstElementChild; return DB.tile(el, o); };
      const els = [mk('sq-not-lazy', { products: DBD.designs['sq-not-lazy'].n, wait: true, adjusted: true }), mk('cnc2-panel-alhamdulillah', { products: DBD.designs['cnc2-panel-alhamdulillah'].n, lock: true }), mk('kora-hayaty', { products: DBD.designs['kora-hayaty'].n })];
      const ids = els.map((e) => e.dataset.rdRow); gal.querySelectorAll(ids.map((i) => '[data-rd-row="' + i + '"]').join(',')).forEach((e) => e.remove());
      els.reverse().forEach((e) => gal.prepend(e));
      DB.chips(true); DB.subjRow(null); window.scrollTo(0, 0);
    });
    await p.waitForTimeout(500);
    await save(p, 'db-s11-ar-360', { need: ['.db-subjrow', '.rd-tile'] });
    // b: a category chosen: the row says the category and its count
    await p.evaluate(() => { const s = document.getElementById('lib-fcat'); s.value = 'ramadan'; s.dispatchEvent(new Event('change', { bubbles: true })); });
    await p.waitForTimeout(1500);
    await p.evaluate(() => {
      const gal = document.getElementById('lib-list');
      const mk = (id, o) => { const tpl = document.createElement('template'); tpl.innerHTML = window.__tiles[id]; return DB.tile(tpl.content.firstElementChild, o); };
      const els = ['fa-ram-neon-nights'].map((id) => mk(id, { products: DBD.designs[id].n }));
      gal.querySelectorAll(els.map((e) => '[data-rd-row="' + e.dataset.rdRow + '"]').join(',')).forEach((e) => e.remove());
      els.reverse().forEach((e) => gal.prepend(e));
      DB.chips(true); DB.subjRow({ name: DBD.subjects.find((s) => s.id === 'ramadan').name, n: 64 }); window.scrollTo(0, 0);
    });
    await p.waitForTimeout(500);
    await save(p, 'db-s11-ar-360-b', { need: ['.db-subjrow', '.rd-tile'] });
    await p.context().close();
  },
  async s12(b) {
    const p = await L.open(b, { w: 360 }); await L.tab(p, 'approvals'); await L.freeze(p); await L.inject(p, SCRIPTS);
    await p.evaluate(() => {
      const sec = document.querySelector('[data-apv-sec="team"]'); sec.hidden = false;
      document.querySelectorAll('.apv-empty').forEach((e) => { e.hidden = true; });
      const cards = DB.s12();
      sec.innerHTML = '<h2 class="na-h2 apv-h">' + DB.esc(POD.t('apv.f.team')) + '</h2><div class="apv-list">' + cards.join('') + '</div>';
      document.querySelectorAll('[data-ap-group="all"] small, [data-ap-group="team"] small').forEach((s) => { s.textContent = POD.num(4); s.hidden = false; });
    });
    await p.waitForTimeout(400);
    let H = await p.evaluate(() => document.documentElement.scrollHeight); await p.setViewportSize({ width: 360, height: H }); await p.waitForTimeout(300);
    H = await p.evaluate(() => document.documentElement.scrollHeight); await p.setViewportSize({ width: 360, height: H }); await p.waitForTimeout(300);
    await save(p, 'db-s12-ar-360', { cut: '.apv-card', need: ['.apv-card'] });
    await p.context().close();
  },
  async s13(b) {
    // a: the design page after the magic mug is switched off (S7) and the T-shirt limited to 4 colours (S5), opened by an old link to the mug
    const p = await L.openShop(b, { w: 360 });
    await p.goto(L.BASE + '/design?id=sq-not-lazy', { waitUntil: 'networkidle' });
    await p.waitForSelector('.dp-product'); await p.waitForTimeout(2000);
    await L.inject(p, SCRIPTS);
    await p.evaluate(() => {
      const mug = document.querySelector('.dp-product[data-product="magicmug"]'); if (!mug) throw new Error('no magic mug in the switcher');
      mug.remove();
      document.querySelectorAll('#dp-colors .swatch').forEach((s, i) => { if (i >= 4) s.remove(); });
      const g = document.getElementById('dp-gone'); g.hidden = false; g.dataset.d = ''; g.textContent = DB.w('da.c.notOn', { product: DBD.designs['sq-not-lazy'] && DB.L['p.magic'] });
      document.getElementById('dp-products').scrollLeft = 0;
    });
    await p.waitForTimeout(500);
    const box = await p.evaluate(() => { const r = document.querySelector('.dp-panel').getBoundingClientRect(); return Math.ceil(r.bottom + window.scrollY + 24); });
    await p.setViewportSize({ width: 360, height: box }); await p.waitForTimeout(500);
    await save(p, 'db-s13-ar-360-a', { cut: '.dp-picture, .dp-panel .field, #dp-add', need: ['#dp-gone:not([hidden])'], fullPage: false });
    await p.context().close();
    // b: the cart: the item of the magic mug (a real item made through the real design page) with the shop's own «مش متاح للطلب دلوقتي», the reason, the two buttons; and checkout's line with «وريني»
    const q = await L.openShop(b, { w: 360 });
    await q.goto(L.BASE + '/design?id=sq-not-lazy', { waitUntil: 'networkidle' });
    await q.waitForSelector('.dp-product'); await q.click('[data-product="magicmug"]'); await q.waitForTimeout(1500);
    await q.click('#dp-add'); await q.waitForURL(/cart/, { timeout: 30000 }); await q.waitForTimeout(3500);
    await L.inject(q, SCRIPTS);
    await q.evaluate(() => {
      const e = document.querySelector('.cart-entry'); e.classList.add('is-blocked');
      const h = e.querySelector('.item-head h3'); h.insertAdjacentHTML('beforeend', ` <span class="saved-state blocked" data-d>${DB.esc(POD.t('cart.blocked'))}</span>`);
      const qty = e.querySelector('.cart-qty'); if (qty) qty.remove();
      const meta = e.querySelector('.meta');
      meta.insertAdjacentHTML('afterend', `<div class="cart-unavail" role="alert" data-d><strong>${DB.esc(DB.w('da.c.cartReason'))}</strong></div><div class="db-cart-acts" data-d><button type="button" class="btn btn-primary">${DB.esc(DB.w('da.c.changeProduct'))}</button><button type="button" class="btn">${DB.esc(POD.t('cart.remove'))}</button></div>`);
      e.querySelectorAll('.actions, .cart-proof, .mp-suggest').forEach((x) => x.remove());
      const st = document.getElementById('approve-status'); st.classList.add('blocked'); st.dataset.d = '';
      st.innerHTML = DB.esc(POD.t('checkout.blockedOne')) + ' <button type="button" class="link-btn" data-d>' + DB.esc(POD.t('checkout.blockedGo')) + '</button>';
      document.querySelectorAll('.cart-entry ~ .cart-entry').forEach((x) => x.remove());
    });
    await q.waitForTimeout(500);
    const H = await q.evaluate(() => document.documentElement.scrollHeight); await q.setViewportSize({ width: 360, height: H }); await q.waitForTimeout(500);
    const r = await q.evaluate(() => { const e = document.querySelector('.cart-entry').getBoundingClientRect(); const s = document.getElementById('approve-status').getBoundingClientRect(); const bt = document.getElementById('place-order').getBoundingClientRect(); const top = document.querySelector('h1').getBoundingClientRect(); return { a0: Math.floor(top.top + scrollY - 12), a1: Math.ceil(e.bottom + scrollY + 14), b0: Math.floor(Math.min(s.top, bt.top) + scrollY - 70), b1: Math.ceil(Math.max(s.bottom, bt.bottom) + scrollY + 20) }; });
    await save(q, 'db-s13-ar-360-b', { ranges: [[r.a0, r.a1], [r.b0, r.b1]], need: ['.cart-unavail', '.db-cart-acts'] });
    await q.context().close();
  },
  async s10(b) {
    const ids = ['kora-hayaty', 'captain', 'goooal', 'number-10'];
    const p = await prepLibrary(b);
    await p.setViewportSize({ width: 360, height: 860 });
    await p.evaluate(() => { document.getElementById('lib-fcat').value = 'football'; document.getElementById('lib-fcat').dispatchEvent(new Event('change', { bubbles: true })); });
    await p.waitForTimeout(1500);
    await p.evaluate(() => { DB.tickTiles(['kora-hayaty', 'captain', 'goooal', 'number-10']); });
    await p.waitForTimeout(800);
    await p.evaluate(() => { DB.bar({ fold: false }); const r = document.getElementById('lib-chips'); window.scrollTo(0, r.getBoundingClientRect().top + window.scrollY - 90); });
    await p.waitForTimeout(600);
    await save(p, 'db-s10-ar-360-a', { need: ['#lib-bar .db-prod'] });
    await p.evaluate(() => { DB.bar({ fold: true, menu: true }); });
    await p.waitForTimeout(300);
    await save(p, 'db-s10-ar-360-a-fold', { need: ['#db-barmenu'] });
    await p.evaluate(() => { const m = document.getElementById('db-barmenu'); if (m) m.remove(); DB.s10sheet(); });
    await grow(p, '#db-sheet', '.da-sheet-body'); await p.evaluate(() => { const d = document.getElementById('db-sheet'); d.style.height = 'auto'; });
    await save(p, 'db-s10-ar-360-b', { need: ['.da-seg'] });
    await p.context().close();
  }
};
(async () => {
  const want = process.argv.slice(2);
  const b = await L.chromium.launch();
  for (const k of Object.keys(S)) if (!want.length || want.includes(k)) { try { await S[k](b); } catch (e) { console.log('ERROR ' + k + ': ' + e.stack.split('\n').slice(0, 4).join(' | ')); failed++; } }
  await b.close();
  const f = path.join(HERE, 'db-measure.json'); let old = {}; try { old = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { /* none yet */ }
  fs.writeFileSync(f, JSON.stringify(Object.assign(old, measures), null, 1));
  console.log(failed ? failed + ' failed' : 'all pass');
})();
