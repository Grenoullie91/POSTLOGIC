import {classifyRepository,inScope} from './classification.mjs';
import {createHash} from 'node:crypto';
import {repoName, normaliseRepository, releaseRecords, shaPattern} from './model.mjs';
import {searchQuery} from './github.mjs';

export async function discover(store,github,config,at) {
  const candidates=new Map(), reports=[],exclude=new Set(config.exclude.map(x=>x.toLowerCase()));
  const curatedIds=new Set();
  function add(data,category,curated=null){
    if(exclude.has(data?.full_name?.toLowerCase())) return;
    const item=normaliseRepository(data,category,at);
    if(!item||item.archived||item.fork&&!curated?.forkReason) return;
    item.classification=classifyRepository(item,{curated:Boolean(curated)});
    if(!inScope(item)&&!store.repository(item.id))return;
    item.exception=curated?.forkReason??null;
    if(candidates.has(item.id)&&!curated) return;
    if(curated)curatedIds.add(item.id);
    const old=store.repository(item.id);
    // A transfer must not inherit the previous owner's biography or repository license URL.
    if(old?.name===item.name&&old.owner.id===item.owner.id) {
      item.owner.displayName=old.owner.displayName;
      if(old.license.id===item.license.id&&old.license.url) item.license=old.license;
      item.releases=old.releases;
      item.releaseChecked=old.releaseChecked??null;
      item.languages=old.languages;
    }
    candidates.set(item.id,item);
  }
  for(const curated of config.curated){
    if(!repoName.test(curated.name)) continue;
    try{add(await github.get('/repos/'+curated.name,{cache:true,optional:true}),curated.category,curated);}
    catch(error){reports.push({name:curated.name,status:error.status??'unavailable'});}
  }
  const perPage=Math.min(100,Math.ceil(config.target/config.searches.length)+6);
  for(const rule of config.searches){
    const query=searchQuery(rule);
    for(let page=1;page<=Math.min(rule.pages??1,10);page++){
      try{
        const params=new URLSearchParams({q:query,per_page:String(perPage),page:String(page)});
        const result=await github.get('/search/repositories?'+params);
        reports.push({query,page,count:result.items.length,incomplete:result.incomplete_results===true,total:result.total_count});
        for(const item of result.items) add(item,rule.category);
        if(result.items.length<perPage) break;
      } catch(error) {
        reports.push({query,page,status:error.status??'unavailable',retryAt:error.retryAt??null});
        break;
      }
    }
  }
  const before=store.repositories().filter(inScope).length;
  let slots=Math.max(0,config.target-before);
  for(const repo of candidates.values()){
    const tracked=store.repository(repo.id);
    if(tracked||slots>0||curatedIds.has(repo.id)){
      store.observe(repo);
      if(!tracked&&inScope(repo))slots=Math.max(0,slots-1);
    }
  }
  return {at,discovered:candidates.size,tracked:store.count(),reports};
}

export async function snapshot(store,github,config,at,maxCount) {
  const collection=store.repositories().sort((a,b)=>a.checked.localeCompare(b.checked)||a.id-b.id).slice(0,maxCount);
  let saved=0, failed=0;
  for(const r of collection){
    try{
      const data=await github.get('/repositories/'+r.id,{cache:true,optional:true});
      const updated=normaliseRepository(data,r.category,at);
      if(!updated){store.gap(r.id,at,'No longer returned as public');store.inactive(r.id);continue;}
      if(updated.owner.id===r.owner.id) updated.owner.displayName=r.owner.displayName;
      if(updated.name===r.name&&updated.license.id===r.license.id&&r.license.url) updated.license=r.license;
      updated.classification=classifyRepository(updated,{curated:config.curated?.some(c=>c.name.toLowerCase()===updated.name.toLowerCase())});
      updated.exception=r.exception;updated.releases=r.releases;updated.releaseChecked=r.releaseChecked??null;updated.languages=r.languages;
      store.observe(updated);saved++;
    }catch(error){
      store.gap(r.id,at,'Request did not return data');failed++;
      if([403,429].includes(error.status)) break;
    }
  }
  return {at,attempted:saved+failed,saved,failed};
}

export async function analyzeRepository(store,github,repo,configured=[],at=new Date().toISOString()) {
  const base='/repos/'+repo.name;
  const metadata=await github.get(base,{cache:true,optional:true});
  if(!metadata||metadata.id!==repo.id||metadata.private!==false||metadata.visibility&&metadata.visibility!=='public'){
    store.inactive(repo.id);return null;
  }
  const branch=metadata.default_branch.split('/').map(encodeURIComponent).join('/');
  const commitData=await github.get(base+'/git/ref/heads/'+branch,{cache:true,limit:45000});
  const commit=commitData.object?.sha;
  if(!shaPattern.test(commit)) return null;
  const known=store.analysis(repo.id,commit);
  if(known?.files.some(f=>f.kind==='code')) return known;
  const profile=await github.get('/users/'+metadata.owner.login,{optional:true,cache:true,limit:65000});
  const license=await github.get(base+'/license?ref='+commit,{optional:true,cache:true,limit:180000});
  async function bounded(path,options){
    try {return await github.get(path,options);}
    catch(error){if(error.status===413)return null;throw error;}
  }
  const releases=await bounded(base+'/releases?per_page=8',{optional:true,cache:true,limit:220000});
  const languages=await github.get(base+'/languages',{optional:true,cache:true,limit:45000});
  const updated=normaliseRepository(metadata,repo.category,at,profile,license,releases);
  updated.exception=repo.exception;updated.languages=languages?Object.keys(languages).slice(0,20):null;
  if(updated.license.url&&license?.path) updated.license.url=updated.url+'/blob/'+commit+'/'+license.path.split('/').map(encodeURIComponent).join('/');
  const files=[];
  let remaining=28000;
  function collect(file,kind){
    if(!file?.path||file.encoding!=='base64'||file.type&&file.type!=='file'||file.size>70000||remaining<400) return;
    const raw=Buffer.from(file.content??'','base64');
    if(raw.includes(0)||raw.length>70000) return;
    const text=raw.toString('utf8').slice(0,Math.min(kind==='license'?2400:8500,remaining));
    if(!text.trim()) return;
    remaining-=text.length;
    const path=file.path.split('/').map(encodeURIComponent).join('/');
    files.push({id:'E'+(files.length+1),path:file.path,kind,url:updated.url+'/blob/'+commit+'/'+path,text,
      bodyHash:createHash('sha256').update(raw).digest('hex')});
  }
  collect(await bounded(base+'/readme?ref='+commit,{optional:true,cache:true,limit:115000}),'project');
  collect(license,'license');
  const licenseEvidence=files.find(item=>item.kind==='license');
  if(licenseEvidence){
    const fileId=license.license?.spdx_id;
    const detected=fileId&&fileId!=='NOASSERTION'?fileId:null;
    updated.license.file={url:licenseEvidence.url,hash:licenseEvidence.bodyHash,commit,checked:at,detected};
    updated.license.status=detected&&updated.license.id&&detected!==updated.license.id?'Conflicting license metadata':'License text retrieved';
  }
  updated.classification=classifyRepository(updated,{curated:repo.classification?.reason?.includes('configured editorial selection')});
  store.observe(updated);
  const root=await bounded(base+'/contents?ref='+commit,{optional:true,cache:true,limit:250000});
  const visible=(Array.isArray(root)?root:[]).filter(x=>x.type==='file'&&x.size<68000);
  const safePath=/^[\w. -]+(?:\/[\w. -]+)*$/;
  const options=[...configured,...visible.filter(f=>/^(?:pyproject\.toml|Cargo\.toml|package\.json|Makefile|go\.mod|flake\.nix)$/i.test(f.path)).map(f=>f.path)];
  for(const path of [...new Set(options)].slice(0,4)) {
    if(!safePath.test(path)||path.split('/').some(x=>x==='..'||x==='.')||remaining<400) continue;
    const response=await bounded(base+'/contents/'+path.split('/').map(encodeURIComponent).join('/')+'?ref='+commit,{optional:true,cache:true,limit:115000});
    collect(response,/\.(?:md|rst|txt)$/i.test(path)?'project':'code');
  }
  const analysis={repository:updated.name,commit,verified:at,repoId:updated.id,attribution:updated.owner,contributors:updated.url+'/graphs/contributors',
    license:updated.license,files,root:visible.map(x=>x.path).slice(0,24),releases:updated.releases,
    summary:files.some(f=>f.kind==='code')?'A pinned source sample and published project documentation are available to inspect.':'A pinned documentation sample is available.',
    rubric:{utility:null,relevance:null},grade:'static source collection'};
  store.saveAnalysis(repo.id,analysis);return analysis;
}


export async function collectReleases(store,github,at,count) {
  const oldest=store.repositories().filter(r=>!r.archived)
    .sort((a,b)=>(a.releaseChecked??'').localeCompare(b.releaseChecked??'')||a.id-b.id).slice(0,count);
  let recorded=0, failed=0;
  for(const repo of oldest){
    try {
      const result=await github.get('/repos/'+repo.name+'/releases?per_page=8',{cache:true,optional:true,limit:350000});
      if(!Array.isArray(result)){failed++;continue;}
      store.observe({...repo,releases:releaseRecords(result),releaseChecked:at},{snapshot:false});
      recorded++;
    }catch(error){failed++;if([403,429].includes(error.status))break;}
  }
  return {recorded,failed};
}
