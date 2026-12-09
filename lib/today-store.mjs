import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {dirname} from 'node:path';

export function openToday(path,{readOnly=false}={}){
  if(!readOnly&&path!==':memory:') mkdirSync(dirname(path),{recursive:true,mode:0o700});
  const db=new DatabaseSync(path,{readOnly});
  if(!readOnly)db.exec(`
    PRAGMA journal_mode=WAL;
    PRAGMA busy_timeout=3500;
    CREATE TABLE IF NOT EXISTS daily_event (
      seq INTEGER PRIMARY KEY, scope TEXT NOT NULL, identity TEXT NOT NULL, payload TEXT NOT NULL, UNIQUE(scope,identity)
    );
    CREATE INDEX IF NOT EXISTS daily_event_scope ON daily_event(scope,seq);
    CREATE TABLE IF NOT EXISTS daily_revision (scope TEXT NOT NULL, entity TEXT NOT NULL, stamp TEXT NOT NULL, fingerprint TEXT NOT NULL, material TEXT NOT NULL, PRIMARY KEY(scope,entity));
    CREATE TABLE IF NOT EXISTS daily_edition (
      scope TEXT NOT NULL, day TEXT NOT NULL, at TEXT NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(scope,day)
    );
  `);
  const insert=db.prepare('INSERT OR IGNORE INTO daily_event(scope,identity,payload) VALUES (?,?,?)');
  const edition=db.prepare(`INSERT INTO daily_edition VALUES (?,?,?,?) ON CONFLICT(scope,day) DO UPDATE SET at=excluded.at,payload=excluded.payload
    WHERE excluded.at>=daily_edition.at AND excluded.payload<>daily_edition.payload`);
  const priorChange=db.prepare('SELECT * FROM daily_revision WHERE scope=? AND entity=?');
  const capture=db.prepare(`INSERT INTO daily_revision VALUES (?,?,?,?,?) ON CONFLICT(scope,entity) DO UPDATE SET
    stamp=excluded.stamp,fingerprint=excluded.fingerprint,material=excluded.material WHERE excluded.stamp>=daily_revision.stamp`);
  const newest=db.prepare('SELECT day,at,payload FROM daily_edition WHERE scope=? ORDER BY day DESC LIMIT 1');
  const cursor=db.prepare('SELECT coalesce(max(seq),0) AS value FROM daily_event WHERE scope=?');
  const eventPage=db.prepare('SELECT seq,payload FROM daily_event WHERE scope=? AND seq>? AND seq<? ORDER BY seq DESC LIMIT ?');
  return {
    close:()=>db.close(),
    record(scope,{day,at,events,items,revisions=[]}){
      if(!['preview','radar'].includes(scope))throw Error('Invalid briefing audience');
      if(!events.every(e=>e.id&&e.entity&&e.refs.length)||!items.every(item=>item.href.startsWith('/')))throw Error('Invalid briefing contribution');
      db.exec('BEGIN IMMEDIATE');
      try{
        for(const e of events)insert.run(scope,e.id,JSON.stringify(e));
        for(const v of revisions){
          const old=priorChange.get(scope,v.item.entity);
          if(old&&old.stamp<v.stamp&&old.fingerprint!==v.fingerprint){
            const previous=new Set(JSON.parse(old.material));
            const different=v.material.filter(word=>!previous.delete(word)).length+previous.size;
            if(different>=12){
              const amended={...v.item,id:v.item.entity+':'+v.fingerprint,type:'update',at:v.stamp,happenedAt:v.stamp,publishedAt:at,
                what:'A materially revised version of this article is available.',next:'Open the current article and review its evidence and updated date.'};
              insert.run(scope,amended.id,JSON.stringify(amended));
            }
          }
          capture.run(scope,v.item.entity,v.stamp,v.fingerprint,JSON.stringify(v.material));
        }
        const supplementary=eventPage.all(scope,0,Number.MAX_SAFE_INTEGER,81).map(row=>JSON.parse(row.payload))
          .filter(e=>e.type==='update'&&Date.parse(at)-Date.parse(e.at)<=7*86400000&&items.some(i=>i.entity===e.entity)&&!items.some(i=>i.id===e.id));
        edition.run(scope,day,at,JSON.stringify([...items,...supplementary]));
        db.exec('COMMIT');
      }catch(error){db.exec('ROLLBACK');throw error;}
    },
    latest(scope){const row=newest.get(scope);return row?{day:row.day,at:row.at,items:JSON.parse(row.payload)}:null;},
    events(scope,{after=0,before=Number.MAX_SAFE_INTEGER,max=81}={}){
      return {cursor:cursor.get(scope).value,rows:eventPage.all(scope,after,before,max).map(row=>({...JSON.parse(row.payload),seq:row.seq}))};
    }
  };
}
