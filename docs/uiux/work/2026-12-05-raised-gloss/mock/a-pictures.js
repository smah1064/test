// Draws pictures g00-g06 (and their other-language twins) on the real editor. Usage:
//   NODE_PATH=/opt/node-tools/node_modules node a-pictures.js g01 ar [out.png]
// Redraw round of 5 Dec after QA: prices Front +180 / both +230 / total 430 (base 200), ghost 50%, halo 1 px,
// meters computed from the drawn shapes (GL.finishMeter), new wording (a-text.js).
const L=require('./a-lib.js');const CT=L.T;const TX=require('./a-text.js');const path=require('path');
const DIR=__dirname;const IMG=path.join(DIR,'..','img');
const SCR='/tmp/claude-0/s/648517087483/scratchpad/gloss/shots';
const RESULT={};
async function inject(p){
  await p.addStyleTag({path:path.join(DIR,'gloss-A.css')});
  await p.addScriptTag({path:path.join(DIR,'a-parts.js')});
  await p.evaluate(()=>document.body.classList.add('gl-mock'));
}
const plain=(W)=>Object.fromEntries(Object.entries(W).filter(([k,v])=>typeof v!=='function'&&!Array.isArray(v)));
const iso=(lang,x)=>lang==='ar'?'⁦'+x+'⁩':x;
const q=(lang,x)=>TX[lang].lq[0]+x+TX[lang].lq[1];
const numP=(p,n)=>p.evaluate((n)=>POD.num(n),n);
const pt=async(p,lang,n)=>TX[lang].pt(await numP(p,n),n);

// ---------- option row (pictures 1, 2) ----------
async function optionRow(p,lang,on){
  const W=Object.assign(plain(TX[lang]),{daysLine:TX[lang].days(TX[lang].daysShort)});
  await p.evaluate(({W,on})=>{
    const m=(n)=>'+'+POD.money(n);
    const chips=[
      `<button class="chip ${on?'':'active'}" aria-pressed="${!on}">${W.none}</button>`,
      `<button class="chip">${W.front} <span style="opacity:.7">${m(180)}</span></button>`,
      `<button class="chip ${on?'active':''}" aria-pressed="${on}">${W.both} <span style="opacity:.7">${m(230)}</span></button>`];
    const gloss=`<div class="field gl-field"><div class="gl-label"><label>${W.name}</label><span class="gl-sub">${W.sub}</span></div>
      <div class="chips" role="radiogroup" aria-label="${W.name}">${chips.join('')}</div>
      ${on?`<p class="gl-days"><b>${W.daysLine}</b></p>`:`<p class="gl-help">${W.help}</p>`}</div>`;
    const box=document.getElementById('prod-options');
    box.insertAdjacentHTML('afterbegin',gloss);
    if(on){
      // the REAL lamination row stays as it is (same shape as g01); only the three chips and the text under it change
      const f=[...box.querySelectorAll('.field')].find(x=>x.querySelector('[data-opt="lamination"]'));
      const cs=[...f.querySelectorAll('.chip')];
      cs.forEach((c,i)=>{
        if(i===1){c.querySelectorAll('span').forEach(s=>s.remove());c.setAttribute('aria-pressed','true');c.classList.add('active');}
        else{c.classList.remove('active');c.classList.add('gloss-off');c.setAttribute('aria-disabled','true');c.querySelectorAll('span').forEach(s=>s.remove());c.insertAdjacentHTML('beforeend',`<span class="gloss-tag">${W.tag}</span>`);}
      });
      cs[1].classList.add('active');
      const para=f.querySelector('p');para.className='gl-why';para.removeAttribute('style');para.setAttribute('role','status');para.textContent=W.why+' '+W.included;
    }
  },{W,on});
}
async function sheetOpen(p){await p.evaluate(()=>document.querySelector('#ed-prod').click());await p.waitForTimeout(700);}
async function sheetScroll(p){
  await p.evaluate(()=>{const s=document.querySelector('.panel-scroll');const f=document.getElementById('prod-options');s.scrollTop+=f.getBoundingClientRect().top-s.getBoundingClientRect().top;});
  await p.waitForTimeout(300);
}
// ---------- shared on-canvas parts ----------
async function pill(p,W,active){
  await p.evaluate(({W,active})=>{const e=document.getElementById('method-pill');e.hidden=false;
    e.innerHTML=['print','gloss'].map(m=>`<button type="button" class="side-tab ${m===active?'active':''}" data-method="${m}" aria-pressed="${m===active}">${m==='print'?W.printTab:W.glossTab}</button>`).join('');},{W:plain(W),active});
}
async function meter(p,where){
  const html=`<div class="gl-meter ok ${where==='stage'?'gl-on-stage':''}" role="group"><div class="gl-meter-row"><b></b><span class="gl-meter-tag"></span></div><div class="gl-bar"><i style="width:0"></i><u style="inset-inline-start:30%"></u><u style="inset-inline-start:50%"></u></div></div>`;
  await p.evaluate(({html,where})=>{
    if(where==='stage')document.querySelector('.stage-wrap').insertAdjacentHTML('beforeend',html);
    else document.getElementById('sec-check').insertAdjacentHTML('afterbegin',html);
  },{html,where});
}
async function fin(p,W,key,side){
  const tags=plain({ok:W.ok,warn:W.warnTag,stop:W.stopTag});
  const r=await p.evaluate(({tpl,tags})=>GL.finishMeter(tpl,tags),{tpl:W.meter('{pct}',side),tags});
  RESULT[key]=r;return r;
}
async function strip(p,W,on,line){
  await p.evaluate(({W,on,line})=>{const e=document.getElementById('el-strip');e.hidden=false;e.classList.add('gl-strip');
    e.innerHTML=`<label class="gl-switch ${on?'':'is-off'}"><input type="checkbox" ${on?'checked':'disabled'} ${on?'':'aria-disabled="true"'}> <span>${W.toggle}</span></label>${line?`<p class="gl-switch-line">${line}</p>`:''}`;},{W:plain(W),on,line});
}
async function openCheck(p,W,items,kind){
  await p.evaluate(()=>document.getElementById('check-chip').click());
  await p.waitForTimeout(900);
  await p.evaluate(({items,W,kind})=>{
    const ul=document.getElementById('check-list');
    ul.innerHTML=items.map((i,k)=>`<li class="${i.level}" data-issue="${k}"><span>${i.level==='error'?'⛔':'⚠'}</span><span>${i.text}</span></li>`).join('');
    const chip=document.getElementById('check-chip');
    chip.className='check-chip '+kind;
    chip.innerHTML=`⚠ <span>${POD.t('check.issues',{n:POD.num(items.length)})}</span>`;
    const lg=document.getElementById('check-legend');
    lg.insertAdjacentHTML('afterbegin',`<li><i class="lg lg-gloss"></i>${W.legendGloss}</li><li><i class="lg lg-nogloss"></i>${W.legend}</li>`);
    ul.after(lg);
    lg.style.marginTop='10px';
  },{items,W:plain(W),kind});
}
async function chip(p,cls,n){await p.evaluate(({cls,n})=>{const c=document.getElementById('check-chip');c.className='check-chip '+cls;c.innerHTML='⚠ <span>'+POD.t('check.issues',{n:POD.num(n)})+'</span>';},{cls,n});}
async function hideFloat(p){await p.evaluate(()=>{const f=document.getElementById('float-bar');if(f)f.style.display='none';});}
// the gap between the name and the title tint = 1 mm exactly (title moved so the INK gaps by 1 mm + 2 x 3 px pad)
async function setNameTitleGap(p){
  await p.evaluate(()=>{const c=__editor.canvas,g=(i)=>c.getObjects().find(o=>o.__id===i);
    c.renderAll();GL.measure(['name','title']);const n=GL.cache.name,t=GL.cache.title;
    const d=(n.top+n.height+10)-t.top;const ti=g('title');ti.set({top:ti.top+d});ti.setCoords();c.discardActiveObject();c.renderAll();
    delete GL.cache.name;delete GL.cache.title;});
}
async function note(p,html,afterSel){
  await p.evaluate(({html,afterSel})=>{const w=document.querySelector('.stage-wrap');const a=document.querySelector(afterSel).getBoundingClientRect(),r=w.getBoundingClientRect();
    const d=document.createElement('div');d.className='gl-note';d.innerHTML=html;d.style.top=Math.round(a.bottom-r.top+8)+'px';w.appendChild(d);},{html,afterSel});
}
const pics={
 async g00(R,lang){const {p}=R;await sheetOpen(p);await sheetScroll(p);},
 async g01(R,lang){const {p}=R;await inject(p);await sheetOpen(p);await optionRow(p,lang,false);await sheetScroll(p);},
 async g02(R,lang,variant){const {p}=R;await inject(p);await sheetOpen(p);await optionRow(p,lang,true);
   const W=TX[lang];
   if(variant==='paper'){
     await p.evaluate(({t})=>{const sw=[...document.querySelectorAll('#swatches .swatch')];sw.slice(1).forEach(b=>{b.classList.add('gloss-off');b.setAttribute('aria-disabled','true');});
       const w=document.getElementById('swatches');w.insertAdjacentHTML('afterend','<p class="gl-why" role="status">'+t+'</p>');document.querySelector('.panel-scroll').scrollTop=0;},{t:W.whyPaper});
     await p.waitForTimeout(300);return;}
   await sheetScroll(p);
   await p.evaluate(()=>{const sc=document.querySelector('.panel-scroll');document.querySelectorAll('#prod-options .gl-why').forEach(e=>e.style.display='none');
     const lam=[...document.querySelectorAll('#prod-options .chip')].pop();sc.style.maxHeight='none';
     const need=lam.getBoundingClientRect().bottom-document.querySelector('.gl-field').getBoundingClientRect().top+10;
     sc.style.maxHeight=Math.ceil(need)+'px';sc.scrollTop=0;
     const f=document.querySelector('.gl-field');sc.scrollTop+=f.getBoundingClientRect().top-sc.getBoundingClientRect().top;});await p.waitForTimeout(300);
   const ch=W.changed(W.whatLam);
   await p.evaluate(({ch,un})=>{POD.toast(ch,null,{label:un,run(){}});},{ch,un:W.undo});
   await p.evaluate(()=>{const sh=document.querySelector('.panel').getBoundingClientRect();const r=document.getElementById('toast-root');r.style.bottom=(innerHeight-sh.top+6)+'px';});
   await p.waitForTimeout(400);},
 // g02c-1: gloss on, sheet closed, Print layer, pill + printNote. g02c-2: Gloss layer, nothing glossed yet.
 async g02c(R,lang,variant){const {p}=R;const W=TX[lang];await inject(p);
   await chip(p,'idle',0);
   await p.evaluate(({t})=>{const c=document.getElementById('check-chip');c.className='check-chip idle';c.innerHTML='<span>'+t+'</span>';},{t:W.nothingYet});
   if(variant==='1'){
     await pill(p,W,'print');
     await note(p,`<b>${W.printNote(W.sideWord)}</b>`,'#method-pill');
     return;}
   await pill(p,W,'gloss');
   await meter(p,'stage');await p.waitForTimeout(400);
   await p.evaluate(()=>{GL.placeMeter();GL.measure(['name','title','phone','logo']);GL.ghost(true);GL.edgeBand(12.2);});
   await p.evaluate(({t})=>{GL.edgeLabel(t);},{t:W.zoneEdge});
   // meter: nothing drawn yet = 0%
   await p.evaluate(({tpl,tags,none})=>{const r=GL.finishMeter(tpl,tags);document.querySelector('.gl-meter b').textContent=none;return r;},{tpl:W.meter('{pct}',W.sideWord),tags:plain({ok:W.ok,warn:W.warnTag,stop:W.stopTag}),none:W.meterNone(W.sideWord)});
   await p.evaluate(()=>{document.querySelector('.gl-meter-tag').style.display='none';});RESULT['g02c-2']={pct:0};
   await note(p,`<div class="gl-hint"><p>${W.empty}</p><p>${W.follows}</p></div>`,'#method-pill');
 },
 async g03(R,lang){const {p}=R;const W=TX[lang];await inject(p);
   await p.evaluate(()=>{const c=__editor.canvas;c.setActiveObject(c.getObjects().find(o=>o.__id==='name'));c.requestRenderAll();});
   await p.waitForTimeout(600);
   await pill(p,W,'gloss');await strip(p,W,true,null);
   await meter(p,'stage');await p.waitForTimeout(700);
   await p.evaluate(()=>{GL.placeMeter();GL.measure(['name','logo']);GL.ghost(true);});await hideFloat(p);
   await p.waitForTimeout(400);
   await p.evaluate(({t})=>{GL.edgeBand(12.2);GL.band(84,234,416,426,5);GL.tint('name',{});GL.tint('logo',{shape:'ellipse',pad:2});},{t:W.zoneEdge});
   await fin(p,W,'g03',W.sideWord);
 },
 async g04(R,lang,variant){const {p}=R;const W=TX[lang];await inject(p);
   await p.evaluate(()=>{const c=__editor.canvas,g=(i)=>c.getObjects().find(o=>o.__id===i);
     const t=g('title');t.set({left:423-t.getScaledWidth()});t.setCoords();
     const ph=g('phone');ph.set({fontSize:11});ph.set({left:400-ph.getScaledWidth()});ph.setCoords();c.discardActiveObject();c.requestRenderAll();});
   await p.waitForTimeout(300);
   const n8=await numP(p,8),n10=await numP(p,10),n3=await numP(p,3);
   const bw=await numP(p,53),bh=await numP(p,47);
   const items=[{level:'error',text:W.edge(q(lang,CT[lang].title),n3)},{level:'error',text:W.textStop(q(lang,iso(lang,CT[lang].phone)),await pt(p,lang,8),await pt(p,lang,10))},{level:'error',text:W.stopLine(await numP(p,50))},{level:'warn',text:W.big(bw,bh)}];
   const draw=()=>p.evaluate(()=>{const e=GL.edgeBand(12.2);GL.panel(200,236,414,424);GL.tint('logo',{shape:'ellipse',pad:2});GL.tint('title',{});GL.tint('phone',{});
     GL.red('phone');GL.red('title');GL.redRect(e.ix2,e.iy,e.ox2-e.ix2,e.iy2-e.iy);});
   const msg=W.stopToast(await numP(p,3),W.sideWord);
   if(variant==='list'){
     await openCheck(p,W,items,'bad');
     await meter(p,'sheet');
     await p.evaluate(()=>{GL.measure(['logo','title','phone']);GL.ghost(true);});
     await p.waitForTimeout(400);
     await draw();await fin(p,W,'g04b',W.sideWord);
     await p.waitForTimeout(500);
     await p.evaluate(()=>{document.querySelector('.panel-scroll').scrollTop=0;});
     return;
   }
   await p.evaluate(()=>{const c=__editor.canvas;c.setActiveObject(c.getObjects().find(o=>o.__id==='title'));c.requestRenderAll();});
   await p.waitForTimeout(600);
   await pill(p,W,'gloss');await strip(p,W,true,null);
   await meter(p,'stage');await p.waitForTimeout(700);
   await p.evaluate(()=>{GL.placeMeter();GL.measure(['logo','title','phone']);GL.ghost(true);});await hideFloat(p);
   await chip(p,'bad',4);
   await p.evaluate(({msg})=>{POD.toast(msg,'error');document.getElementById('toast-root').style.bottom='91px';},{msg});
   await p.waitForTimeout(500);
   await draw();await fin(p,W,'g04',W.sideWord);
 },
 async g05(R,lang,variant){const {p}=R;const W=TX[lang];await inject(p);
   await p.evaluate(()=>{const c=__editor.canvas,g=(i)=>c.getObjects().find(o=>o.__id===i);
     const ph=g('phone');ph.set({fontSize:15.5,top:392});ph.setCoords();c.discardActiveObject();c.requestRenderAll();});
   await p.waitForTimeout(300);
   await setNameTitleGap(p);
   await pill(p,W,'gloss');
   await meter(p,'stage');await p.waitForTimeout(500);
   await p.evaluate(()=>{GL.placeMeter();GL.measure(['name','title','phone','logo']);GL.ghost(true);});
   await chip(p,'warn',3);
   await p.waitForTimeout(400);
   // gloss-only shape: right half, between the subtitle and the phone number, clear of the photo; its height is solved so the meter lands near 40%
   await p.evaluate(()=>{
     GL.edgeBand(12.2);
     GL.tint('logo',{shape:'ellipse',pad:2});GL.tint('name',{});GL.tint('title',{});GL.tint('phone',{});
     const ti=GL.cache.title,ph=GL.cache.phone,top=ti.top+ti.height+3+10,bot=ph.top-3-10,h=bot-top;
     const base=GL.coverage(),w=Math.max(150,Math.min(236,(0.42*79200-base*792)/h));
     GL.panel(414-w,top,414,bot);
     GL.red('title');GL.red('phone');
     window.__ph=h;
   });
   await fin(p,W,'g05',W.sideWord);
   await p.evaluate(({t})=>GL.edgeLabel(t),{t:W.zoneEdge});
   if(variant==='canvas')return;
   const n=await numP(p,1),n2=await numP(p,2);
   const pre=W.sideTab+': ';
   const dlg=[pre+W.textWarn(q(lang,iso(lang,CT[lang].phone)),await pt(p,lang,11),await pt(p,lang,12)),pre+W.gap(q(lang,CT[lang].name),q(lang,CT[lang].title),n,n2),pre+W.warnLine];
   await p.evaluate(({dlg})=>{
     document.getElementById('check-ask-title').textContent=POD.t('checkAsk.title');
     document.getElementById('check-ask-add').textContent=POD.t('checkAsk.add');
     document.getElementById('check-ask-list').innerHTML=dlg.map(x=>'<li>'+x+'</li>').join('');
     document.getElementById('check-ask').hidden=false;
   },{dlg});
 },
 async g06(R,lang,variant){const {p}=R;const W=TX[lang];await inject(p);
   const photo=variant==='photo';
   await p.evaluate((photo)=>{const c=__editor.canvas;const o=c.getObjects().find(o=>o.__id===(photo?'photo':'logo'));c.setActiveObject(o);o.type='image-sel';c.requestRenderAll();},photo); // type renamed only so the editor's small DPI badge is not drawn over the border (QA 47)
   await p.waitForTimeout(600);
   await pill(p,W,'gloss');await strip(p,W,!photo,photo?W.photo:W.logo);
   await meter(p,'stage');await p.waitForTimeout(800);
   await p.evaluate(()=>{GL.placeMeter();GL.measure(['name','logo']);GL.ghost(true);});await hideFloat(p);
   await p.waitForTimeout(400);
   await p.evaluate(({t})=>{GL.edgeBand(12.2);GL.band(84,234,416,426,5);GL.tint('name',{});GL.tint('logo',{shape:'ellipse',pad:2});},{t:W.zoneEdge});
   await fin(p,W,photo?'g06a':'g06b',W.sideWord);
 },
 async g03x(R,lang){const {p}=R;await inject(p);
   await p.evaluate(()=>{const c=__editor.canvas;GL.measure(['name','logo']);
     const bg=c.backgroundImage;const bw=bg.getScaledWidth(),bh=bg.getScaledHeight(),bl=bg.left,bt=bg.top;bg.setSrc(POD.mockupUrl(__editor.st.product.sides[0],'#171a21'),()=>{bg.set({scaleX:bw/bg.width,scaleY:bh/bg.height,left:bl,top:bt});c.requestRenderAll();});
     c.getObjects().forEach(o=>{if(o.type==='i-text')o.set({fill:'#ffffff'});});
     c.discardActiveObject();c.requestRenderAll();});
   await p.waitForTimeout(500);
   await p.evaluate(()=>{GL.edgeBand(12.2,true);GL.tint('name',{});GL.tint('logo',{shape:'ellipse',pad:2});
     // trim line in white .8 on the dark card (finding 28)
     const m=GL.map(),[x1,y1]=m.pt(70,220),[x2,y2]=m.pt(430,440);
     GL.add('rect',{x:x1,y:y1,width:x2-x1,height:y2-y1,fill:'none',stroke:'rgba(255,255,255,.8)','stroke-width':1,'stroke-dasharray':'4 3'});});
   return p.evaluate(()=>{const m=GL.map(),el=__editor.canvas.upperCanvasEl.getBoundingClientRect();const [x1,y1]=[el.left+70*m.z+__editor.canvas.viewportTransform[4],el.top+220*m.z+__editor.canvas.viewportTransform[5]];return {clip:{x:Math.round(x1-6),y:Math.round(y1+16*m.z),width:Math.round(360*m.z+12),height:Math.round(204*m.z+6)}};});
 },
};
module.exports={pics,inject,TX,SCR,IMG};
if(require.main===module){(async()=>{
  let [id0,lang,out]=process.argv.slice(2);const [id,variant]=id0.split(':');
  const R=await L.build(lang);
  const res=await pics[id](R,lang,variant);
  if(id!=='g00'&&id!=='g01'&&id!=='g03x'){const base=+R.base.replace(/[٠-٩]/g,d=>d.charCodeAt(0)-0x660).replace(/[^0-9]/g,'');
    await R.p.evaluate((t)=>{document.getElementById('price').textContent=POD.money(t);},base+230);}
  await R.p.waitForTimeout(500);
  await R.p.screenshot(Object.assign({path:out||path.join(SCR,`${id}-${lang}.png`)},res&&res.clip?{clip:res.clip}:{}));
  console.log('base:',R.base,'meter:',JSON.stringify(RESULT));
  console.log('errors:',R.errs);
  await R.b.close();
})();}
