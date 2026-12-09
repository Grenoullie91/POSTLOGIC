import {claimsToWatch} from '../content/claims-to-watch.mjs';
import { evidenceClaims,forecasts } from '../content/learning.mjs';
import {createHash} from 'node:crypto';
import {topics, sources, edition} from '../content/catalog.mjs';
import {dossiers, learningPaths} from '../content/research.mjs';
import {editorialNotes,editorialChanges} from '../content/daily-editorial.mjs';
import {inScope} from './radar/classification.mjs';
import {categories} from './radar/model.mjs';
import {availableDevelopments} from './developments.mjs';

export const berlinDay=value=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value));
const isoPattern=/^\d{4}-\d{2}-\d{2}(?:T[\d:.]+Z)?$/;
const validDate=value=>typeof value==='string'&&isoPattern.test(value)&&Number.isFinite(Date.parse(value));
const safeGithubPart=/^[a-zA-Z0-9._/-]+$/;
const slug=repo=>'/radar/repos/'+repo.name.split('/').map(encodeURIComponent).join('/');
const idFor=(repo,tag)=>'release:'+repo.id+':'+createHash('sha256').update(tag).digest('hex').slice(0,24);
const labels=Object.fromEntries(Object.entries(topics).map(([id,t])=>[id,t.name]));
const labelled=item=>({...item,topicLabels:Object.fromEntries(item.tags.map(t=>[t,labels[t]??t]))});
const event=(item,kind,publishedAt)=>({...item,type:kind,happenedAt:item.at,publishedAt});
const near=(date,at)=>Date.parse(at)-Date.parse(date)<7*86400000;
function sourceRefs(a){
  return [...new Set(a.sections.flatMap(s=>s.refs))].slice(0,4).flatMap(id=>{
    const ref=a.sources?.[id]??sources[id];
    return ref?[{name:ref.name,url:ref.url,sourceDate:!a.radar&&/^\d{4}(?:-\d{2}-\d{2})?$/.test(ref.year??'')?ref.year:undefined}]:[];
  });
}

export function makeDaily({scope,articles,radar,at=new Date().toISOString()}){
  const day=berlinDay(at);
  const items=[], events=[], revisions=[], repos=radar.repositories().filter(r=>!r.archived&&inScope(r));
  if(scope==='preview')for(const record of availableDevelopments(at)){
    const entity='development:'+record.eventId;
    const item=labelled({id:entity,entity,title:record.title,what:record.happened,why:record.why,
      next:'Read what changed and follow the topic for later developments.',
      at:record.date,dateLabel:'Event date',href:'/today#event-'+record.eventId,tags:[record.topic],projects:[],
      refs:record.sources.map(source=>({...source,sourceDate:source.date})),strength:3,minutes:2,
      type:near(record.date,at)?'new':'archive'});
    items.push(item);
    if(item.type==='new')events.push(event(item,'new',record.published));
    for(const update of record.history.filter(row=>near(row.date,at))){
      events.push(event({...item,id:entity+':'+update.date,at:update.date,what:update.description},'update',update.published));
    }
  }
  for(const a of articles){
    if(scope==='radar'&&!a.radar || a.status&&a.status!=='published') continue;
    const refs=sourceRefs(a);
    const original=a.publishedAt??a.published;
    if(!refs.length||!validDate(original)||Date.parse(original)>Date.parse(at))continue;
    const repo=a.radar?.repoId;
    if(repo&&!repos.some(r=>r.id===repo))continue;
    const id='article:'+a.slug;
    const summary=editorialNotes[a.slug]??a.briefingNotes??(a.journalVersions?[a.summary,'Open the source-linked article and check its evidence and limitations.']:null);
    const takeaway=a.radar&&a.sections.find(section=>section.level==='interpretation')?.paragraphs?.[0]?.match(/^.{25,250}?[.!?](?=\s|$)/)?.[0];
    const example=a.radar&&a.sections.find(section=>section.refs.length&&section.heading);
    if(!summary&&(!takeaway||!example))continue;
    const item=labelled({id,entity:id,title:a.title,what:'POSTLOGIC published this '+(a.kind??'article').toLowerCase()+'. '+a.summary,
      why:summary?.[0]??takeaway,
      next:summary?.[1]??'Start with “'+example.heading+'” and check the linked repository evidence.',
      at:original,dateLabel:'POSTLOGIC publication',href:'/article/'+a.slug,tags:a.tags,minutes:a.minutes,projects:repo?['repo:'+repo]:[],refs,strength:refs.length>=2?4:3,
      type:near(original,at)?'new':'archive'});
    items.push(item);events.push(event(item,'new',original));
    const material=[...new Set(a.sections.flatMap(section=>section.paragraphs??[]).join(' ').toLowerCase().match(/[a-z][a-z-]{2,}/g)??[])].sort();
    const fingerprint=createHash('sha256').update(material.join(' ')).digest('hex').slice(0,24);
    revisions.push({item,material,fingerprint,stamp:a.radar?original:a.updated??original});

  }
  const eligible=new Map(items.map(item=>[item.entity,item]));
  for(const change of editorialChanges){
    const base=eligible.get(change.entity);
    if(!base||!['update','correction'].includes(change.type)||!validDate(change.at)||!validDate(change.publishedAt)||change.publishedAt>at)continue;
    const changed={...base,...change,id:change.entity+':'+change.revision};
    items.push(changed);events.push(event(changed,change.type,change.publishedAt));
  }
  if(scope==='preview'){
    for(const [id,d] of Object.entries(dossiers)){
      items.push(labelled({id:'dossier:'+id,entity:'topic:'+id,title:d.title+' dossier',what:d.intro,why:d.tension,next:d.practical,
        at:d.checked,dateLabel:'Dossier checked',href:'/topic/'+id+'#dossier',tags:[id],projects:[],strength:3,refs:d.sources.slice(0,2).map(key=>({name:sources[key].name,url:sources[key].url})),type:'background'}));
    }
    for(const [id,path] of Object.entries(learningPaths)){
      const item=labelled({id:'path:'+id,entity:'path:'+id,title:path.title,what:path.intro,why:path.prerequisite,next:path.steps[0][1],
        href:'/path/'+id,tags:[path.next],projects:[],at:edition,strength:3,refs:[{name:'Opening reading',url:'/article/'+path.steps[0][0]}],type:'background'});
      items.push(item);events.push(event(item,'new',edition));
    }
  }
  if(scope==='preview'){
    for(const claim of evidenceClaims){
      const refs=claim.refs.map(key=>({name:sources[key].name,url:sources[key].url}));
      const item=labelled({id:'claim:'+claim.id,entity:'claim:'+claim.id,title:claim.title,what:claim.shown,why:claim.judgement,
        next:'Open the evidence record and check which claims remain uncertain.',href:'/evidence#'+claim.id,tags:[claim.topic],
        projects:[],at:claim.date,dateLabel:'Recorded',strength:3,refs,type:'background'});
      items.push(item);events.push(event(item,'new',claim.date));
      for(const row of claim.history.filter(x=>['update','correction'].includes(x.type)&&validDate(x.date)&&x.source&&sources[x.source])){
        const ref=sources[row.source];
        events.push(event({...item,id:item.id+':'+row.date,what:row.label,at:row.date,refs:[{name:ref.name,url:ref.url}]},row.type,row.date));
      }
    }
    for(const claim of claimsToWatch){
      const entity='forecast:'+claim.id;
      const item=labelled({id:entity,entity,title:claim.title,what:claim.quote,why:claim.criteria,
        next:'Read the original statement and follow the assessment history.',href:'/claims#'+claim.id,tags:[claim.topic],
        projects:[],at:claim.date.length===7?claim.date+'-01':claim.date,dateLabel:'Original claim',strength:2,refs:[{name:'Original statement',url:claim.source}],type:'background'});
      if(claim.date.length===10)items.push(item);
      for(const row of claim.history.slice(1).filter(row=>validDate(row.date)&&row.date<=day)){
        const revised={...item,id:entity+':'+row.date,at:row.date,what:row.status+' · '+row.reason,refs:[{name:'Assessment evidence',url:row.source}],type:'update'};
        items.push(revised);events.push(event(revised,'update',row.date));
      }
    }
    for(const forecast of forecasts){
      const id='forecast:'+forecast.id;
      const item=labelled({id,entity:id,title:forecast.title,what:forecast.statement,why:forecast.rationale,next:'Read the original criteria and follow later assessments.',
        href:'/forecasts#'+forecast.id,tags:[forecast.topic],projects:[],at:forecast.opened,dateLabel:'Forecast recorded',strength:2,
        refs:[{name:'Original release history',url:forecast.source}],type:'background'});
      items.push(item);
      for(const row of forecast.history.filter(x=>x.source&&validDate(x.at)&&x.at.slice(0,10)<=day)){
        const revised={...item,id:id+':'+row.at,at:row.at,what:row.status+' · '+row.note,refs:[{name:'Assessment evidence',url:row.source}],type:'update'};
        items.push(revised);events.push(event(revised,'update',row.at));
      }
    }
  }
  const picks=new Set([...(radar.latest()?.picks??[]),...(radar.latest()?.emerging??[])].map(r=>r.id));
  for(const repo of repos){
    const entity='repo:'+repo.id;
    const tags=[categories[repo.category][1]];
    const repoRef={name:repo.name+' on GitHub',url:repo.url};
    if(picks.has(repo.id)&&repo.description.trim()&&validDate(repo.checked)){
      items.push(labelled({id:entity,entity,title:repo.name,what:repo.description,why:'The profile records the original owner, available license evidence and the project’s observation history.',
        next:'Open the profile and inspect the linked project sources and attribution.',
        at:repo.checked,dateLabel:'Repository checked',href:slug(repo),tags,projects:[entity],strength:2,refs:[repoRef],type:'background'}));
    }
    for(const release of repo.releases??[]){
      if(release.prerelease||!validDate(release.at)||!release.tag||release.tag.length>150||!safeGithubPart.test(release.tag))continue;
      const id=idFor(repo,release.tag);
      const ref={name:'Original release on GitHub',sourceDate:release.at.slice(0,10),url:repo.url+'/releases/tag/'+encodeURIComponent(release.tag)};
      const item=labelled({id,entity,title:repo.name+' published '+release.tag,what:repo.name+' published release '+release.tag+' on GitHub.',
        why:'A versioned release gives users a specific revision to review before considering an upgrade.',
        next:'Read the original release notes and compare the version with your own dependency.',
        at:release.at,dateLabel:'External release',href:slug(repo)+'#releases',tags,projects:[entity],strength:4,refs:[ref,repoRef],type:'release'});
      if(near(release.at,at))items.push(item);
      events.push(event(item,'release',at));
    }
  }
  return {day,at,items:items.sort((a,b)=>a.id.localeCompare(b.id,'en')),events,revisions};
}
