const path = require('path'); const fs = require('fs'); const sharp = require('sharp'); const { chromium } = require('playwright'); const { startAt } = require('./lab'); const { startShop } = require('./shop');
const out = path.join(__dirname, 'out'); const notes = [];
const VIEWS = ['home', 'items', 'in', 'out', 'ws', 'count', 'buy', 'qr', 'rep'];
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = async (vp, lang) => { const c = await browser.newContext({ ...(vp === 'desk' ? { viewport: { width: 1366, height: 800 } } : { viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), locale: lang === 'ar' ? 'ar-EG' : 'en-GB', serviceWorkers: 'block' }); await c.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) {} }, lang); const p = await c.newPage(); p.on('pageerror', (e) => notes.push('pageerror ' + String(e).slice(0, 160))); return { c, p }; };
  const squeezed = (p) => p.evaluate(() => { const R = document.getElementById('tab-warehouse') || document.body; const bad = []; for (const b of R.querySelectorAll('button, a.btn, .btn, th, label')) { if (!b.offsetParent) continue; const r = b.getBoundingClientRect(); if (!r.width) continue; if (b.scrollWidth > b.clientWidth + 2) bad.push(`${b.textContent.trim().slice(0, 24)}(${Math.round(r.width)}px)`); const cs = getComputedStyle(b); const lh = parseFloat(cs.lineHeight) || 18; const t = b.textContent.trim(); if (b.tagName === 'BUTTON' && t.length < 14 && t.indexOf(' ') > 0 && r.height > lh * 2.6 + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom)) bad.push(`wraps: ${t}`); } return bad.slice(0, 6).join(' | ') || 'none'; });
  // Warehouse (E's data)
  { const dir = path.join(__dirname, 'data'); fs.rmSync(dir, { recursive: true, force: true }); fs.cpSync(path.join(__dirname, '..', 'agents', 'E', 'data', 'shop'), dir, { recursive: true });
    const shop = await startAt(dir);
    for (const [vp, lang] of [['m360', 'ar'], ['m360', 'en'], ['desk', 'ar']]) {
      const { c, p } = await ctx(vp, lang); await p.goto(shop.base + '/admin'); await p.waitForSelector('#login:not([hidden]) #password'); await p.fill('#username', 'sherif'); await p.fill('#password', 'local-only-pass-1'); await p.click('#login button[type=submit]'); await p.waitForSelector('#dash:not([hidden])'); await p.waitForTimeout(1500);
      await p.evaluate(() => document.querySelector('[data-tab="warehouse"]').click()); await p.waitForTimeout(2200);
      for (const v of VIEWS) {
        const ok = await p.evaluate((v) => { const b = [...document.querySelectorAll(`#tab-warehouse .parts [data-wh-view="${v}"], #tab-warehouse [role="tab"][data-wh-view="${v}"]`)][0]; if (b) { b.click(); return true; } return false; }, v);
        if (!ok) { notes.push(`${vp}.${lang} ${v}: no tab`); continue; }
        await p.waitForTimeout(1800); await p.evaluate(() => window.scrollTo(0, 0));
        const tag = `wh.${v}.${vp}.${lang}`; await p.screenshot({ path: path.join(out, tag + '.png'), fullPage: true });
        notes.push(`${tag} sideways=${await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)} h=${await p.evaluate(() => document.documentElement.scrollHeight)} squeezed=${await squeezed(p)}`);
      }
      await c.close();
    }
    await shop.close(); fs.rmSync(dir, { recursive: true, force: true }); }
  // #150: job card and order panel codes
  { const shop = await startShop({}); const base = shop.base;
    const post = (u, b, tok) => fetch(base + u, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}) }, body: JSON.stringify(b) });
    const own = (await (await post('/api/admin/login', { password: 'pw-local-only' })).json()).token;
    await fetch(base + '/api/admin/pay-settings', { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + own }, body: JSON.stringify({ wallet: '01012345678', instapay: 'ebda3@instapay', holdHours: 48 }) });
    const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
    const qtys = []; for (const col of ['white', 'black']) for (const s of ['S', 'M', 'L', 'XL', '2XL']) qtys.push({ color: col, size: s, qty: 3 + qtys.length });
    const r = await (await post('/api/designs', { productId: 'tshirt', color: 'white', size: 'M', quantities: qtys, sides: { front: { editor: { objects: [{ type: 'i-text', text: 'فريق' }] } } } })).json();
    for (const f of r.files) await fetch(`${base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await art(3600, 4800) : await art(60, 72) });
    await fetch(`${base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
    const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json(); const proof = (await (await fetch(`${base}/api/designs/${r.id}/proof`)).json()).proofHash;
    const o = await (await post('/api/orders', { customer: { name: 'منى علي', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash: proof } }, payWith: 'transfer' })).json();
    await fetch(`${base}/api/admin/orders/${o.id}/payment`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${own}` }, body: JSON.stringify({ status: 'paid' }) });
    const it = o.items[0]; if (it.status === 'review') await post(`/api/admin/items/${it.id}/review`, { action: 'approve' }, own);
    await fetch(`${base}/api/admin/items/${it.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${own}` }, body: JSON.stringify({ status: 'queued' }) });
    for (const [vp, lang] of [['m360', 'ar'], ['m360', 'en'], ['desk', 'ar']]) {
      const { c, p } = await ctx(vp, lang); await p.goto(base + '/admin'); await p.fill('#password', 'pw-local-only'); await p.click('#login button[type=submit]'); await p.waitForSelector('#dash:not([hidden])'); await p.waitForTimeout(1500);
      await p.evaluate(() => document.querySelector('[data-tab="queue"]').click()); await p.waitForTimeout(1800);
      const tg = await p.$(`[data-job-row="${it.id}"] [data-toggle-item]`); if (tg) { await tg.click(); await p.waitForTimeout(1800); const tb = await p.$('#na-panel .qty-prod, #na-panel table'); if (tb) { await tb.scrollIntoViewIfNeeded(); await p.waitForTimeout(300); await tb.screenshot({ path: path.join(out, `jc.${vp}.${lang}.png`) }); } notes.push(`jc ${vp} ${lang} old block=${await p.evaluate(() => !![...document.querySelectorAll('#na-panel dt')].find((d) => /الكود|Code/.test(d.textContent)))}`); await p.keyboard.press('Escape'); await p.waitForTimeout(600); }
      await p.evaluate(() => document.querySelector('[data-tab="orders"]').click()); await p.waitForTimeout(1500);
      const ob = p.locator('button', { hasText: lang === 'ar' ? 'افتح الطلب' : 'Open the order' }).first(); if (await ob.count()) { await ob.click(); await p.waitForTimeout(1800); const li = await p.$('#na-panel .qty-prod, #na-panel li'); if (li) { await li.scrollIntoViewIfNeeded(); await p.waitForTimeout(300); await p.screenshot({ path: path.join(out, `op.${vp}.${lang}.png`) }); } }
      if (vp === 'desk') { await p.keyboard.press('Escape'); await p.fill('#na-q', '1001-02-02'); await p.waitForTimeout(1500); await p.screenshot({ path: path.join(out, `search.${vp}.${lang}.png`) }); notes.push('search: ' + (await p.evaluate(() => document.getElementById('na-results').innerText)).replace(/\s+/g, ' ').slice(0, 200)); }
      await c.close();
    }
    await shop.close(); }
  fs.writeFileSync(path.join(out, 'notes.txt'), notes.join('\n')); console.log(notes.join('\n')); await browser.close();
})().catch((e) => { console.error(e); console.log(notes.join('\n')); process.exit(1); });
