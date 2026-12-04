(() => {
  const { scene, IMG, P, lang } = window.__MOCK;
  const ar = lang !== 'en';
  const T = {
    entry: ['Same design on more products', 'نفس التصميم على منتجات تانية'],
    title: ['Your design on more products', 'نفس التصميم على منتجات تانية'],
    sub: ['Pick the products. We place your design on each one to fit.', 'اختار المنتجات، وإحنا هنحط التصميم على كل واحد بالمقاس المناسب.'],
    yours: ['Your design', 'تصميمك'],
    madeOn: ['Made on: Kids T-shirt, white', 'معمول على: تيشيرت أطفال، أبيض'],
    chips: [['Suggested', 'مقترحة'], ['Apparel', 'ملابس'], ['Home & living', 'المنزل'], ['Accessories', 'إكسسوارات'], ['Stationery', 'أدوات مكتبية'], ['Gifts & occasions', 'هدايا ومناسبات'], ['Laser engraving & cutting', 'حفر وقص ليزر'], ['All', 'الكل']],
    oneTone: ['Engraved in one tone', 'حفر بلون واحد'],
    needs: ['Needs a change: the cut comes out in 7 pieces', 'محتاج تظبيط: القص هيطلع ٧ حتت'],
    adjust: ['Adjust in the editor', 'ظبّطه في المحرر'],
    picked: ['{n} products', '{n} منتجات'],
    next: ['Next: check them', 'التالي: راجعهم'],
    reviewTitle: ['Check before adding', 'راجعهم قبل ما تضيفهم'],
    reviewSub: ['This is how each one will be printed. Pick a colour and size where there is one.', 'كده هيتطبع كل واحد. اختار اللون والمقاس لو فيه.'],
    colour: ['Colour', 'اللون'], size: ['Size', 'المقاس'], remove: ['Remove', 'شيل'],
    n1: ['Each product is its own copy. To change one, use Edit design on it in the cart; the others stay as they are.', 'كل منتج نسخة لوحده. لو عايز تظبط واحد، دوس «تعديل التصميم» عليه في السلة، والباقي مش هيتغير.'],
    n2: ['They all arrive together, in the same order.', 'كلهم هيوصلوا مع بعض في نفس الطلب.'],
    n3: ['Our team checks each piece before printing.', 'فريقنا هيراجع كل قطعة قبل الطباعة.'],
    back: ['Back', 'رجوع'],
    add: ['Add {n} to cart · {sum}', 'ضيف {n} للسلة · {sum}'],
    group: ['Same design on {n} products', 'نفس التصميم على {n} منتجات'],
    groupSub: ['Each one can be edited on its own', 'كل واحد تقدر تعدّله لوحده'],
    added: ['{n} products added to your cart', 'اتضافوا {n} منتجات للسلة'],
    undo: ['Undo', 'تراجع'],
    suggest: ['Also put it on', 'حطّ تصميمك كمان على'],
    all: ['All products', 'كل المنتجات'],
    plus: ['Add', 'ضيف'],
  };
  const t = (k, v = {}) => { let s = T[k][ar ? 1 : 0]; for (const [a, b] of Object.entries(v)) s = s.replace(`{${a}}`, b); return s; };
  const num = (n) => (ar ? n.toLocaleString('ar-EG') : n.toLocaleString('en-US'));
  const money = (n) => (ar ? `${num(n)} ج.م.` : `EGP ${num(n)}`);
  const nm = (id) => (P[id] ? P[id].name[ar ? 'ar' : 'en'] : id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const el = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
  const ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><path d="M17 13v8M13 17h8"/></svg>';
  const CHOSEN = ['tshirt', 'mug', 'cushion', 'tote'];
  const LIST = ['mug', 'tshirt', 'cushion', 'tote', 'poster', 'notebook', 'bottle', 'phonecase', 'keychain', 'greetingcard', 'engrframe', 'caketopper'];
  const sum = CHOSEN.reduce((a, id) => a + P[id].price, 0);
  const sheet = (body, foot, title, sub, backBtn) => el(`<div class="mm mm-veil"><div class="mm-sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="mm-head">${backBtn ? `<button class="mm-iconbtn" type="button" aria-label="${esc(t('back'))}">${ar ? '→' : '←'}</button>` : ''}<div class="mm-titles"><h2>${esc(title)}</h2><p>${esc(sub)}</p></div><button class="mm-iconbtn" type="button" aria-label="✕">✕</button></div>
      <div class="mm-body">${body}</div><div class="mm-foot">${foot}</div></div></div>`);
  const card = (id) => {
    const on = CHOSEN.includes(id); const needs = id === 'caketopper';
    const tag = id === 'engrframe' ? `<span class="mm-tag">${esc(t('oneTone'))}</span>` : '';
    return `<div class="mm-card${on ? ' on' : ''}${needs ? ' needs' : ''}" role="${needs ? 'group' : 'checkbox'}" aria-checked="${on}">
      <div class="mm-pic"><img alt="" src="${IMG[id]}">${needs ? '' : `<span class="mm-check" aria-hidden="true">${on ? '✓' : ''}</span>`}</div>
      <div class="mm-name">${esc(nm(id))}</div><div class="mm-price">${esc(money(P[id].price))}</div>${tag}
      ${needs ? `<div class="mm-needs">${esc(t('needs'))}</div><button class="btn btn-sm mm-adjust" type="button">${esc(t('adjust'))}</button>` : ''}</div>`;
  };
  if (scene === 'entry') {
    const foot = document.querySelector('.panel-foot .foot-actions');
    foot.insertAdjacentElement('afterend', el(`<button class="btn btn-block mm-entry" type="button">${ICON}<span>${esc(t('entry'))}</span></button>`));
  }
  if (scene === 'pick') {
    const body = `<div class="mm-from"><img alt="" src="${IMG.kidstee}"><div><b>${esc(t('yours'))}</b><span>${esc(t('madeOn'))}</span></div></div>
      <div class="mm-chips" role="tablist">${T.chips.map((c, i) => `<button class="chip${i === 0 ? ' active' : ''}" type="button" role="tab">${esc(c[ar ? 1 : 0])}</button>`).join('')}</div>
      <div class="mm-grid">${LIST.map(card).join('')}</div>`;
    const foot = `<div class="mm-sum"><b>${esc(t('picked', { n: num(CHOSEN.length) }))}</b><span>${esc(money(sum))}</span></div><button class="btn btn-primary btn-lg mm-go" type="button">${esc(t('next'))}</button>`;
    document.body.appendChild(sheet(body, foot, t('title'), t('sub')));
  }
  if (scene === 'review') {
    const row = (id) => {
      const p = P[id]; const cols = p.colors.slice(0, 6); const pickC = (cols.find((c) => c.id === 'white') || cols[0] || {}).id;
      const apparel = p.category === 'apparel'; const sizes = apparel ? p.sizes.slice(0, 6) : [];
      const cName = (cols.find((c) => c.id === pickC) || { name: { en: '', ar: '' } }).name[ar ? 'ar' : 'en'];
      return `<div class="mm-row"><img alt="" src="${IMG[id]}"><div class="mm-row-main">
        <div class="mm-row-top"><b>${esc(nm(id))}</b><span class="mm-row-price">${esc(money(p.price))}</span></div>
        ${cols.length > 1 ? `<div class="mm-line"><span class="mm-lbl">${esc(t('colour'))}: ${esc(cName)}</span><div class="mm-dots">${cols.map((c) => `<span class="mm-dot${c.id === pickC ? ' on' : ''}" style="background:${c.hex}" title="${esc(c.name[ar ? 'ar' : 'en'])}"></span>`).join('')}</div></div>` : (cName ? `<div class="mm-line"><span class="mm-lbl">${esc(t('colour'))}: ${esc(cName)}</span></div>` : '')}
        ${sizes.length ? `<div class="mm-line"><span class="mm-lbl">${esc(t('size'))}</span><div class="mm-sizes">${sizes.map((z) => `<button class="chip${z.id.toLowerCase() === 'm' ? ' active' : ''}" type="button">${esc(typeof z.label === 'object' ? z.label[ar ? 'ar' : 'en'] : z.label)}</button>`).join('')}</div></div>` : ''}
        <button class="mm-remove" type="button">${esc(t('remove'))}</button></div></div>`;
    };
    const body = `<div class="mm-rows">${CHOSEN.map(row).join('')}</div>
      <ul class="mm-notes"><li>${esc(t('n1'))}</li><li>${esc(t('n2'))}</li><li>${esc(t('n3'))}</li></ul>`;
    const foot = `<button class="btn btn-lg mm-back" type="button">${esc(t('back'))}</button><button class="btn btn-primary btn-lg mm-go" type="button">${esc(t('add', { n: num(CHOSEN.length), sum: money(sum) }))}</button>`;
    document.body.appendChild(sheet(body, foot, t('reviewTitle'), t('reviewSub'), true));
  }
  if (scene === 'suggest') {
    const first = document.querySelector('#items .cart-entry');
    const S = ['mug', 'cushion', 'tote', 'poster'];
    const after = first;
    after.insertAdjacentElement('afterend', el(`<section class="mm-suggest" aria-label="${esc(t('suggest'))}">
      <div class="mm-sg-head"><b>${esc(t('suggest'))}</b><button class="link-btn mm-all" type="button">${esc(t('all'))} ${ar ? '‹' : '›'}</button></div>
      <div class="mm-sg-row">${S.map((id) => `<div class="mm-sg"><img alt="" src="${IMG[id]}"><div class="mm-sg-name">${esc(nm(id))}</div><div class="mm-sg-price">${esc(money(P[id].price))}</div><button class="btn btn-sm mm-sg-add" type="button">+ ${esc(t('plus'))}</button></div>`).join('')}</div></section>`));
  }
  if (scene === 'cart') {
    const items = [...document.querySelectorAll('#items .cart-entry')];
    items[0].insertAdjacentElement('beforebegin', el(`<div class="mm-group">${ICON}<div><b>${esc(t('group', { n: num(items.length) }))}</b><span>${esc(t('groupSub'))}</span></div></div>`));
    items.forEach((i) => i.classList.add('mm-in-group'));
    document.body.appendChild(el(`<div class="mm-toast" role="status"><span>✓ ${esc(t('added', { n: num(4) }))}</span><button type="button">${esc(t('undo'))}</button></div>`));
  }
})();
