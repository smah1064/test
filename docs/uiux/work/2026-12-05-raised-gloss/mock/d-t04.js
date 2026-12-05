const P = require('./d-parts.js'); const L = P.L;
const langs = process.argv[2] ? [process.argv[2]] : ['ar', 'en'];
const S = { ar: { nm: { left: 262, top: 273, width: 148, height: 42 }, reason: 'العميل طلب إن فريقنا يحط اللمعة', note: 'إيه اللي يلمع', side: 'الأمام', words: 'الاسم واللوجو بس، من غير الصورة.', staff: 'العميل عايز يلمع: «{n}»', order: 'POD-1003', send: 'ابعته للعميل يوافق', noApprove: 'العميل لسه ما شافش اللمعة. حطها وابعتله البروفة الأول.', helpG: 'بيفتح تصميم العميل في تاب جديد. لما تحفظ، ابعته للعميل يوافق عليه.', lab: 'غيّرت إيه (للعميل)', meter: 'اللمعة على {n}٪ من الوش الأمامي', ok: 'تمام', layerLab: 'لمعة الوش الأمامي', printL: 'طباعة', glossL: 'لمعة' },
            en: { nm: { left: 211, top: 258, width: 176, height: 34 }, reason: 'The customer asked our team to place the gloss', note: 'What should shine', side: 'Front', words: 'The name and the logo only, not the photo.', staff: 'The customer wants shining: “{n}”', order: 'POD-1005', send: 'Send to the customer to approve', noApprove: "The customer hasn't seen the gloss yet. Place it and send the proof first.", helpG: "Opens the customer's design in a new tab. When you save, send it to the customer to approve.", lab: 'What you changed (for the customer)', meter: 'Gloss covers {n}% of the front', ok: 'Good', layerLab: 'Front gloss', printL: 'Print', glossL: 'Gloss' } };
(async () => {
  const b = await L.chromium.launch();
  for (const lang of langs) {
    const s = S[lang];
    const ctx = await b.newContext({ bypassCSP: true, viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, locale: lang === 'ar' ? 'ar-EG' : 'en-US', timezoneId: 'Africa/Cairo' });
    await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); localStorage.setItem('lang', l); } catch (e) {} }, lang);
    const page = await ctx.newPage(); page.errors = [];
    page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text().slice(0, 200)); }); page.on('pageerror', (e) => page.errors.push(String(e).slice(0, 200)));
    await page.goto(L.BASE + '/admin', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#login:not([hidden]) #password'); await page.fill('#password', 'pw'); await page.click('#login button[type=submit]');
    await page.waitForSelector('#login', { state: 'hidden' }); await page.waitForTimeout(2000);
    await page.click('[data-tab="review"]'); await page.waitForTimeout(2500);
    await P.inject(page);
    // keep only this language's card; hide the sign-in warnings of the local copy
    const idx = await page.evaluate((s) => [...document.querySelectorAll('.rv-item')].findIndex((c) => c.textContent.includes(s.order)), s);
    await page.locator('.rv-item').nth(idx).locator('.rv-toggle').click(); await page.waitForTimeout(1000);
    await page.evaluate(({ s, idx }) => {
      const all = [...document.querySelectorAll('.rv-item')]; const c = all[idx];
      all.forEach((x, i) => { if (i !== idx) x.style.display = 'none'; });
      document.querySelectorAll('div, p, aside').forEach((e) => { if (e.children.length < 3 && /Hostinger|ADMIN_PASSWORD|الطوارئ|emergency sign-in|Emergency/i.test(e.textContent) && !e.closest('.rv-item, nav, aside') && e.textContent.length < 250) e.style.display = 'none'; });
      const ul = c.querySelector('.rv-reasons'); ul.innerHTML = `<li class="rv-reason rv-r-gloss">${s.reason}</li>`;
      ul.insertAdjacentHTML('afterend', `<div class="notice rv-gnote" dir="auto" style="margin:8px 0;max-width:560px;overflow-wrap:anywhere"><strong style="display:block;font-size:13px">${s.note} · ${s.side}</strong><p style="margin:2px 0 0"><bdi>${s.words}</bdi></p></div>`);
      { const ap = c.querySelector('[data-rv-act="approve"]'); ap.disabled = true; ap.setAttribute('aria-disabled', 'true');
        ap.insertAdjacentHTML('afterend', `<span class="muted small rv-noappr" style="flex:1 1 200px;min-width:0">${s.noApprove}</span>`);
        const bt = ap.parentElement; bt.style.cssText += ';display:flex;flex-wrap:wrap;align-items:center;gap:8px';
        const hp = c.querySelector('.rv-shopedit p'); if (hp) hp.textContent = s.helpG; }
      [...c.querySelectorAll('.card, .rv-box, section, div')].forEach((e) => { const h = e.firstElementChild && e.firstElementChild.textContent || ''; if (/فحص ملف الطباعة|Print (file )?checks?|سجل الموافقات|Approvals? (log|history)/.test(h) && e.children.length < 5) e.style.display = 'none'; });
      c.querySelectorAll('p, div, small, span').forEach((e) => { if (e.children.length === 0 && /(أو اطبعه|or print it)/.test(e.textContent)) e.textContent = e.textContent.replace(/[،,]\s*(أو اطبعه|or print it).*$/, '.'); });
      { const wk = (n) => { if (n.nodeType === 3) n.textContent = n.textContent.replace(/POD-1005/g, 'POD-1003'); else [...n.childNodes].forEach(wk); }; wk(c); }
      { const me = [...document.querySelectorAll('aside *, nav *')].filter((e) => e.children.length === 0 && /الإدارة \(دخول الطوارئ\)|Management \(emergency|emergency sign-in/i.test(e.textContent)); me.forEach((e) => { const r = e.closest('a, button, div') || e; r.style.visibility = 'hidden'; }); }
      const y = c.getBoundingClientRect().top + scrollY - 84; window.scrollTo(0, y);
    }, { s, idx });
    await page.waitForTimeout(500);
    await L.save(page, `t04a-review-${lang}-1366`);
    // B: the real editor in shop-edit mode (a new tab of this window, as the button opens it)
    const [ed] = await Promise.all([ctx.waitForEvent('page'), page.click('[data-rv-shopedit]')]);
    ed.errors = []; ed.on('console', (m) => { if (m.type() === 'error') ed.errors.push(m.text().slice(0, 200)); });
    await ed.waitForFunction(() => window.__editor && window.__editor.canvas, null, { timeout: 30000 }); await ed.waitForTimeout(2500);
    await P.inject(ed);
    await ed.evaluate(() => { document.querySelectorAll('.flyout .fly-close, .flyout .close, [data-close-flyout]').forEach((e) => e.click()); const a = document.querySelector('.tool.active'); if (a) a.click(); }); await ed.waitForTimeout(700);
    console.log(await ed.evaluate(() => [...document.querySelectorAll('.flyout')].map((f) => f.id + ':' + f.className + ':' + (f.offsetParent ? 'v' : 'h')).join(' ')));
    await P.optionRows(ed, lang, { team: true, text: s.words });
    await ed.evaluate(() => { document.getElementById('price').textContent = POD.money(430); const sc = document.querySelector('.panel-scroll'); if (sc) { const f = document.querySelector('.gl-field'); sc.scrollTop += f.getBoundingClientRect().top - sc.getBoundingClientRect().top - 4; } });
    await ed.evaluate(() => { const c = document.getElementById('check-chip'); window.__chip = [c.className, c.innerHTML]; });
    await P.glossStage(ed, lang);
    await ed.evaluate(() => { const c = document.getElementById('check-chip'); c.className = window.__chip[0]; c.innerHTML = window.__chip[1]; });
    await ed.evaluate(({ s }) => {
      // the team's gloss-only shapes over the faded picture: the logo disc and the name
      GL.cache.logo = { left: 105.4, top: 255.4, width: 82.8, height: 82.8 }; GL.cache.name = s.nm;
      GL.tint('logo', { shape: 'ellipse', pad: 3, noInk: true }); GL.tint('name', { pad: 4, noInk: true });
      const mt = document.querySelector('.gl-meter'); const r = GL.finishMeter('{pct}', { ok: '', warn: '', stop: '' }); window.__pct = r; mt.remove();
    }, { s }).catch((e) => console.log('tint', e.message));
    await ed.evaluate(({ s, lang }) => {
      const pct = Math.round(__pct.pct); const n = POD.num(pct);
      const g = document.getElementById('gt-field'); g.classList.remove('gt-field'); g.style.marginTop = ''; g.querySelectorAll('.chip').forEach((c) => { c.style.cssText += ';flex:1 1 0;min-width:0;justify-content:center;text-align:center'; });
      const sec = document.createElement('div'); sec.className = 'field'; sec.id = 'gloss-layer-sec';
      sec.innerHTML = `<div class="gloss-meter" role="group"><div class="gm-row"><span class="gm-text">${s.meter.replace('{n}', n)}</span><span class="gm-tag">${s.ok}</span></div><div class="gm-track"><i class="gm-fill" style="width:${pct}%"></i><b class="gm-tick" style="inset-inline-start:30%"></b><b class="gm-tick" style="inset-inline-start:50%"></b></div></div>`;
      const lay = document.createElement('div'); lay.className = 'field'; lay.id = 'gloss-layer-field'; lay.innerHTML = `<label>${s.layerLab}</label><div class="chips" id="method-chips" role="group"><button type="button" class="chip" aria-pressed="false">${s.printL}</button><button type="button" class="chip active" aria-pressed="true">${s.glossL}</button></div>`;
      g.after(lay); lay.after(sec);
      const bar = document.querySelector('#shop-edit-bar span'); bar.insertAdjacentHTML('beforeend', `<br><b style="font-weight:700;font-size:13px">${s.staff.replace('{n}', s.words)}</b>`);
      const sc = document.querySelector('.panel-scroll'); if (sc) sc.scrollTop += document.querySelector('.gl-field').getBoundingClientRect().top - sc.getBoundingClientRect().top + 56;
    }, { s, lang });
    await ed.waitForTimeout(500);
    await L.save(ed, `t04b-editor-${lang}-1366`);
    // C: the save dialog, only «send to the customer to approve»
    await ed.click('#add-to-cart'); await ed.waitForSelector('#shop-edit-ask:not([hidden])', { timeout: 8000 }).catch(() => console.log('no dialog'));
    await ed.evaluate(({ lang, LAB }) => { const p = document.getElementById('shop-edit-print'); if (p) p.style.display = 'none'; document.querySelectorAll('#shop-edit-ask label').forEach((l) => { l.textContent = l.textContent.replace(/\).*$/, ')'); }); const hp = document.getElementById('shop-edit-help'); hp.textContent = hp.textContent.replace(/\)[^)]*$/, ').'); document.getElementById('price').textContent = POD.money(430); { const lb = document.querySelector('label[for=shop-edit-note]'); lb.innerHTML = '<b></b>'; lb.firstChild.textContent = LAB; } const n = document.getElementById('shop-edit-note'); n.value = lang === 'ar' ? 'حطّينا اللمعة على الاسم واللوجو، من غير الصورة. راجعيها ووافقي لو مظبوطة.' : 'We placed the gloss on the name and the logo, not the photo. Please check it and approve if it is right.'; }, { lang, LAB: s.lab });
    await ed.waitForTimeout(400);
    await L.save(ed, `t04c-save-dialog-${lang}-1366`);
    await ed.close();
    await ctx.close();
  }
  await b.close();
})();
