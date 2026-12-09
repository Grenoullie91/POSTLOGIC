import {followButton} from './today-views.mjs';
import {esc,intro} from './views.mjs';
import {learnSections,evidenceCopy,guideCopy,labCopy,connectionCopy,comparisonCopy,pathCopy} from '../content/german-learning.mjs';
import {connections,evidenceClaims,forecasts,guides} from '../content/learning.mjs';
import {learningPaths,toolProfiles,opportunities,newSignals} from '../content/research.mjs';
import {claimsDue,claimsToWatch} from '../content/claims-to-watch.mjs';
import {practices} from '../content/paper-practice.mjs';
import {comparison} from '../content/comparison.mjs';
import {germanDossiers} from '../content/german-dossiers.mjs';
import {germanSignalTitles} from '../content/german-map-copy.mjs';
import {germanTopics} from '../content/german-topics.mjs';
import {sources,radar as catalogRadar,edition} from '../content/catalog.mjs';
import {labModels} from '../public/lab-models.mjs';
import {describeLab,estimateLab} from '../public/learning-model.mjs';
import {recommend,resolveForecast,connectionFor} from './learning.mjs';
import {germanText} from './german-copy.mjs';
const link=(href,label)=>`<a href="${esc(href)}">${esc(label)}</a>`;
const pairs=rows=>`<dl class="research-terms">${rows.map(([key,value])=>`<dt>${esc(key)}</dt><dd>${esc(value)}</dd>`).join('')}</dl>`;
const sourceLinks=keys=>'<ul>'+keys.map(k=>sources[k]).filter(Boolean).map(s=>'<li>'+link(s.url,s.name)+'</li>').join('')+'</ul>';
const topic=id=>link('/de/topic/'+id,germanTopics[id]?.name??id);
const section=(title,body,id='')=>`<section class="panel research-section"${id?' id="'+esc(id)+'"':''}><h2>${esc(title)}</h2>${body}</section>`;
const page=(title,description,body,wide=false)=>`<div class="inner standard${wide?'':' page-narrow'}">${intro('POSTLOGIC',title,description)}${body}</div>`;
const article=(articles,id,label='Zum Artikel')=>{
  const match=articles.find(a=>a.slug===id);
  return match?link('/de/article/'+id,match.title):link('/article/'+id,label+' (Englisch)');
};

function evidence(articles){
  return evidenceClaims.map((c,index)=>{
    const [title,...copy]=evidenceCopy[index];
    return section(title,pairs(['Untersuchte Aussage','Was gezeigt wurde','Welche Belege noch fehlen','Ein Gegenargument','Derzeitige Einordnung'].map((key,i)=>[key,copy[i]]))+
      '<h3>Verlauf der Quellenprüfung</h3><ol>'+c.history.map(row=>`<li>${esc(row.date??row.year)} · ${link(sources[row.source].url,germanText(row.label))}</li>`).join('')+'</ol><h3>Originalquellen</h3>'+
      sourceLinks(c.refs)+'<p>'+article(articles,c.article)+'</p>',c.id);
  }).join('');
}
function weekend(id){
  if(!id)return '<div class="research-columns">'+guides.map((g,i)=>section(guideCopy[i][0],`<p>${esc(guideCopy[i][1])}</p>${link('/de/weekend/'+g.id,'Zum Experiment')}`)).join('')+'</div>';
  const i=guides.findIndex(g=>g.id===id);
  if(i<0)return null;
  const g=guides[i],[title,result,audience,duration,steps,expected,problem,cleanup]=guideCopy[i];
  return `<h2>${esc(title)}</h2><p>${esc(result)}</p>${pairs([['Für wen?',audience],['Zeitbedarf',duration],['Kosten','Kein kostenpflichtiger Dienst erforderlich. Die Paketinstallation benötigt Internetzugang und lokalen Speicher.'],['Voraussetzungen','Für den dokumentierten Test wird Python 3.12 mit virtueller Umgebung und pip empfohlen.'],['Getestete Version',g.version+' mit Python 3.12.3, '+g.tested]])}
  <p>${link('https://github.com/'+g.repo,g.repo)} · ${link(g.licenseUrl,g.license)} · ${link(g.guide,'Offizielle Dokumentation')}</p>
  <h2>Schritte</h2><ol>${steps.map(step=>'<li>'+esc(step)+'</li>').join('')}</ol>
  <p><a download href="/examples/${esc(g.file)}">Beispiel herunterladen</a></p>
  <pre class="learn-example"><code>${esc('python3 -m venv .venv\nsource .venv/bin/activate\npython -m pip install '+g.package+'\npython '+g.file)}</code></pre>
  <h2>Ergebnis prüfen</h2><p>${esc(expected)}</p><h2>Wenn die Prüfung fehlschlägt</h2><p>${esc(problem)}</p><h2>Aufräumen</h2><p>${esc(cleanup)}</p>`;
}
function examples(articles){
  return '<p>'+link('/de/signal-check?mode=evidence','Das Belegspiel starten')+'</p>'+labModels.map(model=>{
    const [title,question,labels,explanation]=labCopy[model.id];
    const initial=Object.fromEntries(model.inputs.map(([key,,value])=>[key,value]));
    return `<section class="panel research-section learning-module" id="${model.id}"><h2>${esc(title)}</h2><p>${esc(question)}</p><p class="muted">Beispielwerte. Die Berechnung läuft in diesem Browser.</p>
    <form data-lab="${model.id}"><fieldset><legend>Annahmen verändern</legend>${model.inputs.map(([key,,value,min,max,step],i)=>`<label class="learn-field">${esc(labels[i])}<input type="number" name="${key}" value="${value}" min="${min}" max="${max}" step="${step}" required></label>`).join('')}
    <button type="reset" class="pill">Zurücksetzen</button></fieldset><p class="learn-result" data-lab-result role="status">${esc(describeLab(model.id,estimateLab(model.id,initial),'de'))}</p></form>
    <p>${esc(explanation)}</p><p>${link(model.source[1],model.source[0])} · ${article(articles,model.article)}</p></section>`;
  }).join('')+permissionControls()+costControls()+'<script type="module" src="/learning-client.mjs"></script>';
}
function permissionControls(){
  const controls=[['read','Beispielanfrage lesen'],['draft','Antwort entwerfen'],['submit','Entscheidung absenden'],['confirmed','Eine benannte Person hat die Entscheidung freigegeben']];
  return `<section class="panel research-section learning-module" id="agent-permissions-explainer" data-learning="permissions"><h2>Berechtigungen für Agenten</h2><p>Die Auswahl steuert nur diese Simulation.</p><fieldset><legend>Berechtigungen für das Beispiel vergeben</legend>
  ${controls.map(([key,label])=>`<label class="learn-check"><input type="checkbox" name="${key}"${key==='draft'?' checked':''}> ${label}</label>`).join('')}</fieldset>
  <div class="learn-result" data-learning-result aria-live="polite"><p>Zu Beginn ist nur das Entwerfen möglich.</p></div><p>Zum Absenden sind Lesen, Entwerfen, Sendeberechtigung und persönliche Freigabe erforderlich.</p></section>`;
}
function costControls(){
  const fields=[['input','Eingabe-Token je Anfrage',1000,1e7,1],['output','Ausgabe-Token je Anfrage',500,1e7,1],['requests','Anfragen je Tag',20,1e8,1],['inputRate','USD je Million Eingabe-Token',1,1e5,'any'],['outputRate','USD je Million Ausgabe-Token',4,1e5,'any']];
  return `<section class="panel research-section learning-module" id="inference-cost-explorer" data-learning="cost"><h2>Inferenzkosten berechnen</h2><p>Illustrative Preise ohne Anbieterbezug.</p><fieldset><legend>Annahmen verändern</legend>
  ${fields.map(([id,label,value,max,step])=>`<label class="learn-field">${label}<input type="number" min="0" max="${max}" step="${step}" name="${id}" value="${value}"></label>`).join('')}</fieldset>
  <div class="learn-result" data-learning-result aria-live="polite"><p>Beispiel: 0,003 USD je Anfrage, 0,06 USD je Tag und 1,80 USD je 30 Tage.</p></div><p>Werkzeuge, Wiederholungen, Rabatte, Betrieb, Support und Steuern sind nicht eingerechnet.</p></section>`;
}
function compare(url,articles,day){
  const selection=url.searchParams.getAll('item');
  const ids=new Set(selection.length||url.searchParams.has('selection')?selection:comparison.options.map(x=>x.id));
  const options=comparison.options.map((item,i)=>({item,copy:comparisonCopy[i]})).filter(({item})=>ids.has(item.id));
  return `<p>Dokumentation geprüft am <time datetime="${comparison.checked}">${comparison.checked}</time>.</p>
  ${Date.parse(day)-Date.parse(comparison.checked)>90*86400000?'<p role="status">Die Prüfung liegt mehr als 90 Tage zurück. Prüfe Kompatibilität, Lizenzen und Versionshinweise erneut.</p>':''}
  <form class="panel stack-form" action="/de/research/compare" method="get"><fieldset><legend>Ansätze auswählen</legend>
  ${comparison.options.map(x=>`<label class="learn-check"><input type="checkbox" name="item" value="${x.id}"${ids.has(x.id)?' checked':''}> ${esc(x.name)}</label>`).join('')}</fieldset>
  <input type="hidden" name="selection" value="1"><button class="action">Auswahl vergleichen</button></form>
  <div class="research-columns">${options.map(({item,copy})=>section(item.name,pairs([['Aufgabe',copy[0]],['Betrieb',copy[1]],['Modelldateien',copy[2]],['Qualität und Laufzeit','Unter gemeinsamen Bedingungen nicht gemessen.'],['Gesamtkosten','Nicht untersucht. Rechne Hardware, Auslastung, Energie und Wartung ein.'],['Grenzen',copy[3]]])+
  '<p>'+link(item.license,item.id==='vllm'?'Apache-2.0 (Laufzeitcode)':'MIT (Code)')+' · '+link(item.docs,'Projektdokumentation')+'</p>')).join('')||'<p>Wähle mindestens einen Ansatz aus.</p>'}</div>
  <p>Halte Modell, Genauigkeit, Hardware und Prompts konstant. Definiere Parallelität und Ausgabelänge. Miss neben der Qualität auch die hohen Latenzperzentile und den Ressourcenverbrauch.</p>
  <p>${article(articles,'local-inference-capacity')} · ${link('/de/try#local-ai-queue','Warteschlange modellieren')}</p>`;
}
const choices={
 task:['Aufgabe',{documents:'In Dokumenten nach Belegen suchen',structured:'Tabellen erkunden',workflow:'Prüfbaren Ablauf bauen','technical-research':'Technische Recherche organisieren'}],
 deployment:['Betrieb',{either:'Beides',local:'Nur lokal',managed:'Betreuter Dienst'}],
 privacy:['Datenschutz',{general:'Freigegebenes Material darf geteilt werden','local-only':'Quelldaten bleiben lokal'}],
 license:['Lizenz',{unspecified:'Bedingungen je Ansatz prüfen',verified:'Dokumentierte wiederverwendbare Lizenz bevorzugen'}],
};
function stack(url){
  const selected=Object.fromEntries(Object.keys(choices).map(key=>[key,url.searchParams.get(key)?.slice(0,40)]));
  const results=selected.task?recommend(selected):null;
  return `<form class="panel stack-form" action="/de/stack#options" method="get">
  ${Object.entries(choices).map(([id,[label,values]])=>`<label>${label}<select name="${id}">${Object.entries(values).map(([key,title])=>`<option value="${key}"${selected[id]===key?' selected':''}>${esc(title)}</option>`).join('')}</select></label>`).join('')}
  <button class="action">Ansätze vergleichen</button></form>${results?(results.length?'<div id="options">'+results.map(r=>section(germanText(r.title),pairs([['Warum geeignet?',r.why],['Voraussetzungen',r.min],['Grenzen',r.limits],['Lizenz',r.license],['Alternative',r.alternative]].map(([key,value])=>[key,germanText(value)]))+'<p>'+r.sources.map((href,i)=>link(href,'Quelle '+(i+1))).join(' · ')+' · '+link('/de'+r.path,'Erklärung lesen')+'</p>')).join('')+'</div>':'<p id="options">Für diese Bedingungen sind weniger als zwei geeignete Ansätze dokumentiert.</p>'):''}`;
}
const states={'Open':'Offen','Supported so far':'Bislang gestützt','Partially met':'Teilweise erfüllt','Met':'Erfüllt','Not met':'Nicht erfüllt','Inconclusive':'Nicht entscheidbar',unresolved:'Offen'};
const state=value=>states[value]??germanText(value);
function watch(day){
  const due=new Set(claimsDue(day).map(x=>x.id));
  return claimsToWatch.map(c=>section(germanText(c.title),
    `${followButton('forecast:'+c.id,germanText(c.title))}<p>${esc(c.speaker)} · <time datetime="${esc(c.date)}">${esc(c.date)}</time></p>
    <blockquote lang="en"><p>${esc(c.quote)}</p></blockquote><p>${link(c.source,'Originalquelle')} · ${topic(c.topic)}</p>
    ${pairs([['Status',state(c.history.at(-1)?.status??'unresolved')],['Prüfkriterien',germanText(c.criteria)],['Nächste Quellenprüfung',c.next+(due.has(c.id)?' · Fällig':'')]])}
    <h3>Verlauf</h3><ol>${c.history.map(row=>`<li>${esc(row.date)} · ${esc(state(row.status))} · ${esc(germanText(row.reason))} · ${link(row.source,'Beleg')}</li>`).join('')}</ol>`,c.id)).join('');
}
function forecast(day){
  return forecasts.map(f=>section(germanText(f.title),`${followButton('forecast:'+f.id,germanText(f.title))}<p>${esc(state(resolveForecast(f,day)))} · Angelegt am ${f.opened} · Prüfung bis ${f.deadline}</p>
  ${pairs([['Vorhersage',f.statement],['Begründung',f.rationale],['Bedingungen',f.conditions],['Bewertungskriterien',f.criteria]].map(([key,value])=>[key,germanText(value)]))}
  <p>${link(f.source,'Ursprünglicher Versionsverlauf')} · ${link(f.support,'Kontext und API-Dokumentation')}</p>
  <h3>Verlauf</h3><ol>${f.history.map(row=>`<li>${esc(row.at)} · ${esc(state(row.status))} · ${esc(germanText(row.note))}${row.source?' · '+link(row.source,'Beleg'):''}</li>`).join('')}</ol>`,f.id)).join('');
}
function signalList(articles){
  return '<ol class="radar-list">'+[...newSignals,...catalogRadar].map(s=>{
    const ref=sources[s.source];
    const linked=s.articles??(germanDossiers[s.topic]?.articles??[]).slice(0,2);
    return `<li id="${esc(s.slug??'research-'+s.source)}"><div><h3>${esc(germanSignalTitles[s.source]??germanText(s.title))}</h3>
    <p>${esc(germanText(s.note))}</p><p><strong>Warum das wichtig ist</strong> ${esc(germanText(s.why??s.caveat))}</p>
    ${s.why?'<p>'+esc(germanText(s.caveat))+'</p>':''}
    <p class="muted">${esc(ref.date??ref.year)} · Geprüft am ${esc(s.checked??ref.checked)}</p>
    ${sourceLinks([s.source])}<p>${linked.map(slug=>article(articles,slug)).join(' · ')}</p></div>${topic(s.topic)}</li>`;
  }).join('')+'</ol>';
}
const practiceTitles={'Integrated lithium niobate photonic circuit':'Integrierter photonischer Lithiumniobat-Schaltkreis','Implanted spin-wave waveguides':'Implantierte Wellenleiter für Spinwellen'};
function practiceList(articles,repositories){
  const tracked=new Set(repositories.map(repo=>repo.name.toLowerCase()));
  return '<div class="research-columns">'+practices.map(p=>{
    const repo=p.repository&&tracked.has(p.repository.toLowerCase())?'/de/radar/repos/'+p.repository.split('/').map(encodeURIComponent).join('/'):'';
    return section(practiceTitles[p.title]??p.title,
      '<p class="muted">Quelle geprüft · '+esc(sources[p.source].year)+'</p>'+
      pairs([['Problem',p.problem],['Ergebnis',p.result],['Methode und Grenzen',p.methods],['Modelle und Daten',p.artifacts],
        ['Hardware',p.hardware],['Erster Test',p.first],['Vor dem Einsatz',p.remaining]].map(([key,value])=>[key,germanText(value)]))+
      (p.code?'<p>Code verfügbar · '+link(p.code[1],p.code[0]+' in der untersuchten Revision')+'. '+esc(germanText(p.code[2]))+'</p>':'<p>Code-Verfügbarkeit hier nicht geprüft.</p>')+
      '<p class="muted">Von POSTLOGIC nicht reproduziert. Unabhängige Reproduktion hier nicht geprüft.</p>'+
      sourceLinks([p.source])+'<p>'+article(articles,p.article)+' · '+topic(p.topic)+(repo?' · '+link(repo,'Profil in Repo Radar'):'')+'</p>','practice-'+p.id);
  }).join('')+'</div>';
}
function research(articles,repositories){
  return `<nav class="pills" aria-label="Forschungsbereiche">${[['#radar','Research Radar'],['#paper-practice','Forschung in der Praxis'],['/de/research/compare','Ansätze vergleichen'],['#dossiers','Dossiers'],['#paths','Lernpfade'],['#lab-method','Lab Notes']].map(([href,label])=>link(href,label)).join(' · ')}</nav>
  ${section('Research Radar',signalList(articles),'radar')}
  <section class="research-section" id="paper-practice"><h2>Forschung in der Praxis</h2>${practiceList(articles,repositories)}</section>
  <div class="research-columns">${section('Themendossiers','<ul>'+Object.entries(germanDossiers).map(([id,d])=>`<li>${link('/de/topic/'+id+'#dossier',d.title)}</li>`).join('')+'</ul>','dossiers')}
  ${section('Lernpfade','<ul>'+Object.entries(pathCopy).map(([id,[title]])=>`<li>${link('/de/path/'+id,title)}</li>`).join('')+'</ul>','paths')}</div>
  ${section('Werkzeuge und Materialien',toolProfiles.map(p=>`<article><h3>${esc(p.title)}</h3><p>${esc(germanText(p.scope))}</p>${sourceLinks([p.source])}<p>${article(articles,p.article)} · ${topic(p.topic)}</p></article>`).join(''))}
  ${section('Anwendungsmöglichkeiten',opportunities.map(p=>`<article><h3>${esc(germanText(p.title))}</h3>${pairs([['Problem',p.problem],['Zielgruppe',p.audience],['Lücke',p.gap],['Ansatz',p.approach],['Anforderungen',p.requirements],['Risiken',p.risk],['Erster Test',p.validation]].map(([key,value])=>[key,germanText(value)]))}<p>${article(articles,p.article)} · ${topic(p.topic)}</p></article>`).join(''))}
  <section class="panel research-section prose" id="lab-method"><h2>Lab Notes</h2>
  <p>${link('/de/contribute?kind=experiment','Ein Experiment oder einen Reproduktionsversuch einreichen')}</p>
  <h3>Synthetisches Laborbeispiel</h3><p>Diese Vorschau enthält keine Ergebnisse aus der veröffentlichten Forschungsbibliothek.</p></section>`;
}
function brief(articles){
  return `<p class="micro muted">Ausgabe · <time datetime="${edition}">${edition}</time></p>
  <p>Drei fiktive Übungen zeigen, wie man Messbedingungen, eine Freigabe und das Ergebnis eines Pilotversuchs dokumentieren kann.</p>
  <ul class="brief-list"><li>${article(articles,'memory-wall')}</li><li>${article(articles,'agent-permissions')}</li><li>${article(articles,'europe-workflow')}</li></ul>
  ${section('Research Radar',signalList(articles),'radar')}`;
}
export function germanLearningRoute(path,url,articles,day,repositories=[],now=new Date()){
  const info={
    '/research':['Forschung','Themendossiers, Lernpfade, Originalquellen und Experimente.',()=>research(articles,repositories),true],
    '/research/compare':['Vergleich im Kontext','Drei Ansätze für Sprachmodelle auf eigener Hardware.',()=>compare(url,articles,day)],
    '/brief':['Das Briefing','Schnittstellen, die kommende Rechnersysteme prägen.',()=>brief(articles),true],
    '/learn':['Lernen mit konkreten Fragen','Prüfe Belege, teste eine Idee oder vergleiche technische Ansätze.',()=>'<div class="research-columns">'+Object.entries(learnSections).map(([href,[title,description]])=>section(title,'<p>'+esc(description)+'</p>'+link('/de'+href,'Öffnen'))).join('')+'</div>',true],
    '/evidence':[...learnSections['/evidence'],()=>evidence(articles)],
    '/try':[...learnSections['/try'],()=>examples(articles)],
    '/stack':[...learnSections['/stack'],()=>stack(url)],
    '/claims':[...learnSections['/claims'],()=>watch(day)],
    '/forecasts':[...learnSections['/forecasts'],()=>forecast(day)],
    '/connection':[...learnSections['/connection'],()=>{
      const current=connectionFor(now);
      return [current,...connections.filter(c=>c!==current)].map(c=>{
        const [title,relation,description]=connectionCopy[connections.indexOf(c)];
        return section(title,`<p class="muted">${esc(relation)}</p><p>${c.topics.map(topic).join(' · ')}</p><p>${esc(description)}</p>${sourceLinks(c.refs)}<p>${article(articles,c.article)} · ${link('/de/path/'+c.path,'Zum Lernpfad')}</p>`,c.id);
      }).join('');
    }],
  };
  if(path==='/weekend'||path.startsWith('/weekend/')){
    const body=weekend(path==='/weekend'?null:path.slice(9));
    if(body===null)return null;
    info[path]=[...learnSections['/weekend'],()=>body];
  }
  if(path.startsWith('/path/')){
    const id=path.slice(6);
    if(!Object.hasOwn(pathCopy,id))return null;
    const [title,description,requirements,prompts]=pathCopy[id];
    const record=learningPaths[id];
    info[path]=['Lernpfad: '+title,description,()=>section('Vorbereitung','<p>'+esc(requirements)+'</p>')+
      '<h2>Lesereihenfolge</h2><ol class="radar-list">'+record.steps.map(([slug],i)=>`<li><div><h3>${article(articles,slug)}</h3><p>${esc(prompts[i])}</p></div></li>`).join('')+'</ol><p>'+topic(record.next)+' · '+link('/de/research#paths','Alle Lernpfade')+'</p>'];
  }
  if(!Object.hasOwn(info,path))return null;
  const [title,description,render,wide]=info[path];
  return {title,description,body:page(title,description,render(),wide)};
}
