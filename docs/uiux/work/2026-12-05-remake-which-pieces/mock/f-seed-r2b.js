// F's seed for R2, step 2 (a second scratch copy of the data): her two reports, through the order page's own API, with her order key.
const fs = require('fs'); const S = JSON.parse(fs.readFileSync('/tmp/claude-0/s/648517087483/scratchpad/remake/f/seed-r2.json', 'utf8'));
const B = `http://127.0.0.1:${process.env.PORT}`;
const call = async (url, body) => { const r = await fetch(B + url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-lang': 'ar', 'x-order-key': S.key }, body: JSON.stringify(body) }); const t = await r.text(); console.log(url.split('/').pop(), r.status, r.status >= 300 ? t.slice(0, 200) : ''); };
(async () => {
  await call(`/api/orders/${S.id}/problems`, { itemId: S.items[0].id, kind: 'print', note: 'الطباعة باهتة في اسمين، ٣ و١٨. الباقي تمام.' });
  await call(`/api/orders/${S.id}/problems`, { itemId: S.items[1].id, kind: 'damaged', note: 'الصورتين ٧ و١٢ فيهم خدوش (نسخة واحدة من ١٢).' });
})();
