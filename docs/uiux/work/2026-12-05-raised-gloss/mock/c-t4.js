const L=require('./c-lib.js');
(async()=>{const R=await L.build('ar');const {p}=R;
await p.evaluate(()=>document.querySelector('.tool[data-flyout="templates"]').click());await p.waitForTimeout(2500);
await p.screenshot({path:'/tmp/claude-0/s/648517087483/scratchpad/gloss/shotsC/t5.png'});
console.log(await p.evaluate(()=>{const f=document.getElementById('flyout-templates');return f.innerHTML.slice(0,1500)}));
await R.b.close();})();
