const F = require('./f-lib.js');
const args = process.argv.slice(2); const langs = args.find((a) => /^(ar|en)$/.test(a)) ? [args.find((a) => /^(ar|en)$/.test(a))] : ['ar', 'en'];
const only = args.find((a) => /^p1/.test(a));
const TX = {
  ar: { title: 'شغل فريقنا في اللمعة', help: 'بيظهر للعميل على اختيار «سيب فريقنا يحط اللمعة». مبلغ واحد للقطعة الواحدة، من غير علاقة بالكمية أو عدد الأوجه.', helpTeam: 'بيظهر للعميل على اختيار «سيب فريقنا يحط اللمعة». مبلغ واحد للقطعة الواحدة، من غير علاقة بالكمية أو عدد الأوجه. أي تغيير منك بيستنى موافقة الإدارة.', label: 'أجر وضع اللمعة (ج.م)', empty: 'اكتب الأجر (٠ لو مفيش)', saved: 'اتحفظ الأجر، والموقع بيستخدمه دلوقتي.', zT: 'شغل فريقنا في اللمعة يبقى ببلاش؟', zN: 'الأجر مكتوب فيه صفر: العميل مش هيدفع حاجة مقابل وقت فريقنا.', zOk: 'احفظ وهو ببلاش', tabTeam: 'أسعار التوصيل', teamNote: 'أي تعديل منك على التكاليف أو المصروفات أو أسعار التوصيل بيتبعت للإدارة للموافقة، وبتتابعه من «طلباتي للموافقة». أسعار البيع للإدارة بس.', zNo: 'إلغاء', wait: 'فيه تغيير مستني موافقة الإدارة: أجر اللمعة: ٥٠ ج.م. ← ٦٠ ج.م.', dlvLeadTeam: 'اللي العميل بيدفعه في الطلب، لكل المحافظات. أي تغيير منك بيستنى موافقة الإدارة.', send: 'ابعت للموافقة', save: 'حفظ', wd: 'اسحب الطلب', min: 'اكتب ٠ أو أكتر', v: '٥٠', v60: '٦٠', v0: '٠', neg: '-٥' },
  en: { title: "The team's gloss work", help: 'Shown to the customer on “Let our team place the gloss”. One amount per item, whatever the quantity or the number of sides.', helpTeam: 'Shown to the customer on “Let our team place the gloss”. One amount per item, whatever the quantity or the number of sides. A change from you waits for Management\'s approval.', label: 'Fee for placing the gloss (EGP)', empty: 'Type the fee (0 if there is none)', saved: 'The fee is saved: the site uses it now.', zT: "Make the team's gloss work free?", zN: "The fee is 0: customers pay nothing for our team's time.", zOk: 'Save: it is free', tabTeam: 'Delivery prices', teamNote: "Your changes to costs, expenses and delivery prices go to Management for approval; follow them under \"My requests\". Selling prices are Management's alone.", zNo: 'Cancel', wait: 'A change waits for Management: Gloss fee: EGP 50 → EGP 60', dlvLeadTeam: "What the customer pays at checkout, for every governorate. A change from you waits for Management's approval.", send: 'Send for approval', save: 'Save', wd: 'Withdraw', min: 'Type 0 or more', v: '50', v60: '60', v0: '0', neg: '-5' }
};
const PREP = async (page, tx, o) => {
  await page.evaluate(({ tx, o }) => {
    // the test copy's own warnings and the sign-in row of the side menu are not part of the design
    document.querySelectorAll('div, p').forEach((e) => { if (e.children.length < 4 && /ADMIN_PASSWORD|دخول الطوارئ|emergency/i.test(e.textContent) && !e.closest('nav, aside') && e.textContent.length < 400) e.style.display = 'none'; });
    document.querySelectorAll('aside *, nav *').forEach((e) => { if (e.children.length === 0 && /دخول الطوارئ|emergency/i.test(e.textContent)) { (e.closest('a, button, div') || e).style.visibility = 'hidden'; } });
    if (!o.after) return;
    const grid = document.querySelector('#acc-settings .acc-two');
    const staff = o.role === 'finance' || o.role === 'view';
    if (staff) { document.getElementById('acc-settings-full').textContent = tx.tabTeam; const sh = document.getElementById('acc-settings-short'); if (sh) sh.textContent = tx.tabTeam; const tn = document.getElementById('acc-team-note'); tn.hidden = false; tn.textContent = tx.teamNote; document.getElementById('acc-pay').hidden = true; document.querySelectorAll('.acc-part').forEach((b) => { if (/الإدارة بس|Management only/.test(b.textContent)) b.style.display = 'none'; }); }
    const f = document.createElement('form'); f.className = 'na-card na-form acc-dlv'; f.id = 'acc-gfee'; f.noValidate = true;
    f.innerHTML = `<div><h2 class="na-h2">${tx.title}</h2><p class="acc-sub">${o.role === 'finance' ? tx.helpTeam : tx.help}</p></div>
      <div id="gfee-wait" ${o.wait ? '' : 'hidden'}>${o.wait ? `<p class="na-note warn acc-wait-line"><span>${tx.wait}</span> <button class="btn btn-sm" type="button">${tx.wd}</button></p>` : ''}</div>
      <label for="gfee-fee"><span>${tx.label}</span><input type="text" inputmode="decimal" autocomplete="off" id="gfee-fee" data-num data-need data-min="0" data-max="1000" dir="ltr" value="${o.val !== undefined ? o.val : tx.v}" ${o.role === 'view' ? 'disabled' : ''}></label>
      <div class="acc-form-end"><button class="btn btn-primary" type="submit" id="gfee-save" ${o.role === 'view' ? 'hidden' : ''}>${o.role === 'finance' ? tx.send : tx.save}</button></div>`;
    grid.appendChild(f);
    if (o.stack) { const w = document.createElement('div'); w.style.cssText = 'display:grid;gap:16px;align-content:start;min-width:0'; const d = document.getElementById('acc-dlv'); d.before(w); w.appendChild(d); w.appendChild(f); }
    if (o.role === 'finance') { document.getElementById('dlvp-save').textContent = tx.send; document.getElementById('dlvp-help').textContent = tx.dlvLeadTeam; }
    if (o.role === 'view') { ['dlvp-flat', 'dlvp-free', 'dlvp-express'].forEach((id) => { document.getElementById(id).disabled = true; }); document.getElementById('dlvp-save').hidden = true; }
  }, { tx, o });
};
const bubble = (tx, msg) => `(() => { const i = document.getElementById('gfee-fee'); i.focus(); const r = i.getBoundingClientRect(); const b = document.createElement('div'); b.setAttribute('role', 'alert');
  b.style.cssText = 'position:fixed;z-index:60;left:' + (r.left + 18) + 'px;top:' + (r.bottom + 12) + 'px;background:#fff;border:1px solid #c7c7c7;border-radius:4px;box-shadow:0 2px 8px rgba(0,0,0,.25);padding:8px 12px 8px 36px;font-size:14px;color:#222;max-width:300px;line-height:1.5';
  b.innerHTML = '<span style="position:absolute;left:10px;top:9px;width:18px;height:18px;border-radius:3px;background:#f0a020;color:#fff;font-weight:700;text-align:center;line-height:18px;font-size:13px">!</span>' + ${JSON.stringify(msg)};
  const a = document.createElement('div'); a.style.cssText = 'position:absolute;left:20px;top:-7px;width:12px;height:12px;background:#fff;border-left:1px solid #c7c7c7;border-top:1px solid #c7c7c7;transform:rotate(45deg)'; b.appendChild(a); document.body.appendChild(b); })()`;
const toast = (txt) => `(() => { const t = document.createElement('div'); t.className = 'na-toast'; t.setAttribute('role', 'status'); t.innerHTML = '<span>' + ${JSON.stringify(txt)} + '</span>'; document.body.appendChild(t); })()`;
(async () => {
  const b = await F.chromium.launch();
  for (const lang of langs) {
    const tx = TX[lang];
    const frames = [
      ['p1a-before', { after: false, title: true }, 1366, 900],
      ['p1b-after', { after: true, role: 'owner', toast: true }, 1366, 1330],
      ['p1b-stacked', { title: true, after: true, role: 'owner', stack: true, toast: true }, 1366, 1100],
      ['p1c-finance-send', { title: true, stack: true, after: true, role: 'finance', val: tx.v60 }, 1366, 1150],
      ['p1c-finance-waiting', { title: true, stack: true, after: true, role: 'finance', val: tx.v60, wait: true }, 1366, 1150],
      ['p1c-view-only', { title: true, stack: true, after: true, role: 'view' }, 1366, 1150],
      ['p1d-empty', { stack: true, after: true, role: 'owner', val: '', err: tx.empty }, 1366, 1250],
      ['p1d-negative', { stack: true, after: true, role: 'owner', val: tx.neg, err: tx.min }, 1366, 1250],
      ['p1d-zero', { stack: true, after: true, role: 'owner', val: tx.v0, zero: true }, 1366, 1250],
      ['p1e-phone', { stack: true, after: true, role: 'owner' }, 360, 780]
    ];
    for (const [name, o, w, h] of frames) {
      if (only && !name.startsWith(only)) continue;
      const page = await F.ctxPage(b, { lang, w, h, dsf: w < 500 ? 2 : 1 });
      await F.adminAccounts(page, 'settings'); await page.waitForTimeout(600);
      await PREP(page, tx, o);
      if (o.zero) {
        await page.fill('#dlvp-free', lang === 'ar' ? '٠' : '0'); await page.click('#dlvp-save'); await page.waitForTimeout(800);
        await page.evaluate(({ tx, lang }) => {
          const d = document.querySelector('dialog[open], .na-modal, [role=dialog]'); if (!d) return;
          const h = d.querySelector('h2, h3'); if (h) h.textContent = tx.zT;
          const ps = [...d.querySelectorAll('p')]; if (ps[0]) ps[0].textContent = tx.zN;
          const bs = [...d.querySelectorAll('button')]; bs.forEach((x) => { if (x.classList.contains('btn-primary')) x.textContent = tx.zOk; else x.textContent = tx.zNo; });
          document.getElementById('dlvp-free').value = lang === 'ar' ? '١٥٠٠' : '1500';
        }, { tx, lang });
      }
      if (w >= 500 && o.title) {
        await page.evaluate(() => { const h = document.querySelector('#tab-accounts h1, #tab-accounts .na-h1') || document.querySelector('#tab-accounts h2'); window.scrollTo(0, Math.max(0, Math.round(h.getBoundingClientRect().top + scrollY - 70))); });
      } else if (w >= 500) {
        const y = await page.evaluate(() => { const e = document.querySelector('#acc-settings'); const t = [...document.querySelectorAll('.acc-part')][0]; return Math.max(0, Math.round((t || e).getBoundingClientRect().top + scrollY - 70)); });
        await page.evaluate((y) => window.scrollTo(0, y), y);
      } else {
        await page.evaluate(() => { const e = document.getElementById('acc-gfee'); if (e) window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 150); });
      }
      if (o.err !== undefined) await page.evaluate(bubble(tx, o.err));
      if (o.toast) await page.evaluate(toast(tx.saved));
      await page.waitForTimeout(400);
      const m = await page.evaluate(() => { const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; }; const i = document.getElementById('gfee-fee'), a = document.getElementById('acc-gfee'), d = document.getElementById('acc-dlv'); const cs = i && getComputedStyle(i); return { sw: document.documentElement.scrollWidth, input: r(i), font: cs && cs.fontSize, btn: r(document.getElementById('gfee-save')), card: r(a), gap: a && d ? Math.round(a.getBoundingClientRect().top - d.getBoundingClientRect().bottom) : null, sideBySide: a && d ? Math.abs(a.getBoundingClientRect().top - d.getBoundingClientRect().top) < 2 : null }; });
      console.log(lang, name, JSON.stringify(m));
      await F.save(page, `${name}-${lang}-${w}`);
      await page.context().close();
    }
  }
  await b.close();
})();
