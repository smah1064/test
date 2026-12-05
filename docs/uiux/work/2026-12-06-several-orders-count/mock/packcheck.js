// Ruling 1e: tick a pack product (2 packs of 100 business cards) with another row; look at how the panel's row counts it. No send.
// usage: node packcheck.js POD-xxxx POD-yyyy   (the two orders of the local copy)
const fs = require('fs'), path = require('path');
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const TEAM = (/const PASS = '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../../2026-12-04-admin-panel/lab/seed-1.js'), 'utf8')) || [])[1];
const pods = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'ar-EG', timezoneId: 'Africa/Cairo' });
  await c.route((u) => !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(u.toString()), (r) => r.abort());
  await c.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); localStorage.setItem('lang', 'ar'); } catch (e) {} });
  const page = await c.newPage();
  // The several-rows panel does not open for products without blanks (the page falls back to the single send). To look only at how the
  // panel's row counts a pack, the stock check's ANSWER is replaced here (a screenshot aid only; nothing is written on the copy).
  await page.route(/\/api\/admin\/warehouse\/send-slip/, (r) => { const ids = decodeURIComponent(new URL(r.request().url()).searchParams.get('jobs') || '').split(','); r.fulfill({ contentType: 'application/json', body: JSON.stringify({ canHand: false, jobs: ids.map((id) => ({ itemId: id, lines: [{ need: 1, onSlip: 1, fromHouse: 0, takesHouse: false, name: 'x' }] })) }) }); });
  await page.goto('http://localhost:' + (process.env.PORT || 4711) + '/admin', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#login:not([hidden]) #password');
  await page.fill('#username', 'ahmed'); await page.fill('#password', TEAM); await page.click('#login button[type=submit]');
  await page.waitForSelector('#login', { state: 'hidden' }); await page.waitForTimeout(1800);
  await page.evaluate(() => document.querySelector('[data-tab="queue"]').click()); await page.waitForTimeout(2200);
  const listRows = await page.evaluate((pods) => pods.map((pod) => { const x = [...document.querySelectorAll('#up-next [data-pick]')].find((x) => new RegExp(pod + '(?!\\d)').test((x.closest('.na-row, .q-row, li, article, .card') || x.parentElement.parentElement).textContent)); const r = x.closest('.na-row, .q-row, li, article, .card'); x.click(); return r.innerText.replace(/\s+/g, ' ').slice(0, 160); }), pods);
  console.log('list rows:', JSON.stringify(listRows));
  await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('[data-pick-send]').click()); await page.waitForTimeout(3000);
  const rows = await page.evaluate(() => [...document.querySelectorAll('.na-panel .q-pick-row')].map((x) => x.innerText.replace(/\s+/g, ' ')));
  console.log('panel rows:', JSON.stringify(rows), 'title:', await page.evaluate(() => (document.getElementById('na-panel-h') || {}).textContent));
  await page.evaluate(() => { const P = document.querySelector('.na-panel'); const wk = document.createTreeWalker(P, NodeFilter.SHOW_TEXT); let n; while ((n = wk.nextNode())) if (/حسن/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/حسن/g, 'أمين المخزن'); });
  fs.writeFileSync(path.join(__dirname, '..', 'img', 'count-pack-check-ar-360.png'), await page.screenshot());
  await b.close();
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
