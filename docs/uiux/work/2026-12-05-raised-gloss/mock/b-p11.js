// Picture 11: the preview window on a phone. 11a: the «لمعة» tab with the three views; 11b: the 3D card with the raised shine.
const L = require('./b-lib');
const sharp = require('/home/user/test/node_modules/sharp');
const langs = process.argv[2] ? [process.argv[2]] : ['ar', 'en'];
const D = '/tmp/claude-0/s/648517087483/scratchpad/gloss/b/';
async function quadOf(page, dsf) {
  const buf = await page.screenshot({ type: 'png' });
  const { data, info } = await sharp(buf).raw().toBuffer({ resolveWithObject: true });
  let tl = [1e9, null], tr = [-1e9, null], br = [-1e9, null], bl = [1e9, null]; let n = 0;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    const i = (y * info.width + x) * info.channels; const r = data[i], g = data[i + 1], b = data[i + 2];
    if (r > 235 && g > 232 && r - b >= 6 && r - b <= 24) { n++; const s = x + y, d = x - y; if (s < tl[0]) tl = [s, [x, y]]; if (d > tr[0]) tr = [d, [x, y]]; if (s > br[0]) br = [s, [x, y]]; if (d < bl[0]) bl = [d, [x, y]]; }
  }
  const q = [tl[1], tr[1], br[1], bl[1]].map((p) => [p[0] / dsf, p[1] / dsf]);
  return { q, n };
}
(async () => {
  const b = await L.chromium.launch();
  for (const lang of langs) {
    const page = await L.newPage(b, { lang, w: 360, h: 780, dsf: 2 });
    await L.openEditor(page, 'bizcards');
    await page.addStyleTag({ content: L.CSS });
    await page.addScriptTag({ path: L.path.join(L.HERE, 'b-inpage.js') });
    await L.addCard(page, lang, 'front');
    await page.waitForTimeout(400);
    await page.evaluate(() => { const e = window.__editor; e.st.issueObjs = new Set(); e.canvas.discardActiveObject(); e.canvas.requestRenderAll(); });
    const maskUrl = await page.evaluate(() => G.glossMask(['name', 'logo'], 4));
    // open the preview window
    await page.evaluate(() => [...document.querySelectorAll('button')].filter((x) => x.offsetParent && /معاينة حية|Live preview/.test(x.textContent))[0].click());
    await page.waitForTimeout(3000);
    // the new tab
    await page.evaluate(() => {
      const tabs = document.querySelector('.pv-tabs'); const btn = document.createElement('button'); btn.className = 'side-tab'; btn.dataset.pvTab = 'gloss'; btn.textContent = G.t('pvTab'); tabs.appendChild(btn);
    });
    // ---- 11a: the Gloss tab active, the three views, the guide line
    await page.evaluate(() => {
      document.querySelectorAll('.pv-tabs .side-tab').forEach((x) => x.classList.toggle('active', x.dataset.pvTab === 'gloss'));
      const row = document.createElement('div'); row.className = 'side-tabs pv-views'; row.id = 'pv-views';
      row.innerHTML = [['vArt', false], ['vOnly', false], ['vOver', true]].map(([k, on]) => `<button class="side-tab ${on ? 'active' : ''}" data-pv-view="${k}">${G.esc(G.t(k))}</button>`).join('');
      document.getElementById('pv-sides').after(row);
      const hint = document.getElementById('pv-hint'); hint.textContent = G.t('pvNote'); hint.classList.add('gloss-pv-note');
      const z = document.querySelector('.pv-zoom-btn'); if (z) z.style.display = 'none';
    });
    await page.waitForTimeout(500);
    const { q, n } = await quadOf(page, 2);
    console.log(lang, '11a quad', JSON.stringify(q), n);
    await page.evaluate(({ q, maskUrl }) => { G.cardLayer({ quad: q, mask: maskUrl, mode: 'over', W: 360, H: 220 }); }, { q, maskUrl });
    await page.waitForTimeout(300);
    await L.save(page, `g11a-preview-views-${lang}-360`);
    // ---- 11b: the 3D tab, the card with its shine
    await page.evaluate(() => { document.querySelectorAll('.gloss-card-layer').forEach((x) => x.remove()); document.getElementById('pv-views').remove(); const hint = document.getElementById('pv-hint'); });
    await page.click('[data-pv-tab="3d"]'); await page.waitForTimeout(2500);
    await page.evaluate(() => { const s = document.getElementById('pv-spin'); if (s && s.checked) s.click(); });
    await page.waitForTimeout(600);
    await page.evaluate(() => {
      document.querySelectorAll('.pv-tabs .side-tab').forEach((x) => { /* keep 3D active */ });
      const tabs = document.querySelector('.pv-tabs'); if (!tabs.querySelector('[data-pv-tab=gloss]')) { const btn = document.createElement('button'); btn.className = 'side-tab'; btn.dataset.pvTab = 'gloss'; btn.textContent = G.t('pvTab'); tabs.appendChild(btn); }
      const hint = document.getElementById('pv-hint'); if (hint) { hint.textContent = G.t('pvTurn'); hint.classList.add('gloss-pv-note'); }
    });
    await page.waitForTimeout(400);
    const q3 = await quadOf(page, 2);
    console.log(lang, '11b quad', JSON.stringify(q3.q), q3.n);
    await page.screenshot({ path: D + `p11b-${lang}-raw.png` });
    await page.evaluate(({ q, maskUrl, lang }) => { G.cardLayer({ quad: q, mask: maskUrl, mode: 'sheen', W: 360, H: 220, bands: [{ c: lang === 'ar' ? .62 : .47, w: .14 }, { c: .13, w: .10 }] }); }, { q: q3.q, maskUrl, lang });
    await page.waitForTimeout(300);
    await L.save(page, `g11b-preview-3d-${lang}-360`);
    await page.context().close();
  }
  await b.close();
})();
