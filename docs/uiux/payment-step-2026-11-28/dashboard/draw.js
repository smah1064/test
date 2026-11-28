// Mock-up only: the owner's side of the payment cycle in today's dashboard (nothing is saved or sent).
const path = require('path'); const fs = require('fs');
const { chromium } = require('playwright'); const { startShop } = require('../tools/shop');
const out = path.join(__dirname, 'out'); fs.mkdirSync(out, { recursive: true });

const CSS = `
.pm-admin { border: 1.5px solid #e2b93b; background: #fff8e1; border-radius: 12px; padding: 14px 16px; display: grid; gap: 12px; }
.pm-admin.paid { border-color: #7fc79b; background: #eaf7ef; } .pm-admin.off { border-color: #c5cad3; background: #f1f2f5; }
.pm-admin h4 { margin: 0; font-size: 16px; } .pm-admin p { margin: 0; }
.pm-admin .pm-row { display: flex; flex-wrap: wrap; gap: 14px 18px; align-items: flex-start; }
.pm-admin .pm-shot { flex: 0 0 auto; width: 96px; height: 128px; border-radius: 8px; border: 1px solid #c9ced8; background: #fff linear-gradient(180deg, #eef1f6 0 22%, #fff 22% 100%); display: grid; place-items: center; font-size: 12px; color: #4a5160; text-align: center; padding: 6px; box-sizing: border-box; }
.pm-admin .pm-facts { flex: 1 1 220px; display: grid; gap: 4px; font-size: 14.5px; } .pm-admin .pm-facts b { font-size: 16px; }
.pm-admin .pm-act { flex: 1 1 300px; display: grid; gap: 8px; }
.pm-admin .pm-amount { display: flex; gap: 8px; align-items: center; } .pm-admin .pm-amount input { width: 130px; min-height: 44px; font-size: 16px; text-align: center; }
.pm-admin .pm-btns { display: flex; flex-wrap: wrap; gap: 8px; } .pm-admin .pm-btns .btn { min-height: 44px; }
.pm-admin .pm-note { font-size: 14px; padding: 8px 10px; border-radius: 8px; background: #fff; border: 1px dashed #b98a00; }
.pm-admin .pm-note.ok { border-color: #15803d; } .pm-admin .pm-log { font-size: 13.5px; color: #4a5160; }
.pill.pm-check { background: #fff1c2; color: #6b4a00; } .pill.pm-paid { background: #dcf3e4; color: #0f5c2e; } .pill.pm-off { background: #e6e8ee; color: #3d4451; }
.pm-top { margin: 0 0 12px; padding: 12px 16px; border-radius: 12px; border: 1.5px solid #e2b93b; background: #fff8e1; display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; justify-content: space-between; }
.pm-top .btn { min-height: 44px; }
.pm-wallet { margin-top: 8px; padding: 10px 12px; border-radius: 10px; background: #eaf7ef; border: 1px solid #7fc79b; display: grid; gap: 4px; font-size: 14.5px; }
.pm-set { display: grid; gap: 10px; } .pm-set .field input { min-height: 44px; }
`;

function payHtml(state, ar) {
  const T = (a, e) => (ar ? a : e); const M = (n) => (ar ? String(n).replace(/\d/g, (c) => '٠١٢٣٤٥٦٧٨٩'[c]) + ' ج.م.' : 'EGP ' + n);
  const shot = `<div class="pm-shot">${T('صورة التحويل<br>(دوس للتكبير)', 'Transfer screenshot<br>(tap to enlarge)')}</div>`;
  const facts = (left) => `<div class="pm-facts"><span>${T('طريقة الدفع: تحويل فودافون كاش / إنستاباي', 'Paying by: Vodafone Cash / InstaPay transfer')}</span><b>${T('المطلوب: ', 'Due: ')}${M(325)}</b><span>${T('العميل رفع الصورة: ٢٨ نوفمبر، ٩:٥٠ م', 'Screenshot uploaded: 28 Nov, 9:50 pm')}</span><span>${left}</span></div>`;
  const act = (val, note, cls, btn) => `<div class="pm-act"><label class="pm-amount"><span>${T('المبلغ اللي وصل', 'Amount received')}</span><input type="text" inputmode="numeric" value="${val}" dir="ltr"><span>${T('ج.م.', 'EGP')}</span></label>${note ? `<p class="pm-note ${cls || ''}">${note}</p>` : ''}<div class="pm-btns"><button type="button" class="btn btn-primary">${btn}</button><button type="button" class="btn">${T('ما وصلش', 'Not received')}</button></div></div>`;
  const hold = T('محجوز لحد: ٢٩ نوفمبر، ٩:٤٤ م (فاضل ٢٣ ساعة و٥٤ دقيقة)', 'Held until: 29 Nov, 9:44 pm (23 h 54 min left)');
  if (state === 'check') return { pill: ['pm-check', T('تحويل للمراجعة', 'Transfer to check')], html: `<div class="pm-admin"><h4>${T('الدفع: تحويل مستني مراجعتك', 'Payment: a transfer is waiting for your check')}</h4><div class="pm-row">${shot}${facts(hold)}${act(325, T('المبلغ كامل: الطلب هيبقى مدفوع ويدخل قائمة الطباعة.', 'Full amount: the order becomes paid and joins the print queue.'), 'ok', T('وصل ٣٢٥ ج.م.', 'Received EGP 325'))}</div></div>` };
  if (state === 'less') return { pill: ['pm-check', T('تحويل للمراجعة', 'Transfer to check')], html: `<div class="pm-admin"><h4>${T('الدفع: تحويل مستني مراجعتك', 'Payment: a transfer is waiting for your check')}</h4><div class="pm-row">${shot}${facts(hold)}${act(200, T('أقل من المطلوب: هيتسجل ٢٠٠ ج.م.، وفاضل ١٢٥ ج.م. على العميل. الطلب مش هيتطبع، والعميل معاه ٢٤ ساعة جديدة يكمّل.', 'Less than due: EGP 200 is recorded and EGP 125 is left. The order does not print, and the customer gets a fresh 24 hours for the rest.'), '', T('سجّل ٢٠٠ ج.م.', 'Record EGP 200'))}</div></div>` };
  if (state === 'more') return { pill: ['pm-check', T('تحويل للمراجعة', 'Transfer to check')], html: `<div class="pm-admin"><h4>${T('الدفع: تحويل مستني مراجعتك', 'Payment: a transfer is waiting for your check')}</h4><div class="pm-row">${shot}${facts(hold)}${act(350, T('أكتر من المطلوب: الطلب هيبقى مدفوع، والـ٢٥ ج.م. الزيادة هتتحفظ رصيد في محفظة العميل.', 'More than due: the order becomes paid, and the extra EGP 25 is saved as credit in the customer\'s wallet.'), 'ok', T('سجّل ٣٥٠ ج.م.', 'Record EGP 350'))}</div></div>` };
  if (state === 'confirm') return { pill: ['pm-check', T('تحويل للمراجعة', 'Transfer to check')], html: `<div class="pm-admin"><h4>${T('الدفع: تحويل مستني مراجعتك', 'Payment: a transfer is waiting for your check')}</h4><div class="pm-row">${shot}${facts(hold)}<div class="pm-act"><p class="pm-note" style="border-style:solid;border-color:#b3261e"><b>${T('متأكد إن اللي وصل ٣٢٥ ج.م.؟', 'Are you sure EGP 325 arrived?')}</b><br>${T('المبلغ مش بيتغيّر بعد التأكيد، واسمك بيتسجل جنبه.', 'The amount cannot be changed after you confirm, and your name is recorded next to it.')}</p><div class="pm-btns"><button type="button" class="btn btn-primary">${T('أيوه، وصل ٣٢٥ ج.م.', 'Yes, EGP 325 arrived')}</button><button type="button" class="btn">${T('رجوع', 'Back')}</button></div></div></div></div>` };
  if (state === 'approval') return { pill: ['pm-check', T('مستني موافقة صاحب الموقع', 'Waiting for the owner\'s approval')], html: `<div class="pm-admin"><h4>${T('الدفع: المبلغ محتاج موافقة صاحب الموقع', 'Payment: the amount needs the owner\'s approval')}</h4><div class="pm-row">${shot}${facts(hold)}${act(400, T('٤٠٠ ج.م. أكتر من المطلوب بأكتر من ١٠٪. أحمد (فريق) سجّله، ومش هيتحسب غير لما صاحب الموقع يوافق من «الموافقات».', 'EGP 400 is more than 10% over the amount due. Ahmed (team) entered it; it counts only after the owner approves it under "Approvals".'), '', T('ابعته للموافقة', 'Send for approval')).replace(/<button type="button" class="btn">[^<]*<\/button>/, '')}</div></div>` };
  if (state === 'waiting') return { pill: ['pay-pending', T('مستنية الدفع', 'Waiting for payment')], html: `<div class="pm-admin"><h4>${T('الدفع: العميل لسه ما رفعش صورة تحويل', 'Payment: no screenshot from the customer yet')}</h4><div class="pm-row"><div class="pm-facts"><span>${T('طريقة الدفع: تحويل فودافون كاش / إنستاباي', 'Paying by: Vodafone Cash / InstaPay transfer')}</span><b>${T('المطلوب: ', 'Due: ')}${M(325)}</b><span>${hold}</span><span>${T('لو الفلوس وصلتك من غير صورة، سجّلها من هنا برضه.', 'If the money reached you without a screenshot, record it here anyway.')}</span></div>${act('', '', '', T('سجّل تحويل وصل', 'Record a transfer')).replace(/<button type="button" class="btn">[^<]*<\/button>/, '')}</div></div>` };
  if (state === 'paid') return { pill: ['pm-paid', T('مدفوع', 'Paid')], html: `<div class="pm-admin paid"><h4>✓ ${T('اتدفع ٣٢٥ ج.م. بالتحويل', 'Paid EGP 325 by transfer')}</h4><div class="pm-row">${shot}<div class="pm-facts"><span>${T('الطلب دخل قائمة الطباعة. ميعاد التوصيل بيتحسب من دلوقتي: الخميس، ٣ ديسمبر.', 'The order joined the print queue. Delivery counts from now: Thursday 3 December.')}</span><span class="pm-log">${T('أكّده: أحمد (فريق) · ٢٨ نوفمبر، ١٠:٠٥ م', 'Confirmed by: Ahmed (team) · 28 Nov, 10:05 pm')}</span></div></div></div>` };
  if (state === 'expired') return { pill: ['pm-off', T('ملغي: ما اتدفعش', 'Cancelled: not paid')], html: `<div class="pm-admin off"><h4>${T('الطلب اتلغى لوحده: ماوصلش تحويل خلال ٢٤ ساعة', 'The order cancelled itself: no transfer within 24 hours')}</h4><div class="pm-row"><div class="pm-facts"><span>${T('مفيش حاجة اتطبعت. العميل شايف «الطلب اتلغى» وزرار «اطلبه تاني».', 'Nothing was printed. The customer sees "This order was cancelled" and an "Order again" button.')}</span><span>${T('وصلك تحويل متأخر للطلب ده؟ رجّع الطلب وسجّل المبلغ، أو سجّله رصيد في محفظة العميل.', 'A late transfer came for this order? Reopen it and record the amount, or save it as credit in the customer\'s wallet.')}</span></div><div class="pm-act"><div class="pm-btns"><button type="button" class="btn btn-primary">${T('رجّع الطلب وسجّل التحويل', 'Reopen and record the transfer')}</button><button type="button" class="btn">${T('سجّله رصيد للعميل', 'Save it as credit')}</button></div></div></div></div>` };
  return null;
}

(async () => {
  const shop = await startShop({ prepay: true }); const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const jobs = [['desk', 'ar', 1366, 800, ['check', 'confirm', 'less', 'more', 'approval', 'waiting', 'paid', 'expired']], ['desk', 'en', 1366, 800, ['check']], ['m360', 'ar', 360, 740, ['check', 'less']]];
  let seeded = false;
  for (const [pf, lang, w, h, states] of jobs) {
    const ar = lang === 'ar';
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: pf === 'desk' ? 1 : 2, isMobile: pf !== 'desk', hasTouch: pf !== 'desk', locale: ar ? 'ar-EG' : 'en-GB', serviceWorkers: 'block' });
    await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) {} }, lang);
    const page = await ctx.newPage(); page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 200)));
    if (!seeded) {
      await page.goto(`${shop.base}/design?id=xm-trees-plaid-bows&product=mug&color=white`, { waitUntil: 'load' });
      await page.waitForFunction(() => { const i = document.getElementById('dp-img'); const s = document.getElementById('dp-spin'); return i && i.src.startsWith('blob:') && s && s.hidden; }, null, { timeout: 60000 });
      await page.click('#dp-add'); await page.waitForURL(/\/cart/, { timeout: 60000 }); await page.waitForSelector('[data-proof-for] .proof-short', { timeout: 60000 });
      await page.fill('#name', 'منى علي'); await page.fill('#phone', '01012345678'); await page.selectOption('#governorate', 'cairo'); await page.fill('#city', 'مدينة نصر'); await page.fill('#address', '١٢ شارع عباس العقاد');
      await page.click('#place-order'); await page.waitForURL(/\/order/, { timeout: 60000 }); await page.waitForTimeout(600);
      // an account with the same mobile, so the customer shows in the Customers tab
      await page.goto(shop.base + '/account', { waitUntil: 'load' }); await page.waitForSelector('#acct-out:not([hidden])'); await page.click('[data-acct-tab="up"]');
      await page.fill('#up-name', 'منى علي'); await page.fill('#up-phone', '01012345678'); await page.fill('#up-pass', 'local-only-123'); await page.click('#f-up button[type=submit]'); await page.waitForSelector('#acct-in:not([hidden])', { timeout: 15000 });
      seeded = true;
    }
    await page.goto(shop.base + '/admin', { waitUntil: 'load' }); await page.waitForSelector('#login:not([hidden]) #password', { timeout: 15000 });
    await page.fill('#password', 'pw-local-only'); await page.click('#login button[type=submit]'); await page.waitForSelector('[data-tab="orders"]', { state: 'visible', timeout: 15000 });
    await page.addStyleTag({ content: CSS });
    await page.click('[data-tab="orders"]'); await page.waitForSelector('tr.order-row', { timeout: 15000 }); await page.waitForTimeout(600);
    await page.locator('.ship-toggle').first().click(); await page.waitForSelector('.ship-box', { timeout: 10000 }); await page.waitForTimeout(400);
    for (const st of states) {
      const p = payHtml(st, ar);
      await page.evaluate(({ p, ar }) => {
        document.querySelectorAll('.pm-admin, .pm-top').forEach((e) => e.remove());
        const pill = document.querySelector('tr.order-row .pill.pay-pending, tr.order-row .pill.pm-check, tr.order-row .pill.pm-paid, tr.order-row .pill.pm-off');
        if (pill) { pill.className = 'pill ' + p.pill[0]; pill.textContent = p.pill[1]; }
        const eta = [...document.querySelectorAll('tr.order-row td:first-child .muted')].pop();
        if (eta) eta.textContent = /pm-paid/.test(p.pill[0]) ? (ar ? 'الاستلام المتوقع: الخميس، ٣ ديسمبر' : 'Expected by: Thursday 3 December') : /pm-off/.test(p.pill[0]) ? '' : (ar ? 'ميعاد التوصيل: بعد تأكيد الدفع' : 'Delivery date: after payment is confirmed');
        document.querySelectorAll('tr.order-row .pill.queued, .ship-head .pill.queued').forEach((q) => { q.style.display = /pm-off/.test(p.pill[0]) ? 'none' : ''; });
        document.querySelector('.ship-box .ship-head').insertAdjacentHTML('afterend', p.html);
        const top = document.createElement('div'); top.className = 'pm-top';
        top.innerHTML = '<span><b>' + (ar ? 'الدفع:' : 'Payments:') + '</b> ' + (ar ? 'تحويل واحد مستني مراجعتك · طلبين مستنيين الدفع' : '1 transfer to check · 2 orders waiting for payment') + '</span><button type="button" class="btn btn-sm">' + (ar ? 'ورّيني التحويلات' : 'Show the transfers') + '</button>';
        const filters = document.getElementById('order-filters'); if (filters) filters.parentNode.insertBefore(top, filters);
      }, { p, ar });
      await page.waitForTimeout(250);
      const box = await page.evaluate(() => { const a = document.querySelector('.pm-top').getBoundingClientRect(); const r = document.querySelector('tr.order-row').getBoundingClientRect(); const b = document.querySelector('.pm-admin').getBoundingClientRect(); const t = document.querySelector('tr.order-row').closest('table'); const tb = t.getBoundingClientRect(); return { x: Math.max(0, Math.round(tb.left) - 8), w: Math.round(tb.width) + 16, yTop: Math.round(a.top + scrollY), rowTop: Math.round(r.top + scrollY), bottom: Math.round(b.bottom + scrollY), sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
      await page.screenshot({ path: path.join(out, `${st}.${pf}.${lang}.png`), fullPage: true, clip: { x: box.x, y: box.rowTop - 46, width: Math.min(box.w, w - box.x), height: box.bottom - box.rowTop + 46 + 18 } });
      if (st === 'check') await page.screenshot({ path: path.join(out, `top.${pf}.${lang}.png`), fullPage: true, clip: { x: box.x, y: box.yTop - 10, width: Math.min(box.w, w - box.x), height: 84 } });
      console.log(pf, lang, st, 'sideways', box.sideways);
    }
    if (pf === 'desk' && ar) {
      // customers: the wallet; and the settings for transfers
      await page.click('[data-tab="customers"]'); await page.waitForTimeout(1200);
      const ok = await page.evaluate(() => { const item = document.querySelector('#cu-list > *'); if (!item) return false;
        item.insertAdjacentHTML('beforeend', '<div class="pm-wallet"><b>المحفظة: ٢٥ ج.م.</b><span>+ ٢٥ ج.م. · زيادة في تحويل الطلب POD-1001 · ٢٨ نوفمبر</span><span><button type="button" class="link-btn">ضيف أو صحّح رصيد</button> <span class="muted small">(لأصحاب الموقع بس)</span></span></div>'); return true; });
      if (ok) await page.locator('#cu-list > *').first().screenshot({ path: path.join(out, 'wallet.desk.ar.png') }); else { await page.screenshot({ path: path.join(out, 'wallet.desk.ar.png') }); console.log('no customer row'); }
      await page.click('[data-tab="orders"]'); await page.waitForTimeout(600);
      await page.evaluate(() => { const card = document.getElementById('notify-card'); const s = document.createElement('div'); s.className = 'card'; s.id = 'pm-settings'; s.style.cssText = 'padding:16px;margin:0 0 12px';
        s.innerHTML = '<h3 style="margin:0 0 10px;font-size:17px">إعدادات الدفع بالتحويل</h3><div class="pm-set"><div class="field"><label>رقم فودافون كاش اللي بيظهر للعميل</label><input type="text" dir="ltr" placeholder="01xxxxxxxxx"></div><div class="field"><label>عنوان إنستاباي اللي بيظهر للعميل</label><input type="text" dir="ltr" placeholder="name@instapay"></div><div class="field"><label>الطلب اللي ما اتدفعش يتلغى بعد (ساعة)</label><input type="text" dir="ltr" value="24" style="max-width:120px"></div><p class="muted small" style="margin:0">العميل بيشوف: «بنراجع التحويلات خلال ساعات قليلة».</p><div><button type="button" class="btn btn-primary">حفظ</button></div></div>';
        card.parentNode.insertBefore(s, card); });
      await page.locator('#pm-settings').screenshot({ path: path.join(out, 'settings.desk.ar.png') });
    }
    await ctx.close();
  }
  await browser.close(); await shop.close();
})().catch((e) => { console.error(e); process.exit(1); });
