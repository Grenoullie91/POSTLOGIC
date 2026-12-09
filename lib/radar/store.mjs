import {DatabaseSync} from 'node:sqlite';
import {readFileSync,mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {articleAnalysis} from './analysis.mjs';
import {editorialKeys,makeProof,validProof} from './approval.mjs';
import {inScope} from './classification.mjs';
import {articleHash,defaultPublicationLimits,requiresEditorialReview,rules} from './editorial.mjs';
const schema=readFileSync(new URL('./schema.sql',import.meta.url),'utf8');
const parsed=row=>row?JSON.parse(row.payload):null;
const json=JSON.stringify;
const now=()=>new Date().toISOString();
const draftRow=row=>row?{...row,body:parsed(row),protocol:row.protocol?JSON.parse(row.protocol):null}:null;

export function openRadar(path,{keys=editorialKeys(),readOnly=false,controlReadOnly=false,controlPath}={}) {
  if(!readOnly&&path!==':memory:') mkdirSync(dirname(path),{recursive:true,mode:0o700});
  const db=new DatabaseSync(path,{readOnly});
  if(!readOnly)db.exec(schema);
  const controls=controlPath?new DatabaseSync(controlPath,{readOnly:controlReadOnly}):db;
  if(controlPath)controls.exec('PRAGMA busy_timeout=5000');
  const controlGet=(sql,...args)=>controls.prepare(sql).get(...args);
  const controlRun=(sql,...args)=>controls.prepare(sql).run(...args);
  const statement=sql=>db.prepare(sql);
  const get=(sql,...args)=>statement(sql).get(...args);
  const all=(sql,...args)=>statement(sql).all(...args);
  const run=(sql,...args)=>statement(sql).run(...args);
  const transactions=new Set();
  function transaction(work,database=db) {
    if(transactions.has(database))return work();
    database.exec('BEGIN IMMEDIATE');
    transactions.add(database);
    try {const result=work();database.exec('COMMIT');return result;}
    catch(error){database.exec('ROLLBACK');throw error;}
    finally{transactions.delete(database);}
  }
  const getSetting=(key,fallback)=>controlGet('SELECT value FROM radar_setting WHERE key=?',key)?.value??fallback;
  function set(key,value){controlRun('INSERT INTO radar_setting VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',key,String(value));}
  function verifiedPublication(row){
    if(!keys)return true;
    const evidence=articleAnalysis(store,row);
    return validProof(row,evidence,'check',keys.checked)&&validProof(row,evidence,'publish',keys.published);
  }
  const clearForPublication=row=>row.protocol?.method===rules&&row.protocol.risk==='clear'&&!requiresEditorialReview(row.body);
  const latestRevision=(slug,hash)=>get('SELECT hash FROM radar_article WHERE slug=? ORDER BY rowid DESC LIMIT 1',slug)?.hash===hash;
  const signedReview=row=>validProof(row,articleAnalysis(store,row),'check',keys?.checked);
  const dueArticles=at=>all(`SELECT a.*, NOT EXISTS (
    SELECT 1 FROM radar_article earlier WHERE earlier.slug=a.slug AND earlier.status IN ('published','superseded')
  ) AS first_publication FROM radar_article a JOIN radar_repository r ON r.id=a.repository
    WHERE a.status='scheduled' AND a.scheduled<=? AND r.active=1 AND json_extract(a.protocol,'$.hash')=a.hash
    AND json_extract(a.protocol,'$.passed')=1 AND NOT EXISTS (
      SELECT 1 FROM radar_article newer WHERE newer.slug=a.slug AND newer.rowid>a.rowid
      AND (newer.status='scheduled' OR newer.published IS NOT NULL)
    ) ORDER BY a.scheduled,a.updated,a.slug`,at).map(draftRow);
  function articles(status){
    return all(`SELECT a.* FROM radar_article a JOIN radar_repository r ON r.id=a.repository
      WHERE a.status=? AND r.active=1 ORDER BY a.published DESC,a.updated DESC`,status).map(draftRow).filter(row=>!['published','superseded'].includes(status)||verifiedPublication(row));
  }
  const editionRow=r=>r?{...parsed(r),revision:r.revision}:null;
  const store={
    transaction,
    close(){db.close();if(controls!==db)controls.close();},
    count:()=>get('SELECT count(*) AS n FROM radar_repository WHERE active=1').n,
    repositories:()=>all('SELECT payload FROM radar_repository WHERE active=1 ORDER BY id').map(parsed),
    repository:id=>parsed(get('SELECT payload FROM radar_repository WHERE id=? AND active=1',id)),
    observe(repo,{snapshot=true}={}) {
      return transaction(()=>{
        const old=parsed(get('SELECT payload FROM radar_repository WHERE id=?',repo.id));
        const latest=old&&Date.parse(old.checked)>Date.parse(repo.checked)?old:repo;
        const taken=get('SELECT id FROM radar_repository WHERE name=? AND id<>?',latest.name,repo.id);
        if(taken) run("UPDATE radar_repository SET name='retired:'||id,active=0 WHERE id=?",taken.id);
        if(old?.name!==latest.name&&old) run('INSERT OR REPLACE INTO radar_alias VALUES (?,?)',old.name,repo.id);
        run('INSERT OR REPLACE INTO radar_account VALUES (?,?,?)',latest.owner.id,latest.owner.handle,json(latest.owner));
        run(`INSERT INTO radar_repository VALUES (?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET
          name=excluded.name,owner=excluded.owner,active=1,payload=excluded.payload`,repo.id,latest.name,latest.owner.id,1,json(latest));
        if(snapshot) run(`INSERT INTO radar_snapshot VALUES (?,?,?,?) ON CONFLICT(repository,day) DO UPDATE SET at=excluded.at,payload=excluded.payload
          WHERE excluded.at>=radar_snapshot.at`,repo.id,repo.checked.slice(0,10),repo.checked,json(repo));
        if(snapshot) run('DELETE FROM radar_observation_gap WHERE repository=? AND day=?',repo.id,repo.checked.slice(0,10));
        return latest;
      });
    },
    inactive(id){run('UPDATE radar_repository SET active=0 WHERE id=?',id);},
    gap(id,at,status){run('INSERT OR REPLACE INTO radar_observation_gap VALUES (?,?,?,?)',id,at.slice(0,10),at,status);},
    profile(name){
      const repo=parsed(get(`SELECT payload FROM radar_repository WHERE name=? AND active=1
        UNION ALL SELECT r.payload FROM radar_alias a JOIN radar_repository r ON r.id=a.repository WHERE a.name=? AND r.active=1 LIMIT 1`,name,name));
      if(!repo) return null;
      return {repo,analysis:store.analysis(repo.id),history:store.history(repo.id,now(),30),posts:articles('published').filter(a=>a.repository===repo.id)};
    },
    history:(id,end,limit=400)=>all('SELECT at,payload FROM radar_snapshot WHERE repository=? AND at<=? ORDER BY at DESC LIMIT ?',id,end,limit).map(r=>({...parsed(r),at:r.at})),
    cache:path=>get('SELECT etag,at,payload FROM radar_api_cache WHERE path=?',path),
    remember:(path,etag,value)=>run('INSERT OR REPLACE INTO radar_api_cache VALUES (?,?,?,?)',path,etag,now(),json(value)),
    analysis:(id,commit)=>parsed(commit?get('SELECT payload FROM radar_analysis WHERE repository=? AND commit_sha=?',id,commit):
      get('SELECT payload FROM radar_analysis WHERE repository=? ORDER BY checked DESC, rowid DESC LIMIT 1',id)),
    saveAnalysis:(id,a)=>run(`INSERT INTO radar_analysis VALUES (?,?,?,?) ON CONFLICT(repository,commit_sha) DO UPDATE SET
      checked=excluded.checked,payload=excluded.payload
      WHERE NOT EXISTS (SELECT 1 FROM radar_article WHERE repository=excluded.repository AND commit_sha=excluded.commit_sha)
      AND json_array_length(excluded.payload,'$.files')>json_array_length(radar_analysis.payload,'$.files')`,id,a.commit,a.verified,json(a)),
    latest:()=>editionRow(get('SELECT * FROM radar_edition ORDER BY week DESC,revision DESC LIMIT 1')),
    prior:week=>editionRow(get('SELECT * FROM radar_edition WHERE week<? ORDER BY week DESC,revision DESC LIMIT 1',week)),
    edition:(week,revision)=>editionRow(revision?get('SELECT * FROM radar_edition WHERE week=? AND revision=?',week,revision):get('SELECT * FROM radar_edition WHERE week=? ORDER BY revision DESC LIMIT 1',week)),
    editionRevisions:week=>all('SELECT revision FROM radar_edition WHERE week=? ORDER BY revision DESC',week).map(row=>row.revision),
    editions:()=>all('SELECT week,max(revision) AS revision FROM radar_edition GROUP BY week ORDER BY week DESC LIMIT 52'),
    saveEdition(edition,{revision=false}={}){
      return transaction(()=>{
        const previous=store.edition(edition.week);
        if(previous&&!revision) return previous;
        const rev=(previous?.revision??0)+1;
        run('INSERT INTO radar_edition VALUES (?,?,?)',edition.week,rev,json(edition));
        return {...edition,revision:rev};
      });
    },
    putDraft(draft,commit) {
      const hash=articleHash(draft,commit);
      run(`INSERT OR IGNORE INTO radar_article(slug,hash,repository,commit_sha,status,updated,payload) VALUES (?,?,?,?,'drafted',?,?)`,draft.slug,hash,draft.repositoryId,commit,now(),json(draft));
      return store.article(draft.slug,hash);
    },
    article:(slug,hash)=>draftRow(get('SELECT * FROM radar_article WHERE slug=? AND hash=?',slug,hash)),
    confirmable(row){
      return Boolean(keys?.checked&&row?.status==='scheduled'&&row.scheduled&&latestRevision(row.slug,row.hash)&&
        row.protocol?.passed===true&&row.protocol.hash===row.hash&&clearForPublication(row)&&
        inScope(store.repository(row.repository))&&signedReview(row));
    },
    readyPortraits:at=>dueArticles(at).filter(row=>row.first_publication&&clearForPublication(row)&&
      inScope(store.repository(row.repository))&&signedReview(row)),
    articleIdentity:slug=>get('SELECT repository,commit_sha FROM radar_article WHERE slug=? ORDER BY updated DESC LIMIT 1',slug),
    hasEditorialRecord:id=>Boolean(get('SELECT 1 FROM radar_article WHERE repository=? LIMIT 1',id)),
    acceptReview(slug,hash,status,protocol){
      const row=store.article(slug,hash);
      if(!row||!protocol||protocol.hash!==hash||protocol.commit!==row.commit_sha||
          !['passed','needs_revision','blocked'].includes(status)||protocol.publishProof||
          protocol.method!==rules||!Array.isArray(protocol.findings))return false;
      if(status==='passed'&&(protocol.passed!==true||protocol.risk!=='clear'||protocol.findings.length||
          requiresEditorialReview(row.body)||!validProof({...row,protocol},articleAnalysis(store,row),'check',keys?.checked)))return false;
      if(status!=='passed'&&(protocol.passed!==false||protocol.checkProof))return false;
      if(row.status==='scheduled'||row.status===status)return json(row.protocol)===json(protocol);
      return Boolean(run("UPDATE radar_article SET status=?,protocol=?,updated=? WHERE slug=? AND hash=? AND status='checking'",
        status,json(protocol),now(),slug,hash).changes);
    },
    published:()=>articles('published'),
    previousPublications:()=>articles('superseded'),
    drafts:()=>all("SELECT * FROM radar_article WHERE status<>'published' ORDER BY updated DESC LIMIT 200").map(draftRow),
    currentDrafts:(at=now())=>all(`SELECT a.* FROM radar_article a WHERE a.rowid IN
      (SELECT max(rowid) FROM radar_article GROUP BY slug)
      AND a.status IN ('drafted','checking','needs_revision','passed')
      AND coalesce(json_extract(a.protocol,'$.retryAt'),'')<=? ORDER BY a.updated DESC LIMIT 8`,at).map(draftRow),
    allArticles:()=>all('SELECT * FROM radar_article ORDER BY updated DESC LIMIT 500').map(draftRow),
    beginCheck:(slug,hash)=>Boolean(run("UPDATE radar_article SET status='checking',updated=? WHERE slug=? AND hash=? AND status IN ('drafted','needs_revision','checking')",now(),slug,hash).changes),
    completeCheck(slug,hash,result,at){
      const row=store.article(slug,hash);
      if(!row||row.status!=='checking'||row.commit_sha!==result.commit)return false;
      const protocol={...result,hash,at};
      let passed=result.passed&&!result.findings.length;
      if(passed&&keys){
        protocol.checkProof=makeProof(row,articleAnalysis(store,row),protocol,'check',keys.checker);
        if(!protocol.checkProof||result.method!==rules||result.risk!=='clear'){
          passed=false;
          protocol.passed=false;
          protocol.findings=['The independent review authorization was unavailable.'];
        }
      }
      return Boolean(run(`UPDATE radar_article SET status=?,protocol=?,updated=? WHERE slug=? AND hash=? AND status='checking' AND commit_sha=?`,
        passed?'passed':result.blocked?'blocked':'needs_revision',json(protocol),at,slug,hash,result.commit).changes);
    },
    schedule(slug,hash,at){
      const row=store.article(slug,hash);
      if(!row||keys&&!validProof(row,articleAnalysis(store,row),'check',keys.checked))return false;
      return Boolean(run("UPDATE radar_article SET status='scheduled',scheduled=? WHERE slug=? AND hash=? AND status='passed' AND json_extract(protocol,'$.hash')=hash AND json_extract(protocol,'$.passed')=1",at,slug,hash).changes);
    },
    modelFault:()=>getSetting('model_budget_fault','0')==='1',
    tripModelFault:()=>set('model_budget_fault',1),
    paused:()=>getSetting('paused','0')==='1',
    assistantPaused:()=>getSetting('assistant_paused','0')==='1',
    pauseAssistant:value=>set('assistant_paused',Number(value)),
    pause:value=>set('paused',Number(value)),
    auto:()=>getSetting('auto','0')==='1',
    enable:value=>set('auto',Number(value)),
    publishDue(at,{automatic=false,limits=defaultPublicationLimits,isConfirmed,weeklySlot,translationApproval}={}) {
      return transaction(()=>{
        if(store.paused()||automatic&&!store.auto()) return [];
        const due=dueArticles(at);
        let usedWeeklySlot=weeklySlot===null||Boolean(weeklySlot&&get(`SELECT 1 FROM (
          SELECT min(published) AS first_published FROM radar_article
          WHERE status IN ('published','superseded') GROUP BY slug
        ) WHERE first_published>=? AND first_published<=? LIMIT 1`,weeklySlot,at));
        const priority=isConfirmed?new Set(due.filter(row=>isConfirmed(row.hash)&&store.confirmable(row)).map(row=>row.hash)):null;
        if(weeklySlot||priority?.size)due.sort((a,b)=>
          (weeklySlot?b.first_publication-a.first_publication:0)||
          (priority?Number(priority.has(b.hash))-Number(priority.has(a.hash)):0));
        const publishedSince=milliseconds=>get('SELECT count(*) AS total FROM radar_article WHERE published>? AND published<=?',
          new Date(Date.parse(at)-milliseconds).toISOString(),at).total;
        const remaining=Math.max(0,Math.min(limits.hour-publishedSince(3600000),limits.day-publishedSince(86400000)));
        const result=[];
        for(const candidate of due){
          if(result.length>=remaining)break;
          if(weeklySlot!==undefined&&candidate.first_publication&&(usedWeeklySlot||!keys?.checked))continue;
          if(automatic&&!clearForPublication(candidate))continue;
          if(articleHash(candidate.body,candidate.commit_sha)!==candidate.hash||!inScope(store.repository(candidate.repository))) continue;
          const protocol={...candidate.protocol};
          const evidence=keys||translationApproval?articleAnalysis(store,candidate):null;
          if(translationApproval){
            const approval=evidence&&translationApproval(candidate,evidence);
            if(!approval?.content)continue;
            protocol.bilingual=approval.content;
          }
          if(keys){
            if(!validProof(candidate,evidence,'check',keys.checked))continue;
            protocol.publishProof=makeProof(candidate,evidence,protocol,'publish',keys.publisher,at);
            if(!protocol.publishProof)continue;
          }
          run("UPDATE radar_article SET status='superseded' WHERE slug=? AND status='published'",candidate.slug);
          run("UPDATE radar_article SET status='published',published=?,protocol=? WHERE slug=? AND hash=? AND status='scheduled'",at,json(protocol),candidate.slug,candidate.hash);
          if(candidate.first_publication)usedWeeklySlot=true;
          result.push(candidate);
        }
        return result;
      });
    },
    withdraw(slug,hash,reason){
      transaction(()=>{
        const current=store.article(slug,hash);
        if(current?.status!=='published') return;
        run("UPDATE radar_article SET status='blocked',protocol=? WHERE slug=? AND hash=?",json({...current.protocol,withdrawn:reason}),slug,hash);
        const previous=get("SELECT hash FROM radar_article WHERE slug=? AND status='superseded' ORDER BY published DESC LIMIT 1",slug);
        if(previous) run("UPDATE radar_article SET status='published' WHERE slug=? AND hash=?",slug,previous.hash);
      });
    },
    beginJob(job,settings){
      return transaction(()=>{
        // The systemd worker is stopped after 24 minutes and all production workers share a host lock.
        run("UPDATE radar_run SET status='abandoned',ended=? WHERE status='running' AND started<?",now(),new Date(Date.now()-30*60000).toISOString());
        const inserted=run("INSERT OR IGNORE INTO radar_run(job,started,status,payload) VALUES (?,?,'running',?)",job,now(),json(settings));
        return inserted.changes?inserted.lastInsertRowid:0;
      });
    },
    endJob:(id,status,payload)=>run('UPDATE radar_run SET ended=?,status=?,payload=? WHERE id=?',now(),status,json(payload),id),
    runs:()=>all('SELECT * FROM radar_run ORDER BY id DESC LIMIT 25').map(row=>({...row,details:parsed(row)})),
    reserve({at,dayStart,dayLimit,requestLimit,weekStart,monthStart,weekLimit,monthLimit,totalMonthLimit,pool,article,articleLimit,model,operation,cost,onBlocked}){
      return transaction(()=>{
        const spent=(where,...args)=>controlGet('SELECT coalesce(sum(coalesce(actual,reserved)),0) AS n FROM radar_usage WHERE '+where,...args).n;
        if(requestLimit!==undefined&&controlGet('SELECT count(*) AS n FROM radar_usage WHERE operation=? AND at>=?',operation,dayStart).n>=requestLimit)return 0;
        if(dayLimit!==undefined&&spent('operation=? AND at>=?',operation,dayStart)+cost>dayLimit)return 0;
        const period=pool==='assistant'?"at>=? AND operation='assistant'":pool==='editorial'?"at>=? AND operation<>'assistant'":'at>=?';
        const weekly=weekLimit!==undefined&&spent(period,weekStart)+cost>weekLimit;
        const monthly=spent(period,monthStart)+cost>monthLimit||
          totalMonthLimit!==undefined&&spent('at>=?',monthStart)+cost>totalMonthLimit;
        const project=spent('article=? AND at>=?',article,monthStart)+cost>articleLimit;
        if(weekly||monthly||project){
          onBlocked?.(monthly?'monthly':weekly?'weekly':'project');
          return 0;
        }
        return controlRun('INSERT INTO radar_usage(at,article,model,operation,reserved) VALUES (?,?,?,?,?)',at,article,model,operation,cost).lastInsertRowid;
      },controls);
    },
    record:(id,actual,input,output)=>controlRun('UPDATE radar_usage SET actual=?,input_tokens=?,output_tokens=? WHERE id=? AND actual IS NULL',actual,input,output,id),
    spendSince:(date,operation)=>controlGet('SELECT coalesce(sum(coalesce(actual,reserved)),0) AS total FROM radar_usage WHERE at>=? AND operation=?',date,operation)?.total??0,
    chargesBefore:(article,at)=>controlGet(`SELECT count(*) AS requests,coalesce(sum(actual),0) AS confirmed,
      coalesce(sum(CASE WHEN actual IS NULL THEN reserved ELSE 0 END),0) AS pending
      FROM radar_usage WHERE article=? AND at<=? AND operation IN ('verify','write','revise')`,article,at),
    usage:()=>controls.prepare('SELECT * FROM radar_usage ORDER BY id DESC LIMIT 80').all(),
  };
  return store;
}
