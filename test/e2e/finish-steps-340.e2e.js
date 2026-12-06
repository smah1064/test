'use strict';

const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');

const CUSTOMER = { name: 'Laila Samir', phone: '01055556666', governorate: 'cairo', city: 'Maadi', address: '3 Street 9' };
const FIN = { productId: 'letterhead', color: 'white', size: '1000' };
const EDITOR = { editor: { objects: [{ type: 'i-text', text: 'Sara' }] } };
const block = (w, h, c) => sharp({ create: { width: w, height: h, channels: 4, background: c } }).png().toBuffer();

/** A server, its JSON helpers and an admin token. `extra`: createApp options. */
async function boot(extra) {
  const srv = await startServer(extra);
  const json = (url, method, body, headers = {}) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  const login = await (await json('/api/admin/login', 'POST', { password: 'secret' })).json();
  const admin = (url, body) => json(url, 'POST', body, { Authorization: `Bearer ${login.token}` });
  return { srv, json, admin };
}

/** A finished design through the API (gloss layers get a mask: the top half of the print page black). Returns the finished design. */
async function makeDesign(base, body, maskOf) {
  const post = (url, b) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  const r = await post('/api/designs', body);
  assert.strictEqual(r.status, 201, await r.clone().text());
  const created = await r.json();
  const prod = (await (await fetch(`${base}/api/products`)).json()).products.find((p) => p.id === body.productId);
  for (const name of created.files) {
    let data;
    if (name.startsWith('fin-')) {
      const sd = prod.sides.find((s) => s.id === /^fin-.+-([a-z0-9]+)-print\.png$/.exec(name)[1]);
      const bleed = sd.bleedIn || 0;
      const w = Math.round(((sd.printWidthIn || sd.printWidthCm / 2.54) + 2 * bleed) * 100); // (100 ppi: the server only needs the page's shape, test/finishes-340.test.js does the same)
      const h = Math.round((((sd.printWidthIn || sd.printWidthCm / 2.54) * sd.printArea.h) / sd.printArea.w + 2 * bleed) * 100); // (100 ppi: the server only needs the page's shape, test/finishes-340.test.js does the same)
      data = maskOf ? await maskOf(name, w, h, bleed) : await sharp({ create: { width: w, height: h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
        .composite([{ input: await block(w, Math.round(h / 2), { r: 0, g: 0, b: 0, alpha: 1 }), left: 0, top: 0 }]).png().toBuffer();
    } else if (name.endsWith('.svg')) data = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>');
    else data = await block(name.includes('print') ? 1200 : 60, name.includes('print') ? 800 : 40, '#cc3333');
    const put = await fetch(`${base}/api/designs/${created.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': created.uploadToken }, body: data });
    assert.strictEqual(put.status, 204, name);
  }
  const done = await fetch(`${base}/api/designs/${created.id}/complete`, { method: 'POST', headers: { 'x-upload-token': created.uploadToken } });
  assert.strictEqual(done.status, 200, await done.clone().text());
  return done.json();
}

// #340 F3 (parts b and g): the check card when a letterhead with finishes is back from its maker (first in the body: the count,
// the printing, a row per pass with its mask's picture, the edges; no gloss lines in the head) and the remake dialog's
// «المشكلة في إيه؟» (nothing chosen: refused with its sentence; chips 44 px on a phone); then the plan editor of another item: the
// «تشطيبات» kind and the second row of chips per step. Arabic at 360.
const { goTab } = require('./helpers');
const day = (d) => new Date(Date.now() + d * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

test('#340 F3 the check card, the remake\'s «المشكلة في إيه؟» and the plan\'s finishes row (ar 360)', { timeout: 300000 }, async () => {
  const env = await boot({ finishes: true, requireApproval: false });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const order = async () => {
      const d = await makeDesign(env.srv.base, { ...FIN, sides: { front: EDITOR, 'fin-spotuv-front': { parts: 1 }, 'fin-hotfoil-gold-front': { parts: 1 } } });
      const q = await (await env.json('/api/cart/quote', 'POST', { designIds: [d.id] })).json();
      const placed = await env.json('/api/orders', 'POST', { customer: CUSTOMER, designIds: [d.id], expectedTotal: q.total });
      assert.strictEqual(placed.status, 201, await placed.clone().text());
      return (await placed.json()).items[0].id;
    };
    const back = await order();
    const planned = await order();
    const house = await (await env.admin('/api/admin/houses', { name: 'مطبعة النور', whatsapp: '01112223344', prefer: 'whatsapp' })).json();
    const sent = await env.admin(`/api/admin/items/${back}/send`, { houseId: house.id, channel: 'whatsapp', formats: ['pdf'], due: day(3) });
    assert.strictEqual(sent.status, 200, await sent.clone().text());
    assert.strictEqual((await env.admin(`/api/admin/items/${back}/house-back`, {})).status, 200);
    const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true });
    await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(`${env.srv.base}/admin`);
    await page.fill('#password', 'secret');
    await page.click('#login button[type=submit]');
    await page.waitForSelector('#dash:not([hidden])');
    await goTab(page, 'queue');
    await page.waitForSelector(`#tab-queue [data-job-row="${back}"] [data-toggle-item]`, { timeout: 20000 });
    await page.click(`#tab-queue [data-job-row="${back}"] [data-toggle-item]`);
    await page.waitForSelector('#na-panel [data-fin-check]', { timeout: 20000 });
    // First in the body; the head has no gloss lines.
    assert.ok(await page.$eval('#na-panel [data-fin-check]', (c) => c === c.parentElement.firstElementChild), 'the check card is first in the body');
    assert.strictEqual((await page.innerText('#na-panel [data-fin-check] h3')).trim(), 'افحص قبل «سليمة ✓»');
    const lines = await page.$$eval('#na-panel [data-fin-check] li', (ls) => ls.map((l) => l.innerText.replace(/\s+/g, ' ').trim()));
    assert.match(lines[0], /^العدد: /);
    assert.strictEqual(lines[1], 'الطباعة: الألوان والمكان زي الصورة.');
    assert.match(lines[2], /لمعة مسطّحة في مكانها، لمعة متساوية، ومفيش حتت ناقصة\./);
    assert.match(lines[3], /بصمة فويل ذهبي لون الفويل ذهبي، في مكانه، والخطوط الرفيعة كاملة\./);
    assert.strictEqual(lines[4], 'مفيش تشطيب على حواف القص، والقطع مش لازقة في بعض.');
    assert.strictEqual(await page.locator('#na-panel [data-fin-check] .pass-thumb').count(), 2);
    assert.doesNotMatch(await page.innerText('#na-panel .na-panel-head'), /اللمعة: في مكانها/);
    // «فيه مشكلة: يتعاد»: where the problem is.
    await page.click(`#na-panel [data-redo][data-item="${back}"]`);
    await page.waitForSelector('dialog.ask-form [data-ask-checks="where"]');
    const chips = await page.$$eval('dialog.ask-form [data-ask-checks="where"] label', (ls) => ls.map((l) => l.innerText.trim()));
    assert.deepStrictEqual(chips, ['الطباعة', 'لمعة مسطّحة', 'بصمة فويل ذهبي', 'القص', 'العدد']);
    const h = await page.locator('dialog.ask-form [data-ask-checks="where"] label').first().boundingBox();
    assert.ok(h.height >= 44, `44 px to tap (${h.height})`);
    await page.fill('dialog.ask-form [name="reason"]', 'الفويل مش في مكانه');
    await page.click('dialog.ask-form [value="ok"]');
    assert.strictEqual((await page.innerText('dialog.ask-form .ask-form-msg')).trim(), 'اختار المشكلة في إيه.');
    await page.check('dialog.ask-form [name="where"][value="hotfoil-gold"]');
    await page.click('dialog.ask-form [value="ok"]');
    await page.waitForSelector('dialog.ask-form', { state: 'detached' });
    const saved = (await (await env.json('/api/admin/orders', 'GET', undefined, { Authorization: `Bearer ${(await (await env.json('/api/admin/login', 'POST', { password: 'secret' })).json()).token}` })).json()).orders.flatMap((o) => o.items).find((i) => i.id === back);
    assert.deepStrictEqual(saved.redo && saved.redo.where, ['hotfoil-gold']);
    // The plan editor of the other item: «＋ ضيف مرحلة» adds a «تشطيبات» step with the passes row.
    await page.click('#na-panel [data-panel-close]').catch(() => {});
    await page.click(`#tab-queue [data-job-row="${planned}"] [data-toggle-item]`);
    await page.waitForSelector(`#na-panel [data-plan-edit="${planned}"][data-plan-mode="step"]`, { timeout: 20000 });
    assert.match(await page.innerText(`#na-panel [data-plan="${planned}"]`), /هتتبعت كاملة لمطبعة أو ورشة واحدة: الطباعة وكل التشطيبات/);
    await page.click(`#na-panel [data-plan-edit="${planned}"][data-plan-mode="step"]`);
    await page.waitForSelector('dialog.plan-dlg [data-pe-passes="1"]');
    assert.strictEqual(await page.$eval('dialog.plan-dlg [data-pe-proc="1"]', (x) => x.value), 'finish');
    // Step 1 has both passes; step 2 shows them as «في مراحل تانية».
    assert.match(await page.innerText('dialog.plan-dlg [data-pe-elsewhere="1"]'), /في مراحل تانية: لمعة مسطّحة، بصمة فويل ذهبي/);
    await page.uncheck('dialog.plan-dlg [data-pe-pass="0"][value="hotfoil-gold"]');
    await page.check('dialog.plan-dlg [data-pe-pass="1"][value="hotfoil-gold"]');
    await page.click('dialog.plan-dlg [data-pe-save]');
    await page.waitForSelector('dialog.plan-dlg', { state: 'detached', timeout: 20000 });
    assert.deepStrictEqual(errors, []);
  } finally { await browser.close(); await env.srv.close(); }
});
