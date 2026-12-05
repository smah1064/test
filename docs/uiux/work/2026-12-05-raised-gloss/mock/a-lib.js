// Shared helpers for designer A (pictures 1-6). Run with NODE_PATH=/opt/node-tools/node_modules.
const {chromium}=require('playwright');
const path=require('path');
const DIR=__dirname;
const BASE='http://localhost:4491';
const T={
  ar:{name:'منة حسن',title:'مصممة جرافيك',phone:'0100 000 0000'},
  en:{name:'Menna Hassan',title:'Graphic designer',phone:'0100 000 0000'},
};
async function open(lang){
  const b=await chromium.launch();
  const c=await b.newContext({viewport:{width:360,height:780},deviceScaleFactor:2,hasTouch:true,isMobile:true});
  const p=await c.newPage();
  const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push(String(e)));
  await p.addInitScript(l=>{try{localStorage.setItem('lang',l)}catch(e){}},lang);
  await p.goto(`${BASE}/editor.html?product=bizcards&lang=${lang}`,{waitUntil:'networkidle'});
  await p.waitForTimeout(1500);
  return {b,c,p,errs};
}
async function snapshot(p){return p.evaluate(()=>{__editor.canvas.getObjects().forEach((o,i)=>{if(!o.__id)o.__id=Math.random().toString(36).slice(2)});return __editor.canvas.getObjects().map(o=>o.__id)});}
async function tagNew(p,before,tag,o){
  return p.evaluate(({before,tag,o})=>{const c=__editor.canvas;const ob=c.getObjects().find(x=>!x.__id||!before.includes(x.__id));ob.__id=tag;
    if(o){ob.set(o.set||{});if(o.w)ob.scaleToWidth(o.w);ob.set({left:o.left,top:o.top,originX:'left',originY:'top'});ob.setCoords();}
    c.setActiveObject(ob);c.requestRenderAll();return ob.type;},{before,tag,o});
}
async function addText(p,presetIdx,tag,o){
  const before=await snapshot(p);
  if(!(await p.locator('#flyout-text').isVisible())){await p.evaluate(()=>document.querySelector('.tool[data-flyout="text"]').click());await p.waitForTimeout(1000);}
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
