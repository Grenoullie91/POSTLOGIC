import {readSignalDay,signalArchive} from './signal-calendar.mjs';
import frozen from '../content/signal-editions.json' with {type:'json'};
import {lookupSignal,prepareSignalQuestion,signalQuestions,signalTopics} from './signal-content.mjs';
import {germanText} from './german-copy.mjs';
import {esc,intro} from './views.mjs';

export const signalRecords=frozen.approved;
const records=Object.values(signalRecords);
const ids=items=>items.map(q=>q.revision);
export const signalTopic=key=>Object.hasOwn(signalTopics,key);
const questionById=new Map(signalQuestions.map(q=>[q.id,q]));
function currentRecord(record,article){
  const current=questionById.get(record.id);
  return Boolean(current&&prepareSignalQuestion(current,article)?.revision===record.revision);
}
export function signalActiveLink(article){
  const found=records.find(q=>q.article===article.slug&&currentRecord(q,article)&&!lookupSignal({questions:[q.revision]},[article],signalRecords)[0].withdrawn);
  return found?`<a class="pill" href="/signal-check?mode=topic&amp;topic=${esc(found.topic)}">Check your understanding</a>`:'';
}
const chartHero=`<svg class="signal-hero-art" viewBox="0 0 600 300" width="600" height="300" aria-hidden="true">
  <path d="M66 164C130 77 163 75 211 86S289 225 348 221 408 99 445 101 511 160 552 138M66 164L149 236 348 221 552 138M211 86L348 221 445 101" fill="none" stroke="currentColor" stroke-width="1.5"/>
  <circle cx="66" cy="164" r="13"/><circle cx="211" cy="86" r="20"/><circle cx="348" cy="221" r="16"/><circle cx="445" cy="101" r="13"/><circle cx="552" cy="138" r="10"/><circle cx="149" cy="236" r="5"/>
  <circle cx="211" cy="86" r="37" fill="none" stroke="currentColor" opacity=".38"/><circle cx="348" cy="221" r="31" fill="none" stroke="currentColor" opacity=".38"/>
</svg>`;
const dateLabel=(date,lang)=>new Intl.DateTimeFormat(lang,{dateStyle:'long',timeZone:'UTC'}).format(new Date(date));
const json=value=>JSON.stringify(value).replaceAll('<','\\u003c');

export function signalEdition(library,{mode='daily',topic='',date,today,calendar}={}){
  if(mode==='topic'&&!signalTopic(topic))return null;
  if(mode==='daily'&&date>today)return null;
  const planned=mode==='daily'?readSignalDay(calendar,date):null;
  if(planned)return {...planned,mode,title:'Daily Signal',questions:lookupSignal(planned,library,signalRecords)};
  if(mode==='daily'&&date!==today)return null;
  const set=records.filter(q=>mode==='topic'?q.topic===topic:mode==='evidence'?['claim','experiment','chart','conclusion'].includes(q.type):true);
  const title=mode==='topic'?signalTopics[topic][0]:mode==='evidence'?'The Evidence Game':'Open practice';
  const publicArticles=new Map(library.map(article=>[article.slug,article]));
  const questions=lookupSignal({questions:ids(set)},library,signalRecords).map(q=>
    !q.withdrawn&&!currentRecord(q,publicArticles.get(q.article))
      ?{id:q.id,revision:q.revision,topic:q.topic,prompt:q.prompt,withdrawn:'This revision is no longer available for new rounds.'}:q);

  return {mode:mode==='daily'?'practice':mode,id:mode==='topic'?'topic:'+topic:mode==='evidence'?'evidence':'practice',date:today,title,questions};
}
export function signalPage(library,edition,today,calendar,lang='en',translated=[]){
  const de=lang==='de',t=(en,text)=>de?text:en;
  const root=de?'/de':'';
  if(de){
    const articles=new Map(translated.map(article=>[article.slug,article]));
    edition={...edition,title:edition.mode==='daily'?'Tagesquiz':edition.mode==='practice'?'Offene Übungsrunde':edition.mode==='evidence'?'Das Belegspiel':germanText(edition.title),
      questions:edition.questions.map(q=>{
        const local=articles.get(q.article);
        const prompt=germanText(q.prompt);
        if(q.withdrawn)return {...q,prompt,withdrawn:'Diese Fragenrevision wurde zurückgezogen und zählt nicht zur Wertung.'};
        return {...q,prompt,goal:germanText(q.goal),options:q.options.map(germanText),explanation:germanText(q.explanation),
          ...(local?{articleTitle:local.title,href:'/de'+q.href,heading:local.sections[q.section-1]?.heading??q.heading}:{}),
          ...(q.chart?{chart:{...q.chart,title:germanText(q.chart.title),unit:germanText(q.chart.unit),values:q.chart.values.map(([label,value])=>[germanText(label),value])}}:{})};
      })};
  }
  const contextual=edition.mode==='topic'||edition.mode==='evidence';
  const learn=[...new Map(edition.questions.filter(q=>q.href).map(q=>[q.article,q])).values()].slice(0,3);
  const active=edition.questions.filter(q=>!q.withdrawn);
  return `<div class="inner standard signal" data-signal>
  <div class="signal-hero">${intro('POSTLOGIC Lab','Signal Check',t("Five questions. Sharpen your judgment.","Fünf Fragen. Schärfe dein Urteilsvermögen."))}${chartHero}</div>
  <nav class="pills" aria-label="${t("Quiz modes","Spielmodi")}"><a class="pill" href="${root}/signal-check">${t("Daily Signal","Tagesquiz")}</a><a class="pill" href="${root}/signal-check#signal-topics">${t("Topic Challenge","Themenquiz")}</a><a class="pill" href="${root}/signal-check?mode=evidence">${t("The Evidence Game","Das Belegspiel")}</a></nav>
  <section class="panel research-section" id="signal-play" aria-labelledby="signal-round">
    <h2 id="signal-round">${esc(edition.title)}</h2>
    <p>${edition.mode==='daily'?`${t("Edition","Ausgabe")} <time datetime="${edition.date}">${dateLabel(edition.date,lang)}</time> ·${t(" Changes at midnight in Berlin"," Wechsel um Mitternacht Berliner Zeit")}`:
      edition.mode==='practice'?t("No new edition is scheduled for today. This is a practice round.","Heute gibt es keine neue Ausgabe. Dies ist eine Übungsrunde."):edition.mode==='topic'?esc(de?germanText(signalTopics[edition.id.split(':')[1]][1]):signalTopics[edition.id.split(':')[1]][1]):t("Decide which evidence would actually support a claim.","Entscheide, welche Belege eine Aussage tatsächlich stützen.")}</p>
    <p>${t("Five questions, about three minutes. Look things up as you go. There\u2019s no timer or penalty for using an article.","Fünf Fragen, etwa drei Minuten. Du kannst jederzeit nachlesen. Es gibt weder Zeitdruck noch Punktabzug fürs Nachschlagen.")}</p>
    ${contextual&&learn.length?`<details><summary>${t("Read first","Vorab lesen")}</summary><ul>${learn.map(q=>`<li><a href="${esc(q.href)}">${esc(q.articleTitle)}</a></li>`).join('')}</ul></details>`:''}
    ${active.length>=5||edition.mode==='daily'&&active.length?`<button class="action" type="button" data-start-signal hidden>${t("Start round","Runde starten")}</button><div data-resume-signal></div>`:t("<p>There are too few current questions for a round. Try another mode.</p>","<p>Für eine Runde gibt es zu wenige gültige Fragen. Versuche einen anderen Modus.</p>")}
    <noscript><p>${t("JavaScript runs the interactive quiz locally. You can still read the linked articles.","Für das Quiz ist JavaScript erforderlich. Die verlinkten Artikel kannst du direkt lesen.")}</p></noscript>
    <p data-signal-live role="status"></p><div data-signal-board></div>
  </section>
  <section id="signal-topics" class="research-section"><h2>${t("Topic Challenge","Themenquiz")}</h2><div class="research-columns">
    ${Object.entries(signalTopics).filter(([topic])=>signalEdition(library,{mode:'topic',topic,date:today,today}).questions.filter(q=>!q.withdrawn).length>=5).map(([key,[name,objective]],index)=>`<article class="panel signal-topic">
    <svg viewBox="0 0 48 28" width="48" height="28" aria-hidden="true"><path d="M6 22L24 ${index%2?7:13} 42 21" fill="none" stroke="currentColor"/><circle cx="6" cy="22" r="4"/><circle cx="24" cy="${index%2?7:13}" r="5"/><circle cx="42" cy="21" r="4"/></svg>
    <h3><a href="${root}/signal-check?mode=topic&amp;topic=${key}">${esc(de?germanText(name):name)}</a></h3><p>${esc(de?germanText(objective):objective)}</p><a href="${root}/topic/${key}">${t("Explore the topic","Thema erkunden")}</a></article>`).join('')}</div></section>
  <details class="panel research-section"><summary>${t("Past editions","Frühere Ausgaben")}</summary><p>${t("Published sets keep their original questions. If a learning source changes, the affected question is marked.","Veröffentlichte Ausgaben behalten ihre ursprünglichen Fragen. Ändert sich eine Lernquelle, wird die betroffene Frage gekennzeichnet.")}</p>
  <ul>${signalArchive(calendar,today).map(date=>`<li><a href="${root}/signal-check?date=${date}">${dateLabel(date,lang)}</a></li>`).join('')||t("<li>The archive begins with the first published edition.</li>","<li>Das Archiv beginnt mit der ersten veröffentlichten Ausgabe.</li>")}</ul></details>
  <section class="panel research-section" data-signal-progress hidden><h2>${t("Your progress","Dein Fortschritt")}</h2><p>${t("Answers and reading recommendations are saved only in this browser.","Antworten und Leseempfehlungen werden nur in diesem Browser gespeichert.")}</p><div data-signal-recap></div>
    <div class="pills"><button class="pill" type="button" data-signal-export>${t("Export progress","Fortschritt exportieren")}</button>
    <label>${t("Import progress","Fortschritt importieren")}<input type="file" accept=".json,application/json" data-signal-import></label>
    <button class="pill" type="button" data-signal-reset>${t("Reset quiz progress","Quizfortschritt zurücksetzen")}</button></div></section>
  <script type="application/json" id="signal-edition">${json({id:edition.id,mode:edition.mode,date:edition.date,title:edition.title,questions:edition.questions})}</script>
  <script type="module" src="/signal-client.mjs"></script>
</div>`;
}

export function signalModeration(library){
  const questions=lookupSignal({questions:records.map(q=>q.revision)},library,signalRecords);
  return `<div class="inner standard page-narrow">${intro('Moderation','Signal Check review index','Reviewed question records and current learning dependencies. Approval changes enter through versioned releases.')}
  <ol>${questions.map((q,i)=>`<li><strong>${esc(q.prompt)}</strong> · ${q.withdrawn?esc(q.withdrawn):`<a href="${esc(q.href)}">${esc(q.articleTitle)}</a>`}
  · <code>${q.revision.slice(0,12)}</code><p>${esc(records[i].goal)}</p></li>`).join('')}</ol></div>`;
}
