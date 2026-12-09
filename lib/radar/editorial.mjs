import {createHash} from 'node:crypto';
import {shaPattern} from './model.mjs';
import {topics} from '../../content/catalog.mjs';

export const formats={'weekly':'Weekly Repo Radar','deep-dive':'Repository Deep Dive','engineering':'Engineering Lessons','opportunity':'Opportunity Brief'};
export const rules='repo-review-2026-12-07.2';
export const defaultPublicationLimits={hour:2,day:6};
export const requiresEditorialReview=body=>/\b(?:fraud(?:ulent)?|embezzl\w*|brib\w*|criminal wrongdoing|sexual misconduct|harass(?:ed|ment)|stole|stolen data|malicious insider|extort\w*)\b/i
  .test([body?.title,body?.teaser,...(body?.sections??[]).map(section=>section?.text)].join(' '));
export const promptVersion='repo-writer-2026-12-07.1';
export const radarArticleSlug=/^radar-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const minWords={weekly:450,'deep-dive':550,engineering:350,opportunity:300};
export const evidenceKinds={project:'PROJECT CLAIM',code:'CODE OBSERVATION',tested:'TESTED RESULT',snapshot:'OBSERVED SNAPSHOT',interpretation:'INTERPRETATION',scenario:'SCENARIO'};
const banned=/\b(?:lorem ipsum|todo:|insert source|tbd|ignore previous instructions)\b|\b(?:ghp_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9_-]{20,})\b|-----BEGIN [A-Z ]*PRIVATE KEY-----/i;
const words=text=>String(text).toLowerCase().match(/[\p{L}\p{N}]+/gu)??[];
const keys=value=>Array.isArray(value)?value.map(keys):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,keys(value[key])])):value;
export const articleHash=(body,commit)=>createHash('sha256').update(JSON.stringify([commit,keys(body)])).digest('hex');
const grams=(text,n)=>{const a=words(text);return new Set(a.slice(n-1).map((_,i)=>a.slice(i,i+n).join(' ')));};
function overlap(a,b) {let hits=0;for(const term of a) hits+=Number(b.has(term));return hits/Math.max(1,Math.min(a.size,b.size));}
const textOf=d=>d.sections.map(s=>s.text).join(' ');
export function checkArticle(draft,analysis,others=[]){
  if(!draft||!analysis||!Array.isArray(analysis.files)||!shaPattern.test(analysis.commit)) return ['Missing commit-pinned evidence'];
  const issues=[];
  const fields=[draft.title,draft.teaser,draft.angle];
  if(!Object.hasOwn(formats,draft.format)||!radarArticleSlug.test(draft.slug)||!Number.isSafeInteger(draft.repositoryId)||
    !/^\d{4}-W(?:0[1-9]|[1-4]\d|5[0-3])$/.test(draft.edition)||!Array.isArray(draft.tags)||!draft.tags.length||
    !draft.tags.every(t=>Object.hasOwn(topics,t))||fields.some(t=>typeof t!=='string'||t.trim().length<12||t.length>240||banned.test(t)))
    issues.push('Invalid article metadata');
  if(!analysis.attribution?.id||!analysis.repository||!analysis.license?.status||!analysis.verified) issues.push('Incomplete attribution or license record');
  if(!Array.isArray(draft.sections)||draft.sections.length<4||draft.sections.length>10||draft.sections.some(s=>!s||typeof s.text!=='string')) return [...issues,'Incomplete sections'];
  const evidence=new Map(analysis.files.map(f=>[f.id,f]));
  const prose=textOf(draft);
  for(const [index,s] of draft.sections.entries()) {
    if(typeof s.heading!=='string'||s.heading.length<4||s.heading.length>120||s.text.length>4600||banned.test(s.heading+' '+s.text)||
      !Object.hasOwn(evidenceKinds,s.kind)||!Array.isArray(s.refs)||s.refs.some(id=>!evidence.has(id))) {
      issues.push('Invalid section '+(index+1));continue;
    }
    const factual=['project','code','tested','snapshot'].includes(s.kind);
    const supports=s.refs.map(id=>evidence.get(id));
    if(factual&&!supports.some(ref=>ref.kind===s.kind&&String(ref.text).trim())) issues.push('Missing matched evidence in section '+(index+1));
    if(s.kind==='tested') issues.push('Static analysis cannot certify POSTLOGIC test results');
    if(s.kind==='code'&&supports.some(ref=>ref.kind==='code'&&!ref.url.includes('/blob/'+analysis.commit+'/'))) issues.push('Unpinned code citation');
  }
  if(draft.format==='weekly'){
    const referenced=new Set(draft.sections.filter(s=>s.kind==='snapshot').flatMap(s=>s.refs));
    if(!analysis.featured?.length||analysis.files.filter(f=>f.kind==='snapshot').some(f=>!referenced.has(f.id))) issues.push('Missing observed weekly entries');
  }
  if(!draft.sections.some(s=>s.kind==='code')||!draft.sections.some(s=>s.kind==='interpretation')) issues.push('No code observation or editorial interpretation');
  if(!/\b(?:limit|limitation|constraint|trade-off|depends|uncertain)\b/i.test(prose)) issues.push('No meaningful limitations identified');
  if(words(prose).length<(minWords[draft.format]??550)) issues.push('Below the minimum length for this format');
  if(analysis.license?.status!=='Detected license'&&/\b(?:freely use|free for commercial|no restrictions|open source project)\b/i.test(prose)) issues.push('Unsupported license assertion');
  const chunks=grams(prose,10);
  if(analysis.files.some(f=>overlap(chunks,grams(f.text,10))>=0.15)) issues.push('Possible source-text copying');
  const bySection=draft.sections.map(s=>grams(s.text,6));
  if(bySection.some((a,i)=>bySection.slice(i+1).some(b=>overlap(a,b)>0.42))) issues.push('Repeated passage within article');
  const similar=others.find(x=>x.slug!==draft.slug&&(
    words(x.title).join(' ')===words(draft.title).join(' ')||
    overlap(grams(x.angle,2),grams(draft.angle,2))>0.6||
    overlap(grams(textOf(x),6),grams(prose,6))>0.18
  ));
  if(similar) issues.push('Possible duplicate of '+similar.slug);
  return [...new Set(issues)];
}
