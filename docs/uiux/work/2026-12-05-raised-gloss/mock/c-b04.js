// b04a: the 3D preview on the black card (real preview window, shine drawn over the real 3D card). b04b: the proof page.
// Usage: NODE_PATH=/opt/node-tools/node_modules node c-b04.js <a|b> <lang> <out.png>
const L=require('./c-lib.js');const TX=require('./c-text.js');const path=require('path');const fs=require('fs');
const DIR=__dirname;
const sharp=require('/home/user/test/node_modules/sharp');
async function quadOf(page,dsf){
  const buf=await page.screenshot({type:'png'});
  const {data,info}=await sharp(buf).raw().toBuffer({resolveWithObject:true});
  let tl=[1e9,null],tr=[-1e9,null],br=[-1e9,null],bl=[1e9,null],n=0;
  for(let y=Math.round(200*dsf);y<info.height-120*dsf;y++)for(let x=0;x<info.width;x++){const i=(y*info.width+x)*info.channels;const r=data[i],g=data[i+1],b=data[i+2];
    if(r<85&&g<85&&b<90){n++;const s=x+y,d=x-y;if(s<tl[0])tl=[s,[x,y]];if(d>tr[0])tr=[d,[x,y]];if(s>br[0])br=[s,[x,y]];if(d<bl[0])bl=[d,[x,y]];}}
  return {q:[tl[1],tr[1],br[1],bl[1]].map(p=>[p[0]/dsf,p[1]/dsf]),n};
}
const L_BASE='http://localhost:4493';const lang=process.argv[3],which=process.argv[2],out=process.argv[4];
(async()=>{
  const R=await L.buildBlack(lang);const {p}=R;const W=TX[lang];
  await p.addStyleTag({path:path.join(DIR,'gloss-B.css')});await p.addStyleTag({path:path.join(DIR,'gloss-C.css')});
  await p.addScriptTag({path:path.join(DIR,'c-b-inpage.js')});
  await p.addScriptTag({path:path.join(DIR,'c-b-inpage.js')}).catch(()=>{});
  await p.evaluate(()=>{const c=__editor.canvas;const g=(i)=>c.getObjects().find(o=>o.__id===i);window.__card={name:g('name'),logo:g('logo')};
    const ph=g('phone');c.discardActiveObject();c.requestRenderAll();__editor.st.issueObjs=new Set();});
  if(which==='a'){
    await p.evaluate(()=>[...document.querySelectorAll('button')].filter(x=>x.offsetParent&&/معاينة حية|Live preview/.test(x.textContent))[0].click());
    await p.waitForTimeout(3000);
    await p.evaluate(()=>{const tabs=document.querySelector('.pv-tabs');const b=document.createElement('button');b.className='side-tab';b.dataset.pvTab='gloss';b.textContent=G.t('pvTab');tabs.appendChild(b);});
    await p.click('[data-pv-tab="3d"]');await p.waitForTimeout(2500);
    await p.evaluate(()=>{const s=document.getElementById('pv-spin');if(s&&s.checked)s.click();});await p.waitForTimeout(700);
    await p.evaluate((t)=>{const h=document.getElementById('pv-hint');h.textContent=t;h.classList.add('gloss-pv-note');},W.blackPv);
    await p.waitForTimeout(400);
    const mask=await p.evaluate(()=>G.glossMask(['name','logo'],4));
    const {q,n}=await quadOf(p,2);console.log('quad',JSON.stringify(q),n);
    await p.screenshot({path:out.replace('.png','-raw.png')});
    await p.evaluate(({q,mask,lang})=>{G.cardLayer({quad:q,mask,mode:'sheen',W:360,H:220,bands:[{c:lang==='ar'?.74:.56,w:.10},{c:.20,w:.10}]});},{q,mask,lang});
    await p.waitForTimeout(300);
    await p.screenshot({path:out});
  }

  if(which==='b'){
    const V={};
    const views=async()=>p.evaluate(async()=>{
      const k=1.5,E=window.__editor,c=E.canvas,Rr=E.rects(E.st.side),bl=Rr.bleed,Tr=Rr.trim;
      E.st.issueObjs=new Set();c.discardActiveObject();
      const objs=c.getObjects();const clips=objs.map(o=>o.clipPath);objs.forEach(o=>{o.clipPath=null;o.dirty=true;});
      const bgI=c.backgroundImage,ovI=c.overlayImage,vt=c.viewportTransform.slice();c.backgroundImage=null;c.overlayImage=null;c.setViewportTransform([1,0,0,1,0,0]);E.st.exporting=true;
      const art0=c.toCanvasElement(k,{left:bl.x,top:bl.y,width:bl.w,height:bl.h});
      c.backgroundImage=bgI;c.overlayImage=ovI;c.setViewportTransform(vt);E.st.exporting=false;
      objs.forEach((o,i)=>{o.clipPath=clips[i];o.dirty=true;});
      const W=art0.width,H=art0.height,ox=(Tr.x-bl.x)*k,oy=(Tr.y-bl.y)*k;
      // the locked black Background layer of way 1: black into the bleed, behind the print
      const art=document.createElement('canvas');art.width=W;art.height=H;const ax=art.getContext('2d');ax.fillStyle='#1a1a1a';ax.fillRect(0,0,W,H);ax.drawImage(art0,0,0);
      const mk=await new Promise(res=>{const im=new Image();im.onload=()=>res(im);im.src=G.glossMask(['name','logo'],k);});
      const mkc=()=>{const c2=document.createElement('canvas');c2.width=W;c2.height=H;return c2;};
      const hatch=(ctx)=>{const t=mkc(),x=t.getContext('2d');x.drawImage(mk,ox,oy);x.globalCompositeOperation='source-in';x.fillStyle='rgba(176,124,240,.35)';x.fillRect(0,0,W,H);x.strokeStyle='#b07cf0';x.lineWidth=3.6;for(let d=-H;d<W+H;d+=13){x.beginPath();x.moveTo(d,H);x.lineTo(d+H,0);x.stroke();}ctx.drawImage(t,0,0);};
      const ring=(ctx,col,r)=>{const t=mkc(),x=t.getContext('2d');for(let a=0;a<16;a++)x.drawImage(mk,ox+Math.cos(a/16*6.283)*r,oy+Math.sin(a/16*6.283)*r);x.globalCompositeOperation='source-in';x.fillStyle=col;x.fillRect(0,0,W,H);x.globalCompositeOperation='destination-out';x.drawImage(mk,ox,oy);ctx.drawImage(t,0,0);};
      const only=mkc(),o2=only.getContext('2d');o2.fillStyle='#fff';o2.fillRect(0,0,W,H);
      {const t=mkc(),x=t.getContext('2d');x.drawImage(mk,ox,oy);x.globalCompositeOperation='source-in';x.fillStyle='#6b2fb3';x.fillRect(0,0,W,H);o2.drawImage(t,0,0);}
      const over=mkc(),vx=over.getContext('2d');vx.drawImage(art,0,0);ring(vx,'#fff',6);ring(vx,'#b07cf0',3.6);hatch(vx);
      const mu=document.createElement('canvas');mu.width=640;mu.height=440;const m=mu.getContext('2d');
      m.fillStyle='#e8eaee';m.fillRect(0,0,640,440);const cw=440,ch=cw*Tr.h/Tr.w;
      m.save();m.shadowColor='rgba(0,0,0,.28)';m.shadowBlur=24;m.shadowOffsetY=10;m.fillStyle='#1a1a1a';m.fillRect(100,110,cw,ch);m.restore();
      m.drawImage(art,ox,oy,Tr.w*k,Tr.h*k,100,110,cw,ch);
      return {art:art.toDataURL('image/png'),only:only.toDataURL('image/png'),over:over.toDataURL('image/png'),mock:mu.toDataURL('image/jpeg',.9),W,H};
    });
    V.front=await views();
    await p.evaluate(()=>[...document.querySelectorAll('#side-tabs button')][1].click());await p.waitForTimeout(1200);
    await p.evaluate(()=>{const c=__editor.canvas;c.getObjects().forEach(o=>{if(o.type==='image')o.__id='logo';if(o.type==='i-text'){o.__id='name';o.placeholder=null;}});window.__card={name:c.getObjects().find(o=>o.__id==='name'),logo:c.getObjects().find(o=>o.__id==='logo')};});
    V.back=await views();
    await R.c.close();
    const b=await require('playwright').chromium.launch();
    const ctx=await b.newContext({bypassCSP:true,viewport:{width:360,height:780},deviceScaleFactor:2,hasTouch:true,isMobile:true});
    await ctx.addInitScript(l=>{try{localStorage.setItem('lang',l);localStorage.setItem('pod-lang',l)}catch(e){}},lang);
    const page=await ctx.newPage();const errs=[];page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});page.on('pageerror',e=>errs.push(String(e)));
    const side=(id,nm,v)=>({id,name:nm,previewUrl:v.mock,artworkUrl:v.art,bleedIn:0.08,widthIn:3.543,heightIn:2.165,safeIn:0.12});
    const proof={proofHash:'h1',version:1,process:'paper',copies:100,product:{name:{ar:'كروت شخصية',en:'Business cards'},colorLabel:{ar:'الورق',en:'Paper'}},color:{name:{ar:'أسود مطفي',en:'Matte black'}},size:{},sides:[side('front',{ar:'الوش الأمامي',en:'Front'},V.front),side('back',{ar:'الوش الخلفي',en:'Back'},V.back)],preflight:{status:'pass',checks:[]}};
    await page.route('**/api/proofs/**',r=>r.fulfill({contentType:'application/json',body:JSON.stringify({proof,order:{number:1042},item:{position:1,productName:proof.product.name},status:'awaiting_approval'})}));
    await page.goto(L_BASE+'/proof.html?t=tok1',{waitUntil:'networkidle'});await page.waitForSelector('.proof-side');await page.waitForTimeout(800);
    await page.addStyleTag({path:path.join(DIR,'gloss-B.css')});await page.addStyleTag({path:path.join(DIR,'gloss-C.css')});
    await page.evaluate(({V,W,lang})=>{
      const sides=[V.front,V.back];
      document.querySelectorAll('.proof-side').forEach((fs,i)=>{const v=sides[i];
        const pic=(cap,src,dark)=>`<div class="proof-pic"><span class="proof-cap">${cap}</span><div class="proof-art-box gloss-art ${dark?'is-dark':''}"><img src="${src}" alt="${cap}"></div></div>`;
        const g=document.createElement('div');g.className='gloss-proof';
        g.innerHTML=`<h4>${W.glossProof}</h4><div class="proof-pics">${pic(W.viewArt,v.art,true)}${pic(W.viewOnly,v.only,false)}${pic(W.viewOver,v.over,true)}</div>`;
        fs.querySelector('figcaption').before(g);});
      const dl=document.querySelector('.proof-spec');[[W.glName,W.glBoth],[W.lamName,W.lamMatte]].forEach(([k,v])=>dl.insertAdjacentHTML('beforeend',`<div><dt>${k}</dt><dd>${v}</dd></div>`));
      const first=document.querySelector('.approve-check');
      const edge=document.createElement('p');edge.className='muted small';edge.style.cssText='color:var(--ink-2);margin:0 0 10px';edge.textContent=W.blackEdge;
      const box=document.createElement('div');box.className='approve-box';first.before(box);box.before(edge);box.appendChild(first);
      const second=document.createElement('label');second.className='approve-check';second.htmlFor='ok2';
      second.innerHTML=`<input type="checkbox" id="ok2"><span>${W.ok2}</span>`;box.appendChild(second);
      document.querySelectorAll('.proof-side').forEach((fs)=>{const nm=fs.querySelector('figcaption strong').textContent;fs.insertAdjacentHTML('afterbegin',`<p class="side-name">${nm}</p>`);});
      first.querySelector('input').checked=true;second.querySelector('input').checked=true;
      const fe=document.getElementById('form-err');if(fe)box.after(fe);
      window.scrollTo(0,0);
    },{V,W:{glossProof:W.glossProof,viewArt:W.viewArt,viewOnly:W.viewOnly,viewOver:W.viewOver,blackEdge:W.blackEdge,ok2:W.ok2,glName:W.name,glBoth:W.both,lamName:lang==='ar'?'السلوفان':'Lamination',lamMatte:lang==='ar'?'مط (داخل في السعر)':'Matte (included)'},lang});
    await page.waitForTimeout(500);
    console.log(JSON.stringify(await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,h:document.documentElement.scrollHeight}))),JSON.stringify(errs));
    await page.screenshot({path:out,fullPage:true});
    const R2=await page.evaluate(()=>{const top=(e)=>e.getBoundingClientRect().top+scrollY,bot=(e)=>e.getBoundingClientRect().bottom+scrollY;
      const sides=[...document.querySelectorAll('.proof-side')];const h1=document.querySelector('h1');const box=document.querySelector('.approve-box');
      return {h1:top(h1),s0:top(sides[0]),e0:bot(sides[0].querySelector('.gloss-proof')),s1:top(sides[1]),e1:bot(sides[1].querySelector('.gloss-proof')),f1:bot(sides[1]),dec:top(document.querySelector('.approve-box').previousElementSibling||box),box:top(box),btnEnd:bot(document.querySelector('.btn-ok')?.parentElement||box),total:document.documentElement.scrollHeight};});
    console.log('R2',JSON.stringify(R2));
    const crops={'1-summary':[R2.h1-12,R2.s0-8],'2-front':[R2.s0-4,R2.e0+4],'3-back':[R2.s1-4,R2.e1+4],'4-decision':[R2.f1+8,Math.min(R2.total,R2.btnEnd+16)]};
    const IMGD=path.join(DIR,'..','img');
    for(const k in crops){let [y0,y1]=crops[k];y0=Math.max(0,Math.round(y0));y1=Math.round(y1);const hh=Math.min(780,y1-y0);
      const f=path.join(IMGD,`b04b-${k}-${lang}-360.webp`);
      const buf=await page.screenshot({fullPage:true,clip:{x:0,y:y0,width:360,height:y1-y0}});
      await sharp(buf).webp({quality:85}).toFile(f);console.log('crop',k,y1-y0,fs.statSync(f).size);}
    await b.close();await R.b.close();return;
  }
  await R.b.close();
})();
