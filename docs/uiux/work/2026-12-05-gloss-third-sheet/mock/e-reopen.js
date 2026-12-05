const L = require('./e-lib.js'); const O = require(L.SCR + '/orders.json'); const fs = require('fs');
(async () => { const tok = fs.readFileSync(L.SCR + '/admtok.txt', 'utf8').trim();
  const lst = await (await fetch(L.BASE + '/api/admin/orders', { headers: { Authorization: 'Bearer ' + tok } })).json(); const arr = Array.isArray(lst) ? lst : lst.orders;
  for (const lang of ['ar', 'en']) { const o = arr.find((x) => x.id === O[lang].id); const id = o.items[0].id;
    const r = await fetch(L.BASE + `/api/admin/items/${id}/review`, { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ action: 'reopen', note: 'test' }) }); console.log(lang, r.status, (await r.text()).slice(0, 100)); }
})();
