---
title: "Wie lassen sich Anwendungsdaten sichern, wiederherstellen und migrieren?"
deprecated: true
---

Planen Sie diese Punkte als getrennte Aufgaben. Quellcode oder ein Build-Archiv allein sind keine Datensicherung:

- **Backup und Wiederherstellung:** Verwenden Sie Werkzeuge, die zu Ihrer Datenbank und Ihrem Dateispeicher passen. Bewahren Sie zusammengehörige Datenbankdaten, hochgeladene Dateien, die Anwendungsversion sowie die für eine Wiederherstellung erforderliche Konfiguration und Schlüssel gemeinsam auf. Wählen Sie einen für Ihre Arbeitslast konsistenten Sicherungszeitpunkt und prüfen Sie nach einer Wiederherstellung Anmeldung, Berechtigungen sowie fachliche Lese- und Schreibvorgänge.
- **Schemaänderungen:** Nutzen Sie Migrationen für Tabellen, Felder, Indizes und Datenanpassungen bei Upgrades sowie Seeds für erforderliche Anfangsdatensätze. Siehe [Tabellen und Dateninitialisierung](../../core/developing-apps/data-models-and-migrations.md).
- **Umzug von Geschäftsdaten:** Planen Sie bei einem Server- oder Datenbankwechsel Export, Transformation, Import und Validierung für Quelle und Ziel. Prüfen Sie bei einem Wechsel zwischen unterschiedlichen Datenbanksystemen zusätzlich Feldtypen, Relationen, Indizes und Constraints. Das Bearbeiten der Verbindungseinstellungen in `config.yml` migriert bestehende Daten nicht.

Build-Artefakte enthalten nicht automatisch die Entwicklungsdatenbank, hochgeladene Dateien oder Laufzeit-Secrets. Legen Sie vor jeder Veröffentlichung ein wiederherstellbares Backup an. Ein Rollback der Anwendung macht weder Datenbankmigrationen noch fachliche Schreibvorgänge rückgängig. Kann die ältere Anwendung das neue Schema nicht verwenden, stellen Sie den passenden Datenstand wieder her und berücksichtigen Sie Schreibvorgänge seit dem Backup. Siehe [Neue Anwendungsversion veröffentlichen](../../core/deployment/publish-app-release.md).

Ein Umstieg von NocoBase 2 auf NocoBase 3 erfordert zudem den Neuaufbau der Anwendungsimplementierung und nicht nur das Kopieren von Daten. Siehe [Bestehende Anwendungen migrieren](from-v2.md#bestehende-anwendungen-migrieren).
