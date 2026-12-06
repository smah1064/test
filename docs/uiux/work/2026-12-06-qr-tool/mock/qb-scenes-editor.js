// qb-: the editor pictures S8, S9, S11, S12, S13 (Arabic, 360 x 780, scale 2). Real editor page of the local copy + QBE parts.
//   cd /home/user/test && NODE_PATH=/opt/node-tools/node_modules node docs/uiux/work/2026-12-06-qr-tool/mock/qb-scenes-editor.js [s8 s9a s9b s11 s12a s12b s13]
const L = require('./qb-lib.js');
const only = process.argv.slice(2);
const run = (n) => !only.length || only.includes(n);

/** Sara's business card (front) with the WhatsApp code (selectable) and a second code, a Link to her work. */
const card = async (p, selected, ink, cm) => {
  await p.evaluate(async ([selected, ink, cm]) => {
    const { fonts, text, code, select, strip, floatBar, hint, W } = QBE; await fonts();
    const D = QBDATA, a = QBE.area(), U = a.w / 9, right = a.x + a.w - 24;
    const cy = a.y + a.h / 2;
    // the other lot's card (qa-s10): name, title, phone and e-mail at the right, the WhatsApp code at the left, 2.6 cm of dark squares (rule 11: minimum 2 cm x 1.3)
    text(D.sara.name, { right, top: a.y + 30, fontSize: 32, fontWeight: 700 });
    text(D.sara.title, { right, top: a.y + 82, fontSize: 18, fill: '#4a5160' });
    text('0100 123 4567', { right, top: a.y + 140, fontSize: 15 });
    text(D.sara.email, { right, top: a.y + 166, fontSize: 15 });
    window.__gW = code(D.wa.text, { cm: cm || 2.6, cmW: 9, x: a.x + 24 + 1.32 * U * 1.3, y: cy, ink });
    if (selected) { select(window.__gW); strip(ink || '#000'); floatBar(window.__gW); hint(W('qr.opens.wa', { phone: D.wa.phone })); }
  }, [selected, ink, cm]);
};
// (Sara's words are the editor's own sample words, so the live editor flags them; the other lot's picture shows the card as ready: so the picture shows today's «ready» chip, no sample note, no red outlines)
const noNote = (p) => p.evaluate(() => { const n = document.getElementById('sample-note'); if (n) n.hidden = true; const E = QBE.E(); E.st.issueObjs = new Set(); const c = document.getElementById('check-chip'); c.className = 'check-chip ok'; c.innerHTML = `✓ <span>${QBE.W('check.ok')}</span>`; QBE.C().requestRenderAll(); });

const css = (p) => p.addStyleTag({ path: require('path').join(L.M, 'qb.css') });
const PALETTE = ['#16181d', '#ffffff', '#ff5a36', '#e03131', '#f783ac', '#fcc419', '#e0a526', '#2f9e44', '#1c7ed6', '#22304f', '#7048e8', '#8d6e63'];

/** The menu stand of كافيه النيل: the name, a Link code (the menu) and a Wi-Fi code, each with a short label. */
const stand = async (p) => {
  await p.evaluate(async () => {
    const { fonts, text, code } = QBE; await fonts();
    const D = QBDATA, a = QBE.area(), cx = a.x + a.w / 2;
    text('كافيه النيل', { cx, top: a.y + 22, fontSize: 28, fontWeight: 700 });
    window.__gM = code(D.menu.text, { cm: 3, cmW: 10.5, x: cx, y: a.y + 112 });
    text('منيو', { cx, top: a.y + 112 + 42, fontSize: 14, fill: '#4a5160' });
    window.__gF = code(D.wifi.text, { cm: 3, cmW: 10.5, x: cx, y: a.y + 226 });
    text('واي فاي', { cx, top: a.y + 226 + 42, fontSize: 14, fill: '#4a5160' });
  });
};

(async () => {
  const b = await L.browser();
  if (run('s8')) {
    const p = await L.editor(b, 'bizcards'); await css(p);
    await card(p, true); await noNote(p);
    await L.save(p, 'qb-s8-ar-360', { scope: '#el-bar, #el-strip, #float-bar, #stage-hint, #check-legend, #check-list' }); console.log('s8', p.errors, await p.evaluate(() => __editor.checkIssues().map((i) => i.key)));
  }
  if (run('s9a')) { // colour: the strip's dots with the result as a warning row
    const p = await L.editor(b, 'bizcards'); await css(p);
    await card(p, true, '#1c7ed6'); await noNote(p);
    await p.evaluate(([PALETTE, ink]) => {
      const { W } = QBE; QBE.strip(ink, 'colour');
      const st = document.getElementById('el-strip'); st.hidden = false;
      const plus = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
      st.innerHTML = `<div class="strip-scroll strip-dots">${PALETTE.map((c) => `<button type="button" class="pal${c === ink ? ' active' : ''}" data-pal="fill" data-c="${c}" style="background:${c}" aria-label="${c}" aria-pressed="${c === ink}"></button>`).join('')}<button type="button" class="strip-more" data-el="more-colours" aria-label="${W('el.moreColours')}">${plus}</button></div>`
        + `<ul class="check-list" role="status"><li class="warn"><span>⚠</span><span>${W('qr.check.faintWarn')}</span></li></ul>`;
      document.getElementById('stage-hint').hidden = true;
      // one warning exists, so today's chip says so (today's wording and look: ⚠ + check.issues, class warn)
      const chip = document.getElementById('check-chip'); chip.className = 'check-chip warn'; chip.innerHTML = `⚠ <span>${W('check.issues', { n: '١' })}</span>`;
      const cur = st.querySelector('.pal.active'); if (cur) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
      QBE.C().requestRenderAll();
    }, [PALETTE, '#1c7ed6']);
    await L.save(p, 'qb-s9-ar-360-colour', { scope: '#el-bar, #el-strip, #float-bar, #stage-hint, #check-legend, #check-list' }); console.log('s9a', p.errors);
  }
  if (run('s9c')) { // the code too small: the customer drags a corner below 2 cm, the code stays at 2.0 cm and the short message shows in the stage-hint line (the spec does not say where)
    const p = await L.editor(b, 'bizcards'); await css(p);
    await card(p, true, undefined, 2); await noNote(p);
    await p.evaluate(() => { const { W } = QBE; QBE.hint(W('qr.check.small', { cm: '٢' })); });
    await L.save(p, 'qb-s9-ar-360-small', { scope: '#el-bar, #el-strip, #float-bar, #stage-hint, #check-legend, #check-list' }); console.log('s9c', p.errors);
  }
  if (run('s9b')) { // the check list: faint colour = stop, crossing the fold = stop, near the edge = warning
    const p = await L.editor(b, 'greetingcard'); await css(p);
    await p.evaluate(async () => {
      const { fonts, text, code, W } = QBE; await fonts();
      const D = QBDATA, a = QBE.area(), U = a.w / 10.5, cx = a.x + a.w / 2;
      text('مريم وكريم', { cx, top: a.y + 28, fontSize: 24, fontWeight: 700 });
      // the fold (a dash-dot line in the folder's own style, #4a5160 1.5 px) down the middle of the sheet: drawn by the page only for this picture
      const z = QBE.C().getZoom(); const fold = new fabric.Line([cx, a.y, cx, a.y + a.h], { stroke: '#4a5160', strokeWidth: 1.5 / z, strokeDashArray: [8 / z, 3 / z, 2 / z, 3 / z], selectable: false, evented: false, excludeFromExport: true });
      QBE.C().add(fold);
      window.__a = code(D.menu.text, { cm: 2, cmW: 10.5, x: cx + 6, y: a.y + 118 });                         // crosses the fold
      window.__b = code(D.portfolio.text, { cm: 2, cmW: 10.5, x: cx + 0.6 * U * 3, y: a.y + 224, ink: '#e0a526' });  // faint gold
      window.__c = code(D.wa.text, { cm: 2, cmW: 10.5, x: a.x + 26, y: a.y + 224 });  // its dark squares cross the green line
    });
    await p.click('#check-chip'); await p.waitForTimeout(800);
    await p.evaluate(() => {
      const { W } = QBE, E = QBE.E();
      const chip = document.getElementById('check-chip'); chip.className = 'check-chip bad'; chip.innerHTML = `⚠ <span>${W('check.issues', { n: '٣' })}</span>`;
      const row = (c, i, t) => `<li class="${c}"><span>${i}</span><span>${t}</span></li>`;
      document.getElementById('check-list').innerHTML = row('error', '⛔', W('qr.check.fold')) + row('error', '⛔', W('qr.check.faint')) + row('warn', '⚠', W('check.safe', { name: W('qr.layer') }));
      const lg = document.getElementById('check-legend'); lg.insertAdjacentHTML('beforeend', `<li><i class="lg lg-clear"></i>${W('qr.legend.clear')}</li>`);
      E.st.issueObjs = new Set([window.__a, window.__b, window.__c]); QBE.C().requestRenderAll();
    });
    await L.save(p, 'qb-s9-ar-360-checks', { scope: '#sec-check' }); console.log('s9b', p.errors);
  }
  if (run('s11')) { // the live preview: one card per code (a Link with «افتحه هنا», a Wi-Fi without it)
    const p = await L.editor(b, 'qrstand', { h: 1560 }); await css(p);
    await stand(p);
    await p.click('#preview-open'); await p.waitForTimeout(2500);
    await p.evaluate(() => {
      const { W, line, ESC } = QBE, D = QBDATA;
      const body = document.getElementById('pv-body'), box = document.querySelector('#pv .pv-box'), modal = document.getElementById('pv');
      // today's window keeps its order: picture, then its hint and «حفظ الصورة» row; the code cards come after that row. The box grows with them (no empty block).
      modal.style.alignItems = 'start'; box.style.cssText = 'height:auto;max-height:none;overflow:visible'; body.style.cssText += ';flex:none;height:440px';
      const code = (txt, label) => QBQR.svg(txt, { px: (QBQR.matrix(txt).n + 8) * 6, label });   // 6 px a square: whole pixels
      const open = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';
      const card = (title, txt, lineHtml, btn) => `<section class="qb-card" aria-label="${ESC(title)}"><h4>${ESC(title)}</h4><div class="qb-code">${code(txt, W('qr.aria', { line: '' }))}</div><p class="qb-line">${lineHtml}</p><p>${ESC(W('qr.try'))}</p>${btn ? `<a class="btn" href="${ESC(D.menu.link)}" target="_blank" rel="noopener noreferrer">${open}<span>${ESC(W('qr.tryOpen'))}</span></a>` : ''}</section>`;
      box.insertAdjacentHTML('beforeend', `<div class="qb-pv-codes">${card(W('qr.type.link'), D.menu.text, line('qr.opens.link', { link: D.menu.link }), true)}${card(W('qr.type.wifi'), D.wifi.text, line('qr.opens.wifi', { name: D.wifi.name }), false)}</div>`);
    });
    await p.waitForTimeout(500); for (let i = 0; i < 2; i++) { const h = await p.evaluate(() => Math.ceil(document.querySelector('#pv .pv-box').getBoundingClientRect().height)); await p.setViewportSize({ width: 360, height: h }); await p.waitForTimeout(400); }
    await L.save(p, 'qb-s11-ar-360', { scope: '.qb-pv-codes' }); console.log('s11', p.errors);
  }
  if (run('s12a') || run('s12b')) { // the responsibility tick at «أضف إلى السلة»
    for (const ticked of [false, true]) {
      if (!run(ticked ? 's12b' : 's12a')) continue;
      const p = await L.editor(b, 'qrstand'); await css(p);
      await stand(p);
      await p.evaluate((ticked) => {
        const { W } = QBE, r = document.getElementById('rights');
        document.getElementById('rights-title').textContent = W('qr.rights.title');
        r.querySelector('p.small').textContent = W('qr.rights.text');
        r.querySelector('label.check span').textContent = W('qr.rights.check');
        document.getElementById('rights-cancel').textContent = W('houses.cancel'); document.getElementById('rights-ok').textContent = W('rights.continue');
        const pol = r.querySelector('a.muted'); if (pol) pol.hidden = true;
        const chk = document.getElementById('rights-check'); chk.checked = ticked; document.getElementById('rights-ok').disabled = !ticked;
        r.hidden = false; (ticked ? document.getElementById('rights-ok') : chk).focus();
      }, ticked);
      await L.save(p, ticked ? 'qb-s12-ar-360-ticked' : 'qb-s12-ar-360', { scope: '#rights .rights-box' }); console.log(ticked ? 's12b' : 's12a', p.errors);
    }
  }
  if (run('s13')) { // moving the design to a mug: the ask-and-keep question (today's POD.ask, as the product switch asks)
    const p = await L.editor(b, 'bizcards'); await css(p);
    await card(p, false); await noNote(p);
    await p.evaluate(() => { const { W } = QBE; POD.ask({ title: W('msg.noRoomTitle', { product: 'مج سيراميك' }), text: W('qr.switch'), yes: W('msg.noRoomYes'), no: W('msg.noRoomNo') }); });
    await L.save(p, 'qb-s13-ar-360', { scope: 'dialog.pod-ask' }); console.log('s13', p.errors);
  }
  await b.close(); L.writeChecks();
})();
