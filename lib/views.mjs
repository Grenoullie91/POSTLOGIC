import {germanTrackers,germanEventTitles} from '../content/german-story-trackers.mjs';
import {availableDevelopments} from './developments.mjs';
import {germanDossiers} from '../content/german-dossiers.mjs';
import {edgeLabels} from '../content/german-topics.mjs';
import {germanMap,germanSignalTitles} from '../content/german-map-copy.mjs';
import {germanTopics,germanBeats,germanEdges} from '../content/german-topics.mjs';
import {chromeCopy} from '../content/chrome-copy.mjs';
import {vectorCover,vectorCaption} from '../content/journal-vector-art.mjs';
import {signalActiveLink,signalTopic} from './signal-views.mjs';
import {claimsToWatch} from '../content/claims-to-watch.mjs';
import {practices} from '../content/paper-practice.mjs';
import { interactive } from './learning-views.mjs';
import { connectionFor } from './learning.mjs';
import { followButton,interestsContent } from './today-views.mjs';
import { projectCredit,repoPath } from './radar/views.mjs';
import { evidenceKinds } from './radar/editorial.mjs';
import { figures,defaultFigure } from '../content/figures.mjs';
import { articleBySlug, articlePath } from '../content/articles.mjs';
import { dossiers, learningPaths, newSignals, toolProfiles, opportunities, knowledgePages } from '../content/research.mjs';
import { labRun } from '../content/lab-run.mjs';
import { beats, edges, evidence, topics, sources, radar, edition, mapStories } from '../content/catalog.mjs';
import { searchArticles } from './retrieval.mjs';
import {storyTracker} from './development-views.mjs';
import {challengeTypes,discussionAnchor} from './discussion-claims.mjs';
import {evidenceFor,sectionSources,sectionVersion} from './evidence-lens.mjs';
import {mapHubs,mapStoriesFor} from './map-layout.mjs';
const articleSource=(a,id)=>a.sources?.[id]??sources[id];
const evidenceLabel=(a,id)=>a.radar?evidenceKinds[id]:evidence[id];
export const origin = 'https://postlogic.online';
export const esc = (x='') => String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const glyphs = {
  search:'<circle cx="10.5" cy="10.5" r="5.8"/><path d="m15 15 4 4"/>',
  bookmark:'<path d="M6 4h12v16l-6-4-6 4z"/>',
  spark:'<path d="M12 2c0 6 4 10 10 10-6 0-10 4-10 10 0-6-4-10-10-10 6 0 10-4 10-10Z"/>',
  rss:'<path d="M4 5a15 15 0 0 1 15 15M4 11a9 9 0 0 1 9 9"/><circle cx="5" cy="19" r="1"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  compass:'<circle cx="12" cy="12" r="8"/><path d="m15 9-2 4-4 2 2-4z"/>',
  share:'<path d="M12 15V3m-4 4 4-4 4 4M5 11v9h14v-9"/>',
};
const icon = name => '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+glyphs[name]+'</svg>';
const wordmark = '<span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span><span>POSTLOGIC</span>';
const slugTopic = key=>'/topic/'+key;
const commentTypes={question:'Question',experience:'Experience',source:'Source',correction:'Correction'};
const localLabel = 'Saved only in this browser.';
const pubArticle = a=> origin + articlePath(a);
const detail = a=>beats[topics[a.tags[0]].beat];
const style = color=>'style="--tone:'+color+'"';
const label = (text,color)=>'<span class="label" '+(color?style(color):'')+'>'+esc(text)+'</span>';
const tags = a=>a.tags.map(t=>'<a class="pill" href="'+slugTopic(t)+'">'+esc(topics[t].name)+'</a>').join('');
const bookmark = a=>'<button class="icon-button bookmark" type="button" aria-label="Save '+esc(a.title)+'" aria-pressed="false" data-save="'+a.slug+'" data-title="'+esc(a.title)+'">'+icon('bookmark')+'</button>';
function art(a, {cover=false, priority=false}={}) {
  const format=cover?'hero':'thumb';
  const size=cover?'width="1040" height="468"':'width="520" height="325"';
  const vector=vectorCover(a);
  const src=vector?`/media/editorial/vector/${a.slug}.svg`:`/media/editorial/${a.slug}-${format}.webp`;
  const alt=cover?esc(vector?.alt??a.heroAlt??''):'';
  const caption=vector?.caption??(vector?vectorCaption:a.heroCaption??'Editorial illustration');
  const image=`<img src="${src}" ${size} alt="${alt}" ${priority?'fetchpriority="high"':'loading="lazy"'} decoding="async">`;
  return cover
    ? `<figure class="article-cover"><div class="art ${a.art}">${image}</div><figcaption>${esc(caption)}</figcaption></figure>`
    : `<div class="art ${a.art}">${image}</div>`;
}
const themeSwitch = (label="Light mode")=>`<button class="theme-switch" type="button" role="switch" aria-label="${esc(label)}" aria-checked="false" data-theme-switch hidden>
  <span class="theme-track" aria-hidden="true"><span class="theme-thumb"></span></span>
</button>`;
const status = '<p class="feedback" aria-live="polite"></p>';
function languageLinks(pair,lang,query,contribution,global){
  return `<span class="language-switch" role="group" aria-label="${lang==='de'?'Sprache':'Language'}">${['en','de'].map(key=>{
    const params=new URLSearchParams(query);
    if(global&&pair[key]==='/')params.set('language','en');
    const href=pair[key]+(params.size?'?'+params.toString():'');
    return `<a ${contribution?'data-contribution-language ':''}${global?'data-site-language data-article-language ':''}hreflang="${key}" lang="${key}" href="${esc(href)}"${lang===key?' aria-current="page"':''}>${key.toUpperCase()}</a>`;
  }).join('')}</span>`;
}
function header(radarOnly,lang,languages='',translatedJournal=false) {
  const c=chromeCopy[lang];
  const localJournal=lang==='de'&&translatedJournal;
  const external=lang==='de'?' hreflang="en"':'';
  return `<a class="skip" href="#main">${c.skip}</a><header class="topbar${languages?' has-language-switch':''}" lang="${lang}"><div class="bar inner">
  <a class="brand" href="${radarOnly?'/radar':lang==='de'?'/de/':'/'}" aria-label="${c.home}">${wordmark}</a>
  <nav aria-label="${c.navigation}">${radarOnly?
    `<a href="/radar"${external}>${c.radar}</a><a href="/radar/today"${external}>${c.today}</a><a href="/radar/interests"${external}>${c.interests}</a>`:
    `<a href="${lang==='de'?'/de/today':'/today'}">${c.today}</a><a href="${localJournal?'/de/journal':'/journal'}"${localJournal?'':external}>${c.journal}</a><a href="${lang==='de'?'/de/research':'/research'}">${c.research}</a><a href="${lang==='de'?'/de/radar':'/radar'}">${c.radar}</a><a href="${lang==='de'?'/de/#map':'/#map'}">${c.map}</a>`}</nav>
  <div class="tools">${radarOnly?'':`<a class="icon-button" href="${localJournal?'/de/journal#search':'/journal#search'}" aria-label="${c.search}"${localJournal?'':external}>${icon('search')}</a>
  <a class="icon-button" href="${lang==='de'?'/de/personal':'/personal'}" aria-label="${c.reading}">${icon('bookmark')}</a>`}
  ${themeSwitch(c.theme)}${languages}<a class="ask" data-ask href="${radarOnly?'/radar#tracked':lang==='de'?'/de/assistant':'/assistant'}" aria-label="${c.assistant}"${radarOnly?external:''}>${icon('spark')} <span>${c.ask} <span class="ask-brand">POSTLOGIC</span></span></a></div>
  </div></header>`;
}
function footerFor(lang,radarOnly,translatedJournal){
  const c=chromeCopy[lang],de=lang==='de';
  const fallback=de?' hreflang="en"':'';
  const links=[
    [de?'/de/contribute':'/contribute',c.contribute,''],[de?'/de/report':'/report',c.report,''],[de?'/de/legal':'/legal',c.legal,''],[de?'/de/privacy':'/privacy',c.privacy,''],
    ...radarOnly?[]:[[de?'/de/learn':'/learn',c.learn,''],[de?'/de/about':'/about',c.about,''],[de?'/de/personal':'/personal',c.footerReading,'']],
  ];
  const rss=radarOnly?'/radar/feed.xml':de&&translatedJournal?'/de/rss.xml':'/rss.xml';
  return `<footer class="footer inner" lang="${lang}"><a class="brand" href="${radarOnly?'/radar':de?'/de/':'/'}">${wordmark}${radarOnly?' Repo Radar':''}</a>
    <p>${c.motto}</p><nav aria-label="${c.footer}">${links.map(([href,label,attr])=>`<a href="${href}"${attr}>${label}</a>`).join('')}
    <a href="${rss}"${de&&rss!=='/de/rss.xml'?fallback:''}>${icon('rss')} RSS</a></nav></footer>`;
}
function assistantForm(a,configured,radarOnly,context=null) {
  return `<form class="assistant-form" data-action="${radarOnly?'/api/radar/ask':'/api/ask'}"><label for="assistant-question">Your question</label>
  <p class="muted">${configured?'This AI assistant uses OpenAI to answer from the POSTLOGIC library. Your question and selected excerpts are sent to the AI provider. Please leave out personal or confidential information.':'Live answers are currently unavailable. Ask a question to find related reading.'}</p>
  ${a?'<p class="context">Article context: '+esc(a.title)+'</p>':''}
  ${context?`<p class="context">${context.other?'Compare with '+esc(context.other.title):context.action==='explain'?'Selected passage · '+esc(a.sections[context.section-1].heading):'Focus · Evidence gaps'}</p>
  <input type="hidden" name="contextAction" value="${esc(context.action)}"><input type="hidden" name="section" value="${context.section}"><input type="hidden" name="compare" value="${context.other?.slug??''}">`:''}
  <input type="hidden" name="article" value="${a?.slug??''}"><textarea id="assistant-question" name="question" required minlength="4" maxlength="600" rows="3" placeholder="How does memory affect inference?">${context?esc(context.prompt):''}</textarea>
  <button class="action" type="submit">Ask the library</button>${status}<div class="answer" aria-live="polite"></div></form>`;
}
function assistantFormGerman(a,configured,context=null,id='assistant-question'){
  return `<form class="assistant-form" data-action="/api/ask"><label for="${id}">Deine Frage</label>
    <p class="muted">${configured?'Deine Frage und ausgewählte Auszüge aus veröffentlichten Beiträgen werden an den KI-Anbieter übermittelt. Bitte gib keine vertraulichen oder persönlichen Daten ein.':'Derzeit gibt es keine Live-Antworten. Die Suche kann dir passende Beiträge zeigen.'}</p>
    ${a?`<p class="context">Beitrag: ${esc(a.title)}</p>`:''}
    ${context?`<input type="hidden" name="contextAction" value="${esc(context.action)}"><input type="hidden" name="section" value="${context.section}"><input type="hidden" name="compare" value="${esc(context.other?.slug??'')}">`:''}
    <input type="hidden" name="lang" value="de"><input type="hidden" name="article" value="${esc(a?.slug??'')}">
    <textarea id="${id}" name="question" required minlength="4" maxlength="600" rows="3" placeholder="Wie beeinflusst Speicher die Inferenz?">${context?esc(context.prompt):''}</textarea>
    <button class="action" type="submit">Im Journal nachfragen</button>${status}<div class="answer" aria-live="polite"></div></form>`;
}
export function layout({title,description='',path='/',content, article, preview=true, assistantConfigured=false, pageClass='',radarOnly=false,lang='en',contribution=false,languagePair=null,languageQuery='',germanJournal=false,globalLanguage=false}) {
  const full = title==='POSTLOGIC' ? (lang==='de'?'POSTLOGIC — Erst die Belege. Was folgt daraus?':'POSTLOGIC — Evidence first. Then what?') : title+' · POSTLOGIC';
  const canonical = origin+path;
  const translatedJournal=germanJournal||Boolean(languagePair&&(article||languagePair.en==='/journal'));
  const alternates=languagePair??(contribution?{en:'/contribute',de:'/de/contribute'}:null);
  const pairedSection=!globalLanguage&&languagePair&&/^(?:\/$|\/topic\/|\/radar(?:\/|$))/.test(languagePair.en);
  const targetLang=lang==='de'?'en':'de';
  const pageLanguageLink=pairedSection?`<p class="inner page-language"><a data-article-language href="${esc(languagePair[targetLang]+languageQuery)}" hreflang="${targetLang}" lang="${targetLang}">${lang==='de'?'English version':'Deutsche Fassung'}</a></p>`:'';

  const image = article?origin+'/social/'+article.slug+'.png':'';
  const articlePublished=article&&article.status!=='ready';
  const data = article ? JSON.stringify({
    '@context':'https://schema.org','@type':'Article',headline:article.title, description:article.summary,
    mainEntityOfPage:canonical,inLanguage:lang,datePublished:articlePublished?article.published:undefined,dateModified:article.updated,
    author:{'@type':'Organization',name:'POSTLOGIC Editorial'},publisher:{'@type':'Organization',name:'POSTLOGIC',url:origin},
    image, citation:[...new Set(article.sections.flatMap((s,i)=>sectionSources(article,s,i)))].map(id=>articleSource(article,id).url)
  }).replace(/</g,'\\u003c') : '';
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(full)}</title><meta name="description" content="${esc(description)}"><meta name="theme-color" content="#14111b"><script src="/theme.js"></script>
  <meta name="robots" content="${preview?'noindex, nofollow, noarchive':'index, follow'}"><link rel="canonical" href="${esc(canonical)}">
  ${alternates?['en','de','x-default'].map(lang=>`<link rel="alternate" hreflang="${lang}" href="${origin+esc(alternates[lang==='x-default'?'en':lang])}">`).join(''):''}
  ${contribution?'<script type="module" src="/contribute.mjs"></script>':''}
  <meta property="og:site_name" content="POSTLOGIC"><meta property="og:title" content="${esc(full)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${esc(canonical)}"><meta property="og:type" content="${article?'article':'website'}">
   ${['/signal-check','/de/signal-check'].includes(path)?'<meta property="og:image" content="'+origin+'/media/signal-card.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">':''}
  ${article?`${articlePublished?`<meta property="article:published_time" content="${article.published}">`:''}<meta property="og:image" content="${image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><script type="application/ld+json">${data}</script>`:''}
  <link rel="alternate" type="application/rss+xml" title="POSTLOGIC" href="${radarOnly?'/radar/feed.xml':lang==='de'&&translatedJournal?'/de/rss.xml':'/rss.xml'}"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="preload" href="/fonts/manrope.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/style.css"><script type="module" src="/client.js"></script><script type="module" src="/today-client.mjs"></script>
  </head><body class="${pageClass}" data-visit-scope="${radarOnly?'radar':'preview'}">${header(radarOnly,lang,alternates&&(contribution||globalLanguage)?languageLinks(alternates,lang,languageQuery,contribution,globalLanguage):'',translatedJournal)}<main id="main">${languagePair?.en==='/'?'':pageLanguageLink}${content}${languagePair?.en==='/'?pageLanguageLink:''}</main>${footerFor(lang,radarOnly,translatedJournal)}
  <dialog lang="${lang}" id="assistant-dialog" aria-labelledby="assistant-title"><div class="dialog-top">
    <h2 id="assistant-title">${chromeCopy[lang].assistant}</h2>${themeSwitch(chromeCopy[lang].theme)}
    <form method="dialog"><button class="icon-button" aria-label="${chromeCopy[lang].close}">${icon('close')}</button></form></div>
    ${lang==='de'?assistantFormGerman(article,assistantConfigured):assistantForm(article,assistantConfigured,radarOnly)}</dialog>
  </body></html>`;
}

const englishMap={
  map:'Knowledge map',index:'Topic index',pause:'Pause rotation',title:['The future,','connected.'],
  lead:'Explore the ideas, machines and people shaping what comes after today’s computing.',
  hint:'Hover to reveal connections · Select to open',interactive:'Interactive map of POSTLOGIC topics',
  rotate:'Rotate map view',keys:'Use arrow keys to rotate and Home to reset.',
  staticNote:'Explore the topic index to follow the same connections.',
  article:'Article',repository:'Repository',browse:'Browse all by topic',library:'Map library',all:'Browse all entries',
  other:'Other topics',search:'Search the map library',signal:'Research signal',
  count:(articles,repos,signals)=>articles+' articles · '+repos+' repositories · '+signals+' research signals',
};
function mapLibrary(articles,repositories,lang) {
  const de=lang==='de',ui=de?germanMap:englishMap;
  const topicCatalog=de?germanTopics:topics;
  const prefix=de?'/de':'';
  const groupOf=name=>({name,articles:[],repositories:[],signals:[]});
  const groups=new Map(Object.entries(topicCatalog).map(([id,topic])=>[id,groupOf(topic.name)]));
  const other=groupOf(ui.other);
  for(const article of articles){
    const assigned=article.tags.filter(tag=>groups.has(tag));
    for(const tag of new Set(assigned))groups.get(tag).articles.push(article);
    if(!assigned.length)other.articles.push(article);
  }
  for(const repo of repositories)(groups.get(repo.topic)??other).repositories.push(repo);
  for(const signal of radarSignals)(groups.get(signal.topic)??other).signals.push(signal);
  const count=group=>group.articles.length+group.repositories.length+group.signals.length;
  const groupsWithEntries=[...groups.values(),other].filter(count);
  return `<section class="map-library inner" id="map-library" aria-label="${ui.library}">
    <details class="map-library-index" data-map-library-index><summary><span>${ui.all}</span>
      <span class="map-library-total muted">${ui.count(articles.length,repositories.length,radarSignals.length)}</span></summary>
    <div class="map-library-filter" hidden data-map-search>
      <label for="map-search">${ui.search}</label>
      <input id="map-search" type="search" maxlength="120">
      <p class="feedback" aria-live="polite" data-map-search-status></p>
    </div>
    <div class="map-library-groups">${groupsWithEntries.map(group=>`<details data-map-group>
      <summary><span>${esc(group.name)}</span><span class="map-group-count muted">${count(group)}</span></summary>
      <ul role="list" aria-label="${esc(group.name)}" tabindex="0">${group.articles.map(a=>`<li data-map-entry><a href="${esc(prefix+articlePath(a))}">${esc(a.title)}</a>
        <span class="micro muted">${a.radar?(de?'Radar-Artikel':'Radar article'):'Journal'}</span></li>`).join('')}
      ${group.repositories.map(r=>`<li data-map-entry><a href="${esc(prefix+repoPath(r))}">${esc(r.name)}</a>
        <span class="micro muted">${ui.repository}</span></li>`).join('')}
      ${group.signals.map(s=>`<li data-map-entry><a href="${de?esc(sources[s.source].url):'/brief#'+esc(signalAnchor(s))}">${esc(de?germanSignalTitles[s.source]??s.title:s.title)}</a>
        <span class="micro muted">${ui.signal}</span></li>`).join('')}</ul></details>`).join('')}</div></details>
    </section>`;
}

function graph(projects=[],articles=[],repositories=[],lang='en') {
  const de=lang==='de',ui=de?germanMap:englishMap,prefix=de?'/de':'';
  const catalog=de?germanTopics:topics;
  const groups=de?germanBeats:beats;
  const points = Object.entries(catalog);
  const articlesBySlug=new Map(articles.map(article=>[article.slug,article]));
  const stories=mapStoriesFor(articles);
  const lines = edges.map(({from,to,type})=>{
    const a=catalog[from],b=catalog[to];
    return `<path data-edge="${from} ${to}" class="edge ${type.replaceAll(' ','-')}" d="M${a.x} ${a.y} Q${(a.x+b.x)/2} ${(a.y+b.y)/2-12} ${b.x} ${b.y}"/>`;
  }).join('');
  const storyLines=stories.flatMap(s=>s.tags.map(key=>{
    const t=catalog[key];
    return `<path class="edge article-edge journal-edge${key===s.topic?' primary-edge':' edge-hidden'}" ${style(groups[t.beat][1])} data-edge="${key} story-${s.slug}" d="M${t.x} ${t.y} L${s.x} ${s.y}"/>`;
  })).join('');
  const storyLinks=stories.map(s=>{
    const a=articlesBySlug.get(s.slug),t=catalog[s.topic];
    return `<a class="node node-story node-journal${s.featured?' node-featured':''}" data-node="story-${s.slug}" data-topics="${s.tags.join(' ')}" href="${esc(prefix+articlePath(a))}" aria-label="${esc(s.featured&&!de?s.label+': '+a.title:a.title)}" ${style(groups[t.beat][1])}><title>${esc(a.title)}</title><g class="node-position" transform="translate(${s.x} ${s.y})"><circle class="target" r="${s.featured?16:9}"/><g class="orb"><rect class="story-marker" width="9" height="9" x="-4.5" y="-4.5" rx="1" transform="rotate(45)"/></g><text y="22" text-anchor="middle"${s.featured?'':' class="label-hidden"'}>${esc(de&&s.featured?({'beyond-silicon':'Hybride Rechner','agent-permissions':'Agentenrechte','machines-that-make':'EUV-Lithografie'}[s.slug]??s.label):s.label)}</text></g></a>`;
  }).join('');
  const stars=Array.from({length:94},(_,i)=>`<circle class="dust" cx="${(i*137.39+103)%895}" cy="${(i*i*31+73)%445}" r="${i%7===0?1.3:.66}"/>`).join('');
  const links=points.map(([key,t])=>{
    const hub=mapHubs.has(key);
    return `<a class="node node-${key}${hub?' node-hub':''}" data-node="${key}" href="${prefix+slugTopic(key)}" aria-label="${esc(t.name)}" ${style(groups[t.beat][1])}><g class="node-position" transform="translate(${t.x} ${t.y})"><circle class="target" r="${hub?25:20}"/><g class="orb"><circle class="halo" r="${key==='computing'?35:hub?24:16}"/><circle class="ring" r="${key==='computing'?20:hub?13:9}"/><circle class="core" r="${key==='computing'?7:hub?5:4}"/></g><text y="${hub?34:26}" text-anchor="middle">${esc(t.name)}</text></g></a>`;
  }).join('');
  const projectLinks=projects.map((p,i)=>{
    const x=i===0?783:560,y=i===0?375:160;
    const dest=catalog[p.topic];
    return `<path class="edge article-edge" aria-hidden="true" data-edge="${p.topic} repo-${p.id}" d="M${dest.x} ${dest.y} L${x} ${y}"/>
      <a class="node node-story node-repo" data-node="repo-${p.id}" href="${prefix+repoPath(p)}" aria-label="${ui.repository} ${esc(p.name)}" ${style('#7fe0bf')}><g class="node-position" transform="translate(${x} ${y})"><circle class="target" r="20"/><g class="orb"><rect class="story-marker" width="12" height="12" x="-6" y="-6" rx="3"/></g><text y="23" text-anchor="middle">${esc(p.name.split('/')[1])}</text></g></a>`;
  }).join('');
  const starter = catalog.computing;
  return `<section class="map-area" id="map" aria-labelledby="map-title">
  <div class="map-frame inner"><div class="map-top"><span class="micro map-index">${icon('compass')} ${ui.map}</span><div class="map-controls"><button type="button" class="pill" data-map-rotation aria-controls="knowledge-network" hidden>${ui.pause}</button><details class="map-list" id="map-topics"><summary>${ui.index}</summary><ul>${points.map(([key,t])=>'<li><a href="'+prefix+slugTopic(key)+'">'+esc(t.name)+'</a></li>').join('')}${stories.map(s=>'<li><a href="'+esc(prefix+articlePath(articlesBySlug.get(s.slug)))+'">'+esc(articlesBySlug.get(s.slug).title)+'</a></li>').join('')}${projects.map(p=>'<li><a href="'+prefix+repoPath(p)+'">'+esc(p.name)+'</a></li>').join('')}</ul></details></div></div>
  <div class="map-intro"><h1 id="map-title"><span>${ui.title[0]}</span> <span>${ui.title[1]}</span></h1><p>${ui.lead}</p><span class="micro interaction-tip">${ui.hint}</span></div>
  <div class="map-visual" data-graph>
  <svg class="network" id="knowledge-network" viewBox="0 -141 1040 732" aria-label="${ui.interactive}"><defs><radialGradient id="field"><stop offset="0" stop-color="var(--map-field)" stop-opacity=".22"/><stop offset="1" stop-color="var(--map-field)" stop-opacity="0"/></radialGradient></defs>
  <ellipse cx="474" cy="224" rx="342" ry="207" fill="url(#field)" aria-hidden="true"/>
  <g aria-hidden="true" class="graph-depth">${stars}<ellipse class="orbit" cx="452" cy="226" rx="260" ry="130" transform="rotate(-16 452 226)"/><ellipse class="orbit" cx="452" cy="226" rx="136" ry="190" transform="rotate(-36 452 226)"/>${lines}${storyLines}</g>${links}${storyLinks}${projectLinks}</svg>
  <div class="map-camera" data-map-camera hidden>
    <div class="map-gizmo" data-map-gizmo tabindex="0" role="group" aria-label="${ui.rotate}" aria-describedby="map-camera-help">
      <svg viewBox="0 0 60 60" width="60" height="60" aria-hidden="true">
        <circle cx="30" cy="30" r="2" fill="currentColor"/>
        ${['X','Y','Z'].map(axis=>`<g class="map-axis"><line x1="30" y1="30"/><text text-anchor="middle" dominant-baseline="central">${axis}</text></g>`).join('')}
      </svg>
    </div>
    <span id="map-camera-help" class="sr-only">${ui.keys}</span>
  </div>
  <p class="static-note">${ui.staticNote}</p></div>
  <div class="map-bottom"><div class="legend">${Object.values(groups).map(([name,color])=>'<span '+style(color)+'>'+esc(name)+'</span>').join('')}<span class="legend-story" ${style("#d8c6f5")}>${ui.article}</span><span class="legend-story" ${style("#7fe0bf")}>${ui.repository}</span><a href="#map-library">${ui.browse}</a></div>
  <p class="map-detail" data-map-detail aria-live="polite">${esc(starter.description)}</p></div></div>${mapLibrary(articles,repositories,lang)}</section>`;
}
const card = (a,rank='')=>`<article class="story ${rank}">${art(a,{priority:rank==='lead'})}<div class="story-body"><div class="story-meta">${label(detail(a)[0],detail(a)[1])}${bookmark(a)}</div><h3><a href="${articlePath(a)}">${esc(a.title)}</a></h3><p>${esc(a.summary)}</p><span class="micro muted">${esc(a.kind)} · ${a.minutes} min read</span></div></article>`;
const formattedDate=value=>'<time datetime="'+value+'">'+new Intl.DateTimeFormat('en-GB',{dateStyle:'long',timeZone:'UTC'}).format(new Date(value))+'</time>';
const dateLine = formattedDate(edition);
const radarSignals = [...newSignals,...radar];
const signalAnchor = signal=>signal.slug??'research-'+signal.source;
const articleLink = id => `<a href="/article/${id}">${esc(articleBySlug[id].title)}</a>`;
const sourceLink = id => `<a href="${esc(sources[id].url)}" rel="noreferrer">${esc(sources[id].name)}</a>`;
const readingList = ids => '<ul>'+ids.map(id=>'<li>'+articleLink(id)+'</li>').join('')+'</ul>';
function radarList(signals=radarSignals) {
  return `<ol class="radar-list">${signals.map(s=>{
    const ref=sources[s.source];
    const linked=s.articles??(dossiers[s.topic]?.articles??mapStories.filter(x=>x.topic===s.topic).map(x=>x.slug)).slice(0,2);
    return `<li id="${esc(signalAnchor(s))}"><div>${label(s.attention??(ref.year.startsWith('2026')?'2026 source':'From the archive'),beats[topics[s.topic].beat][1])}
      <h3>${esc(s.title)}</h3><p>${esc(s.note)}</p><p><strong>Why it matters</strong> ${esc(s.why??s.caveat)}</p>
      ${s.why?`<p class="muted">${esc(s.caveat)}</p>`:''}
      <p class="muted">${esc(ref.type)} · ${ref.date?`<time datetime="${ref.date}">${ref.date}</time>`:esc(ref.year)} · Checked <time datetime="${s.checked??ref.checked}">${s.checked??ref.checked}</time></p>
      <p>${sourceLink(s.source)}</p>${linked.length?readingList(linked):''}</div><a class="pill" href="${slugTopic(s.topic)}">${esc(topics[s.topic].name)}</a></li>`;
    }).join('')}</ol>`;
}
function briefExcerpt() {
  return `<p>Explore three fictional exercises on measurement, editorial approval and evaluating a pilot.</p>
  <ul class="brief-list"><li><a href="/article/memory-wall">Record a measurement boundary</a></li>
  <li><a href="/article/agent-permissions">Approve a specific revision</a></li>
  <li><a href="/article/europe-workflow">Define a comparable outcome</a></li></ul>`;
}
export function home(articles,projects,repositories=[]) {
  const connection=connectionFor(new Date());
  return graph(projects,articles,repositories)+`
  <a class="assistant-rocket" data-assistant-rocket data-ask href="/assistant" aria-label="Open the POSTLOGIC assistant" hidden>
    <svg viewBox="0 0 32 40" width="28" height="35" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M16 3C10 8 8 17 10 25h12c2-8 0-17-6-22Z" fill="var(--action-bg)"/>
      <circle cx="16" cy="15" r="3" fill="var(--graph-violet)"/>
      <path d="m9 19-4 5v5l5-4m13-6 4 5v5l-5-4M13 25l-1 4h8l-1-4"/>
      <path d="M13 33v2m3-3v6m3-5v2" stroke="var(--graph-copper)"/>
    </svg>
  </a>
  <div class="inner editorial"><section aria-labelledby="latest"><div class="section-head"><div class="section-heading">${label('The journal','#b6a2ff')}<h2 id="latest">Latest stories</h2></div><a class="subtle-link" href="/journal">View all stories</a></div>
  <div class="edition-grid">${articles.slice(0,3).map((article,index)=>card(article,index===0?'lead':'')).join('')}</div></section>
  <aside class="today-teaser"><div><h2>Your next five minutes</h2><p>A daily briefing and the changes that matter to your interests.</p></div><a class="subtle-link" href="/today">Open today’s briefing</a></aside>
  <div class="home-bottom"><section class="panel"><div class="section-heading">${label('Current edition','#7fe0bf')}<h2>The Brief</h2></div><div class="micro muted">${dateLine}</div>${briefExcerpt()}<a class="subtle-link" href="/brief">Read the edition</a></section>
  <section class="panel"><div class="section-heading">${label('Knowledge map','#9cbdff')}<h2>One surprising connection</h2></div>
  <h3>${esc(connection.title)}</h3><div class="connection">${connection.topics.map(k=>`<a href="/topic/${k}">${esc(topics[k].name)}</a>`).join(' · ')}</div>
  <p>${esc(connection.text)}</p><a class="subtle-link" href="/connection#${connection.id}">Explore the evidence</a></section></div>
  <section class="radar"><div class="section-head"><div class="section-heading">${label('Source notes','#f7a276')}<h2>Research Radar</h2></div><a class="subtle-link" href="/brief#radar">All research signals</a></div><ul class="compact-radar">${radar.slice(0,4).map(s=>'<li><a href="'+sources[s.source].url+'">'+esc(s.title)+'</a><p>'+esc(s.note)+'</p></li>').join('')}</ul></section></div>`;
}
function germanCard(a,rank=''){
  const [name,color]=germanBeats[germanTopics[a.tags[0]].beat];
  return `<article class="story ${rank}">${art(a,{priority:rank==='lead'})}<div class="story-body">
  <div class="story-meta">${label(name,color)}${bookmark(a)}</div>
  <h3><a href="/de${articlePath(a)}">${esc(a.title)}</a></h3><p>${esc(a.summary)}</p>
  <span class="micro muted">${a.minutes} Min. Lesezeit</span></div></article>`;
}
export function homeGerman(articles,projects,repositories){
  const featured=articles.filter(a=>['memory-wall','agent-permissions','europe-workflow'].includes(a.slug));
  const signals=radar.slice(0,4);
  return graph(projects,articles,repositories,'de')+`
  <div class="inner editorial"><section aria-labelledby="latest"><div class="section-head"><div class="section-heading">${label('Journal','#b6a2ff')}<h2 id="latest">Neueste Beiträge</h2></div>
  <a class="subtle-link" href="/de/journal">Alle Beiträge lesen</a></div>
  <div class="edition-grid">${articles.slice(0,3).map((article,index)=>germanCard(article,index===0?'lead':'')).join('')}</div></section>
  <aside class="today-teaser"><div><h2>Fünf Minuten für Neues</h2><p>Das Tagesbriefing bündelt Beiträge und Entwicklungen für deine Interessen.</p></div><a class="subtle-link" href="/de/today">Tagesbriefing öffnen</a></aside>
  <div class="home-bottom"><section class="panel"><div class="section-heading">${label('Lesetipps','#7fe0bf')}<h2>Wo Schnittstellen entscheidend sind</h2></div>
  <p>Datentransfer, Freigaben für Agenten und die Abnahme neuer Industrieprozesse werfen auf den ersten Blick unterschiedliche Fragen auf. In allen drei Fällen entscheidet die Schnittstelle mit über das Ergebnis.</p>
  <ul class="brief-list">${featured.map(a=>`<li><a href="/de${articlePath(a)}">${esc(a.title)}</a><span>${esc(a.summary)}</span></li>`).join('')}</ul></section>
  <section class="panel"><div class="section-heading">${label('Wissenskarte','#9cbdff')}<h2>Wie Speicher den Rechenaufwand prägt</h2></div>
  <p>${esc(germanEdges.find(e=>e.from==='computing'&&e.to==='memory').note)}</p>
  <p><a href="/de/topic/memory">Zum Thema Speicher</a> · <a href="/de/topic/energy">Zum Thema Energie</a></p></section></div>
  <section class="radar"><div class="section-head"><div class="section-heading">${label('Originalquellen','#f7a276')}<h2>Forschungshinweise</h2></div><a class="subtle-link" href="/de/radar">Repo Radar</a></div>
  <ul class="compact-radar">${signals.map(s=>`<li><a href="${esc(sources[s.source].url)}">${esc(germanSignalTitles[s.source])}</a><p>${esc(sources[s.source].publisher)} · ${esc(sources[s.source].year)}</p></li>`).join('')}</ul></section></div>`;
}
export function topicGerman(key,articles){
  const t=germanTopics[key],d=germanDossiers[key],indexed=new Map(articles.map(a=>[a.slug,a]));
  const connected=germanEdges.filter(e=>e.from===key||e.to===key);
  const related=articles.filter(a=>a.tags.includes(key));
  const tracker=germanTrackers[key];
  const events=tracker?availableDevelopments().filter(event=>event.topic===key):[];
  const source=id=>`<a href="${esc(sources[id].url)}">${esc(sources[id].name)}</a>`;
  return `<div class="inner standard"><a href="/de/#map">Wissenskarte</a>${intro(germanBeats[t.beat][0],t.name,t.description)}
  <p class="pills">${followButton('topic:'+key,t.name)} <a class="pill" href="/de/topic/${key}/feed.xml">Themenfeed abonnieren</a></p>
  ${tracker&&events.length?`<section class="panel research-section" id="story-tracker"><h2>${esc(tracker.title)} im Zeitverlauf</h2><p>${esc(tracker.intro)}</p>
    <dl><dt>Aktueller Stand</dt><dd>${esc(tracker.now)}</dd><dt>Grenzen und Gegenargumente</dt><dd>${esc(tracker.counter)}</dd>
    <dt>Offene Frage</dt><dd>${esc(tracker.question)}</dd></dl>
    <h3>Zeitleiste</h3><ol class="brief-list">${events.map(e=>`<li><time datetime="${esc(e.date)}">${esc(e.date)}</time> · ${esc(germanEventTitles[e.eventId]??e.title)}
      <p>${e.sources.map(ref=>`<a href="${esc(ref.url)}">${esc(ref.name)}</a>`).join(' · ')}</p>
      ${e.history.map(row=>`<p><time datetime="${esc(row.date)}">${esc(row.date)}</time> · ${e.eventId==='longmemeval-benchmark'?'Überarbeitete Fassung für die ICLR 2025. Aktualisierung und begründetes Nichtantworten bleiben separate Aufgaben.':esc(row.description)}</p>`).join('')}</li>`).join('')}</ol>
    <p><a href="/de/today?event-topic=${key}#developments">Vollständige Ereignisdetails</a></p></section>`:''}
  ${d?`<section class="panel research-section" id="dossier"><div class="prose"><h2>Dossier: ${esc(d.title)}</h2><p>${esc(d.intro)}</p>
    <h3>Schlüsselbegriffe</h3><dl class="research-terms">${d.terms.map(([name,meaning])=>`<dt>${esc(name)}</dt><dd>${esc(meaning)}</dd>`).join('')}</dl>
    <h3>Belege und Grenzen</h3><p>${esc(d.tension)}</p><h3>Offene Frage</h3><p>${esc(d.question)}</p>
    <h3>Für die Praxis</h3><p>${esc(d.practical)}</p></div><div class="research-columns">
    <div><h3>Lesetipps</h3><ul>${d.articles.map(slug=>indexed.get(slug)).filter(Boolean).map(a=>`<li><a href="/de${articlePath(a)}">${esc(a.title)}</a></li>`).join('')}</ul></div>
    <div><h3>Arbeiten und Projekte</h3><ul>${d.sources.map(id=>'<li>'+source(id)+'</li>').join('')}</ul></div></div></section>`:''}
  <section class="topic-connections"><h2>Verbindungen</h2><ul>${connected.map(e=>`<li>
    <div><a href="/de/topic/${e.from}">${esc(germanTopics[e.from].name)}</a> <span class="pill">${edgeLabels[e.type]}</span>
    <a href="/de/topic/${e.to}">${esc(germanTopics[e.to].name)}</a></div><p>${esc(e.note)} · ${source(e.source)}</p></li>`).join('')}</ul></section>
  <h2>Weiterlesen</h2>${related.length?`<div class="collection">${related.map(a=>germanCard(a)).join('')}</div>`:'<p>Zu diesem Thema ist noch kein eigener deutscher Artikel veröffentlicht.</p>'}
  </div>`;
}
export const intro = (eyebrow,title,description)=>`<div class="page-intro">${label(eyebrow,'#b6a2ff')}<h1>${esc(title)}</h1>${description?'<p>'+esc(description)+'</p>':''}</div>`;
export function journal(query,tag,collection,articles,projects=[]) {
  const isModelData=collection==='model-data';
  const catalog=isModelData?articles.filter(article=>article.collection==='model-data'):articles;
  const found=searchArticles(catalog,query,tag);
  const words=query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const signals=!isModelData&&(query||tag)?radarSignals.filter(signal=>{
    const haystack=[signal.title,signal.note,signal.caveat,topics[signal.topic].name,sources[signal.source].publisher].join(' ').toLowerCase();
    return (!tag||signal.topic===tag) && words.every(word=>haystack.includes(word));
  }):[];
  const knowledge=!isModelData&&(query||tag)?knowledgePages.filter(page=>(!tag||page.topics.includes(tag)) &&
    words.every(word=>[page.title,page.summary,page.passage].join(' ').toLowerCase().includes(word))):[];
  return `<div class="inner standard">${isModelData
    ?intro('The journal','Models & Datasets','Four field notes on model cards, datasets, licenses and reproducible releases.')
    :intro('The journal','The reading room','Search the POSTLOGIC library or follow a topic through its stories.')}
  <nav class="pills journal-collections" aria-label="Journal collections">
    <a class="pill" href="/journal"${isModelData?'':' aria-current="page"'}>All stories</a>
    <a class="pill" href="/journal?collection=model-data"${isModelData?' aria-current="page"':''}>Models &amp; Datasets</a>
  </nav>
  <p><a class="subtle-link" href="/contribute?kind=article">Pitch a guest article for the Journal</a></p>
  <form class="search-form" id="search" method="get" action="/journal">${isModelData?'<input type="hidden" name="collection" value="model-data">':''}<label>Search stories<input name="q" type="search" maxlength="100" value="${esc(query)}" placeholder="Memory, chiplets, agents…"></label><div><label for="journal-topic">Topic</label><select name="topic" id="journal-topic"><option value="">All topics</option>${Object.entries(topics).map(([k,t])=>'<option value="'+k+'" '+(tag===k?'selected':'')+'>'+esc(t.name)+'</option>').join('')}</select></div><button class="action">Search</button></form>
  <p class="muted" role="status">${found.length} ${found.length===1?'story':'stories'} found.${found.length?'':' Try fewer terms or choose another topic.'}</p><div class="collection">${found.map(a=>card(a)).join('')}</div>${projects.length?`<section class="panel research-section"><h2>Repositories</h2>${knowledgeLinks(projects.map(p=>({href:repoPath(p),title:p.name,summary:p.description})))}</section>`:''}${knowledge.length?`<section class="panel research-section"><h2>Knowledge index</h2>${knowledgeLinks(knowledge)}</section>`:''}${signals.length?`<section class="radar"><h2>Research signals</h2>${radarList(signals)}</section>`:''}</div>`;
}
export function topicPage(key,articles) {
  const t=topics[key];
  const connected=edges.filter(e=>e.from===key||e.to===key);
  return `<div class="inner standard"><a class="subtle-link" href="/#map">Knowledge map</a>${intro(beats[t.beat][0],t.name,t.description)}<div class="pills">${followButton('topic:'+key,t.name)}<a class="pill" href="/topic/${esc(key)}/feed.xml">Topic RSS</a>${signalTopic(key)?`<a class="pill" href="/signal-check?mode=topic&amp;topic=${esc(key)}">Topic Challenge</a>`: ''}</div>
  ${topicClaimLinks(key)}${practiceLinks('topic',key)}${storyTracker(key,articles)}${dossiers[key]?dossierView(dossiers[key]):''}${key==='agents'?interactive('permissions'):key==='energy'?interactive('cost'):''}<section class="topic-connections"><h2>Connections</h2><ul>${connected.map(e=>{
    const other=e.from===key?e.to:e.from;
    return '<li><div><a href="'+slugTopic(e.from)+'">'+esc(topics[e.from].name)+'</a> <span class="pill">'+esc(e.type)+'</span> <a href="'+slugTopic(e.to)+'">'+esc(topics[e.to].name)+'</a></div><p>'+esc(e.note)+' <a href="'+sources[e.source].url+'">Source</a></p><span class="sr-only">'+esc(topics[other].name)+'</span></li>';
  }).join('')}</ul></section><h2>Read next</h2><div class="collection">${articles.filter(a=>a.tags.includes(key)).map(a=>card(a)).join('')}</div></div>`;
}
const knowledgeLinks = entries => `<ul class="brief-list">${entries.map(entry=>`<li><a href="${entry.href}">${esc(entry.title)}</a><span>${esc(entry.summary)}</span></li>`).join('')}</ul>`;
function dossierView(d) {
  return `<section class="panel research-section" id="dossier"><div class="prose"><h2>${esc(d.title)} dossier</h2><p>${esc(d.intro)}</p>
  <h3>Key terms</h3><dl class="research-terms">${d.terms.map(([name,meaning])=>`<dt>${esc(name)}</dt><dd>${esc(meaning)}</dd>`).join('')}</dl>
  <h3>Evidence and trade-offs</h3><p>${esc(d.tension)}</p><h3>Open question</h3><p>${esc(d.question)}</p>
  <h3>Practical implications</h3><p>${esc(d.practical)}</p></div><div class="research-columns">
  <div><h3>Selected reading</h3>${readingList(d.articles)}</div><div><h3>Papers and projects</h3><ul>${d.sources.map(id=>'<li>'+sourceLink(id)+' <span class="muted">· '+esc(sources[id].publisher)+'</span></li>').join('')}</ul></div></div></section>`;
}
function topicClaimLinks(topic){
  const found=claimsToWatch.filter(claim=>claim.topic===topic);
  return found.length?`<p>Claims to Watch · ${found.map(claim=>`<a href="/claims#${esc(claim.id)}">${esc(claim.title)}</a>`).join(' · ')}</p>`:'';
}
function practiceLinks(field,value){
  const found=practices.filter(item=>item[field]===value);
  return found.length?`<p>Paper → Practice · ${found.map(item=>`<a href="/research#practice-${esc(item.id)}">${esc(item.title)}</a>`).join(' · ')}</p>`:'';
}
function practiceSection(available,tracked){
  return `<section class="research-section" id="paper-practice"><h2>Paper → Practice</h2>
  <div class="research-columns">${practices.map(item=>`<article class="panel" id="practice-${esc(item.id)}"><h3>${esc(item.title)}</h3>
  <p class="muted">Source reviewed · ${esc(sources[item.source].review)} · ${esc(sources[item.source].year)}</p>
  <dl class="research-terms">${[['Problem',item.problem],['Finding',item.result],['Method and limits',item.methods],['Models and data',item.artifacts],['Hardware',item.hardware],['First test',item.first],['Before using it',item.remaining]].map(([label,value])=>`<dt>${label}</dt><dd>${esc(value)}</dd>`).join('')}</dl>
  <p>${item.code?`Code available · <a href="${esc(item.code[1])}">${esc(item.code[0])}, pinned source</a>. ${esc(item.code[2])}`:'Code availability not assessed.'}</p>
  <p class="muted">Reproduced by POSTLOGIC · No. Independent reproduction · Not assessed.</p>
  <p>${sourceLink(item.source)} · <a href="${slugTopic(item.topic)}">Topic</a>${available.has(item.article)?' · '+articleLink(item.article):''}${item.repository&&tracked.has(item.repository.toLowerCase())?` · <a href="${repoPath(tracked.get(item.repository.toLowerCase()))}">Repo Radar profile</a>`:''}</p></article>`).join('')}</div></section>`;
}
export function research(articles,repositories=[]) {
  const groups = [
    ['Topic dossiers',knowledgePages.filter(x=>x.heading==='Topic dossier')],
    ['Knowledge paths',knowledgePages.filter(x=>x.heading==='Knowledge path')],
  ];
  return `<div class="inner standard">${intro('The knowledge system','Research','Trace ideas back to their sources, follow a learning path or use a question to examine a practical opportunity.')}
    <nav class="pills" aria-label="Research sections"><a class="pill" href="#radar">Radar</a><a class="pill" href="#paper-practice">Paper → Practice</a><a class="pill" href="/research/compare">Compare approaches</a><a class="pill" href="#dossiers">Dossiers</a><a class="pill" href="#paths">Knowledge paths</a><a class="pill" href="#lab-method">Lab notes</a></nav>
    <section class="radar research-section" id="radar"><h2>Research Radar</h2>${radarList()}</section>${practiceSection(new Set(articles.map(a=>a.slug)),new Map(repositories.map(repo=>[repo.name.toLowerCase(),repo])))}
    <div class="research-columns">${groups.map(([title,entries],i)=>`<section class="panel research-section" id="${i?'paths':'dossiers'}"><h2>${title}</h2>${knowledgeLinks(entries)}</section>`).join('')}</div>
    <section class="research-section"><h2>Tools and artifacts</h2><div class="research-columns">${toolProfiles.map(p=>`<article class="panel"><h3>${esc(p.title)}</h3><p>${esc(p.scope)}</p><p>${sourceLink(p.source)}</p><p>${articleLink(p.article)} · <a href="${slugTopic(p.topic)}">${esc(topics[p.topic].name)}</a></p></article>`).join('')}</div></section>
    <section class="research-section"><h2>Practical opportunities</h2><div class="research-columns">${opportunities.map(p=>`<article class="panel"><h3>${esc(p.title)}</h3>
      <dl class="research-terms">${[['Problem',p.problem],['Who needs it',p.audience],['Current gap',p.gap],['Approach',p.approach],['Requirements',p.requirements],['Risks',p.risk],['First test',p.validation]].map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
      <p>${articleLink(p.article)} · <a href="${slugTopic(p.topic)}">${esc(topics[p.topic].name)}</a></p></article>`).join('')}</div></section>
    <section class="panel research-section prose" id="lab-method"><h2>Lab notes</h2><p><a href="/contribute?kind=experiment">Propose an experiment or a reproduction for Lab Notes</a></p><h3>Can the library send a reader to the right path?</h3>
      <p>${esc(labRun.date)} · ${esc(labRun.runtime)} · ${esc(labRun.model)}</p><p>${esc(labRun.method)}</p><p>${esc(labRun.result)}</p><p>${esc(labRun.limits)}</p></section></div>`;
}
export function pathPage(id) {
  const p=learningPaths[id];
  return `<div class="inner standard page-narrow"><a class="subtle-link" href="/research#paths">All knowledge paths</a>${intro('Knowledge path',p.title,p.intro)}
    <div class="panel"><h2>Before you start</h2><p>${esc(p.prerequisite)}</p></div><section class="research-section"><h2>Reading order</h2>
    <ol class="radar-list">${p.steps.map(([slug,prompt])=>`<li><div><h3>${articleLink(slug)}</h3><p>${esc(prompt)}</p></div></li>`).join('')}</ol></section><a class="subtle-link" href="${slugTopic(p.next)}">Continue with ${esc(topics[p.next].name)}</a></div>`;
}
function sharing(a,preview) {
  const url=encodeURIComponent(pubArticle(a)), title=encodeURIComponent(a.title);
  const image=encodeURIComponent(origin+'/social/'+a.slug+'.png');
  const targets={LinkedIn:'https://www.linkedin.com/sharing/share-offsite/?url='+url,X:'https://twitter.com/intent/tweet?url='+url+'&text='+title,Reddit:'https://www.reddit.com/submit/?url='+url+'&title='+title+'&type=LINK',Pinterest:'https://www.pinterest.com/pin/create/button/?url='+url+'&media='+image+'&description='+title};
  const text=a.title+'\n\n'+a.summary+'\n\n'+pubArticle(a);
  return `<details class="share" id="share"><summary>${icon('share')} Share article</summary><div class="share-body">
    ${preview?'<p class="muted">Share links use the future public address. Cards and copy options work in this preview.</p>':''}
    <div class="pills">${Object.entries(targets).map(([name,href])=>'<a class="pill" target="_blank" rel="noopener noreferrer" href="'+esc(href)+'">'+name+'</a>').join('')}<button class="pill native-share" type="button" hidden data-title="${esc(a.title)}" data-url="${pubArticle(a)}">Share via device</button></div>
    <div class="pills"><button class="pill" type="button" data-copy="${pubArticle(a)}">Copy link</button>${preview?'<button class="pill preview-copy" type="button" data-copy="current">Copy current preview link</button>':''}<button class="pill" type="button" data-copy="${esc(text)}">Copy post text</button>
    <button class="pill" type="button" data-copy="${esc('['+a.title+']('+pubArticle(a)+')\n\n'+a.summary)}">GitHub · Copy as Markdown</button>
    <a class="pill" download href="/social/${a.slug}.png">Download social card</a><a class="pill" download href="/social/${a.slug}-instagram.png">Instagram · Download card</a></div>${status}
  </div></details>`;
}
export function discussion(a,comments,radarOnly=false,{lang='en',original=a}={}) {
  const de=lang==='de',t=(en,text)=>de?text:en;
  const kinds=de?{question:'Frage',experience:'Erfahrung',source:'Quelle',correction:'Korrektur'}:commentTypes;
  const challenges=de?{source:'Quelle ergänzen',reproduction:'Reproduktionsversuch melden',interpretation:'Einordnung hinterfragen',correction:'Korrektur vorschlagen'}:challengeTypes;
  const api=radarOnly?'/api/radar':'/api';
  const annotation=c=>!c.category?'':`<p class="muted">${esc(challenges[c.category])} · ${discussionAnchor(original,c.section+':'+c.version)?`<a href="#section-${c.section}">${t("Referenced passage","Bezogene Passage")}</a>`:t('Earlier article revision','Frühere Artikelfassung')}</p>`;
  const one=c=>`<article class="comment" id="comment-${c.id}"><header><strong>${esc(c.name)}</strong>${c.kind?` <span class="comment-kind micro muted">${kinds[c.kind]}</span>`:''} <time datetime="${c.created}">${c.created.slice(0,10)}</time></header>${annotation(c)}<p>${esc(c.text)}</p>${c.source_url?`<p><a rel="ugc nofollow noreferrer" href="${esc(c.source_url)}">${t("Source supplied by the commenter","Quelle aus dem Kommentar")}</a></p>`:''}<details class="report"><summary>${t("Report","Melden")}</summary><form data-action="${api}/reports"><input type="hidden" name="id" value="${c.id}"><input type="hidden" name="lang" value="${lang}"><button type="submit" class="pill">${t("Send report","Meldung senden")}</button>${status}</form></details>
  ${c.parent?'':`<button class="pill" type="button" data-reply="${c.id}" data-reply-name="${esc(c.name)}">${t("Reply","Antworten")}</button>`}</article>`;
  return `<section class="discussion" id="discussion"><h2>${t("Discussion","Diskussion")}</h2><p class="muted">${t("Comments appear after review. Share an observation or ask a question about the article.","Kommentare erscheinen nach der Moderation im Original. Teile eine Beobachtung oder stelle eine Frage zum Artikel.")}</p>
  ${a.slug==='agent-permissions'?'<p>'+t('Which action in your workflow would you keep behind an explicit approval?','Für welche Aktion in deinem Ablauf würdest du eine ausdrückliche Freigabe verlangen?')+'</p>':a.slug==='memory-wall'?'<p>'+t('Where would you measure data movement in your own system?','Wo würdest du die Datenbewegung in deinem eigenen System messen?')+'</p>':''}
  ${comments.length?comments.filter(c=>!c.parent).map(c=>one(c)+comments.filter(r=>r.parent===c.id).map(r=>'<div class="reply">'+one(r)+'</div>').join('')).join(''):'<p class="empty-note">'+t('No published comments yet.','Noch keine veröffentlichten Kommentare.')+'</p>'}
  <form id="comment-form" data-action="${api}/comments"><input type="hidden" name="article" value="${a.slug}"><input type="hidden" name="lang" value="${lang}"><input type="hidden" name="parent" value="">
  <p class="replying" hidden><span></span> <button class="pill" type="button" data-cancel-reply>${t("Cancel reply","Antwort abbrechen")}</button></p>
  <label for="comment-name">${t("Display name","Anzeigename")}</label><input id="comment-name" name="name" required minlength="2" maxlength="60" autocomplete="nickname">
  <label for="comment-kind">${t("Contribution type (optional)","Beitragsart (freiwillig)")}</label><select name="kind" id="comment-kind"><option value="">${t("General","Allgemein")}</option>${Object.entries(kinds).map(([id,label])=>`<option value="${id}">${label}</option>`).join('')}</select>
  ${a.status!=='ready'?`<details class="panel"><summary>${t("Challenge this claim","Diese Aussage hinterfragen")}</summary>
  <label for="challenge-type">${t("Evidence contribution","Beitrag zu den Belegen")}</label><select name="challenge" id="challenge-type"><option value="">${t("None","Keine Auswahl")}</option>${Object.entries(challenges).map(([id,label])=>`<option value="${id}">${label}</option>`).join('')}</select>
  <label for="claim-passage">${t("Passage","Passage")}</label><select id="claim-passage" name="anchor"><option value="">${t("Choose a section","Abschnitt auswählen")}</option>${a.sections.map((section,i)=>`<option value="${i+1}:${sectionVersion(original.sections[i])}">${esc(section.heading)}</option>`).join('')}</select>
  <p>${t("For an evidence contribution, leave the general contribution type empty and choose a passage. The editor reviews it before it can appear here.","Wähle für einen Evidenzbeitrag eine Passage und lass die allgemeine Beitragsart leer. Die Redaktion prüft deinen Beitrag vor der Veröffentlichung.")}</p></details>`:''}
  <label for="comment-source">${t("Source link (HTTPS, optional except for Source)","Quellenlink (HTTPS, erforderlich für Quellenbeiträge)")}</label><input id="comment-source" name="sourceUrl" type="url" maxlength="400">
  <label for="comment-text">${t("Comment","Kommentar")}</label><textarea id="comment-text" name="text" required minlength="10" maxlength="2400" rows="4"></textarea>
  <div class="trap" aria-hidden="true"><label>${t("Leave blank","Freilassen")}<input name="website" tabindex="-1" autocomplete="off"></label></div>
  <button class="action" type="submit">${t("Submit for review","Zur Prüfung einreichen")}</button>${status}</form></section>`;
}
function diagram(a) {
  const {layout,title,parts,caption}=a.journalFigure??figures[a.slug]??defaultFigure;
  const listTag=layout==='flow'?'ol':'ul';
  const [_,tone]=detail(a);
  const items=parts.map(({label,detail})=>`<li><strong>${esc(label)}</strong><span>${esc(detail)}</span></li>`).join('');
  return `<figure class="technical technical-${layout}${layout==='flow'&&parts.length>3?' technical-vertical':''}" ${style(tone)} aria-labelledby="visual-${a.slug}">
    <figcaption id="visual-${a.slug}">${esc(title)}</figcaption>
    <${listTag} class="technical-parts">${items}</${listTag}>
    <p>${esc(caption)}</p>
  </figure>`;
}
export function story(a,comments,articles,{radarOnly=false,preview=false,translationPath=''}={}) {
  const refsBySection=a.sections.map((s,i)=>sectionSources(a,s,i));
  const refs=[...new Set(refsBySection.flat())];
  const claim=evidenceFor(a);
  const related=new Map((a.related??[]).map((slug,index)=>[slug,(a.related.length-index)*100]));
  const matching=articles.filter(x=>x.slug!==a.slug)
    .map(x=>[x,(related.get(x.slug)??0)+x.tags.filter(t=>a.tags.includes(t)).length])
    .filter(x=>x[1]).sort((left,right)=>right[1]-left[1]).slice(0,3);
  const reading=a.status!=='ready'&&!preview&&!radarOnly;
  const readingAttributes=reading?` data-reading-id="${esc(a.slug)}" data-title="${esc(a.title)}" data-author="POSTLOGIC Editorial" data-published="${esc(a.published.slice(0,10))}" data-updated="${esc(a.updated?.slice(0,10)??'')}" data-canonical="${origin+articlePath(a)}"`:'';
  return `<div class="inner standard reading"${readingAttributes}><article${a.journalVersions?` data-journal-version="${esc(a.hash)}"`: ''}><header class="reading-head"><a class="subtle-link" href="${radarOnly?'/radar':'/journal'}">${radarOnly?'Repo Radar':'The journal'}</a>${intro(detail(a)[0]+' / '+a.kind,a.title,a.summary)}
  <div class="reading-meta"><span>POSTLOGIC Editorial · ${a.minutes} min read</span><span>${a.status==='ready'?'Review preview · Updated '+formattedDate(a.updated):'Published '+formattedDate(a.published)+' · Updated '+formattedDate(a.updated)}${a.radar?' · Automated check '+formattedDate(a.checked):''}</span></div>
  ${translationPath?`<p><a href="${esc(translationPath)}" hreflang="de" lang="de" data-article-language>Deutsche Fassung</a></p>`:''}
  <p class="muted">${a.radar?'See the repository attribution for this analysis’s production and review record.':a.review==='independent-model'?'AI-assisted editorial text. An independent automated review checked this version against the recorded source evidence.':a.origin==='ai-generated'?'AI-generated editorial text. Original sources are cited below. No human review is recorded.':'The available production record does not establish how this article was written or reviewed.'}</p><p><a href="/report?page=${encodeURIComponent('/article/'+a.slug)}">Report an error or concern</a></p>
  <div class="pills">${radarOnly?'':tags(a)}${bookmark(a)}${a.radar?.repoId?followButton('repo:'+a.radar.repoId,a.radar.repository):a.tags.slice(0,2).map(key=>followButton('topic:'+key,topics[key].name)).join('')} <a class="ask" data-ask href="${radarOnly?'/radar#tracked':'/assistant?article='+a.slug}">${icon('spark')} Ask about this article</a></div></header>
  ${projectCredit(a)}${art(a,{cover:true,priority:true})}<div class="reading-grid"><aside class="article-sidebar">${a.sections.length>3?`<nav aria-label="On this page"><h2>On this page</h2><ol>${a.sections.map((s,i)=>'<li><a href="#section-'+(i+1)+'">'+esc(s.heading)+'</a></li>').join('')}</ol></nav>`:''}
  <section class="evidence"><h2>Evidence in this article</h2><p><a href="#sources">Sources and further reading</a></p><a class="subtle-link" href="${radarOnly?'/radar/methodology':'/about'}">How to read these labels</a>${[...new Set(a.sections.map(s=>s.level))].map(key=>label(evidenceLabel(a,key),'#b6a2ff')).join('')}</section></aside>
  <div class="prose">${a.sections.map((s,i)=>`<section id="section-${i+1}">${label(evidenceLabel(a,s.level),s.level==='scenario'?'#f7a276':'#b6a2ff')}<h2>${esc(s.heading)}</h2>${s.paragraphs.map(p=>'<p>'+esc(p)+'</p>').join('')}
  ${claim?.index===i?`<details class="panel evidence-lens" id="${esc(claim.id)}"><summary>Evidence Lens</summary><p>${esc(claim.claim)}</p>
    <dl>${[['Evidence type',claim.type],['Where to look',claim.location],['Scope',claim.scope],['Conditions',claim.conditions],
    ['Limitations',claim.limits],['Source',claim.reference.publisher],['Checked',claim.checked]].map(([label,value])=>`<dt>${label}</dt><dd>${esc(value)}</dd>`).join('')}</dl>
    <a href="${esc(claim.reference.url)}">Open the original source</a></details>`:''}
  ${reading?`<p><a class="subtle-link" href="/assistant?article=${a.slug}&amp;task=explain&amp;section=${i+1}">Explain this passage</a></p>`:''}
  ${a.video?.section===i+1&&/^[A-Za-z0-9_-]{11}$/.test(a.video.id)?`<aside class="panel" aria-label="Companion video">
    <p><a href="https://youtu.be/${a.video.id}">Watch on YouTube <span aria-hidden="true">·</span> ${esc(a.video.title)}</a></p>
    <p>${esc(a.video.disclosure)}</p>
  </aside>`:''}
  ${refsBySection[i].length?`<div class="inline-sources" aria-label="Sources for this section">${refsBySection[i].map(ref=>'<a href="#source-'+ref+'">['+(refs.indexOf(ref)+1)+'] '+esc(articleSource(a,ref).publisher)+'</a>').join('')}</div>`:''}</section>${i===1?diagram(a):''}`).join('')}
  ${!radarOnly&&a.slug==='agent-permissions'?interactive('permissions'):!radarOnly&&a.slug==='cost-per-resolved-case'?interactive('cost'):''}
  <section id="sources"><h2>Sources and further reading</h2><ol class="source-list">${refs.map(ref=>`<li id="source-${ref}"><a href="${articleSource(a,ref).url}">${esc(articleSource(a,ref).name)}</a><span>${esc(articleSource(a,ref).publisher+' · '+articleSource(a,ref).type+' · '+articleSource(a,ref).year)}</span></li>`).join('')}</ol></section>
  ${a.journalVersions?.length>1?`<section class="panel"><h2>Version history</h2><ol>${a.journalVersions.map(v=>`<li><time datetime="${esc(v.at)}">${esc(v.at.slice(0,10))}</time> · ${esc(v.note)}</li>`).join('')}</ol></section>`:''}
  ${projectCredit(a,true)}${reading?signalActiveLink(a):''}${reading?`<div class="pills"><a class="pill" href="/assistant?article=${a.slug}&amp;task=gaps">What evidence is missing?</a>
  ${matching[0]?`<a class="pill" href="/assistant?article=${a.slug}&amp;task=compare&amp;compare=${matching[0][0].slug}">Compare with ${esc(matching[0][0].title)}</a>`:''}</div>`:''}${reading?`<details class="share"><summary>Cite this article</summary>
  <label>Citation<textarea data-cite-text rows="3" readonly>${esc(a.title+' · POSTLOGIC Editorial · '+origin+articlePath(a))}</textarea></label>
  <button class="pill" data-cite type="button">Copy citation</button><span data-cite-status role="status"></span></details>
  <div class="pills" data-reading-position hidden><button type="button" class="pill">Save reading position</button><a data-resume hidden>Resume reading</a><span role="status"></span></div>
  <script type="module" src="/reading-client.mjs"></script>`:''}${sharing(a,preview)}<p><a href="/contribute?kind=campus">Share a project from your campus</a></p>${discussion(a,comments,radarOnly)}</div></div></article>
  <section class="related"><h2>Related stories</h2>${radarOnly?'':practiceLinks('article',a.slug)}<div class="collection">${matching.map(([x])=>card(x)).join('')}</div></section></div>`;
}
export const brief = () => `<div class="inner standard"><div class="page-narrow">${intro('The briefing','The Brief','A reading guide to the boundaries that shape the next computing stack.')}<p class="micro muted">Edition · ${dateLine}</p>${briefExcerpt()}</div>
<section class="radar" id="radar"><h2>Research Radar</h2><p class="muted">Papers, standards and official data selected for this edition. Original publication information is listed with each source.</p>${radarList()}</section></div>`;
export const personal = () => `<div class="inner standard page-narrow personal">${intro('Your reading','Make it yours',localLabel)}
<section><h2>Reading list</h2><ul data-saved-list></ul><p data-saved-empty class="muted">Save a story using its bookmark button.</p><p><a class="pill" href="/signal-check#signal-play">Signal Check progress</a></p></section>
<section data-collection-panel hidden><h2>Collections</h2><p>Collections are stored only in this browser. Export them to keep a copy.</p>
  <form class="daily-search"><label>Article<select name="article" required><option value="">Loading published articles…</option></select></label>
  <label>Collection<select name="collection"><option value="">New collection</option></select></label><label>New collection name<input name="collectionName" maxlength="60"></label>
  <button type="submit" class="action">Add article</button></form>
  <p role="status" class="muted"></p><div data-collection-list></div><div class="pills">
  <button type="button" class="pill" data-collection-export>Export collections</button>
  <label>Import collections<input type="file" accept=".json,application/json" data-collection-import></label></div>
  <script type="module" src="/reading-client.mjs"></script></section>
  ${interestsContent()}<section><h2>Follow topics</h2><p class="muted">${localLabel}</p><fieldset><legend>Select topics for your personal feed</legend><div class="pills">${Object.entries(topics).map(([id,t])=>'<label class="pill choice"><input type="checkbox" data-follow="'+id+'"> '+esc(t.name)+'</label>').join('')}</div></fieldset><h3>Your topic feed</h3><ul data-topic-feed></ul></section></div>`;
export const personalGerman=()=>`<div class="inner standard page-narrow personal">${intro('Deine Beiträge','Deine Leseliste','Vormerkungen bleiben in diesem Browser gespeichert.')}
<section><h2>Vorgemerkte Artikel</h2><ul data-saved-list></ul><p data-saved-empty class="muted">Über das Lesezeichen am Artikel kannst du Beiträge vormerken.</p></section>
<section data-collection-panel hidden><h2>Sammlungen</h2><p>Sammlungen bleiben in diesem Browser. Über den Export kannst du eine Kopie sichern.</p>
  <form class="daily-search"><label>Artikel<select name="article" required><option value="">Artikel werden geladen …</option></select></label>
  <label>Sammlung<select name="collection"><option value="">Neue Sammlung</option></select></label><label>Name der neuen Sammlung<input name="collectionName" maxlength="60"></label>
  <button type="submit" class="action">Artikel hinzufügen</button></form>
  <p role="status" class="muted"></p><div data-collection-list></div><div class="pills">
  <button type="button" class="pill" data-collection-export>Sammlungen exportieren</button>
  <label>Sammlungen importieren<input type="file" accept=".json,application/json" data-collection-import></label></div>
  <script type="module" src="/reading-client.mjs"></script></section>
  <p><a class="pill" href="/de/signal-check#signal-play">Signal-Check-Fortschritt</a></p>
  ${interestsContent('preview','de')}</div>`;
export const about = () => `<div class="inner standard page-narrow prose">${intro('Editorial method','Evidence first. Then what?','POSTLOGIC follows computing beyond familiar assumptions.')}
<p>We publish source-led reporting, explainers and interpretations about computing, software and industry. The map shows explicit editorial relationships. Each topic explains the reasoning and the source behind its connections.</p><h2>How to read our evidence labels</h2><dl><dt>Established finding</dt><dd>A documented result or practice within the cited source’s scope.</dd><dt>Early research</dt><dd>A prototype, experiment or emerging technique that needs further validation.</dd><dt>Interpretation</dt><dd>Our reasoning from the available evidence.</dd><dt>Scenario</dt><dd>A conditional possibility with assumptions that can be challenged.</dd></dl><h2>How articles are produced</h2><p>We prefer original papers, standards, technical documentation and publicly inspectable project sources. We identify which statements describe the source and which are our interpretation or a scenario. Article notices distinguish known AI-generated work from material with an incomplete production record.</p>
<h2>How Repo Radar publishes</h2><p>Repo Radar collects public GitHub data and reads bounded samples pinned to specific commits. A separate automated review compares central claims to source passages. Publication rules check the exact draft version, attribution, evidence links and unresolved findings before publishing automatically. This process can miss errors. It does not represent individual human approval.</p>
<h2>Responsibility and corrections</h2><p>Patrick Peter Haas is responsible for POSTLOGIC’s editorial content. Use the <a href="/report">content report form</a> or the contact in the <a href="/legal">legal notice</a> to flag a specific passage. We review the material and can correct or withdraw it. Repo Radar revisions return to review before they can replace a published version.</p></div>`;
export const aboutGerman=()=>`<div class="inner standard page-narrow prose">${intro('Redaktionelle Methode','Erst die Belege. Was folgt daraus?','POSTLOGIC untersucht, wie sich Rechnerarchitektur, Software und Industrie verändern.')}
<p>Wir veröffentlichen quellenbasierte Berichte, Erklärstücke und Einordnungen zu Computern, Software und Industrie. Die Wissenskarte zeigt Zusammenhänge, die wir redaktionell begründen. Auf den Themenseiten erläutern wir, warum wir diese Verbindungen ziehen und auf welche Quellen wir uns stützen.</p>
<h2>Was die Evidenzlabels bedeuten</h2><dl><dt>Etablierter Befund</dt><dd>Ein dokumentiertes Ergebnis oder Verfahren im Geltungsbereich der genannten Quelle.</dd><dt>Frühe Forschung</dt><dd>Ein Prototyp, ein Experiment oder ein neuer Ansatz, der weiter geprüft werden muss.</dd><dt>Einordnung</dt><dd>Unsere Schlussfolgerung aus den verfügbaren Belegen.</dd><dt>Szenario</dt><dd>Ein möglicher Verlauf unter Annahmen, die sich hinterfragen lassen.</dd></dl>
<h2>Wie die Beiträge entstehen</h2><p>Wir bevorzugen Originalarbeiten, Normen, technische Dokumentation und öffentlich einsehbare Projektquellen. Wir kennzeichnen, welche Aussagen die Quelle wiedergeben und welche unsere Einordnung oder ein Szenario sind. Hinweise am Beitrag unterscheiden als KI-generiert dokumentierte Texte von Material, für das die Entstehung nur lückenhaft dokumentiert ist.</p>
<h2>Wie Repo Radar veröffentlicht</h2><p>Repo Radar sammelt öffentliche GitHub-Daten und prüft ausgewählte Dateien an festgelegten Commits. Eine separate automatisierte Prüfung vergleicht zentrale Aussagen mit einschlägigen Quellpassagen. Vor der automatischen Veröffentlichung werden die exakte Entwurfsfassung, die Zuschreibung, die Quellenlinks und offene Prüfbefunde abgeglichen. Fehler sind möglich. Eine individuelle menschliche Freigabe ist damit nicht belegt.</p>
<h2>Verantwortung und Korrekturen</h2><p>Patrick Peter Haas ist für die redaktionellen Inhalte von POSTLOGIC verantwortlich. Über das <a href="/report" hreflang="en">englischsprachige Meldeformular</a> oder den Kontakt im <a href="/legal" hreflang="en">Impressum</a> kannst du uns auf eine konkrete Stelle hinweisen. Wir prüfen die Meldung und können Inhalte korrigieren oder zurückziehen. Bei Repo Radar durchlaufen Änderungen erneut die Prüfung, bevor sie eine veröffentlichte Fassung ersetzen.</p>
<p><a href="/about" lang="en" hreflang="en">Editorial method in English</a></p></div>`;
export const assistantPage = (a,configured,context=null,missing=false) => `<div class="inner standard page-narrow">${intro('Source-led assistant','Ask POSTLOGIC','Explore relationships and explainers in the POSTLOGIC library.')}<p><a class="subtle-link" href="/stack">Choose your stack</a></p>${missing?'<p role="status">That article context is unavailable. You can ask a general library question.</p>':''}${assistantForm(a,configured,false,context).replaceAll('assistant-question','page-question')}</div>`;
export const assistantPageGerman=(article,configured,context,missing)=>`<div class="inner standard page-narrow">
    ${intro('Fragen zu Quellen und Technik','Frag POSTLOGIC','Frage zu den veröffentlichten deutschen Artikeln von POSTLOGIC.')}
    ${missing?'<p role="status">Die angefragte Passage ist auf Deutsch derzeit nicht verfügbar. Du kannst eine allgemeine Frage stellen.</p>':''}
    ${assistantFormGerman(article,configured,context,'page-question')}</div>`;
export function moderation(queue) {
  return `<div class="inner standard page-narrow">${intro('Moderation','Discussion queue','Review comments and reports before changing visibility.')}<p><a href="/moderation/notices">Content notices</a> · <a href="/moderation/signal-check">Signal Check review index</a></p>
  ${queue.length?queue.map(c=>`<article class="panel"><h2>${esc(c.name)}</h2><p><a href="/article/${c.article}">${esc(c.article)}</a> · ${esc(c.status)} · ${c.reports} reports</p>${c.kind?`<p>${commentTypes[c.kind]}${c.source_url?' · '+esc(c.source_url):''}</p>`:''}<p class="comment-text">${esc(c.text)}</p>${c.category?`<p>${esc(challengeTypes[c.category])} · Section ${c.section} · Revision <code>${esc(c.version.slice(0,12))}</code></p>${c.last_reason?`<p>Last decision reason · ${esc(c.last_reason)}</p>`:''}`:''}
  <form data-action="/moderation"><input type="hidden" name="id" value="${c.id}"><label for="state-${c.id}">Status</label><select name="status" id="state-${c.id}"><option value="approved" ${c.status==='approved'?'selected':''}>Approved</option><option value="pending" ${c.status==='pending'?'selected':''}>Pending</option><option value="hidden" ${c.status==='hidden'?'selected':''}>Hidden</option></select>${c.category?`<label for="reason-${c.id}">Internal decision reason</label><textarea id="reason-${c.id}" name="reason" minlength="5" maxlength="600" required></textarea>`:''}<button class="action">Update status</button>${status}</form></article>`).join(''):'<p>The queue is empty.</p>'}</div>`;
}
