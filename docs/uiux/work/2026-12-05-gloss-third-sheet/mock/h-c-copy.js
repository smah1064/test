// Copied from the second sheet's c-pictures.js (inject, sheetOpen, optionRow, fitSheet) so the c02c look is kept exactly. Paths point at the old mock folder.
const path=require('path');const OLD=require('path').join(__dirname,'..','..','2026-12-05-raised-gloss','mock');const DIR=OLD;
const plain=(W)=>Object.fromEntries(Object.entries(W).filter(([k,v])=>typeof v!=='function'&&!Array.isArray(v)&&typeof v!=='object'));
const TX=require(OLD+'/c-text.js');
const iso=(lang,x)=>lang==='ar'?'⁦'+x+'⁩':x;
const q=(lang,x)=>TX[lang].lq[0]+x+TX[lang].lq[1];
async function inject(p,lang){
  await p.addStyleTag({path:path.join(DIR,'gloss-A.css')});
  await p.addStyleTag({path:path.join(DIR,'gloss-C.css')});
  await p.addScriptTag({path:path.join(DIR,'c-parts.js')});
  await p.evaluate(()=>{ // print-area label outside the card in --ink-2 (ds-consistency-2 finding 3): drawn as it will be after the build change
    const f=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(...a){const old=this.fillStyle;if(String(old).toLowerCase()==='#f1f2f4'&&/^600 /.test(this.font))this.fillStyle='#4a5160';const r=f.apply(this,a);this.fillStyle=old;return r;};
    __editor.canvas.requestRenderAll();});
  await p.waitForTimeout(200);
  await p.evaluate((lang)=>{document.body.classList.add('gl-mock');
    const c=__editor.canvas;c.getObjects().forEach(o=>{if(o.__id==='logo')o.name=lang==='ar'?'اللوجو':'Logo';if(o.__id==='photo')o.name=lang==='ar'?'صورة':'Photo';});},lang);
}
const setPrice=(p,n)=>p.evaluate((n)=>{document.getElementById('price').textContent=POD.money(n);},n);
async function sheetOpen(p){await p.evaluate(()=>document.querySelector('#ed-prod').click());await p.waitForTimeout(700);}
async function optionRow(p,lang,on){
  const W=Object.assign(plain(TX[lang]));
  await p.evaluate(({W,on})=>{
    const m=(n)=>'+'+POD.money(n);
    const chips=[
      `<button class="chip ${on?'':'active'}" aria-pressed="${!on}">${W.none}</button>`,
      `<button class="chip">${W.front} <span style="opacity:.7">${m(180)}</span></button>`,
      `<button class="chip ${on?'active':''}" aria-pressed="${on}">${W.both} <span style="opacity:.7">${m(230)}</span></button>`];
    const gloss=`<div class="field gl-field"><div class="gl-label"><label>${W.name}</label><span class="gl-sub">${W.sub}</span></div>
      <div class="chips" role="radiogroup" aria-label="${W.name}">${chips.join('')}</div>
      ${on?`<p class="gl-days"><b>${W.made}</b></p>`:`<p class="gl-help">${W.help}</p>`}</div>`;
    const box=document.getElementById('prod-options');
    box.insertAdjacentHTML('afterbegin',gloss);
    if(on){
      const f=[...box.querySelectorAll('.field')].find(x=>x.querySelector('[data-opt="lamination"]'));
      const cs=[...f.querySelectorAll('.chip')];
      cs.forEach((c,i)=>{
        if(i===1){c.querySelectorAll('span').forEach(s=>s.remove());c.setAttribute('aria-pressed','true');c.classList.add('active');}
        else{c.classList.remove('active');c.classList.add('gloss-off');c.setAttribute('aria-disabled','true');c.querySelectorAll('span').forEach(s=>s.remove());c.insertAdjacentHTML('beforeend',`<span class="gloss-tag">${W.tag}</span>`);}
      });
      cs[1].classList.add('active');
      const para=f.querySelector('p');if(para)para.remove();
    }
  },{W,on});
}
async function fitSheet(p){
  await p.evaluate(()=>{const sc=document.querySelector('.panel-scroll');sc.style.scrollBehavior='auto';sc.style.maxHeight='none';
    const lam=[...document.querySelectorAll('#prod-options .chip')].pop();const f=document.querySelector('.gl-field');
    sc.style.maxHeight=Math.ceil(lam.getBoundingClientRect().bottom-f.getBoundingClientRect().top+10)+'px';});
  await p.waitForTimeout(250);
  await p.evaluate(()=>{const sc=document.querySelector('.panel-scroll');const f=document.querySelector('.gl-field');sc.scrollTop+=f.getBoundingClientRect().top-sc.getBoundingClientRect().top;});
  await p.waitForTimeout(300);
}
module.exports={inject,sheetOpen,optionRow,fitSheet,plain,TX,OLD};
