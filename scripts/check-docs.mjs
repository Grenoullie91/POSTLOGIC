import {access,readdir,readFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';

const docs=await readdir('docs');
const root=await readdir('.');
const files=[...root.filter(name=>name.endsWith('.md')),...docs.filter(name=>name.endsWith('.md')).map(name=>'docs/'+name),'proposals/README.md'];
let checks=0;
for(const file of files){
  const source=await readFile(file,'utf8');
  const targets=source.matchAll(/\]\(([^ )]+)\)|\bsrc="([^"]+)"/g);
  for(const match of targets){
    const [target,anchor]=(match[1]??match[2]).split('#');
    if(/^https:\/\//.test(target)||target.startsWith('http://127.0.0.1:'))continue;
    if(!target&&!anchor)continue;
    const dest=target?resolve(dirname(file),target):resolve(file);
    try {
      await access(dest);
      if(anchor&&dest.endsWith('.md')){
        const heads=(await readFile(dest,'utf8')).split('\n').filter(line=>line.startsWith('#')).map(
          line=>line.replace(/^#+ /,'').toLowerCase().replace(/[^\p{L}\p{N} -]/gu,'').replaceAll(' ','-'));
        if(!heads.includes(anchor))throw new Error('missing anchor');
      }
    } catch {throw new Error('Broken documentation link in '+file+': '+target+(anchor?'#'+anchor:''));}
    checks++;
  }
}
console.log(checks+' local documentation links checked.');
