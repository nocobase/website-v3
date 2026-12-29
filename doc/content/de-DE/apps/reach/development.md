---
title: Entwicklung
description: Aufbau des Quellcodes von NocoReach, Datenmodell, häufige Befehle, übliche Ansatzpunkte für Anpassungen und die API-Dokumentation.
---

NocoReach ist eine vollständige NocoBase-3-Anwendung mit eigenen Tabellen, Services, APIs und Seiten auf Grundlage der Anwendungsvorlage. Der gesamte Quellcode liegt im [GitHub-Repository](https://github.com/nocobase/NocoReach); Sie können Datenquellen, Seiten, Regeln und Berichte ergänzen.

Wir empfehlen, Codeänderungen einem Coding-Agenten wie Claude Code oder Codex zu überlassen. `AGENTS.md` im Stammverzeichnis des Repositorys enthält die Entwicklungskonventionen, und `pnpm install` synchronisiert zugleich die Entwicklungs-Skills von NocoBase 3 nach `.agents/skills/`. Wie Sie den Code beziehen und lokal starten, erfahren Sie unter [Erste Schritte](get-started.md#run-from-the-source-code).

## Aufbau des Codes

Der eigene Code von NocoReach liegt hauptsächlich hier:

```text
client/
  nocoreach-routes.ts          Routen und Menüs der Fachseiten
  pages/                       Fachseiten: Erkenntnisse, Chancen, Aufgaben, Datenseiten und Einstellungen
server/
  nocoreach/                   Fachlicher Kern: Datenquellen, tägliche Analyse, Keywords, Ausführung und Veröffentlichung
  nocoreach/demo-data/         Demodaten
  providers/                   Bindet die Fachservices an NocoBase an
  routes/                      HTTP-APIs
  access/                      Rollen, Berechtigungen, Einladungen und API-Schlüssel
shared/                        Gemeinsamer Code von Client und Server
  playbook-catalog.ts          Integrierte Ablaufpläne
  analysis-rule-categories.ts  Kategorien der Analyseregeln
  event-taxonomy.ts            Zuordnung der GA4-Ereignisse zu Stufen
  i18n/                        Übersetzungen der Oberfläche und der KI-Texte
database/main/migrations/      Datenbankmigrationen
collectors/                    Datensammler für Bilibili und Xiaohongshu
tests/                         Tests
```

Die übrigen Verzeichnisse folgen dem gemeinsamen Aufbau einer NocoBase-3-Anwendung; siehe [Projektstruktur](../../develop/app/start/project-structure.md).

## Datenmodell

Fachtabellen beginnen im Code mit `nr` und in der Datenbank mit `nr_`. Die wichtigsten:

| Tabelle | Inhalt |
| --- | --- |
| `nrTasks` | Aufgaben |
| `nrSnapshots` | Aus den Datenquellen synchronisierte Daten und Analyseergebnisse |
| `nrSyncJobs`, `nrSyncPartitions` | Synchronisierungsaufträge und ihr Fortschritt |
| `nrKeywordRuns`, `nrKeywordCandidates` | Keyword-Recherchen und ihre Ergebnisse |
| `nrPageDays` | Traffic- und Suchdaten jeder Seite nach Tag |
| `nrProjectMembers`, `nrMemberInvitations` | Projektmitglieder und Einladungen |
| `nrVariables` | Einstellungen und verschlüsselte Zugangsdaten |

Um eine Tabelle zu ändern, fügen Sie eine Migration hinzu und lassen veröffentlichte unverändert; siehe [Datenbankmigrationen](../../develop/app/database/migrations.md). Die Daten in diesen Tabellen haben eine eigene Struktur und Validierung; schreiben Sie sie daher über einen Service oder eine API und nicht direkt in die Datenbank.

## Häufige Befehle

| Befehl | Was er tut |
| --- | --- |
| `pnpm dev` | Startet Server und Client mit Hot Reload; ausstehende Migrationen laufen beim Start |
| `pnpm build` | Baut nach `dist/` |
| `pnpm start` | Startet den Build |
| `pnpm test` | Führt die Tests in `tests/` aus |
| `pnpm typecheck` | Prüft die Typen von Client und Server |
| `pnpm lint` | Prüft den Code mit dem Linter |
| `pnpm check` | Führt alle Prüfungen, die Tests und den Build aus; geeignet vor einem Release |
| `pnpm nocobase db apply` | Führt ausstehende Migrationen und Seeds aus, ohne die Anwendung zu starten |

Führen Sie bei alltäglichen Änderungen nur die betroffenen Tests aus, zum Beispiel `pnpm exec vitest related --run server/nocoreach/signals.ts`.

## Häufige Anpassungen

Viele Anpassungen erfordern keinen Code: [Analyseregeln](daily-analysis.md), [Ablaufpläne](playbooks.md), [Skills](skills.md), [Projektwissen](project-knowledge.md), [Rollen](members-and-keys.md#custom-roles) und [Veröffentlichungsziele](publishing-targets.md) werden alle in der Oberfläche geändert.

Wenn Sie doch den Code ändern müssen, beginnen Sie hier:

| Vorhaben | Ausgangspunkt |
| --- | --- |
| Eine Seite hinzufügen | In `client/pages/` anlegen und Route und Menü in `client/nocoreach-routes.ts` deklarieren; siehe [Seiten und Menüs](../../develop/app/client/pages-and-menus.md) |
| Eine Datenquelle hinzufügen | An einer vorhandenen `*-source.ts` in `server/nocoreach/` orientieren, etwa `hackernews-source.ts` |
| Eine integrierte Analyseregel hinzufügen | Der Signalcode in `server/nocoreach/` und `shared/analysis-rule-categories.ts` |
| Einen integrierten Ablaufplan ändern | `shared/playbook-catalog.ts` |
| Die Zuordnung der Ereignisse zu Stufen ändern | `shared/event-taxonomy.ts` |
| Eine API hinzufügen | `server/routes/`, Anmeldung und Berechtigungen selbst prüfen; siehe [Routen](../../develop/app/server/routes.md) und [Autorisierung](../../develop/app/server/authorization.md) |
| Texte der Oberfläche ändern | `shared/i18n/`; siehe [Internationalisierung](../../develop/app/client/i18n.md) |

Weitere Konventionen finden Sie in [`docs/DEVELOPMENT.md`](https://github.com/nocobase/NocoReach/blob/main/docs/DEVELOPMENT.md) im Repository.

## API-Dokumentation

Nach der Anmeldung können Sie die API-Dokumentation in der Anwendung lesen:

- OpenAPI-Dokument: `<App-URL>/api/swagger`
- Interaktive Swagger-Seite: `<App-URL>/api/swagger/docs`, bei lokaler Entwicklung normalerweise `http://127.0.0.1:13000/main/api/swagger/docs`

Die Fach-APIs liegen unter `/api/nocoreach/<resource>/<action>`. Anfragen verwenden eine angemeldete Sitzung oder den Header `x-api-key`; siehe [Persönliche und Organisationsschlüssel](members-and-keys.md#personal-and-organization-keys).
