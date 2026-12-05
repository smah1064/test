// Parts for the third sheet's editor frames. Reuses the second sheet's mock parts (read only), team fee 50 as the setting now says.
const L = require('./h-lib.js');
const P = require(L.OLD + '/d-parts.js');
const T = require('./h-text.js');
const plain = P.plain;
async function setup(browser, lang, w, h) {
  const page = await L.newPage(browser, { lang, w, h: h || (w < 500 ? 780 : 768), dsf: w < 500 ? 2 : 1 });
  await L.openEditor(page, lang); await L.uploadCard(page, lang); await P.inject(page);
  return page;
}
// real front choice chosen (the real price bar then shows the front price)
async function chooseFront(page) {
  await page.evaluate(() => document.querySelector('.gloss-chip[data-choice=front]').click()); await page.waitForTimeout(700);
}
async function realPrice(page) { return page.evaluate(() => document.getElementById('price').textContent); }
async function setPrice(page, n) { await page.evaluate((n) => { document.getElementById('price').textContent = POD.money(n); }, n); }
async function css(page, text) { await page.addStyleTag({ content: text }); }
module.exports = { L, P, T, plain, setup, chooseFront, realPrice, setPrice, css };

// The team group of the second sheet (t01a/t01b), fee 50, with the third sheet's counter and the mixed-sides help.
// o: { text, count: 'normal'|'full'|'none', sides: 'الوش الأمامي'|null, err: string|null, team: true }
async function teamGroup(page, lang, o) {
  const W = H_W2(lang), X = T[lang];
  await page.evaluate(({ W, X, o }) => {
    const m = (n) => '+' + POD.money(n);
    const n = POD.num(o.text.length), max = POD.num(500);
    const cnt = X.count.replace('{n}', n).replace('{max}', max);
    const full = o.count === 'full';
    const counter = o.count === 'none' ? '' : `<div class="gt-counter ${full ? 'full' : ''}" id="gt-counter"><span class="gt-count-full" id="gt-countfull">${full ? X.countFull : ''}</span><span class="gt-count-n" dir="auto">${cnt}</span></div>`;
    const sides = o.sides ? `<p class="gt-help gt-sides">${X.helpSides.replace('{sides}', o.sides)}</p>` : '';
    const g = `<div class="field gt-field" id="gt-field"><label id="gt-q">${W.q}</label><div class="chips" role="radiogroup" aria-labelledby="gt-q">
      <button class="chip" role="radio" aria-checked="false">${W.me}</button>
      <button class="chip active" role="radio" aria-checked="true">${W.teamChip} <span style="opacity:.7">${m(50)}</span></button></div>
      <p class="gt-help">${W.help}</p>${sides}
      <div class="gt-note"><label for="gt-ta">${W.note}</label><textarea id="gt-ta" dir="auto" maxlength="500" placeholder="${W.ph}" aria-describedby="gt-counter"></textarea>${counter}</div></div>`;
    const anchor = document.querySelector('.gloss-chip').closest('.field');
    anchor.insertAdjacentHTML('afterend', g);
    document.getElementById('gt-ta').value = o.text;
  }, { W, X, o });
}
function H_W2(lang) { return P.W2[lang]; }
// the counter's own rules: the .gloss-help type (13 px, --ink-2), at the limit the message in --bad with its words
const COUNTER_CSS = `
.gt-counter { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; margin: 4px 0 0; font-size: 13px; font-weight: 400; line-height: 1.5; color: var(--ink-2); }
.gt-counter .gt-count-n { margin-inline-start: auto; flex: none; }
.gt-counter.full .gt-count-full { color: var(--bad); }
.gt-note textarea:focus-visible { outline: 2px solid var(--accent, #ca3d1a); outline-offset: 0; }
`;
module.exports.teamGroup = teamGroup; module.exports.COUNTER_CSS = COUNTER_CSS;
// the new chip of a team item (check.okTeam), neutral .idle, no tick (ds-check Q2)
async function teamChip(page, lang) {
  await page.evaluate((txt) => { const c = document.getElementById('check-chip'); c.className = 'check-chip idle'; c.innerHTML = '<span>' + txt + '</span>';
    c.style.cssText += ';white-space:normal;max-width:236px;text-align:start;line-height:1.35;border-radius:22px;min-height:44px;height:auto;display:inline-flex;align-items:center'; }, T[lang].okTeam);
}
module.exports.teamChip = teamChip;
// re-fit the uploaded one-picture card to the bleed (the desktop layout shifts after the first fit)
async function fitCard(page) {
  await page.evaluate(() => { const E = window.__editor, c = E.canvas, R = E.rects(E.st.side), bl = R.bleed;
    const im = c.getObjects().filter((o) => o.type === 'image').pop(); if (!im) return;
    im.set({ originX: 'left', originY: 'top' }); im.scale(bl.w / im.width); im.set({ left: bl.x, top: bl.y }); im.setCoords(); c.discardActiveObject(); c.requestRenderAll(); });
  await page.waitForTimeout(400);
}
module.exports.fitCard = fitCard;
