'use strict';

// «بلّغ الفريق التقني» (#385, #386; Management, 6 Dec 2026): a team member's report to the tech team. Every login sends
// and reads its own; Management reads them all and writes nothing; the tech team answers with its key; the pictures and
// saved details go 90 days after the last answer or the fix; nothing private is kept.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const R = require('../src/team-reports');
const { createApp } = require('../src/app');

test('what the browser sends is checked; errors keep no address query, email, phone or token', () => {
  assert.deepStrictEqual(R.clean({ kind: 'x', stop: true, text: 'a' }), { error: 'reportKind' });
  assert.deepStrictEqual(R.clean({ kind: 'broken', text: 'a' }), { error: 'reportStop' });
  assert.deepStrictEqual(R.clean({ kind: 'broken', stop: false, text: '  ' }), { error: 'reportText' });
  assert.deepStrictEqual(R.clean({ kind: 'idea', stop: false, text: 'x'.repeat(2001) }), { error: 'reportLong' });
  assert.deepStrictEqual(R.clean({ kind: 'idea', stop: false, text: 'x', pics: 4 }), { error: 'reportPics' });
  const ok = R.clean({
    kind: 'broken', stop: true, text: 'The send button does nothing', pics: 2, ref: 'POD-1007', screen: { key: 'queue', name: { en: 'Production', ar: 'الإنتاج' } },
    errors: [{ at: '2026-12-06T10:00:00.000Z', kind: 'request', text: 'POST /admin?setup=abcdefghijklmnopqrstuvwxyz123456 500 for sara@example.com 01012345678' }],
  }).report;
  assert.strictEqual(ok.picsWanted, 2);
  assert.strictEqual(ok.ref, 'POD-1007');
  assert.strictEqual(ok.errors[0].text, 'POST /admin 500 for [email] [phone]');
  assert.strictEqual(R.scrub('token abcdefghijklmnopqrstuvwxyz0123'), 'token […]');
});

test('the last actions are names only: never the summary, the path or the IP; refusals say their reason', () => {
  const list = R.actionsFrom([
    { at: '3', action: 'POST /api/admin/orders/:id/notes', label: { en: 'Note on an order', ar: 'ملاحظة على طلب' }, summary: { en: 'Note: call Sara 0101…', ar: '…' }, path: '/api/admin/orders/9/notes', ip: '1.2.3.4', status: 200 },
    { at: '2', action: 'GET /api/admin/backups', label: null, summary: { en: 'Not allowed…', ar: '…' }, status: 403 },
    { at: '1', action: 'PUT /api/admin/staff/:id', label: { en: 'Staff details', ar: 'بيانات فريق' }, status: 403 },
    { at: '0', action: 'signIn', label: { en: 'Signed in', ar: 'دخل' }, status: 200 },
  ]);
  assert.deepStrictEqual(list, [
    { at: '3', label: { en: 'Note on an order', ar: 'ملاحظة على طلب' } },
    { at: '1', label: { en: 'Staff details', ar: 'بيانات فريق' }, refused: { en: 'Refused: no right', ar: 'اترفض: مفيش صلاحية' } },
    { at: '0', label: { en: 'Signed in', ar: 'دخل' } },
  ]);
  assert.ok(!JSON.stringify(list).includes('Sara') && !JSON.stringify(list).includes('1.2.3.4'));
});

test('the 90 days start at the later of the last answer and the fix; the red tag until a fault is fixed', () => {
  const r = { status: 'answered', answers: [{ at: '2026-01-01T00:00:00.000Z' }, { at: '2026-02-01T00:00:00.000Z' }], fixedAt: null };
  assert.strictEqual(R.deleteOn(r), '2026-05-02T00:00:00.000Z');
  assert.strictEqual(R.deleteOn({ ...r, status: 'fixed', fixedAt: '2026-03-01T00:00:00.000Z' }), '2026-05-30T00:00:00.000Z');
  assert.strictEqual(R.deleteOn({ ...r, status: 'looking' }), null, 'never while open');
  assert.strictEqual(R.stopping({ stop: true, kind: 'broken', status: 'answered' }), true);
  assert.strictEqual(R.stopping({ stop: true, kind: 'broken', status: 'fixed' }), false);
  assert.strictEqual(R.stopping({ stop: true, kind: 'question', status: 'answered' }), false);
});

test('the routes: send with pictures, mine only, Management reads all, the tech team answers, the clean-up', async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-reports386-'));
  const key = 'tech-key-0123456789abcdefghij';
  const app = createApp({ dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, techReportsKey: key });
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (url, method, body, token, headers = {}) => {
    const r = await fetch(base + url, { method, headers: { ...(Buffer.isBuffer(body) ? { 'Content-Type': 'image/png' } : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers }, body: body === undefined ? undefined : Buffer.isBuffer(body) ? body : JSON.stringify(body) });
    let json = null;
    try { json = await r.clone().json(); } catch (e) { json = null; }
    return { status: r.status, json, r };
  };
  try {
    const owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json.token;
    const person = async (name, rolesList) => {
      const r = await call('/api/admin/staff', 'POST', { name, username: name, roles: rolesList }, owner);
      await call('/api/admin/setup', 'POST', { token: new URL(r.json.setupLink).searchParams.get('setup'), password: `${name}-long-password` });
      return (await call('/api/admin/login', 'POST', { username: name, password: `${name}-long-password` })).json.token;
    };
    const ops = await person('mona', ['operations']);
    const wh = await person('adel', ['warehouse']);

    // A refused field says why.
    assert.strictEqual((await call('/api/admin/reports', 'POST', { kind: 'broken', text: 'x' }, ops)).json.code, 'reportStop');
    // Sent, with two pictures.
    const sent = await call('/api/admin/reports', 'POST', { kind: 'broken', stop: true, text: 'Send does nothing\nsecond line', pics: 2, ref: 'POD-1007', screen: { key: 'queue', name: { en: 'Production', ar: 'الإنتاج' } }, lang: 'ar' }, ops, { 'user-agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit Chrome/120 Mobile Safari' });
    assert.strictEqual(sent.status, 201, JSON.stringify(sent.json));
    assert.deepStrictEqual(sent.json, { no: 1, pics: 2, whatsapp: true });
    const png = await sharp({ create: { width: 300, height: 200, channels: 3, background: '#3366aa' } }).png().toBuffer();
    assert.strictEqual((await call('/api/admin/reports/1/pics/1', 'PUT', png, ops)).status, 200);
    assert.strictEqual((await call('/api/admin/reports/1/pics/2', 'PUT', Buffer.from('not a picture'), ops)).json.code, 'reportType');
    assert.strictEqual((await call('/api/admin/reports/1/pics/2', 'PUT', png, ops)).status, 200);
    assert.strictEqual((await call('/api/admin/reports/1/pics/3', 'PUT', png, ops)).json.code, 'reportPics');
    assert.strictEqual((await call('/api/admin/reports/1/pics/1', 'PUT', png, wh)).status, 404, 'not another person\'s report');

    // Mine only: the storekeeper sees none of it, not by its number either; its pictures are refused too.
    assert.deepStrictEqual((await call('/api/admin/reports/mine', 'GET', undefined, wh)).json.reports, []);
    assert.strictEqual((await call('/api/admin/reports/mine/1', 'GET', undefined, wh)).status, 404);
    assert.strictEqual((await call('/api/admin/reports/pics/1/1', 'GET', undefined, wh)).status, 404);
    assert.strictEqual((await call('/api/admin/reports', 'GET', undefined, wh)).status, 403, 'Management\'s list is Management\'s');
    const mine = await call('/api/admin/reports/mine/1', 'GET', undefined, ops);
    assert.strictEqual(mine.json.report.status, 'received');
    assert.deepStrictEqual(mine.json.report.pics.map((p) => p.n), [1, 2]);
    assert.ok(!('actions' in mine.json.report), 'the person\'s card has no saved details');
    assert.strictEqual((await call('/api/admin/reports/pics/1/1', 'GET', undefined, ops)).status, 200);

    // Management: every report, the card with what was sent by itself (no IP, no typed values), «اليوم»'s counts.
    const all = await call('/api/admin/reports', 'GET', undefined, owner);
    assert.deepStrictEqual([all.json.open, all.json.stop, all.json.reports.length], [1, 1, 1]);
    assert.strictEqual(all.json.reports[0].first, 'Send does nothing');
    const full = (await call('/api/admin/reports/all/1', 'GET', undefined, owner)).json.report;
    assert.deepStrictEqual([full.device, full.browser, full.ref], ['phone', 'Chrome · Android', 'POD-1007']);
    assert.ok(full.actions.some((a) => a.label.ar === 'دخل'), JSON.stringify(full.actions));
    assert.ok(!JSON.stringify(full).includes('127.0.0.1'));
    assert.deepStrictEqual((await call('/api/admin/today', 'GET', undefined, owner)).json.reports, { open: 1, stop: 1 });
    assert.strictEqual((await call('/api/admin/today', 'GET', undefined, ops)).json.reports, undefined);

    // The tech team: no key, a wrong key, then an answer: news for the person until they open it.
    assert.strictEqual((await call('/api/tech/reports', 'GET')).status, 403);
    assert.strictEqual((await call('/api/tech/reports', 'GET', undefined, null, { 'x-tech-key': 'x'.repeat(29) })).status, 403);
    const tech = (url, method, body) => call(url, method, body, null, { 'x-tech-key': key });
    assert.strictEqual((await tech('/api/tech/reports', 'GET')).json.reports[0].picUrls.length, 2);
    await tech('/api/tech/reports/1/answer', 'POST', { status: 'looking' });
    let list = (await call('/api/admin/reports/mine', 'GET', undefined, ops)).json;
    assert.deepStrictEqual([list.news, list.reports[0].status], [1, 'looking']);
    await call('/api/admin/reports/mine/1/seen', 'POST', {}, ops);
    assert.strictEqual((await call('/api/admin/reports/mine', 'GET', undefined, ops)).json.news, 0);
    await tech('/api/tech/reports/1/answer', 'POST', { text: 'Fixed: the button sends again.', status: 'fixed', live: true });
    list = (await call('/api/admin/reports/mine', 'GET', undefined, ops)).json;
    assert.deepStrictEqual([list.news, list.reports[0].status, list.reports[0].live, list.reports[0].stop], [1, 'fixed', true, false]);
    const card = (await call('/api/admin/reports/mine/1', 'GET', undefined, ops)).json.report;
    assert.strictEqual(card.answers[0].text, 'Fixed: the button sends again.');
    assert.ok(card.deleteOn > new Date(Date.now() + 89 * 86400e3).toISOString());

    // Many reports in a short time: refused, the text kept on the device.
    for (let i = 0; i < 4; i++) assert.strictEqual((await call('/api/admin/reports', 'POST', { kind: 'idea', stop: false, text: `idea ${i}` }, ops)).status, 201);
    assert.strictEqual((await call('/api/admin/reports', 'POST', { kind: 'idea', stop: false, text: 'one more' }, ops)).json.code, 'reportMany');

    // The clean-up, 91 days on: the pictures and saved details go, the words and answers stay.
    assert.strictEqual(app.locals.purgeReports(Date.now() + 91 * 86400e3), 1);
    const after = (await call('/api/admin/reports/all/1', 'GET', undefined, owner)).json.report;
    assert.deepStrictEqual([after.purged, after.pics.length, after.actions.length, after.text.startsWith('Send'), after.answers.length], [true, 0, 0, true, 1]);
    assert.strictEqual((await call('/api/admin/reports/pics/1/1', 'GET', undefined, ops)).status, 404);
    assert.ok(!fs.existsSync(path.join(dataDir, 'team-reports', '1-1.jpg')));

    // The emergency login reports too, under its own name.
    const em = await call('/api/admin/reports', 'POST', { kind: 'question', stop: false, text: 'How do I…' }, owner);
    assert.strictEqual(em.status, 201);
    const emRow = (await call('/api/admin/reports', 'GET', undefined, owner)).json.reports.find((r) => r.no === em.json.no);
    assert.deepStrictEqual([emRow.emergency, emRow.who], [true, null]);
  } finally {
    if (server.closeAllConnections) server.closeAllConnections();
    server.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});
