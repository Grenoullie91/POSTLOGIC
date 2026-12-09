import {beats,edges,topics} from './catalog.mjs';

const copy={
  computing:['Jenseits von Silizium','Wo alternative Rechentechniken in Systeme passen, die weiterhin auf Silizium beruhen.'],
  magnonics:['Magnonik','Rechnen mit kollektiven Wellen in magnetischen Materialien.'],
  photonics:['Photonik','Licht zur Übertragung von Daten oder für ausgewählte Rechenoperationen nutzen.'],
  cmos:['CMOS','Die Transistortechnik, auf der die meisten heutigen digitalen Chips beruhen.'],
  neuromorphic:['Neuromorphe Systeme','Ereignisgesteuerte Hardware, die Speicherzustand und Berechnung verbindet.'],
  analog:['Rechnen im Speicher','Ausgewählte Operationen in oder nahe dem Speicher ausführen, der ihre Operanden enthält.'],
  memory:['Speicher','Wo Daten liegen, wie schnell sie sich bewegen lassen und was ihre Übertragung kostet.'],
  energy:['Energie','Strom, Wärme und Netzkapazität als Grenzen für den Betrieb von Rechnern.'],
  supply:['Chip-Lieferketten','Das Netz von Unternehmen für Anlagen, Materialien, Chipentwurf und Fertigung.'],
  lithography:['Lithografie','Optische Strukturübertragung und die Regelungstechnik, die sie reproduzierbar macht.'],
  chiplets:['Chiplets','Separate Siliziumchips, die in einem Gehäuse miteinander verbunden sind.'],
  europe:['Europäische Industrie','Industrielle Kompetenzen, Abhängigkeiten und Hürden beim Einsatz neuer Technik in Europa.'],
  agents:['KI-Agenten','Modellgesteuerte Abläufe, die mit ausdrücklich erteilten Berechtigungen auf Werkzeuge zugreifen.'],
  tools:['Werkzeugaufrufe','Strukturierte Aufrufe, die Zustände auslesen oder eine abgegrenzte Aktion ausführen.'],
  local:['Lokale Modelle','Inferenz auf einem Gerät oder privaten Server unter Kontrolle des Betreibers.'],
  software:['Software und Evaluation','Schnittstellen, Verträge und Tests, mit denen Menschen und Agenten Software verlässlich einsetzen.'],
};
export const germanTopics=Object.fromEntries(Object.entries(topics).map(([id,t])=>{
  const [name,description]=copy[id];
  return [id,{...t,name,description}];
}));
const beatNames={silicon:'Jenseits von Silizium',agents:'Agentensysteme',software:'Software im Wandel',power:'Chips und Energie',europe:'Europa und Chancen'};
export const germanBeats=Object.fromEntries(Object.entries(beats).map(([id,[,color]])=>[id,[beatNames[id],color]]));
const notes={
  'computing:photonics':'Optische Rechenkerne können ausgewählte mathematische Operationen in einem größeren digitalen System beschleunigen.',
  'computing:magnonics':'Spinwellen sind eine experimentell untersuchte Alternative für bestimmte Rechenaufgaben jenseits der üblichen Transistorlogik.',
  'computing:neuromorphic':'Ereignisgesteuerte Prozessoren erproben ein alternatives Ausführungsmodell.',
  'computing:cmos':'Experimentelle Beschleuniger lassen sich mit herkömmlichen digitalen Steuerungen kombinieren.',
  'computing:analog':'Analoge Speichermatrizen können ausgewählte Operationen dort ausführen, wo die Gewichte gespeichert sind.',
  'analog:memory':'Architekturen für Rechnen im Speicher bringen das Rechenwerk näher an die Modellgewichte.',
  'computing:memory':'Die verstrichene Zeit hängt neben den Rechenoperationen vom Datentransfer ab.',
  'memory:energy':'Speicherzugriffe tragen zum Energiebedarf des Gesamtsystems bei.',
  'memory:chiplets':'Die Gehäuseintegration verbindet einzelne Chips und bestimmt mit, welche Speicherhierarchie erreichbar ist.',
  'cmos:chiplets':'In einem Gehäuse lassen sich Chips kombinieren, die mit unterschiedlichen Verfahren hergestellt wurden.',
  'lithography:cmos':'Bei der Herstellung von Transistorschaltungen werden Strukturen Schicht für Schicht übertragen.',
  'lithography:supply':'Scanneroptik, Lichtquellen und Prozessregelung hängen von spezialisierten Zulieferern ab.',
  'supply:europe':'Europäische Anlagenbauer und Optikpartner sind Teil einer globalen Lieferkette.',
  'supply:chiplets':'Chip-zu-Chip-Standards definieren eine anbieterübergreifende Schnittstelle. Gehäuseintegration und Qualifizierung bleiben erforderlich.',
  'europe:energy':'Regionaler Strombedarf und lokale Netzkapazität beeinflussen, wo Technik eingesetzt werden kann.',
  'agents:tools':'Ein Agent ruft Werkzeuge über eine Schnittstelle mit definierten Berechtigungen und Eingaben auf.',
  'agents:local':'Lokale Inferenz ist eine Betriebsentscheidung für einen Agenten. Seine Berechtigungen werden getrennt festgelegt.',
  'agents:software':'Tests des gesamten Ablaufs messen, ob ein Arbeitsprozess den verlangten Zustand erreicht.',
  'tools:software':'Dieselben strukturierten Operationen lassen sich über eine Anwendungsschnittstelle und eine Oberfläche für Menschen bereitstellen.',
  'local:energy':'Gerätespeicher, dauerhaft verfügbare Leistung und Wärmegrenzen bestimmen die praktische lokale Inferenzleistung.',
  'photonics:analog':'Beide Ansätze nutzen physikalische Effekte für ausgewählte Operationen und müssen Übergänge zur Ein- und Ausgabe berücksichtigen.',
  'neuromorphic:magnonics':'Beide Gebiete untersuchen Alternativen zu gleichmäßig getakteter Berechnung.',
};
export const germanEdges=edges.map(edge=>({...edge,note:notes[edge.from+':'+edge.to]}));
export const edgeLabels={'related to':'verbunden mit','constrained by':'begrenzt durch',enables:'ermöglicht'};
