// two REAL sends in my local copy (one order each, as today): the 3 pieces of POD-1010 and the piece of POD-1029, same printer, same day.
// Captures each message the server built (kept for the message picture) and shoots «عند المطابع والورش» afterwards.
const S = require('./s-lib.js'); const { T } = S; const fs = require('fs');
const lang = process.argv[2], w = Number(process.argv[3]);
(async () => {
  const b = await T.chromium.launch();
  const h = w === 360 ? 780 : 900;
  const p = await T.open(b, { lang, w, h, role: 'ops' }); const msgs = [];
  p.on('response', async (r) => { if (/\/items\/(send-batch|[^/]+\/send)$/.test(r.url()) && r.request().method() === 'POST') { try { const j = await r.json(); msgs.push(j.whatsappUrl); } catch (e) {} } });
  const due = '2026-12-05';
  const setDue = () => p.evaluate((d) => { const e = document.getElementById('pick-due') || document.querySelector('[data-send-due]') || document.querySelector('input[type=date]'); e.value = d; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, due).then(() => p.waitForTimeout(600));
  await p.evaluate(() => document.querySelector('[data-tab="queue"]').click()); await p.waitForTimeout(2500);
  // A: three pieces of POD-1010
  await p.evaluate(S.tick(['POD-1010'])); await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelector('[data-pick-send]').click()); await p.waitForTimeout(2500);
  await p.evaluate(() => [...document.querySelectorAll('.sc-list label.sc')].find((l) => /النخبة/.test(l.textContent)).querySelector('input').click()); await p.waitForTimeout(1200);
  await setDue(); await p.evaluate(() => document.querySelector('[data-pick-go]').click()); await p.waitForTimeout(3500);
  console.log('A sent:', msgs.length);
  // B: the piece of POD-1029 alone
  await p.evaluate(() => { const c = document.querySelector('[data-pick-clear]'); const x = document.querySelector('[data-panel-close]'); if (x) x.click(); }); await p.waitForTimeout(800);
  await p.evaluate(() => document.querySelector('[data-tab="queue"]').click()); await p.waitForTimeout(1500);
  await p.evaluate(S.tick(['POD-1029'])); await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelector('[data-pick-send]').click()); await p.waitForTimeout(2500);
  console.log('panel B:', await p.evaluate(() => document.querySelector('#na-panel-h').textContent));
  await p.evaluate(() => [...document.querySelectorAll('.sc-list label.sc')].find((l) => /النخبة/.test(l.textContent)).querySelector('input').click()); await p.waitForTimeout(1200);
  await setDue(); await p.evaluate(() => document.querySelector('[data-send-go]').click()); await p.waitForTimeout(3500);
  console.log('B sent:', msgs.length);
  msgs.forEach((u, i) => fs.writeFileSync(`/tmp/claude-0/s/648517087483/scratchpad/several/msg-${lang}-${i}.txt`, decodeURIComponent((u || '').split('text=')[1] || '')));
  await p.evaluate(() => { const x = document.querySelector('[data-panel-close]'); if (x) x.click(); }); await p.waitForTimeout(600);
  await p.evaluate(() => document.querySelector('[data-tab="housejobs"]').click()); await p.waitForTimeout(2500);
  await p.evaluate(() => { const el = [...document.querySelectorAll('h2,h3,b,strong')].find((e) => /مطبعة النخبة/.test(e.textContent) && e.children.length < 3 && e.closest('#tab-housejobs, [id*=housejobs], main')); if (el) { el.scrollIntoView({ block: 'start' }); window.scrollBy(0, -80); } });
  await p.waitForTimeout(500);
  await S.shot(p, 's7b-at-houses', lang, w);
  await b.close();
})();
