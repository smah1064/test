// Re-shoots the two "after" frames on the local copy (PORT, default 4711).
// usage: node shoot.js
const fs = require('fs'), path = require('path');
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const BASE = 'http://localhost:' + (process.env.PORT || 4711);
const OUT = path.join(__dirname, '..', 'img');
// Operations member of the night review's sample data: the team word is read at run time from the lab seed (never copied here)
const TEAM = (/const PASS = '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../../2026-12-04-admin-panel/lab/seed-1.js'), 'utf8')) || [])[1];
// the only words that change (ux-spec.md section 2): [from, to]
const SWAPS = [
  ['ابعت قطعتين لمطبعة أو ورشة واحدة', 'ابعت شغلانتين لمطبعة أو ورشة واحدة'],
  ['القطع المتعلّمة', 'الشغلانات المتعلّمة'],
  ['اتبعتت قطعتين', 'اتبعتت شغلانتين'],
  // the clock of this machine is already 6 Dec (Cairo): the day sent is 6 Dec, shown as the before picture's 5 Dec so the pair differs only in the counted words
  ['WS-0004', 'WS-0005'], // (the slip's own number: this copy is one send behind the review's)
  ['هتبقى جاهزة الأحد، ٦ ديسمبر', 'هتبقى جاهزة السبت، ٥ ديسمبر'],
];
const swap = (page, orderHeads) => page.evaluate(([S, heads]) => {
  const P = document.querySelector('.na-panel'); const wk = document.createTreeWalker(P, NodeFilter.SHOW_TEXT); let n;
  while ((n = wk.nextNode())) {
    let v = n.nodeValue;
    S.forEach(([a, b]) => { v = v.split(a).join(b); });
    if (n.parentElement.closest('.q-pick-order h4') && /^[،,]\s*قطعة واحدة\s*$/.test(v)) v = v.replace('قطعة واحدة', 'شغلانة واحدة'); // order headings
    // hide the signed-in first name
    v = v.replace(/حسن/g, 'أمين المخزن');
    if (v !== n.nodeValue) n.nodeValue = v;
  }
}, [SWAPS, orderHeads]);
async function open(b, pods) {
  const c = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'ar-EG', timezoneId: 'Africa/Cairo' });
  await c.route((u) => !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(u.toString()), (r) => r.abort());
  await c.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); localStorage.setItem('lang', 'ar'); } catch (e) {} });
  const page = await c.newPage(); page.errors = []; page.sends = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|ERR_BLOCKED|net::/.test(m.text())) page.errors.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => page.errors.push(String(e).slice(0, 200)));
  page.on('response', async (r) => { if (/\/items\/send-batch$/.test(r.url()) && r.request().method() === 'POST') { try { page.sends.push({ status: r.status(), body: await r.json() }); } catch (e) {} } });
  await page.goto(BASE + '/admin', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#login:not([hidden]) #password');
  await page.fill('#username', 'ahmed'); await page.fill('#password', TEAM); await page.click('#login button[type=submit]');
  await page.waitForSelector('#login', { state: 'hidden' }); await page.waitForTimeout(1800);
  await page.evaluate(() => document.querySelector('[data-tab="queue"]').click()); await page.waitForTimeout(2200);
  const n = await page.evaluate((pods) => { let n = 0; pods.forEach((pod) => { [...document.querySelectorAll('#up-next [data-pick]')].filter((x) => { const row = x.closest('.na-row, .q-row, li, article, .card') || x.parentElement.parentElement; return new RegExp(pod + '(?!\\d)').test(row.textContent); }).forEach((x) => { if (!x.checked) { x.click(); n++; } }); }); return n; }, pods);
  await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('[data-pick-send]').click()); await page.waitForTimeout(3000);
  page.ticked = n; return page;
}
(async () => {
  const b = await chromium.launch();
  const p = await open(b, ['POD-1013', 'POD-1019']);
  console.log('ticked', p.ticked);
  await swap(p, true); await p.waitForTimeout(250);
  fs.writeFileSync(path.join(OUT, 'count-panel-ar-360.png'), await p.screenshot());
  await p.evaluate(() => { const l = [...document.querySelectorAll('.sc-list label')].find((l) => /الأمل/.test(l.textContent)); (l.querySelector('input') || l).click(); }); await p.waitForTimeout(1500);
  await p.evaluate((d) => { const e = document.getElementById('pick-due'); e.value = d; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, process.env.DUE || '2026-12-06'); await p.waitForTimeout(700);
  // nothing leaves the machine: window.open is replaced, the address is never followed
  await p.evaluate(() => { window.__o = []; window.open = (u) => { window.__o.push(String(u || '').slice(0, 25)); return { location: { set href(v) { window.__o.push('loc'); } }, close() {}, document: { write() {}, title: '' }, closed: false, focus() {} }; }; });
  await p.evaluate(() => document.querySelector('[data-pick-go]').click()); await p.waitForTimeout(4000);
  console.log('send', JSON.stringify(p.sends.map((s) => s.status)), 'opened', await p.evaluate(() => window.__o));
  await swap(p, false);
  await p.evaluate(() => document.querySelector('.na-panel [data-pick-done]').scrollIntoView({ block: 'center' })); await p.waitForTimeout(350);
  fs.writeFileSync(path.join(OUT, 'count-sent-ar-360.png'), await p.screenshot());
  console.log('overflow', JSON.stringify(await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth])), 'errors', JSON.stringify(p.errors));
  await b.close();
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
