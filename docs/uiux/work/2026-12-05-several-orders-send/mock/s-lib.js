const T = require('./t-lib.js');
const ROLE = { ar: { role: 'العمليات', keeper: 'أمين المخزن' }, en: { role: 'Operations', keeper: 'the storekeeper' } };
const tick = (pods) => `(${JSON.stringify(pods)}).forEach(function(pod){[...document.querySelectorAll('#up-next [data-pick]')].filter(function(x){return (x.closest('[class*=item], .card')||x.parentElement.parentElement).textContent.includes(pod)}).forEach(function(x){x.click()})})`;
const rowOf = (pod) => `(function(){var i=[...document.querySelectorAll('#up-next [data-pick]')].find(function(x){return (x.closest('[class*=item], .card')||x.parentElement.parentElement).textContent.includes(${JSON.stringify(pod)})}); return i;})()`;
// the sign-in's first name is replaced by the role: side-menu footer, the hand-over block (receiver name)
const scrub = (lang) => `(function(){var R=${JSON.stringify(ROLE[lang].role)},K=${JSON.stringify(ROLE[lang].keeper)};
  document.querySelectorAll('aside *, nav *').forEach(function(e){ if(e.children.length===0&&/^(أحمد|Ahmed)$/.test(e.textContent.trim())) e.textContent=R; if(e.children.length===0&&/^(أ|A)$/.test(e.textContent.trim())) e.textContent=R[0]; });
  var re=/حسن|Hassan|Hasan|Hussein/g; document.querySelectorAll('.whs-ro').forEach(function(e){ if(re.test(e.textContent)){e.textContent=K;} re.lastIndex=0; });
  var w=document.createTreeWalker(document.querySelector('.na-panel')||document.body,NodeFilter.SHOW_TEXT),n; while(n=w.nextNode()){ if(re.test(n.nodeValue)){ n.nodeValue=n.nodeValue.replace(re,K);} re.lastIndex=0; }
})()`;
async function start(b, { lang, w, pods, panel = true, house = true, h: hh }) {
  const h = hh || (w === 360 ? 780 : 900);
  const p = await T.open(b, { lang, w, h, role: 'ops' });
  await p.evaluate(() => document.querySelector('[data-tab="queue"]').click()); await p.waitForTimeout(2500);
  await p.evaluate(tick(pods)); await p.waitForTimeout(400);
  if (panel) { await p.evaluate(() => document.querySelector('[data-pick-send]').click()); await p.waitForTimeout(2500); }
  if (panel && house) { await p.evaluate(() => { const r = document.querySelector('.sc-list input[type=radio]'); if (r) r.click(); }); await p.waitForTimeout(1500); }
  return p;
}
async function shot(p, name, lang, w) { await p.evaluate(scrub(lang)); await p.waitForTimeout(250); await T.save(p, `${name}-${lang}-${w}`); await p.context().close(); }
const sub = (sel, blk = 'center') => `(function(){var e=document.querySelector(${JSON.stringify(sel)}); if(e) e.scrollIntoView({block:${JSON.stringify(blk)}});})()`;
module.exports = { T, ROLE, tick, rowOf, scrub, start, shot, sub };
