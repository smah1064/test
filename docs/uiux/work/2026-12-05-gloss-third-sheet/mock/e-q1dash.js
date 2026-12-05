// h1g: the dashboard's queue row (the job's title line), 1366, before / after (row 1 she places it, row 2 team places it)
const P = require('./e-parts.js'); const { L } = P;
(async () => {
  const b = await L.chromium.launch();
  for (const lang of (process.argv[2] ? [process.argv[2]] : ['ar', 'en'])) {
    const page = await L.adminPage(b, lang, 1366, 560, 2);
    await page.click('[data-tab="queue"]'); await page.waitForTimeout(2200);
    await P.cleanAdmin(page, lang);
    await page.evaluate(() => { const e = [...document.querySelectorAll('h2, h3')].find((x) => /مستني يتبعت|Waiting to be sent|to be sent/i.test(x.textContent)); window.scrollTo(0, e ? e.getBoundingClientRect().top + scrollY - 20 : 200); });
    const rows = page.locator('.card:has(a[href*="POD"]), li:has(a), .q-row, tr').filter({ hasText: /POD-100/ });
    console.log(lang, 'rows', await rows.count(), await page.evaluate(() => [...document.querySelectorAll('*')].filter((e) => e.children.length === 0 && /POD-100\d/.test(e.textContent)).map((e) => e.tagName + '.' + e.className + ' < ' + (e.parentElement.className) + ' < ' + e.parentElement.parentElement.className).join(' | ')));
    await L.save(page, `h1g-dash-before-${lang}-1366`);
    const parts = [P.seg(lang, 'plain').join(' · '), P.seg(lang, 'team').join(' · ')];
    console.log('relabel', await page.evaluate((parts) => { let i = 0; const re = /· (الأمام|Front) · (?=(سلوفان|Matte))/; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const ns = []; let n; while ((n = w.nextNode())) if (re.test(n.textContent)) ns.push(n); ns.slice(0, 2).forEach((x, k) => { x.textContent = x.textContent.replace(re, '· ' + parts[k] + ' · '); i++; }); return i; }, parts));
    await L.save(page, `h1g-dash-after-${lang}-1366`);
    await page.close();
  }
  await b.close();
})();
