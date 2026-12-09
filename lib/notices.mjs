import {randomUUID} from 'node:crypto';
import {esc,intro} from './views.mjs';

const kinds={correction:'Factual correction',privacy:'Privacy request',copyright:'Copyright complaint',illegal:'Potentially illegal content',security:'Security report'};
const states={open:'Received',reviewing:'In review',escalated:'Escalated',closed:'Closed'};
const expiryDays=180;
const text=(value,max)=>typeof value==='string'&&value.length<=max&&!/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)?value.trim():'';
const email=/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

export function noticeInput(data,origin){
  if(!Object.hasOwn(kinds,data.type)||data.website) return null;
  const passage=text(data.passage,300),reason=text(data.reason,2200),evidence=text(data.evidence||'',1000);
  const formal=data.type==='copyright'||data.type==='illegal';
  const exception=data.type==='illegal'&&data.contactException==='yes';
  const name=formal&&!exception?text(data.name||'',100):'';
  const contact=exception?'':text(data.contact||'',254);
  let target;
  try {target=new URL(text(data.url,750),data.url?.startsWith('/')?origin:undefined);}
  catch {return null;}
  const urgent=data.type==='illegal'||data.type==='security';
  if(target.origin!==origin||target.username||target.password||!passage||reason.length<15||
    data.evidence&&!evidence||formal&&!exception&&data.name&&!name||!exception&&data.contact&&!email.test(contact)||
    (data.type==='privacy'&&!contact)||(formal&&(!exception&&(!name||!contact)||data.goodFaith!=='yes')))return null;
  target.search='';
  return {type:data.type,url:target.href,passage,reason,evidence,name,contact,status:urgent?'escalated':'open',exception};
}

export function noticeStore(db){
  db.exec(`CREATE TABLE IF NOT EXISTS content_notice (
    id TEXT PRIMARY KEY, created TEXT NOT NULL, updated TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('open','reviewing','escalated','closed')), payload TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS content_notice_expiry ON content_notice(status,updated);
  CREATE TABLE IF NOT EXISTS content_notice_decision (
    seq INTEGER PRIMARY KEY, notice TEXT NOT NULL REFERENCES content_notice(id) ON DELETE CASCADE,
    at TEXT NOT NULL, status TEXT NOT NULL, decision TEXT NOT NULL
  ); CREATE INDEX IF NOT EXISTS content_notice_history ON content_notice_decision(notice,seq);`);
  const insert=db.prepare('INSERT INTO content_notice VALUES (?,?,?,?,?)');
  const change=db.prepare('UPDATE content_notice SET status=?,updated=? WHERE id=?');
  const decision=db.prepare('INSERT INTO content_notice_decision(notice,at,status,decision) VALUES (?,?,?,?)');
  const pending=db.prepare("SELECT * FROM content_notice ORDER BY (status='escalated') DESC,(status='closed'),updated DESC LIMIT 100");
  const history=db.prepare('SELECT at,status,decision FROM content_notice_decision WHERE notice=? ORDER BY seq DESC LIMIT 20');
  const expiry=db.prepare("DELETE FROM content_notice WHERE id IN (SELECT id FROM content_notice WHERE status='closed' AND updated<? ORDER BY updated LIMIT ?)");
  return {
    add(notice){const id=randomUUID(),at=new Date().toISOString();insert.run(id,at,at,notice.status,JSON.stringify(notice));return id;},
    list:()=>pending.all().map(row=>({...row,details:JSON.parse(row.payload),history:history.all(row.id)})),
    decide(body){
      const message=text(body.decision,900);
      if(!Object.hasOwn(states,body.status)||typeof body.id!=='string'||!/^[a-f0-9-]{36}$/.test(body.id)||message.length<8)return false;
      db.exec('BEGIN IMMEDIATE');
      try{
        const at=new Date().toISOString();
        const updated=change.run(body.status,at,body.id).changes;
        if(updated)decision.run(body.id,at,body.status,message);
        db.exec('COMMIT');
        return Boolean(updated);
      }catch(error){db.exec('ROLLBACK');throw error;}
    },
    prune(now,limit){return expiry.run(new Date(now-expiryDays*86400000).toISOString(),limit).changes;},
  };
}

const feedback='<p class="feedback" role="status" aria-live="polite"></p>';
const options=(entries,selected)=>Object.entries(entries).map(([id,label])=>`<option value="${id}"${selected===id?' selected':''}>${label}</option>`).join('');
const germanKinds={correction:'Sachliche Korrektur',privacy:'Datenschutzanfrage',copyright:'Urheberrechtsbeschwerde',illegal:'Möglicherweise rechtswidriger Inhalt',security:'Sicherheitsmeldung'};
export function noticePage(page,lang='en'){
  const de=lang==='de',t=(en,text)=>de?text:en;
  return `<div class="inner standard page-narrow prose">${intro('POSTLOGIC',t('Report content or request a correction','Inhalte melden oder eine Korrektur anfragen'),t('Tell us exactly what needs review. We review reports privately before taking action.','Beschreibe genau, was wir prüfen sollen. Wir behandeln deine Meldung vertraulich.'))}
  <form class="assistant-form panel" action="/api/notices" method="post" data-action="/api/notices" id="site-notice"><input type="hidden" name="lang" value="${lang}">
  <label for="notice-kind">${t("Report type","Art der Meldung")}</label><select id="notice-kind" name="type" required>${options(de?germanKinds:kinds)}</select>
  <label for="notice-url">${t("POSTLOGIC page URL","Adresse der POSTLOGIC-Seite")}</label><input id="notice-url" name="url" type="url" maxlength="750" value="${esc(page)}" required>
  <label for="notice-passage">${t("Passage, section or comment ID","Passage, Abschnitt oder Kommentar-ID")}</label><input id="notice-passage" name="passage" maxlength="300" required>
  <label for="notice-reason">${t("Why should we review this?","Warum sollten wir das prüfen?")}</label><textarea id="notice-reason" name="reason" minlength="15" maxlength="2200" required></textarea>
  <label for="notice-evidence">${t("Supporting evidence (optional)","Belege (freiwillig)")}</label><textarea id="notice-evidence" name="evidence" maxlength="1000"></textarea>
  <label data-notice-name hidden>Name <input name="name" maxlength="100" autocomplete="name" disabled></label>
  <label data-notice-contact><span>${t("Email (optional for a reply)","E-Mail (freiwillig für Rückfragen)")}</span><input name="contact" type="email" maxlength="254" autocomplete="email"></label>
  <label data-notice-faith hidden><input type="checkbox" name="goodFaith" value="yes" disabled> ${t("I believe in good faith that the information and allegations in this notice are accurate and complete.","Ich bin nach bestem Wissen davon überzeugt, dass die Informationen und Angaben in dieser Meldung richtig und vollständig sind.")}</label>
  <label data-notice-exception hidden><input type="checkbox" name="contactException" value="yes" disabled> ${t("This notice concerns an offence under Articles 3\u20137 of Directive 2011/93/EU. I am omitting my contact details.","Die Meldung betrifft eine Straftat nach Art. 3 bis 7 der Richtlinie 2011/93/EU. Ich gebe keine Kontaktdaten an.")}</label>
  <div hidden><label>${t("Leave blank","Freilassen")}<input name="website" tabindex="-1" autocomplete="off"></label></div>
  <p>${t("Include only information needed to review the report.","Gib nur Angaben an, die wir für die Prüfung brauchen.")} <a href="${de?'/de':''}/privacy">${t("How we handle reports","Wie wir Meldungen verarbeiten")}</a>.</p>
  <button class="action" type="submit">${t("Send report","Meldung senden")}</button>${feedback}</form></div>`;
}
export function noticeAdmin(rows){
 return `<div class="inner standard page-narrow prose">${intro('Moderation','Content notices','Review incoming reports and record your decision.')}<p><a href="/moderation">Discussion queue</a></p>
  ${rows.map(({id,status,created,details:d,history})=>`<article class="panel"><h2>${esc(kinds[d.type])} · ${esc(states[status])}</h2><p>${esc(id)} · ${esc(created)}</p>
  <p><a href="${esc(d.url)}">${esc(d.url)}</a> · ${esc(d.passage)}</p><p>${esc(d.reason)}</p><p>${esc(d.evidence)}</p><p>${esc([d.name,d.contact].filter(Boolean).join(' · '))}</p>
  ${history.length?`<ol>${history.map(h=>`<li>${esc(h.at)} · ${esc(states[h.status])} · ${esc(h.decision)}</li>`).join('')}</ol>`:''}
  <form data-action="/api/notices/admin" class="assistant-form"><input type="hidden" name="id" value="${esc(id)}"><label for="notice-${id}">Status</label><select id="notice-${id}" name="status">${options(states,status)}</select>
  <label for="decision-${id}">Decision and reason</label><textarea id="decision-${id}" name="decision" minlength="8" maxlength="900" required></textarea><button class="action" type="submit">Record decision</button>${feedback}</form></article>`).join('')||'<p>The notice queue is empty.</p>'}</div>`;
}
