import {articleAnalysis} from './analysis.mjs';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {formats,evidenceKinds} from './editorial.mjs';

export function toArticle(draft,analysis) {
  const b=draft.body;
  const sections=b.sections.map(s=>({heading:s.heading,level:s.kind,refs:s.refs,paragraphs:s.text.split(/\n\s*\n/)}));
  const sources=Object.fromEntries(analysis.files.map(f=>[f.id,{name:f.path,url:f.url,publisher:analysis.repository,type:evidenceKinds[f.kind]??'LICENSE RECORD',year:analysis.verified.slice(0,10)}]));
  const words=sections.flatMap(s=>s.paragraphs).join(' ').split(/\s+/).length;
  return {generation:b.promptVersion==='repo-writer-2026-12-07.1'||b.promptVersion?.startsWith('repo-writer-')?'AI-generated':'AI-assisted',slug:draft.slug,title:b.title,summary:b.teaser,tags:b.tags,kind:formats[b.format],edition:b.edition,sections,sources,words,
    radar:{...analysis,files:analysis.files.map(({text,...f})=>f)},art:'wafer',hash:draft.hash,bilingual:draft.protocol?.bilingual,checked:draft.protocol?.at?.slice(0,10)??analysis.verified.slice(0,10),
    publishedAt:draft.published,published:draft.published?.slice(0,10),updated:draft.updated.slice(0,10),minutes:Math.ceil(words/210)};
}
export function radarSites(store,accept=()=>true) {
  const convert=draft=>{
    const analysis=articleAnalysis(store,draft);
    return analysis?toArticle(draft,analysis):null;
  };
  const visible=[];
  const fallback=new Set();
  for(const draft of store.published()){
    const article=convert(draft);
    if(article&&accept(article))visible.push(article);
    else fallback.add(draft.slug);
  }
  if(fallback.size)for(const draft of store.previousPublications()){
    if(!fallback.has(draft.slug))continue;
    const article=convert(draft);
    if(article&&accept(article)){visible.push(article);fallback.delete(draft.slug);}
  }
  return visible;
}
const assets=new Map();
export async function radarImage(article,thumb){
  const key=article.hash+String(thumb);
  if(assets.has(key)) return assets.get(key);
  const bytes=createHash('sha256').update(article.hash).digest(),w=thumb?520:1040,h=thumb?325:468;
  const lines=Array.from({length:25},(_,i)=>{
    const y=25+(i*19+bytes[i])%(h-50), bend=w*.36+bytes[(i+7)%32]*w/800;
    return `<path d="M 0,${y} H ${Math.round(bend-40)} L ${Math.round(bend)},${y+40} H ${w}" stroke="${i%7===0?'#99e3ca':'#7f69a8'}" opacity="${(i%4+1)/12}"/>`;
  }).join('');
  const circles=Array.from({length:9},(_,i)=>{
    const x=Math.floor(w*(.15+bytes[i]/360)),y=Math.floor(h*(.16+bytes[13+i]/370));
    return `<circle cx="${x}" cy="${y}" r="${3+bytes[i]%5}" fill="${i%2?'#b6a2ff':'#8cddc4'}" opacity=".8"/>`;
  }).join('');
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><radialGradient id="a"><stop stop-color="#302446"/><stop offset="1" stop-color="#131019"/></radialGradient></defs><rect width="${w}" height="${h}" fill="url(#a)"/>${lines}${circles}</svg>`;
  if(assets.size>=64) assets.delete(assets.keys().next().value);
  const image=await sharp(Buffer.from(svg)).webp({quality:79}).toBuffer();
  assets.set(key,image);
  return image;
}
