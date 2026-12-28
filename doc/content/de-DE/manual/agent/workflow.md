---
title: Kontinuierliche Entwicklung und Zusammenarbeit
metaDescription: "So bleibt eine NocoBase-Anwendung über viele Iterationen mit Coding-Agenten zuverlässig: erst als HTML-Prototyp entwerfen, im Browser verifizieren, Projektregeln festhalten und modellübergreifende Reviews durchführen."
---

Die erste Funktion ist erst der Anfang. Produktive Geschäftssoftware durchläuft laufend Regeländerungen, Übergaben und langfristige Pflege. Mit diesem Arbeitsablauf reduzieren Sie Nacharbeit, erkennen fachliche Fehler und Berechtigungslücken frühzeitig und halten die Zusammenarbeit über viele Sitzungen hinweg verlässlich.

<span id="align-on-scope-and-prototype-in-html"></span>
## Umfang abstimmen und als HTML-Prototyp entwerfen

Vermeiden Sie es, ein ganzes System in einen einzigen Prompt zu packen. Teilen Sie die Arbeit nach Fachmodulen auf und setzen Sie jeweils einen klar abgegrenzten Umfang um:

1. **Zuerst Geschäftsregeln abstimmen**: Besprechen Sie Rollen, Daten, Abläufe und Berechtigungen mit Ihrem Coding-Agenten. Bei größeren Projekten können Sie getroffene Entscheidungen optional in einer Entwurfsnotiz (etwa `docs/design.md`) festhalten und aus `AGENTS.md` darauf verweisen – das ist eine hilfreiche Konvention, aber keine Pflicht.
2. **Vor dem Programmieren einen HTML-Prototyp erstellen (dringend empfohlen)**: Seitenlayouts, Spaltendichte und Formularinteraktionen lassen sich allein im Text schwer beurteilen. Lassen Sie Ihren Coding-Agenten zuerst einen **interaktiven HTML-Prototyp in einer einzelnen Datei** erstellen, den Sie direkt im Browser öffnen und durchklicken können. Feilen Sie an der Oberfläche, bis sie stimmig ist, und starten Sie erst danach die eigentliche Frontend- und Backend-Umsetzung.
3. **Vor größeren Änderungen den Plan prüfen**: Bitten Sie den Agenten vor jeder neuen Funktion oder größeren Umstellung darum, geplante Änderungen, offene Entscheidungen und das Prüfverfahren vorab zu skizzieren.

## Im Browser prüfen und konkretes Feedback geben

Bestandene automatisierte Tests garantieren noch nicht, dass Geschäftsregeln und Berechtigungen stimmen. Prüfen Sie Ergebnisse immer direkt in der laufenden Anwendung:

- **Mit echten fachlichen Rollen testen**: Prüfen Sie nicht nur als Systemadministrator. Melden Sie sich mit regulären Benutzerrollen an, um ausgeblendete Menüs, zeilenbezogene Datentrennung und gesperrte sensible Aktionen zu kontrollieren.
- **Probleme mit klaren Fakten melden**: Nennen Sie vier Angaben – **welches Konto, welche Schritte, tatsächliches Ergebnis und erwartetes Ergebnis** – statt vagem Feedback.
- **Nach jedem Meilenstein committen**: Kleine Git-Commits halten Änderungen übersichtlich für Reviews und erleichtern das Zurücksetzen.

## Regeln festhalten und sauber an neue Sitzungen übergeben

Starten Sie nach Abschluss einer Aufgabe eine frische Coding-Agent-Sitzung, statt einen einzelnen langen Verlauf mit Altlasten zu überfrachten:

- **Wiederkehrende Konventionen sichern**: Legen Sie projektweite Regeln (wie Nummernkreise, Rundungsregeln oder Rabattgrenzen) unter `.agents/rules/` ab und verzeichnen Sie sie in `AGENTS.md`. Jede neue Sitzung, jede Entwicklerin, jeder Entwickler und jedes Modell berücksichtigt sie dann automatisch.
- **Sauber übergeben**: Bitten Sie den Agenten in einer neuen Sitzung, zuerst `AGENTS.md`, vorhandene Entwurfsnotizen und die jüngsten Commits zu lesen und den aktuellen Stand zusammenzufassen, bevor er die nächste Aufgabe übernimmt.

## Code mit einem zweiten Modell prüfen

Ein einzelnes Modell übersieht leicht eigene blinde Flecken. Öffnen Sie vor dem Mergen oder Veröffentlichen wichtiger Änderungen eine schreibgeschützte Review-Sitzung mit einem Modell eines anderen Anbieters:

```prompt
Prüfe die aktuellen, noch nicht committeten Änderungen gegen AGENTS.md. Kontrolliere Berechtigungsgrenzen, Datenintegrität und mögliche Fehler. Liste die Befunde nach Schweregrad sortiert auf, ohne Code zu ändern.
```

Beheben Sie die relevanten Befunde, führen Sie die Tests erneut aus und überprüfen Sie die betroffenen Abläufe noch einmal im Browser.

## Nächste Schritte

- Wiederverwendung integrierter Funktionen prüfen und Standardseiten lokal anpassen: [Integrierte Funktionen wiederverwenden und anpassen](built-in-capabilities.md)
- Fertige Prompts nach Entwicklungs- und Betriebsphase kopieren: [Häufige Prompts](prompts.md)
