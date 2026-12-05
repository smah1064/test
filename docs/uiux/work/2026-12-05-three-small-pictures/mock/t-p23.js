const T = require('./t-lib.js');
const which = process.argv[2]; const langs = process.argv[3] ? [process.argv[3]] : ['ar', 'en'];
const W = {
  ar: { role: 'العمليات', alone: (p) => `فتحنا «<bdi>${p}</bdi>» لوحدها: الخامة السادة بتاعة القطع دي مش بتتبعت مع بعض دلوقتي. الباقي لسه متعلّم: بعد دي اضغط «ابعتهم مع بعض» تاني.`, one: 'دلوقتي بس قطع طلب واحد تتبعت مع بعض.', way: 'شيل علامات قطع الطلبات التانية عشان تكمّل.', emailOne: '(واحدة واحدة بس)', wa: 'القطع مع بعض بتتبعت على الواتساب دلوقتي؛ على الإيميل ابعتهم واحدة واحدة.', one1: 'قطعة واحدة متعلّمة' },
  en: { role: 'Operations', alone: (p) => `Opened “<bdi>${p}</bdi>” on its own: the blanks of these pieces can't go in one send yet. The rest stay ticked: after this one, press “Send them together” again.`, one: 'Pieces of one order only can be sent together for now.', way: 'Untick the pieces of the other orders to go on.', emailOne: '(one at a time only)', wa: 'Several pieces go by WhatsApp for now; by e-mail, send them one at a time.', one1: '1 ticked' },
};
const tick = (pods) => `(${JSON.stringify(pods)}).forEach(function(pod){[...document.querySelectorAll('#up-next [data-pick]')].filter(function(x){return (x.closest('[class*=item], .card')||x.parentElement.parentElement).textContent.includes(pod)}).forEach(function(x){x.click()})})`;
const rowOf = (pod) => `(function(){var i=[...document.querySelectorAll('#up-next [data-pick]')].find(function(x){return (x.closest('[class*=item], .card')||x.parentElement.parentElement).textContent.includes(${JSON.stringify(pod)})}); return i;})()`;
const scrub = (role) => `document.querySelectorAll('aside *, nav *').forEach(function(e){ if(e.children.length===0&&/^(أحمد|Ahmed)$/.test(e.textContent.trim())) e.textContent=${JSON.stringify(role)}; if(e.children.length===0&&/^(أ|A)$/.test(e.textContent.trim())) e.textContent=${JSON.stringify(role[0])}; })`;
// the two rules the build adds (ds-consistency.md): A the disabled look, B the readable focus ring; plus the bar may wrap
const CSS = `.btn[aria-disabled="true"]{opacity:.5;cursor:not-allowed}.btn[aria-disabled="true"]:focus-visible{opacity:.75;outline:2px solid var(--accent);outline-offset:2px}.q-pickbar{flex-wrap:wrap}`;
(async () => {
  const b = await T.chromium.launch();
  for (const lang of langs) for (const w of [1366, 360]) {
    const h = w === 360 ? 780 : 900; const L = W[lang]; const mob = w === 360;
    const go = async (pods) => {
      const p = await T.open(b, { lang, w, h, role: 'ops' });
      await p.addStyleTag({ content: CSS });
      await p.evaluate(() => document.querySelector('[data-tab="queue"]').click()); await p.waitForTimeout(2500);
      await p.evaluate(tick(pods)); await p.waitForTimeout(400); return p;
    };
    const shot = async (p, name) => { await p.evaluate(scrub(L.role)); await p.waitForTimeout(250); await T.save(p, `${name}-${lang}-${w}`); await p.context().close(); };
    const centre = (p, pod) => p.evaluate(`${rowOf(pod)}.scrollIntoView({block:'center'})`).then(() => p.waitForTimeout(300));
    const openPanel = async (p) => { await p.evaluate(() => document.querySelector('[data-pick-send]').click()); await p.waitForTimeout(2500); };
    const note = (p) => p.evaluate((alone) => {
      const prod = document.querySelector('#na-panel-h').textContent.trim();
      document.querySelector('.na-panel-head .na-job-sub').insertAdjacentHTML('afterend', '<p class="na-note" role="status" id="alone-note" style="grid-column:1/-1;margin:8px 0 0">' + alone.replace('@@', prod) + '</p>');
    }, L.alone('@@'));
    if (which === 'p2') {
      for (const [name, pods, other] of [['q2b-after', ['POD-1013', 'POD-1016'], 'POD-1016'], ['q2d-after-three', ['POD-1013', 'POD-1016', 'POD-1019'], 'POD-1019']]) {
        const p = await go(pods);
        if (!mob) await centre(p, other);
        await openPanel(p); await note(p);
        if (!mob) { const s = await p.evaluate(`(function(){var i=${rowOf(other)};var r=i.getBoundingClientRect();return [Math.round(r.top),i.checked]})()`); console.log('other tick', JSON.stringify(s)); }
        await shot(p, name);
      }
      // panel closed (360): the first piece sent, the other still ticked, the bar with its count
      if (mob) {
        const p = await go(['POD-1013', 'POD-1016']);
        await p.evaluate(`(function(){var a=${rowOf('POD-1013')};a.click();var r=a.closest('[class*=item], .card')||a.parentElement.parentElement;r.style.display='none';})()`);
        await p.waitForTimeout(500); await centre(p, 'POD-1016');
        await shot(p, 'q2c-after-closed');
      }
    }
    if (which === 'p3a') {
      for (const kf of [false, true]) {
        const p = await go(['POD-1029', 'POD-1030']);
        await p.evaluate(`(function(){var bar=document.getElementById('pick-bar'),n=bar.querySelector('.q-pick-n'),c=bar.querySelector('[data-pick-clear]'),s=bar.querySelector('[data-pick-send]');
          s.setAttribute('aria-disabled','true'); s.setAttribute('aria-describedby','one-order'); s.removeAttribute('data-pick-send'); s.setAttribute('data-pick-send-off','1');
          var txt=${JSON.stringify(L.one + ' ' + L.way)};
          if(${mob}){ n.style.flex='1 1 100%'; n.style.marginInlineEnd='0'; n.insertAdjacentHTML('afterend','<p class="muted small" role="status" id="one-order" style="flex:1 1 100%;margin:0">'+txt+'</p>'); c.style.flex='1 1 0'; s.style.flex='1 1 0'; }
          else bar.insertAdjacentHTML('afterbegin','<p class="na-note" role="status" id="one-order" style="flex:1 1 100%;margin:0">'+txt+'</p>');
        })()`);
        await centre(p, 'POD-1029');
        if (mob) await p.evaluate(`(function(){var i=${rowOf('POD-1029')};var r=(i.closest('[class*=item], .card')||i.parentElement.parentElement).getBoundingClientRect();window.scrollBy(0,r.top-72);})()`);
        if (kf) { await p.keyboard.press('Shift'); await p.evaluate(`document.querySelector('[data-pick-send-off]').focus()`); console.log('focus-visible', await p.evaluate(`document.querySelector('[data-pick-send-off]').matches(':focus-visible')`)); }
        await p.waitForTimeout(300);
        const m = await p.evaluate(`(function(){var r=function(e){var b=e.getBoundingClientRect();return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)]};var bar=document.getElementById('pick-bar');return {sw:document.documentElement.scrollWidth,bar:r(bar),send:r(bar.querySelector('[data-pick-send-off]')),clear:r(bar.querySelector('[data-pick-clear]')),op:getComputedStyle(bar.querySelector('[data-pick-send-off]')).opacity}})()`);
        console.log(lang, w, kf, JSON.stringify(m));
        await shot(p, kf ? 'q3a-after-focus' : 'q3a-after');
      }
    }
    if (which === 'p3b') {
      const p = await go(['POD-1010']); await openPanel(p);
      await p.evaluate(`(function(){
        var labs=[...document.querySelectorAll('label.chip-radio')]; var em=labs.find(function(l){return l.querySelector('input').value==='email'}), wa=labs.find(function(l){return l.querySelector('input').value==='whatsapp'});
        function clean(l){l.classList.remove('is-off');var i=l.querySelector('input');i.disabled=false;i.checked=false;l.querySelectorAll('.muted').forEach(function(m){m.remove()});}
        clean(em);clean(wa);
        em.classList.add('is-off'); em.querySelector('input').disabled=true; em.insertAdjacentHTML('afterend',' <span class="muted">${L.emailOne}</span>'); wa.querySelector('input').checked=true;
        em.parentElement.insertAdjacentHTML('afterend','<p class="muted small" style="margin:6px 0 0">${L.wa}</p>'); em.scrollIntoView({block:'center'});
      })()`);
      await p.waitForTimeout(300);
      await shot(p, 'q3b-after');
    }
  }
  await b.close();
})();
