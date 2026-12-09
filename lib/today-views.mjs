import {perspectives,readingDepths,readingMinutes} from '../public/today-model.mjs';
import {esc,intro} from './views.mjs';
import {developmentSection} from './development-views.mjs';

export const followButton=(identity,name)=>`<button type="button" class="pill follow-control" data-interest="${esc(identity)}" data-interest-name="${esc(name)}" aria-pressed="false" hidden>Follow</button>`;
const deCopy={
  "Daily briefing": "Tagesbriefing",
  "Your reading briefing": "Dein Lesebriefing",
  "A short reading list drawn from available articles, project releases and background reading.": "Eine kurze Auswahl aus Artikeln, Projektveröffentlichungen und Hintergrundtexten.",
  "Five questions. Sharpen your judgment.": "Fünf Fragen. Schärfe dein Urteilsvermögen.",
  "Play Daily Signal": "Tagesquiz starten",
  "What changed?": "Was hat sich geändert?",
  "Since your last visit": "Seit deinem letzten Besuch",
  "Your interests": "Deine Interessen",
  "Saved on this device.": "Auf diesem Gerät gespeichert.",
  "Today’s reading": "Heute lesen",
  "Visit history is off. You can enable it on this device.": "Der Besuchsverlauf ist aus. Du kannst ihn auf diesem Gerät aktivieren.",
  "Enable visit history": "Besuchsverlauf einschalten",
  "When enabled, POSTLOGIC remembers your visit and seen events in this browser.": "Wenn du die Funktion einschaltest, behält dieser Browser deinen Besuch und bereits gesehene Meldungen im Blick.",
  "Mark all as seen": "Alles als gesehen markieren",
  "Show change history": "Änderungsverlauf zeigen",
  "Check for updates": "Nach Änderungen suchen",
  "Load earlier changes": "Frühere Änderungen laden",
  "Reading perspective": "Leseperspektive",
  "Depth": "Detailtiefe",
  "Reading time": "Lesezeit",
  "Find topics and projects": "Themen und Projekte suchen",
  "Photonic computing, Datasette…": "Photonisches Rechnen, Datasette …",
  "Find interests": "Interessen suchen",
  "Manage local settings": "Lokale Einstellungen verwalten",
  "Export briefing preferences": "Briefing-Einstellungen exportieren",
  "Import briefing preferences": "Briefing-Einstellungen importieren",
  "Reset briefing settings": "Briefing-Einstellungen zurücksetzen",
  "Open your briefing": "Dein Briefing öffnen",
  "Turn on JavaScript to manage interests on this device.": "JavaScript wird benötigt, um Interessen auf diesem Gerät zu verwalten.",
  "Why it matters": "Warum das wichtig ist",
  "Next step": "Nächster Schritt",
  "min estimate": "Min. geschätzt",
  "Why this is here.": "Warum du das siehst.",
  "Sources": "Quellen",
  "Mark as read": "Als gelesen markieren",
  "Edition": "Ausgabe",
  "Last available edition": "Letzte verfügbare Ausgabe",
  "No briefing edition available yet.": "Noch keine Briefing-Ausgabe verfügbar.",
  "Browse the library while the next edition is prepared.": "Entdecke das Archiv, bis die nächste Ausgabe bereitsteht.",
  "Source date": "Datum der Quelle",
  "What this covers": "Darum geht es",
  "What happened?": "Was ist passiert?",
  "General":"Allgemein","I build software":"Ich entwickle Software","I run a business":"Ich leite ein Unternehmen","I follow research":"Ich folge der Forschung","I want to understand":"Ich möchte es verstehen",
  "Any depth":"Beliebig","Short explanations":"Kurze Erklärungen","In-depth analysis":"Vertiefte Analyse",
  "Any length": "Beliebig",
  "minutes": "Minuten",
  "New": "Neu",
  "Release": "Version",
  "Update": "Aktualisierung",
  "Correction": "Korrektur",
  "From the archive": "Aus dem Archiv",
  "Background": "Hintergrund"
};
const translator=lang=>text=>lang==='de'?deCopy[text]??text:text;
const labels={new:'New',release:'Release',update:'Update',correction:'Correction',archive:'From the archive',background:'Background'};
export function briefCards(selection,lang='en'){
  const t=translator(lang);
  return selection.map(i=>`<article class="panel daily-card"><p class="micro daily-kind">${esc(t(labels[i.type]))} · ${i.dateLabel?esc(i.dateLabel)+' ':''}<time datetime="${esc(i.at)}">${esc(i.at.slice(0,10))}</time></p>
  <h3><a href="${esc(i.href)}" data-open-item="${esc(i.id)}">${esc(i.title)}</a></h3>
  <dl><dt>${t(i.type==='background'?'What this covers':'What happened?')}</dt><dd>${esc(i.what)}</dd><dt>${t("Why it matters")}</dt><dd>${esc(i.why)}</dd><dt>${t("Next step")}</dt><dd>${esc(i.next)}</dd></dl>
  <p class="daily-reason muted">${i.minutes} ${t("min estimate")} · ${t("Why this is here.")} <span>${esc(t(i.reason))}</span></p><details class="daily-sources"><summary>${t("Sources")}</summary><ul>${i.refs.map(s=>`<li><a href="${esc(s.url)}">${esc(s.name)}</a>${s.sourceDate?' · '+t('Source date')+': '+esc(s.sourceDate):''}</li>`).join('')}</ul></details>
  <button class="pill" type="button" data-done-item="${esc(i.id)}" hidden>${t("Mark as read")}</button></article>`).join('');
}
const choose=(t,extra='')=>`<label class="daily-perspective">${t("Reading perspective")}<select data-perspective ${extra}>${Object.entries(perspectives).map(([id,title])=>`<option value="${id}">${esc(t(title))}</option>`).join('')}</select></label>
  <label class="daily-perspective">${t("Depth")}<select data-reading-depth>${Object.entries(readingDepths).map(([id,title])=>`<option value="${id}">${esc(t(title))}</option>`).join('')}</select></label>
  <label class="daily-perspective">${t("Reading time")}<select data-reading-minutes>${readingMinutes.map(min=>`<option value="${min}">${min?min+' '+t('minutes'):t('Any length')}</option>`).join('')}</select></label>`;

export function todayPage(edition,selection,scope,currentDay,articles=[],filters={},lang='en'){
  const t=translator(lang),base=lang==='de'?'/de':'';
  const area=base+(scope==='radar'?'/radar':'');
  return `<div class="inner standard" data-daily-root="${scope}">
    ${intro(t('Daily briefing'),t('Your reading briefing'),t('A short reading list drawn from available articles, project releases and background reading.'))}
    ${scope==='preview'?`<aside class="signal-invite panel"><div><h2>Signal Check</h2><p>${t("Five questions. Sharpen your judgment.")}</p></div><a class="action" href="${base}/signal-check">${t("Play Daily Signal")}</a></aside>`:''}
    <nav class="pills daily-nav" aria-label="${t("Daily briefing")}">${scope==='preview'?`<a class="pill" href="#developments">${t("What changed?")}</a>`:''}<a class="pill" href="#updates">${t("Since your last visit")}</a><a class="pill" href="${area}/${scope==='radar'?'interests':'personal'}">${t("Your interests")}</a></nav>
    <div class="daily-controls" data-daily-controls hidden>${choose(t)}<p class="muted" data-local-note>${t("Saved on this device.")}</p></div>
    <section class="research-section" aria-labelledby="daily-selection"><div class="section-head"><h2 id="daily-selection">${t("Today’s reading")}</h2><p class="muted" data-daily-date>${edition?`${t(edition.day===currentDay?'Edition':'Last available edition')} <time datetime="${edition.day}">${edition.day}</time> · Europe/Berlin`:t('No briefing edition available yet.')}</p></div>
    <p class="muted" data-daily-feedback role="status"></p><div class="daily-grid" data-daily-cards>${selection.length?briefCards(selection,lang):'<p>'+t('Browse the library while the next edition is prepared.')+'</p>'}</div></section>
    <section class="research-section" id="updates" aria-labelledby="changes-heading"><h2 id="changes-heading">${t("Since your last visit")}</h2>
      <p class="muted" data-updates-summary role="status" tabindex="-1">${t("Visit history is off. You can enable it on this device.")}</p>
      <button class="pill" type="button" data-visit-toggle hidden>${t("Enable visit history")}</button>
      <p class="muted" data-visit-note>${t("When enabled, POSTLOGIC remembers your visit and seen events in this browser.")}</p>
      <div class="pills" data-update-actions hidden><button class="pill" type="button" data-read-all>${t("Mark all as seen")}</button>
      <button class="pill" type="button" data-history aria-pressed="false">${t("Show change history")}</button><button class="pill" type="button" data-refresh-today>${t("Check for updates")}</button></div>
      <div data-update-list></div><button class="pill" type="button" data-load-history hidden>${t("Load earlier changes")}</button>
    </section>${scope==='preview'?developmentSection(articles,filters,lang):''}</div>`;
}

export function interestsContent(scope='preview',lang='en'){
  const t=translator(lang),radar=scope==='radar',root=(lang==='de'?'/de':'')+(radar?'/radar':'');
  return `<section class="research-section" id="interests" data-interests="${esc(scope)}"><h2>${t("Your interests")}</h2>
    <p class="muted" data-local-note>${t("Saved on this device.")}</p><div data-interest-controls hidden>
      ${choose(t)}<ul class="brief-list" data-interest-list></ul>
      <form class="daily-search" data-interest-search><label>${t("Find topics and projects")}<input type="search" maxlength="80" name="q" placeholder="${t("Photonic computing, Datasette…")}"></label><button class="action" type="submit">${t("Find interests")}</button></form>
      <div data-interest-results></div><p data-interest-status role="status" class="muted"></p>
      <details class="panel daily-settings"><summary>${t("Manage local settings")}</summary><div class="pills">
        <button class="pill" type="button" data-visit-toggle>${t("Enable visit history")}</button>
        <button class="pill" type="button" data-export-interests>${t("Export briefing preferences")}</button>
        <label>${t("Import briefing preferences")}<input data-import-interests type="file" accept=".json,application/json"></label>
        <button class="pill" type="button" data-reset-interests>${t("Reset briefing settings")}</button></div></details>
      <p><a href="${root}/today">${t("Open your briefing")}</a></p></div>
    <noscript><p>${t("Turn on JavaScript to manage interests on this device.")}</p></noscript></section>`;
}
