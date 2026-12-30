---
title: Datenquellen im Überblick
description: Erfahren Sie, welche Datenquellen NocoReach verbinden kann, was sie kosten und welche Grenzen gelten, und prüfen Sie die Synchronisierung unter Datenzustand.
---

Die Analyse von NocoReach beruht auf den Daten, die Sie verbinden. Datenquellen werden je Projekt verbunden, und synchronisierte Daten werden in Ihrer eigenen Datenbank gespeichert; je länger das System läuft, desto mehr Verlauf steht zum Vergleich bereit. Das Menü einer nicht verbundenen Datenquelle wird nicht angezeigt.

![Die Seite Datenquellen mit verbundenen und verfügbaren Datenquellen nach Kategorie](https://static-docs.nocobase.com/v3/apps/reach/en/connections.webp)

## Datenquellen auf einen Blick

| Datenquelle | Was sie liefert | Was sie benötigt |
| --- | --- | --- |
| [Google (GA4, Search Console)](google.md) | Traffic, Ereignisse und Suchleistung | Autorisierung durch ein Google-Konto |
| [Website-Inhalte](other-sources.md#website-content) | Seitenliste und Website-Audit | Die Adresse Ihrer Website |
| [DataForSEO](dataforseo.md) | Keywords, Wettbewerber, KI-Suche und Backlinks sowie Reddit, YouTube und Google Trends | Ein API-Konto, Abrechnung nach Verbrauch |
| [GitHub-Repository](other-sources.md#github-and-packages) | Sterne, Issues, Releases, Traffic und Discussions | Die Adresse eines öffentlichen Repositorys; für Traffic und Discussions ein schreibgeschütztes Token |
| [npm, PyPI, Docker Hub](other-sources.md#github-and-packages) | Downloads | Paketnamen |
| [Forum, Hacker News](other-sources.md#community-platforms) | Themen, Beiträge und Kommentare | Die Adresse des Forums oder Ihr Produktname |
| [X, Discord, Slack](other-sources.md#community-platforms) | Erwähnungen, Nachrichten und Fragen | Ihr eigenes Token |
| [Bilibili, Xiaohongshu](other-sources.md#your-own-collector) | Videos und Notizen | Ein selbst bereitgestellter Datensammler |
| Wettbewerber | Neue Seiten und neue Versionen | Website- und Repository-Adressen der Wettbewerber |

Auch der Website-Quellcode und das Blog-CMS, über die Änderungen der Agenten veröffentlicht werden, verbinden Sie auf dieser Seite; siehe [Veröffentlichungsziele](publishing-targets.md).

Wenn Sie die Quellen nicht einzeln verbinden möchten, kann NocoReach sie auf Ihrer Website suchen, oder Sie übergeben die Arbeit einem Agenten auf Ihrem Computer; siehe [Erste Schritte](get-started.md#connect-your-first-data-source).

<span id="costs-and-quotas"></span>
## Kosten und Kontingente

Die meisten Datenquellen sind kostenlos. Folgende werden nach Verbrauch berechnet, und Sie bezahlen direkt beim Anbieter:

- **DataForSEO**: Abrechnung je Abfrage. Sie können ein Monatsbudget festlegen; ist es aufgebraucht, werden keine Abfragen mehr ausgeführt;
- **X API**: Abrechnung nach Anzahl der gelesenen Beiträge, etwa 0,005 $ je Beitrag. Ein monatliches Limit ist möglich;
- **KI-Modelle**: Abrechnung nach Tokens; siehe [Nutzung](agents.md#usage).

Was Sie im laufenden Monat ausgegeben haben, steht im Bereich der jeweiligen Datenquelle.

<span id="data-health"></span>
## Datenzustand

**Datenzustand** zeigt für jede Datenquelle, wie oft sie aktualisiert wird, ihren Status, die letzte erfolgreiche Synchronisierung, bis zu welchem Datum die Daten reichen und die nächste Synchronisierung.

![Die Seite Datenzustand mit Status und letzter Synchronisierung jeder Datenquelle](https://static-docs.nocobase.com/v3/apps/reach/en/data-health.webp)

Eine fehlgeschlagene Synchronisierung wird automatisch wiederholt. Schlägt eine Datenquelle länger als einen Tag fehl, können ihre Daten in Chancen und beobachteten Veränderungen fehlen. Folgen Sie den angezeigten Hinweisen, etwa erneut autorisieren oder das Token ersetzen, und versuchen Sie es dann noch einmal.
