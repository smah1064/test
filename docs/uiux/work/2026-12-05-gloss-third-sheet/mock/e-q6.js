// h6a unpaid, h6b change asked (first), h6c change asked (second: fee line). Real Review card of a local order (reopened once to reach Review), parts injected.
const P = require('./e-parts.js'); const { L, WD } = P;
const HELP = { ar: 'بيفتح تصميم العميل في تاب جديد. لما تحفظ، ابعته للعميل يوافق عليه.', en: "Opens the customer's design in a new tab. When you save, send it to the customer to approve." };
async function shoot(b, lang, state, width) {
  const w = WD[lang]; const nr = lang === 'ar' ? 'POD-1001' : 'POD-1002';
  const h = width > 500 ? 860 : 780;
  const page = await L.adminPage(b, lang, width, h, 2);
  await page.evaluate(() => document.querySelector('[data-tab="review"]').click()); await page.waitForTimeout(2500);
  await page.addStyleTag({ path: L.path.join(L.HERE, 'e-gloss.css') });
  await P.cleanAdmin(page, lang);
  const idx = await page.evaluate((nr) => [...document.querySelectorAll('.rv-item')].findIndex((c) => c.textContent.includes(nr)), nr);
  await page.locator('.rv-item').nth(idx).locator('.rv-toggle').click(); await page.waitForTimeout(1200);
  await page.evaluate(({ w, idx, state, help, seg }) => {
    const all = [...document.querySelectorAll('.rv-item')]; const c = all[idx]; all.forEach((x, i) => { if (i !== idx) x.style.display = 'none'; });
    // the item line of the facts: the new words (Q1) with the team part
    const re = /· (الأمام|Front) · (?=(سلوفان|Matte))/; const walk = (x) => { if (x.nodeType === 3) { if (re.test(x.textContent)) x.textContent = x.textContent.replace(re, '· ' + seg + ' · '); } else [...x.childNodes].forEach(walk); }; walk(c);
    c.querySelector('.rv-reasons').innerHTML = `<li class="rv-reason rv-r-gloss">${w.reasonChip}</li>`;
    // pay pill
    const pp = c.querySelector('[data-rv-pay]');
    if (state === 'a') { pp.className = 'pill pay-pending'; pp.setAttribute('data-rv-pay', 'waiting'); pp.textContent = w.waitingPill; }
    // the reopen note line in the status help: leave the real line; hide the heavy proof art and the boxes that carry the test's 'reopened' row
    c.querySelectorAll('.rv-mockups, .rv-art, .rv-screen-note, .rv-checks-box').forEach((e) => { e.style.display = 'none'; });
    [...c.querySelectorAll('.rv-box')].forEach((e) => { const t = e.querySelector('h3') ? e.querySelector('h3').textContent : ''; if (/سجل الموافقات|Approval|ملف طباعة متصلّح|Fixed print file|Corrected print file|Approvals|Approval log|لينك البروفة|Proof link/i.test(t)) e.style.display = 'none'; });
    // the proof she answered is version 2, her second change request makes version 3 (ruling); the order's own first proof stays version 1
    { const pv = c.querySelector('.rv-proof h3 .pill'); const v = state === 'b' ? 2 : state === 'c' ? 3 : 1; if (pv) pv.textContent = pv.textContent.replace(/[١1]/, document.documentElement.lang === 'ar' ? '٠١٢٣٤٥٦٧٨٩'[v] : String(v)); }
    const dec = c.querySelector('.rv-decide');
    // help line under the edit button (no print-without-asking clause)
    dec.querySelector('.rv-shopedit p').textContent = help;
    // approve: disabled, with the existing reason beside it, outside the dimmed button
    const ap = dec.querySelector('[data-rv-act="approve"]'); ap.disabled = true; ap.setAttribute('aria-disabled', 'true');
    ap.insertAdjacentHTML('afterend', `<span class="muted small rv-noappr" style="flex:1 1 200px;min-width:0">${state === 'a' ? w.noApprove : w.noApproveAgain}</span>`);
    const bt = ap.parentElement; bt.style.cssText += ';display:flex;flex-wrap:wrap;align-items:center;gap:8px';
    const ed = dec.querySelector('[data-rv-shopedit]'); const sh = dec.querySelector('.rv-shopedit');
    if (state === 'a') {
      ed.disabled = true; ed.setAttribute('aria-disabled', 'true');
      sh.style.cssText += ';display:flex;flex-wrap:wrap;align-items:center;gap:8px';
      ed.insertAdjacentHTML('afterend', `<span class="muted small rv-waitpay" style="flex:1 1 200px;min-width:0">${w.waitPay}</span>`);
      sh.querySelector('p').style.flex = '1 1 100%';
    }
    if (state === 'b' || state === 'c') {
      // her words: a .rv-box with its h3, above the decision box
      dec.insertAdjacentHTML('beforebegin', `<section class="rv-box rv-gchange" style="order:-2"><h3>${w.changeNote}</h3><p dir="auto" style="margin:0;overflow-wrap:anywhere"><bdi>${w.reqWords}</bdi></p></section>`);
    }
    if (state === 'c') dec.querySelector('h3').insertAdjacentHTML('afterend', `<p class="rv-hint small" role="note">${w.round2}</p>`);
    const y = c.getBoundingClientRect().top + scrollY - (innerWidth > 500 ? 175 : 70); window.scrollTo(0, y);
  }, { w, idx, state, help: HELP[lang], seg: P.seg(lang, 'team').join(' · ') });
  console.log('pos', await page.evaluate(() => [...document.querySelectorAll('.rv-item section, .rv-item .rv-aside')].filter(e=>e.offsetParent).map(e => e.className + '@' + Math.round(e.getBoundingClientRect().top) + ':' + Math.round(e.getBoundingClientRect().height)).join(' | ')));
  await page.waitForTimeout(500);
  await L.save(page, `h6${state}-${{ a: 'unpaid', b: 'change-asked', c: 'second-change' }[state]}-${lang}-${width}`);
  console.log(lang, state, width, 'sw', await page.evaluate(() => document.documentElement.scrollWidth));
  await page.context().close();
}
(async () => { const b = await L.chromium.launch();
  for (const lang of (process.argv[2] ? [process.argv[2]] : ['ar', 'en'])) for (const state of ['a', 'b', 'c']) for (const width of [1366, 360]) await shoot(b, lang, state, width);
  await b.close(); })();
