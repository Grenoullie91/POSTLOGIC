import {practices} from '../../content/paper-practice.mjs';
import {followButton} from '../today-views.mjs';
import {esc,intro} from '../views.mjs';
import {repoPath,radarAvatars} from './views.mjs';
import {categories,eligible,version} from './model.mjs';
import {inScope} from './classification.mjs';

const names={agents:'KI-Agenten',local:'Lokale KI',coding:'Programmierung und Automatisierung',knowledge:'Wissenssysteme',silicon:'Jenseits von Silizium',business:'KI im Unternehmenseinsatz'};
const categoryTexts={
  agents:['Führt KI-Aufgaben, Werkzeuge oder Agentenzustände aus oder koordiniert sie.','Ein Chatbot oder eine reine Prompt-Liste reicht nicht.','Beispiel: eine Laufzeit für Werkzeugaufrufe. Bei einer Chat-Oberfläche muss die Ablaufsteuerung belegt sein.'],
  local:['Führt Modellartefakte lokal aus, bereitet sie vor oder stellt sie für Inferenz bereit.','Ein reiner Cloud-API-Wrapper reicht nicht.','Beispiele: Tokenizer und lokale Laufzeiten. Hybride Clients brauchen eine lokale Komponente.'],
  coding:['Unterstützt Entwicklung, Tests, Fehlersuche oder automatisiert Entwicklungsabläufe.','Ein Tutorial ohne wiederverwendbare Werkzeuge reicht nicht.','Beispiel: Testautomatisierung. Ein allgemeines Dashboard braucht Funktionen für die Entwicklung.'],
  knowledge:['Speichert, indiziert, durchsucht oder erschließt strukturiertes Wissen.','Eine reine Linksammlung reicht nicht.','Beispiel: Datasette. Ein Dokumentenbetrachter braucht eine Daten- oder Suchfunktion.'],
  silicon:['Implementiert, evaluiert oder simuliert neuromorphe, photonische, magnonische, analoge oder alternative Rechentechniken.','Allgemeine neuronale Anwendungen, Finanzbots und reine Schlagwortlisten reichen nicht.','Beispiel: Simulatoren für impulsbasierte Netze. Fachanwendungen benötigen eine konkrete Implementierung.'],
  business:['Unterstützt einen wiederholbaren Arbeitsprozess, eine Kontrolle oder eine betriebliche Entscheidung.','Spekulativer Handel, Preisalarme und allgemeine Chat-Oberflächen sind ausgeschlossen.','Beispiel: Freigabeabläufe. Ein Chatbot muss einem dokumentierten Geschäftsprozess dienen.'],
};
const portraits={
  'simonw/datasette':[
    'Datasette stellt SQLite-Daten im Browser und in strukturierten Ausgabeformaten bereit.',
    'Die gesichteten JSON-Tests beschreiben, wie Abfrage und Parameter zusammen mit einer Tabellenantwort ausgegeben werden können.',
    'Die Tests beschreiben eine Schnittstelle an einem konkreten Stand. Sie belegen weder Vollständigkeit noch Herkunft eines konkreten Datensatzes.',
  ],
  'huggingface/tokenizers':[
    'Hugging Face Tokenizers wandelt Text in Modelleingaben um. Die Python-Anbindung ist unter anderem bei Batches mit unterschiedlich langen Anfragen relevant.',
    'Die gesichtete Rust-Anbindung stellt die Attention-Maske unabhängig von den Token-IDs bereit. Ein Integrationstest kann beides an der Schnittstelle zum Inferenzdienst prüfen.',
    'Die README kennzeichnet die Schnittstelle als experimentell. Die Stichprobe belegt weder Benchmarkwerte noch Kompatibilität mit anderen Versionen.',
  ],
};
const criteria={utility:'Praktischer Nutzen',movement:'Beobachtete Veränderung',health:'Veröffentlichte Releases',documentation:'Dokumentationsstichprobe',relevance:'Redaktionelle Relevanz'};
const evidence={project:'Projektangabe',code:'Beobachtung am Quellcode',tested:'Getestetes Ergebnis',snapshot:'Beobachteter Stand',interpretation:'Einordnung',scenario:'Szenario',license:'Lizenznachweis'};
const dateText=new Intl.DateTimeFormat('de-DE',{dateStyle:'medium',timeZone:'UTC'});
const number=new Intl.NumberFormat('de-DE');
const delta=new Intl.NumberFormat('de-DE',{signDisplay:'exceptZero'});
const date=value=>value&&Number.isFinite(Date.parse(value))?`<time datetime="${esc(value)}">${dateText.format(new Date(value))}</time>`:'Nicht verfügbar';
const change=value=>value==null?'kein Vergleichswert':delta.format(value);
const weekPath=edition=>'/de/radar/week/'+edition.week+(edition.revision>1?'?revision='+edition.revision:'');
export const germanRepoPath=repo=>'/de'+repoPath(repo);
const projectLink=repo=>`<a href="${germanRepoPath(repo)}">${esc(repo.name)}</a>`;
const ul=(arr,render)=>'<ul class="brief-list">'+arr.map(render).join('')+'</ul>';
const github=repo=>'<a href="https://github.com/'+esc(repo.name)+'" rel="noreferrer">Auf GitHub ansehen</a>';
const original=(value,label='Originaltext',lang='')=>`<details><summary>${label}</summary><p lang="${lang}">${esc(value)}</p></details>`;
const articleList=articles=>ul(articles,a=>`<li><a href="/de/article/${esc(a.slug)}">${esc(a.title)}</a></li>`);
const titles=(articles,posts)=>articles.filter(a=>posts.some(post=>post.slug===a.slug));
function owner(person,full=false){
  if(!person)return '';
  const size=full?64:32;
  const avatar=radarAvatars.has(person.id)?`<img src="/media/radar/${person.id}.webp" width="${size}" height="${size}" loading="lazy" decoding="async" alt="">`:'';
  const role=person.role==='Repository owner'?'Inhaber des Repositorys':person.role==='Maintainer'?'Maintainer':person.role;
  return `<div class="repo-owner ${full?'repo-owner-full':''}"><span class="repo-avatar" style="--avatar-size:${size}px"><span aria-hidden="true">${esc(person.handle.slice(0,2).toUpperCase())}</span>${avatar}</span>
    <div><span class="micro muted">${esc(role)} · ${person.accountType==='Organization'?'Organisation':'Person'}</span>
    <a href="${esc(person.url)}">${esc(person.displayName??person.handle)}</a>${full?`<span class="muted">Geprüft am ${date(person.checked)}</span>`:''}</div></div>`;
}
function license(record={}){
  const reported=record.reported??record.id;
  const base=reported?'Von GitHub gemeldete Lizenz: '+esc(reported):'Keine von GitHub gemeldete Lizenz';
  if(!record.file?.commit)return base+' · Prüfung ausstehend';
  const status=record.status==='Conflicting license metadata'?'Metadaten widersprechen sich. Prüfung erforderlich.':'Lizenzdatei abgerufen';
  return base+` · <a href="${esc(record.file.url)}">${status}</a> · ${date(record.file.checked)} · <code>${esc(record.file.commit.slice(0,12))}</code>`;
}
const follow=repo=>followButton('repo:'+repo.id,repo.name);
function selectionEvidence(entry,edition){
  const e=entry.evidence;
  const observations={
    movement:entry.delta?`Stars ${change(entry.delta.stars)} · Forks ${change(entry.delta.forks)} · ${date(entry.delta.from)} bis ${date(entry.delta.to)}`:null,
    health:entry.releases==null?null:`${number.format(entry.releases)} Releases erfasst · ${date(edition.start)} bis ${date(edition.end)}`,
    documentation:e?'Dokumentation und Projektdateien stichprobenartig geprüft.':null,
  };
  return `<details><summary>Grundlage der Bewertung</summary><dl>${Object.entries(criteria).map(([id,label])=>
    `<dt>${label}</dt><dd>${entry.values[id]==null?'Nicht bewertet':observations[id]??'Redaktionell bewertet'}</dd>`).join('')}</dl>
    ${e?`<p>Commit <code>${esc(e.commit.slice(0,12))}</code> · Stichprobe geprüft am ${date(e.at)}. Die Aussage gilt für die ausgewählten Dateien.</p>
    <ul>${[...e.code,...e.project].map(f=>`<li><a href="${esc(f.url)}">${esc(f.path)}</a></li>`).join('')}</ul>`:'<p>Keine Stichprobe aus der Implementierung erfasst.</p>'}</details>`;
}
function rankList(title,entries,store,articles,edition,{movers=false,unranked=false}={}){
  const tag=unranked?'ul':'ol';
  return `<section class="research-section"><h2>${title}</h2>${entries.length?`${unranked?'<p>Auswahl nach Beleglage, alphabetisch sortiert.</p>':''}<${tag} class="repo-ranking">${entries.map(entry=>{
    const current=store.repository(entry.id);
    if(!current)return '<li class="panel">Der archivierte Eintrag ist derzeit nicht verfügbar.</li>';
    const posts=titles(articles,store.profile(current.name)?.posts??[]);
    const code=entry.evidence?.code?.[0];
    const reason=code?`Implementierungsstichprobe in <code>${esc(code.path)}</code> am dokumentierten Commit.`:entry.delta?'Vergleichbare Beobachtung über eine Woche.':'';
    return `<li class="panel"${movers?' id="ranked-repo-'+entry.id+'"':''}><div class="repo-rank">${unranked?'':`<span aria-label="Rang ${entry.rank}">${entry.rank}</span>`} <span class="micro muted">${esc(names[entry.category])}</span></div>
      <h3>${projectLink(current)}</h3>${owner(entry.owner)}${follow(current)}${reason?'<p>'+reason+'</p>':''}
      ${unranked?selectionEvidence(entry,edition):''}<p class="muted">${movers?`Stars ${change(entry.delta.stars)} · Forks ${change(entry.delta.forks)} · Rangänderung ${change(entry.rankChange)} · `:''}
      Geprüft am ${date(entry.checked)} · ${license(entry.license)}</p>
      ${entry.attention?'<p class="muted">Ungewöhnlicher Anstieg der Aufmerksamkeit. Die Ursache ist nicht geklärt.</p>':''}
      <p>${github(current)} · <a href="${germanRepoPath(current)}">Belege und Profil</a></p>${posts.length?articleList(posts.slice(0,1)):''}</li>`;
    }).join('')}</${tag}>`:`<p class="muted">${movers?'Für Veränderungen im Wochenvergleich fehlen geeignete Vergleichsdaten.':'Noch keine Projekte mit ausreichender Beleglage für diese Liste.'}</p>`}</section>`;
}
function editionSections(edition,store,articles){
  if(!edition)return '<p class="muted">Die erste verifizierte Beobachtung steht noch aus.</p>';
  return `<section class="panel repo-edition"><h2>${edition.baseline?'Erste Bestandsaufnahme':'Wochenausgabe'} · ${esc(edition.week)}</h2>
  <p>Stand ${date(edition.end)} · ${number.format(edition.total)} geeignete Beobachtungen · Methode ${esc(edition.method)} · Version ${edition.revision}</p>
  ${edition.revisionReason?original(edition.revisionReason,'Versionshinweis im Original'):''}
  <p>Die Auswertung berücksichtigt von POSTLOGIC beobachtete Repositories. ${edition.baseline?'Die erste Ausgabe erlaubt keinen Wochenvergleich.':''}</p>
  <a href="${weekPath(edition)}">Link zu dieser Ausgabe</a> · <a href="/de/radar/methodology">So werden Projekte bewertet</a></section>
  ${rankList('Veränderungen im Wochenvergleich',edition.movers??[],store,articles,edition,{movers:true})}
  ${rankList('Redaktionelle Auswahl',edition.picks,store,articles,edition,{unranked:edition.selectionsUnranked})}
  ${rankList('Neue und kleinere Projekte',edition.emerging,store,articles,edition,{unranked:edition.selectionsUnranked})}`;
}
export function radarHomeGerman(store,articles,{query='',category='',page=1}={}){
  const text=query.toLocaleLowerCase('de');
  const found=store.repositories().filter(r=>inScope(r)&&(!category||r.category===category)&&
    (!text||[r.name,r.description,...r.topics,names[r.category]].join(' ').toLocaleLowerCase('de').includes(text)))
    .sort((a,b)=>a.name.localeCompare(b.name,'de'));
  const size=24;
  const pages=Math.max(1,Math.ceil(found.length/size)),current=Math.min(pages,Math.max(1,Math.trunc(page)));
  const selected=found.slice((current-1)*size,current*size);
  const pager=p=>esc('/de/radar?'+new URLSearchParams({category,q:query,page:String(p)})+'#tracked');
  return `<div class="inner standard">${intro('POSTLOGIC Repo Radar','Repo Radar','Öffentliche GitHub-Projekte, belegte Beobachtungen zu festen Commits und die Menschen hinter den Projekten.')}
  <nav class="pills" aria-label="Abschnitte des Repo Radars"><a class="pill" href="#tracked">Beobachtete Projekte</a>
  <a class="pill" href="/de/radar/methodology">Methodik</a><a class="pill" href="/de/radar/feed.xml">RSS</a><a class="pill" href="/de/radar/today">Tagesbriefing</a></nav>
  <p><a href="/de/contribute?kind=repository">Ein Repository zur redaktionellen Prüfung vorschlagen</a></p>
  ${editionSections(store.latest(),store,articles)}<section class="research-section" id="tracked"><h2>Beobachtete Projekte</h2>
  <form class="search-form" method="get" action="/de/radar#tracked"><label>Repositories suchen<input type="search" name="q" value="${esc(query)}" maxlength="100"></label>
  <div><label for="repo-category">Kategorie</label><select name="category" id="repo-category"><option value="">Alle Kategorien</option>
  ${Object.entries(names).map(([id,name])=>`<option value="${id}"${category===id?' selected':''}>${esc(name)}</option>`).join('')}</select></div><button class="action">Suchen</button></form>
  <p role="status">${number.format(found.length)} ${found.length===1?'Projekt':'Projekte'} · Seite ${current} von ${pages}</p>
  ${selected.length?ul(selected,r=>`<li>${projectLink(r)}<span>${esc(names[r.category])} · ${r.kind==='learning resource'?'Lernressource':'Software'} · ${license(r.license)}</span></li>`):'<p>Keine Projekte für diese Suche gefunden.</p>'}
  <nav class="pills" aria-label="Seiten im Repository-Verzeichnis">${current>1?`<a class="pill" href="${pager(current-1)}">Vorherige Seite</a>`:''}${current<pages?`<a class="pill" href="${pager(current+1)}">Nächste Seite</a>`:''}</nav></section>
  ${store.editions().length?`<section class="research-section"><h2>Ausgabenarchiv</h2>${ul(store.editions(),e=>`<li><a href="${weekPath(e)}">${esc(e.week)} · Version ${e.revision}</a></li>`)}</section>`:''}</div>`;
}
export function radarWeekGerman(edition,store,articles){
  const linked=titles(articles,store.published().filter(a=>a.body.edition===edition.week));
  return `<div class="inner standard"><a href="/de/radar">Repo Radar</a>${intro('Ausgabenarchiv',edition.week,'Auswahl und Messwerte aus dieser Ausgabe.')}
  <nav class="pills" aria-label="Versionen der Ausgabe">${store.editionRevisions(edition.week).map(r=>`<a class="pill" href="/de/radar/week/${esc(edition.week)}?revision=${r}"${r===edition.revision?' aria-current="page"':''}>Version ${r}</a>`).join('')}</nav>
  ${editionSections(edition,store,articles)}${linked.length?`<section><h2>Analysen zu dieser Ausgabe</h2>${articleList(linked)}</section>`:''}</div>`;
}
export function radarProfileGerman({repo,history,analysis,posts},store,articles){
  const related=store.repositories().filter(r=>r.id!==repo.id&&r.category===repo.category&&eligible(r))
    .sort((a,b)=>b.topics.filter(t=>repo.topics.includes(t)).length-a.topics.filter(t=>repo.topics.includes(t)).length||a.id-b.id).slice(0,4);
  const appearances=store.editions().map(row=>store.edition(row.week,row.revision)).filter(e=>e&&[...e.picks,...(e.movers??[]),...e.emerging].some(r=>r.id===repo.id));
  const linked=titles(articles,posts),portrait=analysis&&portraits[repo.name];
  const research=inScope(repo)?practices.filter(item=>item.repository?.toLowerCase()===repo.name.toLowerCase()):[];
  return `<div class="inner standard page-narrow repo-profile"><a href="/de/radar">Repo Radar</a>${intro(inScope(repo)?names[repo.category]:'Außerhalb des aktuellen Verzeichnisses',repo.name,'')}
  ${repo.description?original(repo.description,'Projektbeschreibung von GitHub im Original'):''}
  <p>${github(repo)} · <a href="/de/topic/${categories[repo.category][1]}">Zugehöriges Thema</a></p>${follow(repo)}
  <section class="panel research-section"><h2>Personen und Organisationen</h2>${owner(repo.owner,true)}<p><a href="https://github.com/${esc(repo.name)}/graphs/contributors">Mitwirkende auf GitHub</a></p>
  ${analysis?.maintainers?.length?ul(analysis.maintainers,m=>'<li>'+owner(m)+'</li>'):''}<p>Repository-Lizenz · ${license(repo.license)}</p></section>
  ${research.length?`<section class="research-section"><h2>Forschung und Praxis</h2><ul>${research.map(item=>`<li><a href="/de/research#practice-${esc(item.id)}">${esc(item.title)}</a> · <a href="/de/topic/${esc(item.topic)}">Thema</a></li>`).join('')}</ul></section>`:''}
  ${portrait?`<section class="research-section"><h2>Warum sich ein genauerer Blick lohnt</h2>${portrait.map(text=>'<p>'+esc(text)+'</p>').join('')}
  <p>POSTLOGIC hat die Quellen geprüft und den Code für dieses Profil nicht ausgeführt.</p></section>`:''}
  ${appearances.length?`<section class="research-section"><h2>In Repo Radar erfasst</h2>${ul(appearances.slice(0,8),e=>`<li><a href="${weekPath(e)}">${esc(e.week)} · Version ${e.revision}</a></li>`)}</section>`:''}
  <section class="research-section"><h2>Verlauf der Beobachtungen</h2><p>Zuletzt geprüft am ${date(repo.checked)} · ${number.format(repo.stars)} Stars · ${number.format(repo.forks)} Forks</p>
  ${history.length<2?'<p class="muted">Für eine Veränderung fehlen Vergleichsdaten.</p>':`<div class="repo-table"><table><caption>Tägliche GitHub-Beobachtungen</caption><thead><tr><th scope="col">Datum</th><th scope="col">Stars</th><th scope="col">Forks</th><th scope="col">Damals geführter Name</th></tr></thead><tbody>${history.map(s=>`<tr><th scope="row">${date(s.at)}</th><td>${number.format(s.stars)}</td><td>${number.format(s.forks)}</td><td>${esc(s.name)}</td></tr>`).join('')}</tbody></table></div>`}</section>
  <section class="research-section" id="releases"><h2>Release-Belege</h2>${repo.releases===null?'<p>Releases wurden für dieses Repository noch nicht unabhängig erfasst.</p>':repo.releases.length?
    ul(repo.releases,r=>`<li><a href="https://github.com/${esc(repo.name)}/releases/tag/${encodeURIComponent(r.tag)}">${esc(r.name)}</a><span>${date(r.at)}${r.prerelease?' · Vorabversion':''}</span></li>`):'<p>Bei der Prüfung wurden keine öffentlichen Releases zurückgegeben.</p>'}</section>
  ${analysis?`<section class="panel research-section"><h2>Technische Belege</h2>
  <p>Geprüfter Stand: <a href="https://github.com/${esc(analysis.repository)}/tree/${esc(analysis.commit)}"><code>${esc(analysis.commit.slice(0,12))}</code></a> · ${date(analysis.verified)}</p>
  <p>Die Prüfung beruht auf einer begrenzten statischen Stichprobe. Daraus lassen sich weder Laufzeitleistung noch Unterstützung für ungeprüfte Umgebungen ableiten.</p>
  ${analysis.summary?original(analysis.summary,'Zusammenfassung der Stichprobe im Original','en'):''}
  ${ul(analysis.files,f=>`<li><a href="${esc(f.url)}">${esc(f.path)}</a><span>${evidence[f.kind]??'Lizenznachweis'}</span></li>`)}</section>`:''}
  ${linked.length?`<section class="research-section"><h2>POSTLOGIC-Analysen</h2>${articleList(linked)}</section>`:''}
  ${related.length?`<section class="research-section"><h2>Verwandte Projekte</h2>${ul(related,r=>'<li>'+projectLink(r)+'</li>')}</section>`:''}</div>`;
}
export function radarMethodGerman(){
  return `<div class="inner standard page-narrow prose"><a href="/de/radar">Repo Radar</a>${intro('Belege und Methoden','Methodik von Repo Radar','Methodenversion '+version)}
  <h2>Welche Projekte erfasst werden</h2><p>Wir nutzen die offizielle GitHub-REST-API, öffentliche Suchen nach Themen und eine festgelegte Projektauswahl. Archivierte Projekte und nicht freigegebene Forks werden in den Ranglisten nicht berücksichtigt. Lernressourcen können im Verzeichnis erscheinen. Ob ein Repository erreichbar ist und ob für die Wiederverwendung eine Lizenz nachgewiesen wurde, wird getrennt erfasst.</p>
  <h3>Kriterien der Kategorien</h3><dl>${Object.entries(categoryTexts).map(([id,parts])=>`<dt>${names[id]}</dt><dd>${parts.join(' ')}</dd>`).join('')}</dl>
  <p>Eine als abgerufen markierte Datei ist an den beobachteten Commit gebunden. Die Metadaten geben keine Auskunft über die Lizenz jeder Abhängigkeit, jedes Datensatzes, Modells oder anderen Bestandteils.</p>
  <h2>Was die Listen messen</h2><p>Der Wochenvergleich setzt eine aktuelle Beobachtung und einen Stand von sieben bis acht Tagen zuvor voraus. Nettoänderungen bei Stars und Forks beschreiben Aufmerksamkeit. Die Wertung kombiniert einen logarithmischen Star-Term mit einem begrenzten Fork-Beitrag. Auffälligkeiten werden zur weiteren Prüfung markiert.</p>
  <p>Für die redaktionelle Auswahl ist eine Code-Stichprobe an einem festen Commit erforderlich. Neue und kleinere Projekte haben höchstens 1.500 Stars und benötigen eine solche Stichprobe oder einen vergleichbaren Verlauf. Beide Listen sind alphabetisch sortiert. Fehlende Kriterien bleiben sichtbar und werden nicht aus der Berechnungsgrundlage entfernt. Nur der Wochenvergleich vergibt Ränge anhand derselben Veränderungskennzahl für alle aufgenommenen Projekte.</p>
  <p>Beobachtete Releases geben Hinweise zur Pflege. Die Dokumentation wird anhand tatsächlich geprüfter Dateien erfasst. Der Zeitpunkt eines Pushs belegt weder ein Release noch Qualität oder Pflege. Praktischer Nutzen und redaktionelle Relevanz bleiben ohne dokumentierte Bewertung offen.</p>
  <h2>Urheberschaft und Belege</h2><p>Wir nennen Repository-Inhaber entsprechend dem beobachteten Stand auf GitHub. Weitere Rollen benötigen ausdrückliche Belege. Versionierte Artikel erhalten die zum Prüfzeitpunkt beobachtete Zuschreibung.</p>
  <p>Beiträge unterscheiden Projektangaben, Beobachtungen am Quellcode, tatsächlich ausgeführte Tests und redaktionelle Einordnung. Eine unabhängige automatisierte Prüfung vergleicht Aussagen mit den abgerufenen Belegen. Der Versionshash bindet den Prüfbericht an die genaue Fassung.</p>
  <p><a href="https://docs.github.com/en/rest/search/search">GitHub Search API</a> · <a href="https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api">GitHub-API-Limits</a></p></div>`;
}
