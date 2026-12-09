# POSTLOGIC

**Evidence first. Then what?**

POSTLOGIC ist eine unabhängige Publikation und ein Softwareprojekt über KI, Software und Rechnersysteme. Artikel und Werkzeuge zeigen, welche Quellen eine Aussage tragen, unter welchen Bedingungen sie gilt und was sich nachvollziehen lässt.

Die [englische README](README.md) ist der zentrale Einstieg. Diese Fassung enthält synthetische Beispiele. Journal, Wissenskarte, Suche und Einreichungsformular lassen sich lokal ohne Konto oder API-Schlüssel ausprobieren. Die [gehostete Ausgabe](https://postlogic.online/de/) enthält die redaktionell gepflegte Bibliothek.

```bash
git clone https://github.com/Grenoullie91/POSTLOGIC.git
cd POSTLOGIC
npm ci
npm run build
npm start
```

Benötigt wird Node.js 22 ab Version 22.13. Die Vorschau läuft auf `http://127.0.0.1:4173`. Mehr steht in der [Entwicklungsanleitung](docs/development.md), der [Methodik](docs/methodology.md) und den [Hinweisen zur Mitarbeit](CONTRIBUTING.md). Vorschläge für einen Gastbeitrag oder ein Campusprojekt sind über das [deutsche Einreichungsformular](https://postlogic.online/de/contribute) willkommen.

Quellcode und technische Dokumentation stehen unter der [MIT-Lizenz](LICENSE). Für Marke, Logo und redaktionelles Material gelten die [gesonderten Rechtehinweise](NOTICE.md).
