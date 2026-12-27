---
title: Geplante Aufgaben
metaDescription: "Erfahren Sie, was NocoBase Geplante Aufgaben bieten – wiederkehrende Geschäftsaufgaben, Überlappungsschutz, bereinigte Ausführungsverläufe, manuelle Wiederholungen und Multi-Instanz-Scheduling über Redis – sowie deren Überwachung in den Systemeinstellungen."
---

**Geplante Aufgaben (Scheduled jobs)** führen wiederkehrende Geschäfts- und Wartungsaufgaben zuverlässig aus – etwa den täglichen Auftragsabgleich, Überfälligkeitsprüfungen, periodische ERP-/Finanz-Synchronisationen sowie integrierte Bereinigungsjobs. Aufgaben werden von Plugins oder Ihrem Coding-Agenten direkt im Code deklariert und bieten integrierten Überlappungsschutz, bereinigte Ausführungsverläufe, manuelle Wiederholungen und Multi-Instanz-Scheduling samt zentraler Admin-Konsole.

- **Administration**: **System settings › Schedules** (`/main/settings/automation/schedules`)

## Kernfunktionen und sichere Standardeinstellungen

- **Automatische Synchronisation ohne Ballast**: Für Administratoren relevante Geschäfts- und Systemwartungsaufgaben synchronisieren sich beim Start automatisch, während interne Sub-Minuten-Polling-Jobs ausgeblendet bleiben.
- **Standardmäßig schreibgeschützt**: Integrierte Bereinigungs- und Wartungsjobs lassen sich nicht versehentlich pausieren oder auslösen. Nur wenn eine Geschäftsaufgabe dies explizit freigibt und der Administrator das Recht **Manage** besitzt, erscheinen die Steuerungen:
  - **Aktivieren / Deaktivieren**: Ein Pausieren bleibt über Neustarts und Deployments hinweg bestehen, ohne einen aktuell laufenden Durchlauf abzubrechen;
  - **Run now**: Löst einen sofortigen manuellen Durchlauf aus, der in den [Audit-Logs](audit-logs.md) protokolliert wird, ohne den Zeitplan zu verschieben oder Ausführungslimits anzurechnen.
- **Überlappungsschutz & Multi-Instanz-Cluster**: Standardmäßig wird **übersprungen, falls der vorherige Durchlauf noch aktiv ist**. Die lokale Entwicklung nutzt das `memory`-Backend; Multi-Node-Cluster wechseln auf ein gemeinsames Redis-Backend, sodass jeder Zyklus genau auf einer Instanz läuft (externe Schreibzugriffe und Abrechnungen sollten im Geschäftscode dennoch idempotent sein).

## Überwachung und Ausführungsverlauf

Unter **Tasks** prüfen Sie Geschäfts- und Systemwartungsaufgaben samt Auslösern, nächster Ausführungszeit und letztem Ergebnis (Fehlschläge werden ganz oben hervorgehoben):

![System settings › Schedules mit Geschäfts- und Wartungsaufgaben, Auslösern, nächsten Ausführungszeiten und Status](https://static-docs.nocobase.com/v3/manual/foundation/schedules-tasks-v2.webp)

Wechseln Sie zu **Run history**, um Ausführungen aufgabenübergreifend nach Status (**Succeeded / Failed / Skipped / Interrupted / Queued / Running**), Auslöserquelle und Zeitraum zu filtern, bereinigte JSON-Zusammenfassungen zu prüfen (Schlüssel wie `password`, `token`, `secret`, `key` werden automatisch geschwärzt) und bei zulässigen fehlgeschlagenen oder abgebrochenen Läufen **Rerun** auszulösen – der ursprüngliche Fehlereintrag bleibt für Audits erhalten:

![Tab Run history unter Schedules mit geplanter Zeit, Aufgabe, Quelle, Status, Dauer und Details](https://static-docs.nocobase.com/v3/manual/foundation/schedules-runs-v2.webp)

Unter **Runtime configuration** prüfen Sie das Scheduler-Backend sowie den Zustand der aktiven Geschäftswarteschlangen (wartend, aktiv, verzögert, fehlgeschlagen über Freigaben, Benachrichtigungen, E-Mail und Audit) und passen die Aufbewahrungsdauer des Verlaufs online an (Standard **90 Tage** und **1.000 Läufe pro Aufgabe**, wobei fehlgeschlagene und unterbrochene Einträge priorisiert werden).

## Warteschlangen, Message Broker und Sperren

Neben wiederkehrenden geplanten Aufgaben bietet NocoBase auf demselben Fundament drei ergänzende Bausteine für die Hintergrundausführung (bei Bedarf von Ihrem Coding-Agenten im Code eingebunden):

- **Persistente Job-Warteschlangen (`Queue`)**: Verarbeiten asynchrone On-demand-Aufgaben (Massenimporte, Exporte, Berichtsgenerierung) mit Verzögerungen, Prioritäten, automatischen Wiederholungen und Neustart-Beständigkeit; Cluster wechseln auf ein gemeinsames Redis-Queue-Backend.
- **Transaktionaler Message Broker (`Message Broker` / RabbitMQ)**: Liefert zuverlässige modulübergreifende Ereignisse und externe Integrationen mit integrierten Outbox-/Inbox-Garantien (Veröffentlichung erst nach Datenbank-Commit, Deduplizierung bei Zustellung). Enterprise enthält eine RabbitMQ-Integration mit Publisher Confirms, automatischem Reconnect und Dead-Letter-Queues.
- **Parallelitätssperren & Ratenbegrenzung (`Concurrency`)**: Benannte verteilte Sperren mit automatischer Verlängerung (verhindern Doppelbelastungen oder Race Conditions) sowie clusterweite Ratenbegrenzungen auf Basis eines gemeinsamen Redis.

## Administrationsberechtigungen

Unter [Rollen und Berechtigungen](roles-and-permissions.md) trennt Schedules den Seitenzugriff von `scheduler.schedules` **View** und **Manage** (Pausieren, Sofortstart, Wiederholen, Aufbewahrung – sensibel); sämtliche Verwaltungsaktionen werden in den [Audit-Logs](audit-logs.md) festgehalten.

## Geplante Aufgabe per Coding-Agent hinzufügen

```prompt
Füge eine tägliche geplante Aufgabe für den Auftragsabgleich um 02:00 Uhr (Zeitzone Europe/Berlin) hinzu:
Vergleiche die bezahlten Aufträge von gestern mit den Zahlungseingängen, kennzeichne Abweichungen und liefere eine Zusammenfassung der Anzahl zurück.
Zeige den Job als Geschäftsaufgabe unter Schedules an, erlaube Administratoren das Pausieren und manuelle Starten, überspringe überlappende Läufe, stelle sicher, dass ein wiederholter Lauf am selben Tag keine doppelten Abweichungsdatensätze erzeugt, und sende im Fehlerfall eine In-App-Benachrichtigung an die Finanzadministratoren.
```

## Weiterführende Dokumentation

- Berechtigungen für geplante Aufgaben vergeben: [Rollen und Berechtigungen](roles-and-permissions.md)
- Aktionen an Zeitplänen nachvollziehen: [Audit-Logs](audit-logs.md)
- Multi-Instanz-Redis und Cluster-Setup: [Cluster-Deployment](../operations/cluster/overview.md) · [Konfiguration](../operations/configuration.md)
- Entwicklerreferenzen: [Entwickeln › Scheduler](../../core/using-plugins/automation/scheduler.md) · [Hintergrundaufgaben](../../core/developing-apps/background-tasks.md)
