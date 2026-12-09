import {createHash,randomUUID} from 'node:crypto';

const text=value=>typeof value==='string'&&value.trim();
const version=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const sourcePayload=strings=>JSON.stringify(Object.fromEntries(
  Object.entries(strings).sort(([a],[b])=>a.localeCompare(b,'en'))));
const sourceVersion=(document,source=sourcePayload(document.strings))=>version({
  lang:document.lang,visibility:document.visibility,source,sourceRevision:document.sourceRevision??'',
});

const protectedParts=value=>value.match(/```[\s\S]*?```|`[^`\n]+`|https?:\/\/[^\s<>()]+|\b10\.\d{4,9}\/[^\s<>()]+|\b[a-f0-9]{12,64}\b/g)??[];
export function validTranslation(strings,result){
  if(!result||Array.isArray(result)||Object.keys(result).length!==Object.keys(strings).length)return false;
  return Object.entries(strings).every(([key,original])=>Object.hasOwn(result,key)&&text(result[key])&&
    result[key].length<=Math.max(8000,original.length*4)&&
    JSON.stringify(protectedParts(result[key]).sort())===JSON.stringify(protectedParts(original).sort()));
}

function articleAnnotations(article){
  const entries=[];
  const fields=(prefix,object,names)=>{for(const name of names)entries.push([prefix+'.'+name,object,name]);};
  if(article.journalFigure){
    fields('figure',article.journalFigure,['title','caption']);
    article.journalFigure.parts.forEach((part,i)=>fields('figure.parts.'+i,part,['label','detail']));
  }
  if(article.localizedEvidence)fields('evidence',article.localizedEvidence,['claim','location','scope','conditions','limits','type']);
  return entries;
}

export function extractArticle(article){
  const strings={};
  const add=(path,value)=>{if(text(value))strings[path]=value;};
  for(const field of ['title','summary','heroAlt','heroCaption','briefingNotes'])add(field,article[field]);
  for(const [i,section] of article.sections.entries()){
    add('section.'+i+'.heading',section.heading);
    for(const [j,paragraph] of section.paragraphs.entries())add('section.'+i+'.paragraph.'+j,paragraph);
  }
  for(const field of ['title','disclosure'])add('video.'+field,article.video?.[field]);
  for(const field of ['alt','caption'])add('artwork.'+field,article.artwork?.[field]);
  for(const [index,entry] of (article.journalVersions??[]).entries())add('history.'+index+'.note',entry.note);
  for(const [path,object,name] of articleAnnotations(article))add(path,object[name]);
  return strings;
}

export function applyArticleTranslation(article,translated){
  const merged=structuredClone(article);
  const target=(key,value)=>translated[key]??value;
  for(const field of ['title','summary','heroAlt','heroCaption','briefingNotes'])merged[field]=target(field,article[field]);
  for(const [i,section] of merged.sections.entries()){
    section.heading=target('section.'+i+'.heading',section.heading);
    section.paragraphs=section.paragraphs.map((p,j)=>target('section.'+i+'.paragraph.'+j,p));
  }
  for(const list of [['video','title','disclosure'],['artwork','alt','caption']]){
    const [entity,...fields]=list;
    if(merged[entity])for(const field of fields)merged[entity][field]=target(entity+'.'+field,merged[entity][field]);
  }
  for(const [index,entry] of (merged.journalVersions??[]).entries())entry.note=target('history.'+index+'.note',entry.note);
  for(const [path,object,name] of articleAnnotations(merged))object[name]=target(path,object[name]);
  return merged;
}

export function translationQueue(db){
  db.exec(`
    CREATE TABLE IF NOT EXISTS localization_jobs (
      id TEXT NOT NULL, revision TEXT NOT NULL, lang TEXT NOT NULL, visibility TEXT NOT NULL, target TEXT NOT NULL,
      source TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'waiting', updated TEXT NOT NULL, attempt TEXT,
      suggestion TEXT, reviewed TEXT, reason TEXT, PRIMARY KEY(id,revision)
    );
    CREATE TABLE IF NOT EXISTS localization_heads (
      id TEXT PRIMARY KEY, revision TEXT NOT NULL, FOREIGN KEY(id,revision) REFERENCES localization_jobs(id,revision)
    );
    CREATE TABLE IF NOT EXISTS localization_releases (
      id TEXT NOT NULL, revision TEXT NOT NULL, action TEXT NOT NULL CHECK(action IN ('publish','withdraw')),
      stamp TEXT NOT NULL, digest TEXT, content TEXT,
      FOREIGN KEY(id,revision) REFERENCES localization_jobs(id,revision)
    );
    CREATE INDEX IF NOT EXISTS localization_releases_source ON localization_releases(id,revision);

  `);
  const query=sql=>db.prepare(sql);
  const job=(id,revision)=>query('SELECT * FROM localization_jobs WHERE id=? AND revision=?').get(id,revision);
  const released=(id,revision)=>query('SELECT action,stamp,digest,content FROM localization_releases WHERE id=? AND revision=? ORDER BY rowid DESC LIMIT 1').get(id,revision);
  const isMatchingPublic=(document,revision)=>document?.visibility==='public'&&Boolean(document.sourceRevision)&&sourceVersion(document)===revision;
  const current=id=>query('SELECT revision FROM localization_heads WHERE id=?').get(id)?.revision;
  function runBatch(items,apply){
    if(!Array.isArray(items)||!items.length||items.length>20||
      items.some(item=>!item||typeof item.id!=='string'||!/^article:[a-z0-9-]+$/.test(item.id)||!item.revision)||
      new Set(items.map(item=>item.id)).size!==items.length)return false;
    db.exec('BEGIN IMMEDIATE');
    try{
      if(!items.every(apply)){db.exec('ROLLBACK');return false;}
      db.exec('COMMIT');
      return true;
    }catch(error){db.exec('ROLLBACK');throw error;}
  }
  const queue={
    reviewArticleBatch(items,at){
      return runBatch(items,item=>job(item.id,item.revision)?.visibility==='public'&&
        queue.review(item.id,item.revision,item.translation,at));
    },
    publishArticleBatch(items,getSource,at){
      return runBatch(items,item=>queue.publish(getSource(item.id),item.revision,item.digest,at));
    },
    retireStaging(active){
      const ids=new Set(active);
      for(const row of query("SELECT id FROM localization_heads WHERE id LIKE 'pair:%' OR id LIKE 'draft:%'").all())
        if(!ids.has(row.id))queue.deactivate(row.id);
    },
    deactivate(id){query('DELETE FROM localization_heads WHERE id=?').run(id);},
    enqueue({id,lang,visibility,strings,sourceRevision=''},at){
      if(!['en','de'].includes(lang)||!['public','private'].includes(visibility)||
        !id||!Object.keys(strings).length||!Object.values(strings).every(text))throw Error('Invalid translation source');
      const source=sourcePayload(strings);
      const revision=sourceVersion({lang,visibility,sourceRevision},source);
      query('INSERT OR IGNORE INTO localization_jobs (id,revision,lang,visibility,target,source,updated) VALUES(?,?,?,?,?,?,?)')
        .run(id,revision,lang,visibility,lang==='en'?'de':'en',source,at);
      query('INSERT INTO localization_heads VALUES(?,?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision WHERE revision<>excluded.revision')
        .run(id,revision);
      return {id,revision};
    },
    claim({at,local=false}){
      const expired=new Date(Date.parse(at)-15*60_000).toISOString();
      const attempt=randomUUID();
      const row=query(`UPDATE localization_jobs SET status='running',updated=?,attempt=?,reason=NULL WHERE (id,revision)=(
        SELECT j.id,j.revision FROM localization_jobs j JOIN localization_heads h USING(id,revision)
        WHERE (j.status='waiting' OR (j.status='running' AND j.updated<?)) AND (? OR j.visibility='public')
        ORDER BY CASE WHEN j.id LIKE 'guest:%' THEN 0 WHEN j.id LIKE 'article:%' THEN 1 WHEN j.id LIKE 'pair:%' THEN 2 ELSE 3 END,j.updated,j.id LIMIT 1)
        RETURNING id,revision,lang,target,source,attempt`).get(at,attempt,expired,Number(local));
      return row?{id:row.id,revision:row.revision,lang:row.lang,target:row.target,attempt:row.attempt,strings:JSON.parse(row.source)}:null;
    },
    finish(work,result,at,reason='invalid-structure'){
      const row=job(work.id,work.revision);
      if(!row||row.status!=='running'||row.attempt!==work.attempt||current(work.id)!==work.revision)return false;
      const original=JSON.parse(row.source);
      const valid=validTranslation(original,result);
      if(valid){
        const previous=query(`SELECT source,reviewed FROM localization_jobs
          WHERE id=? AND revision<>? AND lang=? AND visibility=? AND status='ready'
          ORDER BY updated DESC,rowid DESC LIMIT 1`).get(row.id,row.revision,row.lang,row.visibility);
        if(previous){
          const previousOriginal=JSON.parse(previous.source), previousReview=JSON.parse(previous.reviewed);
          result={...result};
          for(const [key,value] of Object.entries(original)){
            if(value===previousOriginal[key]&&Object.hasOwn(previousReview,key))result[key]=previousReview[key];
          }
        }
      }
      const saved=query(`UPDATE localization_jobs SET status=?,suggestion=?,reason=?,updated=?,attempt=NULL
          WHERE id=? AND revision=? AND attempt=? AND revision=(SELECT revision FROM localization_heads WHERE id=?)`)
        .run(valid?'review':'failed',valid?JSON.stringify(result):null,valid?null:reason,at,work.id,work.revision,work.attempt,work.id);
      return valid&&saved.changes===1;
    },
    retry(id,at){
      return query(`UPDATE localization_jobs SET status='waiting',attempt=NULL,updated=?,reason=NULL
        WHERE id=? AND revision=(SELECT revision FROM localization_heads WHERE id=?) AND status='failed'`).run(at,id,id).changes===1;
    },
    saveEditorialDraft(id,revision,result,at){
      const row=job(id,revision);
      if(!row||current(id)!==revision||!validTranslation(JSON.parse(row.source),result))return false;
      return query(`UPDATE localization_jobs SET status='review',suggestion=?,updated=?,attempt=NULL,reason=NULL
        WHERE id=? AND revision=? AND revision=(SELECT revision FROM localization_heads WHERE id=?)`)
        .run(JSON.stringify(result),at,id,revision,id).changes===1;
    },
    review(id,revision,result,at){
      const row=job(id,revision);
      if(!row||current(id)!==revision||!validTranslation(JSON.parse(row.source),result))return false;
      return query(`UPDATE localization_jobs SET status='ready',reviewed=?,updated=?,attempt=NULL,reason=NULL
        WHERE id=? AND revision=? AND revision=(SELECT revision FROM localization_heads WHERE id=?)`)
        .run(JSON.stringify(result),at,id,revision,id).changes===1;
    },
    approved(id,revision){
      const row=job(id,revision);
      return row?.status==='ready'?JSON.parse(row.reviewed):null;
    },
    publicationAction(document){
      return released(document.id,sourceVersion(document))?.action??null;
    },
    publishedTranslation(document){
      if(document.visibility!=='public'||!document.sourceRevision)return null;
      const release=released(document.id,sourceVersion(document));
      return release?.action==='publish'?JSON.parse(release.content):null;
    },
    publish(document,revision,digest,at){
      if(!isMatchingPublic(document,revision))return false;
      const row=job(document.id,revision);
      if(!row?.reviewed||version(row.reviewed)!==digest)return false;
      return query(`INSERT INTO localization_releases (id,revision,action,stamp,digest,content)
        SELECT j.id,j.revision,'publish',?,?,j.reviewed FROM localization_jobs j JOIN localization_heads h USING(id,revision)
        WHERE j.id=? AND j.revision=? AND j.visibility='public' AND j.status='ready' AND j.reviewed=?`)
        .run(at,digest,document.id,revision,row.reviewed).changes===1;
    },
    withdraw(document,revision,at){
      if(!isMatchingPublic(document,revision))return false;
      return query(`INSERT INTO localization_releases (id,revision,action,stamp)
        SELECT id,revision,'withdraw',? FROM localization_releases
        WHERE id=? AND revision=? AND action='publish' AND rowid=(
          SELECT MAX(rowid) FROM localization_releases WHERE id=? AND revision=?)`)
        .run(at,document.id,revision,document.id,revision).changes===1;
    },
    status(id){
      const row=job(id,current(id)??'');
      return row?{target:row.target,status:row.status,revision:row.revision,
        suggestion:row.suggestion?JSON.parse(row.suggestion):null}:null;
    },
    detail(id){
      const row=job(id,current(id)??'');
      const release=row?released(row.id,row.revision):null;
      return row?{id:row.id,revision:row.revision,lang:row.lang,target:row.target,visibility:row.visibility,
        status:row.status,reason:row.reason,strings:JSON.parse(row.source),
        reviewDigest:row.status==='ready'&&row.reviewed?version(row.reviewed):null,
        publishedAt:release?.action==='publish'?release.stamp:null,
        translation:JSON.parse((row.status==='ready'?row.reviewed:row.suggestion)??'{}')}:null;
    },
    list(){
      return query(`SELECT j.id,j.revision,j.lang,j.visibility,j.target,j.status,j.updated,j.reason
        FROM localization_jobs j JOIN localization_heads h USING(id,revision) ORDER BY j.updated,j.id`).all();
    },
  };
  return queue;
}
