const L=require('./c-lib.js');
(async()=>{const R=await L.buildBlack('ar');const {p}=R;
await p.evaluate(()=>document.querySelector('#ed-prod').click());await p.waitForTimeout(700);
console.log(await p.evaluate(()=>{const sc=document.querySelector('.panel-scroll');const pn=document.querySelector('.panel');const lab=document.getElementById('color-label');
return JSON.stringify({sh:sc.scrollHeight,ch:sc.clientHeight,st:sc.scrollTop,labTop:lab.getBoundingClientRect().top,scTop:sc.getBoundingClientRect().top,panelH:pn.getBoundingClientRect().height,panelTop:pn.getBoundingClientRect().top,ov:getComputedStyle(sc).overflowY})}));
await R.b.close();})();
