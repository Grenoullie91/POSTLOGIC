import frozen from '../content/signal-editions.json' with {type:'json'};
import {createHash,randomUUID} from 'node:crypto';
import {linkSync,mkdirSync,readFileSync,readdirSync,unlinkSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {lookupSignal,prepareSignalQuestion,signalQuestions} from './signal-content.mjs';

const dayFormat=/^\d{4}-\d{2}-\d{2}$/;
const format=1;
export const datePlus=(date,delta)=>new Date(Date.parse(date)+delta*86400000).toISOString().slice(0,10);
const known=frozen.approved;
const has=(object,key)=>Object.hasOwn(object,key);
const filename=(dir,date)=>join(dir,'days',date+'.json');

function validEdition(record,date){
  return record?.version===format&&record.date===date&&record.id==='daily:'+date&&
    Array.isArray(record.questions)&&record.questions.length===5&&new Set(record.questions).size===5&&
    record.questions.every(key=>typeof key==='string'&&has(known,key));
}
export function readSignalDay(dir,date){
  if(!dayFormat.test(date))return null;
  if(has(frozen.days,date))return frozen.days[date];
  if(!dir)return null;
  try{
    const record=JSON.parse(readFileSync(filename(dir,date),'utf8'));
    return validEdition(record,date)?record:null;
  }catch(error){
    if(error.code==='ENOENT'||error instanceof SyntaxError)return null;
    throw error;
  }
}
export function signalArchive(dir,today){
  let dates=[];
  if(dir){
    try{dates=readdirSync(join(dir,'days')).filter(name=>name.endsWith('.json')).map(name=>name.slice(0,-5)).filter(date=>dayFormat.test(date));}
    catch(error){if(error.code!=='ENOENT')throw error;}
  }
  return [...new Set([...Object.keys(frozen.days),...dates])].filter(date=>date<today).sort().reverse().slice(0,42);
}

function selectDay(pool,date,history){
  const used=new Set(history.slice(-2).flat());
  const byRecency=new Map();
  for(const [index,edition] of history.entries())for(const key of edition)byRecency.set(key,index);
  const preference=(key)=>createHash('sha256').update(date+':'+key).digest('hex');
  const rank=new Map(pool.map(q=>[q.revision,preference(q.revision)]));
  const picks=[],topics=new Set();
  while(picks.length<5){
    const target=picks.length===0?1:picks.length<=2?2:1+picks.length%2;
    const available=pool.filter(q=>!picks.includes(q));
    available.sort((a,b)=>
      Number(used.has(a.revision))-Number(used.has(b.revision))||
      Number(topics.has(a.topic))-Number(topics.has(b.topic))||
      Math.abs(target-a.difficulty)-Math.abs(target-b.difficulty)||
      (byRecency.get(a.revision)??-1)-(byRecency.get(b.revision)??-1)||
      rank.get(a.revision).localeCompare(rank.get(b.revision)));
    picks.push(available[0]);topics.add(available[0].topic);
  }
  return picks.map(q=>q.revision);
}

function publishFile(dir,record){
  const temp=join(dir,randomUUID()+'.tmp');
  try{
    writeFileSync(temp,JSON.stringify(record)+'\n',{flag:'wx',mode:0o640,flush:true});
    try{linkSync(temp,filename(dir,record.date));return true;}
    catch(error){if(error.code!=='EEXIST')throw error;return false;}
  }finally{unlinkSync(temp);}
}

export function replenishSignal(dir,library,today,{days=45}={}){
  if(!dayFormat.test(today)||!Number.isInteger(days)||days<31||days>60)throw Error('Invalid Signal Check planning window.');
  const articles=new Map(library.map(article=>[article.slug,article]));
  const pool=signalQuestions.map(q=>prepareSignalQuestion(q,articles.get(q.article)))
    .filter(q=>q&&has(known,q.revision)&&!lookupSignal({questions:[q.revision]},[articles.get(q.article)],known)[0].withdrawn);
  mkdirSync(join(dir,'days'),{recursive:true,mode:0o750});
  const history=[];
  for(let n=-14;n<0;n++){
    const prior=readSignalDay(dir,datePlus(today,n));if(prior)history.push(prior.questions);
  }
  let created=0,available=0,gaps=0;
  for(let n=0;n<days;n++){
    const date=datePlus(today,n);
    let entry=readSignalDay(dir,date);
    if(!entry&&pool.length>=5){
      const record={version:format,id:'daily:'+date,date,questions:selectDay(pool,date,history)};
      if(publishFile(dir,record))created++;
      entry=readSignalDay(dir,date);
    }
    if(entry){history.push(entry.questions);available++;}
    else gaps++;
  }
  return {eligible:pool.length,created,available,gaps,through:datePlus(today,days-1)};
}
