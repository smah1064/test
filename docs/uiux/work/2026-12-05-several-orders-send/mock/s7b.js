// s7b: what ONE mixed send leaves in «عند المطابع والورش»: the two pieces (POD-1029, POD-1030) under the same workshop,
// same sent time, same agreed day, both just sent. Today's server refuses a mixed send, so the two jobs are written into my local data copy
// (copied from a real sent job's record, only the workshop, time, day and files changed). Usage: node s7b.js patch | node s7b.js shot <lang> <w>
const fs = require('fs'); const cp = require('child_process');
const SC = '/tmp/claude-0/s/648517087483/scratchpad/several'; const GOLD = '/tmp/claude-0/s/648517087483/scratchpad/three/data';
if (process.argv[2] === 'patch') {
  try { process.kill(Number(fs.readFileSync(SC + '/s.pid', 'utf8')), 'SIGTERM'); } catch (e) {}
  const dir = SC + '/data'; cp.execSync(`sleep 1; rm -rf ${dir}; cp -r ${GOLD} ${dir}`);
  const f = dir + '/db.json'; const db = JSON.parse(fs.readFileSync(f, 'utf8'));
  const tpl = db.orders.find((o) => o.number === 'POD-1019').items[0];
  const house = db.printHouses.find((h) => /الأمل/.test(h.name));
  const at = '2026-12-05T13:31:00.000Z', due = '2026-12-08';
  for (const n of ['POD-1029', 'POD-1030']) {
    const it = db.orders.find((o) => o.number === n).items[0];
    it.status = tpl.status;
    it.house = JSON.parse(JSON.stringify(tpl.house)); Object.assign(it.house, { houseId: house.id, houseName: house.name, at, due });
    it.house.log = [{ at, by: 'العمليات', kind: 'sent', channel: 'whatsapp', files: tpl.house.log[0].files, due }];
    it.sends = JSON.parse(JSON.stringify(tpl.sends)); Object.assign(it.sends[0], { id: 'mixed-' + n, houseId: house.id, houseName: house.name, at });
  }
  fs.writeFileSync(f, JSON.stringify(db));
  const child = cp.spawn('node', ['server.js'], { cwd: '/home/user/test', detached: true, stdio: ['ignore', fs.openSync(SC + '/server.log', 'w'), 'ignore'], env: Object.assign({}, process.env, { DATA_DIR: dir, PORT: '4494', PREVIEW_LOCK: 'off', ADMIN_PASSWORD: 'pw' }) });
  fs.writeFileSync(SC + '/s.pid', String(child.pid)); child.unref();
  setTimeout(() => console.log('patched, server', child.pid), 4500);
} else {
  const S = require('./s-lib.js'); const { T } = S; const lang = process.argv[3], w = Number(process.argv[4]);
  (async () => {
    const b = await T.chromium.launch(); const p = await T.open(b, { lang, w, h: 1500, role: 'ops' });
    await p.evaluate(() => document.querySelector('[data-tab="housejobs"]').click()); await p.waitForTimeout(2500);
    console.log(await p.evaluate(() => { const el = [...document.querySelectorAll('h2,h3,b,strong')].find((e) => /الأمل/.test(e.textContent) && e.children.length < 3 && e.closest('#tab-housejobs, [id*=housejobs], main')); if (el) { el.scrollIntoView({ block: 'start' }); window.scrollBy(0, -80); return 'found'; } return 'none'; }));
    if (w === 360) await p.evaluate(() => { const e = [...document.querySelectorAll('*')].filter((x) => x.children.length === 0 && /1001-01-01/.test(x.textContent)).pop(); if (e) { e.scrollIntoView({ block: 'start' }); window.scrollBy(0, -90); } });
    await p.waitForTimeout(500); await S.shot(p, 's7b-at-houses', lang, w); await b.close();
  })();
}
