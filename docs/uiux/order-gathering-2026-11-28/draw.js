// Mock-up only: an order's items kept together in production (queue tab of today's dashboard). Nothing is saved.
const path = require('path'); const fs = require('fs');
const { chromium } = require('playwright'); const { startShop } = require('../tools/shop');
const out = path.join(__dirname, 'out'); fs.mkdirSync(out, { recursive: true });
const CSS = `
.g-chip { display: inline-block; padding: 2px 9px; border-radius: 999px; background: #eef1f6; color: #2b3140; font-size: 13px; font-weight: 700; margin-inline-start: 6px; }
.g-chip.box { background: #fff1c2; color: #6b4a00; } .g-chip.done { background: #dcf3e4; color: #0f5c2e; } .g-chip.out { background: #e7ecff; color: #1f3a8a; }
.g-flash { margin: 0 0 12px; padding: 12px 16px; border-radius: 12px; border: 1.5px solid #7fc79b; background: #eaf7ef; font-size: 15px; display: flex; flex-wrap: wrap; gap: 6px 14px; align-items: center; justify-content: space-between; }
.g-flash .btn { min-height: 44px; }
.g-order { border: 1.5px solid #c9ced8; border-radius: 12px; background: #fff; padding: 14px 16px; display: grid; gap: 10px; margin-bottom: 12px; }
.g-order.done { border-color: #7fc79b; background: #f3fbf6; } .g-order.stuck { border-color: #e2b93b; background: #fffaf0; }
.g-head { display: flex; flex-wrap: wrap; gap: 6px 12px; align-items: center; justify-content: space-between; }
.g-head h3 { margin: 0; font-size: 17px; } .g-head .muted { font-size: 14px; }
.g-items { display: grid; gap: 8px; }
.g-item { display: flex; gap: 10px; align-items: center; font-size: 14.5px; }
.g-item img { width: 44px; height: 44px; border-radius: 8px; object-fit: cover; flex: 0 0 auto; }
.g-item .st { margin-inline-start: auto; font-weight: 700; white-space: nowrap; }
.g-ok { color: #15803d; } .g-wait { color: #8a5a00; }
.g-actions { display: flex; flex-wrap: wrap; gap: 8px; } .g-actions .btn { min-height: 44px; }
.g-note { font-size: 14px; color: #4a5160; margin: 0; }
.g-pack { border: 1px dashed #8a93a3; border-radius: 10px; padding: 12px 14px; background: #fff; display: grid; gap: 8px; font-size: 14.5px; }
.g-pack h4 { margin: 0; font-size: 16px; } .g-pack label { display: flex; gap: 10px; align-items: center; min-height: 44px; } .g-pack input { width: 22px; height: 22px; }
@media (max-width: 700px) { .g-item .st { white-space: normal; text-align: end; } }
`;
function mock(ar) {
  const T = (a, e) => (ar ? a : e);
  const row = (img, name, pillCls, pillText, line, chips, btns) => `<div class="card queue-row"><img src="${img}" alt=""><div><strong>${name}</strong> <span class="pill ${pillCls}">${pillText}</span>${chips}<div class="muted small">${line}</div></div><div class="queue-actions">${btns}</div></div>`;
  const b = (t, primary) => `<button class="btn btn-sm${primary ? ' btn-primary' : ''}" type="button">${t}</button>`;
  const details = b(T('التفاصيل والملفات', 'Details and files')); const send = b(T('📤 إرسال للمطبعة', '📤 Send to printing house'));
  const printing = row('/img/lifestyle/tshirt.webp', T('تيشيرت كلاسيك', 'Classic T-Shirt'), 'printing', T('قيد الطباعة', 'Printing'), T('POD-1007، منتج ٣ من ٣، أبيض، L، الأمام', 'POD-1007, item 3 of 3, White, L, Front'),
    `<span class="g-chip box">${T('طلب POD-1007 · ٢ من ٣ خلصوا · رف ٧', 'Order POD-1007 · 2 of 3 finished · Shelf 7')}</span>`, details + b(T('تمت الطباعة', 'Mark as printed'), true));
  const waiting = [
    row('/img/lifestyle/mug.webp', T('مج سيراميك', 'Ceramic Mug'), 'queued', T('في الانتظار', 'Waiting'), T('POD-1009، منتج ١ من ١، أبيض، ٣٢٥ مل', 'POD-1009, item 1 of 1, White, 11 oz'), `<span class="g-chip">${T('قطعة واحدة: تتشحن أول ما تخلص', 'One item: ships as soon as it is finished')}</span>`, details + send + b(T('ابدأ الطباعة', 'Start printing'), true)),
    row('/img/lifestyle/tote.webp', T('شنطة قماش', 'Canvas Tote Bag'), 'queued', T('في الانتظار', 'Waiting'), T('POD-1012، منتج ١ من ٢، طبيعي', 'POD-1012, item 1 of 2, Natural'), `<span class="g-chip box">${T('طلب POD-1012 · ٠ من ٢ خلصوا', 'Order POD-1012 · 0 of 2 finished')}</span>`, details + send + b(T('ابدأ الطباعة', 'Start printing'), true)),
    row('/img/lifestyle/calligraphy.webp', T('لوحة كاليجرافي خشب', 'Wooden calligraphy board'), 'printing', T('عند المطبعة', 'At the printing house'), T('POD-1012، منتج ٢ من ٢ · مطبعة النور، اتبعت ٢٦ نوفمبر', 'POD-1012, item 2 of 2 · Al Nour, sent 26 Nov'), `<span class="g-chip out">${T('برّه من يومين', 'Out for 2 days')}</span>`, details + b(T('استلمته من المطبعة', 'It came back'), true)),
    row('/img/lifestyle/cushion.webp', T('خدادية', 'Cushion'), 'printing', T('رجع من المطبعة: محتاج فحص', 'Back from the printing house: to check'), T('POD-1014، منتج ٢ من ٢ · مطبعة النور، رجع النهارده', 'POD-1014, item 2 of 2 · Al Nour, back today'), `<span class="g-chip box">${T('طلب POD-1014 · ١ من ٢ خلصوا · رف ٢', 'Order POD-1014 · 1 of 2 finished · Shelf 2')}</span>`, details + b(T('فيه مشكلة: يتعاد', 'Problem: redo it')) + b(T('سليم: خلص', 'Checked: finished'), true)),
  ].join('');
  const item = (img, name, spec, cls, st) => `<div class="g-item"><img src="${img}" alt=""><span><b>${name}</b><br><span class="muted small">${spec}</span></span><span class="st ${cls}">${st}</span></div>`;
  const onShelf = T('✓ على الرف', '✓ On the shelf');
  const flash = `<div class="g-flash"><span>✓ <b>${T('تيشيرت كلاسيك خلص. حطّه على رف ٧.', 'Classic T-Shirt is finished. Put it on Shelf 7.')}</b> ${T('طلب POD-1007 كمل: ٣ من ٣، جهّزه للشحن.', 'Order POD-1007 is complete: 3 of 3, pack it.')}</span><button type="button" class="btn btn-sm">${T('تراجع', 'Undo')}</button></div>`;
  const done = `<div class="g-order done"><div class="g-head"><h3>POD-1007 · ${T('منى علي، القاهرة', 'Mona Ali, Cairo')} <span class="g-chip done">${T('كمل ٣ من ٣', 'Complete: 3 of 3')}</span><span class="g-chip box">${T('رف ٧', 'Shelf 7')}</span></h3><span class="muted">${T('توصيل عادي · الاستلام المتوقع: الخميس، ٣ ديسمبر', 'Standard · expected by Thursday 3 December')}</span></div>
    <div class="g-items">${item('/img/lifestyle/mug.webp', T('مج سيراميك', 'Ceramic Mug'), T('أبيض، ٣٢٥ مل', 'White, 11 oz'), 'g-ok', onShelf)}${item('/img/lifestyle/magicmug.webp', T('مج سحري', 'Magic Mug'), T('٣٢٥ مل', '11 oz'), 'g-ok', onShelf)}${item('/img/lifestyle/tshirt.webp', T('تيشيرت كلاسيك', 'Classic T-Shirt'), T('أبيض، L', 'White, L'), 'g-ok', onShelf)}</div>
    <div class="g-actions"><button type="button" class="btn btn-primary">${T('سجّل الشحن (شركة ورقم التتبع)', 'Record shipping (courier and tracking)')}</button><button type="button" class="btn">${T('قائمة التعبئة', 'Packing list')}</button></div>
    <div class="g-pack"><h4>${T('قائمة التعبئة · POD-1007 · رف ٧ · ٣ قطع', 'Packing list · POD-1007 · Shelf 7 · 3 items')}</h4><span>${T('منى علي · 01012345678 · ١٢ شارع عباس العقاد، مدينة نصر، القاهرة', 'Mona Ali · 01012345678 · 12 Abbas El Akkad St, Nasr City, Cairo')}</span>
      <label><input type="checkbox" checked>${T('مج سيراميك، أبيض، ٣٢٥ مل', 'Ceramic Mug, White, 11 oz')}</label><label><input type="checkbox" checked>${T('مج سحري، ٣٢٥ مل', 'Magic Mug, 11 oz')}</label><label><input type="checkbox">${T('تيشيرت كلاسيك، أبيض، L', 'Classic T-Shirt, White, L')}</label>
      <div class="g-actions"><button type="button" class="btn btn-sm">${T('اطبع القائمة', 'Print the list')}</button></div></div></div>`;
  const stuck = `<div class="g-order stuck"><div class="g-head"><h3>POD-1012 · ${T('أحمد سمير، الجيزة', 'Ahmed Samir, Giza')} <span class="g-chip box">${T('١ من ٢ · رف ٤', '1 of 2 · Shelf 4')}</span></h3><span class="muted g-wait"><b>${T('مستني قطعة واحدة من يومين', 'Waiting for one item for 2 days')}</b></span></div>
    <div class="g-items">${item('/img/lifestyle/tote.webp', T('شنطة قماش', 'Canvas Tote Bag'), T('طبيعي', 'Natural'), 'g-ok', onShelf)}${item('/img/lifestyle/calligraphy.webp', T('لوحة كاليجرافي خشب', 'Wooden calligraphy board'), T('مطبعة النور، اتبعت ٢٦ نوفمبر', 'Al Nour, sent 26 Nov'), 'g-wait', T('عند المطبعة', 'At the printing house'))}</div>
    <p class="g-note">${T('الطلب بيتشحن لما كل القطع تخلص.', 'The order ships when every item is finished.')}</p></div>`;
  const single = `<div class="g-order done"><div class="g-head"><h3>POD-1009 · ${T('سارة محمود، الإسكندرية', 'Sara Mahmoud, Alexandria')} <span class="g-chip done">${T('قطعة واحدة: جاهز', 'One item: ready')}</span></h3><span class="muted">${T('توصيل عادي', 'Standard')}</span></div>
    <div class="g-items">${item('/img/lifestyle/mug.webp', T('مج سيراميك', 'Ceramic Mug'), T('أبيض، ٣٢٥ مل', 'White, 11 oz'), 'g-ok', T('✓ مطبوع', '✓ Printed'))}</div>
    <div class="g-actions"><button type="button" class="btn btn-primary">${T('سجّل الشحن (شركة ورقم التتبع)', 'Record shipping (courier and tracking)')}</button></div></div>`;
  return { printing, waiting, ship: flash + done + stuck + single, shipTitle: T('تجميع وشحن الطلبات', 'Gather and ship orders'), stats: [T('في الانتظار', 'Waiting'), T('قيد الطباعة', 'Printing'), T('طلبات جاهزة للشحن', 'Orders ready to ship'), T('طلبات مستنية قطعة', 'Orders waiting for an item')] };
}
(async () => {
  const shop = await startShop({ prepay: false }); const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [pf, lang, w, h] of [['desk', 'ar', 1366, 800], ['desk', 'en', 1366, 800], ['m360', 'ar', 360, 740]]) {
    const ar = lang === 'ar';
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: pf === 'desk' ? 1 : 2, isMobile: pf !== 'desk', hasTouch: pf !== 'desk', locale: ar ? 'ar-EG' : 'en-GB', serviceWorkers: 'block' });
    await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) {} }, lang);
    const page = await ctx.newPage(); page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 200)));
    await page.goto(shop.base + '/admin', { waitUntil: 'load' }); await page.waitForSelector('#login:not([hidden]) #password'); await page.fill('#password', 'pw-local-only'); await page.click('#login button[type=submit]');
    await page.waitForSelector('#tab-queue', { state: 'visible', timeout: 15000 }); await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(out, `before.${pf}.${lang}.png`), fullPage: true });
    await page.addStyleTag({ content: CSS });
    const info = await page.evaluate((m) => {
      const q = document.getElementById('tab-queue'); const hs = [...q.querySelectorAll('h2')];
      const cur = document.getElementById('current'); if (cur) cur.innerHTML = m.printing;
      document.getElementById('up-next').innerHTML = m.waiting;
      const ts = document.getElementById('to-ship'); ts.innerHTML = m.ship; if (hs[2]) hs[2].textContent = m.shipTitle;
      const cards = [...document.querySelectorAll('#stats > *')]; const nums = ['٢', '١', '٢', '١'];
      cards.forEach((c, i) => { const kids = c.children; if (kids.length >= 2) { kids[0].textContent = document.documentElement.lang === 'en' ? ['2', '1', '2', '1'][i] : nums[i]; kids[1].textContent = m.stats[i]; } });
      const top = Math.round(q.getBoundingClientRect().top + scrollY); const shipTop = Math.round((hs[2] || ts).getBoundingClientRect().top + scrollY);
      return { top, shipTop, bottom: Math.round(q.getBoundingClientRect().bottom + scrollY), sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth, statKids: cards.map((c) => c.children.length) };
    }, mock(ar));
    await page.waitForTimeout(700);
    const b2 = await page.evaluate(() => { const q = document.getElementById('tab-queue'); const hs = [...q.querySelectorAll('h2')]; return { top: Math.round(q.getBoundingClientRect().top + scrollY), shipTop: Math.round((hs[2]).getBoundingClientRect().top + scrollY), bottom: Math.round(q.getBoundingClientRect().bottom + scrollY) }; });
    await page.screenshot({ path: path.join(out, `queue.${pf}.${lang}.png`), fullPage: true, clip: { x: 0, y: b2.top - 10, width: w, height: b2.shipTop - b2.top + 4 } });
    await page.screenshot({ path: path.join(out, `ship.${pf}.${lang}.png`), fullPage: true, clip: { x: 0, y: b2.shipTop - 10, width: w, height: b2.bottom - b2.shipTop + 24 } });
    console.log(pf, lang, 'sideways', info.sideways, JSON.stringify(info.statKids));
    await ctx.close();
  }
  await browser.close(); await shop.close();
})().catch((e) => { console.error(e); process.exit(1); });
