import {emptySignal,importLimit,parseSignal,pathForSignal,scoreSignal,signalDeck} from './signal-model.mjs';

const de=document.documentElement.lang==='de';
const t=(en,text)=>de?text:en;
const localPath=id=>(de?'/de':'')+pathForSignal(id);
const root=document.querySelector('[data-signal]');
const data=JSON.parse(document.querySelector('#signal-edition').textContent);
const key='postlogic:signal-check';
const board=root.querySelector('[data-signal-board]');
const live=root.querySelector('[data-signal-live]');
const start=root.querySelector('[data-start-signal]');
const recap=root.querySelector('[data-signal-recap]');
const date=new Intl.DateTimeFormat(de?'de':'en',{dateStyle:'long',timeZone:'UTC'}).format(new Date(data.date));
const known=new Map(data.questions.map(q=>[q.revision,q]));
const element=(tag,text='',classes='')=>{const el=document.createElement(tag);el.className=classes;el.textContent=text;return el;};
const button=(text,action,style='pill')=>{const el=element('button',text,style);el.type='button';el.addEventListener('click',action);return el;};
const link=(text,href)=>{const a=element('a',text);a.href=href;return a;};
let state=read(),run=null,storageFailed=false,choices=new Set();
function read(){
  try{return parseSignal(localStorage.getItem(key)??JSON.stringify(emptySignal()));}
  catch{return emptySignal();}
}
function persist(next){
  state=next;
  try{localStorage.setItem(key,JSON.stringify(next));}
  catch{
    storageFailed=true;
    live.textContent=t("Browser storage is unavailable. Keep this tab open to retain your progress.","Der Browserspeicher ist nicht verfügbar. Lass diesen Tab offen, um deinen Fortschritt zu behalten.");
  }
}
function update(desired){
  const current=storageFailed?state:read();
  const previous=current.attempts[data.id]??[];
  const saved=previous.find(item=>item.key===desired.key);
  run=saved?{...desired,replies:desired.deck.map((_,i)=>saved.replies[i]??desired.replies[i]??null),
    step:Math.max(saved.step,desired.step),done:saved.done??desired.done}:desired;
  if(run.done&&!saved?.done)run.done=scoreSignal(run.deck.map(id=>known.get(id)),run.replies);
  const recent=[...previous.filter(item=>item.key!==run.key),run].sort((a,b)=>a.at-b.at||a.key.localeCompare(b.key));
  // Preserve the first result and the last seven attempts for this edition.
  const history=recent.length>8?[recent[0],...recent.slice(-7)]:recent;
  const attempts={...current.attempts,[data.id]:history};
  for(const id of Object.keys(attempts).slice(0,Math.max(0,Object.keys(attempts).length-100)))if(id!==data.id)delete attempts[id];
  persist({v:1,attempts,active:run.done?null:{id:data.id,key:run.key}});
}
function currentRun(){
  const item=state.active?.id===data.id&&state.attempts[data.id]?.find(record=>record.key===state.active.key&&!record.done);
  return item&&item.deck.every(id=>known.has(id))?item:null;
}
function begin(){
  const previous=state.attempts[data.id]??[];
  const deck=signalDeck(data.questions,previous,data.mode==='daily');
  if(deck.length!==5)return;
  update({key:crypto.randomUUID(),deck,replies:[],step:0,done:null,at:Date.now()});
  if(data.mode==='daily')history.replaceState(null,'',localPath(data.id));
  choices=new Set();render(true);
}
function advance(){
  const step=Math.min(run.step+1,5);
  update({...run,step,done:step===5?scoreSignal(run.deck.map(id=>known.get(id)),run.replies):null});
  choices=new Set();render(true);
}
function drawChart(chart){
  const figure=element('figure','','signal-chart');
  figure.append(element('figcaption',chart.title));
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox',`0 0 360 ${chart.values.length*22}`);
  svg.setAttribute('width','360');svg.setAttribute('height',String(chart.values.length*22));svg.setAttribute('aria-hidden','true');
  for(const [i,[name,value]] of chart.values.entries()){
    const bar=document.createElementNS(svg.namespaceURI,'rect');
    for(const [k,v] of Object.entries({x:0,y:i*22+3,width:value/Math.max(...chart.values.map(([,v])=>v))*355,height:13,rx:4}))
      bar.setAttribute(k,String(v));
    bar.setAttribute('class',i%2?'signal-bar-alt':'signal-bar');svg.append(bar);
  }
  const table=element('table');
  for(const [name,value] of chart.values){
    const row=table.insertRow();const term=element('th',name);term.scope='row';
    row.append(term,element('td',value+' '+chart.unit));
  }
  figure.append(svg,table);
  return figure;
}
function progress(done=false){
  const list=element('ol','','signal-steps');
  list.setAttribute('aria-label',t("Round progress","Rundenfortschritt"));
  for(let i=0;i<5;i++){
    const q=known.get(run.deck[i]);
    const li=element('li',String(i+1));
    if(i===run.step)li.setAttribute('aria-current','step');
    if(run.replies[i]!==null&&run.replies[i]!==undefined||i<run.step||done)li.classList.add('answered');
    li.setAttribute('aria-label',`${t("Question","Frage")} ${i+1}: ${q?.withdrawn?t("withdrawn","zurückgezogen"):i<run.step||done?t("finished","abgeschlossen"):i===run.step?t("current","aktuell"):t("upcoming","ausstehend")}`);
    list.append(li);
  }
  return list;
}
function showResults(){
  const result=scoreSignal(run.deck.map(id=>known.get(id)),run.replies);
  const first=(state.attempts[data.id]??[]).find(item=>item.done);
  const text=`POSTLOGIC Signal Check · ${date} · ${result.points}/${result.total} · https://postlogic.online${localPath(data.id)}`;
  const heading=element('h3',`${result.points} ${t("of","von")} ${result.total} ${t("correct","richtig")}`);
  board.append(heading,element('p',first?.key===run.key?t("First completed round","Erste abgeschlossene Runde"):t("Practice repeat","Übungswiederholung")),progress(true));
  if(result.total!==5)board.append(element('p',t("Withdrawn questions were excluded from this score.","Zurückgezogene Fragen zählen nicht zum Ergebnis.")));
  if(run.done&&result.total!==run.done.total)board.append(element('p',`${t("Originally saved","Ursprüngliches Ergebnis")}: ${run.done.points}/${run.done.total}. ${t("The current edition now has withdrawals.","Die Ausgabe enthält inzwischen zurückgezogene Fragen.")}`));
  board.append(element('h4',t("Review these learning goals","Diese Lernziele noch einmal ansehen")));
  const list=element('ul');
  for(const [i,id] of run.deck.entries()){
    const q=known.get(id),answer=run.replies[i]??[];
    if(!q||q.withdrawn)continue;
    const correct=answer.length===q.correct.length&&q.correct.every(x=>answer.includes(x));
    const li=element('li');
    li.append(element('span',(correct?t("Understood \u00b7 ","Verstanden · "):t("Revisit \u00b7 ","Wiederholen · "))+q.goal+' '),link(q.articleTitle,q.href));
    if(!correct)li.append(' ',button(t("Save article","Artikel speichern"),()=>{
      try{
        const saved=JSON.parse(localStorage.getItem('postlogic:saved')??'[]');
        if(!Array.isArray(saved))throw Error();
        localStorage.setItem('postlogic:saved',JSON.stringify([...new Set([...saved.filter(x=>typeof x==='string'),q.article])]));
        live.textContent=t("Saved to Your Reading.","In deiner Leseliste gespeichert.");
      }catch{live.textContent=t("Browser storage is unavailable.","Der Browserspeicher ist nicht verfügbar.");}
    }));
    list.append(li);
  }
  board.append(list);
  const toolbar=element('div','','pills');
  const copy=async value=>{try{await navigator.clipboard.writeText(value);live.textContent=t("Copied.","Kopiert.");}catch{live.textContent=value;}};
  toolbar.append(button(t("Copy result","Ergebnis kopieren"),()=>copy(text)),button(t("Copy quiz link","Quiz-Link kopieren"),()=>copy('https://postlogic.online'+localPath(data.id))),
    button(t("Download result card","Ergebniskarte herunterladen"),()=>downloadCard(result)));
  if(navigator.share)toolbar.append(button(t("Share\u2026","Teilen …"),()=>navigator.share({title:'POSTLOGIC Signal Check',text,url:'https://postlogic.online'+localPath(data.id)}).catch(()=>{})));
  board.append(toolbar,element('p',t("Personal practice result. No certification is implied.","Persönliches Übungsergebnis ohne Zertifizierung.")),
    button(t("Play another round","Eine weitere Runde spielen"),begin,'action'));
}
function downloadCard(result){
  const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=630;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  ctx.fillStyle='#111321';ctx.fillRect(0,0,1200,630);
  ctx.strokeStyle='#a9b8ff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(820,120);ctx.lineTo(990,244);ctx.lineTo(1110,140);ctx.stroke();
  for(const [x,y] of [[820,120],[990,244],[1110,140]]){
    ctx.fillStyle='#a9b8ff';ctx.beginPath();ctx.arc(x,y,12,0,Math.PI*2);ctx.fill();
  }
  ctx.fillStyle='#f3f5ff';ctx.font='bold 54px system-ui';ctx.fillText('POSTLOGIC Signal Check',64,125);
  ctx.font='34px system-ui';ctx.fillText(date,64,200);ctx.font='bold 105px system-ui';
  ctx.fillText(`${result.points}/${result.total}`,64,345);
  ctx.font='26px system-ui';ctx.fillText(t("Personal practice result","Persönliches Übungsergebnis"),64,425);ctx.fillText('postlogic.online'+localPath(data.id),64,550);
  canvas.toBlob(file=>{if(file)download(file,'postlogic-signal-check.png');});
}
function answerView(q){
  const response=run.replies[run.step];
  const heading=element('h3',q.prompt);board.append(heading);
  if(q.withdrawn){
    board.append(element('p',q.withdrawn),button(t("Continue","Weiter"),advance,'action'));return;
  }
  if(q.chart)board.append(drawChart(q.chart));
  board.append(link(t("Learn this on POSTLOGIC \u00b7 ","Auf POSTLOGIC nachlesen · ")+q.heading,q.href));
  const form=element('form','','signal-options');
  const list=element('fieldset');
  list.append(element('legend',q.type==='multiple'?t("Choose every correct option. The full selection counts for one point.","Wähle alle richtigen Antworten. Einen Punkt gibt es nur für die vollständige richtige Auswahl."):t("Choose one answer.","Wähle eine Antwort.")));
  const confirmed=Array.isArray(response);
  let submit;
  for(const [i,option] of q.options.entries()){
    const label=element('label','','signal-option');
    const input=element('input');input.type=q.type==='multiple'?'checkbox':'radio';input.name='option';input.value=String(i);
    input.checked=confirmed?response.includes(i):choices.has(i);input.disabled=confirmed;
    label.append(input,element('span',option));
    if(confirmed&&q.correct.includes(i))label.append(element('strong',t("Correct option","Richtige Antwort"),'signal-correct'));
    else if(confirmed&&response.includes(i))label.append(element('strong',t("Your choice \u00b7 incorrect","Deine Auswahl · falsch"),'signal-wrong'));
    list.append(label);
  }
  form.append(list);board.append(form);
  if(confirmed){
    const correct=response.length===q.correct.length&&q.correct.every(x=>response.includes(x));
    const details=element('details');details.append(element('summary',t("Evidence and further reading","Belege und weiterführende Lektüre")));
    for(const item of q.evidence){const p=element('p');p.append(link(item.name,item.url));details.append(p);}
    board.append(element('p',correct?t("Correct.","Richtig."):t("Review this one.","Schau dir diese Frage noch einmal an."),'signal-answer'),element('p',q.explanation),details,button(t("Continue","Weiter"),advance,'action'));
    live.textContent=correct?t("Answer confirmed as correct.","Deine Antwort ist richtig."):t("Answer confirmed. An explanation is available.","Antwort bestätigt. Eine Erklärung steht bereit.");
  }else{
    form.addEventListener('change',()=>{
      choices=new Set([...new FormData(form).getAll('option')].map(Number));
      submit.disabled=!choices.size;
    });
    submit=element('button',t("Confirm answer","Antwort bestätigen"),'action');submit.type='submit';submit.disabled=!choices.size;form.append(submit);
    form.addEventListener('submit',event=>{
      event.preventDefault();
      if(!choices.size)return;
      const replies=run.deck.map((_,i)=>i===run.step?[...choices]:run.replies[i]??null);
      update({...run,replies});choices=new Set();render(true);
    });
  }
}
function render(focus=false){
  board.replaceChildren();
  const completed=Object.values(state.attempts).flat().filter(item=>item.done);
  recap.replaceChildren(element('p',`${completed.length} ${t("completed rounds on this device. Open a round to review its learning suggestions.","abgeschlossene Runden auf diesem Gerät. Öffne eine Runde, um ihre Leseempfehlungen zu sehen.")}`));
  if(!run){
    if(start)start.hidden=false;
    const resume=root.querySelector('[data-resume-signal]');
    if(resume){
      resume.replaceChildren();
      if(currentRun())resume.append(button(t("Resume round","Runde fortsetzen"),()=>{run=currentRun();render(true);},'action'));
      else if(state.active&&state.active.id!==data.id)resume.append(link(t("Resume a different round","Andere Runde fortsetzen"),localPath(state.active.id)));
      else if((state.attempts[data.id]??[]).some(item=>item.done)){
        const prior=(state.attempts[data.id]??[]).find(item=>item.done&&item.deck.every(id=>known.has(id)));
        if(prior)resume.append(button(t("Review first result","Erstes Ergebnis ansehen"),()=>{run=prior;render(true);}));
      }
    }
    return;
  }
  if(start)start.hidden=true;
  root.querySelector('[data-resume-signal]')?.replaceChildren();
  if(run.done)showResults();
  else{
    board.append(progress(),element('p',`${t("Question","Frage")} ${run.step+1} ${t("of","von")} 5`,'micro muted'));
    answerView(known.get(run.deck[run.step]));
  }
  if(focus){
    const heading=board.querySelector('.signal-answer')??board.querySelector('h3');
    if(heading){heading.tabIndex=-1;heading.focus();}
  }
}
function download(blob,name){
  const url=URL.createObjectURL(blob),a=link(t("Download","Herunterladen"),url);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
start?.addEventListener('click',begin);
root.querySelector('[data-signal-progress]').hidden=false;
root.querySelector('[data-signal-reset]').addEventListener('click',()=>{
  if(confirm(t("Clear your Quiz results and saved rounds on this device?","Ergebnisse und gespeicherte Runden auf diesem Gerät löschen?"))){run=null;persist(emptySignal());choices=new Set();render();}
});
root.querySelector('[data-signal-export]').addEventListener('click',()=>download(new Blob([JSON.stringify(state)],{type:'application/json'}),'postlogic-signal-progress.json'));
root.querySelector('[data-signal-import]').addEventListener('change',async event=>{
  const file=event.target.files?.[0];if(!file)return;
  try{
    if(file.size>importLimit)throw Error();
    const imported=parseSignal(await file.text());
    if(confirm(t("Replace locally saved quiz progress with this file?","Den lokal gespeicherten Quizfortschritt durch diese Datei ersetzen?"))){run=null;persist(imported);choices=new Set();render();}
  }catch{live.textContent=t("The file is invalid. No progress was changed.","Die Datei ist ungültig. Dein Fortschritt bleibt erhalten.");}
  finally{event.target.value='';}
});
window.addEventListener('storage',event=>{
  if(event.key!==key||storageFailed)return;
  state=read();
  if(run){
    const current=state.attempts[data.id]?.find(item=>item.key===run.key);
    if(current)run=current;
    else run=null;
  }
  choices=new Set();render();
  live.textContent=t("Quiz progress updated from another tab.","Der Quizfortschritt wurde aus einem anderen Tab aktualisiert.");
});
run=currentRun();render();
