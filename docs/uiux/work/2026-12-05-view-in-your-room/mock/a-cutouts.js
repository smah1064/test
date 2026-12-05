// Designer A: cut-outs of each pilot piece from the site's own 3D preview (transparent background), for the
// camera-view stand-ins (v6-v10). The piece is turned straight and seen from a chosen direction; the floor shadow is hidden
// for wall pieces (it is a table shadow in the 3D tab). Output: mock/a-cut/<product>-<view>.png
const { chromium } = require('playwright');
const W = require('./win-shared');
const S = require('./samples.json');
const ONLY = process.argv[2];
const jobs0 = [
  { p: 'poster', size: '45x60', colour: 'black', views: { dir: [0.10, 0.04, 1], turn: 0, shadow: false } },
  { p: 'canvas', size: '40x60', colour: 'wrap', views: { dir: [0.16, 0.05, 1], turn: 0, shadow: false } },
  { p: 'canvaswide', size: '40x60', colour: 'wrap', views: { dir: [0.16, 0.05, 1], turn: 0, shadow: false } },
  { p: 'calligraphypanel', size: '60x120', colour: 'walnut', views: { dir: [0.1, 0.04, 1], turn: 0, shadow: false } },
  { p: 'prayermat', size: '65x115', colour: 'white', views: { dir: [0, 1.25, 1], turn: 0, shadow: false } },
  { p: 'mug', size: '11oz', colour: 'white', views: { dir: [-0.12, 0.22, 1], turn: 0.85, shadow: true } },
];
const jobs = ONLY ? jobs0.filter((j) => j.p === ONLY) : jobs0;
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 1000 }, deviceScaleFactor: 2 });
  await W.setLang(ctx, 'ar');
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGEERR', e.message));
  for (const j of jobs) {
    const s = S[j.p];
    const url = s.designPage.replace(/size=[^&]*/, 'size=' + j.size).replace(/color=[^&]*/, 'color=' + j.colour) + (s.designPage.includes('size=') ? '' : '&size=' + j.size);
    await W.openDesignWindow(page, { url, tab: '3d', wait: 2500 });
    const v = j.views;
    const info = await page.evaluate(({ dir, turn, shadow }) => {
      document.getElementById('pv-body').style.background = 'none';
      const d = document.getElementById('pv-3d').__pod3d;
      const { camera, controls, scene } = d;
      controls.autoRotate = false;
      let piece = null; let best = -1;
      scene.children.forEach((o) => { let n = 0; o.traverse((c) => { if (c.isMesh) n++; }); if (n > best && !o.isLight) { best = n; piece = o; } });
      if (turn != null) piece.rotation.y = turn;
      if (!shadow) scene.children.forEach((o) => { if (o !== piece && o.isMesh) o.visible = false; });
      const dist = camera.position.distanceTo(controls.target);
      const V = camera.position.constructor;
      const dv = new V(...dir).normalize();
      camera.position.copy(controls.target).addScaledVector(dv, dist * 0.92);
      controls.update();
      return { names: scene.children.map((o) => o.type + ':' + (o.name || '')).join(',') };
    }, v);
    await page.waitForTimeout(1200);
    const data = await page.evaluate(() => document.querySelector('#pv-3d canvas').toDataURL('image/png'));
    require('fs').writeFileSync(`a-cut/${j.p}.png`, Buffer.from(data.split(',')[1], 'base64'));
    console.log(j.p, info.names);
  }
  await b.close();
})();
