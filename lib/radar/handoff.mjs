import {appendFileSync,openSync,fstatSync,readFileSync,closeSync,constants} from 'node:fs';
import {articleAnalysis} from './analysis.mjs';
import {articleHash,checkArticle,radarArticleSlug} from './editorial.mjs';
import {categories,rankWeek,repoName,shaPattern,weekId} from './model.mjs';
import {publicationTime} from './worker-editorial.mjs';

const roles={
  daily:new Set(['observe','inactive','gap','remember']),
  analyze:new Set(['observe','inactive','saveAnalysis','remember']),
  edition:new Set(['saveEdition']),
  seed:new Set(['putDraft']),
  drafts:new Set(['putDraft']),
  check:new Set(['putDraft','beginCheck','acceptReview','schedule']),
};
const maxBytes=24*1024*1024;
const reject=()=>{throw new Error('Rejected editorial handoff');};
const id=value=>Number.isSafeInteger(value)&&value>0;
const slug=value=>typeof value==='string'&&radarArticleSlug.test(value);
const timestamp=value=>typeof value==='string'&&/^\d{4}-\d\d-\d\dT/.test(value)&&Number.isFinite(Date.parse(value));
const github=value=>{
  if(typeof value!=='string')return false;
  try {const url=new URL(value);return url.origin==='https://github.com'&&!url.username&&!url.password;}
  catch{return false;}
};
const validLicense=value=>value&&typeof value.status==='string'&&(!value.url||github(value.url))&&(!value.file||github(value.file.url));
const owner=value=>value&&id(value.id)&&/^[a-z0-9][a-z0-9-]{0,38}$/i.test(value.handle??'')&&
  value.url==='https://github.com/'+value.handle&&['Person','Organization'].includes(value.accountType)&&value.role==='Repository owner';

export function journalStore(store,role,path){
  const allowed=roles[role];
  if(!allowed)reject();
  let bytes=0;
  const record=(method,args)=>{
    const line=JSON.stringify([method,args])+'\n';
    bytes+=Buffer.byteLength(line);
    if(bytes>maxBytes)reject();
    appendFileSync(path,line,{mode:0o600});
  };
  return new Proxy(store,{
    get(target,method){
      const fn=target[method];
      if(method==='completeCheck'&&role==='check')return (...args)=>{
        const result=fn(...args);
        if(result){
          const row=target.article(args[0],args[1]);
          record('acceptReview',[row.slug,row.hash,row.status,row.protocol]);
        }
        return result;
      };
      if(allowed.has(method))return (...args)=>{
        const result=fn(...args);
        if(result!==false)record(method,args);
        return result;
      };
      return fn;
    },
  });
}

export function readHandoff(path){
  const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
  try{
    const stat=fstatSync(fd);
    if(!stat.isFile()||stat.size>maxBytes)reject();
    return readFileSync(fd,'utf8').trimEnd().split('\n').filter(Boolean).map(line=>JSON.parse(line));
  }finally{closeSync(fd);}
}

export function applyHandoff(store,role,commands,config,at=new Date().toISOString()){
  if(!roles[role]||!Array.isArray(commands)||commands.length>5000)reject();
  const recent=value=>timestamp(value)&&Math.abs(Date.parse(value)-Date.parse(at))<60*60*1000;
  return store.transaction(()=>{
    const skipped=new Set();
    for(const entry of commands){
      if(!Array.isArray(entry)||entry.length!==2)reject();
      const [method,args]=entry;
      if(!roles[role].has(method)||!Array.isArray(args))reject();
      const [a,b,c,d]=args;
      switch(method){
        case 'observe': {
          if(!a||!id(a.id)||!repoName.test(a.name??'')||a.url!=='https://github.com/'+a.name||
            !owner(a.owner)||a.name.split('/')[0]!==a.owner.handle||!Object.hasOwn(categories,a.category)||
            !recent(a.checked)||!validLicense(a.license)||!Array.isArray(a.topics)||
            !a.topics.every(t=>typeof t==='string')||typeof a.description!=='string'||
            !id(a.owner.id)||!Number.isSafeInteger(a.stars)||!Number.isSafeInteger(a.forks)||
            a.releases!=null&&(!Array.isArray(a.releases)||a.releases.some(r=>!r||!timestamp(r.at)||typeof r.name!=='string'||typeof r.tag!=='string'))||
            b!==undefined&&(!b||typeof b.snapshot!=='boolean'))reject();
          const before=store.repository(a.id);
          const occupant=store.profile(a.name)?.repo;
          if(before&&before.name!==a.name&&store.hasEditorialRecord(a.id)||
             occupant&&occupant.id!==a.id&&store.hasEditorialRecord(occupant.id))break;
          store.observe(a,b);
          break;
        }
        case 'inactive':
          if(!id(a))reject();
          if(!store.hasEditorialRecord(a))store.inactive(a);
          break;
        case 'gap':
          if(!id(a)||!recent(b)||typeof c!=='string'||c.length>150)reject();
          store.gap(a,b,c);
          break;
        case 'remember':
          if(typeof a!=='string'||!a.startsWith('/')||a.startsWith('//')||a.length>2000||
            typeof b!=='string'||b.length>512||!c||typeof c!=='object')reject();
          store.remember(a,b,c);
          break;
        case 'saveAnalysis':
          if(!id(a)||!b||b.repoId!==a||!shaPattern.test(b.commit??'')||b.repository!==store.repository(a)?.name||
            !recent(b.verified)||!owner(b.attribution)||!validLicense(b.license)||!github(b.contributors)||
            !Array.isArray(b.files)||b.files.length>25||b.files.some(f=>!f||!github(f.url)||
            !f.url.startsWith('https://github.com/'+b.repository+'/blob/'+b.commit+'/')||
            !['code','project','license'].includes(f.kind)||typeof f.path!=='string'||typeof f.text!=='string'))reject();
          store.saveAnalysis(a,b);
          break;
        case 'saveEdition':
          if(!a||!recent(a.end)||a.week!==weekId(a.end,config.timeZone))reject();
          // Recompute ranks from the canonical observations; never trust a worker's scores.
          store.saveEdition(rankWeek(store,{week:a.week,end:a.end,weights:config.weights}));
          break;
        case 'putDraft': {
          if(!a||!slug(a.slug)||!id(a.repositoryId)||!shaPattern.test(b??''))reject();
          const existing=store.articleIdentity(a.slug);
          if(existing&&existing.repository!==a.repositoryId||role==='check'&&(!existing||existing.commit_sha!==b))reject();
          const evidence=articleAnalysis(store,{repository:a.repositoryId,commit_sha:b,body:a});
          if(!evidence||checkArticle(a,evidence).length){
            skipped.add(articleHash(a,b));
            break;
          }
          store.putDraft(a,b);
          break;
        }
        case 'beginCheck':
          if(!slug(a)||!/^[a-f0-9]{64}$/.test(b))reject();
          if(!skipped.has(b))store.beginCheck(a,b);
          break;
        case 'acceptReview':
          if(!slug(a)||!/^[a-f0-9]{64}$/.test(b)||!skipped.has(b)&&!store.acceptReview(a,b,c,d))reject();
          break;
        case 'schedule': {
          if(skipped.has(b))break;
          const row=store.article(a,b);
          if(!row||articleHash(row.body,row.commit_sha)!==row.hash)reject();
          if(row.status!=='scheduled'&&!store.schedule(a,b,publicationTime(at,config)))reject();
          break;
        }
      }
    }
    const job=store.beginJob(role,{at,handoff:true});
    if(!job)reject();
    store.endJob(job,'complete',{at,handoff:true,operations:commands.length});
    return commands.length;
  });
}
