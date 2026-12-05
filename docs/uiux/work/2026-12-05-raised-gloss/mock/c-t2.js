const L=require('./c-lib.js');
(async()=>{const R=await L.buildBlack('ar');const {p}=R;
console.log(await p.evaluate(()=>document.querySelector('#layers').outerHTML.slice(0,1800)));
await p.evaluate(()=>document.querySelector('#ed-prod').click());await p.waitForTimeout(700);
await p.evaluate(()=>{const s=document.querySelector('.panel-scroll');s.scrollTop=s.scrollHeight;});await p.waitForTimeout(300);
await p.screenshot({path:'/tmp/claude-0/s/648517087483/scratchpad/gloss/shotsC/t3.png'});
await R.b.close();})();
