// rb-: two made-up accounts on the scratch copy (sign-in words from the environment, never in the repository).
// «منى» (Operations) and «سلمى» (Management), invented first names. Run: WB_BASE=http://127.0.0.1:4511 node rb-accounts.js
const B = process.env.WB_BASE;
const call = async (m, url, body, h = {}) => { const r = await fetch(B + url, { method: m, headers: { 'Content-Type': 'application/json', 'x-lang': 'ar', ...h }, body: body === undefined ? undefined : JSON.stringify(body) }); const t = await r.text(); let b; try { b = JSON.parse(t); } catch (e) { b = t; } return { s: r.status, b }; };
const must = (r, w) => { if (r.s >= 300) throw new Error(w + ': ' + r.s + ' ' + JSON.stringify(r.b).slice(0, 200)); return r.b; };
(async () => {
  const lg = must(await call('POST', '/api/admin/login', { password: process.env.ADMIN_PASSWORD }), 'sign in');
  const T = { Authorization: 'Bearer ' + lg.token };
  must(await call('POST', '/api/admin/staff', { name: 'منى', username: 'mona', roles: ['operations'], password: process.env.MOCK_OPS_PW }, T), 'ops');
  const mg = must(await call('POST', '/api/admin/staff', { name: 'سلمى', username: 'salma', roles: ['owner'] }, T), 'mgmt');
  const tok = mg.setupLink.split(/[=#/]/).pop();
  must(await call('POST', '/api/admin/setup', { token: tok, password: process.env.MOCK_MGMT_PW }), 'mgmt password');
  console.log('accounts ok');
})().catch((e) => { console.error(String(e.message || e)); process.exit(1); });
