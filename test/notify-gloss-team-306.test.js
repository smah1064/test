'use strict';

// #306 P2: an order with an item whose gloss our team places has no delivery date yet: it counts from her approval of
// the team's gloss proof. Her order email (HTML and text) and her payment-confirmed email say so; the staff's copies
// (email and WhatsApp) stay as today, and an order without a team item is unchanged byte for byte. No real email is
// sent: fetch is replaced by a fake that records what would go out.
const test = require('node:test');
const assert = require('node:assert');

const notify = require('../src/notify');

const realFetch = global.fetch;
let sent = [];
const ENV = {
  BREVO_API_KEY: 'test-key', MAIL_FROM: 'shop@example.test', BREVO_API_URL: 'http://brevo.invalid/v3/smtp/email', SITE_URL: '', MAIL_FROM_NAME: '',
  ADMIN_EMAIL: 'admin@example.test', ADMIN_LANG: 'ar', CALLMEBOT_PHONE: '201000000000', CALLMEBOT_APIKEY: 'k', CALLMEBOT_URL: 'http://wa.invalid/whatsapp.php',
};
const clean = (v) => String(v == null ? '' : v).replace(/[‎‏]/g, '').replace(/ /g, ' ');
const saved = {};
test.beforeEach(() => {
  sent = [];
  for (const [k, v] of Object.entries(ENV)) { if (!(k in saved)) saved[k] = process.env[k]; process.env[k] = v; }
  global.fetch = (url, init) => {
    const u = String(url);
    if (u.startsWith('http://wa.invalid/')) sent.push({ to: 'whatsapp', text: clean(new URL(u).searchParams.get('text')) });
    else { const b = JSON.parse(init.body); sent.push({ to: b.to[0].email, subject: clean(b.subject), html: clean(b.htmlContent), text: clean(b.textContent) }); }
    return Promise.resolve({ ok: true, status: 201, text: async () => 'ok' });
  };
});
test.afterEach(() => {
  global.fetch = realFetch;
  for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
});

const ORIGIN = 'https://shop.example.test';
const ID = '3f1d2c4b-0000-4000-8000-000000000306';
const STD = { speed: 'standard', days: 5 };
const EXP = { speed: 'express', days: 2 };
const transfer = (over = {}) => ({
  method: 'transfer', status: 'awaiting', amount: 455, payTo: '01012345678', payToAll: { wallet: '01012345678', instapay: 'ebda3@instapay' },
  holdHours: 24, received: [], proofs: [], dueAt: '2026-12-06T10:00:00Z', ...over,
});
const plain = { id: 'i1', productName: { en: 'Mug', ar: 'مج' }, color: { name: { en: 'White', ar: 'أبيض' } }, sides: [{ id: 'front', name: { en: 'Front', ar: 'الأمام' } }], price: 150, copies: 1 };
const team = (over = {}) => ({ ...plain, id: 'i2', price: 230, glossTeam: { sides: ['front'], note: '', fee: 50, approvedAt: null, ...over } });
const order = (over = {}) => ({
  id: ID, number: 'POD-1306', createdAt: '2026-12-05T10:00:00Z', lang: 'ar', linkKey: 'k'.repeat(32),
  customer: { name: 'Mona', phone: '01012345678', email: 'mona@example.test', governorate: 'cairo', city: 'Nasr City', address: '1 St' },
  items: [plain, team()], subtotal: 380, shipping: 75, total: 455, payment: transfer(),
  delivery: { ...STD, by: null, afterApproval: true },
  ...over,
});
/** The same order without the team: no flag, no team item, the day as given at checkout. */
const normal = (o) => ({ ...o, items: o.items.map(({ glossTeam, ...it }) => it), delivery: (({ afterApproval, ...d }) => ({ ...d, by: '2026-12-10' }))(o.delivery) }); // eslint-disable-line no-unused-vars

const WORDS = {
  ar: { standard: '🚚 توصيل عادي خلال ٥ أيام عمل من موافقتك على بروفة اللمعة', express: '🚚 ⚡ توصيل سريع خلال يومين عمل من موافقتك على بروفة اللمعة' },
  en: { standard: '🚚 Standard delivery within 5 business days of your approval of the gloss proof', express: '🚚 ⚡ Express delivery within 2 business days of your approval of the gloss proof' },
};
const noTag = (s) => s.replace('🚚 ', '');
const place = async (o, lang) => { sent = []; await notify.orderPlaced(o, { origin: ORIGIN, lang }); return { cust: sent.find((m) => m.to === 'mona@example.test'), admin: sent.find((m) => m.to === 'admin@example.test'), wa: sent.find((m) => m.to === 'whatsapp') }; };

for (const lang of ['ar', 'en']) {
  for (const [speed, d] of [['standard', STD], ['express', EXP]]) {
    for (const paid of [false, true]) {
      test(`#306 P2 order email, ${lang} ${speed}${paid ? ' paid' : ''}: her email (HTML and text) says the approval line; the staff's copies as today`, async () => {
        const pay = paid ? transfer({ status: 'paid', received: [{ amount: 455 }] }) : transfer();
        const o = order({ lang, delivery: { ...d, by: null, afterApproval: true }, payment: pay });
        const { cust, admin, wa } = await place(o, lang);
        const line = WORDS[lang][speed];
        assert.ok(cust.html.includes(`>${line}</p>`), 'the HTML line under the totals');
        assert.ok(cust.text.split('\n').includes(noTag(line)), 'the plain-text line under the totals');
        assert.ok(!cust.html.includes('تأكيد الدفع') && !cust.html.includes('confirmed payment'));
        assert.ok(!cust.text.includes('تأكيد الدفع') && !cust.text.includes('confirmed payment'));
        // One shipping row, express folded into it, as built today.
        const rows = (cust.html.match(lang === 'ar' ? /<td[^>]*>الشحن/g : /<td[^>]*>Shipping/g) || []).length;
        assert.strictEqual(rows, 1, 'one shipping row');
        // The staff: no «موافقتك» / "your approval", exactly as for the same order without the team's words.
        for (const m of [admin, wa]) assert.ok(!/موافقتك|your approval/.test(m.html || m.text) && !/موافقتك|your approval/.test(m.text));
        const before = await place({ ...o, items: o.items.map(({ glossTeam, ...it }) => it), delivery: (({ afterApproval, ...x }) => x)(o.delivery) }, lang); // eslint-disable-line no-unused-vars
        assert.strictEqual(admin.html, before.admin.html);
        assert.strictEqual(admin.text, before.admin.text);
        assert.strictEqual(wa.text, before.wa.text);
      });
    }

    test(`#306 P2 payment-confirmed email, ${lang} ${speed}: the approval line in place of the date; nothing else changes`, async () => {
      const pay = transfer({ status: 'paid', received: [{ amount: 455 }] });
      const o = order({ lang, delivery: { ...d, by: null, afterApproval: true }, payment: pay });
      sent = [];
      assert.deepStrictEqual(await notify.paymentConfirmed(o, { origin: ORIGIN }), { email: 'sent' });
      const m = sent[0];
      const line = WORDS[lang][speed];
      assert.ok(m.html.includes(`>${line}</p>`));
      assert.ok(m.text.split('\n').includes(line));
      // The same order with a date: only that line differs.
      sent = [];
      await notify.paymentConfirmed(normal(o), { origin: ORIGIN });
      const dated = sent[0];
      assert.strictEqual(dated.subject, m.subject);
      const a = m.text.split('\n');
      const b = dated.text.split('\n');
      assert.strictEqual(a.length, b.length);
      assert.deepStrictEqual(a.filter((x, i) => x !== b[i]), [line], 'only the delivery line differs');
    });
  }
}

test('#306 P2: a team item with no delivery flag still counts (the items as fallback); an approved or cancelled one does not', async () => {
  const o = order({ delivery: { ...STD, by: null } });
  let r = await place(o, 'ar');
  assert.ok(r.cust.html.includes(WORDS.ar.standard));
  r = await place(order({ items: [plain, team({ approvedAt: '2026-12-05T12:00:00Z' })], delivery: { ...STD, by: '2026-12-12' }, payment: transfer({ status: 'paid', received: [{ amount: 455 }] }) }), 'ar');
  assert.ok(!r.cust.html.includes('موافقتك'));
  r = await place(order({ items: [plain, { ...team(), cancelled: true }], delivery: { ...STD, by: null } }), 'ar');
  assert.ok(!r.cust.html.includes('موافقتك'));
});

test('#306 P2: an order without a team item: every email exactly as for the same order before (no approval words)', async () => {
  for (const lang of ['ar', 'en']) {
    for (const d of [STD, EXP]) {
      for (const pay of [transfer(), transfer({ status: 'paid', received: [{ amount: 455 }] })]) {
        const o = normal(order({ lang, delivery: { ...d, by: null, afterApproval: true }, payment: pay }));
        const r = await place(o, lang);
        for (const m of [r.cust, r.admin]) assert.ok(!/موافقتك|your approval|بروفة اللمعة|gloss proof/.test(m.html + m.text));
        assert.ok(!/موافقتك|your approval/.test(r.wa.text));
        // Her lines are those of today's helper: the date (paid) or "from confirmed payment" (not yet).
        const want = pay.status === 'paid' ? (lang === 'ar' ? /عمل \(حتى / : /\(by /) : (lang === 'ar' ? /من تأكيد الدفع/ : /of confirmed payment/);
        assert.match(r.cust.text, want);
        sent = [];
        await notify.paymentConfirmed({ ...o, payment: transfer({ status: 'paid', received: [{ amount: 455 }] }) }, { origin: ORIGIN });
        assert.ok(!/موافقتك|your approval/.test(sent[0].html + sent[0].text));
        assert.match(sent[0].text, lang === 'ar' ? /عمل \(حتى / : /\(by /);
      }
    }
  }
});
