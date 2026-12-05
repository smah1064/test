'use strict';

// Raised gloss (#306 second sheet, E9, card C1; owner's yes 5 Dec 2026, "Build as drawn"): the list of ready designs says
// which ones carry gloss, so the editor's Templates grid can tag them «لمعة بارزة». The server's part is `libraryHasGloss`
// in src/app.js (`// ed:`, wiring for the main chat to review). A ready design is made the way Management makes one: a
// share, then POST /api/admin/library, which copies the share's objects with the editor's `gloss` / `glossOnly` flags.
// The tag and the banner in the browser: test/e2e/gloss-ready-off.e2e.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');

const open = [{ max: 1e6, ms: 1000 }];
async function start(extra, keepDir) {
  const dataDir = keepDir || fs.mkdtempSync(path.join(os.tmpdir(), 'pod-libgloss306-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', cleanupEvery: 0, limits: { designs: open, shares: open, artwork: open }, ...extra });
  const server = await new Promise((resolve) => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = async (u, b, token) => {
    const r = await fetch(base + u, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(b) });
    const j = await r.json().catch(() => ({}));
    assert.ok(r.status < 300, `${u}: ${r.status} ${JSON.stringify(j)}`);
    return j;
  };
  const { token } = await post('/api/admin/login', { password: 'secret' });
  const png = await sharp({ create: { width: 4, height: 4, channels: 3, background: '#ffffff' } }).png().toBuffer();
  /** A ready design from `objects` (as the editor serialises them); returns its library id. */
  const publish = async (objects, name) => {
    const share = await post('/api/shares', {
      productId: 'bizcards', color: 'white', size: '100',
      sides: { front: { objects, area: { x: 70, y: 220, w: 360, h: 220 } } },
      previews: { front: `data:image/png;base64,${png.toString('base64')}` },
    });
    return (await post('/api/admin/library', { share: share.id, nameEn: name, nameAr: name, category: 'business' }, token)).id;
  };
  const cards = async () => (await (await fetch(`${base}/api/library?for=editor`)).json()).designs;
  return {
    dataDir, publish, cards,
    async close(keep) { await new Promise((r) => server.close(r)); if (!keep) fs.rmSync(dataDir, { recursive: true, force: true }); },
  };
}

const text = (name, extra = {}) => ({ type: 'textbox', version: '5.3.0', left: 100, top: 100, width: 200, height: 30, text: name, name, fontSize: 24, fill: '#111111', ...extra });
const GLOSSY = [text('name', { gloss: true }), text('title'), { type: 'rect', version: '5.3.0', left: 80, top: 80, width: 20, height: 100, fill: '#000000', glossOnly: true, name: 'border' }];
const PLAIN = [text('name'), text('title')];
// (a gloss flag inside a group counts too: the editor saves a group's children inside `objects`)
const IN_GROUP = [{ type: 'group', version: '5.3.0', left: 90, top: 90, width: 220, height: 60, objects: [text('a'), text('b', { gloss: true })] }];

test('#306 E9: with gloss on, the list marks the ready designs that carry gloss, and only those', async () => {
  const srv = await start({ raisedGloss: true });
  try {
    const g = await srv.publish(GLOSSY, 'Glossy card');
    const p = await srv.publish(PLAIN, 'Plain card');
    const gr = await srv.publish(IN_GROUP, 'Grouped card');
    const list = await srv.cards();
    const by = (id) => list.find((d) => d.id === id);
    assert.ok(by(g) && by(p) && by(gr), 'all three are listed');
    assert.strictEqual(by(g).gloss, true);
    assert.strictEqual(by(gr).gloss, true, 'a flag inside a group');
    assert.ok(!('gloss' in by(p)), 'a plain design says nothing');
    // The same answer the second time (read once and kept).
    assert.strictEqual((await srv.cards()).find((d) => d.id === g).gloss, true);
    // Seeded designs (templates, not objects) never carry the field.
    assert.ok(list.filter((d) => d.kind !== 'objects').every((d) => !('gloss' in d)));
  } finally { await srv.close(); }
});

test('#306 E9: with gloss switched off for the shop, no card says gloss (the editor shows no tag)', async () => {
  const srv = await start({ raisedGloss: false });
  try {
    const g = await srv.publish(GLOSSY, 'Glossy card');
    const card = (await srv.cards()).find((d) => d.id === g);
    assert.ok(card, 'listed');
    assert.ok(!('gloss' in card));
  } finally { await srv.close(); }
});

test('#306 E9: a damaged design file is read as no gloss, and the list still answers', async () => {
  // (The answer is kept from the first time a card is made, which is the POST that creates the design: its file is written once
  // and never changes. So the files are damaged while the shop is closed, and a new start reads them afresh.)
  const first = await start({ raisedGloss: true });
  const bad = await first.publish(GLOSSY, 'Damaged');
  const notList = await first.publish(GLOSSY, 'Not a list');
  const ok = await first.publish(GLOSSY, 'Good');
  await first.close(true);
  const dir = path.join(first.dataDir, 'library');
  assert.ok(fs.existsSync(path.join(dir, `${bad}.json`)), 'the design file is where the server reads it');
  fs.writeFileSync(path.join(dir, `${bad}.json`), '{ not json');
  fs.writeFileSync(path.join(dir, `${notList}.json`), JSON.stringify({ gloss: true }));
  const srv = await start({ raisedGloss: true }, first.dataDir);
  try {
    const list = await srv.cards();
    assert.ok(!('gloss' in list.find((d) => d.id === bad)));
    assert.ok(!('gloss' in list.find((d) => d.id === notList)));
    assert.strictEqual(list.find((d) => d.id === ok).gloss, true);
  } finally { await srv.close(); }
});
