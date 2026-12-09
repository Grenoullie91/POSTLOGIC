import {createHash,sign,verify,randomUUID} from 'node:crypto';
import {readFileSync,writeFileSync,renameSync,unlinkSync,linkSync,mkdirSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {articles} from '../../content/articles.mjs';
import {sources,topics} from '../../content/catalog.mjs';
import {figures} from '../../content/figures.mjs';
import {journalEvidence} from '../../content/journal-review-evidence.mjs';
import {journalRevisions,journalVideoUpdates} from '../../content/journal-revisions.mjs';
import {sectionSources} from '../evidence-lens.mjs';
import {journalVectorArt,vectorCaption} from '../../content/journal-vector-art.mjs';
import {clarifyCoverRevision} from '../../content/journal-vector-revisions.mjs';

export const journalRules='journal-review-1';
const validSlug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const validHash=/^[a-f0-9]{64}$/;
export const stable=(value)=>{
  if(value===null||typeof value!=='object')return value;
  if(Array.isArray(value))return value.map(stable);
  return Object.fromEntries(Object.keys(value).sort().filter(k=>value[k]!==undefined).map(k=>[k,stable(value[k])]));
};
export const digest=value=>createHash('sha256').update(Buffer.isBuffer(value)?value:JSON.stringify(stable(value))).digest('hex');
const assetsRoot=new URL('../../public/media/editorial/',import.meta.url);
const assetsFor=(slug,root)=>Object.fromEntries(['hero','thumb'].map(type=>[type,digest(readFileSync(new URL(slug+'-'+type+'.webp',root)))]));
const vectorDigest=(slug,root)=>digest(readFileSync(new URL('vector/'+slug+'.svg',root)));
const artworkFor=(slug,root)=>({format:'svg',digest:vectorDigest(slug,root),alt:journalVectorArt[slug].alt,caption:vectorCaption});

export function makeJournalBundle(article,{root=assetsRoot,evidence=journalEvidence,figure=figures[article.slug]}={}){
  if(!validSlug.test(article.slug)||typeof article.title!=='string'||!article.title.trim()||!article.summary?.trim()||
    !article.tags?.length||article.tags.some(tag=>!Object.hasOwn(topics,tag))||!article.heroAlt?.trim()||
    !article.heroCaption?.trim()||!figure||article.sections.length<3||article.sections.length>12)return null;
  const {slug,title,summary,kind,tags,art,heroAlt,heroCaption,related,sections,words,minutes,checked,origin,briefingNotes,correction}=article;
  const artwork=article.artwork??(!correction&&article.status==='ready'&&Object.hasOwn(journalVectorArt,slug)?artworkFor(slug,root):undefined);
  if(sections.some(s=>!s.heading||!s.paragraphs.length||s.paragraphs.some(p=>!p.trim())||!Object.hasOwn({established:1,research:1,scenario:1,interpretation:1},s.level)||
    (['established','research'].includes(s.level)&&!s.refs.length)))return null;
  const supplementalSources=article.supplementalSources;
  const ids=[...new Set(sections.flatMap((section,index)=>sectionSources(article,section,index)))];
  if(!ids.length||ids.some(id=>!sources[id]||!evidence[id]?.every(field=>typeof field==='string'&&field.length>=8)))return null;
  const refs=Object.fromEntries(ids.map(id=>[id,sources[id]]));
  const evidencePacket=ids.map(id=>({id,location:evidence[id][0],text:evidence[id][1],url:refs[id].url}));
  return {version:journalRules,article:{slug,title,summary,kind,tags,art,heroAlt,heroCaption,related,sections,words,minutes,checked,origin,briefingNotes,correction,sources:refs,journalFigure:figure,supplementalSources,...(artwork?.format==='svg'&&{artwork})},
    evidence:evidencePacket,assets:assetsFor(slug,root)};
}

export function legacyJournalVersion(slug){
  const article=articles.find(a=>a.slug===slug&&(!a.status||a.status==='published'));
  return article?{hash:digest(article),published:article.published}:null;
}

export function journalCandidates(){
  const revisions=articles.flatMap(article=>{
    const revision=journalRevisions[article.slug];
    if(!revision)return [];
    const prior=legacyJournalVersion(article.slug);
    if(!prior&&article.status!=='ready')return [];
    const {summary,heroAlt,heading,refs,paragraphs,replace={},finding}=revision;
    const sections=article.sections.map(section=>Object.hasOwn(replace,section.heading)?
      {...section,paragraphs:replace[section.heading]}:section);
    if(finding)sections.push(finding);
    sections.push({heading,level:'interpretation',refs,paragraphs});
    const words=sections.flatMap(section=>section.paragraphs).join(' ').split(/\s+/).length;
    return [{...article,heroAlt,heroCaption:'Original editorial illustration of the workflow.',
      checked:'2026-12-08',words,minutes:Math.ceil(words/210),
      sections,
      ...(prior?{correction:{summary,prior:prior.hash}}:{})}];
  });
  const legacyVideoArticles=articles.flatMap(article=>{
    const hero=journalVideoUpdates[article.slug]?.legacyHero;
    if(!hero||journalRevisions[article.slug])return [];
    const prior=legacyJournalVersion(article.slug);
    if(!prior)return [];
    return [{...article,heroAlt:hero.alt,heroCaption:hero.caption,
      correction:{prior:prior.hash},legacyVideo:true,supplementalSources:journalVideoUpdates[article.slug].supplementalSources}];
  });
  return [...articles.filter(a=>a.status==='ready'&&Number(a.id)>=61||a.correction),...revisions,...legacyVideoArticles].flatMap(article=>{
    try{
      const bundle=makeJournalBundle(article);
      if(!bundle)return [];
      const update=journalVideoUpdates[article.slug];
      if(!update||!article.correction)return [bundle];
      const {summary='Added the official POSTLOGIC companion video and disclosed its AI-generated production.',replace={},figureCaption,figureTitle}=update;
      const {section,id,title,disclosure}=update;
      const video={section,id,title,disclosure};
      const correction={prior:article.legacyVideo?article.correction.prior:digest(bundle),summary};
      const sections=bundle.article.sections.map(section=>Object.hasOwn(replace,section.heading)?
        {...section,paragraphs:replace[section.heading]}:section);
      const journalFigure={...bundle.article.journalFigure,...(figureCaption?{caption:figureCaption}:{}),...(figureTitle?{title:figureTitle}:{})};
      const updated={...bundle,article:{...bundle.article,sections,journalFigure,video,correction}};
      return article.legacyVideo?[updated]:[bundle,updated];
    }
    catch(error){if(error.code!=='ENOENT')throw error;return [];}
  });
}

const payload=(stage,value)=>Buffer.from('POSTLOGIC/'+journalRules+'/'+stage+'/'+digest(value),'utf8');
const signed=(stage,value,key)=>sign(null,payload(stage,value),key).toString('base64url');
function verified(stage,value,proof,key){
  return Boolean(key&&typeof proof==='string'&&/^[a-zA-Z0-9_-]{86}$/.test(proof)&&verify(null,payload(stage,value),key,Buffer.from(proof,'base64url')));
}
export function checkJournal(bundle,review,key){
  if(review?.status!=='approved'||review.risk!=='clear'||!review.model||review.method!=='independent-model'||review.findings?.length!==0||!review.claims?.length)
    throw Error('A passing independent Journal review is required.');
  const result={hash:digest(bundle),review};
  return {...result,proof:signed('check',result,key)};
}
export function validJournalCheck(bundle,check,key){
  if(!check||check.hash!==digest(bundle)||check.review?.status!=='approved'||check.review?.risk!=='clear'||check.review?.method!=='independent-model'||check.review.findings?.length!==0)return false;
  const {proof,...data}=check;
  return verified('check',data,proof,key);
}
export function journalReceipt(bundle,check,slot,at,keys,original=at,mode,bilingual){
  if(!keys?.publisher||!validJournalCheck(bundle,check,keys.checked)||typeof slot!=='string'||!Number.isFinite(Date.parse(slot))||slot>at)
    throw Error('Journal publication requires a due independently reviewed revision.');
  const record={bundle,check,slot,at,original,...(mode&&{mode}),...(bilingual&&{bilingual})};
  return {...record,proof:signed('publish',record,keys.publisher)};
}
export function validJournalReceipt(entry,keys,root=assetsRoot,{verifyAssets=true}={}){
  if(!entry||!entry.bundle?.article||!validSlug.test(entry.bundle.article.slug)||!validJournalCheck(entry.bundle,entry.check,keys?.checked))return false;
  const {proof,...record}=entry;
  if(!verified('publish',record,proof,keys?.published))return false;
  if(!verifyAssets)return true;
  const {slug,artwork}=entry.bundle.article;
  try{
    if(digest(assetsFor(slug,root))!==digest(entry.bundle.assets))return false;
    return !artwork||(artwork.format==='svg'&&Object.hasOwn(journalVectorArt,slug)&&
      artwork.digest===vectorDigest(slug,root)&&Boolean(artwork.alt?.trim()&&artwork.caption?.trim()));
  }
  catch(error){if(error.code==='ENOENT')return false;throw error;}
}

export function readJournalFile(path){
  try{return JSON.parse(readFileSync(path,'utf8'));}
  catch(error){if(error.code==='ENOENT')return null;throw error;}
}
export function putJournalFile(dir,name,data,{exclusive=false}={}){
  if(!/^[a-z0-9-]+\.json$/.test(name))throw Error('Invalid Journal record name.');
  mkdirSync(dir,{recursive:true,mode:0o750});
  const temp=join(dir,randomUUID()+'.tmp');
  writeFileSync(temp,JSON.stringify(data)+'\n',{flag:'wx',mode:0o640,flush:true});
  try{
    if(!exclusive){renameSync(temp,join(dir,name));return true;}
    try{linkSync(temp,join(dir,name));return true;}
    catch(error){if(error.code==='EEXIST')return false;throw error;}
  }finally{try{unlinkSync(temp);}catch(error){if(error.code!=='ENOENT')throw error;}}
}

export function journalReceipts(dir,keys,root=assetsRoot,options){
  if(!dir||!keys)return [];
  let names;
  try{names=readdirSync(dir);}
  catch(error){if(error.code==='ENOENT')return [];throw error;}
  return names.filter(name=>validHash.test(name.slice(0,-5))&&name.endsWith('.json')).flatMap(name=>{
    try{
      const data=readJournalFile(join(dir,name));
      if(data?.check?.hash!==name.slice(0,-5)||!validJournalReceipt(data,keys,root,options))return [];
      return [data];
    }catch(error){if(error instanceof SyntaxError)return [];throw error;}
  }).sort((a,b)=>a.at.localeCompare(b.at));
}

export function journalVectorRevisions(dir,keys,{root=assetsRoot,candidates=[]}={}){
  const latest=new Map(journalReceipts(dir,keys,root,{verifyAssets:false}).map(entry=>[entry.bundle.article.slug,entry]));
  const superseded=new Set(candidates.map(bundle=>bundle.article.correction?.prior).filter(Boolean));
  return [...latest.values()].flatMap(entry=>{
    const article=entry.bundle.article;
    if(!Object.hasOwn(journalVectorArt,article.slug)||article.artwork||superseded.has(entry.check.hash)||
      !validJournalReceipt(entry,keys,root))return [];
    return [clarifyCoverRevision({...entry.bundle,article:{...article,artwork:artworkFor(article.slug,root),
      correction:{prior:entry.check.hash,summary:'Replaced the cover and thumbnail with an original vector illustration.'}}})];
  });
}

export function publicJournal(dir,keys,root=assetsRoot,accept=()=>true){
  const editions=new Map(),visible=new Map();
  for(const entry of journalReceipts(dir,keys,root,{verifyAssets:false})){
    const article=entry.bundle.article;
    const versions=editions.get(article.slug)?.versions??(article.correction?.prior?
      [{at:entry.original,hash:article.correction.prior,note:'Originally published edition.'}]:[]);
    versions.push({at:entry.at,hash:entry.check.hash,
      note:article.correction?.summary??(versions.length?'Reviewed edition updated.':'First reviewed edition.')});
    editions.set(article.slug,{versions});
    const projected={...article,status:'published',published:entry.original,updated:entry.at,
      origin:'ai-generated',review:'independent-model',hash:entry.check.hash,bilingual:entry.bilingual,journalVersions:[...versions]};
    if(accept(projected)&&validJournalReceipt(entry,keys,root))visible.set(article.slug,projected);
  }
  return [...visible.values()];
}

export function journalLibrary(dir,keys){
  const published=publicJournal(dir,keys);
  const slugs=new Set(published.map(article=>article.slug));
  return [...published,...articles.filter(article=>!slugs.has(article.slug))];
}
