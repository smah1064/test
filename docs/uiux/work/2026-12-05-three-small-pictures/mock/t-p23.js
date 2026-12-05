const T = require('./t-lib.js');
const which = process.argv[2]; const langs = process.argv[3] ? [process.argv[3]] : ['ar', 'en'];
const W = {
  ar: { role: 'العمليات', alone: (p) => `فتحنا «<bdi>${p}</bdi>» لوحدها: الخامة السادة بتاعة القطع دي مش بتتبعت مع بعض دلوقتي. الباقي لسه متعلّم: ابعتهم واحدة واحدة.`, one: 'دلوقتي بس قطع طلب واحد تتبعت مع بعض.', emailOne: '(واحدة واحدة بس)', wa: 'القطع مع بعض بتتبعت على الواتساب دلوقتي؛ على الإيميل ابعتهم واحدة واحدة.' },
  en: { role: 'Operations', alone: (p) => `Opened “<bdi>${p}</bdi>” on its own: the blanks of these pieces can't go in one send yet. The rest stay ticked: send them one at a time.`, one: 'Pieces of one order only can be sent together for now.', emailOne: '(one at a time only)', wa: 'Several pieces go by WhatsApp for now; by e-mail, send them one at a time.' },
};
const PODS = { p2: ['POD-1013', 'POD-1016'], p3a: ['POD-1029', 'POD-1030'], p3b: ['POD-1010'] };
const tick = (pods) => `(${JSON.stringify(pods)}).forEach(function(pod){[...document.querySelectorAll('#up-next [data-pick]')].filter(function(x){return (x.closest('[class*=item], .card')||x.parentElement.parentElement).textContent.includes(pod)}).forEach(function(x){x.click()})})`;
const scrub = (role) => `document.querySelectorAll('aside *, nav *').forEach(function(e){ if(e.children.length===0&&/^(أحمد|Ahmed)$/.test(e.textContent.trim())) e.textContent=${JSON.stringify(role)}; if(e.children.length===0&&/^(أ|A)$/.test(e.textContent.trim())) e.textContent=${JSON.stringify(role[0])}; })`;
const CSS = `.btn[aria-disabled="true"]{opacity:.5;cursor:not-allowed}.kf{outline:2px solid var(--accent);outline-offset:2px}.q-pickbar{flex-wrap:wrap}`;
const RED = (m) => `<span style="color:var(--danger, #c0392b)">${m}</span>`;
(async () => {
  const b = await T.chromium.launch();
  for (const lang of langs) for (const w of [1366, 360]) {
    const h = w === 360 ? 780 : 900; const L = W[lang];
    const go = async (key) => {
      const p = await T.open(b, { lang, w, h, role: 'ops' });
      await p.addStyleTag({ content: CSS });
      await p.evaluate(() => document.querySelector('[data-tab="queue"]').click()); await p.waitForTimeout(2500);
      await p.evaluate(tick(PODS[key])); await p.waitForTimeout(400); return p;
    };
    const shot = async (p, name) => { await p.evaluate(scrub(L.role)); await p.waitForTimeout(200); await T.save(p, `${name}-${lang}-${w}`); await p.context().close(); };
    const openPanel = async (p) => { await p.evaluate(() => document.querySelector('[data-pick-send]').click()); await p.waitForTimeout(2500); };
    const reveal = (sel, blk) => `(function(){var e=document.querySelector(${JSON.stringify(sel)}); if(e) e.scrollIntoView({block:${JSON.stringify(blk || 'center')}});})()`;
    if (which === 'p2') {
      for (const after of [false, true]) {
        const p = await go('p2'); await openPanel(p);
        if (after) {
          const prod = await p.evaluate(() => document.querySelector('#na-panel-h').textContent.trim());
          await p.evaluate(({ h, }) => { const s = document.querySelector('.na-panel-head .na-job-sub'); s.insertAdjacentHTML('afterend', '<p class="na-note" role="status" id="alone-note" style="margin:10px 16px 0">' + h + '</p>'); }, { h: L.alone(prod) });
        }
        await shot(p, after ? 'q2b-after' : 'q2a-before');
      }
    }
    if (which === 'p3a') {
      let p = await go('p3a'); await openPanel(p);
      await p.evaluate(() => { const r = document.querySelector('.sc-list input[type=radio]'); if (r) r.click(); }); await p.waitForTimeout(1200);
      await p.evaluate(`(function(){var m=document.querySelector('[data-pick-msg]'); m.innerHTML=${JSON.stringify(RED(L.one))}; m.scrollIntoView({block:'center'});})()`);
      await p.evaluate(`(function(){var R=${JSON.stringify(lang==='ar'?'أمين المخزن':'the storekeeper')};var re=/حسن|Hassan|Hasan|Hussein/g;document.querySelectorAll('.whm input').forEach(function(i){if(re.test(i.value)){re.lastIndex=0;i.value=i.value.replace(re,R);}re.lastIndex=0;});var w=document.createTreeWalker(document.querySelector('.na-panel-body')||document.body,NodeFilter.SHOW_TEXT);var n;while(n=w.nextNode()){if(re.test(n.nodeValue)){re.lastIndex=0;n.nodeValue=n.nodeValue.replace(re,R);}re.lastIndex=0;}})()`);
      await shot(p, 'q3a-before');
      for (const kf of [false, true]) {
        p = await go('p3a');
        await p.evaluate(`(function(){var bar=document.getElementById('pick-bar'); bar.insertAdjacentHTML('afterbegin','<span class="na-note" id="one-order" style="flex:1 1 100%;margin:0">${L.one}</span>'); var s=bar.querySelector('[data-pick-send]'); s.setAttribute('aria-disabled','true'); s.setAttribute('aria-describedby','one-order'); s.removeAttribute('data-pick-send'); s.setAttribute('data-x','1'); ${kf ? "s.classList.add('kf');" : ''} bar.scrollIntoView({block:'end'});})()`);
        await p.waitForTimeout(300);
        await shot(p, kf ? 'q3a-after-focus' : 'q3a-after');
      }
    }
    if (which === 'p3b') {
      for (const after of [false, true]) {
        const p = await go('p3b'); await openPanel(p);
        await p.evaluate(`(function(){
          var labs=[...document.querySelectorAll('label.chip-radio')]; var em=labs.find(function(l){return l.querySelector('input').value==='email'}), wa=labs.find(function(l){return l.querySelector('input').value==='whatsapp'});
          function clean(l){l.classList.remove('is-off');var i=l.querySelector('input');i.disabled=false;i.checked=false;l.querySelectorAll('.muted').forEach(function(m){m.remove()});}
          clean(em);clean(wa);
          var msg=document.querySelector('[data-pick-msg]');
          if(${after}){ em.classList.add('is-off'); em.querySelector('input').disabled=true; em.insertAdjacentHTML('beforeend',' <span class="muted">${L.emailOne}</span>'); wa.querySelector('input').checked=true;
            em.parentElement.insertAdjacentHTML('afterend','<p class="muted small" style="margin:6px 0 0">${L.wa}</p>'); em.scrollIntoView({block:'center'}); }
          else { em.querySelector('input').checked=true; msg.innerHTML=${JSON.stringify(RED(L.wa))}; msg.scrollIntoView({block:'center'}); }
        })()`);
        await p.waitForTimeout(300);
        await shot(p, after ? 'q3b-after' : 'q3b-before');
      }
    }
  }
  await b.close();
})();
