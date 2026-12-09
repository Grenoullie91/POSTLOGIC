const translations={
  'memory-wall':['Eine kleine Speicherübung','Bewegte Datensätze in einer fiktiven Aufgabe nachvollziehen.',[
    ['Eine fiktive Warteschlange','Eine Studierendengruppe programmiert einen Leser für eine Testliste. Das Beispiel zeigt, wie man Reihenfolge und Arbeitsaufwand dokumentiert. Es enthält keine Messwerte.'],
    ['Das gleiche Ergebnis vergleichen','Zwei Fassungen liefern dieselben Datensätze. Die Gruppe beschreibt Eingabe, gelesene Bytes und Start und Ende der Messung.'],
    ['Die Grenze festhalten','Wenn ein zweiter Lauf vorher geladene Daten nutzt, dokumentiere ihn getrennt vom ersten Lauf. Eine dritte Person soll die Bedingungen erkennen können.'],
  ]],
  'agent-permissions':['Wann braucht es eine Freigabe?','Ein Vorschlag durchläuft ein fiktives Redaktionswerkzeug.',[
    ['Eine fiktive Redaktion','Ein Werkzeug entwirft eine Notiz und schlägt eine Statusänderung vor. Bevor der Server den gespeicherten Zustand ändert, prüft er die Berechtigung.'],
    ['Die Anfrage im Kontext lesen','Ein Vorschlag und eine abgeschlossene Handlung sind zwei Ereignisse. Eine bestätigte Prüfung und eine sichtbare Veröffentlichung brauchen getrennte Hinweise.'],
    ['Eine Änderung nachverfolgen','Die Freigabe kann sich auf genau die geprüfte Fassung beziehen. Eine Änderung braucht eine eigene Prüfung oder eine klar definierte Regel für rein formale Anpassungen.'],
  ]],
  'europe-workflow':['Was hat der Pilot gemessen?','Die plausible Verbesserung vom beobachteten Ergebnis unterscheiden.',[
    ['Ein fiktives Seminarprojekt','Eine Gruppe vergleicht eine Anmeldung auf Papier mit einem lokalen Formular. Sie kann Abschluss und Nachbearbeitung vergleichen, ohne echte Datensätze offenzulegen.'],
    ['Die Begriffe stabil halten','Lege vor dem Versuch fest, wann die Anmeldung vollständig ist. Ein gespeicherter Datensatz sagt weniger als eine bearbeitete Anfrage.'],
    ['Die Grenzen beschreiben','Die Übung zeigt einen Messplan. Sie beantwortet nicht, ob die Zielgruppe das Formular im Alltag bevorzugt.'],
  ]],
};
const figure={layout:'flow',title:'Von der Frage zur Beobachtung',caption:'Schematische Illustration zur lokalen Vorschau.',
  parts:[{label:'Frage',detail:'Den Fall festlegen.'},{label:'Beobachtung',detail:'Das Ergebnis festhalten.'},{label:'Grenzen',detail:'Offene Fragen beschreiben.'}]};

export function demoTranslation(article){
  if(article?.origin!=='synthetic-example')return null;
  const item=translations[article.slug];
  if(!item||item[2].length!==article.sections.length)return null;
  const [title,summary,blocks]=item;
  return {...article,title,summary,locale:'de',journalFigure:figure,heroAlt:'',
    sections:article.sections.map((section,i)=>({...section,heading:blocks[i][0],paragraphs:[blocks[i][1]]}))};
}
