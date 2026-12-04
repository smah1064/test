// All modules loaded together (as the real build would be one thing): every screen opened once, errors and
// sideways scroll reported. node together.js [desk|m360]
const path = require('path'); const fs = require('fs'); const { session } = require('./lib');
const MODS = ['orders', 'production', 'catalogue', 'money'].filter((m) => fs.existsSync(path.join(__dirname, m, 'mod.js')));
const css = MODS.map((m) => fs.readFileSync(path.join(__dirname, m, 'mod.css'), 'utf8')).join('\n');
const pf = process.argv[2] || 'desk';
(async () => {
  const s = await session('together', path.join(__dirname, 'together-out'));
  const v = await s.open(pf, 'ar', { css });
  for (const m of MODS) { try { await v.page.evaluate(fs.readFileSync(path.join(__dirname, m, 'mod.js'), 'utf8')); } catch (e) { console.log('LOAD ERROR', m, String(e).slice(0, 200)); } await v.page.waitForTimeout(300); }
  for (const t of ['today', 'queue', 'review', 'orders', 'customers', 'film', 'houses', 'products', 'library', 'accounts', 'coupons', 'approvals', 'staff', 'activity', 'rights', 'preview', 'backup']) {
    await v.go(t); await v.page.waitForTimeout(500);
    const m = await v.page.evaluate(() => { const vis = (e) => e.offsetParent !== null; const small = [...document.querySelectorAll('#dash button, #dash a.btn, #dash input:not([type=hidden]):not([type=checkbox]):not([type=radio]), #dash select')].filter(vis).filter((e) => { const r = e.getBoundingClientRect(); return r.height < 43.5 && r.width > 1; }).length; return { small, h: document.documentElement.scrollHeight, title: (document.querySelector('#dash h1') || {}).textContent || '' }; });
    await v.shot(`${t}.${pf}`); console.log('   ', t, 'height', m.h, pf === 'm360' ? 'under-44: ' + m.small : '', '|', m.title.trim().slice(0, 30));
  }
  console.log('page errors:', v.errors.length, v.errors.slice(0, 5).join(' || '));
  await v.close(); await s.close();
})().catch((e) => { console.error(e); process.exit(1); });
