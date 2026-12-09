import {classifyRepository,inScope} from './classification.mjs';
export const version = '2026-12-07.3';
export const categories = {
  agents:['Agentic AI','agents'], local:['Local AI','local'], coding:['Coding & Automation','software'],
  knowledge:['Knowledge Systems','software'], silicon:['Beyond Silicon','neuromorphic'], business:['Practical Business AI','europe'],
};
export const defaultWeights = {utility:30, movement:25, health:20, documentation:15, relevance:10};
export const repoName=/^[a-z\d][a-z\d-]{0,38}\/[a-z\d_.-]{1,100}$/i;
export const shaPattern=/^[a-f0-9]{40}$/;
const dayMs=86400000;
export function weekId(value,zone='Europe/Berlin') {
  const local=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value));
  const date=new Date(local+'T00:00:00.000Z');
  date.setUTCDate(date.getUTCDate()+4-(date.getUTCDay()||7));
  const year=date.getUTCFullYear();
  const week=Math.ceil(((date-Date.UTC(year,0,1))/dayMs+1)/7);
  return year+'-W'+String(week).padStart(2,'0');
}
export function releaseRecords(releases) {
  return Array.isArray(releases)?releases.filter(r=>!r.draft&&r.published_at).slice(0,8).map(r=>({
    ...(Number.isSafeInteger(r.id)?{id:r.id}:{}),name:String(r.name||r.tag_name).slice(0,150),
    tag:r.tag_name,at:r.published_at,prerelease:r.prerelease===true,
  })):null;
}
export function normaliseRepository(data,category,at,profile,license,releases) {
  if(data?.private!==false||data.visibility&&data.visibility!=='public'||!repoName.test(data.full_name)||!Number.isSafeInteger(data.id)||!Object.hasOwn(categories,category)) return null;
  const o=data.owner;
  if (!o||!Number.isSafeInteger(o.id)||!['User','Organization'].includes(o.type)||o.login!==data.full_name.split('/')[0]) return null;
  const owner={id:o.id,handle:o.login,displayName:profile?.id===o.id&&typeof profile.name==='string'?profile.name.slice(0,120):null,
    accountType:o.type==='User'?'Person':'Organization',url:'https://github.com/'+o.login,avatar:null,role:'Repository owner',checked:at};
  const topics=(data.topics??[]).filter(t=>typeof t==='string').slice(0,25);
  const spdx=data.license?.spdx_id;
  const metadata=spdx&&spdx!=='NOASSERTION'?spdx:null;
  const licensePath=license?.path?.split('/').filter(Boolean).map(encodeURIComponent).join('/');
  const repository={
    id:data.id,name:data.full_name,url:'https://github.com/'+data.full_name,
    owner,category,branch:data.default_branch,description:String(data.description??'').slice(0,400),topics,
    language:data.language??null,languages:null,created:data.created_at,pushed:data.pushed_at??null,
    archived:data.archived===true,fork:data.fork===true,exception:null,
    kind:topics.some(t=>['awesome','awesome-list','tutorial','tutorials','roadmap','learning-resources'].includes(t))||/^awesome-/i.test(data.name)?'learning resource':'software',
    stars:data.stargazers_count,forks:data.forks_count,checked:at,
    license:{status:metadata||data.license?'License not verified':'No license detected',
      id:metadata,reported:metadata,file:null,url:licensePath?'https://github.com/'+data.full_name+'/blob/'+encodeURIComponent(data.default_branch)+'/'+licensePath:null},
    releases:releaseRecords(releases),releaseChecked:Array.isArray(releases)?at:null,
  };
  repository.classification=classifyRepository(repository);
  return repository;
}
export const eligible=r=>inScope(r)&&!r.archived&&(!r.fork||Boolean(r.exception))&&r.kind==='software';
export const criteriaLabels={utility:'Practical utility',movement:'Observed movement',health:'Release activity',documentation:'Documentation sample',relevance:'Editorial relevance'};
const cap=(n,max)=>Math.max(0,Math.min(max,n));
const digestRank = entries=>entries.sort((a,b)=>b.score-a.score||a.id-b.id).slice(0,10).map((a,i)=>({...a,rank:i+1}));
export function rankWeek(store,{week,end,weights=defaultWeights,previous=store.prior(week)}){
  const windowStart=new Date(Date.parse(end)-7*dayMs).toISOString();
  const pool=store.repositories().filter(eligible).map(repo=>{
    const history=store.history(repo.id,end);
    const latest=history[0];
    const prior=history.find(s=>s.at<=windowStart && Date.parse(s.at)>=Date.parse(windowStart)-dayMs);
    if(!latest||Date.parse(latest.at)<Date.parse(end)-36*3600000) return null;
    const observed=store.analysis(repo.id);
    const analysis=observed&&Date.parse(observed.verified)<=Date.parse(end)?observed:null;
    const delta=prior&&prior.at!==latest.at?{stars:latest.stars-prior.stars,forks:latest.forks-prior.forks,from:prior.at,to:latest.at}:null;
    const releases=latest.releases?.filter(r=>r.at>=windowStart&&r.at<=end).length??null;
    const rubric=analysis?.rubric??{};
    const measures={utility:rubric.utility??null,movement:delta?cap(50+Math.sign(delta.stars)*Math.log1p(Math.abs(delta.stars))*8+delta.forks*0.25,100):null,
      health:releases===null?null:Math.min(100,50+releases*12),documentation:analysis?Math.min(100,analysis.files.filter(f=>f.kind!=='code').length*40):null,
      relevance:rubric.relevance??null};
    const code=analysis?.files.filter(f=>f.kind==='code').slice(0,3).map(({path,url})=>({path,url}))??[];
    const project=analysis?.files.filter(f=>f.kind==='project').slice(0,2).map(({path,url})=>({path,url}))??[];
    const evidence=analysis?{commit:analysis.commit,at:analysis.verified,code,project}:null;
    const missing=Object.keys(measures).filter(key=>measures[key]===null);
    const doc=repo.name.toLowerCase();
    const feature=doc==='simonw/datasette'&&code.some(f=>f.path==='datasette/views/table.py')?'The table view is a concrete starting point for examining how SQLite tables are exposed through a web interface.':
      doc==='huggingface/tokenizers'&&code.some(f=>f.path==='bindings/python/src/encoding.rs')?'The Rust encoding binding gives Python callers a concrete interface for inspecting the output of tokenization.':null;
    return {id:repo.id,name:repo.name,category:repo.category,values:measures,missing,evidence,delta,releases,
      attention:Boolean(delta&&delta.stars>150&&delta.stars>prior.stars*.7),
      reason:feature??(code.length?'Selected for a commit-pinned implementation sample in '+code[0].path+'.':delta?'Selected for a comparable week-to-week observation.':null),
      description:repo.description,owner:repo.owner,license:repo.license,checked:latest.at,stars:latest.stars,
      daysObserved:Math.floor((Date.parse(latest.at)-Date.parse(history.at(-1).at))/dayMs)};
  }).filter(Boolean);
  const moversPool=pool.filter(x=>x.delta);
  const comparable=previous?.method===version && !previous?.baseline?previous:null;
  const movers=digestRank(moversPool.map(e=>({...e,score:e.values.movement}))).map(e=>{
    const old=comparable?.movers.find(p=>p.id===e.id);
    return {...e,rankChange:old?old.rank-e.rank:null};
  });
  const catalogue=entries=>entries.sort((a,b)=>a.name.localeCompare(b.name,'en')).slice(0,10);
  const picks=catalogue(pool.filter(x=>x.evidence?.code.length));
  const emerging=catalogue(pool.filter(x=>x.stars<=1500&&(x.delta||x.evidence?.code.length)));
  const selectionsUnranked=true;
  return {week,end,start:windowStart,method:version,weights,baseline:movers.length===0,total:pool.length,selectionsUnranked,
    participants:pool.map(({id,name,checked})=>({id,name,checked})),movers,picks,emerging};
}
