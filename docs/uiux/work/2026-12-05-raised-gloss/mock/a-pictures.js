// Draws pictures 1-6 (and their other-language twins) on the real editor. Usage:
//   NODE_PATH=/opt/node-tools/node_modules node a-pictures.js g01 ar [out.png]
const L=require('./a-lib.js');const CT=L.T;const TX=require('./a-text.js');const path=require('path');const fs=require('fs');
const DIR=__dirname;const IMG=path.join(DIR,'..','img');
const SCR='/tmp/claude-0/s/648517087483/scratchpad/gloss/shots';
async function inject(p){
  await p.addStyleTag({path:path.join(DIR,'gloss-A.css')});
  await p.addScriptTag({path:path.join(DIR,'a-parts.js')});
  await p.evaluate(()=>document.body.classList.add('gl-mock'));
}
const plain=(W)=>Object.fromEntries(Object.entries(W).filter(([k,v])=>typeof v!=='function'));
const iso=(lang,x)=>lang==='ar'?'\u2066'+x+'\u2069':x;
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
    
  }
  await p.evaluate(()=>{const s=document.querySelector('.panel-scroll');const f=document.querySelector('.gl-field');s.scrollTop+=f.getBoundingClientRect().top-s.getBoundingClientRect().top+(window.__glDy||0);});
  await p.waitForTimeout(300);
}
const pics={
 async g03x(R,lang){const {p}=R;await inject(p);
   // proof crop: the same tint on a black card (white halo). The black card is a fabric rect on the real canvas.
   await p.evaluate(()=>{const c=__editor.canvas;GL.measure(['name','logo']);
     const bg=c.backgroundImage;const bw=bg.getScaledWidth(),bh=bg.getScaledHeight(),bl=bg.left,bt=bg.top;bg.setSrc(POD.mockupUrl(__editor.st.product.sides[0],'#171a21'),()=>{bg.set({scaleX:bw/bg.width,scaleY:bh/bg.height,left:bl,top:bt});window.__bgInfo=[bw,bh,bl,bt,bg.width,bg.height,bg.originX,bg.originY];c.requestRenderAll();});
     c.getObjects().forEach(o=>{if(o.type==='i-text')o.set({fill:'#ffffff'});});
     c.discardActiveObject();c.requestRenderAll();});
   await p.waitForTimeout(500);
   await p.evaluate(()=>{GL.edgeBand(12.2);GL.tint('name',{});GL.tint('logo',{shape:'ellipse',pad:2});});
   return p.evaluate(()=>{const m=GL.map(),el=__editor.canvas.upperCanvasEl.getBoundingClientRect();const [x1,y1]=[el.left+70*m.z+__editor.canvas.viewportTransform[4],el.top+220*m.z+__editor.canvas.viewportTransform[5]];return {clip:{x:Math.round(x1-6),y:Math.round(y1+16*m.z),width:Math.round(360*m.z+12),height:Math.round(204*m.z+6)}};});
 },
 async g05(R,lang,variant){const {p}=R;const W=TX[lang];await inject(p);
   const num=(n)=>p.evaluate((n)=>POD.num(n),n);
   await p.evaluate(()=>{const c=__editor.canvas,g=(i)=>c.getObjects().find(o=>o.__id===i);
     const t=g('title');t.set({top:295});t.setCoords();
     const ph=g('phone');ph.set({fontSize:15.5,top:392});ph.setCoords();c.discardActiveObject();c.requestRenderAll();});
   await p.waitForTimeout(300);
   await pill(p,plain(W),'gloss');
   await meter(p,W,38,'warn',W.sideFront,'stage');
   await p.waitForTimeout(500);
   await p.evaluate(()=>{GL.placeMeter();GL.measure(['name','title','phone','logo']);GL.ghost(true);
     const chip=document.getElementById('check-chip');chip.className='check-chip warn';chip.innerHTML='\u26a0 <span>'+POD.t('check.issues',{n:POD.num(3)})+'</span>';});
   await p.waitForTimeout(400);
   await p.evaluate(()=>{
     GL.edgeBand(12.2);
     GL.panel(91,332,414,419);
     GL.tint('logo',{shape:'ellipse',pad:2});GL.tint('name',{});GL.tint('title',{});GL.tint('phone',{});
     GL.red('title');GL.red('phone');
   });
   const n11=await num(11),n12=await num(12),n1=await num(1),n2=await num(2);
   const dlg=[W.textWarn('«'+iso(lang,CT[lang].phone)+'»',n11,n12),W.gap('«'+CT[lang].name+'»','«'+CT[lang].title+'»',n1,n2),W.warnLine];
   if(variant==='canvas')return;
   await p.evaluate(({dlg})=>{
     document.getElementById('check-ask-title').textContent=POD.t('checkAsk.title');
     document.getElementById('check-ask-add').textContent=POD.t('checkAsk.add');
     document.getElementById('check-ask-list').innerHTML=dlg.map(x=>'<li>'+x+'</li>').join('');
     document.getElementById('check-ask').hidden=false;
   },{dlg});
 },
 async g06(R,lang,variant){const {p}=R;const W=TX[lang];await inject(p);
   const photo=variant==='photo';
   await p.evaluate((photo)=>{const c=__editor.canvas;c.setActiveObject(c.getObjects().find(o=>o.__id===(photo?'photo':'logo')));c.requestRenderAll();},photo);
   await p.waitForTimeout(600);
   await pill(p,plain(W),'gloss');await strip(p,plain(W),!photo,photo?W.photo:W.logo);
   await meter(p,W,photo?18:18,'ok',W.sideFront,'stage');
   await p.waitForTimeout(800);
   await p.evaluate(()=>{GL.placeMeter();GL.measure(['name','logo']);GL.ghost(true);document.getElementById('float-bar').style.display='none';});
   await p.waitForTimeout(400);
   await p.evaluate(()=>{GL.edgeBand(12.2);GL.tint('name',{});GL.tint('logo',{shape:'ellipse',pad:2});});
 },
async g04(R,lang,variant){const {p}=R;const W=TX[lang];await inject(p);
   const num=(n)=>p.evaluate((n)=>POD.num(n),n);
   await p.evaluate(()=>{const c=__editor.canvas,g=(i)=>c.getObjects().find(o=>o.__id===i);
     const t=g('title');t.set({left:423-t.getScaledWidth()});t.setCoords();
     const ph=g('phone');ph.set({fontSize:11});ph.set({left:400-ph.getScaledWidth()});ph.setCoords();c.discardActiveObject();c.requestRenderAll();});
   await p.waitForTimeout(300);
   const n8=await num(8),n10=await num(10),n3=await num(3),n50=await num(50);
   const items=[{level:'error',text:W.edge('«'+CT[lang].title+'»',n3)},{level:'error',text:W.textStop('«'+iso(lang,CT[lang].phone)+'»',n8,n10)},{level:'error',text:W.stopLine(n50)}];
   const msg=W.stopToast(await num(3),W.sideFront);
   if(variant==='list'){
     await pill(p,plain(W),'gloss');
     await openCheck(p,W,items,'bad');
     await meter(p,W,56,'stop',W.sideFront,'sheet');
     await p.waitForTimeout(900);
     await p.evaluate(()=>{document.querySelector('.panel-scroll').scrollTop=0;});
     return;
   }
   await p.evaluate(()=>{const c=__editor.canvas;c.setActiveObject(c.getObjects().find(o=>o.__id==='title'));c.requestRenderAll();});
   await p.waitForTimeout(600);
   await pill(p,plain(W),'gloss');await strip(p,plain(W),true,null);
   await meter(p,W,56,'stop',W.sideFront,'stage');
   await p.waitForTimeout(700);
   await p.evaluate(({n,msg})=>{
     GL.placeMeter();GL.measure(['logo','title','phone']);GL.ghost(true);document.getElementById('float-bar').style.display='none';
     const chip=document.getElementById('check-chip');chip.className='check-chip bad';chip.innerHTML='\u26a0 <span>'+POD.t('check.issues',{n:POD.num(3)})+'</span>';
     POD.toast(msg,'error');document.getElementById('toast-root').style.bottom='91px';
   },{n:3,msg});
   await p.waitForTimeout(500);
   await p.evaluate(()=>{
     const e=GL.edgeBand(12.2);
     GL.panel(200,241,414,419);
     GL.tint('logo',{shape:'ellipse',pad:2});GL.tint('title',{});GL.tint('phone',{});
     GL.red('phone');GL.red('title');
     GL.redRect(e.ix2,e.iy,e.ox2-e.ix2,e.iy2-e.iy);
   });
 },
 async g03(R,lang){const {p}=R;const W=TX[lang];await inject(p);
   // select the name (real selection), then the Gloss layer: print as a ghost, switch strip, pill, meter
   await p.evaluate(()=>{const c=__editor.canvas;c.setActiveObject(c.getObjects().find(o=>o.__id==='name'));c.requestRenderAll();});
   await p.waitForTimeout(600);
   await pill(p,plain(W),'gloss');await strip(p,plain(W),true,null);
   await meter(p,W,18,'ok',W.sideFront,'stage');
   await p.waitForTimeout(700);
   await p.evaluate(()=>{GL.placeMeter();GL.measure(['name','logo']);GL.ghost(true);document.getElementById('float-bar').style.display='none';});
   await p.waitForTimeout(400);
   await p.evaluate(()=>{
     GL.edgeBand(12.2);
     GL.band(86,236,414,424,5);
     GL.tint('name',{});GL.tint('logo',{shape:'ellipse',pad:2});
   });
 },
 async g01(R,lang){const {p}=R;await inject(p);await sheetShot(p,'g01',lang,false);},
 async g02(R,lang,variant){const {p}=R;await inject(p);await sheetShot(p,'g02',lang,true);
   if(variant==='paper'){const W=plain(TX[lang]);
     await p.evaluate(({W})=>{const sw=[...document.querySelectorAll('#swatches .swatch')];sw.slice(1).forEach(b=>{b.classList.add('gloss-off');b.setAttribute('aria-disabled','true');b.title=(b.title||'')+' \u00b7 '+W.tag;b.insertAdjacentHTML('beforeend','<i></i>');});
       document.getElementById('swatches').insertAdjacentHTML('afterend','<p class="gl-why" role="status">'+W.why+'</p>');document.querySelector('.panel-scroll').scrollTop=0;},{W});
     await p.waitForTimeout(300);return;}
   const W=Object.assign(plain(TX[lang]),{ch:TX[lang].changed(TX[lang].whatLam)});
   await p.evaluate(({W})=>{POD.toast(W.ch,null,{label:W.undo,run(){}});},{W});
   await p.evaluate(()=>{const sh=document.querySelector('.panel').getBoundingClientRect();const r=document.getElementById('toast-root');r.style.bottom=(innerHeight-sh.top+6)+'px';});
   await p.waitForTimeout(400);},
};
// ---------- shared on-canvas parts ----------
async function pill(p,W,active){
  await p.evaluate(({W,active})=>{const e=document.getElementById('method-pill');e.hidden=false;
    e.innerHTML=['print','gloss'].map(m=>`<button type="button" class="side-tab ${m===active?'active':''}" data-method="${m}" aria-pressed="${m===active}">${m==='print'?W.printTab:W.glossTab}</button>`).join('');},{W,active});
}
async function meter(p,W,pct,state,side,where){
  const txt=await p.evaluate(({pct})=>POD.num(pct),{pct});
  const line='';
  await p.evaluate(({W,txt,pct,state,side,where,line,tagTxt})=>{
    const html=`<div class="gl-meter ${state} ${where==='stage'?'gl-on-stage':''}" role="group"><div class="gl-meter-row"><b>${W.meterText}</b><span class="gl-meter-tag">${tagTxt}</span></div>
      <div class="gl-bar"><i style="width:${pct}%"></i><u style="inset-inline-start:30%"></u><u style="inset-inline-start:50%"></u></div>${line?`<p class="gl-meter-line">${line}</p>`:''}</div>`;
    if(where==='stage')document.querySelector('.stage-wrap').insertAdjacentHTML('beforeend',html);
    else document.getElementById('sec-check').insertAdjacentHTML('afterbegin',html);
  },{W:Object.assign(plain(W),{meterText:W.meter(txt,side)}),txt,pct,state,side,where,line,tagTxt:state==='ok'?W.ok:state==='warn'?W.warnTag:W.stopTag});
}
const TX_stop=(W)=>W.stopLine('٥٠');
async function strip(p,W,on,line){
  await p.evaluate(({W,on,line})=>{const e=document.getElementById('el-strip');e.hidden=false;e.classList.add('gl-strip');
    e.innerHTML=`<label class="gl-switch ${on?'':'is-off'}"><input type="checkbox" ${on?'checked':'disabled'} ${on?'':'aria-disabled="true"'}> <span>${W.toggle}</span></label>${line?`<p class="gl-switch-line">${line}</p>`:''}`;},{W:plain(W),on,line});
}
async function openCheck(p,W,items,kind){
  // items: [{level:'error'|'warn',text}]
  await p.evaluate(()=>document.getElementById('check-chip').click());
  await p.waitForTimeout(900);
  await p.evaluate(({items,W,kind})=>{
    const ul=document.getElementById('check-list');
    ul.innerHTML=items.map((i,k)=>`<li class="${i.level}" data-issue="${k}"><span>${i.level==='error'?'\u26d4':'\u26a0'}</span><span>${i.text}</span></li>`).join('');
    const chip=document.getElementById('check-chip');
    chip.className='check-chip '+kind;
    chip.innerHTML=`\u26a0 <span>${POD.t('check.issues',{n:POD.num(items.length)})}</span>`;
    const lg=document.getElementById('check-legend');
    lg.insertAdjacentHTML('afterbegin',`<li><i class="lg lg-gloss"></i>${W.legendGloss}</li><li><i class="lg lg-nogloss"></i>${W.legend}</li>`);
    ul.after(lg);
    lg.style.marginTop='10px';
  },{items,W:plain(W),kind});
}
module.exports={pics,inject,esc,TX,SCR,IMG};
if(require.main===module){(async()=>{
  let [id0,lang,out]=process.argv.slice(2);const [id,variant]=id0.split(':');
  const R=await L.build(lang);
  const res=await pics[id](R,lang,variant);
  if(id!=='g01'&&id!=='g03x'){const base=+R.base.replace(/[\u0660-\u0669]/g,d=>d.charCodeAt(0)-0x660).replace(/[^0-9]/g,'');
    await R.p.evaluate((t)=>{document.getElementById('price').textContent=POD.money(t);},base+160);}
  await R.p.waitForTimeout(500);
  await R.p.screenshot(Object.assign({path:out||path.join(SCR,`${id}-${lang}.png`)},res&&res.clip?{clip:res.clip}:{}));
  console.log('errors:',R.errs);
  await R.b.close();
})();}
