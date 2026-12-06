'use strict';

// QA #322: an option sent as a list, an object or true is refused (never read as its first item). It was first found on the #306
// gloss option; since 5 Dec 2026 (#339/#340) business cards and folded cards have no gloss option, so the point is kept with the
// lamination option, which every business card has. With the finishes switched on or off. (This file held the tests of "let our
// team place the gloss" until Management removed it on 5 Dec 2026, #339.)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApp } = require('../src/app');

const open = [{ max: 1e6, ms: 1000 }];
const SIDE = { editor: { objects: [{ type: 'image', src: 'x' }, { type: 'i-text', text: 'Sara' }] } };

async function start(extra) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-optionlist-'));
  const app = createApp({ dataDir, adminPassword: 'secret', cleanupEvery: 0, requireApproval: true, limits: { designs: open, orders: open, reorder: open }, ...extra });
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (u, b, h = {}) => fetch(base + u, { method: 'POST', headers: { 'Content-Type': 'application/json', ...h }, body: JSON.stringify(b) });
  const stop = () => { if (server.closeAllConnections) server.closeAllConnections(); server.close(); fs.rmSync(dataDir, { recursive: true, force: true }); };
  return { post, stop };
}
const biz = (options) => ({ productId: 'bizcards', color: 'matte', size: '100', options, sides: { front: SIDE } });

for (const extra of [{}, { finishes: true }]) {
  test(`QA #322: an option sent as a list (or any non-text value) is refused (finishes ${extra.finishes ? 'on' : 'off'})`, { timeout: 120000 }, async () => {
    const s = await start(extra);
    try {
      for (const lamination of [['matte'], ['none'], true, 1, { id: 'matte' }, { id: ['matte'] }]) {
        const r = await s.post('/api/designs', biz({ lamination }));
        assert.strictEqual(r.status, 400, `${JSON.stringify(lamination)}: ${await r.clone().text()}`);
      }
      // Text still works.
      assert.strictEqual((await s.post('/api/designs', biz({ lamination: 'matte' }))).status, 201);
      assert.strictEqual((await s.post('/api/designs', biz({ lamination: 'none' }))).status, 201);
    } finally {
      s.stop();
    }
  });
}
