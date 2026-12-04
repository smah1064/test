'use strict';
// A throwaway local copy of the shop, set up like the real one (server.js), on a free port.
const fs = require('fs');
const os = require('os');
const path = require('path');
const REPO = process.env.UXLAB_REPO || '/home/user/test';   // the routine check points this at a copy of the live branch
const { createApp } = require(path.join(REPO, 'src/app'));
const OPEN = Object.fromEntries(['designs', 'designsAll', 'orders', 'shares', 'artwork', 'draftSave'].map((k) => [k, [{ max: 1e6, ms: 1000 }]]));
async function startShop({ prepay = false } = {}) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'uxlab-'));
  const app = createApp({ dataDir, adminPassword: 'pw-local-only', limits: OPEN, cleanupEvery: 0, prepayOnly: prepay,
    libraryOnce: ['pause-no-artwork', 'unpause-artwork-enough', 'freeze-text-rule'], previewStart: false });
  const server = await new Promise((res) => { const s = app.listen(0, '127.0.0.1', () => res(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  return { base, dataDir, async close() { if (server.closeAllConnections) server.closeAllConnections(); await new Promise((r) => server.close(r)); fs.rmSync(dataDir, { recursive: true, force: true }); } };
}
module.exports = { startShop, REPO };
