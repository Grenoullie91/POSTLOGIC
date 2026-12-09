import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
const root=new URL('../public/media/editorial/',import.meta.url);
await mkdir(root,{recursive:true});
for(const [id,color] of [['memory-wall','#c6b3ff'],['agent-permissions','#82e1c4'],['europe-workflow','#facb83']]){
  for(const [kind,width,height] of [['hero',1040,468],['thumb',520,325]]){
    const graphic=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 520 230" preserveAspectRatio="xMidYMid slice"><rect width="520" height="230" fill="#171323"/><path d="M75 143 163 66 273 120 404 61M163 66 223 182 273 120 432 159" stroke="${color}" opacity=".57" fill="none" stroke-width="2"/><g fill="${color}"><circle cx="75" cy="143" r="6"/><circle cx="163" cy="66" r="13"/><circle cx="273" cy="120" r="19"/><circle cx="404" cy="61" r="7"/><circle cx="223" cy="182" r="8"/><circle cx="432" cy="159" r="12"/></g></svg>`;
    await sharp(Buffer.from(graphic)).webp({quality:82}).toFile(new URL(id+'-'+kind+'.webp',root).pathname);
  }
}
