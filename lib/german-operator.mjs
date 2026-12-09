const info=(title,text,link)=>`<section class="inner standard page-narrow"><h1>${title}</h1><p>${text}</p><p><a href="${link}">POSTLOGIC</a></p></section>`;
export const germanLegal=()=>info('Lokale Vorschau','Diese Entwicklungsumgebung enthält keine Betreiberangaben aus der Produktion.','https://postlogic.online/de/legal');
export const germanPrivacy=()=>info('Lokale Daten','Die lokale Anwendung speichert Testeinreichungen in SQLite und Leseeinstellungen im Browser.','https://postlogic.online/de/privacy');
