// Draws pictures 1-6 (and their other-language twins) on the real editor. Usage:
//   NODE_PATH=/opt/node-tools/node_modules node a-pictures.js g01 ar [out.png]
const L=require('./a-lib.js');const TX=require('./a-text.js');const path=require('path');const fs=require('fs');
const DIR=__dirname;const IMG=path.join(DIR,'..','img');
const SCR='/tmp/claude-0/s/648517087483/scratchpad/gloss/shots';
async function inject(p){
  await p.addStyleTag({path:path.join(DIR,'gloss-A.css')});
  await p.addScriptTag({path:path.join(DIR,'a-parts.js')});
  await p.evaluate(()=>document.body.classList.add('gl-mock'));
}
const plain=(W)=>Object.fromEntries(Object.entries(W).filter(([k,v])=>typeof v!=='function'));
const esc=(s)=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');

// ---------- option row (pictures 1, 2) ----------
async function optionRow(p,lang,on){
  const W=Object.assign(plain(TX[lang]),{daysLine:TX[lang].days(TX[lang].daysShort)});
  await p.evaluate(({W,on,lang})=>{
    const m=(n)=>'+'+POD.money(n);
    const chips=[
      `<button class="chip ${on?'':'active'}" aria-pressed="${!on}">${W.none}</button>`,
      `<button class="chip">${W.front} <span style="opacity:.7">${m(120)}</span></button>`,
      `<button class="chip ${on?'active':''}" aria-pressed="${on}">${W.both} <span style="opacity:.7">${m(160)}</span></button>`];
    const gloss=`<div class="field gl-field"><div class="gl-label"><label>${W.name}</label><span class="gl-sub">${W.sub}</span></div>
      <div class="chips" role="radiogroup" aria-label="${W.name}">${chips.join('')}</div>
      ${on?`<p class="gl-days"><b>${W.daysLine}</b></p>`:`<p class="gl-help">${W.help}</p>`}</div>`;
    const lam=on?`<div class="field"><label>${W.lamName}</label>
      <div class="chips gl-chips"><button class="chip gloss-off" aria-disabled="true">${W.lamNone}<span class="gloss-tag">${W.tag}</span></button><button class="chip active" data-opt="lamination">${W.lamMatte}</button><button class="chip gloss-off" aria-disabled="true">${W.lamGloss}<span class="gloss-tag">${W.tag}</span></button></div>
      <p class="gl-why" role="status">${W.why} ${W.included}</p></div>`:null;
    const box=document.getElementById('prod-options');
    if(on){box.innerHTML=gloss+lam;}else{box.insertAdjacentHTML('afterbegin',gloss);}
  },{W,on,lang});
}
async function sheetShot(p,id,lang,on){
  await p.evaluate(()=>document.querySelector('#ed-prod').click());await p.waitForTimeout(700);
  await optionRow(p,lang,on);
  if(on){
    await p.evaluate((pr)=>{const a=document.querySelector('#price');if(a)a.textContent=pr;},await p.evaluate(()=>POD.money(310)));
  }
  await p.evaluate(()=>{const s=document.querySelector('.panel-scroll');const f=document.querySelector('.gl-field');s.scrollTop+=f.getBoundingClientRect().top-s.getBoundingClientRect().top+(window.__glDy||0);});
  await p.waitForTimeout(300);
}
const pics={
 async g01(R,lang){const {p}=R;await inject(p);await sheetShot(p,'g01',lang,false);},
 async g02(R,lang){const {p}=R;await inject(p);await sheetShot(p,'g02',lang,true);
   const W=Object.assign(plain(TX[lang]),{ch:TX[lang].changed(TX[lang].whatLam)});
   await p.evaluate(({W})=>{POD.toast(W.ch,null,{label:W.undo,run(){}});},{W});
   await p.evaluate(()=>{const sh=document.querySelector('.panel').getBoundingClientRect();const r=document.getElementById('toast-root');r.style.bottom=(innerHeight-sh.top+6)+'px';});
   await p.waitForTimeout(400);},
};
module.exports={pics,inject,esc,TX,SCR,IMG};
if(require.main===module){(async()=>{
  const [id,lang,out]=process.argv.slice(2);
  const R=await L.build(lang);
  await pics[id](R,lang);
  await R.p.waitForTimeout(500);
  await R.p.screenshot({path:out||path.join(SCR,`${id}-${lang}.png`)});
  console.log('errors:',R.errs);
  await R.b.close();
})();}
