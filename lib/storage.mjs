import { noticeStore } from './notices.mjs';
import { contributionStore } from './contributions.mjs';
import { translationQueue } from './localization.mjs';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export function openStorage(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), {recursive:true, mode:0o700});
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA foreign_keys=ON;
    PRAGMA journal_mode=WAL;
    PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY, article TEXT NOT NULL, parent INTEGER REFERENCES comments(id),
      name TEXT NOT NULL, text TEXT NOT NULL, created TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('pending','approved','hidden'))
    );
    CREATE TABLE IF NOT EXISTS comment_metadata (
      comment INTEGER PRIMARY KEY REFERENCES comments(id), kind TEXT CHECK(kind IN ('question','experience','source','correction')),
      source_url TEXT
    );
    CREATE TABLE IF NOT EXISTS comment_challenges (
      comment INTEGER PRIMARY KEY REFERENCES comments(id), category TEXT NOT NULL
        CHECK (category IN ('source','reproduction','interpretation','correction')),
      section INTEGER NOT NULL CHECK (section>0),
      version TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS challenge_decisions (
      id INTEGER PRIMARY KEY, comment INTEGER NOT NULL REFERENCES comment_challenges(comment),
      previous TEXT NOT NULL, status TEXT NOT NULL, reason TEXT NOT NULL, decided TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS challenge_decisions_comment ON challenge_decisions(comment,id);
    CREATE INDEX IF NOT EXISTS comments_article ON comments(article,status,id);
    CREATE TABLE IF NOT EXISTS reports (
      comment INTEGER NOT NULL REFERENCES comments(id), fingerprint TEXT NOT NULL,
      PRIMARY KEY (comment,fingerprint)
    );
    CREATE TABLE IF NOT EXISTS quota (
      bucket TEXT NOT NULL, fingerprint TEXT NOT NULL, period INTEGER NOT NULL,
      count INTEGER NOT NULL, PRIMARY KEY(bucket,fingerprint,period)
    );
  `);
  db.exec('CREATE INDEX IF NOT EXISTS quota_period ON quota(period)');
  const notices=noticeStore(db);
  const localization=translationQueue(db);
  const contributions=contributionStore(db,localization);
  const query = sql => db.prepare(sql);
  const approved = query(`SELECT c.id,c.parent,c.name,c.text,c.created,m.kind,m.source_url,x.category,x.section,x.version FROM comments c
    LEFT JOIN comments p ON c.parent=p.id LEFT JOIN comment_metadata m ON m.comment=c.id LEFT JOIN comment_challenges x ON x.comment=c.id
    WHERE c.article=? AND c.status='approved' AND (c.parent IS NULL OR p.status='approved')
    ORDER BY c.id LIMIT 150`);
  const target = query('SELECT article,parent,status FROM comments WHERE id=?');
  const insert = query("INSERT INTO comments (article,parent,name,text,created,status) VALUES (?,?,?,?,?,'pending')");
  const metadata=query('INSERT INTO comment_metadata VALUES (?,?,?)');
  const challenge=query('INSERT INTO comment_challenges VALUES (?,?,?,?)');
  const currentChallenge=query('SELECT c.status FROM comment_challenges x JOIN comments c ON c.id=x.comment WHERE x.comment=?');
  const decision=query('INSERT INTO challenge_decisions(comment,previous,status,reason,decided) VALUES (?,?,?,?,?)');
  const report = query('INSERT OR IGNORE INTO reports (comment,fingerprint) VALUES (?,?)');
  const queue = query(`SELECT c.*,m.kind,m.source_url,x.category,x.section,x.version,
    (SELECT reason FROM challenge_decisions d WHERE d.comment=c.id ORDER BY d.id DESC LIMIT 1) AS last_reason, (SELECT count(*) FROM reports WHERE comment=c.id) AS reports
    FROM comments c LEFT JOIN comment_metadata m ON m.comment=c.id LEFT JOIN comment_challenges x ON x.comment=c.id ORDER BY (c.status='pending') DESC, (reports>0) DESC, c.id DESC LIMIT 200`);
  const change = query('UPDATE comments SET status=? WHERE id=?');
  const increment = query(`INSERT INTO quota(bucket,fingerprint,period,count) VALUES (?,?,?,1)
    ON CONFLICT(bucket,fingerprint,period) DO UPDATE SET count=count+1 WHERE count < ?`);
  const externalHeartbeat=query("INSERT INTO quota(bucket,fingerprint,period,count) VALUES ('external-monitor-heartbeat','strato',?,1) ON CONFLICT(bucket,fingerprint,period) DO NOTHING");
  const consumeFactor = query("INSERT OR IGNORE INTO quota(bucket,fingerprint,period,count) VALUES ('factor-counter','used',?,1)");
  const prune = query('DELETE FROM quota WHERE rowid IN (SELECT rowid FROM quota WHERE period < ? ORDER BY period LIMIT ?)');
  return {
    notices,
    contributions,
    localization,
    maintenance:(now=Date.now(),limit=500)=>({quota:prune.run(Math.floor(now/1000)-86400,limit).changes,notices:notices.prune(now,limit)}),
    approved: article => approved.all(article),
    queue: () => queue.all(),
    commentArticle: id => target.get(id)?.article,
    comment: ({article,parent,name,text,kind=null,source=null,claim=null}) => {
      if (parent) {
        const row = target.get(parent);
        if (!row || row.article !== article || row.parent || row.status !== 'approved') return null;
      }
      db.exec('BEGIN IMMEDIATE');
      try{
        const id=Number(insert.run(article,parent,name,text,new Date().toISOString()).lastInsertRowid);
        if(kind||source)metadata.run(id,kind,source);
        if(claim)challenge.run(id,claim.category,claim.section,claim.version);
        db.exec('COMMIT');
        return id;
      }catch(error){db.exec('ROLLBACK');throw error;}
    },
    report: (id,fingerprint) => {
      const row = target.get(id);
      if (!row || row.status !== 'approved') return false;
      report.run(id,fingerprint);
      return true;
    },
    moderate: (id,status,reason='') => {
      db.exec('BEGIN IMMEDIATE');
      try{
        const claim=currentChallenge.get(id);
        if(claim&&reason.length<5){db.exec('ROLLBACK');return false;}
        const changed=change.run(status,id).changes>0;
        if(changed&&claim)decision.run(id,claim.status,status,reason,new Date().toISOString());
        db.exec('COMMIT');
        return changed;
      }catch(error){db.exec('ROLLBACK');throw error;}
    },
    allow: (bucket,fingerprint,seconds,limit) => {
      const now = Math.floor(Date.now()/1000);
      return increment.run(bucket,fingerprint,Math.floor(now/seconds)*seconds,limit).changes > 0;
    },
    externalHeartbeat: timestamp => externalHeartbeat.run(timestamp),
    consumeFactor: counter => consumeFactor.run(counter*30).changes===1,
    close: () => db.close(),
  };
}
