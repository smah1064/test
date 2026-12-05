'use strict';

// #127 in the page: with 50 saved designs on the account, a new design asks which saved one to delete (in the page,
// never the browser's box), and is saved once one is deleted. Nothing is deleted without the customer.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer } = require('./helpers');

test('the account full: «امسح واحد عشان تحفظ ده», the customer picks one, the new design is saved', { timeout: 180000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  let boxes = 0;
  page.on('dialog', (d) => { boxes += 1; d.dismiss().catch(() => {}); });
  try {
    const lib = await (await fetch(`${srv.base}/api/library`)).json();
    const ready = lib.designs.find((d) => (d.products || []).includes('mug')).id;
    await page.goto(`${srv.base}/account`);
    // A signed-in customer with 50 saved mug designs.
    const made = await page.evaluate(async () => {
      const r = await fetch('/api/account/signup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Mona Family', phone: '01055001133', password: 'a-long-password-1' }) });
      if (r.status !== 201) return r.status;
      const body = JSON.stringify({ designs: { front: [{ type: 'i-text', text: 'hi' }] }, colorId: 'white', sizeId: '11oz' });
      for (let i = 0; i < 50; i++) {
        const key = i === 0 ? 'mug' : `mug~slot${String(i + 1).padStart(4, '0')}`;
        const p = await fetch(`/api/account/drafts/${key}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body });
        if (!p.ok) return `${key}: ${p.status}`;
      }
      return 'ok';
    });
    assert.strictEqual(made, 'ok');
    const onAccount = () => page.evaluate(async () => (await (await fetch('/api/account/drafts')).json()).drafts.map((d) => d.key));

    // A new mug design, changed: the account is full, so the page asks.
    await page.goto(`${srv.base}/editor?product=mug&library=${ready}`);
    await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.canvas.getObjects().length > 0, null, { timeout: 60000 });
    await page.evaluate(() => {
      const c = window.__editor.canvas;
      const o = c.getObjects().find((x) => x.type === 'i-text' || x.type === 'textbox') || c.getObjects()[0];
      if (o.text !== undefined) o.set({ text: 'Nadia' }); else o.set({ left: (o.left || 0) + 9 });
      c.fire('object:modified', { target: o });
    });
    await page.waitForSelector('dialog.drafts-full[open]', { timeout: 30000 });
    assert.match(await page.innerText('dialog.drafts-full h2'), /وصلت لأقصى عدد \(٥٠\) من التصميمات المحفوظة: امسح واحد عشان تحفظ ده/);
    assert.strictEqual(await page.locator('dialog.drafts-full [data-full-del]').count(), 50);
    assert.strictEqual((await onAccount()).length, 50, 'nothing deleted by itself');
    const over = await page.evaluate(() => { const d = document.querySelector('dialog.drafts-full'); return d.scrollWidth - d.clientWidth; });
    assert.ok(over <= 1, `the list fits the phone (${over}px)`);

    // The customer deletes one: the new design is saved in its place.
    await page.click('dialog.drafts-full [data-full-del="mug~slot0007"]');
    await page.waitForSelector('dialog.drafts-full', { state: 'detached' });
    let keys = [];
    for (let i = 0; i < 30; i++) { keys = await onAccount(); if (keys.some((k) => /^mug~/.test(k) && !/slot/.test(k))) break; await page.waitForTimeout(500); }
    assert.strictEqual(keys.length, 50);
    assert.ok(!keys.includes('mug~slot0007'), 'the one picked is gone');
    assert.ok(keys.includes('mug'), 'the others stay');
    assert.ok(keys.some((k) => /^mug~/.test(k) && !/slot/.test(k)), 'the new design is on the account');
    assert.strictEqual(boxes, 0, 'asked in the page');
    assert.deepStrictEqual(errors, []);
  } finally {
    await ctx.close();
    await browser.close();
    await srv.close();
  }
});
