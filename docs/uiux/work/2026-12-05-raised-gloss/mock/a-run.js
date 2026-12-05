// Renders every picture of sheet 1 (pictures 1-6) in both languages and writes the .webp files to ../img.
// Usage: NODE_PATH=/opt/node-tools/node_modules node a-run.js [filter]
const {spawn,execFileSync}=require('child_process');const path=require('path');const fs=require('fs');
const SCR='/tmp/claude-0/s/648517087483/scratchpad/gloss/shots';const IMG=path.join(__dirname,'..','img');
const names={g00:'g00-today','g02c:1':'g02c-1-print','g02c:2':'g02c-2-gloss-empty',g01:'g01-option-off',g02:'g02-option-on','g02:paper':'g02b-option-on-paper',g03:'g03-gloss-layer',g04:'g04-stop','g04:list':'g04b-stop-list',g05:'g05-warn','g05:canvas':'g05b-warn-canvas','g06:photo':'g06a-photo','g06:logo':'g06b-logo'};
const jobs=[];
for(const k of Object.keys(names))for(const l of ['ar','en'])jobs.push({k,l,out:`${names[k]}-${l}-360`});
jobs.push({k:'g03x',l:'ar',out:'g03x-tint-on-black'});
const filter=process.argv[2];
const todo=jobs.filter(j=>!filter||j.out.includes(filter));
let i=0,running=0,fail=0;
function next(){
  while(running<3&&i<todo.length){
    const j=todo[i++];running++;
    const png=path.join(SCR,j.out+'.png');
    const c=spawn('node',[path.join(__dirname,'a-pictures.js'),j.k,j.l,png],{env:process.env,stdio:['ignore','pipe','pipe']});
    let log='';c.stdout.on('data',d=>log+=d);c.stderr.on('data',d=>log+=d);
    c.on('close',code=>{running--;
      try{
        if(code!==0)throw new Error('exit '+code+' '+log.slice(-300));
        const mm=log.match(/meter: (\{.*\})/);if(mm&&mm[1]!=='{}')console.log('METER',j.out,mm[1]);
        if(!/errors: \[\]/.test(log))console.log('CONSOLE ERRORS in',j.out,log.trim());
        const webp=path.join(IMG,j.out+'.webp');
        execFileSync('python3',['-c',`from PIL import Image;im=Image.open('${png}').convert('RGB');import os
for q in (85,80,75,70,65):
    im.save('${webp}','WEBP',quality=q,method=6)
    if os.path.getsize('${webp}')<350000:break
print('${j.out}',os.path.getsize('${webp}'),q)`],{stdio:'inherit'});
      }catch(e){fail++;console.log('FAIL',j.out,e.message);}
      if(i<todo.length)next();else if(running===0)console.log('done, failures:',fail);
    });
  }
}
next();
