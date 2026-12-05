// Lot D (fd-), #340: shoots every picture of the lot again and checks it. One command, from the repo root:
//
//   NODE_PATH=/opt/node-tools/node_modules node docs/uiux/work/2026-12-05-finishes-letterheads-folders/mock/fd-shoot.js [filter]
//
// Needs the local copy of the shop (FD_SHOP, default http://localhost:4703; started as lots-brief.md says, never the live site)
// and its scratch folder (FD_SCRATCH). The first run makes the local designs, carts and orders (fd-setup.js) when
// FD_SCRATCH/state.json is missing. An optional word shoots only the frames whose id holds it (`… fd-shoot.js f42`).
// Writes PNGs (device scale 2) to ../img and the checks' lines to FD_SCRATCH/checks.txt.
const L = require('./fd-lib.js');
const { fs, path } = L;
const filter = process.argv[2] || '';

(async () => {
  if (!(await L.shopUp())) { console.log('The local copy at ' + L.SHOP + ' does not answer. Start it as lots-brief.md says, then run this again.'); process.exit(1); }
  if (!L.state()) {
    console.log('No state.json in ' + L.SCRATCH + ': making the local designs, carts and orders first (fd-setup.js).');
    require('child_process').execFileSync(process.execPath, [path.join(L.HERE, 'fd-setup.js')], { stdio: 'inherit', env: process.env });
  }
  const browser = await L.chromium.launch();
  const all = Object.assign({}, require('./fd-preview.js').frames, require('./fd-after.js').frames);
  for (const id of Object.keys(all)) {
    if (filter && id.indexOf(filter) < 0) continue;
    try { await all[id](browser); } catch (e) { L.out(id); L.say(false, 'the frame did not finish: ' + String(e.message || e).split('\n')[0]); }
  }
  // the sheets: several shots of one frame side by side, with the designer's captions
  await require('./fd-sheets.js').shoot(browser, filter);
  await browser.close();
  L.out(L.failedCount() ? L.failedCount() + ' check(s) failed' : 'all checks passed');
  fs.writeFileSync(path.join(L.SCRATCH, 'checks' + (filter ? '-' + filter : '') + '.txt'), L.lines.join('\n') + '\n');
  process.exit(L.failedCount() ? 1 : 0);
})();
