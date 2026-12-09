export const learnSections={
  '/evidence':['Behauptungen und Belege','Was Originalquellen zeigen und wo ihre Aussagekraft endet.'],
  '/weekend':['Kleine Experimente fürs Wochenende','Zwei lokal ausführbare Beispiele mit überprüfbarem Ergebnis.'],
  '/try':['POSTLOGIC Lab','Kontext, Zuverlässigkeit, Warteschlangen, Optik und Speicher im Modell erkunden.'],
  '/stack':['Technische Ansätze vergleichen','Geeignete Ansätze aus der dokumentierten Bibliothek vergleichen.'],
  '/claims':['Aussagen auf dem Prüfstand','Öffentliche Aussagen, ihre Belege und offene Fragen verfolgen.'],
  '/forecasts':['Prognosen im Überblick','Datierte Vorhersagen anhand offengelegter Kriterien bewerten.'],
  '/connection':['Überraschende Verbindungen','Eine technische Frage aus mehreren Perspektiven betrachten.'],
};
export const evidenceCopy=[];
export const guideCopy=[];
export const labCopy={
 'context-budget':['Kontextbudget','Wie viel Platz bleibt für die Antwort?',['Kontextfenster, geschätzte Token','Anweisungen','Dokumente','Gesprächsverlauf','Werkzeugdefinitionen und -ergebnisse','Reserve für die Antwort'],'Ziehe Anweisungen, Dokumente, Verlauf, Werkzeuge und Antwortreserve vom geschätzten Fenster ab. Ein negativer Rest zeigt einen geschätzten Überlauf. Tokenisierung, Format und Anbieterregeln beeinflussen die tatsächliche Belegung.'],
 'agent-reliability':['Zuverlässigkeit von Agenten','Wie wahrscheinlich gelingt der gesamte Ablauf, wenn jeder Schritt gelingen muss?',['Gleichartige Schritte','Erfolgswahrscheinlichkeit pro Schritt (%)'],'Bei unabhängigen Ergebnissen werden die Einzelwahrscheinlichkeiten multipliziert. Teilen Schritte Fehlerquellen, gelten andere Bedingungen. Miss dann bedingte Wahrscheinlichkeiten.'],
 'local-ai-queue':['Warteschlange für lokale KI','Wie verändert sich die Wartezeit, wenn die Nachfrage an die Kapazitätsgrenze stößt?',['Mittlere Ankünfte pro Minute','Mittlere Sekunden je Auftrag','Gleichartige parallele Verarbeitungseinheiten'],'Das M/M/c-Modell nimmt Poisson-Ankünfte, unabhängige exponentialverteilte Bearbeitungszeiten und eine gemeinsame Warteschlange an. Erlang C liefert die Wartewahrscheinlichkeit. An der Kapazitätsgrenze gibt es keinen stationären Mittelwert. Lastspitzen und gemeinsame Speichergrenzen können zu anderen Wartezeiten führen.'],
 'optical-computing':['Photonisches Rechnen','Wie viel hilft ein schnellerer Kern, wenn die Umwandlung Zeit kostet?',['Datentransfer, Wandlung und restliche Arbeit (ms)','Ursprüngliche Kernzeit (ms)','Beschleunigung des Kerns (×)'],'Die neue Dauer ist der unveränderte Aufwand plus die verkürzte Kernzeit. Das Verhältnis zur alten Dauer ergibt die Beschleunigung der ganzen Aufgabe. Das serielle Modell sagt nichts über Energie, Genauigkeit oder Pipeline-Durchsatz aus.'],
 'memory-movement':['Datenbewegung im Speicher','Welcher Teil der vereinfachten Gesamtdauer entfällt auf das Bewegen der Daten?',['Bewegte Datenmenge (dezimal, GB)','Effektive Bandbreite (dezimal, GB/s)','Rechenzeit (ms)'],'Datenmenge geteilt durch Bandbreite ergibt die idealisierte Transferzeit. Der serielle Ablauf addiert Rechen- und Transferzeit. Bei perfekter Überlappung ist die längere der beiden Zeiten die Untergrenze dieses Modells.'],
};
export const connectionCopy=[['Freigabe und Nachweis','Beispiel','In einem Entwurf und einem freigegebenen Datensatz stehen unterschiedliche Entscheidungen.']];
export const comparisonCopy=[];
export const pathCopy={'fixture-reading':['Beispiele lesen','Drei Übungen für die Vorschau.','Keine Vorkenntnisse nötig.',['Grenze der Messung','Freigabeschritt','Vergleichbarer Ausgangspunkt']]};
