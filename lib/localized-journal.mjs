import {demoTranslation} from '../content/demo-translations.mjs';
import {readBilingual} from './bilingual-publication.mjs';
import {articlePath} from '../content/articles.mjs';
import {sources} from '../content/catalog.mjs';
import {vectorCover} from '../content/journal-vector-art.mjs';
import {articleDocument,articleWithAnnotations} from './localization-sources.mjs';
import {applyArticleTranslation} from './localization.mjs';
import {sectionSources} from './evidence-lens.mjs';
import {germanTopics} from '../content/german-topics.mjs';
import {discussion,esc,origin} from './views.mjs';

export const germanArticlePath=article=>'/de'+articlePath(article);

export function germanArticle(article,queue,pairDir){
  if(!article||article.status&&article.status!=='published')return null;
  const document=articleDocument(article,'public');
  if(queue.publicationAction(document)==='withdraw')return null;
  if(article.origin==='synthetic-example')return demoTranslation(article);
  const pair=article.bilingual?readBilingual(pairDir,article):null;
  const translation=article.bilingual?(pair?.content===article.bilingual?pair.translation:null):queue.publishedTranslation(document);
  if(!translation)return null;
  const localized=applyArticleTranslation(articleWithAnnotations(article),translation);
  if(pair&&localized.journalVersions){
    for(const entry of localized.journalVersions)entry.note=entry.note==='Originally published edition.'?
      'Ursprüngliche Fassung.':'Redaktionell dokumentierte Fassung.';
    localized.journalVersions.at(-1).note=translation['correction.summary']??'Erste geprüfte Fassung.';
  }
  return {...localized,locale:'de'};
}

export function germanJournal(articles,query,topic='',collection=''){
  const words=query.toLocaleLowerCase('de').trim().split(/\s+/).filter(Boolean);
  const modelData=collection==='model-data';
  const results=articles.filter(article=>{
    if(topic&&!article.tags.includes(topic)||modelData&&article.collection!=='model-data')return false;
    const text=[article.title,article.summary,...article.sections.flatMap(s=>[s.heading,...s.paragraphs])].join(' ').toLocaleLowerCase('de');
    return words.every(word=>text.includes(word));
  });
  return `<div class="inner standard"><div class="page-intro"><h1>${modelData?'Modelle und Datensätze':'Journal'}</h1><p>Die veröffentlichten deutschen Beiträge von POSTLOGIC.</p></div>
    <nav class="pills journal-collections" aria-label="Sammlungen im Journal"><a class="pill" href="/de/journal"${modelData?'':' aria-current="page"'}>Alle Beiträge</a>
    <a class="pill" href="/de/journal?collection=model-data"${modelData?' aria-current="page"':''}>Modelle und Datensätze</a></nav>
    <p><a class="subtle-link" href="/de/contribute?kind=article">Einen Gastbeitrag für das Journal vorschlagen</a></p>
    <form action="/de/journal" id="search" class="search-form"  role="search"><label for="de-query">Beiträge durchsuchen</label>
      <input id="de-query" name="q" type="search" maxlength="100" value="${esc(query)}">
      ${modelData?'<input type="hidden" name="collection" value="model-data">':''}
      <label>Thema<select name="topic"><option value="">Alle Themen</option>${Object.entries(germanTopics).map(([id,t])=>`<option value="${id}"${topic===id?' selected':''}>${esc(t.name)}</option>`).join('')}</select></label>
      <button class="action">Suchen</button></form>
    <p role="status">${results.length===1?'1 Beitrag':results.length+' Beiträge'}</p>
    <div class="collection">${results.map(a=>`<article class="story"><div class="story-body"><h2><a href="${germanArticlePath(a)}">${esc(a.title)}</a></h2><p>${esc(a.summary)}</p></div></article>`).join('')}</div>
    <p><a href="/journal" hreflang="en" lang="en">English journal</a></p></div>`;
}

export function germanStory(article,related,comments,original){
  const a=article;
  const source=id=>a.sources?.[id]??sources[id];
  const refs=a.sections.map((section,i)=>sectionSources(a,section,i));
  const allRefs=[...new Set(refs.flat())];
  const date=new Intl.DateTimeFormat('de-DE',{dateStyle:'long',timeZone:'UTC'});
  const time=value=>`<time datetime="${esc(value)}">${date.format(new Date(value))}</time>`;
  const claim=a.localizedEvidence;
  const figure=a.journalFigure;
  const vector=vectorCover(a);
  const cover=vector?'/media/editorial/vector/'+a.slug+'.svg':'/media/editorial/'+a.slug+'-hero.webp';
  const figureParts=figure.parts.map(part=>`<li><strong>${esc(part.label)}</strong><span>${esc(part.detail)}</span></li>`).join('');
  const listTag=figure.layout==='flow'?'ol':'ul';
  const evidenceLabels={scenario:'Szenario',established:'Etablierter Befund',research:'Frühe Forschung',interpretation:'Einordnung',
    project:'Angabe des Projekts',code:'Beobachtung am Quellcode',tested:'Getestetes Ergebnis',snapshot:'Beobachteter Stand'};
  const snapshot=a.radar;
  const productionNote=snapshot?(a.generation==='AI-generated'?'KI-generierte Analyse. ':'KI-gestützte Analyse. ')+
    'POSTLOGIC hat Quellen und Repository-Stand automatisiert geprüft.':
    a.review==='independent-model'?'KI-gestützter Beitrag. Eine unabhängige automatisierte Prüfung hat diese Fassung mit den dokumentierten Quellen abgeglichen.':
    a.origin==='ai-generated'?'KI-generierter Beitrag mit Originalquellen. Eine menschliche Prüfung ist für das Original nicht dokumentiert.':
    'Aus der Dokumentation des Originals geht nicht hervor, wie der Beitrag erstellt oder geprüft wurde.';
  const evidenceFields=[['Evidenztyp','type'],['Fundstelle','location'],['Umfang','scope'],['Bedingungen','conditions'],['Einschränkungen','limits']];
  return `<div class="inner standard reading" data-reading-id="${esc(a.slug)}" data-title="${esc(a.title)}" data-author="POSTLOGIC Editorial" data-published="${esc(a.published.slice(0,10))}" data-updated="${esc(a.updated?.slice(0,10)??'')}" data-canonical="${origin+germanArticlePath(a)}">
    <article data-article-version="${esc(a.hash??'')}"${a.journalVersions?` data-journal-version="${esc(a.hash)}"`:''}><header class="reading-head"><a href="/de/journal">Zum Journal</a>
      <div class="page-intro"><h1>${esc(a.title)}</h1><p>${esc(a.summary)}</p></div>
      <div class="reading-meta"><span>POSTLOGIC Editorial · ${a.minutes} Min. Lesezeit</span><span>Veröffentlicht ${time(a.published)}${a.updated&&a.updated!==a.published?' · Aktualisiert '+time(a.updated):''}</span></div>
      <p class="muted">Deutsche Übersetzung der englischen POSTLOGIC-Fassung. ${esc(productionNote)}</p>
      <p><a href="${articlePath(a)}" hreflang="en" lang="en" data-article-language>English original</a> ·
        <a href="/de/report?page=${encodeURIComponent(germanArticlePath(a))}">Einen Fehler melden</a></p>
      <button type="button" class="pill bookmark" data-save="${esc(a.slug)}" data-title="${esc(a.title)}" aria-pressed="false">Beitrag merken</button>
    </header>
    ${snapshot?`<aside class="panel project-credit" aria-label="Angaben zum Repository">
      <h2>Untersuchtes Repository</h2><p><a href="https://github.com/${esc(snapshot.repository)}">${esc(snapshot.repository)}</a>
      · <a href="/de/radar/repos/${esc(snapshot.repository)}">Repository-Profil</a></p>
      <p>Untersuchter Commit <a href="https://github.com/${esc(snapshot.repository)}/tree/${esc(snapshot.commit)}"><code>${esc(snapshot.commit)}</code></a>
      ${a.checked?' · Geprüft am '+time(a.checked):''}</p></aside>`:''}
    <figure class="article-cover"><div class="art ${esc(a.art)}"><img src="${cover}" width="1040" height="468" alt="${esc(vector?a.artwork.alt:a.heroAlt)}"></div>
      ${vector||a.heroCaption?`<figcaption>${esc(vector?a.artwork.caption:a.heroCaption)}</figcaption>`:''}</figure>
    <div class="reading-grid"><aside class="article-sidebar"><nav aria-label="In diesem Beitrag"><h2>Inhalt</h2><ol>${a.sections.map((s,i)=>`<li><a href="#section-${i+1}">${esc(s.heading)}</a></li>`).join('')}<li><a href="#sources">Quellen</a></li></ol></nav></aside>
    <div class="prose">${a.sections.map((s,i)=>`<section id="section-${i+1}">
      ${evidenceLabels[s.level]?`<span class="label">${evidenceLabels[s.level]}</span>`:''}
      <h2>${esc(s.heading)}</h2>${s.paragraphs.map(p=>`<p>${esc(p)}</p>`).join('')}
      <p><a class="subtle-link" href="/de/assistant?article=${esc(a.slug)}&amp;task=explain&amp;section=${i+1}">Diese Passage erklären</a></p>
      ${claim?.index===i?`<details class="panel evidence-lens" id="${esc(claim.id)}"><summary>Evidenz prüfen</summary><p>${esc(claim.claim)}</p>
      <dl>${evidenceFields.filter(([,key])=>claim[key]).map(([label,key])=>`<dt>${label}</dt><dd>${esc(claim[key])}</dd>`).join('')}</dl>
      <a href="${esc(claim.reference.url)}">Originalquelle</a></details>`:''}
      ${a.video?.section===i+1&&/^[A-Za-z0-9_-]{11}$/.test(a.video.id)?`<aside class="panel" aria-label="Begleitvideo"><a href="https://youtu.be/${a.video.id}">Auf YouTube ansehen · ${esc(a.video.title)}</a><p>${esc(a.video.disclosure)}</p></aside>`:''}
      ${refs[i].length?`<div class="inline-sources" aria-label="Quellen für diesen Abschnitt">${refs[i].map(id=>`<a href="#source-${esc(id)}">[${allRefs.indexOf(id)+1}] ${esc(source(id).publisher)}</a>`).join('')}</div>`:''}</section>
      ${i===1?`<figure class="technical technical-${esc(figure.layout)}"><figcaption>${esc(figure.title)}</figcaption><${listTag} class="technical-parts">${figureParts}</${listTag}><p>${esc(figure.caption)}</p></figure>`:''}`).join('')}
      <section id="sources"><h2>Quellen und weiterführende Literatur</h2><ol class="source-list">${allRefs.map(id=>`<li id="source-${esc(id)}"><a href="${esc(source(id).url)}">${esc(source(id).name)}</a><span>${esc(source(id).publisher)} · ${esc(source(id).year)}</span></li>`).join('')}</ol></section>
      ${a.journalVersions?.length>1?`<section class="panel"><h2>Versionsverlauf</h2><ol>${a.journalVersions.map(v=>`<li>${time(v.at)} · ${esc(v.note)}</li>`).join('')}</ol></section>`:''}
      <p><a href="/de/contribute?kind=campus">Ein Projekt von Ihrem Campus vorschlagen</a></p>
      ${discussion(a,comments,false,{lang:'de',original})}
    </div></div></article>
    ${related.length?`<section class="related"><h2>Verwandte Beiträge</h2><ul>${related.map(item=>`<li><a href="${germanArticlePath(item)}">${esc(item.title)}</a></li>`).join('')}</ul></section>`:''}</div>`;
}
