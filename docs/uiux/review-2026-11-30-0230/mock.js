(() => {
  const { scene, lang } = window.__MOCK; const ar = lang !== 'en';
  const el = (h) => { const d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstElementChild; };
  const WA = '<svg class="mm-wa-ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2Zm5.8 14.03c-.24.68-1.42 1.3-1.95 1.34-.5.05-.97.23-3.27-.68-2.77-1.09-4.52-3.93-4.66-4.11-.13-.18-1.11-1.48-1.11-2.83 0-1.34.7-2 .95-2.28.25-.27.54-.34.72-.34l.52.01c.17 0 .39-.06.61.47.24.56.79 1.92.86 2.06.07.14.11.3.02.48-.09.18-.14.3-.27.46-.14.16-.29.36-.41.48-.14.14-.28.29-.12.56.16.27.71 1.17 1.52 1.89 1.05.93 1.93 1.22 2.2 1.36.27.14.43.11.59-.07.16-.18.68-.79.86-1.07.18-.27.36-.23.61-.14.25.09 1.58.75 1.85.88.27.14.45.2.52.32.07.11.07.66-.17 1.34Z"/></svg>';
  if (scene === 'prb-after' || scene === 'prb-ask') {
    const acts = [...document.querySelectorAll('.prb-actions')].find((e) => e.offsetParent !== null);
    const wa = acts.querySelector('[data-prb-wa]'); const remake = acts.querySelector('[data-prb="remake"]'); const refund = acts.querySelector('[data-prb="refund"]'); const none = acts.querySelector('[data-prb="none"]');
    wa.className = 'btn btn-whatsapp'; wa.textContent = ar ? 'رد على واتساب' : 'Reply on WhatsApp';
    const close = el(`<button type="button" class="mm-close">${ar ? 'اقفلها من غير إجراء' : 'Close without action'}</button>`);
    acts.replaceChildren(...[wa, remake, refund, close].filter(Boolean)); acts.classList.add('mm');
    if (none) none.remove();
  }
  if (scene === 'prb-ask') {
    const R = ar ? ['اتحلت على واتساب', 'العميل قال خلاص', 'مش من الطباعة ولا من عندنا', 'حاجة تانية'] : ['Sorted out on WhatsApp', 'The customer said it is fine', 'Not a printing or shop fault', 'Something else'];
    const d = el(`<dialog class="mm-ask" aria-labelledby="mm-ask-h"><h3 id="mm-ask-h">${ar ? 'تقفل المشكلة من غير ما نعمل حاجة؟' : 'Close this problem without action?'}</h3>
      <p>${ar ? 'مش هنعملها تاني ومش هنرجّع فلوس. العميل هيشوف إنها اتقفلت، والسبب بيتسجل في سجل المشكلة.' : 'Nothing is remade or refunded. The customer sees it as closed, and the reason is kept in its history.'}</p>
      <fieldset class="mm-reasons"><legend>${ar ? 'ليه؟' : 'Why?'}</legend>${R.map((r, i) => `<label class="${i === 0 ? 'on' : ''}"><input type="radio" name="mm-r" ${i === 0 ? 'checked' : ''}> ${r}</label>`).join('')}</fieldset>
      <label class="mm-lbl" for="mm-note">${ar ? 'ملاحظة (لازم لو اخترت «حاجة تانية»)' : 'Note (needed for "Something else")'}</label><textarea id="mm-note" dir="auto">${ar ? 'كلمته وقال الشرخ صغير ومش فارق معاه' : 'Spoke to him, the crack is tiny and he is happy to keep it'}</textarea>
      <div class="mm-btns"><button class="btn btn-primary" type="button">${ar ? 'اقفلها' : 'Close it'}</button><button class="btn" type="button">${ar ? 'إلغاء' : 'Cancel'}</button></div></dialog>`);
    document.body.appendChild(d); d.showModal();
  }
  if (scene === 'today-after') {
    const needs = document.querySelector('.na-needs'); const zeros = [...needs.querySelectorAll('.na-need.zero')];
    const names = zeros.map((z) => z.querySelector('b').textContent.trim());
    zeros.forEach((z) => z.remove());
    const n = ar ? names.length.toLocaleString('ar-EG') : names.length;
    needs.insertAdjacentElement('afterend', el(`<button type="button" class="na-allgood" aria-expanded="false"><span class="ok" aria-hidden="true">✓</span><span class="txt"><b>${ar ? `كل ده تمام دلوقتي (${n})` : `All clear right now (${n})`}</b><small>${names.join(' · ')}</small></span><span class="chev" aria-hidden="true">⌄</span></button>`));
  }
})();
