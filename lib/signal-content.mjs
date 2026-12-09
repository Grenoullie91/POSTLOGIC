import withdrawals from '../content/signal-withdrawals.json' with {type:'json'};
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {sectionVersion} from './evidence-lens.mjs';
import {sources} from '../content/catalog.mjs';

export const signalTopics={
  agents:['Agentic AI','Choose permissions, confirmations and recovery paths for useful agents.'],
  local:['Local Models','Find the boundaries and capacity of an operator-run model.'],
  software:['Evidence & Evaluation','Identify what an evaluation actually proves.'],
  memory:['Chips & Memory','Trace bandwidth, packaging and manufacturing limits.'],
  photonics:['Photonics','Trace information through optical and electronic stages.'],
  magnonics:['Magnonics','Explain spin-wave operations and test their system boundaries.']
};
const types=new Set(['single','multiple','claim','experiment','chart','conclusion']);
const expectedHeader='id\ttopic\ttype\tdifficulty\tarticle\tsection\tgoal\tprompt\toptions\texplanation';
const illustrations={
  'chips-yield':{title:'Illustrative inspection count',unit:'dies',values:[['Meet specification',8],['Outside specification',2]]},
  'wave-chart':{title:'Illustrative energy budget',unit:'units',values:[['Launch',3],['Wave operation',2],['Readout',4],['Complete baseline',8]]},
};
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const validId=value=>typeof value==='string'&&/^[a-z0-9-]{1,70}$/.test(value);

export function parseSignalQuestions(tsv){
  const [header,...lines]=tsv.trimEnd().split('\n');
  if(header!==expectedHeader)throw Error('Signal Check: invalid question table header.');
  const ids=new Set(),goals=new Set();
  return lines.map(line=>{
    const cells=line.split('\t');
    const [id,topic,type,difficulty,article,section,goal,prompt,options,explanation]=cells;
    const choices=options?.split('|');
    const correct=choices?.flatMap((value,index)=>value.startsWith('*')?[index]:[]);
    const texts=choices?.map(choice=>choice.replace(/^\*/,''));
    if(cells.length!==10||!validId(id)||ids.has(id)||!Object.hasOwn(signalTopics,topic)||!types.has(type)||
      !['1','2','3'].includes(difficulty)||!validId(article)||!(/^[1-9][0-9]?$/.test(section))||
      !goal||goals.has(goal)||!prompt||!explanation||texts.length<3||texts.length>5||new Set(texts).size!==texts.length||texts.some(t=>!t.trim())||
      (type==='multiple'?correct.length<2||correct.length===texts.length:correct.length!==1)||
      (type==='chart'&&!Object.hasOwn(illustrations,id)))throw Error('Signal Check: invalid question '+id);
    ids.add(id);goals.add(goal);
    return {id,topic,type,difficulty:Number(difficulty),article,section:Number(section),goal,prompt,options:texts,correct,explanation,...(illustrations[id]?{chart:illustrations[id]}:{})};
  });
}
export const signalQuestions=parseSignalQuestions(readFileSync(new URL('../content/signal-questions.tsv',import.meta.url),'utf8'));

export function prepareSignalQuestion(q,article){
  if(!article||article.slug!==q.article||article.status&&article.status!=='published')return null;
  const section=article.sections[q.section-1];
  if(!section?.paragraphs?.length)return null;
  const version=sectionVersion(section);
  const refs=section.refs.length?section.refs:[...new Set(article.sections.flatMap(item=>item.refs))].slice(0,3);
  const proof=refs.map(id=>article.sources?.[id]??sources[id]);
  if(!proof.length||proof.some(ref=>!ref||!ref.url?.startsWith('https://')))return null;
  const record={...q,version,heading:section.heading,articleTitle:article.title,href:'/article/'+article.slug+'#section-'+q.section,
    evidence:proof.map(ref=>({name:ref.name,url:ref.url}))};
  return {...record,revision:hash(record)};
}
export function lookupSignal(edition,library,records){
  const bySlug=new Map(library.map(article=>[article.slug,article]));
  return edition.questions.map((key,index)=>{
    const frozen=records[key];
    if(!frozen)throw Error('Missing archived Signal Check question revision.');
    const {revision,...record}=frozen;
    if(hash(record)!==revision||key!==revision)throw Error('Signal Check question revision changed.');
    const current=prepareSignalQuestion(frozen,bySlug.get(frozen.article));
    const valid=current&&current.version===frozen.version;
    if(!valid||withdrawals[key]||edition.withdrawals?.[key]){
      return {id:frozen.id,revision,topic:frozen.topic,prompt:frozen.prompt,
        withdrawn:withdrawals[key]?.reason??edition.withdrawals?.[key]??'The linked article section changed or is no longer public. This question is excluded from scoring.'};
    }
    const offset=(index+Number.parseInt(key.slice(0,4),16))%frozen.options.length;
    return {...frozen,options:[...frozen.options.slice(offset),...frozen.options.slice(0,offset)],
      correct:frozen.correct.map(i=>(i-offset+frozen.options.length)%frozen.options.length).sort((a,b)=>a-b)};
  });
}
