// usage: node scn.js <base|diff|express|late|sent>  : (re)starts my own local server on a fresh copy of the golden data, with the scenario's order days
const fs = require('fs'); const cp = require('child_process'); const path = require('path');
const S = '/tmp/claude-0/s/648517087483/scratchpad/several'; const GOLD = '/tmp/claude-0/s/648517087483/scratchpad/three/data';
const name = process.argv[2] || 'base';
try { process.kill(Number(fs.readFileSync(S + '/s.pid', 'utf8')), 'SIGTERM'); } catch (e) {}
const dir = S + '/data'; cp.execSync(`sleep 1; rm -rf ${dir}; cp -r ${GOLD} ${dir}`);
const dbf = dir + '/db.json'; const db = JSON.parse(fs.readFileSync(dbf, 'utf8'));
const ord = (n) => db.orders.find((o) => o.number === n);
const by = (n, d, speed) => { const o = ord(n); o.delivery = Object.assign({}, o.delivery, { by: d }, speed ? { speed } : {}); };
if (name === 'diff') { by('POD-1029', '2026-12-10'); by('POD-1030', '2026-12-07'); }
if (name === 'express') { by('POD-1029', '2026-12-08', 'express'); by('POD-1030', '2026-12-10'); }
if (name === 'late') { by('POD-1029', '2026-12-08', 'express'); by('POD-1030', '2026-12-03'); }
if (name === 'sent') { by('POD-1010', '2026-12-06', 'express'); }
fs.writeFileSync(dbf, JSON.stringify(db));
const child = cp.spawn('node', ['server.js'], { cwd: '/home/user/test', detached: true, stdio: ['ignore', fs.openSync(S + '/server.log', 'w'), 'ignore'], env: Object.assign({}, process.env, { DATA_DIR: dir, PORT: '4494', PREVIEW_LOCK: 'off', ADMIN_PASSWORD: 'pw' }) });
fs.writeFileSync(S + '/s.pid', String(child.pid)); child.unref();
setTimeout(() => { try { const r = cp.execSync('curl -s -o /dev/null -w "%{http_code}" localhost:4494/admin').toString(); console.log(name, 'server', child.pid, r); } catch (e) { console.log('no answer'); } }, 4500);
