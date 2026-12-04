'use strict';
// Rows the seeded copy does not have, added to a COPY through the shop's own API (never to admin-audit/data/seed):
// two more customer accounts and a wallet, a team of four, requests waiting for approval and decided ones,
// two rights requests, invited people, two backups. So the screens are drawn on real rows, not sample ones.
//   const more = require('./seed-more');   await more(shop.base, { ar: true, preview: true, backups: true, refunds: false });
const { PW } = require('./lab');
const PASS = 'local-only-pass-1';
module.exports = async function more(base, o = {}) {
  const ar = o.ar !== false; const T = (a, e) => (ar ? a : e);
  const call = async (p, body, token, method) => { const r = await fetch(base + p, { method: method || (body === undefined ? 'GET' : 'POST'), headers: { 'Content-Type': 'application/json', 'x-lang': ar ? 'ar' : 'en', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }); let j = null; try { j = await r.json(); } catch (e) { /* no body */ } if (r.status >= 400) console.log('seed-more', p, r.status, JSON.stringify(j).slice(0, 160)); return j || {}; };
  const own = (await call('/api/admin/login', { password: PW })).token;
  const orders = await call('/api/admin/orders', undefined, own); const list = orders.orders || orders; const order = (n) => list.find((x) => x.number === n) || {};

  // customers: two more accounts (credit by hand in the wallet of the seed's customer, 01012345678, is added below by Management)
  await call('/api/account/signup', { name: T('يوسف إبراهيم', 'Youssef Ibrahim'), phone: '01155501234', password: 'local-only-123' });
  await call('/api/account/signup', { name: T('نهى سمير', 'Noha Samir'), phone: '01277705566', email: 'noha@example.com', password: 'local-only-123' });

  // the team: Management, Finance, Operations (each chose a password from the set-up link), Catalogue (has not yet)
  const member = async (name, username, role, setup) => { const a = await call('/api/admin/staff', { name, username, roles: [role] }, own); if (!setup) return ''; const tok = decodeURIComponent((/setup=([^&]+)/.exec(a.setupLink || '') || [])[1] || ''); await call('/api/admin/setup', { token: tok, password: PASS }); return (await call('/api/admin/login', { username, password: PASS })).token; };
  const mg = (await member(T('شريف', 'Sherif'), 'sherif', 'owner', true)) || own; // (Management's own actions below are Sherif's, not the shared emergency sign-in's)
  await call('/api/admin/wallets/01012345678', { amount: 25, note: T('تحويل متأخر للطلب POD-1004', 'Late transfer for order POD-1004') }, mg);
  await call('/api/admin/wallets/01012345678', { amount: -10, note: T('اتسجل ١٠ ج.م. أكتر من اللي وصل', 'EGP 10 more than what arrived was recorded') }, mg);
  const fin = await member(T('سارة', 'Sara'), 'sara', 'finance', true);
  const ops = await member(T('أحمد', 'Ahmed'), 'ahmed', 'operations', true);
  await member(T('كريم', 'Karim'), 'karim', 'catalogue', false);

  // changes that wait for Management: one approved, one rejected with a note, three still waiting
  const pend = async (r) => (r.approval || {}).id;
  const a1 = await pend(await call('/api/admin/expenses', { date: '2026-10-20', category: 'equipment', description: T('صيانة المكبس', 'Heat press service'), amount: 300 }, fin));
  if (a1) await call(`/api/admin/approvals/${a1}/approve`, {}, mg);
  const a2 = await pend(await call('/api/admin/accounts/settings', { shippingCost: 60 }, fin, 'PUT'));
  if (a2) await call(`/api/admin/approvals/${a2}/reject`, { note: T('استني لما نتفق مع شركة الشحن الجديدة.', 'Wait until we agree with the new courier.') }, mg);
  await call('/api/admin/expenses', { date: new Date().toISOString().slice(0, 10), category: 'marketing', description: T('إعلان إنستجرام', 'Instagram ad'), amount: 1200 }, fin);
  await call('/api/admin/coupons', { code: 'SUMMER15', type: 'percent', value: 15, maxDiscount: 100, active: true }, fin);
  if (order('POD-1011').id) await call(`/api/admin/orders/${order('POD-1011').id}/cancel`, { reason: T('العميل طلب الإلغاء بالتليفون', 'The customer asked to cancel by phone') }, ops);

  // rights requests: one open, one handled
  await call('/api/takedown', { name: 'Omar Adel', contact: 'omar@example.com', owner: 'Delta Coffee', link: '', details: T('اللوجو اللي على التصميم ده علامة تجارية مسجلة باسم شركتنا.', 'The logo on this design is our company\'s registered trademark.') });
  await call('/api/takedown', { name: T('ليلى حسن', 'Laila Hassan'), contact: 'laila@example.com / 01001234567', owner: T('استوديو ليلى للرسم', 'Laila Illustration Studio'), link: 'ebda3.me/design?id=xm-trees-plaid-bows', details: T('الرسمة دي من شغلي ومنشورة على صفحتي من سنة ٢٠٢٤. ياريت تشيلوها من الموقع.', 'This drawing is my work and has been on my page since 2024. Please take it off the site.') });
  const td = (await call('/api/admin/takedowns', undefined, mg)).takedowns || []; const done = td.find((x) => x.name === 'Omar Adel');
  if (done) await call(`/api/admin/takedowns/${done.id}`, { status: 'done', note: T('وقّفنا التصميم ورديت عليه بالإيميل.', 'The design was paused and I replied by email.') }, mg, 'PATCH');

  // private preview: three invited people (one opened the link, one not yet, one turned off); the site made private if asked
  if (o.preview !== false) {
    const p1 = await call('/api/admin/preview/people', { name: T('منى', 'Mona'), code: 'MONA2026' }, mg);
    await call('/api/admin/preview/people', { name: T('أستاذ خالد', 'Mr Khaled') }, mg);
    const p3 = await call('/api/admin/preview/people', { name: T('هبة', 'Heba'), code: 'HEBA1122' }, mg);
    // (a visit is counted only while the site is private, when the person's own link is opened)
    if (o.private) {
      await call('/api/admin/preview', { on: true }, mg, 'PUT');
      for (const p of [p1, p3]) if (p && p.link) await fetch(p.link.replace(/^https?:\/\/[^/]+/, base), { redirect: 'manual' }).catch(() => {});
    }
    if (p3 && p3.id) await call(`/api/admin/preview/people/${p3.id}`, { off: true }, mg, 'PATCH');
  }

  // two backups (each is made in the background: wait for it)
  if (o.backups) for (let k = 0; k < 2; k++) { await call('/api/admin/backups', {}, mg); for (let i = 0; i < 60; i++) { const b = await call('/api/admin/backups', undefined, mg); if (!b.making) break; await new Promise((r) => setTimeout(r, 250)); } }

  // refunds and a paid order that was cancelled (for the Accounts picture of those figures only)
  if (o.refunds) {
    if (order('POD-1003').id) await call(`/api/admin/orders/${order('POD-1003').id}/refunds`, { amount: 100, note: T('مج واحد وصل مكسور', 'One mug arrived broken') }, mg);
    if (order('POD-1013').id) { await call(`/api/admin/orders/${order('POD-1013').id}/payment`, { status: 'paid' }, mg, 'PATCH'); await call(`/api/admin/orders/${order('POD-1013').id}/cancel`, { reason: T('العميل لغى قبل التنفيذ', 'The customer cancelled before it was made') }, mg); }
  }
  return { own, mg, fin, ops };
};
