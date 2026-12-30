---
title: Weitere Datenquellen verbinden
description: Verbinden Sie Website-Inhalte, GitHub-Repositorys, Pakete, Foren und soziale Plattformen und lesen Sie Bilibili und Xiaohongshu mit einem eigenen Datensammler.
---

Neben Google und DataForSEO verbinden Sie auch die übrigen Datenquellen unter **Einstellungen › Datenquellen**. Der jeweilige Bereich prüft zuerst Ihre Eingaben und zeigt ein Beispiel der gelesenen Daten, sodass Sie sich vor dem Verbinden von deren Richtigkeit überzeugen können.

<span id="website-content"></span>
## Website-Inhalte

Geben Sie die Adresse Ihrer Website ein; NocoReach liest die Sitemap, listet alle Seiten auf und erkennt Blog und Dokumentation. Sie können bis zu 5 Adressen eingeben, etwa Hauptseite und Dokumentationsseite. Die Seiten werden einmal pro Woche neu eingelesen und für [Seiten](pages-and-audit.md), das Website-Audit und die Beurteilung verwendet, ob ein Thema bereits abgedeckt ist.

<span id="github-and-packages"></span>
## GitHub und Pakete

**GitHub-Repository**: Geben Sie die Adresse eines öffentlichen Repositorys ein, um Sterne, Forks, Issues und Releases zu lesen. Für Besuche, Klone und Discussions geben Sie zusätzlich ein schreibgeschütztes Fine-grained Token nur für dieses Repository an; der Bereich zeigt, wie Sie es erstellen. GitHub bewahrt Traffic-Daten nur 14 Tage auf, verbinden Sie es daher frühzeitig.

**Pakete**: Geben Sie Namen oder Adressen von Paketen auf npm, PyPI oder Docker Hub ein, bis zu 10 je Projekt. PyPI liefert die letzten 180 Tage; Docker Hub hat nur eine laufende Gesamtzahl, der tägliche Zuwachs wird daher ab dem Zeitpunkt der Verbindung gezählt.

<span id="community-platforms"></span>
## Community-Plattformen

| Plattform | So verbinden Sie sie | Hinweise |
| --- | --- | --- |
| Forum | Adresse eines Discourse-Forums eingeben | Liest nur öffentliche Kategorien und speichert keine Benutzernamen |
| Hacker News | Bis zu 5 Produktnamen oder Domains eingeben | Kein Konto nötig; ergänzt nach dem Verbinden den Verlauf von knapp einem Jahr |
| Reddit | Bis zu 5 Produktnamen eingeben | Wöchentliche Suche über DataForSEO |
| YouTube | Bis zu 5 Suchbegriffe eingeben | Wird über DataForSEO gelesen |
| Google Trends | Produktnamen eingeben; Wettbewerber kommen von der Seite **Wettbewerber** | Wöchentliche Abfrage über DataForSEO |
| X | Bearer Token aus der Entwicklerkonsole von X eingeben | Abrechnung je Beitrag; monatliches Limit möglich |
| Discord | Bot erstellen, Message Content Intent aktivieren und auf den Server einladen | Benötigt nur die Berechtigungen View Channels und Read Message History |
| Slack | Interne App erstellen und ihr Bot User OAuth Token eingeben, das mit `xoxb-` beginnt | Scopes: `channels:read`, `channels:history` und `channels:join` |

Wählen Sie für Discord und Slack jeweils bis zu 10 Kanäle. Sie werden einmal täglich gelesen, beim ersten Mal für die letzten 14 Tage. Nachrichten werden 30 Tage ohne ihre Verfasser aufbewahrt.

Ist Ihr Produktname ein gebräuchliches Wort, enthalten die Ergebnisse auch Unpassendes. Verwenden Sie Ihre Domain oder ergänzen Sie ein eingrenzendes Wort, um bessere Treffer zu erhalten.

<span id="your-own-collector"></span>
## Eigener Datensammler

Bilibili und Xiaohongshu haben keine offene Schnittstelle zum Lesen; Sie müssen daher einen Datensammler auf einem Computer oder Server betreiben, den Sie selbst verwalten. Er liest nur öffentliche Inhalte und veröffentlicht oder kommentiert nie.

1. Legen Sie das Verzeichnis `collectors/` des NocoReach-Repositorys auf diesem Computer ab und starten Sie den Datensammler wie für [Bilibili](https://github.com/nocobase/NocoReach/blob/main/docs/BILIBILI-COLLECTOR.md) oder [Xiaohongshu](https://github.com/nocobase/NocoReach/blob/main/docs/XIAOHONGSHU-COLLECTOR.md) beschrieben.
2. Stellen Sie sicher, dass der NocoReach-Server den Datensammler erreichen kann. Verwenden Sie für Fernzugriff HTTPS.
3. Öffnen Sie die Plattform unter **Datenquellen**, geben Sie Adresse und Zugriffstoken des Datensammlers ein und danach die Suchbegriffe.

Bilibili wird täglich automatisch gelesen. Xiaohongshu benötigt einen angemeldeten Browser und wird nur gelesen, wenn Sie auf **Jetzt einlesen** klicken. Vergewissern Sie sich vor der Nutzung, dass sie den Regeln der Plattform und den an Ihrem Standort geltenden Vorschriften entspricht.
