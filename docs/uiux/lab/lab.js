'use strict';
// Helpers for the admin-panel review: a local throwaway shop on a data folder of my own (kept between runs).
const fs = require('fs');
const path = require('path');
const REPO = process.env.UXLAB_REPO || '/home/user/test';
const LAB = path.resolve(__dirname, '..');
const { createApp } = require(path.join(REPO, 'src/app'));
const sharp = require(path.join(REPO, 'node_modules/sharp'));
const OPEN = Object.fromEntries(['designs', 'designsAll', 'orders', 'shares', 'artwork', 'draftSave', 'accountSignup'].map((k) => [k, [{ max: 1e6, ms: 1000 }]]));
const PW = 'pw-local-only';
async function startAt(dataDir, { prepay = false } = {}) {
  fs.mkdirSync(dataDir, { recursive: true });
  const app = createApp({ dataDir, adminPassword: PW, limits: OPEN, cleanupEvery: 0, prepayOnly: prepay,
    libraryOnce: ['pause-no-artwork', 'unpause-artwork-enough', 'freeze-text-rule'], previewStart: false });
  const server = await new Promise((res) => { const s = app.listen(0, '127.0.0.1', () => res(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  return { base, dataDir, async close() { if (server.closeAllConnections) server.closeAllConnections(); await new Promise((r) => server.close(r)); } };
}
/** A copy of the seeded data in a fresh folder, and a shop on it (each run starts from the same state). */
async function startCopy(name = 'run') {
  const dst = path.join(__dirname, 'data', `${name}-${process.pid}`);
  fs.rmSync(dst, { recursive: true, force: true });
  fs.cpSync(path.join(__dirname, 'data', 'seed'), dst, { recursive: true });
  const s = await startAt(dst);
  const close = s.close;
  s.close = async () => { await close(); fs.rmSync(dst, { recursive: true, force: true }); };
  return s;
}
module.exports = { startAt, startCopy, REPO, LAB, PW, sharp };
