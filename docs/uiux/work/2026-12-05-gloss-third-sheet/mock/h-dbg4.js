const L=require('./h-lib.js');(async()=>{const b=await L.chromium.launch();const p=await L.newPage(b,{lang:'en',w:1366,h:768,dsf:1});await L.openEditor(p,'en');await L.uploadCard(p,'en');
await p.evaluate(()=>document.querySelector('.gloss-chip[data-choice=front]').click());await p.waitForTimeout(800);
console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('#prod-options .field, .panel .field')].filter(f=>/Front gloss/.test(f.textContent)).map(f=>[f.id,f.className,f.outerHTML.slice(0,300)]))));await b.close();})();
