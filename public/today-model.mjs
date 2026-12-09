export const perspectives={general:'General',build:'I build software',business:'I run a business',research:'I follow research',curious:'I want to understand'};
const preferred={general:[],build:['software','tools','agents','local','memory'],research:['memory','photonics','magnonics','local','neuromorphic'],business:['europe','energy','agents','supply'],curious:['computing','neuromorphic','magnonics','photonics','cmos','lithography']};
export const readingDepths={balanced:'Any depth',quick:'Short explanations',deep:'In-depth analysis'};
export const readingMinutes=[0,3,10,20];
const entity=/^(?:topic:[a-z-]{1,35}|repo:[1-9]\d{0,14}|forecast:[a-z0-9-]{1,70})$/;
const marker=/^[a-zA-Z0-9._:/-]{1,185}$/;
const day=/^\d{4}-\d{2}-\d{2}$/;
const list=(data,isValid,max)=>Array.isArray(data)?[...new Set(data.filter(isValid))].slice(-max):[];
const validMarker=x=>typeof x==='string'&&marker.test(x);
const validEntity=x=>typeof x==='string'&&entity.test(x);
const count=x=>Number.isSafeInteger(x)&&x>=0?x:0;
const clock=()=>Math.round(Date.now()*1000+Math.random()*999);
const visitIdle=30*60000;

export function parsePreferences(raw,legacy=[],{strict=false}={}) {
  let data;
  try {if(typeof raw==='string'&&raw.length>140000) throw Error();data=raw?JSON.parse(raw):null;}
  catch{if(strict) throw Error('Invalid settings file.');}
  if(strict&&(typeof raw!=='string'||raw.length>12000||data?.v!==1||!Object.hasOwn(perspectives,data.perspective)||
    !Array.isArray(data.interests)||data.interests.length>100||!data.interests.every(validEntity)||
    (data.minutes!==undefined&&!readingMinutes.includes(data.minutes))||
    (data.depth!==undefined&&!Object.hasOwn(readingDepths,data.depth))||
    Object.keys(data).some(key=>!['v','perspective','interests','minutes','depth'].includes(key)))) throw Error('Invalid settings file.');
  if(data?.v!==1)data={interests:list(legacy,x=>typeof x==='string'&&/^[a-z-]{1,35}$/.test(x),100).map(x=>'topic:'+x)};
  const toggles=Object.fromEntries(Object.entries(data.toggles??{}).filter(([id,val])=>validEntity(id)&&Array.isArray(val)&&typeof val[0]==='boolean'&&count(val[1])).slice(-500));
  const interests=list(data.interests,validEntity,100).filter(id=>toggles[id]?.[0]!==false).sort();
  const shown=Object.fromEntries(Object.entries(data.shown??{}).filter(([id,d])=>validMarker(id)&&typeof d==='string'&&day.test(d)).slice(-160));
  const visits=Object.fromEntries(['preview','radar'].filter(key=>data.visits?.[key]).map(key=>{
    const v=data.visits[key];
    return [key,{started:count(v.started),active:count(v.active),base:count(v.base),anchor:count(v.anchor),floor:count(v.floor),first:v.first===true}];
  }));
  return {v:1,perspective:Object.hasOwn(perspectives,data.perspective)?data.perspective:'general',perspectiveAt:count(data.perspectiveAt),interests,toggles,
    minutes:readingMinutes.includes(data.minutes)?data.minutes:0,depth:Object.hasOwn(readingDepths,data.depth)?data.depth:'balanced',readingAt:count(data.readingAt),
    seen:list(data.seen,validMarker,600),done:list(data.done,validMarker,400),shown,visits,resetAt:count(data.resetAt)};
}

export function mergePreferences(a,b){
  if(a.resetAt!==b.resetAt) return a.resetAt>b.resetAt?a:b;
  const toggles={...a.toggles};
  for(const [id,v] of Object.entries(b.toggles)) if(!toggles[id]||v[1]>=toggles[id][1]) toggles[id]=v;
  const interests=[...new Set([...a.interests,...b.interests])].filter(id=>toggles[id]?.[0]!==false);
  for(const [id,v] of Object.entries(toggles)) if(v[0]&&!interests.includes(id)) interests.push(id);
  const visits={...a.visits};
  for(const [key,v] of Object.entries(b.visits)) if(!visits[key]||v.started>visits[key].started||v.started===visits[key].started&&v.active>visits[key].active) visits[key]=v;
  const shown={...a.shown};
  for(const [id,value] of Object.entries(b.shown)) if(!shown[id]||shown[id]<value)shown[id]=value;
  return parsePreferences(JSON.stringify({...a,interests,toggles,visits,shown,seen:[...a.seen,...b.seen],done:[...a.done,...b.done],
    ...(b.readingAt>=a.readingAt?{minutes:b.minutes,depth:b.depth,readingAt:b.readingAt}:{}),
    ...(b.perspectiveAt>=a.perspectiveAt?{perspective:b.perspective,perspectiveAt:b.perspectiveAt}:{})}));
}

export function setInterest(prefs,id,following,at=clock()){
  if(!validEntity(id)||following&&!prefs.interests.includes(id)&&prefs.interests.length>=100) return prefs;
  const updated=new Set(prefs.interests);
  if(following) updated.add(id);else updated.delete(id);
  return {...prefs,interests:[...updated].sort(),toggles:{...prefs.toggles,[id]:[following,at]}};
}
export function setPerspective(prefs,perspective){return Object.hasOwn(perspectives,perspective)?{...prefs,perspective,perspectiveAt:clock()}:prefs;}
export function setReading(prefs,minutes,depth){
  if(!readingMinutes.includes(minutes)||!Object.hasOwn(readingDepths,depth))return prefs;
  return {...prefs,minutes,depth,readingAt:clock()};
}
export function resetPreferences(){return {...parsePreferences(null),resetAt:clock()};}
export function remember(prefs,key,ids){return {...prefs,[key]:list([...prefs[key],...ids],validMarker,key==='seen'?600:400)};}
export function advanceVisit(prefs,scope,cursor,now){
  const before=prefs.visits[scope];
  if(before&&before.started&&now-before.active<visitIdle&&before.active<=now&&before.anchor<=cursor){
    const visit={...before,active:now};
    return {visit,settings:{...prefs,visits:{...prefs.visits,[scope]:visit}}};
  }
  const returning=before?.started&&before.anchor<=cursor;
  const visit={started:now,active:now,base:returning?before.anchor:cursor,anchor:cursor,floor:returning?before.floor:cursor,first:!returning};
  return {visit,settings:{...prefs,visits:{...prefs.visits,[scope]:visit}}};
}
const relevant=(item,prefs)=>item.tags.some(t=>prefs.interests.includes('topic:'+t))||item.projects.some(p=>prefs.interests.includes(p))||prefs.interests.includes(item.entity);
export function changesFor(events,prefs,visit,saved=[]){
  if(!visit) return [];
  return events.filter(e=>e.seq>visit.floor&&!prefs.seen.includes(e.id)&&
    (relevant(e,prefs)||e.entity.startsWith('article:')&&saved.includes(e.entity.slice(8))&&['update','correction'].includes(e.type)))
    .sort((a,b)=>Number(b.seq>visit.base)-Number(a.seq>visit.base)||b.seq-a.seq)
    .map(e=>({...e,older:e.seq<=visit.base}));
}
const candidateOrder=(a,b)=>b.score-a.score||b.at.localeCompare(a.at)||a.id.localeCompare(b.id,'en');
const germanReasons={
  projectRelease:'Eine dokumentierte neue Version eines Projekts, dem du folgst.',
  project:'Du folgst diesem Projekt.',
  stored:'Aus deiner Leseliste.',
  perspective:'Für deine Leseperspektive ausgewählt.',
  recent:'Eine neue Entwicklung in der Bibliothek.',
  background:'Ein Hintergrundbeitrag aus der Bibliothek.',
};
function briefingReason(item,{project,topic,stored,perspective,fresh}){
  if(item.lang==='de'){
    if(topic&&!project)return 'Du folgst dem Thema '+(item.topicLabels?.[topic]??'dieses Beitrags')+'.';
    return germanReasons[project?(item.type==='release'?'projectRelease':'project'):stored?'stored':perspective?'perspective':fresh?'recent':'background'];
  }
  return project?(item.type==='release'?'A recorded release of a project you follow.':'Because you follow this project.'):
        topic?'Because you follow '+(item.topicLabels?.[topic]??'a related topic')+'.':
        stored?'From your saved reading.':perspective?'Selected for your reading perspective.':fresh?'Recent activity in the available library.':'Background selected from the library.';
}
export function chooseBriefing(items,prefs,date,saved=[]){
  const byPerspective=preferred[prefs.perspective]??[];
  const known=item=>relevant(item,prefs);
  const scored=items.filter(i=>!prefs.done.includes(i.id)).map(i=>{
    const project=i.projects.find(p=>prefs.interests.includes(p));
    const topic=i.tags.find(t=>prefs.interests.includes('topic:'+t));
    const perspective=i.tags.some(t=>byPerspective.includes(t));
    const recentlyShown=prefs.shown[i.id]&&prefs.shown[i.id]<date;
    const age=Math.max(0,(Date.parse(date+'T23:59:59Z')-Date.parse(i.at))/86400000);
    const fresh=['new','release','correction','update'].includes(i.type)&&age<=7;
    const stored=i.entity.startsWith('article:')&&saved.includes(i.entity.slice(8));
    const minutes=i.minutes??(i.entity.startsWith('article:')?5:2);
    const depthFit=prefs.depth==='deep'&&minutes>=5||prefs.depth==='quick'&&minutes<=3;
    return {...i,minutes,type:fresh?i.type:i.type==='background'?'background':'archive',discovery:false,
      reason:briefingReason(i,{project,topic,stored,perspective,fresh}),
      primary:project??topic??i.tags[0],
      score:(project?18:topic?9:0)+(stored?3:0)+(perspective?5:0)+(fresh?Math.max(1,8-age):0)+(i.strength??0)+(depthFit?4:0)-(recentlyShown?7:0)};
  }).filter(i=>!prefs.minutes||i.minutes<=prefs.minutes).sort(candidateOrder);
  const result=[], usedEntities=new Set(),usedProjects=new Set(),usedThemes=new Map();
  let remaining=prefs.minutes||Infinity;
  function add(item,discovery=false,flexible=false){
    if(item.minutes>remaining||usedEntities.has(item.entity)||item.projects.some(id=>usedProjects.has(id)))return false;
    const primary=item.primary;
    if(!flexible&&primary&&(usedThemes.get(primary)??0)>=1)return false;
    usedEntities.add(item.entity);item.projects.forEach(id=>usedProjects.add(id));
    if(primary)usedThemes.set(primary,(usedThemes.get(primary)??0)+1);
    remaining-=item.minutes;
    result.push({...item,discovery,reason:discovery?(item.lang==='de'?'Eine Entdeckung außerhalb deiner Interessen.':'A discovery outside the topics and projects you follow.'):item.reason});
    return true;
  }
  const slots=4;
  const outside=prefs.interests.length?scored.find(i=>!known(i)&&scored.some(other=>known(other)&&other.minutes+i.minutes<=remaining)):null;
  for (const i of scored) {
    if(result.length>=(outside?slots-1:slots))break;
    if(i!==outside&&(!outside||i.minutes+outside.minutes<=remaining))add(i);
  }
  if(outside)add(outside,true,true);
  for(const i of scored){if(result.length>=slots)break;add(i,false,true);}
  return result;
}
