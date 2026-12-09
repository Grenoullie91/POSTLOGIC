import {advanceVisit,changesFor,chooseBriefing,mergePreferences,parsePreferences,remember,resetPreferences,setInterest,setPerspective,setReading} from './today-model.mjs';

const de=document.documentElement.lang==='de';
const t=(en,text)=>de?text:en;
const localPath=path=>(de?'/de':'')+path;
const key='postlogic:today';
const visitKey='postlogic:visit-history';
const legacyKey='postlogic:followed';
const savedKey='postlogic:saved';
const $=(selector,root=document)=>root.querySelector(selector);
const all=(selector,root=document)=>Array.from(root.querySelectorAll(selector));
const daily=$('[data-daily-root]');
const interestPanel=$('[data-interests]');
const scope=daily?.dataset.dailyRoot??interestPanel?.dataset.interests??document.body.dataset.visitScope;
const base=localPath(scope==='radar'?'/radar/data':'/api');
const endpoint=base+'/today';
const checkpoint=scope==='radar'?base+'/visit':base+'/today/visit';
const kinds={new:t('New','Neu'),release:t('Release','Version'),update:t('Update','Aktualisierung'),correction:t('Correction','Korrektur'),archive:t('From the archive','Aus dem Archiv'),background:t('Background','Hintergrund')};
const datetime=new Intl.DateTimeFormat(de?'de-DE':'en-GB',{timeZone:'Europe/Berlin',dateStyle:'medium',timeStyle:'short'});
const dateOnly=new Intl.DateTimeFormat(de?'de-DE':'en-GB',{timeZone:'UTC',dateStyle:'medium'});
const stamp=v=>v.includes('T')?datetime.format(v?new Date(v):undefined):dateOnly.format(new Date(v));
const ago=(a,b)=>a>b;
let backing=null;
for(const type of ['localStorage','sessionStorage']){
  try{const store=window[type];store.setItem(key+':test','1');store.removeItem(key+':test');backing=store;break;}catch{}
}
const read=id=>{try{return backing?.getItem(id)??null;}catch{return null;}};
const array=id=>{try{const value=JSON.parse(read(id));return Array.isArray(value)?value:[];}catch{return [];}};
let state=parsePreferences(read(key),array(legacyKey));
let historyEnabled=read(visitKey)==='enabled';
let visit=historyEnabled?state.visits[scope]:null;
if(!historyEnabled&&(Object.keys(state.visits).length||state.seen.length||Object.keys(state.shown).length)){
  state={...state,visits:{},seen:[],shown:{}};
  try{backing?.setItem(key,JSON.stringify(state));}catch{}
}
let data,rows=[],more=null, expanded=false, search='',history=false;
let activeChanges=[],shown=[],busy=false;
const bodyText=(tag,value,className='')=>{const el=document.createElement(tag);el.textContent=value;if(className)el.className=className;return el;};
function href(value){
  try{const url=new URL(value,location.origin);return url.origin===location.origin||url.protocol==='https:'?url.href:null;}catch{return null;}
}
function link(text,target){
  const item=bodyText('a',text), destination=href(target);
  if(destination)item.href=destination;
  return item;
}
function button(label,attr,id=''){
  const item=bodyText('button',label,'pill');item.type='button';item.setAttribute(attr,id);return item;
}
function time(value){
  const item=bodyText('time',stamp(value));item.dateTime=value;return item;
}
function update(next,notify=true){
  const synced=parsePreferences(read(key),array(legacyKey));
  state=mergePreferences(synced,next);
  if(!historyEnabled)state={...state,visits:{},seen:[],shown:{}};
  try{
    backing?.setItem(key,JSON.stringify(state));
    backing?.setItem(legacyKey,JSON.stringify(state.interests.filter(id=>id.startsWith('topic:')).map(id=>id.slice(6))));
  }catch{backing=null;showStorage();}
  if(notify)window.dispatchEvent(new CustomEvent('postlogic-interests',{detail:state.interests}));
}
function showStorage(){
  const local=Boolean(backing&&backing===windowLocal());
  for(const note of all('[data-local-note]'))note.textContent=local?t("Saved on this device.","Auf diesem Gerät gespeichert."):backing?t("Saved in this tab for this session.","Für die Dauer dieser Sitzung im aktuellen Tab gespeichert."):t("Browser storage is off. Changes last while this page stays open.","Der Browserspeicher ist aus. Änderungen gelten, solange die Seite offen ist.");
}
function windowLocal(){try{return window.localStorage;}catch{return null;}}
function configureButton(control){
  const followed=state.interests.includes(control.dataset.interest);
  control.hidden=false;
  const de=document.documentElement.lang==='de';
  control.textContent=de?(followed?'Gefolgt':'Folgen'):(followed?'Following':'Follow');
  control.setAttribute('aria-pressed',String(followed));
  control.setAttribute('aria-label',(de?(followed?'Nicht mehr folgen: ':'Folgen: '):(followed?'Unfollow ':'Follow '))+control.dataset.interestName);
}
function controls(){
  all('[data-interest]').forEach(configureButton);
  for(const select of all('[data-perspective]'))select.value=state.perspective;
  for(const select of all('[data-reading-depth]'))select.value=state.depth;
  for(const select of all('[data-reading-minutes]'))select.value=String(state.minutes);
  const legacy=all('[data-follow]');
  for(const input of legacy)input.checked=state.interests.includes('topic:'+input.dataset.follow);
  for(const toggle of all('[data-visit-toggle]')){
    toggle.hidden=false;
    toggle.textContent=historyEnabled?t("Turn off visit history","Besuchsverlauf ausschalten"):t("Enable visit history","Besuchsverlauf einschalten");
    toggle.setAttribute('aria-pressed',String(historyEnabled));
  }
  showStorage();
}
function forgetVisits(){
  state={...state,visits:{},seen:[],shown:{}};
  visit=null;
  try{backing?.setItem(key,JSON.stringify(state));}catch{}
}
function interestRow(item){
  const li=bodyText('li','');
  li.append(link(item.name,item.href));
  const toggle=button(t('Follow','Folgen'),'data-interest',item.id);
  toggle.dataset.interestName=item.name;
  if(state.interests.includes(item.id)){
    toggle.textContent=t('Unfollow','Nicht mehr folgen');toggle.setAttribute('aria-pressed','true');toggle.setAttribute('aria-label',t('Unfollow ','Nicht mehr folgen: ')+item.name);
  }else configureButton(toggle);
  li.append(toggle);
  return li;
}
function renderInterests(){
  if(!interestPanel)return;
  $('[data-interest-controls]',interestPanel).hidden=false;
  if(!data)return;
  const available=new Map(data.interests.map(x=>[x.id,x]));
  const list=$('[data-interest-list]');
  const followed=state.interests.flatMap(id=>available.has(id)?[available.get(id)]:[{id,name:id.startsWith('repo:')?t("Unavailable repository #","Nicht verfügbares Repository Nr. ")+id.slice(5):id.slice(6),href:localPath('/radar/today')}]);
  list.replaceChildren(...(followed.length?followed.map(interestRow):[bodyText('li',t("You are not following any interests yet.","Du folgst noch keinen Themen oder Projekten."))]));
  const results=$('[data-interest-results]');
  results.replaceChildren();
  if(!search)return;
  const matched=data.interests.filter(item=>item.name.toLowerCase().includes(search)).slice(0,20);
  if(!matched.length){results.append(bodyText('p',t("No interests match that search.","Keine Interessen entsprechen deiner Suche."),'muted'));return;}
  const options=bodyText('ul','','brief-list daily-interest-results');
  options.append(...matched.map(interestRow));results.append(options);
}
function renderCard(item){
  const host=bodyText('article','','panel daily-card');
  const label=bodyText('p',kinds[item.type]+' · '+(item.dateLabel?item.dateLabel+' ':''),'micro daily-kind');label.append(time(item.at));
  const h=bodyText('h3','');const source=link(item.title,item.href);source.dataset.openItem=item.id;h.append(source);
  const fields=bodyText('dl','');
  for(const [title,value] of [[item.type==='background'?t("What this covers","Darum geht es"):t("What happened?","Was ist passiert?"),item.what],[t("Why it matters","Warum das wichtig ist"),item.why],[t("Next step","Nächster Schritt"),item.next]])
    fields.append(bodyText('dt',title),bodyText('dd',value));
  const refs=bodyText('details','','daily-sources');refs.append(bodyText('summary',t("Sources","Quellen")));
  const list=bodyText('ul','');
  for(const ref of item.refs){const li=bodyText('li','');li.append(link(ref.name,ref.url));if(ref.sourceDate)li.append(document.createTextNode(t(" \u00b7 Source date: "," · Datum der Quelle: ")+ref.sourceDate));list.append(li);}
  refs.append(list);
  const reason=bodyText('p',item.minutes+t(" min estimate \u00b7 Why this is here. "," Min. geschätzt · Warum du das siehst. "),'muted daily-reason');
  reason.append(bodyText('span',item.reason));
  host.append(label,h,fields,reason,refs,button(t("Mark as read","Als gelesen markieren"),'data-done-item',item.id));
  return host;
}
function renderDaily(){
  if(!daily||!data)return;
  if(!data.edition){renderChanges();return;}
  shown=chooseBriefing(data.edition.items,state,data.currentDay??data.edition.day,array(savedKey));
  $('[data-daily-cards]').replaceChildren(...(shown.length?shown.map(renderCard):[bodyText('p',t("You\u2019re caught up with this selection. Browse the library or check back after the next edition.","Du hast diese Auswahl gelesen. Entdecke das Archiv oder komm zur nächsten Ausgabe zurück."),'muted')]));
  if(shown.length&&historyEnabled){
    const fresh={...state.shown};
    for(const i of shown)fresh[i.id]=data.edition.day;
    update({...state,shown:fresh},false);
  }
  renderChanges();
}
function groupChanges(input){
  if(history||expanded)return input.map(i=>[i]);
  const groups=new Map();
  for(const item of input){
    const key=item.projects[0]??item.entity;
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(item);
  }
  return [...groups.values()];
}
function updateCard(item){
  const li=bodyText('li','','daily-change');
  const meta=bodyText('p',kinds[item.type]+' · ','micro daily-kind');meta.append(time(item.happenedAt));
  if(item.older)meta.append(t(" · Earlier unread"," · Älter und ungelesen"));
  const title=bodyText('h3','');
  const source=link(item.title,item.href);source.dataset.openEvent=item.id;title.append(source);
  const stateText=state.seen.includes(item.id)?bodyText('span',t("Seen","Gesehen"),'micro muted'):button(t("Mark as seen","Als gesehen markieren"),'data-seen-event',item.id);
  li.append(meta,title,bodyText('p',item.what));
  if(item.type==='release'&&item.publishedAt!==item.happenedAt){
    const noted=bodyText('p',t("First recorded by POSTLOGIC ","Erstmals bei POSTLOGIC erfasst am "),'muted');noted.append(time(item.publishedAt));li.append(noted);
  }
  li.append(stateText);
  return li;
}
function renderChanges(){
  const summary=$('[data-updates-summary]');
  if(!historyEnabled){
    summary.textContent=t("Visit history is off. You can enable it on this device.","Der Besuchsverlauf ist aus. Du kannst ihn auf diesem Gerät aktivieren.");
    $('[data-update-actions]').hidden=true;
    $('[data-load-history]').hidden=true;
    $('[data-update-list]').replaceChildren();
    return;
  }
  const current=changesFor(rows,state,visit,array(savedKey));
  const count=current.filter(x=>!x.older).length;
  activeChanges=current;
  $('[data-update-actions]').hidden=false;
  $('[data-history]').hidden=!rows.length;
  $('[data-read-all]').hidden=!activeChanges.length;
  $('[data-history]').setAttribute('aria-pressed',String(history));
  $('[data-history]').textContent=history?t("Show unread changes","Ungelesene Änderungen zeigen"):t("Show change history","Änderungsverlauf zeigen");
  $('[data-load-history]').hidden=!more;
  const container=$('[data-update-list]');
  container.replaceChildren();
  if(visit?.first&&!history&&!current.length){
    summary.textContent=t("Welcome. Follow a topic or project to see what changes by your next visit.","Willkommen. Folge einem Thema oder Projekt, um beim nächsten Besuch Änderungen zu sehen.");
  }else if(!current.length&&!history){
    summary.textContent=t("No unread changes for the interests you follow.","Keine ungelesenen Änderungen für deine Interessen.");
  }else if(history){
    summary.textContent=t("Recorded changes across the available library.","Erfasste Änderungen in der Bibliothek.");
  }else{
    const byType=Object.entries(kinds).flatMap(([kind,label])=>{
      const n=current.filter(x=>!x.older&&x.type===kind).length;
      const plural={new:'neue Beiträge',release:'Versionen',update:'Aktualisierungen',correction:'Korrekturen',archive:'Archivbeiträge',background:'Hintergrundbeiträge'};
      return n?[n+' '+(de?(n===1?label:plural[kind]):label.toLowerCase()+(n===1?'':'s'))]:[];
    });
    summary.textContent=(count?byType.join(', ')+t(" since your previous visit."," seit deinem letzten Besuch."):t("No new changes since your previous visit.","Keine neuen Änderungen seit deinem letzten Besuch."))+(current.length>count?t(" Earlier unread changes are listed below."," Ältere ungelesene Änderungen stehen unten."):'');
  }
  const visible=history?rows:current;
  const groups=groupChanges(visible).slice(0,expanded?visible.length:14);
  if(groups.length){
    const list=bodyText('ul','','daily-changes');
    for(const group of groups){
      const first=updateCard(group[0]);
      if(group.length>1){
        const detail=bodyText('details','');
        detail.append(bodyText('summary',(group.length-1)+t(" more changes to this project"," weitere Änderungen für dieses Projekt")));
        const nested=bodyText('ul','','daily-changes');
        nested.append(...group.slice(1).map(updateCard));detail.append(nested);first.append(detail);
      }
      list.append(first);
    }
    container.append(list);
    if(groups.length<groupChanges(visible).length)container.append(button(t("Show more changes","Weitere Änderungen zeigen"),'data-expand-changes'));
  }
}
function refresh(){
  controls();renderInterests();renderDaily();
}
async function loadJSON(path){
  const response=await fetch(path,{headers:{Accept:'application/json'},cache:'no-store'});
  if(!response.ok)throw Error('Briefing unavailable');
  return response.json();
}
function observe(cursor){
  const result=advanceVisit(state,scope,cursor,Date.now());
  visit=result.visit;update(result.settings,false);
}
async function load(){
  const got=await loadJSON(endpoint);
  data=got;rows=got.events;more=got.before;
  if(historyEnabled)observe(got.cursor);
  $('[data-daily-controls]')?.removeAttribute('hidden');
  if(!data.edition&&daily) $('[data-daily-feedback]').textContent=t("There is no recorded edition yet.","Es gibt noch keine erfasste Ausgabe.");
  refresh();
}
async function loadOlder(){
  if(!more||busy)return;
  busy=true;
  const control=$('[data-load-history]');
  control.disabled=true;
  try{
    const got=await loadJSON(endpoint+'?before='+encodeURIComponent(more));
    rows=[...rows,...got.events];more=got.before;expanded=true;renderChanges();
  }catch{$('[data-daily-feedback]').textContent=t("Earlier changes could not load. Try again.","Frühere Änderungen konnten nicht geladen werden. Versuche es erneut.");}
  finally{control.disabled=false;busy=false;}
}

document.addEventListener('click',ev=>{
  const control=ev.target.closest('[data-interest],[data-done-item],[data-open-item],[data-seen-event],[data-open-event],[data-read-all],[data-history],[data-load-history],[data-expand-changes],[data-reset-interests],[data-export-interests],[data-refresh-today],[data-visit-toggle]');
  if(!control)return;
  let followFocus,notice='';
  if(control.hasAttribute('data-visit-toggle')){
    historyEnabled=!historyEnabled;
    if(!historyEnabled){
      try{backing?.removeItem(visitKey);}catch{}
      forgetVisits();
    }else{
      try{backing?.setItem(visitKey,'enabled');}catch{}
      if(data)observe(data.cursor);
      else loadJSON(checkpoint).then(result=>{if(historyEnabled)observe(result.cursor);}).catch(()=>{});
    }
    refresh();return;
  }
  if(control.hasAttribute('data-interest')){
    const id=control.dataset.interest,adding=!state.interests.includes(id);
    const next=setInterest(state,id,adding);
    if(next===state){const feedback=$('[data-interest-status]');if(feedback)feedback.textContent=t("Remove an interest before adding another.","Entferne ein Interesse, bevor du ein weiteres hinzufügst.");return;}
    notice=adding?'Following '+control.dataset.interestName+'.':'Unfollowed '+control.dataset.interestName+'.';
    update(next);followFocus=id;
  }else if(control.dataset.doneItem||control.dataset.openItem){
    update(remember(state,'done',[control.dataset.doneItem??control.dataset.openItem]),false);
    if(control.dataset.openItem)return;
  }else if(control.dataset.seenEvent||control.dataset.openEvent){
    update(remember(state,'seen',[control.dataset.seenEvent??control.dataset.openEvent]),false);
    if(control.dataset.openEvent)return;
  }else if(control.hasAttribute('data-read-all')){
    update(remember(state,'seen',activeChanges.map(x=>x.id)),false);
  }else if(control.hasAttribute('data-history')){history=!history;expanded=false;}
  else if(control.hasAttribute('data-expand-changes')){expanded=true;}
  else if(control.hasAttribute('data-load-history')){void loadOlder();return;}
  else if(control.hasAttribute('data-refresh-today')){void load().catch(()=>{$('[data-daily-feedback]').textContent=t("The current edition is still available. Updates could not be loaded.","Die aktuelle Ausgabe bleibt lesbar. Änderungen konnten nicht geladen werden.");});return;}
  else if(control.hasAttribute('data-reset-interests')){
    if(window.confirm('Reset follows, perspective and briefing history on this device?')){
      try{backing?.removeItem(visitKey);}catch{}
      historyEnabled=false;forgetVisits();
      update(resetPreferences());notice='Briefing settings reset. Your saved articles are still available.';
      void load().catch(()=>{});
    }else return;
  }else if(control.hasAttribute('data-export-interests')){
    const file=new Blob([JSON.stringify({v:1,perspective:state.perspective,interests:state.interests,minutes:state.minutes,depth:state.depth},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(file),a=link('Download',url);
    a.href=url;a.download='postlogic-interests.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);return;
  }
  refresh();
  if(notice&&interestPanel)$('[data-interest-status]').textContent=notice;
  if(!control.isConnected){
    const target=followFocus?all('[data-interest]').find(el=>el.dataset.interest===followFocus):null;
    (target??$('[data-updates-summary]')??$('main'))?.focus({preventScroll:true});
  }
});
document.addEventListener('change',async ev=>{
  if(ev.target.matches('[data-perspective]')){update(setPerspective(state,ev.target.value));refresh();}
  if(ev.target.matches('[data-reading-depth]')){update(setReading(state,state.minutes,ev.target.value));refresh();}
  if(ev.target.matches('[data-reading-minutes]')){update(setReading(state,Number(ev.target.value),state.depth));refresh();}
  if(ev.target.matches('[data-follow]')){update(setInterest(state,'topic:'+ev.target.dataset.follow,ev.target.checked));refresh();}
  if(ev.target.matches('[data-import-interests]')){
    const file=ev.target.files[0],status=$('[data-interest-status]');
    if(!file)return;
    try{
      if(file.size>12000)throw Error();
      const incoming=parsePreferences(await file.text(),[],{strict:true});
      let merged=setReading(setPerspective(state,incoming.perspective),incoming.minutes,incoming.depth);
      for(const id of incoming.interests)merged=setInterest(merged,id,true);
      update(merged);refresh();status.textContent=t("Follows merged and briefing preferences updated.","Interessen zusammengeführt und Briefing-Einstellungen aktualisiert.");
    }catch{status.textContent=t("The file is invalid. No settings were changed.","Die Datei ist ungültig. Deine Einstellungen bleiben erhalten.");}
    finally{ev.target.value='';}
  }
});
document.addEventListener('submit',ev=>{
  if(!ev.target.matches('[data-interest-search]'))return;
  ev.preventDefault();search=String(new FormData(ev.target).get('q')).trim().toLowerCase();renderInterests();
  $('[data-interest-status]').textContent=search?t("Showing matches for your search.","Treffer für deine Suche."):t("Enter a topic or repository name.","Gib ein Thema oder einen Repository-Namen ein.");
});
window.addEventListener('storage',ev=>{
  if(ev.key===visitKey){
    historyEnabled=ev.newValue==='enabled';
    if(!historyEnabled){state={...state,visits:{},seen:[],shown:{}};visit=null;}
    else load().catch(()=>{});
    refresh();
  }
  if(ev.key===key&&ev.newValue){
    state=mergePreferences(state,parsePreferences(ev.newValue));
    if(historyEnabled&&state.visits[scope]&&(!visit||ago(state.visits[scope].started,visit.started)))visit=state.visits[scope];
    refresh();
  }
});
controls();renderInterests();
if(daily||interestPanel)load().catch(()=>{
  if(daily){
    $('[data-daily-feedback]').textContent=t("Personal briefing data is temporarily unavailable. The displayed edition is still available to read.","Persönliche Briefing-Daten sind vorübergehend nicht verfügbar. Die angezeigte Ausgabe bleibt lesbar.");
    $('[data-updates-summary]').textContent=t("Changes could not be loaded.","Änderungen konnten nicht geladen werden.");
  }
  if(interestPanel)$('[data-interest-status]').textContent=t("The interest directory could not be loaded.","Das Interessenverzeichnis konnte nicht geladen werden.");
});
else if(scope&&historyEnabled){
  if(visit&&Date.now()-visit.active<30*60000){
    visit={...visit,active:Date.now()};update({...state,visits:{...state.visits,[scope]:visit}},false);
  }
  else loadJSON(checkpoint).then(result=>observe(result.cursor)).catch(()=>{});
}
function activity(){
  if(!historyEnabled)return;
  const inactivity=visit?Date.now()-visit.active:0;
  if(inactivity>=5*60000&&inactivity<30*60000){
    visit={...visit,active:Date.now()};
    update({...state,visits:{...state.visits,[scope]:visit}},false);
  }
}
for(const type of ['pointerdown','keydown','scroll'])window.addEventListener(type,activity,{passive:true});
