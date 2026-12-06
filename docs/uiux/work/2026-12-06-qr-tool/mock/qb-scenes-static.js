// qb-: S14 (the team's job card) and S15 (the customer's proof page). Arabic, 360 wide, scale 2.
//   needs: node qb-serve.js 4346 (static pages) and the local copy of the site on 4345 (the proof page's own scripts, answers faked below)
//   cd /home/user/test && NODE_PATH=/opt/node-tools/node_modules node docs/uiux/work/2026-12-06-qr-tool/mock/qb-scenes-static.js [s14 s15]
const L = require('./qb-lib.js');
const only = process.argv.slice(2); const run = (n) => !only.length || only.includes(n);
const grow = async (p, sel) => {
  for (let i = 0; i < 2; i++) {
    const h = await p.evaluate((sel) => { if (!sel) return Math.ceil(document.documentElement.scrollHeight); const e = document.querySelector(sel), b = e.querySelector('.na-panel-body'); return Math.ceil(e.getBoundingClientRect().height - b.clientHeight + b.scrollHeight); }, sel);
    await p.setViewportSize({ width: 360, height: Math.max(h + 1, 700) }); await p.waitForTimeout(250);
  }
};
(async () => {
  const b = await L.browser();
  if (run('s14')) {
    for (const [pw, name] of [['hidden', 'qb-s14-ar-360'], ['shown', 'qb-s14-ar-360-shown']]) {
      const c = await L.ctx(b); const p = await c.newPage(); p.errors = []; p.on('console', (m) => { if (m.type() === 'error') p.errors.push(m.text()); }); p.on('pageerror', (e) => p.errors.push(e.message));
      await p.goto(`${L.STATIC}/qb-s14.html?pw=${pw}`, { waitUntil: 'networkidle' }); await p.waitForSelector('html[data-ready]'); await p.evaluate(() => document.fonts.ready);
      await grow(p, '#panel'); await L.save(p, name, { scope: '.na-card:has(.qb-codes), .pill.qr-pill', secret: pw === 'hidden' ? 'nile2026' : undefined }); console.log(name, p.errors); await c.close();
    }
  }
  if (run('s15')) {
    const fs = require('fs'), path = require('path');
    const proof = { status: 'awaiting_approval', team: false, order: { id: 'ord-qb', number: 'POD-1044' },
      item: { id: 'it-qb', position: 1, productName: { ar: 'ستاند أكريليك للمنيو والـ QR', en: 'Acrylic menu and QR stand' } },
      proof: { proofHash: 'qb', version: 1, process: 'uv', product: { name: { ar: 'ستاند أكريليك للمنيو والـ QR', en: 'Acrylic menu and QR stand' } }, color: { name: { ar: 'شفاف كريستال', en: 'Crystal clear' }, hex: '#e8f1f4' }, size: { label: { ar: 'ستاند واحد (A6)', en: 'One stand (A6)' } }, copies: 1,
        sides: [{ id: 'front', name: { ar: 'الواجهة', en: 'Front' }, widthIn: 4.13, heightIn: 5.83, bleedIn: 0, safeIn: 0, previewUrl: '/qb-art-stand.png', artworkUrl: '/qb-art-stand.png', widthPx: 1240, heightPx: 1748, dpi: 300 }],
        preflight: { status: 'pass', checks: [] }, review: { needed: false } } };
    for (const [pw, name] of [['hidden', 'qb-s15-ar-360'], ['shown', 'qb-s15-ar-360-shown']]) {
      const c = await L.ctx(b); const p = await c.newPage(); p.errors = []; p.on('console', (m) => { if (m.type() === 'error') p.errors.push(m.text()); }); p.on('pageerror', (e) => p.errors.push(e.message));
      await p.route('**/api/proofs/qb-token', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(proof) }));
      await p.route('**/qb-art-stand.png', (r) => r.fulfill({ status: 200, contentType: 'image/png', body: fs.readFileSync(path.join(L.M, 'qb-art-stand.png')) }));
      await p.goto(`${L.SITE}/proof?t=qb-token`, { waitUntil: 'networkidle' }); await p.waitForSelector('.approve-check'); await p.addStyleTag({ path: path.join(L.M, 'qb.css') });
      await p.evaluate(([W, shown]) => {
        const w = (k, p) => { const s = W.qr[k] != null ? W.qr[k] : W.site[k]; if (s == null) throw new Error('word missing ' + k); return s.replace(/\{(\w+)\}/g, (_, x) => (p && p[x] != null ? p[x] : '')); };
        const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
        const isolate = (key, params) => { const keep = {}; Object.keys(params).forEach((k) => { keep[k] = '{' + k + '}'; }); return w(key, keep).split(/(\{\w+\})/).map((x) => { const m = /^\{(\w+)\}$/.exec(x); return m ? `<bdi dir="ltr">${esc(params[m[1]])}</bdi>` : esc(x); }).join(''); };
        const secret = shown ? '<bdi class="qb-sku" dir="ltr" id="qb-pw">nile2026</bdi>' : `<bdi class="qb-sku" dir="ltr" id="qb-pw" aria-label="${esc(w('admin.qr.hidden'))}">••••••••</bdi>`;
        const block = document.createElement('div'); block.className = 'qb-proof-codes'; block.setAttribute('role', 'group'); block.setAttribute('aria-labelledby', 'qb-codes-h');
        block.innerHTML = `<h4 id="qb-codes-h">${esc(w('proof.qr.title'))}</h4><p class="muted small">${esc(w('proof.qr.test'))}</p><ul>
          <li><b>${esc(w('qr.type.link'))}</b><p>${isolate('qr.opens.link', { link: 'https://cafenile.example/menu' })}</p></li>
          <li><b>${esc(w('qr.type.wifi'))}</b><p>${isolate('qr.opens.wifi', { name: 'CafeNile' })}</p><div class="qb-secret"><span class="muted">${esc(w('admin.qr.pass'))}:</span>${secret}<button type="button" class="btn btn-sm" aria-pressed="${shown}" aria-controls="qb-pw">${esc(w(shown ? 'proof.qr.hide' : 'proof.qr.show'))}</button></div></li></ul>`;
        const tick = document.querySelector('.approve-check'); tick.parentNode.insertBefore(block, tick);
        tick.querySelector('span').textContent = w('proof.ok.qr');
      }, [L.words, pw === 'shown']);
      await L.save(p, name, { full: true, scope: '.qb-proof-codes, .approve-check', secret: pw === 'hidden' ? 'nile2026' : undefined }); console.log(name, p.errors); await c.close();
    }
  }
  await b.close(); L.writeChecks();
})();
