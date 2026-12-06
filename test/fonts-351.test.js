'use strict';
// #351 (Management, 5 Dec 2026): a font added by the team. Management adds at once; a Catalogue member's font waits in
// «الموافقات» and is added when approved. Added fonts are listed for the editor and served from /fonts/custom/.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApp } = require('../src/app');

const PROTECTED = ['boss41'];
const FONT = fs.readFileSync(path.join(__dirname, '..', 'src', 'book-fonts', 'cairo-arabic-700-normal.ttf'));
let server;
let base;
let dataDir;
let owner;
const call = async (url, method = 'GET', body, token) => {
  const r = await fetch(base + url, {
    method,
    headers: { ...(body !== undefined && !Buffer.isBuffer(body) ? { 'Content-Type': 'application/json' } : { 'Content-Type': 'application/octet-stream' }), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : Buffer.isBuffer(body) ? body : JSON.stringify(body),
  });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
};
const member = async (username, roles) => {
  const r = await call('/api/admin/staff', 'POST', { name: username.toUpperCase(), username, roles }, owner);
  assert.strictEqual(r.status, 201, r.text);
  const token = new URL(r.json.setupLink).searchParams.get('setup');
  assert.strictEqual((await call('/api/admin/setup', 'POST', { token, password: `${username}-long-password` })).status, 200);
  return (await call('/api/admin/login', 'POST', { username, password: `${username}-long-password` })).json.token;
};

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-fonts-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, requireApproval: false, protectedStaff: PROTECTED });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json.token;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('#351: Management adds a font at once; it is listed for the editor and served', async () => {
  const q = '?nameEn=Brand%20Bold&nameAr=%D8%A8%D8%B1%D8%A7%D9%86%D8%AF&scripts=ar&licence=1&file=brand.ttf';
  const noTick = await call('/api/admin/fonts?nameEn=Brand%20Bold&scripts=ar', 'POST', FONT, owner);
  assert.strictEqual(noTick.status, 400);
  assert.strictEqual(noTick.json.code, 'fontLicenceMissing');
  const r = await call('/api/admin/fonts' + q, 'POST', FONT, owner);
  assert.strictEqual(r.status, 201, r.text);
  assert.strictEqual(r.json.font.family, 'Brand Bold');
  assert.strictEqual(r.json.font.weight, 700);
  const list = await call('/api/admin/fonts', 'GET', undefined, owner);
  assert.strictEqual(list.json.fonts.length, 1);
  assert.ok(list.json.siteFamilies >= 40, 'the site’s own families counted');
  const pub = await call('/api/fonts/custom');
  assert.deepStrictEqual(pub.json.fonts.map((f) => [f.family, f.weights, f.arabic]), [['Brand Bold', [700], true]]);
  const css = await call('/fonts/custom.css');
  assert.match(css.text, /font-family: "Brand Bold"/);
  const url = css.text.match(/url\("([^"]+)"\)/)[1];
  const file = await fetch(base + url);
  assert.strictEqual(file.status, 200);
  assert.strictEqual(Buffer.from(await file.arrayBuffer()).length, FONT.length);
  const again = await call('/api/admin/fonts' + q, 'POST', FONT, owner);
  assert.strictEqual(again.json.code, 'fontExists');
  assert.strictEqual((await call(`/api/admin/fonts/${r.json.font.id}`, 'DELETE', undefined, owner)).status, 200);
  assert.deepStrictEqual((await call('/api/fonts/custom')).json.fonts, []);
  assert.strictEqual((await fetch(base + url)).status, 404, 'a removed font is no longer served');
});

test('#351: a Catalogue member’s font waits in «الموافقات», then is added when approved; a bad file never waits', async () => {
  const cat = await member('nour', ['catalogue']);
  const bad = await call('/api/admin/fonts?nameEn=Nope&scripts=en&licence=1', 'POST', Buffer.from('not a font at all, just text here'), cat);
  assert.strictEqual(bad.status, 400);
  assert.strictEqual(bad.json.code, 'fontBadType');
  const r = await call('/api/admin/fonts?nameEn=Shop%20Kufi&scripts=ar&licence=1', 'POST', FONT, cat);
  assert.strictEqual(r.status, 202, r.text);
  assert.strictEqual(r.json.pending, true);
  const list = await call('/api/admin/fonts', 'GET', undefined, cat);
  assert.deepStrictEqual(list.json.fonts, []);
  assert.deepStrictEqual(list.json.waiting.map((w) => w.nameEn), ['Shop Kufi']);
  const ok = await call(`/api/admin/approvals/${r.json.approval.id}/approve`, 'POST', {}, owner);
  assert.ok(ok.status < 300, ok.text);
  const after = await call('/api/admin/fonts', 'GET', undefined, owner);
  assert.deepStrictEqual(after.json.fonts.map((f) => f.family), ['Shop Kufi']);
  assert.deepStrictEqual(after.json.waiting, []);
});
