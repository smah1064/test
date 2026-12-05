// Shared helpers for designer A (pictures 1-6). Run with NODE_PATH=/opt/node-tools/node_modules.
const {chromium}=require('playwright');
const path=require('path');
const DIR='/home/user/test/docs/uiux/work/2026-12-05-raised-gloss/mock';const VW=+(process.env.VW||360),VH=+(process.env.VH||780);
const BASE='http://localhost:4493';
const T={
  ar:{name:'منة حسن',title:'مصممة جرافيك',phone:'0100 000 0000'},
  en:{name:'Menna Hassan',title:'Graphic designer',phone:'0100 000 0000'},
};
async function open(lang){
  const b=await chromium.launch();
  const c=await b.newContext({viewport:{width:VW,height:VH},deviceScaleFactor:VW<500?2:1,hasTouch:VW<500,isMobile:VW<500,bypassCSP:true});
  const p=await c.newPage();
  const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push(String(e)));
  await p.addInitScript(l=>{try{localStorage.setItem('lang',l);localStorage.setItem('pod-lang',l)}catch(e){}},lang);
  await p.goto(`${BASE}/editor.html?product=bizcards&lang=${lang}`,{waitUntil:'networkidle'});
  await p.waitForTimeout(1500);
  return {b,c,p,errs};
}
async function snapshot(p){return p.evaluate(()=>{__editor.canvas.getObjects().forEach((o,i)=>{if(!o.__id)o.__id=Math.random().toString(36).slice(2)});return __editor.canvas.getObjects().map(o=>o.__id)});}
async function tagNew(p,before,tag,o){
  return p.evaluate(({before,tag,o})=>{const c=__editor.canvas;const ob=c.getObjects().find(x=>!x.__id||!before.includes(x.__id));ob.__id=tag;
    if(o){ob.set(o.set||{});if(o.w)ob.scaleToWidth(o.w);ob.set({left:o.left,top:o.top,originX:'left',originY:'top'});if(o.right!=null){ob.set({left:o.right-ob.getScaledWidth()});}ob.setCoords();}
    c.setActiveObject(ob);c.requestRenderAll();return ob.type;},{before,tag,o});
}
async function addText(p,presetIdx,tag,o){
  const before=await snapshot(p);
  if(!(await p.locator('#flyout-text').isVisible())){await p.evaluate(()=>document.querySelector('.tool[data-flyout="text"]').click());await p.waitForTimeout(1000);
    const n=await p.evaluate(()=>__editor.canvas.getObjects().length);if(n===before.length&&await p.locator('#text-presets button').count()){await p.locator('#text-presets button').nth(presetIdx).click();await p.waitForTimeout(1000);}}
  else {await p.locator('#text-presets button').nth(presetIdx).click();await p.waitForTimeout(1000);}
  return tagNew(p,before,tag,o);
}
async function addFile(p,file,tag,o){
  await p.evaluate(()=>{document.querySelectorAll('.flyout .fly-close').forEach(e=>e.click());__editor.canvas.discardActiveObject();__editor.canvas.requestRenderAll();});await p.waitForTimeout(500);
  const before=await snapshot(p);
  await p.evaluate(()=>document.querySelector('.tool[data-flyout="upload"]').click());await p.waitForTimeout(500);
  await p.setInputFiles('#file-input',path.join(DIR,file));await p.waitForTimeout(2200);
  return tagNew(p,before,tag,o);
}
module.exports={open,addText,addFile,T,DIR};

// Builds the sample card (Menna Hassan) through the real editor. lang: 'ar' | 'en'
async function build(lang,opts={}){
  const R=await open(lang);const {p}=R;const tx=T[lang];
  const ar=lang==='ar';
  const right=394;
  const place=(o)=>ar?Object.assign({},o,{right}):o;
  await addText(p,0,'name',{set:{text:tx.name,fontSize:ar?36:26,textAlign:ar?'right':'left'},left:ar?210:206,top:254,right:ar?right:null});
  await addText(p,1,'title',{set:{text:tx.title+'\u200b',fontSize:18,textAlign:ar?'right':'left'},left:ar?210:206,top:304,right:ar?right:null});
  await addText(p,2,'phone',{set:{text:tx.phone,fontSize:17,direction:'ltr',textAlign:ar?'right':'left'},left:ar?210:206,top:388,right:ar?right:null});
  // keep every line inside the right limit (394): shrink the font until it fits (EN name is longer than AR)
  await p.evaluate(()=>{const c=__editor.canvas;c.getObjects().forEach(o=>{if(o.type==='i-text'){let g=0;while(o.left+o.getScaledWidth()>394.5&&g++<30){o.set({fontSize:o.fontSize-1});o.setCoords();}}});c.requestRenderAll();});
  await addFile(p,'logo.png','logo',{w:84,left:100,top:250});
  await addFile(p,'photo.jpg','photo',{w:66,left:100,top:344});
  // back side: round MH logo centred, the name under it (same for both designers)
  await p.evaluate(()=>{document.querySelectorAll('.flyout .fly-close').forEach(e=>e.click());__editor.canvas.discardActiveObject();});
  await p.evaluate(()=>[...document.querySelectorAll('#side-tabs button')][1].click());await p.waitForTimeout(1500);
  await addFile(p,'logo.png','blogo',{w:84,left:203,top:236});
  await p.evaluate(()=>{document.querySelectorAll('.flyout .fly-close').forEach(e=>e.click());__editor.canvas.discardActiveObject();});await p.waitForTimeout(400);
  await addText(p,0,'bname',{set:{text:tx.name,fontSize:ar?30:24,textAlign:'center'},left:203,top:336});
  await p.evaluate(()=>{const c=__editor.canvas;const o=c.getObjects().find(x=>x.__id==='bname');o.placeholder=null;o.set({fill:'#1a1d24',left:250-o.getScaledWidth()/2});o.setCoords();c.discardActiveObject();c.requestRenderAll();document.querySelectorAll('.flyout .fly-close').forEach(e=>e.click());});
  await p.waitForTimeout(500);
  await p.evaluate(()=>[...document.querySelectorAll('#side-tabs button')][0].click());await p.waitForTimeout(1500);
  await p.evaluate(({tx})=>{const c=__editor.canvas;c.getObjects().forEach(o=>{o.__id=null;
    if(o.type==='i-text'){const t=o.text||'';o.__id=t.includes(tx.name)?'name':t.includes(tx.phone)?'phone':'title';}
    else if(o.type==='image'){o.__id=Math.abs(o.getScaledWidth()-84)<Math.abs(o.getScaledWidth()-70)?'logo':'photo';}});},{tx});
  await p.evaluate(()=>{
    const c=__editor.canvas;
    c.getObjects().forEach(o=>{ if(o.placeholder) o.placeholder=null; if(o.type==='i-text'){o.fill='#1a1d24';} });
    document.querySelectorAll('.flyout .fly-close').forEach(e=>e.click());
    c.discardActiveObject();c.requestRenderAll();
  });
  await p.waitForTimeout(600);
  R.base=await p.evaluate(()=>document.getElementById('price').textContent.trim());
  return R;
}
module.exports.build=build;

// ---- designer C: the sample card on the matte black paper (way 1: black printed on white card) ----
const BLACK={id:'black',name:{en:'Matte black',ar:'أسود مطفي'},hex:'#1a1a1a'};
async function addBlackSwatch(p,choose){
  await p.evaluate(async({BLACK,choose})=>{
    const E=__editor;if(!E.st.product.colors.find(c=>c.id==='black'))E.st.product.colors.push(BLACK);
    if(choose){const first=document.querySelectorAll('#swatches .swatch')[2];first.click();await new Promise(r=>setTimeout(r,300));
      document.querySelector('#swatches .swatch[data-color="black"]').click();await new Promise(r=>setTimeout(r,1800));}
    else{document.querySelector('#swatches .swatch').dispatchEvent(new Event('x'));}
  },{BLACK,choose});
}
async function buildBlack(lang){
  const R=await open(lang);const {p}=R;const tx=T[lang];const ar=lang==='ar';const right=394;
  await addBlackSwatch(p,true);
  const LIGHT='#f4f5f7',SOFT='#d4d8e0';
  await addText(p,0,'name',{set:{text:tx.name,fontSize:ar?36:26,textAlign:ar?'right':'left'},left:ar?210:222,top:254,right:ar?right:null});
  await addText(p,1,'title',{set:{text:tx.title+'​',fontSize:18,textAlign:ar?'right':'left'},left:ar?210:222,top:304,right:ar?right:null});
  await addText(p,2,'phone',{set:{text:tx.phone,fontSize:17,direction:'ltr',textAlign:ar?'right':'left'},left:ar?210:222,top:388,right:ar?right:null});
  await p.evaluate(()=>{const c=__editor.canvas;c.getObjects().forEach(o=>{if(o.type==='i-text'){let g=0;while(o.left+o.getScaledWidth()>394.5&&g++<30){o.set({fontSize:o.fontSize-1});o.setCoords();}}});c.requestRenderAll();});
  await addFile(p,'logo-light.png','logo',{w:84,left:100,top:250});
  await addFile(p,'photo.jpg','photo',{w:66,left:100,top:344});
  await p.evaluate(()=>{document.querySelectorAll('.flyout .fly-close').forEach(e=>e.click());__editor.canvas.discardActiveObject();});
  await p.evaluate(()=>[...document.querySelectorAll('#side-tabs button')][1].click());await p.waitForTimeout(1500);
  await addFile(p,'logo-light.png','blogo',{w:84,left:203,top:236});
  await p.evaluate(()=>{document.querySelectorAll('.flyout .fly-close').forEach(e=>e.click());__editor.canvas.discardActiveObject();});await p.waitForTimeout(400);
  await addText(p,0,'bname',{set:{text:tx.name,fontSize:ar?30:24,textAlign:'center'},left:203,top:336});
  await p.evaluate(({LIGHT})=>{const c=__editor.canvas;const o=c.getObjects().find(x=>x.__id==='bname');o.placeholder=null;o.set({fill:LIGHT,left:250-o.getScaledWidth()/2});o.setCoords();c.discardActiveObject();c.requestRenderAll();document.querySelectorAll('.flyout .fly-close').forEach(e=>e.click());},{LIGHT});
  await p.waitForTimeout(500);
  await p.evaluate(()=>[...document.querySelectorAll('#side-tabs button')][0].click());await p.waitForTimeout(1500);
  await p.evaluate(({tx,LIGHT,SOFT})=>{const c=__editor.canvas;c.getObjects().forEach(o=>{o.__id=null;
    if(o.type==='i-text'){const t=o.text||'';o.__id=t.includes(tx.name)?'name':t.includes(tx.phone)?'phone':'title';}
    else if(o.type==='image'){o.__id=Math.abs(o.getScaledWidth()-84)<Math.abs(o.getScaledWidth()-70)?'logo':'photo';}
    if(o.placeholder)o.placeholder=null;
    if(o.type==='i-text'){o.fill=o.__id==='name'?LIGHT:SOFT;}});
    document.querySelectorAll('.flyout .fly-close').forEach(e=>e.click());c.discardActiveObject();c.requestRenderAll();},{tx,LIGHT,SOFT});
  await p.waitForTimeout(600);
  R.base=await p.evaluate(()=>document.getElementById('price').textContent.trim());
  return R;
}
module.exports.buildBlack=buildBlack;module.exports.addBlackSwatch=addBlackSwatch;
