import {createHash,randomBytes,randomUUID} from 'node:crypto';

export const kinds=['article','experiment','repository','campus'];
export const states=['received','review','changes','accepted','declined'];
export const referencePattern=/^PL-[A-F0-9]{20}$/;
export const fieldLimits={title:140,description:1800,contact:120,email:254,credit:140,affiliation:180,
  links:2500,manuscript:12000,repository:350,relationship:16};
const tokenPattern=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const emailPattern=/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;
const limitText=(value,limit)=>typeof value==='string'?value.slice(0,limit):'';

export function contributionValues(body){
  return {
    ...Object.fromEntries(Object.entries(fieldLimits).map(([field,limit])=>[field,limitText(body[field],limit+1)])),
    token:tokenPattern.test(body.token)?body.token:randomUUID(),
    kind:kinds.includes(body.kind)?body.kind:'campus',
    language:body.language==='de'?'de':'en',
    sourceLanguage:body.sourceLanguage==='de'?'de':'en',
  };
}

function httpsURL(value){
  try{
    const url=new URL(value);
    return url.protocol==='https:'&&!url.username&&!url.password?url:null;
  }catch{return null;}
}

export function validateContribution(body){
  const values=contributionValues(body);
  const fields=Object.keys(fieldLimits);
  const outsideLimit=fields.find(field=>values[field].length>fieldLimits[field]||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(values[field]));
  if(outsideLimit)return {error:'length',field:outsideLimit,values};
  for(const field of fields)values[field]=values[field].trim();
  if(!kinds.includes(body.kind))return {error:'kind',field:'kind',values};
  for(const field of ['title','description','contact'])if(!values[field])return {error:'required',field,values};
  if(!emailPattern.test(values.email))return {error:'email',field:'email',values};
  const links=values.links.split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
  if(links.length>10||links.some(link=>!httpsURL(link)))return {error:'links',field:'links',values};
  if(values.kind==='repository'){
    const url=httpsURL(values.repository);
    if(!url||url.host!=='github.com'||url.search||url.hash||!/^\/[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+\/?$/.test(url.pathname))
      return {error:'repository',field:'repository',values};
    if(!['maintainer','contributor','reader'].includes(values.relationship))return {error:'relationship',field:'relationship',values};
    values.repository=url.origin+url.pathname.replace(/\/$/,'');
  }else{
    values.repository='';
    values.relationship='';
  }
  if(!tokenPattern.test(body.token)||body.website)return {error:'form',values:{...values,token:randomUUID()}};
  return {values};
}

export function contributionStore(db,localization){
  db.exec(`
    CREATE TABLE IF NOT EXISTS contributions (
      ref TEXT PRIMARY KEY, token TEXT NOT NULL UNIQUE, content_hash TEXT NOT NULL,
      kind TEXT NOT NULL, received TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'received',
      archived INTEGER NOT NULL DEFAULT 0, original TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS contribution_queue ON contributions(archived,status,kind,received);
    CREATE TABLE IF NOT EXISTS contribution_history (
      seq INTEGER PRIMARY KEY, ref TEXT NOT NULL REFERENCES contributions(ref),
      at TEXT NOT NULL, status TEXT NOT NULL, action TEXT NOT NULL, note TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS contribution_drafts (
      ref TEXT PRIMARY KEY REFERENCES contributions(ref), source_hash TEXT NOT NULL,
      updated TEXT NOT NULL, title TEXT NOT NULL, text TEXT NOT NULL, credit TEXT NOT NULL,
      language TEXT NOT NULL, attribution_confirmed INTEGER NOT NULL DEFAULT 0
    );
  `);
  const query=sql=>db.prepare(sql);
  const hash=v=>createHash('sha256').update(v).digest('hex');
  const existing=query('SELECT ref,content_hash FROM contributions WHERE token=?');
  const append=query('INSERT INTO contribution_history(ref,at,status,action,note) VALUES(?,?,?,?,?)');
  function transaction(work){
    db.exec('BEGIN IMMEDIATE');
    try{const result=work();db.exec('COMMIT');return result;}
    catch(error){db.exec('ROLLBACK');throw error;}
  }
  const parse=row=>({...row,original:JSON.parse(row.original)});
  const workingDraft=query('SELECT * FROM contribution_drafts WHERE ref=?');
  const jobId=ref=>'guest:'+ref;
  const enqueueDraft=(ref,at)=>{
    const draft=workingDraft.get(ref);
    if(draft)localization.enqueue({id:jobId(ref),lang:draft.language,visibility:'private',
      strings:{title:draft.title,manuscript:draft.text}},at);
  };
  return {
    add({token,...values},admit){
      return transaction(()=>{
        const original=JSON.stringify(values),digest=hash(original),prior=existing.get(token);
        if(prior)return prior.content_hash===digest?{ref:prior.ref,created:false}:{conflict:true};
        if(!admit())return {limited:true};
        const ref='PL-'+randomBytes(10).toString('hex').toUpperCase(),at=new Date().toISOString();
        query('INSERT INTO contributions(ref,token,content_hash,kind,received,original) VALUES(?,?,?,?,?,?)')
          .run(ref,token,digest,values.kind,at,original);
        append.run(ref,at,'received','submitted','');
        return {ref,created:true};
      });
    },
    list({kind,status,archived,offset}){
      return query(`SELECT ref,kind,received,status,json_extract(original,'$.title') AS title
        FROM contributions WHERE archived=? AND (?='' OR status=?) AND (?='' OR kind=?)
        ORDER BY received DESC,ref DESC LIMIT 51 OFFSET ?`).all(archived?1:0,status,status,kind,kind,offset);
    },
    get(ref){
      const row=query('SELECT * FROM contributions WHERE ref=?').get(ref);
      if(!row)return null;
      return {...parse(row),history:query('SELECT at,status,action,note FROM contribution_history WHERE ref=? ORDER BY seq').all(ref),
        draft:workingDraft.get(ref),translation:localization.status(jobId(ref))};
    },
    decide(ref,body){
      const row=query('SELECT * FROM contributions WHERE ref=?').get(ref);
      if(!row)return false;
      const at=new Date().toISOString(),note=limitText(body.note,4001).trim();
      if(note.length>4000)return false;
      const action=body.action??'decision';
      return transaction(()=>{
        if(action==='archive'||action==='restore'){
          query('UPDATE contributions SET archived=? WHERE ref=?').run(action==='archive'?1:0,ref);
          if(action==='restore'&&row.status==='accepted')enqueueDraft(ref,at);
          else localization.deactivate(jobId(ref));
          append.run(ref,at,row.status,action,note);
          return true;
        }
        if(row.archived)return false;
        if(action==='retry-translation')return row.status==='accepted'&&localization.retry(jobId(ref),at);
        if(action==='draft'){
          if(row.status!=='accepted')return false;
          const title=limitText(body.title,141).trim(),text=limitText(body.manuscript,12001).trim(),credit=limitText(body.credit,141).trim();
          if(!title||title.length>140||!text||text.length>12000||credit.length>140)return false;
          const language=body.language==='de'?'de':'en';
          query(`INSERT INTO contribution_drafts VALUES(?,?,?,?,?,?,?,?)
            ON CONFLICT(ref) DO UPDATE SET updated=excluded.updated,title=excluded.title,text=excluded.text,
              credit=excluded.credit,language=excluded.language,attribution_confirmed=excluded.attribution_confirmed`)
            .run(ref,row.content_hash,at,title,text,credit,language,body.confirmed==='yes'?1:0);
          enqueueDraft(ref,at);
          append.run(ref,at,row.status,'working draft saved',note);
          return true;
        }
        if(action!=='decision'||!states.includes(body.status))return false;
        query('UPDATE contributions SET status=? WHERE ref=?').run(body.status,ref);
        if(body.status==='accepted'){
          const original=JSON.parse(row.original);
          query('INSERT OR IGNORE INTO contribution_drafts VALUES(?,?,?,?,?,?,?,0)')
            .run(ref,row.content_hash,at,original.title,original.manuscript||original.description,original.credit,original.sourceLanguage??original.language);
          enqueueDraft(ref,at);
        }else localization.deactivate(jobId(ref));
        append.run(ref,at,body.status,'decision',note);
        return true;
      });
    },
  };
}
