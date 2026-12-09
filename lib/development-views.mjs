import {germanText} from './german-copy.mjs';
import {germanTopics} from '../content/german-topics.mjs';
import {topics} from '../content/catalog.mjs';
import {storyTrackers} from '../content/story-trackers.mjs';
import {developmentTypes} from '../content/developments.mjs';
import {availableDevelopments} from './developments.mjs';
import {esc} from './views.mjs';

const time=value=>`<time datetime="${esc(value)}">${esc(value)}</time>`;
const option=(value,label,selected)=>`<option value="${esc(value)}"${selected===value?' selected':''}>${esc(label)}</option>`;
const related=(slugs,articles,base='')=>slugs.flatMap(slug=>{
  const match=articles.find(article=>article.slug===slug);
  return match?[`<li><a href="${base}/article/${esc(slug)}">${esc(match.title)}</a></li>`]:[];
}).join('');

export function developmentSection(articles,{topic='',type=''}={},lang='en'){
  const de=lang==='de',base=de?'/de':'',t=(en,text)=>de?text:en;
  const copy=value=>de?germanText(value):value;
  const names=de?germanTopics:topics;
  const types=de?{announcement:'Ankündigung',research:'Forschungsergebnis','research-result':'Forschungsergebnis',release:'Veröffentlichung',evaluation:'Unabhängige Evaluation','independent-evaluation':'Unabhängige Evaluation',correction:'Korrektur',availability:'Verfügbarkeit','availability-change':'Verfügbarkeit'}:developmentTypes;
  const typeLabel=id=>types[id]??copy(developmentTypes[id]);
  const events=availableDevelopments();
  if(!Object.hasOwn(topics,topic))topic='';
  if(!Object.hasOwn(developmentTypes,type))type='';
  const selected=events.filter(event=>(!topic||event.topic===topic)&&(!type||event.type===type));
  return `<section class="research-section" id="developments"><h2>${t("What actually changed?","Was hat sich wirklich geändert?")}</h2>
    <p>${t("Source-reviewed developments with their original dates.","Quellengeprüfte Entwicklungen mit ihrem ursprünglichen Datum.")}</p>
    <form class="search-form" method="get" action="${base}/today#developments">
    <label>${t("Topic","Thema")}<select name="event-topic">${option('',t('All topics','Alle Themen'),topic)}${[...new Set(events.map(event=>event.topic))].map(id=>option(id,names[id].name,topic)).join('')}</select></label>
    <label>${t("Event type","Ereignisart")}<select name="event-type">${option('',t('All types','Alle Arten'),type)}${Object.entries(developmentTypes).map(([id,name])=>option(id,typeLabel(id),type)).join('')}</select></label>
    <button class="action">${t("Filter events","Ereignisse filtern")}</button></form>
    <div class="daily-grid">${selected.map(event=>`<article class="panel daily-card" id="event-${esc(event.eventId)}">
      <p class="micro daily-kind">${esc(typeLabel(event.type))} · ${t("Event","Ereignis")} ${time(event.date)} · POSTLOGIC ${time(event.published)}</p>
      <h3>${esc(copy(event.title))}</h3>
      <dl>${[[t("What happened","Was ist passiert?"),event.happened],[t("What changed","Was hat sich geändert?"),event.changed],[t("Evidence","Belege"),event.evidence],
      [t("The catch","Einschränkungen"),event.catch],[t("Why it matters","Warum das wichtig ist"),event.why]].map(([label,value])=>`<dt>${label}</dt><dd>${esc(copy(value))}</dd>`).join('')}</dl>
      <details><summary>${t("Sources and reading","Quellen und Lektüre")}</summary><ul>${event.sources.map(source=>`<li><a href="${esc(source.url)}">${esc(source.name)}</a>${source.date?' · '+time(source.date):''}</li>`).join('')}${related(event.links,articles,base)}</ul></details>
      ${event.history.length?`<details><summary>${t("Substantive updates","Inhaltliche Aktualisierungen")}</summary><ol>${event.history.map(update=>`<li>${time(update.date)} · ${esc(copy(update.description))}</li>`).join('')}</ol></details>`:''}
      <p><a href="${base}/topic/${esc(event.topic)}#story-tracker">${t("Follow the story","Entwicklung verfolgen")}</a></p></article>`).join('')||t('<p>No events match this selection.</p>','<p>Keine Ereignisse entsprechen dieser Auswahl.</p>')}</div></section>`;
}
export function storyTracker(key,articles){
  const track=storyTrackers[key];
  if(!track)return '';
  const events=availableDevelopments().filter(event=>event.topic===key);
  if(!events.length)return '';
  const updated=events.flatMap(event=>[event.published,event.updated].filter(Boolean)).sort().at(-1);
  return `<section class="panel research-section" id="story-tracker" aria-labelledby="story-tracker-title">
    <h2 id="story-tracker-title">${esc(track.title)}</h2>
    <p class="muted">Story Tracker · Updated ${time(updated)}</p><p>${esc(track.intro)}</p>
    <dl><dt>Where things stand</dt><dd>${esc(track.now)}</dd><dt>Limits and counterpoints</dt><dd>${esc(track.counter)}</dd>
    <dt>Open question</dt><dd>${esc(track.question)}</dd></dl>
    <h3>Timeline</h3><ol class="brief-list">${events.flatMap(event=>[...event.history.map(row=>({date:row.date,title:row.description,id:event.eventId})),{date:event.date,title:event.title,id:event.eventId}])
      .sort((a,b)=>a.date.localeCompare(b.date)).map(row=>`<li>${time(row.date)} · <a href="/today?event-topic=${esc(key)}#event-${esc(row.id)}">${esc(row.title)}</a></li>`).join('')}</ol>
    <h3>Reading and projects</h3><ul>${related([...new Set(events.flatMap(event=>event.links))],articles)}
    ${track.repos.map(name=>`<li><a href="/radar/repos/${name.split('/').map(encodeURIComponent).join('/')}">${esc(name)}</a></li>`).join('')}</ul></section>`;
}
