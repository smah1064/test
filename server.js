'use strict';

const path = require('path');
const { createApp } = require('./src/app');
const { weakPassword } = require('./src/security');

// A background task's error (a save refused while another copy of the app holds the data, src/store.js, Code check #210;
// a failed e-mail…) is logged, never left to stop the whole shop: Node 22 ends the process on an unhandled rejection.
process.on('unhandledRejection', (err) => console.error('[unhandled]', err));

const port = Number(process.env.PORT) || 3000;
const dataDir = process.env.DATA_DIR || path.join(__dirname, 'data');
let adminPassword = process.env.ADMIN_PASSWORD;
if (!adminPassword) {
  adminPassword = 'admin';
  console.warn('ADMIN_PASSWORD is not set; the production dashboard password is "admin". Set ADMIN_PASSWORD before going live.');
} else if (weakPassword(adminPassword)) {
  console.warn('ADMIN_PASSWORD is easy to guess. Use 16+ characters mixing letters, numbers and symbols.');
}

// One-time changes to the shop's ready designs (each runs once, then is remembered with the shop's data):
// 'pause-no-artwork': where the shop has designs drawn with real artwork (clothes, mugs, home...), only
// those are offered; designs made only of text, shapes and icons stay on the other products (business
// cards, invitations, laser pieces...), and the ones left with no product are paused. The owner changes
// either from the admin (Ready designs).
// mainOnce 'pause-wedding-2026-12-06' (Management, 6 Dec 2026): the wedding designs the shop had are paused once, for
// the new wedding invitation templates (src/app.js runMainOnce).
// Private preview: the real shop starts private the first time it runs with this (only invited people,
// the owner and staff get in; the owner opens it to everyone from the dashboard). PREVIEW_LOCK=off
// skips that for test copies (QA, local runs).
createApp({ dataDir, adminPassword, libraryOnce: ['pause-no-artwork', 'unpause-artwork-enough', 'freeze-text-rule'], mainOnce: ['pause-wedding-2026-12-06'], previewStart: process.env.PREVIEW_LOCK !== 'off' }).listen(port, () => {
  console.log(`Print-on-demand shop running at http://localhost:${port}`);
  console.log(`Production dashboard:            http://localhost:${port}/admin`);
});
