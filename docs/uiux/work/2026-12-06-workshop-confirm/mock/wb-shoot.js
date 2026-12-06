// wb- lot (#353): shoots the dashboard frames w07 to w14 into ../img as <frame>-ar-<width>[-part].png, checking each by script.
//   cd /home/user/test && . <scratch>/env.sh && NODE_PATH=/opt/node-tools/node_modules node docs/uiux/work/2026-12-06-workshop-confirm/mock/wb-shoot.js [w07 w09 ...]
// (the local copy must be running: bash wb-serve.sh <scratch> 4811; the site's packages are needed for today's own message text:
//  WB_DEPS or the default scratch folder, see wb-serve.sh). Stop the copy with `kill "$(cat <scratch>/server.pid)"` only.
const L = require('./wb-lib.js');
const fs = require('fs');
const path = require('path');
// Today's own message and e-mail top, made by the site's own code (read only) for the made-up job J2.
function today() {
  const nm = process.env.WB_DEPS || '/tmp/claude-0/s/813987471960/scratchpad/finishes/dash/deps/node_modules';
  module.paths.push(nm); process.env.NODE_PATH = (process.env.NODE_PATH || '') + ':' + nm; require('module').Module._initPaths();
  const d = require('/home/user/test/src/dispatch.js');
  const house = { name: 'ورشة الندى' };
  const item = { position: 1, productName: { ar: 'كوسترات خشب', en: 'Wooden coasters' }, productId: 'coaster', color: { name: { ar: 'خشب', en: 'Wood' } }, size: { label: { ar: '١٠ سم', en: '10 cm' } }, copies: 12, quantities: null };
  const order = { number: 'POD-1044', delivery: {}, items: [item] };
  const o = { house, order, item, design: { sides: [{ name: { ar: 'الواجهة', en: 'Front' }, widthIn: 3.9, heightIn: 3.9 }] }, files: [{ label: 'ملف الطباعة', url: 'https://ebda3.me/f/ab12cd', name: 'print.pdf' }], note: '', lang: 'ar', expires: '2026-12-22T00:00:00Z', due: '2026-12-10' };
  const wa = d.whatsappText(o); const em = d.emailBody(o);
  const lines = wa.split('\n');
  const brand = /ar:\s*\{[\s\S]*?brand:\s*'([^']+)'/.exec(fs.readFileSync('/home/user/test/src/notify.js', 'utf8'));
  return { wa, subject: em.subject, hello: lines[0], intro: lines[1], due: lines.find((l) => l.includes('📅')).replace(/\*/g, ''), expiresStart: lines.find((l) => l.startsWith('روابط التحميل')).slice(0, 12), brand: brand ? brand[1] : '' };
}
const grow = async (page, min = 0) => { for (let i = 0; i < 2; i++) { const h = await page.evaluate(() => Math.ceil(document.documentElement.scrollHeight)); await page.setViewportSize({ width: page.w, height: Math.max(h, min, 600) }); await page.waitForTimeout(150); } };
const tallPanel = async (page, sel) => {
  const need = await page.evaluate((sel) => { const p = document.querySelector(sel), b = p.querySelector('.na-panel-body'); b.scrollTop = 0; return Math.ceil(p.getBoundingClientRect().height - b.clientHeight + b.scrollHeight) + 1; }, sel);
  await page.setViewportSize({ width: page.w, height: Math.max(need, 700) }); await page.waitForTimeout(200);
};
const FRAMES = {
  async w07(b, m) {
    const p = await L.open(b, { w: 360, role: 'ops' }); await L.tab(p, 'housejobs'); await L.freeze(p); await L.inject(p);
    await p.evaluate((m) => WB.send(m), m); await tallPanel(p, '#wb-panel'); await L.save(p, 'w07-ar-360', { need: ['#wb-panel .wb-new'] }); await p.context().close();
  },
  async w08(b) {
    for (const [w, id, name] of [[360, 'J5', 'w08-ar-360'], [360, 'J10', 'w08-ar-360-grey'], [1366, 'J5', 'w08-ar-1366']]) {
      const p = await L.open(b, { w, role: 'ops' }); await L.tab(p, 'housejobs');
      await p.evaluate((id) => document.querySelector('[data-hj-open="' + id + '"]').click(), id);
      await p.waitForSelector('#hj-panel .hj-tl'); await L.freeze(p); await L.inject(p);
      await p.evaluate(([id]) => { WB.board('ops'); WB.panel(id, 'ops'); }, [id]); await tallPanel(p, '#hj-panel');
      await L.save(p, name, { need: ['#hj-panel .wb-by'] }); await p.context().close();
    }
  },
  async w09(b) {
    for (const w of [360, 1366]) {
      const p = await L.open(b, { w, role: 'ops' }); await L.freeze(p); await L.inject(p);
      await p.evaluate(() => WB.today('ops')); await grow(p); await L.save(p, 'w09-ar-' + w, { need: ['[data-wb=amber]', '[data-wb=news]', '[data-wb=red]'] }); await p.context().close();
    }
  },
  async w10(b) {
    const p = await L.open(b, { w: 360, role: 'mgmt' }); await L.freeze(p); await L.inject(p);
    await p.evaluate(() => WB.today('mgmt')); await grow(p); await L.save(p, 'w10-ar-360', { need: ['[data-wb=alert-J5]', '.na-qline[data-d]'] }); await p.context().close();
  },
  async w11(b) {
    const p = await L.open(b, { w: 360, role: 'ops' }); await L.freeze(p); await L.inject(p);
    await p.evaluate(() => WB.reminder()); await p.waitForTimeout(300); await L.save(p, 'w11-ar-360', { need: ['dialog[open]'] }); await p.context().close();
  },
  async w12(b) {
    const p = await L.open(b, { w: 360, role: 'mgmt' }); await L.freeze(p); await L.inject(p);
    await p.evaluate(() => WB.alertOnly('J1')); await grow(p); await L.save(p, 'w12-ar-360', { need: ['[data-wb=alert-J1] .wb-sc'] }); await p.context().close();
  },
  async w13(b) {
    for (const w of [360, 1366]) {
      const p = await L.open(b, { w, role: 'ops' }); await L.tab(p, 'housejobs'); await L.freeze(p); await L.inject(p);
      await p.evaluate(() => WB.board('ops')); await grow(p); await L.save(p, 'w13-ar-' + w, { need: ['#tab-housejobs .na-tag.red[data-d]', '#tab-housejobs .na-tag.amber[data-d]', '#tab-housejobs .na-tag.grey[data-d]'] }); await p.context().close();
    }
  },
  async w14(b, m) {
    const p = await L.open(b, { w: 360, role: 'ops', fake: false }); await L.freeze(p); await L.inject(p);
    await p.evaluate((m) => WB.mail(m), m); await grow(p); await L.save(p, 'w14-ar-360', { noRoots: false }); await p.context().close();
  }
};
(async () => {
  const want = process.argv.slice(2); const names = want.length ? want : Object.keys(FRAMES);
  const m = today();
  const b = await L.chromium.launch();
  for (const n of names) { try { await FRAMES[n](b, m); } catch (e) { console.log('FAIL ' + n + ': ' + String(e.message || e).slice(0, 400)); process.exitCode = 1; } }
  await b.close();
  if (L.failures()) process.exitCode = 1;
})();
