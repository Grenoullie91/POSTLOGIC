import {developments,developmentTypes} from '../content/developments.mjs';
import {sources,topics} from '../content/catalog.mjs';

const canonical=url=>{
  const normalized=new URL(url);
  normalized.hash='';
  for(const name of [...normalized.searchParams.keys()])if(/^utm_/i.test(name))normalized.searchParams.delete(name);
  return normalized.href.replace(/\/$/,'');
};

export function assembleDevelopments(records,at){
  const groups=new Map();
  for(const record of records){
    if(Date.parse(record.published)>Date.parse(at))continue;
    const event=groups.get(record.eventId)??{...record,sources:[],history:[]};
    event.sources=[...new Map([...event.sources,...record.sources].map(entry=>[canonical(entry.url),entry])).values()];
    if(record.change)event.history.push({date:record.date,published:record.published,description:record.change});
    if(record.change&&record.published>=event.published)Object.assign(event,{
      updated:record.published,changed:record.changed,catch:record.catch,evidence:record.evidence,why:record.why,
    });
    groups.set(record.eventId,event);
  }
  return [...groups.values()].sort((a,b)=>b.date.localeCompare(a.date)||a.eventId.localeCompare(b.eventId));
}

export function possibleDuplicates(records){
  const found=[];
  const words=text=>new Set(text.toLowerCase().match(/[a-z0-9]{4,}/g)??[]);
  for(let i=0;i<records.length;i++){
    const a=records[i];
    for(const b of records.slice(i+1)){
      if(a.eventId===b.eventId||a.topic!==b.topic||a.type!==b.type)continue;
      if(a.distinctFrom?.includes(b.eventId)||b.distinctFrom?.includes(a.eventId))continue;
      const title=words(a.title),other=words(b.title);
      const common=[...title].filter(word=>other.has(word)).length;
      const close=Math.abs(Date.parse(a.date)-Date.parse(b.date))<=3*86400000;
      const sameSource=a.sources.some(item=>b.sources.some(c=>canonical(c.url)===canonical(item.url)));
      if(close&&(sameSource||common>=3&&common/Math.max(title.size,other.size)>=.55))found.push([a.eventId,b.eventId]);
    }
  }
  return found;
}

export const developmentRecords=developments.map(record=>{
  if(!topics[record.topic]||!developmentTypes[record.type]||
     !/^\d{4}-\d{2}-\d{2}$/.test(record.date)||!/^\d{4}-\d{2}-\d{2}$/.test(record.published)||
     !record.sources.length||record.sources.some(([id])=>!sources[id]))throw Error('Invalid development '+record.id);
  return {...record,eventId:record.eventId??record.id,
    sources:record.sources.map(([id,date])=>({name:sources[id].name,url:sources[id].url,date:date??sources[id].date}))};
});
export const availableDevelopments=(at=new Date().toISOString())=>assembleDevelopments(developmentRecords,at);
