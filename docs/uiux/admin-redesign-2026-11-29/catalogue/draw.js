'use strict';
// Catalogue module: draws Products, the product editor and Ready designs, today ("before") and redesigned ("after").
//   timeout 280 flock -w 240 ../../browser.lock node draw.js <job>      jobs: see JOBS at the end
// Every run starts from a fresh copy of the seed and adds the same sample data to it (prepare()), so before and
// after show the same catalogue.
const path = require('path'); const fs = require('fs');
const { session, PEOPLE } = require('../lib'); const { PW, REPO } = require('../../admin-audit/lab');
const OUT = path.join(__dirname, 'out');
const read = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');
const CSS = () => read('mod.css');
const JS = (role) => `(() => { window.__naCatOpt = ${JSON.stringify({ role })};\n${read('mod.js')}\n})()`;
const SHELL_CSS = () => read('../shell.css'); const SHELL_JS = () => read('../shell.js');
const STAFF = { name: 'كريم', username: 'karim.catalogue', password: 'lab-Pass-7391-zx' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- sample data, added through the shop's own API on the lab copy ----------
async function call(base, token, method, url, body, raw) {
  const r = await fetch(base + url, { method, headers: { ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(raw ? { 'Content-Type': raw.type } : body ? { 'Content-Type': 'application/json' } : {}) }, body: raw ? raw.data : body ? JSON.stringify(body) : undefined });
  let j = null; try { j = await r.json(); } catch (e) { /* no body */ }
  if (r.status >= 400) console.log('  api', method, url, r.status, JSON.stringify(j).slice(0, 160));
  return { status: r.status, body: j };
}
async function prepare(base) {
  const own = (await call(base, '', 'POST', '/api/admin/login', { password: PW })).body.token;
  const cat = (await call(base, own, 'GET', '/api/admin/catalog')).body;
  // costs on every product but the newest glass ones (so "no costs" marks a few rows, not all 119)
  const noCost = new Set(['glasscan16', 'glasscan20', 'glasstumbler20', 'glasstaper']);
  for (const p of cat.products) if (!noCost.has(p.id)) await call(base, own, 'PUT', `/api/admin/pricing/${p.id}`, { costs: { blank: 1 } });
  await call(base, own, 'PUT', '/api/admin/catalog/ramadandecor', { status: 'hidden', hiddenReason: 'season', hiddenNote: '', showAgainOn: '2027-01-20' });
  await call(base, own, 'PUT', '/api/admin/catalog/engrwallet', { status: 'hidden', hiddenReason: 'supplier', hiddenNote: '' });
  await call(base, own, 'PUT', '/api/admin/catalog/denim', { status: 'removed', hiddenNote: '' });
  await call(base, own, 'PUT', '/api/admin/catalog/magicmug', { stock: 3 });
  await call(base, own, 'POST', '/api/admin/catalog', { id: 'kids-cap', template: 'cap', name: { ar: 'كاب أطفال', en: 'Kids Cap' } });
  await call(base, own, 'POST', '/api/admin/photo-products/from-measurements', { id: 'steel-tumbler', name: { ar: 'تمبلر استانلس', en: 'Steel Tumbler' }, kind: 'tumbler', material: 'metal', typed: { heightMm: 170, topDiaMm: 75, bottomDiaMm: 70, printTopMm: 20, printHeightMm: 120 } });
  for (const f of ['lifestyle/tshirt.webp', 'designed/tshirt.webp']) await call(base, own, 'POST', '/api/admin/catalog/tshirt/photos', null, { type: 'image/webp', data: fs.readFileSync(path.join(REPO, 'public/img', f)) });
  const lib = (await call(base, own, 'GET', '/api/admin/library')).body;
  for (const d of lib.designs.filter((x) => x.hidden).slice(0, 3)) await call(base, own, 'DELETE', `/api/admin/library/${d.id}`);
  // a Catalogue team member with three changes waiting for Management
  await call(base, own, 'POST', '/api/admin/staff', { name: STAFF.name, username: STAFF.username, roles: ['catalogue'], password: STAFF.password });
  const st = (await call(base, '', 'POST', '/api/admin/login', { username: STAFF.username, password: STAFF.password })).body.token;
  await call(base, st, 'PUT', '/api/admin/catalog/kidshoodie', { status: 'hidden', hiddenReason: 'stock', hiddenNote: '' });
  await call(base, st, 'POST', '/api/admin/catalog/kids-cap/photos', null, { type: 'image/webp', data: fs.readFileSync(path.join(REPO, 'public/img/lifestyle/cap.webp')) });
  const live = lib.designs.find((x) => !x.hidden && x.category === 'football');
  if (live) await call(base, st, 'PATCH', `/api/admin/library/${live.id}`, { hidden: true });
  return { own, staff: st };
}

// ---------- pictures ----------
async function shot(v, file, o = {}) {
  const page = v.page; await page.mouse.move(2, 2).catch(() => {});
  const vp = page.viewportSize();
  if (o.tall) { const h = await page.evaluate(() => document.documentElement.scrollHeight); await page.setViewportSize({ width: vp.width, height: Math.min(Math.max(h, vp.height), o.max || 2600) }); await page.waitForTimeout(400); if (o.wait) await o.wait(); }
  await page.screenshot({ path: path.join(OUT, file + '.png') });
  if (o.tall) { await page.setViewportSize(vp); await page.waitForTimeout(150); }
  const m = await page.evaluate(() => ({ sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth, small: [...document.querySelectorAll('#dash button, #dash a.btn, #dash input, #dash select, #dash summary, .na-dialog button, .na-toast button, .na-menu .btn')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.top < innerHeight && r.bottom > 0 && r.height < 43.5 && !e.closest('[hidden]') && getComputedStyle(e).visibility !== 'hidden' && !(e.type === 'checkbox' || e.type === 'radio' || e.type === 'file'); }).map((e) => `${(e.textContent || e.placeholder || e.id || e.className).trim().slice(0, 18)}:${Math.round(e.getBoundingClientRect().height)}`) }));
  console.log(file, 'sideways', m.sideways, v.desk ? '' : `under44: ${m.small.length}${m.small.length ? ' ' + JSON.stringify(m.small.slice(0, 10)) : ''}`, v.errors.length ? 'ERRORS ' + v.errors.length : '');
}
/** Wait until the pictures on screen are drawn (ready designs are drawn one by one). */
async function settle(page, ms = 15000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const left = await page.evaluate(() => [...document.querySelectorAll('#lib-list .rd-ph-wait, #pm-rows img, .na-tile img')].filter((e) => { const r = e.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || !r.width) return false; return e.tagName === 'IMG' ? !e.complete : true; }).length);
    if (!left) break; await sleep(300);
  }
  await sleep(350);
}
/** Signed in as the Catalogue team member (a real sign-in on the copy), today's page or with the shell. */
async function openStaff(s, token, pf, lang, { shell = true, start = 'products' } = {}) {
  const v = await s.open(pf, lang, { shell: false }); const page = v.page;
  await page.evaluate(([t, tab]) => { sessionStorage.setItem('pod-admin-token', t); sessionStorage.setItem('pod-admin-tab', tab); }, [token, start]);
  await page.reload({ waitUntil: 'load' }); await page.waitForSelector('#dash:not([hidden])'); await page.waitForTimeout(1500);
  if (shell) {
    await page.addStyleTag({ content: SHELL_CSS() + '\n' + CSS() }); await page.evaluate(SHELL_JS());
    await page.evaluate((o) => window.__na(o), { role: 'catalogue', name: PEOPLE.catalogue[v.ar ? 0 : 1], date: v.ar ? 'الأحد، ٢٩ نوفمبر ٢٠٢٦' : 'Sunday 29 November 2026', counts: {}, start });
    await page.waitForTimeout(700); await page.evaluate(JS('catalogue')); await page.waitForTimeout(600);
    v.go = async (tab) => { await page.evaluate((t) => window.__naGo(t), tab); await page.waitForTimeout(1200); };
  } else v.go = async (tab) => { await page.click(`.tabs [data-tab="${tab}"]`); await page.waitForTimeout(1200); };
  return v;
}
const openOwner = (s, pf, lang, start) => s.open(pf, lang, { role: 'owner', start, css: CSS(), js: JS('owner') });
const editProduct = async (v, id) => { await v.page.evaluate((x) => document.querySelector(`#pm-rows [data-pm-act="edit"][data-id="${x}"]`).click(), id); await v.page.waitForSelector('.pm-edit'); await v.page.waitForTimeout(1100); };
const group = async (v, g) => { await v.page.click(`.na-secnav [data-grp="${g}"]`); await v.page.waitForTimeout(500); };
const top = (page) => page.evaluate(() => scrollTo(0, 0));

const JOBS = {
  // today's screens, on the same sample data
  async before(s, d) {
    for (const pf of ['desk', 'm360']) {
      const v = await s.open(pf, 'ar', { shell: false, start: 'products' }); const page = v.page;
      await page.waitForSelector('#pm-rows .pm-row'); await settle(page);
      await shot(v, `products-before.${pf}.ar`);
      await editProduct(v, 'tshirt'); await shot(v, `product-editor-before.${pf}.ar`);
      await shot(v, `product-editor-before-tall.${pf}.ar`, { tall: true, max: 6000 });
      await page.click('[data-pm-act="back"]'); await page.waitForTimeout(500);
      await v.go('library'); await page.waitForSelector('#lib-list .rd-row'); await settle(page);
      await shot(v, `library-before.${pf}.ar`);
      await shot(v, `library-before-tall.${pf}.ar`, { tall: true, max: 2600, wait: () => settle(page) });
      await v.close();
    }
  },
  async beforeStaff(s, d) {
    for (const pf of ['desk', 'm360']) {
      const v = await openStaff(s, d.staff, pf, 'ar', { shell: false }); const page = v.page;
      await page.waitForSelector('#pm-rows .pm-row'); await settle(page);
      await shot(v, `products-catalogue-before.${pf}.ar`);
      await editProduct(v, 'tshirt'); await page.evaluate(() => document.getElementById('pm-sec-prices').scrollIntoView({ block: 'start' })); await page.waitForTimeout(400);
      await shot(v, `product-editor-catalogue-before.${pf}.ar`);
      await page.click('[data-pm-act="back"]'); await page.waitForTimeout(500);
      await v.go('library'); await page.waitForSelector('#lib-list .rd-row'); await settle(page);
      await shot(v, `library-catalogue-before.${pf}.ar`);
      await v.close();
    }
  },
  async products(s, d, pf = 'desk', lang = 'ar') {
    const v = await openOwner(s, pf, lang, 'products'); const page = v.page; const tag = `${pf}.${lang}`;
    await page.waitForSelector('#pm-rows .pm-row.na-row'); await settle(page);
    await shot(v, `products-after.${tag}`);
    if (lang === 'en') { await v.close(); return; }
    await shot(v, `products-after-tall.${tag}`, { tall: true, max: pf === 'desk' ? 4200 : 3600, wait: () => settle(page) });
    await page.click('#pm-rows .pm-row:not([hidden]) .na-dots'); await page.waitForTimeout(250);
    await shot(v, `products-after-menu.${tag}`);
    await page.mouse.click(5, 300); await page.click('#na-pm-miss [data-miss="cost"]'); await page.waitForTimeout(400); await settle(page);
    await shot(v, `products-after-missing.${tag}`);
    await page.click('#na-pm-miss [data-miss="cost"]'); await page.fill('#pm-q', lang === 'ar' ? 'شمسية' : 'umbrella'); await page.waitForTimeout(500);
    await shot(v, `products-after-empty.${tag}`);
    await page.fill('#pm-q', ''); await page.waitForTimeout(300);
    // pause from the list: the page's own dialog, then the answer with a way back
    await page.click('#pm-rows .pm-row[data-id="hoodie"] [data-pm-act="pause"]'); await page.waitForTimeout(400);
    await shot(v, `products-after-pause.${tag}`);
    await page.click('dialog.pm-dlg [data-dlg-ok]'); await page.waitForTimeout(900);
    await shot(v, `products-after-paused.${tag}`);
    await v.close();
  },
  async editor(s, d, pf = 'desk', lang = 'ar') {
    const v = await openOwner(s, pf, lang, 'products'); const page = v.page; const tag = `${pf}.${lang}`;
    await page.waitForSelector('#pm-rows .pm-row.na-row'); await editProduct(v, 'tshirt'); await settle(page);
    await shot(v, `product-editor-after.${tag}`);
    if (lang === 'en') { await v.close(); return; }
    await shot(v, `product-editor-after-tall.${tag}`, { tall: true, max: 3000 });
    for (const g of ['prices', 'options', 'avail', 'print', 'more']) { await group(v, g); await shot(v, `product-editor-after-${g}.${tag}`); if (g === 'prices' || g === 'print') await shot(v, `product-editor-after-${g}-tall.${tag}`, { tall: true, max: 3000 }); }
    // a change typed: Save wakes, the section's chip gets its mark, leaving asks
    await group(v, 'prices'); await page.fill('#pm-sec-prices [name="basePrice"]', '475'); await page.waitForTimeout(300);
    await shot(v, `product-editor-after-unsaved.${tag}`);
    await page.click('#pm-ehead [data-pm-act="back"]'); await page.waitForTimeout(400);
    await shot(v, `product-editor-after-leave.${tag}`);
    await page.click('.na-dialog [data-no]'); await page.click('#pm-sec-prices [data-pm-save="prices"]'); await page.waitForTimeout(900);
    await shot(v, `product-editor-after-saved.${tag}`);
    await v.close();
  },
  async library(s, d, pf = 'desk', lang = 'ar') {
    const v = await openOwner(s, pf, lang, 'library'); const page = v.page; const tag = `${pf}.${lang}`;
    await page.waitForSelector('#lib-list .rd-row.na-tile'); await settle(page);
    await shot(v, `library-after.${tag}`);
    if (lang === 'en') { await v.close(); return; }
    await shot(v, `library-after-tall.${tag}`, { tall: true, max: 2600, wait: () => settle(page, 25000) });
    await page.click('.na-toolbar [data-na-fold="na-lib-add"]'); await page.waitForTimeout(300); await shot(v, `library-after-add.${tag}`);
    await page.click('.na-toolbar [data-na-fold="na-lib-zip"]'); await page.waitForTimeout(300); await shot(v, `library-after-zip.${tag}`);
    await page.click('.na-toolbar [data-na-fold="na-lib-zip"]'); await page.waitForTimeout(200);
    await page.evaluate(() => document.querySelector('.na-setbtn').click()); await page.waitForTimeout(300); await top(page); await shot(v, `library-after-setting.${tag}`);
    await page.evaluate(() => document.querySelector('.na-setbtn').click()); await page.waitForTimeout(200);
    await page.click('#lib-list .rd-row .na-dots'); await page.waitForTimeout(250); await shot(v, `library-after-menu.${tag}`); await page.mouse.click(5, 300);
    for (const i of [0, 1, 3]) await page.locator('#lib-list .rd-row .rd-pick').nth(i).click();
    const toList = () => page.evaluate(() => { const c = document.getElementById('na-lib-count'); scrollTo(0, c.getBoundingClientRect().top + scrollY - 84); document.activeElement && document.activeElement.blur(); });
    await toList(); await page.waitForTimeout(300); await shot(v, `library-after-picked.${tag}`);
    await page.click('#lib-bar [data-rd-bulk="pause"]'); await page.waitForTimeout(300); await shot(v, `library-after-ask.${tag}`);
    await page.click('.na-dialog [data-yes]'); await page.waitForTimeout(1500); await toList(); await settle(page); await shot(v, `library-after-done.${tag}`);
    await page.evaluate(() => document.querySelectorAll('.na-toast').forEach((e) => e.remove()));
    await page.evaluate(() => document.querySelector('#lib-chips [data-rd-filter="deleted"]').click()); await page.waitForTimeout(600); await top(page); await settle(page); await shot(v, `library-after-removed.${tag}`);
    await page.evaluate(() => document.querySelector('#lib-chips [data-rd-filter="none"]').click()); await page.waitForTimeout(600); await top(page); await settle(page); await shot(v, `library-after-none.${tag}`, { tall: pf === 'desk', max: 1100 });
    await v.close();
  },
  // numbers for the README: where things are (px from the top of the page) and how long the pages are
  async measure(s, d) {
    const out = {};
    const at = (page, sel) => page.evaluate((q) => { const e = document.querySelector(q); return e ? Math.round(e.getBoundingClientRect().top + scrollY) : null; }, sel);
    const high = (page) => page.evaluate(() => document.documentElement.scrollHeight);
    for (const pf of ['desk', 'm360']) {
      const b = await s.open(pf, 'ar', { shell: false, start: 'products' }); let p = b.page; await p.waitForSelector('#pm-rows .pm-row'); await p.waitForTimeout(600);
      const o = (out[pf] = { before: {}, after: {} });
      Object.assign(o.before, { listFirstRow: await at(p, '#pm-rows .pm-row'), listHeight: await high(p), listRows: await p.locator('#pm-rows .pm-row').count() });
      await editProduct(b, 'tshirt');
      Object.assign(o.before, { editorHeight: await high(p), priceBox: await at(p, '#pm-sec-prices [name="basePrice"]'), choosePhotos: await at(p, '[data-pm-act="pick-photos"]') });
      await p.click('[data-pm-act="back"]'); await b.go('library'); await p.waitForSelector('#lib-list .rd-row'); await p.waitForTimeout(800);
      Object.assign(o.before, { designsFirst: await at(p, '#lib-list .rd-row'), designsHeight: await high(p), designsDrawn: await p.locator('#lib-list .rd-row').count() });
      await b.close();
      const a = await openOwner(s, pf, 'ar', 'products'); p = a.page; await p.waitForSelector('#pm-rows .pm-row.na-row'); await p.waitForTimeout(600);
      Object.assign(o.after, { listFirstRow: await at(p, '#pm-rows .pm-row:not([hidden])'), listHeight: await high(p), listRows: await p.locator('#pm-rows .pm-row:not([hidden])').count() });
      await editProduct(a, 'tshirt');
      o.after.choosePhotos = await at(p, '[data-pm-act="pick-photos"]'); o.after.groups = {};
      for (const g of ['basics', 'prices', 'options', 'avail', 'print', 'more']) { await group(a, g); o.after.groups[g] = await high(p); if (g === 'prices') o.after.priceBox = await at(p, '#pm-sec-prices [name="basePrice"]'); }
      await p.click('#pm-ehead [data-pm-act="back"]'); await a.go('library'); await p.waitForSelector('#lib-list .rd-row.na-tile'); await p.waitForTimeout(800);
      Object.assign(o.after, { designsFirst: await at(p, '#lib-list .rd-row'), designsHeight: await high(p), designsDrawn: await p.locator('#lib-list .rd-row').count() });
      await a.close();
    }
    fs.writeFileSync(path.join(__dirname, 'work', 'measure.json'), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out));
  },
  // one English picture per screen group (computer)
  async en(s, d) { await JOBS.products(s, d, 'desk', 'en'); await JOBS.editor(s, d, 'desk', 'en'); await JOBS.library(s, d, 'desk', 'en'); },
  async staff(s, d, pf = 'desk', lang = 'ar') {
    const v = await openStaff(s, d.staff, pf, lang); const page = v.page; const tag = `${pf}.${lang}`;
    await page.waitForSelector('#pm-rows .pm-row.na-row'); await settle(page);
    await shot(v, `products-catalogue-after.${tag}`);
    await editProduct(v, 'tshirt'); await settle(page);
    await shot(v, `product-editor-catalogue-after.${tag}`);
    await group(v, 'prices'); await shot(v, `product-editor-catalogue-after-prices.${tag}`);
    await group(v, 'options'); await page.click('#pm-sec-colors .pm-opt:nth-child(3) .pm-o-soldOut'); await page.waitForTimeout(300);
    await shot(v, `product-editor-catalogue-after-unsaved.${tag}`);
    await page.click('#pm-sec-colors [data-pm-save="colors"]'); await page.waitForTimeout(1200);
    await shot(v, `product-editor-catalogue-after-sent.${tag}`);
    await page.evaluate(() => document.querySelectorAll('.na-toast').forEach((e) => e.remove()));
    await page.click('#pm-ehead [data-pm-act="back"]'); await page.waitForTimeout(600);
    await v.go('library'); await page.waitForSelector('#lib-list .rd-row.na-tile'); await settle(page);
    await shot(v, `library-catalogue-after.${tag}`);
    if (pf === 'desk') {
      for (const i of [0, 1]) await page.locator('#lib-list .rd-row .rd-pick').nth(i).click();
      await page.click('#lib-bar [data-rd-bulk="delete"]'); await page.waitForTimeout(300); await shot(v, `library-catalogue-after-ask.${tag}`);
    }
    await v.close();
  },
};

(async () => {
  const [job, pf, lang] = process.argv.slice(2);
  if (!JOBS[job]) { console.log('jobs:', Object.keys(JOBS).join(', ')); return; }
  const s = await session('cat-' + job, OUT);
  try { const d = await prepare(s.base); await JOBS[job](s, d, pf, lang); } finally { await s.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
