// A week of finance work on a seeded copy of live 7a7a972, through the dashboard as the team would (sample data only).
const path = require('path'); const fs = require('fs');
const { chromium } = require('playwright'); const { startAt } = require('../admin-audit/lab');
const more = require('../adminnew/money/seed-more');
const out = path.join(__dirname, 'flow'); fs.mkdirSync(out, { recursive: true });
const STEP = Number(process.env.STEP || 9);
(async () => {
  const dir = path.join(__dirname, 'data'); fs.rmSync(dir, { recursive: true, force: true }); fs.cpSync(path.join(__dirname, '..', 'admin-audit', 'data', 'seed'), dir, { recursive: true });
  const shop = await startAt(dir); await more(shop.base, { ar: true });
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const sessions = {};
  async function as(user, pf = 'desk') {
    const key = user + pf; if (sessions[key]) return sessions[key];
    const desk = pf === 'desk';
    const ctx = await browser.newContext({ viewport: desk ? { width: 1366, height: 800 } : { width: 360, height: 740 }, deviceScaleFactor: desk ? 1 : 2, isMobile: !desk, hasTouch: !desk, locale: 'ar-EG', serviceWorkers: 'block' });
    await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) {} });
    const page = await ctx.newPage(); page.on('pageerror', (e) => console.log('pageerror', user, String(e).slice(0, 160))); page.on('dialog', (d) => { console.log('BROWSER DIALOG', d.message().slice(0, 100)); d.dismiss(); });
    await page.goto(shop.base + '/admin', { waitUntil: 'load' }); await page.waitForSelector('#login:not([hidden]) #password');
    await page.fill('#username', user); await page.fill('#password', 'local-only-pass-1'); await page.click('#login button[type=submit]');
    await page.waitForSelector('#dash:not([hidden])'); await page.waitForTimeout(1200);
    const s = {
      page,
      tab: async (t) => { await page.evaluate((x) => document.querySelector(`[data-tab="${x}"]`).click(), t); await page.waitForTimeout(1400); await page.evaluate(() => scrollTo(0, 0)); },
      shot: async (n, full = false) => { await page.mouse.move(2, 2).catch(() => {}); await page.waitForTimeout(300); await page.screenshot({ path: path.join(out, n + '.png'), fullPage: full }); console.log('shot', n); },
      dlg: async (vals) => { for (const [k, v] of Object.entries(vals)) { const e = page.locator(`dialog[open] [name="${k}"]`).first(); if (!(await e.count())) { console.log('no field', k); continue; } const tag = await e.evaluate((x) => x.tagName); if (tag === 'SELECT') await e.selectOption({ label: v }).catch(async () => e.selectOption(v)); else await e.fill(String(v)); } },
      ok: async () => { await page.locator('dialog[open] button[type=submit], dialog[open] .btn-primary').last().click(); await page.waitForTimeout(1500); const t = await page.evaluate(() => [...document.querySelectorAll('.toast, .na-toast, dialog[open] .ask-form-msg, dialog[open] [role=alert]')].filter((e) => e.offsetParent !== null).map((e) => e.textContent.trim()).join(' | ')); console.log('  ->', t.slice(0, 200)); },
      fields: async () => console.log((await page.evaluate(() => [...document.querySelectorAll('main input, main select, main textarea, #dash input, #dash select')].filter((e) => e.offsetParent !== null).map((e) => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${e.name ? '[name=' + e.name + ']' : ''}${[...e.attributes].filter((a) => a.name.startsWith('data-')).map((a) => `[${a.name}=${a.value.slice(0, 16)}]`).join('')} list=${e.getAttribute('list') || ''}`))).join('\n')),
    };
    sessions[key] = s; return s;
  }
  const sara = await as('sara');
  // 1. A supplier
  await sara.tab('parties'); await sara.page.click('[data-fin="supplier-new"]'); await sara.page.waitForTimeout(600);
  await sara.dlg({ name: 'مصنع الأمل للمجات', phone: '01011112222', whatsapp: '01011112222', termsDays: '30', note: 'مجات سادة' }); await sara.ok();
  // 2. A material with that supplier's price
  await sara.tab('materials'); await sara.page.click('[data-fin="m-new"]'); await sara.page.waitForTimeout(600);
  await sara.dlg({ name: 'مج سادة أبيض ١١ أونص', unit: 'قطعة', lowAt: '20', 'sup-0': 'مصنع الأمل للمجات', 'price-0': '45' }); await sara.ok();
  await sara.shot('2-materials-one.sara');
  // 3. The purchase bill page
  await sara.tab('parties'); await sara.page.click('[data-fin="bill-new"]'); await sara.page.waitForTimeout(1000);
  await sara.fields();
  if (STEP >= 3) {
    const P = sara.page; const sel = P.locator('#tab-parties select, [data-fin-bill] select').first();
    const sup = P.locator('select').filter({ hasText: 'مصنع الأمل' }).first(); await sup.selectOption({ label: 'مصنع الأمل للمجات' }).catch((e) => console.log('sup', e.message.slice(0, 80)));
    await P.waitForTimeout(500);
    const item = P.locator('input[placeholder*="مج سادة"]').first(); await item.fill('مج سادة'); await P.waitForTimeout(700); await sara.shot('3-bill-typing.sara');
    const sug = P.locator('[role=option], .fin-sug button, datalist option').first(); console.log('suggestions', await P.locator('[role=option], .fin-sug button').count());
    if (await P.locator('[role=option], .fin-sug button').count()) await P.locator('[role=option], .fin-sug button').first().click();
    await P.waitForTimeout(500); await sara.fields();
  }

  const dump = async (P) => console.log('   fields:', (await P.evaluate(() => { const b = document.querySelector('dialog[open]'); return b ? [...b.querySelectorAll('input, select, textarea, button, label, p')].filter((e) => e.offsetParent !== null).map((e) => `${e.tagName.toLowerCase()}${e.name ? '[' + e.name + ']' : ''} "${(e.tagName === 'SELECT' ? [...e.options].map((o) => o.text).join('|') : (e.textContent || e.placeholder || '')).trim().replace(/\s+/g, ' ').slice(0, 70)}"`).join(' ; ') : 'NO DIALOG'; })).slice(0, 1600));
  if (STEP >= 4) {
    const P = sara.page;
    await P.selectOption('select[name="line-0-mat"]', { index: 1 }); await P.waitForTimeout(600);
    console.log('after material:', JSON.stringify(await P.evaluate(() => ({ text: document.querySelector('[name="line-0-text"]').value, unit: document.querySelector('[data-l=unit]').value, price: document.querySelector('[name="line-0-price"]').value }))));
    await P.fill('[name="line-0-qty"]', '100'); if (!(await P.inputValue('[name="line-0-price"]'))) await P.fill('[name="line-0-price"]', '45');
    await P.locator('input[name="fin-mode"]').nth(2).check(); await P.fill('input[name="part"]', '1500'); await P.waitForTimeout(500);
    await sara.shot('4-bill-filled.sara', true);
    const save = P.locator('#tab-parties .btn-primary, [data-fin="bill-save"]').last(); console.log('save button:', await save.textContent());
    await save.click(); await P.waitForTimeout(2000); await sara.shot('5-after-bill.sara', true);
  }
  if (STEP >= 5) {
    const P = sara.page; await sara.tab('parties'); await sara.shot('6-parties-with-bill.sara');
    await P.locator('[data-fin="pay"]').first().click(); await P.waitForTimeout(700); await dump(P); await sara.shot('7-pay-dialog.sara');
    await sara.dlg({ amount: '1000', placeId: 'البنك' }); await sara.ok();
    await P.locator('[data-fin="open"]').first().click(); await P.waitForTimeout(1500); await sara.shot('8-supplier-account.sara', true);
  }
  if (STEP >= 6) {
    const own = await as('sherif'); const P = own.page; await own.tab('cash');
    await P.click('[data-fin="count"][data-place="cash"]'); await P.waitForTimeout(600); await own.dlg({ counted: '12000' }); await own.ok();
    await P.click('[data-fin="count"][data-place="bank"]'); await P.waitForTimeout(600); await own.dlg({ counted: '50000' }); await own.ok();
    await own.shot('9-cash-after-counts.sherif', true);
    const S = sara.page; await sara.tab('cash');
    await S.click('[data-fin="transfer"]'); await S.waitForTimeout(600); await sara.dlg({ from: 'الخزنة (كاش)', to: 'البنك', amount: '6000', fee: '0' }); await sara.ok();
    await S.click('[data-fin="depwd"]'); await S.waitForTimeout(600); await sara.dlg({ kind: 'الإدارة سحبت فلوس', placeId: 'الخزنة (كاش)', amount: '7000', note: 'سحب للبيت' }); await sara.ok();
    await sara.shot('10-cash-book.sara', true);
  }
  if (STEP >= 7) {
    await sara.tab('materials'); await sara.shot('11-materials.sara', true);
    const op = await as('ahmed'); const P = op.page; await op.tab('materials'); await op.shot('12-materials.ahmed', true);
    console.log('ahmed buttons:', JSON.stringify(await P.evaluate(() => [...document.querySelectorAll('#tab-materials button')].filter((e) => e.offsetParent !== null).map((e) => e.textContent.trim().slice(0, 30)))));
    const cnt = P.locator('#tab-materials button', { hasText: 'جرد' }).first(); if (await cnt.count()) { await cnt.click(); await P.waitForTimeout(600); await dump(P); await op.shot('13-stock-count.ahmed'); await op.dlg({ counted: '96', qty: '96' }); await op.ok(); }
    const ws = P.locator('#tab-materials button', { hasText: 'هالك' }).first(); if (await ws.count()) { await ws.click(); await P.waitForTimeout(600); await dump(P); await op.shot('14-waste.ahmed'); await op.dlg({ qty: '2', note: 'اتكسروا في الطباعة' }); await op.ok(); }
    await op.shot('15-materials-after.ahmed', true);
    const S = sara.page; await sara.tab('materials');
    const rec = S.locator('#tab-materials button', { hasText: /خامات|وصفة|ضيف/ }); console.log('recipe buttons:', JSON.stringify(await rec.allTextContents()));
  }
  if (STEP >= 8) {
    const S = sara.page; await sara.tab('parties');
    await S.locator('[data-fin="open"]', { hasText: 'مطبعة النور' }).first().click(); await S.waitForTimeout(1500); await sara.shot('16-house-account.sara', true);
    const np = S.locator('button', { hasText: 'سعر جديد' }).first(); if (await np.count()) { await np.click(); await S.waitForTimeout(700); await dump(S); await sara.shot('17-house-price.sara'); }
  }
  if (STEP >= 9) {
    for (const u of ['sara', 'sherif', 'ahmed']) { const x = await as(u); await x.tab('today'); await x.shot('18-today.' + u, true); }
    const m = await as('sara', 'm360'); await m.tab('parties'); await m.shot('19-parties.m360.sara', true); await m.tab('cash'); await m.shot('20-cash.m360.sara', true); await m.tab('materials'); await m.shot('21-materials.m360.sara', true);
    console.log('m360 sideways', await m.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
  }
  await browser.close(); await shop.close();
})().catch((e) => { console.error(e); process.exit(1); });
