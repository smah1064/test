// Draws the production module: today's screens ("before", no shell) and the redesign ("after": shell + mod.css + mod.js).
//   timeout 280 flock -w 240 ../../browser.lock node draw.js <job>
// Jobs (one per run, each under two minutes): before-desk, before-m360, queue-desk, queue-desk2, queue-m360, queue-en,
// pay, empty, review-desk, review-m360, film, film2, houses, houses2.
const path = require('path'); const fs = require('fs');
// Job "pay" only: the copy runs with the launch switch on (payment in advance), which lib.js cannot ask for: the shop's
// createApp is wrapped before lib.js loads it. Nothing in lib.js, the lab or the shop's code is changed.
if (process.argv[2] === 'pay') { const app = require('/home/user/test/src/app'); const real = app.createApp; app.createApp = (o) => real({ ...o, prepayOnly: true }); }
const { session } = require('../lib'); const { PW, sharp } = require('../../admin-audit/lab');
const out = path.join(__dirname, 'out'); const job = process.argv[2] || '';
const css = () => fs.readFileSync(path.join(__dirname, 'mod.css'), 'utf8'); const js = () => fs.readFileSync(path.join(__dirname, 'mod.js'), 'utf8');
const wait = (v, ms) => v.page.waitForTimeout(ms);
const idle = async (v) => { await v.page.evaluate(() => window.__naProd.idle()); await wait(v, 250); };
const open = async (s, pf, lang, o = {}) => { const v = await s.open(pf, lang, { css: css(), js: js(), ...o }); await idle(v); await wait(v, 500); return v; };
const toTop = (v, sel, gap = 78) => v.page.evaluate(([q, g]) => { const e = document.querySelector(q); if (e) scrollTo(0, e.getBoundingClientRect().top + scrollY - g); }, [sel, gap]).then(() => wait(v, 300));
const press = async (v, sel) => { await v.page.locator(sel).first().click(); await v.page.mouse.move(2, 2).catch(() => {}); await wait(v, 500); };
/** A fixed panel (job card, an open review item) at its whole height, for a phone picture of all of it. */
const whole = async (v, sel, name, max = 2600) => { const vp = v.page.viewportSize(); const h = await v.page.evaluate((q) => document.querySelector(q).scrollHeight, sel); await v.page.setViewportSize({ width: vp.width, height: Math.min(Math.max(h, vp.height), max) }); await wait(v, 300); await v.shot(name); await v.page.setViewportSize(vp); await wait(v, 200); };
const measure = (v, label) => v.page.evaluate(() => { const small = [...document.querySelectorAll('#tab-queue button, dialog[open] button, dialog[open] input, #toast-root button, .na-mod button, .na-mod select, .na-mod input, .na-mod a, .na-order button, .na-order a, .na-order summary, .na-dialog button, .na-dialog input, .na-dialog select, #rv-list button, #rv-list .rv-file')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5 && e.type !== 'checkbox' && e.type !== 'radio').map((e) => `${e.tagName}:${(e.textContent || e.value || '').trim().slice(0, 18)}:${Math.round(e.getBoundingClientRect().height)}`); return { h: document.documentElement.scrollHeight, under44: [...new Set(small)].slice(0, 12) }; }).then((m) => console.log(label, JSON.stringify(m)));
async function token(s) { return (await (await fetch(s.base + '/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: PW }) })).json()).token; }
const call = async (s, tk, method, url, body) => { const r = await fetch(s.base + url, { method, headers: { Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); if (!r.ok) throw new Error(`${method} ${url} ${r.status} ${await r.text()}`); return r.json().catch(() => null); };

/** Real data added to the throwaway copy through the shop's own API (the seed has no DTF item and no product set to a house). */
async function seedFilm(s) { const tk = await token(s); const q = await call(s, tk, 'GET', '/api/admin/queue'); for (const it of [...q.waiting, ...q.printing]) if ((it.methods || []).includes('dtf')) await call(s, tk, 'PATCH', '/api/admin/items/' + it.id, { process: 'dtf' }); }
async function seedHouses(s) {
  const tk = await token(s);
  await call(s, tk, 'POST', '/api/admin/houses', { name: 'ورشة تطريز الأمل', whatsapp: '01055566677', prefer: 'whatsapp', notes: 'تطريز كابات وجواكت' });
  const d = await call(s, tk, 'GET', '/api/admin/houses'); const [nour, delta, emb] = d.houses;
  for (const p of d.products) { const h = p.category === 'apparel' ? (/cap|jacket/i.test(p.id + ' ' + p.name.en) ? emb : nour) : p.category === 'home' ? delta : null; if (h) await call(s, tk, 'PUT', '/api/admin/product-houses', { productId: p.id, houseId: h.id }); }
}

/**
 * The states the seed lacks, made in the throwaway copy with the same requests the page's own buttons send (start,
 * done, send to a printing house, "it came back"): POD-1007 finished again so it gets its shelf; POD-1014 one item
 * finished and the other being made; POD-1010 one item finished and the other at a printing house; POD-1015 back from
 * the printing house, to check. And a real Operations login (ahmed).
 */
const OPS = { username: 'ahmed', password: 'Garden-walk-2026-ok' };
async function seedQueue(s) {
  const tk = await token(s); let q;
  const it = (n, p) => [...q.printing, ...q.waiting, ...q.toShip].find((i) => i.orderNumber === n && i.position === p);
  const move = async (n, p, to) => { q = await call(s, tk, 'GET', '/api/admin/queue'); const x = it(n, p); await call(s, tk, 'PATCH', '/api/admin/items/' + x.id, { status: to, from: x.status }); };
  await move('POD-1007', 2, 'printing'); await move('POD-1007', 2, 'printed');
  await move('POD-1014', 1, 'printing'); await move('POD-1014', 1, 'printed'); await move('POD-1014', 2, 'printing');
  await move('POD-1010', 2, 'printing'); await move('POD-1010', 2, 'printed');
  const h = await call(s, tk, 'GET', '/api/admin/houses'); q = await call(s, tk, 'GET', '/api/admin/queue');
  const send = async (n, p) => { const x = it(n, p); await call(s, tk, 'POST', '/api/admin/items/' + x.id + '/send', { houseId: h.houses[0].id, channel: 'whatsapp', formats: ['pdf', 'preview-pdf'], note: '' }); return x; };
  await send('POD-1010', 1); const c = await send('POD-1015', 1); await call(s, tk, 'POST', '/api/admin/items/' + c.id + '/house-back');
  await call(s, tk, 'POST', '/api/admin/staff', { name: 'أحمد', username: OPS.username, roles: ['operations'], password: OPS.password });
}
const rowOf = (v, num) => v.page.locator('#up-next .queue-row', { hasText: num }).first();
const cardOf = (v, num) => v.page.locator('#current .now-printing', { hasText: num }).first();
const tap = async (v, loc) => { await loc.click(); await v.page.mouse.move(2, 2).catch(() => {}); await wait(v, 700); };
/** Sign out of the lab's shared login and in again as the Operations team member (the shell stays on the page). */
async function asOperations(v) {
  await v.page.evaluate(() => document.getElementById('logout').click()); await v.page.waitForSelector('#login:not([hidden]) #password');
  await v.page.fill('#username', OPS.username); await v.page.fill('#password', OPS.password); await v.page.click('#login button[type=submit]');
  await v.page.waitForSelector('#tab-queue', { state: 'visible' }); await wait(v, 1200); await v.go('queue'); await idle(v); await wait(v, 500);
}

const JOBS = {
  async 'before-desk'(s) { await seedQueue(s); await before(s, 'desk'); }, async 'before-m360'(s) { await seedQueue(s); await before(s, 'm360'); },

  async 'queue-desk'(s) {
    await seedQueue(s);
    const v = await open(s, 'desk', 'ar', { start: 'queue' });
    await v.shot('queue-after.desk.ar', { tall: true, max: 2600 }); await measure(v, 'queue desk');
    await tap(v, rowOf(v, 'POD-1013').locator('[data-toggle-item]')); await v.shot('queue-after-open.desk.ar');
    await press(v, '.na-job [data-jz]'); await v.shot('queue-after-zoom.desk.ar'); await press(v, '.na-zoom [data-zx]'); await press(v, '.na-job [data-na-close]');
    await tap(v, cardOf(v, 'POD-1014').locator('.na-jrow [data-status="printed"]')); await toTop(v, '.gather-head', 90); await v.shot('queue-after-printed.desk.ar');
    await v.close();
  },
  async 'queue-desk2'(s) {
    await seedQueue(s);
    const v = await open(s, 'desk', 'ar', { start: 'queue' });
    await toTop(v, '.gather-head', 90); await tap(v, v.page.locator('#to-ship .gather-card', { hasText: 'POD-1007' }).locator('[data-pack]')); await v.page.locator('dialog.pack-list input').first().check(); await wait(v, 200); await v.shot('queue-after-packing.desk.ar');
    await press(v, 'dialog.pack-list [data-pack-close]'); await v.page.evaluate(() => scrollTo(0, 0));
    await tap(v, cardOf(v, 'POD-1008').locator('[data-na-job]')); await v.shot('queue-after-open-making.desk.ar');
    await tap(v, v.page.locator('.na-job .na-actions [data-send-toggle]')); await v.page.evaluate(() => { const p = document.querySelector('.na-job'); const e = p.querySelector('.na-job-send'); if (e) p.scrollTop = e.offsetTop - 80; }); await wait(v, 300); await v.shot('queue-after-send.desk.ar');
    await v.close();
    const w = await open(s, 'desk', 'ar', { start: 'queue', role: 'operations' }); await asOperations(w); await w.shot('queue-after-operations.desk.ar');
    await tap(w, rowOf(w, 'POD-1013').locator('[data-toggle-item]')); await w.page.evaluate(() => { const d = document.querySelector('.na-job details'); if (d) { d.open = true; d.scrollIntoView({ block: 'center' }); } }); await wait(w, 300); await w.shot('queue-after-open-operations.desk.ar'); await w.close();
  },
  async 'queue-m360'(s) {
    await seedQueue(s);
    const v = await open(s, 'm360', 'ar', { start: 'queue' });
    await v.shot('queue-after.m360.ar', { tall: true, max: 3900 }); await measure(v, 'queue m360');
    await v.shot('queue-after-fold.m360.ar');
    await tap(v, rowOf(v, 'POD-1013').locator('[data-toggle-item]')); await v.shot('queue-after-open.m360.ar'); await measure(v, 'job m360');
    await whole(v, '.na-job', 'queue-after-open-full.m360.ar');
    await press(v, '.na-job [data-jz]'); await v.shot('queue-after-zoom.m360.ar'); await press(v, '.na-zoom [data-zx]'); await press(v, '.na-job [data-na-close]');
    await tap(v, cardOf(v, 'POD-1014').locator('.na-jrow [data-status="printed"]')); await v.page.evaluate(() => scrollTo(0, 0)); await wait(v, 300); await v.shot('queue-after-printed.m360.ar');
    await v.page.evaluate(() => document.querySelectorAll('#toast-root .toast').forEach((e) => e.remove())); await press(v, '#stats .stat-ship'); await wait(v, 900); await v.shot('queue-after-ready.m360.ar');
    await tap(v, v.page.locator('#to-ship .gather-card', { hasText: 'POD-1007' }).locator('[data-pack]')); await v.shot('queue-after-packing.m360.ar'); await measure(v, 'pack m360');
    await v.close();
  },
  async 'queue-en'(s) {
    await seedQueue(s);
    const v = await open(s, 'desk', 'en', { start: 'queue' }); await v.shot('queue-after.desk.en', { tall: true, max: 2600 });
    await tap(v, rowOf(v, 'POD-1013').locator('[data-toggle-item]')); await v.shot('queue-after-open.desk.en'); await v.close();
  },

  // Launch payment: a new order placed through the shop's own API, to be paid by transfer and not paid yet.
  async pay(s) {
    const tk = await token(s); await call(s, tk, 'PUT', '/api/admin/pay-settings', { wallet: '01000000000', instapay: '', holdHours: 24 });
    const post = (u, b) => fetch(s.base + u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
    const d = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Nada' }] } } } })).json();
    const flat = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 30, g: 90, b: 160, alpha: 1 } } }).png().toBuffer();
    for (const name of d.files) { const buf = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await flat(2590, 1049) : await sharp('/home/user/test/public/img/lifestyle/mug.webp').resize(500, 600, { fit: 'cover' }).png().toBuffer(); await fetch(`${s.base}/api/designs/${d.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': d.uploadToken }, body: buf }); }
    await fetch(`${s.base}/api/designs/${d.id}/complete`, { method: 'POST', headers: { 'x-upload-token': d.uploadToken } });
    const q = await (await post('/api/cart/quote', { designIds: [d.id] })).json(); const proofHash = (await (await fetch(`${s.base}/api/designs/${d.id}/proof`)).json()).proofHash;
    const o = await post('/api/orders', { customer: { name: 'ندى فؤاد', phone: '01077788899', governorate: 'cairo', city: 'مدينة نصر', address: '٧ شارع الطيران' }, designIds: [d.id], expectedTotal: q.total, approvals: { [d.id]: { proofHash } }, payWith: 'transfer' });
    console.log('order', o.status, o.status === 201 ? '' : await o.text());
    await seedQueue(s);
    const b = await s.open('desk', 'ar', { shell: false }); await b.shot('queue-before-pay.desk.ar'); await b.close();
    const v = await open(s, 'desk', 'ar', { start: 'queue' }); await v.shot('queue-after-pay-top.desk.ar'); await press(v, '#stats .stat-pay'); await wait(v, 900); await v.shot('queue-after-pay.desk.ar'); await v.close();
    const p = await open(s, 'm360', 'ar', { start: 'queue' }); await press(p, '#stats .stat-pay'); await wait(p, 900); await p.shot('queue-after-pay.m360.ar'); await measure(p, 'pay m360'); await p.close();
  },

  // An empty state: the film list as seeded (no DTF item).
  async empty(s) { const f = await open(s, 'desk', 'ar', { start: 'film' }); await f.shot('film-after-empty.desk.ar'); await f.close(); },

  async 'review-desk'(s) {
    const v = await open(s, 'desk', 'ar', { start: 'review' }); await wait(v, 700);
    await v.shot('review-after.desk.ar', { tall: true, max: 2000 });
    await press(v, '#rv-list .rv-item.na-rv-mine [data-rv-toggle]'); await wait(v, 900); await toTop(v, '#rv-list .rv-item.is-open', 78); await v.shot('review-after-open.desk.ar', { tall: true, max: 2200 }); await v.close();
    const e = await open(s, 'desk', 'en', { start: 'review' }); await wait(e, 700); await press(e, '#rv-list .rv-item.na-rv-mine [data-rv-toggle]'); await wait(e, 900); await e.shot('review-after-open.desk.en', { tall: true, max: 2200 }); await e.close();
  },
  async 'review-m360'(s) {
    const v = await open(s, 'm360', 'ar', { start: 'review' }); await wait(v, 700);
    await v.shot('review-after.m360.ar', { tall: true, max: 2000 }); await measure(v, 'review list m360');
    await press(v, '#rv-list .rv-item.na-rv-mine [data-rv-toggle]'); await wait(v, 900);
    const m = await v.page.evaluate(() => { const r = document.querySelector('#rv-list .rv-item.is-open'); const y = (q) => { const e = r.querySelector(q); return e ? Math.round(e.getBoundingClientRect().top) : null; }; return { checks: y('.rv-aside > .rv-box'), approve: y('[data-rv-act="approve"]'), approveH: Math.round(r.querySelector('[data-rv-act="approve"]').getBoundingClientRect().height), sheet: r.scrollHeight }; });
    console.log('review open m360', JSON.stringify(m)); await measure(v, 'review open m360');
    await v.shot('review-after-open.m360.ar'); await whole(v, '#rv-list .rv-item.is-open', 'review-after-open-full.m360.ar', 3000);
    await press(v, '#rv-list .rv-item.is-open [data-rv-act="changes"]'); await wait(v, 600); await v.shot('review-after-changes.m360.ar');
    await v.close();
  },

  async film(s) {
    await seedFilm(s);
    for (const pf of ['desk', 'm360']) { const b = await s.open(pf, 'ar', { shell: false, start: 'film' }); await wait(b, 600); await b.shot(`film-before.${pf}.ar`, { tall: true, max: 2000 }); await b.close(); }
    const v = await open(s, 'desk', 'ar', { start: 'film' }); await v.shot('film-after.desk.ar'); await measure(v, 'film desk'); await v.close();
    const p = await open(s, 'm360', 'ar', { start: 'film' }); await p.shot('film-after.m360.ar', { tall: true, max: 2000 }); await measure(p, 'film m360'); await p.close();
  },
  async film2(s) {
    await seedFilm(s);
    const e = await open(s, 'desk', 'en', { start: 'film' }); await e.shot('film-after.desk.en'); await e.close();
    const v = await open(s, 'desk', 'ar', { start: 'film' });
    await v.page.locator('#na-film .na-tick input').nth(2).uncheck(); await wait(v, 300);
    await press(v, '[data-f="build"]'); await idle(v); await wait(v, 1200); await v.shot('film-after-built.desk.ar');
    await v.close();
    const b = await s.open('desk', 'ar', { shell: false, start: 'queue' }); await b.close();
  },

  async houses(s) {
    await seedHouses(s);
    for (const pf of ['desk', 'm360']) { const b = await s.open(pf, 'ar', { shell: false, start: 'houses' }); await wait(b, 600); await b.shot(`houses-before.${pf}.ar`, { tall: true, max: pf === 'desk' ? 2600 : 3600 }); const m = await b.page.evaluate(() => ({ h: document.documentElement.scrollHeight, selects: document.querySelectorAll('#house-map select').length })); console.log('houses before', pf, JSON.stringify(m)); await b.close(); }
    const v = await open(s, 'desk', 'ar', { start: 'houses' }); await v.shot('houses-after.desk.ar', { tall: true, max: 2400 }); await measure(v, 'houses desk');
    await press(v, '[data-h="open"][data-id="apparel"]'); await toTop(v, '[data-cat="apparel"]', 150); await v.shot('houses-after-exceptions.desk.ar');
    await v.close();
  },
  async houses2(s) {
    await seedHouses(s);
    const p = await open(s, 'm360', 'ar', { start: 'houses' }); await p.shot('houses-after.m360.ar', { tall: true, max: 3200 }); await measure(p, 'houses m360');
    await press(p, '[data-h="open"][data-id="apparel"]'); await toTop(p, '[data-cat="apparel"]', 76); await p.shot('houses-after-exceptions.m360.ar'); await p.close();
    const v = await open(s, 'desk', 'ar', { start: 'houses' });
    await v.page.selectOption('[data-hg="accessories"]', { index: 1 }); await wait(v, 400); await toTop(v, '#na-map', 90); await v.shot('houses-after-group.desk.ar');
    await v.page.evaluate(() => scrollTo(0, 0)); await press(v, '[data-h="add"]'); await v.page.evaluate(() => scrollTo(0, 0)); await wait(v, 200); await v.shot('houses-after-add.desk.ar'); await press(v, '[data-h="cancel"]');
    await press(v, '[data-h="del"]'); await v.shot('houses-after-delete.desk.ar'); await v.close();
    const e = await open(s, 'desk', 'en', { start: 'houses' }); await e.shot('houses-after.desk.en', { tall: true, max: 2400 }); await e.close();
  },
};

async function before(s, pf) {
  const v = await s.open(pf, 'ar', { shell: false });
  await v.shot(`queue-before.${pf}.ar`, { tall: true, max: pf === 'desk' ? 2400 : 3200 });
  await v.page.locator('#up-next [data-toggle-item]').first().click(); await wait(v, 500);
  await v.page.evaluate(() => { const r = document.querySelector('#up-next .queue-row.is-open'); scrollTo(0, r.getBoundingClientRect().top + scrollY - 70); }); await wait(v, 300);
  await v.shot(`queue-before-open.${pf}.ar`, { tall: pf !== 'desk', max: 2400 });
  await v.go('review'); await v.shot(`review-before.${pf}.ar`, { tall: true, max: 2000 });
  const k = await v.page.evaluate(() => [...document.querySelectorAll('#rv-list .rv-item')].findIndex((a) => a.querySelector('.rv-line .pill').classList.contains('review')));
  await v.page.locator('#rv-list .rv-item [data-rv-toggle]').nth(Math.max(k, 0)).click(); await wait(v, 900);
  await v.page.evaluate(() => { const r = document.querySelector('#rv-list .rv-item.is-open'); scrollTo(0, r.getBoundingClientRect().top + scrollY - 70); }); await wait(v, 300);
  const m = await v.page.evaluate(() => { const r = document.querySelector('#rv-list .rv-item.is-open'); const top = r.getBoundingClientRect().top; const y = (sel) => { const e = r.querySelector(sel); return e ? Math.round(e.getBoundingClientRect().top - top) : null; }; return { height: Math.round(r.getBoundingClientRect().height), checks: y('.rv-box'), note: y('textarea[data-rv-note]'), approve: y('[data-rv-act="approve"]') }; });
  console.log('review open before', pf, JSON.stringify(m));
  await v.shot(`review-before-open.${pf}.ar`, { tall: true, max: pf === 'desk' ? 2200 : 2600 });
  await v.close();
}

(async () => {
  if (!JOBS[job]) { console.log('jobs:', Object.keys(JOBS).join(', ')); return; }
  const s = await session('prod-' + job, out);
  try { await JOBS[job](s); } finally { await s.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
