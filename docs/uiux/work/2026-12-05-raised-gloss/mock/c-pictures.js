// Draws the second sheet's pictures on the real editor (local copy, port 4493). Usage:
//   NODE_PATH=/opt/node-tools/node_modules node c-pictures.js <id> <lang> <out.png>
const L=require('./c-lib.js');const CT=L.T;const TX=require('./c-text.js');const path=require('path');
const DIR=__dirname;
const RESULT={};
const plain=(W)=>Object.fromEntries(Object.entries(W).filter(([k,v])=>typeof v!=='function'&&!Array.isArray(v)&&typeof v!=='object'));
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
async function pill(p,W,active){
  await p.evaluate(({W,active})=>{const e=document.getElementById('method-pill');e.hidden=false;
    e.innerHTML=['print','gloss'].map(m=>`<button type="button" class="side-tab ${m===active?'active':''}" data-method="${m}" aria-pressed="${m===active}">${m==='print'?W.printTab:W.glossTab}</button>`).join('');},{W:plain(W),active});
}
async function meter(p){
  const html=`<div class="gl-meter ok gl-on-stage" role="group"><div class="gl-meter-row"><b></b><span class="gl-meter-tag"></span></div><div class="gl-bar"><i style="width:0"></i><u style="inset-inline-start:30%"></u><u style="inset-inline-start:50%"></u></div></div>`;
  await p.evaluate((html)=>document.querySelector('.stage-wrap').insertAdjacentHTML('beforeend',html),html);
}
async function fin(p,W,key,side){
  const tags=plain({ok:W.ok,warn:W.warnTag,stop:W.stopTag});
  const r=await p.evaluate(({tpl,tags})=>GL.finishMeter(tpl,tags),{tpl:W.meter('{pct}',side),tags});RESULT[key]=r;return r;
}
async function strip(p,W,on,line){
  await p.evaluate(({W,on,line})=>{const e=document.getElementById('el-strip');e.hidden=false;e.classList.add('gl-strip');
    e.innerHTML=`<label class="gl-switch ${on?'':'is-off'}"><input type="checkbox" ${on?'checked':'disabled'}> <span>${W.toggle}</span></label>${line?`<p class="gl-switch-line">${line}</p>`:''}`;},{W:plain(W),on,line});
}
async function chip(p,cls,html){await p.evaluate(({cls,html})=>{const c=document.getElementById('check-chip');c.className='check-chip '+cls;c.innerHTML=html;},{cls,html});}
async function hideFloat(p){await p.evaluate(()=>{const f=document.getElementById('float-bar');if(f)f.style.display='none';});}
async function note(p,html,afterSel){
  await p.evaluate(({html,afterSel})=>{const w=document.querySelector('.stage-wrap');const a=document.querySelector(afterSel).getBoundingClientRect(),r=w.getBoundingClientRect();
    const d=document.createElement('div');d.className='gl-note';d.innerHTML=html;d.style.top=Math.round(a.bottom-r.top+8)+'px';w.appendChild(d);},{html,afterSel});
}
const pics={
 // b01a: the paper row, black chosen, name line with the price, help line
 async b01a(R,lang){const {p}=R;const W=TX[lang];await inject(p,lang);await sheetOpen(p);
   await p.evaluate(({W})=>{
     document.getElementById('color-name').innerHTML=`${W.blackName} <span style="opacity:.7">+${POD.money(40)}</span>`;
     document.getElementById('swatches').insertAdjacentHTML('afterend',`<p class="gl-why" id="b-help">${W.blackHelp}</p>`);
     const sc=document.querySelector('.panel-scroll');sc.style.scrollBehavior='auto';sc.style.maxHeight='none';
     const lab=document.getElementById('color-label').getBoundingClientRect(),h=document.getElementById('b-help').getBoundingClientRect();
     sc.style.maxHeight=Math.ceil(h.bottom-lab.top+14)+'px';
     },{W:plain(W)});
   await p.waitForTimeout(300);
   await p.evaluate(()=>{const sc=document.querySelector('.panel-scroll');const lab=document.getElementById('color-label');sc.scrollTop=sc.scrollTop+(lab.getBoundingClientRect().top-sc.getBoundingClientRect().top)-6;});
   await p.waitForTimeout(400);return {price:240};},
 // b01b: the toast after choosing black
 async b01b(R,lang){const {p}=R;const W=TX[lang];await inject(p,lang);
   await p.evaluate(({m,u})=>{POD.toast(m,null,{label:u,run(){}});document.getElementById('toast-root').style.bottom='91px';},{m:W.blackBgOn,u:W.undo});
   await p.waitForTimeout(400);return {price:240};},
 // b02a: Print layer, empty back: black.back under the tabs
 async b02a(R,lang){const {p}=R;const W=TX[lang];await inject(p,lang);
   await p.evaluate(()=>[...document.querySelectorAll('#side-tabs button')][1].click());await p.waitForTimeout(1200);
   await p.evaluate(()=>{const c=__editor.canvas;c.getObjects().slice().forEach(o=>c.remove(o));c.discardActiveObject();c.requestRenderAll();});
   await p.waitForTimeout(500);
   await p.evaluate((t)=>{const d=document.createElement('p');d.className='gloss-inside-note';d.setAttribute('role','status');d.textContent=t;document.querySelector('.stage-wrap').appendChild(d);},W.blackBack);
   return {price:240};},
 // b02b: Print layer on black, white text, the layers list with the locked row
 async b02b(R,lang){const {p}=R;const W=TX[lang];await inject(p,lang);await sheetOpen(p);
   await p.evaluate(({W,ARN})=>{
     const ul=document.getElementById('layers');
     ul.insertAdjacentHTML('beforeend',`<li class="locked gl-locked"><span class="grip" aria-hidden="true" style="visibility:hidden;flex:.55">⋮⋮</span><span dir="auto" class="lname" style="flex:1.45">${W.blackLayer}</span><button data-lock class="on" disabled style="cursor:default" aria-label="${W.blackLayer}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 8 0v4"></path></svg></button><button class="gl-nodel" aria-hidden="true" tabindex="-1">✕</button></li>`);
     document.querySelectorAll('#layers .lname').forEach(e=>{const t=e.textContent;if(t==='photo')e.textContent=ARN.photo;if(t==='logo-light')e.textContent=ARN.logo;});
     const sc=document.querySelector('.panel-scroll');sc.style.scrollBehavior='auto';sc.scrollTop=sc.scrollHeight;
   },{W:plain(W),ARN:lang==='ar'?{photo:'صورة',logo:'اللوجو'}:{photo:'Photo',logo:'Logo'}});
   await p.waitForTimeout(300);return {price:240};},
 // b02c: dark word on black: warn chip, red outline, black.check.ink
 async b02c(R,lang){const {p}=R;const W=TX[lang];await inject(p,lang);
   await p.evaluate(()=>{const c=__editor.canvas;const o=c.getObjects().find(x=>x.__id==='title');o.set({fill:'#2a2f3a'});c.discardActiveObject();c.requestRenderAll();});
   await p.waitForTimeout(300);
   const msg=W.blackInk(q(lang,CT[lang].title));
   await p.evaluate(()=>document.getElementById('check-chip').click());await p.waitForTimeout(900);
   await p.evaluate(({msg})=>{
     document.getElementById('check-list').innerHTML=`<li class="warn" data-issue="0"><span>⚠</span><span>${msg}</span></li>`;
     const c=document.getElementById('check-chip');c.className='check-chip warn';c.innerHTML='⚠ <span>'+POD.t('check.issues',{n:POD.num(1)})+'</span>';
     const g=GL.add('rect',{});g.remove();GL.red('title');
   },{msg});
   await p.waitForTimeout(400);return {price:240};},
 // b03: the Gloss layer on black
 async b03(R,lang){const {p}=R;const W=TX[lang];await inject(p,lang);
   await p.evaluate(()=>{const c=__editor.canvas;c.setActiveObject(c.getObjects().find(o=>o.__id==='name'));c.requestRenderAll();});
   await p.waitForTimeout(600);
   await pill(p,W,'gloss');await strip(p,W,true,null);
   await meter(p);await p.waitForTimeout(700);
   await p.evaluate(()=>{GL.placeMeter();GL.measure(['name','logo']);GL.ghost(true);});await hideFloat(p);
   await p.waitForTimeout(400);
   const info=await p.evaluate(()=>{GL.edgeBand(12.2,true);GL.tint('name',{});GL.tint('logo',{shape:'ellipse',pad:2});
     let best=5,bd=1e9;for(let t=3.5;t<=6.6;t+=0.05){GL.shapes.unshift({k:'ring',x:84,y:234,w:332,h:192,t});const c=GL.coverage();GL.shapes.shift();const d=Math.abs(c-26);if(d<bd){bd=d;best=t;}}
     GL.band(84,234,416,426,best);GL.shapes.unshift(GL.shapes.pop());
     const m=GL.map(),a=GL.box('name',3),b=GL.box('logo',2);const gapPx=Math.min(Math.abs(a.x-(b.x+b.w)),Math.abs(b.x-(a.x+a.w)));
     return {bandUnits:best,gapMm:gapPx/(m.z*4)};});
   RESULT.b03gap=info;
   await p.evaluate(({t})=>{const m=GL.map();const [x,y]=m.ptw(150,226);GL.label(t,x,y);},{t:W.zoneEdge});
   await fin(p,W,'b03',W.sideWord);
   return {price:470};},
};

// ---------- sheet-1 option row (c02): same markup as sheet 1, the days line replaced by gloss.made ----------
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
const ask=async(p,o)=>{await p.evaluate((o)=>{POD.ask(o);},o);await p.waitForTimeout(300);await p.evaluate(()=>{if(document.activeElement)document.activeElement.blur();});};
Object.assign(pics,{
 async c01a(R,lang){const {p}=R;const W=TX[lang];await inject(p,lang);
   await p.evaluate(()=>document.querySelector('.tool[data-flyout="templates"]').click());await p.waitForTimeout(2500);
   await p.evaluate(({t})=>{const bs=[...document.querySelectorAll('#template-grid .template-btn')];
     bs.slice(0,2).forEach(b=>{b.insertAdjacentHTML('beforeend',`<span class="gl-ltag" style="align-self:flex-start;margin-top:6px">${t}</span>`);});},{t:W.tagLib});
   await p.waitForTimeout(300);return {price:200};},
 async c01b(R,lang){const {p}=R;const W=TX[lang];await inject(p,lang);
   await p.evaluate(()=>{const w=document.querySelector('.stage-wrap');w.style.paddingTop='215px';w.style.boxSizing='border-box';window.dispatchEvent(new Event('resize'));});
   await p.waitForTimeout(900);
   const price=await p.evaluate(()=>POD.money(230));
   const tpl=W.readyBanner('\u0001');
   await p.evaluate(({W,price,tpl})=>{const w=document.querySelector('.stage-wrap');const a=document.getElementById('side-tabs').getBoundingClientRect(),r=w.getBoundingClientRect();
     const d=document.createElement('div');d.className='gl-ready';d.setAttribute('role','status');d.style.top=Math.round(a.bottom-r.top+8)+'px';
     const txt=tpl.replace('\u0001','<b>'+price+'</b>');
     d.innerHTML=`<p>${txt}</p><div class="gl-ready-btns"><button class="btn btn-primary">${W.readyOn}</button><button class="btn">${W.readySkip}</button></div>`;w.appendChild(d);},{W:plain(W),price,tpl});
   await p.waitForTimeout(300);
   return {price:200,info:await p.evaluate(()=>{const b=document.querySelector('.gl-ready').getBoundingClientRect();const c=__editor.canvas.upperCanvasEl.getBoundingClientRect();return {bannerBottom:b.bottom,canvasTop:c.top,bannerH:b.height}})};},
 async c02a(R,lang){const {p}=R;const W=TX[lang];await inject(p,lang);await sheetOpen(p);await optionRow(p,lang,true);await fitSheet(p);
   await ask(p,{title:W.offTitle,text:W.offBody[3],yes:W.offConfirm,no:W.offKeep});await p.waitForTimeout(500);return {price:430};},
 async c02b(R,lang){const {p}=R;const W=TX[lang];await inject(p,lang);await sheetOpen(p);await optionRow(p,lang,false);
   await p.evaluate(()=>{const f=[...document.querySelectorAll('#prod-options .field')].find(x=>x.querySelector('[data-opt="lamination"]'));const cs=[...f.querySelectorAll('.chip')];cs.forEach((c,i)=>{c.classList.toggle('active',i===1);});});
   await p.evaluate(()=>{document.querySelectorAll('#prod-options .muted').forEach(e=>e.style.display='none');});
   await fitSheet(p);
   await p.evaluate(({m,u})=>{POD.toast(m,null,{label:u,run(){}});const sh=document.querySelector('.panel').getBoundingClientRect();document.getElementById('toast-root').style.bottom=(innerHeight-sh.top+6)+'px';},{m:W.offDone,u:W.undo});
   await p.waitForTimeout(500);return {price:260};},
 async c02c(R,lang){const {p}=R;const W=TX[lang];await inject(p,lang);await sheetOpen(p);await optionRow(p,lang,true);await fitSheet(p);
   const price=await p.evaluate(()=>POD.money(380));
   const body=lang==='ar'?`اللمعة على الوش الخلفي (حاجتين) هتتشال من طلبك بس هنحتفظ بيها. لو رجّعت «الوجهين» هترجع زي ما كانت. لمعة الوش الأمامي والورق والسلوفان المط هيفضلوا زي ما هم. السعر هيبقى ${price}.`:`The gloss on the back (2 parts) leaves your order but is kept. Choose “Both sides” again and it comes back as it was. The front's gloss and the matte paper and lamination stay. The price becomes ${price}.`;
   const title=lang==='ar'?'نشيل لمعة الوش الخلفي؟':"Remove the back's gloss?",yes=lang==='ar'?'شيل لمعة الوش الخلفي':"Remove the back's gloss";
   await ask(p,{title,text:body,yes,no:W.offKeep});await p.waitForTimeout(500);return {price:430};},});

module.exports={pics,inject,TX,RESULT,setPrice};
if(require.main===module){(async()=>{
  const [id,lang,out]=process.argv.slice(2);
  const R=await (id.startsWith('b')?L.buildBlack(lang):L.build(lang));
  const res=await pics[id](R,lang);
  if(res&&res.price)await setPrice(R.p,res.price);
  await R.p.waitForTimeout(400);
  await R.p.screenshot({path:out});
  console.log(JSON.stringify(res&&res.info||{}));console.log(id,lang,'meter:',JSON.stringify(RESULT),'errors:',JSON.stringify(R.errs));
  await R.b.close();
})();}
