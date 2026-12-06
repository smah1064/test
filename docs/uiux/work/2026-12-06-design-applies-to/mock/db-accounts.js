// db-: one made-up account named after its role on the scratch copy (sign-in words from the environment).
const B = process.env.DB_BASE;
const call = async (m, url, body, h = {}) => { const r = await fetch(B + url, { method: m, headers: { 'Content-Type': 'application/json', 'x-lang': 'ar', ...h }, body: body === undefined ? undefined : JSON.stringify(body) }); const t = await r.text(); let b; try { b = JSON.parse(t); } catch (e) { b = t; } return { s: r.status, b }; };
const must = (r, w) => { if (r.s >= 300) throw new Error(w + ': ' + r.s + ' ' + JSON.stringify(r.b).slice(0, 200)); return r.b; };
(async () => {
  const lg = must(await call('POST', '/api/admin/login', { password: process.env.ADMIN_PASSWORD }), 'sign in');
  const T = { Authorization: 'Bearer ' + lg.token };
  const mg = must(await call('POST', '/api/admin/staff', { name: 'الإدارة', username: 'mgmt', roles: ['owner'] }, T), 'mgmt');
  const tok = mg.setupLink.split(/[=#/]/).pop();
  must(await call('POST', '/api/admin/setup', { token: tok, password: process.env.MOCK_MGMT_PW }), 'mgmt password');
  console.log('accounts ok');
})().catch((e) => { console.error(String(e.message || e)); process.exit(1); });
