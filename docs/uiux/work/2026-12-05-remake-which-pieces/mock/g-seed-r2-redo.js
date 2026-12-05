// G's R2 seed, step 2 (on a COPY of g-data-r2, real APIs only): Management remakes the names item as the dashboard does today
// (PATCH status queued + redo fields, the printer pays), the report marked solved. Arg "back": also sent again and back from the
// printer, so it waits at the check (r27, r28's band). Run: PORT=4497 MOCK_MGMT_PW=… node g-seed-r2-redo.js [back]
const fs = require('fs'); const S = JSON.parse(fs.readFileSync('/tmp/claude-0/s/648517087483/scratchpad/remake/g/seed-r2.json', 'utf8'));
const B = `http://127.0.0.1:${process.env.PORT}`;
const j = async (r) => { const t = await r.text(); try { return { s: r.status, b: JSON.parse(t) }; } catch (e) { return { s: r.status, b: t.slice(0, 200) }; } };
const call = (m, url, body, h = {}) => fetch(B + url, { method: m, headers: { 'Content-Type': 'application/json', 'x-lang': 'ar', ...h }, body: body === undefined ? undefined : JSON.stringify(body) }).then(j);
const say = (k, r) => console.log(k, r.s, r.s >= 300 ? JSON.stringify(r.b).slice(0, 200) : '');
(async () => {
  const lg = await call('POST', '/api/admin/login', { username: 'mona', password: process.env.MOCK_MGMT_PW }); const T = { Authorization: 'Bearer ' + lg.b.token }; say('login', lg);
  const it = S.items[0].id; const note = 'الطباعة باهتة في اسمين، ٣ و١٨. الباقي تمام.';
  say('remake', await call('PATCH', `/api/admin/items/${it}`, { status: 'queued', redoReason: `الطباعة مش زي التصميم: ${note}`, redoKind: 'print', redoNote: note, redoPays: 'house' }, T));
  const probs = await call('GET', '/api/admin/problems', undefined, T); const p = (probs.b.problems || probs.b).find((x) => x.item && x.item.id === it);
  if (p) say('solved', await call('PATCH', `/api/admin/orders/${p.orderId}/problems/${p.id}`, { status: 'solved', resolution: 'remade' }, T));
  if (process.argv[2] === 'back') {
    const due = new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10);
    say('send', await call('POST', `/api/admin/items/${it}/send`, { houseId: S.house, channel: 'whatsapp', due, formats: ['png'] }, T));
    say('back', await call('POST', `/api/admin/items/${it}/house-back`, {}, T));
  }
})().catch((e) => { console.error(e); process.exit(1); });
