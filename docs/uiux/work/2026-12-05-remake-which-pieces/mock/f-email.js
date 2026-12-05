// r12 e-mails: the REAL e-mail builders of the live copy (src/notify.js at f4ae39f), run locally against the sample order. A tiny local
// capture server stands in for the mail service, so nothing is sent anywhere. The «several» wording of ux-spec section 5 replaces the one sentence;
// everything else is the real e-mail's HTML.
const http = require('http'); const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process');
const LIVE = '/tmp/claude-0/s/648517087483/scratchpad/live';
const cap = []; const srv = http.createServer((q, r) => { let d = ''; q.on('data', (c) => (d += c)); q.on('end', () => { cap.push(JSON.parse(d)); r.writeHead(201); r.end('{}'); }); });
(async () => {
  await new Promise((r) => srv.listen(4590, r));
  Object.assign(process.env, { BREVO_API_KEY: 'x', BREVO_API_URL: 'http://localhost:4590/', MAIL_FROM: 'shop@example.com', SITE_URL: 'https://example.invalid' });
  const N = require(LIVE + '/src/notify.js');
  const db = JSON.parse(fs.readFileSync('/tmp/claude-0/s/648517087483/scratchpad/remake/f-data3/db.json', 'utf8'));
  const out = {};
  for (const lang of ['ar', 'en']) {
    const order = JSON.parse(JSON.stringify(db.orders[0])); order.lang = lang; order.customer.name = lang === 'ar' ? 'سارة' : 'Sara';
    const item = order.items[0]; item.again = { at: '2026-12-05T15:30:00Z', shippedAt: '2026-12-06T10:00:00Z', courier: 'Bosta', trackingNumber: '123456' };
    cap.length = 0;
    await N.againShipped(order, item, { origin: 'https://example.invalid' });
    await N.problemAnswered(order, { status: 'solved', resolution: 'remade', item }, { origin: 'https://example.invalid' });
    out[lang] = { shipped: { subject: cap[0].subject, html: cap[0].htmlContent }, answered: { subject: cap[1].subject, html: cap[1].htmlContent } };
  }
  fs.writeFileSync('/tmp/claude-0/s/648517087483/scratchpad/remake/f/emails.json', JSON.stringify(out, null, 1));
  srv.close(); console.log(Object.keys(out), out.ar.shipped.subject, '|', out.en.answered.subject);
})();
