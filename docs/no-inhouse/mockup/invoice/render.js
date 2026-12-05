'use strict';
// Draws the N-7 pictures (docs/no-inhouse/plan.md §2 "The printer's or workshop's invoice…", §3.3 point 4) inside the
// real dashboard, with the real finance styles, for Management's approval (stage 0). Nothing of the site changes.
// Run (with the browser lock): node docs/no-inhouse/mockup/invoice/render.js
//  → docs/no-inhouse/pictures/ni-7-before-account-ar-1366.png, ni-7a-invoice-<ar|en>-<1366|360>.png,
//    ni-7b-expense-<ar|en>-<1366|360>.png
const path = require('path');
const fs = require('fs');
const { loadPlaywright, startServer, goTab } = require('../../../../test/e2e/helpers');
const { seed } = require('./seed');
const k = require('./sheet');

const OUT = path.join(__dirname, '..', '..', 'pictures');

/** Hide what the real dashboard shows around a picture (banners, the phone's bottom bar), as the warehouse pictures do. */
const tidy = () => {
  for (const id of ['emergency-bar', 'weak-pw', 'na-bottom']) { const x = document.getElementById(id); if (x) x.hidden = true; }
  for (const x of document.querySelectorAll('.weak-pw, [data-weak-pw]')) x.hidden = true;
};

async function sideways(page, what) {
  const wide = await page.evaluate(() => {
    const d = document.documentElement.scrollWidth - document.documentElement.clientWidth;
    const b = document.querySelector('dialog .fin-sheet-body');
    return Math.max(d, b ? b.scrollWidth - b.clientWidth : 0);
  });
  if (wide > 1) console.error(`!! ${what}: ${wide}px sideways`);
}

async function openAccount(page, partyId) {
  await goTab(page, 'parties');
  await page.waitForSelector('#tab-parties [data-fin-screen="list"]');
  await page.click(`#tab-parties [data-fin-party="${partyId}"] .fin-name`);
  await page.waitForSelector('#tab-parties [data-fin-screen="account"] [data-fin-jobs]');
  await page.waitForTimeout(300);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    for (const lang of ['ar', 'en']) {
      const srv = await startServer();
      try {
        const { partyId } = await seed(srv, lang);
        // A few of this month's expenses, one of them of the type that closes («طباعة»), for B2's list.
        srv.store.mutate((db) => {
          db.expenses ||= [];
          const e = (id, date, category, amount, ar, en) => db.expenses.push({ id, date, category, amount, description: lang === 'ar' ? ar : en, placeId: 'cash', createdAt: `${date}T10:00:00.000Z` });
          e('x1', '2026-12-01', 'printing', 250, 'بانر للمحل', 'Shop banner');
          e('x2', '2026-12-02', 'rent', 4000, 'إيجار ديسمبر', 'December rent');
          e('x3', '2026-12-02', 'shipping', 180, 'كراتين شحن', 'Shipping cartons');
        });
        for (const width of [1366, 360]) {
          const phone = width < 1000;
          const H = phone ? 780 : 900;
          const ctx = await browser.newContext({ viewport: { width, height: H }, deviceScaleFactor: phone ? 2 : 1.25, ...(phone ? { hasTouch: true, isMobile: true } : {}) });
          await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
          const page = await ctx.newPage();
          page.on('pageerror', (e) => console.error('pageerror', String(e)));
          await page.goto(`${srv.base}/admin`);
          await page.fill('#password', 'secret');
          await page.click('#login button[type=submit]');
          await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
          k.setLang(lang);
          await page.evaluate((css) => { const st = document.createElement('style'); st.id = 'ni7-css'; st.textContent = css; document.head.appendChild(st); }, k.CSS);

          // ---- Before: the account page as it is today (ar, computer only) ----
          if (lang === 'ar' && !phone) {
            await openAccount(page, partyId);
            await page.evaluate(({ note, proto }) => {
              const acc = document.querySelector('#tab-parties [data-fin-screen="account"]');
              acc.insertAdjacentHTML('afterbegin', proto);
              acc.querySelector('.fin-head').insertAdjacentHTML('afterend', note);
              acc.querySelector('[data-fin="bill-new"]').classList.add('ni7-ring');
              window.scrollTo(0, 0);
            }, { note: k.BEFORE_NOTE(), proto: k.proto('زي ما هي النهارده (قبل التغيير) · الأرقام والأسماء أمثلة') });
            await page.evaluate(tidy);
            await page.mouse.move(700, 1);
            await sideways(page, 'before');
            const file = path.join(OUT, 'ni-7-before-account-ar-1366.png');
            await page.screenshot({ path: file, fullPage: true });
            console.log(file);
            await page.evaluate(() => { document.querySelector('#tab-parties .ni7-warn').remove(); document.querySelector('#tab-parties .ni7-proto').remove(); document.querySelector('.ni7-ring').classList.remove('ni7-ring'); });
          } else await openAccount(page, partyId);

          // ---- B1: «سجّل فاتورتهم» on the printer's account ----
          const need = await page.evaluate(({ btn, matched, sheet }) => {
            const acc = document.querySelector('#tab-parties [data-fin-screen="account"]');
            const b = acc.querySelector('[data-fin="bill-new"]');
            b.innerHTML = btn;
            for (const no of ['o1', 'o2', 'o3', 'o4', 'o5', 'o6']) {
              const head = acc.querySelector(`[data-fin-job="job-${no}"] .fin-job-head`);
              if (head) head.insertAdjacentHTML('beforeend', ` ${matched}`);
            }
            window.scrollTo(0, 0);
            const dlg = document.createElement('dialog');
            dlg.className = 'fin-dlg fin-sheet';
            dlg.setAttribute('aria-labelledby', 'fin-sheet-h');
            dlg.innerHTML = sheet;
            document.body.appendChild(dlg);
            dlg.showModal();
            dlg.querySelector('.fin-x').blur();
            const body = dlg.querySelector('.fin-sheet-body');
            return dlg.querySelector('.fin-sheet-head').offsetHeight + body.scrollHeight + dlg.querySelector('.fin-sheet-acts').offsetHeight + 2;
          }, { btn: k.RECORD_BTN(), matched: k.MATCHED_TAG(), sheet: k.sheetHtml(phone) });
          await page.evaluate(tidy);
          await page.setViewportSize({ width, height: Math.max(H, Math.ceil(need)) });
          await page.mouse.move(phone ? 1 : 10, 1);
          await page.waitForTimeout(250);
          await sideways(page, `invoice ${lang} ${width}`);
          let file = path.join(OUT, `ni-7a-invoice-${lang}-${width}.png`);
          await page.screenshot({ path: file });
          console.log(file);
          await page.evaluate(() => { const d = document.querySelector('dialog.fin-sheet'); d.close(); d.remove(); });
          await page.setViewportSize({ width, height: H });

          // ---- B2: the expense form without «طباعة» ----
          await goTab(page, 'accounts');
          await page.click('#acc-parts [data-acc-view="expenses"]');
          await page.waitForSelector('#acc-exp-list [data-exp]');
          await page.waitForTimeout(1200); // (the list is drawn again once the period's report comes)
          if (phone) {
            await page.click('#acc-exp-open');
            await page.waitForSelector('#acc-exp-form:not([hidden])');
          }
          await page.evaluate(({ note, old, closed }) => {
            const sel = document.getElementById('exp-cat');
            const gone = sel.querySelector('option[value="printing"]');
            if (gone) gone.remove();
            sel.value = 'rent';
            sel.dispatchEvent(new Event('change', { bubbles: true }));
            const label = sel.closest('label');
            label.style.position = 'relative';
            const opts = [...sel.options].map((o) => `<div class="${o.value === 'rent' ? 'on' : ''}">${o.textContent}</div>`).join('');
            label.insertAdjacentHTML('beforeend', `<div class="ni7-menu" role="listbox">${opts}<p>${closed}</p></div>`);
            const menu = label.querySelector('.ni7-menu');
            menu.style.top = `${label.offsetHeight}px`;
            menu.style.insetInlineStart = '0';
            document.querySelector('#acc-exp-form .na-h2').insertAdjacentHTML('afterend', note);
            if (document.activeElement) document.activeElement.blur();
            // (The open list hangs over what is under it: the list of expenses starts below it.)
            const form = document.getElementById('acc-exp-form');
            const over = menu.getBoundingClientRect().bottom - form.getBoundingClientRect().bottom;
            if (over > 0) form.style.marginBottom = `${Math.ceil(over) + 16}px`;
            window.scrollTo(0, 0);
          }, { note: k.EXP_NOTE(), old: k.OLD_TAG(), closed: k.T('«طباعة» اتقفلت: بتتدفع من حساب المطبعة/الورشة', '“Printing” closed: paid from the printer’s or workshop’s account') });
          await page.evaluate((proto) => {
            const box = document.getElementById('acc-expenses');
            box.insertAdjacentHTML('afterbegin', proto);
          }, k.proto());
          await page.evaluate(tidy);
          await page.mouse.move(phone ? 1 : 10, 1);
          // (The list may be drawn again a moment later: the old expense's tag goes on last, and is checked.)
          await page.waitForTimeout(1500);
          await page.evaluate((old) => {
            // (The real screen draws its list again now and then: the tag is put back each time.)
            const put = () => {
              const small = document.querySelector('#acc-exp-list [data-exp="x1"] > div > small');
              if (small && !small.parentNode.querySelector('.ni7-oldtag')) small.insertAdjacentHTML('afterend', `<div class="ni7-oldtag">${old}</div>`);
            };
            put();
            new MutationObserver(put).observe(document.getElementById('acc-exp-list'), { childList: true, subtree: true });
          }, k.OLD_TAG());
          await page.waitForTimeout(2500);
          if (!(await page.$('#acc-exp-list .ni7-oldtag'))) console.error(`!! expense ${lang} ${width}: the old tag went`);
          await sideways(page, `expense ${lang} ${width}`);
          file = path.join(OUT, `ni-7b-expense-${lang}-${width}.png`);
          await page.screenshot({ path: file, fullPage: true });
          console.log(file);
          await ctx.close();
        }
      } finally {
        await srv.close();
      }
    }
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
