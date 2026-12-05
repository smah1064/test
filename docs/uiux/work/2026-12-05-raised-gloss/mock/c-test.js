const L=require('./c-lib.js');
(async()=>{const lang=process.argv[2]||'ar';const R=await L.buildBlack(lang);const {p}=R;
console.log(R.base,R.errs);
await p.screenshot({path:'/tmp/claude-0/s/648517087483/scratchpad/gloss/shotsC/t1.png'});
await p.evaluate(()=>document.querySelector('#ed-prod').click());await p.waitForTimeout(700);
await p.screenshot({path:'/tmp/claude-0/s/648517087483/scratchpad/gloss/shotsC/t2.png'});
await R.b.close();})();
